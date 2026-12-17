// Exercise the actual controls and motion. Projection size = R / tangent
// distance, divided by the pinhole sensor's half-size along the short axis.
import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
const src=n=>read('public/'+n+'.js','utf8')
const flight=src('flight')
const code=['physics','universe'].map(src).join('\n')+'\n'+
 flight.slice(flight.indexOf('function orbitAssist()'),flight.indexOf('function fastForward()'))+
 flight.slice(flight.indexOf('function lensZoom('),flight.indexOf("canvas.addEventListener('wheel'"))+
 flight.slice(flight.indexOf('function flightView()'),flight.indexOf('function drawMobile('))
Function('assert',code+`
let W=1920,H=1080,firstPerson=false,s,pendingFlight=null,keys={},drag=null,joyX=0,joyY=0,noticeState=null
const waitForMaps=()=>false,notify=()=>{},clearNotice=()=>{},displays=()=>{},$=()=>({})
const close=(a,b,tol=.00001)=>assert(Math.abs(a-b)<tol,a+' vs '+b)
function measure(){
 const p=flightView()
 for(const axis of p.basis)close(length3(axis),1)
 close(dot(p.basis[1],p.basis[2]),0)
 close(p.basis[2][2],-1)
 close(length3(s.pos),R+s.h)
 return 2*R/Math.sqrt(p.h*(2*R+p.h))/p.fov/Math.min(1,W/H)
}
for(const fps of [12,30,60,144]){
 s=home();board(s);orbitAssist();orbitAssist()
 assert(s.launch&&s.wideNext)
 let last=0,theta=0
 for(let j=0;j<fps*40;j++){
  fly(s,1/fps,{})
  assert(s.h>=last-.0001)
  last=s.h
  if(s.globeView){
   const pose=flightView()
   if(theta)assert(Math.abs(pose.pitch-theta)<.03)
   theta=pose.pitch
  }
 }
 assert(s.globeView&&!s.globeView.arc&&firstPerson)
 close(s.h,FULL_EARTH);close(s.v,0)
 for(const [w,h] of [[1920,1080],[393,852],[1024,768],[2560,1080]]){
  W=w;H=h;const ratio=measure();assert(ratio>.54&&ratio<.59)
 }
 const before=measure(),pos=s.pos.slice()
 lensZoom(-1);assert(measure()>before);lensZoom(0);close(measure(),before)
 assert.deepEqual(pos,s.pos)
 glideEarth();fly(s,20,{})
 const after=measure()
 assert(after>before&&after<1)
 close(s.v,50000,.01)
 glidePace(-1);fly(s,2,{});close(s.v,10000,.1)
 glidePace(-1);fly(s,2,{});close(s.v,1000,.1)
 glideEarth();fly(s,1,{});close(s.v,0)
 const held=s.h
 fly(s,2,{});close(s.h,held)
 glidePace(3);glideEarth()
 fly(s,.25,{pitch:-1,turn:.6})
 assert(s.globeView.approaching&&flightView().pitch<1.4)
 const angle=flightView().pitch
 fly(s,1,{});close(flightView().pitch,angle)
 fly(s,85,{})
 close(s.h,START);close(s.v,0);assert(!s.globeView.approaching)
 console.log(fps+' Hz, globe occupied '+(100*before).toFixed(1)+'% then '+(100*after).toFixed(1)+'%, held at '+Math.round(held/1000)+' km, stopped at parking orbit')
}
s=initial();orbitAssist();fly(s,3,{});orbitAssist()
assert(!s.globeView.arc&&s.h>START&&s.h<FULL_EARTH)
glideEarth();fly(s,.5,{});fly(s,1,{lift:1})
assert(!s.globeView.approaching)
orbitAssist();fly(s,10,{})
assert(depart(s,2)&&!s.globeView)
fly(s,18,{});assert(s.body===2&&s.h===START)
assert(depart(s,0));s.trip.fullEarth=true
fly(s,18,{});assert(s.body===0&&s.globeView&&!s.globeView.arc)
close(s.h,FULL_EARTH);assert(measure()<1)
s.auto=s.fast=true;fly(s,140,{})
assert(s.landed&&!s.globeView)
console.log('Interruption, steering, Atlas, full Earth to fast-forwarded landing passed')
`)(assert)
// Check every software pixel against the analytic ray/sphere intersection.
// Use a constant terrain sample so this isolates geometry from the atlases.
const worker=src('world').split('\nonmessage=e=>')[0]
Function('assert','importScripts','self',src('physics')+'\n'+src('universe')+'\n'+worker+`
const q=initial();frameEarth(q);fly(q,9,{})
map=()=>0x50852e
let total=0,errors=0
for(const [w,h] of [[270,152],[158,326]]){
 W=w;H=h;pixels={data:new Uint8ClampedArray(4*w*h)}
 for(const height of [FULL_EARTH,6000000,START]){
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
`)(assert,()=>{},{location:{search:'?mobile&v=26'}})
