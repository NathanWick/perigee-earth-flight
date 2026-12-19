import assert from 'node:assert/strict'
import {game,frame,stems,data,restore,wasm} from './timber-fixture.mjs'
const y=-32,ops=()=>JSON.parse(data.get('pg10:solo'))
const mounts=new Float32Array(wasm.memory.buffer,wasm.torchBuffer(),193)
function add(z,kind=0){
 assert(game.forge.campEdit(0,0,[4,kind,300,18,0x70432a,0,y*1000,Math.round(z*1000),0,0,0],234))
 const id=ops().at(-1)[0]
 return [parseInt(id.slice(0,8),16)&0x7fffffff,parseInt(id.slice(8,16),16)|0]
}
const close=(a,b)=>assert(Math.abs(a-b)<.012,[a,b])
game.at(0,y-2);game.trials.materials=true
const log=add(.18)
game.s.tilt=Math.atan2(1.72-.18,2);frame()
game.kit.useCraft(7);frame()
assert.equal(mounts[0],1,game.notice)
assert.equal(ops().at(-1)[3][0],17)
assert(mounts[2]<y-.08&&mounts[5]<0&&mounts[6]>0)
game.s.feet=0
assert(game.forge.move(game.s,0,2))
close(game.s.feet,.36)
game.forge.settle(game.s);close(game.s.feet,.36)
game.at(0,y-2);game.s.feet=0
assert(game.forge.campEdit(...log,[3,2000,y*1000,180,0,0,0],234))
frame(.02)
close(mounts[1],2)
const save=new Map(data)
wasm.resetWorld();restore(save);game.at(2,y-2);frame()
assert.equal(mounts[0],1)
close(mounts[1],2)
assert(game.forge.campEdit(...log,[0],235));frame()
assert.equal(mounts[0],0)
console.log('Walked onto log. Side torch moved with log, replayed and came off with the wood.')
wasm.resetWorld();restore(new Map())
game.at(0,y-2);game.trials.materials=true
add(0,2)
game.s.tilt=0;frame()
game.kit.useCraft(7);frame()
assert.equal(mounts[0],1,game.notice)
assert(mounts[2]<y-.08&&mounts[5]<0)
game.at(0,y);game.s.feet=0;game.s.wings=true;game.s.jump=5
for(let j=0;j<220;j++)game.step({lift:-1})
close(game.s.feet,3);assert(!game.s.wings)
game.s.tilt=1.5;frame()
game.kit.useCraft(7);frame()
assert.equal(mounts[0],2,game.notice)
const top=mounts[3]>mounts[9]?3:9
close(mounts[top],3);close(mounts[top+3],.86)
console.log('Landed on a post with a side torch and mounted a second light on its top.')
wasm.resetWorld();restore(new Map())
game.at(0,y-2);game.trials.materials=true
const a=add(.18),b=add(.54)
assert(game.forge.campEdit(...a,[0,...b,0,0,0,0,0,0],234))
game.s.tilt=Math.atan2(1.72-.18,2);frame()
assert(game.kit.beamKey('KeyF'));frame()
for(const n of [0,3]){
 game.kit.padBuild('stand');frame()
 close(Math.abs(stems[5]-stems[2]),n)
 assert(!game.kit.adjusting&&game.kit.placing)
 const x=stems[0]
 game.s.yaw+=.5;frame()
 assert(Math.abs(x-stems[0])>.15)
}
console.log('L3 levels a wall and stands it on end, following aim without a second lift.')
