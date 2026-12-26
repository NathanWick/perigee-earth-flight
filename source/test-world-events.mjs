import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {m} from './earth-fixture.mjs'
const controls=new Map(),$=id=>{
 if(!controls.has(id))controls.set(id,{classList:{toggle(){}}})
 return controls.get(id)
}
const s={walk:true,third:true,jump:0,rain:0}
const air=Function('globalThis','skyRules',readFileSync('public/matter.js','utf8')+'\n'+readFileSync('public/layers.js','utf8')+'\n'+readFileSync('public/atmosphere.js','utf8')+'\nreturn globalThis.atmosphere')({}, {calm:true})
globalThis.atmosphere=air
const poses=[],extras=[],sounds=[],craters=[],planes=[]
const craft={timberNear:()=>false}
let raised=-Infinity
const hydro=Object.create(m,{footing:{value:(x,y,z)=>Math.max(raised,m.footing(x,y,z))},eventPlane:{value:(...args)=>{planes.push(args);m.eventPlane(...args)}},eventPose:{value:(...args)=>{poses.push(args);m.eventPose(...args)}},showerPose:{value:(...args)=>{extras.push(args);m.showerPose(...args)}}})
let buried=false,roll=.5,next,quakes=0,hits=0,descended=0,changes=0
const flashes=[]
const display={save(){},restore(){},fillRect(){flashes.push(this.globalAlpha)},createRadialGradient(){return {addColorStop(){}}}}
const storms=readFileSync('public/physics.js','utf8'),path=Function('sat',storms.slice(storms.indexOf('const haboobPath='),storms.indexOf('// A tornado picked from'))+'return haboobPath')(v=>Math.max(0,Math.min(1,v)))
// The hurricane's numbers sit next to those of the dust wall.
globalThis.gravityHere=()=>9.81
globalThis.cyclonePath=Function('sat','smooth',storms.slice(storms.indexOf('const cyclonePath='),storms.indexOf('// Rare dust fronts'))+'return cyclonePath')(v=>Math.max(0,Math.min(1,v)),(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)})
const api=Function('path','ctx','s','$','alpine','motionFx','trail','forge','fieldcraft','Math','sounds',`
 const haboobPath=path,W=800,H=600,pointInView=()=>[400,300,1]
 let firstPerson=false,room=''
 function trailSound(...args){sounds.push(args)}
 function notify(text){throw new Error(text)}
 ${readFileSync('public/world-events.js','utf8')}
 return globalThis.worldEvents
`)(path,display,s,$,{height:()=>m.terrainLevel(...next),local:()=>next,hydro:()=>hydro,belowRock:()=>buried},
 {epicentre(){quakes++}},{eventHit(){hits++}},{godEdit(x,y,r,op){changes++;craters.push([x,y,r]);return m.edit(x,y,r,op)}},craft,Object.assign(Object.create(Math),{random:()=>roll}),sounds)
// Fire is its own system. Load the real one, driven by the same clock.
globalThis.wildfire=Function('alpine','forge','room','notify',readFileSync('public/matter.js','utf8')+'\n'+readFileSync('public/wildfire.js','utf8')+'\nreturn globalThis.wildfire')(
 {hydro:()=>hydro},{godEdit(x,y,r,op){changes++;return m.edit(x,y,r,op)}},'',text=>{if(!quiet)throw new Error(text)})
// So is material that runs downhill.
globalThis.slides=Function('alpine','forge','room',readFileSync('public/slides.js','utf8')+'\nreturn globalThis.slides')(
 {hydro:()=>hydro,local:()=>next},{strokeId:()=>'',earthSlip:(x,y,r,k,way)=>m.earthSlip(x,y,r,k,0,...way)?'slide':null},'')
let quiet=false
const select=()=>api.select((api.index+1)%9)
const speed=()=> $('eventSpeed').onclick()
const reset=()=>{globalThis.wildfire.douse();api.stop();m.resetWorld();m.liveFlow(1);api.setup(true);api.select(api.index)}
const dry=[415,0],sea=[-1100000,0]
function choose(site=dry,d=40){
 next=[site[0],site[1]-d];s.third=true
 const before=descended
 const point=xy=>api.pick(xy,assert.fail,()=>{descended++;api.commit()})
 point(site)
 assert(api.locked&&!api.active)
 assert.equal(descended,before)
 point(next)
 assert(!api.active)
 assert.equal(descended,before+1)
 api.arrival()
 assert(api.active&&!s.third&&Number.isFinite(s.yaw)&&Number.isFinite(s.tilt))
}
const advance=dt=>{api.step(s,dt);globalThis.wildfire.step(s,dt)}
let depth
reset()
assert.equal($('eventSpeed').textContent,'Real time')
speed()
assert.equal($('eventSpeed').textContent,'Cinematic')
for(const rate of [1,2,4]){
 reset()
 assert.equal(api.activity,'')
 choose()
 assert.equal(api.activity,'Meteor incoming')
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
 assert.equal(api.activity,'Meteor impact')
 const floor=m.terrainLevel(...dry)
 assert(floor<start-5)
 if(depth!==undefined)assert.equal(floor,depth)
 depth=floor
 advance(5/rate);assert.equal(hits,0);assert.equal(changes,prior+1)
 speed()
}
// The final kilometre should pass in a fraction of a second. Test the travel
// distance sent to the renderer, not just the displayed countdown.
for(const [site,d] of [[dry,1000],[sea,85]]){
 reset()
 assert.equal($('eventSpeed').textContent,'Real time')
 assert.match($('eventHint').textContent,/48 s/)
 const before=changes
 choose(site,d)
 const start=m.terrainLevel(...site)
 assert.equal(poses.at(-1)[9],110000)
 assert.equal(poses.at(-1)[8],-48)
 assert(api.trackingMeteor)
 let last=110000
 for(let i=1;i<=47;i++){
  advance(1)
  const range=poses.at(-1)[9]
  assert(range<last&&range>0,'continuous descent '+i)
  assert(last-range<17000,'even the first second should be slower than the old entry')
  if(i===7)assert(range>10000,'old impact time is still high in the sky')
  assert(Math.abs(range-110000*(48-i)/48*(1-.005*i))<.01,'lookout does not slow flight')
  if(i===47)assert(range>1700,'still moving at impact speed')
  last=range
 }
 assert.equal(changes,before)
 assert.equal(m.terrainLevel(...site),start)
 assert(api.trackingMeteor)
 s.yaw+=.4
 const manual=s.yaw
 advance(.7);assert(poses.at(-1)[9]>500)
 advance(.29);assert(poses.at(-1)[9]>15&&poses.at(-1)[9]<20);assert.equal(s.yaw,manual)
 assert(!api.trackingMeteor)
 assert.equal(changes,before)
 advance(.01)
 assert.equal(poses.at(-1)[9],0)
 assert.equal(changes,before+1)
 if(site===dry)assert.equal(m.terrainLevel(...site),depth)
 else assert(m.waterWork()>0,'wet strike starts the actual surge')
 advance(1);assert.equal(changes,before+1)
}
// The same timestamp must produce the same distance and tracking
// angle even if the renderer missed a whole series of frames.
reset();choose(dry,250)
advance(18)
const range18=poses.at(-1)[9],face18=s.yaw
const noHit=changes
api.stop();advance(12);assert.equal(changes,noHit)
reset();choose(dry,250)
for(let i=0;i<18*60;i++)advance(1/60)
assert(Math.abs(poses.at(-1)[9]-range18)<.002)
assert(Math.abs(s.yaw-face18)<.001)
for(let i=0;i<30*60;i++)advance(1/60)
assert.equal(changes,noHit+1)
console.log('Real-time meteor approach, release, 60 Hz timing, land and water impacts passed')
speed()
reset();choose(sea,85);advance(12.01)
assert(m.waterWork()>0)
for(let i=0;i<35;i++)m.flowStep(.1)
assert(Math.abs(m.surgeVolume())<.1)
reset();select();$('eventHarm').onclick()
choose();advance(7)
const aircraft=poses.at(-1)
assert.equal(aircraft[0],2)
assert.equal(aircraft[6],aircraft[9],'payload aboard')
assert(aircraft[5]>0&&aircraft[6]>200)
advance(2)
assert.equal(poses.at(-1)[6],aircraft[6],'inside aircraft until release')
assert.equal(planes.at(-1)[2],0)
advance(.28)
assert(Math.abs(aircraft[6]-poses.at(-1)[6]-.5*9.81*.28**2)<.01)
assert(planes.at(-1)[2]>0&&planes.at(-1)[2]<1)
advance(.47)
assert.equal(planes.at(-1)[2],1,'canopy is fully open for the final second')
const falling=poses.at(-1)
assert(falling[5]>planes.at(-1)[0],'the plane continues past the descending load')
assert(falling[5]<aircraft[5]&&falling[6]<aircraft[6]&&falling[6]>0)
assert.equal(hits,0)
advance(-falling[8]);assert.equal(hits,0)
advance(.3);assert.equal(hits,0,'the front needs time to come down');advance(2.2);assert.equal(hits,1)
assert(planes.at(-1)[0]<0,'aircraft continues beyond the target')
// The same blast with rock overhead does no harm. Damage stays on for what follows.
reset();buried=true;choose();for(let i=0;i<56;i++)advance(.5);assert.equal(hits,1,'a cave keeps it out')
reset();buried=false;choose();for(let i=0;i<56;i++)advance(.5);assert.equal(hits,2);hits=1
const booms=()=>sounds.filter(a=>a[0]==='nuclear').length
const watch=direction=>api.exposure({walk:true,h:1.72,basis:[null,null,[0,direction,0]]})
let bright
for(const rate of [1,2,4]){
 reset()
 const before=booms()
 choose(dry,1250)
 const at=Math.hypot(1250,m.terrainLevel(...dry)-m.terrainLevel(...next)-1.72)/343
 advance((.02-poses.at(-1)[8])/rate)
 flashes.length=0
 if(rate===2)$('eventFlash').onclick()
 watch(rate===4?-1:1)
 if(rate===1){
  bright=flashes[0]
  assert(bright>.8,'a clear view gets the initial flash')
 }else if(rate===2){
  assert(flashes[0]>0&&flashes[0]<bright*.15,'soft flash suppresses the peak')
  $('eventFlash').onclick()
 }else{
  watch(1)
  assert.equal(flashes.length,0,'turning back after detonation cannot trigger the flash')
 }
 advance((at-.09)/rate)
 assert.equal(booms(),before,'the boom cannot precede the front')
 advance(.14/rate)
 assert.equal(booms(),before+1,'front and sound must reach a distant viewer together')
 advance(2/rate)
 assert.equal(booms(),before+1,'no duplicate sound')
 speed()
}
console.log('Synchronized shock arrival and sound at 1×, 2× and 4× passed')
reset()
api.pad({12:true});api.pad({12:true})
api.pad({15:true});api.pad({15:true})
assert.match($('eventForce').textContent,/50 Mt.*Tsar Bomba.*3/)
const beforeFlight=craters.length
choose();advance(10)
assert.equal(extras.at(-1)[10],2)
assert.equal(craters.length,beforeFlight)
api.stop();advance(5);assert.equal(craters.length,beforeFlight)
reset();choose(dry,1200)
const times=[poses.at(-1)[8],...extras.slice(-2).map(p=>p[7])]
advance(-Math.max(...times)-.05)
assert.equal(craters.length,beforeFlight)
advance(.06+Math.max(...times)-Math.min(...times))
assert.equal(craters.length,beforeFlight+3)
assert.equal(new Set(craters.slice(-3).map(c=>c[0])).size,3)
assert(craters.slice(-3).every(c=>c[2]===2750))
advance(.5);assert.equal(craters.length,beforeFlight+3)
advance(31);assert(api.active,'the rising cloud still lingers after half a minute')
assert.equal(craters.length,beforeFlight+3,'lingering clouds cannot repeat the impact')
advance(180);assert(api.active,'the cloud still stands thick after three and a half minutes')
advance(90);assert(!api.active,'release the finished effect')
{
 // Smoke from the fires may have taken the place of an older plume.
 const plumes=air.state().clouds.filter(c=>c.kind==='fallout')
 assert(plumes.filter(c=>c.r0>3000).length===3&&plumes.length<=7,'one plume per committed impact')
}
api.pad({13:true});api.pad({13:true})
console.log('Flyover, falling payload, cancellation and independent 50 Mt impacts passed')
reset();$('eventHarm').onclick();select();choose()
const z=m.terrainLevel(...dry)
advance(2.7);assert(m.terrainLevel(...dry)>z)
assert.equal(air.state().clouds.at(-1).kind,'ash')
const wood=[3600,-140]
reset();select();choose(wood)
const old=changes
for(let i=0;i<100;i++)advance(.25)
assert(api.active&&globalThis.wildfire.burning>20,'trees carry the fire outwards')
assert(changes>old&&changes<=old+24,'burnt ground is saved in batches')
assert(air.state().clouds.some(c=>c.kind==='smoke'&&c.source!=='meteor'),'a growing fire feeds smoke')
s.rain=1;assert.throws(()=>{for(let i=0;i<960;i++)advance(.25)},/Rain/);advance(1.1);assert(!api.active);s.rain=0
// The smallest smoke lives for five minutes, a forest fire's for up to thirty.
air.step(180,s,m)
assert(air.state().clouds.some(c=>c.kind==='smoke'&&c.source!=='meteor'&&c.age>=180),'quenching does not erase downwind smoke')
reset();choose([415,100]);for(let i=0;i<24;i++)advance(.5)
assert(globalThis.wildfire.burning>10,'a called fire burns on bare ground')
for(let i=0;i<400&&globalThis.wildfire.burning;i++)advance(.5)
advance(12);advance(12);assert(!api.active,'and goes out')
air.step(7200,s,m);assert.equal(air.state().clouds.length,0)
reset();select()
choose(dry);advance(2.55);assert(m.waterWork()>0);for(let i=0;i<20;i++)m.flowStep(.1);assert(m.waterDepth(...dry)>.5,'a wave wells up on land')
for(let i=0;i<60;i++)m.flowStep(1);assert(m.waterDepth(...dry)<.001)
reset();choose(sea);advance(2.55);assert(m.waterWork()>0)
reset();select();choose();advance(2.65);const first=s.eventStorm.v
assert.equal(air.state().clouds.at(-1).kind,'tornado')
advance(.1);assert(s.eventStorm.v<first);assert.equal(s.eventStorm.power,3)
assert(api.timing.left>550,'the funnel stays for about ten minutes')
reset();assert(!s.eventStorm)
select();choose();advance(2.55);assert.equal(quakes,1)
advance(25);assert(!api.active&&$('eventLive').hidden)
reset();select();choose();advance(2.6)
assert.equal(s.eventStorm.kind,5)
const wall=s.eventStorm.wall
advance(1);assert(s.eventStorm.wall<wall)
assert(api.timing.left>600,'a called storm stands for more than ten minutes')
reset();select()
assert.equal(api.options()[api.index],'Meteor shower')
extras.length=0;choose(dry,700);assert(extras.length>4,'a shower aimed at the village falls there')
craft.timberNear=()=>true;reset();extras.length=0;choose(dry,700);assert.equal(extras.length,0,'strays spare the timber a player built')
craft.timberNear=()=>false;reset()
const ridge=[2200,0]
extras.length=0
choose(ridge,700)
const swarm=extras.splice(0),initial=changes
assert(swarm.length>4&&swarm.length<=17,'scatter only in open spaces')
assert.equal(m.showerCapacity(),48)
assert(swarm.every(a=>a[8]===110000))
const oldZ=m.terrainLevel(...ridge)
const lastImpact=-poses.at(-1)[8]
assert(swarm.every(a=>a[7]<=-40))
advance(39.99)
assert.equal(changes,initial)
advance(lastImpact-40)
assert.equal(changes-initial,swarm.length,'fragments hit before the main body')
assert.equal(m.terrainLevel(...ridge),oldZ)
advance(.01)
assert.equal(changes-initial,swarm.length+1)
assert(m.terrainLevel(...ridge)<oldZ)
assert.equal(new Set(craters.slice(-swarm.length-1).map(a=>a.join())).size,swarm.length+1)
reset();extras.length=0;roll=.42;choose(ridge,700);roll=.5
assert.notDeepEqual(extras.map(v=>v.slice(0,2)),swarm.map(v=>v.slice(0,2)),'new shower should get new sites')
const beforeStop=changes
advance(-extras[0][7]+.05);api.stop();advance(9)
assert(changes>beforeStop&&changes<beforeStop+swarm.length+1)
assert.equal(poses.at(-1)[0],0)
console.log('Separate trajectories, terrain impacts, site protection and mid-shower cancellation passed')
reset()
api.pad({12:true});api.pad({12:true})
extras.length=0
choose([30000,15000],1200)
assert.equal(extras.length,47)
const startCount=changes
const duration=-poses.at(-1)[8]
assert(duration>70)
for(let i=1;i<47;i++)assert(extras[i-1][7]-extras[i][7]>.4)
for(let i=0;i<Math.ceil(duration*60);i++){
 const n=changes
 advance(1/60)
 assert(changes-n<=1,'staggered impacts must not bunch at 60 Hz')
}
assert.equal(changes-startCount,48)
assert.equal(new Set(craters.slice(-48).map(r=>r.join())).size,48)
// Compare the same ground after journal replay, including the change
// from a short journal to the patch index. Cover both sides of zero.
const storm=craters.slice(-48)
const levels=storm.map(([x,y])=>m.terrainLevel(x,y))
m.resetWorld()
for(const [x,y,r] of storm)assert(m.edit(x,y,r,44))
for(const [i,[x,y]] of storm.entries())assert(Math.abs(m.terrainLevel(x,y)-levels[i])<.001)
const sites=[[-129,-128],[-128,127],[128,128],[128-32768,128+16384]]
const initialHeights=sites.map(([x,y])=>m.terrainLevel(x,y))
for(const [x,y] of sites)assert(m.edit(x,y,15,44))
for(const [i,[x,y]] of sites.entries()){
 assert.equal(m.regionCover(x,y),1)
 assert(Math.abs(m.terrainLevel(x,y)-initialHeights[i]+2.1)<.02)
}
console.log('48-body shower, staggered terrain edits, replay and patch boundaries passed')
reset();api.pad({13:true});api.pad({13:true});select();const saved=changes
api.pick(dry,assert.fail,assert.fail);api.pad({1:true},assert.fail)
assert(!api.locked);api.arrival();advance(10);assert.equal(changes,saved)
choose();s.walk=false;advance(10);assert(!api.active);assert.equal(saved,changes)
console.log('Event timing, lookout, intensity, safe mode, damage, sea impact, weather, quake and cancellation passed')
reset();s.walk=true
const previous=$('eventName').textContent,force=$('eventForce').textContent
assert(api.back()&&api.picking)
api.highlight(5);assert.equal($('eventName').textContent,'Tornado')
api.highlight(0);api.pad({0:true},assert.fail)
assert(!api.picking&&!api.locked&&!api.active)
assert.equal($('eventName').textContent,previous)
api.pad({12:true},assert.fail);assert.notEqual($('eventForce').textContent,force)
api.pad({13:true},assert.fail);assert.equal($('eventForce').textContent,force)
choose()
descended=0
api.pick([9000,0],assert.fail,assert.fail)
assert(api.locked&&api.active&&!api.planning,'going to watch keeps what is happening')
api.pick([9000,0],assert.fail,()=>descended++);assert.equal(descended,1)
api.pad({1:true},assert.fail)
assert(!api.locked&&api.active)
api.stop();assert(!api.active&&!api.locked)

// Fixed random draws give a 25th-minute attempt 3050 m north of the
// observer. Use a real hillside, including the bank, roads and wet mask.
reset();api.setup(false)
next=[0,-1550];s.yaw=0;s.tilt=.37;s.third=true
const mountain=[0,1500],savedHeight=m.terrainLevel(...mountain)
const count=changes
$('naturalMeteors').onclick();advance(1500);assert(!api.active)
$('naturalMeteors').onclick()
globalThis.fieldSession='test';advance(1500);assert(!api.active);delete globalThis.fieldSession
globalThis.civic={places:[{x:0,y:1500}]}
advance(1499);assert(!api.active)
advance(1);assert(!api.active,'reserved city blocks the candidate')
delete globalThis.civic
advance(90);assert(api.active)
assert(!api.trackingMeteor&&s.third&&s.yaw===0&&s.tilt===.37,'wild event never takes control')
craft.timberNear=()=>true
advance(48);assert(!api.active,'building during entry cancels the strike')
assert.equal(changes,count)
craft.timberNear=()=>false
advance(1499);assert(!api.active)
advance(1);assert(api.active)
sounds.length=0
advance(48);assert.equal(changes,count+1)
assert(m.terrainLevel(...mountain)<savedHeight)
assert.equal(sounds.length,0)
advance(10);assert.equal(sounds[0][0],'meteor')
assert(sounds[0][2]>=3050&&sounds[0][3].small)
advance(20);assert(!api.active)
console.log('Natural hillside crater, city and timber exclusions, clock, camera, meteor switch and travelling boom passed')

// A newly occupied surface intercepts a released body. The camera must
// remain in the survey, even if the pilot has not disembarked.
reset();api.select(1)
api.pad({14:true});api.pad({14:true})
assert.equal($('eventCount').textContent,'×1')
next=[415,-1200];s.walk=false;s.yaw=.15;s.tilt=.65;s.h=2400
api.pick(dry,assert.fail,assert.fail)
const mapStartCount=craters.length
api.pad({2:true},assert.fail)
assert(api.active&&!api.locked)
const whole=-poses.at(-1)[8]
advance(.8)
assert.equal(craters.length,mapStartCount)
raised=poses.at(-1)[3]+poses.at(-1)[6]-10
advance(1)
assert(whole>2&&whole<=3.01,'from above it comes as quickly as a cast')
assert.equal(craters.length,mapStartCount+1)
assert(Math.abs(craters.at(-1)[1]-dry[1])>.3,'interception must shift the strike')
assert.equal(poses.at(-1)[3],raised)
assert.equal(s.yaw,.15)
assert.equal(s.tilt,.65)
advance(whole)
assert.equal(craters.length,mapStartCount+1)
console.log('Airborne map launch, late surface interception and no duplicate crater passed')

raised=-Infinity
// Any mix of disasters waits on the map, survives a visit to another menu,
// and starts together or one by one only once the player has arrived.
function lineUp(...list){
 reset();api.forget();s.walk=true;s.third=false
 for(const [kind,...at] of list){api.select(kind);assert(api.add(at,assert.fail))}
}
const ground=()=>{assert(api.commit());next=[8000,-6000];api.arrival()}
{
 lineUp([1,415,0],[1,6000,0],[0,11000,0])
 const begin=craters.length,flights=planes.length
 api.setup(false);api.setup(true);assert.equal(api.planning,3,'menus keep the plan')
 api.select(5);assert(api.add([20000,0],assert.fail));api.select(7)
 assert(api.add([22000,0],assert.fail),'a second storm is planned too')
 assert.equal(api.unplan(),'Haboob');assert.equal(api.unplan(),'Tornado')
 api.select(1);assert(!api.cast(dry,assert.fail),'nothing goes off while a plan waits')
 assert.equal(craters.length,begin)
 api.pick(dry,assert.fail,assert.fail);assert(api.locked)
 assert(api.back()&&!api.locked);assert.equal(api.planning,3,'back keeps the plan')
 api.pick(dry,assert.fail,assert.fail);api.pad({2:true},assert.fail)
 assert(api.active&&api.quick&&!api.planning)
 assert.equal(planes.length,flights+2)
 for(let i=0;i<360&&api.active;i++)advance(1)
 assert(!api.active)
 assert.deepEqual(craters.slice(begin).map(c=>c[0]),[415,6000,11000],'in the order they were placed')
 assert(air.state().clouds.some(c=>c.source==='meteor'&&c.x0===11000))
}
{
 // Two volcanoes, a quake, a storm and a meteor, watched from the ground.
 lineUp([2,415,0],[6,3000,0],[5,5000,0],[2,9000,0],[0,12000,0])
 const begin=craters.length,shook=quakes
 ground()
 assert.equal(api.activity,'5 disasters')
 advance(5);assert.equal(craters.length,begin,'time to look around first')
 advance(3);assert.equal(craters.length,begin+1);assert.equal(quakes,shook)
 const face=x=>Math.atan2(x-8000,6000),off=x=>Math.abs(s.yaw-face(x))
 assert(off(415)<.05,'looking at the first')
 for(let i=0;i<300;i++)advance(1/60)
 assert(off(3000)<.05,'then turning to the next, '+off(3000))
 advance(1.2);assert.equal(quakes,shook+1)
 advance(6);assert(s.eventStorm);assert.equal(craters.length,begin+1)
 advance(6);assert.equal(craters.length,begin+2)
 assert.deepEqual([poses.at(-1)[0],extras.at(-2)[10]],[3,3],'both cones smoke')
 s.yaw+=1;advance(.1);const free=s.yaw
 advance(6);assert.equal(craters.length,begin+3);assert.equal(s.yaw,free,'looking away stops the tour')
 for(let i=0;i<30;i++)advance(1)
 assert(s.eventStorm,'a called storm stays for about ten minutes')
 for(let i=0;i<580;i++)advance(1)
 assert(!s.eventStorm,'then it leaves')
 assert(air.drifting,'and the smoke of the impact remains')
 api.stop()
}
{
 // Storms and waves take turns, each with time of its own.
 lineUp([5,415,0],[7,6000,0],[4,415,0],[4,2200,0]);ground()
 for(let i=0;i<20;i++)advance(1)
 assert(s.eventStorm&&s.eventStorm.kind!==5,'the first storm has the sky')
 for(let i=0;i<60;i++)advance(1)
 assert.equal(s.eventStorm.kind,5,'then the second one takes over')
 for(let i=0;i<30;i++)advance(1)
 assert.equal(s.eventStorm.kind,5,'and stays')
 api.stop()
}
{
 lineUp([0,415,0],[1,6000,0],[6,9000,0])
 api.pick(dry,assert.fail,assert.fail);api.pad({15:true});assert.equal($('eventOrder').textContent,'All at once')
 api.pad({12:true});assert.equal($('eventRate').textContent,'2× faster')
 const begin=craters.length,shook=quakes
 ground()
 let first=0;for(let i=0;i<3000&&craters.length<begin+2;i++){advance(1/60);if(!first&&craters.length>begin)first=i}
 assert(first/60>3&&first/60<10);assert.equal(craters.length,begin+2);assert.equal(quakes,shook+1,'all in the same second')
 lineUp([0,415,0],[0,6000,0]);api.pick(dry,assert.fail,assert.fail);api.pad({14:true})
 api.pad({13:true});assert.equal($('eventRate').textContent,'Normal speed');api.back()
}
{
 // The suggested spot is dry, outside every danger, and sees something.
 for(const list of [[[0,415,0]],[[1,6000,0]],[[2,9000,0],[5,9400,300]],[[0,415,0],[0,1400,600],[3,3600,-140]]]){
  lineUp(...list)
  const p=api.suggest()
  assert(m.waterDepth(p.x,p.y)<=.05)
  for(const [k,x,y] of list)assert(Math.hypot(p.x-x,p.y-y)>[210,3700,300,170,0,55][k],'outside '+k)
  assert(p.h>=60&&Number.isFinite(p.h))
  const [yaw]=api.facing(p.x,p.y);assert(Math.abs(yaw-Math.atan2(list[0][1]-p.x,list[0][2]-p.y))<1e-9)
 }
 reset();api.forget();assert.equal(api.suggest(),null)
}
{
 // Going down replaces the player object. A running storm follows along.
 reset();api.select(5);next=[415,-900];assert(api.cast(dry,assert.fail));advance(2);assert(s.eventStorm)
 const was=s.eventStorm;const actor=api
 api.adopt();assert.equal(s.eventStorm,was)
 // A storm and an impact share the sky. A second storm takes the first one's place.
 api.select(0);assert(api.cast([3000,0],assert.fail));advance(1);assert(s.eventStorm&&api.active)
 api.select(7);assert(api.cast([600,0],assert.fail));advance(1);assert.equal(s.eventStorm.kind,5)
 // A plan started from above joins the storm that is already there.
 api.select(0);assert(api.add([3000,4000],assert.fail)&&api.add([6000,4000],assert.fail))
 assert(api.launch()&&api.quick&&!api.planning);advance(1);assert.equal(s.eventStorm.kind,5,'the storm goes on')
 assert(!api.launch(),'nothing to start without a plan')
 api.stop();assert(!s.eventStorm)
 for(let i=0;i<8;i++){api.select(0);assert(api.add([i*3000,4000],assert.fail))}
 let full='';assert(!api.add([0,9000],t=>full=t));assert.match(full,/full/)
 s.body=3;assert(!api.setup(true)&&api.planning===0,'a plan stays on its own planet');delete s.body
}
for(let i=0;i<6&&$('eventOrder').textContent!=='One by one';i++)$('eventOrder').onclick()
api.select(1);while($('eventCount').textContent!=='×1')api.pad({14:true})
console.log('Plans of mixed disasters, order, camera tour, pin suggestions, overlapping weather and planet change passed')

// A cast from the survey lands within seconds. Bursts overlap, the newest
// can be called off in the air, and one undo covers every edit of a cast.
reset();s.walk=true;api.select(0)
const kept=[]
globalThis.godMode={record:(id,cast)=>kept.push(cast)}
next=[415,-40]
const cast=xy=>api.cast(xy,assert.fail)
let hits0=craters.length
assert(cast([30000,15000]))
assert(api.active&&api.quick&&!api.locked)
advance(1);assert.equal(craters.length,hits0)
assert(cast([31000,15000]))
assert(cast([32000,15000]))
assert(api.recall(),'newest shot in the air')
advance(1.7);assert.deepEqual(craters.slice(hits0).map(c=>c[0]),[30000])
advance(1);assert.deepEqual(craters.slice(hits0).map(c=>c[0]),[30000,31000])
assert.equal(new Set(kept).size,2)
assert(!api.recall(),'landed craters belong to undo')
api.dropCast(kept[0]);assert(api.active,'the clock passes to the next shot')
advance(.1);api.dropCast(kept[1]);assert(!api.active)
advance(5);assert.equal(craters.length,hits0+2,'nothing lands twice')
for(let i=0;i<14;i++)assert(cast([30000+900*i,17000]),'never told to wait')
advance(3);assert.equal(craters.length,hits0+14,'the oldest make room')
advance(30);assert(!api.active)
reset();api.select(0);api.pad({12:true});api.pad({13:true})
kept.length=0;hits0=craters.length
api.select(8);assert(cast([30000,15000]))
advance(9);assert(craters.length>hits0+4,'a shower arrives within nine seconds')
assert.equal(new Set(kept).size,1,'one undo for the whole shower')
reset();api.select(3);kept.length=0;assert(cast(wood))
for(let i=0;i<120;i++)advance(.25)
assert(kept.length>2&&new Set(kept).size===1,'one undo for every burn ring')
reset();api.select(1);hits0=craters.length;assert(cast(dry))
advance(2.5);assert.equal(craters.length,hits0);advance(1);assert.equal(craters.length,hits0+1,'a bomb lands three seconds after the cast')
// Clouds stand for minutes. When many bombs fall the oldest clouds thin out
// before their place is needed, so none of them vanishes while it is thick.
Function(readFileSync('public/blast.js','utf8'))()
reset();api.select(1);advance(1)
{
 const thick=()=>api.blasts().filter(q=>blastModel.shape(q).fade>.05)
 let before=[]
 for(let i=0;i<20;i++){
  const now=thick();assert(cast([30000+2500*i,17000]))
  const left=new Set(api.blasts());assert(now.every(q=>left.has(q)),'none vanishes')
  for(let n=0;n<8;n++)advance(1)
 }
 before=api.blasts();assert(before.length>=7&&before.at(-1).leave==null,'standing: '+before.length)
}
// Rain, water and buildings refuse nothing.
s.rain=1;quiet=true
for(let k=0;k<9;k++)for(const site of [dry,sea,wood]){
 reset();api.select(k);assert(cast(site),api.options()[k]+' starts anywhere');advance(4)
 assert(api.active,api.options()[k]+' runs anywhere')
}
s.rain=0;quiet=false;reset();api.select(5);assert(cast(dry));advance(2);assert(s.eventStorm)
assert(api.recall()&&!s.eventStorm&&!api.active,'a storm can be sent away')
// A bomb with a height waits there for its fuse, without an aircraft, and has
// a size between those of the menu.
{
 globalThis.ownWorld=true;reset();const holes=craters.length,q=api.stage({kind:'nuclear burst',x:dry[0],y:dry[1],kilotons:16,high:91,fuse:20})
 assert(q&&!q.begun&&!q.over);assert(Math.abs(q.due-20)<.1)
 assert(q.r>=350&&q.r<370,'16 kilotons: '+q.r)
 advance(19);assert(!q.begun);advance(2);assert(q.begun&&!q.over)
 assert.equal(craters.length,holes,'no crater');q.stop();assert(q.over&&!api.active,'called off with its cloud');delete globalThis.ownWorld
}
delete globalThis.godMode
console.log('Quick casts, overlapping bursts, recall, grouped undo and starting anywhere passed')
