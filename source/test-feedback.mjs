// Feedback from players against the built Worker: anyone can send, only the
// owner's linked computer can read, and nothing a player sends starts work.
import {DatabaseSync} from 'node:sqlite'
import assert from 'node:assert/strict'
import worker from '../dist/server/index.js'
const db=new DatabaseSync(':memory:')
const DB={
 prepare(q){return {bind(...v){return {run:async()=>({results:db.prepare(q).all(...v)})}}}},
 async batch(list){const out=[];for(const q of list)out.push(await q.run());return out}
}
const env={DB,CLAUDE_FIRE_URL:'https://fire.test/go',CLAUDE_FIRE_TOKEN:'fire-secret',FIX_PASSWORD:'Correct Horse Battery'}
globalThis.fetch=async()=>{throw Error('feedback must stay on this server')}
const to=path=>(msg,headers={})=>worker.fetch(new Request('https://test.local'+path,{method:'POST',headers:{'content-type':'application/json','cf-connecting-ip':'10.0.0.1',...headers},body:JSON.stringify(msg)}),env)
const post=to('/api/feedback'),id=n=>String(n).padStart(32,'0')
const ok=async(msg,...rest)=>{const r=await post(msg,...rest);assert.equal(r.status,200,await r.clone().text());return r.json()}
const fails=async(status,msg,...rest)=>assert.equal((await post(msg,...rest)).status,status,JSON.stringify(msg).slice(0,200))

await fails(403,{action:'send',note:id(1),text:'hi'},{'sec-fetch-site':'cross-site'})
await fails(400,{action:'send',note:'1',text:'hi'})
await fails(400,{action:'send',note:id(1),text:'  '})
await fails(400,{action:'send',note:id(1),text:'hi',picture:'<svg>'})
await fails(400,{action:'send',note:id(1),text:'hi',detail:{a:'x'.repeat(10001)}})
await fails(413,{action:'send',note:id(1),text:'hi',picture:'A'.repeat(600000)})

const first={action:'send',note:id(1),text:'The boat is <b>fun</b>',picture:'QUJD',detail:{place:'Juniper City',build:'424'},visitor:id(77)}
await ok(first);await ok(first)
const player=await (await to('/api/player')({action:'enter',name:'Robin',create:true})).json()
await ok({action:'send',note:id(2),text:'More boats',player:player.token})

// Nobody but the owner reads it, a signed-in player neither.
for(const token of [undefined,id(5),player.token])for(const action of ['list','picture','drop'])await fails(401,{action,token,note:id(1)})
const {token}=await (await to('/api/fix')({action:'link',password:env.FIX_PASSWORD})).json()
const {feedback,count}=await ok({action:'list',token})
assert.equal(count,2)
assert.deepEqual(feedback.map(f=>[f.from,f.guest,f.text,f.picture]),[['Robin',false,'More boats',false],[feedback[1].from,true,'The boat is <b>fun</b>',true]])
assert.match(feedback[1].from,/^[A-Z][a-z]+ [0-9A-F]{2}$/);assert.equal(feedback[1].detail.place,'Juniper City')
assert.equal((await ok({action:'picture',token,note:id(1)})).data,'QUJD')
const kept=JSON.stringify(db.prepare('SELECT * FROM feedback').all())
for(const secret of ['10.0.0.1',id(77),player.token])assert(!kept.includes(secret),'nothing that leads back to a guest')
// It never shows up among the requests that Claude works on.
assert.deepEqual((await (await to('/api/fix')({action:'list',token})).json()).asks,[])

await ok({action:'drop',token,note:id(1)})
await fails(404,{action:'picture',token,note:id(1)})
assert.deepEqual((await ok({action:'list',token})).feedback.map(f=>f.note),[id(2)])
assert.deepEqual((await ok({action:'list',token,before:feedback[0].seq})).feedback,[])

// One address has a limit for the day, and others can still write.
for(let i=0;i<14;i++)await ok({action:'send',note:id(100+i),text:'n'})
await fails(429,{action:'send',note:id(200),text:'too many'})
await ok({action:'send',note:id(201),text:'me too'},{'cf-connecting-ip':'10.0.0.2'})
// Only the newest pictures stay.
db.exec("WITH RECURSIVE c(i) AS (SELECT 1 UNION ALL SELECT i+1 FROM c WHERE i<320) INSERT INTO feedback_pictures SELECT 'x'||i,"+Date.now()+"-i,'QQ' FROM c")
await ok({action:'send',note:id(202),text:'pic',picture:'QUJD'},{'cf-connecting-ip':'10.0.0.2'})
assert.equal(db.prepare('SELECT count(*) AS n FROM feedback_pictures').get().n,300)
assert.equal((await ok({action:'picture',token,note:id(202)})).data,'QUJD')
db.exec("WITH RECURSIVE c(i) AS (SELECT 1 UNION ALL SELECT i+1 FROM c WHERE i<2000) INSERT INTO feedback(note,stamp,mark,player,guest,text,detail) SELECT 'y'||i,1,'','','','t','{}' FROM c")
await fails(503,{action:'send',note:id(203),text:'full'},{'cf-connecting-ip':'10.0.0.3'})
console.log('feedback ok')
