import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const m=new WebAssembly.Instance(new WebAssembly.Module(read(process.env.WASM||'public/earth3d.wasm'))).exports
m.prepare();m.bake()
const c=new Float32Array(m.memory.buffer,m.config(),256)
const pet=new Float32Array(m.memory.buffer,m.petBuffer(),16)
c.set([0,0,1.72,1,0,0,1.235,1,0,0,0,0,1,0,1,0])
c[20]=c[128]=c[130]=1
for(const t of [10,1])for(const side of [1,-1]){
 c[3]+=.2
 pet.set([124,1,t,0,6,0,1,1.85,0,12366,-5,1,side*1.54,0,-1,0])
 m.render(512,360,1,0)
 const a=m.stillEnd(),b=m.herdEnd()
 const mesh=new Float32Array(m.memory.buffer,m.geometry()+a*16,4*(b-a))
 let lo=99,hi=-99
 for(let i=1;i<mesh.length;i+=4){lo=Math.min(lo,mesh[i]+c[2]);hi=Math.max(hi,mesh[i]+c[2])}
 assert(mesh.length>500&&Math.abs(lo-.006)<.01&&hi>.14&&hi<(t===10?.62:1.24))
 console.log(t===10?'Eagle':'Elk','flank',side,'low/high',lo,hi)
}
