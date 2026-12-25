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
 // The laser's steps, up to 1,500 km. A survey starts at 75 km.
 const sizes=forge.sizeSteps.filter(r=>r<=1500000).map(r=>r===70000?75000:r)
 // Dig, Fill and Level go down to 1 m. The rest start at 3 m.
 // The chosen size stays put when the tool changes. A tool that cannot
 // do it works at its own limit until the next one.
 const smallest=()=>tool<3?0:sizes.indexOf(3)
 const step=()=>clamp(smallest(),tool===5?sizes.indexOf(12000):sizes.length-1,radius)
 const low=5,maxTilt=1.32,high=11000000,span=Math.log(high/low),rad=Math.PI/180
 const clamp=(a,b,v)=>Math.max(a,Math.min(b,v)),wrap=v=>Math.atan2(Math.sin(v),Math.cos(v))
 const unitLabel=v=>v>=1000?+(v/1000).toFixed(v<10000?1:0)+' km':Math.round(v)+' m'
 const held=new Set(),undoIds=[]
 // Effects belong to this edit session. Only the terrain stamp persists.
 const smoke=new Map(),impacts=new Map(),flightTime=.42
 const effectTime=()=>globalThis.garden?.days==null?s.time:garden.days*86400
 let editing=false,readOnly=false,placesOpen=false,choice=0
 let incoming=null,experiment=null,tilt=0,heading=0
 let pose,originView,footing,lat,lon,h,goal,transition,tool=0,radius=sizes.indexOf(10),manualSize=false,sizeHold=null,dragging,confirm='',until=0,usingPad=false
 const zoomNotice='Release zoom before applying'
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
   readout(alpine.hydro().waterDepth(...point)>.02?'Branch from water':'New spring · Draw downstream',1250)
  }
  draft.push(point)
 }
 function carve(){
  if(!editing||tool!==5||draft.length<2||transition||placesOpen||incoming)return
  const m=alpine.hydro(),a=draft[0],b=draft.at(-1)
  if(m.waterDepth(...b)>.02&&m.terrainLevel(...b)>=m.terrainLevel(...a))
   return readout('Choose a lower outlet or draw the other way')
  const id=forge.godRiver(draft,sizes[step()])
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
  const top=(pose.anchor??m.terrainLevel(ox,oy))+pose.h
  const at=t=>[ox+dx*t/east,oy+dy*t]
  let lo=0,hi=-pose.h/dz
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
  const size=clamp(4,42,2*sizes[step()]*H/(pose.fov*h))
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
 let clouds=globalThis.playerSettings?.get('godClouds')!=='false'
 $('godClouds').setAttribute('aria-pressed',String(clouds))
 $('godClouds').onclick=()=>{
  clouds=!clouds
  globalThis.playerSettings?.set('godClouds',clouds)
  $('godClouds').setAttribute('aria-pressed',String(clouds))
 }
 let showSight=true
 const sightYaw=()=>s.yaw-(s.third?s.walkOrbit||0:0)
 // Sight names what the survey can see. It reads poses the renderer already
 // produced, a few times a second, and never searches the world.
 const sightKey='perigee.godReveal'
 let reveal=true,nextLook=0,seen=[]
 try{reveal=localStorage.getItem(sightKey)!=='off'}catch{}
 function setReveal(on){
  reveal=on;nextLook=0
  $('godRevealState').textContent='Sight '+(on?'on':'off')
  root.classList.toggle('reveal',on)
 }
 function toggleReveal(){
  setReveal(!reveal)
  try{localStorage.setItem(sightKey,reveal?'on':'off')}catch{}
  readout(reveal?'Sight on · Names what you see':'Sight off',1200)
  guide()
 }
 $('godReveal').onclick=toggleReveal
 const categories=['disasters','earthTools','gardening','godWorld']
 const directions=[1,0,3,2],worldButtons=['godSight','worldClouds','worldTime','worldSlow','godReveal','godSpeeds']
 let worldOpen=false,worldIndex=0
 function worldMenu(open){
  worldOpen=open
  $('godWorldTools').hidden=!open
 }
 let menuOpen=false,terrainOpen=false,category=0,dwell=0,stickLatch=false
 const playHold=.68
 let enterTime=0,pressing=false,zoomPressed=false
 const dial=()=>!editing?null:worldOpen?'godWorldTools':menuOpen?'godTabs':terrainOpen?'godTools':tool===6&&globalThis.worldEvents?.picking?'eventTiles':null
 const index=()=>worldOpen?worldIndex:menuOpen?category:terrainOpen?tool:globalThis.worldEvents?.index??0
 const count=()=>worldOpen?worldButtons.length:menuOpen?categories.length:terrainOpen?6:globalThis.worldEvents?.options().length||0
 function highlight(i){
  if(i===index())return
  dwell=0
  if(worldOpen)worldIndex=i
  else if(menuOpen)category=i
  else if(terrainOpen)tool=i
  else return globalThis.worldEvents.highlight(i)
  guide()
 }
 function choose(){
  dwell=0
  if(layout===4&&dial())return $('godPath').children[quickIndex].onclick()
  if(worldOpen)$(worldButtons[worldIndex]).onclick()
  else if(menuOpen)$(categories[category]).onclick()
  else if(terrainOpen)select(tool)
  else if(dial())globalThis.worldEvents.select(index())
 }
 function turnDial(step){highlight((index()+step+count())%count())}
 // One selection model. Changing presentation must not set a target,
 // clear a pending lookout, or fire an event.
 const layouts=['Wheel','Grid','Hotbar','Deck','Quick list','Star Trek']
 const layoutKey='perigee.godLayout'
 let layout=0,lastAction=null,quickIndex=0
 try{layout=Math.max(0,layouts.indexOf(localStorage.getItem(layoutKey)))}catch{}
 // Keep the last power in hand for the next visit, on this device.
 const powerKey='perigee.godPower'
 let savedPower=''
 try{
  savedPower=localStorage.getItem(powerKey)||''
  const [i,e]=savedPower.split('/').map(Number)
  const name=i===6?globalThis.worldEvents?.options()[e]:brushes[i]?.[0]
  if(savedPower&&name)lastAction={tool:i,event:e,name}
 }catch{}
 function rememberPower(action){
  lastAction=action
  const next=action.tool+'/'+(action.event??0)
  if(next===savedPower)return
  savedPower=next
  try{localStorage.setItem(powerKey,next)}catch{}
 }
 const layoutPicker=$('powerLayout')
 layoutPicker.selectedIndex=layout
 layoutPicker.onchange=()=>switchLayout(layoutPicker.selectedIndex)
 function switchLayout(selected){
  layout=Number.isInteger(selected)?selected:(layout+1)%layouts.length
  layoutPicker.selectedIndex=layout
  dwell=0;stickLatch=true
  try{localStorage.setItem(layoutKey,layouts[layout])}catch{}
  guide()
 }
 $('godLayout').onclick=switchLayout
 $('godRepeat').onclick=()=>{
  if(!dial()||!lastAction)return
  select(lastAction.tool)
  if(lastAction.tool===6)globalThis.worldEvents.select(lastAction.event)
 }
 function stepMenu(step,vertical=false){
  if(layout===4){
   const n=$('godPath').children.length
   if(!n)return
   const next=quickIndex-quickIndex%2+2
   quickIndex=vertical&&step>0?(next<n?next:0):(quickIndex+step*(vertical?2:1)+n)%n
   guide()
   return
  }
  if(vertical&&layout===1){
   const cols=menuOpen?2:3
   if(step>0){
    const next=index()-index()%cols+cols
    return highlight(next<count()?next:0)
   }
   step*=cols
  }
  turnDial(step)
 }
 function showLayout(wheel,i,n){
  const bar=$('godBar'),path=$('godPath')
  const mode=['wheel','grid','hotbar','deck','quick','trek'][layout]
  bar.setAttribute('data-menu',mode)
  $('godLayout').textContent=(layout+1)+'/6  '+layouts[layout]+'  ›'
  const last=$('godRepeat')
  last.hidden=!wheel||!lastAction
  if(!last.hidden)last.textContent='↻ '+lastAction.name
  path.hidden=!(layout===5&&!menuOpen||layout===3&&wheel||layout===4&&wheel)
  if(path.hidden)return
  path.innerHTML=''
  const add=(text,callback)=>{
   const b=document.createElement('button')
   b.textContent=text;b.onclick=callback;path.append(b)
  }
  if(layout===3){
   add('‹ Prev',()=>turnDial(-1))
   add((i+1)+' / '+n,choose)
   add('Next ›',()=>turnDial(1))
  }
  if(layout===4){
   // Direct jump from any picker, including the root.
   globalThis.worldEvents?.options().forEach((name,j)=>add(name,()=>{
    if(!globalThis.worldEvents.planning)select(6)
    globalThis.worldEvents.select(j)
   }))
   if(globalThis.worldEvents?.planning){quickIndex%=2;path.children[quickIndex].setAttribute('aria-pressed','true');return}
   brushes.slice(0,6).forEach(([name],j)=>add(name,()=>select(j)))
   add('Garden',()=>select(7))
   add('View cone',()=>$('godSight').onclick())
   add('Speeds',()=>$('godSpeeds').onclick())
   path.children[quickIndex]?.setAttribute('aria-pressed','true')
  }
  if(layout===5){
   add('01   Command',categoriesMenu)
   const group=tool===6?'Disasters':tool===7?'Garden':'Terrain'
   add('02   '+group,()=>select(tool,tool<6))
   if(!wheel&&tool!==7){
    const ev=globalThis.worldEvents
    add('03   '+(tool===6?ev.options()[ev.index]:brushes[tool][0]),()=>back())
    if(tool===6&&ev.locked)add('04   Lookout',()=>back())
   }
  }
 }

 // A power is in hand, so LB opens the powers and B puts it away.
 const padPowers=()=>usingPad&&editing&&!dial()&&!globalThis.garden?.choosing&&
  !(tool===6&&globalThis.worldEvents?.locked)
 // The controller button that does the same as an on-screen one right now,
 // or nothing. Keep this beside padInput and change them together.
 function button(id){
  const events=globalThis.worldEvents,wheel=!!dial(),disaster=editing&&!wheel&&tool===6,terrain=editing&&!wheel&&tool<6
  if(transition?.exit||placesOpen)return ''
  const busy=!!incoming||!!draft.length
  switch(id){
   case 'godToggle':return !editing?readOnly?'':'LB':padPowers()?'B':menuOpen&&!lastAction?'B':''
   // L3 is the safety switch while a disaster is in hand.
   case 'godSitesToggle':return disaster&&!events?.locked?pad.touchpad?'Touchpad':'':'L3'
   case 'atlasNext':return editing?'':'RB'
   case 'godFly':return readOnly?'':'RB + ↑'
   case 'godRide':return editing?'':'A'
   case 'godClouds':return 'RB + ↓'
   case 'godHome':return wheel||terrain&&tool===5||disaster?'':'X'
   case 'godBack':return editing?'L3 + R3':'B'
   case 'godParent':return padPowers()?busy?'':'LB':'B'
   case 'godLayout':return wheel?'RB':''
   case 'godRepeat':return wheel?'LB':''
   case 'dialCore':return wheel?'A':''
   case 'godSmall':return terrain?'↓':''
   case 'godBig':return terrain?'↑':''
   case 'godUndo':return terrain?'Y':''
   case 'godApply':return terrain?'A':''
   case 'godFlow':return terrain&&tool===5?'X':''
   case 'eventUndo':return disaster&&!events?.locked?'Y':''
   case 'eventWatch':return disaster?'A':''
   case 'eventNow':return disaster&&!events?.locked?'X':''
   case 'eventGround':return disaster&&!events?.locked?'RB':''
   case 'eventMap':return disaster&&events?.locked?'X':''
   case 'eventOrder':return disaster&&events?.locked?'← →':''
   case 'eventRate':return disaster&&events?.locked?'↑ ↓':''
   case 'eventSpeed':return disaster&&!events?.locked&&events?.index!==1?'← →':''
   case 'eventHarm':return disaster&&!events?.locked?'L3':''
   case 'eventCount':return disaster&&!events?.locked&&events?.index===1?'← →':''
   case 'eventEnd':return disaster&&!events?.locked&&!events?.planning?'Y':''
  }
  return ''
 }
 function guide(){
  const wheel=dial(),n=count(),i=index(),events=globalThis.worldEvents
  $('godSection').textContent=worldOpen?'World':menuOpen?'God mode':terrainOpen?'Shape terrain':tool===6?'Disasters':tool===7?'Garden':brushes[tool][0]
  // With a power in hand LB opens the powers, while B puts the power away.
  $('godParent').textContent=menuOpen&&!lastAction?'‹ Map':padPowers()?tool===6?'‹ Disasters':'‹ Powers':'‹ Back'
  if(editing&&!wheel&&tool===6&&events&&!events.locked&&!events.picking)
   rememberPower({tool,event:events.index,name:events.options()[events.index]})
  if(editing&&!wheel&&tool<6)rememberPower({tool,name:brushes[tool][0]})
  if(editing&&!wheel&&tool===7)rememberPower({tool,name:'Garden'})
  showLayout(wheel,i,n)
  $('dialCore').hidden=!wheel||layout!==0
  if(wheel!=='eventTiles')$('dropUndo').hidden=true
  $('godBar').classList.toggle('dialOpen',!!wheel)
  if(wheel){
   const buttons=menuOpen?categories.map($):worldOpen?worldButtons.map($):Array.from($(wheel).children||[]).slice(0,n)
   buttons.forEach((b,j)=>{
    const a=(menuOpen?directions[j]:j)*2*Math.PI/n,r=n===3?33:37
    b.style.left=(50+Math.sin(a)*r)+'%'
    b.style.top=(50-Math.cos(a)*r)+'%'
    b.setAttribute('aria-pressed',String(j===i))
    b.setAttribute('data-position',j+1)
    b.onpointerenter=e=>{if(layout===0&&e.pointerType==='mouse')highlight(j)}
   })
   $('dialCore').classList.toggle('brushArt',terrainOpen)
   showDialCenter($('dialCore'),buttons[i],worldOpen?buttons[i].textContent:menuOpen?['Disasters','Terrain','Nature','World'][i]:terrainOpen?brushes[i][0]:events.options()[i])
   $(wheel).style.setProperty('--progress',dwell+'turn')
  }
  let help=usingPad?'R tilt · LB/RB tool · ↑↓ size · A apply · Y undo':'Q/E tilt · [ ] size · Space apply · Z undo'
  if(tool===5)help=usingPad?'A point · X carve · Y undo · ↑↓ width':'Drag for points · Enter carve · Z undo'
  if(tool===2)help=usingPad?'→ Reference · ↑↓ Size · A Level · Y Undo':'L Reference · [ ] Size · Enter level · Z Undo'
  if(tool===6)help=events?.locked?'WASD or click to move the pin · Enter go · X from above · Esc back':
   'WASD aim · Enter add to plan · X '+(events?.planning?'start':'strike')+' now · R from the ground · ↑↓ power · ←→ '+(events?.index===1?'drops':'speed')+' · H safety · Z undo'
  if(tool===7)help=usingPad?'LB + R dial · A use':'WASD pan · Arrows choose · Enter use'
  if(usingPad&&tool<6&&!wheel)help+=' · Hold LB + R dial'
  if(wheel)help=usingPad?'R Aim · A select · B back':'Arrows · Enter · Esc'
  if(wheel&&layout!==0)help=usingPad?'D-pad choose · A select · B back':layout===2?'1–'+n+' choose · Esc back':layout===4?'Click a command · Esc back':'Arrows · Enter · Esc'
  if(wheel==='eventTiles'&&!usingPad&&layout!==4)help='Drag one onto the map, or '+(layout===2?'1–'+n:'Enter')+' to choose · Esc back'
  if(wheel)help+=usingPad?' · RB layout':' · M layout'
  if(usingPad&&editing&&!wheel){
   const zoom=' · LT / RT Zoom'
   help=tool===6?events?.locked?'L Move the pin · A '+(events.planning?'Go there and start':'Go there')+' · B Back'+zoom:
     'L Aim · A Add to plan · X '+(events?.planning?'Start':'Strike')+' now · Y Undo · ↑↓ Power · LB Disasters · B Put away'+zoom:
    'A '+(tool===5?'Point · X Carve':'Use')+(tool<6?' · Y Undo · ↑↓ Size · RB Next tool':'')+' · LB Powers · B '+(tool===7&&globalThis.garden?.choosing?'Back':'Put away')+zoom
  }
  if(usingPad&&editing&&typeof pad!=='undefined')help=pad.legend(help)
  if(events?.active&&!events.quick&&!events.locked&&!events.planning&&editing&&tool===6)help+=usingPad?(typeof pad!=='undefined'?pad.legend(' · Y Cancel'):' · Y Cancel'):' · C cancel event'
  $('godGuide').textContent=help
  if(wheel&&usingPad&&layout!==0){
   const list=layout===4?$('godPath'):$(wheel)
   const selected=list.children[layout===4?quickIndex:i]
   selected?.scrollIntoView?.({block:'nearest',inline:'nearest'})
  }
  $('mapGuide').textContent=usingPad?(typeof pad!=='undefined'?pad.legend('L Pan · R Tilt · LT / RT Zoom · LB Powers · L3 Places · R3 Reset · L3 + R3 God mode'):'L Pan · R Tilt · LT / RT Zoom · LB Powers · L3 Places · R3 Reset · L3 + R3 God mode'):'Drag or WASD · Q/E tilt · J/K rotate · G God mode'
  if(readOnly)$('mapGuide').textContent='Zoom in to play here · Editing unavailable'
 }
 function categoriesMenu(){
  worldMenu(false)
  menuOpen=true;terrainOpen=false;dwell=0;draft.length=0;confirm='';dragging=null
  globalThis.worldEvents?.setup(false);globalThis.garden?.setup(false)
  for(const id of ['godTools','terrainDock','godActions','levelOptions'])$(id).hidden=true
  $('godTabs').hidden=false;pan.style.cursor=''
  root.style.setProperty('--ink','#8af6d6')
  guide()
 }
 function back(){
  if(!editing)return travel(true)
  if(worldOpen)return categoriesMenu()
  if(menuOpen)return lastAction?$('godRepeat').onclick():toggle()
  if(tool===6&&(globalThis.worldEvents?.locked?unpin():globalThis.worldEvents?.back()))return
  if(tool===7&&globalThis.garden?.back?.())return
  if(tool<6&&!terrainOpen)return select(tool,true)
  categoriesMenu()
 }
 $('godParent').onclick=()=>padPowers()?powers():back()
 $('dialCore').onclick=choose
 function setEditing(on){
  draft.length=0;dragging=null
  editing=!!on&&!readOnly
  worldMenu(false)
  menuOpen=terrainOpen=false
  if(editing){category=0;categoriesMenu()}
  else{globalThis.worldEvents?.setup(false);globalThis.garden?.setup(false)}
  confirm='';incoming=glide=aimed=null
  $('godBar').hidden=!editing
  $('mapGuide').hidden=editing
  $('godFly').hidden=readOnly
  const ride=!editing&&!!globalThis.tripGuide&&!(s.walk?journeys:shipTrips).refusal()
  $('godRide').hidden=!ride
  if(ride)$('godRide').textContent=!s.walk?'Scenic flight here':s.rover?'Drive me here':s.riding?'Ride here':'Walk me here'
  $('godTitle').textContent='EARTH MAP'
  const b=$('godToggle')
  b.disabled=readOnly
  b.setAttribute('aria-pressed',String(editing))
  b.textContent='God mode '+(editing?'✓':'○')
  guide()
 }
 function hold({tool:power,event}){
  select(power)
  if(power===6)globalThis.worldEvents?.select(event)
 }
 // The next disaster is one press away. B goes on to the other powers.
 const powers=()=>tool===6&&globalThis.worldEvents?globalThis.worldEvents.browse():categoriesMenu()
 function toggle(){
  if(!pose||readOnly||placesOpen||transition?.exit)return
  setEditing(!editing)
  // From the map the hands simply come out. The view stays exactly as it is.
  if(editing){hold(lastAction||{tool:0});framed=frameKey()}
  readout(editing?(globalThis.fieldSession?'Temporary edits':'Editing on · Changes save to this world'):'Map · Editing off',1400)
 }
 let lastTerrain=0
 categories.forEach((id,i)=>$(id).onclick=()=>{
  if(id!=='godWorld')return select([6,lastTerrain,7][i],i===1)
  category=i;menuOpen=false;$('godTabs').hidden=true;worldMenu(true);guide()
 })
 $('godSight').onclick=()=>{
  showSight=!showSight
  $('godSightState').textContent=showSight?'Cone on':'Cone off'
  guide()
 }
 $('worldClouds').onclick=()=>$('godClouds').onclick()
 $('worldTime').onclick=()=>playControls.clockStep(1)
 $('worldSlow').onclick=()=>playControls.clockStep(-1)
 // Empty hands: the card needs the arrows and the D-pad, not a power.
 $('godSpeeds').onclick=()=>{setEditing(false);globalThis.creatureSpeeds?.open()}
 function gradeOptions(i){
  const grade=forge.mapGrade
  if(i!=null){grade.choose(i);confirm=''}
  const choices=Array.from($('levelOptions').children)
  choices.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===grade.mode)))
  $('gradeHeight').textContent=grade.picking?grade.mode===4?'Sample water · Bank +5 cm':'Tap to sample':grade.cm==null?'Local grade':(grade.cm/100).toFixed(2)+' m'
 }
 Array.from($('levelOptions').children).forEach((b,i)=>b.onclick=()=>gradeOptions(i))
 const brushDial=createActionDial($('godActions'),$('godApply'))
 const refs=Array.from($('levelOptions').children)
 let brushShoulder=false,brushUsed=false,nextBrush=''
 const mainBrush=['brushTools','godBig','godUndo','godSmall'].map($)
 const marks=['M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  'M12 4v16M4 12h16','M9 4 3 10l6 6M4 10h10a6 6 0 0 1 6 6v4','M4 12h16',
  'M4 4h5l3 12 4-12h5M3 20h18','M12 2v20M2 12h20M6 6h12v12H6z',
  'M2 9q5-4 10 0t10 0M2 15q5-4 10 0t10 0','M12 2Q-3 20 12 21Q27 20 12 2Z','M2 18 9 8l4 6 4-9 5 13Z','M2 17q3-3 6 0t6 0M2 11h9l3-5h8M18 12v9m-4-4h8']
 ;[...mainBrush,$('godFlow'),...refs].forEach((b,i)=>{
  b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+marks[i]+'"/></svg>'+b.textContent
 })
 $('brushTools').onclick=()=>select(tool,true)
 function select(i,browse=false){
  nextBrush=brushShoulder=brushUsed=false
  brushDial.clear()
  worldMenu(false)
  menuOpen=false;terrainOpen=browse;dwell=0
  $('godTabs').hidden=$('dropUndo').hidden=true
  if(tool===5||i===5){draft.length=0;dragging=null}
  tool=(i+brushes.length)%brushes.length;confirm=''
  globalThis.worldEvents?.setup(editing&&tool===6)
  globalThis.garden?.setup(editing&&tool===7)
  if(tool<6)lastTerrain=tool
  category=tool<6?1:tool===6?0:2
  guide()
  $('levelOptions').hidden=browse||tool!==2
  if(tool===2)gradeOptions()
  $('godTools').hidden=!browse
  $('terrainDock').hidden=$('godActions').hidden=browse||tool>=6
  $('gradeHeight').hidden=tool!==2
  if(!browse&&tool<6){
   const actions=tool===2?[...mainBrush.flatMap((b,j)=>[b,refs[j]]),...refs.slice(4)]:tool===5?[...mainBrush,$('godFlow')]:mainBrush
   brushDial.arrange(actions)
  }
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
 // A local calendar control stays visible when the survey hides the HUD.
 const clock=document.createElement('span')
 clock.id='godClock'
 function clockButton(text,title,step){
  const button=document.createElement('button')
  button.textContent=text
  button.title=title
  button.setAttribute('aria-label',title)
  button.onclick=()=>playControls.clockStep(step)
  clock.append(button)
  return button
 }
 const slower=clockButton('‹','Slower calendar (Page Down)',-1)
 const normal=clockButton('Time · 1×','Restore normal time',0)
 const faster=clockButton('›','Faster calendar (Page Up)',1)
 $('godScale').append(clock)
 function showClock(){
  const hidden=!globalThis.playControls||garden.clockBlocked
  if(clock.hidden!==hidden)clock.hidden=hidden
  if(clock.hidden)return
  const label='Time · '+garden.speed
  const keys=usingPad?(typeof pad!=='undefined'?pad.legend('RB + ← →'):'RB + ← →'):'PgDn / PgUp'
  if(normal.textContent===label&&clock.dataset.keys===keys)return
  normal.textContent=label;clock.dataset.keys=keys
  slower.disabled=garden.activeRate(garden.clockSteps[0])
  faster.disabled=garden.activeRate(garden.clockSteps.at(-1))
 }
 function scale(value){
  if(!pose||!Number.isFinite(value)||transition?.exit||transition?.type==='rise'&&experiment)return
  // Local navigation can interrupt Locate or the opening flyover.
  // Scripted sandbox setup and the final return must finish.
  transition=null
  // A single high-refresh trigger tick is smaller than the old 3.5%
  // snap band. Only snap inward, and cancel entry on the first outward tick.
  goal=value<goal&&value<=low*1.035?low:clamp(low,high,value)
  if(goal>low)resetHold()
  if(!draft.length)manualSize=false
  confirm=''
 }
 function zoomBy(logStep){
  // Reverse from the visible height instead of unwinding an old target
  // (e.g. a tap on Continent followed by a pull on the inward trigger).
  const from=transition||(goal-h)*logStep<0?h:goal
  scale(from*Math.exp(logStep))
 }
 function resize(d){
  if(transition)return
  const now=step()
  if(tool===5&&d>0&&sizes[now]>=12000)return
  if(d>0&&sizes[now+1]>h*.47)return readout('Zoom out for a larger brush')
  manualSize=true;radius=clamp(smallest(),sizes.length-1,now+d);confirm=''
 }
 function move(east,north){
  if(transition||!pose||(!east&&!north))return
  glide=null;follow(null)
  const c=Math.cos(HOME_LAT)*chartWidth()
  const [a,b]=pose.basis
  lon=wrap(lon+(east*a[0]+north*b[0])/(R*c))
  lat=clamp(-89.7*rad,89.7*rad,lat+(east*a[1]+north*b[1])/R)
  confirm=''
 }
 // Keep somebody who moves in the middle of the view: `find` says where they
 // are, `tall` how big, `over` hears when the player moves the view away.
 let trailing=null
 function follow(find,tall=2,over){
  const at=pose&&!transition?.exit&&find?.(),old=trailing
  trailing=null
  if(!at){old?.over?.();return false}
  resetHold();held.clear();glide=null;transition=null
  const [x,y]=center(),far=Math.hypot(at.x-x,at.y-y)
  if(far>6*h+900)globalThis.sceneVeil?.take(420)
  trailing={find,over,off:far>6*h+900?[0,0]:[x-at.x,y-at.y],side:Number.isFinite(at.yaw)&&!old?-at.yaw+(Math.cos(heading+at.yaw)<0?Math.PI:0):null}
  scale(clamp(low,high,Math.max(9,tall*2.2)));if(Math.abs(tilt)<.5)tilt=1.12
  return true
 }
 function keepUp(dt){
  const at=trailing.find();if(!at)return follow(null)
  const k=Math.exp(-dt*2.2);trailing.k=1-Math.exp(-dt*1.6);trailing.off=trailing.off.map(v=>v*k)
  // Seen from the side its stride shows best. After that the player turns it.
  if(trailing.side!=null){const d=wrap(trailing.side-heading);heading=wrap(heading+d*(1-k));if(Math.abs(d)<.02)trailing.side=null}
  lat=clamp(-89.7*rad,89.7*rad,HOME_LAT+(at.y+trailing.off[1])/R);lon=wrap(HOME_LON+(at.x+trailing.off[0])/(R*Math.cos(HOME_LAT)))
 }
 function chartWidth(){
  // The surface camera uses a fixed metre chart at walking scale, then
  // transitions to geographic longitude. Mirror its east axis exactly.
  const c=Math.cos(lat),base=Math.cos(HOME_LAT)
  return mix(earthSurvey.east(lat,h),c/base,smooth(4750,8200,h))
 }
 // One gesture for both directions: click both sticks, or Shift + G.
 function swap(){
  if(!pose)return enter()
  if(transition?.exit)return finish()
  if(placesOpen)closeSites()
  if(!editing&&!readOnly&&!transition)return toggle()
  travel(true)
 }
 function enter(site=null,map=false){
  if(pose||!started||!alpine.hydro())return
  const inAir=!map&&!site&&aloft()
  globalThis.garden?.leave?.()
  if(map&&panel)openPanel('')
  const restricted=room||s.rover||s.riding||s.climb||s.swim||s.exitHop||fieldcraft.placing||fieldcraft.seated||
    s.walk&&Number.isFinite(s.feet)&&s.feet+1.7+s.jump<alpine.hydro().terrainLevel(...alpine.local(s))
  if((s.body||0)!==(globalThis.groundId||0)&&!s.trip&&!room&&solid(s.body)&&globalThis.worlds?.changeBody){
   worlds.changeBody(map?'map':'god')
   return true
  }
  if((s.body||0)!==(globalThis.groundId||0)||s.trip||panel||restricted&&!map){
   const text='Start on a planet in solo play, with hands free'
   if(paused)$('quickTip').textContent=text
   else notify(text)
   return
  }
  globalThis.sceneVeil?.take(inAir?420:220)
  areaStamp=null
  globalThis.eventAtlas?.open({go:visit,center:overlook})
  readOnly=!!restricted
  setEditing(!map)
  if(paused)menu(false)
  if(typeof giants!=='undefined')giants.releaseAim?.()
  if(document.pointerLockElement)document.exitPointerLock()
  keys={};drag=null;footTap=flightTap=null;releaseSteering()
  updateAudio(null,true);prepareFlight()
  tilt=heading=0
  boom=s.walk&&!drawnView?.pinFlight&&drawnView?.shoulder||null
  originView=playEye();pose=originView;lat=originView.lat;lon=originView.lon
  footing={z:alpine.hydro().terrainLevel(...alpine.local(s)),feet:s.feet,jump:s.jump}
  h=Math.max(1,originView.h);goal=clamp(85,high,Math.max(map?1280:85,h*1.6))
  const under=view(s)
  // The map keeps its flyover. God mode should be ready almost at once.
  perch=0
  transition={type:'rise',time:0,length:map||site?1.9:1.25,start:h,own:!map&&ownHands(),to:[under.lat,under.lon]}
  // High enough up, the view is already a god's. Stay exactly there.
  if(inAir)stay()
  experiment=site?.survey&&globalThis.fieldSession?site:null
  if(experiment){
   const trial=experiment.survey
   transition.to=null
   lat=HOME_LAT+trial.y/R;lon=HOME_LON+trial.x/(R*Math.cos(HOME_LAT));goal=trial.h
  }
  root.hidden=false;root.classList.remove('leaving');document.body.classList.add('god-view')
  held.clear();undoIds.length=0;castOf.clear();manualSize=false
  if(experiment)select(0)
  else if(editing&&lastAction){
   hold(lastAction)
   if(inAir)framed=frameKey()
   else if(tool===6){framed='';goal=Math.max(goal,frameEvent())}
  }
  guide()
  if(experiment){
   radius=sizes.indexOf(experiment.survey.r);manualSize=true
   $('basinMeter').hidden=false
  }
  readout(!editing?'':globalThis.fieldSession?'Sandbox · Temporary terrain edits':'Solo '+(s.body?titleOf(s.body):'Earth')+' · Changes save to this world',2400)
  return true
 }
 // From this height God mode opens around the player instead of rising.
 const above=100
 const aloft=()=>{const p=view(s);return p.h>=above&&p.h<4750&&(s.walk?!!s.wings||s.jump>=above:!s.landed)}
 // Exactly the camera that play uses: behind the player's shoulder, inside the
 // ship or at the eye. Both ways start and end here, so nothing jumps.
 let boom=null
 function playEye(){
  const held=pose
  pose=null
  const p={...flightView()}
  pose=held
  p.anchor=alpine.height(p)
  if(boom&&s.third){
   p.lat+=boom[1]/R;p.lon=wrap(p.lon+boom[0]/(R*Math.cos(HOME_LAT)));p.h+=boom[2]
  }
  return p
 }
 // Starts and stops gently, with no visible first or last step.
 const gentle=(a,b,v)=>{const t=clamp(0,1,(v-a)/(b-a));return t*t*t*(10+t*(6*t-15))}
 // Whether the player's own hands are in the picture, ready to change.
 const ownHands=()=>!!s.walk&&!s.riding&&!s.rover&&!(typeof walkingThird==='function'?walkingThird():s.third)
 // Aim the survey at the ground ahead so that its eye lands on the player's.
 // Someone looking at the horizon is turned down just enough to see the land.
 function stay(){
  const m=alpine.hydro(),p=originView,eye=alpine.height(p)+p.h
  heading=wrap(p.yaw);tilt=clamp(0,maxTilt,Math.PI/2-p.pitch)
  // Follow the middle of the view down to the first ground it meets.
  const slope=Math.tan(tilt),ground=v=>{
   const shift=v*slope/R
   lat=p.lat+shift*Math.cos(heading)
   lon=wrap(p.lon+shift*Math.sin(heading)/Math.cos(HOME_LAT))
   return m.terrainLevel(...alpine.local({lat,lon}))
  }
  let near=0,rise=4
  while(rise<9000&&eye-rise>ground(rise)){near=rise;rise*=1.06}
  for(let i=0;i<20;i++){const v=(near+rise)/2;if(eye-v>ground(v))near=v;else rise=v}
  ground(rise)
  // surveyView lowers the eye as it tilts. Undo that to find the zoom.
  const drop=v=>v-Math.max(0,v-155)*(1-Math.cos(tilt))*(1-smooth(1800,4750,v))
  let a=rise,b=rise*8
  for(let i=0;i<40;i++){const v=(a+b)/2;if(drop(v)<rise)a=v;else b=v}
  h=goal=b
  perch=1;perched=[lat,lon,h,tilt,heading]
  transition={type:'stay',time:0,length:1,own:ownHands()}
 }
 // The survey keeps its eye well clear of ridges. Someone who flew here is
 // clear of them already, so that margin only returns once the view moves.
 let perch=0,perched=[]
 // One straight glide between the player's eye and the survey's.
 function between(from,to,k){
  const eye=p=>alpine.height(p)+p.h,z=mix(eye(from),eye(to),k),up=mix(from.h,to.h,k)
  const p=earthSurvey.camera(mix(from.lat,to.lat,k),wrap(from.lon+wrap(to.lon-from.lon)*k),up,
   from.yaw+wrap(to.yaw-from.yaw)*k,mix(from.pitch,to.pitch,k))
  p.fov=mix(from.fov,to.fov,k);p.orbit=true;p.orbitLift=mix(from.orbitLift||0,to.orbitLift||0,k);p.anchor=z-up
  return p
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
  resetHold();closeSites();$('godPins').hidden=true
  incoming=null;letGo()
  dragging=null;confirm='';held.clear()
  rebase()
  const target=exit?playEye():view(s),distance=R*Math.hypot(lat-target.lat,wrap(lon-target.lon)*Math.cos(target.lat))
  // A tilted survey orbits its target. Start from where its eye really is.
  const eye=pose.orbit&&Number.isFinite(pose.anchor)&&h<4750?Math.max(1,pose.anchor+pose.h-alpine.hydro().terrainLevel(...alpine.local({lat:pose.lat,lon:pose.lon}))):h
  transition={type:'home',time:0,length:exit?(h<3000&&distance<3000?1.5:2.65):1.65,start:eye,peak:clamp(eye,high,Math.max(eye,distance*.65)),
   fromLat:pose.lat,fromLon:pose.lon,fromYaw:pose.yaw,fromPitch:pose.pitch,exit,own:exit&&editing&&ownHands()}
  // Back to someone in the air close by, there is no need to look straight down.
  if(exit&&aloft()&&distance<target.h*4)transition={...transition,direct:true,length:1.1,from:pose}
  root.classList.toggle('leaving',!!exit)
  tilt=heading=0
  originView=target;goal=exit?Math.max(1,originView.h):85;manualSize=false
  readout(exit?'Returning to player · '+(usingPad?(typeof pad!=='undefined'?pad.legend('B'):'B'):'Esc')+' to skip':'Locating player',1700)
 }
 // Going down with disasters lined up starts them, whichever way down.
 const planned=()=>editing&&tool===6&&!!globalThis.worldEvents?.planning
 // Stopping at minimum height is safe. Only a sustained physical input
 // can enter the world. A slider change or inertial wheel scroll never can.
 function resetHold(){
  enterTime=0;pressing=zoomPressed=false;$('playHere').hidden=true
 }
 function checkHold(dt,key){
  if(placesOpen||incoming||goal!==low||h>low+.12)return resetHold()
  $('playHere').hidden=false
  const down=key||pressing||zoomPressed
  enterTime=down?Math.min(playHold,enterTime+Math.min(dt,.1)):0
  const start=planned()?'start your plan':'play',hint='Hold RT to '+start+' here'
  $('enterHint').textContent=down?'Release to cancel':usingPad?(typeof pad!=='undefined'?pad.legend(hint):hint):'Hold + or press here to '+start
  $('enterArc').style.setProperty('--progress',enterTime/playHold+'turn')
  if(enterTime>=playHold)descend()
 }
 const play=$('playHere')
 play.onpointerdown=e=>{play.setPointerCapture(e.pointerId);pressing=true}
 play.onpointerup=play.onpointercancel=play.onlostpointercapture=()=>{pressing=false}

 function descend(){
  const q=home(),m=alpine.hydro()
  q.body=s.body||0
  // Arrive looking at whatever there is to see.
  const events=globalThis.worldEvents,look=editing&&tool===6&&(events?.locked||planned())&&events.facing(...center())
  setGeo(q,lat,lon,look?look[0]:heading,0)
  const [x,y]=alpine.local(q)
  for(let i=0;i<=42;i++){
   const a=i*2.4,u=x+(i===42?0:.58*Math.sqrt(i)*Math.cos(a)),v=y+(i===42?0:.58*Math.sqrt(i)*Math.sin(a))
   // Keep the target even in a dense forest or enclosed build. Arrive
   // hovering above it if no footprint beside the cursor is walkable.
   const hover=i===42,z=Math.max(m.elevation(u,v),m.terrainLevel(u,v))
   const top=fieldcraft.timberFloor?.(u,v,z,z+3)??z
   if(!hover&&(m.ceiling(u,v,top)<top+2||m.solidHit?.(u,v,top,.44,1)||
      fieldcraft.timberCeiling?.(u,v,top)<top+1.85))continue
   chartMove(q,u-x,v-y)
   q.third=false
   q.tilt=look?look[1]:clamp(-1.05,1.05,pose.pitch);q.feet=top
   if(hover||m.waterDepth(u,v)>.65){q.wings=true;q.jump=hover?36:2}
   if(s.riding)companions.dismount(true)
   if(fieldcraft.seated||fieldcraft.placing)fieldcraft.travel()
   if(planned())events.commit()
   arriveEarth(q,'Arrived · '+(q.body?titleOf(q.body):'Earth'))
   events?.adopt?.()
   boom=null
   footing={z:m.terrainLevel(u,v),feet:q.feet,jump:q.jump}
   travel(true);transition.length=1.05;transition.direct=true
   if(!look)readout('Arriving here',1400)
   return
  }

 }
 // The last picture stays up and dissolves, so the player's view never cuts in.
 function finish(drawn=false){
  follow(null)
  if(pose)globalThis.sceneVeil?.take(420,drawn===true)
  $('godTarget').hidden=true;seen=[]
  if(experiment){$('basinMeter').hidden=true;experiment=null}
  nextBrush=brushShoulder=false
  resetHold();closeSites();$('godPins').hidden=true
  // The next visit starts without hands. The plain map never shows any.
  globalThis.divine?.hide()
  root.hidden=true;root.classList.remove('leaving');document.body.classList.remove('god-view')
  globalThis.eventAtlas?.close()
  incoming=null;impacts.clear();smoke.clear()
  pose=null;transition=null;dragging=null;held.clear();keys={}
  globalThis.garden?.setup(false)
  globalThis.worldEvents?.arrival()
  lastTime=performance.now();updateAudio()
  if(typeof pacing!=='undefined')pacing.invalidate()
 }
 const center=()=>alpine.local({lat,lon}).map(Math.round)
 // Back up far enough to see the whole footprint before it is cast. Only
 // a new power or size asks for it, so zooming in afterwards stays put.
 let framed=''
 const frameKey=()=>globalThis.worldEvents?.index+'/'+globalThis.worldEvents?.radius
 function frameEvent(){
  const events=globalThis.worldEvents
  if(!editing||tool!==6||!events||events.picking||events.locked)return 0
  const key=frameKey()
  if(framed===key)return 0
  framed=key
  return Math.min(8000,events.radius*2.6)
 }
 function apply(){
  if(!pose||transition||incoming||!editing||placesOpen||dial())return
  const [x,y]=center(),r=sizes[step()],signature=[x,y,r,tool].join('/')
  // A disaster has its own size, so it can be cast while the camera backs up.
  if(tool!==6&&Math.abs(Math.log(h/goal))>.02)return readout(zoomNotice,900)
  if(tool===7){globalThis.divine?.cast('Garden');return globalThis.garden?.work()}
  if(tool===6){
   const events=globalThis.worldEvents
   if(!events)return
   if(events.picking)return events.browse()
   if(events.locked){land();return events.pick(center(),readout,descend)}
   return line()
  }
  if(tool===5){globalThis.divine?.cast('River');return addPoint([x,y])}
  if(tool===2&&forge.mapGrade.picking){
   readout(forge.mapGrade.pick(x,y));gradeOptions();return
  }
  if(r>=800&&confirm!==signature){
   confirm=signature;readout('Confirm '+brushes[tool][0].toLowerCase()+' · '+unitLabel(r)+' radius',4000);return
  }
  confirm=''
  const m=alpine.hydro()
  // There is no ground to blacken here, so the fire burns on the water.
  if(tool===4&&m.waterDepth(x,y)>.04){
   const spot=Math.min(r,80)
   globalThis.divine?.cast(brushes[tool][0])
   globalThis.wildfire?.ignite(x,y,{called:true,power:3,spot,size:Math.max(8,spot/5)})
   return readout('Fire on the water')
  }
  const reduced=!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  globalThis.divine?.cast(brushes[tool][0])
  const shot={x,y,r,tool,reduced,start:effectTime()}
  // Pin the destination now. Panning while the rock falls cannot
  // move the strike or change which brush is applied.
  if(!tool&&!reduced){incoming=shot;readout(usingPad?'Incoming · Y to cancel':'Incoming · Z to cancel',500);return}
  strike(shot)
 }
 function strike({x,y,r,tool,reduced}){
  const m=alpine.hydro(),id=forge.godEdit(x,y,r,44+tool,tool===2?forge.mapGrade.cm:null)
  if(!id)return readout('No change here · Try a different site or size')
  undoIds.push(id);invalidate()
  globalThis.lessons?.mark('god')
  if(!reduced){
   if(impacts.size>=12)impacts.delete(impacts.keys().next().value)
   impacts.set(id,{x,y,r,tool,start:effectTime(),wet:m.waterDepth(x,y)>.04})
  }
  if(tool===4&&s.rain<=.25&&!(globalThis.atmosphere?.rain?.(x,y)>.25))
   globalThis.atmosphere?.emit?.('smoke',x,y,m.terrainLevel(x,y),r,Math.min(5,1+Math.log10(r)),id)
  if(tool===4&&!reduced){
   if(smoke.size>=16)smoke.delete(smoke.keys().next().value)
   smoke.set(id,{x,y,r,start:effectTime()})
  }
  const wet=m.waterDepth(x,y)
  readout(brushes[tool][0]+' · '+unitLabel(r)+' radius'+(wet>.02?' · '+unitLabel(wet)+' deep':''))
 }
 // Put the disaster in hand on the map, where it waits for the others.
 function line(){
  const events=globalThis.worldEvents
  if(!pose||transition||!editing||placesOpen||dial()||tool!==6||events?.locked)return
  if(!events.add(center(),readout))return
  globalThis.divine?.cast(events.options()[events.index])
  added()
 }
 function added(){
  const events=globalThis.worldEvents,key=(a,b)=>usingPad?typeof pad!=='undefined'?pad.legend(a):a:b
  readout(events.planning===1?'Added · '+key('X','X')+' starts it now, '+key('RB','R')+' picks your spot':'Added number '+events.planning,events.planning===1?3200:1200)
 }
 // Do not wait: start the plan from up here, or without one the disaster in hand.
 function unleash(){
  const events=globalThis.worldEvents
  if(!pose||transition||!editing||placesOpen||dial()||tool!==6||events?.locked)return
  const name=events.options()[events.index],count=events.planning
  if(count?!events.launch():!events.cast(center(),readout))return
  globalThis.divine?.cast(name)
  readout((count>1?'All '+count+' are on their way':count?'On its way':name)+(usingPad?' · Y to undo':' · Z to undo'),1400)
 }
 // The map slides to a suggested spot. Any push of the stick takes over.
 let glide=null,aimed=null
 function slide(x,y,height){
  const to=[HOME_LAT+y/R,wrap(HOME_LON+x/(R*Math.cos(HOME_LAT)))]
  glide={lat,lon,to,time:0}
  if(height)scale(clamp(low,high,height))
 }
 function land(){if(glide){[lat,lon]=glide.to;glide=null}}
 // A disaster is one undo, however many craters or burn rings it leaves.
 const castOf=new Map()
 function record(id,cast){
  if(!pose)return
  undoIds.push(id);castOf.set(id,cast);invalidate()
  globalThis.lessons?.mark('god')
 }
 function lookout(){
  const events=globalThis.worldEvents
  if(!pose||transition||!editing||placesOpen||dial()||tool!==6||events?.locked)return
  const before={lat,lon,goal}
  events.pick(center(),readout,descend)
  if(!events.locked)return
  aimed=before
  tilt=heading=0
  const spot=events.suggest()
  if(spot)slide(spot.x,spot.y,spot.h)
 }
 // Any disaster can be picked up by its icon, with a mouse or a finger, and
 // dropped where it should happen. A tap on the icon still only chooses it.
 let load=null
 const ghost=$('dropGhost')
 root.addEventListener('pointerdown',e=>{
  const icon=e.target.closest?.('#eventTiles button,#eventIcon,#eventWatch'),events=globalThis.worldEvents
  if(!icon||icon.disabled||e.button||load||!events||events.locked||!pose||transition||placesOpen||tool!==6)return
  const i=icon.parentElement===$('eventTiles')?[...$('eventTiles').children].indexOf(icon):events.index
  load={i,icon,id:e.pointerId,x:e.clientX,y:e.clientY,touch:e.pointerType!=='mouse',up:false,at:null,bad:''}
 })
 function carry(e){
  if(load?.id!==e.pointerId)return
  const events=globalThis.worldEvents
  if(!load.up){
   if(Math.hypot(e.clientX-load.x,e.clientY-load.y)<(load.touch?11:7))return
   if(transition||events.locked)return letGo()
   load.up=true;load.picking=events.picking
   if(load.picking)events.highlight(load.i)
   ghost.innerHTML=load.icon.querySelector('svg')?.outerHTML||''
   ghost.hidden=false;root.classList.add('dropping')
   try{load.icon.setPointerCapture(e.pointerId)}catch{}
  }
  e.preventDefault()
  // A finger hides what it touches, so it carries the disaster above itself.
  load.px=e.clientX;load.py=e.clientY-(load.touch?58:0)
  ghost.style.transform='translate('+load.px+'px,'+load.py+'px) translate(-50%,-112%)'
 }
 // The map can move or zoom under a still pointer, so look again each frame.
 function aimLoad(){
  if(!load?.up)return
  const r=load.icon.getBoundingClientRect(),home=load.px>r.left&&load.px<r.right&&load.py>r.top&&load.py<r.bottom
  load.at=home?null:penPoint({clientX:load.px,clientY:load.py})||null
  ghost.classList.toggle('bad',!load.at)
 }
 function letGo(){
  if(load?.up){
   ghost.hidden=true;root.classList.remove('dropping')
   // The click that follows a drag is not a choice.
   const icon=load.icon,stop=e=>{e.stopImmediatePropagation();e.preventDefault()}
   icon.addEventListener('click',stop,{capture:true,once:true})
   setTimeout(()=>icon.removeEventListener('click',stop,{capture:true}))
  }
  load=null
 }
 function drop(e){
  if(load?.id!==e.pointerId)return
  if(!load.up)return letGo()
  carry(e);aimLoad()
  const {at,i,picking}=load,events=globalThis.worldEvents
  letGo()
  if(!at||transition||tool!==6)return
  if(picking)events.select(i)
  if(events.add(at,readout)){globalThis.divine?.cast(events.options()[i]);added()}
  // The icons stay out for the next one, with a way to take this one back.
  if(picking){framed=frameKey();events.browse();$('dropUndo').hidden=!undoable()}
 }
 const undoable=()=>!!undoIds.length||!!globalThis.worldEvents?.quick||!!globalThis.worldEvents?.planning
 $('dropUndo').onclick=()=>{
  const events=globalThis.worldEvents
  if(!events?.picking)return
  events.select(events.index);undo();framed=frameKey();events.browse()
  $('dropUndo').hidden=!undoable()
 }
 window.addEventListener('pointermove',carry,{capture:true,passive:false})
 window.addEventListener('pointerup',drop,true)
 window.addEventListener('pointercancel',e=>{if(load?.id===e.pointerId)letGo()},true)
 // What it would reach if it were dropped here.
 function drawLoad(project){
  if(!load?.at)return
  const at=project(...load.at)
  if(!at)return
  const px=W/innerWidth,r=Math.max(10*px,globalThis.worldEvents.radius*at[2]),tint='#ffd78c'
  ctx.save()
  ctx.beginPath();ctx.arc(at[0],at[1],r,0,Math.PI*2)
  ctx.fillStyle='#ff982b2e';ctx.fill();ctx.lineWidth=2.5*px;ctx.strokeStyle=tint;ctx.stroke()
  ctx.beginPath();ctx.arc(at[0],at[1],3.5*px,0,Math.PI*2);ctx.fillStyle=tint;ctx.fill()
  const text='Drop here'
  ctx.font='600 '+13*px+'px Space, system-ui';ctx.textAlign='center';ctx.textBaseline='middle'
  const w=ctx.measureText(text).width+22*px,y=at[1]+22*px
  ctx.fillStyle='#071c2be6';ctx.beginPath();ctx.roundRect(at[0]-w/2,y-12*px,w,24*px,12*px);ctx.fill()
  ctx.fillStyle=tint;ctx.fillText(text,at[0],y+.5*px)
  ctx.restore()
 }
 // Back from the pin returns to where the player was aiming.
 function unpin(){
  if(!globalThis.worldEvents?.back())return false
  if(aimed){glide={lat,lon,to:[aimed.lat,aimed.lon],time:0};scale(aimed.goal);aimed=null}
  return true
 }
 $('eventNow').onclick=unleash
 $('eventGround').onclick=lookout
 $('eventUndo').onclick=()=>undo()
 function undo(){
  if(!editing||placesOpen||dial())return
  if(tool===6&&globalThis.worldEvents?.locked)return
  if(tool===6&&globalThis.worldEvents?.planning)return readout('Took '+globalThis.worldEvents.unplan()+' off the map',1100)
  if(tool===6&&globalThis.worldEvents?.active&&!globalThis.worldEvents.quick)return $('eventEnd').onclick()
  if(tool===6&&!transition&&globalThis.worldEvents?.recall())return readout('Called off',900)
  if(tool===5&&draft.length){draft.pop();return}
  if(incoming){incoming=null;readout('Strike canceled');return}
  if(!pose||transition||!undoIds.length)return
  confirm=''
  const last=forge.history().findLast(e=>e.op[4]<50||e.op[4]>=64&&e.op[4]<232)
  if(last?.op[0]!==undoIds.at(-1))return readout('A newer edit is in the way')
  const cast=castOf.get(last.op[0])
  if(cast){
   globalThis.worldEvents?.dropCast(cast)
   while(undoIds.length&&castOf.get(undoIds.at(-1))===cast){
    const id=undoIds.at(-1)
    if(forge.history().findLast(e=>e.op[4]<50||e.op[4]>=64&&e.op[4]<232)?.op[0]!==id)break
    forge.undo();undoIds.pop();castOf.delete(id);globalThis.atmosphere?.cancel?.(id)
    // The strokes of a slide all go at once.
    const left=new Set(forge.history().map(e=>e.op[0]))
    while(undoIds.length&&castOf.get(undoIds.at(-1))===cast&&!left.has(undoIds.at(-1)))castOf.delete(undoIds.pop())
   }
   invalidate();readout('Terrain restored');return
  }
  forge.undo();impacts.delete(last.op[0]);smoke.delete(undoIds.pop());globalThis.atmosphere?.cancel?.(last.op[0]);invalidate();readout('Terrain restored')
 }
 // The list of events moves the view to one, and opens the card of
 // whichever is nearest to the middle.
 function visit(e){
  if(transition||incoming||placesOpen)return
  resetHold();held.clear();dragging=null;confirm='';follow(null)
  globalThis.sceneVeil?.take(420)
  lat=HOME_LAT+e.y/R;lon=wrap(HOME_LON+e.x/(R*Math.cos(HOME_LAT)))
  tilt=heading=0
  scale(clamp(420,high,Math.max(3.2*(e.r||0),e.to?2.6*Math.hypot(e.to[0]-e.x,e.to[1]-e.y):0)))
 }
 function overlook(){
  if(!pose||placesOpen)return null
  const [x,y]=center()
  return {x,y,h,free:!transition}
 }
 function present(){
  showClock()
  const ready=!transition
  if(experiment){
   const msg=experiment.read()
   if($('basinDepth').textContent!==msg)$('basinDepth').textContent=msg
  }
  if($('godMessage').textContent===zoomNotice&&Math.abs(Math.log(h/goal))<=.02)readout('')
  if(performance.now()>until&&$('godMessage').textContent){readout('');confirm=''}
  // A river being drawn keeps the width it started with.
  if(!manualSize&&!draft.length){
   radius=sizes.indexOf(3)
   while(radius<(tool===5?sizes.indexOf(12000):sizes.length-1)&&Math.sqrt(sizes[radius]*sizes[radius+1])<h*(tool===5?.018:.11))radius++
  }
  const r=tool===7?.55:tool===6?(globalThis.worldEvents?.locked?3:globalThis.worldEvents?.radius||0):sizes[step()]
  ring.hidden=!ready||!editing||tool===6&&!!globalThis.worldEvents?.locked||placesOpen||!!dial()||!!load?.up
  // Match a chart-metre disc to the projected planet as Earth curves away.
  const k=2*r*innerHeight/((pose.h+(pose.orbitLift||0))*pose.fov)*Math.sin(pose.pitch)
  ring.style.height=ring.style.width=k+'px'
  ring.style.transform='translate(-50%,-50%) scaleY('+Math.sin(pose.pitch)+')'
  // A small brush seen from high up keeps a mark of fixed size around it.
  ring.classList.toggle('far',k<30)
  ring.style.setProperty('--upright',1/Math.sin(pose.pitch))
  $('godPlace').textContent=(Math.abs(lat)/rad).toFixed(3)+(lat<0?'°S':'°N')+'  '+(Math.abs(lon)/rad).toFixed(3)+(lon<0?'°W':'°E')
  $('godHeight').textContent=unitLabel(pose.h+(pose.orbitLift||0))+' above '+(s.body?titleOf(s.body):'Earth')
  slider.disabled=!ready
  slider.value=Math.round(Math.log(Math.max(low,goal)/low)*1000/span)
  $('godRadius').textContent=tool===5?'Width '+unitLabel(2*r):'Radius '+unitLabel(r)
  $('godFlow').disabled=!ready||draft.length<2||!!incoming
  if(tool<6&&!dial())showDialCenter($('godApply'),$('godTools').children[tool],tool===5?'Add point':tool===2&&forge.mapGrade.picking?'Sample':confirm?'Confirm':brushes[tool][0])
  $('eventUndo').hidden=!undoable()
  $('godApply').classList.toggle('confirm',!!confirm)
  $('godApply').disabled=!ready||!!incoming
  $('godSmall').disabled=!ready||step()<=smallest()
  $('godBig').disabled=!ready||tool===5&&r>=12000||step()===sizes.length-1||sizes[step()+1]>h*.47
  $('godUndo').disabled=!ready||!incoming&&!undoIds.length&&!draft.length
 }
 // Orbit the brush, keeping its chart address fixed for edits and travel.
 // Blend from the local tangent plane to a great-circle offset at altitude.
 function surveyView(yaw,pitch){
  if(transition&&transition.type!=='stay'||!tilt)return earthSurvey.camera(lat,lon,h,yaw,pitch)
  const t=Math.asin(Math.sin(tilt)/(1+h/R)),sin=Math.sin(yaw),cos=Math.cos(yaw)
  // At valley scale, orbit the target instead of trucking the camera
  // kilometres backwards when tilting. Keep the close inspection height
  // and restore the spherical eye before the planetary handoff.
  const rise=h-Math.max(0,h-155)*(1-Math.cos(t))*(1-smooth(1800,4750,h))
  const shift=rise*Math.tan(t)/R,globe=smooth(4750,8200,h)
  const arc=Math.asin((1+h/R)*Math.sin(t))-t
  // Rotate from the target along its tangent, transporting the heading
  // with it. This remains defined even when the orbit passes over a pole.
  const a=Math.cos(arc),b=Math.sin(arc),c=Math.cos(lat),s=Math.sin(lat)
  const camLat=Math.atan2(s*a-c*b*cos,Math.hypot(c*a+s*b*cos,b*sin))
  const dl=Math.atan2(b*sin,c*a+s*b*cos)
  const bearing=Math.atan2(c*sin,c*a*cos+s*b)
  const phi=mix(lat-shift*cos,camLat,globe)
  const lambda=lon-mix(shift*sin/(Math.cos(HOME_LAT)*earthSurvey.east(lat,h)),dl,globe)
  // Anchor at the cursor, but clear ridges under the orbiting eye.
  // Sample the entire sight line. Raising the eye by L lifts a point at
  // fraction f from the pivot by f*L. Re-aim so edits stay centred.
  let lift=0
  if(h<4750){
   const m=alpine.hydro(),[x,y]=alpine.local({lat,lon})
   const [u,v]=alpine.local({lat:phi,lon:wrap(lambda)})
   const span=Math.hypot(u-x,v-y),base=m.terrainLevel(x,y)
   const steps=clamp(1,48,Math.ceil(span/6))
   for(let k=1;k<=steps;k++){
    const f=k/steps
    const dz=m.terrainLevel(x+f*(u-x),y+f*(v-y))-base
    lift=Math.max(lift,dz/f+(1-perch)*Math.min(.55*rise,Math.max(3,.22*rise))-rise)
   }
   lift*=smooth(4750,3000,h)
   // Going along with somebody fast, the view rises over ridges and comes down
   // again without a jolt.
   if(trailing)lift=trailing.lift=mix(trailing.lift??lift,lift,trailing.k||0)
   if(lift)pitch+=Math.sign(t)*(Math.atan2(rise+lift,span)-Math.atan2(rise,span))
  }
  const p=earthSurvey.camera(phi,wrap(lambda),rise,yaw+wrap(bearing-yaw)*globe,pitch-t)
  p.orbitLift=lift
  if(h<8200*1.38){
   p.chartEast=earthSurvey.east(lat,h)
   p.orbit=true
  }
  return p
 }
 function frame(dt,waterSeconds=dt){
  if(!pose||document.hidden)return
  let pitch=Math.PI/2,yaw=0,eyes=0,home=false
  const logMix=(a,b,t)=>Math.exp(mix(Math.log(a),Math.log(b),t))
  if(transition){
   // One slow frame must not skip a piece of the flight.
   const a=transition,t=Math.min(1,(a.time+=Math.min(dt,.05))/a.length)
   if(a.type==='stay')yaw=heading
   else if(a.type==='rise'){
    eyes=1-gentle(0,.8,t);yaw=wrap(originView.yaw)*(1-gentle(.1,1,t))
    if(a.to){
     const k=gentle(0,1,t)
     lat=mix(originView.lat,a.to[0],k);lon=wrap(originView.lon+wrap(a.to[1]-originView.lon)*k)
    }
    pitch=mix(Math.PI/2,originView.pitch,eyes)
    h=logMix(a.start,goal,gentle(0,1,t))
   }else{
    const pan=smooth(.08,.54,t),lift=smooth(0,.32,t)
    lat=mix(a.fromLat,originView.lat,pan);lon=wrap(a.fromLon+wrap(originView.lon-a.fromLon)*pan)
    const down=smooth(a.peak>a.start?.45:0,1,t)
    h=logMix(logMix(a.start,a.peak,lift),goal,down)
    eyes=a.exit?gentle(.3,1,t):0
    pitch=mix(mix(a.fromPitch,Math.PI/2,lift),originView.pitch,eyes)
    yaw=mix(a.fromYaw,0,lift)+wrap(originView.yaw)*eyes
    if(a.direct){
     yaw=a.fromYaw+wrap(originView.yaw-a.fromYaw)*down
     pitch=mix(a.fromPitch,originView.pitch,down)
    }
   }
   if(t>=1){
    if(a.exit)home=true
    else transition=null
    if(a.type==='rise'&&experiment&&!alpine.hydro().regionCover(experiment.survey.x,experiment.survey.y)){
     const {x,y,r}=experiment.survey
     experiment.prepare?.(forge.godEdit)
     const shot={x,y,r,tool:0,start:effectTime(),reduced:!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches}
     if(shot.reduced)strike(shot)
     else incoming=shot
    }
   }
  }else{
   if(glide){
    const g=glide,k=smooth(0,1,(g.time+=dt)/.7)
    lat=mix(g.lat,g.to[0],k);lon=wrap(g.lon+wrap(g.to[1]-g.lon)*k)
    if(k>=1)glide=null
   }
   const wide=frameEvent()
   if(wide>goal)scale(wide)
   if(glide&&trailing)follow(null)
   if(trailing)keepUp(dt)
   heading=wrap(heading+(Number(held.has('KeyK'))-Number(held.has('KeyJ')))*dt*1.55)
   yaw=heading
   const key=(...codes)=>+codes.some(c=>held.has(c))
   tilt=clamp(-maxTilt,maxTilt,tilt+(key('KeyE')-key('KeyQ'))*dt*.95)
   const rate=dt*h*.65
   move((key('KeyD','ArrowRight')-key('KeyA','ArrowLeft'))*rate,(key('KeyW','ArrowUp')-key('KeyS','ArrowDown'))*rate)
   const direction=key('Minus','NumpadSubtract')-key('Equal','NumpadAdd')
   if(direction)zoomBy(dt*direction*2)
   const delta=clamp(-dt*2.4,dt*2.4,Math.log(goal/h)*(1-Math.exp(-dt*5)))
   h*=Math.exp(delta)
   if(Math.abs(h-goal)<.0001*h)h=goal
   checkHold(dt,direction<0)
  }
  // Require a fresh poll for every step of hold-to-enter. A disconnected
  // controller or another modal taking input cannot finish a prior hold.
  zoomPressed=false
  s.time+=dt;globalThis.livingClock?.step(dt,s)
  if(editing&&!dial()&&tool===7)globalThis.garden?.inspect(...center(),h,!transition&&!placesOpen,waterSeconds,readout)
  else globalThis.garden?.elapse(waterSeconds)
  if(incoming&&effectTime()-incoming.start>=flightTime){
   const shot=incoming;incoming=null;strike(shot)
  }
  for(const [id,fx] of impacts)if(effectTime()-fx.start>(fx.tool===4?2.3:1.12))impacts.delete(id)
  pose=surveyView(yaw,pitch)
  if(transition?.type==='stay'){
   pose.orbitLift||=0
   pose.anchor=alpine.hydro().terrainLevel(...alpine.local({lat,lon}))+pose.orbitLift
   pose=between(originView,pose,gentle(0,1,transition.time/transition.length))
  }else if(transition?.from)pose=between(transition.from,originView,gentle(0,1,transition.time/transition.length))
  if(perch&&(perch<1||[lat,lon,h,tilt,heading].some((v,i)=>v!==perched[i])))perch=Math.max(0,perch-dt*.8)
  pose.godSurvey=true
  // Whoever stands around the player stays in the picture on the way.
  pose.company=!!transition
  if(s.walk&&originView.ship&&h<1200)pose.ship=originView.ship
  if(clouds&&pose.surveyWeather&&!(typeof trials!=='undefined'&&trials.noClouds)){
   pose.noClouds=false
   pose.weather=pose.surveyWeather
   pose.cloudTime=globalThis.atmosphere?.cloudTime?.(s)??s.time
   if(typeof skyRules!=='undefined'&&skyRules.calm&&skyRules.fair){
    pose.weather=[0,0,0,0];pose.fairClouds=true
   }
  }
  pose.blendScale=alpine.hydro().regionDetail?.(...alpine.local(pose))||1
  pose.fov=mix(pose.fov,originView.fov,eyes)
  if(eyes&&!transition?.from)pose.anchor=mix(alpine.height(pose),originView.anchor,eyes)
  // A planetary view must not wake every stored river tile on Earth.
  alpine.flowStep(waterSeconds,h<8200*pose.blendScale?pose:s)
  if(pose.orbit&&transition?.type!=='stay'&&!transition?.from)pose.anchor=alpine.hydro().terrainLevel(...alpine.local({lat,lon}))+pose.orbitLift
  // Pass the real eye in chart metres to both the depth-tested suit
  // and the sight fan. Survey camera pan and tilt never move the player.
  if(s.walk&&h<155&&(boom||eyes<.72)&&!s.rover){
   const [x,y]=alpine.local(s),[u,v]=alpine.local(pose)
   if(Math.hypot(x-u,y-v)<h*7+120){
    const z=(s.feet??alpine.hydro().terrainLevel(x,y))+view(s).h
    pose.observer={x,y,z,yaw:sightYaw(),pitch:originView.pitch,cone:showSight}
   }
  }
  globalThis.divine?.begin()
  aimLoad()
  draw();present()
  globalThis.divine?.end()
  if(home)finish(true)
 }
 function padInput(edge,btn,x,y,dt,turn=0,look=0){
  if(!usingPad){usingPad=true;guide()}
  if(placesOpen){
   if(edge[1]||edge[8]||edge[17])closeSites()
   else if(edge[12]||edge[13])focusSite(edge[12]?-1:1)
   else if(edge[0])$('siteChoices').children[choice]?.click()
   return
  }
  if(edge[1]&&transition?.exit)return finish()
  if(globalThis.creatureSpeeds?.pad(edge))return
  const armed=editing&&!dial()&&!transition
  const staging=tool===6&&!!globalThis.worldEvents?.locked
  // An open seed list goes back a page before B puts the hands away.
  if(edge[1]&&armed&&tool===7&&globalThis.garden?.back?.())return guide()
  if(edge[1])return armed&&!staging?setEditing(false):back()
  // Create / View names what is in view while a power is in hand. L3 and
  // the touchpad still open Places.
  if(edge[8]&&armed)return toggleReveal()
  if(edge[4]&&!transition&&!btn[11]&&!staging&&!incoming&&!draft.length){
   if(!editing)return toggle()
   if(dial()&&lastAction)return $('godRepeat').onclick()
   if(!dial())return powers()
  }
  if(armed)globalThis.divine?.move(turn,look)
  // The triggers only ever zoom, with or without a power in hand.
  if(!!btn[6]!==!!btn[7])zoomBy((btn[6]?1:-1)*dt*2.1)
  zoomPressed=!!btn[7]&&!btn[6]&&!transition
  if(edge[11]&&btn[4]&&!transition){$('godClouds').onclick();return}
  // A tap of RB acts on release. Held, it turns the D-pad into time,
  // Fly here and Clouds, with or without a power in hand.
  if(edge[5])nextBrush=transition?'':!editing?'event':dial()?'layout':tool<6||tool===6&&!globalThis.worldEvents?.locked?'tool':''
  if(btn[5]&&(edge[14]||edge[15])){
   nextBrush=''
   if(playControls.clockStep(edge[15]?1:-1))return
  }
  if(btn[5]&&(edge[12]||edge[13])){
   nextBrush=''
   return edge[12]?flyHere():$('godClouds').onclick()
  }
  if(!btn[5]&&nextBrush){
   const layoutTap=nextBrush==='layout'
   nextBrush=''
   if(!editing){if(!transition)globalThis.eventAtlas?.next()}
   else if(layoutTap){if(dial()&&!transition)switchLayout()}
   else if(editing&&!transition&&!dial()&&tool<6)select((tool+1)%6)
   else if(tool===6)lookout()
  }
  if(stickLatch){
   if(Math.hypot(turn,look)<.36)stickLatch=false
   else turn=look=0
  }
  // Pan and zoom stay live even during a dwell. A shoulder reserves
  // only the right stick for the non-modal tool wheels.
  const aiming=!!dial()||editing&&btn[4]&&!(tool===6&&globalThis.worldEvents?.locked)
  if(!transition){
   if(!aiming){
    heading=wrap(heading+turn*dt*1.55)
    tilt=clamp(-maxTilt,maxTilt,tilt-look*dt*.95)
    turn=look=0
   }
   if(edge[11])tilt=heading=0
   move(x*dt*h*.74,-y*dt*h*.74)
  }
  if(dial()&&!transition){
   if(edge[3]&&tool===6&&!menuOpen&&globalThis.worldEvents?.active)return $('eventEnd').onclick()
   if(edge[0]){stickLatch=Math.hypot(turn,look)>.36;return choose()}
   if(edge[12]||edge[13]||edge[14]||edge[15])stepMenu(edge[12]||edge[14]?-1:1,edge[12]||edge[13])
   if(!layout&&Math.hypot(turn,look)>.55){
    const n=count()
    const slot=(Math.round(Math.atan2(turn,-look)*n/(2*Math.PI))+n)%n
    highlight(menuOpen?directions.indexOf(slot):slot)
    dwell+=Math.min(.08,dt)/.78
    if(dwell>=1){stickLatch=true;return choose()}
   }else dwell=0
   $(dial()).style.setProperty('--progress',dwell+'turn')
   if(edge[8]||edge[17]||edge[10])showSites()
   return
  }
  if(editing&&!transition&&tool<6){
   // Keep short shoulder taps for cycling tools. Holding LB gives
   // the right stick to the settings dial without tilting the lens.
   if(btn[4]){
    if(edge[4]){brushShoulder=true;brushUsed=false}
    if(brushShoulder){
     if(brushDial.input(edge,turn,look,dt))brushUsed=true
     return
    }
   }else if(brushShoulder){
    brushShoulder=false;brushDial.clear()
    if(!brushUsed)select((tool+5)%6)
    return
   }
  }
  // Release the shoulder to return confirm to the centre action,
  // even after hovering or stepping through a disaster setting.
  if(editing&&!transition&&tool===6&&!globalThis.worldEvents?.locked){
   if(aiming&&globalThis.worldEvents?.tune(edge,turn,look,dt))return
   if(!aiming)globalThis.worldEvents?.clearFocus?.()
  }
  if(editing&&!transition&&tool===7&&globalThis.garden?.pad(edge,turn,look,dt))return
  if(editing&&tool===6&&!transition){
   if(edge[2]&&!globalThis.worldEvents?.locked)return unleash()
   if(edge[3])return undo()
   if(edge[1]&&globalThis.worldEvents?.locked)return unpin()
   if(globalThis.worldEvents?.pad(edge,apply))return
  }
  if(edge[8]||edge[17]||edge[10])return showSites()
  if(transition)return
  // Hold the D-pad to run through the sizes.
  if(edge[12]||edge[13])sizeHold={button:edge[12]?12:13,wait:.33}
  else if(sizeHold&&(!btn[sizeHold.button]||edge.some(Boolean)))sizeHold=null
  else if(sizeHold&&(sizeHold.wait-=dt)<=0){
   const before=radius
   sizeHold.wait=.088;resize(sizeHold.button===12?1:-1)
   if(radius===before)sizeHold=null
  }
  if(!editing&&!readOnly&&(edge[12]||edge[13]))return resize(edge[12]?1:-1)
  if(!editing&&!readOnly&&(edge[3]||edge[14]||edge[15])){
   const prior=lastAction?.tool
   toggle()
   if(prior!=null&&!edge[3])select(((prior<6?prior:lastTerrain)+(edge[15]?1:5))%6)
   return
  }
  if(editing&&tool<6&&(edge[14]||edge[15])){
   if(tool===2)return gradeOptions((edge[15]?[4,0,3,1,2]:[1,3,4,2,0])[forge.mapGrade.mode])
   return brushDial.key(edge[15]?'ArrowRight':'ArrowLeft')
  }
  if(edge[2])return editing&&tool===5?carve():travel(false)
  if(edge[0]&&!editing&&!$('godRide').hidden)return rideHere()
  if(!editing)return
  if(edge[15]&&tool<6)return tool===2?gradeOptions([4,0,3,1,2][forge.mapGrade.mode]):select(6)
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
 $('godRide').onclick=rideHere
 $('godHome').onclick=()=>travel(false)
 $('godBack').onclick=()=>travel(true)
 $('godSmall').onclick=()=>resize(-1)
 $('godBig').onclick=()=>resize(1)
 $('godFlow').onclick=carve
 $('godApply').onclick=apply;$('godUndo').onclick=undo
 slider.oninput=()=>scale(low*Math.exp(span*slider.value/1000))
 for(const b of root.querySelectorAll('[data-alt]'))b.onclick=()=>scale(+b.dataset.alt)
 let tapped=null
 pan.oncontextmenu=e=>e.preventDefault()
 pan.onpointerdown=e=>{
  pan.setPointerCapture(e.pointerId)
  const pen=editing&&!dial()&&tool===5&&e.button===0&&!transition
  dragging=[e.clientX,e.clientY,e.pointerId,pen]
  tapped=editing&&!dial()&&tool===6&&e.button===0&&!transition?[e.clientX,e.clientY]:null
  if(pen)addPoint(penPoint(e))
 }
 pan.onpointerup=e=>{
  // A click brings that spot under the pin, or under the power in hand.
  const point=tapped&&dragging?.[2]===e.pointerId&&penPoint(e)
  tapped=null
  if(point)slide(...point)
  if(dragging?.[2]===e.pointerId&&dragging[3])addPoint(penPoint(e),Math.max(1,sizes[step()]*.18))
  dragging=null
 }
 pan.onpointermove=e=>{
  if(dragging?.[2]!==e.pointerId)return
  if(tapped&&Math.hypot(e.clientX-tapped[0],e.clientY-tapped[1])<6)return
  tapped=null
  if(dragging[3])return addPoint(penPoint(e),Math.max(3,sizes[step()]*.72,h*.014))
  const u=h*pose.fov/innerHeight
  move((dragging[0]-e.clientX)*u,(e.clientY-dragging[1])*u)
  dragging=[e.clientX,e.clientY,e.pointerId]
 }
 pan.onlostpointercapture=()=>dragging=null
 window.addEventListener('wheel',e=>{
  if(!pose||placesOpen||paused)return
  e.preventDefault();e.stopImmediatePropagation()
  if(e.deltaY)zoomBy(clamp(-.55,.55,e.deltaY*(e.deltaMode?.06:.003)))
 },{capture:true,passive:false})
 function releaseInput(){letGo();held.clear();dragging=null;resetHold()}
 window.addEventListener('blur',releaseInput)
 $('godSettings').onclick=()=>toggleMenu()
 window.addEventListener('keydown',e=>{
  if(paused)return
  const k=e.code
  if(!pose){
   if(k!=='KeyG'||!e.shiftKey||e.repeat||e.ctrlKey||e.metaKey||e.altKey||paused||!started||panel||e.target.matches?.('input,textarea'))return
   e.preventDefault();e.stopImmediatePropagation();enter();return
  }
  if(!placesOpen&&globalThis.creatureSpeeds?.heard(e))return
  if(e.metaKey||e.ctrlKey||k==='Tab'||k==='F7')return
  e.stopImmediatePropagation()
  if(usingPad){usingPad=false;guide()}
  if(!placesOpen&&k==='KeyV'){
   e.preventDefault();if(!e.repeat)$('godClouds').onclick();return
  }
  if(!placesOpen&&(k==='PageUp'||k==='PageDown')){
   e.preventDefault()
   if(!e.repeat)playControls.clockStep(k==='PageUp'?1:-1)
   return
  }
  if(editing&&!placesOpen&&k==='KeyM'){
   e.preventDefault();if(!e.repeat)switchLayout();return
  }
  if(load?.up&&k==='Escape'){e.preventDefault();letGo();return}
  if(dial()&&!placesOpen){
   if(k==='KeyZ'&&!$('dropUndo').hidden){e.preventDefault();if(!e.repeat)$('dropUndo').onclick();return}
   if(layout===2&&/^Digit[1-9]$/.test(k)){
    e.preventDefault()
    const j=Number(k.slice(-1))-1
    if(!e.repeat&&j<count()){highlight(j);choose()}
    return
   }
   if(['ArrowLeft','ArrowUp','ArrowRight','ArrowDown','Enter','Space'].includes(k)){
    e.preventDefault()
    if(!e.repeat){
     if(k==='Space'||k==='Enter')choose()
     else stepMenu(k==='ArrowLeft'||k==='ArrowUp'?-1:1,k==='ArrowUp'||k==='ArrowDown')
    }
    return
   }
  }
  if(editing&&!transition&&!placesOpen&&!dial()&&tool<6&&
    (k.startsWith('Arrow')||k==='Enter'&&brushDial.focused)){
   e.preventDefault();if(!e.repeat)brushDial.key(k);return
  }
  if(editing&&!menuOpen&&tool===7&&!placesOpen&&!transition&&globalThis.garden?.key?.(k)){
   e.preventDefault();return
  }
  if(editing&&!menuOpen&&tool===6&&!placesOpen&&!transition){
   const button={ArrowLeft:14,ArrowRight:15,ArrowUp:12,ArrowDown:13,KeyX:2,KeyH:10}[k]
   if(k==='KeyX'&&!globalThis.worldEvents?.locked){e.preventDefault();if(!e.repeat)unleash();return}
   if(k==='KeyC'){e.preventDefault();if(!e.repeat)undo();return}
   if(button&&globalThis.worldEvents?.pad({[button]:true},apply)){e.preventDefault();return}
  }
  e.preventDefault();held.add(k)
  if(usingPad){usingPad=false;guide()}
  if(e.repeat)return
  if(placesOpen){
   if(k==='Escape'||k==='KeyO')closeSites()
   else if(k==='ArrowDown'||k==='ArrowUp')focusSite(k==='ArrowUp'?-1:1)
   else if(k==='Space'||k==='Enter')$('siteChoices').children[choice]?.click()
   held.clear();return
  }
  if(k==='KeyO')showSites()
  if(k==='KeyF')flyHere()
  if(k==='Escape')return transition?.exit?finish():back()
  if(k==='KeyG')return e.shiftKey?swap():toggle()
  if(k==='Home')return travel(false)
  if(!editing){if(k==='KeyN')globalThis.eventAtlas?.next();return}
  if(k==='BracketRight'||k==='BracketLeft')resize(k==='BracketRight'?1:-1)
  if(k==='KeyL'&&tool===2)return gradeOptions([4,0,3,1,2][forge.mapGrade.mode])
  if(/^Digit[1-8]$/.test(k))select(+k.slice(-1)-1)
  if(k==='Enter'&&tool===5)return carve()
  if(k==='Space'||k==='Enter')apply()
  if(k==='KeyZ')undo()
  if(k==='KeyR')lookout()
  if(k==='KeyN')toggleReveal()
 },true)
 window.addEventListener('keyup',e=>{if(pose){held.delete(e.code);e.stopImmediatePropagation()}},true)

 // Reserve one of the 32 orbital texture layers for a magnified window.
 // Base pages cover the journal. A window is just another sample of the
 // same bed and water surface. No camera change advances the simulation.
 let nextHealing=Infinity,lastSnow=-1,revision=-1,wetVersion=-1,stamps=[],tiles=[],lastBase,lastDetail,display
 const windows=new Map(),work=new WeakMap(),water=0xff966a24,ocean=0xff593214
 function invalidate(){revision=-1}
 function surveyTile(m,{x,y,r}){
  const pixels=new Uint32Array(4096),pending=new Uint16Array(4096)
  const sample=r>=2048?m.mapRegional:m.mapTerrain
  let n=0
  for(let j=0;j<64;j++)for(let i=0;i<64;i++){
   const u=x+(i-31.5)*r/32,v=y+(j-31.5)*r/32
   if(!m.regionCover(u,v)&&!m.impactSoot?.(u,v))continue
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
 function footprint(stamp){
  let [,x,y,r,kind]=stamp
  if(kind===44)r*=1.35
  if(kind===45)r=Math.abs(r)
  if((kind===46||kind===48)&&Array.isArray(r))r=r[0]
  if(kind===49){
   const tail=r.slice(3),xs=[x],ys=[y]
   for(let i=0;i<tail.length;i+=2){xs.push(tail[i]);ys.push(tail[i+1])}
   const w=Math.min(...xs),e=Math.max(...xs),s=Math.min(...ys),n=Math.max(...ys)
   x=(w+e)*.5;y=(s+n)*.5;r=Math.max(e-w,n-s)*.5+2*r[0]
  }
  return {x,y,r}
 }
 function overview(m){
  const rev=m.worldRevision(),wet=m.regionWaterVersion(),old=wetVersion
  // Expire a recovered burn once, even when the map stays open as
  // time advances. A normal calendar tick should not rebuild the atlas.
  const day=Math.floor(globalThis.garden?.days||0),dirty=revision!==rev||day>=nextHealing
  if(!dirty&&wetVersion===wet)return
  if(dirty)nextHealing=Infinity
  const next=dirty?forge.history().map(v=>v.op).filter(a=>{
   if(a[4]===48){
    const end=(Array.isArray(a[3])?a[3][1]:0)+365
    if(day>=end)return false
    nextHealing=Math.min(nextHealing,end)
   }
   // Cleared land shows on the map until young trees close over it.
   const cleared=forge.clearedOn?.(a)??-1
   if(cleared>=0){
    if(day>=cleared+1280)return false
    nextHealing=Math.min(nextHealing,cleared+1280)
   }
   return a[4]>=44&&a[4]<=49
  }):stamps
  const snow=m.snowVersion?.()||0
  const refreshSnow=snow!==lastSnow&&stamps.some(op=>op[4]===44)
  lastSnow=snow
  const same=!refreshSnow&&(next===stamps||next.length===stamps.length&&next.every((v,i)=>v===stamps[i]))
  revision=rev;wetVersion=wet
  if(same&&wet===old)return
  if(same&&wet>old&&old>=0){
   const result=tiles.map(t=>advanceTile(m,t))
   if(result.some((t,i)=>t!==tiles[i]))tiles=result
   return
  }
  // Additions, undo and healed burns touch only pages overlapping
  // their coordinates. A drawn river spans the full stroke, including
  // both banks. Wet fronts keep their independent incremental queue.
  const before=new Set(stamps),after=new Set(next),changed=[]
  for(const op of stamps)if(!after.has(op))changed.push(footprint(op))
  for(const op of next)if(!before.has(op)||refreshSnow&&op[4]===44)changed.push(footprint(op))
  const touches=t=>!changed.length||changed.some(a=>Math.max(Math.abs(a.x-t.x),Math.abs(a.y-t.y))<=a.r+t.r+2)
  // An inlet may wet a previous basin through a chain of cuts. Follow
  // overlaps within the 31 base pages before reusing dry material.
  const pending=new Set(tiles)
  for(let i=0;i<changed.length&&pending.size;i++){
   const a=changed[i]
   for(const t of pending)if(Math.max(Math.abs(a.x-t.x),Math.abs(a.y-t.y))<=a.r+t.r+2){
    changed.push(t);pending.delete(t)
   }
  }
  stamps=next
  for(const [key,t] of windows)if(touches(t))windows.delete(key)
  const groups=[]
  for(const stamp of stamps){
   const {x,y,r}=footprint(stamp)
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
  tiles=groups.sort((a,b)=>a.r-b.r).map(g=>{
   const reuse=!touches(g)&&tiles.find(t=>t.x===g.x&&t.y===g.y&&t.r===g.r)
   return reuse?advanceTile(m,reuse):surveyTile(m,g)
  })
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
 let areaStamp
 const byScale=new Map()
 function workSites(height){
  if(typeof activityAreas!=='function'||globalThis.fieldSession)return []
  const stamp=forge.activityRevision+'/'+globalThis.garden?.siteRevision
  if(stamp!==areaStamp){
   byScale.clear()
   areaStamp=stamp
  }
  const span=activitySpan(height)
  if(!byScale.has(span))byScale.set(span,activityAreas(forge.history(),globalThis.garden?.beds?.(),span))
  return byScale.get(span)
 }
 function inspectArea(a){
  closeSites();resetHold()
  if(transition||incoming)return
  held.clear();dragging=null;confirm=''
  lat=HOME_LAT+a.y/R;lon=wrap(HOME_LON+a.x/(R*Math.cos(HOME_LAT)))
  tilt=heading=0
  scale(Math.min(high,a.height))
  readout(a.name+' · '+a.changes+(a.changes===1?' change':' changes'))
 }
 // The picker always offers individual destinations, regardless of the
 // grouping on the map behind it.
 const destinations=(height=0)=>[...workSites(height),...(s.body?[]:globalThis.highways?.places||[]),...(s.body?[]:globalThis.civic?.places||[]),...(globalThis.waymarks?.places()||[]),...(fieldcraft.signPlaces?.()||[]),...(s.body?[]:globalThis.fieldStation?.places||[])]
 function drawSites(project,x,y){
  const sites=destinations(h)
  const layer=$('godPins'),clusters=[]
  layer.hidden=false
  const player=$('godPlayer'),[u,v]=alpine.local(s)
  const here=h<4750&&Math.hypot(u-x,v-y)>h*7+120?null:project(u,v)
  player.hidden=!!pose.observer&&h<54||!here||here[0]<0||here[0]>W||here[1]<0||here[1]>H
  if(!player.hidden){
   player.classList.toggle('surround',!!pose.observer)
   player.style.left=100*here[0]/W+'%';player.style.top=100*here[1]/H+'%'
  }
  for(const item of sites){
   // Leave the working surface clear while inspecting or editing close up.
   if(item.activity&&h<(editing?80:22))continue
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
   const label=items.length===1?a.name+(a.activity?' · '+a.changes:''):(items.every(b=>b.place===a.place)?a.place:'Places')+' · '+items.length
   let pin=pins[i]
   if(!pin){
    pin=pins[i]=document.createElement('button')
    pin.onclick=()=>pin.sites.length===1&&pin.sites[0].activity?inspectArea(pin.sites[0]):showSites(pin.sites)
    layer.append(pin)
   }
   Object.assign(pin,{sites:items,hidden:false,u,v,wide:56+8*label.length})
   if(pin.title!==label||pin.siteId!==a.id){
    pin.siteId=a.id
    pin.title=label
    pin.className=a.activity?'areaPin':a.sign||a.marker?'signPin':race?'racePin':''
    pin.innerHTML=icon(a);pin.append(label)
   }
   pin.style.transform='translate('+Math.round(u)+'px,'+Math.round(v)+'px) translate(-50%,calc(-100% - 10px))'
  }
  return here
 }
 function icon(a){return '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="'+a.icon+'"/></svg>'}
 function closeSites(){
  placesOpen=false;$('godSites').hidden=true
  held.clear()
 }
 // Back to the player, who sets off for the middle of the map.
 function rideHere(){
  if(transition||incoming||editing)return
  const [x,y]=center()
  rebase();finish();tripGuide.go('Your spot on the map',x,y)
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
  const [x,y]=center(),list=$('siteChoices'),items=[],dist=a=>Math.hypot(x-a.x,y-a.y)
  list.replaceChildren()
  for(const a of [...sites].sort((a,b)=>Number(!!b.landmark)-Number(!!a.landmark)||dist(a)-dist(b))){
   const b=document.createElement('button')
   b.dataset.site=a.id
   const permanent=a.activity||a.highway||a.landmark||a.sign||a.marker||a.id==='race'&&alpine.hydro().racewayEnabled(-1)
   b.innerHTML=icon(a)+'<span><small></small></span><small>'+unitLabel(dist(a))+' ›</small>'
   b.querySelector('span').prepend(a.name)
   b.querySelector('small').textContent=a.activity?a.changes+' edits · Zoom here':a.sign?'Trail sign · Travel here':a.marker?'Marker · Travel here':a.place+' · '+(permanent?'In world':'Temporary')
   b.onclick=()=>{
    if(a.activity)return inspectArea(a)
    if(!s.walk||s.riding||s.climb||fieldcraft.placing||fieldcraft.joining||fieldcraft.seated||room&&!permanent){
     closeSites();readout(room?'Temporary experiments are solo only':'Stand on Earth with hands free to visit');return
    }
    if(a.highway||a.marker){
     rebase();finish()
     return earthChart.visit(HOME_LAT+a.y/R,HOME_LON+a.x/(R*Math.cos(HOME_LAT)))
    }
    if(a.landmark){rebase();finish();return civic.visit(a)}
    if(a.sign){
     const post=fieldcraft.signPlaces().find(p=>p.id===a.id)
     if(!post){closeSites();readout('This sign is gone');return}
     rebase();finish()
     return earthChart.visit(HOME_LAT+(post.y-2)/R,HOME_LON+post.x/(R*Math.cos(HOME_LAT)))
    }
    rebase();finish();fieldStation.visit(a.id)
   }
   list.append(b)
   items.push({id:a.id,activity:a.activity,landmark:a.landmark,sign:a.sign,name:a.name,art:b.firstElementChild,
    note:unitLabel(dist(a))+(a.activity?' · Zoom here':permanent?'':' · Temporary'),choose:()=>{closeSites();b.click()}})
  }
  function showList(){$('godSites').hidden=false;list.scrollTop=0;focusSite(0)}
  if(typeof itemDial==='undefined')return showList()
  itemDial.show({title:'Places',items:destinationChoices(items),exit:closeSites,list:showList})
 }
 function localSight(p,ox,oy,axis,half){
  const {x,y,z,yaw,pitch}=p.observer,mesh=alpine.hydro()
  const eye=p.h+alpine.height(p)
  const project=(u,v,w)=>pointInView(p,(u-ox)*axis,v-oy,w-eye)
  const start=project(x,y,z)
  if(!start||start[0]<0||start[0]>W||start[1]<0||start[1]>H)return
  // A horizontal slice of the player's lens. Stop each ray at terrain.
  const length=clamp(3,22,h*.35)
  const rays=[],steps=12
  for(let i=-8;i<=8;i++){
   const offset=Math.tan(half*i/8)
   const dx=Math.sin(yaw)*Math.cos(pitch)+Math.cos(yaw)*offset
   const dy=Math.cos(yaw)*Math.cos(pitch)-Math.sin(yaw)*offset
   const dz=-Math.sin(pitch)
   let at
   for(let n=1;n<=steps;n++){
    const t=n*length/steps,u=x+t*dx,v=y+t*dy,w=z+t*dz
    const floor=mesh.terrainLevel(u,v)
    at=project(u,v,Math.max(floor,w))
    if(w<=floor||!at)break
   }
   if(!at)return
   rays.push(at)
  }
  if(Math.hypot(rays[8][0]-start[0],rays[8][1]-start[1])>=2)return {start,rays}
 }
 function drawSight(p,ox,oy,axis,here,project){
  const half=Math.atan(originView.fov*.5*W/H)
  // Blend the actual sight lines into one legible, screen-sized sector.
  // Outside the close view there's no suit or terrain ray tracing.
  const near=p.observer&&h<135&&localSight(p,ox,oy,axis,half)
  const t=near?smooth(55,135,h):1,px=W/innerWidth
  let {start,rays}=near||{}
  if(t){
   if(!here||here[0]<0||here[0]>W||here[1]<0||here[1]>H)return
   const [x,y]=alpine.local(s),tip=project(x,y,0,sightYaw())
   if(!tip)return
   const bearing=Math.atan2(tip[1]-here[1],tip[0]-here[0])
   const size=px*clamp(54,84,innerHeight*.11)
   const blend=(a,x,y)=>a?[mix(a[0],x,t),mix(a[1],y,t)]:[x,y]
   start=blend(start,here[0],here[1])
   rays=Array.from({length:17},(_,i)=>{
    const a=bearing+(i-8)*half/8
    return blend(near?.rays?.[i],here[0]+size*Math.cos(a),here[1]+size*Math.sin(a))
   })
  }
  const mid=rays[8],radius=Math.hypot(mid[0]-start[0],mid[1]-start[1])
  ctx.save()
  ctx.globalAlpha=1
  const tint=ctx.createRadialGradient(start[0],start[1],0,start[0],start[1],radius*1.5)
  tint.addColorStop(0,'#8bffe33d');tint.addColorStop(.8,'#7ff6ed20');tint.addColorStop(1,'#7ff6ed04')
  ctx.beginPath();ctx.moveTo(...start)
  for(const a of rays)ctx.lineTo(...a)
  ctx.closePath();ctx.fillStyle=tint;ctx.fill()
  if(t){
   ctx.globalAlpha=t;ctx.lineWidth=px*3;ctx.strokeStyle='#03243366';ctx.stroke()
   ctx.fillStyle='#65ffd832';ctx.fill();ctx.globalAlpha=1
  }
  ctx.lineWidth=1.25*px;ctx.strokeStyle='#adffefce';ctx.stroke()
  ctx.setLineDash([4,5]);ctx.strokeStyle='#f8fffee0';ctx.beginPath()
  ctx.moveTo(...start);ctx.lineTo(...mid);ctx.stroke()
  if(t&&editing){
   ctx.globalAlpha=t;ctx.setLineDash([]);ctx.beginPath()
   ctx.arc(start[0],start[1],4.5*px,0,Math.PI*2)
   ctx.fillStyle='#082535';ctx.fill();ctx.strokeStyle='#81ffdf';ctx.lineWidth=2*px;ctx.stroke()
  }
  ctx.restore()
 }
 const moods=['Resting','Exploring','Eating','Heading home','Fleeing','Sheltering','Watching','Stalking','Chasing','Regrouping','Investigating','Recovering','Travelling','Sniffing','Charging','Competing','Feeding','Seeking water','Drinking','Swimming to shore']
 // Refresh who is in view. Neighbours of one kind share a label.
 function survey(m,x,y){
  seen=[]
  // Nobody is drawn above this height, so nobody can be pointed out.
  if(h<700&&typeof trail!=='undefined'&&(s.body||0)===(globalThis.groundId||0)){
   for(const a of trail.nearby())seen.push({x:a.x,y:a.y,z:a.z,id:a.ref?0:a.id,wild:!a.ref||!!a.ref.visitor,name:a.ref?.name||species[a.type]||'Animal',tint:a.ref?'#ffd98a':'#8cf5dc'})
   for(const a of trail.people())seen.push({...a,tint:'#ffb9e2'})
  }
  let near,best=clamp(1.2,6,h*.035)
  for(const a of seen){
   const d=Math.hypot(a.x-x,a.y-y)
   if(d<best){best=d;near=a}
  }
  let text=''
  if(near){
   text=near.name
   const ptr=near.id&&m.wildCondition?.(near.id)
   if(ptr){
    const [hunger,thirst,ill,action]=new Float32Array(m.memory.buffer,ptr,4)
    const goal=globalThis.wildMotives?.of(near.id)?.missions.find(q=>q.now)
    text+=' · '+(goal?goal.text:ill>.25?'Weak':thirst>.4?'Thirsty':hunger>.5?'Hungry':moods[action]||'Watching')
   }
  }
  if(!text){
   const water=m.waterDepth(x,y),z=m.terrainLevel(x,y)
   text=water>.04?'Water · '+(water<10?water.toFixed(1)+' m':unitLabel(water))+' deep':'Ground · '+Math.round(z).toLocaleString('en-US')+' m'
  }
  const box=$('godTarget')
  if(box.textContent!==text)box.textContent=text
 }
 function drawSeen(project){
  const px=W/innerWidth,groups=[]
  for(const a of seen){
   // The map shows wild animals as pictures instead.
   if(a.wild&&!editing&&globalThis.animalMap)continue
   const at=project(a.x,a.y)
   if(!at||at[0]<0||at[0]>W||at[1]<0||at[1]>H)continue
   const g=groups.find(g=>g.name===a.name&&Math.hypot(g.x-at[0],g.y-at[1])<74*px)
   if(g){g.points.push(at);g.top=Math.min(g.top,at[1])}
   else groups.push({name:a.name,tint:a.tint,x:at[0],y:at[1],top:at[1],points:[at]})
  }
  ctx.save()
  ctx.font='600 '+12*px+'px Space, system-ui';ctx.textBaseline='middle';ctx.textAlign='center'
  // Mark everyone, but only label where the text has room.
  const boxes=[]
  for(const g of groups.sort((a,b)=>b.points.length-a.points.length)){
   ctx.fillStyle=g.tint;ctx.strokeStyle='#052435';ctx.lineWidth=1.5*px
   for(const [x,y] of g.points){ctx.beginPath();ctx.arc(x,y,3.2*px,0,Math.PI*2);ctx.fill();ctx.stroke()}
   const label=g.name+(g.points.length>1?' × '+g.points.length:''),w=ctx.measureText(label).width+14*px,t=20*px
   const x=clamp(w/2+4,W-w/2-4,g.x),y=g.top-18*px
   if(boxes.length>=28||boxes.some(b=>Math.abs(b[0]-x)<(b[2]+w)/2+3*px&&Math.abs(b[1]-y)<t+2*px))continue
   boxes.push([x,y,w])
   ctx.fillStyle='#071c2bd9';ctx.beginPath();ctx.roundRect(x-w/2,y-t/2,w,t,9*px);ctx.fill()
   ctx.fillStyle=g.tint;ctx.fillText(label,x,y+.5*px)
  }
  ctx.restore()
 }
 // The player's own hands become a god's on the way in, and turn back on the
 // way out. Where no hands were in view, a god's rise from below instead.
 function showHands(p){
  const hands=globalThis.divine
  if(!hands)return
  const a=transition,t=a?Math.min(1,a.time/a.length):1
  const form=!a?.own||!editing?1:a.exit?1-smooth(.12,.92,t):smooth(.04,.96,t)
  const away=!editing||placesOpen||tool===6&&!!globalThis.worldEvents?.locked||!!a?.exit&&!a.own
  hands.draw(p,tool===6?globalThis.worldEvents?.options()[globalThis.worldEvents.index]:brushes[tool][0],tilt,{form,away,rest:!!dial()&&!a,flying:!!s.wings})
 }
 function overlay(p,alpha){
  if(!pose||!p.basis)return
  showHands(p)
  if(transition)return
  const m=alpine.hydro()
  if(!m)return
  const [ox,oy]=alpine.local(p),axis=chartWidth(),scale=R*Math.cos(HOME_LAT)
  const cos=Math.cos(p.lat),sin=Math.sin(p.lat),base=alpha===1?m.terrainLevel(ox,oy):0
  function project(x,y,z=0,yaw=null){
   // Project a metre of heading at the same altitude as the anchor.
   // The local plane and globe have different east/north bases.
   const east=yaw===null?0:Math.sin(yaw),north=yaw===null?0:Math.cos(yaw)
   if(alpha===1)return pointInView(p,(x-ox+east)*axis,y-oy+north,z+m.terrainLevel(x,y)-base-p.h)
   const lat=HOME_LAT+y/R,d=HOME_LON+x/scale-p.lon,c=Math.cos(lat),s=Math.sin(lat),v=c*Math.cos(d)
   const dot=cos*v+sin*s
   if(dot<R/(R+p.h))return
   const along=(R+z)*c-north*s,up=(R+z)*s+north*c
   const radial=along*Math.cos(d)-east*Math.sin(d)
   return pointInView(p,along*Math.sin(d)+east*Math.cos(d),cos*up-sin*radial,cos*radial+sin*up-R-p.h)
  }
  if(editing&&tool<3&&!dial()&&!placesOpen&&!incoming&&!(tool===2&&forge.mapGrade.picking)){
   globalThis.instruments?.mapPreview?.(m,...center(),sizes[step()],44+tool,tool===2?forge.mapGrade.cm:null,project)
  }
  if(!editing&&!p.body)globalThis.highways?.overlay(ctx,project,ox,oy,p,W,H)
  const looking=reveal&&!placesOpen&&!(editing&&tool===6&&globalThis.worldEvents?.locked)&&$('playHere').hidden&&!trailing
  $('godTarget').hidden=!looking
  if(looking){
   const now=performance.now()
   if(now>=nextLook){nextLook=now+160;survey(m,...center())}
   if(!draft.length)drawSeen(project)
  }
  const here=drawSites(project,ox,oy)
  // While the view goes along with somebody, nothing is drawn over them.
  if(showSight&&!trailing)drawSight(p,ox,oy,axis,here,project)
  showRoute(project)
  if(editing&&(tool===6||globalThis.worldEvents?.planning))globalThis.worldEvents?.marker(project,...center())
  drawLoad(project)
  if(!editing&&h<9000&&!trailing){
   // Leave room for the places' own buttons and the line under the sight.
   const k=W/innerWidth,taken=pins.filter(b=>!b.hidden).map(b=>[(b.u-b.wide/2)*k,(b.v-46)*k,(b.u+b.wide/2)*k,(b.v-6)*k])
   if(looking)taken.push([W/2-70*k,H/2+20*k,W/2+70*k,H/2+50*k])
   globalThis.animalMap?.marks(ctx,project,k,{names:true,avoid:taken,under:'#godHeading,#godBar,#godScale,#mapGuide,#eventAtlas'})
  }
  // In a village the names share one button, so each marker has its own pin too.
  globalThis.waymarks?.pins(ctx,project,26*W/innerWidth,[0,0,W,H])
  globalThis.eventAtlas?.marks(ctx,project,W/innerWidth)
  if(!incoming&&!impacts.size&&!smoke.size)return
  ctx.save()
  if(incoming){
   const {x,y,r,start}=incoming,u=clamp(0,1,(effectTime()-start)/flightTime)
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
   const {x,y,r,tool,start,wet}=fx,age=effectTime()-start,at=project(x,y)
   if(!at)continue
   const [a,b,k]=at,w=Math.min(H*.5,k*r),fire=tool===4
   if(w<1||fire&&(s.rain>.25||globalThis.atmosphere?.rain?.(x,y)>.25||m.waterDepth(x,y)>.04))continue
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
   const age=effectTime()-start
   if(age>=28||age<0||s.rain>.25||globalThis.atmosphere?.rain?.(x,y)>.25||m.regionCover(x,y)!==2||m.waterDepth(x,y)>.04){
    smoke.delete(id);continue
   }
   const at=project(x,y)
   if(!at)continue
   const size=Math.min(.24*H,at[2]*r)
   if(size<1)continue
   const gust=alpine.flow?.(x,y,m.terrainLevel(x,y)+5,{dry:true})?.air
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
 setReveal(reveal)
 return {guide,button,enter,swap,leave(){if(pose)finish()},record,releaseInput,map:()=>enter(null,true),garden(){if(enter()){select(7);goal=24;transition.length=1.3}},frame,surface,overlay,rebase,follow,pad:padInput,get active(){return !!pose},get moving(){return !!transition},get armed(){return !!pose&&editing&&!transition&&!dial()},get disaster(){return tool===6},get camera(){return pose}}
})()
