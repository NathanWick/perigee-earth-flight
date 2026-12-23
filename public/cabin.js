'use strict'
// Walk in hull coordinates (starboard, forward, up). Only the eye moves
// relative to the ship. Position, guidance, lights and radio stay on the hull.
globalThis.shipCabin=(()=>{
 let host,previous,x,y,yaw,pitch,stride,bob,glass=true
 const active=()=>host===s&&!s.walk&&!s.trip&&!s.exitHop&&!s.homing&&!s.launch&&!s.auto
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
 function center(){yaw=0;pitch=.09}
 function look(dx,dy){yaw+=dx;pitch=clamp(pitch+dy,-1.525,1.525)}
 function reset(){
  keys={};drag=null;joyX=joyY=0;flightTap=null
  releaseSteering()
 }
 let touch
 function touchLabels(inside){
  if(typeof requestResize==="function")requestResize()
  if(!touch)return
  touch.textContent=inside?'Pilot':'Cabin'
  $('ascend').textContent=inside?'Scan':'Up'
  $('descend').textContent=inside?'Hover':'Down'
 }
 if(typeof document!=='undefined'&&$('touch')){
  touch=document.createElement('button')
  touch.onclick=toggle
  $('touch').append(touch)
  touchLabels(false)
 }
 function sync(){
  // Do not re-enter on the next boarding after an external warp, landing
  // request or world switch.
  if(host&&!active()){if(host===s&&!s.walk)firstPerson=previous;host=null;touchLabels(false)}
 }
 function toggle(){
  if(active()){
   reset();host=null;firstPerson=previous;touchLabels(false)
   notify('At the helm · Manual controls');return
  }
  if(s.walk||s.trip||s.homing||s.exitHop||s.launch||s.auto)return notify('Board the ship and finish guidance first')
  host=s;previous=firstPerson;firstPerson=true;reset();touchLabels(true)
  s.duskCruise=null;s.course=s.freeLook=s.fallFast=false
  s.orbitYaw=s.orbitPitch=s.riseTo=0
  if(!s.landed&&!s.coast){s.hold=true;s.free=false;s.launchHold=false}
  x=0;y=-1.38;stride=bob=0;center()
  notify(pad.using?pad.legend('Sticks move & look · A Hover · Y Pilot'):'WASD walk · Drag to look · E Pilot · Shift+P Diagnostics')
 }
 function status(){
  return s.landed?'PARKED':s.flare?'LANDING BURN':s.coast?'ORBIT':s.free?'COAST':s.v>.03?'VELOCITY HOLD':'HOVER'
 }
 function hover(){
  if(s.landed)return notify('Parked · Return to helm to take off')
  s.coast=s.free=s.launchHold=s.flare=false;s.hold=true
  s.vel=[0,0,0];s.v=0
  notify('Hover · Thrusters holding station')
 }
 function coast(){
  if(s.landed)return notify('Parked · Return to helm to take off')
  s.hold=s.launchHold=false;s.free=true
  notify('Coasting · Gravity active · 0 to hover')
 }
 function key(k,shift){
  if(k==='KeyI'&&shift){toggle();return true}
  if(!active())return false
  if(k==='KeyE'||k==='KeyV')toggle()
  else if(k==='Digit0')hover()
  else if(k==='KeyK')coast()
  else if(/^(Key[WASDX]|Arrow.*|Shift.*|Space|Control.*)$/.test(k))keys[k]=true
  else if(['KeyL','KeyG','KeyY','KeyR','KeyQ','Digit8','Home','KeyT'].includes(k))notify('E · Return to helm first')
  else return false
  return true
 }
 const furniture=[]
 for(const side of [-1,1]){
  furniture.push({x:side*1.48,y:1.05,w:.92,d:1.03,seat:true})
  furniture.push({x:side*1.68,y:2.35,w:1.48,d:.83})
  furniture.push({x:side*2.33,y:-2.98,w:.75,d:2.55,locker:true})
 }
 function clear(a,b){
  return !furniture.some(o=>Math.abs(a-o.x)<o.w/2+.21&&Math.abs(b-o.y)<o.d/2+.21)
 }
 function step(c,dt){
  dt=Math.min(.15,dt)
  look(c.turn*dt*2.25,c.pitch*dt*1.63)
  const dist=(c.boost?3.85:2.12)*dt/Math.max(1,Math.hypot(c.side,c.forward))
  const u=Math.cos(yaw),v=Math.sin(yaw)
  const a=clamp(x+(u*c.side+v*c.forward)*dist,-2.42,2.42)
  const b=clamp(y+(u*c.forward-v*c.side)*dist,-4.14,4.12)
  const ox=x,oy=y
  if(clear(a,y))x=a
  if(clear(x,b))y=b
  const travel=Math.hypot(x-ox,y-oy)
  stride+=travel*8
  bob=mix(bob,travel?Math.sin(stride)*.024:0,1-Math.exp(-dt*19))
  return {cabinHold:!s.landed&&!s.coast&&s.hold}
 }
 function camera(aspect){
  const p=mountView(s,true,aspect),lamp=p.lampPose
  const hull=[cross(lamp.forward,lamp.up),lamp.forward,lamp.up]
  const eye=[x,y,1.64+bob],offset=fromBasis(hull,[x,y,eye[2]-1.35])
  const u=Math.cos(yaw),v=Math.sin(yaw),a=Math.cos(pitch),b=Math.sin(pitch)
  const local=[[u,-v,0],[v*b,u*b,a],[v*a,u*a,-b]]
  const [right,,front]=local.map(axis=>fromBasis(hull,axis))
  const heading=Math.atan2(front[0],front[1])
  const angle=Math.atan2(-front[2],Math.hypot(front[0],front[1]))
  const roll=Math.atan2(right[2],Math.cos(angle)*(Math.cos(heading)*right[0]-Math.sin(heading)*right[1]))
  const q={...s,yaw:heading,cameraPitch:angle,cameraRoll:roll}
  const pose=view(q)
  for(const field of ['yaw','pitch','roll','basis','sky','light'])p[field]=pose[field]
  p.fov=1.19*Math.max(1,.86/aspect)
  p.lat+=offset[1]/R;p.lon+=offset[0]/(R*Math.max(.001,Math.cos(p.lat)))
  p.h=Math.max(.65,p.h+offset[2])
  lamp.center=add(lamp.center,offset,-1)
  p.cabin={eye,local}
  return p
 }
 // Project the deck and bulkheads over the already rendered outside
 // scene. Near-plane clipping also handles walking up to the glass.
 function draw(g,p,w,h){
  const {eye,local}=p.cabin,f=h/p.fov
  const [ex,ey,ez]=eye
  glass=true
  const transform=pt=>toBasis(local,add(pt,eye,-1))
  function face(points,color,tint){
   const vertices=points.map(transform),near=.045
   let last=vertices.at(-1),n=0,lo=Infinity,hi=-Infinity
   g.beginPath()
   function point([a,b,d]){
    const xx=w/2+a*f/d,yy=h/2-b*f/d
    if(n++)g.lineTo(xx,yy);else g.moveTo(xx,yy)
    lo=Math.min(lo,yy);hi=Math.max(hi,yy)
   }
   for(const pt of vertices){
    if((pt[2]<near)!==(last[2]<near)){
     const t=(near-last[2])/(pt[2]-last[2])
     point([mix(last[0],pt[0],t),mix(last[1],pt[1],t),near])
    }
    if(pt[2]>=near)point(pt)
    last=pt
   }
   if(n<3||hi<0||lo>h)return
   g.closePath()
   if(glass&&g.isPointInPath(w/2,h/2))glass=false
   if(tint){
    const grad=g.createLinearGradient(0,lo,0,hi)
    grad.addColorStop(0,color);grad.addColorStop(1,tint);g.fillStyle=grad
   }else g.fillStyle=color
   g.fill()
   g.strokeStyle=g.fillStyle;g.lineWidth=.68;g.stroke()
  }
  const deck=(x1,x2,y1,y2,z,...c)=>face([[x1,y1,z],[x2,y1,z],[x2,y2,z],[x1,y2,z]],...c)
  const wall=(x1,x2,y,z1,z2,...c)=>face([[x1,y,z1],[x2,y,z1],[x2,y,z2],[x1,y,z2]],...c)
  const side=(x,y1,y2,z1,z2,...c)=>face([[x,y1,z1],[x,y2,z1],[x,y2,z2],[x,y1,z2]],...c)
  const dark='#09131e',light='#c8feff',cyan='#5ce5f5',amber='#ffb65d',steel='#536e82',pale='#b6ccd3'
  g.save()
  // Pressure shell and glass-bottom observation bay.
  // Five-metre observation dome over the aisle. The glazing is open
  // to the live sky pass, including phone rays. Only the frame occludes.
  const ring=(a,r,z)=>[r*Math.cos(a),.26+r*Math.sin(a),z]
  const rim=(a)=>ring(a,2.8/Math.max(Math.abs(Math.cos(a)),Math.abs(Math.sin(a))),3.22)
  deck(-2.8,2.8,-4.5,-2.54,3.22,steel,dark)
  for(const k of [-1,1]){
   deck(k*.7,k*.85,-4.5,-2.54,3.22,dark)
   deck(k*.74,k*.81,-4.34,-2.72,3.22,light)
  }
  const arc=(a,b,r,z,t,h,...colors)=>face([ring(a,r,z),ring(b,r,z),ring(b,t,h),ring(a,t,h)],...colors)
  for(let i=0;i<96;i++){
   const a=i*Math.PI/48,b=(i+1)*Math.PI/48
   face([rim(a),rim(b),ring(b,2.68,3.22),ring(a,2.68,3.22)],i%12===0?steel:'#253747')
   arc(a,b,2.68,3.22,2.58,3.14,pale,steel)
   arc(a,b,2.58,3.14,2.47,3.14,dark)
   arc(a,b,2.47,3.14,2.42,3.24,steel,pale)
   arc(a,b,2.42,3.24,2.36,3.49,'#17354a',steel)
   if(i%12<10)arc(a,b,2.55,3.135,2.52,3.135,i%12===0?amber:cyan)
   if(i%4===0)arc(a,b,2.39,3.49,2.37,3.53,light)
  }
  // A slim circular join supports the uninterrupted glass crown.
  const edge=.504,rimHeight=3.49+2.14*Math.sin(edge),radius=2.36*Math.cos(edge)
  for(let i=0;i<96;i++){
   const a=i*Math.PI/48,b=(i+1)*Math.PI/48
   arc(a,b,radius+.008,rimHeight-.015,radius-.008,rimHeight+.015,steel,dark)
  }
  for(let i=0;i<8;i++){
   const a=i*Math.PI/4
   for(let j=0;j<8;j++){
    const t=j*.063,u=t+.063
    arc(a-.013,a+.013,2.36*Math.cos(t),3.49+2.14*Math.sin(t),2.36*Math.cos(u),3.49+2.14*Math.sin(u),j===7?cyan:steel,dark)
   }
  }
  for(const z of [0,3.22]){
   if(!z){
   deck(-2.8,2.8,-4.5,3,z,dark)
   for(let i=-3;i<2;i++)for(let j=-2;j<2;j++){
    const a=j*1.4,b=i*1.5
    deck(a+.025,a+1.375,b+.021,b+1.479,z,z?'#425364':'#304656',z?'#1c2936':'#192533')
    if(!z)for(const d of [.12,1.28])deck(a+d,a+d+.035,b+.12,b+.19,z,steel)
   }
   }
   for(const k of [-1,1]){
    if(!z){
    deck(k*.7,k*.84,-4.5,3,z,dark)
    for(let i=-3;i<2;i++)deck(k*.737,k*(z?.801:.763),1.5*i+.09,1.5*i+1.41,z,z?light:cyan)
    }
    deck(k*2.5,k*2.8,3,4.5,z,steel)
    deck(k*2.45,k*2.5,3,4.5,z,dark)
   }
   deck(-2.8,2.8,2.94,3.08,z,steel)
   deck(-2.8,2.8,4.32,4.5,z,dark)
  }
  // Rear airlock, twin leaves, sill and locking strips.
  wall(-2.8,2.8,-4.5,0,3.22,steel,dark)
  wall(-1.21,1.21,-4.5,0,2.81,dark)
  for(const k of [-1,1]){
   wall(k*.018,k*1.03,-4.5,0,2.63,pale,steel)
   wall(k*.16,k*.9,-4.5,1.35,2.22,dark)
   wall(k*.21,k*.85,-4.5,1.42,2.15,'#16354b','#467898')
   wall(k*1.08,k*1.12,-4.5,.24,2.4,amber)
   wall(k*.15,k*.92,-4.5,.65,.72,amber)
   wall(k*.14,k*.53,-4.5,1,1.08,dark)
   const a=2.8*k
   side(a,-4.5,4.5,0,.79,steel,dark)
   side(a,-4.5,4.5,2.63,3.22,dark,steel)
   side(a,-4.5,-1.62,.79,2.63,steel,dark)
   for(const b of [-1.62,.33,2.32,4.28]){
    side(a,b,b+.22,.79,2.63,dark)
    side(a,b+.045,b+.175,.79,2.63,pale,steel)
   }
   for(const z of [.79,2.6])side(a,-1.62,4.5,z,z+.045,cyan)
  }
  wall(-2.8,2.8,4.5,0,.37,steel,dark)
  wall(-2.8,2.8,4.5,2.9,3.22,dark,steel)
  wall(-2.8,2.8,4.5,.34,.37,cyan)
  for(const k of [-1,1]){
   wall(k*2.51,k*2.8,4.5,.37,2.9,dark)
   for(const z of [.37,2.9]){
    const d=z<1?1:-1
    face([[k*1.92,4.5,z],[k*2.56,4.5,z+d*.59],[k*2.7,4.5,z+d*.59],[k*2.7,4.5,z]],dark)
    face([[k*2,4.5,z],[k*2.47,4.5,z+d*.44],[k*2.64,4.5,z+d*.44],[k*2.17,4.5,z]],pale,steel)
   }
   wall(k*2.55,k*2.66,4.5,.81,2.46,pale,steel)
   for(let i=0;i<5;i++)wall(k*(.24+i*.24),k*(.42+i*.24),4.5,3,3.04,i===4?amber:light)
  }
  // Console pods, high-backed seats and aft equipment lockers.
  function block(a,b,r,d,l,t,top,front,shade){
   if(ex<a-r||ex>a+r)side(a+Math.sign(ex-a)*r,b-d,b+d,l,t,front,shade)
   if(ey<b-d||ey>b+d)wall(a-r,a+r,b+Math.sign(ey-b)*d,l,t,front,shade)
   if(ez>t)deck(a-r,a+r,b-d,b+d,t,top)
  }
  const distance=o=>(o.x-ex)**2+(o.y-ey)**2
  for(const o of furniture.slice().sort((a,b)=>distance(b)-distance(a))){
   const {x:a,y:b}=o
   deck(a-o.w*.55,a+o.w*.55,b-o.d*.53,b+o.d*.53,0,dark)
   if(o.locker){
    block(a,b,.375,1.275,0,2.8,steel,dark,'#243548')
    const u=a-Math.sign(a)*.375
    for(let j=0;j<3;j++){
     const l=b-1.25+j*.84
     side(u,l,l+.8,.11,2.64,pale,steel)
     side(u,l+.1,l+.7,1.62,2.49,'#253745',dark)
     for(let i=0;i<6;i++)side(u,l+.2,l+.6,1.8+.09*i,1.82+.09*i,steel)
     side(u,l+.15,l+.65,1.28,1.38,dark)
     side(u,l+.23,l+.57,1.31,1.35,j===1?amber:light)
    }
   }else if(o.seat){
    block(a,b,.28,.32,0,.46,steel,steel,dark)
    block(a,b,.45,.5,.46,.6,pale,steel,dark)
    block(a,b+.09,.33,.38,.6,.75,'#41677a','#304f64',dark)
    for(const k of [-1,1])block(a+k*.4,b,.06,.36,.59,.9,pale,steel,dark)
    block(a,b-.39,.37,.115,.6,1.49,steel,steel,dark)
    block(a,b-.39,.28,.109,1.49,1.66,pale,'#324e61',dark)
    if(ey<b-.505){
     wall(a-.31,a+.31,b-.505,.77,1.32,pale,steel)
     wall(a-.22,a+.22,b-.505,1.12,1.2,dark)
     wall(a-.18,a+.18,b-.505,1.15,1.17,cyan)
    }
   }else{
    block(a,b,.61,.32,0,.86,steel,steel,dark)
    block(a,b,.74,.415,.86,1.02,steel,pale,steel)
    for(let j=-3;j<=3;j++)deck(a+.17*j-.06,a+.17*j+.06,b-.35,b-.29,1.02,j===-3?amber:light)
    block(a,b+.14,.69,.072,1.02,1.49,steel,'#334c61',dark)
    if(ey<b+.068){
     const l=b+.068
     wall(a-.65,a+.65,l,1.065,1.45,'#143646',dark)
     for(let j=0;j<13;j++){
      const c=a-.59+j*.092
      wall(c,c+.061,l,1.11,1.14+.16*(1+Math.sin(j*.6+s.time*.8))*.5,j>10?amber:cyan)
     }
     wall(a-.59,a+.59,l,1.35,1.38,steel)
     wall(a-.59,a-.58+1.16*(a<0?s.burn||0:Math.min(1,s.v/7800)),l,1.35,1.38,light)
    }
   }
  }
  g.restore()
 }
 return {toggle,sync,step,look,center,hover,coast,camera,draw,key,
  get status(){return status()},get active(){return active()},get windowVisible(){return !active()||glass}}
})()
