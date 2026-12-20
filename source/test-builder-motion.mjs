// Real timber and collision code in an isolated world. A full-height
// wall may be crossed by lifting clear, never by pushing forward.
import assert from 'node:assert/strict'
import {game,frame} from './timber-fixture.mjs'
const {s,kit,step,local}=game
const y=-32
function place(x,z){
 assert(game.forge.campEdit(0,0,[4,0,300,18,0x70432a,x*1000,y*1000,Math.round(z*1000),0,0,0],234))
}
function start(x,distance,jump=0,wings=false){
 Object.assign(s,{jump,wings,feet:0,jv:0,v:0,east:0,north:0,skid:0,falling:false,gliding:false})
 game.at(x,y-distance)
}
function move(input,n=120){
 let peak=0
 for(let i=0;i<n;i++){
  step(input)
  peak=Math.max(peak,(s.feet||0)+s.jump)
 }
 return peak
}
const close=(a,b,e=.01)=>assert(Math.abs(a-b)<e,[a,b])
for(let i=0;i<5;i++)place(0,.18+i*.36)
place(-5,.18)
place(5,2.38)
for(const boost of [false,true]){
 start(0,boost?4.5:1.7)
 s.jv=game.jumpSpeed
 close(move({forward:1,boost}),.837)
 close(local()[1],y-.48)
 close(s.v,0)
 start(0,2,.7,true)
 move({forward:1,boost})
 close(local()[1],y-.48)
 close(s.jump,.7)
 close(s.v,0)
}
start(0,2,2.1,true)
move({forward:1},50)
assert(local()[1]>y+.5)
close(s.jump,2.1)
start(-5,1)
close(move({forward:1}),.36,.02)
assert(local()[1]>y+.5)
start(9,0)
s.jv=game.jumpSpeed
move({},88)
assert(s.jump>0)
move({},5)
assert.equal(s.jump,0,'back on the ground within 0.775 seconds')
start(5,0)
s.jv=game.jumpSpeed
close(move({}),.42)
start(5,0,.1,true)
close(move({lift:1,boost:true}),.42)
console.log('Low step, jump, hover, boost, overhead beam and deliberate overflight passed')

// Compare the complete velocity and displacement history, including input
// changes. A cap or a different acceleration curve must fail this replay.
function trace(){
 const samples=[]
 function play(input,n){
  for(let i=0;i<n;i++){
   step(input)
   samples.push([...local(),s.east,s.north,s.jv,s.v,s.jump])
  }
 }
 start(0,11)
 s.dashTime=0
 play({forward:1},40)
 close(s.v,3.2)
 play({side:.5},26)
 play({forward:1,side:1},30)
 play({side:-1,boost:true},65)
 close(s.v,11,.05)
 play({side:-1,boost:true,quick:true},32)
 play({side:-1,boost:true,superSprint:true},12)
 play({},42)
 start(0,11,8,true)
 play({forward:1},85)
 close(s.v,10.5,.03)
 play({side:1,forward:1,lift:1,boost:true,padPower:1},30)
 play({side:-1,lift:-1,boost:true},15)
 play({},90)
 start(0,11)
 return samples
}
const normal=trace()
game.trials.materials=true
kit.padBuild('build');frame()
assert(kit.placing)
assert.deepEqual(trace(),normal,'Carrying must use regular ground and flight controls')
kit.padBuild('adjust')
assert(kit.adjusting)
assert.deepEqual(trace(),normal,'Adjust must only change the wood controls')
assert(kit.adjusting)
console.log('Walking, diagonals, running, sprint, flight, lift and braking match in Build and Adjust')
