// The wind of an explosion as one shared force. Whatever blows up adds a wave
// here. It runs out from the burst at the speed of sound, pushes outward for
// a moment and then sucks a little air back. source/storms.h holds the wind
// itself, and alpine.gust hands it to everything that feels a tornado: people,
// animals, vehicles, boats, timber and loose things. The surface shader bends
// trees and grass with the same numbers. Nothing here is saved.
globalThis.shockwave=(()=>{
 const speed=343,slots=8,farthest=12000,linger=45
 const waves=[]
 let view=null,sent=0,struck=null
 const engine=()=>typeof alpine!=='undefined'?alpine.hydro():null
 const sat=v=>Math.min(1,Math.max(0,v))
 // Peak wind in m/s at a distance. Large bursts reach farther in proportion,
 // so distance counts in crater radii. Keep in step with weather::Shock.
 const peak=(r,d)=>{const k=Math.max(.5,d/r);return Math.max(0,Math.min(110,250/(k*Math.sqrt(Math.sqrt(k))))-2)}
 // Seconds of outward push.
 const push=(r,d)=>Math.min(3.5,.35+.0011*r+.00012*d)
 const reach=r=>Math.min(farthest,47*r)
 const range=(w,x,y,h=0)=>Math.hypot(x-w.x,y-w.y,h-w.burst)
 // burst: height above the ground. rate: how fast its clock runs.
 function add({x,y,r,burst=0,rate=1}){
  if(![x,y,r,burst].every(Number.isFinite)||r<=0)return null
  const w={x,y,r,burst,rate,age:0,before:0}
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
  waves.forEach((w,i)=>view.set([w.x,w.y,w.burst,w.r,w.age],1+5*i))
  view[0]=sent=waves.length
 }
 function clear(){waves.length=0;struck=null;if(sent)publish()}
 function step(q,dt,jump=false){
  // The wind belongs to its strike, so pausing strikes holds it too.
  if(!waves.length||globalThis.eventWatch?.held?.('strikes'))return
  if(jump||q.trip||(q.body||0)!==(globalThis.groundId||0))return clear()
  for(const w of waves){w.before=w.age;w.age+=dt*w.rate}
  for(let i=waves.length;i--;)if(waves[i].age>reach(waves[i].r)/speed+linger)waves.splice(i,1)
  publish()
  if(typeof buggy!=='undefined')buggy.blast?.()
  if(typeof giants!=='undefined')giants.blast?.()
  if(q.walk&&typeof alpine!=='undefined'){
   const hit=crossed(...alpine.local(q),q.jump||0)
   if(hit&&!(struck?.wind>=hit.wind))struck=hit
  }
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
 // Whether air may be moving here now. Cheap enough to ask for every object.
 function near(x,y,h=0){
  for(const w of waves){
   const d=range(w,x,y,h),t=w.age-d/speed
   if(t>0&&t<4*push(w.r,d)&&d<reach(w.r))return true
  }
  return false
 }
 // The strongest waves around a camera that still bend something in sight.
 function bends(x,y,most=4){
  const out=[]
  for(const w of waves){
   const d=Math.hypot(x-w.x,y-w.y),close=Math.max(0,d-2600)
   if(w.age<close/speed||w.age>(d+2600)/speed+linger)continue
   if(peak(w.r,Math.max(close,w.r))>0)out.push([peak(w.r,d),w])
  }
  return out.sort((a,b)=>b[0]-a[0]).slice(0,most).map(e=>e[1])
 }
 return {add,step,clear,crossed,take,near,bends,peak,push,reach,speed,linger,get active(){return waves.length>0},get waves(){return waves}}
})()
