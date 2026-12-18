import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const js=['physics','universe'].map(n=>read('public/'+n+'.js','utf8')).join('\n')
Function('assert',js+`
const q=initial()
function test(h,v,duration=1,side=0,body=0){
 const r={body,h}
 for(let i=0;i<120*duration;i++)heating(r,DT,v,Math.sqrt(1-side**2),side)
 return r
}
for(let [h,d] of [[0,1.225],[50000,.001027],[80000,.00001846],[120000,2.222e-8]])assert(Math.abs(airDensity({body:0,h})/d-1)<1.e-6)
const a=test(60000,7600,10),b=test(60000,3800,10),c=test(60000,750,10),left=test(60000,7600,5,-.26),right=test(60000,7600,5,.26)
assert(a.edge>1200&&a.edge>a.skin&&a.gas>.95)
assert(c.gas===0&&c.edge<320&&b.edge<a.edge&&Math.abs(a.flux/b.flux-8)<1e-6)
assert(left.port>left.starboard&&left.port===right.starboard)
for(const u of [test(200000,7800),test(30000,7800,1,0,1)])assert(!u.flux&&!u.gas)
const high=a.edge
heating(a,DT,600,1,0)
assert(!a.gas&&a.edge>high-5&&a.edge<high)
for(let i=0;i<120*70;i++)heating(a,DT,600,1,0)
assert(a.edge<900)
console.log('60 km, 10 s at 7.6 vs 0.75 km/s',high,c.edge,'K. After 70 s',a.edge,'K')
q.auto=true;q.fast=true
let peak=0,tip=0,gas=0,alt=0
for(let i=0;i<18000&&!q.landed;i++){
 fly(q,1/60,{})
 if(q.edge>peak){peak=q.edge;alt=q.h}
 tip=Math.max(tip,q.tip);gas=Math.max(gas,q.gas)
}
console.log('Guided descent',peak,alt,tip,gas,q.landed)
assert(q.landed&&gas>.45&&peak>900&&peak<2300)
for(const fps of [30,60,120]){
 let r=initial();r.vel=[0,0,0];r.v=0;r.hold=true;setGeo(r,.2,.2,0,2000)
 fly(r,.1,{})
 let max=0,prev=r.attitude.rate
 for(let j=0;j<fps*2;j++){
  r.pitch=j<fps?.87:-.87
  const last=r.attitude.pitch
  fly(r,1/fps,{forward:1})
  max=Math.max(max,Math.abs(last-r.attitude.pitch)*fps)
  assert(Math.abs(prev-r.attitude.rate)*fps<3.551)
  prev=r.attitude.rate
 }
 assert(max<=1.211&&max>.3)
 console.log(fps,'Hz, peak pitch rate',max)
}
`)(assert)
