// A straight line stops at the first thing that stays put, whatever it is: a
// round, a look and the sight all ask solidRay. The bushes by the city's houses
// are things like any other: they hold a walker back, clear with one blow for
// the usual kindling, go flat under a vehicle and come back with undo.
import assert from 'node:assert/strict'
import {m,cityFixture} from './city-fixture.mjs'
const lib=cityFixture(),{s,at,civic,forge,collapse}=lib,city=civic.city,ground=city.grade
const all=()=>{const list=[];for(let j=0;j<city.rows;j++)for(let i=0;i<city.columns;i++)list.push(...city.things(i,j));return list}
const first=all(),find=t=>city.things(Math.floor((t.x+.5-city.west)/city.pitch[0]),Math.floor((t.y+.5-city.south)/city.pitch[1])).find(q=>q.x===t.x&&q.y===t.y)
// Every kind of street thing except leaves, at the height of a shin.
for(let what=1;what<9;what++)for(const t of first.filter(t=>t.what===what).slice(0,60)){
 const [x,y]=new Float32Array(m.memory.buffer,m.metroFoot(t.x,t.y),2)
 const d=m.solidRay(x-3,y,ground+.4,1,0,0,4)
 assert(d>=0&&d<=3.1+t.hx,'a line went through thing '+what)
}
for(let k=0,n=0;k<m.metroTotal();k+=14,n++){
 const b=city.describe(k)
 assert(m.solidRay(b.x-60,b.y+.3,ground+1.6,1,0,0,60)>=0,'a line went through a building')
}
// Trunks where they are drawn, near the ground and higher up, and a clear miss.
let trunks=0
for(let k=0;k<60&&trunks<120;k++){
 const sites=new Float32Array(m.memory.buffer,m.contactSites(600+97*k,-900+61*k,0),6145).slice()
 for(let n=0;n<sites[0];n++){
  const [type,,,x,y,z,h,r]=sites.slice(1+8*n,9+8*n)
  if(type||h<5||r<.12)continue
  let hit=0
  for(const side of [-.3,-.15,0,.15,.3])hit+=m.solidRay(x-5,y+side,z+.9,1,0,0,6)>=0
  assert(hit,'a line went through a trunk');trunks++
  assert(m.solidRay(x,y,z+h+3,0,0,1,40)<0)
 }
}
assert(trunks>80)
// Straight down onto a car's roof, and nothing at all in the open sky.
const car=first.find(t=>t.what===7&&m.metroLotAt(t.cx,t.cy)<0)
assert(Math.abs(m.solidRay(car.cx,car.cy,ground+6,0,0,-1,9)-(ground+6-car.high))<.6)
assert.equal(m.solidRay(car.cx,car.cy,ground+400,1,0,0,1500),-1)

// Bushes by the houses.
const hedges=first.filter(t=>t.what===9),kits=[]
assert(hedges.length>13000)
const clear=hedges.filter(t=>m.metroLotAt(t.cx,t.cy-t.hy-1.2)<0&&m.metroLotAt(t.cx,t.cy+t.hy+1.2)<0||m.metroLotAt(t.cx,t.cy-t.hy-1.2)<0)
const [a,b,c]=[clear[10],clear[200],clear[400]]
for(const t of [a,b,c]){
 assert(m.softAt(t.cx,t.cy,ground)>.9,'leaves do not hold anybody back')
 assert.equal(m.softAt(t.cx,t.cy,ground+1),0,'nor does a bush under your feet')
 assert.equal(m.solidStep(t.cx,t.cy-1,t.cx,t.cy,ground,.3),0,'and none is a wall')
}
const strike=(from,dir)=>{const o=collapse.aim(from,dir,3.2);return !!o&&collapse.strike(o,things.hit('axe'))}
const edits=()=>forge.history().filter(e=>e.op[4]===237)
at(a.cx,a.cy-1.6,0,ground)
const from=[a.cx,a.cy-1.6,ground+1.7],dy=1.6,dz=-1.3,len=Math.hypot(dy,dz),dir=[0,dy/len,dz/len]
assert(strike(from,dir),'the axe missed a bush');assert(!find(a),'one blow clears it')
assert.deepEqual(edits().at(-1).op.slice(1),[a.x,a.y,4,237],'with the entry street things always had')
assert.equal(m.softAt(a.cx,a.cy,ground)<.9,true)
forge.resetExperiment();assert(!find(a),'and it stays cleared')
forge.undo('remove');assert(find(a).state<0,'undo puts it back')
// A truck flattens one, and hardly notices.
at(b.cx,b.cy-4,0,ground)
const lost=collapse.plow(s,b.cx,b.cy-3,0,1,2.8,1.36,0,1,12,3100)
assert(find(b).state>=0&&lost>0&&lost<.05);assert(find(b).high<ground+.7)
console.log('Lines stop at '+trunks+' trunks, walls and street things. '+hedges.length+' city bushes: leaves, axe, undo and vehicles checked.')
