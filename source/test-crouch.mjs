// Crouch under a beam with the live walking solver, timber and terrain.
import assert from 'node:assert/strict'
import {game,wasm as m} from './timber-fixture.mjs'
const s=game.s,near=(a,b,e=.02)=>assert(Math.abs(a-b)<e,a+' is not '+b)
const go=(seconds,c={})=>{for(let i=0;i<seconds*120;i++)game.walkStep(s,{forward:0,side:0,...c})}
const Y=-32,ground=m.elevation(0,Y)
// Three logs side by side make a low roof, 1.4 m above the ground.
for(const d of [-.32,0,.32])assert(game.forge.campEdit(0,0,[4,0,300,18,0x70432a,0,Math.round((Y+d)*1000),Math.round((ground+1.58)*1000),0,0,0],234))
const place=y=>{game.at(0,y);Object.assign(s,{yaw:0,feet:undefined,jump:0,jv:0,v:0,east:0,north:0,stride:0});go(.1)}
const north=()=>game.alpine.local(s)[1]
place(Y-3)
near(game.view(s).h,1.72)
go(2,{forward:1})
assert(north()<Y-.4,'standing, the beam stops you: '+north())
// Crouched, the eye drops, the pace halves and the body fits.
place(Y-3);s.ducking=true;go(1)
near(s.crouch,.62);near(game.view(s).h,1.1)
let from=north();go(1,{forward:1})
near(north()-from,1.6,.1)
while(north()<Y&&from++<60)go(.1,{forward:1})
assert(Math.abs(north()-Y)<.3,'reached the middle of the roof')
// No room to stand here. The body waits, then rises outside by itself.
s.ducking=false;go(1)
assert(s.crouch>.3,'must stay low under the roof: '+s.crouch)
assert(s.feet==null||Math.abs(s.feet-ground)<.3)
go(2,{forward:1})
assert(north()>Y+.7,'left the roof: '+north())
assert.equal(s.crouch,0);near(game.view(s).h,1.72)
// Running, flying and riding stand up. Standing still with run held does not.
place(Y-6);s.ducking=true;go(.6);go(.3,{boost:true});assert(s.ducking)
go(.6,{boost:true,forward:-1});assert(!s.ducking&&s.crouch===0&&s.v>8,'running stands up')
place(Y-6);s.ducking=true;go(.6);Object.assign(s,{wings:true,jump:2});go(.5)
assert(!s.ducking&&s.crouch===0)
s.wings=false
// The drawn boots stay on the ground while the head comes down.
place(Y-6);s.third=true
const pose=()=>(game.pose(),new Float32Array(m.memory.buffer,m.playerPose(),48).slice())
const stand=pose();s.ducking=true;go(1);const low=pose()
near(low[29]-stand[29],.62);near(low[26],stand[26]);near(low[47],1);assert.equal(stand[47],0)
console.log('Crouch lowers eye and body, fits under a beam, waits for room and yields to running and flight')
