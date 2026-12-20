// Exercise the journal, physical gate, care requirements and gate paths together.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const source=['joinery','habitat','lives'].map(file=>read('public/'+file+'.js','utf8')).join('\n')
const {pen,profiles,geo,shop,beams}=Function(source+`
 const geo=createJoinery(),beams=new Map(),timberId=ids=>ids.join(':')
 const shop=timberWorkshop(geo,{beams,fallen:new Map(),timberId,address:key=>[key,0],member(ids,pose,cm){
  const part={ids,key:timberId(ids),pose,cm,stage:3,placed:true}
  beams.set(part.key,part)
  return part
 }})
 return {pen:animalPen,profiles:lifeProfiles,geo,shop,beams}
`)()
const names=geo.recipes.map(r=>r[0])
function build(key,x,y,id){
 shop.replay([0,0],[4,names.indexOf(key)+1,300,24,0x70432a,x*1000,y*1000,0,0,0,0],id)
 return beams.get(id+':0')
}
const first=build('paddock',0,0,1)
const survey=()=>pen.survey(first,shop,beams,geo)
assert.equal(survey().features.size,0)
const gate=first.item.list[21],act=shop.mechanism(gate)
assert.equal(act.label,'Open gate')
const rack=build('manger',-2,-1,2)
build('shade',-2,2,3)
build('trough',2,-1,4)
build('perches',2,2,5)
build('forage',4,-1,6) // straddles the fence
const yard=survey()
assert.equal(yard.features.size,4)
assert(!yard.features.has('forage'))
assert(pen.needs(profiles[3]).every(([k])=>yard.features.has(k)),'fox habitat is complete')
assert(!pen.needs(profiles[0]).every(([k])=>yard.features.has(k)),'deer still needs a forage patch')
for(const p of profiles)for(const [key,name] of pen.needs(p)){
 assert(pen.facilities.includes(key)&&name&&!name.includes('undefined'))
}
for(const [x,y] of [[0,-6],[-6,3],[0,6],[9,11],[17,-6],[-8,-.4]]){
 const r={id:321,x,y,scale:.75,a:0}
 function walk(n){
  for(let i=0;i<n;i++){
   const {x,y}=r
   const released=pen.walk(r,yard,profiles[3],i*.05,.05)
   assert(Math.hypot(x-r.x,y-r.y)<=.106,'no teleport')
   if(yard.inside(r)!==yard.inside({x,y}))assert(yard.gate.open&&Math.abs(r.x)<1.2&&r.y< -3.7,'use the gate')
   if(released)return true
  }
  return false
 }
 walk(350)
 assert(!yard.inside(r)&&!r.settled)
 shop.replay(act.actor.ids,[26,1],7)
 walk(350)
 assert(yard.inside(r)&&r.settled)
 shop.replay(act.actor.ids,[26,0],8)
 r.exiting=true
 assert(!walk(100)&&yard.inside(r))
 shop.replay(act.actor.ids,[26,1],9)
 assert(walk(110)&&!yard.inside(r))
 shop.replay(act.actor.ids,[26,0],10)
}
for(const {pose} of beams.values()){
 for(const n of [0,3]){
  const x=pose[n],y=pose[n+1]
  pose[n]=17345678-y;pose[n+1]=4321+x
 }
}
assert.equal(survey().features.size,4,'rotated habitat retains its facilities')
beams.delete(rack.item.list[1].key)
assert(!survey().features.has('manger'),'broken feeder cannot count')
beams.delete(gate.key)
assert.equal(survey(),undefined,'a missing gate cannot enclose a pet')
console.log('Real pen, 6 gate routes, rotation, broken parts and '+profiles.length+' species profiles passed')
