// Fixed 60 Hz camera replays. CPU only, including mesh preparation and
// retained-buffer welding. Browser, GPU, network and disk time excluded.
import {m} from './earth-fixture.mjs'
import {readFileSync} from 'node:fs'
import {performance} from 'node:perf_hooks'
import assert from 'node:assert/strict'
m.seedPark();m.worldStreams(1);m.liveFlow(1)
const hull=readFileSync('public/hull.bin')
new Uint8Array(m.memory.buffer,m.hull(),hull.length).set(hull)
const c=new Float32Array(m.memory.buffer,m.config(),256)
const base=new Int32Array(m.memory.buffer,m.batches(),12)
const outer=new Int32Array(m.memory.buffer,m.terrainBands(),4)
const wood=new Float32Array(m.memory.buffer,m.stemData(),144*16)
const mean=a=>a.reduce((s,n)=>s+n,0)/a.length
const f=x=>x.toFixed(2)
let clock=0
for(const [name,x,y,h,speed,turn] of [
 ['Idle',0,-18,1.72,0,0],['Village',0,-26,1.72,4,.43],['Building',0,-34,1.72,0,.13],
 ['Zoo',270,-40,16,4,.32],['Forest',3595,-15,1.72,5,.29],['River',-3598,-70,38,16,.16],
 ['Ship',3600,-140,97,62,.14],['High',4000,-280,750,143,.15]
]){
 if(process.argv.length>2&&!process.argv.slice(2).includes(name))continue
 const ship=name==='Ship'||name==='High',building=name==='Building'
 const retained=!ship||!!m.spawnPressure
 const pose=new Float32Array(m.memory.buffer,m.parked(),16)
 const times=[],hits=new Uint32Array(8),world=[],live=[],wild=[],weld=[],targets=[]
 const z=m.elevation(x,y)
 for(let i=-24;i<120;i++){
  const theta=turn*Math.sin(i/60),u=Math.cos(theta),v=Math.sin(theta)
  const dip=h>5?.65:.13,r=Math.sqrt(1-dip*dip)
  const north=y+i*speed/60
  c.set([x,north,h,++clock/60,0,-1,1.235,u,-v,0,v*dip,u*dip,r,v*r,u*r,-dip,ship?2:0])
  c[128]=+!ship;c[20]=c[131]=1;c[21]=z;c[22]=h;c[129]=speed
  c.set([1,-.6,0,.8,1,1,-.6,0,.8,0],170)
  if(ship)c.set([0,-2,12,1,0,0,0,1,0,0,0,1],100)
  if(building)for(let j=0;j<144;j++){
   const a=(Math.floor(j/8)%6-3)*3,b=Math.floor(j/48)*4-30,k=.18+j%8*.36+(j===143?Math.sin(clock/60)*.35:0)
   wood.set([a,b,k,a+3,b,k,.18,0x70432a,4,0,0,0,0,0,0,j===143?-1:0],j*16)
  }
  const t=performance.now()
  m.stemSize(building?144:0,+building)
  m.riverView(x,north,2100);m.flowStep(1/60)
  m.prepareFrame(1280,720,ship?(retained?4:1):2,hull.length/16)
  const p=performance.now()
  m.visualPass(0)
  const a=performance.now()
  m.visualPass(1)
  const b=performance.now()
  for(let j=2;j<10;j++)m.visualPass(j)
  m.finishFrame()
  const q=performance.now()
  if(retained)for(let j=0;j<8;j++){
   const list=j<6?base:outer,k=j<6?2*j:2*(j-6)
   if(list[k]<0||!list[k+1])continue
   if(i>=0)hits[j]++
   m.weld(list[k],list[k+1],0)
  }
  const end=performance.now()
  // The game fills the terrain cache after each frame, within a budget.
  if(process.env.WARM){const w=performance.now();while(performance.now()-w<+process.env.WARM&&m.warmTerrain(48,0,speed,0));}
  if(i<0)continue
  assert(Number.isFinite(end-t))
  if(ship)assert(retained?pose[15]===1:m.triangles()>0)
  times.push(end-t);world.push(p-t);live.push(q-p);wild.push(b-a);weld.push(end-q);targets.push(m.trailCount())
 }
 times.sort((a,b)=>a-b)
 console.log(name,'avg',f(mean(times)),'p95',f(times[113]),'worst',f(times.at(-1)),'over budget',times.filter(x=>x>1000/60).length,'world/live/wild/weld',[world,live,wild,weld].map(a=>f(mean(a))).join('/'),'targets',f(mean(targets)),'refresh',hits.join('/'))
}
