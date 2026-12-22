// Isolated generated sites, including the same resident and elevator
// callbacks and native WebGL batches as a player in a loaded world.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {m,cityFixture} from './city-fixture.mjs'

globalThis.worldContent={base:'trip',register(){},get:()=>true}
const {civic,s,at,select}=cityFixture()
const {buildings,floorZ}=civic.city
const clock=buildings.find(b=>b.clock),other=buildings[0]
const [x,y]=clock.to(0,clock.d/2),z=floorZ(0)
const stall=clock.to(18,14.76),intactStall=clock.to(-18,14.76)
const site=civic.byType[0]
const residents=()=>{
 const here=[]
 civic.populate(site.x,site.y,0,r=>here.push(r))
 return here.includes(site.animal)
}
const reset=()=>{m.resetWorld();m.seedVillage();m.seedPark()}
const edits=[]
function strike(x,y,r=5){
 const op=[Math.round(x),Math.round(y),r,44]
 assert(m.edit(...op),'impact '+op)
 edits.push(op)
}
const c=new Float32Array(m.memory.buffer,m.config(),256)
// Looking straight down, screen axes are east/north and depth is
// relative to the camera. Count only the building above street level.
function tower(h){
 c.set([x,y,h,1,0,0,1.23,1,0,0,0,1,0,0,0,-1,0])
 c[20]=c[128]=c[174]=1;c[21]=z
 m.prepareFrame(360,240,2,0)
 const [offset,n]=new Int32Array(m.memory.buffer,m.batches()+24,2)
 assert(offset>=0&&n>0,'village batch must refresh after impact')
 const vertices=new Float32Array(m.memory.buffer,m.geometry()+offset*16,n*4)
 let count=0
 for(let i=0;i<vertices.length;i+=4)
  if(Math.abs(vertices[i])<8.5&&Math.abs(vertices[i+1])<8.5&&vertices[i+2]<h-1)count++
 return count
}
const source=name=>read('public/'+name+'.js','utf8')
const alpine={local:q=>[q.x,q.y],hydro:()=>m}
Function('alpine','s',source('market')+'\n'+source('cargo'))(alpine,s)
const shoppingTrip=Function(source('trip').split('globalThis.marketTrip=')[0]+'\nreturn shoppingTrip')()
const {home,shop,shelves}=marketPlace
const run=shoppingTrip(marketPlace,marketGoods.items,cargo,null,()=>{})
const first=m.stockBase()
const desk=shelves.at(-1).display
function baseline(){
 assert(m.frameAt(x,y)&&m.elevation(x,y)>z+20)
 assert(civic.trading(...stall)&&civic.trading(...intactStall))
 assert(m.stockData(first)&&m.frameAt(.5,35))
 assert(!m.habitatDestroyed(0)&&m.frameAt(220.5,-69.5))
 assert(residents()&&civic.nearby(site.x,site.y-10))
 assert(!marketPlace.storeDestroyed&&!marketPlace.homeDestroyed)
 assert(m.torchSolid(desk.x,desk.y,desk.z-.26))
 assert(marketGoods.display(79)&&cargo.items('shelf').length===80)
}
function damaged(){
 assert(!m.frameAt(x,y)&&m.elevation(x,y)<z-.5)
 assert(!m.frameAt(...clock.to(0,1.5)),'no surviving floor across the building')
 assert(m.groundsDestroyed(clock.structure)&&!m.groundsDestroyed(other.structure))
 assert(!civic.city.action({walk:true,jump:0,feet:z},...clock.to(0,1)))
 assert(!civic.trading(...stall)&&civic.trading(...intactStall))
 assert(!m.stockData(first)&&!m.frameAt(.5,35),'no invisible Pinecrest salvage or collision')
 assert(m.frameAt(33.5,15),'neighbouring cabin should remain')
 assert(m.habitatDestroyed(0)&&!m.frameAt(220.5,-69.5)&&!m.habitatDestroyed(1))
 assert(!residents()&&!civic.nearby(site.x,site.y-10),'no floating zoo residents or gate prompts')
 assert(marketPlace.storeDestroyed&&marketPlace.homeDestroyed)
 assert(!m.torchSolid(desk.x,desk.y,desk.z-.26))
 assert(!marketGoods.display(79)&&!cargo.items('shelf').length&&!cargo.pickup(79))
 assert(!m.torchSolid(-6.52,home.y+6.7,home.z+1))
}
baseline()
assert(tower(44)>1000&&tower(184)>1000)
const lift=clock.to(0,8.34)
at(...lift,clock.yaw,z)
assert(civic.use(s,...lift))
select(1)
assert(civic.step(s,.1)&&s.feet>z)
strike(x,y)
assert(!civic.step(s,.1),'elevator still carrying passenger after demolition')
assert.equal(tower(184),0,'stale skyline shell')
assert.equal(tower(44),0,'stale upper floors')
strike(...stall)
strike(.5,35)
strike(220.5,-69.5)
strike(site.x,site.y)
strike(shop.x,shop.y)
assert.equal(run.objective({}).title,'Walmart destroyed')
assert(!marketPlace.homeDestroyed)
strike(home.x,home.y)
damaged()
reset()
baseline()
for(const op of edits)assert(m.edit(...op))
damaged()
reset()
baseline()
assert(tower(44)>1000)
console.log('Generated city, both zoo sites, Pinecrest stock, market and home damage, near and distant geometry, replay and undo passed')
// Local explosives only collapse the foundation when the cavity actually
// opens to the surface. Rock above a deep blast must continue to support it.
assert(m.edit(x,y,Math.floor(z)-14,8))
assert(!m.groundsDestroyed(clock.structure)&&m.frameAt(x,y))
assert(m.edit(x,y,Math.floor(z),8))
assert(m.groundsDestroyed(clock.structure)&&!m.frameAt(x,y))
assert.equal(tower(44),0)
reset()
baseline()
console.log('Deep and surface explosions distinguished')
