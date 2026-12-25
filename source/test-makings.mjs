// What things turn into, what they are worth and what can be made of them is
// one list. The first half holds today's numbers still, so that a change to one
// is on purpose. The second half changes the list and nothing else.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {game,data} from './timber-fixture.mjs'
globalThis.room=null
const {goods,becomes,recipes,builds,campfire,price,from,ground,bindings}=makings,kit=game.kit,pack=kit.goods
// Before the list there were these two formulas in camp.js.
for(let h=2;h<60;h+=.37){
 assert.equal(from('tree','felled',h)[0][1],Math.max(3,Math.floor(h/3)));assert.equal(from('tree','split',h)[0][1],Math.max(2,Math.floor(h/3)))
}
for(let cm=20;cm<2048;cm++)assert.equal(from('timber','split',cm/100)[0]?.[1]||0,Math.floor(cm/300),cm+' cm of timber')
assert.deepEqual(from('bush','broken'),[['kindling',1]]);assert.deepEqual(from('rock','broken'),[['stone',1]])
assert.deepEqual(from('bin','cleared'),[],'nothing comes of a thing without a row')
assert.deepEqual(kinds.ground.map(n=>ground[n]),[undefined,'copper','iron','quartz','stone','soil','soil','sand','snow','clay',undefined,undefined])
assert.deepEqual(Object.values(goods).map(g=>g.worth),[3,2,2,4,8,12,16,1,1,1,3,48,26,45,19,44,75,30,17,31,36,24,18,14,9,16,10,8,22,7,10,8,18,15,17,24,60])
assert.equal(price({log:1}),'1 log');assert.equal(price(campfire[0]),'2 logs + 1 kindling');assert.equal(price(campfire[1]),'3 logs')
// The number of a build is in saved worlds.
assert.equal(builds.length,78);assert.deepEqual(['rack','innBench','paddock','fieldTable'].map(k=>builds.findIndex(b=>b[0]===k)+1),[7,8,58,78])
assert.equal(new Set(recipes.map(r=>r.key)).size,recipes.length)
for(const row of [...bindings.flat(),...Object.values(becomes.animal),becomes.egg.cooked])assert(kinds.list[row].loose,row+' can be held')
for(const kind in becomes)assert(kinds.list[kind]||['timber','animal'].includes(kind),kind+' is known')

// Goods come and go by the same few calls, wood by its colour.
const {trade}=kit,logs=()=>kit.logs
pack.coins=1000;assert(trade('log',9,true));assert(trade('iron',1,true));assert.equal(pack.coins,1000-45-18)
assert(!trade('iron',2,false));assert(trade('stone',2,true)&&trade('stone',2,false));assert.equal(pack.stone,0)
const bins=()=>JSON.parse(data.get('perigee.pack.v1')).bins.reduce((a,b)=>a+b)
assert.equal(bins(),logs())
// A thing of the street pays once, and undoing the edit takes it back.
const op=['smashed',900,900,4,237],before=logs()
kit.collectThing(op,'stall','cleared');assert.equal(logs(),before+2);kit.collectThing(op,'stall','cleared');assert.equal(logs(),before+2)
kit.undoSample('smashed');assert.equal(logs(),before);assert.equal(bins(),before)

// Another game changes the list: a bush also gives stone, a sword takes iron
// and a building log takes a stone, which comes back when it is put away.
becomes.bush.broken={kindling:2,stone:3}
kit.collectThing(['bush',901,900,4,237],'bush','broken');assert.equal(pack.kindling,2);assert.equal(pack.stone,3)
kit.undoSample('bush');assert.equal(pack.kindling,0);assert.equal(pack.stone,0)
const button=key=>game.$('make'+key),row=key=>recipes.find(r=>r.key===key)
row('sword').needs={log:2,iron:1};row('log').needs={log:1,stone:2}
button('sword').onclick();assert.equal(pack.sword,true);assert.equal(pack.iron,0);assert.equal(logs(),before-2)
button('log').onclick();assert(!pack.beam,'no stone, no log')
pack.stone=5;button('log').onclick();assert(pack.beam);assert.equal(pack.stone,3);assert.equal(logs(),before-3)
kit.padBuild('cancel');assert(!pack.beam);assert.equal(pack.stone,5);assert.equal(logs(),before-2)

// A harvest is goods too, kept in the garden's basket and the farms' own. It
// is sold and bought, and a recipe can ask for it, without the pack's save
// ever holding any of it.
Function('garden','globalThis',readFileSync('public/crops.js','utf8'))(undefined,globalThis)
const bed={3:4},field={3:3,26:5},shops=[[bed,i=>i<24],[field,i=>i===3||i===26]]
for(const [store,room] of shops)harvest.join({count:i=>store[i]||0,take:i=>store[i]>0&&!!store[i]--,room,add(i,n){store[i]=(store[i]||0)+n;return true}})
assert.throws(()=>makings.join('Carrot',{}),/already/)
assert.equal(goods.Carrot.kept.count(),7)
pack.coins=100
assert(trade('Carrot',6,false));assert.equal(bed[3]+field[3],1);assert.equal(pack.coins,100+6*goods.Carrot.worth)
assert(!trade('Carrot',2,false));assert(trade('Carrot',2,true));assert.equal(goods.Carrot.kept.count(),3)
const coins=pack.coins;assert(!trade('Rice',1,true),'nowhere to keep it');assert.equal(pack.coins,coins)
row('log').needs={log:1,Wheat:2};pack.stone=0
button('log').onclick();assert(pack.beam);assert.equal(field[26],3)
kit.padBuild('cancel');assert(!pack.beam);assert.equal(field[26],5)
assert(!('Carrot' in JSON.parse(data.get('perigee.pack.v1')).goods))
row('log').needs={log:1,Moonstone:1};assert.throws(()=>makings.check(),/Moonstone/)
console.log('Goods, yields and recipes come from one list')
