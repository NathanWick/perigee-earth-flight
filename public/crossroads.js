// Bikini lagoon and the underwater test of July 1946. The engine
// (source/atoll.h, fleet.h, fleet-view.h) owns the atoll, the ships and the
// waves as functions of one clock. This file runs that clock: a countdown at
// the firing post on the beach, the burst, its sound, and the way back to a
// calm anchorage. Nothing here is saved. In a room each player has their own.
globalThis.crossroads=(()=>{
 const counting=12,ends=560,watch=90,sound=343,reach=2.9,fronts=48
 let mesh,site,phase='calm',clock=0,burst=null,heard=false,struck=-1,force=0,lastRise=0,washes=0
 const engine=()=>{
  const m=typeof alpine==='undefined'?null:alpine.hydro?.()
  if(!m?.crossroadsSite)return
  // A new world starts with a calm lagoon.
  if(m!==mesh){mesh=m;site=null;phase='calm';show()}
  return m
 }
 const home=()=>(s.body||0)===0&&!globalThis.groundId
 function place(){
  const m=engine()
  if(!m||!home())return null
  if(!site){
   const [x,y,z,bx,by,ships]=new Float64Array(m.memory.buffer,m.crossroadsSite(),6)
   if(!x)return null
   site={x,y,z,bx,by,ships}
  }
  return site
 }
 const age=()=>phase==='burst'?clock:-1
 function show(){
  mesh?.fleetClock?.(age(),+!!alpine.blastVolumes)
  mesh?.fleetPost?.(phase==='calm'?0:phase==='count'?1:2)
 }
 // Metres from the bomb to whoever watches.
 const away=()=>{
  const p=globalThis.godMode?.active&&globalThis.godMode.camera||s,[x,y]=alpine.local(p)
  return {x,y,d:Math.hypot(site.bx-x,site.by-y),pan:Math.sin(Math.atan2(site.bx-x,site.by-y)-(p.yaw||0))}
 }
 function calm(text){
  phase='calm';clock=0;burst=null;struck=-1;show()
  if(text)notify(text)
 }
 function fire(){
  // Most of its force stays in the water.
  const wave=globalThis.shockwave?.add({x:site.bx,y:site.by,r:140})?.id
  phase='burst';clock=0;heard=false;struck=-1;force=lastRise=washes=0
  burst={sea:true,kind:2,wave,x:site.bx,y:site.by,z:mesh.terrainLevel(site.bx,site.by),r:300,time:0,burst:0,front:0,wet:true,water:55,
   direction:[0,0,1],range:0,quiet:false,ring:new Float32Array(fronts),wind:globalThis.atmosphere?.wind?.(site.bx,site.by)||[0,0]}
 }
 function step(p,dt){
  if(phase==='calm'||!(dt>0)||held)return
  if(!place())return calm()
  const {x,y,d,pan}=away()
  // Nobody is left to see it.
  if(d>150000)return calm()
  const before=clock
  clock+=dt
  if(phase==='count'){
   const left=counting-clock,was=counting-before
   if(left<=0){fire();clock=-left}
   else{
    if(Math.ceil(left)!==Math.ceil(was)){
     const n=Math.ceil(left)
     if(typeof trailSound==='function'&&n<=10)trailSound('instrument',n<=3?1.3:1)
     if(n===10||n===5||n<=3)notify(n+(n===10?' seconds · Watch the ships':''))
    }
    return show()
   }
  }
  if(clock>=ends){
   // The sunken ships stay down until the next test is prepared.
   clock=ends;burst=null
   return show()
  }
  burst.time=clock;burst.front=sound*clock
  // Bombs and rocks that go off nearby blow its cloud about.
  if(globalThis.shockwave?.active)globalThis.blastModel?.buffet(burst,blastModel.shape(burst),clock,dt,0,shockwave.sweep)
  // The sea carries the shock to the beach well before the air does.
  if(before<d/1500&&clock>=d/1500&&d<12000)globalThis.groundTremor?.(Math.min(.8,900/(d+400)),Math.min(4,d/sound-d/1500))
  if(!heard&&burst.front>=d){
   heard=true
   if(d<60000){
    if(typeof trailSound==='function')trailSound('seaImpact',.9,d,{power:4,pan,small:false})
    struck=clock;force=Math.min(1,1.5/(1+(d/1700)**2))
    if(!globalThis.worldEvents?.soft)globalThis.instruments?.quake?.(force,true)
   }
   if(d<900&&!globalThis.godMode?.active&&globalThis.trail?.eventHit?.(Math.ceil(120*(1-d/1000)),1,'Atomic bomb'))return calm()
  }
  // Each swell that reaches the listener breaks once.
  const rise=mesh.fleetWave(x,y)
  if(rise>.5&&lastRise<=.5&&washes<14&&p.walk&&!globalThis.godMode?.active){
   washes++
   if(typeof trailSound==='function')trailSound('splash',.62+.1*Math.random())
  }
  lastRise=rise
  show()
 }
 // The pressure front rocks the camera once and leaves a short tremble.
 function kick(p){
  const t=clock-struck
  if(phase!=='burst'||struck<0||t>5||!p.walk||globalThis.worldEvents?.soft)return
  const k=force*Math.exp(-1.9*t),pitch=k*(.03*Math.exp(-5*t)*Math.sin(Math.min(Math.PI,14*t))+.007*Math.sin(35*t)),roll=k*.006*Math.sin(27*t+.6)
  const turn=(a,b,angle)=>{
   const c=Math.cos(angle),n=Math.sin(angle)
   return [a.map((v,i)=>v*c-b[i]*n),b.map((v,i)=>v*c+a[i]*n)]
  }
  let [right,up,front]=p.basis
  ;[up,front]=turn(up,front,pitch);[right,up]=turn(right,up,roll)
  p.basis=[right,up,front]
 }
 // What the volume pass draws, in the shape of worldEvents.blasts.
 function blasts(){
  if(phase!=='burst'||!burst||!home())return []
  const R=burst.front
  burst.quiet=R>12000;burst.event='crossroads'
  if(!burst.quiet)for(let i=0;i<fronts;i++){
   const a=(i/fronts-.5)*2*Math.PI
   burst.ring[i]=mesh.terrainLevel(burst.x+R*Math.cos(a),burst.y+R*Math.sin(a))-burst.z
  }
  return [burst]
 }
 // The firing box answers like a door: near enough to reach, and in view.
 function use(x,y){
  const at=place()
  // The same button jumps. Leave the first minutes of the show alone.
  if(!at||phase==='burst'&&clock<watch)return null
  const range=Math.hypot(at.x-x,at.y-y)
  const box=range>reach?null:aiming.pick('post',aiming.line(s.feet??at.z,mesh),[{key:'crossroads',x:at.x,y:at.y,z:at.z,h:1.5,r:.3,range,facing:.42,open:true}])
  if(!box)return null
  return {aim:box.aim,label:phase==='calm'?'Set off the bomb':phase==='count'?'Stop the countdown':'Bring the fleet back',post:true,range}
 }
 function press(){
  if(!place()||phase==='count'&&clock<1)return
  if(phase==='calm'){
   phase='count';clock=0;show()
   globalThis.blastAudio?.warm?.(typeof ac==='undefined'?null:ac)
   alpine.warmBlasts?.(true)
   notify('Countdown started · Look out over the lagoon')
  }else calm(phase==='count'?'Countdown stopped':'The fleet is back at anchor')
  // The plunger in the picture stands here, for the glove.
  const {x,y,z}=site
  return {at:()=>[x,y,z+1.35]}
 }
 let held=false
 const running=()=>phase==='count'||phase==='burst'&&clock<ends
 const timing=()=>running()?phase==='count'?{gone:clock}:{gone:clock,left:ends-clock}:null
 ;(globalThis.eventSources??=[]).push({id:'crossroads',name:'Bikini Atoll test',active:running,
  detail:()=>phase==='count'?'Countdown':'Waves and mist',timing,hold(on){held=!!on}})
 // For the card on the map and the diagnostics tool.
 const report=()=>running()&&home()&&place()?{x:site.bx,y:site.by,r:1400,age:phase==='burst'?clock:null,left:phase==='burst'?ends-clock:null,
  what:phase==='count'?'The countdown is running.':'Water, waves and mist are running their course among the ships.',note:phase==='count'?'Goes off in about '+Math.ceil(counting-clock)+' seconds':''}:null
 return {step,kick,report,blasts,use,press,timing,get phase(){return phase},get age(){return age()},
  get places(){
   const at=place()
   return at?[{id:'bikini',name:'Bikini Atoll',place:'The 1946 fleet and its atomic test',landmark:true,x:at.x+2.1,y:at.y-.9,
    yaw:Math.atan2(at.bx-at.x,at.by-at.y),tilt:-.02,icon:'M3 26q4-3 8 0t8 0 8 0M6 22 8 17h15l3 5M14 17v-5h5v5M16 12V6M11 6q5-5 10 0'}]:[]
  }}
})()
