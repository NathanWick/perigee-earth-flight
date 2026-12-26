// Digging beside standing water. A wide cut has no metre tiles, so the duck
// pond at Terrace Farms stayed glued to its slope above a dry pit. Under the
// ground a brook one metre deep filled a whole hall to the height of its
// spring. Use the game's own strokes, flow clock and save port.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {m} from './earth-fixture.mjs'
const source=['makings','wild','lives','weighing','natures','decide','habitat','joinery','metro','aiming','farmland','commons'].map(n=>read('public/'+n+'.js','utf8')).join('\n')
globalThis.worldVault=undefined
const {civic,farmland}=Function('$',source+';return {civic,farmland}')(()=>({}))
const tick=t=>{for(let i=0;i<t*4;i++)m.flowStep(.25)}
const save=()=>Array.from({length:8},(_,k)=>new Uint8Array(m.memory.buffer,m.waterPort(),m.saveWater(k)*32).slice())
function load(copy){
 for(const [i,data] of copy.entries()){
  new Uint8Array(m.memory.buffer,m.waterPort(),data.length).set(data)
  assert(m.loadWater(i,data.length/32))
 }
 assert(m.loadWater(8,0))
}
function fresh(replay=()=>{}){
 m.liveFlow(0);m.clearFlood();m.resetWorld();m.seedVillage();m.seedPark();civic.install(m,[])
 replay();m.liveFlow(1)
}
fresh()
const {lot}=farmland,x=lot.x-21,y=lot.y+24,pit=y-20,level=(u,v)=>m.terrainLevel(u,v)
const dig=()=>assert(m.edit(x,pit,20,44))
const full=level(x,y),depth=m.waterDepth(x,y)
assert(depth>3)

// A crater out of reach leaves the pond asleep and without a record.
assert(m.edit(x,y-60,20,44))
assert.equal(m.waterWork(),0);assert.equal(m.floodVolume(),0)
fresh()
dig()
const volume=m.floodVolume()
assert(volume>300,'the pond owns a finite volume '+volume)
assert(m.waterWork()&8,'the pond is moving')
tick(3)
assert(m.waterDepth(x,pit+8)>.02,'water has run down into the pit')
const wave=save()
tick(60)
assert(m.waterDepth(x,pit)>.3,'the pit holds water '+m.waterDepth(x,pit))
assert(level(x,y)<full-1.5,'the pond has fallen')
assert(Math.abs(level(x,pit)-level(x,y-4))<.1,'one surface across the old bank')
assert(Math.abs(m.floodVolume()+m.floodOut()+m.floodAbsorbed()-volume)<.5,'no water made or lost')
const settled=level(x,pit)
// The same file format, in the middle of the fall.
fresh(dig);load(wave);tick(60)
assert(Math.abs(level(x,pit)-settled)<.05,'resumes from a save')
// A world saved before this fix has the pit and no water record.
fresh(dig)
load([new Uint8Array(new Float32Array(8).buffer),...Array.from({length:7},()=>new Uint8Array())])
tick(63)
assert(Math.abs(level(x,pit)-settled)<.05,'an older pit fills after loading')
// Raising the ground again displaces the water. It never doubles it.
assert(m.edit(x,y,14,45));tick(30)
assert(Math.abs(m.floodVolume()+m.floodOut()+m.floodAbsorbed()-volume)<.5)
assert(m.waterDepth(x,y)<.2,'the raised pond bed is dry '+m.waterDepth(x,y))
console.log('Duck pond runs into a wide pit',{volume,full,settled})

// Mirage Springs, and a blast far wider than the lake.
for(const [u,v,r] of [[3600,-3640,24],[3900,-3600,650]]){
 fresh();assert(m.edit(u,v,r,44))
 assert(m.waterWork()&8,'the oasis notices a cut of '+r)
}

// A giant hall at 13205200, -4996839. Its brook runs down to a still lake.
const X=13205200,Y=-4996839,line=(u,v,z=288.5)=>m.caveWater(X+u+.5,Y+v+.5,z)
const wetHall=()=>{let n=0;for(let v=-60;v<=60;v+=4)for(let u=-60;u<=70;u+=4)if(line(u,v)>-1e6)n++;return n}
function bore(){
 for(let k=0;k<3;k++)for(let v=0;v<=4;v+=2)for(let u=-22;u<-12;u+=2)
  m.edit(X+u,Y+v,Math.round((288.2-k*1.5)*100),34)
}
fresh();m.worldStreams(1)
const before=wetHall(),brook=line(-20,-2)
assert(brook>289)
bore()
tick(1)
assert(line(-20,2)<brook-.5,'the brook falls into the pit')
tick(20)
const held=line(-20,2)
assert(held>285.3&&held<286,'the pit fills to its lowest rim '+held)
assert.equal(line(-20,-2),brook,'the brook above still runs')
assert(line(-13,12)<-1e6,'the bed below the pit is dry')
assert(wetHall()<=before+4,'the hall stays dry '+[before,wetHall()])
assert.equal(m.flowLimited(),0)
assert.equal(m.channelCells()<8000,true)
tick(240)
assert.equal(m.waterWork()&4,0,'and the water comes to rest')
console.log('A brook fills only the pit',{brook,held})
