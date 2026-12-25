// How the present moment feels, in a few plain numbers. Music listens to it,
// and anything else that should follow the mood may too. Each sense reads one
// part of the world and knows nothing about who asks.
//
//  danger  0 to 1, how much something threatens the player
//  pull    0 to 1, how close something great is, whether it threatens or not:
//          a Titan, a tornado, a wall of dust, a planet you are falling towards
//  hush    0 to 1, the held breath around a very large blast
//  after   0 to 1, the quiet minute when it is over
//  fuse    seconds until something very large strikes, once it is close
//  light   dawn, day, dusk or night, from the real height of the Sun. With
//          Always day on, mornings and evenings still count, nights do not
//  place   space, water (below the surface), deep (under rock), titan (one is
//          near), storm, snow, rain, sky (flying), town (by day) or open
//
// A game, a town or a creature adds its own with one line, for a few seconds
// at a time:  signals.report('mood',{from:'boss',danger:.8,seconds:3})
//
// It also notices when something big happens, and says so once, as the signal
// `drama`: {what, power 0 to 1, from}. `what` is omen (it is on its way), blow
// (it struck), arrival (something huge is here), turn (it goes against you)
// or over (you came through). Anything may report a drama of its own.
globalThis.moment=(()=>{
 const ramp=(a,b,v)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t)}
 const told=new Map(),lights=['dawn','day','dusk','night']
 // One strike, d metres away. Seconds follow the event's own clock.
 function strike(q,d){
  const reach=2500+20*q.r,near=ramp(2*reach,.5*reach,d)
  if(near<.05)return null
  if(q.kind===5)return {danger:.7*near*ramp(90,40,q.age)}
  if(q.kind===3)return {danger:near*(q.due?.45:.6*ramp(120,30,q.age))}
  if(q.kind!==1&&q.kind!==2)return null
  if(q.due===q.count){
   // It is coming. Its last seconds are counted, and the last three are empty.
   return {danger:.25*near,fuse:near>.2&&q.until<15?q.until:undefined,hush:near>.2?ramp(3.7,3.2,q.until):0}
  }
  // A shower keeps falling. There is no single breath to hold.
  if(q.due)return {danger:.7*near}
  // Light first, then nothing, then the sound. Leave its roar alone as well.
  const heard=d/343
  return {hush:near>.2?ramp(heard+12,heard+9,q.age):0,after:near*ramp(heard+80,heard+55,q.age)}
 }
 const within=(v,r)=>v!=null&&v<r
 const senses={
  // Any animal that hunts, guards or was provoked.
  beasts:w=>({danger:w.threat}),
  strikes:w=>w.strikes.map(([q,d])=>strike(q,d)),
  // Metres to the nearest of the giants. It fills the sky long before it is near.
  titan:w=>within(w.titan,2600)?{place:'titan',pull:.3+.7*ramp(2500,350,w.titan)}:null,
  // Fronts that met each other arrive after the blasts themselves.
  echoes:w=>w.echo?{hush:1}:null,
  funnel:w=>w.funnel==null?null:{danger:.2+.65*ramp(900,80,w.funnel),pull:.25+.75*ramp(2600,90,w.funnel),place:'storm'},
  // Metres until the wall of dust arrives. Negative once it has.
  dust:w=>w.dust==null?null:{danger:w.dust>0?.15+.4*ramp(700,30,w.dust):.3*ramp(-500,-60,w.dust),pull:.25+.6*ramp(2500,60,Math.abs(w.dust)),place:'storm'},
  weather:w=>w.rain>.45&&w.charge>.35?{place:'storm',pull:.25+.2*w.charge}:w.rain>.12?{place:w.frozen?'snow':'rain'}:null,
  quake:w=>w.quake?{danger:Math.min(.8,.25+.11*w.quake)}:null,
  fire:w=>({danger:.6*w.fire}),
  // The last seconds of any timed game.
  clock:w=>w.left>0&&w.left<15?{danger:.35+.3*ramp(15,2,w.left)}:null,
  // Where nothing else has a say. Houses keep the hour of the morning and
  // the evening, and are a place of their own only in the bright day.
  flight:w=>w.flying?{place:'sky',pull:.45*ramp(30,320,w.speed)}:null,
  // Between worlds. Only falling towards one counts, not circling it.
  approach:w=>w.approach?{pull:w.approach}:null,
  town:w=>within(w.town,260)&&(w.bright&&w.height<-.13||daytime(w.height,w.hour)==='day')?{place:'town'}:null
 }
 // Big things are the step from one look to the next. Each entry compares two
 // descriptions of the world and knows nothing about who hears of it.
 const turns={
  funnel:(was,is)=>within(is.funnel,900)&&!within(was.funnel,900)?['arrival',.8]:within(is.funnel,140)&&!within(was.funnel,140)?['turn',.9]:null,
  dust:(was,is)=>is.dust>0&&is.dust<900&&!within(was.dust,900)?['omen',.6]:within(is.dust,1e-9)&&was.dust>0?['blow',.6]:null,
  quake:(was,is)=>is.quake&&!was.quake?['arrival',Math.min(1,.35+.1*is.quake)]:null,
  fire:(was,is)=>is.fire>.6&&was.fire<=.6?['turn',.6]:null,
  // A landing nobody should walk away from.
  landing:(was,is)=>is.landed>was.landed&&is.landing>28?['blow',.35+.5*ramp(28,90,is.landing)]:null
 }
 // How far one strike has come: 1 on its way, 2 landed, 3 heard.
 const stage=(q,d)=>q.due&&q.due===q.count?1:q.age<d/343?2:3
 // Follows the world from look to look and gives the dramas in it.
 function watcher(){
  let was,hunted=false,tight=false
  let seen=new Map()
  return (w,q)=>{
   const out=[],add=(from,what,power)=>out.push({from,what,power})
   if(w.away){was=null;hunted=tight=false;return out}
   // Every look describes the strikes afresh, so they go by their key.
   const known=new Map()
   for(const [k,d] of w.strikes){
    const now=stage(k,d),old=seen.get(k.key),reach=2500+20*k.r,near=ramp(2*reach,.5*reach,d)
    known.set(k.key,now)
    if(near<.1||![1,2,3,5].includes(k.kind))continue
    if(now===1&&!old&&was&&k.until>10)add('strike','omen',.5+.5*near)
    if(now===3&&old&&old<3)add('strike',k.kind===5?'arrival':'blow',.4+.6*near)
   }
   seen=known
   if(was)for(const [from,turn] of Object.entries(turns)){const f=turn(was,w);if(f)add(from,...f)}
   // An animal goes from watching to attacking. Once for each hunt.
   if(w.threat>=.6&&!hunted){hunted=true;if(was)add('beasts','turn',w.threat)}
   else if(w.threat<.2)hunted=false
   if(q.danger>=.6||q.hush>.5)tight=true
   else if(tight&&q.danger<.12&&!q.hush){tight=false;add('moment','over',.6)}
   was=w
   return out
  }
 }
 const watch=watcher()
 const daytime=(height,hour)=>height>.2?'day':height<-.13?'night':hour<12?'dawn':'dusk'
 // Weigh one description of the world. Pure, so tests can describe any scene.
 function weigh(w,extra=[]){
  const out={danger:0,pull:0,hush:0,after:0,light:w.bright&&w.height<-.13?'day':daytime(w.height,w.hour),place:w.place||'open'}
  const add=f=>{
   if(!f)return
   if(Array.isArray(f))return f.forEach(add)
   if(f.fuse<(out.fuse??1e9))out.fuse=Math.max(0,f.fuse)
   for(const k of ['danger','pull','hush','after'])if(f[k]>out[k])out[k]=Math.min(1,f[k])
   // Rock, water and space are where you are. A storm is only in the open.
   if(f.place&&(out.place==='open'||f.from))out.place=f.place
   if(lights.includes(f.light))out.light=f.light
  }
  if(!w.away)for(const read of Object.values(senses))add(read(w))
  extra.forEach(add)
  return out
 }
 // How near a world is that you are falling towards, by the powers of ten
 // between you and its ground, and by how soon you would be there.
 let seenAt=0,seenH=0,falling=0
 function approach(s){
  const t=performance.now()/1000,trip=s.trip,h=Math.max(100,s.h||0),dt=t-seenAt
  if(trip)return ramp(.35,1,trip.time/trip.duration)
  if(dt>0&&dt<2)falling+=((seenH-h)/h/dt-falling)*(1-Math.exp(-dt))
  else falling=0
  seenAt=t;seenH=h
  return s.walk?0:ramp(17,11,Math.log(h))*ramp(.002,.03,falling)
 }
 function look(){
  const ground=globalThis.groundId||0,away=!!s.trip||(s.body||0)!==ground,up=unit(s.pos),shown=(skyRules.hour??null)!==null,sky=shown?daylight(s):clockSky(s)
  const sun=up[0]*sky.sun[0]+up[1]*sky.sun[1]+up[2]*sky.sun[2]
  const space=away||ground||!s.walk&&s.h>60000
  const w={height:sun,hour:sky.hour,bright:skyRules.dayLock&&!shown,away,place:space?'space':'open',threat:0,strikes:[],fire:0,rain:s.rain||0,charge:s.charge||0,landed:s.impactTime||0,landing:s.impactSpeed||0}
  if(space)w.approach=approach(s)
  if(away)return w
  const depth=s.rover?.sub?s.rover.depth||0:s.swim?s.dive||0:0
  if(depth>0)w.place='water'
  else if(s.walk&&alpine.belowRock(s))w.place='deep'
  const [x,y]=alpine.local(s),off=q=>Math.hypot(q.x-x,q.y-y)
  w.threat=typeof trail==='undefined'?0:trail?.threat||0
  w.quake=typeof motionFx==='undefined'?0:motionFx.shaking||0
  const game=globalThis.games?.active
  w.left=game&&!game.over&&Number.isFinite(game.left)?game.left:0
  // Of all that happens up there, only a quake is felt in a cave.
  if(w.place==='deep')return Object.assign(w,{rain:0,charge:0})
  w.strikes=(globalThis.worldEvents?.sites||[]).map(q=>[q,off(q)])
  w.echo=!!globalThis.shockwave?.due?.(x,y,s.walk?s.jump||0:s.h||0)
  const funnel=alpine.funnel,dust=alpine.dustWall
  if(funnel)w.funnel=Math.hypot(funnel[0]-x,funnel[1]-y)
  if(dust)w.dust=dust[0]
  w.fire=globalThis.wildfire?.loudness()||0
  if(w.rain>.12)w.frozen=globalThis.weatherAudio?.fall(alpine.hydro(),y,s.feet??0,0,s.body)==='snow'
  w.flying=(!s.walk||s.wings&&s.jump>12)&&s.v>30;w.speed=s.v
  const nearest=list=>list.reduce((d,q)=>Math.min(d,off(q)),1e9)
  // Small ones that live in a town are neighbours, not giants.
  if(typeof giants!=='undefined')w.titan=nearest(giants.hosts().filter(o=>!(o.h<300)))
  w.town=Math.min(nearest(globalThis.civic?.places||[]),typeof metro!=='undefined'&&metro.square?off({x:metro.square[0],y:metro.square[1]})-700:1e9)
  return w
 }
 // A report lasts a few seconds, so one that is forgotten ends by itself.
 function report(f){
  if(!f)return
  const from=String(f.from||'game')
  told.set(from,{...f,from,until:performance.now()+1000*Math.max(.5,Math.min(60,Number(f.seconds)||3))})
 }
 globalThis.signals?.on('mood',report)
 const tell=f=>globalThis.signals?.report('drama',f)
 globalThis.signals?.on('vehicle',f=>{if(f.outcome==='wrecked'&&f.driver==='player')tell({from:'vehicle',what:'blow',power:.6})})
 let last,at=-1e9
 // Mood changes over seconds. Four looks a second are plenty.
 function read(){
  const now=performance.now()
  if(last&&now-at<250)return last
  at=now
  for(const [from,f] of told)if(f.until<now)told.delete(from)
  try{const w=look();last=weigh(w,[...told.values()]);watch(w,last).forEach(tell)}
  catch(e){if(!last)console.warn('Moment',e);last??=weigh({height:1,hour:12,threat:0,strikes:[],fire:0})}
  return last
 }
 return {read,weigh,watcher,report,senses}
})()
