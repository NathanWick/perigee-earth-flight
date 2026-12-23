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
let uploads=0,uniforms={},rev=5,flow=0
const gl=new Proxy({
 texSubImage3D(){uploads++},
 uniform2f(l,a,b){uniforms[l]=[a,b]},createTexture(){return {}}
},{get:(o,k)=>o[k]??(()=>{})})
const pages={memory:m.memory,detailCells:m.detailCells,detailRows(){},detailWater:()=>flow,detailEpoch:()=>1,worldRevision:()=>rev}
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
console.log('Overhead colours, local edits, water, travel and still views passed',first)
