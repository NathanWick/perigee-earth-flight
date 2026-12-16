import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const weights=read('public/deer-walk.f32'),meta=JSON.parse(read('public/deer-walk.json'))
assert.equal(meta.sha256,createHash('sha256').update(weights).digest('hex'))
assert.equal(weights.length,204)
for(const file of process.argv.slice(2)){
 const m=new WebAssembly.Instance(new WebAssembly.Module(read(file))).exports
 const p=new Float32Array(m.memory.buffer,m.config(),3)
 m.prepare()
 const variants=m.gaitEnable?['fallback','trained']:['original']
 for(const mode of variants){
  if(mode==='trained'){
   new Uint8Array(m.memory.buffer,m.gaitPtr(),204).set(weights)
   assert(m.gaitEnable(1))
   let err=0,peak=0,slip=0,n=0
   for(let j=0;j<128;j++){
    let t=j/128
    m.testPose(t)
    const [x,y,k]=p
    assert(Number.isFinite(k+x+y)&&Math.abs(k)<.5)
    let u=Math.min(1,Math.max(0,(t-.61)/.39))
    const ref=.87*(.305-t+u*u*(3-2*u)),lift=.102*Math.sin(u*Math.PI)**2
    peak=Math.max(peak,y);err+=(x-ref)**2+(y-lift)**2
    if(t>.05&&t<.56){m.testPose(t+1/128);slip+=Math.abs(.87+(p[0]-x)*128);n++}
   }
   console.log({peakLift:peak,canonicalRMSE:Math.sqrt(err/256),stanceDrift:slip/n})
   assert(peak>.09&&peak<.13&&slip/n<.06&&Math.sqrt(err/256)<.01)
  }
  const times=[],tris=[]
  for(let j=0;j<220;j++){
   const t=performance.now(),v=m.rigFrame(j/60,48)
   if(j>=40){times.push(performance.now()-t);tris.push(v)}
  }
  if(mode==='trained')assert(m.gaitCount()>=48*220)
  console.log(mode,'median ms',times.sort((a,b)=>a-b)[90].toFixed(3),'triangles',Math.round(tris.reduce((a,b)=>a+b,0)/tris.length))
 }
}
