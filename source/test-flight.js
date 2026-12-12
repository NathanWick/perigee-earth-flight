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
 check(s.landed && s.v===0 && Math.abs(s.time-393.1)<.4,'landing');console.log(fps,s.time)
 for(let i=0;i<fps*10;i++)step(s,1/fps,{...ctrl,boost:true,pitch:-.5})
 check(s.h>300,'takeoff')
}
let s=initial()
for(let i=0;i<5000;i++)step(s,.04,{...ctrl,pitch:1,boost:true})
check(s.h===0 && s.landed,'manual')
