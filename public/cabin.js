'use strict'
// Walk in hull coordinates (starboard, forward, up). Only the eye moves
// relative to the ship. Position, guidance, lights and radio stay on the hull.
globalThis.shipCabin=(()=>{
 let host,x,y,yaw,pitch,stride,bob,glass=true
 // The walker's own view: third person or first, the way the body faces,
 // its pace, and how far the camera has backed away.
 let third=false,adrift=false,sped=0,facing=0,pace=0,boom=0,seen=0
 const back=2.35,side=.4
 // The furnished room needs WebGL. Without it the flat drawing below stays.
 const interior=()=>globalThis.shipInterior?.ready()?shipInterior:null
 const active=()=>host===s&&!s.walk&&!s.trip&&!s.exitHop&&!s.homing&&!s.launch&&!s.auto
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
 function center(){yaw=0;pitch=.09}
 function look(dx,dy){yaw+=dx;pitch=clamp(pitch+dy,-1.525,1.525)}
 function reset(){
  keys={};drag=null;joyX=joyY=0;flightTap=null
  releaseSteering()
 }
 let touch,viewTouch,podTouch
 function touchLabels(inside){
  if(typeof requestResize==="function")requestResize()
  if(!touch)return
  touch.textContent=inside?'Pilot':'Cabin'
  viewTouch.hidden=!inside
  $('touch').classList?.toggle('aboard',inside)
  $('ascend').textContent=inside?'Scan':'Up'
  $('descend').textContent=inside?'Hover':'Down'
 }
 if(typeof document!=='undefined'&&$('touch')){
  touch=document.createElement('button')
  touch.onclick=toggle
  viewTouch=document.createElement('button')
  viewTouch.textContent='View';viewTouch.onclick=switchView
  podTouch=document.createElement('button')
  podTouch.className='podTouch';podTouch.hidden=true;podTouch.onclick=()=>dropPod.press()
  $('touch').append(touch,viewTouch,podTouch)
  touchLabels(false)
 }
 function sync(){
  if(podTouch){
   const label=globalThis.dropPod?.label(s)||s.pod&&s.landed&&!s.walk,text=s.pod?'To ship':'Drop pod'
   if(podTouch.hidden===!!label)podTouch.hidden=!label
   if(podTouch.textContent!==text)podTouch.textContent=text
   if(touch.hidden!==!!s.pod)touch.hidden=!!s.pod
  }
  // Do not re-enter on the next boarding after an external warp, landing
  // request or world switch.
  if(host&&!active()){if(host===s&&!s.walk)firstPerson=!third;host=null;touchLabels(false)}
 }
 function switchView(){
  if(!active())return
  third=!third;boom=0
  notify(third?'Third person':'First person')
 }
 function toggle(){
  if(active()){
   // The ship goes on as it was until the pilot takes over.
   s.steady=!s.landed&&!s.coast&&!!s.hold&&s.v>.03&&!adrift
   s.regain=s.steady?sped:0
   reset();host=null;firstPerson=!third;touchLabels(false)
   notify(s.steady?'At the helm · Speed kept · Thrust to take over':'At the helm · Manual controls');return
  }
  if(s.pod&&!s.walk)return notify('The pod has no cabin · Return to your ship first')
  if(s.walk||s.trip||s.homing||s.exitHop||s.launch||s.auto)return notify('Board the ship and finish guidance first')
  host=s;third=!firstPerson;firstPerson=true;reset();touchLabels(true)
  adrift=s.v<highDrift(s)*.3;sped=adrift?0:s.v
  s.duskCruise=null;s.course=s.freeLook=s.fallFast=false
  s.orbitYaw=s.orbitPitch=s.riseTo=0
  if(!s.landed&&!s.coast){s.hold=true;s.free=false;s.launchHold=false}
  x=0;y=interior()?1.15:-1.38;stride=bob=facing=pace=boom=0;center()
  notify(pad.using?pad.legend('Sticks move & look · ← View · Y Pilot'):'WASD walk · Drag to look · V View · Y Pilot')
 }
 function status(){
  return s.landed?'PARKED':s.scenic?'FLYING ITSELF':s.flare?'LANDING BURN':s.coast?'ORBIT':s.free?'COAST':adrift&&highDrift(s)>1?'DRIFTING':sped>s.v*1.05&&s.v>.03?'SLOW GLIDE':s.v>.03?'VELOCITY HOLD':'HOVER'
 }
 function hover(){
  if(s.landed)return notify('Parked · Return to helm to take off')
  s.coast=s.free=s.launchHold=s.flare=false;s.hold=true
  s.vel=[0,0,0];s.v=0;adrift=true;sped=0;s.scenic=null
  notify(highDrift(s)>1?'Hover · Drifting slowly over the ground':'Hover · Thrusters holding station')
 }
 function coast(){
  if(s.landed)return notify('Parked · Return to helm to take off')
  s.hold=s.launchHold=false;s.free=true;adrift=false;sped=0;s.scenic=null
  notify('Coasting · Gravity active · 0 to hover')
 }
 function key(k,shift){
  if(k==='KeyI'&&shift){toggle();return true}
  if(!active())return false
  if(k==='KeyY')toggle()
  else if(k==='KeyV')switchView()
  else if(k==='Digit0')hover()
  else if(k==='KeyK')coast()
  else if(/^(Key[WASDQEXC]|Arrow.*|Shift.*|Space)$/.test(k))keys[k]=true
  else if(['KeyL','KeyG','KeyR','Backquote','Digit8','Home','KeyT'].includes(k)||k==='KeyH'&&shift)notify('Y · Return to helm first')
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
  if(interior())return shipInterior.clear(a,b)
  return !furniture.some(o=>Math.abs(a-o.x)<o.w/2+.21&&Math.abs(b-o.y)<o.d/2+.21)
 }
 function step(c,dt){
  dt=Math.min(.15,dt)
  look(c.turn*dt*2.25,c.pitch*dt*1.63)
  const dist=(c.boost?3.85:2.12)*dt/Math.max(1,Math.hypot(c.side,c.forward))
  const u=Math.cos(yaw),v=Math.sin(yaw)
  // The furnished room keeps its own walls.
  const w=interior()?9:0
  const a=clamp(x+(u*c.side+v*c.forward)*dist,-2.42-w,2.42+w)
  const b=clamp(y+(u*c.forward-v*c.side)*dist,-4.14-w,4.12+w)
  const ox=x,oy=y
  if(clear(a,y))x=a
  if(clear(x,b))y=b
  const travel=Math.hypot(x-ox,y-oy)
  // Two boots to a stride of 1.36 m, as outside. Turn the body into the walk.
  const beat=Math.floor(stride/Math.PI+.5)
  stride+=travel*4.62
  if(travel>0&&Math.floor(stride/Math.PI+.5)!==beat&&typeof trailSound==='function')trailSound('plank',1.12+.1*Math.random())
  pace=mix(pace,dt?travel/dt:0,1-Math.exp(-dt*12))
  if(travel>.0005){
   const turn=Math.atan2(x-ox,y-oy)-facing
   facing+=Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-dt*11))
  }
  bob=mix(bob,travel?Math.sin(stride*2)*.02:0,1-Math.exp(-dt*19))
  return {cabinHold:!s.landed&&!s.coast&&s.hold,adrift}
 }
 // Step the camera over the right shoulder and back, as far as the room allows.
 function follow(eye,[right,,front]){
  const room=interior()
  const reach=(at,d,want)=>{
   if(room)return room.reach(at,d,want)
   let t=want
   for(let i=0;i<3;i++){
    const edge=[2.55,4.2,3.05][i],low=i===2?.2:-edge
    if(d[i]>1e-6)t=Math.min(t,(edge-at[i])/d[i]);else if(d[i]<-1e-6)t=Math.min(t,(low-at[i])/d[i])
   }
   return Math.max(0,t)
  }
  const shift=reach(eye,right,side)
  for(let i=0;i<3;i++)eye[i]+=right[i]*shift
  const want=reach(eye,front.map(v=>-v),back),dt=Math.max(0,Math.min(.2,s.time-seen));seen=s.time
  boom=boom?Math.min(want,mix(boom,want,1-Math.exp(-dt*5))):want
  for(let i=0;i<3;i++)eye[i]-=front[i]*boom
 }
 // Boot targets for the engine's figure: right, forward and up from the eye.
 function boots(){
  const gait=smooth(.17,1.6,pace),pose=[1,0,0,0]
  for(const k of [-1,1]){
   const swing=k*Math.sin(stride)*gait,lift=Math.max(0,k*Math.cos(stride))*gait
   pose.push(k*.125,-.01+.34*swing,-1.609+.15*lift)
  }
  return pose
 }
 function crew(p,w,h){
  const {eye,local}=p.cabin
  if(!third||boom<.6||typeof alpine==='undefined')return
  return alpine.cabinCrew?.({eye:[eye[0]-x,eye[1]-y,eye[2]-1.72],basis:local,fov:p.fov,time:s.time,turn:facing-Math.atan2(local[2][0],local[2][1]),step:stride,speed:pace,boots:boots()},w,h)
 }
 // What the lamps cannot give: the Sun and the light of the world outside.
 function daylight(p){
  const {hull}=p.cabin,sun=p.sun,space=smooth(9000,90000,s.h),air=s.body===0?1-space:0
  const horizon=-Math.sqrt(s.h*(2*R+s.h))/(R+s.h),up=smooth(horizon-.004,horizon+.02+.1*air,sun[2])
  const cloud=1-.85*air*Math.max(0,Math.min(1,.4+(p.weather?.[0]??-1)*1.4+(p.weather?.[1]||0)))
  const day=smooth(-.16,.45,sun[2]),far=(R/(R+s.h))**2
  const low=[.42,.55,.72].map(v=>v*day*air),high=(s.body===0?[.5,.66,.9]:[.62,.58,.54]).map(v=>v*day*space*far)
  return {
   sun:toBasis(hull,sun),sunTone:[1,.95,.87].map((v,i)=>v*3.4*up*cloud*(1-air*(1-smooth(-.02,.4,sun[2]))*[.1,.45,.75][i])),
   planet:toBasis(hull,[0,0,air>.5?1:-1]),planetTone:low.map((v,i)=>v+high[i])
  }
 }
 function draw(g,p,w,h){
  const room=interior(),suit=crew(p,w,h)
  if(room){
   const {eye,local}=p.cabin,up=unit(s.pos),forward=unit(add(s.nose,up,-dot(s.nose,up)))
   const trips=globalThis.shipTrips,trip=trips?.active&&{name:trips.active.name||'your stop',time:trips.time()}
   const info={trip,time:s.time,h:s.h,v:s.v,burn:s.burn||0,bank:s.bank||0,pitch:s.pitch||0,heading:s.yaw,lat:s.lat,lon:s.lon,track:[up,forward],
    name:titleOf(s.body),status:status(),earth:s.body===0,tint:s.body===0?[.2,.78,1]:[1,.74,.46]}
   if(room.draw(g,{eye,local,fov:p.fov,...daylight(p),lamps:mix(.8,.56,smooth(9000,90000,s.h)),walker:third&&[x,y],suit,info},w,h)){glass=null;gaze={eye,front:local[2]};return}
  }
  flat(g,p,w,h)
  if(suit)g.drawImage(suit.canvas,0,0,suit.cols,suit.rows,suit.x,suit.y,suit.w,suit.h)
 }
 // Only labels and the phone ask, so look for the glass when they do.
 let gaze
 function windowVisible(){
  if(glass===null)glass=globalThis.shipInterior.sees(gaze.eye,gaze.front)
  return glass
 }
 function camera(aspect){
  const p=mountView(s,true,aspect),lamp=p.lampPose
  let hull=[cross(lamp.forward,lamp.up),lamp.forward,lamp.up]
  // Far above a world its edge lies well below level. Trim the nose down
  // to put it across the forward glass, unless the pilot aimed lower still.
  const wanted=smooth(40000,200000,s.h)*(Math.min(1.25,Math.acos(R/(R+s.h)))+.07)
  const trim=wanted-Math.asin(clamp(-lamp.forward[2],-1,1))
  if(trim>0){
   const [r,f,u]=hull,a=Math.cos(trim),b=Math.sin(trim)
   hull=[r,add(mul(f,a),u,-b),add(mul(u,a),f,b)]
  }
  const eye=[x,y,1.64+(third?0:bob)]
  const u=Math.cos(yaw),v=Math.sin(yaw),a=Math.cos(pitch),b=Math.sin(pitch)
  const local=[[u,-v,0],[v*b,u*b,a],[v*a,u*a,-b]]
  const [right,,front]=local.map(axis=>fromBasis(hull,axis))
  if(third)follow(eye,local)
  const offset=fromBasis(hull,[eye[0],eye[1],eye[2]-1.35])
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
  p.cabin={eye,local,hull}
  return p
 }
 // Project the deck and bulkheads over the already rendered outside
 // scene. Near-plane clipping also handles walking up to the glass.
 function flat(g,p,w,h){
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
 return {toggle,switchView,sync,step,look,center,hover,coast,camera,draw,key,
  get status(){return status()},get active(){return active()},// Where the walker is, as plain data.
  get stage(){return {x,y,yaw,pitch,facing,third,adrift,sped}},set stage(v){({x,y,yaw,pitch,facing,third,adrift,sped=0}=v);boom=0},
  get third(){return third},get flat(){return !interior()},get windowVisible(){return !active()||windowVisible()}}
})()
