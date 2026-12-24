import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {m} from './earth-fixture.mjs'

m.seedPark?.()
// Summer. Without this the resident valley wears its holiday snow.
new Float32Array(m.memory.buffer,m.config(),256)[131]=1
const side=32,w=side*side*4
const block=(x,y,step)=>{
 const s=side*step
 m.detailRows(Math.floor(x/s),Math.floor(y/s),step,0,side)
 return new Uint8Array(m.memory.buffer,m.detailCells(),w).slice()
}
const mean=a=>{
 const c=[0,0,0];let n=0
 for(let i=0;i<w;i+=4)if(a[i+3]){n++;for(let k=0;k<3;k++)c[k]+=a[i+k]}
 return c.map(v=>v/n)
}
const gap=(a,b)=>Math.max(...a.map((v,i)=>Math.abs(v-b[i])))
// Each wider layer keeps the colour of the layer beneath it. The old view
// went from (130,160,80) grass and trees to a flat dark green.
for(const [name,x,y] of [['zoo',280,0],['woods',900,900],['city',0,-560]]){
 const tones=[4,8,16].map(step=>{
  const c=[0,0,0],n=Math.max(1,16/step),s=512
  const x0=Math.floor(x/s)*s,y0=Math.floor(y/s)*s
  for(let j=0;j<n;j++)for(let i=0;i<n;i++)mean(block(x0+(i+.5)*side*step,y0+(j+.5)*side*step,step)).forEach((v,k)=>c[k]+=v/n/n)
  return c
 })
 console.log(name,tones.map(c=>c.map(Math.round).join()).join(' | '))
 assert(gap(tones[0],tones[1])<9&&gap(tones[1],tones[2])<12,name)
}
// Rows assembled across several frames equal one uninterrupted block.
const whole=block(280,0,4)
for(let r=0;r<side;r+=8)m.detailRows(2,0,4,r,r+8)
assert.deepEqual(new Uint8Array(m.memory.buffer,m.detailCells(),w).slice(),whole)

assert.equal(m.fullDetail(100),500)
assert.equal(m.fullDetail(9000),4500)
assert.equal(m.fullDetail(2000),2000)

const code=readFileSync('public/ground-detail.js','utf8')
const detail=Function(code+';return groundDetail')()
assert.deepEqual(detail.choose(1),[0,2])
assert.deepEqual(detail.choose(30),[3,4])
let uploads=0,uniforms={},rev=5,flow=0,shape=()=>0,clears=0
const gl=new Proxy({
 texSubImage3D(...a){if(a[10].some(v=>v))uploads++;else clears++},
 uniform2f(l,a,b){uniforms[l]=[a,b]},createTexture(){return {}}
},{get:(o,k)=>o[k]??(()=>{})})
const pages={memory:m.memory,detailCells:m.detailCells,detailRows(){},detailWater:()=>flow,detailShape:(...a)=>shape(...a),detailEpoch:()=>1,worldRevision:()=>rev}
const frame=detail.attach(gl,pages,n=>n,11,false)
const pose={h:1200,fov:.9,body:0,basis:[[1,0,0],[0,1,0],[0,0,-1]],godSurvey:true,mirror:true,tune:true,sun:[0,0,1]}
const run=(p=pose,x=0)=>frame(p,x,0,1,1280,720,1)
const settle=(p,x)=>{let n=0;while(run(p,x)||detail.pending)assert(++n<4000);return n}
settle()
const first=uploads
assert(first>50)
assert.equal(uniforms.detailMix[0],1)
// A still view does no work, so the retained picture stays put.
for(let i=0;i<200;i++)assert.equal(run(),false)
assert.equal(uploads,first)
// One brush repaints only the blocks under it.
rev=6;detail.touched(5,10,10,3);settle()
assert(uploads>first&&uploads-first<=12,'local edit '+(uploads-first))
// Undo and imports arrive without a brush and refresh everything in view.
let before=uploads
rev=9;run();settle();assert(uploads-before>=first-8)
// Simulated water crosses blocks without a world edit.
before=uploads;flow=7
for(let i=0;i<4000;i++)run()
settle();assert(uploads>before)
// Travel reuses resident blocks, and the ground view hands back control.
before=uploads;settle(pose,200);assert(uploads-before<first/2)
assert.equal(run({...pose,h:40}),true);assert.equal(uniforms.detailMix[0],0)
assert.equal(run({...pose,h:40}),false)
assert.equal(run({...pose,body:3}),false)
assert.equal(run({...pose,godSurvey:false}),false)
// Close a river under the camera. From this height the picture of the old
// river may not outlast a moment, however long the new one takes to paint.
{
 const x=2472976-180,y=599801+25,s=32
 m.resetWorld();m.liveFlow(1)
 const i=Math.floor(x/s),j=Math.floor(y/s),seen=()=>m.detailShape(i,j,1),before=seen(),old=block(x,y,1)
 assert(mean(old)[2]>mean(old)[0]+40,'the river is painted blue')
 for(let k=-3;k<=3;k++)m.edit(Math.round(x+k*70),Math.round(y-k*70),-100,45)
 assert.notEqual(seen(),before,'a dam changes what the block was painted from')
 const now=block(x,y,1)
 for(let k=0;k<w;k+=4)assert(!now[k+3]||now[k+2]<now[k]+30,'water on the dam')
 m.resetWorld()
}
const wait=ms=>{const t=performance.now();while(performance.now()-t<ms);}
const slow={...pages,memory:{buffer:new Uint8Array(1<<16).fill(9).buffer},detailCells:()=>0,detailRows(){wait(3)}}
{
 const late=Function(code+';return groundDetail')(),draw=late.attach(gl,slow,n=>n,11,false)
 const near={...pose,h:300}
 const pass=()=>draw(near,0,0,1,1280,720,1)
 for(let i=0;i<30;i++)pass()
 // A stroke that covers more than one frame can paint.
 rev=20;late.touched(9,0,0,150);clears=0;pass();assert.equal(clears,0,'no flash on a small delay')
 wait(130);pass();assert(clears>0,'an old picture outlasted its ground')
 // An undo has no brush. Only blocks whose ground changed are cleared.
 clears=0;rev=21;pass();wait(130);pass();const drift=clears
 shape=(a,b)=>a===0&&b===0?7:0
 rev=22;pass();wait(130);pass();pass()
 assert.equal(drift,0,'an unchanged block was cleared')
}
console.log('Overhead colours, local edits, water, travel and still views passed',first)
