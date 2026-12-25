// Walk into ordinary unedited herds. Use separate camera and pilot
// coordinates to distinguish the player from a survey or camera orbit.
import assert from 'node:assert/strict'
import {m} from './earth-fixture.mjs'
const c=new Float32Array(m.memory.buffer,m.config(),256)
c[20]=c[128]=c[131]=c[134]=1;c[144]=2
c.set([1,-.6,-.42,.67,1,.45,-.6,-.42,.67],170)
function approach(type,walking,charisma=0){
 m.charisma(charisma)
 m.resetWorld();m.seedVillage();m.territory(type)
 let x=c[150],y=c[151]
 // Walk at the herd itself, wherever its round has taken it.
 c.set([x,y-13,1.72,129.9,0,-1,1.235,1,0,0,0,0,1,0,1,0,0]);c[21]=m.walkHeight(x,y-13);c[129]=0;c[147]=type+1
 m.prepareFrame(320,180,1,0);m.visualPass(1)
 {
  const f=new Float32Array(m.memory.buffer,m.trailTargets(),m.trailCount()*5),g=new Uint32Array(f.buffer,f.byteOffset,f.length),at=[]
  for(let j=0;j<f.length;j+=5)if(g[j+1]===type)at.push([f[j+2],f[j+3]])
  const near=at.filter(a=>Math.hypot(a[0]-x,a[1]-y)<20);if(near.length){x=near.reduce((s,a)=>s+a[0],0)/near.length;y=near.reduce((s,a)=>s+a[1],0)/near.length}
 }
 const herd=new Map(),fled=new Set(),moved=new Set()
 for(let i=0;i<=55;i++){
  const camera=y-13+i*.3,feet=walking?camera:y-13
  c.set([x,camera,1.72,130+i*.1,0,-1,1.235,1,0,0,0,0,1,0,1,0,0])
  c[21]=m.walkHeight(x,camera);c[129]=walking?3:0;c[147]=type+1
  m.contactPilot(x,feet,m.walkHeight(x,feet),1)
  m.prepareFrame(320,180,1,0);m.visualPass(1)
  const f=new Float32Array(m.memory.buffer,m.trailTargets(),m.trailCount()*5)
  const keys=new Uint32Array(f.buffer,f.byteOffset,f.length)
  for(let j=0;j<f.length;j+=5){
   if(keys[j+1]!==type)continue
   const id=keys[j],u=f[j+2],v=f[j+3]
   if(!i&&Math.hypot(x-u,y-v)<14)herd.set(id,[u,v])
   const p=herd.get(id)
   if(!p)continue
   const ptr=m.wildCondition(id)
   if(ptr&&new Float32Array(m.memory.buffer,ptr,4)[3]===4)fled.add(id)
   if(Math.hypot(u-p[0],v-p[1])>1)moved.add(id)
  }
 }
 const reacted=[...fled].filter(id=>moved.has(id)).length
 console.log({type,walking,charisma,herd:herd.size,reacted,moved:moved.size})
 assert(herd.size>=5)
 // A friend walks through. A stranger scatters them.
 if(walking&&charisma)assert(reacted<=herd.size*.1,'a friend scattered the herd')
 else if(walking)assert(reacted>=herd.size*.5,'approach failed to scatter the herd')
 else{
  assert.equal(fled.size,0,'camera motion scared the herd')
  assert(moved.size>=herd.size*.25,'awake herd all stayed still during a pause')
 }
}
// Herds of the reserves. In open country groups are a few animals at most.
for(const type of [2,8,19]){
 approach(type,false)
 approach(type,true)
 approach(type,true,1)
}
