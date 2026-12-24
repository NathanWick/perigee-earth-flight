'use strict'
// What animals leave behind: prints that fit the foot, and droppings.
// An animal nearby leaves them as it goes. For everyone else in reach, the
// way it came is worked out from who it is and the date, so a trail is there
// to find before its maker is. Both fade with the hours and are never saved.
globalThis.tracks=(()=>{
 const {n,cell,data}=footprints,span=n*cell,near=span/2-2,offset=n*n*2*4
 const shapes=['cloven','hoof','dog','cat','bear','round','bird','web','hand','hare','camel']
 const scats=['','pellets','balls','pat','twist','splash','tubes']
 // By geology::Material: how deep a foot goes, how loose the ground is and
 // how many hours a print can be read. Hooves mark grass where a boot does not.
 const give=[0,0,0,0,0,.5,.7,.85,1,.65,0,0],slump=[0,0,0,0,0,.5,.45,.8,.55,.3,0,0]
 const hours=[0,0,0,0,0,5,20,6,10,24,0,0]
 const PER_DAY=3,MOST=320,DUNG=3
 const live=new Map(),past=new Map()
 let where='',washed=0,job=null,shown=[],dung=[],centre=null,stale=true,built=-9,looked=-9,changed=false,aimed=null,aimedAt=-9,version=0
 const mix32=k=>{k=Math.imul(k^(k>>>16),0x7feb352d);k=Math.imul(k^(k>>>15),0x846ca68b);return ((k^(k>>>16))>>>0)/4294967296}
 const odds=(id,salt)=>mix32((id^Math.imul(salt,0x9e3779b1))>>>0)
 const wrap=(v,m)=>((v%m)+m)%m
 const profile=t=>typeof lifeProfiles==='undefined'?null:lifeProfiles[t]
 // Days on the clock the animals live by: the calendar alone, the shared
 // clock in company.
 const today=()=>(typeof room!=='undefined'&&room||!Number.isFinite(globalThis.garden?.days))?s.time/86400:garden.days
 function reset(){live.clear();past.clear();job=null;shown=[];dung=[];centre=null;stale=true;washed=0;aimed=null;data.fill(0,offset);changed=true;version++}
 // One point of a trail: place, when, how far along, depth, looseness, life.
 function point(m,x,y,at,along){
  const z=m.elevation(x,y),kind=m.waterDepth(x,y)>.02?0:m.surfaceMaterial(x,y,z-.055)
  return {x,y,at,along,deep:give[kind]||0,loose:slump[kind]||0,life:(hours[kind]||0)/24}
 }
 const speed=k=>.55+.55*Math.min(1.6,k)
 // Follow the animals that are awake around the player.
 function follow(m,days){
  for(const o of typeof trail==='undefined'?[]:trail.nearby()){
   const p=profile(o.type),k=o.k??o.scale
   if(!p?.foot||o.kind||o.ref?.down)continue
   const id=o.ref?.id||o.id,key=o.type+'/'+id
   let t=live.get(key)
   const down=m.waterDepth(o.x,o.y)<.12&&Math.abs(o.z-m.elevation(o.x,o.y))<.35+.5*k
   if(!down){if(t)t.lost=true;continue}
   const last=t?.points.at(-1),d=last?Math.hypot(o.x-last.x,o.y-last.y):0
   if(last&&!t.lost&&d<1)continue
   if(!t)live.set(key,t={type:o.type,id,k,members:1,points:[],live:true})
   else{live.delete(key);live.set(key,t)}
   const q=point(m,o.x,o.y,days,(last?.along||0)+Math.min(d,9))
   q.wash=washed;q.gap=!last||t.lost||d>9;t.lost=false
   t.points.push(q);if(t.points.length>260)t.points.shift()
   stale=true
  }
  while(live.size>MOST)live.delete(live.keys().next().value)
 }
 // The way a family came home this third of a day. Walk it backwards from
 // the home, bending gently and going round water and walls.
 function arrival(m,g,epoch){
  const p=profile(g.type),seed=(g.id^Math.imul(epoch,0x85ebca6b))>>>0,k=g.size
  const length=60+Math.min(360,90+240*Math.min(1.4,k))*odds(seed,1),step=2,list=[]
  let [x,y]=g.home,a=2*Math.PI*odds(seed,2),along=0
  const pace=speed(k)*86400,arrived=(epoch+odds(g.id,9))/PER_DAY
  const bend=odds(seed,4)*9
  while(along<length){
   list.push(point(m,x,y,arrived-along/pace,length-along))
   a+=.13*Math.sin(along*.05+bend)+.1*Math.sin(along*.017+bend*3)
   let ok=false
   for(const turn of [0,.4,-.4,.9,-.9,1.5,-1.5]){
    const u=x+step*Math.sin(a+turn),v=y+step*Math.cos(a+turn)
    if(!m.wildFooting(u,v))continue
    x=u;y=v;a+=turn;ok=true;break
   }
   if(!ok)break
   along+=step
  }
  if(list.length<4)return null
  list.reverse();list[0].gap=true
  return {type:g.type,id:seed,k,members:Math.max(1,Math.min(5,g.n)),points:list}
 }
 // Where the one that leads them went from home to where it is now.
 function errand(m,g,days){
  const [hx,hy]=g.home,d=Math.hypot(g.x-hx,g.y-hy)
  if(d<4||d>400)return null
  const steps=Math.ceil(d/2),bow=(odds(g.id,6)-.5)*.35*d,pace=speed(g.size)*86400,list=[]
  for(let i=0;i<=steps;i++){
   const t=i/steps,off=bow*Math.sin(Math.PI*t)+.6*Math.sin(i*.7+g.id%7),x=hx+(g.x-hx)*t-(g.y-hy)/d*off*(t<1),y=hy+(g.y-hy)*t+(g.x-hx)/d*off*(t<1)
   const q=point(m,x,y,days-(1-t)*d/pace*2.5,t*d)
   if(!m.wildFooting(x,y))q.deep=0
   q.gap=!i;list.push(q)
  }
  return {type:g.type,id:g.key,k:g.size,members:1,points:list}
 }
 // Two trails at most each frame, nearest needs first by survey order.
 function remember(m,days,x,y){
  const grounds=globalThis.wildCalls?.grounds
  if(!grounds)return
  let made=0
  for(const [key,g] of grounds){
   const foot=profile(g.type)?.foot
   if(!foot||foot.flies||Math.hypot(g.home[0]-x,g.home[1]-y)>560)continue
   const epoch=Math.floor(days*PER_DAY-odds(g.id,9))
   const old=past.get(key)
   if(old?.epoch===epoch)continue
   if(made++>=2)break
   past.set(key,{epoch,trails:[arrival(m,g,epoch),arrival(m,g,epoch-1),errand(m,g,days)].filter(Boolean)})
   stale=true
  }
  if(past.size>900)for(const key of past.keys())if(!grounds.has(key))past.delete(key)
 }
 const ageOf=(q,days)=>q.life?(days-q.at)/q.life+Math.max(0,washed-(q.wash??0)):9
 function* paint(days,x,y){
  const to=new Uint8Array(n*n*8),marks=[],heaps=[]
  // In a fixed order, so that where trails cross the same one lies on top.
  const all=[...past.values()].flatMap(v=>v.trails).sort((a,b)=>a.id-b.id).concat(...live.values())
  for(const t of all){
   const p=profile(t.type),{cm,stride}=p.foot,size=t.k/p.scale,shape=shapes.indexOf(p.foot.shape)
   const long=Math.min(.48,cm/100*size),step=Math.max(.12,stride*size),weight=Math.min(1,.62+.045*cm*size)
   // A light, quick animal: one mark holds a left and a right foot.
   const pair=step<.36&&shape!==9,pace=pair?2*step:Math.max(step,.52)
   const wide=Math.min(.28,.3*step+.12*long),pts=t.points
   const scat=scats.indexOf(p.scat),every=38+34*odds(t.id,5)
   for(let i=1;i<pts.length;i++){
    const a=pts[i-1],b=pts[i]
    if(b.gap||Math.max(Math.abs(a.x-x),Math.abs(a.y-y))>near+4)continue
    if(i%24===0)yield
    const l=Math.max(.01,b.along-a.along),dx=(b.x-a.x)/l,dy=(b.y-a.y)/l,yaw=Math.atan2(dx,dy)
    for(let j=0;j<t.members;j++){
     const side=j?((j%2?1:-1)*(.35+.25*j)*Math.min(1.6,t.k+.4)):0
     const phase=j*.37*pace,turn=odds(t.id,j+20)*6
     // Droppings lie where the walk has gone another so many metres.
     if(scat>0){
      const f=every*(1+.3*j),shift=f*odds(t.id,j+40),e=Math.floor((b.along+shift)/f)
      if(e>Math.floor((a.along+shift)/f)){
       const old=(days-b.at)/DUNG
       if(old>=0&&old<1&&(a.deep||b.deep)){
        const u=b.x+dy*side,v=b.y-dx*side
        heaps.push({x:u,y:v,k:t.k,a:Math.PI/2-yaw,scat,old,at:b.at,t,i,n:Math.floor(65535*odds(t.id,e*31+j))})
       }
      }
     }
     const q=a.deep<b.deep?a:b,age=ageOf(q,days)
     if(!q.deep||age>=1||age<0)continue
     const deep=q.deep*weight*Math.min(1,(1-age)*2.2)
     for(let c=Math.ceil((a.along+phase)/pace);c*pace-phase<b.along;c++){
      const f=c*pace-phase-a.along,foot=c&1?1:-1,rough=mix32(Math.imul(t.id+j,40503)+c)-.5
      const out=side+.25*Math.sin((a.along+f)*.23+turn)*(j?1:0)+(pair||shape===9?0:foot*wide*.5)+.03*rough
      const u=a.x+dx*f+dy*out,v=a.y+dy*f-dx*out
      if(Math.max(Math.abs(u-x),Math.abs(v-y))>near)continue
      const at=(wrap(Math.floor(u/cell),n)+wrap(Math.floor(v/cell),n)*n)*4,extra=at+n*n*4
      const strength=Math.max(1,Math.round(31*Math.min(1,deep)))
      to[at]=Math.min(255,wrap(u/cell,1)*255);to[at+1]=Math.min(255,wrap(v/cell,1)*255)
      to[at+2]=Math.round(wrap((yaw+.16*rough)/(2*Math.PI),1)*256)&255
      to[at+3]=strength*8+Math.round(7*Math.min(1,q.loose+.4*age))
      to[extra]=shape+(foot>0?16:0)+(pair?32:0);to[extra+1]=Math.min(255,Math.round(long*400))
      to[extra+2]=Math.min(255,Math.round(step*400));to[extra+3]=255
      marks.push({x:u,y:v,t,i,at:q.at,age})
     }
    }
   }
   yield
  }
  heaps.sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y));heaps.length=Math.min(80,heaps.length)
  shown=marks;dung=heaps.filter(q=>Math.hypot(q.x-x,q.y-y)<60);version++
  const a=new Uint32Array(to.buffer),b=new Uint32Array(data.buffer,data.byteOffset+offset,a.length)
  for(let i=0;i<a.length;i++)if(a[i]!==b[i]){b.set(a);changed=true;break}
 }
 // Once per game step while the player is on foot or close to the ground.
 function step(m,x,y,dt,place,rain=0){
  if(place!==where){where=place;reset()}
  if(!m?.wildFooting)return
  const days=today()
  // An hour of heavy rain takes a print away. A shower blurs it.
  if(rain>.05)washed+=dt*rain/3600
  globalThis.wildCalls?.tend(m,x,y,place)
  if(s.time-looked>.25||s.time<looked){looked=s.time;follow(m,days)}
  remember(m,days,x,y)
  const gone=!centre||Math.hypot(x-centre[0],y-centre[1])>10
  if(!job&&(gone||stale&&s.time-built>.7||s.time-built>20||s.time<built)){
   centre=[x,y];built=s.time;stale=false;job=paint(days,x,y)
  }
  if(!job)return
  const until=performance.now()+.8
  do if(job.next().done){job=null;globalThis.wildlifeClock?.signs(m);break}
  while(performance.now()<until)
 }
 // The sign the player is looking at, within a few steps.
 function aim(p,m){
  if(s.time-aimedAt<.15&&s.time>=aimedAt)return aimed
  aimedAt=s.time;aimed=null
  if(!s.walk||!shown.length&&!dung.length||!p?.basis)return null
  const [x,y]=alpine.local(p),z=alpine.height(p)+p.h,ray=p.basis[2]
  if(ray[2]>-.12)return null
  let hit
  for(let d=.6;d<7;d+=.2){const u=x+ray[0]*d,v=y+ray[1]*d;if(m.elevation(u,v)>=z+ray[2]*d){hit=[u,v,d];break}}
  if(!hit)return null
  let best=.3+.05*hit[2]
  for(const q of dung){const d=Math.hypot(q.x-hit[0],q.y-hit[1])*.7;if(d<best){best=d;aimed=q}}
  // Computers without a working graphics chip show droppings only.
  if(alpine.accelerated!==false)for(const q of shown){const d=Math.hypot(q.x-hit[0],q.y-hit[1]);if(d<best){best=d;aimed=q}}
  return aimed
 }
 const label=q=>species[q.t.type]+(q.scat?' droppings':' tracks')
 function ago(days){
  const minutes=days*1440
  return minutes<3?'just now':minutes<60?Math.round(minutes)+' minutes ago':minutes<90?'an hour ago':minutes<36*60?Math.round(minutes/60)+' hours ago':Math.round(minutes/1440)+' days ago'
 }
 const winds=['north','north-east','east','south-east','south','south-west','west','north-west']
 // Which way the maker went from here, and a spot farther along.
 function onward(q){
  const pts=q.t.points
  // A walking animal adds points at the end and old ones drop off the front.
  let i=pts.findIndex(p=>p.at>=q.at&&Math.hypot(p.x-q.x,p.y-q.y)<6);if(i<0)i=Math.min(q.i,pts.length-1)
  let end=i
  while(end+1<pts.length&&!pts[end+1].gap&&pts[end].along-pts[i].along<14)end++
  const a=pts[Math.max(0,end===i?i-1:i)],b=pts[end]
  return {x:b.x,y:b.y,way:winds[Math.round(wrap(Math.atan2(b.x-a.x,b.y-a.y)/(Math.PI/4),8))%8],on:end>i}
 }
 // Kneel and read it.
 function check(p,m){
  const q=aim(p,m)
  if(!q||!globalThis.fieldCheck)return false
  const {t}=q,life=profile(t.type)
  globalThis.signals?.report('track',()=>({species:species[t.type],kind:q.scat?'droppings':'prints',hours:Math.max(0,(today()-q.at)*24)}))
  return fieldCheck.open('track/'+t.type+'/'+t.id+'/'+q.x.toFixed(1)+'/'+q.y.toFixed(1),
   ()=>({x:q.x,y:q.y,z:m.elevation(q.x,q.y)+.05}),initial=>{
    const age=Math.max(0,today()-q.at),next=onward(q),fresh=Math.max(0,1-(q.scat?age/DUNG:q.age))
    let picture
    if(initial){
     picture=document.createElement('div');picture.className='portrait'
     picture.style.backgroundPosition=(t.type%12)*100/11+'% '+Math.floor(t.type/12)*100/11+'%'
    }
    return {kind:q.scat?'Droppings':'Tracks',title:label(q),state:'Left '+ago(age),picture,
     agenda:{heading:'Heading '+next.way,missions:[],target:next.on?{x:next.x,y:next.y,color:'#ffe9af',label:'This way'}:null},
     meters:[['sun','Freshness',fresh,fresh>.8?'Fresh':fresh>.4?'Still clear':'Fading']],
     details:[t.members>1?'About '+t.members+' together':'One animal',life.tracks||'']}
   })
 }
 return {step,reset,aim,check,label,today,onward,give,offset,
  get shown(){return shown},get droppings(){return dung},get version(){return version},get live(){return live},get past(){return past},
  get idle(){return !job&&!stale},get visible(){return shown.length>0},
  // The ground shader asks once whether anything is new to upload.
  fresh(){const v=changed;changed=false;return v}}
})()
