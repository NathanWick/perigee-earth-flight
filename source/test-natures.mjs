// One decision model, many kinds. What a kind is like is data (natures.mjs),
// and a pressing need lifts a low priority over a high one.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {m} from './earth-fixture.mjs'
const read=n=>readFileSync(new URL('../public/'+n+'.js',import.meta.url),'utf8')
const species=Function(read('wild')+'\nreturn species')(),natures=Function(read('weighing')+read('natures')+'\nreturn natures')()
const kind=n=>natures.of(species.indexOf(n))
// 1. The numbers. A full need outweighs everything, whatever the kind.
for(let t=0;t<species.length;t++){
 const {drives}=natures.of(t),w=(d,need)=>natures.weigh(drives[d][0],drives[d][1],need)
 assert(w('food',1)>=.999&&w('water',1)>=.999,species[t])
 assert(w('food',.5)>w('food',.2)&&w('food',.2)>=drives.food[0],species[t])
}
// A camel can wait for water, a lion for its next meal.
const need=(n,d,v)=>natures.weigh(...kind(n).drives[d].slice(0,2),v)
assert(need('Dromedary','water',.6)<need('Zebra','water',.6)-.1)
assert(need('Lion','food',.5)<need('Bison','food',.5)-.2)
assert(new Set(species.map((_,t)=>JSON.stringify(natures.of(t)))).size>50,'the kinds differ')
// 2. The same animals in the same place, fed or starving, with the same danger.
const c=new Float32Array(m.memory.buffer,m.config(),256)
m.worldStreams(1);m.liveFlow(1)
let t=0
const at=[0,-3600]
function world(need,seconds,each){
 m.resetWorld();m.clearErased();m.seedVillage();m.charisma(0);t+=50
 for(let j=0;j<seconds*10;j++){
  t+=.1;c.set([...at,1.72,t,0,0,1.235,1,0,0,0,0,1,0,1,0,0]);c[20]=c[128]=c[131]=c[134]=1;c[144]=2;c[147]=0;c[21]=m.elevation(...at)
  c.set([1,-.6,-.42,.67,1,.45,-.6,-.42,.67],170);m.prepareFrame(96,54,1,0);m.visualPass(1)
  const n=m.trailCount(),g=new Uint32Array(new Uint8Array(m.memory.buffer,m.trailTargets(),n*20).slice().buffer)
  for(let k=0;k<n*5;k+=5){
   if(need!=null&&j%20===0)m.seasonNeeds(g[k],need,.05,0)
   const p=m.wildMotives(g[k]);if(p)each(g[k],g[k+1],new Float64Array(m.memory.buffer,p,61),j*.1)
  }
 }
}
const prey=['Zebra','Giraffe','Elephant'].map(n=>species.indexOf(n))
const food={fed:[],starving:[]},wants={}
for(const [state,need] of [['fed',.05],['starving',.99]])world(need,40,(id,type,f,s)=>{
 if(s<20||!prey.includes(type))return
 // Weight of food against safety, whenever something frightens it.
 if(f[10]>=500)food[state].push([f[6+5*2+1],f[6+1]])
})
const wins=l=>l.filter(([a,b])=>a>b).length/l.length
console.log('frightened moments',food.fed.length,food.starving.length,'food first when fed',wins(food.fed),'when starving',wins(food.starving))
assert(food.fed.length>30&&food.starving.length>30)
assert(wins(food.fed)<.02&&wins(food.starving)>.3,'hunger drives them past danger')
// 3. Kinds spend their time differently, and so do two of one kind.
const spent={},own={}
world(null,100,(id,type,f)=>{for(const [o,k] of [[spent,type],[own,type+'/'+id]]){const q=o[k]??={n:0,rest:0,eat:0};q.n++;q.rest+=f[1]===0;q.eat+=f[1]===2}})
const share=Object.entries(spent).filter(([,q])=>q.n>2000).map(([k,q])=>[species[k],q.rest/q.n,q.eat/q.n])
console.log(share.map(([n,r,e])=>n+' rests '+Math.round(100*r)+'% eats '+Math.round(100*e)+'%').join(', '))
assert(Math.max(...share.map(q=>q[1]))-Math.min(...share.map(q=>q[1]))>.3,'kinds rest alike')
console.log('One model, '+species.length+' kinds with drives and natures of their own')
