// A pen is a real timber assembly. Its gate, floor frame and contents are
// reconstructed from the same parts after moving, copying or joining a room.
const animalPen=(()=>{
 const facilities=['manger','trough','shade','perches','forage']
 const equivalents={hayCradle:'manger',browse:'manger',nectar:'manger',fishTray:'manger',nestBox:'shade',tunnel:'shade',bask:'forage',scratcher:'perches',roost:'perches'}
 function preferred({food,home},key){
  if(key==='manger')return ({graze:'hayCradle',browse:'browse',nectar:'nectar',fish:'fishTray',filter:'fishTray'})[food]||key
  if(key==='shade')return ['nest','roost','hive'].includes(home)?'nestBox':home==='burrow'?'tunnel':key
  if(key==='perches')return home==='roost'?'roost':food==='hunt'?'scratcher':key
  if(key==='forage'&&['ice','reed','rock','shoal','reef'].includes(home))return 'bask'
  return key
 }
 const complete=(shop,t)=>t?.item&&shop.intact(t,Array.from(t.item.list.keys()))
 function survey(t,shop,beams,geo){
  const half=geo.penSizes[t?.item?.key]
  if(!half||!complete(shop,t))return
  const corners=t.item.list.slice(0,4).map(p=>p.pose.slice(0,3))
  const origin=geo.scale(geo.add(corners[0],corners[2]),.5)
  const east=geo.unit(geo.sub(corners[1],corners[0])),north=geo.unit(geo.sub(corners[3],corners[0]))
  if(geo.cross(east,north)[2]<.93)return
  const point=(x,y)=>geo.add(origin,geo.add(geo.scale(east,x),geo.scale(north,y)))
  const local=(x,y)=>{
   const dx=x-origin[0],dy=y-origin[1],det=east[0]*north[1]-north[0]*east[1]
   return [(dx*north[1]-dy*north[0])/det,(dy*east[0]-dx*east[1])/det]
  }
  const inside=r=>local(r.x,r.y).every(v=>Math.abs(v)<half-.05)
  const features=new Map(),installed=new Map()
  for(const part of beams.values()){
   const item=part.item
   if(!item||item.list[0]!==part||!facilities.includes(item.key)&&!equivalents[item.key])continue
   const [x,y,z]=geo.mid(part.pose)
   if(Math.abs(x-origin[0])>7||Math.abs(y-origin[1])>7||Math.abs(z-origin[2])>3||!complete(shop,part))continue
   const corners=item.list.flatMap(p=>[local(...p.pose),local(p.pose[3],p.pose[4])])
   if(!corners.every(pair=>pair.every(v=>Math.abs(v)<half)))continue
   const center=[0,1].map(i=>{
    const coords=corners.map(v=>v[i])
    return (Math.min(...coords)+Math.max(...coords))/2
   })
   const key=equivalents[item.key]||item.key
   features.set(key,center);installed.set(key,item.key)
  }
  return {origin,local,point,inside,half,features,installed,gate:t.item.controls[0]}
 }
 // Diet and home follow the species catalogue used by the wildlife engine.
 function needs({home,food:diet}){
  const food={graze:'Hay',browse:'Leaves',hunt:'Meat',forage:'Seeds',fish:'Fish',nectar:'Nectar',filter:'Plankton',scavenge:'Meat'}[diet]
  const climbs=['nest','roost','hive'].includes(home),flowers=home==='flower'||diet==='nectar'
  const list=[['manger',food+' feed'],['trough','Drink'],['shade','Shelter'],
   climbs||diet==='hunt'?['perches',climbs?'Roost':'Climb']:['forage',flowers?'Pollen':'Explore']]
  return list
 }
 // Walk around the outside first, then pass between the two gate posts.
 // No follower reset or teleport as the camera crosses a streaming boundary.
 function walk(r,pen,profile,time,dt){
  const [u,v]=pen.local(r.x,r.y)
  const side=u<0?-1:1,half=pen.half,edge=half+1.4
  let target,activity='Walk to gate'
  if(r.exiting){
   activity='Leaving'
   if(v< -half-.8)return true
   target=Math.abs(u)>.6||v> -half+1.2?[0,.8-half]:[0,pen.gate.open?-half-1.2:.8-half]
  }else if(!r.settled){
   if(pen.inside(r)&&v>.7-half)r.settled=true
   else if(v>half&&Math.abs(u)<half+1.1)target=[edge*side,edge]
   else if(Math.abs(u)>=half&&v>-half-1.1)target=[edge*side,-edge]
   else if(v<=-half&&Math.abs(u)>.5)target=[.35,-edge]
   else if(v<=-half&&!pen.gate.open){target=[.35,-edge];activity='Waiting for gate'}
   else target=[0,1.4-half]
  }
  if(r.settled&&!r.exiting){
   const cycle=Math.floor((time+(r.id%71)) / 7)
   const [key,verb]=needs(profile)[cycle%4]
   const at=pen.features.get(key)
   const limit=Math.max(1.2,pen.half-.45-.67*r.scale)
   if(at){
    const d=Math.hypot(...at)||1,reach=key==='shade'?0:.6+.5*r.scale
    target=at.map(v=>v*(1-reach/d))
    activity=verb
   }else{
    target=[Math.cos(cycle*2.4)*limit,Math.sin(cycle*2.4)*limit]
    activity='Exploring'
   }
   target=target.map(v=>Math.max(-limit,Math.min(limit,v)))
  }
  const [x,y]=pen.point(...target),dx=x-r.x,dy=y-r.y,d=Math.hypot(dx,dy)
  const distance=Math.min(dt*(r.settled&&!r.exiting?1:2.1),d)
  if(d>.03){
   const turn=Math.atan2(dy,dx)-(r.a||0)
   r.a=(r.a||0)+Math.atan2(Math.sin(turn),Math.cos(turn))*Math.min(1,8*dt)
   r.x+=dx*distance/d;r.y+=dy*distance/d
  }
  r.motion=dt&&d>.03?distance/(dt*2.1):0
  r.phase=(r.phase||0)+distance*2.5
  r.graze=d<.3&&r.settled&&activity!=='Shelter'?.72:0
  r.activity=activity
  return false
 }
 return {survey,needs,walk,facilities,preferred}
})()
