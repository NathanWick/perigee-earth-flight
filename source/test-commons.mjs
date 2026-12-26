// Install the same geometry, animal catalogue, water and collision data as a world load.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {m} from './earth-fixture.mjs'
const data=['makings','wild','lives','weighing','natures','decide','habitat','joinery','metro','commons'].map(n=>read('public/'+n+'.js','utf8')).join('\n')
function create(){
 return Function('$',data+';return {civic,species,profiles:lifeProfiles}')(()=>({}))
}
const {civic,species,profiles}=create()
m.seedPark()
let sections=0
const mesh=Object.create(m,{groundsMember:{value:(...args)=>sections=m.groundsMember(...args)}})
civic.install(mesh,[])
assert.equal(civic.byType.length,species.length)
assert.equal(new Set(civic.byType.map(p=>p.code)).size,species.length)
assert.equal(civic.plots.filter(p=>p.type>=0).length,species.length)
assert.equal(civic.byType.filter(p=>p.swim).length,35+species.slice(140,144).length)
const [park,city,pine,home]=civic.places
assert.deepEqual(civic.places.map(p=>p.id),['wildpark','city','pineZoo','oldTown'])
function checkEntry(x,y){
 const z=m.terrainLevel(x,y)
 assert(Math.abs(m.footing(x,y,z+.1)-z)<.1,'walkable entrance '+[x,y,z,m.footing(x,y,z+.1)])
 assert(m.ceiling(x,y,z+.1)>z+2,'clear headroom '+[x,y])
 assert(m.waterDepth(x,y)<.04)
 return z
}
for(const p of civic.byType){
 const {x,y,type,code}=p
 assert.equal(civic.nearby(x,y-12.65),p,code)
 const z=checkEntry(x,y-12.65)
 assert(m.ceiling(x+2,y-10,z+.01)<z+1,'physical rail '+code)
 assert(p.kit.length===4&&profiles[type]&&p.animal.name===species[type])
 assert.equal(m.waterDepth(x,y)>1,p.swim,code+' water')
 const samples=[]
 // One on foot may be asleep: look again now and then through an hour.
 for(const sec of p.swim||p.fly?[0,5,10,15,22]:Array.from({length:90},(_,i)=>i*40)){
  civic.populate(x,y-12.65,sec,(r,owner)=>{
   assert.equal(owner,-3)
   if(r.type!==type)return
   assert.equal(r,p.animal)
   assert(Math.abs(r.x-x)<8&&Math.abs(r.y-y)<8&&Number.isFinite(r.z))
   assert.equal(m.waterDepth(r.x,r.y)>.25,p.swim,code+' resident')
   samples.push(r.x)
  })
 }
 assert.equal(samples.length,p.swim||p.fly?5:90)
 assert(Math.max(...samples)-Math.min(...samples)>1,code+' resident can roam')
}
assert(new Set(civic.byType.map(p=>p.fittings.join())).size>=9)
civic.populate(home.x,home.y,0,()=>assert.fail('distant residents should sleep'))
checkEntry(park.x,park.y);checkEntry(city.x,city.y)
assert(civic.trading(...civic.city.stalls[0]))
assert(!civic.trading(city.x,city.y))
for(let i=0;i<2;i++){
 const x=civic.city.square[0],y=civic.city.square[1]+57
 assert(m.ceiling(x,y,m.terrainLevel(x,y)+20)<1000,'clocktower collision')
 assert.equal(m.footing(pine.x,-69.5,15.06),15)
 m.resetWorld();m.seedVillage();m.seedPark()
}
console.log('Both zoos, '+sections+' public sections, '+species.length+' unique pens, pools, entrances, residents and market passed')
// A legacy building on either lot triggers the alternate address for that world.
// Switching rooms must not inherit another player's private choices.
const saves=new Map()
globalThis.worldVault={getItem:k=>saves.get(k),setItem:(k,v)=>saves.set(k,v)}
const legacy=create().civic
legacy.install(mesh,[['building',0,0,[4,11,300,24,0,park.x*1000,park.y*1000,0,0,0,0],234],['cut',0,-550,0,1],['cut',city.x,city.y,0,1]])
assert.equal(saves.get('perigee.civicLots'),'3')
assert.equal(saves.get('perigee.cityLot'),'1')
const alternate=legacy.places
assert.notEqual(alternate[0].x,park.x)
assert.notEqual(alternate[1].x,city.x)
for(const p of alternate.slice(0,2))checkEntry(p.x,p.y)
assert(legacy.sync(true))
assert.deepEqual(legacy.places,civic.places)
assert(!legacy.sync(true))
assert(legacy.sync(false))
assert.deepEqual(legacy.places,alternate)
const restored=create().civic
restored.install(mesh,[])
assert.deepEqual(restored.places,alternate)
delete globalThis.worldVault
console.log('Prior edits, saved lot choices and room transitions passed')

// Optional species are absent from gates and residents until enabled.
globalThis.worldContent={speciesEnabled:t=>t<138||t>139}
for(const t of [138,139]){
 const gate=restored.byType[t]
 assert.equal(restored.nearby(gate.x,gate.y-12.65),undefined)
 restored.populate(gate.x,gate.y,0,r=>assert.notEqual(r.type,t))
}
globalThis.worldContent.speciesEnabled=()=>true
for(const t of [138,139]){
 const gate=restored.byType[t]
 assert.equal(restored.nearby(gate.x,gate.y-12.65),gate)
}
// The shark pool must stay full from its own fence, the shared path, the
// neighbouring garden and a low flight, whichever way the camera arrived.
{
 const c=new Float32Array(m.memory.buffer,m.config(),256),shark=restored.byType[27]
 let time=100
 const look=(dx,dy,up)=>{
  const x=shark.x+dx,y=shark.y+dy,d=Math.hypot(dx,dy,up),flat=Math.hypot(dx,dy)
  const f=[-dx/d,-dy/d,-up/d],r=[-dy/flat,dx/flat,0].map(v=>-v)
  const u=[r[1]*f[2]-r[2]*f[1],r[2]*f[0]-r[0]*f[2],r[0]*f[1]-r[1]*f[0]]
  c.set([x,y,up,time+=.1,0,0,1,...r,...u,...f]);c[16]=0
  m.render(1280,720,2,0)
  return m.waveVertices()
 }
 assert(m.waterDepth(shark.x,shark.y)>.3)
 const seen=[]
 for(let a=0;a<8;a++)for(const [d,up] of [[12.6,2],[14,2],[22,6],[35,12],[60,30]])
  seen.push([a*45,d,up,look(Math.sin(a*Math.PI/4)*d,Math.cos(a*Math.PI/4)*d,up)])
 assert.deepEqual(seen.filter(v=>v[3]<300),[])
 console.log('Shark pool stays full from',seen.length,'viewpoints')
}
