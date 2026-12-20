// A finite lake with four new downhill outlets. Use only game operations,
// including the same level brush and 30 Hz flow clock as the live world.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const m=new WebAssembly.Instance(new WebAssembly.Module(readFileSync('public/earth3d.wasm'))).exports
m.prepare();m.bake();m.liveFlow(1)
const x=400,y=138,amount=140
const directions=[[1,0],[0,1],[-1,0],[0,-1]]
const tick=t=>{for(let i=0;i<t*4;i++)m.flowStep(.25)}
const line=()=>m.terrainLevel(x,y)
const water=(u,v)=>m.floodAt(x+u,y+v)
const at=d=>directions.map(([a,b])=>water(a*d,b*d))
function excavate(from,to){
 for(const [a,b] of directions)for(let d=from;d>=to;d-=2)
  assert(m.edit(x+a*d,y+b*d,480-10*(d-6),29))
}
// Integrate the actual metre cells. Count every cell once including the
// banks, with no dependence on the solver's own volume accumulator.
function budget(){
 let lake=0
 const arms=[0,0,0,0]
 for(let u=-30;u<=30;u++)for(let v=-30;v<=30;v++){
  const w=water(u,v)
  assert(w>=0&&Number.isFinite(w))
  if(Math.max(Math.abs(u),Math.abs(v))<=9)lake+=w
  else arms[Math.abs(u)>Math.abs(v)?u>0?0:2:v>0?1:3]+=w
 }
 const outside=arms.reduce((sum,n)=>sum+n,0)
 assert(Math.abs(amount-lake-outside)<.01,{lake,outside})
 assert.equal(m.floodOut(),0)
 assert.equal(m.floodLimited(),0)
 return {lake,arms}
}
assert(m.edit(x,y,500,31))
assert(m.pourWater(x,y,amount))
tick(120)
const full=line()
assert.equal(m.waterWork(),0)
assert(m.waterDepth(x,y)>1)
assert(Math.abs(budget().lake-amount)<.01)
excavate(26,14);tick(3)
assert.equal(line(),full)
assert.deepEqual(budget().arms,[0,0,0,0],'intact banks must hold')
excavate(12,6)
for(const [a,b] of directions)for(let d=8;d<=26;d+=2)
 assert(m.elevation(x+a*d,y+b*d)<m.elevation(x+a*(d-2),y+b*(d-2)))
assert(at(25).every(w=>w===0))
tick(1)
const first=budget(),lower=line()
assert(lower<full-.02&&first.arms.every(v=>v>0))
assert(at(10).every(w=>w>.01)&&at(21).every(w=>w===0))
tick(2)
assert(at(15).every(w=>w>.05)&&at(25).every(w=>w===0))
tick(4)
const mid=budget()
assert(at(25).every(w=>w>.01))
assert(mid.lake<first.lake&&line()<lower)
for(let i=0;i<400&&m.waterWork();i++)tick(1)
const drained=budget()
assert(drained.lake<.01&&drained.arms.every(v=>v>25))
assert(m.waterDepth(x,y)<.001&&line()<full-1)
assert.equal(m.waterWork(),0)
tick(600)
assert.deepEqual(budget(),drained)
console.log('Static lake to four downhill branches (m³)',{amount,first,mid,drained,drop:full-line()})
