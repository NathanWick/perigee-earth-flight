// Research submersible. The chart remains the authority for horizontal
// motion. Depth is positive down from sea level and locates the cabin eye.
globalThis.submarine=(()=>{
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
 const damp=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt))
 const notice=t=>{if(typeof notify==='function')notify(t)}
 const mesh=()=>alpine.hydro()
 const radius=1.28
 function floor(m,x,y,yaw){
  const a=Math.sin(yaw)*1.08,b=Math.cos(yaw)*1.08
  return Math.max(m.oceanFloor(x,y),m.oceanFloor(x+a,y+b),m.oceanFloor(x-a,y-b))
 }
 function blocked(m,x,y,z,yaw){
  if(!m.oceanStructure)return false
  const a=Math.sin(yaw)*1.08,b=Math.cos(yaw)*1.08
  return m.oceanStructure(x+a,y+b,z,radius)||m.oceanStructure(x-a,y-b,z,radius)
 }
 function lights(key){
  const b=s.rover
  if(!b?.sub)return
  b[key]=!b[key]
  notice((key==='god'?'God light':'Headlamps')+(b[key]?' on':' off'))
 }
 function leave(){
  const b=s.rover
  if(!b?.sub)return false
  delete s.rover
  s.third=b.priorThird;s.yaw=b.heading;s.tilt=b.priorTilt
  s.east=s.north=s.v=s.jump=s.jv=0
  s.swim=true;s.dive=-.33;s.feet=-1.72-s.dive
  notice('Submarine recovered · Swimming at the surface')
  return true
 }
 function diveTo(place){
  const m=mesh(),site=typeof place==='string'?globalThis.ocean?.sites?.[place]:place
  if(place&&!site){notice('Dive site unavailable');return false}
  if(!m?.oceanDepth||!s.walk||s.body||s.riding||s.trip||s.rover&&!s.rover.sub||s.climb||s.exitHop||
     globalThis.godMode?.active||typeof fieldcraft!=='undefined'&&(fieldcraft.placing||fieldcraft.seated||fieldcraft.joining)){
   notice('Start a dive on foot or swimming on Earth');return false
  }
  const [x,y]=site?[site.x,site.y]:alpine.local(s),yaw=site?.yaw??s.yaw
  const bed=floor(m,x,y,yaw)
  if(!Number.isFinite(bed)||bed> -3||!m.oceanDepth(x,y)){
   notice('Find ocean at least 3 m deep, or choose a dive site');return false
  }
  let depth=clamp(site?-bed-9:s.swim?s.dive:2,1.45,-bed-radius)
  while(depth>1.45&&blocked(m,x,y,-depth,yaw))depth=Math.max(1.45,depth-3)
  if(blocked(m,x,y,-depth,yaw)){notice('Move clear of the wreck');return false}
  const prior=s.rover
  if(site)setGeo(s,HOME_LAT+y/R,HOME_LON+x/(R*Math.cos(HOME_LAT)),yaw,0)
  s.rover={kind:'submarine',sub:true,heading:yaw,depth,z:-depth-1.89,vz:0,steer:0,spin:0,
   pitch:0,roll:0,contacts:0,grapple:false,lamps:prior?.lamps??true,god:prior?.god??false,
   priorThird:prior?.priorThird??s.third,priorTilt:prior?.priorTilt??s.tilt}
  s.third=true;s.yaw=yaw;s.tilt=.25;s.feet=-depth
  s.walkOrbit=s.east=s.north=s.v=s.jump=s.jv=s.dive=0
  s.swim=s.wings=s.falling=s.gliding=s.scoped=false
  delete s.rideExit
  notice((site?.name||'Submarine')+' · '+(typeof pad!=='undefined'&&pad.using?pad.legend('A rise · B dive · ↑ God light'):'Space rise · X dive · R God light'))
  return true
 }
 function restore(b,q){
  b.sub=true;b.depth=clamp(-q.feet,1.45,12000);b.z=-b.depth-1.89
  b.priorThird=false;b.priorTilt=.18
  s.rover=b;s.yaw=b.heading;s.feet=-b.depth;s.jump=s.jv=s.dive=0
  s.swim=s.wings=s.gliding=s.falling=false
  s.east=q.east;s.north=q.north;s.v=Math.hypot(q.east,q.north,b.vz)
 }
 function step(q,dt,input){
  const b=q.rover,m=mesh()
  const throttle=clamp(input.forward||0,-1,1),steer=clamp(input.side||0,-1,1),lift=clamp(input.lift||0,-1,1)
  const [x,y]=alpine.local(q),fast=input.boost
  b.steer=damp(b.steer,steer,5,dt)
  const yaw=b.heading+b.steer*dt*1.27
  if(!blocked(m,x,y,-b.depth,yaw)&&floor(m,x,y,yaw)+radius<=-b.depth)b.heading=yaw
  const a=Math.sin(b.heading),d=Math.cos(b.heading)
  const speed=throttle*(fast?28:9)
  q.east=damp(q.east,a*speed,throttle?1.8:3,dt)
  q.north=damp(q.north,d*speed,throttle?1.8:3,dt)
  b.vz=damp(b.vz,lift*(fast?54:6),lift?2.2:5,dt)
  // Sweep both ends of the pressure hull and stop the blocked axis.
  // Ballast can still lift the hull clear when the bow is on the bed.
  const n=Math.max(1,Math.ceil(dt*Math.hypot(q.east,q.north,b.vz)/.46)),h=dt/n
  let u=x,v=y,bed=floor(m,u,v,b.heading)
  for(let i=0;i<n;i++){
   const j=u+q.east*h,k=v+q.north*h,next=floor(m,j,k,b.heading)
   if(next+radius<=-b.depth&&!blocked(m,j,k,-b.depth,b.heading)){u=j;v=k;bed=next}
   else q.east=q.north=0
   const z=clamp(-b.depth+b.vz*h,bed+radius,-1.45)
   if(blocked(m,u,v,z,b.heading))b.vz=0
   else{
    if(z<=bed+radius||z>=-1.45)b.vz=0
    b.depth=-z
   }
  }
  chartMove(q,u-x,v-y)
  b.z=-b.depth-1.89;q.feet=-b.depth
  b.clearance=-b.depth-bed-radius
  q.v=Math.hypot(q.east,q.north,b.vz)
  b.spin+=dt*(1+q.v*2)
  b.pitch=damp(b.pitch,clamp(b.vz*.024,-.24,.24),3,dt)
  b.roll=damp(b.roll,-b.steer*.15,3,dt)
  q.yaw+=dt*(input.look||0)*2.25
  if(!input.look)q.yaw+=Math.atan2(Math.sin(b.heading-q.yaw),Math.cos(b.heading-q.yaw))*(1-Math.exp(-dt*3))
  q.tilt=clamp(q.tilt+dt*(input.vertical||0)*1.35,-1.25,1.4)
 }
 function pose(p,b){
  p[0]=5;p.set([b.heading,b.pitch,b.roll,b.steer,b.spin,+b.lamps,+b.god,b.vz],5)
 }
 function readout(){
  const b=s.rover,[x,y]=alpine.local(s)
  const a=globalThis.ocean?.at(x,y,-b.depth)
  const floor=a?.depth??mesh().oceanDepth(x,y)
  return Math.round(b.depth).toLocaleString()+' m deep  ·  '+Math.max(0,floor-b.depth-radius).toFixed(1)+' m clear'+
   (a?'  ·  '+(a.temperature??a.temperatureC).toFixed(1)+' °C':'')+'  ·  '+(b.god?'God light':b.lamps?'Headlamps':'Dark')
 }
 return {toggle:place=>!place&&s.rover?.sub?leave():diveTo(place),leave,diveTo,step,pose,restore,readout,
  lamps:()=>lights('lamps'),flood:()=>lights('god')}
})()
