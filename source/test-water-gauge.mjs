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
assert.equal(measure(7200,130).kind,3,'landlocked salt water has no ocean inlet')
assert.equal(measure(0,3600).kind,2)
assert.equal(measure(3600,-3600).kind,3)
const before=m.floodVolume()
const t=performance.now()
for(let i=0;i<200;i++)measure(0,3600,i)
const ms=(performance.now()-t)/200
assert.equal(m.floodVolume(),before)
console.log('F3 water · 12 L in/out, sign, motion/reset, salt, river, lake and passive reads passed ·',ms.toFixed(3),'ms/reading')

// The plan supplies the same signed bathing-pool bank at arbitrary sites.
// Cutting into the first enclosure must not debit the neighbouring one.
// The finite inventory must survive draining, sleep and a water checkpoint.
const inspect=(i,j)=>new Float32Array(m.memory.buffer,m.waterSurvey(i,j),8).slice()
const tick=t=>{for(let i=0;i<t*4;i++)m.flowStep(.25)}
const zone=new Uint8Array(m.memory.buffer,m.groundsStart(576,-516,58,0,-550,17),144)
zone.fill(0)
zone[142]=zone[143]=1
m.groundsFinish()
const u=719,v=-373
const volume=()=>{
 let sum=0
 for(let i=-10;i<=10;i++)for(let j=-10;j<=10;j++)sum+=m.waterDepth(u+i,v+j)
 return sum
}
const full=volume(),neighbour=inspect(u-26,v)[2]
assert(full>200&&full<300)
assert(Math.abs(inspect(u,v)[2]-full)<.001)
assert.equal(measure(u,v).kind,3)
assert.equal(m.floodVolume(),0,'inspecting creates no solver inventory')
assert.equal(m.drawLitres(u,v,58,20),20)
assert(Math.abs(m.floodVolume()-full+.02)<.001)
assert(Math.abs(inspect(u,v)[2]-full+.02)<.001)
m.clearFlood()
function breach(){
 assert(m.edit(u+28,v,4300,31))
 for(let d=22;d>=2;d-=2)assert(m.edit(u+d,v,5350-40*d,29))
}
breach()
tick(1)
const flowing=inspect(u,v)
assert.equal(flowing[0],1)
assert.equal(flowing[3],6)
assert(flowing[5]>0&&flowing[2]<full&&flowing[6]>0&&flowing[7]>0)
assert.equal(m.waterDepth(u+28,v),0,'the wave has not reached the far end')
assert(Math.abs(m.floodVolume()-full)<.001)
tick(200)
assert.equal(m.waterWork(),0)
assert.equal(m.waterDepth(u,v),0)
assert(m.waterDepth(u+28,v)>2)
assert(Math.abs(m.floodVolume()-full)<.001)
assert.equal(inspect(u-26,v)[2],neighbour)
const rest=m.waterDepth(u+28,v)
const rows=Array.from({length:8},(_,i)=>new Uint8Array(m.memory.buffer,m.waterPort(),m.saveWater(i)*32).slice())
m.liveFlow(0);m.clearFlood();m.resetWorld();breach();m.liveFlow(1)
for(const [i,row] of rows.entries()){
 new Uint8Array(m.memory.buffer,m.waterPort(),row.length).set(row)
 assert(m.loadWater(i,row.length/32))
}
assert(m.loadWater(8,0))
tick(2)
assert.equal(m.waterDepth(u,v),0)
assert(Math.abs(m.waterDepth(u+28,v)-rest)<.001)
assert(Math.abs(m.floodVolume()-full)<.001)
assert.equal(m.waterWork(),0)
console.log('Wildhaven outlet · surveyed m³, outflow m³/s after 1 s, settled depth m',full,flowing[5],rest)
