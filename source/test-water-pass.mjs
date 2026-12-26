// Moving water is surveyed in slices between frames, and each kind can be
// paused. Neither may change where the water ends up or what is finally drawn.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {m} from './earth-fixture.mjs'
const c=new Float32Array(m.memory.buffer,m.config(),256)
const outer=new Int32Array(m.memory.buffer,m.terrainBands(),4),land=new Int32Array(m.memory.buffer,m.batches(),12)
let clock=0
m.worldStreams(1)
function frame([x,y,h],z,slices=true,flow=true,dt=1/60){
 c.set([x,y,h,clock+=dt,0,-1,1.19,1,0,0,0,.5,.866,0,.866,-.5,0])
 c[20]=c[128]=c[131]=1;c[21]=z;c[22]=h
 c.set([1,-.6,0,.8,1,1,-.6,0,.8,0],170)
 m.riverView(x,y,2100)
 if(flow)m.flowStep(dt)
 m.prepareFrame(1280,720,2,0);for(let j=0;j<10;j++)m.visualPass(j);m.finishFrame()
 // Keep the most recent geometry of every retained range.
 for(const [k,list] of [land,outer].entries())for(let j=0;j<list.length;j+=2){
  if(list[j]<0||!list[j+1]||k===0&&j)continue
  meshes[k+':'+j]=new Uint32Array(m.memory.buffer,m.geometry()+list[j]*16,list[j+1]*4).slice()
 }
 if(slices)for(let k=0;(slices===true||k<slices)&&m.waterSlice(64);k++)surveys++;
 return [outer[0]>=0,outer[2]>=0]
}
const meshes={}
let surveys=0
const start=()=>{m.waterPause(0);m.clearFlood();m.resetWorld();m.liveFlow(1)}
const dam=(x,y,n)=>{for(let i=-24;i<=24;i+=8)for(let k=0;k<n;k++)m.edit(x+i,y,0,22)}
const ditch=Function(readFileSync('public/sandbox.js','utf8')+';return fieldExperiments')()(m,()=>true).find(s=>s.id==='branch')
const events={
 pour:{at:[-130,40,8],run(){m.pourWater(-130,67,3000)}},
 dam:{at:[-3598,-38,38],run(){dam(-3600,0,16)}},
 // An explosion takes the river away and it runs back.
 boil:{at:[-3598,-38,38],run(){assert(m.boilWater(-3600,0,500,900,20)>0)}},
 // Only metre tiles move here, so the survey may skip the rest of the view.
 ditch:{at:[-3576,-21,16],local:true,setup(){ditch.setup?.()},run(){ditch.run()}},
}
for(const [name,q] of Object.entries(events)){
 start();q.setup?.()
 const z=m.elevation(q.at[0],q.at[1])
 for(let i=0;i<8;i++)frame(q.at,z)
 q.run();frame(q.at,z)
 let mid=0,far=0,n=240
 surveys=0
 for(let i=0;i<n;i++){const [a,b]=frame(q.at,z);mid+=a;far+=b}
 assert(m.waterSignals()&15,name+' is still running')
 if(q.local)assert(surveys<n*2,name+' surveys only its own tiles, not '+surveys+' slices')
 assert(far<=n/20&&mid<=n/8,name+' rebuilt the horizon '+far+' and the middle '+mid+' times in '+n+' frames')
 // Let it settle, then compare with a survey that never used the slices.
 for(let i=0;i<4*900&&m.waterSignals()&15;i++)m.flowStep(.25)
 for(let i=0;i<60;i++)frame(q.at,z,true,false,.1)
 const sliced={...meshes}
 clock=Math.round(clock)
 frame(q.at,z,false,false,0);frame(q.at,z,false,false,0)
 for(const k in sliced){
  const a=sliced[k],b=meshes[k]
  assert.equal(a.length,b.length,name+' '+k+' has the same triangles')
  // Colour can follow the clock. Position cannot.
  let moved=0;for(let i=0;i<a.length;i++)if(i%4<3&&a[i]!==b[i])moved++
  assert.equal(moved,0,name+' '+k+' settles on the exact surface, not '+moved+' stale coordinates')
 }
}
// A slow computer surveys the far rings long after the near ones. The seam
// between them is a slope then, never a row of spikes.
{
 start()
 const at=[-1100000,0],eye=[at[0],at[1]-150,60],z=m.terrainLevel(eye[0],eye[1])
 for(let i=0;i<20;i++)frame(eye,z)
 assert.equal(m.startSurge(...at,5,1,700),1);assert.equal(m.feedSurge(60),1)
 // Triangles that lean more than 25 degrees, in the view's own axes.
 const spikes=a=>{
  let steep=0
  for(let t=0;t+11<a.length;t+=12){
   const [u,v]=[4,8].map(q=>[0,1,2].map(d=>a[t+q+d]-a[t+d])),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n)
   if(l&&Math.max(Math.abs(n[1]*.866-n[2]*.5),Math.abs(n[1]*.866+n[2]*.5))/l<.9)steep++
  }
  return steep
 }
 // A start below nothing means that the last drawing of it stays.
 let near
 for(let i=0;i<300;i++){
  frame(eye,z,false,true,1/20)
  if(land[2]>=0)near=new Float32Array(m.memory.buffer,m.geometry()+land[2]*16,land[3]*4).slice()
  for(let k=0;k<4;k++)m.waterSlice(64)
 }
 assert(near.length>40000&&spikes(near)<20,'the flood stands in '+spikes(near)+' spikes')
}
// Few frames a second and little time in each: the ground near the eye is due
// again before it is done. A flood far off still has to show, and to go again.
{
 start()
 const at=[3600,-140],eye=[at[0],at[1]-420,60],z=m.terrainLevel(eye[0],eye[1])
 const wet=()=>{
  let n=0
  for(const k in meshes){
   const v=meshes[k],f=new Float32Array(v.buffer)
   for(let i=0;i<v.length;i+=4){
    const x=f[i],y=eye[1]+.5*f[i+1]+.866*f[i+2]-at[1],code=v[i+3]>>>24
    if(Math.abs(x)<90&&Math.abs(y)<90&&code>=2&&code<=60)n++
   }
  }
  return n
 }
 for(const k in meshes)delete meshes[k]
 for(let i=0;i<20;i++)frame(eye,z,true,true,.2)
 const dry=wet()
 assert.equal(m.startSurge(...at,5,1,600),1);assert.equal(m.feedSurge(60),1)
 let seen=0
 for(let i=0;i<150&&!seen;i++){frame(eye,z,60,true,.2);if(wet()>dry+60)seen=i/5}
 assert(seen&&seen<20,'a far flood shows on a slow computer, dry '+dry+', now '+wet())
 for(let i=0;i<900;i++)frame(eye,z,60,true,.2)
 assert.equal(wet(),dry,'and its end shows too')
 console.log('A far flood shows after '+seen+' s at five frames a second')
}
// Pausing freezes the saved wave. Resuming finishes with the same water.
const saved=()=>{const out=[];for(let k=0;k<8;k++){const n=m.saveWater(k);if(!n&&!k)return null;out.push(new Uint32Array(m.memory.buffer,m.waterPort(),n*8).slice())}return out}
const surface=(x,y,r)=>{const out=[];for(let i=-r;i<=r;i+=4)for(let j=-r;j<=r;j+=4)out.push(m.terrainLevel(x+i,y+j));return out}
const pauses={
 channels:{bit:1,at:[-3600,0],run(){dam(-3600,0,16)}},
 rivers:{bit:8,at:[-3600,0],run(){dam(-3600,0,16)}},
 floods:{bit:16,at:[-130,67],run(){m.pourWater(-130,67,300)}},
 steam:{bit:4,at:[-3600,0],run(){m.boilWater(-3600,0,500,900,20)}},
 waves:{bit:4,at:[-1100000,0],run(){m.startSurge(-1100000,0,3,1)}},
}
for(const [name,{bit,at,run}] of Object.entries(pauses)){
 const play=pause=>{
  start();run();m.waterWork()
  for(let i=0;i<8;i++)m.flowStep(.25)
  if(pause){
   m.waterPause(63)
   const before=saved(),volume=m.surgeVolume();
   for(let i=0;i<40;i++){m.flowStep(.25);m.flowLocal(.25);m.flowCalendar(.25)}
   assert.deepEqual(saved(),before,name+' keeps every level and clock while paused')
   assert.equal(m.surgeVolume(),volume)
   assert.equal(m.flowLocal(.25),0,name+' leaves no work queued')
   m.waterPause(0)
  }
  for(let i=0;i<40;i++)m.flowStep(.25)
  return [saved(),surface(...at,40)]
 }
 assert.deepEqual(play(true),play(false),name+' resumes where it stopped')
 // One kind can stop while the others go on.
 start();run();m.waterWork();for(let i=0;i<4;i++)m.flowStep(.25)
 m.waterPause(bit);for(let i=0;i<20;i++)m.flowStep(.25)
 assert(m.waterSignals()&(bit===16?8:bit===8?2:1),name+' stays unfinished')
}
m.waterPause(0)
console.log('Sliced water surveys settle exactly, and paused events resume unchanged')
