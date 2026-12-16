// Transient followers have a stable slot in the herd. Only two preferences
// persist, so changing the size never rewrites the player's named companions.
const herd=(()=>{
 const sizes=[0,100,300,500],key='perigee.herd.v1'
 const mixTypes=[101,104,3,100,0,123,108,113,103,8,111,112,4,107,6,118,119,135,105,102,120,121,109,7,116,124,132,122,110,106,136,9,125,114,5,117,115,2,126,1]
 let count=300,kind=-1,animals=[],heading=0,trail=0,recall=0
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
 function move(mesh,x,y,dt,reset,called,angle,push){
  if(!count)return
  const v=s.v||0,moving=v>.65
  if(reset){heading=s.yaw;trail=s.tracking?1:0;recall=0}
  // The formation turns with travel, never with the camera. A whistle
  // brings the group into a wide fan facing the player.
  const goal=called?angle:moving?Math.atan2(s.east,s.north):heading
  heading+=wrap(goal-heading)*(1-Math.exp(-dt*2.4))
  trail+=((called?0:s.tracking?1:Math.min(1,v*.19))-trail)*(1-Math.exp(-dt*1.6))
  recall+=((called?1:0)-recall)*(1-Math.exp(-dt*2.45))
  const floor=Number.isFinite(s.feet)?s.feet:mesh.elevation(x,y)
  function free(u,w){
   if(!mesh.modified(Math.floor(u),Math.floor(w)))return true
   // Stay outside built structures. Even 500 followers leave the hall clear.
   return mesh.elevation(u,w)<floor+1.25&&mesh.ceiling(u,w,floor)>=9999
  }
  const offset=typeof pilotId==='string'?parseInt(pilotId.slice(0,4),16)*.000096:0
  for(let i=0;i<count;i++){
   const p=animals[i]??(animals[i]=animal(i,kind))
   const seed=p.seed,t=s.time*(.37+seed*.2)+p.phase*.016+i*3.37
   const r=Math.sqrt(23+i*(1.19+.7*trail+.5*recall))*(1-.22*recall)
   let gx=p.goalX,gy=p.goalY
   // Stagger far steering work. Integrate positions every frame, and
   // immediately refresh after a recall, a teleport or a sprint.
   const far=r>16&&v<9&&!called&&!s.tracking
   const tick=Math.floor(s.time*10+seed)
   if(reset||!far||p.tick!==tick||gx==null){
    p.tick=tick
    const theta=wrap(p.angle+offset),side=theta<0?-1:1
    const b=heading+theta*(1-.44*trail-.64*recall)+side*(s.tracking?1.75:1.38)*trail
    gx=x+Math.sin(b)*r+Math.sin(t)*.62;gy=y+Math.cos(b)*r+Math.cos(t*.86)*.6
    if(!free(gx,gy)){
     for(let j=1;j<=24;j++){
      const a=b+(j%2?1:-1)*Math.ceil(j/2)*.27,dist=r+(j>11?j-11:0)
      gx=x+Math.sin(a)*dist;gy=y+Math.cos(a)*dist
      if(free(gx,gy))break
     }
    }
    p.goalX=gx;p.goalY=gy
   }
   if(reset||p.x==null||Math.hypot(p.x-x,p.y-y)>r+32){
    p.x=gx;p.y=gy;p.a=Math.atan2(y-gy,x-gx);p.stuck=0
   }
   let dx=gx-p.x,dy=gy-p.y
   // Protect the view as the player overtakes the herd.
   const u=p.x-x,w=p.y-y,d=Math.hypot(u,w)
   if(d<3.5&&d>.001){
    const avoid=2.2*(3.5-d)/d
    dx+=u*avoid;dy+=w*avoid
   }
   const len=Math.hypot(dx,dy)
   const speed=v+(called?10:1.9+seed*1.8)+Math.max(0,len-1)*1.35
   let step=len<.28&&!moving?0:Math.min(len,dt*speed)
   if(step>0){
    const ex=dx*step/len,ey=dy*step/len
    let ax=ex,ay=ey
    if(!free(p.x+ex,p.y+ey)){
     if(free(p.x+ex,p.y)&&Math.abs(ex)>.001)ay=0
     else if(free(p.x,p.y+ey)&&Math.abs(ey)>.001)ax=0
     else ax=ay=0
    }
    p.x+=ax;p.y+=ay
    p.stuck=Math.hypot(ax,ay)<step*.14?p.stuck+dt:0
    if(p.stuck>1.8){p.x=gx;p.y=gy;p.stuck=0}
    p.a+=wrap(Math.atan2(dy,dx)-p.a)*(1-Math.exp(-dt*8))
   }else if(called)p.a+=wrap(Math.atan2(-w,-u)-p.a)*(1-Math.exp(-dt*5))
   const clearance=p.type===1?4.1:1.4+1.15*p.scale
   const rx=p.x-x,ry=p.y-y
   if(rx*rx+ry*ry<clearance*clearance){
    const a=Math.atan2(ry,rx)
    for(let j=0;j<12;j++){
     const b=a+(j%2?1:-1)*Math.ceil(j/2)*.52
     const tx=x+Math.cos(b)*clearance,ty=y+Math.sin(b)*clearance
     if(free(tx,ty)){p.x=tx;p.y=ty;break}
    }
   }
   p.motion+=(Math.min(1,step/Math.max(.001,dt)/2)-p.motion)*(1-Math.exp(-dt*8))
   if(reset)p.phaseDebt=0
   p.phaseDebt=(p.phaseDebt||0)+dt
   if(!far||p.phaseDebt>=1/15){
    p.phase+=p.phaseDebt*(.27+3.6*p.motion+seed*.39)
    p.phaseDebt=0
   }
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
   p.phase=p.seed*17+localTime*(.27+3.6*p.motion+p.seed*.39)
   push(p,index)
  }
 }
 return {get count(){return count},get kind(){return kind},sizes,set,move,packet,remote}
})()
