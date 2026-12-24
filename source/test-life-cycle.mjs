// The generated web, simulation and census must agree on one animal's life.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {m} from './earth-fixture.mjs'
const profiles=Function(read('public/lives.js','utf8')+';return lifeProfiles')()
assert.equal(profiles.length,144)
for(const [t,p] of profiles.entries()){
 assert(p.habitat&&p.food&&p.home&&p.lifeYears>0)
 assert(['air','water'].includes(p.breath))
 if(p.food==='hunt'||p.food==='fish')assert(p.prey.length,t)
 for(const [i,q] of profiles.entries()){
  assert.equal(!!m.dietMatch(t,i),p.prey.includes(i))
  assert.equal(q.predators.includes(t),p.prey.includes(i))
 }
}
assert(profiles[0].predators.includes(16))
assert.equal(profiles[12].breath,'air')
assert.equal(profiles[12].habitatType,'aquatic')
assert.equal(profiles[24].breath,'water')
assert.equal(profiles[80].habitatType,'underground')
assert.equal(profiles[80].food,'nectar')

// Tick the census at ordinary speed. One deer is near the end of its
// life. A second cannot surface. A fish in the same pool can breathe.
const samples=new Float32Array(128),deaths=[]
const animals=[0,0,24,0,0].map((type,i)=>({id:i+1,type,x:i+1,y:0,z:.7,k:1,a:0}))
animals[4].z=3.1 // swimming at the surface over the same deep water
const s={walk:true,time:0},trail={nearby:()=>animals,collapse:(o,cause)=>deaths.push([o.id,cause])}
const mesh={
 memory:samples,needs:id=>id*48,animalAssessment:id=>id*48,
 seasonNeeds:(id,...v)=>samples.set(v,id*12),eraseAnimal(){},
 waterDepth:x=>x>1&&x!==4?3:0,terrainLevel:x=>x>1&&x!==4?3:0
}
const clock=Function('s','trail','lifeProfiles','alpine','species',read('public/kinds.js','utf8')+read('public/things.js','utf8')+read('public/wildlife-clock.js','utf8')+';return wildlifeClock')(s,trail,profiles,{hydro:()=>mesh},profiles)
clock.restore({seed:113})
for(const {id} of animals)samples.set([.12,.16,0,-1,-1,0,id===1?.999999:.3],id*12)
function tick(n){
 for(let i=0;i<n;i++){
  samples[4*12+4]=s.time===0?0:-1
  clock.observe(++s.time/86400,1/86400)
 }
}
tick(1)
const due=clock.vitals(4).pee
assert(due>s.time/86400&&due<81/86400)
tick(10)
assert.deepEqual(deaths,[[1,'Old age']])
tick(80)
assert.deepEqual(deaths,[[1,'Old age'],[2,'Drowning']])
assert(!clock.loss(3))
assert(!clock.loss(5))
assert(clock.snapshot().traces.some(r=>r[5]===1))
const save=structuredClone(clock.snapshot())
clock.restore(save,s.time/86400)
assert.equal(clock.loss(1).cause,'Old age')
assert.equal(clock.loss(2).cause,'Drowning')
assert(clock.vitals(4).age>.3)
console.log('144 food webs, air vs water, aging, delayed traces and mortality replay passed')
