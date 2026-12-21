// First choose a ground target, then move the same map to a lookout.
// Only start the clock once the player's arrival transition has finished.
globalThis.worldEvents=(()=>{
 const names=['Meteor','Nuclear burst','Volcano','Forest fire','Tsunami','Tornado','Earthquake']
 const hint=['Crater · Water impacts send out a wave','Flash · Shock front · Crater','Raise a volcanic cone','Spread scorch across dry ground','Push existing water outward','Moving wind funnel','Tremor through the ground']
 const panel=$('eventSetup'),live=$('eventLive')
 let selected=0,target=null,queued=null,event=null,power=3,speed=1,realEntry=false,harm=false,focus=0
 const labels=['eventName','eventForce','eventSpeed','eventHarm','eventWatch']
 const radius=()=>[0,45,75,110,165,220][power]
 const distance=(x,y,t)=>Math.hypot(t.x-x,t.y-y)
 const status=()=>[names[selected], 'Level '+power, speed===1?(selected===0&&!realEntry?'Cinematic':'Real time'):speed+'× faster', harm?'Damage on':'Safe']
 function show(){
  status().forEach((label,i)=>{
   const b=$(labels[i]);b.textContent=label;b.hidden=!!target
  })
  labels.forEach((id,i)=>$(id).classList.toggle('chosen',focus===i))
  $('eventBack').hidden=$('eventNext').hidden=!!target
  $('eventEnd').hidden=!event
  $('eventWatch').textContent=target?'Watch from here':event?'Replace event':'Set target'
  $('eventCancel').hidden=!target
  $('eventHint').textContent=target?'Pan to your lookout':hint[selected]
 }
 function setup(enabled){
  panel.hidden=!enabled;target=null;focus=0
  if(enabled)show()
 }
 function adjust(i,d){
  if(target)return
  if(i===0){selected=(selected+d+names.length)%names.length;realEntry=false}
  if(i===1)power=(power+d+4)%5+1
  if(i===2){
   const n=selected===0?4:3,mode=((realEntry?3:Math.log2(speed))+d+n)%n
   realEntry=mode===3;speed=realEntry?1:2**mode
  }
  if(i===3)harm=!harm
  show()
 }
 for(let i=0;i<4;i++)$(labels[i]).onclick=()=>adjust(i,1)
 $('eventBack').onclick=()=>adjust(0,-1)
 $('eventNext').onclick=()=>adjust(0,1)
 $('eventEnd').onclick=$('eventStop').onclick=()=>{stop();show()}
 $('eventCancel').onclick=()=>{target=null;focus=0;show()}
 function pick([x,y],say,descend){
  // The lookout freezes while navigating the map. A new valid site
  // replaces that shot. Committed terrain and water keep their history.
  if(target){
   queued=target;target=null;descend();return
  }
  const m=alpine.hydro(),kind=selected+1,z=m.terrainLevel(x,y),water=m.waterDepth(x,y)
  if(kind===5&&water<.3)return say('Aim at open water')
  if(kind===4&&(water>.03||s.rain>.25))return say('Choose dry land in fair weather')
  if(event)stop()
  target={kind,x,y,z,water,r:radius(),power,speed,harm,realEntry}
  focus=4;show()
 }
 function pad(edge,activate){
  if(edge[3]&&event){$('eventEnd').onclick();return true}
  if(edge[1]&&target){$('eventCancel').onclick();return true}
  if(edge[0]){activate();return true}
  if(target)return !!(edge[12]||edge[13]||edge[14]||edge[15])
  if(edge[14]||edge[15]){focus=0;adjust(0,edge[14]?-1:1);return true}
  if(edge[12]||edge[13]){focus=1;power=Math.max(1,Math.min(5,power+(edge[12]?1:-1)));show();return true}
  if(edge[2]||edge[10]){focus=edge[2]?2:3;adjust(focus,1);return true}
  return false
 }
 // Share the actual tracked camera angles, including meteor lead, with
 // the planning preview. Positive tilt is down in the walking camera.
 function aimAt(east,north,high,d,offsetRange){
  const lead=Math.min(.32,offsetRange/Math.max(20,d)*.24)
  return [Math.atan2(east,north)-lead,Math.max(-1.4,Math.min(1.4,-Math.atan2(high,Math.max(4,Math.hypot(east,north)))+lead*.55))]
 }
 function lookout(q,x,y,range){
  const heading=Math.atan2(q.x-x,q.y-y),a=heading+1.92
  const dx=Math.sin(a)*Math.cos(.51),dy=Math.cos(a)*Math.cos(.51),dz=Math.sin(.51)
  const high=q.z+dz*range+(q.kind===6?28:0)-alpine.hydro().terrainLevel(x,y)-1.72
  return {direction:[dx,dy,dz],angles:aimAt(q.x+dx*range-x,q.y+dy*range-y,high,distance(x,y,q),range)}
 }
 function marker(project,x,y){
  if(!target||panel.hidden)return
  const {kind,r}=target,d=distance(x,y,target),p=project(target.x,target.y)
  $('eventHint').textContent=names[kind-1]+' · '+Math.round(d)+' m away · '+(d>48*(2+power)&&kind===5?'Move closer for waves':d<r?'Inside target':'Lookout')
  const start=project(x,y,1.72)
  if(!start)return
  const range=kind===1?110000:0
  const [yaw,pitch]=lookout(target,x,y,range).angles
  const deg=180/Math.PI,az=Math.round(360+yaw*deg)%360
  $('eventHint').textContent+=' · '+(kind===1?'First look ':'Facing ')+az+'° '+(pitch<0?'↑':'↓')+Math.round(Math.abs(pitch)*deg)+'°'
  // Project the corners of the observer's frustum into the map. The
  // gold line is the eventual target, cyan is the initial view.
  const len=Math.min(32000,Math.max(1,145/Math.max(.00001,start[2])))
  const z=alpine.hydro().terrainLevel(x,y)+1.72,half=.6175*(s.lens||1)
  const ray=(side,rise)=>{
   const run=(Math.cos(pitch)+rise*Math.sin(pitch))*len
   const u=x+run*Math.sin(yaw)+side*len*Math.cos(yaw),v=y+run*Math.cos(yaw)-side*len*Math.sin(yaw)
   const altitude=z+len*(-Math.sin(pitch)+rise*Math.cos(pitch))
   return project(u,v,altitude-alpine.hydro().terrainLevel(u,v))
  }
  const w=half*W/H,corners=[ray(-w,half),ray(w,half),ray(w,-half),ray(-w,-half)]
  const center=ray(0,0)
  ctx.save()
  ctx.lineWidth=1.35;ctx.strokeStyle='#89f6e3ac';ctx.fillStyle='#57fbd411'
  for(let i=0;i<4;i++){
   const a=corners[i],b=corners[(i+1)%4]
   if(!a||!b)continue
   ctx.beginPath();ctx.moveTo(start[0],start[1]);ctx.lineTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.closePath();ctx.fill();ctx.stroke()
  }
  if(center){
   ctx.beginPath();ctx.moveTo(start[0],start[1]);ctx.lineTo(center[0],center[1]);ctx.strokeStyle='#bbfff5';ctx.stroke()
   ctx.beginPath();ctx.arc(center[0],center[1],4,0,2*Math.PI);ctx.fillStyle='#bbfff5';ctx.fill()
  }
  ctx.restore()
  if(!p)return
  ctx.save()
  ctx.lineWidth=2;ctx.strokeStyle='#ffd78c';ctx.fillStyle='#ff982b28'
  ctx.beginPath();ctx.arc(p[0],p[1],Math.max(6,r*p[2]),0,Math.PI*2);ctx.fill();ctx.stroke()
  ctx.setLineDash([6,6]);ctx.beginPath();ctx.moveTo(p[0],p[1]);ctx.lineTo(start[0],start[1]);ctx.stroke();ctx.restore()
 }
 function arrival(){
  if(!queued)return
  const q=event=queued;queued=null
  const [x,y]=alpine.local(s)
  q.actor=s;q.aim=true;q.heading=Math.atan2(q.x-x,q.y-y)
  // An oblique entry crosses the field of view. Cinematic playback
  // spends more of its 12 seconds near the observer, where parallax
  // is visible. Real time retains the original 17 km/s entry speed.
  q.direction=lookout(q,x,y,0).direction
  q.scale=Math.max(35,Math.min(6000,distance(x,y,q)*.42))
  q.time=q.kind===1?-(q.realEntry?110000/17000:12):-2.5
  s.third=false;s.yaw=q.heading;s.tilt=-.04;s.walkOrbit=0
  firstPerson=true
  live.hidden=false;step(s,0)
 }
 function stop(){
  queued=target=null
  if(!event)return
  const q=event
  q.time=100
  if(q.actor?.eventStorm)delete q.actor.eventStorm
  event=null;live.hidden=true
  alpine.hydro()?.eventPose?.(0,0,0,0,0,0,0,0,0)
 }
 function impact(q,m){
  const {x,y,kind,r,power,speed}=q
  if(kind===1||kind===2){
   if(!forge.godEdit(x,y,r,44))return false
   if(q.water>=.3)m.startSurge(x,y,power,speed)
  }
  if(kind===3&&!forge.godEdit(x,y,r,45))return false
  if(kind===5&&!m.startSurge(x,y,power,speed))return false
  if(kind===6)s.eventStorm={power,u:x,v:y}
  if(kind===7)motionFx.epicentre(x,y,power,q)
  return true
 }
 function step(actor,seconds){
  const q=event
  if(!q)return
  if(actor!==q.actor||actor.body||actor.trip||!actor.walk||room)return stop()
  const m=alpine.hydro(),[x,y]=alpine.local(actor)
  const dt=seconds*q.speed,prev=q.time,t=q.time+=dt
  const {kind,r,power}=q,d=distance(x,y,q)
  if(t>=0&&prev<0&&!impact(q,m)){stop();notify('Event needs a different site');return}
  if(t>=0&&kind===4){
   if(actor.rain>.25){stop();notify('Rain put the fire out');return}
   const band=Math.min(6,1+Math.floor(t/2))
   if(q.band!==band){
    q.band=band
    forge.godEdit(q.x,q.y,Math.round(r*band/6),48)
   }
  }
  // A storm crosses the selected point and continues through the valley.
  const sweep=kind===6?Math.max(0,t)*(4+power):0
  q.u=q.x-Math.sin(q.heading)*sweep;q.v=q.y-Math.cos(q.heading)*sweep
  if(kind===6&&actor.eventStorm)Object.assign(actor.eventStorm,{u:q.u,v:q.v})
  const toward=q.range=kind!==1||t>=0?0:q.realEntry?-t*17000:
   q.scale*Math.expm1(Math.log1p(110000/q.scale)*(-t/12))
  const [dx,dy,dz]=q.direction
  const east=q.u+dx*toward-x,north=q.v+dy*toward-y
  const high=q.z+dz*toward+(kind===6?28:kind===3?Math.min(1,Math.max(0,t))*r*.4:0)-alpine.height(actor)-1.72-actor.jump
  if(q.aim){
   // Any deliberate look input releases tracking immediately.
   if(q.yaw!=null&&(Math.abs(Math.sin((actor.yaw-q.yaw)/2))>.003||Math.abs(actor.tilt-q.pitch)>.006))q.aim=false
   else{
    // Frame the destination slightly ahead of the fireball. Lead
    // decays at contact so the view arrives at the crater with it.
    const [facing,tilt]=aimAt(east,north,high,d,kind===1?toward:0)
    const k=prev===t||kind===1?1:1-Math.exp(-12*dt),angle=facing-actor.yaw
    actor.yaw+=Math.atan2(Math.sin(angle),Math.cos(angle))*k
    actor.tilt+=(tilt-actor.tilt)*k
    actor.tilt=Math.max(-1.4,Math.min(1.4,actor.tilt))
    q.yaw=actor.yaw;q.pitch=actor.tilt
   }
  }
  if(t>1.2&&kind!==6)q.aim=false
  m.eventPose(kind,q.x,q.y,q.z,dx,dy,dz,r,t,toward,q.water)
  if(t>=d/343&&!q.heard){
   q.heard=true;trailSound(kind===5?'splash':'rumble',.91)
  }
  if(t>=0&&q.harm&&!q.hit){
   const delta=kind===6?Math.hypot(east,north):d
   const reach=kind===6?28+9*power:kind===4?r*Math.min(1,t/12):kind===7?1250:kind===2?3*r:r*1.8
   const exposed=kind===5?d<48*(2+power)&&actor.swim&&m.terrainLevel(x,y)>q.z+.12:
    delta<reach&&t>=delta/(kind===7?1500:kind===3?24:343)
   if(exposed){
    q.hit=true
    if(trail.eventHit(Math.ceil((kind===5?5:28)*power*Math.max(.15,1-delta/reach)),1,names[kind-1]))return stop()
   }
  }
  $('eventReadout').textContent=names[kind-1]+'  ·  '+(t<0?(-t).toFixed(1)+' s':Math.round(d)+' m')+'  ·  '+q.speed+'×'+(q.harm?'':'  ·  Safe')
  if(t>[0,28,28,18,16,28,24,22][kind])stop()
 }
 function draw(p){
  const q=event;if(!q||!p.walk)return
  const t=q.time
  if(q.kind!==1||t>1.3||p.mirror||!p.basis)return
  const [x,y]=alpine.local(p),[a,b,c]=q.direction
  const e=q.x-x,n=q.y-y,z=q.z-alpine.height(p)-p.h
  const at=d=>pointInView(p,e+a*d,n+b*d,z+c*d)
  const pos=at(q.range)
  if(!pos)return
  const [u,v,k]=pos
  if(u<-W||u>W*2||v<-H||v>H*2)return
  // Keep the luminous core behind intervening ridges. Short irregular
  // terrain intervals near the observer matter most at a low angle.
  const dx=e+a*q.range,dy=n+b*q.range,dz=z+c*q.range,dist=Math.hypot(dx,dy)
  const m=alpine.hydro(),eye=q.z-z
  if(m.terrainLevel)for(let i=3;i<dist-2&&i<6000;i=i*1.32+2){
   const f=i/dist
   if(m.terrainLevel(x+dx*f,y+dy*f)>eye+dz*f+1)return
  }
  ctx.save();ctx.globalCompositeOperation='lighter'
  function bloom(radius,color,strength){
   const g=ctx.createRadialGradient(u,v,0,u,v,radius)
   g.addColorStop(0,color);g.addColorStop(1,'rgba(255,112,34,0)')
   ctx.globalAlpha=strength;ctx.fillStyle=g;ctx.fillRect(u-radius,v-radius,2*radius,2*radius)
  }
  if(t<0){
   const r=Math.min(H*.12,H*.0035+q.r*k*.18)
   const flare=.72+.17*Math.sin(t*13)+.11*Math.cos(t*21)
   // Leave the wake in world space, including during manual camera turns.
   // The older end cools into two wind-sheared strands.
   const back=at(q.range+24000)
   if(back){
    const du=back[0]-u,dv=back[1]-v,len=Math.hypot(du,dv)
    if(len>1){
     ctx.save();ctx.translate(u,v);ctx.rotate(Math.atan2(dv,du))
     const heat=ctx.createLinearGradient(0,0,len,0)
     heat.addColorStop(0,'#fffde9');heat.addColorStop(.14,'#ffb968bd')
     heat.addColorStop(.58,'#dea88765');heat.addColorStop(1,'#cbc2ac00')
     ctx.lineCap='round';ctx.strokeStyle=heat
     for(let j=-1;j<=1;j++){
      ctx.globalAlpha=j===0?.82:.44
      ctx.lineWidth=Math.max(1,r*(j===0?1.18:.46))
      ctx.beginPath();ctx.moveTo(0,0)
      for(let i=1;i<=32;i++){
       const f=i/32
       ctx.lineTo(len*f,r*f*(j*2+.48*Math.sin(i*.7+t*.8)))
      }
      ctx.stroke()
     }
     ctx.restore()
    }
   }
   bloom(r*13,'#ff783d',.23*flare);bloom(r*4,'#ffae55',.68*flare)
   bloom(r*1.9,'#ffffec',1)
   ctx.globalAlpha=1;ctx.fillStyle='#fffef1';ctx.beginPath();ctx.arc(u,v,r*.8,0,Math.PI*2);ctx.fill()
  }else{
   const light=Math.exp(-t*4.5)
   bloom(H*1.55,'#ffdfac',light*.58)
   bloom(Math.min(H,H*.04+q.r*k*(.5+t*3)),'#fff1bf',Math.min(1,light*2))
  }
  ctx.restore()
 }
 return {options:()=>names.slice(),select(i){if(!target&&names[i]){selected=i;realEntry=false;show()}},setup,pad,pick,arrival,lookout,marker,draw,step,stop,get radius(){return radius()},get locked(){return !!target},get active(){return !!event}}
})()
