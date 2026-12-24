// Under rock no storm reaches anybody, and the only daylight at the far end of a
// tunnel is a real way out.
import assert from 'node:assert/strict'
import {m} from './earth-fixture.mjs'
const c=new Float32Array(m.memory.buffer,m.config(),256)
const wind=(x,y,z)=>Math.hypot(...new Float32Array(m.memory.buffer,m.flowAt(x,y,z,1.7,75,.6,0,0,0),3))
// A gallery near home and one so far away that floats skip every other metre.
const spots=[]
for(const d of [90,300,900]){const y=-48738+d,x=m.tubePath(33077,y,0);spots.push([x,y,m.tubeBed(x,y)])}
{const y=3572188+300,x=m.tubePath(22806384,y,0);spots.push([x,y,m.tubeBed(x,y)])}
for(const [x,y,z] of spots){
 const top=m.terrainLevel(x,y);assert(top-z>12&&m.ceiling(x,y,z)<9999,'not in a cave '+[x,y,z,top,m.ceiling(x,y,z)])
 for(const kind of [6,5]){
  c.set([kind,0,x+(kind===6?15:0),y,0],134);c[244]=5
  assert(wind(x,y,top)>5,'the storm is overhead')
  assert.equal(wind(x,y,z),0,'a storm blows through '+(top-z).toFixed()+' m of rock')
 }
 c[134]=0
}
// Look along the gallery from inside, first to the mouth, then away from it.
m.batches();m.terrainBands()
let time=0
function look(d,out){
 const y=-48738+d,x=m.tubePath(33077,y,0),f=out?-1:1
 c.fill(0);c[20]=c[128]=c[131]=c[144]=1
 c[21]=m.tubeBed(x,y)
 for(let i=0;i<3;i++){c.set([x,y,1.72,time+=1/30,0,-1,1.19,f,0,0,0,0,1,0,f,0,0]);m.render(960,540,2,0)}
 return m.interiorPass()
}
for(const d of [40,75,100])assert.equal(look(d,true),0,'the exit is a flat patch from '+d+' m inside')
assert.equal(look(100,false),1,'the outdoors is drawn for nobody')
console.log('Storms stay above ground, and an exit in view shows the outdoors')
