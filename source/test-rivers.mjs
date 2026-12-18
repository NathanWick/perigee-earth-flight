import {readFileSync as read} from 'node:fs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
const m=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
const mono=(name,mode='L')=>execFileSync('python3',['-c','from PIL import Image;import sys;sys.stdout.buffer.write(Image.open("public/"+sys.argv[1]).convert(sys.argv[2]).tobytes())',name,mode],{maxBuffer:12e6})
const coast=Buffer.concat(['earth-land.png','basin-land.png'].map(name=>mono(name)))
const islands=mono('islands.png'),rivers=mono('waterways.png')
new Uint8Array(m.memory.buffer,m.coast(),coast.length).set(coast)
m.enableCoast();m.prepare()
import {gunzipSync} from 'node:zlib'
new Uint8Array(m.memory.buffer,m.islands(),islands.length).set(islands)
const net=gunzipSync(read('public/drainage.bin'))
new Uint8Array(m.memory.buffer,m.lineIndex(),net.length).set(net)
const dem=mono("district.png","RGB").filter((v,i)=>i%3===0)
new Uint8Array(m.memory.buffer,m.cityDEM(),dem.length).set(dem)
const grid=mono('watershed.png','RGB').filter((v,i)=>i%3!==0)
new Uint8Array(m.memory.buffer,m.climateGrid(),grid.length).set(grid)
assert(m.openChart(net.length))
m.bake();m.seedVillage()
const stops=Function('return '+read("public/chart.js","utf8").match(/const stops=(.*)/)[1])()
// Read topology independently from the CPU collision queries. Trace the
// same physical route through mapped junctions, including lake centre lines.
const [count,bins,refs]=new Uint32Array(net.buffer,net.byteOffset,3)
const lines=new Int32Array(net.buffer,net.byteOffset+16,count*5)
const offsets=16+count*20+bins*12+refs*4
const levels=new Int16Array(net.buffer,net.byteOffset+offsets,(net.length-offsets)/2)
const key=(x,y)=>x*33554432+y
const graph=new Map(),edges=new Map()
const {routeOffset}=Function('document',read('public/chart.js','utf8')+'\nreturn earthChart')({addEventListener(){}})
function node(x,y,h){
 const id=key(x,y)
 if(!graph.has(id))graph.set(id,{x,y,h:h/16,to:[]})
 const n=graph.get(id)
 assert.equal(n.h,h/16)
 return n
}
for(let i=0;i<levels.length/2;i++){
 const k=i*5
 assert(lines[k+4]>0)
 const a=node(lines[k],lines[k+1],levels[i*2]),b=node(lines[k+2],lines[k+3],levels[i*2+1])
 // Preserve the survey orientation even on reaches traversed backwards.
 edges.set(key(a.x,a.y)+'/'+key(b.x,b.y),i)
 if(a.h>=b.h)a.to.push(b)
 if(b.h>=a.h)b.to.push(a)
}
function course(name,start,end){
 const a=graph.get(key(...start)),b=graph.get(key(...end))
 assert(a&&b,name)
 const queue=[a],parent=new Map([[a,null]])
 for(const p of queue){
  if(p===b)break
  for(const q of p.to)if(!parent.has(q)){parent.set(q,p);queue.push(q)}
 }
 assert(parent.has(b),name+' has no continuous downstream path')
 const route=[]
 for(let p=b;p;p=parent.get(p))route.unshift(p)
 let last=Infinity,up=0,error=0,miss=0,total=0,where=[]
 for(let i=1;i<route.length;i++){
  const p=route[i-1],q=route[i]
  const id=key(p.x,p.y),to=key(q.x,q.y)
  const fwd=edges.get(id+'/'+to)
  const k=5*(fwd??edges.get(to+'/'+id))
  const dx=lines[k+2]-lines[k],dy=lines[k+3]-lines[k+1],L=Math.hypot(dx,dy)
  const n=Math.max(1,Math.ceil(L/75))
  for(let j=0;j<=n;j++){
   // Trace the actual Atlas path. A chord can pass 1 km outside a bend.
   const t=fwd===undefined?1-j/n:j/n
   const d=routeOffset(lines[k+4],t,L,lines[k])/L
   const x=p.x+(q.x-p.x)*j/n-d*dy,y=p.y+(q.y-p.y)*j/n+d*dx
   const z=m.terrainLevel(x,y)
   const ref=p.h+(q.h-p.h)*j/n
   if(z-last>up){up=z-last;where=[x,y,z,last]}
   if(!(m.waterDepth(x,y)>0))miss++
   error=Math.max(error,Math.abs(z-ref))
   last=z;total++
  }
 }
 console.log(name,route.length,total,'wet misses',miss,'max rise',up,'at',where,'error',error)
 assert.equal(miss,0)
 assert(up<.001,name+' uphill at '+where)
}
const delta=[-277089,-209046]
course('Snowmelt',[549433,788660],[548328,788830])
course('Colorado',[548328,788830],delta)
course('Gila',[329202,29672],delta)
course('Salt',[140260,48308],delta)
course('Bear',[83907,836414],[-47422,907898])
// Dry landmarks may follow the water survey in the Atlas.
const reach=stops.findIndex(([name])=>name==='Snowmelt')
assert(reach>=21)
for(const [name,x,y] of stops.slice(12,reach+1)){
 const z=m.terrainLevel(x,y)
 console.log(name,m.channelDistance(x,y),z,m.waterDepth(x,y))
 assert(m.waterDepth(x,y)>0)
}
const centre=m.terrainLevel(-257985,36700)
for(const bank of [-258200,-257785]){
 assert(m.terrainLevel(bank,36700)>centre+2)
 assert.equal(m.waterDepth(bank,36700),0)
}
let wetWidth=0
for(let x=-258200;x<=-257785;x++)if(m.waterDepth(x,36700)>0)wetWidth++
console.log('Colorado ground section',wetWidth,'metres')
assert(wetWidth>180&&wetWidth<210)
assert.equal(m.terrainLevel(...delta),0)
for(const [name,x,y] of stops.slice(14,18)){
 const level=m.terrainLevel(x,y)
 for(const dx of [-500,-250,250,500]){
  assert(m.waterDepth(x+dx,y)>0,name)
  assert(Math.abs(m.terrainLevel(x+dx,y)-level)<.1,name)
 }
}

// Repeat the paper's transect across the new bend. Check against the
// actual wet material, including the waterline used by the player.
const [_,east,north]=stops.find(s=>s[0]==='Ridge bend')
assert.equal(m.waterDepth(east,north),0)
let wet=0
for(let i=-800;i<800;i++){
 const y=574255+(i+.5)*.5
 const inside=m.channelDistance(east,y)<0
 if(inside){
  wet+=.5
  assert(Math.abs(m.terrainLevel(east,y)-568.1875)<.08)
  assert(m.waterDepth(east,y)>0)
 }
}
assert(wet>=205&&wet<=208)
console.log('Ridge bend',wet,'metres, surveyed waypoint dry')

// Verify every relief-fitted reach against the actual wasm spatial index.
// The Atlas works in doubles while the game quantizes to float metres.
let curved=0,checks=0,furthest=0
for(let k=0;k<levels.length/2*5;k+=5){
 const code=lines[k+4]
 if(code<1073741824)continue
 const x=lines[k],y=lines[k+1],dx=lines[k+2]-x,dy=lines[k+3]-y,L=Math.hypot(dx,dy)
 assert.equal(routeOffset(code,0,L,x),0)
 assert.equal(routeOffset(code,1,L,x),0)
 for(let j=1;j<16;j++){
  const t=j/16,move=routeOffset(code,t,L,x)
  furthest=Math.max(furthest,Math.abs(move))
  const d=m.channelDistance(x+dx*t-move*dy/L,y+dy*t+move*dx/L)
  assert(d<=0,'Dry Atlas centre at reach '+k/5+' station '+j)
  checks++
 }
 curved++
}
assert(curved>50000&&furthest>800&&furthest<1024)
console.log('Atlas / WASM',curved,'reaches',checks,'wet station checks',furthest,'m maximum bend')
