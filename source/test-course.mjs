// Exercise the real controller actions, preview geometry and saved journal.
import assert from 'node:assert/strict'
import {game,frame,wasm,stems,data,restore} from './timber-fixture.mjs'
const y=-32
const ops=()=>JSON.parse(data.get('pg10:solo'))
const dock=()=>game.tools
const labels=()=>dock().innerHTML.replace(/<[^>]+>/g,' ')
const near=(a,b)=>assert(Math.abs(a-b)<.002,[a,b,labels(),game.notice])
const tap=key=>{dock().onclick({target:{closest:()=>({dataset:{key}})}});frame()}
const reset=()=>{
 wasm.resetWorld();restore(new Map())
 game.trials.materials=true
 game.at(0,y-2);game.s.feet=0;game.s.tilt=0
}
const place=(x,z,kind=0,dy=0,len=300)=>assert(game.forge.campEdit(0,0,
 [4,kind,len,18,0x70432a,Math.round(x*1000),Math.round((y+dy)*1000),Math.round(z*1000),0,0,0],234))
function posts(){place(-1.67,0,2);place(1.67,0,2)}
function point(z,x=0){
 game.kit.buildPointer(x/(2*1.235),(z-1.72)/(2*1.235))
 frame()
}
function replay(z){
 const saved=new Map(data)
 wasm.resetWorld();restore(saved)
 game.at(0,y-2);game.s.tilt=Math.atan2(1.72-z,2);frame()
 return game.kit.target.wood
}
reset();posts();place(0,.18,0,-.22)
game.pad.using=true
game.s.tilt=Math.atan2(1.54,1.78);frame()
assert(game.kit.padMove());frame()
assert.match(labels(),/Fit both/)
near(stems[1],y);near(stems[2],.18)
assert.equal(ops().length,3)
game.kit.padBuild('place');frame()
assert.equal(ops().at(-1)[3][0],18)
assert.equal(replay(.18).group.size,3)
console.log('First lift with no stick motion fits both posts at ground level and replays')

// Pick up an existing rail, then turn so its ends are well off the posts.
// R3 should offer the nearby opening before the free preview snaps to it.
reset();posts();place(0,.18,0,-.8)
game.s.tilt=Math.atan2(1.54,1.2);frame()
assert(game.kit.padMove())
game.s.yaw=.64;game.s.tilt=.57;frame()
assert.match(labels(),/Lock posts/)
assert.doesNotMatch(labels(),/Between posts/)
game.kit.padBuild('adjust');frame()
assert(game.kit.postLocked)
near(stems[2],.18);near(stems[1],y);near(stems[4],y)
game.kit.padBuild('up');frame();near(stems[2],.28)
game.kit.padBuild('place');frame()
assert.equal(replay(.28).group.size,3)
reset();posts();frame();tap('build');tap('mode-Off')
assert.doesNotMatch(labels(),/Lock posts/)
tap('cancel')
console.log('Side approach, loose timber, post lift, confirmed replay and Snap Off passed')

for(const kind of [0,1]){
 reset();place(0,1,kind);frame();tap('build')
 const offset=.18+(kind?.065:.18)
 point(kind?1.06:1.15)
 assert.match(labels(),/Top face/);assert.match(labels(),/↓ Below/);near(stems[2],1+offset)
 game.kit.padBuild('down');frame();near(stems[2],1-offset)
 assert(!game.kit.adjusting);assert.equal(ops().length,1)
 game.kit.padBuild('up');frame();near(stems[2],1+offset)
 assert(game.kit.adjust('ArrowDown'));frame();near(stems[2],1-offset)
 near(stems[1],y);near(stems[4],y)
 tap('above');near(stems[2],1+offset)
 tap('below');near(stems[2],1-offset)
 tap('joinPlace')
 const t=replay(1-offset)
 assert.equal(t.group.size,2)
 near(t.pose[2],1-offset)
}
console.log('Pad, keyboard and touch chose above and below a log and plank, joined and reloaded')
reset();place(0,.18);frame();tap('build');point(.34)
tap('below');assert.match(labels(),/Ground in the way/)
game.kit.padBuild('place');frame();assert(game.kit.placing);assert.equal(ops().length,1)
tap('above');near(stems[2],.54)
tap('mode-Off');assert(!game.kit.stackable)
tap('cancel')
console.log('Underground contact cannot write a placement and Snap Off releases it')

reset();posts();frame();tap('build')
point(.39);near(stems[2],.18)
point(2.67);near(stems[2],2.82)
point(1.3);near(stems[2],1.3)
tap('KeyF');tap('build');point(1.3)
assert.match(labels(),/Fit both/);assert(game.kit.stackable)
tap('below');near(stems[2],.94);assert.match(labels(),/Fit both/)
tap('above');near(stems[2],1.66);assert.match(labels(),/Fit both/)
tap('below');tap('KeyF')
assert.equal(replay(.94).group.size,4)
console.log('Bottom, middle and high catches and adding a course beneath a fitted rail passed')

reset();place(0,1);place(0,.18,0,-.8)
game.s.tilt=Math.atan2(1.54,1.2);frame()
assert(game.kit.padMove());game.s.tilt=0;point(1.15)
assert.match(labels(),/Above/)
game.kit.padBuild('down');frame();near(stems[2],.64)
game.kit.padBuild('up');frame();near(stems[2],1.36)
game.kit.padBuild('cancel');frame();assert.equal(ops().length,3);assert(!game.kit.placing);near(stems[18],1.36)
console.log('Moving an existing log can switch sides and is let go above the build')

reset();posts();place(0,.18,0,-.85)
game.s.tilt=Math.atan2(1.54,1.15);frame();tap('KeyC')
game.s.tilt=0;point(1.35);assert.match(labels(),/Fit both/)
tap('KeyF');assert.equal(ops().at(-1)[3][0],18)
assert.equal(replay(1.35).group.size,3)
console.log('Copy can fit a post opening immediately')

reset();place(0,.18);place(0,.54);game.s.tilt=Math.atan2(1.75,2);frame();tap('build')
near(stems[2],.18)
console.log('Low aim settles beside the bottom course')

reset();posts();frame();tap('build');point(.39)
assert.match(labels(),/Lock posts/)
game.kit.padBuild('adjust');frame()
assert(game.kit.postLocked)
game.s.yaw=.64;point(2.4,.5)
near(stems[1],y);near(stems[4],y);near(stems[2],.18)
game.kit.padBuild('up');frame();near(stems[2],.28)
tap('above');near(stems[2],.38)
assert(game.kit.adjust('ArrowDown',true));frame();near(stems[2],.37)
assert.equal(ops().length,2)
for(let i=0;i<30;i++)game.kit.padBuild('up')
game.s.yaw=0;frame();near(stems[2],2.82)
game.kit.padBuild('down');frame();near(stems[2],2.72)
game.kit.padBuild('place');frame()
assert(!game.kit.postLocked)
assert.equal(ops().at(-1)[3][5],2720)
assert.equal(replay(2.72).group.size,3)
reset();posts();frame();tap('build');point(.39)
tap('postLock');tap('above');tap('postLock')
assert(!game.kit.postLocked)
point(1.15);near(stems[2],1.15)
assert(game.kit.beamKey('KeyJ'));frame()
assert(game.kit.postLocked)
tap('cancel')
assert(!game.kit.postLocked&&!game.kit.placing);assert.equal(ops().length,3)
console.log('Lock both posts, slide independently of aim, clamp, replay, unlock and let go passed')

// No manual camera adjustment between individual courses. Exercise a
// stack beyond the old arm's reach and across the player's eye level.
reset();place(0,.18)
game.at(0,y-5);game.s.tilt=Math.atan2(1.54,5);frame()
for(let i=1;i<=9;i++){
 assert(game.kit.canStack,'lost course '+i)
 assert(game.kit.beamKey('ArrowUp'));frame()
 near(stems[2],.18+i*.36)
 game.kit.padBuild('place');frame()
 // Each course is placed and then fastened to the one below it.
 assert.equal(ops().length,1+2*i)
 assert.equal(game.kit.target.wood.group.size,1+i)
 near(game.kit.target.wood.pose[2],.18+i*.36)
 near(game.s.tilt,Math.atan2(1.54-i*.36,5))
}
const savedStack=new Map(data)
wasm.resetWorld();restore(savedStack);game.at(0,y-5)
game.s.tilt=Math.atan2(1.54-9*.36,5);frame()
near(game.kit.target.wood.pose[2],.18+9*.36)
console.log('Up + R2 repeated nine times and reloaded the top course')

reset();place(0,.18);game.s.tilt=Math.atan2(1.54,2);frame()
assert(game.kit.padMove());frame()
game.s.yaw=.45;game.s.tilt=0;frame()
game.kit.padBuild('up');frame()
near((stems[0]+stems[3])*.5*Math.cos(.45)-((stems[1]+stems[4])*.5-y+2)*Math.sin(.45),0)
console.log('Up centres a free grip')

// The right foot is higher up the slope. Both posts lean away from
// the player. Aim through the actual opening, then build without re-aiming.
for(const angle of [0,20]){
 reset()
 const lean=angle*Math.PI/180,dy=z=>z*Math.tan(lean)
 for(const sign of [-1,1]){
  const foot=sign===1?.24:0
  assert(game.forge.campEdit(0,0,[4,2,340,18,0x70432a,sign*1670,
   Math.round((y+dy(foot))*1000),foot*1000,0,0,-angle],234))
 }
 frame();tap('build')
 const aim=z=>{game.kit.buildPointer(0,(z-1.72)/((2+dy(z))*1.235));frame()}
 aim(.48)
 assert.match(labels(),/Fit both/)
 near(stems[2],.42);near(stems[1],y+dy(.42))
 tap('postLock');tap('above');near(stems[1],y+dy(.52))
 tap('KeyF')
 game.s.tilt=Math.atan2(1.2,2+dy(.52));frame()
 const height=i=>.52+i*.36*Math.cos(lean)
 const check=(p,i)=>{
  assert(Math.abs(p[2]-height(i))<.004)
  for(const k of [0,3]){
   near(Math.abs(p[k]),1.5)
   near(p[k+1],y+dy(p[k+2]))
  }
 }
 for(let i=1;i<=5;i++){
  assert(game.kit.beamKey('ArrowUp'));frame()
  check(stems,i)
  game.kit.padBuild('place');frame()
  const t=game.kit.target.wood
  check(t.pose,i)
  assert.equal(t.group?.size,i+3)
 }
 const saved=new Map(data)
 wasm.resetWorld();restore(saved);game.at(0,y-2)
 game.s.tilt=Math.atan2(1.72-height(5),2+dy(height(5)));frame()
 const wall=game.kit.target.wood.group
 assert.equal(wall.size,8)
 const rows=[...wall].map(t=>t.pose).filter(p=>Math.abs(p[2]-p[5])<.001)
 assert.equal(rows.length,6)
 rows.sort((a,b)=>a[2]-b[2]).forEach(check)
}
console.log('Upright and outward posts on unequal footings keep both seams through lock, repeated Stack and reload')

// Moving each row up a world diameter would leave daylight between logs.
reset()
for(const sign of [-1,1])assert(game.forge.campEdit(0,0,[4,2,300,18,0x70432a,
 sign*1670,(y+1)*1000,0,0,0,-20],234))
game.s.tilt=Math.atan2(1.72,3)
game.$('makewallKit').onclick();frame()
assert.match(labels(),/Fit wall/)
const row=i=>Array.from(stems.slice(i*16,i*16+6))
const ghost=Array.from({length:7},(_,i)=>row(i))
tap('KeyF')
assert.equal(ops().at(-1)[3][7],5)
const kit=new Map(data)
wasm.resetWorld();restore(kit);game.at(0,y-2);frame()
for(const [i,p] of ghost.entries()){
 near(p[1],y+1+p[2]*Math.tan(Math.PI/9))
 near(p[4],p[1])
 if(i)near(Math.hypot(p[1]-ghost[i-1][1],p[2]-ghost[i-1][2]),.36)
 row(i+2).forEach((n,j)=>near(n,p[j]))
}
console.log('Inclined kit courses touch their neighbours and replay the preview')

// A pre-update kit could already be on a slightly inclined pair.
// Old saves used world-height offsets and must keep those exact positions.
const old=ops()
old[0][3][10]=old[1][3][10]=-8
old[2][3][7]=2
kit.set('pg10:solo',JSON.stringify(old))
wasm.resetWorld();restore(kit);game.at(0,y-2);frame()
for(let i=0;i<7;i++){
 const p=row(i+2)
 near(p[2],.18+i*.36)
 near(p[1],y+1+p[2]*Math.tan(8*Math.PI/180))
}
console.log('Older fitted wall edits retain their original world-height spacing')

// Diverging posts change the span, even though their average lean is zero.
reset()
for(const sign of [-1,1])assert(game.forge.campEdit(0,0,[4,2,330,18,0x70432a,
 sign*1540,y*1000,0,0,-sign*12,0],234))
frame();tap('build');point(.65);tap('KeyF')
game.s.tilt=Math.atan2(1.72-.65,2);frame()
for(let i=1;i<=3;i++){
 assert(game.kit.beamKey('ArrowUp'));frame()
 const z=.65+i*.36,angle=Math.PI/15
 const half=1.54+Math.tan(angle)*z-.17/Math.cos(angle)
 near(stems[2],z);near(Math.abs(stems[0]),half);near(Math.abs(stems[3]),half)
 tap('KeyF')
 assert.equal(game.kit.target.wood.group.size,3+i)
}
console.log('Splayed posts refit each growing span at both ends')

// A single side-mounted rail has no second end to refit. Repeated copies
// must retain its offset from the post, in both stacking directions.
reset()
assert(game.forge.campEdit(0,0,[4,2,350,18,0x70432a,0,y*1000,0,0,0,-20],234))
frame();tap('build');point(1.15)
assert.match(labels(),/Side face/)
const base=stems[2],north=stems[1]
tap('joinPlace')
game.s.tilt=Math.atan2(1.72-base,north-y+2);frame()
for(let i=1;i<=3;i++){
 assert(game.kit.beamKey('ArrowUp'));frame()
 if(i===1){
  tap('below');near(stems[1],north-.36*Math.sin(Math.PI/9))
  tap('above')
 }
 near(stems[1],north+i*.36*Math.sin(Math.PI/9))
 near(stems[2],base+i*.36*Math.cos(Math.PI/9))
 tap('KeyF')
 assert.equal(game.kit.target.wood.group.size,2+i)
}
console.log('Above and below follow a single side attachment without drifting')
