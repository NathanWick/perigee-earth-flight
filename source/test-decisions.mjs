// Repeatable behaviour scenarios using the shipping game engine and no saves.
import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
const m=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
m.prepare();m.bake();m.seedVillage()
const c=new Float32Array(m.memory.buffer,m.config(),256)
c[144]=2;c[170]=1;c[173]=.28;c[174]=1;c[177]=.6;c[178]=.8
function frame(t,time,x,y,speed=0,weather=1,yaw=0){
 const u=Math.cos(yaw),v=Math.sin(yaw)
 c.set([x,y,1.72,time,weather===6?.86:0,0,1.235,u,-v,0,0,0,1,v,u,0,0])
 c[20]=c[128]=1;c[21]=m.elevation(x,y);c[129]=speed;c[134]=weather;c[147]=t+1
 m.render(384,216,1,0)
 assert.equal(c[220],c.slice(222,235).reduce((a,b)=>a+b,0))
 assert(c[220]>0&&c[221]<=c[220])
 assert(c[158]>0&&Number.isFinite(c[148]+c[149]))
 return {x:c[148],y:c[149],action:c[157]}
}
let a=frame(0,10,0,-9),origin=a
const reactions=new Set(),step=1/20
let maxStep=0,peak=0,updates=0,agents=0,retreat=0
for(let i=1;i<=136;i++){
 const dist=i<24?6.4:i<48?1.5:27
 const b=frame(0,10+i*step,origin.x,origin.y-dist,dist<2?6:0)
 maxStep=Math.max(maxStep,Math.hypot(a.x-b.x,a.y-b.y))
 peak=Math.max(peak,Math.hypot(origin.x-b.x,origin.y-b.y))
 agents+=c[220];updates+=c[221]
 if(i>=24&&i<=48)retreat=Math.max(retreat,Math.hypot(b.x-origin.x,b.y-origin.y+1.5)-1.5)
 assert(!m.modified(Math.floor(b.x),Math.floor(b.y)),'Entered a building')
 reactions.add(b.action);a=b
}
console.log('Deer', [...reactions],{maxStep,peak,updates,agents})
assert(reactions.has(6)&&reactions.has(4)&&retreat>.5&&peak>2&&maxStep<.55&&updates<agents*.55)
assert.notEqual(a.action,4,'Failed to relax after the threat left')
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
