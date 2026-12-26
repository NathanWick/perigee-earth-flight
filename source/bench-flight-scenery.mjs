// CPU cost of streaming scenery at 600 m/s, 60 Hz. Real world and renderer
// queues, stubbed GL calls. Excludes drawing, driver time and the GPU.
import {m} from './earth-fixture.mjs'
import {readFileSync} from 'node:fs'
m.worldLand(1);m.prepare();m.worldStreams(1);m.seedVillage()
const any=new Proxy(function(){},{get:(t,k)=>k===Symbol.toPrimitive?()=>1:any,apply:()=>any,construct:()=>any})
const gl=new Proxy({},{get:(t,k)=>k==='VIEWPORT'?2:k==='getParameter'?k=>k===2?[0,0,800,450]:64:/^[A-Z_0-9]+$/.test(k)?1:()=>any})
let offset=0
const time={now:()=>performance.now()+offset}
const load=name=>Function('globalThis','performance','document','OffscreenCanvas','shadowMaps',readFileSync((process.argv[2]||'public')+'/'+name+'.js','utf8')+';return globalThis')({},time,any,any,{shader:''})
globalThis.treeline=load('trees').treeline;const forest=treeline.attach(gl,m,()=>any,false)
const rocks=load('rocks').rocks.attach(gl,m,()=>any,forest,false)
for(const [x,y0] of [[3600,-300],[15000,2550000]]){
 const samples=[]
 for(let i=0;i<=900;i++){
  const y=y0+i*10,t=performance.now()
  offset=i*1000/60-t
  forest.tend(x,y,2,!i,305)
  const a=performance.now()
  rocks.tend(x,y,2,!i)
  const b=performance.now()
  if(i)samples.push([a-t,b-a,b-t])
 }
 for(const [j,pass] of ['trees','rocks','combined'].entries()){
  const ms=samples.map(r=>r[j]).sort((a,b)=>a-b)
  console.log(x,y0,pass,'ms', {mean:ms.reduce((a,b)=>a+b)/ms.length,p95:ms[855],p99:ms[891],max:ms.at(-1)})
 }
}
