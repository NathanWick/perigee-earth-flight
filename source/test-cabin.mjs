import assert from 'node:assert/strict'
import {game,frame,stems,data,restore} from './timber-fixture.mjs'
const stem=i=>Array.from(stems.slice(i*16,i*16+16))
const dock=()=>game.tools
const text=()=>dock().innerHTML.replace(/<[^>]*>/g,' ')+' '+game.notice
function tap(key){
 assert(dock().innerHTML.includes('data-key="'+key+'"'),key+' missing '+text())
 dock().onclick({target:{closest:()=>({dataset:{key}})}})
 frame(.045)
}
function aim(x,y,z,h=0){
 game.s.wings=h>0;game.s.feet=undefined;game.s.jump=h
 game.at(x,y-2)
 game.s.yaw=0;game.s.tilt=Math.atan2(1.72+h-z,2);frame(.06)
}
function rest(){for(let j=0;j<14;j++)frame(.08)}
const y=-32.32
const close=(a,b)=>assert(Math.abs(a-b)<.01,[a,b,text()])
game.trials.materials=true
aim(0,y,.04);tap('build');tap('KeyF');rest()
// Always aim low and off centre. Four height choices would hide a bad pivot.
for(const count of [1,2,4]){
 aim(.36,y,.18,4)
 tap('KeyC');tap('mode-Stack')
 for(let j=0;j<count;j++){
  close(Array.from({length:count},(_,i)=>stem(i)[2]).sort((a,b)=>a-b)[j],.18+(count+j)*.36)
  close(stem(j)[0],-1.5)
 }
 tap('joinPlace');rest()
}
aim(0,y,.54,4)
assert.equal(game.kit.target.wood.group.size,8)
tap('KeyC');aim(1.36,y,.54,4);tap('snap');tap('mode-Corner')
tap('joinPlace');rest()
aim(0,y,.54,4);tap('KeyC')
assert.match(text(),/Both ends fit/,text())
tap('joinPlace');rest()
aim(0,y,.54,4)
assert.equal(game.kit.target.wood.group.size,32)
console.log('Three low-aim stacks and a copied elbow closed all four walls')
const square=new Map(data)
tap('roof')
assert.match(text(),/10 logs/,text())
tap('joinPlace');rest()
aim(0,y,1.26)
const cabin=game.kit.target.wood
assert.equal(cabin.group.size,42)
const walls=[...cabin.group].filter(u=>u.pose[2]>2.9||Math.abs(u.pose[1]-y)>.01)
const exact=walls.map(t=>[t.key,t.pose.slice()])
assert.equal(walls.length,34)
// A swing at a finished building needs no menu. It starts on one piece, says
// how many the whole cut would take, and switches with one press.
assert(game.kit.target.single);assert.equal(game.kit.target.wide,26)
assert.match(text(),/Cut one[\s\S]*Cut all 26/,text())
const before=new Map(data)
for(const all of [false,true]){
 restore(before);aim(0,y,1.26)
 const group=[...game.kit.target.wood.group]
 if(all){assert(game.kit.beamKey('Slash'));frame(.02)}
 assert.equal(!!game.kit.target.single,!all)
 assert(game.kit.chop());assert(!game.kit.placing,'no menu')
 frame(.25);frame(.32)
 assert.equal(group.filter(t=>t.stage===4).length,all?26:1)
}
restore(before)
aim(0,y,1.26)
tap('door');tap('left');tap('right');tap('center')
assert.match(text(),/This wall only/,text())
tap('joinPlace');rest()
function verify(check=exact){
 aim(1.07,y,1.26)
 const t=game.kit.target.wood
 assert.equal(t.group.size,49)
 const remain=new Map([...t.group].map(u=>[u.key,u.pose]))
 for(const [key,pose] of check)assert.deepEqual(remain.get(key),pose)
 aim(0,y,1.26)
 assert(!game.kit.target?.wood)
 for(let i=0;i<102;i++)game.step({forward:1})
 assert(game.local()[1]>y+.25,game.local())
}
verify()
restore(new Map(data));verify()
console.log('10-piece roof, protected all-cut, opening, intact roof and other walls, walk through and reload passed')
restore(square)
game.kit.reward(9)
aim(0,y,1.26);tap('roof')
assert.match(text(),/Need 10 logs/)
game.kit.padBuild('join');assert.equal(game.kit.logs,9)
game.kit.reward(1);frame(.06)
game.kit.padBuild('join');rest()
assert.equal(game.kit.logs,0)
aim(0,y,1.26);game.kit.padBuild('house');frame(.045)
assert.match(text(),/Doorway/)
game.kit.padBuild('join');rest();verify(exact.filter(([,p])=>p[2]<2.9))
console.log('Exact resources and controller shortcuts passed')
// The same preset works on a round-log room. Preserve its sill and
// header and verify the opposite wall stays intact.
restore(before)
aim(0,y,1.26);tap('window')
assert.match(text(),/1.28 × 1.08/)
tap('joinPlace');rest()
restore(new Map(data))
aim(0,y,1.26)
assert(!game.kit.target?.wood)
aim(1.07,y,1.26)
const withWindow=new Map([...game.kit.target.wood.group].map(t=>[t.key,t.pose]))
assert.equal(withWindow.size,45)
for(const [key,pose] of exact)assert.deepEqual(withWindow.get(key),pose)
for(const z of [.54,1.98]){
 aim(0,y,z)
 close(game.kit.target.wood.pose[1],y)
}
console.log('Round-log window, sill, header and replay passed')
// A custom cut in a finished room must leave every other member intact.
restore(before)
aim(0,y,1.26)
const original=game.kit.target.wood,other=[...original.group].filter(t=>t!==original).map(t=>[t,t.pose.slice()])
tap('only')
assert(game.kit.target.single)
assert.equal(Array.from({length:42},(_,i)=>stem(i)[14]).filter(Boolean).length,1)
assert(game.kit.beamKey('Slash'));frame(.02)
assert(!game.kit.target.single);assert.equal(game.kit.target.crossings,26)
tap('only')
assert(game.kit.chop());frame(.25);frame(.32)
assert.equal(original.stage,4)
for(const [t,p] of other){assert.equal(t.stage,3);assert.deepEqual(t.pose,p)}
assert.equal(stem(42)[8],4)
restore(new Map(data));aim(.7,y,1.26)
assert.equal(game.kit.target.wood.cm,150)
console.log('One gold band, one cut in a 42-member cabin, 41 original members intact after impact')
// Two single cuts through the original automatic seam. Either sawing
// direction must free just the window plug, also after journal replay.
for(const sign of [-1,1]){
 restore(before)
 aim(sign*.5,y,1.26)
 assert.match(dock().innerHTML,/pieceKey.*groupKey/)
 tap('only')
 assert(game.kit.chop());frame(.25);frame(.32)
 aim(-sign*.5,y,1.26)
 assert(game.kit.target.single)
 assert(game.kit.chop());frame(.25);frame(.32)
 rest()
 for(const reload of [false,true]){
  if(reload)restore(new Map(data))
  aim(0,y,1.26)
  const plug=game.kit.target.wood
  assert.equal(plug.cm,100)
  assert(!plug.group)
  assert(game.kit.padMove())
  frame(.08)
  assert.match(text(),/Move · 1 pc/)
  game.kit.padBuild('cancel')
  for(const side of [-1,1]){
   aim(side,y,1.26)
   assert.equal(game.kit.target.wood.group.size,43)
  }
 }
}
console.log('Two cuts in either direction free a single window section, with the rest of the room joined')
// Stand inside facing the far corner. The wall is 2.88 m high.
restore(before);game.trials.materials=true
aim(0,y,1.26)
const wallsInRoom=[...game.kit.target.wood.group].filter(t=>t.pose[2]<2.88)
const centres=wallsInRoom.map(t=>t.pose.slice(0,2).map((x,i)=>(x+t.pose[i+3])/2))
const [cx,cy]=[0,1].map(i=>centres.reduce((s,p)=>s+p[i],0)/centres.length)
game.at(cx,cy);game.s.yaw=Math.PI/4;game.s.tilt=.68;frame(.08)
game.kit.key('KeyZ');game.$('makepillar').onclick();frame(.06)
assert.match(text(),/Trim to 2.88/)
tap('KeyG')
assert.match(text(),/Inside corner/)
const foot=stem(0)
close(foot[2],0);close(foot[5],2.88)
close(foot[0]-cx,1.5-.18-.17);close(foot[1]-cy,1.5-.18-.17)
tap('KeyR')
for(let j=0;j<6;j++){game.kit.padBuild('up');frame(.02)}
close(stem(0)[0],foot[0]);close(stem(0)[1],foot[1])
game.kit.padBuild('down');frame(.02)
assert.ok(stem(0)[0]<foot[0]-.02)
game.kit.padBuild('up');frame(.02)
tap('KeyF');rest()
const pillar=stem(42)
for(let j=0;j<6;j++)close(pillar[j],foot[j])
restore(new Map(data));aim(0,y,1.26)
for(let j=0;j<6;j++)close(stem(42)[j],foot[j])
console.log('Pillar slid flush into two faces and trimmed below a roof, settled and reloaded')
