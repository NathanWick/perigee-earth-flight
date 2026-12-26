// Trips between planets without a loading screen. A page can only build the
// ground of one planet, while it opens. So during the trip a second copy of
// the page opens unseen in a frame, at the next planet. Once it has drawn
// this very flight it takes over between two frames, and the page that flew
// here is put to rest. Loads right after <body>, before the game.
globalThis.voyage=(()=>{
 // Shares of the trip: when loading may start, when both sides look at the
 // next planet, and where a flight that has to wait slows down and hovers.
 const LOAD=.1,MEET=.5,EASE=.56,HOLD=.68,PATIENCE=45000
 // The page at the bottom owns the address bar, full screen and the frames.
 let root=window,cast=null
 try{
  const up=window.parent
  if(up!==window&&up.voyage?.page){
   root=up.voyage.page
   if(root.voyage.cast?.frame===window.frameElement)cast=root.voyage.cast
  }
 }catch{root=window;cast=null}
 const byId=id=>document.getElementById(id)
 // `waiting` is true in the unseen page until it takes over.
 let waiting=!!cast,ready=false,failed=false,pace=1,quick=0
 let next=null
 const tried=new WeakSet(),calls={frame:window.requestAnimationFrame?.bind(window),later:window.setTimeout.bind(window)}
 if(cast&&navigator.getGamepads)try{
  // A controller stays hidden from a new page until a button goes down.
  Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>root.navigator.getGamepads()})
 }catch{}

 // For a few seconds both planets are in memory, about 1.5 GB more.
 const roomy=()=>!(navigator.deviceMemory<8)
 const calm=()=>!paused&&!panel&&!room&&!globalThis.godMode?.active&&!globalThis.earthStudio?.active&&
  !globalThis.questFilm?.active&&!globalThis.cinema?.active&&!earthChart?.travelling
 const awaits=b=>b.to!==(globalThis.groundId||0)&&!waiting&&!!gpuRender&&!mobileDisplay&&solid(b.to)&&roomy()&&
  (next?.trip===b||!!globalThis.worlds?.solo)&&!document.hidden
 // A flight ahead of its planet slows down gently and never stops dead.
 function limit(b,dt){
  if(next?.trip===b||!tried.has(b)&&awaits(b)){
   const u=b.time/b.duration
   pace=Math.min(1,Math.max(0,(HOLD-u)/(HOLD-EASE)))
   return Math.max(b.time,Math.min(HOLD*b.duration,b.time+Math.min(dt,.1)*pace))
  }
  if(pace<1){quick+=dt;pace=Math.min(1,pace+dt*(.25+quick))}
  else quick=0
  return b.time+dt*pace
 }
 // The two pages of a trip to a built world (built-world.js) each stand on
 // their own body 0 and call the other one 10.
 const beside=b=>b?.to===10,swap=n=>n===0?10:n===10?0:n
 function local(q){
  if(!globalThis.builtWorld===!cast?.host.builtWorld)return q
  q.body=swap(q.body)
  for(const o of [q.trip,q.ship])if(o)for(const k of ['from','to','body'])if(k in o)o[k]=swap(o[k])
  if(q.ship)q.ship.body??=10
  return q
 }
 // Where this flight ends, exactly as flying there ends it.
 function landed(q){
  const end={...q,trip:{...q.trip,time:q.trip.duration}}
  if(q.ship)end.ship={...q.ship}
  tried.add(end.trip);travel(end,1e-6)
  return end
 }
 function prepare(q){
  const mine=next={trip:q.trip,actor:q,age:0,seen:performance.now(),frame:null}
  tried.add(q.trip)
  // Nothing of a built world goes into the save, and the world at home is
  // saved as it was when this flight left it (worlds.js, pilot).
  const away=beside(q.trip)
  ;(away?worlds.keep().then(()=>worlds.pack()):worlds.stage(landed(q))).then(()=>{
   if(next!==mine)return
   const frame=mine.frame=root.document.createElement('iframe')
   frame.title='No Man’s Craft';frame.allowFullscreen=true;frame.tabIndex=-1
   frame.style.cssText='position:fixed;inset:0;width:100%;height:100%;border:0;z-index:2147483000;opacity:0;pointer-events:none;background:#020511'
   root.voyage.cast={frame,host:window}
   frame.src=away?neighbour.address():location.href.split('#')[0]
   root.document.body.append(frame)
  }).catch(e=>{
   console.warn('Plain arrival',e)
   if(next===mine)drop()
  })
 }
 // Give the unseen page up. The flight then ends with the ordinary loading
 // screen, unless `again` lets this same trip try once more.
 function drop(again=false){
  if(!next)return
  const old=next
  next=null
  if(root.voyage.cast?.host===window)root.voyage.cast=null
  old.frame?.remove()
  if(again)tried.delete(old.trip)
  if(!beside(old.trip))worlds.unstage()
 }
 // Everything about this moment that a save does not hold.
 function moment(){
  return {player:s,keys,firstPerson,audio,selectedBody,pace,scale:gpuRender?.scale,
   hull:flightDeck.condition,seen:[...sightings],
   sky:{utc:skyTime.utc,speed:skyTime.speed,follow:skyTime.follow,figures:skyTime.figures},
   modules:{pad:pad.stage,shipCabin:globalThis.shipCabin?.stage,markers:globalThis.waymarks?.stage}}
 }
 // Called after every drawn frame of play.
 function step(q,p){
  const b=q.trip
  if(next){
   const other=next.frame?.contentWindow?.voyage,now=performance.now()
   // Time in a hidden tab, where nothing loads either, does not count.
   next.age+=Math.min(1000,now-next.seen);next.seen=now
   if(b!==next.trip||q!==next.actor||room||other?.failed||next.age>PATIENCE&&!other?.ready){drop();return}
   if(!other?.ready||b.time/b.duration<MEET||!calm())return
   // Something was picked up or crafted on the way. Load once more with it.
   if(!beside(b)&&worlds.outdated()){
    const again=!b.reloaded
    b.reloaded=true;drop(again);return
   }
   try{other.take(moment())}catch(e){console.warn('Plain arrival',e);drop();return}
   retire()
   return
  }
  if(!b||tried.has(b)||!p?.transit||p.mirror||b.time/b.duration<LOAD||(q.walk?q.jump:q.h)<30000||!calm()||!awaits(b))return
  prepare(q)
 }
 // The other page is on. Stop everything here and hand its memory back.
 function retire(){
  const {frame}=next
  next=null;root.voyage.cast=null
  frame.style.opacity='1';frame.style.pointerEvents='auto'
  root.voyage.front(frame)
  window.requestAnimationFrame=()=>0
  try{updateAudio(null,true)}catch{}
  for(let i=calls.later(()=>{},0);i>0;i--)clearTimeout(i)
  calls.later(()=>{
   if(typeof ac!=='undefined')ac?.close?.().catch(()=>{})
   for(const c of document.querySelectorAll('canvas')){
    // The game would answer a lost context with a software renderer.
    c.addEventListener('webglcontextlost',e=>e.stopImmediatePropagation(),true)
    try{(c.getContext('webgl2'))?.getExtension('WEBGL_lose_context')?.loseContext()}catch{}
    c.width=c.height=1
   }
   if(root!==window)root.voyage.clear(window.frameElement)
   else for(const el of document.body.children)if(el!==frame&&el.tagName!=='IFRAME')el.style.display='none'
  },500)
 }
 // The unseen page: draw this flight, then the ground below, so nothing is
 // left to prepare when it takes over.
 async function rehearse(){
  const beat=()=>new Promise(ok=>calls.later(()=>calls.frame(ok),0))
  while(!(typeof started!=='undefined'&&started&&gpuRender)){
   const stuck=byId('retry')
   if(stuck&&!stuck.hidden||typeof earthBoot!=='undefined'&&earthBoot.stopped||typeof softwareStarted!=='undefined'&&softwareStarted){failed=true;return}
   await new Promise(ok=>calls.later(ok,60))
  }
  try{
   const mine=s,low={...mine,trip:null},view=firstPerson
   if(low.walk)low.jump=1800;else low.h=1800
   low.pos=null;setGeo(low,mine.lat,mine.lon,0,low.walk?low.jump:low.h)
   for(const height of [low,null,null,null]){
    await beat()
    while(waiting&&gpuRender?.pending)await beat()
    if(!waiting)return
    if(height)s=height
    else{
     const from=structuredClone(cast.host.voyage.moment)
     s=local(from.player);firstPerson=from.firstPerson;skyTime.set(from.sky.utc,from.sky.speed,from.sky.follow,true)
     if(s.trip)s.trip.time=Math.max(s.trip.time,MEET*s.trip.duration)
    }
    resize();draw()
   }
   s=mine;firstPerson=view;ready=true
  }catch(e){console.warn(e);failed=true}
 }
 // Called by the page that flew here. What it shows now is drawn here first.
 function take(from){
  const now=structuredClone(from)
  delete now.player.feet
  s=local(now.player);keys=now.keys;drag=null
  tried.add(s.trip)
  firstPerson=now.firstPerson;selectedBody=globalThis.builtWorld?10:now.selectedBody;pace=now.pace
  flightDeck.restoreHull(now.hull)
  for(const id of now.seen)sight(id)
  skyTime.set(now.sky.utc,now.sky.speed,now.sky.follow,true);skyTime.figures=now.sky.figures
  if(now.modules.pad)pad.stage=now.modules.pad
  if(now.modules.shipCabin&&globalThis.shipCabin)shipCabin.stage=now.modules.shipCabin
  if(now.modules.markers&&globalThis.waymarks)waymarks.stage=now.modules.markers
  audio=now.audio;soundIcon()
  if(now.scale)gpuRender.scale=now.scale
  resize();displays();draw()
  waiting=false;lastTime=performance.now()
  wakeAudio()
 }
 if(cast)rehearse()
 return {step,limit,drop,take,get moment(){return moment()},
  // Keys and controllers only reach the frame in front.
  front(frame){frame.focus();frame.contentWindow.focus()},
  clear(frame){calls.later(()=>{
   frame?.remove()
   const rest=document.querySelectorAll('iframe[title]')
   if(rest.length)globalThis.voyage.front(rest[rest.length-1])
  },200)},
  get page(){return root},get waiting(){return waiting},get ready(){return ready},get failed(){return failed},
  get loading(){return !!next},get pace(){return pace},cast:null}
})()
