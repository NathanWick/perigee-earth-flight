import assert from 'node:assert/strict'
import {game,frame,restore,data} from './timber-fixture.mjs'
game.at(0,-37)
const dock=game.$('hud').children.find(el=>el.id==='joinTools')
function tap(key){
 assert(dock.innerHTML.includes('data-key="'+key+'"'))
 dock.onclick({target:{closest:()=>({dataset:{key}})}})
 frame(.05)
}
game.trials.materials=true;frame(.1)
assert.equal(game.kit.logs,0)
tap('build')
game.trials.materials=false;frame(.05)
tap('cancel')
assert.equal(game.kit.logs,0)
game.trials.materials=true
game.kit.key('KeyZ')
for(const kind of ['pick','spade','axe','sword']){
 const el=game.$('make'+kind)
 assert(!el.disabled);el.onclick()
 assert(game.kit.goods[kind])
}
game.$("shutBag").onclick()
frame(.1)
tap('build');tap('KeyF')
assert.equal(game.kit.logs,0)
restore(new Map(data))
assert.equal(game.kit.logs,0)
console.log('Free workshop, placement and no refund exploit after switching costs')
