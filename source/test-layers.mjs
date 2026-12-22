import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {webcrypto} from 'node:crypto'
import vm from 'node:vm'
const text=f=>read(f,'utf8')
function storage(){
 const values=new Map()
 return {setItem:(k,v)=>values.set(k,String(v)),getItem:k=>values.get(k)??null,removeItem:k=>values.delete(k),key:i=>[...values.keys()][i],get length(){return values.size}}
}
const api=Function(text('public/world-vault.js')+';return {openWorldVault,fieldStorage}')()
const env={localStorage:storage(),sessionStorage:storage(),crypto:webcrypto}
async function open(e=env){const v=api.openWorldVault(e);await v.open();return v}
function mount(v){
 const ctx=vm.createContext({worldVault:v,Event})
 for(const n of ['wild','lives','content-registry','world-bestiary'])vm.runInContext(text('public/'+n+'.js'),ctx)
 return ctx.worldContent
}
const v=await open(),base=mount(v)
assert.equal(base.base,'earth')
assert(!base.roads&&!base.speciesEnabled(139)&&base.speciesEnabled(137))
const kit=text('examples/highland-kit.json')
assert.throws(()=>base.toggle('roads'))
assert.throws(()=>base.validate(kit.replace('"speed": 8','"area": -1')))
base.add(kit)
assert.throws(()=>base.add(kit))
assert.throws(()=>base.validate(kit.replace('"speed": 8','"speed": -1')))
assert.throws(()=>base.validate(kit.replace('user.highlands.stag','animal.1')))
assert.throws(()=>base.validate(kit.replace('Highland stag','<script>')))
assert.throws(()=>base.validate(kit.replace('"base": true','"base": false')))
assert.throws(()=>base.validateState({base:'absent',toggles:{},imports:[]}))
assert.equal(base.profile('animal',0).name,'Red deer')
base.toggle('mythical');assert(base.speciesEnabled(138)&&base.speciesEnabled(139))
const entries=base.initial('user.highlands',true)
const one=await v.create('Hills',{streams:1,entries})
v.select(one.id)
const other=await open(),layer=mount(other)
assert(layer.roads&&layer.speciesEnabled(139))
assert.equal(layer.profile('animal',0).hp,84)
assert.equal(layer.profile('animal',0).name,'Highland stag')
assert.equal(layer.profile('animal',1).name,'Elk')
assert.equal(layer.list('animal').length,base.list('animal').length)
const m=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
layer.applyWildlife(m)
const seeds=[['Radish',10,0,1]]
layer.seedCatalog(seeds)
assert.equal(seeds[0][0],'Ridge radish')
assert.equal(layer.profile('crop',0).water,.44)
const custom=()=>layer.get('recipe','user.highlands.bridge')
assert.equal(custom().length,3.4)
layer.toggle('sawmill')
assert.equal(layer.list('recipe').length,1)
assert(custom())
const key='perigee.gear.v1'
other.setItem(key,'{"owned":["one"]}')
await other.commit({},undefined,true)
const mark=other.current.checkpointAt
assert(mark)
other.setItem(key,'{"owned":[]}')
await other.commit({})
assert.equal(other.current.checkpointAt,mark)
const stale=await open()
await other.revert()
const back=await open()
assert.equal(back.getItem(key),'{"owned":["one"]}')
assert.equal(mount(back).base,'user.highlands')
assert.equal((await back.list()).length,2)
await assert.rejects(stale.commit({}),/Another tab/)
await assert.rejects(back.remove(back.current.id,1))
const fork=await back.create('Hills',back.unpack(back.portable(back.current)))
await assert.rejects(back.remove(fork.id,fork.revision+1))
await back.remove(fork.id,fork.revision)
assert.equal((await back.list()).length,2)
const d=await open(api.fieldStorage(env))
assert.equal((await d.list()).length,1)
assert.equal(d.getItem(key),null)
assert.equal(mount(d).base,'earth')
assert.equal((await open()).current.id,one.id)
console.log('Base, add-on and user profiles, native registration, saves, revert, stale writes, dev isolation and deletion passed')
