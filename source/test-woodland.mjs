import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const m=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
m.prepare();m.bake();m.seedVillage()
const c=new Float32Array(m.memory.buffer,m.config(),256)
function census(){
 const cells=new Map()
 for(let y=-30;y<30;y+=2)for(let x=-106;x< -46;x+=2){
  if(!m.findTree(x,y,0,m.terrainLevel(x,y),0))continue
  const [a,b,h]=c.slice(162,165)
  cells.set([Math.floor(a),Math.floor(b)].join(','),[a,b,h])
 }
 return cells
}
const pop=census()
console.log('Trees in 60 m square',pop.size)
assert(pop.size>38)
for(const [x,y] of pop.values())assert(m.treeNear(x,y,.12))
const [x,y]=[...pop.values()].find(t=>t[2]<8.4)
assert(m.treeSpan(x,y,0))
assert(m.findTree(x,y-1.4,0,m.elevation(x,y-1.4),0))
assert(Math.hypot(x-c[162],y-c[163])<.01)
m.solidSlide(x,y-.64,m.terrainLevel(x,y),1.8,.62,0,.44);assert(c[121]<.41)
m.fell(Math.floor(x),Math.floor(y))
assert(!m.treeNear(x,y,.12))
m.solidSlide(x,y-.64,m.terrainLevel(x,y),1.8,.62,0,.44);assert(Math.abs(c[121]-.44)<.001)
assert.equal(census().size,pop.size-1)
m.clearGrove();assert.deepEqual(census(),pop)
for(const winter of [1,0])for(const detail of [0,1,2]){
 c.set([-73,8,1.72,26,0,0,1.18,1,0,0,0,0,1,0,1,0,0])
 c[128]=1;c[131]=winter;c[144]=detail
 m.render(720,416,1,0)
 console.log('Tree view',winter,detail,m.triangles())
 assert(m.triangles()>1000&&m.triangles()<325000)
}
// Forests and the hull share a fixed vertex arena in immediate mode.
// Cover orbit angles, a dense reserve and the transition to flight.
const hull=read('public/hull.bin')
new Uint8Array(m.memory.buffer,m.hull(),hull.length).set(hull)
m.renderRange(1.5)
const parked=new Float32Array(m.memory.buffer,m.parked(),16)
for(const [x,y] of [[0,0],[3600,3600]]){
 for(const height of [1.7,88,216])for(let j=0;j<8;j++){
  const yaw=j*Math.PI/4,s=Math.sin(yaw),b=Math.cos(yaw)
  const tilt=Math.atan2(height-3,21),p=Math.cos(tilt),q=Math.sin(tilt)
  c.set([x-21*s,y-21*b,height,++c[3],0,-1,1.5,b,-s,0,s*q,b*q,p,s*p,b*p,-q,1,21*s,21*b,0,1,m.terrainLevel(x-21*s,y-21*b)])
  c[128]=c[131]=c[144]=c[114]=1;c[112]=x;c[113]=y
  m.render(1280,720,1,hull.length/16)
  assert(m.triangles()<333333,'clipped scenery or ship')
  if(height<210){
   m.render(1280,720,2,hull.length/16)
   assert(parked[0]>0,'parked hull culled on camera turn')
   assert(Math.abs(parked[4]-21*s)<.001&&Math.abs(parked[5]-21*b)<.001)
  }
 }
}
console.log('Parked hull retained and frame capacity respected in both render paths')
