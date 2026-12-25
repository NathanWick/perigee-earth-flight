// What the player is pointing at. One rule for every object and every tool:
//  1. what lies under the crosshair, the nearest first
//  2. what lies a little beside it, or on the ground just in front of it
//  3. for things that ask for it, whatever the player simply faces
// Whatever was meant a moment ago wins a close call, so the choice never
// flickers between two neighbours. This file knows no kinds. Whoever owns an
// object lists the ones in reach, each with an outline in the form that
// things.js uses, and asks `pick` which of them is meant. Do not write another
// aim check for a new kind. The rifle is exact and does not ask here.
//
// An outline: `hull`, `bone`, `ball` [x,y,z,r], or an upright column x,y,z,h,r.
//  key     who it is, to remember it by
//  foot    height of the ground it stands on, when the ground before it counts
//  facing  how squarely the player must face it when the crosshair is elsewhere,
//          as a cosine. Left out, facing it is not enough
//  at      its most telling place, such as the nearest bit of a trunk in the
//          leaves. Left out, that is the middle
//  range   metres from the player, if the owner has a better measure
//  limit   metres along the line of sight beyond which it does not count
//  extra   makes it a worse choice, 1 for something only just out of reach
//  open    true when nothing can stand in between, or the owner has looked
globalThis.aiming=(()=>{
 // Metres beside an outline that still count, and more for each metre away.
 // At three metres it is about four degrees, a small slip of a thumb stick.
 const beside=.12,spread=.045,most=.4
 // Metres of bare ground in front of something that still mean it.
 const doorstep=.6
 // What was meant a moment ago may be missed by more, and wins a close call.
 // It never beats a clean hit on something else.
 const grip=1.6,favour=.25,memory=.5
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
 const slack=d=>Math.min(most,beside+spread*d)
 let camera
 // The picture just drawn. Its camera stands beside the shoulder in third
 // person and is moved again by walls, so the next line of sight starts there.
 function see(p,actor=s){
  const last=camera?.actor===actor?camera.view:null,arm=last?.shoulder
  const along=i=>arm.reduce((sum,n,k)=>sum+n*last.basis[i][k],0)
  camera={actor,view:p,side:arm?along(0):last?0:.64,lift:arm?along(1):last?0:.36}
 }
 // A line of sight. px and py are the player, x, y and z where the line starts.
 function ray(px,py,eye,yaw,tilt,side=0,lift=0,mesh){
  const sy=Math.sin(yaw),cy=Math.cos(yaw),st=Math.sin(tilt),ct=Math.cos(tilt)
  return {px,py,sy,cy,mesh,x:px+cy*side+sy*st*lift,y:py-sy*side+cy*st*lift,z:eye+ct*lift,u:sy*ct,v:cy*ct,w:-st}
 }
 // The same from a direction, for tools that already have their own line.
 const sight=([x,y,z],[u,v,w])=>{
  const n=Math.hypot(u,v)||1
  return {px:x,py:y,sy:u/n,cy:v/n,x,y,z,u,v,w}
 }
 // The player's own. The engine keeps places in single precision, so far from
 // home the picture is drawn from the rounded place.
 function line(floor=alpine.height(s),mesh=alpine.hydro()){
  const [x,y]=alpine.local(s),off=s.third&&!s.scoped&&camera?.actor===s
  return ray(Math.fround(x),Math.fround(y),floor+1.72+(s.jump||0)-(s.crouch||0),s.yaw,s.tilt||0,off?camera.side:0,off?camera.lift:0,mesh)
 }
 // An upright box that stands square to the chart, as a hull.
 const box=(x,y,half,deep,low,high)=>({x,y,sin:0,cos:1,length:deep,width:half,reach:Math.hypot(half,deep),
  local:(u,v)=>[v-y,u-x],bottom:()=>low,top:()=>high})
 // Metres from a point to an outline, 0 inside it.
 function apart(o,x,y,z){
  if(o.hull){
   const h=o.hull,[f,l]=h.local(x,y),u=clamp(f,-h.length,h.length),v=clamp(l,-h.width,h.width)
   return Math.hypot(f-u,l-v,Math.max(0,h.bottom(u,v)-z,z-h.top(u,v)))
  }
  if(o.ball)return Math.max(0,Math.hypot(x-o.ball[0],y-o.ball[1],z-o.ball[2])-o.ball[3])
  if(o.bone){
   const b=o.bone,i=b[3]-b[0],j=b[4]-b[1],k=b[5]-b[2]
   const t=clamp(((x-b[0])*i+(y-b[1])*j+(z-b[2])*k)/(i*i+j*j+k*k||1),0,1)
   return Math.max(0,Math.hypot(x-b[0]-i*t,y-b[1]-j*t,z-b[2]-k*t)-b[6]-(b[7]-b[6])*t)
  }
  return Math.hypot(Math.max(0,Math.hypot(x-o.x,y-o.y)-o.r),Math.max(0,o.z-z,z-o.z-o.h))
 }
 // The middle of an outline and how far it extends from there.
 function middle(o){
  if(o.hull){const h=o.hull,a=h.bottom(0,0),b=h.top(0,0);return [h.x,h.y,(a+b)/2,h.reach+(b-a)/2]}
  if(o.ball)return o.ball
  if(o.bone){const b=o.bone;return [(b[0]+b[3])/2,(b[1]+b[4])/2,(b[2]+b[5])/2,Math.hypot(b[3]-b[0],b[4]-b[1],b[5]-b[2])/2+Math.max(b[6],b[7])]}
  return [o.x,o.y,o.z+o.h/2,o.r+o.h/2]
 }
 // How far along the line an outline is met and how far beside it the line
 // passes, 0 for a hit.
 function meet(q,o){
  const [a,b,c,size]=middle(o),at=t=>apart(o,q.x+q.u*t,q.y+q.v*t,q.z+q.w*t)
  const mid=(a-q.x)*q.u+(b-q.y)*q.v+(c-q.z)*q.w
  const first=Math.max(0,mid-size)
  let lo=first,hi=Math.max(0,mid+size)
  const far=Math.hypot(q.x+q.u*Math.max(0,mid)-a,q.y+q.v*Math.max(0,mid)-b,q.z+q.w*Math.max(0,mid)-c)-size
  let d=Math.max(0,mid),miss=Math.max(0,far)
  // An outline has no hollows, so the distance falls and then rises again.
  if(far<1){
   for(let i=0;i<26&&hi-lo>.002;i++){
    const j=lo+(hi-lo)*.38,k=hi-(hi-lo)*.38,e=at(j),f=at(k)
    if(!e||!f){lo=hi=e?k:j;break}
    if(e<f)hi=k;else lo=j
   }
   d=(lo+hi)/2;miss=at(d)
   if(!miss&&at(first))for(let from=first,i=0;i<14;i++){
    const j=(from+d)/2
    if(at(j))from=j;else d=j
   }else if(!miss)d=first
  }
  if(miss&&o.foot!=null&&q.w<-.02&&q.z>o.foot){
   const t=(o.foot-q.z)/q.w,short=apart(o,q.x+q.u*t,q.y+q.v*t,o.foot+.05)
   if(short<doorstep){
    const step=short/doorstep*slack(d)
    if(step<miss)miss=step
   }
  }
  return {d,miss}
 }
 // How squarely the player faces it, and how far off it is on the ground.
 function face(q,o){
  const [a,b]=middle(o),dx=(o.at?.[0]??a)-q.px,dy=(o.at?.[1]??b)-q.py,d=Math.hypot(dx,dy)
  return {range:o.range??d,f:d<.45?Math.max(.6,(dx*q.sy+dy*q.cy)/Math.max(.01,d)):(dx*q.sy+dy*q.cy)/d}
 }
 // The nearer of two hits is the better one, a hit beats any miss, and a miss
 // beats anything that is only faced.
 const cost=(d,miss=0,held=false)=>.9*d/(d+6)+(miss>0?Math.max(.02,.1+.9*miss/slack(d)-(held?favour:0)):0)
 // How good a choice this is, lowest best. Nothing when it is not meant.
 function judge(q,o,held=false){
  let {d,miss}=meet(q,o)
  const {range,f}=face(q,o),plus=o.extra||0
  // From inside its leaves every way hits it. Then look toward its trunk.
  if(!d&&!miss&&o.at){
   if(f<.6)return
   d=range
  }
  if(d>o.limit)return
  if(miss<=slack(d)*(held?grip:1))return {cost:cost(d,miss,held)+plus,d,miss,range,f,sure:true}
  if(o.facing!=null&&f>=o.facing-(held?.06:0))return {cost:2+range+1.5*(1-f)+plus-(held?favour:0),d,miss,range,f,sure:false}
 }
 // Is the way from the eye to an outline free? The last bit is the thing itself.
 function clear(q,o){
  if(!q.mesh?.torchSolid)return true
  const [a,b,c]=middle(o),dx=a-q.x,dy=b-q.y,dz=c-q.z,d=Math.hypot(dx,dy,dz)
  for(let r=.18;r<d;r+=.15){
   const x=q.x+dx*r/d,y=q.y+dy*r/d,z=q.z+dz*r/d
   if(apart(o,x,y,z)<.16)return true
   if(q.mesh.torchSolid(x,y,z))return false
  }
  return true
 }
 // Who was meant last, for every sort of question apart.
 const last=new Map()
 function recall(name){
  const was=last.get(name),age=s.time-was?.time
  return was&&was.actor===s&&age>=0&&age<memory?was.key:undefined
 }
 const remember=(name,key)=>last.set(name,{key,time:s.time,actor:s})
 // The one that is meant, with `aim`: cost, d, miss, range, f and sure.
 // `name` is the question, such as 'door', so each keeps its own memory.
 function pick(name,q,list){
  const was=recall(name),found=[]
  for(const o of list){
   const aim=judge(q,o,was!==undefined&&o.key===was)
   if(aim)found.push([aim.cost,o,aim])
  }
  found.sort((a,b)=>a[0]-b[0])
  for(const [,o,aim] of found)if(o.open||clear(q,o)){
   o.aim=aim;remember(name,o.key)
   return o
  }
  return null
 }
 return {see,ray,sight,line,box,middle,beside,favour,spread,grip,apart,meet,judge,clear,cost,slack,pick,recall,remember,forget:()=>last.clear()}
})()
