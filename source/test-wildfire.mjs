// Fire must follow fuel: trees carry it, bare ground, water and rain stop it.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {m} from './earth-fixture.mjs'
let seed=7
const random=Math.random
Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
Function(readFileSync('public/matter.js','utf8'))()
const source=readFileSync('public/wildfire.js','utf8')
function world({rain=0,near=()=>false,ground=0,say=()=>{}}={}){
 m.resetWorld()
 const edits=[],records=[],smoke=[],g={groundId:ground,godMode:{record:(id,cast)=>records.push([id,cast])},
  atmosphere:{wind:()=>[9,2],rain:()=>rain,emit:(...a)=>smoke.push(a),cancel(){}}}
 const fire=Function('globalThis','alpine','forge','fieldcraft','room','notify',source+';return globalThis.wildfire')(
  g,{hydro:()=>m,local:q=>[q.x,q.y],notice:m.noticeWait},{godEdit(x,y,r,k){assert.equal(k,48);edits.push([x,y,r]);return m.edit(x,y,r,k)?'e'+edits.length:null}},{timberNear:near},'',say)
 return {fire,edits,records,smoke,g}
}
// One frame through an ordinary lens, which decides how much shows from afar.
new Float32Array(m.memory.buffer,m.config(),17).set([0,0,1.72,1,0,-1,1.235,1,0,0,0,0,1,0,1,0,0]);m.prepareFrame(960,540,2,0);m.finishFrame()
const actor={rain:0}
function run(w,limit=900){
 let t=0,batches=0,peak=0
 for(;w.fire.burning&&t<limit;t+=.25){
  const n=w.edits.length;w.fire.step(actor,.25)
  if(w.edits.length>n)batches++
  peak=Math.max(peak,w.fire.burning)
 }
 return {t,batches,peak}
}
const forest=[3600,-140],bare=[415,100],sea=[-1100000,0]
// The same ignition on open ground and among trees.
let w=world(),f=w.fire.ignite(...bare,{power:3}),r=run(w)
assert(f&&r.t<8&&w.edits.length===0,'nothing to burn, nothing burns')
w=world();f=w.fire.ignite(...forest,{power:3,cast:4});r=run(w)
assert(f.burnt>200&&f.span>120&&f.span<=230,'trees carry it into a forest fire')
assert(w.records.length===w.edits.length&&w.records.every(([,c])=>c===4),'one cast, one undo')
assert(r.batches<=14&&w.edits.length<=140,'few scenery rebuilds: '+r.batches+' for '+w.edits.length)
const wood=[...f.cells.values()].filter(c=>c.spent&&c.wood)
const green=wood.filter(c=>m.regionCover(c.x,c.y)!==2).length
assert(green<=.03*wood.length,'burnt trees are left blackened, not green: '+green)
assert([...f.cells.values()].every(c=>!c.wet||c.age<0),'the river never burns')
assert(w.smoke.length>0&&w.smoke.length<=5)
assert.equal(w.fire.burning,0)
console.log('Bare ground dies out, forest spreads and stops',{burnt:f.burnt,seconds:r.t,batches:r.batches,edits:w.edits.length})
assert.equal(world().fire.ignite(...sea,{power:5}),null)
assert.equal(world({rain:1}).fire.ignite(...forest,{power:5}),null)
assert.equal(world({ground:4}).fire.ignite(...forest),null)
// Called by hand, it starts anywhere: on sand, on water, in the rain and on
// worlds without air.
for(const [site,options] of [[bare,{}],[sea,{}],[bare,{ground:4}]]){
 w=world(options);f=w.fire.ignite(...site,{power:3,cast:1,called:true})
 assert(f?.live.length>10,'a called fire starts anywhere');actor.body=options.ground||0;r=run(w);actor.body=0
 assert(r.t>20&&r.t<60&&(site===bare||!w.edits.length),'burns a while, and water keeps no scar: '+r.t)
}
// Rain lets a called forest fire take hold first, then wins.
w=world({rain:1});f=w.fire.ignite(...forest,{power:3,cast:1,called:true});r=run(w)
assert(f.burnt>60&&r.t>40&&r.t<240,'spreads in the rain, then goes out: '+f.burnt+' in '+r.t)
// Eight at most. The next one replaces the smallest.
w=world();for(let i=0;i<10;i++)assert(w.fire.ignite(bare[0]+200*i,bare[1],{power:1,cast:i+1,called:true}))
assert.equal(w.fire.fires.length,8)
// Rain that arrives later puts it out early.
w=world();f=w.fire.ignite(...forest,{power:3})
for(let i=0;i<60;i++)w.fire.step(actor,.25)
actor.rain=.8;const wet=f.burnt+f.live.length;r=run(w);actor.rain=0
assert(r.t<30&&f.burnt<=wet,'no spread in rain')
// A build is a firebreak.
w=world({near:(x,y)=>Math.abs(x-forest[0]-30)<5});f=w.fire.ignite(...forest,{power:2,cast:1});run(w)
assert([...f.cells.values()].every(c=>c.age<0||Math.abs(c.x-forest[0]-30)>=5))
// Undo stops a fire that is still going. A held fire keeps its place.
w=world();f=w.fire.ignite(...forest,{power:2,cast:9});for(let i=0;i<40;i++)w.fire.step(actor,.25)
const source0=w.g.eventSources[0],before=w.fire.burning
source0.hold(true);for(let i=0;i<40;i++)w.fire.step(actor,1)
assert.equal(w.fire.burning,before);source0.hold(false)
w.fire.douse(9);assert(!w.fire.active&&!source0.active())
// A burst lights scattered fires beyond its crater, within a fixed budget.
w=world();f=w.fire.blast(forest[0],forest[1],350,1,{cast:2})
const lit=f.live.filter(c=>Math.hypot(c.x-forest[0],c.y-forest[1])>340).length
assert(lit>25,'fires around the crater: '+lit);r=run(w,300)
assert(r.peak<=340,r.peak)
assert.equal(w.fire.blast(sea[0],sea[1],350,1),null)
// In the rain the flash still lights what it touches, but nothing spreads.
{
 actor.rain=1
 const told=[],wet=world({rain:1,say:t=>told.push(t)}),b=wet.fire.blast(...forest,350,1)
 assert(b&&b.live.length>5&&b.live.length<lit,'a wet forest catches less: '+b?.live.length)
 assert.deepEqual(told,['Too wet for the fires to spread'])
 const n=b.live.length,r=run(wet,120)
 assert(r.t<60&&b.burnt<=n,'and goes out: '+r.t);actor.rain=0
}
// Glowing rock lights fires all around its crater too, fewer than a flash.
{
 const dry=world(),b=dry.fire.blast(...forest,120,3,{heat:.5,name:'Fire',cause:'meteor impact'})
 const sides=new Set(b.live.map(c=>(c.x>forest[0])+2*(c.y>forest[1])))
 assert(b.live.length>12&&sides.size>2,'fires around the crater: '+b.live.length)
 assert.equal(dry.fire.report()[0].cause,'meteor impact')
}
// A ninth fire from an explosion takes the place of the smallest.
{
 const many=world()
 for(let i=0;i<8;i++)many.fire.ignite(forest[0]+(i%4)*60,forest[1]+(i>>2)*60,{power:1,cast:20+i})
 const before=many.fire.report().length
 assert(many.fire.blast(...forest,350,1)&&many.fire.report().length<=Math.max(8,before))
}
Math.random=random
console.log('Water, rain, builds, undo, hold and nuclear ignition passed',{lit,peak:r.peak})

// Far away it is looked at every few seconds, and no time is lost on it.
{
 const last=away=>{
  const q={rain:0,lat:0,lon:0,h:2,x:forest[0]+away,y:forest[1]},w=world();w.fire.ignite(...forest,{power:2})
  let t=0,looks=0,late=0
  for(let n=0;w.fire.burning&&t<600;){
   w.fire.step(q,.05);t+=.05
   const {behind}=w.fire.pulse,[f]=w.fire.report()
   if(behind<n)looks++
   n=behind;late=Math.max(late,behind)
   if(f)assert(Math.abs(f.age-t)<1e-6,'the clock never falls behind')
  }
  return {t:Math.round(t),looks,late}
 }
 const near=last(0),far=last(5000)
 console.log('A fire beside the player and one 5 km away',near,far)
 assert(near.late<.26&&far.late<4.3&&far.t<300,'both keep the time and burn out')
 assert(far.looks/far.t<.4*near.looks/near.t,'a far fire is looked at less often')
}

// Watched, looked at now and then, or skipped at any moment: the same places
// burn on the same dates. A shower in the middle changes only what comes after.
{
 const burn=(look,skip=Infinity,shower)=>{
  const w=world(),f=w.fire.ignite(...forest,{power:3,seed:5});let t=0
  for(;w.fire.burning&&t<900&&t<skip;t+=look){
   actor.rain=shower&&t>=30&&t<40?.45:0;w.fire.step(actor,look)
  }
  actor.rain=0;if(w.fire.active)w.fire.step(actor,86400,true)
  assert(!w.fire.active)
  const cells=[...f.cells.values()].filter(c=>c.age>=0)
  return {burnt:f.burnt,dates:new Map(cells.map(c=>[c.i+' '+c.j,c.lit])),black:cells.filter(c=>c.wood&&m.regionCover(c.x,c.y)===2).length/cells.filter(c=>c.wood).length}
 }
 const same=(a,b)=>{assert.equal(a.burnt,b.burnt);for(const [k,t] of a.dates)assert(Math.abs(b.dates.get(k)-t)<1e-6,k)}
 const watched=burn(.25),dry=[burn(4),burn(.25,0),burn(.25,10),burn(1,60)]
 for(const r of dry){same(watched,r);assert(r.black>.95,'a skipped fire leaves black trees too: '+r.black)}
 const wet=burn(.25,Infinity,true),later=burn(.25,60,true)
 same(wet,later);assert(wet.burnt!==watched.burnt||[...wet.dates].some(([k,t])=>t!==watched.dates.get(k)),'rain matters')
 for(const [k,t] of wet.dates)if(t<30)assert.equal(watched.dates.get(k),t)
 console.log('The same fire watched, glanced at and skipped',watched.burnt,dry.map(r=>r.burnt),'with a shower',wet.burnt)
}
