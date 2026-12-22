// Follow the wet cross-section, independently of the engine's bend function.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {m} from './earth-fixture.mjs'
m.worldStreams(1)
m.liveFlow(1)
function reset(){
 m.liveFlow(0);m.clearFlood();m.resetWorld();m.liveFlow(1)
}
function advance(t){for(let n=0;n<4*t;n++)m.flowStep(.25)}
function axis(cx,y){
 let best=0,x
 for(let i=cx-110;i<=cx+110;i++){
  const edge=m.shoreDistance(i,y)
  if(edge<best){best=edge;x=i}
 }
 assert(best< -4,'missing channel at '+[cx,y])
 return x
}
function velocity(x,y){
 return new Float32Array(m.memory.buffer,m.waterMotion(x,y,m.terrainLevel(x,y)-.25),4).slice(2)
}
// The terrain blend used to carry the river hundreds of metres up a ridge.
// The southward current continued even after the visible water faded.
for(const [cx,cy] of [[0,3600],[-3600,0],[-3600,3600],[3600,0]]){
 let last=Infinity
 for(let j=1700;j>=-1750;j-=5){
  const y=cy+j,x=axis(cx,y),z=m.terrainLevel(x,y)
  assert(m.waterDepth(x,y)>1)
  assert(z<=last+.002,'uphill at '+[x,y]+': '+last+' → '+z)
  last=z
 }
 const mouth=axis(cx,cy-1700)
 assert.equal(velocity(mouth,cy-1700)[1],0)
 assert.equal(m.waterDepth(mouth,cy-1790),0)
 assert(m.terrainLevel(mouth,cy-1790)>last)
 console.log('Downhill to receiving pool',cx,cy,last)
}
// Lowering a channel with the level brush changes depth, not the supply.
// Raising an obstruction should run the same dam solver as a shovel.
reset()
assert(m.levelRegion(0,3600,100,300))
advance(40)
assert(m.waterDepth(0,3600)>15)
assert(Math.abs(m.terrainLevel(0,3600)-17)<.02)
reset()
assert(m.edit(0,3600,55,45))
advance(10)
assert.equal(m.waterDepth(0,3600),0)
assert(m.riverStatus(0,3600)>=3&&m.waterWork())
assert(m.terrainLevel(20,3660)>17.54)
advance(10)
assert(m.waterDepth(-24,3520)<.05,'downstream should drain before overflow')
advance(100)
assert(m.waterDepth(-24,3520)>1&&!m.waterWork(),'spill should reconnect and settle')
assert.equal(m.waterDepth(0,3600),0,'overflow must leave the high part of the barrier intact')
reset()
assert(m.edit(0,3600,135,44))
const phone=new Float32Array(m.memory.buffer,m.waterSurvey(-29,3500),8+241*3)
assert(phone[0]===3&&phone[1]>20,'expected a river supply line on the far slope')
for(let i=1;i<phone[1];i++)assert(phone[10+3*i]>=phone[7+3*i]-.002,'phone traces uphill to supply')
for(const dt of [0,2,6,90]){
 advance(dt)
 for(let j=-120;j<=120;j+=4){
  const x=Math.round(.48*(62*Math.sin(.007*j)+20*Math.sin(.016*j))),y=3600+j
  assert(m.waterDepth(x,y)>1)
  const [u,v]=velocity(x,y),z=m.terrainLevel(x,y)
  assert(m.terrainLevel(x+u,y+v)<=z+.015,'current climbs out of cut at '+[x,y,z,u,v])
 }
}
assert(!m.waterWork()&&!m.flowTiles())
assert(m.waterDepth(0,3600)>15&&velocity(0,3600)[1]<0)

// An independent drawn reach has the same gravity rule and keeps its
// direction through the cut after the rising pool reconnects both ends.
function draw(){
 new Int32Array(m.memory.buffer,m.riverPen(),4).set([-3400,0,-2800,0])
 assert(m.drawRiver(2,10,1700,1100))
 assert(m.edit(-3100,0,90,44))
}
reset();draw()
assert(velocity(-3030,0)[0]<0)
advance(2)
const front=m.terrainLevel(-3100,0)
const state=Array.from({length:8},(_,i)=>{
 const bytes=m.saveWater(i)*32
 return new Uint8Array(m.memory.buffer,m.waterPort(),bytes).slice()
})
m.liveFlow(0);m.resetWorld();draw();m.liveFlow(1)
for(const [i,bytes] of state.entries()){
 new Uint8Array(m.memory.buffer,m.waterPort(),bytes.length).set(bytes)
 assert(m.loadWater(i,bytes.length/32))
}
assert(m.loadWater(8,0))
assert(Math.abs(m.terrainLevel(-3100,0)-front)<.01)
advance(120)
let prev=Infinity
for(let x=-3250;x<-2950;x++){
 const z=m.terrainLevel(x,0)
 assert(z<prev+.002&&m.waterDepth(x,0)>1,'disconnected or rising after replay at '+x)
 prev=z
}
assert(!m.waterWork()&&velocity(-3100,0)[0]>0)
console.log('Grade, raised obstruction, moving fronts, replay and through flow passed')

// The 8 m coverage texture is shared by the map and both flight renderers.
// Check the terrain material at altitude, as well as the separate wave mesh.
reset()
const mask=execFileSync('python3',['-c',`from PIL import Image
import sys
sys.stdout.buffer.write(Image.open("public/waterways.png").convert("L").tobytes())`],{maxBuffer:4e6})
for(let y=1864;y<=2456;y+=8){
 const x=axis(0,y)
 assert(mask[(y/8+768)*2048+768+Math.round(x/8)]>95,'faded flight river at '+[x,y])
}
const c=new Float32Array(m.memory.buffer,m.config(),256)
const x=44,y=2100,line=m.terrainLevel(x,y),w=512,h=320
for(const height of [22,105,550]){
 c.set([x,y,height,10,0,-1,1.22,1,0,0,0,1,0,0,0,-1,0])
 c[20]=c[128]=c[131]=1;c[21]=line
 c.set([1,.4,.28,.88,1,.45,-.6,-.42,.67],170)
 m.render(w,h,0,0)
 const pixels=new Uint8Array(m.memory.buffer,m.framebuffer(),w*h*4)
 const center=(w*h/2+w/2)*4
 assert(pixels[center+1]>pixels[center]+24&&pixels[center+2]>pixels[center]+24,
  'missing water pigment at '+height+' m '+pixels.slice(center,center+3))
 if(height===22){
  const start=m.prepareFrame(w,h,2,0),end=m.visualPass(9)
  const v=new Float32Array(m.memory.buffer,m.geometry(),end*4)
  const tags=new Uint32Array(v.buffer,v.byteOffset,v.length)
  const rows=new Set()
  for(let i=start*4;i<end*4;i+=4){
   const tag=tags[i+3]>>>24
   if(tag<10||tag>50||Math.abs(v[i])>.01||Math.abs(v[i+1])>8)continue
   assert(Math.abs(line+height-v[i+2]-m.terrainLevel(x,y+v[i+1]))<.24)
   rows.add(Math.round(v[i+1]))
  }
  assert.deepEqual([...rows].sort((a,b)=>a-b),[-8,-6,-4,-2,0,2,4,6,8],'no breaks between successive wave vertices')
 }
}
console.log('Water mesh and software surface at 22, 105 and 550 m passed')
