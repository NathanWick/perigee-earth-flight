// Quantities pass through Wasm in litres. Actual stored columns, including
// sub-litre remnants, are saved by the same world checkpoints as floodwater.
import assert from 'node:assert/strict'
import {m} from './earth-fixture.mjs'
const scale=Math.PI*6371000/180
const xy=(lat,lon)=>[(lon+111.7462)*scale*Math.cos(33.31*Math.PI/180),(lat-33.31)*scale]
const near=(a,b,e=.00002)=>assert(Math.abs(a-b)<e,[a,b].join(' versus '))
const tick=n=>{for(let i=0;i<n*4;i++)m.flowStep(.25)}
const level=()=>1000*(m.floodVolume()+m.floodOut())
const snapshot=()=>Array.from({length:8},(_,i)=>new Uint8Array(m.memory.buffer,m.waterPort(),m.saveWater(i)*32).slice())
function restore(copy){
 m.liveFlow(0);m.clearFlood();m.resetWorld();m.seedVillage();m.liveFlow(1)
 for(const [i,data] of copy.entries()){
  new Uint8Array(m.memory.buffer,m.waterPort(),data.length).set(data)
  assert(m.loadWater(i,data.length/32))
 }
 assert(m.loadWater(8,0))
}
const humid=xy(-3.3,-62.5),dry=xy(23.4,12.6)
assert(m.dryness(...dry)>.8)
assert.equal(m.wellDepth(...dry),-1)
assert.equal(m.wellCapacity(...dry),0)
assert(m.wellDepth(...humid)>0&&m.wellDepth(...humid)<m.wellDepth(0,0))
assert(m.wellCapacity(...humid)>m.wellCapacity(0,0))
assert(m.wellCapacity(0,0)>12)
assert.equal(m.wellCapacity(-3600,0),0)
assert.equal(m.wellDepth(...xy(36,-151)),-1)
assert.equal(m.waterWork(),0)
console.log('Bore survey follows aquifer, climate and site suitability without waking any water')
m.liveFlow(1)
const hill=[36,138,m.terrainLevel(36,138)],flat=[14,19,0],cave=[-131045,157,35]
for(const site of [flat,hill,cave]){
 assert.equal(m.drawLitres(...site,4),0)
 near(m.pourLitres(...site,2.45),2.45)
 near(m.pourLitres(...site,3.875),3.875)
 near(m.drawLitres(...site,5),5)
 near(m.drawLitres(...site,4),1.325)
 assert.equal(m.drawLitres(...site,1),0)
}
assert.equal(m.drawLitres(...hill,-1),0)
assert.equal(m.pourLitres(1e8,0,1,1),0)
near(level(),0)
assert(m.spillTin(36,138))
near(m.drawLitres(...hill,3.6),3.6)
near(m.drawLitres(...hill,12),8.4)
near(level(),0)
for(const site of [hill,flat,cave])near(m.pourLitres(...site,2.75),2.75)
near(level(),8.25)
restore(snapshot())
near(level(),8.25)
tick(6)
near(level(),8.25,.002)
console.log('Metred surface and cave doses survive partial draws, tin exchange, uneven ground and reload')
m.clearFlood()
const stream=[-18037,13617],reserve=[-3600,0],sea=xy(36,-151)
for(const site of [stream,reserve,sea]){
 const z=m.terrainLevel(...site)
 assert(m.waterDepth(...site)>.1)
 near(m.drawLitres(...site,z,3.75),3.75)
}
near(level(),0)
const lake=[3600,-3600,17],original=m.waterDepth(...lake)*1000
const taken=m.drawLitres(...lake,5000)
near(taken,original,.002)
assert.equal(m.drawLitres(...lake,2),0)
near(m.pourLitres(...hill,3.25),3.25)
const balance=m.floodVolume()+m.floodOut()
restore(snapshot())
assert.equal(m.drawLitres(...lake,2),0)
tick(3)
near(m.floodVolume()+m.floodOut(),balance,.02)
assert(m.waterDepth(...lake)>.01)
console.log('Live rivers and sea supply a boundary, while a closed lake spends and redistributes its finite inventory')

// A real open sea is distinguishable from a river and a lake survey
// without marking every inland wet swath as an upstream source.
function sourceAt(x,y){
 const address=m.waterSurvey(Math.round(x),Math.round(y))
 return new Float32Array(m.memory.buffer,address,8).slice()
}
assert.equal(sourceAt(...sea)[0],2)
for(const site of [stream,reserve]){
 const [kind,n]=sourceAt(...site)
 assert.equal(kind,3)
 assert(n>10)
}
assert.equal(sourceAt(-206461,318985)[0],4,'Lake Mead cross-section alone cannot prove a river path')
assert.equal(sourceAt(7200,130)[0],1)

// The old ocean rule classified salt water as an inexhaustible boundary.
// Verify both readouts against a real withdrawal, including the dry rim.
m.resetWorld()
m.liveFlow(1)
m.worldStreams(1)
const lagoon=[7200,130],height=m.terrainLevel(...lagoon)
for(let y=-25;y<=295;y++)for(let x=7000;x<=7400;x++){
 if(x===7000||x===7400||y===-25||y===295)assert.equal(m.waterDepth(x,y),0)
 assert(m.channelDistance(x,y)>0,'district channel overlaps Pearl Lagoon')
}
const inventory=sourceAt(...lagoon)
assert.equal(inventory[0],1)
assert.equal(inventory[3]&1,0)
assert.equal(new Float64Array(m.memory.buffer,m.surveyWaterVolume(...lagoon,height),4)[1],3)
near(m.drawLitres(...lagoon,height,1000),1000)
near(inventory[2]-sourceAt(...lagoon)[2],1,.07)
console.log('Pearl Lagoon dry rim, F3, phone, and 1 m³ debit passed',inventory[2])
