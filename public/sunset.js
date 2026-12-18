// Sunset is a geometric event, including the dip of the observer's horizon.
// Cruise only commands a velocity. It never edits UTC or the solar vector.
const sunset=(()=>{
 function next(q,utc){
  const h=q.walk?1.72:q.h+3,edge=Math.sqrt(h*(2*R+h))/(R+h),up=unit(q.pos)
  const altitude=time=>dot(up,skyTime.frame(q,time).sun)+edge
  let lo=utc,v=altitude(lo)
  for(let n=1;n<=96;n++){
   let hi=utc+n*900000,w=altitude(hi)
   if(v>0&&w<=0){
    for(let i=0;i<16;i++){const m=(hi+lo)/2;if(altitude(m)>0)lo=m;else hi=m}
    return Math.floor(hi/60000)*60000
   }
   v=w;lo=hi
  }
 }
 function track(q){
  const a=q.duskCruise
  const star=daylight(q).sun,local=toBasis(enu(unit(q.pos)),star)
  const west=(R+q.h)*Math.cos(q.lat)*TAU/86400*skyTime.speed
  if(west>Math.min(3000000,2.35*q.h)||!skyTime.speed||q.h<120){
   q.duskCruise=null;q.hold=true
   notify('Cruise unavailable · Choose 1× in F7 and fly above 120 m')
   return
  }
  // A small correction cancels the equation of time and seasonal drift.
  const error=local[2]-a.alt
  const gain=Math.min(1,Math.abs(local[0])*6)
  a.speed=west+Math.max(-west*.45,Math.min(west*.45,error*(R+q.h)*gain/(Math.min(-.08,local[0])*3)))
  a.yaw=Math.atan2(local[0],local[1])
  a.pitch=-Math.asin(Math.max(-1,Math.min(1,local[2])))+.025
 }
 function start(){
  if(skyRules.dayLock)return notify('Turn off Always day in the menu to chase sunset')
  if(s.walk||s.body||s.landed||s.trip||s.auto||s.launch||s.homing||s.h<120)return notify('Use manual flight above 120 m on Earth')
  if(s.duskCruise){s.duskCruise=null;s.hold=true;notify('Cruise off · Powered hold');return}
  const sun=toBasis(enu(unit(s.pos)),daylight(s).sun)
  const horizon=Math.sqrt(s.h*(2*R+s.h))/(R+s.h)
  if(sun[0]>-.025||Math.abs(sun[2]+horizon)>.18)return notify('Outside sunset · F7, Next sunset, Apply')
  manual();s.free=s.hold=s.launchHold=false;s.brake=0;s.aimed=true
  s.duskCruise={alt:sun[2]};track(s)
  if(s.duskCruise)notify('Following sunset west · Steer to resume manual flight')
 }
 function step(q,dt){
  const a=q.duskCruise,blend=1-Math.exp(-3.4*dt)
  q.yaw+=Math.atan2(Math.sin(a.yaw-q.yaw),Math.cos(a.yaw-q.yaw))*blend
  q.pitch=mix(q.pitch,a.pitch,blend);q.bank*=1-blend;q.thrust=.28
  const west=mix(-dot(enu(unit(q.pos))[0],q.vel),a.speed,1-Math.exp(-5*dt))
  const lon=q.lon-west*dt/((R+q.h)*Math.max(.0001,Math.cos(q.lat)))
  setGeo(q,q.lat,Math.atan2(Math.sin(lon),Math.cos(lon)),q.yaw,q.h)
  q.vel=mul(enu(unit(q.pos))[0],-west);q.v=Math.abs(west);q.levelFlight=true
 }
 return {next,start,track,step}
})()
handlers.F4=sunset.start
