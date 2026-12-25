// Animals take their time. Watched for two minutes, land animals may not flit
// from one thing to the next or keep turning, and nobody lies about hungry.
// Build 396 changed its mind 29 times a minute on the prairie, and turned
// through seven full circles in that time.
// To explore: node source/test-calm-animals.mjs [minutes] [place...]
import assert from 'node:assert/strict'
import {m} from './earth-fixture.mjs'
const [minutes='2',...want]=process.argv.slice(2)
const places={savanna:[0,-3600],prairie:[-3600,-3600],wolves:[3600,3600],plains:[-3600,3600],deerwood:[0,-60]}
if(!want.length)want.push('prairie','wolves')
const [REST,FLEE,WATCH,CHASE]=[0,4,6,8],alarmed=[FLEE,WATCH,7,CHASE,14,15]
const c=new Float32Array(m.memory.buffer,m.config(),256),row=(p,n)=>new Float64Array(m.memory.buffer,p,n)
m.worldStreams(1);m.liveFlow(1)
for(const name of want){
 const [x,y]=places[name],last=new Map(),rests=[]
 let time=0,seconds=0,switches=0,turned=0,idle=0,rested=0
 m.resetWorld();m.clearErased();m.seedVillage()
 for(let j=0;j<(+minutes+.5)*600;j++){
  time+=.1
  c.set([x,y,1.72,time,0,0,1.235,1,0,0,0,0,1,0,1,0,0])
  c[20]=c[128]=c[131]=c[134]=1;c[144]=2;c[147]=0;c[21]=m.elevation(x,y)
  c.set([1,-.6,-.42,.67,1,.45,-.6,-.42,.67],170)
  m.prepareFrame(96,54,1,0);m.visualPass(1)
  if(j<300)continue
  const n=m.trailCount(),ids=new Uint32Array(m.memory.buffer,m.trailTargets(),n*5)
  for(let k=0;k<n*5;k+=5){
   const id=ids[k],p=m.wildMotives(id);if(!p)continue
   const [,action,yaw]=row(p,3);if(!row(m.wildPlight(id),25)[24])continue
   const hunger=new Float32Array(m.memory.buffer,m.wildCondition(id),1)[0],old=last.get(id)
   if(old&&time-old.time<.25){
    // Being chased is no time to be calm.
    if(!alarmed.includes(action)&&!alarmed.includes(old.action)){
     seconds+=time-old.time;switches+=action!==old.action
     const by=yaw-old.yaw;turned+=Math.abs(by-2*Math.PI*Math.round(by/2/Math.PI))
    }
    if(action===REST&&hunger>.55)idle+=time-old.time
    if(action===REST)rested+=time-old.time
    if(old.action===REST&&action!==REST)rests.push(time-old.since)
   }
   last.set(id,{time,action,yaw,since:old?.action===action?old.since:time})
  }
 }
 const span=seconds/60,changes=switches/span,turns=turned/2/Math.PI/span
 console.log(name,'· animal minutes',span.toFixed(0),'· changes a minute',changes.toFixed(1),'· circles a minute',turns.toFixed(2),'· resting',Math.round(100*rested/seconds)+'%','of which hungry',Math.round(100*idle/Math.max(1,rested))+'%')
 assert(span>50,'too few animals')
 assert(changes<6,'they flit from one thing to the next: '+changes)
 assert(turns<1.5,'they keep turning: '+turns)
 assert(rested>.15*seconds&&rested<.8*seconds,'some lie down, not all')
 assert(idle<.1*rested,'hungry animals lie about')
}
