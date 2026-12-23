// Measure the real dynamic wildlife pass separately from terrain rebuilds,
// companions, GPU upload, drawing and UI. Report the median after warmup.
import {m} from './earth-fixture.mjs'
const c=new Float32Array(m.memory.buffer,m.config(),256)
m.terrainBands()
m.renderRange(2)
m.treeRange(2.5)
m.enableWalkTrees()
c[20]=c[131]=1
c.set([1,-.6,-.42,.67,1,.45,-.6,-.42,.67],170)
const rows=[]
for(const [x,y] of [[0,0],[0,-3600]]){
 c[21]=m.walkHeight(x,y)
 for(const [height,survey] of [[1.72,false],[115,false],[265,false],[115,true],[205,true],[210,true],[335,true],[500,true],[680,true]]){
  const pitch=height<2?.18:1.4,f=Math.cos(pitch),s=Math.sin(pitch)
  c[128]=+!survey
  m.distanceHaze(survey?2:1,0)
  c.set([x,y,height,45,0,-1,1.235,1,0,0,0,s,f,0,f,-s,0])
  c[22]=height
  const times=[],counts=[]
  for(let j=0;j<38;j++){
   c[3]+=.03
   const first=m.prepareFrame(960,540,survey||height>=210?4:2,0)
   const t=performance.now()
   const last=m.visualPass(1)
   const elapsed=performance.now()-t
   if(j>=6){times.push(elapsed);counts.push(last-first)}
  }
  const median=a=>a.sort((x,y)=>x-y)[16]
  rows.push({y,height,survey,vertices:median(counts),ms:+median(times).toFixed(3)})
 }
}
console.table(rows)
