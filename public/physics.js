// Earth-centred inertial coordinates, SI units. The powered flight controller
// requests velocities in the local horizon frame. The integrator sees forces.
// A built world (built-world.js) has its own size and pull.
const R=6371000*(globalThis.builtWorld?.size||1),MU=3.986004418e14*(globalThis.builtWorld?globalThis.builtWorld.size**2*globalThis.builtWorld.gravity:1),RAD=Math.PI/180,TAU=2*Math.PI,DT=1/120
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
// Local preferences seed new crews. Received rules never overwrite a
// player's solo preferences, and changing the forecast never changes UTC.
const skyRules=(()=>{
 // Clear-weather cloud visibility is a local rendering preference.
 let fair=true
 try{fair=(globalThis.worldVault||localStorage).getItem('perigee.fairClouds')!=='off'}catch{}
 function clouds(on){
  fair=!!on
  try{(globalThis.worldVault||localStorage).setItem('perigee.fairClouds',fair?'on':'off')}catch{}
 }
 // The hour a game shows (games.js). Only the light follows it: the clock,
 // the calendar and the save go on as they were.
 let hour=null
 const saved='perigee.sky.v1',defaults={dayLock:true,calm:false},rules={...defaults}
 function reset(){
  let v={}
  try{v=JSON.parse((globalThis.worldVault||localStorage).getItem(saved))||{}}catch{}
  for(const k of Object.keys(defaults))rules[k]=typeof v[k]==='boolean'?v[k]:defaults[k]
 }
 function apply(q){
  if(rules.calm){q.cover=-1;q.rain=q.charge=0;q.storm=null}
  if(rules.dayLock&&q.duskCruise){q.duskCruise=null;q.hold=true}
 }
 function set(q,k,on,remote=false){
  if(!Object.hasOwn(rules,k)||typeof on!=='boolean'||rules[k]===on)return
  rules[k]=on
  if(k==='calm')q.storm=null
  apply(q)
  if(remote)return
  if(typeof room!=='undefined'&&room)roomSky.change(k)
  else try{(globalThis.worldVault||localStorage).setItem(saved,JSON.stringify(rules))}catch{}
 }
 reset()
 return {set,reset,apply,clouds,show(h){hour=Number.isFinite(h)?h:null},get hour(){return hour},get fair(){return fair},get dayLock(){return rules.dayLock},get calm(){return rules.calm}}
})()
function daylight(q){
 const frame=clockSky(q)
 const shown=skyRules.hour??null
 if(shown===null&&!skyRules.dayLock)return frame
 // Keep local lighting, the planetary terminator, the mirror and the
 // apparent sun aligned. The clock and all non-solar objects still run.
 const turn=((shown??0)-12)*Math.PI/12,way=shown===null?[-.42,-.44,.79]:[-Math.sin(turn),-.45,Math.cos(turn)]
 const sun=fromBasis(enu(unit(q.pos)),unit(way))
 const targets=frame.targets?.slice()
 if(targets)targets[9]=frame.toSky(sun)
 return {...frame,sun,targets,hour:shown??frame.hour}
}
function clockSky(q){
 if(typeof skyTime!=='undefined'&&skyTime.available&&(q.body===0||q.body===1))return skyTime.frame(q)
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
 if(s.fallFast&&s.free&&!s.walk&&!s.trip&&!s.auto&&!s.homing&&!s.landed&&!s.coast)return 1+79*smooth(20000,650000,s.h)
 if(!s.auto||!s.fast)return 1
 // Retain more actual flight samples in the middle atmosphere.
 const high=1+55*smooth(3000,96000,s.h)+4*smooth(35,1500,s.h)
 // Ease into regional cloud parallax before reaching L05. Only the
 // accelerated Earth approach changes, never the integrator or real time.
 const span=s.body===0?mix(27,52,smooth(160000,235000,s.h)):52
 return Math.min(s.fastCap||Infinity,high,8+span*smooth(30000,410000,s.h))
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
// Fixed 120 Hz collisions, separate from the display cadence. Remember
// the endpoints of the last step, never a predicted collision position.
// Unit inertia with bounded angular acceleration. Euler angles are relative
// to the transported local tangent. The steering cue remains independent.
function dynamics(q,dt,verticalCommand=0){
 if(q.walk||q.trip){q.attitude=null;heating(q,dt,0,0,0);return}
 const speed=Math.hypot(...q.vel),up=unit(q.pos),sink=-dot(q.vel,up)
 // Fly slightly nose-high to expose the underside during hypersonic entry.
 const aoa=.26*smooth(1750,4950,speed)*smooth(1e-7,1e-5,airDensity(q))*smooth(0,.32,sink/Math.max(1,speed))
 const desired=Math.atan2(sink,Math.max(1,dot(q.vel,q.nose)))-aoa
 const tracking=smooth(55,950,speed)*smooth(80,1050,q.h)
 let angle=mix(q.levelFlight&&!q.auto?0:q.pitch,desired,tracking*(q.free||q.auto?.86:.44))
 // A steep unpowered descent should still read as falling at low speed.
 // Trim the hull toward its path, without steering the pilot's view or
 // changing the ballistic trajectory. Unwind before the landing gear loads.
 if((q.free||q.coast)&&solid(q.body)&&sink>0&&!q.auto&&!q.launch&&!q.homing){
  const fall=smooth(1,10,sink)*smooth(3600,500,q.h)*smooth(5,29,q.h)
  const dip=Math.min(.21,Math.asin(Math.min(1,sink/Math.max(1,speed))))
  angle+=fall*Math.min(.21,Math.max(0,dip-angle))
 }
 // The triggers load the wing in the local air stream. Pitch is
 // positive nose-down. Keep pilot aim, landing flares and vacuum separate.
 const manual=!q.landed&&!q.auto&&!q.coast&&!q.homing&&!q.launch
 const command=manual?Math.max(-1,Math.min(1,verticalCommand)):0
 const pitchDemand=-(command<0?Math.max(-1,command/.54):command)
 const load=sat(airDensity(q)/1.225)*smooth(4,24,q.h)
 const pull=mix(q.wingTrim||0,pitchDemand*load,1-Math.exp(-dt*(command?4.6:3.5)))
 q.wingTrim=manual?pull:0
 angle=Math.max(-1.56,Math.min(1.56,angle+q.wingTrim*(.12+.14*smooth(6,80,dot(q.vel,q.nose)))))
 if(q.pod)angle=dropPod.lean(q,sink)
 const limit=smooth(0,14,q.h)
 const a=q.attitude??(q.attitude={pitch:0,rate:0,bank:0,roll:0,yaw:q.yaw,turn:0})
 function torque(key,rate,demand,accel,max,frequency){
  const err=demand-a[key],delta=key==='yaw'?Math.atan2(Math.sin(err),Math.cos(err)):err
  const impulse=frequency*frequency*delta-2*frequency*a[rate]
  a[rate]=Math.min(max,Math.max(-max,a[rate]+dt*Math.min(accel,Math.max(-accel,impulse))))
  a[key]+=dt*a[rate]
 }
 torque('pitch','rate',angle*limit,3.55,1.21,7.4)
 torque('bank','roll',q.bank*.48*limit,5.8,1.64,8.9)
 torque('yaw','turn',q.yaw,11,3.2,12)
 if(q.landed){a.pitch=a.rate=a.bank=a.roll=a.turn=0;a.yaw=q.yaw}
 // The pod falls with its shield ahead, so the whole rim takes the heat.
 if(q.pod){heating(q,dt,speed,1,0);return}
 // Velocity components in the ship frame, independent of chase camera.
 const dy=a.yaw-q.yaw,along=dot(q.vel,q.nose),side=dot(q.vel,cross(q.nose,up))
 const axial=along*Math.cos(dy)+side*Math.sin(dy)
 const across=side*Math.cos(dy)-along*Math.sin(dy)
 const normal=axial*Math.sin(a.pitch)-sink*Math.cos(a.pitch)
 const scale=1/Math.max(1,speed)
 heating(q,dt,speed,(axial*Math.cos(a.pitch)+sink*Math.sin(a.pitch))*scale,
  (across*Math.cos(a.bank)-normal*Math.sin(a.bank))*scale)
}
// Earth 0–150 km, 10 km knots. US Standard Atmosphere 1976,
// NASA report 20070032693 table 4.1.1. Interpolate log density.
const airTable=[1.225,.4135,.08891,.01841,.003996,.001027,.0003097,8.283e-5,1.846e-5,3.416e-6,5.604e-7,9.708e-8,2.222e-8,8.152e-9,3.831e-9,2.076e-9].map(Math.log)
const airTemp=[288.1,223.3,216.6,226.5,250.3,270.6,247,219.6,198.6,186.9,195.1,240,360,469.3,559.6,634.4]
function airDensity(q){
 if(q.h>=160000||q.trip)return 0
 const k=kind(q.body),h=Math.max(0,q.h)
 if(!k){
  const t=h*.0001,i=Math.min(14,Math.floor(t))
  return Math.exp(mix(airTable[i],airTable[i+1],t-i))*(1-smooth(150000,160000,h))*(globalThis.builtWorld?.air??1)
 }
 const density=k===11?1.225:k===2?.02:k===4?2.4:k===10||k===12||k===13?.68:0
 return density*Math.exp(-h/(k===2?11100:8200))*(1-smooth(130000,160000,h))
}
// Sutton–Graves stagnation point estimate (SI, Earth coefficient).
// Assumed nose 0.85 m, rounded swept edges 0.16 m. Only the velocity
// normal to each swept edge contributes to its convective heat input.
// The drive can exceed atmospheric model validity, so bound the proxy.
function heating(q,dt,speed,axial,side){
 const rho=airDensity(q),t=Math.min(15,Math.max(0,q.h*.0001)),i=Math.min(14,t|0)
 const air=mix(airTemp[i],airTemp[i+1],t-i)
 const v=Math.min(13000,speed)
 const flux=1.74153e-4*Math.sqrt(rho/.85)*v*v*v*smooth(600,1650,v)
 const conv=63*Math.sqrt(rho/1.225)
 const cool=(k,load,mass)=>Math.max(150,Math.min(2900,k+dt*(load-.86*5.670374e-8*(k**4-220**4)-conv*(k-air))/mass))
 const edge=k=>Math.max(0,.768*axial+k*.64*side)
 const left=edge(-1),right=edge(1),face=Math.max(0,axial)
 q.skin=cool(q.skin??290,flux*.17,13200)
 q.tip=cool(q.tip??290,flux*face**3,5400)
 q.port=cool(q.port??290,flux*2.305*left**3,3600)
 q.starboard=cool(q.starboard??290,flux*2.305*right**3,3600)
 q.edge=Math.max(q.port,q.starboard)
 q.gas=smooth(2900,5800,v)*smooth(12500,390000,flux)*smooth(2e-8,1.2e-6,rho)
 q.glowL=q.gas*sat(left*1.3);q.glowR=q.gas*sat(right*1.3)
 q.flux=flux
}
const footFrames=new WeakMap()
// Open terrain is sampled at the walker. Built surfaces and caves can
// supply a lower, explicit floor instead of the highest surface there.
function walkFloor(q){
 return q.feet??(typeof alpine!=='undefined'?alpine.height?.(q):undefined)
}
function onFoot(q){
 return !q.rover&&!q.riding&&!q.wings&&!q.swim&&!q.falling&&!q.climb&&!q.trip&&!q.exitHop&&!q.skydive&&!q.scramble
}
const follows=gap=>gap>=0&&gap<.02
// The picture is drawn for this very moment. Between two ticks the last one
// is carried on by `lead` of a tick, instead of being shown late. A fast step
// near something solid is carried on less, so the eye cannot reach into it.
const lead=(step,reach)=>step>reach?reach/step:1
// Up to this pace the lens rides softly over the ground. Where that ends it
// drops to its bare height at once, so no sprint on foot may cross it.
const lensPace=40
// Boots that are set down on planned treads keep to the ticks, and so does a
// climb. That takes ten ticks, or longer at a run, 4 mm a tick at most. The
// way back takes fifty. Any faster and a runner would seem to leap.
const leadStep=.1,leadBack=.02
// What your own hands change shows at once. On a steady run the pace only
// changes with the ground, and a guess would show every such bump twice as
// hard. So the lead then follows gently: a tenth of the way a tick, and 2 mm
// at most.
const leadFresh=.35,leadGive=(dx,dy)=>Math.min(.1,.002/Math.max(1e-9,Math.hypot(dx,dy)))
function leadOn(a,s,input,reach){
 const x=(s.lon-a.lon)*R*Math.cos(s.lat),y=(s.lat-a.lat)*R,step=Math.hypot(x,y)
 const f=input?.forward||0,r=input?.side||0,b=!!input?.boost,o=a.asked
 if(!o||Math.hypot(f-o.f,r-o.r)>.25||b!==o.b||o.t>s.time)a.asked={f,r,b,t:s.time}
 const k=step<1?lead(step,reach):0,now=[x*k,y*k]
 if(!a.on||s.time-a.asked.t<leadFresh)a.on0=a.on=now
 else{
  const was=a.on0=a.on,dx=now[0]-was[0],dy=now[1]-was[1],part=leadGive(dx,dy)
  a.on=[was[0]+dx*part,was[1]+dy*part]
 }
 // The same for height, except that a jump and a landing show whole.
 const up=a.air||a.leap||s.rover?0:s.jump-a.height+a.offset-a.lag,was=a.up??up
 const whole=s.jump>0&&s.jv>0||a.height>0&&s.jump<=0
 a.up0=whole?up:was;a.up=whole?up:was+(up-was)*leadGive(up-was,0)
}
// Turning by key or stick is no guess. The part of it that falls after the
// last tick is done at once, and the next tick turns by what is left of it.
const turning=new WeakMap()
function turnFrame(s){
 let a=turning.get(s)
 if(!a){a={early:0,yaw:0,pitch:0};turning.set(s,a)}
 return a
}
function turnTime(s,dt){return Math.max(0,dt-turnFrame(s).early)}
function turnAhead(s,c){
 const a=turnFrame(s),dt=s.accumulator-a.early
 if(!(dt>1e-9)||s.trip||s.homing)return
 if(s.walk){
  if(s.rover||s.climb||s.skydive||s.exitHop)return
  if(c.look||c.vertical)lookAround(s,dt,c)
 }else{
  if(s.landed||s.auto||s.launch||s.coast||s.scenic||s.duskCruise||s.pod||!hullFrames.get(s)?.whole)return
  if(c.turn||c.pitch)steerMount(s,c.turn*dt*2.43||0,c.pitch*dt*1.65||0)
 }
 a.early=s.accumulator
}
// A runner meets every fold of the land in a moment. A filter that follows
// it either shakes or, on a long climb, hangs so far behind that the lens
// sinks into the hill. The way ahead is known, so take the mean of the land
// from a little behind to a little ahead: even, and never late. `sag` is how
// far the land here stands above that mean, `part` how much of it counts.
const hillTime=.13
function hillLine(s){
 const part=smooth(4,8,s.v)
 if(!part||s.feet!=null||(s.body||0)!==(globalThis.groundId||0)||typeof alpine==='undefined')return
 const m=alpine.hydro?.()
 if(!m)return
 const n=8,[x,y]=alpine.local(s),reach=Math.min(5,s.v*hillTime)/n,u=reach*s.east/s.v,v=reach*s.north/s.v
 const land=m.elevation(x,y)
 let sum=n*land
 for(const way of [-1,1]){
  // No steeper than legs can climb, or the edge of a cliff ahead would lift
  // the lens long before the player gets there.
  let last=land,hill=land
  for(let i=1;i<n;i++){
   const next=m.elevation(x+way*i*u,y+way*i*v),most=2.2*reach
   hill+=Math.max(-most,Math.min(most,next-last));last=next;sum+=(n-i)*hill
  }
 }
 const sag=land-sum/(n*n)
 // On a sharp ridge the lens still stays well above the ground.
 return {part,land,sag:part*sag/(1+sag**4)**.25}
}
function walkStep(s,input){
 let a=footFrames.get(s)
 if(!a){a={};footFrames.set(s,a)}
 const continuous=a.t===s.time&&a.endLat===s.lat&&a.endLon===s.lon&&a.body===s.body&&a.feet===s.feet
 const walking=onFoot(s)&&s.v<lensPace
 const feet=walking?(continuous?a.floor:walkFloor(s)):s.feet,up=s.jump
 a.lat=s.lat;a.lon=s.lon;a.height=up;a.crouch=s.crouch||0;a.phase=s.stride||0;a.bob0=a.bob||0;a.lope0=a.lope||0
 const yaw=s.yaw,tilt=s.tilt,rover=s.rover,chassis=rover?.z
 // A climb takes the boots over from the stride where they are, and gives
 // them back where it set them down.
 const climb=s.scramble,boots=walking&&!climb&&s.jump<=0&&typeof alpine!=='undefined'&&alpine.bootsNow?.(s,continuous?a.steps:null)
 advance(s,DT,input)
 if(s.scramble&&!climb&&boots)parkour.takeBoots?.(s,boots)
 const set=climb&&!s.scramble&&s.jump===0&&climb.spots
 // A vehicle rides on its springs, so its height moves with the ticks too.
 const heave=rover&&s.rover===rover?rover.z-chassis:0
 a.heave=Math.abs(heave)<1?heave:0
 // The chase camera leans with the ground a car stands on. Let it follow in
 // about a tenth of a second, or it nods whenever a wheel meets a bump.
 if(rover&&s.rover===rover&&a.leaning===rover){
  const k=1-Math.exp(-DT*11)
  a.slope0=a.slope;a.slope=[mix(a.slope[0],rover.pitch,k),mix(a.slope[1],rover.roll,k)]
 }else{a.leaning=s.rover;a.slope0=a.slope=s.rover?[s.rover.pitch,s.rover.roll]:null}
 // Absorb footfalls in the vertical camera offset only. Never feed it
 // back into aiming, collision, targeting, hand position or physics.
 const contact=!s.rover&&!s.riding&&!s.third&&!s.swim&&!s.wings&&!s.falling&&!s.climb&&!s.scoped&&s.jump<=0
 const gain=contact?smooth(.15,3,s.v)*mix(.013,.024,smooth(6.5,12,s.v))*(1-.6*sidestep(s)):0
 a.bob=mix(a.bob0,gain,1-Math.exp(-DT*14))
 // In low gravity the eye also rises and sinks with each floating stride.
 a.lope=mix(a.lope0,contact?footLope(s,s.v,Math.PI/2):0,1-Math.exp(-DT*14))
 const turned=turnFrame(s)
 a.du=s.yaw-yaw-turned.yaw;a.dv=s.tilt-tilt-turned.pitch
 a.endLat=s.lat;a.endLon=s.lon;a.t=s.time
 // Track the change in support in world metres, including the first
 // step off plain terrain. A drop can transfer floor height into jump
 // in one tick. Follow that ballistic motion directly, never filter it twice.
 const active=walking&&onFoot(s)&&s.v<lensPace
 const floor=active?walkFloor(s):s.feet
 const rise=floor-feet
 // A short drop onto a verified tread is a grounded transfer. forge.move
 // otherwise converts the missing height into airtime, disabling both
 // boots for a whole descent. Leave jumps and unprobed edges ballistic.
 if(active&&continuous&&a.tread?.next&&up===0&&s.jv===0&&rise<-.075&&rise>=-.65&&Math.abs(s.jump+rise)<.001){
  const {via,next}=a.tread,landing=via&&Math.abs(via.z-floor)<.025?via:next
  const [x,y]=alpine.local(s)
  if(Math.abs(landing.z-floor)<.025&&Math.hypot(landing.x-x,landing.y-y)<s.v*DT+.04)s.jump=0
 }
 // Uneven ground drops away by a hair between two ticks. That is still
 // contact. Called a jump, it took the boots off their steps, and the next
 // step up reached the lens all at once.
 if(active&&follows(up)&&follows(s.jump)&&s.jv<=0&&s.jv>-.5)s.jump=s.jv=0
 const follow=active&&Number.isFinite(rise)&&Math.abs(rise+s.jump-up)<=1.46
 // A climb starts from wherever the lens still trails the last step, and a
 // hop hands back what is left of it.
 const keep=continuous&&(follow||!!s.scramble||!!climb)
 // Over an edge the lens rides on the line between the footholds, which is
 // not where the floor below it is. `hang` is how far below that floor.
 const hang=a.steps?a.steps.hang:0
 // Over open land a runner's lens follows the line of the hill itself. Only
 // what stands out of the land is left for the filter below.
 const hill=follow&&s.jump===0&&!a.steps?.active&&hillLine(s)
 const land=hill&&continuous&&a.hill?hill.part*(hill.land-a.hill.land):0
 const old=keep?a.lag:0,rest=keep&&hill?old-(a.hill||hill).sag:old
 const step=follow&&s.jump===0&&follows(up)?rise-up:0
 // Exact critically damped response at the simulation rate. Keep velocity
 // through successive risers so the camera climbs in one continuous sweep.
 // Without the hill in it, it may be soft, also over a rock at a sprint.
 const rate=24+18*smooth(4,12,s.v)*(1-(hill?.part||0)),decay=Math.exp(-rate*DT)
 const goal=a.steps&&follow?hang+step:0
 // Whoever lands on a hill, or steps off a rock onto it, takes up its climb
 // from the way the lens was moving and not all at once.
 const taken=hill&&continuous&&!a.hill?Math.max(-15,Math.min(15,hill.part*rise/DT-(a.pace||0))):0
 const speed=(keep?a.speed:0)+taken,gap=rest+step-land-goal,slope=rate*gap-speed
 a.lag=Math.max(-1.42,Math.min(1.42,goal+(gap+slope*DT)*decay+(hill?hill.sag:0)))
 a.speed=(speed+rate*slope*DT)*decay
 if(Math.abs(a.lag)<.00001&&Math.abs(a.speed)<.0002)a.lag=a.speed=0
 a.hill=hill||null;a.pace=Number.isFinite(rise)?(rise+s.jump-up-a.lag+old)/DT:s.jv||0;a.floor=floor;a.feet=s.feet;a.body=s.body
 a.leap=Number.isFinite(rise)&&Math.abs(rise+s.jump-up)>=1.47
 // How the floor moved in this tick, where that joins up with the jump. Over
 // open ground in the air there is no floor to follow, only the climb.
 a.air=!Number.isFinite(rise);a.rise=!s.rover&&!a.air&&!a.leap?rise:0
 a.offset=!s.rover&&Number.isFinite(rise)&&Math.abs(rise+s.jump-up)<1.47?rise+old:0
 // No need to scan the same patch of level ground on every 120 Hz
 // tick. Always sample a real rise and recheck an active contact.
 if(!follow||s.jump!==0||!continuous){a.tread=null;a.probe=0}
 // Only a real drop is left airborne here, never a step down a stair.
 if(s.walk)globalThis.parkour?.after(s,DT)
 if(follow&&s.jump===0&&!set&&!a.steps?.active&&typeof alpine!=='undefined'&&alpine.walkTread){
  a.probe+=s.v*DT
  if(a.tread||a.probe>=.05||Math.abs(step)>.075){
   a.tread=alpine.walkTread(s,a.tread,floor,step)
   a.probe=0
  }
 }
 // Treads carry their own boots. Everything else with an edge is planned here.
 if((follow||set)&&s.jump===0&&!a.tread&&typeof alpine!=='undefined'&&alpine.footfalls){
  a.steps=alpine.footfalls(s,set?alpine.landedAt(s,set):continuous?a.steps:null,floor,DT)
  if(a.steps)a.steps.hang=floor-a.steps.line
 }else a.steps=null
 const kept=!!(s.scramble||climb||a.tread||a.steps?.active)
 if(!continuous)a.on=a.up=null
 leadOn(a,s,input,.12+.25*Math.max(0,s.jump||0))
 a.ahead0=continuous&&a.ahead!=null?a.ahead:kept?0:1
 a.ahead=kept?Math.max(0,a.ahead0-Math.min(leadStep,.004/Math.max(1e-9,Math.hypot(...a.on)))):Math.min(1,a.ahead0+leadBack)
}
// The knees give as the boots land, then straighten. A small hop barely
// shows and a long fall sinks deep. Only the lens moves, never the aim.
function landingDip(q){
 const age=q.time-(q.plantTime??-10),force=q.plantForce||0,length=(.24+.26*force)/footTempo(q)
 if(!(age>=0&&age<length)||!onFoot(q)||q.jump>0)return 0
 const t=age/length
 return .24*force*force*smooth(0,.24,t)*smooth(1,.24,t)
}
function walkingView(s){
 const a=footFrames.get(s)
 if(!a||a.t!==s.time||a.endLat!==s.lat||a.endLon!==s.lon||s.climb||globalThis.decks?.rides(s)||s.trip||s.body!==a.body||
    Math.abs(s.lon-a.lon)>.001||Math.abs(s.lat-a.lat)>.001)return view(s)
 const flying=s.jump>0||a.height>0,floor=flying?a.rise:0,climbing=a.air&&flying&&s.feet==null&&!s.rover&&typeof alpine!=='undefined'&&alpine.height
 // Over open ground the height counts from the land below, so its slope belongs
 // to the climb: a runner leaves the ground with the rise of the hill.
 const rise=climbing?s.jump-a.height+alpine.height(s)-alpine.height({__proto__:s,lat:a.lat,lon:a.lon}):a.air?s.jv*DT:s.jump-a.height+floor
 const reach=.12+.25*Math.max(0,s.jump||0),step=Math.hypot((s.lat-a.lat)*R,(s.lon-a.lon)*R*Math.cos(s.lat),rise)
 const t=sat(s.accumulator/DT),ahead=mix(a.ahead0,a.ahead,t),f=t+(a.leap?0:lead(step,reach)*ahead)
 // A fall ends on the ground, not a little below it. Wheels rise and fall in
 // steps, so a vehicle's height is only blended.
 const v=s.rover?Math.min(1,f):f<=1||rise>=0||!flying?f:s.jump<=0?1:Math.min(f,1-s.jump/rise),on=Math.max(0,v-1)
 // Turning by key, stick or mouse is already whole in s.
 const q=a.preview??=Object.create(s)
 q.lat=mix(a.lat,s.lat,t)+mix(a.on0[1],a.on[1],t)*ahead/R
 q.lon=mix(a.lon,s.lon,t)+mix(a.on0[0],a.on[0],t)*ahead/(R*Math.cos(s.lat))
 q.yaw=s.yaw-a.du*(1-f);q.tilt=s.tilt-a.dv*(1-f)
 // On the ground and over it the height leads by `up`, never into the ground.
 const near=!s.rover&&!a.air&&!a.leap&&Number.isFinite(a.floor)&&s.feet===a.feet,base=mix(a.height,s.jump,t)
 const up=near?Math.max(mix(a.up0,a.up,t)*ahead,flying?-base:-1):0
 q.jump=near?base:on?s.jump+rise*on:mix(a.height,s.jump,v);q.crouch=mix(a.crouch,s.crouch||0,f)
 if(on&&flying&&a.air&&s.feet==null&&typeof alpine!=='undefined'&&alpine.height)q.jump+=alpine.height(s)-alpine.height(q)
 if(flying)q.jump=Math.max(0,q.jump)
 q.time=s.time-(1-f)*DT
 if(s.rover&&s.third&&a.slope&&a.slope.every(Number.isFinite)){
  q.rover=Object.create(s.rover,{pitch:{value:mix(a.slope0[0],a.slope[0],v)},roll:{value:mix(a.slope0[1],a.slope[1],v)}})
 }else delete q.rover
 const p=view(q)
 // The interpolated chart position can straddle the cell boundary even
 // when neither endpoint had an explicit floor.
 if(Number.isFinite(a.floor)&&s.feet===a.feet)p.h+=a.floor-walkFloor(p)-(near?mix(a.offset,a.lag,t)-up:on?a.lag+(a.lag-a.offset+floor)*on:mix(a.offset,a.lag,v))
 if(s.rover&&a.heave)p.h-=a.heave*(1-v)
 if(a.tread&&s.feet===a.feet)p.tread=a.tread
 else if(a.steps?.active&&s.feet===a.feet){
  const {pos,was,line}=a.steps
  p.steps={line,feet:pos.map((t,i)=>t&&(was[i]?t.map((v,j)=>mix(was[i][j],v,f)):t))}
 }
 if(!s.third&&!s.swim&&!s.wings&&!s.scoped)
  p.h+=mix(a.bob0,a.bob,f)*Math.sin(2*mix(a.phase,s.stride||0,f))+mix(a.lope0,a.lope,f)*Math.sin(mix(a.phase,s.stride||0,f))**2-landingDip(q)
 return p
}
// The nozzle servo follows the commanded flight mode, never the camera.
// Zero is aft along the fuselage, pi/2 directs the jets under the wings.
function vectorDrive(q,input,dt){
 if(q.landed||q.walk){q.nozzle=Math.PI/2;q.burn=0;return}
 const climb=input.lift||0,forward=input.forward||0,side=input.side||0
 const idle=q.coast||q.free&&!q.flare
 const pad=smooth(125,12,q.h)
 let angle=0,power=sat(q.thrust||0)
 if(q.trip){angle=0}
 else if(idle){power=0;angle=pad*Math.PI/2}
 else if((input.cabinHold||q.steady&&q.hold)&&!q.auto&&!q.launch&&!q.homing){
  angle=Math.PI/2
  power=Math.min(.8,.36*localGravity(q.body,q.h)/9.81)
 }
 else if(q.flare||q.riseTo){angle=Math.PI/2;power=Math.max(.46,power)}
 else if(q.launch||q.auto||q.homing){
  const approach=smooth(2600,45,q.h)
  angle=approach*Math.PI/2
  power=Math.max(power,.54*approach)
 }else{
  const horizontal=Math.hypot(forward,side)
  // A supported hover needs lift. A fall without thrust does not.
  const support=pad*((q.hold||q.launchHold||horizontal||climb)?.4:0)
  const lift=Math.max(support,climb,climb<0?pad*.27:0)
  angle=lift?Math.atan2(lift,horizontal):0
  if(forward<0)angle=Math.PI*.57
  if(climb<0&&!horizontal)power=lift*.67
  else if(!horizontal&&!climb)power=support*.68
 }
 // Trim for hull pitch during vertical manoeuvres. The joint has a
 // small reverse range for braking and cannot turn through the wing.
 angle=Math.min(Math.PI*.61,Math.max(0,angle+(q.attitude?.pitch||0)*smooth(.4,1.56,angle)))
 q.nozzle=mix(q.nozzle??angle,angle,1-Math.exp(-dt*6.4))
 q.burn=mix(q.burn||0,power,1-Math.exp(-dt*(power?11:7)))
}
// After a hitch the display owes the world a burst of time. Paid at once it
// is a leap across the screen, so hand it out over the next few frames. No
// time is lost, input always acts on the frame that reads it, and the world
// is never more than LIMIT behind the wall clock.
function framePace(){
 const LIMIT=.12
 let owed=0,usual=1/60
 return {
  take(dt){
   if(!(dt>0))return 0
   usual+=.3*Math.max(-.006,Math.min(.006,dt-usual))
   owed+=dt
   const give=Math.max(Math.min(owed,usual+(owed-usual)*.2),owed-LIMIT)
   owed-=give
   return give
  },
  get owed(){return owed}
 }
}
const glide=framePace()
// The picture falls between two fixed ticks. Anything that moves by ticks
// can be drawn there: `note` what one tick changed, then `at` takes back the
// part of it that has not happened yet, or above 1 carries it on. Changes made
// outside a tick, such as a mouse turn, are kept whole. A jump to another
// place is never blended.
const between={
 note(row,keys,a,b){for(const k of keys){const d=b[k]-a[k];row[k]=Number.isFinite(d)?d:0}return row},
 at(q,row,keys,f){for(const k of keys)if(row[k])q[k]-=row[k]*(1-f);return q}
}
// Third person follows one even line over a flight of steps. The solver
// changes floor a whole step at a time, which suits the feet, not the lens.
// eye runs midway between the steps. hips never stand higher than the lower
// foot can reach. Both are floor heights in world metres.
function stairLine({plant,back,next,dx,dy},x,y,speed,floor){
 const along=t=>(x-t.x)*dx+(y-t.y)*dy,here=plant?plant.z:floor
 const before=plant?back?back.z:here:floor,after=next?next.z:here
 const start=plant?(before+here)/2:here,low=Math.min(before,here)
 const t=Math.max(0,Math.min(1.2,next?1+along(next)/Math.max(.05,plant?along(plant)-along(next):next.runIn||.42):along(plant)/.34))
 // Standing still, both feet come to rest on this step.
 const rest=smooth(1,.04,speed),k=next?t:Math.min(1,t)
 return {eye:mix(mix(start,(here+after)/2,k),here,rest),hips:mix(mix(low,Math.min(here,after),k),here,rest)}
}
// Runs out a sudden difference over a short time instead of showing it. The
// value itself is never late: only the jump that shift() was told of fades.
function gapFader(rate){
 let gap=0,speed=0
 return {
  shift(d){gap+=d},clear(){gap=speed=0},
  step(dt){
   const fade=Math.exp(-rate*dt),pull=speed+rate*gap
   gap=(gap+pull*dt)*fade;speed=(speed-rate*pull*dt)*fade
   return gap
  }
 }
}
// The arm that holds the third-person camera, as a share of its full length.
// It closes in quickly, eases back out, and starts afresh after a cut.
function cameraArm(down=14,up=5){
 let held=1,speed=0,at=-9,kind
 return (free,now,mode)=>{
  const dt=now-at
  if(mode!==kind||dt>.3||dt<0){held=free;speed=0}
  else{
   const rate=free<held?down:up,gap=held-free,pull=speed+rate*gap,fade=Math.exp(-rate*dt)
   held=free+(gap+pull*dt)*fade;speed=(speed-rate*pull*dt)*fade
  }
  at=now;kind=mode
  return held
 }
}
const hullKeys=['lat','lon','h','yaw','pitch','bank','thrust','lookTilt'],turnKeys=['pitch','bank','yaw']
const hullFrames=new WeakMap()
// The height of a ship counts from the ground straight below it, so between two
// places the ground has its share in it.
function shipGround(s){return solid(s.body)&&s.h<3500&&typeof alpine!=='undefined'&&alpine.height?.(s)||0}
function hullBefore(s){
 let a=hullFrames.get(s)
 if(!a){a={from:{},turn:{},step:{},swing:{},go:[0,0,0]};hullFrames.set(s,a)}
 for(const k of hullKeys)a.from[k]=s[k]
 a.pos=s.pos;a.body=s.body;a.ground0=shipGround(s)
 a.posed=!!s.attitude
 if(a.posed)for(const k of turnKeys)a.turn[k]=s.attitude[k]
 return a
}
function hullAfter(s,a){
 between.note(a.step,hullKeys,a.from,s)
 const turned=turnFrame(s)
 a.step.yaw-=turned.yaw;a.step.pitch-=turned.pitch
 a.step.yaw=Math.atan2(Math.sin(a.step.yaw),Math.cos(a.step.yaw))
 a.posed=a.posed&&!!s.attitude
 if(a.posed){
  between.note(a.swing,turnKeys,a.turn,s.attitude)
  a.swing.yaw=Math.atan2(Math.sin(a.swing.yaw),Math.cos(a.swing.yaw))
 }
 a.climb=a.step.h+shipGround(s)-a.ground0
 a.go=add(s.pos,a.pos,-1);a.t=s.time;a.end=s.pos
 a.whole=s.body===a.body&&!s.landed&&length3(a.go)<=length3(s.vel)*DT*3+.5&&Math.abs(a.step.lon)<1
}
// The ship as it should be drawn right now, for the camera only.
function flyingView(s){
 const a=hullFrames.get(s)
 if(!a?.whole||a.t!==s.time||a.end!==s.pos||s.landed||s.trip||s.body!==a.body)return s
 const f=sat(s.accumulator/DT)+lead(length3(a.go),.25*Math.max(0,s.h)),q=between.at({...s,actor:s},a.step,hullKeys,f)
 if(f>1)q.h=Math.max(Math.min(s.h,.7),s.h+a.climb*(f-1)+shipGround(s)-shipGround(q))
 q.pos=add(s.pos,a.go,f-1)
 if(a.posed&&s.attitude)q.attitude=between.at({...s.attitude},a.swing,turnKeys,f)
 return q
}
function step(s,dt,input){
 s.accumulator+=dt
 while(s.accumulator+1e-12>=DT){
  Object.assign(turnFrame(s),{yaw:0,pitch:0})
  const hull=s.walk||s.trip||s.accumulator>=2*DT?null:hullBefore(s)
  if(s.walk&&!s.homing&&!s.trip){
   walkStep(s,input);if(s.edge||s.tip)heating(s,DT,0,0,0)
  }
  else if(s.homing&&!s.trip){flightDeck.navigate(s,DT);dynamics(s,DT)}
  else{
   advance(s,DT,input)
   dynamics(s,DT,input.lift||0)
   if(!s.walk&&!s.trip&&!s.landed&&!s.homing&&typeof flightDeck!=='undefined')flightDeck.advance(s,DT)
  }
  if(!s.walk)vectorDrive(s,input,DT)
  if(hull)hullAfter(s,hull)
  s.accumulator-=DT
  turnFrame(s).early=0
 }
 // Whoever is on a mount or a Titan moves with it. Everything there is worked
 // out for this very moment, so what is left of the time is a short tick.
 if(s.walk&&(s.climb||globalThis.decks?.rides(s))&&!s.trip&&!s.homing&&s.accumulator>1e-9){const rest=s.accumulator;s.accumulator=0;advance(s,rest,input)}
 turnAhead(s,input)
}
// Direct flight in the local tangent frame. The pilot owns the heading.
// Integrate a damped velocity, transporting it around the planet after each step.
function skyPitch(h){return .54*smooth(18000,470000,h)+(Math.PI/2-.54)*smooth(480000,5600000,h)}
function steerMount(q,yaw,pitch){
 if(q.lookTilt){q.pitch+=q.lookTilt;q.lookTilt=0}
 const turned=turnFrame(q),from=q.pitch
 q.yaw+=yaw
 if(pitch)q.aimed=true
 const room=smooth(200,20000,q.h)
 q.pitch=Math.min(mix(1.29,Math.PI/2,room),Math.max(-mix(1.38,Math.PI/2,room),q.pitch+pitch))
 turned.yaw+=yaw;turned.pitch+=q.pitch-from
 q.turnPulse=Math.max(-1,Math.min(1,(q.turnPulse||0)+yaw*2.4))
 const frame=enu(unit(q.pos))
 q.nose=fromBasis(frame,[Math.sin(q.yaw),Math.cos(q.yaw),0])
}
function liftOff(q){
 if(!q.landed||q.walk||q.trip)return
 if(typeof flightDeck!=='undefined'&&flightDeck.launchClear&&!flightDeck.launchClear(q))return false
 q.landingEye=undefined;q.landingPlan=null
 q.landed=q.auto=q.coast=q.launch=q.fast=false
 q.launchHold=true;q.free=q.hold=false;q.brake=0; q.vel=[0,0,0];q.v=0;q.riseTo=q.departure?26:4.5;q.elapsed=0
}
// Shed vertical speed at constant acceleration over the last 2.6 s.
// Integrating sqrt(height) reaches exactly zero even at a low frame rate.
const flareHeight=3.25,flareSeconds=2.6
function flareStep(h,dt,boost=false){
 if(boost)dt*=1.09
 const next=Math.max(0,Math.sqrt(h)-dt*Math.sqrt(flareHeight)/flareSeconds)**2
 return mix(next,Math.max(0,h-dt*Math.min(38,.44+h*1.4)),smooth(flareHeight,13,h))
}
function touchDown(q){
 q.touchTime=q.time;q.flare=false
 q.landingPlan=q.departure=null;q.precision=false
 q.fallFast=q.free=q.hold=q.launchHold=false;q.brake=0;q.aimed=false;q.wingTrim=0;q.boostTime=0
 q.contactSpeed=q.v;q.vel=[0,0,0];q.v=q.h=q.riseTo=q.bank=q.thrust=q.pitch=q.turnPulse=0
 q.pos=mul(unit(q.pos),R)
 q.fast=q.auto=q.launch=q.coast=false;q.landed=true
}
// Gravity for an unpowered, airborne ship. Use the current body's GM
// and radius even though the renderer uses a common reference sphere.
const wells=[[R,MU],[1737400,4.90487e12],[3389500,4.28284e13],[2439700,2.2032e13],[6051800,3.24859e14],[69911000,1.266865e17],[58232000,3.79312e16],[25362000,5.79394e15],[24622000,6.836529e15],[695700000,1.3271244e20]]
// The planet that hangs beside this one (built-world.js, body 10).
function weighNeighbour(){const v=globalThis.neighbour?.world;if(v)wells[10]=[6371000*v.size,3.986004418e14*v.size**2*v.gravity]}
weighNeighbour()
// Fictional worlds use a stable radius and bulk density per Atlas address.
// A single-entry cache keeps the 120 Hz inner loop allocation-free here.
let lastWorld,generatedWell
function well(id){
 if(wells[id])return wells[id]
 if(!(id>=100)||typeof kind!=='function')return wells[0]
 if(lastWorld===id)return generatedWell
 lastWorld=id
 const star=kind(id)===9
 const scale=star?.7+.65*hash01(id+19):.45+.86*hash01(id+19)
 const density=star?1/(scale*scale):.6+.64*hash01(id+913)
 const [radius,gm]=wells[star?9:0]
 return generatedWell=[radius*scale,gm*density*scale**3]
}
// One retrograde impulse. Aim the unpowered ellipse through the surface,
// then leave the entire descent to the same integrator as manual flight.
function deorbit(q){
 if(!q.coast||!solid(q.body)||q.h<20000)return false
 const [radius,gm]=well(q.body),apo=radius+q.h,peri=.72*radius
 const target=Math.sqrt(2*gm*peri/(apo*(apo+peri)))
 const up=unit(q.pos),track=unit(add(q.vel,up,-dot(q.vel,up)))
 q.vel=mul(track,target);q.v=target
 q.coast=q.hold=q.launchHold=false;q.riseTo=q.brake=0
 q.fallFast=q.free=true
 return true
}
function localGravity(id,h=0){const [radius,mu]=well(id);return mu/(radius+h)**2}
// What everything near the player falls with, in m/s²: the world underfoot,
// times what a game made of it (`physicalBodies.pull`). Whatever moves by
// itself asks this and has no number of its own.
function gravityHere(id=typeof s==='object'&&s?.body||0){return localGravity(id)*(typeof physicalBodies==='undefined'?1:physicalBodies.pull)}
function orbitalSpeed(q){const [radius,mu]=well(q.body);return Math.sqrt(mu/(radius+q.h))}
// Dynamic pressure in Pa. The gust field is sampled in the local tangent
// frame at the same fixed step as thrust, never from a camera frame.
function airLoad(q){
 return q.walk||q.landed?0:.5*airDensity(q)*q.v*q.v
}
// Someone on the ground or something loose, moved by whatever flows there. A
// lift can pick it up, and it comes down again when the wind subsides.
function blowLoose(o,dt,m,z,mass=75){
 if(!dt||typeof alpine==='undefined'||!alpine.flow)return false
 const up=o.windHeight||0,flow=alpine.flow(o.x,o.y,z+up,{tall:Math.min(1.7,.4*Math.cbrt(mass)),mass,grip:up?.05:.6})
 if(!flow&&!up)return false
 const step=Math.min(dt,.14),speed=o.windSpeed||0
 if(flow){
  const x=o.x+flow.go[0]*step,y=o.y+flow.go[1]*step
  if(!m.torchSolid(x,y,z+up+.7)&&(up>.5||!m.solidStep?.(o.x,o.y,x,y,z,.3))){o.x=x;o.y=y}
 }
 o.windSpeed=speed+step*((flow?.go[2]||0)-gravityHere()-1.24*speed)
 o.windHeight=Math.max(0,up+o.windSpeed*step)
 if(!o.windHeight)o.windSpeed=0
 return true
}
function gust(q){
 if(q.h>112000||q.h<60||q.v<65)return 0
 const force=smooth(75,1800,q.h)*smooth(300,26000,airLoad(q))
 const phase=q.time*2.3+q.lat*617+q.lon*449
 return force*(.66+.74*q.rain)*(3.8*Math.sin(phase)+2.5*Math.sin(phase*2.31))
}
function ballistic(q,dt){
 const [radius,mu]=well(q.body),up=unit(q.pos),ground=solid(q.body)&&q.h<3500&&typeof alpine!=='undefined'
 const floor=ground?alpine.height(q):0
 const pos=mul(up,radius+q.h)
 const g=mul(up,-mu/(radius+q.h)**2)
 const buffeting=gust(q)
 if(buffeting)q.vel=add(q.vel,cross(q.nose,up),buffeting*dt)
 // Leave the orbit and the ballistic arc alone until a landing burn is
 // necessary. The envelope allows more thrust during hypersonic entry,
 // joining the same 2.6 s terminal curve as powered and guided landings.
 const sink=-dot(up,q.vel),gap=Math.max(0,q.h-flareHeight)
 const limit=Math.hypot(2*flareHeight/flareSeconds,Math.sqrt(48*gap),.8*gap)
 const impact=sink+dt*localGravity(q.body,q.h)
 if(q.landingEye==null&&solid(q.body)&&impact>0&&(impact>=limit||q.h<=flareHeight)){
  // Passive touchdown can begin between two rendered frames.
  q.landingEye=q.pitch+(q.lookTilt||0)+(typeof firstPerson!=='undefined'&&firstPerson?0:.155)*(1-smooth(10000,100000,q.h))
 }
 q.flare=solid(q.body)&&impact>0&&(impact>=limit||q.h<=flareHeight)
 if(q.flare){
  const next=q.h>flareHeight?q.h-limit*dt:
   Math.max(flareStep(q.h,dt),q.h-impact*dt)
  const tangent=mul(add(q.vel,up,sink),Math.exp(-dt*(.9+3.8*(1-smooth(0,45,q.h)))))
  const normal=unit(add(up,tangent,dt/(radius+q.h)))
  q.nose=unit(add(q.nose,normal,-dot(q.nose,normal)))
  const frame=enu(normal)
  q.lat=Math.asin(normal[2]);q.lon=Math.atan2(normal[1],normal[0])
  q.yaw=Math.atan2(dot(q.nose,frame[0]),dot(q.nose,frame[1]))
  q.vel=add(tangent,normal,(next-q.h)/dt);q.v=length3(q.vel)
  q.h=next;q.pos=mul(normal,R+next)
  q.pitch*=Math.exp(-dt*3);q.bank*=Math.exp(-dt*5)
  q.thrust=mix(q.thrust,.42+.52*smooth(1,32,next),1-Math.exp(-dt*6))
  if(next<=.000001)touchDown(q)
  return
 }
 const next=add(add(pos,q.vel,dt),g,.5*dt*dt)
 const radial=unit(next),r=length3(next)
 q.vel=add(q.vel,add(g,radial,-mu/(r*r)),.5*dt)
 // Thin air at altitude. Smooth quadratic drag at sea level.
 if(q.body===0&&q.h<110000)q.vel=mul(q.vel,1/(1+.00038*airDensity(q)/1.225*length3(q.vel)*dt))
 q.v=length3(q.vel)
 q.nose=unit(add(q.nose,radial,-dot(q.nose,radial)))
 q.lat=Math.asin(radial[2]);q.lon=Math.atan2(radial[1],radial[0])
 const axes=enu(radial)
 q.yaw=Math.atan2(dot(q.nose,axes[0]),dot(q.nose,axes[1]))
 q.h=r-radius+(ground?floor-alpine.height(q):0)
 q.bank*=Math.exp(-dt*5);q.thrust*=Math.exp(-dt*2.8)
 q.pos=mul(radial,R+q.h)
 // A rising hillside may intersect a lateral glide between samples.
 if(q.h<=0&&solid(q.body)){touchDown(q);return}
 if(!solid(q.body)&&q.h<110000){q.h=110000;q.pos=mul(radial,R+q.h);q.vel=mul(q.nose,orbitalSpeed(q));q.v=length3(q.vel);q.coast=true}
}
// A ship holding station far above a world never quite stops. It keeps a
// slow drift, so the ground always slides past the windows. Straight below,
// a scenic pace turns by about a sixth of a degree each second from any height.
function scenicPace(q){return Math.min(10000,45+.0028*Math.max(0,q.h))}
function highDrift(q){return smooth(60000,150000,q.h)*scenicPace(q)}
function mountStep(q,dt,input){
 if(q.departure){
  if(q.h>=25.9||input.lift<0||input.forward||input.side){
   q.departure=null
   if(input.forward||input.side)q.riseTo=Math.min(4.5,q.riseTo||0)
  }
 }
 q.levelFlight=!!input.level&&q.h<10000
 const turn=input.turn||0
 const part=turnTime(q,dt)
 steerMount(q,turn*part*2.43,(input.pitch||0)*part*1.65)
 const f=input.forward||0,x=input.side||0,u=input.lift||0
 const mag=Math.max(1,Math.hypot(f,x,u))
 const h=q.h,old=unit(q.pos),east=cross(q.nose,old)
 const surface=solid(q.body)
 const atmospheric=surface&&h<3500&&typeof alpine!=='undefined'
 const floor=atmospheric?alpine.height(q):0
 const pace=mix(14+Math.min(13,h*.38),cruise(h),smooth(32,520,h))*(1+.075*smooth(12,210,h))
 // Keep precision near the ground. A sustained burn scales with clearance
 // and ramps back in after a tap, even in space.
 const power=input.boost&&(f||x||u)
 q.boostTime=power?Math.min(1.2,(q.boostTime||0)+dt):0
 // Travel scales with clearance above the local body. No orbital or
 // atmospheric thresholds switch speeds instantaneously.
 q.extraDrive=!!(power&&input.quick)
 const gain=q.extraDrive?1.36:1
 const clear=Math.max(0,h)
 const deep=smooth(85000,950000,clear)
 const target=Math.min(2016500,pace*1.68+clear*(.16+.59*deep)*1.09)
 let speed=power?mix(pace,target*gain,smooth(0,.86,q.boostTime)):pace
 // L3 scales horizontal cruise before approach and vertical safety limits.
 if(power&&input.shipBoost){
  const floorSpeed=pace*(input.quick?4:2)
  speed=mix(pace,Math.max(target*gain,floorSpeed),smooth(0,.86,q.boostTime))
 }else if(power&&input.padPower)speed=mix(pace,speed,.8)
 // An unsteered vertical climb can keep the planet in sight. A pitch
 // input gives the pilot permanent control, including at either pole.
 if(!q.aimed&&u&&!f&&!x){
  // Only ease an untouched view. Never snap the pilot's aim to the horizon.
  const target=u>0?skyPitch(h):mix(.16,1.31,smooth(80,16000,h))+.26*smooth(170000,2000000,h)
  q.pitch=mix(q.pitch,target,1-Math.exp(-dt*(u>0?15:2.55)))
 }
 const pitch=(q.pod?q.pitch:q.attitude?.pitch??q.pitch)*(input.level?smooth(10000,100000,h):1)
 const a=f*(f<0?.72:1)/mag
 const closing=u?-u/mag:a*Math.sin(pitch)
 // Level flight also acts as an approach governor. Limit *total* drive
 // speed on descent, so a shallow approach cannot skip over the terrain.
 const assist=input.level&&surface?smooth(.005,.36,closing):0
 if(assist&&power){
  const near=16+.38*h
  const ceiling=mix(near,4300+.19*h,smooth(13000,52000,h))+.0000012*Math.max(0,h-90000)**2
  speed=mix(speed,Math.min(speed,ceiling),assist)
 }
 const cruiseF=speed*a*Math.cos(pitch)
 const strafe=speed*.89*x/mag
 let vertical=speed*(u?u/mag*(h<65?.8:1):-a*Math.sin(pitch))
 if(u<0||h>=q.riseTo-.06)q.riseTo=0
 if(q.riseTo)vertical=Math.max(vertical,Math.min(10,(q.riseTo-h)*7))
 if(vertical<0){
  const descent=mix(1.9,.73,smooth(1500,12500,h)*(1-smooth(320000,720000,h)))
  const capture=2.5+.29*h+Math.max(0,h-120000)**2*.0000018
  vertical=Math.max(vertical,-mix(2.6+h*descent,Math.min(capture,2.6+h*descent),assist))
 }
 // Bound the *real* closing rate too, including momentum on a turn
 // from fast transit. Leave time to steer through the last few kilometres.
 const approach=(2.45+clear*(.109+.104*deep))*gain*(power?1.09:1)
 if(vertical<0)vertical=Math.max(vertical,-approach*(power?1:.74))
 if(!surface&&h<110000)vertical=Math.max(vertical,(110000-h)*.65)
 const active=!!(x||f||u||q.riseTo)
 if(x||f||u)q.launchHold=false
 // Leaving the cabin hands over a moving ship. Any thrust, or any other
 // command that ends the hold, gives the pilot ordinary flight again.
 if(q.steady&&active)q.hold=false
 if(!q.hold)q.steady=false
 if(!q.steady)q.regain=0
 const keep=!!(input.cabinHold&&!input.adrift||q.steady),drift=!active&&(q.hold||q.launchHold)?highDrift(q):0
 // Cut thrust, not momentum. Only an explicit hold or landing
 // assist can request a station-keeping burn after powered flight.
 q.brake=0
 if(active)q.landingEye=undefined
 q.flare=false
 q.free=!active&&!q.hold&&!q.launchHold
 if(q.free){
  if(q.h<=20000)q.fallFast=false
  ballistic(q,dt);return
 }
 q.fallFast=false
 // A strafe or a horizontal burn has no vertical support. Apply its
 // lateral thrust in the tangent plane and keep the full radial momentum.
 if(!q.hold&&!q.riseTo&&!u&&!power&&q.h>30&&Math.abs(vertical)<.01&&(x||f)){
  const along=dot(q.vel,q.nose),lateral=dot(q.vel,east)
  const response=1-Math.exp(-4*dt)
  q.vel=add(add(q.vel,q.nose,response*(cruiseF-along)),east,response*(strafe-lateral))
  q.thrust=.38
  ballistic(q,dt);return
 }
 // Give flight mass at altitude and retain fine low-speed positioning.
 const cushion=smooth(280,4800,h)
 const response=active?mix(12,assist?5.1:6.6,cushion*(u>0?0:1)):mix(23,21,cushion)
 const damp=(v,to)=>mix(v,to,1-Math.exp(-dt*response))
 let along=damp(dot(q.vel,q.nose),cruiseF),side=damp(dot(q.vel,east),strafe)+gust(q)*dt
 let vz=Math.max(power?-1.08*approach:-2.6-h*1.9,damp(dot(q.vel,old),vertical))
 // Divert a small fraction of forward momentum in a climb. Rotating
 // the velocity conserves speed, including when the ascent input fades.
 if(u>0&&along>0&&q.wingTrim<0&&h>5){
  const theta=Math.min(.22,Math.max(0,-q.wingTrim))*dt*smooth(8,55,along)
  const fwd=along*Math.cos(theta)-vz*Math.sin(theta)
  vz=along*Math.sin(theta)+vz*Math.cos(theta)
  along=fwd
 }
 if(!q.body&&(h<400||globalThis.shockwave?.active)&&typeof alpine!=='undefined'&&alpine.airMoving){
  const [x,y]=alpine.local(q),air=alpine.flow(x,y,alpine.hydro().terrainLevel(x,y)+h,{dry:true})?.air
  if(air){
   const k=.34*(1-Math.exp(-response*dt)),u=Math.sin(q.yaw),v=Math.cos(q.yaw)
   along+=(air[0]*u+air[1]*v)*k;side+=(air[0]*v-air[1]*u)*k;vz+=air[2]*k*.48
  }
 }
 // The unoccupied helm can hold the local velocity. Reuse the ordinary
 // swept terrain checks and transport the velocity as the horizon turns.
 if(keep){
  along=dot(q.vel,q.nose);side=dot(q.vel,east);vz=dot(q.vel,old)
  // Nobody is watching the ground. Level out of a descent above it.
  vz=Math.max(vz,-1-h*.11)
  // From the windows a fast ship is a blur. Ease down to the scenic pace for
  // as long as the walk lasts, then give the helm its speed back.
  const now=Math.hypot(along,side,vz),slow=scenicPace(q)
  let to=now
  if(input.cabinHold)to=now>slow?mix(now,slow,1-Math.exp(-dt*.9)):now
  else if(q.regain>now)to=q.regain-now<.01*q.regain?q.regain:mix(now,q.regain,1-Math.exp(-dt*1.1))
  else q.regain=0
  if(now>.03&&to!==now){along*=to/now;side*=to/now;vz*=to/now}
 }
 if(drift&&!keep){
  // Settle onto the drift from above, and pick it up gently from rest.
  const now=dot(q.vel,q.nose)
  along=now>drift?Math.max(drift,along):now+(drift-now)*(1-Math.exp(-dt*.4))
 }
 const bank=Math.max(-1,Math.min(1,turn*.8+(q.turnPulse||0)+.58*x))
 q.turnPulse=(q.turnPulse||0)*Math.exp(-10*dt)
 q.bank=mix(q.bank,bank,1-Math.exp(-dt*9))
 q.thrust=mix(q.thrust,active?(input.boost?1:.38):0,1-Math.exp(-dt*7))
 // Exact hover after the short release ease. No autonomous forward drive.
 if(!active&&Math.hypot(along,side,vz)<.025){q.vel=[0,0,0];q.v=0;return}
 const tangent=add(mul(q.nose,along),east,side)
 const normal=unit(add(old,tangent,dt/(well(q.body)[0]+h)))
 q.nose=unit(add(q.nose,normal,-dot(q.nose,normal)))
 const frame=enu(normal)
 q.lat=Math.atan2(normal[2],Math.hypot(normal[0],normal[1]))
 q.lon=Math.atan2(normal[1],normal[0])
 q.yaw=Math.atan2(dot(frame[0],q.nose),dot(frame[1],q.nose))
 const ground=atmospheric?alpine.height(q):0
 if(surface&&u<0&&vz<0&&h<8)vz=Math.max(vz,(flareStep(h,dt,power)-h)/dt)
 let height=h+floor-ground+dt*vz
 // Look ahead across the swept hull. Crest the natural hillsides without
 // pulling a hovering pilot down the other side.
 const drive=Math.hypot(along,side)
 if(atmospheric&&drive>.2&&height<100&&alpine.clearance){
  const limit=alpine.clearance(q,ground)
  height=Math.max(height,Math.min(limit,h+floor-ground+dt*(12+drive*1.9)))
 }
 if(surface&&height<=.00005&&u<0){
  q.vel=add(tangent,normal,vz);q.v=length3(q.vel);q.pos=mul(normal,R);touchDown(q);return
 }
 const min=surface?(u<0?0:Math.min(h,1.35)):100000
 if(height<min){height=min;vz=Math.max(0,vz)}
 q.h=height;q.pos=mul(normal,R+height)
 q.vel=add(add(mul(q.nose,along),cross(q.nose,normal),side),normal,vz)
 q.v=length3(q.vel)
}

// Levels are game intensity settings. Each event remembers its own grade.
let sharedWeather=null
function weatherTime(s){return sharedWeather?sharedWeather.time+(performance.now()-sharedWeather.at)/1000:globalThis.atmosphere?.time?.(s)??s.time}
// A haboob crosses once, in one direction. The wall is the distance from the
// place it was called to its front. Once most of it has gone by it weakens,
// lifts into clouds and is spent. Everyone in a room can work this out.
const haboobPath={
 from:174,weak:-130,end:-650,passed:-1e9,
 speed:level=>4+7*(level-1)*.25,
 // A called storm arrives at full speed. Its thickest part then stands over
 // the player for nine minutes, and it lifts and thins out at full speed.
 inside:-20,outside:-170,stay:.28,
 remaining(level,wall){
  const slow=Math.max(0,Math.min(wall,this.inside)-this.outside)
  return Math.max(0,wall-this.end-slow)/this.speed(level)+slow/this.stay
 },
 swept(level,start,age){
  const pace=this.speed(level)
  let wall=start
  for(const [edge,v] of [[this.inside,pace],[this.outside,this.stay]])if(wall>edge&&age>0){
   const t=Math.min(age,(wall-edge)/v)
   wall-=t*v;age-=t
  }
  return start-wall+Math.max(0,age)*pace
 },
 // A natural storm grows and dies down, so its speed changes on the way.
 natural:age=>1+Math.round(4*Math.sin(Math.PI*Math.min(41,Math.max(0,age))/41)),
 travelled(age){
  let sum=0
  for(let t=0;t<age;t+=.5)sum+=Math.min(.5,age-t)*this.speed(this.natural(t))
  return sum
 },
 spent(wall){return sat((this.weak-wall)/(this.weak-this.end))},
 over(age,level){return this.from-age*this.speed(level)<=this.end}
}
// A tornado picked from the weather menu also ends by itself. It loses
// strength on the way out, like the haboob. Seconds of weather time.
const twisterPath={life:900,weak:150,passed:-1e9}
// A hurricane, called from the disasters. It grows for half a minute, passes
// slowly with its calm eye in the middle, and dies down again. The distances
// are those of weather::cycloneWind in source/storms.h.
const cyclonePath={eye:150,wall:260,reach:1900,life:600,grow:28,fade:110,
 speed:power=>4.2+.35*power,
 strength(age,life=this.life){return sat(age/this.grow)*sat((life-age)/Math.min(this.fade,life/3))},
 // Cover and rain over a place this far from the middle.
 sky(d,power,strength){
  const wet=smooth(.55*this.eye,this.wall,d)*smooth(this.reach,.6*this.reach,d)
  return {cover:-.45+.45*smooth(this.eye*.6,this.wall,d)+.85*wet*strength,rain:strength*wet*(.55+.09*power)}
 }
}
// Rare dust fronts crossing the dune field and canyon. Use the same
// regional field as the ground mesh; the timer is shared by crew members.
function naturalStorm(q,wt){
 const cycle=wt%440
 if(cycle>322&&cycle<375)return !sharedWeather&&Math.abs(wt-twisterPath.passed)<440?0:6
 if(cycle<=160||cycle>=201||q.body!==0||q.h>3000||typeof alpine==='undefined')return 0
 // A storm that has just blown itself out is not followed by the next.
 if(!sharedWeather&&Math.abs(wt-haboobPath.passed)<440)return 0
 // At most one passage every four cycles, with deterministic gaps.
 const pass=Math.floor(wt/440)
 if(pass%4!==2||Math.sin(pass*85.13)<-.52)return 0
 const area=alpine.region?.(q)
 if(area!==1&&area!==7||alpine.shore(q)<12)return 0
 return 5
}
function stormKind(s){
 if(s.eventStorm)return s.eventStorm.kind??6
 if(skyRules.calm)return 1
 if(s.climate)return s.climate
 return naturalStorm(s,weatherTime(s))||(s.charge>.2?4:s.rain>.1?3:0)
}
function stormLevel(s,id){
 if((id===5||id===6||id===9)&&s.eventStorm)return s.eventStorm.power
 if(!s.climate&&id>=3){
  const t=weatherTime(s)%440
  return id===5||id===6?(id===5?haboobPath.natural(t-160):1+Math.round(4*Math.sin(Math.PI*(t-322)/53))):Math.max(1,Math.ceil(s.rain*5))
 }
 const level=s.grades?.[id]||3
 if(id!==6||s.climate!==6)return level
 const left=twisterPath.life-stormAge(s)
 return Math.max(1,Math.min(level,Math.ceil(level*left/twisterPath.weak)))
}
function stormAge(s){
 const wt=weatherTime(s)
 return sharedWeather?wt:s.storm&&s.storm.kind===s.climate?Math.max(0,wt-s.storm.start):0
}
// How long the weather overhead has lasted and about how long is left.
// Rain, thunder and hail picked by hand stay until the player changes them.
function stormTiming(s){
 if(s.eventStorm)return globalThis.worldEvents?.timing||null
 const id=stormKind(s),wt=weatherTime(s),cycle=wt%440
 if(id<3)return null
 if(!s.climate){
  if(id===5)return {gone:cycle-160,left:201-cycle}
  if(id===6)return {gone:cycle-322,left:375-cycle}
  const gone=s.storm?.kind===id?Math.max(0,wt-s.storm.start):0
  // The passing front is a known wave. Rain from a drifting cloud is not.
  if(frontRain(s,wt)<.1)return {gone}
  let left=2
  while(left<400&&frontRain(s,wt+left)>.1)left+=2
  return {gone,left}
 }
 const gone=stormAge(s)
 if(id===6)return {gone,left:Math.max(0,twisterPath.life-gone)}
 if(id!==5)return {gone,open:true}
 const level=stormLevel(s,5),pace=haboobPath.speed(level)
 // A shared room follows one formula in every version of the game.
 if(sharedWeather)return {gone,left:Math.max(0,(haboobPath.from-gone*pace-haboobPath.end)/pace)}
 return {gone,left:haboobPath.remaining(level,s.storm?.kind===5?s.storm.wall:haboobPath.from)}
}
function frontPhase(s,wt){
 return sharedWeather?.5+.31*Math.sin(wt*.036)+.19*Math.sin(wt*.061):.5+.31*Math.sin(s.lon*44+s.lat*19+wt*.036)+.19*Math.sin(s.lat*58+wt*.061)
}
function frontRain(s,wt){return smooth(.72,.98,frontPhase(s,wt))}
function flashPeriod(s){return 19.1-1.8*stormLevel(s,s.climate)}
// The sky eases from what it was, so one broken number would stay for good.
// The globe is drawn from these, and turns black over a broken one.
function mendSky(s){
 for(const [k,clear] of [['cover',-1],['rain',0],['charge',0]])if(!Number.isFinite(s[k]))s[k]=clear
}
function advance(s,dt,input){
 if(s.walk&&globalThis.journeys)input=journeys.steer(s,dt,input)
 if(s.walk&&globalThis.games)input=games.rein(s,input)
 if(typeof buggy!=='undefined'&&(s.body||0)===(globalThis.groundId||0))buggy.coast?.(dt)
 s.time+=dt;globalThis.livingClock?.step(dt,s)
 if(skyRules.calm&&s.eventStorm?.kind!==9){s.cover=-1;s.rain=s.charge=0}
 else{
 // A moving front in automatic mode. Manual forecasts have the same easing.
 const wt=weatherTime(s),cycle=wt%440
 const phase=frontPhase(s,wt)
 const event=s.climate||naturalStorm(s,wt)
 const force=(stormLevel(s,event)-1)*.25
 // A dust devil turns under a blue sky. The dark and the rain come with size.
 const storm=event===6&&s.eventStorm?smooth(.25,1.1,s.eventStorm.wide??1):1
 const bias=storm<1?-.5+storm*(.7+.39*force):event===0?-.09+.26*phase:event===1?-.64:event===2?.16:.2+.39*force
  // A hurricane brings its own sky, even with the weather switched off.
  const gale=s.eventStorm?.kind===9&&typeof alpine!=='undefined'?cyclonePath.sky(Math.hypot(...alpine.local(s).map((v,i)=>v-[s.eventStorm.u,s.eventStorm.v][i])),s.eventStorm.power,s.eventStorm.strength):null
 const wet=storm*(event===0?smooth(.72,.98,phase):event===3||event===4||event===6||event===7||event===8?.27+.73*(1-Math.max(0,1-force)**1.65):0)
 // Incoming moisture can sustain a shower. Only the original front
 // seeds a new air mass, so a cloud cannot keep spawning its successor.
 s.frontalRain=wet
 const rain=event===0&&s.body===0?Math.max(wet,globalThis.atmosphere?.rain?.((s.lon-HOME_LON)*R*Math.cos(HOME_LAT),(s.lat-HOME_LAT)*R)??0):wet
 const ease=1-Math.exp(-dt*.6)
 s.cover+=ease*((gale?.cover??bias)-s.cover);s.rain+=ease*((gale?.rain??rain)-s.rain)
 s.charge+=ease*((event===4||event===6?storm*(.35+.65*Math.min(1,force*2)):event===0?smooth(.9,.99,phase):0)-s.charge)
 }
 mendSky(s)
 if(s.trip?.suit){travel(s,dt);return}
 if(s.walk){
  if(s.climb?.mount&&mounts.ride(dt,input))return
  if(s.climb&&typeof giants!=='undefined'&&giants.ride(dt,input))return
  // Any world's ground carries a vehicle. The walker's step would drop its height.
  if(s.rover&&(s.body||0)===(globalThis.groundId||0))return buggy.drive(s,dt,input)
  run(s,dt,input);globalThis.games?.pen(s);return
 }
 if(s.pod&&dropPod.step(s,dt,input))return
 if(s.scenic&&shipTrips.step(s,dt,input))return
 if(s.duskCruise){
  if(!s.launch&&!s.coast&&!s.trip&&!s.landed&&!s.homing&&!s.auto&&s.body===0&&!input.lift&&!input.forward&&!input.side&&!input.turn&&!input.pitch){
   sunset.step(s,dt);return
  }
  s.duskCruise=null
 }
 if(s.trip){travel(s,dt);return}
 if(s.landed)return
 if(s.auto||s.launch)s.free=s.flare=false
 if(!solid(s.body)){
  if(s.h<180000)s.auto=false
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
  let along=mix(Math.min(360,2.2*s.h),orbitalSpeed({...s,h:START}),smooth(12000,START,s.h))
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
   s.launch=false;s.pitch=skyPitch(s.h);s.aimed=false;s.bank=s.thrust=0;s.v=orbitalSpeed(s);s.vel=mul(s.nose,s.v);s.coast=true;s.hold=s.launchHold=false
  }
  return
 }
 if(s.coast&&(input.lift||input.forward||input.side))s.coast=false
 if(s.coast&&!s.auto){ballistic(s,dt);return}
 if(!s.auto){mountStep(s,dt,input);return}
 if(s.auto&&(s.precision||solid(s.body)&&s.h<8)){
  const next=flareStep(s.h,dt,input.boost),rate=(s.h-next)/dt
  s.h=next
  const radial=unit(s.pos)
  s.pos=mul(radial,R+s.h);s.vel=mul(radial,-rate);s.v=rate
  s.pitch*=Math.exp(-dt*5);s.bank*=Math.exp(-dt*5);s.thrust*=Math.exp(-dt*5)
  if(!s.h){s.precision=false;touchDown(s)}
  return
 }
 s.lookTilt=0
 const h=s.h,r=R+h,up=mul(s.pos,1/r)
 s.pitch=mix(s.pitch,s.columnTarget?1.53:guidePitch(h),1-Math.exp(-dt*1.82))
 s.bank*=Math.exp(-dt*6.1)
 s.thrust*=Math.exp(-dt*3)
 const forward=unit(add(s.nose,up,-dot(s.nose,up))),right=cross(forward,up)
 s.nose=forward
 // Carry orbital energy into the thin upper atmosphere. Taper the
 // guided braking schedule back into the original approach by 28 km.
 const target=approach(h)+(!s.body&&s.auto?(Math.min(7600,orbitalSpeed(s))-approach(h))*smooth(28000,105000,h):0)
 const vr=dot(up,s.vel),vt=dot(forward,s.vel),vs=dot(right,s.vel)
 const gravity=-localGravity(s.body,h)
 const response=mix(3.6,1.3,smooth(500,3500,h))
 const speedRate=s.auto?mix(response,.5,smooth(6000,42000,h)):response
 // To hold altitude the radial force must supply the centripetal acceleration.
 // Unpowered circular motion needs no lift at the local circular velocity.
 // Flare in the local tangent frame. Cancel drift before loading the pads.
 const settle=smooth(38,5,h)
 const sink=Math.min(1.8+.2*h,.55+.4*h)
 const vertical=mix(-target*Math.sin(s.pitch),-sink,settle)*(input.boost?1+.09*smooth(85000,38000,h):1)
 const lift=-gravity-(vt*vt+vs*vs)/r+(vertical-vr)*response
 // Optional ground lock. Brake into the original Earth radial rather
 // than continuously acquiring the next point under a moving ship.
 let along=target*Math.cos(s.pitch)*(1-settle),across=0
 if(s.columnTarget){
  const goal=s.columnTarget,k=Math.min(.9,speedRate*.48)*r
  const limit=Math.max(120,target)
  along=Math.max(-limit,Math.min(limit,k*dot(goal,forward)))
  across=Math.max(-limit,Math.min(limit,k*dot(goal,right)))
 }
 const axial=(along-vt)*speedRate+vt*vr/r
 const lateral=(across-vs)*2.8+gust(s)
 const accel=add(add(mul(up,gravity+lift),forward,axial),right,lateral)
 s.pos=add(add(s.pos,s.vel,dt),accel,.5*dt*dt)
 s.vel=add(s.vel,accel,dt)
 s.h=length3(s.pos)-R;s.v=length3(s.vel)
 let normal=unit(s.pos),local=enu(normal)
 s.lat=Math.atan2(normal[2],Math.hypot(normal[0],normal[1]))
 s.lon=Math.atan2(normal[1],normal[0])
 s.yaw=Math.atan2(dot(local[0],s.nose),dot(local[1],s.nose))
 if(s.h<=0&&!s.launch){
  touchDown(s)
 }

}
function view(s){
 mendSky(s)
 // Footing, stair smoothing and jumps set eye height. Looking and
 // zooming stay independent of terrain grade, gait and movement speed.
 const h=s.rover?s.rover.z-s.feet+1.89:s.walk?(s.riding&&!s.swim?s.riding.eye:s.climb?.eye??1.72)+s.jump-(s.crouch||0):s.h+6,high=smooth(8000,500000,h)
 // A fixed lens, with the boom pitched down to frame the planet at cruise.
 // The camera never follows the mathematically projected screen-space limb.
 // A banked chassis tilts the driver's horizon. Keep a gentler roll
 // in the chase camera and rotate the slope when looking sideways.
 const truck=s.rover,independent=truck&&!truck.grapple&&!truck.toppled
 const turn=independent?s.yaw-truck.heading:0
 const grade=independent?truck.pitch*Math.cos(turn)+truck.roll*Math.sin(turn):truck?.toppled?0:truck?.pitch
 const bank=independent?truck.roll*Math.cos(turn)-truck.pitch*Math.sin(turn):0
 // On the deck of a ship the view leans with it (decks.js).
 const deck=globalThis.decks?.lean(s)
 const pitch=s.cameraPitch??(s.trip?.suit?routePitch(s.trip):truck?(s.third?s.tilt-(independent?.86:.54)*Math.atan(grade):s.tilt-.18-Math.atan(grade)):deck?Math.max(-1.44,Math.min(1.54,s.tilt-deck[0])):s.walk?Math.max(-1.44,Math.min(1.54,s.tilt)):s.trip?routePitch(s.trip):(s.look||0)+Math.min(1.565,mix(.095,.54,high)+s.pitch*mix(s.launch?.29:.53,.57,high)*smooth(12,450,h)))
 const roll=s.cameraRoll??(independent?Math.atan2(bank,Math.hypot(1,grade))*(s.third?.23:1):deck?deck[1]:-.105*high*(1-smooth(START,5500000,h))-.26*s.bank*smooth(25000,100000,h))
 const yaw=s.yaw+(s.third||s.riding?.gaze?s.riding?.orbit||0:0),cy=Math.cos(yaw),sy=Math.sin(yaw),ca=Math.cos(pitch),sa=Math.sin(pitch)
 const right=[cy,-sy,0],up=[sy*sa,cy*sa,ca],front=[sy*ca,cy*ca,-sa]
 const basis=[add(mul(right,Math.cos(roll)),up,Math.sin(roll)),add(mul(up,Math.cos(roll)),right,-Math.sin(roll)),front]
 const axes=enu(unit(s.pos)),inertial=basis.map(a=>fromBasis(axes,a))
 const solar=daylight(s)
 const since=(weatherTime(s)+3.03)%flashPeriod(s)
 const flash=s.charge*(Math.exp(-since*8)+.54*Math.exp(-Math.abs(since-.24)*23))
 const climate=s.body===0||kind(s.body)===11
 return {body:s.body,walk:s.walk,mounted:!!(s.riding||s.rover||s.wings),crouch:s.crouch||0,swim:s.swim,dive:s.dive,feet:s.feet,ship:s.walk&&(s.ship?.body??s.body)===s.body?s.ship:null,world:styleOf(s.body),weather:skyRules.calm&&s.eventStorm?.kind!==9?[-1,0,0,0]:climate?[s.cover,s.rain,s.charge,flash]:[-1,0,0,0],h,pitch,roll,speed:s.v,fov:(s.walk?1.235:1.17)*(s.walk&&s.third&&!s.scoped?1:s.lens||1),yaw,lat:s.lat,lon:s.lon,time:s.time,basis,solar,sky:inertial.map(d=>toBasis(originFrame,solar.toSky(d))),
  sun:toBasis(axes,solar.sun),light:toBasis(inertial,solar.sun),bank:s.bank*smooth(1,26,s.h),thrust:s.thrust*smooth(0,12,s.h),pilot:s.pitch,nozzle:s.nozzle??(s.h<12?Math.PI/2:0),burn:s.burn??0}
}
function horizonY(A,B,K,x){
 let den=A*A-K,c=K*(1+x*x)-B*B,disc=K*(B*B+den*(1+x*x))
 if(disc<0)return 5
 let r=Math.sqrt(disc)
 return B>0?c/(A*B+r):(den>0?(r-A*B)/den:5)
}

// Optical depth along the actual spherical ray. Each altitude band has its
// own air and aerosol density. Integrate chord lengths once per altitude,
// then interpolate by ray angle in the shader or software worker.
const airProfile=(()=>{
 const edges=[0,350,800,1500,2400,3500,5000,6800,9000,12000,16000,21000,28000,37000,49000,64000,84000,108000]
 const bands=edges.slice(1).map((b,i)=>{
  const a=edges[i],density=H=>(Math.exp(-a/H)-Math.exp(-b/H))/(b-a)
  return [a,b,density(8150),density(1450)]
 })
 const table=new Uint8Array(256*2*4)
 let old=-1
 function build(h){
  h=Math.max(0,h)
  if(old===h)return table
  old=h
  const r=R+h,limb=Math.sqrt(h*(2*R+h))/r
  for(let i=0;i<512;i++){
   const sky=i>=256,q=((i&255)/255)**2
   // Impact parameter squared relative to the ground radius squared.
   const dz=2*q*(R/r)**2-limb
   const offset=sky?r*r*(limb-dz)*(limb+dz):-q*q*R*R
   const center=sky?-r*dz:Math.sqrt(h*(2*R+h)-offset)
   let air=0,dust=0,along=0
   for(const [a,b,rho,fine] of bands){
    const hi=b*(2*R+b)-offset
    if(hi<=0)continue
    const outer=Math.sqrt(hi),inner=Math.sqrt(Math.max(0,a*(2*R+a)-offset))
    const start=Math.max(0,center-outer),end=Math.max(0,center-inner)
    const out=sky?Math.max(0,center+outer)-Math.max(0,center+inner):0
    const dx=end-start+out
    air+=dx*rho;dust+=dx*fine
    along+=rho*((end-start)*(start+end)+out*(2*(center+outer)-out))*.5
   }
   const j=i*4
   // RGB transmission and the density-weighted distance to the scattering volume.
   table[j]=Math.round(255*Math.exp(-.049*air-.042*dust))
   table[j+1]=Math.round(255*Math.exp(-.109*air-.049*dust))
   table[j+2]=Math.round(255*Math.exp(-.253*air-.056*dust))
   table[j+3]=Math.round(255*sat(along/Math.max(air,1e-12)/r))
  }
  return table
 }
 return {build,bands:bands.length}
})()
