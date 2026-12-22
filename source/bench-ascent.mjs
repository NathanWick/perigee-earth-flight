// Three seconds of rapid ascent and descent at 60 simulated updates per second.
// WASM generation and vertex welding on the calling thread only. Pair this replay with bench-continuity.py for pixels.
import assert from 'node:assert/strict'
import {m} from './earth-fixture.mjs'
const c=new Float32Array(m.memory.buffer,m.config(),256)
const batches=new Int32Array(m.memory.buffer,m.batches(),12)
const rings=new Int32Array(m.memory.buffer,m.terrainBands(),4)
const mean=a=>a.reduce((s,x)=>s+x,0)/a.length
const round=x=>Math.round(x*100)/100
m.solarSeason(-.15,-.02)
c[20]=c[131]=c[144]=1
c.set([1,-.6,0,.8,1,1,-.6,0,.8,0],170)
let clock=0
// Use a separate Node process for each preset to retain equal cache histories.
const [label,range,detail,tree]=process.argv.includes('--extended')?
 ['extended',2.6,1.8,3.5]:['default',2,1,2.5]
m.renderRange(range);m.detailRange(detail);m.treeRange(tree)
const times=[],rebuild=[],reuse=[],resident=[],uploads=[]
let trees=0
for(let i=-24;i<180;i++){
 // Circle the same 80 m radius as the camera turns once and pitches three times.
 const t=Math.max(0,i)/179
 const h=2+7900*Math.pow(Math.sin(Math.PI*t),4)
 const yaw=2*Math.PI*t, u=Math.cos(yaw),v=Math.sin(yaw)
 const pitch=.65+.62*Math.sin(Math.PI*t*6),a=Math.sin(pitch),b=Math.cos(pitch)
 const x=3600+80*Math.sin(yaw),y=-140+80*(1-u)
 c.set([x,y,h,++clock/60,0,-1,1.17,u,-v,0,v*a,u*a,b,v*b,u*b,-a,0])
 c[21]=m.terrainLevel(x,y);c[22]=h
 // Exclude scheduling waits on shared machines. This does not predict browser FPS.
 const start=process.threadCpuUsage()
 m.render(960,540,4,0)
 let sent=0
 for(const layer of [batches,rings])for(let k=0;k<layer.length;k+=2){
  if(layer[k]<0||!layer[k+1])continue
  sent+=layer[k+1]
  m.weld(layer[k],layer[k+1],0)
 }
 const cpu=process.threadCpuUsage(start)
 const elapsed=(cpu.user+cpu.system)/1000
 if(batches[8]>=0)trees=batches[9]
 if(i<0)continue
 times.push(elapsed);uploads.push(sent);resident.push(trees)
 if(trees)(batches[8]>=0?rebuild:reuse).push(elapsed)
 assert(m.triangles()*48<=m.geometryBytes())
}
times.sort((a,b)=>a-b)
console.log({label,clock:'thread CPU',frames:times.length,meanMs:round(mean(times)),p95Ms:round(times[170]),worstMs:round(times.at(-1)),
 slowestOnePercentMs:round(mean(times.slice(-2))),overBudget:times.filter(t=>t>1000/60).length,
 treeRefreshes:rebuild.length,refreshFrameMs:round(mean(rebuild)),reuseFrameMs:round(mean(reuse)),
 maxTreeVertices:Math.max(...resident),meanRebuiltVertices:Math.round(mean(uploads)),wasmMiB:round(m.memory.buffer.byteLength/1048576)})
