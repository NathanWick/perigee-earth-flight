import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {m} from './earth-fixture.mjs'
const src=n=>read('public/'+n+'.js','utf8')
const {fieldStorage,openWorldVault}=Function(src('world-vault')+';return {fieldStorage,openWorldVault}')()
const {fieldExperiments}=Function(src('sandbox')+';return {fieldExperiments}')()
const saved=new Map([['pg10:solo','saved build'],['perigee.loose.v1','saved supplies'],['perigee.currentWorld','my-world']])
const real={crypto,localStorage:{getItem:k=>saved.get(k),setItem:()=>assert.fail('sandbox accessed real save')}}
const open=async()=>{const v=openWorldVault(fieldStorage(real));await v.open();return v}
const lab=await open()
assert.equal(lab.getItem('pg10:solo'),null)
lab.setItem('perigee.loose.v1','{"items":[]}')
lab.setJournal([]);await lab.commit({})
assert.equal((await open()).getItem('perigee.loose.v1'),null)
assert.equal(saved.get('pg10:solo'),'saved build')
assert.equal(saved.get('perigee.currentWorld'),'my-world')
m.worldStreams(1)
const logs=[],sites=fieldExperiments(m,v=>logs.push(v))
assert.equal(new Set(sites.map(e=>e.id)).size,17)
function visit(id){
 m.liveFlow(0);m.clearFlood();m.resetWorld();m.liveFlow(1)
 const e=sites.find(e=>e.id===id)
 e.setup?.();return e
}
const advance=()=>{for(let i=0;i<80;i++)m.flowStep(.25)}
let e=visit('pond')
const full=m.terrainLevel(400,138)
assert.equal(m.waterDepth(421,138),0)
e.run();advance()
assert(m.terrainLevel(400,138)<full-.6)
for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]])assert(m.waterDepth(400+a*21,138+b*21)>.1)
visit('pond')
assert(Math.abs(m.terrainLevel(400,138)-full)<.005)
e=visit('dam')
assert(m.waterDepth(-3600,16)>5&&m.waterDepth(-3610,-15)<.15)
e.run();advance()
assert(m.waterDepth(-3600,16)<4&&m.waterDepth(-3610,-15)>2)
e=visit('branch')
assert(m.waterDepth(-3564,0)<.01);e.run();advance()
assert(m.waterDepth(-3564,0)>1)
e=visit('logs');e.run()
assert.equal(logs.length,3)
assert(logs.every(a=>a[0]===4&&a[1]===0&&a[2]===300))
console.log('Temporary storage, reset, four outlets, dam, diversion and timber setups passed')
function stepSite(e,t){
 for(let i=0;i<4*t;i++){m.flowStep(.25);e.tick?.(.25)}
}
const state=new Float32Array(m.memory.buffer,m.stationData(),128)
e=visit('mill');stepSite(e,6)
assert.equal(m.outletVolume(),0,'sealed sluice')
assert.equal(state[5],0)
const startLevel=m.terrainLevel(400,138)
e.run();stepSite(e,6)
assert(m.outletVolume()>5&&m.outletEnergy()>1000&&state[4]>0&&state[5]>0)
assert(m.terrainLevel(400,138)<startLevel)
assert(Math.abs(m.floodVolume()-160)<.02,'power generation consumes no water')
e.repeat();stepSite(e,14)
assert.equal(state[5],0,'wheel loses its power when closed')
e.repeat();stepSite(e,6)
assert(state[5]>0)
stepSite(e,500)
assert.equal(state[5],0,'finite supply equalizes')
e=visit('garden');stepSite(e,3)
assert.equal(state[7],0)
e.run();stepSite(e,13)
assert(state[7]>.8&&state[8]>.4&&state[7]>state[55],'near bed grows first')
e.repeat();stepSite(e,35)
assert(state[7]<.1&&m.waterDepth(-3565,0)<.01)
e=visit('channel')
assert.equal(m.waterDepth(418,138),0)
e.run([408,138]);stepSite(e,14)
assert(m.waterDepth(418,138)>.1)
assert(Math.abs(m.elevation(408,138)-4.15)<.01)
e.cycle();e.run([418,138])
assert.equal(logs.at(-1)[9],90)
assert(Math.abs(logs.at(-1)[7]/1000-1.65-m.elevation(418,138)+.3)<.002)
console.log('Measured sluice power, gate closure, finite drawdown, soil response and driven post passed')

// Use the engine's road footprint. Sample the exact start crossing between
// frames and require the six gates before a second crossing scores a lap.
{
 const rider={time:0,rover:{}}
 let xy
 const race=Function('s','alpine',src('sandbox')+';return circuitExperiment(()=>null)')(rider,{hydro:()=>m,local:()=>xy})
 const drive=(x,y)=>{xy=[x,y];rider.time+=.1;race.tick()}
 m.racewayEnabled(1)
 drive(-170,-108);drive(-170,-114)
 assert(!race.running,'wrong direction')
 drive(-170,-108)
 assert(race.running)
 drive(-170,-114);drive(-170,-108)
 assert(!race.result,'skipped gates')
 drive(-170,90)
 assert(!race.running,'teleport')
 function lap(detour){
  drive(-170,-120)
  for(let y=-115;y<=150;y+=5){
   drive(-170,y)
   if(detour&&y===0){
    for(let x=-165;x<=-130;x+=5)drive(x,y)
    for(let i=0;i<50;i++)drive(-130,y)
    for(let x=-135;x>=-170;x-=5)drive(x,y)
   }
  }
  const arc=(y,k)=>drive(-272+102*Math.cos(Math.PI*k/64),y+102*Math.sin(Math.PI*k/64))
  for(let k=1;k<=64;k++)arc(150,k)
  for(let y=145;y>=-150;y-=5){
   const a=Math.max(0,1-Math.abs(y)/125)
   drive(-374+34*a*a*(3-2*a),y)
  }
  for(let k=65;k<=128;k++)arc(-150,k)
  for(let y=-145;y<=-105;y+=5)drive(-170,y)
  assert.match(race.score(),/pts/)
  return race.result
 }
 const clean=lap(false)
 assert(clean.pct>99.9&&clean.points>0)
 race.resetLap()
 const wide=lap(true)
 assert(wide.pct<90&&wide.seconds>clean.seconds&&wide.points<clean.points)
 rider.rover=null;race.tick()
 assert(!race.running)
 m.racewayEnabled(0)
 console.log('Redtail automatic timing, gates, dirt percentage, score and resets passed')
}
