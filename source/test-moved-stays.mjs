// What the gravity beam put down stays there: houses, city towers and things of
// the street are one edit each, 238, by the place they were built on. The journal
// laid again, on a fresh page too, gives the same walls, floors and heaps, and
// undo goes back one step.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {m,cityFixture} from './city-fixture.mjs'
m.seedPark()
globalThis.keepsMoves=true
const lib=cityFixture(true),{s,at,civic,forge,collapse}=lib,city=civic.city
const edits=()=>forge.history().filter(e=>e.op[4]===238).map(e=>e.op)
const all=()=>Array.from({length:512},(_,i)=>collapse.house(i)).filter(Boolean)
// As the beam does it: the edit is what puts it down.
const carry=(id,dx,dy)=>{
 assert(m.houseLift(id),'off the ground');const z=m.houseRest(id,dx,dy,300);m.houseMove(id,dx,dy,z);assert(forge.put(id,[dx,dy,z]),'one edit')
}
const view=(x,y,r)=>{const list=[];for(let i=-6;i<=6;i++)for(let j=-6;j<=6;j++)for(const h of [1.5,6,60]){const u=x+i*r/6+.03,v=y+j*r/6+.02,z=m.terrainLevel(u,v)+h;list.push(+m.footing(u,v,z).toFixed(2),+m.ceiling(u,v,z-1).toFixed(2))}return list.join()}

// Every lot of the city answers for its own middle, as its edit names it.
for(let k=0;k<m.metroTotal();k++){const b=city.describe(k);if(m.metroLotAt(b.x,b.y)===k)assert.equal(m.metroLotAt(Math.floor(b.x)+.5,Math.floor(b.y)+.5),k)}

const houses=all().filter(b=>Math.hypot(b.x,b.y)<80).slice(3,6),lots=Array.from({length:m.metroTotal()},(_,k)=>city.describe(k))
const tower=lots.find(b=>b.kind===0&&b.levels>7),home=lots.find(b=>b.kind===4)
const things=[];for(let i=0;i<8&&things.length<3;i++)for(const t of city.things(i,9))if(t.state<0&&['bench','lampPost','bin'].includes(kinds.street[t.what].id)&&!things.some(q=>q.what===t.what))things.push(t)
assert(houses.length===3&&tower&&home&&things.length>1)
const spots=[]
houses.forEach((b,i)=>{carry(b.house,900+40*i,-700);spots.push([b.x+900+40*i,b.y-700,14])})
carry(m.cityHouse(tower.lot),3300,3600);spots.push([tower.x+3300,tower.y+3600,40],[tower.x,tower.y,40])
carry(m.cityHouse(home.lot),3420,3500);spots.push([home.x+3420,home.y+3500,14])
for(const t of things){const id=m.thingLift(t.x,t.y);assert(id);m.houseMove(id,3300,3500,0);const z=m.houseRest(id,3300,3500,300);assert(forge.put(id,[3300,3500,z]));spots.push([t.cx+3300,t.cy+3500,3])}
const count=3+2+things.length
assert.equal(edits().length,count);for(const op of edits())assert(JSON.stringify(op).length<100)
const shot=()=>spots.map(p=>view(...p)),was=shot()
assert(was[3].split(',').some(v=>+v>m.terrainLevel(spots[3][0],spots[3][1])+30),'floors of the tower')

// Nothing grows through the floor, and the land is as it was once it has left.
const tree=(x,y)=>m.regionCover(x,y);assert.equal(tree(spots[3][0],spots[3][1]),3)
const same=text=>{const now=shot();now.forEach((v,i)=>assert(v===was[i],text+' '+i))}
forge.relay();same('laid again')
civic.sync('c7de00000000000000000000000000c1');if(civic.sync(''))forge.relay();same('towns laid out again')
forge.resetExperiment();same('a reset')
// A second move of the same house, and back again by undo.
const id=m.houseUnder(edits()[0][1]+.5,edits()[0][2]+.5);carry(houses[0].house,950,-900)
assert.equal(edits().length,count+1);assert(Math.abs(collapse.house(houses[0].house).shift[0]-950)<.01)
forge.undo('remove');same('one step back')
// Knocked down where it stands, and laid again: the heap lies there.
at(...spots[3].slice(0,2),0,0);const b=collapse.house(m.cityHouse(tower.lot));assert(b&&!b.lost)
forge.raze(edits()[3][1],edits()[3][2],'It');assert(m.metroLost(tower.lot))
const heap=view(...spots[3]);forge.relay();assert(view(...spots[3])===heap,'the heap');assert(collapse.house(m.cityHouse(tower.lot)).lost)
forge.undo('remove');same('stands again')
// What somebody holds in the air stays in the beam while something is undone.
const held=houses[2].house;assert(m.houseLift(held));m.houseMove(held,500,500,90)
forge.relay();assert.equal(collapse.house(held).shift[2],90);m.houseMove(held,980,-700,edits()[2][3][3]/1000);m.houseSet(held);same('put down again')
// A room has none of it, and the way back brings it all again.
forge.world('c7de00000000000000000000000000c1');assert(!m.metroGone(tower.lot));assert.equal(edits().length,0)
forge.world('');same('home from a room')
// All taken back: every place is as it was built.
for(let i=0;i<count;i++)forge.undo('remove')
assert.equal(edits().length,0);assert(!m.metroGone(tower.lot)&&!m.metroGone(home.lot));assert.equal(tree(spots[3][0],spots[3][1]),0)
assert(houses.every(b=>Math.hypot(...collapse.house(b.house).shift)===0));assert(things.every(t=>m.thingLift(t.x,t.y)));m.housesHome()

// The beam: whatever it lets go of is one edit, a hurled house two, and undo sets it up again.
{
 let b,line
 // From the first side with nothing in the way.
 for(const q of all().filter(b=>b.w<12&&b.height>3&&Math.hypot(b.x,b.y)<110))for(let k=0;k<16&&!line;k++){
  const a=k*Math.PI/8,r=Math.hypot(q.w,q.d)/2+7,x=q.x+Math.cos(a)*r,y=q.y+Math.sin(a)*r,z=m.terrainLevel(x,y);at(x,y,0,z)
  const l={x,y,z:z+1.7,u:-Math.cos(a),v:-Math.sin(a),w:0};if(collapse.loose(l,26)[0]?.key==='house/'+q.house)b=q,line=l
 }
 at(line.x,line.y,0,line.z-1.7);s.feet=line.z-1.7
 const run=(t,v,o)=>{for(let i=0;i<t*30;i++){s.time+=1/30;if(v){const w=o.velocity();o.push(v.map((n,k)=>n-w[k]))}collapse.frame()}}
 let body=collapse.loose(line,26).find(o=>o.key==='house/'+b.house).hold();collapse.frame();run(2,[0,0,3],body);run(3)
 assert(!body.alive());assert.equal(edits().length,1);assert.equal(collapse.house(b.house).lost,false)
 body=collapse.loose(line,26).find(o=>o.key==='house/'+b.house).hold();run(4,[0,0,14],body);run(8)
 assert(collapse.house(b.house).lost);assert.equal(edits().length,2);const last=JSON.stringify(collapse.house(b.house));forge.relay();assert.equal(JSON.stringify(collapse.house(b.house)),last)
 for(let i=0;i<3;i++)forge.undo('remove');assert.equal(edits().length,0);assert.deepEqual(collapse.house(b.house).shift,[0,0,0])
}

// Hurled at the wall of a taller tower it breaks up there, and its rubble comes down to the street.
{
 const q=home,id=m.cityHouse(q.lot),gap=b=>[2,6,12].every(d=>[-q.d/2,0,q.d/2].every(v=>m.metroLotAt(b.x-b.w/2-d,b.y+v)<0)),high=lots.find(b=>b.height>60&&gap(b));assert(high)
 const dx=high.x-high.w/2-q.w/2-6-q.x,dy=high.y-q.y;at(high.x-90,high.y,0,city.grade)
 assert(m.houseLift(id));m.houseMove(id,dx,dy,35);m.houseSet(id)
 const b=collapse.house(id),far=[[-1,0],[0,-1],[0,1],[1,0]].map(([u,v])=>({x:b.x-u*(b.w/2+8),y:b.y-v*(b.d/2+8),z:b.low+b.height/2,u,v,w:0})).map(l=>collapse.loose(l,26).find(o=>o.key==='house/'+id)).find(Boolean),body=far.hold()
 collapse.frame();for(let i=0;i<8;i++){s.time+=1/30;const w=body.velocity();body.push([60-w[0],-w[1],2-w[2]]);collapse.frame()}
 for(let i=0;i<30*9;i++){s.time+=1/30;collapse.frame()}
 const h=collapse.house(id);assert(h.lost&&!m.metroLost(high.lot),'it broke');assert(Math.abs(h.shift[2])<8,'on the street, not in the wall '+h.shift);assert.equal(edits().length,1)
 forge.undo('remove');forge.undo('remove');assert(!m.metroGone(q.lot))
}

// Saves take the edit in its own shape only, and farms and ponds keep clear.
const vault=readFileSync('public/world-vault.js','utf8'),valid=Function(vault.slice(vault.indexOf(' function validEdit'),vault.indexOf(' function unpack(str)'))+';return validEdit')()
const ok=['a'.repeat(32),-3601,-3900,[0,3300000,3600000,-41000],238]
assert(valid(ok));for(const z of [0,[0,1,2],[2,1,1,1],[0,1.5,1,1],[0,1e12,1,1],[0,1,1,1,1]])assert(!valid([ok[0],1,1,z,238]))
const place={x:-301,y:-300,half:{u:20,v:20},margin:6};assert(farmland.touches(ok,place));assert(!farmland.touches(ok,{...place,x:-3601,y:-3900}))
// Many of them cost a look at the ground next to nothing.
let n=0;for(const q of lots){if(n>=120||m.metroLost(q.lot))break;const id=m.cityHouse(q.lot);if(!m.houseLift(id))break;m.houseMove(id,0,6000+n*3,300);m.houseSet(id);n++}
assert(n>=120&&m.loadRoom()>=0);const t0=performance.now();let sum=0;for(let i=0;i<2e5;i++)sum+=m.footing(i%700-3000,i%911+1000,400);const each=(performance.now()-t0)/2e5*1e3
m.housesHome();assert(each<8,'us '+each)
console.log(count+' moved buildings and things kept as '+count+' edits; '+n+' at once, '+each.toFixed(2)+' µs a look')
