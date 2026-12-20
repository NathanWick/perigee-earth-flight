// Repeatable behaviour scenarios using the shipping game engine and no saves.
import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
const engine=new WebAssembly.Module(read('public/earth3d.wasm'))
function world(walking){
 const m=new WebAssembly.Instance(engine).exports
 m.prepare();m.bake();m.seedVillage()
 const c=new Float32Array(m.memory.buffer,m.config(),256)
 c[144]=2;c[170]=1;c[173]=.28;c[174]=1;c[177]=.6;c[178]=.8
 function frame(t,time,x,y,speed=0,weather=1,yaw=0){
  const u=Math.cos(yaw),v=Math.sin(yaw)
  c.set([x,y,1.72,time,weather===6?.86:0,0,1.235,u,-v,0,0,0,1,v,u,0,0])
  c[20]=1;c[128]=+walking;c[21]=m.elevation(x,y);c[129]=speed;c[134]=weather;c[147]=t+1
  m.render(384,216,1,0)
  assert.equal(c[220],c.slice(222,235).reduce((a,b)=>a+b,0))
  assert(c[220]>0&&c[221]<=c[220])
  assert(c[158]>0&&Number.isFinite(c[148]+c[149]))
  return {x:c[148],y:c[149],action:c[157]}
 }
 function mesh({x,y}){
  for(let i=0;i<m.itemCount();i++){
   const off=m.itemBuffer()+32*i
   const [,type,,,,,first,last]=new Uint32Array(m.memory.buffer,off,8)
   const [u,v,k,a]=new Float32Array(m.memory.buffer,off+8,4)
   if(type===0&&u===x&&v===y)return {k,a,verts:new Float32Array(m.memory.buffer,m.geometry()+first*16,(last-first)*4)}
  }
 }
 return {frame,mesh,c,pilot:(...args)=>{walking=true;m.contactPilot(...args)},movedIntoBlock:b=>m.modified(Math.floor(b.x),Math.floor(b.y))}
}
const {frame,mesh,c,movedIntoBlock}=world(true),observer=world(false)
let a=frame(0,10,0,-9),origin=a
observer.frame(0,10,0,-9)
const reactions=new Set(),step=1/20
let maxStep=0,peak=0,updates=0,agents=0,drift=0,glance=0
// Same camera and scene on two independent engines. Only one treats
// the camera as a walker. Approach without contact, then turn and back up.
for(let i=1;i<=136;i++){
 const dist=Math.max(1.35,5.5-Math.min(i,136-i)*.19)
 // North now brushes a second deer on steps 12–13. Approach from
 // the northwest to isolate attention from physical herd contact.
 const bearing=-.45
 const x=a.x+dist*Math.sin(bearing),y=a.y+dist*Math.cos(bearing),yaw=Math.PI+bearing+.16*Math.sin(i*.14)
 const args=[0,10+i*step,x,y,6,1,yaw]
 const b=frame(...args),ref=observer.frame(...args)
 maxStep=Math.max(maxStep,Math.hypot(a.x-b.x,a.y-b.y))
 peak=Math.max(peak,Math.hypot(origin.x-b.x,origin.y-b.y))
 drift=Math.max(drift,Math.hypot(b.x-ref.x,b.y-ref.y))
 agents+=c[220];updates+=c[221]
 assert.equal(ref.action,b.action,'Proximity changed the action')
 assert(!movedIntoBlock(b),'Entered a building')
 const left=mesh(b),right=observer.mesh(ref)
 assert.equal(left?.a,right?.a,'Walker changed the body heading')
 const v=left?.verts,w=right?.verts
 if(v&&w&&v.length===w.length){
  for(let j=0;j<v.length;j+=4){
   const delta=Math.hypot(v[j]-w[j],v[j+1]-w[j+1],v[j+2]-w[j+2])
   if(j<120)assert(delta<.0001,'Head turn moved the feet')
   glance=Math.max(glance,delta)
  }
 }
 reactions.add(b.action);a=ref
}
console.log('Deer', [...reactions],{maxStep,peak,updates,agents,drift,glance})
assert(!reactions.has(4)&&peak>1&&maxStep<.55&&updates<agents*.55)
assert.equal(drift,0,'A non-contact approach changed the deer route')
assert(glance>.08&&glance<1.5,'Expected a visible glance')
// Reset the territory clock, step into the flank, stand still and reverse.
// The offset should appear only on the one frame with inward contact.
const deer=frame(0,28,0,-9)
observer.frame(0,28,0,-9)
const angle=mesh(deer).a,normal=[-Math.sin(angle),Math.cos(angle)]
// The same view crosses the deer in both runs. The second player's
// actual feet stay put while their third-person camera moves.
const offsets=[]
for(const [i,d] of [.56,.39,.39,.51].entries()){
 const args=[0,28+(1+i)*.025,deer.x+d*normal[0],deer.y+d*normal[1],6]
 observer.pilot(0,-9,0,1)
 const b=frame(...args),ref=observer.frame(...args)
 offsets.push((b.x-ref.x)*normal[0]+(b.y-ref.y)*normal[1])
 assert.equal(ref.action,b.action)
}
console.log('Deer flank contact',offsets)
assert.equal(offsets[0],0)
assert(offsets[1] < -.03 && offsets[1] >= -.063)
assert(Math.abs(offsets[1]-offsets[2])<.001&&Math.abs(offsets[1]-offsets[3])<.001)
const storm=new Set()
for(let i=0;i<24;i++){
 const b=frame(0,36+i*step,0,-15,0,6)
 storm.add(b.action)
}
console.log('Storm', [...storm])
assert(storm.has(5))
c[173]=-.65 // Lions patrol at night.
const hunt=new Set()
let stalks=0,chases=0,alarms=0,rests=0
for(let i=0;i<320;i++){
 const b=frame(16,76+i*.08,0,-3622,0,1)
 hunt.add(b.action)
 stalks+=c[229];chases+=c[230];alarms+=c[226];rests+=c[233]
}
console.log('Savanna', [...hunt],{stalks,chases,alarms,rests})
assert(stalks>0&&chases>0&&alarms>0&&rests>0)
