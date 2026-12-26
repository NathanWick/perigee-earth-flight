// Fire goes by what a thing is made of: wooden houses, benches and bushes burn,
// stone and steel don't. One fire takes a few houses and never a whole town.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {m,cityFixture} from './city-fixture.mjs'
m.seedPark()
const lib=cityFixture(true),{forge,collapse}=lib
globalThis.atmosphere={wind:()=>[6,2],rain:()=>0}
let near=()=>false
const wildfire=Function('alpine','forge','fieldcraft','room','notify',readFileSync('public/wildfire.js','utf8')+';return globalThis.wildfire')(
 {hydro:()=>m,local:lib.local,notice:m.noticeWait},forge,{timberNear:(...a)=>near(...a)},'',()=>{})
const actor={rain:0}
const run=(step=.25,limit=900)=>{let t=0;for(;wildfire.active&&t<limit;t+=step)wildfire.step(actor,step);return t}
const jump=()=>{while(wildfire.active)wildfire.step(actor,3600,true)}
const edits=(...k)=>forge.history().map(e=>e.op).filter(op=>k.includes(op[4]))
const houses=()=>Array.from({length:1024},(_,i)=>collapse.house(i)).filter(b=>b&&!b.kind.thick)
const clear=()=>{while(forge.history().length){const n=forge.history().length;forge.undo('remove');if(forge.history().length===n)forge.undo();if(forge.history().length===n)break}}

const all=houses(),wood=all.filter(b=>kinds.materials[b.kind.material].burns),stone=all.filter(b=>!wood.includes(b))
console.log(all.length+' houses, '+wood.length+' of wood')
assert(wood.length>5&&stone.length>5)
let burnt=0,most=0
for(const b of wood.slice(0,12)){
 if(collapse.house(b.house).lost)continue
 const was=houses().filter(q=>q.lost).length,n=edits(236).length
 const f=wildfire.ignite(b.x,b.y,{power:1,reach:140,spot:0})
 assert(f,'a spark takes on '+b.kind.name)
 run()
 assert(collapse.house(b.house).lost,b.kind.name+' at '+[b.x,b.y].map(Math.round)+' burnt down')
 const lost=houses().filter(q=>q.lost).length-was
 assert(lost<=3,'a few houses: '+lost);assert.equal(edits(236).length-n,lost,'one entry each')
 assert.equal(m.regionCover(b.x,b.y),2,'the ground under it is black')
 burnt+=lost;most=Math.max(most,lost)
}
for(const {length,3:v} of edits(236)){assert.equal(length,5);assert.equal(v,0)}
const lost=()=>houses().filter(b=>b.lost).map(b=>b.house).join(),was=lost()
forge.resetExperiment();assert.equal(lost(),was,'the world remembers')
console.log(burnt+' burnt down, up to '+most+' in one fire, '+edits(48).length+' scorched places')

// Stone doesn't care.
for(const b of stone.slice(0,6)){
 assert(!things.fuel(b.x,b.y,.5).some(o=>o.house===b.house))
 if(wildfire.ignite(b.x,b.y,{power:1,reach:60,spot:0,called:true}))run()
 assert(!collapse.house(b.house).lost,'stone stands')
}
// A street: bushes and benches go, cars and lamps stay.
const city=lib.civic.city,benches=[]
for(let j=0;j<city.rows;j+=2)for(let i=0;i<city.columns;i+=2)benches.push(...city.things(i,j).filter(t=>kinds.street[t.what].id==='bench'))
let spot,best=0
for(const t of benches){const list=things.fuel(t.cx,t.cy,20);if(list.length>best){best=list.length;spot=list.find(o=>o.thing?.x===t.x&&o.thing.y===t.y)}}
assert(spot,'a bench with bushes about it')
const before=collapse.nearby(spot.x,spot.y,60).filter(t=>t.state<0)
assert(wildfire.ignite(spot.x,spot.y,{power:1,reach:140,spot:0}));const time=run()
const after=collapse.nearby(spot.x,spot.y,60).filter(t=>t.state<0),key=t=>t.x+','+t.y,left=new Set(after.map(key)),gone=before.filter(t=>!left.has(key(t)))
assert(gone.some(t=>key(t)===key(spot.thing)),'the bench is gone')
assert(gone.every(t=>kinds.materials[kinds.street[t.what].material].burns),'only what burns')
assert(gone.length<=40)
console.log(gone.length+' of '+before.length+' street things burnt in '+Math.round(time)+' s')
// A hedge along the houses carries it on, up to the limit.
const bushes=[];for(let i=3;i<city.columns;i+=3)bushes.push(...city.things(i,4).filter(t=>kinds.street[t.what].id==='bush'&&t.state<0))
let far=0
for(const t of bushes.filter((_,i)=>i%Math.ceil(bushes.length/8)===0)){
 const n=edits(237).length;wildfire.ignite(t.cx,t.cy,{power:1,reach:140,spot:0});run()
 const lost=edits(237).length-n;assert(lost>=1&&lost<=40,'bushes '+lost);far=Math.max(far,lost)
}
console.log('Up to '+far+' bushes in one fire')
// Rain, and a firebreak of the player's own wood.
actor.rain=1;assert.equal(wildfire.ignite(wood.at(-1).x,wood.at(-1).y,{power:1}),null);actor.rain=0
near=()=>true;const last=wood.findLast(b=>!collapse.house(b.house).lost);wildfire.ignite(last.x,last.y,{power:1,spot:0});run();assert(!collapse.house(last.house).lost);near=()=>false
// Skipped time burns the same houses as watched time.
clear();assert.equal(edits(236).length,0)
const start=wood[4],watch=skip=>{wildfire.ignite(start.x,start.y,{power:2,reach:140,seed:5});skip?jump():run();const r=lost();clear();return r}
const seen=watch(false);assert(seen);assert.equal(watch(true),seen)
console.log('Skipped and watched burn the same houses')
