function check(ok,reason){if(!ok)throw Error(reason)}
let ctrl={turn:0,pitch:0,boost:false,brake:false}
for(let fps of [25,30,60,120]){
 let s=initial();s.auto=true;while(!s.landed && s.time<410){
  let h=s.h
  step(s,1/fps,ctrl)
  check(s.h<=h && s.h>=0 && Number.isFinite(s.lat+s.yaw+s.v+s.h),'descent unstable')
  let p=view(s)
  for(let x of [-1,-.5,0,.5,1])check(Number.isFinite(horizonY(Math.cos(p.pitch)*Math.cos(p.roll),Math.sin(p.pitch)-Math.cos(p.pitch)*x*Math.sin(p.roll),1-(R/(R+p.h))**2,x)),'invalid limb')
 }
 check(s.landed && s.v===0 && Math.abs(s.time-340.98)<.4,'landing');console.log(fps,s.time)
 check(s.contactSpeed<.7,'fast touchdown')
 let fixed=s.pos.slice()
 step(s,5,{boost:true,pitch:-1,turn:1})
 check(s.landed&&length3(add(fixed,s.pos,-1))===0,'parked drift')
 takeoff(s)
 for(let i=0;i<fps*10;i++)step(s,1/fps,{...ctrl,boost:true,pitch:-.5})
 check(s.h>300,'takeoff')
}
let s=initial()
for(let i=0;i<5000;i++)step(s,.04,{...ctrl,lift:-1,boost:true})
check(s.h===0 && s.landed,'manual')
let orbit=initial()
orbit.coast=true
const period=TAU*(R+START)/orbit.v
step(orbit,period,ctrl)
check(Math.abs(orbit.h-START)<1,'orbital radius drift')
check(length3(add(orbit.pos,initial().pos,-1))<orbit.v*DT+1,'orbital phase drift')
console.log('Free orbit after one period, radius error in metres',orbit.h-START)
let motion=initial()
for(let i=0;i<900;i++){
 step(motion,1/60,{...ctrl,pitch:Math.sin(i*.029),turn:Math.cos(i*.021)})
 const p=view(motion)
 const inertial=fromBasis(p.sky,p.light)
 check(length3(add(inertial,toBasis(originFrame,unit(mul(orbitPosition(0,motion.time/86400),-1))),-1))<1e-10,'celestial drift')
 check(length3(add(fromBasis(p.basis,p.light),p.sun,-1))<1e-10,'camera drift')
 for(let a=0;a<3;a++)for(let b=0;b<3;b++){
  check(Math.abs(dot(p.basis[a],p.basis[b])-Number(a===b))<1e-10,'non-rigid camera')
 }
}
for(let fps of [12,60,144]){
 let state=initial(),wall=0
 state.auto=state.fast=true
 while(!state.landed&&wall<45){
  if(state.h<35)check(rate(state)===1,'fast final approach')
  fly(state,1/fps,ctrl);wall+=1/fps
 }
 check(state.landed&&state.v===0&&state.h===0&&Math.abs(state.time-340.98)<.12,'time compression')
 console.log('Compressed landing',fps,wall,state.time,state.contactSpeed)
 for(let round=0;round<3;round++){
  takeoff(state);fly(state,5,ctrl)
  check(state.h>30,'failed lift')
  state.auto=true;state.launch=false
  fly(state,40,ctrl);check(state.landed&&state.contactSpeed<.7,'failed repeat')
 }
}
// Forecast changes are continuous and independent of camera orientation.
const pilot=initial();pilot.auto=true
for(let mode of [1,2,3,4,0]){
 pilot.climate=mode
 const prev=view(pilot).weather
 step(pilot,DT,ctrl)
 const next=view(pilot).weather
 check(next.slice(0,3).every((q,i)=>Math.abs(q-prev[i])<.008),'instant weather change')
 step(pilot,15,ctrl)
 const air=view(pilot).weather
 check(air.every(Number.isFinite),'invalid weather')
 if(mode===1)check(air[0]<-.62&&air[1]===0,'clear forecast')
 if(mode===3)check(air[1]>.75,'rain onset')
 if(mode===4)check(air[2]>.98,'lightning')
}
const normal=initial();normal.auto=true;normal.climate=4
let previous=view(normal)
while(!normal.landed&&normal.time<400){
 step(normal,1/30,ctrl)
 const p=view(normal)
 check(dot(p.sky[2],previous.sky[2])>.998,'rotation discontinuity')
 check(Math.abs(p.fov-previous.fov)<1e-10,'lens discontinuity')
 previous=p
}
check(normal.landed&&Math.abs(normal.time-340.98)<.1,'storm timing')
console.log('Continuous lens and attitude through storm landing',normal.time)
