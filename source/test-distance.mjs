import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
const m=new WebAssembly.Instance(new WebAssembly.Module(read(process.argv[2]||'public/earth3d.wasm'))).exports
m.prepare();m.bake()
const p=new Float32Array(m.memory.buffer,m.config(),256)
const x=2265673,y=-748810,z=Math.round(m.terrainLevel(x,y))
const w=640,h=400
function render(mode,down,ox=.63){
 const a=Math.cos(down),b=Math.sin(down)
 p.set([x+ox,y-3,1.72,4,0,0,1.23,1,0,0,0,b,a,0,a,-b,0,0,0,0])
 p[128]=1;p[243]=1;p[241]=(x+ox)-p[0];p[242]=0
 m.render(w,h,mode,0)
}
const data=new Uint32Array(m.memory.buffer,m.grass(),2048**2)
for(let i=0;i<data.length;i++)data[i]=Math.imul(1737991,i^(i>>>11))>>>0
render(0,Math.PI/2)
const img=new Uint32Array(m.memory.buffer,m.framebuffer(),w*h)
let runs=0
for(let i=160;i<240;i++)for(let j=180;j<460;j++){
 const k=i*w+j
 if(img[k]===img[k+1]&&img[k+1]===img[k+2])runs++
}
console.log('Repeated triples on a nonuniform surface at 2386km',runs,'of 22400')
for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)m.edit(x+i,y+j,z,i+2)
for(let i=-1;i<=1;i++)m.edit(x+i,y+1,z+1,1)
let worst=0
for(const ox of [.33,.63,.76,.94]){
 render(1,0,ox)
 const vertices=new Float32Array(m.memory.buffer,m.geometry(),m.blockEnd()*4)
 assert(m.blockEnd()>m.last())
 for(let j=m.last()*4;j<vertices.length;j+=4)worst=Math.max(worst,-1-ox-vertices[j],vertices[j]+ox-2)
}
console.log('Trim overhang, m',worst)
assert(worst<=.009)
assert(runs<2000)
