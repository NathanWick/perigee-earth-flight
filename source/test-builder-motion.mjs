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
 s.jv=3.8
 close(move({forward:1,boost}),.735)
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
start(5,0)
s.jv=3.8
close(move({}),.42)
start(5,0,.1,true)
close(move({lift:1,boost:true}),.42)
console.log('Low step, jump, hover, boost, overhead beam and deliberate overflight passed')

start(0,11)
game.trials.materials=true
kit.padBuild('build');frame()
assert(kit.placing)
s.north=11
move({forward:1,boost:true,quick:true})
close(local()[1],y-11+1.35)
close(s.v,1.35)
move({forward:1,side:1})
close(s.v,1.35)
s.wings=true;s.jump=.7;s.jv=13
move({lift:1,boost:true,forward:1})
close(s.v,1.35)
assert(s.jump<1.75)
move({},30)
assert(s.v<.005)
s.wings=false;s.jump=0;frame()
kit.padBuild('adjust')
assert(kit.adjusting)
move({forward:1})
close(s.v,.65)
console.log('Placement, sprint carryover, diagonals, flight, braking and Adjust passed')
