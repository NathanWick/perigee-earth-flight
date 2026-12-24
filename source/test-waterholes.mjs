// Watch the live wildlife pass, including a flood under a grazing herd.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {m} from './earth-fixture.mjs'
let c=new Float32Array(m.memory.buffer,m.config(),256)
m.worldStreams(1);m.liveFlow(1)
c[144]=2;c[170]=c[174]=1;c[177]=.6;c[178]=.8;c[173]=.35
let time=2
function observe(t){
 m.territory(t)
 const x=c[150],y=c[151]-4
 return ()=>{
  c.set([x,y,1.72,time,0,0,1.235,1,0,0,0,0,1,0,1,0,0])
  c[20]=c[128]=1;c[21]=m.elevation(x,y);c[134]=1;c[147]=t+1
  m.prepareFrame(384,216,1,0);m.visualPass(1)
  time+=.15
  const f=new Float32Array(m.memory.buffer,m.trailTargets(),m.trailCount()*5)
  const g=new Uint32Array(f.buffer,f.byteOffset,f.length),animals=new Map()
  for(let j=0;j<f.length;j+=5)if(g[j+1]===t){
   const id=g[j],ptr=m.wildCondition(id)
   if(!ptr)continue
   const [hunger,thirst,condition,action,dip]=new Float32Array(m.memory.buffer,ptr,5)
   assert([hunger,thirst,condition].every(v=>v>=0&&v<=1))
   animals.set(id,{x:f[j+2],y:f[j+3],thirst,action,dip})
  }
  return animals
 }
}
for(const t of [19,17]){
 const frame=observe(t),first=new Map()
 // A drink lasts about a day. Start this herd at the end of one.
 for(const id of frame().keys())m.seasonNeeds(id,.1,.7,0)
 let drinking=false
 for(let i=0;i<140&&!drinking;i++)for(const [id,a] of frame()){
  if(a.action!==18)continue
  if(!first.has(id))first.set(id,a.thirst)
  if(a.dip>.75&&a.thirst<first.get(id)-.22)drinking=true
 }
 assert(drinking,'thirst falls during a sustained drink, species '+t)
 console.log('Drinking at shore',t,first.size)
}
const horses=observe(7)
const group=horses()
assert(group.size>1)
const [id,at]=group.entries().next().value
const X=Math.round(at.x),Y=Math.round(at.y)
assert(m.pourWater(X,Y,2000))
for(let i=0;i<14;i++)m.flowStep(.1)
assert(m.waterDepth(at.x,at.y)>.65)
const swimmers=new Set()
let escaped=false
for(let i=0;i<65&&!escaped;i++){
 for(const [key,p] of horses()){
  if(p.action===19)swimmers.add(key)
  if(swimmers.has(key)&&p.action!==19&&m.waterDepth(p.x,p.y)<.48){
   const origin=group.get(key)
   if(origin&&Math.hypot(p.x-origin.x,p.y-origin.y)>1)escaped=true
  }
 }
}
console.log('Flood response',swimmers.size,escaped)
assert(escaped,'animals must reach a dry bank in a stationary flood')
let horse
// A small herd may all be in the water at first. Let one come ashore.
for(let i=0;i<200&&!horse;i++)horse=[...horses().values()].find(p=>m.waterDepth(p.x,p.y)<.05)
assert(horse)
m.hotGround(horse.x+2,horse.y,18)
let fled=0
for(let i=0;i<18;i++)fled=Math.max(fled,[...horses().values()].filter(a=>a.action===4).length)
assert(fled>1)
console.log('Horses fleeing fire',fled)

// Personal companions use the same bank query with the follower planner.
// A whistle may interrupt a sip, and thirst should then rise again.
const read=k=>readFileSync('public/'+k+'.js','utf8')
const pets=read('companions')
const [motion,shore]=Function('mesh',read('lives')+read('kinds')+read('things')+read('herd').split('const herd=')[0]+
 pets.slice(pets.indexOf('let shoreBudget='),pets.indexOf('function follow('))+
 ';shoreBudget=2;return [animalMotion,shoreline]')(m)
const p={id:42,type:7,x:-3579,y:0,a:3.14,scale:1.26,thirst:.9}
const limit=m.wadeLimit(p.type,p.scale),free=(x,y)=>m.waterDepth(x,y)<limit
motion.init(p,42,0,3,1)
let count=0,call=null
for(let i=0;i<180;i++){
 const t=i/30
 motion.begin(null,-3570,0,t,i===0,new Map(),null)
 p.sipping=false;shore(p,t,1/30,call,free,.44,limit)
 motion.move(p,t,-3570,0,1/30,call,free)
 if(p.sipping)count++
 if(count>=55)call??={x:-3570,y:0}
}
assert.equal(count,55)
assert(p.thirst<.8&&p.x>-3575&&!p.waterStop)
console.log('Companion drank and returned on call')
