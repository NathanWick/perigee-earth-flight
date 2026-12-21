// Pick a viewpoint with a clear line of sight to this animal's current route.
// When a ridge or building intervenes, try the opposite side of the territory.
const wildlifeTrail=(()=>{
 const foods={hunt:'Hunting',graze:'Grazing',forage:'Foraging',fish:'Fishing',browse:'Browsing',nectar:'Visiting flowers',filter:'Filter feeding',scavenge:'Scavenging'}
 const homes={den:'Den',burrow:'Burrow',nest:'Nest',roost:'Roost',hive:'Hive',mound:'Mound',lodge:'Shelter',bed:'Resting spot',reed:'Reed bed',reef:'Reef',shoal:'Shoal',range:'Home range',rock:'Rock shelter',flower:'Flower patch',ice:'Ice shelf'}
 function track(i){
  if(s.homing||s.trip)return
  const ref=alpine.scout(i,joined?(Date.now()/1000)%86400:s.time)
  if(!ref){notify('Preparing habitat…');return}
  const [hx,hy,size,radius,n]=ref,x=ref[9],y=ref[10],lift=ref[11]
  const q=home(),distance=Math.min(23,Math.max(4,3+size*5+lift*.58+Math.sqrt(n)*size*.54))
  let best=-Infinity
  const z=alpine.ground(x,y)+lift+size*.42
  for(let j=0;j<24;j++){
   const angle=j*2.39996,dx=distance*Math.sin(angle),dy=distance*Math.cos(angle)
   const px=x-dx,py=y-dy,eye=alpine.ground(px,py)+1.72
   let score=-Math.abs(eye-z-1)-j*.006
   for(let t=.1;t<1;t+=.09){
    const gap=mix(eye,z,t)-alpine.ground(px+t*dx,py+t*dy)
    if(gap<.14)score-=20
   }
   if(alpine.ground(px,py)>alpine.ground(px+.8,py)+1.2)score-=8
   if(score>best){
    setGeo(q,HOME_LAT+py/R,HOME_LON+px/(R*Math.cos(HOME_LAT)),angle,0)
    q.tilt=Math.atan2(eye-z,distance)
    best=score
   }
  }
  const pad={...q};displace(pad,-14*Math.sin(q.yaw),-14*Math.cos(q.yaw))
  q.ship={lat:pad.lat,lon:pad.lon,yaw:q.yaw}
  for(const k of ['time','climate','cover','rain','charge'])q[k]=s[k]
  q.visited=true;q.tracking={i,hx,hy}
  pendingFlight=null;openPanel('');s=q;firstPerson=true;joyX=joyY=0
  forge.settle(q);displays();notify(reserves[lifeProfiles[i].area][0]+' · '+species[i])
 }
 function draw(p){
  if(!s.tracking)return
  const {i,hx,hy}=s.tracking,[x,y]=alpine.local(p)
  if(!s.walk||s.body!==0||Math.hypot(hx-x,hy-y)>100){delete s.tracking;return}
  if(hidden||panel)return
  const data=alpine.sighting(),profile=lifeProfiles[i]
  const [u,v,z,state,count]=data
  const activity=['Resting','Exploring',i===83?'Seeking a mate':foods[profile.food],'Returning home','Fleeing','Sheltering','On alert','Stalking','Chasing','Regrouping','Investigating','Catching breath','Traveling','Sniffing','Charging','Defending territory','Feeding on prey','Seeking water','Drinking','Swimming to shore'][state]
  const height=alpine.height(p)+p.h
  const label=count?species[i]+'  ·  '+activity+(count>1?'  ·  '+count+' nearby':''):species[i]+'  ·  Away'
  let a=count?pointInView(p,u-x,v-y,z+.5-height):null
  if(!a||a[0]<100*dpr||a[0]>W-100*dpr||a[1]<70*dpr||a[1]>H-50*dpr){
   const dir=Math.atan2((count?u:hx)-x,(count?v:hy)-y)-p.yaw
   tag(W*.5,H*.2,(Math.sin(dir)>0?'→  ':'←  ')+label,'#ffe9af')
   a=null
  }else tag(a[0],a[1],label,'#ffe9af')
  const b=pointInView(p,hx-x,hy-y,alpine.ground(hx,hy)+.34-height)
  if(b&&b[1]>72*dpr&&b[1]<H-80*dpr&&(!a||Math.abs(a[1]-b[1])>95*dpr||Math.abs(a[0]-b[0])>210*dpr))
   tag(b[0],b[1],homes[profile.home]+'  ·  '+Math.round(Math.hypot(hx-x,hy-y))+' m','#acfff6')
 }
 return {track,draw}
})()
