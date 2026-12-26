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
// A tsunami on the open sea has to be seen: the water rises, runs out as a
// ring that is still high after ten seconds, and is gone in the end. A push
// alone (a meteor) and a wave that is fed stay as they were.
{
 const peak=d=>{let high=0;for(let a=0;a<6.28;a+=.52)high=Math.max(high,m.terrainLevel(x+d*Math.cos(a),y+d*Math.sin(a)));return high}
 const wave=(power,heaves)=>{m.resetWorld();m.liveFlow(1);assert.equal(m.startSurge(x,y,power,1,0,heaves),1);let top=0,late=0
  for(let t=0;t<100;t++){m.flowStep(.1);top=Math.max(top,peak(0));if(t===99)for(let d=60;d<240;d+=10)late=Math.max(late,peak(d))}
  for(let t=0;t<250;t++)m.flowStep(.1);assert(Math.abs(peak(0))<.01&&!m.waterWork(),'the sea comes to rest');return [top,late]}
 const small=wave(1,1),big=wave(5,1),push=wave(5,0)
 assert(big[0]>8&&big[1]>1.2&&big[1]>2*push[1],'the ring stands out of the sea: '+[big,push])
 assert(small[0]>2&&small[0]<big[0]*.6&&small[1]<big[1],'and goes by its strength: '+[small,big])
}
console.log('Wet impact, finite-speed surge, volume balance, dry high ground, accelerated playback and rest passed')
