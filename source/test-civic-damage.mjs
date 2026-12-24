// Isolated generated sites, including the same resident and elevator
// callbacks and native WebGL batches as a player in a loaded world.
import {aimingCode} from './aiming-fixture.mjs'
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {m,cityFixture} from './city-fixture.mjs'

globalThis.worldContent={base:'trip',register(){},get:()=>true}
const {civic,s,at,select}=cityFixture()
// A mid-rise with a lift, away from the edge of its block.
const city=civic.city,z=city.grade+.16
const clock=Array.from({length:m.metroTotal()},(_,k)=>city.where(k,0,0,z)).find(w=>w.kind===0&&w.levels>8&&w.levels<16)
const row=m.metroLots()/4+clock.lot*m.metroLotSize()/4
const [x,y]=new Float32Array(m.memory.buffer).slice(row,row+2),other=clock.lot?clock.lot-1:1
const [stall,intactStall]=[city.stalls[0],city.stalls.at(-1)]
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
const source=name=>read('public/'+name+'.js','utf8')
const alpine={local:q=>[q.x,q.y],hydro:()=>m}
Function('alpine','s',aimingCode+source('market')+'\n'+source('cargo'))(alpine,s)
const shoppingTrip=Function(source('trip').split('globalThis.marketTrip=')[0]+'\nreturn shoppingTrip')()
const {home,shop,shelves}=marketPlace
const run=shoppingTrip(marketPlace,marketGoods.items,cargo,null,()=>{})
const first=m.stockBase()
const desk=shelves.at(-1).display
function baseline(){
 assert(m.footing(x,y,z+20)>z+16&&!m.metroLost(clock.lot))
 assert(civic.trading(...stall)&&civic.trading(...intactStall))
 assert(m.stockData(first)&&m.frameAt(.5,35))
 assert(!m.habitatDestroyed(0)&&m.frameAt(220.5,-69.5))
 assert(residents()&&civic.nearby(site.x,site.y-10))
 assert(!marketPlace.storeDestroyed&&!marketPlace.homeDestroyed)
 assert(m.torchSolid(desk.x,desk.y,desk.z-.26))
 assert(marketGoods.display(79)&&cargo.items('shelf').length===80)
}
function damaged(){
 assert(m.elevation(x,y)<z-.5&&m.footing(x,y,z+20)<z-.5)
 assert(m.footing(...clock.landing,z+20)<z+.1,'no surviving floor across the building')
 assert(m.metroLost(clock.lot)&&!m.metroLost(other))
 assert(!city.action({walk:true,jump:0,feet:z},...clock.landing))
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
const lift=clock.landing
at(...lift,0,z)
assert(civic.use(s,...lift))
select(1)
for(let i=0;i<20;i++)assert(civic.step(s,.1))
assert(s.feet>z)
strike(x,y)
assert(!civic.step(s,.1),'elevator still carrying passenger after demolition')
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
console.log('Generated city, both zoo sites, Pinecrest stock, market and home damage, near and distant geometry, replay and undo passed')
// Local explosives only collapse the foundation when the cavity actually
// opens to the surface. Rock above a deep blast must continue to support it.
assert(m.edit(x,y,Math.floor(z)-14,8))
assert(!m.metroLost(clock.lot))
assert(m.edit(x,y,Math.floor(z),8))
assert(m.metroLost(clock.lot))
reset()
baseline()
console.log('Deep and surface explosions distinguished')
