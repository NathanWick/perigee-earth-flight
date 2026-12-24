// A big flood may use only its share of a frame, near or far, at any clock.
// It keeps every litre and goes on by the clock when nobody is near.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {m} from './earth-fixture.mjs'
const src=n=>readFileSync('public/'+n+'.js','utf8')
const clock=Function(src('sky-time')+';return skyTime')()
globalThis.R=6371000;globalThis.HOME_LAT=.58;globalThis.HOME_LON=0
const alpine=Function('wasm','skyTime',src('alpine').replace('let m,config,nHull','let m=wasm,config,nHull')+';return alpine')(m,clock)
const at=(x,y)=>({lat:.58+y/R,lon:x/(R*Math.cos(.58)),h:2})
const close=(a,b,e=.05)=>assert(Math.abs(a-b)<e,a+' is not '+b)
const kept=()=>m.floodVolume()+m.floodAbsorbed()+m.floodOut()
const flooding=()=>!!(m.waterSignals()&8)
function deluge(){
 m.liveFlow(0);m.clearFlood();m.resetWorld();m.liveFlow(1);m.riverView(3200,-3200,2100)
 for(let i=0;i<12;i++)m.pourWater(3200+(i%4)*60,-3200+(i>>2)*60,3000)
 for(let i=0;i<160;i++)m.flowStep(.25)
}
const speed=n=>clock.set(Date.UTC(2026,11,23),n,false,true)

// The grant is counted in cells, so this holds on any computer.
deluge()
const total=kept()
let most=0,frames=0
for(;frames<240;frames++){
 const before=m.floodSpent()
 m.floodPace(3000);m.flowStep(1/60)
 most=Math.max(most,m.floodSpent()-before)
}
console.log('Most cells in one frame',most,'of a grant of 3000')
// The list is finished in one go once every face has been read.
assert(most<3000*2+20000)
assert(flooding());close(kept(),total,.5)

// Drawing water out half way through a tick must not create any.
{
 m.floodPace(500);m.flowStep(1/30)
 let taken=0
 for(let j=-3200;j<-3080;j+=8)for(let i=3200;i<3380;i+=8)if(m.floodAt(i,j)>.05)taken+=m.scoopTin(i,j)
 assert(taken>5)
 m.floodPace(-1);for(let i=0;i<30;i++)m.flowStep(1/30)
 close(kept(),total-taken*.012,.5)
}

// A calendar owes every tick, in as many frames as it takes.
{
 const compare=grant=>{
  deluge();m.floodPace(-1)
  if(!grant)for(let i=0;i<120;i++)m.flowLocal(1/30)
  else for(let i=0;i<120;i++){
   m.floodPace(grant);m.flowLocal(1/30)
   while(m.flowHeld()){m.floodPace(grant);m.flowLocal(0)}
  }
  m.floodPace(-1)
  return [3150,3200,3260,3320,3380].flatMap(x=>[-3260,-3200,-3140,-3080].map(y=>m.floodAt(x,y)))
 }
 const whole=compare(0),parts=compare(700)
 assert(whole.some(v=>v>.02))
 whole.forEach((v,i)=>close(parts[i],v,1e-5))
 console.log('A flood worked out in parts matches the same flood worked out whole')
}

// Back at the normal clock, time that is still owed may not fill the frame.
deluge();speed(60)
for(let i=0;i<90;i++)alpine.flowStep(1/60,at(3200,-3200))
assert(alpine.localWaterBacklog>4,'a fast clock leaves work owed')
speed(1)
{
 const before=m.floodSpent(),times=[]
 for(let i=0;i<120;i++){const a=performance.now();alpine.flowStep(1/60,at(3200,-3200));times.push(performance.now()-a)}
 assert(m.floodSpent()>before)
 times.sort((a,b)=>a-b)
 console.log('Paying back owed water, median',times[60].toFixed(1),'ms a frame')
 assert(times[60]<9,'owed water took '+times[60]+' ms a frame')
}

// Watched or not, a flood gets the same time. Release one, walk away and
// come back later: the water has to be where it is when somebody stayed.
const start=(x=3200)=>{m.liveFlow(0);m.clearFlood();m.resetWorld();m.liveFlow(1);m.pourWater(x,-3200,3000)}
const spots=[];for(let j=-240;j<=240;j+=16)for(let i=-240;i<=240;i+=16)spots.push([3200+i,-3200+j])
const depths=()=>spots.map(([x,y])=>m.floodAt(x,y))
// Looked at once a second instead of every frame, it is the same to the bit.
{
 const run=(every,dt)=>{
  start();m.floodPace(-2);m.floodRefresh(every)
  for(let i=0;i<60/dt-.5;i++)m.flowStep(dt)
  assert(m.floodOwed()<1e-3);return depths()
 }
 const always=run(0,1/30)
 assert(always.filter(v=>v>.02).length>10)
 assert.deepEqual(run(1,1/30),always);assert.deepEqual(run(0,.25),always)
 console.log('A look every second, every frame or in quarter seconds gives the same flood')
}
// One frame through an ordinary lens, which decides how much shows from afar.
new Float32Array(m.memory.buffer,m.config(),17).set([0,0,1.72,1,0,-1,1.235,1,0,0,0,0,1,0,1,0,0]);m.prepareFrame(960,540,2,0);m.finishFrame()
const minutes=(n,view,seen)=>{for(let i=0;i<n*60*30;i++){alpine.flowStep(1/30,view);seen?.()}}
start();minutes(2,at(3200,-3200))
const stayed=depths()
start()
let worked=0,behind=0,ticks=m.floodSpent()
const drawn=m.waterBedVersion()
await new Promise(done=>setTimeout(done,260)) // The distance is measured four times a second.
minutes(2,at(0,4000),()=>{
 const now=m.floodSpent()
 if(now>ticks)worked++
 ticks=now;behind=Math.max(behind,m.floodOwed())
})
assert(alpine.floodPulse.every===4,'4 km away it is looked at every 4 seconds')
assert(worked<3600*.35,'most frames leave a far flood alone, not '+worked)
assert(behind<12,'the time in between is worked off, '+behind)
assert(m.waterBedVersion()-drawn<20,'water out of view does not redraw the ground')
const left=depths(),wet=stayed.filter(v=>v>.02).length
const off=stayed.reduce((n,v,i)=>n+Math.abs(v-left[i]),0)/stayed.reduce((n,v)=>n+v,0)
console.log('Far flood after 2 minutes: worked on in',worked,'of 3600 frames, at most',behind.toFixed(1),'s behind,',(100*off).toFixed(1)+'% different from staying at',wet,'wet places')
assert(wet>5&&off<.3,'the water is where it was at most four seconds ago')
close(kept(),3000,.5)
// A save made while nobody looks is unfinished, and it carries on.
const pages=()=>[...Array(9)].map((_,k)=>{const n=m.saveWater(k);return new Uint8Array(m.memory.buffer,m.waterPort(),n*32).slice()})
const saved=pages(),moving=m.floodSpent()
assert(new Int32Array(saved[0].buffer)[0]&8)
m.clearFlood();saved.forEach((page,k)=>{new Uint8Array(m.memory.buffer,m.waterPort(),page.length).set(page);assert(m.loadWater(k,page.length/32),'page '+k)})
minutes(.2,at(0,4000));assert(m.floodSpent()>moving,'an opened save runs on while nobody is near')
close(kept(),3000,.5)
// Beside the player it follows every frame.
await new Promise(done=>setTimeout(done,260))
alpine.flowStep(1/30,at(3200,-3200));assert.equal(alpine.floodPulse.every,0)
minutes(.2,at(3200,-3200));assert(m.floodOwed()<.1)
assert(!m.floodResting,'nothing freezes a flood any more')
