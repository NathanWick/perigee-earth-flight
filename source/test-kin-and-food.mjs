// Some of a group stand up for one of their own, and every kind eats only its
// own food. Real engine, real animals.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {m} from './earth-fixture.mjs'
const c=new Float32Array(m.memory.buffer,m.config(),256)
const s={time:0}
const [rules,motives,profiles,species]=Function('s','alpine','trail',['wild','lives','wild-rules'].map(n=>readFileSync('public/'+n+'.js','utf8')).join('\n')+';return [wildRules,wildMotives,lifeProfiles,species]')(s,{hydro:()=>m},{people:()=>[]})
const read=(p,n)=>new Float32Array(m.memory.buffer,p,n),id=name=>species.indexOf(name)

// The menus: every kind has food, and hunters never look at a plant.
const kinds=profiles.map(()=>new Set())
for(let i=0;i<1400;i++){
 const a=i*2.39996,r=40+i*3.1,x=r*Math.cos(a),y=r*Math.sin(a)
 for(let t=0;t<profiles.length;t++)for(const hunger of [.1,1])kinds[t].add(m.wildForage(x,y,t,hunger))
}
for(const [t,p] of profiles.entries()){
 kinds[t].delete(0)
 assert(p.eats.length,species[t]+' eats something')
 if(p.food==='hunt'||p.food==='fish')assert.equal(kinds[t].size,0,species[t]+' does not graze')
 for(const kind of kinds[t]){const word=motives.meal(t,kind);assert(p.eats.includes(word),species[t]+' ate '+word)}
}
for(const name of ['Lion','Grey wolf','Bengal tiger','Snow leopard','Polar bear','Cheetah'])assert.equal(profiles[id(name)].eats[0],'meat')
assert.equal(motives.meal(id('Emperor penguin'),6),'fish');assert.equal(motives.meal(id('Whale shark'),6),'plankton')
assert(!kinds[id('Giraffe')].has(1)&&!kinds[id('Giant panda')].has(1),'tree feeders leave the grass')

let clock=30,raining=0
function run(x,y,seconds,each=()=>{}){
 for(let j=0;j<seconds*10;j++){
  s.time=clock+=.1
  c.set([x,y,1.72,clock,raining,0,1.235,1,0,0,0,0,1,0,1,0,0])
  c[20]=c[128]=c[131]=c[134]=1;c[144]=2;c[147]=0;c[21]=m.elevation(x,y)
  c.set([1,-.6,-.42,.67,1,.45,-.6,-.42,.67],170)
  m.prepareFrame(96,54,1,0);m.visualPass(1);each()
 }
}
function animals(type){
 const n=m.trailCount(),f=read(m.trailTargets(),n*5).slice(),g=new Uint32Array(f.buffer),out=[]
 for(let k=0;k<f.length;k+=5)if(g[k+1]===type||type===undefined){
  const at=m.wildSpot(g[k]);if(!at)continue
  const [x,y]=new Float64Array(m.memory.buffer,at,2),a=m.animalAssessment(g[k])
  out.push({id:g[k],type:g[k+1],x,y,young:!!(a&&read(a,6)[5])})
 }
 return out
}
function place(type,seed){
 m.resetWorld();m.clearErased();m.seedVillage();m.populationSeed(seed);m.territory(type);clock+=40
 const at=[c[150],c[151]];run(...at,4);return at
}
// Strike one animal of a group, from three metres away.
function strike(type,seed,killed=1){
 const at=place(type,seed),all=animals(type),adults=all.filter(a=>!a.young)
 if(adults.length<4)return null
 const victim=adults[0],x=victim.x+3,y=victim.y
 const near=adults.filter(a=>a!==victim&&Math.hypot(a.x-victim.x,a.y-victim.y)<20)
 const count=m.rouse(victim.id,x,y,killed)
 const up=all.filter(a=>m.wildRoused(a.id)>0)
 return {at,victim,x,y,near:near.length,count,up,all}
}
function share(type){
 let stood=0,near=0,groups=0,some=0
 for(let seed=1;seed<13;seed++){
  const r=strike(type,seed*7);if(!r||!r.near)continue
  groups++;stood+=r.count;near+=r.near;some+=r.count>0&&r.count<r.near
  assert(r.count<=r.all.length-1&&r.up.every(a=>!a.young),'cubs and calves never fight')
 }
 return {part:stood/near,groups,some}
}
const lions=share(id('Lion')),zebra=share(id('Zebra')),bison=share(id('Bison'))
console.log('Stood up',{lions,zebra,bison})
assert(lions.part>.2&&lions.part<.7&&lions.some>=lions.groups*.6,'some lions defend, not all')
assert(zebra.part<lions.part*.7,'zebra mostly run');assert(bison.part>zebra.part)

// What a defender does: it faces the attacker, says so, and calms down again.
let r;for(let seed=1;!r?.count;seed++)r=strike(id('Lion'),seed*7)
const one=r.up[0];run(r.x,r.y,.4)
const plan=motives.of(one.id),now=plan.missions.find(q=>q.now)
assert(/^Defend/.test(now.text),now.text);assert(plan.target)
const before=animals(id('Lion')).find(a=>a.id===one.id)
for(let i=0;i<20;i++){m.pursue(one.id,r.x,r.y,1.4);run(r.x,r.y,.2)}
const after=animals(id('Lion')).find(a=>a.id===one.id)
assert(Math.hypot(after.x-r.x,after.y-r.y)<=Math.max(3,Math.hypot(before.x-r.x,before.y-r.y)),'it comes at you')
run(...r.at,27);assert.equal(m.wildRoused(one.id),0,'and calms down')
rules.set('Lion',{aggression:0});assert.equal(strike(id('Lion'),7).count,0,'a harmless kind stays harmless');rules.reset()

// A base for the kind, a place of its own for each, more when hungry.
place(id('Lion'),41)
const pride=animals(id('Lion')),calm=pride.map(a=>(m.seasonNeeds(a.id,.1,.1,0),m.wildFury(a.id)))
const starved=pride.map(a=>(m.seasonNeeds(a.id,.9,.1,0),m.wildFury(a.id)))
assert(new Set(calm.map(v=>v.toFixed(2))).size>=pride.length*.6,'each lion has its own temper')
assert(calm.every(v=>v>.3&&v<.85)&&starved.every((v,i)=>v>calm[i]||v===1),'hunger sharpens it')
const herd=(place(id('Zebra'),41),animals(id('Zebra')));assert(herd.every(a=>m.wildFury(a.id)<.3),'zebra are gentler')

// Rain is water. A thirsty animal far from a bank drinks where it stands.
let drank=0
for(const storm of [0,1]){
 place(id('Zebra'),41);const dry=animals(id('Zebra'));raining=storm
 run(c[150],c[151],2);for(const a of dry)m.seasonNeeds(a.id,.1,.6,0)
 let sips=0;run(c[150],c[151],10,()=>{for(const a of dry){const q=motives.of(a.id)?.missions.find(q=>q.now);sips+=q?.text==='Drink rain water'}})
 const left=dry.map(a=>read(m.needs(a.id),2)[1]).reduce((a,b)=>a+b,0)/dry.length
 console.log(storm?'Rain':'Clear','thirst left',left.toFixed(2),'sips',sips)
 if(storm){assert(sips>0&&left<.4)}else assert.equal(sips,0)
}
raining=0

// In the live savanna, every food mission names something the animal eats.
place(id('Lion'),41);let named=0
run(c[150],c[151],25,()=>{})
for(const a of animals()){
 const food=motives.of(a.id)?.missions.find(q=>q.kind==='food');if(!food)continue
 const p=profiles[a.type],prey=food.prey||food.food.replace(/ tracks$/,'')
 if(!prey)continue
 named++;assert(p.prey.includes(species.indexOf(prey))||p.eats.includes(prey)||prey==='crops'&&p.menu&14,species[a.type]+': '+food.text)
}
console.log('Food missions checked',named);assert(named>10)
