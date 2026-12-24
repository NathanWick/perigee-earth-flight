// The heat of an explosion turns the water around it to steam: by distance and
// by power, only for some minutes, and never in the save.
import assert from 'node:assert/strict'
import {m} from './earth-fixture.mjs'
const save=()=>Array.from({length:9},(_,k)=>new Uint8Array(m.memory.buffer,m.waterPort(),m.saveWater(k)*32).slice())
const run=seconds=>{for(let t=0;t<seconds;t+=.25)m.flowStep(.25)}
m.resetWorld();m.liveFlow(1)
// Wherever a river runs, the same rules hold. Take two far apart.
const rivers=[]
for(let x=-9000;x<=9000&&rivers.length<2;x+=60)for(let y=-9000;y<=9000;y+=60){
 if(m.waterDepth(x,y)<1.2||m.soilAt(x,y)<.2||rivers.some(r=>Math.hypot(r[0]-x,r[1]-y)<6000))continue
 rivers.push([x,y]);break
}
assert.equal(rivers.length,2)
for(const [x,y] of rivers){
 const spots=[]
 for(let d=0;d<=3000;d+=30)for(let k=0;k<40;k++){const u=x+d*Math.cos(k*.157),v=y+d*Math.sin(k*.157),w=m.waterDepth(u,v);if(w>.3)spots.push([d,u,v,w,m.terrainLevel(u,v)])}
 const before=save(),steady=before.slice(1),steam=m.boilWater(x,y,700,1300,40)
 assert(steam>1000,'steam '+steam);assert.equal(m.boiling(),1)
 run(4)
 for(const [d,u,v,w,z] of spots){
  const now=m.waterDepth(u,v),drop=z-m.terrainLevel(u,v)
  if(d<650)assert(now<.02,'dry close by, '+now+' at '+d)
  if(d>=1300)assert.equal(now,w,'untouched beyond its reach')
  assert(now<=w+1e-4&&Math.abs(w-now-drop)<.02,'the surface falls by what is gone')
 }
 assert.deepEqual(save().slice(1),steady,'no level reaches the save, only that water moves')
 run(60);const half=spots.filter(([d,u,v])=>d<1300&&m.waterDepth(u,v)>.3).length
 run(100);assert.equal(m.boiling(),0)
 for(const [,u,v,w,z] of spots)assert(m.waterDepth(u,v)===w&&m.terrainLevel(u,v)===z,'the river is itself again')
 assert(half<=spots.filter(([d])=>d<1300).length)
 assert.deepEqual(save(),before)
}
console.log('Boiling by distance, dry riverbeds and full recovery passed')
{
 // A stronger bomb reaches farther and lifts more. The open sea only dips.
 const [x,y]=rivers[0]
 const weak=m.boilWater(x,y,200,400,10);m.resetWorld();m.liveFlow(1)
 const strong=m.boilWater(x,y,900,1700,10);assert(strong>weak*2)
 m.resetWorld();m.liveFlow(1)
 const sea=-1100000
 const deep=m.waterDepth(sea,0);assert(deep>5)
 m.boilWater(sea,0,900,1700,300);run(3)
 assert(Math.abs(m.waterDepth(sea,0)-Math.max(0,deep-25))<.1);run(60);assert.equal(m.waterDepth(sea,0),deep)
 for(const bad of [[0,0,5,4,3],[0,0,1,2,0],[9e9,0,1,2,3]])assert.equal(m.boilWater(...bad),0)
 // More strikes than there is room for, then nothing left behind.
 for(let i=0;i<12;i++)m.boilWater(x+i*50,y,100,200,5)
 assert.equal(m.boiling(),8);run(120);assert.equal(m.boiling(),0)
 m.boilWater(x,y,100,200,5);m.resetWorld();assert.equal(m.boiling(),0)
}
{
 // A puddle on open ground goes for good and is counted as given back.
 m.resetWorld();m.liveFlow(1)
 const [x,y]=[415,0]
 assert(m.pourWater(x,y,120));run(60)
 const before=m.floodVolume(),given=m.floodAbsorbed()
 m.boilWater(x,y,300,500,10)
 const lost=before-m.floodVolume()
 assert(lost>0&&Math.abs(m.floodAbsorbed()-given-lost)<.01,'every drop is accounted for: '+lost)
}
console.log('Power, sea, puddles, limits and reset passed')
