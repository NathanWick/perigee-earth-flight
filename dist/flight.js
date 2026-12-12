'use strict'
const $=s=>document.getElementById(s),canvas=$('space'),ctx=canvas.getContext('2d',{alpha:false})
let s=initial(),keys={},drag=null,hidden=false,paused=false,firstPerson=false,started=false,audio=false,ac,engine,amp,wind,sw,sh,W,H,dpr,lastTime=0,scene=null,frame=null,ready=false,rendering=false,renderMS=0,renderStart=0,toastTimer=0
const worker=new Worker('world.js')
const bitmap=name=>new Promise((ok,fail)=>{const img=new Image();img.onload=()=>ok(img);img.onerror=fail;img.src=name})
let galaxy,ship
function resize(){
 sw=innerWidth;sh=innerHeight;dpr=Math.min(2,devicePixelRatio,2400/sw)
 W=canvas.width=Math.round(sw*dpr);H=canvas.height=Math.round(sh*dpr)
 let c=$('compass');c.width=c.clientWidth*2;c.height=c.clientHeight*2
}
resize();onresize=resize
function failure(e){if(!$('phase')){notify('Reload to recover flight');console.error(e);return}$('phase').textContent='Flight unavailable · Reload to retry';console.error(e)}
worker.onerror=failure
worker.onmessage=e=>{
 let m=e.data
 if(m.error)return failure(m.error)
 if(m.ready){ready=true;requestScene();return}
 rendering=false
 renderMS=mix(renderMS||40,performance.now()-renderStart,.23)
 if(scene)scene.close();scene=m.img;frame=m.p
 if(!started && galaxy){started=true;setTimeout(()=>$('load').remove(),800);$('load').style.opacity=0;$('load').style.pointerEvents='none';lastTime=performance.now();requestAnimationFrame(loop)}
}
Promise.all([bitmap('galaxy.webp'),bitmap('ship.png')]).then(([a,b])=>{galaxy=a;ship=b;requestScene()}).catch(failure)
function requestScene(){
 if(!ready||!galaxy||rendering || (s.landed && frame?.h===6 && performance.now()-renderStart<300))return
 let q=view(s)
 // Filter the render budget so controls never trigger an abrupt LOD swap.
 let flightPixels=mix(315000,430000,smooth(900,9600,q.h))
 let orbitalPixels=mix(1280000,2010000,1-smooth(0,.25,Math.abs(s.bank)))
 let limit=mix(flightPixels,orbitalPixels,smooth(55000,205000,q.h))
 limit=mix(750000,limit,smooth(6,17,q.h))
 limit*=1-.32*smooth(75,180,renderMS)*(1-smooth(65000,205000,q.h))
 
 let factor=Math.min(1,Math.sqrt(limit/W/H))
 q.w=Math.round(W*factor);q.hgt=Math.round(H*factor)
 renderStart=performance.now();rendering=true;worker.postMessage(q)
}
function gradient(x,y,rad,stops,ratio=1,rot=0){
 ctx.save();ctx.translate(x,y);ctx.rotate(rot);ctx.scale(1,ratio)
 let g=ctx.createRadialGradient(0,0,0,0,0,rad)
 for(const [t,c] of stops)g.addColorStop(t,c)
 ctx.fillStyle=g;ctx.fillRect(-rad,-rad,2*rad,2*rad);ctx.restore()
}
const angle=a=>Math.atan2(Math.sin(a),Math.cos(a))
function limb(x,p){
 let K=1-(R/(R+p.h))**2,A=Math.cos(p.pitch)*Math.cos(p.roll),B=Math.sin(p.pitch)-Math.cos(p.pitch)*x*Math.sin(p.roll),den=A*A-K
 return horizonY(A,B,K,x)
}
function backdrop(p){
 let f=H/p.fov,air=1-smooth(9500,67000,p.h),blue=1-smooth(5000,32000,p.h),az=angle(p.yaw)
 ctx.fillStyle='#03050e';ctx.fillRect(0,0,W,H)
 if(air<1){
  ctx.save();ctx.translate(W*.5,H*.5);ctx.rotate(p.roll)
  let gw=f*TAU,gh=gw*galaxy.height/galaxy.width,dx=-gw*.5-az*f,dy=-gh*.5+f*(p.pitch-.39)
  for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++){
   let x=dx+j*gw,y=dy+k*gh
   if(x<W*.65 && x+gw>-W*.65 && y<H*.86&&y+gh>-H*.86)ctx.drawImage(galaxy,x,y,gw+.5,gh+.5)
  }
  ctx.restore()
 }
 if(air>0){
  let horizon=H*.5-f*Math.tan(p.pitch)
  let g=ctx.createLinearGradient(0,horizon-f*1.02,0,horizon+f*.06)
  g.addColorStop(0,'#09397f');g.addColorStop(.65,'#377dc5');g.addColorStop(.91,'#89b7e4');g.addColorStop(1,'#c2d5eb')
  ctx.globalAlpha=air;ctx.fillStyle=g;ctx.fillRect(0,0,W,H);ctx.globalAlpha=1
  if(blue>0){
   ctx.globalAlpha=blue*.47
   for(let j=0;j<65;j++){
    let pos=angle(79.64*j-az+p.time*.00045),y=horizon-f*(.06+.52*(.5+.5*Math.sin(j*8.648)))
    if(Math.abs(pos)>W/f*.7+.6)continue
    gradient(W/2+pos*f,y,f*(.16+.13*Math.sin(51.74*j)),[[0,'#f1f7ffb8'],[.58,'#f6faff66'],[1,'#edf8ff00']],.16)
   }
   ctx.globalAlpha=1
  }
 }
 ctx.drawImage(scene,0,0,W,H)
 // Light spilling over the atmosphere at sunrise
 let sx=angle(-Math.min(.401,.29*W/f)-az),x=W*.5+f*Math.tan(sx),y=H*.5+f*(limb(Math.tan(sx),p)-.014-.37*air)
 if(Math.abs(sx)<1.42 && y>-H && y<1.4*H){
  ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=1-.38*air
  gradient(x,y,f*.62,[[0,'#fff6c8ed'],[.06,'#ff9131be'],[.19,'#ff78245e'],[.47,'#ff592221'],[1,'#fd4d0800']])
  let slope=Math.atan((limb(Math.tan(sx)+.005,p)-limb(Math.tan(sx)-.005,p))*100)
  gradient(x,y,f*.53,[[0,'#ffecdbe0'],[.23,'#ff893fac'],[.6,'#ff66202a'],[1,'#ff351300']],.091,slope)
  gradient(x,y,f*.38,[[0,'#fff6d0ff'],[.07,'#ffde74ec'],[.25,'#ff992b91'],[1,'#ff490000']],.022)
  gradient(x,y,f*.11,[[0,'#ffffffff'],[.15,'#fffbeaef'],[.4,'#ffae54a3'],[1,'#ff611000']])
  gradient(x,y,f*.34,[[0,'#fff5ee96'],[.49,'#ffc16425'],[1,'#ff941200']],.01,-.012)
  for(let i=0;i<15;i++)gradient(x,y,f*(i%3===0?.143:.069),[[0,'#ffdd9166'],[1,'#fc861400']],.016,i*1.97)
  ctx.fillStyle='white';ctx.beginPath();ctx.arc(x,y,f*.015,0,TAU);ctx.fill()
  ctx.globalAlpha=.44
  for(let [d,l,c] of [[.37,.031,'#bf5f343a'],[.52,.015,'#5e59a650'],[1.24,.051,'#558ed223'],[1.68,.095,'#4088ce12']]){
   gradient(x+d*(W/2-x),y+d*(H/2-y),f*l,[[0,c],[.85,c],[1,'#758fff00']])
  }
  ctx.restore()
 }
 if(p.h<9500){
  let a=smooth(9500,5300,p.h)*smooth(2800,5100,p.h)
  ctx.fillStyle='rgba(234,244,255,'+(a*.72)+')';ctx.fillRect(0,0,W,H)
 }
}
function entry(){
 let heat=smooth(139000,80000,s.h)*smooth(28000,58000,s.h)*smooth(1100,3000,s.v)
 if(heat===0)return
 ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=heat*.74
 let n=H*Math.min(.3,W/H*.31),x=W*.5,y=H*.67
 for(let k of [-1,1]){
  gradient(x+k*n*.8,y,n*.77,[[0,'#ffb255ae'],[.36,'#ff5a1459'],[1,'#ff3e0600']],.37,k*1.0)
  gradient(x+k*n*.94,y+34,n*.56,[[0,'#ffb547b9'],[.19,'#ff731563'],[1,'#ff2c0000']],.095,k*1.13)
 }
 for(let j=0;j<72;j++){
  let f=(s.time*(.94+.4*Math.sin(j*31))+j*.797)%1,k=j%2?1:-1
  let a=k*(n*(.62+.26*Math.cos(j*1332))+.65*f*H),b=H*(f*.55-.109+.11*Math.sin(j*1134))
  ctx.globalAlpha=heat*Math.sin(f*Math.PI)*.62
  ctx.strokeStyle=j%4?'#ff8139':'#fffac6';ctx.lineWidth=1.5*dpr
  ctx.beginPath();ctx.moveTo(x+a,y+b);ctx.lineTo(x+a+k*H*.065,y+b+H*.055);ctx.stroke()
 }
 ctx.restore()
}
function jet(){
 let power=Math.max(0,s.thrust),sway=Math.sin(s.time*1.13)
 let size=Math.min(W*.63,H*.584)*(1-power*.13),l=smooth(0,10,s.h)
 let cx=W*.5+s.bank*size*.077,cy=H*.664+l*(size*.006*sway+size*.038*s.pitch)
 ctx.save();ctx.translate(cx,cy);ctx.rotate(.47*s.bank+sway*.009*l)
 ctx.scale(size/720,size/720)
 if(s.h<50){ctx.globalAlpha=smooth(50,0,s.h);gradient(0,96+s.h*2,330,[[0,'#01030ed0'],[.7,'#0203136b'],[1,'#02031300']],.17);ctx.globalAlpha=1}
 ctx.drawImage(ship,-360,-168.75,720,337.5)
 ctx.globalCompositeOperation='lighter'
 for(let k of [-1,1]){
  let x=k*86,y=54,amount=l*(1+s.thrust*.59),len=(1+power*1.6)*(.94+Math.sin(s.time*23)*.06)
  ctx.globalAlpha=Math.min(1,amount)
  gradient(x,y,98,[[0,'#c6ffffef'],[.21,'#41ccfff4'],[.45,'#008dff9c'],[1,'#005bff00']])
  gradient(x,y,163,[[0,'#68dafff1'],[.37,'#25baff6c'],[1,'#004fff00']],.025)
  gradient(x,y+21*len,27,[[0,'#99eeffba'],[.4,'#18acff97'],[1,'#005bff00']],2*len,-k*.1)
  gradient(x,y+44*len,15,[[0,'#8ffbff63'],[1,'#132cff00']],3.3*len,-k*.13)
  gradient(k*338,55,23,[[0,'#ff7c55ab'],[.3,'#ff38066b'],[1,'#f2160000']])
 }
 ctx.restore()
}
function compass(){
 let c=$('compass'),ink=c.getContext('2d'),w=c.width/2,hd=(s.yaw/RAD%360+360)%360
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
 ink.fillStyle='#83eaff';ink.beginPath();ink.moveTo(w*.5-4,52);ink.lineTo(w*.5,45);ink.lineTo(w*.5+4,52);ink.fill()
}
function notify(text){$('note').textContent=text;$('note').style.opacity=1;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('note').style.opacity=0,2300)}
const decimal=new Intl.NumberFormat('en-US',{minimumFractionDigits:1,maximumFractionDigits:1}),integer=new Intl.NumberFormat('en-US',{maximumFractionDigits:0})
function duration(t){return Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')}
function displays(){
 let m=s.h<1000
 $('height').textContent=m?integer.format(s.h):decimal.format(s.h/1000);$('hu').textContent=m?'m':'km'
 $('speed').textContent=integer.format(s.v)
 $('hs').style.setProperty('--level',sat(Math.log(1+s.h/12000)/Math.log(201))*100+'%')
 $('ss').style.setProperty('--level',sat(s.v/17714)*100+'%')
 $('auto').classList.toggle('active',s.auto||s.launch)
 $('autoText').textContent=s.landed?'Take off':s.launch?'Climbing':s.auto?'Manual flight':'Auto descent'
 $('route').textContent=s.auto?'DESCENT  '+duration(s.elapsed):s.landed?'TOUCHDOWN':''
}
function navInput(){
 return {turn:drag?drag.x:(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0),pitch:drag?drag.y:(keys.KeyW||keys.ArrowDown?1:0)-(keys.KeyS||keys.ArrowUp?1:0),boost:keys.ShiftLeft||keys.ShiftRight,brake:keys.Space}
}
let lastHUD=0
function loop(t){
 let dt=Math.max(0,(t-lastTime)/1000);lastTime=t
 if(!paused){
  let was=s.landed,ctrl=navInput()
  while(dt>0){let d=Math.min(.04,dt);step(s,d,ctrl);dt-=d}
  if(!was&&s.landed)notify('Surface reached')
  requestScene()
  backdrop(frame)
  entry();if(!firstPerson)jet()
  compass()
  if(t-lastHUD>80){displays();lastHUD=t;updateAudio()}
 }
 requestAnimationFrame(loop)
}
function setAudio(){
 if(!ac){
  ac=new AudioContext();amp=ac.createGain();amp.gain.value=0;amp.connect(ac.destination)
  engine=ac.createOscillator();engine.type='triangle';engine.frequency.value=49;engine.connect(amp);engine.start()
  let size=ac.sampleRate*3,b=ac.createBuffer(1,size,ac.sampleRate),a=b.getChannelData(0)
  for(let i=0;i<size;i++)a[i]=Math.random()*2-1
  let src=ac.createBufferSource();src.buffer=b;src.loop=true;wind=ac.createBiquadFilter();wind.type='lowpass';wind.frequency.value=330;src.connect(wind);wind.connect(amp);src.start()
 }
 ac.resume();audio=!audio;updateAudio()
 $('sound').setAttribute('aria-label',audio?'Mute audio':'Turn audio on')
 $('wave').setAttribute('d',audio?'M16 9q3 3 0 6M19 6q6 6 0 12':'m16 10 5 5m0-5-5 5')
}
function updateAudio(){
 if(!ac)return
 amp.gain.setTargetAtTime(audio&&!paused?.058+.04*s.thrust:0,ac.currentTime,.1)
 engine.frequency.setTargetAtTime(35+s.v*.0025+12*s.thrust,ac.currentTime,.2)
 wind.frequency.setTargetAtTime(300+1100*smooth(85000,0,s.h)+240*s.thrust,ac.currentTime,.25)
}
function menu(v,help=false){
 paused=v;lastTime=performance.now();keys={};drag=null;updateAudio()
 if(v){$('title').textContent=help?'Flight controls':'Flight paused';$('menu').showModal();$('resume').focus()}else $('menu').close()
}
function manual(){if(s.auto)notify('Manual flight');s.auto=false;s.launch=false}
function guidance(){
 if(s.landed){s.launch=true;s.landed=false;notify('Liftoff')}
 else if(s.launch){manual()}
 else if(s.auto)manual()
 else{s.elapsed=0;s.auto=true;keys={};drag=null;notify('Descent engaged')}
 displays()
}
async function full(){
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{notify('Fullscreen unavailable')}
}
$('resume').onclick=()=>menu(false);$('guide').onclick=()=>menu(true,true);$('pause').onclick=()=>menu(true);$('menu').oncancel=e=>{e.preventDefault();menu(false)}
$('sound').onclick=setAudio;$('auto').onclick=guidance;$('full').onclick=full
$('restart').onclick=()=>{s=initial();menu(false);notify('Orbit restored')}
const handlers={KeyG:guidance,KeyF:full,KeyM:setAudio,KeyC:()=>menu(true,true),KeyH:()=>{hidden=!hidden;document.body.classList.toggle('hide',hidden)},KeyV:()=>{firstPerson=!firstPerson;notify(firstPerson?'Flight camera':'Chase camera')}}
window.onkeydown=e=>{
 if(e.ctrlKey||e.metaKey||e.altKey||e.repeat||!started)return
 let k=e.code
 if(k==='KeyP'||(k==='Escape'&&!paused)){menu(!paused);return}
 if(paused)return
 if(handlers[k]){handlers[k]();e.preventDefault()}
 if(['KeyW','KeyS','KeyA','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','ShiftLeft','ShiftRight','Space'].includes(k)){
  e.preventDefault();keys[k]=true;manual()
 }
}
window.onkeyup=e=>{keys[e.code]=false}
window.onblur=()=>{keys={};drag=null}
document.addEventListener('visibilitychange',()=>{if(document.hidden && started&&!paused)menu(true)})
canvas.onpointerdown=e=>{if(paused)return;canvas.setPointerCapture(e.pointerId);drag={cx:e.clientX,cy:e.clientY,x:0,y:0}}
canvas.onpointermove=e=>{if(!drag)return;let x=e.clientX-drag.cx,y=e.clientY-drag.cy
 if(Math.abs(x)+Math.abs(y)>4)manual()
 drag.x=2*sat(.5+x/215)-1;drag.y=2*sat(.5+y/190)-1}
canvas.onlostpointercapture=()=>{drag=null}
for(const [id,code] of [['boost','ShiftLeft'],['brake','Space']]){
 $(id).onpointerdown=e=>{manual();keys[code]=true;$(id).setPointerCapture(e.pointerId)}
 $(id).onlostpointercapture=()=>keys[code]=false
}
