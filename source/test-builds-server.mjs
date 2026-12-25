// Shared builds against the built Worker: sharing, the public list, limits,
// taking down and reporting.
import {DatabaseSync} from 'node:sqlite'
import {readFileSync as read} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import worker from '../dist/server/index.js'
const db=new DatabaseSync(':memory:')
const env={DB:{
 prepare(q){return {bind(...v){return {run:async()=>({results:db.prepare(q).all(...v)})}}}},
 async batch(list){const out=[];for(const q of list)out.push(await q.run());return out}
}}
const at='https://test.local/api/builds',keys=['a','b','c','d'].map(k=>k.repeat(32))
const send=(path,method,key,msg,more={})=>worker.fetch(new Request(at+path,{method,headers:{...msg&&{'content-type':'application/json'},...key&&{authorization:'Bearer '+key},...more},...msg&&{body:JSON.stringify(msg)}}),env)
const answer=async(r,status)=>{assert.equal(r.status,status,await r.clone().text());return r.json()}
const share=async(key,n,more={},status=201,headers)=>answer(await send('','POST',key,{name:'Hut',data:house(n),pieces:1,size:[1,1,3],...more},headers),status)
const get=async(q='',status=200)=>answer(await send(q,'GET'),status)
const mine=async(key,more)=>(await answer(await send('/mine','GET',key,null,more),200)).builds.map(b=>b.id)
const remove=async(key,id,status=200,more)=>answer(await send('/'+id,'DELETE',key,null,more),status)
const report=async(id,ip)=>answer(await send('/'+id+'/report','POST',null,{},{'cf-connecting-ip':ip}),200)
const page=await worker.fetch(new Request('https://test.local/resources'),env)
assert.equal(page.status,200);assert((await page.text()).includes('Shared builds'))
assert.equal((await worker.fetch(new Request('https://test.local/resources/'),env)).status,308)
const house=(n=1)=>({format:'nmc-build',version:1,parts:[[0,300+n,12,0x8b5a2b,0,0,1000,0,90000,0]],joins:[]})
assert.deepEqual((await get()).builds,[])
const first=await share(keys[0],1,{name:'  <b>Lake</b>  hut '})
assert(/^[a-f0-9]{12}$/.test(first.id));assert(!/[<>]/.test(first.name))
const jump=await worker.fetch(new Request('https://test.local/resources/'+first.id),env)
assert.equal(jump.status,302);assert.equal(jump.headers.get('location'),'https://test.local/?build='+first.id)
const back=await get('/'+first.id)
assert.deepEqual(back.data,house(1));assert.deepEqual(back.size,[1,1,3])
// The key itself is stored nowhere and shown to nobody.
assert(!JSON.stringify(db.prepare('SELECT * FROM builds').all()).includes(keys[0]))
assert(!JSON.stringify([back,await get()]).match(/owner|mark|reports|[a-f0-9]{32}/))
// The same house again gives the same link.
assert.equal((await share(keys[0],1,{},200)).id,first.id)
// Damaged, foreign and oversized files.
await share(keys[0],1,{data:{...house(),script:'x'}},400)
await share(keys[0],1,{data:{...house(),parts:[[0,1e9,12,0,0,0,0,0,0,0]]}},400)
await share(keys[0],1,{size:[1,1,1e9]},400);await share(keys[0],1,{name:'see spam.com'},400)
await share('short',1,{},401);await share(keys[0],1,{},400,{'x-player':'x'})
await share(keys[0],1,{name:'x'.repeat(70000)},413)
await share(keys[0],1,{},403,{'sec-fetch-site':'cross-site'})
await share(keys[0],1,{},415,{'content-type':'text/plain'})
await get('/nope',404);await get('/'+'0'.repeat(12),404)
// Unlisted ones open by their link only.
const quiet=await share(keys[1],2,{listed:false})
assert.deepEqual((await get()).builds.map(b=>b.id),[first.id]);await get('/'+quiet.id)
// Four addresses report one: off the list, the link still opens, and sharing
// it again doesn't bring it back.
for(const ip of ['1.1.1.1','1.1.1.1','2.2.2.2','2001:db8:1:2:3::4','2001:db8:1:2:9::9'])await report(first.id,ip)
assert.equal((await get()).builds.length,1)
await report(first.id,'3.3.3.3');assert.equal((await get()).builds.length,0)
await get('/'+first.id);await share(keys[0],1,{},200);assert.equal((await get()).builds.length,0)
for(const n of [1,2,3,4,5])await report(quiet.id,'9.9.9.'+n)
assert.equal((await get()).builds.length,0)
// A linked computer of the owner sees it still and can take it down.
db.prepare('INSERT INTO fix_devices VALUES(?,1)').run(createHash('sha256').update(keys[3]).digest('hex'))
const seen=await answer(await send('','GET',keys[3]),200);assert(seen.owner&&seen.builds.length===1&&seen.builds[0].hidden)
await remove(keys[3],first.id);await get('/'+first.id,404);db.exec('DELETE FROM fix_devices')
// Only the maker takes one down, from the same device or signed in elsewhere.
await remove(keys[0],quiet.id,403);await remove(keys[1],quiet.id)
const enter=await worker.fetch(new Request('https://test.local/api/player',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({action:'enter',name:'Vega',create:true})}),env)
const vega={'x-player':(await answer(enter,200)).token},signed=await share(keys[0],3,{},201,vega)
assert.equal((await get()).builds[0].author,'Vega')
assert.deepEqual(await mine(keys[2],vega),[signed.id]);assert.deepEqual(await mine(keys[2]),[])
await remove(keys[2],signed.id,200,vega)
// Ceilings: 30 a day from one address, 40 from one device, 200 in a day,
// 2000 in all.
const from=n=>({'cf-connecting-ip':'5.5.5.'+n})
for(let n=0;n<40;n++)await share(keys[2],n,{},201,from(n>>4))
await share(keys[2],99,{},409,from(9));await share(keys[3],99,{},201,from(1))
for(let n=0;n<13;n++)await share(keys[1],n,{},201,from(1))
await share(keys[1],50,{},429,from(1))
const add=db.prepare("INSERT INTO builds(id,owner,player,mark,stamp,listed,name,pieces,size,data) VALUES(?,?,?,'',?,1,?,1,?,?)")
const fill=(from,to,stamp)=>{for(let n=from;n<to;n++)add.run('f'+String(n).padStart(11,'0'),'x','',stamp+n,'Hut','[1,1,1]','{}')}
fill(0,160,Date.now()-1000);await share(keys[0],1,{},503)
db.exec('DELETE FROM builds');fill(0,1999,1e9);await share(keys[3],1);await share(keys[3],2,{},503)
// Pages follow each other without gaps.
const one=await get();assert(one.more);assert.equal(one.builds.length,60)
const two=await get('?before='+one.builds.at(-1).made);assert.equal(new Set([...one.builds,...two.builds].map(b=>b.id)).size,120)
console.log('Shared builds are kept, listed, limited, reported and taken down')
