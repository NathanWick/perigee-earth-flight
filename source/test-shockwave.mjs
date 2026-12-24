// One explosion makes one wind. The engine that moves bodies, the script that
// times the front and the shader that bends trees must agree about it.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {m} from './earth-fixture.mjs'
let paused=false
const g={groundId:0,eventWatch:{held:id=>id==='strikes'&&paused}}
const alpine={hydro:()=>m,local:q=>[q.x,q.y]}
const wave=Function('globalThis','alpine',read('public/shockwave.js','utf8')+';return globalThis.shockwave')(g,alpine)
const wind=(x,y,h=0)=>[...new Float32Array(m.memory.buffer,m.flowAt(x,y,m.terrainLevel(x,y)+h,1.7,75,.6,0,0,0),3)]
const lean=(w,d)=>{w.age=d/343;wave.step(actor,1e-6)}
const actor={x:0,y:0,walk:true,jump:0},r=350
const calm=wind(1000,0)
assert(calm.every(v=>v===0),'still air without a blast')

// Outward, never early, weaker with distance, and over within seconds.
const w=wave.add({x:0,y:0,r}),far=[700,1500,3000,6000]
let last=Infinity
for(const d of far){
 lean(w,d-20);assert.deepEqual(wind(d,0),[0,0,0],'nothing before the front at '+d)
 lean(w,d+5)
 const [x,y,z]=wind(d,0),[ox,oy]=wind(-d*.6,-d*.8)
 assert(x>0&&Math.abs(y)<1e-4&&z>=0,'pushes away from the burst')
 assert(ox<0&&oy<0,'on every side')
 assert(Math.abs(x-wave.peak(r,d))<.1*wave.peak(r,d)+1,'script and engine agree at '+d)
 assert(x<last);last=x
 // The air that comes back is only a breath.
 let out=0,back=0
 for(let t=0;t<16;t+=.02){w.age=d/343+t;wave.step(actor,1e-6);const v=wind(d,0)[0];v>0?out+=v*.02:back-=v*.02}
 assert(back<.35*out,'the push wins at '+d)
 assert.deepEqual(wind(d,0),[0,0,0])
}
assert(wave.peak(r,1500)>30&&wave.peak(r,1500)<70&&wave.peak(35,1500)<4,'a small burst stays local')
wave.clear();assert.deepEqual(wind(700,0),calm)

// The front meets the player once, also when several steps share a frame.
wave.add({x:0,y:0,r});actor.x=1200
for(let i=0;i<8;i++)wave.step(actor,.5)
const hit=wave.take()
assert(hit&&hit.nx>.99&&Math.abs(hit.wind-wave.peak(r,1200))<1e-6)
assert.equal(wave.take(),null)

// Pausing the strike holds its wind. A long jump or another world ends it.
const age=wave.waves[0].age
paused=true;wave.step(actor,1);assert.equal(wave.waves[0].age,age);paused=false
wave.step(actor,1,true);assert(!wave.active)
wave.add({x:0,y:0,r});wave.step({...actor,body:4},.1);assert(!wave.active)
assert.equal(wave.add({x:NaN,y:0,r}),null)
// A shower never needs more than the eight slots, and the big ones stay.
wave.add({x:0,y:0,r:900});for(let i=0;i<20;i++)wave.add({x:i*50,y:0,r:20+i})
assert(wave.waves.length===8&&wave.waves.some(w=>w.r===900))
for(let i=0;i<40000&&wave.active;i++)wave.step(actor,.05)
assert(!wave.active,'every wave ends')

{
 // Smoke goes with the wind: aside for good up in the sky, and for some
 // seconds near the ground, where new smoke takes its place.
 wave.clear();const w=wave.add({x:0,y:0,r}),age=t=>{w.age=t;return wave.carried(1200,0,20)}
 assert.deepEqual(age(1200/343-.1),[0,0,0],'not before the front')
 const early=age(1200/343+1)[0],most=age(1200/343+2)[0],late=age(1200/343+40)[0]
 assert(most>5&&early>5&&late<most*.05,'blown out and replaced: '+[early,most,late])
 let far=0;for(let t=0;t<40;t+=.05){w.age=t;const [e,n]=wave.sweep(-1200,0,600,.05);assert(e<=0&&n===0);far-=e}
 let same=0;for(let t=0;t<40;t+=.01){w.age=t;same-=wave.sweep(-1200,0,600,.01)[0]}
 assert(far>20&&far<600&&Math.abs(far-same)<.05*far,'the same at any frame rate: '+far)
 wave.clear();assert.deepEqual(wave.carried(500,0),[0,0,0])
 // Whatever smoke the wind crosses is moved and thinned, more the closer the
 // burst is, by the same amount at any frame rate and at any event speed.
 const gone=(x,dt,rate=1,own=0,late=0)=>{
  wave.clear();const w=wave.add({x:0,y:0,r:1100,burst:400,rate});let way=0,left=1
  for(let t=0;t<60/rate;t+=dt){w.age=(t+dt)*rate;const [e,n,torn]=wave.sweep(x,0,600,dt,own===true?w.id:own,late);assert(n===0&&torn>=0&&torn<1);way+=e;left*=1-torn}
  return [way,1-left]
 }
 const close=gone(2000,1/60),wide=gone(6000,1/60),near=(a,b,part=.03)=>a.every((v,i)=>Math.abs(v-b[i])<=part*Math.abs(b[i]))
 assert(close[0]>200&&close[0]<900&&close[1]>.5&&close[1]<.98,'close by: '+close)
 assert(wide[0]>5&&wide[0]<.5*close[0]&&wide[1]<.5*close[1],'far away: '+wide)
 assert(near(gone(2000,1/7),close)&&near(gone(2000,1/60,4),close),'the same at any pace')
 assert.deepEqual(gone(2000,1/60,1,true),[0,0],'its own cloud does not feel it')
 wave.clear();const fresh=wave.add({x:0,y:0,r:650});assert(wave.born(30,0)===fresh.id&&!wave.born(3000,0));fresh.age=4;assert(!wave.born(30,0))
 paused=true;assert.deepEqual(wave.sweep(500,0,0,.1),[0,0,0],'a held strike holds the smoke');paused=false;wave.clear()
}
{
 // Two blasts are heard as more than two booms: where their fronts meet a
 // third one is born, and each hot cloud throws the other's front back.
 const heard=(blasts,at,dt=1/60,h=0,seconds=40)=>{
  const booms=[],jolts=[];g.worldEvents={jolt:v=>jolts.push(v)}
  let t=0;globalThis.trailSound=(kind,pitch,range,b)=>booms.push([+t.toFixed(2),b.echo,range,kind])
  wave.clear();const q={x:at[0],y:at[1],walk:true,jump:h},todo=blasts.slice()
  for(;t<seconds;t+=dt){while(todo.length&&todo[0].at<=t+1e-9)wave.add(todo.shift());wave.step(q,dt)}
  delete g.worldEvents;delete globalThis.trailSound
  assert(booms.every(([,echo,range])=>echo>0&&echo<=1&&Number.isFinite(range))&&jolts.length===booms.length&&jolts.every(v=>v>=0&&v<=.7))
  return booms
 }
 const a={x:0,y:0,r:650,burst:290,at:0},b={x:3000,y:0,r:650,burst:290,at:0},c={x:1400,y:2600,r:350,burst:150,at:1.5}
 assert.equal(heard([a],[900,-2500]).length,0,'one blast on the ground is one boom')
 const two=heard([a,b],[900,-2500]);assert.equal(two.length,3,'a meeting and two rebounds: '+JSON.stringify(two))
 assert(two[0][0]>Math.hypot(900,2500,290)/343,'after the blast itself')
 const slow=heard([a,b],[900,-2500],1/9)
 assert(slow.length===3&&slow.every((v,i)=>Math.abs(v[0]-two[i][0])<.25),'the same at any frame rate')
 assert(heard([a,b,c],[900,-2500]).length>3,'three make more')
 assert(heard([a,{...b,r:2750,at:3}],[900,-2500]).length>=2,'unequal ones and later ones too')
 // The older front has passed before the second goes off. It only meets a
 // cloud when there is one.
 const late=heard([{...a,r:1100},{...b,at:10}],[900,-2500]);assert(late.length===1,'one rebound from the first cloud: '+JSON.stringify(late))
 assert.equal(heard([a,{...b,x:90000}],[900,-2500],1/20,0,200).length,0,'too far apart to matter')
 assert.equal(heard([{...a,r:30},{...b,r:30}],[900,-2500]).length,0,'and too weak')
 assert(heard([a],[900,-1500],1/60,700).length===1,'high up the ground returns the boom')
 // Many at once stay within bounds, and echoes make none of their own.
 wave.clear();for(let i=0;i<8;i++)wave.add({x:900*i,y:(i%3)*700,r:1100,burst:400})
 for(let i=0;i<900;i++){wave.step(actor,1/30);assert(wave.echoes.length<=12&&new Float32Array(m.memory.buffer,m.shockData(),1)[0]<=8)}
 assert(wave.echoes.length);const rings=wave.rings(m);assert(rings.length===2&&rings.every(w=>w.ring.every(Number.isFinite)&&w.front>0))
 wave.clear();assert.equal(wave.echoes.length,0)
}
// The shader keeps the same numbers as the script.
const shader=read('public/alpine.js','utf8'),body=shader.slice(shader.indexOf('vec2 blastLean'),shader.indexOf('vec2 blastLean')+1400)
for(const part of ['343.','min(110.,250./(k*sqrt(sqrt(k))))-2.','min(3.5,.35+.0011*w.w+.00012*d)'])assert(body.includes(part),'the shader kept '+part)
console.log('Blast wind: direction, arrival, distance, pause and limits passed')
