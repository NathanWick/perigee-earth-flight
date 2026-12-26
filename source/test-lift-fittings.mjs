// Lamps, fences, benches and other single things of the towns and farms can be
// lifted like a house, stay where they were put, and take no house's place in
// the journal.
import assert from 'node:assert/strict'
import {m,cityFixture} from './city-fixture.mjs'
m.seedPark()
const {collapse,forge,at,s}=cityFixture(true)
const all=()=>Array.from({length:1024},(_,i)=>collapse.house(i)).filter(Boolean)
const list=all(),small=list.filter(b=>b.kind.thick),houses=list.filter(b=>!b.kind.thick)
const kinds=new Set(small.map(b=>b.kind.id))
for(const k of ['lampPost','bench','hydrant','signboard','mailbox','fence','rack','scarecrow','hive','trough','lantern','well','boulder','hedge'])assert(kinds.has(k),'no '+k)
// An older journal names a house that fell by the square metre in its middle.
for(const b of houses){const id=m.houseUnder(Math.floor(b.x)+.5,Math.floor(b.y)+.5);assert(!small.some(q=>q.house===id),b.kind.name+' lost its middle to '+collapse.house(id)?.kind.name)}
const moved=[]
for(const kind of kinds){
 const b=small.filter(b=>b.kind.id===kind)[0],z=m.terrainLevel(b.x,b.y)
 // From the side it is thin to, at the height of its middle.
 const [u,v]=b.w<b.d?[1,0]:[0,1]
 let row
 for(const side of [1,-1])for(const up of [.5,.3,.7,.9])for(const along of [0,.2,-.2,.4]){
  if(row)continue
  const line={x:b.x-side*u*5+along*v*b.w,y:b.y-side*v*5+along*u*b.d,z:b.low+b.height*up,u:side*u,v:side*v,w:0}
  at(line.x,line.y,Math.atan2(line.u,line.v),line.z-1.7)
  row=collapse.loose(line,26).find(o=>o.key==='house/'+b.house)
 }
 assert(row,kind+' can be meant');assert.equal(row.name,b.kind.name);assert(row.kg>5&&row.kg<9000,kind+' weighs '+row.kg)
 assert(row.hold(),kind+' comes along')
 const to=[7,-5,m.houseRest(b.house,7,-5,30)]
 m.houseMove(b.house,...to);assert(forge.put(b.house,to),kind+' is one edit');moved.push([b,to])
}
const stands=why=>{for(const [b,to] of moved){const q=all().find(q=>q.kind===b.kind&&Math.hypot(q.x-b.x-to[0],q.y-b.y-to[1])<.02);assert(q&&!q.lost,b.kind.id+' '+why)}}
stands('stands there');assert.equal(forge.history().filter(e=>e.op[4]===238).length,kinds.size)
forge.resetExperiment?.();if(forge.history().length)stands('after the journal is laid again')
// An axe brings one down, and undo sets it up again.
const f=small.filter(b=>b.kind.id==='fence').at(-1)
for(let i=0;i<20&&!collapse.house(f.house).lost;i++)collapse.strike({house:f.house,point:[f.x,f.y,f.low+.5]},things.hit('axe'))
assert(collapse.house(f.house).lost,'a fence can be cut down');forge.undo('remove');assert(!collapse.house(f.house).lost)
console.log(small.length,'single things of',kinds.size,'kinds can be lifted, beside',houses.length,'houses')
