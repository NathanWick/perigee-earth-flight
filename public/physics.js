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
// Low-cost simulation for fictional systems and offline fallback.
let campTimeShift=0
const orbitRadius=[1,1,1.524,.387,.723,5.2,9.55,19.2,30.1,0]
const orbitPeriod=[365.25,365.25,686.98,87.97,224.7,4333,10759,30687,60190,1]
const spinPeriod=[.99727,27.32,1.026,58.65,-243,.414,.444,-.718,.671,1]
function orbitPosition(id,days){
 if(id===9||id>=100&&kind(id)===9)return [0,0,0]
 const r=orbitRadius[id]??(.42+(id%4)*.62),period=orbitPeriod[id]??(365*Math.pow(r,1.5))
 const a=Math.PI+.36+TAU*days/period+(id<=1?0:id*2.37)
 let x=Math.cos(a)*r,y=Math.sin(a)*r
 if(id===1){x+=.00257*Math.cos(days*TAU/27.32);y+=.00257*Math.sin(days*TAU/27.32)}
 return [x,y*.9175,y*.3978]
}
function daylight(q){
 if(typeof skyTime!=='undefined'&&skyTime.available&&q.body===0)return skyTime.frame(q)
 const sync=typeof joined!=='undefined'&&joined
 const days=typeof skyTime!=='undefined'?skyTime.utc/86400000:(sync?Date.now()/1000:q.time+campTimeShift)/86400
 const id=q.body,spin=days*TAU/(spinPeriod[id]??(.9+(id%5)*.24))-.39
 const c=Math.cos(spin),u=Math.sin(spin)
 const toSky=v=>[c*v[0]-u*v[1],u*v[0]+c*v[1],v[2]]
 const origin=orbitPosition(id,days)
 const star=length3(origin)>0?unit(mul(origin,-1)):SUN
 const sun=[c*star[0]+u*star[1],-u*star[0]+c*star[1],star[2]]
 const hour=12+(q.lon-Math.atan2(sun[1],sun[0]))*12/Math.PI
 return {sun,days,origin,toSky,hour:(hour%24+24)%24}
}
const START=1250000,FULL_EARTH=14000000
// An optional radial transfer beyond parking orbit. Move the actual ship in
// metres. The globe, map, star field and the crew all use the same position.
const approachSpeeds=[1000,10000,50000,200000]
function leaveGlobe(q){
 if(q.globeView){
  q.pitch=Math.max(-1.38,Math.min(1.29,q.pitch-.54*smooth(8000,500000,q.h)))
  q.globeView=null
 }
 q.wideNext=false
}
function frameEarth(q){
 if(q.body||q.trip||q.walk||q.homing||q.h<START-1)return false
 const lens=q.globeView?.lens??1, speed=q.globeView?.speed??2
 const pitch=q.globeView?q.pitch:Math.min(Math.PI/2,q.pitch+.54+(q.orbitPitch||0))
 const range=Math.max(0,FULL_EARTH-q.h)
 q.globeView={speed,lens,approaching:false,arc:{h:q.h,range,pitch,lens,t:0,duration:1.1+6.9*Math.sqrt(range/(FULL_EARTH-START))}}
 q.auto=q.coast=q.fast=q.launch=q.wideNext=false
 q.pitch=pitch;q.orbitYaw=q.orbitPitch=q.bank=q.turnPulse=q.riseTo=0
 q.vel=[0,0,0];q.v=q.thrust=0
 return true
}
function stopTransfer(q){
 const g=q.globeView
 if(!g?.arc)return
 g.arc=null;q.vel=[0,0,0];q.v=q.thrust=0
}
function globeStep(q,dt,input){
 const g=q.globeView,a=g.arc
 if(a&&(input.lift||input.side||input.forward||input.turn||input.pitch)){
  stopTransfer(q);return false
 }
 if(a){
  a.t=Math.min(a.duration,a.t+dt)
  const t=a.t/a.duration,u=smooth(0,1,t)
  const up=unit(q.pos)
  q.h=a.h+a.range*u
  q.v=a.range*6*t*(1-t)/a.duration
  q.pos=mul(up,R+q.h);q.vel=mul(up,q.v)
  q.pitch=mix(a.pitch,Math.PI/2,smooth(0,.8,t))
  if(!a.zoomed)g.lens=mix(a.lens,1,u)
  if(t>=1)stopTransfer(q)
  return true
 }
 if(!g.approaching)return false
 if(input.lift||input.forward||input.side){g.approaching=false;return false}
 steerMount(q,(input.turn||0)*dt*1.3,(input.pitch||0)*dt)
 const up=unit(q.pos),remaining=Math.max(0,q.h-START)
 // Ease the selected rate, braking to hover well above the atmosphere.
 const pace=approachSpeeds[g.speed]
 const target=Math.min(pace,Math.sqrt(2*pace*remaining),remaining*3)
 let sink=mix(-dot(up,q.vel),target,1-Math.exp(-dt*7))
 if(remaining<=.1||sink*dt>=remaining){
  sink=0;q.h=START;g.approaching=false
 }else q.h-=sink*dt
 q.pos=mul(up,R+q.h);q.vel=mul(up,-sink);q.v=Math.abs(sink)
 q.bank*=Math.exp(-dt*6);q.thrust*=Math.exp(-dt*7)
 return true
}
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
 if(typeof flightDeck!=='undefined'&&flightDeck.launchClear&&!flightDeck.launchClear(s))return false
 s.landingPlan=null
 s.landed=false;s.launch=true;s.coast=s.auto=s.fast=false;s.launchTime=0;s.precision=false;s.look=0;s.riseTo=0;s.turnPulse=0
}
function step(s,dt,input){
 s.accumulator+=dt
 while(s.accumulator+1e-12>=DT){
  if(s.homing&&!s.trip)flightDeck.navigate(s,DT)
  else{
   advance(s,DT,input)
   if(!s.walk&&!s.trip&&!s.landed&&!s.homing&&typeof flightDeck!=='undefined')flightDeck.advance(s,DT)
  }
  s.accumulator-=DT
 }
}
// Direct flight in the local tangent frame. The pilot owns the heading.
// Integrate a damped velocity, transporting it around the planet after each step.
function steerMount(q,yaw,pitch){
 q.yaw+=yaw
 const polar=q.globeView||q.body===0&&q.h>180000
 const bias=q.globeView?0:.54*smooth(8000,500000,q.h)
 q.pitch=polar?Math.min(Math.PI/2-bias,Math.max(-Math.PI/2-bias,q.pitch+pitch)):Math.min(1.29,Math.max(-1.38,q.pitch+pitch))
 q.turnPulse=Math.max(-1,Math.min(1,(q.turnPulse||0)+yaw*2.4))
 const frame=enu(unit(q.pos))
 q.nose=fromBasis(frame,[Math.sin(q.yaw),Math.cos(q.yaw),0])
}
function liftOff(q){
 if(!q.landed||q.walk||q.trip)return
 if(typeof flightDeck!=='undefined'&&flightDeck.launchClear&&!flightDeck.launchClear(q))return false
 q.landingPlan=null
 q.landed=q.auto=q.coast=q.launch=q.fast=false
 q.vel=[0,0,0];q.v=0;q.riseTo=q.departure?26:4.5;q.elapsed=0
}
function touchDown(q){
 q.landingPlan=q.departure=null;q.precision=false
 q.contactSpeed=q.v;q.vel=[0,0,0];q.v=q.h=q.riseTo=q.bank=q.thrust=q.pitch=q.turnPulse=0
 q.pos=mul(unit(q.pos),R)
 q.fast=q.auto=q.launch=q.coast=false;q.landed=true
}
function mountStep(q,dt,input){
 if(q.departure){
  if(q.h>=25.9||input.lift<0)q.departure=null
  else input={level:true,lift:Math.max(0,input.lift||0),boost:input.boost}
 }
 q.levelFlight=!!input.level
 const turn=input.turn||0
 steerMount(q,turn*dt*2.43,(input.pitch||0)*dt*1.65)
 const f=input.forward||0,x=input.side||0,u=input.lift||0
 const mag=Math.max(1,Math.hypot(f,x,u))
 const h=q.h,old=unit(q.pos),east=cross(q.nose,old)
 const surface=solid(q.body)
 const atmospheric=surface&&h<3500&&q.body===0&&typeof alpine!=='undefined'
 const floor=atmospheric?alpine.height(q):0
 const pace=mix(14+Math.min(13,h*.38),cruise(h),smooth(32,520,h))
 const speed=pace*(input.boost?mix(2.5,3.8,smooth(8,140,h)):1)
 const a=f*(f<0?.72:1)/mag
 const cruiseF=speed*a*(input.level?1:Math.cos(q.pitch))
 const strafe=speed*.89*x/mag
 let vertical=speed*(u?u/mag*(h<65?.8:1):input.level?0:-a*Math.sin(q.pitch))
 if(u<0||h>=q.riseTo-.06)q.riseTo=0
 if(q.riseTo)vertical=Math.max(vertical,Math.min(10,(q.riseTo-h)*7))
 if(vertical<0)vertical=Math.max(vertical,-(2.6+h*1.9))
 if(!surface&&h<110000)vertical=Math.max(vertical,(110000-h)*.65)
 const active=!!(x||f||u||q.riseTo)
 const response=active?12:23
 const damp=(v,to)=>mix(v,to,1-Math.exp(-dt*response))
 const along=damp(dot(q.vel,q.nose),cruiseF),side=damp(dot(q.vel,east),strafe)
 let vz=damp(dot(q.vel,old),vertical)
 const bank=Math.max(-1,Math.min(1,turn*.8+(q.turnPulse||0)+.58*x))
 q.turnPulse=(q.turnPulse||0)*Math.exp(-10*dt)
 q.bank=mix(q.bank,bank,1-Math.exp(-dt*9))
 q.thrust=mix(q.thrust,active?(input.boost?1:.38):0,1-Math.exp(-dt*7))
 // Exact hover after the short release ease. No autonomous forward drive.
 if(!active&&Math.hypot(along,side,vz)<.025){q.vel=[0,0,0];q.v=0;return}
 const tangent=add(mul(q.nose,along),east,side)
 const normal=unit(add(old,tangent,dt/(R+h)))
 q.nose=unit(add(q.nose,normal,-dot(q.nose,normal)))
 const frame=enu(normal)
 q.lat=Math.atan2(normal[2],Math.hypot(normal[0],normal[1]))
 q.lon=Math.atan2(normal[1],normal[0])
 q.yaw=Math.atan2(dot(frame[0],q.nose),dot(frame[1],q.nose))
 const ground=atmospheric?alpine.height(q):0
 let height=h+floor-ground+dt*vz
 // Look ahead across the swept hull. Crest the natural hillsides without
 // pulling a hovering pilot down the other side.
 const drive=Math.hypot(along,side)
 if(atmospheric&&drive>.2&&height<100&&alpine.clearance){
  const limit=alpine.clearance(q,ground)
  height=Math.max(height,Math.min(limit,h+floor-ground+dt*(12+drive*1.9)))
 }
 if(surface&&height<=.025&&u<0){
  q.vel=add(tangent,normal,vz);q.v=length3(q.vel);q.pos=mul(normal,R);touchDown(q);return
 }
 const min=surface?(u<0?0:Math.min(h,1.35)):100000
 if(height<min){height=min;vz=Math.max(0,vz)}
 q.h=height;q.pos=mul(normal,R+height)
 q.vel=add(add(mul(q.nose,along),cross(q.nose,normal),side),normal,vz)
 q.v=length3(q.vel)
}

function advance(s,dt,input){
 s.time+=dt
 // A moving front in automatic mode. Manual forecasts have the same easing.
 const phase=.5+.31*Math.sin(s.lon*44+s.lat*19+s.time*.036)+.19*Math.sin(s.lat*58+s.time*.061)
 const bias=s.climate===0?-.09+.26*phase:s.climate===1?-.64:s.climate===2?.16:s.climate===3?.32:.48
 const rain=s.climate===0?smooth(.72,.98,phase):s.climate===3?.76:s.climate===4||s.climate===6?1:s.climate===7?.84:0
 const ease=1-Math.exp(-dt*.6)
 s.cover+=ease*(bias-s.cover);s.rain+=ease*(rain-s.rain)
 s.charge+=ease*((s.climate===4||s.climate===6?1:s.climate===0?smooth(.9,.99,phase):0)-s.charge)
 if(s.walk){run(s,dt,input);return}
 if(s.trip){travel(s,dt);return}
 if(s.landed)return
 if(!solid(s.body)){
  if(s.h<180000){s.coast=false;s.auto=false}
 }
 if(s.departure&&!flightDeck.checkLaunch(s))return
 if(s.globeView){
  if(s.auto||s.coast||s.body||s.h<180000)leaveGlobe(s)
  else if(globeStep(s,dt,input))return
 }
 if(s.auto)s.elapsed+=dt
 if(s.body===0&&s.auto&&(s.precision||s.h<140)&&typeof flightDeck!=='undefined'&&flightDeck.safeLand){
  flightDeck.safeLand(s,dt);return
 }
 if(s.launch){
  // Feed-forward radial speed with a smooth ramp to orbital tangential velocity.
  // Climb to a circular parking orbit in a single continuous inertial frame.
  const u=unit(s.pos),r=R+s.h,forward=unit(add(s.nose,u,-dot(u,s.nose)))
  const remaining=START-s.h
  const flight=smooth(10,START,s.h)
  let rise=Math.min(4+.77*s.h+.0015*s.h*s.h,120+1.78*s.h,2100+.9*s.h,87500,Math.sqrt(Math.max(0,42000*remaining)))
  let along=mix(Math.min(360,2.2*s.h),Math.sqrt(MU/(R+START)),smooth(12000,START,s.h))
  along*=smooth(0,75000,remaining)
  s.launchTime=(s.launchTime||0)+dt
  rise*=smooth(0,.64,s.launchTime)
  if(s.body===0)along*=smooth(110,180,s.h)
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
  if(s.h>=START-.01){
   s.h=START;s.pos=mul(normal,R+START)
   s.launch=false;s.pitch=s.bank=s.thrust=0;s.v=0;s.vel=[0,0,0]
   if(s.wideNext)frameEarth(s)
  }
  return
 }
 if(!s.auto&&!s.coast){mountStep(s,dt,input);return}
 if(s.auto&&s.precision){
  const rate=Math.min(38,1.1+s.h*1.4)
  s.h=Math.max(0,s.h-rate*dt)
  const radial=unit(s.pos)
  s.pos=mul(radial,R+s.h);s.vel=mul(radial,-rate);s.v=rate
  s.pitch*=Math.exp(-dt*5);s.bank*=Math.exp(-dt*5);s.thrust*=Math.exp(-dt*5)
  if(!s.h){s.precision=false;touchDown(s)}
  return
 }
 const h=s.h,r=R+h,up=mul(s.pos,1/r)
 s.pitch=mix(s.pitch,guidePitch(h),1-Math.exp(-dt*1.82))
 s.bank*=Math.exp(-dt*6.1)
 s.thrust*=Math.exp(-dt*3)
 const forward=unit(add(s.nose,up,-dot(s.nose,up))),right=cross(forward,up)
 s.nose=forward
 const target=approach(h)
 const vr=dot(up,s.vel),vt=dot(forward,s.vel),vs=dot(right,s.vel)
 const gravity=-MU/(r*r)
 const response=mix(3.6,1.3,smooth(500,3500,h))
 const speedRate=s.auto?mix(response,.5,smooth(6000,42000,h)):response
 // To hold altitude the radial force must supply the centripetal acceleration.
 // Unpowered circular motion needs no lift at the local circular velocity.
 // Flare in the local tangent frame. Cancel drift before loading the pads.
 const settle=smooth(38,5,h)
 const sink=Math.min(1.8+.2*h,.55+.4*h)
 const vertical=mix(-target*Math.sin(s.pitch),-sink,settle)
 const lift=-gravity-(vt*vt+vs*vs)/r+(vertical-vr)*response
 const axial=(target*Math.cos(s.pitch)*(1-settle)-vt)*speedRate+vt*vr/r
 const lateral=-vs*2.8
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
  touchDown(s)
 }

}
function view(s){
 const h=s.walk?1.72+s.jump+.024*Math.sin(s.stride)*smooth(0,4,s.v)*smooth(40,12,s.v)*(s.jump||s.skid||s.falling?0:1):s.h+6,high=smooth(8000,500000,h)
 // A fixed lens, with the boom pitched down to frame the planet at cruise.
 // The camera never follows the mathematically projected screen-space limb.
 const pitch=s.cameraPitch??(s.walk?Math.max(-1.44,Math.min(1.43,s.tilt+(s.incline||0))):s.trip?routePitch(s.trip):(s.look||0)+Math.min(1.565,mix(.095,.54,high)+s.pitch*mix(s.launch?.29:.53,.57,high)*smooth(12,450,h)))
 const roll=-.105*high*(s.trip?.fullEarth?1-smooth(.4,.9,s.trip.time/s.trip.duration):s.globeView?1-smooth(START,FULL_EARTH,s.h):1)-.26*s.bank*smooth(25000,100000,h)
 const yaw=s.yaw,cy=Math.cos(yaw),sy=Math.sin(yaw),ca=Math.cos(pitch),sa=Math.sin(pitch)
 const right=[cy,-sy,0],up=[sy*sa,cy*sa,ca],front=[sy*ca,cy*ca,-sa]
 const basis=[add(mul(right,Math.cos(roll)),up,Math.sin(roll)),add(mul(up,Math.cos(roll)),right,-Math.sin(roll)),front]
 const axes=enu(unit(s.pos)),inertial=basis.map(a=>fromBasis(axes,a))
 const solar=daylight(s)
 const since=(s.time+3.03)%13.7
 const flash=s.charge*(Math.exp(-since*8)+.54*Math.exp(-Math.abs(since-.24)*23))
 const climate=s.body===0||kind(s.body)===11
 return {body:s.body,walk:s.walk,feet:s.feet,ship:s.walk?s.ship:null,world:styleOf(s.body),weather:climate?[s.cover,s.rain,s.charge,flash]:[-1,0,0,0],h,pitch,roll,speed:s.v,fov:(s.walk?1.235+.145*(s.zoom||0):1.17)*(s.lens||1),yaw,lat:s.lat,lon:s.lon,time:s.time,basis,solar,sky:inertial.map(d=>toBasis(originFrame,solar.toSky(d))),
  sun:toBasis(axes,solar.sun),light:toBasis(inertial,solar.sun),bank:s.bank*smooth(1,26,s.h),thrust:s.thrust*smooth(0,12,s.h),pilot:s.pitch}
}
function horizonY(A,B,K,x){
 let den=A*A-K,c=K*(1+x*x)-B*B,disc=K*(B*B+den*(1+x*x))
 if(disc<0)return 5
 let r=Math.sqrt(disc)
 return B>0?c/(A*B+r):(den>0?(r-A*B)/den:5)
}
