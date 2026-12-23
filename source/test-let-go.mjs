// Let go of wood, whole trees and other things without placing them.
import assert from 'node:assert/strict'
import {game,cut,frame,wasm,data,restore} from './timber-fixture.mjs'
const ground=(x,y)=>wasm.terrainLevel(x,y)
const timber=()=>[...game.kit.beams.values()].filter(t=>t.stage===3)
const middle=p=>[0,1,2].map(i=>(p[i]+p[i+3])/2)
const press=action=>{game.kit.padBuild(action);frame(1/60);return game.notice}
const wait=seconds=>{for(let i=0;i<seconds*60;i++)frame(1/60)}
const [X,Y]=[-36,-68]
const gap=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
let axe=true
function reset(){
 wasm.resetWorld();restore(new Map());game.trials.materials=true;game.pad.using=true
 axe=true;game.setTool({get axe(){return axe},select(){axe=true},wake(){}})
 stand(X,Y)
}
function stand(x,y,yaw=0,tilt=.38){
 game.s.testFloor=ground(x,y);game.at(x,y)
 Object.assign(game.s,{feet:ground(x,y),jump:0,jv:0,yaw,tilt,east:0,north:0});frame(1/60)
}
function log(x,y,z,vertical=0){
 const before=new Set(timber())
 assert(game.forge.campEdit(0,0,[4,0,300,18,0x925638,Math.round(x*1000),Math.round(y*1000),Math.round(z*1000),0,vertical,0],234))
 return timber().find(t=>!before.has(t))
}
const lay=(y=2.4)=>{const t=log(X,Y+y,ground(X,Y+y)+.19);wait(1);return t}
function lift(t){
 const [x,y]=game.local(),[u,v,z]=middle(t.pose)
 Object.assign(game.s,{yaw:Math.atan2(u-x,v-y),tilt:Math.atan2(game.s.feet+1.72-z,Math.hypot(u-x,v-y))});frame(1/60)
 assert.equal(game.kit.target?.wood,t,'aims at it');game.kit.padMove();frame(1/60)
 assert(game.kit.wallMove,game.notice)
}
// Walk, turning or not, with the game's own speed readings.
function walk(seconds,east,north,turn=0){
 let [x,y]=game.local()
 const n=Math.round(seconds*60)
 for(let i=0;i<n;i++){
  x+=east/60;y+=north/60
  const yaw=game.s.yaw+turn/60,tilt=game.s.tilt
  game.s.testFloor=ground(x,y);game.at(x,y)
  Object.assign(game.s,{feet:ground(x,y),yaw,tilt,east,north});frame(1/60)
 }
}
function same(note){
 wait(5);game.kit.flush()
 const poses=()=>timber().map(t=>t.pose.slice(0,6).map(v=>v.toFixed(3)).join()).sort(),saved=poses()
 restore(new Map(data));assert.deepEqual(poses(),saved,note+' after a reload')
}
// Standing still: it stays where it was let go, not where it came from.
{
 reset();const t=lay(),from=middle(t.pose);lift(t)
 walk(1.5,2,0)
 game.s.east=0;stand(...game.local(),0,.5);wait(.3)
 const n=timber().length,at=game.local()
 press('cancel');assert.equal(game.notice,'Let go');assert(!game.kit.placing)
 assert.equal(timber().length,n);wait(3)
 const to=middle(timber()[0].pose)
 assert(gap(to,from)>2,'does not go back '+gap(to,from));assert(gap(to,at)<8)
 assert(to[2]>ground(to[0],to[1])&&to[2]<ground(to[0],to[1])+.6,'lies on the ground');same('drop')
}
// Let go while moving or turning: it flies on in that direction.
for(const [east,north,turn,note] of [[4,0,0,'run right'],[0,5,0,'run ahead'],[0,0,3,'swing right'],[0,0,-3,'swing left']]){
 reset();const t=lay();lift(t);walk(.6,east,north,turn)
 const yaw=game.s.yaw
 press('cancel');const from=middle(timber()[0].pose);wait(2.5)
 const to=middle(timber()[0].pose),d=[to[0]-from[0],to[1]-from[1]]
 const way=turn?[Math.cos(yaw)*Math.sign(turn),-Math.sin(yaw)*Math.sign(turn)]:[east,north].map(v=>v/Math.hypot(east,north))
 const along=d[0]*way[0]+d[1]*way[1]
 console.log(note,along.toFixed(2))
 assert(along>.5,note+' '+along);same(note)
}
// Another tool, or boarding something.
for(const leave of ['tool','ride']){
 reset();const t=lay(),from=middle(t.pose);lift(t);walk(1,3,0)
 if(leave==='tool')axe=false;else game.s.rover={}
 frame(1/60);const now=middle(timber()[0].pose)
 assert(gap(now,from)>1.5,leave+' '+gap(now,from))
 game.s.rover=null;axe=true;frame(1/60);assert(!game.kit.placing,leave+' leaves the hands empty');same(leave)
}
// A pickup that was never moved keeps its joints. A menu keeps the piece in hand.
{
 reset();const t=lay();lift(t);walk(.4,2,0);assert(game.kit.placing)
 // Copies and new logs are real wood too and are paid for once.
 press('cancel');wait(3);stand(X,Y);press('build');walk(.3,2,0);press('cancel');assert.equal(timber().length,2,game.notice)
 wait(3);assert(!game.kit.placing)
 const u=timber()[0],[x,y,z]=middle(u.pose);stand(x,y-2.4);game.s.tilt=Math.atan2(game.s.feet+1.72-z,2.4);frame(1/60)
 assert.equal(game.kit.target?.wood,u);assert(game.kit.beamKey('KeyC'));walk(.5,3,0);press('cancel')
 assert.equal(timber().length,3,'single copy');same('copy')
}
// Joined wood goes as one piece.
{
 reset();const a=lay(),p=middle(a.pose),b=log(p[0],p[1],p[2]+.36)
 assert(game.forge.campEdit(...a.ids,[0,...b.ids,0,0,0,0,0,0],234));wait(1)
 lift(timber()[0]);walk(1,3,0);press('cancel');assert.equal(game.notice,'Let go')
 wait(4);const [q,r]=timber().map(t=>middle(t.pose))
 assert.equal(timber().length,2);assert(Math.abs(Math.hypot(q[0]-r[0],q[1]-r[1],q[2]-r[2])-.36)<.02,'still joined')
 assert(gap(q,p)>1.5);same('pair')
}
// A copied group is only a plan. Back clears it and leaves nothing behind.
{
 const a=timber()[0],p=middle(a.pose);stand(p[0],p[1]-2.4);game.s.tilt=.5;frame(1/60);lookAt(p)
 assert(game.kit.beamKey('copyAll'));frame(1/60);const n=timber().length;press('cancel');assert(!game.kit.placing);assert.equal(timber().length,n)
}
function lookAt(p){const [x,y]=game.local();game.s.yaw=Math.atan2(p[0]-x,p[1]-y);game.s.tilt=Math.atan2(game.s.feet+1.72-p[2],Math.hypot(p[0]-x,p[1]-y));frame(1/60)}
console.log('Wood let go drops or flies on, and never returns')
