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

function flight(superSprint,input,gliding=false,height=75){
 g.at(0,-32)
 Object.assign(g.s,{wings:true,gliding,jump:height,feet:0,east:0,north:0,jv:0})
 for(let i=0;i<90;i++)g.step({...input,superSprint})
 return g.s.v
}
for(const c of [{forward:1},{side:1,boost:true},{lift:1},{lift:-1},{forward:1,side:-1,padPower:1,boost:true}]){
 // A 16× descent covers ~94 m over this sample. Compare velocities
 // above the landing zone, then check ground contact separately.
 const height=c.lift<0?120:75
 const base=flight(false,c,false,height),fast=flight(true,c,false,height)
 assert(base>7&&Math.abs(fast/base-3)<.01,[c,base,fast])
 for(const flightBoost of [2,3,4,8,16,100]){
  const factor=flightBoost===100?3:flightBoost
  const speed=flight(false,{...c,flySprint:true,flightBoost},false,height)
  assert(Math.abs(speed/base-factor)<.01,JSON.stringify({c,flightBoost,speed,base}))
 }
 assert.equal(flight(true,{...c,flySprint:false,flightBoost:16},false,height),base,'walking sprint must not enable flight sprint')
}
flight(false,{lift:-1,flySprint:true,flightBoost:16})
assert(!g.s.wings&&g.s.jump===0&&g.s.feet===0,'16× descent must stop on the surface')
function distance(turbo){
 flight(turbo,{forward:1})
 const [x,y]=g.local()
 return Math.hypot(x,y+32)
}
assert(Math.abs(distance(true)/distance(false)-3)<.01)
assert.equal(flight(true,{},true),flight(false,{},true),'glide speed must stay gentle')
assert.equal(flight(false,{forward:1,flySprint:true,flightBoost:16},true),flight(false,{forward:1},true))
console.log('Personal flight multiplier and unboosted glide passed')

g.at(0,-32)
Object.assign(g.s,{wings:true,gliding:true,third:true,jump:20,landLatch:true,glideAge:0,feet:0,east:0,north:51,v:51,jv:-1})
let flail=0,caught=false
for(let i=0;i<420;i++){
 g.step({forward:1,boost:true});g.frame(1/120)
 const p=g.pose()
 if(i===23)assert(g.s.north>32,'fast release should retain momentum')
 if(g.s.wings)flail=Math.max(flail,p[39])
 if(!g.s.wings&&p[33]>.6)caught=true
}
assert(flail>.9&&caught&&g.s.v>6&&g.pose()[39]===0)
console.log('Momentum, arm sweep, touchdown and run passed')

g.at(0,-32)
Object.assign(g.s,{third:true,wings:false,gliding:false,jump:0,jv:g.jumpSpeed,feet:0,east:0,north:0,falling:false})
let high=0,tuck=0,frames=0,jumpTime=0
do{
 g.step();g.frame(1/120);frames++
 const strength=g.pose()[7]
 assert(Math.abs(strength-tuck)<.25,'no abrupt transition to airborne pose')
 tuck=strength
 if(g.s.jump>high){high=g.s.jump;jumpTime=frames}
}while(g.s.jump&&frames<160)
assert(high>.82&&high<.85&&frames<jumpTime*2)
assert(g.s.impactSpeed>g.jumpSpeed)
Object.assign(g.s,{wings:true,gliding:true,jump:8,jv:0,landLatch:true})
for(let i=0;i<240&&g.s.wings;i++){
 g.step()
 if(g.s.jump>0&&g.s.jump<1)assert(g.s.jv< -8,'flight release slowed near contact')
}
assert(!g.s.wings&&g.s.impactSpeed>8)
console.log('Jump height, blended pose, stronger descent and flight release passed')
