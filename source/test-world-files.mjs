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
v.setItem(pack,JSON.stringify({goods:{copper:6},logs:8}))
v.setItem('perigee.bonds.v1',JSON.stringify({pets:[[113,4,1,'Ember',0]],homes:[[113,2]]}))
v.setItem('perigee.fairClouds','off')
const shot={water:Array.from({length:8},(_,i)=>new Uint8Array(i===0||i===3?32:0)),runtime:{player:{lat:1,ship:{lat:.8}}}}
shot.water[3][8]=32
const original=await v.commit(shot,name)
const text=v.portable(original)
assert.ok(!text.includes('secret'))
const other=await open()
await v.commit(shot)
await assert.rejects(other.commit(shot),/Another tab/)
const fresh=await v.create('Canyon')
v.select(fresh.id)
v=await open()
assert.equal(v.current.name,'Canyon')
for(const k of [pack,edits,'perigee.bonds.v1','perigee.fairClouds'])assert.equal(v.getItem(k),null)
assert.equal(v.current.runtime,null);assert.equal(v.current.water,null)
const {name:label,...data}=v.unpack(text)
const branch=await v.create(label,data)
assert.equal(branch.name,name+' (2)')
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
