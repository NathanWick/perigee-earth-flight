// Exercise the live flight -> pedestrian transition using the actual terrain.
import assert from 'node:assert/strict'
import {game as g} from './timber-fixture.mjs'
const {s}=g
const tick=(input={})=>{s.time+=1/120;g.step(input)}
function exit(height,speed=0,third=false){
 g.at(172,-414)
 g.board(s)
 g.setGeo(s,s.lat,s.lon,0,height)
 Object.assign(s,{walk:false,landed:false,third,v:speed,vel:g.fromBasis(g.enu(g.unit(s.pos)),[0,speed,0])})
 return g.startSkydive(s)
}
assert(!exit(15))
assert(!exit(4800))
assert(exit(1200,90))
assert(s.walk&&s.third&&s.skydive&&!g.canSkydive(s))
assert(Math.abs(s.north-90)<.01&&s.ship.altitude===1200)
assert(!g.startSkydive(s))
for(let i=0;i<120*14;i++)tick()
assert(s.jv< -48&&s.jv> -58,'body drag must limit fall speed')
assert(s.skydive.load>.65&&g.pose()[12]>1.2)
assert(g.surfaceDelta(s,s.skydive.lat,s.skydive.lon)[2]<160,'inherited momentum must leave a reachable target')
assert(g.deployChute(s)&&!g.deployChute(s))
for(let i=0;i<54;i++)tick()
const opening=g.pose()
assert(opening[24]>.35&&opening[24]<.5&&s.jv< -6)
for(let i=0;i<240;i++)tick({side:1})
assert(s.east>5&&g.pose()[24]===1&&Math.abs(s.jv+5.7)<.6)
for(let i=0;i<120*200&&s.skydive;i++){
 const [x,y]=g.surfaceDelta(s,s.skydive.lat,s.skydive.lon)
 tick({side:x/11,forward:y/11})
}
assert(!s.skydive&&!s.third&&s.walk&&s.dropScore>98&&s.jump===0)
assert(s.dropSink>4&&s.dropSink<7&&s.ship.altitude===0)
assert(exit(350,0,true))
const d=s.skydive
for(let i=0;i<120*50&&s.skydive;i++)tick()
assert(d.automatic&&d.inflation===1&&!s.skydive&&s.third&&s.dropSink<7)
console.log('Skydive • release, momentum, drag, pose, canopy, target, reserve and touchdown passed')
