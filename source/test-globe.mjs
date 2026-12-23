// Exercise the actual controls and motion. Projection size = R / tangent
// distance, divided by the pinhole sensor's half-size along the short axis.
import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
const src=n=>read('public/'+n+'.js','utf8')
const flight=src('flight')
const code=['physics','universe'].map(src).join('\n')+'\n'+
 flight.slice(flight.indexOf('function orbitAssist()'),flight.indexOf('function fastForward()'))+
 flight.slice(flight.indexOf('function lensZoom('),flight.indexOf('// Relative motion lets'))+
 flight.slice(flight.indexOf('function flightView()'),flight.indexOf('function drawMobile('))
const listeners={}
const canvas={addEventListener:(name,fn)=>listeners[name]=fn}
Function('assert','canvas','listeners',code+`
const alpine={spaceCamera(){},height(){return 0}};let W=1920,H=1080,firstPerson=false,s,pendingFlight=null,keys={},drag=null,joyX=0,joyY=0,noticeState=null
let preloads=0;const prepareFlight=()=>{preloads++},notify=()=>{},clearNotice=()=>{},displays=()=>{},$=()=>({})
const close=(a,b,tol=.00001)=>assert(Math.abs(a-b)<tol,a+' vs '+b)
// Exercise the actual input listener and the projection used to draw.
const panel='',paused=false
const wheel=(deltaY,extra={})=>listeners.wheel({deltaY,preventDefault(){},...extra})
s=home()
for(const third of [false,true])for(const wings of [false,true]){
 s.third=third;s.wings=wings
 for(const d of [-.2,-1,-3,-120,1,45])wheel(d)
 const p=flightView()
 close(p.fov,1.235)
 close(2*Math.atan(p.fov/2)*180/Math.PI,63.39,.04)
}
assert(s.walkDistance<3.75)
lensZoom(0);close(s.walkDistance,3.75)
s.third=s.wings=false
lensZoom(-1);assert(flightView().fov<1.235)
s.third=true;close(flightView().fov,1.235);s.third=false;lensZoom(0)
s.scoped=true;close(flightView().fov,1.235/6)
s.scoped=false;close(flightView().fov,1.235)
board(s);firstPerson=true
close(flightView().fov,1.17)
lensZoom(-1);assert(flightView().fov<1.17)
exitShip(s);close(flightView().fov,1.235)
board(s);firstPerson=false
wheel(-100);assert(s.zoomDistance<28);lensZoom(0)
console.log('Normal walk, flight, build and cockpit lenses stay independent of incidental scrolling')
function measure(){
 const p=flightView()
 for(const axis of p.basis)close(length3(axis),1)
 close(dot(p.basis[1],p.basis[2]),0)
 close(p.basis[2][2],-1)
 close(length3(s.pos),R+s.h)
 return 2*R/Math.sqrt(p.h*(2*R+p.h))/p.fov/Math.min(1,W/H)
}
for(const fps of [12,30,60,144]){
 s=home();board(s);liftOff(s)
 const run=(t,input={})=>{for(let i=0;i<fps*t;i++)fly(s,1/fps,input)}
 run(36.24,{level:true,lift:1,boost:true})
 assert(s.h>15000000&&Math.abs(s.v-2016500)<1&&s.h<15200000)
 const height=s.h
 run(.1);assert(s.free&&s.v>2016400&&s.h>height+190000)
 // Holding this far up settles on the slow drift, never a dead stop.
 s.hold=true;run(1);assert(!s.free&&s.v>1&&s.v<=highDrift(s)*1.01);s.hold=false
 console.log('36.24 s ascent + coast + powered hold',fps,s.h)
 for(const [w,h] of [[1920,1080],[393,852],[1024,768],[2560,1080]]){
  W=w;H=h;const ratio=measure();assert(ratio>.48&&ratio<.55)
 }
 const before=measure(),pos=s.pos.slice()
 const old=flightView(),span=p=>14/(p.mountPose.center[2]*p.fov)
 lensZoom(-1)
 close(span(flightView()),span(old))
 s.time+=.095
 const halfway=span(flightView())
 s.time+=.105
 const near=flightView()
 close(measure(),before);close(near.fov,old.fov)
 assert(span(near)>span(old)*1.1&&halfway>span(old)&&halfway<span(near))
 lensZoom(1);lensZoom(1);s.time+=.2;close(measure(),before)
 assert(span(flightView())<span(old)*.91)
 lensZoom(0);s.time+=.2;close(measure(),before);close(span(flightView()),span(old))
 assert.deepEqual(s.pos,pos)
 run(4,{lift:-1});assert(s.h<length3(pos)-R-13000);assert(measure()>before)
 steerMount(s,.91,-1.1)
 const pose=flightView(),lat=s.lat,h0=s.h
 run(2,{level:true,forward:1,boost:true})
 assert(Math.abs(s.lat-lat)>.01&&s.h<h0-100000)
 run(2);close(flightView().pitch,pose.pitch);assert(s.free&&dot(s.vel,s.pos)<0)
 run(17,{lift:-1,boost:true});assert(s.h>100000&&!s.landed)
 run(100,{lift:-1,boost:true});assert(s.landed&&s.h===0&&s.v===0)
}
s=home();board(s);orbitAssist();assert(s.launch&&preloads===1);fly(s,40,{})
assert(!s.launch&&s.coast&&Math.abs(s.h-START)<.01)
s.coast=false
s.auto=s.fast=true;fly(s,100,{})
assert(s.landed)
console.log('Free boost, slow approach, steering, zoom, hover and landing passed')
`)(assert,canvas,listeners)
// Check every software pixel against the analytic ray/sphere intersection.
// Use a constant terrain sample so this isolates geometry from the atlases.
const worker=src('world').split('\nonmessage=e=>')[0]
Function('assert','importScripts','self',src('physics')+'\n'+src('universe')+'\n'+worker+`
const q=initial()
map=()=>0x50852e
vaporAt=()=>0x808080
let total=0,errors=0
for(const [w,h] of [[270,152],[158,326]]){
 W=w;H=h;pixels={data:new Uint8ClampedArray(4*w*h)}
 for(const height of [14000000,6000000,START]){
  setGeo(q,q.lat,q.lon,.3,height)
  for(const tilt of [-1.57,-.45,0,.42,.91,1.37,Math.PI/2]){
   q.pitch=tilt
   const p=mountView(q,true,W/H)
   orbit(p)
   const k=Math.sqrt(p.h*(2*R+p.h))/(R+p.h)
   for(let j=0;j<H;j++)for(let i=0;i<W;i++){
    const x=(i-W/2)*p.fov/H,y=(H/2-j)*p.fov/H
    const z=(p.basis[2][2]+x*p.basis[0][2]+y*p.basis[1][2])/Math.sqrt(1+x*x+y*y)
    const solid=pixels.data[(i+W*j)*4+3]===255
    if(solid!==(z < -k)&&Math.abs(z+k)>1e-8)errors++
    total++
   }
  }
 }
}
console.log('Software silhouette',errors,'mismatches in',total,'rays')
assert.equal(errors,0)
`)(assert,()=>{},{location:{search:'?mobile&v=27'}})
