// Integer addresses map each celestial texel to one star and three planets.
// The same address always recreates the same world on every client.
const solarNames=['Earth','Moon','Mars','Mercury','Venus','Jupiter','Saturn','Uranus','Neptune','Sol']
const tints=['#55bced','#c2cad6','#e9814b','#bca38b','#f2b866','#d28f63','#f2cb91','#64d8d2','#578bf2','#ffb04a','#ba80fc','#5bd3b7','#ea728f','#8db8fe']
function hash01(n){n=Math.imul(n^n>>>16,0x45d9f3b);n=Math.imul(n^n>>>16,0x45d9f3b);return ((n^n>>>16)>>>0)/4294967296}
// 10 is the neighbour (built-world.js): a planet from the World builder, or the
// Earth for somebody standing on one.
const besides=n=>n===10&&!!globalThis.neighbour?.world
function validBody(n){return Number.isInteger(n)&&n>=0&&(n<=9||besides(n)||n>=100&&n<100+4608*2048*4)}
function starOf(n){return n<100?9:n-n%4}
function kind(n){return n<10?n:n===10?11:n%4===0?9:10+Math.floor(hash01(n)*4)}
// Giant planets have a fictional walkable cloud crust. Stars stay orbital.
function solid(n){return kind(n)!==9}
function titleOf(n){
 if(n===0&&globalThis.builtWorld)return builtWorld.name
 if(n===10)return globalThis.neighbour?.world?.name||'Neighbour'
 if(n<10)return solarNames[n]
 const a=starOf(n),v=(a-100)/4
 return ['Aster','Ember','Iris','Orin','Nova','Cael','Lumen','Rhea'][v%8]+' '+v.toString(36).toUpperCase()+(n%4?['',' b',' c',' d'][n%4]:'')
}
function describe(n){return n===10?(globalThis.builtWorld?'Home':'Your own world'):['Homeworld','Luna · Earth’s natural satellite','Red desert','Rocky planet','Sulfur plains','Gas giant','Ringed giant','Ice giant','Ice giant','Stellar orbit','Violet highlands','Garden planet','Coral mesas','Glacial plains'][kind(n)]}
function styleOf(n){
 const k=kind(n)
 return [k,hash01(n)*1000,k===9?hash01(n+421):0,0]
}
function starVector(id){
 if(id===9)return toBasis(originFrame,SUN)
 const cell=(starOf(id)-100)/4
 const u=((cell%4608+.5)/4608-.5)*TAU,v=(.5-((cell/4608|0)+.5)/2048)*2.79253-.39
 return [Math.cos(v)*Math.sin(u),Math.cos(v)*Math.cos(u),Math.sin(v)]
}
function systemMembers(id){return id<100?[9,3,4,0,1,2,5,6,7,8,...besides(10)?[10]:[]]:[0,1,2,3].map(i=>starOf(id)+i)}
function bodyVector(id,solar){
 if(solar?.targets?.[id])return toBasis(originFrame,solar.targets[id])
 if(solar?.origin&&id<=10)return toBasis(originFrame,unit(add(orbitPosition(id,solar.days),solar.origin,-1)))
 if(kind(id)===9)return starVector(id)
 let [x,y,z]=[[.22,1,-.24],[.78,1,-.13],[.38,1,-.04],[-.9,1,-.33],[-.22,1,-.20],[1,.05,.14],[-1,-.9,.3],[.3,-1,.3],[.4,.5,.77]][id]||[[.74,1,-.12],[-.23,1,-.14],[-1,.8,.13]][id%4-1]
 return unit([x,y,z])
}
function setGeo(q,lat,lon,yaw,h){
 q.lat=lat;q.lon=lon;q.yaw=yaw;q.h=h
 const up=[Math.cos(lat)*Math.cos(lon),Math.cos(lat)*Math.sin(lon),Math.sin(lat)]
 q.pos=mul(up,R+h)
 const axes=enu(up)
 q.nose=fromBasis(axes,[Math.sin(yaw),Math.cos(yaw),0])
}
function displace(q,e,n){
 const lat=q.lat+n/R
 const lon=q.lon+e/(R*Math.max(.00001,Math.cos((q.lat+lat)/2)))
 setGeo(q,Math.asin(Math.sin(lat)),Math.atan2(Math.sin(lon),Math.cos(lon)),q.yaw,q.h)
}
// Earth collisions, timber and the walking camera all use the same
// fixed-scale chart. Apply exactly the displacement that was swept.
function chartMove(q,dx,dy){
 if(!dx&&!dy)return
 if(q.body!==(globalThis.groundId||0))return displace(q,dx,dy)
 let lat=q.lat+dy/R,lon=q.lon+dx/(R*Math.cos(HOME_LAT))
 if(Math.abs(lat)>Math.PI/2)lat=Math.asin(Math.sin(lat))
 if(Math.abs(lon)>Math.PI)lon=Math.atan2(Math.sin(lon),Math.cos(lon))
 setGeo(q,lat,lon,q.yaw,q.h)
}
function timberStep(q,grounded=.46){
 // The small airborne tolerance only covers rounding at a contact.
 return (q.wings||q.jump>0||q.jv>0||q.falling) ? .02 : grounded
}
function surfaceDelta(q,lat,lon){
 const dy=lat-q.lat,dx=lon-q.lon
 // Nearby objects and the parked hull are drawn in chart metres.
 // Keep long-range navigation and orbital distances on the sphere.
 if(q.walk&&q.body===(globalThis.groundId||0)){
  const east=dx*R*Math.cos(HOME_LAT),north=dy*R,d=Math.hypot(east,north)
  if(d<1600)return [east,north,d]
 }
 const x=Math.sin(dx)*Math.cos(lat)
 const y=Math.sin(lat)*Math.cos(q.lat)-Math.cos(lat)*Math.sin(q.lat)*Math.cos(dx)
 const dist=2*R*Math.asin(Math.min(1,Math.sqrt(Math.sin(dy/2)**2+Math.cos(lat)*Math.cos(q.lat)*Math.sin(dx/2)**2)))
 const k=dist/Math.max(1e-12,Math.hypot(x,y))
 return [x*k,y*k,dist]
}
// Use the same bearing for the hint and Triangle. The ship can only be
// recalled through an explicit action, never by missing a move target.
function facingShip(q){
 if(!q.walk||!q.ship||(q.ship.body??q.body)!==q.body||q.ship.altitude||q.skydive||!q.landed||q.wings||q.climb||q.trip||q.exitHop)return false
 const [e,n,d]=surfaceDelta(q,q.ship.lat,q.ship.lon)
 if(d>11||d<.01)return false
 const ahead=e*Math.sin(q.yaw)+n*Math.cos(q.yaw)
 if(ahead<.65*d||Math.abs(e*Math.cos(q.yaw)-n*Math.sin(q.yaw))>4.7)return false
 const ship={...q.ship,h:0,walk:false,body:q.body}
 const ground=typeof alpine==='undefined'?0:alpine.height(ship)-alpine.height(q)
 const h=1.72+(q.jump||0)-Math.tan(q.tilt)*ahead-ground
 return h>=-.4&&h<=shipHeight(ship)+2
}
function exitShip(q,animate=false){
 if(!q.landed||q.walk)return
 q.swim=false;q.dive=0;q.feet=undefined;q.walk=true;q.footYaw=q.yaw;q.tilt=.015;q.pan=0
 q.ship={lat:q.lat,lon:q.lon,yaw:q.yaw}
 // Jump from the leading edge of a wing. Prefer a clear level patch
 // clear of the wing, then try the opposite wing.
 const a=q.yaw,s=Math.sin(a),c=Math.cos(a)
 const offset=(r,f)=>[r*c+f*s,f*c-r*s]
 const earth=q.body===(globalThis.groundId||0)&&typeof alpine!=='undefined'
 const ground=typeof alpine!=='undefined'?alpine.height(q):0
 let best
 for(const [r,f] of [[4.8,1.6],[-4.8,1.6],[5.6,.4],[-5.6,.4],[4,3.6],[-4,3.6],[6.4,2],[-6.4,2]]){
  const [e,n]=offset(r,f)
  const z=typeof alpine!=='undefined'?alpine.height(q,e,n):0
  const score=Math.abs(z-ground)+Math.hypot(r,f)*.11+(earth&&alpine.exitBlocked?.(q,e,n,z)?100:0)
  if(!best||best.score>score)best={r,f,e,n,z,score}
 }
 const {r,e,n,z}=best
 q.yaw=q.footYaw=Math.atan2(-e,-n)
 q.tilt=-.12
 chartMove(q,e,n)
 q.skid=0;q.falling=false;q.v=0;q.jump=0;q.jv=0;q.stride=0;q.east=0;q.north=0
 if(animate&&best.score<100)wingTransfer(q,false)
}
// One reversible transfer in ship coordinates. The player steps up the
// engine fairing, clears the cockpit rim, then settles into the seat.
function wingTransfer(q,boarding){
 if(q.pod)return false // a pod has a hatch at the ground, no wing to cross
 const ship={...q.ship,body:q.body,h:0,walk:false}
 const [west,south,d]=surfaceDelta(q,ship.lat,ship.lon)
 let e=-west,n=-south,walk
 const c=Math.cos(ship.yaw),s=Math.sin(ship.yaw),side=e*c-n*s<0?-1:1
 const base=typeof alpine!=='undefined'?alpine.height(ship):0
 let z=(typeof alpine!=='undefined'?alpine.height(q):0)+(q.jump||0)
 if(boarding&&underShip(e*s+n*c,e*c-n*s)){
  // Nobody climbs up through the wing. Walk out in front of it first.
  const u=4.8*side*c+1.6*s,v=-4.8*side*s+1.6*c,d=Math.hypot(u-e,v-n)
  walk={e,n,z,yaw:q.yaw,tilt:q.tilt,length:Math.max(.2,d/3.4),steps:d*2.2}
  e=u;n=v;z=typeof alpine!=='undefined'?alpine.height(ship,u,v):0
 }
 const rise=base+shipHeight(ship)+.24-z
 if(d>17.01||rise<.15||rise>8||q.climb||q.swim)return false
 const u=3.86*side*c-.16*s,v=-3.86*side*s-.16*c
 const g=localGravity(q.body),kick=1.55*Math.sqrt(g/9.81)
 const arc=(kick+Math.sqrt(kick*kick+2*g*rise))/g
 const stride=2.06,settle=.26
 q.exitHop={boarding,lat:ship.lat,lon:ship.lon,e,n,z,rise,u,v,
  side,
  g,kick,arc,stride,settle,duration:stride+arc+settle+(walk?.length||0),age:0,...walk&&{walk}}
 q.wings=q.gliding=q.falling=q.scoped=false
 q.skid=q.east=q.north=q.v=0
 q.exitTime=undefined
 stepExit(q,0)
 return true
}
function stepExit(q,dt){
 const a=q.exitHop
 if(!a)return false
 a.age=Math.min(a.duration,a.age+dt)
 const walk=a.walk&&a.age<a.walk.length?a.walk:null,dir=a.boarding?-1:1
 const t=walk?a.stride+a.arc+a.settle:a.boarding?a.duration-a.age:a.age
 // Measured outwards from the latched seat so the lid is fully
 // open for the whole crossing, in either direction.
 const time=t*2.06/a.stride
 const leg=smooth(1.23,2.06,time)
 const air=Math.min(a.arc,Math.max(0,t-a.stride)),f=air/a.arc
 const plant=Math.max(0,t-a.stride-a.arc)/a.settle
 const yaw=q.ship.yaw,c=Math.cos(yaw),s=Math.sin(yaw)
 const side=a.side??(a.u*c-a.v*s<0?-1:1) // older saved transfers
 const rise=smooth(.51,.97,time),cross=smooth(.79,1.28,time)
 const stepOver=Math.sin(Math.PI*cross)
 const lateral=side*mix(.886*cross,3.86,leg)
 const forward=mix(.78+.17*cross,-.16,leg)
 const e=mix(lateral*c+forward*s,a.e,f),n=mix(-lateral*s+forward*c,a.n,f)
 const turn=(a,b,k)=>a+k*Math.atan2(Math.sin(b-a),Math.cos(b-a))
 const view=Math.atan2(-a.e,-a.n)
 const follow=smooth(1.38,2.32,time)
 q.yaw=turn(yaw-side*2.24,view,follow)
 q.tilt=mix(.533,.35,follow)-.19*f-.265*smooth(0,1,plant)
 q.lat=a.lat;q.lon=a.lon;chartMove(q,e,n)
 q.feet=a.z
 // +0.24 is the top of the wing, +0.89 the cockpit sill. Lift over
 // the engine cover rather than walking through the nacelle.
 const deck=.65*(1-smooth(.41,.64,leg))+.164*Math.sin(Math.PI*leg)
 q.jump=a.rise+deck+stepOver*.115-1.676*(1-rise)+a.kick*air-.5*a.g*air*air
 q.jv=dir*(a.kick-a.g*air)
 q.stride=leg*4*Math.PI*dir
 q.v=4*Math.sin(Math.PI*leg)
 const toWing=yaw+dir*side*Math.PI*.5+side*.31
 const across=Math.atan2(dir*(a.e-a.u),dir*(a.n-a.v))
 a.facing=turn(turn(turn(yaw,toWing,smooth(.72,1.31,time)),across,smooth(.66,1,leg)),view,smooth(.72,1,f))
 a.door=smooth(.045,.496,time)*(1-smooth(1.36,2.03,time))
 a.seat=1-rise
 a.brace=side*stepOver
 a.tuck=Math.sin(Math.PI*f)+.86*stepOver
 a.sweep=dir*Math.sin(2*Math.PI*f)+.52*stepOver
 a.bend=.76*Math.sin(Math.PI*rise)+.38*stepOver+.62*smooth(.70,1,leg)*(1-smooth(0,.14,f))+
  .91*smooth(.94,1,f)*(1-smooth(.16,1,plant))
 if(walk){
  const k=a.age/walk.length,heading=Math.atan2(a.e-walk.e,a.n-walk.n),look=smooth(.35,1,k)
  q.lat=a.lat;q.lon=a.lon;chartMove(q,mix(walk.e,a.e,k),mix(walk.n,a.n,k))
  q.feet=mix(walk.z,a.z,k);q.jump=q.jv=0;q.v=3.4;q.stride=walk.steps*(k-1)
  q.yaw=turn(walk.yaw,view,look);q.tilt=mix(walk.tilt,q.tilt,look)
  a.facing=turn(turn(walk.yaw,heading,smooth(0,.15,k)),view,smooth(.88,1,k))
  a.bend=a.tuck=a.sweep=0
 }
 if(a.age>=a.duration){
  q.exitHop=null;q.stride=q.v=0
  if(a.boarding)board(q)
  else{landOnFoot(q);q.exitTime=q.time}
 }
 return true
}
function board(q){
 if(!q.walk)return
 const a=q.ship
 if(q.skydive){q.third=q.skydive.third;q.skydive=null}
 q.walkOrbit=q.orbitReturn=0
 delete q.riding;delete q.rideExit;delete q.rover
 q.exitHop=null;q.exitTime=undefined;q.feet=undefined
 q.swim=false;q.dive=0;q.wings=q.gliding=false;q.skid=0;q.falling=false;q.walk=false;q.pan=q.tilt=q.v=q.jump=q.jv=0
 setGeo(q,a.lat,a.lon,a.yaw,0);q.pitch=q.orbitYaw=q.orbitPitch=q.riseTo=q.lookTilt=0
 q.vel=[0,0,0]
}
// Fixed-step traction. Project gravity down the terrain tangent. The
// release threshold is lower than breakaway to avoid chatter on rocks. Legs
// that push are stronger than any slope, so only a player who stands still
// slides, and one who walks over the edge of a cliff.
function slopeStep(q,dt,push,drive){
 if(q.body!==(globalThis.groundId||0)||drive||q.jump>0||q.jv>0||typeof alpine==='undefined'){
  q.skid=0;return
 }
 const grade=alpine.gradient?.(q)
 if(!grade){q.skid=0;return}
 const [gx,gy]=grade,g=Math.hypot(gx,gy)
 if(g<(q.skid?.84:1.18)){q.skid=0;return}
 const ux=-gx/g,uy=-gy/g,along=q.east*ux+q.north*uy
 if(push&&(g<2.6||along<=0)){q.skid=0;return}
 const tangent=Math.hypot(1,g)
 const slide=(q.skid||Math.max(0,along))+localGravity(q.body)*(g-.56)/tangent*dt
 q.skid=Math.min(17,slide)
 const side=Math.max(-2.8,Math.min(2.8,q.north*ux-q.east*uy))
 q.east=q.skid*ux-side*uy;q.north=q.skid*uy+side*ux
 // Beyond a cliff lip the ground no longer supports the player. Retain
 // horizontal momentum and integrate height in world space until contact.
 if(g>2.6&&q.skid>1.8){
  q.falling=true;q.jv=-Math.min(4,q.skid*g/tangent)
  const launch=Math.max(1.45,Math.min(5.25,q.skid*.82))
  q.east=ux*launch-uy*side*.64;q.north=uy*launch+ux*side*.64;q.skid=0
 }
}
// The local terrain pass draws complete people and equipment on Earth up
// to the orbital blend. Below 30 m there is no room for a safe release.
function canSkydive(q){
 return !q.walk&&!q.landed&&!q.body&&!q.trip&&!q.homing&&!q.coast&&q.h>=30&&q.h<=4750
}
function dropFloor(q){
 // Never reuse the last boot contact for a new column. Water is a valid
 // landing surface, including a lake above the original terrain.
 q.feet=undefined
 const z=alpine.height(q)
 const water=alpine.water?.(q)
 return water>0?Math.max(z,alpine.line(q)):z
}
function startSkydive(q){
 if(!canSkydive(q))return false
 const [east,north,up]=toBasis(enu(unit(q.pos)),q.vel)
 const altitude=q.h,base=alpine.height(q),z=base+altitude+2
 const d={time:0,opened:false,inflation:0,bank:0,load:0,z,third:!!q.third}
 const ship={lat:q.lat,lon:q.lon,yaw:q.yaw,altitude}
 Object.assign(q,{skydive:d,walk:true,landed:true,third:true,ship,tilt:.7,
  launch:false,free:false,auto:false,fast:false,coast:false,flare:false,fallFast:false,
  scoped:false,wings:false,gliding:false,swim:false,falling:true,step:0,
  east,north,jv:up,v:Math.hypot(east,north),jump:altitude,h:0,stride:0,
  walkOrbit:0,orbitReturn:0,bank:0,pitch:0,thrust:0,burn:0,orbitYaw:0,orbitPitch:0,
  course:false,duskCruise:null,vel:[0,0,0]})
 const a=Math.sin(q.yaw),b=Math.cos(q.yaw)
 // Clear the starboard wing. The vacated craft brakes and lands independently.
 chartMove(q,5.65*b,-5.65*a)
 q.feet=dropFloor(q);q.jump=Math.max(.01,z-q.feet)
 // Estimate momentum carried into the drop using quadratic horizontal drag.
 // Search around that lead for a clear, reasonably flat landing zone.
 const duration=Math.sqrt(2*altitude/localGravity(q.body))
 const resistance=.5*airDensity({body:q.body,h:z})*.54*q.v/88
 const lead=resistance?Math.log1p(resistance*(1-Math.exp(-.72*duration))/.72)/resistance:0
 const distance=Math.min(135,6+duration*3)
 let best=Infinity
 for(let i=0;i<24;i++){
  const t=i*2.39996,r=Math.sqrt(i)*Math.min(12,distance*.23)
  const target={lat:q.lat,lon:q.lon,h:0,yaw:0,body:0,walk:true}
  chartMove(target,east*lead+a*distance+r*Math.sin(t),north*lead+b*distance+r*Math.cos(t))
  const floor=dropFloor(target),wet=alpine.water?.(target)>0
  const slope=Math.max(...[[6,0],[-6,0],[0,6],[0,-6]].map(([x,y])=>Math.abs(alpine.height(target,x,y)-floor)))
  // Use live scenery contacts once at exit, including standing trunks.
  // Never clear a player's trees or buildings for a landing marker.
  const world=alpine.hydro(),[x,y]=alpine.local(target)
  const contacts=new Float32Array(world.memory.buffer,world.contactSites(x,y))
  let obstacles=world.modified(Math.floor(x),Math.floor(y))?120:0
  for(let j=1;j<=contacts[0]*8;j+=8){
   const range=Math.hypot(contacts[j+3]-x,contacts[j+4]-y)
   if(contacts[j]===0)obstacles+=2+Math.max(0,7-range)*2
   else if(range<3)obstacles+=contacts[j+6]
  }
  const cost=r*.09+slope+obstacles+(wet?50:0)+(floor>z-12?500:0)+(surfaceDelta(target,ship.lat,ship.lon)[2]<13?80:0)
  if(cost<best){best=cost;d.lat=target.lat;d.lon=target.lon;d.floor=floor}
  if(best<.5)break
 }
 return true
}
function deployChute(q){
 const d=q.skydive
 if(!d||d.opened)return false
 d.opened=true
 return true
}
function stepSkydive(q,dt,c){
 const d=q.skydive
 d.time+=dt
 q.yaw+=(c.look||0)*dt*2.15
 q.tilt=Math.max(-1.25,Math.min(1.54,q.tilt+(c.vertical||0)*dt*1.7))
 if(!d.opened&&q.jv<=0&&q.jump<Math.max(48,14-1.3*q.jv)){
  deployChute(q);d.automatic=true
 }
 if(d.opened)d.inflation=Math.min(1,d.inflation+dt/1.05)
 const spread=smooth(0,1,d.inflation)
 const rho=airDensity({body:q.body,h:d.z}),gravity=localGravity(q.body,d.z)
 const f=c.forward||0,r=c.side||0,norm=Math.max(1,Math.hypot(f,r))
 const a=Math.sin(q.yaw),b=Math.cos(q.yaw)
 const gust=alpine.flow?.(...alpine.local(q),(q.feet??0)+q.jump,{dry:true})?.air||[0,0,0]
 // A spread body has CdA ~0.54 m². A fully inflated ram-air canopy
 // presents ~44 m². Use the exact quadratic drag decay for a fixed step
 // so a high-speed exit never reverses the velocity on canopy opening.
 const mass=88,area=.54+44*spread*spread
 const speed=Math.hypot(q.east-gust[0],q.north-gust[1],q.jv-gust[2])
 const steering=mix(14,11,spread)*smooth(0,13,speed+10*spread)/norm
 const brake=.5*rho*area/mass,blend=1-Math.exp(-dt*mix(.72,1.85,spread))
 const hx=gust[0]+(a*f+b*r)*steering,hy=gust[1]+(b*f-a*r)*steering
 const drag=1/(1+dt*.5*rho*(.54+2.8*spread)*speed/mass)
 q.east=hx+(q.east-hx)*drag*(1-blend)
 q.north=hy+(q.north-hy)*drag*(1-blend)
 const vz=q.jv-gravity*dt-gust[2]
 q.jv=gust[2]+vz/(1+dt*brake*Math.abs(vz))
 q.v=Math.hypot(q.east,q.north)
 d.load=sat(.5*rho*speed*speed/1850)
 d.bank=mix(d.bank,r/norm,1-Math.exp(-dt*4))
 // Substep fast lateral motion on approach so narrow ridge tops count.
 const steps=q.jump>80?1:Math.max(1,Math.ceil(q.v*dt/.65))
 for(let i=0;i<steps;i++){
  chartMove(q,q.east*dt/steps,q.north*dt/steps)
  d.z+=q.jv*dt/steps
  q.feet=dropFloor(q);q.jump=d.z-q.feet
  if(q.jump>0)continue
  const miss=surfaceDelta(q,d.lat,d.lon)[2],touch=Math.max(0,-q.jv)
  q.dropDistance=miss;q.dropScore=Math.round(100*sat(1-miss/12))
  q.dropSink=touch;q.dropTime=q.time
  q.skydive=null;q.third=d.third;q.east=q.north=q.v=0
  landOnFoot(q)
  if(typeof notify==='function')notify((miss<2?'Bullseye! ':miss<12?'On target! ':'Landed ')+miss.toFixed(1)+' m from center · '+q.dropScore+'/100')
  return
 }
}
function landOnFoot(q){
 if(q.jv<-.45){
  // Capture the approach before the contact solver removes its velocity.
  // A flight release lands with a deeper knee bend.
  q.plantTime=q.time;q.glideTouch=!!(q.gliding&&q.wings)
  q.plantForce=q.wings?Math.min(1,.8-q.jv*.045):Math.min(.84,-q.jv*.09)
 }
 if(q.jv< -3.5){q.impactSpeed=-q.jv;q.impactTime=q.time}
 q.jump=q.jv=0;q.falling=false
}
// Motion follows the resolved waterline at each tick. A swimmer can
// hold a chosen depth and will be lifted out by a rising bottom.
// How fast wind and water carry somebody on foot, swimming or in the saddle.
// A player who walks braces against wind and water, five times as firmly.
function carrying(q,push){
 if(typeof alpine==='undefined'||!alpine.flow)return
 const back=q.riding?.animal&&typeof things!=='undefined'?things.mass('animal',q.riding.animal):0,afloat=q.falling||q.jump>.3
 return alpine.flow(...alpine.local(q),(q.feet??alpine.line?.(q)??0)+(q.jump||0),{mass:75+back,grip:afloat?.05:push?3:.6})?.go
}
function swimStep(q,dt,c){
 const here=alpine.swimSpace?.(q,true)
 const depth=alpine.water(q,here)
 if(depth<.025||q.jump>.01||q.falling||q.jv>0){
  if(q.swim){q.swim=false;q.dive=0;if(!alpine.inGallery?.(q))q.feet=undefined}
  return false
 }
 const f=c.forward||0,r=c.side||0,l=c.lift||0,fast=c.boost
 const speed=(q.riding?.water?(fast?11:6):fast?6.4:3.35)/Math.max(1,Math.hypot(f,r))
 const k=1-Math.exp(-dt*8)
 q.east=mix(Math.max(-8,Math.min(8,q.east)),(f*Math.sin(q.yaw)+r*Math.cos(q.yaw))*speed,k)
 q.north=mix(Math.max(-8,Math.min(8,q.north)),(f*Math.cos(q.yaw)-r*Math.sin(q.yaw))*speed,k)
 q.v=Math.hypot(q.east,q.north);q.stride+=q.v*dt
 const stream=q.swim&&carrying(q)
 if(stream){q.east+=k*stream[0];q.north+=k*stream[1];q.v=Math.hypot(q.east,q.north)}
 q.skid=q.dashTime=q.jump=q.jv=0
 const dx=q.east*dt,dy=q.north*dt
 if(q.v>.001){
  if(alpine.swimClear(q,dx,dy))chartMove(q,dx,dy)
  else if(dx&&dy){
   if(alpine.swimClear(q,dx,0))chartMove(q,dx,0)
   else if(alpine.swimClear(q,0,dy))chartMove(q,0,dy)
  }
 }
 const site=q.v>.001?alpine.swimSpace?.(q):here
 const bed=alpine.water(q,site),top=alpine.line(q,site)
 const limit=bed-(q.riding?Math.max(1.72,1.12+2*q.riding.back):1.72)
 if(!q.swim)q.dive=Math.min(-.46,limit)
 q.swim=true
 const surface=site?Math.max(-.46,top+.24-site.roof):-.46
 q.dive=Math.min(limit,Math.max(surface,q.dive-l*dt*(fast?5:2.75)))
 q.feet=top-1.72-q.dive
 return true
}
// Player tuning only. Keep the relative gravity of each world and
// leave flight, free objects, and the boarding animation independent.
const jumpSpeed=4.4
// One ordered list for the settings button, quick wheel and flight physics.
const flightSprints=Object.freeze([2,3,4,8,16])
function footGravity(q){
 // Heavier descent without changing takeoff speed, jump height or mounts.
 return (!q.riding&&q.jv<0?2.36:1.18)*localGravity(q.body,q.jump)*(globalThis.games?.laws?.gravity??1)
}
// Anything that leaves the hand falls the way the walker beside it does.
// At plain gravity it seems to float next to a player who falls at 2.36.
function thrownGravity(vz,body=globalThis.groundId||0){
 return (vz<0?2.36:1.18)*localGravity(body)
}
// Seconds for a thing let go at rest to reach the ground below.
function dropTime(height){return Math.sqrt(2*Math.max(0,height)/thrownGravity(-1))}
// How fast a body moves on this world, against Earth. A swinging leg and a
// falling hip keep time with the square root of gravity: .41 on the Moon,
// .62 on Mars. The way a walker looks follows it. Speed and control do not.
function footTempo(q){
 return q.riding||!q.body&&!globalThis.builtWorld||!solid(q.body)?1:Math.max(.36,Math.min(1.2,Math.sqrt(localGravity(q.body)/(globalThis.builtWorld?9.8203:localGravity(0)))))
}
// A slow walk takes shorter steps: 0.7 m at a creep, 1.4 m at walking pace.
// Boots, sound and prints all follow this one count.
function footCadence(q){
 const beat=Math.min(14,q.v*2.23*(q.riding?1:2-smooth(.5,3.1,q.v))),side=sidestep(q)
 // Sideways the feet can't pass each other, so the steps are short and quick:
 // about 0.55 m for both of them at a creep, 1.25 m at 3.2 m/s.
 return (side?mix(beat,Math.min(17,2*Math.PI*q.v/mix(.55,1.25,Math.min(1,q.v/3.2))),side):beat)*footTempo(q)
}
// Where somebody goes, measured from the way the body faces. Right is positive.
function wayOff(q){
 const a=Math.atan2(q.east,q.north)-q.yaw+(q.third&&q.walkOrbit||0)
 return Math.atan2(Math.sin(a),Math.cos(a))
}
// How much of a sidestep this is: 0 while the legs walk forward or back, 1
// while they step to the side.
function sidestep(q){
 // On a Titan the way isn't kept in east and north.
 if(q.riding||q.climb||!(q.v>.01)||!Number.isFinite(q.east+q.north))return 0
 const [across,far]=swayOf(q)
 return smooth(.3,.85,far>.02?across/far:Math.abs(Math.sin(wayOff(q)-(q.hips||0))))
}
// How far the feet swing to the side of the hips, and in all, from 0 to 1.
function swayOf(q){
 const [e,n]=q.going||[q.east/q.v*smooth(.1,.9,q.v),q.north/q.v*smooth(.1,.9,q.v)]
 const face=q.yaw-(q.third&&q.walkOrbit||0)+(q.hips||0)
 return [Math.abs(e*Math.cos(face)-n*Math.sin(face)),Math.hypot(e,n)]
}
// People sidestep up to about 3 m/s with their toes ahead. On a diagonal, and
// at any faster pace, the hips turn to where they go while the eyes stay ahead,
// and going back they turn the other way. `q.hips` is that turn, to the right.
// `q.going` is the way the feet swing. On a change of direction they first come
// in under the body, so no boot is flung from one side to the other.
function hipStep(q,dt){
 let goal=0
 if(q.riding||q.swim||q.wings)q.hips=0
 else if(q.v>.15){
  const a=wayOff(q),size=Math.abs(a)
  q.backing=size>(q.backing?1.65:1.85)
  const way=q.backing?a-Math.sign(a)*Math.PI:a
  goal=mix(way*(1-smooth(.8,1.45,Math.abs(way))),Math.max(-1.25,Math.min(1.25,way)),smooth(3.6,6.5,q.v))*smooth(.15,1,q.v)
 }
 q.hips=mix(q.hips||0,goal,1-Math.exp(-dt*11))
 const go=q.v>.01?smooth(.1,.9,q.v)/q.v:0,k=1-Math.exp(-dt*18),old=q.going||[q.east*go,q.north*go]
 q.going=[mix(old[0],q.east*go,k),mix(old[1],q.north*go,k)]
 if(Math.abs(q.hips-goal)<.001)q.hips=goal
}
// Each stride floats where gravity is low. Highest midway between two boots.
function footLope(q,speed=q.v,phase=q.stride||0){
 const slow=1-footTempo(q)
 return slow>0?.21*slow*smooth(.4,3,speed)*Math.sin(phase)**2:0
}
// Where a boot is in its step: `fore` from -1 behind to 1 ahead, `lift` 0 to
// 1. A boot carries the body midway, at half a turn, and moves back exactly as
// fast as the ground does while it is down, so it never slides. `length` is
// how far it reaches from the hip and `pace` the metres covered in a radian.
const stance=(length,pace)=>Math.max(.5,Math.min(1.5,length/Math.max(.001,pace)))
function bootStep(phase,length,pace){
 const turn=2*Math.PI,a=phase-Math.PI-turn*Math.floor((phase-Math.PI)/turn+.5)
 // At a crawl one boot takes over as the other lifts, and steps are short.
 const down=stance(length,pace),size=Math.min(1,down*pace/length)
 if(Math.abs(a)<=down)return {fore:-a/down*size,lift:0,down:true}
 const u=((a<0?a+turn:a)-down)/(turn-2*down)
 // It trails on for a moment as it leaves the ground.
 return {fore:(2*u*u*(3-2*u)-1-1.4*u*(1-u)*(1-2*u))*size,lift:Math.sin(Math.PI*u),down:false,turn:u}
}
// Metres from the body now to where a boot in the air comes down, at this pace.
function landsAhead(turn,length,pace){
 const down=stance(length,pace)
 return (1-turn)*(2*Math.PI-2*down)*pace+Math.min(length,down*pace)
}
// How far a boot reaches from the hip.
function bootReach(q,speed=q.v,third=q.third){return mix(.34+.13*(third?smooth(6,11,speed):0),.16,sidestep(q))*(1+.5*Math.max(0,1-footTempo(q)))}
// How far each boot is from the middle. Sideways the leading boot steps out and
// the other one closes up to it, never past it: they stay 0.2 m apart at least.
function bootWidth(q,speed=q.v,third=q.third){
 const wide=third?.125:.169,side=sidestep(q)
 if(!side)return wide
 const [across,far]=swayOf(q)
 const span=bootReach(q,speed,third),pace=speed/Math.max(.1,footCadence({...q,v:speed}))
 let most=0
 for(let i=0;i<12;i++)most=Math.max(most,Math.abs(bootStep(i*Math.PI/12,span,pace).fore-bootStep(i*Math.PI/12+Math.PI,span,pace).fore))
 return mix(wide,.1+.5*most*span*across,side*smooth(0,.3,far))
}
// Counts the boots put down so far. Each one lands a little before the body
// passes over it, and that is the moment a step is heard.
function bootsDown(q){
 const lead=q.riding||q.v<.01?0:stance(bootReach(q),q.v/Math.max(.1,footCadence(q)))
 return Math.floor(((q.stride||0)+lead)/Math.PI)
}
// Yaw remains the sightline for tools. The body holds its heading during
// a stationary orbit, including when the camera passes the front of the suit.
function canOrbitWalker(q){
 return q.walk&&q.third&&!q.scoped&&!q.riding&&!q.rideExit&&!q.rover&&!q.trip&&!q.exitHop&&
  !q.climb&&!q.wings&&!q.swim&&!q.gliding&&!q.falling&&!q.jump&&!q.jv&&
  !(typeof fieldcraft!=='undefined'&&(fieldcraft.placing||fieldcraft.seated))
}
function turnWalker(q,angle,idle=canOrbitWalker(q)&&!q.orbitReturn&&q.v<.12){
 if(globalThis.games)angle=games.swing(q,angle)
 q.yaw+=angle
 if(idle&&angle){
  const a=(q.walkOrbit||0)+angle
  q.walkOrbit=Math.atan2(Math.sin(a),Math.cos(a))
 }
}
function walkHeading(q,dt,c){
 const free=canOrbitWalker(q),moving=c.forward||c.side||q.v>=.12
 if(!free){q.walkOrbit=q.orbitReturn=0}
 else if(q.walkOrbit&&(moving||q.orbitReturn)){
  // Travel follows the sightline immediately. Ease the body and foot
  // probes through the short arc to that heading, even on a brief tap.
  const left=q.orbitReturn||1,t=Math.max(0,left-dt/.32)
  const offset=t?t*t*(3-2*t)/(left*left*(3-2*left))*q.walkOrbit:0
  q.walkOrbit=offset;q.orbitReturn=t
 }
}
function lookAround(q,dt,c){
 const turned=turnFrame(q),yaw=q.yaw,tilt=q.tilt
 turnWalker(q,(c.look||0)*dt*(q.scoped?.32*(globalThis.marksman?.turn()??1):2.15),canOrbitWalker(q)&&!(c.forward||c.side||q.v>=.12)&&!q.orbitReturn)
 q.tilt=Math.max(-1.34,Math.min(1.54,q.tilt+(c.vertical||0)*(q.scoped?.25*(globalThis.marksman?.turn()??1):1.7)*dt))
 turned.yaw+=q.yaw-yaw;turned.pitch+=q.tilt-tilt
}
// A jump or a fall can turn into the same slam as personal flight.
function canPlunge(q){
 return !!q.walk&&!q.wings&&solid(q.body)&&!!(q.falling||q.jump>0||q.jv>0)&&!q.riding&&!q.rideExit&&
  !q.swim&&!q.rover&&!q.climb&&!q.trip&&!q.exitHop&&!q.skydive&&!q.scramble
}
// Crouching lowers the eye, the body and its collision height together.
// ducking is the player's choice. crouch is the drop in metres right now.
const crouchDrop=.62
function canCrouch(q){
 return !!q.walk&&solid(q.body)&&onFoot(q.climb&&!q.climb.mount?{...q,climb:null}:q)&&!q.jump&&!(q.jv>0)&&!q.rideExit&&
  !(typeof fieldcraft!=='undefined'&&fieldcraft.seated)
}
// Somebody small in a game has the eye at `physics.eye`, for as long as it runs.
const smallness=q=>typeof s!=='undefined'&&q===s&&globalThis.games?.laws?.eye?Math.max(0,1.72-globalThis.games.laws.eye):0
function crouchStep(q,dt,c){
 const small=smallness(q)
 if(!q.ducking&&!q.crouch&&!small)return
 // Running, flying, swimming, riding and sitting all stand up first.
 if(q.ducking&&(c.boost&&(c.forward||c.side)||q.wings||q.swim||q.riding||q.rover||q.climb?.mount||
    typeof fieldcraft!=='undefined'&&fieldcraft.seated))q.ducking=false
 const old=q.crouch||0,goal=Math.max(small,q.ducking?crouchDrop:0)
 let next=mix(old,goal,1-Math.exp(-dt*13))
 if(Math.abs(next-goal)<.004)next=goal
 // Stay low under a roof or a beam and rise once there is room.
 if(next<old&&(q.body||0)===(globalThis.groundId||0)&&typeof forge!=='undefined'&&forge.headroom?.(q,next)===false)next=old
 q.crouch=next
}
// Forgiving jumps. A press shortly before landing waits for the ground, and
// one just after walking off an edge still counts. Human timing, so the
// windows are the same in every gravity.
const jumpEarly=.15,jumpLate=.12,footings=new WeakMap()
function footing(q){
 let a=footings.get(q)
 if(!a){a={ground:-10,wish:-10,power:0};footings.set(q,a)}
 return a
}
const airborne=q=>q.jump>0||q.falling||q.jv>0
function askJump(q,power){
 const a=footing(q)
 // jv is only positive here after a jump or a push, never after a step off.
 const late=q.time-a.ground<=jumpLate&&q.time>=a.ground
 if(airborne(q)&&!late){a.wish=q.time;a.power=power;return false}
 q.jv=power;q.falling=false;q.skid=0
 a.wish=a.ground=-10
 return true
}
function footingStep(q){
 const a=footing(q)
 if(q.wings||q.swim||q.climb||q.scramble){a.wish=a.ground=-10;return}
 if(airborne(q)){if(q.jv>0)a.ground=-10;return}
 a.ground=q.time
 if(q.time-a.wish<=jumpEarly&&q.time>=a.wish)askJump(q,a.power)
}
// How a mount's kind compares with a horse at a good run, and God mode's own
// factor on top. Small kinds still carry their rider along at a fair pace.
function mountPace(q){
 const {pace=1,animal}=q.riding,t=animal?.type,run=globalThis.lifeProfiles?.[t]?.gait?.run
 return pace*(run?Math.max(.6,Math.min(1.6,run/11)):1)*(globalThis.wildRules?.hurry?.(t)??1)
}
// Rise over run up to which a hill is climbed at full speed, 56 degrees.
const freeGrade=1.5
// How far that leaves somebody who rose or fell this much in one step.
const hillStride=(length,rise)=>Math.min(length,Math.sqrt(Math.max(0,length*length*(1+freeGrade*freeGrade)-rise*rise)))
function run(q,dt,c){
 footingStep(q)
 if(shipTow&&shipTow.ship===q.ship&&shipTow.body===(q.body||0))towShip(q,dt)
 else if(q.ship?.altitude>0){
  const h=q.ship.altitude
  q.ship.altitude=Math.max(0,h-dt*Math.min(28,1.5+Math.sqrt(h*6)))
 }
 crouchStep(q,dt,c)
 // Flight, water, a mount or a seat always takes over from a climb.
 if((q.scramble||q.lower)&&(q.wings||q.swim||q.riding||q.rover||q.climb||q.skydive||q.exitHop||q.trip))globalThis.parkour?.stop(q)
 if(q.skydive)return stepSkydive(q,dt,c)
 if(q.exitHop&&stepExit(q,dt))return
 if(q.rideExit&&(q.time-q.rideExit.start>=.68||c.forward||c.side||q.jv||q.wings||q.swim)){
  q.third=q.rideExit.rig.priorThird;delete q.rideExit
 }
 if(q.riding){
  const rig=q.riding
  if(!q.third||c.forward||c.side||c.lift||q.v>.35||q.jv>0)rig.front=false
  // A passenger may look around while the animal follows its own way.
  if(rig.gaze&&!globalThis.journeys?.active(q)){rig.gaze*=Math.exp(-dt*6);if(Math.abs(rig.gaze)<.01)rig.gaze=0}
  const target=rig.front?Math.PI:rig.gaze||0
  rig.orbit=q.third||rig.gaze?mix(rig.orbit||0,target,1-Math.exp(-dt*9)):0
  if(Math.abs(rig.orbit-target)<.001)rig.orbit=target
 }
 walkHeading(q,dt,c);lookAround(q,turnTime(q,dt),c)
 const heading=q.yaw
 if(!q.body&&globalThis.civic?.step?.(q,dt))return
 if((q.body||0)===(globalThis.groundId||0)&&typeof fieldcraft!=='undefined'&&fieldcraft.seatStep?.(q,dt,c))return
 if(!q.wings)q.plunge=false
 if(c.fastDive&&canPlunge(q)&&typeof forge!=='undefined'&&forge.soar){
  q.wings=q.plunge=true;q.falling=q.gliding=q.fastDive=false;q.skid=0
 }else if(q.plunge&&!c.fastDive){
  // Letting go resumes the fall. The flight pack was never switched on.
  q.wings=q.plunge=q.fastDive=false;q.falling=true
 }
 if(q.wings&&solid(q.body)&&typeof forge!=='undefined'&&forge.soar){
  // Keep the swimmer's actual height and vertical air interval while
  // surfacing. A flooded tunnel may require steering to an open pocket.
  if(q.swim){
   const diving=c.lift<0
   if(swimStep(q,dt,{...c,lift:diving?c.lift:1,boost:true})){
    if(diving||q.dive>-.459)return
    q.swim=false;q.dive=0
    if(!alpine.inGallery?.(q))q.feet=undefined
   }
   q.jv=13
  }
  // A jump button still held from takeoff must not cancel a slam.
  forge.soar(q,dt,q.plunge?{...c,lift:0}:c)
  return
 }
 if(q.body===(globalThis.groundId||0)&&typeof alpine!=='undefined'&&globalThis.decks?.step(q,dt,c))return
 if(q.body===(globalThis.groundId||0)&&typeof fieldcraft!=='undefined'&&fieldcraft.raftStep?.(q,dt,c))return
 if(q.body===(globalThis.groundId||0)&&typeof alpine!=="undefined"&&alpine.water&&swimStep(q,dt,c))return
 if(globalThis.parkour?.step(q,dt,c))return
 const f=c.forward||0,x=c.side||0
 const low=smallness(q)>.1?0:(q.crouch||0)/crouchDrop,drive=c.boost&&(f||x)&&low<.3
 q.dashTime=drive&&!c.jog?(q.dashTime||0)+dt:0
 // Metres per second. `jog` is the keyboard's ordinary run, never a sprint.
 const runSpeed=q.riding?14*mountPace(q):(c.quick?16:11)*(c.runBoost||1)
 // A sustained run ramps identically with or without a tool in hand.
 const ramp=c.superSprint&&drive?Math.max(0,Math.min(1,(q.dashTime-.45)/4)):0
 const gait=q.riding||typeof trail==="undefined"?1:trail.gait??1
 let limit=(drive?mix(runSpeed,620,ramp*ramp):q.riding?5.7*mountPace(q):3.2)*gait*(1-.5*low)*(q.riding?1:globalThis.games?.laws?.pace??1)
 // The most a game allows on foot, however fast the player likes to sprint.
 if(!q.riding)limit=Math.min(limit,globalThis.games?.laws?.top??Infinity)
 const pace=(f||x)&&!q.riding&&!q.falling?globalThis.parkour?.pace(q,dt,f,x,limit)??limit:limit
 // Held back, a stick pushed halfway still goes as fast as the step allows.
 const speed=(q.falling?3.4:pace<limit?Math.min(limit,pace/Math.max(.05,Math.min(1,Math.hypot(x,f)))):limit)/Math.max(1,Math.hypot(x,f))
 // Starting off feels the same when stairs hold the pace down.
 const a=1-Math.exp(-dt*(q.falling?.52:drive&&q.v<=limit?(q.v<7?28:10)*(q.v<pace?limit/pace:1):32))
 q.east=mix(q.east,(f*Math.sin(heading)+x*Math.cos(heading))*speed,a)
 q.north=mix(q.north,(f*Math.cos(heading)-x*Math.sin(heading))*speed,a)
 const flow=carrying(q,f||x)
 if(flow){
  q.east+=a*flow[0];q.north+=a*flow[1]
  if(flow[2])q.jv=Math.min(21,q.jv+dt*(flow[2]-.88*q.jv))
 }
 // A bluff charge can jostle the walker, never damage a build.
 // Apply before the ordinary terrain, ship and wall collision sweeps.
 if(q.wildBump){
  const {a:heading,until}=q.wildBump
  if(q.time>=until)delete q.wildBump
  else if(!q.falling&&!q.riding){
   const shove=3.8*a*Math.min(1,(until-q.time)*5)
   q.east+=shove*Math.cos(heading);q.north+=shove*Math.sin(heading)
  }
 }
 if(!q.falling)slopeStep(q,dt,f||x,drive)
 q.v=Math.hypot(q.east,q.north)
 if(q.falling||q.jump>0||q.jv>0){
  const g=footGravity(q)
  q.jv-=dt*g
  if(!q.falling){q.jump+=(q.jv+.5*dt*g)*dt;if(q.jump<=0)landOnFoot(q)}
  if(q.jv>0&&q.jump>0&&!q.riding){
   const top=headLimit(q)
   if(q.jump>top){q.jump=Math.max(0,top);q.jv=0}
  }
 }
 if(q.v<.012){q.v=q.east=q.north=0}
 hipStep(q,dt)
 const sculpted=q.body===(globalThis.groundId||0)&&typeof forge!=='undefined'&&forge.active()
 if(sculpted)forge.settle(q)
 else q.feet=undefined
 if(q.v>0||q.falling){
  let dx=q.east*dt,dy=q.north*dt
  const terrain=q.body===(globalThis.groundId||0)&&typeof alpine!=='undefined'
  ;[dx,dy]=terrain?alpine.deflect(q,dx,dy):shipBlock(q,dx,dy)
  // A wall removes the blocked velocity, including the walking bob.
  if(Math.hypot(dx,dy)<q.v*dt-1e-8){
   q.east=dx/dt;q.north=dy/dt;q.v=Math.hypot(q.east,q.north)
  }
  q.stride+=footCadence(q)*dt
  if(terrain){
   if(sculpted&&forge.move(q,dx,dy)){
    if(q.falling){
     q.jump+=q.jv*dt
     if(q.jump<=0)landOnFoot(q)
    }
    return
   }
   const height=alpine.height(q),rise=alpine.height(q,dx,dy)-height
   const length=Math.hypot(dx,dy)
   if(q.falling){
    q.jump+=q.jv*dt-rise
    if(q.jump<=0)landOnFoot(q)
   }else if(!q.riding&&(rise<-.66||q.jump>0&&Math.abs(rise)>.3)){
    // Off the side of a log or a stone. Keep the height and fall from it.
    q.jump=Math.max(0,q.jump-rise)
   }else if(length>0){
    // A hill takes no speed: the player covers as much ground on it as on the
    // level. Only what is nearly a cliff wall lets them rise no faster. The
    // edge of a rock is a step, not a slope, and doesn't count.
    const m=alpine.hydro?.(),[x,y]=m?alpine.local(q):[0,0]
    const steep=m?Math.min(Math.abs(rise),Math.abs(m.elevation(x+dx,y+dy)-m.elevation(x,y))):rise
    const factor=Math.min(1,length*Math.hypot(1,freeGrade)/Math.hypot(length,steep))
    dx*=factor;dy*=factor
   }
  }
  chartMove(q,dx,dy);q.feet=undefined
 }
}
const farRange=3.4e8
// A built world is a page of its own, reached from the Earth and back.
function besideBlocked(id){
 if(globalThis.builtWorld)return id===10?'':'Fly home to the Earth first'
 if(id!==10)return ''
 return typeof room!=='undefined'&&room?'Leave co-op first':globalThis.groundId?'Fly there from the Earth':globalThis.ownWorld?'Go back to your world first':''
}
function depart(q,id){
 if(besideBlocked(id))return false
 const suit=q.walk&&q.wings&&!q.riding&&!q.swim&&!q.rover&&!q.climb&&solid(id)
 if(!validBody(id)||id===q.body||q.trip||q.walk&&!suit)return false
 const inter=starOf(id)!==starOf(q.body)
 q.flare=false
 q.trip={suit:!!suit,from:q.body,to:id,time:0,duration:inter?22:16,lat:q.lat,lon:q.lon,yaw:q.yaw,h:suit?q.jump:q.h,pitch:view(q).pitch,bank:q.bank,v:q.v}
 q.brake=0;q.fallFast=q.launchHold=q.hold=q.free=false
 q.pan=q.tilt=q.pitch=q.riseTo=0;q.auto=q.launch=q.coast=q.fast=q.landed=false
 return true
}
function travel(q,dt){
 const b=q.trip
 b.time=globalThis.voyage?.limit(b,dt)??b.time+dt
 const u=sat(b.time/b.duration),arrival=u>=.5
 let k=smooth(0,1,arrival?2*(1-u):u*2)
 const home=arrival?START:b.h
 q.body=arrival?b.to:b.from
 let h=(home+3500)*Math.exp(Math.log((farRange+3500)/(home+3500))*k)-3500
 // Arrive facing the near side shown in Earth's sky.
 const nearSide=b.from===0&&b.to===1,site=q.body===0&&globalThis.builtWorld?.spot
 const lat=arrival?(site?site[0]*RAD:nearSide?0:q.body===0?32.65*RAD:(hash01(q.body+36)-.5)*1.32):b.lat
 const lon=arrival?(site?site[1]*RAD:nearSide?0:q.body===0?-111.7462*RAD:hash01(q.body)*TAU-Math.PI):b.lon
 const yaw=arrival?0:b.yaw
 q.bank=b.bank*(1-smooth(0,.1,u));q.thrust=smooth(0,.22,u)*smooth(1,.78,u)
 q.v=Math.abs(h-q.h)/dt
 if(b.suit){
  q.v=Math.abs(h-q.jump)/dt
  q.jump=h;q.east=q.north=q.jv=0
  q.fastDive=q.gliding=false;q.slamDrop=0
 }
 setGeo(q,lat,lon,yaw,h)
 if(u>=.9999999){
  if(b.suit){
   q.landed=q.walk=q.wings=true
   q.feet=undefined;q.tilt=.54
   // Retain the departure address for the return trip. Recall can
   // explicitly bring the craft to the new planet.
   if(q.ship)q.ship.body??=b.from
   setGeo(q,lat,lon,yaw,0)
  }
  q.trip=null;q.thrust=q.v=0;q.vel=[0,0,0]
  q.elapsed=0;q.pitch=0;q.lookTilt=.54;q.aimed=false;q.orbitYaw=q.orbitPitch=0
 }
}
function routePitch(b){
 const t=b.time/b.duration
 return t<.5?mix(b.pitch,-.21,smooth(0,.33,t)):mix(1.56,.54,smooth(.7,1,t))
}
function worldRGB(n){
 if(besides(n))return neighbour.tint
 const k=kind(n),hex=k===9&&n!==9?['#ff9531','#61caff','#f55834','#e6c4ff'][Math.floor(hash01(n+421)*4)]:tints[k]
 return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255)
}
// The stellar camera is transported with a unit quaternion. Switching the
// local centre of gravity at long range cannot flip the celestial background.
function qframe(b){
 const [x,y,z]=[b[0],b[1],mul(b[2],-1)]
 const t=x[0]+y[1]+z[2]
 let k
 if(t>0){k=Math.sqrt(t+1)*2;return [(y[2]-z[1])/k,(z[0]-x[2])/k,(x[1]-y[0])/k,k/4]}
 if(x[0]>y[1]&&x[0]>z[2]){k=2*Math.sqrt(1+x[0]-y[1]-z[2]);return [k/4,(y[0]+x[1])/k,(z[0]+x[2])/k,(y[2]-z[1])/k]}
 if(y[1]>z[2]){k=2*Math.sqrt(1+y[1]-x[0]-z[2]);return [(y[0]+x[1])/k,k/4,(z[1]+y[2])/k,(z[0]-x[2])/k]}
 k=2*Math.sqrt(1+z[2]-x[0]-y[1]);return [(z[0]+x[2])/k,(z[1]+y[2])/k,k/4,(x[1]-y[0])/k]
}
function mixSky(a,b,u,transit,phase){
 const q=qframe(a),r=qframe(b)
 const align=(v,reference)=>dot(v,reference)+v[3]*reference[3]<0?v.map(x=>-x):v
 // Follow each endpoint continuously as a planet turns. Recomputing the
 // shortest arc every tick can switch hemispheres midway through a flight.
 const prev=transit[phase]
 const left=prev?align(q,prev.left):q,right=align(r,prev?prev.right:q)
 transit[phase]={left,right}
 const m=left.map((x,i)=>mix(x,right[i],u)),v=m.map(x=>x/Math.hypot(...m))
 return [[1,0,0],[0,1,0],[0,0,-1]].map(x=>add(x,cross(v,add(cross(v,x),x,v[3])),2))
}
function driveView(q,p){
 const b=q.trip
 if(!b)return p
 p.transit=true;const u=b.time/b.duration
 if(!b.dest){
  // A journey reopened after its midpoint no longer sees both worlds.
  if(u>=.5)return p
  const look=bodyVector(b.to,p.solar)
  const pole=b.from===0&&b.to===1?toBasis(originFrame,[0,-.3978,.9175]):Math.abs(look[2])>.98?[0,1,0]:[0,0,1]
  const right=unit(cross(look,pole))
  b.dest=[right,cross(right,look),look]
 }
 p.sky=u<.5?mixSky(p.sky,b.dest,smooth(.025,.38,u),b,'departing'):mixSky(b.dest,p.sky,smooth(.66,.975,u),b,'arriving')
 return p
}

// Every launch, including invitation links, begins in the same Earth clearing.
// Spread arrivals around the trail so that two explorers never share a camera.
const HOME_LAT=globalThis.groundId?0:33.3100*RAD,HOME_LON=globalThis.groundId?0:-111.7462*RAD
const northSummit={name:'North summit',x:0,y:1550,radius:19}
// Fast travel moves the explorer. Recall and boarding remain explicit actions.
function keepShip(destination,actor){
 if(actor.pod)destination.pod=actor.pod
 if(!destination.walk||destination.body!==actor.body)return
 if(actor.walk&&actor.ship)destination.ship={...actor.ship}
 else if(!actor.walk)destination.ship={lat:actor.lat,lon:actor.lon,yaw:actor.yaw,altitude:Math.max(0,actor.h||0)}
}
function home(slot=0){
 const q=initial()
 if(globalThis.builtWorld)setGeo(q,...builtWorld.spot.map(v=>v*RAD),0,0)
 else setGeo(q,HOME_LAT,HOME_LON,0,0)
 q.landed=true;q.walk=true;q.v=0;q.vel=[0,0,0]
 const pad={...q}
 displace(pad,14.8,5.45)
 // An empty land begins in its middle, and the ship stays where it was.
 // A simulation on the Moon begins there.
 if(globalThis.simWorld)q.body=globalThis.groundId||0
 if(globalThis.blankLand)setGeo(q,...blankMiddle.map(v=>v*Math.PI/180),0,0)
 Object.assign(q,{ship:{lat:pad.lat,lon:pad.lon,yaw:-.42},tilt:-.163,jump:0,jv:0,east:0,north:0,stride:0,pan:0})
 if(slot)displace(q,2.1*((slot-1)%3-1),-2.05*Math.ceil(slot/3))
 return q
}

// The simulation and network snapshots track the ship, never the camera.
// Orbiting or zooming only moves the eye. Project the vehicle back through
// the same orthonormal frame used for the world and its sun shadows.
const chaseTweens=new WeakMap()
function chaseDistance(q,foot=false){
 const to=foot?q.walkDistance||3.75:q.zoomDistance||28
 const a=chaseTweens.get(q.actor||q)
 if(!a||a.foot!==foot)return to
 return mix(a.from,to,smooth(0,.19,q.time-a.time))
}
function globeLens(h,aspect){
 return mix(1,1/Math.min(1,Math.max(.2,aspect)),smooth(START,6500000,h))
}
function shipHeight(q){
 return q.h+(q.body===(globalThis.groundId||0)&&q.h<16&&typeof alpine!=='undefined'&&alpine.ride?alpine.ride(q):mix(3.25,1.81,smooth(4,16,q.h)))
}
// The parked ship in somebody's beam (things.js). Its height above its parking
// place is the `altitude` it also has while it comes down by itself, so nothing
// new is saved. Let go, it brakes on its own engines and lands.
let shipTow=null
function shipPlace(q){
 const m=alpine.hydro(),[x,y]=alpine.local({...q.ship,body:q.body||0})
 return {m,x,y,z:m.parkedHeight(x,y,q.ship.yaw)+(q.ship.altitude||0)}
}
function towShip(q,dt){
 const w=shipTow,p=q.ship,at=shipPlace(q),v=w.v,free=(w.free+=dt)>.25
 if(free){for(const i of [0,1])v[i]*=Math.exp(-1.4*dt);v[2]=Math.max(v[2]-9.8*dt,-Math.min(28,1.5+Math.sqrt((p.altitude||0)*6)))}
 else v[2]-=9.8*dt
 p.lat+=v[1]*dt/R;p.lon+=v[0]*dt/(R*Math.cos(p.lat))
 const [x,y]=alpine.local({...p,body:q.body||0})
 p.altitude=Math.max(0,at.z+v[2]*dt-at.m.parkedHeight(x,y,p.yaw))
 if(!p.altitude&&v[2]<=0){v[0]=v[1]=v[2]=0;if(free)shipTow=null}
}
function shipLoose(line,far){
 const q=s,p=q.ship
 if(!p||!q.walk||(p.body??q.body??0)!==(globalThis.groundId||0)||typeof room!=='undefined'&&room||!alpine.hydro?.()?.parkedHeight)return []
 const {x,y,z}=shipPlace(q)
 if(!things.beside(line,far+8,x,y,z,8))return []
 const own=()=>shipTow?.ship===p?shipTow:null
 return [{key:p,name:globalThis.dropPod?.out()?'Drop pod':'Ship',kg:18000,ball:[x,y,z,3],mid:[x,y,z,7],low:3.2,limit:far+8,open:true,foot:z-3,hold:()=>({kind:'ship',alive:()=>s.ship===p&&s.walk,
  at:()=>{const o=shipPlace(s);return [o.x,o.y,o.z]},velocity:()=>[...own()?.v||[0,0,0]],pull:()=>9.8,
  push(d){const w=own()||(shipTow={ship:p,body:s.body||0,v:[0,0,0]});w.free=0;for(let i=0;i<3;i++)w.v[i]+=d[i]}})}]
}
// What a parked ship is made of, for anything that could bump into it. Boxes
// are forward and right of the middle, half length and half width, floor and
// roof from the middle of the hull. On flat ground the belly is 2.5 m up, so a
// person walks below it and meets only the three legs.
const shipBoxes=[[-2.6,0,2.7,3.1,-.7,1],[.7,0,.7,2.9,-.7,1],[2.2,0,.8,2,-.7,1.2],[3.8,0,.8,1,-.65,1.2],[5,0,.5,.6,-.35,.5],
 [-2.2,0,1.5,5,-.25,.3],[-3.1,0,1.1,7.15,-.25,.3],[-2.6,3.5,1,.55,-.25,2],[-2.6,-3.5,1,.55,-.25,2]]
const shipLegs=[[2.65,0],[-2.2,1],[-2.2,-1]]
// The drop pod stands on the same legs.
const craftBoxes=()=>globalThis.dropPod?.out()?dropPod.boxes:shipBoxes
// x, y and z are the middle of the hull. `floor` is the ground at a place.
function shipOutlines(x,y,z,yaw,floor){
 const sin=Math.sin(yaw),cos=Math.cos(yaw),at=(f,r)=>[x+f*sin+r*cos,y+f*cos-r*sin],list=[]
 const still={velocity:[0,0,0],mass:Infinity,name:'Ship'}
 for(const [f,r,length,width,low,high] of craftBoxes()){
  const [u,v]=at(f,r)
  list.push({...still,x:u,y:v,z:z+low,h:high-low,r:Math.hypot(length,width),overhead:true,
   hull:physicalBodies.hull({x:u,y:v,yaw,length,width,z,low,high})})
 }
 for(const [f,side] of shipLegs){
  const top=at(f,1.86*side),link=at(f+.94,1.86*side),foot=at(f,2.9*side),ground=floor(...foot)
  for(const [a,wide,narrow] of [[top,.24,.2],[link,.09,.09]])list.push({...still,x:(a[0]+foot[0])/2,y:(a[1]+foot[1])/2,z:ground,h:z-.32-ground,r:.9,
   bone:[...a,z-.32,...foot,ground+.1,wide,narrow]})
 }
 return list
}
// Is this place, forward and right of the middle, under or in the hull?
function underShip(f,r){
 return craftBoxes().some(b=>Math.abs(f-b[0])<b[2]+.3&&Math.abs(r-b[1])<b[3]+.3)
}
// On worlds without a chart of solid things the ship is the only one. The
// player meets the same outlines there. Metres from the middle of the ship.
function shipBlock(q,dx,dy){
 const [e,n,d]=surfaceDelta(q,q.ship.lat,q.ship.lon)
 if((q.ship.body??q.body)!==q.body||q.ship.altitude>0||d>10)return [dx,dy]
 const mesh=typeof alpine!=='undefined',ship={...q.ship,body:q.body,h:0,walk:false}
 const base=mesh?alpine.height(ship):0,floor=(u,v)=>mesh?alpine.height(ship,u,v)-base:0
 const feet=(mesh?alpine.height(q)-base:0)+(q.jump||0),tall=1.8-(q.crouch||0)
 for(const o of shipOutlines(0,0,shipHeight(ship),q.ship.yaw,floor))for(const up of [.5,.75,1]){
  const z=feet+up*tall,was=physicalBodies.point(o,-e,-n,z,.001),c=physicalBodies.point(o,dx-e,dy-n,z,.001)
  if(!c||c.gap>=.31)continue
  // From inside only the way further in is shut, so nobody is ever stuck.
  const into=-(dx*c.nx+dy*c.ny),back=was&&was.gap<.31?into:Math.min(into,.31-c.gap)
  if(into>0){dx+=c.nx*back;dy+=c.ny*back}
 }
 return [dx,dy]
}
// How high the feet can get before the head meets the ship, or whatever else
// hangs over this place.
function headLimit(q){
 const tall=1.82-(q.crouch||0)
 if(q.body===(globalThis.groundId||0)){
  if(typeof things==='undefined'||typeof alpine==='undefined'||!alpine.hydro?.())return Infinity
  const [x,y]=alpine.local(q),z=alpine.height(q)
  return things.roof(x,y,z+(q.jump||0))-tall-z
 }
 if(!q.ship||(q.ship.body??q.body)!==q.body||q.ship.altitude>0)return Infinity
 const [e,n,d]=surfaceDelta(q,q.ship.lat,q.ship.lon)
 if(d>9)return Infinity
 const mesh=typeof alpine!=='undefined',ship={...q.ship,body:q.body,h:0,walk:false},z=mesh?alpine.height(q):0,center=(mesh?alpine.height(ship):0)+shipHeight(ship)
 const c=Math.cos(q.ship.yaw),s=Math.sin(q.ship.yaw),f=-e*s-n*c,r=-e*c+n*s
 let top=Infinity
 for(const b of craftBoxes())if(Math.abs(f-b[0])<b[2]&&Math.abs(r-b[1])<b[3]&&center+b[4]>z+(q.jump||0)+tall-.3)top=Math.min(top,center+b[4])
 return top-tall-z
}
function mountView(q,inside,aspect){
 const manual=!q.auto&&!q.launch&&!q.coast&&!q.homing
 const heading=q.yaw+(q.orbitYaw||0)
 const angle=manual?q.pitch+(q.lookTilt||0):view(q).pitch-.16
 const high=smooth(10000,100000,q.h),wide=smooth(180000,4900000,q.h)
 const base=manual?(inside?0:.155)*(1-high):.16
 let pitch=Math.max(-mix(1.43,Math.PI/2,high),Math.min(mix(1.44,Math.PI/2,high),angle+base+(q.orbitPitch||0)))
 // Flight guidance owns the hull, not the camera. Keep the pilot’s
 // chosen elevation through braking and touchdown, including free look.
 if((q.auto||q.flare||q.landed)&&Number.isFinite(q.landingEye)){
  pitch=Math.max(-1.565,Math.min(1.565,q.landingEye+(q.orbitPitch||0)))
 }
 const ground=typeof alpine!=='undefined'?alpine.height(q):0
 const lens=(inside?mix(q.cockpitLens||1,q.spaceLens||1,high):1)*globeLens(q.h,aspect)
 const camera={...q,yaw:heading,bank:0,lens}
 const vertical=shipHeight(q)
 const chartEast=mix(1,Math.max(.175,Math.cos(q.lat))/Math.cos(HOME_LAT),smooth(45,480,q.h))
 const boom=Math.max(19/aspect,chaseDistance(q))*(1+.08*Math.max(0,q.thrust))*mix(1,2.65,wide)
 let eye=vertical+1.35,delta
 if(!inside){
  const margin=mix(.125,Math.atan(.325*1.17*lens),wide)
  let ray=pitch+margin
  if(q.h<150&&typeof alpine!=='undefined'&&alpine.boom){
   ray=alpine.boom(q,heading,boom,ray,ground+vertical)
   pitch=ray-margin
  }else if(q.h<150){
   ray=Math.max(ray,Math.asin(Math.max(-1,(1.4-vertical)/boom)))
   pitch=ray-margin
  }
  const back=boom*Math.cos(ray)
  eye=vertical+boom*Math.sin(ray)
  delta=[Math.sin(heading)*back,Math.cos(heading)*back,vertical-eye]
  // Ground objects use the surface chart, not great-circle metres.
  // Invert that exact projection so an orbit always closes on the ship.
  if(q.body===(globalThis.groundId||0)&&q.h<480)
   setGeo(camera,q.lat-delta[1]/R,q.lon-delta[0]/(R*Math.cos(HOME_LAT)*chartEast),heading,q.h)
  else displace(camera,-delta[0],-delta[1])
 }
 camera.cameraPitch=pitch
 const p=view(camera)
 p.skin=q.skin;p.tip=q.tip;p.port=q.port;p.starboard=q.starboard;p.glowL=q.glowL;p.glowR=q.glowR
 p.h=eye;p.anchor=ground;p.clearance=q.h
 if(q.body===(globalThis.groundId||0)&&q.h<480){p.chartEast=chartEast;p.hullOrigin=[(q.lon-HOME_LON)*R*Math.cos(HOME_LAT),(q.lat-HOME_LAT)*R]}
 p.bank=q.bank;p.fov+=.052*Math.max(0,q.thrust)*(1-high)
 // Lights follow the actual nose, even during cockpit freelook.
 {
  const sink=dot(q.vel,unit(q.pos)),track=Math.atan2(-sink,Math.max(1,dot(q.vel,q.nose)))
  const lean=q.attitude?.bank??.41*q.bank*smooth(0,5,q.h),attitude=q.levelFlight&&manual?0:q.pitch*smooth(.5,10,q.h)
  const tilt=q.attitude?.pitch??mix(attitude,track,smooth(80,1300,q.v)*smooth(200,2400,q.h)*(q.auto||q.free?.72:.24))
  const actual=q.attitude?.yaw??q.yaw,c=Math.cos(actual),s=Math.sin(actual)
  const right=[c,-s,0],forward=[s*Math.cos(tilt),c*Math.cos(tilt),-Math.sin(tilt)],up=cross(right,forward)
  const body=[add(mul(right,Math.cos(lean)),up,-Math.sin(lean)),forward,add(mul(up,Math.cos(lean)),right,Math.sin(lean))]
  p.lampPose={center:inside?[0,0,-1.35]:delta,forward,up:body[2]}
  if(!inside)p.mountPose={body:body.map(v=>toBasis(p.basis,v)),center:toBasis(p.basis,delta)}
 }
 return p
}
