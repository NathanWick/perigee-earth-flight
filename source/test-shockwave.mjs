// One explosion makes one wind. The engine that moves bodies, the script that
// times the front and the shader that bends trees must agree about it.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {m} from './earth-fixture.mjs'
let paused=false,shoves=0
const g={groundId:0,eventWatch:{held:id=>id==='strikes'&&paused}}
const alpine={hydro:()=>m,local:q=>[q.x,q.y]}
const wave=Function('globalThis','alpine','buggy',read('public/shockwave.js','utf8')+';return globalThis.shockwave')(g,alpine,{blast(){shoves++}})
const wind=(x,y,h=0)=>[...new Float32Array(m.memory.buffer,m.windAt(x,y,h),3)]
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
assert.equal(wave.take(),null);assert(shoves>=8,'vehicles are asked on every step')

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
 assert.deepEqual(age(1200/343-.1),[0,0],'not before the front')
 const early=age(1200/343+1)[0],most=age(1200/343+2)[0],late=age(1200/343+40)[0]
 assert(most>5&&early>5&&late<most*.05,'blown out and replaced: '+[early,most,late])
 let far=0;for(let t=0;t<40;t+=.05){w.age=t;const [e,n]=wave.sweep(-1200,0,600,.05);assert(e<=0&&n===0);far-=e}
 let same=0;for(let t=0;t<40;t+=.01){w.age=t;same-=wave.sweep(-1200,0,600,.01)[0]}
 assert(far>20&&far<600&&Math.abs(far-same)<.05*far,'the same at any frame rate: '+far)
 wave.clear();assert.deepEqual(wave.carried(500,0),[0,0])
}
// The shader keeps the same numbers as the script.
const shader=read('public/alpine.js','utf8'),body=shader.slice(shader.indexOf('vec2 blastLean'),shader.indexOf('vec2 blastLean')+1400)
for(const part of ['343.','min(110.,250./(k*sqrt(sqrt(k))))-2.','min(3.5,.35+.0011*w.w+.00012*d)'])assert(body.includes(part),'the shader kept '+part)
console.log('Blast wind: direction, arrival, distance, pause and limits passed')
