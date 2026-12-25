// A short film for a newly accepted quest. Two shots of the live world: a
// glide toward the target, then a slow orbit around it. Only the camera
// travels. The player, the ship and co-op stay where they are.
// Distances are metres from the target. Each shot runs from → to.
const filmShots={
 animal:k=>({far:[44+4*k,16+4*k],rise:[6,1.6+.9*k],near:3.8+4.1*k,lift:.9+.85*k,clear:1.1}),
 water:()=>({far:[88,27],rise:[17,5],near:12,lift:4,clear:1.6}),
 place:(_,r)=>({far:[60+7*r,20+2.2*r],rise:[16+1.6*r,5+.6*r],near:9+1.15*r,lift:2.6+.5*r,clear:2}),
 wreck:()=>({far:[96,46],rise:[30,12],near:15,lift:4.5,clear:3})
}
const filmEase=u=>{u=Math.max(0,Math.min(1,u));return .4*u+.6*u*u*(3-2*u)}
// Position of the camera at u (0–1) of shot 0 or 1. The second shot starts
// on another side of the target so that the cut reads as a new angle.
function filmPoint(shot,part,u,angle,side,reach=1){
 const t=filmEase(u),mixed=(a,b)=>a+(b-a)*t
 const turn=part?.62+.86*t:-.46*(1-t),a=angle+side*turn
 const d=part?shot.near*(1.12-.2*t):mixed(shot.near+(shot.far[0]-shot.near)*reach,shot.far[1])
 return {x:Math.sin(a)*d,y:Math.cos(a)*d,z:part?shot.lift*(1-.22*t):mixed(...shot.rise),a}
}
// Try the whole move from every side. `blocked` says whether the camera
// would be inside something and `hidden` whether the target is covered.
// `reach` shortens the glide where buildings leave no room for a long one.
function filmPlan(shot,focus,{floor,blocked,hidden,trees,light,behind,wall}){
 let best=null
 // A high move can look over a ledge into a canyon.
 const high={...shot,rise:shot.rise.map(v=>v*1.7),lift:shot.lift*2.2},low=shot
 for(const [shot,reach,extra] of [[low,1,0],[low,.55,1.5],...(wall?[[high,1,1]]:[])])for(let i=0;i<20;i++)for(const side of [-1,1]){
  const angle=i*Math.PI/10
  let cost=extra,left=21
  // No later sample can earn back more than half a point.
  sweep:for(const part of [1,0]){
   const n=part?8:13
   for(let j=0;j<n;j++){
    if(best&&cost-.5*left-- >best.cost)break sweep
    const u=j/(n-1),p=filmPoint(shot,part,u,angle,side,reach)
    const x=focus.x+p.x,y=focus.y+p.y,z=Math.max(focus.z+p.z,floor(x,y)+shot.clear)
    if(blocked(x,y,z))cost+=8
    if(hidden(x,y,z))cost+=part?4:.6+2.4*u*u
    // A steep look down hides the setting, so prefer gentler ground.
    cost+=.7*Math.max(0,(z-focus.z)/Math.hypot(p.x,p.y)-.75)
    // A slope that fills the frame behind the target hides the landscape.
    if(wall)cost+=1.6*wall(x,y,z)
    if(!part)cost-=.16*Math.min(2,trees?.(x,y)||0)
    if(light)cost-=.11*(Math.sin(p.a)*light[0]+Math.cos(p.a)*light[1])
    if(behind)cost+=.9*(1+(Math.sin(p.a)*behind[0]+Math.cos(p.a)*behind[1]))
   }
  }
  if(!best||cost<best.cost)best={angle,side,reach,cost,shot}
 }
 return best
}
globalThis.questFilm=(()=>{
 const times=[5.4,4.6],fade=.34,key='nmc.questFilms'
 let enabled=true,film=null,pending=null,root,parts
 try{enabled=localStorage.getItem(key)!=='0'}catch{}
 const still=()=>!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
 const mesh=()=>alpine.hydro()
 function build(){
  if(root)return
  root=document.createElement('div')
  root.id='questFilm'
  root.setAttribute('role','dialog');root.setAttribute('aria-label','Quest introduction')
  root.innerHTML='<i class="qf-bar"></i><i class="qf-bar"></i><div class="qf-mark" hidden><i></i><span></span></div><div class="qf-card"><small></small><h2></h2><p></p></div><div class="qf-black"></div><button class="qf-skip">Skip<kbd></kbd></button>'
  const part=c=>root.querySelector('.qf-'+c)
  parts={mark:part('mark'),card:part('card'),skip:part('skip')}
  parts.skip.onclick=skip
  document.body.append(root)
 }
 // The world must be at rest around the player before the camera leaves.
 function possible(){
  return started&&!s.body&&!globalThis.groundId&&!s.trip&&!s.homing&&!s.launch&&!s.skydive&&!s.exitHop&&
   !globalThis.godMode?.active&&!earthChart.travelling&&!!mesh()
 }
 // Offer a film. It starts as soon as the menus are closed.
 function play(quest,force=false){
  if(!quest?.target||!enabled&&!force)return false
  pending={quest,owner:s,until:force?Infinity:performance.now()+600000}
  return true
 }
 function cancel(id){if(pending?.quest.id===id)pending=null}
 function begin({quest}){
  if(!possible())return
  build()
  const {target}=quest,[x,y]=alpine.local(s)
  film={quest,owner:s,target:{...target},phase:'out',time:0,frames:0,from:{x,y},still:still()}
  keys={};drag=null;joyX=joyY=0
  if(document.pointerLockElement)document.exitPointerLock()
  const d=Math.hypot(target.x-x,target.y-y)
  const where=d<25?'Right here':(d<1000?Math.round(d/10)*10+' m ':(d/1000).toFixed(d<10000?1:0)+' km ')+
   ['north','north-east','east','south-east','south','south-west','west','north-west'][(Math.round(Math.atan2(target.x-x,target.y-y)*4/Math.PI)+8)%8]
  const [tag,title,text]=parts.card.children
  tag.textContent=(quest.tag||'New quest')+'  ·  '+where
  title.textContent=quest.name;text.textContent=quest.goal||''
  parts.mark.lastChild.textContent=target.name||''
  parts.mark.hidden=true
  parts.skip.lastChild.textContent=pad.using?pad.legend('A'):mobileDisplay?'':'Space'
  root.dataset.phase='out'
  document.body.classList.add('questFilm')
  parts.skip.focus({preventScroll:true})
 }
 function finish(){
  if(!film)return
  film=null
  document.body.classList.remove('questFilm')
  root.dataset.phase='done'
  parts.mark.hidden=true
  parts.skip.blur()
  keys={};joyX=joyY=0
 }
 function skip(){
  if(!film||film.phase==='leave')return
  if(film.phase==='out')return finish()
  film.phase='leave';film.time=0;root.dataset.phase='leave'
 }
 // Follow one real animal. The same individual is still there on arrival.
 function follow(){
  const {target}=film
  if(target.kind!=='animal')return
  const found=trail.nearby().find(o=>o.id===film.id&&o.type===target.type)
  if(found)film.animal=found
 }
 // Cast the lead from the herd at the target: an adult in clear view.
 function cast(){
  const {target}=film
  if(target.kind!=='animal')return plan()
  const herd=trail.nearby().filter(o=>o.type===target.type&&!o.kind&&!o.ref&&!o.down&&Math.hypot(o.x-target.x,o.y-target.y)<130)
  const merit=o=>o.k-.025*Math.hypot(o.x-target.x,o.y-target.y)
  let best=null
  for(const o of herd.sort((a,b)=>merit(b)-merit(a)).slice(0,3)){
   film.animal=o;film.id=o.id;film.size=o.k
   const score=plan().cost-3*merit(o)
   if(!best||score<best.score)best={o,score}
  }
  if(best){film.animal=best.o;film.id=best.o.id;film.size=best.o.k}
  return plan()
 }
 function focusPoint(){
  const m=mesh(),{target,animal}=film
  if(animal)return {x:animal.x,y:animal.y,z:animal.z}
  if(target.kind==='wreck')return {x:target.x,y:target.y,z:target.z}
  const ground=m.terrainLevel(target.x,target.y)
  return {x:target.x,y:target.y,z:(target.kind==='animal'?1:Math.min(8,.6+.09*(target.radius||0)))+
   (target.kind==='place'?Math.max(ground,m.footing(target.x,target.y,ground+1.5)):ground)}
 }
 // `room` keeps the lens out of low fir branches, which reach well past
 // the trunk that the engine reports.
 function blocked(x,y,z,room){
  const m=mesh()
  room??=z>m.terrainLevel(x,y)+4?5.2:3.4
  if(film.target.kind==='wreck')return !!m.oceanStructure?.(x,y,z,1.6)
  const a=Math.floor(x),b=Math.floor(y)
  return !!(m.treeNear(x,y,room)||m.solidAt(a,b,Math.floor(z))||m.footing(x,y,z+.3)>z-.5||m.ceiling(x,y,z-.4)<z+(room>3?60:.6))
 }
 function hidden(x,y,z,f){
  const m=mesh(),d=Math.hypot(f.x-x,f.y-y,f.z-z),wet=film.target.kind==='wreck'
  const n=Math.min(26,Math.ceil(d/1.6)),end=1-Math.min(.5,(film.target.radius||1.2)/d)
  for(let i=1;i<n;i++){
   const t=i/n
   if(t>end)break
   const u=x+(f.x-x)*t,v=y+(f.y-y)*t,h=z+(f.z-z)*t
   if(wet){if(m.oceanStructure?.(u,v,h,.3))return true;continue}
   const ground=m.terrainLevel(u,v)
   if(ground>h||m.solidAt(Math.floor(u),Math.floor(v),Math.floor(h))||h<ground+9&&m.treeNear(u,v,h<ground+4?1.9:.9))return true
  }
  return false
 }
 // How far the ground behind the target rises above the lens, 0–1.
 function wall(x,y,z,f){
  const dx=f.x-x,dy=f.y-y,d=Math.hypot(dx,dy)||1
  let rise=0
  for(const far of [12,30,60,110])rise=Math.max(rise,(mesh().terrainLevel(f.x+dx/d*far,f.y+dy/d*far)-z)/(d+far))
  return Math.min(1,rise*2.5)
 }
 const floor=(x,y)=>film.target.kind==='wreck'?mesh().oceanFloor(x,y):mesh().terrainLevel(x,y)
 function plan(){
  const m=mesh(),f=film.focus=focusPoint(),{kind,radius=8,behind}=film.target
  film.shot=(film.animal||kind!=='animal'?filmShots[kind]:filmShots.water)(film.size||1,radius)
  const sun=view(s).sun,flat=Math.hypot(sun[0],sun[1])
  film.path=filmPlan(film.shot,f,{floor,blocked:(x,y,z)=>blocked(x,y,z),hidden:(x,y,z)=>hidden(x,y,z,f),behind,
   wall:kind==='place'?(x,y,z)=>wall(x,y,z,f):null,
   trees:kind==='wreck'?null:(x,y)=>m.treeNear(x,y,6),light:sun[2]>-.05&&flat>.05?[sun[0]/flat,sun[1]/flat]:null})
  film.shot=film.path.shot
  film.part=film.still?1:0;film.shotTime=0;film.lift=null;film.boom=1
  return film.path
 }
 function camera(dt){
  const m=mesh(),{shot,path,part,focus}=film,sea=film.target.kind==='wreck'
  const goal=focusPoint(),blend=1-Math.exp(-dt*3.2)
  for(const k of ['x','y','z'])focus[k]+=(goal[k]-focus[k])*blend
  const u=film.still?.5:film.shotTime/times[part],p=filmPoint(shot,part,u,path.angle,path.side,path.reach)
  let x=focus.x+p.x*film.boom,y=focus.y+p.y*film.boom
  // The target may walk behind a tree or a wall. Draw the boom in smoothly.
  const wanted=focus.z+p.z,want=Math.max(wanted,floor(x,y)+shot.clear)
  if(part&&blocked(x,y,want,2.2))film.boom=Math.max(.6,film.boom-dt*.5)
  else film.boom=Math.min(1,film.boom+dt*.06)
  film.lift=film.lift==null?want:film.lift+(want-film.lift)*(1-Math.exp(-dt*2.6))
  let z=Math.max(film.lift,floor(x,y)+.65*shot.clear)
  if(sea)z=Math.min(z,-3)
  const dx=focus.x-x,dy=focus.y-y,d=Math.hypot(dx,dy)
  const ground=floor(x,y)
  // Keep the horizon in the glide. The orbit centres on the target.
  const pitch=Math.atan2(z-focus.z,d)*(part?.93:.86)
  const q=earthStudio.surveyCamera(HOME_LAT+y/R,HOME_LON+x/(R*Math.cos(HOME_LAT)),z-ground,Math.atan2(dx,dy),pitch,false)
  q.anchor=ground
  q.film=q.mirror=q.pinFlight=q.zooCam=true;q.tune=[0,0,0,0]
  q.fov=part?1.02-.1*filmEase(u):1.2
  q.weather=q.surveyWeather
  q.noClouds=typeof trials!=='undefined'&&!!trials.noClouds
  q.aerial=true
  if(sea){
   const a=film.target
   q.weather=[-1,0,0,0];q.noClouds=true
   q.submarine={x:x-a.x,y:y-a.y,z:z-a.z,yaw:a.yaw}
  }else if(q.sun[2]<.06){
   // At night a target would be a dark shape. Film it in low morning sun.
   q.sun=unit([-.72,.4,.42]);q.light=toBasis(q.basis,q.sun)
  }
  const [px,py]=[film.from.x,film.from.y]
  if(!sea&&s.walk&&!s.rover&&!s.riding&&!s.swim&&Math.hypot(px-x,py-y)<200)
   q.observer={x:px,y:py,z:s.feet+(s.jump||0),yaw:s.yaw}
  film.pose=q
  mark(q,x,y,z,part)
 }
 // Point at the target in the second shot.
 function mark(q,x,y,z,part){
  const f=film.focus,top=film.animal?.75*film.size+.45:1.2
  const rel=[f.x-x,f.y-y,f.z+top-z],dot=b=>b[0]*rel[0]+b[1]*rel[1]+b[2]*rel[2]
  const depth=dot(q.basis[2]),show=!!part&&film.phase==='show'&&depth>.5
  parts.mark.hidden=!show
  if(!show)return
  const k=innerHeight/(q.fov*depth)
  parts.mark.style.transform='translate('+(innerWidth*.5+k*dot(q.basis[0]))+'px,'+(innerHeight*.5-k*dot(q.basis[1]))+'px)'
 }
 // Returns true while the film owns the frame.
 function step(dt){
  if(!film&&pending){
   const next=pending
   if(next.owner!==s||performance.now()>next.until)pending=null
   else if(started&&!panel&&!paused){pending=null;begin(next)}
  }
  if(!film)return false
  if(film.owner!==s||panel||s.trip){finish();return false}
  // Loading a new view can stall one frame. Do not spend the shot on it.
  dt=Math.min(.2,dt)
  film.time+=dt
  if(film.phase==='out'){
   if(film.time<fade)return true
   film.phase='load';film.time=0
  }
  s.time+=dt;globalThis.livingClock?.step(dt,s)
  if(film.phase==='load'){
   // Build the ground, trees and animals behind the black frame.
   film.frames++
   if(!film.path)plan()
   camera(0)
   if(film.frames<9||film.frames<20&&dt>.05)return true
   cast();camera(0)
   film.phase='show';film.time=0;root.dataset.phase='show'
   return true
  }
  follow()
  if(film.phase==='leave'){
   camera(dt)
   if(film.time>=fade)finish()
   return !!film
  }
  film.shotTime+=dt
  if(film.shotTime>=times[film.part]){
   if(film.part){film.phase='leave';film.time=0;root.dataset.phase='leave'}
   else{film.part=1;film.shotTime=0;film.lift=null}
  }
  camera(dt)
  return true
 }
 function input(pressed){
  if(pressed[0]||pressed[1])skip()
 }
 function button(){
  const b=$('questFilms')
  if(!b)return
  const show=()=>{b.textContent='Quest cinematics · '+(enabled?'On':'Off');b.setAttribute('aria-pressed',String(enabled))}
  b.onclick=()=>{
   enabled=!enabled;show()
   try{localStorage.setItem(key,enabled?'1':'0')}catch{}
  }
  show()
 }
 if(typeof window!=='undefined')window.addEventListener('keydown',e=>{
  if(!film||paused||e.code==='KeyP')return
  e.preventDefault();e.stopImmediatePropagation()
  if(!e.repeat&&['Escape','Enter','NumpadEnter','Space'].includes(e.code))skip()
 },true)
 button()
 return {play,cancel,step,skip,pad:input,get active(){return !!film},get pose(){return film?.pose},get phase(){return film?.phase||''},
  get target(){return film?.focus},get enabled(){return enabled}}
})()
