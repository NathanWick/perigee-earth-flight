import assert from 'node:assert/strict'
import {m} from './earth-fixture.mjs'
m.worldStreams(1)
function reset(){
 m.stopWaterActivity()
 m.liveFlow(0);m.clearFlood();m.resetWorld();m.liveFlow(1)
}
function step(seconds){
 for(let i=0;i<seconds*4;i++)m.flowStep(.25)
}
function read(x,y,i=x,j=y,cave=false){
 return new Float64Array(m.memory.buffer,m.waterActivity(x,y,i,j,+cave),22).slice()
}
// The former stream ran directly through this part of Frostcut Gorge.
reset()
const start=m.elevation(0,3600)
assert(m.edit(0,3600,135,44))
assert(m.elevation(0,3600)<start-15)
assert(m.pourWater(0,3600,100))
step(25)
assert.equal(m.floodOut(),0)
assert(Math.abs(m.floodVolume()-100)<.002)
console.log('Excavated riverbed retained',m.floodVolume(),'m³')
reset()
assert(m.pourWater(-3600,0,100))
step(6)
assert(m.floodOut()>99.99&&m.floodVolume()<.01)
assert.equal(m.waterWork()&8,0)
reset()
// Place a finite lake west of a 240 m crater. A roofed tunnel passes
// under the raised ridge. Leave two metres intact until the final cut.
const x=400,y=138
for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)assert(m.edit(x+i*9,y+j*9,300,31))
assert(m.edit(x+158,y,120,44))
assert(m.edit(x+25,y,22,45))
assert(m.pourWater(x,y,1500))
step(90)
for(let i=110;i>=4;i-=2)if(i!==24)m.edit(x+i,y,100,34)
for(let z=1;z<=4;z++)m.edit(x+4,y,z,0)
const pool=()=>m.waterDepth(x+95,y)
const level=()=>m.caveWater(x+36.5,y+.5,2)
step(20)
assert(level()<-1e6&&pool()===0)
const summit=m.elevation(x+24,y)
assert(summit>10&&m.edit(x+24,y,100,34))
assert.equal(m.elevation(x+24,y),summit)
read(x,y,x+4,y)
step(1)
assert.equal(pool(),0)
step(14)
const near=read(x,y,x+4,y)
assert(near[6]>0&&near[19]>0,'measured downward flow into the opening')
assert(level()>1&&pool()===0,'wave must traverse the gallery first')
read(x,y,x+36,y,true)
step(1)
const mid=read(x,y,x+36,y,true)
assert(mid[9]>0&&mid[14]>0,'water enters the gauge from W and leaves toward E')
assert(near[0]>0&&mid[1]>0&&mid[3]>0)
assert.equal(read(x+4000,y)[7],0)
const timed=[]
for(let i=0;i<130;i++){
 step(1)
 const t=performance.now()
 const a=read(x,y)
 timed.push(performance.now()-t)
 assert(Math.abs(a[7]-1500)<.02&&a[20]===0)
}
assert(pool()>.001)
assert.equal(m.floodOut(),0)
const rev=m.worldRevision(),work=m.waterWork(),cells=m.channelCells(),volume=m.floodVolume()
for(let i=0;i<100;i++)read(x,y)
m.stopWaterActivity()
assert.deepEqual([m.worldRevision(),m.waterWork(),m.channelCells(),m.floodVolume()],[rev,work,cells,volume])
console.log('Ridge tunnel W → E',mid[9],mid[14],'m³/s. Crater depth',pool(),'m. Total',volume,'m³. Cells',cells,'scope p95 ms',timed.sort((a,b)=>a-b)[123])
