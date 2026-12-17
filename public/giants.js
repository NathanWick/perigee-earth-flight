// The two Pinecrest silhouettes are landmarks. Farther out, each 6.5 km
// region has one seeded resident. No spawning relative to the crosshair.
const giants=(()=>{
 const actors=new Map(),rocks=[],flashes=[],layer=document.createElement('div')
 const hp=4,range=600,reach=5900,reload=1.85,windup=1.60
 const names=['Cairn','Vesper'],wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
 let m,c,bodies,stones,near=[],scope=false,chosen,fireAt=-Infinity,last=0,camera,seen,stunned=-1e12
 layer.id='hunt';layer.hidden=true
 layer.innerHTML='<button id="findGiant">Locate</button><span></span><button id="rifleScope">Scope</button>'
 $('hud').append(layer)
 const status=layer.querySelector('span')
 const alert=document.createElement('div');alert.id='incoming';alert.hidden=true;$('hud').append(alert)
 function attach(mesh,config){
  m=mesh;c=config
  bodies=new Float32Array(m.memory.buffer,m.giantBuffer(),12*16)
  stones=new Float32Array(m.memory.buffer,m.stoneBuffer(),28*16)
 }
 function actor(id){
  if(actors.has(id))return actors.get(id)
  const n=Math.floor(id/10001)-5000,r=id%10001-5000
  const rand=j=>((Math.imul(id^j,19349663)>>>0)%997)/997
  const [x,y,k,dir,kind]=id===1?[-1550,2400,1.12,-.44,0]:id===2?[1480,2230,1.06,-2.85,1]:
    [(n+rand(521)*.38-.19)*6500,(r+rand(281)*.38-.19)*6500,.81+rand(18)*.48,TAU*rand(823),id&1]
  const z=m.terrainLevel(x,y)-22
  const o={id,x,y,k,dir,z,kind,name:names[kind],hp,last:-1e12,dead:-1e12,attack:-1e12,bearing:dir,seed:rand(328)*12}
  actors.set(id,o);return o
 }
 function pose(o,t){
  const age=t-o.last,wind=t-o.attack,death=t-o.dead
  if(age>240){o.hp=hp;o.dead=-1e12}
  const phase=t*.51+o.seed,hit=smooth(.78,0,age)
  const yaw=o.dir+wrap(o.bearing-o.dir)*smooth(0,1.41,wind)*smooth(12,6,wind)
  const lean=11*Math.sin(phase*.7)-hit*28,bob=10*Math.sin(phase)+hit*14
  const ew=o.k*((o.kind?79:23)+lean)
  o.eye=[o.x+ew*Math.cos(yaw),o.y+ew*Math.sin(yaw),o.z+(1035+bob)*o.k]
  o.row=[o.x,o.y,o.z,o.k,yaw,o.kind,phase%TAU,age,o.hp?-1:death,wind, bob,lean]
 }
 function populate(x,y,t){
  const ix=Math.round(x/6500),iy=Math.round(y/6500)
  const active=[]
  function collect(id){
   const o=actor(id),d=Math.hypot(x-o.x,y-o.y)
   if(d>7550)return
   pose(o,t);if(!o.hp&&t-o.dead>=6.7)return
   o.d=d;active.push(o)
  }
  if(Math.abs(ix)<2&&Math.abs(iy)<2){collect(1);collect(2)}
  for(let u=ix-1;u<=ix+1;u++)for(let v=iy-1;v<=iy+1;v++){
   if(!u&&!v)continue
   collect((5000+u)*10001+5000+v)
  }
  if(actors.size>70)for(const [id,o] of actors)if(t-o.last>250&&!active.includes(o))actors.delete(id)
  near=active.sort((a,b)=>a.d-b.d).slice(0,12)
  c[252]=near.length
  near.forEach((o,i)=>bodies.set(o.row,i*16))
 }
 function play(frequency,duration,volume){
  if(!audio||!ac)return
  const start=ac.currentTime,osc=ac.createOscillator(),gain=ac.createGain()
  osc.type='triangle';osc.frequency.setValueAtTime(frequency,start)
  osc.frequency.exponentialRampToValueAtTime(34,start+duration)
  gain.gain.setValueAtTime(volume,start);gain.gain.exponentialRampToValueAtTime(.0001,start+duration)
  osc.connect(gain);gain.connect(ac.destination);osc.start();osc.stop(start+duration)
 }
 function receive(a,event){
  if(!a){stunned=-1e12;actors.clear();rocks.length=flashes.length=0;chosen=undefined;fireAt=-Infinity;return}
  const [,id,quality,x,y,z,seed]=a,t=event.time,o=actor(id)
  pose(o,t)
  if(!o.hp)return
  const [tx,ty,tz]=o.eye
  const distance=Math.hypot(o.x-x,o.y-y)
  if(distance>reach+1||distance<range-1)return
  if(event.age<.52)flashes.push({t,x,y,z,tx,ty,tz:quality===2?tz:tz-267})
  if(quality===2){
   o.hp--;o.last=t
   if(event.age<4){
    if(!o.hp)notify(o.name+' · Crown shattered! The mountain falls.')
    else if(event.mine)notify('Crown hit · '+o.hp+' / '+hp+' remaining')
    if(event.mine||!o.hp)play(o.hp?946:119,o.hp?.45:2.3,.19)
   }
   if(!o.hp){o.dead=t;return}
  }
  // Commit before the wind-up. Even sprinting straight past a volley
  // cannot pull the projectile around. Misses have a wider location error.
  if(t-o.attack<2.65)return
  const angle=Math.atan2(y-o.y,x-o.x),error=(quality===2?5:12)*seed
  const ex=x+Math.cos(19*seed)*error,ey=y+Math.sin(19*seed)*error
  const end=[ex,ey,m.elevation(ex,ey)]
  o.attack=t;o.bearing=angle
  const dx=Math.cos(angle),dy=Math.sin(angle)
  const start=[o.x+o.k*(203*dx-248*dy),o.y+o.k*(203*dy+248*dx),o.z+1017*o.k]
  const duration=3.6+distance/1180
  if(event.age<windup+duration+1.9)rocks.push({t,start,end,duration,done:false,impact:t+windup+duration,owner:o})
 }
 liveWorld.on(0,receive)
 function aim(o,x,y,z){
  const [e,n,h]=o.eye
  const yaw=Math.atan2(e-x,n-y),pitch=-Math.atan2(h-z,Math.hypot(e-x,n-y))
  return {yaw,pitch,diff:Math.hypot(wrap(yaw-s.yaw),pitch-s.tilt)}
 }
 function target(){
  if(!camera)return
  const {x,y,z}=camera
  let best,score=10
  for(const o of near)if(o.hp&&o.d<reach){
   const cost=aim(o,x,y,z).diff
   if(cost<score){score=cost;best=o}
  }
  return best
 }
 function locate(){
  const available=near.filter(o=>o.hp&&o.d<=reach&&o.d>=range)
  if(!available.length)return notify('Move to open ground · Find a crown 0.6–5.9 km away')
  const o=available[(available.findIndex(o=>o.id===chosen)+1)%available.length]
  chosen=o.id
  const a=aim(o,camera.x,camera.y,camera.z)
  // Frame its face. The player still has to move up to the jewel.
  s.yaw=a.yaw;s.tilt=a.pitch+.059-(s.incline||0)
  s.scoped=scope=false
 }
 function equip(i,prior){
  if(i===4){
   if(prior===4)locate()
   else notify('Longshot · 5 to locate · C to scope · Aim at the glowing jewel')
  }else scope=s.scoped=false
 }
 function zoom(){
  if(!trail.rifle)return
  scope=s.scoped=!scope
  $('rifleScope').textContent=scope?'Unscope':'Scope'
 }
 function key(k){
  if(k==='KeyC'||k==='Escape'&&scope){zoom();return true}
  return false
 }
 $('findGiant').onclick=locate;$('rifleScope').onclick=zoom
 function fire(){
  if(!camera||!m||!trail.rifle||paused||panel)return
  if(!scope){zoom();return}
  if(!camera.scoped)return
  const t=liveWorld.now()
  if(t-fireAt<reload||t<stunned)return
  fireAt=t;play(184,.48,.28);play(910,.088,.11)
  const hit=m.scopePick(),o=hit?near[Math.abs(hit)-1]:target()
  const {x,y,z}=camera
  if(!o||!o.hp||(!hit&&aim(o,x,y,z).diff>.26))return notify('Miss · 5 to find another target')
  if(o.d<range||o.d>reach)return notify('Outside Longshot range · Stand 0.6–5.9 km away')
  if(!hit){notify('No clear hit · Find a clear sightline');return}
  if(hit<0)notify('Stone armor · Aim higher at the crown jewel')
  liveWorld.post([0,o.id,hit>0?2:1,x,y,z,Math.random()*2-1])
 }
 function frame(p,x,y){
  const t=liveWorld.now()
  if(t<last-1&&!room)receive(null)
  last=t
  const on=trail.rifle&&!panel
  if(!on||seen!==s)scope=s.scoped=false
  seen=s;camera={x,y,z:c[21]+p.h,scoped:!!(on&&scope)}
  c[254]=+camera.scoped
  c[252]=c[253]=0
  layer.hidden=!on;alert.hidden=true
  if(p.body!==0||p.h>7200)return
  populate(x,y,t)
  let warning=Infinity,danger=false
  for(let j=rocks.length-1;j>=0;j--){
   const r=rocks[j],age=t-r.t-windup,dt=r.impact-t
   if(dt< -2||r.owner.dead>=r.t&&r.owner.dead<r.t+windup){rocks.splice(j,1);continue}
   const d=Math.hypot(x-r.end[0],y-r.end[1])
   if(p.walk&&dt>0&&dt<warning&&d<85){warning=dt;danger=d<19}
   if(age<0)continue
   const a=age/r.duration,b=sat(a)
   const pos=r.start.map((v,i)=>mix(v,r.end[i],b))
   pos[2]+=.5*localGravity(0,pos[2])*r.duration**2*b*(1-b)
   if(c[253]<28)stones.set([...pos,...r.end,a,age*3,19,-dt],16*c[253]++)
   if(dt<=0&&!r.done){
    r.done=true
    if(d<92&&dt> -1.1){
     play(113,.9,.27)
     if(p.walk&&d<19&&Math.abs(c[21]-r.end[2])<26)trail.blast(d<10?76:40)
    }
   }
  }
  if(Number.isFinite(warning)){
   alert.hidden=false;alert.classList.toggle('clear',!danger)
   alert.textContent=(danger?'BOULDER  ·  MOVE!':'OUTSIDE IMPACT')+'  '+warning.toFixed(1)+' s'
  }
  if(!on)return
  const o=target(),wait=Math.max(stunned-t,reload-(t-fireAt))
  c[249]=smooth(.35,0,t-fireAt)
  $('rifleScope').textContent=scope?'Unscope':'Scope'
  const text=o?o.name+'  ·  '+(o.d/1000).toFixed(2)+' km   '+('◆'.repeat(o.hp)+'◇'.repeat(hp-o.hp)):'No crown in range'
  status.textContent=text+'\n'+(wait>0?'Cycling  '+wait.toFixed(1)+' s':scope?'X / click  ·  Fire at jewel':'5  Locate   ·   C  Scope')
 }
 function draw(p){
  if(!m||s.body!==0||!s.walk||panel)return
  const t=liveWorld.now(),{x,y,z}=camera||{}
  for(let i=flashes.length-1;i>=0;i--){
   const a=flashes[i],f=(t-a.t)/.52
   if(f>1){flashes.splice(i,1);continue}
   const l=pointInView(p,mix(a.x,a.tx,.05)-x,mix(a.y,a.ty,.05)-y,mix(a.z,a.tz,.05)-z),r=pointInView(p,a.tx-x,a.ty-y,a.tz-z)
   if(l&&r){ctx.save();ctx.strokeStyle='rgba(255,227,157,'+(1-f)+')';ctx.lineWidth=2*dpr;ctx.beginPath();ctx.moveTo(l[0],l[1]);ctx.lineTo(r[0],r[1]);ctx.stroke();ctx.restore()}
  }
  if(!trail.rifle||!scope)return
  const R=.466*Math.min(W,H)
  ctx.save();ctx.translate(W/2,H/2)
  ctx.fillStyle='rgba(1,6,12,.93)';ctx.beginPath();ctx.rect(-W,-H,W*2,H*2);ctx.arc(0,0,R,0,TAU);ctx.fill('evenodd')
  ctx.strokeStyle='#b7d9d3';ctx.lineWidth=dpr;ctx.beginPath();ctx.arc(0,0,R,0,TAU);ctx.stroke()
  ctx.shadowColor='#ffffffb5';ctx.shadowBlur=2*dpr;ctx.strokeStyle='#0b1519'
  for(let j=0;j<4;j++){
   ctx.beginPath();ctx.moveTo(0,R*.028);ctx.lineTo(0,R*.91)
   for(let i=1;i<15;i++){const v=R*i/16,w=R*(i%4?.009:.022);ctx.moveTo(-w,v);ctx.lineTo(w,v)}
   ctx.stroke();ctx.rotate(Math.PI/2)
  }
  ctx.fillStyle='#ff4e28';ctx.beginPath();ctx.arc(0,0,2*dpr,0,TAU);ctx.fill()
  ctx.shadowBlur=0;ctx.font=12*dpr+'px Mono';ctx.fillStyle='#e4fcfa';ctx.textAlign='center'
  ctx.fillText('LONGSHOT   /   6×',0,-R*.81)
  if(t-fireAt<.18){ctx.fillStyle='rgba(255,204,116,'+(.4*smooth(.18,0,t-fireAt))+')';ctx.fillRect(-W,-H,2*W,2*H)}
  ctx.restore()
 }
 function hide(){layer.hidden=alert.hidden=true;scope=s.scoped=false}
 return {frame,draw,attach,hide,equip,fire,key,zoom,locate,stun(){stunned=liveWorld.now()+5;scope=s.scoped=false}}
})()
