// node source/bench-lake-overflow.mjs. Times in ms for the simulation,
// terrain preparation, visual passes and total WASM work. Above the
// local mesh only the simulation is measured. No GPU or compositor.
import {m} from './earth-fixture.mjs'
const cfg=new Float32Array(m.memory.buffer,m.config(),256)
m.worldStreams(1);m.liveFlow(1);m.chartScale(1);m.batches();m.terrainBands()
let frame=0
const x=-201179,y=320400
for(const h of [25000,4000,300,40,16,1.75])for(const t0 of [6,22,40,105]){
 m.clearFlood();m.resetWorld();m.liveFlow(1)
 m.edit(x,y,5000,44);m.edit(-206078,319087,800,44)
 for(let t=0;t<t0*4;t++)m.flowStep(.25)
 const rows=[]
 for(let i=0;i<74;i++){
  const a=performance.now()
  m.riverView(x,y,Math.max(h*6,2100));m.flowStep(1/60)
  const b=performance.now()
  let z=m.terrainLevel(x,y)
  cfg.set([x,y,h,frame+=1/60,0,h>5?-1:-.18,1.235,1,0,0,0,1,0,0,0,-1,0])
  cfg[131]=1;cfg[20]=0;cfg[21]=z;cfg[22]=h
  if(h<5){cfg.set([0,-1,0,0,0,1,-1,0,0],7);cfg[20]=1}
  if(h<8200)m.prepareFrame(1060,710,4,0)
  const c=performance.now()
  if(h<8200){for(let k=0;k<10;k++)m.visualPass(k);m.finishFrame()}
  const d=performance.now()
  if(i>=10)rows.push([b-a,c-b,d-c,d-a])
 }
 let means=rows[0].map((_,k)=>+(rows.reduce((s,r)=>s+r[k],0)/rows.length).toFixed(3))
 console.log(JSON.stringify({h,t0,depth:+m.waterDepth(x,y).toFixed(2),ms:means,p95:+rows.map(r=>r[3]).sort((a,b)=>a-b)[60].toFixed(2),vertices:m.waveVertices()}))
}
