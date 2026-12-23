// Set posts free or drive them into the ground, then build on them.
import assert from 'node:assert/strict'
import {game,frame,wasm,data,restore} from './timber-fixture.mjs'
const ground=(x,y)=>wasm.terrainLevel(x,y)
const timber=()=>[...game.kit.beams.values()].filter(t=>t.stage===3)
const press=action=>{game.kit.padBuild(action);frame(.02);return game.notice}
const label=()=>game.tools.innerHTML.replace(/<svg.*?<\/svg>/g,'').replace(/<[^>]+>/g,'|').replace(/\|+/g,'|')
const wait=seconds=>{for(let i=0;i<seconds*30;i++)frame(1/30)}
const low=t=>Math.min(t.pose[2],t.pose[5]),high=t=>Math.max(t.pose[2],t.pose[5])
const foot=t=>t.pose[2]<t.pose[5]?t.pose.slice(0,3):t.pose.slice(3,6)
const depth=t=>{const [x,y,z]=foot(t);return ground(x,y)-z}
const poses=()=>timber().map(t=>t.pose.slice(0,6).map(v=>v.toFixed(3)).join()).sort()
const sites={level:[-36,-68],slope:[436,-324],steep:[404,-380]}
function reset(){wasm.resetWorld();restore(new Map());game.trials.materials=true;game.pad.using=true}
function look(x,y,tx,ty,z){
 const feet=ground(x,y)
 game.s.testFloor=feet;game.at(x,y)
 Object.assign(game.s,{feet,jump:0,yaw:Math.atan2(tx-x,ty-y),tilt:Math.atan2(feet+1.72-z,Math.hypot(tx-x,ty-y))})
 frame(.02);frame(.02)
}
function post(x,y,choice){
 const n=timber().length
 look(x,y-2,x,y,ground(x,y));press('build');press('stand')
 assert.match(label(),/Free\|.*Drive in/,'both choices are on screen: '+label())
 press(choice);press('place');assert.equal(timber().length,n+1,game.notice)
 return timber().at(-1)
}
function reload(note){
 const saved=poses(),[x,y]=game.local();restore(new Map(data));game.trials.materials=true;game.pad.using=true;game.at(x,y)
 assert.deepEqual(poses(),saved,note+' after a reload')
}
const still=(note,seconds=3)=>{const before=poses();wait(seconds);assert.deepEqual(poses(),before,note+' stays put')}
for(const [site,[X,Y]] of Object.entries(sites)){
 // Free is the default, and rests on the ground as before.
 reset()
 look(X,Y-2,X,Y,ground(X,Y));press('build');press('stand');press('place')
 assert(Math.abs(depth(timber()[0]))<.01,site+' free post');game.kit.flush()
 // Driven: a foot shorter above ground, same log.
 const t=post(X+1.5,Y,'down')
 assert(Math.abs(depth(t)-.3)<.01,site+' driven '+depth(t));assert(Math.abs(high(t)-low(t)-3)<.002)
 assert(!game.kit.dynamics.awake(t));still(site+' driven post')
 // The choice stays for the next post, and Up takes it back.
 look(X+3,Y-2,X+3,Y,ground(X+3,Y));press('build');press('stand')
 press('place');assert(depth(timber().at(-1))>.28)
 assert(Math.abs(depth(post(X+4.5,Y,'up')))<.01,'free again')
 game.kit.flush();reload(site)
}
// Leaning posts hold their angle. The same log set free falls over.
for(const lean of [20,45])for(const driven of [true,false]){
 reset();const [X,Y]=sites.level
 look(X,Y-2.5,X,Y,ground(X,Y));press('build')
 // Tilt a log in Adjust, then let go of the pin and set it down.
 press('adjust');for(let i=0;i<4;i++)press('shape')
 for(let i=0;i<(90-lean)/5;i++)press('right')
 assert.match(label(),/LT \+ ↓\|Drive in/);assert(game.kit.chooseDriven(driven?'ArrowDown':'ArrowUp',true));frame(.02)
 const n=timber().length;press('place')
 assert.equal(timber().length,n+1,game.notice)
 const t=timber().at(-1),angle=()=>90-Math.asin(Math.abs(t.pose[5]-t.pose[2])/3)*180/Math.PI
 assert(Math.abs(angle()-lean)<.2,'set at '+angle());assert(driven?Math.abs(depth(t)-.3*Math.cos(lean*Math.PI/180))<.02:depth(t)<.03&&depth(t)>-.15,'depth '+depth(t))
 if(driven)still('leaning post')
 else{wait(4);assert(angle()>80,'a free leaning log falls over')}
}
// A wall between two driven posts, with a heavy arm out to one side.
for(const [site,[X,Y]] of Object.entries(sites)){
 reset()
 const a=post(X-1.5,Y,'down'),b=post(X+1.5,Y,'down'),tops=[a,b].map(high)
 for(let k=0;k<5;k++){
  look(X,Y-2.4,X,Y,Math.max(ground(X-1.5,Y),ground(X+1.5,Y))+.25+.36*k);press('build');press('stand');if(/Post/.test(label()))press('stand')
  assert.match(press('place'),/Fitted to both posts/,site+' row '+k+' '+label())
 }
 assert(game.kit.beams.size>=7);still(site+' wall');assert.deepEqual([a,b].map(high),tops)
 reload(site+' wall')
 // Copy the whole wall: its posts go in just as deep.
 const p=timber()[3].pose,n=timber().length
 look(X,Y-2.4,(p[0]+p[3])/2,(p[1]+p[4])/2,p[2]);assert(game.kit.beamKey('copyAll'));frame(.02)
 if(/Square/.test(label())&&/Build square/.test(label()))press('cancel')
 look(X,Y-2.4,X,Y-6,ground(X,Y-6));Object.assign(game.s,{yaw:Math.PI,tilt:.5});frame(.02);frame(.02)
 press('place');assert.equal(timber().length,2*n,site+' copy: '+game.notice)
 assert(timber().slice(n).some(t=>Math.abs(t.pose[5]-t.pose[2])>1&&Math.abs(depth(t)-.3)<.02),site+' copied posts are driven too');still(site+' copy')
}
// Digging the post out frees it.
{
 reset();const [X,Y]=sites.level,t=post(X,Y,'down'),before=high(t)
 assert(game.forge.campEdit(Math.round(X),Math.round(Y),Math.round(ground(X,Y)*100)-120,30));game.kit.wakeGround(X,Y,3);wait(4)
 assert(before-high(t)>.8&&Math.abs(depth(t))<.03,'a post dug free drops')
}
{
 reset();const [X,Y]=sites.level,t=post(X,Y,'down')
 assert(game.forge.campEdit(Math.round(X),Math.round(Y),Math.round(ground(X,Y)*100)+100,30));game.kit.wakeGround(X,Y,3);assert(depth(t)>1.2);still('buried post')
}
console.log('Posts stand free or driven in, at any angle, on level and steep ground')
