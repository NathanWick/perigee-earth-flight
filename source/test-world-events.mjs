import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {m} from './earth-fixture.mjs'
const controls=new Map(),$=id=>{
 if(!controls.has(id))controls.set(id,{classList:{toggle(){}}})
 return controls.get(id)
}
const s={walk:true,third:true,jump:0,rain:0}
const poses=[]
const hydro=Object.create(m,{eventPose:{value:(...args)=>{poses.push(args);m.eventPose(...args)}}})
let next,quakes=0,hits=0,descended=0,changes=0
const api=Function('s','$','alpine','motionFx','trail','forge',`
 let firstPerson=false,room=''
 function trailSound(){}
 function notify(text){throw new Error(text)}
 ${readFileSync('public/world-events.js','utf8')}
 return globalThis.worldEvents
`)(s,$,{height:()=>m.terrainLevel(...next),local:()=>next,hydro:()=>hydro},
 {epicentre(){quakes++}},{eventHit(){hits++}},{godEdit(x,y,r,op){changes++;return m.edit(x,y,r,op)}})
const select=()=> $('eventName').onclick()
const speed=()=> $('eventSpeed').onclick()
const reset=()=>{api.stop();m.resetWorld();m.liveFlow(1);api.setup(true)}
const dry=[415,0],sea=[-1100000,0]
function choose(site=dry,d=40){
 next=[site[0],site[1]-d];s.third=true
 const before=descended
 const point=xy=>api.pick(xy,assert.fail,()=>descended++)
 point(site)
 assert(api.locked&&!api.active)
 assert.equal(descended,before)
 point(next)
 assert(!api.active)
 assert.equal(descended,before+1)
 api.arrival()
 assert(api.active&&!s.third&&Number.isFinite(s.yaw)&&Number.isFinite(s.tilt))
}
const advance=dt=>api.step(s,dt)
let depth
for(const rate of [1,2,4]){
 reset();choose()
 const start=m.terrainLevel(...dry)
 const prior=changes
 assert.equal(Math.round(poses.at(-1)[9]),110000)
 advance(6/rate)
 const middle=poses.at(-1)[9]
 assert(middle>500&&middle<110000)
 advance(5.99/rate)
 assert(poses.at(-1)[9]<middle&&poses.at(-1)[9]>0)
 assert.equal(changes,prior)
 assert.equal(m.terrainLevel(...dry),start)
 assert(Number.isFinite(s.tilt))
 advance(.02/rate)
 const floor=m.terrainLevel(...dry)
 assert(floor<start-5)
 if(depth!==undefined)assert.equal(floor,depth)
 depth=floor
 advance(5/rate);assert.equal(hits,0);assert.equal(changes,prior+1)
 speed()
}
reset();choose(dry,1000);const zBefore=m.terrainLevel(...dry);advance(1)
assert(Math.abs(poses.at(-1)[9]-93000)<.01)
s.yaw+=.4
const manual=s.yaw
advance(1);assert.equal(s.yaw,manual)
advance(4.48);assert(m.terrainLevel(...dry)<zBefore)
speed()
reset();choose(sea,85);advance(12.01)
assert(m.waterWork()>0)
for(let i=0;i<35;i++)m.flowStep(.1)
assert(Math.abs(m.surgeVolume())<.1)
reset();select();$('eventHarm').onclick()
choose();advance(2.6);advance(.3);advance(.3);assert.equal(hits,1)
reset();$('eventHarm').onclick();select();choose()
const z=m.terrainLevel(...dry)
advance(2.7);assert(m.terrainLevel(...dry)>z)
reset();select();choose()
const old=changes
advance(2.8);advance(1);advance(2);assert.equal(changes,old+2)
s.rain=1;assert.throws(()=>advance(1),/Rain/);assert(!api.active);s.rain=0
reset();select()
api.pick(dry,txt=>assert.match(txt,/water/),assert.fail)
assert(!api.locked)
choose(sea);advance(2.55);assert(m.waterWork()>0)
reset();select();choose();advance(2.65);const first=s.eventStorm.v
advance(.1);assert(s.eventStorm.v<first);assert.equal(s.eventStorm.power,3)
reset();assert(!s.eventStorm)
select();choose();advance(2.55);assert.equal(quakes,1)
advance(25);assert(!api.active&&$('eventLive').hidden)
reset();select();const saved=changes
api.pick(dry,assert.fail,assert.fail);api.pad({1:true},assert.fail)
assert(!api.locked);api.arrival();advance(10);assert.equal(changes,saved)
choose();s.walk=false;advance(10);assert(!api.active);assert.equal(saved,changes)
console.log('Event timing, lookout, intensity, safe mode, damage, sea impact, weather, quake and cancellation passed')
reset();s.walk=true
const previous=$('eventName').textContent,force=$('eventForce').textContent
api.pad({15:true},assert.fail);assert.notEqual($('eventName').textContent,previous)
api.pad({14:true},assert.fail);assert.equal($('eventName').textContent,previous)
api.pad({12:true},assert.fail);assert.notEqual($('eventForce').textContent,force)
api.pad({13:true},assert.fail);assert.equal($('eventForce').textContent,force)
choose()
api.pick(dry,assert.fail,assert.fail)
assert(api.locked&&!api.active,'new lookout replaces a frozen previous event')
api.pad({1:true},assert.fail)
choose();api.pad({3:true},assert.fail)
assert(!api.active&&!api.locked)
