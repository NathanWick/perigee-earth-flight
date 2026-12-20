// Flood a two-metre cut off Frostcut Gorge. Before the fix, approaching
// the east wall dropped the swimmer from the surface to the trench bed.
import assert from 'node:assert/strict'
import {game,wasm as m} from './timber-fixture.mjs'
const q=game.s,y=3600
m.liveFlow(1)
for(let i=8;i<=22;i+=2)for(let k=0;k<6;k++)m.edit(i,y,-50,32)
for(let i=14;i<=18;i+=2)for(let cm=2200;cm>=1100;cm-=50)m.edit(i,y,cm,33)
for(let k=0;k<100;k++)m.flowStep(.25)
const level=m.terrainLevel(16,y),revision=m.worldRevision()
assert(m.waterDepth(16,y)>5.9)
function place(x,b){
 game.at(x,b)
 Object.assign(q,{swim:true,feet:level-1.26,jump:0,jv:0,dive:-.46,wings:false,east:0,north:0})
}
function check(input,ticks){
 for(let i=0;i<ticks;i++){
  game.step(input)
  const [x,b]=game.local()
  assert(q.swim&&Math.abs(q.feet+1.72+q.dive-level)<.025,'waterline jumps at '+[x,b,q.feet,q.dive])
  assert(m.rockStep(x,b,q.feet,.04)<=q.feet+.05,'body in cut bank at '+[x,b,q.feet])
  assert(m.rockTop()>=q.feet+1.95)
 }
}
place(15.5,y)
check({side:1,boost:true},180)
const stop=game.local()[0]
assert(stop>18.35&&stop<18.6)
check({lift:-1},220)
assert(q.dive>4&&q.feet>=10.99)
check({side:-1,forward:1},132)
assert(game.local()[0]<17&&game.local()[1]>y+.4,'must slide along wall')
check({lift:1},240)
assert(q.dive<0)
// Reopen a position saved with a shoulder in the cliff. Keep the
// player in the same column, without editing terrain to free them.
for(const [x,b] of [[18.98,y],[16.25,y-.97],[18.98,y+.98]]){
 place(x,b)
 check({},1)
 assert(Math.hypot(x-game.local()[0],b-game.local()[1])<.7)
 check({side:-1},32)
 assert(game.local()[0]<x-.38)
}
assert.equal(m.worldRevision(),revision)
console.log('Flooded cut, dive, wall slide, waterline, corner recovery and backing out passed')
