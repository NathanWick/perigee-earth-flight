import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const m=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
m.prepare();m.bake();m.seedVillage()
const c=new Float32Array(m.memory.buffer,m.config(),256)
const layers=new Int32Array(m.memory.buffer,m.batches(),12)
c.set([40,165,1.72,1,0,0,1.35,1,0,0,0,0,1,0,1,0,0])
c[128]=1;c[131]=1;c[129]=6.5
c.set([1,-.6,-.42,.67,1,.45,-.6,-.42,.67],170)
function trip(scale){
 c[1]=165
 assert(Math.abs(m.renderRange(scale)-2240*scale)<.1)
 const revision=m.worldRevision()
 let trees=0,land=0,grass=0,count=0
 // Finish with a stationary sample at exactly the same endpoint.
 // While moving, the scheduler refreshes land at different points on
 // each run. A detailed riverbank can enter the last metre of view.
 for(let j=0;j<=90;j++){
  if(j<90){c[1]+=.22;c[3]+=1/30}
  else c[3]+=1
  m.render(1280,720,2,0)
  if(layers[8]>=0){trees+=layers[9];count++}
  if(layers[2]>=0)land=Math.max(land,layers[3])
  if(layers[10]>=0)grass=Math.max(grass,layers[11])
  assert(m.triangles()>0&&m.triangles()<333333)
  m.renderRange(scale);assert.equal(m.worldRevision(),revision)
 }
 assert(count>2)
 return [Math.round(trees/count/3),land/3,grass/3]
}
const near=trip(.7),medium=trip(1.1),far=trip(1.5),ultra=trip(2),extended=trip(2.6)
console.log('Trees, terrain, grass triangle counts across the same 19.8 m run',near,medium,far,ultra,extended)
for(let i=0;i<3;i++)assert(near[i]<medium[i]&&medium[i]<=far[i])
assert(extended[0]>ultra[0],'260% extends the forest past 4.48 km')
assert(ultra[0]>far[0], '200% should show more distant crowns')
