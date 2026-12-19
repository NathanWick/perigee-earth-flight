import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const js=n=>read('public/'+n+'.js','utf8')
const ui=js('flight')
const build=Function('height',js('physics')+'\n'+js('universe')+`
 const s=home(),pad={},keys={},window={addEventListener(){}},canvas={addEventListener(){}},document={addEventListener(){}}
 let drag,paused=false,panel='',firstPerson=false,focusPoint,dpr=1
 function manual(){}function notify(){}
 const companions={pointer:()=>false},forge=companions,flightDeck={settings:{level:true},advance(){}}
 board(s);setGeo(s,s.lat,s.lon,.41,height);s.landed=false;s.aimed=true;s.pitch=.23
 const ref=structuredClone(s)
 `+ui.slice(ui.indexOf('function panShip('),ui.indexOf('function flightKey('))+'\n'+ui.slice(ui.indexOf('let steering=false'),ui.indexOf('for(const [id,code]',ui.indexOf('let steering=false')))+`
 return {s,ref,canvas,toggleCourse,courseInput,mouseSteer,
 run(dt,c={}){courseInput(s,c,dt);fly(s,dt,c);fly(ref,dt,{level:true,forward:1});return mountView(s,false,1.6)}}
`)
for(let altitude of [500,55001,240000,1400000]){
 const g=build(altitude)
 const {s,ref}=g
 g.toggleCourse()
 assert(s.course)
 const event={button:0,buttons:1,pointerType:'mouse',clientX:200,clientY:170}
 g.canvas.onpointerdown(event)
 g.canvas.onpointermove({...event,clientX:618,clientY:111})
 g.canvas.onpointerup({...event,buttons:0})
 assert(s.freeLook&&Math.abs(s.orbitYaw-2.09)<.001)
 for(let i=0;i<180;i++){
  const p=g.run(1/60,{level:true})
  assert.deepEqual(s.pos,ref.pos);assert.deepEqual(s.nose,ref.nose);assert.deepEqual(s.vel,ref.vel)
  assert(Math.abs(p.yaw-ref.yaw)>2)
 }
 assert(s.v>1)
 const yaw=s.yaw
 g.mouseSteer(1,0)
 assert(Math.abs(s.yaw-yaw-.0044)<1e-9,'orbit offset leaked into steering')
 const c={turn:.4,pitch:.2}
 g.courseInput(s,c,.1);assert(c.turn===0&&c.pitch===0&&s.freeLook)
 g.courseInput(s,{forward:-1},.016);assert(!s.course)
 for(let i=0;i<90;i++)g.courseInput(s,{},1/60)
 assert.equal(s.orbitYaw,0)
 console.log('Left drag, held course, velocity, independent steering, stick look and cancel',altitude)
}
