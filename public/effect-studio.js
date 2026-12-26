// Effects Studio (Start, Dev lab): call any force of nature, stop the clock on
// one frame, step it forward and back, and look at that frame from anywhere, at
// any of the five strengths. It draws nothing of its own. What it shows is the
// game's own picture of the game's own event. How it works: HANDOFF.md.
//
// A run is a list of ticks, each so many seconds long. The world only moves
// while a tick is played, so between two of them everything stands still and
// only the camera moves. Going back puts the world as it was and plays the same
// ticks again up to the frame before, unseen.
const studioTicks=()=>{
 // Whole ticks for a stretch of time. Steps shorter than one keep their length.
 const tick=1/60,split=d=>d<tick-1e-9?[d]:Array(Math.round(d/tick)).fill(tick)
 let list=[],done=0,origin=null
 const sum=(a,b)=>{let t=0;for(let i=a;i<b;i++)t+=list[i];return t}
 return {tick,
  clear(){list=[];done=0;origin=null},
  rewind(){done=0;origin=null},
  add(d){list.push(...split(d))},
  // Takes the last stretch of so many seconds away again.
  cut(d){let left=d-1e-9;while(left>0&&list.length)left-=list.pop();if(done>list.length)done=list.length+1;return done>list.length},
  // The next tick to play, or nothing.
  next(){return done<list.length?list[done++]:0},
  // The event begins with the tick just played.
  strike(){origin??=done},
  hold(){list.length=Math.min(list.length,done)},
  get waiting(){return Math.max(0,list.length-done)},get done(){return done},get length(){return list.length},get struck(){return origin!=null},
  // Seconds since the event struck. Before that, since the run began.
  get time(){return origin==null?sum(0,Math.min(done,list.length)):sum(origin,done)},get total(){return sum(0,list.length)}}
}
// The same numbers in the same order in every run, so a shower falls alike.
const studioDice=seed=>()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}

// The usual value of a list of timings: the middle half of it, averaged. One
// frame that the browser interrupted does not count.
const studioUsual=list=>{const a=[...list].sort((p,q)=>p-q),n=a.length>>2,b=a.slice(n,a.length-n);return b.length?b.reduce((p,q)=>p+q,0)/b.length:0}

globalThis.effectStudio=(()=>{
 const lands=[['here','This place'],['grass','Grass'],['sand','Sand'],['snow','Snow'],['rock','Rock'],['sea','Sea']]
 const store='nmc.effects',query=new URLSearchParams(location.search)
 const mine=()=>!!globalThis.ownWorld&&!globalThis.simWorld&&query.get('studio')==='1'
 // ---- The way in and out ---------------------------------------------------
 const remember=o=>{try{sessionStorage.setItem(store,JSON.stringify(o))}catch{}}
 const recall=()=>{try{return JSON.parse(sessionStorage.getItem(store))||{}}catch{return {}}}
 async function visit(land='here'){
  if(!mine()){
   const earth=(s.body||0)===(globalThis.groundId||0)&&!s.trip
   remember({...recall(),place:earth?[s.lat,s.lon,s.yaw]:null})
   try{await worlds.settle()}catch(e){return notify(e.message,'warning')}
  }else remember({...recall(),kind,power,light,others:others.map(o=>({kind:o.kind,power:o.power,off:[o.site[0]-site[0],o.site[1]-site[1]]}))})
  const to='/?world=own&studio=1'+(land==='here'?'':'&blank='+land)
  if(globalThis.gamePortal)gamePortal.leave(to);else location.assign(to)
 }
 const entry=document.getElementById('effectStudioLaunch')
 if(entry)entry.onclick=()=>visit()
 if(!mine())return {visit,active:false}

 // ---- What is on show ------------------------------------------------------
 const kinds=gameCheck.strikes,was=recall()
 let kind=kinds.includes(was.kind)?was.kind:'nuclear burst',power=was.power>=1&&was.power<=5?was.power:3
 const lights=[['Day',null],['Sunset',18],['Night',23]],steps=[[1/240,'¼ frame'],[1/60,'1 frame'],[1/6,'10 frames'],[1,'1 second']],speeds=[1,.5,.25,.1]
 let light=lights[was.light]?was.light:0,stride=1,pace=0,view=0,active=false
 const run=studioTicks(),plain=Math.random
 // Effects that run beside the chosen one, each with its place and strength.
 // forces.js runs eight at a time.
 const most=8
 let others=[]
 let force=null,made=[],due=[],elapsed=0,site=[0,0],home=null,base=null,seconds=0,inside=false,quiet=false,playing=false,owed=0,last=0,expected=0,dice=plain,settle=0
 // How long something falls before it strikes, and about how big the picture
 // of it is at each strength, in metres. The camera keeps to the same place
 // when only the strength changes, so two pictures can be compared.
 const falls=new Set(['meteor','nuclear burst','meteor shower']),lead=k=>falls.has(k)?3:0
 const spanOf={'nuclear burst':p=>[0,1100,2100,3400,5400,8000][p],meteor:p=>[0,300,450,650,950,1300][p],'meteor shower':p=>[0,400,600,800,1100,1500][p],
  volcano:p=>[0,180,300,440,660,880][p],tornado:()=>420,hurricane:()=>1500,haboob:()=>1200,avalanche:()=>300,mudslide:()=>300,tsunami:p=>90+60*p,fire:()=>120,flood:()=>110,earthquake:()=>160,rain:()=>70,thunderstorm:()=>400}
 const cast=()=>[{kind,power,site},...others]
 const middle=()=>{const all=cast();return [0,1].map(i=>all.reduce((v,o)=>v+o.site[i],0)/all.length)}
 // About how wide everything on show is.
 const span=()=>{const [x,y]=middle();return Math.max(...cast().map(o=>(spanOf[o.kind]?.(o.power)||300)+Math.hypot(o.site[0]-x,o.site[1]-y)))}
 const engine=()=>alpine.hydro(),floor=(x,y)=>{const m=engine();return m.terrainLevel(x,y)+Math.max(0,m.waterDepth?.(x,y)||0)}
 // [metres away, metres up] as shares of the span, and the height to look at.
 const views=[['Ground',()=>[1.25*span(),1.7,.28*span()]],['Close',()=>[.55*span(),.14*span(),.16*span()]],['Far',()=>[4*span(),.6*span(),.2*span()]],
  ['Above',()=>[.35*span(),Math.min(2.2*span(),Math.max(4500,1.4*span())),0]],['High up',()=>[5000+2*span(),5500+span(),0]],['Space',()=>[30000,60000,0]]]
 let bearing=0,aimed=false
 // How much of the way from the eye to the event is free of hills and trees.
 function clear(x,y,z,high,to){
  const m=engine(),n=24;let free=0
  for(let i=1;i<n;i++){
   const f=(i/n)**2,u=x+f*(to[0]-x),v=y+f*(to[1]-y)
   if(Math.max(floor(u,v)+(m.treeNear?.(u,v,2)?12:0),m.footing?.(u,v,z+40)||-1e9)<z+f*(high-z)-.5)free++
  }
  return free/(n-1)
 }
 // The same view from another side, or a little higher, if a hill or a wood is
 // in the way.
 function stage(away,up,aim){
  const to=middle(),high=floor(...to)+Math.max(aim,3);let best=null
  for(const lift of [0,.04,.12,.3,.7])for(const turn of [0,.4,-.4,.8,-.8,1.3,-1.3,1.9,-1.9,2.5,-2.5,Math.PI]){
   const a=bearing+turn,x=to[0]-Math.sin(a)*away,y=to[1]-Math.cos(a)*away,z=floor(x,y)+up+lift*away
   const score=clear(x,y,z,high,to)-lift*.5-Math.abs(turn)*.02
   if(!best||score>best.score+.001)best={score,a,x,y,z}
  }
  return best
 }
 function look(i=view){
  view=i
  const [away,up,aim]=views[i][1](),{a,x,y,z}=stage(away,up,aim)
  s.yaw=a;s.tilt=Math.max(-1.45,Math.min(1.5,Math.atan2(z-floor(...middle())-aim,away)))
  vantage.roam({at:[x,y,z],reach:120000,high:120000,pace:()=>Math.max(1,Math.hypot(vantage.roaming.p[0]-site[0],vantage.roaming.p[1]-site[1],vantage.roaming.p[2]-floor(...site))/45)})
  settle=8;show()
 }
 // The event moves to the ground in the middle of the picture.
 function aim(){
  const p=vantage.roaming?.p;if(!p)return
  const c=Math.cos(s.tilt),d=[Math.sin(s.yaw)*c,Math.cos(s.yaw)*c,-Math.sin(s.tilt)]
  for(let t=4;t<60000;t*=1.01){
   const x=p[0]+d[0]*t,y=p[1]+d[1]*t
   if(p[2]+d[2]*t<floor(x,y)){site=[Math.round(x),Math.round(y)];bearing=s.yaw;aimed=true;return restart(true)}
  }
  say('Point the middle of the picture at the ground first')
 }

 // ---- Playing it -----------------------------------------------------------
 // Everything that an earlier run left goes: the event, what it set off, its
 // smoke, its water and the marks it made in the land.
 function clean(){
  const waves=cast().some(o=>o.kind==='tsunami')||made.some(q=>q.kind==='tsunami'),m=engine()
  forces.calm();worldEvents.stop();globalThis.slides?.stop();globalThis.wildfire?.douse();globalThis.shockwave?.clear()
  const marks=()=>forge.history().length-base.edits
  for(let n=marks();n>0;){forge.undo();const left=marks();if(left>=n)break;n=left}
  m.clearFlood?.()
  // A wave in the same water would join the one that is still there. One that
  // begins far away takes its place.
  if(waves)m.startSurge?.(Math.round(site[0])+40000,Math.round(site[1]),1,1,0)
  if(base.air)globalThis.atmosphere?.restore(base.air)
  s.eventStorm=null;delete s.eventStorm;s.storm=null
  if(typeof skyTime!=='undefined')skyTime.set(base.utc,1)
  force=null;made=[];due=[]
 }
 // The player waits where they stood and has no part in it.
 function stand(){
  setGeo(s,home[0],home[1],s.yaw,0)
  const [x,y]=alpine.local(s)
  Object.assign(s,{feet:engine().terrainLevel(x,y),v:0,east:0,north:0,jump:0,jv:0,accumulator:0})
 }
 function begin(){
  clean();stand()
  // The same second again, so rain, wind and clouds repeat as well.
  Object.assign(s,{time:base.time,cover:base.sky[0],rain:base.sky[1],charge:base.sky[2]})
  run.rewind();dice=studioDice(20251226);last=0;expected=s.time
  // What falls is let go first, so that everything strikes at one moment.
  const wait=head();elapsed=0
  due=cast().filter(o=>omit!=='all'&&o!==omit&&(omit!==site||o.site!==site)).map(o=>({...o,at:wait-lead(o.kind),main:o.site===site}))
  call()
 }
 const head=()=>Math.max(...cast().map(o=>lead(o.kind)))
 function call(){
  if(!due.length)return
  const now=due.filter(o=>o.at<=elapsed+1e-6);due=due.filter(o=>o.at>elapsed+1e-6)
  Math.random=dice
  try{for(const o of now){
   const q=forces.call({strike:o.kind,power:o.power,...falls.has(o.kind)?{fall:lead(o.kind)}:{},...['tornado','hurricane'].includes(o.kind)?{heading:bearing+Math.PI/2}:{}},...o.site)
   if(!q){say(title(o.kind)+' can’t happen here');continue}
   made.push(q);if(o.main)force=q
  }}finally{Math.random=plain}
 }
 function restart(fresh=false){
  if(fresh){run.clear();bars=[];playing=false;run.add(head()||.1)}
  begin();settle=8;show()
 }
 const forward=()=>{playing=false;run.add(steps[stride][0]);show()}
 function back(){
  playing=false
  run.cut(steps[stride][0]);begin();show()
 }
 function toStart(){run.clear();playing=false;run.add(head()||.1);begin();show()}
 function play(on=!playing){playing=on;if(!on)run.hold();owed=0;show()}
 // Until the player picks a spot, it happens ahead of where they stood, as far
 // off as it is big.
 function locate(){
  if(aimed)return
  setGeo(s,home[0],home[1],s.yaw,0)
  const [x,y]=alpine.local(s),away=Math.min(1500,1.25*span())
  site=[Math.round(x+Math.sin(bearing)*away),Math.round(y+Math.cos(bearing)*away)]
 }
 function choose(k){if(!kinds.includes(k))return;kind=k;locate();restart(true);look()}
 // Another effect beside the ones that are there, off to the right. The
 // controls then belong to the new one.
 function add(){
  if(others.length+1>=most)return say('Eight at the same time is the most')
  const far=.8*(spanOf[kind]?.(power)||300),a=bearing+Math.PI/2
  others.push({kind,power,site});aimed=true
  site=[Math.round(site[0]+Math.sin(a)*far),Math.round(site[1]+Math.cos(a)*far)]
  restart(true);look()
 }
 function pick(i){const o=others[i];if(!o)return;others[i]={kind,power,site};({kind,power,site}=o);show();begin();settle=8}
 function drop(i=-1){
  if(!others.length)return
  if(i<0)({kind,power,site}=others.pop());else others.splice(i,1)
  restart(true);look()
 }
 // Another strength at the same moment, from the same place.
 function strength(p){power=Math.max(1,Math.min(5,p));playing=false;begin();settle=8;show()}

 // ---- All five strengths side by side --------------------------------------
 let sheet=null
 function compare(){
  if(sheet)return closeSheet()
  playing=false;run.hold()
  sheet={was:power,next:1,shots:[]};power=1;begin();parts.sheet.replaceChildren();parts.sheet.hidden=false;show()
 }
 function snap(){
  const w=640,h=Math.round(w*innerHeight/innerWidth),c=document.createElement('canvas'),ink=c.getContext('2d')
  c.width=w;c.height=h
  for(const [from,weight,,top=0] of sceneLayers())if(from?.width&&from.height){ink.globalAlpha=weight;ink.drawImage(from,0,top*h,w,(1-top)*h)}
  const box=document.createElement('button'),name=document.createElement('span')
  box.type='button';name.textContent=levelName(power);box.append(c,name)
  const p=power;box.onclick=()=>{closeSheet();strength(p)}
  parts.sheet.append(box);sheet.shots.push(p)
 }
 function closeSheet(){
  if(!sheet)return
  const was=sheet.was,open=!sheet.done;sheet=null;parts.sheet.hidden=true
  if(power!==was||open){power=was;begin();settle=8}
  show()
 }
 function shot(){
  snap()
  if(power<5){power++;begin();settle=8}
  else{sheet.done=true;power=sheet.was;begin();settle=8}
  show()
 }

 // ---- One displayed frame --------------------------------------------------
 // flight.js asks first. The answer is whether this frame was drawn here.
 function takes(t){
  if(!active||inside||paused||panel||globalThis.godMode?.active||globalThis.voyage?.waiting)return false
  if(job)return measure(t)
  const real=Math.min(.1,Math.max(0,(t-(last||t))/1000));last=t
  // Time passed outside the studio, so this is no longer the frame it was.
  if(Math.abs(s.time-expected)>1e-6)begin()
  if(playing&&!run.waiting){
   owed=Math.min(.06,owed+real*speeds[pace])
   while(owed>=run.tick-1e-6){run.add(run.tick);owed-=run.tick}
  }
  const until=performance.now()+45
  while(run.waiting>1&&performance.now()<until)once(t,run.next(),true)
  // Nothing is shown before the wanted frame is reached.
  if(run.waiting>1){tell();return true}
  const d=run.next();vantage.step(real)
  once(t,d,false)
  if(d)settle=Math.max(settle,3)
  else if(settle)settle--
  if(sheet&&!sheet.done&&!run.waiting&&!settle)shot()
  tell();return true
 }
 function once(t,d,unseen){
  const loud=audio
  inside=true;seconds=d;quiet=unseen
  if(unseen)audio=false
  Math.random=dice
  const began=performance.now();paint=0;spentOn=new Map()
  try{tick(t)}
  finally{Math.random=plain;inside=quiet=false;seconds=0;if(unseen)audio=loud}
  note(d,unseen,performance.now()-began)
  expected=s.time
  if(d){elapsed+=d;call();if(made.some(q=>q.begun)&&elapsed>=head()-1e-6)run.strike()}
 }
 // The picture has dice of its own, or looking twice would change the event.
 function picture(){
  if(quiet)return null
  Math.random=plain
  drawing=true
  const began=performance.now()
  try{return draw()}finally{
   submitted=performance.now()-began
   if(job)finish()
   paint=performance.now()-began;drawing=false;Math.random=dice
  }
 }

 // ---- What it costs --------------------------------------------------------
 // While it plays, the bars show the main thread's time for each frame. That
 // leaves the graphics card out: it works on after the page is done. Measuring
 // plays the same frames again and waits for the card after each one, with
 // the effects and without them, so that the difference is what they cost.
 // Then it draws the last frame with one pass left out at a time. That holds on
 // every card, also those that draw in tiles and can't time a single pass.
 const jobs={strikes:'Blasts, funnels and quakes',wildfire:'Fire',clouds:'Smoke, dust and clouds',slides:'Slides',quake:'Shaking and debris',water:'Water'}
 const passes={blast:'Blast volume and its light',storm:'Tornado, haboob or hurricane',puffs:'Smoke, flames and dust puffs',dust:'Ground dust',rain:'Rain and snow',sky:'Clouds in the sky',grass:'Grass',sea:'Sea and lakes'}
 let job=null,omit=null,skip=null,drawing=false,paint=0,submitted=0,spentOn=new Map(),seen=new Set(),bars=[],sample=null,report=null
 function spent(id,ms){if(!drawing)spentOn.set(id,(spentOn.get(id)||0)+ms)}
 function part(id,work){if(!drawing)return work();seen.add(id);if(skip!==id)return work()}
 // One pixel read back is there only when the whole picture is.
 const dot=new Uint8Array(4)
 function finish(){
  for(const [from] of sceneLayers()){
   const gl=from?.getContext?.('webgl2');if(!gl)continue
   const at=gl.getParameter(gl.READ_FRAMEBUFFER_BINDING)
   gl.bindFramebuffer(gl.READ_FRAMEBUFFER,null);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,dot);gl.bindFramebuffer(gl.READ_FRAMEBUFFER,at)
  }
 }
 function note(d,unseen,ms){
  sample={work:Math.max(0,ms-paint),paint,submitted,jobs:spentOn}
  if(d&&!unseen&&!job){bars[run.done]=[sample.work,paint]}
 }
 const total=(rows,f)=>studioUsual(rows.map(f))
 function sum(rows){
  const names=new Set(rows.flatMap(r=>[...r.jobs.keys()]))
  return {work:total(rows,r=>r.work),cpu:total(rows,r=>r.submitted),card:total(rows,r=>r.paint-r.submitted),jobs:Object.fromEntries([...names].map(n=>[n,total(rows,r=>r.jobs.get(n)||0)]))}
 }
 const all=o=>o.work+o.cpu+o.card
 // Plays up to `to` ticks and times the last ones. Yields between ticks, so
 // the page stays awake.
 function* timed(to,without,n=12){
  omit=without;begin()
  const from=Math.max(0,to-n),rows=[]
  while(run.done<from){once(performance.now(),run.next(),true);yield}
  for(let i=0;i<4;i++){once(performance.now(),0,false);yield}
  while(run.done<to){once(performance.now(),run.next(),false);rows.push(sample);yield}
  return sum(rows)
 }
 function* still(){
  const names=[...seen].filter(n=>passes[n]),times=new Map([[null,[]],...names.map(n=>[n,[]])])
  for(let i=0;i<7;i++)for(const [n,list] of times){skip=n;once(performance.now(),0,false);skip=null;if(i)list.push(sample.paint);yield}
  // What lies within the unrest of the timing itself is not a finding.
  const base=[...times.get(null)].sort((a,b)=>a-b),whole=studioUsual(base),unrest=base[4]-base[1]
  return names.map(n=>[n,whole-studioUsual(times.get(n))]).filter(([,v])=>v>Math.max(.05,unrest)).sort((a,b)=>b[1]-a[1])
 }
 function* moment(){
  const to=run.done,bare=yield* timed(to,'all'),each=[]
  if(others.length)for(const o of cast()){const r=yield* timed(to,o.site===site?site:o);each.push([o,r])}
  seen.clear()
  const full=yield* timed(to,null),drawn=yield* still()
  return {bare,full,drawn,each:each.map(([o,r])=>({kind:o.kind,power:o.power,ms:all(full)-all(r)})).sort((a,b)=>b.ms-a.ms),time:run.time}
 }
 // Every effect by itself, seconds after it struck, from the ground.
 function* ranking(){
  const keep={kind,power,site,others,view,time:run.time,struck:run.struck},after=run.struck&&run.time>=.5?run.time:3,rows=[]
  others=[]
  try{
   for(const k of kinds){
    job.word=title(k);kind=k;run.clear();run.add(head()||.1);run.add(Math.round(after*60)/60)
    // The crater of the one before goes first, or the camera stands in it.
    omit='all';begin();look(keep.view)
    const to=run.length,bare=yield* timed(12,'all'),full=yield* timed(to,null)
    rows.push({kind:k,power,work:full.work-bare.work,cpu:full.cpu-bare.cpu,card:full.card-bare.card})
   }
  }finally{
   ({kind,power,site,others}=keep);omit=null;run.clear();run.add(head()||.1);if(keep.struck&&keep.time)run.add(keep.time)
   begin();look(keep.view)
  }
  return {rank:rows.sort((a,b)=>all(b)-all(a)),after}
 }
 function runJob(go,ticks){
  if(job)return cancel()
  if(sheet)closeSheet()
  playing=false;run.hold();job={go:go(),n:0,steps:ticks,word:''};root.classList.add('costs');show()
 }
 const weigh=()=>runJob(moment,(2+(others.length?others.length+1:0))*(run.done+4)+70)
 const rank=()=>runJob(ranking,kinds.length*(212+Math.round(60*(run.struck&&run.time>=.5?run.time:3))))
 function cancel(){if(!job)return;const j=job;j.go.return();job=null;omit=skip=null;begin();settle=8;show()}
 function measure(t){
  last=t
  if(Math.abs(s.time-expected)>1e-6){cancel();return true}
  const until=performance.now()+45
  do{
   const {done,value}=job.go.next();job.n++
   if(done){report=value;job=null;omit=skip=null;settle=8;show();break}
  }while(performance.now()<until)
  tell();return true
 }
 const ms=v=>v<.05?'0':v.toFixed(1)
 function costs(){
  const box=parts.costs;if(!box||!root.classList.contains('costs'))return
  const c=parts.graph,ink=c.getContext('2d'),W=c.width=560,H=c.height=120,n=Math.max(90,bars.length),w=W/n
  // One long hitch would flatten all the others.
  const tall=bars.filter(Boolean).map(b=>b[0]+b[1]).sort((a,b)=>a-b),top=Math.max(20,1.3*(tall[Math.floor(.9*tall.length)]||0))
  // A slow computer shows only some of the ticks. Its bars are as wide as that.
  for(let i=0,from=-1;i<bars.length;i++){
   const b=bars[i];if(!b)continue
   const a=b[0]/top*H,d=b[1]/top*H,wide=w*Math.min(12,i-from),x=(i+1)*w-wide
   from=i
   ink.fillStyle='#ffd45e';ink.fillRect(x,H-a,Math.max(1,wide-.5),a);ink.fillStyle='#6fc3f7';ink.fillRect(x,H-a-d,Math.max(1,wide-.5),d)
  }
  ink.fillStyle='#ff8f7a';ink.fillRect(0,H-16.7/top*H,W,1.5);ink.fillStyle='#fff';ink.fillRect(run.done*w,0,1.5,H)
  const b=bars[run.done]
  parts.now.textContent=job?(job.word?job.word+' · ':'')+'Measuring '+Math.min(99,Math.round(100*job.n/job.steps))+'%':b?'This frame, main thread: '+ms(b[0])+' ms to work out, '+ms(b[1])+' ms to draw':'Play it to see each frame. The red line is 60 a second.'
  parts.weigh.textContent=job?'Stop':'Measure this moment'
  if(parts.report.of===report)return
  parts.report.of=report
  parts.report.replaceChildren(...table().map(r=>r.length===1?make('h4','',{textContent:r[0]}):make('div','',{},make('span','',{textContent:r[0]}),make('b','',{textContent:r[1]}),make('i','',{style:'width:'+Math.round(100*(r[2]||0))+'%'}))))
  parts.copy.hidden=!report
 }
 // The report as rows: a heading, or a name with a value and its share.
 function table(){
  const r=report;if(!r)return []
  if(r.rank){
   const most=Math.max(.1,...r.rank.map(all))
   return [['Added to a frame '+r.after.toFixed(1)+' s in: working it out + drawing it'],...r.rank.map(o=>[title(o.kind)+' · '+levelOf(o),ms(o.work)+' + '+ms(o.cpu+o.card)+' ms',Math.max(0,all(o))/most])]
  }
  const {bare,full}=r,whole=all(full),row=(n,v)=>[n,ms(v)+' ms',Math.max(0,v)/whole],rows=[['Whole frame at +'+r.time.toFixed(2)+' s'],[...row('All of it',whole)],row('The world without the effects',all(bare)),row('Added by the effects',whole-all(bare))]
  if(r.each.length)rows.push(['Saved by leaving one out'],...r.each.map(o=>row(title(o.kind)+' · '+levelOf(o),o.ms)))
  const known=Object.entries(full.jobs).filter(([,v])=>v>=.05).sort((a,b)=>b[1]-a[1]),rest=full.work-known.reduce((v,[,q])=>v+q,0)
  rows.push(['Working it out, '+ms(full.work)+' ms'],...known.map(([n,v])=>row(jobs[n]||title(n),v)),row('People, animals, controls and the rest',rest))
  const shown=r.drawn.reduce((v,[,q])=>v+q,0)
  rows.push(['Drawing it, '+ms(full.cpu+full.card)+' ms ('+ms(full.cpu)+' processor, '+ms(full.card)+' waiting for the graphics card)'],...r.drawn.map(([n,v])=>row(passes[n],v)),row(alpine.accelerated?'Land, trees, buildings, sky and the rest':'All of the picture, drawn without the graphics card',Math.max(0,full.cpu+full.card-shown)))
  return rows
 }
 function copy(){
  const text=['Effects Studio · build '+(document.querySelector('[data-release]')?.dataset.release||'?')+' · '+innerWidth+' by '+innerHeight+(globalThis.blankLand?' · '+query.get('blank'):' · real land')+' · '+views[view][0],cast().map(o=>title(o.kind)+' '+levelOf(o)).join(' + '),...table().map(r=>r.length===1?'\n'+r[0]:r[0]+': '+r[1])].join('\n')
  navigator.clipboard?.writeText(text).then(()=>say('Copied'),()=>say('The browser didn’t allow copying'));return text
 }

 // ---- Hands ----------------------------------------------------------------
 function hands(input){
  vantage.steer(input)
  if(input.look||input.vertical){turn((input.look||0)*.03,-(input.vertical||0)*.022)}
  return {...input,side:0,forward:0,look:0,lift:0,vertical:0,boost:false,quick:false,superSprint:false,runBoost:false,fastDive:false}
 }
 function turn(x,y){s.yaw=Math.atan2(Math.sin(s.yaw+x),Math.cos(s.yaw+x));s.tilt=Math.max(-1.5,Math.min(1.5,s.tilt+y))}
 const moves=new Set(['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE','Space','KeyC','KeyX','ShiftLeft','ShiftRight'])
 const cycle=(i,n,d=1)=>(i+n+d)%n
 const acts={Enter:()=>play(),Period:forward,Comma:back,KeyR:toStart,BracketLeft:()=>strength(power-1),BracketRight:()=>strength(power+1),KeyV:()=>look(cycle(view,views.length)),KeyF:aim,KeyB:compare,KeyH:()=>{root.classList.toggle('bare')},
  KeyM:()=>panelOf(),Equal:add,Minus:()=>drop(),KeyN:()=>choose(kinds[cycle(kinds.indexOf(kind),kinds.length)]),KeyT:()=>{stride=cycle(stride,steps.length);show()},KeyG:()=>{pace=cycle(pace,speeds.length);show()},KeyL:()=>dim(cycle(light,lights.length))}
 // Every other key belongs to a body that isn't there.
 function key(e){
  const k=e.code
  if(job&&k!=='KeyP'&&!['Shift','Tab'].includes(e.key)){cancel();return true}
  if(!active||['KeyP','F5','F7','F11','F12','Tab'].includes(k))return false
  if(k==='Escape'){if(sheet){closeSheet();return true}return false}
  if(['Enter','Space'].includes(k)&&e.target?.closest?.('#effectStudio button,#effectStudio select'))return 'leave'
  if(moves.has(k)||/^Arrow/.test(k)){
   if(k==='ArrowRight'&&(!e.repeat||!run.waiting))forward()
   else if(k==='ArrowLeft'&&(!e.repeat||!run.waiting))back()
   else if(k==='ArrowUp'&&!e.repeat)strength(power+1)
   else if(k==='ArrowDown'&&!e.repeat)strength(power-1)
   else if(moves.has(k))keys[k]=true
   return true
  }
  if(acts[k]&&(!e.repeat||(k==='Period'||k==='Comma')&&!run.waiting))acts[k]()
  return true
 }
 // A or X plays and stops, the arrows step and set the strength.
 function pad(pressed,btn,x,y,look1,pitch){
  if(job){if(pressed.some?.(Boolean))cancel();return {x:0,y:0,look:0,pitch:0,lift:0,boost:false,quick:false}}
  if(pressed[0])play()
  if(pressed[1]&&sheet)closeSheet()
  if(pressed[2])compare()
  if(pressed[3])look(cycle(view,views.length))
  if(pressed[4])choose(kinds[cycle(kinds.indexOf(kind),kinds.length,-1)])
  if(pressed[5])choose(kinds[cycle(kinds.indexOf(kind),kinds.length)])
  if(pressed[10]){stride=cycle(stride,steps.length);show()}
  if(pressed[11])aim()
  if(pressed[12])strength(power+1)
  if(pressed[13])strength(power-1)
  if(pressed[14])back()
  if(pressed[15])forward()
  return {x,y,look:look1,pitch,lift:+!!btn[7]-+!!btn[6],boost:false,quick:false}
 }
 function dim(i){light=i;skyRules.show(lights[i][1]);settle=8;show()}

 // ---- On the screen --------------------------------------------------------
 const root=document.createElement('div'),parts={}
 const levelOf=o=>o.kind==='nuclear burst'?['','15 kt','100 kt','1 Mt','10 Mt','50 Mt'][o.power]:'Level '+o.power,levelName=power=>levelOf({kind,power})
 const title=k=>k[0].toUpperCase()+k.slice(1)
 function make(tag,name,props={},...kids){const e=document.createElement(tag);if(name)parts[name]=e;Object.assign(e,props);e.append(...kids);return e}
 const press=(text,go,hint='',name)=>{const b=make('button',name,{type:'button',textContent:text,title:hint});b.onclick=()=>{go();b.blur()};return b}
 const group=(label,...kids)=>make('div','',{className:'row'},make('label','',{textContent:label}),make('span','',{},...kids))
 const list=(name,label,options,go)=>{const e=make('select',name,{ariaLabel:label});options.forEach(([v,t])=>e.add(new Option(t,v)));e.onchange=()=>{go(e.value);e.blur()};return e}
 function build(){
  root.id='effectStudio'
  const side=make('aside','side',{},
   make('header','',{},make('b','',{textContent:'Effects Studio'}),press('Leave',leave,'Back to your world')),
   group('Effect',list('kind','Effect',kinds.map(k=>[k,title(k)]),choose)),
   group('Strength',...[1,2,3,4,5].map(p=>press('',()=>strength(p),'[ and ] or ↑ and ↓','p'+p))),
   group('',press('Compare all five',compare,'B','compare')),
   group('Also here',make('span','others',{className:'chips'}),press('Add another',add,'+','add')),
   group('Camera',...views.map(([n],i)=>press(n,()=>look(i),'V for the next one','v'+i))),
   group('Light',...lights.map(([n],i)=>press(n,()=>dim(i),'L','l'+i))),
   group('Ground',list('land','Ground',lands,visit)),
   group('',press('Move it to the middle of the view',aim,'F')),
   make('p','facts',{}),
   make('small','help',{}))
  const bar=make('nav','bar',{ariaLabel:'Time'},
   press('Panel',()=>{root.classList.toggle('slim');show()},'Show or hide the panel','panel'),press('Cost',panelOf,'What it costs to run (M)','cost'),
   press('⏮',toStart,'Back to the start (R)'),press('◀',back,'One step back (← or ,)','back'),press('Play',()=>play(),'Enter','play'),press('▶',forward,'One step ahead (→ or .)','ahead'),
   make('output','clock',{}),
   list('stride','Length of a step',steps.map(([,n],i)=>[i,'Step: '+n]),v=>{stride=+v;show()}),
   list('pace','Speed',speeds.map((v,i)=>[i,'Speed: '+(v===1?'normal':'1/'+1/v)]),v=>{pace=+v;show()}))
  const cost=make('aside','costs',{className:'costs',ariaLabel:'What it costs'},
   make('header','',{},make('b','',{textContent:'What it costs'}),press('Close',panelOf,'M')),
   make('canvas','graph',{}),make('small','',{textContent:'Yellow: working it out. Blue: drawing it.'}),make('p','now',{}),
   make('span','',{className:'chips'},press('Measure this moment',weigh,'Plays the last frames again, with and without the effects','weigh'),press('Rank every effect',rank,'Measures each effect by itself. Takes a minute or two.','rank'),press('Copy',copy,'Copy the numbers','copy')),
   make('div','report',{className:'report'}))
  root.append(make('div','pane',{className:'pane'}),side,cost,make('div','sheet',{className:'sheet',hidden:true}),bar,make('p','word',{className:'word',role:'status'}))
  document.body.append(root)
  document.body.classList.add('effect-studio')
  for(const b of root.querySelectorAll('button'))b.setAttribute('aria-label',b.title&&/^[^\w]/.test(b.textContent)?b.title:b.textContent)
  parts.land.value=lands.some(q=>q[0]===query.get('blank'))?query.get('blank'):'here'
  // The picture itself: drag to look around, wheel or pinch to come closer.
  const pane=parts.pane,held=new Map(),near=d=>{const p=vantage.roaming?.p;if(!p)return;const c=Math.cos(s.tilt),k=d*Math.max(4,Math.hypot(p[0]-site[0],p[1]-site[1],p[2]-floor(...site)));p[0]+=Math.sin(s.yaw)*c*k;p[1]+=Math.cos(s.yaw)*c*k;p[2]-=Math.sin(s.tilt)*k;settle=Math.max(settle,3)}
  const gap=()=>{const [a,b]=[...held.values()];return Math.hypot(a[0]-b[0],a[1]-b[1])}
  pane.onpointerdown=e=>{held.set(e.pointerId,[e.clientX,e.clientY]);try{pane.setPointerCapture(e.pointerId)}catch{}}
  pane.onpointermove=e=>{
   const at=held.get(e.pointerId);if(!at)return
   const wide=held.size===2?gap():0,dx=e.clientX-at[0],dy=e.clientY-at[1]
   held.set(e.pointerId,[e.clientX,e.clientY])
   if(wide)near((gap()-wide)/300);else if(held.size===1)turn(dx*.0032,dy*.0032)
  }
  pane.onpointerup=pane.onpointercancel=e=>held.delete(e.pointerId)
  pane.addEventListener('wheel',e=>{e.preventDefault();near(-Math.max(-.25,Math.min(.25,e.deltaY*.0012)))},{passive:false})
 }
 function panelOf(){root.classList.toggle('costs');show()}
 let spoken=0
 function say(text){parts.word.textContent=text;clearTimeout(spoken);spoken=setTimeout(()=>{parts.word.textContent=''},3500)}
 const mark=(b,on)=>b.setAttribute('aria-pressed',String(on))
 function show(){
  if(!parts.kind)return
  parts.kind.value=kind;parts.stride.value=stride;parts.pace.value=pace
  for(let p=1;p<6;p++){const b=parts['p'+p];b.textContent=kind==='nuclear burst'?levelName(p):p;b.setAttribute('aria-label',levelName(p));mark(b,p===power)}
  views.forEach((_,i)=>mark(parts['v'+i],i===view));lights.forEach((_,i)=>mark(parts['l'+i],i===light));mark(parts.compare,!!sheet);mark(parts.panel,!root.classList.contains('slim'));mark(parts.cost,root.classList.contains('costs'))
  parts.others.replaceChildren(...others.map((o,i)=>make('span','',{className:'chip'},press(title(o.kind)+' · '+levelOf(o),()=>pick(i),'Change this one'),press('×',()=>drop(i),'Take it away'))))
  parts.play.textContent=playing?'Pause':'Play'
  parts.help.textContent=typeof pad!=='undefined'&&globalThis.pad?.using?'':'Drag to look, W A S D to fly, Space and C for up and down, wheel to come closer. H hides these panels.'
  told=0
 }
 let told=0
 function tell(){
  const t=run.time,busy=run.waiting>1
  parts.clock.textContent=busy?(sheet?levelName(power)+' · ':'')+'Working out '+Math.round(100*run.done/run.length)+'%':(run.struck?'+':'−')+(run.struck?t:Math.max(0,force?.due||0)).toFixed(3)+' s · frame '+(run.struck?Math.round(t*60):'−'+Math.round(60*Math.max(0,force?.due||0)))
  root.classList.toggle('busy',busy)
  const now=performance.now();if(now<told)return
  told=now+400
  costs()
  const p=vantage.roaming?.p,m=p&&Math.hypot(p[0]-site[0],p[1]-site[1],p[2]-floor(...site)),rows=[]
  if(p)rows.push('Camera '+(m<1000?Math.round(m)+' m':(m/1000).toFixed(1)+' km')+' away')
  // Two different renderers draw the world, and hand over to each other.
  const near=p?alpine.weight(vantage.view):1
  rows.push(near>=1?'Drawn by the ground renderer':near<=0?'Drawn by the globe renderer'+(globalThis.blankLand?', which always shows the Earth':''):'Between the two renderers: '+Math.round(100*near)+'% ground, '+Math.round(100-100*near)+'% globe')
  // What the game's own drawing code reports about it (event-atlas.js).
  const seenBy=new Map()
  for(const e of globalThis.eventAtlas?.read()||[]){
   if(!Number.isFinite(e.x)||e.kind==='held'||/sighting/i.test(e.name)||seenBy.size>3)continue
   const seen=eventAtlas.detail(e)?.drawn||''
   // One blast is several events to the game. Only what this frame shows
   // belongs beside the picture.
   if(/^Out of view/.test(seen))continue
   // The drawing code counts all blasts and storms together.
   const key=seen?e.id+seen:e.name
   if(!seenBy.has(key))seenBy.set(key,[seen,new Set()]);seenBy.get(key)[1].add(e.name)
  }
  for(const [seen,names] of seenBy.values())rows.push([...names].join(' and ')+(seen?': '+seen:''))
  parts.facts.replaceChildren(...[...new Set(rows)].map(r=>make('span','',{textContent:r})))
 }
 function leave(){Math.random=plain;const to=globalThis.gamePortal?.home()||'/';location.assign(to)}

 // ---- Beginning ------------------------------------------------------------
 function start(){
  if(globalThis.blankLand)home=blankMiddle.map(v=>v*Math.PI/180)
  else home=was.place?.slice(0,2)||[s.lat,s.lon]
  bearing=globalThis.blankLand?0:was.place?.[2]??s.yaw
  if(!skyRules.dayLock)skyRules.set(s,'dayLock',true,true)
  if(!skyRules.calm)skyRules.set(s,'calm',true,true)
  if(globalThis.blankLand)globalThis.wildRules?.set('*',{count:0})
  if(typeof hidden!=='undefined')hidden=true
  stand()
  locate()
  if(Array.isArray(was.others))others=was.others.filter(o=>kinds.includes(o.kind)&&o.power>=1&&o.power<=5&&o.off?.every(Number.isFinite)).slice(0,most-1).map(o=>({kind:o.kind,power:o.power,site:[site[0]+o.off[0],site[1]+o.off[1]]}))
  base={edits:forge.history().length,air:globalThis.atmosphere?.keep(),time:s.time,utc:typeof skyTime==='undefined'?0:skyTime.utc,sky:[-1,0,0]}
  build();vantage.frame({bars:false});active=true;look(0);dim(light);restart(true)
 }
 const wait=setInterval(()=>{
  if(!started||paused||panel||document.hidden||!engine()||globalThis.voyage?.waiting||document.readyState!=='complete')return
  clearInterval(wait);start()
 },200)
 return {visit,part,spent,add,drop,pick,weigh,rank,cancel,copy,get report(){return report},get measuring(){return !!job},get cast(){return cast()},takes,picture,hands,key,pad,choose,strength,forward,back,toStart,play,look,aim,compare,dim,get active(){return active},get seconds(){return seconds},get unseen(){return quiet},
  get state(){return {kind,power,time:run.time,struck:run.struck,ticks:run.done,waiting:run.waiting,settle,playing,comparing:sheet&&!sheet.done,site:[...site],over:!!force?.over}},set stride(i){stride=i;show()}}
})()
