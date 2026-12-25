import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {m} from './earth-fixture.mjs'
// Run the real incremental search against the fully surveyed engine. No
// camera, wildlife ticks or session edits should be needed to find a trail.
const survey=Function(read('public/field-guide.js','utf8').split('globalThis.fieldGuide=')[0]+'\nreturn fieldSurvey')()
function locate(kind,type,x=0,y=0,inside=false){
 const scan=survey(m,{type,kind},x,y,inside)
 let n=0
 while(!scan.done&&n++<5000)scan.batch()
 assert(scan.done,kind+' did not settle')
 assert(scan.point,kind+' missing')
 return scan.point
}
const rev=m.worldRevision(),count=m.trailCount()
const deer=locate('animal',0),fox=locate('animal',3),lion=locate('animal',16)
assert(deer.d<100&&fox.d<1000&&lion.d>1500)
assert.equal(m.worldRevision(),rev)
assert.equal(m.trailCount(),count)
const newDeer=locate('animal',0,410,-615)
assert(newDeer.d<1000)
// A Madison, WI meadow should have local American badgers. Disabled
// fantasy packs contribute neither signature sites nor local agents.
const toNorth=(lat)=>(lat-33.31)*Math.PI/180*6371000
const east=lon=>(lon+111.7462)*Math.PI/180*6371000*Math.cos(33.31*Math.PI/180)
const madison=locate('animal',137,east(-89.4012),toNorth(43.0731))
assert(madison.d<1000)
for(const t of [138,139])assert(!m.wildRange(t,0,0))
m.mythicalEnabled(1)
for(const t of [138,139]){
 assert(m.wildRange(t,0,0))
 assert(locate('animal',t).d<6500)
}
m.mythicalEnabled(0)
assert(!m.wildRange(139,0,0))
assert.deepEqual(locate('animal',137,east(-89.4012),toNorth(43.0731)),madison)
const pine=locate('plant',0)
m.fell(Math.floor(pine.x),Math.floor(pine.y))
const next=locate('plant',0)
assert.notDeepEqual(pine,next)
m.clearGrove()
const entrance=locate('cave',0,-131072,-4)
const exit=locate('cave',0,-131072,4228)
assert.equal(entrance.d,4)
assert.equal(exit.d,4)
assert.equal(exit.v,entrance.v)
for(let type=0;type<3;type++){
 for(const station of [[0,0,false],[-131072,103,true]]){
  const pt=locate('mineral',type,...station)
  assert(Math.abs(pt.d-Math.hypot(pt.x-station[0],pt.y-station[1]))<1e-5)
  // A single ore goes with its rock.
  if(pt.source===3){assert.equal(m.rockOre(pt.u,pt.v,0),type+1);m.harvestBrush(pt.u,pt.v,0)}
  else m.fieldEdit(pt.u,pt.v,55)
  assert.notDeepEqual(locate('mineral',type,...station),pt)
  m.clearField();m.clearBrush()
  assert.deepEqual(locate('mineral',type,...station),pt)
 }
}
console.log('Guide search passed. No herds spawned. Closest lion territory',Math.round(lion.d),'m.')
