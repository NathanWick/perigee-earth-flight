// Birds fly at the heights of their kind, get there without a jump, come
// home again, and are in the same place whoever asks.
import assert from 'node:assert/strict'
import {m} from './earth-fixture.mjs'
const c=new Float32Array(m.memory.buffer,m.config(),256)
m.worldStreams(1);m.liveFlow(1)
let x,y
const look=time=>{
 c.set([x,y,1.72,time,0,0,1.235,1,0,0,0,0,1,0,1,0,0])
 c[20]=c[128]=c[131]=c[134]=1;c[144]=2;c[147]=0;c[21]=m.elevation(x,y)
 c.set([1,-.6,-.42,.67,1,.45,-.6,-.42,.67],170)
 m.prepareFrame(192,108,1,0);m.visualPass(1)
}
const birds=t=>{
 const n=m.trailCount()*5,f=new Float32Array(m.memory.buffer,m.trailTargets(),n),g=new Uint32Array(f.buffer,f.byteOffset,n),out=new Map()
 for(let i=0;i<n;i+=5)if(g[i+1]===t)out.set(g[i],[f[i+2],f[i+3],f[i+4],f[i+4]-m.elevation(f[i+2],f[i+3])])
 return out
}
const settle=t=>{m.resetWorld();m.clearErased();m.seedVillage();m.wildCount(-1,1);m.territory(t);x=c[150]+20;y=c[151]-20}
// Kind, the least height its best flight must reach, and the most it may.
for(const [t,low,high] of [[10,90,420],[21,14,140],[22,25,220],[126,2,70],[127,4,130],[128,10,170],[129,1.5,50],[130,1,90],[131,10,260]]){
 settle(t)
 let top=0,home=0,seen=0
 // Every quarter minute through two hours, by day and by night.
 for(let time=100;time<7300;time+=14.7){
  c[173]=time<3700?.8:-.5;look(time)
  for(const [,b] of birds(t)){assert(b.every(Number.isFinite),'lost its place '+t);seen++;top=Math.max(top,b[3]);home+=b[3]<14}
 }
 console.log('kind',t,'highest',top.toFixed(1),'m, at home or low',(100*home/seen).toFixed(0)+'%')
 assert(seen>50,'no birds of kind '+t)
 assert(top>low&&top<high,`kind ${t} reached ${top.toFixed(1)} m`)
 assert(home,'kind '+t+' never came down')
}
// A close bird steers along its path. It never leaps from one place to another.
for(const t of [10,21,128]){
 settle(t)
 let was=new Map(),moves=0
 for(let j=0;j<260;j++){
  look(100+j*.1)
  const now=birds(t)
  for(const [id,b] of now)if(was.has(id)){
   const a=was.get(id),d=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])
   assert(d<4,`kind ${t} jumped ${d.toFixed(1)} m`);moves++
  }
  was=now
 }
 assert(moves>150)
}
// The path belongs to the clock: whoever arrives now sees the bird there.
{
 const place=start=>{settle(10);for(let time=start;time<=640;time+=20)look(time);return birds(10)}
 const early=place(100),late=place(600)
 let same=0
 for(const [id,b] of late)if(early.has(id)){const a=early.get(id);assert(Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])<12,'two visitors see different birds');same++}
 assert(same,'nothing to compare')
}
console.log('Heights, steady flight and one sky for everyone passed')
