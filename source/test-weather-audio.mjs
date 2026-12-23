// A roof is not a room. Weather stays clear under an open canopy, turns dull
// between walls and fades with every bend of a cave.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {m} from './earth-fixture.mjs'
Function(read('public/weather-audio.js','utf8'))()
const w=globalThis.weatherAudio
m.seedPark()
function hear(x,y,z){
 const feet=z??m.footing(x,y,m.terrainLevel(x,y)+1.2)
 const buried=m.buriedDepth(x,y,feet+1.65)>.05&&m.ceiling(x,y,feet)<9999
 // Leave the last place first, so every reading is complete.
 w.room(m,9e5,9e5,0,1.6,false)
 const q=w.room(m,x,y,feet,feet+1.6,buried)
 return {...q,buried,...w.mix(q.open,buried)}
}
const field=hear(209,-1),stall=hear(3,-20),house=hear(-36,-11)
console.log({field,stall,house})
assert(!field.covered&&field.open>.99&&field.hz>15900&&field.level>.99)
assert(stall.covered&&stall.open>.6&&stall.hz>12000&&stall.level>.85,'an open stall must not sound indoors')
assert(house.covered&&house.open<.25&&house.hz<2500&&house.level<.5,'walls dull the rain')
assert(stall.roof<4&&house.roof<8&&field.roof===Infinity)

// Turning rays past a door frame must not make the rain waver.
{const l=[];for(let i=0;i<60;i++){l.push(w.mix(w.room(m,-36,-11,.3,1.9,false).open).level)}
 assert(Math.max(...l)-Math.min(...l)<.12,'steady rain indoors '+(Math.max(...l)-Math.min(...l)))}

// The natural cave at (-131072, 0), from its mouth inwards.
const X=-131072,mouth=hear(X-7.5,6,41.5),bend=hear(X+4.5,18,41.6),deep=hear(X+13.5,10,30)
console.log({mouth,bend,deep})
assert(mouth.buried&&bend.buried&&deep.buried)
assert(mouth.level>.7&&bend.level<mouth.level*.6&&bend.level>0,'the storm fades on the way in')
assert.equal(deep.level,0);assert(deep.hz<500)

// Work is bounded: it runs with the sound, about twelve times a second.
{const t=performance.now();for(let i=0;i<500;i++)w.room(m,-36,-11,.3,1.9,false);const ms=(performance.now()-t)/500
 console.log('One indoor update',ms.toFixed(3),'ms');assert(ms<4)}

let last=0
for(let open=0;open<=1;open+=.05)for(const buried of [false,true]){const q=w.mix(open,buried);assert(q.level>=0&&q.level<=1.001&&q.hz>400&&q.hz<16001);if(!buried){assert(q.level>=last);last=q.level}}
// Closed cabins, an open tractor and a view from outside.
assert(w.cabin({kind:'buggy'},true).open<.2&&w.cabin({kind:'buggy'},false).open===1&&w.cabin({tractor:true},true).open>.7)
assert.equal(w.cabin({ski:true},true),null)
// The same freezing point as the flakes in storms.h.
assert.equal(w.fall(m,0,0,7,0),'hail')
const cold=z=>w.fall({memory:{buffer:new Float32Array([z]).buffer},climateSample:()=>0},0,0,3,0)
assert.equal(cold(-1),'snow');assert.equal(cold(9),'rain')
// Storm winds grow as they come and a dust front passes.
const near=w.gale(0,0,[0,40,4]),far=w.gale(0,0,[0,600,4])
assert(near.roar>far.roar*3&&near.hiss>far.hiss*3)
const front=[400,60,-60,-560].map(d=>w.gale(0,0,null,[d,4]))
assert(front[1].roar>front[0].roar&&front[2].hiss>front[1].hiss&&front[3].roar<.1*front[2].roar)
assert.equal(w.gale(0,0,null,null),null)
for(const name of w.surfaces){
 const a=w.patter({createBuffer:(n,size)=>{const data=new Float32Array(size);return {getChannelData:()=>data}}},name).getChannelData(0)
 let sum=0,peak=0;for(const v of a){assert(Number.isFinite(v));sum+=v*v;peak=Math.max(peak,Math.abs(v))}
 assert(Math.abs(Math.sqrt(sum/a.length)-.1)<.001&&peak<2.5,name+' '+peak)
}
console.log('Canopy, house, cave, cabins, snow, hail and storm winds passed')
