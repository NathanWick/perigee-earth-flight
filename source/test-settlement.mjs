import assert from 'node:assert/strict'
import {m} from './earth-fixture.mjs'
const c=new Float32Array(m.memory.buffer,m.config(),256)
m.worldStreams(1);m.liveFlow(1)
c[131]=1;c[144]=2;c[170]=c[174]=1;c[177]=.6;c[178]=.8;c[173]=.35
m.territory(0)
const x=c[150],y=c[151]-4
let time=2
function observe(){
 c.set([x,y,1.72,time,0,0,1.235,1,0,0,0,0,1,0,1,0,0])
 c[20]=c[128]=1;c[21]=m.elevation(x,y);c[134]=1;c[147]=1
 m.prepareFrame(384,216,1,0);m.visualPass(1)
 time+=.1
 const f=new Float32Array(m.memory.buffer,m.trailTargets(),m.trailCount()*5)
 const g=new Uint32Array(f.buffer,f.byteOffset,f.length),herd=[]
 for(let j=0;j<f.length;j+=5)if(g[j+1]===0){
  const id=g[j],ptr=m.wildCondition(id)
  if(!ptr)continue
  const [hunger,thirst,ill,action]=new Float32Array(m.memory.buffer,ptr,4)
  const p=m.wildRanges(id)
  const [food,water,speed,pace]=p?new Float32Array(m.memory.buffer,p,4):[]
  herd.push({id,x:f[j+2],y:f[j+3],hunger,thirst,ill,action,food,water,speed,pace})
 }
 return herd
}
// Needs alone are counted here, so nobody they like stands in the way.
m.charisma(0)
const herd=observe()
assert(herd.length>=2)
for(const key of ['thirst','hunger','ill'])assert(new Set(herd.map(o=>o[key])).size>1)
const u=Math.round(herd[0].x)+12,v=Math.round(herd[0].y)
assert(m.edit(u,v,Math.round((m.elevation(u,v)-1.2)*100),30))
assert(m.pourWater(u,v,60))
for(let i=0;i<40;i++)m.flowStep(.25)
// Demand both resources. At 78% food the herd no longer needs to eat.
for(const o of herd)m.seasonNeeds(o.id,.74,.97,0)
const drinks=new Set(),meals=new Set(),homes=new Set()
// Allow the outer members of the expanded survey herd to reach the bank, and
// time to lie down after the meal before anyone looks for a new home.
for(let j=0;j<2600&&homes.size<herd.length;j++)for(const a of observe()){
 if(a.action===18&&a.thirst<.4)drinks.add(a.id)
 if(drinks.has(a.id)&&a.action===2&&a.hunger<.28)meals.add(a.id)
 const ptr=m.wildPlan?.(a.id)
 if(!ptr)continue
 const [food,fx,fy,water,wx,wy,settled,hx,hy]=new Float32Array(m.memory.buffer,ptr,9)
 if(meals.has(a.id)&&settled&&food&&water){
  assert(m.waterDepth(wx,wy)>.02)
  assert(m.waterDepth(hx,hy)<.02)
  assert(m.wildForage(fx,fy,0,1))
  homes.add(a.id)
 }
}
console.log({drinks:drinks.size,meals:meals.size,homes:homes.size})
assert(drinks.size>=herd.length/2&&meals.size>=drinks.size*.7&&homes.size>=meals.size*.7)
assert.equal(m.wildForage(u,v,0,1),0,'no grazing underwater')
// Force another thirsty interval without teleporting or resetting the herd.
for(const id of homes)m.seasonNeeds(id,.75,.95,0)
const returned=new Set()
for(let j=0;j<200&&returned.size<2;j++)for(const a of observe()){
 if(homes.has(a.id)&&a.action===18&&a.thirst<.6)returned.add(a.id)
}
assert(returned.size>=2,'settled grazers should revisit water')
console.log('Repeat visits to the player-created water source',returned.size)
