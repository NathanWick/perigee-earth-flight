// A body goes back to the soil within a month, its size read from the date,
// and whoever eats that kind takes its share. Real engine, real animals.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {m} from './earth-fixture.mjs'
const c=new Float32Array(m.memory.buffer,m.config(),256)
const read=n=>readFileSync('public/'+n+'.js','utf8')
const [clock,profiles,species]=Function(read('wild')+'\n'+read('lives')+'\n'+read('matter')+read('kinds')+read('things')+'\n'+read('wildlife-clock')+';return [wildlifeClock,lifeProfiles,species]')()
const id=name=>species.indexOf(name)

// How long each kind lasts.
const days=(type,k=profiles[type].scale)=>{
 const o={type,scale:k,died:10};let d=10,last=k
 while(clock.wither(o,d)){assert(o.scale<=last+1e-9);last=o.scale;d+=.25}
 return d-10
}
const all=profiles.map((_,t)=>days(t))
assert(Math.min(...all)>=3&&Math.max(...all)<=30.25,'days to a month')
assert(days(id('Hare'))<days(id('Red deer'))&&days(id('Red deer'))<days(id('Bison')))
assert(days(id('Red deer'),.5)<days(id('Red deer')),'a fawn is gone sooner')
{
 // Any date gives the same size, however time got there.
 const a={type:0,scale:1,died:0},b={type:0,scale:1,died:0}
 for(let d=0;d<=6;d+=.01)clock.wither(a,d)
 clock.wither(b,6);assert.equal(a.scale<1&&a.scale.toFixed(6),b.scale.toFixed(6))
 const c={type:0,scale:1};clock.wither(c,900);assert.equal(c.died,900,'an undated body starts today')
 clock.wither(c,900.1);assert.equal(c.scale,1,'and keeps its size at first')
 clock.devour(c,.5);clock.wither(c,900.1);assert(Math.abs(c.scale**3-.5)<1e-9)
 clock.devour(c,.6);clock.devour(c,2);assert.equal(clock.wither(c,900.1),false,'eaten up')
}

let time=30
function run(x,y,seconds,each=()=>{}){
 for(let j=0;j<seconds*10;j++){
  time+=.1;each()
  c.set([x,y,1.72,time,0,0,1.235,1,0,0,0,0,1,0,1,0,0])
  c[20]=c[128]=c[131]=c[134]=1;c[144]=2;c[147]=0;c[21]=m.elevation(x,y)
  c.set([1,-.6,-.42,.67,1,.45,-.6,-.42,.67],170)
  m.prepareFrame(96,54,1,0);m.visualPass(1)
 }
}
const needs=key=>new Float32Array(m.memory.buffer,m.needs(key),6)
function animals(type){
 const n=m.trailCount(),g=new Uint32Array(new Uint8Array(m.memory.buffer,m.trailTargets(),n*20).slice().buffer),out=[]
 for(let k=0;k<n*5;k+=5)if(type==null||g[k+1]===type)out.push(g[k])
 return out
}
const spot=key=>[...new Float64Array(m.memory.buffer,m.wildSpot(key),2)]
// Put a body beside a group and count what they take of it.
function table(type,dead,hunger){
 m.resetWorld();m.clearErased();m.seedVillage();m.populationSeed(41);m.territory(type);time+=40
 const at=[c[150],c[151]];run(...at,4)
 const group=animals(type).slice(0,4);assert(group.length,species[type])
 const [x,y]=spot(group[0]),body=[999999,dead,x+4,y,m.elevation(x+4,y),profiles[dead].scale]
 const eaten=new Float64Array(m.memory.buffer,m.remainsEaten(),33);eaten[0]=0
 for(const a of animals())m.seasonNeeds(a,group.includes(a)?hunger:.05,.05,0)
 run(...at,30,()=>{m.clearRemains();m.noteRemains(...body)})
 const share=new Float64Array(m.memory.buffer,m.remainsEaten(),33)
 return {share:share[0]?share[2]:0,rows:share[0],hunger:Math.min(...group.map(a=>needs(a)[0]))}
}
const lion=id('Lion'),zebra=id('Zebra'),dragon=id('Komodo dragon')
const hungry=table(lion,zebra,.9),fed=table(lion,zebra,.05),kin=table(lion,lion,.9),graze=table(zebra,lion,.9),scavenger=table(dragon,zebra,.9)
console.log('Taken from a body',{hungry,fed,kin,graze,scavenger})
assert(hungry.share>.1&&hungry.hunger<.4,'hungry lions eat a zebra that lies there')
// Another animal may wander in for a bite during the half minute.
assert(Math.max(fed.share,kin.share,graze.share)<.1,'the fed, its own kind and grazers leave it')
assert(scavenger.share>0,'scavengers take their share')
console.log('Bodies return to the soil in days to a month, and feed whoever eats them')
