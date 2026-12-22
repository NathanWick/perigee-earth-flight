// Real local avatar, collision, truck suspension and civic controls. Keep the
// dial selection and local storage separate from the player's saved worlds.
import assert from 'node:assert/strict'
import {m,cityFixture} from './city-fixture.mjs'
const lib=cityFixture()
const {s,at,run,local,civic,buggy}=lib
const {buildings,parks,rise,floorZ,action,use}=civic.city
const z=floorZ(0)-.16
assert.equal(buildings.length+parks.length,61) // four lots share one clock square
assert.equal(new Set(buildings.map(b=>b.kind)).size,6)
assert.equal(new Set(buildings.flatMap(b=>b.floors.flat().map(r=>r.name))).size,8)
const close=(a,b,where='')=>assert(Math.abs(a-b)<.002,where+' expected '+b+' observed '+a)
let rooms=0,spots=0,stairs=0
function clearance(b,u,v,floor){
 const [x,y]=b.to(u,v),label=[b.name,u,v,floor].join(' ')
 close(m.footing(x,y,floor+.36),floor,label)
 assert(m.ceiling(x,y,floor)>floor+1.85,'headroom '+label)
 assert(m.frameAt(x,y),'floor missing from walking solver '+label)
}
for(const b of buildings){
 assert(b.clock||b.parking.length===2)
 for(const bay of b.parking){
  spots++
  const [x,y]=bay.center
  assert(bay.length>=7.5&&bay.width>=4.65)
  // Check the entire drive-in path at both mirrors, both doors and centre.
  for(const a of [-2.15,-1.5,0,1.5,2.15])for(let f=-12;f<3;f+=.5){
   const u=x+f*Math.sin(bay.yaw)+a*Math.cos(bay.yaw),v=y+f*Math.cos(bay.yaw)-a*Math.sin(bay.yaw)
   close(m.elevation(u,v),z,'parking '+[b.id,a,f])
   assert(m.ceiling(u,v,z)>z+2.45)
  }
 }
 for(let i=0;i<b.levels;i++){
  const floor=floorZ(i)
  for(let y=.42;y<6.61;y+=.26)clearance(b,0,y,floor)
  for(const room of b.floors[i]){
   rooms++
   const side=Math.sign(room.x)
   for(let x=.22;x<Math.abs(room.x);x+=.24)clearance(b,side*x,3.67,floor)
   clearance(b,room.x,room.y,floor)
   const a=action({walk:true,feet:floor,jump:0},...b.to(room.x,room.y))
   assert.equal(a?.room,room)
  }
  for(const side of [-1,1]){
   for(let x=0;x<4.8;x+=.33)clearance(b,side*x,6.52,floor)
   for(let y=6.7;y<b.d-1.2;y+=.23)clearance(b,side*4.8,y,floor)
  }
  if(i===b.levels-1)continue
  stairs++
  for(let j=0;j<15;j++)clearance(b,-3.15+(j+.5)*.42,b.d-1.6,floor+rise*(j+1)/15)
 }
}
// Walk the same stairs and ride the same lift the player uses, including
// the tallest building and the central landmark with a smaller footprint.
const advance=(n,input={})=>{for(let j=0;j<n;j++){s.time+=1/120;run(s,1/120,input)}}
const tallest=buildings.reduce((a,b)=>a.levels>b.levels?a:b)
for(const b of [buildings.at(-1),tallest]){
 const position=()=>b.from(...local())
 at(...b.to(0,-4),b.yaw,z)
 advance(300,{forward:1})
 assert(position()[1]>3.4,'could not walk in '+position())
 close(s.feet,floorZ(0))
 at(...b.to(0,3.67),b.yaw,floorZ(0))
 advance(186,{side:1})
 assert(position()[0]>4,'blocked room '+position())
 assert(use(s,...local()))
 const room=b.floors[0][1]
 if(room.trade)assert(lib.trades>0)
 else assert(room.index>0)
 at(...b.to(-4.8,b.d-1.6),b.yaw,floorZ(0))
 advance(360,{side:1})
 assert(position()[0]>4,'could not climb '+position())
 close(s.feet,floorZ(1))
 advance(360,{side:-1});advance(105)
 close(s.feet,floorZ(0))
 const rev=m.worldRevision()
 for(const i of [b.levels-1,1,0]){
  at(...b.to(0,8.34),b.yaw,floorZ(b.level))
  assert(use(s,...local()))
  lib.select(i)
  const start=s.feet
  let n=0
  while(b.level!==i&&n++<1800){
   const last=s.feet
   advance(1)
   assert(Math.abs(s.feet-last)<.09,'lift teleported')
   close(m.footing(...local(),s.feet+.01),s.feet)
  }
  assert.notEqual(start,s.feet)
  close(s.feet,floorZ(i),'lift arrival')
  advance(173,{forward:-1})
  assert(position()[1]<4.3,'blocked lift exit '+position())
 }
 assert.equal(rev,m.worldRevision(),'moving a platform rebuilt the world')
}
for(const bay of [tallest.parking[0],buildings[0].parking[1]]){
 at(...bay.approach,bay.yaw,z)
 buggy.toggle('buggy')
 assert(s.rover)
 const dist=()=>Math.hypot(local()[0]-bay.center[0],local()[1]-bay.center[1])
 for(let j=0;j<600;j++){
  const forward=s.v*s.v/46>dist()-.08&&s.v>.24?-1:dist()<.27?0:.35
  buggy.drive(s,1/120,{forward,handbrake:dist()<.27})
  if(dist()<.33&&s.v<.09)break
 }
 assert(dist()<.34&&s.v<.13&&s.rover.contacts===4,'parked in bay '+[dist(),s.v])
 buggy.toggle()
 assert(!s.rover&&dist()>1.8&&dist()<bay.width/2,'door clearance')
 const cars=JSON.parse(JSON.stringify(buggy.snapshot()))
 buggy.restore(cars)
 assert(buggy.board(),'can re-enter parked pickup after reload')
 buggy.toggle('buggy')
}
console.log(buildings.length+' public buildings, '+rooms+' furnished rooms, '+stairs+' stairs and '+spots+' parking spots. Walking, lift, controls and truck parking passed.')
