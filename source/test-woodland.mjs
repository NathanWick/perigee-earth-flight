import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const m=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
m.prepare();m.bake();m.seedVillage()
const c=new Float32Array(m.memory.buffer,m.config(),256)
function census(){
 const cells=new Map()
 for(let y=-30;y<30;y+=2)for(let x=-106;x< -46;x+=2){
  if(!m.findTree(x,y,0,m.terrainLevel(x,y),0))continue
  const [a,b,h]=c.slice(162,165)
  cells.set([Math.floor(a),Math.floor(b)].join(','),[a,b,h])
 }
 return cells
}
const pop=census()
console.log('Trees in 60 m square',pop.size)
assert(pop.size>38)
for(const [x,y] of pop.values())assert(m.petTrunk(x,y,.12))
const [x,y]=[...pop.values()].find(t=>t[2]<8.4)
assert(m.treeSpan(x,y,0))
assert(m.findTree(x,y-1.4,0,m.elevation(x,y-1.4),0))
assert(Math.hypot(x-c[162],y-c[163])<.01)
m.slide(x,y-.64,0,.44);assert(c[121]<.41)
m.fell(Math.floor(x),Math.floor(y))
assert(!m.petTrunk(x,y,.12))
m.slide(x,y-.64,0,.44);assert(Math.abs(c[121]-.44)<.001)
assert.equal(census().size,pop.size-1)
m.clearGrove();assert.deepEqual(census(),pop)
for(const winter of [1,0])for(const detail of [0,1,2]){
 c.set([-73,8,1.72,26,0,0,1.18,1,0,0,0,0,1,0,1,0,0])
 c[128]=1;c[131]=winter;c[144]=detail
 m.render(720,416,1,0)
 console.log('Tree view',winter,detail,m.triangles())
 assert(m.triangles()>1000&&m.triangles()<325000)
}
