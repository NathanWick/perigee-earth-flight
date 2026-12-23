// The Moon's craters are real ground. Exercise the shipped engine, the save
// that decides which ground a world has, and the shader that repeats it.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {webcrypto} from 'node:crypto'
const wasm=new WebAssembly.Module(read('public/earth3d.wasm'))
const engine=()=>new WebAssembly.Instance(wasm).exports
const m=engine(),near=(a,b,e,why)=>assert(Math.abs(a-b)<=e,`${why}: ${a} and ${b}`)
const at=(x,y,id=1)=>{const i=Math.floor(x/8192),j=Math.floor(y/8192);return m.otherFloor(id,i,j,x-i*8192,y-j*8192)}

// The same address gives the same ground from any chart tile, on both sides
// of a tile edge and in the opposite hemispheres.
for(const [i,j] of [[0,0],[-1,-1],[2400,1100],[-2403,-1190],[7,-8]])for(const [x,y] of [[8192,4000],[8191.5,8192],[4000,8192]]){
 const z=m.otherFloor(1,i,j,x,y)
 near(z,m.otherFloor(1,i+1,j,x-8192,y),.01,'east edge')
 near(z,m.otherFloor(1,i,j+1,x,y-8192),.01,'north edge')
}
// Orbit handover and the ground underfoot are the same surface.
const world=engine();world.surfaceWorld(1,1,180,180,180);world.prepare()
for(const [x,y] of [[1500,2600],[21000,-14000],[-300000,410000]])near(world.terrainLevel(x,y),at(x,y),.6,'landing height')

// Large and small bowls, all above zero, none a cliff.
let low=1e9,high=-1e9,steep=0
const N=600,step=250,grid=new Float32Array(N*N)
for(let j=0;j<N;j++)for(let i=0;i<N;i++){const z=grid[j*N+i]=at(i*step,j*step);low=Math.min(low,z);high=Math.max(high,z)}
assert(low>0&&high-low>1200,`relief ${low} to ${high}`)
for(let k=0;k<60000;k++){
 const x=(k*7919.37)%150000,y=(k*104729.11)%150000
 steep=Math.max(steep,Math.hypot(at(x+2,y)-at(x-2,y),at(x,y+2)-at(x,y-2))/4)
}
assert(steep<1.8,'steepest slope '+steep)
let wide=0
for(let j=40;j<N-40;j+=4)for(let i=40;i<N-40;i+=4){
 // A bowl at least 10 km across: far lower than the ground all round it.
 const z=grid[j*N+i],ring=[[20,0],[-20,0],[0,20],[0,-20],[14,14],[-14,14],[14,-14],[-14,-14]].map(([a,b])=>grid[(j+b)*N+i+a])
 if(ring.every(v=>v>z+250))wide++
}
assert(wide>5,'large craters '+wide)

// Other planets, and a Moon that keeps its older ground.
const fresh=[2,3,4].map(id=>at(5000,9000,id)),pitted=at(5000,9000)
m.moonGround(0)
assert.deepEqual([2,3,4].map(id=>at(5000,9000,id)),fresh)
assert(at(5000,9000)<600&&pitted>600)
near(at(1500,2600),183.8,.7,'the older Moon must not move')
m.moonGround(1)
near(at(1500,2600),1669.706,.002,'the craters of build 273 must not move');near(at(-731000,412000),1713.944580078125,.002,'the craters of build 273 must not move')
m.moonGround(2)
assert.equal(at(5000,9000),pitted)

// The mix of sizes. Count the lattices as the engine lays them out, and hold
// them to the real Moon: craters in each size, wider than 1 km on it.
const R=6371000,sites=new Uint16Array(m.memory.buffer,m.moonCraters(),m.moonCraterCount()*3)
const edges=[.03,.05,.1,.2,.3,.5,1,2,3,5,10,20,50,100],real=[665802,405964,115331,23801,13690,5997,2121,495,197,57,18,8,1]
const game=real.map(()=>0),tally=(share,n)=>{const i=edges.findIndex(e=>share<e);if(i>0)game[i-1]+=n}
for(let i=0;i<sites.length;i+=3)tally(100*4600000*(sites[i+2]/65535)**2/R,1)
const mixed=n=>{n=Math.imul(n^n>>>15,2246822519);return (n^n>>>13)>>>0}
for(let layer=0;layer<4;layer++){
 const size=2**(16-layer),rows=Math.floor(Math.PI/2*R/size),every=[1,1,3,7][layer]
 for(let v=-rows;v<rows;v+=every){
  const shrink=Math.max(.18,Math.cos((v+.5)*size/R)),wide=shrink>.999?1:shrink>=.5?2:shrink>=.25?4:8,half=Math.floor(Math.PI*R/(size*wide))
  for(let u=-half;u<half;u++){
   const h=mixed(Math.imul(u+Math.imul(layer,2654435769)|0,1597334677)^Math.imul(v,3812015801));let k=Math.imul(h,2654435761);k^=k>>>15
   if((k>>>22)/1023>[.935,.62,.412,.42][layer]*wide*shrink)continue
   tally(100*size*.1225/Math.sqrt(1-.75*(k&1023)/1023)/R,every)
  }
 }
}
game.forEach((n,i)=>assert(Math.abs(n/real[i]-1)<.3,`craters of ${edges[i]} to ${edges[i+1]}%: ${n} in the game, ${real[i]} on the Moon`))
if(process.env.COUNT)console.log(JSON.stringify(game))
// Digging works in and around a crater.
const before=world.terrainLevel(1510,2610)
assert(world.edit(1510,2610,6,44));assert(world.terrainLevel(1510,2610)<before-1)

// The save decides. Anything placed on the older ground keeps it.
const create=Function(read('public/world-vault.js','utf8')+';return openWorldVault')()
const storage=()=>{const d=new Map();return {setItem:(k,v)=>d.set(k,String(v)),getItem:k=>d.get(k)??null,removeItem:k=>d.delete(k),get length(){return d.size},key:i=>[...d.keys()][i]}}
const dug=JSON.stringify([['a'.repeat(32),1510,2610,6,22]])
async function visit({site,mounted}){
 const env={crypto:webcrypto,localStorage:storage(),sessionStorage:storage()}
 let v=create(env);await v.open()
 const player={lat:0,lon:0,body:1,walk:true,feet:184}
 const row=await v.create('Trip',mounted?{groundId:1,streams:0,sites:{},...mounted,runtime:{...mounted.runtime,player}}:{sites:site?{1:site}:{},runtime:{player}})
 v.select(row.id);v=create(env);await v.open()
 return v
}
for(const [why,data,craters] of [
 ['first landing',{},2],
 ['an older visit without a mark',{site:{entries:{'pg10:solo':'[]'},streams:0,runtime:{vehicles:[]}}},2],
 ['ground dug before',{site:{entries:{'pg10:solo':dug},streams:0}},0],
 ['a garden planted before',{site:{entries:{},streams:0,runtime:{garden:{plots:[{}]}}}},0],
 ['ground dug among craters',{site:{entries:{'pg10:solo':dug},streams:1}},1],
 ['ground dug in today\'s mix',{site:{entries:{'pg10:solo':dug},streams:2}},2],
 ['craters seen but not touched',{site:{entries:{},streams:1}},2],
 ['saved while standing there',{mounted:{entries:{}}},2],
 ['a build among craters, saved there',{mounted:{entries:{'pg10:solo':dug},streams:1}},1],
 ['saved beside a build',{mounted:{entries:{'pg10:solo':dug}}},0]
]){
 const v=await visit(data)
 assert.equal(v.cratered,craters,why);assert.equal(v.current.groundId,1);assert.equal(v.current.streams,craters,why)
 if(craters===2&&data.site?.streams!==2)assert.equal(v.current.runtime.player.feet,undefined,why)
 const again=v.unpack(v.portable(v.current))
 assert.equal(again.streams,craters,why+' in a world file')
 // A build made among the craters must never send them away again.
 v.setItem('pg10:solo',dug);await v.commit({runtime:v.current.runtime});assert.equal(v.cratered,craters,why)
}

// The orbital view repeats the relief. The numbers must move together.
const glsl=read('public/regolith.js','utf8'),cpp=read('source/craters.h','utf8')
for(const n of ['1597334677','3812015801','2246822519','2654435761','2654435769','.95','.055','.34','680','.06','.27','1800','7000','.42','.36','.999','6371000','.1225','.935','.62','.412','1520','2660','200000','500000','40030174','4600000'])
 assert(glsl.includes(n)&&cpp.includes(n),'crater constant '+n+' differs between the engine and the shader')
console.log(`Moon craters · ${Math.round(high-low)} m of relief, seams, poles, older builds, digging and the real mix of sizes passed`)
