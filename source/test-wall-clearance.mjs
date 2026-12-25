// Reproduce a shoulder sliding into a cliff while digging or walking up
// a shovel-cut tread. Use the actual fixed-step movement and edit journal.
import assert from 'node:assert/strict'
import {game,wasm as m,data} from './timber-fixture.mjs'
const q=game.s
function step(n,input={}){
 for(let i=0;i<n;i++)game.step(input)
}
function aim(x,y,z,wings){
 game.at(x,y)
 Object.assign(q,{feet:z,wings,jump:0,jv:0,east:0,north:0,falling:false,gliding:false})
}
function clear(label){
 const [x,y]=game.local(),z=q.feet+q.jump
 assert(m.rockStep(x,y,z,.04)<=z+.041,label+' · body in wall at '+[x,y,z])
 assert(m.rockTop()>=z+1.89,label+' · head in rock')
}
function dig(){
 game.forge.workShovel('Dig',true)
 step(80)
}

aim(0,0,0,false);q.tilt=1.2
for(let i=1;i<=12;i++){
 dig()
 assert(Math.abs(q.feet+i*.5)<.01,'stuck digging at stroke '+i)
 clear('dig '+i)
}
q.tilt=-.2;dig()
assert.match(game.notice,/Step cut/)
aim(0,0,-6,false)
// The walk slows a little before a step of half a metre.
step(38,{forward:1})
const [,b]=game.local()
assert(b>.65&&b<1,'expected feet below the tread and shoulders over its lip')
clear('at the first tread')
q.wings=true;q.east=q.north=0
step(30,{lift:1})
assert(q.jump>.65,'flight stuck on a walking step')
clear('lifting off')

// A stale save can overlap an edited wall with the shoulders or with
// the centre of the body. Resolve close to the old elevation, without
// surfacing or changing the journal. Both walking and flight must work.
const journal=data.get('pg10:solo')
for(const wings of [false,true])for(const x of [.88,1.03]){
 aim(x,0,-6,wings)
 step(1)
 clear('recovering a wall overlap')
 assert(Math.abs(q.feet+6)<.01&&game.local()[0]>.25,'left the shaft during recovery')
 step(22,{side:-1,lift:wings?1:0})
 assert(game.local()[0]<.19,'unable to back away from the wall')
 clear('after backing away')
}
assert.equal(data.get('pg10:solo'),journal)

// Seated in the first step tunnel, raise its floor until the stone
// ceiling would hit the player's head. Find the adjacent open shaft.
aim(0,2.42,-5.48,false);q.tilt=1.2
for(let i=0;i<2;i++){
 game.forge.workShovel('Fill',true)
 clear('backfill '+i)
 step(48)
}
assert.equal(JSON.parse(data.get('pg10:solo')).length,JSON.parse(journal).length+2)
assert(game.local()[1]<1.66&&q.feet< -4.4&&m.ceiling(...game.local(),q.feet)>9999,'backfill did not move the player into the open shaft')
const before=game.local()
step(120,{forward:1,boost:true})
clear('pushing against the sealed passage')
assert(Math.abs(game.local()[1]-before[1])<.4,'trying a blocked move bypassed the wall')
console.log('Dug six metres, climbed a tread, lifted off, escaped stale overlaps and survived a low tunnel fill')

// On a sharp six-metre drop, a stationary boot still on the rim must
// not slide into the side of the hole. Clear the rim and fall normally.
const x=40,y=-30
for(let z=-50;z>=-600;z-=50)assert(m.edit(x,y,z,33))
aim(x-1.01,y,0,false)
assert(game.forge.move(q,.18,0))
step(28)
assert.equal(q.feet,0,'fell into the cliff while a shoulder was over the lip')
assert(game.forge.move(q,.4,0))
assert(q.jump>5,'moving past the rim did not start a fall')
step(170)
clear('at the bottom of the shaft')
assert.equal(q.feet,-6);assert.equal(q.jump,0)

// At a planet-scale easting a float would map both sides of this
// boundary to the same metre. The physics probe uses doubles.
const distant=17500002
assert(m.edit(distant,y,0,33))
assert(m.shaftAt(distant+.8,y))
assert(!m.shaftAt(distant+1.1,y))
console.log('Cliff support, clean drop and distant shaft addressing passed')
