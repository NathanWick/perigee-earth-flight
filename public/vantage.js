// Where the picture is taken from when it isn't from somebody's eyes, and how
// it is framed. Three ways, all asked for by a game (docs/games.md):
//  shots  a few camera moves that open a game, with titles
//  roam   a camera without a body that the player flies, which nobody notices
//  seat   a place on or beside something, looking round freely
// The player's own body stays where it is, so the world around goes on. Black
// bars and a longer lens are the frame. Nothing here is saved.
globalThis.vantage=(()=>{
 let cutting=null,show=null,at=null,seat=null,lens=0,near=0,box,parts,word=0,cached=null,stamp=''
 const TAU=Math.PI*2,ease=u=>u*u*(3-2*u),mix=(a,b,t)=>a+(b-a)*t
 const ground=(x,y)=>{const m=alpine.hydro();return Math.max(m.terrainLevel(x,y),m.terrainLevel(x,y)+(m.waterDepth?.(x,y)||0))}
 const spread=degrees=>2*Math.tan(degrees*Math.PI/360)
 function build(){
  if(box)return
  box=document.createElement('div');box.id='cinema'
  box.innerHTML='<i class="cinemaBar"></i><i class="cinemaBar"></i><div class="cinemaTitle"><h2></h2><p></p></div><p class="cinemaWords" role="status"></p><div class="cinemaBlack"></div><button type="button" class="cinemaSkip">Skip<kbd></kbd></button>'
  const part=name=>box.querySelector('.cinema'+name)
  parts={title:part('Title'),words:part('Words'),skip:part('Skip')}
  parts.skip.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();skip()})
  document.body.append(box)
 }
 function frame(o){
  if(!o&&!box)return
  build();lens=o?.lens||0
  document.body.classList.toggle('cinema',!!o)
  document.body.classList.toggle('cinema-bars',!!o?.bars)
  // How far the camera opens up, for a scene in low or thin light.
  // On a world without air the stars are on a canvas of their own, and fade
  // as it opens for sunlit ground, as they do in a photograph.
  const bare=typeof kind==='function'&&typeof s!=='undefined'&&[1,3].includes(kind(s.body))
  for(const id of ['gpu','space']){const c=document.getElementById(id);if(c)c.style.filter=o?.light&&o.light!==1?'brightness('+(id==='gpu'&&bare?Math.min(1,.5/o.light):o.light)+')':''}
  if(!o)say('')
 }
 // A closer or wider look through the player's own camera, in degrees. It
 // eases over, so a new section of a game doesn't cut.
 const zoom=degrees=>{near=degrees||0}
 let glass=1
 const wanted=()=>{const n=near||lens;return n?spread(n)/1.235:1}
 // Spoken and told lines stand on the lower bar, like in a film.
 function say(text,tone='',ms=6000){
  if(!parts)return
  parts.words.textContent=text;parts.words.dataset.tone=tone;word=text?performance.now()+ms:0
 }
 // The picture goes dark, or white in blinded eyes, and comes back. `share`
 // of it is covered, over so many seconds. What is said stays readable.
 function dim(share,over=.5,tint='#000000'){
  if(!share&&!box)return
  build();const o=box.querySelector('.cinemaBlack').style
  o.transition='opacity '+over+'s linear';o.background=tint;o.opacity=share?String(share):'';if(!share&&over<=0)o.cssText=''
 }
 // ---- The opening ----------------------------------------------------------
 function shots(list,place,done){
  build();show={list,place,done,i:-1,t:0,load:0};next()
  document.body.classList.add('cinema-opening')
  parts.skip.lastChild.textContent=typeof pad!=='undefined'&&pad.using?pad.legend('A'):typeof mobileDisplay!=='undefined'&&mobileDisplay?'':'Space'
 }
 function next(){
  const q=show.list[++show.i];show.t=0
  if(!q)return skip()
  const [h,p]=parts.title.children
  // A shot without words of its own keeps those of the one before.
  if(q.title!==undefined||q.text!==undefined){h.textContent=q.title||'';p.textContent=q.text||'';parts.title.classList.remove('on');void parts.title.offsetWidth;parts.title.classList.add('on')}
 }
 function skip(){
  if(!show)return
  const {done}=show;show=null;cached=null
  parts.title.classList.remove('on');document.body.classList.remove('cinema-opening');done?.()
 }
 function shotPose(){
  const q=show.list[show.i],u=ease(Math.min(1,show.t/q.seconds)),a=show.place(q.from),b=show.place(q.to||q.from),to=show.place(q.look)
  const high=(p,z)=>ground(p[0],p[1])+z,x=mix(a[0],b[0],u),y=mix(a[1],b[1],u)
  const z=Math.max(ground(x,y)+.5,mix(high(a,a[2]),high(b,b[2]),u)),aim=to.level??high(to,to[2])
  return pose(x,y,z,Math.atan2(to[0]-x,to[1]-y),Math.atan2(z-aim,Math.hypot(to[0]-x,to[1]-y)))
 }
 // A cut: dark, `go` behind it, and then the picture again, with a title.
 function dark(go,title,text){
  build();cutting={go,t:0,title,text}
 }
 function cut(dt){
  const c=cutting,was=c.t;c.t+=Math.min(dt,.1)
  box.dataset.cut=String(c.t<2)
  if(was<1&&c.t>=1){c.go();cached=null;const [h,p]=parts.title.children;h.textContent=c.title||'';p.textContent=c.text||'';parts.title.classList.remove('on');void parts.title.offsetWidth;if(c.title||c.text)parts.title.classList.add('on')}
  if(c.t>=8){parts.title.classList.remove('on');cutting=null}
 }
 // ---- The camera itself ----------------------------------------------------
 function pose(x,y,z,yaw,pitch){
  const m=alpine.hydro(),floor=m.terrainLevel(x,y),q=earthStudio.surveyCamera(HOME_LAT+y/R,HOME_LON+x/(R*Math.cos(HOME_LAT)),z-floor,yaw,pitch,false)
  q.anchor=floor;q.film=q.mirror=q.pinFlight=q.zooCam=true;q.tune=[0,0,0,0];q.vantage=true
  if(lens)q.fov=spread(lens)
  q.weather=q.surveyWeather;q.noClouds=typeof trials!=='undefined'&&!!trials.noClouds;q.aerial=true
  return q
 }
 function roam(o){at={...o,p:[...o.at],v:[0,0,0]};at.home=[...o.at];cached=null}
 const sit=where=>{seat=where;cached=null}
 // What the player asks for, taken before it can move their body.
 function steer(input){
  if(!at)return
  at.ask=[input.side||0,input.forward||0,(typeof keys!=='undefined'?+!!keys.Space-+!!(keys.KeyC||keys.KeyX):0)+(input.lift||0)]
  at.fast=!!(input.boost||input.quick||input.superSprint)
 }
 function fly(dt){
  const [right,ahead,up]=at.ask||[0,0,0],speed=(at.fast?34:9)*(at.pace?.()||1),c=Math.cos(s.tilt),e=Math.sin(s.yaw),n=Math.cos(s.yaw)
  const want=[(e*c*ahead+n*right)*speed,(n*c*ahead-e*right)*speed,(-Math.sin(s.tilt)*ahead+up)*speed],k=1-Math.exp(-dt*5)
  at.v=at.v.map((v,i)=>v+(want[i]-v)*k);at.p=at.p.map((v,i)=>v+at.v[i]*dt)
  const dx=at.p[0]-at.home[0],dy=at.p[1]-at.home[1],d=Math.hypot(dx,dy)
  if(d>at.reach){at.p[0]=at.home[0]+dx*at.reach/d;at.p[1]=at.home[1]+dy*at.reach/d}
  const floor=ground(at.p[0],at.p[1]);at.p[2]=Math.max(floor+.4,Math.min(floor+at.high,at.p[2]))
 }
 function step(dt){
  glass+=(wanted()-glass)*(1-Math.exp(-dt*7));if(Math.abs(wanted()-glass)<.002)glass=wanted()
  if(word&&performance.now()>word)say('')
  if(cutting)cut(dt)
  if(show){
   // The land around the lens is made behind a black picture.
   box.dataset.dark=String(show.load<.6);if(show.load<.6){show.load+=Math.min(dt,.1);return}
   show.t+=Math.min(dt,.1);if(show.t>=show.list[show.i].seconds)next()
  }else if(at&&!seat)fly(dt)
 }
 function view(){
  if(!show&&!at&&!seat)return null
  const now=[s.time,s.yaw,s.tilt,lens,show?.i,show?.t,at?.p,typeof skyRules==='undefined'?0:skyRules.hour].join()
  if(cached&&now===stamp)return cached
  stamp=now
  if(show)return cached=shotPose()
  // A seat that is gone leaves the camera flying, or the player's own eyes.
  const p=seat?.()||at?.p
  if(!p)return null
  return cached=pose(...p,s.yaw,s.tilt)
 }
 function clear(){dim(0,0);show=at=seat=cached=cutting=null;if(box)box.dataset.cut='false';document.body?.classList?.remove?.('cinema-opening');if(parts)parts.title.classList.remove('on');near=0;frame(null);glass=1}
 if(typeof window!=='undefined')window.addEventListener('keydown',e=>{
  if(!show||typeof paused!=='undefined'&&paused||!['Space','Enter','NumpadEnter'].includes(e.code))return
  e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)skip()
 },true)
 return {frame,zoom,say,dim,shots,skip,dark,roam,sit,steer,step,clear,get view(){return view()},get opening(){return !!show},get roaming(){return at},get active(){return !!(show||at||seat)},get lens(){return near||glass!==1&&!lens?glass:wanted()}}
})()
