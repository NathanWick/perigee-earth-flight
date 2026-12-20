// Replay the same simulated clock and camera path on both builds. Includes
// terrain and wave meshes and WebGL vertex welding, excludes the GPU and DOM.
import assert from 'node:assert/strict'
import {performance} from 'node:perf_hooks'
import {m} from './earth-fixture.mjs'

const camera=new Float32Array(m.memory.buffer,m.config(),256)
const layers=new Int32Array(m.memory.buffer,m.batches(),12)
const outer=m.terrainBands?new Int32Array(m.memory.buffer,m.terrainBands(),4):null
const avg=v=>v.reduce((a,b)=>a+b)/v.length
const fmt=v=>v.toFixed(2)
let frame=0
m.worldStreams(1)
for(const [place,x,y,dx,dy,width] of [
 ['Ember Canyon',-3600,0,1,0,24],
 ['Salt River',-18037,13617,0,1,60]
]){
 m.resetWorld()
 m.liveFlow(1)
 const stroke=(offset,tool)=>m.edit(x+dx*offset,y+dy*offset,0,tool)
 function replay(stage,n,{move=false,raise=false}={}){
  const times=[],hydraulics=[],edits=[],waves=[]
  for(let i=-6;i<n;i++){
   const east=x+2+(move ? .4*(i+6):0)
   camera.set([east,y-38,38,++frame/60,0,-1,1.19,1,0,0,0,.707107,.707107,0,.707107,-.707107,0])
   camera[20]=camera[128]=camera[131]=1
   camera[21]=m.elevation(x,y-10)
   const edit=raise&&i>=0&&i%7===0
   const start=performance.now()
   m.riverView(east,y-38,2100)
   if(edit)stroke(i/7*2-8,22)
   m.flowStep(1/60)
   const simulated=performance.now()
   m.render(1280,720,2,0)
   for(let j=0;j<12;j+=2)if(layers[j]>=0&&layers[j+1])m.weld(layers[j],layers[j+1],0)
   if(outer)for(let j=0;j<4;j+=2)if(outer[j]>=0&&outer[j+1])m.weld(outer[j],outer[j+1],0)
   if(i<0)continue
   const elapsed=performance.now()-start
   times.push(elapsed)
   if(edit)edits.push(elapsed)
   hydraulics.push(simulated-start)
   waves.push(m.waveVertices())
  }
  times.sort((a,b)=>a-b)
  assert(avg(waves)>0)
  console.log(place,stage,'mean',fmt(avg(times)),'p95',fmt(times[Math.floor(.95*n)]),
   'hydraulics',fmt(avg(hydraulics)),'stroke frames',edits.length?fmt(avg(edits)):'–',
   'ms · wave vertices',Math.round(avg(waves)),'tiles',m.flowTiles(),'shelves',m.lakeSize())
 }
 replay('open',48)
 for(let i=-width;i<=width;i+=8)for(let k=0;k<16;k++)stroke(i,22)
 m.flowStep(.02)
 assert.equal(m.riverStatus(x,y),3)
 replay('fill',96)
 replay('fly',72,{move:true})
 replay('build',56,{raise:true})
 for(let k=0;k<200;k++)m.flowStep(.25)
 replay('pool',96)
 for(let k=0;k<26;k++)stroke(0,25)
 replay('breach',96)
 assert.equal(m.riverStatus(x,y),1)
}
