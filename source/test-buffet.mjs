import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const scripts=['physics','universe','inertia'].map(n=>readFileSync('public/'+n+'.js','utf8')).join('\n')
const create=Function(`const liveWorld={on(){}}
${scripts}
return {initial,fly,airLoad,motionFx,mountView,unit,mul,add,dot,setGeo,fromBasis}
`)
function sample(h,speed,tilt=0,hz=60,body=0){
 const {initial,setGeo,motionFx:fx,mountView,mul,airLoad}=create()
 const q=initial()
 setGeo(q,q.lat,q.lon,0,h)
 q.body=body;q.v=speed;q.vel=mul(q.nose,speed);q.attitude={pitch:tilt,yaw:0,bank:0}
 const original=structuredClone(q)
 let rms=0
 for(let i=1;i<=hz*3;i++){
  fx.update(q,1/hz)
  assert.equal(fx.pressure,airLoad(q))
  if(i<=hz||i%(hz/30))continue
  const p=fx.camera(q,mountView(q,false,1.6))
  if(p.buffet){
   const {right,rise,roll}=p.buffet
   assert(Math.abs(right)<=.07&&Math.abs(rise)<=.11&&Math.abs(roll)<=.029)
   rms+=right**2+rise**2
  }
 }
 assert.deepEqual(q,original)
 fx.reduce(true);fx.update(q,1/hz)
 const reduced=fx.camera(q,mountView(q,false,1.6))
 assert.equal(reduced.buffet,undefined)
 assert.deepEqual(reduced.mountPose,mountView(q,false,1.6).mountPose)
 return Math.sqrt(rms/60)
}
const nominal=sample(40000,2500)
assert(nominal>sample(40000,1250))
assert(nominal>sample(60000,2500))
assert(sample(40000,2500,1)>nominal)
for(const hz of [30,120])assert(Math.abs(sample(40000,2500,0,hz)-nominal)<1e-10)
assert.equal(sample(180000,8000),0)
assert.equal(sample(10000,8000,0,60,1),0)
assert.equal(sample(10,0),0)
assert.equal(sample(3,4),0)
assert(sample(25000,600000)>nominal)
console.log('Pressure, incidence, airless flight, hover, speed cap, frame rates and motion preference passed')
for(const fps of [30,60,120]){
 const {initial,fly,motionFx:fx,mountView,fromBasis,add,dot}=create()
 const q=initial();q.fast=q.auto=true
 let frames=0,peak=0,active=0
 const wing=pose=>{
  const [x,y,z]=add(pose.center,fromBasis(pose.body,[7,-2.78,.15]))
  return [x/z,y/z]
 }
 while(!q.landed&&frames<fps*180){
  fly(q,1/fps,{})
  fx.update(q,1/fps)
  frames++
  for(const inside of [false,true]){
   const base=mountView(q,inside,1.6)
   const p=fx.camera(q,mountView(q,inside,1.6))
   for(const k of ['yaw','sun','fov','lat','lon'])assert.deepEqual(p[k],base[k])
   if(inside&&!q.landed&&q.h<72){
    // Final approach has a small, damped cockpit response.
    assert(Math.abs(p.roll-base.roll)<.017&&Math.abs(p.pitch-base.pitch)<.012)
    assert(Math.abs(p.h-base.h)<.06)
    for(const axis of [...p.basis,...p.sky])assert(Math.abs(dot(axis,axis)-1)<1e-7)
   }else for(const k of ['pitch','roll','basis','sky','light','h'])assert.deepEqual(p[k],base[k])
   if(inside||q.landed||q.h>=160000){assert.equal(p.buffet,undefined);continue}
   if(!p.buffet)continue
   const a=wing(p.mountPose),b=wing(base.mountPose)
   peak=Math.max(peak,1080/p.fov*Math.hypot(a[0]-b[0],a[1]-b[1]))
   for(const v of p.mountPose.body)assert(Math.abs(dot(v,v)-1)<1e-8)
   active++
  }
 }
 assert(q.landed&&active&&peak>1&&peak<20)
 console.log(fps+' Hz guided descent, '+frames+' frames, steady chase camera, peak wingtip displacement '+peak.toFixed(2)+' px at 1080p')
}
