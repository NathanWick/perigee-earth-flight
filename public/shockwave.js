// The wind of an explosion as one shared force. Whatever blows up adds a wave
// here. It runs out from the burst at the speed of sound, pushes outward for
// a moment and then sucks a little air back. source/storms.h holds the wind
// itself, and alpine.flow hands it to everything that feels a tornado: people,
// animals, vehicles, boats, timber and loose things. The surface shader bends
// trees and grass with the same numbers. Nothing here is saved.
//
// Waves also meet each other. Where two fronts touch, the squeezed air sends
// out a third one, and a front that runs into the hot cloud of another blast is
// thrown back by it. `echoes` holds these. They are waves like any other, only
// weaker, so two bombs are heard as up to five booms. An echo makes no echoes.
globalThis.shockwave=(()=>{
 const speed=343,slots=8,farthest=12000,linger=45
 const waves=[],echoes=[],mostEchoes=12
 let view=null,sent=0,struck=null,serial=0,clock=0,lastBoom=-9
 const engine=()=>typeof alpine!=='undefined'?alpine.hydro():null
 const sat=v=>Math.min(1,Math.max(0,v))
 // Peak wind in m/s at a distance. Large bursts reach farther in proportion,
 // so distance counts in crater radii. Keep in step with weather::Shock.
 const peak=(r,d)=>{const k=Math.max(.5,d/r);return Math.max(0,Math.min(110,250/(k*Math.sqrt(Math.sqrt(k))))-2)}
 // Seconds of outward push.
 const push=(r,d)=>Math.min(3.5,.35+.0011*r+.00012*d)
 const reach=r=>Math.min(farthest,47*r)
 const range=(w,x,y,h=0)=>Math.hypot(x-w.x,y-w.y,h-w.burst)
 // burst: height above the ground. rate: how fast its clock runs. age: below
 // zero for one that goes off within the step that is about to follow. clock:
 // the age of a blast that keeps to a story's time, or null once it is over.
 function add({x,y,r,burst=0,rate=1,age=0,clock=null}){
  if(![x,y,r,burst,age].every(Number.isFinite)||r<=0)return null
  const w={x,y,r,burst,rate,age,clock,before:age,id:++serial,met:new Set()}
  if(waves.length>=slots){
   // A shower has more strikes than slots. The weakest one gives way.
   const least=waves.reduce((a,b)=>b.r*(1-b.age/60)<a.r*(1-a.age/60)?b:a)
   if(least.r*(1-least.age/60)>r)return null
   waves.splice(waves.indexOf(least),1)
  }
  waves.push(w);publish()
  if(typeof trail!=='undefined')trail.noise?.([x,y,burst],10*r)
  return w
 }
 function publish(){
  const m=engine()
  if(!m?.shockData)return
  view=new Float32Array(m.memory.buffer,m.shockData(),1+5*slots)
  // Echoes take the slots that the blasts themselves leave free.
  const felt=everything().slice(0,slots)
  felt.forEach((w,i)=>view.set([w.x,w.y,w.burst,w.r,w.age],1+5*i))
  view[0]=sent=felt.length
 }
 const everything=()=>echoes.length?[...waves,...echoes]:waves
 function clear(){waves.length=echoes.length=0;struck=null;if(sent)publish()}
 function step(q,dt,jump=false){
  // The wind belongs to its strike, so pausing strikes holds it too.
  if(!waves.length||globalThis.eventWatch?.held?.('strikes'))return
  if(jump||q.trip||(q.body||0)!==(globalThis.groundId||0))return clear()
  clock+=dt
  for(const w of everything()){w.before=w.age;const told=w.clock?.();w.age=told==null?w.age+dt*w.rate:Math.max(w.age,told)}
  for(const list of [waves,echoes])for(let i=list.length;i--;)if(list[i].age>reach(list[i].r)/speed+linger)list.splice(i,1)
  if(waves.length>1)meet()
  publish()
  globalThis.things?.gust()
  if(q.walk&&typeof alpine!=='undefined'){
   const hit=crossed(...alpine.local(q),q.jump||0)
   if(hit&&!(struck?.wind>=hit.wind))struck=hit
  }
  if(typeof alpine!=='undefined')listen(q)
 }
 // A new wave from a place in the air, `late` seconds after it began.
 function echo(kind,x,y,burst,r,late,rate,loud,of=0){
  if(r<8||loud<.08)return
  const w={x,y,r,burst,rate,age:late,before:0,kind,loud,of}
  if(echoes.length>=mostEchoes){
   const least=echoes.reduce((a,b)=>b.loud<a.loud?b:a)
   if(least.loud>=loud)return
   echoes.splice(echoes.indexOf(least),1)
  }
  echoes.push(w);echoes.sort((a,b)=>b.r-a.r)
 }
 // How long the cloud of a blast stays hot enough to throw a front back.
 const glows=r=>4+.015*r
 function meet(){
  for(let i=0;i<waves.length;i++)for(let j=i+1;j<waves.length;j++){
   const a=waves[i],b=waves[j],d=Math.hypot(b.x-a.x,b.y-a.y,b.burst-a.burst)
   if(d<1)continue
   const fa=speed*a.age,fb=speed*b.age,over=fa+fb-d,rate=Math.max(a.rate,b.rate)
   if(!a.met.has(b.id)&&over>=0){
    a.met.add(b.id)
    // The younger one may have gone off inside the front of the older.
    const pa=fa-over/2,pb=d-pa,f=pa/d
    if(pa>0&&pb>0){
     const force=Math.min(1,Math.min(peak(a.r,pa),peak(b.r,pb))/50)
     echo('meeting',a.x+(b.x-a.x)*f,a.y+(b.y-a.y)*f,a.burst+(b.burst-a.burst)*f,.6*Math.sqrt(a.r*b.r)*force,over/2/speed,rate,.95*force)
    }
   }
   for(const [from,at] of [[a,b],[b,a]]){
    const late=speed*from.age-d
    if(late<0||speed*from.before>=d||at.age<=late/speed||at.age>glows(at.r))continue
    const force=Math.min(1,peak(from.r,d)/50)
    echo('rebound',at.x,at.y,at.burst,.45*Math.min(from.r,at.r)*force,late/speed,rate,.6*force,at.id)
   }
  }
 }
 // What the player hears beside the blasts themselves, which their events
 // play: echoes, and high up the same front again as the ground returns it.
 function listen(q){
  const [x,y]=alpine.local(q),h=q.walk?q.jump||0:q.h||0
  let best=null
  const hear=(w,d,loud)=>{
   if(speed*w.before>=d||speed*w.age<d)return false
   if(loud>(best?.loud||0))best={loud,d,w}
   return true
  }
  for(const w of waves){
   const d=range(w,x,y,h)
   // Fronts closer together than the ear can part are one boom.
   if(speed*w.before<d&&speed*w.age>=d)lastBoom=clock
   const back=Math.hypot(x-w.x,y-w.y,h+w.burst)
   if(back-d>.14*speed)hear(w,back,.55*Math.min(1,peak(w.r,back)/30))
  }
  for(const w of echoes)hear(w,range(w,x,y,h),w.loud)
  if(!best||best.loud<.08||clock-lastBoom<.14)return
  lastBoom=clock
  const {w,d,loud}=best,near=peak(w.r,d)
  if(typeof trailSound==='function')
   trailSound(w.r>180?'nuclear':'meteor',1,d,{power:Math.max(1,Math.min(5,Math.log2(w.r/80))),small:true,echo:loud,
    pan:Math.sin(Math.atan2(w.x-x,w.y-y)-(q.yaw||0))})
  globalThis.worldEvents?.jolt?.(Math.min(.7,near/90)*loud)
 }
 // The strongest echoes for the picture, with the land under each front.
 const parts=48
 function rings(m,most=2){
  return echoes.slice(0,most).map(w=>{
   const front=speed*w.age,R=Math.sqrt(Math.max(0,front**2-w.burst**2))
   w.z??=m.terrainLevel(w.x,w.y);w.ring??=new Float32Array(parts)
   if(front<12000)for(let i=0;i<parts;i++){const a=(i/parts-.5)*2*Math.PI;w.ring[i]=m.terrainLevel(w.x+R*Math.cos(a),w.y+R*Math.sin(a))-w.z}
   return {...w,front}
  })
 }
 // Whether an echo is about to be heard here, or was a moment ago.
 function due(x,y,h=0,within=6){
  for(const w of echoes){const t=range(w,x,y,h)/speed-w.age;if(t>-3&&t<within)return true}
  return false
 }
 // The front that crossed this point during the last step, if any.
 function crossed(x,y,h=0){
  let best=null
  for(const w of waves){
   const d=range(w,x,y,h)
   if(speed*w.before>=d||speed*w.age<d)continue
   const wind=peak(w.r,d)
   if(wind>0&&!(best?.wind>=wind))best={wind,time:push(w.r,d),nx:(x-w.x)/Math.max(1,d),ny:(y-w.y)/Math.max(1,d)}
  }
  return best
 }
 // The front that reached the player since the last call. Several steps can
 // pass between two frames.
 function take(){const hit=struck;struck=null;return hit}
 // The hardest wind of a front that came by here in the last `span` seconds,
 // [east, north, up], or null. The push itself lasts less than a second, so
 // whoever looks only now and then, or on a slow computer, would miss it.
 function passed(x,y,h=0,span=.3){
  let best=null,top=0
  for(const w of everything()){
   const d=range(w,x,y,h),t=(w.age-d/speed)/(w.rate||1),wind=peak(w.r,d)
   // A slow frame can be longer than the asker knows.
   if(t>=0&&t<=Math.max(span,1.5*(w.age-w.before)/(w.rate||1))&&wind>top){top=wind;best=[wind*(x-w.x)/Math.max(1,d),wind*(y-w.y)/Math.max(1,d),0]}
  }
  return best
 }
 // Whether air may be moving here now. Cheap enough to ask for every object.
 function near(x,y,h=0){
  for(const w of everything()){
   const d=range(w,x,y,h),t=w.age-d/speed
   if(t>0&&t<4*push(w.r,d)&&d<reach(w.r))return true
  }
  return false
 }
 // Smoke has no weight of its own. The push that rocks a tree is over in a
 // moment, but the air it set moving drifts on, longer after a larger blast.
 const drifts=(r,d)=>push(r,d)*(1+Math.min(6,r/180))
 // How much smoke one front tears away where it blows this hard, 0 to 1.
 const shreds=wind=>1-Math.exp(-((wind/45)**1.3))
 // The wave of a burst that went off here just now, or 0. Its own cloud was
 // made by it and does not feel it.
 function born(x,y){
  for(let i=waves.length;i--;){const w=waves[i];if(w.age<=.5*w.rate&&Math.hypot(x-w.x,y-w.y)<w.r)return w.id}
  return 0
 }
 // How far air at a place has been carried by the waves that crossed it, in
 // metres, and how much of the smoke in it is gone, 0 to 1. The wind drags
 // whatever floats along. New smoke, dust and steam then take its place, so
 // after some seconds a standing plume is itself again.
 function carried(x,y,h=0){
  let e=0,n=0,left=1
  for(const w of everything()){
   const d=range(w,x,y,h),t=w.age-d/speed
   if(!(t>0)||t>linger)continue
   const wind=peak(w.r,d),last=push(w.r,d),now=(1-Math.exp(-2*t/last))*Math.exp(-t/9),far=.5*wind*last*now/Math.max(1,d)
   e+=(x-w.x)*far;n+=(y-w.y)*far;left*=1-shreds(wind)*now
  }
  return [e,n,1-left]
 }
 // The same for smoke that keeps its place in the sky: metres that it moved in
 // the last dt seconds, and the part of it that was torn away in them. `own`
 // is the wave of the burst that made this smoke. `late` looks that many
 // seconds back, for steps finer than a frame. `heed` says how much of a wave
 // this smoke gives way to, 0 to 1.
 function sweep(x,y,h,dt,own=0,late=0,heed=null){
  let e=0,n=0,left=1
  if(globalThis.eventWatch?.held?.('strikes'))return [0,0,0]
  for(const w of everything()){
   if(own&&(w.id===own||w.of===own))continue
   const d=range(w,x,y,h),t=w.age-d/speed-late*w.rate,last=drifts(w.r,d)
   if(!(t>0)||t-dt*w.rate>8*last)continue
   // The tearing is done while the wind is hard, the drifting takes longer.
   const wind=peak(w.r,d),from=Math.max(0,t-dt*w.rate),part=s=>Math.exp(-from/s)-Math.exp(-t/s),share=part(last),yields=heed?heed(w):1,far=yields*.6*wind*last*share/Math.max(1,d)
   e+=(x-w.x)*far;n+=(y-w.y)*far;left*=(1-shreds(wind))**(yields*part(2*push(w.r,d)))
  }
  return [e,n,1-left]
 }
 // The strongest waves around a camera that still bend something in sight.
 function bends(x,y,most=4){
  const out=[]
  for(const w of everything()){
   const d=Math.hypot(x-w.x,y-w.y),close=Math.max(0,d-2600)
   if(w.age<close/speed||w.age>(d+2600)/speed+linger)continue
   if(peak(w.r,Math.max(close,w.r))>0)out.push([peak(w.r,d),w])
  }
  return out.sort((a,b)=>b[0]-a[0]).slice(0,most).map(e=>e[1])
 }
 return {add,step,clear,crossed,passed,carried,sweep,born,take,near,due,rings,bends,peak,shreds,push,reach,speed,linger,get active(){return waves.length>0},get waves(){return waves},get echoes(){return echoes}}
})()
