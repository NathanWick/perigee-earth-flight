// Exercise the real gamepad actions, preview buffer and journal replay.
import assert from 'node:assert/strict'
import {game,frame,stems,data,restore,wasm} from './timber-fixture.mjs'
const y=-32,ops=()=>JSON.parse(data.get('pg10:solo'))
const stem=i=>Array.from(stems.slice(i*16,i*16+16))
const dock=()=>game.$('hud').children.find(el=>el.id==='joinTools')
const tap=key=>{dock().onclick({target:{closest:()=>({dataset:{key}})}});frame()}
const near=(a,b)=>assert(Math.abs(a-b)<.002,[a,b])
function reset(x=0){
 wasm.resetWorld();restore(new Map())
 game.at(x,y-2);game.s.feet=0;game.trials.materials=true
 game.s.tilt=Math.atan2(1.72-.18,2)
}
function place(x,d=0,z=.18,kind=0,len=300){
 assert(game.forge.campEdit(0,0,[4,kind,len,18,0x70432a,Math.round(1000*x),(d+y)*1000,Math.round(1000*z),0,0,0],234))
 const id=ops().at(-1)[0]
 return [parseInt(id.slice(0,8),16)&0x7fffffff,parseInt(id.slice(8,16),16)|0]
}
function slide(x,d=0){
 const [a,b]=game.local()
 game.s.lon+=(x-a)/(6371000*Math.cos(33.31*Math.PI/180));game.s.lat+=(y-2+d-b)/6371000;game.s.yaw=0;frame()
}
for(const wall of [false,true]){
 reset(-1.25)
 const a=place(0)
 if(wall){
  const b=place(0,0,.54)
  assert(game.forge.campEdit(...a,[0,...b,0,0,0,0,0,0],234))
 }
 place(4)
 frame()
 const start=stem(0),n=ops().length
 assert(game.kit.padMove());frame()
 assert.equal(stem(0)[8],5)
 for(let i=0;i<6;i++)near(stem(0)[i],start[i])
 assert.equal(n,ops().length)
 game.s.yaw+=.09;frame()
 assert(stem(0)[0]>-1.43&&stem(0)[0]<-1.1)
 slide(-.45);near(stem(0)[3],2.3)
 slide(-.30);near(stem(0)[3],2.5);assert.equal(stem(0)[15],1)
 slide(-.36);near(stem(0)[3],2.5)
 slide(-.46);near(stem(0)[3],2.29);assert.equal(stem(0)[15],0)
 slide(-.30);tap('mode-Off');near(stem(0)[3],2.45)
 tap('mode-Auto')
 game.kit.padBuild('cancel');frame()
 assert.equal(n,ops().length)
 near(stem(0)[3],1.5)
}
console.log('Off-centre grab, stick drag, magnetic end, release, Snap off and cancel passed for loose and bound logs')
for(const gap of [2,2.49,2.5,2.727,2.728,3,3.333,3.334,3.75,3.76,5]){
 reset()
 const x=(gap+.34)/2
 place(-x,0,0,2);place(x,0,0,2)
 game.s.tilt=Math.atan2(1.72-.9,2);frame()
 tap('build')
 const fits=gap*1.1>=3&&gap*.9<=3,short=gap*.9>3
 const label=fits?'Fit both':short?'Attach end':'Join both'
 assert(dock().innerHTML.includes(label),gap+' '+dock().innerHTML)
 const start=short?-gap/2:fits?-gap/2:-1.5
 const end=start+(fits?gap:3)
 near(stems[0],start);near(stems[3],end)
 tap('mode-Off');assert(!dock().innerHTML.includes(label))
 tap('mode-Auto');assert(dock().innerHTML.includes(label))
 game.kit.padBuild('place');frame()
 assert.equal(ops().at(-1)[3][0],fits?18:19)
 const saved=new Map(data)
 wasm.resetWorld();restore(saved);game.at(0,y-2);game.s.tilt=Math.atan2(1.72-.9,2);frame()
 assert.equal(game.kit.target.wood.group.size,short?2:3)
 near(stem(2)[0],start);near(stem(2)[3],end)
}
console.log('90–110% fit, one-end support, overhangs and journal replay passed')
reset(-1.25)
game.pad.using=true
place(0);frame()
assert(game.kit.padMove());frame()
game.s.yaw=Math.PI/2;frame()
near(stem(0)[0],stem(0)[3]);near(stem(0)[1]-stem(0)[4],3)
assert(game.kit.padRotate(0,-1,.5));frame()
assert(stem(0)[5]-stem(0)[2]>2&&stem(0)[2]>.1)
game.kit.padRotate(0,0,0);frame()
assert(game.kit.placing&&!game.kit.adjusting&&stem(0)[2]>.1)
game.kit.padBuild('cancel')
game.pad.using=false
reset()
const a=place(0),b=place(0,0,.54)
assert(game.forge.campEdit(...a,[0,...b,0,0,0,0,0,0],234))
frame();tap('only');assert(dock().innerHTML.includes('Copy one'))
tap('KeyC');tap('mode-Off');slide(4)
game.kit.padBuild('place');frame()
assert.equal(ops().at(-1)[3][0],20)
const saved=new Map(data)
wasm.resetWorld();restore(saved);game.at(0,y-2);game.s.tilt=Math.atan2(1.72-.18,2);frame()
assert.equal(game.kit.target.wood.group.size,2)
near(stem(2)[3]-stem(2)[0],3)
assert.equal(stem(3)[8],0)
console.log('Stick turn and one-piece copy from a group passed')

// A v92 rail at the former 80% limit must keep its length and both joins.
reset()
const legacyLeft=place(-2.045,0,0,2),legacyRight=place(2.045,0,0,2)
assert(game.forge.campEdit(0,0,[18,...legacyLeft,...legacyRight,900,0,300,18,0x70432a],234))
const oldWorld=new Map(data)
wasm.resetWorld();restore(oldWorld);game.at(0,y-2);game.s.tilt=Math.atan2(1.72-.9,2);frame()
assert.equal(game.kit.target.wood.group.size,3)
near(stem(2)[3]-stem(2)[0],3.75)
console.log('Legacy 80% fit replays without shrinking or detaching')

// A global metre coordinate can consume an entire log's diameter in
// float32. Keep the residuals at both ends for the local mesh builder.
{
 const x=12599972.235
 reset(x)
 place(x)
 frame()
 const t=stem(0),fraction=new Float32Array(wasm.memory.buffer,wasm.stemFractions(),4)
 assert.equal(t[8],4)
 assert.equal(t[12],0)
 near(t[0]+fraction[0],x-1.5)
 near(t[3]+fraction[2],x+1.5)
 console.log('Round timber retained both sub-metre endpoints beyond 12,000 km')
}

// Single beam carried up to two multi-course walls, offset by more than
// the old 30 cm limit. Both real posts and all their links must replay.
for(const lean of [0,5]){
 reset()
 const rail=place(0)
 for(const sign of [-1,1]){
  const a=place(sign*1.77,.45,0,2)
  if(lean)assert(game.forge.campEdit(...a,[3,sign*1770,-31550,1500,0,0,lean],234))
  for(let j=0;j<8;j++){
   assert(game.forge.campEdit(0,0,[4,0,300,18,0x70432a,sign*1770,-29880,180+j*360,-90,0,0],234))
   const id=ops().at(-1)[0]
   assert(game.forge.campEdit(...a,[0,parseInt(id.slice(0,8),16)&0x7fffffff,parseInt(id.slice(8,16),16)|0,0,0,0,0,0,0],234))
  }
 }
 frame()
 assert(game.kit.padMove());frame()
 slide(.12,.04)
 assert(dock().innerHTML.includes('Fit both'),dock().innerHTML)
 near(Math.abs(stem(0)[3]-stem(0)[0]),3.2)
 const height=stem(0)[2],north=stem(0)[1]
 tap('mode-Off')
 assert(!dock().innerHTML.includes('Fit both'))
 tap('mode-Auto')
 slide(.1,-1)
 assert(!dock().innerHTML.includes('Fit both'))
 slide(.12,.04)
 assert(dock().innerHTML.includes('Fit both'))
 game.kit.padBuild('place');frame()
 const op=ops().at(-1)
 assert.equal(op[3][0],18)
 assert.deepEqual(op.slice(1,3),rail)
 const file=new Map(data)
 wasm.resetWorld();restore(file);game.at(0,north-2)
 game.s.tilt=Math.atan2(1.72-height,2);frame()
 const fitted=game.kit.target.wood
 assert.equal(fitted.group.size,19)
 assert.equal(fitted.group.joints.filter(j=>j.a===fitted||j.b===fitted).length,2)
}
console.log('Offset beam seated between two joined walls, snap release and both saved joints passed')
