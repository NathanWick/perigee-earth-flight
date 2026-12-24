// Play the walking hand, held stroke and replay against a private world.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {game,frame,wasm,data,restore,draw,c} from './timber-fixture.mjs'
const {geo,fit}=Function(['makings','joinery','builder'].map(f=>read('public/'+f+'.js','utf8')).join('\n')+
 ';return {geo:createJoinery(),fit:timberCutFit}')()
const tool={axe:true,saw:true,select(i){this.saw=i===15}}
function aim(x=0,z=.065,y=-34){
 game.at(x,y);game.s.feet=0;game.s.tilt=Math.atan2(1.72-z,-32-y);frame()
 return game.kit.target?.wood
}
function reset(saved=new Map()){
 wasm.resetWorld();restore(saved);game.trials.materials=true;game.setTool(tool)
 tool.saw=true;aim()
}
function place(kind,r=18){
 assert(game.forge.campEdit(0,0,[4,kind,300,r,0x70432a,0,-32000,kind===1?65:10*r,0,0,0],234))
 return aim(0,kind===1?.065:r/100)
}
function hold(passes){
 const t=game.kit.target.wood
 assert(game.kit.holdAxe('pointer'))
 for(let i=0;i<passes;i++){
  frame(.24)
  assert.equal(t.stage,i===passes-1?4:3,game.notice)
  frame(.29)
 }
 game.kit.releaseAxe('pointer')
}
reset()
place(1)
for(let i=0;i<3;i++)assert(game.kit.adjust('BracketRight'))
aim()
const cut=game.kit.target.saw
assert.equal(cut.label,'Crosscut · +45°')
const [a,b]=cut.lines[0]
assert(Math.abs(b[0]-a[0]-(b[1]-a[1]))<1e-6)
draw()
hold(2)
const left=aim(-.8),right=aim(.8)
assert.deepEqual(geo.miters(left.pose),[0,-3])
assert.deepEqual(geo.miters(right.pose),[3,0])
assert(!left.group&&!right.group)
assert.equal(left.stockCm+right.stockCm,300)
reset(new Map(data))
assert.deepEqual(geo.miters(aim(-.8).pose),[0,-3])
assert.deepEqual(geo.miters(aim(.8).pose),[3,0])
reset()
place(1)
for(let i=0;i<2;i++)game.kit.adjust('BracketLeft')
aim(-1.48)
assert.equal(game.kit.target.saw.label,'Miter · -30°')
hold(2)
assert.deepEqual(geo.miters(aim().pose),[-2,0])
reset()
place(0)
game.kit.sawKey('next')
aim()
hold(2)
assert(aim(0,.21).pose[12])
reset()
place(0)
game.kit.sawKey('next');game.kit.sawKey('next')
game.kit.adjust('BracketRight')
aim()
hold(3)
const seat=aim(0,.11)
assert(seat.groove&&seat.group.size===3)
assert.equal(seat.cm,30)
reset(new Map(data))
assert(aim(0,.11).groove)
console.log('Walking saw, angled pair, end trim, rip, groove and save replay passed')

// A 30 cm groove accepts a 36 cm plank only on edge. A narrow
// board can be seated either way. Neither orientation overruns a cheek.
const piece=aim(0,.11)
const board=(w,h)=>[-1,0,0,1,0,0,w,0,4,0,1,0,h]
const position=(q,match)=>geo.transform([q],geo.mid(q),match.center,
 geo.rotation(match.yaw,match.tilt,match.roll))[0]
for(const [q,flip,label] of [[board(.18,.065),false,'Edge'],[board(.12,.04),false,'Flat'],[board(.12,.04),true,'Edge']]){
 const match=fit(geo,{t:piece,f:.5},q,flip)
 assert(match.mode.endsWith(label))
 const fitted=position(q,match)
 assert(geo.touching(piece.pose,fitted,.002))
 assert.equal([...piece.group].filter(t=>geo.touching(t.pose,fitted,.002)).length,1)
}
assert(!fit(geo,{t:piece,f:.5},board(.2,.16)))
const match=fit(geo,{t:left,f:1},right.pose,true)
assert.equal(match.mode,'Miter')
const joined=position(right.pose,match)
assert(geo.touching(left.pose,joined,.001))
function endPoint(p,i,y){
 const [axis,side]=geo.bounds(p).axes
 const run=geo.trim(p,geo.miters(p)[i],y)
 return geo.add(geo.at(p,i),geo.add(geo.scale(axis,i?-run:run),geo.scale(side,y)))
}
for(const y of [-.18,0,.18])
 assert(Math.hypot(...geo.sub(endPoint(left.pose,1,y),endPoint(joined,0,y)))<.00001)
const corner=position(right.pose,fit(geo,{t:left,f:1},right.pose))
assert(Math.abs(geo.dot(geo.unit(geo.span(corner)),geo.unit(geo.span(left.pose))))<.001)
for(const y of [-.18,0,.18])
 assert(Math.hypot(...geo.sub(endPoint(left.pose,1,y),endPoint(corner,0,-y)))<.00001)
reset()
tool.saw=false
const plank=place(1)
const kind=geo.recipes.findIndex(([key])=>key==='workTable')+1
assert(game.forge.campEdit(0,0,[4,kind,300,18,0x70432a,4000,-32000,0,0,0,0],234))
aim()
assert(game.kit.padMove())
aim(4,.88)
const controls=()=>game.tools
assert.match(controls().innerHTML,/Cutting table/)
game.kit.beamKey('KeyX')
assert(tool.saw,game.notice)
assert(!plank.group)
assert.equal(aim(4,.95),plank)
assert.match(controls().innerHTML,/Cutting table/)
assert(!game.kit.placing)
assert.equal(aim(4.65,.95),plank)
hold(2)
console.log('Groove clearance, complementary miter, walk around the cutting table and saw passed')

// A table switch or a tap on a different piece never finishes a cut.
reset()
const untouched=place(1)
assert(game.kit.holdAxe('pointer'))
frame(.25);game.kit.releaseAxe('pointer');frame(.32)
assert.equal(untouched.stage,3)
aim(6);frame(.6)
assert.equal(untouched.stage,3)
aim()
tool.saw=false
const plane=game.kit.modifiers().options.find(a=>a.label==='Plane')
plane.run()
game.pad.openModifier=()=>assert.fail('An axe swing must never open the modifier wheel')
assert(game.kit.holdAxe('pointer'))
frame(.25)
assert.equal(untouched.stage,4,game.notice)

// Aim the placement ray at the actual recess, accept the fit and bind.
reset()
place(0)
game.kit.sawKey('next');game.kit.sawKey('next');aim()
hold(3)
const groove=aim(0,.11)
assert(groove.groove)
tool.saw=false
assert(game.forge.campEdit(0,0,[4,1,180,18,0x70432a,4000,-32000,65,0,0,0],234))
const rail=aim(4)
assert(game.kit.padMove())
aim(0,groove.pose[2]+groove.pose[12])
assert.match(controls().innerHTML,/Groove · Edge/)
assert(game.kit.beamKey('joinPlace'))
assert(groove.group.has(rail))
assert(Math.abs(rail.pose[3]-rail.pose[0])<.001)
assert(Math.abs(geo.bounds(rail.pose).extent([1,0,0])-.065)<.001)
console.log('Partial stroke, direct axe after plane, groove preview and real join passed')

// The renderer receives the same tangent as the guide, including the
// reversed slope on a right-end trim. No axe swing during blade contact.
const blade=new Float32Array(wasm.memory.buffer,wasm.sawPose(),13)
for(const [angle,x,rip] of [[0,0],[3,0],[-3,0],[3,1.47],[0,0,true]]){
 reset()
 place(1)
 if(rip)game.kit.sawKey('next')
 for(let i=0;i<Math.abs(angle);i++)game.kit.adjust(angle>0?'BracketRight':'BracketLeft')
 const piece=aim(x)
 const [a,b]=game.kit.target.saw.lines[0]
 const tangent=geo.unit(geo.sub(b,a))
 assert(game.kit.holdAxe('pointer'))
 frame(.14)
 assert.equal(c[181],0)
 assert.equal(blade[9],1)
 assert(Math.abs(geo.dot(tangent,blade.slice(3,6)))>.99999)
 assert(Math.abs(geo.dot(blade.slice(6,9),tangent))<.00001)
 const phase=blade[10]
 draw()
 frame(.15)
 assert(blade[10]>phase)
 draw()
 frame(.23);frame(.16)
 assert.equal(blade[11],1)
 assert.equal(piece.stage,3)
 frame(.09)
 assert.equal(piece.stage,4)
 frame(.32)
 assert.equal(blade[9],0)
 game.kit.releaseAxe('pointer')
}
reset()
const intact=place(1)
assert(game.kit.holdAxe('key'))
frame(.1);game.kit.releaseAxe('key');frame(.23)
assert(!intact.kerf)
assert.equal(blade[9],0)
assert.equal(intact.stage,3)
console.log('Held blade tracks straight, angled, end and rip guides. Early release cancels before contact.')

// A joined wall supports ordinary straight crosscuts with either hand.
// Run both scopes through the real buttons, held stroke and journal.
reset()
const low=place(0)
assert(game.forge.campEdit(0,0,[4,0,300,18,0x70432a,0,-32000,540,0,0,0],234))
const high=aim(0,.54)
assert(game.forge.campEdit(...low.ids,[0,...high.ids,0,0,0,0,0,0],234))
const wall=new Map(data)
for(const single of [true,false]){
 reset(wall)
 const target=aim(0,.54),other=[...target.group].find(t=>t!==target)
 const tap=key=>{
  assert(controls().innerHTML.includes('data-key="'+key+'"'),controls().innerHTML)
  controls().onclick({target:{closest:()=>({dataset:{key}})}})
  frame()
 }
 tap('only')
 if(!single)tap('through')
 assert.equal(game.kit.target.single,single)
 assert.match(controls().innerHTML,single?/Copy one/:/Copy group/)
 assert.equal(game.kit.target.crossings||0,single?0:2)
 hold(2)
 assert.equal(other.stage,single?3:4)
 reset(new Map(data))
 assert(aim(-.65,.54))
 assert.equal(aim(-.65,.18).cm,single?300:150)
}
reset(wall);tool.saw=false;aim(0,.54)
const choices=game.kit.modifiers().options
const next=choices.find(o=>o.label==='One piece').run()
assert(next.options.some(o=>o.label==='Copy one'))
next.options.find(o=>o.label==='Copy one').run()
frame()
assert.match(controls().innerHTML,/Copy one/)
console.log('One-piece and group saw cuts, replay and copy selection passed')
