// Cost of the live wildlife pass with the rifle away, drawn and through the
// sight. Turns slowly, so new territories keep entering the view.
import {m} from './earth-fixture.mjs'
const c=new Float32Array(m.memory.buffer,m.config(),256)
m.terrainBands();m.renderRange(2);m.treeRange(2.5);m.enableWalkTrees()
c[20]=c[128]=c[131]=1
c.set([1,-.6,-.42,.67,1,.45,-.6,-.42,.67],170)
const rows=[]
for(const [x,y] of [[0,0],[0,-3600],[9000,14000]]){
 c[21]=m.walkHeight(x,y)
 for(const [name,zoom,range] of [['away',1,0],['drawn',1,700],['6x near',6,0],['6x',6,1500],['16x',16,1500]]){
  m.huntRange?.(range)
  const times=[],counts=[],live=[];let far=0
  for(let j=0;j<100;j++){
   const yaw=j*.05,cy=Math.cos(yaw),sy=Math.sin(yaw)
   c.set([x,y,1.72,45+j*.03,0,-1,1.235/zoom,cy,-sy,0,0,0,1,sy,cy,0])
   c[254]=+(zoom>1)
   const first=m.prepareFrame(1920,1080,2,0),t=performance.now(),last=m.visualPass(1)
   if(j>=36){
    times.push(performance.now()-t);counts.push(last-first);live.push(m.trailCount())
    const v=new Float32Array(m.memory.buffer,m.trailTargets(),m.trailCount()*5)
    for(let i=0;i<v.length;i+=5)far=Math.max(far,Math.hypot(v[i+2]-x,v[i+3]-y))
   }
  }
  const at=(a,f)=>a.sort((p,q)=>p-q)[Math.floor(f*(a.length-1))]
  rows.push({x,y,name,ms:+at(times,.5).toFixed(2),p95:+at(times,.95).toFixed(2),worst:+at(times,1).toFixed(2),vertices:at(counts,.5),most:at(counts,1),targets:at(live,.5),farthest:Math.round(far),reach:Math.round(m.huntReach())})
 }
}
console.table(rows)
