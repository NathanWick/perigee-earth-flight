// Sample the same offshore tracks that are drawn in the water. The query
// does not need a camera or a living NPC for every animal in a sea.
globalThis.marineLife=(()=>{
 const plans=[
  ['titanic','RMS Titanic',30,50,'The passenger liner sank in the North Atlantic in April 1912. Follow the starboard side of the bow section.'],
  ['bismarck','Bismarck',28,90,'The German battleship sank in May 1941. Follow the hull toward the bow on the Atlantic seabed.']
 ]
 function cards(){
  return plans.map(([wreck,name,forward,side,description])=>({
   id:'wreck.'+wreck,kind:'quest',icon:'⚓',wreck,name,forward,side,description,
   objective:'From the dive site, steer toward the bow. Approach within 18 m of the survey point in the water.'
  }))
 }
 function course(card,x,y,z){
  const site=globalThis.ocean?.sites[card.wreck]
  if(!site)return
  const a=Math.sin(site.yaw),b=Math.cos(site.yaw)
  const u=site.x+a*card.forward+b*card.side,v=site.y+b*card.forward-a*card.side,w=site.z+13
  return {x:u,y:v,z:w,d:Math.hypot(x-u,y-v,z-w),name:card.name+' bow',delta:w-z}
 }
 function altitude(){
  if(s.rover?.sub)return -s.rover.depth
  if(s.swim)return -(s.dive||0)
  return (s.feet??0)+(s.jump||0)
 }
 function locate(m,x,y,z,t,r=1800){
  if(!m?.marineSearch)return
  const data=new Float32Array(m.memory.buffer,m.marineSearch(x,y,z,t,r),6)
  const [type,u,v,w,scale,d]=data
  if(type<0)return
  return {x:u,y:v,z:w,scale,d,type,name:species[type],delta:w-z}
 }
 function destination(card,x,y){
  const z=altitude()
  if(card.wreck)return course(card,x,y,z)
  if(card.kind!=='animal'||!['whale','squid','shark','whaleShark','hammer','jelly','ray'].includes(wildlife[card.type-27]?.[1]))return
  return locate(alpine.hydro(),x,y,z,card.type)
 }
 const banner=document.createElement('div')
 banner.id='whaleCall';banner.hidden=true;banner.setAttribute('role','status')
 $('hud').append(banner)
 let near=null,next=0
 function frame(p){
  if(!s.walk||s.body||globalThis.groundId||s.trip||paused||panel||p?.mirror){
   near=null;banner.hidden=true;next=0;return
  }
  const now=performance.now()
  if(now<next)return
  next=now+500
  const [x,y]=alpine.local(s),z=altitude()
  near=locate(alpine.hydro(),x,y,z,-1)||null
  if(hidden||!near||near.d>275){banner.hidden=true;return}
  const turn=Math.atan2(near.x-x,near.y-y)-(p?.yaw??s.yaw)
  const dir=['↑','↗','→','↘','↓','↙','←','↖'][(Math.round(turn*4/Math.PI)+8)%8]
  banner.textContent='🐋  '+near.name+' nearby  ·  '+dir+'  '+Math.round(near.d)+' m  ·  '+Math.round(-near.z)+' m deep'
  banner.hidden=false
 }
 return {cards,course,locate,destination,frame,get nearbyWhale(){return near}}
})()
