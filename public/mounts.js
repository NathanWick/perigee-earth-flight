// Getting on things. This file knows no kinds. things.js says what can be
// mounted and where its places are, and everything here follows from that:
// climbing on, moving along with it, looking around, changing place and
// getting off. Nothing is stored. A mount uses the same slot as holding on to
// a Titan's hand, s.climb, so every system that waits for free hands waits here too.
globalThis.mounts=(()=>{
 const turn=a=>Math.atan2(Math.sin(a),Math.cos(a))
 const onEarth=q=>(q.body||0)===(globalThis.groundId||0)
 const free=()=>s.walk&&onEarth(s)&&!s.rover&&!s.riding&&!s.climb&&!s.trip&&!s.exitHop&&!s.skydive&&
  !(typeof fieldcraft!=='undefined'&&(fieldcraft.placing||fieldcraft.binding||fieldcraft.joining||fieldcraft.seated))
 const mount=()=>s.climb?.mount||null
 const place=(x,y)=>setGeo(s,HOME_LAT+y/R,HOME_LON+x/(R*Math.cos(HOME_LAT)),s.yaw,0)
 const eye=()=>{
  const [x,y]=alpine.local(s)
  return [x,y,alpine.height(s)+1.72+(s.jump||0)-(s.crouch||0)]
 }
 // The nearest thing under the crosshair. `any` includes what already has
 // another use for the same button, such as a person or a parked truck.
 function target(any=false){
  if(typeof things==='undefined')return null
  // Already standing on it: no need to aim.
  if(s.climb&&!s.climb.mount)return things.hosts(false).find(o=>o.on)||null
  // Only what floats can be boarded out of the water.
  if(!free())return null
  const [x,y]=alpine.local(s),list=[]
  const hosts=things.hosts(any).filter(o=>!s.swim||o.wet),deck=hosts.find(o=>o.steers&&o.on)
  if(deck)return deck
  hosts.forEach((o,i)=>{
   if(Math.hypot(o.x-x,o.y-y)<=o.reach+o.r)list.push({o,key:o.kind+(o.id??i),x:o.x,y:o.y,z:o.z,h:o.h,r:o.r,...o.steers&&{hull:o.hull},open:true})
  })
  return (list.length?aiming.pick('mount',aiming.line(),list)?.o:null)||(any&&!s.swim?things.solid():null)
 }
 const seats=m=>things.seats(m.kind,m.o,m.held?s:null)
 function on(o){
  if(!o||!o.on&&!free()||s.swim&&!o.wet)return false
  const animal=things.beast(o.kind,o)
  if(animal){companions.ride(animal);return !!s.riding}
  const m={kind:o.kind,o,name:o.name,seat:0,from:null},list=seats(m)
  if(!list.length)return false
  m.stood=s.climb;s.climb={mount:m,hand:true,eye:1.72,yaw:0}
  Object.assign(s,{wings:false,gliding:false,falling:false,scoped:false,ducking:false,swim:false,crouch:0,skid:0,jump:0,jv:0,east:0,north:0,v:0,dive:0})
  s.feet=at0[2]
  move(m,list[0]);m.face=list[0].yaw
  m.reins=things.reins(o.kind,o)
  if(m.reins){m.third=!!s.third;s.third=true;s.tilt=.1}
  tell(m,list)
  return true
 }
 // What a rider's buttons make a thing do that can be steered, and what each
 // is called. A kind that has no fists brings `words` of its own.
 const plain={move:'walk',hammer:'fist',sweep:'sweep',stomp:'stomp',both:'both fists'}
 const words=()=>({...plain,...mount()?.reins?.words})
 const strikes={Space:'stomp',KeyF:'sweep',Backquote:'both'}
 const strike=kind=>{const r=mount()?.reins;if(r&&words()[kind])r.strike(kind);return !!r}
 let at0=[0,0,0]
 // Leave from where the body is now and arrive wherever the place has got to.
 function move(m,seat){
  const [x,y]=alpine.local(s),z=s.feet
  const d=Math.hypot(seat.at[0]-x,seat.at[1]-y,seat.at[2]-z)
  m.from={x,y,z,t:0,length:Math.min(2.8,.45+.16*Math.sqrt(d)),rise:Math.min(70,.5+.16*d),eye:s.climb.eye}
 }
 function tell(m,list){
  const pads=typeof pad!=='undefined'&&pad.using,more=list.length>1
  const keys=pads?pad.legend('Y off · A jump · ← camera'+(more?' · RT next spot':'')):
   typeof mobileDisplay!=='undefined'&&mobileDisplay?'Jump to get off':'Y off · Space jump · V camera'+(more?' · ` next spot':'')
  if(m.reins){
   const w=words(),off=globalThis.games?.offKey?.()||'Y'
   // A kind without fists only names what it has.
   if(!w.hammer)return notify(m.name+' · '+(pads?pad.legend(`L ${w.move}`)+' · '+(off==='Y'?pad.legend('Y'):off)+' off':typeof mobileDisplay!=='undefined'&&mobileDisplay?`Stick to ${w.move}`:`WASD ${w.move} · V camera · ${off} off`))
   return notify('You are '+m.name+' · '+(pads?pad.legend(`L ${w.move} · RT ${w.hammer} · LT ${w.sweep} · A ${w.stomp} · Y off`):
    typeof mobileDisplay!=='undefined'&&mobileDisplay?`Stick to ${w.move} · Tap to ${w.hammer==='fist'?'strike':w.hammer} · Jump to ${w.stomp}`:`WASD ${w.move} · Click ${w.hammer} · Space ${w.stomp} · ${off} off`))
  }
  notify(m.name+(more?' · '+list[m.seat%list.length].name:'')+' · '+keys)
 }
 function press(any=false){
  if(mount()){off();return true}
  const o=target(any)
  return !!o&&!o.far&&take(o)
 }
 function take(o){
  at0=eye();at0[2]-=1.72-(s.crouch||0)
  return on(o)
 }
 function next(){
  const m=mount(),list=m&&seats(m)
  if(!list||list.length<2||m.from)return
  m.seat=(m.seat+1)%list.length
  move(m,list[m.seat]);tell(m,list)
 }
 // Step down beside something low. From a height, fall like anybody else.
 function off(jump=false){
  const m=mount()
  if(!m)return false
  const z=s.feet+(m.reins?.rise||0),o=m.o,mesh=alpine.hydro()
  if(m.reins){m.reins.off();s.third=m.third}
  s.climb=null;s.feet=undefined;s.east=s.north=s.v=0;s.jv=jump?jumpSpeed:0
  // Something as big as a hill is a place to stand on, even without its reins.
  if(!jump&&m.reins?.perch?.(m.stood)){s.feet=z;if(typeof trail!=='undefined')trail.refreshBelt?.();return true}
  if(!jump&&o.r<4&&z-(o.z??z)<4.5&&mesh?.footing){
   const [x,y]=alpine.local(s),base=o.z??z
   for(const a of [1.57,-1.57,3.14,0,.8,-.8,2.4,-2.4]){
    const d=o.r+.7,u=o.x+d*Math.sin(s.yaw+a),v=o.y+d*Math.cos(s.yaw+a),floor=mesh.footing(u,v,base+1.1)
    if(Math.abs(floor-base)>1.2||mesh.ceiling(u,v,floor)<floor+1.9||mesh.solidHit?.(u,v,floor,.42,1)||mesh.torchSolid?.(u,v,floor+.9))continue
    if(Math.hypot(u-x,v-y)>7)continue
    place(u,v)
    if(Math.abs(alpine.height(s)-floor)>.05)s.feet=floor
    break
   }
  }
  s.jump=Math.max(0,z-alpine.height(s));s.falling=s.jump>.02&&!jump
  if(s.jump<.7&&!jump){s.jump=0;s.falling=false}
  // From this high the suit takes over instead of a fall.
  if(s.jump>60){Object.assign(s,{wings:true,falling:false,gliding:false,landLatch:false,jv:0})}
  if(typeof trail!=='undefined')trail.refreshBelt?.()
  return true
 }
 function ride(dt,input){
  const m=mount()
  if(!m)return false
  s.yaw=turn(s.yaw+(input.look||0)*dt*2)
  s.tilt=Math.max(-1.4,Math.min(1.5,(s.tilt||0)+(input.vertical||0)*dt*1.6))
  m.held=!m.from
  const list=onEarth(s)&&!s.trip?seats(m):[]
  // It went away, died or was blown up.
  if(!list.length){off();return true}
  m.more=list.length>1
  const seat=list[m.seat%list.length],[x,y,z]=seat.at,want=seat.stand?1.72:.98
  // A turning mount carries its passenger's view with it.
  if(m.reins&&!m.reins.steer(dt,m.from?{}:input)){off();return true}
  if(seat.yaw!=null&&!m.reins){
   if(m.at===m.seat&&m.yaw!=null)s.yaw=turn(s.yaw+turn(seat.yaw-m.yaw))
   m.yaw=seat.yaw;m.at=m.seat
  }
  const a=m.from
  if(a){
   a.t+=dt
   const u=Math.min(1,a.t/a.length),k=u*u*(3-2*u)
   // Look the way the mount faces, unless the player is looking around.
   if(m.face!=null){
    if(input.look||input.vertical)m.face=null
    else{const e=1-Math.exp(-dt*3.5);s.yaw=turn(s.yaw+e*turn(seat.yaw-s.yaw));s.tilt=mix(s.tilt,.14,e)}
   }
   place(mix(a.x,x,k),mix(a.y,y,k))
   s.feet=mix(a.z,z,k)+4*a.rise*u*(1-u);s.climb.eye=mix(a.eye,want,k)
   m.settle=sat((u-.6)/.4)
   if(u>=1)m.from=null
  }else{
   place(x,y);s.feet=z;s.climb.eye=want;m.settle=1
  }
  s.jump=s.jv=s.v=s.east=s.north=0
  return true
 }
 function key(k){
  if(!mount()){
   if(k==='KeyY'&&!(typeof facingShip==='function'&&facingShip(s)))return press()
   return false
  }
  if(k==='KeyY')off()
  // One that flies climbs and sinks for as long as the key is down.
  else if(mount().reins?.flies&&(k==='Space'||k==='KeyC'))keys[k]=true
  else if(mount().reins&&words()[strikes[k]])strike(strikes[k])
  else if(mount().reins&&k==='KeyR')mount().reins.call()
  else if(k==='Space')off(true)
  else if(k==='Backquote')next()
  else return false
  return true
 }
 // Driving has the same places as a passenger. The camera button goes round
 // chase, driver, and then each place on the vehicle.
 function camera(){
  const b=s.rover
  if(!b||b.sub||typeof things==='undefined')return false
  const list=things.seats('vehicle',{rig:s})
  if(s.third){s.third=false;b.lens=null}
  else{
   const n=b.lens==null?0:b.lens+1
   if(n<list.length)b.lens=n
   else{s.third=true;b.lens=null}
  }
  notify(s.third?'Third person':b.lens==null?'First person':list[b.lens].name+' camera')
  return true
 }
 // Where that lens is, from the driver's eye.
 function lens(p,eyeHeight){
  const driven=mount()?.reins
  if(driven)return driven.lens(p,s.third,eyeHeight)
  const b=s.rover
  if(!b||s.third||b.lens==null)return null
  const q=things.seats('vehicle',{rig:s})[b.lens]
  if(!q)return null
  const [x,y]=alpine.local(p)
  return [q.at[0]-x,q.at[1]-y,q.at[2]+q.lens-eyeHeight]
 }
 // What else the thing under the crosshair does when asked. The prompt that
 // names it (trail.js) says which thing that is.
 let shown=null
 function ask(){
  if(!shown?.ask||mount())return false
  shown.ask.do();return true
 }
 return {target,ask,words,take,show(o){shown=o||null},strike,get driving(){return !!mount()?.reins},speed:()=>mount()?.reins?.speed?.(),get flies(){return !!mount()?.reins?.flies},press,off,next,ride,key,camera,lens,get more(){return !!mount()?.more},get active(){return !!mount()},get name(){return mount()?.name||''},
  get rig(){const m=mount();return m&&!m.stand?{width:.3,settle:m.settle||0}:null}}
})()
