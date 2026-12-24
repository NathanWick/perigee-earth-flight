// Drive distance excludes map jumps. Route each pickup and delivery through
// the real store, collision queries, cart and persistent inventory.
import {aimingCode} from './aiming-fixture.mjs'
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {m} from './earth-fixture.mjs'
const src=n=>read('public/'+n+'.js','utf8')
const worldContent={base:'trip',register(){},get:()=>true}
const data=new Map(),truck={z:73.06,parked:true,yaw:0}
const env={worldContent,worldVault:{getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)},
 truckBed:{point:()=>truck,open:false}}
const s={walk:true,time:0,yaw:0,feet:72}
const alpine={local:q=>[q.x,q.y],hydro:()=>m}
Function('globalThis','worldContent',src('market-place')+'\n'+src('market'))(env,worldContent)
const place=env.marketPlace,products=env.marketGoods.items,route=place.bay.y-place.driveway.y
m.groundsStart(2500,2500,71,3800,3800,71)
place.install(m,true)
m.groundsFinish()
const shoppingTrip=Function(src('trip').split('globalThis.marketTrip=')[0]+'\nreturn shoppingTrip')()
let cargo,run
function restore(saved){
 Function('globalThis','s','alpine',aimingCode+src('cargo'))(env,s,alpine)
 cargo=env.cargo
 run=shoppingTrip(place,products,cargo,saved,()=>{})
}
restore()
const actor=()=>({x:s.x,y:s.y,z:s.feet,time:s.time,speed:s.speed,driving:!!s.rover,foot:!s.rover,truck,
 bedOpen:env.truckBed.open,openBed:()=>env.truckBed.open=true})
function step(dt=.1){
 s.time+=dt
 cargo.step(dt,s);run.tick(actor())
}
function use(wait=true){
 assert(run.use(actor()),run.state.stage+' at '+s.x+','+s.y)
 step()
 if(wait)for(let i=0;i<8;i++)step(.25)
}
const stage=name=>assert.equal(run.state.stage,name,run.objective(actor()).title)
function drive(from,to,jump=false){
 const n=jump?1:90
 env.truckBed.open=false
 for(let i=0;i<=n;i++){
  s.x=from.x+(to.x-from.x)*i/n;s.y=from.y+(to.y-from.y)*i/n
  s.rover=true;s.speed=i===n?0:Math.min(38,route*2/n)
  Object.assign(truck,{x:s.x,y:s.y,parked:false})
  step(.5)
 }
 s.rover=false;truck.parked=true;step()
}
function walk(x,y,cart=true){
 const n=Math.ceil(Math.hypot(s.x-x,s.y-y)/.4)||1
 for(let i=n;i>0;i--){
  s.x+=(x-s.x)/i;s.y+=(y-s.y)/i;s.feet=m.footing(s.x,s.y,72.65)
  step()
  if(cart)assert(cargo.cart.pushed,'Cart hit obstacle at '+s.x+','+s.y)
 }
}
assert(Math.abs(place.door.y-place.home.y-1609)<1)
drive(place.driveway,place.bay,true)
stage('out');assert.equal(run.state.travel,0)
s.rover=false;step()
drive(place.driveway,place.bay)
stage('cart')
walk(place.carts.x,place.carts.y,false)
use();stage('shop')
walk(0,s.y)
const row=place.door.y+20
walk(0,row)
assert.equal(run.list.at(-1),79)
assert.equal(place.shelves[79].aisle,40)
for(const id of run.list){
 const slot=place.shelves[id]
 for(let i=0;i<4&&Math.hypot(s.x-slot.x,s.y-slot.y)>.1;i++){
  const target=run.objective(actor())
  assert.equal(target.goal.shelf,id)
  walk(target.point.x,target.point.y)
 }
 use()
 assert(cargo.items('cart').includes(id))
 if(id===12){
  cargo.save();restore(JSON.parse(JSON.stringify(run.state)))
  assert.deepEqual(cargo.items('cart'),[0,12])
  stage('shop')
 }
}
stage('pay')
assert.equal(run.total,1565)
for(let i=0;i<3;i++){
 const p=run.objective(actor()).point
 walk(p.x,p.y)
}
assert.equal(s.y,place.checkout.y)
use();stage('load')
assert(run.paid);assert.equal(run.balance,18435)
walk(0,place.door.y);walk(truck.x,truck.y)
use();assert(env.truckBed.open);use(false)
assert(cargo.busy)
assert.deepEqual(cargo.items('truck'),run.list)
restore(JSON.parse(JSON.stringify(run.state)))
step();stage('back')
drive(place.bay,place.driveway)
stage('pack')
use();use();use()
stage('carry')
assert.deepEqual(cargo.items('box'),run.list)
assert(cargo.box.held)
for(let i=0;i<3;i++){
 const p=run.objective(actor()).point
 walk(p.x,p.y,false)
}
use();stage('done')
assert(run.clean&&!cargo.box.held)
assert.equal(cargo.box.x,place.fridge.x)
const risky=shoppingTrip(place,products,cargo,null,()=>{})
risky.incident('damage',11);assert(risky.clean)
risky.incident('damage',1);assert(!risky.clean)
const unsafe=shoppingTrip(place,products,cargo,null,()=>{})
unsafe.incident('casualty',1);assert(!unsafe.clean)
console.log('Trip to Walmart passed. Both drives, cart route, checkout, reloading and home delivery.')
