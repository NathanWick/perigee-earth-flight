// The full-size city, as its residents use it: every room can be reached on
// foot, lifts arrive, shops trade, streets drive and a crossing takes as long
// as the same distance would. Uses the real avatar, collision and controls.
import assert from 'node:assert/strict'
import {m,cityFixture} from './city-fixture.mjs'
const lib=cityFixture(),{s,at,run,local,civic,buggy}=lib,city=civic.city
const words=()=>new Int32Array(m.memory.buffer),reals=()=>new Float32Array(m.memory.buffer)
const total=m.metroTotal(),ground=city.grade,all=Array.from({length:total},(_,k)=>city.where(k,0,0,ground))
const close=(a,b,where='')=>assert(Math.abs(a-b)<.01,where+' expected '+b+' observed '+a)
const counts=all.reduce((a,w)=>(a[w.kind]=(a[w.kind]||0)+1,a),{})
assert(total>4000,'the city lost most of its buildings')
assert.equal(Object.keys(counts).length,14)

// Scale. A person walks about 1.4 m/s and needs near half an hour.
assert(city.span[0]>2300&&city.span[0]<2400&&city.span[1]>1550)
const minutes=city.span[0]/1.4/60
assert(minutes>25&&minutes<32)
assert(Math.max(...all.map(w=>w.levels))>=25)

// Two buildings never share ground, and all stand on the level pad.
const size=m.metroLotSize()/4,start=m.metroLots()/4,plots=[]
for(let k=0;k<total;k++){const f=reals(),o=start+k*size,turn=words()[o+11]&1;plots.push([f[o],f[o+1],f[o+(turn?3:2)]/2,f[o+(turn?2:3)]/2])}
const buckets=new Map()
plots.forEach((p,k)=>{const key=Math.floor(p[0]/80)+','+Math.floor(p[1]/80);buckets.set(key,[...(buckets.get(key)||[]),k])})
plots.forEach((p,k)=>{
 const i=Math.floor(p[0]/80),j=Math.floor(p[1]/80)
 for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++)for(const n of buckets.get(a+','+b)||[])if(n>k){
  const q=plots[n]
  assert(Math.abs(p[0]-q[0])>=p[2]+q[2]-.02||Math.abs(p[1]-q[1])>=p[3]+q[3]-.02,'buildings overlap '+[k,n])
 }
 close(m.terrainLevel(p[0],p[1]),ground,'foundation')
})

// Flood each sampled floor from its door, stair or lift with a body's width.
const cell=.2,seenRooms=new Map()
function stand(x,y,z){
 const f=m.footing(x,y,z+.5)
 if(f<z-.6||m.ceiling(x,y,f)<f+1.8)return
 for(const [a,b] of [[.17,0],[-.17,0],[0,.17],[0,-.17]])if(m.ceiling(x+a,y+b,f+.5)<f+1.8)return
 return f
}
function flood([sx,sy],sz,box,top){
 const seen=new Map(),queue=[[0,0,sz]]
 while(queue.length){
  const [i,j,z]=queue.pop()
  for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const x=sx+(i+a)*cell,y=sy+(j+b)*cell
   if(x<box[0]||x>box[2]||y<box[1]||y>box[3])continue
   const f=stand(x,y,z)
   if(f===undefined||f>top)continue
   const key=i+a+','+(j+b)+','+Math.round(f*1.2)
   if(!seen.has(key)){seen.set(key,[x,y,f]);queue.push([i+a,j+b,f])}
  }
 }
 return [...seen.values()]
}
let rooms=0,climbs=0
const sampled={}
for(let n=0;n<total;n++){
 // A stride keeps the sample spread over the whole plan.
 const k=n*1999%total,w=all[k]
 if((sampled[w.kind]=(sampled[w.kind]||0)+1)>2)continue
 for(const level of new Set([0,w.levels>1?1:0,w.levels-1])){
  const z=m.metroLevelHeight(k,level),next=level<w.levels-1?m.metroLevelHeight(k,level+1):z+.3
  const count=m.metroRoomCount(k,level),o=m.metroRooms(k,level)/4,list=[]
  for(let i=0;i<count;i++)list.push({box:[...reals().slice(o+i*6,o+i*6+4)],use:words()[o+i*6+4]})
  const from=level&&w.lifted?w.landing:w.door
  const box=list.reduce((a,r)=>[Math.min(a[0],r.box[0]-.5),Math.min(a[1],r.box[1]-.5),Math.max(a[2],r.box[2]+.5),Math.max(a[3],r.box[3]+.5)],[from[0]-.5,from[1]-.5,from[0]+.5,from[1]+.5])
  const reached=flood(from,level&&w.lifted?z:ground,box,(w.lifted?next:m.metroLevelHeight(k,w.levels-1))+.1)
  for(const r of list){
   const free=reached.filter(p=>Math.abs(p[2]-z)<.1&&p[0]>r.box[0]+.1&&p[0]<r.box[2]-.1&&p[1]>r.box[1]+.1&&p[1]<r.box[3]-.1).length
   assert(free>=8,'closed room '+[k,w.kind,level,r.use,...r.box])
   seenRooms.set(r.use,(seenRooms.get(r.use)||0)+1);rooms++
  }
  if(level<w.levels-1){assert(reached.some(p=>Math.abs(p[2]-next)<.02),'no way up '+[k,w.kind,level]);climbs++}
 }
}
assert(seenRooms.size>=18,'room variety '+seenRooms.size)

const advance=(n,input={})=>{for(let j=0;j<n;j++){s.time+=1/120;run(s,1/120,input)}}
const heading=w=>{const x=w.landing[0]-w.door[0],y=w.landing[1]-w.door[1];return Math.abs(x)>Math.abs(y)?Math.atan2(x,0):Math.atan2(0,y)}
const tallest=all.reduce((a,b)=>b.lifted&&b.kind===0&&b.levels>a.levels?b:a)
// Through the front door, up the lift to the roof and back down.
{
 const w=tallest,yaw=heading(w)
 at(w.door[0]-3*Math.sin(yaw),w.door[1]-3*Math.cos(yaw),yaw,ground)
 advance(330,{forward:1})
 assert.equal(m.metroLotAt(...local()),w.lot,'could not walk in')
 close(s.feet,m.metroLevelHeight(w.lot,0))
 at(...w.landing,yaw,m.metroLevelHeight(w.lot,0))
 const revision=m.worldRevision()
 for(const level of [w.levels,1,0]){
  const a=civic.action(s,...local())
  assert(a?.elevator,'no lift call at '+[level,s.feet])
  assert(city.travel(s,a,level))
  let n=0
  while(city.riding&&n++<9000){const last=s.feet;advance(1);assert(Math.abs(s.feet-last)<.2,'lift teleported')}
  close(s.feet,m.metroLevelHeight(w.lot,level),'lift arrival')
  assert(n>120&&n<120*40)
  advance(170,{forward:1})
  assert(Math.hypot(local()[0]-w.lift[0],local()[1]-w.lift[1])>1.2,'blocked lift exit '+level)
  close(s.feet,m.metroLevelHeight(w.lot,level),'left the floor')
  at(...w.landing,yaw,s.feet)
 }
 assert.equal(revision,m.worldRevision(),'a lift rebuilt the world')
 // The dial splits a tall building into tens.
 assert(civic.use(s,...local()))
 // The roof has its own place after the last ten.
 lib.select(Math.floor(w.levels/10)+1)
 assert(city.riding)
 for(let n=0;city.riding&&n<9000;n++)advance(1)
 close(s.feet,m.metroLevelHeight(w.lot,w.levels),'roof')
}
// Shops and the market rows trade. Quiet streets don't.
{
 const w=all.find(w=>w.kind===1&&[...Array(m.metroRoomCount(w.lot,0)).keys()].some(i=>words()[m.metroRooms(w.lot,0)/4+i*6+4]>=32))
 const o=m.metroRooms(w.lot,0)/4,i=[...Array(m.metroRoomCount(w.lot,0)).keys()].find(i=>words()[o+i*6+4]>=32),b=reals().slice(o+i*6,o+i*6+4)
 const x=(b[0]+b[2])/2,y=(b[1]+b[3])/2
 at(x,y,0,m.metroLevelHeight(w.lot,0))
 assert(civic.trading(x,y)&&/·/.test(civic.name(x,y,s.feet)))
 const before=lib.trades
 assert(civic.use(s,x,y)&&lib.trades>before)
 at(...city.square,0,ground)
 assert(city.stalls.every(p=>civic.trading(...p))&&!civic.trading(...city.square))
}
// The square stays clear around its dragon. test-dragon.mjs covers the body.
for(let x=-18;x<=18;x+=2)for(let y=-46;y<=38;y+=2){
 const p=[city.square[0]+x,city.square[1]+y]
 if(Math.hypot(p[0]-civic.dragon.x,p[1]-civic.dragon.y)<20)continue
 close(m.footing(...p,ground+.3),ground,'square')
 assert(m.ceiling(...p,ground)>ground+16)
}
// Both kinds of street carry a pickup from edge to edge.
for(const [x,y,yaw] of [[city.west+4*city.pitch[0]+1.6,city.south-6,0],[city.west-9,city.south+7*city.pitch[1]-1.7,Math.PI/2]]){
 const far=yaw?[city.west+city.span[0]+9,y]:[x,city.south+city.span[1]+6]
 for(let t=0;t<=1;t+=.0005){
  const u=x+(far[0]-x)*t,v=y+(far[1]-y)*t
  for(const side of [-1,0,1]){
   const p=yaw?[u,v+side]:[u+side,v]
   close(m.elevation(...p),ground,'street')
   assert(m.ceiling(...p,ground)>ground+2.5,'blocked street '+p)
  }
 }
 at(x,y,yaw,ground)
 buggy.toggle('buggy')
 assert(s.rover)
 const [a,b]=local()
 for(let j=0;j<1200;j++)buggy.drive(s,1/120,{forward:.5})
 assert(Math.hypot(local()[0]-a,local()[1]-b)>25,'truck is stuck')
 for(let j=0;j<900&&Math.abs(s.v)>.1;j++)buggy.drive(s,1/120,{handbrake:true})
 buggy.toggle()
}
// A blast takes the building it reaches and leaves its neighbours.
{
 const w=tallest,p=plots[w.lot],near=all.find(q=>q.lot!==w.lot&&Math.hypot(plots[q.lot][0]-p[0],plots[q.lot][1]-p[1])>70)
 assert(m.metroPlan(w.lot,2)&&words()[m.metroPlan(w.lot,2)/4]>20)
 assert(m.edit(Math.round(p[0]),Math.round(p[1]),5,44))
 assert(m.metroLost(w.lot)&&!m.metroLost(near.lot))
 assert.equal(words()[m.metroPlan(w.lot,2)/4],0,'rooms outlived their building')
 assert(m.footing(p[0],p[1],ground+30)<ground,'floors outlived their building')
 assert(!civic.action({walk:true,jump:0,feet:ground+.16},...w.landing))
 m.resetWorld()
 assert(!m.metroLost(w.lot))
}
// Browsers without WebGL draw small windows from retained layers and large
// ones directly. Both must show the same skyline from the square.
{
 const c=new Float32Array(m.memory.buffer,m.config(),256),w=384,h=216,keep=c.slice()
 const frame=small=>{
  c.fill(0)
  c.set([city.square[0],city.square[1]-34,1.72,8,.1,.1,1.235,1,0,0,0,0,1,0,1,0,0]);c[20]=1;c[21]=ground;c[128]=small
  c.set([1,.4,.3,.86,1,.47,.4,.3,.86],170)
  let a=m.prepareFrame(w,h,0,0)
  for(let i=0;i<10;i++){const b=m.visualPass(i);m.rasterPass(a,b);a=b}
  m.finishFrame()
  return new Uint8Array(m.memory.buffer,m.framebuffer(),w*h/2*4).slice()
 }
 const direct=frame(0),retained=frame(1);let off=0
 for(let i=0;i<direct.length;i+=4)off+=Math.abs(direct[i]-retained[i])+Math.abs(direct[i+1]-retained[i+1])>40
 assert(off<direct.length/4*.1,'skyline missing from small software windows: '+(off/direct.length*400).toFixed(0)+'%')
 c.set(keep)
}
console.log(total+' buildings on '+city.columns*city.rows+' blocks, '+minutes.toFixed(0)+' minutes across at a real walk. '+rooms+' sampled rooms and '+climbs+' stairs reached. Lift, shops, square, streets and damage passed.')
