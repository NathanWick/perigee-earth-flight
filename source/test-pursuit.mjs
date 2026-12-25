// Both trials use the same individuals, starting separation and terrain.
// Only the impairment of the hunter and prey is exchanged.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {m} from './earth-fixture.mjs'
const c=new Float32Array(m.memory.buffer,m.config(),256)
c[144]=2;c[170]=c[174]=1;c[177]=.6;c[178]=.8;c[173]=.35;c[131]=1
const x=-3500,y=-3500,deer=12805,lion=12809
assert(m.dietMatch(16,0)&&!m.dietMatch(0,16))
const pair=[[lion,16,x,y,0,1.24],[deer,0,x+5,y,0,1]]
for(const weakDeer of [false,true]){
 m.resetWorld()
 let chase=false,flee=false,caught=false
 for(let i=0;i<80;i++){
  const time=1+i*.1
  c.set([x,y-9,1.72,time,0,0,1.235,1,0,0,0,0,1,0,1,0,0])
  c[20]=c[128]=1;c[21]=m.elevation(x,y-9);c[134]=1;c[147]=0
  for(const a of pair)m.wildGuest(...a)
  m.prepareFrame(300,180,1,0);m.visualPass(1)
  if(!i){
   m.seasonNeeds(lion,.94,.18,weakDeer?0:1)
   m.seasonNeeds(deer,.23,.18,weakDeer?1:0)
  }
  const [a,b]=pair.map(([id])=>new Float32Array(m.memory.buffer,m.wildPlan(id),12).slice())
  if(a[10]===8&&a[0]===5&&a[11]===0&&a[9]<1)chase=true
  if(b[10]===4)flee=true
  if(!m.wildCatch())continue
  const data=new Float64Array(m.memory.buffer,m.wildCatch(),8)
  assert.deepEqual([...data.slice(0,3)],[deer,0,16])
  const clock=Function('s','trail','alpine',
   ['wild','lives','matter','kinds','things','wildlife-clock'].map(n=>readFileSync('public/'+n+'.js','utf8')).join('\n')+';return wildlifeClock')(
    {walk:true,time},{nearby:()=>[]},{hydro:()=>m})
  clock.observe(1,1/86400)
  assert.equal(clock.carcass(m).cause,'Predation · Lion')
  const saved=JSON.parse(JSON.stringify(clock.snapshot()))
  clock.restore(saved,1)
  assert.equal(clock.loss(deer).cause,'Predation')
  assert(m.isErased(deer))
  caught=true
  break
 }
 console.log({weakDeer,chase,flee,caught})
 assert(chase&&flee)
 assert.equal(caught,weakDeer)
}
