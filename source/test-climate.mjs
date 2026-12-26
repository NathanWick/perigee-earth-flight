// Exercise the same clock, plant model and event code as solo play.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {m} from './earth-fixture.mjs'
const source=n=>readFileSync('public/'+n+'.js','utf8')
const nodes={},$=id=>nodes[id]??={style:{setProperty(){},removeProperty(){}},classList:{add(){},toggle(){}},append(){},replaceChildren(){},setAttribute(){},getAttribute(){}}
const s={walk:true,third:false,body:0,time:0,rain:0,lat:33.31*Math.PI/180,lon:-111.7462*Math.PI/180,jump:0}
const shots=[],poses=[],skySteps=[]
const mesh=Object.create(m,{eventPose:{value:(...args)=>{poses.push(args);m.eventPose(...args)}}})
const alpine={belowRock:()=>false,hydro:()=>mesh,local:()=>[415,-250],height:()=>m.terrainLevel(415,-250)}
const root={atmosphere:{step:seconds=>skySteps.push(seconds)}}
const {clock,weather,garden,model,events}=Function('globalThis','s','$','alpine','shots',`
 const gravityHere=()=>9.81,room=false,document={createElement:()=>$(Math.random())},notify=()=>{},trailSound=()=>{}
 let firstPerson=true
 const forge={godEdit(x,y,r,op){shots.push(op);return alpine.hydro().edit(x,y,r,op)}}
 ${['sky-time','climate','action-dial','crops','garden','world-events'].map(source).join('\n')}
 const garden=globalThis.garden
 return {clock:skyTime,weather:globalThis.worldClimate,garden,model:gardenModel,events:globalThis.worldEvents}
`)(root,s,$,alpine,shots)
const near=(x,y,e=.000001)=>assert(Math.abs(x-y)<e,JSON.stringify({x,y,e}))
const month=Date.UTC(2024,6,15,12),winter=Date.UTC(2024,0,15,12)
const y=lat=>(lat-33.31)*6371000*Math.PI/180
const site=(lat,date,z=100,w=.9)=>weather.at(0,y(lat),z,w,date)
for(const [date,sign] of [[month,1],[winter,-1]]){
 weather.publish(m,date)
 const warm=site(sign*45,date),cold=site(-sign*45,date)
 assert(warm.hours>14&&cold.hours<10&&warm.temperature>cold.temperature+16)
 assert(warm.sun>cold.sun&&warm.growth>cold.growth)
 assert.equal(site(89*sign,date).hours,24)
 assert.equal(site(-89*sign,date).hours,0)
 assert.equal(site(89*sign,date).growth,0,'summer sun cannot thaw permanent ice')
 assert.equal(site(0,date,5600).growth,0)
 assert.equal(site(0,date,100,0).growth,0)
 for(const lat of [89,45,0,-45,-89]){
  const c=site(lat,date)
  near(c.snow,weather.snowCover(Math.sin(lat*Math.PI/180),100,.9,weather.snowState(date)[0]))
  const v=new Float32Array(m.memory.buffer,m.climateSample(y(lat),100,.9),7)
  ;[c.temperature,c.hours,c.sun,c.growth,c.frost,+c.ice,c.snow].forEach((x,i)=>near(x,v[i],i===0?.23:.055))
 }
}
// Compare the same pollinator time series at an identical solar altitude.
const survey=new Float32Array(m.memory.buffer,m.config(),256)
m.habitatLight(.72)
function flightHeight(ms){
 weather.publish(m,ms)
 let height=0
 for(let t=0;t<90;t+=3){m.scout(11,t);height+=survey[161]}
 return height
}
assert(flightHeight(month)>flightHeight(winter)+2,'cold-season pollinators stay near shelter')
clock.set(month,1,false,true)
garden.restore()
const c=weather.current()
assert.equal(c.season,'Summer')
assert.equal(c.weekday,'Monday')
assert.equal(c.dayOfYear,197)
assert.equal(weather.calendar({lat:-.5,lon:0},month).season,'Winter')
assert.equal(weather.calendar({lat:0,lon:-2},Date.UTC(2024,0,1,2)).date,'2023-12-31')
assert.equal(weather.suitability({temperature:[27,32,38]},site(45,month)),0)
const rich={waterDepth:()=>0,terrainLevel:()=>100,modified:()=>false,soilAt:()=>1,shaftAt:()=>false,rootWetness:()=>.9}
const orchard=model(rich,null,month)
const [north,south,cap]=[45,-45,89].map(lat=>orchard.plant(0,y(lat),0))
orchard.advance(10)
assert(north.g>.3&&south.g===0&&cap.g===0&&cap.damage>north.damage)
const saved=orchard.snapshot(),again=model(rich,structuredClone(saved),month+10*86400000)
orchard.advance(10)
for(let i=0;i<10;i++)again.advance(1)
assert.deepEqual(again.snapshot(),orchard.snapshot())
assert.equal(cap.issue,5)
garden.clock('clockDouble');garden.elapse(.5)
near(clock.utc,month+1000)
near(garden.days,1/86400)
assert.equal(skySteps.at(-1),1)
function launch(id,x){
 events.setup(true);events.select(id)
 events.pick([x,0],assert.fail,()=>{})
 events.pick([415,-250],assert.fail,()=>events.commit())
 events.arrival()
 assert(events.active&&!garden.clockBlocked)
}
launch(0,415)
const start=m.terrainLevel(415,0)
garden.clock('clockStop');garden.elapse(75)
near(clock.utc,month+1000)
assert.equal(poses.at(-1)[8],-48)
garden.clock('clockQuad');garden.elapse(6)
assert.equal(poses.at(-1)[8],-24)
assert.equal(shots.length,0)
garden.elapse(6)
assert(m.terrainLevel(415,0)<start&&shots.length===1)
garden.clock('hour')
assert(!events.active&&shots.length===1)
launch(1,2810) // Keep the enlarged crater clear of the village snow probe below.
const initialETA=poses.at(-1)[8]
garden.clock('clockDouble');garden.elapse(6)
near(poses.at(-1)[8],initialETA+12)
garden.clock('day')
assert(!events.active&&shots.length===2)
near(garden.days,(clock.utc-month)/86400000)
near(skySteps.reduce((x,y)=>x+y,0),garden.days*86400)
const save=garden.snapshot(),stamp=garden.stamp,utc=clock.utc
clock.set(utc+3*86400000,1)
near(garden.days,save.days+3)
clock.set(utc,2,false,true)
garden.restore(save)
assert.equal(garden.stamp,stamp)
assert(garden.activeRate('clockDouble'))
assert.deepEqual(garden.snapshot(),save)
console.log('Solar geometry, polar night and ice, crop health and replay, accelerated meteor and bomb, held time, weather and save/restore passed')

// A compressed winter follows the same date as a restored one. Pin
// camera and illumination, including the retained outer surface rings.
const x=lon=>(lon+111.7462)*6371000*Math.cos(33.31*Math.PI/180)*Math.PI/180
const northField=[x(-95),y(45)],southField=[x(169),y(-45)],tropics=[x(21),y(1)]
const material=([u,v])=>m.materialAt(u,v,m.terrainLevel(u,v))
const blue=rgba=>rgba>>>16&255
const ranges=new Int32Array(m.memory.buffer,m.batches(),12)
const bands=new Int32Array(m.memory.buffer,m.terrainBands(),4)
const revision=m.worldRevision()
survey.set([...northField,1.72,6,0,-1,1.235,1,0,0,0,.8,.6,0,.6,-.8,0])
survey[20]=survey[128]=survey[131]=survey[144]=1
survey[21]=m.terrainLevel(...northField)
function ground(){
 m.render(800,500,2,0)
 assert(ranges[2]>=0&&ranges[3]>0&&bands[0]>=0&&bands[2]>=0)
 const pixels=new Uint32Array(m.memory.buffer,m.geometry()+ranges[2]*16,ranges[3]*4)
 let sum=0
 for(let i=3;i<pixels.length;i+=4)sum+=blue(pixels[i])
 return sum*4/pixels.length
}
function atlas(){
 m.orbitalRows(64,65,...northField,256,64,65)
 return new Uint32Array(m.memory.buffer,m.approachColors(),16384)[64*129]
}
clock.set(winter,1,false,true);garden.restore()
const cold=ground(),nearby=m.studioPixel(...northField),distant=m.mapRegional(...northField),staticTile=atlas()
assert.equal(material(northField),8)
assert.notEqual(material(southField),8)
assert.notEqual(material(tropics),8)
assert.equal(m.snowDepth(...northField),0,'seasonal colour does not mint a weather deposit')
assert.equal(site(0,winter,5500).snow,1)
assert(site(45,winter,100,.9).snow>site(45,winter,100,.05).snow)
const savedSnow=garden.snapshot()
garden.clock('clockRush');garden.elapse(90)
const spring=site(45,clock.utc).snow
assert(spring>0&&spring<1)
garden.elapse(92)
const warm=ground()
assert(cold>warm+30,[cold,warm])
assert(blue(nearby)>blue(m.studioPixel(...northField))+60)
assert(blue(distant)>blue(m.mapRegional(...northField))+60)
assert.equal(material(southField),8)
assert.notEqual(material(northField),8)
assert.notEqual(material(tropics),8)
assert.equal(atlas(),staticTile)
assert.equal(m.worldRevision(),revision)
assert.equal(m.terrainLevel(...northField),survey[21])
// An isolated deposit is still visible where the seasonal pack is gone.
new Float32Array(m.memory.buffer,m.snowPort(),4).set([...northField,80,.06])
m.publishWeather(1)
assert.equal(material(northField),8)
m.publishWeather(0)
assert.notEqual(material(northField),8)
clock.set(winter,1,false,true);garden.restore(savedSnow)
assert.equal(m.studioPixel(...northField),nearby)
assert.equal(material(northField),8)
survey[131]=0
assert.equal(material([0,0]),8)
for(let i=0;i<3;i++)garden.clock('twoMonths')
assert.notEqual(material([0,0]),8,'the festive village also thaws')
assert.notEqual(material(northField),8)
console.log('Seasonal snow, opposite hemispheres, retained terrain, deposits, thaw and restore passed')
// Isolate the actual precipitation pass. Flakes are compact and drift
// across the view. Rain draws long streaks with a change in depth.
function drops(coords,ms,rain){
 weather.publish(m,ms)
 survey.set([...coords,5,12,rain,.45,1.235,1,0,0,0,.8,.6,0,.6,-.8,0])
 survey[21]=m.terrainLevel(...coords)
 survey[131]=rain?1:0
 survey[134]=rain?3:0
 m.prepareFrame(640,400,3,0)
 const count=m.visualPass(7)
 const points=new Float32Array(m.memory.buffer,m.geometry(),4*count)
 let streaks=0
 for(let i=0;i<points.length;i+=12)
  if(Math.abs(points[i+2]-points[i+10])>.04)streaks++
 m.finishFrame()
 return {count,streaks}
}
const storm=drops(northField,winter,.86),rain=drops(northField,month,.86)
assert(storm.count>150&&storm.streaks===0,JSON.stringify(storm))
assert(rain.count>150&&rain.streaks>50,JSON.stringify(rain))
assert(drops([0,0],winter,0).count>0)
assert.equal(drops([0,0],month,0).count,0)
console.log('Freezing precipitation, summer rain and seasonal flurries passed')

// A fixed camera looking at both hemispheres gets two different seasons.
// Use the real climate belts as the independent reference for the reduced
// flight/overview model. Include polar night, thaw, drought and the tree line.
const autumn=Date.UTC(2026,10,1,12),springDate=Date.UTC(2026,4,1,12)
const smooth=(a,b,x)=>{const u=Math.max(0,Math.min(1,(x-a)/(b-a)));return u*u*(3-2*u)}
const leaves=(lat,date,z=100,w=.9)=>weather.canopy(Math.sin(lat*Math.PI/180),z,w,weather.snowState(date))
assert(leaves(45,autumn)>.12)
assert(leaves(45,autumn)>leaves(45,springDate))
assert(leaves(-45,autumn)<leaves(-45,springDate))
assert.equal(leaves(45,autumn,2300),0)
assert.equal(leaves(45,autumn,100,.08),0)
near(leaves(0,autumn),leaves(0,springDate))
for(const date of [autumn,springDate,winter,month]){
 weather.publish(m,date)
 for(const lat of [-90,-55,-40,0,40,55,90]){
  const [t,hours]=new Float32Array(m.memory.buffer,m.climateSample(y(lat),100,.9),7)
  const stress=Math.min(1,.64*smooth(12.6,9.5,hours)+.55*smooth(14,2,t))
  near(leaves(lat,date),.88*stress*(.34+.75*.9)*.55,.008)
 }
}
const worker=source('world')
const sampleSeason=Function('snowGrid','RAD','mix','globalThis',
 worker.slice(worker.indexOf('const season='),worker.indexOf('function changedSurface'))+
 ';return sampleSeason')(
 new Uint8Array(512*384*2).map((_,i)=>i%2?204:0),Math.PI/180,(a,b,w)=>a+(b-a)*w,{worldClimate:weather})
for(const lon of [-180,180,0]){
 const {snow,turning:turn}=sampleSeason(weather.snowState(autumn),lon,45,100,0)
 near(turn,leaves(45,autumn,100,.8))
 near(snow,site(45,autumn,100,.8).snow)
 assert.deepEqual(sampleSeason(null,lon,45,100,0),{snow:0,turning:0})
}
console.log('Orbital canopy, software climate grid and hemisphere changes passed')

// Isolate shorter days from freezing by holding lagged heat fixed.
// Both chart paths must respond, without mutating the immutable map.
function chartSeason(decl){
 m.solarSeason(decl,.2)
 let map=0,studio=0,reference=0
 for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++){
  const a=northField[0]+i*250,b=northField[1]+j*250
  map+=m.mapRegional(a,b)&255
  studio+=m.studioPixel(a,b)&255
  reference+=m.mapOriginal(a,b)&255
 }
 return {map,studio,reference}
}
const longDay=chartSeason(.32),shortDay=chartSeason(-.32)
assert.equal(longDay.reference,shortDay.reference)
assert(shortDay.map>longDay.map && shortDay.studio>longDay.studio,JSON.stringify({shortDay,longDay}))
console.log('Shorter days warm map colors at fixed temperature',longDay,shortDay)
