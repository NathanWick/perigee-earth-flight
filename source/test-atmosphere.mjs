// Exercise real atmospheric sources, routing, material and water in isolation.
import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
import {m} from './earth-fixture.mjs'
const code=['climate','matter','layers','atmosphere'].map(n=>read('public/'+n+'.js','utf8')).join('\n')
const load=Function('globalThis','skyTime','skyRules',code+'\nreturn globalThis.atmosphere')
const files=new Map(),store={localStorage:{getItem:k=>files.get(k),setItem:(k,v)=>files.set(k,v)}}
const sky={utc:Date.UTC(2025,0,1),speed:1},rules={calm:true}
let air=load(store,sky,rules)
const step=dt=>{sky.utc+=dt*1000;air.step(dt,null,m)}
const near=(a,b,tol=1e-6)=>assert(Math.abs(a-b)<tol,a+' != '+b)
const balance=()=>{
 const {clouds,caps,totals:t}=air.state()
 const sum=(a,k)=>a.reduce((n,c)=>n+c[k],0)
 near(t.evaporated+t.entrained,t.river+t.soil+t.sea+t.dissipated+sum(caps,'amount')+sum(clouds,'water'))
 near(t.emitted,sum(clouds,'dust')+t.dispersed+t.washed+air.state().settled)
 near(t.snow-t.melt,sum(caps,'amount'))
 near(t.rain+t.melt,t.river+t.soil+t.sea)
}
function over(x,y){
 // Back out the wind at the storm birth point so that the first
 // discharge falls over the test river, independently of latitude.
 let u=x,v=y
 for(let i=0;i<5;i++){
  const [e,n]=air.wind(u,v)
  u=x-e*264;v=y-n*264
 }
 air.emit('tornado',u,v,0,860,5)
 step(264)
 const c=air.state().clouds.at(-1)
 near(c.x,x,.01);near(c.y,y,.01)
 assert(air.rain(x,y)>.5)
}
for(const [x,y] of [[-18037,13617],[470234,902396]]){
 // Winter and summer separately exercise lowland and tributary routes.
 sky.utc=Date.UTC(2025,6,1)
 const d=m.waterDepth(x,y),z=m.terrainLevel(x,y)
 over(x,y);step(100)
 assert(m.waterDepth(x,y)>d+.001)
 near(m.terrainLevel(x,y)-z,m.waterDepth(x,y)-d,.0001)
 step(1800)
 near(d,m.waterDepth(x,y));assert(!air.state().layers.wave)
 balance()
}
sky.utc=Date.UTC(2025,0,1)
const [x,y]=[13745757,2276811]
over(x,y)
assert(air.snow(x,y)>.025)
near(air.snow(x,y),m.snowDepth(x,y),.0001)
air.emit('smoke',x,y,0,240,3)
air.emit('ash',x,y,0,350,5)
air.emit('fallout',x,y,0,400,4)
step(100)
const mid=air.state()
assert(mid.totals.washed>0)
balance()
air.save()
air=load(store,sky,rules)
assert.deepEqual(air.state(),mid)
step(7200)
assert.equal(air.state().deposits.length,12)
const patch=air.state().deposits[0]
assert(m.ashCover(patch.x,patch.y)>0&&air.state().settled>0)
balance()
assert.equal(air.state().clouds.length,0)
assert(air.snow(x,y)>.025)
const ended=air.state().totals.ended
step(185*86400)
assert.equal(m.ashCover(patch.x,patch.y),0)
assert.equal(m.snowDepth(x,y),0)
assert(air.state().totals.melt>0)
assert.equal(air.state().totals.ended,ended)
balance()
const n=air.state().totals.ended
step(3600)
assert.equal(air.state().totals.ended,n)
// A wet air mass can scrub smoke below the visibility threshold well
// before its dry lifetime. No inactive plume should remain in the queue.
const fire={x:36,y:138,z:4,power:5,r:500}
const before=air.state().totals.emitted
for(const band of [1,2,3,3,4,5,6])air.burn(fire,'forest',band)
near(air.state().totals.emitted-before,180)
assert.equal(air.state().clouds.length,1)
assert(air.state().clouds[0].life>1200&&air.state().clouds[0].life<=1800)
air.emit('front',36,138,4,50000,5)
step(1200)
assert(!air.state().clouds.some(c=>c.id===fire.smoking))
balance()
step(1500)
air.burn({x:36,y:138,z:4,power:.09,r:30},'bush',6)
assert(air.state().clouds[0].life<400)
step(400)
assert.equal(air.state().clouds.length,0)
balance()

// A moving vortex draws real aerosol from the lower plume. The donor,
// not the emitter, pays the mass. Surface water and the storm's own
// precipitation budget must be identical after this exchange.
const site=[1050,0],ground=m.terrainLevel(...site)
const quiet={smoke:0,ash:0,fallout:0}
const smoke=air.emit('smoke',...site,ground,110,3,'burn')
air.emit('ash',...site,ground,110,3)
air.emit('fallout',...site,ground,137,3,null,undefined,true)
air.emit('tornado',...site,ground,650,3)
const source=()=>air.state().clouds.filter(c=>!c.loft)
const lifted=()=>air.state().clouds.filter(c=>c.loft)
const prior=structuredClone(source()),emitted=air.state().totals.emitted
assert.deepEqual(air.entrain(...site,3,0),quiet)
assert.deepEqual(air.entrain(-800,-5000,3,.1),quiet)
assert.deepEqual(source(),prior)
assert.equal(lifted().length,0)
air.save()
const singleStep=load(store,sky,rules)
singleStep.entrain(...site,3,1)
const impulse=air.entrain(...site,3,.1)
assert(Object.values(impulse).every(v=>v>0&&v<=1))
for(let i=0;i<9;i++)air.entrain(...site,3,.1)
assert.equal(lifted().length,3)
for(const donor of source()){
 const original=prior.find(c=>c.id===donor.id)
 if(donor.kind==='tornado'){assert.deepEqual(donor,original);continue}
 const packet=lifted().find(c=>c.loft===donor.id)
 near(packet.dust,original.dust-donor.dust)
 near(donor.dust,singleStep.state().clouds.find(c=>c.id===donor.id).dust)
 assert.equal(donor.water,original.water)
 assert.equal(packet.water,0)
 assert.equal(packet.kind,original.kind)
}
assert.equal(air.state().totals.emitted,emitted)
balance()
const caught=air.state()
air.save();air=load(store,sky,rules)
assert.deepEqual(air.state(),caught)
const parcel=lifted()[0],origin=parcel.x
step(2)
near(parcel.x,origin+2*parcel.vx)
air.cancel('burn')
assert(!air.state().clouds.some(c=>c.id===smoke||c.loft===smoke))
balance()
// Fallout still has an accessible stem after the initial bomb camera
// ends. The rising cap far above it cannot be harvested at ground level.
step(65)
assert.equal(lifted().length,0)
const fallout=source().find(c=>c.kind==='fallout')
assert(fallout.z>2000)
assert.deepEqual(air.entrain(fallout.x+.8*fallout.r,fallout.y,5,.1),quiet)
assert(air.entrain(...site,4,.1).fallout>0)
step(160)
assert.deepEqual(air.entrain(...site,4,.1),quiet)
assert.equal(lifted().length,0)
step(7200);balance()
// Already airborne material, with no contact in height, stays aloft.
air.emit('smoke',...site,ground+5000,110,3)
assert.deepEqual(air.entrain(...site,5,2),quiet)
step(7200);balance()
console.log('Tornado aerosol pickup, advection, reload, decay, height and water isolation passed')
rules.calm=false
step(1)
assert(air.state().clouds.some(c=>c.kind==='ocean'))
assert(air.state().totals.evaporated>0)
for(let i=0;i<75;i++)air.emit('smoke',x+i*12,y,0,70,1)
assert.equal(air.state().clouds.filter(c=>c.kind==='smoke').length,16,'twelve, and four on their way out')
for(let i=0;i<75;i++)air.emit('front',x+i*12,y,0,70,1)
assert.equal(air.state().clouds.length,48)
const full=structuredClone(air.state())
assert.deepEqual(air.entrain(x+720,y,5,1),quiet)
assert.deepEqual(air.state(),full)
balance()
step(3652*86400)
assert(air.state().clouds.every(c=>c.kind==='ocean'&&c.age<c.life))
assert(air.valid(air.state()))
assert(!air.valid({...air.state(),caps:[{}]}))
balance()
console.log('Wind, atmospheric transport, river response, snow storage and melt, reload, jumps and mass balances passed')

const systems=load({},sky,{calm:false})
systems.step(1,{lat:.43,lon:1,climate:4},m)
const storm=systems.state().clouds.find(c=>c.family==='Cumulonimbus')
assert(storm&&storm.water>0)
systems.emit('smoke',100,0,0,240,3,'meteor')
systems.emit('fallout',100,0,0,240,3)
systems.step(60,null,m)
const [impact,blast]=systems.state().clouds.slice(-2)
assert.equal(impact.family,'Meteor smoke')
assert.equal(blast.family,'Blast plume')
assert(blast.life<=1800&&blast.z>impact.z)
for(const c of [impact,blast])assert(c.z>c.z0&&c.r>c.r0&&c.x!==c.x0&&!c.water)
console.log('Thunderstorm water, meteor smoke and blast dispersion passed')

// Water lost to the ground rises again as a rain cloud over the same place,
// and every litre is in the soil, in the air or has rained.
{
 const sky2={utc:Date.UTC(2025,6,1),speed:1},files2=new Map()
 const store2={localStorage:{getItem:k=>files2.get(k),setItem:(k,v)=>files2.set(k,v)}}
 let drunk=900
 const world=Object.create(m);Object.defineProperty(world,'floodAbsorbed',{value:()=>drunk});Object.defineProperty(world,'floodSoaking',{value:()=>0})
 let sky3=load(store2,sky2,{calm:false})
 const pass=(n,dt=10)=>{for(let i=0;i<n;i++){sky2.utc+=dt*1000;sky3.step(dt,{lat:33.31*Math.PI/180,lon:-111.7462*Math.PI/180},world)}}
 pass(5);assert(!sky3.state().layers.spring&&!sky3.state().seep,'an older world does not get a cloud for water it lost long ago')
 drunk+=600;pass(1)
 near(sky3.state().seep.water,600,1e-6)
 pass(120)
 const cloud=sky3.state().clouds.find(c=>c.source==='soil')
 assert(cloud&&cloud.mass>=60&&Math.hypot(cloud.x0,cloud.y0)<1,'a cloud rises over the wet ground')
 const born=()=>sky3.state().clouds.filter(c=>c.source==='soil').reduce((n,c)=>n+c.mass,0)
 assert(born()<=600,'never more than the ground drank')
 const rained=sky3.state().totals.rain+sky3.state().totals.snow
 pass(200);assert(sky3.state().totals.rain+sky3.state().totals.snow>rained+20,'and it rains out')
 assert(sky3.valid(sky3.state()))
 pass(6*360);assert(!sky3.state().layers.spring&&!sky3.state().clouds.some(c=>c.source==='soil'),'then it is over')
 console.log('Flood water sinks, rises, rains and is gone')
}

// Smoke is light while it is hot. Then it cools, sinks and spreads, and an
// explosion nearby blows it aside without adding or losing any.
{
 const sky4={utc:Date.UTC(2025,6,1),speed:1},files4=new Map(),host={localStorage:{getItem:k=>files4.get(k),setItem:(k,v)=>files4.set(k,v)}}
 let air=load(host,sky4,{calm:true})
 const pass=(n,dt=1)=>{for(let i=0;i<n;i++){sky4.utc+=dt*1000;air.step(dt,{lat:33.31*Math.PI/180,lon:-111.7462*Math.PI/180},m)}}
 air.emit('smoke',2000,0,300,400,5);pass(1)
 const c=()=>air.state().clouds.find(c=>c.kind==='smoke'),born=c().z
 pass(300);const high=c().z,wide=c().r
 pass(1300);assert(high>born+500&&c().z<high-300&&c().r>wide,'it climbs, then sinks and widens')
 const [x,y,dust]=[c().x0,c().y0,c().dust]
 host.shockwave={active:true,sweep:(x,y,h,dt)=>[30*dt,-10*dt]};pass(2);host.shockwave.active=false;pass(3)
 assert(Math.abs(c().x0-x-60)<1e-3&&Math.abs(c().y0-y+20)<1e-3&&c().dust===dust&&air.valid(air.state()),'blown aside, all of it')
 // A hard wind also tears it. What is gone is booked as dispersed.
 const r0=c().r0,spent=air.state().totals.dispersed
 host.shockwave={active:true,sweep:()=>[0,0,.2]};pass(3);host.shockwave.active=false
 assert(Math.abs(c().dust*c().r0**2-dust*r0**2)<1e-3*dust*r0**2&&c().r0>1.15*r0&&Math.abs(air.state().totals.dispersed-spent-(dust-c().dust))<1e-6&&air.valid(air.state()),'thinned and spread: '+c().dust/dust)
 console.log('Smoke that sinks and is blown aside passed')
}
