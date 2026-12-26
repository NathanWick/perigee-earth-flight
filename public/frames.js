// This sits on or in that, so it moves with it. One rule for a sailor on a
// deck, a cow in the hold, a flag in a hand, a crate that fell onto a cart and
// whatever is thought of next. Nothing here knows what carries or is carried.
//
// A carrier has a place `p` and three `axes`, forward, right and up. One that
// is drawn between two steps has them in `shown`, and none while a step runs. What rests on it keeps
//  rest={of,at,turn,level}
// `at` in metres forward, right and up from the carrier's middle, `turn` in
// radians against its heading, and `level` for what hangs upright, however the
// carrier leans. That place is the truth, and where it is in the world follows.
//
// A vehicle is one as well (`carriers` in buggy.js). The engine moves whole
// buildings by the same rule in source/frames.h.
globalThis.frames=(()=>{
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],pose=a=>a.shown||a,upright=[[1,0,0],[0,1,0],[0,0,1]]
 const world=(a,at)=>{const {p,axes:[f,r,u]}=pose(a);return p.map((n,i)=>n+f[i]*at[0]+r[i]*at[1]+u[i]*at[2])}
 const local=(a,w)=>{const {p,axes}=pose(a),d=w.map((n,i)=>n-p[i]);return axes.map(x=>dot(x,d))}
 // Compass heading.
 const course=a=>{const f=pose(a).axes[0];return Math.atan2(f[0],f[1])}
 // How fast the carrier itself moves at a place in the world.
 function pace(a,w){
  const {p}=pose(a),v=a.v||[0,0,0],spin=a.body?.spin||a.w?.[2]||0
  return [v[0]-spin*(w[1]-p[1]),v[1]+spin*(w[0]-p[0]),v[2]]
 }
 // From now on it goes along. A carrier that is carried itself is no matter.
 function rest(o,of,at,turn=0,level=false){o.rest={of,at,turn,level};return o}
 // Where its carrier has taken it, at its own place or at another one.
 function seen(o,at=o.rest.at){
  const {of,turn,level,loose}=o.rest
  if(level){const {p}=pose(of);return {p:[p[0]+at[0],p[1]+at[1],p[2]+at[2]],axes:o.axes}}
  if(loose)return {p:world(of,at),axes:o.axes}
  const [f,r,u]=pose(of).axes,c=Math.cos(turn),s=Math.sin(turn)
  return {p:world(of,at),axes:[f.map((v,i)=>v*c+r[i]*s),r.map((v,i)=>v*c-f[i]*s),u]}
 }
 // Puts it there.
 const follow=o=>Object.assign(o,seen(o))
 // A loose thing on a carrier: it is taken along, and turned, by what the
 // carrier did since `lie`. Its speed `v` is measured on the deck meanwhile.
 function take(o){
  const {of,at,way}=o.rest,now=course(of),d=Math.atan2(Math.sin(way-now),Math.cos(way-now)),c=Math.cos(d),s=Math.sin(d),go=v=>[v[0]*c-v[1]*s,v[0]*s+v[1]*c,v[2]]
  o.p=world(of,at)
  if(Math.abs(d)>1e-7){o.v=go(o.v);o.axes=o.axes.map(go);if(o.face)o.face=go(o.face)}
  o.rest.way=now
 }
 // Where it lies now. New on a carrier, it brings only the difference in speed.
 function lie(o,of){
  if(o.rest?.of!==of){if(o.rest)free(o);const v=pace(of,o.p);o.v=o.v.map((n,i)=>n-v[i]);o.rest={of,loose:true}}
  o.rest.at=local(of,o.p);o.rest.way=course(of)
 }
 // It lets go and keeps the way it had, its own and that of the carrier.
 function free(o){
  const of=o.rest?.of;o.rest=undefined
  if(of){const v=pace(of,o.p);o.v=o.v.map((n,i)=>n+v[i])}
  return o
 }
 // Does it, by however many steps, rest on that one?
 function on(o,that){for(let q=o,n=0;q?.rest&&n<8;n++){q=q.rest.of;if(q===that)return true}return false}
 // The carrier under a place, the highest there is: {of,at,z}, or nothing. It may
 // reach `rise` above the place, as for whatever is set down on it. For carriers
 // that know the height of their top, `top(forward,right)`.
 function under(list,w,rise=.1){
  let best=null
  for(const of of list){
   const b=of.body?.box;if(!of.top||!b||of.gone)continue
   const at=local(of,w);if(at[0]>b.front||at[0]<b.back||at[1]>b.right||at[1]<b.left)continue
   at[2]=of.top(at[0],at[1]);const z=world(of,at)[2]
   if(z<=w[2]+rise&&!(best?.z>=z))best={of,at,z}
  }
  return best
 }
 // How well a bed holds what lies on it, as a share of its weight: ribs, rims
 // and straps included, so a brisk start loses nothing.
 const grip=.9
 // One moment of a loose thing on such a carrier: it goes along, slides when
 // the carrier brakes, turns or leans harder than it grips, and stays on top.
 // `was` is the carrier's speed the moment before. False once it is over the edge.
 function lug(o,was,dt,pull){
  take(o)
  const {of}=o.rest,v=of.v||[0,0,0],up=pose(of).axes[2]
  if(dt>0){
   for(let i=0;i<2;i++)o.v[i]+=was[i]-v[i]+pull*up[i]*dt
   const speed=Math.hypot(o.v[0],o.v[1]),k=speed?Math.max(0,1-grip*pull*dt/speed):0
   o.v=[o.v[0]*k,o.v[1]*k,0]
   // What rises steeply ahead, a cab behind the bed, is a wall to it.
   const from=o.p,far=Math.hypot(o.v[0],o.v[1])*dt,to=[from[0]+o.v[0]*dt,from[1]+o.v[1]*dt,from[2]]
   const ahead=under([of],to,9)
   if(ahead&&far>1e-4&&ahead.at[2]-local(of,from)[2]>.02+.35*far)o.v=[0,0,0]
   else o.p=to
  }
  const on=under([of],[o.p[0],o.p[1],o.p[2]+.3],.3)
  if(on)o.p[2]=on.z
  lie(o,of)
  return !!on
 }
 return {grip,under,lug,world,local,course,pace,rest,seen,follow,take,lie,free,on,pose,upright}
})()
