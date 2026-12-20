import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {m} from './earth-fixture.mjs'
const src=n=>read('public/'+n+'.js','utf8')
const {fieldStorage,openWorldVault}=Function(src('world-vault')+';return {fieldStorage,openWorldVault}')()
const {fieldExperiments}=Function(src('sandbox')+';return {fieldExperiments}')()
const saved=new Map([['pg10:solo','saved build'],['perigee.loose.v1','saved supplies'],['perigee.currentWorld','my-world']])
const real={crypto,localStorage:{getItem:k=>saved.get(k),setItem:()=>assert.fail('sandbox accessed real save')}}
const open=async()=>{const v=openWorldVault(fieldStorage(real));await v.open();return v}
const lab=await open()
assert.equal(lab.getItem('pg10:solo'),null)
lab.setItem('perigee.loose.v1','{"items":[]}')
lab.setJournal([]);await lab.commit({})
assert.equal((await open()).getItem('perigee.loose.v1'),null)
assert.equal(saved.get('pg10:solo'),'saved build')
assert.equal(saved.get('perigee.currentWorld'),'my-world')
m.worldStreams(1)
const logs=[],sites=fieldExperiments(m,v=>logs.push(v))
assert.equal(new Set(sites.map(e=>e.id)).size,9)
function visit(id){
 m.liveFlow(0);m.clearFlood();m.resetWorld();m.liveFlow(1)
 const e=sites.find(e=>e.id===id)
 e.setup?.();return e
}
const advance=()=>{for(let i=0;i<80;i++)m.flowStep(.25)}
let e=visit('pond')
const full=m.terrainLevel(400,138)
assert.equal(m.waterDepth(421,138),0)
e.run();advance()
assert(m.terrainLevel(400,138)<full-.6)
for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]])assert(m.waterDepth(400+a*21,138+b*21)>.1)
visit('pond')
assert(Math.abs(m.terrainLevel(400,138)-full)<.005)
e=visit('dam')
assert(m.waterDepth(-3600,16)>5&&m.waterDepth(-3610,-15)<.15)
e.run();advance()
assert(m.waterDepth(-3600,16)<4&&m.waterDepth(-3610,-15)>2)
e=visit('branch')
assert(m.waterDepth(-3564,0)<.01);e.run();advance()
assert(m.waterDepth(-3564,0)>1)
e=visit('logs');e.run()
assert.equal(logs.length,3)
assert(logs.every(a=>a[0]===4&&a[1]===0&&a[2]===300))
console.log('Temporary storage, reset, four outlets, dam, diversion and timber setups passed')
