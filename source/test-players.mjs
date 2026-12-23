// Names, passwords and online saves against the built Worker. The tables are
// created by the first request, as they are on a fresh deployment.
import {DatabaseSync} from 'node:sqlite'
import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
import worker from '../dist/server/index.js'
const db=new DatabaseSync(':memory:')
for(const f of ['0000_expeditions','0001_terrain','0002_terrain_time'])db.exec(read('drizzle/'+f+'.sql','utf8'))
const env={DB:{
 prepare(q){return {bind(...v){return {run:async()=>({results:db.prepare(q).all(...v)})}}}},
 async batch(list){const out=[];for(const q of list)out.push(await q.run());return out}
}}
const post=(msg,headers={})=>worker.fetch(new Request('https://test.local/api/player',{method:'POST',headers:{'content-type':'application/json',...headers},body:JSON.stringify(msg)}),env)
const ok=async msg=>{const r=await post(msg);assert.equal(r.status,200,await r.clone().text());return r.json()}
const fails=async(status,msg,headers)=>assert.equal((await post(msg,headers)).status,status,JSON.stringify(msg))
const home=await (await worker.fetch(new Request('https://test.local/'),env)).text()
const world=await worker.fetch(new Request('https://test.local/world'),env)
assert.equal(world.status,200);assert.equal(await world.text(),home)
const slash=await worker.fetch(new Request('https://test.local/world/'),env)
assert.equal(slash.status,308);assert.equal(slash.headers.get('location'),'https://test.local/world')
const pw='a'.repeat(64),wrong='b'.repeat(64)
assert.deepEqual((await ok({action:'list'})).players,[])
await fails(403,{action:'list'},{'sec-fetch-site':'cross-site'})
await fails(404,{action:'enter',name:'Vega'})
const vega=await ok({action:'enter',name:'  Vega   Prime ',password:pw,create:true})
assert.equal(vega.name,'Vega Prime');assert(vega.locked)
await fails(409,{action:'enter',name:'VEGA PRIME',create:true})
for(const name of ['','   ','x'.repeat(21),'<b>x</b>','a\u202eb',7])await fails(400,{action:'enter',name,create:true})
const open=await ok({action:'enter',name:'Dad',create:true})
assert(!open.locked)
const list=await ok({action:'list'})
assert.deepEqual(list.players.map(p=>[p.name,p.locked]).sort(),[['Dad',false],['Vega Prime',true]])
assert(!JSON.stringify(list).match(/salt|secret|[a-f0-9]{32}/))
assert.deepEqual((await ok({action:'list',query:'VE'})).players.map(p=>p.name),['Vega Prime'])
assert.deepEqual((await ok({action:'list',query:'%'})).players,[])
const stored=JSON.stringify([...db.prepare('SELECT * FROM players').all(),...db.prepare('SELECT * FROM player_sessions').all()])
for(const v of [pw,vega.token,open.token])assert(!stored.includes(v))
// A protected save opens only with its password or a signed-in browser.
await fails(401,{action:'enter',name:'vega prime'})
await fails(401,{action:'enter',name:'vega prime',password:wrong})
await fails(401,{action:'load',token:'c'.repeat(32),slot:'solo'})
const saved=await ok({action:'save',token:vega.token,slot:'solo',revision:0,data:'QUJD'})
assert.equal(saved.revision,1)
const other=await ok({action:'enter',name:'vega prime',password:pw})
assert.deepEqual(other.saves,['solo'])
assert.deepEqual(await ok({action:'load',token:other.token,slot:'solo'}),{name:'Vega Prime',locked:true,revision:1,data:'QUJD'})
assert.equal((await ok({action:'load',token:other.token,slot:'solo',revision:1})).data,undefined)
assert.equal((await ok({action:'load',token:other.token,slot:'world'})).revision,0)
// The other player's save never crosses over.
assert.equal((await ok({action:'load',token:open.token,slot:'solo'})).revision,0)
// An older device cannot replace newer progress.
assert.equal((await ok({action:'save',token:other.token,slot:'solo',revision:1,data:'REVG'})).revision,2)
await fails(409,{action:'save',token:vega.token,slot:'solo',revision:1,data:'T0xE'})
await fails(409,{action:'save',token:vega.token,slot:'solo',revision:0,data:'T0xE'})
assert.equal((await ok({action:'load',token:vega.token,slot:'solo'})).data,'REVG')
await fails(400,{action:'save',token:vega.token,slot:'solo',revision:2,data:'<x>'})
await fails(400,{action:'save',token:vega.token,slot:'else',revision:0,data:'QUJD'})
await fails(413,{action:'save',token:vega.token,slot:'solo',revision:2,data:'A'.repeat(1800004)})
// Names above players. A pilot id already in use cannot be claimed.
const pilot='d'.repeat(32)
await ok({action:'pilot',token:vega.token,pilot})
await ok({action:'pilot',token:open.token,pilot})
assert.deepEqual((await ok({action:'names',pilots:[pilot,'e'.repeat(32)]})).names,{[pilot]:'Vega Prime'})
// A new password signs out every other browser.
await ok({action:'password',token:other.token,password:wrong})
await fails(401,{action:'load',token:vega.token,slot:'solo'})
await ok({action:'load',token:other.token,slot:'solo'})
await fails(401,{action:'enter',name:'Vega Prime',password:pw})
// Guessing pauses after eight tries, including for the right password.
for(let i=0;i<7;i++)await fails(401,{action:'enter',name:'Vega Prime',password:pw})
await fails(429,{action:'enter',name:'Vega Prime',password:wrong})
await ok({action:'load',token:other.token,slot:'solo'})
db.exec('UPDATE players SET until=1 WHERE until>0')
await ok({action:'enter',name:'Vega Prime',password:wrong})
await ok({action:'leave',token:other.token})
await fails(401,{action:'load',token:other.token,slot:'solo'})
console.log('Shared world address, names, passwords, guess limit, save isolation, revisions, crew names and sign-out passed')
// Idle polling should only write the player's own position.
const room='6e6d63776f72a0000000000000000001',environment={clock:[Date.now(),1,true],sky:[0,1,0,0,0],calm:false,dayLock:false,festive:true}
const poll=()=>worker.fetch(new Request('https://test.local/api/crew',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({room,pilot,state:Array(17).fill(0),environment,flow:{tag:''}})}),env)
const changes=()=>db.prepare('SELECT total_changes() AS n').get().n
assert.equal((await poll()).status,200)
const before=changes()
for(let i=0;i<20;i++)await poll()
assert(changes()-before<=30,'Rows written by 20 polls: '+(changes()-before))
console.log('Rows written by 20 idle polls',changes()-before)
