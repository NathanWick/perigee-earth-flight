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
// Use the same presets, metre chart and actual approach textures as Studio.
const sc=Math.PI*6371000/180
function scene(name,lat,lon){
 const x=(lon+111.7462)*sc*Math.cos(33.31*Math.PI/180),y=(lat-33.31)*sc
 const frames=[]
 for(const spacing of [128,32,8]){
  m.approachRows(32,96,x,y,0,0,1,1,spacing,32,96)
  const data=new Uint8Array(m.memory.buffer,m.approachColors(),128*128*4)
  let a=[0,0,0]
  for(let j=32;j<96;j++)for(let i=32;i<96;i++)
   for(let k=0;k<3;k++)a[k]+=data[(i+128*j)*4+k]/4096
  frames.push(a.map(Math.round))
 }
 let stands=0
 for(let j=-20;j<=20;j++)for(let i=-20;i<=20;i++){
  const u=x+i*7,v=y+j*7
  stands+=m.findTree(u,v,0,m.elevation(u,v),0)
 }
 console.log(name,frames,stands)
 return {frames,stands}
}
const sahara=scene('Sahara',23.4,12.6),amazon=scene('Amazon',-3.3,-62.5),ice=scene('Greenland',74,-43)
for(const [r,g,b] of sahara.frames)assert(r>g+20&&g>b+20)
for(const [r,g,b] of amazon.frames)assert(g>r+18&&g>b+8)
for(const [r,g,b] of ice.frames)assert(Math.min(r,g,b)>209)
assert(amazon.stands>100&&sahara.stands<5&&ice.stands===0)
