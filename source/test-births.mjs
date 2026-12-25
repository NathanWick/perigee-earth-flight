// A dead animal's place is filled by a newborn, males court and fight for a
// mate, and nothing here depends on how the time went by.
import assert from 'node:assert/strict'
import {m} from './earth-fixture.mjs'
import {readFileSync} from 'node:fs'
const read=n=>readFileSync('public/'+n+'.js','utf8')
const c=new Float32Array(m.memory.buffer,m.config(),256)
const removed=new Set(),reborn=[]
const s={body:0,walk:true,time:0},trail={nearby:()=>[],reborn:id=>reborn.push(id)}
const companions={eraseAnimal(id){removed.add(id);m.eraseAnimal(id)},restoreAnimals(back){m.clearErased();for(const id of [...removed])if(back(id))removed.delete(id);else m.eraseAnimal(id)}}
const make=Function('s','trail','alpine','companions',['wild','lives','matter','kinds','things','wild-rules','wildlife-clock'].map(read).join('\n')+';return [wildlifeClock,species,lifeProfiles,wildMotives]')
const [clock,species,profiles,motives]=make(s,trail,{hydro:()=>m},companions)
const id=n=>species.indexOf(n)
let time=10
function run(seconds,each=()=>{}){
 const x=c[150],y=c[151]
 for(let j=0;j<seconds*10;j++){
  s.time=time+=.1
  c.set([x,y,1.72,time,0,0,1.235,1,0,0,0,0,1,0,1,0,0])
  c[20]=c[131]=c[134]=1;c[128]=c[147]=0;c[144]=2;c[21]=m.elevation(x,y)
  c.set([1,-.6,-.42,.67,1,.45,-.6,-.42,.67],170)
  m.prepareFrame(96,54,1,0);m.visualPass(1);each(j)
 }
}
const age=key=>{const p=m.animalAssessment(key);return p?new Float32Array(m.memory.buffer,p,7)[6]:null}
function animals(type){
 const n=m.trailCount(),f=new Uint32Array(m.memory.buffer,m.trailTargets(),n*5).slice(),out=[]
 for(let k=0;k<f.length;k+=5)if(f[k+1]===type&&m.wildSpot(f[k])&&age(f[k])!=null)out.push(f[k])
 return out
}
let x0,y0
function visit(type,seed=41,seconds=4){
 m.resetWorld();m.clearErased();m.clearReborn();m.seedVillage();m.populationSeed(seed);m.territory(type)
 x0=c[150];y0=c[151];time+=40;run(seconds)
}

// One deer falls. Its place is empty, then holds a newborn that grows up.
const deer=id('Zebra')
let seed=40,mine
do{m.natureDate(100);clock.restore({seed:++seed},100);visit(deer,seed);mine=animals(deer)}while(mine.length<4&&seed<60)
assert(mine.length>2,'a herd to watch, '+mine.length)
const lost=mine.find(k=>age(k)>.5&&k!==mine[0])??mine.at(-1)
clock.observe(100,1/86400)
clock.died({id:lost,type:deer,x:0,y:0,z:0,k:1},'Hunted')
assert(m.isErased(lost)&&clock.loss(lost).back>105&&clock.loss(lost).back<145,'comes back within weeks')
const due=clock.loss(lost).back
clock.observe(due-.1,1);assert(m.isErased(lost)&&!reborn.length)
const saved=JSON.parse(JSON.stringify(clock.snapshot()))
clock.observe(due+.1,.2);assert(!m.isErased(lost)&&!clock.loss(lost));assert.deepEqual(reborn,[lost])
const look=day=>{m.natureDate(day);c[150]=x0;c[151]=y0;time+=40;run(2);return age(lost)}
const young=look(Math.floor(due)+3),later=look(Math.floor(due)+400)
assert(young!=null&&(young<.02||young>=.42&&young<.44),'a newborn, or a young adult where nobody leads: '+young)
assert(later>young,'and it grows up')

// The same after loading the older save and skipping a year at once.
clock.restore(saved,due-.1);assert(m.isErased(lost))
clock.observe(due+400,400);assert(!m.isErased(lost))
assert(Math.abs(look(Math.floor(due)+400)-later)<1e-6,'the date alone decides its age')
// A newborn never takes over the record of the one that starved. It once got a
// condition that was not a number from it, which crashed the whole game.
{
 const reopened=structuredClone(saved);reopened.records=[['w'+lost,{type:deer,dead:true,cause:'Predation',hungry:.4,dry:.3,ill:0,fed:99,drank:99,pee:101,stool:101,last:100,meals:1}]]
 clock.restore(reopened,due-.1);look(Math.floor(due));clock.observe(due+.1,.2);look(Math.floor(due)+3);s.time=time
 trail.nearby=()=>[{id:lost,type:deer,x:x0,y:y0,z:0,k:1}];clock.observe(due+3,1/86400);trail.nearby=()=>[]
 const needs=[...new Float32Array(m.memory.buffer,m.needs(lost),3)];console.log('The newborn needs',needs)
 assert(clock.vitals(lost)&&needs.every(v=>v>=0&&v<=1),'its needs are numbers')
}
// An animal lost before births existed stays gone.
const old=structuredClone(saved);delete old.losses[0][1].back
clock.restore(old,due);clock.observe(due+900,900);assert(m.isErased(lost))

// Males court, and two of them fight for a mate, for kinds of every sort.
let courted=0,fought=0,females=0
for(const name of ['Red deer','Lion','Bison','Zebra','Elk'])for(let day=0;day<30&&!(courted>3&&fought>0);day+=3){
 const type=id(name);if(type<0)continue
 m.natureDate(200+day);visit(type,41+day)
 run(25,i=>{
  if(i%10)return
  for(const k of animals(type)){
   const a=motives.of(k),q=a?.missions.find(q=>q.now&&q.kind==='mate');if(!q)continue
   const at=new Float64Array(m.memory.buffer,m.wildSpot(k),3)
   const t=m.wildTraits(k,at[2],profiles[at[2]].scale,1)
   if(new Float32Array(m.memory.buffer,t,1)[0]!==1)females++
   if(/Fight/.test(q.text))fought++;else courted++
  }
 })
}
console.log({courted,fought,females})
assert(courted>3&&fought>0,'courting and fighting both happen');assert.equal(females,0,'only males do')
console.log('Newborns fill the empty places by date, and males court and fight for a mate')
