import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const js=k=>read('public/'+k+'.js','utf8')
const flight=js('flight')
Function('assert', js('physics')+'\n'+js('universe')+'\n'+
 flight.slice(flight.indexOf('function guidance(){'),flight.indexOf('function orbitAssist(){'))+'\n'+
 flight.slice(flight.indexOf('function panShip('),flight.indexOf('function toggleCourse('))+`
const W=1000,H=700,keys0={},pad={using:false}
let s,firstPerson,keys=keys0,drag
function notify(){}
function displays(){}
function near(a,b){assert(Math.abs(a-b)<.0002,[a,b])}
for(const body of [0,3])for(const inside of [false,true])for(const passive of [false,true]){
 s=home();board(s);s.body=body;s.landed=false;firstPerson=inside
 setGeo(s,.4,.2,.24,30)
 Object.assign(s,{pitch:.36,orbitPitch:.05,orbitYaw:.29,freeLook:true})
 const camera=()=>mountView(s,inside,W/H)
 let angle=camera().pitch
 const heading=camera().yaw
 if(passive){
  s.vel=mul(unit(s.pos),-40);s.v=40
 }else{
  guidance()
  near(camera().pitch,angle)
  courseInput(s,{pitch:.3,turn:0},.1);angle+=.3*.1*1.65
  near(camera().pitch,angle)
 }
 for(let i=0;i<4000&&!s.landed;i++){
  step(s,DT,{})
  near(camera().pitch,angle)
  near(camera().yaw,heading)
 }
 assert(s.landed)
 liftOff(s)
 assert.equal(s.landingEye,undefined)
}
`)(assert)
console.log('Guided and passive camera pitch held through touchdown in both views on Earth and Mars')
