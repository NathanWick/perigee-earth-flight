// The houses of Pinecrest: doors that open and close, fittings that keep
// clear of older builds, and stock numbers that older journals rely on.
import assert from 'node:assert/strict'
import {game as first,frame,restore,wasm as m,data} from './timber-fixture.mjs'
let game=first
const floats=(p,n)=>Array.from(new Float32Array(m.memory.buffer,p,n))
const door=i=>{const q=floats(m.villageDoor(i),8);return {x:q[0],y:q[1],z:q[2],half:q[3],state:q[5],swing:q[6],there:!!q[7]}}
const group=i=>{const q=floats(m.fittingGroup(i),9);return {lo:q.slice(0,3),hi:q.slice(3,6),first:q[6],last:q[7],away:!!q[8]}}
const groups=()=>Array.from({length:m.fittingGroups()},(_,i)=>group(i))
const doors=m.villageDoors(),base=m.stockBase()
const put=(...args)=>assert(game.forge.campEdit(0,0,args,234))
function stand(x,y,yaw,z){
 game.at(x,y);game.s.feet=z;game.s.jump=0;game.s.yaw=yaw;game.s.tilt=.05;game.s.testFloor=z;frame(.02);villageDoors.tick()
}
function pass(t){for(let i=0;i<t*50;i++){frame(.02);villageDoors.tick()}}
function walk(dy,n=52){for(let i=0;i<n;i++)game.forge.move(game.s,0,dy);return game.local()[1]}

// Older journals name village and zoo members by number. Everything new
// comes after the last of them.
assert.equal(group(0).first,23244)
assert.equal(doors,14)
assert(m.stockCount()<32768-2000)
assert(groups().every(g=>!g.away),'nothing is missing from a new world')
// A front door on every storey of every house.
for(let i=0;i<doors;i++)for(const side of [-1,1]){
 const d=door(i),yaw=side<0?0:Math.PI
 assert(!d.state&&d.there)
 stand(d.x+.3,d.y+1.3*side,yaw,d.z)
 assert(Math.abs(walk(-.05*side,90)-d.y)>.14,'a shut door stops a walker '+i)
 // Press the ordinary key. The leaves swing away from whoever opens them.
 stand(d.x+.3,d.y+1.3*side,yaw,d.z)
 assert.equal(villageDoors.use(...game.local()).label,'Open door')
 assert(game.kit.beamKey('Enter'),'door '+i)
 assert.equal(door(i).state,-side)
 pass(.25);assert(door(i).swing*-side>.05&&door(i).swing*-side<1,'it swings');pass(.5)
 assert.equal(door(i).swing,-side)
 const y=walk(-.05*side);assert(Math.abs(y-d.y+1.3*side)<.02,'the way is clear '+i+' '+(y-d.y))
 // Not through someone in the doorway.
 stand(d.x,d.y,yaw,d.z);assert(game.kit.beamKey('Enter'));assert.equal(door(i).state,-side)
 stand(d.x+.3,d.y-1.6*side,yaw+Math.PI,d.z);assert(game.kit.beamKey('Enter'));pass(.7)
 assert.equal(door(i).swing,0)
 assert.equal(game.log?.length||0,0)
}
assert(!data.has('pg10:solo')||JSON.parse(data.get('pg10:solo')).length===0,'doors are not written to the save')
// Too far away, or with the back turned, there is nothing to press.
{const d=door(5);stand(d.x,d.y-3.2,0,d.z);assert(!villageDoors.use(...game.local()));stand(d.x,d.y-1.2,Math.PI,d.z);assert(!villageDoors.use(...game.local()))}
// The great hall stays an open street.
{stand(.5,24,0,undefined);game.s.testFloor=undefined;let y;for(let i=0;i<900;i++)game.forge.move(game.s,0,.05);y=game.local()[1];assert(y>50,'the promenade is clear '+y)}
// Someone whose save left them where furniture now stands can walk away.
for(const g of groups()){
 if(g.hi[2]-g.lo[2]>2||g.hi[0]-g.lo[0]<1.2||g.hi[2]-g.lo[2]<.5)continue
 const x=(g.lo[0]+g.hi[0])/2,y=(g.lo[1]+g.hi[1])/2,z=Math.abs(g.lo[2]-.35)<.2?.35:g.lo[2]>5?6:1
 if(g.lo[2]>z+.1)continue
 let out=false
 for(const [dx,dy] of [[0,.05],[0,-.05],[.05,0],[-.05,0]]){
  stand(x,y,0,z);for(let i=0;i<60;i++){game.forge.settle(game.s);game.forge.move(game.s,dx,dy)}
  const [a,b]=game.local();if(Math.hypot(a-x,b-y)>1.6)out=true
 }
 assert(out,'stuck in furniture at '+[x,y,z])
}
// A log laid through a doorway in an older save keeps its place.
const target=door(9),at=v=>Math.round(v*1000)
const before=new Map(data)
put(4,0,240,18,0x70432a,at(target.x),at(target.y),at(target.z+1),0,0,0)
stand(target.x,target.y-4,0,target.z);villageDoors.tick()
assert(!door(9).there,'the door leaves room for the build')
assert.equal(groups().filter(g=>g.away).length,1,'and only that door')
assert(!villageDoors.use(target.x,target.y-1.3))
const kept=new Map(data)
m.resetWorld();restore(kept);({game}=await import('./timber-fixture.mjs'));villageDoors.tick()
assert(!door(9).there,'also after a reload')
m.resetWorld();restore(before);({game}=await import('./timber-fixture.mjs'));villageDoors.tick()
assert(door(9).there)
// Something set down on a table does not disturb the table.
{
 const shelf=floats(m.villageLantern(6),3)
 put(4,0,60,12,0x70432a,at(shelf[0]+.8),at(shelf[1]),at(shelf[2]-.17+.055),0,0,0)
 villageDoors.tick();assert(groups().every(g=>!g.away))
}
// Take out a doorpost and the door goes with it.
{
 const d=door(7),near=Array.from(new Int32Array(m.memory.buffer,m.stockNearby(d.x-1.23,d.y,d.z+1.5,0),384)).slice(1)
 const post=near.find(id=>{if(id<base||id>=base+3270||!m.stockData(id))return;const q=floats(m.stockData(id),6);return Math.abs(q[0]-d.x+1.23)<.01&&q[0]===q[3]&&q[1]===q[4]&&Math.abs(q[1]-d.y)<.01})
 assert(post);assert(m.unfastenStock(post));assert(!door(7).there);assert(door(8).there)
}
// The axe never aims at a leaf or a pane.
for(let i=group(0).first;i<m.stockCount();i++){const p=m.stockData(base+i);if(p)assert(floats(p,10)[9]<6)}
console.log(doors+' double doors work from both sides, '+m.fittingGroups()+' fittings make room for older builds, save and stock numbers unchanged')
