import assert from 'node:assert/strict'
import {m} from './earth-fixture.mjs'

const c=new Float32Array(m.memory.buffer,m.config(),256)
const length=new Int32Array(m.memory.buffer,m.walkLengths(),64)
const total=m.enableWalkTrees()
assert.equal(length.reduce((a,b)=>a+b,0),total)
const models=new Float32Array(m.memory.buffer,m.walkModels(),7*total)
assert(models.every((v,i)=>i%7===3||Number.isFinite(v)))
const counts=new Int32Array(m.memory.buffer,m.walkCounts(),64)
c[128]=c[131]=c[20]=1
c.set([1,-.6,-.42,.67,1,.45,-.6,-.42,.67],170)
function walk(x,y,turn=0,h=1.72){
 const a=Math.cos(turn),b=Math.sin(turn)
 c.set([x,y,h,c[3]+1/30,0,0,1.235,a,-b,0,0,0,1,b,a,0,0])
 c[21]=m.walkHeight(x,y)
 m.render(960,600,2,0)
 const n=m.walkVisible()
 const sites=new Float32Array(m.memory.buffer,m.walkSites(),12*n)
 const trees=new Map()
 let i=0
 for(let k=0;k<64;k++)for(let j=0;j<counts[k];j++,i+=12){
  const dx=sites[i],dy=sites[i+1],key=[(x+dx).toFixed(2),(y+dy).toFixed(2)].join(',')
  trees.set(key,[k,...sites.slice(i+3,i+10)])
 }
 assert.equal(i,n*12)
 return trees
}
// Force repeated rebuilds through the former branch cutoffs, including
// the lowest quality and distance settings. Identify trees by world site.
assert(m.groundsTree(0,75,10,11))
const key='0.00,75.00'
const reference=walk(0,12).get(key)
assert(reference&&length[reference[0]]>3000)
for(const level of [2,0,1]){
 c[144]=level
 m.treeRange(level===2?.7:1)
 for(let y=12;y<=72;y+=3)assert.deepEqual(walk(0,y).get(key),reference,'tree changed at '+y)
}
assert(!walk(0,55,Math.PI).has(key))
assert.deepEqual(walk(0,55).get(key),reference)
m.targetSite(1,0,75)
walk(0,72)
assert(m.walkSelected()>=0)
m.fell(0,75)
assert(!walk(0,72).has(key))
m.clearGrove()
assert.deepEqual(walk(0,72).get(key),reference)
assert.equal(walk(0,72,0,155).size,0)
assert.deepEqual(walk(0,72).get(key),reference)
for(const [x,y] of [[110,195],[3530,3580]]){
 const a=walk(x,y),b=walk(x,y+9)
 let common=0
 for(const [key,shape] of a){
  const [u,v]=key.split(',').map(Number)
  if(Math.hypot(u-x,v-y)>72||v-y<16||Math.abs(u-x)>.75*(v-y-9))continue
  assert.deepEqual(b.get(key),shape,'missing or replaced tree '+key)
  common++
 }
 assert(common>4)
 console.log(common,'unchanged foreground trees through a 9 m walk',x,y)
}
