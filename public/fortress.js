// Castle portals use the same metre coordinates as the walkable landscape.
// The hall is a local encounter. No world edits or changes to pet ownership.
const fortress=(()=>{
 let m,gates,g,roster,near=-1,clock=0,start=0,last=0,reform=0,hover=-1,dragCell
 const halls=siege.halls,crests=[],storage='perigee.crests.v1'
 try{const v=JSON.parse((globalThis.worldVault||localStorage).getItem(storage));halls.forEach((_,i)=>{if(v?.includes(i))crests.push(i)})}catch{}
 const destroyed=i=>m?.keepDestroyed?.(i)
 function attach(mesh){
  m=mesh;gates=new Float32Array(m.memory.buffer,m.gates(),6)
  roster=new Float32Array(m.memory.buffer,m.champions(),420)
 }
 const hint=document.createElement('button'),hall=document.createElement('dialog')
 hint.id='keepHint';hint.hidden=true;$('hud').append(hint)
 hall.id='siegeHall';hall.setAttribute('aria-label','Castle battle')
 hall.innerHTML=`<canvas id="battleBoard" width="1728" height="1080" aria-label="Tap a companion, then a blue square"></canvas>
 <div class="siegeTitle"><div><small id="keepRegion"></small><h2 id="keepName"></h2></div><div id="keepRound"></div><button id="leaveKeep">Leave <kbd>Esc</kbd></button></div>
 <div id="siegeOrders"><div class="unitCard"><button id="prevUnit" aria-label="Previous fighter">‹</button><div><b id="unitName"></b><small id="unitHp"></small></div><button id="nextUnit" aria-label="Next fighter">›</button></div>
 <div class="versus"><small id="targetCaption">TARGET</small><b id="unitTarget"></b></div>
 <button id="fightRound"></button></div>
 <div id="ordersTip"></div>
 <div id="outcome" hidden><small id="resultCrest"></small><h2 id="victory"></h2><p id="reward"></p><button id="retryKeep">Fight again</button><button id="returnKeep">Return to gate</button></div>`
 document.body.append(hall)
 const board=$('battleBoard'),ctx=board.getContext('2d'),pad=document.createElement('canvas'),pen=pad.getContext('2d')
 const artwork=[]
 function art(i){
  if(!artwork[i]){const img=new Image();img.src='hall'+i+'.webp';artwork[i]=img}
  return artwork[i].src
 }
 function cards(){
  $('crestCount').textContent=crests.length+' / 3  CRESTS'
  $('gateCards').replaceChildren(...halls.map((h,i)=>{
   const b=document.createElement('button');b.style.backgroundImage='linear-gradient(90deg,#0b1325fa,#0b13257a 76%,transparent),url('+art(i)+')'
   b.innerHTML='<small>'+h.land+' &nbsp; / &nbsp; Level '+h.difficulty+'</small><b>'+h.name+'</b><span>'+h.enemy.length+' defenders &nbsp; · &nbsp; '+(crests.includes(i)?'✦ '+h.seal+' crest earned':'Travel to gate →')+'</span>'
   if(destroyed(i)){
    b.disabled=true
    b.querySelector('span').textContent='Keep destroyed'
   }
   b.onclick=()=>visit(i)
   return b
  }))
 }
 $('keepsTravel').onclick=()=>{openPanel('');menu(true);playMenu.page('castlesPage')}
 function visit(i){
  if(destroyed(i))return notify('Keep destroyed')
  if(s.trip||s.homing||!gates){menu(false);notify('Finish the current flight first');return}
  menu(false);openPanel('')
  const q=home(),x=gates[i*2],y=gates[i*2+1]-44
  setGeo(q,HOME_LAT+y/R,HOME_LON+x/(R*Math.cos(HOME_LAT)),0,0)
  keepShip(q,s);q.tilt=-.23
  for(const k of ['time','climate','cover','rain','charge'])q[k]=s[k]
  q.visited=true;pendingFlight=null;s=q;firstPerson=true;joyX=joyY=0
  forge.settle(q);displays()
 }
 function blockedPad(x,y){
  if(!gates)return false
  for(let i=0;i<6;i+=2)if(Math.abs(x-gates[i])<41&&y-gates[i+1]>-17&&y-gates[i+1]<55&&!destroyed(i/2)){
   new Int32Array(m.memory.buffer,m.contactCell(),4).set([gates[i],gates[i+1],Math.ceil(m.terrainLevel(x,y))+1,1]);return true
  }
  return false
 }
 function wall(a,b){
  const x=Math.abs(a)
  return x<32&&b<43&&b> -1.6&&(x>3.15||b>4.4)||Math.hypot(x-11,b)<5.7||Math.hypot(x-26,b-2)<6.5
 }
 function block(q,x,y,dx,dy){
  if(!gates||q.body||q.jump>55)return [dx,dy]
  for(let i=0;i<6;i+=2){
   let a=x-gates[i],b=y-gates[i+1]
   if(Math.abs(a)>36+Math.abs(dx)||Math.abs(b-18)>32+Math.abs(dy)||wall(a,b)||destroyed(i/2))continue
   const n=Math.ceil(Math.hypot(dx,dy)/.55)
   let u=0,v=0
   for(let j=0;j<n;j++){
    if(!wall(a+u+dx/n,b+v))u+=dx/n
    if(!wall(a+u,b+v+dy/n))v+=dy/n
   }
   return [u,v]
  }
  return [dx,dy]
 }
 const solid=(x,y)=>{
  if(gates)for(let i=0;i<6;i+=2){
   const a=x-gates[i],b=y-gates[i+1]
   if(Math.abs(a)<36&&Math.abs(b-18)<32)return wall(a,b)&&!destroyed(i/2)
  }
  return false
 }
 function approach(q){
  let id=-1
  if(gates&&q.walk&&!q.body&&!q.climb&&!q.trip&&!panel&&!paused&&q.jump<6){
   const [x,y]=alpine.local(q)
   for(let i=0;i<6;i+=2){
    const a=Math.abs(x-gates[i]),b=y-gates[i+1]
    if(a>=12||destroyed(i/2))continue
    if(a<3.3&&b>=0&&b<5){enter(i/2);return true}
    if(b> -51&&b<0)id=i/2
   }
  }
  if(id!==near){
   near=id;hint.hidden=id<0
   if(id>=0){art(id);hint.textContent='♜  Enter '+halls[id].name+'  ·  '+(typeof pad!=='undefined'&&pad.using?pad.legend('Y'):'Enter ↵')}
  }
  return false
 }
 hint.onclick=()=>{if(near>=0&&!paused&&!panel)enter(near)}
 function enter(i){
  if(destroyed(i))return
  if(document.pointerLockElement)document.exitPointerLock()
  hint.hidden=true;near=-1;paused=true;keys={};drag=null;joyX=joyY=0;footTap=flightTap=null
  updateAudio();pacing.invalidate();costScope.invalidate()
  const team=companions.squad().concat(herd.squad())
  g=siege.create(i,team,trail.kit()[1],crests)
  hall.style.setProperty('--art','url('+art(i)+')')
  $('keepRegion').textContent=halls[i].land+'   /   '+halls[i].seal+' crest'
  $('keepName').textContent=halls[i].name
  $('outcome').hidden=true
  if(!hall.open)hall.showModal()
  pad.width=mobileDisplay?960:1440;pad.height=pad.width*5/8
  last=0;clock=0;reform=0;hover=-1;dragCell=null;layout();orders();paint()
 }
 function leave(){
  if(!g)return
  const i=g.id;g=null;hall.close()
  pad.width=pad.height=1
  setGeo(s,HOME_LAT+(gates[i*2+1]-11)/R,HOME_LON+gates[i*2]/(R*Math.cos(HOME_LAT)),Math.PI,0)
  s.feet=undefined;s.tilt=.02;s.east=s.north=s.v=s.jump=s.jv=0
  forge.settle(s);menu(false);displays()
 }
 function layout(){
  const k=Math.min(innerWidth/1290,innerHeight/960)
  board.style.width=(1728*k)+'px';board.style.height=(1080*k)+'px'
 }
 window.addEventListener('resize',()=>{if(g)layout()})
 function orders(){
  const plan=g.phase==='plan',a=g.units[g.selected],b=siege.target(g,a)
  $('keepRound').textContent='Round '+g.round+'  ·  '+(plan?'Arrange':g.winner?'Complete':'In combat')
  $('unitName').textContent=a.name+(a.group.length>1?' ×'+a.group.length:'')
  $('unitHp').textContent=a.hp+' / '+a.max+' HP'
  $('unitTarget').textContent=b?b.name+' · '+b.hp+' HP':'—'
  $('targetCaption').textContent=b?'Target  /  '+siege.power(a,b)+' damage':'Target'
  $('fightRound').textContent=plan?'Fight round  ▶':'Resolving…'
  $('fightRound').disabled=!plan
  $('nextUnit').disabled=$('prevUnit').disabled=!plan||siege.living(g,0).length<2
  $('ordersTip').textContent=plan?'Tab to cycle   ·   Tap a blue tile or use arrows to move   ·   Line up for bonus damage   ·   Space to fight':g.last.slice(-2).join('    /    ')||'Both sides strike this round'
  if(g.winner){
   const won=g.winner==='won',fresh=won&&!crests.includes(g.id)
   let stored=true
   if(fresh){
    crests.push(g.id)
    try{(globalThis.worldVault||localStorage).setItem(storage,JSON.stringify(crests))}catch{stored=false}
   }
   $('outcome').hidden=false
   $('resultCrest').textContent=halls[g.id].name+'  /  '+g.round+' rounds'
   $('victory').textContent=won?'Castle taken':g.winner==='lost'?'Defeated':'Stalemate'
   $('reward').textContent=fresh?halls[g.id].seal+' crest earned · +2 attack'+(stored?'':' this session'):won?'Crest already earned. Your party is restored.':'Your companions are safe. Return with a stronger party or try another formation.'
  }
 }
 function cycle(d){siege.cycle(g,d);orders()}
 function fight(){
  if(g.phase!=='plan')return
  start=clock;hover=-1;dragCell=null;siege.start(g);orders()
 }
 function place(x,y){
  if(siege.move(g,x,y)){orders();reform=clock-.45}
 }
 $('leaveKeep').onclick=$('returnKeep').onclick=leave
 $('retryKeep').onclick=()=>enter(g.id)
 $('prevUnit').onclick=()=>cycle(-1);$('nextUnit').onclick=()=>cycle(1)
 $('fightRound').onclick=fight;hall.oncancel=e=>{e.preventDefault();leave()}
 window.addEventListener('keydown',e=>{
  const key=e.code
  if(!g){
   if(near<0||paused||panel||!s.walk||key!=='Enter'||e.repeat)return
   e.preventDefault();e.stopImmediatePropagation();enter(near);return
  }
  if(e.metaKey||e.ctrlKey||e.altKey)return
  e.preventDefault();e.stopImmediatePropagation()
  if(key==='Escape'){if(!e.repeat)leave();return}
  if(g.winner){if(key==='KeyR')enter(g.id);else if(key==='Enter')leave();return}
  if(g.phase!=='plan')return
  if(key==='Tab')cycle(e.shiftKey?-1:1)
  if(!e.repeat&&(key==='Space'||key==='Enter'))fight()
  const u=g.units[g.selected],step={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1],KeyA:[-1,0],KeyD:[1,0],KeyW:[0,-1],KeyS:[0,1]}[key]
  if(step)place(u.x+step[0],u.y+step[1])
 },true)
 function project(x,y,z=0){
  const Z=z-20,Y=y+24,k=1740/(.77275*Y-.63474*Z)
  return [864+x*k,540-(.63474*Y+.77275*Z)*k,k]
 }
 const wx=x=>(x-3)*2.4,wy=y=>(2.5-y)*2.4
 function cell(e){
  const b=board.getBoundingClientRect(),u=((e.clientX-b.x)*1728/b.width-864)/1740,v=(540-(e.clientY-b.y)*1080/b.height)/1740
  const d=20/(.63474-.77275*v),x=Math.round(3+u*d/2.4),y=Math.round(2.5-(d*(.77275+.63474*v)-24)/2.4)
  return x<0||y<3||x>6||y>5?-1:y*7+x
 }
 board.onpointerdown=e=>{
  if(g.phase!=='plan')return
  const k=cell(e);if(k<0)return
  const u=siege.living(g,0).find(q=>q.y*7+q.x===k)
  if(u){g.selected=u.id;orders()}else place(k%7,Math.floor(k/7))
  dragCell=k;board.setPointerCapture(e.pointerId)
 }
 board.onpointermove=e=>{hover=cell(e)}
 board.onpointerleave=()=>hover=-1
 board.onpointercancel=()=>dragCell=null
 board.onpointerup=e=>{
  const k=cell(e)
  if(dragCell!=null&&k>=0&&k!==dragCell)place(k%7,Math.floor(k/7))
  dragCell=null
 }
 function tile(x,y,fill,edge,thick){
  ctx.beginPath()
  for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
   const [u,v]=project(wx(x)+a*1.17,wy(y)+b*1.17)
   ctx.lineTo(u,v)
  }
  ctx.closePath();ctx.fillStyle=fill;ctx.fill()
  ctx.lineWidth=thick;ctx.strokeStyle=edge;ctx.stroke()
 }
 function glow(x,y,r,rgb){
  const l=ctx.createRadialGradient(x,y,0,x,y,r)
  l.addColorStop(0,rgb);l.addColorStop(1,'transparent')
  ctx.fillStyle=l;ctx.fillRect(x-r,y-r,2*r,2*r)
 }
 function paint(){
  const plan=g.phase==='plan',sel=g.units[g.selected],enemy=siege.target(g,sel),t=clock-start,list=[]
  ctx.clearRect(0,0,1728,1080)
  for(const [x,y] of [[361,288],[259,488],[161,750],[694,202]])for(const s of [-1,1]){
   const a=864+s*(864-x)
   glow(a,y,105+9*Math.sin(clock*8+x*s),'#ffaa4066')
   for(let j=0;j<6;j++){
    const f=(clock*.54+j*.181+.25*s+x)%1
    ctx.fillStyle='rgba(255,216,108,'+(1-f)+')';ctx.fillRect(a+30*Math.sin(j*71+s+clock*3*f),y-115*f,3,5)
   }
  }
  for(let y=0;y<6;y++)for(let x=0;x<7;x++){
   const chosen=plan&&sel.x===x&&sel.y===y,mark=plan&&enemy?.x===x&&enemy?.y===y
   const active=chosen||mark,hot=plan&&7*y+x===hover
   tile(x,y,chosen?'#40ffdb4d':mark?'#fe483766':hot?'#55eaff44':y<3?'#48132a26':'#00689735',chosen?'#88ffe8':mark?'#ff957c':hot?'#9becff':y<3?'#ffb8a363':'#9fdfff91',active?4:1.5)
  }
  if(plan&&enemy){
   const [x,y]=project(wx(sel.x),wy(sel.y)),[u,v]=project(wx(enemy.x),wy(enemy.y))
   ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(v-y,u-x))
   const n=Math.hypot(u-x,v-y)-30
   ctx.lineWidth=5;ctx.strokeStyle='#ffe49c';ctx.setLineDash([10,7]);ctx.lineDashOffset=-clock*20
   ctx.beginPath();ctx.moveTo(24,0);ctx.lineTo(n,0);ctx.stroke();ctx.fillStyle='#ffe49c'
   ctx.beginPath();ctx.moveTo(n+10,0);ctx.lineTo(n-10,-10);ctx.lineTo(n-10,10);ctx.fill();ctx.restore()
  }
  for(const u of g.units){
   const e=g.events.find(k=>k.a===u)
   if(!u.hp&&(!e||t>e.hit+.6))continue
   const from=u.from,f=smooth(0,.39,clock-reform)
   let x=wx(from?mix(from[0],u.x,f):u.x),y=wy(from?mix(from[1],u.y,f):u.y)
   if(f>=1)delete u.from
   const b=e?.b||siege.target(g,u)
   const bx=b?wx(b.x):x,by=b?wy(b.y):y+(u.team?-1:1)
   const dt=e?t-e.delay:-1,charge=smooth(0,.39,dt)*smooth(1.02,.56,dt),swing=smooth(.21,.46,dt)*smooth(.75,.5,dt)
   const lunge=charge*Math.max(0,1-1.45/Math.max(.01,Math.hypot(bx-x,by-y)))
   const angle=Math.atan2(by-y,bx-x)+.35*(1-charge)
   x=mix(x,bx,lunge);y=mix(y,by,lunge)
   const flash=u.flash!=null?smooth(.28,0,t-u.flash):0
   const [px,py,k]=project(x,y)
   ctx.fillStyle='#0c061887';ctx.beginPath();ctx.ellipse(px,py,k*.86,k*.42,0,0,Math.PI*2);ctx.fill()
   if(plan&&u===sel){ctx.lineWidth=3;ctx.strokeStyle='#7cfde3';ctx.stroke()}
   roster.set([u.type,x,y,angle,u.type===-5?1.16:1,clock*3+u.id+charge*9,swing,.4*Math.sin(Math.PI*charge)+.08*flash,.82*flash,0],list.length*10)
   list.push({u,px,py,k,swing})
  }
  m.hallRender(pad.width,pad.height,list.length,clock)
  pen.putImageData(new ImageData(new Uint8ClampedArray(m.memory.buffer,m.framebuffer(),pad.width*pad.height*4),pad.width,pad.height),0,0)
  ctx.drawImage(pad,0,0,1728,1080)
  ctx.textAlign='center';ctx.lineJoin='round'
  for(const {u,px,py,k,swing} of list){
   if(swing>.05){
    ctx.strokeStyle='rgba(255,241,177,'+swing+')';ctx.lineWidth=6*swing;ctx.beginPath();ctx.arc(px,py-k,k,-3+swing*2,swing*2);ctx.stroke()
   }
   const y=py+k*.43
   ctx.fillStyle='#090d19';ctx.fillRect(px-37,y,74,10)
   ctx.fillStyle=u.team?'#ff6856':'#57efce';ctx.fillRect(px-35,y+2,70*u.hp/u.max,6)
   if(u===sel&&plan||u===enemy&&plan||u.group.length>1){
    ctx.fillStyle='#081323eb';ctx.font='bold 18px system-ui'
    const text=(u===sel||u===enemy?u.name.slice(0,16):'')+(u.group.length>1?' ×'+u.group.length:'')
    const w=ctx.measureText(text).width
    ctx.fillRect(px-w*.5-7,y+10,w+14,26);ctx.fillStyle='#fff';ctx.fillText(text,px,y+29)
   }
  }
  for(const {b,hit,dmg} of g.events){
   const d=t-hit;if(d<0||d>.62)continue
   const [x,y]=project(wx(b.x),wy(b.y),1.55)
   ctx.globalAlpha=smooth(.62,.3,d)
   glow(x,y,58,'#ffd89288')
   ctx.font='bold 36px system-ui';ctx.strokeStyle='#301524';ctx.lineWidth=5;ctx.fillStyle='#ffe6aa'
   ctx.strokeText('−'+dmg,x,y-108*d);ctx.fillText('−'+dmg,x,y-108*d);ctx.globalAlpha=1
  }
 }
 function tick(t){
  if(g.winner||last&&t-last<(g.phase==='fight'?15:32))return
  if(last)clock+=Math.max(0,Math.min(.2,(t-last)/1000))
  last=t
  if(g.phase==='fight'){
   const n=g.last.length
   siege.progress(g,clock-start)
   if(g.phase!=='fight')reform=clock
   if(g.phase!=='fight'||g.last.length!==n)orders()
  }
  paint()
 }
 return {attach,approach,block,solid,blockedPad,cards,tick,get active(){return !!g}}
})()
