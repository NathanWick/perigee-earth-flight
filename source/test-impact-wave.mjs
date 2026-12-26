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
 // What fell into a hollow takes a while longer to sink away.
 for(let i=0;i<600;i++){
  m.flowStep(.1);high=Math.max(high,m.waterDepth(x,y))
  if(i<150&&i%10===0)for(let d=0;d<200;d+=10)for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]])if(m.waterDepth(x+a*d,y+b*d)>.3)reach=Math.max(reach,d)
 }
 assert(high>5&&reach>=90,'a wave that rolls out: '+high+' m, '+reach+' m')
 assert.equal(m.waterDepth(x,y),before);assert.equal(m.waterWork(),0)
}
// A wave that begins in one that is on its way joins it, whether it is fed or
// not, and one far off runs beside it. With a reach it runs past the usual edge.
{
 const wave=(...a)=>{const r=m.startSurge(...a);return r},level=d=>Math.abs(m.waterMotion?new Float32Array(m.memory.buffer,m.waterMotion(x+d,y,0),4)[2]:0)
 const go=t=>{for(let i=0;i<t*10;i++)m.flowStep(.1)}
 const push=n=>{m.resetWorld();m.liveFlow(1);let sum=0;assert.equal(wave(x,y,3,1),1);m.feedSurge(60);go(5);if(n>1){assert.equal(wave(x-40,y,3,1),2,'it joins');m.feedSurge(60)}for(let i=0;i<20;i++){go(1);sum+=Math.abs(top(120))}return sum}
 assert(push(2)>push(1),'two waves are more than one')
 const far=reach=>{m.resetWorld();m.liveFlow(1);assert.equal(wave(x,y,5,1,reach),1);m.feedSurge(60);let high=0,fast=0;for(let i=0;i<50;i++){go(1);high=Math.max(high,Math.abs(top(420)));fast=Math.max(fast,level(200))}return [high,fast]}
 const [none,slow]=far(0),[high,fast]=far(800);assert.equal(none,0);assert(high>.02&&fast>slow,'with reach it gets farther and faster: '+[high,slow,fast])
 go(120);assert.equal(top(420),0,'and comes to rest')
}
// Water that is on its way stays, whatever begins or changes elsewhere. A new
// wave out at sea, or a hole dug anywhere, used to end a whole flood at once.
{
 const go=t=>{for(let i=0;i<t*10;i++)m.flowStep(.1)}
 const [a,b]=[3600,-140],spots=[];for(let j=-120;j<=120;j+=12)for(let i=-120;i<=120;i+=12)spots.push([a+i,b+j])
 const flood=()=>{m.resetWorld();m.liveFlow(1);assert.equal(m.startSurge(a,b,5,1),1);assert.equal(m.feedSurge(30),1);go(10)}
 const levels=()=>spots.map(p=>m.waterDepth(...p))
 m.resetWorld();const dry=levels()
 const run=(during,after=()=>{})=>{flood();const was=levels();during();m.flowStep(.1);const now=levels();after();return {was,now}}
 const plain=run(()=>{}),deep=plain.now.filter((d,i)=>d>dry[i]+1).length
 assert(deep>40,'a flood stands there: '+deep)
 const same=(r,why)=>r.now.forEach((d,i)=>assert(Math.abs(d-plain.now[i])<.02,why+' '+spots[i]+' '+plain.now[i]+' '+d))
 same(run(()=>{assert.equal(m.startSurge(x,y,5,1,900,1),1);for(let i=1;i<4;i++)assert.equal(m.startSurge(x-9000*i,y,3,1),1)}),'a wave elsewhere')
 for(const op of [44,45])same(run(()=>assert(m.edit(a+2500,b,14,op))),'an edit elsewhere')
 same(run(()=>m.edit(a+1500,b,Math.round(100*m.terrainLevel(a+1500,b)-150),34)),'a hole with a spade')
 // Undo lays the journal again under the same water.
 same(run(()=>{const n=m.snapshotFlow();m.resetWorld();if(n)m.restoreFlow(n)}),'an undo')
 // A new world starts without it.
 m.resetWorld();m.flowStep(.1);assert.deepEqual(levels(),dry);assert.equal(m.waterWork(),0)
 // Ground raised in the flood takes the place of water. The surface stays where it was.
 flood();const near=[a+20,b],stood=()=>[m.waterDepth(...near),m.terrainLevel(...near)],[deepest,level]=stood()
 assert(m.edit(...near,28,45));m.flowStep(.1);const [left,after]=stood()
 assert(deepest>7&&left<deepest-3&&left>.5,'less water over the new bank: '+[deepest,left]);assert(Math.abs(after-level)<1.3,'level stays: '+[level,after])
 // When it is over it is seen to sink, never faster than half a metre a second.
 flood();let last=levels(),drop=0,top=0
 go(48);last=levels()
 for(let i=0;i<80;i++){go(1);const now=levels();now.forEach((d,k)=>{drop=Math.max(drop,last[k]-d)});top=Math.max(...now.map((d,k)=>d-dry[k]));last=now}
 assert(drop<.6,'it sinks '+drop+' m in a second');assert(top<.01&&!m.waterWork(),'and is gone in the end: '+top)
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
