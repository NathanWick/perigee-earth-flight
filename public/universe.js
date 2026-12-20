// Integer addresses map each celestial texel to one star and three planets.
// The same address always recreates the same world on every client.
const solarNames=['Earth','Moon','Mars','Mercury','Venus','Jupiter','Saturn','Uranus','Neptune','Sol']
const tints=['#55bced','#c2cad6','#e9814b','#bca38b','#f2b866','#d28f63','#f2cb91','#64d8d2','#578bf2','#ffb04a','#ba80fc','#5bd3b7','#ea728f','#8db8fe']
function hash01(n){n=Math.imul(n^n>>>16,0x45d9f3b);n=Math.imul(n^n>>>16,0x45d9f3b);return ((n^n>>>16)>>>0)/4294967296}
function validBody(n){return Number.isInteger(n)&&n>=0&&(n<=9||n>=100&&n<100+4608*2048*4)}
function starOf(n){return n<100?9:n-n%4}
function kind(n){return n<10?n:n%4===0?9:10+Math.floor(hash01(n)*4)}
function solid(n){const k=kind(n);return k<5||k>9}
function titleOf(n){
 if(n<10)return solarNames[n]
 const a=starOf(n),v=(a-100)/4
 return ['Aster','Ember','Iris','Orin','Nova','Cael','Lumen','Rhea'][v%8]+' '+v.toString(36).toUpperCase()+(n%4?['',' b',' c',' d'][n%4]:'')
}
function describe(n){return ['Homeworld','Luna · Earth’s natural satellite','Red desert','Rocky planet','Sulfur plains','Gas giant','Ringed giant','Ice giant','Ice giant','Stellar orbit','Violet highlands','Garden planet','Coral mesas','Glacial plains'][kind(n)]}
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
function systemMembers(id){return id<100?[9,3,4,0,1,2,5,6,7,8]:[0,1,2,3].map(i=>starOf(id)+i)}
function bodyVector(id,solar){
 if(solar?.targets?.[id])return toBasis(originFrame,solar.targets[id])
 if(solar?.origin&&id<10)return toBasis(originFrame,unit(add(orbitPosition(id,solar.days),solar.origin,-1)))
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
 if(q.body!==0)return displace(q,dx,dy)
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
 if(q.walk&&q.body===0){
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
 if(!q.walk||!q.ship||!q.landed||q.wings||q.climb||q.trip||q.exitHop)return false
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
 // outside the 4.6 m hull collider, then try the opposite wing.
 const a=q.yaw,s=Math.sin(a),c=Math.cos(a)
 const offset=(r,f)=>[r*c+f*s,f*c-r*s]
 const earth=q.body===0&&typeof alpine!=='undefined'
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
 const ship={...q.ship,body:q.body,h:0,walk:false}
 const [west,south,d]=surfaceDelta(q,ship.lat,ship.lon)
 const e=-west,n=-south
 const floor=typeof alpine!=='undefined'?alpine.height(q):0
 const base=typeof alpine!=='undefined'?alpine.height(ship):0
 const z=floor+(q.jump||0),rise=base+shipHeight(ship)+.24-z
 if(d>17.01||rise<.15||rise>8||q.climb||q.swim)return false
 const c=Math.cos(ship.yaw),s=Math.sin(ship.yaw),side=e*c-n*s<0?-1:1
 const u=3.86*side*c-.16*s,v=-3.86*side*s-.16*c
 const g=localGravity(q.body),kick=1.55*Math.sqrt(g/9.81)
 const arc=(kick+Math.sqrt(kick*kick+2*g*rise))/g
 const stride=2.06,settle=.26
 q.exitHop={boarding,lat:ship.lat,lon:ship.lon,e,n,z,rise,u,v,
  side,
  g,kick,arc,stride,settle,duration:stride+arc+settle,age:0}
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
 const t=a.boarding?a.duration-a.age:a.age,dir=a.boarding?-1:1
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
 delete q.riding
 q.exitHop=null;q.exitTime=undefined;q.feet=undefined
 q.swim=false;q.dive=0;q.wings=q.gliding=false;q.skid=0;q.falling=false;q.walk=false;q.pan=q.tilt=q.v=q.jump=q.jv=0
 setGeo(q,a.lat,a.lon,a.yaw,0);q.pitch=q.orbitYaw=q.orbitPitch=q.riseTo=q.lookTilt=0
 q.vel=[0,0,0]
}
// Fixed-step traction. Project gravity down the terrain tangent. The
// release threshold is lower than breakaway to avoid chatter on rocks.
function slopeStep(q,dt,drive){
 if(q.body!==0||drive||q.jump>0||q.jv>0||typeof alpine==='undefined'){
  q.skid=0;return
 }
 const grade=alpine.gradient?.(q)
 if(!grade){q.skid=0;return}
 const [gx,gy]=grade,g=Math.hypot(gx,gy)
 if(g<(q.skid?.84:1.18)){q.skid=0;return}
 const ux=-gx/g,uy=-gy/g,along=q.east*ux+q.north*uy
 const tangent=Math.hypot(1,g)
 const slide=(q.skid||Math.max(0,along))+localGravity(q.body)*(g-.56)/tangent*dt
 q.skid=Math.min(17,slide)
 // Give the player lateral control to steer toward a ledge. Only an
 // intentional sprint can run straight up a sheer face.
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
function landOnFoot(q){
 if(q.jv<-.45){
  // Capture the approach before the contact solver removes its velocity.
  // An assisted descent brakes at the end, but the pilot still braces.
  q.plantTime=q.time
  q.plantForce=q.wings?Math.min(1,.8-q.jv*.045):Math.min(.84,-q.jv*.09)
 }
 if(q.jv< -3.5){q.impactSpeed=-q.jv;q.impactTime=q.time}
 q.jump=q.jv=0;q.falling=false
}
// Motion follows the resolved waterline at each tick. A swimmer can
// hold a chosen depth and will be lifted out by a rising bottom.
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
function footGravity(q){return 1.18*localGravity(q.body,q.jump)}
function run(q,dt,c){
 if(q.exitHop&&stepExit(q,dt))return
 q.yaw+=(c.look||0)*dt*(q.scoped?.32:2.15)
 q.tilt=Math.max(-1.34,Math.min(1.54,q.tilt+(c.vertical||0)*(q.scoped?.25:1.7)*dt))
 if(!q.body&&typeof fieldcraft!=='undefined'&&fieldcraft.seatStep?.(q,dt,c))return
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
  forge.soar(q,dt,c)
  return
 }
 if(q.body===0&&typeof fieldcraft!=='undefined'&&fieldcraft.raftStep?.(q,dt,c))return
 if(q.body===0&&typeof alpine!=="undefined"&&alpine.water&&swimStep(q,dt,c))return
 const f=c.forward||0,x=c.side||0
 const drive=c.boost&&(f||x)
 q.dashTime=drive?(q.dashTime||0)+dt:0
 // Metres per second. Double tap, then hold for the faster gait.
 const runSpeed=q.riding?14:c.quick?16:11
 // A sustained run ramps identically with or without a tool in hand.
 const ramp=c.superSprint&&drive?Math.max(0,Math.min(1,(q.dashTime-.45)/4)):0
 const limit=drive?mix(runSpeed,620,ramp*ramp):q.riding?5.7:3.2
 const speed=(q.falling?3.4:limit)/Math.max(1,Math.hypot(x,f))
 const a=1-Math.exp(-dt*(q.falling?.52:drive&&q.v<=limit?(q.v<7?28:10):32))
 q.east=mix(q.east,(f*Math.sin(q.yaw)+x*Math.cos(q.yaw))*speed,a)
 q.north=mix(q.north,(f*Math.cos(q.yaw)-x*Math.sin(q.yaw))*speed,a)
 if(!q.body&&typeof alpine!=='undefined'&&alpine.gust&&q.jump<110){
  const air=alpine.gust(...alpine.local(q),q.jump)
  if(air&&!alpine.belowRock(q)){
   q.east+=a*air[0];q.north+=a*air[1]
   q.jv=Math.min(21,q.jv+dt*(air[2]-.88*q.jv))
  }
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
 if(!q.falling)slopeStep(q,dt,drive)
 q.v=Math.hypot(q.east,q.north)
 if(q.falling||q.jump>0||q.jv>0){
  const g=footGravity(q)
  q.jv-=dt*g
  if(!q.falling){q.jump+=(q.jv+.5*dt*g)*dt;if(q.jump<=0)landOnFoot(q)}
 }
 if(q.v<.012){q.v=q.east=q.north=0}
 const sculpted=q.body===0&&typeof forge!=='undefined'&&forge.active()
 if(sculpted)forge.settle(q)
 else q.feet=undefined
 if(q.v>0||q.falling){
  const [e,n,d]=surfaceDelta(q,q.ship.lat,q.ship.lon)
  if(d<6&&d>.001){
   const approach=(e*q.east+n*q.north)/d
   if(approach>0&&d-approach*dt<4.6){
    q.east-=e*approach/d;q.north-=n*approach/d
    q.v=Math.hypot(q.east,q.north)
   }
  }
  let dx=q.east*dt,dy=q.north*dt
  const terrain=q.body===0&&typeof alpine!=='undefined'
  if(terrain){
   ;[dx,dy]=alpine.deflect(q,dx,dy)
   // A wall removes the blocked velocity, including the walking bob.
   if(Math.hypot(dx,dy)<q.v*dt-1e-8){
    q.east=dx/dt;q.north=dy/dt;q.v=Math.hypot(q.east,q.north)
   }
  }
  q.stride+=Math.min(14,q.v*2.23)*dt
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
   }else if(length>0){
    const factor=length/Math.hypot(length,rise)
    dx*=factor;dy*=factor
   }
  }
  chartMove(q,dx,dy);q.feet=undefined
 }
}
const farRange=3.4e8
function depart(q,id){
 if(!validBody(id)||id===q.body||q.trip||q.walk)return false
 const inter=starOf(id)!==starOf(q.body)
 q.flare=false
 q.trip={from:q.body,to:id,time:0,duration:inter?22:16,lat:q.lat,lon:q.lon,yaw:q.yaw,h:q.h,pitch:view(q).pitch,bank:q.bank,v:q.v}
 q.brake=0;q.fallFast=q.launchHold=q.hold=q.free=false
 q.pan=q.tilt=q.pitch=q.riseTo=0;q.auto=q.launch=q.coast=q.fast=q.landed=false
 return true
}
function travel(q,dt){
 const b=q.trip
 b.time+=dt
 const u=sat(b.time/b.duration),arrival=u>=.5
 let k=smooth(0,1,arrival?2*(1-u):u*2)
 const home=arrival?START:b.h
 q.body=arrival?b.to:b.from
 let h=(home+3500)*Math.exp(Math.log((farRange+3500)/(home+3500))*k)-3500
 // Arrive facing the near side shown in Earth's sky.
 const nearSide=b.from===0&&b.to===1
 const lat=arrival?(nearSide?0:q.body===0?32.65*RAD:(hash01(q.body+36)-.5)*1.32):b.lat
 const lon=arrival?(nearSide?0:q.body===0?-111.7462*RAD:hash01(q.body)*TAU-Math.PI):b.lon
 const yaw=arrival?0:b.yaw
 q.bank=b.bank*(1-smooth(0,.1,u));q.thrust=smooth(0,.22,u)*smooth(1,.78,u)
 q.v=Math.abs(h-q.h)/dt
 setGeo(q,lat,lon,yaw,h)
 if(u>=.9999999){
  q.trip=null;q.thrust=q.v=0;q.vel=[0,0,0]
  q.elapsed=0;q.pitch=0;q.lookTilt=.54;q.aimed=false;q.orbitYaw=q.orbitPitch=0
 }
}
function routePitch(b){
 const t=b.time/b.duration
 return t<.5?mix(b.pitch,-.21,smooth(0,.33,t)):mix(1.56,.54,smooth(.7,1,t))
}
function worldRGB(n){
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
const HOME_LAT=33.3100*RAD,HOME_LON=-111.7462*RAD
const northSummit={name:'North summit',x:0,y:1550,radius:19}
function home(slot=0){
 const q=initial()
 setGeo(q,HOME_LAT,HOME_LON,0,0)
 q.landed=true;q.walk=true;q.v=0;q.vel=[0,0,0]
 const pad={...q}
 displace(pad,14.8,5.45)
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
 const a=chaseTweens.get(q)
 if(!a||a.foot!==foot)return to
 return mix(a.from,to,smooth(0,.19,q.time-a.time))
}
function globeLens(h,aspect){
 return mix(1,1/Math.min(1,Math.max(.2,aspect)),smooth(START,6500000,h))
}
function shipHeight(q){
 return q.h+(q.body===0&&q.h<16&&typeof alpine!=='undefined'&&alpine.ride?alpine.ride(q):mix(3.25,1.81,smooth(4,16,q.h)))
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
  if(q.body===0&&q.h<480)
   setGeo(camera,q.lat-delta[1]/R,q.lon-delta[0]/(R*Math.cos(HOME_LAT)*chartEast),heading,q.h)
  else displace(camera,-delta[0],-delta[1])
 }
 camera.cameraPitch=pitch
 const p=view(camera)
 p.skin=q.skin;p.tip=q.tip;p.port=q.port;p.starboard=q.starboard;p.glowL=q.glowL;p.glowR=q.glowR
 p.h=eye;p.anchor=ground;p.clearance=q.h
 if(q.body===0&&q.h<480){p.chartEast=chartEast;p.hullOrigin=[(q.lon-HOME_LON)*R*Math.cos(HOME_LAT),(q.lat-HOME_LAT)*R]}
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
