// A finite pour fans out over the meadow. A second case overtops a
// crater and retains a deep pool after the shallow sheet recedes.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {m} from './earth-fixture.mjs'
const clock={speed:1}
const alpine=Function('wasm','skyTime','HOME_LAT','HOME_LON','R',readFileSync('public/alpine.js','utf8')
 .replace('let m,config,nHull','let m=wasm,config,nHull')+';return alpine')(m,clock,0,0,6371000)
const view={body:0,lat:0,lon:0}
const sources=()=>alpine.waterSources(view,true)
m.worldStreams(1)
function reset(){
 m.liveFlow(0);m.clearFlood();m.resetWorld();m.liveFlow(1)
}
function step(seconds){
 for(let i=0;i<seconds*4;i++)m.flowStep(.25)
}
const save=()=>Array.from({length:8},(_,k)=>new Uint8Array(m.memory.buffer,m.waterPort(),m.saveWater(k)*32).slice())
const vault=Function(readFileSync('public/world-vault.js','utf8')+';return openWorldVault({})')()
function portable(water){
 const file=vault.portable({name:'Flood test',entries:{},water})
 const restored=vault.unpack(file).water
 assert.deepEqual(restored,water)
 return restored
}
function resume(snapshot){
 reset()
 for(const [k,block] of snapshot.entries()){
  new Uint8Array(m.memory.buffer,m.waterPort(),block.length).set(block)
  assert(m.loadWater(k,block.length/32))
 }
 assert(m.loadWater(8,0))
}
function balance(initial){
 const total=m.floodVolume()+m.floodOut()+m.floodAbsorbed()
 assert(Math.abs(total-initial)<Math.max(.00001,initial*.00002),[total,initial])
}
function groundColor(){
 m.floodFocus(36,138)
 return new Uint8Array(m.memory.buffer,m.floodMap(80,1)+4*(80*161+80),3).slice()
}
reset()
assert(m.spillTin(36,138))
assert.match(sources(),/Pour · 143 m N/)
step(45)
const wet=save()
step(120)
const damp=m.floodSoil(36,138),tint=groundColor()
assert(damp>0&&m.rootWetness(36,138,m.elevation(36,138))>=damp)
assert.equal(m.waterDepth(36,138),0)
assert.equal(m.drawLitres(36,138,m.elevation(36,138),1),0)
assert.equal(m.waterWork(),0)
assert.equal(sources(),'')
balance(.012)
resume(wet);step(120)
assert.equal(m.floodSoil(36,138),damp)
resume(save())
assert.equal(m.floodSoil(36,138),damp)
clock.speed=0;alpine.flowStep(86400)
assert.equal(m.floodSoil(36,138),damp)
alpine.jumpWater(86400)
assert.equal(m.floodNear(36,138),0)
assert.equal(m.saveWater(6),0)
assert.equal(m.rootWetness(36,138,m.elevation(36,138)),0)
const dry=groundColor()
assert(tint.every((c,i)=>c<dry[i]),[tint,dry])
balance(.012)
resume(save())
balance(.012)
assert.equal(m.waterSignals(),0)
console.log('Surface tin → damp soil → dry soil, hold and reload passed')

// The same status row runs on the weather HUD. Polling must be read-only,
// and a sleeping pool or a moisture timer must never keep the label up.
const play=readFileSync('public/play.js','utf8')
const air=Function('globalThis',readFileSync('public/layers.js','utf8')+'\n'+readFileSync('public/atmosphere.js','utf8')+';return globalThis.atmosphere')({})
const row={hidden:true,textContent:'',replaceChildren(...list){this.textContent=list.filter(e=>e.tag==='b').map(e=>e.value).join(' · ')}},world={atmosphere:air,worldEvents:{}}
const watch={shown:false,barred:false,since:()=>({gone:1}),span:()=>'0:01 so far'}
const show=Function('s','alpine','globalThis','$','eventWatch','worldEvents','lineElement',play.slice(play.indexOf('let nextActivity='),play.indexOf('function hud()'))+';return showActivity')(view,alpine,world,()=>row,watch,world.worldEvents,(tag,value)=>({tag,value}))
let now=0
function status(label){
 show(now+=500,'')
 assert.equal(row.textContent,label)
 assert.equal(row.hidden,!label)
}
function spread(x,y){
 const count=m.saveWater(6)
 const a=new Float32Array(m.memory.buffer,m.waterPort(),count*8)
 const xy=new Int32Array(a.buffer,a.byteOffset,a.length)
 let radius=0
 for(let k=0;k<a.length;k+=8)if(a[k+2]>.001)radius=Math.max(radius,Math.hypot(xy[k]-x,xy[k+1]-y))
 return radius
}
function release(x,r,dose){
 reset()
 if(r)assert(m.edit(x,138,r,44))
 assert(m.pourWater(x,138,dose))
 step(20)
 const distance=spread(x,138)
 assert(distance>35,distance)
 balance(dose)
 world.worldEvents.activity='Meteor impact'
 air.emit('smoke',x,138,0,50,1,'meteor')
 air.emit('smoke',x,138,0,50,1,'meteor')
 const source=alpine.waterSources(view)
 assert.match(source,/^Water release · /)
 status('Meteor impact · '+source+' · Smoke')
 world.worldEvents.activity=''
 status(source+' · Smoke')
 // The Running events box or the bar with Cancel already shows them.
 watch.shown=true;status('');watch.shown=false
 let t=20
 while(t<600&&(m.waterWork()&8)){step(1);t++}
 assert.equal(m.waterWork(),0)
 const active=new Float64Array(m.memory.buffer,m.waterActivity(x,138,x,138,0),22)
 assert.equal(active[0],0)
 m.stopWaterActivity()
 status('Smoke')
 air.cancel('meteor')
 status('')
 balance(dose)
 alpine.jumpWater(86400)
 assert.equal(alpine.localWaterBacklog,0)
 step(900) // What sank during the day leaves the pool to run level once more.
 assert.equal(m.waterWork(),0)
 balance(dose)
 const version=m.waterBedVersion()
 step(60)
 assert.equal(m.waterBedVersion(),version)
 status('')
 console.log({dose,distance,settledSeconds:t,pool:m.floodVolume(),absorbed:m.floodAbsorbed()})
}
release(36,0,120)
assert(m.floodAbsorbed()>100&&m.floodVolume()<20)
release(400,14,3000)
assert(m.floodVolume()>300&&m.floodAbsorbed()>2000,'the crater keeps what it holds and the ground around it drinks the rest')

// Every sheet and pool on open ground goes away within half an hour. Water in
// a pit that was dug, or in a lake, stays where it is.
{
 const drain=(x,y,dose,limit,setup)=>{
  reset();setup?.();assert(m.pourWater(x,y,dose))
  let t=0;while(t<limit&&(t<30||m.floodVolume()>1)){step(5);t+=5}
  balance(dose);return t
 }
 const meadow=drain(-130,67,3000,1800)
 assert(m.floodVolume()<=1&&meadow<900,'the meadow drinks it all, not only the edge')
 step(150)
 assert.equal(m.floodSoaking(),0,'and then nothing is left to look at')
 drain(400,138,300,600,()=>m.edit(400,138,14,44))
 assert(m.floodVolume()>250,'a dug pond keeps its water')
 // A saved puddle sinks on after it is opened.
 reset();m.pourWater(-130,67,3000);step(240)
 const half=save(),before=m.floodVolume();assert(before>300)
 resume(half);step(180);assert(m.floodVolume()<.4*before)
 balance(3000)
 console.log('3,000 m³ on a meadow is gone after',meadow,'s. A dug pond stays')
}

// The inspection window can move anywhere. Two unfinished releases must
// still point back to their own coordinates after both emitters empty.
reset()
assert(m.pourWater(36,138,120)&&m.pourWater(-130,67,120))
step(.5)
const during=save(),initial=sources()
const marks=alpine.waterEvents()
assert.deepEqual([...marks].sort(),[[1,-130,67],[1,36,138]])
// Use the real map projection and active release locations. Nearby
// sources share a marker on the globe and separate again on zoom-in.
const survey=Function('earthStudio','HOME_LAT','HOME_LON','R','TAU',
 readFileSync('public/survey.js','utf8')+';return earthSurvey')({
  surveyCamera:(lat,lon,h)=>({lat,lon,h})
 },0,0,6371000,2*Math.PI)
const atlas=Function('globalThis',readFileSync('public/event-atlas.js','utf8')+';return globalThis.eventAtlas')({})
function arrows(span,events){
 const {project}=survey.map(0,0,span,800,632,m)
 const tips=[]
 let depth=0
 const ctx={canvas:{width:800,height:632},save(){depth++},restore(){depth--},
  arc(x,y,r){tips.push([x,y,r])},
  beginPath(){},moveTo(){},lineTo(){},stroke(){},fill(){},fillText(){},setLineDash(){}}
 atlas.marks(ctx,project,1,{list:events.map(([k,x,y])=>({key:k+' '+x+' '+y,x,y,color:'#fff'}))})
 assert.equal(depth,0)
 return tips
}
assert.equal(arrows(1000,marks).length,2)
assert.equal(arrows(1000000,marks).length,1)
assert.equal(arrows(120,marks).length,0)
assert.equal(arrows(1000,marks).length,2)
assert.equal(arrows(1000000,[[1,Math.PI*6371000,0]]).length,0,'far hemisphere')
resume(portable(during))
assert.equal(sources(),initial)
assert.deepEqual(alpine.waterEvents(),marks)
step(10)
m.floodFocus(50000,50000)
assert.match(sources(),/Water release · 146 m NW/)
assert.match(sources(),/Water release · 143 m N/)
assert.match(alpine.waterSources(view),/\+1$/)
const before=save(),version=m.waterBedVersion()
for(let i=0;i<100;i++)sources()
assert.deepEqual(save(),before)
assert.equal(m.waterBedVersion(),version)
assert(before[7].length>12*32,'source tags should span more rows than the emitter limit')
resume(portable(before));step(2)
assert.equal(sources(),initial)
balance(240)
// A legacy snapshot has no diagnostic tags. Report the actual active
// sheet instead of inventing a release point or losing any stored depth.
before[7]=new Uint8Array()
resume(before);step(1)
assert.match(sources(),/Surface flow/)
balance(240)
reset()
assert.equal(sources(),'')
assert.equal(arrows(1000,alpine.waterEvents()).length,0)
assert.equal(marks.length,2,'a fresh poll overwrote the rendered snapshot')
assert(m.startSurge(-1100000,0,3,1))
assert.match(sources(),/Impact wave/)
step(35)
assert.equal(sources(),'')
assert(m.edit(-239700,355000,12000,44))
m.waterWork()
assert.match(sources(),/River inlet/)
const [kind,east,north]=new Int32Array(m.memory.buffer,m.waterEvents(),3)
assert.equal(kind,9)
assert(Math.abs(Math.hypot(east+239700,north-355000)-12000)<2,'inlet must be on the rim')
console.log('Independent flood locations, inspection pan, passive polling, reload, old saves, waves and basin sources passed')
