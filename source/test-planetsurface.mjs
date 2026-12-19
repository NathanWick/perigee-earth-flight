import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const m=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
m.prepare();m.bake()
const c=new Float32Array(m.memory.buffer,m.config(),256),g=new Float32Array(m.memory.buffer,m.gearData(),12)
const model=read('public/hull.bin')
new Uint8Array(m.memory.buffer,m.hull(),model.length).set(model)
const z=m.otherFloor(2,3,4,1000,1900)
assert(Math.abs(z-m.otherFloor(2,4,3,1000-8192,1900+8192))<.001)
for(let tile=-20;tile<=20;tile++)assert(Math.abs(m.otherFloor(2,tile,3,8192,615)-m.otherFloor(2,tile+1,3,0,615))<.001)
let fixed
for(let i=0;i<=8;i++){
 const a=i*Math.PI/4,s=Math.sin(a),u=Math.cos(a)
 const dx=20*s,dy=20*u
 c.set([1000-dx,1900-dy,4,1,0,-1,1.17,u,-s,0,0,0,1,s,u,0,1,dx,dy,0,1,z,0])
 c.set([1000,1900,1,220,120,65,1,z],112)
 c.set([.4,.3,.8],171)
 g.fill(NaN)
 m.surfaceCrew(320,180,model.length/16,2,2,3,4)
 for(let j=0;j<12;j+=4){
  assert.equal(g[j+3],1)
  assert(Math.abs(g[j+2]-m.otherFloor(2,3,4,g[j],g[j+1])+.006)<.003)
 }
 fixed??=g.slice()
 assert.deepEqual(g,fixed)
}
console.log('Mars height agrees across tiles and all three feet stay grounded through 360 degrees')
m.seedVillage()
const nest=()=>m.nestSite(10,62,0,2468)
assert(nest())
const [x,y,h]=c.slice(153,156)
assert(m.petTrunk(x,y,.12)&&h>3)
assert(Math.hypot(c[150]-x,c[151]-y)<h*.5)
m.fell(Math.floor(x),Math.floor(y))
assert(!m.petTrunk(x,y,.12))
assert(!nest()||Math.hypot(c[153]-x,c[154]-y)>1)
console.log('Birds occupy a living tree and release the site when felled')
