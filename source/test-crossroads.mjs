// Bikini lagoon: the atoll, the 1946 fleet at anchor, the burst that tosses
// and sinks it, and the clock at the firing post that runs it all.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {m} from './earth-fixture.mjs'
const js=name=>read('public/'+name+'.js','utf8')
const site=[...new Float64Array(m.memory.buffer,m.crossroadsSite(),6)],[px,py,pz,bx,by,ships]=site
const ship=n=>[...new Float64Array(m.memory.buffer,m.fleetShip(n),8)]
const all=()=>Array.from({length:ships},(_,n)=>ship(n))
m.fleetClock(-1,0)

// The place: dry sand for the post, deep water for every anchorage.
const wet=(x,y)=>m.waterDepth(x,y)>1
assert(pz>1.5&&pz<9,'the post stands on the beach')
assert.equal(m.waterDepth(px,py),0)
assert.equal(ships,28)
assert(wet(bx,by+45))
const range=q=>Math.hypot(q[0]-bx,q[1]-by),toPost=Math.hypot(px-bx,py-by)
assert(toPost>1500&&toPost<3200,'near enough to watch')
for(const [n,q] of all().entries()){
 for(const a of [-45,45])assert(wet(q[0]-a*Math.sin(q[3]),q[1]+a*Math.cos(q[3])),'ship '+n+' is afloat')
 assert(q.slice(2,3).concat(q[4],q[5],q[6]).every(v=>v===0),'a calm fleet lies still')
 for(const [k,o] of all().entries())if(k>n)assert(Math.hypot(o[0]-q[0],o[1]-q[1])>70,`ships ${n} and ${k} keep clear`)
}
for(const [a,b] of [[0,0],[-3516,0],[bx-60000,by],[bx,by+30000]])assert.equal(m.fleetWave(a,b),0)

// A deck carries whoever stands on it. The sea beside it does not.
const carrier=all()[2],deck=carrier[2]+carrier[7]
assert(m.footing(carrier[0],carrier[1],deck+3)>deck-.1,'the carrier has a deck')
assert(m.footing(carrier[0]+300,carrier[1]+300,deck+3)<deck-3)

// The survey: 94 feet at 1,000 feet, 6 feet at 22,000. All of it settles.
let nearest=0,farthest=0,beach=0
for(let t=0;t<560;t+=.5){
 m.fleetClock(t,1)
 nearest=Math.max(nearest,m.fleetWave(bx+305,by));farthest=Math.max(farthest,m.fleetWave(bx-6700,by))
 beach=Math.max(beach,m.seaLine(px-40,py,0))
 for(const q of all())assert(q.every(Number.isFinite)&&Math.abs(q[5])<1.6&&q[2]<30&&q[2]>-60)
}
assert(nearest>9&&nearest<32,'a wall of water close by '+nearest);assert(farthest<2)
m.fleetClock(2,1);assert.equal(ship(0)[6],1,'the bomb ship is gone at once')
const lost=t=>{m.fleetClock(t,1);return all().filter(q=>q[6]||q[2]<-15).length}
assert(lost(30)>=2);assert.equal(lost(559),6);assert(lost(60)<=lost(300))
assert(Math.abs(m.fleetWave(px,py))<.1,'calm again')
m.fleetClock(-1,1);assert.equal(lost(-1),0,'and back at anchor')

// The volume and the plain picture use the same sizes.
Function(js('blast'))()
const shape=time=>blastModel.shape({sea:true,kind:2,r:300,time})
let last=shape(0)
for(let t=.05;t<blastModel.life({sea:true});t+=.25){
 const b=shape(t)
 assert(Object.values(b).every(v=>typeof v==='boolean'||Number.isFinite(v)),'finite at '+t)
 assert(b.surge>=last.surge&&b.fade<=last.fade);last=b
}
assert.equal(shape(560).fade,0);assert(last.surge<toPost-60,'the fog stops off the beach')
assert(shape(20).height>1700&&shape(20).crown>600);assert(shape(1.5).mistLeft>.9&&shape(6).mistLeft===0)
const plain=read('source/fleet-view.h','utf8')
for(const text of ['1850*(1-ebb(t/3.4f))','310*(1-ebb(t/.9f))','280+1130*(1-ebb(mx(0,t-7)/52))'])assert(plain.includes(text),text)

// The clock.
const said=[],sounds=[],hurt=[]
const s={walk:true,time:0,yaw:0,tilt:0,x:0,y:0,body:0}
let mesh=m
Object.assign(globalThis,{s,alpine:{local:q=>[q.x,q.y],hydro:()=>mesh,blastVolumes:true,warmBlasts(){}},notify:t=>said.push(t),
 trailSound:(...a)=>sounds.push(a),trail:{eventHit:n=>{hurt.push(n);return false}}})
Function(js('aiming')+js('crossroads'))()
const {crossroads}=globalThis,place=crossroads.places[0]
assert.equal(place.id,'bikini');assert(!wet(place.x,place.y))
const run=t=>{for(let i=0;i<t*20;i++)crossroads.step(s,.05)}
Object.assign(s,{x:place.x,y:place.y,yaw:place.yaw})
assert.equal(crossroads.use(s.x,s.y).label,'Set off the bomb','in reach on arrival')
s.yaw+=Math.PI;assert(!crossroads.use(s.x,s.y));s.yaw-=Math.PI;assert(!crossroads.use(s.x+9,s.y))
run(5);assert.equal(crossroads.phase,'calm','nothing starts by itself')
assert(Array.isArray(crossroads.press().at()));crossroads.press();assert.equal(crossroads.phase,'count','a double tap does not stop it');run(3)
assert.equal(crossroads.use(s.x,s.y).label,'Stop the countdown');crossroads.press();assert.equal(crossroads.phase,'calm');run(20);assert.equal(crossroads.phase,'calm')
crossroads.press();run(11.5);assert.equal(crossroads.phase,'count');assert.equal(crossroads.blasts().length,0);assert.equal(crossroads.age,-1)
run(1);assert.equal(crossroads.phase,'burst');assert.equal(crossroads.blasts().length,1)
// Light first. The sound needs its time to cross the lagoon.
const boom=()=>sounds.filter(a=>a[0]==='seaImpact').length,due=Math.hypot(s.x-bx,s.y-by)/343
run(due-1.2);assert.equal(boom(),0);run(1.4);assert.equal(boom(),1)
const [watch]=eventSources.filter(e=>e.id==='crossroads')
assert(watch.active());assert(watch.timing().left<560);assert(crossroads.report().left<560&&crossroads.report().x===bx)
assert(!crossroads.use(s.x,s.y),'nobody ends the show by jumping')
const at=crossroads.age;watch.hold(true);run(3);assert.equal(crossroads.age,at);watch.hold(false)
run(200);assert.equal(boom(),1);assert(sounds.some(a=>a[0]==='splash'),'waves reach the beach');assert.equal(hurt.length,0)
crossroads.step(s,86400);assert(!watch.active(),'it ends');assert(!crossroads.report());assert.equal(crossroads.blasts().length,0)
assert.equal(crossroads.phase,'burst');assert.equal(ship(1)[6],1,'the lost ships stay down')
assert.equal(crossroads.use(s.x,s.y).label,'Bring the fleet back');crossroads.press();assert.equal(ship(1)[6],0)
// Too close is too close, and leaving ends it.
crossroads.press();s.x=bx+400;s.y=by;run(15);assert(hurt.length===1&&hurt[0]>50)
s.x=0;s.y=0;run(.1);assert.equal(crossroads.phase,'calm')
s.body=1;assert.equal(crossroads.places.length,0);assert(!crossroads.use(px,py));s.body=0
console.log('crossroads: ok, first crest',nearest.toFixed(1)+' m, beach wash',beach.toFixed(1)+' m')
