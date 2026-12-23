// A finite pour fans out over the meadow. A second case overtops a
// crater and retains a deep pool after the shallow sheet recedes.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {m} from './earth-fixture.mjs'
const clock={speed:1}
const alpine=Function('wasm','skyTime',readFileSync('public/alpine.js','utf8')
 .replace('let m,config,nHull','let m=wasm,config,nHull')+';return alpine')(m,clock)
m.worldStreams(1)
function reset(){
 m.liveFlow(0);m.clearFlood();m.resetWorld();m.liveFlow(1)
}
function step(seconds){
 for(let i=0;i<seconds*4;i++)m.flowStep(.25)
}
const save=()=>Array.from({length:8},(_,k)=>new Uint8Array(m.memory.buffer,m.waterPort(),m.saveWater(k)*32).slice())
function resume(snapshot){
 reset()
 for(const [k,block] of snapshot.entries()){
  new Uint8Array(m.memory.buffer,m.waterPort(),block.length).set(block)
  assert(m.loadWater(k,block.length/32))
 }
 assert(m.loadWater(8,0))
}
function balance(initial){
 const total=m.floodVolume()+m.floodOut()+m.floodAbsorbed()
 assert(Math.abs(total-initial)<Math.max(.00001,initial*.00002),[total,initial])
}
function groundColor(){
 m.floodFocus(36,138)
 return new Uint8Array(m.memory.buffer,m.floodMap(80,1)+4*(80*161+80),3).slice()
}
reset()
assert(m.spillTin(36,138))
step(45)
const wet=save()
step(120)
const damp=m.floodSoil(36,138),tint=groundColor()
assert(damp>0&&m.rootWetness(36,138,m.elevation(36,138))>=damp)
assert.equal(m.waterDepth(36,138),0)
assert.equal(m.drawLitres(36,138,m.elevation(36,138),1),0)
assert.equal(m.waterWork(),0)
balance(.012)
resume(wet);step(120)
assert.equal(m.floodSoil(36,138),damp)
resume(save())
assert.equal(m.floodSoil(36,138),damp)
clock.speed=0;alpine.flowStep(86400)
assert.equal(m.floodSoil(36,138),damp)
alpine.jumpWater(86400)
assert.equal(m.floodNear(36,138),0)
assert.equal(m.saveWater(6),0)
assert.equal(m.rootWetness(36,138,m.elevation(36,138)),0)
const dry=groundColor()
assert(tint.every((c,i)=>c<dry[i]),[tint,dry])
balance(.012)
resume(save())
balance(.012)
assert.equal(m.waterSignals(),0)
console.log('Surface tin → damp soil → dry soil, hold and reload passed')

// The same status row runs on the weather HUD. Polling must be read-only,
// and a sleeping pool or a moisture timer must never keep the label up.
const play=readFileSync('public/play.js','utf8')
const air=Function('globalThis',readFileSync('public/atmosphere.js','utf8')+';return globalThis.atmosphere')({})
const row={hidden:true,textContent:''},world={atmosphere:air,worldEvents:{}}
const show=Function('s','alpine','globalThis','$',play.slice(play.indexOf('let nextActivity='),play.indexOf('function hud()'))+';return showActivity')({body:0},alpine,world,()=>row)
let now=0
function status(label){
 show(now+=500,'')
 assert.equal(row.textContent,label)
 assert.equal(row.hidden,!label)
}
function spread(x,y){
 const count=m.saveWater(6)
 const a=new Float32Array(m.memory.buffer,m.waterPort(),count*8)
 const xy=new Int32Array(a.buffer,a.byteOffset,a.length)
 let radius=0
 for(let k=0;k<a.length;k+=8)if(a[k+2]>.001)radius=Math.max(radius,Math.hypot(xy[k]-x,xy[k+1]-y))
 return radius
}
function release(x,r,dose){
 reset()
 if(r)assert(m.edit(x,138,r,44))
 assert(m.pourWater(x,138,dose))
 step(20)
 const distance=spread(x,138)
 assert(distance>35,distance)
 balance(dose)
 world.worldEvents.activity='Meteor impact'
 air.emit('smoke',x,138,0,50,1,'meteor')
 air.emit('smoke',x,138,0,50,1,'meteor')
 status('Meteor impact · Flood leveling · Smoke')
 world.worldEvents.activity=''
 status('Flood leveling · Smoke')
 let t=20
 while(t<600&&(m.waterWork()&8)){step(1);t++}
 assert.equal(m.waterWork(),0)
 const active=new Float64Array(m.memory.buffer,m.waterActivity(x,138,x,138,0),22)
 assert.equal(active[0],0)
 m.stopWaterActivity()
 status('Smoke')
 air.cancel('meteor')
 status('')
 balance(dose)
 alpine.jumpWater(86400)
 assert.equal(m.waterWork(),0)
 assert.equal(alpine.localWaterBacklog,0)
 balance(dose)
 const version=m.waterBedVersion()
 step(60)
 assert.equal(m.waterBedVersion(),version)
 status('')
 console.log({dose,distance,settledSeconds:t,pool:m.floodVolume(),absorbed:m.floodAbsorbed()})
}
release(36,0,120)
assert(m.floodAbsorbed()>100&&m.floodVolume()<20)
release(400,14,3000)
assert(m.floodVolume()>2000&&m.floodAbsorbed()>50)
