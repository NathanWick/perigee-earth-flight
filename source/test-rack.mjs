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
