// Dune runner. Integrated at the same fixed step as walking. Distances in
// metres, velocities in m/s, local heading clockwise from chart north.
const buggy=(()=>{
 const limit=(n,a,b)=>Math.max(a,Math.min(n,b))
 const damp=(a,b,rate,dt)=>a+(b-a)*(1-Math.exp(-dt*rate))
 const steerAngle=a=>Math.atan2(Math.sin(a),Math.cos(a))
 const wheelbase=3.5,track=2.256,radius=.518
 const droop=.68,bump=.205,g=9.81
 let grapple=false
 const preference='perigee.truckGrapple'
 try{grapple=localStorage.getItem(preference)==='1'}catch{}
 const switcher=typeof document!=='undefined'&&document.getElementById?.('truckGrapple')
 function display(){
  if(!switcher)return
  switcher.setAttribute('aria-pressed',String(grapple))
  switcher.textContent='Grapple suspension · '+(grapple?'On':'Off')
  $('truckRide').textContent=grapple?'Classic · Wheels reach down to hug the ground.':'Independent · Tires lift, compress and ride the bank.'
 }
 if(switcher){switcher.onclick=()=>setGrapple(!grapple);display()}
 function setGrapple(on){
  grapple=!!on
  try{localStorage.setItem(preference,grapple?'1':'0')}catch{}
  display()
  if(s.rover&&!s.rover.sub&&!s.rover.roadster&&!s.rover.tractor&&!s.rover.ski&&s.rover.grapple!==grapple){
   const b=s.rover
   b.grapple=grapple
   const road=contact(s,b,alpine.hydro())
   b.lastFloor=road.avg
   if(grapple)suspension(b,road.avg,road.grade,road.bank,0,0,0)
   else initSprings(s,b,alpine.hydro())
  }
 }
 function floor(m,sample,x,y,z){
  const ground=(m.modified(Math.floor(x),Math.floor(y))||globalThis.highways?.routes.length&&m.highwayDeck(x,y)>z+.86)?m.footing(x,y,z+.86):sample(x,y)
  return fieldcraft.timberFloor?.(x,y,ground,z+.68)??ground
 }
 function contact(q,b,m){
  const [x,y]=alpine.local(q),cos=Math.cos(b.heading),sin=Math.sin(b.heading)
  const sample=Math.max(Math.abs(x),Math.abs(y))>=524288&&m.walkHeight?m.walkHeight:m.elevation
  const h=b.h
  for(let i=0;i<4;i++){
   const f=i<2?wheelbase/2:-wheelbase/2,r=i%2?track/2:-track/2
   const u=x+sin*f+cos*r,v=y+cos*f-sin*r
   h[i]=floor(m,sample,u,v,b.z)
  }
  const avg=(h[0]+h[1]+h[2]+h[3])*.25
  const grade=(h[0]+h[1]-h[2]-h[3])/(2*wheelbase)
  const bank=(h[1]+h[3]-h[0]-h[2])/(2*track)
  return {avg,grade,bank}
 }
 // Keep parked rigs in chart coordinates, outside the player's state.
 // Only unmanned rigs that still have momentum need physics ticks.
 const parked=[],temporary=[]
 const fleet=()=>globalThis.fieldSession||typeof room!=='undefined'&&room?temporary:parked
 const kinds=['buggy','roadster','tractor','front','ski','submarine']
 const names=['Cybertruck','Roadster','Tractor','Front tiller','Jet ski','Submarine']
 // A loaded bed follows a particular chassis through boarding, parking
 // and restore. A newly parked truck must not take another truck's cargo.
 function carrier(){
  const candidates=fleet().filter(q=>q.rover.kind==='buggy')
  if(s.rover?.kind==='buggy')candidates.unshift(s)
  return candidates.find(q=>q.rover.cargoAnchor)||candidates.reduce((best,q)=>{
   const d=surfaceDelta(s,q.lat,q.lon)[2]
   return !best||d<best.d?{d,q}:best
  },null)?.q
 }
 globalThis.truckBed={
  point(){
   const q=carrier()
   if(!q)return null
   const b=q.rover,[x,y]=alpine.local(q),yaw=b.heading,k=Math.hypot(1,b.pitch)
   const rear=(1.84+1.06*b.pitch)/k
   return {x:x-rear*Math.sin(yaw),y:y-rear*Math.cos(yaw),z:b.z+(1.06-1.84*b.pitch)/k,yaw,parked:q!==s&&q.v<.8}
  },
  get open(){return !!carrier()?.rover.bedOpen},
  toggle(value){
   const q=carrier()
   if(!q||q===s||q.v>=.8)return false
   const b=q.rover
   b.bedOpen=value??!b.bedOpen
   b.cargoAnchor=b.bedOpen||!!globalThis.cargo?.count?.('truck')
   return b.bedOpen
  }
 }
 const label=q=>names[kinds.indexOf(q.rover.kind)]
 function nearby(){
  if(!s.walk||(s.body||0)!==(globalThis.groundId||0)||s.rover||s.riding||s.wings||s.trip||s.climb||fieldcraft.placing||fieldcraft.seated||fieldcraft.joining)return
  let best,range=4.3
  for(const q of fleet()){
   if(q.v>3.5||Math.abs((s.feet??q.feet)-q.rover.z)>3.1)continue
   const [dx,dy,d]=surfaceDelta(s,q.lat,q.lon)
   if(d<range&&(d<2.55||dx*Math.sin(s.yaw)+dy*Math.cos(s.yaw)>d*.45)){best=q;range=d}
  }
  return best
 }
 function board(q=nearby()){
  const cars=fleet(),i=cars.indexOf(q)
  if(i<0)return false
  cars.splice(i,1)
  const b=q.rover
  b.bedOpen=false
  if(b.cargoAnchor&&!globalThis.cargo?.count?.('truck'))b.cargoAnchor=false
  b.priorTilt=s.tilt;b.priorThird=s.third
  setGeo(s,q.lat,q.lon,b.heading,s.h)
  s.rover=b;s.third=true;s.tilt=.24;s.swim=s.falling=s.scoped=false
  s.feet=q.feet;s.jump=q.jump;s.east=q.east;s.north=q.north;s.v=q.v;s.jv=s.dive=0
  delete s.rideExit
  return true
 }
 function leave(pack=false){
  const q=s,b=q.rover,m=alpine.hydro()
  if(!b)return
  if(pack&&b.cargoAnchor&&globalThis.cargo?.count?.('truck'))return notify('Unload the truck first')
  if(pack&&(q.jump>.46||q.v>3.5))return notify('Stop before packing · Exit to bail out')
  if(!pack){
   b.plow=false;b.armLift=1
   const parkedRig={...q,rover:b,coasting:true}
   fleet().push(parkedRig)
   // Clear the door on either side when space allows. Never push the
   // player through a wall or teleport to the surface of a cave.
   const [x,y]=alpine.local(q)
   for(const side of [-1,1]){
    const w=side*(b.ski?1.26:2.15),dx=w*Math.cos(b.heading),dy=-w*Math.sin(b.heading)
    const [a,c]=alpine.deflect(q,dx,dy)
    if(Math.hypot(a-dx,c-dy)>.02||m.footing(x+a,y+c,b.z+.85)>b.z+.8||m.ceiling(x+a,y+c,b.z)<b.z+1.9)continue
    chartMove(q,a,c);break
   }
  }
  delete q.rover
  q.tilt=b.priorTilt;q.third=b.priorThird;q.yaw=b.heading
  q.v=q.east=q.north=q.jump=q.jv=0
  const [x,y]=alpine.local(q)
  q.feet=m.footing(x,y,b.z+.8)
  q.swim=m.waterDepth(x,y)>.82&&b.z<=m.terrainLevel(x,y)+.6;q.dive=0
  if(q.swim)q.feet=m.terrainLevel(x,y)-1.39
  else if(b.z-q.feet>.6){q.jump=b.z-q.feet;q.jv=b.vz;q.falling=true}
  if(pack)notify(label({rover:b})+' packed · Vehicles')
 }
 function coast(dt){
  for(const q of fleet()){
   if(!q.coasting)continue
   q.time=s.time;q.ship=s.ship||q.ship
   drive(q,dt,{})
   if(q.rover.contacts&&q.v<.13&&Math.abs(q.rover.vz)<.3){
    q.coasting=false;q.v=q.east=q.north=q.rover.vz=0
   }
  }
 }
 function displayFleet(m,x,y){
  if(!m.parkedRigs)return
  const data=new Float32Array(m.memory.buffer,m.parkedRigs(),1+27*12)
  const visible=[]
  for(const q of fleet()){
   const [u,v]=alpine.local(q),d=(u-x)**2+(v-y)**2
   if(d<420**2)visible.push({u,v,d,q})
  }
  visible.sort((a,b)=>a.d-b.d)
  data[0]=Math.min(12,visible.length)
  for(let i=0;i<data[0];i++){
   const {u,v,q}=visible[i],row=data.subarray(1+27*i,28+27*i)
   row.fill(0);pose(row,q);row.set([u,v,q.rover.z,-1],1)
  }
 }
 const fields=['heading','z','vz','pitch','roll','steer','spin','yawRate','rollAngle','pitchAngle','spinRoll','spinPitch','contacts','lastFloor','pitchRate','rollRate','load']
 const arrays=['h','wheels','arms','loads','stroke']
 function snapshot(){
  const cars=s.rover?[...parked,s]:parked
  return cars.map(q=>{
   const b=q.rover
   return [b.kind,q.lat,q.lon,q.feet,q.east,q.north,q.jump,(+!!b.grapple)|(b.cargoAnchor?2:0)|(b.bedOpen?4:0)|(b.lamps?8:0)|(b.god?16:0),
    ...fields.map(k=>b[k]||0),...arrays.flatMap(k=>Array.from(b[k]||[0,0,0,0]))]
  })
 }
 function validate(rows=[]){
  if(!Array.isArray(rows)||rows.length>64||rows.some(row=>!Array.isArray(row)||!kinds.includes(row[0])||
   row.length!==8+fields.length+4*arrays.length||Math.abs(row[1])>Math.PI/2||Math.abs(row[2])>Math.PI||
   !row.slice(1).every(n=>Number.isFinite(n)&&Math.abs(n)<1e7)))throw Error('Invalid vehicle record')
 }
 function restore(rows=[],driving=false){
  validate(rows);parked.length=temporary.length=0
  for(const [kind,lat,lon,feet,east,north,jump,mode,...data] of rows){
   const b={kind,roadster:kind==='roadster',ski:kind==='ski',tractor:kind==='tractor'||kind==='front',front:kind==='front',
    grapple:!!(mode&1),cargoAnchor:!!(mode&2),bedOpen:!!(mode&4),armLift:1,plow:false,jetX:0,jetY:0,armed:true}
   fields.forEach((k,i)=>b[k]=data[i])
   arrays.forEach((k,i)=>b[k]=new Float64Array(data.slice(fields.length+4*i,fields.length+4*i+4)))
   if(kind==='submarine'){
    if(driving&&s.walk&&!s.body&&lat===s.lat&&lon===s.lon){
     b.lamps=!!(mode&8);b.god=!!(mode&16)
     submarine.restore(b,{feet,east,north})
    }
    continue
   }
   parked.push({rover:b,walk:true,body:0,lat,lon,h:0,yaw:b.heading,tilt:0,feet,east,north,jump,v:Math.hypot(east,north),
    ship:s.ship||{lat:0,lon:0},coasting:true})
  }
  // A seated driver is serialized last. Older records contain only
  // unoccupied vehicles and should never pull the player into one.
  if(driving&&!s.rover?.sub&&parked.length&&s.walk&&(s.body||0)===(globalThis.groundId||0)&&s.ship&&fleet()===parked){
   const q=parked.at(-1)
   if(q.lat===s.lat&&q.lon===s.lon)board(q)
  }
 }

 function toggle(kind){
  const q=s,m=alpine.hydro()
  if(kind==='submarine'||q.rover?.sub)return submarine.toggle()
  if(kind==='truck')kind='buggy'
  if(q.rover){
   if(!kind||q.rover.kind===kind)return leave(!!kind)
   leave()
  }
  const waiting=nearby()
  if(waiting&&(!kind||waiting.rover.kind===kind))return board(waiting)
  if(fleet().length>=64)return notify('Pack a parked vehicle first')
  const ski=kind==='ski',front=kind==='front',tractor=front||kind==='tractor'
  if(!m||!q.walk||(q.body||0)!==(globalThis.groundId||0)||q.riding||q.trip||q.wings||q.swim&&!ski||q.jump>.2||q.climb||q.exitHop||
     fieldcraft.joining||fieldcraft.seated||fieldcraft.placing||globalThis.godMode?.active)
   return notify('Stand on open ground on Earth')
  const [x,y]=alpine.local(q),z=alpine.height(q)
  if(ski&&(m.waterDepth(x,y)<.38||m.ceiling(x,y,m.terrainLevel(x,y))<m.terrainLevel(x,y)+2.4))
   return notify('Wade or swim into open water first')
  if(!ski&&(m.waterDepth(x,y)>.42&&z<=m.terrainLevel(x,y)+.4||m.ceiling(x,y,z)<z+2.4||z<m.terrainLevel(x,y)-1))return notify('Find open, dry ground')
  const b={heading:q.yaw,z,vz:0,pitch:0,roll:0,steer:0,spin:0,yawRate:0,
   kind:kind||'buggy',ski,front,tractor,plow:false,armLift:1,roadster:kind==='roadster',grapple:!ski&&kind!=='roadster'&&!tractor&&grapple,
   jetX:0,jetY:0,rollAngle:0,pitchAngle:0,spinRoll:0,spinPitch:0,armed:true,
   h:new Float64Array(4),wheels:new Float32Array(4),contacts:4,priorTilt:q.tilt,priorThird:q.third}
  if(ski){
   delete q.rideExit
   q.rover=b;q.third=true;q.tilt=.24;q.scoped=q.falling=q.swim=false
   q.dive=q.east=q.north=q.v=q.jump=q.jv=0
   b.z=q.feet=m.terrainLevel(x,y)
   return notify(typeof pad!=='undefined'&&pad.using?'RT throttle · LT reverse · A carve':'W throttle · S reverse · Space carve')
  }
  const {avg,grade,bank}=contact(q,b,m)
  if(Math.abs(avg-z)>1.1||Math.abs(grade)>.9||Math.abs(bank)>.8)return notify('Find flatter ground for the truck')
  delete q.rideExit
  q.rover=b;q.third=true;q.tilt=.24;q.scoped=q.falling=false
  q.east=q.north=q.v=q.jump=q.jv=0
  b.pitch=grade;b.roll=bank;b.z=q.feet=avg
  if(b.grapple)suspension(b,avg,grade,bank,0,0,0)
  else initSprings(q,b,m)
  if(b.tractor)return notify('Plow up · '+(typeof pad!=='undefined'&&pad.using?'↓':'F')+' to lower · Drive to till')
  if(b.roadster)return notify(typeof pad!=='undefined'&&pad.using?'Left stick · Drive   Right stick · Jets':'WASD · Drive   Arrow keys · Jets')
  notify(typeof pad!=='undefined'&&pad.using?pad.legend('RT drive · LT brake · A drift · L3 boost'):'W drive · S brake · Space drift · Shift boost')
 }
 function suspension(b,avg,grade,bank,accel,corner,dt){
  // A damped chassis and independent, droop-limited arms. A convex
  // crest removes spring load without removing vertical momentum.
  const wasGrounded=b.contacts>0
  const gap=b.z-avg
  if(gap<.44&&gap>-.45){
   const spring=limit(-gap*170-b.vz*13,-9.81,44)
   b.vz+=spring*dt
  }else b.vz-=9.81*dt
  b.z+=b.vz*dt
  if(b.z<avg-.14){
   b.vz=Math.max(b.vz,Math.min(27,(avg-b.lastFloor)/Math.max(dt,.001)))
   b.z=avg-.14
  }
  b.lastFloor=avg
  const grounded=b.z-avg<.52
  b.pitch=damp(b.pitch,grounded?limit(grade+accel*.003,-.95,.95):limit(b.vz/32,-.47,.53),grounded?13:2.5,dt)
  b.roll=damp(b.roll,grounded?limit(bank-corner*.0034,-.65,.65):0,grounded?14:2,dt)
  b.contacts=0
  for(let i=0;i<4;i++){
   const axle=(i<2?1:-1)*wheelbase*.5*b.pitch+(i%2?1:-1)*track*.5*b.roll
   const ground=b.h[i]-b.z
   if(ground>=axle-.56)b.contacts++
   b.wheels[i]=radius+Math.max(ground,axle-.56)
  }
  b.landed=!wasGrounded&&b.contacts>0
 }
 // Match the orthonormal frame in buggy.h. At full roll the right
 // mounting point is both higher AND closer to the vehicle centre.
 function frame(b){
  const cf=1/Math.hypot(1,b.pitch),sf=b.pitch*cf
  const cr=1/Math.hypot(1,b.roll*cf),sr=b.roll*cf*cr
  return {cf,sf,cr,sr,nz:cf*cr}
 }
 function initSprings(q,b,m){
  b.arms=new Float64Array(4);b.loads=new Float64Array(4);b.stroke=new Float64Array(4)
  b.pitchRate=b.rollRate=0
  survey(q,b,m,frame(b),0)
  springs(q,b,frame(b),0,0,0)
 }
 // Sample before applying any impulse. A hard step taller than the
 // tyres can climb must block the move, never jack up the whole body.
 function survey(q,b,m,{cf,sf,cr,sr},dt){
  const [x,y]=alpine.local(q),sin=Math.sin(b.heading),cos=Math.cos(b.heading)
  const sample=Math.max(Math.abs(x),Math.abs(y))>=524288&&m.walkHeight?m.walkHeight:m.elevation
  const step=1.05+2.65*dt*q.v
  let blocked=false
  for(let i=0;i<4;i++){
   const f=i<2?wheelbase/2:-wheelbase/2,r=i%2?track/2:-track/2
   const l=f*cf-r*sf*sr,w=r*cr,z=b.z+f*sf+r*cf*sr
   const h=floor(m,sample,x+sin*l+cos*w,y+cos*l-sin*w,z)
   if(h-z>step)blocked=true
   b.h[i]=h
  }
  return !blocked
 }
 // Travel is measured from the static ride position along each strut.
 // Positive compression raises the hub. Wheels at full droop can never
 // pull the vehicle down. A falling chassis keeps its world velocity.
 function springs(q,b,{cf,sf,cr,sr,nz},accel,corner,dt){
  const sin=Math.sin(b.heading),cos=Math.cos(b.heading)
  const grounded=b.contacts>0
  let support=0,pitch=0,roll=0,stop=0,mask=0
  b.contacts=0
  for(let i=0;i<4;i++){
   const f=i<2?wheelbase/2:-wheelbase/2,r=i%2?track/2:-track/2
   const base=f*sf+r*cf*sr
   const travel=(b.h[i]-b.z-base)*nz
   const arm=limit(travel,-droop,bump)
   const rate=dt?(arm-b.stroke[i])/dt:0
   b.stroke[i]=arm
   if(travel< -droop){b.loads[i]=0;continue}
   b.contacts++;mask|=1<<i
   // Per-corner normal acceleration. Progressive compression with a soft
   // rebound zone lets a light wheel extend without adding artificial grip.
   const spring=g*nz+175*arm+420*Math.max(0,arm-.12)
   const load=b.loads[i]=limit(spring+rate*(rate>0?18:12),0,260)
   support+=load*.25
   pitch+=load*.25/f
   roll+=load*.25/r
   stop=Math.max(stop,travel-bump)
  }
  b.mask=mask;b.landed=!grounded&&!!mask
  // Estimate the road plane from the four samples, compensating for
  // foreshortening. Unsupported wheels cannot steer the normal into a pit.
  let p=b.pitch,r=b.roll
  if(mask===15){
   const h=b.h
   p=limit((h[0]+h[1]-h[2]-h[3])/(2*wheelbase*cf),-2.8,2.8)
   r=limit(((h[1]+h[3]-h[0]-h[2])/(2*track)+p*sf*sr)/cr,-2.8,2.8)
  }
  const up=1/Math.hypot(1,p,r),nx=-(sin*p+cos*r)*up,ny=-(cos*p-sin*r)*up
  const normal=q.east*nx+q.north*ny+b.vz*up
  // Redirect incoming momentum up the face of a ramp. At speed the
  // required impulse grows with the change of surface normal. Never
  // apply suction across a convex crest.
  let impulse=support*dt
  if(stop&&normal<0)impulse=Math.max(impulse,-normal)
  if(dt){
   q.east+=nx*impulse;q.north+=ny*impulse;b.vz+=up*impulse
   if(stop)b.z+=Math.min(.65,stop/nz)
   const groundedLoad=limit(support/g,0,1)
   b.pitchRate+=(pitch+accel*.094*groundedLoad)*dt
   b.rollRate+=(roll-limit(corner,-24,24)*.13*groundedLoad)*dt
   b.pitchRate=limit(b.pitchRate,-3.8,3.8)*Math.exp(-dt*(mask?3:2))
   b.rollRate=limit(b.rollRate,-4.6,4.6)*Math.exp(-dt*(mask?4:2))
   const follow=stop?1-Math.exp(-38*dt):0
   b.pitch=limit(b.pitch+b.pitchRate*dt+(p-b.pitch)*follow,-2.8,2.8)
   b.roll=limit(b.roll+b.rollRate*dt+(r-b.roll)*follow,-2.8,2.8)
  }
  // Record tyre contact after the body has moved. Project the local
  // road tangent to the new pickup point, including bump-stop motion.
  const next=frame(b)
  const axis=next.nz*(1+b.pitch*p+b.roll*r)
  for(let i=0;i<4;i++){
   const f=i<2?wheelbase/2:-wheelbase/2,w=i%2?track/2:-track/2
   const dx=f*(next.cf-cf)-w*(next.sf*next.sr-sf*sr),dy=w*(next.cr-cr)
   const z=f*next.sf+w*next.cf*next.sr
   const gap=b.h[i]-b.z
   b.arms[i]=limit((gap+dx*p+dy*r-z)/Math.max(.5,axis),-droop,bump)
   b.wheels[i]=radius+Math.max(gap,z-droop/next.nz)
  }
  b.load=dt&&mask?damp(b.load,limit(support/g,0,1.35),35,dt):mask?b.contacts*.25:0
  b.lastFloor=(b.h[0]+b.h[1]+b.h[2]+b.h[3])*.25
  q.feet=b.lastFloor;q.jump=Math.max(0,b.z-q.feet);q.jv=0
 }
 // Four vectored impulse jets. A pulse lifts the corresponding side.
 // The chassis keeps its angular momentum until counter-thrust or landing.
 function jets(q,b,dt,input,sin,cos){
  let x=input.look||0,y=-(input.vertical||0)
  const v=Math.hypot(x,y),power=limit((v-.15)/.85,0,1)
  x*=power/Math.max(.001,v);y*=power/Math.max(.001,v)
  const kick=power>.28&&b.armed
  if(kick)b.armed=false
  if(!power)b.armed=true
  const pulse=kick&&b.contacts&&!(b.cool>0)
  if(pulse)b.cool=.48
  else b.cool=Math.max(0,(b.cool||0)-dt)
  b.jetX=damp(b.jetX,x,28,dt);b.jetY=damp(b.jetY,y,28,dt)
  const thrust=pulse?3.1:dt*10
  q.east-=(x*cos+y*sin)*thrust;q.north-=(y*cos-x*sin)*thrust
  if(pulse)b.vz+=6.2*power
  if(!b.contacts||pulse){
   const torque=(kick?5.55:0)+dt*8
   b.spinRoll=limit(b.spinRoll+x*torque,-9,9)
   b.spinPitch=limit(b.spinPitch+y*torque*.85,-8,8)
  }
  // Wheel clearance determines the time available to right the chassis.
  // The camera follows the suspension, never the stunt rotation.
  const clearance=Math.max(0,b.z-Math.max(...b.h))
  const recovery=b.vz>1||pulse?0:b.contacts?1:limit(1-clearance/(.92+.20*Math.max(0,-b.vz)),0,1)
  const lose=Math.exp(-(1.25+recovery*24)*dt)
  b.spinRoll*=lose;b.spinPitch*=lose
  const upright=Math.exp(-recovery*(b.contacts?28:16)*dt)
  b.rollAngle=steerAngle(b.rollAngle+b.spinRoll*dt)*upright
  b.pitchAngle=steerAngle(b.pitchAngle+b.spinPitch*dt)*upright
 }
 // Space strokes by actual hitch travel, after collision and rollback.
 // A stopped tractor, an airborne axle or a teleport must leave no trail.
 function hitch(q,b){
  const [x,y]=alpine.local(q)
  const arm=b.front?3.14:-3.14
  return [x+arm*Math.sin(b.heading),y+arm*Math.cos(b.heading)]
 }
 function plow(){
  const b=s.rover
  if(!b?.tractor)return
  b.plow=!b.plow;b.mark=hitch(s,b);b.grade=null;b.started=false
  notify(b.plow?'Plow down · Drive to till 6 m':'Plow up')
 }
 function cultivate(q,b,m,x,y){
  const [a,c]=alpine.local(q),[u,v]=hitch(q,b)
  const [i,j]=b.mark,travel=Math.hypot(u-i,v-j)
  const moved=Math.hypot(a-x,c-y)
  if(b.contacts<2||!(b.mask&(b.front?3:12))||moved>2||travel>4||Math.abs(m.terrainLevel(u,v)-b.z)>1.55){
   b.mark=[u,v];b.started=false;return
  }
  if(moved<.0001||travel<(b.started?.64:.035))return
  if(b.grade==null){
   if(m.waterDepth(i,j)>.025){b.mark=[u,v];return}
   b.grade=Math.round(m.terrainLevel(Math.round(i),Math.round(j))*100)
  }
  const steps=Math.ceil(travel/.8)
  // Sweep two overlapping standard soil strokes, with one shared grade.
  // Old journal entries keep their original footprint during replay.
  const dx=1.52*Math.cos(b.heading),dy=-1.52*Math.sin(b.heading)
  for(let n=b.started?1:0;n<=steps;n++){
   const px=i+(u-i)*n/steps,py=j+(v-j)*n/steps
   for(const side of [-1,1])forge.till(px+dx*side,py+dy*side,b.grade)
  }
  b.mark=[u,v];b.started=true
 }
 // A planing hull follows the live hydraulic surface. Project momentum
 // into the hull frame each step so tight turns retain lateral slip.
 function rideWater(q,b,m,dt,input){
  if(!(dt>0))return
  const [x,y]=alpine.local(q),gas=limit(input.forward||0,-1,1),turn=limit(input.side||0,-1,1)
  const wet=m.waterDepth(x,y)>.14,grounded=b.contacts>0
  const curve=grounded?(wet?(input.handbrake?2.3:1.47):1.4):0
  b.yawRate=damp(b.yawRate,curve*turn*(.45+.55*limit(q.v/5,0,1)),6,dt)
  b.heading+=b.yawRate*dt
  const sn=Math.sin(b.heading),cs=Math.cos(b.heading)
  let v=q.east*sn+q.north*cs,w=q.east*cs-q.north*sn
  if(grounded&&wet){
   v+=dt*(gas*(gas<0?7:input.boost?21:13)-v*(.12+.018*Math.abs(v)+(input.handbrake?.64:!gas?.57:0)))
   w*=Math.exp(-dt*(input.handbrake?2.1:5))
  }else if(grounded){
   // Dry hull friction dissipates the landing velocity. Throttle now
   // represents walking the craft, never powered driving on land.
   const glide=limit(1-dt*(input.handbrake?10:4.5)/Math.max(.001,Math.hypot(v,w)),0,1)
   v*=glide;w*=glide
   if(gas&&Math.abs(v)<1.8)v=damp(v,1.75*gas,15,dt)
  }
  const z=m.terrainLevel(x,y),dx=dt*(v*sn+w*cs),dy=dt*(v*cs-w*sn)
  let a=0,c=0,line=z
  const [ex,ny,d]=surfaceDelta(q,q.ship.lat,q.ship.lon)
  for(const [u,r] of [[dx,dy],[dx,0],[0,dy]]){
   if(!u&&!r||d<6&&u*ex+r*ny>0)continue
   const nx=x+u,nyy=y+r,floor=m.terrainLevel(nx,nyy)
   // A ledge has no wall on the downhill side. Block solid uphill
   // steps and low ceilings, including on the approach to a jump.
   if(floor>b.z+.37+Math.hypot(u,r)*.85||m.ceiling(nx,nyy,Math.max(b.z,floor))<Math.max(b.z,floor)+1.95)continue
   if(q.jump<2.4){
    const step=alpine.deflect(q,u,r)
    if(Math.hypot(step[0]-u,step[1]-r)>.001)continue
   }
   a=u;c=r;line=floor;break
  }
  q.east=a/dt;q.north=c/dt;q.v=Math.hypot(q.east,q.north)
  chartMove(q,a,c)
  const water=m.waterDepth(x+a,y+c)>.14,plane=water?limit(q.v/12,0,1):0
  const support=line+(water?.054*plane+.022*Math.sin((q.time||0)*4):.22)
  const grade=limit((line-z)/Math.max(.05,q.v*dt),-.55,.55)
  b.vz-=g*dt
  const roof=m.ceiling(x+a,y+c,Math.max(line,b.z))-1.95
  b.z=Math.min(roof,b.z+b.vz*dt)
  if(b.z>=roof)b.vz=Math.min(0,b.vz)
  const contact=b.z<=support+.003
  b.landed=!grounded&&contact;b.contacts=contact?4:0;b.beached=contact&&!water
  if(contact){
   b.z=support
   b.vz=grounded?limit(grade*q.v,-4,8):0
   // A remaining impact impulse is absorbed by the hull.
   if(b.landed){q.east*=.89;q.north*=.89;q.v*=.89}
  }
  q.feet=line;q.jump=contact?0:Math.max(0,b.z-support);q.jv=0
  b.pitch=damp(b.pitch,contact?grade+.08*plane:limit(b.vz/Math.max(9,q.v),-.55,.48),6,dt)
  b.roll=damp(b.roll,-.22*b.yawRate*plane,5,dt)
  b.spin+=q.v*dt
  q.yaw+=(input.look||0)*dt*2.6
  if(!input.look)q.yaw+=steerAngle(b.heading-q.yaw)*(1-Math.exp(-dt*6))
  q.tilt=limit(q.tilt+(input.vertical||0)*dt*1.4,-.45,1.12)
 }
 function drive(q,dt,input){
  const b=q.rover,m=alpine.hydro(),startZ=b.z
  if(b.sub)return submarine.step(q,dt,input)
  if(b.ski)return rideWater(q,b,m,dt,input)
  const gas=limit(input.forward||0,-1,1),steering=limit(input.side||0,-1,1)
  const hand=input.handbrake,boost=input.boost&&gas>0
  const sin=Math.sin(b.heading),cos=Math.cos(b.heading)
  const sport=b.roadster
  if(sport)jets(q,b,dt,input,sin,cos)
  let along=q.east*sin+q.north*cos,lateral=q.east*cos-q.north*sin
  const rig=b.grapple?null:frame(b)
  const resting=rig&&!gas&&q.v<.12&&b.contacts>=3&&Math.abs(b.vz)<1&&
   (hand||Math.hypot(b.pitch,b.roll)<.65)
  if(rig){
   const forward=along*rig.cf+b.vz*rig.sf
   lateral=lateral*rig.cr+(b.vz*rig.cf-along*rig.sf)*rig.sr
   along=forward
  }
  const speed=Math.abs(along),load=rig?Math.min(1,b.load):b.contacts*.25
  b.steer=damp(b.steer,steering*(sport?.66/(1+speed*.041):.53/(1+speed*.047)),sport?17:9,dt)
  const brake=gas*along<0
  b.braking=brake||hand
  const acceleration=gas*(b.tractor?(brake?12:6):sport?(brake?34:gas<0?11:boost?34:19):(brake?23:gas<0?8:boost?23:13))-(rig?0:g*b.pitch)
  const drag=(b.tractor?(b.plow?1.18:.47):.00245*speed+.035)*along+(hand?8:gas?0:1.7)*limit(along*2,-1,1)
  const force=(acceleration-drag)*load
  // Bound powered acceleration without deleting downhill or airborne momentum.
  const dv=rig?limit(force*dt,Math.min(0,-13-along),Math.max(0,94-along)):
   limit(along+force*dt,-13,94)-along
  along+=dv
  // The handbrake unloads the rear axle. Preserve lateral velocity in
  // world space while the front tyres turn in, then progressively grip.
  const skid=hand?smooth(5,15,speed):0
  const maxTurn=sport?2.12:1.54
  const turn=limit(Math.tan(b.steer)*along/wheelbase,-maxTurn,maxTurn)*(1+.51*skid)
  b.yawRate=damp(b.yawRate,turn*load,load?(sport?15:7):1.7,dt)
  b.heading+=b.yawRate*dt
  const grip=(sport?1.65:1)*(1-.91*skid)*(rig?b.load:load)
  if(rig){
   // Tyre impulses act in the sloped chassis plane. Keep the third
   // velocity component across takeoff, bank transitions and landing.
   const side=damp(lateral,0,8.5*grip,dt)-lateral
   const forward=dv*rig.cf-side*rig.sf*rig.sr,right=side*rig.cr
   q.east+=forward*sin+right*cos;q.north+=forward*cos-right*sin
   b.vz+=dv*rig.sf+side*rig.cf*rig.sr-g*dt
   lateral+=side
  }else{
   lateral=damp(lateral,0,8.5*grip,dt)-9.81*b.roll*dt*load
   if(load&&!gas&&(hand&&Math.abs(along)<.7&&Math.abs(lateral)<.65||q.v<.12&&Math.abs(b.pitch)<.55&&Math.abs(b.roll)<.55))along=lateral=0
   q.east=along*sin+lateral*cos;q.north=along*cos-lateral*sin
  }
  b.slide=Math.abs(lateral)
  b.spin=(b.spin+along*dt/radius)%(Math.PI*2)
  let dx=resting?0:q.east*dt,dy=resting?0:q.north*dt
  const [x,y]=alpine.local(q)
  if(q.jump<2.4)[dx,dy]=alpine.deflect(q,dx,dy)
  const [ex,ny,d]=surfaceDelta(q,q.ship.lat,q.ship.lon)
  if(d<6&&dx*ex+dy*ny>0){dx=dy=0}
  const ahead=m.terrainLevel(x+dx,y+dy)
  if(ahead>b.z+1.02+(rig?Math.max(0,b.vz)*dt:0)||m.ceiling(x+dx,y+dy,Math.max(ahead,b.z))<b.z+1.88){dx=dy=0}
  const wet=m.waterDepth(x+dx,y+dy)
  if(wet>.8&&b.z<ahead+.8&&q.jump<.35&&wet>m.waterDepth(x,y)){dx=dy=0}
  q.east=dx/dt;q.north=dy/dt;q.v=Math.hypot(q.east,q.north)
  chartMove(q,dx,dy)
  if(rig){
   b.z+=b.vz*dt
   if(!survey(q,b,m,rig,dt)){
    chartMove(q,-dx,-dy)
    b.heading-=b.yawRate*dt
    q.east=q.north=b.yawRate=0
    survey(q,b,m,rig,dt)
   }
   springs(q,b,rig,force,along*b.yawRate,dt)
   if(resting)q.east=q.north=0
   q.v=resting?0:Math.hypot(q.east,q.north,b.vz)
  }else{
   const {avg,grade,bank}=contact(q,b,m)
   suspension(b,avg,grade,bank,force,along*b.yawRate,dt)
   q.feet=avg;q.jump=Math.max(0,b.z-avg);q.jv=0
  }
  if(b.tractor){
   b.armLift=damp(b.armLift,b.plow?0:1,9,dt)
   if(b.plow)cultivate(q,b,m,x,y)
  }
  if(typeof trail!=='undefined'&&trail.vehicleStep){
   const retained=trail.vehicleStep(b,x,y,startZ,q.east*dt,q.north*dt,dt)
   if(retained<1){
    q.east*=retained;q.north*=retained
    q.v=Math.hypot(q.east,q.north,rig?b.vz:0)
   }
  }
  // Frame the direction of travel during a drift. Free-look never steers.
  if(!sport)q.yaw+=(input.look||0)*dt*2.6
  if((sport||!input.look)&&(q.v>.35||!q.third)){
   const desired=b.heading+limit(Math.atan2(lateral,Math.max(5,speed))*.48,-.5,.5)
   q.yaw+=steerAngle(desired-q.yaw)*(1-Math.exp(-dt*(q.third?sport?8:5:18)))
  }
  if(!sport)q.tilt=limit(q.tilt+(input.vertical||0)*dt*1.4,-.45,1.12)
 }
 function pose(pilot,q){
  const b=q.rover
  if(b.sub)return submarine.pose(pilot,b)
  pilot[0]=2
  pilot.set([b.heading,b.pitch,b.roll,b.steer,b.spin,...b.wheels,q.v,+!!b.braking],5)
  pilot[17]=+!b.grapple
  if(!b.grapple&&!b.ski)pilot.set(b.arms,18)
  pilot[22]=b.ski?4:b.front?3:b.tractor?2:+b.roadster
  if(b.kind==='buggy'){
   const now=performance.now()/1000
   b.lid=damp(b.lid??+!!b.bedOpen,+!!b.bedOpen,7,Math.min(.15,now-(b.lidAt??now)));b.lidAt=now
   pilot[23]=b.lid
  }
  if(b.tractor)pilot[23]=b.armLift
  if(b.roadster)pilot.set([b.jetX,b.jetY,b.rollAngle,b.pitchAngle],23)
 }
 return {toggle,drive,nearby,board,coast,displayFleet,snapshot,validate,restore,label,pose,setGrapple,plow}
})()
