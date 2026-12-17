import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const m=new WebAssembly.Instance(new WebAssembly.Module(read(process.env.WASM||'public/earth3d.wasm'))).exports
m.prepare();m.bake()
const c=new Float32Array(m.memory.buffer,m.config(),256)
const pet=new Float32Array(m.memory.buffer,m.petBuffer(),16)
c.set([0,0,1.72,1,0,0,1.235,1,0,0,0,0,1,0,1,0])
c[20]=c[128]=c[130]=1
function pose(t,x){
 c[3]+=.025
 pet.set([124,1,t,x,6,0,1,1.85,.8,12366,-1,0,.1,0,-1,0])
 m.render(512,360,1,0)
 // Verts in this span belong exclusively to the pet, including its shadow.
 const a=m.stillEnd(),b=m.herdEnd()
 const mesh=new Float32Array(m.memory.buffer,m.geometry()+a*16,4*(b-a))
 assert(mesh.length>120)
 let min=99,max=-99
 for(let i=1;i<mesh.length;i+=4){
  const z=mesh[i]+c[2]
  assert(Number.isFinite(z))
  min=Math.min(min,z);max=Math.max(max,z)
 }
 return [min,max]
}
const animals=[0,1,7,13,15,101],before=animals.map(t=>pose(t,0))
for(let x=-3;x<3;x++)for(let y=4;y<9;y++)m.edit(x,y,4,3)
assert(m.elevation(0,6)>=5&&m.footing(0,6,1)===0)
for(let i=0;i<animals.length;i++){
 const t=animals[i],after=pose(t,0)
 console.log(t,'under roof',after.map(v=>v.toFixed(3)))
 for(const x of [0,2.7,3.08,-2.9,-3.04]){
  const [lo,hi]=pose(t,x)
  assert(lo>-.16&&hi<before[i][1]+.24,'Roof stretched a limb or its shadow for type '+t)
 }
}
