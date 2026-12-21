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

function flight(superSprint,input,gliding=false){
 g.at(0,-32)
 Object.assign(g.s,{wings:true,gliding,jump:75,feet:0,east:0,north:0,jv:0})
 for(let i=0;i<90;i++)g.step({...input,superSprint})
 return g.s.v
}
for(const c of [{forward:1},{side:1,boost:true},{lift:1},{lift:-1},{forward:1,side:-1,padPower:1,boost:true}]){
 const base=flight(false,c),fast=flight(true,c)
 assert(base>7&&Math.abs(fast/base-2.5)<.01,[c,base,fast])
}
assert.equal(flight(true,{},true),flight(false,{},true),'glide speed must stay gentle')
console.log('Personal flight multiplier and unboosted glide passed')
