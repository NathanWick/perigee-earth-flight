// What a player builds weathers from the day it was made. The look follows the
// date and the save alone, and nothing built ever wears away. Rivers move only
// in worlds that started out that way.
import assert from 'node:assert/strict'
const store=new Map()
globalThis.worldVault={current:{streams:1,runtime:{garden:{days:4000}}},getItem:k=>store.get(k)??null,setItem:(k,v)=>void store.set(k,String(v))}
const old='a'.repeat(32)
// A log placed before dates were kept, at chart metres 20 east, 300 north.
const log=(x,y,z)=>[x*100*512,y*100*256+90,Math.round(z*100)*16777216+(18<<16)+300]
store.set('pg10:solo',JSON.stringify([[old,...log(20,300,40),233]]))
const {game,wasm:m}=await import('./timber-fixture.mjs')
const forge=game.forge,pieces=()=>[...game.kit.beams.values()]
const marks=()=>JSON.parse(store.get('perigee.built')).marks
assert.deepEqual(marks(),[[old,4000]],'older builds count as new on the day of the update')
assert.deepEqual(pieces().map(t=>t.born),[4000])
const place=(x,day)=>{forge.redate(day);assert(forge.campEdit(...log(x,300,40),233))}
place(23,4010);assert.equal(marks().length,1,'one mark a month at most')
place(26,4100);place(29,4110);place(32,9000)
const born=()=>pieces().map(t=>t.born)
assert.deepEqual(born(),[4000,4000,4100,4100,9000])
// Opening the save again gives the same days.
const again=()=>{forge.world('');return born()}
assert.deepEqual(again(),[4000,4000,4100,4100,9000])
// Cutting a piece keeps its age. A copy of it is new.
forge.redate(20000)
const first=pieces()[0]
assert(forge.campEdit(...first.ids,150,232))
const halves=pieces().filter(t=>t.stage===3&&t.cm===150)
assert.equal(halves.length,2);assert(halves.every(t=>t.born===4000))
assert.equal(pieces().filter(t=>t.stage===3).length,6,'nothing disappears with age')
// Age changes the colour of a beam and never its shape.
const c=new Float32Array(m.memory.buffer,m.config(),256)
const p=new Float32Array(m.memory.buffer,m.stemData(),16),d=new Float32Array(m.memory.buffer,m.stemDays(),2)
const x=20,y=300,z=m.elevation(x,y)+3
c.set([1,-.6,0,.8,1,0,-.6,0,.8,0],170);c.set([x,y-5,z,1,0,0,1.2,1,0,0,0,0,1,0,1,0,0]);c[20]=1;c[21]=m.elevation(x,y-5)
function beam(birth,day){
 m.natureDate(day)
 const shot=n=>{m.stemSize(n,1);m.render(320,180,0,0);return [m.triangles(),new Uint8Array(m.memory.buffer,m.framebuffer(),320*180*4).slice()]}
 p.fill(0);p.set([x-2,y,z,x+2,y,z,.3,0x673822,4]);d.set([birth,5])
 const [a,bare]=shot(0),[b,view]=shot(1)
 let n=0,red=0,blue=0
 for(let i=0;i<view.length;i+=4)if(view[i]!==bare[i]||view[i+1]!==bare[i+1]){n++;red+=view[i];blue+=view[i+2]}
 return {faces:b-a,n,warmth:(red-blue)/n}
}
const young=beam(100000,100000),aged=beam(60000,100000)
assert(young.n>300);assert.equal(aged.faces,young.faces)
assert(Math.abs(aged.n-young.n)<young.n*.1,'the same outline')
assert(aged.warmth<young.warmth*.7,'a century of weather takes the warmth out: '+aged.warmth+' of '+young.warmth)
// The save carries the marks and the river setting, and refuses broken ones.
const {readFileSync}=await import('node:fs'),{webcrypto}=await import('node:crypto')
delete globalThis.worldVault
const create=Function(readFileSync('public/world-vault.js','utf8')+';return openWorldVault')()
const memory=()=>{const s=new Map();return {setItem:(k,v)=>s.set(k,String(v)),getItem:k=>s.get(k)??null,get length(){return s.size},key:i=>[...s.keys()][i]}}
const fresh=create({crypto:webcrypto,localStorage:memory(),sessionStorage:memory()});await fresh.open()
assert.equal(fresh.getItem('perigee.rivers'),'1','a first world starts with moving rivers')
const env={crypto:webcrypto,localStorage:memory(),sessionStorage:memory()}
env.localStorage.setItem('pg10:solo',store.get('pg10:solo'))
const kept=create(env);await kept.open()
assert.equal(kept.getItem('perigee.rivers'),null,'an existing world keeps its rivers')
const file=built=>fresh.portable({...fresh.current,entries:{'perigee.rivers':'1','perigee.built':JSON.stringify(built)}})
assert.equal(fresh.unpack(file({marks:[[old,4000]]})).entries['perigee.built'],'{"marks":[["'+old+'",4000]]}')
for(const bad of [{marks:[[old,-1]]},{marks:[['x',4]]},{}])assert.throws(()=>fresh.unpack(file(bad)))
console.log('Builds remember their day, and only new worlds have moving rivers')
