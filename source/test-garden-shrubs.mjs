// The bushes in the gardens of Pinecrest and in the zoo are ordinary brush:
// they clear, burn, come back with Undo and are saved like any wild bush.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {game,wasm,frame,restore,data} from './timber-fixture.mjs'
const load=()=>new WebAssembly.Instance(new WebAssembly.Module(readFileSync(process.env.WASM||'public/earth3d.wasm'))).exports
const m=load();m.setup?.();m.seedVillage();m.seedPark()
const rows=(m,ptr,n)=>{const v=new Float32Array(m.memory.buffer,ptr,1+8*n);return Array.from({length:v[0]},(_,k)=>Array.from(v.slice(1+8*k,9+8*k)))}
const reserved=([i,j,layer])=>!layer&&i>=-14&&i<14&&j>=-19&&j<0
const near=(m,x,y)=>rows(m,m.brushNear(x,y),64),beam=(m,x,y)=>rows(m,m.beamNear(x,y,0),768)
const spot=(m,i,j)=>Array.from(new Float32Array(m.memory.buffer,m.gardenSpot(i,j),4))
// Every address leads to one plant, and nothing wild lives at any of them.
const plants=[]
for(let j=-19;j<0;j++)for(let i=-14;i<14;i++){
 const [there,x,y,z]=spot(m,i,j)
 if(there)plants.push({i,j,x,y,z})
}
const manor=plants.filter(p=>p.x<100),zoo=plants.filter(p=>p.x>100)
assert.equal(manor.length,60);assert(zoo.length>200,'zoo '+zoo.length)
for(const p of plants)assert.equal(near(m,p.x,p.y).filter(a=>a[0]===p.i&&a[1]===p.j&&!a[2]).length,1,JSON.stringify(p))
for(let y=-60;y<6;y+=4)for(let x=-48;x<48;x+=4)for(const a of near(m,x,y))if(reserved(a))
 assert(Math.hypot(a[3]-x,a[4]-y)<=5.01&&plants.some(p=>p.i===a[0]&&p.j===a[1]&&Math.hypot(p.x-a[3],p.y-a[4])<.01),'wild brush at a garden address')
for(const [x,y] of [[9,12],[280,0]])assert(beam(m,x,y).some(a=>a[0]===4&&reserved([a[1],a[2],0])),'the laser finds them')
assert.equal(spot(m,40,40)[0],0);assert.equal(spot(m,13,-1)[0],0)
// Cutting takes one plant and only that one.
for(const p of [manor[3],manor[59],zoo[0],zoo.at(-1)]){
 const before=near(m,p.x,p.y).length
 m.harvestBrush(p.i,p.j,0)
 const left=near(m,p.x,p.y)
 assert.equal(left.length,before-1);assert(!left.some(a=>a[0]===p.i&&a[1]===p.j&&!a[2]))
}
m.clearBrush()
assert.equal(near(m,manor[3].x,manor[3].y).filter(a=>a[0]===manor[3].i&&a[1]===manor[3].j).length,1)
// The beds are fuel. Burnt ones are gone as brush and carry no second fire.
const fuel=(x,y,h=2)=>new Float32Array(m.memory.buffer,m.fireFuel(x,y,h),23).slice()
const bed=manor[0]
const wood=fuel(bed.x,bed.y)
assert(wood[0]>=1&&Array.from({length:Math.min(6,wood[0])},(_,k)=>wood[4+3*k]).some(x=>Math.abs(x-bed.x)<.01))
assert.equal(fuel(zoo[0].x,zoo[0].y)[0],0,'the zoo is a building and does not burn')
// The same through the game: axe, saved entry, undo.
const target=manor.find(p=>p.x>9&&p.x<13)
const empty=new Map(data)
game.at(target.x,target.y+2.2);game.s.yaw=Math.PI
const q=near(wasm,target.x,target.y).find(a=>a[0]===target.i&&a[1]===target.j)
game.s.tilt=Math.atan2(1.72+wasm.elevation(target.x,target.y+2.2)-q[5]-.36*q[6],2.2);frame(.02)
assert.equal(game.kit.target?.key,'site'+[target.i,target.j,0])
assert(game.kit.chop());frame(.25);frame(.35)
assert(!near(wasm,target.x,target.y).some(a=>a[0]===target.i&&a[1]===target.j))
assert.equal(game.kit.goods.kindling,1)
const at=game.forge.brushSpot(target.i,target.j,0)
assert(Math.hypot(at[0]-target.x,at[1]-target.y)<.01,'the edit list shows where the plant stood')
const saved=new Map(data)
restore(empty);assert(near(wasm,target.x,target.y).some(a=>a[0]===target.i&&a[1]===target.j))
restore(saved);assert(!near(wasm,target.x,target.y).some(a=>a[0]===target.i&&a[1]===target.j))
// The picture follows: a cut plant leaves nothing, a burnt one bare stems.
const {m:e}=await import('./earth-fixture.mjs')
const c=new Float32Array(e.memory.buffer,e.config(),256)
c[128]=c[131]=c[20]=1;c.set([1,-.6,-.42,.67,1,.45,-.6,-.42,.67],170)
function drawn(p){
 c.set([p.x,p.y-3,1.72,c[3]+1/30,0,0,1.235,1,0,0,0,0,1,0,1,0,0]);c[21]=e.walkHeight(p.x,p.y-3);c[22]=1.72
 // The Village layer holds the gardens. It is only sent when it changed.
 let v
 for(let k=0;k<6;k++){
  e.render(960,600,2,0)
  const [start,n]=new Int32Array(e.memory.buffer,e.batches(),12).slice(6,8)
  if(start>=0)v=new Float32Array(e.memory.buffer,e.geometry()+16*start,4*n).slice()
 }
 assert(v,'the gardens were drawn again')
 const z=p.z-c[21]-1.72
 let k=0
 for(let i=0;i<v.length;i+=4)if(Math.hypot(v[i],v[i+2]-3)<.9&&v[i+1]>z-.3&&v[i+1]<z+1)k++
 return k
}
const lone=manor.find(p=>p.x>25),whole=drawn(lone)
e.harvestBrush(lone.i,lone.j,0);const cut=drawn(lone)
e.clearBrush();const back=drawn(lone)
assert(whole>100&&cut<whole*.2&&back===whole,[whole,cut,back].join())
assert(e.edit(Math.round(lone.x),Math.round(lone.y),4,48))
const burnt=drawn(lone)
assert(burnt>cut&&burnt!==whole,[whole,cut,burnt].join())
assert(!near(e,lone.x,lone.y).some(a=>a[0]===lone.i&&a[1]===lone.j))
assert.equal(new Float32Array(e.memory.buffer,e.fireFuel(lone.x,lone.y,.8),1)[0],0,'nothing left to burn')
console.log('Garden shrubs: '+manor.length+' in Pinecrest and '+zoo.length+' in the zoo clear, burn and return like wild brush')
