import assert from 'node:assert/strict'
import {game,frame,stems,data,restore} from './timber-fixture.mjs'
const stem=i=>Array.from(stems.slice(i*16,i*16+16))
const dock=()=>game.$('hud').children.find(el=>el.id==='joinTools')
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
for(let i=0;i<7;i++){
 aim(0,y,i?.18+.36*(i-1):.04)
 tap('build');tap(i?'joinPlace':'KeyF');rest()
}
const wall=new Map(data)
function reload(source){restore(source);game.trials.materials=true;aim(0,y,1.26,4)}
function square(count){
 aim(0,y,1.26,4)
 assert.equal(game.kit.target.wood.group.size,count)
 tap('KeyC')
 if(count===7){tap('square');assert.match(text(),/Four walls fit/,text())}
 else assert.match(text(),/Both ends fit.*Join both/,text())
 for(let i=0;i<28-count;i++)assert.equal(stem(i)[8],5)
 tap('joinPlace');rest()
 assert.equal(game.kit.logs,0)
 for(let i=0;i<28;i++){
  const p=stem(i)
  assert.equal(p[8],4)
  close(p[2],p[5]);close((p[2]-.18)/.36,Math.round((p[2]-.18)/.36))
 }
 reload(new Map(data))
 assert.equal(game.kit.target.wood.group.size,28)
 assert.equal(game.kit.target.wood.group.joints.length,28)
}
square(7)
console.log('Copied one wall into a closed square in three taps, rested and reloaded')
reload(wall)
tap('KeyC');aim(1.36,y,2.34,4)
tap('snap');tap('mode-Corner')
const preview=Array.from({length:7},(_,i)=>stem(i))
close(Math.min(...preview.map(p=>p[2])),.18)
tap('joinPlace');rest()
const elbow=new Map(data)
if(process.env.ELBOW_FIXTURE){
 const {writeFileSync}=await import('node:fs')
 writeFileSync(process.env.ELBOW_FIXTURE,JSON.stringify(Object.fromEntries(elbow)))
}
square(14)
console.log('Aiming at the top course leaves the base on the ground. Copied an L into a square')
reload(elbow)
tap('KeyC');tap('height')
for(const h of [.2,1.26,2.1]){
 aim(0,y,h,4)
 close(Math.min(...Array.from({length:14},(_,i)=>stem(i)[2])),.18)
}
aim(-.36,y-3,1.26,4)
assert.match(text(),/Both ends/,text())
tap('joinPlace');rest();reload(new Map(data))
assert.equal(game.kit.target.wood.group.size,28)
assert.equal(game.kit.target.wood.group.joints.length,28)
console.log('Height-locked duplicate meets both ends from flight, both fasteners replay')
reload(wall)
tap('KeyF');tap('height');aim(4,y,1.26,4);tap('KeyR')
tap('axis-5');tap('turn')
close(Math.abs(stem(0)[1]-stem(1)[1]),.36/Math.sqrt(2))
tap('axis-4');tap('turn')
assert(Math.abs(stem(0)[2]-stem(0)[5])>1)
tap('axis-2');tap('turn')
assert(Math.abs(stem(0)[1]-stem(0)[4])>.5)
tap('upright')
close(stem(0)[1],stem(1)[1]);close(stem(0)[2],stem(0)[5])
tap('post')
close(Math.abs(stem(0)[5]-stem(0)[2]),3)
tap('cancel')
console.log('Rotated a bound wall through X, Y and Z, returned upright and stood on end')
// Rehearse the manual path with a separate L off to one side.
reload(elbow)
tap('KeyC');tap('height');aim(5,y,1.26,4)
tap('KeyF');rest()
aim(5,y,1.26,4)
assert.equal(game.kit.target.wood.group.size,14)
tap('KeyF')
game.kit.padBuild('down');frame(.02)
aim(-.36,y-3,1.26,4)
assert.match(text(),/Both ends/,text())
game.kit.padBuild('join');rest()
reload(new Map(data))
assert.equal(game.kit.target.wood.group.size,28)
console.log('Lifted a separate L, controller height lock, two-ended placement and reload passed')
// A rise at the far edge cannot lift a whole copied wall or charge the pack.
reload(wall)
game.trials.materials=false
game.kit.reward(21)
game.forge.campEdit(0,-35,0,20)
aim(0,y,1.26,4)
tap('KeyC');tap('square')
assert.match(text(),/Uneven base/,text())
game.kit.padBuild('join')
assert.equal(game.kit.logs,21)
tap('levelSite')
assert.match(text(),/Four walls fit/,text())
tap('joinPlace');rest()
assert.equal(game.kit.logs,0)
reload(new Map(data))
assert.equal(game.kit.target.wood.group.size,28)
console.log('Uneven site blocked before spending. Explicit leveling, exact payment and reload passed')
