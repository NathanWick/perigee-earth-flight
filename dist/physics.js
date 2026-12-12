// Distances in metres, time in seconds. The aircraft is powered and holds
// altitude on neutral input. Navigation uses great-circle increments.
const R=6371000, RAD=Math.PI/180, TAU=2*Math.PI;
const sat=x=>Math.max(0,Math.min(1,x)), mix=(a,b,t)=>a+(b-a)*t;
const smooth=(a,b,x)=>{let t=sat((x-a)/(b-a));return t*t*(3-2*t)};
function initial(){return {lat:32.65*RAD,lon:12.1*RAD,yaw:0,h:1250000,v:7230,pitch:0,bank:0,time:0,auto:false,landed:false,thrust:0,elapsed:0,launch:false}}
function cruise(h){return Math.min(7230,Math.sqrt(100*h+10000),110+h*.069,36+h*.235)}
function guidePitch(h){return .62+.16*smooth(12000,85000,h)+.68*(1-smooth(70,1400,h))}
function approach(h){return Math.min(cruise(h),1.8+.2*h,13+Math.sqrt(h*6)+h*.046)}
function step(s,dt,input){
 s.time+=dt
 if(s.landed && (input.pitch<0 || input.boost && input.pitch===0)){s.launch=true;s.landed=false}
 if(s.landed)return
 if(s.auto)s.elapsed+=dt
 let auto=s.auto, h=s.h, turn=input.turn, pitch=auto?guidePitch(h):s.launch?-.86:input.pitch*1.24
 s.pitch=mix(s.pitch,pitch,1-Math.exp(-dt*2.4))
 s.bank=mix(s.bank,turn,1-Math.exp(-dt*3.3))
 s.yaw+=s.bank*dt*mix(.86,.26,smooth(500,7200,s.v))
 let power=input.boost?1:input.brake?-1:0
 s.thrust=mix(s.thrust,power,1-Math.exp(-dt*3))
 let target=auto?approach(h):cruise(h)*(1+(power>0?1.45:-.965)*Math.abs(power))
 if(!s.launch && s.pitch>0 && !auto)target=Math.min(target,(2.1+h*.28)/Math.sin(s.pitch))
 let v=s.v
 s.v=mix(v,target,1-Math.exp(-dt*(h<1500?3.5:h<30000?1.2:.48)))
 let distance=dt*(v+s.v)*.5
 let delta=distance*Math.cos(s.pitch)/(R+h)
 let sl=Math.sin(s.lat),cl=Math.cos(s.lat),sd=Math.sin(delta),cd=Math.cos(delta)
 let lat=Math.asin(Math.max(-1,Math.min(1,sl*cd+cl*sd*Math.cos(s.yaw))))
 let dl=Math.atan2(Math.sin(s.yaw)*sd*cl,cd-sl*Math.sin(lat))
 s.lon+=dl;s.yaw+=dl*Math.sin((s.lat+lat)*.5);s.lat=lat
 if(s.lon>Math.PI)s.lon-=TAU;if(s.lon< -Math.PI)s.lon+=TAU
 s.h=Math.max(0,h-distance*Math.sin(s.pitch))
 if(s.h===0 && s.pitch>0){s.landed=true;s.auto=false;s.v=0;s.thrust=0;s.pitch=0;s.bank=0}
 if(s.h>=320 && s.launch)s.launch=false
}
function view(s){
 let h=s.h+6,orbit=Math.acos(R/(R+h)), high=smooth(18000,300000,h)
 let pitch=orbit+.163+.097*(1-high)+Math.max(0,s.pitch)*mix(.49,.34,high)*smooth(6,1650,h)+Math.min(s.pitch,0)*.86
 pitch=mix(.075,pitch,smooth(5,100,h))
 let roll=-.128*high-.21*s.bank*smooth(1000,60000,h)
 return {h,pitch,roll,fov:1.17+.15*Math.max(0,s.thrust),yaw:s.yaw,lat:s.lat,lon:s.lon,time:s.time}
}
// Intersect a vertical line in the image plane with the tangent cone.
// Use the conjugate when the quadratic coefficient approaches zero.
function horizonY(A,B,K,x){
 let den=A*A-K,c=K*(1+x*x)-B*B,disc=K*(B*B+den*(1+x*x))
 if(disc<0)return 5
 let r=Math.sqrt(disc)
 return B>0?c/(A*B+r):(den>0?(r-A*B)/den:5)
}
