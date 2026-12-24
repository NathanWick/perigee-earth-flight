// The same lion walks up to different animals. Each answers in the way
// of its kind. Then a herd without danger shows play and lookouts.
import assert from 'node:assert/strict'
import {m} from './earth-fixture.mjs'
const c=new Float32Array(m.memory.buffer,m.config(),256)
c[144]=2;c[170]=c[174]=1;c[177]=.6;c[178]=.8;c[173]=.35;c[131]=1
const x=-3500,y=-3500
function frame(time){
 c.set([x,y-9,1.72,time,0,0,1.235,1,0,0,0,0,1,0,1,0,0])
 c[20]=c[128]=1;c[21]=m.elevation(x,y-9);c[134]=1;c[147]=0
 m.prepareFrame(300,180,1,0);m.visualPass(1)
}
const plan=id=>[...new Float32Array(m.memory.buffer,m.wildPlan(id),14)]
function meet(hunter,type,k,hk,seed){
 m.resetWorld()
 const acts=new Set(),id=53000+seed,lion=12809;let path=0,turns=0,px=x+7,py=y,last,moved=0
 for(let i=0;i<70;i++){
  m.wildGuest(lion,hunter,x,y,0,hk)
  const q=new Float64Array(m.memory.buffer,m.wildGuest(id,type,x+7,y,0,k),9).slice()
  frame(1+i*.1)
  if(!i)m.seasonNeeds(lion,.94,.1,0)
  acts.add(plan(id)[10])
  const d=Math.hypot(q[0]-px,q[1]-py),a=Math.atan2(q[1]-py,q[0]-px)
  if(d>.15){if(last!=null){const b=Math.atan2(Math.sin(a-last),Math.cos(a-last));turns+=Math.abs(b)}last=a}
  px=q[0];py=q[1];path+=d;moved=Math.hypot(px-x-7,py-y)
 }
 return {acts,path,moved,turns}
}
const FLEE=4,COVER=5,CHARGE=14
let fled=0,tucked=0,stood=0
for(let i=0;i<8;i++){
 fled+=meet(16,0,1,1.24,i).acts.has(FLEE)
 const t=meet(109,59,1.09,1.97,20+i);tucked+=t.acts.has(COVER)&&!t.acts.has(FLEE)
 const e=meet(16,2,1.55,1.24,40+i);stood+=e.acts.has(CHARGE)
}
console.log({deerFled:fled,tortoiseTucked:tucked,bisonCharged:stood})
assert(fled>=7&&tucked>=6&&stood>=3)
// Individuals of one kind differ. Kinds differ more.
const lean=(id,t)=>{const p=m.wildNature(id,t);return p&&[...new Float32Array(m.memory.buffer,p,4)]}
m.resetWorld()
const group=t=>{for(let i=0;i<24;i++)m.wildGuest(70000+t*100+i,t,x+(i%6)*3-8,y+(i>>2)*3-8,0,1);frame(20);return Array.from({length:24},(_,i)=>lean(70000+t*100+i,t)).filter(Boolean)}
const mean=(a,k)=>a.reduce((n,v)=>n+v[k],0)/a.length
const dogs=group(101);m.resetWorld();const deer=group(0)
assert(new Set(dogs.map(a=>a[0].toFixed(2))).size>12)
assert(mean(dogs,1)>mean(deer,1)*2,'retrievers play more than deer')
console.log('Play · retrievers',mean(dogs,1).toFixed(2),'deer',mean(deer,1).toFixed(2))
