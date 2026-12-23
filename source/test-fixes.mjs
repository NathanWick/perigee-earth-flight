// Fix requests from the game against the built Worker: who may send, what is
// delivered, what a lost delivery does and how an answer comes back.
import {DatabaseSync} from 'node:sqlite'
import assert from 'node:assert/strict'
import worker from '../dist/server/index.js'
const db=new DatabaseSync(':memory:')
const DB={
 prepare(q){return {bind(...v){return {run:async()=>({results:db.prepare(q).all(...v)})}}}},
 async batch(list){const out=[];for(const q of list)out.push(await q.run());return out}
}
const env={DB,CLAUDE_FIRE_URL:'https://fire.test/go',CLAUDE_FIRE_TOKEN:'fire-secret',FIX_PASSWORD:'Correct Horse Battery'}
const fired=[];let up=true
globalThis.fetch=async(url,init)=>{
 assert.equal(url,env.CLAUDE_FIRE_URL);assert.equal(init.headers.authorization,'Bearer fire-secret')
 fired.push(JSON.parse(init.body).text);return new Response('{}',{status:up?200:503})
}
const post=(msg,headers={},e=env)=>worker.fetch(new Request('https://test.local/api/fix',{method:'POST',headers:{'content-type':'application/json',...headers},body:JSON.stringify(msg)}),e)
const ok=async msg=>{const r=await post(msg);assert.equal(r.status,200,await r.clone().text());return r.json()}
const fails=async(status,msg,...rest)=>assert.equal((await post(msg,...rest)).status,status,JSON.stringify(msg))
const id=n=>String(n).padStart(32,'0')

// Off until both secrets exist, and with a password too short to resist guessing.
await fails(503,{action:'link',password:'x'},{},{DB})
await fails(503,{action:'link',password:'short'},{},{...env,FIX_PASSWORD:'short'})
await fails(403,{action:'link',password:env.FIX_PASSWORD},{'sec-fetch-site':'cross-site'})
await fails(401,{action:'link',password:'wrong password'})
await fails(401,{action:'link'})
const {token}=await ok({action:'link',password:'CORRECT HORSE  BATTERY'})
assert(!JSON.stringify(db.prepare('SELECT * FROM fix_devices').all()).includes(token))

await fails(401,{action:'list'})
await fails(401,{action:'send',token:id(9),note:id(1),text:'hi'})
await fails(400,{action:'send',token,note:id(1),text:'   '})
await fails(400,{action:'send',token,note:id(1),text:'hi',picture:'<svg>'})
await fails(404,{action:'send',token,note:id(1),ask:id(8),text:'hi'})
assert.equal(fired.length,0)

const first=await ok({action:'send',token,note:id(1),text:'The bridge floats',picture:'QUJD',detail:{place:'Juniper City',build:'234',errors:[]}})
assert.deepEqual(first,{ask:id(1),delivered:true})
assert.equal(fired.length,1)
assert.match(fired[0],/a new request\. Nathan wrote:\nThe bridge floats\n/);assert.match(fired[0],/Juniper City\. Build: 234/)
// Repeating the same note after a lost response sends nothing twice.
assert.equal((await ok({action:'send',token,note:id(1),text:'The bridge floats'})).delivered,true)
assert.equal(fired.length,1)

const link=fired[0].match(/https:\S+/)[0],key=new URL(link).searchParams.get('key')
const get=u=>worker.fetch(new Request(u),env)
const seen=await (await get(link)).json()
assert.equal(seen.notes[0].text,'The bridge floats');assert.equal(seen.detail.place,'Juniper City')
const image=await get(seen.picture);assert.equal(image.headers.get('content-type'),'image/jpeg');assert.equal(await image.text(),'ABC')
assert.equal((await get(link.replace(key,id(3)))).status,403)
assert(!JSON.stringify(db.prepare('SELECT * FROM fix_asks').all()).includes(key))

// Only the holder of the request's own link can answer, and not other requests.
await fails(403,{action:'answer',id:id(1),key:id(4),state:'live',text:'x'})
await fails(400,{action:'answer',id:id(1),key,state:'nonsense',text:'x'})
await ok({action:'answer',id:id(1),key,state:'question',text:'Which bridge?'})
let {asks}=await ok({action:'list',token})
assert.equal(asks[0].state,'question');assert.deepEqual(asks[0].notes.map(n=>[n.claude,n.text]),[[false,'The bridge floats'],[true,'Which bridge?']])

// A reply while Claude is unreachable is kept and retried, at most once a minute.
up=false
assert.equal((await ok({action:'send',token,note:id(2),ask:id(1),text:'The stone one'})).delivered,false)
await ok({action:'list',token});assert.equal(fired.length,2)
up=true;db.exec('UPDATE fix_notes SET tried=tried-61000')
;({asks}=await ok({action:'list',token}))
assert.equal(fired.length,3);assert.match(fired[2],/a reply on an earlier request/)
assert.equal(asks[0].state,'sent');assert(asks[0].notes.every(n=>n.sent))
await ok({action:'list',token});assert.equal(fired.length,3)
await ok({action:'send',token,note:id(5),text:'Another'})
const other=new URL(fired[3].match(/https:\S+/)[0]).searchParams
assert.equal((await post({action:'answer',id:other.get('id'),key,state:'live',text:'x'})).status,403)

for(let i=0;i<22;i++)await ok({action:'send',token,note:id(100+i),text:'n'})
await fails(429,{action:'send',token,note:id(200),text:'too many'})
await ok({action:'unlink',token});await fails(401,{action:'list',token})
for(let i=0;i<10;i++)await post({action:'link',password:'guess'})
await fails(429,{action:'link',password:env.FIX_PASSWORD})
console.log('fix requests ok')
