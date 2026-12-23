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
// A jump and a fall both turn into a slam, even with the jump button held.
function plunge(h,jv,falling,release=Infinity){
 g.at(-300,-300);const q=g.s
 Object.assign(q,{wings:false,gliding:false,plunge:false,swim:false,falling,jump:h,feet:undefined,jv,east:0,north:0,impactSpeed:0})
 let t=0,flew=false
 while(q.falling||q.wings||q.jump>0||q.jv>0){
  assert(t<2400,'never landed')
  g.step({fastDive:t<release,lift:1});flew||=q.wings
  if(t>release)assert(!q.wings,'kept flying after release')
  if(q.impactSpeed&&!q.wings)break
  t++
 }
 assert(flew&&!q.wings&&!q.falling,'slam did not finish on foot')
 return {t:t/120,v:q.impactSpeed}
}
const hop=plunge(.4,3,false),free=plunge(300,-20,true),dropped=plunge(300,-20,true,30)
assert(hop.t<.25&&hop.v>5,'jump slam should reach the ground quickly')
assert(free.t<2.5&&free.v>220,'a fall should speed up into a slam')
assert(dropped.t>free.t,'letting go should end the slam')
g.at(-300,-300);Object.assign(g.s,{wings:false,jump:0,jv:0,falling:false})
g.step({fastDive:true});assert(!g.s.wings,'started a slam on the ground')
console.log('Dive acceleration, release, ordinary falls, three dig sizes, replay and undo passed')
