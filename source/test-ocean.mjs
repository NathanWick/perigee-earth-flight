// Exercise the actual survey, vehicle sweep and shared environmental query.
// A descent must not replace the surface head or create hydraulic work.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {m} from './earth-fixture.mjs'
const src=name=>read('public/'+name+'.js','utf8')
const env={},s={walk:true,body:0,third:false,yaw:0,tilt:.1,feet:0}
const local=p=>[(p.lon+111.7462*Math.PI/180)*6371000*Math.cos(33.31*Math.PI/180),
 (p.lat-33.31*Math.PI/180)*6371000]
const alpine={hydro:()=>m,local}
Function('globalThis','alpine','s',['physics','universe','ocean','submarine'].map(src).join(';\n'))(env,alpine,s)
const {ocean,submarine}=env
const {titanic,bismarck,mariana,reef,volcano}=ocean.sites
assert.equal(ocean.depth(0,0),0)
assert.equal(ocean.depth(-3600,0),0)
assert(m.waterDepth(-3600,0)>2)
const initial=m.waterWork()
for(const site of Object.values(ocean.sites)){
 const {x,y,z,id}=site
 const bed=ocean.at(x,y,z+.5),surface=ocean.at(x,y,0)
 assert(Math.abs(m.oceanFloor(x,y)-z)<.01,id)
 assert.equal(surface.depth,-z)
 assert.equal(m.terrainLevel(x,y),0)
 assert.equal(bed.floor,-surface.depth)
 assert.equal(bed.clearance,.5)
 assert.equal(surface.pressureAtm,1)
 assert(bed.pressureAtm>surface.pressureAtm)
 assert(bed.light<surface.light)
 assert(Object.values(bed).filter(v=>typeof v==='number').every(Number.isFinite))
 assert(submarine.diveTo(id))
 const [u,v]=local(s)
 assert(Math.hypot(u-x,v-y)<.001)
 assert(s.rover.depth>0&&s.rover.depth<surface.depth)
 assert(!/NaN|undefined/.test(submarine.readout()))
 for(let i=0;i<90;i++)submarine.step(s,1/60,{lift:-1,boost:true})
 assert(s.rover.depth<surface.depth-1)
 for(let i=0;i<30;i++)submarine.step(s,1/60,{forward:1,side:.1,lift:1})
 assert(s.rover.depth>0&&s.rover.depth<ocean.depth(...local(s)))
 assert(submarine.leave())
 assert(!s.rover&&s.swim&&Math.abs(s.feet)<2)
 assert.equal(m.terrainLevel(x,y),0)
}
assert.equal(m.waterWork(),initial)
console.log('All five dive sites, pressure, depth, chamber clearance, return to swimming and unchanged water heads passed')
assert(ocean.at(reef.x,reef.y,-4).reef>.92)
assert(ocean.at(volcano.x,volcano.y,volcano.z+2).vent>.9)
assert(ocean.at(mariana.x,mariana.y,mariana.z+1).pressure>1000)
assert(ocean.at(mariana.x,mariana.y,-9900).light<1e-5)
assert(ocean.at(reef.x,reef.y,-4).temperatureC>23)
assert(ocean.at(titanic.x,titanic.y,-3000).temperatureC<5)
assert(ocean.depth(mariana.x,mariana.y+14000)<10000)
for(const {x,y,z} of [titanic,bismarck])for(let j=-140;j<=140;j+=10){
 assert(Math.abs(ocean.floor(x+j,y)-z)<.6)
 assert(Math.abs(ocean.floor(x,y+j)-z)<.6)
}
// The broad atlas must supply real ocean depths beyond the curated sites.
const sc=Math.PI*6371000/180
const xy=(lat,lon)=>[(lon+111.7462)*sc*Math.cos(33.31*Math.PI/180),(lat-33.31)*sc]
assert(ocean.depth(...xy(36,-151))>3000)
assert(ocean.depth(...xy(-3.3,-62.5))===0)
assert(ocean.depth(...xy(23.4,12.6))===0)
assert(ocean.depth(...xy(15,-40))>1500)
console.log('Subduction trench, volcanic vent, tropical shelf, two wreck aprons and global bathymetry passed')
