import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {webcrypto} from 'node:crypto'
const create=Function(readFileSync('public/world-vault.js','utf8')+';return openWorldVault')()
function storage(){
 const saved=new Map()
 return {setItem:(k,v)=>saved.set(k,String(v)),getItem:k=>saved.get(k)??null,get length(){return saved.size},key:i=>[...saved.keys()][i]}
}
const env={crypto:webcrypto,localStorage:storage(),sessionStorage:storage()}
if(process.argv[2])env.indexedDB=(await import(process.argv[2])).indexedDB
const open=async()=>{const v=create(env);await v.open();return v}
const op=['0'.repeat(32),45,-72,17,22],name='Salt fork',pack='perigee.pack.v1',edits='pg10:solo'
env.localStorage.setItem(edits,JSON.stringify([op]))
env.localStorage.setItem('pg10:author','secret')
let v=await open()
assert.deepEqual(JSON.parse(v.getItem(edits)),[op])
assert.equal(v.current.streams,0,'pre-upgrade edits must retain the original survey')
v.setItem(pack,JSON.stringify({goods:{copper:6},logs:8}))
v.setItem('perigee.bonds.v1',JSON.stringify({pets:[[113,4,1,'Ember',0]],homes:[[113,2]]}))
v.setItem('perigee.fairClouds','off')
const shot={water:Array.from({length:8},(_,i)=>new Uint8Array(i===0||i===3?32:0)),runtime:{player:{lat:1,ship:{lat:.8}}}}
shot.water[3][8]=32
// Optional flood tags must never allow a thirteenth active emitter.
const overflow=shot.water.slice()
overflow[7]=new Uint8Array(13*32)
for(let i=0;i<13;i++)new Float32Array(overflow[7].buffer).set([1,120,1],8*i+2)
assert.throws(()=>v.unpack(v.portable({name,entries:{},water:overflow})),/Invalid or incompatible/)
const original=await v.commit(shot,name)
const text=v.portable(original)
assert.ok(!text.includes('secret'))
const timber=[['1'.repeat(32),-2200000000,23,[0,10,11,100,100,200,100,100,400],234],
 ['5'.repeat(32),15,60,[2,56,1],234],['6'.repeat(32),19,21,[2,75,1,10,30,90],234],
 ['2'.repeat(32),10,11,[2,125],234],['3'.repeat(32),12,31,[3,0,100,500,5,10,20],234]]
timber.push(['7'.repeat(32),15,60,[0],235],['8'.repeat(32),15,60,[6,1000,0,560,2555,500,0],234])
timber.push(['a'.repeat(32),12,31,[7,2000,1000,600,45000,0,0,7],234],['b'.repeat(32),12,31,[2,151,2],234])
timber.push(['e'.repeat(32),19,20,[9,7,3,-180,-33820],234])
timber.push(['f'.repeat(32),19,20,[11,32,10],234],['6'.repeat(32),19,20,[10,42,-10,7],234])
timber.push(['c'.repeat(32),1,2,[6,-7,8],235],['d'.repeat(32),-10,-27,[8,0,1],234])
timber.push(["a4".repeat(16),19,20,[17,1500,0,0,0,0,860],234])
timber.push(['90'.repeat(16),19,20,[12,21,22,10,10,1500,0,0,-1500,0,0],234])
timber.push(['91'.repeat(16),12,31,[13,3],234],['92'.repeat(16),12,31,[14,300,100,100],234])
timber.push(['97'.repeat(16),12,31,[27,92,0,24],234])
timber.push(["93".repeat(16),12,31,[15,150,1,42],234],["94".repeat(16),12,31,[16,2,1,300],234])
timber.push(['a7'.repeat(16),-10,-27,[7,0],235],['a8'.repeat(16),20100005,22,[8],235],['a9'.repeat(16),21100000,311,[2],235])
for(const [i,z] of [[26,1],[26,0],[25,-100,-32000,1260,0,0,0,12,31,15,7],[21,47,0x70432a],[21,18,34,-290],[21,0,0x70432a,487,220000],[22,23,-3],[23,1,2,3,4,-1020,7,0],[23,1,2,3,4,1020,7,1],[24,3,1,2,3,4],[23,1,2,3,4,0,7,2,0x70432a],[23,1,2,3,4,0,7,3],[23,1,2,3,4,0,7,4],[23,1,2,3,4,0,7,5,0x70432a]].entries())
 timber.push([('c'+i.toString(16)).repeat(16),12,31,z,234])
timber.push(['a1'.repeat(16),12,31,[29,4,150,-3,300],234],['a2'.repeat(16),12,31,[30,21,22,3,1,1,0],234])
timber.push(['a3'.repeat(16),12,31,[31,1,-10,1,12,31,12,32],234],['a5'.repeat(16),12,31,[31,0,10,0,12,31,12,32],234])
const withTimber=ops=>v.portable({...original,entries:{...original.entries,[edits]:JSON.stringify([op,...ops])}})
for(const z of [[31,0,0,0],[31,1,0,0,1,2,3],[31,0,0,1,12,13],[31,2,0,0,12,13],[26],[26,2],[26,0,1],[25,-100,-32000,1260,0,0,0,12,31,15,20],[25,1,2],[21,48,1],[21,0,1,0,220000],[21,0,1,100,640001],[21,-1,3],[22,1],[23,1,2,3,4,100,0,0],[23,1,2,3,4,100,7,2],[23,1,2,3,4,100,7,5],[23,1,2,3,4,100,7,6,0],[24,1,2,3],[24,3,1,2,3]])
 assert.throws(()=>v.unpack(withTimber([['cf'.repeat(16),12,31,z,234]])))
for(const z of [[7],[7,3],[8,0]])assert.throws(()=>v.unpack(withTimber([["b7".repeat(16),12,31,z,235]])))
for(const z of [[27,0,1,42],[27,10,2,4],[27,1,1,192],[15,0,0,42],[15,10,2,4],[15,10,0,192],[16,3,0,300],[16,0,0,-1]])assert.throws(()=>v.unpack(withTimber([["95".repeat(16),12,31,z,234]])))
assert.throws(()=>v.unpack(withTimber([['90'.repeat(16),19,20,[12,21,22,100,100,1500,0,0,-1500,0,0],234]])))
assert.deepEqual(JSON.parse(v.unpack(withTimber(timber)).entries[edits]),[op,...timber])
assert.throws(()=>v.unpack(withTimber([['f'.repeat(32),19,20,[9,49,3,-180,-33820],234]])))
assert.throws(()=>v.unpack(withTimber([['4'.repeat(32),10,11,[8,2,1],234]])))
assert.throws(()=>v.unpack(withTimber([['4'.repeat(32),10,11,[6,1],235]])))
assert.throws(()=>v.unpack(withTimber([['4'.repeat(32),10,11,[2,'bad'],234]])))
assert.throws(()=>v.unpack(withTimber([['4'.repeat(32),10,11,[2,123,3],234]])))
assert.throws(()=>v.unpack(withTimber([['9'.repeat(32),10,11,[5,99999],235]])))
const binderSave=v.portable({...original,entries:{...original.entries,'perigee.rangers.1':JSON.stringify({hand:10,armor:0,hp:100,done:[0,0,0],crowns:[]})}})
assert.equal(JSON.parse(v.unpack(binderSave).entries['perigee.rangers.1']).hand,10)
const other=await open()
await v.commit(shot)
await assert.rejects(other.commit(shot),/Another tab/)
const fresh=await v.create('Canyon')
assert.equal(fresh.streams,1)
assert.equal(v.unpack(v.portable(fresh)).streams,1)
const legacyFile=JSON.parse(text)
delete legacyFile.streams
assert.equal(v.unpack(JSON.stringify(legacyFile)).streams,0)
v.select(fresh.id)
v=await open()
assert.equal(v.current.name,'Canyon')
for(const k of [pack,edits,'perigee.bonds.v1','perigee.fairClouds'])assert.equal(v.getItem(k),null)
assert.equal(v.current.runtime,null);assert.equal(v.current.water,null)
const {name:label,...data}=v.unpack(text)
const branch=await v.create(label,data)
assert.equal(branch.name,name+' (2)')
assert.equal(branch.streams,0)
assert.deepEqual(branch.water,shot.water)
assert.deepEqual(branch.entries,original.entries)
v.select(branch.id);v=await open()
v.setItem(edits,'[]');await v.commit(shot,'Changed')
v.select(original.id);v=await open()
assert.deepEqual(v.current.entries,original.entries)
assert.deepEqual(v.current.runtime,shot.runtime)
assert.equal((await v.list()).length,3)
for(const file of ['{}',text.replace('pg10:solo','pg10:author'),text.replace('pg10:solo','__proto__'),text.replace('"version":1','"version":2'),text.replace('"water":[','"water":["",')])assert.throws(()=>v.unpack(file))
console.log('Passed migration, reload, isolation, export, import, conflict, malformed files and branching in',env.indexedDB?'IndexedDB':'local fallback')
// Change surfaces through the actual persisted pilot, including a portable copy.
await v.commit({...shot,runtime:{player:{body:1},garden:{days:7}}})
v=await open()
assert.equal(v.current.groundId,1)
assert.equal(v.getItem(edits),null)
assert.equal(v.current.water,null)
assert.equal(v.getItem('perigee.bonds.v1'),null)
assert.equal(JSON.parse(v.getItem(pack)).goods.copper,6)
const crater=['a'.repeat(32),31855,0,150,44]
v.setItem(edits,JSON.stringify([crater]))
await v.commit({runtime:{player:{body:0}}})
v=await open()
assert.deepEqual(JSON.parse(v.getItem(edits)),[op])
assert.deepEqual(v.current.water,shot.water)
assert.equal(v.current.runtime.garden.days,7)
const copy=v.unpack(v.portable(v.current))
assert.deepEqual(JSON.parse(copy.sites[1].entries[edits]),[crater])
await v.commit({runtime:{player:{body:1}}})
v=await open()
assert.deepEqual(JSON.parse(v.getItem(edits)),[crater])
// A temporary dev world lives in this tab's memory. Landing on another
// world reloads the page, so that one reload has to bring it along.
{
 const fieldStorage=Function(readFileSync('public/world-vault.js','utf8')+';return fieldStorage')()
 const page={crypto:webcrypto,localStorage:storage(),sessionStorage:{...storage(),removeItem(k){this.setItem(k,'null')}},devWorld:true}
 const load=async()=>{const v=create(fieldStorage(page));await v.open();return v}
 const at=(body,extra={})=>({runtime:{player:{lat:0,lon:0,body,jump:1250000,walk:true,wings:true,...extra}},water:null})
 for(const body of [1,2,0]){
  let dev=await load()
  dev.setItem(pack,JSON.stringify({goods:{copper:6},logs:8,drops:[]}))
  dev.setItem(edits,JSON.stringify([op]))
  await dev.commit(at(body?0:1));await dev.commit(at(body));dev.carry()
  dev=await load()
  assert.equal(dev.current.runtime?.player.body,body,'a dev world forgot who landed on '+body)
  assert.equal(dev.current.groundId||0,body)
  assert.equal(JSON.parse(dev.getItem(pack)).goods.copper,6,'the pack stayed behind')
  if(body)assert.equal(JSON.parse(dev.current.sites[0].entries[edits]).length,1,'Earth lost its edits')
  dev=await load()
  assert.equal(dev.current.runtime,null,'an ordinary reload must still start a dev world afresh')
 }
 // A tab with little room keeps the player and lets the water settle again.
 const keep=page.sessionStorage.setItem
 page.sessionStorage.setItem=(k,v)=>{if(v.length>4000)throw Error('full');keep(k,v)}
 let dev=await load()
 await dev.commit({...at(1),water:Array.from({length:8},(_,i)=>new Uint8Array(i?32*60:32))});dev.carry()
 dev=await load()
 assert.equal(dev.current.runtime?.player.body,1,'a full tab lost the player')
 assert.equal([...Array(page.localStorage.length)].length,0,'a dev world wrote to real storage')
}
console.log('A dev world survives landing on the Moon and Mars, and still resets on refresh')
