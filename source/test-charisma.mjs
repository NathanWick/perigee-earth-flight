// How animals take to a person: friends by default, strangers in a hunt.
// Real engine, real animals, a real walker.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {m} from './earth-fixture.mjs'
const c=new Float32Array(m.memory.buffer,m.config(),256),s={time:0}
const signals=new Int32Array(m.memory.buffer,m.wildActivity(),5)
const people=[],characters={list:[{traits:{charisma:1}}]}
const [rules,motives,profiles,species]=Function('s','alpine','trail','characters',['wild','lives','wild-rules'].map(n=>readFileSync('public/'+n+'.js','utf8')).join('\n')+';return [wildRules,wildMotives,lifeProfiles,species]')(s,{hydro:()=>m},{people:()=>people},characters)
const id=name=>species.indexOf(name),FLEE=4,SNIFF=13,CHARGE=14
let clock=30
function frame(x,y,speed=0,step=.1){
 s.time=clock+=step
 c.set([x,y,1.72,clock,0,speed?-1:0,1.235,1,0,0,0,0,1,0,1,0,0])
 c[20]=c[128]=c[131]=c[134]=1;c[129]=speed;c[144]=2;c[147]=0;c[21]=m.walkHeight(x,y)
 c.set([1,-.6,-.42,.67,1,.45,-.6,-.42,.67],170)
 m.contactPilot(x,y,m.walkHeight(x,y),1)
 m.prepareFrame(96,54,1,0);m.visualPass(1);rules.tick(m)
}
function animals(type){
 const n=m.trailCount(),f=new Float32Array(m.memory.buffer,m.trailTargets(),n*5).slice(),g=new Uint32Array(f.buffer),out=[]
 for(let k=0;k<f.length;k+=5){
  const at=m.wildSpot(g[k]),p=m.wildCondition(g[k]);if(!at||!p||g[k+1]!==type)continue
  const [x,y]=new Float64Array(m.memory.buffer,at,2)
  out.push({id:g[k],type,x,y,action:new Float32Array(m.memory.buffer,p,4)[3]})
 }
 return out
}
function place(type,seed=41){
 m.resetWorld();m.clearErased();m.seedVillage();m.populationSeed(seed);m.territory(type);clock+=40
 const at=[c[150],c[151]];for(let i=0;i<20;i++)frame(at[0],at[1]-22)
 return at
}
// A hunter close by is another reason to run.
const hunted=a=>profiles[a.type].predators?.some(t=>animals(t).some(b=>Math.hypot(a.x-b.x,a.y-b.y)<52))
// Walk or sprint up to four of a group in turn and count who ran.
function walk(name,charisma,speed=3,hunger=.1){
 let met=0,ran=0,charged=0
 rules.charisma(charisma)
 for(const seed of [41,97]){
  const type=id(name),[hx,hy]=place(type,seed),seen=new Set(),fled=new Set(),rushed=new Set(),told=new Set()
  let x=hx,y=hy-22
  for(const a of animals(type))m.seasonNeeds(a.id,hunger,.1,0)
  for(let j=0;j<260&&told.size<4;j++){
   const all=animals(type)
   const to=all.filter(a=>!told.has(a.id)).sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y))[0]
   if(!to)break
   const d=Math.hypot(to.x-x,to.y-y)
   if(d<1.6||fled.has(to.id))told.add(to.id)
   else{x+=(to.x-x)*.1*speed/d;y+=(to.y-y)*.1*speed/d}
   frame(x,y,speed)
   for(const a of all){
    if(Math.hypot(a.x-x,a.y-y)<9)seen.add(a.id)
    if(a.action===FLEE&&!hunted(a))fled.add(a.id)
    if(a.action===CHARGE)rushed.add(a.id)
   }
  }
  met+=new Set([...seen,...fled]).size;ran+=fled.size;charged+=rushed.size
 }
 rules.reset()
 return {name,charisma,speed,met,ran,charged}
}
const show=r=>(console.log(r),assert(r.met>0,r.name+' met'),r)
for(const name of ['Red deer','Wild horse','Zebra','Boar','Bison']){
 const stranger=show(walk(name,0)),friend=show(walk(name,1))
 assert(friend.ran<=friend.met*.15,name+' minds a friend')
 assert.equal(friend.charged,0,name+' charged a friend')
 if(name==='Red deer')assert(stranger.ran>=stranger.met*.6,'the hunt must stay a hunt')
}
const dash=show(walk('Red deer',1,7)),bolt=show(walk('Red deer',0,7))
assert(dash.ran<bolt.ran*.6,'a friend may even run past')
// Very shy kinds keep their distance from everyone, until charisma is huge.
const shy=show(walk('Ibex',1)),charmed=show(walk('Ibex',6))
assert(shy.ran>=shy.met*.4,'ibex stay away');assert(charmed.ran<shy.ran*.5)

// What it depends on, one animal at a time.
place(id('Lion'))
const lion=animals(id('Lion'))[0].id
m.seasonNeeds(lion,.1,.1,0);assert(m.wildEase(lion)>.8,'a fed lion is at ease')
m.seasonNeeds(lion,.8,.1,0);assert.equal(m.wildEase(lion),0,'a hungry one is not')
m.seasonNeeds(lion,.1,.1,0);rules.set('Lion',{aggression:3});assert.equal(m.wildEase(lion),0,'a game can set them on people')
rules.reset();assert(m.wildEase(lion)>.8)
rules.charisma(0);assert.equal(m.wildEase(lion),0);rules.reset();assert.equal(rules.charisma(),1)
assert.throws(()=>rules.charisma(NaN))

// Harm one of a group and those who saw it stop trusting for some minutes.
const [hx,hy]=place(id('Zebra')),herd=animals(id('Zebra')),hurt=herd[0]
m.rouse(hurt.id,hurt.x+3,hurt.y,0)
assert.equal(m.wildEase(hurt.id),0,'the one that was struck')
assert(herd.filter(a=>m.wildEase(a.id)===0).length>1,'and those beside it')
for(let i=0;i<280;i++)frame(hx,hy-22,0,1)
const later=m.wildEase(hurt.id);assert(later>.8||later===0&&!animals(id('Zebra')).some(a=>a.id===hurt.id),'trust returns')
const [gx,gy]=place(id('Red deer')),deer=animals(id('Red deer'))[0]
m.gunAlarm(deer.id,gx,gy-22,id('Red deer'),1);assert.equal(m.wildEase(deer.id),0,'a shot frightens everyone')

// Animals keep away from a resident they dislike, and ignore the others.
function resident(charisma){
 const [x,y]=place(id('Wild horse')),fled=new Set()
 characters.list[0].traits.charisma=charisma
 const a=animals(id('Wild horse'))[0];people.push({x:a.x+4,y:a.y,charisma})
 for(let i=0;i<60;i++){frame(x,y-22);for(const b of animals(id('Wild horse')))if(b.action===FLEE)fled.add(b.id)}
 people.length=0;characters.list[0].traits.charisma=1
 return fled.size
}
const calm=resident(1),disliked=resident(0);console.log({calm,disliked})
assert.equal(calm,0);assert(disliked>0)
console.log('Charisma passed.')
