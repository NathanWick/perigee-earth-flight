// Run after rebuilding the surface engine. Geometry, rivers and snow come
// from the actual terrain functions. Coastlines and weather are separate.
import {readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
const m=new WebAssembly.Instance(new WebAssembly.Module(readFileSync('public/earth3d.wasm'))).exports
// "node source/bake-flight.mjs uplands" bakes one tile and leaves the
// rest alone. Without a name, all tiles and the waterways are rebuilt.
// "--land" bakes the pair for the second recipe of landform.h instead.
const args=process.argv.slice(2),land=args.includes('--land')
const only=args.find(a=>a!=='--land')
if(land)m.worldLand(1)
m.prepare();m.bake()
const height=new Uint16Array(m.memory.buffer,m.approachHeights(),16384)
const rgba=new Uint8Array(m.memory.buffer,m.approachColors(),65536)
// Meadow and forest tints do not repeat with the ridges. Bake an extra
// border of the next period and fade it into the first rows and columns.
const border=128
const fold=(src,size)=>{
 const n=size+border,out=Buffer.alloc(size*size*4)
 const share=i=>i<border?(i+.5)/border:1
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
  const a=share(i),b=share(j)
  for(let c=0;c<4;c++){
   const at=(u,v)=>src[(v*n+u)*4+c]
   const row=v=>a*at(i,v)+(a<1?(1-a)*at(i+size,v):0)
   out[(j*size+i)*4+c]=Math.round(b*row(j)+(b<1?(1-b)*row(j+size):0))
  }
 }
 return out
}
for(const [name,size,rows,x,y] of [['uplands',512,512,32768,32768],['valleys',1024,768,-6144,-6144]]){
 const repeats=name==='uplands',w=size+(repeats?border:0),h=rows+(repeats?border:0)
 if(only&&name!==only)continue
 // Uplands repeats every 8192 m and is rotated later by rockChart. Bake
 // the plain survey, or it holds one turned and unrelated piece of it.
 m.reliefReference(repeats)
 const pixels=Buffer.alloc(w*h*4)
 // Supersample 16 m cells at four positions. Include stream edges in
 // their covered area rather than testing one point every 128 metres.
 for(let j=0;j<h;j+=128)for(let i=0;i<w;i+=128){
  const sum=new Uint32Array(65536)
  for(const dx of [-4,4])for(const dy of [-4,4]){
   m.approachRows(0,128,x+16*(i+64)+dx,y+16*(j+64)+dy,-.62,-.55,.56,1,16)
   for(let n=0;n<16384;n++){
    for(let c=0;c<3;c++)sum[n*4+c]+=rgba[n*4+c]
    sum[n*4+3]+=height[n]
   }
  }
  for(let n=0;n<16384;n++){
   const idx=4*((j+(n>>7))*w+i+(n&127))
   for(let c=0;c<3;c++)pixels[idx+c]=Math.round(sum[4*n+c]*.25)
   pixels[idx+3]=Math.min(255,Math.max(1,Math.round((sum[4*n+3]/32-2048)/5+32)))
  }
 }
 execFileSync('python3',['-c',`from PIL import Image
import sys
img=Image.frombytes("RGBA",(${size},${rows}),sys.stdin.buffer.read())
img.save("public/${name}${land?'-2':''}.webp",quality=94,method=5,exact=True)`],{input:repeats?fold(pixels,size):pixels})
}
m.reliefReference(0)
if(only||land)process.exit()

 // Fractional water coverage per 8 m cell. Subsamples use exactly the
 // same signed distance as the water material in the landing renderer.
 const rivers=Buffer.alloc(2048*1536)
 for(let y=0;y<1536;y++)for(let x=0;x<2048;x++){
  const east=x*8-6144,north=y*8-6144
  let count=0
  if(m.shoreDistance(east,north)>12)continue
  for(const i of [-3,-1,1,3])for(const j of [-3,-1,1,3])count+=+(m.shoreDistance(east+i,north+j)<0)
  rivers[x+2048*y]=Math.round(255*count/16)
 }
 execFileSync('python3',['-c',`from PIL import Image
import sys
Image.frombytes("L",(2048,1536),sys.stdin.buffer.read()).save("public/waterways.png",optimize=True)`],{input:rivers})
