// Who is playing and for how long, against the real tables.
import {DatabaseSync} from 'node:sqlite'
import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
import {plays,callsign} from '../worker/plays.js'
import {players} from '../worker/players.js'
const db=new DatabaseSync(':memory:'),names=read('drizzle/0003_players.sql','utf8'),table=read('drizzle/0005_play_time.sql','utf8')
const DB={prepare(q){return {bind(...v){return {run:async()=>({results:db.prepare(q).all(...v)})}}}},async batch(list){const out=[];for(const q of list)out.push(await q.run());return out}}
let now=Date.UTC(2027,0,1)
const send=(body,headers={})=>plays(new Request('https://test.local/api/play',{method:'POST',headers:{'content-type':'application/json',...headers},body:JSON.stringify(body)}),DB,[names,table],now)
const beat=async body=>{const r=await send(body);assert.equal(r.status,200,await r.clone().text());return r.json()}
const list=async()=>(await plays(new Request('https://test.local/api/play'),DB,[names,table],now)).json()
const account=async msg=>(await players(new Request('https://test.local/api/player',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(msg)}),DB,names,now)).json()
const one='1'.repeat(32),two='2'.repeat(32)
assert.deepEqual(await list(),{playing:[],count:0,top:[],recent:[],players:0,seconds:0,since:null})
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
assert.equal(callsign('00ab'+'0'.repeat(60)),'Vega AB')
console.log('Play time: counts by the clock, skips breaks, follows a sign-in')
