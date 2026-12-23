import assert from 'node:assert/strict'
import {game as g} from './timber-fixture.mjs'
g.at(0,-32)
const q=g.s
Object.assign(q,{wings:true,jump:5800,jv:0,east:0,north:0,feet:0,gliding:false})
for(let i=0;i<6000&&q.jump<110000;i++)g.step({lift:1,boost:true})
assert(q.jump>100000,'passed the Kármán line')
assert(g.view(q).h>100000)
const ship={...q.ship}
assert(g.depart(q,1))
for(let i=0;i<2100&&q.trip;i++){
 g.travel(q,1/120)
 assert(Number.isFinite(g.view(q).pitch+q.jump))
}
assert.equal(q.body,1)
assert(q.wings&&q.walk&&!q.trip&&q.jump>5000)
assert(!g.view(q).ship)
assert.equal(q.ship.lat,ship.lat)
assert(g.depart(q,0))
for(let i=0;i<2100&&q.trip;i++)g.travel(q,1/120)
assert.equal(q.body,0)
assert.equal(g.view(q).ship,q.ship)
assert(q.wings&&q.walk&&!q.trip)
console.log('Personal flight through 100 km, lunar transfer and return with ship left on Earth passed')
