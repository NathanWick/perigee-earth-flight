// One answer to how wet the ground is: rain and floods fill it, the kind of
// ground and the heat empty it, and plants, fires and animals read it.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {m} from './earth-fixture.mjs'
const read=n=>readFileSync('public/'+n+'.js','utf8')
const files=new Map(),store={localStorage:{getItem:k=>files.get(k),setItem:(k,v)=>files.set(k,v)}}
const sky={utc:Date.UTC(2025,6,1),speed:1}
const boot=()=>Function('globalThis','skyTime','skyRules','HOME_LAT','HOME_LON',read('climate')+'\n'+read('matter')+'\n'+read('layers')+'\n'+read('atmosphere')+'\nreturn globalThis.atmosphere')(store,sky,{calm:true},0,0)
let air=boot()
m.worldStreams(1);m.liveFlow(1)
const day=86400,wet=(x,y,d=0)=>m.rootWetness(x,y,m.terrainLevel(x,y)-d)
const meadow=[-3500,-3500],desert=[3600,-3500]
const rainfall=(x,y,at=air.state().time)=>{
 // A front that lets go of all its rain over this spot.
 const [u,v]=air.wind(x,y,at);air.emit('front',x-u*800,y-v*800,0,16500,4,null,at)
}
const step=dt=>{sky.utc+=dt*1000;air.step(dt,null,m)}

// Rain soaks in and is gone within days, sooner in sand.
for(const p of [meadow,desert])assert(wet(...p)<.05,'usual ground')
step(1);rainfall(...meadow);step(1500)
const soaked=wet(...meadow),sand=wet(...desert)
assert(soaked>.6&&sand>.3,[soaked,sand]);assert.equal(wet(...meadow,3),0,'rain does not reach a cellar')
air.save();const same=boot();same.step(1e-6,null,m);assert(Math.abs(wet(...meadow)-soaked)<.02,'the save keeps it');air=same
step(day);const later=wet(...meadow),drier=wet(...desert)
console.log('After rain',{soaked,sand},'a day later',{later,drier})
assert(later>.2&&later<soaked*.7&&drier<sand*.35)
// One long jump gives what many short steps give.
const before=air.state().time;step(day*.5);const jump=wet(...meadow)
{
 const rows=new Float32Array(m.memory.buffer,m.showerPort(),5);const age=rows[4]
 assert(age>=day*1.4,'age follows the clock '+[age,before]);assert(jump<later&&jump>.05)
}
step(7*day);assert(wet(...meadow)<.02,'back to normal within the week')
step(30*day);assert(!air.state().layers.damp,'and nothing left to work out')
// Rain where the player stands.
const q={rain:1,lon:meadow[0]/6371000,lat:meadow[1]/6371000}
for(let i=0;i<60;i++){sky.utc+=2e4;air.step(20,q,m)}
assert.equal(air.state().layers.damp.length,1,'one row for one wet place');const stood=air.state().layers.damp[0]
assert(stood.wet>.75&&m.rainSoil(stood.x,stood.y)>.7,'twenty minutes of rain')

// Crops use what fell, and not the whole month after it.
const {gardenModel}=Function(read('crops')+read('garden').split('globalThis.garden=')[0]+';return {gardenModel}')()
const farm=soaking=>{
 const g=gardenModel({terrainLevel:()=>0,waterDepth:()=>0,soilAt:()=>1,modified:()=>0,shaftAt:()=>0,rootWetness:()=>soaking,waterReach:()=>0,soilLasts:()=>1.5*day})
 assert(g.plant(0,0,0));return g
}
const watered=farm(.9),parched=farm(0);watered.advance(1);parched.advance(1)
assert(watered.plots[0].wet>parched.plots[0].wet+.1);watered.advance(12);assert(watered.plots[0].wet<.12,'dry again')

// The same pool on the same ground lasts longer when rain has filled it.
const lasts=([x,y],rows=[])=>{
 m.liveFlow(0);m.clearFlood();m.liveFlow(1)
 new Float32Array(m.memory.buffer,m.showerPort(),5*256).set(rows);m.publishShowers(rows.length/5)
 const drunk=m.floodAbsorbed();assert(m.pourWater(x,y,1000));let t=0
 for(;t<1500&&(t<140||m.floodVolume()>30);t+=15){for(let i=0;i<60;i++)m.flowStep(.25);m.ageFloodSoil(15)}
 const taken=m.floodAbsorbed()-drunk
 return {t,taken,left:m.floodVolume()}
}
const rain=[...meadow,4000,.95,0]
const [dry,full,sandy]=[lasts(meadow),lasts(meadow,rain),lasts([2800,-3000])]
console.log('Seconds that 1,000 m³ lies on a dry meadow, a soaked one and sand',dry.t,full.t,sandy.t)
assert(full.t>dry.t&&sandy.t<=dry.t&&full.t<1500)
console.log('Rain, floods, soil and heat make one moisture, and it dries out')
