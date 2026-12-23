// Fire must follow fuel: trees carry it, bare ground, water and rain stop it.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {m} from './earth-fixture.mjs'
let seed=7
const random=Math.random
Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const source=readFileSync('public/wildfire.js','utf8')
function world({rain=0,near=()=>false,ground=0}={}){
 m.resetWorld()
 const edits=[],records=[],smoke=[],g={groundId:ground,godMode:{record:(id,cast)=>records.push([id,cast])},
  atmosphere:{wind:()=>[9,2],rain:()=>rain,emit:(...a)=>smoke.push(a),cancel(){}}}
 const fire=Function('globalThis','alpine','forge','fieldcraft','room','notify',source+';return globalThis.wildfire')(
  g,{hydro:()=>m},{godEdit(x,y,r,k){assert.equal(k,48);edits.push([x,y,r]);return m.edit(x,y,r,k)?'e'+edits.length:null}},{timberNear:near},'',()=>{})
 return {fire,edits,records,smoke,g}
}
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
assert(r.peak<=340)
assert.equal(w.fire.blast(sea[0],sea[1],350,1),null)
Math.random=random
console.log('Water, rain, builds, undo, hold and nuclear ignition passed',{lit,peak:r.peak})
