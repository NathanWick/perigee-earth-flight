// Natural ponds: often enough to be found, on open ground, the same ponds every
// time, finite water, and never where a world already had something.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {m} from './earth-fixture.mjs'
m.worldStreams(1)
const near=(x,y,r=1200)=>{const p=m.pondNear(x,y,r);if(!p)return null;const [px,py,z,radius,d,kind]=new Float32Array(m.memory.buffer,p,6);return {x:px,y:py,z,r:radius,d,kind}}
const places={plains:[-3600,-3600],savanna:[0,-3600],forest:[3600,3600],hills:[30000,20000],arizona:[-90000,60000],france:[2049083,1319462]}

assert.equal(m.pondsOn(-1),0,'a world has ponds only when it says so')
assert.equal(near(0,-3600),null)
const bare=new Map(),grid=(x,y,f)=>{for(let j=-6;j<=6;j++)for(let i=-6;i<=6;i++)f(x+17*i,y+17*j)}
m.pondsOn(1)
const all=[]
for(const [name,[x,y]] of Object.entries(places)){
 const far=[],seen=new Map()
 for(let j=-4;j<=4;j++)for(let i=-4;i<=4;i++){const p=near(x+200*i,y+200*j);far.push(p?.d??1200);if(p)seen.set(p.x+','+p.y,p)}
 far.sort((a,b)=>a-b)
 console.log(name,'· ponds',seen.size,'· nearest one, typically',Math.round(far[far.length>>1]),'m')
 assert(far[far.length>>1]<320,'too few ponds: '+name)
 all.push(...seen.values())
}
for(const p of all){
 assert(m.waterDepth(p.x,p.y)>.45,'a pond holds water '+JSON.stringify(p)+m.waterDepth(p.x,p.y))
 assert(Math.abs(m.terrainLevel(p.x,p.y)-p.z)<.02)
 assert(m.roadDistance(p.x,p.y)>p.r&&m.channelDistance(p.x,p.y)>p.r+20,'clear of roads and rivers')
 // Something can walk down to it from most sides, and drink.
 let open=0
 for(let a=0;a<16;a++){
  const u=Math.cos(a*Math.PI/8),v=Math.sin(a*Math.PI/8)
  let q=1;while(m.waterDepth(p.x+u*q,p.y+v*q)>0)q++
  const lip=m.terrainLevel(p.x+u*(q+3),p.y+v*(q+3))
  if(lip-p.z<1.6&&lip>p.z-.05)open++
 }
 assert(open>=10,'a shore to walk down to '+open)
}
// No two alike, and not one of them a disc. The real thing: most are small, a
// few are large, and the shore is longer than a circle's.
{
 const kinds=new Set(all.map(p=>p.kind)),areas=[],shores=[]
 assert(!kinds.has(0)&&kinds.size>=5,'kinds '+[...kinds])
 for(const p of all.filter((_,i)=>i%3===0)){
  const R=Math.ceil(p.r*1.25)+1;let wet=0,shore=0
  const at=(i,j)=>m.waterDepth(p.x+i,p.y+j)>0
  for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++)if(at(i,j)){wet++;shore+=!at(i+1,j)+!at(i-1,j)+!at(i,j+1)+!at(i,j-1)}
  // Counted along the grid, a circle's rim comes out 4/pi too long.
  areas.push(wet);shores.push(shore*Math.PI/4/(2*Math.sqrt(Math.PI*wet)))
 }
 areas.sort((a,b)=>a-b);shores.sort((a,b)=>a-b)
 const n=areas.length,mid=n>>1,top=Math.floor(n*.95)
 console.log('ponds · '+areas[mid]+' m2 typically, '+areas[top]+' m2 for one in twenty · shore',shores[mid].toFixed(2),'times a circle\'s, up to',shores[top].toFixed(2))
 assert(areas[mid]>120&&areas[mid]<900);assert(areas[top]>3*areas[mid]);assert(shores[mid]>1.12&&shores[top]>1.4)
}
const some=all.filter((_,i)=>i%7===0)
for(const p of some)grid(p.x,p.y,(x,y)=>bare.set(x+','+y,[x,y,m.terrainLevel(x,y),!!near(x,y,110)]))
// Its square is all that a pond changes.
m.pondsOn(0)
const step=m.pondStep()
let shaped=0
for(const [x,y,z,close] of bare.values()){
 const before=m.terrainLevel(x,y)
 if(!close)assert.equal(z,before,'land away from ponds stays as it was')
 else if(z!==before)shaped++
}
assert(shaped>50)
m.pondsOn(1)

// The rivers move with the years. The ponds don't.
const again=()=>some.map(p=>{const q=near(p.x,p.y);return q&&[q.x,q.y,q.r].join()})
const first=again()
m.riversAge(1);m.natureDate(9000);assert(m.riversAge(-1)>0);assert.deepEqual(again(),first);m.riversAge(0);m.natureDate(0)

// Dig the bank away and the water runs out. It is spent once, and a saved
// world finds it as it was.
const tick=t=>{for(let i=0;i<t*4;i++)m.flowStep(.25)}
let p=near(...places.savanna),out=0
while(m.waterDepth(p.x+out,p.y)>0)out++
const pit=[Math.round(p.x+out+6),Math.round(p.y)]
const fresh=dig=>{m.liveFlow(0);m.clearFlood();m.resetWorld();m.seedVillage();if(dig)assert(m.edit(...pit,20,44));m.liveFlow(1)}
fresh(false);assert.equal(m.floodVolume(),0)
fresh(true);const held=m.floodVolume();assert(held>40,'finite water '+held)
tick(4);assert(m.waterDepth(...pit)>.1,'water ran into the pit')
const save=Array.from({length:8},(_,k)=>new Uint8Array(m.memory.buffer,m.waterPort(),m.saveWater(k)*32).slice()),depth=m.waterDepth(...pit)
fresh(true)
for(const [i,data] of save.entries()){new Uint8Array(m.memory.buffer,m.waterPort(),data.length).set(data);assert(m.loadWater(i,data.length/32))}
assert(m.loadWater(8,0));assert(Math.abs(m.waterDepth(...pit)-depth)<.12)
tick(30)
assert(m.floodVolume()<=held*1.02,'no new water')
assert(m.waterDepth(p.x,p.y)<2.9)

// A world from before the ponds. Nothing it holds may be moved.
fresh(false)
const garden=near(...places.hills),dropped=near(...places.arizona)
m.pondsOn(0)
const entries={},vault={current:{entries:{}},getItem:k=>entries[k]??null,setItem(k,v){entries[k]=v}}
globalThis.worldVault=vault
;(0,eval)(read('public/ponds.js','utf8'))
const id=n=>n.toString(16).padStart(32,'0'),q=all.slice(0,40)
const spots=q.map((p,i)=>[p.x+(i%5-2)*12,p.y+(i%3-1)*15])
const log=spots.map(([x,y],i)=>i%4===0?[id(i),Math.round(x),Math.round(y),6,44]:i%4===1?[id(i),Math.round(x*1000),Math.round(y*1000),[5,120],235]:i%4===2?[id(i),Math.round(x*100),Math.round(y*100),0,50]:[id(i),Math.round(x),Math.round(y),-100003,20])
vault.current.runtime={garden:{plots:[{x:garden.x+9,y:garden.y}]}}
vault.current.entries['perigee.loose.v1']=JSON.stringify({items:[{x:dropped.x,y:dropped.y+20,z:3,kind:1}]})
spots.push([garden.x+9,garden.y],[dropped.x,dropped.y+20])
const level=spots.map(([x,y])=>[-6,0,6].map(d=>m.terrainLevel(x+d,y+d)))
assert(ponds.lay(m,{shared:'',log}));assert.equal(m.pondsOn(-1),1)
spots.forEach(([x,y],i)=>assert.deepEqual([-6,0,6].map(d=>m.terrainLevel(x+d,y+d)),level[i],'ground under a build moved '+i))
assert(near(-3600,-9000,3000),'the rest of the land still has ponds')
const chosen=entries['perigee.ponds'];assert(ponds.valid(JSON.parse(chosen).skip))
// Later work does not take a pond away again, and a room has none.
assert(!ponds.lay(m,{shared:'',log:[...log,[id(99),-3600,-9000,6,44]]}));assert.equal(entries['perigee.ponds'],chosen)
assert(ponds.lay(m,{shared:'a'.repeat(32),log:[]}));assert.equal(m.pondsOn(-1),0)
assert(ponds.lay(m,{shared:'',log}));assert.equal(entries['perigee.ponds'],chosen);assert.equal(m.pondsOn(-1),1)
// A world that already had the first, round ponds. Where somebody worked since,
// it keeps them; everywhere else it gets the natural ones. Settled once.
{
 for(let j=-20;j<=20;j+=8)for(let i=-20;i<=20;i+=8)m.pondOld(Math.floor(places.savanna[0]/step)+i,Math.floor(places.savanna[1]/step)+j,4)
 m.pondsOn(1)
 const round=[[0,-3600],[600,-4200],[-900,-3000]].map(([x,y])=>near(x,y))
 assert(round.every(p=>p.kind===0),'the first ponds')
 const land=()=>round.map(p=>[-60,-25,0,p.r+4,40].map(d=>m.terrainLevel(p.x+d,p.y+d/2)))
 const before=land(),built=round.map((p,i)=>[id(i),Math.round(p.x+p.r+5),Math.round(p.y),6,44])
 entries['perigee.ponds']='{"skip":[7,7,0]}'
 assert(ponds.lay(m,{shared:'',log:built}))
 assert.deepEqual(land(),before,'a pond beside a build changed')
 const next=JSON.parse(entries['perigee.ponds']);assert(next.form===2&&next.skip.join()==='7,7,0'&&next.old.length)
 assert(near(-3600,-9000,3000).kind>0,'the rest got new ponds')
 assert(!ponds.lay(m,{shared:'',log:[...built,[id(50),-3600,-9000,6,44]]}));assert.deepEqual(JSON.parse(entries['perigee.ponds']),next)
 entries['perigee.ponds']=chosen;assert(ponds.lay(m,{shared:'',log}))
}
// A crater of ten kilometres and a world worked all over still fit the save.
const huge=ponds.collect([[id(1),0,0,10000,44],...Array.from({length:30000},(_,i)=>[id(i+2),(i%200)*400,Math.floor(i/200)*400,3,44])],{},step)
assert(ponds.valid(huge)&&JSON.stringify(huge).length<2e5)
const covered=(x,y)=>{const i=Math.floor(x/step),j=Math.floor(y/step);for(let k=0;k<huge.length;k+=3)if(Math.abs(huge[k]-i)<=huge[k+2]&&Math.abs(huge[k+1]-j)<=huge[k+2])return true}
for(const [x,y] of [[-9000,9000],[79600,59600],[40000,20000]])assert(covered(x,y))
// Every pond is drawn on the fine bank mesh, and the horizon holds hundreds.
// They may not multiply the ground a frame draws.
{
 const c=new Float32Array(m.memory.buffer,m.config(),256),near=new Int32Array(m.memory.buffer,m.batches(),12),far=new Int32Array(m.memory.buffer,m.terrainBands(),4)
 let t=0
 const drawn=x=>{let n;for(let k=0;k<3;k++){
  c.set([x+k*300,-3000,300,++t,0,-1,1.235,1,0,0,0,.2,.9798,0,.9798,-.2,0]);c[20]=c[128]=c[131]=c[144]=1;c[21]=0;c[22]=300;c[129]=0;c.set([1,-.6,0,.8,1,1,-.6,0,.8,0],170)
  m.prepareFrame(1280,720,4,0);n=near[3]+far[1]+far[3]
 }return n}
 m.renderRange(2);m.detailRange(1);m.pondsReset()
 for(const x of [-13000,3600]){m.pondsOn(0);const none=drawn(x);m.pondsOn(1);const all=drawn(x);assert(all>none&&all<none+270000,'ponds take too much ground: '+all+' for '+none)}
}
console.log('Ponds stay clear of everything that was there · '+JSON.parse(chosen).skip.length/3+' squares left as they were')
// The choice is part of the world file, and stays with Earth on a trip.
const create=Function(read('public/world-vault.js','utf8')+';return openWorldVault')()
const store=()=>{const s=new Map();return {setItem:(k,v)=>s.set(k,String(v)),getItem:k=>s.get(k)??null,get length(){return s.size},key:i=>[...s.keys()][i]}}
const files=create({crypto:globalThis.crypto,localStorage:store(),sessionStorage:store()});await files.open()
const file=entries=>files.portable({name:'Pond',entries})
assert.equal(files.unpack(file({'perigee.ponds':chosen})).entries['perigee.ponds'],chosen)
for(const bad of ['{}','{"skip":[1,2]}','{"skip":[1,2,-1]}','{"skip":[1.5,2,0]}','{"skip":[900000,2,0]}'])assert.throws(()=>files.unpack(file({'perigee.ponds':bad})),bad)
assert(!files.stays('perigee.ponds'))
