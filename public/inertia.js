// The ship and the camera respond to the same local air load. Keep shake
// out of the flight integrator and aim input; advance in real display time
// even when the pilot is compressing a 15-minute descent.
const motionFx=(()=>{
 let steady=false,t=0,air=0,level=0,age=0,ground=0,actor,manual,load=0,heave=0
 let lag=0,throttle=0,radial=0,prev=0,silenced=-1
 try{steady=(localStorage.getItem('perigee.steady')??String(matchMedia('(prefers-reduced-motion: reduce)').matches))==='true'}catch{}
 function reduce(v){steady=v;try{localStorage.setItem('perigee.steady',String(v))}catch{}}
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
  if(actor!==q){actor=q;lag=throttle=air=heave=radial=prev=0}
  const earth=!q.trip&&q.body===0
  const flying=!q.trip&&!q.walk&&!q.landed
  const alt=q.walk?q.jump||0:q.h
  level=ground=age=0
  if(earth&&alt<400){
   const pulse=tremor(weatherTime(q))
   let power=0,local=1
   if(manual){
    const [x,y]=alpine.local(q),dist=Math.hypot(x-manual.x,y-manual.y)
    const elapsed=liveWorld.now()-manual.at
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
    level=power
   }else age=0
  }
  const sink=flying?-dot(q.vel,unit(q.pos)):0
  const pressure=flying?airLoad(q):0
  const follow=flying&&!q.scoped&&!steady&&!(typeof trials!=='undefined'&&trials.classic)
  lag=follow?mix(lag,Math.tanh((q.bank||0)*1.8),1-Math.exp(-dt*4.8)):0
  throttle=follow?mix(throttle,Math.max(0,Math.min(1,q.thrust||0)),1-Math.exp(-dt*3.9)):0
  load=pressure
  const a=smooth(60,1700,pressure)*(.24+.76*smooth(1500,35000,pressure))
  const front=.71+.17*Math.sin(t*2.1)+.1*Math.cos(t*3.8)+q.rain*.25
  air=flying?mix(air,Math.min(1,a*front),1-Math.exp(-dt*4.7)):0
  radial=mix(radial,sink,1-Math.exp(-dt*4))
  const pull=Math.tanh((sink-prev)/Math.max(10,q.v*.14))
  heave=mix(heave,flying?pull:0,1-Math.exp(-dt*5))
  prev=radial
 }
 function camera(q,p){
  if(p.mirror||q.trip||q.scoped)return p
  const quake=ground*(1-smooth(.2,9,q.walk?q.jump||0:q.h))
  if(!quake&&Math.abs(lag)+throttle<.001&&air<.001&&Math.abs(heave)<.001)return p
  const strength=steady?.09:1
  const pulse=(x,y,z,phase)=>.52*Math.sin(x*t+phase)+.31*Math.sin(y*t)+.17*Math.cos(z*t)
  const pitch=strength*(.014*air*pulse(22,56,86,.6)+.035*quake*pulse(18,32,61,.2)+.026*heave)
  const yaw=strength*(.009*air*pulse(33,47,76,1)+.02*quake*pulse(25,43,62,1))
  const roll=strength*(.036*lag+.024*air*pulse(14,25,51,2)+.042*quake*pulse(13,32,47,1))
  // Rotate both sky bases, light, and the projected ship as one camera.
  const front=unit([yaw,-pitch,1]),right=unit(cross([-roll,1,0],front))
  const turn=[right,cross(front,right),front]
  for(const key of ['basis','sky'])p[key]=turn.map(v=>fromBasis(p[key],v))
  p.light=toBasis(turn,p.light);p.roll+=roll;p.pitch+=pitch;p.yaw+=yaw
  if(p.mountPose){
   const pose=p.mountPose
   pose.center=toBasis(turn,pose.center)
   pose.center[2]+=.26*throttle
   pose.body=pose.body.map(v=>toBasis(turn,v))
  }
  return p
 }
 return {update,camera,trigger,reduce,tremor,get air(){return air},get ground(){return ground},get level(){return level},get age(){return age},get steady(){return steady},get pressure(){return load}}
})()
