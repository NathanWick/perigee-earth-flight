import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const flyTrial=Function(['physics','universe'].map(n=>read('public/'+n+'.js','utf8')).join('\n')+`
return (body,altitude,lift,hz)=>{
 const q=home()
 board(q);q.body=body;q.landed=false
 setGeo(q,.3,.3,0,altitude)
 Object.assign(q,{vel:mul(q.nose,42),v:42,aimed:true,hold:true,pitch:0})
 let first,peak=0
 for(let i=0;i<hz;i++){
  fly(q,1/hz,{forward:1,lift,level:true})
  if(!i)first=q.attitude.pitch
  peak=Math.max(peak,Math.abs(q.attitude.rate))
 }
 const angle=q.attitude.pitch,trim=q.wingTrim,rise=q.h-altitude,speed=q.v
 for(let i=0;i<hz*2;i++)fly(q,1/hz,{forward:1,level:true})
 return {first,peak,angle,trim,rise,speed,level:q.attitude.pitch}
}`)()
for(const lift of [1,-.54]){
 const a=flyTrial(0,350,lift,120)
 assert(a.angle*lift<-.048,JSON.stringify(a))
 assert(Math.abs(a.first)<.001&&a.peak<1.22)
 assert(a.rise*lift>1)
 assert(Math.abs(a.level)<.003)
 const low=flyTrial(0,350,lift,30)
 assert(Math.abs(a.angle-low.angle)<.0001)
 assert(Math.abs(a.rise-low.rise)<.005)
 const moon=flyTrial(1,350,lift,120)
 assert.equal(moon.trim,0)
 console.log('Trigger',lift,'pitch',Math.round(57.296*a.angle),'degrees · height change',a.rise.toFixed(1),'m')
}
