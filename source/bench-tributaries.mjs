// Replay held tools at 60 simulated Hz. Measure CPU time through WebGL
// geometry preparation. Excludes driver, GPU, browser UI and persistence.
import {m} from './earth-fixture.mjs'
import {performance} from 'node:perf_hooks'
import assert from 'node:assert/strict'
const c=new Float32Array(m.memory.buffer,m.config(),256)
const layers=new Int32Array(m.memory.buffer,m.batches(),12)
const outer=m.terrainBands?new Int32Array(m.memory.buffer,m.terrainBands(),4):null
const mean=a=>a.reduce((s,n)=>s+n,0)/a.length
const f=n=>n.toFixed(2)
let frame=0
m.worldStreams(1)
const X=-131072
for(const [name,x,y,op,dx,dy] of [
 ['Ember',-3585,0,25,1,0],['Salt',-18037,13582,25,0,-1],
 ['Watershed',471060,898682,25,1,0],
 ['Excavator',-3585,0,23,1,0],['Tunnel',X+37,158,34,-1,0],
 ['After tunnel',-3585,0,25,1,0]
]){
 if(name!=='After tunnel')m.resetWorld()
 m.liveFlow(1)
 const below=op===34
 const times=[],edits=[],quiet=[],sum=Array(6).fill(0),counts=Array(6).fill(0)
 const n=below?80:120
 const ground=m.elevation(x,y)
 let done=0
 for(let i=-24;i<n;i++){
  const d=Math.max(i,0)*(below?.25:.5),u=Math.round(x+d*dx),v=Math.round(y+d*dy)
  c.set([x+d*dx,below?y-1:y+d*dy-38,below?1.65:39,++frame/60,0,-1,1.19,1,0,0,0,.707107,.707107,0,.707107,-.707107,0])
  c[20]=c[128]=c[131]=1
  c[21]=below?32:ground
  c.set([1,-.6,0,.8,1,0,-.6,0,.8,0],170)
  const stroke=i>=0&&i%8===0
  const args=[u,v,below?3200:0,op]
  const start=performance.now()
  m.riverView(c[0],c[1],2100)
  if(stroke)done+=m.edit(...args)>0
  const b=performance.now()
  m.flowStep(1/60)
  const e=performance.now()
  if(below)m.digVolume(...args)
  else m.digSurface(...args)
  const p=performance.now()
  m.prepareFrame(1280,720,2,0)
  const r=performance.now()
  for(let j=0;j<10;j++)m.visualPass(j)
  m.finishFrame()
  const w=performance.now()
  for(let j=0;j<12;j+=2)if(layers[j]>=0&&layers[j+1]){
   m.weld(layers[j],layers[j+1],0)
   if(i>=0)counts[j/2]++
  }
  if(outer)for(let j=0;j<4;j+=2)if(outer[j]>=0&&outer[j+1])m.weld(outer[j],outer[j+1],0)
  if(i<0)continue
  const end=performance.now()
  times.push(end-start)
  ;(stroke?edits:quiet).push(end-start)
  ;[b-start,e-b,p-e,r-p,w-r,end-w].forEach((t,j)=>sum[j]+=t)
 }
 assert(done>0)
 times.sort((a,b)=>a-b)
 console.log(name,'ms avg',f(mean(times)),'p95',f(times[Math.floor(.95*n)]),'stroke',f(mean(edits)),'between',f(mean(quiet)),
 'edit/flow/preview/world/dynamic/weld',sum.map(s=>f(s/n)).join('/'),'refresh',counts.join('/'),'tiles',m.flowTiles(),'spans',m.channelCells())
}
