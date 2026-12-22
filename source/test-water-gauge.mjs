import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const m=new WebAssembly.Instance(new WebAssembly.Module(read(process.argv[2]||'public/earth3d.wasm'))).exports
m.prepare();m.bake();m.liveFlow(1)
const gauge=Function(read('public/water-gauge.js','utf8')+';return waterSampler()')()
const actor={}
const measure=(x,y,t=0,a=actor,z=m.terrainLevel(x,y))=>gauge.read(m,a,x,y,z,false,t)
const x=54,y=140
assert.equal(measure(x,y).amount,0)
assert(m.spillTin(x,y))
const pour=measure(x,y,1)
assert.equal(pour.kind,4)
assert(Math.abs(pour.amount-3.17)<.01)
assert(Math.abs(pour.rate-190.2)<.1)
assert.equal(measure(x,y,2).rate,0)
assert(m.scoopTin(x,y))
assert(Math.abs(measure(x,y,3).rate+190.2)<.1)
assert.equal(measure(x+1,y,4).rate,null)
assert.equal(measure(x+1,y,5,{}).rate,null)
assert.equal(measure(x+1,y,5).rate,null)
gauge.reset();assert.equal(measure(x+1,y,6).rate,null)
assert.equal(measure(x+1,y,100).rate,null)
assert.equal(measure(7200,130).kind,1)
assert.equal(measure(0,3600).kind,2)
assert.equal(measure(3600,-3600).kind,3)
const before=m.floodVolume()
const t=performance.now()
for(let i=0;i<200;i++)measure(0,3600,i)
const ms=(performance.now()-t)/200
assert.equal(m.floodVolume(),before)
console.log('F3 water · 12 L in/out, sign, motion/reset, salt, river, lake and passive reads passed ·',ms.toFixed(3),'ms/reading')
