// The far-ground tile repeats every 8192 m. It has to show the same land
// as the engine, and its opposite borders have to meet.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {execFileSync} from 'node:child_process'
const m=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
m.prepare();m.bake()
const tile=execFileSync('python3',['-c','from PIL import Image;import sys;sys.stdout.buffer.write(Image.open("public/uplands.webp").convert("RGBA").tobytes())'],{maxBuffer:4e6})
assert.equal(tile.length,512*512*4)
const land=new Float32Array(m.memory.buffer,m.reliefData(),2048*2048)
let a=0,b=0,aa=0,bb=0,ab=0,count=512*512
for(let j=0;j<512;j++)for(let i=0;i<512;i++){
 let z=0
 for(let v=0;v<4;v++)for(let u=0;u<4;u++)z+=land[(j*4+v)*2048+i*4+u]/16
 const h=tile[(j*512+i)*4+3]*5-160
 a+=z;b+=h;aa+=z*z;bb+=h*h;ab+=z*h
}
const match=(ab/count-a*b/count**2)/Math.sqrt((aa/count-(a/count)**2)*(bb/count-(b/count)**2))
assert(match>.99,`tile heights follow the terrain, correlation ${match.toFixed(3)}`)
const step=(p,q)=>Math.abs(tile[p*4]-tile[q*4])+Math.abs(tile[p*4+1]-tile[q*4+1])+Math.abs(tile[p*4+2]-tile[q*4+2])
let inside=0,across=0,up=0
for(let k=0;k<512;k++){
 for(let i=0;i<511;i++)inside+=step(k*512+i,k*512+i+1)/511
 across+=step(k*512+511,k*512);up+=step(511*512+k,k)
}
assert(across<inside*1.4&&up<inside*1.4,`borders meet: ${[across,up,inside].map(n=>(n/512).toFixed(1))}`)

console.log('Ground tile:',match.toFixed(4),(across/512).toFixed(1),(up/512).toFixed(1),(inside/512).toFixed(1))
