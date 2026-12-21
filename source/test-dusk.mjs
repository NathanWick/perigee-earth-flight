import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
const code=['astronomy.min','sky-time','physics','universe','sunset'].map(n=>read('public/'+n+'.js','utf8')).join('\n')
Function('window','self','module','exports','require','assert','const handlers={};'+code+`
let s=initial()
assert(skyRules.dayLock)
skyRules.set(s,'dayLock',false,true)
function manual(){}
function notify(){}
for(const lat of [HOME_LAT,-30*RAD,0]){
 s=initial()
 setGeo(s,lat,HOME_LON,0,3200)
 s.vel=[0,0,0];s.v=0
 const time=sunset.next(s,Date.UTC(2026,11,16))
 assert(Number.isFinite(time))
 skyTime.set(time,1,false)
 sunset.start()
 assert(s.duskCruise)
 const still={...s},alt=q=>Math.asin(dot(daylight(q).sun,unit(q.pos)))
 const before=alt(s)
 assert(Math.abs(before+Math.acos(R/(R+s.h)))<.0046)
 let error=0
 for(let i=0;i<1200;i++){
  sunset.track(s);fly(s,1,{});skyTime.update(1)
  error=Math.max(error,Math.abs(alt(s)-before))
 }
 console.log('20 min solar cruise, latitude',lat/RAD,'max elevation change',error/RAD,'deg vs stationary',(before-alt(still))/RAD,'deg')
 assert(error<.0002&&before-alt(still)>.04&&s.lon<HOME_LON-.07)
 fly(s,.1,{side:1});assert(!s.duskCruise)
}
`)(globalThis,globalThis,undefined,undefined,undefined,assert)
const orbit=['physics','universe'].map(n=>read('public/'+n+'.js','utf8')).join('\n')
Function('assert',orbit+`
for(const id of [0,1,2,3,4,101,102,103]){
 const q=initial();q.body=id
 const [radius,gm]=well(id),ap=radius+q.h
 q.v=orbitalSpeed(q);q.vel=mul(q.nose,q.v);q.coast=true
 fly(q,90,{})
 assert(Math.abs(q.h-START)<.001)
 const v0=q.v
 assert(deorbit(q)&&q.v<v0)
 const energy=q.v**2/2-gm/ap,momentum=q.v*ap
 const eccentricity=Math.sqrt(1+2*energy*momentum**2/gm**2)
 const peri=-gm*(1-eccentricity)/(2*energy)
 assert(Math.abs(peri-.72*radius)<.005)
 fly(q,3,{})
 assert(q.free&&q.h<START-1000&&dot(q.vel,unit(q.pos))<0)
 const err=(q.v**2/2-gm/(radius+q.h))/energy-1
 assert(Math.abs(err)<1e-8)
 q.hold=true;q.fallFast=false;fly(q,2,{})
 const h1=q.h
 fly(q,1,{});assert.equal(q.h,h1)
 console.log(titleOf(id),'g',localGravity(id).toFixed(3),'height after 240s then hold',Math.round(q.h))
}
const q=initial()
q.coast=true;deorbit(q)
for(let i=0;i<3000&&!q.landed;i++)fly(q,.1,{})
assert(q.landed&&!q.auto&&!q.fallFast)
console.log('Unpowered Earth touchdown',q.contactSpeed,'m/s after',q.time,'s')
const p=initial()
p.vel=[0,0,0];p.v=0
fly(p,12,{})
const fall=dot(p.vel,unit(p.pos))
fly(p,1.5,{side:1})
assert(dot(p.vel,unit(p.pos))<fall)
`)(assert)
