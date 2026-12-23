// First choose a ground target, then move the same map to a lookout.
// Only start the clock once the player's arrival transition has finished.
globalThis.worldEvents=(()=>{
 const names=['Meteor','Nuclear burst','Volcano','Fire','Tsunami','Tornado','Earthquake','Haboob','Meteor shower']
 const hint=['Water impacts send out a wave','Flash · Shock front · Crater','Raise a volcanic cone','Burns what is there · Trees can carry it into a forest fire','Push existing water outward','Moving wind funnel','Tremor through the ground','A rolling wall of desert dust','Staggered strikes · Largest lands last']
 const panel=$('eventSetup'),live=$('eventLive')
 let selected=0,target=null,queued=null,event=null,power=3,speed=1,realEntry=true,harm=false,picking=true
 const levels=Array.from($('eventLevels').children||[])
 const controls=typeof createActionDial==='function'&&createActionDial($('eventControl'),$('eventWatch'))
 if(controls){
  levels.forEach((b,i)=>{b.setAttribute('aria-label','Intensity '+(i+1));b.dataset.level=i+1})
  controls.arrange([...levels,$('eventSpeed'),$('eventHarm')])
 }
 // Game presets use the existing regional stamp and surge limits.
 const yields=['','15 kt','100 kt','1 Mt','10 Mt','50 Mt']
 const bombCount=$('eventCount')
 let salvo=1,layout=null
 // A cast from the survey lands almost at once. The long approach is for
 // a lookout on the ground, where the sky is the show.
 const castTime=2.6,castLimit=8
 let casts=0
 // Seconds the aircraft is heard and seen before it lets go.
 const inbound=9,leaving=48
 const flyTime=14,airSpeed=68,waveSpeed=343,groundSpeed=2600
 const sat=v=>Math.min(1,Math.max(0,v))
 const ramp=v=>sat(v)**2*(3-2*sat(v))
 const flashButton=$('eventFlash')
 const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
 let softFlash=!!reduced?.matches
 try{softFlash=localStorage.getItem('perigee.blastFlash')==='soft'||softFlash}catch{}
 flashButton.onclick=()=>{
  softFlash=!softFlash
  try{localStorage.setItem('perigee.blastFlash',softFlash?'soft':'bright')}catch{}
  show()
 }
 // The pilot predicts a release point in still air. Once detached, each
 // payload advances independently on the game clock. The prediction never
 // decides contact or commits a stamp.
 const quantum=1/80
 const canopyAt=age=>ramp((age-.26)/.39)
 const planeAlong=q=>q.age*airSpeed-q.lead
 function integrate(p,dt){
  const damping=Math.exp(-(.012+.30*canopyAt(p.elapsed+dt*.5))*dt)
  const forward=p.forward*damping,vertical=(p.vertical-9.81*dt)*damping
  p.along+=dt*(p.forward+forward)*.5
  p.z+=dt*(p.vertical+vertical)*.5
  p.forward=forward;p.vertical=vertical;p.elapsed+=dt
 }
 function falling(z,along=0){
  return {z,along,forward:airSpeed,vertical:0,elapsed:0}
 }
 // Bombs burst in the air. The height grows with the fireball, up to what
 // still leaves the aircraft in sight.
 const burstHeight=r=>Math.min(700,.45*r)
 const around=Array.from({length:16},(_,i)=>[Math.sin(i*Math.PI/4),Math.cos(i*Math.PI/4),i<8?.25:.5])
 // A slope beside the bomb counts as well as the ground beneath it.
 function slopeNear(q,m,y,z){
  const reach=.6*q.fuse
  return around.some(([a,b,f])=>Math.hypot(f*q.fuse,Math.max(0,z-m.terrainLevel(q.x+a*f*q.fuse,y+b*f*q.fuse)))<reach)
 }
 function payload(q,m,dt){
  q.age+=dt
  if(q.age<=0)return [0,planeAlong(q)*q.approach,q.height]
  const p=q.body
  while(p.elapsed+quantum<=q.age+1e-9){
   const lastZ=p.z,lastY=p.along
   integrate(p,quantum)
   const y=q.y+p.along*q.approach
   const bed=m.terrainLevel(q.x,y),water=m.waterDepth(q.x,y)
   const floor=Math.max(bed+Math.max(0,water),m.footing(q.x,y,lastZ+4))
   const low=p.z-q.fuse<=floor
   if(low||Math.round(p.elapsed/quantum)%5===0&&slopeNear(q,m,y,p.z)){
    const part=low?sat((lastZ-q.fuse-floor)/(lastZ-p.z)):1
    q.burst=Math.max(0,lastZ+(p.z-lastZ)*part-floor)
    const offset=(lastY+(p.along-lastY)*part)*q.approach
    q.y+=offset;q.z=floor;q.water=water;q.height=q.altitude-floor
    q.planeOffset=offset
    q.time=Math.max(0,q.age-(p.elapsed-quantum*(1-part)))
    return null
   }
  }
  const pose={...p}
  integrate(pose,Math.max(0,q.age-p.elapsed))
  return [0,pose.along*q.approach,pose.z-q.z]
 }
 function formation(q,m){
  const spacing=2*q.r+38
  q.yieldLabel=yields[q.power];q.count=salvo;q.children=[]
  for(let i=1;i<salvo;i++){
   const x=q.x+(i%2?1:-1)*Math.ceil(i/2)*spacing
   q.children.push({...q,x,z:m.terrainLevel(x,q.y),water:m.waterDepth(x,q.y),children:null,wing:true})
  }
  // Keep the entire formation clear of the sampled ridge on approach.
  const group=[q,...q.children]
  let ceiling=q.z+Math.max(0,q.water)
  for(const b of group)ceiling=Math.max(ceiling,b.z+Math.max(0,b.water))
  const fuse=burstHeight(q.r),low=ceiling
  for(const b of group)for(let i=-32;i<=32;i++)for(const side of [-.6,-.3,0,.3,.6])ceiling=Math.max(ceiling,m.terrainLevel(b.x+side*fuse,b.y-i*airSpeed*flyTime/32))
  for(const b of group){
   b.fuse=fuse;b.burst=0
   b.altitude=Math.max(low+fuse+245,ceiling+.6*fuse+60)
   b.height=b.altitude-b.z
   const predicted=falling(b.altitude)
   const contact=b.z+Math.max(0,b.water)+fuse
   do integrate(predicted,quantum)
   while(predicted.z>contact)
   b.lead=predicted.along
   b.duration=predicted.elapsed
   // A cast joins the same fall three seconds before contact.
   b.age=q.quick?Math.max(-.4,q.duration-3):-inbound
   b.time=b.age-b.duration
   b.body=falling(b.altitude,-b.lead)
  }
 }
 const meteor=()=>selected===0||selected===8
 const showerCount=[0,5,10,18,30,48]
 const radius=()=>(selected===3?[0,70,130,210,320,450]:selected===1?[0,350,650,1100,1800,2750]:[0,45,75,110,165,220])[power]
 const distance=(x,y,t)=>Math.hypot(t.x-x,t.y-y)
 const status=()=>[names[selected], 'Level '+power, speed===1?(meteor()&&!realEntry?'Cinematic':'Real time'):speed+'× faster', harm?'Damage on':'Safe']
 // Distance remaining is shared by the camera, 3D body, wake and impact.
 // Real time is deliberately game-paced. Allow time for the long crossing,
 // for the growing apparent size and for the final sweep past the lookout.
 const entryRange=110000
 const airTime=real=>real?48:12
 // All fragments start as distant points. Leave each one at least 40 s
 // in real time, extending large shows instead of bunching the impacts.
 const showTime=(real,n)=>Math.max(airTime(real),(real?40:10)+n*(real?.68:.17))
 const brightness=q=>Math.min(1,Math.max(0,(1-q.range/entryRange)*1.65))
 // Mild entry drag. The final speed is still 76% of the average
 // speed, regardless of lookout distance. Use the exact inverse to
 // age the wake along the same path as the depth-tested fireball.
 const loss=.24,exit=1-loss
 function timeLeft(q,d){
  const v=d/entryRange
  return q.duration*2*v/(exit+Math.sqrt(exit*exit+4*loss*v))
 }
 function flightRange(q,t){
  const f=Math.max(0,Math.min(1,-t/q.duration))
  return entryRange*f*(exit+loss*f)
 }
 const tiles=$('eventTiles')
 const glyphs=[
  '<path fill="#ff7944" d="M5 19 23 7l-4 7L38 3 27 22l6-5-11 17Z"/><circle cx="14" cy="26" r="11" fill="#ffbd56"/><circle cx="14" cy="26" r="7" fill="#fff4bd"/><path stroke="#ffb440" stroke-width="2" d="m4 13 12-8m12 28 7-9"/>',
  '<path fill="#ffa65d" d="m10 36 7-8-2-13h10l-2 13 7 8Z"/><ellipse cx="20" cy="24" rx="13" ry="3" fill="#e36454"/><path fill="#ffd688" d="M10 19C-3 18 1 8 9 8c3-8 19-8 22 0 10 0 10 12-1 11Z"/><ellipse cx="19" cy="9" fill="#fff4c9" rx="9" ry="5"/>',
  '<path fill="#98a7c7" d="M1 36 15 15h10l14 21Z"/><path fill="#ff7a55" d="m8 26 7-12h10l6 10-8-5-1 11-5-11Z"/><path stroke="#ffbd71" stroke-width="3" d="M20 11V2m5 9 7-6m-17 6L7 6"/>',
  '<path fill="#67cca1" d="M0 34 7 18l7 16Zm25 0 8-22 7 22Z"/><path fill="#ff7753" d="M22 2C23 11 9 12 16 23l-6-5q-6 18 10 20 17-2 9-22l-3 5Q29 10 22 2"/><path fill="#ffe489" d="M20 20q-11 15 0 17 9-1 0-17"/>',
  '<path fill="#38b4ee" d="M1 33C18 30 8 7 25 6q12-1 14 12-13-7-11 5 2 8 12 10v3H1Z"/><path fill="#c0fcff" d="M10 24Q10 4 26 4q13 0 13 14-4-9-10-5t-8-3q-6 2-11 14"/>',
  '<path fill="#b1e5ef" d="M1 5h38l-4 6-29 1Zm7 10 26-1-6 6-15 1Zm6 9 14-1-4 5h-6Zm4 7h6l-10 7Z"/><path fill="#76add3" d="m4 10 32-3-1 4-29 1Zm7 9 20-3-3 4-15 1Z"/>',
  '<path fill="#ef995c" d="M2 14 22 9 12 23l8 2-6 13-12-6Zm36-6L21 20l7 2-8 15 18-8Z"/><path stroke="#ffe6ae" stroke-width="2" fill="none" d="M1 9h5l3-6 4 5 5-4"/>',
  '<path fill="#c97845" d="M1 32q-1-11 9-12C5 6 28 2 29 15q12 0 10 17Z"/><path fill="#ffc575" d="M1 28q3-10 10-7-1-11 11-9 6 1 6 7 10 1 10 9Z"/><path fill="none" stroke="#fff2cd" stroke-width="2" stroke-linecap="round" d="M1 11h10q5-1 1-5M5 25h18q5 0 2-4M13 30h21"/>'
 ]
 glyphs.push([[1,5,.64],[18,18,.54],[2,-3,.43]].map(([x,y,k])=>'<g transform="translate('+x+' '+y+') scale('+k+')">'+glyphs[0]+'</g>').join(''))
 tiles.innerHTML=names.map((name,i)=>'<button aria-pressed="false"><svg aria-hidden="true" viewBox="0 0 40 40">'+glyphs[i]+'</svg>'+(i===8?'Shower':name)+'</button>').join('')
 Array.from(tiles.children||[]).forEach((b,i)=>b.onclick=()=>choose(i))
 const staged=[]
 const canStage=()=>target&&!target.shower&&target.kind<=2&&staged.length<7
 function addTarget(){
  if(!canStage())return
  staged.push(target);target=null;picking=true;show()
 }
 $('eventAdd').onclick=addTarget
 function commit(){
  queued=target;target=null
  if(staged.length)queued.sites=staged.splice(0)
 }
 function choose(i,preview=false){
  if(staged.length&&i>1)return
  if(target||!names[i])return
  if(selected!==i)realEntry=(i===0||i===8)&&speed===1
  selected=i;picking=preview;show()
 }
 function show(){
  const air=selected===1
  if(air!==layout){
   layout=air
   bombCount.hidden=flashButton.hidden=!air
   $('eventControl').classList.toggle('airDrop',air)
   levels.forEach((b,i)=>{
    b.textContent=air?yields[i+1]:String(i+1)
    b.setAttribute('aria-label',air?'Yield '+yields[i+1]:'Intensity '+(i+1))
   })
   if(controls)controls.arrange([...levels,...(air?[bombCount,flashButton]:[]),$('eventSpeed'),$('eventHarm')])
  }
  $('powerLabel').textContent=air?'Yield':'Intensity'
  bombCount.textContent='×'+salvo
  flashButton.textContent=softFlash?'Soft':'Bright'
  flashButton.setAttribute?.('aria-label','Flash brightness · '+flashButton.textContent)
  tiles.hidden=!picking
  Array.from(tiles.children||[]).forEach((b,i)=>b.setAttribute('aria-pressed',String(i===selected)))
  $('eventDetail').hidden=picking
  $('eventTune').hidden=!!target
  $('eventControl').classList.toggle('lookout',!!target)
  $('eventMap').hidden=!target
  $('eventMap').textContent=staged.length?'Go · Run on map':'Run on map'
  $('eventAdd').hidden=!canStage()
  $('eventPlan').hidden=!staged.length
  $('eventPlan').textContent=staged.map((q,i)=>(i+1)+' · '+(q.kind===2?q.yieldLabel+' × '+q.count:'Meteor '+q.power)).join('   /   ')
  Array.from(tiles.children||[]).forEach((b,i)=>b.hidden=b.disabled=!!staged.length&&i>1)
  $('eventEnd').hidden=!event||!!event.quick
  const [name,force,rate,safety]=status()
  $('eventIcon').innerHTML='<svg viewBox="0 0 40 40" aria-hidden="true">'+glyphs[selected]+'</svg>'
  $('eventName').textContent=name
  $('eventStep').textContent=picking?'Choose a disaster':target?'Choose how to watch':'Aim and cast'
  $('eventGround').hidden=!!target||picking
  $('eventForce').textContent=air?yields[power]+(power===5?' · Tsar Bomba':'')+' × '+salvo:selected===8?(target?1+target.children.length:'Up to '+showerCount[power])+' meteors':force
  levels.forEach((b,i)=>b.setAttribute('aria-pressed',String(i+1===power)))
  $('eventSpeed').textContent=rate
  $('eventHarm').textContent=safety
  $('eventHarm').classList.toggle('danger',harm)
  if(controls&&!target)showDialCenter($('eventWatch'),$('eventIcon'),staged.length?'Set target':'Cast')
  else $('eventWatch').textContent=target?(staged.length?'Go · Watch from here':'Watch from here'):staged.length?'Set target':'Cast'
  $('eventHint').textContent=target?'Stay on the map or aim at a lookout on the ground.':air?'Flyover · '+salvo+(salvo===1?' drop':' drops')+' · Bursts in the air':meteor()?hint[selected]+' · '+showTime(realEntry,selected===8?showerCount[power]-1:0)/speed+' s approach from the ground':hint[selected]
  globalThis.godMode?.guide?.()
 }
 function setup(enabled){
  staged.length=0
  panel.hidden=!enabled;target=null;picking=true
  if(controls)controls.clear()
  if(enabled)show()
 }
 function back(){
  if(controls)controls.clear()
  if(target)target=null
  else if(!picking)picking=true
  else if(staged.length){
   target=staged.pop();selected=target.kind-1;picking=false
   ;({power,speed,harm,realEntry}=target)
   if(target.count)salvo=target.count
  }
  else return false
  show();return true
 }
 function changeSpeed(){
  const modes=meteor()?[0,1,2,4]:[1,2,4]
  const next=modes[(modes.indexOf(meteor()&&realEntry?0:speed)+1)%modes.length]
  realEntry=next===0;speed=next||1;show()
 }
 levels.forEach((b,i)=>b.onclick=()=>{power=i+1;show()})
 function countBy(n){salvo=(salvo+4+n)%5+1;show()}
 bombCount.onclick=()=>countBy(1)
 $('eventSpeed').onclick=changeSpeed
 $('eventHarm').onclick=()=>{harm=!harm;show()}
 $('eventEnd').onclick=$('eventStop').onclick=()=>{stop();show()}
 function pick([x,y],say,descend){
  if(picking)return choose(selected)
  // The lookout freezes while navigating the map. A new valid site
  // replaces that shot. Committed terrain and water keep their history.
  if(target){
   commit();descend();return
  }
  const plan=prepareShot(x,y,say)
  if(!plan)return
  if(event)stop()
  target=plan
  globalThis.divine?.cast(globalThis.worldEvents.options()[selected])
  show()
 }
 // The cursor label and every trigger share one answer about a site.
 function refusal(x,y){
  const water=alpine.hydro().waterDepth(x,y)
  return selected===4&&water<.3?'Aim at open water':
   selected===3&&(water>.03||s.rain>.25)?'Choose dry land in fair weather':''
 }
 function prepareShot(x,y,say,quick=false){
  const reason=refusal(x,y)
  if(reason){say(reason);return null}
  const m=alpine.hydro(),kind=meteor()?1:selected+1,z=m.terrainLevel(x,y),water=m.waterDepth(x,y)
  const plan={kind,x,y,z,water,r:radius(),power,speed,harm,realEntry:realEntry&&!quick,shower:selected===8,quick}
  if(quick&&kind===1)plan.duration=castTime
  if(kind===2)formation(plan,m)
  if(plan.shower){
   plan.duration??=airTime(realEntry)
   // Freeze the landing pattern when the target is set. Changing the
   // lookout alters the approach direction, never the footprint.
   fragments(plan)
   if(!plan.shower){say('Choose open terrain away from buildings');return null}
  }
  return plan
 }
 const parts=q=>[q,...q.children||[]]
 const landed=q=>parts(q).some(p=>p.time>=0&&!p.gone)
 const lasts=q=>q.kind===1&&!q.fragment&&!q.wild&&solid()?blastModel.life(q):[0,28,plumeLife,18,0,28,24,22,48][q.kind]
 const finished=q=>q.gone||(q.kind===4?q.time>1&&!q.fire?.live.length:q.time>lasts(q))
 const over=q=>parts(q).every(finished)
 // The first shot owns the shared clock. Hand it on when that shot is
 // removed while others from the same burst are still in the air.
 function remove(gone){
  const rest=[event,...event.sites||[]].filter(q=>!gone(q))
  if(!rest.length)return stop()
  const [main,...sites]=rest
  main.secondary=false;event=main;event.sites=sites
  sites.forEach(q=>delete q.sites)
 }
 // Strike from above without leaving the survey. Meteors and bombs can
 // overlap. Weather, waves and tremors share one sky, so a new one replaces
 // whatever is running.
 function cast([x,y],say){
  if(target||staged.length||picking)return false
  const q=prepareShot(x,y,say,true)
  if(!q)return false
  q.cast=++casts
  for(const p of parts(q))p.cast=q.cast
  const overlap=event?.quick&&!event.shower&&event.kind<=2&&q.kind<=2&&!q.shower
  if(overlap)remove(over)
  if(overlap&&event){
   event.sites??=[]
   // A cloud stands for a minute and a half. The oldest makes room.
   if(event.sites.length+1>=castLimit){
    const old=[event,...event.sites].find(q=>q.time>8)
    if(old)remove(q=>q===old)
   }
   if(event.sites?.length+1>=castLimit){say('Let one land first');return false}
   const [a,b]=alpine.local(s)
   q.secondary=true;prepare(q,a,b,true);event.sites.push(q)
  }else{
   if(event)stop()
   queued=q;arrival(true)
  }
  show()
  return true
 }
 // Call off the newest shot still in the air, or a passing storm. Ground
 // that already changed belongs to the survey's undo.
 function recall(){
  if(!event?.quick)return false
  const q=[event,...event.sites||[]].findLast(q=>!landed(q)||q.kind>4||q.kind===4&&!q.fire?.edits.length)
  if(!q)return false
  if(q.kind===4)globalThis.wildfire?.douse(q.cast)
  remove(p=>p===q);show();return true
 }
 function dropCast(id){
  globalThis.wildfire?.douse(id)
  if(!event?.quick||![event,...event.sites||[]].some(q=>q.cast===id))return
  remove(q=>q.cast===id);show()
 }
 function tune(edge,x,y,dt){
  return !!(controls&&!target&&!picking&&controls.input(edge,x,y,dt))
 }
 function pad(edge,activate){
  if(edge[3]&&canStage()){addTarget();return true}
  if(edge[3]&&event&&!event.quick){$('eventEnd').onclick();return true}
  if(edge[1])return back()
  if(target&&edge[2]){launchOnMap();return true}
  if(edge[0]){if(picking)choose(selected);else activate();return true}
  if(picking)return false
  if(!target){
   if(selected===1&&(edge[14]||edge[15])){countBy(edge[15]?1:-1);return true}
   if(edge[12]||edge[13]){power=Math.max(1,Math.min(5,power+(edge[12]?1:-1)));show();return true}
   if(edge[2]||edge[10]){(edge[2]?$('eventSpeed'):$('eventHarm')).onclick();return true}
  }
  return !!(edge[12]||edge[13]||edge[14]||edge[15])
 }
 // Share the actual tracked camera angles, including meteor lead, with
 // the planning preview. Positive tilt is down in the walking camera.
 function aimAt(east,north,high,d,offsetRange,remaining=1){
  const u=offsetRange/Math.max(20,d)
  const limit=Math.min(.38,typeof W==='number'?.42*W/H:.38)
  const lead=limit*u/(u+1.1)*(.53+.47*remaining)
  return [Math.atan2(east,north)-lead,Math.max(-1.4,Math.min(1.4,-Math.atan2(high,Math.max(4,Math.hypot(east,north)))+lead*.55))]
 }
 function lookout(q,x,y,range){
  const heading=Math.atan2(q.x-x,q.y-y),a=heading+1.92
  const dx=Math.sin(a)*Math.cos(.51),dy=Math.cos(a)*Math.cos(.51),dz=Math.sin(.51)
  if(q.kind===2){
   const along=planeAlong(q),z=q.height
   return {direction:[0,1,0],angles:aimAt(q.x-x,q.y+(y<q.y?-along:along)-y,q.z+z-alpine.hydro().terrainLevel(x,y)-1.72,1,0)}
  }
  const high=q.z+dz*range+(q.kind===6||q.kind===8?28:0)-alpine.hydro().terrainLevel(x,y)-1.72
  return {direction:[dx,dy,dz],angles:aimAt(q.x+dx*range-x,q.y+dy*range-y,high,distance(x,y,q),range)}
 }
 function marker(project,x,y){
  if(panel.hidden)return
  staged.forEach((site,i)=>{
   ctx.save();ctx.strokeStyle='#99ffda';ctx.fillStyle='#99ffda';ctx.font='bold 16px system-ui'
   for(const q of [site,...site.children||[]]){
    const hit=project(q.x,q.y)
    if(!hit)continue
    ctx.beginPath();ctx.arc(hit[0],hit[1],Math.max(9,q.r*hit[2]),0,Math.PI*2);ctx.stroke()
    if(q===site)ctx.fillText(String(i+1),hit[0]-5,hit[1]+5)
   }
   ctx.restore()
  })
  if(!target)return
  const {kind,r}=target,d=distance(x,y,target),p=project(target.x,target.y)
  $('eventHint').textContent=names[selected]+' · '+Math.round(d)+' m away · '+(d>48*(2+power)&&kind===5?'Move closer for waves':d<r?'Inside target':'Lookout')
  const start=project(x,y,1.72)
  if(!start)return
  const range=kind===1?entryRange:0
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
  for(const q of target.children||[]){
   const hit=project(q.x,q.y)
   if(hit){ctx.beginPath();ctx.arc(hit[0],hit[1],Math.max(4,q.r*hit[2]),0,Math.PI*2);ctx.fill();ctx.stroke()}
  }
  ctx.setLineDash([6,6]);ctx.beginPath();ctx.moveTo(p[0],p[1]);ctx.lineTo(start[0],start[1]);ctx.stroke();ctx.restore()
 }
 // Ambient strikes use elapsed solo play time, never wall time or a
 // calendar skip. Do no terrain sampling at all between opportunities.
 const toggle=$('naturalMeteors')
 let enabled=true
 try{enabled=localStorage.getItem('perigee.meteors')!=='off'}catch{}
 const interval=()=>60*(15+20*Math.random())
 let due=interval()
 const refresh=()=>toggle.setAttribute?.('aria-checked',String(enabled))
 refresh()
 toggle.onclick=()=>{
  enabled=!enabled;refresh()
  if(enabled)due=interval()
  try{localStorage.setItem('perigee.meteors',enabled?'on':'off')}catch{}
  if(!enabled&&event?.wild)stop()
 }
 // Use the same world-space footprints as My areas, plus current beam
 // endpoints (including unsaved physics poses), civic lots and roads.
 function exclusions(){
  const areas=typeof activityAreas==='function'?activityAreas(
   forge.history().filter(({op})=>!event?.deposits?.has(op[0])),globalThis.garden?.beds?.(),84):[]
  return [...(globalThis.civic?.places||[]),...(globalThis.fieldStation?.places||[]),...areas]
 }
 function clearSite(m,x,y,r,areas){
  if(Math.hypot(x,y)<1250+r||m.roadDistance?.(x,y)<r+120)return false
  for(const a of areas)if(distance(x,y,a)<r+(a.activity?100+a.height:480))return false
  return typeof fieldcraft==='undefined'||!fieldcraft.timberNear?.(x,y,r+100)
 }
 function mountain(m,x,y){
  const z=m.terrainLevel(x,y)
  if(z<75||m.waterDepth(x,y)>.01)return false
  let lo=z,hi=z
  for(const [u,v] of [[80,0],[-80,0],[0,80],[0,-80]]){
   const h=m.terrainLevel(x+u,y+v)
   if(m.waterDepth(x+u,y+v)>.01)return false
   lo=Math.min(lo,h);hi=Math.max(hi,h)
  }
  return hi-lo>24
 }
 function ambient(actor,seconds){
  if(!enabled||target||queued||!actor.walk||(actor.body||0)!==(globalThis.groundId||0)||actor.trip||actor.swim||actor.rover||
    room||globalThis.fieldSession||globalThis.godMode?.active||globalThis.garden?.activeRate&&!garden.activeRate('clockNormal'))return
  due-=seconds
  if(due>0)return
  due=90
  const m=alpine.hydro(),[ox,oy]=alpine.local(actor)
  if(!m||actor.feet<m.terrainLevel(ox,oy)-3)return
  const areas=exclusions()
  for(let i=0;i<40;i++){
   const a=actor.yaw+(Math.random()-.5)*(i<25?1.6:4),d=1100+Math.random()*3900
   const x=Math.round(ox+Math.sin(a)*d),y=Math.round(oy+Math.cos(a)*d)
   if(!clearSite(m,x,y,130,areas)||!mountain(m,x,y))continue
   const q={kind:1,wild:true,x,y,z:m.terrainLevel(x,y),water:0,r:10,power:1,speed:1,harm:false,
    heading:a,actor,aim:false,realEntry:true,scale:500,duration:airTime(true),shower:Math.random()<.24}
   q.time=-q.duration
   if(q.shower)fragments(q,areas)
   orient(q,ox,oy)
   event=q;live.hidden=false;due=interval()
   return
  }
 }
 // Leading fragments follow nearby paths and hit in a staggered fan.
 // The main body lands last so a later edit cannot kill its water surge.
 function fragments(q,areas=exclusions()){
  const m=alpine.hydro(),n=q.wild?3:Math.min(showerCount[q.power],m.showerCapacity())-1
  const spread=q.wild?90:q.r*1.55
  q.children=[]
  const rotation=Math.random()*2*Math.PI
  for(let i=0;i<n;i++){
   // Randomize the footprint within equal-area rings. Keep the chosen
   // primary target fixed and avoid overlaps even for a dense shower.
   const a=rotation+i*2.4+(Math.random()-.5)*.35
   const span=spread*Math.sqrt(1+.31*i+.25*Math.random())
   const x=Math.round(q.x+Math.sin(a)*span),y=Math.round(q.y+Math.cos(a)*span)
   const r=q.wild?6:Math.round(q.r*(.22+.18*Math.random()))
   if(!clearSite(m,x,y,r,areas)||q.wild&&!mountain(m,x,y))continue

   if(q.children.some(p=>Math.hypot(p.x-x,p.y-y)<r+p.r))continue
   q.children.push({kind:1,x,y,r,z:m.terrainLevel(x,y),water:m.waterDepth(x,y),i,
    speed:q.speed,harm:q.harm,power:Math.max(1,q.power-2),realEntry:q.realEntry,
    scale:q.scale,wild:q.wild,fragment:true})
  }
  const count=q.children.length
  q.shower=count>0
  if(!count)return
  q.duration=q.quick?castTime+count*.17:showTime(q.realEntry,count)
  q.time=-q.duration
  const start=q.quick?castTime:q.realEntry?40:10,step=(q.duration-start)/count
  q.children.forEach((child,i)=>{
   child.duration=start+(i+.35*Math.random())*step
   child.time=-child.duration
  })
 }
 function orient(q,x,y){
  q.direction=lookout(q,x,y,0).direction
  if(q.kind===2)q.approach=y<q.y?-1:1
  for(const child of q.children||[]){
   if(q.kind===2){child.direction=q.direction;child.approach=q.approach;continue}
   const i=child.i,az=q.heading+1.92+.73*((.617*i+.28)%1-.5),el=.31+.43*((.351*i+.65)%1)
   child.direction=[Math.sin(az)*Math.cos(el),Math.cos(az)*Math.cos(el),Math.sin(el)]
   child.scale=q.scale
  }
 }
 function launchOnMap(){
  if(!target||picking)return
  commit()
  arrival(true)
  show()
 }
 $('eventMap').onclick=launchOnMap
 function arrival(onMap=false){
  if(!queued)return
  const q=event=queued;queued=null
  const [x,y]=alpine.local(s)
  for(const site of q.sites||[]){
   site.secondary=true
   prepare(site,x,y,onMap)
  }
  prepare(q,x,y,onMap)
  if(!onMap){
   s.third=false;s.yaw=q.heading;s.tilt=-.04;s.walkOrbit=0
   firstPerson=true
  }
  live.hidden=false
  if(q.kind===1||q.kind===2){alpine.warmBlasts?.();if(typeof ac!=='undefined')globalThis.blastAudio?.warm(ac)}
  step(s,0)
 }
 function prepare(q,x,y,onMap){
  q.actor=s;q.onMap=onMap;q.aim=!onMap&&!q.secondary;q.heading=Math.atan2(q.x-x,q.y-y)
  if(q.kind===1){
   q.scale=500
   q.duration??=airTime(q.realEntry)
  }
  q.time=q.kind===1?-q.duration:q.kind===2?q.time:q.quick?-.6:-2.5
  orient(q,x,y)
 }
 // While suspended the strike keeps its clock and leaves the scene. A storm
 // returns its own weather, so nothing of it is drawn or simulated.
 let suspended=false,shelved=null
 function hold(on){
  if(on===suspended)return
  suspended=on
  if(on){
   shelved=s.eventStorm||null
   if(shelved)delete s.eventStorm
   alpine.hydro()?.eventPose?.(0,0,0,0,0,0,0,0,0)
  }else if(shelved){
   if(event)s.eventStorm=shelved
   shelved=null
  }
 }
 function strikeTime(q){
  const time=q.time>=0&&globalThis.eventWatch?.span?.(globalThis.worldEvents?.timing)
  return time?'  ·  '+time:''
 }
 function stop(){
  shelved=null
  staged.length=0
  queued=target=null
  if(!event)return
  const q=event
  q.time=100
  if(q.actor?.eventStorm)delete q.actor.eventStorm
  event=null;live.hidden=true
  if(typeof ac!=='undefined')globalThis.blastAudio?.fade(ac)
  alpine.hydro()?.eventPose?.(0,0,0,0,0,0,0,0,0)
 }
 function impact(q,m){
  const {x,y,kind,r,power,speed}=q
  if(kind===1||kind===2){
   const id=forge.godEdit(x,y,r,44,null,true)
   if(!id)return false
   if(q.cast)globalThis.godMode?.record?.(id,q.cast)
   if(event.shower)(event.deposits??=new Set()).add(id)
   if(q.water>=.3&&!q.fragment)m.startSurge(x,y,power,speed)
  }
  if(kind===3){
   const id=forge.godEdit(x,y,r,45)
   if(!id)return false
   if(q.cast)globalThis.godMode?.record?.(id,q.cast)
  }
  if(kind===4){
   q.fire=globalThis.wildfire?.ignite(x,y,{power,speed,cast:q.cast})
   if(!q.fire)return false
  }
  // Heat outlives the shot. Leave the fires of a passing wild meteor out,
  // because nobody chose them.
  const hot={cast:q.cast,speed}
  if(kind===2)globalThis.wildfire?.blast(x,y,r,power,hot)
  if((kind===1&&!q.wild&&!q.fragment||kind===3)&&q.water<.3){
   const a=Math.random()*6.283
   globalThis.wildfire?.ignite(x+Math.sin(a)*r*1.12,y+Math.cos(a)*r*1.12,{...hot,power:Math.min(3,power),spot:8,reach:r*1.5+40})
  }
  if(kind===5&&!m.startSurge(x,y,power,speed))return false
  if(kind===6)s.eventStorm={power,u:x,v:y}
  if(kind===8){
   const [a,b]=alpine.local(s)
   q.startDistance=distance(a,b,q)
   s.eventStorm={kind:5,power,u:a,v:b,dir:q.heading,wall:q.startDistance}
  }
  if(kind===7)motionFx.epicentre(x,y,power,q)
  // Only committed impacts supply air. The handoff outlives this shot.
  if(kind===1&&!q.fragment)globalThis.atmosphere?.emit?.('smoke',x,y,q.z,r,power,'meteor')
  if(kind===2)globalThis.atmosphere?.emit?.('fallout',x,y,q.z,r*1.25,power,null,undefined,q.water>=.3)
  if(kind===3)globalThis.atmosphere?.emit?.('ash',x,y,q.z,r,power)
  if(kind===6)globalThis.atmosphere?.emit?.('tornado',x,y,q.z,370+90*power,power)
  return true
 }
 function step(actor,seconds,jump=false){
  // A jump carries an existing strike through impact exactly once. It
  // must never spawn new ambient strikes over the skipped interval.
  if(!event){if(!jump&&!suspended)ambient(actor,seconds);seconds=0}
  const main=event
  if(!main)return
  if(actor!==main.actor||(actor.body||0)!==(globalThis.groundId||0)||actor.trip||!actor.walk&&!main.onMap||room||main.wild&&globalThis.fieldSession)return stop()
  if(suspended)return
  const m=alpine.hydro(),[x,y]=alpine.local(actor)
  const groups=main.sites?[main,...main.sites]:[main]
  if(main.sites)m.eventPose(0,0,0,0,0,0,0,0,0)
  for(const site of groups){
   const dt=seconds*site.speed
   if(!site.gone)advance(site,actor,m,x,y,dt)
   if(!event)return
   for(const child of site.children||[]){
    if(!child.gone)advance(child,actor,m,x,y,dt)
    if(!event)return
   }
  }
  // Several impacts can reach the same listener on a single tick.
  // Keep the nearest of overlapping arrivals, then allow later echoes.
  if(main.boom){
   const {range,pan,power,wing}=main.boom
   if(main.time>=(main.nextBoom??-Infinity)){
    trailSound('nuclear',1,range,{power,pan,small:wing})
    shaken(main,Math.min(1,(.77+.09*power)/Math.sqrt(1+range/1650))*(wing?.5:1))
    main.nextBoom=main.time+.18*main.speed
   }
   main.boom=null
  }
  const {time:t,kind,speed,harm}=main
  const title=kind===2?main.yieldLabel+' × '+main.count+' · '+(main.age<0?'Inbound':t<0?canopyAt(main.age)>.5?'Chute open':'Released':main.heard?'Impact':'Shock wave'):(main.wild?'Wild ':'')+(main.shower?names[8]+' × '+(1+main.children.length):names[kind-1])
  $('eventReadout').textContent=title+'  ·  '+(t<0?(-t).toFixed(1)+' s':Math.round(distance(x,y,main))+' m')+
   (main.wild?'': '  ·  '+speed*(typeof skyTime==='undefined'?1:skyTime.speed)+'×'+(harm?'':'  ·  Safe'))+
   strikeTime(main)
  if(groups.every(over)){
   stop()
   if(!panel.hidden)show()
  }
 }
 // A front reached the player. A weaker one never cuts a strong shake short.
 function shaken(main,strength){
  const left=main.kickAt==null?0:main.kickStrength*Math.exp((main.kickAt-main.time)/main.speed/1.4)
  if(strength<=left)return
  main.kickAt=main.time;main.kickStrength=strength
  if(!still())globalThis.instruments?.quake?.(strength)
 }
 const still=()=>softFlash||!!reduced?.matches
 function advance(q,actor,m,x,y,dt){
  const prev=q.time
  let drop=null
  if(q.kind===2&&prev<0){
   drop=payload(q,m,dt)
   if(drop)q.time=Math.min(-.001,q.age-q.duration)
  }else{
   q.time=Math.abs(prev+dt)<1e-9?0:prev+dt
   if(q.kind===2)q.age+=dt
  }
  const t=q.time
  const {kind,r,power}=q,d=distance(x,y,q)
  if(t>=0&&prev<0){
   // Recheck on contact. A workshop could have been built or moved
   // during the approach. Never retarget an object already in flight.
   if((q.wild||q.fragment)&&(!clearSite(m,q.x,q.y,r,exclusions())||
     q.wild&&(d<450||!mountain(m,q.x,q.y)||Math.abs(m.terrainLevel(q.x,q.y)-q.z)>1))){
    if(q.fragment){q.gone=true;return}
    return stop()
   }
   if(!impact(q,m)){
    if(event.sites){q.gone=true;return}
    if(q.fragment){q.gone=true;return}
    stop();if(!q.wild)notify('Event needs a different site');return
   }
  }
  // A storm crosses the selected point and continues through the valley.
  const storm=kind===6||kind===8
  const sweep=storm?Math.max(0,t)*(kind===6?4+power:4+7*(power-1)/4):0
  if(kind===8&&actor.eventStorm?.kind===5)actor.eventStorm.wall=q.startDistance-sweep
  q.u=q.x-Math.sin(q.heading)*sweep;q.v=q.y-Math.cos(q.heading)*sweep
  if(kind===6&&actor.eventStorm)Object.assign(actor.eventStorm,{u:q.u,v:q.v})
  const toward=q.range=kind===1?flightRange(q,t):0
  const [dx,dy,dz]=q.direction
  const east=q.u+dx*toward-x,north=q.v+dy*toward-y
  const ground=q.z-alpine.height(actor)-(actor.walk?1.72+(actor.jump||0):actor.h)
  q.drop=drop
  const lift=kind===2&&t>=0?q.burst+.72*columnHeight(q):0
  const high=ground+dz*toward+(storm?28:kind===3?Math.min(1,Math.max(0,t))*r*.4:lift)
  if(q.aim){
   // Any deliberate look input releases tracking immediately.
   if(q.yaw!=null&&(Math.abs(Math.sin((actor.yaw-q.yaw)/2))>.003||Math.abs(actor.tilt-q.pitch)>.006))q.aim=false
   else{
    // Frame the destination slightly ahead of the fireball. Lead
    // decays at contact so the view arrives at the crater with it.
    const [facing,tilt]=aimAt(east,north+(drop?.[1]||0),high+(drop?.[2]||0),d,toward,toward?-t/q.duration:0)
    const k=prev===t||kind===1?1:1-Math.exp(-(drop?24:12)*dt),angle=facing-actor.yaw
    actor.yaw+=Math.atan2(Math.sin(angle),Math.cos(angle))*k
    actor.tilt+=(tilt-actor.tilt)*k
    actor.tilt=Math.max(-1.4,Math.min(1.4,actor.tilt))
    q.yaw=actor.yaw;q.pitch=actor.tilt
   }
  }
  if(t>(kind===2?29:1.2)&&kind!==6)q.aim=false
  const path=drop||q.direction,rangeArg=kind===2&&t<leaving?q.height:toward
  if(q.fragment||q.wing||q.secondary)m.showerPose(q.x,q.y,q.z,...path,r,t,rangeArg,q.water,kind)
  else m.eventPose(kind===8?0:kind,q.x,q.y,q.z,...path,r,t,rangeArg,q.water)
  if(kind===2&&rangeArg)m.eventPlane(planeAlong(q)*q.approach-(q.planeOffset||0),q.approach,canopyAt(q.age))
  const range=Math.hypot(d,ground+(t>=0&&q.burst||0))
  // Light arrives on contact. The sound, visible front and optional
  // player response all travel on one clock, even at 2× or 4×.
  q.front=waveSpeed*t
  // The ground carries it first, as a low shudder underfoot.
  if((kind===2||kind===1&&!q.wing)&&t>=0&&!q.felt&&t*groundSpeed>=range){
   q.felt=true
   const gap=range*(1/waveSpeed-1/groundSpeed)/q.speed
   const force=Math.min(1,Math.sqrt(r/(range+r))*(kind===2?1:1.25))
   if(gap>.35&&force>.12&&!actor.jump&&!actor.swim&&event.tremorAt==null){
    event.tremorAt=event.time;event.tremorStrength=force
    globalThis.groundTremor?.(force,Math.min(4,gap))
    if(!still())globalThis.instruments?.quake?.(force*.4,true)
   }
  }
  if(kind!==8&&q.front>=range&&!q.heard){
   q.heard=true
   if(kind===2){
    q.crossed=t
    if(!event.boom||event.boom.range>range)event.boom={
     range,power,wing:!!q.wing,pan:Math.sin(Math.atan2(q.x-x,q.y-y)-actor.yaw)
    }
   }else if(kind<=3){
    // One rumble envelope per short cluster of arrivals.
    if(!q.wing&&(!q.fragment||event.time>=(event.nextBoom??-Infinity))){
     if(q.fragment)event.nextBoom=event.time+.25*event.speed
     const pan=Math.sin(Math.atan2(q.x-x,q.y-y)-actor.yaw)
     trailSound(kind===3?'eruption':q.water>=.3?'seaImpact':'meteor',1,range,{power,pan,small:q.fragment||q.wild})
     if(kind===1)shaken(event,Math.min(1,(.6+.1*power)/Math.sqrt(1+range/(120+2.4*r)))*(q.fragment||q.wild?.4:1))
    }
   }else trailSound(kind===5?'splash':'rumble',.91)
  }
  if(t>=0&&q.harm&&!q.hit){
   const delta=storm?Math.hypot(east,north):d
   const reach=storm?28+9*power:kind===7?1250:kind===2?3*r:r*1.8
   const exposed=kind===4?!!globalThis.wildfire?.heatAt(x,y):kind===2?q.crossed===t&&range<reach:kind===5?d<48*(2+power)&&actor.swim&&m.terrainLevel(x,y)>q.z+.12:
    delta<reach&&t>=delta/(kind===7?1500:kind===3?24:waveSpeed)
   if(exposed){
    q.hit=true
    if(trail.eventHit(Math.ceil((kind===5?5:28)*power*Math.max(.15,1-delta/reach)),1,names[kind-1]))return stop()
   }
  }

 }
 // A short leader stays out of the sightline. Use the same world position
 // as the mesh, including shoulder offset and the moving dust front.
 function guide(p){
  if(hidden||paused||p.mirror||(p.body||0)!==(globalThis.groundId||0)||p.h>1200||globalThis.godMode?.active)return
  const q=event,storm=alpine.stormTarget
  if(!q&&!storm)return
  let x,y,z,label
  if(storm&&(!q||(q.kind===6||q.kind===8)&&q.time>=0)){
   ;[x,y,z,label]=storm
  }else if(q){
   const [dx,dy,dz]=q.direction
   x=q.u+dx*q.range;y=q.v+dy*q.range;z=q.z+dz*q.range
   if(q.kind===3)z+=Math.min(1,Math.max(0,q.time))*q.r*.4
   label=(q.shower?names[8]:names[q.kind-1])+(q.time<0?' incoming':q.kind===1?' impact':'')
   if(q.drop){
    y+=q.drop[1];z+=q.drop[2];label=q.age<0?'Aircraft inbound':canopyAt(q.age)>.5?'Chute open':'Bomb falling'
   }
   if(q.time>3&&(q.kind===1||q.kind===2))return
  }else return
  const [a,b]=alpine.local(p),d=p.shoulder||[0,0,0]
  const [u,v,w]=toBasis(p.basis,[x-a-d[0],y-b-d[1],z-alpine.height(p)-p.h-d[2]])
  const scale=Math.min(dpr,W/365,H/250),k=H/p.fov/Math.max(.1,w)
  const limitX=W*.46,limitY=H*.34
  let dx=u*k,dy=-v*k
  const outside=w<.1||Math.abs(dx)>limitX||Math.abs(dy)>limitY
  if(outside){
   if(w<=0&&Math.abs(u)<.1)dx=1
   const t=Math.max(Math.abs(dx)/limitX,Math.abs(dy)/limitY)||1
   dx/=t;dy/=t
  }
  const x0=W/2+dx,y0=H/2+dy
  ctx.save();ctx.translate(x0,y0);ctx.scale(scale,scale)
  ctx.font='600 12px Space, system-ui';ctx.textBaseline='middle'
  const width=ctx.measureText(label).width+18
  const side=dx>0?-1:1,rise=dy>0?-1:1
  const left=side>0?29:-29-width,top=rise*31
  ctx.lineWidth=1.25;ctx.strokeStyle='#ffe4abcc';ctx.fillStyle='#ffdea2'
  ctx.beginPath();ctx.moveTo(side*8,rise*8);ctx.lineTo(side*29,top);ctx.stroke()
  ctx.beginPath()
  if(outside){
   ctx.save();ctx.rotate(Math.atan2(dy,dx));ctx.moveTo(5,0);ctx.lineTo(-5,4);ctx.lineTo(-5,-4);ctx.fill();ctx.restore()
  }else if(!q?.drop){ctx.arc(0,0,5,0,Math.PI*2);ctx.stroke()}
  ctx.fillStyle='#081e2dd9';ctx.beginPath();ctx.roundRect(left,top-11,width,22,10);ctx.fill()
  ctx.fillStyle='#ffe4b5';ctx.fillText(label,left+9,top+.5);ctx.restore()
 }
 // A small, reusable density texture. Only generated for a meteor.
 // Project the individual eddies along the 3D flight path each frame.
 let clouds,veil
 function plumeTextures(){
  const tile=document.createElement('canvas')
  tile.width=tile.height=96
  const pen=tile.getContext('2d')
  let seed=77
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  for(let j=0;j<160;j++){
   const a=random()*6.283,d=32*Math.sqrt(random()),r=4+random()*13
   const x=48+d*Math.cos(a),y=48+d*Math.sin(a)
   const g=pen.createRadialGradient(x,y,0,x,y,r)
   g.addColorStop(0,'rgba(255,255,255,'+(.19+.68*random())*(1-d/45)+')')
   g.addColorStop(1,'rgba(255,255,255,0)')
   pen.fillStyle=g;pen.fillRect(x-r,y-r,2*r,2*r)
  }
  return ['#625964','#fff0db','#ff8f39','#d6f6ff','#dbb07b'].map(color=>{
   const canvas=document.createElement('canvas')
   canvas.width=canvas.height=96
   const c=canvas.getContext('2d')
   c.drawImage(tile,0,0);c.globalCompositeOperation='source-in'
   c.fillStyle=color;c.fillRect(0,0,96,96)
   return canvas
  })
 }
 function cloud(i,x,y,r,opacity){
  if(opacity<.008||r<.35||x+r<0||x-r>W||y+r<0||y-r>H)return
  const ctx=veil
  ctx.globalAlpha=Math.min(1,opacity)
  ctx.drawImage(clouds[i],x-r,y-r,2*r,2*r)
 }
 // The same cloud as a loose puff with its own distance (puffs.js).
 function puff(puffs,depth,i,x,y,r,opacity,glow=false){
  if(opacity<.008||r<.35||x+r<0||x-r>W||y+r<0||y-r>H)return
  puffs.push([depth,x/W,y/H,r/W,r/H,opacity,clouds[i],glow])
 }
 function wake(q,at,pos,r){
  const ctx=veil
  if(q.range>=entryRange||q.time>=5)return
  const [x,y,k]=pos
  // The far end passes behind the camera when tracking a close hit.
  // Clip in world space before interpolating perspective and trail age.
  let far=entryRange,end=at(far)
  const onScreen=p=>p&&Math.hypot(p[0]-x,p[1]-y)<=Math.hypot(W,H)*1.23
  if(!onScreen(end)){
   let near=q.range
   for(let i=0;i<18;i++){
    const mid=(near+far)*.5
    if(onScreen(at(mid)))near=mid
    else far=mid
   }
   far=near;end=at(far)
  }
  const dx=end[0]-x,dy=end[1]-y,length=Math.hypot(dx,dy)
  if(length<1)return
  // Spacing is measured on screen, but age, turbulence and width are
  // functions of the point that actually passed through the atmosphere.
  const n=Math.min(116,Math.ceil(length/Math.max(1.4,H*.0055)))
  const tx=dx/length,ty=dy/length
  const stride=length/n
  const cooling=q.realEntry?1.5:1
  for(let j=n;j>=1;j--){
   const f=j/n,scale=k*(1-f)+end[2]*f
   const range=q.range+(far-q.range)*end[2]*f/scale
   const age=(q.time+timeLeft(q,range))/cooling
   if(age>=8||age<0)continue
   const phase=Math.log1p(range/q.scale)*10
   const roll=.65*Math.sin(phase+age*.9)+.35*Math.sin(phase*2.6-age*1.3)
   const hot=Math.exp(-age*2.35-Math.max(0,q.time)*3.2)
   const spread=1+Math.min(age,4)*.36
   const width=Math.max(stride*1.8,Math.min(.125*H,(r*scale/k+H*.0028)*spread))*(1+.2*roll)
   const curl=Math.sin(phase*3.6+age)*Math.min(1,age)
   const drift=(.28*roll+.24*Math.sin(phase*.32))*width*Math.min(2.8,age*1.8)
   const u=x+f*dx-ty*drift,v=y+f*dy+tx*drift
   const alpha=Math.min(1,2.05*stride/width)*(1-age/8)*Math.max(0,1-q.time/5)
   ctx.globalCompositeOperation='source-over'
   cloud(0,u,v,width*1.35,alpha*.54*(1-hot))
   cloud(1,u-ty*width*(.24+.15*curl),v+tx*width*(.24+.15*curl),width,alpha*.58*(1-hot))
   cloud(0,u+ty*width*.55*roll,v-tx*width*.55*roll,width*(.56+.19*curl),alpha*.52*(1-hot))
   if(hot>.02){
    ctx.globalCompositeOperation='lighter'
    cloud(2,u,v,1.42*width,alpha*hot*.81)
    cloud(1,u,v,width*.58,alpha*hot*hot*.57)
   }
  }
  if(q.time>=0)return
  // Thin hot centre, fading to the colder trail. Its tip cannot
  // extend beyond the distance already travelled.
  const warm=at(Math.min(far,flightRange(q,Math.max(-q.duration,q.time-1.3*cooling))))
  if(!warm)return
  const len=Math.hypot(warm[0]-x,warm[1]-y)
  if(len<1)return
  ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(dy,dx))
  const heat=ctx.createLinearGradient(0,0,len,0)
  heat.addColorStop(0,'#ffec9f');heat.addColorStop(.28,'#ff803a9c');heat.addColorStop(1,'#fa532000')
  ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.88;ctx.fillStyle=heat
  ctx.beginPath();ctx.moveTo(0,-r*.76);ctx.lineTo(len,0);ctx.lineTo(0,r*.76);ctx.fill()
  ctx.restore()
 }
 // A column of entrained dust feeds a rolling torus. The hot face
 // cools into an ashy cap, still climbing as the ground flash fades.
 // Keep the bright initial pulse brief. The subsequent lift, wind and
 // overturn of the cap are separate, much slower motions in world space.
 const plumeLife=95
 function columnHeight(q){
  const t=q.time
  return q.r*(.42*(1-Math.exp(-1.1*t))+4.15*(1-Math.exp(-.055*t)))
 }
 function column(p,e,n,z,q,bloom){
  const ctx=veil,t=q.time,wet=q.water>=.3,r=q.r
  const swell=1-Math.exp(-2.8*Math.sqrt(t)),rise=1-Math.exp(-.058*t)
  q.wind??=globalThis.atmosphere?.wind?.(q.x,q.y)||[0,0]
  const height=columnHeight(q)+q.burst,wind=q.wind[0]*t,north=q.wind[1]*t
  const fade=Math.min(1,(plumeLife-t)/17),heat=Math.exp(-.147*t)
  const radius=r*(.52*swell+rise*1.21)
  const center=pointInView(p,e+wind,n+north,z+height)
  bloom(H*1.12,'#ffefca',(softFlash?.09:.64)*Math.exp(-2.7*t))
  if(radius<.1)return
  const angle=Math.atan2(n,e)
  ctx.globalCompositeOperation='source-over'
  // A skirt stays on the terrain as the incandescent dome lifts away.
  if(t<27)for(let j=0;j<36;j++){
   const a=j*2.39996,d=r*(.57+2.1*(1-Math.exp(-t*.19)))*swell*(1+.13*Math.sin(7*a))
   const pt=pointInView(p,e+d*Math.cos(a),n+d*Math.sin(a),z+r*swell*(.05+.19*(j%5)/5))
   if(!pt)continue
   const [x,y,k]=pt,w=Math.min(.42*H,k*r*swell*(.31+.35*rise))
   const alpha=.76*(1-t/27)
   cloud(wet?3:0,x,y,w,alpha)
   cloud(wet?1:4,x,y-w*.22,w*.94,alpha*.85)
  }
  // A narrowing updraft draws dust from below, then spreads under the cap.
  for(let j=0;j<36;j++){
   const u=(j/36+t*.037)%1,a=2.39996*j,d=(.045+.035*Math.sin(3*a))*r
   const pt=pointInView(p,e+wind*u+d*Math.cos(a),n+north*u+d*Math.sin(a),z+height*u)
   if(!pt)continue
   const [x,y,k]=pt,w=Math.min(.5*H,k*radius*(.27+.21*(2*u-1)**2+.055*Math.cos(a)))
   const alpha=fade*Math.min(1,t*.69)*Math.min(1,14*(1-u),.4+12*u)
   cloud(wet?3:0,x,y,w,alpha*.85)
   cloud(4,x-.13*w,y-.12*w,w*.91,alpha*.38)
   cloud(1,x-.29*w,y-.19*w,w*.7,alpha*.31)
  }
  // Continuously rolling lobes surrounding a hot core. Project the
  // underside, rim and sunlit tops independently so the shape has depth.
  for(let j=0;j<66;j++){
   const a=j*2.39996,f=j*.75487766%1,phase=.24*t+j*3.73
   const roll=Math.cos(phase),lift=Math.sin(phase)
   const d=radius*(.16+(.65+rise*.28)*f+.15*roll),high=height+radius*(.25*lift+.27-.46*f)
   const pt=pointInView(p,e+d*Math.cos(a)+wind,n+north+d*Math.sin(a),z+high)
   if(!pt)continue
   const [x,y,k]=pt,w=Math.min(.85*H,k*radius*(.84-.27*f+.1*roll))
   const lit=.52-.21*Math.cos(a-angle)+.21*lift
   cloud(0,x,y,w,fade)
   cloud(wet?3:4,x-.04*w,y-.16*w,w*.97,fade*lit)
   cloud(1,x-.09*w,y-.31*w,w*.73,fade*lit*.86)
   if(t<24){
    cloud(2,x,y+.08*w,w*.99,heat*(1.8+.6*lift))
    cloud(1,x,y,w*.72,heat*heat*1.24)
   }
  }
  // The dome starts almost featureless. Its irregular bright patches
  // break into the cooler cloud as the underside becomes visible.
  if(center&&t<24){
   const [x,y,k]=center,w=Math.min(H,k*radius)
   ctx.globalCompositeOperation='lighter'
   if(t<8){
    const core=ctx.createRadialGradient(x,y,0,x,y,w*1.17)
    core.addColorStop(0,'#fffddc');core.addColorStop(.69,'#ffde91')
    core.addColorStop(.93,'#ff6521aa');core.addColorStop(1,'#ff310000')
    ctx.globalAlpha=Math.exp(-t*.44);ctx.fillStyle=core
    ctx.fillRect(x-w*1.2,y-w*1.2,w*2.4,w*2.4)
   }
   bloom(w*2.35,'#ff7836',heat*.82,x,y)
   bloom(w*1.4,'#fff2ac',heat*heat*1.4,x,y)
  }
 }
 // Use the listener crossing once, even if the player flies through
 // the front again. This offset is applied to the camera only.
 function kick(p){
  const q=event
  if(!q||q.kickAt==null&&q.tremorAt==null||still()||!p.walk)return
  let pitch=0,roll=0
  const age=at=>at==null?9:(q.time-at)/q.speed
  const hit=age(q.kickAt),low=age(q.tremorAt)
  // The front throws the head back once. Then everything rattles, and the
  // roar keeps a slower tremble going for some seconds.
  if(hit<8){
   const k=q.kickStrength,snap=Math.exp(-7*hit),rattle=Math.exp(-2.3*hit),hum=Math.exp(-hit/2.1)*ramp(hit/.4)*ramp((8-hit)/2)
   pitch+=k*(.052*snap*Math.sin(Math.min(Math.PI,15*hit))+rattle*(.017*Math.sin(37*hit)+.009*Math.cos(61*hit))+hum*(.0032*Math.sin(23*hit)+.0024*Math.sin(39.7*hit+1)))
   roll+=k*(rattle*(.014*Math.sin(29*hit+.6)-.006*Math.sin(53*hit))+hum*.003*Math.sin(17.3*hit+2))
  }
  if(low<5){
   const k=q.tremorStrength*ramp(low/.6)*Math.exp(-low/1.7)*ramp((5-low)/2)
   pitch+=k*(.0052*Math.sin(41*low)+.0035*Math.sin(27.7*low+1));roll+=k*.0045*Math.sin(33*low+2)
  }
  if(!pitch&&!roll)return
  const turn=(a,b,angle)=>{
   const c=Math.cos(angle),n=Math.sin(angle)
   return [a.map((v,i)=>v*c-b[i]*n),b.map((v,i)=>v*c+a[i]*n)]
  }
  let [right,up,front]=p.basis
  ;[up,front]=turn(up,front,pitch);[right,up]=turn(right,up,roll)
  p.basis=[right,up,front]
 }
 // One exposure for the entire salvo. Cache the opening sightline so
 // turning back towards the cloud cannot trigger a second flash.
 const luminous=q=>q.kind===2||q.kind===1&&!q.wild&&solid()
 function exposure(p){
  const main=event?.sites?[event,...event.sites].find(q=>luminous(q)&&!q.gone&&q.time>=0):event
  if(!main||!luminous(main)||main.time<0||!p.walk||p.mirror||!p.basis||globalThis.godMode?.active)return
  const t=main.time/main.speed
  if(t<1.6){
   if(!main.light){
    const [x,y]=alpine.local(p),z=alpine.height(p)+p.h
    const forward=p.basis[2],m=alpine.hydro()
    let light=main.light={power:0}
    for(const q of [main,...main.children||[]]){
     const e=q.x-x,n=q.y-y,h=q.z+(q.burst||0)+.08*q.r-z
     const dist=Math.max(1,Math.hypot(e,n,h))
     const bearing=(forward[0]*e+forward[1]*n+forward[2]*h)/dist
     // A rock turns to light too, over a far smaller circle.
     const wide=q.kind===2?1100+10*q.r:260+7*q.r
     let power=ramp((bearing-.42)/.52)*Math.min(q.kind===2?1:.8,1.24/Math.sqrt(1+(dist/wide)**2))
     if(power<=light.power)continue
     // One short visibility probe at detonation, never per frame.
     for(let j=1;j<=24;j++){
      const f=(j/25)**2
      if(m.terrainLevel(x+f*e,y+f*n)>z+f*h+.7){power*=.16;break}
     }
     if(power>light.power){
      const spot=pointInView(p,e,n,h)
      light=main.light={power,x:spot?spot[0]/W:.5,y:spot?spot[1]/H:.5}
     }
    }
   }
   const light=main.light
   if(light.power>.01){
    const strength=light.power*(softFlash?.11:1)
    const decay=Math.max(0,t-.085)
    ctx.save()
    ctx.globalAlpha=strength*Math.exp(-decay*6.8)
    ctx.fillStyle='#fffdf5';ctx.fillRect(0,0,W,H)
    const x=W*light.x,y=H*light.y
    const glow=ctx.createRadialGradient(x,y,0,x,y,H*(1.8-.55*ramp(t)))
    glow.addColorStop(0,'#fffef0');glow.addColorStop(.24,'#ffe3ae');glow.addColorStop(1,'#ff904500')
    ctx.globalAlpha=strength*.92*Math.exp(-decay*2.85)
    ctx.fillStyle=glow;ctx.fillRect(0,0,W,H)
    ctx.restore()
   }
  }
  if(main.kickAt!=null){
   const dt=(main.time-main.kickAt)/main.speed
   if(dt>=.68)return
   ctx.save()
   ctx.globalAlpha=(softFlash?.06:.22)*main.kickStrength*Math.exp(-dt*6)
   ctx.fillStyle=main.water>=.3?'#d2f2ff':'#edd1a7'
   ctx.fillRect(0,0,W,H);ctx.restore()
  }
 }

 // The apparent rim of an expanding sphere is its circle of tangency
 // to the camera. A much lower skirt lifts off the ground as it passes.
 // No extra geometry or textures while idle.
 function shockMist(p,main,puffs){
  if(main.front<5||main.time>plumeLife)return
  const [x,y]=alpine.local(p),z=alpine.height(p)+p.h,m=alpine.hydro()
  clouds??=plumeTextures()
  const project=(e,n,u,r,opacity,color)=>{
   const pos=pointInView(p,e,n,u)
   if(!pos)return
   const [a,b,k]=pos,span=Math.min(.65*H,k*r)
   if(span<.45||a<-span||a>W+span||b<-span||b>H+span)return
   puff(puffs,H/(p.fov*k),color,a,b,span,opacity)
  }
  for(const q of [main,...main.children||[]]){
   const R=q.front,e=q.x-x,n=q.y-y,up=q.burst||0,u=q.z+up-z,d=Math.hypot(e,n,u)
   const age=R-d
   if(age>Math.max(140,.16*d))continue
   const alpha=ramp(R/65)*ramp(1-age/Math.max(140,.16*d))*(.82+.035*q.power)
   const samples=main.count>1?80:144
   const bearing=Math.atan2(n,e),az=Math.cos(bearing),ay=Math.sin(bearing)
   const horizontal=Math.hypot(e,n)
   if(R<d){
    const k=R/d,side=Math.sqrt(1-k*k),r=R*side
    const opacity=alpha*ramp((1-k)*9)
    // Perpendicular basis at the circle of tangency.
    // Keep the luminous lip narrower than the trailing mist. Only
    // the rim needs the extra samples, with no extra terrain probes.
    const detail=main.count>1?3:4
    for(let j=0;j<samples*detail;j++){
     const a=Math.PI*2*j/(samples*detail),c=Math.cos(a),s=Math.sin(a)
     const dx=-e*k*k-r*(ay*c+az*u/d*s),dy=-n*k*k+r*(az*c-ay*u/d*s)
     const dz=-u*k*k+r*horizontal/d*s
     if(dz<-R*.018)continue
     const v=.88+.12*Math.cos(13*a+q.time)
     project(e+dx,n+dy,u+dz,R*(detail===4?.017:.032),opacity*.52*v,3)
     if(j%detail)continue
     project(e+dx,n+dy,u+dz,R*.053,opacity*.35*v,3)
     project(e+dx*.955,n+dy*.955,u+dz*.955,R*.092,opacity*.105*v,1)
    }
   }
   // Put most samples near the observer as the front closes in.
   // Sample the current world, including water and previous craters.
   const focus=.86*ramp(R/Math.max(1,horizontal))
   for(let j=0;j<samples;j++){
    const angle=Math.PI*2*j/samples
    const a=bearing+Math.PI+angle-focus*Math.sin(angle)
    const dx=Math.cos(a),dy=Math.sin(a)
    const bed=m.terrainLevel(q.x+R*dx,q.y+R*dy)-q.z-up
    if(Math.abs(bed)>=R)continue
    const run=Math.sqrt(R*R-bed*bed)
    const puff=Math.min(R*.086,16+q.r*.185)*(.94+.17*Math.cos(17*a))
    const density=alpha*(1-focus*Math.cos(angle))
    project(e+run*dx,n+run*dy,u+bed+.17*puff,puff,density*.59,3)
    const trail=run-.82*puff
    project(e+trail*dx,n+trail*dy,u+bed+.24*puff,1.28*puff,density*.45,q.water>.3?3:4)
   }
  }
 }
 // Whether the graphics card draws blasts as volumes (blast.js).
 const solid=()=>typeof alpine!=='undefined'&&!!alpine.blastVolumes
 // Blasts for the volume pass, strongest first. Places are chart metres.
 // The land under each front is sampled in a ring, fine enough to follow
 // hills and few enough to ask for every frame.
 const fronts=48
 function blasts(){
  if(!event||suspended||event.wild&&!event.shower&&event.time<0&&event.range>30000)return none
  const m=alpine.hydro(),out=[]
  for(const site of event.sites?[event,...event.sites]:[event])for(const q of [site,...site.children||[]]){
   if(q.kind!==1&&q.kind!==2||q.gone||q.fragment||q.time<0&&(q.kind===2||!(q.range<30000)))continue
   if(q.time>=blastModel.life(q))continue
   q.wet=q.water>=.3;q.wind??=globalThis.atmosphere?.wind?.(q.x,q.y)||[0,0]
   out.push(q)
  }
  // Fresh ones matter most when a salvo is larger than the pass allows.
  out.sort((a,b)=>Math.abs(a.time)-Math.abs(b.time)||b.r-a.r);out.length=Math.min(out.length,5)
  for(const q of out){
   // An air burst meets the ground in a circle smaller than its front.
   const R=Math.sqrt(Math.max(0,(q.front||0)**2-(q.burst||0)**2))
   q.quiet=R>12000
   if(q.time<=0||q.quiet)continue
   q.ring??=new Float32Array(fronts)
   for(let i=0;i<fronts;i++){
    const a=(i/fronts-.5)*2*Math.PI
    q.ring[i]=m.terrainLevel(q.x+R*Math.cos(a),q.y+R*Math.sin(a))-q.z
   }
  }
  return out
 }
 const none=[]
 // The aircraft as the listener hears it: from where it was when the sound
 // left, so a jet passing overhead trails its own picture.
 function aircraft(){
  if(!event||suspended)return null
  const m=alpine.hydro(),camera=globalThis.godMode?.active&&globalThis.godMode.camera,p=camera||s
  const [x,y]=alpine.local(p),z=camera?m.terrainLevel(x,y)+camera.h:alpine.height(s)+(s.walk?1.72+(s.jump||0):s.h)
  let near=null,count=0
  for(const site of event.sites?[event,...event.sites]:[event])for(const q of [site,...site.children||[]]){
   if(q.kind!==2||q.gone||q.time>leaving)continue
   count++
   let late=0,e,n,u,d
   const place=()=>{
    const t=Math.max(0,q.time-late)
    e=q.x-x;n=q.y-y+(planeAlong(q)-late*airSpeed)*q.approach-(q.planeOffset||0);u=q.z+q.height+(t<4?2*t*t:32+16*(t-4))-z
    d=Math.hypot(e,n,u)
   }
   for(let i=0;i<4;i++){place();late=d/waveSpeed}
   if(near&&near.range<=d)continue
   // Metres per second away from the listener, and how far behind it is.
   const away=airSpeed*q.approach*n/Math.max(1,d)
   near={range:d,away:away*q.speed,behind:away/airSpeed,pan:Math.sin(Math.atan2(e,n)-(p.yaw||0))*Math.hypot(e,n)/Math.max(1,d),left:leaving-q.time}
  }
  return near&&Object.assign(near,{count})
 }
 // How much of the sky over a place a blast volume still fills. The slow
 // smoke banks of the atmosphere wait behind it and take over as it fades.
 function shrouds(x,y){
  let most=0
  if(event&&solid())for(const site of event.sites?[event,...event.sites]:[event])for(const q of [site,...site.children||[]]){
   if(q.kind!==1&&q.kind!==2||q.fragment||q.wild||q.gone||q.time<0||Math.hypot(x-q.x,y-q.y)>4*q.r)continue
   const life=blastModel.life(q)
   most=Math.max(most,1-blastModel.ramp(.6*life,.95*life,q.time))
  }
  return most
 }
 // Sheets hold one blast each, at its own distance. Everything spread over
 // the land comes back as loose puffs.
 function atmosphere(p){
  const q=event,layers=[],puffs=[]
  if(!q||suspended||!p.walk||p.mirror||!p.basis)return
  const finish=()=>({sheets:layers.filter(Boolean),puffs})
  if(solid()){
   // Volumes draw the blasts themselves. Sprites keep the trail of whatever
   // is still falling, and the small strikes of a shower.
   for(const site of q.sites?[q,...q.sites]:[q]){
    if(site.kind===1&&!site.gone&&site.time<5)layers.push(vapor(p,site,true))
    if(site.kind!==1)continue
    if(site.children?.length>7)showerMist(p,site,puffs)
    else for(const child of site.children||[])if(!child.gone)layers.push(vapor(p,child))
   }
   return finish()
  }
  if(!q.sites&&q.kind!==2&&!q.shower&&!q.children?.length){layers.push(vapor(p,q));return finish()}
  for(const site of q.sites?[q,...q.sites]:[q]){
   if(!site.gone)layers.push(vapor(p,site))
   if(site.children?.length>7)showerMist(p,site,puffs)
   else for(const child of site.children||[])if(!child.gone)layers.push(vapor(p,child))
   if(site.kind===2&&!site.gone)shockMist(p,site,puffs)
  }
  return finish()
 }
 // The native pass still depth-tests every solid core and splash.
 // Soft light and dust go out as loose puffs, each with its own distance.
 function showerMist(p,main,puffs){
  clouds??=plumeTextures()
  const [x,y]=alpine.local(p),z=alpine.height(p)+p.h
  for(const q of main.children){
   const t=q.time,wet=q.water>=.3
   if(q.gone||t>=(wet?6:8))continue
   const [a,b,c]=q.direction,e=q.x-x,n=q.y-y,u=q.z-z
   const pos=pointInView(p,e+a*q.range,n+b*q.range,u+c*q.range)
   if(!pos||pos[0]<-W*.5||pos[0]>W*1.5||pos[1]<-H*.5||pos[1]>H*1.5)continue
   const [x0,y0,k]=pos,depth=H/(p.fov*k),r=Math.min(.38*H,k*q.r)
   const put=(i,x,y,r,opacity,glow)=>puff(puffs,depth,i,x,y,r,opacity,glow)
   if(t<0){
    const core=Math.max(.84+.76*brightness(q),r*.155)
    const tail=Math.min(2600,entryRange-q.range)
    for(let i=12;i>0;i--){
     const f=i/12,far=q.range+tail*f*f,at=pointInView(p,e+a*far,n+b*far,u+c*far)
     if(at&&Math.hypot(at[0]-x0,at[1]-y0)<H*.65)puff(puffs,H/(p.fov*at[2]),4,at[0],at[1],core*(1.6-.6*f),.3*(1-f*.8))
    }
    put(2,x0,y0,core*4,.64,true)
    put(1,x0,y0,core*2,1,true)
   }else{
    const size=r*(1-1/(1+2*t)),fade=1-t/(wet?6:8)
    for(let i=0;i<8;i++){
     const a=i*2.4+q.i
     const dx=Math.cos(a)*size*.78,dy=size*(i*.19+.15*t+.18*Math.sin(a))
     put(wet?3:i%2?4:0,x0+dx,y0-dy,size*(.65+.09*t),fade*.75)
    }
    put(2,x0,y0-.24*r,r*1.9,Math.max(0,1-t),true)
    put(1,x0,y0,r*1.2,Math.max(0,1-t*2),true)
   }
  }
 }
 function vapor(p,q,trail=false){
  const nuclear=q.kind===2
  if(nuclear?q.time<0||q.time>=plumeLife:q.kind!==1||q.time>=(q.water>=.3?7:11))return
  const t=q.time
  const [x,y]=alpine.local(p),[a,b,c]=q.direction
  const e=q.x-x,n=q.y-y,z=q.z-alpine.height(p)-p.h
  const at=d=>pointInView(p,e+a*d,n+b*d,z+c*d)
  const pos=at(q.range)||nuclear&&pointInView(p,e,n,z+q.burst+columnHeight(q))
  if(!pos)return
  const [u,v,k]=pos
  if(!nuclear&&(u<-W||u>W*2||v<-H||v>H*2))return
  clouds??=plumeTextures()
  const ctx=veil=q.pen??=document.createElement('canvas').getContext('2d')
  const {canvas}=ctx,scale=Math.min(1,(q.fragment||q.wing?416:864)/W,(q.fragment||q.wing?256:540)/H)
  const w=Math.max(1,Math.round(W*scale)),h=Math.max(1,Math.round(H*scale))
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  ctx.clearRect(0,0,w,h)
  ctx.save();ctx.scale(w/W,h/H)
  function bloom(radius,color,strength,u0=u,v0=v){
   if(strength<.003||radius<=0)return
   const u=u0,v=v0
   const g=ctx.createRadialGradient(u,v,0,u,v,radius)
   g.addColorStop(0,color);g.addColorStop(.32,'#ff933757');g.addColorStop(1,'#ff702200')
   ctx.globalAlpha=Math.min(1,strength);ctx.fillStyle=g
   ctx.fillRect(u-radius,v-radius,2*radius,2*radius)
  }
  const lightUp=brightness(q)
  const r=Math.min(H*.11,H*(.00042+.00078*lightUp)+q.r*k*.16)
  if(!nuclear)wake(q,at,pos,r)
  ctx.globalCompositeOperation='lighter'
  if(nuclear)column(p,e,n,z,q,bloom)
  else if(trail&&t>=0);
  else if(t<0){
   const flare=.84+.09*Math.sin(t*9)+.07*Math.cos(t*15)
   bloom(Math.min(H*1.1,r*14),'#ff8543',.27*flare)
   bloom(r*4.8,'#ffc04e',.55*flare)
   bloom(r*1.85,'#ffffec',.84)
   // Keep a distant high-altitude bolide readable even at subpixel size.
   bloom(Math.max(2,H*(.002+.0018*lightUp)),'#fff7e1',1)
   ctx.translate(u,v);ctx.scale(1,.052)
   const glint=ctx.createRadialGradient(0,0,0,0,0,6*r)
   glint.addColorStop(0,'#fffad7');glint.addColorStop(1,'#ffbb5500')
   ctx.fillStyle=glint;ctx.globalAlpha=.38*flare;ctx.fillRect(-6*r,-6*r,12*r,12*r)
  }else{
   // Match the expanding depth-tested plume. Spray collapses as the
   // displaced water continues through the normal surge solver.
   const energy=Math.min(1,.14+q.r*k/H*4.8)
   const light=Math.exp(-t*3.8)*energy
   bloom(H*1.55,'#ffdfac',light*.76)
   bloom(Math.min(H,H*.04+q.r*k*(.5+t*3)),'#fff1bf',Math.min(1,light*2))
   const wet=q.water>=.3,size=q.r*(1-1/(1+2*t))
   const life=wet?7:11,fade=Math.max(0,1-t/life)
   ctx.globalCompositeOperation='source-over'
   // Rolling mist and dust, with the same expansion radius as the
   // ejecta. Keep the feet of the column near the contact point.
   for(let i=0;i<64;i++){
    const angle=i*2.4,lift=(i*.382966)%1
    const roll=Math.sin(i*37+t*1.7)
    const skirt=i<24,spread=skirt?1.28+.13*roll:.18+lift*.48+.1*roll
    const offset=spread*size
    const h=skirt?size*(.08+.16*lift)*Math.max(0,1-t/4):
     lift*size*(wet?2.6*(1-t*t/49):1.6+.22*t)
    const center=pointInView(p,e+offset*Math.cos(angle)+t*size*.043,n+offset*Math.sin(angle),z+h)
    if(!center)continue
    const width=Math.min(H*.55,center[2]*size*(.43+.21*lift+.12*roll+.04*t))
    const opacity=(skirt?.45*Math.max(0,1-t/4):.44*fade)*Math.min(1,t*3)
    cloud(wet?3:0,center[0],center[1],width*1.15,opacity)
    cloud(wet?1:4,center[0]-width*.08,center[1]-width*.19,width,opacity*(.32+lift*.58))
    if(!wet&&t<2)cloud(2,center[0],center[1],width*.7,(1-t*.5)*.47)
   }
   // Newly ejected incandescent fragments hug the lower cone. Their
   // bright centres fade faster than the surrounding dusty wakes.
   if(!wet&&t<4){
    ctx.globalCompositeOperation='lighter'
    const glow=Math.exp(-t*1.37)
    for(let j=0;j<22;j++){
     const a=j*2.4,f=(j*.339)%1,speed=.22+.54*f
     const height=size*(.28+.55*(1-f)+t*(.17+.15*Math.sin(j)))
     const pt=pointInView(p,e+Math.cos(a)*speed*size,n+Math.sin(a)*speed*size,z+height)
     if(!pt)continue
     const w=Math.min(.41*H,pt[2]*size*(.36+.14*Math.sin(t*4+j)))
     cloud(2,pt[0],pt[1],w*1.42,glow*.94)
     cloud(1,pt[0],pt[1],w*.72,glow*glow*.74)
    }
   }
   // Let the first flash illuminate the mist before it cools.
   if(t<2){
    ctx.globalCompositeOperation='lighter'
    bloom(Math.min(H,.04*H+size*k*2.35),'#fff7cb',energy*Math.exp(-t*2.1))
    bloom(Math.min(H,.012*H+size*k*.91),'#fffde4',energy*Math.exp(-t*2.65))
   }
  }
  // Fade the entire layer too. Overlapping puffs otherwise stay
  // opaque in the centre until the very last second.
  if(nuclear&&t>plumeLife-17){
   ctx.globalCompositeOperation='destination-in'
   ctx.globalAlpha=Math.min(1,(plumeLife-t)/17)
   ctx.fillStyle='#fff'
   ctx.fillRect(0,0,W,H)
  }
  ctx.restore()
  // Put the glow just in front of the solid body and the spray in
  // front of the widening ejecta, leaving nearer silhouettes intact.
  const depth=H/(p.fov*k),margin=q.r*(t<0?.28:1.4)
  return {canvas,inverse:1/Math.max(.1,depth*.34,depth-margin)}
 }
 return {blasts,shrouds,aircraft,get soft(){return softFlash||!!reduced?.matches},
  // World-clock seconds since the first strike landed and until the last
  // one has cleared.
  get timing(){
   if(!event)return null
   const all=(event.sites?[event,...event.sites]:[event]).flatMap(parts).filter(q=>!q.gone&&q.kind)
   const gone=Math.max(...all.map(q=>q.time/(q.speed||event.speed)))
   if(!(gone>=0))return null
   if(all.some(q=>q.kind===4))return {gone}
   return {gone,left:Math.max(0,...all.map(q=>(lasts(q)-q.time)/(q.speed||event.speed)))}
  },
  get activity(){
   if(!event)return ''
   if(event.shower)return names[8]
   if(event.kind===1)return event.time<0?'Meteor incoming':'Meteor impact'
   return names[event.kind-1]
  },
  get canStage(){return !!canStage()},guide,exposure,kick,back,tune,clearFocus:()=>controls?.clear(),highlight:i=>choose(i,true),get picking(){return picking},get index(){return selected},get planning(){return !!staged.length},options:()=>staged.length?names.slice(0,2):names.slice(),select:choose,setup,pad,pick,cast,recall,dropCast,refusal,arrival,lookout,marker,atmosphere,step,stop,hold,get radius(){return radius()},get locked(){return !!target},get active(){return !!event},get quick(){return !!event?.quick},get trackingMeteor(){return !suspended&&event?.kind===1&&event.aim},get watchingBlast(){return !suspended&&event?.kind===2&&event.aim}}
})()
