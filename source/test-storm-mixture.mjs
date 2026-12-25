import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
import {m} from './earth-fixture.mjs'
const box={localStorage:{getItem(){},setItem(){}}}
const air=Function('globalThis','alpine',read('public/matter.js','utf8')+'\n'+read('public/layers.js','utf8')+'\n'+read('public/atmosphere.js','utf8')+';return globalThis.atmosphere')(box,{hydro:()=>m})
const q={body:0,eventStorm:{u:-1100000,v:0,power:5}}
const load=new Float32Array(m.memory.buffer,m.stormLoad(0,0,0,0,0,0,0),5)
const run=(seconds=2,rate=20)=>{for(let i=0;i<rate*seconds;i++)air.sweep(q,m,1/rate)}
run()
assert(load[0]>.95&&load[1]===0,'sea spray without stray leaves')
const wet=load[0]
m.resetWorld()
assert(load.every(n=>n===0))
run(2,60)
assert(Math.abs(wet-load[0])<.02,'similar pickup across frame rates')
Object.assign(q.eventStorm,{u:-11,v:13})
run()
assert(load[1]>.9&&load[0]===0,'trees in the funnel inflow')
const donor=air.emit('fallout',-11,13,0,105,4)
air.emit('ash',-11,13,0,96,3)
air.emit('smoke',-11,13,0,80,3)
const dust=()=>air.state().clouds.reduce((a,c)=>a+c.dust,0)
const initial=dust()
run(1)
assert(load.slice(2).every(n=>n>.25),'all three plume materials visible on the vortex')
assert(air.state().clouds.some(c=>c.loft===donor&&c.dust>0))
assert(Math.abs(initial-dust())<1e-6)
const frozen=[...load]
air.sweep(q,m,0)
assert.deepEqual([...load],frozen)
q.eventStorm.u+=120
run(8)
assert(load.slice(2).every((n,i)=>n<frozen[i+2]),'debris clears after leaving plume')
q.eventStorm=null
run(1)
assert(load.every(n=>n===0),'ending the storm frees its load')

// The voxel bed cannot hang above the new crater. Preserve indexing
// and collision of unrelated edits and support rebuilding at the site.
m.resetWorld()
for(const x of [15,50,16,54,18])assert(m.edit(x,0,Math.round(m.terrainLevel(x,0))+2,3))
const far=m.elevation(50.5,.5),near=m.elevation(15.5,.5)
assert.equal(m.edit(15,0,1,44),0)
assert.equal(m.impactCount(),0)
assert(m.edit(15,0,12,44))
assert(m.elevation(15.5,.5)<near-2)
assert(!m.modified(15,0)&&!m.modified(18,0))
assert.equal(m.elevation(50.5,.5),far)
assert(m.edit(15,0,Math.round(m.terrainLevel(15,0))+1,3))
assert(m.modified(15,0))
assert.equal(m.impactCount(),1)
assert(!m.impactFrom(15,0,0,1))
assert(m.impactBox(28,0,2,2)&&!m.impactBox(28,13,2,2))
m.resetWorld()
assert(m.edit(0,5,-16,8))
assert(!m.impactCount(),'intact overburden protects the surface')
assert(m.edit(0,5,-1,8))
assert(m.impactArea(.5,5.5,0))
// The fast software renderer once filled the entire viewport with
// one solid triangle while passing the debris skirt at eye level.
m.resetWorld();m.seedVillage()
const c=new Float32Array(m.memory.buffer,m.config(),256)
const yaw=Math.atan2(2,30),a=Math.sin(yaw),b=Math.cos(yaw),u=Math.sin(-.17),v=Math.cos(-.17)
c[20]=c[128]=c[170]=c[174]=1;c[173]=.44;c[177]=.6;c[178]=.8;c[144]=2
c.set([-11,-20,6,3.2,.12,.24,1.1,b,-a,0,a*u,b*u,v,a*v,b*v,-u,0])
c[21]=m.elevation(-11,-20)
c.set([6,117,-9,10,0],134);c[244]=5
m.render(640,360,0,0)
const image=new Uint32Array(m.memory.buffer,m.framebuffer(),640*360)
const background=new Set()
for(let y=20;y<250;y+=3)for(let x=50;x<590;x+=3)background.add(image[y*640+x])
assert(background.size>100,'nearby dust should transmit the scene behind it')
console.log('Tornado surface samples, airborne transfer, release, crater voxels and subsurface protection passed')
