// Village cabins, cartoon-town houses and farm buildings take blows like
// anything else, come down as one small edit, leave a heap, and come back.
import assert from 'node:assert/strict'
import {m,cityFixture} from './city-fixture.mjs'
m.seedPark()
const lib=cityFixture(true),{s,at,forge,collapse,local}=lib
const all=()=>Array.from({length:1024},(_,i)=>collapse.house(i)).filter(b=>b&&!b.kind.thick),list=all()
const edits=()=>forge.history().filter(e=>e.op[4]===236)
const near=(b,x,y,r)=>Math.hypot(b.x-x,b.y-y)<r
assert(list.length>60,'buildings that can fall: '+list.length)
assert(list.every(b=>!b.lost&&b.height>.3&&b.w>.5&&b.d>.5&&b.kind))
const village=list.filter(b=>near(b,0,0,80)),towns=list.filter(b=>near(b,townland.lot.x,townland.lot.y,200)),farms=list.filter(b=>b.x>-122&&b.x<134&&b.y>72&&b.y<324)
assert(village.length>=14&&towns.length>=30&&farms.length>=8,'village, towns, farms '+[village.length,towns.length,farms.length])
assert(!list.some(b=>civic.plots.some(p=>p.type>=0&&near(b,p.x,p.y,4)&&b.w>20)),'a zoo habitat is not a house')

// A swing at the first wall seen from outside.
function wall(b){
 for(let k=0;k<72;k++){
  const a=k*Math.PI/36,c=Math.cos(a),n=Math.sin(a)
  for(let r=Math.hypot(b.w,b.d)/2+2;r>1;r-=.5){
   const x=b.x+c*r,y=b.y+n*r,z=m.terrainLevel(x,y)+1.6
   at(x,y,0,z-1.6)
   const o=collapse.aim([x,y,z],[-c,-n,0],2.4)
   if(o?.house===b.house)return {o,from:[x,y,z]}
  }
 }
}
let felled=0,tops=[]
const sample=[...village.slice(0,5),...towns.filter((_,i)=>i%4===0),...farms.slice(0,4)]
for(const b of sample){
 const hit=wall(b);if(!hit)continue
 const tool=b.kind.tool,part=5,holds=Math.round(Math.max(5,Math.min(24,3+b.height*.55+b.w*b.d*.02)))
 const before=edits().length;let n=0
 while(!collapse.house(b.house).lost&&n++<60)assert(collapse.strike({...hit.o},things.hit(tool)),'a blow counts')
 assert.equal(n,holds,b.kind.name+' of '+[b.w,b.d,b.height].map(v=>v.toFixed(1)))
 assert.equal(edits().length,before+1,'one entry')
 assert.equal(m.houseAt(...hit.o.point),0,'nothing solid is left of the wall')
 assert(!collapse.strike({...hit.o},things.hit(tool)),'down is down')
 let top=0
 for(let x=b.x-b.w/2;x<b.x+b.w/2;x+=.3)for(let y=b.y-b.d/2;y<b.y+b.d/2;y+=.3){
  const z=m.terrainLevel(x,y);top=Math.max(top,m.footing(x,y,z+4)-z)
 }
 tops.push(top);assert(top>.05&&top<2.6,'a heap one can climb '+top)
 felled++
}
assert(felled>=sample.length*.7,'only '+[felled,sample.length])
// The journal is a place and nothing else, replays to the same houses, and undo restores.
const lost=()=>all().filter(b=>b.lost).map(b=>b.house).join(),was=lost()
assert.equal(was.split(',').length,felled)
for(const {op} of edits()){assert.equal(op.length,5);assert.equal(op[3],0);assert(JSON.stringify(op).length<70)}
forge.resetExperiment();assert.equal(lost(),was,'replayed')
civic.sync('c7de00000000000000000000000000c1');civic.sync('');assert.equal(lost(),was,'towns laid out again')
forge.undo('remove');assert.equal(lost().split(',').length,felled-1,'undo brings back one')

// A truck at speed does it too, a slow one doesn't, and shared worlds stay whole.
const home=towns.find(b=>!collapse.house(b.house).lost&&wall(b)),w=wall(home).o.point
const ram=v=>{s.time+=1;collapse.ram(s,w[0],w[1],w[2]-1,Math.sign(home.x-w[0])*.01,Math.sign(home.y-w[1]),v,2400)}
ram(5);assert.equal(collapse.share?.('x')||0,0);assert(!collapse.house(home.house).lost)
for(let i=0;i<30&&!collapse.house(home.house).lost;i++)strikeRam()
function strikeRam(){s.time+=1;const [x,y]=wall(home)?.o.point||w,d=Math.hypot(home.x-x,home.y-y);collapse.ram(s,x,y,w[2],(home.x-x)/d,(home.y-y)/d,30,2400)}
assert(collapse.house(home.house).lost,'a fast truck wrecks a house')
console.log(list.length+' buildings of single members, '+felled+' knocked down, heaps up to '+Math.max(...tops).toFixed(1)+' m, '+edits().length+' entries')

// ------------------------------------------------------------ carried off
// The gravity beam takes a whole house (things.loose). It stands elsewhere
// with every wall, floor and door, its old place is free, and what an edit
// says about it still goes by where it was built.
forge.undo('remove');forge.resetExperiment()
const pose=id=>collapse.house(id),carry=(b,x,y,z=0)=>{
 assert.equal(m.houseLift(b.house),1,'it comes off the ground')
 const up=m.houseRest(b.house,x,y,200)+z;m.houseMove(b.house,x,y,up)
 // As the beam puts it down: one edit in the journal.
 if(!forge.put(b.house,[x,y,up]))m.houseSet(b.house)
}
const doorsAt=(x,y,r)=>{const p=m.doorsNear(x,y,r);return Array.from(new Int32Array(m.memory.buffer,p+4,new Int32Array(m.memory.buffer,p,1)[0]))}
let moved=0,kept=0
for(const b of [...village.slice(6,10),...towns.filter((_,i)=>i%9===2),farms[5]].map(b=>pose(b.house)).filter(b=>!b.lost)){
 const hit=wall(b);if(!hit)continue
 const p=hit.o.point,dx=1300,dy=-900,level=m.terrainLevel(b.x,b.y),doors=doorsAt(b.x,b.y,Math.min(b.w,b.d)/2)
 const probe=(sx=0,sy=0,sz=0)=>Array.from({length:49},(_,i)=>[b.x+b.w*((i%7+.5)/7-.5),b.y+b.d*((Math.floor(i/7)+.5)/7-.5)]).map(([x,y])=>[m.footing(x+sx,y+sy,level+sz+2)-sz,m.ceiling(x+sx,y+sy,level+sz+1)-sz])
 const before=probe();carry(b,dx,dy)
 const now=pose(b.house),[sx,sy,sz]=now.shift
 assert.deepEqual([sx,sy],[dx,dy]);assert(near(now,b.x+dx,b.y+dy,.01)&&!now.lost)
 assert.equal(m.houseAt(...p),0,'its old place is empty')
 assert.equal(m.houseAt(p[0]+sx,p[1]+sy,p[2]+sz),b.house,'the wall stands in the new one')
 const after=probe(sx,sy,sz);let same=0,roofs=0,under=0
 before.forEach(([f,c],i)=>{if(f>level+.05&&Math.abs(after[i][0]-f)<.02)same++;else if(f<=level+.05)same++;if(c<level+99){roofs++;if(Math.abs(after[i][1]-c)<.02)under++}})
 // A neighbour's eaves may reach over an edge of the old place.
 assert(same>=44&&under>=roofs*.9,'the same floors and roofs '+[same,under,roofs])
 for(const d of doors){const q=new Float32Array(m.memory.buffer,m.doorAt(d),8);if(q[7]&&Math.hypot(q[0]-b.x-dx,q[1]-b.y-dy)<Math.hypot(b.w,b.d))kept++}
 moved++
 if(moved===2){
  // Laid out again, it is still where it was put.
  civic.sync('c7de00000000000000000000000000c1');civic.sync('')
  assert.equal(m.houseAt(p[0]+sx,p[1]+sy,p[2]+sz),b.house,'still there')
  // Knocked down there, its heap lies there. The entry names the old place, and undo sets it up again.
  const n=edits().length;for(let i=0;i<60&&!pose(b.house).lost;i++)collapse.strike({house:b.house,point:p.map((v,i)=>v+now.shift[i])},things.hit(b.kind.tool))
  assert.equal(edits().length,n+1);const op=edits().at(-1).op;assert(Math.hypot(op[1]-b.x,op[2]-b.y)<Math.hypot(b.w,b.d),'an entry any page can read')
  assert(pose(b.house).lost);assert.equal(m.houseAt(p[0]+sx,p[1]+sy,p[2]+sz),0)
  forge.undo('remove');assert(!pose(b.house).lost);assert.equal(m.houseAt(p[0]+sx,p[1]+sy,p[2]+sz),b.house)
 }
 m.housesHome()
 assert.equal(m.houseAt(...p),b.house,'and back home');assert.deepEqual(pose(b.house).shift,[0,0,0])
}
assert(moved>=6&&kept>=3,'too few were carried '+[moved,kept])

// In the beam: aimed at, lifted, set down gently it stands, dropped from high up it is a heap.
const cabin=pose(village.slice(6).find(b=>!pose(b.house).lost&&wall(pose(b.house))).house),face=wall(cabin),[ex,ey,ez]=face.from,aimed=face.o.point
const line={x:ex,y:ey,z:ez,u:Math.sign(aimed[0]-ex)*Math.abs(aimed[0]-ex),v:aimed[1]-ey,w:0},len=Math.hypot(line.u,line.v);line.u/=len;line.v/=len
at(ex,ey,0,ez-1.6);s.feet=ez-1.6
if(collapse.loose(line,26)[0].why)assert.equal(collapse.loose(line,26)[0].hold(),undefined,'not with the player under its roof')
line.x-=5*line.u;line.y-=5*line.v;at(line.x,line.y,0,ez-1.6);s.feet=ez-1.6
const [o]=collapse.loose(line,26);assert.equal(o?.key,'house/'+cabin.house);assert(o.kg>1e3&&o.mid[3]>1,'weight and size '+[o.kg,o.mid[3]])
const body=o.hold();assert(body.alive())
const run=(t,v,o=body)=>{for(let i=0;i<t*30;i++){s.time+=1/30;if(v){const w=o.velocity();o.push([v[0]-w[0],v[1]-w[1],v[2]-w[2]])}collapse.frame()}}
collapse.frame();run(3,[4,0,1.4]);assert(body.at()[2]>o.mid[2]+3&&body.at()[0]>o.mid[0]+10,'it follows '+body.at())
assert.equal(m.houseNear(cabin.x,cabin.y,2,0)===cabin.house,false,'gone from its place')
run(2,[0,0,-2]);run(2);assert(!body.alive()&&!pose(cabin.house).lost,'put down whole')
const [u,v,z]=pose(cabin.house).shift;m.houseLift(cabin.house);const rest=m.houseRest(cabin.house,u,v,z);m.houseSet(cabin.house)
assert(Math.abs(rest-z)<.03,'on the ground '+[rest,z])
// Once more, from high up.
const far=collapse.loose({...line,x:line.x+u,y:line.y+v},30)[0];at(line.x+u,line.y+v,0);const drop=far.hold(),count=edits().length
run(4,[0,0,8],drop);run(5);assert(!drop.alive()&&pose(cabin.house).lost,'a long fall breaks it');assert.equal(edits().length,count+1)
console.log(moved+' houses carried off and back, '+kept+' doors went along')
