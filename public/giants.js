// Sparse, seeded territories plus optional summons. One timestamp drives
// movement, climbable surfaces, weapon targeting and multiplayer replay.
const giants=(()=>{
 const actors=new Map(),rocks=[],flashes=[],layer=document.createElement('div')
 // One round of the rifle is the measure of its stone.
 const toughness=68,hp=4,reach=5900,reload=1.12,windup=2.4,falling=13,settle=9
 const names=['Cairn','Vesper','Beacon','Bellwether'],wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
 let attention,gaits,route0,cross,soleData,feetData,ridges,palms,airgun=false,volley=0,aimNext,turn=0,heelHint,clampTime=0,lastSlice=-100,blasts=[]
 let aimStart=0,boltStage=0
 const aiming=new Set()
 // How each kind behaves. A gentle one never answers a shot.
 const tempers=[{},{},{},{gentle:true}]
 // Titans that live somewhere, by number: [x, y, size, heading, kind, -1,
 // loop]. A place adds its own, and a loop of [east, north] metres around
 // x, y if it should keep to a path instead of wandering. Below half size a stride is as long as the legs allow
 // and a rider's pace is a person's.
 const residents=new Map()
 const small=o=>o.k<.5
 // Only the tall ones call up the sights and the ride buttons from afar.
 const quarry=o=>o.hp&&!small(o)&&o.d<reach
 function lodge(id,at){
  if(!at){residents.delete(id);if(actors.delete(id)&&s.climb?.id===id)dismount()}
  else residents.set(id,at)
 }
 let m,c,bodies,lies,ruins,stones,near=[],scope=false,chosen,fireAt=-Infinity,last=0,camera,seen,stunned=-1e12
 layer.id='hunt';layer.hidden=true
 layer.innerHTML='<button id="findGiant">Locate</button><span></span><button id="rifleScope">Scope</button>'
 $('hud').append(layer)
 const status=layer.querySelector('span')
 const route=document.createElement('button');route.id='climbAction';route.hidden=true;$('hud').append(route)
 const palm=document.createElement('button');palm.id='palmAction';palm.hidden=true;palm.textContent='Ride in hand · 7';palm.onclick=approachHand;$('hud').append(palm)
 const cannon=document.createElement('button');cannon.id='cannon';cannon.hidden=true;$('hud').append(cannon)
 const alert=document.createElement('div');alert.id='incoming';alert.hidden=true;$('hud').append(alert)
 function attach(mesh,config){
  m=mesh;c=config
  attention=new Float32Array(m.memory.buffer,m.inspectData(),12)
  gaits=new Float32Array(m.memory.buffer,m.gaitData(),120)
  route0=new Float32Array(m.memory.buffer,m.routeInput(),16)
  soleData=new Float32Array(m.memory.buffer,m.soleData(),96)
  feetData=new Float32Array(m.memory.buffer,m.footData(),48)
  cross=new Float32Array(m.memory.buffer,m.crossData(),900)
  palms=new Float32Array(m.memory.buffer,m.handData(),12*4)
  ridges=new Float32Array(m.memory.buffer,m.ridgeData(),12*25*4)
  ruins=new Uint32Array(m.memory.buffer,m.giantRuin(),12)
  bodies=new Float32Array(m.memory.buffer,m.giantBuffer(),12*16)
  lies=new Float32Array(m.memory.buffer,m.giantLies(),12*6)
  stones=new Float32Array(m.memory.buffer,m.stoneBuffer(),28*16)
 }
 function actor(id,spawn){
  if(actors.has(id))return actors.get(id)
  spawn??=residents.get(id)
  const n=Math.floor(id/10001)-5000,r=id%10001-5000
  const rand=j=>((Math.imul(id^j,19349663)>>>0)%997)/997
  const [x,y,k,dir,kind,born,loop]=spawn||[(n+rand(521)*.48-.24)*6500,(r+rand(281)*.48-.24)*6500,.86+rand(18)*.39,TAU*rand(823),id&1,-1]
  const o={id,x,y,homeX:x,homeY:y,k,dir,kind,born,loop,name:names[kind],hp,condition:things.whole('titan'),locks:3,last:-1e12,dead:-1e12,attack:-1e12,bearing:dir,seed:rand(328)*12,spine:new Float32Array(100)}
  actors.set(id,o);return o
 }
 // Integrate the heading in equal steps of arc length. Opposite halves
 // cancel displacement exactly, so a replay needs only the seed and clock.
 // Long traverses alternate with banks, switchbacks and broad turns.
 // One stride, two steps, covers `strideOf` meters at size one. Nine strides
 // make a traverse. The time a step takes grows with the root of the leg.
 const rate=2.1,legs=5,span=9,strideOf=539,hop=1.1744,period=span*legs,res=30,N=period*res
 function routeFor(o){
  const path=new Float64Array(3*(N+1))
  if(o.loop){
   // Equal steps along the closed loop, however its points are spaced.
   const n=o.loop.length,far=[0]
   for(let i=0;i<n;i++)far.push(far[i]+Math.hypot(o.loop[(i+1)%n][0]-o.loop[i][0],o.loop[(i+1)%n][1]-o.loop[i][1]))
   const on=d=>{d=(d%far[n]+far[n])%far[n];let i=0;while(far[i+1]<d)i++;const a=o.loop[i],b=o.loop[(i+1)%n],f=(d-far[i])/(far[i+1]-far[i]);return [mix(a[0],b[0],f),mix(a[1],b[1],f)]}
   for(let i=0;i<=N;i++){
    const d=far[n]*i/N,a=on(d-3),b=on(d+3),yaw=Math.atan2(b[1]-a[1],b[0]-a[0]),j=3*i
    ;[path[j],path[j+1]]=on(d);path[j+2]=i?path[j-1]+wrap(yaw-path[j-1]):yaw
   }
   return path
  }
  const mirror=o.id&1?1:-1,phase=o.seed,wide=1.18+.21*Math.sin(phase*13)
  const bend=a=>wide*Math.sin(2*a+phase)+.55*Math.sin(4*a+phase*3)+.24*Math.sin(8*a-phase)
  const start=bend(0),step=strideOf*(small(o)?o.k:1)/res
  for(let i=0;i<=N;i++){
   const t=i*TAU/N,j=3*i
   path[j+2]=o.dir+mirror*(t+bend(t)-start)
   if(i){
    const h=.5*(path[j-1]+path[j+2])
    path[j]=path[j-3]+step*Math.cos(h)
    path[j+1]=path[j-2]+step*Math.sin(h)
   }
  }
  return path
 }
 function point(o,d){
  const path=o.path??=routeFor(o)
  const s=(d%period+period)%period*res,i=Math.min(N-1,Math.floor(s)),j=3*i
  return {x:o.homeX+mix(path[j],path[j+3],s-i),y:o.homeY+mix(path[j+1],path[j+4],s-i),b:mix(path[j+2],path[j+5],s-i)}
 }
 function clock(o,t){
  // Briefly brace during pickup. Accumulate the lost clock time so the
  // route never snaps forward when the hand lifts or another rider boards.
  const dt=Math.max(0,t-(o.brace??Infinity))
  const wait=(o.delay||0)+(dt<.2?dt*dt*2.5:dt<2?dt-.1:dt<3?2.4-.5*(3-dt)**2:2.4)
  // A ruined leg slows every step from the moment it gives way.
  const lost=o.pace<1?Math.max(0,t-o.lameAt)*(1-o.pace):0
  return (t-(o.born<0?0:o.born)-wait-lost)*rate+(o.born<0?o.seed*23:8)
 }
 // Ruined legs slow it and let it sag. The clock keeps what was lost, so
 // nothing jumps, and a guardian in the air lands first.
 function hobble(o,t){
  const pace=Math.max(.15,things.able('titan',o.condition).move)
  if((o.pace??1)===pace)return
  if(o.pace<1)o.delay=(o.delay||0)+Math.max(0,t-o.lameAt)*(1-o.pace)
  o.sank=sag(o,t);o.pace=1
  let at=t
  while(at<t+30&&aloft(o,distance(o,at)))at+=.25
  o.pace=pace;o.lameAt=at;o.grounded=Math.floor(distance(o,at)/span)
 }
 const sag=(o,t)=>o.lameAt==null?0:mix(o.sank,150*(1-o.pace),smooth(0,4,t-o.lameAt))
 function aloft(o,d){
  const leg=Math.floor(d/span),flight=(d-leg*span-o.crest+hop/2)/hop
  return ((leg%legs)+legs)%legs===3&&o.crestLeg===leg&&flight>-.6&&flight<1.5
 }
 function distance(o,t){
  const a=clock(o,t),leg=Math.floor(a/240),cycle=a-leg*240
  const u=sat((cycle-10)/213),e=.18
  return span*leg+span*(u<e?u*u/(2*e):u>1-e?1-e-(1-u)**2/(2*e):u-e*.5)/(1-e)
 }
 // The ground under the hips and its slope ahead.
 function sampleGround(o,t,out){
  const {x,y,b}=point(o,distance(o,t)),cs=Math.cos(b),sn=Math.sin(b)
  out[0]=m.terrainLevel(x,y)
  out[1]=m.terrainLevel(x+cs*210,y+sn*210)-out[0]
 }
 function rig(o,t){
  const rev=m.worldRevision(),near=s.climb?.id===o.id||o.contact||(o.reach!=null&&t-o.reach<11)
  const interval=near?.082:o.d<1800?.08:o.d<3500?.12:.18
  const r=o.rig??={a:new Float32Array(2),b:new Float32Array(2),legs:[{},{}],soles:new Float32Array(8),rev:-1,
    floor:new Float32Array(2),gait:new Float32Array(10),cross:new Float32Array(75),feet:new Float32Array(4)}
  if(r.rev!==rev||t<r.t0||t>r.t1+interval){
   r.t0=t;r.t1=t+interval;r.rev=rev
   sampleGround(o,r.t0,r.a);sampleGround(o,r.t1,r.b)
  }else if(t>=r.t1){
   r.t0=r.t1;r.t1=Math.max(t+interval*.5,r.t0+interval)
   const buf=r.a;r.a=r.b;r.b=buf;sampleGround(o,r.t1,r.b)
  }
  const u=(t-r.t0)/(r.t1-r.t0)
  for(let j=0;j<2;j++)r.floor[j]=mix(r.a[j],r.b[j],u)
  return r
 }
 // Sample a footprint once on assignment. Hold its position AND heading
 // through stance. Forward and lateral slopes are independent of body yaw.
 function support(o,i,n){
  const center=point(o,n-(i?.5:0)),b=center.b,c=Math.cos(b),s=Math.sin(b)
  const side=(i?1:-1)*151*o.k,x=center.x-s*side,y=center.y+c*side
  const u=o.k*113,v=o.k*73,h=m.terrainLevel(x,y)
  const limit=a=>Math.max(-.82,Math.min(.82,a))
  const pitch=limit((m.terrainLevel(x+c*u,y+s*u)-m.terrainLevel(x-c*u,y-s*u))/(2*u))
  const roll=limit((m.terrainLevel(x-s*v,y+c*v)-m.terrainLevel(x+s*v,y-c*v))/(2*v))
  return {x,y,h,b,pitch,roll}
 }
 function plant(o,r,i,d,cs,sn,tuck){
  const leg=r.legs[i],f=d+(i?1:.5),n=Math.floor(f),p=f-n
  if(leg.n!==n||leg.rev!==r.rev){
   leg[0]=leg.n+1===n&&leg.rev===r.rev?leg[1]:support(o,i,n)
   leg[1]=support(o,i,n+1);leg.n=n;leg.rev=r.rev
  }
  const u=smooth(.58,1,p),l=leg[0],h=leg[1]
  // The heel peels off first and the toes come up again before it lands.
  const roll=.5*smooth(0,.22,u)*smooth(.62,.25,u)-.24*smooth(.6,.85,u)*smooth(1,.92,u)
  const x=mix(l.x,h.x,u)-o.x,y=mix(l.y,h.y,u)-o.y
  r.feet[i*2]=mix((x*cs+y*sn)/o.k,i?-84:92,tuck)
  r.feet[i*2+1]=mix((y*cs-x*sn)/o.k,i?142:-142,tuck)
  r.soles[i*4]=wrap(l.b+wrap(h.b-l.b)*u-o.yaw)*(1-tuck)
  r.soles[i*4+1]=mix(mix(l.pitch,h.pitch,u)-roll,i?-.41:.23,tuck)
  r.soles[i*4+2]=mix(l.roll,h.roll,u)*(1-tuck)
  leg.lift=4*u*(1-u)*(82+Math.abs(l.h-h.h)*.4/o.k)*(1-tuck)+(i?73:109)*tuck
  return mix(l.h,h.h,u)
 }
 function pose(o,t){
  if(o.poseTime===t)return
  o.poseTime=t
  if(t-o.last>240&&o.last!==-1e12){
   // Legs mend. An arm that came off lies somewhere, so it stays off.
   o.condition=o.condition.map((v,i)=>o.hp&&arms.includes(i)&&!v?0:1);hobble(o,o.last+240)
   o.last=-1e12;o.hp=hp;o.dead=-1e12;o.locks=3
  }
  const total=distance(o,t),leg=Math.floor(total/span),d=total-leg*span,at=point(o,total)
  const yaw=o.yaw=at.b,cs=Math.cos(yaw),sn=Math.sin(yaw)
  o.x=at.x;o.y=at.y
  const r=rig(o,t),base=r.floor[0],grade=r.floor[1]
  const step=TAU*d,pace=smooth(0,1,d)*smooth(span,span-1,d)
  // Crest scout is independent of the per-frame rig. Both ends of the
  // ballistic span are double-support phases, in the constant-speed band.
  if(o.crestLeg!==leg){
   o.crestLeg=leg
   let high=-Infinity
   const at=n=>{const p=point(o,leg*span+n);return m.terrainLevel(p.x,p.y)}
   for(let j=1.86;j<=7.34;j+=.783){
    const v=at(j)
    if(v>high){high=v;o.crest=j}
   }
   o.take=at(o.crest-hop/2);o.land=at(o.crest+hop/2)
   o.apex=Math.min(360,182*o.k+Math.max(0,high-(o.take+o.land)*.5))
  }
  // A guardian strides over most crests. Once in each circuit of five
  // traverses it leaves the ground, and the landing is felt for miles.
  const leaps=!small(o)&&((leg%legs)+legs)%legs===3&&!(t>=o.lameAt&&(o.pace<1||leg===o.grounded))
  const flight=leaps?(d-o.crest+hop/2)/hop:0,u=sat(flight),air=4*u*(1-u)
  const tuck=smooth(0,.79,air),compress=leaps?88*smooth(.42,0,Math.abs(flight+.09))+104*smooth(.38,0,Math.abs(flight-1.07)):0
  const left=plant(o,r,0,total,cs,sn,tuck),right=plant(o,r,1,total,cs,sn,tuck)
  const floor=.6*base+.2*(left+right)-compress*o.k
  const leap=air*o.apex+tuck*(mix(o.take,o.land,u)-floor)
  o.air=air;o.progress=d
  const sunk=small(o)?22*o.k:22 // how deep the soles press in
  o.z=floor-sunk+leap
  const age=t-o.last,wind=t-o.attack,death=t-o.dead
  const phase=t*.51+o.seed,hit=smooth(.78,0,age)
  // Examine the verge during alternate rest stops. Ease into the crouch
  // before pitching the head. Both feet are held throughout the pause.
  const cycle=clock(o,t)+17,stop=Math.floor(cycle/240),f=cycle-stop*240
  const inspect=o.inspect=stop%2===1?smooth(0,14,f)*smooth(34,23,f)*smooth(.2,2,age)*smooth(2,4,t-(o.reach??-100)):0
  const lean=inspect*162+11*Math.sin(phase*.7)-hit*28+Math.max(-38,Math.min(67,grade*.42))+pace*25
  const bob=-Math.max(inspect*137,sag(o,t))+10*Math.sin(phase)+hit*14-22*air
  const ew=(o.kind?79:62)+lean
  const g=gaitOf(o,d,step,pace*(1-tuck)),[ex,ey,ez]=twist(g,ew,0,1079+bob)
  o.eye=[o.x+o.k*(ex*cs-ey*sn),o.y+o.k*(ex*sn+ey*cs),o.z+ez*o.k]
  o.row=[o.x,o.y,o.z,o.k,yaw,o.kind,phase%TAU,age,o.hp?-1:death*6.7/falling,wind*1.6/windup,bob,lean,o.born<0?1:sat((t-o.born)/settle),pace*(1-tuck),mix((left-floor+sunk)/o.k,22,tuck)+r.legs[0].lift,mix((right-floor+sunk)/o.k,22,tuck)+r.legs[1].lift]
  // The way up: heel, calf, thigh and back, from the joints that are drawn.
  // Four numbers for each of 25 places, then the way across for each.
  route0.set([o.kind,r.feet[2],r.feet[3],o.row[15],bob,lean,...g])
  const way=new Float32Array(m.memory.buffer,m.titanRoute(),175)
  o.spine.set(way.subarray(0,100));r.cross.set(way.subarray(100))
 }
 // Weight goes over one foot before the other leaves the ground. The hips
 // drop on the free side, the chest leans and turns the other way a little
 // later, and the arms come last. A landing gives, then recovers.
 function gaitOf(o,d,step,pace){
  const g=o.rig.gait,give=2*d-Math.floor(2*d)
  g[0]=30*pace*Math.cos(step-1.38)
  g[1]=.036*pace*Math.cos(step-1.95);g[2]=.075*pace*Math.cos(step-.55)
  g[3]=-.05*pace*Math.cos(step-1.7);g[4]=-.09*pace*Math.cos(step)
  g[5]=step%TAU;g[6]=pace
  g[8]=pace*(12*Math.cos(2*step-3.4)-9*Math.sin(Math.PI*smooth(0,.4,give)))
  return g
 }
 // From the upright body to the one in mid stride. The same as Torso in
 // titan-body.h.
 const twist=(g,x,y,z)=>[x-g[2]*y,y+g[2]*x+g[1]*(z-410)+g[0],z-g[1]*y+g[8]]
 function tread(o,j,offset=0){
  const k=Math.min(23,Math.floor(j)),r=j-k,axis=i=>mix(o.spine[k*4+i],o.spine[k*4+4+i],r)
  const side=i=>offset*mix(o.rig.cross[3*k+i],o.rig.cross[3*k+3+i],r)
  const cs=Math.cos(o.yaw),sn=Math.sin(o.yaw),x=axis(0)+side(0),y=axis(1)+side(1)
  return [o.x+o.k*(cs*x-sn*y),o.y+o.k*(sn*x+cs*y),o.z+o.k*(axis(2)+side(2)),axis(3)]
 }
 function wildCell(id){
  let h=Math.imul(id^(id>>>16),0x7feb352d);h=Math.imul(h^(h>>>15),0x846ca68b)
  return ((h^(h>>>16))>>>0)%64===0
 }
 // The wind of an explosion strikes every limb at once.
 function blast(){
  if(room||!m)return
  const t=liveWorld.now()
  for(const o of near){
   const w=o.hp&&shockwave.crossed(o.x,o.y,600*o.k)
   if(!w||w.wind<25)continue
   for(let part=1;part<6;part++)things.harm('titan',o.condition,part,things.hit('blast',(w.wind/110)**2),toughness)
   o.last=t;hobble(o,t)
  }
 }
 // Only the world update can issue impacts. Targeting, replays and
 // interpolation can evaluate pose at arbitrary times without side effects.
 let impactAt=-1e8,force=0,felt=true
 function tremor(){
  const dt=liveWorld.now()-impactAt
  return dt<0||dt>1.9?0:force*(1-dt/1.9)**3
 }
 // Light, ground and air each carry a footfall at their own speed. The foot
 // lands in silence, the ground kicks, and the sound rolls in seconds later.
 const AIR=343,GROUND=1900
 const outdoors=()=>audio&&ac&&typeof outsideBus!=='undefined'&&outsideBus&&!paused
 // Everything a guardian does leaves through one distant source: dulled by
 // the air, placed left or right, late, and answered by the far hillsides.
 function horizon(d,x,y,o){
  const wait=ac.createDelay(14),air=ac.createBiquadFilter(),pan=ac.createStereoPanner?.(),into=ac.createGain()
  wait.delayTime.value=Math.min(13.5,d/AIR);air.type='lowpass';air.Q.value=.4
  air.frequency.value=130+2300/(1+d/420)
  into.connect(air);air.connect(wait)
  if(pan){pan.pan.value=.7*Math.sin(Math.atan2(o.x-x,o.y-y)-(s.yaw||0));wait.connect(pan);pan.connect(outsideBus)}
  else wait.connect(outsideBus)
  for(const [late,level] of [[.83,.24],[1.9,.12]]){
   const echo=ac.createDelay(3),soft=ac.createBiquadFilter(),g=ac.createGain()
   echo.delayTime.value=late;soft.type='lowpass';soft.frequency.value=320;g.gain.value=level
   wait.connect(echo);echo.connect(soft);soft.connect(g);g.connect(outsideBus)
  }
  return into
 }
 function footfall(o,x,y,d,power){
  if(!outdoors())return
  const near=1.9/Math.sqrt(1+d/360),bus=horizon(d,x,y,o),rate=.92+.16*Math.random()
  const recorded=globalThis.fieldAudio?.play(ac,'bigboom',.52*rate,.62*power*near,bus)
  if(recorded)fieldAudio.play(ac,o.kind>1?'land':'digrock',.34*rate,.34*power*near,bus)
  // The pressure wave itself, too low for small speakers to exaggerate.
  tone(bus,46*rate,25,1.25,(recorded?.16:.3)*power*near,.02)
 }
 function tone(bus,from,to,length,level,attack,type='sine',late=0){
  const t=ac.currentTime+late,osc=ac.createOscillator(),gain=ac.createGain()
  osc.type=type;osc.frequency.setValueAtTime(from,t);osc.frequency.exponentialRampToValueAtTime(to,t+length)
  gain.gain.setValueAtTime(.00001,t);gain.gain.linearRampToValueAtTime(level,t+attack)
  gain.gain.setValueAtTime(level,t+Math.max(attack,length*.45));gain.gain.exponentialRampToValueAtTime(.00001,t+length)
  osc.connect(gain);gain.connect(bus);osc.start(t);osc.stop(t+length+.02)
 }
 // Each guardian has a voice, heard when it arrives, stops to look around,
 // answers an attack or falls. Stone grinds, the beast lows, Beacon sounds
 // a pair of foghorns.
 function voice(o,x,y,d,power=1){
  if(!outdoors()||d>7000)return
  if(!small(o)&&d<4500)globalThis.signals?.report('drama',{from:'giant',what:o.hp?'arrival':'blow',power:.4+.6*smooth(4500,600,d)})
  const bus=horizon(d,x,y,o),near=4.2*power/Math.sqrt(1+d/900),throat=ac.createBiquadFilter()
  throat.type='lowpass';throat.Q.value=2.2;throat.connect(bus)
  const t=ac.currentTime
  if(o.kind===3){
   // One slow stroke of a great bell: a hum, the note and its partials.
   throat.frequency.value=1500;throat.Q.value=.3
   const pitch=small(o)?2.4:1
   for(const [hz,level,length] of [[49,.10,9],[98,.09,7],[117.6,.05,5],[147,.035,4],[196,.045,3],[261,.02,2]])tone(throat,hz*pitch,hz*pitch*.998,length,level*near*(small(o)?.35:1),.012)
  }else if(o.kind===2){
   throat.frequency.value=310
   for(const [hz,late] of [[55,0],[55.4,0],[82.6,.05],[41.2,3.6],[41.5,3.6],[61.9,3.65]])tone(throat,hz,hz*.988,late?4.6:3.2,.05*near,.35,'sawtooth',late)
  }else if(o.kind===1){
   throat.frequency.setValueAtTime(150,t);throat.frequency.linearRampToValueAtTime(520,t+1.7);throat.frequency.linearRampToValueAtTime(120,t+6)
   for(const [a,b] of [[63,34],[64.6,34.7],[95,50]])tone(throat,a,b,6.2,.04*near,.9,'sawtooth')
   globalThis.fieldAudio?.play(ac,'thunder',.6,.3*near,throat)
  }else{
   throat.frequency.setValueAtTime(210,t);throat.frequency.linearRampToValueAtTime(330,t+3)
   for(const [a,b] of [[37,31],[38.1,31.8]])tone(throat,a,b,6.4,.07*near,1.4,'sawtooth')
   globalThis.fieldAudio?.play(ac,'shatter',.26,.28*near,bus)
   globalThis.fieldAudio?.play(ac,'rumble',.6,.25*near,bus)
  }
 }
 // The ground carries a blow of this strength to the player, `d` metres away.
 function shake(t,d,strength){
  if(strength<=.004||s.climb)return
  // A distant step never cuts short a stronger one still arriving.
  if(t>=impactAt+.5||strength>force){force=Math.max(tremor(),strength);impactAt=t+d/GROUND;felt=false}
 }
 // An arm that is ruined comes off and is an object of its own from then on:
 // pieces.js lets it fall, and everybody meets the same outline as before.
 const arms=[2,3],fallen=[]
 function shed(o,part){
  const i=near.indexOf(o)
  if(part===3){o.reach=null;if(s.climb?.id===o.id&&s.climb.hand)dismount()}
  if(i<0||!m?.titanBones||!globalThis.pieces)return
  const v=new Float32Array(m.memory.buffer,m.titanBones(i),1+9*40),cs=Math.cos(o.yaw),sn=Math.sin(o.yaw),bones=[]
  // From the chart to the way it faces: ahead, right and up.
  const turn=(x,y,z)=>[x*cs+y*sn,x*sn-y*cs,z]
  for(let n=0;n<v[0];n++)if(v[9+9*n]===part)bones.push([...turn(...v.subarray(1+9*n,4+9*n)),...turn(...v.subarray(4+9*n,7+9*n)),v[7+9*n],v[8+9*n]])
  if(!bones.length)return
  const side=part===2?-1:1,velocity=limbs.find(l=>l.titan===o.id&&l.part===part)?.velocity||[0,0,0]
  const piece=pieces.launch({id:o.id,position:[o.x,o.y,o.z],velocity:[...velocity],axes:[[cs,sn,0],[sn,-cs,0],[0,0,1]]},
   {bones,density:things.materials.stone.density,velocity:[0,side*14*o.k,0],spin:[side*.11,0,0],landed:thud})
  if(!piece)return
  piece.name=o.name+' · '+things.bodies.titan[part].name
  fallen.push(Object.assign(piece,{titan:o.kind,size:o.k,part,row:o.row.slice(),gait:Array.from(gaits.subarray(10*i,10*i+10)),feet:Array.from(feetData.subarray(4*i,4*i+4))}))
  while(fallen.length>8)fallen.shift().gone=true
 }
 // The end of the whole: what still hung on it drops as well.
 function collapse(o,age){for(const i of arms){if(o.condition[i]&&age<4)shed(o,i);o.condition[i]=0}}
 function thud(q,speed){
  const t=liveWorld.now(),[x,y]=alpine.local(s),d=Math.hypot(q.p[0]-x,q.p[1]-y),power=Math.min(1,speed/60)*Math.min(1,q.size)
  if(power<.05||t-(q.dust??-1e9)<3)return
  q.dust=t
  shake(t,d,1.2*power*smooth(5000,200,d))
  footfall({kind:q.titan,x:q.p[0],y:q.p[1]},x,y,d,1.3*power)
  // So much stone pushes the air out from under it.
  globalThis.shockwave?.add({x:q.p[0],y:q.p[1],r:46*power*q.size,burst:q.p[2]})
 }
 // The slots behind the walking ones. Where would the old body stand now?
 function lay(q,i,t){
  const [f,r,u]=q.axes,l=r.map(v=>-v),at=[0,1,2].map(n=>q.p[n]-f[n]*q.from[0]-r[n]*q.from[1]-u[n]*q.from[2])
  // Its axes as one turn: x, y, z, w.
  const w=Math.sqrt(Math.max(0,1+f[0]+l[1]+u[2]))/2,x=Math.sqrt(Math.max(0,1+f[0]-l[1]-u[2]))/2,y=Math.sqrt(Math.max(0,1-f[0]+l[1]-u[2]))/2,z=Math.sqrt(Math.max(0,1-f[0]-l[1]+u[2]))/2
  const row=q.row.slice();row[0]=at[0];row[1]=at[1];row[2]=at[2];row[4]=0;row[7]=9;row[8]=-1;row[12]=1
  bodies.set(row,16*i);gaits.set(q.gait,10*i);feetData.set(q.feet,4*i);palms[4*i+3]=0;ruins[i]=1<<q.part
  lies.set([q.part,Math.sign(l[2]-u[1])*x,Math.sign(u[0]-f[2])*y,Math.sign(f[1]-l[0])*z,w,q.dust==null?0:Math.max(0,1-(t-q.dust)/14)],6*i)
 }
 function impacts(o,t,x,y){
  const r=o.rig,continuous=t>o.tick&&t-o.tick<.36,land=continuous&&o.wasAir&&!o.air
  for(let i=0;i<2;i++){
   const leg=r.legs[i],pad=leg[0]
   if(continuous&&o.hp&&!o.air&&(land||!o.wasAir&&leg.n!==leg.prev&&o.progress<span-.01)){
    if(!small(o))m.giantStep(pad.x,pad.y,pad.b,o.k) // a small one treads softly
    leg.dust=t;leg.power=land?1:.64
    const d=Math.hypot(x-pad.x,y-pad.y)
    const strength=(small(o)?.22*smooth(90,10,d):1)*leg.power*(.3*smooth(4200,900,d)+.7*smooth(1500,85,d))
    if(!land||i===0)shake(t,d,strength)
    if(d<(small(o)?300:6000)&&(!land||i===0))footfall(o,x,y,d,(small(o)?.16:1)*(s.climb?.35:land?1:.72))
   }
   leg.prev=leg.n
   r.soles[i*4+3]=leg.dust===undefined?0:Math.max(0,1-(t-leg.dust)/(11*leg.power))
  }
  // One call as each rest begins, and one as a summons takes shape.
  const rest=Math.floor((clock(o,t)+17)/240)
  if(t>o.tick&&t-o.tick<3&&o.hp){
   if(o.rest!==undefined&&rest!==o.rest||o.born>=0&&o.tick-o.born<2.5&&t-o.born>=2.5)voice(o,x,y,o.d)
  }
  o.rest=rest
  o.tick=t;o.wasAir=!!o.air
 }
 // A name and a height, once for each guardian that comes into view.
 const plate=document.createElement('div');plate.id='titanName';plate.hidden=true;$('hud').append(plate)
 const met=new Set(),titles=['The mountain that walks','The storm that breathes','The city that wandered off','The bell that went looking for its valley']
 let named=-1e8
 function introduce(t,x,y){
  if(named>t+1)named=-1e8
  if(t-named>=6.5)plate.hidden=true
  if(panel||s.climb||scope||trail.chase||t-named<9)return
  const o=near.find(o=>o.hp&&!met.has(o.id)&&o.d<(small(o)?260:4600)&&(o.born<0||t-o.born>4.5)&&Math.abs(wrap(Math.atan2(o.x-x,o.y-y)-s.yaw))<.5)
  if(!o)return
  met.add(o.id);if(met.size>200)met.clear()
  named=t
  const title=document.createElement('strong'),line=document.createElement('span')
  title.textContent=o.name;line.textContent=titles[o.kind]+'  ·  '+(small(o)?Math.round(1180*o.k):Math.round(118*o.k)*10).toLocaleString('en-US')+' m tall'
  plate.replaceChildren?.(title,line);plate.hidden=false
 }
 let cellX,cellY
 const territories=[]
 // It slowly turns its head toward somebody close by, and then loses interest.
 function watch(o,t,x,y){
  const away=wrap(Math.atan2(y-o.y,x-o.x)-o.yaw),near=o.hp&&o.d<2600*o.k&&Math.abs(away)<1.5
  const want=near&&s.climb?.id!==o.id?Math.max(-.62,Math.min(.62,away))*smooth(-.5,.1,Math.sin(t*.13+o.seed)):0
  o.gaze=mix(o.gaze||0,want,1-Math.exp(-Math.min(.5,Math.max(0,t-(o.gazed??t)))*.45));o.gazed=t
  o.rig.gait[7]=o.gaze
 }
 function populate(x,y,t){
  const load=!room&&typeof ambientLoad!=='undefined'?ambientLoad.level:0
  const ix=Math.round(x/6500),iy=Math.round(y/6500),active=[]
  function collect(o){
   if(Math.hypot(x-o.homeX,y-o.homeY)>20500)return
   // The route is deterministic. Test the exact moving root before
   // surveying footfalls, spine contacts and the crest ahead.
   const at=point(o,distance(o,t))
   o.d=Math.hypot(x-at.x,y-at.y)
   if(o.d>=12000)return
   if(load&&!o.admitted&&o.born<0&&o.d>(load===2?6500:9000)&&
      o.id!==chosen&&o.id!==aimNext&&s.climb?.id!==o.id&&t-o.last>240)return
   o.admitted=true
   o.contact=o.d<400*o.k
   pose(o,t);if(!o.hp&&t-o.dead>=falling)return
   active.push(o)
  }
  for(const [id,o] of actors)if(o.born>=0){
   if(t-o.born>540&&s.climb?.id!==id)actors.delete(id)
   else collect(o)
  }
  if(ix!==cellX||iy!==cellY){
   cellX=ix;cellY=iy;territories.length=0
   for(let u=ix-3;u<=ix+3;u++)for(let v=iy-3;v<=iy+3;v++){
    const id=(5000+u)*10001+5000+v
    if((Math.abs(u)>1||Math.abs(v)>1)&&wildCell(id))territories.push(id)
   }
  }
  for(const [id,[u,v]] of residents)if(Math.hypot(x-u,y-v)<3200)collect(actor(id))
  for(const id of territories)collect(actor(id))
  if(actors.size>48)for(const [id,o] of actors)if(o.born<0&&t-o.last>250&&!active.includes(o))actors.delete(id)
  for(let i=fallen.length;i--;)if(fallen[i].gone||!pieces.list.includes(fallen[i]))fallen.splice(i,1)
  const away=q=>Math.hypot(q.p[0]-x,q.p[1]-y),lying=fallen.filter(q=>away(q)<12000).sort((a,b)=>away(a)-away(b)).slice(0,4)
  near=active.sort((a,b)=>a.d-b.d).slice(0,12-lying.length)
  c[252]=near.length+lying.length
  lies.fill(0);lying.forEach((q,i)=>lay(q,near.length+i,t))
  if(!felt&&t>=impactAt){felt=true;if(force>.16&&s.walk)globalThis.instruments?.buzz?.('stride')}
  introduce(t,x,y)
  near.forEach((o,i)=>{impacts(o,t,x,y);watch(o,t,x,y);gaits.set(o.rig.gait,i*10);attention[i]=o.inspect;soleData.set(o.rig.soles,i*8);feetData.set(o.rig.feet,i*4);cross.set(o.rig.cross,i*75);bodies.set(o.row,i*16);ruins[i]=o.condition.reduce((bits,v,j)=>v?bits:bits|1<<j,0);ridges.set(o.spine,i*100);if(o.reach!=null)palms.set(handPose(o,t),i*4);else palms[i*4+3]=0})
 }
 liveWorld.on(4,(a,event)=>{
  if(!a||event.age>540)return
  const [,id,x,y,k,dir,kind]=a
  const o=actor(id,[x,y,k,dir,kind,event.time])
  if(event.mine&&event.age<5){aimNext=id;notify(o.name+' summoned · '+(s.walk?'7 ride in hand · 6 climb its leg':'5 to aim · F to fire'))}
 })
 function summon(kind=turn++%2){
  if(!m||(s.body||0)!==(globalThis.groundId||0)||s.trip||s.homing||s.h>3200||s.climb)return notify('Summon on Earth below 3.2 km')
  const [x,y]=alpine.local(s)
  if([...actors.values()].filter(o=>o.born>=0&&liveWorld.now()-o.born<540&&o.hp).length>=3)return notify('Three giants already active · 5 to locate')
  const dir=(s.walk&&Math.hypot(x,y)<48?-.53:Math.PI/2-s.yaw)+(turn>1?.52*(turn%3-1):0),id=70000000+Math.floor(Math.random()*30000000)
  const dist=kind===2?1660:2150
  liveWorld.post([4,id,x+Math.cos(dir)*dist,y+Math.sin(dir)*dist,1.04,dir+Math.PI,kind])
 }
 function play(frequency,duration,volume){
  if(!audio||!ac)return
  const start=ac.currentTime,osc=ac.createOscillator(),gain=ac.createGain()
  osc.type='triangle';osc.frequency.setValueAtTime(frequency,start)
  osc.frequency.exponentialRampToValueAtTime(34,start+duration)
  soundEnvelope(gain.gain,start,duration,volume,.009)
  osc.connect(gain);gain.connect(outsideBus);osc.start();osc.stop(start+duration)
 }
 function receive(a,event){
  if(!a){if(s.climb)dismount();heelHint=null;stunned=-1e12;actors.clear();met.clear();plate.hidden=true;rocks.length=flashes.length=blasts.length=0;for(const q of fallen)q.gone=true;chosen=aimNext=undefined;fireAt=lastSlice=-Infinity;airgun=false;return}
  const [,id,quality,x,y,z,seed]=a,t=event.time
  if(id>=70000000&&!actors.has(id))return
  const o=actor(id)
  pose(o,t)
  if(!o.hp)return
  if(quality===5||quality===6){
   if(Math.hypot(x-o.x,y-o.y)>260||Math.abs(z-o.eye[2])>145)return
   if(quality===5&&o.locks>0){
    o.locks--;o.condition[1]=Math.min(o.condition[1],o.locks/3);o.last=t
    if(event.mine&&event.age<2){notify(o.locks?'Head strike · '+o.locks+(o.locks===1?' seal left':' seals left'):'Crown released · E to grab');play(542,.26,.18)}
   }else if(quality===6&&o.locks===0){
    collapse(o,event.age);o.dead=o.last=t;o.hp=0;o.condition[1]=0
    if(event.mine&&event.age<10)trail.claim(o.name,event.id)
    if(s.climb?.id===id)dismount()
   }
   return
  }
  const [tx,ty,tz]=o.eye,ship=quality>=3,gem=quality===2||quality===4
  const distance=Math.hypot(o.x-x,o.y-y)
  if(distance>reach+35)return
  if(event.age<.52)flashes.push({t,x,y,z,tx,ty,tz:gem?tz:tz-267})
  const part=gem?1:a[7]||0
  if(part>0){
   // A crown hit shakes the whole head. Ship guns count for two rifles.
   const hit=things.harm('titan',o.condition,part,gem?things.hit('rifle',7.7/hp):things.hit(ship?'shipGun':'rifle'),toughness)
   o.last=t;hobble(o,t)
   if(hit.broke&&arms.includes(part)&&event.age<4)shed(o,part)
   if(hit.broke&&event.mine&&event.age<4&&!gem)notify(o.name+' · '+hit.name+' ruined'+(part===1?' · No more lightning':part===2?' · It comes off':part>3?' · It can barely walk':''))
  }
  if(gem){
   o.hp--;o.last=t
   if(event.age<4){
    if(!o.hp)notify(o.name+' · Crown shattered! The mountain falls.')
    else if(event.mine)notify('Crown hit · '+o.hp+' / '+hp+' remaining')
    if(event.mine||!o.hp)play(o.hp?946:119,o.hp?.45:2.3,.19)
   }
   if(!o.hp){
    collapse(o,event.age);o.dead=t;if(event.age<4&&camera)voice(o,camera.x,camera.y,o.d,1.2);return}
  }
  if(tempers[o.kind].gentle)return
  const {work,sense}=things.able('titan',o.condition)
  // The left arm throws and the head strikes with lightning.
  if(!o.condition[2]&&!sense||t-o.attack<3.7+1.1*(1-work))return
  const angle=Math.atan2(y-o.y,x-o.x),error=(gem?5:10)*seed*(sense?2-sense:9)
  const ex=x+Math.cos(19*seed)*error,ey=y+Math.sin(19*seed)*error
  const floor=m.elevation(ex,ey)
  const end=[ex,ey,ship?Math.max(z,floor):floor]
  o.attack=t;o.bearing=angle
  if(event.age<2&&camera&&o.d)voice(o,camera.x,camera.y,o.d)
  const dx=Math.cos(o.yaw),dy=Math.sin(o.yaw)
  const start=[o.x+o.k*(203*dx-248*dy),o.y+o.k*(203*dy+248*dx),o.z+1017*o.k]
  const duration=3.6+distance/1180
  if(o.condition[2]&&event.age<windup+duration+2)rocks.push({t,start,end,duration,ship,done:false,impact:t+windup+duration,owner:o})
  if(sense&&event.age<4)blasts.push({t,owner:o,end:[x,y,z],done:false})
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
 const canFly=()=>!s.walk&&!s.landed&&!s.auto&&!s.launch&&!s.homing&&!s.trip&&s.body===(globalThis.groundId||0)&&s.h<3200
 function locate(id){
  const available=near.filter(o=>o.hp&&o.d<=reach)
  if(!available.length)return notify('No giant nearby · F2 to summon')
  const o=available.find(o=>o.id===id)||available[(available.findIndex(o=>o.id===chosen)+1)%available.length]
  chosen=o.id
  const a=aim(o,camera.x,camera.y,camera.z)
  if(s.walk){
   s.yaw=a.yaw;s.tilt=a.pitch+(o.kind===2?.202:.059)
   s.scoped=scope=false
  }else if(canFly()){
   airgun=true;s.duskCruise=null;s.aimed=true
   s.orbitYaw=s.orbitPitch=s.lookTilt=0
   const [x,y,z]=pilot()
   const b=aim(o,x,y,z)
   s.yaw=b.yaw;s.pitch=b.pitch-(firstPerson?0:.155)
   steerMount(s,0,0)
  }
 }
 function pilot(){
  const [x,y]=alpine.local(s)
  return [x,y,alpine.height(s)+(s.walk?1.72+(s.jump||0)-(s.crouch||0):shipHeight(s))]
 }
 function place(x,y){setGeo(s,HOME_LAT+y/R,HOME_LON+x/(R*Math.cos(HOME_LAT)),s.yaw,0)}
 // A rider and the drawn hand use one contact point, even during a leap.
 function handPose(o,t){
  const age=t-o.reach,up=smooth(2,10,age),dx=245,dy=-365
  let z=795+o.row[10]*.47
  if(up<1){
   const cs=Math.cos(o.yaw),sn=Math.sin(o.yaw)
   const x=o.x+o.k*(dx*cs-dy*sn),y=o.y+o.k*(dy*cs+dx*sn)
   const ground=(m.terrainLevel(x+sn*92*o.k,y-cs*92*o.k)-o.z)/o.k
   z=mix(ground+.27,z,up)
  }
  return [dx,dy,z,smooth(0,1.62,age)]
 }
 function approachHand(){
  const o=near.find(a=>a.id===chosen&&a.hp)||near.find(a=>a.hp)
  if(!o||!s.walk||(s.body||0)!==(globalThis.groundId||0)||s.trip||s.climb)return notify('Summon a giant on foot first · F2')
  if(!o.condition[3])return notify(o.name+' has lost that hand')
  if(liveWorld.now()-o.last<9)return notify('Let the giant settle first')
  liveWorld.post([7,o.id])
 }
 liveWorld.on(7,(a,event)=>{
  if(!a)return
  const o=actors.get(a[1])
  if(!o||!o.hp)return
  if(o.reach==null||event.time-o.reach>40){
   o.reach=event.time
   pose(o,event.time)
   if(o.brace!=null)o.delay=(o.delay||0)+2.4
   o.brace=o.air?undefined:event.time
   o.rig.rev=-1
  }
  if(!event.mine||event.age>5||!s.walk||(s.body||0)!==(globalThis.groundId||0)||s.climb||s.trip)return
  chosen=o.id
  s.climb={id:o.id,j:0,offset:0,yaw:o.yaw,hand:true,rise:0,a:0,b:-68}
  s.wings=s.gliding=s.falling=scope=s.scoped=false
  s.yaw=2.87-o.yaw;s.tilt=.05;s.jump=s.jv=s.skid=s.v=s.east=s.north=0
  ride(.001,{})
  notify(o.name+' · Walk freely · Jump up to three times · E to release')
 })
 function approachHeel(){
  const o=near.find(a=>a.id===chosen&&a.hp)||near.find(a=>a.hp)
  if(!o||!s.walk||(s.body||0)!==(globalThis.groundId||0)||s.trip||s.climb)return notify('Summon a giant on foot first · F2')
  pose(o,liveWorld.now())
  const [x,y]=tread(o,0)
  if(o.air)return notify('Giant airborne · Wait for touchdown')
  chosen=o.id;place(x,y)
  s.jump=s.east=s.north=s.jv=s.v=s.skid=0;s.falling=false;s.feet=undefined
  heelHint=o;climb()
 }
 function climb(){
  if(s.climb){
   const o=actors.get(s.climb.id)
   if(o&&!s.climb.air&&s.climb.j>=23.8&&!o.locks){
    liveWorld.post([0,o.id,6,...pilot(),0]);return
   }
   dismount();return
  }
  if(!heelHint||!s.walk||(s.body||0)!==(globalThis.groundId||0))return
  const o=heelHint
  s.wings=s.gliding=false
  s.climb={id:o.id,j:0,offset:0,yaw:o.yaw}
  // Start side-on: the leg on one hand, the country on the other.
  s.yaw=Math.PI/2-o.yaw+1.9
  s.tilt=-.08;s.jump=s.jv=s.skid=s.v=s.east=s.north=0;s.falling=false
  scope=s.scoped=false;trail.select(1);s.feet=tread(o,0)[2]+.19
  notify('Climbing '+o.name+' · W to ascend · Shift to run')
 }
 function dismount(){
  if(!s.climb)return
  const h=s.feet
  s.climb=null;s.feet=undefined;s.east=s.north=s.v=s.jv=0
  s.jump=Math.max(0,(h||0)-alpine.height(s));s.falling=s.jump>0
 }
 const pace=o=>small(o)?.12/o.k:1
 function ride(dt,input){
  const r=s.climb,o=actors.get(r.id)
  if(!o||!o.hp||(s.body||0)!==(globalThis.groundId||0)){dismount();return false}
  pose(o,liveWorld.now())
  if(r.hand||r.air){
   const t=liveWorld.now(),cs=Math.cos(o.yaw),sn=Math.sin(o.yaw)
   const palm=o.reach!=null?handPose(o,t):null
   s.yaw+=wrap(r.yaw-o.yaw)+(input.look||0)*dt*2
   s.tilt=Math.max(-1.49,Math.min(1.49,s.tilt+(input.vertical||0)*dt*1.7))
   r.yaw=o.yaw;r.rise=palm?smooth(2,10,t-o.reach):0
   const f=input.forward||0,l=input.side||0,n=Math.max(1,Math.hypot(l,f)),angle=s.yaw+o.yaw
   const v=(f*Math.sin(angle)+l*Math.cos(angle))/n,w=(f*Math.cos(angle)-l*Math.sin(angle))/n
   const put=(a,b,z)=>{place(o.x+(a*cs-b*sn)*o.k,o.y+(a*sn+b*cs)*o.k);s.feet=o.z+z*o.k+.16}
   if(r.air){
    const p=r.air,speed=(input.boost?85:52)*pace(o),g=9.81/o.k,old=p.z
    p.va=mix(p.va,v*speed,1-Math.exp(-dt*6));p.vb=mix(p.vb,w*speed,1-Math.exp(-dt*6))
    // Stay in the moving upper-body frame on a hand-to-head leap,
    // even when the guardian lowers its shoulders to investigate.
    p.a+=162*(o.inspect-p.bend);p.z-=137*(o.inspect-p.bend);p.bend=o.inspect
    p.a+=p.va*dt;p.b+=p.vb*dt;p.z+=dt*(p.vz-.5*g*dt);p.vz-=dt*g
    s.v=Math.hypot(p.va,p.vb)*o.k
    put(p.a,p.b,p.z)
    if(p.vz>0)return true
    // Sweep against the same animated spine segments used to render
    // the giant. Only catch downward crossings within the local width.
    for(let j=23;j>=0;j--){
     const k=4*j,a=o.spine[k],b=o.spine[k+1]
     const x=o.spine[k+4]-a,y=o.spine[k+5]-b
     const u=sat(((p.a-a)*x+(p.b-b)*y)/Math.max(.001,x*x+y*y))
     const side=-(p.a-a)*y/Math.hypot(x,y)+(p.b-b)*x/Math.hypot(x,y)
     const gap=Math.hypot(p.a-a-u*x,p.b-b-u*y)
     if(gap>Math.max(j>=22?31:4,o.spine[k+3]*.46))continue
     const z=mix(o.spine[k+2],o.spine[k+6],u)
     if(p.z>z+.45||old<z-1.8)continue
     r.air=null;r.hand=false;r.j=j+u;r.offset=side
     const at=tread(o,r.j,r.offset);place(at[0],at[1]);s.feet=at[2]+.19;s.v=0
     notify(r.j>23.8?'Head · Sword 2 · X to slash':'Back · W toward the head');return true
    }
    if(palm&&p.z<=palm[2]+.35&&old>=palm[2]-2&&Math.hypot(p.a-palm[0],p.b-palm[1])<92){
     r.hand=true;r.air=null;r.a=p.a-palm[0];r.b=p.b-palm[1];s.v=0
     put(p.a,p.b,palm[2]);return true
    }
    const [x,y]=alpine.local(s)
    if(s.feet<m.terrainLevel(x,y)+1||p.z< -250){dismount();s.jv=0}
    return true
   }
   const speed=(input.boost?43:9)*pace(o)
   r.a+=dt*speed*v;r.b+=dt*speed*w
   const root=Math.max(1,Math.hypot(r.a,r.b)/91)
   r.a/=root;r.b/=root;s.v=Math.hypot(v,w)*speed*o.k;s.stride+=s.v*dt*1.45
   put(palm[0]+r.a,palm[1]+r.b,palm[2])
   return true
  }
  const dir=input.forward||0,side=input.side||0
  s.v=Math.abs(dir)*(input.boost?84:17)*(small(o)?.14:1);s.stride+=s.v*dt*.36
  const i=Math.min(23,Math.floor(r.j)),u=tread(o,i),v=tread(o,i+1)
  const len=Math.max(1,Math.hypot(u[0]-v[0],u[1]-v[1],u[2]-v[2]))
  r.j=Math.max(0,Math.min(24,r.j+Math.sign(dir)*s.v*dt/len))
  const width=tread(o,r.j)[3]*.38
  r.offset=Math.max(-width,Math.min(width,r.offset-side*dt*9))
  const [x,y,z]=tread(o,r.j,r.offset)
  s.yaw+=wrap(r.yaw-o.yaw)+(input.look||0)*dt*2;r.yaw=o.yaw
  s.tilt=Math.max(-1.4,Math.min(1.38,s.tilt+(input.vertical||0)*dt*1.6))
  place(x,y);s.feet=z+.19
  return true
 }
 function slash(){
  if(!s.climb)return false
  const o=actors.get(s.climb.id),t=liveWorld.now()
  if(o&&!s.climb.air&&s.climb.j>=23.8&&t-lastSlice>.44&&o.locks){
   lastSlice=t;liveWorld.post([0,o.id,5,...pilot(),0])
  }
  return true
 }
 function interact(key){
  if(key==='Digit7'&&near.length&&s.walk&&(s.body||0)===(globalThis.groundId||0)){approachHand();return true}
  if(key==='Digit6'&&near.length&&s.walk&&(s.body||0)===(globalThis.groundId||0)){approachHeel();return true}
  if(s.climb&&key==='Space'){
   const r=s.climb,o=actors.get(r.id)
   if(!o)return true
   if(!r.air){
    const [x,y]=alpine.local(s),dx=(x-o.x)/o.k,dy=(y-o.y)/o.k
    const cs=Math.cos(o.yaw),sn=Math.sin(o.yaw)
    r.air={a:cs*dx+sn*dy,b:cs*dy-sn*dx,z:(s.feet-o.z)/o.k,vz:0,va:0,vb:0,count:0,bend:o.inspect}
   }
   const p=r.air
   if(p.count<3){
    // A powered impulse, then a gravity arc in the moving giant frame.
    p.vz=Math.min(94*pace(o),Math.max(0,p.vz)+(p.count?29:43)*pace(o));p.count++
    notify('Jump '+p.count+'/3 · Steer toward the head or back')
   }
   return true
  }
  if(key==='KeyE'&&(s.climb||heelHint&&s.walk)){climb();return true}
  if(s.climb&&['KeyG','KeyU','KeyJ'].includes(key)){notify('Press E to let go first');return true}
  if(!canFly())return false
  if(key==='Digit5'){locate();return true}
  if(key==='KeyF'){fire();return true}
  return false
 }
 route.onclick=()=>s.climb||heelHint?climb():approachHeel()
 cannon.onclick=()=>fire()
 handlers.F2=()=>summon()
 handlers.Beacon=()=>summon(2)
 handlers.Bellwether=()=>summon(3)
 handlers.Digit6=approachHeel
 handlers.Digit5=()=>{if(canFly())locate()}
 function equip(i,prior){
  if(i===4){
   if(trail.chase)notify('Pet chase · X or click to shoot · hold C to aim')
   else if(prior===4)locate()
   else notify('Longshot · 5 to locate · hold C or right click to aim · Aim at the glowing jewel')
  }else releaseAim()
 }
 function releaseAim(){aiming.clear();scope=s.scoped=false}
 function zoom(down=true,source='key'){
  if(down){
   if(!trail.rifle||paused||panel||s.climb)return
   if(!scope)aimStart=performance.now()
   aiming.add(source)
  }else if(!aiming.delete(source))return
  scope=s.scoped=aiming.size>0
 }
 function magnification(){
  return 1+((globalThis.marksman?.magnification()??6)-1)*smooth(0,145,performance.now()-aimStart)
 }
 function key(k){
  if(k==='KeyC'){zoom();return true}
  if(k==='Escape'&&scope){releaseAim();return true}
  return false
 }
 const aimButton=$('rifleScope')
 $('findGiant').onclick=locate
 aimButton.onpointerdown=e=>{e.preventDefault();aimButton.setPointerCapture(e.pointerId);zoom(true,'touch')}
 aimButton.onlostpointercapture=aimButton.onpointerup=aimButton.onpointercancel=()=>zoom(false,'touch')
 window.addEventListener?.('keyup',e=>{if(e.code==='KeyC')zoom(false,'key')},true)
 // Pointer events omit intermediate releases when both mouse buttons are down.
 window.addEventListener?.('mouseup',e=>{if(e.button===2)zoom(false,'mouse')},true)
 window.addEventListener?.('pointerup',e=>{if(e.button===2)zoom(false,'mouse')},true)
 window.addEventListener?.('pointercancel',()=>zoom(false,'mouse'),true)
 window.addEventListener?.('blur',releaseAim)
 document.addEventListener?.('pointerlockchange',()=>{if(!document.pointerLockElement)zoom(false,'mouse')})
 function fire(){
  const ship=canFly()
  if(!camera||!m||(!ship&&!trail.rifle)||paused||panel||(s.body||0)!==(globalThis.groundId||0)||s.climb)return
  const t=liveWorld.now()
  if(t-fireAt<(ship?1.2:trail.chase?.52:reload)||t<stunned)return
  fireAt=t;boltStage=0
  if(!ship){globalThis.instruments?.shot();globalThis.marksman?.recoil()}
  if(!ship&&typeof trailSound==='function')trailSound('rifle')
  else {play(ship?92:184,.48,.28);play(910,.088,.11)}
  if(ship){airgun=true;volley=t}
  // A limb on the ground is one more thing in the way of a round.
  const pick=m.scopePick(),hit=Math.abs(pick)>near.length?0:pick,o=hit?near[Math.abs(hit)-1]:target()
  const {x,y,z}=camera
  trail.reportShot?.(x,y,z,ship)
  // A guardian takes the shot when the sight rests on it and nobody
  // stands in between. Anything else is up to the round in flight.
  if(!ship&&typeof trail.shoot==='function'&&(!hit||trail.inFront?.(o.d-15))){
   const surface=!hit&&globalThis.instruments&&typeof fieldcraft!=='undefined'?fieldcraft.inspect?.(90):null
   const close=!hit&&o?.hp&&o.d<=reach&&aim(o,x,y,z).diff<=.26
   trail.shoot((round,end)=>{
    if(end&&surface&&round.gone<92)instruments.hit([surface.i,surface.j,surface.z],surface.id)
    const by=marksman.missText(round)
    if(trail.chase)notify('Miss · '+trail.chaseText())
    else if(by)notify('Miss · '+by)
    else if(close)notify('No clear hit · Aim at the jewel')
    else notify(end?'Miss · Struck '+Math.round(round.gone)+' m away':'Miss')
   })
   return
  }
  if(!o||!o.hp||(!hit&&aim(o,x,y,z).diff>.26))return notify('Miss · 5 to locate · F2 to summon')
  if(o.d>reach)return notify('Fire from within 5.9 km')
  if(!hit){notify('No clear hit · Aim at the jewel');return}
  if(hit<0){
   const part=m.scopePart(),name=things.bodies.titan[part].name
   notify(part?o.name+' · '+name+' · '+Math.round(100*o.condition[part])+'%':name+' · Try a limb or the crown jewel')
  }
  liveWorld.post([0,o.id,(ship?2:0)+(hit>0?2:1),...(ship?pilot():[x,y,z]),Math.random()*2-1,m.scopePart()])
 }
 // A drawn rifle keeps animals in view far out, and the sight farther
 // still, until the last round has landed. Weak computers look less far.
 let hunt=0,huntAt=0
 function huntView(on){
  if(!m?.huntRange)return
  const now=performance.now(),dt=Math.min(.1,Math.max(0,(now-huntAt)/1000));huntAt=now
  if(!on){if(hunt)m.huntRange(hunt=0);return}
  const state=typeof earthBoot==='undefined'?null:earthBoot.state
  const share=(state?.level===2?.6:1)*[1,.75,.55][state?.graphics?.tier||0]
  let want=(scope||globalThis.marksman?.flying()?1500:700)*share
  // Past the usual list of removals, stay inside the page that is loaded.
  if(typeof companions!=='undefined'&&companions.paged)want=Math.min(want,360)
  hunt=hunt?hunt+Math.max(-4000*dt,Math.min(4000*dt,want-hunt)):235
  m.huntRange(hunt)
 }
 function frame(p,x,y){
  const t=liveWorld.now()
  if(t<last-1&&!room)receive(null)
  last=t
  const ship=canFly(),on=trail.rifle&&!panel&&!s.climb
  if(!on||seen!==s||paused)releaseAim()
  seen=s;camera={x,y,z:c[21]+p.h,scoped:!!(on&&scope)}
  c[254]=+camera.scoped
  huntView(on)
  c[252]=c[253]=0
  heelHint=null
  layer.classList.toggle('sighting',!!(on&&scope))
  layer.hidden=true;alert.hidden=palm.hidden=route.hidden=cannon.hidden=true
  if(p.body!==(globalThis.groundId||0)||p.h>10500)return
  populate(x,y,t)
  if(aimNext&&near.some(o=>o.id===aimNext)){locate(aimNext);aimNext=undefined}
  const victim=!s.walk?pilot():[x,y,c[21]+p.h]
  if(s.walk&&!panel){
   heelHint=near.find(o=>{
    if(!o.hp)return false
    const [a,b,z]=tread(o,0)
    return Math.hypot(a-x,b-y,z-victim[2])<15
   })
   palm.hidden=!!s.climb||!near.some(o=>o.hp&&(o.d<(small(o)?70:2600)||on&&!small(o)))
   route.classList.toggle('attached',!!(s.climb||heelHint))
   if(s.climb&&!s.climb.mount){
    const o=actors.get(s.climb.id)
    if(o){
     route.hidden=false
     const j=s.climb.j
     route.textContent=s.climb.air?'Jump '+s.climb.air.count+'/3 · Steer in air':s.climb.hand?o.name+' · WASD walk · Space ×3 · E release':j>=23.8?o.locks?'Head · Sword 2 · X to slash · '+o.locks+(o.locks===1?' seal':' seals'):'Grab crown · E':
      (j<8?'Calf':j<16?'Thigh':'Back')+' · '+Math.floor(j/24*100)+'% · W climb · Shift run · E release'
    }
   }else if(heelHint||!palm.hidden){
    route.hidden=false;route.textContent=heelHint?'Climb heel · E':'Travel to heel · 6'
   }
  }
  if(!ship||!near.some(quarry))airgun=false
  if(ship&&!panel&&near.some(quarry)){
   layer.hidden=cannon.hidden=$('findGiant').hidden=false
   cannon.textContent=t-fireAt<1.2?'Charging':'Fire · F'
   $('rifleScope').hidden=true
   $('findGiant').textContent='Aim · 5'
   const o=near.find(o=>o.id===chosen&&o.hp)||near.find(quarry)
   status.textContent=o.name+'  '+(o.d/1000).toFixed(2)+' km  '+'◆'.repeat(o.hp)+'◇'.repeat(hp-o.hp)+'\nTwin cannons · Target the crown'
  }else if(on){
   const touch=typeof mobileDisplay!=='undefined'&&mobileDisplay
   const hunting=near.some(quarry)
   layer.hidden=!touch&&!hunting
   $('findGiant').hidden=!!touch&&!hunting
   $('rifleScope').hidden=false;$('findGiant').textContent='Locate'
  }
  let warning=Infinity,danger=false,kind='BOULDER'
  const damage=(d,amount,type)=>{
   if(d>0)return
   if(p.walk)trail.blast(amount)
   else if(s.body===(globalThis.groundId||0)&&!s.homing&&!s.trip)flightDeck.hit(s,amount,type)
  }
  // Swept collision prevents fast ships and low frame rates skipping a rock.
  function separation(a,b){
   const u=add(b,a,-1),v=add(victim,a,-1)
   return length3(add(v,u,-sat(dot(v,u)/Math.max(.0001,dot(u,u)))))
  }
  for(let j=rocks.length-1;j>=0;j--){
   const r=rocks[j],age=t-r.t-windup,dt=r.impact-t
   if(dt< -2||r.owner.dead>=r.t&&r.owner.dead<r.t+windup){rocks.splice(j,1);continue}
   const d=length3(add(victim,r.end,-1))
   if(dt>0&&dt<warning&&d<125){warning=dt;danger=d<21}
   if(age<0)continue
   const a=age/r.duration,b=sat(a)
   const pos=r.start.map((v,i)=>mix(v,r.end[i],b))
   pos[2]+=.5*localGravity(0,pos[2])*r.duration**2*b*(1-b)
   if(c[253]<28)stones.set([...pos,...r.end,a,age*3,19,-dt,0,+r.ship],16*c[253]++)
   const gap=separation(r.prev||pos,pos);r.prev=pos
   if(!r.done&&(dt<=0||gap<12&&!p.walk)){
    r.done=true
    if(dt> -1.1){
     if(d<92)play(113,.9,.27)
     damage(Math.min(gap-12,dt<=0?d-19:Infinity),p.walk?(d<10?76:40):86,'BOULDER')
    }
   }
  }
  for(let i=blasts.length-1;i>=0;i--){
   const b=blasts[i],age=t-b.t,o=b.owner
   if(age>4.6||!o.hp){blasts.splice(i,1);continue}
   if(age<2.2)continue
   const mouth=add(o.eye,[Math.cos(o.yaw),Math.sin(o.yaw),-1],o.k*176)
   const gap=separation(mouth,b.end),eta=3.9-age
   if(c[253]<28)stones.set([...mouth,...b.end,0,(age*23)%20,0,0,eta<=0?2:1,0],16*c[253]++)
   if(eta>0&&eta<warning&&gap<105){warning=eta;danger=gap<15;kind='LIGHTNING'}
   if(eta<=0&&!b.done){
    b.done=true;if(gap<100)play(517,.55,.2)
    damage(gap-15,p.walk?32:43,'LIGHTNING')
   }
  }
  if(Number.isFinite(warning)){
   alert.hidden=false;alert.classList.toggle('clear',!danger)
   alert.textContent=(danger?kind+'  ·  MOVE!':'OUTSIDE IMPACT')+'  '+warning.toFixed(1)+' s'
  }
  if(!on)return
  const o=target(),wait=Math.max(stunned-t,(trail.chase?.52:reload)-(t-fireAt))
  c[249]=smooth(.25,0,t-fireAt)
  c[250]=Math.min(1,Math.max(0,(t-fireAt)/(trail.chase?.52:reload)))
  const stage=c[250]>.74?2:c[250]>.23?1:0
  if(stage>boltStage&&c[250]<1&&typeof trailSound==='function')trailSound(stage===1?'bolt':'latch')
  boltStage=stage
  aimButton.textContent=scope?'Release':'Hold to aim'
  const text=trail.chase?trail.chaseText():o?o.name+'  ·  '+(o.d/1000).toFixed(2)+' km   '+('◆'.repeat(o.hp)+'◇'.repeat(hp-o.hp)):'No crown in range'
  const hint=typeof pad!=='undefined'&&pad.using?pad.legend('Hold LT to aim · RT to fire'):
   typeof mobileDisplay!=='undefined'&&mobileDisplay?'Tap Fire to shoot':'Hold C or right mouse · Click to fire'
  status.textContent=(o||trail.chase?text+'\n':'')+(wait>0?'Reloading  '+wait.toFixed(1)+' s':hint)
 }
 function draw(p){
  if(!m||s.body!==(globalThis.groundId||0)||panel)return
  if(canFly()&&(!layer.hidden||airgun)){
   const age=liveWorld.now()-volley
   ctx.save();ctx.translate(W/2,H/2)
   ctx.lineWidth=dpr*1.6;ctx.strokeStyle='#92f8ff';ctx.shadowColor='#092c46';ctx.shadowBlur=4*dpr
   for(const side of [-1,1]){
    ctx.beginPath();ctx.arc(0,0,13*dpr,side*1.57-.95,side*1.57+.95);ctx.stroke()
    if(age>=0&&age<.26){
     ctx.globalAlpha=smooth(.26,0,age);ctx.strokeStyle='#fff4ad';ctx.shadowColor='#ff6723'
     ctx.lineWidth=3*dpr;ctx.beginPath();ctx.moveTo(side*W*.18,H*.27);ctx.lineTo(0,0);ctx.stroke()
    }
   }
   ctx.fillStyle='white';ctx.fillRect(-dpr,-dpr,2*dpr,2*dpr);ctx.restore()
  }
  const t=liveWorld.now(),{x,y,z}=camera||{}
  for(let i=flashes.length-1;i>=0;i--){
   const a=flashes[i],f=(t-a.t)/.52
   if(f>1){flashes.splice(i,1);continue}
   const l=pointInView(p,mix(a.x,a.tx,.05)-x,mix(a.y,a.ty,.05)-y,mix(a.z,a.tz,.05)-z),r=pointInView(p,a.tx-x,a.ty-y,a.tz-z)
   if(l&&r){ctx.save();ctx.strokeStyle='rgba(255,227,157,'+(1-f)+')';ctx.lineWidth=2*dpr;ctx.beginPath();ctx.moveTo(l[0],l[1]);ctx.lineTo(r[0],r[1]);ctx.stroke();ctx.restore()}
  }
  if(!s.walk||!trail.rifle)return
  const age=t-fireAt,progress=age/(trail.chase?.52:reload)
  if(progress>=0&&progress<1){
   ctx.save();ctx.translate(W/2,H/2)
   ctx.strokeStyle='#091522aa';ctx.lineWidth=4*dpr
   ctx.beginPath();ctx.arc(0,0,19*dpr,0,TAU);ctx.stroke()
   ctx.strokeStyle='#97ffe3';ctx.lineWidth=2*dpr
   ctx.beginPath();ctx.arc(0,0,19*dpr,-Math.PI/2,TAU*progress-Math.PI/2);ctx.stroke();ctx.restore()
  }
  if(!scope){
   ctx.save();ctx.translate(W/2,H/2)
   const gap=(6+12*smooth(.24,0,age))*dpr
   for(let i=0;i<4;i++){
    ctx.fillStyle='#071624a0';ctx.fillRect(-1.65*dpr,gap-dpr,3.3*dpr,7*dpr)
    ctx.fillStyle='#f2ffff';ctx.fillRect(-.72*dpr,gap,1.44*dpr,5*dpr)
    ctx.rotate(Math.PI/2)
   }
   ctx.restore()
   if(!layer.hidden){
    ctx.save();ctx.beginPath();ctx.arc(W/2,H/2,2.2*dpr,0,TAU);ctx.fillStyle='#fff';ctx.strokeStyle='#09141c';ctx.lineWidth=1.1*dpr;ctx.fill();ctx.stroke();ctx.restore()
   }
   return
  }
  const R=.466*Math.min(W,H)
  ctx.save();ctx.translate(W/2,H/2)
  ctx.fillStyle='rgba(1,6,12,.93)';ctx.beginPath();ctx.rect(-W,-H,W*2,H*2);ctx.arc(0,0,R,0,TAU);ctx.fill('evenodd')
  ctx.strokeStyle='#b7d9d3';ctx.lineWidth=dpr;ctx.beginPath();ctx.arc(0,0,R,0,TAU);ctx.stroke()
  ctx.shadowColor='#ffffffb5';ctx.shadowBlur=2*dpr;ctx.strokeStyle='#0b1519'
  const sight=globalThis.marksman,posts=sight?.reticle(p,R)||[]
  for(let j=0;j<4;j++){
   ctx.beginPath();ctx.moveTo(0,R*.028);ctx.lineTo(0,R*.91)
   // The lower post shows where a round lands, not even steps.
   if(!j&&posts.length)for(const {y} of posts){ctx.moveTo(-R*.03,y);ctx.lineTo(R*.03,y)}
   else for(let i=1;i<15;i++){const v=R*i/16,w=R*(i%4?.009:.022);ctx.moveTo(-w,v);ctx.lineTo(w,v)}
   ctx.stroke();ctx.rotate(Math.PI/2)
  }
  ctx.fillStyle='#ff4e28';ctx.beginPath();ctx.arc(0,0,2*dpr,0,TAU);ctx.fill()
  ctx.shadowBlur=0
  if(sight){
   const {range:far,name}=sight.range(),mark=(text,x,y,size,color='#e4fcfa')=>{
    ctx.font=size*dpr+'px Mono';ctx.lineWidth=3*dpr;ctx.strokeStyle='#06121acc';ctx.strokeText(text,x,y);ctx.fillStyle=color;ctx.fillText(text,x,y)
   }
   // Clear of the post, below the tool badge and above the belt.
   ctx.lineJoin='round';ctx.textAlign='right'
   mark(sight.power+'×',-R*.07,-R*.56,12)
   mark(far?Math.round(far)+' m':'— m',-R*.07,-R*.45,16,name?'#9dffe6':'#e4fcfa')
   ctx.textAlign='left'
   if(name)mark(name,R*.07,-R*.45,14,'#9dffe6')
   if(sight.note)mark(sight.note,R*.07,-R*.56,12,'#ffe08a')
   for(const {r,y} of posts)mark(String(r),R*.045,y+3.5*dpr,10)
  }
  if(t-fireAt<.18){ctx.fillStyle='rgba(255,204,116,'+(.4*smooth(.18,0,t-fireAt))+')';ctx.fillRect(-W,-H,2*W,2*H)}
  ctx.restore()
 }
 // A guardian for things.js: one column to aim at and places along the same
 // ridge that a climber walks.
 const hosts=()=>s.walk?near.filter(o=>o.hp&&o.d<(small(o)?70:2600)&&(o.born<0||liveWorld.now()-o.born>settle)).map(o=>(
  {titan:o.id,name:o.name,x:o.x,y:o.y,z:o.z,h:1180*o.k,r:210*o.k,reach:small(o)?70:2600})):[]
 // Its limbs as solid shapes, straight from the joints it is drawn with, each
 // with the speed it moves at. Worked out once a frame, when somebody asks.
 let limbs=[],limbsAt=null,limbsBefore=new Map()
 function solids(x,y,r){
  if(!near.length||!m?.titanBones||(s.body||0)!==(globalThis.groundId||0)||s.trip)return []
  if(limbsAt!==last){
   const before=limbsBefore,dt=last-limbsAt;limbs=[];limbsBefore=new Map();limbsAt=last
   near.forEach((o,i)=>{
    const v=new Float32Array(m.memory.buffer,m.titanBones(i),1+9*40)
    const mass=things.mass('titan',o)
    for(let n=0;n<v[0];n++){
     const [a,b,c,d,e,f,p,q,part]=v.subarray(1+9*n,10+9*n),key=o.id+'/'+n,thick=Math.max(p,q)
     const at=[o.x+a,o.y+b,o.z+c,o.x+d,o.y+e,o.z+f],old=before.get(key)
     // Between two looks a second apart it may have gone anywhere.
     const velocity=old&&dt>0&&dt<.5?[0,1,2].map(k=>(at[k]+at[k+3]-old[k]-old[k+3])/2/dt):[0,0,0]
     limbsBefore.set(key,at)
     limbs.push({titan:o.id,part,name:o.name,bone:[...at,p,q],mass,x:(at[0]+at[3])/2,y:(at[1]+at[4])/2,z:Math.min(at[2],at[5])-thick,
      h:Math.abs(f-c)+2*thick,r:thick+Math.hypot(d-a,e-b)/2,moving:Math.hypot(...velocity)>.05,velocity})
    }
   })
  }
  return limbs.filter(o=>Math.hypot(o.x-x,o.y-y)<r+o.r)
 }
 function seats(q){
  const o=actors.get(q.titan)
  if(!o?.hp)return []
  pose(o,liveWorld.now())
  const row=near.indexOf(o),face=Math.PI/2-o.yaw,cs=Math.cos(o.yaw),sn=Math.sin(o.yaw),list=[]
  if(row>=0&&m.titanSeats){
   const d=new Float32Array(m.memory.buffer,m.titanSeats()+36*row,9)
   ;['Crown','Left shoulder','Right shoulder'].forEach((name,i)=>{
    if(!d[3*i+2])return
    const a=d[3*i]+o.row[11],b=d[3*i+1]
    list.push({name,yaw:face,at:[o.x+o.k*(cs*a-sn*b),o.y+o.k*(sn*a+cs*b),o.z+o.k*(d[3*i+2]+o.row[10])]})
   })
  }
  const [x,y,z]=tread(o,18)
  return [...list,{name:'Back',yaw:face,at:[x,y,z+.19]}]
 }
 function hide(){huntView(false);layer.hidden=alert.hidden=cannon.hidden=palm.hidden=route.hidden=plate.hidden=true;heelHint=null;camera=null;releaseAim()}
 return {frame,draw,attach,hide,equip,lodge,lodger:id=>actors.get(id),power(step){return scope&&!!globalThis.marksman?.change(step)},tremor,fire,key,zoom,magnification,releaseAim,locate,summon,approachHeel,ride,interact,slash,canFly,blast,stun(){stunned=liveWorld.now()+5;releaseAim()},hosts,seats,solids}
})()
