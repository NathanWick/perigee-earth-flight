// Ship condition belongs to the pilot. Only block edits enter the crew log.
const flightDeck=(()=>{
 const modes=['Explorer','Pilot','Expert']
 const scales=[.62,1,1.65]
 let pref={mode:0,level:true,heavy:true,invulnerable:false,training:false}
 try{
  const saved=JSON.parse(localStorage.getItem('perigee.flight13')||'{}')
  if([0,1,2].includes(saved.mode))pref.mode=saved.mode
  for(const key of ['heavy','level','invulnerable','training'])if(typeof saved[key]==='boolean')pref[key]=saved[key]
 }catch{}
 let hp=100,plate=100,last=-100,recent=-100,blockCount=0,warning='',pulse=null,next=0,recover=false
 const maxArmor=()=>pref.heavy?120:50
 function hit(q,amount,type){
  last=q.time
  if(pref.invulnerable){warning='IMMUNE';return}
  const power=amount*scales[pref.mode]
  const absorb=Math.min(plate*maxArmor()/100,power*(pref.heavy?.81:.52))
  plate=Math.max(0,plate-100*absorb/maxArmor())
  const lost=Math.max(1,Math.round(power-absorb))
  hp=Math.max(0,hp-lost)
  warning=type+'  −'+lost+' HULL'
  if(!hp){
   recover=true
   returnHome(q,true)
  }
 }
 function repair(){
  hp=plate=100;recover=false;pulse=null;last=recent=-100;blockCount=0;warning=''
 }
 function configure(key,value){
  pref[key]=value
  if(!pref.training){pulse=null;next=0}
  try{localStorage.setItem('perigee.flight13',JSON.stringify(pref))}catch{}
 }
 function advance(q,dt){
  if(q.landingPlan)return
  if(q.departure){checkLaunch(q);return}
  if(q.body===0&&q.h<95&&(q.v>.05||Math.abs(q.turnPulse)>.02||Math.abs(q.bank)>.05)){
   const contact=forge.shipImpact(q)
   if(contact){
    if(q.time-recent>.9||q.time<recent)blockCount=0
    blockCount+=contact.broken;recent=q.time
    if(q.time-last>.29||q.time<last){
     const soft=contact.material===12||contact.material===13
     hit(q,Math.min(94,13+q.v*1.34)*(soft?.55:1),'IMPACT')
     if(!pref.invulnerable&&!q.homing){
      q.vel=mul(q.vel,.62);q.v*=.62
     }
    }
   }
  }
  if(q.homing||q.auto||q.launch||q.coast||!pref.training||q.h<3||q.h>3500||q.body!==0){
   pulse=null;next=q.time+3;return
  }
  // Optional solo training drone. Each visible pulse flies toward the position
  // occupied when the warning began. Moving off that point dodges the hit.
  if(!next||next>q.time+16)next=q.time+3
  if(!pulse&&q.time>=next){
   const [x,y]=alpine.local(q),z=q.h+alpine.height(q)+1.81
   pulse={x,y,z,yaw:q.yaw,t:q.time,duration:[2.5,1.95,1.4][pref.mode]}
  }
  if(pulse&&q.time>=pulse.t+pulse.duration){
   const [x,y]=alpine.local(q)
   if(Math.hypot(x-pulse.x,y-pulse.y,q.h+alpine.height(q)+1.81-pulse.z)<4.6)hit(q,26,'PULSE')
   else{warning='DODGED';last=q.time}
   pulse=null;next=q.time+[7,5,3][pref.mode]
  }
 }
 function hold(q,message){
  q.launchHold=true;q.free=false;
  q.landingPlan=q.departure=null;q.auto=q.fast=q.precision=q.launch=q.coast=false
  q.riseTo=q.v=q.bank=q.pitch=q.turnPulse=q.thrust=0;q.vel=[0,0,0]
  q.homing=null
  if(typeof notify==='function')notify(message,'warning')
  return false
 }
 function launchClear(q){
  if(q.body!==0)return true
  q.departure={last:q.h,rev:-1}
  q.pitch=q.bank=q.turnPulse=0;q.levelFlight=true
  return true
 }
 function checkLaunch(q){
  if(q.body!==0||q.h>=110){q.departure=null;return true}
  const a=q.departure
  if(!a)return true
  // Skip the sweep if already proven clear for this vertical column.
  if(a.rev!==forge.revision()||a.yaw!==q.yaw||a.lat!==q.lat||a.lon!==q.lon){
   a.yaw=q.yaw;a.lat=q.lat;a.lon=q.lon;a.rev=forge.revision()
   a.clear=forge.landingClear(q)
  }
  if(!a.clear){
   const n=forge.breakThrough(q,Math.max(0,Math.min(a.last,q.h)-.04),q.h+.14)
   if(n){blockCount=(q.time-recent<.9?blockCount:0)+n;recent=q.time;a.rev=-1}
  }
  a.last=q.h
  return true
 }
 function safeLand(q,dt){
  if(!q.landingPlan){
   const dest=forge.landingSite(q)
   const reason=q.obstacle
   if(!dest){
    const why=reason.above?'Move into open air and press L':('No clear pad within '+reason.range+' m · Y for Home or move and press L')
    return hold(q,'Cannot land · '+reason.label+' '+reason.dist+' m from center · '+why)
   }
   const distance=surfaceDelta(q,dest.lat,dest.lon)[2]
   const detour=distance>.1
   q.landingPlan={rev:forge.revision(),lat:q.lat,lon:q.lon,toLat:dest.lat,toLon:dest.lon,yaw:q.yaw,
    h:q.h,t:0,high:detour?Math.max(112,q.h):q.h,climb:detour?Math.max(0,112-q.h)/30:0,distance,travel:detour?1+Math.min(14,distance/14):0}
   q.v=q.bank=q.pitch=q.turnPulse=q.thrust=0;q.vel=[0,0,0];q.precision=true;q.levelFlight=true
   notify(detour?reason.label+' '+reason.dist+' m from center · Clear pad '+Math.round(distance)+' m away · L cancels':'Landing in place · Path clear','approach')
  }
  const a=q.landingPlan
  if(a.rev!==forge.revision()){
   if(!forge.landingClear({...q,lat:a.toLat,lon:a.toLon})||!forge.padClear(q,q.h))
    return hold(q,'Landing stopped · Path changed, hovering. Press L to retry')
   a.rev=forge.revision()
  }
  a.t+=dt
  const prev=q.pos
  if(a.t<a.climb+a.travel){
   const u=smooth(a.climb,a.climb+a.travel,a.t)
   const alt=a.climb?mix(a.h,a.high,smooth(0,a.climb,a.t)):a.high
   setGeo(q,mix(a.lat,a.toLat,u),a.lon+Math.atan2(Math.sin(a.toLon-a.lon),Math.cos(a.toLon-a.lon))*u,a.yaw,alt)
  }else{
   const rate=Math.min(38,1.1+q.h*1.4)
   setGeo(q,a.toLat,a.toLon,a.yaw,Math.max(0,q.h-rate*dt))
  }
  q.vel=mul(add(q.pos,prev,-1),1/dt);q.v=length3(q.vel)
  if(q.h<=0&&a.t>=a.climb+a.travel)touchDown(q)
 }
 function landingPad(){
  const pad=home().ship
  const test={...home(),walk:false,yaw:pad.yaw,lat:pad.lat,lon:pad.lon}
  if(forge.padClear(test))return test
  for(const [x,y] of [[0,-2],[13,-3],[-13,-3],[0,63],[48,0],[-48,0],[0,-60],[62,0]]){
   setGeo(test,HOME_LAT,HOME_LON,pad.yaw,0);displace(test,x,y)
   if(forge.padClear(test))return test
  }
  return null
 }
 function returnHome(q,emergency=false){
  if(q.trip||q.walk||q.homing)return
  if(q.body!==0&&!depart(q,0))return
  if(typeof clearNotice==='function')clearNotice()
  q.landed=q.coast=q.auto=q.fast=q.launch=q.precision=false
  q.orbitYaw=q.orbitPitch=q.lookTilt=q.riseTo=0
  q.departure=q.landingPlan=null;q.homing={emergency}
  pulse=null
  if(typeof keys!=='undefined'){keys={};drag=null;joyX=joyY=0}
 }
 function cancel(q){
  if(!q.homing||recover||q.trip)return
  q.homing=null;q.v=q.pitch=q.bank=q.thrust=0;q.vel=[0,0,0]
 }
 function navigate(q,dt){
  const route=q.homing
  q.time+=dt
  if(route.t===undefined){
   const dest=landingPad()
   if(!dest)return hold(q,'Home pads obstructed · Clear a landing site first')
   if(q.h<110&&!forge.padClear(q,q.h)&&!route.emergency)return hold(q,'Home flight blocked · Move clear of the structure')
   const distance=surfaceDelta(q,dest.lat,dest.lon)[2]
   route.rev=forge.revision()
   const lon=Math.atan2(Math.sin(dest.lon-q.lon),Math.cos(dest.lon-q.lon))
   const turn=Math.atan2(Math.sin(dest.yaw-q.yaw),Math.cos(dest.yaw-q.yaw))
   const high=Math.max(q.h,Math.min(500000,112+.13*distance))
   route.distance=distance
   Object.assign(route,{dest,t:0,h:q.h,lat:q.lat,lon:q.lon,delta:lon,yaw:q.yaw,turn,high,
    climb:high>q.h?2+Math.log1p((high-q.h)/300)*.42:0,travel:Math.min(8,1.8+Math.log1p(distance)*.38),land:4+Math.log1p(high/150)*.84})
  }
  if(route.rev!==forge.revision()){
   if(!forge.padClear(route.dest)||!forge.padClear(q,q.h))return hold(q,'Home approach blocked · Hovering')
   route.rev=forge.revision()
  }
  route.t+=dt
  const {dest,t,h,lat,lon,delta,yaw,turn,high,climb,travel,land}=route
  const ease=x=>{x=sat(x);return x*x*x*(10+x*(6*x-15))}
  const u=ease((t-climb)/travel),down=ease((t-climb-travel)/land)
  const up=climb?ease(t/climb):1
  // Bounded acceleration at both joins. Blend the high arc into a slow
  // flare, without the logarithmic dive's initial altitude collapse.
  const fall=1-down
  const alt=down?high*fall*mix(1,fall,smooth(120,4000,high)):mix(h,high,up)
  route.stage=t<climb?'CLIMB':t<climb+travel?'TRANSIT':alt>55?'DESCENT':'TOUCHDOWN'
  route.left=Math.ceil(Math.max(0,climb+travel+land-t))
  const old=q.pos
  setGeo(q,mix(lat,dest.lat,u),lon+delta*u,yaw+turn*u,alt)
  q.vel=mul(add(q.pos,old,-1),1/dt);q.v=length3(q.vel)
  q.bank*=Math.exp(-dt*6);q.pitch=mix(q.pitch,.32*(1-down),1-Math.exp(-dt*4))
  q.thrust=.38*(1-down);route.progress=t/(climb+travel+land)
  if(down>=1){
   setGeo(q,dest.lat,dest.lon,dest.yaw,0)
   touchDown(q);q.homing=null;repair();q.docked=true
  }
 }
 function drone(p){
  if(!pulse||s.walk||s.trip||s.landed||s.body!==0)return
  const [x,y]=alpine.local(p),z=alpine.height(p)+p.h
  const t=sat((p.time-pulse.t)/pulse.duration),k=1-sat((t-.34)/.66)
  const dx=pulse.x-x,dy=pulse.y-y,dz=pulse.z-z
  const a=pulse.yaw+.20,f=38*Math.sin(a),g=38*Math.cos(a)
  const target=pointInView(p,dx+f,dy+g,dz+7)
  ctx.save()
  if(target){
   const [u,v,r]=target
   ctx.save();ctx.translate(u,v);ctx.scale(r,r)
   ctx.shadowColor='#ff482f';ctx.shadowBlur=16;ctx.strokeStyle='#ff9670';ctx.lineWidth=.1
   ctx.fillStyle='#23344e'
   ctx.beginPath();ctx.moveTo(-1.7,-.47);ctx.lineTo(-.45,-.25);ctx.lineTo(0,-.64);ctx.lineTo(.45,-.25);ctx.lineTo(1.7,-.47);ctx.lineTo(0,.76);ctx.closePath();ctx.fill();ctx.stroke()
   ctx.fillStyle='#fff5ca';ctx.beginPath();ctx.arc(0,0,.21,0,TAU);ctx.fill();ctx.restore()
  }
  const shot=pointInView(p,dx+f*k,dy+g*k,dz+7*k)
  if(shot){
   ctx.beginPath();ctx.fillStyle='#ffdbc8';ctx.shadowColor='#ff3300';ctx.shadowBlur=18
   ctx.arc(shot[0],shot[1],Math.min(65,shot[2]*(.14+.32*t)),0,TAU);ctx.fill()
  }
  ctx.restore()
 }
 function draw(p){
  drone(p)
  const t=s.time-last
  if(t<0||t>.45||s.walk||warning==='DODGED')return
  const edge=ctx.createRadialGradient(W/2,H/2,H*.21,W/2,H/2,Math.hypot(W,H)*.5)
  edge.addColorStop(0,'transparent');edge.addColorStop(1,pref.invulnerable?'#52eaff':'#ff4f25')
  ctx.save();ctx.globalAlpha=.80*(1-t/.45)**2;ctx.fillStyle=edge;ctx.fillRect(0,0,W,H);ctx.restore()
 }
 function display(){
  const foot=s.walk,route=s.homing
  $('condition').hidden=foot
  $('goHome').hidden=foot||!!s.trip
  $('goHome').disabled=!!route
  $('deckStatus').textContent=pref.invulnerable?'INVINCIBLE':modes[pref.mode].toUpperCase()+(pref.level?' · ASSIST':' · MANUAL')
  for(const [name,value] of [['hull',hp],['armor',plate]]){
   $(name+'Value').textContent=Math.ceil(value)+'%'
   $(name+'Bar').style.width=value+'%'
  }
  $('condition').classList.toggle('critical',hp<=30)
  const active=s.time-last<1.65&&s.time>=last
  const impact=s.time-recent<2.65&&s.time>=recent
  $('damage').textContent=route?(recover?'DISABLED · RECOVERY':'RETURNING HOME'):pulse?'DRONE · MOVE TO EVADE':(active?warning:'')+(impact?(active?' · ':'')+blockCount+' BLOCKS':'')
  if(route&&!s.trip){
   $('zone').textContent='Returning'
   $('auto').hidden=$('climb').hidden=true
   $('route').textContent='HOME · '+(route.stage||'PLANNING')+' · '+Math.floor((route.progress||0)*100)+'%'+(route.left?' · '+route.left+'s':'')
  }else $('auto').hidden=false
  if(panel==='hangar')refresh()
 }
 function refresh(){
  for(const b of $('levels').children)b.setAttribute('aria-pressed',String(+b.value===pref.mode))
  $('difficultyNote').textContent=['Relaxed flight · 62% damage','Standard flight · 100% damage','High stakes · 165% damage'][pref.mode]
  for(const k of ['level','heavy','invulnerable','training'])$(k).setAttribute('aria-checked',String(pref[k]))
  $('deckHome').disabled=s.walk||!!s.trip||!!s.homing
  $('deckHome').textContent=s.walk?'Board your ship to fly home':s.homing?'Returning to Pinecrest':'Land at Pinecrest & repair'
  $('repair').disabled=!s.landed||hp===100&&plate===100
  $('repair').textContent=s.landed?'Repair ship':'Land to repair'
 }
 return {launchClear,checkLaunch,safeLand,get settings(){return pref},get condition(){return {hp,plate,recover}},advance,hit,repair,configure,returnHome,cancel,navigate,display,draw,refresh}
})()
function dockAtHome(){
 if(s.trip||s.homing)return
 if(s.walk){notify('Board your ship first · E');return}
 if((s.body!==0||s.h>900)&&waitForMaps(dockAtHome))return
 openPanel('');firstPerson=false;flightDeck.returnHome(s);displays()
}
function bindShip(){
 $('shipPanel').onclick=()=>togglePanel('hangar')
 $('condition').onclick=$('shipPanel').onclick
 $('goHome').onclick=$('deckHome').onclick=dockAtHome
 $('repair').onclick=()=>{if(s.landed){flightDeck.repair();flightDeck.refresh();notify('Ship repaired')}}
 for(const button of $('levels').children)button.onclick=()=>{
  flightDeck.configure('mode',Number(button.value));flightDeck.refresh()
 }
 for(const k of ['level','heavy','invulnerable','training'])$(k).onclick=()=>{
  flightDeck.configure(k,!flightDeck.settings[k]);flightDeck.refresh()
 }
 Object.assign(handlers,{KeyI:$('shipPanel').onclick,Home:dockAtHome,KeyY:dockAtHome,KeyZ:()=>{if(!s.walk&&!s.trip&&s.body===0)forge.undo(true)}})
}
bindShip()
