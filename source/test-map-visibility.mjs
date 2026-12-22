// Exercise the real retained geometry and depth-tested software image.
// Keep the park out of the first frames to isolate its actual pixel coverage.
import assert from 'node:assert/strict'
import {m} from './earth-fixture.mjs'
const c=new Float32Array(m.memory.buffer,m.config(),256)
const b=new Int32Array(m.memory.buffer,m.batches(),12)
m.terrainBands()
m.distanceHaze(2)
c[20]=c[131]=c[144]=1
function view(h,offset=0,x=280,y=0,tilt=0){
 const z=h+m.terrainLevel(x,y-offset),pitch=Math.atan2(z-15,offset)+tilt
 const f=Math.cos(pitch),s=Math.sin(pitch)
 c.set([x,y-offset,h,c[3]+1,0,-1,1.235,1,0,0,0,s,f,0,f,-s,0])
 c[21]=z-h
 return {s,f,z}
}
function raster(h,d){
 view(h,d)
 m.render(1280,720,0,0)
 return new Uint8Array(m.memory.buffer,m.framebuffer(),1280*720*4).slice()
}
const poses=[[842,0],[2300,0],[593,1450],[593,2100]]
const bare=poses.map(p=>raster(...p))
m.seedPark()
for(const [j,p] of poses.entries()){
 const v=raster(...p)
 let gold=0
 for(let y=300;y<420;y++)for(let x=580;x<700;x++){
  const i=4*(y*1280+x)
  if(v[i]!==bare[j][i]&&v[i]>1.1*v[i+1]&&v[i+1]>1.2*v[i+2])gold++
 }
 console.log('Visible gold pixels',p,gold)
 assert(gold>120,'missing decks at '+p)
}
c[128]=1
function layer(i){
 assert(b[i]>=0)
 return new Float32Array(m.memory.buffer,m.geometry()+b[i]*16,b[i+1]*4)
}
let residentDecks
function check(h,d=0,expected=56){
 const {s,f,z}=view(h,d)
 m.render(960,540,4,0)
 assert(m.triangles()*48<=m.geometryBytes())
 if(b[4]>=0){
  const v=layer(4),decks=new Set()
  for(let k=0;k<v.length;k+=4){
   const east=v[k],north=v[k+1]*s+v[k+2]*f-d,height=z+v[k+1]*f-v[k+2]*s
   if(Math.abs(height-15)>.02)continue
   const i=Math.round((east+59.5)/20),j=Math.round((north+69.5)/20)
   if(i>=0&&i<7&&j>=0&&j<8)decks.add(7*j+i)
  }
  residentDecks=decks.size
 }
 assert.equal(residentDecks,expected,'deck count at '+[h,d])
 assert(b[5]<18000,'distant boards should be merged')
 assert(b[9]>1000,'empty forest at '+[h,d])
 if(b[8]>=0){
  const trees=layer(8)
  let local=0
  for(let k=0;k<trees.length;k+=4)
   if(Math.abs(trees[k])<480&&Math.abs(trees[k+1]*s+trees[k+2]*f-d)<480)local++
  assert(local>300,'empty basin at '+[h,d])
 }
}
for(const h of [842,859,861,910,1649,1651,1751,2041,2089,2091,2300,2700,2300,842])check(h)
for(const d of [950,1450,1800,2100,2450,1450])check(593,d)
view(593,1450,280,0,.22)
m.render(960,540,4,0)
assert.equal(b[8],-1,'tilt evicted retained crowns')
m.distanceHaze(1,1)
m.renderRange(.7)
check(2300)
assert(m.edit(220,-70,5,44))
assert(m.habitatDestroyed(0))
check(2300,0,55)
view(2300,0,3600,3600)
m.render(960,540,4,0)
assert(b[9]>1000,'missing distant forest outside Pinecrest')
view(3700)
m.render(960,540,4,0)
assert.equal(b[9],0)
m.distanceHaze(1,0)
view(2300)
m.render(960,540,4,0)
assert.equal(b[9],0,'survey range leaked into ordinary flight')
console.log('Map zoom, tilt, edit, range and flight transitions passed')
