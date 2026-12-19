import assert from 'node:assert/strict'
import {m} from './earth-fixture.mjs'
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

// The float32 coordinate spacing here is 2 m. A real tree fits entirely
// inside that spacing. Its trunk and the cut must still have a full ring.
const c=new Float32Array(m.memory.buffer,m.config(),256)
assert(m.findTree(17500002,3912639.75,0,m.elevation(17500002,3912639.75),0))
const [x,y,h,lo,hi]=c.slice(162,167)
const z=m.terrainLevel(x,y)
m.setCut(x,y,1.08)
for(const wounded of [false,true]){
 if(wounded)assert(m.notch(x,y,Math.PI/2,.56)>0)
 c.set([x,y-3,1.72,1,0,0,1.235,1,0,0,0,0,1,0,1,0])
 c[20]=c[128]=c[131]=c[170]=1;c[21]=z
 c[169]=hi;c.set([x,y,h,lo,.6,1,0],183)
 m.prepareFrame(900,540,2,0)
 const start=m.visualPass(7),end=m.visualPass(8)
 const v=new Float32Array(m.memory.buffer,m.geometry()+start*16,(end-start)*4)
 const ring=new Set()
 for(let i=0;i<v.length;i+=4){
  const height=v[i+1]+1.72
  if(wounded&&Math.abs(height-1.08)>.12)continue
  if(Math.abs(v[i])<.65&&Math.abs(v[i+2]-3)<.65)ring.add(Math.round(v[i]*1000))
 }
 assert(ring.size>=8,'collapsed tree cross section '+ring.size)
 m.finishFrame()
}
console.log('Remote tree and axe notch retained their circumference beyond 17,000 km')
