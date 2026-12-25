// Watch wild places for some minutes with the real engine and the real
// census. Nobody may die of thirst or hunger, hunters must hunt, and prey
// must not graze beside a predator that is up and about. Build 222 lost
// about nine in ten animals to thirst within six minutes.
// To explore: node source/test-wild-lives.mjs [minutes] [place number...]
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {m} from './earth-fixture.mjs'
const [minutes=4,...want]=process.argv.slice(2).map(Number)
if(!want.length)want.push(3,10)
const total={chases:0,flights:0,drinks:0,meals:0}
const c=new Float32Array(m.memory.buffer,m.config(),256)
m.worldStreams(1);m.liveFlow(1)
export const places={village:[0,-4],deerwood:[0,-60],plains:[-3600,3600],savanna:[0,-3600],wolves:[3600,3600],prairie:[-3600,-3600],meadow:[900,1300],far:[1500,-2100],coast:[7200,40],bank:'7',delta:'17'}
const names=Object.keys(places)
const actions='Rest Roam Eat Home Flee Cover Watch Stalk Chase Regroup Investigate Recover Travel Sniff Charge Rival Feed SeekWater Drink SwimOut'.split(' ')
const s={body:0,walk:true,time:0}
let animals=[]
const fallen=[]
const trail={nearby:()=>animals,collapse:(o,cause)=>fallen.push(cause)}
const load=()=>Function('s','trail','alpine',['wild','lives','matter','kinds','things','wildlife-clock'].map(n=>readFileSync('public/'+n+'.js','utf8')).join('\n')+';return [wildlifeClock,lifeProfiles,species]')(s,trail,{hydro:()=>m})
const [clock,profiles,species]=load()
for(const i of want){
 let at=places[names[i]]
 if(typeof at==='string'){m.territory(+at);at=[c[150],c[151]-4]}
 const [x,y]=at
 m.resetWorld();m.clearErased();m.seedVillage();clock.restore({seed:41});fallen.length=0
 const start=s.time+=30,step=.1
 const seen=new Map(),last=new Map(),count={chases:0,flights:0,catches:0,drinks:0,meals:0},time={}
 let victim=0,nearest=[],water=[],samples=0,near=0,calm=0
 for(let j=0;j<minutes*600;j++){
  s.time+=step
  c.set([x,y,1.72,s.time,0,0,1.235,1,0,0,0,0,1,0,1,0,0])
  c[20]=c[128]=c[131]=c[134]=1;c[144]=2;c[147]=0;c[21]=m.elevation(x,y)
  c.set([1,-.6,-.42,.67,1,.45,-.6,-.42,.67],170)
  m.prepareFrame(192,108,1,0);m.visualPass(1)
  if(j%5)continue
  const n=m.trailCount(),f=new Float32Array(m.memory.buffer,m.trailTargets(),n*5),g=new Uint32Array(f.buffer,f.byteOffset,n*5)
  animals=[]
  for(let k=0;k<n*5;k+=5){
   const id=g[k],type=g[k+1],ptr=m.wildCondition(id);if(!ptr)continue
   const [hunger,thirst,ill,action]=new Float32Array(m.memory.buffer,ptr,4)
   animals.push({id,type,x:f[k+2],y:f[k+3],z:f[k+4],k:1,a:0,hunger,thirst,ill,action})
   const p=last.get(id)
   if(p!==action){count.chases+=action===8;count.flights+=action===4;count.drinks+=action===18;count.meals+=action===2}
   last.set(id,action);time[actions[action]]=(time[actions[action]]||0)+1;samples++
   seen.set(id,{type,hunger,thirst})
  }
  // Prey at ease beside a predator that is up and about is the failure
  // a player notices first.
  for(const a of animals)for(const b of animals)if(profiles[a.type].predators.includes(b.type)&&b.action!==0&&Math.hypot(a.x-b.x,a.y-b.y)<9){
   near++;calm+=[0,1,2,9,10].includes(a.action);break
  }
  const kill=m.wildCatch(),v=kill&&new Float64Array(m.memory.buffer,kill,3)
  if(v&&v[0]!==victim){victim=v[0];count.catches++;console.log('  ',species[v[2]],'caught',species[v[1]])}
  clock.observe(s.time/86400,step*5/86400)
 }
 for(const o of animals){
  if(profiles[o.type].habitatType==='aquatic')continue
  const p=new Float32Array(m.memory.buffer,m.wildPlan(o.id),12)
  water.push(p[3]?Math.hypot(p[4]-o.x,p[5]-o.y):Infinity)
 }
 const all=[...seen.values()],share=v=>Math.round(100*v)+'%'
 const deaths={};for(const c of fallen)deaths[c]=(deaths[c]||0)+1
 console.log(names[i],'· prey within 9 m of an active predator',near,'of which at ease',near?share(calm/near):'–')
 console.log(names[i],'· animals',all.length,'· died',JSON.stringify(deaths),JSON.stringify(count))
 console.log('   thirsty at end',share(all.filter(a=>a.thirst>.4).length/all.length),'hungry',share(all.filter(a=>a.hunger>.5).length/all.length),
  'knows water',share(water.filter(Number.isFinite).length/Math.max(1,water.length)),
  '·',Object.entries(time).sort((a,b)=>b[1]-a[1]).slice(0,8).map(([k,v])=>k+' '+share(v/samples)).join(', '))
 assert(!deaths.Dehydration&&!deaths.Starvation,'animals died of thirst or hunger')
 if(near>40)assert(calm/near<.45,'prey ignored a predator')
 for(const k in total)total[k]+=count[k]
}
if(process.argv.length<3)for(const k in total)assert(total[k]>0,'no '+k)
