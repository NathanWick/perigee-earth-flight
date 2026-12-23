import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import {sync} from '../worker/session.js'
import {game,frame,wasm as m,data,restore} from './timber-fixture.mjs'
// Every tool walks the same tidy steps, and each size reaches the ground,
// the save and the shared-world check at the width shown on screen.
const vault=Function(readFileSync('public/world-vault.js','utf8')+';return openWorldVault({})')()
let f=game.forge
const small=[1,2,3,4,5,6,7,8,10]
for(const kind of ['fill','brush'])assert.deepEqual(f.sizes(kind).slice(0,9),small)
assert.deepEqual(f.sizes('clear'),[0,...small])
for(const kind of ['dig','trench','fill','brush'])for(const old of [1,2,3,6,10,25,60,150,350,800,2000,5000,12000])assert(f.sizes(kind).includes(old),old+' m is still there')
f.sizeSteps.reduce((a,b)=>{assert(b>a&&(b<=8||b/a<1.34),[a,b].join());return b})
// One radius for every tool. Clear waits on One until a size is chosen.
const all=()=>['dig','trench','fill','brush','clear'].map(f.sizeOf)
assert.deepEqual(all(),[3,3,3,3,0])
f.resize(1,'trench');assert.deepEqual(all(),[4,4,4,4,4])
for(let i=0;i<5;i++)f.resize(1,'brush')
assert.deepEqual(all(),[10,10,10,10,10])
for(let i=0;i<4;i++)f.resize(1,'dig')
assert.deepEqual(all(),[20,20,20,20,10],'Clear stops at 10 m and leaves the rest alone')
f.resize(1,'clear');assert.deepEqual(all(),[20,20,20,20,10],'nothing larger to choose')
f.resize(-1,'clear');assert.deepEqual(all(),[8,8,8,8,8])
for(let i=0;i<20;i++)f.resize(-1,'clear')
assert.deepEqual(all(),[1,1,1,1,0],'One object leaves the shared size alone')
f.resize(-1,'dig');assert.deepEqual(all(),[.5,.5,1,1,1],'only bores and trenches go to 1 m across')
// A shared world has smaller limits. The choice survives a visit.
for(let i=0;i<20;i++)f.resize(1,'fill')
const wide=f.sizeOf('fill');assert(wide>10)
f.world('3'.repeat(32));assert.deepEqual(all(),[10,5,10,10,10]);f.world('');assert.equal(f.sizeOf('fill'),wide)
const set=(get,step,r)=>{for(let i=0;i<99&&get()!==r;i++)step(Math.sign(r-get()));assert.equal(get(),r)}
const written=[]
const last=()=>JSON.parse(data.get('pg10:solo')).at(-1)
function reset(){m.resetWorld();restore(new Map());game.at(0,-38);Object.assign(game.s,{feet:0,tilt:1.1,yaw:0,wings:true,jump:8});frame();f=game.forge}
// Metres from the centre to the last changed node, straight along x.
function reach(x,y,before){let n=-1;for(let i=0;i<=14;i++)if(Math.abs(m.soilChange(x+i,y)-before[i])>1e-5)n=i;return n+1}
const row=(x,y)=>Array.from({length:15},(_,i)=>m.soilChange(x+i,y))
for(const r of small)for(const tool of ['laser Dig','laser Fill','shovel Dig','shovel Fill','shovel Level']){
 reset()
 const laser=tool.startsWith('laser'),mode=tool.split(' ')[1]
 const kind=laser?mode.toLowerCase():'brush'
 set(()=>f.sizeOf(kind),d=>f.resize(d,kind),r)
 if(mode==='Level'){const [u,v]=f.airPoint().hit;m.edit(u,v,30,44)}
 const [x,y]=f.airPoint().hit,before=row(x,y)
 if(laser){const t=f.beamTrace(mode);assert.equal(t.radius,r,JSON.stringify(t));assert(f.beamStroke(t))}
 else{if(mode==='Level')f.grade.choose(1);f.workShovel(mode,false)}
 const op=last(),wide=reach(op[1],op[2],before)
 assert.equal(op[1],x);assert.equal(op[2],y)
 assert.equal(wide,r,tool+' '+r+' m changed '+wide)
 assert.equal(f.strokeSize(op),r)
 written.push(op)
 // The same journal rebuilds the same ground.
 if(mode!=='Level'){
  const after=row(x,y),saved=new Map(data)
  m.resetWorld();restore(saved);assert.deepEqual(row(x,y),after)
 }
}
// Bores too, up close and far apart in size.
for(const w of small){
 m.resetWorld()
 assert.equal(m.digVolume(0,-203,2500000+[1,2,3,6,10,4,5,7,8].indexOf(w)*3000000-12000,34),w*w)
 written.push([w.toString(16).padStart(32,'a'),0,-203,2500000+[1,2,3,6,10,4,5,7,8].indexOf(w)*3000000-12000,34])
}
// A saved world file and a shared world both accept every size.
vault.unpack(vault.portable({name:'Sizes',entries:{'pg10:solo':JSON.stringify(written)}}))
const sqlite=new DatabaseSync(':memory:')
for(const f of ['0000_expeditions','0001_terrain','0002_terrain_time'])sqlite.exec(readFileSync('drizzle/'+f+'.sql','utf8').replaceAll('--> statement-breakpoint',''))
const db={
 prepare:q=>({bind:(...v)=>({run:async()=>({results:sqlite.prepare(q).all(...v)})})}),
 batch:async list=>{const out=[];for(const q of list)out.push(await q.run());return out}
}
const send=async(edits)=>(await sync(new Request('https://test.local/',{method:'POST',headers:{'content-type':'application/json'},
 body:JSON.stringify({room:'0123456789ab4000c000000000000001',pilot:'7'.repeat(32),state:Array(17).fill(0),after:0,author:'9'.repeat(32),edits})}),db,Date.UTC(2026,11,24))).status
for(let i=0;i<written.length;i+=20)assert.equal(await send(written.slice(i,i+20)),200)
assert.equal(sqlite.prepare('SELECT count(*) n FROM terrain').get().n,written.length)
assert.equal(await send([['b'.repeat(32),0,0,31000000,29]]),400)
// Old strokes keep the exact size they were saved with.
for(const [value,op,r] of [[0,20,3],[0,24,6],[0,25,10],[-100001,23,1],[-100002,20,2],[300,29,3],[300,31,10]]){
 reset();const before=row(0,0)
 assert(m.edit(0,0,value,op));assert.equal(reach(0,0,before),r);assert.equal(f.strokeSize(['',0,0,value,op]),r)
}
for(const [i,w] of [1,2,3,6,10].entries()){
 m.resetWorld()
 assert.equal(m.digVolume(0,-203,2500000+i*3000000-12000,34),w*w)
 assert.equal(f.rockWidth({value:2500000+i*3000000-12000}),w)
}
assert.equal(m.digVolume(0,-203,-12000,34),4)
assert.equal(m.edit(0,-203,31000000,34),0,'a size nobody has yet is refused')
assert.equal(m.edit(0,0,-100010,23)>0,true)
console.log('Small steps match on screen, in the ground, after a reload and beside older saves')
