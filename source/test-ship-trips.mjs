import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
// The ship takes itself somewhere, at a pace worth watching, with nobody at
// the helm.
const run=Function('assert',['physics','universe','cabin','ship-trips'].map(n=>readFileSync('public/'+n+'.js','utf8')).join('\n')+`
let s=home(),firstPerson=true,keys={},drag,joyX,joyY,flightTap,pad={using:false},said=''
const flightDeck={launchClear:()=>true,advance(){}}
function notify(text){said=text}
function releaseSteering(){}
const idle={side:0,forward:0,turn:0,pitch:0},cabin=globalThis.shipCabin,trips=globalThis.shipTrips
const start=()=>{s=home();board(s);setGeo(s,HOME_LAT,HOME_LON,0,0);s.landed=true}
assert(!trips.go(s,{name:'Paris',lat:48.86*RAD,lon:2.35*RAD}),'Someone on foot flew off')
const places=[['Next hill',HOME_LAT+4000/R,HOME_LON],['Grand Canyon',36.06*RAD,-112.14*RAD],['Paris',48.86*RAD,2.35*RAD],['Sydney',-33.86*RAD,151.2*RAD],['North Pole',89.99*RAD,0]]
for(const [name,lat,lon] of places){
 start()
 assert(trips.go(s,{name,lat,lon}),said)
 const far=trips.range(s,lat,lon)
 cabin.toggle()
 assert(cabin.active&&s.scenic,'Walking about ended the trip')
 let top=0,fast=0,spin=0,clock=0,last=s.yaw,was=s.pos,jolt=0,v=0
 while(s.scenic&&clock<3000){
  fly(s,1/30,cabin.step({...idle,forward:Math.sin(clock)},1/30));clock+=1/30
  assert(s.pos.every(Number.isFinite)&&s.h>=0)
  assert(cabin.active,'The cabin closed at '+clock)
  const moved=length3(add(unit(s.pos),unit(was),-1))*R*30
  if(s.h>300)fast=Math.max(fast,moved/s.h)
  if(Math.abs(s.lat)<1.4)spin=Math.max(spin,Math.abs(Math.atan2(Math.sin(s.yaw-last),Math.cos(s.yaw-last)))*30)
  jolt=Math.max(jolt,Math.abs(s.v-v)*30/(s.h+60));v=s.v
  top=Math.max(top,s.h);last=s.yaw;was=s.pos
 }
 const miss=trips.range(s,lat,lon)
 console.log(name.padEnd(13),(far/1000).toFixed(0)+' km',(top/1000).toFixed(0)+' km up',clock.toFixed(0)+' s','miss',miss.toFixed(2),'ground',fast.toFixed(4),'turn',spin.toFixed(2),'jolt',jolt.toFixed(3))
 assert(!s.scenic&&miss<1,'Missed '+name)
 assert(Math.abs(s.h-450)<1&&s.v===0&&s.hold,'Did not stop above '+name)
 assert(fast<.0052,'The ground rushed past')
 assert(clock>60&&clock<900,name+' took '+clock)
 assert(spin<.5&&jolt<.6)
 // It stays there.
 for(let i=0;i<60;i++)fly(s,1/30,cabin.step(idle,1/30))
 assert(trips.range(s,lat,lon)<1&&Math.abs(s.h-450)<1)
}
// Once around, back to the start.
start();const lat0=s.lat,lon0=s.lon
trips.go(s,{name:'Around the Earth',round:true})
let clock=0;const seen=new Set
while(s.scenic&&clock<3000){fly(s,1/20,idle);clock+=.05;seen.add(Math.round(s.lon*4))}
console.log('Around the Earth',clock.toFixed(0)+' s')
assert(trips.range(s,lat0,lon0)<1&&seen.size>20&&clock<1500)
// Looking about keeps the trip. Thrust, coasting and hovering end it.
for(const [act,free] of [[()=>fly(s,.1,{...idle,forward:1})],[()=>{cabin.toggle();cabin.hover()}],[()=>{cabin.toggle();cabin.coast();fly(s,.1,cabin.step(idle,.1))},true],[()=>{trips.stop();assert(s.v>100&&s.v<11000,'A ship this high drifts on')}]]){
 start();trips.go(s,{name:'Paris',lat:48.86*RAD,lon:2.35*RAD})
 for(let i=0;i<2400;i++)fly(s,1/20,idle)
 fly(s,.1,{...idle,turn:1,pitch:.2});assert(s.scenic)
 const h=s.h;act();assert(!s.scenic,'Still going after '+act)
 assert(!!s.free===!!free&&Math.abs(s.h-h)<h*.1)
 if(cabin.active)cabin.toggle()
}
// The button that picked the place is still down for a moment.
start();trips.go(s,{name:'Paris',lat:48.86*RAD,lon:2.35*RAD})
fly(s,.2,{...idle,lift:1});assert(s.scenic);fly(s,.1,idle);fly(s,.1,{...idle,lift:1});assert(!s.scenic)
// Set off from the cabin of a flying ship.
start();s.landed=false;setGeo(s,.3,.3,2,90000);s.hold=true;cabin.toggle()
assert(trips.go(s,{name:'Paris',lat:48.86*RAD,lon:2.35*RAD})&&cabin.active)
fly(s,1,cabin.step(idle,.1));assert(s.scenic&&Math.abs(s.h-90000)<900)
s.body=1;fly(s,.1,idle);assert(!s.scenic)
assert.equal(trips.refusal(s),'Fly back to Earth first')
`)
run(assert)
console.log('Ship trips passed')
