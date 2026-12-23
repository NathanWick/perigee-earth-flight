// Exercise the same personal-flight solver, terrain and journal as live play.
import assert from 'node:assert/strict'
import {game as g,wasm as m,restore,data} from './timber-fixture.mjs'
function drop(x,y,h,dive=true,release=Infinity){
 g.at(x,y)
 const z=m.elevation(x,y),q=g.s
 Object.assign(q,{wings:true,gliding:!dive,jump:h,feet:z,jv:0,east:0,north:0,impactSpeed:0})
 let ticks=0,last=0
 const before=g.forge.history().length
 while(q.wings&&ticks++<1500){
  const held=dive&&ticks<=release
  g.step({fastDive:held,lift:dive&&!held?-1:0})
  if(q.wings&&held)assert(-q.jv>=last,'slowed before impact')
  last=-q.jv
 }
 assert(!q.wings&&!q.fastDive)
 const edits=g.forge.history().slice(before)
 assert(edits.length<=1)
 if(edits.length){
  assert(m.elevation(x,y)<z-1)
  assert(Math.abs(q.feet+q.jump-z)<.01,'body teleported on excavation')
  for(let i=0;i<120;i++)g.step()
  assert(q.jump===0&&Math.abs(q.feet-m.elevation(x,y))<.05)
 }
 return q.impactSpeed
}
assert(drop(0,-32,150,false)>48,'ordinary descent should accelerate past the old glide cap')
assert(drop(0,-32,6)<48)
drop(0,-32,26,true,85)
drop(220.5,-69.5,160) // Existing zoo roof must protect the earth below.
drop(0,-32,85)
assert.equal(g.forge.history().length,0,'ordinary, gentle and cancelled dives must leave ground intact')
drop(0,-32,120)
drop(0,-57,300)
drop(0,-85,650)
const stamps=()=>g.forge.history().map(t=>t.op.slice(1))
const expected=[[0,-32,0,23],[0,-57,0,24],[0,-85,0,25]]
assert.deepEqual(stamps(),expected)
const heights=()=>expected.map(([x,y])=>m.elevation(x,y))
const dug=heights()
m.resetWorld()
restore([...data])
assert.deepEqual(stamps(),expected)
assert.deepEqual(heights(),dug)
g.forge.undo()
assert(heights()[2]>dug[2]+1)
// The farthest dive still arrives within twenty seconds, and thrust keeps
// building on the way down from ordinary flying heights.
for(const h of [2000,120000,1.25e6,3.4e8]){
 g.at(400,-400);const q=g.s
 Object.assign(q,{wings:true,gliding:false,jump:h,feet:undefined,jv:0,east:0,north:0,impactSpeed:0})
 let ticks=0
 while(q.wings&&ticks<20*120){g.step({fastDive:true,lift:0});ticks++}
 assert(!q.wings,'still falling after 20 s from '+h+' m')
 assert(q.impactSpeed>=320,'arrived without a slam')
}
console.log('Dive acceleration, release, ordinary falls, three dig sizes, replay and undo passed')
