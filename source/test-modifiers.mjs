// Exercise the production menu callbacks and replay without a player save.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {game,frame,wasm,stems,data,restore,draw} from './timber-fixture.mjs'
const {geo,hit,rafts}=Function(['bodies','kinds','makings','joinery','builder','rafts'].map(f=>read('public/'+f+'.js','utf8')).join('\n')+
 ';return {geo:createJoinery(),hit:timberRayHit,rafts:createRafts(()=>({}),()=>true,null,undefined,createJoinery())}')()
function aim(x=0,z=.5){
 game.at(x,-34);game.s.feet=0;game.s.tilt=Math.atan2(1.72-z,2);frame()
 return game.kit.target?.wood
}
function reset(save=new Map()){
 wasm.resetWorld();restore(save);game.trials.materials=true;aim()
}
function place(kind,r=18){
 assert(game.forge.campEdit(0,0,[4,kind,300,r,0x70432a,0,-32000,500,0,0,0],234))
 return aim()
}
const menu=()=>game.kit.modifiers()
function pick(label,m=menu()){
 const o=m?.options.find(x=>x.label===label)
 assert(o,[label,m?.title,m?.options.map(x=>x.label),game.notice])
 return o.run()
}
reset()
const log=place(0)
assert(!menu().options.some(x=>x.label==='+45°'))
pick('2 planks',pick('Plane'))
assert.equal(log.stage,4)
assert(aim(0,.57).pose[12]>0)
reset()
const plank=place(1),saw=pick('Saw')
assert(plank.pose[12])
pick('+45°',saw)
const p=aim().pose
assert.deepEqual(geo.miters(p),[3,0])
assert.equal(stems[13],p[13])
draw()
const ray=[0,0,-1],near=[p[0]+.01,p[1]+p[6]*.75,2]
assert(!hit(geo,p,near,ray))
assert.equal(geo.floor(p,...near),undefined)
assert(hit(geo,p,[p[0]+2*p[6],near[1],2],ray))
reset(new Map(data))
assert.deepEqual(geo.miters(aim(1).pose),[3,0])
pick('−30°',pick('Saw'))
assert.deepEqual(geo.miters(aim().pose),[3,-2])
pick('Cut here')
assert.deepEqual(geo.miters(aim(-.7).pose),[3,0])
assert.deepEqual(geo.miters(aim(.7).pose),[0,-2])
reset()
place(0)
const stale=pick('Adze')
assert(!stale.options.some(x=>x.label==='Dugout'))
aim(9)
pick('Notch',stale)
assert.match(game.notice,/changed/)
aim()
pick('Notch')
const notch=aim(0,.44).group
assert.equal(notch.size,3)
assert.equal(new Set([...notch].map(t=>t.pose[12])).size,2)
reset()
place(0,62)
pick('Dugout',pick('Adze'))
reset(new Map(data))
const canoe=[...aim(0,.35).group]
assert.equal(canoe.length,5)
assert.equal(canoe[0].group.joints.length,4)
assert(Math.abs(canoe.reduce((n,t)=>n+t.stockCm,0)-300)<1e-6)
rafts.launch(canoe,'boat')
assert(canoe.every(t=>t.rig===canoe[0].rig&&t.rig.ride))
console.log('Planks, both miters, crosscuts, stale focus, notch and buoyant dugout replayed')

// Replay the whole-tree journal including both words of the forest ID.
// A stripped redwood yields a usable dugout blank after one crosscut.
reset()
assert(game.forge.campEdit(30,-3200,(710021*2048+2046)*1024,61))
for(let stage=1;stage<=3;stage++)assert(game.forge.campEdit(0,-32,stage,62))
const redwood=aim(3.6,.62)
assert.equal(redwood.r,.62)
assert.equal(redwood.cm,2016)
pick('Cut here',pick('Saw'))
const blank=aim(1,.62)
assert(blank.cm>=240&&blank.cm<=600)
pick('Dugout',pick('Adze'))
assert.equal(aim(1,.35).group.size,5)
console.log('Whole redwood to dugout passed')
