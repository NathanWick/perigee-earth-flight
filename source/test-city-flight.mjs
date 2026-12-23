// The air above Juniper City is open. A tank, vent or lift house on a roof
// must never act as a lid over the sky above it. Real avatar and collision.
import assert from 'node:assert/strict'
import {m,cityFixture} from './city-fixture.mjs'
const {s,at,run,local,civic}=cityFixture(),city=civic.city,ground=city.grade
const advance=(n,input={})=>{for(let j=0;j<n;j++){s.time+=1/120;run(s,1/120,input)}}
let columns=0
for(const h of [45,120,350]){
 let lids=0
 for(let x=city.west+1;x<city.west+city.span[0];x+=4.3)for(let y=city.south+1;y<city.south+city.span[1];y+=4.3){
  const z=ground+h,f=m.footing(x,y,z+.02)
  columns++
  if(f<=z+.041&&m.ceiling(x,y,f)<z+1.79&&m.ceiling(x,y,z)>=z+1.79)lids++
 }
 assert.equal(lids,0,'open sky blocked '+h+' m above the streets')
}
// Fly each way from where a player was stopped.
let slowest=Infinity
for(let k=0;k<8;k++){
 at(-3294.5,-3786.5,k*Math.PI/4,ground)
 Object.assign(s,{wings:true,gliding:false,jump:351.8})
 advance(60,{forward:1,boost:true})
 for(let j=0;j<180;j++){
  advance(1,{forward:1,boost:true})
  slowest=Math.min(slowest,Math.hypot(s.east,s.north))
  assert(slowest>45,'flight stopped at '+local()+', heading '+k*45)
 }
}
// Coming down on rooftop equipment lands on top of it.
let tower
for(let k=0;k<m.metroTotal();k++){
 const w=city.where(k,0,0,ground)
 if(w.kind===0&&w.lifted&&(!tower||w.levels>tower.levels))tower=w
}
const roof=m.metroLevelHeight(tower.lot,tower.levels)
let landed=0
for(let x=tower.lift[0]-12;x<tower.lift[0]+12&&landed<3;x++)for(let y=tower.lift[1]-12;y<tower.lift[1]+12;y++){
 const top=m.footing(x,y,roof+60)
 if(m.metroLotAt(x,y)!==tower.lot||top<roof+1.2||top>roof+4)continue
 at(x,y,0,ground)
 Object.assign(s,{wings:true,gliding:true,jump:top-ground+55})
 advance(480)
 assert(!s.wings&&Math.abs(s.feet-top)<.1&&s.jump<.01,'landing missed the roof equipment: '+[s.feet,top,s.jump])
 landed++;break
}
assert(landed,'no roof equipment to land on')
console.log(columns+' columns of sky open over the city. Eight headings flown, never under '+slowest.toFixed(0)+' m/s. '+landed+' rooftop landings.')
