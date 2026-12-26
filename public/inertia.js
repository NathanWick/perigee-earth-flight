// Atmospheric buffeting is local to the rendered hull. Advance on display
// time so fast-forward never accelerates the vibration or moves the reticle.
const motionFx=(()=>{
 let steady=false,t=0,air=0,level=0,age=0,ground=0,actor,manual,load=0,response=0
 let throttle=0,silenced=-1,shaking=0,stilled=false,timing=null,jolt=0,hitAt=-9
 // A blow that lands shakes the arm, and the head a little with it.
 const knock=force=>{jolt=force;hitAt=t}
 try{steady=((globalThis.worldVault||localStorage).getItem('perigee.steady')??String(matchMedia('(prefers-reduced-motion: reduce)').matches))==='true'}catch{}
 function reduce(v){steady=v;try{(globalThis.worldVault||localStorage).setItem('perigee.steady',String(v))}catch{}}
 function tremor(wt){
  const n=Math.floor(wt/1380)
  const seed=(Math.sin(132.54*n+31.21)+1)*.5
  return {age:wt%1380-385-631*seed,level:1+(Math.floor(2197*seed)%4),n}
 }
 liveWorld.on(6,(data,event)=>{
  if(!data){manual=null;silenced=-1;return}
  const [,strength,x,y]=data
  if(!strength){
   manual=null
   if(event.age<22)silenced=tremor(weatherTime(s)).n
  }else if(event.age<22)manual={at:event.time,strength,x,y}
 })
 function trigger(q,l){
  if(q.body||q.trip||q.h>400)return
  const [x,y]=alpine.local(q)
  liveWorld.post([6,level?0:l,x,y])
  notify(level?'Earthquake stopped':'Earthquake · Level '+l)
 }
 function update(q,dt){
  dt=Math.min(.1,dt);t+=dt
  if(actor!==q){actor=q;throttle=air=response=0}
  const earth=!q.trip&&q.body===0
  const flying=!q.trip&&!q.walk&&!q.landed
  const alt=q.walk?q.jump||0:q.h
  level=ground=age=0;timing=null
  if(earth&&alt<400){
   const pulse=tremor(weatherTime(q))
   let power=0,local=1
   if(manual){
    const [x,y]=alpine.local(q),dist=Math.hypot(x-manual.x,y-manual.y)
    const elapsed=manual.event?manual.event.time:liveWorld.now()-manual.at
    local=1-smooth(250,2100,dist)
    age=elapsed-dist/1500;power=manual.strength
    if(elapsed>9+power*2.4)manual=null
   }else if(!skyRules.calm&&!q.climate&&silenced!==pulse.n){
    age=pulse.age;power=pulse.level
   }
   const end=7.4+power*2.4
   if(power&&local&&age>=0&&age<end){
    const wave=smooth(0,.56,age)*(1-smooth(end-3,end,age))
    const envelope=.65+.22*Math.sin(2.1*age)+.13*Math.sin(5.4*age)
    ground=local*wave*envelope*(.14+.19*power)
    level=power;timing={gone:age,left:end-age}
   }else age=0
  }
  // A paused quake keeps its own clock and finishes unseen.
  shaking=level
  if(stilled)level=ground=age=0
  const pressure=flying?airLoad(q):0
  const follow=flying&&!q.scoped&&!steady&&!(typeof trials!=='undefined'&&trials.classic)
  throttle=follow?mix(throttle,Math.max(0,Math.min(1,q.thrust||0)),1-Math.exp(-dt*3.9)):0
  load=pressure
  const a=smooth(60,1700,pressure)*(.24+.76*smooth(1500,35000,pressure))
  const front=.71+.17*Math.sin(t*2.1)+.1*Math.cos(t*3.8)+q.rain*.25
  air=flying?mix(air,Math.min(1,a*front),1-Math.exp(-dt*4.7)):0
  if(!follow||!pressure){response=0;return}
  // airLoad uses ½ρv² with the flight model's local atmosphere. Estimate
  // extra drag as the craft presents its belly or side to the flow. Use
  // the physical attitude here, never the chase camera's viewing angle.
  const up=unit(q.pos),pitch=q.attitude?.pitch??q.pitch
  const dy=(q.attitude?.yaw??q.yaw)-q.yaw
  const along=dot(q.vel,q.nose)*Math.cos(dy)+dot(q.vel,cross(q.nose,up))*Math.sin(dy)
  const axial=(along*Math.cos(pitch)-dot(q.vel,up)*Math.sin(pitch))/Math.max(1,q.v)
  const drag=pressure*(1+1.35*sat(1-axial*axial))
  // Damped load envelope with a soft limit for extreme drive speeds.
  const demand=drag/(drag+22000)*smooth(0,480,pressure)*smooth(0,12,q.h)
  response=mix(response,demand,1-Math.exp(-dt*(demand>response?6:9)))
 }
 // Rigid rotation about the ship's own axes. The projected exhaust,
 // heating effects and both terrain renderers all consume this same pose.
 function rotate(body,i,j,a){
  const c=Math.cos(a),s=Math.sin(a),x=body[i],y=body[j]
  body[i]=[c*x[0]+s*y[0],c*x[1]+s*y[1],c*x[2]+s*y[2]]
  body[j]=[c*y[0]-s*x[0],c*y[1]-s*x[1],c*y[2]-s*x[2]]
 }
 function buffet(p){
  const pose=p.mountPose
  if(!pose||steady)return
  pose.center[2]+=.26*throttle
  if(response<.0001)return
  // Slow gusts carry a smaller, faster vibration. Peak displacement in
  // metres and angles in radians stay bounded even at maximum boost.
  const a=response*(.81+.12*Math.sin(2.1*t)+.07*Math.cos(3.8*t))
  const heave=a*(.68*Math.sin(16.4*t)+.32*Math.sin(39.5*t+.5))
  const side=a*(.73*Math.cos(11.8*t)+.27*Math.sin(29.3*t))
  const roll=.029*a*(.69*Math.sin(10.2*t+.6)+.31*Math.cos(26.9*t))
  const pitch=.018*(.64*heave+.36*a*Math.sin(35.1*t))
  const yaw=.010*side
  const right=.07*side,rise=.11*heave
  pose.center=add(add(pose.center,pose.body[0],right),pose.body[2],rise)
  rotate(pose.body,0,2,-roll)
  rotate(pose.body,1,2,-pitch)
  rotate(pose.body,1,0,yaw)
  // Software flight draws a 2-D hull on top of a cached planet image.
  p.buffet={right,rise,roll}
 }
 function camera(q,p){
  if(p.mirror||q.trip||q.scoped)return p
  if(!q.walk&&!q.landed){
   buffet(p)
   if(!steady&&solid(q.body)&&q.h<72&&!q.launch&&(q.auto||q.homing||q.precision||dot(q.vel,unit(q.pos))<-.05)){
    // Slow, uneven thruster corrections damp out before the feet take load.
    const gain=smooth(.16,3.8,q.h)*(1-smooth(19,72,q.h))
    const roll=gain*(.027*Math.sin(3.45*t)+.011*Math.cos(6.2*t))
    const pitch=gain*(.014*Math.cos(4.23*t)+.008*Math.sin(7.4*t))
    const rise=gain*(.091*Math.sin(4.6*t)+.023*Math.cos(9.1*t))
    if(p.mountPose){
     const pose=p.mountPose
     rotate(pose.body,0,2,-roll);rotate(pose.body,1,2,-pitch)
     pose.center=add(pose.center,pose.body[2],rise)
    }else{
     const turn=[[1,0,0],[0,1,0],[0,0,1]]
     rotate(turn,0,1,-.42*roll);rotate(turn,2,1,-.5*pitch)
     for(const key of ['basis','sky'])p[key]=turn.map(v=>fromBasis(p[key],v))
     p.light=toBasis(turn,p.light);p.h+=rise*.5;p.roll+=.42*roll;p.pitch+=.5*pitch
    }
   }
   return p
  }
  const step=typeof giants!=='undefined'&&giants.tremor&&!q.climb?giants.tremor():0
  const quake=Math.max(ground,step)*(1-smooth(.2,9,q.walk?q.jump||0:q.h))
  const since=t-hitAt,kick=!steady&&since<.4?jolt*Math.min(1,since/.025)*Math.exp(-since/.06):0
  const air=globalThis.breeze?.sway(q,t)
  // A swing is done with the whole body, so from the eyes the view goes along.
  const swing=!steady&&!q.third&&q.walk&&typeof alpine!=='undefined'&&alpine.strokeSway?.()
  if(!quake&&!kick&&!air&&!swing)return p
  const strength=quake*(steady?.09:1)
  // A guardian's step is a slow heave. An earthquake chatters.
  const slow=step>ground?.42:1
  const pulse=(x,y,z,phase)=>.52*Math.sin(x*slow*t+phase)+.31*Math.sin(y*slow*t)+.17*Math.cos(z*slow*t)
  const pitch=strength*.035*pulse(18,32,61,.2)+.016*kick+(air?.pitch||0)+(swing?.[0]||0)
  const yaw=strength*.02*pulse(25,43,62,1)+(swing?.[1]||0)
  const roll=strength*.042*pulse(13,32,47,1)-.009*kick+(air?.roll||0)+(swing?.[2]||0)
  // Rotate both sky bases, light, and the projected ship as one camera.
  const front=unit([yaw,-pitch,1]),right=unit(cross([-roll,1,0],front))
  const turn=[right,cross(front,right),front]
  for(const key of ['basis','sky'])p[key]=turn.map(v=>fromBasis(p[key],v))
  p.light=toBasis(turn,p.light);p.roll+=roll;p.pitch+=pitch;p.yaw+=yaw
  if(p.mountPose){
   const pose=p.mountPose
   pose.center=toBasis(turn,pose.center)
   pose.body=pose.body.map(v=>toBasis(turn,v))
  }
  return p
 }
 return {epicentre(x,y,strength,event){manual={x,y,strength,event}},update,camera,knock,trigger,reduce,tremor,get air(){return air},get ground(){return ground},get level(){return level},get centre(){return manual?{x:manual.x,y:manual.y}:null},get timing(){return timing},get called(){return !!manual?.event},get shaking(){return shaking},hold(on){stilled=on},get age(){return age},get steady(){return steady},get pressure(){return load}}
})()
