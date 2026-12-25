import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {m} from './earth-fixture.mjs'
const {gardenModel,checkGarden}=Function(readFileSync('public/crops.js','utf8')+readFileSync('public/garden.js','utf8').split('globalThis.garden=')[0]+';return {gardenModel,checkGarden}')()
const farm=gardenModel(m)
const sites=Array.from({length:1024},(_,i)=>i)
const cohort=()=>sites.map(i=>m.treeGrowth(i,415,100))
const start=cohort(),adults=start.filter(a=>a===1).length
assert(adults>700&&adults<960)
assert(start.some(a=>a<.22))
for(const layer of [0,1]){
 const scales=sites.map(i=>m.plantGrowth(i,415,100,layer))
 assert(Math.min(...scales)<.2&&Math.max(...scales)>.99)
}
farm.advance(730)
const outside=m.treeGrowth(7,480,100)
assert(m.edit(415,100,50,48))
assert.equal(m.regionCover(415,100),2)
assert.equal(m.plantGrowth(7,415,100,1),0)
assert.equal(m.treeGrowth(7,480,100),outside)
farm.advance(500)
assert.equal(m.regionCover(415,100),0)
assert(m.plantGrowth(7,415,100,1)>0)
// Burnt trees stand one to four years. Until then they keep their size, and
// what grows in their place afterwards is young.
assert(cohort().every(a=>a===1||a<.2))
farm.advance(1000)
assert(cohort().every(a=>a<.35),'no burnt tree stands for good')
const snapshot=farm.snapshot()
checkGarden(snapshot)
const regrowth=cohort()
m.resetWorld()
gardenModel(m,snapshot)
assert(m.edit(415,100,50,48))
m.fireDate(730)
assert.deepEqual(cohort(),regrowth)
farm.advance(36524)
checkGarden(farm.snapshot())
assert(sites.some(i=>m.treeAge(i,415,100)<10))
assert(sites.some(i=>m.treeAge(i,415,100)>95))
assert(m.edit(415,100,50,47))
assert(m.edit(415,100,50,48))
farm.advance(400)
assert.equal(m.regionCover(415,100),1,'recovery must leave intentional clearing intact')
console.log('Growth, age distribution, century jump and recovery after fire passed', {adults})

// Test rendered triangles as well as the age function. A scaled axis
// left by the previous model used to turn ordinary snags into spires.
m.resetWorld()
const c=new Float32Array(m.memory.buffer,m.config(),256),batch=new Int32Array(m.memory.buffer,m.batches(),12),v=new Float32Array(m.memory.buffer,m.geometry())
c[20]=c[128]=c[131]=1
for(const [x,y] of [[0,0],[-3600,-3600],[3600,-140],[625,0]]){
 for(const day of [0,3652,36524]){
 m.natureDate(day)
 c.set([x,y,1.72,day+1,0,0,1.19,1,0,0,0,0,1,0,1,0])
 c[21]=m.walkHeight(x,y)
 m.render(960,540,2,0)
 let max=0
 for(let i=batch[8];i<batch[8]+batch[9];i+=3){
  const k=i*4+1,dz=Math.max(v[k],v[k+4],v[k+8])-Math.min(v[k],v[k+4],v[k+8])
  max=Math.max(max,dz)
 }
 assert(batch[9]>3000,'inspect a populated forest batch')
 assert(max>0&&max<24,'oversized trunk at '+[x,y,day]+' with vertical span '+max)
 }
}
