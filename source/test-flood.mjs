import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const m=new WebAssembly.Instance(new WebAssembly.Module(readFileSync('public/earth3d.wasm'))).exports
m.prepare();m.bake();m.liveFlow(1)
const step=seconds=>{for(let i=0;i<seconds*30;i++)m.flowStep(1/30)}
// Existing Frostcut Gorge. Leave a channel, close it, open a breach.
const x=0,y=3600,level=()=>m.terrainLevel(x,y+4),base=level()
assert(m.waterDepth(x,y)>2)
assert.equal(m.edit(-15,y,1,36),24)
step(3);assert(Math.abs(level()-base)<.01)
assert.equal(m.edit(-3,y,1,36),24)
assert.equal(m.edit(9,y,1,36),24)
step(.25)
const rising=level()
step(2)
assert(level()>base+.1&&rising>base&&rising<level())
assert.equal(m.waterDepth(x,y),0)
console.log('Gorge stage',base,rising,level())
for(let a=-2;a<=2;a++)for(let b=-1;b<=0;b++)
 assert(m.edit(a,y+b,Math.round(m.elevation(a+.5,y+b+.5))-1,0))
step(4)
assert(Math.abs(level()-base)<.01&&m.waterDepth(x,y)>2)
m.resetWorld()
const a=36,b=138,z=Math.round(m.elevation(a,b))
for(let i=0;i<2;i++)for(let u=-4;u<=4;u++)for(let v=-19;v<=20;v+=2)
 m.edit(a+u,b+v,Math.round((z-2.5-.05*v)*100),29)
// First leave the east shoulder open. Water should wrap around the
// wall, without going through its solid centre. Then close the gap.
for(let j=0;j<4;j++)assert.equal(m.edit(a-6,b,1,36),24)
assert(m.pourWater(a,b-9,120))
step(7)
assert(m.floodAt(a+6,b)>.1&&m.floodAt(a+6,b+1)>.05)
assert.equal(m.floodAt(a,b),0)
m.clearFlood()
for(let j=0;j<4;j++)assert.equal(m.edit(a+6,b,1,36),24)
assert(m.pourWater(a,b-9,120))
step(7)
const depth=v=>m.waterDepth(a,b+v)
assert.equal(depth(3),0)
assert(depth(-2)>.4)
assert(Math.abs(m.floodVolume()-120)<.001)
// Remove only the masonry. The open notch passes water immediately.
const notch=[]
for(let dx=-2;dx<=2;dx++)for(let dy=-1;dy<=0;dy++){
 const top=Math.round(m.elevation(a+dx,b+dy))
 for(let k=1;k<=4;k++){
  const cell=[a+dx,b+dy,top-k]
  assert.equal(m.solidAt(...cell),2)
  assert(m.edit(...cell,0))
  notch.push(cell)
 }
}
step(6);assert(depth(3)>.05&&depth(14)<.01)
step(12);assert(depth(14)>.02)
assert(Math.abs(m.floodVolume()+m.floodOut()-120)<.001)
// Repeat with a breach that also excavates the bed. The same finite
// pour must first fill the depression to the height of the far sill.
m.clearFlood()
for(const cell of notch.reverse())assert(m.edit(...cell,2))
assert(m.pourWater(a,b-9,120))
step(7)
assert.equal(depth(3),0)
assert(m.edit(a,b,z,8))
step(6)
assert(depth(0)>1&&depth(3)<.01&&depth(14)<.01)
assert(Math.abs(m.floodVolume()-120)<.001)
step(4);assert(depth(3)>.05&&depth(14)<.01)
step(8);assert(depth(14)>.02)
assert(Math.abs(m.floodVolume()+m.floodOut()-120)<.001)
assert(m.floodMap(0,161))
assert(!m.pourWater(0,0,99999))
m.clearFlood()
assert.equal(m.floodVolume(),0)
assert.equal(depth(-2),0)
for(const amount of [100,600,2400]){
 assert(m.pourWater(a,b,amount))
 step(5)
 assert(Math.abs(m.floodVolume()+m.floodOut()-amount)<.02)
 m.clearFlood()
}
// A release in an unaltered river joins the natural water supply,
 // closes the finite event and leaves the original bed height intact.
m.resetWorld();m.liveFlow(1)
const original=m.waterDepth(-3600,0)
assert(original>1&&m.pourWater(-3600,0,100))
step(6)
assert(m.floodOut()>99.99&&m.floodVolume()<.01)
assert.equal(m.waterWork()&8,0)
assert.equal(m.waterDepth(-3600,0),original)
console.log('River receipt and sleeping confirmed')
console.log('River dam + breach, finite volume, arrival order, readout and all pour sizes passed')
