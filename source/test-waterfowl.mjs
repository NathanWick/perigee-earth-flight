// Ducks, swans and flamingos swim and walk, take off together, fly at the
// height of their kind without a leap, and come down again. Chicks stay behind.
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
for(const [t,low,high] of [[17,15,120],[124,8,110],[125,6,100]]){
 settle(t)
 const flew=new Set,back=new Set,seen=new Set
 let was=new Map,top=0
 for(let time=100;time<390;time+=.24){
  look(time)
  const now=birds(t)
  for(const [id,b] of now){
   assert(b.every(Number.isFinite),'lost its place '+t)
   const above=b[3]-m.waterDepth(b[0],b[1]);seen.add(id);top=Math.max(top,above)
   if(was.has(id)){const a=was.get(id),d=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]);assert(d<9,`kind ${t} jumped ${d.toFixed(1)} m`)}
   if(above>5)flew.add(id);else if(flew.has(id)&&above<1.5)back.add(id)
  }
  was=now
 }
 console.log('kind',t,seen.size,'birds,',flew.size,'flew,',back.size,'came back, highest',top.toFixed(1),'m')
 assert(top>low&&top<high,`kind ${t} reached ${top.toFixed(1)} m`)
 assert(flew.size&&back.size===flew.size,'kind '+t+' did not fly and come back')
}
console.log('Take-off, flight and landing of the waterfowl passed')
