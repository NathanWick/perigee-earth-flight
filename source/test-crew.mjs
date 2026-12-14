import {DatabaseSync} from 'node:sqlite'
import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
import worker from '../dist/server/index.js'
const db=new DatabaseSync(':memory:')
db.exec(read('drizzle/0000_expeditions.sql','utf8'))
const env={DB:{
 prepare(q){return {bind(...params){let st=db.prepare(q);return {run(){return {results:st.all(...params)}}}}}},
 batch(list){return list.map(q=>q.run())}
}}
const index=await worker.fetch(new Request('https://test.local/'),env)
const html=await index.text()
assert(html.includes('coop.js')&&html.includes('universe.js'))
for(let match of html.matchAll(/(?:src|href)="\.\/([^"]+)"/g))assert(read('dist/client/'+match[1].split('?')[0]).length)
const room='1'.repeat(32),alice='a'.repeat(32),bob='b'.repeat(32)
const go=async(pilot,latitude,seen,opts={})=>{
 const r=await worker.fetch(new Request('https://test.local/api/crew',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({room,pilot,seen,state:[0,latitude,0,0,0,2,0,0,0,0,0,-1,0,0,0,0,0],...opts})}),env)
 assert.equal(r.status,200)
 return r.json()
}
assert.equal((await go(alice,.1,3)).peers.length,0)
let b=await go(bob,.2,4)
assert.equal(b.peers[0].state[1],.1)
assert.equal(b.seen,7)
assert.equal((await go(alice,.3,0)).peers[0].state[1],.2)
assert.equal((await go(bob,.4,0)).peers[0].state[1],.3)
assert.equal((await go('c'.repeat(32),.6,0,{room:'2'.repeat(32)})).peers.length,0)
await go(bob,0,0,{leave:true})
assert.equal((await go(alice,.45,0)).peers.length,0)
console.log('Worker /, assets, online join, bidirectional movement, survey merge, room isolation and leave passed')
