// Start on the Pacific sand band. All measurements use the same edited
// chart and water simulation as the flight, laser and walking cameras.
import assert from 'node:assert/strict'
import {m} from './earth-fixture.mjs'

m.worldStreams(1)
function advance(t){for(let i=0;i<4*t;i++)m.flowStep(.25)}
function breach(x,y,R){
 const centre=R+8
 function depth(u){return m.waterDepth(x+u,y)}
 function prepare(){
  assert(m.edit(x+centre,y,R,44))
  assert(m.terrainLevel(x+centre,y)<-R*.11&&depth(centre)===0,'Beach is dry land above the high water mark')
  for(let u=-8;u<=46;u+=2)if(u!==14&&u!==16)m.edit(x+u,y,-240,43)
 }
 function dig(u,live=true){
  for(let i=0;i<3;i++){
   assert(m.edit(x+u,y,-100001,23))
   if(live)assert.equal(depth(centre),0,'A shot must not instantaneously fill a basin')
  }
 }
 m.liveFlow(0)
 m.resetWorld()
 m.liveFlow(1)
 prepare()
 advance(20)
 assert(depth(-6)>1&&depth(12)>1&&depth(18)===0&&depth(centre)===0)
 dig(14)
 dig(15)
 advance(20)
 assert(depth(18)===0&&depth(centre)===0,'One metre of rock blocks the inlet')
 dig(16)
 assert.equal(depth(25),0)
 advance(1)
 assert(depth(16)>.1&&depth(30)===0,'The breach advances one metre at a time')
 advance(15)
 assert(depth(150)>.01,'Water must leave the local simulation and enter the basin')
 // Reconcile a second player through the same edit replay and moving
 // water records that a saved world uses. Continue on the far camera.
 const gauges=()=>[17,35,150,550,1000,centre,3200].map(depth)
 const before=gauges()
 const snapshot=()=>Array.from({length:8},(_,k)=>{
  const count=m.saveWater(k)
  return new Uint8Array(m.memory.buffer,m.waterPort(),count*32).slice()
 })
 const rows=snapshot()
 assert(rows[2].length>0)
 advance(30)
 const later=gauges()
 function fill(){
  for(let i=0;i<3;i++)assert(m.edit(x+16,y,-100001,20))
 }
 function restore(rows,closed=false){
  m.liveFlow(0)
  m.resetWorld()
  prepare()
  dig(14,false)
  dig(15,false)
  dig(16,false)
  if(closed)fill()
  m.liveFlow(1)
  for(const [k,data] of rows.entries()){
   new Uint8Array(m.memory.buffer,m.waterPort(),data.length).set(data)
   assert(m.loadWater(k,data.length/32))
  }
  assert(m.loadWater(8,0))
 }
 restore(rows)
 assert.deepEqual(gauges(),before,'The saved shoreline survives replay')
 m.riverView(x+centre,y,80000)
 advance(30)
 assert.deepEqual(gauges(),later,'The front follows the same clock after remote replay')
 assert(depth(centre)>0&&depth(centre)<R*.11)
 // Replace the last block in a rising pool. A closed inlet has no
 // discharge, but all the water already delivered must survive a save.
 fill()
 advance(35)
 assert.equal(depth(16),0)
 assert.equal(depth(centre),later[5],'Closing the inlet stops the rise')
 assert.equal(m.waterWork(),0,'A closed pool sleeps')
 const stopped=snapshot()
 assert(stopped[0].length&&stopped[2].length)
 restore(stopped,true)
 advance(20)
 assert.equal(depth(centre),later[5],'Stored water survives a closed-inlet reload')
 assert.equal(m.waterWork(),0)
 dig(16,false)
 advance(80)
 assert(depth(centre)>later[5],'Reopening the channel resumes the rise')
 advance(1200)
 assert.equal(m.terrainLevel(x+centre,y),0,'Pool reaches sea level')
 assert.equal(m.flowEast(x+centre,y),0)
 assert.equal(m.waterWork(),0)
 const revision=m.regionWaterVersion()
 advance(20)
 assert.equal(m.regionWaterVersion(),revision,'A full basin sleeps')
 console.log('One-metre breach, moving front, remote replay and settled sea level passed at',x,y)
}
breach(-514506,-50000,2200)
breach(-433559,-240000,1600)
