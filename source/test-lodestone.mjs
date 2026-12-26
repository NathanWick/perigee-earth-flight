// The gravity beam: it lifts, carries and hurls whatever a kind lists as loose,
// at a pace set by weight alone, and it lets go of what cannot follow.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=n=>readFileSync('public/'+n+'.js','utf8')
const source=read('aiming')+'\n'+read('lodestone')
const g=9.81,dt=1/60
function game(){
 const marks=[],notes=[],hits=[],struck=[]
 const s={time:0,walk:true,yaw:0,tilt:0,jump:0,east:0,north:0}
 const loose=[],standing=[],near=[]
 const thing=(name,kg,x,y,z,r=.4,more={})=>{
  const o={name,kg,p:[x,y,z],v:[0,0,0],r,live:true,free:false,wall:Infinity,...more}
  o.row=()=>({key:o,name,kg,ball:[...o.p,r],foot:o.p[2]-r,hold(){if(o.stuck)return;o.free=true;return {kind:o.kind||'item',meets:!!o.meets,alive:()=>o.live,at:()=>[...o.p],velocity:()=>[...o.v],push:d=>{o.v=o.v.map((n,i)=>n+d[i])},pull:()=>g}}})
  loose.push(o);return o
 }
 const env={
  s,notify:t=>notes.push(t),
  alpine:{local:()=>[s.x||0,s.y||0],height:()=>0,hydro:()=>({terrainLevel:()=>0,footing:()=>0,torchSolid:()=>false})},
  trail:{beaming:true},trailSound(){},
  things:{
   loose:()=>loose.filter(o=>o.live).map(o=>o.row()),weight:kg=>kg+' kg',heave:kg=>Math.max(1.5,12/(1+(kg/40)**.35)),
   around:()=>near,strike:(o,nx,ny,speed,kg)=>(struck.push([o,speed,kg]),speed*o.mass/(o.mass+kg)),
   reach:(from,dir,length)=>standing.map(o=>({...o,d:(o.y-from[1])/dir[1],point:[0,o.y,1]})).find(o=>o.d>=0&&o.d<=length),
   hit:(tool,scale)=>({tool,scale}),land:(o,blow)=>hits.push([o.name,blow.scale])},
  physicalBodies:{point:(o,x,y,z,r)=>{const d=Math.hypot(x-o.x,y-o.y);return {gap:d-o.r-r,nx:(x-o.x)/(d||1),ny:(y-o.y)/(d||1)}}},
  lessons:{mark:n=>marks.push(n)}
 }
 env.globalThis=env
 Function('env','with(env){'+source+'}')(env)
 const run=seconds=>{for(let i=0;i<Math.round(seconds/dt);i++){
  s.time+=dt;env.lodestone.step(dt)
  for(const o of loose)if(o.free&&o.live){
   o.v[2]-=g*dt;o.p=o.p.map((n,i)=>n+o.v[i]*dt)
   if(o.p[1]>o.wall){o.p[1]=o.wall;o.v=[0,0,0]}
   if(o.p[2]<o.r*.5){o.p[2]=o.r*.5;o.v=[o.v[0]*.9,o.v[1]*.9,Math.max(0,o.v[2])]}
  }
 }}
 return {env,s,beam:env.lodestone,thing,run,marks,notes,hits,struck,standing,near}
}
const far=o=>Math.hypot(...o.p)

// From a pebble to a truck: all come along, turn along and stay up, and a
// heavier one takes longer.
const times=[]
for(const kg of [2,80,950,3100,8500]){
 const t=game(),o=t.thing('Thing',kg,0,16,1.5,kg>2000?2:.5)
 t.run(.1);assert.equal(t.beam.target.key,o);assert.match(t.beam.hint(),/Hold click to carry/)
 assert(t.beam.tap());assert(t.beam.holding);assert.deepEqual(t.marks,['beamhold'])
 let n=0;while(Math.abs(o.p[1]-(o.r+5))>.5&&n++<400)t.run(.05)
 times.push(n*.05);t.run(3)
 assert(t.beam.holding&&Math.hypot(...o.v)<.1,kg+' kg hangs still')
 assert(Math.abs(o.p[2]-1.72)<.9,kg+' kg hangs in front of the eyes, at '+o.p[2])
 t.s.yaw=Math.PI/2;t.run(6);assert(o.p[0]>o.r+4&&Math.abs(o.p[1])<.4,kg+' kg turns along, to '+o.p+' '+t.beam.answer)
 t.beam.reach(4);t.run(4);assert(Math.abs(o.p[0]-o.r-9)<.4,'and goes farther out')
}
assert(times.every((t,i)=>!i||t>=times[i-1])&&times.at(-1)<6,'weight sets the pace: '+times)

// Hurled, it lands on the place under the crosshair, even when it hung beside
// the line. The light one flies faster.
for(const kg of [2,950]){
 const t=game(),o=t.thing('Rock',kg,0,8,1.5);t.run(.1);t.beam.tap();t.run(3)
 o.p[0]+=1.2;t.standing.push({name:'Tree',y:30});t.beam.tap()
 assert(!t.beam.holding);assert.deepEqual(t.marks,['beamhold','hurl'])
 const speed=Math.hypot(...o.v);assert(Math.abs(speed-t.beam.launchSpeed(kg))<3)
 let n=0;while(o.p[1]<30&&!t.hits.length&&n++<300)t.run(dt)
 assert(Math.abs(o.p[0])<.35&&Math.abs(o.p[2]-1.72)<.8,kg+' kg reaches the mark, at '+o.p)
 assert.equal(t.hits.length,1,'and the tree takes the blow once');t.run(1);assert.equal(t.hits.length,1)
}
assert(game().beam.launchSpeed(2)>game().beam.launchSpeed(3000)*1.5)

// A person in the way is struck once, with the real weight. A body whose own
// physics does that already is left to it.
for(const meets of [false,true]){
 const t=game();t.thing('Log',110,0,6,1.5,.3,{meets,kind:meets?'timber':'item'});t.run(.1);t.beam.tap();t.run(2)
 t.near.push({kind:'person',x:0,y:14,z:0,h:1.8,r:.35,mass:75,push:()=>0});t.beam.tap();t.run(1.5)
 assert.equal(t.struck.length,meets?0:1);if(!meets){assert.equal(t.struck[0][2],110);assert(t.struck[0][1]>20)}
}

// Nothing is too heavy. A whale comes along, and so does a Titan, taken by one
// leg: it hangs clear of the player, rises with the look and flies its own size.
{
 const w=game(),whale=w.thing('Whale',30000,0,9,1.5,2);w.run(.1);w.beam.tap();w.run(4);assert(w.beam.holding&&whale.free&&Math.hypot(...whale.v)<.2)
 const t=game(),R=640,o=t.thing('Titan',1e10,0,900,600,R),row=o.row
 o.row=()=>({...row(),ball:undefined,bone:[0,o.p[1],o.p[2]-600,0,o.p[1],o.p[2]-300,60,60],foot:null,limit:1300,mid:[...o.p,R],low:600})
 t.run(.1);t.beam.tap();assert(t.beam.holding,t.beam.answer);t.run(40)
 assert(t.beam.holding,t.beam.answer);assert(o.p[1]>R&&Math.abs(o.p[2]-600)<20,'it stays upright on the ground, at '+o.p)
 t.s.tilt=-.4;t.run(40);assert(o.p[2]>800,'and rises with the look, to '+o.p);t.beam.hurl();const from=o.p[1];while(o.p[2]>600&&o.p[1]<9000)t.run(.1)
 assert(o.p[1]-from>R,'hurled it goes '+(o.p[1]-from))
}
// Fast in the ground: it says so and nothing moves.
{
 const u=game();u.thing('Stone',3,0,9,1.5,.2,{stuck:true});u.run(.1);u.beam.tap();assert(!u.beam.holding)
 const v=game();v.beam.tap();assert.match(v.notes.at(-1),/Nothing in reach/)
}
// Behind a wall it strains, then lets go. So it does when the thing is gone or
// the tool is put away, and what is let go is not thrown.
{
 const t=game(),o=t.thing('Rock',900,0,8,1.5);t.run(.1);t.beam.tap();t.run(2);o.wall=4;t.beam.reach(9);t.run(4)
 assert(!t.beam.holding);assert.match(t.beam.answer,/Something holds it/)
 const u=game(),p=u.thing('Rock',9,0,8,1.5);u.run(.1);u.beam.tap();u.run(1);p.live=false;u.run(.1);assert(!u.beam.holding)
 const v=game(),q=v.thing('Rock',9,0,20,1.5);v.run(.1);v.beam.tap();v.run(.4);v.env.trail.beaming=false;v.run(dt)
 assert(!v.beam.holding&&Math.hypot(...q.v)<7.5);assert.deepEqual(v.marks,['beamhold'])
}
// The controller's own buttons, and only while the beam is out.
{
 const t=game();t.thing('Rock',9,0,8,1.5);t.run(.1)
 assert(!t.beam.button({12:true},[]),'the pad keeps its other uses with nothing held')
 // Down takes hold, up lets go, with no second press. LT hurls meanwhile.
 t.beam.button({7:true},[]);assert(t.beam.holding&&t.beam.gripped);t.run(.5);t.beam.release('key');assert(t.beam.holding,'another button going up changes nothing')
 t.beam.release('pad');assert(!t.beam.holding);assert.deepEqual(t.marks,['beamhold'])
 t.run(.1);assert(t.beam.key('KeyX'));assert(t.beam.key('BracketRight'));assert(t.beam.key('Backspace')&&!t.beam.holding)
 t.run(.1);t.beam.key('KeyX');assert(!t.beam.holding,'a button still down takes hold of nothing new');t.beam.release(null)
 for(const hurl of [()=>t.beam.button({6:true},[]),()=>t.beam.hurl(),()=>t.beam.key('Enter')]){
  const u=t.marks.length;t.thing('Rock',9,0,8,1.5);t.run(.3);t.beam.button({7:true},[]);assert(t.beam.holding);t.run(.3);hurl()
  assert(!t.beam.holding);assert.deepEqual(t.marks.slice(u),['beamhold','hurl']);t.beam.release('pad');t.run(2)
 }
 // A tap has no letting go, so it stays held. The button then puts it down.
 t.thing('Rock',9,0,8,1.5);t.run(.3);t.beam.tap();t.beam.release(null);assert(t.beam.holding&&!t.beam.gripped);t.beam.press('pointer');assert(!t.beam.holding);t.beam.release('pointer')
 t.env.trail.beaming=false;assert(!t.beam.button({7:true},[])&&!t.beam.key('KeyX')&&!t.beam.press('pad'))
}
// It knows no kinds: every owner lists its own.
assert(!/['"](animal|limb|actor)['"]\s*\?/.test(read('lodestone')))
for(const f of ['camp','buggy','pieces','field-items','cargo','games','trail','giants'])assert(/hold(\(\)|:|\})/.test(read(f)),f+' offers what lies loose')
console.log('Lodestone: '+times.map(n=>n.toFixed(1)).join(', ')+' s to bring in 2 kg to 8.5 t, aim, blows, limits, walls and buttons passed')
