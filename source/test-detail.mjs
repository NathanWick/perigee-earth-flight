// Exercise the actual retained buffers. A stationary camera should react
// immediately to a setting change, without advancing the world's revision.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const m=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
m.prepare();m.bake();m.seedVillage()
const c=new Float32Array(m.memory.buffer,m.config(),256)
const ranges=new Int32Array(m.memory.buffer,m.batches(),12)
c.set([40,165,1.72,1,0,0,1.35,1,0,0,0,0,1,0,1,0,0])
c[128]=1;c[131]=1;c[129]=6.5
c.set([1,-.6,-.42,.67,1,.45,-.6,-.42,.67],170)
const revision=m.worldRevision()
const floor=m.walkHeight(40,165)
const width=m.renderRange(1)
function count(scale){
 const value=m.detailRange(scale)
 assert(Math.abs(value-Math.max(.7,Math.min(1.8,scale)))<1e-5)
 assert.equal(m.renderRange(1),width)
 m.render(1280,720,2,0)
 const groups=[2,8,10]
 const sizes=groups.map(i=>{
  assert(ranges[i]>=0&&ranges[i+1]>0)
  return ranges[i+1]/3
 })
 assert(m.triangles()<366666)
 // An unchanged slider must not force a rebuild every frame.
 m.detailRange(scale);m.render(1280,720,2,0)
 for(const i of groups)assert.equal(ranges[i],-1)
 assert.equal(m.worldRevision(),revision)
 assert.equal(m.walkHeight(40,165),floor)
 return sizes
}
const short=count(.2),normal=count(1),long=count(5)
for(let i=0;i<3;i++)assert(short[i]<normal[i]&&normal[i]<long[i])
assert.deepEqual(count(.7),short)
const sizes=[]
for(const k of [.7,1,1.3,2.5,3.5]){
 assert(Math.abs(m.treeRange(k)-k*.7)<.001)
 const sizesAt=count(1)
 assert.equal(sizesAt[0],normal[0]);assert.equal(sizesAt[2],normal[2])
 sizes.push(sizesAt[1])
 m.detailRange(.7)
}
console.log('Tree pass triangles',sizes)
assert(sizes[0]<sizes[1]&&sizes[1]<sizes[2]&&sizes[2]<sizes[3]&&sizes[3]<sizes[4])
assert.equal(m.treeRange(1),m.detailRange(.7))
m.renderRange(1.5);m.detailRange(1.8)
for(const [x,y] of [[0,0],[-75,20],[40,165]]){
 c[0]=x;c[1]=y
 m.render(1280,720,2,0)
 assert(m.triangles()<366666)
 assert(ranges[9]>0&&ranges[11]>0)
}
assert.equal(m.worldRevision(),revision)
// Old profiles with only one slider retain that preference. Persist the
// independent detail preference without changing the outer visibility.
const script=read('public/play.js','utf8')
const setup=Function('$','earthBoot','localStorage',script.slice(script.indexOf(' function distanceSetting('),script.indexOf(' let selected=')))
const store=new Map([['perigee.renderDistance','130']])
const storage={setItem:(k,v)=>store.set(k,v),getItem:k=>store.get(k)}
function open(){
 const nodes={},state={}
 const $=id=>nodes[id]??={setAttribute(){},get valueAsNumber(){return Number(this.value)}}
 setup($,{state},storage)
 return {state,nodes}
}
const {state,nodes}=open()
assert.deepEqual(state,{range:1.3,detailRange:1,treeRange:2.5,fullDetail:2000,highlight:true})
store.delete('perigee.renderDistance')
assert.equal(open().state.range,2)
store.set('perigee.renderDistance','130')
nodes.targetTint.onclick();assert.equal(state.highlight,false)
nodes.detailDistance.value='170';nodes.detailDistance.oninput()
nodes.treeDetailDistance.value='220';nodes.treeDetailDistance.oninput()
nodes.detailHeight.value='3500';nodes.detailHeight.oninput()
assert.deepEqual(open().state,{range:1.3,detailRange:1.7,treeRange:2.2,fullDetail:3500,highlight:false})
console.log('Independent high-detail radius, retained mesh updates and settings reload passed',short,normal,long)
