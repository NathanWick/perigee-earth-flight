// Real fixed-step walking, collision, interpolated lens and rendered suit.
import assert from 'node:assert/strict'
import {game as g,wasm as m,c,data,restore} from './timber-fixture.mjs'
const dt=1/120
function build(key,x,y,angle=0){
 const kind=g.joinery.recipes.findIndex(r=>r[0]===key)+1
 assert(kind)
 assert(g.forge.campEdit(0,0,[4,kind,300,18,0x70432a,x*1000,y*1000,0,angle,0,0],234))
}
function start(x,y,feet,yaw,third){
 const {s}=g
 // Replay each ascent from the same instant, before the unsupported
 // gallery kit can tip over under its own weight.
 Object.assign(s,{time:0,walk:true,third,feet,jump:0,jv:0,skid:0,falling:false,wings:false,
  v:0,east:0,north:0,stride:0,walkOrbit:0,orbitReturn:0,accumulator:dt})
 g.at(x,y)
 s.yaw=yaw
}
const eye=p=>g.alpine.height(p)+p.h
const close=(a,b,tolerance=.001)=>assert(Math.abs(a-b)<tolerance,[a,b,tolerance])
function climb(name,x,y,startZ,levels,third,angle=0){
 start(x,y,startZ,angle,third)
 const {s}=g
 let last=eye(g.view(s)),peak=0,foot,anchor,n=0
 for(let i=0;i<300;i++){
  g.walkStep(s,{forward:1})
  const p=g.walkingView(s),z=eye(p),v=g.pose(p)
  const floor=g.alpine.height(p)
  assert.equal(p.pitch,s.tilt)
  assert.equal(p.yaw,angle)
  assert(z-last>-.012,[name,i,'reversed',z-last])
  peak=Math.max(peak,z-last)
  // Compare the rendered world height at each end of the physics step.
  s.accumulator=0
  close(eye(g.walkingView(s)),last)
  s.accumulator=dt
  last=z
  if(floor<=startZ+.01)continue
  const [a,b]=g.local()
  const along=(a-x)*Math.sin(angle)+(b-y)*Math.cos(angle)
  if(!n||floor>levels[n-1][0]+.05){
   const [top,centre,width]=levels[n++]
   close(floor,top)
   const next=[27,30].find(j=>Math.abs(v[j+2]+z-.108-top)<.004)
   assert(next&&next!==foot,[name,i,'missed or repeated step',n,foot,next])
   foot=next
   anchor=along+v[foot+1]+.066
   close(anchor,centre,width)
  }
  close(along+v[foot+1]+.066,anchor)
  close(v[foot+2]+z-.108,floor)
  if(n===levels.length)break
 }
 assert.equal(n,levels.length,name)
 assert(peak<.075,[name,peak])
 console.log(name,third?'chase':'first person',n,'plants, peak eye rise per tick',peak.toFixed(4))
}
build('roost',0,-32)
build('roost',6,-32,90)
build('stair',-6,-32)
const rungs=Array.from({length:5},(_,i)=>[.611+.4*i,.95+.27*i,.035])
const boards=Array.from({length:10},(_,i)=>[.235+.23*i,.645+.39*i,.14])
const zoo=Array.from({length:10},(_,i)=>[10.5+.5*i,.75+.5*i,.18])
climb('Roost',0,-33.38,0,rungs,true)
climb('Turned ladder',4.62,-32,0,rungs,false,Math.PI/2)
climb('Gallery',-6,-34.4,0,boards,true)
climb('Zoo',220.5,-83,10,zoo,true)
// Replay both directions with the suit facing either way. Collision must
// still visit every level, even when the running gait bounds over one.
function flight(name,x,y,levels,down,reverse,boost,third){
 const sign=down?-1:1,face=reverse?-sign:sign
 const expected=down?levels.slice().reverse():levels
 const [initial,centre]=expected[0]
 start(x,y+centre,initial,face<0?Math.PI:0,third)
 const {s}=g
 // Down a steep ladder at a run the ground falls faster than the hips can. The
 // boots hang above some of the rungs, so only the body has to meet them all.
 const plunge=boost&&down&&name==='Roost'
 let n=0,foot,peak=0,last=eye(g.view(s)),contacts=[],late=null
 for(let i=0;i<300&&n<expected.length-1;i++){
  g.walkStep(s,{forward:reverse?-1:1,boost})
  const p=g.walkingView(s),v=g.pose(p),z=eye(p),floor=g.alpine.height(p)
  assert.equal(s.jump,0,[name,i,'unexpected airborne frame'])
  assert.equal(v[23],1)
  assert((z-last)*sign>-.012,[name,i,'lens reversed',z-last])
  peak=Math.max(peak,Math.abs(z-last))
  // Off the treads the picture is carried on past the last tick, so the next
  // one may correct it by a hair.
  s.accumulator=0;close(eye(g.walkingView(s)),last,.012)
  s.accumulator=dt;last=z
  // A sprint from a standstill reaches its first tread while the picture still
  // settles onto the ticks.
  const along=g.local()[1]-y
  const lands=([top,mid,width],near=0)=>[27,30].find(j=>Math.abs(v[j+2]+z-.108-top)<.004+near&&Math.abs(along+face*(v[j+1]+.066)-mid)<width+near+(boost&&n===1?.005:0))
  if(late!=null){
   const landed=lands(expected[late.n],.012)
   if(landed){foot=landed;contacts.push(late.n);late=null}
   // A runner is a rung further by then.
   else if(boost&&i-late.i===13){contacts.push(late.n);late=null}
   else assert(i-late.i<14,[name,i,'the first boot never landed'])
  }
  if(Math.abs(floor-expected[n][0])<.05)continue
  const top=expected[++n][0]
  close(floor,top)
  const landed=lands(expected[n])
  if(!landed){
   if(boost&&p.tread?.via&&Math.abs(p.tread.via.z-top)<.01)continue
   // The first landing is less than a stride from a standstill. The boot is
   // still on its way from where it stood, it doesn't jump there.
   if(plunge)continue
   assert(!contacts.length&&i<15,[name,i,n,top,along,'missed contact'])
   late={i,n};continue
  }
  if(!plunge)assert.notEqual(landed,foot,'alternate on each actual landing')
  foot=landed;contacts.push(n)
 }
 assert.equal(n,expected.length-1)
 assert(peak<(boost?.19:.075),[name,peak])
 const all=expected.slice(1).map((_,i)=>i+1)
 // Start and finish on solid support. The first Roost rung is taller
 // than the others, so the last descent is always a single step.
 const skip=all.filter(i=>i%2||i===n||down&&name==='Roost'&&i===n-1)
 if(!plunge)assert.deepEqual(contacts,boost?skip:all,[name,down,reverse,boost,contacts])
 console.log(name,down?'down':'up',reverse?'backward':'forward',boost?'running':'walking',contacts.join(' '),'peak',peak.toFixed(3))
}
const ladder=[[0,.63,.17],...rungs],gallery=[[0,.24,.17],...boards],fixed=[[10,.25,.2],...zoo]
for(const reverse of [false,true])for(const fast of [false,true]){
 flight('Roost',0,-33.38,ladder,true,reverse,fast,true)
 flight('Roost',0,-33.38,ladder,false,reverse,fast,true)
 flight('Gallery',-6,-34.4,gallery,true,reverse,fast,!reverse)
 flight('Gallery',-6,-34.4,gallery,false,reverse,fast,reverse)
 flight('Zoo',220.5,-83,fixed,true,reverse,fast,true)
 flight('Zoo',220.5,-83,fixed,false,reverse,fast,true)
}
// Brake during a bound, settle both feet on the intervening board and
// back down without turning the suit or leaving a foot pinned above.
start(-6,-34.4,0,0,true)
for(let i=0;i<105;i++)g.walkStep(g.s,{forward:+(i<22),boost:i<22})
close(g.s.feet,.465)
const still=g.walkingView(g.s),boots=g.pose(still)
for(const j of [29,32])close(boots[j]+eye(still)-.108,.465)
for(let i=0;i<52;i++){
 g.walkStep(g.s,{forward:-1})
 assert.equal(g.s.jump,0)
}
close(g.alpine.height(g.walkingView(g.s)),0)
// Crossing the high end of a ladder into empty space is still a fall.
start(0,-31.35,2.211,0,true)
for(let i=0;i<12;i++)g.walkStep(g.s,{forward:1})
assert(g.s.jump>1&&g.s.jv<0)
assert.equal(g.pose(g.walkingView(g.s))[23],0)
// Check the actual boot sole vertices in camera space on a stopped rung.
start(0,-33.38,0,0,true)
const {s}=g
for(let j=0;j<140;j++)g.walkStep(s,{forward:+(j<48)})
close(s.feet,1.011)
const p=g.walkingView(s),v=g.pose(p)
close(p.h,1.72)
const [x,y]=g.local()
c.set([x+v[1],y+v[2],p.h+v[3],s.time,0,0,p.fov,...p.basis.flat(),0])
c[20]=c[128]=1;c[21]=s.feet
const first=m.prepareFrame(640,400,1,0),end=m.visualPass(9)
const points=new Float32Array(m.memory.buffer,m.geometry()+16*first,4*(end-first))
for(const side of [-1,1]){
 let low=Infinity
 for(let i=0;i<points.length;i+=4){
  const east=points[i]+v[1]
  if(east*side<=0)continue
  const dz=p.basis[1][2]*points[i+1]+p.basis[2][2]*points[i+2]
  low=Math.min(low,eye(p)+v[3]+dz)
 }
 close(low,s.feet,.006)
}
m.finishFrame()
// Let timber dynamics settle and save the free-standing ladder.
for(let j=0;j<90;j++)g.frame(1/30)
g.kit.flush()
climb('Settled Roost',0,-33.38,0,rungs,true)
// Replaying stored boards must produce the same contacts.
const snapshot=new Map(data)
m.resetWorld();restore(snapshot)
climb('Reload',0,-33.38,0,rungs,true)
// An isolated board is lower than the old 16 cm smoothing threshold.
// Cross from open ground (no explicit feet) and stop on top. Even if
// the render falls between two ticks, the lens must never snap or dip.
assert(g.forge.campEdit(0,0,[4,1,300,18,0x70432a,-10000,-32000,60,0,0,0],234))
start(-10,-32.9,0,0,true)
let previous=1.72
for(let j=0;j<120;j++){
 g.walkStep(g.s,{forward:+(j<35)})
 for(const f of [0,.25,.5,.75,1]){
  g.s.accumulator=dt*f
  const h=eye(g.walkingView(g.s))
  assert(h>=previous-1e-6&&h-previous<.003,[j,h,previous])
  previous=h
 }
}
close(g.s.feet,.125)
close(previous,1.845)
// A tall scramble in a carved gallery still uses the physical ledge and
// full headroom. The camera can take several frames to reach it.
for(let y=-204;y<=-198;y+=2)
 for(const z of [-12000,-11800])assert(m.edit(8,y,z+(y>=-202?125:0),34))
start(8.5,-203.5,-120,0,true)
let z=-118.28,peak=0
for(let j=0;j<165;j++){
 g.walkStep(g.s,{forward:+(j<65)})
 const p=g.walkingView(g.s),next=eye(p)
 peak=Math.max(peak,next-z)
 assert(next>=z-.001)
 z=next
}
close(g.s.feet,-118.75)
close(z,g.s.feet+1.72)
assert(peak<.105,peak)
console.log('Both boot soles rendered on a rung and 1.25 m ledge crossed, peak rise',peak.toFixed(4))
// In third person the body and the lens follow one even line over the zoo
// steps, walking and sprinting, while the solver still takes them one by one.
{
 const real=performance.now;let clock=1e6;performance.now=()=>clock
 for(const [down,boost,most] of [[true,false,.02],[false,false,.02],[true,true,.05]]){
  clock+=5000
  start(220.5,down?-77.8:-82.2,down?15:10,down?Math.PI:0,true)
  const hips=[],lens=[];let shoes=[]
  for(let i=0;i<(boost?100:200);i++){
   g.walkStep(g.s,{forward:1,boost});if(i%2)continue
   clock+=1000/60
   const p=g.walkingView(g.s),pose=g.alpine.pilotPose(p),z=eye(p)
   if(!p.tread?.plant||!p.tread.next)continue
   hips.push(z+pose.boots[3]);lens.push(z+pose.rise);shoes.push(Math.min(pose.boots[6],pose.boots[9])+z)
  }
  assert(hips.length>25,'on the steps '+hips.length)
  // A leg bends but does not stretch. On the first step the hips are still on
  // their way down, so the legs are straighter.
  hips.forEach((h,i)=>assert(h-shoes[i]<1.72-.108+(i<6?.29:.06),[i,h-shoes[i]]))
  const jerk=a=>Math.max(...a.slice(12,-1).map((v,i)=>Math.abs(a[i+13]-2*v+a[i+11])))
  assert(jerk(hips)<most&&jerk(lens)<most,[down,boost,jerk(hips),jerk(lens)])
  console.log('Third person',down?'down':'up',boost?'sprinting':'walking','largest jerk per frame, body',jerk(hips).toFixed(3),'lens',jerk(lens).toFixed(3))
 }
 performance.now=real
}
// Ground that falls away by a hair is still contact, so the first step up
// after it reaches the lens gradually.
{
 start(220.5,-94,undefined,0,true)
 let was=eye(g.walkingView(g.s)),most=0
 for(let i=0;i<110;i++){g.walkStep(g.s,{forward:1,boost:true,runBoost:2});g.s.accumulator=dt;const z=eye(g.walkingView(g.s));most=Math.max(most,Math.abs(z-was));was=z}
 assert(most<.09,'no pop at the first step '+most)
}
