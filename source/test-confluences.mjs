// Surveyed rivers that overlap share one water level (source/confluences.mjs).
import assert from 'node:assert/strict'
import {open,meetings,level,metres} from './confluences.mjs'
import {m} from './earth-fixture.mjs'

const survey=open('public/drainage.bin'),{lines,levels,count}=survey
// Reach IDs are saved with dams, so the survey may never be renumbered.
assert.equal(count,285833)
const met=meetings(survey),lake=k=>[70,186,418,835].includes(lines[5*k+4])&&lines[5*k+1]===lines[5*k+3]
const at=(k,t)=>metres(levels[2*k])*(1-t)+metres(levels[2*k+1])*t
let worst=0
for(const {a,b,s,t} of met){
 const gap=at(a,s)-at(b,t)
 if(lake(gap>0?a:b))continue
 worst=Math.max(worst,Math.abs(gap))
}
assert(met.length>20000&&worst<=2,'rivers meet '+worst+' m apart')
assert.equal(level(survey).changed.size,0,'run node source/confluences.mjs')

// The places a river used to break in two at a cliff, in both land recipes.
// Walk over the whole meeting: water next to water may not stand much higher.
const places=[[-214021,2430900],[1550900,238870],[-777684,648719],[3968785,-5543088]]
for(const land of [0,1]){
 m.worldLand(land);m.prepare();m.bake()
 for(const [x,y] of places){
  let wet=0,step=0
  for(let v=-700;v<=700;v+=10){
   let last=null
   for(let u=-700;u<=700;u+=10){
    const z=m.shoreDistance(x+u,y+v)<0?m.terrainLevel(x+u,y+v):null
    if(z!==null){wet++;if(last!==null)step=Math.max(step,Math.abs(z-last))}
    last=z
   }
  }
  console.log(land?'natural land':'first land',[x,y].join(),wet,'wet samples, highest step',step.toFixed(2))
  assert(wet>100,'no river at '+[x,y]);assert(step<4,'a step of '+step+' m in the water at '+[x,y])
 }
}
console.log('River meetings passed:',met.length,'within',worst.toFixed(2),'m')
