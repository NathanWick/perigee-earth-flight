// Who is playing and for how long, against the real tables.
import {DatabaseSync} from 'node:sqlite'
import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
import {plays,callsign} from '../worker/plays.js'
import {players} from '../worker/players.js'
const db=new DatabaseSync(':memory:'),names=read('drizzle/0003_players.sql','utf8'),table=read('drizzle/0005_play_time.sql','utf8'),schemas=[names,read('drizzle/0004_fix_requests.sql','utf8'),table,read('drizzle/0010_visits.sql','utf8')]
const DB={prepare(q){return {bind(...v){return {run:async()=>({results:db.prepare(q).all(...v)})}}}},async batch(list){const out=[];for(const q of list)out.push(await q.run());return out}}
let now=Date.UTC(2027,0,1)
const send=(body,headers={})=>plays(new Request('https://test.local/api/play',{method:'POST',headers:{'content-type':'application/json',...headers},body:JSON.stringify(body)}),DB,schemas,now)
const beat=async body=>{const r=await send(body);assert.equal(r.status,200,await r.clone().text());return r.json()}
const list=async()=>(await plays(new Request('https://test.local/api/play'),DB,schemas,now)).json()
const account=async msg=>(await players(new Request('https://test.local/api/player',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(msg)}),DB,names,now)).json()
const one='1'.repeat(32),two='2'.repeat(32)
assert.deepEqual(await list(),{playing:[],count:0,alone:0,top:[],recent:[],players:0,seconds:0,since:null})
await beat({visitor:one,place:'solo'})
// Ten minutes of play, a report a minute. The first report starts the clock.
for(let i=0;i<10;i++){now+=60000;await beat({visitor:one,place:'solo'})}
let at=await list()
assert.equal(at.seconds,600);assert.equal(at.count,1);assert.equal(at.top.length,1);assert(at.top[0].guest)
assert.match(at.top[0].name,/^[A-Z][a-z]+ [0-9A-F]{2}$/)
// Reports sent faster than the clock add nothing, from any number of tabs.
for(let i=0;i<50;i++)await beat({visitor:one,place:'solo'})
now+=5000;await beat({visitor:one,place:'solo'})
assert.equal((await list()).seconds,600)
// A break doesn't count, and a player who left is no longer playing.
now+=3600000
at=await list();assert.equal(at.playing.length,0);assert.equal(at.count,0);assert.equal(at.recent[0].ago,3605)
await beat({visitor:one,place:'world'})
at=await list();assert.equal(at.seconds,600);assert.equal(at.playing[0].place,'world')
// Someone who only looked in is counted, not ranked.
await beat({visitor:two,place:'solo'})
at=await list();assert.equal(at.players,2);assert.equal(at.top.length,1)
// Signing in carries the guest's time over to the name.
const vega=await account({action:'enter',name:'Vega <Prime'.replace('<',''),create:true})
now+=60000;await beat({visitor:one,token:vega.token,place:'solo'})
at=await list()
assert.equal(at.players,2);assert.deepEqual(at.top.map(p=>[p.name,p.guest,p.seconds]),[['Vega Prime',false,600]])
// A second computer adds to the same name without counting twice.
now+=60000;await beat({visitor:one,token:vega.token,place:'solo'});await beat({visitor:'3'.repeat(32),token:vega.token,place:'solo'})
assert.equal((await list()).top[0].seconds,660)
// Nothing private goes out or is kept.
const out=JSON.stringify(await list()),kept=JSON.stringify(db.prepare('SELECT * FROM plays').all())
assert(!/[a-f0-9]{16}/.test(out));for(const v of [one,two,vega.token])assert(!kept.includes(v))
for(const bad of [{},{visitor:'x',place:'solo'},{visitor:one,place:'moon'},{visitor:one,place:'solo',token:'x'}])assert.equal((await send(bad)).status,400)
assert.equal((await send({visitor:one,place:'solo'},{'sec-fetch-site':'cross-site'})).status,403)
// An AI agent is marked for everybody, whether it says so, is known, or only
// has its browser steered by a program. Whom it works for stays with the owner.
const visit=async(visitor,body={},headers={},cf={})=>{
 const req=new Request('https://test.local/api/play',{method:'POST',headers:{'content-type':'application/json',...headers},body:JSON.stringify({visitor,place:'solo',...body})})
 Object.defineProperty(req,'cf',{value:cf});const r=await plays(req,DB,schemas,now);assert.equal(r.status,200)
}
const chrome='Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36'
now+=86400000
const mountain={country:'US',region:'Colorado',city:'Boulder',asOrganization:'Peak Fiber'}
await visit('a'.repeat(32),{agent:'Claude <b>',helps:'Dana',source:'example.org'},{'user-agent':chrome,'cf-connecting-ip':'203.0.113.9'},mountain)
await visit('b'.repeat(32),{place:'world'},{'user-agent':chrome,'signature-agent':'"https://chatgpt.com"'})
await visit('c'.repeat(32),{auto:true,place:'crew'},{'user-agent':chrome})
await visit('d'.repeat(32),{source:'not a host/x'},{'user-agent':chrome},{country:'<x>',city:7})
const everyone=await list(),tag=p=>[p.agent,p.auto]
assert.deepEqual([everyone.count,everyone.alone],[4,2])
assert.deepEqual(everyone.playing.map(tag).map(String).sort(),['Claude b,','ChatGPT,',',true',','].sort())
assert(!('owner' in everyone)&&!('visitors' in everyone))
for(const word of ['Dana','example.org','Boulder','Colorado','Peak','Mac'])assert(!JSON.stringify(everyone).includes(word),word)
// Only the key of a linked computer opens the list of visitors.
const look=async key=>(await plays(new Request('https://test.local/api/play',{headers:{authorization:'Bearer '+key}}),DB,schemas,now)).json()
const key='e'.repeat(32),{createHash}=await import('node:crypto')
assert(!(await look(key)).visitors)
db.prepare('INSERT INTO fix_devices(token,seen) VALUES(?,?)').run(createHash('sha256').update(key).digest('hex'),now)
const mine=await look(key),claude=mine.visitors.find(p=>p.agent==='Claude b')
assert(mine.owner);assert.equal(mine.visitors.length,mine.players)
assert.deepEqual([claude.how,claude.helps,claude.source,claude.country,claude.region,claude.city,claude.network,claude.device],['said','Dana','example.org','US','Colorado','Boulder','Peak Fiber','Chrome on Mac'])
assert(!JSON.stringify(db.prepare('SELECT * FROM visits').all()).includes('203.0.113'))
const plain=mine.visitors.find(p=>!p.how&&p.now);assert(!plain.source&&!plain.country&&!plain.city)
// The same facts again write nothing. A visit without a source keeps the first
// one, and an agent that leaves the browser to a person takes its mark along.
const writes=()=>db.prepare('SELECT total_changes() AS n').get().n
now+=60000;let was=writes()
await visit('a'.repeat(32),{agent:'Claude <b>',helps:'Dana'},{'user-agent':chrome},mountain)
assert.equal(writes()-was,1,'only the clock is written')
await visit('a'.repeat(32),{},{'user-agent':chrome},mountain)
const after=(await look(key)).visitors.find(p=>p.city==='Boulder')
assert.equal(after.source,'example.org');assert(!after.how&&!after.agent&&!after.helps)
// Signing in leaves no second row behind.
await visit('a'.repeat(32),{token:vega.token},{'user-agent':chrome},mountain)
assert.equal(db.prepare('SELECT count(*) AS n FROM visits WHERE id NOT IN (SELECT id FROM plays)').get().n,0)
assert.equal(callsign('00ab'+'0'.repeat(60)),'Vega AB')
console.log('Play time: counts by the clock, skips breaks, follows a sign-in, marks AI agents, keeps visitor details for the owner')
