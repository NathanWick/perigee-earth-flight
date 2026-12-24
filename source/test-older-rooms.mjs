// A room that is older than the full-size city keeps its builds. The city
// takes its second site there, for every visitor alike. Runs the real server
// code over a real database, and the game's own journal.
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync as read} from 'node:fs'
import {m,cityFixture} from './city-fixture.mjs'
import {sync} from '../worker/session.js'
const sqlite=new DatabaseSync(':memory:')
for(const f of ['0000_expeditions','0001_terrain','0002_terrain_time'])sqlite.exec(read('drizzle/'+f+'.sql','utf8').replaceAll('--> statement-breakpoint',''))
const db={
 prepare:q=>({bind:(...v)=>({run:async()=>({results:sqlite.prepare(q).all(...v)})})}),
 batch:async list=>{const out=[];for(const q of list)out.push(await q.run());return out}
}
const hex=n=>n.toString(16).padStart(32,'0'),opened=Date.UTC(2026,11,23,10,45)
let edits=0
const old=opened-86400000,later=opened+60000
const put=(room,stamp,...op)=>{const id=hex(++edits);sqlite.prepare('INSERT INTO terrain(room,author,token,op,cost,stamp) VALUES(?,?,?,?,1,?)').run(room,hex(9),id,JSON.stringify([id,...op]),stamp)}
const roomKey=(n,mark='9')=>'0123456789ab4000'+mark+n.toString(16).padStart(15,'0')
async function pull({forge},room){
 for(let i=0;i<20;i++){
  const {after,author,edits}=forge.payload(),state=Array(17).fill(0)
  const res=await sync(new Request('https://test.local/',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({room,pilot:hex(7),state,after,author,edits})}),db,later+1000)
  assert.equal(res.status,200)
  const data=await res.json();forge.receive(data)
  if(data.edits.length<512)return data
 }
}
const game=cityFixture(),{forge,civic}=game,city=civic.city
const [x,y]=city.square.map(Math.round),south=()=>city.centre[1]<-9000
const visit=async key=>{forge.world(key);return pull(game,key)}
const stands=(a,b,z)=>assert.equal(m.solidAt(a,b,z),4,'the old build at '+[a,b,z])

// Three blocks on the old ground, exactly where Clock Square would go.
forge.world(roomKey(1));forge.world('')
const wild=Math.ceil(m.terrainLevel(x,y))
for(let i=0;i<3;i++)put(roomKey(1),old,x,y,70+i,4)
await visit(roomKey(1))
assert(south(),'the city stands on an older build')
for(let i=0;i<3;i++)stands(x,y,70+i)
assert(!city.inside(x,y)&&civic.dragon.y<-9000&&m.dragonHere())
assert(Math.abs(m.terrainLevel(x,y)-city.grade)>.01||wild!==62,'ground not restored')
assert.equal(sqlite.prepare('SELECT count(*) n FROM terrain WHERE room=?').get(roomKey(1)).n,3,'journal unchanged')
// The solo world, then the room again: same answer each time.
forge.world('');assert(!south())
await visit(roomKey(1));assert(south());stands(x,y,71)
// An empty room, a build elsewhere and edits made in the finished city
// leave it on the first site.
await visit(roomKey(2));assert(!south())
put(roomKey(3),old,-400,-400,40,4);put(roomKey(3),later,x+4,y,64,4)
await visit(roomKey(3));assert(!south());stands(x+4,y,64)
// The old build may be on a later page of a long journal.
for(let i=0;i<600;i++)put(roomKey(4),old,-300-i%30,-300-(i/30|0),40,4)
put(roomKey(4),old,x-9,y+5,70,4);put(roomKey(4),later,x,y,75,4)
const last=await visit(roomKey(4));assert(south());stands(x-9,y+5,70);assert.equal(last.early,89)
// Timber counts at the place where it lies. Its identity does not.
const beam=Math.round(70*100)*16777216+(20<<16)+300
for(const [n,op,moved] of [
 [5,[Math.round(x*100),Math.round(y*100),beam,63],true],
 [6,[(x*100)*512+90,(y*100)*256+90,beam,233],true],
 [7,[0,0,[4,11,300,24,0,x*1000,y*1000,70000,0,0,0],234],true],
 [8,[498226683,1808549920,[3,x*1000,y*1000,70000,0,0,0,1000],234],true],
 [9,[498226683,1808549920,[7,x*1000,y*1000,70000,0,0,0,2],234],true],
 [10,[x*100,y*100,70*100*65536,60],true],
 [11,[x-3000,y,[4,900,600,x,y],49],true],
 [12,[-364,-402,40,4],false],
 [13,[x,y,1,50],false],
 [14,[x*1000,y*1000,[0],235],false]
]){put(roomKey(n),old,...op);await visit(roomKey(n));assert.equal(south(),moved,'edit '+JSON.stringify(op))}
// New rooms carry their host's choice in the key, whatever is built later.
put(roomKey(1,'c'),later,x,y,70,4)
await visit(roomKey(1,'c'));assert(!south())
await visit(roomKey(1,'d'));assert(south())
await visit(roomKey(1,'e'));assert(south())
await visit(roomKey(1,'7'));assert(!south())
// The public world is older than the city too, and says which edits came
// before the towns.
const open='6e6d63776f72a0000000000000000001'
await visit(open);assert(!south())
put(open,old,x,y,70,4);put(open,later,x+4,y,70,4);put(open,Date.UTC(2027,0,5),x+5,y,70,4)
const page=await visit(open);assert(south(),'the public world keeps its builds');assert.equal(page.early,1);assert.equal(page.prior,2)
// A solo world that moved its city invites friends to the same place.
const host=cityFixture(),saves=new Map();globalThis.worldVault={getItem:k=>saves.get(k)??null,setItem:(k,v)=>saves.set(k,v)}
host.civic.install({...m},[['a',x,y,70,4]]);assert.equal(saves.get('perigee.cityLot'),'1')
const invite=host.civic.invite(roomKey(20))
assert.equal(invite[16],'d');assert(/^[a-f0-9]{32}$/.test(invite))
host.civic.sync(invite);assert(host.civic.city.centre[1]<-9000)
delete globalThis.worldVault
console.log('Older rooms keep their builds clear of the city. '+edits+' edits through the server')
