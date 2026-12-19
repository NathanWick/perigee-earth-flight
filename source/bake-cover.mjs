import {readFileSync as read} from 'node:fs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
const m=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
const mono=(name,mode='L')=>execFileSync('python3',['-c','from PIL import Image;import sys;sys.stdout.buffer.write(Image.open("public/"+sys.argv[1]).convert(sys.argv[2]).tobytes())',name,mode],{maxBuffer:12e6})
const coast=Buffer.concat(['earth-land.png','basin-land.png'].map(name=>mono(name)))
const islands=mono('islands.png')
new Uint8Array(m.memory.buffer,m.coast(),coast.length).set(coast)
m.enableCoast();m.prepare()
import {gunzipSync} from 'node:zlib'
new Uint8Array(m.memory.buffer,m.islands(),islands.length).set(islands)
const net=gunzipSync(read('public/drainage.bin'))
new Uint8Array(m.memory.buffer,m.lineIndex(),net.length).set(net)
const dem=mono("district.png","RGB").filter((v,i)=>i%3===0)
new Uint8Array(m.memory.buffer,m.cityDEM(),dem.length).set(dem)
const grid=mono('watershed.png','RGB').filter((v,i)=>i%3!==0)
new Uint8Array(m.memory.buffer,m.climateGrid(),grid.length).set(grid)
assert(m.openChart(net.length))
m.bake();m.seedVillage()
// Use the same presets, metre chart and actual approach textures as Studio.
const sc=Math.PI*6371000/180
// Offline quadrature over the actual ground material, including slope,
// tree eligibility, frost and rain. Keep rivers and coast coverage in
// their own maps. Premultiplied land weights survive hardware mip filtering.
const W=2048,H=1536,N=4,dx=360*sc*Math.cos(33.31*Math.PI/180)/W,dy=180*sc/H
const pixels=Buffer.alloc(W*H*4), row=new Uint8Array(m.memory.buffer,m.approachColors()+64*128*4,512)
let seq=12345
function jitter(){seq=(Math.imul(seq,1664525)+1013904223)>>>0;return (seq>>>8)/16777216}
for(let j=0;j<H;j++){
 const sums=new Uint32Array(W*4)
 for(let v=0;v<N;v++)for(let u=0;u<N;u++){
  const y=(90-33.31)*sc-(j+(v+jitter())/N)*dy
  for(let i=0;i<W;i+=128){
   const x=(i+64+(u+jitter())/N-W*(180-111.7462)/360)*dx
   m.approachRows(64,65,x,y,0,0,1,1,Math.round(dx),0,128)
   for(let k=0;k<128;k++){
    if(m.soilAt(x+(k-64)*Math.round(dx),y)<.52||row[k*4+3]>128)continue
    const b=(i+k)*4
    for(let c=0;c<3;c++)sums[b+c]+=row[k*4+c]
    sums[b+3]+=255
   }
  }
 }
 for(let i=0;i<W*4;i++)pixels[j*W*4+i]=Math.round(sums[i]/(N*N))
 if(j%256===0)console.log(j,H)
}
execFileSync('python3',['-c','from PIL import Image;import sys;Image.frombytes("RGBA",(2048,1536),sys.stdin.buffer.read()).save("public/ground-cover.webp",lossless=True,method=4)'],{input:pixels})
