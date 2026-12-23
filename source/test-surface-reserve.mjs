// Reproduce the Mirage Springs report with the real survey, including
// water falling into an excavation and several large pours at its mouth.
import assert from 'node:assert/strict'
import {m} from './earth-fixture.mjs'
m.worldStreams(1);m.liveFlow(1)
const x=3600,y=-3600
const tick=t=>{for(let i=0;i<t*4;i++)m.flowStep(.25)}
const level=()=>m.terrainLevel(x,y)
const depth=u=>m.waterDepth(x+u,y)
const mass=()=>{
 let sum=0
 for(let i=-90;i<=90;i++)for(let j=-85;j<=85;j++)sum+=m.waterDepth(x+i,y+j)
 return sum
}
const full=level(),initial=mass()
assert(initial>30000&&full>16)
const config=new Float32Array(m.memory.buffer,m.config(),256)
function drawnSurface(t,expected){
 // Inspect the submitted vertices, including across the original bank.
 config.set([x+65,y,14,t,0,-1,1.23,1,0,0,0,1,0,0,0,-1,0])
 config[20]=1;config[21]=full
 const start=m.prepareFrame(880,512,2,0),end=m.visualPass(9)
 const v=new Float32Array(m.memory.buffer,m.geometry(),end*4)
 const tags=new Uint32Array(v.buffer,v.byteOffset,v.length)
 let count=0
 const columns=new Set()
 for(let k=start*4;k<end*4;k+=4){
  const tag=tags[k+3]>>>24
  if(tag<10||tag>50||Math.abs(v[k+1])>1||Math.abs(v[k])>9)continue
  const z=full+14-v[k+2]
  assert(Math.abs(z-expected)<.32,'floating water vertex '+[v[k],v[k+1],z,expected])
  columns.add(Math.round(v[k]));count++
 }
 assert(count>100&&columns.size>=18,'missing water over the excavation')
}
function cut(from,to){
 for(let i=from;i>=to;i-=2)for(let z=19;z>=9;z-=2)
  for(let j=-2;j<=4;j+=2)m.edit(x+i,y+j,z*100,34)
}
function roundTrip(){
 const before=level(),active=m.waterWork()&8
 const blocks=Array.from({length:8},(_,k)=>new Uint8Array(m.memory.buffer,m.waterPort(),m.saveWater(k)*32).slice())
 m.clearFlood();m.resetWorld();cut(75,61)
 for(const [k,a] of blocks.entries()){
  new Uint8Array(m.memory.buffer,m.waterPort(),a.length).set(a)
  assert(m.loadWater(k,a.length/32))
 }
 assert(m.loadWater(8,0))
 assert.equal(level(),before)
 assert.equal(m.waterWork()&8,active)
 assert(Math.abs(mass()-initial)<.05)
}
cut(75,65);tick(4)
assert.equal(depth(72),0,'a pit behind an intact bank must stay dry')
cut(63,61);tick(2)
assert(m.waterWork()&8)
assert(level()<full&&depth(63)>0)
roundTrip()
tick(48)
const drained=level()
assert(drained<full-.06&&depth(72)>7)
assert(Math.abs(m.terrainLevel(x+72,y)-drained)<.003)
assert(Math.abs(mass()-initial)<.05)
assert.equal(m.waterWork(),0)
drawnSurface(50,drained)
const gauge=new Float32Array(m.memory.buffer,m.lakeGauge(x+59,y,17),2)
assert(gauge[0]===1&&gauge[1]<-.06)
roundTrip()
for(let i=0;i<4;i++){
 assert(m.pourWater(x+67,y,600))
 tick(4)
 assert(Math.abs(m.terrainLevel(x+67,y)-level())<.04)
 assert(Math.abs(mass()-initial-600*(i+1))<.05)
 drawnSurface(54+i*4,level())
}
tick(120)
// The lake now stands over its old shore. That dry ground takes the extra
// water, and the lake itself loses nothing.
const budget=()=>mass()+m.floodAbsorbed()-initial-2400
assert.equal(m.waterWork()&8,0)
assert(level()>full&&Math.abs(budget())<.05)
assert.equal(m.floodOut(),0)
// Earthworks outside the affected catchment leave a settled lake asleep.
assert(m.edit(400,138,1000,29))
m.flowStep(1/30)
assert.equal(m.waterWork()&8,0)
assert(Math.abs(budget())<.05)
tick(1500)
const rested=level()
assert(m.floodAbsorbed()>200&&rested>full-.01,'an overfull lake sinks to its old shore and no further')
assert.equal(m.waterWork()&8,0)
assert(Math.abs(budget())<.05)
console.log('Surveyed lake, breached bank, trench, save and four pours',{initial,full,drained,final:level()})
