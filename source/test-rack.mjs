import assert from 'node:assert/strict'
import {game,wasm as m,frame,stems,data,restore} from './timber-fixture.mjs'
const inventory='perigee.pack.v1',read=()=>JSON.parse(data.get(inventory))
const saved=new Map([[inventory,JSON.stringify({logs:17,bins:[6,4,5,2],preferred:1,goods:{}})]])
m.resetWorld();restore(saved)
function aim(){
 game.at(0,-34);game.s.feet=0;game.s.tilt=.48;frame()
}
aim()
const pose=[4,7,300,24,0x70432a,0,-32000,0,0,0,0]
game.forge.campEdit(0,0,pose,234);aim()
const button=key=>{const ok=game.kit.beamKey(key);frame(.42);assert(ok,game.notice)}
for(let i=0;i<12;i++){
 button('KeyX')
 assert.equal(game.kit.logs,16-i,game.notice)
}
button('KeyX')
assert.equal(game.kit.logs,5)
assert.equal(Array.from({length:23},(_,i)=>stems[16*i+8]).filter(n=>n===4).length,23)
const snap=new Map(data)
m.resetWorld();restore(snap);aim()
for(let i=0;i<12;i++){
 button('Slash')
 assert.equal(game.kit.logs,6+i,game.notice)
}
button('Slash')
assert.equal(game.kit.logs,17)
assert.deepEqual(read().bins,[6,4,5,2])
console.log('Log rack holds twelve physical logs, saves, returns each wood type and guards empty and full')

m.resetWorld();restore(saved);aim()
game.$('makerack').onclick();frame()
assert.equal(game.kit.goods.beam.kind,7)
assert.equal(game.kit.logs,13)
game.kit.padBuild('place');frame()
assert(!game.kit.goods.beam,game.notice)
assert.deepEqual(JSON.parse(data.get('pg10:solo')).at(-1)[3].slice(0,3),[4,7,300])
console.log('Crafting reserves four logs and places one rack')
assert.equal(JSON.parse(data.get('pg10:solo')).at(-1)[3][3],36)

const yard=new Map([[inventory,JSON.stringify({logs:52,bins:[52,0,0,0],preferred:0,goods:{}})]])
m.resetWorld();restore(yard);aim()
game.forge.campEdit(0,0,[4,7,300,36,...pose.slice(4)],234);aim()
const members=()=>Array.from({length:70},(_,i)=>Array.from(stems.slice(16*i,16*i+9))).filter(p=>p[8]===4)
for(let i=0;i<48;i++){
 button('KeyX');assert.equal(game.kit.logs,51-i,game.notice)
}
button('KeyX');assert.equal(game.kit.logs,4)
const stack=members().filter(p=>Math.abs(p[6]-.18)<.001)
assert.equal(stack.length,48)
for(const p of stack)assert(Math.abs(Math.hypot(...p.slice(3,6).map((v,i)=>v-p[i]))-3)<.001)
for(const [i,p] of stack.entries())for(const q of stack.slice(i+1))assert(Math.hypot(p[1]-q[1],p[2]-q[2])>.359)
const full=new Map(data)
m.resetWorld();restore(full);aim()
assert.deepEqual(members().filter(p=>Math.abs(p[6]-.18)<.001),stack)
button('Slash');assert.equal(game.kit.logs,5)
console.log('Large rack holds 48 standard logs at full length and diameter, including reload')

// Place a raw timber away from the rack, lift it and aim into the bay.
m.resetWorld();restore(yard);aim()
game.forge.campEdit(0,0,[4,7,300,36,...pose.slice(4)],234)
game.forge.campEdit(0,0,[4,0,537,23,0x70432a,11000,-32000,230,0,0,0],234)
game.at(11,-34);game.s.tilt=.62;frame()
assert(game.kit.beamKey('KeyF',true),game.notice);assert(game.kit.placing)
aim()
game.kit.padBuild('place');frame(.45)
assert(!game.kit.placing,game.notice)
assert.equal(game.forge.history().at(-1).op[3][0],21,game.notice)
const checkSize=()=>{
 const log=members().find(p=>Math.abs(p[6]-.23)<.001)
 assert(log&&Math.abs(log[3]-log[0]-5.37)<.001)
}
checkSize()
const loaded=new Map(data)
m.resetWorld();restore(loaded);aim();checkSize()
button('Slash')
assert(game.kit.placing,game.notice)
assert.equal(game.kit.logs,52)
game.at(11,-34);game.s.tilt=.62;frame()
game.kit.padBuild('place');frame(.45)
assert(!game.kit.placing,game.notice)
checkSize()
console.log('Physical 5.37 m timber lifts back out unchanged, with no pack credit')

// Walk in from the end of the rack, looking away. No place button or aim.
m.resetWorld();restore(yard);aim()
game.forge.campEdit(0,0,[4,7,300,36,...pose.slice(4)],234)
for(let i=0;i<2;i++){
 const r=23-3*i,len=537-70*i
 game.forge.campEdit(0,0,[4,0,len,r,0x70432a,11000,-32000,r*10,0,0,0],234)
 game.at(11,-34);game.s.tilt=.62;frame()
 assert(game.kit.beamKey('KeyF',true));frame()
 assert(game.kit.placing)
 game.at(3,-32);assert(game.kit.placing,'near alone should not store')
 const before=game.forge.history().length
 game.at(2.45,-32)
 assert(!game.kit.placing,game.notice)
 assert.equal(game.forge.history().length,before+1)
 assert.equal(game.forge.history().at(-1).op[3][0],21)
 let mid
 for(let n=0;n<7;n++){
  const p=members().find(p=>Math.abs(p[6]-r/100)<.001)
  assert(p)
  assert(Math.abs(Math.hypot(p[3]-p[0],p[4]-p[1],p[5]-p[2])-len/100)<.002,'rigid in transit')
  if(!n)mid=(p[0]+p[3])/2
  if(n===6)assert(Math.abs(mid-(p[0]+p[3])/2)>1,'travelled to bay')
  frame(.1)
 }
 assert.equal(game.forge.history().length,before+1)
}
const walkIn=new Map(data)
m.resetWorld();restore(walkIn);aim();checkSize()
assert(members().some(p=>Math.abs(p[6]-.20)<.001))
button('Slash');assert(game.kit.placing)
game.at(0,-34.01);frame(.2)
assert(game.kit.placing,'a withdrawal must not immediately return to the rack')
console.log('Two walk-up deliveries, rigid animation, reload and withdrawal passed')
