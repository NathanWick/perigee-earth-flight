import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const src=file=>read('public/'+file+'.js','utf8')
const flight=src('flight')
Function('assert',src('physics')+'\n'+src('universe')+'\n'+flight.slice(flight.indexOf('let dustCloud'),flight.indexOf('function draw(){'))+`
const bodies=[0,1,2,3,4]
for(let i=100;bodies.length<9;i++)if(solid(i)&&!bodies.some(b=>kind(b)===kind(i)))bodies.push(i)
const W=1280,H=720
let dots=0
const alpine={hydro:()=>({waterDepth:()=>0,terrainLevel:()=>0}),local:()=>[0,0],height:()=>0}
const ctx={save(){},restore(){},drawImage(...p){assert(p.slice(1).every(Number.isFinite));dots++},fillRect(){dots++}}
const document={createElement:()=>({getContext:()=>({createRadialGradient:()=>({addColorStop(){}}),fillRect(){}})})}
let s
function drop(body,h){
 const q=home();board(q);q.body=body;q.landed=false;setGeo(q,.4,.2,.24,h)
 return q
}
for(const body of bodies){
 for(const mode of ['gravity','auto','precision','manual','coast']){
  s=drop(body,62)
  s.auto=mode==='auto'||mode==='precision';s.precision=mode==='precision'
  s.coast=mode==='coast'
  if(s.coast)s.vel=add(mul(unit(s.pos),-45),s.nose,10)
  let start=0,speed=Infinity
  for(let i=0;i<4500&&!s.landed;i++){
   step(s,DT,mode==='manual'?{lift:-1}:{})
   if(s.h<=flareHeight){
    start ||= s.time
    const v=-dot(unit(s.pos),s.vel)
    if(s.h<3.18)assert(v<=speed+.001,[body,mode,s.h,v,speed])
    speed=v
   }
  }
  assert(s.landed&&s.contactSpeed<.05,[mode,body,s.contactSpeed])
  assert(Math.abs(s.time-start-2.6)<.15,[mode,body,s.time-start])
 }
 dots=0;landingDust(mountView(s,false,1.6));assert(dots>0)
 assert.equal(dustKind,kind(body))
 s.time+=5;dots=0;landingDust(mountView(s,false,1.6));assert.equal(dots,0)
 const pad=[s.lat,s.lon,s.yaw]
 exitShip(s,true);assert(s.exitHop)
 step(s,.95,{});assert(s.jump>0&&s.exitHop.tuck>0)
 step(s,4,{});assert(!s.exitHop&&s.walk&&facingShip(s))
 assert(wingTransfer(s,true));step(s,.9,{})
 assert(s.exitHop.boarding&&s.jump>0)
 step(s,4,{});assert(!s.walk&&s.landed)
 assert.deepEqual([s.lat,s.lon,s.yaw],pad)
 s=drop(body,2);step(s,.8,{});assert(s.flare)
 step(s,.55,{lift:1});assert(!s.landed&&!s.flare&&s.h>2)
 console.log(titleOf(body),describe(body),'passed')
}
for(const id of [5,6,7,8,9,100]){
 const q=drop(id,110000);step(q,2,{})
 assert(!q.landed&&!q.flare&&q.h>=110000)
}
`)(assert)
