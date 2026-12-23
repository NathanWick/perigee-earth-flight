// Real zoo geometry and journal, isolated from the player's saved worlds.
import assert from 'node:assert/strict'
import {game,frame,wasm,stems,data,restore} from './timber-fixture.mjs'
const aim=()=>{
 game.at(220.5,-83)
 const {s}=game
 s.testFloor=s.feet=10
 s.tilt=Math.atan2(.32,1.75)
 s.yaw=0
 game.pad.using=true
 frame(.1)
}
const near=(a,b)=>assert(Math.abs(a-b)<.001,`${a} differs from ${b}`)
const {s,kit}=game
aim()
const step=kit.target.wood
assert(step.stock&&step.pose[12]>0)
const original=step.pose.slice(),id=step.ids[1]
const revision=wasm.worldRevision(),journal=data.get('pg10:solo')
function view(third=false){
 assert.equal(kit.selectionView(),third)
 const p=frame(.1),lens=p.fov
 kit.buildView(p,16/9)
 assert.equal(p.buildThird,third)
 if(third)assert(p.fov===lens&&p.buildBack>0)
 else{assert.equal(p.fov,lens);assert.equal(p.buildBack||0,0)}
}
s.third=false
assert(kit.padMove())
view(true)
assert(kit.switchCamera());view()
kit.padBuild('cancel');frame(.1)
assert.equal(kit.selectionView(),undefined)
assert.equal(s.third,false)
s.third=true
for(const action of ['cancel','place']){
 assert(kit.padMove(true))
 view()
 for(let i=0;i<6;i++)near(stems[i],original[i])
 assert(wasm.stockData(id))
 assert(kit.switchCamera());view(true);assert(kit.switchCamera());view()
 if(action==='cancel'){
  s.yaw+=.012
  view()
  near(stems[0],original[0]+.021)
  s.yaw+=.24
  view()
  assert(stems[0]-original[0]>.4)
  near(stems[2],original[2]);near(stems[5],original[5])
 }
 // Back in its own place it is left alone, with everything resting on it.
 s.yaw=0
 if(action==='cancel')view()
 kit.padBuild(action)
 frame(.1)
 assert.equal(kit.placing,false)
 assert.equal(kit.selectionView(),undefined)
 assert.equal(s.third,true)
 assert.equal(wasm.worldRevision(),revision)
 assert.equal(data.get('pg10:solo'),journal)
 assert.deepEqual(kit.target.wood.pose,original)
}
// Confirm a deliberate nudge is one move at the preview position. Loose
// timber can then settle on the rails, but must never jump to the next stair.
s.third=false
assert(kit.padMove())
view(true)
s.yaw+=.012
view(true)
kit.padBuild('place')
assert.equal(kit.selectionView(),undefined)
assert.equal(s.third,false)
const edits=JSON.parse(data.get('pg10:solo'))
assert.equal(edits.length,1)
assert.equal(edits[0][2],id)
assert.deepEqual(edits[0][3].slice(0,4),[3,220521,-81250,11400])
assert(!wasm.stockData(id))
for(let i=0;i<20;i++){
 frame(.1)
 if(kit.target?.wood?.ids[1]===id){
  const p=kit.target.wood.pose
  assert(Math.max(p[2],p[5])<original[2]+.05)
 }
}
const saved=new Map(data)
wasm.resetWorld()
restore(saved)
aim()
assert(!wasm.stockData(id))
assert.deepEqual(game.kit.target.wood.ids,step.ids)
assert.equal(data.get('pg10:solo'),saved.get('pg10:solo'))
console.log('Zoo step anchor, steady first person, third-person framing, cancel, release and journal replay passed')
