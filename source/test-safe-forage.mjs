// A thirsty deer commits to the nearer of two player-created waterholes.
// A lion appears there after the decision and before the deer arrives.
import assert from 'node:assert/strict'
import {m} from './earth-fixture.mjs'
const c=new Float32Array(m.memory.buffer,m.config(),256)
m.worldStreams(1);m.liveFlow(1)
c[131]=1;c[144]=2;c[170]=c[174]=1;c[177]=.6;c[178]=.8;c[173]=.35
const deer=12805,lion=12809,y=-38
const actor=[deer,0,0,y,Math.PI,1]
for(const a of [-14,22]){
 assert(m.edit(a,y,Math.round((m.elevation(a,y)-1.2)*100),30))
 assert(m.pourWater(a,y,60))
}
for(let i=0;i<40;i++)m.flowStep(.25)
let diverted=false,arrived=false
for(let i=0;i<260;i++){
 c.set([0,y-9,1.72,1+i*.1,0,0,1.235,1,0,0,0,0,1,0,1,0,0])
 c[20]=c[128]=1;c[21]=m.elevation(0,y-9);c[134]=1;c[147]=0
 const pos=new Float64Array(m.memory.buffer,m.wildGuest(...actor),9).slice()
 if(i>=8)m.wildGuest(lion,16,-14,y-5,0,1.24)
 m.prepareFrame(300,180,1,0);m.visualPass(1)
 if(!i)m.seasonNeeds(deer,.16,.9,0)
 if(i>=8)m.seasonNeeds(lion,.1,.1,0)
 const [,,,water,wx,wy,,,,,action]=new Float32Array(m.memory.buffer,m.wildPlan(deer),12)
 if(i===7)assert(water&&wx<0&&action===17)
 if(i>=9&&water&&wx>0&&action===17)diverted=true
 if(diverted&&action===18&&pos[8]<.4&&pos[0]>0&&Math.hypot(pos[0]-wx,pos[1]-wy)<1.6){arrived=true;break}
}
assert(diverted&&arrived)
console.log('Deer left the threatened bank and drank from the second pool')

// Start a small grazer in a bare patch with a shallow, walkable edge.
// It must reach the edge and eat from a real patch.
m.resetWorld()
const guest=53206,type=93
assert(m.edit(0,y,Math.round(m.elevation(0,y)*100)-16,29))
assert.equal(m.wildForage(0,y,type,1),0)
let ate=false
for(let i=0;i<460;i++){
 c.set([0,y-9,1.72,40+i*.1,0,0,1.235,1,0,0,0,0,1,0,1,0,0])
 c[20]=c[128]=1;c[21]=m.elevation(0,y-9);c[134]=1;c[147]=0
 const pos=new Float64Array(m.memory.buffer,m.wildGuest(guest,type,0,y,0,.21),9).slice()
 m.prepareFrame(300,180,1,0);m.visualPass(1)
 if(!i)m.seasonNeeds(guest,.98,.1,0)
 if(i>1&&pos[7]<.5){
  const [,x,z]=new Float32Array(m.memory.buffer,m.wildPlan(guest),3)
  assert(m.wildForage(x,z,type,1))
  assert(Math.hypot(pos[0]-x,pos[1]-z)<.25)
  ate=true;break
 }
}
assert(ate,'starving grazer did not reach food')
console.log('Small grazer crossed bare ground and fed')
