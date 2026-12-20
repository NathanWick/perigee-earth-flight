// Open a two-metre outlet in a surveyed lake under a skylight. Test
// actual edits, liquid queries, time stepping and the save port together.
import {m} from './earth-fixture.mjs'
import assert from 'node:assert/strict'
const x=-131080,y=1958
const level=i=>m.caveWater(x+i+.5,y+.5,99)
const tick=n=>{for(let i=0;i<n*4;i++)m.flowStep(.25)}
const save=()=>Array.from({length:8},(_,k)=>new Uint8Array(m.memory.buffer,m.waterPort(),m.saveWater(k)*32).slice())
function open(){
 for(let i=24;i>=14;i-=2)for(let z=97;z<=101;z+=2)m.edit(x+i,y+1,z*100,34)
}
function restore(copy){
 m.liveFlow(0);m.clearFlood();m.resetWorld();open();m.liveFlow(1)
 for(const [i,data] of copy.entries()){
  new Uint8Array(m.memory.buffer,m.waterPort(),data.length).set(data)
  assert(m.loadWater(i,data.length/32))
 }
 assert(m.loadWater(8,0))
}
m.worldStreams(1);m.liveFlow(1)
const full=level(0)
assert(full>101&&level(24)<-1e6)
assert.equal(m.channelCells(),0)
open()
assert(m.waterWork()&4)
const volume=m.floodVolume()
assert(volume>1000&&level(24)<-1e6)
tick(1)
assert(level(18)>97&&level(24)<-1e6)
const wave=save()
tick(9)
const mid=level(24)
assert(mid>97&&mid<full)
restore(wave);tick(9)
assert(Math.abs(mid-level(24))<.001)
for(let i=0;i<480&&m.waterWork();i++)tick(1)
const drained=level(0)
assert(drained<full-.04&&Math.abs(drained-level(24))<.01)
assert(Math.abs(m.floodVolume()-volume)<.1)
assert.equal(m.waterWork(),0)
const rest=save()
assert(rest[5].length>0)
restore(rest)
assert.equal(m.waterWork(),0)
tick(600)
assert.equal(level(0),drained)
assert(Math.abs(m.floodVolume()-volume)<.1)
// Re-excavating the bed must not recreate a full pool.
assert(m.edit(x+24,y+1,9600,34))
assert(m.waterWork()&4)
tick(1)
assert(Math.abs(m.floodVolume()-volume)<.1)
console.log('Finite pool, delayed arrival, sleep, save, reload and re-excavation passed',{full,drained,volume})

// Three outlets in a naturally generated reservoir. Integrate the
// saved depths of the metre-wide air spans on either side of the bank.
m.liveFlow(0);m.clearFlood();m.resetWorld();m.liveFlow(1)
const gauge=()=>new Float32Array(m.memory.buffer,m.lakeGauge(x+.5,y+.5,100),2).slice()
assert.deepEqual([...gauge()],[1,0])
const branches=[-7,0,8]
for(const dy of branches)for(let i=26;i>=10;i-=2)
 for(let z=97;z<=101;z+=2)assert(m.edit(x+i,y+dy+1,z*100,34))
function measure(){
 const data=save()[5]
 const cells=new Int32Array(data.buffer),depths=new Float32Array(data.buffer)
 let source=0
 const streams=[0,0,0]
 for(let i=0;i<cells.length;i+=8){
  const u=cells[i]-x,v=cells[i+1]-y,d=depths[i+5]
  assert(d>=0&&Number.isFinite(d))
  if(u<18)source+=d
  else streams[v< -3?0:v<4?1:2]+=d
 }
 assert(Math.abs(source+streams.reduce((a,b)=>a+b)-volume)<.01)
 return {source,streams}
}
const initial=measure()
assert.deepEqual(initial.streams,[0,0,0])
tick(1)
assert(gauge()[1]<-.02)
assert(branches.every(dy=>m.caveWater(x+26.5,y+dy+.5,99)<-1e6))
tick(14)
const flowing=measure()
assert(flowing.streams.every(v=>v>20))
assert(flowing.source<initial.source-80)
for(let i=0;i<480&&m.waterWork();i++)tick(1)
const end=measure()
assert(end.streams.every(v=>v>70))
assert(gauge()[1]<-.3&&Math.abs(level(0)-full-gauge()[1])<.001)
assert.equal(m.waterWork(),0)
console.log('Three cave outlets balanced (m³)',{initial,flowing,end,drop:full-level(0)})
