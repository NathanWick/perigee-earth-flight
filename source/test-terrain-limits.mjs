// Large terrain brushes share one compact journal. Fill it, then check that
// the last brush still shapes the ground, a refused one changes nothing,
// and looking up the ground stays quick.
import assert from 'node:assert/strict'
import {performance} from 'node:perf_hooks'
import {m} from './earth-fixture.mjs'
const LIMIT=16384,CUTS=4096
const place=i=>[-200000+(i%128)*900,120000+(i>>7)*900]
const natural=Array.from({length:LIMIT},(_,i)=>m.originalHeight(...place(i)))
const t0=performance.now()
for(let i=0;i<LIMIT;i++)assert.equal(m.edit(...place(i),40,45),1,'brush '+i)
const fill=performance.now()-t0
for(const i of [0,4095,4096,9000,LIMIT-1])
 assert(m.terrainFoot(...place(i),1e5)>natural[i]+1,'brush '+i+' raised the ground')
const [x,y]=place(LIMIT-1),height=m.terrainFoot(x,y,1e5)
assert.equal(m.edit(x,y,40,45),0,'a full journal refuses the next brush')
assert.equal(m.terrainFoot(x,y,1e5),height)
const t1=performance.now()
for(let i=0;i<20000;i++)m.regionBed(-200000+i*5.7,120000+i*5.7)
const lookup=(performance.now()-t1)/20
assert(lookup<60,'ground lookup '+lookup.toFixed(1)+' µs')
// Only excavations hold a water survey. They keep their own limit and
// leave room for every other brush.
m.resetWorld()
for(let i=0;i<CUTS;i++)assert.equal(m.edit(...place(i),20,44),1,'cut '+i)
assert.equal(m.edit(...place(CUTS),20,44),0)
assert.equal(m.edit(...place(CUTS),20,45),1)
assert(m.terrainFoot(...place(CUTS-1),1e5)<natural[CUTS-1]-1)
m.resetWorld()
assert(Math.abs(m.terrainFoot(...place(0),1e5)-natural[0])<.01)
console.log(LIMIT+' brushes in '+fill.toFixed(0)+' ms, ground lookup '+lookup.toFixed(1)+' µs')
