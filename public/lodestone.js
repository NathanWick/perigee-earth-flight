// The Lodestone: a beam that takes hold of anything from a distance, a stone,
// a rooted tree, a house, somebody or a Titan, carries it in front of the player and
// hurls it. It knows no kinds. things.js
// lists what can be lifted along the line of sight, and every kind gives its own
// body to pull at, so weight, fall, contacts and saves stay with the owner.
// Metres, kilograms, seconds, in the chart: east, north, up.
globalThis.lodestone=(()=>{
 const slot=18,far=26 // metres of reach, more for what is taller than that
 const near=2.2,longest=15,start=5,tau=2*Math.PI
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),size=v=>Math.hypot(...v),less=(a,b)=>a.map((n,i)=>n-b[i]),plus=(a,b,k=1)=>a.map((n,i)=>n+b[i]*k),dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0)
 let target=null,looked=-1,held=null,pulse=null,answer=''
 const flying=[]
 const say=t=>{answer=t;notify(t)}
 const busy=()=>typeof fieldcraft!=='undefined'&&(fieldcraft.seated||fieldcraft.placing||fieldcraft.hauling)||globalThis.garden?.walking||globalThis.fieldItems?.busy||globalThis.fieldItems?.holding||globalThis.cargo?.carrying
 const out=()=>typeof trail!=='undefined'&&trail.beaming&&!s.trip&&!s.exitHop&&!busy()
 // Speed at which it leaves. A stone goes like an arrow, a truck like a bus,
 // and what is very big at least about as far as it is wide.
 const launchSpeed=(kg,r=0)=>Math.max(34/(1+kg/4300),Math.min(120,Math.sqrt(12*r)))
 // The middle of the whole thing and how far it reaches from there. An outline
 // can be one limb of it, and then says where the rest is.
 const whole=o=>o.mid||aiming.middle(o),extent=o=>Math.max(.1,whole(o)[3])
 const label=o=>o.name+' · '+things.weight(o.kg)
 function look(){
  if(s.time>=looked&&s.time-looked<.07)return
  looked=s.time
  const line=aiming.line()
  target=aiming.pick('loose',line,things.loose(line,far))
 }
 // Where the held thing belongs: ahead on the line of sight, but never at the
 // player's own feet, so nobody can stand on what they carry.
 function goal(){
  const line=aiming.line(),down=clamp(-line.w,-.97,.72),flat=Math.hypot(line.u,line.v)||1,k=Math.sqrt(1-down*down)/flat
  const from=[line.x,line.y,line.z],reach=held.r+held.reach,at=plus(from,[line.u*k,line.v*k,-down],reach),m=alpine.hydro()
  const floor=Math.max(m.terrainLevel(at[0],at[1]),m.footing(at[0],at[1],at[2]+.3))
  at[2]=Math.max(at[2]+held.raise,floor+held.low+.12)
  // Something wide goes over the roofs in its way, not only over the middle.
  at[2]=Math.max(at[2],held.body.above?.(at)??-Infinity)
  return at
 }
 function grab(){
  look()
  if(!target){say(typeof room!=='undefined'&&room?'Nothing in reach · With others it holds vehicles, felled trees and loose parts':'Nothing in reach · Aim at a tree, a rock, a vehicle, a house or somebody');return true}
  const o=target,kg=o.kg
  const [x,y,z]=whole(o),line=aiming.line(),body=o.hold()
  if(!body){say(o.why||o.name+' won\'t come loose');return true}
  // Catching what is still on its way ends that flight.
  const i=flying.findIndex(f=>f.key===o.key);if(i>=0)flying.splice(i,1)
  const r=extent(o),gap=Math.hypot(x-line.x,y-line.y,z-line.z)-r
  // Something tall is taken where the player aims, low on a trunk or a leg, and
  // keeps the rest of it above that.
  const near0=clamp(Math.min(gap,start),near,longest),raise=o.mid?Math.max(0,z-line.z-line.w*(r+near0)):0
  held={body,key:o.key,name:o.name,kg,r,low:o.low??r*.55,raise,reach:near0,since:s.time,first:gap+r,stuck:0,gap:Infinity,rise:0}
  target=null;pulse={at:s.time,out:false}
  if(typeof trailSound==='function')trailSound('latch',.55)
  globalThis.instruments?.buzz('pump')
  // A phone has no room for the line of controls, so it is told here.
  say('Holding '+label(o)+(touching()?' · Tap the view to hurl':''))
  globalThis.lessons?.mark('beamhold')
  return true
 }
 const touching=()=>!(typeof pad!=='undefined'&&pad.using)&&typeof mobileDisplay!=='undefined'&&!!mobileDisplay
 const own=()=>[s.east||0,s.north||0,(s.jump||0)>.02?s.jv||0:0]
 function letGo(why='Let go'){
  if(!held)return false
  // Gently: what was swung fast is braked first.
  const v=less(held.body.velocity(),own()),speed=size(v)
  if(held.body.alive()&&speed>7)held.body.push(v.map(n=>n*(7/speed-1)))
  watch(held);held=null
  if(why)say(why)
  return true
 }
 // The place under the crosshair, past what is held. That hangs beside the
 // line of sight at times, and still has to fly where the player looks.
 function meant(){
  const line=aiming.line(),dir=[line.u,line.v,line.w],from=[line.x,line.y,line.z],m=alpine.hydro()
  const start=Math.max(held.reach+2*held.r,size(less(held.body.at(),from))+held.r)+1
  const span=46+4*held.r
  let d=things.reach(plus(from,dir,start),dir,span)?.d??span
  for(let i=0,n=1+held.r/30;i<d;i+=n){const [x,y,z]=plus(from,dir,start+i);if(z<m.terrainLevel(x,y))d=i}
  const at=plus(from,dir,start+d);at[2]+=held.raise
  return at
 }
 function hurl(){
  const {body,kg}=held,speed=launchSpeed(kg,held.r),way=less(meant(),body.at()),far=size(way)
  // High enough to make up for its fall on the way, up to a good lob.
  const want=plus(own(),way,speed/far)
  want[2]+=Math.min(.35*speed,body.pull()*far/speed/2)
  body.push(less(want,body.velocity()))
  held.thrown=true;watch(held);held=null;looked=s.time+.25;target=null
  pulse={at:s.time,out:true,force:kg/(kg+400)}
  if(typeof trailSound==='function')trailSound('launch',1.25-.6*kg/(kg+900))
  if(typeof motionFx!=='undefined')motionFx.knock?.(.35+.6*kg/(kg+600))
  globalThis.instruments?.thump(.3+.7*kg/(kg+500))
  globalThis.lessons?.mark('hurl')
  return true
 }
 // The beam holds for as long as the button that took hold stays down. `grip`
 // names that button, also after the thing slipped away or was hurled, so
 // nothing new is taken hold of before a fresh press.
 let grip=null
 function press(source='pointer'){
  if(!out())return false
  if(grip!=null)return true
  if(held)return letGo()
  grip=source;grab()
  return true
 }
 function release(source){
  if(grip==null||source&&source!==grip)return
  grip=null;letGo()
 }
 const throwIt=()=>out()&&held?hurl():false
 // A tap has no letting go: the first one takes hold, the next one hurls.
 const tap=()=>out()?held?grip==null&&s.time-held.since<.18||hurl():grab():false
 const reach=d=>{if(!held)return false;held.reach=clamp(held.reach+d,near,longest);return true}
 // Every step the body is asked for the speed of a critically damped spring to
 // its place, against its own fall. Weight sets the pace (things.heave).
 function carry(dt){
  const {body,kg}=held
  if(!body.alive())return letGo('It slipped out of the beam')
  if(!out())return letGo('Let go')
  const at=body.at(),x=less(at,goal()),v=less(body.velocity(),own()),w=things.heave(kg)*.9/(1+held.r/60),far=size(x),e=Math.exp(-w*dt)
  // From far away it comes in at a steady speed instead of a leap.
  const pull=Math.min(1,(20+.3*held.r)/(w*Math.max(.01,far))),y=x.map(n=>n*pull)
  let add=less(v.map((n,i)=>(n-w*dt*(n+w*y[i]))*e),v)
  const limit=dt*(10+6*things.heave(kg)+.4*held.r),much=size(add)
  if(much>limit)add=add.map(n=>n*limit/much)
  add[2]+=body.pull()*dt
  body.push(add)
  // Behind a wall or under a load it strains for a moment, then lets go.
  // Climbing over what is in the way is no strain.
  const high=Math.abs(x[2]),late=far>1.8+.35*held.r&&held.gap-far<.35*dt&&!(high>1&&held.rise-high>.35*dt)
  held.gap=far;held.rise=high;held.stuck=late?held.stuck+dt:Math.max(0,held.stuck-2*dt)
  if(held.stuck>1.6||size(less(at,[...alpine.local(s),at[2]]))>held.reach+4*held.r+60+Math.max(0,held.first-(s.time-held.since)*8))letGo('Something holds it · Let go')
 }
 // What leaves the beam still strikes what it meets. A body whose own physics
 // sees people, trees and walls does that by itself.
 function watch(h){
  if(!h.body.alive())return
  flying.push({...h,until:s.time+6,last:h.body.at(),still:0,hit:new Set()})
  if(flying.length>12)flying.shift()
 }
 function strike(f){
  const at=f.body.at(),v=f.body.velocity(),speed=size(v),way=less(at,f.last),length=size(way),from=f.last
  f.last=at;f.still=speed<.4&&length<.02?f.still+1:0
  if(speed<2.5||length<1e-4)return
  const dir=way.map(n=>n/length),r=Math.min(f.r*.7,1.6)
  if(!f.body.meets&&!f.body.blows){
   const mid=plus(from,way,.5)
   for(const o of things.around(mid[0],mid[1],length/2+r+3,[])){
    const who=o.id??o
    if(o.mass===Infinity&&!o.strike&&!o.push||f.hit.has(who)||o.kind==='item')continue
    for(let d=0,n=Math.max(1,Math.ceil(length/Math.max(.15,r)));d<=n;d++){
     const c=physicalBodies.point(o,...plus(from,way,d/n),r)
     if(!c||c.gap>=0)continue
     const [east,north]=o.velocity||[0,0],into=(east-v[0])*c.nx+(north-v[1])*c.ny
     if(into<1)break
     f.hit.add(who)
     let lost
     if(o.strike&&!o.push){const j=into/(1/f.kg+1/(o.mass||1e6));o.strike(-c.nx,-c.ny,j,...at);lost=j/f.kg*1.1}
     else lost=things.strike(o,-c.nx,-c.ny,into,f.kg,.25)*1.06
     f.body.push([c.nx*lost,c.ny*lost,0]);break
    }
   }
  }
  if(speed<6||f.body.kind==='vehicle'||f.body.blows)return
  // Trees, walls, street things and rocks take the blow by its momentum.
  const skip=['animal','person','vehicle','item','actor','limb','titan'];if(f.body.kind==='timber')skip.push('timber')
  const o=things.reach(from,dir,length+r,skip)
  if(!o||f.hit.has(o.name+Math.round(o.point[0])+Math.round(o.point[1])))return
  f.hit.add(o.name+Math.round(o.point[0])+Math.round(o.point[1]))
  things.land(o,things.hit('hurled',Math.sqrt(speed*f.kg/250)),true)
  if(typeof trailSound==='function')trailSound('land',.9,Math.hypot(at[0]-alpine.local(s)[0],at[1]-alpine.local(s)[1]))
  if(!f.body.meets&&f.body.alive())f.body.push(dir.map(n=>-1.3*n*dot(v,dir)))
 }
 function step(dt){
  if(!(dt>0))return
  if(held)carry(Math.min(dt,.1))
  for(let i=flying.length;i--;){
   const f=flying[i]
   if(!f.body.alive()||f.still>9||s.time>f.until||s.time<f.until-7)flying.splice(i,1)
   else strike(f)
  }
  if(!held){if(out())look();else target=null}
 }
 // The controller asks before the shared buttons do. True when this took it.
 let turning=0
 function button(pressed,btn){
  if(!out())return false
  if(pressed[7])return press('pad')
  if(!held)return false
  if(pressed[6])return hurl()
  if(pressed[1]&&!s.wings&&!s.swim)return letGo()
  if(btn[12]||btn[13]){
   const now=performance.now(),dt=Math.min(.05,(now-turning)/1000);turning=now
   return reach((btn[12]?1:-1)*Math.max(.02,dt)*6)
  }
  return false
 }
 function key(k){
  if(!out())return false
  if(k==='KeyX')return press('key')
  if(k==='Enter')return tap()
  if(!held)return false
  if(k==='Backspace')return letGo()
  if(k==='BracketLeft'||k==='BracketRight')return reach(k==='BracketRight'?1:-1)
  return false
 }
 function hint(){
  const using=typeof pad!=='undefined'&&pad.using,touch=touching()
  if(held)return label(held)+' · '+(using?pad.legend((grip?'Release RT to let go':'RT let go')+' · LT hurl · ↑↓ distance'):touch?(grip?'Lift to let go · ':'')+'Tap the view to hurl':(grip?'Release to let go':'Click to let go')+' · Right-click hurls · Wheel for distance')
  if(!target)return 'Lodestone · Aim at anything'
  return label(target)+' · '+(using?pad.legend('Hold RT to carry'):touch?'Hold Grab to carry':'Hold click to carry')
 }
 // Its own look: three strands of light, one from each prong, that wind about
 // each other and meet in a loop round the thing. Rings run home along them,
 // and run out when it is hurled.
 function draw(p,ctx,muzzle){
  const u=pulse?s.time-pulse.at:9
  if(!out()&&u>.4)return
  const show=instruments.project(p),body=held?.body
  if(!held&&target&&trail.beaming){
   const [x,y,z,r]=whole(target),a=show([x,y,z]);if(!a)return
   const edge=show([x,y,z+(target.mid?r*.5:Math.min(r,2))]),k=clamp(edge?Math.hypot(edge[0]-a[0],edge[1]-a[1]):18*dpr,13*dpr,90*dpr)
   ctx.save();ctx.lineWidth=2*dpr;ctx.strokeStyle='#8ff0dfcc'
   for(let i=0;i<3;i++){const t=i*tau/3-tau/4+.5*s.time;ctx.beginPath();ctx.arc(a[0],a[1],k,t-.32,t+.32);ctx.stroke()}
   ctx.textAlign='center';instruments.label([a[0],a[1]+k+19*dpr],label(target),'#c9fff4')
   ctx.restore()
  }
  if(!body||!body.alive()){
   if(pulse?.out&&u<.3&&muzzle){
    // The ring that throws.
    ctx.save();ctx.globalAlpha=1-u/.3;ctx.strokeStyle='#ffd98a';ctx.lineWidth=(5-14*u)*dpr
    const f=u/.3,x=muzzle[0]+(W/2-muzzle[0])*f,y=muzzle[1]+(H/2-muzzle[1])*f
    ctx.beginPath();ctx.ellipse(x,y,(10+34*f)*dpr,(7+24*f)*dpr,0,0,tau);ctx.stroke();ctx.restore()
   }
   return
  }
  const at=body.at(),b=show(at);if(!b||!muzzle)return
  const top=show([at[0],at[1],at[2]+Math.min(held.r,Math.max(2.4,held.r*.5))*.8]),r=clamp(top?Math.hypot(top[0]-b[0],top[1]-b[1]):20*dpr,9*dpr,H*.16)
  const dx=b[0]-muzzle[0],dy=b[1]-muzzle[1],l=Math.hypot(dx,dy)||1,nx=-dy/l,ny=dx/l,strain=clamp(held.stuck,0,1),shiver=1+4*strain
  const ink=strain>.3?'#ff9a6b':'#7fe9d6',grown=clamp(u/.16,0,1)
  ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineCap='round'
  const point=(j,f)=>{
   const swell=Math.sin(Math.PI*Math.min(1,f*1.05))*(7+.05*l/dpr)*dpr,turn=j*tau/3+f*5-s.time*5,off=(1-f)*6*dpr*Math.cos(j*tau/3)+swell*Math.cos(turn)*shiver*.5+f*f*r*.55*Math.cos(turn)
   return [muzzle[0]+dx*f+nx*off,muzzle[1]+dy*f+ny*off]
  }
  for(let j=0;j<3;j++)for(const [w,a] of [[7,.10],[2,.75]]){
   ctx.strokeStyle=ink;ctx.globalAlpha=a;ctx.lineWidth=w*dpr;ctx.beginPath()
   for(let i=0;i<=26;i++){const q=point(j,grown*i/26);ctx[i?'lineTo':'moveTo'](...q)}
   ctx.stroke()
  }
  // Rings on their way home.
  ctx.strokeStyle='#ffe2a0'
  for(let i=0;i<4;i++){
   const f=1-(s.time*1.1+i/4)%1,k=(3+f*Math.min(r*.5,26*dpr)/dpr)*dpr
   ctx.globalAlpha=.55*Math.sin(Math.PI*f)*grown;ctx.lineWidth=1.6*dpr
   ctx.beginPath();ctx.ellipse(muzzle[0]+dx*f,muzzle[1]+dy*f,k,k*.45,Math.atan2(ny,nx),0,tau);ctx.stroke()
  }
  ctx.strokeStyle=ink;ctx.lineWidth=2*dpr;ctx.globalAlpha=.6*grown
  for(let i=0;i<2;i++){ctx.beginPath();ctx.ellipse(b[0],b[1],r*(1.02+.05*Math.sin(s.time*4+i*2)),r*.38,s.time*(i?.7:-.9)+i,0,tau);ctx.stroke()}
  ctx.restore()
 }
 return {slot,step,press,release,tap,hurl:throwIt,button,key,reach,letGo,draw,hint,get holding(){return !!held},get gripped(){return !!held&&grip!=null},get held(){return held},get target(){return target},get flying(){return flying},get answer(){return answer},launchSpeed,far}
})()
