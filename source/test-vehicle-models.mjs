// Draw every parked vehicle through the real engine and measure what reaches
// the screen. The bodies must stay inside the solid shapes in buggy.js, rest
// on the ground, and shed fittings with distance.
import assert from 'node:assert/strict'
import {m} from './earth-fixture.mjs'
const width=960,height=540,X=20,Y=-3600,Z=m.elevation(X,Y)
const config=new Float32Array(m.memory.buffer,m.config(),256)
const fleet=new Float32Array(m.memory.buffer,m.parkedRigs(),1+27*12)
new Float32Array(m.memory.buffer,m.playerPose(),41).fill(0)
function frame(d){
 // Eye ahead and to the right of the vehicle, looking back at it.
 const out=[d*.62,d*.72,d*.3],n=Math.hypot(...out),f=out.map(v=>-v/n),k=Math.hypot(f[0],f[1])
 const r=[f[1]/k,-f[0]/k,0],u=[r[1]*f[2]-r[2]*f[1],r[2]*f[0]-r[0]*f[2],r[0]*f[1]-r[1]*f[0]]
 const eye=[X+out[0],Y+out[1],Z+1+out[2]]
 config.fill(0)
 config.set([eye[0],eye[1],out[2]+1,3,0,0,1.235,...r,...u,...f,0])
 config[20]=config[128]=1;config[21]=Z
 config.set([1,-.52,-.68,.53,1,.3,-.52,-.68,.53,0],170)
 m.render(width,height,1,0)
 const count=m.triangles()*3,v=new Float32Array(m.memory.buffer,m.geometry(),count*4).slice()
 const world=[]
 for(let i=0;i<v.length;i+=4)world.push(v.subarray(i,i+3))
 return {world,point:p=>[0,1,2].map(a=>eye[a]+r[a]*p[0]+u[a]*p[1]+f[a]*p[2])}
}
function model(kind,distance){
 fleet.fill(0)
 const key=p=>p.join()
 frame(distance);const empty=new Set(frame(distance).world.map(key))
 const row=fleet.subarray(1,28)
 row.set([2,X,Y,Z,-1,0,0,0,0,.4,.518,.518,.518,.518,0,0,0,+(kind!==4)])
 row[22]=kind;row[23]=0;fleet[0]=1
 const seen=frame(distance),parts=seen.world.filter(p=>!empty.has(key(p)))
 const low=[9,9,9],high=[-9,-9,-9]
 for(const p of parts){
  const q=seen.point(p)
  assert(q.every(Number.isFinite))
  ;[q[0]-X,q[1]-Y,q[2]-Z].forEach((v,i)=>{low[i]=Math.min(low[i],v);high[i]=Math.max(high[i],v)})
 }
 return {triangles:parts.length/3,low,high}
}
// Half width, reach behind and ahead, underside, height.
const box={Cybertruck:[0,1.36,-2.8,2.8,-.02,2.33],Roadster:[1,1.36,-2.78,2.75,-.02,1.86],Tractor:[2,3.2,-3.48,2.56,-.03,2.95],
 'Front tiller':[3,3.2,-2.5,3.48,-.03,2.95],'Jet ski':[4,.75,-1.8,1.77,-.25,1.25],'Ground leveler':[5,2.7,-2.6,3.34,-.03,2.95]}
const report={}
for(const [name,[kind,side,back,ahead,bottom,top]] of Object.entries(box)){
 const near=model(kind,7),far=model(kind,120)
 const [x0,y0,z0]=near.low,[x1,y1,z1]=near.high
 assert(near.triangles>600&&near.triangles<7000,name+' near '+near.triangles)
 assert(far.triangles>150&&far.triangles<near.triangles*.75,name+' far '+far.triangles)
 assert(-x0<=side&&x1<=side,name+' width '+[x0,x1])
 assert(y0>=back&&y1<=ahead,name+' length '+[y0,y1])
 assert(z0>=bottom&&z1<=top,name+' height '+[z0,z1])
 if(kind!==4)assert(z0<.02,name+' floats '+z0)
 report[name]=[near.triangles,far.triangles]
}
fleet.fill(0)
console.log('Six vehicle bodies fit their solid shapes, touch the ground and simplify with distance',report)
