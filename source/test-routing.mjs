import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
const ai=Function("localStorage","species",read("public/herd.js","utf8")+";return animalMotion")({getItem(){return null}},[])
for(const fps of [15,30,60]){
 const p={x:-7.5,y:.5,a:0,type:101,scale:1}
 ai.init(p,354428,0,2.8,0)
 const free=(x,y)=>!(x>=0&&x<1&&y>-4&&y<4)
 let max=0,v=0,routed=false,cleared=false,step=0
 for(let i=0;i<10*fps;i++){
  const x=p.x,y=p.y
  ai.begin()
  const d=ai.move(p,i/fps,8,.5,1/fps,null,free)
  ai.animate(p,1/fps,d,false)
  if(p.route)routed=true
  if(p.x>1)cleared=true
  step=Math.max(step,d*fps)
  for(let j=1;j<=12;j++)assert(free(x+(p.x-x)*j/12,y+(p.y-y)*j/12),'Crossed the wall')
  max=Math.max(max,Math.abs(p.y));v=Math.hypot(p.x-8,p.y-.5)
 }
 console.log({fps,routed,cleared,max,range:v,peakSpeed:step})
 assert(routed&&cleared&&max>=4&&v<8&&step<12)
}
