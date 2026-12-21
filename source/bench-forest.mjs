// Run with node source/bench-forest.mjs. Same path and discovery range,
// only change how far the more complex tree geometry persists.
// Times measure the WebAssembly render-preparation call, excluding the GPU.
import {m} from './earth-fixture.mjs'
const c=new Float32Array(m.memory.buffer,m.config(),256)
const batch=new Int32Array(m.memory.buffer,m.batches(),12)
const median=values=>values.slice().sort((a,b)=>a-b)[Math.floor(values.length/2)]
const trials=[1,2.5].map(detail=>({detail,retained:[],rebuilt:[],vertices:[],frames:[]}))
function walk(trial,record){
 const {detail,retained,rebuilt,vertices,frames}=trial
 m.treeRange(detail)
 c.set([3600,-140,1.72,0,0,-1,1.235,1,0,0,0,0,1,0,1,0,0])
 c[20]=c[128]=c[131]=1;c[22]=1.72
 let last=0
 for(let i=0;i<300;i++){
  c[1]=-140+i/10;c[3]=i/60;c[21]=m.elevation(c[0],c[1])
  const a=performance.now()
  m.render(960,540,2,0)
  const ms=performance.now()-a
  if(batch[8]>=0)last=batch[9]
  if(!record||i<5)continue
  vertices.push(last);frames.push(ms)
  if(batch[8]>=0)rebuilt.push(ms)
  else if(batch[2]<0&&batch[4]<0&&batch[6]<0&&batch[10]<0)retained.push(ms)
 }
}
for(let i=0;i<5;i++)for(const trial of i%2?[...trials].reverse():trials)walk(trial,i>0)
for(const {detail,frames,vertices,rebuilt,retained} of trials)
 console.log({detail,frames:frames.length,medianMs:median(frames),treeVertices:median(vertices),treeRefreshes:rebuilt.length,treeRefreshMs:median(rebuilt),retainedFrames:retained.length,retainedMs:median(retained)})
