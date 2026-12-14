import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const m=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
m.prepare();m.bake()
const params=new Float32Array(m.memory.buffer,m.config(),256)
const shadow=new Float32Array(m.memory.buffer,m.shadows(),512*512)
function render(x,y,yaw=0,hardware=1){
 const a=Math.cos(yaw),b=Math.sin(yaw)
 params.set([x,y,1.72,4,0,0,1.235,a,-b,0,0,0,1,b,a,0,0,0,0,0])
 m.render(640,400,hardware,0)
 const snapshot=[]
 for(let i=-100;i<100;i++)for(let j=-80;j<80;j++)
  snapshot.push(shadow[(j-params[126])*512+i-params[125]])
 return snapshot
}
let a=render(0,0)
assert(a.filter(v=>v>2).length>100)
for(const [x,y,yaw] of [[1.45,-1.25,1],[6,2,2.5],[0,0,Math.PI],[5,1.3,-2]]){
 const b=render(x,y,yaw)
 const changes=a.filter((v,i)=>Math.abs(v-b[i])>.02).length
 console.log('Shadow texels with >2cm depth change:',changes,'of',a.length)
 assert(changes<15)
}
const z=m.elevation(0,5)
assert.equal(m.edit(0,5,0,2),1)
assert.equal(m.elevation(.1,5.4),1)
m.edit(0,5,1,4);m.edit(0,5,2,3)
assert.equal(m.elevation(.1,5.4),3)
m.edit(0,5,1,0);m.edit(0,5,0,0)
assert.equal(m.ceiling(.1,5.4,0),2)
assert.equal(m.footing(.1,5.4,1.1),0)
assert.equal(m.solidAt(0,5,2),3)
assert.equal(m.solidAt(0,5,1),0)
render(0,0)
assert(m.blockEnd()>m.last())
assert(m.edit(0,5,-1,8)>200)
assert(m.elevation(0,5)<=-4)
assert(m.solidAt(0,5,2)===0)
render(0,0,0,0)
assert(new Uint8Array(m.memory.buffer,m.maskData(),512*512)[256+261*512])
m.resetWorld();assert.equal(m.elevation(0,5),z)
console.log('Sun stability, voxel floors, tunnels, excavation, rendering and undo passed')
