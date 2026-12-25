// Nothing holds a player back who runs up a hill, down it or through bushes,
// and the boots move smoothly all the way. Hillsides once counted as stairs,
// and boots changed place from one picture to the next.
import assert from 'node:assert/strict'
import {game as g,wasm as m} from './timber-fixture.mjs'
const {s}=g,DT=1/120
let seed=11;const random=()=>(seed=seed*16807%2147483647)/2147483647
const el=(x,y)=>m.elevation(x,y)
function start(x,y,yaw,third=true){
 Object.assign(s,{time:0,accumulator:DT,walk:true,third,feet:undefined,jump:0,jv:0,skid:0,falling:false,wings:false,v:0,east:0,north:0,stride:0,walkOrbit:0,orbitReturn:0,ducking:false,crouch:0,swim:false})
 parkour.stop(s);g.at(x,y);Object.assign(s,{yaw,tilt:.2,feet:undefined,body:0})
}
// Open hillsides of every steepness a person can stand on, up and down, with
// no tree or rock on the line.
function hillside(low,high){
 for(;;){
  const x=(random()-.5)*9000,y=(random()-.5)*9000,yaw=random()*6.283,u=Math.sin(yaw),v=Math.cos(yaw),grades=[]
  for(let d=0;d<30;d++)grades.push(el(x+(d+1)*u,y+(d+1)*v)-el(x+d*u,y+d*v))
  if(Math.min(...grades)<low||Math.max(...grades)>high||m.waterDepth(x,y)>0||m.waterDepth(x+30*u,y+30*v)>0)continue
  let clear=true
  for(let d=0;d<30&&clear;d+=1.5){
   const a=x+d*u,b=y+d*v
   clear=!m.treeNear(a,b,1.6)&&!g.alpine.stones(a,b).some(o=>Math.hypot(o.x-a,o.y-b)<o.r+1)&&m.footing(a,b,el(a,b)+1)<el(a,b)+.1
  }
  if(clear)return [x,y,yaw]
 }
}
const sides=[['level',-.1,.1],['uphill',.25,.8],['steep uphill',.7,1.5],['downhill',-.8,-.25]]
const walks=[['walk',{forward:1},3.2],['run',{forward:1,boost:true,jog:true},11],['sprint',{forward:1,boost:true,quick:true},16]]
for(const [side,low,high] of sides){
 const spots=Array.from({length:6},()=>hillside(low,high))
 for(const [name,input,full] of walks){
  let slowest=99,leap=0,total=0,count=0
  for(const [k,[x,y,yaw]] of spots.entries()){
   start(x,y,yaw,!!(k%3))
   let last
   for(let i=0;i<Math.min(260,28/full*120);i++){
    g.walkStep(s,input)
    const where=' '+[name,side,x.toFixed(1),y.toFixed(1),yaw.toFixed(2),i]
    assert(!s.skid,'slid back'+where)
    if(i>50){slowest=Math.min(slowest,s.v);total+=s.v;count++}
    if(s.jump>0||s.scramble){last=null;continue}
    s.accumulator=DT
    const p=g.walkingView(s),v=g.pose(p),at=[27,28,29,30,31,32].map(j=>v[j])
    if(last)for(const j of [0,3])leap=Math.max(leap,Math.hypot(at[j]-last[j],at[j+1]-last[j+1],at[j+2]-last[j+2]))
    last=at
   }
  }
  console.log(name,side,'slowest',slowest.toFixed(1),'mean',(total/count).toFixed(1),'m/s, longest move of a boot in 8 ms',(leap*100).toFixed(0),'cm')
  assert(slowest>full*.75,name+' '+side+' is held back to '+slowest)
  assert(total/count>full*.95,name+' '+side+' is slow: '+total/count)
  assert(leap<.06+.013*full+(high>1?.06:0),name+' '+side+': a boot leaps '+leap)
 }
}
// The same boots in rough country, with rocks, logs and trunks in the way.
let frames=0,leaps=0,held=0,ticks=0
for(let n=0;n<40;){
 const x=(random()-.5)*7000,y=(random()-.5)*7000,yaw=random()*6.283,rise=(el(x+20*Math.sin(yaw),y+20*Math.cos(yaw))-el(x,y))/20
 if(Math.abs(rise)>1||m.waterDepth(x,y)>0)continue
 n++;start(x,y,yaw);let last
 for(let i=0;i<300;i++){
  g.walkStep(s,{forward:1,boost:true,jog:true})
  if(i>60&&!s.scramble){ticks++;held+=s.v<6}
  if(s.jump>0||s.swim||i%2){if(s.jump>0||s.swim)last=null;continue}
  s.accumulator=DT
  const p=g.walkingView(s),v=g.pose(p),at=[27,28,29,30,31,32].map(j=>v[j])
  if(last){frames++;leaps+=[0,3].some(j=>Math.hypot(at[j]-last[j],at[j+1]-last[j+1],at[j+2]-last[j+2])>.35)}
  last=at
 }
}
console.log('Rough country:',leaps,'leaps in',frames,'pictures, under 6 m/s for',(100*held/ticks).toFixed(1)+'% of the time')
assert(leaps<=frames*.002,'boots leap about');assert(held<ticks*.06,'a runner is held back')
// Pushing legs hold on any slope they can stand on, and against a gale.
