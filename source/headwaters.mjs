import {readFileSync as read} from 'node:fs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
const m=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
const mono=(name,mode='L')=>execFileSync('python3',['-c','from PIL import Image;import sys;sys.stdout.buffer.write(Image.open("public/"+sys.argv[1]).convert(sys.argv[2]).tobytes())',name,mode],{maxBuffer:12e6})
const coast=Buffer.concat(['earth-land.png','basin-land.png'].map(name=>mono(name)))
const islands=mono('islands.png'),rivers=mono('waterways.png')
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
// Sample the pre-channel terrain. Emptying the spatial index leaves the
// climate and land data in place and suppresses all previous valley cuts.
new Uint32Array(m.memory.buffer,m.lineIndex()+16+net.readUInt32LE(0)*20,262144*3).fill(0)
m.bake()
const dy=Math.PI*6371000/180,dx=dy*Math.cos(33.31*Math.PI/180)
const N=129,step=840,samples=new Float32Array(N*N)
for(const [name,lat,lon] of JSON.parse(read('source/peaks.json'))){
 const x=Math.round((lon+111.7462)*dx),y=Math.round((lat-33.31)*dy)
 for(let i=0;i<N*N;i++)samples[i]=m.terrainLevel(x+(i%N-64)*step,y+((i/N|0)-64)*step)
 process.stdout.write(Buffer.from(samples.buffer))
}
