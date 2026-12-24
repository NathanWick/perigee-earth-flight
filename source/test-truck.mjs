// Fixed-step driving fixture. Substitute only the terrain and chart, retaining
// the actual tyre forces, dampers, controller inputs and render pose.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const spawn=Function('ground','kind',readFileSync('public/buggy.js','utf8')+`
 const fieldcraft={},s={body:0,walk:true,x:0,y:0,yaw:0,tilt:0,ship:{},jump:0},
 m={modified:()=>0,elevation:ground,terrainLevel:ground,waterDepth:()=>0,ceiling:()=>99999,footing:ground},
 alpine={local:q=>[q.x,q.y],height:q=>ground(q.x,q.y),hydro:()=>m,deflect:(q,x,y)=>[x,y]},
 chartMove=(q,x,y)=>{q.x+=x;q.y+=y},smooth=(a,b,x)=>Math.min(1,Math.max(0,(x-a)/(b-a))),
 surfaceDelta=()=>[0,0,999],notify=()=>{}
 buggy.toggle(kind)
 return {s,buggy,tick:(input={})=>buggy.drive(s,1/120,input)}
`)
{
 const {s,buggy,tick}=spawn((x,y)=>.14*x+.19*y+.07*x*y)
 const b=s.rover,pose=new Float32Array(32)
 assert(s.third&&b.contacts===4)
 tick({look:1})
 const yaw=s.yaw
 tick()
 assert.equal(yaw,s.yaw)
 assert.equal(s.v,0)
 buggy.pose(pose,s)
 for(let i=0;i<4;i++)assert(Math.abs(b.z+pose[10+i]-.518-b.h[i])<.001,'tyre floats above uneven ground')
 buggy.toggle()
 assert(!s.rover&&!s.third)
}
function corner(handbrake){
 const {s,buggy,tick}=spawn(()=>0)
 for(let i=0;i<360;i++)tick({forward:1,boost:true})
 assert(s.v>25&&s.v<30&&s.y>35,'0 to 100 km/h in about three seconds with boost')
 for(let i=0;i<600;i++)tick({forward:1,boost:true})
 assert(s.v>45)
 buggy.toggle('buggy')
 assert(s.rover,'cannot pack a moving truck')
 for(let i=0;i<72;i++)tick({side:1,handbrake})
 assert(s.rover.heading>.08&&s.rover.contacts===4)
 return s.rover.slide
}
const grip=corner(false),drift=corner(true)
assert(drift>grip*1.5,'handbrake should allow more lateral movement')
{
 const {s,tick}=spawn((x,y)=>Math.max(0,Math.min(10,(y-45)*.3)))
 let air=0,height=0,landed=false
 for(let i=0;i<1200;i++){
  tick({forward:1,boost:true})
  if(!s.rover.contacts)air++
  if(s.rover.landed)landed=true
  height=Math.max(height,s.jump)
 }
 assert(air>25&&height>1&&landed&&s.rover.contacts===4&&s.y>200,'launch and settle')
 console.log('Four wheel pose, drift and crest landing passed', {grip,drift,height})
}

// Drive one side, then both sides, across a cut. An unsupported corner
// extends to its travel stop and contributes neither lift nor tire grip.
for(const one of [true,false]){
 const {s,tick,buggy}=spawn((x,y)=>y>12&&y<15&&(!one||x<0)?-4:0)
 const pose=new Float32Array(40),b=s.rover
 let seen=false
 for(let i=0;i<420;i++){
  tick({forward:1,boost:true})
  if(b.contacts!==(one?3:2))continue
  seen=true
  assert(b.z>-.25,'supporting tires bridge the gap')
  buggy.pose(pose,s)
  assert.equal(pose[17],1)
  for(let j=0;j<4;j++){
   if(b.mask&1<<j)continue
   assert.equal(b.loads[j],0)
   assert(Math.abs(pose[18+j]+.68)<1e-5,'rendered strut droop')
  }
 }
 assert(seen&&b.contacts===4&&s.y>30,'independent landing')
}
{
 // Right turn on a 160 m radius track with the outer lane raised.
 const road=(x,y)=>.6*(Math.hypot(x-160,y)-160)
 const {s,tick,buggy}=spawn(road)
 const b=s.rover,pose=new Float32Array(40)
 s.v=s.north=46
 for(let i=0;i<780;i++){
  tick({forward:.54,side:.133})
  assert.equal(b.contacts,4,'banked curve holds contact')
  if(i<90)continue
  buggy.pose(pose,s)
  const [, , , , ,yaw,pitch,bank]=pose
  const n=1/Math.hypot(1,pitch,bank),cf=1/Math.hypot(1,pitch),sf=pitch*cf,sr=bank*n,cr=n/cf
  // Reconstruct all four tire bottoms from the actual renderer inputs.
  for(let j=0;j<4;j++){
   const a=j<2?1.75:-1.75,r=j%2?1.128:-1.128,arm=pose[18+j]
   const f=a*cf-r*sf*sr-pitch*n*arm,w=r*cr-bank*n*arm
   const x=s.x+Math.sin(yaw)*f+Math.cos(yaw)*w,y=s.y+Math.cos(yaw)*f-Math.sin(yaw)*w
   assert(Math.abs(b.z+a*sf+r*cf*sr+n*arm-road(x,y))<.01,'tire follows the bank')
  }
 }
 assert(b.heading>1.4&&b.roll<-.53&&s.v>40&&b.load>1.1,'bank redirects the truck under load')
}
{
 const {s,tick}=spawn((x,y)=>Math.max(0,(y-100)*1.32))
 for(let i=0;i<1300;i++)tick({forward:1,boost:true})
 const b=s.rover
 assert(s.y>140&&s.v>11&&b.contacts===4&&Math.abs(b.pitch-1.32)<.06)
 assert(Math.abs(b.vz-1.32*s.north)<.6,'velocity follows the mountainside')
}
{
 const {s,tick}=spawn((x,y)=>y<90?0:30)
 for(let i=0;i<550;i++)tick({forward:1,boost:true})
 assert(s.y<90&&s.rover.z<.15,'sheer wall cannot lift the truck')
}
{
 const {s,tick,buggy}=spawn(()=>0)
 const pose=new Float32Array(40)
 assert(!s.rover.grapple)
 buggy.setGrapple(true)
 for(let i=0;i<960;i++)tick({forward:1,boost:true})
 buggy.pose(pose,s)
 assert.equal(pose[17],0)
 assert(s.v>45&&s.rover.grapple&&s.rover.contacts===4)
 const initial=[s.x,s.y,s.v,s.rover.z]
 buggy.setGrapple(false)
 assert.deepEqual([s.x,s.y,s.v,s.rover.z],initial)
 tick()
 assert(s.rover.contacts===4&&!s.rover.grapple)
}
console.log('Two and three tires, bank loads and pose, steep transition, wall and Grapple switch passed')

// Full-size Redtail jump on the same seeded ground as the sandbox.
{
 const {m}=await import('./earth-fixture.mjs')
 const before=m.elevation(-170,-37)
 m.racewayEnabled(1)
 assert(m.elevation(-170,-37)>m.elevation(-170,-68)+5)
 assert(m.elevation(-272,262)>m.elevation(-272,242)+1,'outside of bend banked')
 assert(m.elevation(-360,86)>m.elevation(-373,86)+2,'offset obstacle has a bypass')
 const {s,tick}=Function('m',readFileSync('public/buggy.js','utf8')+`
 const fieldcraft={},s={body:0,walk:true,x:-170,y:-135,yaw:0,tilt:.2,ship:{},jump:0},
 alpine={local:q=>[q.x,q.y],height:q=>m.elevation(q.x,q.y),hydro:()=>m,deflect:(q,x,y)=>[x,y]},
 chartMove=(q,x,y)=>{q.x+=x;q.y+=y},smooth=(a,b,x)=>Math.min(1,Math.max(0,(x-a)/(b-a))),
 surfaceDelta=()=>[0,0,999],notify=()=>{}
 buggy.toggle()
 return {s,tick:()=>buggy.drive(s,1/120,{forward:1})}
 `)(m)
 let air=0,height=0,landed=false
 for(let i=0;i<1600&&s.y<134;i++){
  tick()
  if(!s.rover.contacts)air++
  if(air&&s.rover.landed)landed=true
  height=Math.max(height,s.jump)
 }
 console.log('Redtail jump',{air,height,landed,contacts:s.rover.contacts,y:s.y})
 assert(s.y>130&&air>25&&height>2&&landed&&s.rover.contacts===4)
 m.racewayEnabled(0)
 assert.equal(m.elevation(-170,-37),before)
}

for(const [look,vertical] of [[1,0],[-1,0],[0,-1],[0,1]]){
 const {s,tick,buggy}=spawn(()=>0,'roadster'),b=s.rover
 assert(b.roadster&&!b.grapple)
 const pose=new Float32Array(40)
 let airborne=false,inverted=false
 for(let n=0;n<375;n++){
  tick(n<89?{look,vertical}:{})
  if(!b.contacts)airborne=true
  if(Math.abs(look?b.rollAngle:b.pitchAngle)>2.8)inverted=true
  if(n===18){
   buggy.pose(pose,s)
   assert.equal(pose[22],1)
   assert(look?pose[23]*look>.9:pose[24]*vertical<-.9)
   assert(look?s.east*look<0:s.north*vertical>0)
  }
 }
 assert(airborne&&inverted&&b.contacts===4)
 assert(Math.abs(b.rollAngle)+Math.abs(b.pitchAngle)<.01)
}
console.log('Roadster jet direction, recoil, inversion and four-wheel recovery passed')

const sweep=Function(['wild','lives','kinds','things'].map(n=>readFileSync('public/'+n+'.js','utf8')).join('\n')+readFileSync('public/traffic.js','utf8')+';return trafficSweep')()
for(const roadster of [false,true]){
 const check=(y,dist,dt,z=0,x=0)=>{
  const hits=[]
  const ratio=sweep({roadster,heading:0,z,roll:0,pitch:0,contacts:4},0,0,z,0,dist,dt,visit=>visit({x,y,z:.69,k:1,type:0}),
   (_,nx)=>hits.push(['dodge',nx]),()=>hits.push(['bump']),(_,a,b,c,d)=>!!hits.push(['impact',b,c,d]))
  return {ratio,h:hits.at(-1)}
 }
 assert.equal(check(10,.5,.03).h[0],'dodge')
 assert.equal(check(2.6,.2,.1).h[0],'bump')
 assert.equal(check(6,11,.1,5).h,undefined)
 assert.equal(check(6,11,.1,0,3).ratio,1)
 for(const side of [-1,1]){
  const {ratio,h}=check(6*side,11*side,.1)
  assert(h[0]==='impact'&&h[1]*side>0&&h[2]>0&&h[3]&&ratio<1)
 }
}
console.log('Both vehicles dodge, bump, launch, jump clear and hit in reverse')

// A drop from an upper tributary, a short gap, lower river then beach.
// Chart units in this fixture are radians. Terrain samples are metres.
const crossing=Function(['bodies','aiming','buggy'].map(n=>readFileSync('public/'+n+'.js','utf8')).join('\n')+`
 const things={standing:()=>[],around:()=>[]}
 const height=(x,y)=>y<20?5:0,wet=(x,y)=>y<20||y>24&&y<70
 const m={terrainLevel:height,waterDepth:(x,y)=>wet(x,y)?2:0,ceiling:()=>1e6,footing:height,elevation:height,modified:()=>0}
 const s={walk:true,body:0,lat:0,lon:0,time:0,yaw:0,tilt:0,jump:0,ship:{lat:1,lon:1}},fieldcraft={}
 const alpine={hydro:()=>m,local:q=>[q.lon*1e5,q.lat*1e5],height:q=>height(...alpine.local(q)),deflect:(q,x,y)=>[x,y]}
 const chartMove=(q,x,y)=>{q.lon+=x/1e5;q.lat+=y/1e5}
 const surfaceDelta=(q,y,x)=>[(x-q.lon)*1e5,(y-q.lat)*1e5,Math.hypot(y-q.lat,x-q.lon)*1e5]
 const setGeo=(q,lat,lon,yaw)=>Object.assign(q,{lat,lon,yaw}),notify=()=>{}
 const smooth=(a,b,x)=>Math.min(1,Math.max(0,(x-a)/(b-a)))
 return {s,buggy,go:(forward=1)=>{s.time+=1/120;buggy.drive(s,1/120,{forward});return s.lat*1e5}}
`)
{
 const {s,buggy,go}=crossing()
 buggy.toggle('ski')
 let air=false,landed=false,beach=0
 for(let t=0;t<1500;t++){
  const y=go()
  if(y>20&&y<24&&s.jump>2&&!s.rover.contacts)air=true
  if(y>24&&y<70&&s.rover.contacts)landed=true
  if(y>70&&s.rover.beached){beach=y;break}
 }
 assert(air&&landed&&beach,'momentum should carry a jet ski across a drop and onto shore')
 for(let i=0;i<1100;i++)go(0)
 assert(go(0)>beach+4&&s.v<.1)
 for(let i=0;i<120;i++)go()
 assert(s.v>1&&s.v<2,'walk the beached hull')
 buggy.toggle()
 const rows=JSON.parse(JSON.stringify(buggy.snapshot()))
 buggy.restore(rows)
 assert(buggy.board()&&s.rover.ski)
 buggy.toggle('ski')
 assert.equal(buggy.snapshot().length,0)
 buggy.toggle('buggy')
 for(let i=0;i<220;i++)go()
 assert(s.v>4)
 const driving=JSON.parse(JSON.stringify(buggy.snapshot()))
 delete s.rover;buggy.restore(driving,true)
 assert(s.rover&&s.rover.kind==='buggy')
 buggy.toggle()
 const before=buggy.snapshot()[0][1]
 for(let i=0;i<60;i++)buggy.coast(1/120)
 assert(!s.rover&&buggy.snapshot()[0][1]>before+.00001,'unoccupied vehicle must roll forward')
}
console.log('Ski launch, landing, beach, recovery and coasting vehicle persistence passed')
