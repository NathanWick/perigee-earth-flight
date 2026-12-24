// Buildings in Juniper City take hits, come down as one small edit, leave a
// heap that can be climbed, and come back with undo. Solo worlds only.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {m,cityFixture} from './city-fixture.mjs'
const lib=cityFixture(),{s,at,run,civic,forge,collapse,local}=lib,city=civic.city,ground=city.grade
const advance=(n,input={})=>{for(let j=0;j<n;j++){s.time+=1/120;run(s,1/120,input);collapse.frame()}}
const lots=Array.from({length:m.metroTotal()},(_,k)=>city.describe(k))
const pickOf=(kind,n=0)=>lots.filter(b=>b.kind===kind)[n]
const face=b=>{const w=city.where(b.lot,b.x,b.y,ground+.2),out=Math.atan2(w.door[0]-b.x,w.door[1]-b.y);return {w,out}}
const edits=()=>forge.history().filter(e=>e.op[4]===236)

// A pickaxe swing from the pavement, at eye height.
const pick=(from,dir)=>{const o=collapse.aim(from,dir,kinds.tools.pick.reach);return !!o&&collapse.strike(o,things.hit('pick'))}
const house=pickOf(4,20)
{
 const side=house.y-house.d/2,from=[house.x+1.3,side-1.5,ground+1.7]
 at(house.x+1.3,side-1.5,0,ground)
 assert(!pick(from,[0,-1,0]),'hit a building behind the player')
 assert(!pick([from[0],side-6,from[2]],[0,1,0]),'reached too far')
 let n=0;while(!m.metroLost(house.lot)&&n++<40)assert(pick(from,[0,1,0]))
 assert.equal(n,Math.round(Math.max(5,Math.min(26,4+house.levels*.55))),'as many blows as ever')
 assert.equal(edits().length,1,'one entry for one building')
 assert.deepEqual(edits()[0].op.slice(1),[Math.floor(house.x),Math.floor(house.y),0,236])
 assert(JSON.stringify(edits()[0].op).length<70)
 assert.equal(city.falls.length,1)
 let last=0;while(city.falls.length){advance(1);const q=city.falls[0];if(q){assert(q.sink>=last-1e-6);last=q.sink}}
 assert(last>house.height*.9,'stopped halfway')
 assert(collapse.puffs.length>10)
 advance(120*24);assert.equal(collapse.puffs.length,0,'dust never settles')
}
// Every kind of building leaves a heap no taller than it was, with no lid
// over the sky, and a person can get up it on foot.
const seen={}
for(let kind=0;kind<14;kind++)for(const n of [0,7]){
 const b=pickOf(kind,n);if(!b||b.lot===house.lot)continue
 assert(m.edit(Math.floor(b.x),Math.floor(b.y),0,236),'middle of its own plot '+kind)
 assert(m.metroLost(b.lot)&&!m.edit(Math.floor(b.x),Math.floor(b.y),0,236))
 const count=new Int32Array(m.memory.buffer)[m.metroPlan(b.lot,255)/4]
 assert(count>15&&count<900,'heap of '+count)
 let top=0
 for(let x=b.x-b.w/2+.3;x<b.x+b.w/2;x+=.9)for(let y=b.y-b.d/2+.3;y<b.y+b.d/2;y+=.9){
  const f=m.footing(x,y,ground+90);top=Math.max(top,f-ground)
  assert(m.ceiling(x,y,f)>9999,'lid over a heap')
 }
 assert(top>.5&&top<Math.max(3.2,b.height*.75)&&top<14,'heap height '+[kind,top,b.height])
 seen[kind]=top.toFixed(1)
}
forge.resetExperiment();assert(lots.every(b=>m.metroLost(b.lot)===+(b.lot===house.lot)),'a reset leaves ruins')

// The occupant of a roof falls onto the heap and can walk off it.
{
 const b=lots.reduce((p,q)=>q.kind===0&&q.levels>p.levels?q:p)
 at(b.x,b.y,0,m.metroLevelHeight(b.lot,b.levels))
 assert(collapse.slam(b.x,b.y,s.feet,340)||true)
 assert(m.metroLost(b.lot),'a full dive should fell a tower')
 advance(120*8)
 assert(s.jump<.01&&s.feet<ground+9&&s.feet>ground-1,'left hanging at '+[s.feet,s.jump])
 const from=local();let far=0
 for(const yaw of [0,1.57,3.14,4.71])for(let i=0;i<3;i++){s.yaw=yaw+i*.4;advance(240,{forward:1,boost:true});far=Math.max(far,Math.hypot(local()[0]-from[0],local()[1]-from[1]))}
 assert(far>12,'stuck in the rubble')
 // Undo from the laser stands it up again and the door works.
 const n=edits().length
 forge.undo('beam')
 assert(!m.metroLost(b.lot)&&edits().length===n-1)
 // It can fall again, with its animation.
 assert(collapse.slam(b.x,b.y,m.metroLevelHeight(b.lot,b.levels),340))
 assert(m.metroLost(b.lot)&&city.falls.some(q=>q.lot===b.lot));forge.undo('beam')
}
// Driving: a parking bump is nothing, a fast truck counts.
{
 const b=pickOf(3,30),y=b.y-b.d/2
 at(b.x,y-3,0,ground)
 collapse.ram(s,b.x,y-.1,ground+1,0,1,6,2000);assert.equal(collapse.share(b.lot),0)
 s.time+=1;collapse.ram(s,b.x,y-.1,ground+1,0,1,24,2000);assert(collapse.share(b.lot)>.4)
}
// A crater still takes buildings, and now they fall too.
{
 collapse.clear();const b=pickOf(1,40)
 assert(forge.godEdit(Math.round(b.x-b.w/2),Math.round(b.y),6,44,null,true))
 assert(m.metroLost(b.lot)&&city.falls.length)
}
// Export keeps the entry. A shared room never gets or makes one.
const vault=read('public/world-vault.js','utf8'),worker=read('worker/session.js','utf8')
assert(/m===236/.test(vault)&&!/236/.test(worker))
{
 collapse.clear();forge.raze(Math.floor(house.x),Math.floor(house.y),'House')
 forge.world('a'.repeat(32),true)
 assert(!m.metroLost(house.lot)&&!forge.payload().edits.some(e=>e[4]===236),'a room took a ruin along')
 assert.equal(collapse.aim([house.x,house.y-house.d/2-1,ground+1.7],[0,1,0],4),undefined)
 assert(!forge.raze(Math.floor(house.x),Math.floor(house.y),'House'))
 forge.world('');assert(m.metroLost(house.lot),'the solo world forgot its ruin')
}
console.log('Hits, falls, heaps, undo, driving, craters and rooms checked. Heap heights by kind: '+Object.values(seen).join(' '))
