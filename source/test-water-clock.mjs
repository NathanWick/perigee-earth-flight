// Exercise the browser clock adapter, production sandbox layouts and WASM.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {m} from './earth-fixture.mjs'
const src=n=>readFileSync('public/'+n+'.js','utf8')
const clock=Function(src('sky-time')+';return skyTime')()
const alpine=Function('wasm','skyTime',src('alpine').replace('let m,config,nHull','let m=wasm,config,nHull')+';return alpine')(m,clock)
const sites=Function(src('sandbox')+';return fieldExperiments')()
const state=new Float32Array(m.memory.buffer,m.stationData(),128)
function trial(name,speed,frames){
 m.liveFlow(0);m.clearFlood();m.resetWorld();m.liveFlow(1)
 globalThis.fieldSession=name
 const site=sites(m).find(q=>q.id===name)
 globalThis.fieldStation=site
 site.setup();site.run()
 const begin=alpine.waterTime
 const advance=(speed,n)=>{
  clock.set(Date.UTC(2026,8,26),speed,false,true)
  for(let i=0;i<n;i++)alpine.flowStep(.1)
 }
 const meter=()=>name==='mill'?[m.outletVolume(),m.terrainLevel(400,138),m.waterDepth(416,138),m.floodVolume()]:[state[25],state[24],state[30]]
 advance(speed,frames/2)
 const held=meter()
 advance(0,20)
 assert.deepEqual(meter(),held)
 advance(speed,frames/2)
 assert(Math.abs(alpine.waterTime-begin-.1*speed*frames)<1e-6)
 return meter()
}
for(const site of ['mill','pressure']){
 const reference=trial(site,1,80)
 assert(reference[0]>0)
 if(site==='mill')assert(Math.abs(reference[3]-160)<.02)
 else assert(Math.abs(reference[0]*14.4+reference[1]*4-16)<.001)
 for(const speed of [.5,2,4]){
  const measured=trial(site,speed,80/speed)
  measured.forEach((v,i)=>assert(Math.abs(v-reference[i])<.002,JSON.stringify({site,speed,reference,measured})))
 }
 console.log(site,'after 8 simulated seconds at 0.5×, 1×, 2× and 4×, including Hold',reference)
}

// One 60 Hz frame at one day/second spans 24 simulated minutes.
// Use the real clock, station collectors and a river-fed crater.
const rush=86400,frame=1/60
function reset(){
 m.liveFlow(0);m.clearFlood();m.resetWorld();m.worldStreams(1);m.liveFlow(1)
 globalThis.fieldSession=globalThis.fieldStation=null
 clock.set(Date.UTC(2026,8,26),rush,false,true)
}
reset()
const yard=sites(m).find(q=>q.id==='pressure')
globalThis.fieldSession='pressure';globalThis.fieldStation=yard
yard.setup();yard.run()
const start=alpine.waterTime
alpine.flowStep(frame)
assert(Math.abs(alpine.waterTime-start-1440)<1e-6,'one day/sec lost water time')
assert.equal(state[24],0,'open tank should have drained')
assert(Math.abs(state[25]*14.4-16)<.001)
reset()
const bank=[-237824,357624]
assert(m.edit(-239700,355000,12000,44))
assert.equal(m.waterDepth(...bank),0)
alpine.flowStep(frame)
const fastDepth=m.waterDepth(...bank)
assert(fastDepth>100,'river front stalled at calendar speed')
reset()
assert(m.edit(-239700,355000,12000,44))
for(let i=0;i<1440*4;i++)m.flowStep(.25)
assert(Math.abs(fastDepth-m.waterDepth(...bank))<.02)
console.log('At 1 day/s, pressure collector and Colorado crater matched 1440 seconds of flow',fastDepth)

// A finite spill must do the same conservative transfers in fast forward.
// Its remaining work survives a hold and a return to normal speed.
reset()
const mill=sites(m).find(q=>q.id==='mill')
globalThis.fieldSession='mill';globalThis.fieldStation=mill
mill.setup();mill.run()
const before=alpine.waterTime
for(let i=0;i<60;i++)alpine.flowStep(frame)
assert(Math.abs(alpine.waterTime-before-86400)<1e-5)
const volume=m.outletVolume(),pending=alpine.localWaterBacklog
assert(volume>0)
clock.set(Date.UTC(2026,8,27),0,false,true)
alpine.flowStep(1)
assert.equal(alpine.localWaterBacklog,pending)
assert.equal(m.outletVolume(),volume)
clock.set(Date.UTC(2026,8,27),1,false,true)
for(let i=0;i<600&&alpine.localWaterBacklog>.001;i++)alpine.flowStep(frame)
assert(alpine.localWaterBacklog<.001)
const stage=m.waterDepth(416,138),out=m.outletVolume()
assert(Math.abs(m.floodVolume()-160)<.02)
reset()
const referenceMill=sites(m).find(q=>q.id==='mill')
referenceMill.setup();referenceMill.run()
for(let i=0;i<2000;i++)m.flowStep(.25)
assert(Math.abs(out-m.outletVolume())<.005)
assert(Math.abs(stage-m.waterDepth(416,138))<.005)
console.log('One day of mill flow, volume after 60 frames, settled volume and stage',volume,out,stage)

// Calendar jumps must replay a finite spill even when live time is held.
for(const days of [30,60]){
 const mill=sites(m).find(q=>q.id==="mill")
 reset()
 globalThis.fieldSession='mill';globalThis.fieldStation=mill
 mill.setup();mill.run()
 clock.set(Date.UTC(2026,8,26),0,false,true)
 const start=alpine.waterTime,frames=[]
 globalThis.requestAnimationFrame=fn=>frames.push(fn)
 alpine.jumpWater(days*86400)
 for(let i=0;i<600&&frames.length;i++)frames.shift()()
 assert.equal(alpine.waterTime-start,days*86400)
 assert.equal(alpine.settlingWater,false)
 assert.equal(alpine.localWaterBacklog,0)
 assert(Math.abs(m.outletVolume()-out)<.005)
 assert(Math.abs(m.floodVolume()-160)<.02)
 console.log(days,'days from pause, settled outlet',m.outletVolume())
}

// A deadline with spare time may run before the next animation frame.
// The previous jump's queued callbacks must never consume a new jump.
{
 let now=0,simulated=0,calendar=0,autosaves=0
 const frames=[],idle=[],status={hidden:true}
 const env={requestIdleCallback:f=>idle.push(f),document:{getElementById:()=>status},worlds:{auto(){autosaves++}}}
 const scheduler=Function('wasm','performance','globalThis','requestAnimationFrame','paused',
  src('alpine').replace('let m,config,nHull','let m=wasm,config,nHull')+';return alpine')({
   worldRevision:()=>1,flowCalendar(dt){calendar+=dt},flowLocal(dt){simulated+=dt;now++;return true}
  },{now:()=>now},env,f=>frames.push(f),false)
 scheduler.jumpWater(3)
 assert.equal(status.hidden,false)
 assert.equal(simulated,1.25)
 idle.shift()({timeRemaining:()=>20})
 assert.equal(status.hidden,true)
 assert.equal(simulated,3)
 scheduler.jumpWater(2)
 frames.shift()()
 assert.equal(simulated,4.25)
 idle.shift()({timeRemaining:()=>1})
 assert.equal(simulated,4.25)
 frames.shift()()
 assert.equal(simulated,5)
 assert.equal(calendar,5)
 assert.equal(autosaves,2)
 assert.equal(scheduler.settlingWater,false)
 console.log('Idle catch-up, short deadline, stale callbacks and calendar accounting passed')
}
