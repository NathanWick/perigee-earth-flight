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
