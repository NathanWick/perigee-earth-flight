// The optional layer shares collision, tyres and map coordinates. Check
// connectivity geographically and drive across desert, shore and water.
import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
import {m,cityFixture} from './city-fixture.mjs'
Function(read('public/highways.js','utf8'))()
const bytes=read('public/interstates.bin')
const coast=[-515339.032,-28097.872,-.38090021]
const location=()=>[m.terrainLevel(...coast),m.waterDepth(...coast)]
const wet=location()
assert(wet[1]>1)
assert.equal(highways.install(m,bytes),0)
assert.equal(m.interstate(...coast),0)
globalThis.worldContent={base:'earth',roads:true}
const start=performance.now()
const count=highways.install(m,bytes)
assert(count>8000&&highways.places.length>=4)
console.log(count,'links installed in',(performance.now()-start).toFixed(1),'ms')
assert.equal(m.interstate(...coast),5)
assert.deepEqual(location(),wet,'bridge changed natural water')
assert(m.elevation(...coast)>wet[0]+3)
assert(m.ceiling(coast[0],coast[1],wet[0])>wet[0]+2)
const hubs=new Map(),reachable=new Set(),queue=[highways.routes[0]]
let distance=0
for(const route of highways.routes){
 const pts=route.points
 for(let i=0;i<pts.length;i++){
  const [x,y]=pts[i],key=x+','+y
  if(!hubs.has(key))hubs.set(key,[])
  hubs.get(key).push(route)
  assert(m.interstate(x,y)>0)
  if(i>0){
   const [a,b]=pts[i-1]
   distance+=Math.hypot(x-a,y-b)
   assert(m.interstate((a+x)/2,(b+y)/2)>0)
  }
 }
}
while(queue.length){
 const route=queue.pop()
 if(reachable.has(route))continue
 reachable.add(route)
 for(const p of route.points)queue.push(...hubs.get(p.join()))
}
assert.equal(reachable.size,highways.routes.length)
assert(distance>5e7)
console.log(reachable.size,'connected corridors',Math.round(distance/1000),'chart km')
const {s,at,buggy,local}=cityFixture()
m.worldStreams(1)
// Secondary channels on the old grade put asphalt below the riverbed.
for(const [id,x,y] of [[5,-886684,494580],[10,2005939,-368021],[24,2373648,252285],[25,559510,1056013]]){
 assert.equal(m.interstate(x,y),id)
 assert(m.waterDepth(x,y)>.1)
 assert(m.highwayDeck(x,y)>m.terrainLevel(x,y)+3)
}
for(const [x,y,yaw] of [[-598397.854,80947.938,1.64087296],coast,[-488578.45,175724.75,1.54629067],[2929400,-835815.889,-.15459663]]){
 const route=m.interstate(x,y)
 assert(route)
 at(x,y,yaw,m.highwayDeck(x,y))
 buggy.toggle('truck')
 assert(s.rover,s.notice)
 for(let tick=0;tick<1680;tick++){
  s.time+=1/120
  buggy.drive(s,1/120,{forward:s.v<22?1:0})
  assert(m.interstate(...local())===route)
 }
 const [u,v]=local(),distance=Math.hypot(u-x,v-y)
 assert(distance>185,'truck stopped after '+distance)
 assert(Math.abs(s.rover.z-m.highwayDeck(u,v))<.8)
 assert(s.rover.contacts>=2)
 console.log('I-'+route,'truck drove',distance.toFixed(1),'m on',s.rover.contacts,'wheels')
 buggy.toggle()
 assert(!s.rover)
}
// The concrete of a bridge. test-clearance.mjs drives a truck into the rail.
{
 const [x,y]=[-886684,494580],f32=(ptr,n)=>new Float32Array(m.memory.buffer,ptr,n),deck=m.highwayDeck(x,y)
 const rails=f32(m.solidMembers(x,y,deck,16),1+384*13),rail=[...rails.subarray(1,14)]
 assert(rails[0]>=2&&Math.abs(rail[2]+rail[12]-deck-.95)<.6,'a rail on both sides')
 let piers=0;for(let d=-60;d<=60;d+=12){const v=f32(m.roadPosts(x+d*(rail[3]-rail[0])/12,y+d*(rail[4]-rail[1])/12,12),8);if(v[0]&&v[5]>.9&&v[6]===1&&v[4]>3)piers++}
 assert(piers,'piers under the deck')
}
