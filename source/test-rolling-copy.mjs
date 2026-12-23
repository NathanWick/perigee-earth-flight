// Copy and lift wood while it is still rolling or falling.
import assert from 'node:assert/strict'
import {game,frame,wasm,data,restore} from './timber-fixture.mjs'
const ground=(x,y)=>wasm.terrainLevel(x,y)
const timber=()=>[...game.kit.beams.values()].filter(t=>t.stage===3)
const middle=p=>[0,1,2].map(i=>(p[i]+p[i+3])/2)
const press=action=>{game.kit.padBuild(action);frame(.02);return game.notice}
const wait=seconds=>{for(let i=0;i<seconds*30;i++)frame(1/30)}
const length=t=>Math.hypot(t.pose[3]-t.pose[0],t.pose[4]-t.pose[1],t.pose[5]-t.pose[2])
function reset(){
 wasm.resetWorld();restore(new Map());game.trials.materials=true;game.pad.using=true
}
function aim([x,y,z]){
 const [u,v]=game.local(),eye=(game.s.testFloor??ground(u,v))+1.72
 Object.assign(game.s,{yaw:Math.atan2(x-u,y-v),tilt:Math.atan2(eye-z,Math.hypot(x-u,y-v))})
}
function log(x,y,z,yaw=0){
 const before=new Set(timber())
 assert(game.forge.campEdit(0,0,[4,0,300,18,0x925638,x*1000,Math.round(y*1000),Math.round(z*1000),yaw,0,0],234))
 return timber().find(t=>!before.has(t))
}
const join=(a,b)=>assert(game.forge.campEdit(...a.ids,[0,...b.ids,0,0,0,0,0,0],234))
const awake=t=>game.kit.dynamics.awake(t)
// The steepest open slope near the test houses, with a log across it.
const [X,Y]=[404,-380]
const gx=ground(X+1,Y)-ground(X-1,Y),gy=ground(X,Y+1)-ground(X,Y-1)
const across=-Math.atan2(gx,-gy)*180/Math.PI,down=[-gx,-gy].map(v=>v/Math.hypot(gx,gy))
function start(pair){
 reset()
 game.s.testFloor=ground(X+2.4*down[0],Y+2.4*down[1]);game.at(X+2.4*down[0],Y+2.4*down[1])
 const z=ground(X,Y)+.5,t=log(X,Y,z,Math.round(across))
 if(pair){
  const v=middle(t.pose),u=log(X,Y,z+.36,Math.round(across))
  assert(v);join(t,u)
 }
 for(let i=0;i<60&&!game.kit.dynamics.rolling(t);i++)frame(1/60)
 assert(game.kit.dynamics.rolling(t),'the log is rolling')
 aim(middle(t.pose));frame(1/60)
 assert.equal(game.kit.target?.wood?.group||game.kit.target?.wood,t.group||t)
 return t
}
function follow(t,note){
 const first=middle(t.pose)
 let frames=0
 for(;frames<240&&awake(t);frames++){
  frame(1/60)
  assert(game.kit.wallMove,note+' stays in hand: '+game.notice)
  assert.doesNotMatch(game.notice||'',/Timber changed/,note)
 }
 const last=middle(t.pose)
 assert(frames>5&&Math.hypot(last[0]-first[0],last[1]-first[1],last[2]-first[2])>.05,note+' moved on by itself')
}
function put(t,count,note){
 const n=timber().length,from=timber().map(t=>length(t))
 const [x,y]=game.local();aim([x+2.2*down[0],y+2.2*down[1],ground(x+2.2*down[0],y+2.2*down[1])]);frame(.02)
 press('place')
 assert.equal(timber().length,n+count,note+' '+game.notice)
 for(const u of timber())assert(Math.abs(length(u)-from[0])<.02,note+' keeps its length')
 wait(3)
 const poses=()=>timber().map(t=>t.pose.slice(0,6).map(v=>v.toFixed(3)).join()).sort()
 game.kit.flush();const saved=poses();restore(new Map(data));assert.deepEqual(poses(),saved,note+' after a reload')
}
for(const [key,pair,count] of [['ArrowUp',0,1],['KeyC',0,1],['copyOne',1,1],['copyAll',1,2]]){
 // Place it once the original has come to rest, and while it still rolls.
 for(const early of [false,true]){
  const t=start(pair),note=key+(early?' early':'')
  assert(game.kit.beamKey(key),note)
  if(early){for(let i=0;i<3;i++)frame(1/60)}else follow(t,note)
  put(t,count,note)
 }
}
// Holding Up turns the single copy into the group, also on the move.
{
 const t=start(1)
 assert(game.kit.beamKey('copyOne'));for(let i=0;i<10;i++)frame(1/60)
 assert(awake(t));assert(game.kit.beamKey('copyAll'));frame(1/60);put(t,2,'tap, then hold')
}
// A lift takes the rolling log itself.
for(const pair of [0,1]){
 const t=start(pair),n=timber().length
 assert(game.kit.padMove());for(let i=0;i<40;i++)frame(1/60)
 assert.doesNotMatch(game.notice||'',/Timber changed/);assert(game.kit.wallMove)
 press('place');assert.equal(timber().length,n,'lifting copies nothing')
}
console.log('A rolling log or group can be copied, held on to and lifted')
