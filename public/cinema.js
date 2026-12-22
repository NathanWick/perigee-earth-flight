// The film uses a dedicated renderer instance. Shots are in metres and
// seconds, independent of frame rate, the world clock and the player's save.
function gamoraCamera(t,w,h,m){
 const smooth=(a,b,x)=>{const v=Math.max(0,Math.min(1,(x-a)/(b-a)));return v*v*(3-2*v)}
 const mix=(a,b,u)=>a+(b-a)*u
 // Orbital cameras travel in a frame attached to the hull. After the
 // cloud cut positions are absolute river survey metres. Lead the bends
 // a little, then peel off to the clearing and bleed off forward speed.
 function path(y){
  return mix(m.channel(y),2.3,smooth(-164,-36,y))
 }
 function pose(){
  if(t<23)return Array(7).fill(0)
  if(t<29)return [0,0,0,0,t<26.25?-.08:-.3,.16*Math.sin((t-23)*1.8),t<26.25?160000:22000]
  const dock=m.landing(),d=Math.max(0,39-t)
  const y=t<34?-672-(34-t)*(180+11*(34-t)):
   t<39?-36-d*(27+d*(27.12-1.416*d)):-36*Math.max(0,1-(t-39)/3.62)**2.7
  const x=path(y)
  const angle=v=>Math.atan2(path(v+36)-path(v-36),72)
  const bank=Math.atan((angle(y+32)-angle(y-32))*1.5)*.59
  const yaw=mix(angle(y),-Math.PI*.5,smooth(39,42.9,t))
  const altitude=t<34?44+26*(34-t)+14*(34-t)**2:
    t<39?16+28*(1-smooth(34,36.35,t)):mix(16,dock,smooth(39,43,t))
  const pitch=t<34?-.1-.36*smooth(34,29,t):-.12*(1-smooth(34,36,t))+.13*smooth(37.7,39.6,t)*(1-smooth(39.6,42.5,t))
  return [x,y,altitude,yaw,pitch,bank*(1-smooth(38.4,39,t)),Math.max(0,altitude-dock)]
 }
 const ship=pose()

 const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0)
 const norm=a=>a.map(v=>v/Math.hypot(...a))
 const blend=(a,b,u)=>a.map((v,i)=>v+(b[i]-v)*u)
 const shot=(start,end,a,b)=>{
  const u=Math.max(0,Math.min(1,(t-start)/(end-start)))
  return blend(a,b,u*(.34+.66*u*(3-2*u)))
 }
 // Position, point of interest, horizontal angle of view.
 let p
 if(t<3)p=shot(0,3,[-5,-10,3.2,-1,1.4,1.42,58],[-2.8,-6,1.7,-1,1,1.28,57])
 else if(t<5.44)p=shot(3,5.44,[.16,-3.7,.64,-.22,-.58,.66,64],[-.68,-3.78,.56,-.18,-.38,1.05,68])
 else if(t<8.44)p=shot(5.44,8.44,[2.25,-3.54,1.31,.29,-.51,.84,58],[1.03,-2.95,1.72,.27,-.56,1.58,56])
 else if(t<11.6)p=shot(8.44,10.85,[-1.43,-4.3,.6,-.13,-.28,1.69,62],[.73,-4.7,.29,-1.17,-.37,2.98,73])
 else if(t<12.65)p=shot(11.6,12.65,[-.84,-2.54,1.55,-.03,-.28,1.81,55],[-1.1,-2.23,1.5,-.06,-.28,1.92,54])
 else if(t<13.85)p=shot(12.65,13.85,[-1,.1,3,-20,13.4,23,47],[-1,.1,3,-20,13.4,23,17])
 else if(t<15)p=shot(13.85,15,[-1.48,-2.24,2.84,0,-.27,1.83,50],[-1.3,-1.97,2.71,0,-.27,1.81,47])
 else if(t<18.18)p=shot(15,18,[8.2,-5.9,.16,-1.4,1,4.3,98],[10.5,-7.4,.4,1.4,.23,3.78,98])
 else if(t<23){
  // Climb through the dust and look back into the same exposed bowl.
  p=shot(18.18,23,[.1,-31,13.5,2.3,0,1.5,71],[31,-42,62,2.3,0,-1.8,68])
  const tremor=.58*Math.exp(-(t-18.18)*1.7)
  p[3]+=Math.sin(t*63)*tremor;p[5]+=Math.cos(t*47)*tremor
 }else if(t<26.25)p=shot(23,26.25,[-17,-9,4.6,0,1,0,68],[-7,-18,3.6,0,1,0,68])
 else if(t<29)p=shot(26.25,29,[-1.5,-16,6,0,1,0,71],[2,-14,7,0,1,-.8,71])
 else if(t<39){
  const [x,y,z,yaw,pitch]=ship
  const sweep=t<32?shot(29,32,[-9,-12,22,1,1,-1,67],[4,-16,14,0,1,-1,64]):
   t<34?shot(32,34,[15,-14,7,0,1,0,71],[11,-17,9,0,1,-1,69]):
   shot(34,39,[-2,-20,8,0,4,.5,71],[2,-22,10,0,3,-1,65])
  const a=yaw*(.22+.68*smooth(31,35,t))
  function pos(i){
   return [x+sweep[i]*Math.cos(a)+sweep[i+1]*Math.sin(a),
    y-sweep[i]*Math.sin(a)+sweep[i+1]*Math.cos(a),z+sweep[i+2]]
  }
  p=[...pos(0),...pos(3),sweep[6]]
 }else if(t<41.32){
  p=shot(39,41.32,[-32,-44,34,0,-24,7,76],[-24,-29,19,2,-1,1.2,76])
 }else if(t<43.74){
  p=shot(41.32,43.74,[-13,-17,1.5,2,0,2,63],[-10,-16,-2.32,1,0,-.28,61])
 }else if(t<46.9){
  p=shot(43.74,46.9,[-6.6,-8.9,1.75,.14,-.83,.54,56],[-8.33,-9.53,-2.19,-2.35,-4.35,-3.05,58])
 }else p=shot(46.9,50,[-7.77,-12.7,-3.41,-2.55,-4.89,-3.2,66],[-5.97,-12.78,-3.88,-4.04,-7.35,-3.07,60])
 if(t>=5.44&&t<7.78)p[5]-=.31*Math.sin(Math.PI*(t-5.44)/2.34)
 const eye=p.slice(0,3),front=norm(sub(p.slice(3,6),eye)),right=norm([front[1],-front[0],0])
 const up=[front[2]*right[1],-front[2]*right[0],right[0]*front[1]-right[1]*front[0]]
 const focal=w/(2*Math.tan(p[6]*Math.PI/360))
 const project=(x,y,z)=>{
  const d=sub([x,y,z],eye),depth=dot(d,front)
  if(depth<=.01)return null
  const k=focal/depth
  return [w*.5+dot(d,right)*k,h*.5-dot(d,up)*k,depth,k]
 }
 project.approach=m.approach(t)
 project.horizon=h*.5+focal*front[2]/Math.hypot(front[0],front[1])
 if(t>=23){
  const [x,y,z,yaw,pitch,bank]=ship
  const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),cb=Math.cos(bank),sb=Math.sin(bank)
  project.local=(u,v,k)=>{
   const across=u*cb+k*sb,vertical=k*cb-u*sb,along=v*cp-vertical*sp
   return project(x+across*cy+along*sy,y-across*sy+along*cy,z+v*sp+vertical*cp)
  }
  project.ship=project(x,y,z)
 }
 return {params:[...eye,0,0,0,focal,...right,...up,...front,...Array(8).fill(0),...ship],project}
}

function gamoraRenderer(canvas,m,hull){
 const w=canvas.width,h=canvas.height,ctx=canvas.getContext('2d',{alpha:false})
 const layer=document.createElement('canvas')
 layer.width=w;layer.height=h
 const stage=layer.getContext('2d')
 const pixels=new ImageData(new Uint8ClampedArray(m.memory.buffer,m.framebuffer(),w*h*4),w,h)
 const camera=new Float32Array(m.memory.buffer,m.camera(),31)
 new Uint8Array(m.memory.buffer,m.hull(),hull.byteLength).set(new Uint8Array(hull))
 const shade=ctx.createRadialGradient(w*.5,h*.46,h*.17,w*.5,h*.46,w*.56)
 shade.addColorStop(0,'#08052500');shade.addColorStop(1,'#09042060')
 return t=>{
  const {params,project}=gamoraCamera(t,w,h,m)
  const fx=t>=23&&t<29?cinemaOrbit:cinemaFx
  camera.set(params)
  m.scene(w,h,hull.byteLength/16,t)
  fx.sky(ctx,t,w,h,project)
  stage.putImageData(pixels,0,0)
  ctx.drawImage(layer,0,0)
  if(t>=29&&t<39)cinemaOrbit.jets(ctx,t,project)
  fx.front(ctx,t,w,h,project)
  ctx.fillStyle=shade;ctx.fillRect(0,0,w,h)
  const line=t>=11.76&&t<12.86?'What?':t>=13.86&&t<15.45?'Oh my gosh!':''
  if(line){
   ctx.save();ctx.textAlign='center';ctx.fillStyle='#fff4dd'
   ctx.font='bold '+(h*.052)+'px sans-serif'
   ctx.strokeStyle='#190e21';ctx.lineWidth=h*.009;ctx.lineJoin='round'
   ctx.strokeText(line,w*.5,h*.92);ctx.fillText(line,w*.5,h*.92);ctx.restore()
  }
  const fade=Math.max(0,1-t*2.75,(t-49.18)/.82)
  if(fade>0){ctx.fillStyle='rgba(9,5,20,'+Math.min(1,fade)+')';ctx.fillRect(0,0,w,h)}
 }
}

if(typeof document!=='undefined'&&document.getElementById('film'))globalThis.cinema=(()=>{
 const el=id=>document.getElementById(id),dialog=el('film'),screen=el('filmFrame')
 const play=el('filmPlay'),seekBar=el('filmTime'),status=el('filmStatus'),mute=el('filmMute')
 const end=50
 let paint=null,track=null,raf=0,idle=0,playing=false,time=0,anchor=0,last=-1,playID=0
 function chrome(){
  clearTimeout(idle)
  dialog.classList.remove('quiet')
  if(playing)idle=setTimeout(()=>dialog.classList.add('quiet'),2000)
 }
 function label(button,name,key){
  button.textContent=name
  if(typeof pad!=='undefined'&&pad.using){
   const hint=document.createElement('kbd')
   hint.textContent=pad.legend(key);button.append(hint)
  }
 }
 function labels(){
  label(play,playing?'Pause':time>=end?'Restart':'Play','A')
  label(mute,track?.muted?'Sound off':'Sound on','X')
  label(el('filmAgain'),'Replay','Y')
  label(el('filmExit'),'Close','B')
 }
 function draw(){
  if(!paint)return
  paint(time)
  last=time
  seekBar.value=time
  el('filmStamp').textContent='0:'+String(Math.floor(time)).padStart(2,'0')+' / 0:50'
 }
 function animate(){
  if(!playing)return
  time=Math.min(end,track.ended?end:track.paused?(performance.now()-anchor)*.001:track.currentTime)
  if(time>=end||time-last>=1/31||time<last)draw()
  if(time>=end)pause()
  else raf=requestAnimationFrame(animate)
 }
 function pause(){
  ++playID
  track?.pause()
  playing=false;cancelAnimationFrame(raf)
  labels();chrome()
 }
 function seek(t){
  if(!paint||!Number.isFinite(t))return
  time=Math.max(0,Math.min(t,end))
  anchor=performance.now()-time*1000
  track.currentTime=time
  draw()
  if(time>=end)pause()
  else{labels();chrome()}
 }
 function resume(){
  if(!paint||playing)return
  if(time>=end)seek(0)
  playing=true;anchor=performance.now()-time*1000
  const token=++playID
  track.currentTime=time
  track.play().catch(()=>{
   // Some browsers block sound following gamepad input. Keep the film
   // usable and allow a user gesture to enable sound at the current cue.
   if(playID===token){track.muted=true;labels()}
  })
  labels();chrome();raf=requestAnimationFrame(animate)
 }
 function toggle(){if(playing)pause();else resume()}
 function replay(){seek(0);resume()}
 function sound(){
  if(!track)return
  track.muted=!track.muted
  if(playing&&track.paused&&!track.muted){pause();resume()}
  labels();chrome()
 }
 async function bytes(url){
  const r=await fetch(url)
  if(!r.ok)throw Error('Scene component unavailable')
  return r.arrayBuffer()
 }
 async function open(){
  if(dialog.open)return
  status.textContent='Loading scene…'
  time=0;last=-1;seekBar.value=0
  el('filmStamp').textContent='0:00 / 0:50'
  const music=track=new Audio('./gamora.mp3?v=173')
  music.muted=typeof audio!=='undefined'&&!audio
  music.preload='auto'
  dialog.showModal();labels();chrome()
  try{
   const [native,hull]=await Promise.all([
    bytes('./cinema.wasm?v=192').then(buffer=>WebAssembly.instantiate(buffer)),
    (typeof earthBoot!=='undefined'&&earthBoot.hull)||bytes('./hull.bin?v=117'),
    import('./cinema-fx.js?v=173'),
    import('./cinema-orbit.js?v=173').then(()=>cinemaOrbit.prepare())
   ])
   if(track!==music)return
   screen.width=innerWidth<800?896:1280
   screen.height=screen.width*7/16
   paint=gamoraRenderer(screen,native.instance.exports,hull)
   draw();status.textContent=''
   if(!document.hidden)resume()
  }catch(e){
   if(track===music){status.textContent='Scene unavailable. Close to return to your game.';console.error(e)}
  }
 }
 function close(){
  pause();paint=null
  if(track){track.removeAttribute('src');track.load();track=null}
  screen.width=screen.height=1
  dialog.close()
 }
 function controller(pressed){
  if(pressed[1]||pressed[9])return close()
  if(pressed[0])toggle()
  else if(pressed[2])sound()
  else if(pressed[3])replay()
  else if(pressed[14]||pressed[4])seek(time-3)
  else if(pressed[15]||pressed[5])seek(time+3)
  if(pressed.some(Boolean)){labels();chrome()}
 }
 window.addEventListener('keydown',e=>{
  if(!dialog.open)return
  e.stopImmediatePropagation();chrome()
  if(e.key==='Tab')return
  e.preventDefault()
  if(e.key==='ArrowRight'||e.key==='ArrowLeft')seek(time+(e.key==='ArrowLeft'?-3:3))
  else if(!e.repeat){
   if(e.key==='Escape')close()
   else if(e.key==='Enter'&&document.activeElement.tagName==='BUTTON')document.activeElement.click()
   else if(e.code==='Space'||e.key==='Enter')toggle()
   else if(e.code==='KeyM')sound()
   else if(e.code==='KeyR')replay()
  }
 },true)
 document.addEventListener('visibilitychange',()=>{if(dialog.open&&document.hidden)pause()})
 dialog.oncancel=e=>{e.preventDefault();close()}
 dialog.onpointermove=chrome
 el('openCinema').onclick=open
 el('filmExit').onclick=close;el('filmAgain').onclick=replay
 seekBar.oninput=()=>seek(seekBar.valueAsNumber)
 screen.onclick=play.onclick=toggle;mute.onclick=sound
 return {get active(){return dialog.open},get time(){return time},get playing(){return playing},pad:controller}
})()
