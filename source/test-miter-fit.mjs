// Use real hand poses, snap candidates, world edits and journal replay.
import assert from 'node:assert/strict'
import {game,frame,draw,wasm,data,restore,stems} from './timber-fixture.mjs'
const g=game.joinery
const dock=()=>game.$('hud').children.find(el=>el.id==='joinTools')
const ghost=()=>Array.from(stems.slice(0,16))
const near=(a,b)=>assert(Math.hypot(...g.sub(a,b))<.0011,JSON.stringify({a,b}))
function aim(x,y){
 game.at(x,y-2)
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
