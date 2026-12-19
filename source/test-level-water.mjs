// Same 20 m Raise stroke as personal flight, using the real Ember Canyon.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const m=new WebAssembly.Instance(new WebAssembly.Module(readFileSync('public/earth3d.wasm'))).exports
m.prepare();m.bake();m.liveFlow(1)
const x=-3600,c=new Float32Array(m.memory.buffer,m.config(),256)
const step=s=>{for(let i=0;i<s*30;i++)m.flowStep(1/30)}
const d=(u,v)=>m.waterDepth(x+u,v)
function raise(u){for(let k=0;k<16;k++)assert(m.edit(x+u,0,0,22))}
const z=(u,v)=>m.terrainLevel(x+u,v)
// A deep excavation straddles the original shoreline. Two faces of
// the same body used to differ by 3.16 m even after the solver slept.
for(let i=0;i<13;i++)assert(m.edit(x+19,0,0,25))
step(70)
const gap=Math.abs(z(18,0)-z(19,0))
assert(d(19,0)>14&&gap<.08)
console.log('Bank difference',gap)
// Simulate a long solo journal of dry earthworks before entering Ember.
m.resetWorld()
for(let i=0;i<150;i++)assert(m.edit(200+i%15*48,400+Math.floor(i/15)*48,0,22))
let high=0
for(let i=0;i<30;i++){
 assert(m.edit(x,0,0,22))
 step(.1)
 if(i<3)continue
 assert.equal(d(0,0),0)
 if(i%5!==4)continue
 c.set([x,0,54,i,.88,-1,1.51,1,0,0,0,1,0,0,0,-1,0])
 c[20]=c[131]=1;c[21]=17
 m.render(576,414,1,0)
 const end=m.triangles()*3,n=m.waveVertices()
 assert(n>120)
 const v=new Float32Array(m.memory.buffer,m.geometry()+(end-n)*16,n*4)
 for(let j=0;j<v.length;j+=4)if(Math.abs(v[j])<38&&Math.abs(v[j+1])<25)high=Math.max(high,71-v[j+2])
}
assert(!m.flowLimited()&&high>16&&high<18&&z(0,0)>48)
console.log('High wave next to dry crest',high,z(0,0))
// Both sides of the fine/coarse boundary must recede after a breach.
m.resetWorld()
for(let i=-24;i<=24;i+=8)raise(i)
step(90)
function profile(){
 const heights=[]
 for(let y=80;y<=340;y++){
  let u=Math.round(62*Math.sin(.007*y)+20*Math.sin(.016*y))
  assert(d(u,y)>1)
  heights.push(z(u,y))
 }
 return heights
}
const full=profile()
for(let i=0;i<=16;i++){m.edit(x,0,0,25);step(.1)}
const release=profile()
assert.equal(m.riverStatus(x,0),1)
const variation=Math.max(...release)-Math.min(...release)
assert(variation<.15&&release[0]<full[0]&&release.at(-1)>full.at(-1)-1,variation)
step(25)
assert(profile().at(-1)<release.at(-1)-1)
console.log('Spread on opening across 260 m',variation)
// Raise the bed of a finite pond. Its displaced water must stay in play.
m.resetWorld()
const a=430,b=250
for(let u=-9;u<10;u+=3)for(let v=-9;v<10;v+=3)m.edit(a+u,b+v,1500,31)
m.edit(a,b,1150,31)
assert(m.pourWater(a,b,120))
step(17)
assert(m.floodAt(a,b)>1)
for(let i=0;i<2;i++){assert(m.edit(a,b,0,20));step(.1)}
assert(m.floodAt(a,b)<.001&&Math.abs(m.floodVolume()-120)<.001)
console.log('After raising the bed',m.floodVolume(),'m³')
