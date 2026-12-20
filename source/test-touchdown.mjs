import assert from 'node:assert/strict'
import {game as g} from './timber-fixture.mjs'
g.at(0,-32)
Object.assign(g.s,{third:true,wings:true,gliding:true,landLatch:true,jump:5,jv:-3})
let load=0,brace=0
for(let i=0;i<360;i++){
 g.step();g.frame(1/120)
 const pose=g.pose()
 assert(pose.every(Number.isFinite))
 if(g.s.jump>0){assert.equal(pose[33],0);brace=Math.max(brace,pose[34])}
 else load=Math.max(load,pose[33])
}
assert(brace>.5&&load>.75)
assert(!g.s.wings&&g.s.third)
assert.equal(g.pose()[33],0)
console.log('Third-person approach, brace, weight transfer and recovery passed')
