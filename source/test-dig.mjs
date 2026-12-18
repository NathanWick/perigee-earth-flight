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
assert(m.terrainLevel(0,0)<-3.5)
for(let i=0;i<8;i++)assert(m.edit(0,0,50,32)>0)
assert.equal(m.terrainLevel(0,0),0)
assert.equal(m.edit(0,0,35,32),0)
assert.equal(m.edit(0,0,-999,32),0)
m.edit(0,0,0,1)
assert.equal(m.edit(0,0,-35,32),0)
assert.equal(m.edit(7200,135,-35,32),0)
console.log('Updated WebGL terrain vertices and software pixels, depth, refill, foundation and water protection passed')

// Inspect a horizontal slice through the actual wall triangles. A square
// shaft has sqrt(2) times as much room on the diagonals as on its axes.
m.resetWorld()
for(let i=0;i<20;i++)assert(m.edit(0,0,-50,32)>0)
aim(0,0,-6)
m.render(300,200,2,0)
const segments=[]
const ink=new Uint8Array(m.memory.buffer,m.geometry(),geometry.byteLength)
for(let i=ranges[4];i<ranges[4]+ranges[5];i+=3){
 const tag=ink[i*16+15]
 if(tag<216||tag>252)continue
 const pts=[]
 for(let e=0;e<3;e++){
  const a=4*(i+e),b=4*(i+(e+1)%3)
  const z0=geometry[a+2],z1=geometry[b+2]
  if((z0<.17)===(z1<.17))continue
  const t=(.17-z0)/(z1-z0)
  pts.push([geometry[a]+t*(geometry[b]-geometry[a]),geometry[a+1]+t*(geometry[b+1]-geometry[a+1])])
 }
 if(pts.length===2)segments.push(pts)
}
const radii=Array.from({length:64},(_,i)=>{
 const angle=(i+.15)*Math.PI/32,u=Math.cos(angle),v=Math.sin(angle)
 let r=Infinity
 for(const [[x,y],[p,q]] of segments){
  const dx=p-x,dy=q-y,d=u*dy-v*dx
  const t=(x*v-y*u)/d,s=(x*dy-y*dx)/d
  if(t>=0&&t<=1&&s>0)r=Math.min(r,s)
 }
 return r
})
const min=Math.min(...radii),max=Math.max(...radii)
console.log('Shaft cross-section',segments.length,'segments, 64 rays, min/max radius',min,max)
assert(min>.53&&max<1.3,'shaft must have a closed wall with head clearance')
assert(max/min<1.38,'excavated shaft is too square')
assert.equal(m.footing(0,0,-9.8),-10)
