// What animals want, and whether they act on it. Real engine, real pride.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {m} from './earth-fixture.mjs'
const c=new Float32Array(m.memory.buffer,m.config(),256)
m.worldStreams(1);m.liveFlow(1)
const s={time:0}
const [rules,motives,profiles,species]=Function('s','alpine','trail',['wild','lives','wild-rules'].map(n=>readFileSync('public/'+n+'.js','utf8')).join('\n')+';return [wildRules,wildMotives,lifeProfiles,species]')(s,{hydro:()=>m},{people:()=>[]})
const read=(p,n)=>new Float32Array(m.memory.buffer,p,n)
const LION=16,HOME=3,EAT=2,FLEE=4,STALK=7,CHASE=8,FEED=16
let clock=30
// Stand at a home and look on. each() sees every animal twice a second.
function watch(at,minutes,each,seed=41){
 m.resetWorld();m.clearErased();m.seedVillage();m.populationSeed(seed)
 clock+=30
 const [x,y]=at
 for(let j=0;j<minutes*600;j++){
  s.time=clock+=.1
  c.set([x,y,1.72,clock,0,0,1.235,1,0,0,0,0,1,0,1,0,0])
  c[20]=c[128]=c[131]=c[134]=1;c[144]=2;c[147]=0;c[21]=m.elevation(x,y)
  c.set([1,-.6,-.42,.67,1,.45,-.6,-.42,.67],170)
  m.prepareFrame(96,54,1,0);m.visualPass(1);rules.tick(m)
  if(j%5)continue
  const n=m.trailCount(),f=read(m.trailTargets(),n*5).slice(),g=new Uint32Array(f.buffer)
  for(let k=0;k<f.length;k+=5){
   const p=m.wildCondition(g[k]);if(!p)continue
   const [hunger,thirst,,action]=read(p,4)
   each({id:g[k],type:g[k+1],x:f[k+2],y:f[k+3],hunger,thirst,action},j)
  }
 }
}
m.territory(LION);const pride=[c[150],c[151]]
function hunts(minutes,seed){
 const first=new Map(),last=new Map(),catches=[];let chases=0,looking=new Set(),kill=0,told=0,after=0,top=0,fast=0
 watch(pride,minutes,a=>{
  if(!first.has(a.id))first.set(a.id,a)
  if(a.type===LION){
   const was=last.get(a.id)
   chases+=a.action===CHASE&&was!==CHASE
   after+=was===FEED&&a.action!==FEED
   if(a.action===CHASE||a.action===STALK){
    looking.add(a.id)
    const plan=motives.of(a.id),now=plan.missions.find(q=>q.now)
    assert.equal(now.kind,'food');assert(now.prey&&profiles[a.type].prey.includes(species.indexOf(now.prey)),now.text)
    assert(plan.heading&&Number.isFinite(now.x));told++
   }
   last.set(a.id,a.action)
  }
  const speed=read(m.wildRanges(a.id)||m.config(),4)[2]
  if(a.type===LION&&a.action===CHASE)top=Math.max(top,speed)
  if([0,1,2,15].includes(a.type)&&a.action===FLEE)fast=Math.max(fast,speed)
  const w=m.wildCatch(),v=w&&new Float64Array(m.memory.buffer,w,3)
  if(v&&v[0]!==kill){kill=v[0];if(v[2]===LION)catches.push(v[1]);m.eraseAnimal(v[0])}
 },seed)
 return {first:[...first.values()],chases,catches:catches.length,looking:looking.size,told,after,top,fast}
}
const day=hunts(2.5,41)
const lions=day.first.filter(a=>a.type===LION),share=(list,t)=>list.filter(a=>a.hunger>t).length/list.length
console.log('Pride of',lions.length,'· hungry',share(lions,.5).toFixed(2),'· of everyone',share(day.first,.5).toFixed(2),'·',{...day,first:undefined})
assert(share(lions,.5)>0&&share(lions,.5)<.7,'some lions are hungry, not all')
assert(share(day.first,.5)<.4,'most animals are content')
assert(day.looking>=2&&day.chases>=3,'lions look for food where a player can see it')
assert(day.catches<day.chases*.5,'most hunts fail')
assert(day.fast>day.top,'prey of the open country outruns a lion')
// Settings change every kind the same way, and leave nothing behind.
rules.set('Lion',{aggression:0})
const calm=hunts(1,41);assert.equal(calm.chases,0,'harmless lions do not hunt')
rules.reset();rules.set('Lion',{hunger:0})
const full=hunts(1,41);assert.equal(full.chases,0,'lions that are never hungry do not hunt')
rules.reset();rules.set('lion',{hunger:6})
const keen=hunts(1,41);console.log('Hungrier pride · looking',keen.looking,'chases',keen.chases)
assert(keen.looking>=day.looking,'a hungrier pride hunts more')
rules.reset();assert.deepEqual(rules.get(LION),{count:1,aggression:1,hunger:1,pace:1});assert.equal(m.wildRuleOf(LION,0),1)
assert.throws(()=>rules.set('Lionn',{hunger:2}));assert.throws(()=>rules.set('Lion',{speed:2}))
// A gathering place draws the pride together.
const spot={x:pride[0]+70,y:pride[1]};let near=0,count=0
rules.rally('Lion',spot)
watch(pride,1.5,(a,j)=>{if(a.type===LION&&j>780){count++;near+=Math.hypot(a.x-spot.x,a.y-spot.y)<28}})
rules.reset();console.log('Gathered',(near/count).toFixed(2));assert(near/count>.5)
// Food, then shelter: a grazer that has just eaten goes home and lies down.
{
 const x=-3500,y=-3500,deer=12805,acts=[];let fed=0,sheltered=false
 m.resetWorld()
 for(let i=0;i<900&&!sheltered;i++){
  s.time=clock+=.1
  m.wildGuest(deer,0,x,y,0,1)
  c.set([x,y-14,1.72,clock,0,0,1.235,1,0,0,0,0,1,0,1,0,0]);c[20]=c[128]=1;c[21]=m.elevation(x,y-14);c[134]=1;c[147]=0
  m.prepareFrame(96,54,1,0);m.visualPass(1)
  if(!i)m.seasonNeeds(deer,.7,.05,0)
  const p=motives.of(deer);if(!p)continue
  const now=p.missions.find(q=>q.now)
  if(p.action===EAT&&now.kind==='food')fed++
  if(fed>10&&now.kind==='shelter')sheltered=true
  if(acts.at(-1)!==now.text.split(' ·')[0])acts.push(now.text.split(' ·')[0])
 }
 console.log('Grazer ·',acts.join(' > '));assert(fed&&sheltered,'a meal, then shelter')
}
// The diagnostics tool and notes from the game say why an animal stands
// where it is, in the same words for every kind.
{
 const deer=12805,why=motives.plight(deer),text=why.lines.join('\n')
 assert(why.verdict&&!/undefined|NaN/.test(text),text)
 for(const part of ['Wants: ','Doing: ','Speed: ','Next step: ','Last hit or scare: none','Updated ','No. '+deer])assert(text.includes(part),part+' missing in\n'+text)
 assert(why.row.length===42&&why.row.every(Number.isFinite))
 assert(m.startle(deer,why.row[17]-2,why.row[18],2,1))
 assert.match(motives.plight(deer).lines.join('\n'),/running away, going[\s\S]*scare: 0.0 s ago/)
 assert.equal(motives.plight(987654321),null)
 console.log('Readout ·',why.verdict)
}
