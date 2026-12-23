// Build up to the top of tall walls and pillars with both feet on the ground.
import assert from 'node:assert/strict'
import {game,frame,wasm,data,restore} from './timber-fixture.mjs'
const ground=(x,y)=>wasm.terrainLevel(x,y)
const timber=()=>[...game.kit.beams.values()].filter(t=>t.stage===3)
const press=action=>{game.kit.padBuild(action);frame(.02);return game.notice}
const label=()=>game.tools.innerHTML.replace(/<svg.*?<\/svg>/g,'').replace(/<[^>]+>/g,'|').replace(/\|+/g,'|')
const top=t=>Math.max(t.pose[2],t.pose[5])
const [X,Y]=[-36,-68],floor=ground(X,Y)
function reset(){wasm.resetWorld();restore(new Map());game.trials.materials=true;game.pad.using=true}
function look(x,y,tx,ty,z){
 const feet=ground(x,y)
 game.s.testFloor=feet;game.at(x,y)
 Object.assign(game.s,{feet,jump:0,yaw:Math.atan2(tx-x,ty-y),tilt:Math.atan2(feet+1.72-z,Math.hypot(tx-x,ty-y))})
 assert(game.s.tilt>-1.34,'a player can look this far up')
 frame(.02);frame(.02)
}
// D-pad up, as the controller decides it.
const copy=()=>game.kit.beamKey(game.kit.moveGroupSize&&game.kit.canCopyOne?'copyOne':game.kit.canStack?'ArrowUp':'KeyC')
function reload(count,note){
 for(let i=0;i<60;i++)frame(1/30)
 game.kit.flush()
 const poses=()=>timber().map(t=>t.pose.slice(0,6).map(v=>v.toFixed(3)).join()).sort(),saved=poses()
 assert.equal(saved.length,count,note)
 restore(new Map(data));assert.deepEqual(poses(),saved,note+' after a reload')
}
// Rows of logs. The upper ones are all set from one spot on the ground.
for(const [back,rows] of [[3,38],[6,38],[11,38]]){
 reset()
 look(X,Y-3,X,Y,floor+.1);press('build');press('place')
 for(let n=1;n<rows;n++){
  const t=timber().at(-1),p=t.pose,z=p[2]-floor
  look(X,Y-(z<(back>6?6:2)?3:back),(p[0]+p[3])/2,(p[1]+p[4])/2-.17,p[2]+.02)
  assert.equal(game.kit.target?.wood,t,'aiming at row '+n+' from '+back+' m')
  assert(copy());frame(.02);press('place')
  assert.equal(timber().length,n+1,'row '+(n+1)+' from '+back+' m: '+game.notice)
 }
 assert(top(timber().at(-1))-floor>13)
 reload(rows,'wall from '+back)
}
// A pillar of posts set on one another.
for(const [back,count] of [[3,4],[6,6],[11,6]]){
 reset()
 look(X,Y-3,X,Y,floor);press('build');press('stand');press('place')
 for(let n=1;n<count;n++){
  const t=timber().at(-1),p=t.pose
  look(X,Y-(n<2?3:back),p[0],p[1],top(t)-.05)
  assert.equal(game.kit.target?.wood,t,'aiming at post '+n+' from '+back+' m')
  assert(copy());frame(.02)
  look(X,Y-(n<2?3:back),p[0],p[1],top(t)-.05)
  assert.match(label(),/Top face/,'post '+(n+1)+' from '+back+' m');press('place')
  const u=timber().at(-1)
  assert(Math.abs(Math.min(u.pose[2],u.pose[5])-top(t))<.005&&Math.hypot(u.pose[0]-p[0],u.pose[1]-p[1])<.005,'post '+(n+1)+' stands on the last')
 }
 reload(count,'pillar from '+back)
}
// Looking level or down, the ground and distant wood are no closer.
reset()
look(X,Y-3,X,Y,floor+.1);press('build');press('place')
look(X,Y-12,X,Y,floor+.18);assert(!game.kit.target?.wood,'a log 12 m ahead stays out of reach')
look(X,Y-3,X,Y,floor+9);press('build')
const n=timber().length;press('place')
{const p=timber().at(-1).pose,[x,y]=game.local();assert(timber().length===n+1&&Math.hypot((p[0]+p[3])/2-x,(p[1]+p[4])/2-y)<8.1,'a new log still lands nearby')}
console.log('Walls of 38 rows and pillars of 6 posts are built from the ground')
