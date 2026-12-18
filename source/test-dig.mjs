// Inspect the triangles and CPU pixels, independently of the walking API.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const m=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
m.prepare();m.bake()
const c=new Float32Array(m.memory.buffer,m.config(),256)
const ranges=new Int32Array(m.memory.buffer,m.batches(),12)
const geometry=new Float32Array(m.memory.buffer,m.geometry(),4*1000000)
function aim(x,y,z){
 c.set([x,y,4,1,0,0,1.25,1,0,0,0,1,0,0,0,-1,0])
 c[20]=1;c[21]=z-4;c[128]=1;c[131]=1
}
function pixels(){
 m.render(300,200,0,0)
 return new Uint32Array(m.memory.buffer,m.framebuffer(),300*200).slice()
}
function depth(){
 m.render(300,200,2,0)
 const start=ranges[2],end=start+ranges[3]
 assert(start>=0&&end>start,'land upload missing after edit')
 let closest=Infinity
 for(let i=start;i<end;i++){
  if(geometry[i*4]===0&&geometry[i*4+1]===0)closest=Math.min(closest,geometry[i*4+2])
 }
 return closest
}
aim(0,0,4)
const before=pixels()
assert.equal(depth(),4)
const rev=m.worldRevision()
assert(m.edit(0,0,-35,32)>0)
assert(m.worldRevision()>rev)
assert(Math.abs(depth()-4.35)<.001)
assert.equal(m.footing(0,0,.1),m.terrainLevel(0,0))
assert.equal(m.terrainLevel(3,0),0)
const after=pixels()
assert(after.filter((v,i)=>v!==before[i]).length>5000)
for(let i=0;i<10;i++)m.edit(0,0,-35,32)
assert.equal(m.terrainLevel(0,0),-3)
assert.equal(m.edit(0,0,-35,32),0)
for(let i=0;i<6;i++)m.edit(0,0,50,32)
assert.equal(m.terrainLevel(0,0),0)
assert.equal(m.edit(0,0,35,32),0)
assert.equal(m.edit(0,0,-999,32),0)
m.edit(0,0,0,1)
assert.equal(m.edit(0,0,-35,32),0)
assert.equal(m.edit(7200,135,-35,32),0)
console.log('Updated WebGL terrain vertices and software pixels, depth, refill, foundation and water protection passed')
