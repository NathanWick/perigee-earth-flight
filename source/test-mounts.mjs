// Climbing on things: one way for a barge, a truck, a person and a roof.
import {aimingCode} from './aiming-fixture.mjs'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=n=>readFileSync('public/'+n+'.js','utf8')
const s={walk:true,body:0,x:0,y:0,yaw:0,tilt:0,jump:0,third:false,lat:0,lon:0}
let gone=false,heading=0,car={rover:{kind:'buggy',z:0}},notes=[],roof=20
const dragon={x:0,y:30,z:0,h:14,r:8,reach:42,name:'Barge'},person={id:'mira',x:3,y:0,z:0,h:1.8,r:.4,mass:75}
const mesh={footing:()=>0,ceiling:()=>1e4,elevation:(x,y)=>x>50?roof:0,terrainLevel:()=>0,solidHit:()=>0}
const env={s,R:1,HOME_LAT:0,HOME_LON:0,mix:(a,b,t)=>a+(b-a)*t,sat:n=>Math.max(0,Math.min(1,n)),jumpSpeed:4.4,
 setGeo(q,lat,lon,yaw){q.y=lat;q.x=lon;q.yaw=yaw},notify:t=>notes.push(t),
 alpine:{local:()=>[s.x,s.y],height:()=>s.feet??0,hydro:()=>mesh},
 trail:{people:()=>[]},characters:{find:()=>null,name:()=>'Mira'},companions:{},
 buggy:{specs:{buggy:{mass:3100}},label:()=>'Truck',bodies:(x,y,r)=>Math.hypot(9-x,y)<r?[{rig:car,x:9,y:0,z:0,h:3,r:3}]:[],
  seats:o=>o.rig===car||o.rig===s?[['Roof',2],['Hood',1]].map(([name,z])=>({name,lens:.5,yaw:heading,at:[9,0,z]})):[]},
 fieldcraft:{inspect:()=>s.x>40?{i:51,j:s.y,z:5}:null}}
let resident=[]
const world={groundId:0,civic:{dragonHosts:()=>resident,dragonBeast:()=>({id:7,type:139,scale:10,home:{x:0,y:30}})}}
world.things=null
const {things,mounts}=Function('globalThis',...Object.keys(env),
 ['wild','lives','kinds','things'].map(read).join('\n')+';const things=globalThis.things;'+aimingCode+read('mounts')+';return {things,mounts:globalThis.mounts}')(world,...Object.values(env))
// Something large that carries its passengers and moves under them.
things.define('barge',{hosts:()=>gone?[]:[dragon],seats:()=>gone?[]:[{name:'Head',yaw:heading,at:[0,24,12]},{name:'Back',yaw:heading,at:[0,32,7]}]})
env.trail.people=()=>[{...person,kind:3}]
const go=(seconds,input={})=>{for(let t=0;t<seconds;t+=1/120)mounts.ride(1/120,input)}
const near=(a,b,e=.02)=>assert(Math.abs(a-b)<e,a+' is not '+b)

// Out of reach, behind, and then in front.
s.y=-30;assert.equal(mounts.target(),null,'too far');s.y=0;s.yaw=Math.PI;assert.equal(mounts.target(),null,'behind')
s.yaw=0;assert.equal(mounts.target().name,'Barge')
s.tilt=1;assert.equal(mounts.target(),null,'looking at the ground');s.tilt=0
assert(mounts.press());assert(mounts.active&&s.climb.hand)
go(.2);assert(s.feet>0&&s.y>0&&s.y<24,'moves over instead of jumping there')
go(3);near(s.y,24);near(s.feet,12);assert(mounts.rig.settle===1&&s.climb.eye<1)
// It turns with the view of its passenger, who can still look around.
s.yaw=.5;go(.05);heading=.3;go(.05);near(s.yaw,.8)
go(1,{look:.1});near(s.yaw,1,.03)
mounts.key('Backquote');go(3);near(s.y,32);near(s.feet,7);assert(/Back/.test(notes.at(-1)))
// A jump leaves with upward speed, from that height.
mounts.key('Space');assert(!mounts.active&&s.climb===null);near(s.jump,7);assert(s.jv>0)
// Blown up under its passenger.
Object.assign(s,{y:0,yaw:0,tilt:0,jump:0,jv:0,falling:false});assert(mounts.press());go(3);gone=true;go(.02)
assert(!mounts.active&&s.falling&&s.jump>11);gone=false

// A person and a truck keep their own button, so they are only offered on request.
Object.assign(s,{x:0,y:0,yaw:Math.PI/2,jump:0,falling:false,feet:undefined})
assert.equal(mounts.target(),null);assert.equal(mounts.target(true).kind,'person')
assert(mounts.press(true));go(2);near(s.x,3);near(s.feet,1.8*.84)
person.x=4;go(.05);near(s.x,4);person.x=4.5;go(.05);near(s.x,4.5)
mounts.off();assert(!s.climb&&Math.hypot(s.x-4.5,s.y)>.9,'steps down beside')
Object.assign(s,{x:4.9,y:0,yaw:Math.PI/2,jump:0,feet:undefined,falling:false});person.x=-50
assert.equal(mounts.target(true).name,'Truck');assert(mounts.press(true));go(2);near(s.feet,2)
mounts.off();s.jump=0;s.falling=false

// A wall leads to its roof, until the roof goes.
Object.assign(s,{x:45,y:0,yaw:Math.PI/2,feet:undefined});assert.equal(mounts.target(true).kind,'solid')
assert(mounts.press(true));go(3);near(s.feet,20);roof=3;go(.02);assert(!mounts.active);roof=20

// Nothing starts in a seat, in the air of a trip or off Earth.
Object.assign(s,{x:0,y:0,yaw:0,jump:0,falling:false,feet:undefined})
for(const k of ['rover','riding','trip','swim','exitHop']){s[k]=true;assert.equal(mounts.target(true),null,k);delete s[k]}
s.body=1;assert.equal(mounts.target(true),null);s.body=0

// The camera button goes round chase, driver and each place on the vehicle.
s.rover={kind:'buggy'};s.third=true;const seen=[]
for(let i=0;i<5;i++){assert(mounts.camera());seen.push(s.third?'chase':s.rover.lens??'driver')}
assert.deepEqual(seen,['driver',0,1,'chase','driver'])
mounts.camera();assert.deepEqual(mounts.lens(s,1.5),[9,0,1])
s.rover.sub=true;assert.equal(mounts.camera(),false)
assert(things.kinds().includes('titan'))
// The city's dragon is ridden like any other animal, not sat on.
{
 let asked;env.companions.ride=r=>{asked=r;s.riding={animal:r}}
 mounts.off?.();delete s.climb;gone=true;resident=[{x:0,y:30,z:0,h:14,r:8,reach:42,name:'City dragon'}]
 Object.assign(s,{x:0,y:0,yaw:0,tilt:0,feet:0,jump:0,third:false,rover:undefined,wings:false,falling:false})
 assert.equal(mounts.target().name,'City dragon');assert(mounts.press())
 assert.equal(asked.type,139);assert(asked.home);assert(!s.climb);delete s.riding
}
console.log('Barge, dragon, person, truck and roof mounted, followed, left and lost, and driving cameras passed')
