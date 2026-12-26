// Standalone simulation. Test actual pad transforms against the contact
// heights, not just against the cached leg targets. No player saves touched.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const wasm=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
wasm.prepare();wasm.bake()
const c=new Float32Array(wasm.memory.buffer,wasm.config(),256)
const stub=()=>({append(){},classList:{toggle(){},remove(){},add(){}},querySelector:()=>stub(),setAttribute(){},addEventListener(){}})
const el={},$=id=>el[id]??=stub()
const js=['physics','universe','session','kinds','things','weighing','natures','decide','titan-kinds','titan-moves','giants'].map(n=>read('public/'+n+'.js','utf8')).join('\n')
 .replace('return {frame,draw,attach,hide,equip','return {actor,pose,impacts,frame,draw,attach,hide,equip')
let steps=0,queries=0
const m={...wasm,terrainLevel(x,y){queries++;return wasm.terrainLevel(x,y)},giantStep(...args){steps++;return wasm.giantStep(...args)}}
const run=Function('m','c','$','document','window','assert','wasm','counts','const handlers={};'+js+`
let firstPerson=true,s=home(),room='',pilotId='test',panel='',paused=false,joined=false,audio=false,keys={}
liveWorld.attach(m);giants.attach(m,c)
for(let type=0;type<3;type++){
 const o=giants.actor(type+1,[2410*type,350,1,.46+type, type,0])
 o.d=3200
 let err=0,contacts=0,peak=0,prev,air=0,shake=0,roll=0,jumps=0,sideways=0
 const [start,q0]=counts()
 for(let i=0;i<1920;i++){
  // The third traverse in each five is the one that leaves the ground.
  const t=s.time=339.1+i*.0595
  giants.pose(o,t)
  const before=counts()[0]
  giants.impacts(o,t,o.x,o.y)
  if(o.air){air++;if(!prev?.air)jumps++;assert.equal(counts()[0],before)}
  shake=Math.max(shake,giants.tremor())
  if(prev)peak=Math.max(peak,Math.hypot(o.x-prev.x,o.y-prev.y)/.0595)
  prev={x:o.x,y:o.y,air:o.air}
  for(let leg=0;leg<2;leg++){
   const r=o.rig,soles=r.soles
   if(o.air||r.legs[leg].lift>1e-5)continue
   const a=r.feet[2*leg],b=r.feet[2*leg+1],co=Math.cos(o.yaw),si=Math.sin(o.yaw)
   const x=o.x+o.k*(a*co-b*si),y=o.y+o.k*(a*si+b*co)
   err=Math.max(err,Math.abs(o.z+o.k*o.row[14+leg]-wasm.terrainLevel(x,y)))
   roll=Math.max(roll,Math.abs(soles[leg*4+2]))
   sideways=Math.max(sideways,Math.abs(soles[leg*4]))
   contacts++
  }
 }
 const [end,q]=counts(),stats={type,peak,seconds:air/60,err,contacts,steps:end-start,shake,queries:q-q0}
 console.log(JSON.stringify(stats))
 assert(peak>50&&peak<72&&air>150&&air<220&&jumps===1)
 assert(err<.005&&roll>.03&&sideways>.01&&contacts>1600&&shake>.37)
 // 114 s of travel. That is under 90 height queries a second.
 // One on four legs takes twice as many steps.
 const pairs=o.rig.legs.length/2
 assert(end-start>14*pairs&&end-start<22*pairs&&q-q0<10000*pairs)
}
`)
run(m,c,$,{body:stub(),createElement:stub},stub(),assert,wasm,()=>[steps,queries])
wasm.resetWorld()
assert.equal(wasm.treeSpan(-6.18,11.8,0),1)
assert.equal(wasm.edit(10,10,2,3),1)
assert.equal(wasm.edit(10,310,Math.round(wasm.terrainLevel(10.5,310.5))+2,3),1)
const remote=wasm.elevation(10.5,310.5)
assert.equal(wasm.giantStep(0,0,0,1),1)
assert.equal(wasm.treeSpan(-6.18,11.8,0),0)
assert.equal(wasm.footprintAt(155,0),1)
assert.equal(wasm.footprintAt(0,147),0)
assert.equal(wasm.solidAt(10,10,2),0)
assert.equal(wasm.elevation(10.5,310.5),remote)
assert.equal(wasm.updateTracks(1,1),1)
assert.equal(wasm.updateTracks(3,1),0)
const field=new Uint8Array(wasm.memory.buffer,wasm.trackBuffer(),512*512)
assert(field.filter(x=>x>120).length>400)
assert.equal(wasm.updateTracks(7000,7000),-1)
assert.equal(wasm.updateTracks(1,1),1)
wasm.resetWorld()
assert.equal(wasm.footprintAt(0,0),0)
assert.equal(wasm.treeSpan(-6.18,11.8,0),1)
console.log('Pad contact, jump, gait, screen impulse, tree and block collision, mask scroll and world reset passed')
