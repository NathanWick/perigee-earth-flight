// Earth-centred inertial coordinates, SI units. The powered flight controller
// requests velocities in the local horizon frame. The integrator sees forces.
const R=6371000,MU=3.986004418e14,RAD=Math.PI/180,TAU=2*Math.PI,DT=1/120
const sat=x=>Math.max(0,Math.min(1,x)),mix=(a,b,t)=>a+(b-a)*t
const smooth=(a,b,x)=>{let t=sat((x-a)/(b-a));return t*t*(3-2*t)}
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],length3=a=>Math.sqrt(dot(a,a))
const add=(a,b,t=1)=>[a[0]+t*b[0],a[1]+t*b[1],a[2]+t*b[2]],mul=(a,t)=>[a[0]*t,a[1]*t,a[2]*t]
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const unit=a=>mul(a,1/Math.max(1e-15,length3(a)))
const fromBasis=(m,v)=>add(add(mul(m[0],v[0]),m[1],v[1]),m[2],v[2])
const toBasis=(m,v)=>[dot(v,m[0]),dot(v,m[1]),dot(v,m[2])]
const enu=u=>{let e=unit([-u[1],u[0],0]);return [e,cross(u,e),u]}
const startUp=[Math.cos(32.65*RAD)*Math.cos(12.1*RAD),Math.cos(32.65*RAD)*Math.sin(12.1*RAD),Math.sin(32.65*RAD)]
const originFrame=enu(startUp)
const SUN=fromBasis(originFrame,unit([-.49,.80,-.077]))
const START=1250000
function initial(){
 return {body:0,walk:false,trip:null,pos:mul(startUp,R+START),vel:mul(originFrame[1],Math.sqrt(MU/(R+START))),nose:originFrame[1],
  lat:32.65*RAD,lon:12.1*RAD,yaw:0,h:START,v:Math.sqrt(MU/(R+START)),pitch:0,bank:0,time:0,auto:false,coast:false,landed:false,thrust:0,climate:0,cover:0,rain:0,charge:0,elapsed:0,fast:false,launch:false,accumulator:0}
}
function cruise(h){return Math.min(Math.sqrt(MU/(R+h)),Math.sqrt(100*h+10000),110+h*.069,36+h*.235)}
function guidePitch(h){return .62+.16*smooth(12000,85000,h)+.68*(1-smooth(70,1400,h))}
function approach(h){return Math.min(cruise(h),1.8+.2*h,13+Math.sqrt(h*6)+h*.046)}
// Optional time compression only scales the number of fixed simulation steps.
// Approach the surface at 1x even if the player has left fast-forward on.
function rate(s){
 return s.auto&&s.fast?1+55*smooth(3000,96000,s.h)+4*smooth(35,1500,s.h):1
}
function fly(s,seconds,ctrl){
 while(seconds>0){
  let slice=Math.min(.02,seconds)
  step(s,slice*rate(s),ctrl)
  seconds-=slice
 }
}
function takeoff(s){
 if(!s.landed)return
 s.landed=false;s.launch=true;s.coast=s.auto=s.fast=false;s.launchTime=0;s.look=0
}
function step(s,dt,input){
 s.accumulator+=dt
 while(s.accumulator+1e-12>=DT){advance(s,DT,input);s.accumulator-=DT}
}
function advance(s,dt,input){
 s.time+=dt
 // A moving front in automatic mode. Manual forecasts have the same easing.
 const phase=.5+.31*Math.sin(s.lon*44+s.lat*19+s.time*.036)+.19*Math.sin(s.lat*58+s.time*.061)
 const bias=s.climate===0?-.09+.26*phase:s.climate===1?-.64:s.climate===2?.16:s.climate===3?.32:.48
 const rain=s.climate===0?smooth(.72,.98,phase):s.climate===3?.76:s.climate===4?1:0
 const ease=1-Math.exp(-dt*.6)
 s.cover+=ease*(bias-s.cover);s.rain+=ease*(rain-s.rain)
 s.charge+=ease*((s.climate===4?1:s.climate===0?smooth(.9,.99,phase):0)-s.charge)
 if(s.walk){run(s,dt,input);return}
 if(s.trip){travel(s,dt);return}
 if(s.landed)return
 if(!solid(s.body)){
  if(s.h<180000){s.coast=false;s.auto=false}
  if(s.h<115000)input={...input,pitch:Math.min(input.pitch||0,-smooth(115000,80000,s.h))}
 }
 if(s.auto)s.elapsed+=dt
 if(s.launch){
  // Feed-forward radial speed with a smooth ramp to orbital tangential velocity.
  // Climb to a circular parking orbit in a single continuous inertial frame.
  const u=unit(s.pos),r=R+s.h,forward=unit(add(s.nose,u,-dot(u,s.nose)))
  const remaining=START-s.h
  const flight=smooth(10,START,s.h)
  let rise=Math.min(4+.77*s.h+.0015*s.h*s.h,120+1.78*s.h,2100+.9*s.h,87500,Math.max(2,1.6*remaining))
  let along=mix(Math.min(360,2.2*s.h),Math.sqrt(MU/(R+START)),smooth(12000,START,s.h))
  s.launchTime=(s.launchTime||0)+dt
  rise*=smooth(0,.64,s.launchTime)
  s.vel=add(mul(u,rise),forward,along)
  let normal=unit(add(s.pos,s.vel,dt))
  s.h=Math.min(START,s.h+rise*dt)
  s.pos=mul(normal,R+s.h)
  s.nose=unit(add(forward,normal,-dot(forward,normal)))
  s.lat=Math.asin(normal[2]);s.lon=Math.atan2(normal[1],normal[0])
  const frame=enu(normal)
  s.yaw=Math.atan2(dot(frame[0],s.nose),dot(frame[1],s.nose))
  s.v=length3(s.vel)
  s.bank*=Math.exp(-dt*5)
  s.pitch=mix(s.pitch,-.56*smooth(6,180,s.h)*(1-flight),1-Math.exp(-dt*2))
  s.thrust=mix(s.thrust,1-flight,1-Math.exp(-dt*3))
  if(remaining<=4){
   s.h=START;s.pos=mul(normal,R+START);s.v=Math.sqrt(MU/(R+START));s.vel=mul(s.nose,s.v)
   s.launch=false;s.pitch=s.bank=s.thrust=0
  }
  return
 }
 const h=s.h,r=R+h,up=mul(s.pos,1/r)
 const turn=input.turn||0,targetPitch=s.auto?guidePitch(h):input.brake?0:(input.pitch||0)*1.16
 const power=input.boost?1:input.brake?-1:0
 s.pitch=mix(s.pitch,targetPitch,1-Math.exp(-dt*(s.auto?1.82:3.7)))
 s.bank=mix(s.bank,turn,1-Math.exp(-dt*6.1))
 s.thrust=mix(s.thrust,power,1-Math.exp(-dt*3))
 const steer=s.bank*mix(1.32,.62,smooth(500,7200,s.v))
 const forward=unit(add(s.nose,up,-dot(s.nose,up))),right=cross(forward,up)
 s.nose=unit(add(forward,right,steer*dt))
 let target=s.auto?approach(h):cruise(h)*(1+(power>0?1.45:-.965)*Math.abs(power))
 if(input.brake&&!s.auto)target=0
 if(!s.launch&&s.pitch>0&&!s.auto)target=Math.min(target,(2.1+h*.28)/Math.sin(s.pitch))
 const vr=dot(up,s.vel),vt=dot(forward,s.vel),vs=dot(right,s.vel)
 const gravity=-MU/(r*r)
 const response=s.auto?mix(3.6,1.3,smooth(500,3500,h)):input.brake?5:3.7
 const speedRate=s.auto?mix(response,.5,smooth(6000,42000,h)):response
 // To hold altitude the radial force must supply the centripetal acceleration.
 // Unpowered circular motion needs no lift at the local circular velocity.
 // Flare in the local tangent frame. Cancel drift before loading the pads.
 const settle=(s.auto||s.pitch>.08&&!s.launch)?smooth(38,5,h):0
 const rise=s.launch?smooth(16,0,h):0
 const sink=Math.min(1.8+.2*h,.55+.4*h)
 const vertical=mix(mix(-target*Math.sin(s.pitch),-sink,settle),4+1.4*h,rise)
 const lift=-gravity-(vt*vt+vs*vs)/r+(vertical-vr)*response
 const axial=(target*Math.cos(s.pitch)*(1-settle)*(1-rise)-vt)*speedRate+vt*vr/r
 const lateral=steer*vt-vs*2.8
 let accel=s.coast?mul(up,gravity):add(add(mul(up,gravity+lift),forward,axial),right,lateral)
 s.pos=add(add(s.pos,s.vel,dt),accel,.5*dt*dt)
 // Velocity Verlet conserves energy on long ballistic arcs.
 if(s.coast){
  const nextGravity=mul(s.pos,-MU/length3(s.pos)**3)
  s.vel=add(s.vel,add(accel,nextGravity),.5*dt)
 }else s.vel=add(s.vel,accel,dt)
 s.h=length3(s.pos)-R;s.v=length3(s.vel)
 if(s.coast){
  const radial=dot(s.vel,s.pos)/(R+s.h)
  const along=add(s.vel,s.pos,-radial/(R+s.h))
  if(length3(along)>.1)s.nose=unit(along)
  s.pitch=Math.atan2(-radial,length3(along))
  if(s.h<100000&&radial<0&&solid(s.body)){s.coast=false;s.auto=true;s.elapsed=0}
 }
 let normal=unit(s.pos),local=enu(normal)
 s.lat=Math.atan2(normal[2],Math.hypot(normal[0],normal[1]))
 s.lon=Math.atan2(normal[1],normal[0])
 s.yaw=Math.atan2(dot(local[0],s.nose),dot(local[1],s.nose))
 if(s.h<=0&&!s.launch){
  s.contactSpeed=s.v;s.fast=false;s.pos=mul(normal,R);s.vel=[0,0,0];s.h=0;s.v=0;s.pitch=0;s.thrust=0;s.bank=0;s.landed=true;s.coast=false;s.auto=false
 }

}
function view(s){
 const h=s.walk?1.72+s.jump+.024*Math.sin(s.stride)*smooth(0,4,s.v)*smooth(40,12,s.v)*(s.jump?0:1):s.h+6,high=smooth(8000,500000,h)
 // A fixed lens, with the boom pitched down to frame the planet at cruise.
 // The camera never follows the mathematically projected screen-space limb.
 const pitch=s.walk?Math.max(-1.44,Math.min(1.43,s.tilt+(s.incline||0))):s.trip?routePitch(s.trip):(s.look||0)+Math.min(1.565,mix(.095,.54,high)+s.pitch*mix(s.launch?.29:.53,.57,high)*smooth(12,450,h))
 const roll=-.105*high-.26*s.bank*smooth(25000,100000,h)
 const yaw=s.yaw,cy=Math.cos(yaw),sy=Math.sin(yaw),ca=Math.cos(pitch),sa=Math.sin(pitch)
 const right=[cy,-sy,0],up=[sy*sa,cy*sa,ca],front=[sy*ca,cy*ca,-sa]
 const basis=[add(mul(right,Math.cos(roll)),up,Math.sin(roll)),add(mul(up,Math.cos(roll)),right,-Math.sin(roll)),front]
 const axes=enu(unit(s.pos)),inertial=basis.map(a=>fromBasis(axes,a))
 const since=(s.time+3.03)%13.7
 const flash=s.charge*(Math.exp(-since*8)+.54*Math.exp(-Math.abs(since-.24)*23))
 const climate=s.body===0||kind(s.body)===11
 return {body:s.body,walk:s.walk,feet:s.feet,ship:s.walk?s.ship:null,world:styleOf(s.body),weather:climate?[s.cover,s.rain,s.charge,flash]:[-1,0,0,0],h,pitch,roll,speed:s.v,fov:s.walk?1.235+.145*(s.zoom||0):1.17,yaw,lat:s.lat,lon:s.lon,time:s.time,basis,sky:inertial.map(d=>toBasis(originFrame,d)),
  sun:toBasis(axes,SUN),light:toBasis(inertial,SUN),bank:s.bank*smooth(1,26,s.h),thrust:s.thrust*smooth(0,12,s.h),pilot:s.pitch}
}
function horizonY(A,B,K,x){
 let den=A*A-K,c=K*(1+x*x)-B*B,disc=K*(B*B+den*(1+x*x))
 if(disc<0)return 5
 let r=Math.sqrt(disc)
 return B>0?c/(A*B+r):(den>0?(r-A*B)/den:5)
}
