// Plan in world coordinates. Observe the player occasionally, keep a chosen
// destination between observations, and take actual steps to reach it.
// No player velocity, input axes, camera rotation or rotating slot here.
const animalMotion=(()=>{
 const turn=a=>a-2*Math.PI*Math.floor((a+Math.PI)/(2*Math.PI))
 const mixSeed=(seed,n)=>{
  let x=(seed+Math.imul(n,0x9e3779b9))|0
  x=Math.imul(x^(x>>>16),0x7feb352d);x=Math.imul(x^(x>>>15),0x846ca68b)
  return ((x^(x>>>16))>>>0)/4294967296
 }
 function sample(p){return mixSeed(p.key,++p.draw)}
 function init(p,key,now,keep,extra){
  p.key=key;p.draw=0
  p.temper=sample(p);p.curiosity=sample(p)
  p.keep=keep
  p.comfort=keep+(p.group?2.2+extra:1.1+.92*p.temper+extra)
  p.engage=p.comfort+(p.group?3.7+3*p.curiosity:1.75+1.12*p.curiosity)
  p.amble=.65+.7*p.temper
  p.trot=2.85+1.23*sample(p)
  p.run=7.6+1.6*sample(p)+(p.type===1||p.type===7?.6:0)
  p.pace=0;p.motion=0;p.stuck=0;p.phase=sample(p)*6.28
  p.gx=p.x;p.gy=p.y;p.aim=p.a;p.mode='rest'
  p.eyes=now+.13+.54*sample(p);p.wait=now+1.2+5.1*sample(p)
  p.graze=p.glance=0;p.idle=now-sample(p)*1.7
  p.dodge=0;p.whistle=null;p.phaseDebt=0;p.animDebt=0
 }
 function rest(p,now){
  p.mode='rest';p.gx=p.x;p.gy=p.y
  p.aim=p.a;p.wait=now+2.1+sample(p)*5.1
  p.idle=now
 }
 function plan(p,now,x,y,d,call,free){
  const pack=p.group
  if(call&&call!==p.whistle){
   p.whistle=call
   // A whistle is one explicit rendezvous at a fixed spot. Walking away
   // from it does not drag a formation across the ground.
   if(pack){
    p.gx=p.meetX;p.gy=p.meetY;p.mode='called'
   }else{
    p.mode='come';p.gx=call.x;p.gy=call.y
    p.stop=Math.min(7.5,p.keep+.6+sample(p)*.9)
   }
   p.eyes=now+.12+.42*sample(p);p.dodge=0
   return
  }
  if(now<p.eyes||now<p.dodge)return
  p.eyes=now+(pack?.26:.18)+sample(p)*(pack?.59:.24)
  if(p.mode==='called'||p.mode==='come'){
   if(call&&Math.hypot(call.x-x,call.y-y)<6)return
   rest(p,now)
  }
  if(d>p.engage||p.mode==='follow'&&d>p.comfort+.45){
   // Different animals notice the gap at different times. Once committed
   // they walk toward the last sighting, stopping short on their own side.
   if(p.mode!=='follow'){
    p.stop=p.comfort-.61+.52*sample(p)
    p.bias=(sample(p)-.5)*(pack?Math.min(14,p.comfort):1.4)
   }
   p.mode='follow'
   const u=(p.x-x)/d,v=(p.y-y)/d
   p.gx=x+v*p.bias;p.gy=y-u*p.bias
   return
  }
  if(p.mode==='follow')rest(p,now)
  if(p.mode!=='rest'||now<p.wait||call)return
  p.wait=now+2+5*sample(p)
  if(sample(p)<.26){
   // Pause to look around or watch the player without circling them.
   p.aim=sample(p)<.6?Math.atan2(y-p.y,x-p.x):p.a+sample(p)*1.8-.9
   return
  }
  // Investigate a patch anchored to the animal's own location.
  for(let j=0;j<5;j++){
   const a=p.a+(sample(p)-.5)*4.7,r=.8+sample(p)*(pack?2.3:2.8)
   const u=p.x+Math.cos(a)*r,v=p.y+Math.sin(a)*r,range=Math.hypot(u-x,v-y)
   if(range<p.keep+.8||range>p.engage-.3||!free(u,v))continue
   p.gx=u;p.gy=v;p.mode='browse';break
  }
 }
 function move(p,now,x,y,dt,call,free){
  if(!dt)return 0
  const rx=p.x-x,ry=p.y-y,d=Math.hypot(rx,ry)
  plan(p,now,x,y,d,call,free)
  // Yield to an approaching player with one committed sidestep. Pick a
  // world point only once so backing up cannot spin the animal in place.
  if(d<p.keep+.68&&now>=p.dodge&&p.mode!=='called'){
   const a=Math.atan2(ry,rx),side=p.temper>.5?1:-1
   for(const lateral of [side,-side,0]){
    const u=p.x+1.6*Math.cos(a)-lateral*2.1*Math.sin(a)
    const v=p.y+1.6*Math.sin(a)+lateral*2.1*Math.cos(a)
    if(free(u,v)){
     p.gx=u;p.gy=v;p.mode='yield';p.dodge=now+1.03;p.eyes=p.dodge;break
    }
   }
  }
  const returning=p.mode==='follow'||p.mode==='come'
  const dx=p.gx-p.x,dy=p.gy-p.y,r=Math.hypot(dx,dy)
  const left=r-(returning?p.stop:0)
  if(p.mode!=='rest'&&(left<.14||returning&&d<=p.keep+.8)){
   const look=p.mode==='come'||p.mode==='called'
   rest(p,now)
   if(look)p.aim=Math.atan2(y-p.y,x-p.x)
  }
  const idle=p.mode==='rest',urgent=p.mode==='yield',whistled=p.mode==='called'||p.mode==='come'
  const face=idle?p.aim:Math.atan2(dy,dx)
  const delta=turn(face-p.a)
  const maxTurn=dt*(urgent?10:(p.type===1||p.type===7?3.7:5.2)+p.temper*1.7)
  p.a=turn(p.a+Math.max(-maxTurn,Math.min(maxTurn,delta)))
  const speed=idle?0:urgent?6.8:whistled?10.8:p.mode==='browse'?p.amble:
   p.trot+(p.run-p.trot)*Math.min(1,Math.max(0,(left-1.4)/3.4))
  const brake=Math.sqrt(2*10*Math.max(0,left))
  const desired=Math.min(speed,brake)*Math.max(0,1-Math.abs(delta)*.67)
  p.pace+=Math.max(-14*dt,Math.min((urgent?16:9+p.temper*3)*dt,desired-p.pace))
  const stride=Math.min(p.pace*dt,idle?dt*1.1:Math.max(0,left))
  let walked=0
  if(stride>.00001){
   const dx=Math.cos(p.a)*stride,dy=Math.sin(p.a)*stride
   let u=p.x+dx,v=p.y+dy
   if(!free(u,v)){
    if(Math.abs(dx)>.001&&free(u,p.y))v=p.y
    else if(Math.abs(dy)>.001&&free(p.x,v))u=p.x
    else u=p.x,v=p.y
   }
   walked=Math.hypot(u-p.x,v-p.y)
   p.x=u;p.y=v
  }
  if(stride>.002&&walked<stride*.15)p.stuck+=dt
  else p.stuck=0
  if(p.stuck>.32){
   // Try walking round the corner, never warp through a wall.
   const side=p.temper>.5?1:-1
   for(const j of [side,-side,1.6*side,-1.6*side]){
    const u=p.x+2.7*Math.cos(p.a+j*1.55),v=p.y+2.7*Math.sin(p.a+j*1.55)
    if(free(u,v)){p.mode='browse';p.gx=u;p.gy=v;p.eyes=now+1.1;break}
   }
   p.stuck=0
  }
  if(!p.group){
   const pause=now-p.idle
   const graze=idle&&!call&&pause>.55&&pause<3.7+p.curiosity*1.5&&Math.sin(p.idle*7+p.temper*23)>-.3
   p.graze+=((graze?1:0)-p.graze)*(1-Math.exp(-dt*(graze?2.45:5.2)))
   p.glance=(idle?.19:.035)*Math.sin(now*(1.12+p.curiosity)+p.temper*19)
  }
  return walked
 }
 // On slower frames use multiple short steering steps to turn and brake,
 // without letting a stutter push a fast animal through the next wall.
 function advance(p,now,x,y,dt,call,free){
  if(dt<=.05)return move(p,now,x,y,dt,call,free)
  const count=Math.ceil(dt/.048),sub=dt/count
  let distance=0
  for(let i=count-1;i>=0;i--)distance+=move(p,now-i*sub,x,y,sub,call,free)
  return distance
 }
 function animate(p,dt,walked,far){
  const speed=walked/Math.max(.001,dt)
  p.motion+=(Math.min(1,speed/1.18)-p.motion)*(1-Math.exp(-dt*9))
  // Distance, not the player's stride clock, drives the feet.
  // Interpolate the stride between sparse behavior decisions.
  p.phase+=dt*.24+Math.min(dt*5.3,walked*1.85/Math.max(.6,p.scale))
 }
 return {init,move:advance,animate}
})()
// Transient followers have independent movement. Only two preferences
// persist, so changing the size never rewrites the player's named companions.
const herd=(()=>{
 const sizes=[0,100,300,500],key='perigee.herd.v1'
 const mixTypes=[101,104,3,100,0,123,108,113,103,8,111,112,4,107,6,118,119,135,105,102,120,121,109,7,116,124,132,122,110,106,136,9,125,114,5,117,115,2,126,1]
 let count=300,kind=-1,animals=[]
 try{
  const v=JSON.parse(localStorage.getItem(key))
  if(v&&sizes.includes(v.count))count=v.count
  if(v&&Number.isInteger(v.kind)&&species[v.kind])kind=v.kind
 }catch{}
 const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
 const baseSize=[1,1.16,1.4,.75,1,1.25,.5,1.5,.98,.84,1,.16,1,1,1,1,1,1,1,1,1,.5,.9,.26,1,1,1.35]
 function animal(i,choice){
  const type=choice<0?mixTypes[i%mixTypes.length]:choice
  const seed=(i*.754877666+.39)%1,angle=wrap(i*2.399963+.73)
  const scale=Math.min(1.33,wildlife[type-27]?.[2]??baseSize[type])*(.83+.175*seed)
  return {id:0,type,scale,color:i%6,phase:seed*17,motion:0,seed,angle,group:true,stuck:0}
 }
 function set(n,t){
  if(!sizes.includes(n)||!(t===-1||Number.isInteger(t)&&species[t]))return
  if(t!==kind)animals=[]
  count=n;kind=t;animals.length=Math.min(animals.length,count)
  try{localStorage.setItem(key,JSON.stringify({count,kind}))}catch{}
 }
 const grid=new Map()
 function move(mesh,x,y,dt,reset,call,push){
  if(!count)return
  const floor=Number.isFinite(s.feet)?s.feet:mesh.elevation(x,y)
  function free(u,w){
   if(!mesh.modified(Math.floor(u),Math.floor(w)))return true
   return mesh.elevation(u,w)<floor+1.25&&mesh.ceiling(u,w,floor)>=9999
  }
  const offset=typeof pilotId==='string'?parseInt(pilotId.slice(0,4),16)*.000096:0
  grid.clear()
  for(let i=0;i<count;i++){
   const p=animals[i]??(animals[i]=animal(i,kind))
   const r=Math.sqrt(39+i*1.23)
   // Distribution is only used for arrival in a new area or a whistle.
   // It is never recomputed from a moving formation.
   const place=(u,v,b,k)=>{
    for(let j=0;j<24;j++){
     const a=b+(j%2?1:-1)*Math.ceil(j/2)*.26,t=k+(j>11?j-11:0)
     const gx=u+Math.sin(a)*t,gy=v+Math.cos(a)*t
     if(free(gx,gy))return [gx,gy]
    }
    return [u+Math.sin(b)*k,v+Math.cos(b)*k]
   }
   if(reset||p.x==null||Math.hypot(p.x-x,p.y-y)>60){
    const a=s.yaw+Math.PI+wrap(p.angle+offset)*(s.tracking?.45:.83)
    ;[p.x,p.y]=place(x,y,a,r)
    p.a=Math.atan2(y-p.y,x-p.x)+p.seed-.5
    animalMotion.init(p,0x357901+i,s.time,p.type===1?4.1:1.4+1.15*p.scale,Math.max(0,r-5.3)*(.7+.36*p.seed))
   }
   if(call&&call!==p.whistle){
    ;[p.meetX,p.meetY]=place(call.x,call.y,call.angle+wrap(p.angle+offset)*.405,Math.sqrt(32+i*.97))
   }
   const prevX=p.x,prevY=p.y
   animalMotion.move(p,s.time,x,y,dt,call,free)
   // Local separation. Only check nearby animals, even with 500 followers.
   const col=Math.floor(p.x/1.7),row=Math.floor(p.y/1.7)
   let ax=0,ay=0
   for(let l=col-1;l<=col+1;l++)for(let m=row-1;m<=row+1;m++){
    for(let other=grid.get(l+65536*m);other;other=other.next){
     const dx=p.x-other.x,dy=p.y-other.y,d2=dx*dx+dy*dy
     const gap=.48+.42*(p.scale+other.scale)
     if(d2>=gap*gap)continue
     const d=Math.sqrt(d2)||.001,k=(gap-d)/d
     ax+=dx*k;ay+=dy*k
    }
   }
   if(ax||ay){
    const k=Math.min(dt*9,1,dt*2.5/Math.hypot(ax,ay))
    if(free(p.x+ax*k,p.y+ay*k)){p.x+=ax*k;p.y+=ay*k}
   }
   const rx=p.x-x,ry=p.y-y
   if(rx*rx+ry*ry<p.keep*p.keep){
    const a=Math.atan2(ry,rx)
    for(let j=0;j<12;j++){
     const b=a+(j%2?1:-1)*Math.ceil(j/2)*.52
     const tx=x+Math.cos(b)*p.keep,ty=y+Math.sin(b)*p.keep
     if(free(tx,ty)){p.x=tx;p.y=ty;break}
    }
   }
   const cell=Math.floor(p.x/1.7)+65536*Math.floor(p.y/1.7)
   p.next=grid.get(cell);grid.set(cell,p)
   animalMotion.animate(p,dt,Math.hypot(p.x-prevX,p.y-prevY),(rx*rx+ry*ry)>256)
   push(p,-1)
  }
 }
 // One 32-bit word per follower: two signed offsets at 1/16 m, yaw and gait.
 function packet(){
  if(!count||!s.walk||s.body!==0||animals.length!==count)return []
  const [x,y]=alpine.local(s),clip=v=>Math.max(0,Math.min(2047,1024+Math.round(v*16)))
  const data=[kind]
  for(const p of animals)data.push((clip(p.x-x)|clip(p.y-y)<<11|(Math.round(p.a*128/Math.PI)&255)<<22|Math.round(3*p.motion)<<30)>>>0)
  return data
 }
 function remote(peer,index,t,push,x,y,localTime){
  const data=peer.a[18],old=peer.from[18]
  if(!data?.length)return
  const [u,v]=alpine.local({lon:peer.a[2],lat:peer.a[1]})
  if(Math.hypot(u-x,v-y)>130)return
  const [e,n]=alpine.local({lon:peer.from[2],lat:peer.from[1]})
  const blend=old?.[0]===data[0]&&Math.hypot(e-u,n-v)<45
  const cached=peer.group??(peer.group=[])
  for(let i=1;i<data.length;i++){
   const word=data[i],last=blend?old[i]:undefined,p=cached[i]??(cached[i]=animal(i-1,data[0]))
   p.x=u+((word&2047)-1024)/16;p.y=v+(((word>>>11)&2047)-1024)/16
   p.a=(word>>>22&255)*Math.PI/128;p.motion=(word>>>30)/3
   if(last!=null){
    p.x=mix(e+((last&2047)-1024)/16,p.x,t);p.y=mix(n+(((last>>>11)&2047)-1024)/16,p.y,t)
    p.a+=wrap((last>>>22&255)*Math.PI/128-p.a)*(1-t)
   }
   const dt=Math.max(0,Math.min(.3,localTime-(p.lastTime??localTime)))
   p.phase+=dt*(.26+3.6*p.motion+p.seed*.39)
   p.lastTime=localTime
   push(p,index)
  }
 }
 return {get count(){return count},get kind(){return kind},sizes,set,move,packet,remote}
})()
