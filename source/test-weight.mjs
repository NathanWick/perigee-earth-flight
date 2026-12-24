// Weight in every touch: heavy things start late and swing on, the edge stops
// by what it met, and nothing about it takes longer than a moment.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {wasm as m,game as g,frame,draw} from './timber-fixture.mjs'
const knocks=[]
globalThis.motionFx={knock:f=>knocks.push(f)}
const things=Function(read('public/things.js','utf8')+';return globalThis.things')()

// One pace for everything that is held, slower with weight.
let last=Infinity
for(const kg of [0,.3,2,8,30,200]){const w=things.heave(kg);assert(w<=last&&w>=4,'pace '+kg);last=w}
for(const kg of [1,30,1000])assert(things.swingTime(kg)<.5,'a door never keeps the next press waiting')
assert(things.swingTime(60)>1.3*things.swingTime(2))
for(const slow of [0,1]){
 assert.equal(things.ease(0,slow),0);assert.equal(things.ease(1,slow),1)
}
assert(things.ease(.25,1)<.6*things.ease(.25,0),'a heavy leaf starts slowly')

// A quarter turn: the load lags, comes after, swings past a little and rests.
function turn(kg){
 const pull=things.drag(.8),out=[]
 for(let i=0;i<240;i++)out.push(pull(Math.min(1.2,i*.08),i/60,kg))
 return {most:Math.max(...out.map(Math.abs)),past:Math.max(...out),rest:Math.abs(out.at(-1)),back:out.findLastIndex(v=>Math.abs(v)>.05)}
}
const light=turn(.5),heavy=turn(60)
assert(heavy.most>1.5*light.most&&heavy.most<=.8,JSON.stringify([light,heavy]))
assert(heavy.past>.01&&heavy.back>light.back)
for(const q of [light,heavy])assert(q.rest<.002,'comes to rest')
// The same at any frame rate, and nothing left over after a pause.
{const a=things.drag(),b=things.drag();let u,v;for(let i=0;i<=60;i++)u=a(i/60,i/60,20);for(let i=0;i<=20;i++)v=b(i/20,i/20,20);assert(Math.abs(u-v)<.05);assert.equal(b(9,9,20),0)}

// A blow is as hard as what stands behind it.
assert(things.blow(3)<.15&&things.blow(75)>.6&&things.blow(Infinity)===1)
assert.equal(knocks.length,3);assert(knocks[0]<knocks[1]&&knocks[1]<knocks[2])

// Both hands hold a carried tree, and it swings round after the player.
g.at(-10,5.8)
for(let i=g.kit.target.need;i--;){g.kit.chop();for(let j=0;j<8;j++)frame(.08)}
frame(2);draw()
const row=()=>{draw();return Array.from(new Float32Array(m.memory.buffer,m.stemData(),16))}
const p=row(),x=p[0]+.6*(p[3]-p[0]),y=p[1]+.6*(p[4]-p[1]),len=Math.hypot(p[3]-p[0],p[4]-p[1])
let u=(p[4]-p[1])/len,v=-(p[3]-p[0])/len
if(m.elevation(x+1.9*u,y+1.9*v)>m.terrainLevel(x,y)+1){u=-u;v=-v}
g.at(x+1.9*u,y+1.9*v);g.s.yaw=Math.atan2(-u,-v);g.s.tilt=.54;frame(.02);draw()
assert(g.kit.beamKey('KeyF'));for(let i=0;i<40;i++)frame(.05)
const hands=new Float32Array(m.memory.buffer,m.productCount(0),7),bearing=()=>{const q=row();return Math.atan2(q[4]-q[1],q[3]-q[0])}
g.kit.haulHands();assert.equal(hands[3],3);assert(hands[6]===1)
const from=bearing();g.s.yaw+=.4;frame(1/60)
const wrap=a=>Math.abs(Math.atan2(Math.sin(a),Math.cos(a)))
assert(wrap(bearing()-from)<.2,'a tree does not turn at once')
for(let i=0;i<60;i++)frame(.05)
assert(Math.abs(wrap(bearing()-from)-.4)<.03,'but it gets there '+wrap(bearing()-from))
console.log('Weight: heavy things lag, swing on and rest, and a blow stops by what it met')
