// Exercise the same clock gate and WebAssembly passes as normal play.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {m} from './earth-fixture.mjs'
const source=read('public/pacing.js','utf8')
const load=Function(source.split('const ambientLoad=')[0]+'; return encounterBudget()')()
let t=0
function tick(n,dt){for(let i=0;i<n;i++)load.sample(t+=dt)}
tick(64,1000/60)
tick(1,120)
tick(30,1000/60)
assert.equal(load.level,0,'one hitch')
tick(60,22)
assert.equal(load.level,1)
tick(24,39)
assert.equal(load.level,2)
tick(55,1000/60)
assert.equal(load.level,2,'retain through a short recovery')
tick(80,1000/60)
assert.equal(load.level,0)
tick(24,39)
tick(1,8000)
assert.equal(load.level,0,'a suspended tab restarts sampling')

const hull=read('public/hull.bin')
new Uint8Array(m.memory.buffer,m.hull(),hull.length).set(hull)
const c=new Float32Array(m.memory.buffer,m.config(),256)
const batch=new Int32Array(m.memory.buffer,m.batches(),12)
const far=new Int32Array(m.memory.buffer,m.terrainBands(),4)
const pose=new Float32Array(m.memory.buffer,m.parked(),16)
const frame=(mode=4)=>{
 c[3]+=1/60
 m.render(960,540,mode,hull.length/16)
}
c.set([3600,-140,97,0,0,-1,1.235,1,0,0,0,.6,.8,0,.8,-.6,2])
c[20]=c[131]=1;c[21]=m.elevation(c[0],c[1]);c[22]=97
c.set([0,-2,12,1,0,0,0,1,0,0,0,1],100)
m.vectorDrive(0,0)
frame()
assert(batch[2]>=0&&batch[3]>0&&batch[9]>0&&far[3]>0)
assert.equal(pose[15],1)
assert.equal(pose[11],0)
m.vectorDrive(.8,.95)
c[1]++
frame()
assert(batch[2]<0&&batch[8]<0&&far[2]<0,'moving flight retains terrain and trees')
assert(pose[7]>.7&&pose[11]===1,'drive and swivel stay live')
// Switching worlds must not leave the Earth GPU path in charge of
// the software surface renderer. Look for the actual chase hull pixels.
c.set([0,0,0,220,120,65,1,0],112)
const pixels=new Uint32Array(m.memory.buffer,m.framebuffer(),320*180)
m.surfaceCrew(320,180,hull.length/16,2,2,3,4)
const withHull=pixels.slice()
c[16]=0
m.surfaceCrew(320,180,hull.length/16,2,2,3,4)
assert(withHull.filter((v,i)=>v!==pixels[i]).length>250,'chase ship visible after leaving Earth')
c[16]=2
frame()
c[16]=0
frame()
assert.equal(pose[15],0,'no external ship in pilot view')
c[22]=21;c[16]=2;c[2]=21
frame(1)
c[22]=c[2]=97
frame()
assert(batch[2]>=0&&batch[8]>=0,'returning from the landing pass rebuilds')
m.chartScale(.79)
frame()
assert(batch[2]>=0&&far[2]>=0,'a large chart change invalidates the horizon')
m.chartScale(1)
c[128]=1;c[16]=0;c[22]=c[2]=1.72
frame(2)
assert.equal(pose[15],0)
assert(batch[8]>=0&&batch[10]>=0)
const w=new Float32Array(m.memory.buffer,m.stemData(),16)
w.set([3600,-137,1,3602,-137,1,.18,0x70432a,4,0,0,0,0,0,0,-1])
for(let j=0;j<25;j++){
 w[2]=w[5]=1+j*.01;m.stemSize(1,1)
 frame(2)
 assert(batch[8]<0,'dragging a preview does not invalidate the tree buffer')
}
w[15]=0;m.stemSize(1,1)
frame(2)
assert(batch[8]>=0&&batch[10]>=0,'placed wood updates the footprint immediately')
function herd(pressure){
 m.spawnPressure(pressure);frame(2)
 const ids=new Uint32Array(m.memory.buffer,m.trailTargets(),5*m.trailCount())
 return [...ids].filter((_,i)=>i%5===0)
}
const active=herd(0)
assert(active.length>0)
assert.deepEqual(herd(2),active,'resident animals remain present')
c[0]=0;c[1]=-18;c[21]=m.elevation(0,-18)
const close=herd(2)
assert(close.length>0&&m.pendingHerds()>0,'only distant arrivals deferred')
let waiting=m.pendingHerds()
for(let j=0;j<125&&waiting;j++){
 herd(0)
 assert(m.pendingHerds()===waiting-1,'recover one distant territory at a time')
 waiting=m.pendingHerds()
}
assert.equal(waiting,0)
c[0]=-3600;c[127]=1
herd(2)
assert.equal(m.pendingHerds(),0,'shared wildlife bypasses local pressure')
console.log('Frame pressure, flight buffers, active boosters, settled wood and wildlife continuity passed')

{
 const cfg=new Float32Array(m.memory.buffer,m.config(),256)
 cfg.set([-3579,0,1.72,45,0,0,1.19,1,0,0,0,.4,.916,0,.916,-.4,0])
 cfg[128]=cfg[20]=1;cfg[21]=m.walkHeight(-3579,0)
 m.render(960,540,2,0);m.render(960,540,2,0)
 for(let y=0;y<3;y++){
  assert(m.edit(-3579,y,-51200001,19))
  m.render(960,540,2,0)
  assert(batch[2]>=0&&batch[10]>=0,'till refreshes soil and ground cover')
  assert([4,6,8].every(i=>batch[i]===-1)&&far[0]===-1&&far[2]===-1,'tilling must retain scenery and distant terrain')
 }
}
