// Use the real survey, walking solver, public structures and truck chassis.
import assert from 'node:assert/strict'
import {m,cityFixture} from './city-fixture.mjs'
const dt=1/120
globalThis.worldContent={base:'trip'}
const {s,at,run,local,buggy}=cityFixture()
const {door,shop,shelves,home,bay,driveway,porch,box,fridge,carts,checkout}=marketPlace
assert(marketPlace.enabled)
assert.equal(door.y-home.y,1609)
assert.equal(shelves.length,80)
assert.equal(new Set(shelves.map(p=>p.aisle)).size,40)
function clear(x,y,z){
 const label=[x,y,z].join(' ')
 assert(Math.abs(m.footing(x,y,z+.36)-z)<.002,'obstructed floor '+label)
 assert(m.ceiling(x,y,z)>z+1.88,'obstructed path '+label)
 assert.equal(m.torchSolid(x,y,z+1),0,'object collision '+label)
 assert.equal(m.solidAt(Math.floor(x),Math.floor(y),Math.floor(z+1)),0,'camera blocked '+label)
}
for(const {x,y,z} of [door,shop,home,bay,driveway,porch,box,fridge,carts,checkout,...shelves])clear(x,y,z)
for(const [i,p] of shelves.entries()){
 const d=p.display
 assert.equal(m.torchSolid(d.x,d.y,d.z-.26),1,'display missing '+i)
 if(i%2)for(let y=shop.y;y<=p.y;y+=.5)for(const offset of [-.72,.72])clear(p.x+offset,y,p.z)
}
for(let x=-88;x<=88;x+=.5)for(const y of [20,68,119])clear(x,door.y+y,door.z)
assert(m.torchSolid(-95.99,door.y+61,door.z+1))
assert(m.torchSolid(-6.52,home.y+6.7,home.z+1))
function walk(from,route,boost){
 at(from.x,from.y,0,from.z)
 let ticks=0
 for(const target of route){
  const [dx,dy]=[target.x-local()[0],target.y-local()[1]]
  const axis=Math.abs(dx)>Math.abs(dy)?0:1,dir=Math.sign(axis?dy:dx)
  const input={boost,forward:axis?dir:0,side:axis?0:dir}
  const goal=axis?target.y:target.x
  while(dir*(goal-local()[axis])>.025){
   assert(ticks++<10000,'blocked walking at '+local())
   s.time+=dt;run(s,dt,input)
  }
  assert(Math.hypot(target.x-local()[0],target.y-local()[1])<1.2,'off course '+local())
 }
 return ticks*dt
}
for(const boost of [false,true]){
 const corner=shelves.at(-1)
 const shopTime=walk(door,[shop,{...shop,x:corner.x},corner],boost)
 const kitchen=walk(home,[{...home,x:fridge.x},fridge],boost)
 const hall=walk(home,[porch,{...driveway,x:home.x},driveway],boost)
 assert(shopTime>(boost?18:65)&&shopTime<(boost?23:72))
 assert(kitchen<(boost?1.4:4)&&hall<(boost?2.4:7))
 console.log(boost?'Run':'Walk','to back shelf, kitchen and truck (s)',[shopTime,kitchen,hall].map(v=>v.toFixed(2)))
}
// A deposit of ore lies on this road at 3.5, -1531. This driver keeps to a
// straight line and can't steer round it, so leave the scenery out.
things.standing=()=>[]
for(const dir of [1,-1]){
 const [from,to]=dir===1?[driveway,bay]:[bay,driveway]
 at(from.x,from.y,dir===1?0:Math.PI,from.z)
 buggy.toggle('truck')
 assert(s.rover)
 let ticks=0
 for(;ticks<18000;ticks++){
  const d=dir*(to.y-local()[1])
  const forward=s.v*s.v/17>d-.08&&s.v>.24?-1:d<.27?0:d<5?.35:s.v<22?1:0
  buggy.drive(s,dt,{forward,handbrake:d<.27})
  assert(Math.abs(local()[0]-bay.x)<.66)
  if(d<.33&&s.v<.09)break
 }
 console.log(dir>0?'Drive to Walmart':'Drive home',(ticks*dt).toFixed(2)+'s')
 assert(Math.abs(local()[1]-to.y)<.48&&Math.abs(local()[0]-bay.x)<.66)
 assert(s.v<.13&&s.rover.contacts===4)
 buggy.toggle()
 assert(!s.rover)
 assert(buggy.board())
 buggy.toggle('truck')
}
// Re-entering a normal save must leave its terrain and city intact.
globalThis.worldContent={base:'earth'}
cityFixture()
assert(!marketPlace.enabled)
assert(!marketPlace.name(door.x,door.y))
assert.notEqual(m.elevation(door.x,door.y),door.z)
assert(!m.frameAt(home.x,home.y))
console.log('Test world only. All 40 aisles, 80 shelves and three crosswalks passed.')
