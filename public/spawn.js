// Temporary wildlife shares the same articulated rigs and hit test as pets.
// Only deliberate adoption writes to the companion save.
const spawnLife=(()=>{
 const animals=new Map(),lifetime=180,limit=48
 let mesh,pending
 const scale=t=>wildlife[t-27]?.[2]??[1,1.16,1.4,.75,1,1.25,.5,1.5,.98,.84,1,.16,1,1,1,1,1,1,1,1,1,.5,.9,.26,1,1,1.35][t]
 const clearance=t=>[13,14].includes(t)?4.1:family(t)==='Birds'?2.5:Math.max(1,1.6*scale(t))
 const radius=t=>Math.min(1.55,Math.max(.25,scale(t)*.58))
 const aquatic=t=>t===12||t===24||t>=27&&t<=58||t>=140||t===77
 // A walker that is already against a body may step over it.
 function findFloor(x,y,z,t,from){
  if(aquatic(t)&&mesh.waterDepth(x,y)<.42+.75*scale(t))return
  const h=mesh.footing(x,y,z+.85)
  if(Math.abs(h-z)>1.25||mesh.ceiling(x,y,h)-h<clearance(t))return
  const r=radius(t)
  if((from?mesh.petStep?.(from.x,from.y,x,y,h,r):mesh.petObstacle?.(x,y,h,r))||mesh.petTrunk?.(x,y,r)||!aquatic(t)&&mesh.petRock?.(x,y,Math.min(.49,.28*scale(t))))return
  for(const [a,b] of [[r,0],[-r,0],[0,r],[0,-r]]){
   const v=mesh.footing(x+a,y+b,h+.65)
   if(Math.abs(v-h)>.8||mesh.ceiling(x+a,y+b,v)-v<clearance(t))return
  }
  return h
 }
 function place(t,egg=false,preview=false){
  const reject=text=>preview?{error:text}:notify(text)
  if(egg&&pending)return
  if(!Number.isInteger(t)||!species[t])return
  if(globalThis.worldContent?.speciesEnabled?.(t)===false)return reject('Enable its wildlife pack first')
  if(!mesh||!s.walk||(s.body||0)!==(globalThis.groundId||0)||s.climb||s.trip||s.jump>32)return reject('Spawn on foot or fly lower than 32 m')
  const [x,y]=alpine.local(s),z=s.swim?alpine.line(s):alpine.height(s),k=scale(t)
  const size=family(t),tiny=size==='Bugs'||[94,96,97,98].includes(t)
  const aim=(1.72+s.jump-(s.crouch||0))/Math.tan(s.tilt)
  const d=egg&&s.tilt>.16?Math.max(2,Math.min(9,aim)):tiny?2.5:Math.max(3.6,2.85*k,[13,14].includes(t)?7:0)
  // Test the line of sight and the complete footprint before placing.
  for(const extra of aquatic(t)?[0,1.65,-.85,3.4,5,8,11,15,21]:[0,1.65,-.85,3.4,5])for(const angle of [0,-.28,.28,-.52,.52]){
   const yaw=s.yaw+angle,dist=d+extra
   const u=x+Math.sin(yaw)*dist,v=y+Math.cos(yaw)*dist
   let floor=z,ok=true
   for(let j=.2;j<dist;j+=.2){
    const a=mix(x,u,j/dist),b=mix(y,v,j/dist),h=mesh.footing(a,b,floor+.86)
    if(Math.abs(h-floor)>1.25||mesh.ceiling(a,b,h)<h+1.4||mesh.petTrunk?.(a,b,.15)){ok=false;break}
    floor=h
   }
   if(!ok)continue
   const h=findFloor(u,v,floor,t)
   if(h==null)continue
   const now=liveWorld.now()
   if([...animals.values()].some(a=>now-a.born<lifetime&&Math.hypot(a.x-u,a.y-v)<radius(a.type)+radius(t)+.24))continue
   if(preview)return {t,u,v,h,k}
   const id=1+Math.floor(Math.random()*4294967294)
   const a=Math.atan2(Math.sin(-yaw-.55),Math.cos(-yaw-.55))
   const event=[5,t,u,v,h,a,id]
   if(egg){
    pending={owner:s,start:s.time,x,y,z:z+1.35+s.jump,event}
    return
   }
   liveWorld.post(event)
   const flying=size==='Birds'||[11,23,79,80,81].includes(t)
   const center=aquatic(t)?mesh.diveLevel(u,v,k,0):flying?1.55:tiny?.24:t===14?2.2:t===13?1.5:Math.min(1.18,.72*k)
   s.tilt=Math.min(1.27,Math.atan2(alpine.height(s)+1.72+s.jump-(s.crouch||0)-h-center,dist))
   s.yaw=yaw
   notify(species[t]+' · '+(joined?'Shared with crew':'Nearby for 3 min')+' · '+(mobileDisplay?'Tap Adopt to keep':pad.using?pad.legend('↑ to adopt'):'L + click to adopt'))
   return
  }
  if(aquatic(t))return reject('Face deep water · Try U → Pearl Lagoon')
  return reject('No open space ahead · Face a wider clearing')
 }
 // Animals a friend is riding, or was a moment ago.
 const ridden=new Set()
 liveWorld.on(5,(a,event)=>{
  if(!a){pending=null;animals.clear();return}
  const [,type,x,y,z,heading,id]=a
  if(type===-1){animals.delete(id);return}
  // A rider got off: the animal goes on from where it was left.
  const returned=animals.has(id)&&!event.mine||ridden.has(id)
  if(event.mine&&animals.has(id))return
  if(returned)animals.delete(id)
  if(event.age>lifetime||globalThis.worldContent?.speciesEnabled?.(type)===false)return
  if(animals.size>=limit)animals.delete(animals.keys().next().value)
  const r={id,type,scale:globalThis.wildTraits?.size(id,type)??scale(type),name:species[type],visitor:true,resident:true,color:0,born:event.time,returned,x,y,z,a:heading,
   cx:x,cy:y,cz:z,start:heading,motion:0,phase:0}
  planWalk(r,event.time+3)
  animals.set(id,r)
 })
 function planWalk(r,at){
  const {x,y,z,type}=r
  r.cx=x;r.cy=y;r.cz=z;r.start=r.a;r.walkAt=at
  // A short wandering path from spawn or the end of a flight.
  // Shorten the circuit near walls rather than walking through them.
  r.range=Math.min(2.7,1.05+r.scale)
  if(mesh)for(let n=0;n<3&&r.range;n++){
   let ok=true
   for(let j=0;j<16;j++){
    const b=j*Math.PI/8
    if(findFloor(x+r.range*Math.cos(b),y+r.range*Math.sin(b),z,type)==null){ok=false;break}
   }
   if(ok)break
   r.range=n===2?0:r.range*.53
  }
 }
 // Throw locally. A hatch uses the existing shared wildlife event once,
 // with a fresh footprint check in case the player changed the ground.
 function hatchStep(){
  const e=pending
  if(e.owner!==s||!s.walk||(s.body||0)!==(globalThis.groundId||0)||s.trip||s.time<e.start){pending=null;return}
  if(s.time-e.start<.52)return
  pending=null
  const [,t,u,v,h]=e.event
  if(findFloor(u,v,h,t)==null)return notify('Try another spot')
  liveWorld.post(e.event)
  notify(species[t]+' hatched · Adopt within 3 min to keep')
 }
 let preview,nextPreview=0,atlas
 function drawEgg(p,x,y,base,type=-1){
  if(type>=0&&!pending&&globalThis.instruments){
   if(!atlas){atlas=new Image();atlas.src='./animals.webp?v=297'}
   if(s.time>=nextPreview||nextPreview-s.time>.13||preview?.type!==type){
    preview={type,...place(type,true,true)}
    nextPreview=s.time+.12
   }
   if(preview.error)instruments.reject(preview.error)
   else if(preview.t!=null){
    const {u,v,h,k}=preview,a=pointInView(p,u-x,v-y,h-base-p.h)
    if(a&&atlas.naturalWidth){
     const w=atlas.width/12,b=atlas.height/12,size=Math.max(22,Math.min(H*.4,a[2]*k*1.2))
     ctx.save();ctx.globalAlpha=.5
     ctx.drawImage(atlas,type%12*w,Math.floor(type/12)*b,w,b,a[0]-size*.63,a[1]-size,size*1.26,size)
     ctx.restore()
    }
   }
  }
  const e=pending
  if(!e||e.owner!==s)return
  const [,t,u,v,h]=e.event,k=Math.max(0,Math.min(1,(s.time-e.start)/.52))
  const z=mix(e.z,h+.2,k)+3.6*k*(1-k)
  const pt=pointInView(p,mix(e.x,u,k)-x,mix(e.y,v,k)-y,z-base-p.h)
  if(!pt)return
  ctx.save();ctx.translate(...pt.slice(0,2));ctx.rotate(k*4+.19*Math.sin(14*k))
  const r=(18-8*k)*dpr
  ctx.scale(r,r)
  ctx.fillStyle=['#63e0cc','#ffb164','#8bc8ff','#ffa1b6','#c8a3ff','#bddf78'][t%6]
  ctx.strokeStyle='#143245';ctx.lineWidth=.11
  ctx.beginPath();ctx.ellipse(0,0,.8,1,0,0,Math.PI*2);ctx.fill();ctx.stroke()
  ctx.rotate(t*.49)
  ctx.fillStyle='hsl('+(t*137%360)+' 58% 29%)'
  for(const [a,b] of [[-.28,-.25],[.3,.08],[-.12,.54]]){
   ctx.beginPath();ctx.arc(a,b,.18,0,Math.PI*2);ctx.fill()
  }
  ctx.restore()
 }
 function populate(x,y,push,range=86,survey=false){
  if(pending&&!survey)hatchStep()
  const mounted=new Set()
  if(typeof peers!=='undefined'&&room)for(const {a} of peers.values())if(a[24]?.[0]===3&&a[24][5]){mounted.add(a[24][5]);ridden.add(a[24][5])}
  if(!animals.size)return
  const now=liveWorld.now()
  for(const [id,r] of animals){
   const age=now-r.born
   // Continue the same path and guest AI in a survey. The camera must
   // never hatch an egg, scare a bird or retire a returned mount.
   if(globalThis.worldContent?.speciesEnabled?.(r.type)===false||
      age>lifetime&&(!r.returned||!survey&&Math.hypot(r.cx-x,r.cy-y)>86)||age< -1){
    if(!survey)animals.delete(id)
    continue
   }
   if(Math.hypot(r.x-x,r.y-y)>range)continue
   if(r.down||mounted.has(id))continue
   const wing=r.type===10||r.type===11||r.type>=21&&r.type<=23||r.type>=79&&r.type<=86||r.type>=126&&r.type<=131
   if(!survey&&wing&&!r.fright&&s.walk&&s.jump<1.5&&s.v>1&&age>1&&Math.hypot(r.x-x,r.y-y)<4.6&&Math.abs((s.feet??r.z)-r.z)<2.7){
    const dir=Math.atan2(r.y-y,r.x-x)
    for(const other of animals.values()){
     if(!other.fright&&other.type===r.type&&Math.hypot(r.x-other.x,r.y-other.y)<8)
      other.fright={dir:dir+((other.id%9)-4)*.09,end:s.time+3.5}
    }
   }
   if(r.fright){
    const q=r.fright,dt=Math.max(0,Math.min(.16,s.time-(q.last??s.time)))
    q.last=s.time
    // Keep the alarm bearing fixed. Repeated blocked steps used to add
    // another turn every frame, even when the animal had nowhere to go.
    if(s.time>=(q.checkAt??0)){
     q.checkAt=s.time+.24
     q.blocked=true
     for(const offset of [0,.55,-.55,1.1,-1.1,1.65,-1.65,2.2,-2.2,Math.PI]){
      const bearing=q.dir+offset,dx=Math.cos(bearing),dy=Math.sin(bearing)
      const z=findFloor(r.x+.18*dx,r.y+.18*dy,r.z,r.type,r)
      if(z==null||findFloor(r.x+dx,r.y+dy,z,r.type,r)==null)continue
      q.heading=bearing;q.blocked=false
      if(offset)q.checkAt=s.time+.72
      break
     }
    }
    const a=q.blocked?0:q.heading-r.a;r.a+=Math.atan2(Math.sin(a),Math.cos(a))*Math.min(1,dt*6)
    const top=wing?Math.min(7,3+r.scale*4):Math.max(.8,Math.min(5.2,r.scale*4.3))
    const target=q.blocked?0:top*Math.max(0,Math.cos(a))*Math.min(1,Math.max(0,(q.end-s.time)/.75))
    q.speed=(q.speed||0)+Math.max(-9*dt,Math.min(6*dt,target-(q.speed||0)))
    const step=dt*q.speed,u=r.x+Math.cos(r.a)*step,v=r.y+Math.sin(r.a)*step
    const z=findFloor(u,v,r.z,r.type,r)
    if(z!=null){r.x=u;r.y=v;r.z=z;r.phase+=step*2.2;r.motion=Math.min(1,q.speed/1.6)}
    else{q.speed=r.motion=0}
    if(s.time>q.end){r.fright=null;r.motion=0;planWalk(r,now)}
    push(r,-4);continue
   }
   if(!room&&!r.returned&&!wing&&!aquatic(r.type)&&mesh.wildGuest){
    if(globalThis.wildlifeClock?.loss?.(id)){animals.delete(id);continue}
    const pose=mesh.wildGuest(id,r.type,r.x,r.y,r.a,r.scale)
    if(pose){
     const [u,v,yaw,phase,motion,graze,sipping,hunger,thirst]=new Float64Array(mesh.memory.buffer,pose,9)
     Object.assign(r,{x:u,y:v,a:yaw,z:mesh.footing(u,v,r.z+.82),phase,motion,graze,sipping,hunger,thirst,wildAgent:true})
     push(r,-4);continue
    }
   }
   r.wildAgent=false
   if(typeof trail!=='undefined'&&!room){
    const body=trail.noticeBody?.(r,s.time)
    if(body){
     r.watchAngle=Math.atan2(body.y-r.y,body.x-r.x)
     r.watchUntil=s.time+(r.type===body.type?2.8:1.35)
    }
    if(r.watchUntil>s.time){
     r.motion=0;r.glance=.57*Math.sin(r.watchAngle-r.a)
     push(r,-4);continue
    }
   }
   const t=Math.max(0,now-(r.walkAt??r.born+3))*(.41+.12*(id%5)),u=t-.91*Math.sin(t)
   const a=r.start,dx=r.range*Math.sin(u),dy=.36*r.range*Math.sin(2*u)
   const px=r.cx+dx*Math.cos(a)-dy*Math.sin(a),py=r.cy+dx*Math.sin(a)+dy*Math.cos(a)
   // Sweep the link to the next waypoint. A blocked waypoint cannot
   // become a shortcut through a newly placed wall on the next frame.
   const n=Math.max(1,Math.ceil(Math.hypot(px-r.x,py-r.y)/.23))
   let floor=r.z
   for(let j=1;j<=n&&floor!=null;j++)
    floor=findFloor(r.x+(px-r.x)*j/n,r.y+(py-r.y)*j/n,floor,r.type,r)
   r.motion=0;r.glance=.21*Math.sin(age*1.6)
   if(floor!=null){
    r.x=px;r.y=py;r.z=floor
    r.a=a+Math.atan2(.72*Math.cos(2*u),Math.cos(u))*smooth(0,1.6,t)
    r.motion=Math.min(1,(1-.91*Math.cos(t))*r.range*.56)*smooth(0,.7,t)
    r.phase=u*r.range*3
   }
   push(r,-4)
  }
 }
 // Hand a temporary mount back to wildlife at its new position. Keep
 // its identity for adoption, targeting and suppression of the wild original.
 function returnMount(r){
  if(!mesh)return
  animals.delete(r.id)
  if(animals.size>=limit)animals.delete(animals.keys().next().value)
  animals.set(r.id,{...r,resident:true,returned:true,born:liveWorld.now(),
   cx:r.x,cy:r.y,cz:r.z,start:r.a,walkAt:liveWorld.now()+3,range:Math.min(2.3,.75+r.scale),
   motion:0,phase:r.phase||0,fright:null})
  if(room)liveWorld.post([5,r.type,r.x,r.y,r.z,Math.atan2(Math.sin(r.a),Math.cos(r.a)),r.id])
 }
 // Only a live edit can strike temporary animals. A later egg or
 // deliberate placement may safely use the same patch of ground.
 function impact(hit){
  for(const [id,r] of animals)if(hit(r))animals.delete(id)
  if(pending){
   const [,,x,y,z]=pending.event
   if(hit({x,y,z}))pending=null
  }
 }
 function remove(id){
  if(animals.delete(id)&&room)liveWorld.post([5,-1,0,0,0,0,id])
 }
 return {attach:m=>mesh=m,place,hatch:t=>place(t,true),drawEgg,adopt:remove,remove,populate,returnMount,impact}
})()
