// Buildings of Juniper City and the things on its streets in the gravity beam:
// they keep their floors, walls and stairs wherever they are put, leave their
// own place empty, and come home. A broken one is one entry any page can read.
import assert from 'node:assert/strict'
import {m,cityFixture} from './city-fixture.mjs'
const lib=cityFixture(),{s,at,civic,forge,collapse}=lib,city=civic.city,ground=city.grade
const lots=Array.from({length:m.metroTotal()},(_,k)=>city.describe(k)),edits=kind=>forge.history().filter(e=>e.op[4]===kind)
const probe=(b,dx,dy,dz)=>{const list=[]
 for(let i=0;i<8;i++)for(let j=0;j<8;j++)for(const h of [1.2,b.height*.5,b.height+3]){
  const x=b.x+(i-3.5)*b.w/8+.13+dx,y=b.y+(j-3.5)*b.d/8+.11+dy
  list.push([m.footing(x,y,ground+h+dz)-dz,m.ceiling(x,y,ground+h+dz-1)-dz])
 }
 return list}
let carried=0
for(let kind=0;kind<14;kind++){
 const b=lots.find(q=>q.kind===kind&&!m.metroLost(q.lot));if(!b)continue
 const id=m.cityHouse(b.lot),before=probe(b,0,0,0),[dx,dy,dz]=[37.5,-61.25,400]
 assert.equal(m.houseLift(id),id)
 assert.equal(m.metroLotAt(b.x,b.y),-1,'its lot is empty');assert(!m.metroLost(b.lot)&&m.metroGone(b.lot))
 assert(Math.abs(m.footing(b.x,b.y,ground+200)-ground)<.4,'nothing left standing '+kind);assert(m.ceiling(b.x,b.y,ground)>9000)
 m.houseMove(id,dx,dy,dz);assert.equal(m.houseNear(b.x+dx,b.y+dy,1,1<<19),id)
 assert(m.footing(b.x+dx,b.y+dy,ground+dz+200)<ground+dz-50,'nobody can touch it in the air')
 m.houseSet(id)
 // High up, so that everything it stands on is its own.
 let same=0,walls=0
 probe(b,dx,dy,dz).forEach(([f,c],i)=>{const [g,k]=before[i],mine=g>ground+.1
  if(mine){walls++;if(Math.abs(f-g)<.02&&(k>9000||c>9000&&k-ground>b.height||Math.abs(c-k)<.02))same++}})
 assert(walls>60&&same>walls*.97,'the same storeys '+[kind,same,walls])
 let front=0;for(let x=b.x-b.w/2-1;x<b.x+b.w/2+1;x+=.1)if(m.houseAt(x+dx,b.y+dy,ground+dz+1.5)===id)front++
 assert(front>2,'walls a tool can hit '+kind)
 const q=collapse.house(id);assert.equal(q.lot,b.lot);assert(Math.abs(q.x-b.x-dx)<.01&&q.kind.name.length>3&&!q.lost)
 assert.deepEqual([...city.loads.at(-1).shift],[dx,dy,dz])
 m.housesHome();assert.equal(m.metroLotAt(b.x,b.y),b.lot)
 probe(b,0,0,0).forEach(([f,c],i)=>assert(Math.abs(f-before[i][0])<.001&&Math.abs(c-before[i][1])<.001,'as it was at home'))
 carried++
}
assert(carried>8,'kinds of buildings '+carried)

// In the beam, from the pavement. The way it is put down decides.
const b=lots.find(q=>q.kind===4&&q.levels===2)||lots.find(q=>q.kind===4),id=m.cityHouse(b.lot)
const door=city.where(b.lot,b.x,b.y,ground+.2).door,h=Math.hypot(door[0]-b.x,door[1]-b.y),out=[(door[0]-b.x)/h,(door[1]-b.y)/h]
const line={x:b.x+out[0]*(h+5),y:b.y+out[1]*(h+5),z:ground+1.7,u:-out[0],v:-out[1],w:0}
at(line.x,line.y,0,ground);s.feet=ground
const mine=()=>collapse.loose(line,26).find(o=>o.key==='house/'+id),o=mine();assert(o&&o.kg>2e4&&!o.why,'aimed at '+JSON.stringify(collapse.loose(line,26).map(o=>o.name)))
const body=o.hold(),run=(t,v,o)=>{for(let i=0;i<t*30;i++){s.time+=1/30;if(v){const w=o.velocity();o.push([v[0]-w[0],v[1]-w[1],v[2]-w[2]])}collapse.frame()}}
collapse.frame();run(3,[0,0,3],body);assert(body.at()[2]>o.mid[2]+6);assert(body.above([b.x,b.y])<body.at()[2])
run(3,[0,0,-1.6],body);run(3,null,body);assert(!body.alive()&&!m.metroLost(b.lot)&&m.metroGone(b.lot),'stands again')
const [x,y,z]=collapse.house(id).shift;assert(Math.abs(z)<.3&&Math.hypot(x,y)<1,'on the ground '+[x,y,z])
const n=edits(236).length,again=mine().hold();run(4,[0,0,12],again);run(7,null,again)
assert(m.metroLost(b.lot),'a long fall breaks it');assert.equal(edits(236).length,n+1)
const op=edits(236).at(-1).op;assert.equal(m.metroLotAt(op[1]+.5,op[2]+.5),-1);assert(Math.abs(op[1]-b.x)<2&&Math.abs(op[2]-b.y)<2,'by where it was built')
forge.undo('remove');assert(!m.metroLost(b.lot),'undo sets it up')
collapse.clear();assert.equal(m.metroLotAt(b.x,b.y),b.lot)

// A bench, a lamp, a stall: the same beam, and the pavement is free.
const found=new Map()
for(let i=0;i<city.columns&&found.size<7;i++)for(let j=0;j<city.rows;j++)for(const t of city.things(i,j)){const k=kinds.street[t.what].id;if(t.state<0&&k!=='car'&&!found.has(k))found.set(k,t)}
for(const [name,t] of found){
 const is=()=>city.things(...[Math.floor((t.x-city.west)/city.pitch[0]),Math.floor((t.y-city.south)/city.pitch[1])]).some(q=>q.x===t.x&&q.y===t.y&&q.state<0)
 const id=m.thingLift(t.x,t.y);assert(id>1<<20,name);assert(!is(),name+' is gone from its place')
 assert.equal(m.thingLift(t.x,t.y),0,'only once')
 m.houseMove(id,3,2,300);m.houseSet(id)
 const q=collapse.house(id);assert.equal(q.kind.id,name);assert(q.kg>0&&q.height>.3)
 if(name!=='bush')assert(m.footing(t.cx+3,t.cy+2,ground+320)>ground+299||m.footing(q.x+q.w/2-.05,q.y,ground+320)>ground+299||name==='lampPost'||name==='trafficLight'||name==='stall',name+' can be stood on')
 m.housesHome();assert(is(),name+' is back')
}
{
 const t=found.get('bench'),id=m.thingLift(t.x,t.y),n=edits(237).length
 m.houseMove(id,2,2,0);m.houseSet(id)
 for(let i=0;i<40&&collapse.house(id);i++)collapse.strike({house:id,point:[t.cx+2,t.cy+2,ground+.5]},things.hit('axe'))
 assert(!collapse.house(id),'smashed');assert.deepEqual(edits(237).slice(n).map(e=>e.op.slice(1)),[[t.x,t.y,4,237]])
}
assert(found.size>=6);console.log(carried+' kinds of buildings and '+found.size+' of things carried off and back')
