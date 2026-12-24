// Exercise stock, journaled timber, loose objects and throws against the
// same store geometry and ground contact queries used by gameplay.
import {aimingCode} from './aiming-fixture.mjs'
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {game,frame,stems,wasm as m,data} from './timber-fixture.mjs'
const source=n=>read('public/'+n+'.js','utf8')
const {thrownGravity}=Function(source('physics')+source('universe')+'\nreturn {thrownGravity}')()
const worldContent={base:'trip',register(){},get:()=>true}
const s=game.s,fieldcraft=game.kit
const p={x:0,y:0},alpine={local:()=>[p.x,p.y],hydro:()=>m}
const storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)}
const truck={x:0,y:-1160,z:72.85,yaw:0,parked:true}
const env={worldContent,localStorage:storage,truckBed:{point:()=>truck,open:false}}
Function('globalThis','worldContent','alpine',source('market-place')+'\n'+source('market'))(env,worldContent,alpine)
const place=env.marketPlace
m.groundsStart(2500,2500,71,3800,3800,71)
place.install(m,true)
m.groundsFinish()
function load(){
 Function('globalThis','s','fieldcraft','alpine','thrownGravity',aimingCode+source('cargo'))(env,s,fieldcraft,alpine,v=>thrownGravity(v,0))
 return env.cargo
}
let c=load()
function at({x,y,z},yaw=0,tilt=0){
 Object.assign(s,{walk:true,feet:z,jump:0,jv:0,east:0,north:0,yaw,tilt,third:false})
 Object.assign(p,{x,y})
}
const step=(seconds=1)=>{for(let i=0;i<seconds*60;i++)c.step(1/60,s)}
const locate=id=>c.placements().find(o=>o.item===id)
at(place.carts)
assert.equal(c.items('shelf').length,80)
assert(c.use())
step(.2)
assert(c.cart.pushed)
assert(Math.abs(c.cart.z-place.carts.z)<.15)
assert(c.toggleCart())
at(place.shelves[0])
assert(c.grab())
assert.equal(c.holding,0)
assert.equal(c.items('shelf').length,79)
assert(!c.grab())
step()
const cart=c.cart
at({...cart,y:cart.y-2.31},0,.21)
assert(c.canThrow&&c.throw())
assert.equal(locate(0).place,'flight')
step(.1)
assert(locate(0).y>p.y+.8)
c.save()
c=load()
step(2)
assert.deepEqual(c.items('cart'),[0])
assert.equal(c.items('shelf').length,79)
assert(c.grab())
step()
assert.equal(c.holding,0)
assert(c.use())
step()
assert.deepEqual(c.items('cart'),[0])
assert(!c.transfer('cart','truck'))
env.truckBed.open=true
const rest=[12,25,79]
for(const id of rest){
 at(place.shelves[id])
 assert(c.grab());step()
 at({...cart,y:cart.y-1.5})
 assert(c.use());step()
}
const list=[0,...rest]
assert.deepEqual(c.items('cart'),list)
assert(c.transfer('cart','truck'))
assert(c.busy&&!c.transfer('cart','truck'))
assert.deepEqual(c.items('truck'),list)
assert(c.placements().some(e=>e.from==='cart'&&e.to==='truck'))
step(3)
assert(!c.busy)
assert(c.transfer('truck','box'))
step(3)
assert(c.carryBox())
at(place.fridge)
step()
assert(c.dropBox(place.fridge))
assert.deepEqual(c.items('box'),list)
assert(!c.transfer('box','cart',[0,0]))
assert(c.transfer('shelf','cart',c.items('shelf').slice(0,c.capacity('cart'))))
step(8)
assert(!c.transfer('shelf','cart',c.items('shelf')[0]))
c=load()
assert.equal(c.count('cart'),24)
assert.deepEqual(c.items('box'),list)
assert(c.valid(JSON.parse(data.get('perigee.cargo.v1'))))
assert(!c.valid({v:1,items:[]}))
assert(!c.valid({...JSON.parse(data.get('perigee.cargo.v1')),items:[{place:'flight'}]}))
// A miss keeps its identity and comes to rest. A loose object thrown by
// a moving player inherits horizontal momentum on top of the release.
const id=c.items('shelf')[0]
at(place.shelves[id])
assert(c.use());step()
at(place.bay)
s.east=2.8
assert(c.throw())
step(3)
const landed=locate(id)
assert.equal(landed.place,'ground')
assert(landed.x>p.x+1&&landed.y>p.y+2)
assert(Math.abs(landed.z-place.bay.z-env.marketGoods.items[id].height*.5)<.1)
at({...landed,y:landed.y-.9})
assert(c.grab());step()
assert.equal(c.holding,id)
at({...place.fridge,y:place.fridge.y-2.77},0,.28)
assert(c.throw())
step(2)
assert(c.items('box').includes(id))
console.log('Shelf, hand, cart, animated truck loading, box, missed throws, capacity, identity and reload passed')
// Loose stones retain their original portable save record through
// launch, in-flight reload and settling, without a second cargo copy.
const loose='perigee.loose.v1'
const field=()=>Function('globalThis','s','fieldcraft','alpine','notify','localStorage',`
 const species=['Red deer','Mallard duck'],lifeProfiles=[{sexes:{horn:'antler'}},{sexes:{horn:'none'}}],room='',panel='',earthBoot={state:{}}
 let paused=false
 const family=t=>t===1?'Birds':'Mammals'
 `+aimingCode+source('makings')+source('field-items'))(env,s,fieldcraft,alpine,()=>{},storage)
at(place.bay,0,.96)
storage.setItem(loose,JSON.stringify({items:[{id:0,type:0,kind:2,scale:1,x:p.x,y:p.y+1.2,z:s.feet,yaw:0}]}))
field()
const populate=()=>env.fieldItems.populate(m,[],p.x,p.y,()=>{})
populate()
assert(env.fieldItems.use())
assert(c.canThrow)
s.tilt=0
assert(c.throw())
step(.1)
c=load();field();populate()
step(3)
const rows=JSON.parse(storage.getItem(loose)).items
assert.equal(rows.length,1)
assert(!rows[0].cargo&&rows[0].y>p.y+1.5)
assert.equal(c.items('shelf').length+JSON.parse(data.get('perigee.cargo.v1')).items.length,80)
console.log('Loose field object retains identity after flight and reload')
// Let go: the thing keeps the speed of the hand and does not return.
const only=()=>JSON.parse(storage.getItem(loose)).items[0]
const glide=(east,turn=0)=>{for(let i=0;i<20;i++){s.time+=1/60;p.x+=east/60;s.yaw+=turn/60;s.east=east;frame(0);populate()}}
for(const [east,turn,leave] of [[0,0,'back'],[4,0,'back'],[0,3,'back'],[4,0,'ride']]){
 at(place.bay,0,.96)
 storage.setItem(loose,JSON.stringify({items:[{id:0,type:0,kind:2,scale:1,x:p.x,y:p.y+1.2,z:s.feet,yaw:0}]}))
 c=load();field();populate()
 const from=p.y+1.2
 assert(env.fieldItems.use());s.tilt=.3;game.kit.handVelocity();glide(east,turn)
 assert(env.fieldItems.holding)
 const hand=[p.x+.62*Math.sin(s.yaw),p.y+.62*Math.cos(s.yaw)],yaw=s.yaw
 if(leave==='back')assert(env.fieldItems.letGo())
 else{s.rover={};populate();s.rover=null}
 assert(!env.fieldItems.holding,leave);Object.assign(s,{east:0})
 step(4)
 const o=only(),d=[o.x-hand[0],o.y-hand[1]]
 assert(!o.cargo,'at rest')
 if(!east&&!turn)assert(Math.hypot(...d)<.1&&Math.abs(o.y-from)>.3,'drops from the hand')
 else assert((turn?d[0]*Math.cos(yaw)-d[1]*Math.sin(yaw):d[0])>.5,leave+' '+d)
}
// Groceries too.
{
 at(place.shelves[c.items('shelf')[0]]);const id=c.items('shelf')[0]
 assert(c.use());step();at(place.bay);s.tilt=.2
 assert(!c.letGo.length&&c.letGo());assert.equal(c.holding,null);step(3)
 assert.equal(locate(id).place,'ground');assert(!c.letGo(),'empty hands')
}
console.log('Rocks and groceries drop or fly on when let go')
// Existing timber dynamics own mass, impact, rolling, rest and persistence.
game.at(0,-36)
Object.assign(s,{yaw:0,tilt:0,feet:0})
game.kit.goods.beam={len:1.2,r:.12,bark:0x70432a,world:''}
assert(c.canThrow)
assert(c.throw())
assert(!game.kit.goods.beam)
for(let i=0;i<10;i++)frame(1/30)
assert(stems[1]>-34.97)
assert(stems[2]>.12)
game.kit.flush()
assert(data.has('pg10:solo'))
console.log('Thrown beam transfers into rigid timber dynamics and journal')
