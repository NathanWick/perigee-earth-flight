'use strict'
// The drop pod. The pilot leaves the ship parked above a world and rides down
// in a small lander. s.pod remembers where the ship waits:
//   {body, lat, lon, yaw, h, age, away, returning}
// As long as it is set, the pilot's own craft is the pod, flying as `s` or
// parked as s.ship, so everything that lands, launches, boards or travels
// treats it like any craft. Back at the ship s.pod is cleared again.
globalThis.dropPod=(()=>{
 // Release above this height, and how the two craft sit together.
 const lowest=20000,seat=3.9,clearing=3.4,approach=70,grasp=260
 const ease=x=>{x=sat(x);return x*x*x*(10+x*(6*x-15))}
 const player=()=>typeof s==='object'?s:null
 const out=(q=player())=>!!q?.pod
 const flying=(q=player())=>!!(q?.pod&&!q.walk)
 const word=(q=player())=>out(q)?'pod':'ship'
 // Metres east, north and up from one place in the sky to another.
 function between(a,b){
  const point=(lat,lon,h)=>mul([Math.cos(lat)*Math.cos(lon),Math.cos(lat)*Math.sin(lon),Math.sin(lat)],R+h)
  const from=point(a.lat,a.lon,a.h)
  return toBasis(enu(unit(from)),add(point(b.lat,b.lon,b.h),from,-1))
 }
 function range(q=player()){return q?.pod&&q.pod.body===q.body?length3(between(q,q.pod)):Infinity}

 function refusal(q=player()){
  if(!q||q.walk)return out(q)?'Board the pod first':'Board the ship first'
  if(q.trip||q.homing||q.exitHop)return 'Finish the current flight first'
  if(q.pod)return q.pod.returning?'Already on the way':''
  if(q.landed||q.h<lowest)return 'Fly above 20 km first'
  return ''
 }
 // What the leave button would do in the air, or nothing.
 function label(q=player()){return q&&!q.walk&&!q.landed&&!refusal(q)&&(q.h>=lowest||q.pod)?q.pod?'Return to ship':'Drop pod':''}
 function still(q){
  q.landed=q.auto=q.launch=q.coast=q.free=q.fast=q.precision=q.flare=q.course=q.fallFast=q.launchHold=q.steady=false
  q.duskCruise=q.scenic=q.landingPlan=q.departure=q.columnTarget=null
  q.riseTo=q.bank=q.turnPulse=q.regain=q.brake=q.lookTilt=0;q.hold=true;q.aimed=true
 }
 function release(q=player()){
  if(out(q)||refusal(q))return false
  q.pod={body:q.body,lat:q.lat,lon:q.lon,yaw:q.yaw,h:q.h,age:0,away:false,returning:false}
  still(q)
  // Look level at first, to see the ship stay behind overhead.
  q.freeLook=false;q.orbitYaw=q.orbitPitch=0;q.pitch=-.3;q.landingEye=undefined;q.attitude=null
  setGeo(q,q.lat,q.lon,q.yaw,q.h-seat);q.vel=[0,0,0];q.v=q.thrust=0
  return true
 }
 function back(q=player()){
  if(!out(q)||refusal(q))return false
  const a=q.pod,parked=q.landed
  if(a.body!==q.body){
   q.scenic=null
   if(!depart(q,a.body))return false
   a.arriving=true
  }else{
   still(q);q.freeLook=false
   if(parked&&typeof flightDeck!=='undefined')flightDeck.launchClear(q)
  }
  a.returning=true;a.plan=null;a.armed=false
  return true
 }
 function stop(q=player()){
  if(!q?.pod?.returning)return false
  Object.assign(q.pod,{returning:false,arriving:false,plan:null,away:false})
  return true
 }
 function dock(q){
  const a=q.pod
  setGeo(q,a.lat,a.lon,a.yaw,a.h);still(q)
  q.pod=null;q.vel=[0,0,0];q.v=q.thrust=0;q.attitude=null
  if(q===player()&&typeof notify==='function'){notify('Docked · Back in your ship');displays()}
 }
 // The way up: a climb whose speed follows the height, a great circle to the
 // ship's place that is over before the end, then a slow rise under its belly.
 function route(q){
  const a=q.pod,here=unit(q.pos),there=[Math.cos(a.lat)*Math.cos(a.lon),Math.cos(a.lat)*Math.sin(a.lon),Math.sin(a.lat)]
  const angle=Math.atan2(length3(cross(here,there)),dot(here,there))
  let side=add(there,here,-dot(here,there))
  side=length3(side)<1e-9?enu(here)[0]:unit(side)
  const far=angle*R,under=a.h-approach,near=length3(between(q,a))
  const arch=Math.min(600000,.16*far)
  const climb=near<900?3+near/90:5+1.5*Math.abs(Math.log((under+40)/(Math.max(0,q.h)+40)))+2.2*Math.log1p(far/60000)
  return {from:Math.max(0,q.h),here,side,angle,yaw:q.yaw,turn:Math.atan2(Math.sin(a.yaw-q.yaw),Math.cos(a.yaw-q.yaw)),under,arch,climb,final:5.5,at:0,pitch:q.pitch}
 }
 function up(q,dt,input){
  const a=q.pod
  if(a.body!==q.body)return stop(q),false
  // A trip from another world ends in a glide.
  if(a.arriving){a.arriving=false;const {pitch}=q;still(q);q.pitch=pitch}
  const hands=!!(input.lift||input.forward||input.side)
  // The button that sent the pod off may still be down.
  if(!hands)a.armed=true
  if(q.landed||q.auto||q.launch||q.coast||q.free||q.scenic||!q.hold||hands&&a.armed){
   stop(q)
   if(hands&&q===player()&&typeof notify==='function')notify('Pod · Manual flight')
   return false
  }
  const t=a.plan??=route(q),before=q.pos,time=t.climb+t.final
  t.at=Math.min(time,t.at+dt)
  const u=t.at/t.climb,rise=ease(u),over=t.angle*ease((u-.12)/.8)
  const place=add(mul(t.here,Math.cos(over)),t.side,Math.sin(over))
  let h=Math.exp(mix(Math.log(t.from+40),Math.log(t.under+40),rise))-40+t.arch*Math.sin(Math.PI*rise)**2
  if(t.at>t.climb)h=mix(t.under,a.h-seat,ease((t.at-t.climb)/t.final))
  setGeo(q,Math.asin(Math.max(-1,Math.min(1,place[2]))),Math.atan2(place[1],place[0]),t.yaw+t.turn*ease((u-.3)/.7),h)
  q.vel=mul(add(q.pos,before,-1),1/dt);q.v=length3(q.vel)
  // Watch the world fall away, then look up at the ship.
  const eye=mix(mix(t.pitch,.62,smooth(0,.35,u)),-.34,smooth(.72,1,u))
  q.pitch=eye;q.lookTilt=0;q.bank*=Math.exp(-dt*5)
  q.thrust=.7*smooth(0,.08,u)*(1-smooth(.75,1,u))+.12
  q.free=q.flare=false;q.hold=true
  if(t.at>=time)dock(q)
  return true
 }
 // True while the pod is falling clear of the ship or flying itself back.
 function step(q,dt,input){
  const a=q.pod
  if(!a||q.trip||q.walk||q.homing)return false
  if(a.returning)return up(q,dt,input)
  a.age+=dt
  if(a.age<clearing){
   if(q.landed||q.auto||q.launch||q.coast||q.free||!q.hold){a.age=clearing;return false}
   const t=a.age,before=q.pos
   setGeo(q,a.lat,a.lon,q.yaw,a.h-seat-.35*t*t-.5*t**3)
   q.vel=mul(add(q.pos,before,-1),1/dt);q.v=length3(q.vel);q.thrust=0
   return true
  }
  if(!a.landing){
   a.landing=true
   if(solid(q.body)&&!q.auto&&!q.landed&&q.hold&&!(input.lift||input.forward||input.side)){
    q.landingEye=q.pitch;q.auto=q.fast=true;q.fastCap=0;q.elapsed=0;q.hold=false
    if(q===player()&&typeof notify==='function')notify('Landing by itself · Steer to take over')
   }
  }
  // From the ship overhead to the world below.
  if(q.auto&&a.age<clearing+9&&Number.isFinite(q.landingEye)&&!(q.orbitYaw||q.orbitPitch))
   q.landingEye=mix(-.3,.72,ease((a.age-clearing)/7))
  if(!q.landed&&a.body===q.body){
   const d=range(q)
   if(d>2*grasp)a.away=true
   // Flown back by hand, the ship takes hold of it.
   else if(a.away&&d<grasp&&!q.auto&&!q.launch){
    still(q);a.returning=true;a.plan=null;a.armed=false
    if(q===player()&&typeof notify==='function')notify('Docking')
   }
  }
  return false
 }
 // How far the hull leans, nose down positive. It meets the air with its heat
 // shield and climbs with its top first. Slowly, it leans into its thrust.
 function lean(q,sink){
  const along=dot(q.vel,q.nose),speed=Math.hypot(along,sink)
  const fast=smooth(70,900,speed)*smooth(60,2500,q.h)
  const trim=.2*Math.max(-1,Math.min(1,along/60))*smooth(3,30,q.h)
  return mix(trim,-Math.min(1.2,Math.atan2(Math.abs(along),Math.abs(sink)))*Math.sign(along)*Math.max(-1,Math.min(1,sink/Math.max(1,.4*speed))),fast)
 }
 function press(){
  if(typeof s!=='object')return
  const no=refusal(s)
  if(no){notify(no);return}
  if(globalThis.shipCabin?.active)shipCabin.toggle()
  keys={};drag=null;joyX=joyY=0
  if(s.pod){if(back(s))notify(s.trip?'Flying back to your ship at '+titleOf(s.pod.body):'Returning to your ship · Steer to take over')}
  else if(release(s))notify(solid(s.body)?'Pod away · Your ship waits here':'Pod away · Your ship waits here · Choose a planet in Travel')
  displays()
 }
 function status(q=player()){
  const a=q?.pod
  if(!a||q.walk||q.landed||q.trip)return ''
  if(a.returning)return 'RETURNING TO SHIP'+(a.plan?'  ·  '+Math.ceil(a.plan.climb+a.plan.final-a.plan.at)+' s':'')
  return a.age<clearing?'POD AWAY':''
 }

 // --- Remembering it through a reload ---------------------------------------
 // Another planet can mean loading the page again. This tab keeps the ship's
 // place meanwhile. The world's own save keeps it for good (`entry`).
 const key='perigee.pod'
 let kept=0,stored=false
 const home=()=>globalThis.worlds?.solo&&globalThis.worldVault?.current?.id
 function remember(now=performance.now()){
  const q=player()
  if(!q||now-kept<400&&stored===!!q.pod)return
  const id=home()
  if(!id)return
  kept=now
  try{
   if(q.pod){
    const {plan,...pod}=q.pod
    sessionStorage.setItem(key,JSON.stringify({id,body:q.body,time:q.time,lat:q.lat,lon:q.lon,pod}));stored=true
   }else if(stored||sessionStorage.getItem(key)){sessionStorage.removeItem(key);stored=false}
  }catch{}
 }
 const sound=a=>a&&validBody(a.body)&&['lat','lon','yaw','h'].every(k=>Number.isFinite(a[k]))&&Math.abs(a.lat)<=1.571&&Math.abs(a.lon)<=4*Math.PI&&a.h>=lowest-1&&a.h<1e12
 // What a save holds, read and written alike: only where the ship waits. A
 // pod that was on its way up holds its height until the pilot sends it on.
 function entry(a){
  if(!sound(a))return null
  const {body,lat,lon,yaw,h}=a
  return {body,lat,lon,yaw,h,age:99,away:true,landing:true,returning:false}
 }
 function recall(q,id){
  if(!q||q.pod)return
  try{
   const a=JSON.parse(sessionStorage.getItem(key))
   // The same pilot, a moment later.
   if(!a||a.id!==id||a.body!==q.body||Math.abs(a.time-q.time)>40||!sound(a.pod))return
   q.pod={away:true,landing:true,returning:false,age:99,...a.pod,plan:null}
  }catch{}
 }

 // --- Shape -----------------------------------------------------------------
 // Same packing as hull.bin: 16 bytes a corner, a quarter millimetre a unit,
 // right, forward, up. It stands on the ship's landing legs, whose hinges sit
 // at (0, 2.65) and (±1.86, -2.2), .32 below the middle.
 const boxes=[[0,0,1.85,1.85,-.75,.55],[0,0,2.5,1.1,-.7,.2],[0,0,1.1,2.5,-.7,.2],[0,0,1.25,1.25,.55,1.7],[0,0,.75,.75,1.7,2.7]]
 const jets=[[-1.25,-.72,-.95],[1.25,-.72,-.95],[0,1.45,-.95]]
 let mesh
 function model(){
  if(mesh)return mesh
  const list=[]
  const white=[226,229,226],grey=[148,157,164],dark=[52,58,64],shield=[74,52,42],orange=[232,112,38],glass=[20,34,52],steel=[176,184,190]
  const face=(p,n,c)=>{for(const i of p.length===4?[0,1,2,0,2,3]:[0,1,2])list.push([p[i],Array.isArray(n[0])?n[i]:n,c])}
  const at=(r,z,a)=>[r*Math.sin(a),r*Math.cos(a),z]
  // One turned ring between two radii, with its colour by angle.
  function ring(r0,z0,r1,z1,paint,n=48,x=0,y=0){
   const l=Math.hypot(r1-r0,z1-z0)||1,out=(z1-z0)/l,rise=(r0-r1)/l
   for(let i=0;i<n;i++){
    const a=i/n*TAU,b=(i+1)/n*TAU,c=typeof paint==='function'?paint((i+.5)/n):paint
    const put=(r,z,t)=>{const p=at(r,z,t);return [p[0]+x,p[1]+y,p[2]]},normal=t=>[out*Math.sin(t),out*Math.cos(t),rise]
    face([put(r0,z0,b),put(r0,z0,a),put(r1,z1,a),put(r1,z1,b)],[normal(b),normal(a),normal(a),normal(b)],c)
   }
  }
  // Heat shield, rim and the cone above it.
  ring(0,-.86,1.1,-.8,shield);ring(1.1,-.8,2,-.62,shield);ring(2,-.62,2.55,-.36,shield)
  ring(2.55,-.36,2.68,-.14,dark);ring(2.68,-.14,2.6,.06,steel)
  const wall=z=>mix(2.6,1.02,(z-.06)/2.04)
  const panels=t=>Math.floor(t*12)%2?white:[214,218,217]
  ring(wall(.06),.06,wall(.34),.34,grey);ring(wall(.34),.34,wall(.5),.5,orange)
  ring(wall(.5),.5,wall(1.2),1.2,panels);ring(wall(1.2),1.2,wall(1.24),1.24,dark)
  ring(wall(1.24),1.24,wall(1.88),1.88,panels);ring(wall(1.88),1.88,wall(2.1),2.1,orange)
  // Docking collar.
  ring(1.02,2.1,.78,2.2,grey);ring(.78,2.2,.78,2.52,steel,32);ring(.78,2.52,.62,2.62,dark,32);ring(.62,2.62,.5,2.5,grey,32);ring(.5,2.5,0,2.5,dark,32)
  // Plates that lie on the cone: windows, hatch, vents.
  function plate(a,width,z0,z1,off,color,edge){
   const n=6,slope=unit([0,2.04,1.58]),lift=(z,t)=>{const r=wall(z)+off;return [r*Math.sin(t),r*Math.cos(t),z]}
   const half=z=>width/2/wall(z)
   for(let i=0;i<n;i++){
    const p=(z,k)=>lift(z,a+half(z)*(2*k/n-1)),m=a+half((z0+z1)/2)*(2*(i+.5)/n-1)
    face([p(z0,i+1),p(z0,i),p(z1,i),p(z1,i+1)],[slope[1]*Math.sin(m),slope[1]*Math.cos(m),slope[2]],color)
   }
   if(edge)plate(a,width+.16,z0-.07,z1+.07,off-.02,edge)
  }
  for(const a of [-.52,0,.52])plate(a,.78,1.32,1.76,.05,glass,dark)
  plate(Math.PI/2,1.05,.56,1.78,.05,white,dark);plate(Math.PI/2,.34,1.38,1.64,.08,glass,dark)
  plate(-Math.PI/2,.9,.62,1.12,.05,grey,dark);plate(Math.PI,1.2,.62,1.12,.05,orange,dark)
  function box(x,y,z,l,w,h,a,c){
   const cs=Math.cos(a),sn=Math.sin(a),p=(i,j,k)=>[x+i*w*cs+j*l*sn,y-i*w*sn+j*l*cs,z+k*h],d=(i,j)=>[i*cs+j*sn,-i*sn+j*cs,0]
   face([p(-1,-1,1),p(1,-1,1),p(1,1,1),p(-1,1,1)],[0,0,1],c);face([p(-1,1,-1),p(1,1,-1),p(1,-1,-1),p(-1,-1,-1)],[0,0,-1],c)
   face([p(1,-1,-1),p(1,1,-1),p(1,1,1),p(1,-1,1)],d(1,0),c);face([p(-1,1,-1),p(-1,-1,-1),p(-1,-1,1),p(-1,1,1)],d(-1,0),c)
   face([p(1,1,-1),p(-1,1,-1),p(-1,1,1),p(1,1,1)],d(0,1),c);face([p(-1,-1,-1),p(1,-1,-1),p(1,-1,1),p(-1,-1,1)],d(0,-1),c)
  }
  // Leg housings over the three hinges, small thrusters between them.
  for(const [x,y] of [[0,2.65],[1.86,-2.2],[-1.86,-2.2]]){const a=Math.atan2(x,y),k=.93;box(x*k,y*k,-.04,.34,.36,.4,a,steel);box(x*k,y*k,.4,.2,.26,.05,a,orange)}
  for(const a of [1,-1,Math.PI/2+.75,-Math.PI/2-.75]){const r=wall(.8)+.06;box(r*Math.sin(a),r*Math.cos(a),.8,.1,.14,.16,a,dark)}
  // Landing engines through the shield.
  for(const [x,y] of jets){ring(.2,-.68,.36,-1.02,dark,18,x,y);ring(.36,-1.02,.3,-1.02,steel,18,x,y);ring(.3,-1.02,.14,-.72,[96,60,40],18,x,y)}
  const data=new DataView(new ArrayBuffer(list.length*16))
  list.forEach(([p,n,c],i)=>{
   const o=i*16,l=Math.hypot(...n)||1
   for(let k=0;k<3;k++){data.setInt16(o+2*k,Math.round(p[k]*4000),true);data.setInt8(o+6+k,Math.round(n[k]/l*127));data.setUint8(o+12+k,c[k])}
  })
  return mesh=new Uint8Array(data.buffer)
 }
 // The engine keeps it behind the ship's hull and draws whichever is meant.
 let engine=null
 function attach(m,first){
  if(!m.dropPod)return
  const bytes=model()
  new Uint8Array(m.memory.buffer,m.hull()+first*16,bytes.length).set(bytes)
  engine={m,first,size:bytes.length/16}
 }
 function choose(){engine?.m.dropPod(engine.first,out()?engine.size:0)}
 // The waiting ship as the camera sees it, while it is near enough to be more
 // than a point of light.
 function mother(p){
  const q=player(),a=q?.pod
  if(!a||q.trip||p.mirror||p.tune||p.mapPose||p.godSurvey||p.body!==a.body)return null
  const way=between(p,a),far=length3(way)
  if(far>40000)return null
  const c=Math.cos(a.yaw),n=Math.sin(a.yaw)
  return {far,center:toBasis(p.basis,way),body:[[c,-n,0],[n,c,0],[0,0,1]].map(v=>toBasis(p.basis,v))}
 }
 // A small ring around the ship once it is only a dot.
 function mark(p){
  const q=player(),a=q?.pod
  if(!a||q.walk||q.landed||q.trip||p.mirror||p.body!==a.body||typeof hidden!=='undefined'&&hidden)return
  const way=between(p,a),far=length3(way)
  if(far<450||p.h<3000)return
  // Behind the world?
  const eye=R+Math.max(0,p.h),drop=-way[2],reach=eye*drop/far
  if(drop>0&&reach<far&&eye*eye-reach*reach<R*R)return
  const v=toBasis(p.basis,way)
  if(v[2]<=0)return
  const k=H/p.fov/v[2],x=W*.5+k*v[0],y=H*.5-k*v[1],size=Math.max(.65,Math.min(dpr,W/430))
  if(x<30*size||y<70*size||x>W-30*size||y>H-60*size)return
  ctx.save();ctx.translate(x,y);ctx.scale(size,size);ctx.globalAlpha=.85
  ctx.strokeStyle=ctx.fillStyle='#9fe9ff';ctx.lineWidth=1.5
  ctx.beginPath();ctx.arc(0,0,11,0,TAU);ctx.stroke()
  ctx.font='600 11px Mono';ctx.textAlign='center'
  ctx.fillText('SHIP  '+(far<10000?(far/1000).toFixed(1):Math.round(far/1000).toLocaleString('en-US'))+' km',0,27)
  ctx.restore()
 }
 // Without the flight renderer: the pod as a flat drawing, 28 units a metre.
 function sketch(pen){
  const shape=(color,...xy)=>{pen.fillStyle=color;pen.beginPath();xy.forEach(([x,y],i)=>i?pen.lineTo(x,y):pen.moveTo(x,y));pen.closePath();pen.fill()}
  shape('#4a342a',[-138,18],[138,18],[96,52],[-96,52])
  shape('#e2e5e2',[-140,16],[140,16],[56,-108],[-56,-108])
  shape('#e87026',[-128,-2],[128,-2],[121,-13],[-121,-13]);shape('#e87026',[-64,-96],[64,-96],[56,-108],[-56,-108])
  shape('#142234',[-86,-46],[-46,-46],[-38,-76],[-66,-76]);shape('#142234',[-22,-46],[22,-46],[20,-76],[-20,-76]);shape('#142234',[86,-46],[46,-46],[38,-76],[66,-76])
  shape('#949da4',[-44,-108],[44,-108],[40,-136],[-40,-136])
 }
 return {out,flying,word,range,refusal,label,release,back,stop,step,lean,press,status,remember,recall,sound,entry,boxes,jets,model,attach,choose,mother,mark,sketch,lowest}
})()
