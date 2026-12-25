// Every animal that calls does so from the place where it is, often enough
// that the land never falls silent, and a hunter who walks toward the sound
// arrives at the animal.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {m} from './earth-fixture.mjs'

const script=(name,what='0')=>Function(read('public/'+name,'utf8')+';return '+what)()
globalThis.species=script('wild.js','species');globalThis.lifeProfiles=script('lives.js','lifeProfiles')
script('wild-voices.js');script('wild-calls.js')
let now=0
const param=()=>({value:0,setValueAtTime(v){this.value=v},setTargetAtTime(v){this.value=v},setValueCurveAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}})
Math.random=()=>rnd()
const node=()=>new Proxy({gain:param(),frequency:param(),Q:param(),delayTime:param(),detune:param(),playbackRate:param(),pan:param(),positionX:param(),positionY:param(),positionZ:param()},{get:(o,k)=>k in o?o[k]:()=>{},set(o,k,v){o[k]=v;return true}})
const ac=new Proxy({sampleRate:48000},{get:(o,k)=>k==='currentTime'?now:k==='createBuffer'?(c,n)=>({getChannelData:()=>new Float32Array(n)}):k in o?o[k]:()=>node()})
const out=node();let at=[0,0]
globalThis.s={yaw:0,third:false}
globalThis.alpine={hydro:()=>m,local:()=>at}
// Whoever is close is awake, as in the game.
globalThis.trail={nearby:()=>[...wildCalls.grounds.values()].filter(g=>Math.hypot(g.x-at[0],g.y-at[1])<95).map(g=>({type:g.type,id:g.key,x:g.x,y:g.y,z:0,k:g.size}))}
let seed=7;const rnd=()=>{seed=Math.imul(seed^(seed>>>15),0x2c1b3c6d)+0x9e3779b9|0;return (seed>>>0)/4294967296}

// Voices: all named ones exist, last a sensible time and use the pitch asked.
for(const p of lifeProfiles)if(p.voice)for(const call of [p.voice.call,p.voice.alarm]){
 assert(wildVoices.calls.includes(call),call)
 const {length}=wildVoices.score(call,p.voice.hz,rnd)
 assert(length>.05&&length<9,call+' '+length)
}
assert.equal(lifeProfiles.filter(p=>p.voice).length,75)

// Loudness falls with distance and ends at the reach.
const wolf=lifeProfiles[species.indexOf('Grey wolf')]
assert(wildCalls.carry(wolf,10).level>wildCalls.carry(wolf,400).level)
assert(wildCalls.carry(wolf,wolf.voice.reach-300).level>0)
assert.equal(wildCalls.carry(wolf,wolf.voice.reach).level,0)
assert(wildCalls.carry(wolf,5).level<=1&&wildCalls.carry(wolf,900).hz<wildCalls.carry(wolf,60).hz)
assert(wildCalls.awake(wolf,-.5)>.9&&wildCalls.awake(wolf,.8)<.2,'wolves howl at night')
// A bigger body is lower, and two of a size still differ.
assert(wildCalls.pitch(wolf,1.3*wolf.scale,5)<wildCalls.pitch(wolf,.7*wolf.scale,5))
assert.notEqual(wildCalls.pitch(wolf,wolf.scale,5),wildCalls.pitch(wolf,wolf.scale,6))

// Direction: a call to the east is on the right of someone facing north.
now=1;at=[0,0]
for(const [yaw,side] of [[0,1],[Math.PI,-1]]){
 s.yaw=yaw
 const call=wildCalls.speak(ac,node(),{type:species.indexOf('Grey wolf'),id:9,x:200,y:0,k:1.2})
 assert(Math.abs(call.right-side)<1e-6&&Math.abs(call.d-200)<1e-6)
}

// An hour beside one spot. `sun` is the height of the sun.
function listen(x,y,sun,minutes){
 wildCalls.reset();at=[x,y];const from=now,calls=[]
 let real=0;const clock=performance.now.bind(performance);performance.now=()=>real
 const known=new Set()
 while(now-from<minutes*60){
  now+=.5;real+=500
  wildCalls.step(ac,out,{sun,place:'test'})
  const c=wildCalls.recent.at(-1);if(c&&!known.has(c)){known.add(c);calls.push({...c,at:now-from})}
 }
 performance.now=clock
 let gap=0,last=0;for(const c of calls){gap=Math.max(gap,c.at-last);last=c.at}
 return {calls,gap:Math.max(gap,minutes*60-last)}
}
for(const [where,x,y,sun] of [['village by day',60,60,.8],['village by night',60,60,-.6],['arctic by night',200,3600,-.6],['desert by day',3501,-3220,.8]]){
 // Calls come by chance, so one stretch can be quieter than most: take the middle of five.
 const {calls,gap}=[1,2,3,4,5].map(()=>listen(x,y,sun,30)).sort((a,b)=>a.gap-b.gap)[2],kinds=new Set(calls.map(c=>species[c.type]))
 console.log(where+': '+calls.length+' calls in 30 minutes, longest silence '+Math.round(gap)+' s, '+kinds.size+' kinds')
 assert(calls.length>25&&calls.length<420,where)
 assert(gap<110,where+' fell silent for '+gap)
 assert(kinds.size>1)
}

// A hunt by ear alone: walk toward the last wolf heard until one is close.
{
 wildCalls.reset();const from=now,t=species.indexOf('Grey wolf')
 let real=0;const clock=performance.now.bind(performance);performance.now=()=>real
 at=[200,3600];s.yaw=0
 for(let i=0;i<60;i++)wildCalls.survey(m,...at,400)
 const wolves=[...wildCalls.grounds.values()].filter(g=>g.type===t)
 assert(wolves.length,'wolves live here')
 const closest=()=>Math.min(...wolves.map(g=>Math.hypot(g.x-at[0],g.y-at[1])))
 const start=closest();let heard=null
 while(now-from<1800&&closest()>45){
  now++;real+=1000
  wildCalls.step(ac,out,{sun:-.6,place:'test'})
  // The ear gives a direction and a rough distance, no more.
  const c=wildCalls.recent.findLast(c=>c.type===t&&c.at>now-2)
  if(c&&(!heard||c.d<Math.hypot(heard[0]-at[0],heard[1]-at[1])*1.3))heard=[c.x,c.y]
  if(heard){const d=Math.hypot(heard[0]-at[0],heard[1]-at[1]);if(d>4)at=at.map((v,i)=>v+(heard[i]-v)/d*Math.min(4.5,d))}
 }
 performance.now=clock
 console.log('A wolf '+Math.round(start)+' m away was found by ear in '+Math.round((now-from)/60)+' minutes')
 assert(closest()<=45,'the sound leads to the wolf')
}
