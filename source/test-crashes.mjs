// Drive the real vehicles into things and compare with real cars: how fast
// they start and stop, what a drop or a trip does, which trunks go over, how
// the body folds, what breaks off, and what water does to them.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {m as engine} from './earth-fixture.mjs'
const code=['bodies','pieces','crumple','buggy'].map(n=>read('public/'+n+'.js','utf8')).join('')
const spawn=Function('ground','kind','kit',code+`
 const fieldcraft=kit,s={body:0,lat:0,lon:0,h:0,feet:0,walk:true,x:0,y:0,yaw:0,tilt:0,ship:{},jump:0,time:0},
 m={modified:()=>0,elevation:ground,terrainLevel:ground,waterDepth:kit.depth||(()=>0),ceiling:()=>99999,footing:ground},
 alpine={local:q=>[q.x,q.y],height:q=>ground(q.x,q.y),hydro:()=>m,deflect:(q,x,y)=>[x,y]},
 chartMove=(q,x,y)=>{q.x+=x;q.y+=y},smooth=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)},
 surfaceDelta=()=>[0,0,999],notify=t=>{s.notice=t}
 buggy.toggle(kind)
 return {s,buggy,pieces,crumple,physicalBodies,tick(input={}){s.time+=1/120;buggy.coast(1/120);if(s.rover)buggy.drive(s,1/120,input)}}`)
const flat=()=>0
function run(kind,o={}){
 const f=spawn(o.ground||flat,kind,o.kit||{}),{s}=f,b=s.rover
 s.v=o.v||0;if(o.aside)s.east=s.v;else s.north=s.v
 Object.assign(f,{b,air:0,height:0,turned:0,time:0});let last=0,air=0
 for(let i=0;i<(o.ticks||900);i++){
  f.tick(o.input||{});f.time=i/120
  air=b.contacts?0:air+1;f.air=Math.max(f.air,air/120)
  const at=b.rollAngle||Math.atan(b.roll),d=at-last;last=at
  f.turned+=Math.atan2(Math.sin(d),Math.cos(d));f.height=Math.max(f.height,b.z-(o.ground||flat)(s.x,s.y))
  if(o.until?.(s,b))break
 }
 f.lost=n=>f.crumple.has(b,n);f.dead=!!b.wreck?.dead
 return f
}
const fast=s=>s.v>27.78
{
 for(const [kind,quick,slow] of [['buggy',4.5,7],['roadster',3,4.5]]){
  const f=run(kind,{ticks:2400,input:{forward:1},until:fast});assert(f.time>quick&&f.time<slow,kind+' reaches 100 km/h in '+f.time)
  const b=run(kind,{v:27.78,ticks:2400,input:{forward:-1},until:s=>s.v<.6});assert(b.s.y>30&&b.s.y<48,kind+' stops in '+b.s.y+' m')
  let g=0;run(kind,{v:20,ticks:240,input:{side:1,forward:.3},until:(s,b)=>{g=Math.max(g,s.v*Math.abs(b.yawRate)/9.81)}});assert(g>.8&&g<1.4,kind+' corners at '+g+' g')
 }
 const l=run('buggy').buggy.limits(run('buggy').s);assert(l.turnRadius(20)>l.turnRadius(3)&&l.brake<11)
}
// Off a cliff: free fall takes sqrt(2h/g), and the nose drops on the way.
{
 const cliff=(x,y)=>y<30?12:0,f=run('buggy',{ground:cliff,v:15})
 assert(f.air>1.3&&f.air<1.9,'12 m takes about 1.6 s, not '+f.air)
 assert(run('buggy',{ground:cliff,v:30}).dead,'a fast drop of 12 m wrecks a truck')
 const step=run('buggy',{ground:(x,y)=>y<30?1:0,v:12});assert(!step.b.wreck?.lost,'a metre does not')
 // Games hear of a wreck once.
 const told=[];globalThis.signals={report:(name,fact)=>told.push([name,fact()])}
 run('buggy',{ground:cliff,v:30});delete globalThis.signals
 assert.deepEqual(told,[['vehicle',{outcome:'wrecked',kind:'buggy',driver:'player'}]])
 // The same fall on the Moon.
 const moon=spawn(cliff,'buggy',{});moon.physicalBodies.pull=.165;moon.s.v=moon.s.north=15
 let air=0;for(let i=0;i<1500;i++){moon.tick();if(!moon.s.rover.contacts)air++}
 assert(air/120>3.4,'gravity can be changed '+air/120);assert(!moon.b?.wreck?.lost)
}
// Tripped by a kerb while sliding sideways. The body rolls along the ground.
for(const v of [10,17,25,35]){
 const f=run('buggy',{ground:x=>x>1.7?.55:0,v,aside:true,ticks:1600,input:{handbrake:true}})
 assert(f.air<.35&&f.height<1.2,v+' m/s: never spins in the air '+f.air+' '+f.height)
 assert(Math.abs(f.turned)<6.3*(v<30?1.05:2.1),v+' m/s: turns '+f.turned/6.283)
 if(v===10)assert(!f.b.toppled)
 if(v>=17)assert(Math.abs(f.turned)>1.2,'a real trip rolls it')
 assert(f.s.v<.5,'and it comes to rest')
}
// Trunks. Small ones break, large ones stop the vehicle.
const crash=(kind,r,v,input={},y=12)=>{
 const tree={type:0,x:.4,y,z:0,h:9,r},log=[]
 const f=run(kind,{v,input,kit:{columns:()=>tree.gone?[]:[tree],ramTree:(o,a,b,down)=>{log.push(down);if(down){tree.gone=true;return 'k'}}}})
 return {...f,fell:!!tree.gone,shook:log.includes(false),lost:f.lost}
}
{
 const twig=crash('buggy',.09,14);assert(twig.fell&&twig.s.y>20&&!twig.dead,'a sapling barely slows a truck')
 const mid=crash('buggy',.2,16);assert(mid.fell,'16 m/s fells 40 cm')
 const slow=crash('buggy',.35,8);assert(!slow.fell&&slow.shook&&slow.s.y<12&&slow.lost('front')&&!slow.lost('engine'),'at 8 m/s the bumper goes')
 const hard=crash('buggy',.4,28);assert(!hard.fell&&hard.dead&&hard.s.y<12.4&&hard.lost('hood')&&hard.lost('engine'),'at 28 m/s the front is gone')
 assert(hard.pieces.list.length>=5,'parts are separate things now')
 assert(hard.pieces.list.every(p=>p.asleep&&p.p[2]>-.1&&p.p[2]<2.5),'and come to rest on the ground')
 assert(hard.b.wreck.cage.some(n=>Math.abs(n)>.4),'the nose is dented')
 for(let i=0;i<240;i++)hard.tick({forward:-1});assert(hard.s.v<.5,'a wreck no longer drives')
 const push=crash('tractor',.4,5,{forward:1});assert(push.fell&&push.s.y>13&&!push.dead,'a tractor walks through it')
 assert(!crash('buggy',.4,2,{},3.4).b.wreck?.crush?.some(n=>n>.02),'parking against a tree leaves no mark')
}
// A tree that has to stay up stops the vehicle without wrecking it.
for(const kind of ['buggy','tractor']){
 const tree={type:0,x:.4,y:12,z:0,h:9,r:.1},f=run(kind,{v:12,input:{forward:1},kit:{columns:()=>[tree],ramTree:()=>{}}})
 assert(f.s.y<12&&!f.dead,'a sapling that stays up wrecks nothing')
}
// One thing becomes many, and a piece can become something else.
{
 const f=spawn(flat,'buggy',{});let born
 f.pieces.launch(null,{shape:'engine',at:[20,20,3],velocity:[2,0,0],born:p=>{born=p;return true}})
 for(let i=0;i<900&&!born;i++)f.tick()
 assert(born&&Math.abs(born.position[2]-.3)<.25&&!f.pieces.list.length,'lands, then hands over')
}
// Water. The ground the map reports there is the waterline, the bed is below.
{
 const lake={depth:(x,y)=>Math.max(0,Math.min(4,(y-10)*.3))},ford={depth:(x,y)=>y>8&&y<20?.6:0}
 assert(run('buggy',{kit:ford,input:{forward:1}}).s.y>40,'a truck fords 60 cm')
 for(const [kind,floats] of [['buggy',true],['roadster',true],['tractor',false]]){
  const f=spawn(flat,kind,{...lake}),b=f.s.rover;f.s.v=f.s.north=8;let afloat=0,sunk=0
  const told=[];globalThis.signals={report:(name,fact)=>told.push(fact().outcome)}
  for(let i=0;i<120*40;i++){f.tick({forward:f.s.y<15?.5:0});if(b.wet&&!b.contacts)afloat++;if(!sunk&&b.z<-3.5)sunk=i/120}
  assert(floats?afloat/120>8&&sunk>12:sunk&&sunk<15,kind+' floats '+afloat/120+' s, down at '+sunk)
  delete globalThis.signals;assert.deepEqual(told,['flooded'],'games hear of it once')
  assert(Math.abs(b.z+4)<.2&&f.s.v<.2&&b.drowned&&!b.wreck,kind+' rests on the bed')
  const y=f.s.y;for(let i=0;i<600;i++)f.tick({forward:-1});assert(Math.abs(f.s.y-y)<.5,'a drowned motor does not pull')
  if(kind!=='buggy')continue
  // It can be fetched, and runs again once it has drained.
  b.grapple=true;for(let i=0;i<120*30;i++)f.tick({forward:-1})
  assert(f.s.y<5&&!b.drowned&&!b.flood,'crawls ashore '+f.s.y)
  const rows=f.buggy.snapshot();f.buggy.validate(rows)
 }
 // Loose parts: a tyre comes up, an engine goes down.
 const f=spawn(flat,'buggy',{depth:()=>5})
 for(const shape of ['wheel','engine'])f.pieces.launch(null,{shape,at:[9,9,-2],velocity:[0,0,0]})
 for(let i=0;i<1200;i++)f.tick()
 const [tyre,motor]=f.pieces.list;assert(tyre.p[2]>-.5&&tyre.p[2]<.5,'a tyre floats '+tyre.p[2]);assert(motor.p[2]<-4.3,'an engine sinks '+motor.p[2])
 // Jet ski: a real one passes 50 km/h in two to three seconds.
 const j=spawn(flat,'ski',{depth:()=>5}),q=j.s;let t=0;while(q.v<13.9&&t<1200){j.tick({forward:1});t++}
 assert(t/120>1.7&&t/120<3.2,'50 km/h in '+t/120);for(let i=0;i<1800;i++)j.tick({forward:1})
 assert(q.v>20&&q.v<28);const y=q.y;while(q.v>2)j.tick();assert(q.y-y>25&&q.y-y<110,'glides on for '+(q.y-y))
 // Dropped from four metres it dives under, comes up and settles.
 const b=q.rover;b.z=4;b.vz=0;b.contacts=0;let low=9;for(let i=0;i<600;i++){j.tick();low=Math.min(low,b.z)}
 assert(low<-.2&&low>-1&&Math.abs(b.z)<.15,'splash '+low+' '+b.z)
}
// Damage is never part of a saved world.
{
 const f=crash('buggy',.4,28);f.buggy.toggle()
 const fresh=spawn(flat,'buggy',{});fresh.buggy.toggle()
 assert.equal(f.buggy.snapshot()[0].length,fresh.buggy.snapshot()[0].length)
 f.buggy.validate(JSON.parse(JSON.stringify(f.buggy.snapshot())))
}
// Both sides agree about the shared memory.
{
 const {dentCage,pieceRows,memory}=engine,f=crash('roadster',.4,28)
 assert(dentCage()+13*4*(2+3*f.crumple.count)<memory.buffer.byteLength&&pieceRows())
 const h=read('source/crumple.h','utf8'),[a,b,c]=f.crumple.size
 assert(h.includes(`A=${a},B=${b},C=${c}`))
 f.crumple.draw(engine,0,f.b);f.pieces.draw(engine,0,0)
 assert.equal(new Float32Array(memory.buffer,dentCage(),1)[0],1);assert(new Float32Array(memory.buffer,pieceRows(),1)[0]>=5)
 f.crumple.draw(engine,0,null);assert.equal(new Float32Array(memory.buffer,dentCage(),1)[0],0)
}
console.log('Real speeds, drops, trips, trunks, dents, loose parts and water passed')
