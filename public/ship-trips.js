'use strict'
// The ship flies itself to a place on Earth, slowly and high enough to watch
// the world go by, while the crew walks about. s.scenic holds the trip. It is
// never saved: a world opened again finds the ship holding where it was.
globalThis.shipTrips=(()=>{
 // Speed follows height, so the ground passes at the same easy pace all the
 // way: `pace` is the angle, in radians a second, that a point below moves.
 const pace=.005,low=900,top=7000000,rise=.5,soft=20,fold=8,dwell=25
 const ease=x=>{x=sat(x);return x*x*x*(10+x*(6*x-15))}
 const point=(lat,lon)=>[Math.cos(lat)*Math.cos(lon),Math.cos(lat)*Math.sin(lon),Math.sin(lat)]
 // The great circle from a to b, as a start, a direction and an angle.
 function arc(a,b){
  let side=add(b,a,-dot(a,b))
  if(length3(side)<1e-9)side=enu(a)[0]
  return {a,d:unit(side),angle:Math.atan2(length3(cross(a,b)),dot(a,b))}
 }
 const blend=(a,b,u)=>Math.exp(mix(Math.log(a+soft),Math.log(b+soft),ease(u)))-soft
 function height(t,at){
  if(at<t.climb)return blend(t.from,t.high,at/t.climb)
  return blend(t.high,t.over,(at-t.climb-t.hold)/t.fall)
 }
 // Ground speed before scaling. Leave and arrive standing still.
 const drive=(t,at)=>Math.max(0,height(t,at))*ease(at/8)*ease((t.time-at)/8)
 function covered(t,a,b,n=400){
  let sum=0
  for(let i=0;i<n;i++)sum+=drive(t,a+(b-a)*(i+.5)/n)
  return sum*(b-a)/n
 }
 function plan(q,{name,lat,lon,over=450,round}){
  const way=arc(unit(q.pos),round?unit(add(unit(q.pos),enu(unit(q.pos))[0],1)):point(lat,lon))
  if(round)way.angle=TAU
  const far=way.angle*R,from=Math.max(0,q.h)
  const high=Math.max(over,Math.min(top,low+rise*far))
  const span=(a,b)=>4+fold*Math.abs(Math.log((a+soft)/(b+soft)))
  const t={name,way,far,from,high,over,round:!!round,at:0,gone:0,climb:span(from,high),fall:span(high,over),hold:0,time:0}
  t.time=t.climb+t.fall
  t.hold=Math.max(dwell,(far/pace-covered(t,0,t.time))/high)
  t.time+=t.hold
  t.scale=far/covered(t,0,t.time,4000)
  return t
 }
 function refusal(q=s){
  if(q.walk)return 'Board the ship first'
  if(q.body)return 'Fly back to Earth first'
  if(q.trip||q.homing||q.launch||q.exitHop||q.landingPlan)return 'Finish the current flight first'
  return ''
 }
 const range=(q,lat,lon)=>arc(unit(q.pos),point(lat,lon)).angle*R
 function go(q,where){
  const no=refusal(q)
  if(no){notify(no);return false}
  const parked=q.landed
  q.landed=q.auto=q.coast=q.free=q.fast=q.precision=q.flare=q.course=q.fallFast=q.launchHold=q.steady=false
  q.duskCruise=null;q.riseTo=0;q.hold=true;q.aimed=true
  if(parked)flightDeck.launchClear(q)
  q.scenic=plan(q,where)
  return true
 }
 // The ship stays about where it is. Very high up it keeps its slow drift.
 function stop(q=s){
  if(!q.scenic)return false
  q.scenic=null;q.hold=true;q.free=q.steady=false;q.thrust=q.regain=0
  q.v=highDrift(q);q.vel=mul(q.nose,q.v)
  return true
 }
 // True while the trip has the ship. Thrust or any other flight command
 // takes it over with the speed it has.
 function step(q,dt,input){
  const t=q.scenic,hands=!input.cabinHold&&!!(input.lift||input.forward||input.side)
  // The button that chose the place may still be down.
  if(!hands)t.armed=true
  if(q.trip||q.walk||q.landed||q.homing||q.auto||q.launch||q.coast||q.free||!q.hold||q.body||hands&&t.armed){
   q.scenic=null;return false
  }
  const before=q.h
  t.at=Math.min(t.time,t.at+dt)
  const speed=drive(t,t.at-dt/2)*t.scale
  t.gone=t.at>=t.time?t.way.angle:Math.min(t.way.angle,t.gone+speed*dt/R)
  const {a,d}=t.way,c=Math.cos(t.gone),n=Math.sin(t.gone)
  const up=add(mul(a,c),d,n),ahead=add(mul(d,c),a,-n),frame=enu(up)
  // The bow comes round in a wide turn as the ship climbs away.
  const course=Math.atan2(dot(frame[0],ahead),dot(frame[1],ahead))
  const off=Math.atan2(Math.sin(course-q.yaw),Math.cos(course-q.yaw)),want=Math.max(-.35,Math.min(.35,off*.7))
  t.turn=mix(t.turn||0,want*ease(t.at/6),1-Math.exp(-dt*1.6))
  const h=height(t,t.at),climb=(h-before)/dt
  setGeo(q,Math.asin(Math.max(-1,Math.min(1,up[2]))),Math.atan2(up[1],up[0]),q.yaw+t.turn*dt,h)
  q.vel=add(mul(ahead,speed*(R+h)/R),up,climb);q.v=length3(q.vel)
  // Keep the edge of the world in the glass at any height.
  const dip=Math.acos(R/(R+h))
  q.pitch=mix(q.pitch,.05+Math.min(1.1,dip*.95),1-Math.exp(-dt*.8))
  q.bank=mix(q.bank,Math.max(-.3,Math.min(.3,t.turn*.7)),1-Math.exp(-dt*1.5))
  q.thrust=mix(q.thrust,.12+.3*sat(Math.max(0,climb)/(20+.12*h)),1-Math.exp(-dt*2))
  q.free=q.flare=q.steady=false;q.hold=true;q.levelFlight=true;q.brake=0
  if(t.at>=t.time){
   stop(q)
   if(q===s)notify(t.round?'Once around the Earth · Holding here':t.name+' · Holding above it')
  }
  return true
 }
 return {go,stop,step,plan,refusal,range,
  get active(){return typeof s!=='undefined'&&s?.scenic||null},
  left(q=s){const t=q.scenic;return t?(t.way.angle-t.gone)*R:0},
  time(q=s){const t=q.scenic;return t?t.time-t.at:0}}
})()
