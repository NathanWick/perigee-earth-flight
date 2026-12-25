// An animal beside the player must have its body, never the far shape, also
// while slow frames hold back new herds or after it has left its territory.
import assert from 'node:assert/strict'
import {m} from './earth-fixture.mjs'
const c=new Float32Array(m.memory.buffer,m.config(),256)
let clock=1
function view(x,y,yaw=0){
 const u=Math.sin(yaw),v=Math.cos(yaw)
 c.set([x,y,1.72,clock+=.1,0,0,1.19,v,-u,0,0,0,1,u,v,0,0])
 c[128]=c[20]=1;c[21]=m.elevation(x,y)
 m.render(160,90,2,0)
}
// Bodies within r metres. Only a body is a target for the hand or a tool.
function bodies(x,y,r){
 const n=m.trailCount(),f=new Float32Array(m.memory.buffer,m.trailTargets(),5*n),ids=new Uint32Array(f.buffer,f.byteOffset,5*n)
 const out=[]
 for(let i=0;i<n;i++)if(Math.hypot(f[5*i+2]-x,f[5*i+3]-y)<r)out.push([ids[5*i],f[5*i+2],f[5*i+3]])
 return out
}
const places=[...Array(26)].map((_,k)=>[900+k*410,-1500-k*170])
const arrive=(pressure,r)=>places.map(([x,y])=>{
 m.spawnPressure(pressure);m.clearHabits?.()
 view(9e5,9e5);view(x,y)
 return bodies(x,y,r)
})
// Learn who lives here with fast frames, then arrive again with slow ones.
const fast=arrive(0,60),slow=arrive(2,90)
let seen=0,missing=0
fast.forEach((list,k)=>{
 const ids=new Set(slow[k].map(b=>b[0]))
 for(const [id] of list){seen++;if(!ids.has(id))missing++}
})
m.spawnPressure(0)
console.log(seen,'animals within 60 m,',missing,'without a body while frames are slow')
assert(seen>40)
assert.equal(missing,0)
// Chase animals away from their territory. An escape, a hunt or a trip to
// water can take one hundreds of metres from home. Its body must come too.
let followed=0,lost=0,farthest=0
for(const [x,y] of places.slice(0,8)){
 m.clearHabits?.()
 view(x,y)
 const [first]=bodies(x,y,60)
 if(!first)continue
 followed++
 let [id,u,v]=first
 for(let i=0;i<1500;i++){
  if(i%20===0)m.startle(id,u-5,v-3,2,1)
  view(u-14,v-9,Math.PI/3)
  const hit=bodies(u,v,60).find(b=>b[0]===id)
  // One that a hunter has just caught is eaten, not lost.
  const caught=!hit&&m.wildCatch()
  if(caught&&new Float64Array(m.memory.buffer,caught,1)[0]===id)break
  if(!hit){lost++;console.log('Lost its body beside the viewer,',Math.hypot(u-first[1],v-first[2]).toFixed(0),'m from where it lived');break}
  ;[,u,v]=hit
  farthest=Math.max(farthest,Math.hypot(u-first[1],v-first[2]))
 }
}
console.log('Followed',followed,'animals up to',farthest.toFixed(0),'m,',lost,'lost their body')
assert(farthest>150)
assert.equal(lost,0)
