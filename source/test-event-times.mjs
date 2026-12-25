// Everything in the sky ends in minutes, a faster clock ends it sooner, and
// the player can see how long an event has run and how long is left.
import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
import {m} from './earth-fixture.mjs'
const text=n=>read('public/'+n+'.js','utf8')
const make=Function('globalThis','skyTime','skyRules',text('climate')+'\n'+text('matter')+'\n'+text('layers')+'\n'+text('atmosphere')+'\nreturn globalThis.atmosphere')
const files=new Map(),world=()=>({localStorage:{getItem:k=>files.get(k),setItem:(k,v)=>files.set(k,v)}})
const sky={utc:Date.UTC(2025,0,1),speed:1},rules={calm:true}
let air=make(world(),sky,rules)
const step=dt=>{sky.utc+=dt*1000;air.step(dt,null,m)}
for(const power of [.05,1,3,5])for(const kind of ['smoke','ash','fallout'])air.emit(kind,400*power,900,10,200,power)
assert(air.state().clouds.filter(c=>c.power>=1).every(c=>c.life>=600),'an event leaves at least ten minutes of smoke')
assert(air.state().clouds.every(c=>c.life<=1800),'half an hour is the longest')
const first=air.timing.left
step(60)
assert(Math.abs(air.timing.gone-60)<1e-6&&Math.abs(first-air.timing.left-60)<1e-6)
const labels=[],times=new Map();air.appendActivity(labels,times)
assert.deepEqual(labels,['Smoke','Volcanic ash','Blast plume'])
assert(labels.every(n=>times.get(n).gone===60&&times.get(n).left>0))
// One tick of a fast clock ages the smoke just as many calm ones do.
step(1760);assert.equal(air.drifting,0);assert.equal(air.timing,null)
// Smoke keeps widening while it thins, and stays one small record.
{
 air.emit('smoke',0,0,10,400,5)
 const plume=()=>air.state().clouds.at(-1)
 let r=plume().r,fields=Object.keys(plume()).length
 for(let k=0;k<17;k++){step(100);assert(plume().r>r+15,'smoke widens until its end');r=plume().r}
 assert(r>4000&&r<13*400&&Math.hypot(plume().x,plume().y)<r,'it still hangs over the place it came from')
 assert.equal(Object.keys(plume()).length,fields)
 step(200);assert.equal(air.drifting,0)
 // Wide smoke covers more of the view with fewer, denser cards.
 const code=text('atmosphere'),a=code.indexOf(' const spread=(at'),b=code.indexOf(' // The sheets suit the globe')
 const thin=Function('sat','dry','plumeShare','smokeShare',code.slice(a,b)+';return cards=>{thin(cards,100,100);return cards.reduce((n,c)=>n+covered(c,100,100),0)/1e4}')(v=>Math.min(1,Math.max(0,v)),()=>true,2.4,16)
 const sky=(plumes,w)=>Array.from({length:18*plumes},(_,k)=>({kind:'smoke',c:k/18|0,i:k%18,left:50,top:50,width:w,height:w,shade:.3}))
 const fresh=sky(1,15),wide=sky(1,60),full=sky(12,60)
 assert(thin(fresh)<2&&fresh.length===18&&fresh.every(c=>c.shade===.3),'a small plume keeps its look')
 assert(thin(wide)<3.7&&wide.some(c=>c.shade>.6))
 assert(thin(full)<26,'a full sky has one shared limit')
}
// A repeated blast or brush can only fill a fixed share of the sky.
for(let i=0;i<90;i++){air.emit('smoke',i*30,900,10,200,4);step(.1)}
assert(air.drifting<=16);step(25);assert(air.drifting<=12,'the worn ones thin out and go')
const newest=air.state().serial
assert(air.state().clouds.some(c=>c.id===newest),'the newest one is kept')
// Worlds saved by an older build held smoke for up to two hours.
air.save()
const old=JSON.parse(files.get('perigee.atmosphere.v1'))
const [a,b]=old.clouds
Object.assign(a,{life:5700,start:old.time-3000,age:3000});Object.assign(b,{life:5700,start:old.time-60,age:60})
old.clouds=[a,b];files.set('perigee.atmosphere.v1',JSON.stringify(old))
air=make(world(),sky,rules)
assert(air.valid(old))
assert.deepEqual(air.state().clouds.map(c=>[c.id,c.life<=1800]),[[b.id,true]])
air.emit('smoke',0,0,10,200,1);air.save()
assert(air.valid(JSON.parse(files.get('perigee.atmosphere.v1'))),'the next save still opens')
console.log('Smoke and ash limits, fast clock, full sky and older saves passed')

const physics=text('physics'),from=physics.indexOf('let sharedWeather'),to=physics.indexOf('function flashPeriod')
const box={now:0},state={climate:0,body:0,lat:.5,lon:-1.9,h:5,rain:0,charge:0,grades:{6:5}}
const w=Function('globalThis','skyRules','alpine','sat','smooth',physics.slice(from,to)+';return {stormTiming,stormLevel,stormKind,twisterPath,haboobPath,share(v){sharedWeather=v}}')(
 {atmosphere:{time:()=>box.now}},{calm:false},{region:()=>0,shore:()=>99},v=>Math.min(1,Math.max(0,v)),(a,b,v)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t)})
// A natural tornado says when it ends, in the cycle it belongs to.
box.now=440*3+330;assert.equal(w.stormKind(state),6)
assert.deepEqual(w.stormTiming(state),{gone:8,left:45})
// A picked one has an end and weakens on the way there.
Object.assign(state,{climate:6,storm:{kind:6,start:1000}});box.now=1060
assert.deepEqual(w.stormTiming(state),{gone:60,left:w.twisterPath.life-60})
assert.equal(w.stormLevel(state,6),5)
box.now=1000+w.twisterPath.life-10;assert(w.stormLevel(state,6)<3)
box.now+=60;assert.equal(w.stormTiming(state).left,0);assert.equal(w.stormLevel(state,6),1)
// The next natural one does not follow on its heels.
Object.assign(state,{climate:0,storm:null});box.now=440*5+330;w.twisterPath.passed=box.now-20
assert.notEqual(w.stormKind(state),6)
Object.assign(state,{climate:3,storm:{kind:3,start:box.now-75}})
assert.deepEqual(w.stormTiming(state),{gone:75,open:true})
Object.assign(state,{climate:5,storm:{kind:5,start:box.now-10,wall:w.haboobPath.from-75}})
assert(w.stormTiming(state).left>60)
assert(/stormPassed\(6\)/.test(text('alpine'))&&/called===6&&age>=twisterPath\.life/.test(text('coop')))
console.log('Storm times, picked tornado and its end passed')

const watch=text('event-watch'),cut=watch.slice(watch.indexOf(' const clock=v=>'),watch.indexOf(' // Events without an end'))
const span=Function(cut+';return span')()
assert.equal(span({gone:80,left:218}),'1:20 so far, about 3:40 left')
assert.equal(span({gone:4,left:12.2}),'0:04 so far, about 0:12 left')
assert.equal(span({gone:3700}),'1:01:40 so far')
assert.equal(span({gone:5,open:true}),'0:05 so far, until you change it')
assert.equal(span({gone:5,left:9,least:true}),'0:05 so far, at least 0:09 left')
assert.equal(span(null),'')
console.log('Event time wording passed')
