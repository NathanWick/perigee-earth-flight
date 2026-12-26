// The lens follows an explorer tracking a spill. A passing ship can
// still watch the release site from any altitude.
const waterLab=(()=>{
 const box=$('floodHud'),map=$('floodMap'),pen=map.getContext('2d')
 let mode=false,size=600,origin=null,last=null,row=0,next=0,span=161
 // The map is drawn at a fixed 322 pixels. Two show a metre up close,
 // one when a spill has spread past the 161 m view.
 const sheet=document.createElement('canvas')
 function scale(n){
  if(n===span)return
  span=alpine.hydro()?.floodSpan?.(n)??161
  row=0
 }
 // Open water in the readout has a unique blue channel.
 function extent(pixels){
  const mid=span>>1
  let far=0
  for(let j=0;j<span;j++)for(let i=0;i<span;i++)
   if(pixels[4*(j*span+i)+2]===252)far=Math.max(far,Math.abs(i-mid),Math.abs(j-mid))
  return far
 }
 const card=$('controlCard'),guide=$('controlGuide')
 let show=true,guideText='',hotkeys=''
 try{show=localStorage.getItem('nmc.controlGuide')!=='0'}catch{}
 function preference(){
  guide.textContent='Control guide · '+(show?'On':'Off')
  guide.setAttribute('aria-pressed',String(show))
  box.classList.toggle('simple',!show)
  if(!show)card.hidden=true
 }
 guide.onclick=()=>{
  show=!show
  try{localStorage.setItem('nmc.controlGuide',show?'1':'0')}catch{}
  preference()
 }
 preference()
 function controls(){
  const placing=typeof fieldcraft!=='undefined'&&fieldcraft.placing
  const padKeys=pad.using
  const suspended=placing||s.riding
  const key=padKeys?(suspended?'':pad.legend('X')):'.'
  if(key!==hotkeys){
   hotkeys=key
   $('rainHotkey').textContent=padKeys?key&&key+' + ↑':'.'
   $('rainExitKey').textContent=padKeys?key&&key+' + ↓':'Shift + .'
  }
  card.hidden=!show||paused||!!panel||!!s.trip||s.exitHop||!$('padWheel').hidden||
   !box.hidden||!padKeys&&typeof mobileDisplay!=='undefined'&&mobileDisplay
  if(card.hidden)return
  const hauling=placing&&fieldcraft.hauling
  const flight=up=>globalThis.games?.mayFly===false?[]:[up?'Land':'Fly','A ×2','Space ×2']
  const hints=hauling?['Set down','RT','Click / F','Turn','X','X','Fine turn','← →','[ / ]','Let go','B','Esc',
   ...flight(false)]:s.skydive?['Steer','L','WASD','Look','R','Mouse',...(s.skydive.opened?[]:['Parachute','A','Space'])]:s.rover?.sub?['Drive / back','RT / LT','W / S','Rise / dive','A / B','Space / C','Full light','↑','R','Headlamps','↓','L','Exit','Y','Y']:s.rover?.leveler?['Drive','RT','W','Brake / reverse','LT','S',s.rover.plow?'Blade down · Raise':'Blade up · Lower','X','F','Height up / down','↑ ↓','] / [','Use ground here','B','G','Exit','Y','Y']:s.rover?.tractor?['Drive','RT','W','Brake / reverse','LT','S',s.rover.plow?'Plow down · Raise':'Plow up · Lower','↓','F','Exit','Y','Y']:s.rover?.roadster?['Drive','L','WASD','Jets','R','← ↑ ↓ →','Drift','A','Space','Boost','L3','Shift','Exit','Y','Y']:s.rover?['Drive','RT','W','Brake / reverse','LT','S','Drift','A','Space','Boost','L3','Shift','Exit','Y','Y']:placing?
   fieldcraft.holdsBuild?['Place','RT','Click','Turn','← →','← →','Raise / lower','↑ ↓','↑ ↓','Let go','B','Backspace',...flight(s.wings&&!s.gliding)]:
   ['Place','RT','Click','Let go','B','Backspace','Tilt','LT + R',', / .',...(padKeys?['Snap','LT + ← →','']:[]),'Adjust','R3','R','Turn','X','[ / ]','Join','A','Enter',
    ...flight(s.wings&&!s.gliding),...(s.wings||s.swim?['Up / down','Hold A / B','Space / C']:[])]:
   s.riding?['Dismount','Y','Y','Camera','←','V',...(s.v>.35?[]:[s.riding.front?'Back view':'Front view','RT','`'])]:
   globalThis.mounts?.driving?[...['move','hammer','sweep','both','stomp'].flatMap((kind,i)=>{const w=mounts.words()[kind];return !w?[]:[w[0].toUpperCase()+w.slice(1),...[['L','WASD',...(mounts.words().hammer?['Faster','L3','Shift']:[])],['RT','Click'],['LT','F'],['RB','`'],['A','Space']][i]]}),...(mounts.words().hammer?[mounts.flies?'Sink':'Call','B',mounts.flies?'C':'R']:[]),'Camera','←','V','Get off','Y','Y']:
   globalThis.mounts?.active?['Get off','Y','Y','Jump off','A','Space',...(mounts.more?['Next spot','RT','`']:[]),'Camera','←','V']:
   globalThis.shipCabin?.active?['Walk','L','WASD','Look','R','Drag','Pilot','Y','Y','Camera','←','V','Scan','X','Shift + P',...(s.landed?[]:['Hover','A','0','Coast','B','K'])]:
   !s.walk?['Thrust','RT','W','Boost','RB','Shift',
    ...(globalThis.dropPod?.label(s)?[dropPod.label(s),'LB + Y','Y']:s.pod&&s.landed?['Return to ship','↑','R']:[]),'Wheel','LB + RB','Tab']:
   ['Wheel','LB + RB','Tab',...(globalThis.toolWheel&&$('belt')?.hidden===false?['Tools','Hold LB','Hold U']:[]),...flight(s.wings),
    s.swim?'Rise / dive':s.wings?'Up / down':'Sprint',s.swim||s.wings?'A / B':'L3',s.swim||s.wings?'Space / C':'Hold Shift',
    ...(padKeys||s.swim||s.wings||!globalThis.footPace?[]:[footPace.running?'Walk':'Run','','Tap Shift']),
    ...(globalThis.fieldItems?.holding?['Let go','B','Backspace']:[]),
    ...(s.wings||s.swim?[]:[...(globalThis.fieldItems?.holding?[]:[s.ducking?'Stand':'Crouch','B','C']),'Torch','X + B','T'])]
  const tool=s.walk&&!s.skydive&&!placing&&!s.rover&&!s.riding&&!globalThis.mounts?.active&&typeof trail!=='undefined'&&trail.guide?.()
  if((s.wings||s.falling)&&!placing&&!s.riding&&!s.swim&&s.walk)hints.push('Fast dive','Hold L3','Shift + C')
  const title=tool?tool[0]:hauling?'Carrying a tree':placing?'Building':''
  if(tool){
   hints.unshift(...tool.slice(1))
   if(padKeys)hints.splice(tool.length-1,0,'Switch tool','LB / RB','')
   // B and X + B belong to a tool that names B itself.
   if(padKeys&&tool.includes('B'))for(const key of ['B','X + B']){
    const at=hints.lastIndexOf(key)
    if(at>=tool.length+1)hints.splice(at-1,3)
   }
  }
  const id=title+hints.join()+(padKeys?pad.legend('LB'):'keys')
  if(id===guideText)return
  guideText=id;card.replaceChildren()
  card.dataset.tool=title
  if(title){
   const name=document.createElement('strong')
   name.textContent=title
   card.append(name)
  }
  for(let i=0;i<hints.length;i+=3){
   const k=document.createElement('kbd'),text=document.createElement('span')
   if(tool&&i>=tool.length-1){k.className='travelKey';text.className='travelKey'}
   k.textContent=padKeys?pad.legend(hints[i+1]):hints[i+2];text.textContent=hints[i]
   card.append(k,text)
  }
 }
 const amount=()=>size.toLocaleString('en-US')+' m³'
 function display(){
  $('rainSwitch').textContent=mode?'Disable water mode':'Enable water mode'
  $('rainChoice').textContent='Drop '+amount()
  $('rainStart').textContent=mode?'Water mode · On':'Earthworks'
  for(const b of document.querySelectorAll('[data-rain]'))b.setAttribute('aria-pressed',String(+b.dataset.rain===size))
  box.hidden=!mode||(s.body||0)!==(globalThis.groundId||0)||!!s.trip||paused||!!panel
 }
 function clear(){
  alpine.hydro()?.clearFlood()
  if(typeof crewWater!=='undefined')crewWater.record(0)
  last=origin=null;row=next=0;map.hidden=true;scale(161)
  $('rainRead').textContent='Ready · Earth'
 }
 function toggle(v){
  mode=v
  // Turning off the overlay does not drain water in the world.
  display()
  notify(mode?'Water mode on · '+amount()+' per drop':'Water mode off · Water keeps flowing')
 }
 function exit(){if(mode)toggle(false)}
 function drop(){
  if(!mode||!started||s.body!==(globalThis.groundId||0)||s.trip||paused||panel)return
  const m=alpine.hydro()
  if(!m?.pourWater)return notify('Earth is still loading')
  const [u,v]=alpine.local(s)
  let distance=s.walk?Math.min(14,Math.max(3,2/Math.tan(Math.max(.14,s.tilt||0)))):0
  let x=Math.round(u+Math.sin(s.yaw)*distance),y=Math.round(v+Math.cos(s.yaw)*distance)
  const below=s.walk&&Number.isFinite(s.feet)&&m.ceiling?.(u,v,s.feet)<9999
  if(below){
   let placed=false
   // Trace out from the eye. Stop at the first solid span, even when
   // a second open gallery lies immediately beyond the wall.
   const targets=[]
   for(let d=0;d<distance+.5;d+=.5){
    const range=Math.min(distance,d)
    const a=Math.floor(u+Math.sin(s.yaw)*range),b=Math.floor(v+Math.cos(s.yaw)*range)
    const eye=s.feet+1.72-(s.crouch||0)-Math.tan(Math.max(0,s.tilt||0))*range
    const bed=m.footing(a+.5,b+.5,eye+.35)
    if(bed>eye+.35||m.ceiling(a+.5,b+.5,bed)<Math.max(eye,bed+.45))break
    targets.push([a,b,bed,range])
    if(eye<=bed)break
   }
   for(const [a,b,bed,range] of targets.reverse()){
    if(m.pourBelow(a,b,bed+.08,size)){if(typeof crewWater!=='undefined')crewWater.record(2,a,b,bed+.08,size);x=a;y=b;distance=range;placed=true;break}
   }
   if(!placed)return notify('Aim at an open cave floor')
  }else if(!m.pourWater(x,y,size))return notify(m.floodLimited()?'Water area full · Clear water to restart':'Wait a moment for the current release')
  if(!below&&typeof crewWater!=='undefined')crewWater.record(1,x,y,0,size)
  if(!origin||Math.max(Math.abs(x-origin[0]),Math.abs(y-origin[1]))>(span>>1)-18){
   origin=[x,y];row=0;map.hidden=true
  }
  last=[x,y];next=0
  notify(amount()+(s.walk?' · '+distance.toFixed(0)+' m ahead':' · Released below ship'))
 }
 function monitor(t){
  box.hidden=!mode||!!((s.body||0)!==(globalThis.groundId||0)||s.trip||panel||paused)||!$('padWheel').hidden
  controls()
  if(!mode)return
  if(box.hidden||!origin||t<next)return
  const m=alpine.hydro(),[u,v]=alpine.local(s)
  if(!row&&s.walk&&Math.max(Math.abs(u-origin[0]),Math.abs(v-origin[1]))>(span>>1)-28&&m.floodNear(u,v)){
   origin=[Math.round(u),Math.round(v)]
   m.floodFocus(...origin)
  }
  const rows=span>161?4:8,ptr=m.floodMap(row,rows)
  if(!ptr){clear();return}
  row+=rows
  if(row<span)return
  row=0;next=t+65
  map.hidden=false
  const pixels=new Uint8ClampedArray(m.memory.buffer,ptr,span*span*4),mid=span>>1,k=322/span
  sheet.width=sheet.height=span
  sheet.getContext('2d').putImageData(new ImageData(pixels,span,span),0,0)
  pen.imageSmoothingEnabled=false
  pen.drawImage(sheet,0,0,322,322)
  const at=(x,y)=>[k*(mid+.5+x-origin[0]),k*(mid+.5-y+origin[1])]
  pen.beginPath();pen.arc(...at(...last),8,0,Math.PI*2)
  pen.lineWidth=3;pen.strokeStyle='#fff';pen.stroke()
  pen.save();pen.translate(...at(u,v));pen.rotate(s.yaw)
  pen.beginPath();pen.moveTo(0,-12);pen.lineTo(-8,8);pen.lineTo(0,4);pen.lineTo(8,8);pen.closePath()
  pen.fillStyle='#ffdb8f';pen.strokeStyle='#182838';pen.stroke();pen.fill();pen.restore()
  const far=extent(pixels),shown=span
  if(far>74)scale(321);else if(far<58)scale(161)
  const absorbed=m.floodAbsorbed?.()||0
  const volume=v=>v.toLocaleString('en-US',{maximumFractionDigits:1})+' m³'
  $('rainRead').textContent=m.floodLimited()?'Area full · Clear water':
   'N ↑  ·  '+(shown>161?shown+' m · ':'')+volume(m.floodVolume())+(absorbed>=.05?' · '+volume(absorbed)+' soaked in':' total')
 }
 function settings(){
  if(!paused)menu(true)
  playMenu.page('waterPage')
 }
 handlers.Period=()=>{if(!paused&&!panel&&!s.trip&&!s.body)mode?drop():settings()}
 $('rainSwitch').onclick=()=>{toggle(!mode);menu(false)}
 $('rainGo').onclick=()=>{toggle(true);menu(false);drop()}
 $('rainFire').onclick=drop
 $('rainExit').onclick=exit
 $('rainRead').onclick=settings
 $('rainReset').onclick=()=>{clear();menu(false);notify('Released water cleared')}
 for(const b of document.querySelectorAll('[data-rain]'))b.onclick=()=>{size=+b.dataset.rain;display()}
 for(const b of document.querySelectorAll('[data-shovel]'))b.onclick=()=>{
  menu(false)
  trail.select(6,b.dataset.shovel)
 }
 let pour=null
 function pourTarget(){
  const m=alpine.hydro(),[u,v]=alpine.local(s),floor=s.feet??m.elevation(u,v)
  if(s.wings||s.swim||s.jump>.12)return {error:'Stand on solid ground to pour'}
  const below=m.ceiling(u,v,floor)<9999,reach=Math.min(2.8,Math.max(.85,1.6/Math.tan(Math.max(.1,s.tilt))))
  let hit
  for(let r=.25;r<=reach+.125;r+=.125){
   const a=u+Math.sin(s.yaw)*r,b=v+Math.cos(s.yaw)*r
   const x=below?Math.floor(a):Math.round(a),y=below?Math.floor(b):Math.round(b)
   const h=floor+1.62-r*Math.tan(Math.max(.05,s.tilt)),z=m.footing(a,b,floor+1.45)
   if(m.modified(x,y)||z>h+.12||m.ceiling(a,b,z)<h)break
   if(r>=.5&&Math.abs(z-floor)<2.4)hit={x,y,z}
  }
  return hit?{hit,below,m}:{error:'Aim at open soil within reach'}
 }
 function spill(){
  const {hit,below,m,error}=pourTarget()
  if(error){notify(error);return false}
  const {x,y,z}=hit
  if(!(below?m.spillTinBelow(x,y,z+.08):m.spillTin(x,y))){notify('Cannot pour here · Tin still full');return false}
  if(typeof crewWater!=='undefined')crewWater.record(below?4:3,x,y,below?z+.08:0)
  pour={x:x+(below?.5:0),y:y+(below?.5:0),z:below?z:m.terrainLevel(x,y),start:s.time}
  globalThis.instruments?.hit([pour.x,pour.y,pour.z],0)
  if(mode){origin=last=[x,y];row=next=0;map.hidden=true;m.floodFocus(x,y)}
  notify('Poured 12 L · Tin empty')
  return true
 }
 function drawTin(p){
  if(globalThis.instruments&&trail.tin&&trail.tinFull&&p.walk&&!s.trip){
   const {hit,below,error}=pourTarget()
   if(error)instruments.reject(error)
   else{
    const show=instruments.project(p),d=below?.5:0
    ctx.save()
    instruments.path(Array.from({length:25},(_,i)=>show([hit.x+d+.4*Math.cos(i*Math.PI/12),hit.y+d+.4*Math.sin(i*Math.PI/12),hit.z+.035])),'#74ddff',1.6,'#54bdff43')
    ctx.restore()
   }
  }
  if(!pour||s.time<pour.start||s.time-pour.start>1.18)return
  const [x,y]=alpine.local(p),age=s.time-pour.start
  const a=pointInView(p,pour.x-x,pour.y-y,pour.z-alpine.height(p)-p.h)
  if(!a)return
  ctx.save();ctx.fillStyle='#a5eaff';ctx.strokeStyle='#8ee1ff'
  for(let j=0;j<38;j++){
   const t=(age-j*.014)/.42
   if(t<0||t>1.5)continue
   const f=Math.min(1,t),k=Math.max(0,t-1)
   const u=W*.69+(a[0]-W*.69)*f+dpr*Math.sin(j*91)*(1+30*k)
   const v=H*.74+(a[1]-H*.74)*f*f+dpr*(45*k*k-29*k)
   ctx.globalAlpha=.8*(1-2*k);ctx.beginPath();ctx.arc(u,v,dpr*(j%2?2:1.5),0,Math.PI*2);ctx.fill()
  }
  if(age>.37){ctx.globalAlpha=Math.max(0,1.15-age);ctx.lineWidth=1.3*dpr;ctx.beginPath();ctx.ellipse(a[0],a[1],32*dpr*age,9*dpr*age,0,0,Math.PI*2);ctx.stroke()}
  ctx.restore()
 }
 return {spill,drawTin,snapshot:()=>({mode,size,origin,last}),restore(v){
  mode=!!v?.mode;size=Number.isFinite(v?.size)&&v.size>0&&v.size<=1000000?v.size:600
  origin=Array.isArray(v?.origin)&&v.origin.length===2&&v.origin.every(Number.isFinite)?v.origin:null
  last=v?.last?.length===2&&v.last.every(Number.isFinite)?v.last:origin;row=next=0;map.hidden=true;display()
 },monitor,drop,exit,display,get active(){return mode&&!s.trip&&!s.body}}
})()
