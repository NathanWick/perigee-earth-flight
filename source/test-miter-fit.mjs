// Use real hand poses, snap candidates, world edits and journal replay.
import assert from 'node:assert/strict'
import {readFileSync as read} from "node:fs"
import {game,frame,draw,wasm,data,restore,stems} from './timber-fixture.mjs'
const g=game.joinery
const dock=()=>game.$('hud').children.find(el=>el.id==='joinTools')
const ghost=()=>Array.from(stems.slice(0,16))
const near=(a,b)=>assert(Math.hypot(...g.sub(a,b))<.0011,JSON.stringify({a,b}))
function aim(x,y){
 game.s.yaw=0;game.at(x,y-2)
 game.s.feet=0;game.s.tilt=Math.atan2(1.72-.13,2)
 frame()
 return game.kit.target?.wood
}
function reset(saved=new Map()){
 wasm.resetWorld();restore(saved);game.setTool({axe:true});game.trials.materials=true
 aim(0,-34.64)
}
function board(x,y,yaw=0,steps=[3,3]){
 assert(game.forge.campEdit(0,0,[4,1,300,18,0x70432a,Math.round(x*1000),Math.round(y*1000),65,yaw,0,0],234))
 for(const [end,k] of steps.entries()){
  if(!k)continue
  const t=aim(x,y)
  assert(t)
  assert(game.forge.campEdit(...t.ids,[29,end,k,t.cm],234))
 }
 const t=aim(x,y)
 assert.deepEqual(g.miters(t.pose),steps)
 return t
}
function edge(q,end,y){
 const [axis,side]=g.bounds(q).axes
 const run=g.trim(q,g.miters(q)[end],y)
 return g.add(g.at(q,end),g.add(g.scale(axis,end?-run:run),g.scale(side,y)))
}
function corner(p,q){
 for(const side of [-.18,0,.18])near(edge(p,1,side),edge(q,0,side))
 assert(Math.abs(g.dot(g.unit(g.span(p)),g.unit(g.span(q))))<.0001)
 assert(g.touching(p,q,.001))
 assert(!g.touching(p,q,-.002))
}
reset()
const centers=[[0,-34.64],[1.32,-33.32],[0,-32],[-1.32,-33.32]]
const sides=[board(...centers[0])]
for(const [x,y] of [[1.26,-34.64],[1.32,-32.06],[-1.26,-32]]){
 const t=board(5,-34.64)
 assert(game.kit.padMove())
 aim(x,y)
 assert.match(dock().innerHTML,/Miter · 90°/)
 if(sides.length===3)assert.match(dock().innerHTML,/Join both/)
 const preview=ghost()
 corner(sides.at(-1).pose,preview)
 draw()
 assert(game.kit.beamKey('joinPlace'))
 assert(sides[0].group?.has(t),game.notice)
 near(t.pose.slice(0,6),preview.slice(0,6))
 sides.push(t)
}
corner(sides[3].pose,sides[0].pose)
reset(new Map(data))
const group=aim(...centers[0]).group
assert.equal(group.joints.length,4)
const saved=centers.map(([x,y])=>[...group].find(t=>Math.hypot(...g.sub(g.mid(t.pose),[x,y,.065]))<.001))
for(let i=0;i<4;i++){
 assert.equal(saved[i].group.size,4)
 corner(saved[i].pose,saved[(i+1)%4].pose)
}
console.log('Four Auto miter joins close a square through replay')
// The selected wall can be any member, including the far side. First
// bind two courses, then copy all eight pieces from a stationary stance.
aim(...centers[2])
assert(game.kit.canStack)
assert(game.kit.beamKey('KeyC'))
frame()
assert(game.kit.stacking)
assert(game.kit.key('KeyX'))
frame()
const upper=game.kit.target.wood,lower=saved[2]
assert.notEqual(upper.group,group)
assert.equal(upper.group.size,4)
const center=t=>g.mid(t.pose).map(n=>Math.round(n*1000))
assert(game.forge.campEdit(...lower.ids,[0,...upper.ids,...center(lower),...center(upper)],234))
assert.equal(lower.group.size,8)
reset(new Map(data))
aim(...centers[2])
const twoCourses=new Map(data)
const original=game.kit.target.wood
assert.equal(original.group.size,8)
const first=[...original.group].map(t=>t.pose)
const station=game.local()
for(let n=1;n<=36;n++){
 game.pad.using=n%2===0
 assert(game.kit.beamKey(game.pad.using?'ArrowUp':'KeyC'),n+' '+game.notice)
 frame()
 assert(game.kit.stacking,n+' '+game.notice)
 for(let j=0;j<8;j++){
  const pose=Array.from(stems.slice(16*j,16*j+16))
  const p=first[j]
  near(pose.slice(0,6),p.slice(0,6).map((x,k)=>k%3===2?x+.26*n:x))
  assert.deepEqual(g.miters(pose),g.miters(p))
 }
 if(game.pad.using)game.kit.padBuild('join')
 else assert(game.kit.key('KeyX'))
 assert(!game.kit.placing,n+' '+game.notice)
 frame()
 assert.equal(original.group.size,8)
 assert.deepEqual(game.local(),station)
}
const tilt=game.s.tilt
reset(new Map(data))
aim(...centers[2])
game.s.feet=9;game.s.testFloor=9;game.s.tilt=Math.atan2(10.72-9.62,2)
frame()
const top=game.kit.target.wood
assert.equal(top.group.size,8)
assert(Math.abs(Math.max(...[...top.group].map(t=>t.pose[2]))-9.555)<.001)
assert(tilt<0)
console.log('Two-course miter frame stacked 36 times by C/X and pad without walking, then reloaded')

// Restart from a low course after a reload. Stop if an unrelated
// crosspiece intrudes on the far side of the next layer.
game.s.testFloor=0
aim(...centers[2])
assert(game.kit.beamKey('KeyC'))
frame()
assert(Math.abs(ghost()[2]-9.685)<.001)
assert(game.kit.beamKey('Backspace'))
reset(twoCourses)
assert(game.forge.campEdit(0,0,[4,1,150,18,0x70432a,0,-34640,325,90,0,0],234))
aim(...centers[2])
assert(game.kit.beamKey('KeyC'))
frame()
const beforeBlocked=data.get('pg10:solo')
assert(game.kit.key('KeyX'))
assert(game.kit.placing)
assert.match(game.notice,/Layer blocked/)
assert.equal(data.get('pg10:solo'),beforeBlocked)
assert(game.kit.beamKey('Backspace'))
reset(twoCourses)
aim(...centers[2])
assert(game.kit.beamKey('only'))
assert(game.kit.beamKey('KeyC'))
frame()
assert(game.kit.stacking)
assert(Math.abs(ghost()[2]-.325)<.001)
assert(game.kit.key('KeyX'))
frame()
assert(!game.kit.target.wood.group)
console.log('Low-course selection, far-wall obstruction and single-board stacking passed')

// A flying builder near one end should never be swung to the distant
// midpoint. Queue two copies, then steer the next one away to free it.
reset()
assert(game.forge.campEdit(0,0,[4,1,1437,18,0x70432a,0,-32000,65,0,0,0],234))
game.at(6,-36)
Object.assign(game.s,{wings:true,jump:6,tilt:Math.atan2(7.59,4)})
frame()
assert(game.kit.target?.wood)
assert(game.kit.beamKey('KeyC'))
assert(game.kit.beamKey('KeyC'))
for(let n=1;n<=2;n++){
 frame()
 assert(game.kit.stacking)
 near(g.mid(ghost()),[0,-32,.065+n*.13])
 assert(game.kit.key('KeyX'))
 assert(Math.abs(game.s.yaw)<.01)
 assert.equal(game.s.jump,6)
}
frame()
assert(!game.kit.placing)
assert(game.kit.beamKey('KeyC'))
game.s.yaw+=.35
frame()
assert(!game.kit.stacking)
console.log('Long board, queued copies and free aim from flight passed')

// Hold Triangle picks up in place. Slide a cut end into the catch
// radius and toggle view without shifting the locked pose.
reset()
const rail=board(0,-34.64)
const incoming=board(2.14,-33.32,-90)
game.pad.using=true
assert(game.kit.padMove(true))
frame()
assert.equal(game.kit.selectionView(),false)
near(ghost().slice(0,6),incoming.pose.slice(0,6))
game.s.lon-=.66/(6371000*Math.cos(33.31*Math.PI/180))
frame()
assert.match(dock().innerHTML,/Miter · 90°/)
game.kit.padBuild('stand');frame()
assert.match(dock().innerHTML,/Miter · Straight/)
assert(Math.abs(g.span(ghost())[1])<.001)
game.kit.padBuild('stand');frame()
game.kit.padBuild('snap');frame()
assert.doesNotMatch(dock().innerHTML,/Miter · 90°/)
assert(Math.abs(ghost()[0]-1.48)<.002)
game.kit.padBuild('snap');frame()
const fit=ghost()
corner(rail.pose,fit)
for(const view of [true,false,true]){
 assert(game.kit.switchCamera())
 const camera=frame(.08)
 game.kit.buildView(camera,1.5)
 assert.equal(game.kit.selectionView(),view)
 assert.equal(camera.buildThird,view)
 if(!view){
  const delta=g.sub(g.miterCenter(fit,0),[...game.local(),camera.h])
  const [,up,front]=camera.basis
  assert(Math.abs(g.dot(delta,up))<.5*1.235*camera.buildLens*g.dot(delta,front))
 }
 near(ghost().slice(0,6),fit.slice(0,6))
 draw()
}
assert(game.kit.beamKey('joinPlace'))
assert(rail.group.has(incoming))
corner(rail.pose,incoming.pose)
assert.equal(game.kit.selectionView(),undefined)
console.log('Nudge keeps the miter fitted across first and third person')

// Either end can have either handedness. A rolled frame on a slope
// must close in its own plane, including the two offcuts of one saw cut.
function tilted(end,k,yaw){
 const cuts=[0,0]
 cuts[end]=k
 const code=10+(cuts[0]+3)*7+cuts[1]+3
 const p=[-1.5,0,0,1.5,0,0,.18,0,4,0,1,0,.065,code]
 return g.transform([p],[0,0,0],[4,8,2],g.rotation(yaw,13,27))[0]
}
for(const end of [0,1])for(const i of [0,1])for(const k of [-3,3])for(const j of [-3,3]){
 const p=tilted(end,k,33),q=tilted(i,j,-80)
 for(const flip of [false,true]){
  const fit=g.miterFit(p,end,q,i,flip)
  const [placed]=g.transform([q],g.mid(q),fit.center,g.rotation(fit.yaw,fit.tilt,fit.roll))
  const alignment=Math.abs(g.dot(g.unit(g.span(p)),g.unit(g.span(placed))))
  assert(Math.abs(alignment-Number(flip))<.0001)
  near(g.miterCenter(p,end),g.miterCenter(placed,i))
  near(g.miterNormal(p,end),g.scale(g.miterNormal(placed,i),-1))
  for(const y of [-.18,.18])near(edge(p,end,y),edge(placed,i,(flip?1:-1)*Math.sign(k*j)*-y))
  assert(g.touching(p,placed,.001)&&!g.touching(p,placed,-.002))
  const gap=g.scale(g.miterNormal(p,end),.03)
  const [apart]=g.transform([placed],[0,0,0],gap,v=>v)
  assert(!g.touching(p,apart,.01))
 }
}
console.log('Both ends, cut signs, tilted and rolled corners, straight splices and gaps passed')

// An S bend with a reversal on the third board. Approach the open
// end with the reticle near the middle of the board being carried.
function moveBoard(x,y,yaw=0){
 const [a,b]=game.local()
 game.s.lon+=(x-a-2*Math.sin(yaw))/(6371000*Math.cos(33.31*Math.PI/180))
 game.s.lat+=(y-b-2*Math.cos(yaw))/6371000
 game.s.yaw=yaw
 frame()
}
for(const nudge of [false,true]){
 reset()
 game.pad.using=true
 const row=[board(-1.32,-34.64)]
 for(const [x,y,yaw,steps] of [[0,-33.32,-90],[-1.32,-32,180,[3,-3]],[-2.64,-30.68,-90]]){
  const held=board(5,-34.64,nudge?yaw:0,steps)
  assert(game.kit.padMove(nudge))
  frame()
  const grip=game.kit.placementItem
  const approach=nudge?0:yaw*Math.PI/180
  moveBoard(x-(yaw===180?.08:0),y+(yaw===-90?.08:0),approach)
  const p=row.at(-1).pose,q=ghost()
  assert.match(dock().innerHTML,/Miter · 90°/)
  assert.equal(game.kit.placementItem,grip)
  near(g.mid(q),[x,y,.065])
  near(g.miterCenter(p,1),g.miterCenter(q,0))
  assert(!g.touching(p,q,-.002))
  assert(game.kit.beamKey('joinPlace'))
  assert(held.group.has(row[0]))
  near(held.pose.slice(0,6),q.slice(0,6))
  row.push(held)
 }
 draw()
 reset(new Map(data))
 const built=aim(-1.32,-34.64).group
 assert.equal(built.size,4)
 assert.equal(built.joints.length,3)
 console.log('Alternating turns in '+(nudge?'nudge':'regular')+' placement survived save and replay')
}

// Slide the same held board through a splice, a side joint and a
// corner. The preview is reversible and creates no intermediate edits.
for(const nudge of [false,true]){
 reset()
 game.pad.using=true
 const base=board(0,-34.64),held=board(5,-34.64)
 assert(game.kit.padMove(nudge));frame()
 const pickup=game.kit.placementItem,history=data.get('pg10:solo')
 moveBoard(2.72,-34.64)
 assert.match(dock().innerHTML,/Miter · Straight/)
 near(g.mid(ghost()),[2.64,-34.64,.065])
 moveBoard(.42,-34.22)
 assert.match(dock().innerHTML,/Side face/)
 near(g.mid(ghost()),[.42,-34.28,.065])
 moveBoard(.68,-34.22)
 near(g.mid(ghost()),[.68,-34.28,.065])
 moveBoard(3,-33.32)
 game.kit.padBuild('turn');frame()
 moveBoard(1.32,-33.24)
 assert.match(dock().innerHTML,/Miter · 90°/)
 near(g.mid(ghost()),[1.32,-33.32,.065])
 assert.equal(game.kit.placementItem,pickup)
 assert.equal(data.get('pg10:solo'),history)
 assert(game.kit.beamKey('joinPlace'))
 assert(base.group.has(held))
 assert(!g.touching(base.pose,held.pose,-.002))
}
console.log('Straight, sliding side and corner in one continuous grip passed')

// Fresh stock and copies also have to snap on the first placement.
const tap=key=>{dock().onclick({target:{closest:()=>({dataset:{key}})}});frame()}
for(const copy of [false,true]){
 reset()
 game.pad.using=true
 const base=board(0,-34.64)
 if(copy)assert(game.kit.beamKey('KeyC'))
 else{tap('build');tap('form-Plank')}
 assert(game.kit.placing)
 const before=data.get('pg10:solo')
 game.s.tilt=Math.atan2(1.68,2)
 moveBoard(copy?2.72:2.85,-34.64)
 assert.match(dock().innerHTML,copy?/Miter · Straight/:/Bevel · 45°/)
 const q=ghost()
 near(g.miterCenter(base.pose,1),g.miterCenter(q,0))
 near(g.miterNormal(base.pose,1),g.scale(g.miterNormal(q,0),-1))
 assert.equal(data.get('pg10:solo'),before)
 assert(game.kit.beamKey('joinPlace'))
 assert.equal(base.group?.size,2,game.notice)
 const placed=[...base.group].find(t=>t!==base)
 near(q.slice(0,6),placed.pose.slice(0,6))
}
console.log('New plank to bevel and copy to splice joined directly without dropping')

// Present each of the six board faces to every support face. Use a
// rolled and sloped frame and an offset to exercise the contact search.
const {faces,fits,outline}=Function(read('public/builder.js','utf8')+
 ';return {faces:timberBoardFaces,fits:timberBoardFits,outline:timberBoardOutline}')()
const fixed=tilted(1,3,36),stock=tilted(0,-3,19)
for(const a of faces(g,fixed)){
 for(const point of outline(g,fixed,a.id))
  assert(Math.abs(g.dot(g.sub(point,a.c),a.n))<.00001)
 for(const b of faces(g,stock)){
  const n=g.scale(a.n,-1)
  const from=[b.u,g.cross(b.n,b.u),b.n],to=[a.u,g.cross(n,a.u),n]
  const rotate=v=>to.reduce((x,w,i)=>g.add(x,g.scale(w,g.dot(from[i],v))),[0,0,0])
  const [raw]=g.transform([stock],b.c,g.add(a.c,g.scale(a.n,.04)),rotate)
  const fit=fits(g,fixed,raw,stock,faces(g,raw)).find(f=>f.end===a.id&&f.heldEnd===b.id)
  assert(fit,[a.id,b.id])
  const [joined]=g.transform([stock],g.mid(stock),fit.center,g.rotation(fit.yaw,fit.tilt,fit.roll))
  near(faces(g,joined)[b.id].n,n)
  assert(g.touching(fixed,joined,.001)&&!g.touching(fixed,joined,-.002))
 }
}
console.log('All 36 board face pairings and rolled contact highlights passed')
