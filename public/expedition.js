let selectedBody=1,panel='',markers=[],journalMask=0,joyX=0,joyY=0,focusPoint=null
let skyImage=new Image(),skyPatch=document.createElement('canvas')
skyPatch.width=skyPatch.height=25
const shipImage=new Image()
const skyRead=skyPatch.getContext('2d',{willReadFrequently:true})
function surfaceMode(){
 if(s.skydive)return
 if(startSkydive(s)){
  keys={};drag=null;joyX=joyY=0;pendingFlight=null;firstPerson=true
  notify(pad.using?pad.legend('Skydive · L to steer · A parachute'):'Skydive · Steer to the target · Space parachute')
  displays();return
 }
 if(!s.walk&&!s.landed&&!s.trip&&!s.body)return notify('Skydive on Earth · 30 to 4,750 m')
 if(s.rover)return buggy.toggle()
 if(s.riding)return companions.dismount()
 if(!s.landed||s.trip||s.exitHop)return
 if(!s.walk&&s.body!==(globalThis.groundId||0)&&!room)return globalThis.worlds?.changeBody?.('exit')
 pendingFlight=null
 // Recall only relocates the parked ship. Preserve held keys, touch
 // movement and pointer lock until the player actually changes seats.
 const recall=s.walk&&((s.ship.body??s.body)!==s.body||s.ship.altitude>0||surfaceDelta(s,s.ship.lat,s.ship.lon)[2]>17)
 if(!recall){
  if(document.pointerLockElement)document.exitPointerLock()
  keys={};drag=null;joyX=joyY=0
 }
 const animate=!(typeof motionFx!=='undefined'&&motionFx.steady)&&!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
 if(!s.walk){
  exitShip(s,animate);firstPerson=true
  notify(pad.using?pad.legend('Click L3 to toggle running'):'WASD move  ·  Shift run  ·  Double-tap and hold Shift to sprint')
 }else{
  if(recall){
   const temp={...s};displace(temp,11*Math.sin(s.yaw),11*Math.cos(s.yaw))
   s.ship={lat:temp.lat,lon:temp.lon,yaw:s.yaw}
   notify(pad.using?pad.legend('Ship recalled · Hold LB + RB and choose Board ship'):'Ship recalled · E to board')
  }else if(animate&&wingTransfer(s,true))notify('Boarding · '+titleOf(s.body))
  else{board(s);boarded()}

 }
 displays()
}
function boarded(){
 if(typeof prepareFlight==='function')prepareFlight()
 firstPerson=false
 notify(pad.using?pad.legend('Click L3 to boost · RT to climb'):(mobileDisplay?'Hold Boost + Up to reach space':'Shift + Space to climb  ·  Double-tap and hold Shift for extra boost'))
}
function walkInput(){
 const k=keys
 return {handbrake:!!(s.rover&&(k.Space||k.upWing)),forward:(k.KeyW?1:0)-(k.KeyS?1:0)-joyY,side:(k.KeyD?1:0)-(k.KeyA?1:0)+joyX,
 look:(k.ArrowRight?1:0)-(k.ArrowLeft?1:0),vertical:(k.ArrowDown?1:0)-(k.ArrowUp?1:0),
 lift:s.wings||s.swim||s.rover?.sub?Number(!!(k.Space||k.upWing))-Number(!!(k.KeyX||k.ControlLeft||k.ControlRight||k.downWing)):0,
 boost:k.ShiftLeft||k.ShiftRight||k.dash,quick:!!(k.quick&&(k.ShiftLeft||k.ShiftRight))}
}
function wings(){
 if(s.skydive)return leap()
 if(s.rover)return notify("Exit the truck first")
 if(s.riding&&!s.riding.air)return notify('Dismount first or ride a flying animal')
 if(!s.walk||s.trip||!solid(s.body)||s.climb||s.exitHop){notify('Start personal flight on foot');return}
 if(panel)openPanel('')
 if(s.plunge)s.wings=s.plunge=false
 if(s.swim){
  s.wings=!s.wings;s.gliding=s.landLatch=false;s.jv=0
  notify(s.wings?'Flight on · Rising to open air':'Flight off · Swimming')
  displays();return
 }
 if(s.wings&&!s.gliding){
  s.gliding=true;s.landLatch=true
  notify(pad.using?pad.legend('Landing · A to climb again'):mobileDisplay?'Landing · Tap Up to climb again':'Landing · Space to climb again')
 }else{
  s.wings=true;s.gliding=s.landLatch=false;s.falling=false;s.skid=s.dashTime=0
  s.jv=s.jump<.5?13:Math.max(0,s.jv)
  s.east=Math.max(-12,Math.min(12,s.east));s.north=Math.max(-12,Math.min(12,s.north))
  notify(pad.using?pad.legend('Personal flight · A up · B down · L3 boost'):mobileDisplay?'Hold Up or Down · Double tap Up to land':'Personal flight · Space up · X down · Shift boost · 0 land')
 }
 displays()
}
function crouch(){
 if(panel||paused||!canCrouch(s))return false
 s.ducking=!s.ducking
 if(s.ducking)keys.runToggle=false
 const low=!s.ducking&&(s.body||0)===(globalThis.groundId||0)&&forge.headroom?.(s,0)===false
 notify(low?'Too low to stand here · You stand up once there is room':!s.ducking?'Standing':
  pad.using?pad.legend('Crouching · B Stand · X + B Torch'):mobileDisplay?'Crouching · Tap Stand to get up':'Crouching · C to stand')
 displays()
 return true
}
let jumpActor,lastJump=-Infinity
function leap(t=performance.now()){
 if(s.skydive){
  if(deployChute(s))notify('Parachute opening')
  return
 }
 if(s.rover)return
 if(s.exitHop)return
 if(globalThis.mounts?.active&&!panel&&!paused){mounts.off(true);return}
 if(s.climb&&!panel&&!paused){giants.interact("Space");return}
 if(!s.walk||s.climb||panel||paused)return
 if(globalThis.games&&!games.allows('jump'))return
 s.ducking=false
 if(solid(s.body)&&jumpActor===s&&t-lastJump<350){lastJump=-Infinity;wings();return}
 jumpActor=s;lastJump=t
 if(s.riding?.animal?.type===139&&!s.wings&&!s.swim)return wings()
 if(!s.swim&&!s.wings)askJump(s,s.riding?.jump??jumpSpeed)
}
const shipHover=handlers.Digit0
handlers.Digit0=()=>s.walk?wings():shipHover()
function pointInView(p,e,n,z){
 const d=p.shoulder
 const v=toBasis(p.basis,d?[e-d[0],n-d[1],z-d[2]]:[e,n,z])
 if(v[2]<.1)return null
 const k=H/p.fov/v[2]
 return [W*.5+k*v[0],H*.5-k*v[1],k]
}
function dropHUD(p){
 const d=s.skydive
 if(!d||hidden||p.mirror||p.pinFlight)return
 const [e,n,range]=surfaceDelta(p,d.lat,d.lon)
 const pt=pointInView(p,e,n,d.floor+.16-alpine.height(p)-p.h)
 const size=Math.max(.65,Math.min(dpr, W/430))
 const inset=48*size
 const inFrame=pt&&pt[0]>inset&&pt[0]<W-inset&&pt[1]>inset&&pt[1]<H-inset
 const bearing=Math.atan2(e,n)-p.yaw
 const dx=Math.sin(bearing),dy=-Math.cos(bearing)
 const reach=Math.min((.5*W-inset)/(Math.abs(dx)||.00001),(.5*H-inset)/(Math.abs(dy)||.00001))
 const x=inFrame?pt[0]:W/2+dx*reach,y=inFrame?pt[1]:H/2+dy*reach
 ctx.save()
 ctx.translate(x,y);ctx.scale(size,size)
 const good=range<=12
 ctx.lineWidth=2;ctx.strokeStyle=good?'#8cffe3':'#ffdf84'
 ctx.fillStyle=ctx.strokeStyle;ctx.shadowColor='#071b2f';ctx.shadowBlur=4
 if(inFrame){
  const r=Math.max(14,Math.min(40,12*pt[2]/size))
  ctx.globalAlpha=1-smooth(5,13,pt[2]/size)
  for(let i=0;i<4;i++){
   ctx.beginPath();ctx.arc(0,0,r,i*Math.PI/2-.48,i*Math.PI/2+.48);ctx.stroke()
  }
  ctx.translate(0,-r-16)
 }else{
  ctx.save();ctx.rotate(bearing);ctx.beginPath()
  ctx.moveTo(0,-24);ctx.lineTo(10,-7);ctx.lineTo(0,-12);ctx.lineTo(-10,-7);ctx.closePath();ctx.fill()
  ctx.restore()
 }
 ctx.shadowBlur=0
 ctx.fillStyle='#071725dd';ctx.beginPath();ctx.roundRect(-31,-10,62,20,10);ctx.fill()
 ctx.fillStyle=ctx.strokeStyle;ctx.font='bold 12px Mono';ctx.textAlign='center';ctx.fillText(Math.round(range)+' m',0,4)
 ctx.restore()
 const prompt=d.opened?d.inflation<1?(d.automatic?'Auto opening':'Opening'):'Steer to center':
  pad.using?pad.legend('A  Open chute'):mobileDisplay?'Tap Open chute':'Space  Open chute'
 ctx.save();ctx.translate(W/2,H-64*size);ctx.scale(size,size)
 ctx.textAlign='center';ctx.fillStyle='#041827ed';ctx.strokeStyle='#9cebf654'
 ctx.beginPath();ctx.roundRect(-163,-24,326,48,15);ctx.fill();ctx.stroke()
 ctx.font='bold 14px Mono';ctx.fillStyle='#eefcff'
 ctx.fillText(Math.ceil(s.jump)+' m',-116,1)
 ctx.fillText((s.jv>0?'↑ ':'↓ ')+Math.abs(s.jv).toFixed(1),115,1)
 ctx.font='10px Mono';ctx.fillStyle='#a8c8d7'
 ctx.fillText('HEIGHT',-116,14);ctx.fillText('m/s',115,14)
 ctx.fillStyle=d.opened?'#86f5dc':'#ffdd86';ctx.font='bold 14px Space';ctx.fillText(prompt,0,5)
 ctx.restore()
}
function craftOnFoot(p){
 if(!p.ship)return
 if(p.body===(globalThis.groundId||0)){
  const [x,y]=alpine.local(p.ship),[a,b]=alpine.local(p),d=Math.hypot(x-a,y-b)
  const q={...p.ship,walk:false,body:0,h:0}
  const pt=pointInView(p,x-a,y-b,shipHeight(q)+(p.ship.altitude||0)-p.h+alpine.height(q)-alpine.height(p))
  if(pt&&d>19&&d<1600&&!hidden)tag(pt[0],pt[1]-3*pt[2],'SHIP · '+Math.round(d)+' m','#c6ebff')
  return
 }
 const [x,y,d]=surfaceDelta(p,p.ship.lat,p.ship.lon)
 const pt=pointInView(p,x,y,1.8-p.h+alpine.height(p,x,y)-alpine.height(p))
 if(!pt||d>1600)return
 let [u,v,k]=pt
 ctx.save();ctx.globalAlpha=smooth(1600,1300,d)
 if(!p.surfaceCrew)gradient(u,v+k*1.8,k*7,[[0,'#051317db'],[1,'#00000000']],.12)
 const span=16.8*k
 if(!p.surfaceCrew&&!gpuRender&&shipImage.naturalWidth){
  const pic=shipImage
  ctx.drawImage(pic.naturalWidth?pic:shipImage,u-span*.5,v-span*.2625,span,span*.525)
 }
 if(d>19)tag(u,v-3*k,'SHIP · '+Math.round(d)+' m','#c6ebff')
 ctx.restore()
}
function tag(x,y,text,color){
 if(x<0||y<0||x>W||y>H)return
 ctx.save();ctx.translate(x,y);ctx.scale(dpr,dpr)
 ctx.font='12px Mono,monospace';ctx.textAlign='center';const width=ctx.measureText(text).width+18
 ctx.fillStyle='#051221cb';ctx.beginPath();ctx.roundRect(-width/2,-22,width,22,6);ctx.fill()
 ctx.fillStyle=color;ctx.fillText(text,0,-7);ctx.restore()
}
// Thin starlight between worlds. Every streak leaves the point ahead and
// grows as it passes, so the eye reads one direction of travel.
function starRush(b){
 ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineCap='round'
 const reach=Math.hypot(W,H)*.56
 for(let i=0;i<90;i++){
  const t=(hash01(i)*7+s.trip.time*(.34+.5*hash01(i+159)))%1
  const r=.10+.98*t*t,a=i*2.39996,tail=Math.max(.09,r-.03-.2*t*t*b)
  const x=Math.cos(a)*reach,y=Math.sin(a)*reach
  ctx.strokeStyle=i%4?'#dfe9ff':'#9fc6ff'
  ctx.lineWidth=dpr*(.5+1.1*t)
  // Two overlaid lengths fade the tail without a gradient for each streak.
  for(const [from,power] of [[tail,.22],[mix(tail,r,.55),.34]]){
   ctx.globalAlpha=b*power*smooth(0,.35,t)*smooth(1,.86,t)
   ctx.beginPath();ctx.moveTo(W*.5+x*from,H*.5+y*from);ctx.lineTo(W*.5+x*r,H*.5+y*r);ctx.stroke()
  }
 }
 ctx.restore()
}
function speedFX(p){
 if(s.trip?.suit)return s.thrust&&starRush(s.thrust)
 let b=s.trip?s.thrust:s.walk?smooth(22,430,s.v):s.boostTime&&!s.auto&&!s.launch?.34*smooth(40000,900000,s.v):0
 if(!b)return
 ctx.save();ctx.globalCompositeOperation='lighter'
 let x0=W*.5,y0=H*(s.walk?.44:.5)
 for(let i=0;i<110;i++){
  let t=(hash01(i)*5+s.time*(.76+hash01(i+159)))%1
  let r=.13+.77*t*t,a=i*2.39996
  const dx=W*Math.cos(a),dy=H*Math.sin(a)
  ctx.strokeStyle=s.walk?(i%3?'#ffc67b':'#81eaff'):'#94caff'
  ctx.globalAlpha=b*.78*t*t;ctx.lineWidth=(1+i%3)*dpr*.6
  ctx.beginPath();ctx.moveTo(x0+dx*r,y0+dy*r);ctx.lineTo(x0+dx*(r+.14*t),y0+dy*(r+.14*t));ctx.stroke()
 }
 if(s.walk){
  for(let n=0;n<5;n++){
   const side=n%2?-1:1
   ctx.beginPath();ctx.strokeStyle=n>2?'#80edff':'#ffb44a';ctx.globalAlpha=b*.8
   for(let j=0;j<=17;j++){
    const t=j/17,offset=Math.sin(s.time*26+j*71+n*52)
    ctx.lineTo(x0+side*W*(.19+.39*t+.025*offset),H*(.68+.27*t+.043*offset+.032*n))
   }
   ctx.shadowBlur=18;ctx.shadowColor=ctx.strokeStyle;ctx.stroke()
  }
 }
 ctx.restore()
}
// Sky objects have a lit hemisphere and material detail even at a few
// pixels across. Cache small, antialiased discs by phase, never by frame.
const globes=new Map()
function planetGlobe(id,sun){
 const k=kind(id),lunar=id===1&&lunarSky.atlas
 const key=(lunar?'lroc':id)+'/'+sun.map(x=>Math.round(x*(lunar?60:24))).join('/')
 if(globes.has(key))return globes.get(key)
 const d=id===1?192:72,disc=document.createElement('canvas')
 disc.width=disc.height=d
 const g=disc.getContext('2d'),pixels=g.createImageData(d,d),out=pixels.data
 const tint=worldRGB(id),giant=k>=5&&k<=8,star=k===9
 const phase=hash01(id+185)*TAU
 for(let j=0,b=0;j<d;j++)for(let i=0;i<d;i++,b+=4){
  const x=(i+.5)*2/d-1,y=1-(j+.5)*2/d
  const rr=x*x+y*y
  if(rr>=1)continue
  const z=Math.sqrt(1-rr),mu=x*sun[0]+y*sun[1]+z*sun[2]
  const u=Math.atan2(x,z),v=Math.asin(y)
  if(lunar){
   const rock=lunarSky.albedo(u,v)
   const direct=smooth(-.042,.07,mu)*(.61+.40*Math.sqrt(sat(mu)))
   const c=rock*(.145+direct)*(.76+.24*z)
   out[b]=252*c;out[b+1]=250*c+2;out[b+2]=245*c+8
   out[b+3]=255*sat((1-rr)*70)
   continue
  }
  const ridge=Math.sin(11*u+phase+Math.sin(7*v))+Math.cos(16*v+Math.sin(6*u))
  const grain=hash01(id+937*i+59*j)
  const band=Math.cos(28*v+ridge*.7)+.5*Math.sin(83*v+phase)
  const albedo=giant?.96+band*.17:.92+.09*ridge+grain*.15
  const light=.115+.35*smooth(-.17,.26,mu)+.72*Math.sqrt(sat(mu))
  const ice=!giant&&k!==1&&k!==3&&k!==4?smooth(.86,.995,Math.abs(y)+.018*ridge):0
  for(let a=0;a<3;a++){
   let c=tint[a]*albedo
   if(k===0||k===11)c=mix(c*[.32,.57,.86][a],[.34,.55,.27][a],smooth(.2,.56,ridge))
   if(giant)c=mix(c,[1,.88,.74][a],.18+.11*band)
   c=mix(c,.96,ice)
   const rim=k===1||k===3?0:.09*(1-z)**3*smooth(.02,.56,mu)
   out[b+a]=255*(star?tint[a]*(.83+.53*z)+grain*.11:c*light*(.72+.28*z)+rim)
  }
  out[b+3]=255*sat((1-rr)*18)
 }
 g.putImageData(pixels,0,0)
 if(id===1)lunarSky.samples.set(disc,new Uint32Array(out.buffer))
 if(globes.size>=32)globes.delete(globes.keys().next().value)
 globes.set(key,disc)
 return disc
}
function planetGlyph(x,y,r,id,p,ray){
 const sun=toBasis(p.sky,bodyVector(starOf(id),p.solar))
 const light=unit([sun[0]-ray[0]*sun[2],sun[1]-ray[1]*sun[2],-dot(sun,ray)])
 ctx.save();ctx.translate(x,y)
 function rings(front){
  if(id!==6)return
  for(const [width,size,color] of [[.19,1.49,'#e2c994a0'],[.074,1.72,'#dcb48992']]){
   ctx.strokeStyle=color;ctx.lineWidth=r*width;ctx.beginPath()
   ctx.ellipse(0,0,size*r,.27*size*r,-.43,front?0:Math.PI,front?Math.PI:TAU);ctx.stroke()
  }
 }
 rings(false)
 ctx.drawImage(id===1?lunarSky.disc(p,ray):planetGlobe(id,light),-r,-r,2*r,2*r)
 rings(true)
 ctx.restore()
}
function approaching(p,b,edge){
 if(!b.dest||p.body!==b.from)return
 const u=b.time/b.duration,v=toBasis(p.sky,b.dest[2])
 if(v[2]<.15||fromBasis(p.basis,v)[2]<-edge+.007)return
 const f=H/p.fov,x=W*.5+f*v[0]/v[2]
 // At handover, routePitch looks almost straight down. Match its
 // projected centre and radius before the solid globe takes over.
 const y=H*.5-f*v[1]/v[2]+f*Math.tan(Math.PI/2-1.56)*smooth(.32,.5,u)
 const end=f*R/Math.sqrt(farRange*(2*R+farRange))
 const moon=b.to===1&&b.from===0
 const r=mix(moon?f*.031/v[2]:H*.004,end,smooth(.13,.5,u))
 if(x<-r||y<-r||x>W+r||y>H+r)return
 ctx.save();ctx.globalAlpha=moon?lunarSky.opacity(p):ctx.globalAlpha*smooth(.07,.20,u)
 planetGlyph(x,y,r,b.to,p,v)
 ctx.restore()
}
// A straight-line estimate at the speed shown on the flight instruments.
// Guided journeys have their own clock and do not use this estimate.
function targetDistance(p,id){
 let metres=p.solar?.ranges?.[id]
 if(metres==null&&p.solar?.origin){
  const q=p.solar
  const delta=add(orbitPosition(id,q.days),q.origin,-1)
  metres=length3(add(mul(delta,149597870700),q.toSky(s.pos),-1))
 }
 if(!Number.isFinite(metres))return null
 const radiusKm=[6371,1737.4,3389.5,2439.7,6051.8,69911,58232,25362,24622,695700]
 return Math.max(0,metres-(radiusKm[id]??R/1000)*1000)
}
function flightEstimate(distance,speed){
 if(!(speed>=.05))return 'Stationary'
 const t=Math.round(distance/speed)
 const min=Math.floor(t/60),hours=Math.floor(min/60),days=Math.floor(hours/24)
 const duration=days>=365?(days/365.25).toFixed(days>=3650?0:1)+' yr':
  days?days+'d '+hours%24+'h':hours?hours+'h '+min%60+'m':min?min+'m '+t%60+'s':t+'s'
 return duration+' at current speed'
}
function targetReadout(p){
 if(hidden||s.trip||s.walk&&!s.wings||!s.walk&&s.landed||panel&&panel!=='atlas')return
 let aimed,best=Infinity
 for(const mark of markers){
  const {x,y,id,radius}=mark
  const center=Math.hypot(x-W*.5,y-H*.5)
  const hover=focusPoint&&!pad.using?Math.hypot(x-focusPoint[0],y-focusPoint[1]):Infinity
  let score=Infinity
  if(panel==='atlas'&&id===selectedBody)score=-1
  else if(center<radius+14*dpr)score=center
  else if(hover<radius+20*dpr)score=hover+H
  if(score<best){aimed=mark;best=score}
 }
 if(!aimed)return
 const {id,x,y,radius}=aimed,range=targetDistance(p,id)
 const margin=Math.min(W/2,116*dpr)
 const tx=Math.max(margin,Math.min(W-margin,x))
 const label=titleOf(id)+(id===1&&!s.walk?' · '+(pad.using?pad.legend('Y to plot'):'Click to plot'):'')
 ctx.save();ctx.globalAlpha=1
 ctx.strokeStyle='#b0ebff';ctx.lineWidth=dpr;ctx.beginPath();ctx.arc(x,y,radius+5*dpr,0,TAU);ctx.stroke()
 const below=y<radius+38*dpr,above=y>H-radius-38*dpr
 tag(tx,below?y+radius+35*dpr:y-radius-12*dpr,label,'#c7efff')
 if(range!=null)tag(tx,above?y-radius-37*dpr:y+radius+(below?60:35)*dpr,flightEstimate(range,s.v),'#8ff5dc')
 ctx.restore()
}
function skyTargets(p){
 markers=[]
 const low=p.h<20000||s.walk
 const moon=p.body===0&&(!s.trip||s.trip.to!==1)
 if(low&&!moon&&!s.trip)return
 const edge=Math.sqrt(p.h*(2*R+p.h))/(R+p.h)
 ctx.save();ctx.globalAlpha=smooth(20000,80000,p.h)
 if(!low&&typeof starChart!=='undefined')starChart.draw(p,edge)
 if(moon)lunarSky.draw(p)
 if(low&&!s.trip){ctx.restore();targetReadout(p);return}
 if(s.trip){approaching(p,s.trip,edge);ctx.restore();return}
 for(let id of systemMembers(s.body)){
  if(id===s.body||id===1&&moon)continue
  const v=toBasis(p.sky,bodyVector(id,p.solar))
  if(v[2]<=0||fromBasis(p.basis,v)[2]<-edge+.007)continue
  const x=W*.5+H*v[0]/(p.fov*v[2]),y=H*.5-H*v[1]/(p.fov*v[2])
  if(x<-.04*H||y<-.04*H||x>W+.04*H||y>1.04*H)continue
  const star=kind(id)===9
  const radius=H*(id===1?.017:id===5||id===6?.016:star?.021:.0096)
  markers.push({id,x,y,radius})
  if(id!==9)planetGlyph(x,y,radius,id,p,v)
 }
 ctx.restore()
 targetReadout(p)
}
function addressAt(p,x,y){
 const target=markers.find(a=>Math.hypot(a.x-x,a.y-y)<a.radius+12*dpr)
 if(target)return target.id
 const v=unit([(x-W*.5)*p.fov/H,(H*.5-y)*p.fov/H,1])
 if(fromBasis(p.basis,v)[2]<-Math.sqrt(p.h*(2*R+p.h))/(R+p.h))return null
 const ray=fromBasis(p.sky,v)
 const axis=p.solar?.targets&&typeof starChart!=='undefined'?starChart.pick(ray,6*dpr*p.fov/H):ray
 let u=Math.floor((.5+Math.atan2(axis[0],axis[1])/TAU)*4608),row=Math.floor((.5-(Math.asin(axis[2])+.39)/2.79253)*2048)
 u=Math.max(0,Math.min(4607,u));row=Math.max(0,Math.min(2047,row))
 let id=row*4608+u
 if(!p.solar?.targets&&skyImage.naturalWidth){
  skyRead.clearRect(0,0,25,25);skyRead.drawImage(skyImage,12-u,12-row,4608,2048)
  const a=skyRead.getImageData(0,0,25,25).data
  let best=-1
  for(let j=0;j<625;j++){
   let dx=j%25-12,dy=Math.floor(j/25)-12
   let value=(a[j*4]+a[j*4+1]*1.3+a[j*4+2])/(1+.065*(dx*dx+dy*dy))
   if(value>best&&u+dx>=0&&u+dx<4608&&row+dy>=0&&row+dy<2048){best=value;id=(row+dy)*4608+u+dx}
  }
 }
 return 100+4*id
}
function moonTarget(x,y){
 return markers.some(a=>a.id===1&&Math.hypot(a.x-x*dpr,a.y-y*dpr)<a.radius+12*dpr)
}
function aimTarget(x,y){
 if(s.trip||s.walk)return
 if(s.h<20000&&!moonTarget(x,y))return
 const p=flightView(),id=addressAt(p,x*dpr,y*dpr)
 if(id==null){if(panel)openPanel('');return}
 choose(id);openPanel('atlas')
}
function choose(id){selectedBody=id;listAtlas()}
function glyph(id){
 const el=document.createElement('i');el.className='orb'+(id===6?' ring':kind(id)===9?' star':'')
 if(id===1)el.classList.add('luna')
 el.style.setProperty('--tint',tints[kind(id)]);return el
}
function lineElement(name,value){let el=document.createElement(name);el.textContent=value;return el}
function atlasDestinations(){
 return new Set([...systemMembers(selectedBody),...systemMembers(s.body),0,100+4*3450132])
}
function driveBlocked(id){return s.trip?'In transit':s.homing?'Returning home':s.climb?'Dismount first':s.body===id?'Current location':''}
function driveLabel(id){
 return (s.walk&&s.wings&&!s.riding&&solid(id)?'Fly in suit to ':s.walk?'Board & fly to ':'Fly to ')+titleOf(id)+'  ·  '+(starOf(id)===starOf(s.body)?16:22)+' s'
}
function listAtlas(){
 const id=selectedBody,info=document.createElement('div')
 info.append(lineElement('strong',titleOf(id)),lineElement('span',describe(id)))
 $('featured').replaceChildren(glyph(id),info)
 const reason=driveBlocked(id)
 $('engage').disabled=!!reason
 $('engage').textContent=reason||driveLabel(id)
 lunarSky.offer(id)
 const list=$('worldList');list.replaceChildren()
 const entries=atlasDestinations()
 for(const body of entries){
  let row=document.createElement('button');row.className='destination'+(body===id?' selected':'')
  row.append(glyph(body),lineElement('span',titleOf(body)),lineElement('small',body===s.body?'Here':solid(body)?'Landable':'Orbit'))
  row.setAttribute('aria-pressed',String(body===id))
  row.onclick=()=>{
   choose(body)
   if(!$('engage').disabled)$('engage').focus({preventScroll:true})
   else $('worldList').querySelector('.selected')?.focus({preventScroll:true})
   $('drawer').scrollTop=0
  };list.append(row)
 }
}
let category='All'
const groups=['All','Mammals','Birds','Reptiles','Bugs','Aquatic','Amphibians']
function family(i){
 if(i===139||i===18||i>=57&&i<=73)return 'Reptiles'
 if(i>=74&&i<=78)return 'Amphibians'
 if(i===11||i===23||i>=79&&i<=99)return 'Bugs'
 if([10,17,21,22].includes(i)||i>=123&&i<=132)return 'Birds'
 if(i===12||i===24||i>=27&&i<=56||i>=140||i===133||i===134)return 'Aquatic'
 return 'Mammals'
}
// These are the same homes, encounter sizes and routines used by the simulation.
const journal=(()=>{
 const homes={den:'Den',burrow:'Burrow',nest:'Nest',roost:'Roost',hive:'Hive',mound:'Mound',
  lodge:'Homestead',bed:'Grass bed',reed:'Reed bed',reef:'Reef',shoal:'Feeding grounds',
  range:'Open range',rock:'Rock shelter',flower:'Flower patch',ice:'Ice shelf'}
 const diets={graze:'Grazes',browse:'Browses',hunt:'Hunts',forage:'Forages',fish:'Fishes',
  nectar:'Sips nectar',filter:'Filter feeds',scavenge:'Scavenges'}
 const timing={day:'by day',night:'at night',dawn:'at dawn and dusk',any:'day or night'}
 const biomes=['village meadow mountain','canyon river sandstone','wetlands delta marsh',
  'savanna plains','glacier arctic snow','prairie grassland','forest woodland','desert oasis',
  'rainforest jungle river','ocean sea coast lagoon']
 const rows=[]
 const fold=t=>t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
 function social(p){
  if(p.form==='solo')return 'Solitary'
  if(p.form==='pair')return p.lo===2?'Pair':'Solo or paired'
  const n=p.lo===p.hi?p.lo:p.lo+'–'+p.hi
  const group=p.form[0].toUpperCase()+p.form.slice(1)
  return group+' of '+n
 }
 function build(name,i){
  const p=lifeProfiles[i],place=reserves[p.area][0],group=social(p)
  const behavior=(i===83?'Seeks mates':diets[p.food])+' '+timing[p.active]
  const cue=p.trust<.5?'Very shy of people':p.response==='bold'?p.food==='hunt'?'Dangerous when hungry':'Stands its ground':p.response==='curious'?'May approach you':
   p.form==='pack'||p.form==='school'||p.form==='flock'||p.form==='pod'?'Travels in formation':
   p.form==='family'||p.form==='pair'&&p.lo===2?'Stays close to companions':'At ease with people'
  const habits=cue+(p.territorial?' · Defends territory':'')
  const portrait=document.createElement('i')
  portrait.className='portrait'
  portrait.setAttribute('aria-hidden','true')
  portrait.dataset.area=p.area
  portrait.style.backgroundPosition=(i%12)*100/11+'% '+Math.floor(i/12)*100/11+'%'
  const row=document.createElement('div'),info=document.createElement('div')
  row.className='track'
  const status=lineElement('span','Logged')
  const title=lineElement('strong',name)
  title.append(status)
  info.append(title,lineElement('em',place+' · '+group),lineElement('em',homes[p.home]+' · '+behavior),lineElement('em',habits))
  const track=lineElement('button','Travel'),take=lineElement('button','Adopt')
  track.className='trackWild'
  track.setAttribute('aria-label','Travel to '+name)
  track.title='Travel to '+name+' in '+place
  track.onclick=()=>wildlifeTrail.track(i)
  take.setAttribute('aria-label','Adopt '+name)
  take.onclick=()=>companions.adopt(i)
  const clues=document.createElement('small')
  clues.className='fieldClues'
  for(const [label,text] of [['Habitat',p.habitat],['Signs',p.tracks]]){
   const clue=document.createElement('span')
   clue.append(lineElement('b',label),text)
   clues.append(clue)
  }
  row.append(portrait,info,track,take,clues)
  const search=[name,family(i),place,biomes[p.area],group,homes[p.home],behavior,habits,p.response,p.habitat,p.tracks,
   p.territorial?'territorial':'',p.form==='solo'?'':p.form,i===83?'':p.food,p.home,
   p.active==='night'?'nocturnal':p.active==='day'?'diurnal':p.active==='dawn'?'crepuscular':'',
   p.hi===1?'solo alone':''].join(' ').toLowerCase()
  return {row,status,track,take,search:fold(search),group:family(i)}
 }
 return function update(){
  const list=$('journal'),query=fold($('speciesSearch').value.trim())
  const enabled=i=>globalThis.worldContent?.speciesEnabled?.(i)!==false
  const total=species.filter((_,i)=>enabled(i)).length
  const found=species.filter((_,i)=>enabled(i)&&logged(i)).length,locked=!!(s.homing||s.trip)
  const filter=category+'|'+query+'|'+total
  const key=[filter,found,s.walk,s.body,locked].join('|')
  if(list.dataset.mask===key&&$('drawerTag').textContent.startsWith('SURVEY'))return
  list.dataset.mask=key
  $('drawerTag').textContent='SURVEY  ·  '+found+' / '+total
  if(!rows.length){
   $('speciesSearch').placeholder='Search animals, habitats or tracks'
   for(const group of groups){
    const b=lineElement('button',group)
    b.onclick=()=>{category=group;$('speciesSearch').value='';journal()}
    $('families').append(b)
   }
   species.forEach((name,i)=>rows.push(build(name,i)))
  }
  for(const btn of $('families').children)btn.setAttribute('aria-pressed',String(btn.textContent===category))
  // Keep controller focus in place as the co-op survey gains new sightings.
  rows.forEach(({row,status,track,take},i)=>{
   status.hidden=!logged(i)
   row.classList.toggle('active',!status.hidden)
   take.disabled=!s.walk||s.body!==(globalThis.groundId||0)
   track.disabled=locked
  })
  if(list.dataset.filter===filter)return
  list.dataset.filter=filter
  const words=query.split(/\s+/)
  const visible=rows.filter((r,i)=>enabled(i)&&(category==='All'||r.group===category)&&words.every(w=>r.search.includes(w)))
  list.replaceChildren(...(visible.length?visible.map(r=>r.row):[lineElement('p','No matches. Try a species, a biome or a time of day.')]))
 }
})()
$('speciesSearch').oninput=()=>{category='All';journal()}
// A panel opens as a dial. Its page remains as the list view, for typing a
// search and for controls that a search result points to.
function openPanel(next,list=false){
 if(next!=='zooMap'&&typeof park!=='undefined'&&park.watching)park.stopWatching()
 if(next&&typeof trail!=='undefined')trail.stopBeam?.()
 if(next!=='chartPanel')$('drawer').classList?.remove?.('bigMap')
 if(next&&typeof landingSpeed!=='undefined')landingSpeed.close()
 if(typeof companions!=='undefined')companions.arm(false)
 if(document.pointerLockElement)document.exitPointerLock()
 const dial=next&&!list&&globalThis.panelDial?.has(next)?next:''
 panel=dial?'':next;keys={};drag=null
 $('drawer').hidden=!panel
 for(const id of ['atlas','chartPanel','party','guideBook','hangar','reserves','bonds','zooMap'])$(id).hidden=id!==panel
 if(dial)return panelDial.open(dial)
 if(!panel)return
 const travel=['atlas','chartPanel','reserves'].includes(panel)
 $('travelTabs').hidden=!travel
 if(travel)for(const tab of $('travelTabs').children)tab.setAttribute('aria-pressed',String(tab.dataset.route===panel))
 $('drawerTitle').textContent=travel?'Travel':panel==='party'?'Online co-op':panel==='hangar'?'Ship settings':panel==='bonds'?'Companions':'Field guide'
 $('drawerTag').textContent=travel?'NAVIGATION':'EXPEDITION'
 if(panel==='bonds')companions.menu()
 if(panel==='reserves')listReserves()
 if(travel)$('drawerTag').textContent='FROM  /  '+titleOf(s.body).toUpperCase()
 if(panel==='zooMap')park.render()
 if(panel==='hangar')flightDeck.refresh()
 if(panel==='atlas')listAtlas()
 if(panel==='party')crewUI()
 if(panel==='guideBook')journal()
 $('drawer').scrollTop=0
 if(travel)$('travelTabs').querySelector('[aria-pressed=true]').focus({preventScroll:true})
}
function togglePanel(id){openPanel(panel===id?'':id)}
function launchDrive(id){
 if(!validBody(id)||s.homing||s.trip||s.climb||id===s.body)return
 const from=panel
 if(waitForMaps(()=>{if(panel===from&&selectedBody===id)launchDrive(id)}))return
 const suit=s.walk&&s.wings&&!s.riding&&!s.swim&&!s.rover&&solid(id)
 // Boarding opens the chase camera. A pilot already aboard keeps the view.
 const aboard=!s.walk
 if(!aboard&&!suit)board(s)
 joyX=joyY=0
 if(!depart(s,id))return
 if(!aboard)firstPerson=false
 keys={};drag=null;openPanel('');displays()
 notify((suit?'Suit flight · ':'Drive engaged · ')+titleOf(id))
}
let nextLakeReading=0
function showLakeGauge(foot){
 const gauge=$('lakeGauge')
 if(!gauge)return
 if(!foot){gauge.hidden=true;return}
 const now=performance.now()
 if(now<nextLakeReading)return
 nextLakeReading=now+300
 const m=alpine.hydro?.()
 const feet=Number.isFinite(s.feet)?s.feet:alpine.height?.(s)
 const addr=m?.lakeGauge&&Number.isFinite(feet)&&m.lakeGauge(...alpine.local(s),feet+(s.jump||0))
 gauge.hidden=!addr
 if(!addr)return
 const [kind,change]=new Float32Array(m.memory.buffer,addr,2)
 const cm=Math.round(Math.abs(change)*100)
 gauge.textContent=(kind===1?'Still lake':'Spring-fed lake')+(cm?' · '+(change<0?'↓ ':'↑ ')+cm+' cm':'')
}
function expeditionHUD(){
 const travel=!!s.trip,foot=!!s.walk,landable=solid(s.body)
 document.body.classList.toggle('walking',foot)
 document.body.classList.toggle('riding',!!(s.riding||s.rover))
 document.body.classList.toggle('atHatch',!!s.exitHop)
 document.body.classList.toggle('transit',travel)
 $('bondButton').hidden=!(foot&&s.body===(globalThis.groundId||0))
 $('terrainStats').hidden=travel||!(foot&&s.body===(globalThis.groundId||0))
 showLakeGauge(foot&&s.body===(globalThis.groundId||0))
 if(typeof park!=='undefined')park.localGate?.(...alpine.local(s))
 if(foot&&s.body===(globalThis.groundId||0)){
  const [x,y]=alpine.local(s),peak=Math.hypot(x-northSummit.x,y-northSummit.y)
  const bearing=(Math.round(Math.atan2(northSummit.x-x,northSummit.y-y)/RAD)+360)%360
  const range=peak>=1000?(peak/1000).toFixed(2)+' km':Math.round(peak)+' m'
  const marker=s.body?'':peak<northSummit.radius?northSummit.name:peak<3000?'Peak '+range+' · '+String(bearing).padStart(3,'0')+'°':''
  const area=alpine.region(s)
  const place=s.body?'':globalThis.civic?.name(x,y)||park.name(park.near(x,y))||(area?reserves[area][0]:Math.abs(x)>44||Math.abs(y)>57?'':y< -21?'Clocktower Square':y< -9?'Artisan Market':Math.abs(x)>22?(x<0?'West Chalets':'East Chalets'):y>=23?'Pinecrest Manor':y>5?'Manor Gardens':'Pinecrest Green · Gilbert')
  // swimStep keeps feet 1.72 m below eye level, with dive measured
  // down from the local free surface (negative while floating).
  const elevation=s.swim?(alpine.height(s)+1.72+s.dive).toFixed(2)+' m water level'+
    (s.dive>.05?' · '+s.dive.toFixed(2)+' m down':''):
    s.wings?Math.round(s.jump)+' m above ground':Math.round(alpine.height(s))+' m elevation'
  $('summit').textContent=(place?place+'  ·  ':'')+elevation+(!place&&marker&&!s.swim?'  ·  '+marker:'')
 }
 $('exit').hidden=(!s.landed&&!canSkydive(s))||!!s.exitHop||!!s.skydive
 $('climb').hidden=s.walk||s.launch||s.auto||travel||s.h>=START-1
 $('auto').disabled=travel
 $('jumpTo').hidden=!room||!peers.size
 document.body.classList.toggle('withCrew',!$('jumpTo').hidden)
 $('planetName').textContent=titleOf(s.body)
 $('zone').textContent=travel?'Transit':s.exitHop?s.exitHop.boarding?'Boarding':'Disembarking':s.flare?'Landing burn':foot?s.swim?s.dive>.05?'Diving':s.dive<-.5?'Wading':'Swimming':s.wings?s.gliding?'Landing':'Personal flight':'On foot':s.landed?'Parked':s.launch?'Ascent':s.coast?'Orbit':s.free?'Ballistic':s.h>100000?'Space':s.auto?'Approach':s.v<.1?'Hover':'Flying'
 if(s.skydive){
  $('zone').textContent=s.skydive.opened?'Parachute':'Freefall'
  $('summit').textContent=Math.round(s.jump)+' m above ground'
 }
 if(s.swim&&s.wings)$('zone').textContent='Flight · Surfacing'
 if(s.rover){
  const b=s.rover
  if(b.sub)$('summit').textContent=submarine.readout()
  const motion=b.sub?'':b.toppled?' · Rolled over':b.beached?(pad.using?pad.legend(' · RT push'):' · W push'):b.wet>.3?b.flood>.3?' · Flooded':b.contacts?' · Wading':' · Afloat':!b.contacts?' · Air':b.slide>4?' · Drift':b.contacts<4?' · '+b.contacts+' tires':''
  $('zone').textContent=(b.sub?'Submarine · ':b.ski?'Jet ski · ':b.leveler?'Ground leveler · Blade '+(b.plow?'down':'up')+' · ':b.tractor?(b.front?'Front':'Rear')+' · Plow '+(b.plow?'down':'up')+' · ':b.roadster?'Roadster · ':'Cybertruck · ')+Math.round(s.v*3.6)+' km/h'+(b.grapple?' · Grapple':'')+motion
 }
 else if(s.riding)$('zone').textContent='Riding · '+(s.riding.animal.name||species[s.riding.animal.type])
 buggy.levelCard?.()
 globalThis.tripGuide?.update()
 const airborne=!!(foot&&s.wings)
 $('altLabel').textContent=airborne?'Height':foot?'Ship range':'Altitude'
 const lower=airborne||s.riding?'Down':s.ducking?'Stand':'Crouch',dive=$('diveSwitches')
 if(dive)dive.hidden=!(s.rover?.sub&&mobileDisplay&&!paused&&!panel)
 if(s.rover?.sub){
  $('wingDown').hidden=false;$('wingDown').textContent='Down';$('jump').textContent='Rise';$('jumpTip').textContent='Surface'
  $('dash').textContent='Boost'
  if(dive&&!dive.hidden){
   $('diveLamps').setAttribute('aria-pressed',!!s.rover.lamps)
   $('diveLight').setAttribute('aria-pressed',!!s.rover.god)
  }
 }else if(s.rover){
  if($('jump').textContent!=='Drift'){
   $('wingDown').hidden=true;$('jump').textContent='Drift';$('dash').textContent='Boost';$('jumpTip').textContent='Drift'
  }
 }else if(s.skydive){
  $('jump').textContent=s.skydive.opened?'Glide':'Open chute';$('wingDown').hidden=true
 }else if(s.swim){
  $('summit').textContent=(s.dive>0?s.dive.toFixed(1)+' m deep':'Surface')+'  ·  '+(pad.using?pad.legend('A rise · B dive'):mobileDisplay?'Up · Down':'Space rise · X dive')
  $('wingDown').hidden=false;$('wingDown').textContent='Down';$('jump').textContent='Up';$('jumpTip').textContent='Rise · X dive'
 }else if($('wingDown').hidden||$('wingDown').textContent!==lower||['Drift','Glide','Open chute'].includes($('jump').textContent)){
  $('dash').textContent='Sprint'
  $('wingDown').hidden=false;$('wingDown').textContent=lower
  $('jump').textContent=airborne?'Up':'Jump'
  $('flightTip').textContent=airborne?'Land':'Fly'
  $('jumpTip').textContent=airborne?'Up · X down':'Jump'
  $('wingMenu').textContent=airborne?'Land on foot':'Personal flight'
 }
 const exitLabel=canSkydive(s)?'Skydive':s.rover?(s.v>3.5?'Bail out':'Exit vehicle'):s.riding?'Dismount':foot?((s.ship.body??s.body)!==s.body||s.ship.altitude>0||surfaceDelta(s,s.ship.lat,s.ship.lon)[2]>17?'Recall ship':'Board ship'):'Exit ship'
 if($('exit').firstChild.nodeValue!==exitLabel+' ')$('exit').firstChild.nodeValue=exitLabel+' '
 if(!foot){
  $('route').hidden=false
  if(!s.auto&&!s.launch&&!travel){
   $('ss').style.setProperty('--level',sat(s.v/(s.h<100?100:cruise(s.h)*3.8))*100+'%')
   $('hs').style.setProperty('--level',sat(Math.log1p(s.h)/Math.log1p(START))*100+'%')
  }
 }
 if(foot){
  const [e,n,d]=surfaceDelta(s,s.ship.lat,s.ship.lon)
  $('height').textContent=d>=1000?decimal.format(d/1000):integer.format(d)
  $('hu').textContent=d>=1000?'km':'m'
  $('hs').style.setProperty('--level',sat(d/500)*100+'%')
  $('ss').style.setProperty('--level',sat(s.v/620)*100+'%')
  $('route').textContent=(s.ship.body??s.body)!==s.body?'SHIP · '+titleOf(s.ship.body):s.dashTime>0&&s.v>3.2&&!s.wings&&!s.swim&&!s.falling?'SPRINT':d>17?'SHIP  ·  '+String(Math.round((Math.atan2(e,n)/RAD+360)%360)).padStart(3,'0')+'°':''
  if(airborne){
   $('height').textContent=integer.format(s.jump);$('hu').textContent='m'
   $('hs').style.setProperty('--level',(s.riding?sat(s.jump/175):sat(Math.log1p(s.jump)/Math.log1p(farRange)))*100+'%')
   $('ss').style.setProperty('--level',sat(s.v/51)*100+'%')
   $('route').textContent=s.gliding?'LANDING':s.riding&&s.jump>=174.9?'FLIGHT LIMIT':s.jump>100000?'SPACE · PLANETS':s.v>18?'BOOST':''
  }
  if(s.skydive)$('route').textContent=''
  $('route').hidden=!$('route').textContent
 }else if(travel){
  $('autoText').textContent='Flying to '+titleOf(s.trip.to)
  $('route').textContent='DRIVE  ·  '+Math.ceil(s.trip.duration-s.trip.time)+' s'
 }else if(!landable){$('autoText').textContent='Travel';$('route').textContent='ORBIT ONLY'}
 else if(!s.landed&&!s.launch&&!s.auto)$('autoText').textContent=s.body===0&&s.h<400?'Safe land in place':'Land on '+titleOf(s.body)
 if(panel==='guideBook')journal()
 flightDeck.display()
}
$('atlasButton').onclick=()=>togglePanel('atlas')
$('location').onclick=()=>togglePanel(s.body===0?'reserves':'atlas')
for(const route of ['atlas','reserves']){
 const tab=$('travelTabs').querySelector('[data-route="'+route+'"]')
 tab.onclick=()=>openPanel(route,panel!=='chartPanel')
}
$('crewButton').onclick=()=>togglePanel('party')
$('close').onclick=()=>openPanel('')
$('engage').onclick=()=>launchDrive(selectedBody)
$('exit').onclick=surfaceMode
if($('diveSwitches')){
 $('diveLight').onclick=()=>submarine.flood()
 $('diveLamps').onclick=()=>submarine.lamps()
}
$('jump').onpointerdown=e=>{if(!s.rover?.sub)leap(e.timeStamp);keys.upWing=true;e.currentTarget.setPointerCapture(e.pointerId)}
$('jump').onlostpointercapture=()=>keys.upWing=false
$('wingDown').onpointerdown=e=>{if(!s.wings&&!s.swim&&!s.riding&&!s.rover)crouch();keys.downWing=true;e.currentTarget.setPointerCapture(e.pointerId)}
$('wingDown').onlostpointercapture=()=>keys.downWing=false
$('dash').onpointerdown=e=>{keys.dash=true;e.currentTarget.setPointerCapture(e.pointerId)}
$('dash').onlostpointercapture=()=>keys.dash=false
$('stick').onpointerdown=e=>{e.currentTarget.setPointerCapture(e.pointerId);$('stick').onpointermove(e)}
$('stick').onpointermove=e=>{
 if(!e.currentTarget.hasPointerCapture(e.pointerId))return
 if(!s.walk&&!s.trip)flightKey('KeyW')
 let box=e.currentTarget.getBoundingClientRect(),x=e.clientX-box.x-box.width/2,y=e.clientY-box.y-box.height/2
 let d=Math.max(32,Math.hypot(x,y));joyX=x/d;joyY=y/d
 // Without a sprint button, pushing well past the ring runs.
 if(globalThis.phoneScreen?.on&&s.walk){
  keys.dash=d>(keys.dash?58:68)
  e.currentTarget.classList.toggle('fast',keys.dash)
 }
 e.currentTarget.firstElementChild.style.transform='translate('+joyX*25+'px,'+joyY*25+'px)'
}
$('stick').onlostpointercapture=e=>{joyX=joyY=0;if(globalThis.phoneScreen?.on)keys.dash=false;e.currentTarget.classList.remove('fast');e.currentTarget.firstElementChild.style.transform=''}
Object.assign(handlers,{KeyE:surfaceMode,KeyN:()=>togglePanel('atlas'),KeyO:()=>togglePanel('party'),KeyQ:()=>togglePanel('guideBook')})
