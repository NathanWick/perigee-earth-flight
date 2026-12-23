// Exercise personal flight with the normal menu distances. Measure tree
// submissions and WASM preparation, excluding browser and GPU execution.
import {m} from './earth-fixture.mjs'

const c=new Float32Array(m.memory.buffer,m.config(),256)
const batch=new Int32Array(m.memory.buffer,m.batches(),12)
m.terrainBands()
m.enableWalkTrees()
m.renderRange(2)
m.treeRange(2.5)
m.solarSeason(-.409,-.36)
const groups=m.walkGroups?.()??64
const lengths=new Int32Array(m.memory.buffer,m.walkLengths(),groups)
const counts=new Int32Array(m.memory.buffer,m.walkCounts(),groups)
const x=15000,y=2550000
c[20]=c[128]=c[131]=1
c[21]=m.walkHeight(x,y)
c.set([1,-.6,-.42,.67,1,.45,-.6,-.42,.67],170)
let retained=0
function frame(h,pitch,yaw){
 const f=Math.cos(pitch),s=Math.sin(pitch),a=Math.cos(yaw),b=Math.sin(yaw)
 c.set([x,y,h,c[3]+1/60,0,-1,1.235,a,-b,0,b*s,a*s,f,b*f,a*f,-s,0])
 c[22]=h
 const start=performance.now()
 m.render(880,495,h>=210?4:2,0)
 const sites=m.walkVisible()
 const ms=performance.now()-start
 if(batch[8]>=0)retained=batch[9]
 return {ms,sites,retained,vertices:retained+counts.reduce((n,k,i)=>n+k*lengths[i],0),
         detailed:counts.subarray(0,64).reduce((a,b)=>a+b,0),upload:batch[8]>=0}
}
// Climb, dip back through eye height 12 m, then pitch down above the forest.
const rows=[]
for(const eye of [9.72,10.72,11.99,12.01,12.72,10.72,36.72,82,125,155,185,209,210,375,500,650,825]){
 const pitch=eye<50?.28:1.25
 const sample=frame(eye,pitch,0)
 const times=[]
 for(let i=1;i<=30;i++){
  const f=frame(eye,pitch,.25*Math.sin(i*Math.PI/15))
  if(i>6&&!f.upload)times.push(f.ms)
 }
 times.sort((a,b)=>a-b)
 rows.push({eye,...sample,ms:sample.ms.toFixed(2),medianMs:times[times.length>>1]?.toFixed(2)})
}
console.table(rows)
