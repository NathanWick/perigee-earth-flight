'use strict'
const mobileDisplay=earthBoot.state.mobile
const $=s=>document.getElementById(s),canvas=$('space'),ctx=canvas.getContext('2d',{alpha:!mobileDisplay})
if(mobileDisplay){$('gpu').hidden=true;document.body.classList.add('lite')}
let s=home(),keys={},drag=null,hidden=false,paused=false,firstPerson=true,started=false,audio=(globalThis.playerSettings?.get('sound')??String(globalThis.worldVault?.current?.runtime?.sound))!=='false',ac,engine,amp,wind,sw,sh,W,H,dpr,lastTime=0,scene=null,frame=null,ready=false,rendering=false,renderMS=0,renderStart=0,toastTimer=0
let gpuRender=null,ship,parked,worker,buffer,buffer2d,displayed,movement=0
// On a phone, viewport chrome and rotation can send a burst of redundant
// resizes. A canvas dimension assignment discards its pixels even at the
// same size. Only commit a new backing store when we have a frame for it.
function resize(){
 if(innerWidth<2||innerHeight<2)return
 sw=innerWidth;sh=innerHeight
 dpr=Math.min(mobileDisplay?1.5:worker||buffer?1:2,devicePixelRatio||1,2400/sw,
   mobileDisplay?Math.sqrt(1000000/(sw*sh)):Infinity)
 if(globalThis.shipCabin?.active&&shipCabin.flat){
  // Supersample the projected cabin separately from the world raster.
  dpr=Math.min(mobileDisplay?1.5:2,Math.max(1.5,devicePixelRatio||1),3200/sw,
   Math.sqrt((mobileDisplay?1600000:5200000)/(sw*sh)))
 }
 W=Math.max(1,Math.round(sw*dpr));H=Math.max(1,Math.round(sh*dpr))
 const c=$('compass'),w=c.clientWidth*2,h=c.clientHeight*2
 if(c.width!==w)c.width=w
 if(c.height!==h)c.height=h
 if(paused&&started&&!document.hidden){if(globalThis.earthStudio?.active)earthStudio.refresh();else draw()}
}
function fitDisplay(){
 if(canvas.width!==W)canvas.width=W
 if(canvas.height!==H)canvas.height=H
}
let resizePending=false
function requestResize(){
 if(resizePending)return
 resizePending=true
 requestAnimationFrame(()=>{resizePending=false;resize()})
}
resize();onresize=requestResize
canvas.addEventListener('contextrestored',()=>{if(started)draw()})
window.addEventListener('pageshow',requestResize)
function begin(){
 if(started)return
 started=true;setTimeout(()=>$('load')?.remove(),800)
 $('load').style.opacity=0;$('load').style.pointerEvents='none'
 lastTime=performance.now();requestAnimationFrame(loop)
}
function failure(e){earthBoot.fail(e instanceof Error?e:new Error(e?.message||String(e)))}
// Exploring Earth does not require the large orbital maps. Queue a request
// made during their initial download and cancel it if the player exits.
let pendingFlight=null
function waitForMaps(callback){
 if(ready||gpuRender)return false
 prepareFlight()
 if(pendingFlight){pendingFlight=null;notify('Flight cancelled');return true}
 pendingFlight={pilot:s,callback}
 notify('Preparing flight · Press again to cancel')
 return true
}
function flightReady(){
 if(panel==='chartPanel')earthChart.wake()
 const order=pendingFlight
 pendingFlight=null
 if(order&&order.pilot===s&&!paused)order.callback()
}
let mapsStarted=false,softwareStarted=false,flightGL
async function software(){
 if(softwareStarted)return
 softwareStarted=true
 gpuRender=null;frame=null
 if(flightGL&&!flightGL.isContextLost())flightGL.getExtension('WEBGL_lose_context')?.loseContext()
 flightGL=null
 $('gpu').hidden=true
 if(!mobileDisplay){
  buffer=document.createElement('canvas');buffer.id='projected'
  $('alpine').before(buffer);buffer2d=buffer.getContext('2d',{alpha:false})
  resize()
 }
 $('renderer').textContent='Software 3D'
 ship=new Image();ship.src='ship.png'
 parked=new Image();parked.src='parked.png'
 await Promise.all([ship.decode(),parked.decode()])
 worker=new Worker((mobileDisplay?'world.js?mobile&v=470':'world.js?v=470')+(globalThis.earthBoot?.land?'&land':''))
 const coast=alpine.coast().slice(),islands=alpine.islands().slice()
 // A reduced climate field is enough for software flight. Copy once,
 // never transfer the engine's memory or send a survey per frame.
 const mesh=alpine.hydro(),climate=new Uint8Array(512*384*2)
 if(mesh?.climateGrid){
  const grid=new Uint8Array(mesh.memory.buffer,mesh.climateGrid(),2048*1536*2)
  for(let j=0,k=0;j<384;j++)for(let i=0;i<512;i++){
   const t=((4*j+2)*2048+4*i+2)*2
   climate[k++]=grid[t];climate[k++]=grid[t+1]
  }
 }
 worker.postMessage({coast,islands,climate,forms:alpine.landforms(),rivers:habitat.waterways()},[coast.buffer,islands.buffer,climate.buffer])
 worker.onerror=failure
 worker.onmessage=e=>{
  let m=e.data
  if(m.error)return failure(m.error)
  if(m.ready){ready=true;flightReady();if(alpine.weight(s)<1)requestScene();return}
  rendering=false
  renderMS=mix(renderMS||40,performance.now()-renderStart,.2)
  if(scene)scene.close();scene=m.img;frame=m.p
  begin()
  if(panel==='chartPanel'&&!earthChart.travelling){earthChart.wake();return}
  if(paused){if(globalThis.earthStudio?.active)return earthStudio.refresh(false);if(mobileDisplay&&alpine.weight(s)<1)draw();return}
  if(alpine.weight(s)===1||document.hidden)return
  // Keep simulation and input on RAF. Never run a second tick from a worker event.
  requestScene()
 }
}
async function boot(){
 await alpine.init()
 if(earthBoot.stopped)return
 // Invitations need an attached engine, but must not restore the guest's
 // solo pilot and water into the shared world.
 joinCrewFromLink()
 globalThis.worlds?.restore()
 globalThis.fieldStation?.start()
 displays();begin()
 globalThis.worlds?.onArrival?.()
 if(globalThis.fieldSession&&new URLSearchParams(location.search).get('god')==='1')globalThis.godMode?.enter()
 await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
 if(!mobileDisplay)prepareFlight()
 else if(navigator.deviceMemory>=4&&window.requestIdleCallback)requestIdleCallback(prepareFlight,{timeout:4800})
}
function prepareFlight(){
 if(mapsStarted)return
 mapsStarted=true
 loadFlight().catch(failure)
}
async function loadFlight(){
 if(!mobileDisplay){habitat.background();skyImage.src='galaxy.webp'}
 shipImage.src='parked.png'
 try{
  const gl=flightGL=$('gpu').getContext('webgl2',{alpha:false,antialias:false,
   preserveDrawingBuffer:mobileDisplay,powerPreference:mobileDisplay?'default':'high-performance'})
  if(gl){
   gl.canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault()
    if(!softwareStarted){
     notify('Restoring flight view…')
     software().catch(failure)
    }
   })
   const render=await buildRenderer(gl)
   if(!gl.isContextLost()&&!softwareStarted){
    gpuRender=render
    $('renderer').textContent='WebGL 2'
    flightReady();return
   }
  }
 }catch(e){console.warn(e)}
 await software()
}
document.addEventListener(globalThis.worldVault?'perigeeready':'DOMContentLoaded',()=>boot().catch(failure),{once:true})
// Each worker image represents a pinhole camera with an overscan margin.
// Reproject its rays with the latest orientation on every display tick.
// The inverse corner test keeps all four screen corners inside the buffer.

function displaySoftware(){
 if(!scene)return null
 if(displayed!==scene){
  if(buffer.width!==scene.width||buffer.height!==scene.height){
   buffer.width=scene.width;buffer.height=scene.height
  }
  buffer2d.globalCompositeOperation="copy";buffer2d.drawImage(scene,0,0);displayed=scene
 }
 let p=flightView(),f=sh/p.fov,wide=frame.fov/p.fov,aspect=sw/sh
 const b=frame.basis,mx=aspect*p.fov*.5,my=p.fov*.5
 const rotation=a=>[dot(a[0],b[0]),-dot(a[1],b[0]),dot(a[2],b[0]),-dot(a[0],b[1]),dot(a[1],b[1]),-dot(a[2],b[1]),dot(a[0],b[2]),-dot(a[1],b[2]),dot(a[2],b[2])]
 let rot=rotation(p.basis)
 function fits(m){
  for(let x of [-mx,mx])for(let y of [-my,my]){
   let w=m[6]*x+m[7]*y+m[8]
   if(w<=0||Math.abs(m[0]*x+m[1]*y+m[2])>mx*wide*w||Math.abs(m[3]*x+m[4]*y+m[5])>my*wide*w)return false
  }
  return true
 }
 if(!fits(rot)&&!p.mirror&&!s.trip&&!frame.transit){
  let l=0,r=1
  const yawStep=Math.atan2(Math.sin(p.yaw-frame.yaw),Math.cos(p.yaw-frame.yaw))
  const pose=t=>view({...s,cameraPitch:mix(frame.pitch,p.pitch,t),h:mix(frame.h-6,s.h,t),bank:mix(frame.bank,p.bank,t),yaw:frame.yaw+yawStep*t})
  for(let i=0;i<8;i++){let t=(l+r)/2;if(fits(rotation(pose(t).basis)))l=t;else r=t}
  const held=pose(l)
  rot=rotation(held.basis)
  if(!fits(rot)){rot=rotation(b);p={...frame,fov:p.fov}}
  else p={...held,fov:p.fov}
 }
 if((p.mirror||s.trip||frame.transit)&&!fits(rot))rot=rotation(b)
 // A sudden zoom-out may temporarily exceed the last worker frame.
 // Keep the whole viewport covered until the wider image arrives.
 let m=rot,scale=Math.max(1,wide)*1.003
 buffer.style.transform='matrix3d('+[m[0]*scale,m[1]*scale,0,m[2]*scale/f,m[3]*scale,m[4]*scale,0,m[5]*scale/f,0,0,1,0,m[6]*f,m[7]*f,0,m[8]].join(',')+')'
 return p
}

let budget=1420000
let sentChanges,changeWorker,regionWorker,regionIds=[]
function requestScene(){
 if(!ready||rendering||(s.landed&&!s.walk&&frame?.h===6&&!drag&&performance.now()-renderStart<180))return
 let q={...flightView(),snowState:globalThis.worldClimate?.snowState?.()}
 // Only send completed geographic pages once. Camera frames carry
 // their offsets and weight, never a copy of all the static pixels.
 const pages=alpine.regional?.(q)||[]
 if(regionWorker!==worker){regionWorker=worker;regionIds=[]}
 let published=false
 q.regions=pages.map((page,i)=>{
  if(!page)return null
  const {id,step,dx,dy,weight,color}=page
  if(regionIds[i]!==id){
   worker.postMessage({region:i,color})
   regionIds[i]=id;published=true
  }
  return {step,dx,dy,weight}
 })
 if((q.body||0)===(globalThis.groundId||0)){
  const changes=globalThis.godMode?.surface?.(q)
  if(changes&&(worker!==changeWorker||changes!==sentChanges)){
   published=true
   const prior=worker===changeWorker?sentChanges:null
   worker.postMessage({changes:changes.map(t=>{
    const index=prior?.indexOf(t)??-1
    return index<0?t:index
   })})
   sentChanges=changes;changeWorker=worker
  }
 }else if(sentChanges){published=true;worker.postMessage({changes:[]});sentChanges=null}
 if(!published&&q.mapPose&&scene&&frame?.mapPose===q.mapPose&&frame?.snowState?.join()===q.snowState?.join())return
 let turn=Math.max(Math.abs(s.bank),Math.abs((frame?.pitch??q.pitch)-q.pitch)*12)
 movement=Math.max(movement*.73,turn)
 q.fov*=mix(1.19,1.43,smooth(.02,.46,movement))
 let maxPixels=mix(160000,mobileDisplay?460000:1360000,smooth(25000,185000,q.h))
 let target=mix(maxPixels,Math.min(225000,maxPixels),smooth(.015,.28,movement))
 if(renderMS>39)target*=mix(1,.46,smooth(39,100,renderMS))
 if(s.landed&&!q.mirror)target=s.walk?130000:drag||steering?148000:510000
 if(q.cabin)target=Math.max(target,mobileDisplay?640000:movement>.28?850000:1800000)
 budget=mix(budget,target,target<budget?.96:.18)
 let factor=Math.min(1,Math.sqrt(budget/W/H))
 q.w=Math.ceil(W*factor/16)*16;q.hgt=Math.round(q.w*H/W)
 if(!q.body&&q.h<22000&&alpine.survey)q.survey=alpine.survey(q)
 renderStart=performance.now();rendering=true;worker.postMessage({...q,solar:undefined})
}
// Lens sprites are immutable. Scale their cached pixels rather than building
// new radial gradients in the hot loop, especially on software-only devices.
const sprites=new Map()
function gradient(x,y,rad,stops,ratio=1,rot=0,pen=ctx){
 const key=stops.flat().join(',')
 let image=sprites.get(key)
 if(!image){
  image=document.createElement('canvas')
  let n=rad>225?512:128
  image.width=n;image.height=n
  let c=image.getContext('2d'),g=c.createRadialGradient(n/2,n/2,0,n/2,n/2,n/2)
  for(const [t,color] of stops)g.addColorStop(t,color)
  c.fillStyle=g;c.fillRect(0,0,n,n);sprites.set(key,image)
 }
 pen.save();pen.translate(x,y);pen.rotate(rot)
 pen.drawImage(image,-rad,-rad*ratio,2*rad,2*rad*ratio);pen.restore()
}
function flare(p){
 const [sx,sy,sz]=p.light,edge=Math.sqrt(p.h*(2*R+p.h))/(R+p.h)
 let visible=smooth(-.012,.012,p.sun[2]+edge)*(1-smooth(11000,1900,p.h)*sat(.45+p.weather[0]*1.6+p.weather[1]*.75))
 if(visible<=0||sz<=.01)return
 let f=H/p.fov,x=W*.5+f*sx/sz,y=H*.5-f*sy/sz
 if(x<-.7*f||x>W+.7*f||y<-.7*f||y>H+.7*f)return
 let slope=Math.atan2(p.basis[0][2]-sx*p.sun[2]*sz,p.basis[1][2]-sy*p.sun[2]*sz)
 ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha*=visible*(1-.7*smooth(42000,2000,p.h))
  gradient(x,y,f*.62,[[0,'#fff6c8ed'],[.06,'#ff9131be'],[.19,'#ff78245e'],[.47,'#ff592221'],[1,'#fd4d0800']])
  gradient(x,y,f*.53,[[0,'#ffecdbe0'],[.23,'#ff893fac'],[.6,'#ff66202a'],[1,'#ff351300']],.091,slope)
  gradient(x,y,f*.38,[[0,'#fff6d0ff'],[.07,'#ffde74ec'],[.25,'#ff992b91'],[1,'#ff490000']],.022)
  gradient(x,y,f*.11,[[0,'#ffffffff'],[.15,'#fffbeaef'],[.4,'#ffae54a3'],[1,'#ff611000']])
  gradient(x,y,f*.34,[[0,'#fff5ee96'],[.49,'#ffc16425'],[1,'#ff941200']],.01,-.012)
  for(let i=0;i<15;i++)gradient(x,y,f*(i%3===0?.143:.069),[[0,'#ffdd9166'],[1,'#fc861400']],.016,i*1.97)
  ctx.fillStyle='white';ctx.beginPath();ctx.arc(x,y,f*.015,0,TAU);ctx.fill()
  ctx.globalAlpha=.44*visible
  for(let [d,l,c] of [[.37,.031,'#bf5f343a'],[.52,.015,'#5e59a650'],[1.24,.051,'#558ed223'],[1.68,.095,'#4088ce12']]){
   gradient(x+d*(W/2-x),y+d*(H/2-y),f*l,[[0,c],[.85,c],[1,'#758fff00']])
  }
  ctx.restore()
 }
// Project the same two articulated outlets that are drawn on the hull.
// All lengths are in ship metres, including the distance to the axle.
function plasma(p,pen=ctx,masked=false){
 const pose=p.mountPose,power=p.burn
 if(!pose||!(power>.012)||s.landed||s.walk||p.tune||p.mirror)return
 const {body,center}=pose,pod=globalThis.dropPod?.flying(),axis=pod?mul(body[2],-1):jetAxis(p,body)
 const gain=masked?1:smooth(.84,.22,axis[2])
 if(!gain)return
 pen.save();pen.globalCompositeOperation='lighter'
 for(const [side,at] of pod?dropPod.jets.map((at,i)=>[i,at]):[-1,1].map(side=>[side,[side*1.77,-4.0,.11]])){
  const pivot=add(center,fromBasis(body,at))
  const tip=add(pivot,axis,pod?.1:1.19)
  if(tip[2]<1)continue
  const reach=Math.min(1.8+power*4.9+.09*Math.sin(p.time*31+side),(s.h+2.12)/Math.max(.01,pod?1:Math.sin(p.nozzle)))
  const angle=Math.atan2(-axis[0],-axis[1])
  for(let i=0;i<11;i++){
   const t=i/11,d=add(tip,axis,reach*t)
   if(d[2]<1)break
   const k=H/(p.fov*d[2]),x=W*.5+k*d[0],y=H*.5-k*d[1]
   pen.globalAlpha=gain*(1-t)**1.4*Math.min(1,power*2.6)
   if(!i)gradient(x,y,1.36*k,[[0,'#c5ffffdd'],[.34,'#41ccff97'],[1,'#005bff00']],1,0,pen)
   gradient(x,y,k*(.54+.48*t),[[0,'#a4faff97'],[.36,'#219cfc75'],[1,'#004fff00']],1.28,angle,pen)
   gradient(x,y,k*(.34-.21*t),[[0,'#ffffffee'],[.53,'#97fcffa0'],[1,'#65daff00']],2.06,angle,pen)
  }
 }
 pen.restore()
}
function flightView(){
 if(globalThis.godMode?.camera)return godMode.camera
 if(globalThis.questFilm?.pose)return questFilm.pose
 const vantageView=globalThis.vantage?.view
 if(vantageView){
  const v={...vantageView}
  if(!globalThis.vantage?.opening){globalThis.worldEvents?.kick?.(v);globalThis.crossroads?.kick?.(v)}
  return v
 }
 const survey=typeof earthChart!=='undefined'&&earthChart.camera
 if(survey)return survey
 if(typeof park!=='undefined'&&park.watching){const shot=park.camera();if(shot)return shot}
 if(globalThis.earthStudio?.active&&earthStudio.pose)return {...earthStudio.pose}
 const p=baseView()
 p.shipView=!s.walk&&!s.trip
 globalThis.worldEvents?.kick?.(p)
 globalThis.crossroads?.kick(p)
 alpine.spaceCamera(p)
 if(!p.body&&skyRules.calm&&skyRules.fair&&s.eventStorm?.kind!==9){p.weather=[0,0,0,0];p.fairClouds=true}
 // Override only the camera. The co-op weather clock and storm state keep running.
 if(typeof trials!=='undefined'){
  p.aerial=trials.aerial!==false
  if(trials.noClouds){p.weather=[-1,0,0,0];p.fairClouds=false;p.noClouds=true}
 }
 if(p.body===0&&typeof weatherTime==='function')p.cloudTime=globalThis.atmosphere?.cloudTime?.(s)??weatherTime(s)
 return typeof motionFx!=='undefined'?motionFx.camera(s,p):p
}
function walkingThird(){
 return typeof fieldcraft==='undefined'?s.third:fieldcraft.selectionView?.()??s.third
}
function baseView(){
 if(s.walk||s.trip){
  const p=driveView(s,s.walk?walkingView(s):view(s))
  if(s.walk&&s.scoped&&!s.trip)p.fov/=typeof giants==='undefined'?6:giants.magnification()
  else if(s.walk&&typeof fieldcraft!=='undefined'){
   fieldcraft.buildView?.(p,innerWidth/innerHeight)
   if(p.buildThird!=null)p.fov=1.235*(p.buildThird?1:(s.lens||1)*(p.buildLens||1))*(globalThis.vantage?.lens??1)
  }
  return globalThis.fieldItems?.camera(p)??p
 }
 if(globalThis.shipCabin?.active)return shipCabin.camera(W/H)
 return mountView(flyingView(s),firstPerson,W/H)
}
// One visible, opaque canvas on mobile. Neither the GPU surface nor
// the asynchronous flight renderer can independently flash over the other.
// Keep the last complete frame if a replacement is still being prepared.
function drawMobile(fresh,alpha){
 let p=fresh,orbital=null
 const ground=alpine.present(fresh,alpha)
 if(alpha<1){
  prepareFlight()
  if(gpuRender){
   frame=fresh
   try{
    gpuRender(fresh,W,H,!fresh.tune&&!fresh.mirror&&!fresh.surfaceCrew&&!firstPerson&&!s.walk)
    if(flightGL.isContextLost()||!flightGL.drawingBufferWidth||!flightGL.drawingBufferHeight){
     software().catch(failure);return
    }
    orbital=flightGL.canvas
   }catch(e){console.warn(e);software().catch(failure);return}
  }else{
   requestScene()
   if(scene){
    orbital=scene
    p={...frame,fov:fresh.fov,solar:fresh.solar}
   }else if(fresh.basis)orbital=provisional(fresh)
   else if(alpha>0)alpha=1
   else return
  }
 }
 if(alpha&&!ground)return
 if(!orbital&&!ground)return
 fitDisplay()
 if(orbital){
  if(orbital===scene){
   // Crop worker overscan directly into the same frame as the HUD.
   const w=scene.width,h=scene.height,k=Math.min(1,p.fov/frame.fov)
   ctx.drawImage(scene,w*(1-k)/2,h*(1-k)/2,w*k,h*k,0,0,W,H)
   displayed=scene
   if(p.body!==0){const life=habitat.draw(p,W,H);if(life)ctx.drawImage(life,0,0,W,H)}
  }else ctx.drawImage(orbital,0,0,W,H)
 }
 if(ground){
  ctx.globalAlpha=alpha;ctx.drawImage(ground,0,0,W,H)
  if(fresh.weather[1]>.02){
   ctx.globalAlpha=alpha*.42*fresh.weather[1];ctx.fillStyle='#091320';ctx.fillRect(0,0,W,H)
  }
  ctx.globalAlpha=1
 }
 return alpha?fresh:p
}
// Very small ray-cast surface while maps stream or WebGL recovers.
// Keep current pose, horizon, illumination and input on the same tick.
let previewSky
// Until the globe has its first picture, a plain sky and ground stand in for
// it beneath the surface. Then they fade, so neither the wait nor the arrival
// ever cuts to a flat colour or to black.
let globeSince=0
function horizon(p,alpha){
 if(gpuRender||scene){
  if(!previewSky?.shown)return
  globeSince||=performance.now()
  const left=1-(performance.now()-globeSince)/500
  previewSky.layer.style.opacity=Math.max(0,left)
  if(left<=0){previewSky.layer.hidden=true;previewSky.shown=false}
  return
 }
 globeSince=0
 if(alpha===1)return
 const layer=provisional(p),surface=$('alpine')
 if(surface&&layer.nextSibling!==surface){layer.id='horizon';surface.before(layer)}
 layer.style.opacity=1;layer.hidden=false;previewSky.shown=true
}
// Everything that makes up the picture right now, from the back to the front:
// canvas, opacity, filter, and how far down the screen it starts.
function sceneLayers(){
 const layers=[],alpha=alpine.weight(flightView()),surface=$('alpine')
 if(!mobileDisplay){
  if(alpha<1||alpine.openSky?.(flightView())||alpine.beyond?.(flightView())>0)layers.push([gpuRender?$('gpu'):buffer,1])
  if(previewSky?.shown)layers.push([previewSky.layer,+previewSky.layer.style.opacity])
  if(alpha>0)layers.push([surface,alpha,surface?.style.filter])
 }
 layers.push([canvas,1])
 if(!mobileDisplay&&globalThis.godMode?.active&&!$('divineArms').hidden)layers.push([$('divineArms'),1,'',.22])
 return layers
}
function provisional(p){
 if(!previewSky){
  const layer=document.createElement('canvas');layer.width=224;layer.height=126
  const pen=layer.getContext('2d')
  previewSky={layer,pen,img:pen.createImageData(224,126)}
 }
 const {layer,pen,img}=previewSky,a=img.data
 const [r,u,f]=p.basis,h=Math.max(1,p.h),R0=well(p.body)[0],alt=1+h/R0
 const k=1-1/(alt*alt),sun=p.sun
 // Without air the first picture is a grey world under a black sky.
 const bare=kind(p.body)===1||kind(p.body)===3,fog=bare?0:Math.exp(-h/27000)
 for(let j=0,l=0;j<126;j++){
  const y=(.5-(j+.5)/126)*p.fov
  for(let i=0;i<224;i++,l+=4){
   const x=((i+.5)/224-.5)*p.fov*W/H
   const z=(f[2]+x*r[2]+y*u[2])/Math.sqrt(1+x*x+y*y),disc=z*z-k
   let v=fog*(.42+.38*Math.exp(-Math.abs(z)*7))*smooth(-.2,.12,sun[2])
   if(z<0&&disc>=0){
    const t=alt*(-z-Math.sqrt(disc))/Math.sqrt(1+x*x+y*y)
    const mu=(alt*sun[2]+t*(p.light[2]+x*p.light[0]+y*p.light[1]))
    v=.09+(.6+.28*Math.exp(-disc*19))*smooth(-.09,.3,mu)
   }
   a[l]=4+v*(bare?150:77);a[l+1]=(bare?5:9)+v*(bare?147:165);a[l+2]=(bare?9:19)+v*(bare?141:247);a[l+3]=255
  }
 }
 pen.putImageData(img,0,0)
 return layer
}
// The dominant world layer determines scene FPS during a blend. Repainting
// the HUD or reprojecting a stale orbital bitmap isn't a new world render.
function sceneSource(alpha,before){
 if(alpha>=.5)return alpine.accelerated?'Surface WebGL':'Surface CPU'
 if(gpuRender)return flightGL&&!flightGL.isContextLost()?'Flight WebGL':null
 if(!scene)return alpha>0?(alpine.accelerated?'Surface WebGL':'Surface CPU'):'Preview'
 return displayed!==before?'Flight worker':null
}
function shipShadow(p,x,y){
 const center=p.mountPose?fromBasis(p.basis,p.mountPose.center):[x,y]
 const [u,v,z]=toBasis(p.basis,[center[0],center[1],-p.h])
 if(z<=1.4)return
 const k=H/(p.fov*z)
 ctx.save();ctx.globalAlpha=1-smooth(2,32,p.clearance||0)
 gradient(W*.5+u*k,H*.5-v*k,k*7,[[0,'#100d18ba'],[1,'#00000000']],Math.max(.05,Math.min(1,p.h/z)))
 ctx.restore()
}
// Composite the full wake against the same projected skin and feet as
// the surface renderer. Never read the WebGL framebuffer back to the CPU.
let washLayer,washCutout,washPixels
function landingWake(p){
 if(!solid(s.body)||s.walk||s.trip||s.h>38||p.tune||p.mirror||globalThis.earthStudio?.active)return
 if(s.landed&&!(s.time-s.touchTime<4.6))return
 const m=alpine.hydro()
 if(!p.mountPose||!m?.washMask)return landingDust(p,ctx)
 if(!washLayer){
  washLayer=document.createElement('canvas')
  washCutout=document.createElement('canvas')
  washCutout.width=896;washCutout.height=576
 }
 const scale=Math.min(1,1280/W,900/H)
 const w=Math.round(scale*W),h=Math.round(scale*H)
 if(washLayer.width!==w||washLayer.height!==h){washLayer.width=w;washLayer.height=h}
 const layer=washLayer.getContext('2d')
 layer.setTransform(w/W,0,0,h/H,0,0);layer.clearRect(0,0,W,H)
 landingDust(p,layer);plasma(p,layer,true)
 if(washPixels?.data.buffer!==m.memory.buffer)
  washPixels=new ImageData(new Uint8ClampedArray(m.memory.buffer,m.washMask(),896*576*4),896,576)
 washCutout.getContext('2d').putImageData(washPixels,0,0)
 layer.save();layer.globalCompositeOperation='destination-out'
 layer.drawImage(washCutout,0,0,W,H)
 layer.restore()
 ctx.drawImage(washLayer,0,0,W,H)
}
// Dust stays in ground coordinates while the pilot orbits the hull.
// Two cached sprites for the low dust sheet and the lighter rolling plume.
let dustCloud,vapourCloud,dustKind=0
function jetAxis(p,body){
 const angle=p.nozzle??Math.PI/2
 return add(mul(body[1],-Math.cos(angle)),body[2],-Math.sin(angle))
}
// Sand, regolith and ice are lit by the local sun. Airless worlds throw
// a low fan of individual grains in longer arcs instead of billowing smoke.
const soils={
 0:['#edcea0','#c49c73','#fff3dd','#d6c9b7'],
 1:['#d8deeb','#808c9f','#ecf0fb','#bfc9d2'],
 2:['#ffc083','#df602e','#ffddac','#f38b53'],
 3:['#d4bda4','#907359','#ece1c6','#c3a487'],
 4:['#ffce68','#b67630','#fff7bc','#e8ac51'],
 5:['#f7cfab','#c98b67','#fff3dd','#e0a778'],
 6:['#ffe6a3','#d8a06f','#fff6cd','#e8b479'],
 7:['#baf6ff','#69b8d6','#edfcff','#98c8e2'],
 8:['#96b7ff','#476ba4','#ebf8ff','#84a8e5'],
 10:['#d0a4ff','#8656b3','#fff1ff','#d7bcfc'],
 11:['#dece8d','#9b8657','#ffefc7','#e9dabc'],
 12:['#ffa492','#b45364','#ffd7ba','#eeaf98'],
 13:['#bbdcff','#6492d8','#ffffff','#c7eaff']
}
function landingDust(p,pen=ctx){
 if(!solid(s.body)||s.walk||s.trip||s.h>22||p.tune||p.mirror||globalThis.earthStudio?.active)return
 const id=kind(s.body),airless=id===1||id===3
 const fall=Math.max(.82,Math.min(1.86,Math.sqrt((globalThis.builtWorld?9.8203:localGravity(0))/localGravity(s.body))))
 const age=s.landed?(s.time-s.touchTime)/fall:0
 if(s.landed&&!(age>=0&&age<2.45))return
 const m=id===0?alpine.hydro():null
 if(!id&&!m)return
 const [x,y]=m?alpine.local(s):[0,0],z=alpine.height(s)
 const axis=p.mountPose?fromBasis(p.basis,jetAxis(p,p.mountPose.body)):[0,0,-1]
 const wash=s.landed||s.burn==null?1:smooth(.09,.76,-axis[2])*sat(s.burn*3.8)
 const power=wash*(1-smooth(2,22,s.h))*(1-smooth(.14,2.45,age))*(1-.86*sat(p.weather[1]))
 if(power<.01||m&&m.waterDepth(x,y)>.06)return
 const soil=soils[id]
 if(!dustCloud||dustKind!==id){
  dustKind=id
  function cloud(col,edge){
   const sprite=document.createElement('canvas');sprite.width=sprite.height=96
   const a=sprite.getContext('2d'),g=a.createRadialGradient(48,48,0,48,48,48)
   g.addColorStop(0,col);g.addColorStop(.42,edge+'99');g.addColorStop(1,edge+'00')
   a.fillStyle=g;a.fillRect(0,0,96,96)
   return sprite
  }
  dustCloud=cloud(soil[0],soil[1])
  vapourCloud=cloud(soil[2],soil[3])
 }
 const f=H/p.fov,pose=p.mountPose,eye=pose?fromBasis(p.basis,pose.center):[0,0,0]
 const light=.7+.3*smooth(-.15,.34,p.sun[2])
 // In ground coordinates the two thruster streams hit below their
 // own nozzles. Allow each one to expand and roll away on touchdown.
 const time=s.time/fall-age,heading=s.attitude?.yaw??s.yaw
 const side=pose?fromBasis(p.basis,pose.body[0]):[Math.cos(heading),-Math.sin(heading)]
 const forward=pose?fromBasis(p.basis,pose.body[1]):[Math.sin(heading),Math.cos(heading)]
 const throwM=s.landed?0:Math.min(15,(s.h+2.8)/Math.max(.1,-axis[2]))
 const sources=[-1,1].map(k=>[0,1].map(j=>k*1.77*side[j]-4.0*forward[j]+axis[j]*throwM))
 pen.save();pen.fillStyle=soil[0]
 for(let i=0;i<(s.landed?168:128);i++){
  const burst=i>=128,grit=!burst&&(airless?i%3!==0:i%5===0),smoke=!airless&&!grit&&!burst&&i%3===0
  const phase=burst?age/2.45:(time*(.52+.033*(i%9))+i*.6180339)%1
  const a=i*2.3999632,drift=age*(burst?5.8:2.7)/(1+.49*age)
  const dist=(burst?2.1+(i%4)*.43:1.6+phase*(7.6+i%7))+drift
  const nozzle=sources[i%2],spread=dist*(.77+.22*phase)
  const dx=nozzle[0]+spread*Math.cos(a)+phase*phase*1.13,dy=nozzle[1]+spread*Math.sin(a)
  const dz=(m?m.terrainLevel(x+dx,y+dy):alpine.height(s,dx,dy))-z
  if(Math.abs(dz)>4||m&&m.waterDepth(x+dx,y+dy)>.04)continue
  const curl=grit?4*phase*(1-phase)*fall:Math.sin(Math.PI*phase)
  const lift=.13+(grit?.96:smoke?1.16+.23*(i%6):.22+.09*(i%6))*curl+(grit||airless?0:age*(smoke?.82:.35))
  const [u,v,d]=toBasis(p.basis,[eye[0]+dx,eye[1]+dy,dz+lift-p.h])
  if(d<1.4||Math.abs(u)>d*(W/f*.5+.62)||Math.abs(v)>d*1.15)continue
  const k=f/d,cx=W*.5+k*u,cy=H*.5-k*v
  const open=.98+phase*3.1+age*.62
  const fade=power*light*(burst?smooth(0,.07,age):smooth(0,.14,phase))*(grit?1-smooth(.32,1,phase):matter.gas.seen(7,.98,open,1-phase**3))
  if(grit){
   pen.globalAlpha=.85*fade*(1-smooth(0,.44,age));pen.fillRect(cx,cy,Math.max(1,k*.041),Math.max(1,k*.028))
  }else{
   const r=k*open,ry=r*(airless?.16:smoke?.65:burst?.31:.36)
   // Ground contact stays low. Smaller wisps roll over the leading edge.
   if(smoke){
    const turn=phase*5+i+age*1.7
    pen.globalAlpha=.4*fade
    pen.drawImage(vapourCloud,cx+r*(.52*Math.cos(turn)-.6),cy-ry*(1.34+.47*Math.sin(turn)),1.2*r,1.25*ry)
   }
   pen.globalAlpha=(burst?.69:smoke?.58:.61)*fade
   pen.drawImage(smoke?vapourCloud:dustCloud,cx-r,cy-ry,2*r,2*ry)
  }
 }
 pen.restore()
}
// Animate the wind at the edges of the view. Keep the reticle clear
// and use the actual descent speed, so braking fades the streaks.
function wingWind(p){
 if(!s.walk||!s.wings||s.riding||s.swim||p.mirror||p.mapPose||p.godSurvey||typeof motionFx!=='undefined'&&motionFx.steady)return
 const pressure=smooth(.0001,.35,airDensity({body:s.body,h:s.jump,trip:s.trip}))
 if(!pressure)return
 const dive=smooth(8,185,-(s.jv||0)),hover=(1-smooth(2,14,s.v))*smooth(0,2,s.jump)
 if(!dive&&!hover)return
 ctx.save()
 ctx.lineCap='round'
 ctx.strokeStyle='#d5faff'
 const time=s.time
 for(let i=0;i<36;i++){
  const seed=i*.618034%1,k=i%2?1:-1
  const phase=(time*(.58+seed*.5)+i*.379)%1
  const fade=Math.sin(Math.PI*phase)
  ctx.globalAlpha=pressure*fade*(.13*hover+.38*dive)
  ctx.lineWidth=H*(.0008+.0012*seed)
  const x=W*(.5+k*(.26+.24*seed+.043*Math.sin(4*phase+i)))
  const y=H*(1.13-1.29*phase)
  const length=H*(.045+.18*dive)*(.55+seed)
  ctx.beginPath()
  ctx.moveTo(x,y)
  ctx.quadraticCurveTo(x+k*length*.08,y+length*.5,x+k*length*(.22-.29*dive),y+length)
  ctx.stroke()
 }
 ctx.restore()
}
// The last view that was drawn, with the step back that the third-person
// camera took from the player's eye.
let drawnView=null
function draw(){
 const fresh=drawnView=flightView(),alpha=alpine.weight(fresh),before=displayed
 let p=fresh
 if(fresh.crust===1&&fresh.body!==1){
  fitDisplay()
  alpine.present(fresh,0)
  ctx.clearRect(0,0,W,H)
 }else if(mobileDisplay){
  if(fresh.body!==0&&!skyImage.src){habitat.background();skyImage.src='compact/galaxy.webp'}
  p=drawMobile(fresh,alpha)
  if(!p)return
 }else{
  fitDisplay()
  ctx.clearRect(0,0,W,H)
  alpine.present(fresh,alpha)
  horizon(fresh,alpha)
  if(gpuRender){
   frame=fresh
   if(alpha<1||alpine.openSky?.(fresh)||alpine.beyond?.(fresh)>0)gpuRender(frame,W,H,!fresh.mirror&&!fresh.surfaceCrew&&!firstPerson&&!s.walk)
  }else{
   if(alpha<1)requestScene()
   if(alpha<1&&scene){
    const old=displaySoftware()
    if(!alpha)p=old
    if(p.body!==0){
     const life=habitat.draw(p,W,H)
     if(life)ctx.drawImage(life,0,0,W,H)
    }
   }
  }
 }
 if(typeof costScope!=='undefined'&&costScope.on){
  const warm=!gpuRender&&!scene
  costScope.landing(fresh,alpha,gpuRender?'GL':warm?'Preview':'CPU',!gpuRender&&scene?frame?.h:null)
 }
 if(!gpuRender)globalThis.atmosphere?.airborne?.(ctx,p,W,H,alpha)
 if((fresh.body||0)===(globalThis.groundId||0)&&globalThis.godMode?.active)globalThis.godMode?.overlay(fresh,alpha)
 if(fresh.pinFlight){globalThis.fieldPhone?.draw(ctx,fresh,W,H,alpha);globalThis.eventViewer?.draw(fresh);return sceneSource(alpha,before)}
 if(fresh.surfaceCrew)alpine.surfaceCrew(fresh)
 landingWake(fresh)
 globalThis.worldEvents?.exposure?.(fresh)
 globalThis.instruments?.begin()
 forge.draw(fresh);flightDeck.draw(fresh)
 alpine.bootGrains?.(fresh)
 if(s.body!==9&&s.body<100&&!s.trip&&alpha<1){ctx.save();ctx.globalAlpha=1-alpha;flare(p);ctx.restore()}
 alpine.suitLayer(fresh,alpha,ctx,W,H)
 // A photo keeps the scene and the weather, without labels or the HUD.
 if(globalThis.pocketPhone?.shooting){
  globalThis.breeze?.draw(p,ctx,W,H);precipitation(ctx,p,W,H,s.v);globalThis.atmosphere?.lens?.(ctx,p,W,H)
  return sceneSource(alpha,before)
 }
 skyTargets(p)
 if(!hidden&&fresh.street){
  const [e,n,z,a,b]=fresh.street,at=pointInView(fresh,e,n,z)
  if(at&&at[0]>0&&at[0]<W&&at[1]>0&&at[1]<H)tag(at[0],at[1],a+'  ×  '+b,'#c1ffec')
 }
 if(s.walk)craftOnFoot(fresh.surfaceCrew?fresh:p)
 crewMotion.record(fresh,alpine.takeBody())
 drawPeers(p)
 companions.draw(p);wildlifeTrail.draw(p)
 globalThis.fieldCheck?.draw(p)
 globalThis.worldEvents?.guide?.(p)
 if(typeof trail!=='undefined')trail.draw(p)
 globalThis.fieldGuide?.frame?.(p)
 globalThis.marksman?.draw(p);globalThis.games?.marks(p);globalThis.recipePin?.frame(p);globalThis.waymarks?.draw(p)
 if(typeof giants!=='undefined')giants.draw(p)
 speedFX(p)
 if(!s.trip&&!s.walk)entry(p)
 if(!firstPerson&&!s.walk){
  if(!gpuRender&&alpha<1&&!fresh.surfaceCrew){
   if(!ship){ship=new Image();ship.src='ship.png';parked=new Image();parked.src='parked.png'}
   if(ship.naturalWidth&&parked.naturalWidth){
    ctx.save();ctx.globalAlpha=1-alpha;jet(fresh.buffet);ctx.restore()
   }
  }
  if(s.h>38&&(gpuRender||alpha||fresh.surfaceCrew))plasma(fresh)
 }
 wingWind(p)
 globalThis.breeze?.draw(p,ctx,W,H)
 precipitation(ctx,p,W,H,s.v)
 globalThis.atmosphere?.lens?.(ctx,p,W,H)
 if(s.walk&&typeof fieldcraft!=='undefined')fieldcraft.drawBuild?.(fresh)
 globalThis.instruments?.draw(fresh)
 if(fresh.cabin)shipCabin.draw(ctx,fresh,W,H)
 compass()
 if(s.skydive)dropHUD(fresh)
 if(s.pod)dropPod.mark(fresh)
 globalThis.fieldPhone?.draw(ctx,p,W,H,alpha)
 globalThis.eventViewer?.draw(p)
 globalThis.pocketPhone?.display(alpha)
 if(typeof trail!=='undefined')trail.toolBadge?.()
 return sceneSource(alpha,before)
}
// The shock layer in front of the pod's shield, and its wake.
function podWake({body,center},wind,p){
 const glow=Math.max(s.glowL,s.glowR),spot=(at,size,alpha,stops,ratio)=>{
  if(at[2]<1)return
  const f=H/(p.fov*at[2])
  ctx.globalAlpha=alpha
  gradient(W/2+at[0]*f,H/2-at[1]*f,size*f,stops,ratio)
 }
 const under=add(center,body[2],-.75)
 spot(add(under,wind,1.1),4.6,.62*glow,[[0,'#ffe2aaeb'],[.31,'#ff81317a'],[1,'#ff470500']])
 for(let i=0;i<34;i++){
  const phase=(s.time*(1.7+.13*(i%5))+i*.618)%1,a=i*2.39996,r=phase*13
  const rim=fromBasis(body,[2.75*Math.sin(a),2.75*Math.cos(a),-.3])
  spot(add(add(center,rim,1+.05*r),wind,-r),1.1+.09*r,.3*glow*Math.sin(phase*Math.PI),[[0,'#ffaf65cf'],[1,'#ff550500']],1.3)
 }
}
function entry(p){
 if(!(s.gas>.001)||p.mirror)return
 ctx.save()
 ctx.globalCompositeOperation='lighter'
 const pose=p.mountPose
 if(!pose){
  // Peripheral light through the canopy. Never paint a third-person
  // silhouette on the cockpit glass.
  for(const k of [-1,1]){
   ctx.globalAlpha=(k<0?s.glowL:s.glowR)*.23
   gradient(k<0?0:W,H*.68,Math.min(H,.5*W),[[0,'#ffa061a3'],[.5,'#f3672530'],[1,'#f5601b00']],1.8)
  }
 }else{
  const point=(x,y,z)=>{
   const a=add(fromBasis(pose.body,[x,y,z]),pose.center)
   const f=H/(p.fov*Math.max(1,a[2]))
   return [W*.5+a[0]*f,H*.5-a[1]*f,f]
  }
  // Camera-space projection of a short luminous shock layer. The wake
  // convects opposite the actual velocity, including sideslip.
  const up=unit(s.pos),wind=toBasis(p.basis,toBasis(enu(up),unit(s.vel)))
  if(globalThis.dropPod?.flying()){podWake(pose,wind,p);ctx.restore();return}
  for(const k of [-1,1]){
   const glow=k<0?s.glowL:s.glowR
   if(glow<.001)continue
   const points=[[5.55,-1.58],[6.27,-2.1],[7.02,-2.78]]
   for(let i=1;i<points.length;i++){
    const [x,y,f]=point(k*points[i-1][0],points[i-1][1],.15)
    const [u,v]=point(k*points[i][0],points[i][1],.15)
    const l=Math.hypot(u-x,v-y),a=Math.atan2(v-y,u-x)
    ctx.globalAlpha=glow*.52
    gradient((x+u)/2,(y+v)/2,l*.91,[[0,'#ffe2aaeb'],[.31,'#ff81317a'],[1,'#ff470500']],Math.min(1,1.36*f/Math.max(1,l)),a)
    ctx.globalAlpha=glow*.79
    gradient((x+u)/2,(y+v)/2,l*.81,[[0,'#fff6cfef'],[.43,'#ffa7549d'],[1,'#ff844800']],Math.min(.34,.19*f/Math.max(1,l)),a)
   }
   for(let i=0;i<19;i++){
    let phase=(s.time*(1.8+.12*(i%5))+i*.618)%1
    const w=5.6+1.36*((i*.732)%1),r=phase*7
    let pos=add(add(fromBasis(pose.body,[k*(w+.137*r),3.35-w*.86,.27+.093*r]),pose.center),wind,-r)
    if(pos[2]<1)continue
    const f=H/(p.fov*pos[2])
    ctx.globalAlpha=.17*glow*Math.sin(phase*Math.PI)
    gradient(W/2+pos[0]*f,H/2-pos[1]*f,f*.72,[[0,'#ffaf65cf'],[1,'#ff550500']],1.5)
   }
  }
 }
 ctx.restore()
}
function jet(buffet){
 const near=smooth(72,12,s.h),l=smooth(0,10,s.h),wide=smooth(180000,4900000,s.h)
 let power=Math.max(0,s.thrust)*l
 let size=Math.min(W*.63,H*.584)*28/chaseDistance(s)*(1-power*.13)*(1-.62*wide),bank=s.bank*(1-near)
 let cx=W*.5+bank*size*.077,cy=H*mix(.664+.148*wide,.575,near)+l*size*.038*s.pitch*(1-near)
 // The sprite spans the same 14 m as the 3-D hull.
 if(buffet){cx+=size*buffet.right/14;cy-=size*buffet.rise/14}
 ctx.save();ctx.translate(cx,cy);ctx.rotate(.47*bank+(buffet?.roll||0))
 ctx.scale(size/720,size/720)
 if(s.h<34){
  ctx.globalAlpha=smooth(34,0,s.h)/(1+s.h*.23)
  gradient(0,85+s.h*34,324,[[0,'#01030eff'],[.7,'#02031383'],[1,'#02031300']],.23)
  ctx.globalAlpha=smooth(1.7,0,s.h)
  for(let k of [-1,1])gradient(k*120,111+s.h*34,43,[[0,'#01030efa'],[1,'#02031300']],.3)
 }
 if(globalThis.dropPod?.flying()){dropPod.sketch(ctx);ctx.restore();return}
 ctx.globalAlpha=1-near
 ctx.drawImage(ship,-360,-168.75,720,337.5)
 if(near){ctx.globalAlpha=near;ctx.drawImage(parked,-360,-168.75,720,337.5)}
 if(!s.burn||l===0){ctx.restore();return}
 ctx.globalCompositeOperation='lighter'
 for(let k of [-1,1]){
  let x=k*86,y=54+40*Math.sin(s.nozzle||0),amount=l*sat(2.6*s.burn),len=(1+s.burn*1.6)*(.94+Math.sin(s.time*23)*.06)
  ctx.globalAlpha=Math.min(1,amount)
  gradient(x,y,98,[[0,'#c6ffffef'],[.21,'#41ccfff4'],[.45,'#008dff9c'],[1,'#005bff00']])
  gradient(x,y,163,[[0,'#68dafff1'],[.37,'#25baff6c'],[1,'#004fff00']],.025)
  gradient(x,y+21*len,27,[[0,'#99eeffba'],[.4,'#18acff97'],[1,'#005bff00']],2*len,-k*.1)
  gradient(x,y+44*len,15,[[0,'#8ffbff63'],[1,'#132cff00']],3.3*len,-k*.13)
  gradient(k*338,55,23,[[0,'#ff7c55ab'],[.3,'#ff38066b'],[1,'#f2160000']])
 }
 ctx.restore()
}
let compassHeading,compassSize
function compass(){
 let c=$('compass'),ink=c.getContext('2d'),w=c.width/2,hd=((s.yaw+(s.walk?0:s.orbitYaw||0))/RAD%360+360)%360
 const marks=globalThis.waymarks?.ticks()||[],key=hd+marks.map(m=>'/'+m.color+Math.round(m.turn*400)).join('')
 if(key===compassHeading&&w===compassSize)return
 compassHeading=key;compassSize=w
 ink.setTransform(2,0,0,2,0,0);ink.clearRect(0,0,w,58);ink.textAlign='center'
 let step=w/102
 for(let i=Math.floor((hd-54)/5)*5;i<=hd+54;i+=5){
  let x=w*.5+(i-hd)*step,a=(i+360)%360
  ink.fillStyle=i%15===0?'#f4fbffe6':'#cfdefc8a'
  ink.fillRect(x,31,i%15===0?1.5:1,i%15===0?10:5)
  if(i%30===0){
   ink.font=i%90===0?'16px Space':'13px Mono'
   ink.fillStyle='#fafcff'
   ink.fillText(['N','E','S','W'][a/90]||String(a).padStart(3,'0'),x,22)
  }
 }
 for(const m of marks){
  const off=((m.turn/RAD-hd)%360+540)%360-180
  if(Math.abs(off)>50)continue
  const x=w*.5+off*step
  ink.fillStyle=m.color;ink.beginPath();ink.moveTo(x-5,45);ink.lineTo(x,38);ink.lineTo(x+5,45);ink.lineTo(x,52);ink.fill()
 }
 ink.fillStyle='#83eaff';ink.beginPath();ink.moveTo(w*.5-4,52);ink.lineTo(w*.5,45);ink.lineTo(w*.5+4,52);ink.fill()
}
let noticeState=null
function clearNotice(){
 clearTimeout(toastTimer);noticeState=null
 $('note').style.opacity=0;$('note').textContent=''
}
function notify(text,type=''){
 clearNotice()
 if(globalThis.phoneScreen?.on&&!pad.using&&!(text=phoneScreen.words(text)))return
 const note=$('note')
 if(type)$('lensValue').hidden=true
 note.textContent=text;note.dataset.kind=type;note.style.opacity=1
 if(type)noticeState={type,actor:s,walk:s.walk,home:!!s.homing,auto:s.auto,lat:s.lat,lon:s.lon,h:s.h}
 toastTimer=setTimeout(clearNotice,type==='warning'?11000:type?4900:2900)
}
function checkNotice(){
 const a=noticeState
 if(a&&(a.actor!==s||a.walk!==s.walk||a.home!==!!s.homing||a.auto!==s.auto||s.trip||
  a.type==='warning'&&(s.launch||Math.abs(s.h-a.h)>1||surfaceDelta(s,a.lat,a.lon)[2]>2)))clearNotice()
}
const decimal=new Intl.NumberFormat('en-US',{minimumFractionDigits:1,maximumFractionDigits:1}),integer=new Intl.NumberFormat('en-US',{maximumFractionDigits:0})
function duration(t){return Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')}
function driveStatus(q){
 if(q.boostTime)return q.extraDrive?'BOOST +':'BOOST'
 if(q.hold)return 'POWERED HOLD · 0 RELEASE'
 return q.free&&!q.flare&&q.v>1?'Coasting · 0 Hold':''
}
function displays(){
 checkNotice()
 globalThis.speedometer?.update(s)
 earthChart.update()
 if(typeof skyTime!=='undefined'){
  const speed=Math.round(skyTime.speed*(sharedWeather?1:rate(s))*10)/10,stamp=new Date(skyTime.utc).toISOString().slice(11,16)+' UTC · '+(speed?speed+'×':'Hold')
  if($('utcStamp').textContent!==stamp)$('utcStamp').textContent=stamp
  const local=$('worldStamp')
  if(local&&globalThis.garden){
   const label=garden.stamp
   if(local.textContent!==label)local.textContent=label
  }
 }
 let m=s.h<1000
 $('height').textContent=m?(s.h>0&&s.h<15?decimal:integer).format(s.h):decimal.format(s.h/1000);$('hu').textContent=m?'m':'km'
 const km=!s.walk&&s.v>=1000,readSpeed=km?s.v/1000:s.v
 $('speed').textContent=(readSpeed>0&&readSpeed<10?decimal:integer).format(readSpeed)
 $('speedUnit').textContent=km?'km/s':'m/s'
 $('hs').style.setProperty('--level',sat(Math.log(1+s.h/12000)/Math.log(201))*100+'%')
 $('ss').style.setProperty('--level',sat(s.v/17714)*100+'%')
 $('auto').classList.toggle('active',s.auto||s.launch)
 document.body.classList.toggle('parked',s.landed)
 document.body.classList.toggle('guiding',s.auto)
 $('autoText').textContent=s.landed?'Take off':s.launch?'Fly manually':s.auto?'Abort landing':s.body===0&&s.h<400?'Safe land in place':'Land on '+titleOf(s.body)
 $('fast').hidden=!s.auto||s.h<=35
 landingSpeed.update()
 $('fastText').textContent=s.fast?'Real time':'Fast-forward'
 const coord=(v,a,b)=>Math.abs(v/RAD).toFixed(3)+'°'+(v>=0?a:b)
 const site=coord(s.lat,'N','S')+'  '+coord(s.lon,'E','W')
 const speed=rate(s)>1?' · '+rate(s).toFixed(rate(s)<10?1:0)+'×':''
 const plan=s.landingPlan
 const phase=plan&&plan.t<plan.climb?'CLEARING OBSTACLE':plan&&plan.t<plan.climb+plan.travel?'PAD · '+Math.round(surfaceDelta(s,plan.toLat,plan.toLon)[2])+' m':s.h<35?'GEAR DOWN':s.h<1500?'FINAL APPROACH':s.h<100000?(s.columnTarget?'LAND BELOW':'ENTRY'):'DESCENT'
 $('route').textContent=s.landed?'':s.launch?(START-s.h<13000?'BRAKING · '+integer.format(Math.ceil(START-s.h))+' m TO ORBIT':s.h<12500?'CLIMB · '+integer.format(s.h)+' m':'TO ORBIT  ·  '+Math.floor(s.h/START*100)+'%'):s.coast?(solid(s.body)?'ORBIT · 8 DEORBIT':'ORBIT'):!s.auto&&s.free?(dot(s.vel,s.pos)>0?'COASTING ↑':'FREE FALL ↓')+'  ·  0 HOLD':s.auto?phase+'  '+duration(s.elapsed)+speed:driveStatus(s)
 if(s.free&&!s.landed&&!s.auto&&!s.launch&&!s.trip&&!s.homing&&!s.coast){
  const speed=dot(unit(s.pos),s.vel)
  $('route').textContent=(speed>0?'↑ ':'↓ ')+Math.abs(speed).toFixed(1)+' m/s  ·  '+localGravity(s.body,s.h).toFixed(2)+' m/s²  ·  '+(s.fallFast?Math.round(rate(s))+'×':s.h>20000?'8 Fast':'0 Hold')
 }
 if(s.flare)$('route').textContent='LANDING BURN  ·  '+Math.max(0,-dot(unit(s.pos),s.vel)).toFixed(1)+' m/s ↓'
 if(!s.landed&&!s.walk&&!s.trip&&!s.homing&&!s.launch&&!s.auto&&!s.coast&&!s.free&&s.h>80){
  const descent=-dot(unit(s.pos),s.vel)
  if(descent>3){
   const label=s.h>120000?'APPROACH':s.h>12000?'ENTRY':s.h>1400?'DESCENT':'FINAL'
   const speed=descent>1000?(descent/1000).toFixed(1)+' km/s':Math.round(descent)+' m/s'
   $('route').textContent=label+'  ·  ↓ '+speed+'  ·  0 Hold'
  }
 }
 if(s.course)$('route').textContent=pad.using?'COURSE LOCK · R3 Release':'COURSE LOCK · ` Release'
 else if(s.freeLook&&!s.landed&&!s.auto&&!s.homing&&!s.launch&&!s.coast)$('route').textContent='FREE LOOK · Middle-click to center'
 if(s.duskCruise)$('route').textContent='WEST · SOLAR CRUISE   F4'
 if(s.scenic)$('route').textContent='FLYING ITSELF'
 if(s.pod){const text=dropPod.status(s);if(text)$('route').textContent=text}
 expeditionHUD()
 if(globalThis.shipCabin?.active)$('route').textContent=shipCabin.status
 if(typeof playMenu!=='undefined')playMenu.hud()

}
function shiftPress(k,now){
 if(k!=='ShiftLeft'&&k!=='ShiftRight'||keys.ShiftLeft||keys.ShiftRight)return
 const elapsed=now-(keys.shiftTap??-Infinity)
 keys.quick=elapsed>0&&elapsed<=330
 keys.shiftTap=keys.quick?undefined:now
}
function navInput(){
 const move=walkInput()
 if(s.walk)return move
 return {level:flightDeck.settings.level,forward:keys.both?1:move.forward,side:move.side,turn:move.look,pitch:move.vertical,
  lift:Number(!!keys.Space)-Number(!!(keys.KeyC||keys.KeyX)),boost:move.boost,quick:move.quick}
}
// The camera stores a relative pose. It never supplies a heading to the
// flight integrator, including on the frame that releases free look.
function panShip(q,x,y){
 q.freeLook=true
 const yaw=(q.orbitYaw||0)+x
 q.orbitYaw=Math.atan2(Math.sin(yaw),Math.cos(yaw))
 const base=q.landingEye??(q.pitch+(q.lookTilt||0))
 q.orbitPitch=Math.max(-1.565-base,Math.min(1.565-base,(q.orbitPitch||0)+y))
}
function courseInput(q,c,dt){
 if(q.walk||q.trip||q.homing||q.launch||q.landed||q.auto||q.coast||q.duskCruise||q.h<25){
  if(q.course)q.course=q.freeLook=false
  if(q.walk||q.trip||q.homing){q.freeLook=false;q.orbitYaw=q.orbitPitch=0;return}
 }
 if(q.landed||q.auto||q.scenic){
  if(c.turn||c.pitch)panShip(q,c.turn*dt*2.43,c.pitch*dt*1.65)
  c.turn=c.pitch=0
 }else if(q.course){
  if(c.forward<-.05||Math.abs(c.side)>.08||Math.abs(c.lift)>.08){
   q.course=q.freeLook=false
  }else{
   if(c.turn||c.pitch)panShip(q,c.turn*dt*2.43,c.pitch*dt*1.65)
   c.turn=c.pitch=0;c.forward=1
  }
 }else if(c.turn||c.pitch)q.freeLook=false
 if(!q.freeLook&&!q.auto){
  const d=Math.exp(-Math.min(dt,.15)*9)
  q.orbitYaw=(q.orbitYaw||0)*d;q.orbitPitch=(q.orbitPitch||0)*d
  if(Math.abs(q.orbitYaw)+Math.abs(q.orbitPitch)<.0001)q.orbitYaw=q.orbitPitch=0
 }
}
function toggleCourse(){
 if(s.course){s.course=s.freeLook=false;notify('Course released · Manual flight');return}
 if(s.walk||s.landed||s.homing||s.auto||s.trip||s.launch||s.coast||s.h<30||s.duskCruise)
  return notify('Fly manually above 30 m to hold a course')
 manual()
 s.course=true;s.aimed=true;s.hold=false;s.riseTo=0
 notify(pad.using?'Course locked · Right stick looks · R3 releases':'Course locked · Left-drag to look · ` releases')
}
function flightKey(key){
 // Shift modifies the next command. Alone it must not disengage an orbit.
 if(globalThis.shipCabin?.active||key==='ShiftLeft'||key==='ShiftRight')return
 if(s.trip||s.walk||s.homing)return
 if(s.landed){
  if(!['Space','KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE'].includes(key))return
  if(liftOff(s)===false)return
  displays()
 }
 manual()
}
function recenter(){
 if(s.walk||s.trip)return
 s.landingEye=undefined
 if(s.freeLook||s.course){s.freeLook=false;return}
 manual()
 s.aimed=true;s.pitch=s.h>100000?Math.PI/2:0;s.orbitYaw=s.orbitPitch=0
}

let lastHUD=0,staticMap=false
// Preserve short taps even when the software renderer is busy for the
// entire press. Split the next step, never add extra simulation time.
let flightTap=null,footTap=null
// A display callback can be late even when simulation work is inexpensive.
// A real control event may submit ONE early frame per stalled RAF interval.
// Never spin a second loop or count that submission as an extra display frame.
let wakeTimer=0,submitted=false,extraWork=0,earlyScene=null
function wakeForControl(event){
 if(wakeTimer||submitted||!started||paused||panel||document.hidden||event.repeat)return
 if(event.type==='pointermove'&&!drag&&!document.pointerLockElement&&!event.buttons)return
 const since=lastTime
 wakeTimer=setTimeout(()=>{
  wakeTimer=0
  const now=performance.now()
  if(submitted||paused||panel||document.hidden||lastTime!==since||now-lastTime<33)return
  submitted=true
  tick(now,true)
 },Math.max(0,35-(performance.now()-lastTime)))
}
for(const type of ['keydown','keyup','pointerdown','pointermove','wheel','touchmove']){
 window.addEventListener(type,wakeForControl,{capture:true,passive:true})
}
// A controller raises no events, so nothing hears it between two slow frames.
// Listen there: a short tap is kept for the next frame, and a press may ask
// for one early, like a key. At a normal frame rate this never runs.
let padTimer=0
function watchPad(){
 padTimer=0
 if(paused||panel||document.hidden||performance.now()-lastTime>400)return
 if(pad.sense())wakeForControl({type:'gamepad'})
 padTimer=setTimeout(watchPad,6)
}
function loop(timestamp){
 if(wakeTimer){clearTimeout(wakeTimer);wakeTimer=0}
 if(padTimer)clearTimeout(padTimer)
 padTimer=pad.using?setTimeout(watchPad,22):0
 const submittedEarly=submitted
 submitted=false
 // A mistake in one frame is reported, and must not stop all the next ones.
 try{
  if(timestamp>lastTime)tick(timestamp)
  else if(submittedEarly&&!paused)reportFrame(null,0)
 }finally{requestAnimationFrame(loop)}
}
// Read the monotonic clock after drawing. RAF timestamps can predate a
// long task in this very frame. Coalesce an early input draw and the
// scheduled draw into at most one update per browser display opportunity.
function reportFrame(source,elapsed){
 const now=performance.now()
 if(typeof pacing!=='undefined')pacing.sample(now,elapsed+extraWork,source||earlyScene)
 if(source||earlyScene)globalThis.fpsCounter?.frame(now)
 earlyScene=null;extraWork=0
}
function tick(t,early=false){
 // Loaded ahead for a trip. The page in view still flies.
 if(globalThis.voyage?.waiting){lastTime=t;return}
 // The Effects Studio plays time in ticks of its own, some of them unseen.
 const studio=globalThis.effectStudio?.active&&effectStudio
 if(studio&&studio.takes(t))return
 if(globalThis.godMode?.active){
  // Keep input bounded without losing hydraulic time on a slow draw.
  const elapsed=Math.max(0,(t-lastTime)*.001);lastTime=t
  pad.poll(t)
  if(!paused){
   const start=performance.now()
   const paced=glide.take(Math.min(1,elapsed))
   godMode.frame(Math.min(.12,paced),paced)
   const now=performance.now()
   globalThis.eventWatch?.sample(t,now-start)
   globalThis.fpsCounter?.frame(now)
  }
  return
 }
 if(globalThis.earthStudio?.active){lastTime=t;pad.poll(t);if(earthStudio.active)earthStudio.render(t);return}
 const workStart=performance.now()
 if(typeof costScope!=='undefined'&&costScope.on)costScope.begin(workStart)
 const gamepad=pad.poll(t);pad.display()
 let dt=studio?studio.seconds:Math.max(0,(t-lastTime)/1000);lastTime=t
 // Map controls and the travel camera stay live. Never integrate the
 // avatar, weather or hydraulics while selecting a destination.
 // Once the trip starts, water follows the same play clock as flight.
 if(!paused&&typeof earthChart!=='undefined'){
  const travelling=earthChart.travelling
  const browsing=panel==='chartPanel'&&!travelling
  // The still map pauses scene sampling. Count rendered travel frames
  // so the entire trip isn't reported as one stall.
  if(browsing&&!staticMap){
   if(typeof pacing!=='undefined')pacing.invalidate()
   globalThis.fpsCounter?.reset()
  }
  staticMap=browsing
  if(browsing||travelling){
   if(travelling)dt=glide.take(dt)
   updateAudio(null,true)
   footTap=flightTap=null
   if(travelling){alpine.flowStep?.(dt,earthChart.camera||s);globalThis.garden?.elapse(dt)}
   const source=(travelling||earthChart.needsFrame())&&draw()
   if(typeof costScope!=='undefined'&&costScope.on)costScope.end(workStart)
   if(travelling)reportFrame(source,performance.now()-workStart)
   return
  }
 }
 // A quest introduction moves only the camera and the world clock.
 if(!paused&&globalThis.questFilm?.active)dt=glide.take(dt)
 if(!paused&&globalThis.questFilm?.step(dt)){
  footTap=flightTap=null
  alpine.flowStep?.(dt,questFilm.pose||s);globalThis.garden?.elapse(dt)
  const source=draw()
  if(typeof costScope!=='undefined'&&costScope.on)costScope.end(workStart)
  reportFrame(source,performance.now()-workStart)
  if(t-lastHUD>80){lastHUD=t;updateAudio()}
  return
 }
 if(!paused){
  // Bound catch-up after a long stall to avoid running past a ledge.
  // Whatever remains of a hitch is then spread over the next few frames.
  const whole=dt
  if(s.walk&&!s.trip)dt=Math.min(.20,dt)
  const beyond=whole-dt
  if(!studio)dt=glide.take(dt)
  const waterSeconds=dt+beyond
  let climbing=s.launch,was=s.landed,travel=s.trip,ctrl=navInput()
  pad.mixInput(ctrl,gamepad)
  if(studio)ctrl=studio.hands(ctrl)
  globalThis.shipCabin?.sync()
  if(globalThis.shipCabin?.active){ctrl=shipCabin.step(ctrl,dt);flightTap=null}
  else courseInput(s,ctrl,dt)
  if(s.duskCruise)sunset.track(s)
  if(!s.walk&&!s.trip&&!s.homing){
   if(s.landed&&Math.hypot(joyX,joyY)>.1)flightKey('KeyW')
  }
  if(!gpuRender&&!scene&&(s.body!==0||s.trip||s.h>180||s.walk&&s.jump>2200||s.launch)){
   prepareFlight()
   if(ready)requestScene()
  }
  const transferring=s.exitHop,before=s.time,compressed=rate(s)>1,fullStep=dt
  if(flightTap&&flightTap.keys===keys&&!s.walk&&!s.landed&&!s.homing&&!s.trip){
   const pulse=Math.min(dt,flightTap.duration)
   fly(s,pulse,flightTap.ctrl);dt-=pulse
  }
  if(footTap&&footTap.keys===keys&&footTap.actor===s&&s.walk&&!s.trip&&!panel){
   const pulse=Math.min(dt,footTap.duration)
   fly(s,pulse,footTap.ctrl);dt-=pulse
  }
  footTap=flightTap=null
  if(!s.walk&&(s.body||0)===(globalThis.groundId||0)&&!s.trip)fieldcraft.raftStep?.(s,fullStep,{})
  if(typeof waterLab!=="undefined")waterLab.monitor(t)
  globalThis.fieldStation?.update(t)
  const transferringSuit=s.trip?.suit
  fly(s,dt,ctrl)
  if(transferringSuit&&!s.trip&&!room)globalThis.worlds?.changeBody?.()
  globalThis.lodestone?.step(fullStep)
  globalThis.cargo?.step?.(fullStep,s)
  if(typeof companions!=='undefined')companions.step(fullStep)
  fieldcraft.woodStep?.(s.time)
  if(transferring&&!s.exitHop){
   if(transferring.boarding&&!s.walk)boarded()
   displays()
  }
  const worldStep=Math.max(0,s.time-before),accelerated=compressed||worldStep>fullStep+.015
  // Flight compression is already reflected in the integrated world
  // step. Retain any wall time excluded by the walking safety clamp.
  const clockStep=worldStep+Math.max(0,waterSeconds-fullStep)
  if(studio)eventAtlas.charge('water',()=>alpine.flowStep?.(clockStep,s))
  else alpine.flowStep?.(clockStep,s)
  if(globalThis.garden)garden.update(fullStep,clockStep,accelerated)
  else if(typeof skyTime!=='undefined')skyTime.update(clockStep,accelerated)
  globalThis.plumbing?.step?.(fullStep)
  globalThis.playControls?.update()
  globalThis.breeze?.step(s,fullStep)
  if(typeof motionFx!=='undefined'){
   if(globalThis.eventAtlas)eventAtlas.charge('quake',()=>motionFx.update(s,fullStep))
   else motionFx.update(s,fullStep)
  }
  if(s.walk&&s.body===0&&!s.summit){
   const [x,y]=alpine.local(s)
   if(Math.hypot(x-northSummit.x,y-northSummit.y)<northSummit.radius){
    s.summit=true;notify('North summit  ·  '+Math.round(alpine.height(s))+' m')
   }
  }
  if(climbing&&!s.launch&&!s.landed&&s.h>START-2){notify('Orbit reached · Circular free flight');displays()}
  if(travel&&!s.trip){
   globalThis.worlds?.changeBody?.()
   notify('Arrived · '+titleOf(s.body)+(solid(s.body)?' · Falling · 0 hold · 8 fast':' · K for orbit'));selectedBody=s.body===0?1:0;displays()
   if(panel==='atlas')listAtlas()
  }
  // A suit ends its trip high above the ground. That is no touchdown.
  if(!was&&s.landed&&!travel){
   keys={};drag=null;joyX=joyY=0;notify(s.docked?'Pinecrest · Landed and repaired':pad.using?'Touchdown · '+pad.legend('Y')+' to dismount':'Touchdown · Y to dismount');s.docked=false;displays();updateAudio()
   trailSound('touchdown',.91+.19*smooth(0,15,s.contactSpeed||0))
  }
  alpine.footprints?.(s,fullStep)
  const source=studio?studio.picture():draw()
  globalThis.voyage?.step(s,frame)
  globalThis.dropPod?.remember()
  if(typeof costScope!=='undefined'&&costScope.on)costScope.end(workStart)
  const elapsed=performance.now()-workStart
  if(early){
   extraWork+=elapsed;earlyScene=source
   return
  }
  reportFrame(source,elapsed)
  if(t-lastHUD>80){displays();lastHUD=t;updateAudio(ctrl)}
 }
}
let currentSound,nextInstrument=0,noiseBuffer,shower,rumble,buffet,sub,brise,exhaust,cabin,drillTone,immersion,lastStep=-1,lastBird=0
let beds,engineTone,firing=false,pistons,lastFlash=Infinity,hearthLevel=0
let weatherBeds,farRain,squall,earWind,windSide
let soundMaster,soundLive,shelterFilter,suitFilter,reflection,listenerScene
let underwaterAudio=false,outsideBus,blastBus,blastFilter,blastMaster,nextDrip=0,nextSpark=0,grit,fxBus,lastRock=0,lastImpact
// A shared short attack keeps both noise and resonant strikes free of
// discontinuities. The peak precedes the decay even on very short hits.
function soundEnvelope(gain,at,length,peak,attack=.005){
 gain.setValueAtTime(.00001,at)
 gain.linearRampToValueAtTime(Math.max(.00001,peak),at+Math.min(attack,.3*length))
 gain.exponentialRampToValueAtTime(.00001,at+length)
}
// Short, layered one-shots share the ambient noise buffer and mute bus.
// `late` holds a sound back, in seconds: a swing is loudest where the head is fastest.
function trailSound(kind,pitch=1,range=null,blast=null,late=0){
 if(!audio||!ac||!fxBus||paused||!soundLive)return
 const levelAtEar=blast?(.68+.082*blast.power)*(blast.small?.58:1)/Math.sqrt(1+range/680):
  range==null?1:smooth(32,12,range)/(1+.17*range)
 if(!levelAtEar)return
 const now=ac.currentTime+late,rate=pitch*(.96+.08*Math.random())
 const throughWater=underwaterAudio&&kind==='seaImpact'
 let destination=range==null||throughWater?fxBus:blast?blastBus:outsideBus
 // High frequencies lose energy faster than the long pressure wave.
 // A submerged receiver still hears a water impact through the hull.
 if(blast){
  const filter=ac.createBiquadFilter()
  filter.type='lowpass';filter.Q.value=.57
  filter.frequency.value=throughWater?310:440+12500/(1+range/540)
  filter.connect(destination);destination=filter
 }
 // Air and foliage dull a nearby sound sooner than they silence it.
 if(!blast&&range>4){
  const air=ac.createBiquadFilter();air.type='lowpass';air.Q.value=.5
  air.frequency.value=16000/(1+range/7);air.connect(destination);destination=air
 }
 if(!blast&&globalThis.fieldAudio?.play(ac,kind,rate,levelAtEar,destination,late))return
 if(blast&&ac.createStereoPanner){
  const pan=ac.createStereoPanner()
  pan.pan.value=.76*blast.pan;pan.connect(destination);destination=pan
 }
 if(blast){
  const large=kind==='nuclear'||kind==='eruption'
  if(globalThis.blastAudio&&kind!=='eruption'){
   // The recording gives the first seconds their grain.
   blastAudio.play(ac,kind,{...blast,range,level:.62*levelAtEar},destination)
   globalThis.fieldAudio?.play(ac,large?'bigboom':'boom',(large?.9:1.05-.03*blast.power)*(blast.small?1.2:1),.6*levelAtEar*(blast.echo||1),destination)
   return
  }
  if(globalThis.fieldAudio?.play(ac,large?'bigboom':'boom',(large?1:1.14-.03*blast.power)*(blast.small?1.2:1)*(.96+.08*Math.random()),levelAtEar,destination)){
   if(kind==='seaImpact')fieldAudio.play(ac,'stroke',.42,3*levelAtEar,destination)
   return
  }
 }
 function voice(hz,end,length,level,delay=0,noise=false){
  const t=now+delay,source=noise?ac.createBufferSource():ac.createOscillator(),g=ac.createGain()
  let tone=source
  if(noise){
   tone=ac.createBiquadFilter();tone.type='bandpass';tone.Q.value=.77
   source.buffer=noiseBuffer;source.connect(tone)
  }else source.type='sine'
  tone.frequency.setValueAtTime(hz*rate,t)
  tone.frequency.exponentialRampToValueAtTime(end*rate,t+length)
  soundEnvelope(g.gain,t,length,level*levelAtEar,blast&&delay>.1?.024:.005)
  tone.connect(g);g.connect(destination)
  if(noise)source.start(t,Math.random()*1.3)
  else source.start(t)
  source.stop(t+length+.01)
 }
 if(kind==='instrument'){
  voice(932,932,.115,.036)
  if(Math.random()<.38)voice(1244,1244,.1,.024,.16)
  return
 }
 if(blast){
  // The event clock already delayed the wavefront. Reflections follow
  // that arrival. Air absorbs the sharp edge faster than the low tail.
  const nuclear=kind==='nuclear',wet=kind==='seaImpact',vent=kind==='eruption'
  const edge=1/(1+range/750),body=1.13-blast.power*.057
  voice(3100*edge+440,310,.23,.55*edge,0,true)
  voice(920,74,.61,.61,.012,true)
  voice(153*body,38*body,1.26,.31,.015)
  voice(386,52,1.83,.71,.07,true)
  voice(105*body,42,1.68,.15,.27)
  if(nuclear){
   // The leading snap and bass arrive together. A wider, softer
   // wash trails the front, with less edge at distant lookouts.
   voice(165*body,32,.64,.19,0)
   voice(1720*edge+320,91,1.54,.47,.052,true)
   voice(410,55,1.93,.31,.42,true)
  }
  const echoes=nuclear?6:blast.small?2:4
  for(let i=0;i<echoes;i++){
   const delay=.24+.33*i+.074*i*i+.08*Math.random()
   voice((vent?530:270)+Math.random()*125,58,1.86,.46/(1+i*.42),delay,true)
   if(nuclear||vent)voice(88+14*Math.random(),31,1.73,.082/(1+i*.35),delay+.08)
  }
  if(wet)voice(770,2360,1.86,.39,.57,true)
  else if(!nuclear&&edge>.26)for(let i=0;i<6;i++){
   voice(940+Math.random()*1900,250,.15+Math.random()*.27,.14*edge,.36+Math.random()*1.16,true)
  }
  return
 }
 switch(kind){
  case 'rumble':
   voice(146,34,1.9,.24);voice(470,49,2.9,.58,0,true);voice(213,45,2.5,.34,.24,true);break
  case 'rifle':
   voice(173,45,.32,.22);voice(2180,162,.22,.45,0,true)
   voice(387,89,.56,.31,.042,true);voice(968,148,.41,.11,.126,true);break
  case 'bolt':
   voice(1680,290,.16,.21,0,true);voice(730,195,.055,.052,.074);break
  case 'latch':
   voice(1900,488,.095,.21,0,true);voice(963,695,.08,.04,.009);voice(315,126,.12,.04,.014);break
  case 'joint':
   voice(190,107,.16,.085);voice(1180,310,.12,.25,.005,true);voice(280,166,.12,.035,.066);break
  case 'spark':
   voice(2100,960,.067,.055,0,true);voice(680,258,.29,.047,.016,true);break
  case 'touchdown':
   voice(103,33,.44,.19);voice(410,74,.52,.43,.028,true);voice(224,79,.21,.051,.12);break
  case 'splash': case 'stroke':
   voice(395,112,.28,.16,0,true);voice(2360,445,kind==='stroke'?.48:.25,.14,.038,true)
   for(let i=0;i<3;i++)voice(350+i*121,759+i*198,.08,.014,.073+i*.042+Math.random()*.026)
   break
  case 'snow': voice(312,103,.18,.19,0,true);voice(4160,1280,.22,.093,.039,true);break
  case 'sand': voice(380,120,.15,.15,0,true);voice(2420,1040,.25,.078,.036,true);break
  case 'earth': voice(244,102,.19,.24,0,true);voice(1650,505,.145,.097,.03,true);break
  case 'plank': voice(155,88,.21,.062);voice(610,231,.13,.21,0,true);voice(295,246,.12,.015,.028);break
  case 'rock': case 'digrock': case 'shatter': voice(214,104,.16,.20,0,true);voice(2020,725,.093,.134,.007,true);break
  case 'drip': voice(1840,930,.093,.038);voice(952,760,.29,.01,.094);voice(809,665,.4,.003,.22);break
  case 'sling': voice(280,92,.155,.088);voice(2600,488,.23,.13,0,true);break
  case 'swing': voice(520,2400,.19,.075,.04,true);break
  case 'chop': case 'crack':
   voice(1640,530,.14,.44,0,true);voice(184,90,.21,.17);voice(432,319,.11,.078,.008)
   if(kind==='crack')for(let i=0;i<7;i++)voice(1200+i*130,290,.22,.25,.06+i*.105,true)
   break
  case 'treefall':case 'timber':
   voice(107,32,.76,.27);voice(540,70,.83,.52,0,true)
   for(let i=0;i<5;i++)voice(2100,755,.29,.19,.075*i,true)
   break
  case 'pickup':
   voice(325,213,.115,.12);voice(710,590,.075,.054,.014);voice(1510,455,.11,.105,0,true)
   break
  case 'stone': case 'mine': case 'ore': voice(2650,820,.112,.116,0,true);voice(510,201,.08,.024,.04);break
  case 'land': voice(109,56,.28,.16);voice(631,145,.25,.32,0,true);break
 }
}
// The preference is available at boot. Start the device separately on
// a user gesture, so unlocking browser audio never toggles the setting.
// Measured inverse of both compressors' make-up gain on a quiet tone.
const masterTrim=.318
// Linear up to -10 dBFS, then a smooth bend that never passes -6 dBFS.
// A shaper clamps larger inputs, so no stack of effects can exceed it.
function ceilingCurve(){
 const curve=new Float32Array(4097),knee=.32,top=.5
 for(let i=0;i<curve.length;i++){
  const x=i/2048-1,a=Math.abs(x)
  curve[i]=Math.sign(x)*(a<knee?a:knee+(top-knee)*Math.tanh((a-knee)/(top-knee)))
 }
 return curve
}
// Shock through the ground outruns the sound through the air.
globalThis.groundTremor=(force,seconds)=>{
 if(audio&&ac&&fxBus&&!paused&&soundLive)globalThis.blastAudio?.tremor(ac,force,seconds,fxBus)
}
function startAudio(){
 if(!ac){
  ac=new AudioContext()
  // The frame loop reopens the master after the device starts.
  ac.onstatechange=()=>{if(ac.state!=='running')updateAudio(null,true)}
  // All sources end here, including tools, touchdown, joints and giants.
  // Keep transient headroom even when several nearby edits land together.
  soundMaster=ac.createGain();soundMaster.gain.value=0
  // The leveler turns sustained loudness down, the limiter catches hits,
  // and the shaper is an absolute ceiling at half of full scale. Browsers
  // add make-up gain to a compressor, so trim restores quiet sounds.
  const compress=(threshold,knee,ratio,attack,release)=>{
   const c=ac.createDynamicsCompressor()
   c.threshold.value=threshold;c.knee.value=knee;c.ratio.value=ratio
   c.attack.value=attack;c.release.value=release
   return c
  }
  const leveler=compress(-20,12,3,.006,.3),limiter=compress(-9,4,16,.001,.1)
  const trim=ac.createGain(),ceiling=ac.createWaveShaper()
  trim.gain.value=masterTrim;ceiling.curve=ceilingCurve()
  soundMaster.connect(leveler);leveler.connect(limiter);limiter.connect(trim)
  trim.connect(ceiling);ceiling.connect(ac.destination)
  outsideBus=ac.createGain();fxBus=ac.createGain();blastBus=ac.createGain()
  const filter=(bus,hz)=>{
   const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=hz
   bus.connect(f);f.connect(soundMaster);return f
  }
  shelterFilter=filter(outsideBus,16000)
  // The blast that deafens a listener must not be dulled by it.
  // The leveler and limiter would flatten its first crack to the loudness
  // of the roar. A slower squeeze lets the front through to the ceiling.
  blastFilter=ac.createBiquadFilter();blastFilter.type='lowpass';blastFilter.frequency.value=16000
  blastMaster=ac.createGain();blastMaster.gain.value=0
  blastBus.connect(blastFilter);blastFilter.connect(blastMaster)
  const squeeze=compress(-16,8,4,.03,.35),force=ac.createGain();force.gain.value=.38
  blastMaster.connect(squeeze);squeeze.connect(force);force.connect(ceiling)
  suitFilter=filter(fxBus,16000)
  // One short, damped first reflection of local sounds under a rock ceiling.
  const bounce=ac.createDelay(.25)
  bounce.delayTime.value=.118;reflection=ac.createGain();reflection.gain.value=0
  fxBus.connect(bounce);bounce.connect(reflection);filter(reflection,2300)
  // All steady textures use two independent noise channels and one clock.
  const size=Math.round(ac.sampleRate*5.7)
  noiseBuffer=ac.createBuffer(2,size,ac.sampleRate)
  for(let channel=0;channel<2;channel++){
   const a=noiseBuffer.getChannelData(channel)
   for(let i=0;i<size;i++)a[i]=Math.random()*2-1
  }
  // Wind, surf and rolling tyres lose energy toward the treble. White
  // noise makes them hiss. Filter a second copy to pink, running the loop
  // twice so its end meets its start.
  const pink=ac.createBuffer(2,size,ac.sampleRate)
  for(let channel=0;channel<2;channel++){
   const white=noiseBuffer.getChannelData(channel),a=pink.getChannelData(channel)
   let low=0,mid=0,high=0
   for(let i=0;i<2*size;i++){
    const v=white[i%size]
    low=.99765*low+v*.099046;mid=.963*mid+v*.2965164;high=.57*high+v*1.0526913
    if(i>=size)a[i-size]=(low+mid+high+v*.1848)*.142
   }
  }
  const src=ac.createBufferSource();src.buffer=pink;src.loop=true
  function band(frequency,output=outsideBus,q=.73){
   const node=ac.createBiquadFilter(),even=ac.createGain(),vol=ac.createGain()
   node.type='bandpass';node.frequency.value=frequency;node.Q.value=q;vol.gain.value=0
   // Pink noise matches white at 500 Hz. Keep each band's old level,
   // including the lift the previous limiter gave to quiet textures.
   even.gain.value=1.65*Math.sqrt(frequency/500)
   src.connect(node);node.connect(even);even.connect(vol);vol.connect(output)
   return {level:vol.gain,hz:node.frequency}
  }
  // The drive reaches the pilot through the hull even in vacuum. Slipstream
  // and weather use the exterior bus, independent of the engine envelope.
  amp=ac.createGain();amp.gain.value=0;amp.connect(fxBus)
  engine=ac.createOscillator();engine.type='triangle';engine.frequency.value=49
  engineTone=ac.createBiquadFilter();engineTone.type='lowpass';engineTone.frequency.value=16000
  engine.connect(engineTone);engineTone.connect(amp);engine.start()
  // The laser held on Drill: two notes a little apart, and the ground hissing.
  const lance=ac.createGain(),soft=ac.createBiquadFilter()
  lance.gain.value=0;soft.type='lowpass';soft.frequency.value=720;soft.connect(lance);lance.connect(fxBus)
  drillTone={level:lance.gain,into:soft,notes:null,hiss:band(1500,fxBus,.6).level}
  listenerScene=globalThis.fieldAudio?.scene?.(ac,engine,fxBus)
  cabin=band(136,fxBus,9);exhaust=band(130,fxBus);wind=band(630);buffet=band(215);sub=band(51,fxBus)
  // Wind at the ears comes from the side it blows from.
  windSide=ac.createStereoPanner?.()||null;if(windSide)windSide.connect(outsideBus)
  earWind=band(310,windSide||outsideBus,.6)
  currentSound=band(1040);shower=band(2100);rumble=band(64);brise=band(540)
  squall=band(165)
  immersion=band(245,fxBus);grit=band(1790,fxBus)
  src.start()
  beds=globalThis.fieldAudio?.beds?.(ac,{stream:outsideBus,rain:outsideBus,fire:outsideBus,'loop-breeze':outsideBus,'loop-gale':outsideBus,'loop-rush':outsideBus,
   'loop-under':fxBus,'loop-cabin':fxBus,'loop-engine':fxBus,'loop-tractor':fxBus,'loop-electric':fxBus,'loop-jet':fxBus,'loop-tyres':fxBus})
  weatherBeds=globalThis.weatherAudio?.beds(ac,fxBus)
  farRain=globalThis.weatherAudio?.beds(ac,outsideBus)
  globalThis.fieldAudio?.load(ac)
 }
 ac.resume();updateAudio()
}
// A saved Sound on still needs a player gesture before the browser opens
// the device. Every input path calls this. It also revives a device the
// browser suspended, and does nothing while sound is off or running.
function wakeAudio(){
 if(!audio||ac?.state==='running'||typeof AudioContext==='undefined')return
 startAudio()
}
function setAudio(){
 audio=!audio
 globalThis.playerSettings?.set('sound',audio)
 soundIcon()
 if(audio)startAudio()
 else updateAudio()
}
function soundIcon(){
 $('sound').setAttribute('aria-label',audio?'Mute audio':'Turn audio on')
 $('wave').setAttribute('d',audio?'M16 9q3 3 0 6M19 6q6 6 0 12':'m16 10 5 5m0-5-5 5')
}
let chimeBus,lastChime=-25,carol=0
function winterBells(enabled,now){
 if(!chimeBus){
  chimeBus=ac.createGain();chimeBus.gain.value=0;chimeBus.connect(outsideBus)
 }
 chimeBus.gain.setTargetAtTime(enabled?1:0,now,.05)
 if(!enabled||now-lastChime<24)return
 lastChime=now
 const phrases=[[659,784,988,880,784],[587,740,880,1175,988],[523,659,784,659,587],[494,587,740,659,392]]
 const notes=phrases[carol++%phrases.length]
 notes.forEach((f,i)=>{
  for(const [ratio,amount] of [[1,.013],[2.01,.0035],[3.96,.0014]]){
   const osc=ac.createOscillator(),gain=ac.createGain(),t=now+[0,.43,.86,1.54,1.94][i]
   osc.frequency.value=f*ratio
   gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(amount,t+.014)
   gain.gain.exponentialRampToValueAtTime(.00001,t+1.9/Math.sqrt(ratio))
   osc.connect(gain);gain.connect(chimeBus);osc.start(t);osc.stop(t+2)
  }
 })
}
// Use the integrator's inputs, not camera angles, for propulsion. Thrust
// also animates the model and can linger while the ship is already falling.
function soundDrive(q,input){
 if(q.walk||q.landed)return 0
 const throttle=Math.min(1,Math.max(0,q.thrust||0))
 if(q.flare||q.launch||q.homing||q.duskCruise||q.trip)return throttle
 if(q.auto||q.coast)return 0
 if(q.free)return throttle>.004?throttle:0
 return q.riseTo||input?.forward||input?.side||input?.lift?throttle:0
}
function soundAir(q,height,ground){
 // h is clearance. The pressure model needs height above the datum. Fade
 // out terrain queries before orbital distances or interplanetary travel.
 const density=airDensity({body:q.body,h:height+ground*smooth(8000,4000,height),trip:q.trip})
 // Foot travel shares the ambient breeze. Cap its contribution even at
 // dev sprint speeds. Only a real fall blends into the flight envelope.
 const walking=q.walk&&!q.wings&&!q.rover
 const speed=walking?Math.hypot(q.v,q.jv||0):Math.abs(q.v)
 // Thin upper-atmosphere drag still matters to orbital mechanics long
 // after the ambient air has become too rarefied to carry audible wind.
 const relative=Math.sqrt(density/1.225)
 const air=relative*smooth(.0008,.014,relative),flow=air*speed
 // Two knees keep a gentle breeze audible at walking/falling speeds and
 // reserve the heavier noise for a loaded, fast-moving hull.
 const rush=(.32*(1-Math.exp(-flow/22))+.68*(1-Math.exp(-flow/265)))*Math.min(1,air**.38)
 if(!walking)return {air,rush}
 const foot=.009*(1-Math.exp(-air*Math.abs(q.v)/6))*Math.min(1,air)
 return {air,rush:mix(foot,rush,smooth(6,17,-(q.jv||0)))}
}
function playFootstep(q,buried,z){
 if(q.swim){trailSound('stroke');return}
 let material=4
 if(!q.body){
  const m=alpine.hydro(),[x,y]=alpine.local(q)
  material=m.surfaceMaterial(x,y,z-.055)
  if(!buried&&material!==10&&m.waterDepth(x,y)>.035)material=-1
 }
 const kind=material===-1?'splash':material===8?'snow':material===7?'sand':material===10?'plank':
  material===5||material===6||material===9?'earth':'rock'
 trailSound(kind,q.riding?.68:.93+.14*Math.random())
}
function fieldVoices(now,volume,high){
 if(!volume||now<lastBird)return
 // Reuse the local light and habitat instead of recalculating the sky.
 const night=fieldcraft.night,region=alpine.region(s)
 lastBird=now+3.5+Math.random()*7
 if(region===4||high>2200||night&&high>1250)return
 if(region===1||region===7)lastBird+=13
 if(region===8||region===2)lastBird-=1.6
 const base=night?3710+Math.random()*240:(region===2||region===9?815:1430)+Math.random()*965
 if(globalThis.fieldAudio?.play(ac,night?'call-chirr':'call-song',(region===2||region===9?.72:.9)+.2*Math.random(),.032*volume,outsideBus))return
 const count=night?5:2+Math.floor(Math.random()*3)
 for(let i=0;i<count;i++){
  const voice=ac.createOscillator(),vol=ac.createGain(),t=now+i*(night?.094:.16),f=base*(.98+Math.random()*.04)
  const duration=night?.064:.136+Math.random()*.04
  voice.frequency.setValueAtTime(f,t);voice.frequency.exponentialRampToValueAtTime(f*(night?1.02:1.24),t+duration*.43)
  voice.frequency.exponentialRampToValueAtTime(f*(night?.995:.87),t+duration*.93)
  vol.gain.setValueAtTime(0,t);vol.gain.linearRampToValueAtTime(volume*(night?.0017:.006),t+.018)
  vol.gain.exponentialRampToValueAtTime(.00001,t+duration)
  voice.connect(vol);vol.connect(outsideBus);voice.start(t);voice.stop(t+duration+.005)
 }
}
// Height of the sun that animals keep their hours by. A locked noon counts
// as day, as it does for the animals themselves.
function calledSun(){
 const now=performance.now()
 if(!(now-calledSun.at<1000)){calledSun.at=now;calledSun.is=dot(unit(daylight(s).sun),unit(s.pos))}
 return calledSun.is
}
// Where the listener stands decides what the weather sounds like. See
// weather-audio.js. Null keeps the plain mix without an engine.
function hearSurroundings(buried){
 const m=alpine.hydro?.()
 if(!globalThis.weatherAudio||!m?.ceiling)return null
 const [x,y]=alpine.local(s),jump=s.walk?s.jump||0:s.h||0
 const feet=(Number.isFinite(s.feet)&&s.walk?s.feet:m.terrainLevel(x,y))+jump
 const at=weatherAudio.room(m,x,y,feet,feet+1.6-(s.crouch||0),buried)
 at.x=x;at.y=y;at.z=feet
 return at
}
// How loud each recorded loop is for one unit of the filtered noise or tone
// it replaces, so both sound equally loud. The rest is what stays of that.
const loopShare={breeze:[2.6,.12],gale:[1.4,.2],rush:[3.2,.2],under:[1.8,.15],cabin:[2,.15],engine:[2.6,.1],tractor:[4.8,.1],electric:[4,.12],jet:[2.3,.15],tyres:[2.4,.15]}
function recordedLoop(name,value,now,time,rate=1){
 const [share,rest]=loopShare[name]
 if(!beds?.level('loop-'+name,share*value,now,time))return 1
 if(value>.0005)beds.rate('loop-'+name,rate,now,time)
 return rest
}
function updateAudio(input,frozen=false){
 if(!ac)return
 // A suspended clock stands still. One-shots scheduled on it would all
 // play together the moment the browser lets the device start.
 const now=ac.currentTime,live=audio&&!paused&&!frozen&&!globalThis.fixDesk?.talking&&(ac.state??'running')==='running'
 if(live!==soundLive){
  soundMaster.gain.setTargetAtTime(live?.86:0,now,.012)
  blastMaster.gain.setTargetAtTime(live?.86:0,now,.012)
  soundLive=live
 }
 if(!live)return
 const surface=s.body===(globalThis.groundId||0)&&!s.trip,onFoot=surface&&s.walk
 const car=onFoot&&s.rover,submarine=!!car?.sub
 const depth=submarine?car.depth||0:s.swim?s.dive||0:0
 const buried=onFoot&&alpine.belowRock(s),submerged=depth>0
 underwaterAudio=submerged
 const height=Math.max(0,(s.walk?s.jump:s.h)||0)
 const nearby=surface&&height<65&&!buried&&!submerged
 const space=onFoot&&(nearby||buried)&&!submerged?hearSurroundings(buried):null
 const shell=space&&!buried?weatherAudio.cabin(car,!s.third):null
 const heard=space?weatherAudio.mix(shell?Math.min(shell.open,space.open):space.open,buried):null
 const indoors=space?space.covered&&space.open<.3:nearby&&alpine.indoors
 const nearGround=nearby?smooth(65,5,height):0
 const village=nearGround>.4&&festive&&Math.hypot(...alpine.local(s))<70
 const ground=height<8000&&!s.trip?alpine.height(s):0
 const {air,rush}=submerged?{air:0,rush:0}:soundAir(s,height,ground)
 // Dull all outdoor sources together, by how open the place is. The pilot hears local footsteps,
 // impacts and drips through a separate path with a cave reflection.
 const outside=submerged?0:heard?Math.min(1,air*3)*heard.level:buried?0:Math.min(1,air*3)*(indoors?.27:s.walk?1:.79),opening=heard?heard.hz:indoors?980:s.walk?16000:4200
 // A close blast leaves the ears dull for a few seconds.
 const dull=globalThis.blastAudio?.deafness(now)||0,hearing=dull?16000*.02**dull:16000
 globalThis.blastAudio?.flyby(ac,globalThis.worldEvents?.aircraft?.(),outsideBus)
 outsideBus.gain.setTargetAtTime(outside*(1-.6*dull),now,.036)
 blastBus.gain.setTargetAtTime(outside,now,.036)
 blastFilter.frequency.setTargetAtTime(opening,now,.085)
 shelterFilter.frequency.setTargetAtTime(Math.min(opening,hearing),now,.085)
 suitFilter.frequency.setTargetAtTime(Math.min(hearing,submerged?submarine?870:mix(760,410,smooth(0,22,depth)):16000),now,.06)
 reflection.gain.setTargetAtTime(buried&&!submerged?.19:0,now,.045)
 winterBells(village,now)
 if(buried&&!submerged&&now>=nextDrip&&alpine.hydro()?.caveDrips?.()){
  nextDrip=now+.62+Math.random()*2.8
  trailSound('drip',.8+.45*Math.random())
 }
 // Ocean, river, swim and dive. Shore distance includes the dam simulation.
 const river=nearGround?alpine.shore(s):9999
 const crest=.5+.33*Math.sin(now*1.28)+.17*Math.sin(now*.61+1.3)
 const shoreline=nearGround*smooth(48,1,river)
 // Recorded water carries the detail. Filtered noise adds the swell.
 const wetBed=beds?.level('stream',shoreline*(.34+.08*crest),now,.3)
 currentSound.level.setTargetAtTime(shoreline*(wetBed?.012+.05*crest:.066+.056*crest),now,.24)
 currentSound.hz.setTargetAtTime(640+590*crest,now,.26)
 const swimSpeed=smooth(0,submarine?12:5,Math.abs(s.v))
 const wash=submarine?.046+.155*swimSpeed:s.swim?(submerged?.14:.046)+.09*swimSpeed:0
 immersion.hz.setTargetAtTime((submarine?105:205)+75*swimSpeed+20*crest,now,.17)
 const washing=wash*(.8+.2*crest)
 immersion.level.setTargetAtTime(washing*recordedLoop('under',washing,now,.12,submarine?.8:.94+.12*swimSpeed),now,.12)
 const hearth=onFoot&&nearGround&&now>=nextSpark?fieldcraft.fireRange:Infinity
 if(now>=nextSpark||!onFoot||!nearGround)hearthLevel=hearth<9?.3*smooth(9,1.5,hearth):0
 const blaze=onFoot&&height<200&&!submerged&&!buried?globalThis.wildfire?.loudness()||0:0
 beds?.level('fire',Math.max(hearthLevel,.75*blaze),now,.4)
 if(hearth<9){
  nextSpark=now+.22+Math.random()*.74
  trailSound('spark',.7+.65*Math.random(),hearth)
 }
 // Real animals first. The nameless birds of the area fill the quiet.
 if(nearGround&&!s.swim&&s.rain<.6)globalThis.wildCalls?.step(ac,outsideBus,{sun:calledSun(),place:(globalThis.groundId||0)+'/'+(room||globalThis.worldVault?.current?.id||'')})
 if(onFoot&&nearGround&&!village&&!indoors&&!s.swim&&s.rain<.3&&river>=-2&&!globalThis.wildCalls?.sounding.length)fieldVoices(now,nearGround,ground)
 // The weather renderer enables rain only on worlds with this climate.
 const wet=air&&!s.trip&&(surface||kind(s.body)===11)?smooth(4100,1800,height)*(s.rain||0):0
 const delay=(weatherTime(s)+3.03)%flashPeriod(s)-.76
 // Snow falls without a patter and hail knocks. Under cover the nearest
 // drops land overhead instead: on a roof, a cabin, the hull or leaves.
 const kindNow=surface&&globalThis.weatherAudio&&wet>.02?weatherAudio.fall(alpine.hydro?.(),space?.y??alpine.local(s)[1],(space?.z??ground)+1.6,stormKind(s),s.body):'rain'
 const pour=kindNow==='snow'?.03*wet:kindNow==='hail'?.4*wet:wet
 const near=space?1-.3*(space.covered?1:.5*space.leaves):1
 const drops=beds?.level('rain',.62*pour*near,now,.3)
 shower.level.setTargetAtTime((drops?.035:.14)*pour*near,now,.21)
 // Behind the drops at your feet, the wide hush of all the rain farther out.
 if(farRain){
  farRain.level('far',kindNow==='snow'||submerged?0:.3*pour,now)
  farRain.hz(3200,now)
 }
 if(weatherBeds){
  const solid=kindNow==='snow'||submerged?0:wet*(kindNow==='hail'?1.5:1),roofed=space?.covered
  const hull=!s.walk&&surface?globalThis.shipCabin?.active||firstPerson?.5:.12:0
  weatherBeds.level('roof',solid*(roofed&&!shell?.62/(1+(space.roof/6)**2):0),now)
  weatherBeds.level('metal',solid*(roofed?0:.5*(shell?.metal??hull)),now)
  weatherBeds.level('leaves',solid*(shell?0:.32*(space?.leaves||0)),now)
  weatherBeds.level('hail',kindNow==='hail'&&!submerged?wet*(heard?heard.level:.5)*(roofed?.35:.8):0,now)
  weatherBeds.hz(roofed||shell?1500+6500*Math.min(1,2*(shell?shell.open:space.open)):8000,now)
 }
 // One recorded clap follows each flash. The old swell stays beneath it.
 const strike=wet*(s.charge||0)
 if(delay>0&&lastFlash<=0&&strike>.05)globalThis.fieldAudio?.play(ac,'thunder',.88+.24*Math.random(),Math.min(1,strike),outsideBus)
 lastFlash=delay
 // Tonnes of snow or mud on the move are felt as much as heard.
 const spill=air&&nearGround&&!submerged&&globalThis.slides?.moving?slides.rumble(...alpine.local(s)):null,tumble=spill?spill.loud*(buried?.25:1)*(.8+.13*Math.sin(now*5.3)+.07*Math.sin(now*13.7)):0
 rumble.level.setTargetAtTime(1.1*tumble+(delay>0?strike*(beds?.ready?.4:1.64)*Math.exp(-delay*.88)*(.7+.27*Math.sin(delay*14)):0),now,.12)
 const flutter=.89+.066*Math.sin(now*1.79)+.041*Math.sin(now*4.23)
 const walking=s.walk&&!s.wings
 // A funnel or a wall of dust roars from where it is, and louder as it nears.
 const storm=nearGround&&!submerged&&alpine.severe&&globalThis.weatherAudio?weatherAudio.gale(...alpine.local(s),alpine.funnel,alpine.dustWall,alpine.hurricane):null
 const calm=walking?.035:.025,weather=storm?calm+.075*storm.wind:nearGround&&alpine.severe?.095:calm
 const roaring=(storm?air*.42*storm.roar*(.82+.12*Math.sin(now*.71)+.06*Math.sin(now*2.9)):0)+.3*air*tumble
 squall.level.setTargetAtTime(roaring*recordedLoop('gale',roaring,now,.35,storm?.85+.25*storm.roar:1),now,.35)
 squall.hz.setTargetAtTime(150+(storm?70*storm.roar+22*Math.sin(now*.53):0),now,.4)
 const heardAir=globalThis.breeze?.sound(s.yaw)
 const blowing=air*Math.min(.13,weather*(walking&&heardAir?heardAir.breeze:1))*(.87+(walking?.105:.21)*Math.sin(now*.85))
 brise.level.setTargetAtTime(blowing*recordedLoop('breeze',blowing,now,.3,.9+.12*flutter+(storm?.2*storm.hiss:0)),now,.22)
 brise.hz.setTargetAtTime(345+175*flutter+210*wet+(storm?900*storm.hiss:0),now,.4)
 // Short, uneven buffets, as in any strong wind on bare ears.
 if(earWind){
  const beat=.62+.24*Math.sin(now*7.3)+.14*Math.sin(now*17.9+2)
  earWind.level.setTargetAtTime(walking||s.walk&&!car?.075*(heardAir?.ears||0)*beat:0,now,.09)
  windSide?.pan.setTargetAtTime(.65*(heardAir?.side||0),now,.25)
 }
 const rushing=.135*rush*flutter
 wind.level.setTargetAtTime(rushing*recordedLoop('rush',rushing,now,walking?.42:.23,.78+.5*rush),now,walking?.42:.23)
 wind.hz.setTargetAtTime(290+645*rush*flutter,now,.16)
 const shake=walking||typeof motionFx==='undefined'?0:motionFx.air*Math.min(1,air)
 const quake=typeof motionFx==='undefined'?0:motionFx.ground
 buffet.level.setTargetAtTime(.087*shake+.075*rush,now,walking?.39:.23)
 sub.level.setTargetAtTime(1.5*quake+.16*shake,now,.09)
 // Retain narrow electrical resonance and machinery conducted through
 // the hull as the broad exterior sound loses its medium.
 const isolation=submarine?1:s.walk&&surface&&!s.wings?0:smooth(.72,.02,air)
 const sealed=s.walk&&!submarine?0:isolation
 const inside=!!globalThis.shipCabin?.active&&!s.walk
 if(!inside)nextInstrument=0
 else if(!nextInstrument)nextInstrument=now+3
 else if(now>=nextInstrument){
  trailSound('instrument')
  nextInstrument=now+9+Math.random()*16
 }
 listenerScene?.step(s,now,inside?0:isolation,submarine,submerged&&!buried,alpine.local)
 const suit=s.walk&&s.wings&&!car&&!s.riding
 const pack=suit?Math.min(1,.13+Math.abs(s.jv)/115+Math.abs(input?.lift||0)*.25):0
 const humming=suit?0:inside?0:sealed*(.057+.006*Math.sin(now*.67))
 cabin.level.setTargetAtTime(suit?.012+.035*pack:humming*recordedLoop('cabin',humming,now,.36,submarine?.8:1),now,.36)
 if(suit)recordedLoop('cabin',0,now,.36)
 cabin.hz.setTargetAtTime((suit?97+128*pack:submarine?86:132)+2.4*Math.sin(now*.39),now,.9)
 const drive=inside?0:soundDrive(s,input),ramp=drive?mix(.045,.15,sealed):mix(.055,.36,sealed)
 const speed=car?Math.abs(s.v):0,watercraft=submarine||car?.ski&&!car.beached
 const spin=smooth(0,submarine?12:car?.tractor?14:70,speed)
 const roll=car&&!watercraft?smooth(.1,16,speed)*smooth(.65,.08,height):0
 const slip=roll?smooth(1,12,Math.abs(s.east*Math.cos(car.heading)-s.north*Math.sin(car.heading)))*roll:0
 const jets=car?Math.min(1,Math.hypot(car.jetX||0,car.jetY||0)):0
 // Propeller wash has a blade rhythm and no tyre noise. The tractor's
 // slow engine fires unevenly, the roadster has a smooth climbing tone.
 const blades=watercraft?.82+.18*Math.sin(now*(18+32*spin)):1
 const revs=watercraft?38+74*spin:car?.tractor?36+47*spin:52+(car?.roadster?260:171)*spin
 const motor=watercraft?.039*spin*blades:car?.tractor?(.013+.026*spin)*(.88+.12*Math.sin(now*27)):.012*roll+.016*spin
 // Buggies and the tractor burn fuel. Uneven cylinders give a rough pulse,
 // and a wider throttle lets more of it through. The roadster is electric.
 const fuel=!!car&&!watercraft&&!car.roadster
 if(fuel!==firing&&ac.createPeriodicWave){
  if(fuel){
   pistons??=ac.createPeriodicWave(new Float32Array(13),new Float32Array([0,.42,1,.3,.62,.22,.4,.16,.27,.1,.17,.07,.1]))
   engine.setPeriodicWave(pistons)
  }else engine.type='triangle'
  firing=fuel
 }
 engineTone.frequency.setTargetAtTime(fuel?210+820*spin:16000,now,.12)
 // One recording per kind of motor. Its pitch climbs with the revs.
 const petrol=recordedLoop('engine',fuel&&!car.tractor?motor:0,now,ramp,.7+.85*spin)
 const diesel=recordedLoop('tractor',car?.tractor?motor:0,now,ramp,.85+.55*spin)
 const electric=recordedLoop('electric',car?.roadster&&!watercraft?motor:0,now,ramp,.55+1.1*spin)
 const tone=!fuel?car?.roadster&&!watercraft?electric:1:car.tractor?diesel:petrol
 amp.gain.setTargetAtTime(1.65*(car?motor*tone:(.033+.025*sealed)*drive),now,ramp)
 engine.frequency.setTargetAtTime(car?revs:38+49*drive+1.4*Math.sin(now*2.37),now,Math.max(.07,ramp))
 const washLevel=watercraft?.11*spin*blades:.34*drive*(1-.88*sealed)+.21*jets+.105*roll
 const burning=watercraft?0:.34*drive*(1-.88*sealed)+.21*jets+(suit?.2*pack:0),rolling=.105*roll
 const flame=recordedLoop('jet',burning*flutter,now,ramp,.8+.25*drive+.3*jets),tread=recordedLoop('tyres',rolling,now,ramp,.7+.6*spin)
 exhaust.level.setTargetAtTime(watercraft?washLevel*flutter:(.34*drive*(1-.88*sealed)+.21*jets)*flutter*flame+rolling*flutter*tread,now,ramp)
 exhaust.hz.setTargetAtTime(car?85+184*spin+478*jets:128+(355-220*sealed)*drive,now,Math.max(.06,ramp))
 const drilling=typeof trail!=='undefined'&&trail.drilling&&!paused
 drillTone.level.setTargetAtTime(drilling?.03+.004*Math.sin(now*31):0,now,drilling?.05:.09)
 // The notes exist only while it cuts, and rise as it bites.
 if(drilling&&!drillTone.notes)drillTone.notes=[78,112].map((hz,i)=>{
  const o=ac.createOscillator();o.type='sawtooth';o.frequency.value=hz
  o.frequency.setTargetAtTime([104,157][i],now,.18);o.connect(drillTone.into);o.start();return o
 })
 if(!drilling&&drillTone.notes){for(const o of drillTone.notes)o.stop(now+.6);drillTone.notes=null}
 drillTone.hiss.setTargetAtTime(drilling?.07:0,now,.06)
 const slide=!car&&s.walk&&s.skid?smooth(.1,11,s.skid):0
 grit.level.setTargetAtTime(car?.014*roll+.115*slip:slide*(.19+.06*Math.sin(29*s.time)),now,.046)
 grit.hz.setTargetAtTime(car?480+920*slip:1790,now,.09)
 if(slide>.025&&now>lastRock){trailSound('stone');lastRock=now+.09+Math.random()*.16}
 if(s.walk&&s.time-s.impactTime<.4&&s.impactTime!==lastImpact){
  trailSound('land',1.15-.36*smooth(3,19,s.impactSpeed));lastImpact=s.impactTime
 }
 // A change of pace moves the landing a little. One boot never lands twice.
 const foot=bootsDown(s),landed=foot>lastStep||foot<lastStep-1
 if(s.walk&&!car&&!s.skid&&!s.falling&&!s.wings&&landed&&s.v>.3&&s.jump===0)playFootstep(s,buried,ground)
 if(landed)lastStep=foot
 globalThis.music?.step(ac,soundMaster)
}
function menu(v,help=false,keep=false){
 if(globalThis.earthStudio?.active)return
 if(!v&&settingsReturn){
  const restore=settingsReturn
  settingsReturn=null
  restore()
  return
 }
 // A modal wheel may have a paused list or menu underneath. Leave its
 // selection and the map/travel camera intact while the main menu is on top.
 const overlay=v&&(itemDial.active||globalThis.godMode?.active||
  keep&&(panel||typeof earthChart!=='undefined'&&earthChart.travelling))
 const dialog=$('menu')
 if(overlay){
  const resume=itemDial.suspend(),previous=playMenu.current,wasOpen=dialog.open
  const wasPaused=paused,parent=settingsReturn
  settingsReturn=()=>{
   settingsReturn=parent
   if(!wasOpen)dialog.close()
   else{playMenu.page(previous,null,true);playMenu.rooted=false}
   setPaused(wasPaused)
   resume?.()
  }
  globalThis.godMode?.releaseInput?.()
 }
 if(v&&typeof giants!=='undefined')giants.releaseAim?.()
 if(v){
  landingSpeed.close();fieldcraft.releaseAxe();globalThis.garden?.release?.()
  pad.cancelWheel()
  if(!overlay)globalThis.worlds?.auto()
  if(document.pointerLockElement)document.exitPointerLock()
 }
 setPaused(v)
 if(!v){dialog.close();return}
 playMenu.show(help,overlay)
 if(!dialog.open)dialog.showModal()
 const first=help?$('controlsPage').querySelector('button'):$('settingsButton')
 first.focus({preventScroll:true})
}
let settingsReturn=null
function setPaused(v){
 globalThis.fpsCounter?.reset()
 if(typeof pacing!=='undefined')pacing.invalidate()
 if(typeof costScope!=='undefined')costScope.invalidate()
 paused=v;lastTime=performance.now();earlyScene=null;extraWork=0
 keys={};drag=null;joyX=joyY=0;footTap=flightTap=null
 updateAudio(null,globalThis.godMode?.active||panel==='chartPanel'||typeof earthChart!=='undefined'&&earthChart.travelling)
}
// A radial owns input, not simulation time. Restore the underlying
// surface's pause state before dispatching a selection or going back.
itemDial.onOpen=()=>{
 const previous=paused
 setPaused(false)
 return ()=>setPaused(previous)
}
// Menu commands act on the ordinary world. Before one runs, drop the wheel,
// map, trip or God mode that the menu was going to restore.
function leaveOverlay(){
 if(!settingsReturn)return
 settingsReturn=null
 if(typeof earthChart!=='undefined'&&earthChart.travelling)$('geoStop').click()
 globalThis.godMode?.leave?.()
 if(panel)openPanel('')
 setPaused(true)
}
$('menu').addEventListener('click',e=>{
 const b=e.target.closest?.('button')
 if(!settingsReturn||!b)return
 if(b.id==='godButton'&&globalThis.godMode?.active){
  e.preventDefault();e.stopPropagation();menu(false);return
 }
 // Pages, switches and preferences leave the player's place alone.
 if(b.dataset.page!==undefined||b.hasAttribute('aria-pressed')||b.hasAttribute('aria-checked')||b.closest('.menuTop')||b.id==='updateButton'||b.id==='fixButton'||
    b.closest('#optionsPage,#pilotPage,#controlsPage,#changesPage')&&b.id!=='restart'&&b.id!=='padShip')return
 leaveOverlay()
},true)
function canToggleMenu(){
 if(!started||globalThis.earthStudio?.active)return false
 if(!paused)return true
 // Text entry, save prompts and standalone dialogs have their own
 // confirm/cancel controls. A click on the menu backdrop can blur focus.
 const focus=document.activeElement
 return $('menu').open&&!focus?.closest('dialog:not(#menu),#padText,#worldPrompt')
}
// Start, P and the on-screen buttons open the main menu from anywhere and
// close it again. Closing returns to the wheel, map, trip or God mode.
function toggleMenu(){
 // Leave a wheel reached through the menu for the top of the menu.
 if($('menu').open&&itemDial.active&&playMenu.rooted){
  itemDial.suspend()
  setPaused(true)
  playMenu.page('')
  return
 }
 if(!canToggleMenu())return
 menu(!paused,false,true)
}
window.addEventListener('keydown',e=>{
 if(!started||e.code!=='KeyP'||e.shiftKey||e.altKey||e.ctrlKey||e.metaKey||
    e.target.closest?.('textarea,input:not([type=range]):not([type=checkbox]),[contenteditable=true]'))return
 if(!canToggleMenu())return
 e.preventDefault();e.stopImmediatePropagation()
 if(!e.repeat)toggleMenu()
},true)
// Esc opens Settings, and closes it again without a stop at the main menu.
// The Back button on that page still leads to the main menu.
function openSettings(){
 menu(true,false,true)
 if(!$('menu').open)return
 playMenu.page('optionsPage');playMenu.direct=true
}
function closeMenuPage(){
 if(playMenu.direct&&playMenu.current==='optionsPage'||!playMenu.back())menu(false)
}
// Whether C goes down here. On the ground it crouches.
function canSink(shift=false){
 if(s.trip||s.homing)return false
 return !s.walk||!!(s.wings||s.swim||s.rover?.sub)||shift&&canPlunge(s)
}
function manual(){
 if(s.auto||s.launch||s.coast)s.freeLook=false
 s.duskCruise=s.scenic=null;s.fallFast=false
 if(noticeState)clearNotice()
 if(s.trip||s.walk||s.homing)return
 if(s.auto||s.launch||s.coast){
  s.pitch=Math.max(-1.43,Math.min(1.565,(s.landingEye??view(s).pitch)-(firstPerson?0:.155)*(1-smooth(10000,100000,s.h))))
  s.aimed=true
  s.riseTo=0
  notify('Manual flight')
 }
 if(s.launch&&s.departure)s.departure=null
 s.landingEye=undefined;s.landingPlan=null;s.precision=false;s.columnTarget=null
 s.fast=s.coast=s.auto=s.launch=false
}
function guidance(){
 if(s.walk||s.trip)return
 if(s.homing){flightDeck.cancel(s);displays();return}
 if(!solid(s.body)){togglePanel('atlas');return}
 if(s.landed){
  keys={};drag=null;if(liftOff(s)===false)return
  notify(pad.using?'Left stick to fly · Right stick to steer':'WASD to fly · Right-drag to steer')
 }else if(s.launch||s.auto)manual()
 else{
  s.landingEye=mountView(s,firstPerson,W/H).pitch-(s.orbitPitch||0)
  s.course=false;s.freeLook=true
  s.coast=false;s.riseTo=0;s.elapsed=0;s.auto=true;s.fast=false;s.fastCap=0;s.columnTarget=null;keys={};drag=null
  // Hand the descent controller a velocity it can arrest.
  if(s.v>30000){s.vel=mul(s.vel,30000/s.v);s.v=30000}
  s.precision=s.h<400
  if(s.precision){s.vel=[0,0,0];s.v=0}
  notify(s.precision?'Checking landing area…':'Landing sequence started')
 }
 displays()
}
function orbitAssist(){
 if(s.walk||s.trip||s.homing)return
 if(s.pod)return dropPod.press()
 if(s.launch||s.h>=START)return
 prepareFlight()
 keys={};drag=null;const parked=s.landed;s.landed=true
 if(takeoff(s)===false){s.landed=parked;displays();return}
 notify('Climbing to orbit');displays()
}
function fastForward(){
 if(s.homing||s.landed||s.launch||s.h<=35||s.trip||!solid(s.body))return
 if(!s.auto)guidance()
 s.fastCap=0;s.fast=!s.fast;displays()
 notify(s.fast?'Fast-forward · Slows near the surface':'Real time')
}
$('fast').onclick=fastForward
const landingSpeed=(()=>{
 const box=$('landingSpeed'),choices=Array.from($('rateChoices').children),rates=[1,2,4,8,0]
 let cursor=0,timer=null,wasAuto=false,vertical=false
 function available(){
  return !s.walk&&!s.trip&&!s.landed&&!s.launch&&!s.homing&&s.h>35&&solid(s.body)
 }
 function close(){clearTimeout(timer);timer=null;box.hidden=true}
 function show(){
  const active=s.auto?rates.indexOf(s.fast?s.fastCap||0:1):-1
  $('rateTitle').textContent=wasAuto?'Landing speed':'Start guided landing'
  $('ratePath').hidden=s.body!==0||s.precision||!!s.landingPlan
  $('ratePath').setAttribute('aria-checked',String(vertical))
  $('ratePath').lastElementChild.textContent=vertical?'On':'Off'
  $('rateHelp').textContent=pad.using?pad.legend('← → Speed   ↑ ↓ Path   A Apply'):'← → Speed   ↑ ↓ Path   Enter Apply'
  choices.forEach((b,i)=>{
   b.classList.toggle('cursor',i===cursor)
   b.setAttribute('aria-pressed',String(i===active))
  })
 }
 function open(){
  if(!available()||paused||panel)return
  if(document.pointerLockElement)document.exitPointerLock()
  wasAuto=!!s.auto;vertical=!!(s.auto&&s.columnTarget)
  cursor=wasAuto&&s.fast?rates.indexOf(s.fastCap||0):0
  if(cursor<0)cursor=0
  box.hidden=false;show()
 }
 function apply(i){
  close()
  if(!available()||paused||panel||!!s.auto!==wasAuto)return
  if(!s.auto)guidance()
  if(!s.auto)return
  if(vertical&&!s.columnTarget)s.columnStart=s.time
  if(!s.landingPlan&&!s.precision&&s.body===0)s.columnTarget=vertical?(s.columnTarget||unit(s.pos)):null
  s.fastCap=rates[i];s.fast=rates[i]!==1
  displays()
  notify(s.fast?'Up to '+(s.fastCap||60)+'× · Slows near touchdown':'Landing · Real time')
 }
 function key(k){
  if(box.hidden){
   if(k!=='ArrowRight'||!available())return false
   // A tap never cancels guidance. Holding keeps the existing steering.
   timer=setTimeout(()=>{
    timer=null
    if(paused||panel||!available())return
    keys.ArrowRight=true;keys.ArrowRightStart=performance.now();flightKey('ArrowRight')
   },180)
   return true
  }
  if(k==='Escape'){close();return true}
  if(k==='Enter'||k==='NumpadEnter'){apply(cursor);return true}
  if((k==='ArrowUp'||k==='ArrowDown')&&!$('ratePath').hidden){
   vertical=!vertical;show();return true
  }
  if(k.startsWith('Arrow')){
   cursor=(cursor+rates.length+(['ArrowDown','ArrowLeft'].includes(k)?-1:1))%rates.length
   show();return true
  }
  close();return false
 }
 function padInput(edge){
  if(box.hidden){
   if(!edge[15]||!available())return false
   open();return true
  }
  if(edge[0])apply(cursor)
  else if(edge[1])close()
  else if(edge[12]||edge[13])key('ArrowDown')
  else if(edge[15])key('ArrowRight')
  else if(edge[13]||edge[14])key('ArrowLeft')
  else if(edge.some(Boolean)){close();return false}
  else return false
  return true
 }
 $('rateClose').onclick=close
 $('ratePath').onclick=()=>key('ArrowUp')
 choices.forEach((b,i)=>b.onclick=()=>apply(i))
 return {available,open,close,key,padInput,
  update(){if(!box.hidden&&(!available()||paused||panel||wasAuto!==!!s.auto))close()},
  release(){if(timer===null)return false;close();open();return true}}
})()
async function full(){
 const page=(globalThis.voyage?.page||globalThis).document
 try{if(page.fullscreenElement){full.leaving=true;await page.exitFullscreen()}else await page.documentElement.requestFullscreen()}catch{notify('Fullscreen unavailable')}
}
$('menuBack').onclick=closeMenuPage
$('resumeGame').onclick=()=>menu(false)
$('guide').onclick=()=>menu(true,true)
$('pause').onclick=()=>menu(true)
$('menu').oncancel=e=>{e.preventDefault();closeMenuPage()}
soundIcon();$('sound').onclick=setAudio;$('auto').onclick=guidance;$('full').onclick=full
$('restart').onclick=()=>{s=home();if(globalThis.groundId&&!room)return worlds.changeBody();$('padWeather').textContent='Dynamic';flightDeck.repair();firstPerson=true;selectedBody=1;openPanel('');$('weather').title='Weather · Dynamic (B)';$('weather').setAttribute('aria-pressed','false');menu(false);notify('Back on Earth')}
function coast(){
 if(s.walk||s.trip||s.homing)return
 const minimum=solid(s.body)?100000:110000
 if(s.h<minimum){notify('Orbit requires '+minimum/1000+' km altitude');return}
 if(s.coast){manual();s.hold=true;notify('Orbit cancelled · Holding position');displays();return}
 s.hold=s.free=s.launchHold=false;s.brake=0;s.launch=false;s.coast=true;s.auto=false;s.fast=false;s.bank=0;drag=null;keys={}
 s.v=orbitalSpeed(s);s.vel=mul(s.nose,s.v)
 notify(s.coast?'Engines off · Free orbit':'Flight assist on')
}
function toggleHover(){
 s.course=s.freeLook=false
 if(s.walk||s.landed||s.trip||s.homing)return
 if(shipTrips.stop())return notify('Trip over · Holding here')
 if(globalThis.dropPod?.stop(s)){s.vel=[0,0,0];s.v=s.thrust=0;return notify('Pod · Holding here')}
 // A ship still moving as its cabin left it stops first.
 manual();s.launchHold=false;s.hold=s.hold&&s.steady||!s.hold;s.steady=false
 notify(s.hold?'Thrusters on · Hold position':'Gravity on · 0 to hold')
}
const forecasts=['Dynamic','Clear','Cloudy','Rain','Thunderstorm','Haboob','Tornado','Hail','Pee rain']
// Storms as `stormKind` counts them. A hurricane is only ever set off, so it
// is no forecast to choose.
function stormName(id){return id===9?'Hurricane':forecasts[id]||'Storm'}
function changeWeather(){
 if(skyRules.calm)return notify('Weather off · Open Weather in the menu to change it')
 setForecast((s.climate+1)%forecasts.length)
}
function setForecast(index){
 if(skyRules.calm)skyRules.set(s,'calm',false)
 s.climate=index;s.storm=null
 // Until the room answers, its clock still belongs to the last weather.
 if(sharedWeather){
  const [x,y]=alpine.local(s)
  sharedWeather={time:0,at:performance.now(),x,y,dir:s.yaw}
 }
 if(typeof roomSky!=='undefined')roomSky.change('sky')
 $('weather').title='Weather · '+forecasts[s.climate]+' (B)'
 $('weather').setAttribute('aria-pressed','true')
 notify(forecasts[s.climate]+(index>=3?'  ·  Level '+stormLevel(s,index):''))
 $('padWeather').textContent=forecasts[s.climate]
}
// A chosen haboob or tornado ends by itself. The sky then changes on its
// own again.
function stormPassed(kind){
 if(kind===6)twisterPath.passed=weatherTime(s)
 else haboobPath.passed=weatherTime(s)
 s.climate=0;s.storm=null
 if(skyRules.calm)return
 $('weather').title='Weather · '+forecasts[0]+' (B)'
 $('padWeather').textContent=forecasts[0]
 notify(kind===6?'The tornado has lifted':'The haboob has blown itself out')
}
$('padWeather').onclick=$('weather').onclick=changeWeather
$('climb').onclick=orbitAssist
const handlers={LandingSpeed:()=>landingSpeed.open(),Digit8:()=>{
 if(s.walk||s.landed||s.trip||s.auto||s.homing||s.launch||!solid(s.body))return
 if(s.coast){
  const pitch=view(s).pitch
  if(!deorbit(s))return
  s.pitch=pitch-(firstPerson?0:.155)*(1-smooth(10000,100000,s.h))
  s.aimed=true
  notify('Retrograde burn · Gravity descent · 8 for real time · 0 to hold')
  displays();return
 }
 if(!s.free||s.h<20000)return notify('Release thrust above 20 km for accelerated free fall')
 s.fallFast=!s.fallFast;notify(s.fallFast?'Accelerated free fall · 8 for real time':'Real time')
},Course:toggleCourse,Digit0:toggleHover,KeyR:orbitAssist,KeyB:changeWeather,KeyL:guidance,KeyT:fastForward,KeyK:coast,KeyG:guidance,KeyF:full,KeyM:setAudio,KeyC:()=>crouch(),KeyH:()=>{hidden=!hidden;document.body.classList.toggle('hide',hidden)},KeyV:()=>{if(globalThis.mounts?.camera())return;if(s.walk){if(!fieldcraft.switchCamera?.())s.third=!s.third;notify(walkingThird()?'Third person':'First person');return}firstPerson=!firstPerson;s.freeLook=false;s.orbitYaw=s.orbitPitch=0;notify(firstPerson?'Pilot view':'Chase camera')}}
window.onkeydown=e=>{
 if(globalThis.fieldGuide?.active)return fieldGuide.key(e)
 if(globalThis.gear?.active)return gear.key(e)
 if(paused&&e.target?.dataset?.saveId&&['KeyX','Delete'].includes(e.code)){
  if(!e.repeat)worlds.askDelete(e.target.dataset.saveId)
  e.preventDefault();return
 }
 if(started&&!paused&&!panel&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&globalThis.effectStudio?.active){
  const took=effectStudio.key(e)
  if(took){if(took===true)e.preventDefault();return}
 }
 if(started&&!paused&&!panel&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&globalThis.games?.key?.(e.code,e.repeat)){e.preventDefault();return}
 if(started&&!paused&&!panel&&!e.metaKey&&globalThis.games?.mutes(e.code)){e.preventDefault();return}
 if(started&&!paused&&!panel&&!e.repeat&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!globalThis.godMode?.active){
  if(!s.walk&&!e.shiftKey&&globalThis.tripGuide?.key(e.code)){e.preventDefault();return}
  if(!s.walk&&globalThis.shipCabin?.key(e.code,e.shiftKey)){e.preventDefault();return}
  if(s.rover?.sub&&['KeyR','KeyL'].includes(e.code)){
   e.preventDefault();e.code==='KeyR'?submarine.flood():submarine.lamps();return
  }
  if(e.code==='F1'&&globalThis.fieldGuide){e.preventDefault();fieldGuide.open();return}
  if(s.walk&&!s.rover&&((e.code==='KeyF'&&(globalThis.plumbing?.use?.()||globalThis.marketTrip?.use?.()))||
    (e.code==='KeyT'&&globalThis.cargo?.canThrow&&(cargo.throw(),true))||
    (e.code==='Backspace'&&!globalThis.fieldItems?.busy&&(globalThis.fieldItems?.letGo?.()||globalThis.cargo?.letGo?.()))||
    (e.code==='KeyG'&&globalThis.cargo?.grab?.()))){e.preventDefault();return}
 }
 if(['petName','wildSearch','worldName'].includes(e.target.id)&&e.code!=='Escape')return
 if(started&&!paused&&!panel&&s.walk&&e.shiftKey&&/^Digit[1-4]$/.test(e.code)&&!e.metaKey&&!e.ctrlKey&&!e.altKey){
  e.preventDefault();if(!e.repeat)trail.select({Digit1:15,Digit2:17,Digit3:18,Digit4:19}[e.code])
  return
 }
 if(started&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!e.shiftKey&&!paused&&!panel&&(!e.repeat&&globalThis.tripGuide?.key(e.code)||buggy.levelKey?.(e.code,e.repeat))){e.preventDefault();return}
 if(started&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!paused&&!panel&&fieldcraft.adjust?.(e.code,e.shiftKey)){e.preventDefault();return}
 if(e.metaKey||e.altKey||e.repeat||!started||$('ranger')?.open)return
 const k=e.code
 if(!paused&&!panel&&!s.walk&&!e.ctrlKey&&e.shiftKey&&k==='KeyH'){e.preventDefault();handlers.FlyHome();return}
 if(!paused&&!panel&&k==='KeyY'&&globalThis.fieldItems?.take?.()){e.preventDefault();return}
 if(!paused&&!panel&&k==='KeyY'&&$('zooGate')?.hidden===false&&$('zooGate').dataset?.civic==='1'){
  e.preventDefault();$('zooGate').click();return
 }
 if(!paused&&!panel&&k==='KeyL'&&s.walk&&trail.beamMode==='Trench'){if(!e.repeat)forge.trench.choose();e.preventDefault();return}
 if(!paused&&!panel&&k==='KeyL'&&s.walk&&trail.spadeMode==='Level'){if(!e.repeat)forge.grade.choose();e.preventDefault();return}
 if(!paused&&!panel&&!e.ctrlKey&&!e.shiftKey&&globalThis.playControls?.key(k)){e.preventDefault();return}
 if(!paused&&!panel&&!e.ctrlKey&&e.shiftKey&&k==='KeyM'&&globalThis.waymarks){e.preventDefault();waymarks.mark();return}
 if(!paused&&!panel&&globalThis.garden?.groundKey(k)){e.preventDefault();return}
 if(!paused&&!panel&&!e.ctrlKey&&e.shiftKey&&k==='KeyP'&&globalThis.fieldPhone){
  e.preventDefault();if(!e.repeat)fieldPhone.toggle();return
 }
 if(!paused&&!panel&&!e.ctrlKey&&e.shiftKey&&k==='KeyO'&&globalThis.eventViewer){
  e.preventDefault();eventViewer.toggle();return
 }
 if(!paused&&!panel&&s.walk&&(s.body||0)===(globalThis.groundId||0)&&!e.ctrlKey&&e.shiftKey&&k==='KeyC'&&globalThis.pocketPhone&&!canSink(true)){
  e.preventDefault();trail.select(16);return
 }
 if(!paused&&!panel&&s.walk&&e.shiftKey&&k==='KeyJ'){e.preventDefault();globalThis.garden?.onFoot();return}
 if(!paused&&!panel&&s.walk&&e.shiftKey&&k==='KeyU'&&!e.repeat&&globalThis.fieldCheck?.unwrap?.()){e.preventDefault();return}
 if(!paused&&!panel&&s.walk&&e.shiftKey&&k==='KeyI'&&!e.repeat&&trail.assess()){e.preventDefault();return}
 if(!paused&&!panel&&globalThis.fieldItems?.busy){e.preventDefault();fieldItems.controls(k);return}
 if(k==='Period'&&e.shiftKey&&!paused&&!panel&&typeof waterLab!=='undefined'&&waterLab.active){
  e.preventDefault();waterLab.exit();return
 }
 if(!paused&&!panel&&landingSpeed.key(k)){e.preventDefault();return}
 if(!paused&&k==='F2'&&e.shiftKey){e.preventDefault();handlers.Beacon();return}
 if(!paused&&!panel&&!e.ctrlKey&&['Equal','Minus','NumpadAdd','NumpadSubtract','Backslash'].includes(k)){
  lensZoom(k==='Backslash'?0:k==='Minus'||k==='NumpadSubtract'?1:-1)
  e.preventDefault();return
 }
 if(k==='Backquote'&&!paused&&!panel&&!s.walk&&!s.landed){e.preventDefault();toggleCourse();return}
 if(k==='Escape'&&companions.armed){companions.arm(false);keys.KeyL=false;return}
 if(s.homing&&!s.trip&&k==='Escape'&&!panel&&!paused){flightDeck.cancel(s);displays();return}
 // C goes down in the air and in water. Ctrl + C is then the tool's own C,
 // such as copying wood.
 if(k==='KeyC'&&!paused&&!panel&&canSink(e.shiftKey)){
  if(!e.ctrlKey){e.preventDefault();keys.KeyC=true;keys.KeyCStart=e.timeStamp;flightKey(k);return}
  if(s.walk&&!s.rover&&(trail.key(k)||fieldcraft.key(k)))e.preventDefault()
  return
 }
 if(e.ctrlKey)return
 if(!paused&&!panel&&s.walk&&(s.wings||s.swim||e.shiftKey&&canPlunge(s))&&k==='KeyX'&&!(typeof trail!=='undefined'&&trail.removing)){keys.KeyX=true;e.preventDefault();return}
 if(!paused&&!panel&&s.skydive&&['Space','KeyY','Digit0'].includes(k)){e.preventDefault();leap();return}
 if(!paused&&!panel&&s.rover?.tractor&&k==='KeyF'){e.preventDefault();if(!e.repeat)buggy.plow();return}
 if(!paused&&!panel&&s.rover&&k==='KeyY'){e.preventDefault();if(!e.repeat)buggy.toggle();return}
 if(!paused&&!panel&&s.walk&&s.body===(globalThis.groundId||0)&&k==='KeyR'&&e.shiftKey){companions.ride();e.preventDefault();return}
 if(!paused&&!panel&&s.walk&&k==='KeyY'&&!e.repeat&&buggy.board()){e.preventDefault();return}
 if(!paused&&!panel&&s.walk&&!s.rover&&!s.riding&&k==='KeyY'&&!e.repeat&&companions.quickRide?.()){e.preventDefault();return}
 if(!paused&&!panel&&s.riding&&['KeyY','KeyV','Backquote'].includes(k)){
  if(!e.repeat){if(k==='Backquote')companions.frontView();else handlers[k]()}
  e.preventDefault();return
 }
 if(!paused&&!panel&&!e.shiftKey&&globalThis.mounts?.active&&mounts.key(k)){e.preventDefault();return}
 if(!paused&&!panel&&!e.shiftKey&&k==='KeyF'&&!e.repeat&&globalThis.mounts?.ask?.()){e.preventDefault();return}
 if(!paused&&!panel&&typeof giants!=='undefined'&&giants.interact(k)){e.preventDefault();return}
 if(!paused&&!panel&&s.walk&&(s.body||0)===(globalThis.groundId||0)&&!s.trip&&e.shiftKey&&k==='KeyF'){
  e.preventDefault()
  if(!fieldcraft.padMove(true))notify('Aim at placed wood to nudge')
  return
 }
 if(!paused&&!panel&&s.walk&&(s.body||0)===(globalThis.groundId||0)&&!s.trip&&e.shiftKey&&k==='KeyB'){trail.select(10);e.preventDefault();return}
 if(!paused&&!panel&&typeof trail!=='undefined'&&trail.key(k)){e.preventDefault();return}
 if(!paused&&!panel&&fieldcraft.key(k)){e.preventDefault();return}
 if(!paused&&!panel&&!e.shiftKey&&k==='KeyY'&&globalThis.mounts?.key(k)){e.preventDefault();return}
 if(!paused&&panel&&k==='Escape'){openPanel('');return}
 if(panel&&(k==='Enter'||k==='Space')&&$('drawer').contains(document.activeElement))return
 if(k==='Escape'&&!paused){e.preventDefault();openSettings();return}
 if(k==='Escape'&&$('menu').open&&!e.defaultPrevented&&!document.activeElement?.closest?.('dialog:not(#menu),#padText,#worldPrompt')){
  e.preventDefault();closeMenuPage();return
 }
 if(paused)return
 if(panel&&['KeyY','KeyE','KeyQ','KeyL','KeyR','KeyT','KeyW','KeyA','KeyS','KeyD','Space','KeyX'].includes(k))openPanel('')
 if(handlers[k]){handlers[k]();e.preventDefault();return}
 if(['KeyW','KeyS','KeyA','KeyD','KeyQ','KeyE','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','ShiftLeft','ShiftRight','Space','KeyX'].includes(k)){
  if(s.trip||panel||s.homing)return
  e.preventDefault();shiftPress(k,e.timeStamp);keys[k]=true;keys[k+"Start"]=e.timeStamp
  if(s.walk){if(k==='Space')leap();return}
  flightKey(k)
 }
}
window.onkeyup=e=>{
 if(e.code==='ArrowRight'&&landingSpeed.release())return
 const k=e.code,start=keys[k+'Start']
 if(keys[k]&&start>=lastTime&&s.walk&&!paused&&!panel&&!footTap&&/^(Key[WASDQE]|Arrow.*)$/.test(k)){
  // A complete tap between display frames still earns a simulation step.
  footTap={actor:s,keys,ctrl:walkInput(),duration:Math.max(DT,Math.min(.12,(e.timeStamp-start)*.001))}
 }
 if(keys[k]&&start>=lastTime&&!s.walk&&!paused&&!panel&&!flightTap&&/^(Key[WASDQEXC]|Space|Arrow.*)$/.test(k)){
  flightTap={keys,ctrl:navInput(),duration:Math.max(.025,Math.min(.18,(e.timeStamp-start)*.001))}
 }
 keys[k]=false
}
window.onblur=()=>{landingSpeed.close();keys={};drag=null;joyX=joyY=0;releaseSteering()}
document.addEventListener('visibilitychange',()=>{if(document.hidden && started&&!paused){menu(true)}})
canvas.oncontextmenu=e=>{if(!s.walk||trail.rifle||trail.pocket||trail.beaming||fieldcraft.pointing)e.preventDefault()}
function lensZoom(step){
 if(s.trip)return
 // The sight has its own steps.
 if(s.walk&&s.scoped)return giants.power(-step)
 // Move the eye along the chase boom. Only an intentional first-person
 // lens adjustment changes the projection, including in orbit.
 const foot=s.walk&&walkingThird()&&!s.scoped,chase=!s.walk&&!firstPerson
 const field=foot?'walkDistance':chase?'zoomDistance':s.walk?'lens':s.h>55000?'spaceLens':'cockpitLens'
 const home=foot?3.75:chase?28:1
 const old=s[field]||home
 const next=step?Math.max(foot?2:chase?18:.28,Math.min(foot?10:chase?55:1.55,old*Math.exp(.125*step))):home
 if((foot||chase)&&next!==old)chaseTweens.set(s,{from:chaseDistance(s,foot),foot,time:s.time})
 s[field]=next
 const label=foot||chase?'Chase · '+next.toFixed(foot?1:0)+' m':'Zoom · '+(1/next).toFixed(2)+'×'
 const readout=$('lensValue');readout.textContent=label
 readout.hidden=!!noticeState;clearTimeout(lensZoom.timer);lensZoom.timer=setTimeout(()=>readout.hidden=true,1600)
}
// One step a notch. A trackpad sends dozens of small ones.
let sightStep=0
canvas.addEventListener('wheel',e=>{
 if(paused||panel||e.ctrlKey||!e.deltaY)return
 e.preventDefault()
 if(s.walk&&!s.trip&&globalThis.lodestone?.holding){lodestone.reach(-Math.sign(e.deltaY)*Math.min(.8,Math.abs(e.deltaY)*.008));return}
 // A momentum scroll can outlast the menu that received it. Keep the
 // handheld camera fixed unless the player explicitly uses the zoom keys.
 if(s.trip||(s.walk?!walkingThird()&&!s.scoped:firstPerson))return
 if(s.scoped&&e.timeStamp-sightStep<140)return
 sightStep=e.timeStamp
 lensZoom(Math.sign(e.deltaY))
},{passive:false})
// Relative motion lets a held right button steer through unlimited turns.
// Embedded browsers without pointer lock still use ordinary captured drags.
let steering=false
function releaseSteering(){
 steering=false;keys.both=false
 if(!s.walk&&document.pointerLockElement===canvas)document.exitPointerLock()
}
function mouseSteer(x,y){
 if(globalThis.shipCabin?.active)return shipCabin.look(x*.0038,y*.0038)
 if(s.homing||!x&&!y)return
 if(s.landed||s.scenic){panShip(s,x*.0044,y*.0038);return}
 manual()
 s.freeLook=false
 steerMount(s,x*.0044,y*.0038)
}
canvas.addEventListener('mousedown',e=>{
 // Pointerdown only fires for the first button in a chord. Handle the
 // second press as well, so holding aim never blocks the next shot.
 if(s.walk&&!paused&&!panel&&!s.trip&&!s.homing&&trail.rifle){
  if(e.button===2){giants.zoom(true,'mouse');e.preventDefault()}
  if(e.button===0&&(e.buttons&2)){giants.fire();e.preventDefault()}
  return
 }
 if(s.walk&&!paused&&!panel&&!s.trip&&trail.pocket&&e.button===2){pocketPhone.flip();e.preventDefault();return}
 if(s.walk&&!paused&&!panel&&trail.beaming&&e.button===2){lodestone.hurl();e.preventDefault();return}
 if(paused||panel||s.walk||s.trip)return
 if(e.button===2){
  steering=true
  try{canvas.requestPointerLock?.()?.catch(()=>{})}catch{}
 }
 if((e.buttons&3)===3){keys.both=true;flightKey('KeyW')}
})
window.addEventListener('mouseup',e=>{
 if(e.button===2)releaseSteering()
 if(e.button===0)keys.both=false
})
canvas.onpointerdown=e=>{
 if(panel){openPanel('');return}
 if(paused||s.trip||s.homing)return
 // A second finger must not fight the first one over the view.
 if(drag?.id!=null&&drag.id!==e.pointerId&&e.pointerType==='touch')return
 // A finger on the view looks around. Only a tap that stays put uses the
 // hand, so turning never swings, throws or takes out a tool.
 if(s.walk&&e.pointerType==='touch'&&!fieldcraft.placing&&!fieldcraft.binding){
  if(companions.pointer(e))return
  e.preventDefault()
  drag={cx:e.clientX,cy:e.clientY,x:e.clientX,y:e.clientY,id:e.pointerId,look:true,at:performance.now()}
  try{canvas.setPointerCapture(e.pointerId)}catch{}
  return
 }
 if(s.walk&&e.button===0&&globalThis.cargo?.carrying){
  e.preventDefault();if(cargo.canThrow)cargo.throw();return
 }
 // With the axe or wood in hand, the right button frees the pointer for the
 // buttons on screen and takes it back.
 if(s.walk&&e.button===2&&e.pointerType==='mouse'&&canvas.requestPointerLock&&fieldcraft.pointing){
  e.preventDefault()
  if(document.pointerLockElement===canvas)document.exitPointerLock()
  else try{canvas.requestPointerLock()?.catch(()=>{})}catch{}
  return
 }
 // Keep the packets and clock clickable while aiming with the hoe.
 if(globalThis.garden?.walking){
  e.preventDefault()
  if(e.button===0)garden.press('pointer',document.pointerLockElement!==canvas)
  if(document.pointerLockElement===canvas)return
  drag={cx:e.clientX,cy:e.clientY,x:e.clientX,y:e.clientY,garden:true,id:e.pointerId}
  try{canvas.setPointerCapture(e.pointerId)}catch{}
  return
 }
 if(s.walk&&e.button===0&&globalThis.mounts?.driving&&(e.pointerType!=='mouse'||document.pointerLockElement===canvas||!canvas.requestPointerLock)){e.preventDefault();mounts.strike('hammer');return}
 if(s.walk&&e.button===0&&!trail.beaming&&globalThis.fieldStation?.press?.()){e.preventDefault();return}
 if(s.walk&&e.button===0&&!trail.beaming&&globalThis.fieldItems?.primary?.()){e.preventDefault();return}
 if(s.walk&&(fieldcraft.placing||fieldcraft.binding)){
  // Leave the pointer free to reach the dock. Only a tap places wood.
  drag={cx:e.clientX,cy:e.clientY,x:e.clientX,y:e.clientY,building:true,binding:fieldcraft.binding,id:e.pointerId}
  try{canvas.setPointerCapture(e.pointerId)}catch{}
  e.preventDefault();return
 }
 if(companions.pointer(e))return
 if(s.walk&&trail.rifle&&e.button===2){giants.zoom(true,'mouse');return}
 if(s.walk&&!s.rover&&!s.riding&&!s.exitHop&&e.button===0&&((typeof trail!=='undefined'&&trail.press())||fieldcraft.holdAxe('p'+e.pointerId)))e.preventDefault()
 if(globalThis.shipCabin?.active&&e.button===1){shipCabin.center();return}
 if(!s.walk&&e.button===1){e.preventDefault();recenter();return}
 if(s.walk&&e.pointerType==='mouse'&&canvas.requestPointerLock&&!globalThis.games?.pointer){
  try{canvas.requestPointerLock()?.catch(()=>{})}catch{}
 }
 if(!s.walk&&e.button===0&&document.pointerLockElement===canvas&&giants.canFly()){giants.fire();return}
 if(document.pointerLockElement===canvas)return
 try{canvas.setPointerCapture(e.pointerId)}catch{}
 drag={cx:e.clientX,cy:e.clientY,x:e.clientX,y:e.clientY,steer:e.button===2||(e.pointerType!=='mouse'&&!s.course)}
}
function tapView(){
 if(globalThis.mounts?.driving){mounts.strike('hammer');return}
 if(globalThis.cargo?.carrying){if(cargo.canThrow)cargo.throw();return}
 if(globalThis.garden?.walking){garden.press('pointer',true);garden.release('pointer',true);return}
 if(trail.beaming){lodestone.tap();return}
 if(globalThis.fieldStation?.press?.()||globalThis.fieldItems?.primary?.())return
 // The rifle and eggs keep to their button. Empty hands stay empty.
 if(s.rover||s.riding||s.exitHop||trail.rifle||trail.spawnEgg||trail.hand<0)return
 trail.press();trail.stopBeam('pointer',true);fieldcraft.releaseAxe('pointer')
}
canvas.onpointerup=e=>{
 if(drag?.id!=null&&drag.id!==e.pointerId)return
 if(drag?.look){
  const still=!drag.moved&&performance.now()-drag.at<300
  drag=null
  if(still&&s.walk&&!paused&&!panel)tapView()
  return
 }
 if(globalThis.shipCabin?.active){drag=null;return}
 if(drag?.garden){
  if(drag.id!==e.pointerId)return
  if(globalThis.garden?.walking&&e.button===0)garden.release('pointer',!drag.moved&&Math.hypot(e.clientX-drag.cx,e.clientY-drag.cy)<5)
  drag=null;return
 }
 if(drag?.building){
  if(drag.id!==e.pointerId)return
  if(!drag.moved&&Math.hypot(e.clientX-drag.cx,e.clientY-drag.cy)<5&&e.button===0){
   if(drag.binding&&fieldcraft.binding)fieldcraft.bindPointer(e.clientX,e.clientY,true)
   else if(!drag.binding&&fieldcraft.placing){
    // A click on the view takes the mouse back.
    const choosing=fieldcraft.choosing
    fieldcraft.beamKey('KeyF')
    if(!choosing&&e.pointerType==='mouse'&&document.pointerLockElement!==canvas)try{canvas.requestPointerLock?.()?.catch(()=>{})}catch{}
   }
  }
  drag=null;return
 }
 if(drag&&!drag.moved&&Math.hypot(e.clientX-drag.cx,e.clientY-drag.cy)<5&&!s.landed&&e.button===0){
  if(giants.canFly()&&!moonTarget(drag.cx,drag.cy))giants.fire()
  else aimTarget(drag.cx,drag.cy)
 }
 drag=null
}
document.addEventListener('mousemove',e=>{
 if(steering&&!s.walk&&!s.trip&&!paused&&!panel&&document.pointerLockElement===canvas){
  if(e.buttons&2)mouseSteer(e.movementX,e.movementY)
  else releaseSteering()
 }
 if(s.walk&&!paused&&document.pointerLockElement===canvas){
  turnWalker(s,e.movementX*(s.scoped?.00215*(globalThis.marksman?.mouse()??1):trail.rifle?.00335*(globalThis.marksman?.hip()??1):.0026));s.tilt=Math.max(-1.34,Math.min(1.54,s.tilt+e.movementY*(s.scoped?.00215*(globalThis.marksman?.mouse()??1):trail.rifle?.00335*(globalThis.marksman?.hip()??1):.0026)))
 }
})
canvas.onpointermove=e=>{
 if(document.pointerLockElement===canvas)return
 focusPoint=[e.clientX*dpr,e.clientY*dpr]
 if(s.walk&&fieldcraft.binding&&e.pointerType==='mouse')fieldcraft.bindPointer(e.clientX,e.clientY)
 if(s.walk&&fieldcraft.placing&&e.pointerType==='mouse'){
  if(!drag)fieldcraft.buildPointer((e.clientX-innerWidth/2)/innerHeight,.5-e.clientY/innerHeight)
  else if(drag.building&&Math.hypot(e.clientX-drag.cx,e.clientY-drag.cy)>3)fieldcraft.buildPointer(null)
 }
 if(!drag||paused||panel)return
 if(drag.id!=null&&drag.id!==e.pointerId)return
 const x=e.clientX-drag.x,y=e.clientY-drag.y
 drag.x=e.clientX;drag.y=e.clientY
 if(Math.hypot(e.clientX-drag.cx,e.clientY-drag.cy)>(drag.look?8:3)){
  drag.moved=true
  if(drag.garden)garden.release('pointer')
 }
 if(s.walk){
  turnWalker(s,x*(s.scoped?.00260*(globalThis.marksman?.mouse()??1):trail.rifle?.0041*(globalThis.marksman?.hip()??1):.0033));s.tilt=Math.max(-1.34,Math.min(1.54,s.tilt+y*(s.scoped?.00260*(globalThis.marksman?.mouse()??1):trail.rifle?.0041*(globalThis.marksman?.hip()??1):.0033)));return
 }
 if(s.trip)return
 if(!drag.moved)return
 if(globalThis.shipCabin?.active)return shipCabin.look(x*.004,y*.004)
 if(e.buttons&2||drag.steer)mouseSteer(x,y)
 else panShip(s,x*.005,y*.004)
}
canvas.onpointerleave=()=>{if(s.walk&&fieldcraft.binding)fieldcraft.bindPointer(null)}
canvas.onlostpointercapture=e=>{if(drag?.id!=null&&drag.id!==e.pointerId)return;if(drag?.garden)garden.release('pointer');drag=null}
for(const [id,code] of [['boost','ShiftLeft'],['ascend','Space'],['descend','KeyX']]){
 $(id).onpointerdown=e=>{
  if(s.walk||s.trip)return
  if(globalThis.shipCabin?.active){
   if(id==='ascend')return globalThis.fieldPhone?.toggle()
   if(id==='descend')return shipCabin.hover()
  }
  flightKey(code);keys[code]=true;$(id).setPointerCapture(e.pointerId)
 }
 $(id).onlostpointercapture=()=>keys[code]=false
}
// The browser keeps the Esc that frees the mouse or leaves full screen to
// itself. Tell that press from the game letting go, and act on it as on any
// other Esc, so one press is enough.
let letGo=false,lastEscape=-Infinity
if(document.exitPointerLock){
 const release=document.exitPointerLock
 document.exitPointerLock=function(){
  if(document.pointerLockElement)letGo=true
  return release.call(document)
 }
}
window.addEventListener('keydown',e=>{if(e.code==='Escape'&&e.isTrusted)lastEscape=performance.now()},true)
function swallowedEscape(){
 // Some browsers send the key as well. Losing the window is not a press.
 clearTimeout(swallowedEscape.timer)
 swallowedEscape.timer=setTimeout(()=>{
  if(!started||paused||performance.now()-lastEscape<400||!document.hasFocus()||document.activeElement?.tagName==='IFRAME')return
  canvas.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',code:'Escape',bubbles:true,cancelable:true}))
 },70)
}
{
 const page=(globalThis.voyage?.page||window).document||document
 page.addEventListener?.('fullscreenchange',()=>{
  if(page.fullscreenElement)return
  if(full.leaving)full.leaving=false
  else if(!mobileDisplay)swallowedEscape()
 })
}
document.addEventListener('pointerlockchange',()=>{
 const locked=document.pointerLockElement===canvas
 if(locked)letGo=false
 else if(!document.pointerLockElement&&!letGo)swallowedEscape()
 if(!locked)releaseSteering()
 else if(!s.walk&&!steering)document.exitPointerLock()
 drag=null;document.body.classList.toggle('locked',locked)
})
