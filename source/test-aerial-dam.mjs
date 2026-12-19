// Same 20 m Raise stroke as personal flight, using the real Ember Canyon.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const m=new WebAssembly.Instance(new WebAssembly.Module(readFileSync('public/earth3d.wasm'))).exports
m.prepare();m.bake();m.liveFlow(1)
const x=-3600,c=new Float32Array(m.memory.buffer,m.config(),256)
const step=s=>{for(let i=0;i<s*30;i++)m.flowStep(1/30)}
const d=(u,v)=>m.waterDepth(x+u,v)
function raise(u){for(let k=0;k<16;k++)assert(m.edit(x+u,0,0,22))}
for(let i=-24;i<=24;i+=8)raise(i)
step(40)
assert.equal(m.riverStatus(x,0),3)
assert(d(0,16)>6&&d(-10,-15)<.01)
let total=0,maxOver=0
for(let z of [18,35,55,70,90,115,140]){
 c.set([x+23,-z,z,1,0,-1,1.12,1,0,0,0,.707,.707,0,.707,-.707,0])
 c[20]=c[128]=c[131]=1;c[21]=17
 m.render(660,382,2,0)
 for(let u=-32;u<=32;u++)for(let y=-10;y<=30;y++){
  if(d(u,y)<.3)continue
  total++
  maxOver=Math.max(maxOver,m.drawHeight(x+u,y)-m.terrainLevel(x+u,y))
 }
}
assert(total>8000&&maxOver<.12,'Terrain occluded water by '+maxOver)
console.log(total,'wet samples at seven camera positions, max overshoot',maxOver)
// The channel must not refill on a timer before the overflow reaches it.
const lip=[m.riverLip(x,0,0),m.riverLip(x,0,1)]
assert(lip[0]<x-24)
for(let i=0;i<180&&m.riverStatus(x,0)===3;i++)step(.2)
assert.equal(m.riverStatus(x,0),4)
assert.equal(d(-10,-15),0)
step(3)
assert(m.waterDepth(...lip)>.05&&d(-10,-15)<.05)
step(10)
assert(d(-10,-15)>1&&d(0,0)===0)
for(let i of [-32,-40,32,40])raise(i)
step(16)
assert.equal(m.riverStatus(x,0),3)
assert(d(-10,-15)<.05)
assert(m.riverGauge(x,0)>5)
console.log('Side spill, delayed return and bank extensions passed')
