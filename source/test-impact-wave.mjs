import assert from 'node:assert/strict'
import {m} from './earth-fixture.mjs'
const x=-1100000,y=0
const top=d=>m.terrainLevel(x+d,y)
const run=(speed)=>{
 m.resetWorld();m.liveFlow(1)
 assert.equal(m.startSurge(x,y,3,speed),1)
 let high=0,low=0,far=0,early=0
 const history=[]
 for(let j=0;j<300;j++){
  m.flowStep(1/(10*speed))
  if(j<8)early=Math.max(early,Math.abs(top(65)))
  if(j<125)assert(Math.abs(m.surgeVolume())<.05,'Conserve displaced volume')
  high=Math.max(high,top(65));low=Math.min(low,top(65))
  far=Math.max(far,top(110))
  if(j%10===0)history.push(top(65))
 }
 assert(high>.3&&low<-.3&&early<.001&&far>.05)
 assert.equal(m.waterWork(),0)
 assert.equal(top(65),0)
 return history
}
assert.deepEqual(run(1),run(4),'speed changes time, never magnitude')
m.resetWorld();m.liveFlow(1)
assert(m.edit(x+55,0,28,45))
assert.equal(m.waterDepth(x+55,0),0)
assert(m.startSurge(x,0,3,1))
for(let i=0;i<112;i++){
 m.flowStep(.1)
 assert.equal(m.waterDepth(x+55,0),0,'wave must respect island crest')
}
// Called on dry land, the wave brings its own water, runs out and leaves none.
for(const [x,y] of [[907,-2932],[3600,-140],[2200,0]]){
 m.resetWorld();m.liveFlow(1)
 const before=m.waterDepth(x,y)
 assert(before<.3&&m.startSurge(x,y,3,1),'dry land launches a wave')
 let high=0,reach=0
 for(let i=0;i<350;i++){
  m.flowStep(.1);high=Math.max(high,m.waterDepth(x,y))
  if(i<150&&i%10===0)for(let d=0;d<200;d+=10)for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]])if(m.waterDepth(x+a*d,y+b*d)>.3)reach=Math.max(reach,d)
 }
 assert(high>5&&reach>=90,'a wave that rolls out: '+high+' m, '+reach+' m')
 assert.equal(m.waterDepth(x,y),before);assert.equal(m.waterWork(),0)
}
// A wave that begins in one that is on its way joins it, whether it is fed or
// not, and one far off takes over. With a reach it runs past the usual edge.
{
 const wave=(...a)=>{const r=m.startSurge(...a);return r},level=d=>Math.abs(m.waterMotion?new Float32Array(m.memory.buffer,m.waterMotion(x+d,y,0),4)[2]:0)
 const go=t=>{for(let i=0;i<t*10;i++)m.flowStep(.1)}
 const push=n=>{m.resetWorld();m.liveFlow(1);let sum=0;assert.equal(wave(x,y,3,1),1);m.feedSurge(60);go(5);if(n>1){assert.equal(wave(x-40,y,3,1),2,'it joins');m.feedSurge(60)}for(let i=0;i<20;i++){go(1);sum+=Math.abs(top(120))}return sum}
 assert(push(2)>push(1),'two waves are more than one')
 assert.equal(wave(x+5000,y,3,1),1,'one far off takes over')
 const far=reach=>{m.resetWorld();m.liveFlow(1);assert.equal(wave(x,y,5,1,reach),1);m.feedSurge(60);let high=0,fast=0;for(let i=0;i<50;i++){go(1);high=Math.max(high,Math.abs(top(420)));fast=Math.max(fast,level(200))}return [high,fast]}
 const [none,slow]=far(0),[high,fast]=far(800);assert.equal(none,0);assert(high>.02&&fast>slow,'with reach it gets farther and faster: '+[high,slow,fast])
 go(120);assert.equal(top(420),0,'and comes to rest')
}
console.log('Wet impact, finite-speed surge, volume balance, dry high ground, accelerated playback and rest passed')
