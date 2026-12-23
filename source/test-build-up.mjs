// Hold the trigger after setting one piece on another: the pillar grows.
import assert from 'node:assert/strict'
import {game,frame,wasm,data,restore} from './timber-fixture.mjs'
const ground=(x,y)=>wasm.terrainLevel(x,y),kit=()=>game.kit
const timber=()=>[...game.kit.beams.values()].filter(t=>t.stage===3)
const press=action=>{game.kit.padBuild(action);frame(.02);return game.notice}
const top=t=>Math.max(t.pose[2],t.pose[5]),low=t=>Math.min(t.pose[2],t.pose[5])
const [X,Y]=[-36,-68]
function look(tx,ty,z,back=3){
 const x=X,y=Y-back,feet=ground(x,y)
 game.s.testFloor=feet;game.at(x,y)
 Object.assign(game.s,{feet,jump:0,east:0,north:0,yaw:Math.atan2(tx-x,ty-y),tilt:Math.atan2(feet+1.72-z,Math.hypot(tx-x,ty-y))});frame(.02);frame(.02)
}
const copy=()=>game.kit.beamKey(game.kit.moveGroupSize&&game.kit.canCopyOne?'copyOne':game.kit.canStack?'ArrowUp':'KeyC')
function start(post,driven){
 wasm.resetWorld();restore(new Map());game.trials.materials=true;game.pad.using=true
 look(X,Y,ground(X,Y)+.1);press('build');if(post)press('stand')
 if(driven)press('down')
 press('place');wait(2)
 assert(!kit().canBuildUp,'one piece alone starts nothing')
 const t=timber()[0],p=t.pose
 look((p[0]+p[3])/2,(p[1]+p[4])/2-(post?0:.17),post?top(t)-.05:p[2]+.02)
 assert(copy());frame(.02)
 if(post)look(p[0],p[1],top(t)-.05)
 press('place');assert.equal(timber().length,2,game.notice)
 assert(kit().canBuildUp,'the second starts it')
}
const wait=n=>{for(let i=0;i<n*30;i++)frame(1/30)}
for(const [post,driven] of [[1,0],[1,1],[0,0]]){
 start(post,driven)
 let n=2
 while(kit().buildUp()){n++;assert.equal(timber().length,n);wait(.34);assert(n<90)}
 assert.match(game.notice,/reach/);assert(!kit().canBuildUp)
 const all=timber().sort((a,b)=>low(a)-low(b))
 for(let i=1;i<n;i++){
  const a=all[i-1].pose,b=all[i].pose
  assert(Math.hypot(a[0]-b[0],a[1]-b[1])<.02,'straight up')
  assert(post?Math.abs(low(all[i])-top(all[i-1]))<.01:b[2]-a[2]>.25&&b[2]-a[2]<=.37,'no gap at '+i)
 }
 const high=top(all.at(-1))-ground(X,Y)
 console.log(post?driven?'driven pillar':'pillar':'wall',n,high.toFixed(1)+' m');assert(high>20)
 assert(game.s.tilt<-1.1,'the view follows the top '+game.s.tilt)
 wait(4);kit().flush?.();kit().dynamics.flush()
 const poses=()=>timber().map(t=>t.pose.slice(0,6).map(v=>v.toFixed(3)).join()).sort(),saved=poses()
 for(const t of timber())assert(!kit().dynamics.awake(t),'stands still')
 assert(Math.abs(top(timber().sort((a,b)=>low(a)-low(b)).at(-1))-ground(X,Y)-high)<.02,'nothing fell')
 restore(new Map(data));assert.deepEqual(poses(),saved,'reload')
}
// Letting go of the trigger ends it. So does wood in the way.
start(1);kit().stopBuildUp();assert(!kit().buildUp());assert.equal(timber().length,2)
start(1);{
 const p=timber()[0].pose
 assert(game.forge.campEdit(0,0,[4,0,300,18,0x925638,Math.round(p[0]*1000),Math.round(p[1]*1000),Math.round((ground(X,Y)+10)*1000),0,0,0],234))
 while(kit().buildUp());assert.match(game.notice,/in the way/);assert(timber().length<5)
}
// It never spends wood the player does not have.
start(1);game.trials.materials=false;assert(!kit().buildUp());assert.match(game.notice,/Out of logs/);assert.equal(timber().length,2)
console.log('Pillars and walls grow while the trigger is held')
