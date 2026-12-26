// Sparse, seeded territories plus optional summons. One timestamp drives
// movement, the hand a player rides in, weapon targeting and multiplayer replay.
const giants=(()=>{
 const actors=new Map(),slams=[],flashes=[],layer=document.createElement('div')
 // One round of the rifle is the measure of its stone.
 const toughness=68,hp=4,reach=5900,reload=1.12,falling=13,settle=9
 const sorts=titanKinds.list,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
 let shapes,gaits,acts,poseIn,soleData,feetData,palms,airgun=false,volley=0,aimNext,turn=0,clampTime=0
 let aimStart=0,boltStage=0
 const aiming=new Set(),bodiesOf=[],{track,byPace,bySpan,kinds:moveKinds,act:perform,slow}=titanMoves
 // A gentle kind never answers a shot, though it holds its own against another
 // Titan. A kind with a mover doesn't walk: its own file says how it lives.
 const planOf=o=>titanKinds.plan(o.kind)
 // Titans that live somewhere, by number: [x, y, size, heading, kind, -1,
 // loop]. A place adds its own, and a loop of [east, north] metres around
 // x, y if it should keep to a path instead of wandering. Below half size a stride is as long as the legs allow
 // and a rider's pace is a person's.
 const residents=new Map()
 // How far a Titan can be seen, like the land: farther from the air than from
 // the ground. Over the last third it sinks into the haze of the horizon.
 // titanSight in giants.h draws to the same line. Beyond that line and from
 // higher up `afar` shows them on the globe. Above the ceiling nobody meets one.
 const ceiling=16000,sightAt=h=>mix(12000,18000,smooth(100,1600,h))
 // `clear` is how clear the air is up there (clearAir in alpine.js): then they
 // stay more than a shadow in it.
 const haze=(h,d,clear=0)=>smooth(.7*sightAt(h),.985*sightAt(h),d)*(1-.8*clear)
 let sight=12000,watching=false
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
 const cannon=document.createElement('button');cannon.id='cannon';cannon.hidden=true;$('hud').append(cannon)
 const alert=document.createElement('div');alert.id='incoming';alert.hidden=true;$('hud').append(alert)
 function attach(mesh,config){
  m=mesh;c=config
  gaits=new Float32Array(m.memory.buffer,m.gaitData(),144)
  shapes=new Float32Array(m.memory.buffer,m.shapeData(),12*96)
  acts=new Float32Array(m.memory.buffer,m.actData(),192)
  for(let i=0;i<4;i++){const b=new Float32Array(m.memory.buffer,m.titanBuild(i),43);bodiesOf[i]={skull:b[34],hip:b[2],leg:b[3]+b[4],chest:[b[30],b[31],b[33]],hinge:b[40],low:2*b[39]+40,stance:b[41],hind:b[42],headX:b[35]+b[38]*Math.sin(b[37]),headZ:b[36]+b[38]*Math.cos(b[37]),shoulder:[...b.subarray(12,15)],arm:Math.hypot(b[15]-b[12],b[16]-b[13],b[17]-b[14])+Math.hypot(b[18]-b[15],b[19]-b[16],b[20]-b[17])}}
  poseIn=new Float32Array(m.memory.buffer,m.titanPose(),16)
  soleData=new Float32Array(m.memory.buffer,m.soleData(),192)
  feetData=new Float32Array(m.memory.buffer,m.footData(),144)
  palms=new Float32Array(m.memory.buffer,m.handData(),12*6)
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
  const [x,y,k,dir,kind,born,loop]=spawn||[(n+rand(521)*.48-.24)*6500,(r+rand(281)*.48-.24)*6500,.86*1.25+rand(18)*.49,TAU*rand(823),Math.max(wildKind(id),0)||id&1,-1]
  const o={id,x,y,homeX:x,homeY:y,k,dir,kind,born,loop,mover:sorts[kind].mover,name:sorts[kind].name,hp,condition:things.whole(titanKinds.plan(kind)),last:-1e12,moves:[],wrath:-1e12,met:-1e12,fought:-1e12,dead:-1e12,bearing:dir,seed:rand(328)*12}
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
 // Its own time, less what ruined legs have cost it.
 const steady=(o,t)=>t-(o.delay||0)
 // The route's clock as if it had never left its route.
 function raw(o,t){
  // A ruined leg slows every step from the moment it gives way.
  const lost=o.pace<1?Math.max(0,t-o.lameAt)*(1-o.pace):0
  return (steady(o,t)-(o.born<0?0:o.born)-lost)*rate+(o.born<0?o.seed*23:8)
 }
 function clock(o,t){
  const p=o.errand
  if(p&&t>=p.at){
   const q=steady(o,t)
   if(q<p.done)return p.clock
   p.late??=raw(o,t)-(q-p.done)*rate-p.rejoin
   o.late=p
  }
  // What an errand cost is made up for by walking a little faster, so
  // somebody who joins later finds the Titan in the same place.
  const l=o.late
  if(!l||t<l.at)return raw(o,t)
  const q=steady(o,t)-l.done
  return raw(o,t)-(q<0?0:l.late*(1-smooth(0,Math.max(540,2*l.late),q)))
 }
 // Ruined legs slow it and let it sag. The clock keeps what was lost, so
 // nothing jumps, and a guardian in the air lands first.
 function hobble(o,t){
  if(o.mover)return
  const pace=Math.max(.15,things.able(planOf(o),o.condition).move)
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
  return travel(clock(o,t))
 }
 function travel(a){
  const leg=Math.floor(a/240),cycle=a-leg*240
  const u=sat((cycle-10)/213),e=.18
  return span*leg+span*(u<e?u*u/(2*e):u>1-e?1-e-(1-u)**2/(2*e):u-e*.5)/(1-e)
 }
 // --- Errands: off the route to somebody, and back again -----------------
 // Strides are counted on from the route's own count, so no foot jumps.
 const cruise=.108,BEAT=cruise/6 // and the steps in which a rider's pace is sent
 // --- Pace ---------------------------------------------------------------
 // How many times faster than usual each kind goes, set in God mode. Alone
 // only: in a room everybody has to see the same Titan in the same place.
 const tempos={},tempo=o=>room?1:tempos[o.kind]||1
 // To go `q` times as fast as it walks, it first takes longer strides, and
 // only then many more of them. Nothing changes up to a walk.
 const longer=q=>q>1?Math.min(2.4,q**.62):1,quicker=q=>q/longer(q)
 const running=o=>titanKinds.list[o.kind]?.run||2.5
 // Sped up or slowed down, it leaves the clock and walks its route without a
 // rest: E strides of the route behind it, e strides of its own, v routes'
 // strides a second, each of its own strides s of those long.
 // Its clock again, showing this place on its route.
 function rejoin(o,t,E){
  o.late=null
  o.delay=(o.delay||0)+(raw(o,t)-hourOf(240*Math.floor(E/span)+(E%span?0:10),E))/rate
 }
 function leaveGear(o,t){
  const g=o.gear;if(!g)return
  o.gear=null;rejoin(o,t,g.E)
 }
 // One step of time, once for every pose.
 function shift(o,t,dt){
  const F=tempo(o)
  if(room&&o.astray){
   // Everybody else sees it where the clock says.
   Object.assign(o,{astray:false,gear:null,errand:null,late:null,delay:0,lap:0,count:0});for(const l of o.rig?.legs||[])l.rev=-1
  }
  if(!o.gear){
   if(F===1||!o.hp||busy(o,t)||o.air||t<o.born+settle)return
   const w=whereabouts(o,t),v=pacing(o,t,w)
   o.errand=o.late=null;o.astray=true;o.gear={t,E:w.e,e:w.e,v,s:1,lap:w.lap,home:null}
   return
  }
  const g=o.gear;g.t=t
  if(!o.hp||!dt)return
  const easy=g.v<1.1*cruise;let want=cruise*F*(o.pace??1)
  if(F!==1)g.home=null
  else if(!g.home&&easy){
   // Back to its own time, at the next rest where its feet can stand still.
   const E=span*Math.ceil((g.E+4)/span);g.home={E,e:Math.ceil(g.e+(E-g.E)/1.05)}
  }
  const h=g.home
  if(h){
   const left=h.E-g.E
   if(left<.0003){
    o.count=g.lap+Math.round(h.e-h.E);o.gear=null;rejoin(o,t,h.E);return
   }
   want=Math.min(want,Math.max(.0025,cruise*Math.sqrt(left/.7)))
  }
  g.v+=(want-g.v)*(1-Math.exp(-dt/(h?.5:1.6)))
  const step=Math.min(g.v*dt,h?h.E-g.E:Infinity)
  // On the last part of the way every stride is as long as it takes to come out even.
  g.s=h?(h.E-g.E)/(h.e-g.e):longer(g.v/cruise)
  g.E+=step;g.e+=step/g.s
 }
 function geared(o,t){
  const {E,e,v,s,lap,t:at}=o.gear,now=E+v*Math.max(-1,Math.min(1,t-at)),q=e+(now-E)/s
  return {...point(o,now),e:q,rate:v/s,place:n=>point(o,E+(n-e)*s),lap,gear:true}
 }
 // Where it is at a time: place, heading, stride count, strides a second,
 // and how to find any other place along the same way.
 function whereabouts(o,t){
  if(o.aloft&&!o.mover)return {...o.aloft.stand,rate:0,lap:o.lap||0,standing:true,loose:true}
  if(o.mover)return o.mover.whereabouts(o,t,G)
  const p=o.errand
  if(p&&t>=p.at){
   const q=steady(o,t)
   if(p.helm&&q<p.end)return {...p.helm.at(t-p.at),place:p.place,lap:0,errand:p}
   if(q<p.end){
    if(p.steps&&q>=p.arrive)return {...p.steps.at(t),place:p.place,lap:0,errand:p,standing:true}
    const [e,rate]=q<p.arrive?p.go.at(q-p.start):[p.to-p.from,0],at=p.from+e
    // Until the first step it stands where it stood, between its soles.
    return {...(at>p.from?p.place(at):p.base),e:at,rate,place:p.place,lap:0,errand:p,standing:q>=p.arrive}
   }
   p.back??=homeward(o,p)
   if(q<p.done){
    const [e,rate]=p.back.law.at(q-p.end),at=p.to+e-p.back.lap
    return {...p.back.place(at),e:at,rate,place:p.back.place,lap:p.back.lap,errand:p,leaving:true}
   }
  }
  if(o.gear)return geared(o,t)
  const e=distance(o,t)
  return {...point(o,e),e,place:n=>point(o,n),lap:p?.back?.lap||o.count||0,route:true}
 }
 // Walk along a line in whole strides, no longer than its legs allow. Ends on
 // both feet when `flat`.
 function strides(line,from,lead,v0,v1,flat,longest,brake=1){
  for(let n=flat?Math.ceil(2*(from+lead+.6*brake))/2:from+lead+.75,i=0;i<240;i++,n+=flat?.5:.25){
   const l=bySpan(line.length,v0,v1,n-from-lead)
   if(l.cruise<=longest)return {to:n,law:l}
  }
 }
 const tight=o=>300*o.k,stretch=o=>strideOf*(small(o)?o.k:1)
 // After somebody far away it runs. For the last steps it walks quickly.
 const hastily=(o,far)=>small(o)?1.18:mix(1.18,running(o),smooth(900,2200,far/o.k))
 // Where the clock first shows this distance along the route.
 function hourOf(from,d){
  let a=from,b=from
  while(travel(b)<d&&b<from+2400){a=b;b+=6}
  for(let i=0;i<30;i++){const c=(a+b)/2;if(travel(c)<d)a=c;else b=c}
  return b
 }
 // Back to the route a little further on, wherever the way is shortest and
 // it doesn't have to leap over a crest.
 function homeward(o,p){
  const from=p.steps?.end||p.place(p.to),L=stretch(o),route=travel(p.clock);let best
  for(let j=2;j<=16;j++){
   const d=route+j*.5,leg=Math.floor(d/span),at=point(o,d)
   if(!small(o)&&((leg%legs)+legs)%legs===3&&d-leg*span>.6&&j<16)continue
   const line=p.along&&!p.steps?{length:L*(d-p.halt),at:s=>point(o,p.halt+s/L)}:track([from.x,from.y,from.b],[at.x,at.y,at.b],tight(o))
   if(p.along&&!p.steps&&d-p.halt<1.2)continue
   if(!best||line.length<best.line.length)best={d,line}
   if(p.along&&!p.steps)break
  }
  const {d,line}=best,a=hourOf(p.clock,d),v1=(travel(a+.02)-travel(a))/.02*rate,frac=d-Math.floor(d)
  // The count at the end has to match the route's, whole strides apart.
  let n=Math.floor(p.to)+frac;while(n<p.to+1.4)n++
  let l;for(let i=0;i<240;i++,n++){l=bySpan(line.length,0,L,n-p.to);if(l.cruise<=1.04*L)break}
  const lap=Math.round(n-d),law=byPace(n-p.to,0,cruise*p.pace,v1,4)
  p.rejoin=a;p.done=p.end+law.span
  return {lap,law,place(e){
   e+=lap
   return e>=n?point(o,e-lap):e<=p.to?p.place(e):line.at(l.at(e-p.to)[0])
  }}
 }
 const pacing=(o,t,w)=>w.rate??(travel(clock(o,t)+.02)-travel(clock(o,t)))/.02*rate
 // Where it stands if it stops now.
 function halting(o,t){const w=whereabouts(o,t);return w.place(w.e+(pacing(o,t,w)>.01?.97:0))}
 // Set off at a time. `goal` is where to stand and which way to look, one of
 // several to choose from, or null to stop where the next steps end.
 function setOff(o,t,goals,{hold,hurry=1,brake=1,...more}){
  const w=whereabouts(o,t),e0=w.e,q=hurry*tempo(o),pace=(o.pace??1)*quicker(q),L=stretch(o)*longer(q)
  const moving=pacing(o,t,w),lead=moving>.01?.35*brake:0
  const base={x:w.x,y:w.y,b:w.b},a=lead?w.place(e0+lead):base,b=w.place(e0+lead+.02),v0=lead?Math.hypot(b.x-a.x,b.y-a.y)/.02:0
  let line=null
  if(goals)for(const g of goals){
   const way=track([a.x,a.y,a.b],g,tight(o))
   if(way.length>=v0*.75&&(!line||way.length<line.length))line=way
  }
  const along=!line
  if(along)line=moving>.01?{length:.62*brake*Math.max(v0,1),at:s=>w.place(e0+lead+s/Math.max(v0,1))}:{length:0,at:()=>a}
  let to=e0,walk=null
  if(line.length>1){const s=strides(line,e0,lead,v0,0,true,1.04*L,brake);to=s.to;walk=s.law}
  else if(!lead)to=e0
  if(o.stance)o.was={t,posture:o.stance}
  leaveGear(o,t)
  const start=steady(o,t),go=byPace(Math.max(1e-4,to-e0),moving,cruise*pace,0,3.4)
  const old=o.errand&&t>=o.errand.at&&steady(o,t)<(o.errand.done??Infinity)?o.errand:null
  const arrive=to===e0?start:start+go.span
  o.errand={...more,at:t,start,base,from:e0,to,go,arrive,end:arrive+hold,done:Infinity,pace,along:along&&!old&&!w.gear&&!w.loose,
   clock:old?old.clock:clock(o,t),halt:e0+lead+(walk?.62*brake:0),place:e=>e<=e0+lead||!walk?w.place(Math.min(e,walk?e:e0)):line.at(walk.at(e-e0-lead)[0])}
  // Strides counted by the errand before stay counted.
  o.lap=o.count=0
  return o.errand
 }
 // How long its strides are around here, along the way it takes.
 const strideNow=(o,w)=>{const a=w.place(w.e-.02),b=w.place(w.e+.02),d=Math.hypot(b.x-a.x,b.y-a.y)/.04;return d>.4*stretch(o)?d:stretch(o)}
 // Somebody at the reins: [way it should go, strides a second]. Every order is
 // a whole new walk from where it is, so nobody has to add up older ones.
 const REINS=11,SPUR=11 // the notch of a rider's order that means: run
 function steer(o,t,who,way,go,done){
  const w=whereabouts(o,t),old=o.errand&&t>=o.errand.at&&steady(o,t)<(o.errand.done??Infinity)?o.errand:null,pace=o.pace??1
  const span=done?12:REINS+40,F=tempo(o),q=go/cruise*F
  const helm=titanMoves.helm({x:w.x,y:w.y,b:w.b,e:w.e,v:pacing(o,t,w),w:w.w||0,r:w.r??strideNow(o,w)},{way,go:done?0:cruise*quicker(q)*pace,reach:stretch(o)*(done||!go?1:longer(q)),turn:.24*(.5+.5*pace)*Math.sqrt(Math.max(1,F)),hold:REINS,span})
  leaveGear(o,t)
  if(old?.kind!=='ride'&&o.stance)o.was={t,posture:o.stance}
  const start=steady(o,t)
  o.errand={kind:'ride',who,at:t,start,from:w.e,to:helm.end.e,arrive:start,end:start+span,done:Infinity,pace,along:false,free:!!done,way,
   clock:old?old.clock:clock(o,t),halt:w.e,helm,place:helm.place}
  o.lap=o.count=0
 }
 const ridden=(o,t)=>busy(o,t)&&o.errand.kind==='ride'&&!o.errand.free&&steady(o,t)<o.errand.end-40?o.errand.who:null
 const busy=(o,t)=>{const p=o.errand;return !!p&&t>=p.at&&steady(o,t)<p.done}
 const present=(o,t)=>busy(o,t)&&steady(o,t)>=o.errand.arrive&&steady(o,t)<o.errand.end
 // The ground under the hips and its slope ahead.
 function sampleGround(o,t,out){
  const {x,y,b}=whereabouts(o,t),cs=Math.cos(b),sn=Math.sin(b)
  out[0]=m.terrainLevel(x,y)
  out[1]=m.terrainLevel(x+cs*210,y+sn*210)-out[0]
 }
 function rig(o,t){
  const rev=m.worldRevision(),near=!!o.palm
  const interval=near?.082:o.d<1800?.08:o.d<3500?.12:.18
  const r=o.rig??={a:new Float32Array(2),b:new Float32Array(2),legs:bodiesOf[o.kind].hind?[{},{},{},{}]:[{},{}],soles:new Float32Array(16),rev:-1,
    floor:new Float32Array(2),gait:Object.assign(new Float32Array(12),{hinge:bodiesOf[o.kind].hinge}),feet:new Float32Array(12)}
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
 // The hind legs of a four-legged one go as the front ones do, each a moment
 // after the front leg across from it, so all four rest when it stands.
 const after=.055
 // In a walk one foot is always down. In a run each is down for a shorter part
 // of the stride, more nearly under the body, and in between none is.
 const DOWN=.58,SHORT=.32,HIGH=(SHORT+.5)/2,downs=o=>mix(DOWN,SHORT,o.run||0)
 function support(o,i,n){
  const body=bodiesOf[o.kind],hind=i>1,far=i%2!==+hind
  const center=o.way(n-(far?.5:0)-(hind?after:0)-(.5-.55*SHORT)*(o.run||0)),b=center.b,c=Math.cos(b),s=Math.sin(b),back=hind?body.hind*o.k:0
  const side=(i%2?1:-1)*body.stance*o.k,x=center.x-s*side-c*back,y=center.y+c*side-s*back
  const u=o.k*113,v=o.k*73,h=m.terrainLevel(x,y)
  const limit=a=>Math.max(-.82,Math.min(.82,a))
  const pitch=limit((m.terrainLevel(x+c*u,y+s*u)-m.terrainLevel(x-c*u,y-s*u))/(2*u))
  const roll=limit((m.terrainLevel(x-s*v,y+c*v)-m.terrainLevel(x+s*v,y-c*v))/(2*v))
  return {x,y,h,b,pitch,roll}
 }
 // How high the foot has to swing to clear whatever stands between two prints.
 function ridge(o,l,h){
  let need=0;for(let u=.2;u<.9;u+=.15)need=Math.max(need,(m.terrainLevel(mix(l.x,h.x,u),mix(l.y,h.y,u))-mix(l.h,h.h,u)+14*o.k)/(4*u*(1-u)*o.k))
  return Math.min(230,need)
 }
 function plant(o,r,i,d,cs,sn,tuck){
  const leg=r.legs[i],hind=i>1,far=i%2!==+hind,odd=i%2,body=bodiesOf[o.kind],f=d+(far?1:.5)+(hind?after:0),n=Math.floor(f+1e-6),p=Math.max(0,f-n)
  if(leg.n!==n||leg.rev!==r.rev){
   leg[0]=leg.n+1===n&&leg.rev===r.rev?leg[1]:support(o,i,n)
   leg[1]=support(o,i,n+1);leg.n=n;leg.rev=r.rev;leg.over=ridge(o,leg[0],leg[1])
  }
  // A foot still on the ground goes where the reins say by now.
  const down=downs(o)
  if(leg.at!==o.errand?.helm||Math.abs((leg.run||0)-(o.run||0))>.06){leg.run=o.run||0;if(p<down){leg[1]=support(o,i,n+1);leg.over=ridge(o,leg[0],leg[1])}leg.at=o.errand?.helm}
  const u=smooth(down,1,p),l=leg[0],h=leg[1]
  // The heel peels off first and the toes come up again before it lands.
  const roll=.5*smooth(0,.22,u)*smooth(.62,.25,u)-.24*smooth(.6,.85,u)*smooth(1,.92,u)
  const x=mix(l.x,h.x,u)-o.x,y=mix(l.y,h.y,u)-o.y
  r.feet[i*2]=mix((x*cs+y*sn)/o.k,(far?-84:92)-(hind?body.hind:0),tuck)
  r.feet[i*2+1]=mix((y*cs-x*sn)/o.k,(odd?.94:-.94)*body.stance,tuck)
  r.soles[i*4]=wrap(l.b+wrap(h.b-l.b)*u-o.yaw)*(1-tuck)
  r.soles[i*4+1]=mix(mix(l.pitch,h.pitch,u)-roll,far?-.41:.23,tuck)
  r.soles[i*4+2]=mix(l.roll,h.roll,u)*(1-tuck)
  // A short step stays low.
  leg.lift=4*u*(1-u)*Math.max((82+66*(o.run||0))*Math.min(1,.3+Math.hypot(h.x-l.x,h.y-l.y)/(400*o.k))+Math.abs(l.h-h.h)*.4/o.k,leg.over)*(1-tuck)+(far?73:109)*tuck
  return mix(l.h,h.h,u)
 }
 // One that doesn't walk: its own file sets where it is and how it holds itself.
 function posed(o,t){
  if(t-o.last>240&&o.last!==-1e12){o.condition.fill(1);o.last=-1e12;o.hp=hp;o.dead=-1e12}
  o.shape??=new Float32Array(96);o.hidden=false;o.mover.pose(o,t,G)
 }
 // How fast it really goes, in metres a second.
 function clocked(o,dt,move){
  const {x,y}=o;move()
  if(dt>.001&&dt<3)o.going=mix(o.going??0,Math.hypot(o.x-x,o.y-y)/dt,1-Math.exp(-dt/.5))
 }
 // --- Off its feet --------------------------------------------------------
 // Somebody strong enough can lift one (things.loose) and let it fall. It is
 // one rigid body about its middle while it is up. What walks goes back to its
 // way from wherever it comes down, like after any other errand. What flies or
 // swims in the ground is carried off beside its own path and finds back to it.
 // In a shared world its place belongs to everybody, so nobody lifts it there.
 const middleOf=o=>o.mover?0:600*o.k
 function lift(o){
  const t=liveWorld.now()
  if(!o.hp||room||driven===o||held()?.id===o.id||o.palm)return null
  pose(o,t)
  if(!o.aloft){
   const {x,y,b,e}=whereabouts(o,t),stand={x,y,b,e,place:()=>stand}
   o.aloft={at:[o.x,o.y,o.z],vel:[0,0,0],stand,held:-9}
   o.moves.length=0
  }
  const a=o.aloft,up=middleOf(o)
  return {kind:'titan',blows:true,alive:()=>o.aloft===a&&o.hp>0,at:()=>[a.at[0],a.at[1],a.at[2]+up],velocity:()=>[...a.vel],pull:()=>gravityHere(),push(d){a.vel=a.vel.map((v,i)=>v+d[i]);a.held=s.time}}
 }
 function drift(o,t,dt){
  const a=o.aloft,h=Math.min(dt,.1),holding=s.time-a.held<.3,own=[o.x,o.y,o.z]
  if(holding)a.back=null
  else if(o.mover)a.back??={falls:own[2]<m.terrainLevel(own[0],own[1])+60*o.k}
  if(a.back&&!a.back.falls){
   // Its own wings, or the ground it swims in, take it back beside its path.
   // What is left between the two shrinks, however fast it goes itself.
   const off=a.back.off??=a.at.map((v,i)=>v-own[i]),slow=Math.exp(-.8*h)
   a.vel=a.vel.map(v=>v*slow)
   const far=Math.hypot(...off),left=1-Math.min(1,Math.min(90,.25*far+4)*h/(far||1))
   for(const i of [0,1,2])off[i]=(off[i]+a.vel[i]*h)*left
   a.at=own.map((v,i)=>v+off[i])
   if(a.back.dug)a.at[2]=own[2]+m.terrainLevel(a.at[0],a.at[1])-m.terrainLevel(own[0],own[1])
   else a.at[2]=Math.max(a.at[2],Math.min(own[2],m.terrainLevel(a.at[0],a.at[1])+90*o.k))
   if(Math.hypot(...off.slice(0,a.back.dug?2:3))<1&&Math.hypot(...a.vel)<4||!o.hp){o.aloft=null;return}
  }else{
   a.vel[2]-=gravityHere()*h;a.at=a.at.map((v,i)=>v+a.vel[i]*h)
   const floor=m.terrainLevel(a.at[0],a.at[1])-(o.mover?0:(small(o)?22*o.k:22))
   if(a.at[2]<=floor){
    const fall=-a.vel[2];a.at[2]=floor;a.vel[2]=Math.max(0,a.vel[2])
    if(a.back){a.back={falls:false,dug:true};a.vel=[0,0,0];comeDown(o,t,fall,a.at)}
    if(!holding&&!o.mover){
     a.stand.x=a.at[0];a.stand.y=a.at[1]
     const here={x:a.at[0],y:a.at[1],b:a.stand.b};a.stand.place=()=>here
     setOff(o,t,null,{kind:'landed',hold:3+Math.min(5,fall/12)})
     o.aloft=null;for(const l of o.rig?.legs||[])l.rev=-1
     comeDown(o,t,fall);return
    }
   }
  }
  a.stand.x=a.at[0];a.stand.y=a.at[1]
  if(!o.mover)return
  const by=a.at.map((v,i)=>v-own[i]),moved=p=>p.map((v,i)=>i<3?v+by[i]:v)
  ;[o.x,o.y,o.z]=a.at;o.row[0]+=by[0];o.row[1]+=by[1];o.row[2]+=by[2];o.hidden=false
  for(const n of ['face','eye','saddle'])if(o[n])o[n]=moved(o[n])
  for(const n of ['tips','feet','points'])if(o[n]&&Array.isArray(o[n][0]))o[n]=o[n].map(moved)
 }
 function comeDown(o,t,speed,at=[o.x,o.y]){
  const [x,y]=camera?[camera.x,camera.y]:[o.x,o.y],power=sat(speed/70)
  if(speed>3)burst(o,t,[at[0],at[1]],(150+230*power)*o.k,false,x,y,.5+1.6*power)
 }
 // Whoever is on a line of sight, limb by limb, for things.loose. One of that
 // size can be meant from as far away as it is tall.
 function loose(line,far){
  if(room||!near.length||watching)return []
  const list=[]
  for(const o of near){
   const t=liveWorld.now()
   if(!o.hp||o.hidden||o.palm||driven===o||held()?.id===o.id||s.climb?.id===o.id||o.born>=0&&t-o.born<settle)continue
   const limit=Math.max(far,1300*o.k),mid=[o.x,o.y,o.z+middleOf(o)]
   if(!things.beside(line,limit,...mid,1000*o.k))continue
   let parts=0
   for(const l of solids(o.x,o.y,1)){
    if(l.titan!==o.id||!things.beside(line,limit,l.x,l.y,l.z+l.h/2,l.r+l.h/2))continue
    const b=l.bone,at=[0,1,2].map(i=>(b[i]+b[i+3])/2),d=Math.hypot(at[0]-line.x,at[1]-line.y,at[2]-line.z)
    // Not through a hill.
    if(!parts++&&d>60&&[.2,.4,.6,.8].some(f=>m.terrainLevel(mix(line.x,at[0],f),mix(line.y,at[1],f))>mix(line.z,at[2],f)+20))break
    list.push({key:'titan/'+o.id,name:o.name,kg:l.mass,bone:b,foot:null,limit,open:true,mid:[...mid,(o.mover?300:640)*o.k],low:middleOf(o),hold:()=>lift(o)})
   }
  }
  return list
 }
 function pose(o,t){
  if(o.poseTime===t)return
  const dt=Math.max(0,Math.min(3,t-(o.poseTime??t)))
  o.poseTime=t
  if(o.mover){
   if(tempo(o)!==1&&o.mover.hurry){o.mover.hurry(o,(tempo(o)-1)*dt);o.astray=true}
   else if(room&&o.astray&&o.born<0){o.astray=false;o.mover.settle?.(o)}
   clocked(o,dt,()=>posed(o,t))
   if(o.aloft)drift(o,t,dt)
   return
  }
  if(t-o.last>240&&o.last!==-1e12){
   // Legs mend. An arm that came off lies somewhere, so it stays off.
   o.condition=o.condition.map((v,i)=>o.hp&&arms.includes(i)&&!v?0:1);hobble(o,o.last+240)
   o.last=-1e12;o.hp=hp;o.dead=-1e12
  }
  shift(o,t,dt)
  if(o.aloft)drift(o,t,dt)
  const at=whereabouts(o,t),total=at.e,leg=Math.floor(total/span),d=total-leg*span
  o.way=at.place
  const yaw=o.yaw=at.b,cs=Math.cos(yaw),sn=Math.sin(yaw)
  clocked(o,dt,()=>{o.x=at.x;o.y=at.y})
  const r=rig(o,t),base=r.floor[0],grade=r.floor[1]
  if(at.lap!==o.lap){for(const l of r.legs){l.n-=at.lap-(o.lap||0);l.prev-=at.lap-(o.lap||0)}o.lap=at.lap}
  // How much of a run it is, from the length of the stride it is in.
  const long=at.rate>.02&&!at.route&&!at.standing?strideNow(o,{e:total,place:at.place})/stretch(o):1
  const run=o.run=mix(o.run||0,sat((long-1.12)/1),1-Math.exp(-dt/.45))
  const step=TAU*d,pace=at.route?smooth(0,1,d)*smooth(span,span-1,d):Math.min(1.1,at.rate/cruise)
  // Crest scout is independent of the per-frame rig. Both ends of the
  // ballistic span are double-support phases, in the constant-speed band.
  if(at.route&&o.crestLeg!==leg){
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
  if(o.palm)o.calm=leg // nobody leaps with somebody in their hand
  const leaps=at.route&&!small(o)&&o.calm!==leg&&((leg%legs)+legs)%legs===3&&!(t>=o.lameAt&&(o.pace<1||leg===o.grounded))
  const flight=leaps?(d-o.crest+hop/2)/hop:0,u=sat(flight),air=4*u*(1-u)
  const up=o.aloft,tuck=up?1:smooth(0,.79,air),compress=leaps?88*smooth(.42,0,Math.abs(flight+.09))+104*smooth(.38,0,Math.abs(flight-1.07)):0
  const left=plant(o,r,0,total,cs,sn,tuck),right=plant(o,r,1,total,cs,sn,tuck)
  // It stands on its feet. The land between them counts as well, but where
  // that is a cliff the body doesn't fall over it all at once.
  const mid=(left+right)/2,give=34*o.k,floor=mid+.6*give*Math.tanh((base-mid)/give)-compress*o.k
  const leap=air*o.apex+tuck*(mix(o.take,o.land,u)-floor)
  o.air=up?1:air;o.progress=at.route?d:1
  const sunk=small(o)?22*o.k:22 // how deep the soles press in
  o.z=up?up.at[2]:floor-sunk+leap
  const age=t-o.last,death=t-o.dead
  const phase=t*.51+o.seed,hit=smooth(.78,0,age)
  // Examine the verge during alternate rest stops. Ease into the crouch
  // before pitching the head. Both feet are held throughout the pause.
  const cycle=clock(o,t)+17,stop=Math.floor(cycle/240),f=cycle-stop*240
  const calm=o.gear?0:o.errand&&t>=o.errand.at?busy(o,t)?smooth(2.5,0,t-o.errand.at):smooth(0,3,steady(o,t)-o.errand.done):1
  const inspect=o.inspect=stop%2===1?calm*smooth(0,14,f)*smooth(34,23,f)*smooth(.2,2,age)*+!o.palm:0
  const lean=inspect*162+11*Math.sin(phase*.7)-hit*28+Math.max(-38,Math.min(67,grade*.42))+pace*25+run*30
  const bob=-Math.max(inspect*137,sag(o,t))+10*Math.sin(phase)+hit*14-22*air
  const g=gaitOf(o,d,step,pace*(1-tuck),run),P=act(o,t,g)
  // Its head, and the ruby above it, at the end of the neck.
  g[7]=o.gaze||0;o.pitch=inspect*(.87+.052*Math.sin(phase*3))+(o.bow||0)+P.nod
  poseIn.set([o.kind,bob,lean,o.pitch,...g])
  const h=m.titanHead(),v=new Float32Array(m.memory.buffer,h,6),out=i=>[o.x+o.k*(v[i]*cs-v[i+1]*sn),o.y+o.k*(v[i]*sn+v[i+1]*cs),o.z+v[i+2]*o.k]
  o.face=out(0);o.eye=out(3)
  o.row=[o.x,o.y,o.z,o.k,yaw,o.kind,phase%TAU,age,o.hp?-1:death*6.7/falling,99,bob,lean,o.born<0?1:sat((t-o.born)/settle),pace*(1-tuck),mix((left-floor+sunk)/o.k,22,tuck)+r.legs[0].lift,mix((right-floor+sunk)/o.k,22,tuck)+r.legs[1].lift]
  hold(o,t,o.z/o.k+.47*bob)
  if(r.legs.length>2){
   // The ground under the second pair of hips, and both soles over it.
   const up=[2,3].map(i=>plant(o,r,i,total,cs,sn,tuck)),low=(up[0]+up[1])/2
   r.feet[10]=mix((low-floor)/o.k,0,tuck)
   for(const i of [0,1])r.feet[8+i]=mix((up[i]-floor+sunk)/o.k,22,tuck)+r.legs[2+i].lift
  }
  if(P.foot){
   // The foot it stamps with leaves its place in the stride and comes back.
   const f=P.foot,i=f.side>0?1:0
   r.feet[2*i]=mix(r.feet[2*i],f.x,f.w);r.feet[2*i+1]=mix(r.feet[2*i+1],f.y,f.w);o.row[14+i]=mix(o.row[14+i],f.z,f.w)
   for(const j of [0,1,2])r.soles[4*i+j]*=1-f.w
  }
 }
 // Weight goes over one foot before the other leaves the ground. The hips
 // drop on the free side, the chest leans and turns the other way a little
 // later, and the arms come last. A landing gives, then recovers.
 // Running, the hips sink a little and bounce, highest when both feet are off
 // the ground, the arms swing wide and the whole of it leans into its way.
 function gaitOf(o,d,step,pace,run=0){
  const g=o.rig.gait,give=2*d-Math.floor(2*d)
  g[0]=30*pace*Math.cos(step-1.38)
  g[1]=.036*pace*Math.cos(step-1.95);g[2]=.075*pace*Math.cos(step-.55)
  g[3]=-.05*pace*Math.cos(step-1.7);g[4]=-.09*pace*Math.cos(step)
  g[5]=step%TAU;g[6]=pace
  g[8]=pace*(12*Math.cos(2*step-3.4)-9*Math.sin(Math.PI*smooth(0,.4,give)))+run*(-40+34*Math.cos(2*(step+TAU*(.5-HIGH))))
  g[6]=pace*(1+.8*run);g[9]=.20*run
  return g
 }
 // From a place in the world to one around the actor, at size one.
 function around(o,x,y,z){
  const cs=Math.cos(o.yaw),sn=Math.sin(o.yaw),dx=x-o.x,dy=y-o.y
  return [(dx*cs+dy*sn)/o.k,(dy*cs-dx*sn)/o.k,(z-o.z)/o.k]
 }
 // What the body does on purpose at this moment, on top of its stride.
 function act(o,t,g){
  let P=titanMoves.still();const p=o.errand&&t>=o.errand.at?o.errand:null,q=p?steady(o,t):0,body=bodiesOf[o.kind]
  const floor=(x,y)=>{const cs=Math.cos(o.yaw),sn=Math.sin(o.yaw);return (m.terrainLevel(o.x+o.k*(x*cs-y*sn),o.y+o.k*(y*cs+x*sn))-o.z)/o.k}
  if(p){
   const down=smooth(p.arrive-.8,p.arrive+5,q)*smooth(p.end,p.end-5.2,q)
   if(down>0&&p.kind==='look')perform.look(P,q-p.arrive,{q:down*p.deep,floor,body})
   if(p.kind==='duel'&&!p.pals){const w=smooth(p.arrive-3,p.arrive+1,q)*smooth(p.end,p.end-3,q);if(w>0)perform.guard(P,t,{q:w,body})}
   if(p.kind==='hunt'){const w=smooth(p.start,p.start+3,q)*smooth(p.end,p.end-3,q);if(w>0)perform.guard(P,t,{q:.55*w,body})}
  }
  // A new errand takes the body over gently from whatever the last one asked.
  if(o.was&&t>=o.was.t){const u=smooth(0,4.2,t-o.was.t);if(u<1)P=titanMoves.between(o.was.posture,P,u)}
  o.stance=P;if(o.moves.length){const c={...P,hands:P.hands.map(h=>({...h}))};P=c}
  for(const a of o.moves){
   const u=t-a.t
   if(u<=0||u>=moveKinds[a.kind].end)continue
   // The next blow takes the shoulders over from the one before.
   if(a.foe){const w=smooth(.24,0,u);P.twist*=w;P.sway*=w}
   perform[a.kind](P,u/moveKinds[a.kind].pace,{...a,at:a.to&&around(o,...a.to),body,floor,arms:armsOf(o)})
  }
  if(!small(o))solid(o,P,t)
  // With somebody in its hand it keeps its back straight and that arm still.
  // To lay the hand down it kneels.
  const hand=handPose(o,t)
  if(hand){
   const w=1-hand.w;for(const n of ['bend','drop'])P[n]*=.12+.88*w;P.back*=w;P.twist*=.2+.8*w;P.hands[1].w*=w
   if(hand.rest>0)perform.lay(P,t,{q:hand.rest,floor,body})
  }
  hung(P,g,body)
  return o.posture=P
 }
 const hung=(P,g,body)=>{g[0]+=P.sway;g[8]-=P.drop*titanMoves.squat(body);g[9]+=P.bend;g[10]=P.back;g[11]=P.twist;return g}
 // --- Two bodies in the same place ---------------------------------------
 // Titans are solid to each other. A fist, a palm or a guard stops at the
 // skin it meets, chests and heads that come too close lean away, and no arm
 // is longer than it is. Reads the other one's joints from the frame before.
 const KNUCKLE=64
 function solid(o,P,t){
  const g=hung(P,Object.assign([...o.rig.gait],{hinge:o.rig.gait.hinge}),bodiesOf[o.kind]),body=bodiesOf[o.kind],by=near.filter(q=>q!==o&&q.bones&&Math.hypot(q.x-o.x,q.y-o.y)<1350*(o.k+q.k)/2+200)
  const dt=Math.min(.2,Math.max(0,t-(o.pressed??t)));o.pressed=t;let deep=-200*o.k
  const cs=Math.cos(o.yaw),sn=Math.sin(o.yaw)
  if(o.bones)for(const q of by)for(const a of o.bones)if(a[8]<2)for(const b of q.bones)if(b[8]<2)deep=Math.max(deep,a[6]+b[6]+(a[8]&&b[8]?face(o)+face(q):0)-between(o,a,q,b))
  // Each of the two gives way by half, softly, and comes back as softly.
  o.press=Math.min(190,Math.max(0,(o.press||0)+deep/o.k*.5*(1-Math.exp(-dt*14))))
  // A fist that falls short takes the whole body along.
  const short=()=>Math.max(0,...P.hands.map((h,i)=>{
   if(h.w<.6||h.curl<1&&h.p[2]<300)return 0
   const from=titanMoves.carry(g,body.shoulder[0],(i?-1:1)*body.shoulder[1],body.shoulder[2]);return Math.hypot(...h.p.map((v,j)=>v-from[j]))-body.arm
  }))
  const lunge=by.length?Math.min(130,short())*sat(1-(o.press||0)/70):0
  P.back+=lunge-o.press;g[10]+=lunge-o.press
  for(const [i,h] of P.hands.entries())if(h.w>.05){
   const side=i?-1:1,from=titanMoves.carry(g,body.shoulder[0],side*body.shoulder[1],body.shoulder[2]);let d=h.p.map((v,j)=>v-from[j]),n=Math.hypot(...d)||1
   if(by.length){
    let c=h.p.map((v,j)=>v+d[j]/n*KNUCKLE);const was=[...c]
    for(let turn=0;turn<2;turn++)for(const q of by)for(const b of q.bones){
     const p=[0,1,2].map(j=>(j===0?o.x+o.k*(c[0]*cs-c[1]*sn)-q.x:j===1?o.y+o.k*(c[0]*sn+c[1]*cs)-q.y:o.z+o.k*c[2]-q.z)),v=[b[3]-b[0],b[4]-b[1],b[5]-b[2]]
     const u=sat(((p[0]-b[0])*v[0]+(p[1]-b[1])*v[1]+(p[2]-b[2])*v[2])/(v[0]*v[0]+v[1]*v[1]+v[2]*v[2]||1)),e=p.map((x,j)=>x-b[j]-v[j]*u),far=Math.hypot(...e)||1,push=(mix(b[6],b[7],u)*(b[8]>1&&b[8]<4?.8:1)+KNUCKLE*o.k-far)/o.k
     if(push<=0)continue
     // Out through the skin, and rather back the way it came.
     const out=[(e[0]*cs+e[1]*sn)/far,(e[1]*cs-e[0]*sn)/far,e[2]/far].map((x,j)=>x-.6*d[j]/n),l=Math.hypot(...out)||1
     c=c.map((x,j)=>x+out[j]/l*push)
    }
    const w=1/Math.max(.35,h.w);h.p=h.p.map((v,j)=>v+(c[j]-was[j])*Math.min(1.5,w));d=h.p.map((v,j)=>v-from[j]);n=Math.hypot(...d)||1
   }
   const long=1.03*body.arm;if(n>long)h.p=from.map((v,j)=>v+d[j]/n*long)
  }
 }
 // The shortest way between the middles of two limbs, each around its Titan.
 function between(o,a,q,b){
  const x=q.x-o.x,y=q.y-o.y,z=q.z-o.z,p=[b[0]+x-a[0],b[1]+y-a[1],b[2]+z-a[2]],d=[a[3]-a[0],a[4]-a[1],a[5]-a[2]],e=[b[3]-b[0],b[4]-b[1],b[5]-b[2]]
  const A=dot(d,d)||1,E=dot(e,e)||1,B=dot(d,e),D=dot(d,p),F=dot(e,p),den=A*E-B*B;let u=den>1e-3?sat((D*E-B*F)/den):0,v=sat((B*u-F)/E);u=sat((B*v+D)/A)
  return Math.hypot(...p.map((n,i)=>n+e[i]*v-d[i]*u))
 }
 // Its joints, for the ones close enough to touch it.
 function joints(){
  near.forEach((o,i)=>{
   o.bones=null
   if(!m.titanBones||small(o)||!o.hp||!near.some(q=>q!==o&&!small(q)&&Math.hypot(q.x-o.x,q.y-o.y)<900*(o.k+q.k)))return
   const v=new Float32Array(m.memory.buffer,m.titanBones(i),1+9*40);o.bones=Array.from({length:v[0]},(_,n)=>v.slice(1+9*n,10+9*n))
  })
 }
 // Which kind lives wild in a cell of the map: -1 for one that walks. They are
 // a rare sight: of the cells that suit one, only one in `rare` has it.
 const rare=8
 function wildKind(id){
  let h=Math.imul(id^(id>>>16),0x7feb352d);h=Math.imul(h^(h>>>15),0x846ca68b)
  h=(h^(h>>>16))>>>0;return (h>>>6)%rare?null:titanKinds.wild(h%64)
 }
 const wildCell=id=>wildKind(id)!=null
 // The wind of an explosion strikes every limb at once.
 function blast(){
  if(room||!m)return
  const t=liveWorld.now()
  for(const o of near){
   const w=o.hp&&shockwave.crossed(o.x,o.y,600*o.k)
   if(!w||w.wind<25)continue
   for(let part=1;part<o.condition.length;part++)things.harm(planOf(o),o.condition,part,things.hit('blast',(w.wind/110)**2),toughness,'titan')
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
  if(o.mover)o.mover.voice?.(o,near,throat,G)
  else if(o.kind===3){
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
  if(strength<=.004||held())return
  if(driven)strength*=.3
  // A distant step never cuts short a stronger one still arriving.
  if(t>=impactAt+.5||strength>force){force=Math.max(tremor(),strength);impactAt=t+d/GROUND;felt=false}
 }
 // An arm that is ruined comes off and is an object of its own from then on:
 // pieces.js lets it fall, and everybody meets the same outline as before.
 const arms=[2,3],fallen=[]
 function shed(o,part){
  const i=near.indexOf(o)
  if(part===3){o.palm=null;if(held()?.id===o.id)dismount()}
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
  piece.name=o.name+' · '+things.bodies[planOf(o)][part].name
  fallen.push(Object.assign(piece,{titan:o.kind,size:o.k,part,row:o.row.slice(),gait:Array.from(gaits.subarray(12*i,12*i+12)),feet:Array.from(feetData.subarray(12*i,12*i+12))}))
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
 // --- How it ends --------------------------------------------------------
 // A Titan that dies comes down like a mountain. Its dust is drawn, blown
 // about and joined with other smoke by blast.js, as `rubble`: no fire and no
 // cloud that climbs. One that dies in the air raises it where it strikes.
 const smokes=[],smokeLasts=[40,95]
 function mourn(t){
  for(const o of actors.values()){
   if(o.hp||o.mourned===o.dead)continue
   const at=o.crash>=o.dead?o.crash:o.dead,age=t-at
   if(o.mover?.falls&&!(o.crash>=o.dead)||age<0)continue
   o.mourned=o.dead
   if(age>=smokeLasts[1])continue
   const {x,y}=o.mover?o:whereabouts(o,at),z=m.terrainLevel(x,y),k=o.k,water=m.waterDepth(x,y)
   const q={kind:2,rubble:true,titan:o.kind,r:760*k,k,x,y,z,burst:0,wet:water>=.3,water,event:'titans',lasts:smokeLasts,at0:at,time:age,front:1e9,
    wind:globalThis.groundId?[0,0]:globalThis.atmosphere?.wind?.(x,y)||[0,0]}
   if(age<1)q.wave=globalThis.shockwave?.add({x,y,r:60*k,age})?.id
   q.heard=age>6
   smokes.push(q)
   while(smokes.length>4)smokes.shift()
   if(typeof alpine!=='undefined')alpine?.warmBlasts?.()
  }
 }
 function smoulder(t,x,y){
  if(!globalThis.blastModel)return
  mourn(t)
  if(!smokes.length)return
  const dt=Math.max(0,Math.min(5,t-smokes[0].at0-smokes[0].time))
  for(let i=smokes.length;i--;){
   const q=smokes[i];q.time=t-q.at0
   if(!(q.time>=0&&q.time<blastModel.life(q))){smokes.splice(i,1);continue}
   // The body strikes the ground, and the ground answers.
   if(q.heard||q.time<1.6)continue
   q.heard=true
   const d=Math.hypot(x-q.x,y-q.y)
   if(d<9000){shake(t,d,1.5*Math.min(1,q.k)*smooth(9000,600,d));footfall({kind:q.titan,x:q.x,y:q.y},x,y,d,1.5*Math.min(1,q.k))}
  }
  // While bombs or rocks are falling, world-events.js moves all clouds.
  const wave=globalThis.shockwave
  if(dt>0&&!globalThis.worldEvents?.active)blastModel.mingle(smokes,dt,wave?.active?wave.sweep:null)
 }
 // What the volume pass draws, in the shape of worldEvents.blasts.
 function demises(){
  if(room||!m)return []
  for(const q of smokes){blastModel.survey(q,m);blastModel.rim(q,m)}
  return smokes
 }
 // The slots behind the walking ones. Where would the old body stand now?
 function lay(q,i,t){
  const [f,r,u]=q.axes,l=r.map(v=>-v),at=[0,1,2].map(n=>q.p[n]-f[n]*q.from[0]-r[n]*q.from[1]-u[n]*q.from[2])
  // Its axes as one turn: x, y, z, w.
  const w=Math.sqrt(Math.max(0,1+f[0]+l[1]+u[2]))/2,x=Math.sqrt(Math.max(0,1+f[0]-l[1]-u[2]))/2,y=Math.sqrt(Math.max(0,1-f[0]+l[1]-u[2]))/2,z=Math.sqrt(Math.max(0,1-f[0]-l[1]+u[2]))/2
  const row=q.row.slice();row[0]=at[0];row[1]=at[1];row[2]=at[2];row[4]=0;row[7]=9;row[8]=-1;row[12]=1
  bodies.set(row,16*i);gaits.set(q.gait,12*i);acts.fill(0,16*i,16*i+16);feetData.set(q.feet,12*i);palms[6*i+3]=0;ruins[i]=1<<q.part
  lies.set([q.part,Math.sign(l[2]-u[1])*x,Math.sign(u[0]-f[2])*y,Math.sign(f[1]-l[0])*z,w,q.dust==null?0:Math.max(0,1-(t-q.dust)/14)],6*i)
 }
 function impacts(o,t,x,y){
  if(o.mover){o.mover.impacts?.(o,t,x,y,G);o.tick=t;return}
  const r=o.rig,continuous=t>o.tick&&t-o.tick<.36,land=continuous&&o.wasAir&&!o.air
  for(let i=0;i<r.legs.length;i++){
   const leg=r.legs[i],pad=leg[0]
   if(continuous&&o.hp&&!o.air&&(land||!o.wasAir&&leg.n!==leg.prev&&o.progress<span-.01)){
    if(!small(o))m.giantStep(pad.x,pad.y,pad.b,o.k,+busy(o,t)) // a small one treads softly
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
   if(o.rest!==undefined&&rest!==o.rest&&!busy(o,t)||o.born>=0&&o.tick-o.born<2.5&&t-o.born>=2.5)voice(o,x,y,o.d)
  }
  o.rest=rest
  blows(o,t,x,y)
  o.tick=t;o.wasAir=!!o.air
 }
 // A name and a height, once for each guardian that comes into view.
 const plate=document.createElement('div');plate.id='titanName';plate.hidden=true;$('hud').append(plate)
 const met=new Set()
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
  title.textContent=o.name;line.textContent=sorts[o.kind].title+'  ·  '+(sorts[o.kind].size?.(o.k)??(small(o)?Math.round(1180*o.k):Math.round(118*o.k)*10).toLocaleString('en-US')+' m tall')
  plate.replaceChildren?.(title,line);plate.hidden=false
 }
 let cellX,cellY
 const buried=[]
 const territories=[]
 // It turns its head toward somebody close by, and then loses interest. On an
 // errand it looks its own target in the eye and doesn't let go.
 function watch(o,t,x,y){
  const p=busy(o,t)?o.errand:null,quick=p?2.1:.45,P=o.posture;let aim=null,most=.62
  if(o.hp&&p&&!(p.leaving&&steady(o,t)>p.end)){
   const foe=p.foe&&actors.get(p.foe)
   if(foe?.hp)aim=foe.face
   else if(p.kind==='ride'){
    // Its head goes ahead of its feet, or to what it strikes at.
    const a=o.moves.at(-1),d=1400*o.k
    aim=a?.to&&t<a.t+moveKinds[a.kind].end?a.to:p.free?null:[o.x+d*Math.cos(p.way),o.y+d*Math.sin(p.way),o.z+760*o.k]
   }
   else if(p.who!=null&&steady(o,t)<p.end+2)aim=o.palm?.rise<=t?handSpot(o,t,20,0,30):whereIs(p.who)||p.target
   most=.95
  }else if(o.hp&&o.palm?.rose!=null&&Math.sin(t*.23+o.seed)>.2){
   // On the way it looks down at its hand every so often.
   aim=handSpot(o,t,20,0,30);most=.95
  }
  let want=0,bow=0
  if(aim){
   // From its brow to your face, the way its neck has to turn.
   const g=o.rig.gait,at=around(o,...o.face),to=around(o,...aim)
   const v=titanMoves.within(g,to[0]-at[0],to[1]-at[1],to[2]-at[2])
   want=Math.max(-most,Math.min(most,Math.atan2(v[1],Math.max(1,v[0]))))
   bow=Math.max(-.95,Math.min(.95,-Math.atan2(v[2],Math.hypot(v[0],v[1]))))
   if(v[0]<0)want=Math.sign(v[1]||1)*most
  }else{
   const away=wrap(Math.atan2(y-o.y,x-o.x)-o.yaw),near=o.hp&&o.d<2600*o.k&&Math.abs(away)<1.5
   // It keeps half an eye on whoever stands down there, so its face shows.
   if(near&&!o.palm&&!P.bend){const w=smooth(-.5,.1,Math.sin(t*.13+o.seed));want=Math.max(-.62,Math.min(.62,away))*w;bow=(small(o)?.1:.15+.5*smooth(2600,700,o.d/o.k))*w}
  }
  const u=1-Math.exp(-Math.min(.5,Math.max(0,t-(o.gazed??t)))*quick)
  o.gaze=mix(o.gaze||0,want,u);o.bow=mix(o.bow||0,bow,u);o.focus=mix(o.focus||0,+!!aim,u);o.gazed=t
 }
 // Where a player's eyes are, on their own screen exactly and on everybody
 // else's as last heard.
 function whereIs(who){
  if(who===pilotId)return camera&&s.body===(globalThis.groundId||0)?[camera.x,camera.y,camera.z]:null
  const a=typeof peers!=='undefined'&&peers.get(who)?.a
  if(!a||a[0]!==(globalThis.groundId||0))return null
  const x=(a[2]-HOME_LON)*R*Math.cos(HOME_LAT),y=(a[1]-HOME_LAT)*R
  return [x,y,m.terrainLevel(x,y)+1.7]
 }
 // The arms and the head as the engine reads them.
 const limbRow=new Float32Array(16)
 function limbsOf(o){
  const P=o.posture,[l,r]=P.hands
  limbRow.set([...l.p,o.hp?l.w:0,...r.p,o.hp?r.w:0,l.curl,r.curl,o.pitch,P.jaw,l.flat,r.flat,o.focus||0,0])
  return limbRow
 }
 // How it holds itself, for the engine that draws it.
 function stance(o,i,t){
  gaits.set(o.rig.gait,i*12);acts.set(limbsOf(o),i*16);soleData.set(o.rig.soles,i*16);feetData.set(o.rig.feet,i*12);bodies.set(o.row,i*16)
  const h=handPose(o,t);if(h)palms.set([...h.p,h.w,h.ahead,h.side],i*6);else palms[i*6+3]=0
 }
 const thin=(t,active)=>{if(actors.size>48)for(const [id,o] of actors)if(o.born<0&&t-o.last>250&&!active.includes(o)&&!aloof.has(id)&&!busy(o,t))actors.delete(id)}
 function populate(x,y,t){
  buried.length=0
  const load=!room&&typeof ambientLoad!=='undefined'?ambientLoad.level:0
  const ix=Math.round(x/6500),iy=Math.round(y/6500),active=[]
  function collect(o){
   if(!busy(o,t)&&Math.hypot(x-o.homeX,y-o.homeY)>sight+8500)return
   // The route is deterministic. Test the exact moving root before
   // surveying footfalls and the crest ahead.
   const at=whereabouts(o,t)
   o.d=Math.hypot(x-at.x,y-at.y)
   if(o.d>=sight)return
   if(load&&!o.admitted&&o.born<0&&o.d>(load===2?6500:9000)&&
      o.id!==chosen&&o.id!==aimNext&&s.climb?.id!==o.id&&t-o.last>240)return
   o.admitted=true
   o.contact=o.d<400*o.k
   pose(o,t);if(!o.hp&&t-o.dead>=falling)return
   ;(o.hidden?buried:active).push(o)
  }
  for(const [id,o] of actors)if(o.born>=0){
   if(t>Math.max(o.born+540,o.stay||0)&&s.climb?.id!==id&&driven!==o)actors.delete(id)
   else collect(o)
  }
  if(!globalThis.blankLand&&(ix!==cellX||iy!==cellY)){
   cellX=ix;cellY=iy;territories.length=0
   for(let u=ix-4;u<=ix+4;u++)for(let v=iy-4;v<=iy+4;v++){
    const id=(5000+u)*10001+5000+v
    if((Math.abs(u)>1||Math.abs(v)>1)&&wildCell(id)){const own=sorts[wildKind(id)];if(!own?.mover.home||own.mover.home(6500*u,6500*v,G))territories.push(id)}
   }
  }
  for(const [id,[u,v]] of residents)if(Math.hypot(x-u,y-v)<3200)collect(actor(id))
  for(const id of territories)collect(actor(id))
  // One that was led far from its own country is not on that list.
  for(const o of actors.values())if(o.born<0&&!active.includes(o)&&busy(o,t))collect(o)
  thin(t,active)
  for(let i=fallen.length;i--;)if(fallen[i].gone||!pieces.list.includes(fallen[i]))fallen.splice(i,1)
  const away=q=>Math.hypot(q.p[0]-x,q.p[1]-y),lying=fallen.filter(q=>away(q)<sight).sort((a,b)=>away(a)-away(b)).slice(0,4)
  near=active.sort((a,b)=>a.d-b.d).slice(0,11-lying.length) // the last slot belongs to `afar`
  c[252]=near.length+lying.length
  lies.fill(0);lying.forEach((q,i)=>lay(q,near.length+i,t))
  if(!felt&&t>=impactAt){felt=true;if(force>.16&&s.walk)globalThis.instruments?.buzz?.('stride')}
  // Seen from God mode they go about their own lives. Nobody is there to meet.
  if(!watching)introduce(t,x,y)
  minds(t,x,y)
  // Out of sight, for instance under the ground, but at work.
  for(const o of buried)impacts(o,t,x,y)
  near.forEach((o,i)=>{const bits=o.condition.reduce((bits,v,j)=>v?bits:bits|1<<j,0);if(o.mover){impacts(o,t,x,y);shapes.set(o.shape,i*96);bodies.set(o.row,i*16);ruins[i]=bits;palms[i*6+3]=0;return}
   watch(o,t,x,y);impacts(o,t,x,y);ruins[i]=bits;stance(o,i,t)})
  joints()
  hands(t)
 }
 liveWorld.on(4,(a,event)=>{
  if(!a||event.age>540)return
  const [,id,x,y,k,dir,kind]=a
  if(!sorts[kind])return // from a newer page
  const o=actor(id,[x,y,k,dir,kind,event.time])
  if(event.mine&&event.age<5){aimNext=id;notify(o.name+' summoned · '+(s.walk?sorts[kind].hint||'Stay near and it comes to look at you':'5 to aim · F to fire'))}
 })
 function summon(kind=turn++%2){
  if(!m||(s.body||0)!==(globalThis.groundId||0)||s.trip||s.homing||s.h>3200||s.climb)return notify('Summon on Earth below 3.2 km')
  const [x,y]=alpine.local(s)
  if([...actors.values()].filter(o=>o.born>=0&&liveWorld.now()-o.born<540&&o.hp).length>=3)return notify('Three giants already active · 5 to locate')
  const dir=(s.walk&&Math.hypot(x,y)<48?-.53:Math.PI/2-s.yaw)+(turn>1?.52*(turn%3-1):0),id=70000000+Math.floor(Math.random()*30000000)
  const dist=sorts[kind].mover?.distance??(kind===2?2050:2600)
  liveWorld.post([4,id,x+Math.cos(dir)*dist,y+Math.sin(dir)*dist,1.3,dir+Math.PI,kind])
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
  if(!a){if(held())dismount();free0=null;stunned=-1e12;actors.clear();met.clear();plate.hidden=true;slams.length=flashes.length=smokes.length=0;for(const q of fallen)q.gone=true;chosen=aimNext=undefined;fireAt=-Infinity;airgun=false;return}
  const [,id,quality,x,y,z,seed]=a,t=event.time
  if(id>=70000000&&!actors.has(id))return
  const o=actor(id)
  pose(o,t)
  if(!o.hp)return
  const [tx,ty,tz]=o.eye,ship=quality>=3,gem=quality===2||quality===4
  const distance=Math.hypot(o.x-x,o.y-y)
  if(distance>reach+35)return
  if(event.age<.52)flashes.push({t,x,y,z,tx,ty,tz:gem?tz:tz-267})
  const part=gem?1:a[7]||0
  if(part>0){
   // A crown hit shakes the whole head. Ship guns count for two rifles.
   const hit=things.harm(planOf(o),o.condition,part,gem?things.hit('rifle',7.7/hp):things.hit(ship?'shipGun':'rifle'),toughness,'titan')
   o.last=t;hobble(o,t)
   if(!o.mover&&hit.broke&&arms.includes(part)&&event.age<4)shed(o,part)
   if(hit.broke&&event.mine&&event.age<4&&!gem)notify(o.name+' · '+hit.name+' ruined'+(o.mover?'':part===1?' · It has lost sight of you':part===2?' · It comes off':part>3?' · It can barely walk':''))
  }
  if(gem){
   o.hp--;o.last=t
   if(event.age<4){
    if(!o.hp)notify(o.name+' · Crown shattered! The mountain falls.')
    else if(event.mine)notify('Crown hit · '+o.hp+' / '+hp+' remaining')
    if(event.mine||!o.hp)play(o.hp?946:119,o.hp?.45:2.3,.19)
   }
   if(!o.hp){
    if(!o.mover)collapse(o,event.age);o.dead=t;if(event.mine&&event.age<10)trail.claim?.(o.name,event.id);if(event.age<4&&camera)voice(o,camera.x,camera.y,o.d,1.2);return}
  }
  // A hand held out is drawn back. Whoever sits in it is still carried.
  if(o.palm&&o.palm.rise===Infinity&&o.palm.rose==null)o.palm.off=Math.min(o.palm.off,Math.max(t,o.palm.lower))
  if(o.pals?.delete(event.author)&&event.mine&&event.age<4)notify(o.name+' is no longer your friend')
  if(sorts[o.kind].gentle)return
  if(o.mover)return o.mover.answer?.(o,t,event,G)
  // It remembers who did that, and comes to settle it with its hands, from
  // however far. Without a head it can't tell who it was.
  if(!things.able(planOf(o),o.condition).sense){o.prey=null;o.wrath=-1e12;return}
  o.prey=event.author;o.wrath=t+60
  if(t-(o.roused??-1e9)<5||busy(o,t)&&o.errand.kind==='duel')return
  o.roused=t;if(event.age<2&&camera&&o.d)voice(o,camera.x,camera.y,o.d)
 }
 liveWorld.on(0,receive)
 // --- What it wants ------------------------------------------------------
 // [14, titan, what, x, y, z, other]. The player it is about, or the first one
 // who sees two of them meet, says so once. From there on every client works
 // out the same walk and the same blows.
 const WANTS=['look','hunt','hammer','both','sweep','stomp','swat','duel','offer','down','ride','punch','hook','slam']
 // How far a Titan stops from what it came for, at size one.
 const nearness={look:650,hunt:455},arc=[...Array(24)].map((_,i)=>i*TAU/24)
 // Places around a spot to stand and face it.
 const facing=(o,x,y,r)=>arc.map(a=>[x-r*o.k*Math.cos(a),y-r*o.k*Math.sin(a),a])
 liveWorld.on(14,(a,event)=>{
  if(!a)return
  const [,id,want,x,y,z,other]=a,t=event.time,kind=WANTS[want]
  if(id>=70000000&&!actors.has(id))return
  const o=actor(id);pose(o,t)
  if(!o.hp||!kind)return
  if(o.mover)return o.mover.want?.(o,kind,t,a,event,G)
  if(kind==='duel'){
   const foe=other>=70000000?actors.get(other):actor(other)
   if(!foe||foe===o||foe.mover)return
   pose(foe,t)
   if(!foe.hp||o.air||foe.air||locked(o,t)||locked(foe,t))return
   return clash(o,foe,t,x,y,z,event)
  }
  if(kind==='offer')return offer(o,t,x,y,z,event)
  if(kind==='ride'){
   const by=ridden(o,t),code=Math.round(other),done=code>=65536,way=(code&4095)/4096*TAU,notch=code>>12&15,go=notch>6?cruise*running(o):notch*BEAT
   if(by!=null&&by!==event.author||o.air||done&&by==null)return
   // Heard of late, or lost on the way: it is where its rider says it is.
   const w=whereabouts(o,t);if(Math.hypot(w.x-x,w.y-y)>15*o.k+1.5*stretch(o)*(w.rate||0)+40*Math.min(1,Math.max(0,event.age))){
    const e=2*Math.round((w.e-z)/2)+z
    o.errand={kind:'ride',who:event.author,at:t,start:steady(o,t),from:e,to:e,end:Infinity,done:Infinity,pace:o.pace??1,clock:(leaveGear(o,t),clock(o,t)),halt:e,helm:titanMoves.helm({x,y,b:by==null?way:w.b,e,v:cruise*quicker(go/cruise*tempo(o)),r:stretch(o)*longer(go/cruise*tempo(o))},{way,go,reach:stretch(o)*longer(go/cruise*tempo(o)),turn:0,hold:1,span:.1})}
    o.errand.place=o.errand.helm.place;o.lap=o.count=0
   }
   if(by==null){
    o.moves=o.moves.filter(a=>a.t<t);o.wrath=-1e12
    // A hand held out goes back, one that carries somebody else stays up.
    const q=o.palm;if(q){if(q.rose==null||t<q.rise&&q.rise===Infinity||!(code&131072))q.off=Math.min(q.off,t);else q.next=Infinity}
   }
   steer(o,t,event.author,way,go,done);befriend(o,event)
   if(done){o.met=o.given=t;if(o.palm&&o.palm.off===Infinity)o.palm.next=t+14}
   if(o.born>=0)o.stay=t+300
   return
  }
  if(kind==='down'){if(o.palm?.rose!=null&&t>o.palm.rose+RISE&&t<o.palm.next)o.palm.next=t;return}
  if(kind==='look'||kind==='hunt'){
   if(o.air||locked(o,t)||kind==='look'&&busy(o,t))return
   const local=around(o,x,y,z),far=Math.hypot(local[0],local[1]),foe=kind==='hunt'&&other?actors.get(other):null,gap=foe?closest(o,foe)/o.k:kind==='look'&&other===2?900:nearness[kind]
   // Close enough and in front of it: it stops where it is.
   // Its next steps still carry it on, so what counts is where they end.
   const end=halting(o,t),dx=x-end.x,dy=y-end.y,left=Math.hypot(dx,dy)/o.k
   const here=small(o)||left>gap*(kind==='look'?.88:.72)&&left<gap*1.12&&Math.abs(wrap(Math.atan2(dy,dx)-end.b))<.5
   if(foe&&left<1.6*gap&&!small(o)){
    // Close already: it turns on the spot and steps up to its fists' reach.
    const p=setOff(o,t,null,{kind,hold:0,hurry:1.7,brake:.45,who:event.author,target:[x,y,z],foe:foe.id}),w=p.to>p.from?p.place(p.to):p.base,way=Math.atan2(y-w.y,x-w.x),turn=wrap(way-w.b),far=Math.hypot(x-w.x,y-w.y)-gap*o.k,n=Math.max(1,Math.ceil(Math.max(Math.abs(turn)/.7,Math.abs(far)/(260*o.k)))),from=t+p.arrive-p.start+.05
    tread(o,p,[...Array(n)].map((_,i)=>({t:from+.75*i,span:.7,x:w.x+far*(i+1)/n*Math.cos(way),y:w.y+far*(i+1)/n*Math.sin(way),b:w.b+turn*(i+1)/n})))
    p.ready=p.arrive+.75*n;p.end=p.ready+9;return
   }
   // Best from a side where its hand can lie down afterwards.
   // Never where another one stands or is going to.
   const all=facing(o,x,y,gap),taken=[...actors.values()].filter(q=>q!==o&&q.hp&&!q.mover&&!small(q)&&Math.hypot(q.x-x,q.y-y)<4000*o.k).map(q=>busy(q,t)&&!q.errand.leaving&&q.errand.to!=null&&q.errand.kind!=='ride'?q.errand.place(q.errand.to):halting(q,t))
   const open=all.filter(([u,v])=>taken.every(q=>Math.hypot(q.x-u,q.y-v)>640*o.k)),sides=open.length?open:all,fit=kind==='look'&&!here&&!small(o)?sides.filter(([u,v,b])=>bedAt(...tipFor(o,{x:u,y:v,b},x,y).tip,b,o.k)):[]
   setOff(o,t,here?null:fit.length?fit:sides,{kind,hold:kind==='look'?21:9,hurry:kind==='hunt'?hastily(o,Math.hypot(x-end.x,y-end.y)):1,who:event.author,target:[x,y,z],deep:other===2?0:small(o)?.5:1})
   if(kind==='look'){o.met=t;if(other===1)befriend(o,event)}
   if(event.age<3&&camera){
    voice(o,camera.x,camera.y,o.d||far*o.k,kind==='look'?.55:1)
    if(event.mine&&!friend(o))notify(kind==='look'?o.name+' has noticed you':o.name+' is coming for you')
   }
   return
  }
  strike(o,kind,t,[x,y,z],event,other)
 })
 // --- Friends --------------------------------------------------------------
 // A Titan is the friend of every player it has carried or come over to when
 // called, until that player shoots at it. Two of them are friends when they
 // like each other by nature, which their numbers decide, or when they have a
 // friend in common. Friends greet each other where rivals would fight, come
 // along with their player and stand up for them. Lasts as long as the
 // session: nothing of it is saved.
 function befriend(o,event){
  if((o.pals??=new Set()).has(event.author))return
  o.pals.add(event.author)
  if(event.mine&&event.age<4&&!small(o)){const n=[...actors.values()].filter(q=>q.hp&&!small(q)&&friend(q)).length;notify(o.name+' is your friend now'+(n>1?' · '+n+' Titans stand with you':''))}
 }
 const friend=o=>!!o.pals?.has(pilotId)
 function kin(a,b){
  let n=Math.imul(Math.min(a.id,b.id)^0x5bd1e995,0x2c1b3c6d)^Math.imul(Math.max(a.id,b.id)+0x1b873593,0x297a2d39)
  n=Math.imul(n^(n>>>15),0x2c1b3c6d);n=Math.imul(n^(n>>>13),0x297a2d39);n^=n>>>16
  return (n>>>0)/4294967296<.45||!!a.pals&&!!b.pals&&[...a.pals].some(p=>b.pals.has(p))
 }
 // In the middle of something that nobody can call it away from.
 const locked=(o,t)=>busy(o,t)&&(o.errand.kind==='duel'||o.errand.kind==='rest'||o.errand.kind==='ride')||!!o.palm
 // One bit for each arm that is there and free, left and right.
 const armsOf=o=>+!!o.condition[2]+2*+!!(o.condition[3]&&!o.palm)
 // What it did last by itself. Being hit doesn't count.
 const lastBlow=o=>{for(let i=o.moves.length;i--;)if(o.moves[i].to)return o.moves[i]}
 function strike(o,kind,t,to,event,other=0){
  const last=lastBlow(o)
  const reins=ridden(o,t)
  // A gentle one harms no player, but it stands up to another Titan.
  if(sorts[o.kind].gentle&&reins!==event.author&&!['punch','hook','slam'].includes(kind)||reins!=null&&reins!==event.author||last&&t<last.t+moveKinds[last.kind].end-.3)return
  const p=o.errand,hunting=busy(o,t)&&p.kind==='hunt'&&steady(o,t)<p.end
  if(kind==='punch'||kind==='hook'||kind==='slam'){
   // At another Titan. One at the reins throws them one by one, any other
   // Titan a few in a row.
   const foe=other>=70000000?actors.get(other):other>0?actor(other):null;if(!foe?.hp||foe===o||!armsOf(o))return
   pose(foe,t)
   const pick=Math.floor(t*1000)%4,left=last&&t-last.t<3?-last.side:1
   const list=reins!=null?[kind==='punch'?left>0?'jab':'cross':kind]:kind==='punch'?[['jab','cross'],['jab','jab','cross'],['jab','cross','dig'],['jab','dig','hook']][pick]:kind==='hook'?['jab','hook']:['cross','slam']
   let at=t,side=left
   for(const k of list){box(o,foe,k,at,side,t);at+=moveKinds[k].hit+.2;side=-side}
   if(hunting)p.end=Math.max(p.end,steady(o,t)+at-t+3)
   if(event.age<2&&camera&&(!last||t-last.t>14))voice(o,camera.x,camera.y,o.d||500,.8)
   return
  }
  const at=around(o,...to);let side=at[1]>=0?1:-1
  if(kind!=='stomp'&&kind!=='both'){
   // The arm on that side, if it is still there.
   if(!o.condition[side>0?2:3]||side<0&&o.palm)side=-side
   if(!o.condition[side>0?2:3]||side<0&&o.palm)kind='stomp'
  }else if(kind==='both'&&(!o.condition[2]||!o.condition[3]||o.palm))kind='stomp'
  if(kind==='stomp')side=at[1]>=0?1:-1
  o.moves=o.moves.filter(a=>t-a.t<24);o.moves.push({kind,side,t,to,by:event.author})
  if(busy(o,t)&&p.kind==='look'&&steady(o,t)<p.end){o.was={t,posture:o.stance};p.kind='hunt'}
  if(busy(o,t)&&p.kind==='hunt'&&steady(o,t)<p.end)p.end=Math.max(p.end,steady(o,t)+moveKinds[kind].end+4.5)
  if(event.age<2&&camera&&(!last||t-last.t>14))voice(o,camera.x,camera.y,o.d||500,.8)
 }
 // One blow outside of an arranged fight. Whoever takes it covers up in time
 // or is shaken by it, and remembers.
 function box(o,foe,kind,t,side,now){
  if(!(armsOf(o)&(side>0?1:2)))side=-side
  if(kind==='slam'&&armsOf(o)!==3)kind='hook'
  const hit=t+moveKinds[kind].hit,far=Math.hypot(o.x-foe.x,o.y-foe.y)>1.22*closest(o,foe),free=!foe.mover&&!locked(foe,now),safe=far?'far':free&&Math.floor(t*7919)%5<2?'cover':null
  o.moves=o.moves.filter(a=>now-a.t<24);o.moves.push({kind,side,t,foe:foe.id,safe,to:mark(foe,o,{x:foe.x,y:foe.y,b:foe.yaw},foe.moves,hit,kind,side,safe),big:kind==='slam'})
  if(far)return
  foe.rival={id:o.id,until:now+75}
  if(foe.mover||locked(foe,now)&&ridden(foe,now)==null)return
  // Its own blow goes on if that lands first.
  if(foe.moves.some(a=>a.to&&a.t<=hit&&a.t+moveKinds[a.kind].hit>hit-.1))return
  foe.moves=foe.moves.filter(a=>now-a.t<24)
  if(safe)foe.moves.push({kind:'cover',t:hit-.3,side:1});else foe.moves.push({kind:kind==='slam'?'reel':'flinch',t:hit-.02,side,blow:kind,power:free?1:.5})
 }
 const chest=o=>o.mover?[...(o.face||[o.x,o.y,o.z])]:inWorld(o,titanMoves.carry(o.rig.gait,40,0,.80*bodiesOf[o.kind].shoulder[2]))
 const inWorld=(o,[a,b,c])=>{const cs=Math.cos(o.yaw),sn=Math.sin(o.yaw);return [o.x+o.k*(a*cs-b*sn),o.y+o.k*(a*sn+b*cs),o.z+o.k*c]}
 // How far a face stands out from the middle of its head, and how much of
 // that lies outside the solid shape of it. One that doesn't walk lists its
 // whole head as a shape, beak and jaws too.
 const muzzle=[150,205,130,150],face=o=>bodiesOf[o.kind]?o.k*(muzzle[o.kind]-bodiesOf[o.kind].skull):0
 // How close two of them can stand, each in its guard, before their heads
 // meet.
 const ahead=o=>{const b=bodiesOf[o.kind];return b?o.k*(b.headX+muzzle[o.kind]+.12*(b.headZ-b.hinge)):300*o.k}
 const closest=(a,b)=>Math.max(385*(a.k+b.k),ahead(a)+ahead(b)+45*(a.k+b.k))
 // Where on the other one's skin a blow lands at time t: its place, heading
 // and moves then are known, so everybody comes to the same point.
 function mark(foe,from,at,moves,t,kind,side,safe){
  const aim=titanMoves.aims[kind]
  if(foe.mover)return chest(foe)
  const body=bodiesOf[foe.kind],P=titanMoves.still(),k=foe.k,z=m.terrainLevel(at.x,at.y)-22*k
  perform.guard(P,t,{q:1,body})
  if(safe==='cover')for(const a of moves){const u=t-.03-a.t;if(a.kind==='cover'&&u>0&&u<moveKinds.cover.end)perform.cover(P,u,{...a,body})}
  const g=hung(P,Object.assign(Array(12).fill(0),{hinge:body.hinge}),body),n=Math.hypot(from.x-at.x,from.y-at.y)||1,wx=(from.x-at.x)/n,wy=(from.y-at.y)/n
  // Seen from the one who strikes, out of the chest, the cheek or the chin.
  const place=([a,b,c],r,wide=0,up=0)=>{const cs=Math.cos(at.b),sn=Math.sin(at.b);return [at.x+k*(a*cs-b*sn+wx*r-wy*wide),at.y+k*(a*sn+b*cs+wy*r+wx*wide),z+k*(c+up)]}
  if(aim==='chest'||aim==='belly'){const v=titanMoves.carry(g,body.chest[0],0,aim==='chest'?body.chest[1]:mix(body.hinge,body.chest[1],.42));return place(v,body.chest[2]*(aim==='chest'?1:.86)+(safe==='cover'?60:0),aim==='belly'?-side*70:0)}
  poseIn.set([foe.kind,0,0,P.nod,...g]);const h=new Float32Array(m.memory.buffer,m.titanHead(),3),r=body.skull,v=[h[0],h[1],h[2]]
  // Forearms held up are met first.
  if(safe==='cover'){const [l,q]=P.hands.map(h=>h.p);return place(l.map((n,i)=>(n+q[i])/2),58)}
  // `wide` counts to the left of the one who is hit, as the other one sees it.
  return aim==='chin'?place(v,.62*r,0,-.8*r):aim==='crown'?place(v,.35*r,0,.85*r):kind==='hook'?place(v,.45*r,-side*r):place(v,muzzle[foe.kind])
 }
 // Where it has walked to it goes on in steps to any side: `rows` for
 // titanMoves.footwork.
 function tread(o,p,rows){
  const from={...(p.to>p.from?p.place(p.to):p.base),e:p.to},walk=p.place
  p.steps=titanMoves.footwork(rows,from,o.k);p.place=c=>p.steps.sole(c)||walk(c);p.to=p.steps.end.e
 }
 // Two of them walk up to each other. Rivals fight it out, friends greet each
 // other: a seed of one or more says so.
 function clash(a,b,t,x,y,seed,event){
  const way=Math.atan2(b.y-a.y,b.x-a.x),pals=seed>=1,close=closest(a,b),gap=close+(pals?20:150)*(a.k+b.k),cs=Math.cos(way),sn=Math.sin(way),men=[a,b]
  const pair=men.map((o,i)=>setOff(o,t,[[x+(i?1:-1)*cs*gap/2,y+(i?1:-1)*sn*gap/2,way+(i?Math.PI:0)]],{kind:'duel',hold:0,hurry:pals?1:1.12,pals,foe:men[1-i].id}))
  // A foot reaches the other one's belly only on long legs.
  const kicks=men.map((o,i)=>{const q=bodiesOf[o.kind];return !q.hind&&q.leg*o.k>.52*(close-160*men[1-i].k)&&q.hip>500})
  const fight=pals?titanMoves.greet(seed-1):titanMoves.duel(seed,.25*(a.k-b.k),{near:close,wide:gap,kicks}),begin=t+Math.max(...pair.map(p=>p.arrive-p.start))+.6
  pair.forEach((p,i)=>{
   p.end=p.start+begin-t+fight.span;p.fight={won:fight.won===i,begin,until:begin+fight.span}
   if(pals)return
   tread(men[i],p,fight.steps.filter(q=>q.who===i).map(q=>({t:begin+q.t,span:q.span,x:x+cs*q.x-sn*q.y,y:y+sn*q.x+cs*q.y,b:way+q.b})))
  })
  for(const o of men){o.moves=o.moves.filter(q=>q.t<=t);o.fought=begin+fight.span;o.wrath=-1e12;o.rival=null}
  for(const q of fight.script)men[q.who].moves.push({...q,t:begin+q.t})
  for(const [i,o] of men.entries())for(const q of o.moves){
   if(q.t<begin)continue
   const k=moveKinds[q.kind],there=when=>pals?0:[pair[i],pair[1-i]].map(p=>p.steps.at(when)),foe=men[1-i]
   if(q.kind==='grapple'||q.kind==='clasp'){const [u,v]=there(q.t+1.4)||[];q.gap=(pals?gap:Math.hypot(u.x-v.x,u.y-v.y))/o.k}
   if(k.hit&&q.aim){const [u,v]=there(q.t+k.hit);q.foe=foe.id;q.to=mark(foe,u,v,foe.moves,q.t+k.hit,q.kind,q.side,q.safe)}
  }
  if(event.age<20){
   const near=camera?Math.hypot(x-camera.x,y-camera.y):Infinity
   if(near<9000)notify(a.name+(pals?' and '+b.name+' greet each other':friend(a)&&!friend(b)?' stands up for you against '+b.name:' and '+b.name+' are squaring up')+' · '+(near/1000).toFixed(1)+' km '+compass(x-camera.x,y-camera.y))
   if(camera){voice(a,camera.x,camera.y,Math.max(300,a.d||near));voice(b,camera.x,camera.y,Math.max(300,b.d||near))}
  }
 }
 const compass=(x,y)=>['north','northeast','east','southeast','south','southwest','west','northwest'][(Math.round(Math.atan2(x,y)/(TAU/8))+8)%8]
 // If one of them is gone the other lets its arms sink and walks on.
 function abandon(o,t){
  const p=o.errand
  if(!busy(o,t)||p.kind!=='duel'||!p.foe)return
  const foe=actors.get(p.foe)
  if(foe?.hp&&foe.errand?.foe===o.id)return
  letGo(o,t)
 }
 function letGo(o,t){
  const p=o.errand
  p.foe=null;p.kind='rest';o.moves=o.moves.filter(a=>a.t<t)
  if(p.steps&&!p.back){p.steps.stop(t);p.to=p.steps.end.e;for(const l of o.rig?.legs||[])l.rev=-1}
  if(!p.back)p.end=Math.max(p.arrive,Math.min(p.end,steady(o,t)+5))
 }
 // This player has left the world to travel through time: whoever was after
 // them, or came for a look, loses interest and goes its way.
 function forget(o,t){
  if(o.prey===pilotId){o.wrath=-1e12;o.prey=null}
  if(o.palm&&o.palm.rose==null)o.palm.off=Math.min(o.palm.off,t)
  if(o.mover||!busy(o,t)||o.errand.who!==pilotId||!['hunt','look','offer'].includes(o.errand.kind))return
  if(o.errand.foe)return
  letGo(o,t)
 }
 // What this player's own presence does to the Titans around.
 // What each of them wants most, by the one rule in decide.js. Its row in
 // source/natures.mjs says how curious or fierce its kind is, its number says
 // where in that range it stands. Everybody posts wishes for the ones nearby,
 // and the shared event decides what happens.
 const mindOf=kind=>natures.of('titan '+kind)?'titan '+kind:'titan'
 // How much it minds a rival in its country, as time since the last fight goes by.
 const proud=(o,t)=>decide.weight(mindOf(o.kind),o.id,'defend',(t-o.fought)/520)>decide.weight(mindOf(o.kind),o.id,'rest',0)
 let thought=-1e9
 function minds(t,x,y){
  for(const o of near){
   abandon(o,t)
   if(t-o.moves.at(-1)?.t>32&&!busy(o,t))o.moves.length=0
  }
  if(watching||paused||(s.body||0)!==(globalThis.groundId||0)||s.trip||s.homing||s.launch)return
  // Ten times a second is often enough to change a mind of that size.
  if(t>=thought&&t<thought+.1)return
  thought=t
  const ask=(o,want,at,other=0)=>G.ask(o,want,at,other),away=!!globalThis.livingClock?.away&&!driven&&!held()
  if(away)for(const o of near)forget(o,t)
  const settled=(o,wait=2)=>o.born<0||t-o.born>settle+wait
  const able=o=>o.hp&&!o.mover&&!small(o)&&!o.air&&!locked(o,t)&&settled(o)&&!o.palm
  const free=o=>able(o)&&!o.gear&&t-(o.given??-1e9)>60
  // Two in the same country settle who owns it.
  const rivals=near.filter(o=>free(o)&&o.d<6500&&t-o.wrath>0&&!(busy(o,t)&&o.errand.kind==='look'&&!o.errand.back&&steady(o,t)>o.errand.arrive)&&proud(o,t))
  // Whoever is after this player has their friends to reckon with.
  const menace=!away&&near.find(o=>able(o)&&!friend(o)&&(o.prey===pilotId&&t<o.wrath||driven&&o.rival?.id===driven.id&&t<o.rival.until))
  const champion=menace&&near.filter(o=>o!==driven&&able(o)&&friend(o)&&t-o.fought>30&&Math.hypot(o.x-menace.x,o.y-menace.y)<7500).sort((a,b)=>Math.hypot(a.x-menace.x,a.y-menace.y)-Math.hypot(b.x-menace.x,b.y-menace.y))[0]
  let bout=champion?{a:champion,b:menace}:null
  if(!bout)for(const a of rivals)for(const b of rivals)if(a.id<b.id){const d=Math.hypot(a.x-b.x,a.y-b.y);if(d<7500&&d>700&&(!bout||d<bout.d))bout={a,b,d}}
  // Halfway, but never right on top of the player.
  function meet(){
   const {a,b}=bout,pals=!champion&&kin(a,b);let u=(a.x+b.x)/2,v=(a.y+b.y)/2
   // The player watches from the side, never between them.
   const w=Math.atan2(b.y-a.y,b.x-a.x),off=(u-x)*-Math.sin(w)+(v-y)*Math.cos(w),keep=pals?700:1250,push=Math.max(0,keep-Math.abs(off))*(off||Math.cos(s.yaw)*Math.cos(w)-Math.sin(s.yaw)*Math.sin(w)<0?off<0?-1:1:1)
   u-=push*Math.sin(w);v+=push*Math.cos(w)
   ask(a,'duel',[u,v,Math.random()+pals],b.id);return true
  }
  const ship=canFly(),eye=ship?pilot():[x,y,camera.z],ground=ship?eye:[x,y,m.terrainLevel(x,y)],afield=!away&&(s.walk||ship||s.rover)
  if(!away)for(const o of [...near,...buried])if(o.mover&&o.hp)o.mover.wish?.(o,t,{x,y,ship,eye,ground},G)
  // A Titan on its way doesn't walk into the one this player rides: it stops
  // before it, eye to eye, for as long as that one is in its way. Struck by it, it answers in kind.
  const walks=o=>pacing(o,t,whereabouts(o,t))>.01&&!(busy(o,t)&&(o.errand.steps||o.errand.foe===driven.id))
  const done=o=>busy(o,t)&&o.errand.foe===driven.id&&o.errand.ready&&(steady(o,t)>o.errand.end-3||steady(o,t)>o.errand.ready+.6&&Math.abs(Math.hypot(o.x-driven.x,o.y-driven.y)/closest(o,driven)-1)>.12)
  function face(o){
   if(!able(o)||!walks(o)&&!done(o))return null
   const [u,v]=around(o,driven.x,driven.y,0);if(Math.hypot(u,v)*o.k>=1.6*closest(o,driven)||u<=0||Math.abs(v)>=1.1*u)return null
   ask(o,'hunt',[driven.x,driven.y,m.terrainLevel(driven.x,driven.y)],driven.id);return true
  }
  function fight(o){
   const q=o.rival;if(q?.id!==driven.id||t>q.until)return null
   if(locked(o,t)||t<(o.spent||0)||walks(o))return true
   const last=lastBlow(o);if(last&&t<last.t+moveKinds[last.kind].end+.5)return true
   const to=chest(driven),at=around(o,...to),far=Math.hypot(at[0],at[1])*o.k,r=Math.random();if(far>5000*o.k)return null
   if(far>1.16*closest(o,driven)||Math.abs(Math.atan2(at[1],at[0]))>.5){if(!(busy(o,t)&&o.errand.kind==='hunt'&&!o.errand.leaving&&steady(o,t)<(o.errand.ready??o.errand.arrive)+1)){o.spent=t+1;ask(o,'hunt',[driven.x,driven.y,m.terrainLevel(driven.x,driven.y)],driven.id)}}
   else if(ask(o,r<.6?'punch':r<.82?'hook':'slam',to,driven.id))o.spent=t+3+2.5*r
   return true
  }
  // After this player, who shot at it.
  function chase(o){
   const last=lastBlow(o)
   if(locked(o,t)||last&&t<last.t+moveKinds[last.kind].end+.4)return true
   const at=around(o,...eye),far=Math.hypot(at[0],at[1]),off=Math.abs(Math.atan2(at[1],at[0])),r=Math.random()
   if(ship){
    // Within its arms it swats. It walks after one that stays low.
    if(far<560&&far>60&&at[2]>150&&at[2]<1290&&off<1.5)ask(o,'swat',lead(eye))
    else if(far>=560&&o.d<4200&&at[2]<1700&&!o.air&&!(busy(o,t)&&!o.errand.leaving&&steady(o,t)<o.errand.arrive))ask(o,'hunt',[x,y,m.terrainLevel(x,y)])
    return true
   }
   if(present(o,t)){
    if(steady(o,t)<o.errand.arrive+.3)return true
    if(far<285&&off<1.7){ask(o,'stomp',ground);return true}
    if(far>=230&&far<620&&off<1.05){ask(o,far<330?r<.5?'stomp':'hammer':r<.45?'hammer':r<.7?'both':'sweep',ground);return true}
   }
   const going=busy(o,t)&&!o.errand.leaving&&steady(o,t)<o.errand.arrive&&o.errand.kind==='hunt'&&Math.hypot(o.errand.target[0]-x,o.errand.target[1]-y)<190*o.k
   if(!going&&!o.air&&o.d<reach+300)ask(o,'hunt',ground)
   return true
  }
  // Once it has had a good look at you it may lay its hand down for you.
  function offer(o){
   if(o.palm)return true
   if(!s.walk||s.climb||s.wings||trail.rifle||!o.condition[3]||t-o.met>=240||t-(o.given??-1e9)<=150||rivals.length>1||o.d>=1100*o.k||
     !(busy(o,t)?o.errand.kind==='look'&&present(o,t)&&steady(o,t)>o.errand.end-5:t-o.met<130)||(s.v||0)>=14||t-(o.sought??-1e9)<=2.5)return null
   o.sought=t;const way=stand(o,t,x,y);if(way==null)return null
   ask(o,'offer',[x,y,way]);return true
  }
  for(const o of near){
   if(!o.hp||o.mover)continue
   const looking=busy(o,t)&&o.errand.kind==='look'&&!o.errand.leaving&&Math.hypot(o.errand.target[0]-x,o.errand.target[1]-y)<2500*o.k,angry=o.prey===pilotId&&t<o.wrath&&!sorts[o.kind].gentle&&!small(o)
   const calm=afield&&!driven&&!held()&&!angry&&!(small(o)&&(ship||o.d>75))&&!(t<o.wrath||ship||o.air||locked(o,t))
   // One whose speed somebody is trying out keeps going.
   const idle=!busy(o,t)&&!o.gear&&t-(o.given??-1e9)>=60
   const pal=afield&&!held()&&friend(o)&&!o.gear&&o!==driven&&able(o)&&!ship&&settled(o,3)&&(looking&&o.errand.deep===0||!busy(o,t)&&o.d>(driven?1900:1300)*o.k&&t-o.met>(driven?20:40))
   const told=o!==driven&&able(o)&&!driven&&typeof urges!=='undefined'&&!(typeof room!=='undefined'&&room)&&urges.top('titan '+o.id)
   // Where it was sent it looks around as well, but not at you.
   const looks=looking&&!told
   const type=mindOf(o.kind),want=(name,drive,need,act)=>({name,type,seed:o.id,drive,need,act})
   const list=o===driven?[]:bout&&o===bout.b?[want('Face its rival','defend',1,()=>true)]:[
    bout&&o===bout.a&&want(champion?'Stand up for you':'Settle whose land this is','defend',1,meet),
    !bout&&afield&&driven&&!driven.mover&&want('Stand its ground','defend',1,()=>face(o)??(small(o)?null:fight(o))),
    !bout&&angry&&afield&&!driven&&!held()&&want('Come after you','defend',1,()=>chase(o)),
    told&&{name:urges.wants('titan '+o.id)[0]?.name,weight:told.rank,act:()=>obey(o,told,t)},
    pal&&want('Come along with you','company',.8,()=>{if(!busy(o,t))ask(o,'look',ground,driven?2:1);return true}),
    calm&&want('Offer its hand','company',.9,()=>offer(o)),
    // It has seen you. It comes over, or a small one just stops.
    looks?want('Look at you','look',.9,()=>true):
     calm&&idle&&settled(o,3)&&o.d<(small(o)?26:2300*o.k)&&rivals.length<2&&want('Look at you','look',(t-o.met)/(small(o)?360:640),()=>{ask(o,'look',ground);return true})]
   // Its round of the country is what it does when nothing matters more.
   list.push(want(o===driven?'Carry its rider':'Walk its round','rest',0,()=>true))
   decide.pick(o,list)
  }
 }
 // A game or the engine wants it somewhere: it goes there and stays a while.
 function obey(o,told,t){
  const p=urges.place(told,{x:o.x,y:o.y,home:{x:o.homeX,y:o.homeY}});if(!p)return null
  if(busy(o,t))return o.errand.kind==='look'||null
  // Here already, or told to wait: it stops and looks ahead.
  const near=told.to.stay||Math.hypot(p.x-o.x,p.y-o.y)<700*o.k,u=near?o.x+500*o.k*Math.cos(o.yaw):p.x,v=near?o.y+500*o.k*Math.sin(o.yaw):p.y
  G.ask(o,'look',[u,v,m.terrainLevel(u,v)]);return true
 }
 // A little ahead of a ship, where it will be when the hand arrives.
 function lead(eye,wait=moveKinds.swat.hit){
  const v=s.v||0,u=Math.min(260+400*+(wait<2.95),v*wait)
  return [eye[0]+Math.sin(s.yaw)*u,eye[1]+Math.cos(s.yaw)*u,eye[2]]
 }
 // How far this blow is from somebody, and how wide a ring marks it.
 function blowAt(o,a,who){
  const k=o.k,d=Math.hypot(who[0]-a.to[0],who[1]-a.to[1])
  if(a.foe)return {gap:Infinity,ring:0}
  if(a.kind==='swat')return {gap:Math.max(0,Math.hypot(d,who[2]-a.to[2])-85*k),ring:0}
  if(a.kind==='sweep'){
   // Everything at that distance from it, on the ground, in front.
   const at=around(o,...who),to=around(o,...a.to),off=Math.abs(wrap(Math.atan2(at[1],at[0])-Math.atan2(to[1],to[0])))
   const band=Math.abs(Math.hypot(at[0],at[1])-Math.max(230,Math.hypot(to[0],to[1])))*k
   return {gap:off<1.15?Math.max(0,band-52*k,(who[2]-m.terrainLevel(who[0],who[1])-60*k)):Infinity,ring:52*k}
  }
  const r=(a.kind==='both'?74:a.kind==='stomp'?82:56)*k
  return {gap:Math.max(0,d-r,who[2]-m.terrainLevel(who[0],who[1])-45*k),ring:r}
 }
 function hurt(gap,amount,type,name=type){
  if(gap>0||amount<=0||held()||driven||watching||globalThis.livingClock?.away)return
  if(s.walk)trail.blast(amount,name)
  else if(s.body===(globalThis.groundId||0)&&!s.homing&&!s.trip)flightDeck.hit(s,amount,type)
 }
 // How hard each kind of blow is, next to a hook.
 const weights={jab:.45,cross:.85,dig:.75,shove:.8,upper:1.2,slam:1.25,kick:1.1}
 // The moment a blow lands: the ground jumps, dust rolls, the sound follows.
 function blows(o,t,x,y){
  if(!(t>o.tick)||t-o.tick>1.2||!o.hp)return
  for(const a of o.moves){
   const k=moveKinds[a.kind]
   const now=u=>a.t+u*k.pace>o.tick&&a.t+u*k.pace<=t
   if(a.kind==='roar'&&now(.8)||a.kind==='stare'&&now(a.lead>0?2.1:3.3))voice(o,x,y,o.d,1.5)
   if(a.kind==='fall'&&now(1.35)){
    // Knees and hands come down with the weight of a hill.
    const cs=Math.cos(o.yaw),sn=Math.sin(o.yaw)
    for(const [f,l] of [[330,245],[330,-245],[120,0]])burst(o,t,[o.x+o.k*(f*cs-l*sn),o.y+o.k*(f*sn+l*cs)],95,false,x,y,f<200?1.35:0)
   }
   if(a.kind==='sweep'&&!a.foe){
    // The hand passes the player when its bearing does.
    const u=(t-a.t)/slow
    if(u>2.7&&u<4.8&&!a.done){
     const at=around(o,x,y,o.z),to=around(o,...a.to),way=Math.atan2(to[1],to[0])+a.side*mix(1.15,-1.15,smooth(2.7,4.7,u))
     if(a.side*(way-Math.atan2(at[1],at[0]))<=0||u>4.7){a.done=true;hurt(blowAt(o,a,s.walk?[x,y,camera.z]:pilot()).gap-1,52,'TITAN HAND','Titan’s hand')}
     if(!a.heard){a.heard=true;footfall(o,x,y,o.d,1.1)}
    }
    if(u>2.8&&u<4.6&&t-(a.dust||0)>.28){
     a.dust=t;const to=around(o,...a.to),way=Math.atan2(to[1],to[0])+a.side*mix(1.15,-1.15,smooth(2.7,4.7,u)),r=Math.max(230,Math.hypot(to[0],to[1]))*o.k
     const u0=o.x+r*Math.cos(o.yaw+way),v0=o.y+r*Math.sin(o.yaw+way);slams.push({t,x:u0,y:v0,z:m.terrainLevel(u0,v0),a:o.yaw+way,r:34*o.k,k:.6*o.k})
    }
    continue
   }
   if(!k.hit||!(a.t+k.hit>o.tick&&a.t+k.hit<=t)||t-a.t-k.hit>1.2)continue
   if(a.foe){
    // Stone against stone, high in the air. Pieces rain down. A blow that
    // was dodged only stirs the air.
    const d=Math.hypot(a.to[0]-x,a.to[1]-y),missed=a.safe&&a.safe!=='cover',power=(weights[a.kind]||1)*(a.final?1.5:a.big?1.25:1)*(a.safe?.55:1),foe=actors.get(a.foe)
    if(missed){if(outdoors()&&d<4000)tone(horizon(d,x,y,o),150,52,.5,.10/Math.sqrt(1+d/900),.16,'triangle');continue}
    slams.push({t,x:a.to[0],y:a.to[1],z:a.to[2],a:o.yaw,r:44*o.k,k:power*o.k,air:true});if(slams.length>18)slams.shift()
    // Battered ones smoke for a while: every blow adds, a minute clears it.
    if(foe){const was=foe.sore?.(t)||0,now=Math.min(1,was+.22*power);foe.sore=u=>now*Math.max(0,1-(u-t)/60)}
    if(foe?.rig&&power>1)for(const leg of foe.rig.legs){leg.dust=t;leg.power=.8}
    shake(t,d,.95*power*smooth(6500,250,d));footfall({kind:foe?.kind??o.kind,x:a.to[0],y:a.to[1]},x,y,d,1.35*power)
    if(power>.7)globalThis.shockwave?.add({x:a.to[0],y:a.to[1],r:26*power*o.k,burst:a.to[2]-m.terrainLevel(a.to[0],a.to[1])})
    continue
   }
   const {gap,ring}=blowAt(o,a,s.walk?[x,y,camera.z]:pilot())
   if(a.kind==='swat'){
    if(gap<=0){hurt(0,58,'TITAN HAND','Titan’s hand');shake(t,0,1)}
    continue
   }
   burst(o,t,a.to,ring,a.kind==='stomp',x,y,a.kind==='both'?1.5:1.2)
   const name=a.kind==='stomp'?'Titan’s foot':'Titan’s fist'
   if(gap<=0)hurt(0,s.walk?a.kind==='both'?92:74:80,'TITAN FIST',name)
   // The ground throws you even when the fist itself misses.
   else if(gap<62*o.k)hurt(0,Math.round(s.walk?30*(1-gap/(62*o.k))+4:0),'SHOCK',name+' · shock')
  }
 }
 function burst(o,t,[u,v],r,foot,x,y,power){
  const z=m.terrainLevel(u,v),d=Math.hypot(u-x,v-y)
  slams.push({t,x:u,y:v,z,a:o.yaw,r,k:o.k})
  if(slams.length>18)slams.shift()
  if(!small(o)){if(foot)m.giantStep(u,v,o.yaw,o.k,1);else m.pressDown?.(u,v,r)} // what stood there lies flat
  if(!power)return
  shake(t,d,power*smooth(5200,120,d));footfall({kind:o.kind,x:u,y:v},x,y,d,1.25*power)
  globalThis.shockwave?.add({x:u,y:v,r:20*power*o.k})
 }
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
 // --- Its open hand ------------------------------------------------------
 // Now and then a Titan kneels, lays its right hand on the ground and rests its
 // fingers in front of somebody. Whoever walks up them is lifted, looked at,
 // carried along for a while and set down again. `o.palm` holds the times of
 // all that, so that everybody sees the same hand:
 //  lower, rise, off  when it starts down, up, and back to its side, empty
 //  rose              when it last lifted somebody
 //  next              when it will look for a place to set them down
 //  tip, bed          where the fingertips lie, and the lie of the land there
 const LOWER=9,RISE=15,GAZE=14,CARRY=72,OFFER=48,WAIT=34
 // The middle fingertip on the hand, how much steeper than the ground the
 // fingers slope, and where a Titan on its knee can lay them.
 const tip=[236,-24],ramp=.21,layAt=[[560,650],[-300,-20]],easy=[612,-170]
 const since=(from,length,t)=>from==null||t<=from?0:smooth(from,from+length,t)
 const held=()=>s.climb&&!s.climb.mount?s.climb:null
 // Height of the open hand itself over the plane of its palm: every pad, joint
 // and claw as drawn (source/titan-floor.h). Below -900 there is no hand.
 const under=(o,a,b)=>{const i=near.indexOf(o);return i<0||!m.handGround?-1000:m.handGround(i,a,b)}
 // The axes of the hand: along the fingers, to the Titan's left and up.
 function frameOf(ahead,side){
  const n=Math.hypot(1,ahead),X=[1/n,0,ahead/n],l=Math.hypot(ahead,side,1),Z=[-ahead/l,-side/l,1/l]
  return [X,[Z[1]*X[2]-Z[2]*X[1],Z[2]*X[0]-Z[0]*X[2],Z[0]*X[1]-Z[1]*X[0]],Z]
 }
 // The ground a hand would lie on: dry, and as good as flat under the fingers.
 function bedAt(x,y,yaw,k){
  const cs=Math.cos(yaw),sn=Math.sin(yaw)
  const at=(a,b)=>{const u=x+k*(a*cs-b*sn),v=y+k*(a*sn+b*cs);return m.waterDepth(u,v)>.15?NaN:m.terrainLevel(u,v)}
  const z=at(0,0),ahead=(z-at(-290,0))/(290*k),side=(at(-120,90)-at(-120,-90))/(180*k)
  if(!(Math.abs(ahead)<.36&&Math.abs(side)<.30))return null
  for(const a of [-290,-200,-110,-50,0])for(const b of [-90,-45,0,45,90])
   if(!(Math.abs(at(a,b)-z-k*(a*ahead+b*side))<k*(9-.12*a)))return null
  return {z,ahead,side}
 }
 // Where the hand is: the middle of the palm around the actor, how far the arm
 // is out, how far the hand lies on the ground (`rest`) and its slopes.
 function handPose(o,t){
  const q=o.palm;if(!q||t<q.lower&&q.rose==null)return null
  const away=since(q.off,5,t),rest=since(q.lower,LOWER,t)*(1-since(q.rise,RISE,t))*(1-away)
  const w=(q.rose==null?since(q.lower,2.6,t):1)*(1-since(q.off+2,4,t))
  const {shoulder,headX,headZ}=bodiesOf[o.kind],bob=(o.row?.[10]||0)*.47+(o.level?.lift||0),face=[Math.max(372,headX+216),-150,headZ-120+bob],carry=[245,-Math.max(330,shoulder[1]+118),shoulder[2]+32+bob],hang=[250,-330,shoulder[2]*.62]
  const air=q.rose==null?hang:face.map((v,i)=>mix(v,carry[i],since(q.rose+RISE+GAZE,9,t)))
  let p=air,ahead=0,side=0
  if(rest>0){
   ahead=(q.bed.ahead-ramp)*rest;side=q.bed.side*rest
   const [X,Y,Z]=frameOf(q.bed.ahead-ramp,q.bed.side),at=around(o,...q.tip,q.bed.z+.12),up=under(o,...tip)
   const lie=at.map((v,i)=>v-X[i]*tip[0]-Y[i]*tip[1]-Z[i]*(up>-900?up:20))
   // On its way it swings out around the face that is bent over it.
   const wide=Math.sin(Math.PI*rest)**2
   p=air.map((v,i)=>mix(v,lie[i],rest)+[120,-90,0][i]*wide)
  }
  return {p,w,rest,ahead,side}
 }
 // A hand that carries somebody is held steady: the arm takes up what the body
 // does with every step and over every hill. Its height follows the body's
 // slowly, as far as the arm reaches. `lift` is what lies between the two.
 const ARM=110,EVEN=.75
 function hold(o,t,z){
  if(!o.palm){o.level=null;return}
  const a=o.level??={z,v:0,t,lift:0},dt=t-a.t
  if(!(dt>=0&&dt<3))Object.assign(a,{z,v:0})
  else if(dt>0){const gap=a.z-z,pull=a.v+EVEN*gap,fade=Math.exp(-EVEN*dt);a.z=z+(gap+pull*dt)*fade;a.v=(a.v-EVEN*pull*dt)*fade}
  a.t=t;a.lift=ARM*Math.tanh((a.z-z)/ARM)
 }
 // A place on that hand, `up` over the plane of the palm, in the world.
 function handSpot(o,t,a,b,up){
  const h=handPose(o,t),[X,Y,Z]=frameOf(h.ahead,h.side),cs=Math.cos(o.yaw),sn=Math.sin(o.yaw)
  const [x,y,z]=h.p.map((v,i)=>v+X[i]*a+Y[i]*b+Z[i]*up)
  return [o.x+o.k*(x*cs-y*sn),o.y+o.k*(x*sn+y*cs),o.z+o.k*z]
 }
 // And back: how far along, across and above the hand a point in the world is.
 function onHand(o,h,x,y,z){
  const d=around(o,x,y,z).map((v,i)=>v-h.p[i])
  return frameOf(h.ahead,h.side).map(n=>n[0]*d[0]+n[1]*d[1]+n[2]*d[2])
 }
 // Somebody's place around a Titan that stands at `at`, and where it would lay
 // its fingertips: a few steps in front of them, if its arm gets there.
 const gapTo=o=>Math.min(14/o.k,45)
 function tipFor(o,at,x,y){
  const cs=Math.cos(at.b),sn=Math.sin(at.b),dx=(x-at.x)/o.k,dy=(y-at.y)/o.k,a=dx*cs+dy*sn,b=dy*cs-dx*sn
  const [u,v]=[a-gapTo(o),b].map((n,i)=>Math.max(layAt[i][0],Math.min(layAt[i][1],n)))
  return {a,b,off:Math.hypot(a-gapTo(o)-u,b-v),tip:[at.x+o.k*(u*cs-v*sn),at.y+o.k*(u*sn+v*cs)]}
 }
 const placed=(o,x,y,b)=>({x:x-o.k*((easy[0]+gapTo(o))*Math.cos(b)-easy[1]*Math.sin(b)),y:y-o.k*((easy[0]+gapTo(o))*Math.sin(b)+easy[1]*Math.cos(b)),b})
 // Which way it has to stand to lay its hand before somebody: 9 for where its
 // next steps end anyway, a heading if it has to walk, null for nowhere here.
 function stand(o,t,x,y){
  const here=halting(o,t),q=tipFor(o,here,x,y)
  if(q.a>q.off&&q.off<(small(o)?420:130)&&bedAt(...q.tip,here.b,o.k))return 9
  if(small(o))return null
  let best=null,least=Infinity
  for(const b of arc){
   const at=placed(o,x,y,b),far=Math.hypot(at.x-here.x,at.y-here.y)+500*o.k*Math.abs(wrap(b-here.b))
   if(far<least&&bedAt(...tipFor(o,at,x,y).tip,b,o.k)){least=far;best=b}
  }
  return best
 }
 // The nearest good place within reach of its arm from where it stops, for
 // somebody who would sooner walk a little than wait for it to come around.
 function within(o,t,x,y){
  const at=halting(o,t),cs=Math.cos(at.b),sn=Math.sin(at.b);let best=null,least=Infinity
  for(let u=layAt[0][0];u<=layAt[0][1];u+=30)for(let v=layAt[1][0];v<=layAt[1][1];v+=40){
   const spot=(a,b)=>[at.x+o.k*(a*cs-b*sn),at.y+o.k*(a*sn+b*cs)],tip=spot(u,v),d=Math.hypot(tip[0]-x,tip[1]-y)
   if(d<least&&bedAt(...tip,at.b,o.k)){least=d;best=spot(u+gapTo(o),v)}
  }
  return best
 }
 function offer(o,t,x,y,way,event){
  if(!o.condition[3]||o.air||locked(o,t)||t<o.wrath)return
  setOff(o,t,way===9?null:[(q=>[q.x,q.y,q.b])(placed(o,x,y,way))],{kind:'offer',hold:LOWER+OFFER+4,who:event.author,target:[x,y,m.terrainLevel(x,y)]})
  const p=o.errand,at=p.place(p.to),q=tipFor(o,at,x,y),lower=t+p.arrive-p.start
  o.given=o.met=lower+LOWER+OFFER
  o.palm={lower,rise:Infinity,off:lower+LOWER+OFFER,rose:null,next:Infinity,tip:q.tip,bed:bedAt(...q.tip,at.b,o.k)||{z:m.terrainLevel(...q.tip),ahead:0,side:0}}
  if(event.age<3&&event.mine&&p.arrive-p.start>6)notify(o.name+' is coming over to you')
 }
 // Somebody walked up its fingers. Up they go.
 liveWorld.on(7,(a,event)=>{
  const o=a&&actors.get(a[1]),q=o?.palm,t=event?.time
  if(!o?.hp||!q||q.rise<Infinity||t<q.lower+LOWER-.5||t>q.off+.5)return
  befriend(o,event)
  q.rise=q.rose=t;q.off=Infinity;q.next=t+RISE+GAZE+CARRY;o.given=o.met=q.next
  const p=o.errand;if(busy(o,t)&&!p.back){p.who=event.author;p.end=steady(o,t)+RISE+GAZE}
  if(event.age<3&&camera)voice(o,camera.x,camera.y,o.d||500,.5)
 })
 // What the hands around do by themselves, and who steps on or off.
 function hands(t){
  for(const o of near){
   const q=o.palm;if(!q)continue
   if(!o.hp||t>q.off+6.5){o.palm=null;continue}
   // Time to set them down: at the first good place, wherever that is.
   while(t>=q.next){
    const at=q.next,stop=halting(o,at),cs=Math.cos(stop.b),sn=Math.sin(stop.b)
    const spot=[stop.x+o.k*(easy[0]*cs-easy[1]*sn),stop.y+o.k*(easy[0]*sn+easy[1]*cs)],bed=aloft(o,distance(o,at))?null:bedAt(...spot,stop.b,o.k)
    if(!bed){q.next+=4;continue}
    const p=setOff(o,at,null,{kind:'offer',hold:LOWER+WAIT+4}),lower=at+p.arrive-p.start
    Object.assign(q,{lower,rise:Infinity,off:lower+LOWER+WAIT,next:Infinity,tip:spot,bed});o.given=o.met=q.off
    if(held()?.id===o.id&&t-at<3)notify(o.name+' is setting you down')
   }
   if(t>=q.lower+LOWER-.9&&q.lowered!==q.lower){
    // Its weight goes into the ground, softly.
    q.lowered=q.lower
    if(t<q.lower+LOWER+1&&camera){
     const d=Math.hypot(q.tip[0]-camera.x,q.tip[1]-camera.y)
     shake(t,d,small(o)?.05*smooth(60,5,d):.34*smooth(1600,60,d));footfall({kind:o.kind,x:q.tip[0],y:q.tip[1]},camera.x,camera.y,d,small(o)?.12:.5)
     slams.push({t,x:q.tip[0]-120*o.k*Math.cos(o.yaw),y:q.tip[1]-120*o.k*Math.sin(o.yaw),z:q.bed.z,a:o.yaw,r:90*o.k,k:.5*o.k})
     if(!held()&&s.walk&&d<400*Math.max(o.k,.15)&&t<q.off)notify(o.name+' holds out its hand · Walk up its fingers')
    }
   }
   if(q.rose!=null&&q.shed!==q.rise&&t>q.rise+1.5&&t<q.rise+3){
    // Earth and grass still fall from its fingers on the way up.
    q.shed=q.rise;const [x,y,z]=handSpot(o,t,70,0,-20);slams.push({t,x,y,z,a:o.yaw,r:80*o.k,k:.4*o.k,air:true})
   }
   step(o,q,t)
  }
 }
 // The hand is solid ground: walk onto it, land on it, or bump into its side.
 let free0=null,let0=null // whose hand somebody just let go of: it doesn't catch them again
 function step(o,q,t){
  if(!s.walk||s.climb||s.rover||s.riding||s.trip||s.swim||s.exitHop||(s.body||0)!==(globalThis.groundId||0))return
  if(let0?.id===o.id&&t-let0.t<2.5&&t>=let0.t)return
  const h=handPose(o,t);if(!h||h.w<.98)return
  const [x,y]=alpine.local(s),feet=alpine.height(s)+(s.jump||0),[a,b,c]=onHand(o,h,x,y,feet),skin=under(o,a,b)
  const was=free0?.id===o.id&&t-free0.t<.5?free0:null,over=(c-skin)*o.k,down=h.rest>.97
  free0=null
  // Beside the hand, or where its fingertips are still in the earth.
  if(skin<-900||down&&feet-over<=m.terrainLevel(x,y)+.02){free0={id:o.id,x,y,t,over:null};return}
  // A step down is walked, everything higher is in the air.
  if(over>(s.jump>.2||s.wings?.35:1.3)){free0={id:o.id,x,y,t,over};return}
  if(!(was?.over>0)){
   if(!down||t>q.off)return
   // From the ground a step up of a good meter. Its sides are walls.
   if(over<-1.4&&was)return place(was.x,was.y)
  }
  s.climb={id:o.id,a,b,floor:skin,up:0,rise:0,yaw:o.yaw,since:t,stay:0,low:0}
  s.wings=s.gliding=s.falling=false;s.jump=s.jv=s.skid=0;s.feet=feet-over
 }
 function dismount(fall=true){
  if(!held())return
  const h=s.feet
  s.climb=null;s.feet=undefined;s.east=s.north=s.v=s.jv=0
  s.jump=Math.max(0,(h||0)-alpine.height(s));if(!fall&&s.jump<1.6)s.jump=0;s.falling=s.jump>0
 }
 const pace=o=>small(o)?.12/o.k:1
 // One step on the hand. A rise up to the shoulder of a joint can be walked,
 // so can a groove with more hand behind it. Up to a rim, but not over it, unless
 // the ground is right there (`near`): a jump leaves, or letting go.
 function stroll(o,r,da,db,beside){
  const d=Math.hypot(da,db);if(!d)return
  const here=under(o,r.a,r.b),open=(u,v)=>{
   const e=Math.hypot(u,v);if(e<1e-9)return false
   if(beside(r.a+u,r.b+v))return true
   const at=q=>under(o,r.a+u/e*q,r.b+v/e*q),next=at(Math.max(e,3))
   if(at(e)<-900)return false
   if(here<-900)return true
   // From down in the web between two fingers there is always a way up.
   if(next>here+11&&here>-26)return false
   if(next>here-5.4)return true
   // Right up to the edge, where it starts to fall away.
   const toe=at(Math.max(e,.7/o.k));if(toe>here-.9)return true
   for(let q=5;q<=15;q+=2.5)if(at(q)>here-6)return next>here-16
   // A plate that lies lower, but flat, is a step down and not the rim.
   const low=at(6);return next>here-11&&low>here-11&&Math.abs(low-next)<.8&&Math.abs(at(9)-low)<.8
  }
  const steps=Math.ceil(d/2),u=da/steps,v=db/steps
  for(let i=0;i<steps;i++){
   if(open(u,v)){r.a+=u;r.b+=v;continue}
   // Along the rim instead of over it.
   let done=false
   for(const turn of [.5,-.5,1,-1,1.35,-1.35]){
    const c=Math.cos(turn),n=Math.sin(turn),p=(u*c-v*n)*c,q=(u*n+v*c)*c
    if(open(p,q)){r.a+=p;r.b+=q;done=true;break}
   }
   if(!done)return
  }
 }
 // The highest skin around a place on the hand. What lies within `full` metres
 // counts whole, farther places up to `reach` less and less, and a wall not at all.
 function crest(o,a,b,skin,full,reach){
  let top=skin
  for(let r=full;;r=Math.min(reach,r+.3)){
   for(let i=0;i<8;i++){
    const c=under(o,a+r/o.k*Math.cos(i*Math.PI/4),b+r/o.k*Math.sin(i*Math.PI/4))-1.4*(r-full)/o.k
    if(c>top&&c<skin+1.3/o.k)top=c
   }
   if(r>=reach-1e-6)return top
  }
 }
 function ride(dt,input){
  const r=held(),o=r&&actors.get(r.id),t=liveWorld.now()
  if(!r)return false
  if(r.road&&o)return roam(o,r,t,dt,input)
  if(!o?.hp||!o.palm||(s.body||0)!==(globalThis.groundId||0)){dismount();return false}
  pose(o,t)
  const h=handPose(o,t),q=o.palm;if(!h||h.w<.98){dismount(false);return false}
  s.yaw+=wrap(r.yaw-o.yaw)+(input.look||0)*dt*2;r.yaw=o.yaw
  s.tilt=Math.max(-1.49,Math.min(1.49,(s.tilt||0)+(input.vertical||0)*dt*1.7))
  crouchStep(s,dt,input)
  const f=input.forward||0,l=input.side||0,n=Math.max(1,Math.hypot(l,f)),angle=s.yaw+o.yaw
  const v=(f*Math.sin(angle)+l*Math.cos(angle))/n,w=(f*Math.cos(angle)-l*Math.sin(angle))/n
  const [X,Y,Z]=frameOf(h.ahead,h.side),// The same walk and run as on the ground, in the hand's own measure.
   speed=(small(o)?input.boost?5.2:s.ducking?.5:1.1:s.ducking?1.6:input.boost?(input.quick?16:11)*(input.runBoost||1):3.2)/o.k,was=[r.a,r.b],down=h.rest>.97
  const spot=(a,b,c)=>handSpot(o,t,a,b,c),level=(a,b,c)=>{const [x,y,z]=spot(a,b,c);return m.terrainLevel(x,y)-z}
  const beside=(a,b)=>{if(!down)return false;const c=under(o,a,b);return level(a,b,Math.max(c,(r.floor??0)-1.2/o.k))>-.2}
  if(r.up>0||r.rise>0){
   // In the air over the hand, and past its rim if it carries that far.
   r.a+=dt*speed*v;r.b+=dt*speed*w;r.rise-=gravityHere()/o.k*dt;r.up+=r.rise*dt
   const skin=under(o,r.a,r.b)
   if(skin<-900||skin<r.floor-14){
    const at=spot(r.a,r.b,r.floor+Math.max(0,r.up));place(at[0],at[1]);s.feet=at[2];s.v=Math.hypot(v,w)*speed*o.k;dismount();return false
   }
   r.up+=r.floor-skin;r.floor=skin
   if(r.up<=0){r.up=r.rise=0}
  }else{
   // Behind the palm the wrist goes on into the arm.
   if(v<-.25&&r.a<-24&&(r.a<-62||under(o,r.a-4,r.b)<-900||under(o,r.a-4,r.b)<under(o,r.a,r.b)-4)&&board(o,r,t))return roam(o,r,t,dt,input)
   stroll(o,r,dt*speed*v,dt*speed*w,beside)
   // Knees take the edge off a joint. Going up they never sink into it.
   const skin=under(o,r.a,r.b)
   if(skin>-900){
    // Never in the skin, always on it: as high as the highest place under
    // either boot. A rise ahead lifts the body before it gets there, so it goes
    // over a joint in one soft line, and it comes down softly behind it.
    const foot=crest(o,r.a,r.b,skin,.2,.2),way=crest(o,r.a,r.b,skin,.2,mix(.3,1.1,smooth(.5,6,s.v||0)))
    r.floor=r.floor==null?foot:Math.max(foot,mix(r.floor,way,1-Math.exp(-dt*(way>r.floor?15:9))))
   }
   // Off the fingertips and onto the grass.
   if(down&&(skin<-900||level(r.a,r.b,skin)>.02)){
    const at=spot(r.a,r.b,r.floor);place(at[0],at[1]);s.feet=m.terrainLevel(at[0],at[1]);dismount(false);free0={id:o.id,x:at[0],y:at[1],t,over:null};return false
   }
  }
  // Boots go as fast as it gets on, so a rim doesn't leave it running in place.
  s.v=dt>0?Math.min(speed,Math.hypot(r.a-was[0],r.b-was[1])/dt)*o.k:0;s.stride+=footCadence(s)*dt
  const at=spot(r.a,r.b,r.floor+r.up);place(at[0],at[1]);s.feet=at[2]+(small(o)?.02:.05)
  // Standing in the palm, or lingering anywhere on the hand, is a yes. After a
  // ride there is time to get off first.
  if(down&&q.rise===Infinity&&t<q.off-.6){
   if(r.since<q.lower&&t<q.lower+LOWER+17)r.stay=0
   else r.stay+=dt*(r.a<96?1:.16)
   if(r.stay>1.3&&t-(r.asked??-1e9)>4){r.asked=t;liveWorld.post([7,o.id]);notify('Walk up its arm to its head · Edge to drop down · Crouch and '+o.name+' sets you down')}
  }
  // Someone who sits down in its hand wants to go back to the ground.
  r.low=s.ducking?r.low+dt:0
  if(r.low>1.2&&q.next<Infinity&&t>q.rose+RISE&&t<q.next-1&&t-(r.begged??-1e9)>6){r.begged=t;liveWorld.post([14,o.id,9,at[0],at[1],0,0])}
  return true
 }
 // --- On its body --------------------------------------------------------
 // From the wrist a way leads over the arm and the shoulder, up the neck and
 // onto the head. `u` is how far along it somebody is, `turn` how far around the
 // limb from its top, and `far` how far out from its middle. All three hold
 // while the limb moves, and the skin underfoot is the one that is drawn.
 const ROAD=8,wide=1.15,cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unitOf=a=>{const n=Math.hypot(...a)||1;return a.map(v=>v/n)}
 const roadOf=o=>{const i=near.indexOf(o),at=i<0||!m.titanRoad||small(o)?0:m.titanRoad(i);return at?raised(o,i,new Float32Array(m.memory.buffer,at,60).slice()):null}
 // Its points lie deep inside. Moved out to the skin they make a line that can
 // be walked around the hollow between shoulder and neck. How far that is
 // belongs to a kind, so it is measured once: `depths`, a row for each point.
 const depths=[],DEEP=60
 function raised(o,i,road){
  const deep=depths[o.kind]??=(()=>{
   const list=Array.from({length:10},(_,j)=>{const p=road.subarray(6*j,6*j+3),d=road.subarray(6*j+3,6*j+6);return Math.max(-20,Math.min(190,m.titanProbe(i,...p.map((v,n)=>v-DEEP*d[n]),...d,300,+(j<4))-DEEP))})
   return list.map((v,j)=>(2*v+(list[j-1]??v)+(list[j+1]??v))/4)
  })()
  for(let j=0;j<10;j++)for(let n=0;n<3;n++)road[6*j+n]+=road[6*j+3+n]*deep[j]
  road.deep=deep;return road
 }
 // A smooth curve through those points: where, which way it goes on, and which
 // way is out of the limb and to its side.
 function along(road,u){
  u=Math.max(0,Math.min(ROAD-1e-6,u));const j=Math.floor(u),w=u-j,at=i=>road.subarray(6*i,6*i+6)
  const b=at(j+1),a=j?at(j).map((v,i)=>(v+b[i])/2):at(0),c=j<ROAD-1?at(j+2).map((v,i)=>(v+b[i])/2):at(j+2)
  const p=a.map((v,i)=>v*(1-w)*(1-w)+2*b[i]*w*(1-w)+c[i]*w*w),T=unitOf([0,1,2].map(i=>(b[i]-a[i])*(1-w)+(c[i]-b[i])*w)),d=dot(T,p.subarray(3,6))
  const N=unitOf([0,1,2].map(i=>p[3+i]-T[i]*d)),deep=road.deep,r=DEEP+(j?(deep[j]+deep[j+1])/2:deep[0])*(1-w)*(1-w)+2*deep[j+1]*w*(1-w)+(j<ROAD-1?(deep[j+1]+deep[j+2])/2:deep[j+2])*w*w
  return {p:[0,1,2].map(i=>p[i]-N[i]*r),T,N,B:cross(T,N)}
 }
 const SEEN=52,LEDGE=40 // how far around them the skin is looked at, and the deepest step down
 const outward=(q,turn)=>{const c=Math.cos(turn),n=Math.sin(turn);return q.N.map((v,i)=>v*c+q.B[i]*n)}
 const spotOn=(road,u,turn,far)=>{const q=along(road,u),d=outward(q,turn);return q.p.map((v,i)=>v+d[i]*far)}
 // How far out its skin is there, or -1 where nothing is within reach.
 const skinAt=(road,u,turn,limit)=>{const q=along(road,u),d=outward(q,turn);return m.titanRay(...q.p,...d,limit)}
 const gather=(o,r,p)=>m.titanSkin(near.indexOf(o),...p,SEEN,+(r.u<3.2))
 const probe=(o,road,r)=>{const q=along(road,r.u);return m.titanProbe(near.indexOf(o),...q.p,...outward(q,r.turn),420,+(r.u<3.2))}
 let cut={} // the skin last gathered: for whom, when, where, and how the way lay
 // Step onto that way from the place somebody is at.
 function board(o,r,t){
  const road=roadOf(o);if(!road)return false
  const [x,y]=alpine.local(s),p=around(o,x,y,s.feet);let u=0,least=Infinity
  for(let i=0;i<=80;i++){const q=along(road,i*.025),d=p.map((v,j)=>v-q.p[j]),off=Math.abs(dot(d,q.T));if(off<least){least=off;u=i*.025}}
  const q=along(road,u),d=p.map((v,i)=>v-q.p[i]),turn=Math.max(-wide,Math.min(wide,Math.atan2(dot(d,q.B),dot(d,q.N)))),far=Math.hypot(...d)
  // With the hand on the ground the arm may leave it too steeply.
  if(Math.hypot(...spotOn(road,u,turn,far).map((v,i)=>v-p[i]))>10)return false
  Object.assign(r,{road:true,u,turn,far,up:0,rise:0,sink:0,asked:t})
  // Whoever goes up its arm wants to come along.
  if(o.palm?.rise===Infinity&&t<o.palm.off-.6)liveWorld.post([7,o.id])
  return true
 }
 // Up here: on top of the head, for whoever lets go of the reins.
 function perch(o){
  if(!o.hp||small(o)||o.mover||!near.includes(o)||!m.titanRoad)return false
  s.climb={id:o.id,road:true,u:7.93,turn:0,far:null,up:0,rise:0,sink:0,yaw:o.yaw,since:liveWorld.now(),stay:0,low:0}
  s.wings=s.gliding=s.falling=false;s.jump=s.jv=s.skid=0;s.yaw=Math.PI/2-o.yaw;s.tilt=.1;return true
 }
 // A way to go, laid onto the limb. Where it is steep, toward it is up and away
 // from it is down. How much further along and around `length` metres of it are.
 function laid(road,r,q,D,go,length){
  const into=dot(go,D),rise=[-D[2]*D[0],-D[2]*D[1],1-D[2]*D[2]],tall=Math.hypot(...rise),e=.02
  let want=go.map((v,i)=>v-D[i]*into-(tall>1e-3?rise[i]*into:0));const n=Math.hypot(...want)||1;want=want.map(x=>x/n*length)
  const a=spotOn(road,r.u-e,r.turn,r.far),b=spotOn(road,r.u+e,r.turn,r.far),gap=Math.min(e,ROAD-r.u)+Math.min(e,r.u),U=b.map((x,i)=>(x-a[i])/gap)
  // Inside a sharp bend, places farther out come in the opposite order. On is still on.
  const back=dot(U,q.T);if(back<30)for(const i of [0,1,2])U[i]+=q.T[i]*(Math.abs(back)+30-back)
  const c=Math.cos(r.turn),z=Math.sin(r.turn),V=q.B.map((x,i)=>r.far*(x*c-q.N[i]*z)),A=Math.max(900,dot(U,U)),C=Math.max(400,dot(V,V)),K=dot(U,V),P=dot(want,U),Q=dot(want,V),det=Math.max(.2*A*C,A*C-K*K)
  return {du:(P*C-Q*K)/det,dw:(Q*A-P*K)/det,size:Math.sqrt(A/C)}
 }
 // How high its skin lies a few metres beside whoever walks on it.
 function beside(o,r,x,y){
  const road=cut.of===r&&cut.road,[u,v,z]=r.plane,l=Math.hypot(x-u,y-v);if(!road||l<.05)return z
  const cs=Math.cos(o.yaw),sn=Math.sin(o.yaw),go=[((x-u)*cs+(y-v)*sn)/l,((y-v)*cs-(x-u)*sn)/l,0],q=along(road,r.u),{du,dw}=laid(road,r,q,outward(q,r.turn),go,Math.min(l/o.k,30))
  const w=Math.max(0,Math.min(ROAD-.01,r.u+du)),turn=Math.max(-1.4,Math.min(1.4,r.turn+dw)),far=skinAt(road,w,turn,r.far+SEEN)
  return far<0?z-Math.max(-60,Math.min(60,(x-u)*r.plane[3]+(y-v)*r.plane[4])):z+(spotOn(road,w,turn,far)[2]-spotOn(road,r.u,r.turn,r.far)[2])*o.k
 }
 function roam(o,r,t,dt,input){
  const i=near.indexOf(o);if(!o.hp||i<0||(s.body||0)!==(globalThis.groundId||0)){dismount();return false}
  pose(o,t);stance(o,i,t);const road=roadOf(o);if(!road){dismount();return false}
  s.yaw+=wrap(r.yaw-o.yaw)+(input.look||0)*dt*2;r.yaw=o.yaw
  s.tilt=Math.max(-1.49,Math.min(1.49,(s.tilt||0)+(input.vertical||0)*dt*1.7));crouchStep(s,dt,input)
  const f=input.forward||0,l=input.side||0,n=Math.max(1,Math.hypot(l,f)),angle=s.yaw+o.yaw
  const go=[(f*Math.sin(angle)+l*Math.cos(angle))/n,(f*Math.cos(angle)-l*Math.sin(angle))/n,0],push=Math.hypot(...go)
  const pace=(s.ducking?1.6:input.boost?(input.quick?16:11)*(input.runBoost||1):3.2)/o.k
  const low=o.condition[3]?0:4.2;r.u=Math.max(low,r.u);const was=[r.u,r.turn]
  if(r.far==null)r.far=Math.max(40,probe(o,road,r))
  const spot=spotOn(road,r.u,r.turn,r.far)
  // A limb keeps its shape as it swings, so the skin gathered a moment ago still
  // serves, measured from where the limb was then.
  if(!(cut.of===r&&t-cut.t<.12&&t>=cut.t&&Math.hypot(...spotOn(cut.road,r.u,r.turn,r.far).map((v,j)=>v-cut.at[j]))<20)){cut={of:r,road,at:spot,t};gather(o,r,spot)}
  const map=cut.road
  let moved=0,q=along(road,r.u),D=outward(q,r.turn)
  if(push>.05){
   const v=pace*push*mix(.6,1,smooth(.25,.8,D[2])),{du,dw,size}=laid(road,r,q,D,go,v*dt)
   const here=skinAt(map,r.u,r.turn,r.far+SEEN),floor=here<0?r.far:here,step=1.1/o.k
   let u,turn,next=-1
   // Straight on, or along the edge of a drop instead of over it.
   for(const a of [0,.5,-.5,1,-1,1.35,-1.35]){
    const c=Math.cos(a),n=Math.sin(a);u=Math.max(low,Math.min(ROAD-.02,r.u+(du*c-dw*n/size)*c));turn=Math.max(-wide,Math.min(wide,r.turn+(dw*c+du*n*size)*c))
    next=skinAt(map,u,turn,r.far+SEEN);if(next>=Math.min(floor,r.far)-LEDGE||D[2]<.6)break
    next=-1
   }
   // A step up is walked. Whatever is higher is climbed first.
   if(next<0){if(D[2]<.6){r.u=u;r.turn=turn;moved=v*dt*o.k}}
   else if(next<r.far+step||r.up>next-r.far){r.u=u;r.turn=turn;moved=v*dt*o.k}
   else{const up=Math.min(next-r.far,dt*(input.boost?9:3.6)/o.k);r.far+=up;moved=up*o.k;r.hang=next}
   // Back over the wrist, onto the palm.
   if(r.u<.05&&u<=was[0]&&o.palm&&handPose(o,t)?.w>=.98&&unboard(o,r,t,spot))return ride(0,input)
  }
  q=along(road,r.u);D=outward(q,r.turn)
  let skin=skinAt(map,r.u,r.turn,r.far+SEEN)
  // Lost sight of it below an overhang: look farther.
  if(skin<0)skin=probe(o,road,r)
  const climbing=r.hang>0&&push>.05&&skin<r.far;r.hang=0
  if(r.up>0||r.rise>0){
   r.rise-=gravityHere()/o.k*dt;r.up+=r.rise*dt;if(skin>=0){r.up+=r.far-skin;r.far=skin}
   if(r.up<=0)r.up=r.rise=0
  }else if(!climbing){
   const to=skin<0?r.far:skin
   // Down a ledge it goes as fast as anybody lets themselves slide.
   if(to<r.far-1/o.k){r.sink=Math.min(26/o.k,r.sink+gravityHere()/o.k*dt);r.far=Math.max(to,r.far-r.sink*dt)}
   else{r.sink=0;const up=mix(r.far,to,1-Math.exp(-dt*(to>r.far?15:9)));r.far=to-r.far>3/o.k?Math.min(up,r.far+30/o.k*dt):Math.max(to-.05/o.k,up)}
  }
  // On a wall the body hangs in front of it, clear of whatever bulges out above.
  let clear=0;const steep=smooth(.75,.3,D[2])
  if(steep){const up=1.9/o.k,over=spotOn(road,r.u,r.turn,r.far),e=.02,b=spotOn(road,r.u+e,r.turn,r.far),g=(b[2]-over[2])/Math.min(e,ROAD-r.u);if(g>20){const h=skinAt(map,Math.min(ROAD-.01,r.u+up/g),r.turn,r.far+SEEN);if(h>0)clear=Math.max(0,h-r.far)}clear=steep*(clear+.45/o.k)}
  r.clear=mix(r.clear||0,clear,1-Math.exp(-dt*6))
  const at=q.p.map((v,i)=>v+D[i]*(r.far+r.up+r.clear)),cs=Math.cos(o.yaw),sn=Math.sin(o.yaw)
  place(o.x+o.k*(at[0]*cs-at[1]*sn),o.y+o.k*(at[0]*sn+at[1]*cs));s.feet=o.z+o.k*at[2]+.05
  s.v=dt>0?Math.min(pace*o.k,moved/dt):0;s.stride+=footCadence(s)*dt
  r.plane=[...alpine.local(s),s.feet,(D[0]*cs-D[1]*sn)/Math.max(.35,D[2]),(D[0]*sn+D[1]*cs)/Math.max(.35,D[2])]
  if(r.u>7.2&&!r.crowned){r.crowned=true;notify(o.name+"'s head · "+(typeof pad!=='undefined'&&pad.using?pad.legend('Y'):typeof mobileDisplay!=='undefined'&&mobileDisplay?'Tap Drive':'Y')+' to be '+o.name)}
  return true
 }
 function unboard(o,r,t,spot){
  const cs=Math.cos(o.yaw),sn=Math.sin(o.yaw),h=handPose(o,t),[a,b,c]=onHand(o,h,o.x+o.k*(spot[0]*cs-spot[1]*sn),o.y+o.k*(spot[0]*sn+spot[1]*cs),o.z+o.k*spot[2])
  // The nearest place on the palm. One that is a leap away waits for a better moment.
  let best=null,least=9
  for(let u=-70;u<=20;u+=3)for(let v=-60;v<=60;v+=4){const z=under(o,u,v),d=Math.hypot(u-a,v-b,z-c);if(z>-900&&d<least){least=d;best=[u,v,z]}}
  if(!best)return false
  Object.assign(r,{road:false,a:best[0],b:best[1],floor:best[2],up:0,rise:0});return true
 }
 // Off it from up here, clear of its shoulders and on the suit's own wings.
 function leap(){
  const r=held(),o=r&&actors.get(r.id);if(!o)return
  const p=r.plane;dismount();if(p){const n=Math.hypot(p[3],p[4]);s.jump+=4;if(n>.2)place(p[0]+5*p[3]/n,p[1]+5*p[4]/n)}
  if(s.jump>60)Object.assign(s,{wings:true,falling:false,gliding:false,landLatch:false,jv:6})
 }
 function spring(){const r=held(),o=r&&actors.get(r.id);if(r?.road&&o&&r.plane&&Math.hypot(r.plane[3],r.plane[4])>1.6)return leap();if(o&&!r.up&&!r.rise){s.ducking=false;r.rise=jumpSpeed*(small(o)?1:1.6)/o.k}}
 // The way off for somebody within a few steps of the edge: the direction in
 // which the hand ends, nearest to where they look. Null further in.
 function edge(o,r){
  let best=null,least=9;const look=s.yaw+o.yaw,far=6/o.k
  for(let i=0;i<16;i++){
   const a=i*TAU/16,u=Math.sin(a),v=Math.cos(a),off=Math.abs(wrap(a-look))
   if(off<least&&off<1.3&&under(o,r.a+far*u,r.b+far*v)<Math.max(-900,(r.floor??0)-9)){least=off;best=[u,v]}
  }
  return best
 }
 // Let go: over the edge and down.
 function drop(){
  const r=held(),o=r&&actors.get(r.id),way=o&&edge(o,r),h=way&&handPose(o,liveWorld.now());if(!h)return
  let far=6/o.k;while(far<60&&under(o,r.a+far*way[0],r.b+far*way[1])>-900)far+=2/o.k
  const at=handSpot(o,liveWorld.now(),r.a+(far+3/o.k)*way[0],r.b+(far+3/o.k)*way[1],r.floor??0);place(at[0],at[1]);s.feet=at[2];dismount();let0={id:o.id,t:liveWorld.now()}
 }
 // Back to the ground by the hand it came up with.
 function settleDown(){
  const r=held(),o=r&&actors.get(r.id),q=o?.palm,t=liveWorld.now();if(!q)return
  if(!(q.next<Infinity&&t>q.rose+RISE&&t<q.next-1)||t-(r.begged??-1e9)<=6)return notify(o.name+' needs a moment')
  const at=handSpot(o,t,r.a,r.b,r.floor??0);r.begged=t;liveWorld.post([14,o.id,9,at[0],at[1],0,0]);notify(o.name+' will set you down')
 }
 function wayDown(o){
  const r=held();if(r?.road)return {label:'Jump off',do:leap}
  const h=r&&handPose(o,liveWorld.now());if(!h||h.rest>.4||o.palm.rose==null)return null
  return edge(o,r)?{label:'Drop down',do:drop}:o.palm.next<Infinity?{label:'Set me down',do:settleDown}:null
 }
 function interact(key){
  const r=held()
  if(r&&['KeyG','KeyU','KeyJ'].includes(key)){notify('Get off '+(actors.get(r.id)?.name||'the Titan')+' first');return true}
  if(!canFly())return false
  if(key==='Digit5'){locate();return true}
  if(key==='KeyF'){fire();return true}
  return false
 }
 cannon.onclick=()=>fire()
 handlers.F2=()=>summon()
 handlers.Beacon=()=>summon(2)
 handlers.Bellwether=()=>summon(3)
 for(const row of sorts.slice(titanKinds.LEGS))if(row)handlers[row.name]=()=>summon(sorts.indexOf(row))
 handlers.Digit5=()=>{if(canFly())locate()}
 function equip(i,prior){
  if(i===4){
   if(trail.chase)notify('Pet chase · X or click to shoot · hold C to aim')
   else if(prior===4)locate()
   else if(!globalThis.games?.active)notify('Longshot · 5 to locate · hold C or right click to aim · Aim at the glowing jewel')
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
  // The player's own hands keep the player's time, however fast the world goes.
  const own=s.time
  if(own-fireAt<(ship?1.2:trail.chase?.52:reload)||own<stunned)return
  fireAt=own;boltStage=0
  if(!ship){globalThis.instruments?.shot();globalThis.marksman?.recoil()}
  if(!ship&&typeof trailSound==='function')trailSound('rifle')
  else {play(ship?92:184,.48,.28);play(910,.088,.11)}
  if(ship){airgun=true;volley=own}
  // A limb on the ground is one more thing in the way of a round.
  const pick=m.scopePick(),hit=Math.abs(pick)>near.length?0:pick,o=hit?near[Math.abs(hit)-1]:target()
  const {x,y,z}=camera
  trail.reportShot?.(x,y,z,ship)
  if(!ship)globalThis.signals?.report('shot',{by:'player',at:[x,y,z]})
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
   const part=m.scopePart(),name=things.bodies[planOf(o)][part].name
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
  layer.classList.toggle('sighting',!!(on&&scope))
  layer.hidden=true;alert.hidden=cannon.hidden=true
  if(p.body!==(globalThis.groundId||0)||p.h>=ceiling)return
  sight=p.h<3600?sightAt(p.h):nearby;watching=!!p.godSurvey;populate(x,y,t);smoulder(t,x,y)
  if(watching)return
  if(aimNext&&near.some(o=>o.id===aimNext)){locate(aimNext);aimNext=undefined}
  const victim=!s.walk?pilot():[x,y,c[21]+p.h]
  if(!ship||!near.some(quarry))airgun=false
  if(ship&&!panel&&near.some(quarry)){
   layer.hidden=cannon.hidden=$('findGiant').hidden=false
   cannon.textContent=s.time-fireAt<1.2?'Charging':'Fire · F'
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
  let warning=Infinity,danger=false,kind=''
  for(const o of near){
   const w=o.hp&&o.mover?.warning?.(o,t,victim,G);if(!w)continue
   if(w.ring&&w.eta>0&&c[253]<20)stones.set([w.ring[0],w.ring[1],w.ring[2],w.ring[0],w.ring[1],w.ring[2],0,0,w.ring[3],-w.eta,0,o.k],16*c[253]++)
   if(w.eta>0&&w.eta<warning&&w.gap<w.near){warning=w.eta;danger=w.gap<=0;kind=w.kind}
  }
  for(const o of near)for(const a of o.moves){
   const k=moveKinds[a.kind]
   if(!a.to||!k.label||!o.hp)continue
   const eta=a.t+k.hit-t
   if(eta< -3)continue
   const {gap,ring}=blowAt(o,a,victim)
   if(ring&&eta>0&&c[253]<20)stones.set([...a.to,...a.to,0,0,ring,-eta,0,o.k],16*c[253]++)
   if(eta>0&&eta<warning&&gap<260*o.k){warning=eta;danger=gap<18*o.k;kind=k.label}
  }
  for(let i=slams.length-1;i>=0;i--){
   const q=slams[i],since=t-q.t
   if(since>13||since<0){slams.splice(i,1);continue}
   if(c[253]<27)stones.set([q.x,q.y,q.z,q.x,q.y,q.z,0,q.a,q.r,since,q.air?-1:0,q.k],16*c[253]++)
  }
  // Whoever steers it knows where its own fists fall.
  if(Number.isFinite(warning)&&!driven){
   alert.hidden=false;alert.classList.toggle('clear',!danger)
   alert.textContent=(danger?kind+'  ·  MOVE!':'OUTSIDE IMPACT')+'  '+warning.toFixed(1)+' s'
  }
  if(!on)return
  const o=target(),own=s.time,wait=Math.max(stunned-own,(trail.chase?.52:reload)-(own-fireAt))
  c[249]=smooth(.25,0,own-fireAt)
  c[250]=Math.min(1,Math.max(0,(own-fireAt)/(trail.chase?.52:reload)))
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
   const age=s.time-volley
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
  const age=s.time-fireAt,progress=age/(trail.chase?.52:reload)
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
  if(s.time-fireAt<.18){ctx.fillStyle='rgba(255,204,116,'+(.4*smooth(.18,0,s.time-fireAt))+')';ctx.fillRect(-W,-H,2*W,2*H)}
  ctx.restore()
 }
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
 function hide(){huntView(false);layer.hidden=alert.hidden=cannon.hidden=plate.hidden=true;camera=null;releaseAim()}
 // The cloud and haze they stand in, for the soft sprites of puffs.js.
 function airs(p,w,h,light){
  if(!camera||!p.basis||p.h>=ceiling||p.mirror&&!p.godSurvey)return null
  // Without the volume pass the smoke is made of the same soft banks.
  const smoke=smokes.length&&!alpine.blastVolumes?titanAir.smoke(p,w,h,smokes,camera):null
  if(!near.length||p.body)return smoke
  const [e=1,n=.3]=globalThis.atmosphere?.wind?.(near[0].x,near[0].y)||[],wind=Math.hypot(e,n)>.2?[e,n]:[1,.3]
  const loose=titanAir.dust(p,w,h,slams,near,camera,last,{wind,light})
  const banks=globalThis.eventWatch?.held('clouds')?null:titanAir.layer(p,w,h,near.filter(o=>!o.mover||o.mover.clouds),camera,last,{hidden:haze,wet:sat(c[4]),wind,light})
  const all=[smoke,loose,banks].filter(Boolean);return all.length?all.flat():null
 }
 // --- On the globe -------------------------------------------------------
 // From high up the ground is no longer drawn, so each Titan in sight is drawn
 // by itself (titanApart in giants.h) and keeps its picture for a few frames.
 // Always at its true size: one that is only a speck fades away. From `whole`
 // metres up nothing else asks for them.
 const whole=8200,nearby=11500,crowd=6,aloof=new Map(),homes=new Map()
 // How much of one shows, by the part of the view it fills, and how far off
 // the last of it is gone.
 const speck=.011,distinct=.022,farthest=fov=>Math.min(150000,1300/(speck*fov))
 // The same coast that the globe shows, a point every 20 km.
 let coast,effort=0
 const dry=(x,y)=>{const u=Math.floor((HOME_LON+x/(R*Math.cos(HOME_LAT))+Math.PI)/TAU*2048)&2047,v=Math.max(0,Math.min(1023,Math.floor((.5-(HOME_LAT+y/R)/Math.PI)*1024)));return coast[v*2048+u]>128}
 // The Titan that lives in this cell of the map, if any does. undefined while
 // there are too many cells to look at in one go.
 function resident(u,v){
  const id=(5000+u)*10001+5000+v,kind=wildKind(id)
  if(kind==null||!dry(6500*u,6500*v))return null
  const fits=sorts[kind]?.mover?.home;if(!fits)return id
  if(!homes.has(id)){if(++effort>6)return;homes.set(id,fits(6500*u,6500*v,G))}
  return homes.get(id)?id:null
 }
 const east=(lat,lon)=>[-Math.sin(lon),Math.cos(lon),0],north=(lat,lon)=>[-Math.sin(lat)*Math.cos(lon),-Math.sin(lat)*Math.sin(lon),Math.cos(lat)],away=(lat,lon)=>[Math.cos(lat)*Math.cos(lon),Math.cos(lat)*Math.sin(lon),Math.sin(lat)]
 let chosenAt=-1e9,candidates=[]
 // Which ones to show from here, then the picture of a few of them anew.
 // `keep(id,corners)` takes a picture: metres around its feet. Returns where
 // each one stands: `turn` puts its corners in front of the camera, and `at`
 // is its place there.
 function afar(p,x,y,ratio,keep,drop){
  const light=typeof mobileDisplay!=='undefined'&&mobileDisplay,now=performance.now(),t=liveWorld.now(),h=p.h,ground=c[21]
  const horizon=q=>Math.sqrt(Math.max(0,q)*(2*R+Math.max(0,q))),reach=Math.min(horizon(h)+horizon(1300),farthest(p.fov))
  coast??=alpine.coast()
  if(coast&&(now-chosenAt>250||now<chosenAt)){
   chosenAt=now;effort=0;candidates=[]
   if(homes.size>5000)homes.clear()
   const side=6500,c0=Math.max(.12,Math.cos(p.lat)/Math.cos(HOME_LAT)),n=h<reach?Math.ceil(reach/side)+1:-1,m0=Math.ceil(n/c0),u0=Math.round(x/side),v0=Math.round(y/side),round=TAU*R*Math.cos(HOME_LAT),left=(-Math.PI-HOME_LON)*R*Math.cos(HOME_LAT)
   for(let i=-m0;i<=m0;i++)for(let j=-n;j<=n;j++){
    if((i*c0)**2+j*j>n*n||Math.abs((v0+j)*side/R+HOME_LAT)>1.45)continue
    // The chart ends at the date line and goes on at its other side.
    let u=u0+i;if(u*side<left)u+=Math.round(round/side);else if(u*side>left+round)u-=Math.round(round/side)
    const id=resident(u,v0+j);if(id!=null)candidates.push(id);else if(id===undefined)chosenAt=now-200
   }
   for(const [id,o] of actors)if((o.born>=0||busy(o,t))&&!small(o)&&!candidates.includes(id))candidates.push(id)
  }
  const E=east(p.lat,p.lon),N=north(p.lat,p.lon),U=away(p.lat,p.lon),b=p.basis,axes=b.map(q=>[0,1,2].map(i=>q[0]*E[i]+q[1]*N[i]+q[2]*U[i]))
  // Where a place on the chart is in front of the camera, `up` metres over
  // the ball of the globe.
  // On foot and in the suit the ground is drawn without squeezing the chart
  // towards the poles, so there it has to be where the ground shows it too.
  const squeeze=Math.max(.175,Math.cos(p.lat))/Math.cos(HOME_LAT),spread=mix(alpine.chartScale(p)/squeeze,1,smooth(whole,12000,h))
  function place(X,Y,up){
   const lat=HOME_LAT+Y/R,lon=HOME_LON+(x+(X-x)*spread)/(R*Math.cos(HOME_LAT)),u=away(lat,lon),v=u.map((q,i)=>q*(R+up)-U[i]*(R+h))
   return {lat,lon,v,at:axes.map(a=>dot(a,v)),d:Math.hypot(...v)}
  }
  const hx=p.fov/2*ratio,hy=p.fov/2,seen=[]
  for(const id of candidates){
   // Those close by are drawn with the ground they stand on.
   if(h<3600&&near.some(o=>o.id===id))continue
   const o=actor(id),q=place(o.homeX,o.homeY,0),r=(o.born>=0?9000:3000)+1500
   if(!o.hp&&t-o.dead>=falling)continue
   if(q.at[2]<-r||Math.abs(q.at[0])>q.at[2]*hx+2*r||Math.abs(q.at[1])>q.at[2]*hy+2*r)continue
   if(q.d>reach)continue
   seen.push([o.born>=0?0:q.d,o])
  }
  seen.sort((a,b)=>a[0]-b[0]);seen.length=Math.min(light?crowd/2:crowd,seen.length)
  for(const q of aloof.values())q.wanted=false
  for(const [,o] of seen){let q=aloof.get(o.id);if(!q)aloof.set(o.id,q={shown:+near.includes(o),made:-1e9});q.o=o;q.wanted=true}
  const step=Math.min(.1,Math.max(0,(now-(afar.last||now))/1000));afar.last=now
  for(const [id,q] of aloof){
   q.shown=Math.max(0,Math.min(1,q.shown+(q.wanted?step/.7:-step/.4)))
   if(!q.wanted&&(!q.shown||h<3600&&near.includes(q.o))){aloof.delete(id);drop(id)}
  }
  const order=[...aloof.values()].filter(q=>q.wanted).sort((a,b)=>a.made-b.made)
  const from=performance.now(),lamps=c.slice(171,179),sun=[0,1,2].map(i=>p.sun[0]*E[i]+p.sun[1]*N[i]+p.sun[2]*U[i])
  for(const q of order){
   const o=q.o
   if(!near.includes(o)){const w=whereabouts(o,t);o.d=Math.hypot(x-w.x,y-w.y);o.contact=false;pose(o,t);if(!o.mover)o.tick=t}
   q.made=now;q.hidden=!!o.hidden
   const floor=m.terrainLevel(o.x,o.y)
   q.x=o.x;q.y=o.y;q.floor=floor;q.lift=o.z-floor
   if(!q.hidden){
    // The sun stands elsewhere in the sky over there.
    const i=11,w=place(q.x,q.y,0),e=east(w.lat,w.lon),n=north(w.lat,w.lon),u=away(w.lat,w.lon),v=w.v.map(a=>-a/w.d)
    ruins[i]=o.condition.reduce((bits,v,j)=>v?bits:bits|1<<j,0)
    lies.fill(0,i*6,i*6+6)
    if(o.mover){shapes.set(o.shape,i*96);bodies.set(o.row,i*16);palms[i*6+3]=0}else stance(o,i,t)
    const star=[dot(sun,e),dot(sun,n),dot(sun,u)],lamp=unit([star[0],star[1],Math.max(.11,star[2])])
    q.day=smooth(-.096,.122,star[2]);c.set([...star,q.day],171);c.set(lamp,176)
    const count=m.titanApart(i,dot(v,e),dot(v,n),dot(v,u),Math.max(2500,Math.min(nearby,w.d)))
    keep(o.id,new Uint8Array(m.memory.buffer,m.geometry()+16*m.titanApartFirst(),16*count))
   }
   if(performance.now()-from>(light?1:2))break
  }
  c.set(lamps,171)
  if(h>=ceiling)thin(t,[])
  const out=[]
  for(const [id,q] of aloof){
   if(q.x==null||q.hidden||!q.shown)continue
   const near0=place(q.x,q.y,0),land=mix(q.floor-ground,0,smooth(15000,60000,near0.d)),w=place(q.x,q.y,land+q.lift)
   const show=smooth(0,1,q.shown)*smooth(speck,distinct,1300/(w.d*p.fov));if(!show)continue
   const e=east(w.lat,w.lon),n=north(w.lat,w.lon),u=away(w.lat,w.lon)
   // The shade under it: a soft round one that the sun draws out.
   const low=place(q.x,q.y,land+40),wide=(q.o.mover?620:430)*q.o.k,star=[dot(sun,e),dot(sun,n)],flat=Math.hypot(...star)||1,high=Math.max(.22,dot(sun,u)),long=Math.min(2.6,flat/high),a=star[0]/flat,f=star[1]/flat,off=(q.o.mover?q.lift:0)*Math.min(2.6,1/high)
   const in3=(r,k)=>axes.map(A=>dot(A,[0,1,2].map(i=>e[i]*r+n[i]*k)))
   const shade={at:low.at.map((v,i)=>v-in3(a,f)[i]*(off*flat+wide*long*.8)),long:in3(-a*wide*(1+long*.8),-f*wide*(1+long*.8)),wide:in3(-f*wide,a*wide)}
   out.push({id,show,shade,at:w.at,d:w.d,day:q.day??1,turn:[e,n,u].flatMap(k=>axes.map(a=>dot(a,k)))})
  }
  return out
 }
 // --- At the reins -------------------------------------------------------
 // Close to one, or on its hand, a player can take its place: the stick or
 // the keys walk it, the look turns it, and its fists and feet strike where
 // the player looks. mounts.js holds the rider and asks for these.
 let driven=null
 const onIt=o=>held()?.id===o.id
 function hosts(){
  if(!m||s.trip||(s.body||0)!==(globalThis.groundId||0))return []
  const t=liveWorld.now()
  return near.filter(o=>o.hp&&!o.aloft&&(o.born<0||t-o.born>settle)&&o.d<(o.mover?.call??2600)*o.k+20&&(!o.mover||o.mover.host)).map(o=>{
   if(o.mover)return {id:o.id,name:o.name,x:o.x,y:o.y,z:o.z,...o.mover.host?.(o,t,G)}
   const on=onIt(o),far=!on&&o.d>520*o.k+20
   return {id:o.id,name:o.name,x:o.x,y:o.y,z:o.z,h:1240*o.k,r:330*o.k,reach:2300*o.k,on,far,
    ask:on?wayDown(o):small(o)||o.palm?null:far?{label:'Call it over',do:()=>beckon(o)}:o.condition[3]?{label:'Lift me up',do:()=>beckon(o,true)}:null}
  })
 }
 // It comes over to somebody who calls, or lays its hand down for them.
 function beckon(o,hand=false){
  const t=liveWorld.now(),[x,y]=alpine.local(s)
  if(t-(o.called??-1e9)<3)return
  if(t<o.wrath)return notify(o.name+' is angry with you')
  if(o.air||locked(o,t))return notify(o.name+' is busy')
  o.called=t
  if(!hand){
   notify(busy(o,t)?o.name+' is already on its way':'You call '+o.name)
   if(!busy(o,t))liveWorld.post([14,o.id,WANTS.indexOf('look'),x,y,m.terrainLevel(x,y),1])
   return
  }
  const spot=within(o,t,x,y),way=spot?9:stand(o,t,x,y)
  if(way==null)return notify('Its hand needs flat, dry ground · Step into the open')
  o.asked=t;liveWorld.post([14,o.id,WANTS.indexOf('offer'),...spot||[x,y],way,0]);notify(way===9?o.name+' kneels · Its hand comes down in front of it':o.name+' comes around to lay its hand down')
 }
 // On top of the head, behind the ruby.
 function seats(h){
  const o=actors.get(h.id);if(!o?.hp||!o.eye||!near.includes(o)&&!o.hidden)return []
  if(o.mover)return o.mover.seat?[o.mover.seat(o,G)]:[]
  const cs=Math.cos(o.yaw),sn=Math.sin(o.yaw),head={p:o.face.map((n,i)=>mix(n,o.eye[i],.7)),axes:[[cs,sn,0],[sn,-cs,0],[0,0,1]]}
  return [{name:'Crown',yaw:frames.course(head),at:frames.world(head,[-62*o.k,0,0])}]
 }
 function reins(h){
  const o=actors.get(h.id);if(!o)return null
  if(o.mover){
   const own=o.mover.reins?.(o,G);if(!own)return null
   driven=o;return {name:o.name,...own,off(){driven=null;own.off?.()}}
  }
  let sent=-1e9,way=null,go=0,asked=-1e9,struck=-1e9,rest=0,first=true,swing=0,pressed=tempo(o),held=false
  const t0=()=>liveWorld.now()
  const passenger=()=>{
   if(!o.palm||typeof peers==='undefined')return false
   const at=handSpot(o,t0(),0,0,0);return !!at&&[...peers.keys()].some(id=>{const w=whereIs(id);return w&&Math.hypot(w[0]-at[0],w[1]-at[1])<150*o.k})
  }
  const post=(done=false)=>{
   const w=whereabouts(o,t0()),turn=((way??w.b)%TAU+TAU)%TAU
   liveWorld.post([14,o.id,WANTS.indexOf('ride'),w.x,w.y,((w.e%2)+2)%2,(Math.round(turn/TAU*4096)&4095)+4096*Math.round(go/BEAT)+65536*+done+131072*+(first&&passenger())]);sent=t0();first=false
  }
  driven=o
  return {
   name:o.name,
   steer(dt,input){
    const t=t0(),by=ridden(o,t)
    if(!o.hp)return false
    if(by!=null&&by!==pilotId){notify(o.name+' already has a rider');return false}
    held||=by===pilotId
    const f=input.forward||0,l=input.side||0,push=Math.min(1,Math.hypot(f,l))
    // From behind, its own back would hide another Titan before it. The view
    // swings to their side and back again after; ahead stays ahead, and the
    // player can still look anywhere.
    const swung=swing;swing+=((s.third&&rivalBefore(o,1.5)?1.25:0)-swing)*(1-Math.exp(-Math.min(.3,dt)*1.6));s.yaw=wrap(s.yaw+swing-swung)
    // The way on the chart: ahead is where the player looks.
    let want=push>.15&&t>rest?Math.PI/2-(s.yaw-swing+Math.atan2(l,f)):null
    // Not into another one: the steps it is in still carry it on.
    if(want!=null){const e=halting(o,t);if(near.some(q=>{
     if(q===o||!q.hp||q.mover||small(q))return false
     const a=q.x-o.x,b=q.y-o.y,w=closest(o,q);return (Math.hypot(a,b)<1.04*w||Math.hypot(q.x-e.x,q.y-e.y)<.88*w)&&Math.cos(Math.atan2(b,a)-want)>.35&&Math.cos(Math.atan2(b,a)-o.yaw)>0
    }))want=null}
    const pace=want==null?0:(input.boost?SPUR:Math.round(mix(.06,cruise,push)/BEAT))*BEAT
    const off=want==null?0:way==null?9:Math.abs(wrap(want-way))
    const gap=t-sent
    const F=tempo(o),changed=F!==pressed;pressed=F
    if(by==null?gap>1.2:changed||pace!==go&&gap>.15||off>.06&&gap>.3||gap>REINS-5){
     if(want!=null)way=want
     go=pace;post()
    }
    return true
   },
   strike(kind){
    const t=t0(),last=lastBlow(o)
    if(ridden(o,t)!==pilotId||t-asked<.35||last&&t<last.t+moveKinds[last.kind].end-.3)return
    asked=t
    // With another Titan before it the same buttons box: fist, hook, both.
    const foe=kind==='stomp'?null:rivalBefore(o)
    if(foe)return liveWorld.post([14,o.id,WANTS.indexOf(kind==='hammer'?'punch':kind==='sweep'?'hook':'slam'),...chest(foe),foe.id])
    // Both feet stay down while one of them, or both fists, come down.
    if(kind!=='hammer'&&kind!=='sweep'){rest=t+5.6;if(go){go=0;post()}}
    liveWorld.post([14,o.id,WANTS.indexOf(kind),...aimed(o,kind,swing),0])
   },
   call(){voice(o,camera?.x??o.x,camera?.y??o.y,300,1.4)},
   off(){driven=null;go=0;if(o.hp&&ridden(o,t0())===pilotId)post(true)},
   // Whoever lets go stands on its head. Whoever never got the reins, because
   // somebody else has them, is back where they stood on it, or on the ground.
   perch(stood){
    if(held)return perch(o)
    if(stood?.id!==o.id||stood.mount)return false
    s.climb=stood;s.wings=s.gliding=s.falling=false;return true
   },
   // From between its eyes, or from behind its shoulders.
   lens(p,third,eye){
    const [x,y]=alpine.local(p),k=o.k,f=p.basis[2],cs=Math.cos(o.yaw),sn=Math.sin(o.yaw)
    if(!third)return [o.face[0]+118*k*cs-x,o.face[1]+118*k*sn-y,o.face[2]+20*k-eye]
    // Over the right shoulder, so that its own back is not in the way. With
    // another Titan before it, on the middle of the two, further off when the
    // screen is narrow.
    const two=smooth(0,1,swing/1.25),mid=two*480*k,x0=o.x+mid*cs,y0=o.y+mid*sn
    const far=mix(1850,1850*Math.max(1,Math.min(1.7,1.1*H/W)),two)*k*Math.max(.6,Math.min(1.7,(s.walkDistance||3.75)/3.75)),n=Math.hypot(f[0],f[1])||1,off=120*(1-two)*k
    const a=x0-far*f[0]+off*f[1]/n,b=y0-far*f[1]-off*f[0]/n
    let z=o.z+mix(610,680,two)*k-far*f[2]
    for(const u of [0,.3,.6])z=Math.max(z,m.terrainLevel(mix(a,x0,u),mix(b,y0,u))+45*k)
    return [a-x,b-y,z-eye]
   }
  }
 }
 // Another Titan right before it, close enough for its fists.
 function rivalBefore(o,slack=1.22){
  let best=null,least=Infinity
  for(const q of near)if(q!==o&&q.hp&&!small(q)&&(!q.mover||!q.hidden)){
   const d=Math.hypot(q.x-o.x,q.y-o.y)/(q.mover?700*o.k:closest(o,q)),off=Math.abs(wrap(Math.atan2(q.y-o.y,q.x-o.x)-o.yaw))
   if(d<slack&&off<.7&&d+off<least){least=d+off;best=q}
  }
  return best
 }
 // What it strikes: the ground the player looks at, as far as its arms go.
 function aimed(o,kind,swing=0){
  const a=Math.max(-1,Math.min(1,wrap(Math.PI/2-s.yaw+swing-o.yaw)))+o.yaw
  const down=Math.max(.05,s.tilt+.12),far=(kind==='stomp'?250:Math.max(300,Math.min(560,700-560*down)))*o.k
  const x=o.x+far*Math.cos(a),y=o.y+far*Math.sin(a);return [x,y,m.terrainLevel(x,y)]
 }
 // What a mover borrows from here. Everything in it means the same for all.
 const G={
  get m(){return m},get camera(){return camera},get now(){return liveWorld.now()},get me(){return pilotId},
  get driven(){return driven},get sun(){return c?.subarray(171,174)},falling,settle,WANTS,
  tempo:o=>tempo(o),terrain:(x,y)=>m.terrainLevel(x,y),wet:(x,y)=>m.waterDepth(x,y),
  local:q=>alpine.local(q||s),whereIs,pilot:()=>pilot(),canFly:()=>canFly(),notify:text=>notify(text),
  shake,tone,horizon,voice,hurt,sounds:()=>outdoors(),
  slam(a){slams.push(a);if(slams.length>18)slams.shift()},
  footfall:(o,x,y,d,power)=>footfall(o,x,y,d,power),
  // Something of it comes down on the ground at `at`: dust, a jolt, a thump.
  burst:(o,t,at,r,x,y,power)=>burst(o,t,at,r,false,x,y,power),
  // Post what it wants, at most one wish in three seconds.
  ask(o,want,at,other=0){const t=liveWorld.now();if(t-(o.asked??-1e9)<3)return false;o.asked=t;liveWorld.post([14,o.id,WANTS.indexOf(want),...at,other]);return true},
  post(o,want,at,other=0){liveWorld.post([14,o.id,WANTS.indexOf(want),...at,other])},
  keep(o,until){if(o.born>=0)o.stay=Math.max(o.stay||0,until)}
 }
 // The shadow of one of those: [x,y,z,r] of its middle, then of three ends.
 const shadow=i=>near[i]?.mover?.shadow?.(near[i])||null
 // How high the hand under the player is somewhere else.
 const palm=(x,y)=>{
  const r=held(),o=r&&actors.get(r.id);if(r?.road)return o&&r.plane?beside(o,r,x,y):-Infinity
  const h=o&&handPose(o,liveWorld.now());if(!h)return -Infinity
  const z=s.feet??0,[a,b,c]=onHand(o,h,x,y,z),skin=under(o,a,b);return skin<-900?-Infinity:z-(c-skin)*o.k
 }
 // For the Speeds control, creature-speeds.js: who is here, and how fast each
 // kind goes. A factor of 1 is as it was meant to be.
 const speeds={
  factor:kind=>tempos[kind]||1,
  hasten(kind,f){if(f===1)delete tempos[kind];else tempos[kind]=f},
  kinds:()=>sorts.map((row,kind)=>row&&{kind,name:row.name,walk:row.mover?null:cruise*strideOf,run:row.mover?null:cruise*strideOf*row.run}).filter(Boolean),
  list:()=>[...near,...buried].filter(o=>o.hp).map(o=>({id:o.id,kind:o.kind,name:o.name,x:o.x,y:o.y,z:o.z,d:o.d,tall:900*o.k,small:small(o),k:o.k,speed:o.going||0,driven:o===driven})),
  // Where one is right now, also outside the picture.
  find(id){const o=actors.get(id);if(!o)return null;const w=o.mover?o:whereabouts(o,liveWorld.now());return {x:w.x,y:w.y,yaw:o.yaw}}
 }
 // How high the player stands on the hand itself, wherever the hand goes.
 const footing=()=>{const r=held(),o=r&&!r.road&&actors.get(r.id);return o?o.k*((r.floor??0)+r.up):null}
 // How much of the way from the player's eyes to `off` its body leaves free, 0
 // to 1. For the lens behind somebody who walks over it.
 const clear=off=>{
  const r=held(),o=r?.road&&actors.get(r.id),far=Math.hypot(...off);if(!o||cut.of!==r||far<.1)return 1
  const [x,y]=alpine.local(s),z=(s.feet??0)+1.7,a=around(o,x,y,z),b=around(o,x+off[0],y+off[1],z+off[2]),d=b.map((v,i)=>v-a[i]),n=Math.hypot(...d)
  const hit=alpine.hydro().titanRay(...a,...d.map(v=>v/n),n+1);return hit<0?1:Math.min(1,Math.max(0,hit-1)/n)
 }
 return {frame,draw,attach,hide,equip,airs,demises,palm,footing,clear,hosts,seats,reins,ceiling,whole,farthest,afar,haze,lodge,lodger:id=>actors.get(id),power(step){return scope&&!!globalThis.marksman?.change(step)},tremor,fire,key,zoom,magnification,releaseAim,locate,summon,ride,spring,leave(){dismount()},speeds,interact,canFly,blast,shadow,stun(){stunned=s.time+5;releaseAim();for(const o of actors.values())if(o.prey===pilotId)o.prey=null},solids,loose}
})()
