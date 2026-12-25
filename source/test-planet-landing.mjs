import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const src=file=>read('public/'+file+'.js','utf8')
const flight=src('flight')
Function('assert',src('matter')+'\n'+src('physics')+'\n'+src('universe')+'\n'+flight.slice(flight.indexOf('let dustCloud'),flight.indexOf('function draw(){'))+`
const bodies=[0,1,2,3,4,5,6,7,8]
for(let i=100;bodies.length<13;i++)if(solid(i)&&!bodies.some(b=>kind(b)===kind(i)))bodies.push(i)
const W=1280,H=720
let dots=0
const alpine={hydro:()=>({waterDepth:()=>0,terrainLevel:()=>0}),local:()=>[0,0],height:()=>0}
const ctx={save(){},restore(){},drawImage(...p){assert(p.slice(1).every(Number.isFinite));dots++},fillRect(){dots++}}
const document={createElement:()=>({getContext:()=>({createRadialGradient:()=>({addColorStop(){}}),fillRect(){}})})}
let s
function drop(body,h){
 const q=home();board(q);q.body=body;q.landed=false;setGeo(q,.4,.2,.24,h)
 return q
}
for(const body of bodies){
 // Shut off above the pad with a level sightline. The hull should follow
 // a sinking trajectory, then level off under braking before gear contact.
 s=drop(body,90)
 s.vel=mul(unit(s.pos),-12);s.v=12
 let dip=0
 for(let i=0;i<4500&&!s.landed;i++){
  step(s,DT,{})
  assert(Math.abs(s.attitude.pitch)<.22)
  if(s.h>25&&s.h<80)dip=Math.max(dip,s.attitude.pitch)
  if(s.h<2)assert(Math.abs(s.attitude.pitch)<.02,[body,s.h,s.attitude.pitch])
 }
 assert(s.landed&&dip>.16,[body,dip])
 s=drop(body,90)
 s.vel=mul(unit(s.pos),14);s.v=14
 step(s,.55,{})
 assert(Math.abs(s.attitude.pitch)<.001,'no downward trim while rising')
 for(const mode of ['gravity','auto','precision','manual','coast']){
  s=drop(body,62)
  s.auto=mode==='auto'||mode==='precision';s.precision=mode==='precision'
  s.coast=mode==='coast'
  if(s.coast)s.vel=add(mul(unit(s.pos),-45),s.nose,10)
  let start=0,speed=Infinity
  for(let i=0;i<4500&&!s.landed;i++){
   step(s,DT,mode==='manual'?{lift:-1}:{})
   if(s.h<=flareHeight){
    start ||= s.time
    const v=-dot(unit(s.pos),s.vel)
    if(s.h<3.18)assert(v<=speed+.001,[body,mode,s.h,v,speed])
    speed=v
   }
  }
  assert(s.landed&&s.contactSpeed<.05,[mode,body,s.contactSpeed])
  assert(Math.abs(s.time-start-2.6)<.15,[mode,body,s.time-start])
 }
 dots=0;landingDust(mountView(s,false,1.6));assert(dots>0)
 assert.equal(dustKind,kind(body))
 s.time+=5;dots=0;landingDust(mountView(s,false,1.6));assert.equal(dots,0)
 const pad=[s.lat,s.lon,s.yaw]
 exitShip(s,true);assert(s.exitHop)
 step(s,.95,{});assert(s.jump>0&&s.exitHop.tuck>0)
 step(s,4,{});assert(!s.exitHop&&s.walk&&facingShip(s))
 assert(wingTransfer(s,true));step(s,.9,{})
 assert(s.exitHop.boarding&&s.jump>0)
 step(s,4,{});assert(!s.walk&&s.landed)
 assert.deepEqual([s.lat,s.lon,s.yaw],pad)
 s=drop(body,2);step(s,.8,{});assert(s.flare)
 step(s,.55,{lift:1});assert(!s.landed&&!s.flare&&s.h>2)
 console.log(titleOf(body),describe(body),'passed')
}
for(const id of [9,100]){
 const q=drop(id,110000);step(q,2,{})
 assert(!q.landed&&!q.flare&&q.h>=110000)
}
`)(assert)

// Match both runtime vertex layouts, and the fixed-step servo to the
// projected exhaust direction at multiple speeds, views and frame rates.
const hull=read('public/hull.bin')
assert(hull.length/16<140000&&hull.length%48===0)
assert(src('boot').includes('model.byteLength!=='+hull.length),'boot must accept the exported ship')
const sides=[0,0]
for(let i=0;i<hull.length;i+=48){
 const tag=hull[i+10]
 assert(tag===hull[i+26]&&tag===hull[i+42])
 if(tag){
  assert(!hull[i+9])
  const x=hull.readInt16LE(i)/4000
  assert(Math.abs(Math.abs(x)-1.77)<.83)
  const y=hull.readInt16LE(i+2)/4000
  assert(y<=-4.52&&y>=-5.22,'outlet must rotate aft of the fixed nacelle')
  sides[+(x>0)]++
 }
}
assert(sides[0]===sides[1]&&sides[0]>500)
Function('assert',src('physics')+'\n'+src('universe')+'\n'+flight.slice(flight.indexOf('function jetAxis'),flight.indexOf('// Sand, regolith'))+`
for(const body of [0,1,2])for(const fps of [24,60,120]){
 const q=home();board(q);q.body=body;q.h=800;q.v=180;q.thrust=.55
 q.landed=q.walk=q.free=q.coast=q.auto=q.launch=false
 function burn(input){
  for(let i=0;i<fps;i++)vectorDrive(q,input,1/fps)
  assert(q.burn>.3)
 }
 function direction(){
  const p=mountView(q,false,1.8)
  return fromBasis(p.basis,jetAxis(p,p.mountPose.body))
 }
 q.pitch=0;q.attitude={pitch:0,bank:0,yaw:q.yaw}
 burn({lift:1});assert(direction()[2]<-.99)
 vectorDrive(q,{forward:1},1/60);assert(q.nozzle>1&&q.nozzle<1.57)
 burn({forward:1});assert(Math.abs(direction()[2])<.01)
 q.attitude.pitch=.19;q.orbitYaw=2.4;q.orbitPitch=-.65;q.flare=true
 burn({});assert(direction()[2]<-.99)
 q.flare=false;q.free=true
 for(let i=0;i<fps;i++)vectorDrive(q,{},1/fps)
 assert(q.burn<.002)
 q.landed=true;vectorDrive(q,{},.1);assert.equal(q.burn,0)
}
`)(assert)
console.log('Paired articulated nozzles, climb, cruise, braking, orbit camera and shutdown passed')
