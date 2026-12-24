// How the present moment feels, in a few plain numbers. Music listens to it,
// and anything else that should follow the mood may too. Each sense reads one
// part of the world and knows nothing about who asks.
//
//  danger  0 to 1, how much something threatens the player
//  hush    0 to 1, the held breath around a very large blast
//  after   0 to 1, the quiet minute when it is over
//  light   dawn, day, dusk or night, from the real height of the Sun. With
//          Always day on, mornings and evenings still count, nights do not
//  place   open, storm, deep (under rock), water (below the surface) or space
//
// A game, a town or a creature adds its own with one line, for a few seconds
// at a time:  signals.report('mood',{from:'boss',danger:.8,seconds:3})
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
   // It is coming. The tension grows until the last seconds, which are empty.
   return {danger:near*(.25+.5*ramp(25,6,q.until)),hush:near>.2?ramp(5.4,4,q.until):0}
  }
  // A shower keeps falling. There is no single breath to hold.
  if(q.due)return {danger:.7*near}
  // Light first, then nothing, then the sound. Leave its roar alone as well.
  const heard=d/343
  return {hush:near>.2?ramp(heard+12,heard+9,q.age):0,after:near*ramp(heard+80,heard+55,q.age)}
 }
 const senses={
  // Any animal that hunts, guards or was provoked.
  beasts:w=>({danger:w.threat}),
  strikes:w=>w.strikes.map(([q,d])=>strike(q,d)),
  funnel:w=>w.funnel==null?null:{danger:.2+.65*ramp(900,80,w.funnel),place:'storm'},
  // Metres until the wall of dust arrives. Negative once it has.
  dust:w=>w.dust==null?null:{danger:w.dust>0?.15+.4*ramp(700,30,w.dust):.3*ramp(-500,-60,w.dust),place:'storm'},
  weather:w=>w.rain>.45&&w.charge>.35?{place:'storm'}:null,
  quake:w=>w.quake?{danger:Math.min(.8,.25+.11*w.quake)}:null,
  fire:w=>({danger:.6*w.fire}),
  // The last seconds of any timed game.
  clock:w=>w.left>0&&w.left<15?{danger:.35+.3*ramp(15,2,w.left)}:null
 }
 const daytime=(height,hour)=>height>.2?'day':height<-.13?'night':hour<12?'dawn':'dusk'
 // Weigh one description of the world. Pure, so tests can describe any scene.
 function weigh(w,extra=[]){
  const out={danger:0,hush:0,after:0,light:w.bright&&w.height<-.13?'day':daytime(w.height,w.hour),place:w.place||'open'}
  const add=f=>{
   if(!f)return
   if(Array.isArray(f))return f.forEach(add)
   for(const k of ['danger','hush','after'])if(f[k]>out[k])out[k]=Math.min(1,f[k])
   // Rock, water and space are where you are. A storm is only in the open.
   if(f.place&&(out.place==='open'||f.from))out.place=f.place
   if(lights.includes(f.light))out.light=f.light
  }
  if(!w.away)for(const read of Object.values(senses))add(read(w))
  extra.forEach(add)
  return out
 }
 function look(){
  const ground=globalThis.groundId||0,away=!!s.trip||(s.body||0)!==ground,up=unit(s.pos),sky=clockSky(s)
  const sun=up[0]*sky.sun[0]+up[1]*sky.sun[1]+up[2]*sky.sun[2]
  const space=away||ground||!s.walk&&s.h>60000
  const w={height:sun,hour:sky.hour,bright:skyRules.dayLock,away,place:space?'space':'open',threat:0,strikes:[],fire:0,rain:s.rain||0,charge:s.charge||0}
  if(away)return w
  const depth=s.rover?.sub?s.rover.depth||0:s.swim?s.dive||0:0
  if(depth>0)w.place='water'
  else if(s.walk&&alpine.belowRock(s))w.place='deep'
  const [x,y]=alpine.local(s),off=q=>Math.hypot(q.x-x,q.y-y)
  w.threat=typeof trail==='undefined'?0:trail?.threat||0
  w.strikes=(globalThis.worldEvents?.sites||[]).map(q=>[q,off(q)])
  const funnel=alpine.funnel,dust=alpine.dustWall
  if(funnel)w.funnel=Math.hypot(funnel[0]-x,funnel[1]-y)
  if(dust)w.dust=dust[0]
  w.quake=typeof motionFx==='undefined'?0:motionFx.shaking||0
  w.fire=globalThis.wildfire?.loudness()||0
  const game=globalThis.games?.active
  w.left=game&&!game.over&&Number.isFinite(game.left)?game.left:0
  return w
 }
 // A report lasts a few seconds, so one that is forgotten ends by itself.
 function report(f){
  if(!f)return
  const from=String(f.from||'game')
  told.set(from,{...f,from,until:performance.now()+1000*Math.max(.5,Math.min(60,Number(f.seconds)||3))})
 }
 globalThis.signals?.on('mood',report)
 let last,at=-1e9
 // Mood changes over seconds. Four looks a second are plenty.
 function read(){
  const now=performance.now()
  if(last&&now-at<250)return last
  at=now
  for(const [from,f] of told)if(f.until<now)told.delete(from)
  try{last=weigh(look(),[...told.values()])}
  catch(e){if(!last)console.warn('Moment',e);last??=weigh({height:1,hour:12,threat:0,strikes:[],fire:0})}
  return last
 }
 return {read,weigh,report,senses}
})()
