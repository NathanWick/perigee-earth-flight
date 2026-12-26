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

// Survey material starts entering the GPU render at 48 m. Keep the dry
// terrain mask as a crest crosses each mesh ring, even in a high view.
for(const range of [45,68,120,170,215]){
 c.set([x,-range,range,2,0,-1,1.12,1,0,0,0,.707,.707,0,.707,-.707,0])
 c[20]=c[128]=c[131]=1;c[21]=17
 m.render(660,382,2,0)
 const ranges=new Int32Array(m.memory.buffer,m.batches(),12)
 const start=m.last()?m.first():ranges[2],count=m.last()?m.last()-start:ranges[3]
 assert(start>=0&&count>0)
 const v=new Float32Array(m.memory.buffer,m.geometry()+16*start,4*count)
 const rgba=new Uint32Array(v.buffer,v.byteOffset,v.length)
 let dry=0,wet=0
 for(let k=0;k<v.length;k+=4){
  const u=v[k],y=(v[k+2]+v[k+1])/1.414-range
  if(Math.abs(u)>4)continue
  // 209 to 239 mean the same as 255, with the slope of the land. 2 to 60 are water.
  const code=rgba[k+3]>>>24,water=code>1&&code<61,full=water||code===255||code>208&&code<240
  if(Math.abs(y)<.15){
   assert(code<=241&&!full,'river overlay on dry crest at '+range)
   dry++
  }
  if(Math.abs(y-16)<.15&&full)wet++
 }
 assert(dry&&wet,'missing crest or reservoir at '+range)
}
console.log('Dry crest and wet reservoir kept separate through 215 m of camera travel')
// Even a small gap between two arms can feed the entire reach. The
// guide must identify a real wet route and disappear when it closes.
m.resetWorld();m.liveFlow(1)
for(let i=-24;i<=24;i+=2)if(Math.abs(i)>6)for(let j=0;j<4;j++)m.edit(x+i,0,0,20)
step(2)
assert.equal(m.riverStatus(x+8,0),1)
assert(m.riverGap(x+8,0,2))
const gapX=m.riverGap(x+8,0,0),gapY=m.riverGap(x+8,0,1)
assert(m.waterDepth(gapX,gapY)>0)
for(let i=-6;i<=6;i+=2)for(let j=0;j<4;j++)m.edit(x+i,0,0,20)
step(2)
assert.equal(m.riverStatus(x+8,0),3)
assert(!m.riverGap(x+8,0,2))
console.log('Open bypass detected and closed by joining the two embankments')
