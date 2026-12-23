// Vehicles, timber and animals share one set of bodies. Drive the shipping
// suspension on simple ground, then the real engine, builds and journal.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const source=n=>read('public/'+n+'.js','utf8')
const spawn=Function('ground','kind','extra',source('bodies')+source('buggy')+`
 const fieldcraft={},s={body:0,walk:true,x:0,y:0,yaw:0,tilt:0,ship:{},jump:0,time:0},
 m={modified:()=>0,elevation:ground,terrainLevel:ground,waterDepth:()=>0,ceiling:()=>99999,footing:ground},
 alpine={local:q=>[q.x,q.y],height:q=>ground(q.x,q.y),hydro:()=>m,deflect:(q,x,y)=>[x,y]},
 chartMove=(q,x,y)=>{q.x+=x;q.y+=y},smooth=(a,b,x)=>Math.min(1,Math.max(0,(x-a)/(b-a))),
 surfaceDelta=(a,b,c)=>[0,0,999],setGeo=()=>{},notify=t=>{s.notice=t}
 Object.assign(fieldcraft,extra)
 buggy.toggle(kind)
 const park=(x,y,heading=0,kind='buggy')=>{
  const old={...s},b=s.rover
  delete s.rover;Object.assign(s,{x,y,yaw:heading,v:0,east:0,north:0})
  buggy.toggle(kind);const mine=s.rover;s.rover=mine
  const q={...s,rover:mine,coasting:false}
  // Leave through the real door, so the vehicle joins the parked fleet.
  buggy.toggle()
  Object.assign(s,old,{rover:b});return mine
 }
 return {s,buggy,park,tick(input={}){s.time+=1/120;buggy.coast(1/120);if(s.rover)buggy.drive(s,1/120,input)}}
`)
const flat=()=>0
const up=b=>Math.cos(b.rollAngle||0)/Math.hypot(1,b.pitch)
// Lowest drawn corner of the body, from the same numbers the renderer uses.
function clearance(b,ground=0){
 const c=1/Math.hypot(1,b.pitch),t=b.pitch*c,a=Math.cos(b.rollAngle),d=Math.sin(b.rollAngle)
 let low=Infinity
 for(const [f,r,u] of [[2.7,1,.75],[-2.7,1,.75],[2.7,1,1.4],[-2.7,1,1.56],[.27,.77,2.3],[1.75,1.28,0],[-1.75,1.28,0]])for(const k of [-1,1]){
  const z=u-.94
  low=Math.min(low,b.z+.94*c+t*f+(k*r*d+z*a)*c)
 }
 return low-ground
}
function settle(f,input={},steps=1400){for(let i=0;i<steps;i++)f.tick(input)}

// Slide sideways into a kerb. A slow slide stops, a fast one rolls over.
function trip(speed,kind){
 const f=spawn((x,y)=>x>1.7?.55:0,kind),{s}=f
 s.east=speed;s.v=speed
 let rolled=false
 for(let i=0;i<900;i++){f.tick({handbrake:true});rolled||=!!s.rover.toppled}
 return {f,rolled}
}
assert(!trip(3).rolled,'a gentle nudge against a kerb must not roll the truck')
for(const kind of ['buggy','tractor'])assert(trip(17,kind).rolled,kind+' should trip over a kerb at speed')
{
 const grapple=spawn((x,y)=>x>1.7?.55:0)
 grapple.buggy.setGrapple(true)
 grapple.s.east=grapple.s.v=17;settle(grapple,{handbrake:true},600)
 assert(!grapple.s.rover.toppled,'Grapple suspension keeps its promise')
}
// Lay the truck on each side and on its roof. It must come to rest on the
// ground, sleep, survive the save format and climb back with steering.
for(const angle of [1.6,-1.6,3.05]){
 const f=spawn(flat),{s,buggy}=f,b=s.rover
 Object.assign(b,{toppled:true,rollAngle:angle,spinRoll:0,spinPitch:0,z:1,w:null})
 settle(f)
 assert(b.toppled&&b.rested&&up(b)<.5,'stays down until someone rights it')
 assert(Math.abs(clearance(b))<.05,'body rests on the ground '+clearance(b))
 const pose=new Float32Array(40);buggy.pose(pose,s)
 assert(Math.abs(pose[25]-b.rollAngle)<1e-5&&pose[22]===0)
 const at=[s.x,s.y,b.z];settle(f,{},200)
 assert.deepEqual([s.x,s.y,b.z],at,'a resting wreck does not creep')
 const side=angle>2?1:Math.sign(b.rollAngle)
 let ticks=0
 while(b.toppled&&ticks++<900)f.tick({side})
 assert(!b.toppled&&ticks<700,'hold steering to right it')
 settle(f,{},240)
 assert(b.contacts===4&&Math.abs(b.roll)<.02&&Math.abs(b.z)<.05)
 for(let i=0;i<240;i++)f.tick({forward:1})
 assert(s.v>15,'drives away afterwards')
}
// Side slopes: stable below the balance point, over beyond it.
for(const [grade,falls] of [[.7,false],[1.05,false],[1.5,true]]){
 let k=0
 const f=spawn(x=>k*x),b=f.s.rover
 k=grade;b.roll=grade
 settle(f,{handbrake:true},60);const over=!!b.toppled
 assert.equal(over,falls,'side slope '+grade)
}
// One truck into another. Momentum is shared and neither passes through.
function ram(speed,heading,offset=0){
 const f=spawn(flat),{s,park}=f,other=park(offset,14,heading)
 s.north=s.v=speed
 let gap=Infinity,passed=0,first=null
 const q=()=>f.buggy.bodies().at(-1)
 for(let i=0;i<260;i++){
  const before=q().velocity[1],mine=s.north
  f.tick()
  const o=q();gap=Math.min(gap,Math.hypot(o.x-s.x,o.y-s.y))
  if(first==null&&o.velocity[1]>before+.4)first={before:mine,mine:s.north,theirs:o.velocity[1]}
 }
 return {first,gap,other,s,o:q()}
}
{
 const r=ram(12,0)
 assert(r.first&&Math.abs(r.first.mine+r.first.theirs-r.first.before)<.2,'momentum is conserved '+JSON.stringify(r.first))
 assert(r.first.theirs>r.first.mine&&r.gap>5.3,'the struck truck moves off ahead')
 const broad=ram(24,Math.PI/2)
 assert(broad.other.toppled,'a fast hit in the side rolls the struck truck')
 assert(!ram(4,Math.PI/2).other.toppled)
 const glance=ram(12,0,1.9)
 assert(Math.abs(glance.other.heading)>.05,'an off-centre hit turns it')
}
// Animals meet a parked truck as an obstacle. Whoever is inside leaves first.
{
 const f=spawn(flat),{s,buggy}=f
 buggy.toggle();s.x=30
 const placed=[],m={placedItem:(...a)=>placed.push(a)}
 let deer={x:.6,y:1,z:0,r:.4,push(nx,ny,d){this.x+=nx*d;this.y+=ny*d;return d}}
 settle(f,{},30)
 buggy.obstruct(m,()=>[deer]);assert.equal(placed.length,0,'wait for the animal')
 for(let i=0;i<80&&!placed.length;i++)buggy.obstruct(m,()=>[deer])
 assert(placed.length>=2&&Math.abs(deer.x)>1.6)
 for(const [x,y] of [[0,0],[0,2.5],[0,-2.5],[1,1]])assert(placed.some(p=>Math.hypot(p[0]-x,p[1]-y)<p[3]+.21))
 // The pilot walks up to the door and stops. From inside, out is open.
 assert(Math.abs(buggy.block({feet:0},-2,0,.6,0)[0]-.34)<.02)
 assert.deepEqual(buggy.block({feet:0},-1,0,-.1,0),[-.1,0])
 assert.deepEqual(buggy.block({feet:0},-2,0,0,.3),[0,.3])
}
console.log('Rollovers, righting, side slopes, truck impacts and parked obstacles passed')

// The real engine, builder, journal and driver.
const {game:first,wasm,data,restore}=await import('./timber-fixture.mjs')
let game=first
const ground=(x,y)=>wasm.terrainLevel(x,y)
const mid=p=>[0,1,2].map(i=>(p[i]+p[i+3])/2)
const log=id=>game.kit.shop.lookup(id)
const at=id=>mid(log(id).pose)
let next=0
const lay=(x,y,r,{z=ground(x,y)+r,yaw=0,len=4}={})=>{
 const token=String(++next).padStart(16,'0')+'0'.repeat(16)
 assert(game.forge.campEdit(0,0,[4,yaw,len*100,Math.round(r*100),0x70432a,...[x,y,z].map(n=>Math.round(n*1000)),0,0,0],234,token),'placed')
 return game.kit.address(token)
}
const run=(seconds,input={})=>{
 const s=game.s
 for(let i=0;i<seconds*60;i++){
  for(let j=0;j<2;j++){s.time+=1/120;game.buggy.coast(1/120);if(s.rover)game.buggy.drive(s,1/120,input)}
  game.frame(0)
 }
}
// Everything upright near a point: trunk, stump, small or large boulder.
const upright=(x,y)=>{const v=new Float32Array(wasm.memory.buffer,wasm.contactSites(x,y,0))
 return Array.from({length:v[0]},(_,i)=>{const [type,,,x,y,z,h,r]=v.subarray(1+8*i,9+8*i);return {type,x,y,z,h,r}})}
const lane=(x,y)=>![-10,0,10,20].some(d=>upright(x,y+d).some(o=>Math.abs(o.x-x)<3.2+o.r&&Math.abs(o.y-y-8)<16&&(!o.type||o.h>.17)))
let site
for(let x=-1500;x<1500&&!site;x+=5)for(let y=-3700;y<-3300&&!site;y+=5){
 if(!lane(x,y))continue
 const h=[[0,0],[0,14],[3,7],[-3,7],[0,-5],[0,22]].map(([a,b])=>ground(x+a,y+b))
 if(Math.max(...h)-Math.min(...h)<.25&&wasm.waterDepth(x,y)<=0&&wasm.waterDepth(x,y+14)<=0)site=[x,y]
}
assert(site,'a flat clearing')
const [X,Y]=site
const go=y=>{game.at(X,y);Object.assign(game.s,{feet:ground(X,y),jump:0,v:0,east:0,north:0});game.frame(0)}
const truck=(y=Y)=>{go(y);game.s.yaw=0;game.buggy.toggle('truck');assert(game.s.rover,game.notice)}
const fresh=()=>{const old=game;restore(new Map());({game}=fixture)
 wasm.resetWorld?.();go(Y);return old}
const fixture=await import('./timber-fixture.mjs')
go(Y)

// A loose log gives way. Lying under a second log, or bound to one, it holds.
const free=lay(X,Y+12,.31);run(1)
const loose=at(free)
truck();run(1.4,{forward:1});run(3,{handbrake:true})
assert(at(free)[1]>loose[1]+1,'the truck knocks a loose log ahead')
game.s.v=0;game.buggy.toggle('truck')
fresh()
const a=lay(X,Y+12,.33),b=lay(X,Y+12,.34,{z:ground(X,Y+12)+.66+.34})
assert(game.kit.shop.connect(log(a),log(b))&&game.forge.campEdit(...a,game.kit.shop.bind(log(a),log(b)),234),'bound')
run(1)
const wall=[at(a),at(b)]
truck();run(2.2,{forward:1})
assert.deepEqual([at(a),at(b)],wall,'a joined wall stands')
assert(game.local()[1]<Y+12-2.6,'and stops the truck at its bumper '+(game.local()[1]-Y))
// Reload the world with the truck parked against the wall. Nothing moves.
game.s.v=0;run(1,{handbrake:true});game.buggy.toggle()
run(1);game.kit.flush?.()
const world=new Map(data),fleet=JSON.parse(JSON.stringify(game.buggy.snapshot()))
restore(world);({game}=fixture);go(Y-20);game.buggy.restore(fleet);run(2)
assert.deepEqual([at(a),at(b)],wall,'a saved build stays where it was')
assert.deepEqual(new Map(data),world,'opening it writes nothing')
const kept=game.buggy.snapshot()[0]
assert(Math.abs(kept[1]-fleet[0][1])*6371000<.01,'the parked truck stays put')
// Roll that truck over in the record. An old record holds a zero there.
const over=JSON.parse(JSON.stringify(fleet));over[0][8+8]=1.7
game.buggy.restore(over);run(3)
const lying=game.buggy.snapshot()[0]
assert(Math.abs(lying[16])>1.4&&lying.length===fleet[0].length,'a rolled truck keeps its pose in the same save format')

// Throw a log at a parked truck, then drop one on its roof and drive off.
fresh()
truck();game.buggy.toggle();run(1)
go(Y-30)
const throwAt=(id,v)=>game.kit.dynamics.launch(log(id),()=>v)
const missile=lay(X,Y-9,.21,{z:ground(X,Y)+1.4});throwAt(missile,[0,9,2]);run(4)
assert(at(missile)[1]<Y-2.7,'the tailgate stops a thrown log')
const roof=lay(X,Y+.3,.22,{z:ground(X,Y)+3.3,len:3});throwAt(roof,[0,0,0]);run(4)
const resting=at(roof),lifted=resting[2]-ground(resting[0],resting[1])
assert(Math.abs(resting[1]-Y)<1.5&&lifted>2.3&&lifted<2.7,'a log can lie on the roof')
// Pull away. It travels with the truck or falls behind, and never hangs.
go(Y-3.4);game.buggy.board(game.buggy.nearby())
assert(game.s.rover,'back in the truck')
run(2,{forward:1,boost:true});run(4,{handbrake:true})
{
 const p=at(roof),h=p[2]-ground(p[0],p[1])
 assert(Math.abs(p[1]-resting[1])>.5||h<.5,'it left its place on the roof')
 const [tx,ty]=game.local()
 assert(h<.35||Math.hypot(p[0]-tx,p[1]-ty)<3.4,'nothing hangs in the air '+h)
}
// Wild and tame animals use the engine's own obstacle query.
{
 fresh();truck();game.buggy.toggle();run(1);go(Y-30)
 const z=ground(X,Y),blocked=()=>[[0,0],[1,2],[-1,-2]].map(([x,y])=>wasm.petObstacle(X+x,Y+y,z,.3))
 wasm.clearPlaced();assert.deepEqual(blocked(),[0,0,0])
 game.buggy.obstruct(wasm,()=>[]);assert.deepEqual(blocked(),[1,1,1])
 assert.equal(wasm.petObstacle(X+2.6,Y,z,.3),0);wasm.clearPlaced()
}
// Cost of driving beside a large build, against the same drive without one.
function cost(){
 go(Y);game.s.yaw=0;game.buggy.toggle('truck')
 const t=[]
 for(let k=0;k<5;k++){const start=performance.now();for(let i=0;i<240;i++){game.s.time+=1/120;game.buggy.drive(game.s,1/120,{side:1,forward:.4})}t.push((performance.now()-start)/240)}
 game.s.v=0;game.s.rover.contacts=4;game.buggy.toggle('truck')
 return t.sort((a,b)=>a-b)[2]
}
fresh();const open=cost();fresh()
for(let i=0;i<200;i++)lay(X+14+(i%5)*.7,Y+(i%40)*.7,.15,{z:ground(X+14,Y)+.15+.3*(i%8)})
game.kit.dynamics.clear()
const busy=cost()
console.log('Real timber: loose log, joined wall, parked truck, save, roof passed',{driveMs:open.toFixed(3),beside200Logs:busy.toFixed(3)})
assert(busy<1,'driving near a build stays well inside a frame')

// A rail stored on edge, with its length as the width or the thickness, is the
// same rail. It used to reach as an invisible wall across the open lane.
{
 const kit=Function(source('bodies')+';return physicalBodies')(),geo=Function(source('joinery')+';return createJoinery()')()
 const hull=kit.hull({x:3,y:-4.7,z:0,yaw:-1.17,pitch:0,roll:0,length:2.8,width:1.36,low:.12,high:2.3})
 const along=[-10,0,.81,10,0,.81,.065,0,4,0,1,0,.08],wide=[0,0,.75,0,0,.88,10,0,4,1,0,0,.08],thick=[0,0,.75,0,0,.88,.08,0,4,0,1,0,10]
 const gaps=[along,wide,thick].map(p=>kit.member(hull,p,geo.bounds,3)?.gap)
 assert(gaps[0]>1.5,'the rail is two metres away');for(const g of gaps)assert(Math.abs(g-gaps[0])<.05,'one rail, three ways to store it: '+gaps)
 console.log('Rails stored on edge have the same outline')
}
