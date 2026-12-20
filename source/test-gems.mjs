import assert from 'node:assert/strict'
import {game,restore,data} from './timber-fixture.mjs'
const pools={
 rock:'Ruby Emerald Turquoise Sapphire Diamond Jacinth Amethyst Beryl Onyx Jasper',
 crystal:'Topaz Emerald Agate Amethyst Beryl Onyx',
 river:'Ruby Topaz Sapphire Diamond Jacinth Agate Jasper'
}
for(const method of Object.keys(pools)){
 const found=new Set()
 for(let i=0;i<750;i++){
  const op=[method+i,i,method.length,0,32]
  const reward=game.kit.awardSample(op,4,1,method)
  assert.equal(game.kit.awardSample(op,4,1,method),'')
  const name=reward.split(' · +1 ')[1]
  if(name){
   found.add(name)
   const count=game.kit.goods[name]
   game.kit.undoSample(op[0])
   assert.equal(game.kit.goods[name],count-1)
   assert.equal(game.kit.awardSample(op,4,1,method),reward)
  }
  if(found.size===pools[method].split(' ').length&&i>150)break
 }
 assert.deepEqual(found,new Set(pools[method].split(' ')))
}
const counts={...game.kit.goods}
restore(new Map(data))
assert.deepEqual(game.kit.goods,counts)
console.log('Gem sources, duplicate rewards, undo and pack reload passed')
