// One camera, no second player. The journal owns every stamp, including the
// geographic material tiles sampled by the planetary surface shaders.
globalThis.godMode=(()=>{
 const root=$('godView'),pan=$('godPan'),ring=$('godRing'),slider=$('godZoom')
 const brushes=[
  ['Dig','#ffc484','M2 7h5l3 11h4l3-11h5M12 2v10m-3-3 3 3 3-3'],
  ['Fill','#82f8db','M2 18h4l3-8h6l3 8h4M12 7V1m-3 3 3-3 3 3'],
  ['Level','#80dafa','M2 15h20M4 18h16M6 7h12M8 4 5 7l3 3m8-6 3 3-3 3'],
  ['Clear','#c0ef96','M6 13H3l4-6H5l5-6 5 6h-2l2 3M4 17h6m-1 0v5m4-7 7 7m0-7-7 7'],
  ['Scorch','#ff966e','M12 22C2 22 3 12 7 9q0 4 2 4-1-7 5-12-1 6 3 8 8 11-5 13Zm0 0q-5-3 1-8 4 7-1 8Z'],
  ['River','#62e6ff','M3 20c0-8 14-5 14-10S7 8 7 2m3 20c0-5 12-4 12-12S13 6 13 2M2 9l3 3 3-3M5 4v7'],
  ['Events','#ffb67c','M21 3 9 7a7 7 0 1 0 8 8L21 3Zm-3 3-6 6m-2 1a2 2 0 1 0 0 4 2 2 0 1 0 0-4Z'],
  ['Garden','#b5f391','M12 21v-7C6 14 3 11 3 6c6 0 9 3 9 8Zm0-3c0-6 3-9 9-9 0 6-3 9-9 9ZM4 21h16']
 ]
 const sizes=[3,6,10,25,60,150,350,800,2000,5000,12000,30000,75000,180000,400000,800000,1500000]
 const low=16,high=11000000,span=Math.log(high/low),rad=Math.PI/180
 const clamp=(a,b,v)=>Math.max(a,Math.min(b,v)),wrap=v=>Math.atan2(Math.sin(v),Math.cos(v))
 const unitLabel=v=>v>=1000?+(v/1000).toFixed(v<10000?1:0)+' km':Math.round(v)+' m'
 const held=new Set(),undoIds=[]
 // Effects belong to this edit session. Only the terrain stamp persists.
 const smoke=new Map(),impacts=new Map(),flightTime=.42
 let editing=false,readOnly=false,placesOpen=false,choice=0
 let incoming=null,experiment=null,tilt=0,heading=0
 let pose,originView,footing,lat,lon,h,goal,transition,tool=0,radius=2,manualSize=false,dragging,confirm='',until=0,usingPad=false
 const readout=(msg,ms=2200)=>{$('godMessage').textContent=msg;until=performance.now()+ms}
 // A draft is a single undoable river. Pointer and controller points
 // stay anchored in chart metres through panning, tilt and zoom.
 const draft=[]
 function addPoint(point,spacing=1){
  if(!point||!editing||transition||tool!==5||placesOpen)return
  const last=draft.at(-1)
  if(last&&Math.hypot(point[0]-last[0],point[1]-last[1])<spacing)return
  if(draft.length===128)return readout('Carve this reach to continue')
  if(!draft.length){
   manualSize=true
   readout(alpine.hydro().waterDepth(...point)>.02?'Branch from water':'New spring · Draw downstream',1250)
  }
  draft.push(point)
 }
 function carve(){
  if(!editing||tool!==5||draft.length<2||transition||placesOpen||incoming)return
  const m=alpine.hydro(),a=draft[0],b=draft.at(-1)
  if(m.waterDepth(...b)>.02&&m.terrainLevel(...b)>=m.terrainLevel(...a))
   return readout('Choose a lower outlet or draw the other way')
  const id=forge.godRiver(draft,sizes[radius])
  if(!id)return readout('Try a longer course or a narrower river')
  undoIds.push(id);draft.length=0;invalidate()
  readout('River carved · Undo removes this reach')
 }
 function penPoint(e){
  if(!pose||transition)return
  const [a,b,c]=pose.basis,u=(e.clientX-innerWidth/2)*pose.fov/innerHeight,v=(innerHeight/2-e.clientY)*pose.fov/innerHeight
  const dx=c[0]+a[0]*u+b[0]*v,dy=c[1]+a[1]*u+b[1]*v,dz=c[2]+a[2]*u+b[2]*v
  if(dz>=-.05)return
  const [ox,oy]=alpine.local(pose),m=alpine.hydro(),east=chartWidth()
  if(h>=8200*(pose.blendScale||1)){
   const d=(R+h)*dz,k=d*d-h*(2*R+h)*(1+u*u+v*v)
   if(k<0)return
   const t=h*(2*R+h)/(-d+Math.sqrt(k)),r=R+h+t*dz
   const lat=pose.lat,x=dx*t,y=dy*t,z=r*Math.cos(lat)-y*Math.sin(lat)
   const phi=Math.atan2(r*Math.sin(lat)+y*Math.cos(lat),Math.hypot(x,z))
   return [Math.round(ox+Math.atan2(x,z)*R*Math.cos(HOME_LAT)),Math.round(oy+(phi-lat)*R)]
  }
  // Intersect the live surface, including sloping banks under a tilted camera.
  const top=(pose.anchor??m.terrainLevel(ox,oy))+h
  const at=t=>[ox+dx*t/east,oy+dy*t]
  let lo=0,hi=-h/dz
  for(let j=0;j<7&&top+hi*dz>m.terrainLevel(...at(hi));j++)hi*=1.7
  for(let j=0;j<16;j++){
   const t=(lo+hi)*.5
   if(top+t*dz>m.terrainLevel(...at(t)))lo=t
   else hi=t
  }
  return at(hi).map(Math.round)
 }
 function showRoute(project){
  if(!editing||tool!==5||!draft.length)return
  ctx.save()
  ctx.lineCap=ctx.lineJoin='round'
  const points=draft.map(([x,y])=>project(x,y))
  const size=clamp(4,42,2*sizes[radius]*H/(pose.fov*h))
  ctx.beginPath()
  points.forEach((p,i)=>{if(p)ctx[i&&points[i-1]?'lineTo':'moveTo'](p[0],p[1])})
  ctx.strokeStyle='#06293dce';ctx.lineWidth=size+4;ctx.stroke()
  ctx.strokeStyle='#53e3ffcb';ctx.lineWidth=size;ctx.stroke()
  let length=0
  for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i]
   if(!a||!b)continue
   const dx=b[0]-a[0],dy=b[1]-a[1]
   length+=Math.hypot(dx,dy)
   if(length<58&&i<points.length-1)continue
   ctx.save();ctx.translate((a[0]+b[0])/2,(a[1]+b[1])/2);ctx.rotate(Math.atan2(dy,dx))
   ctx.beginPath();ctx.moveTo(-4,-5);ctx.lineTo(3,0);ctx.lineTo(-4,5)
   ctx.strokeStyle='#fff';ctx.lineWidth=2.5;ctx.stroke();ctx.restore();length=0
  }
  for(const i of new Set([0,points.length-1])){
   const p=points[i];if(!p)continue
   ctx.fillStyle=i?'#fff':'#82f7db';ctx.strokeStyle='#04293a';ctx.lineWidth=2
   ctx.beginPath();ctx.arc(p[0],p[1],6,0,Math.PI*2);ctx.fill();ctx.stroke()
  }
  ctx.restore()
 }
 function guide(){
  $('godGuide').textContent=usingPad?'← Map · R tilt · RT zoom / land · LB/RB tools · ↑↓ size · A apply · Y undo':
    'G Map · Q/E tilt · Zoom in to play · [ ] size · Space apply · Z undo'
  $('mapGuide').textContent=usingPad?'L pan · R tilt · R3 reset · L3 places · RT zoom in to play · ← God mode':'Drag or WASD · Q/E tilt · Zoom in to play here · G God mode'
  if(tool===5)$('godGuide').textContent=usingPad?'A point · X carve · Y undo · ↑↓ width · L pan':'Drag or Space for points · Enter carve · Z undo · WASD pan'
  if(tool===6)$('godGuide').textContent=usingPad?'←→ Event · ↑↓ Power · X Speed · L3 Safety · A Set · Y Cancel':'←→ Event · ↑↓ Power · WASD pan · Enter set · C cancel'
  if(tool===7)$('godGuide').textContent=usingPad?'D-pad choose · A select · L pan · LB/RB tools':'Pan to soil · Enter plant or harvest · Time changes save'
  if(readOnly)$('mapGuide').textContent='Zoom in to play here · Editing unavailable'
 }
 function setEditing(on){
  draft.length=0;dragging=null
  editing=!!on&&!readOnly
  globalThis.worldEvents?.setup(editing&&tool===6)
  globalThis.garden?.setup(editing&&tool===7)
  confirm='';incoming=null
  $('godBar').hidden=!editing
  $('mapGuide').hidden=editing
  $('godFly').hidden=readOnly
  $('godTitle').textContent='EARTH MAP'
  const b=$('godToggle')
  b.disabled=readOnly
  b.setAttribute('aria-pressed',String(editing))
  b.textContent='God mode '+(editing?'✓':'○')
  guide()
 }
 function toggle(){
  if(!pose||readOnly||placesOpen||transition?.exit)return
  setEditing(!editing)
  readout(editing?(globalThis.fieldSession?'Temporary edits':'Editing on · Changes save to this world'):'Map · Editing off',1400)
 }
 function select(i){
  if(tool===5||i===5){manualSize=false;draft.length=0;dragging=null}
  tool=(i+brushes.length)%brushes.length;confirm=''
  guide()
  globalThis.worldEvents?.setup(editing&&tool===6)
  globalThis.garden?.setup(editing&&tool===7)
  $('godActions').hidden=tool>=6
  $('godFlow').hidden=tool!==5
  pan.style.cursor=tool===5?'crosshair':''
  root.style.setProperty('--ink',brushes[tool][1])
  Array.from($('godTools').children).forEach((b,j)=>b.setAttribute('aria-pressed',tool===j?'true':'false'))
 }
 brushes.forEach(([name,,path],i)=>{
  const b=document.createElement('button')
  b.title=(i+1)+' · '+name
  b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>'+name
  b.onclick=()=>select(i);$('godTools').append(b)
 })
 function scale(value){
  if(!pose||transition)return
  goal=value<=low*1.035?low:clamp(low,high,value);if(!draft.length)manualSize=false;confirm=''
 }
 function resize(d){
  if(transition)return
  if(tool===5&&d>0&&sizes[radius]>=12000)return
  if(d>0&&sizes[radius+1]>h*.47)return readout('Zoom out for a larger brush')
  manualSize=true;radius=clamp(0,sizes.length-1,radius+d);confirm=''
 }
 function move(east,north){
  if(transition||!pose||(!east&&!north))return
  const c=Math.cos(HOME_LAT)*chartWidth()
  const [a,b]=pose.basis
  lon=wrap(lon+(east*a[0]+north*b[0])/(R*c))
  lat=clamp(-89.7*rad,89.7*rad,lat+(east*a[1]+north*b[1])/R)
  confirm=''
 }
 function chartWidth(){
  // The surface camera uses a fixed metre chart at walking scale, then
  // transitions to geographic longitude. Mirror its east axis exactly.
  const c=Math.cos(lat),base=Math.cos(HOME_LAT)
  return mix(earthSurvey.east(lat,h),c/base,smooth(4750,8200,h))
 }
 function enter(site=null,map=false){
  if(pose||!started||!alpine.hydro())return
  globalThis.garden?.leave?.()
  if(map&&panel)openPanel('')
  const restricted=room||s.rover||s.riding||s.climb||s.swim||s.exitHop||fieldcraft.placing||fieldcraft.seated||
    s.walk&&Number.isFinite(s.feet)&&s.feet+1.7+s.jump<alpine.hydro().terrainLevel(...alpine.local(s))
  if(s.body||s.trip||panel||restricted&&!map){
   const text='Start on the surface of Earth in solo play, with hands free'
   if(paused)$('quickTip').textContent=text
   else notify(text)
   return
  }
  readOnly=!!restricted
  setEditing(!map)
  if(paused)menu(false)
  if(typeof giants!=='undefined')giants.releaseAim?.()
  if(document.pointerLockElement)document.exitPointerLock()
  keys={};drag=null;footTap=flightTap=null;releaseSteering()
  updateAudio(null,true);prepareFlight()
  tilt=heading=0
  originView=view(s);pose=originView;lat=originView.lat;lon=originView.lon
  footing={z:alpine.hydro().terrainLevel(...alpine.local(s)),feet:s.feet,jump:s.jump}
  h=Math.max(1,originView.h);goal=clamp(85,high,Math.max(map?1280:85,h*1.6))
  transition={type:'rise',time:0,length:2.8,start:h}
  experiment=site?.survey&&globalThis.fieldSession?site:null
  if(experiment){
   const trial=experiment.survey
   lat=HOME_LAT+trial.y/R;lon=HOME_LON+trial.x/(R*Math.cos(HOME_LAT));goal=trial.h
  }
  root.hidden=false;document.body.classList.add('god-view')
  held.clear();undoIds.length=0;manualSize=false
  select(0);guide()
  if(experiment){
   radius=sizes.indexOf(experiment.survey.r);manualSize=true
   $('basinMeter').hidden=false
  }
  readout(!editing?'':globalThis.fieldSession?'Sandbox · Temporary terrain edits':'Solo Earth · Changes save to this world',2400)
  return true
 }
 // Normal collision recovery preserves absolute altitude on small drops.
 // Here a single stroke may move the entire surface by kilometres. Resolve
 // against the new surface, and preserve the original floor on undo.
 function rebase(){
  if(readOnly||!s.walk)return
  const m=alpine.hydro(),at=alpine.local(s),z=m.terrainLevel(...at)
  s.feet=Math.abs(z-footing.z)<.005?footing.feet:Math.max(z,m.elevation(...at))
  s.jump=footing.jump
 }
 function travel(exit){
  if(!pose||transition?.exit)return
  closeSites();$('godPins').hidden=true
  incoming=null
  dragging=null;confirm='';held.clear()
  rebase()
  const target=view(s),distance=R*Math.hypot(lat-target.lat,wrap(lon-target.lon)*Math.cos(target.lat))
  transition={type:'home',time:0,length:exit?4.2:2.4,start:h,peak:clamp(h,high,Math.max(h,distance*.65)),
   fromLat:pose.lat,fromLon:pose.lon,fromYaw:pose.yaw,fromPitch:pose.pitch,exit}
  tilt=heading=0
  originView=target;goal=exit?Math.max(1,originView.h):85;manualSize=false
  readout(exit?'Returning to player':'Locating player',1700)
 }
 // The lowest zoom stop commits to the cursor. Return/Esc still
 // goes back to the original pilot without changing their position.
 function descend(){
  const q=home(),m=alpine.hydro()
  setGeo(q,lat,lon,originView.yaw,0)
  const [x,y]=alpine.local(q)
  for(let i=0;i<=42;i++){
   const a=i*2.4,u=x+(i===42?0:.58*Math.sqrt(i)*Math.cos(a)),v=y+(i===42?0:.58*Math.sqrt(i)*Math.sin(a))
   // Keep the target even in a dense forest or enclosed build. Arrive
   // hovering above it if no footprint beside the cursor is walkable.
   const hover=i===42,z=Math.max(m.elevation(u,v),m.terrainLevel(u,v))
   const top=fieldcraft.timberFloor?.(u,v,z,z+3)??z
   if(!hover&&(m.ceiling(u,v,top)<top+2||m.petTrunk?.(u,v,.44)||m.petRock?.(u,v,.36)||
      fieldcraft.timberCeiling?.(u,v,top)<top+1.85))continue
   chartMove(q,u-x,v-y)
   q.third=s.walk?!!s.third:!firstPerson
   q.tilt=.16;q.feet=top
   if(hover||m.waterDepth(u,v)>.65){q.wings=true;q.jump=hover?36:2}
   if(s.riding)companions.dismount(true)
   if(fieldcraft.seated||fieldcraft.placing)fieldcraft.travel()
   const pad={...q};displace(pad,14.8,5.45)
   q.ship={lat:pad.lat,lon:pad.lon,yaw:q.yaw}
   arriveEarth(q,'Arrived · Earth')
   footing={z:m.terrainLevel(u,v),feet:q.feet,jump:q.jump}
   travel(true);transition.length=1.35
   readout('Arriving here',1400)
   return
  }

 }
 function finish(){
  if(experiment){$('basinMeter').hidden=true;experiment=null}
  closeSites();$('godPins').hidden=true
  root.hidden=true;document.body.classList.remove('god-view')
  incoming=null;impacts.clear();smoke.clear()
  pose=null;transition=null;dragging=null;held.clear();keys={}
  globalThis.garden?.setup(false)
  globalThis.worldEvents?.arrival()
  lastTime=performance.now();updateAudio()
  if(typeof pacing!=='undefined')pacing.invalidate()
 }
 const center=()=>alpine.local({lat,lon}).map(Math.round)
 function apply(){
  if(!pose||transition||incoming||!editing||placesOpen)return
  const [x,y]=center(),r=sizes[radius],signature=[x,y,r,tool].join('/')
  if(Math.abs(Math.log(h/goal))>.02)return readout('Let the zoom settle first',900)
  if(tool===7)return globalThis.garden?.work()
  if(tool===6)return globalThis.worldEvents?.pick([x,y],readout,descend)
  if(tool===5)return addPoint([x,y])
  if(r>=800&&confirm!==signature){
   confirm=signature;readout('Confirm '+brushes[tool][0].toLowerCase()+' · '+unitLabel(r)+' radius',4000);return
  }
  confirm=''
  const m=alpine.hydro()
  if(tool===4&&m.waterDepth(x,y)>.04)return readout('Underwater · Choose dry ground')
  const reduced=!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const shot={x,y,r,tool,reduced,start:s.time}
  // Pin the destination now. Panning while the rock falls cannot
  // move the strike or change which brush is applied.
  if(!tool&&!reduced){incoming=shot;readout(usingPad?'Incoming · Y to cancel':'Incoming · Z to cancel',500);return}
  strike(shot)
 }
 function strike({x,y,r,tool,reduced}){
  const m=alpine.hydro(),id=forge.godEdit(x,y,r,44+tool)
  if(!id)return readout('No change here · Try a different site or size')
  undoIds.push(id);invalidate()
  if(!reduced){
   if(impacts.size>=12)impacts.delete(impacts.keys().next().value)
   impacts.set(id,{x,y,r,tool,start:s.time,wet:m.waterDepth(x,y)>.04})
  }
  if(tool===4&&!reduced){
   if(smoke.size>=16)smoke.delete(smoke.keys().next().value)
   smoke.set(id,{x,y,r,start:s.time})
  }
  const wet=m.waterDepth(x,y)
  readout(brushes[tool][0]+' · '+unitLabel(r)+' radius'+(wet>.02?' · '+unitLabel(wet)+' deep':''))
 }
 function undo(){
  if(!editing||placesOpen)return
  if(tool===5&&draft.length){draft.pop();return}
  if(incoming){incoming=null;readout('Strike canceled');return}
  if(!pose||transition||!undoIds.length)return
  confirm=''
  const last=forge.history().findLast(e=>e.op[4]<50||e.op[4]>=64&&e.op[4]<232)
  if(last?.op[0]!==undoIds.at(-1))return readout('A newer edit is in the way')
  forge.undo();impacts.delete(last.op[0]);smoke.delete(undoIds.pop());invalidate();readout('Terrain restored')
 }
 function present(){
  const ready=!transition
  if(experiment){
   const msg=experiment.read()
   if($('basinDepth').textContent!==msg)$('basinDepth').textContent=msg
  }
  if(performance.now()>until&&$('godMessage').textContent){readout('');confirm=''}
  if(!manualSize){
   radius=0
   while(radius<(tool===5?10:sizes.length-1)&&Math.sqrt(sizes[radius]*sizes[radius+1])<h*(tool===5?.018:.11))radius++
  }
  const r=tool===7?.55:tool===6?(globalThis.worldEvents?.locked?3:globalThis.worldEvents?.radius||0):sizes[radius]
  ring.hidden=!ready||!editing||placesOpen
  // Match a chart-metre disc to the projected planet as Earth curves away.
  const k=2*r*innerHeight/(h*pose.fov)*Math.sin(pose.pitch)
  ring.style.height=ring.style.width=k+'px'
  ring.style.transform='translate(-50%,-50%) scaleY('+Math.sin(pose.pitch)+')'
  $('godPlace').textContent=(Math.abs(lat)/rad).toFixed(3)+(lat<0?'°S':'°N')+'  '+(Math.abs(lon)/rad).toFixed(3)+(lon<0?'°W':'°E')
  $('godHeight').textContent=unitLabel(h)+' above Earth'
  slider.disabled=!ready
  slider.value=Math.round(Math.log(Math.max(low,goal)/low)*1000/span)
  $('godRadius').textContent=tool===5?'Width '+unitLabel(2*r):'Radius '+unitLabel(r)
  $('godFlow').disabled=!ready||draft.length<2||!!incoming
  $('godApply').textContent=tool===5?'Add point':confirm?'Confirm':brushes[tool][0]
  $('godApply').classList.toggle('confirm',!!confirm)
  $('godApply').disabled=!ready||!!incoming
  $('godSmall').disabled=!ready||radius===0
  $('godBig').disabled=!ready||tool===5&&r>=12000||radius===sizes.length-1||sizes[radius+1]>h*.47
  $('godUndo').disabled=!ready||!incoming&&!undoIds.length&&!draft.length
 }
 // Orbit the brush, keeping its chart address fixed for edits and travel.
 // Blend from the local tangent plane to a great-circle offset at altitude.
 function surveyView(yaw,pitch){
  if(transition||!tilt)return earthSurvey.camera(lat,lon,h,yaw,pitch)
  const t=Math.asin(Math.sin(tilt)/(1+h/R)),sin=Math.sin(yaw),cos=Math.cos(yaw)
  const shift=h*Math.tan(t)/R,globe=smooth(4750,8200,h)
  const arc=Math.asin((1+h/R)*Math.sin(t))-t
  // Rotate from the target along its tangent, transporting the heading
  // with it. This remains defined even when the orbit passes over a pole.
  const a=Math.cos(arc),b=Math.sin(arc),c=Math.cos(lat),s=Math.sin(lat)
  const camLat=Math.atan2(s*a-c*b*cos,Math.hypot(c*a+s*b*cos,b*sin))
  const dl=Math.atan2(b*sin,c*a+s*b*cos)
  const bearing=Math.atan2(c*sin,c*a*cos+s*b)
  const phi=mix(lat-shift*cos,camLat,globe)
  const lambda=lon-mix(shift*sin/(Math.cos(HOME_LAT)*earthSurvey.east(lat,h)),dl,globe)
  const p=earthSurvey.camera(phi,wrap(lambda),h,yaw+wrap(bearing-yaw)*globe,pitch-t)
  if(h<8200*1.38){
   p.chartEast=earthSurvey.east(lat,h)
   p.orbit=true
  }
  return p
 }
 function frame(dt,waterSeconds=dt){
  if(!pose||document.hidden)return
  let pitch=Math.PI/2,yaw=0,eyes=0
  const logMix=(a,b,t)=>Math.exp(mix(Math.log(a),Math.log(b),t))
  if(transition){
   const a=transition,t=Math.min(1,(a.time+=dt)/a.length)
   if(a.type==='rise'){
    eyes=1-smooth(0,.66,t);yaw=wrap(originView.yaw)*(1-smooth(.22,1,t))
    pitch=mix(Math.PI/2,originView.pitch,eyes)
    h=logMix(a.start,goal,smooth(0,1,t))
   }else{
    const pan=smooth(.08,.54,t),lift=smooth(0,.32,t)
    lat=mix(a.fromLat,originView.lat,pan);lon=wrap(a.fromLon+wrap(originView.lon-a.fromLon)*pan)
    const down=smooth(a.peak>a.start?.45:0,1,t)
    h=logMix(logMix(a.start,a.peak,lift),goal,down)
    eyes=a.exit?smooth(.47,1,t):0
    pitch=mix(mix(a.fromPitch,Math.PI/2,lift),originView.pitch,eyes)
    yaw=mix(a.fromYaw,0,lift)+wrap(originView.yaw)*eyes
   }
   if(t>=1){
    if(a.exit)return finish()
    transition=null
    if(a.type==='rise'&&experiment&&!alpine.hydro().regionCover(experiment.survey.x,experiment.survey.y)){
     const {x,y,r}=experiment.survey
     experiment.prepare?.(forge.godEdit)
     const shot={x,y,r,tool:0,start:s.time,reduced:!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches}
     if(shot.reduced)strike(shot)
     else incoming=shot
    }
   }
  }else{
   yaw=heading
   const key=(...codes)=>+codes.some(c=>held.has(c))
   tilt=clamp(-1,1,tilt+(key('KeyE')-key('KeyQ'))*dt*.95)
   const rate=dt*h*.65
   move((key('KeyD','ArrowRight')-key('KeyA','ArrowLeft'))*rate,(key('KeyW','ArrowUp')-key('KeyS','ArrowDown'))*rate)
   const direction=key('Minus','NumpadSubtract')-key('Equal','NumpadAdd')
   if(direction)scale(goal*Math.exp(dt*direction*2))
   const delta=clamp(-dt*2.4,dt*2.4,Math.log(goal/h)*(1-Math.exp(-dt*5)))
   h*=Math.exp(delta)
   if(Math.abs(h-goal)<.0001*h)h=goal
   if(!placesOpen&&goal===low&&h<low+.55)descend()
  }
  s.time+=dt
  if(editing&&tool===7)globalThis.garden?.inspect(...center(),h,!transition&&!placesOpen,dt,readout)
  else globalThis.garden?.pass(dt)
  if(incoming&&s.time-incoming.start>=flightTime){
   const shot=incoming;incoming=null;strike(shot)
  }
  for(const [id,fx] of impacts)if(s.time-fx.start>(fx.tool===4?2.3:1.12))impacts.delete(id)
  pose=surveyView(yaw,pitch)
  pose.godSurvey=true
  pose.blendScale=alpine.hydro().regionDetail?.(...alpine.local(pose))||1
  pose.fov=mix(pose.fov,originView.fov,eyes)
  if(eyes&&Number.isFinite(originView.feet))pose.anchor=mix(alpine.height(pose),originView.feet,eyes)
  // A planetary view must not wake every stored river tile on Earth.
  alpine.flowStep(waterSeconds,h<8200*pose.blendScale?pose:s)
  if(pose.orbit)pose.anchor=alpine.hydro().terrainLevel(...alpine.local({lat,lon}))
  draw();present()
 }
 function padInput(edge,btn,x,y,dt,turn=0,look=0){
  if(!usingPad){usingPad=true;guide()}
  if(placesOpen){
   if(edge[1]||edge[8]||edge[17]||edge[9])closeSites()
   else if(edge[12]||edge[13])focusSite(edge[12]?-1:1)
   else if(edge[0])$('siteChoices').children[choice]?.click()
   return
  }
  if(editing&&tool===7&&!transition&&globalThis.garden?.pad(edge))return
  if(editing&&tool===6&&!transition&&globalThis.worldEvents?.pad(edge,apply))return
  if(edge[1]||edge[9])return travel(true)
  if(edge[8]||edge[17]||edge[10])return showSites()
  if(transition)return
  heading=wrap(heading+turn*dt*1.55)
  tilt=clamp(-1,1,tilt-look*dt*.95)
  if(edge[11])tilt=heading=0
  move(x*dt*h*.74,-y*dt*h*.74)
  if(btn[6]||btn[7])scale(goal*Math.exp((btn[6]?1:-1)*dt*2.1))
  if(edge[14])return toggle()
  if(edge[2])return editing&&tool===5?carve():travel(false)
  if(!editing)return
  if(edge[4]||edge[5])select(tool+(edge[4]?-1:1))
  if(edge[12]||edge[13])resize(edge[12]?1:-1)
  if(edge[0])apply()
  if(edge[3])undo()
 }
 $('eventWatch').onclick=apply
 $('godToggle').onclick=toggle
 $('godButton').onclick=()=>enter()
 $('godSitesToggle').onclick=()=>placesOpen?closeSites():showSites()
 $('sitesClose').onclick=closeSites
 $('godFly').onclick=flyHere
 $('godHome').onclick=()=>travel(false)
 $('godBack').onclick=()=>travel(true)
 $('godSmall').onclick=()=>resize(-1)
 $('godBig').onclick=()=>resize(1)
 $('godFlow').onclick=carve
 $('godApply').onclick=apply;$('godUndo').onclick=undo
 slider.oninput=()=>scale(low*Math.exp(span*slider.value/1000))
 for(const b of root.querySelectorAll('[data-alt]'))b.onclick=()=>scale(+b.dataset.alt)
 pan.oncontextmenu=e=>e.preventDefault()
 pan.onpointerdown=e=>{
  pan.setPointerCapture(e.pointerId)
  const pen=editing&&tool===5&&e.button===0&&!transition
  dragging=[e.clientX,e.clientY,e.pointerId,pen]
  if(pen)addPoint(penPoint(e))
 }
 pan.onpointerup=e=>{
  if(dragging?.[2]===e.pointerId&&dragging[3])addPoint(penPoint(e),Math.max(1,sizes[radius]*.18))
  dragging=null
 }
 pan.onpointermove=e=>{
  if(dragging?.[2]!==e.pointerId)return
  if(dragging[3])return addPoint(penPoint(e),Math.max(3,sizes[radius]*.72,h*.014))
  const u=h*pose.fov/innerHeight
  move((dragging[0]-e.clientX)*u,(e.clientY-dragging[1])*u)
  dragging=[e.clientX,e.clientY,e.pointerId]
 }
 pan.onlostpointercapture=()=>dragging=null
 window.addEventListener('wheel',e=>{
  if(!pose||placesOpen)return
  e.preventDefault();e.stopImmediatePropagation()
  scale(goal*Math.exp(clamp(-.55,.55,e.deltaY*(e.deltaMode?.06:.003))))
 },{capture:true,passive:false})
 window.addEventListener('blur',()=>{held.clear();dragging=null})
 window.addEventListener('keydown',e=>{
  const k=e.code
  if(!pose){
   if(k!=='KeyG'||!e.shiftKey||e.repeat||e.ctrlKey||e.metaKey||e.altKey||paused||!started||panel||e.target.matches?.('input,textarea'))return
   e.preventDefault();e.stopImmediatePropagation();enter();return
  }
  if(e.metaKey||e.ctrlKey||k==='Tab')return
  e.stopImmediatePropagation()
  if(k==='Enter'&&!(editing&&tool>=5)&&root.contains(e.target)&&e.target.tagName==='BUTTON')return
  if(editing&&tool===6&&!placesOpen&&!transition){
   const button={ArrowLeft:14,ArrowRight:15,ArrowUp:12,ArrowDown:13,KeyC:3}[k]
   if(button&&globalThis.worldEvents?.pad({[button]:true},apply)){e.preventDefault();return}
  }
  e.preventDefault();held.add(k)
  if(usingPad){usingPad=false;guide()}
  if(e.repeat)return
  if(placesOpen){
   if(k==='Escape'||k==='KeyP')closeSites()
   else if(k==='ArrowDown'||k==='ArrowUp')focusSite(k==='ArrowUp'?-1:1)
   else if(k==='Space'||k==='Enter')$('siteChoices').children[choice]?.click()
   held.clear();return
  }
  if(k==='KeyP')showSites()
  if(k==='KeyF')flyHere()
  if(k==='Escape'&&editing&&tool===6&&globalThis.worldEvents?.locked)return $('eventCancel').onclick()
  if(k==='Escape')return travel(true)
  if(k==='KeyG')return toggle()
  if(k==='Home')return travel(false)
  if(!editing)return
  if(k==='BracketRight'||k==='BracketLeft')resize(k==='BracketRight'?1:-1)
  if(/^Digit[1-8]$/.test(k))select(+k.slice(-1)-1)
  if(k==='Enter'&&tool===5)return carve()
  if(k==='Space'||k==='Enter')apply()
  if(k==='KeyZ')undo()
 },true)
 window.addEventListener('keyup',e=>{if(pose){held.delete(e.code);e.stopImmediatePropagation()}},true)

 // Reserve one of the 32 orbital texture layers for a magnified window.
 // Base pages cover the journal. A window is just another sample of the
 // same bed and water surface. No camera change advances the simulation.
 let revision=-1,wetVersion=-1,stamps=[],tiles=[],lastBase,lastDetail,display
 const windows=new Map(),work=new WeakMap(),water=0xff966a24,ocean=0xff593214
 function invalidate(){revision=-1}
 function surveyTile(m,{x,y,r}){
  const pixels=new Uint32Array(4096),pending=new Uint16Array(4096)
  const sample=r>=2048?m.mapRegional:m.mapTerrain
  let n=0
  for(let j=0;j<64;j++)for(let i=0;i<64;i++){
   const u=x+(i-31.5)*r/32,v=y+(j-31.5)*r/32
   if(!m.regionCover(u,v))continue
   const k=j*64+i
   pixels[k]=sample(u,v)
   if(pixels[k]===water&&m.tidalWater(u,v))pixels[k]=ocean
   if(pixels[k]!==water&&pixels[k]!==ocean)pending[n++]=k
  }
  const tile={x,y,r,pixels}
  if(n)work.set(tile,{pending,n,version:wetVersion})
  return tile
 }
 // Inspect dry samples until their first contact. Permanently dry banks
 // and submerged interiors leave the queue. Only upload changed pages.
 function advanceTile(m,tile){
  const w=work.get(tile)
  if(!w||w.version===wetVersion)return tile
  const {x,y,r}=tile
  let pixels,n=0
  for(let j=0;j<w.n;j++){
   const k=w.pending[j],u=x+((k&63)-31.5)*r/32,v=y+((k>>6)-31.5)*r/32
   const state=m.regionWetting(u,v,w.version)
   if(state<0){w.pending[n++]=k;continue}
   if(!state)continue
   let color=(r>=2048?m.mapRegional:m.mapTerrain)(u,v)>>>0
   if(color===water&&m.tidalWater(u,v))color=ocean
   if(color!==tile.pixels[k]){pixels??=tile.pixels.slice();pixels[k]=color}
  }
  work.delete(tile)
  if(pixels)tile={x,y,r,pixels}
  w.n=n;w.version=wetVersion
  if(n)work.set(tile,w)
  return tile
 }
 function overview(m){
  const rev=m.worldRevision(),wet=m.regionWaterVersion(),old=wetVersion
  if(revision===rev&&wetVersion===wet)return
  const next=revision===rev?stamps:forge.history().map(v=>v.op).filter(a=>a[4]>=44&&a[4]<=49)
  const same=next===stamps||next.length===stamps.length&&next.every((v,i)=>v===stamps[i])
  revision=rev;wetVersion=wet
  if(same&&wet===old)return
  if(same&&wet>old&&old>=0){
   const result=tiles.map(t=>advanceTile(m,t))
   if(result.some((t,i)=>t!==tiles[i]))tiles=result
   return
  }
  stamps=next
  windows.clear()
  const groups=[]
  for(const stamp of stamps){
   let [,x,y,r,kind]=stamp
   if(kind===45)r=Math.abs(r)
   if(kind===49){
    const tail=r.slice(3),xs=[x],ys=[y]
    for(let i=0;i<tail.length;i+=2){xs.push(tail[i]);ys.push(tail[i+1])}
    const w=Math.min(...xs),e=Math.max(...xs),s=Math.min(...ys),n=Math.max(...ys)
    x=(w+e)*.5;y=(s+n)*.5;r=Math.max(e-w,n-s)*.5+2*r[0]
   }
   let best=-1,cost=Infinity,merged
   for(let i=0;i<groups.length;i++){
    const a=groups[i],left=Math.min(a.x-a.r,x-r),right=Math.max(a.x+a.r,x+r)
    const bottom=Math.min(a.y-a.r,y-r),top=Math.max(a.y+a.r,y+r)
    const span=.5*Math.max(right-left,top-bottom),growth=span*span-a.r*a.r
    if(growth<cost){cost=growth;best=i;merged={x:(left+right)*.5,y:(bottom+top)*.5,r:span}}
   }
   if(best>=0&&(cost<.72*r*r||groups.length>=31))groups[best]=merged
   else groups.push({x,y,r})
  }
  tiles=groups.sort((a,b)=>a.r-b.r).map(g=>surveyTile(m,g))
 }
 function surface(p){
  const m=alpine.hydro()
  if(!m||typeof forge==='undefined')return tiles
  overview(m)
  // Below the handoff the local mesh already samples the actual bed.
  // Snap the lens to octaves and quarter-page steps so panning, zooming
  // and revisiting the previous scale can all reuse texture data.
  if(!tiles.length||!p||p.h<4750*(p.blendScale||1)||p.h>=tiles.at(-1).r)return tiles
  const axis=Math.max(.05,Math.cos(p.lat)/Math.cos(HOME_LAT))
  const r=2**Math.ceil(Math.log2(1.25*p.h/Math.min(1,axis)))
  if(r>=tiles.at(-1).r)return tiles
  const [u,v]=alpine.local(p),x=Math.round(u*4/r)*r/4,y=Math.round(v*4/r)*r/4
  if(!tiles.some(t=>t.r>r&&Math.abs(x-t.x)<r+t.r&&Math.abs(y-t.y)<r+t.r))return tiles
  const key=x+','+y+','+r
  const cached=windows.get(key)
  const detail=cached?advanceTile(m,cached):surveyTile(m,{x,y,r})
  if(cached)windows.delete(key)
  windows.set(key,detail)
  if(windows.size>6)windows.delete(windows.keys().next().value)
  if(lastBase!==tiles||lastDetail!==detail){
   lastBase=tiles;lastDetail=detail
   display=[detail,...tiles].sort((a,b)=>a.r-b.r)
  }
  return display
 }
 // Draw only transient particles here. The altered ground itself is
 // rendered with the world geometry at every scale.
 // Project the same world coordinates used by fast travel and the trials.
 // Keep DOM nodes alive while panning so clicks aren't lost between frames.
 const pins=[]
 const destinations=()=>[...(fieldcraft.signPlaces?.()||[]),...(globalThis.fieldStation?.places||[])]
 function drawSites(project,x,y){
  const sites=destinations()
  const layer=$('godPins'),clusters=[]
  layer.hidden=false
  const player=$('godPlayer'),[u,v]=alpine.local(s)
  const here=h<4750&&Math.hypot(u-x,v-y)>h*7+120?null:project(u,v)
  player.hidden=!here||here[0]<0||here[0]>W||here[1]<0||here[1]>H
  if(!player.hidden){
   player.style.left=100*here[0]/W+'%';player.style.top=100*here[1]/H+'%'
  }
  for(const item of sites){
   if(h<4750&&Math.hypot(item.x-x,item.y-y)>h*7+120)continue
   const p=project(item.x,item.y)
   if(!p)continue
   const u=p[0]*innerWidth/W,v=p[1]*innerHeight/H
   if(u<0||u>innerWidth||v<0||v>innerHeight)continue
   const cluster=clusters.find(c=>Math.abs(c.u-u)<168&&Math.abs(c.v-v)<48)
   if(cluster)cluster.items.push(item)
   else clusters.push({u,v,items:[item]})
  }
  for(let i=0;i<Math.max(pins.length,clusters.length);i++){
   const group=clusters[i]
   if(!group){pins[i].hidden=true;continue}
   const {items,u,v}=group,a=items[0],race=a.id==='race'
   const label=items.length===1?a.name:(items.every(b=>b.place===a.place)?a.place:'Places')+' · '+items.length
   let pin=pins[i]
   if(!pin){
    pin=pins[i]=document.createElement('button')
    pin.onclick=()=>showSites(pin.sites)
    layer.append(pin)
   }
   pin.sites=items;pin.hidden=false
   if(pin.title!==label||pin.siteId!==a.id){
    pin.siteId=a.id
    pin.title=label
    pin.className=a.sign?'signPin':race?'racePin':''
    pin.innerHTML=icon(a);pin.append(label)
   }
   pin.style.transform='translate('+Math.round(u)+'px,'+Math.round(v)+'px) translate(-50%,calc(-100% - 10px))'
  }
 }
 function icon(a){return '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="'+a.icon+'"/></svg>'}
 function closeSites(){
  placesOpen=false;$('godSites').hidden=true
  held.clear()
 }
 function flyHere(){
  if(readOnly||transition||incoming)return
  rebase();finish();earthChart.visit(lat,lon)
 }
 function focusSite(delta){
  const children=$('siteChoices').children
  choice=(choice+delta+children.length)%children.length
  children[choice]?.focus()
 }
 function showSites(sites=destinations()){
  if(!sites?.length||incoming)return
  if(placesOpen)return closeSites()
  placesOpen=true;held.clear();dragging=null;choice=0
  const [x,y]=center(),list=$('siteChoices'),dist=a=>Math.hypot(x-a.x,y-a.y)
  list.replaceChildren()
  for(const a of [...sites].sort((a,b)=>dist(a)-dist(b))){
   const b=document.createElement('button')
   b.dataset.site=a.id
   const permanent=a.sign||a.id==='race'&&alpine.hydro().racewayEnabled(-1)
   b.innerHTML=icon(a)+'<span><small></small></span><small>'+unitLabel(dist(a))+' ›</small>'
   b.querySelector('span').prepend(a.name)
   b.querySelector('small').textContent=a.sign?'Trail sign · Travel here':a.place+' · '+(permanent?'In world':'Temporary')
   b.onclick=()=>{
    if(!s.walk||s.riding||s.climb||fieldcraft.placing||fieldcraft.joining||fieldcraft.seated||room&&!permanent){
     closeSites();readout(room?'Temporary experiments are solo only':'Stand on Earth with hands free to visit');return
    }
    if(a.sign){
     const post=fieldcraft.signPlaces().find(p=>p.id===a.id)
     if(!post){closeSites();readout('This sign is gone');return}
     rebase();finish()
     return earthChart.visit(HOME_LAT+(post.y-2)/R,HOME_LON+post.x/(R*Math.cos(HOME_LAT)))
    }
    rebase();finish();fieldStation.visit(a.id)
   }
   list.append(b)
  }
  $('godSites').hidden=false
  list.scrollTop=0
  focusSite(0)
 }
 function overlay(p,alpha){
  if(!pose||!p.basis||transition)return
  const m=alpine.hydro()
  if(!m)return
  const [ox,oy]=alpine.local(p),axis=chartWidth(),scale=R*Math.cos(HOME_LAT)
  const cos=Math.cos(p.lat),sin=Math.sin(p.lat),base=alpha===1?m.terrainLevel(ox,oy):0
  function project(x,y,z=0){
   if(alpha===1)return pointInView(p,(x-ox)*axis,y-oy,z+m.terrainLevel(x,y)-base-p.h)
   const lat=HOME_LAT+y/R,d=HOME_LON+x/scale-p.lon,c=Math.cos(lat),s=Math.sin(lat),v=c*Math.cos(d)
   const dot=cos*v+sin*s
   if(dot<R/(R+p.h))return
   return pointInView(p,(R+z)*c*Math.sin(d),(R+z)*(cos*s-sin*v),(R+z)*dot-R-p.h)
  }
  drawSites(project,ox,oy)
  showRoute(project)
  if(editing&&tool===6)globalThis.worldEvents?.marker(project,ox,oy)
  if(!incoming&&!impacts.size&&!smoke.size)return
  ctx.save()
  if(incoming){
   const {x,y,r,start}=incoming,u=clamp(0,1,(s.time-start)/flightTime)
   // Accelerate along an oblique path. Sample the same trajectory
   // behind the rock for a trail that stays attached as the camera moves.
   for(let i=15;i>=0;i--){
    const t=1-(Math.max(0,u-i*.012))**1.55
    const at=project(x-3.8*r*t,y+2.55*r*t,r*3*t)
    if(!at)continue
    const [a,b,k]=at,w=clamp(3,.13*H,k*r*.24)*(1-i/17)
    ctx.globalAlpha=1-i/16
    glow(a,b,w*2.8,'#ffb232','#ff4b0b')
    if(!i){
     const rock=ctx.createRadialGradient(a+w*.34,b+w*.46,0,a,b,w)
     rock.addColorStop(0,'#361c26');rock.addColorStop(.6,'#973417')
     rock.addColorStop(.84,'#ffa52f');rock.addColorStop(1,'#fff9cb')
     disc(a,b,w,rock)
    }
   }
  }
  for(const fx of impacts.values()){
   const {x,y,r,tool,start,wet}=fx,age=s.time-start,at=project(x,y)
   if(!at)continue
   const [a,b,k]=at,w=Math.min(H*.5,k*r),fire=tool===4
   if(w<1||fire&&(s.rain>.25||m.waterDepth(x,y)>.04))continue
   const t=clamp(0,1,age/(fire?2.3:1.12)),fade=1-t*t
   const tint=wet?'#83eeff':brushes[tool][1]
   ctx.globalAlpha=fade
   if(!tool||fire)glow(a,b,w*(.48+.75*t),wet?'#bdffff':'#ffeb80',wet?'#149ec5':'#ff4912')
   if(tool===2){
    // A survey sweep runs once across the flattened patch.
    ctx.strokeStyle=tint;ctx.lineWidth=2
    for(let i=0;i<6;i++){
     const v=2*t-i*.07-1
     if(Math.abs(v)>1)continue
     const l=w*Math.sqrt(1-v*v)
     ctx.globalAlpha=fade*(1-i/6);ctx.beginPath();ctx.moveTo(a-l,b+w*v);ctx.lineTo(a+l,b+w*v);ctx.stroke()
    }
    continue
   }
   ctx.globalAlpha=fade*.85;ctx.lineWidth=Math.max(1,w*.04*(1-t))
   ctx.strokeStyle=tint;ctx.beginPath()
   const wave=w*(tool===1?1-t:1-(1-t)**3)
   ctx.ellipse(a,b,wave,wave*Math.sin(p.pitch),0,0,Math.PI*2);ctx.stroke()
   for(let i=0;i<34;i++){
    const theta=i*2.39996,seed=(i*.618)%1,dx=Math.cos(theta),dy=Math.sin(theta)
    const u=fire?(age*(1.4+seed)+seed)%1:t
    const l=fire?Math.sqrt((i+.5)/34)*Math.min(1,.3+age*3):(.32+seed)*(.28+u)
    const z=r*(fire?u*.32:4*u*(1-u)*(.12+.38*seed))
    const pos=project(x+dx*r*l,y+dy*r*l,z)
    if(!pos)continue
    const [px,py,f]=pos,sz=clamp(1,H*.025,r*f*(.015+.045*seed))
    ctx.globalAlpha=fade*(1-u*u)
    if(fire){
     const flame=sz*(1-u*.72)
     glow(px,py,flame*5,'#ffdc65','#ff4211')
     ctx.fillStyle='#fff8ae';ctx.beginPath()
     ctx.moveTo(px-flame,py);ctx.lineTo(px+flame*Math.sin(age*19+i),py-flame*3.8)
     ctx.lineTo(px+flame,py);ctx.fill()
    }else{
     ctx.save();ctx.translate(px,py);ctx.rotate(theta+u*8)
     ctx.fillStyle=i%3?tint:wet?'#e2ffff':tool===3?'#469b66':'#9e5e37'
     ctx.fillRect(-sz,-sz*.5,sz*2,sz);ctx.restore()
    }
   }
  }
  function disc(x,y,r,color){
   ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()
  }
  function glow(x,y,w,light,edge){
   const g=ctx.createRadialGradient(x,y,0,x,y,w)
   g.addColorStop(0,light);g.addColorStop(.42,edge+'ba');g.addColorStop(1,edge+'00')
   ctx.fillStyle=g;ctx.fillRect(x-w,y-w,w*2,w*2)
  }
  // The scar is durable. The plume lives only while a new burn is hot.
  // Project onto the same camera as the brush and let water quench it.
  for(const [id,{x,y,r,start}] of smoke){
   const age=s.time-start
   if(age>=28||age<0||s.rain>.25||m.regionCover(x,y)!==2||m.waterDepth(x,y)>.04){
    smoke.delete(id);continue
   }
   const at=project(x,y)
   if(!at)continue
   const size=Math.min(.24*H,at[2]*r)
   if(size<1)continue
   const gust=alpine.gust?.(x,y,5)
   for(let i=0;i<9;i++){
    const t=age*.16-i/9
    if(t<0)continue
    const u=t%1,a=at[0]+size*(u*(.75+(gust?.[0]||0)*.02)+.19*Math.sin(i*3.7+u))
    const b=at[1]-size*(u*(.55+(gust?.[1]||0)*.02)+.22*Math.cos(i*2.1)),w=size*(.19+.58*u)
    const fog=ctx.createRadialGradient(a,b,0,a,b,w)
    fog.addColorStop(0,'#81766e');fog.addColorStop(.6,'#5049489e');fog.addColorStop(1,'#50494800')
    ctx.globalAlpha=.45*Math.sin(Math.PI*u)*smooth(28,17,age)
    ctx.fillStyle=fog;ctx.fillRect(a-w,b-w,w*2,w*2)
   }
  }
  ctx.restore()
 }
 return {enter,map:()=>enter(null,true),garden(){if(enter()){select(7);goal=24;transition.length=1.3}},frame,surface,overlay,rebase,pad:padInput,get active(){return !!pose},get camera(){return pose}}
})()
