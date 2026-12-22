// Compare a normal build with a second build doubling branchReach() in
// understory.h. Force retained-buffer rebuilds along the same 22 m hops.
// Columns: altitude, samples, median process CPU ms without GPU/weld,
// tree vertex count, triangles whose first vertex is >200 m off-axis.
import {m} from './earth-fixture.mjs'
const c=new Float32Array(m.memory.buffer,m.config(),256)
const batch=new Int32Array(m.memory.buffer,m.batches(),12)
const v=new Float32Array(m.memory.buffer,m.geometry())
m.terrainBands()
const median=a=>a.sort((a,b)=>a-b)[a.length>>1]
for(const h of [1.72,30,100]){
 const count=[],times=[],far=[]
 for(let i=-8;i<16;i++){
  const x=3600,y=-140+(i%8)*22
  c.set([x,y,h,2+i/60,0,-1,1.235,1,0,0,0,.6,.8,0,.8,-.6,0])
  c[128]=1;c[20]=c[131]=1;c[21]=m.elevation(x,y);c[22]=h
  const t=process.cpuUsage()
  m.render(960,540,2,0)
  if(i<0||batch[8]<0)continue
  const {user,system}=process.cpuUsage(t)
  times.push((user+system)/1000);count.push(batch[9])
  let outer=0
  for(let j=batch[8];j<batch[8]+batch[9];j+=3)if(Math.abs(v[4*j])>200)outer++
  far.push(outer)
 }
 console.log(h,times.length,median(times)?.toFixed(2),median(count),median(far))
}
