// Run the production vehicle, sculpt brush and garden over the real survey.
// The fixture supplies a straight local chart and captures the save journal.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {m} from './earth-fixture.mjs'
const source=name=>readFileSync('public/'+name+'.js','utf8')
const {gardenModel,checkGarden}=Function(source('garden').split('globalThis.garden=')[0]+';return {gardenModel,checkGarden}')()
const brush=source('forge')
const tractor=Function('m',source('buggy')+brush.slice(brush.indexOf('function till('),brush.indexOf('// Explicit site preparation'))+`
 const s={body:0,walk:true,x:700,y:0,yaw:0,tilt:0,ship:{},jump:0},
 fieldcraft={},alpine={local:q=>[q.x,q.y],height:q=>m.elevation(q.x,q.y),hydro:()=>m,deflect:(q,x,y)=>[x,y]},
 chartMove=(q,x,y)=>{q.x+=x;q.y+=y},smooth=(a,b,x)=>Math.min(1,Math.max(0,(x-a)/(b-a))),
 surfaceDelta=()=>[0,0,999],notify=()=>{},rendered=[],uuid=()=>String(rendered.length),submit=()=>{},forge={till}
 buggy.toggle('tractor')
 return {s,buggy,rendered,run:(n,forward)=>{for(let i=0;i<n;i++)buggy.drive(s,1/120,{forward})}}
`)
m.worldStreams(1);m.liveFlow(1)
const {s,buggy,rendered,run}=tractor(m)
run(100,0);buggy.plow();run(100,0)
assert.equal(rendered.length,0,'stationary')
run(480,1)
const edits=rendered.length,grade=s.rover.grade/100
assert(edits>10)
buggy.plow();run(150,1)
assert.equal(rendered.length,edits,'raised')
function field(){
 for(let j=0;j<15;j++){
  for(let i=697;i<=703;i++){
   assert(m.tilled(i,j),'missing row '+[i,j])
   assert(Math.abs(m.terrainLevel(i,j)-grade)<.007,'grade drift')
  }
  assert(!m.tilled(704,j),'overflow outside blade')
 }
}
field()
const repeat=tractor(m)
repeat.buggy.plow();repeat.run(480,1);field()
for(const [,x,y,z,kind] of rendered)assert.equal(m.edit(x,y,z,kind),0,'repeated pass recut soil')
const farm=gardenModel(m)
assert(farm.plant(700,7,0),'tilled ground must accept seeds')
const wet=farm.plant(-3581,0,0)
assert(wet&&wet.wet>.7)
assert(m.rootWetness(-3577,0,m.terrainLevel(-3577,0))<.1)
farm.advance(10)
const saved=JSON.parse(JSON.stringify(farm.snapshot()))
checkGarden(saved)
assert.throws(()=>checkGarden({...saved,days:NaN}))
m.resetWorld();m.seedVillage();m.liveFlow(1)
assert(!m.tilled(700,7))
for(const [,x,y,z,kind] of rendered)assert(m.edit(x,y,z,kind))
field()
const restored=gardenModel(m,saved)
for(let i=0;i<20;i++)restored.advance(1)
farm.advance(20)
assert.deepEqual(restored.snapshot(),farm.snapshot())
assert.equal(farm.stage(wet),5)
assert.equal(farm.plots[0].issue,5,'dry seedlings fail')
assert(farm.harvest(wet)>0)
assert.equal(farm.harvest(wet),0)
restored.advance(15)
assert.equal(restored.harvest(restored.plots[1]),0,'missed harvest')
assert(m.pourWater(700,7,100))
for(let i=0;i<10;i++)m.flowStep(.1)
assert(m.tilled(700,7))
assert(m.rootWetness(700,7,grade)>.2,'irrigation reaches worked soil')
// The old 35 cm label referred to depth. Narrow laser widths must
// change the real edit footprint and its preview without moving the rim.
for(const width of [1,2]){
 const x=700,y=50+width*8,tag=-100000-width
 const z=m.terrainLevel(x,y),rim=m.terrainLevel(x+width,y)
 assert.equal(m.digSurface(x,y,tag,23),width*2+1)
 assert(m.edit(x,y,tag,23))
 assert(m.terrainLevel(x,y)<z-1)
 assert.equal(m.terrainLevel(x+width,y),rim)
 assert(m.edit(x,y,tag,20))
 assert(Math.abs(m.terrainLevel(x,y)-z)<.001)
}
console.log('Tractor, repeat grade, replay, watering and growth passed', {grade,edits})
