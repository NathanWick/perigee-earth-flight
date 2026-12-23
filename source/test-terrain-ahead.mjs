// The far terrain rings are drawn ahead of time, a few rows per frame.
// A prepared set must match what the frame would have drawn itself.
import assert from 'node:assert/strict'
const load=async tag=>(await import('./earth-fixture.mjs?'+tag)).m
const plain=await load('plain'),ahead=await load('ahead')
function setup(m){
 const c=new Float32Array(m.memory.buffer,m.config(),256)
 const near=new Int32Array(m.memory.buffer,m.batches(),12),far=new Int32Array(m.memory.buffer,m.terrainBands(),4)
 m.seedPark();m.enableWalkTrees();m.renderRange(2);m.detailRange(1)
 const frame=(x,y,h,t)=>{
  c.set([x,y,h,t,0,-1,1.235,1,0,0,0,.2,.9798,0,.9798,-.2,0])
  c[20]=c[128]=c[131]=c[144]=1;c[21]=0;c[22]=h
  c.set([1,-.6,0,.8,1,1,-.6,0,.8,0],170)
  m.prepareFrame(1280,720,4,0)
 }
 // Corners of the far rings by chart position, with height and colour.
 const rings=(x,y,h)=>{
  if(far[2]<0||!far[3])return null
  const at=m.geometry()+16*far[2],n=far[3],nodes=new Map()
  const p=new Float32Array(m.memory.buffer,at,4*n),c=new Uint32Array(m.memory.buffer,at,4*n)
  for(let k=0;k<4*n;k+=4){
   const e=x+p[k],v=y+.2*p[k+1]+.9798*p[k+2],z=h+.9798*p[k+1]-.2*p[k+2]
   nodes.set(Math.round(e/4)+','+Math.round(v/4),[z,c[k+3]])
  }
  return {n,nodes}
 }
 return {m,near,far,frame,rings}
}
let clock=0
const a=setup(plain),b=setup(ahead)
for(const [x,y0,h,v,climb] of [[3600,-300,320,66,0],[-900,700,120,40,0],[3600,-140,700,20,40]]){
 let refreshes=0
 for(let i=0;i<150;i++){
  const y=y0+i*v/60,z=h+i*climb/60
  clock+=1/60;b.frame(x,y,z,clock)
  const q=b.rings(x,y,z)
  let work=0;while(b.m.warmBands(0,v,climb))assert(++work<3000,'preparation ends')
  if(q&&i){
   // The other engine only sees this one view, so it draws every ring itself.
   a.frame(x,y,z,clock);const p=a.rings(x,y,z)
   if(!p)continue
   refreshes++
   assert(Math.abs(p.n-q.n)<.02*p.n,`${p.n} / ${q.n} corners`)
   let shared=0,high=0,off=0,tone=0,most=0
   for(const [k,[z,c]] of q.nodes){
    const w=p.nodes.get(k);if(!w)continue
    shared++
    // A pixel spans about a milliradian. Morphing follows the eye, and
    // the prepared one is up to a frame's travel away.
    const [e,n]=k.split(',').map(v=>4*v),angle=Math.abs(w[0]-z)/Math.hypot(e-x,n-y)
    most=Math.max(most,angle)
    if(angle>.0005)high++
    let d=0;for(let s=0;s<24;s+=8)d=Math.max(d,Math.abs((w[1]>>s&255)-(c>>s&255)))
    if(d>6)tone++
   }
   if(process.argv.includes('-v'))console.log(h,i,p.n,q.n,p.nodes.size,shared,high,tone,most)
   assert(shared>.98*p.nodes.size,'the same corners')
   assert(high<.005*shared&&tone<.005*shared,`${high} heights and ${tone} colours of ${shared}`)
  }
 }
 assert(refreshes>=2,'the far rings were refreshed')
}
console.log('ok')
