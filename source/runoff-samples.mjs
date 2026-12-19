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
const net=gunzipSync(read(process.argv[2]))
new Uint8Array(m.memory.buffer,m.lineIndex(),net.length).set(net)
const dem=mono("district.png","RGB").filter((v,i)=>i%3===0)
new Uint8Array(m.memory.buffer,m.cityDEM(),dem.length).set(dem)
const grid=mono('watershed.png','RGB').filter((v,i)=>i%3!==0)
new Uint8Array(m.memory.buffer,m.climateGrid(),grid.length).set(grid)
assert(m.openChart(net.length))
if(process.argv[3]==='verify'){
 m.bake()
 const [n,s,r]=new Uint32Array(net.buffer,net.byteOffset,3)
 const profiles=new Int16Array(net.buffer,net.byteOffset+16+20*n+12*s+4*r)
 const lines=new Int32Array(net.buffer,net.byteOffset+16,n*5)
 const blocked=[]
 for(let k=262067;k<profiles.length/2;k++){
  const [x,y,u,v]=lines.subarray(k*5,k*5+4)
  const a=profiles[2*k],b=profiles[2*k+1]
  let last=Infinity
  for(let i=0;i<=40;i++){
   const t=i/40,px=x+t*(u-x),py=y+t*(v-y)
   const z=m.terrainLevel(px,py)
   if(z>last+.25||Math.abs(z-(a+t*(b-a))/16)>.35||m.waterDepth(px,py)<=0){
    blocked.push(k);break
   }
   last=z
  }
 }
 process.stdout.write(JSON.stringify(blocked))
}else{
// The original index remains installed. Sample real hills and exclude
// edges which would cross a different river or run out into the sea.
const [half,stride,...sites]=JSON.parse(read(0,'utf8'))
const out=new Float32Array(sites.length*(2*half+1)**2*2)
let k=0
for(const [u,v] of sites){
 for(let j=-half;j<=half;j++)for(let i=-half;i<=half;i++){
  const x=u+i*stride,y=v+j*stride
  out[k++]=m.terrainLevel(x,y)
  out[k++]=m.soilAt(x,y)===1?m.channelDistance(x,y):-1
 }
}
process.stdout.write(Buffer.from(out.buffer))
}
