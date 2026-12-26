// Drive the real vehicles into things and compare with real cars: how fast
// they start and stop, what a drop or a trip does, which trunks go over, how
// the body folds, what breaks off, and what water does to them.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {m as engine} from './earth-fixture.mjs'
const code=['kinds','things','bodies','pieces','crumple','aiming','buggy'].map(n=>read('public/'+n+'.js','utf8')).join('')
const spawn=Function('ground','kind','kit',code+`
 const fieldcraft=kit,s={body:0,lat:0,lon:0,h:0,feet:0,walk:true,x:0,y:0,yaw:0,tilt:0,ship:{},jump:0,time:0},
 m={modified:()=>0,elevation:ground,terrainLevel:ground,waterDepth:kit.depth||(()=>0),ceiling:()=>99999,footing:ground,...kit.map},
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
// Off a cliff. Vehicles drop 2.2 times faster than free fall, sqrt(2h/2.2g),
// because Nathan wants them heavy. The nose drops on the way.
{
 const cliff=(x,y)=>y<30?12:0,f=run('buggy',{ground:cliff,v:15})
 assert(f.air>.8&&f.air<1.25,'12 m takes about 1.1 s, not '+f.air)
 assert(run('buggy',{ground:cliff,v:30}).dead,'a fast drop of 12 m wrecks a truck')
 const step=run('buggy',{ground:(x,y)=>y<30?1:0,v:12});assert(!step.b.wreck?.lost,'a metre does not')
 // Games hear of a wreck once.
 const told=[];globalThis.signals={report:(name,fact)=>told.push([name,fact()])}
 run('buggy',{ground:cliff,v:30});delete globalThis.signals
 assert.deepEqual(told,[['vehicle',{outcome:'wrecked',kind:'buggy',driver:'player'}]])
 // The same fall on the Moon.
 const moon=spawn(cliff,'buggy',{});moon.physicalBodies.pull=.165;moon.s.v=moon.s.north=15
 let air=0;for(let i=0;i<1500;i++){moon.tick();if(!moon.s.rover.contacts)air++}
 assert(air/120>2.2,'gravity can be changed '+air/120);assert(!moon.b?.wreck?.lost)
}
// Getting air takes a real jump and real speed.
{
 const hump=(x,y)=>y>30&&y<42?.8*Math.sin(Math.PI*(y-30)/12)**2:0,hill=(x,y)=>y>30&&y<90?4*Math.sin(Math.PI*(y-30)/60)**2:0
 const ramp=(x,y)=>y>30&&y<42?(y-30)*.2:0,air=(ground,v)=>run('buggy',{ground,v,input:{forward:.4}}).air
 assert.equal(air(hump,13),0,'a hump at 47 km/h keeps the wheels down');assert.equal(air(hill,30),0,'and so does a hill at 108')
 assert(air(ramp,25)>.4&&air(ramp,25)<.8&&air(ramp,35)>air(ramp,18),'a ramp at speed still jumps')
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
// The same crashes as in real tests, starting right in front of the obstacle.
// Folding in metres. NHTSA drove a Cybertruck into a flat wall at 35 mph (.445)
// and sideways onto a pole at 20 mph (.188). FHWA drove a Ford F-150 (.79) and a
// Chevrolet C2500 (.80) into a pole at 45 and 48 km/h. All of them kept their
// wheels, and so does a truck that lands from five metres.
{
 const names=[0,1,2,3].map(i=>'wheel'+i),hit=(kind,v,o={})=>{
  const post={type:0,x:o.aside?1.92:o.x||0,y:o.aside?0:5.2,z:0,h:9,r:.45},wall=o.what==='wall'
  const f=run(kind,{v,aside:o.aside,ground:wall?(x,y)=>y>5.2?4:0:o.ground,kit:{columns:()=>wall||o.ground?[]:[post],ramTree:()=>{}},input:o.input})
  return {...f,fold:f.b.wreck?.crush[o.aside?3:0]||0,wheels:names.filter(f.lost).length}
 }
 for(const [what,v,o,real,off] of [['flat wall at 56 km/h',15.6,{what:'wall'},.445,.05],['pole at 45 km/h',12.5,{},.79,.06],['pole at 48 km/h',13.3,{},.8,.06],['side pole at 32 km/h',8.9,{aside:true},.188,.05]]){
  const f=hit('buggy',v,o);assert(Math.abs(f.fold-real)<off,what+' folds '+f.fold+' m, really '+real);assert.equal(f.wheels,0,what+' keeps the wheels')
 }
 for(const kind of ['buggy','roadster','tractor']){
  for(const [v,o] of [[4,{what:'wall'}],[8,{what:'wall'}],[22,{what:'wall'}],[6,{}],[9,{}],[18,{}],[25,{}],[12,{x:1.15}],[14,{aside:true}]])assert.equal(hit(kind,v,o).wheels,0,kind+' keeps its wheels at '+v+' '+JSON.stringify(o))
  for(const h of [1,3,5])assert.equal(hit(kind,15,{ground:(x,y)=>y<6?h:0}).wheels,0,kind+' keeps its wheels in a drop of '+h+' m')
  // Along the race track, over its jump and its islands.
  engine.racewayEnabled(1);const land=(x,y)=>engine.elevation(x,y)
  for(const [x,y,back] of [[-170,-135,0],[-366,150,1],[-350,120,1],[-360,-140,0]])for(const v of [15,25,32]){
   const f=spawn((a,b)=>land(x+(back?-a:a),y+(back?-b:b)),kind,{});f.s.v=f.s.north=v
   for(let i=0;i<500;i++)f.tick({forward:f.s.v<v?.6:0})
   assert.equal(names.filter(n=>f.crumple.has(f.s.rover,n)).length,0,kind+' keeps its wheels on the track at '+v+' from '+x)
  }
  engine.racewayEnabled(0)
 }
 assert.equal(hit('buggy',18,{x:1.15}).wheels,1,'a pole right in front of a wheel takes it off at 64 km/h')
 assert(hit('buggy',34).dead&&hit('buggy',34).wheels,'far beyond any test, wheels go too')
}
// Loose parts go on the way the vehicle was going, each a little differently.
{
 let back=0,all=0;const places=new Set
 for(const [x,r,v] of [[.2,.45,16],[.2,.45,24],[1,.45,24],[-.9,.4,30],[.4,.6,30],[0,.5,20]]){
  const tree={type:0,x,y:12,z:0,h:9,r},f=run('buggy',{v,kit:{columns:()=>[tree],ramTree:()=>{}}})
  for(const p of f.pieces.list){all++;if(p.p[1]<9)back++;places.add(Math.round(p.p[0]*4))
   if(p.shape==='wheel')assert(p.p[1]>11,'a tyre never bounces back the way it came: '+p.p[1])}
 }
 assert(all>20&&back/all<.15,'few parts fall behind the crash: '+back+' of '+all);assert(places.size>12,'and no two lie alike')
}
// Posts give way when hit hard enough. Concrete throws the vehicle back.
{
 const row=new Float32Array(16),down=[]
 const post=(fast,v)=>{
  const memory={buffer:row.buffer},kit={columns:()=>[],ramTree:()=>assert.fail('a post is no tree'),map:{memory,solidNear:()=>{row[0]=kit.gone?0:1;row.set([.3,12,0,4,fast?.92:.13,+fast,7],1);return 0},leanPost:(id,dir,lean)=>{kit.gone=true;down.push([id,dir,lean])}}}
  let slowest=9;const f=run('buggy',{v,kit,until:s=>{slowest=Math.min(slowest,s.north);return false}})
  return {...f,gone:!!kit.gone,slowest}
 }
 const flag=post(false,12);assert(flag.gone&&flag.s.y>16&&!flag.dead,'a flag post goes over')
 assert.equal(down.at(-1)[0],7);assert(down.at(-1)[2]>1.5&&Math.abs(down.at(-1)[1]-Math.PI/2)<.4,'and falls the way it was pushed, to the ground')
 const nudge=post(false,1.2);assert(!nudge.gone&&nudge.s.y<9.5,'a nudge leaves it standing')
 const slow=post(true,6);assert(!slow.gone&&slow.slowest<-.2&&!slow.dead,'concrete bounces a slow truck back '+slow.slowest)
 const hard=post(true,26);assert(hard.dead&&hard.s.y<12&&hard.slowest<-1,'and wrecks a fast one')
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
 assert.equal(new Float32Array(memory.buffer,dentCage(),1)[0],1);
 // Places are in the chart. Measured from the player they swung round with the
 // camera, which moves after they are written.
 const rows=new Float32Array(memory.buffer,pieceRows(),22),first=[...rows];assert(rows[0]>=5)
 f.pieces.draw(engine,3,-2);const p=f.pieces.list.find(p=>Math.abs(p.p[0]-rows[2])<1e-3&&Math.abs(p.p[1]-rows[3])<1e-3)
 assert(p&&read('source/earth.cpp','utf8').includes('V center={q[1],q[2],q[3]};'),'parts stay where they lie')
 // The race track's posts, from the engine itself.
 engine.racewayEnabled(1)
 for(let x=-480;x<-140;x+=2)for(let y=-270;y<270;y+=2)if(engine.raceLane(x,y))assert(![...new Float32Array(memory.buffer,engine.solidNear(x,y,1.4),1+7*8)].some((v,i,l)=>i%7===0&&i&&i<=7*l[0]&&v===-2),'no ore on the race track '+x+' '+y)
 let v=new Float32Array(memory.buffer,engine.solidNear(-157,0,5),8);assert(v[0]===1&&!v[6]);const id=v[7]
 engine.leanPost(id,0,1);assert.equal(new Float32Array(memory.buffer,engine.solidNear(-157,0,5),1)[0],0,'one that is down is out of the way')
 engine.leanPost(id,0,0);v=new Float32Array(memory.buffer,engine.solidNear(-157,-111,3),8);assert(v[0]===1&&v[6]===1,'the gate stands fast');engine.racewayEnabled(0)
 f.crumple.draw(engine,0,null);assert.equal(new Float32Array(memory.buffer,dentCage(),1)[0],0)
}
// Loose parts meet people, and a heavy animal is as hard as a wall.
{
 const f=run('buggy',{ticks:2}),struck=[],man={kind:'person',x:20,y:24,z:0,h:1.8,r:.4,mass:75,push:()=>0}
 globalThis.things={standing:()=>[],around:()=>man.gone?[]:[man],strike:(o,nx,ny,speed,kg)=>{struck.push([ny,speed,kg]);o.gone=true;return speed*75/(75+kg)}}
 f.pieces.launch(null,{shape:'wheel',at:[20,20,1],velocity:[18,0,0]});for(let i=0;i<60;i++)f.pieces.tick(1/60)
 delete globalThis.things
 assert.equal(struck.length,1);assert(struck[0][0]>.9&&struck[0][1]>15&&struck[0][2]===38);assert(f.pieces.list[0].p[1]>24.5,'a wheel carries on past')
}
console.log('Real speeds, drops, trips, trunks, dents, loose parts and water passed')
