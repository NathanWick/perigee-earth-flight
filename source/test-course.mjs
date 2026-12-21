// Exercise the real controller actions, preview geometry and saved journal.
import assert from 'node:assert/strict'
import {game,frame,wasm,stems,data,restore} from './timber-fixture.mjs'
const y=-32
const ops=()=>JSON.parse(data.get('pg10:solo'))
const dock=()=>game.$('hud').children.find(e=>e.id==='joinTools')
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
game.kit.padBuild('cancel');frame();assert.equal(ops().length,2)
console.log('Moving an existing log can switch sides and cancel without changing the build')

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
assert(!game.kit.postLocked);assert.equal(ops().length,2)
console.log('Lock both posts, slide independently of aim, clamp, replay, unlock and cancel passed')

// No manual camera adjustment between individual courses. Exercise a
// stack beyond the old arm's reach and across the player's eye level.
reset();place(0,.18)
game.at(0,y-5);game.s.tilt=Math.atan2(1.54,5);frame()
for(let i=1;i<=9;i++){
 assert(game.kit.canStack,'lost course '+i)
 assert(game.kit.beamKey('ArrowUp'));frame()
 near(stems[2],.18+i*.36)
 game.kit.padBuild('place');frame()
 assert.equal(ops().length,1+i)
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
