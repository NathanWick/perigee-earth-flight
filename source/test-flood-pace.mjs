// A big flood may use only its share of a frame, near or far, at any clock.
// It keeps every litre and rests when nobody is near, also in a save.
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

// Nobody near: the flood rests, and it costs nothing.
const sum=kept()
for(let i=0;i<4000&&(flooding()||!m.floodResting());i++)alpine.flowStep(.1,at(0,4000))
assert(!flooding()&&m.floodResting()>0,'a flood far away comes to rest')
close(kept(),sum,.5)
{
 const before=m.floodSpent();for(let i=0;i<60;i++)alpine.flowStep(.1,at(0,4000))
 assert.equal(m.floodSpent(),before)
}
// A save still calls it unfinished, and an opened save carries on.
const pages=()=>[...Array(9)].map((_,k)=>{const n=m.saveWater(k);return new Uint8Array(m.memory.buffer,m.waterPort(),n*32).slice()})
const saved=pages(),resting=m.floodResting()
assert(new Int32Array(saved[0].buffer)[0]&8)
const load=()=>saved.forEach((page,k)=>{new Uint8Array(m.memory.buffer,m.waterPort(),page.length).set(page);assert(m.loadWater(k,page.length/32),'page '+k)})
assert.equal(m.floodResting(),resting)
m.clearFlood();load()
assert(flooding());close(m.floodVolume()+m.floodAbsorbed()+m.floodOut(),sum,.5)
for(let i=0;i<200&&flooding();i++)alpine.flowStep(.1,at(0,4000))
assert(!flooding(),'an old flood that is loaded far away rests at once')
// Coming back wakes it where it stopped.
alpine.flowStep(1/60,at(3200,-3200));alpine.flowStep(1/60,at(3200,-3200))
assert(flooding()&&!m.floodResting())
for(let i=0;i<100;i++)alpine.flowStep(1/60,at(3200,-3200))
close(kept(),sum,.5)
// So does new water, whoever pours it.
for(let i=0;i<4000&&!m.floodResting();i++)alpine.flowStep(.1,at(0,4000))
m.pourWater(3200,-3200,600);alpine.flowStep(.1,at(0,4000))
assert(flooding(),'a pour wakes the water around it')
console.log('Far floods rest, keep',kept().toFixed(0),'m³, survive a save and wake on return')
