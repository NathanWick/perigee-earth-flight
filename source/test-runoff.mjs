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
m.bake();m.seedVillage()
const [total,slots,refs]=new Uint32Array(net.buffer,net.byteOffset,3)
const offset=16+total*20+slots*12+refs*4
const lines=new Int32Array(net.buffer,net.byteOffset+16,total*5)
const profiles=new Int16Array(net.buffer,net.byteOffset+offset,(net.length-offset)/2)
const node=(x,y)=>x+','+y
const lower=new Map(),parents=new Map()
const old=262067
for(let k=0;k<old;k++){
 const [x,y,u,v]=lines.subarray(k*5,k*5+4)
 lower.set(node(x,y),profiles[2*k])
 lower.set(node(u,v),profiles[2*k+1])
}
let count=0,wet=0,up=0,branch=0,bad=0
const cells=new Set()
for(let k=old;k<profiles.length/2;k++){
 const [x,y,u,v]=lines.subarray(k*5,k*5+4)
 const a=profiles[2*k],b=profiles[2*k+1]
 assert(a>b&&b>0)
 const to=node(u,v)
 assert.equal(lower.get(to),b)
 lower.set(node(x,y),a)
 if(!parents.has(to))parents.set(to,0)
 if(parents.get(to)===1)branch++
 parents.set(to,parents.get(to)+1)
 cells.add(Math.floor(x/1e6)+','+Math.floor(y/1e6))
 let last=Infinity
 for(let j=0;j<=10;j++){
  const f=j/10,px=x+f*(u-x),py=y+f*(v-y)
  const z=m.terrainLevel(px,py)
  wet+=+(m.waterDepth(px,py)>0)
  up=Math.max(up,z-last);last=z;count++
  if(Math.abs(z-(a+f*(b-a))/16)>.55)bad++
 }
}
console.log({count,wet,up,branch,bad,regions:cells.size})
assert.equal(wet,count)
assert(up<1&&bad===0)
assert(branch>500&&cells.size>40)
