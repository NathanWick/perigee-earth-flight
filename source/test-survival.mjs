import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
// Drive the production census clock with four independently measured animals.
const values=new Float32Array(8*6),removed=new Set(),fallen=[]
const animals=[1,2,3,4].map(id=>({id,type:0,x:id*120,y:8,z:7,k:1,a:.5}))
const m={
 memory:values,needs:id=>id*24,waterDepth:()=>0,terrainLevel:()=>7,soilAt:()=>0,
 seasonNeeds(id,...sample){values.set(sample,id*6)},eraseAnimal:id=>removed.add(id)
}
const s={body:0,walk:true,time:0},trail={nearby:()=>animals,collapse:(o,cause)=>fallen.push([o.x,cause])}
const species=['Red deer']
const run=Function('s','trail','alpine','lifeProfiles','species',readFileSync('public/matter.js','utf8')+readFileSync('public/kinds.js','utf8')+readFileSync('public/things.js','utf8')+readFileSync('public/wildlife-clock.js','utf8')+';return wildlifeClock')
const clock=run(s,trail,{hydro:()=>m},[{food:'graze',scale:1,sexes:{kg:160}}],species)
let day=0
function tick(n,drink=false){
 for(let i=0;i<n;i++){
  for(const {id} of animals)values.set([id===2?1:.15,id===1||id===3&&!drink?1:.2,0,-1,-1,0],id*6)
  s.time++
  clock.observe(day+=1/86400,1/86400)
 }
}
tick(40)
const injured=clock.vitals(3).health
assert(injured>0&&injured<.6)
const copy=structuredClone(clock.snapshot())
clock.restore(copy,day)
tick(25,true)
assert(clock.vitals(3).health>injured)
tick(100,true)
assert.deepEqual(fallen,[[120,'Dehydration'],[240,'Starvation']])
assert.equal(clock.table()[0][4],2)
removed.clear()
clock.restore(JSON.parse(JSON.stringify(clock.snapshot())),day)
assert.deepEqual([...removed],[1,2])
tick(2,true)
assert.equal(fallen.length,2)
assert.equal(clock.snapshot().losses.length,2)
assert(clock.vitals(3).health>0&&clock.vitals(4).health>0)
clock.restore(null)
assert.equal(clock.snapshot().losses.length,0)
console.log('Thirst, hunger, rescue, location, reload, cause counts and isolation passed')
