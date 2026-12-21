// CPU time to advance the real solver and submit the WASM meshes. No GPU,
// browser compositor, or wall-clock thresholds in the correctness suite.
// Run with node source/bench-god-water.mjs [--immediate] from the project root.
import {readFileSync} from 'node:fs'
import {m} from './earth-fixture.mjs'
const sites=Function(readFileSync('public/sandbox.js','utf8')+';return fieldExperiments')()
const site=process.argv.includes('--valley')?'valley':'breach'
const chain=sites(m).find(e=>e.id===site)
const {x,y}=chain.survey,hardware=process.argv.includes('--immediate')?1:4
const config=new Float32Array(m.memory.buffer,m.config(),256)
m.worldStreams(1);m.liveFlow(1);m.chartScale(1);m.batches();m.terrainBands()
let clock=0
const rows=[]
for(const h of [4100,300,40,25])for(const active of [true,false]){
 m.resetWorld()
 chain.run()
 for(let n=0;n<(active?(site==='valley'?12:22):400);n++)m.flowStep(.25)
 for(const moving of [false,true]){
  const frames=[]
  let water=0,scene=0
  for(let j=0;j<44;j++){
   const east=x+(moving?j*h*.004:0)
   config.set([east,y,h,clock+=1/60,0,-1,1.235,1,0,0,0,1,0,0,0,-1,0])
   config[131]=1;config[20]=0;config[21]=m.terrainLevel(east,y);config[22]=h
   const start=performance.now()
   m.riverView(east,y,Math.max(2100,6*h));m.flowStep(1/60)
   const step=performance.now()
   m.prepareFrame(1060,710,hardware,0)
   const prepared=performance.now()
   for(let k=0;k<10;k++)m.visualPass(k)
   m.finishFrame()
   if(j<4)continue
   frames.push(performance.now()-start)
   water+=step-start;scene+=prepared-step
  }
  frames.sort((a,b)=>a-b)
  const mean=sum=>+(sum/frames.length).toFixed(3)
  rows.push({h,active,moving,water:mean(water),prepare:mean(scene),total:mean(frames.reduce((a,b)=>a+b)),p95:+frames[37].toFixed(2)})
 }
}
console.table(rows)
