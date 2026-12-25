// The event cards: what each says, which numbers are measured and which are
// estimates, and where every event stands and goes on a map.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {m} from './earth-fixture.mjs'

const text=name=>readFileSync('public/'+name+'.js','utf8')
let now=1000,world=0
// Each look at the clock takes a moment, so timed work always costs something.
const page={performance:{now:()=>now+=.002},s:{h:1.7,time:0,body:0,climate:0},room:'',alpine:{hydro:()=>m,local:()=>[0,0],stormPlace:()=>null},
 stormKind:()=>0,stormTiming:()=>null,forge:{history:()=>edits},describeEdit:e=>({pos:e.op.slice(1,3),r:e.op[3],label:'Cut'})}
let edits=[],clouds=[],fires=[]
const root={atmosphere:{time:()=>world,state:()=>({clouds}),runoffSites:[]},wildfire:{active:true,report:()=>fires},
 eventWatch:{clock:v=>Math.floor(v/60)+':'+String(Math.round(v)%60).padStart(2,'0'),listed:()=>[],held:()=>false}}
const atlas=Function('globalThis','eventWatch','atmosphere','wildfire',...Object.keys(page),text('event-atlas')+';return globalThis.eventAtlas')(
 root,root.eventWatch,root.atmosphere,root.wildfire,...Object.values(page))
const card=e=>Object.fromEntries(atlas.lines(e,[0,0]).map(([k,v])=>[k||'What',v]))
const turn=(dt,frames=1)=>{for(let i=0;i<frames;i++){now+=dt*1000;world+=dt;atlas.tick(now)}}

// Smoke knows its own end. Its time left is still called an estimate.
clouds=[{id:7,kind:'smoke',source:'meteor',start:-60,life:1200,x:300,y:400,z:900,r:250,vx:3,vy:0},{id:8,kind:'ocean',start:0,life:9999,x:0,y:0,z:0,r:1,vx:0,vy:0}]
turn(.6)
assert.deepEqual(atlas.events.map(e=>e.name),['Smoke'],'the everyday sky is not an event')
let c=card(atlas.events[0])
assert.match(c.Where,/^500 m northeast of you\. Going east, about 3 m\/s$/)
assert.match(c['Time left'],/^About 19:00 · estimate$/)
assert.match(c.Started,/^1:01 ago/);assert.equal(c.Why,'A meteor impact raised it')
assert.equal(c.Cost,'Being measured','no cost is claimed before it was measured')
assert.equal(atlas.impact(atlas.events[0]),null)
// Cost is measured per frame, and the score follows from it.
for(let i=0;i<30;i++){atlas.charge('clouds',()=>{now+=5});turn(.1)}
const hit=atlas.impact(atlas.events[0])
assert(Math.abs(hit.ms-5)<.6&&hit.score===Math.round(100*hit.ms/(1000/60))&&hit.level==='medium',JSON.stringify(hit))
assert.match(card(atlas.events[0]).Cost,/^\d\.\d of 16\.7 ms a frame · measured$/)
assert.throws(()=>atlas.charge('clouds',()=>{throw Error('kept')}),/kept/)
console.log('Smoke card, estimates and measured cost passed')

// A fire ends when nothing is left to burn, so only the least is known.
fires=[{id:1,name:'Fire',burning:3,rained:false,x:20,y:0,r:12,age:5,left:9,wind:[0,4],cast:0}]
turn(.6)
c=card(atlas.events.find(e=>e.kind==='fire'))
assert.match(c['Time left'],/^At least 0:09 · estimate$/);assert.match(c.Where,/The wind drives it north/)
assert.equal(atlas.near([20,60],60).kind,'fire','beside a fire the tool shows the fire')
assert.equal(atlas.near([5000,5000],60),null)
assert.equal(c.Fading,'100% left');assert.equal(atlas.gauge('wildfire').fade,1)
// A fire is as strong as its flames, set against the most it ever had.
fires[0].burning=1;root.wildfire.pulse={every:2.5,behind:1};turn(.6)
c=card(atlas.events.find(e=>e.kind==='fire'))
assert.equal(c.Fading,'33% left');assert.equal(c.Refreshed,'Every 2.5 seconds')
root.wildfire.pulse={every:.25,behind:0};assert.equal(atlas.pulse(atlas.events.find(e=>e.kind==='fire')),'4 times a second')
root.wildfire.pulse={every:2,behind:9};assert.match(atlas.gauge('wildfire').pulse,/catching up 9 s$/)
// Smoke has a schedule, so the share of its time that is left.
c=card(atlas.events.find(e=>e.kind==='cloud smoke'));assert.match(c.Fading,/^9\d% left$/);assert.equal(c.Refreshed,'Worked out from the clock')
fires=[];clouds=[];turn(.6);assert.deepEqual(atlas.events,[])

// Water: a real pour, and a change to the ground that set it off.
m.liveFlow(1)
for(let i=0;i<14;i++)turn(.6)
edits=[{op:[5,36,138,4,23],mine:true}];turn(.6)
assert(m.pourWater(36,138,400))
const flow=n=>{for(let i=0;i<n;i++){m.floodPace?.(3e4);m.flowStep(1/30);if(i%15===14)turn(.5)}}
flow(60)
let e=atlas.events.find(e=>e.kind==='water 1')
assert(e,'the pour is listed')
c=card(e)
assert.match(c.What,/m³ is on the move/);assert.match(c.Why,/^You changed the ground .*\(cut\)$/)
assert.match(c['Time left'],/^(Not known yet\. It ends when the water|About .* rough estimate)/,'no certain end is claimed for loose water')
assert(atlas.impact(e)&&atlas.impact(e).ms>=0)
const spent=new Float64Array(m.memory.buffer,m.waterSpent(),6)
assert(spent[4]>0,'the engine timed the flood itself')
assert(spent.every(v=>Number.isFinite(v)&&v>=0))
const key=e.key;flow(120)
assert(atlas.events.some(e=>e.key===key),'moving water stays the same event')
// Every event has a mark on the map, and a direction gets an arrow.
const pins=[],strokes=[]
const pen={canvas:{width:800,height:600},save(){},restore(){},beginPath(){},moveTo(x,y){strokes.push([x,y])},lineTo(){},stroke(){},fill(){},fillText(){},setLineDash(){},arc(x,y,r){pins.push([x,y,r])}}
clouds=[{id:9,kind:'ash',start:world,life:900,x:200,y:-100,z:900,r:40,vx:0,vy:-5}];turn(.6)
atlas.marks(pen,(x,y)=>[400+x,300-y],1)
assert(pins.some(([x,y])=>Math.hypot(x-600,y-400)<2)&&strokes.length>0)
console.log('Fire, water, causes, tool range and map marks passed')

// A dam and a river report real schedules from the engine.
m.clearFlood();m.resetWorld();m.seedVillage();m.riverView(3600,-3690,2100)
for(let i=-24;i<=24;i+=2)for(let j=0;j<3;j++)m.edit(-3600+i,0,0,20)
flow(150)
const river=atlas.events.find(e=>e.kind==='water 10')
assert(river&&river.left>10&&river.left<200&&river.to,'a dammed river knows when it has run dry')
assert.match(card(river).Where,/Going south/)
const [first]=[river.left];flow(300)
const later=atlas.events.find(e=>e.kind==='water 10')
assert(later&&later.left<first-5,'its clock runs down')
console.log('River schedule passed')

// The event viewer reads the weather overhead from the same place.
{
 const sky=(state,id,more={})=>{
  const page={s:{h:1.7,body:0,...state},alpine:{belowRock:()=>false,hydro:()=>null,local:()=>[0,0]},kind:()=>4,skyRules:{},stormName:Function(text('flight').match(/const forecasts=.*/)[0]+';'+text('flight').match(/function stormName.*/)[0]+';return stormName')(),stormKind:()=>id,stormLevel:()=>4,stormTiming:()=>'timing',...more}
  const root={eventWatch:{span:t=>'told '+t}}
  return Function('globalThis','eventWatch',...Object.keys(page),text('event-atlas')+';return globalThis.eventAtlas')(root,root.eventWatch,...Object.values(page)).sky()
 }
 assert.deepEqual(sky({},4),{name:'Thunderstorm · Level 4',note:'told timing'})
 assert.equal(sky({},9).name,'Hurricane · Level 4','a storm nobody can choose has its name too')
 assert.equal(sky({},0).name,'Fair');assert.equal(sky({},1,{skyRules:{calm:true}}).note,'Weather is off')
 assert.equal(sky({trip:{}},4).name,'In space');assert.equal(sky({body:3},4).name,'In space')
 assert.equal(sky({h:9000},4).name,'Above the weather')
 assert.equal(sky({},4,{alpine:{belowRock:()=>true}}).name,'Underground')
 console.log('Weather for the event viewer passed')
}
