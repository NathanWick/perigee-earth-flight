// The orbital camera is independent of the player and of the pilot packet.
// Positions below use Earth-fixed metres. In the inertial frame the mirror
// circles Earth once per sidereal day, with GM/r² = omega² r.
const helios=(()=>{
 const {position,orbit,station,aim}=solarMirror
 const U=unit(position),east=unit(cross([0,0,1],U)),north=[0,0,1]
 const distance=length3(add(station,position,-1)),transit=distance/299792458
 const panelEl=document.createElement('section')
 panelEl.id='relay';panelEl.hidden=true
 panelEl.innerHTML='<header><div><small>HELIOS &nbsp; / &nbsp; ORBITAL MIRROR</small><h2 id="relayTitle"></h2></div><button id="endLink">Exit &nbsp; F6</button></header><div id="rayData"></div><footer><p id="pathData"></p><div><button id="deckCam">Earth view</button><button id="pathCam">Mirror &amp; rays</button><button id="rideCam">Follow light ↓</button></div></footer>'
 document.body.append(panelEl)
 let active=false,mode=0,start=0,elapsed=0,stage=0
 const loc=()=>solarMirror.locate(view({...s,body:0,lat:0,lon:HOME_LON,h:1,walk:false}))
 function close(){
  active=false;panelEl.hidden=true;document.body.classList.remove('relayMode');keys={};drag=null
 }
 function select(n){
  if(n===2&&loc().shadow)return
  mode=n;start=performance.now();elapsed=0
  for(const [i,id] of ['deckCam','pathCam','rideCam'].entries())$(id).setAttribute('aria-pressed',String(i===n))
 }
 function open(){
  if(active){close();return}
  if(waitForMaps(open))return
  if(document.pointerLockElement)document.exitPointerLock()
  openPanel('');keys={};drag=null;joyX=joyY=0
  active=true;panelEl.hidden=false;document.body.classList.add('relayMode');select(0)
 }
 handlers.F6=open;$('endLink').onclick=close
 $('deckCam').onclick=()=>select(0);$('pathCam').onclick=()=>select(1);$('rideCam').onclick=()=>select(2)
 window.addEventListener('keydown',e=>{
  if(!active||e.metaKey||e.ctrlKey||e.altKey)return
  if(e.code==='Tab'||e.code==='Enter')return
  e.preventDefault();e.stopImmediatePropagation()
  if(e.repeat)return
  if(e.code==='Escape'||e.code==='F6')close()
  if(e.code==='Space')select(2)
  if(e.code==='KeyV')select(mode===1?0:1)
 },true)
 function camera(){
  const opt=loc(),now=performance.now()
  if(opt.shadow&&mode===2)select(1)
  elapsed=(now-start)*.001
  // Start with the full Earth seen from the collector itself. For the
  // chase, stand off the optical axis so both segments are visible.
  const chase=mode===2?Math.max(0,elapsed-2.25):0
  const t=sat(chase/15),fraction=smooth(0,1,t)
  const left=distance*Math.pow(40/distance,fraction)
  stage=left
  const onRay=add(position,opt.reflected,distance-left)
  const track=smooth(0,.2,t),basis=U
  const offset=add(mul(basis,4100000*left/distance),north,645000*left/distance)
  const standoff=mix(1880000/distance,.23,track)
  let eye=mode===0?position:add(add(onRay,offset,1-track),east,standoff*left)
  const plus=add(station,eye,-1)
  const toward=mode===0?unit(add(mul(U,-1),north,.028)):unit(add(plus,north,-3100000*left/distance*(1-track)))
  const u=unit(eye),axes=enu(u),dir=toBasis(axes,toward)
  const right=unit(cross(toward,north)),up=cross(right,toward)
  const rig={...s,walk:false,ship:null,body:0,trip:null,h:Math.max(.1,length3(eye)-R),lat:Math.asin(u[2]),lon:Math.atan2(u[1],u[0]),bank:0,vel:[0,0,0],pos:eye,v:0,yaw:Math.atan2(dir[0],dir[1]),cameraPitch:-Math.asin(Math.max(-1,Math.min(1,dir[2])))}
  const p=view(rig);p.h=rig.h;p.anchor=0;p.mirror=true;p.eye=eye
  p.fov=mix(mode?.79:.56,1.15,track)/Math.min(1,W/H)
  p.basis=[right,up,toward].map(d=>toBasis(axes,d))
  p.sky=[right,up,toward].map(d=>toBasis(originFrame,p.solar.toSky(d)))
  return p
 }
 function draw(p){
  const optics=solarMirror.locate(p),sun=p.solar.sun
  const {shadow,n,reflected}=optics
  const angle=v=>Math.acos(Math.max(-1,Math.min(1,dot(n,v))))/RAD
  const axes=enu(unit(p.eye))
  const project=pt=>{
   const rel=toBasis(axes,add(pt,p.eye,-1))
   return pointInView(p,...rel)
  }
  const fmt=v=>Math.round(v).toLocaleString('en-US')
  const date=new Date(skyTime.utc).toISOString().slice(11,16)
  $('relayTitle').textContent=!mode?'Earth from Helios':mode===1?'Reflection path':elapsed>=17.25?'Pinecrest Green':'Following the beam'
  $('rayData').textContent=date+' UTC   ·   '+(shadow?'EARTH SHADOW': 'SUNLIT')+'\n'+(p.h<1000?fmt(p.h)+' m':fmt(p.h/1000)+' km')+' altitude'+(mode===0?'   ·   '+(Math.sqrt(MU/orbit)/1000).toFixed(2)+' km/s':'')
  $('rideCam').disabled=shadow
  $('pathData').textContent=shadow?'Earth blocks the Sun. Change the time with F7 after exiting.':
   'Incidence '+angle(sun).toFixed(1)+'°   /   Reflection '+angle(reflected).toFixed(1)+'°   ·   '+fmt(distance/1000)+' km to Pinecrest   ·   '+(transit*1000).toFixed(1)+' ms'+(mode===2?(elapsed<17.25?'   ·   Slow motion':'   ·   At target'):'')
  ctx.save()
  function line(a,b,col){
   if(!a||!b)return
   ctx.strokeStyle=col;ctx.shadowColor=col;ctx.shadowBlur=8*dpr;ctx.lineWidth=1.7*dpr
   ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke()
   ctx.shadowBlur=0
  }
  function spot(a,r,color){
   if(!a||!Number.isFinite(a[0]+a[1]))return
   const g=ctx.createRadialGradient(a[0],a[1],0,a[0],a[1],r)
   g.addColorStop(0,'white');g.addColorStop(.19,color);g.addColorStop(1,'transparent')
   ctx.fillStyle=g;ctx.fillRect(a[0]-r,a[1]-r,r*2,r*2)
  }
  const at=project(station),mirror=project(position)
  if(!shadow&&mode){
   if(mode===1||elapsed<3.4){
    // Clip the incoming ray in world space so its direction stays true
    // even when the Sun lies behind the camera or outside the viewport.
    let source=null
    for(let len=2800000;len>110000;len*=.83){
     const b=project(add(position,sun,len))
     if(!b||b[0]<49*dpr||b[0]>W-49*dpr||b[1]<48*dpr||b[1]>H-72*dpr)continue
     source=b;break
    }
    line(source,mirror,'#ffbf50')
    line(mirror,project(add(position,n,1200000)),'#aac0ff')
    if(source)tag(source[0],source[1]-16*dpr,'Sunlight','#ffe3a0')
    spot(source,13*dpr,'#ffe697')
    solarMirror.draw(p)
   }
   const path=f=>project(add(station,reflected,-f))
   let begin=mode===2&&elapsed>2.25?Math.min(distance,stage*1.6):distance
   // The camera passes the mirror during the chase. Start the line
   // just in front of the near plane when the true origin is behind us.
   if(!path(begin)){
    let lo=0,hi=begin
    for(let k=0;k<10;k++){
     const mid=(lo+hi)*.5
     if(path(mid))lo=mid
     else hi=mid
    }
    begin=lo*.96
   }
   line(path(begin),at,'#7ff8ff')
   const f=(performance.now()*.00078)%1
   for(let j=0;j<4;j++)spot(path(begin*(1-(j+f)/4)),6*dpr,'#afffff')
  }
  if(at){
   const size=mode===2?mix(12,31,smooth(250,40,stage)):13
   if(!shadow)spot(at,size*dpr,'#f7d17d')
   ctx.strokeStyle=shadow?'#92adc2':'#ffebad';ctx.lineWidth=dpr;ctx.beginPath();ctx.arc(at[0],at[1],(size+2)*dpr,0,TAU);ctx.stroke()
   tag(at[0],at[1]+(size+22)*dpr,shadow?'Pinecrest · Dark':'Pinecrest','#ffe9b8')
  }
  ctx.restore()
 }
 return {get active(){return active},open,close,select,camera,draw}
})()
