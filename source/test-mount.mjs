import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const js=['physics','universe','alpine'].map(n=>read('public/'+n+'.js','utf8')).join('\n')
const m=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
m.prepare();m.bake();m.seedVillage()
const game=Function('wasm',js.replace('let m,config,nHull','let m=wasm,config,nHull')+
 ';return {home,board,liftOff,fly,local:alpine.local,height:alpine.height,steerMount,mountView,exitShip,setGeo}') (m)
const {home,board,liftOff,fly,local,height,steerMount,mountView,exitShip,setGeo}=game
const close=(a,b,t=.001)=>assert(Math.abs(a-b)<t,a+' != '+b)
for(const fps of [12,30,60,144]){
 const q=home()
 const advance=(t,cmd={})=>{for(let i=0;i<Math.round(fps*t);i++)fly(q,1/fps,cmd)}
 const [x,y]=local(q.ship)
 board(q);close(local(q)[0],x);close(local(q)[1],y)
 liftOff(q);q.hold=true;advance(2);assert(q.h>4&&q.h<6&&q.v===0)
 advance(1,{lift:1});advance(1)
 const h=q.h
 assert(h>15)
 steerMount(q,-q.yaw,0)
 advance(1,{forward:1});advance(1)
 const [X,Y]=local(q)
 close(X,x);assert(Y-y>14)
 const z=height(q)+q.h
 advance(1,{side:-1});advance(1)
 close(local(q)[1],Y,.03);assert(local(q)[0]<X-12)
 close(q.yaw,0,.001);assert(q.v===0)
 const pos=q.pos.slice()
 advance(3);assert.deepEqual(q.pos,pos)
 for(const arc of [-2,0,1,3]){
  q.orbitYaw=arc
  for(const first of [true,false]){
   const p=mountView(q,first,1.55)
   assert(p.basis.flat().every(Number.isFinite))
   assert.deepEqual(q.pos,pos)
   if(!first){
    const [cx,cy]=local(p)
    const dir=p.mountPose.center
    const delta=[0,1,2].map(i=>p.basis.reduce((a,v,j)=>a+v[i]*dir[j],0))
    close(cx+delta[0],local(q)[0],.01);close(cy+delta[1],local(q)[1],.01)
    close(p.h+delta[2],q.h+1.81)
   }
  }
 }
 steerMount(q,0,-.55);advance(1,{forward:1,boost:true});advance(1)
 assert(q.h+height(q)>z+10)
 const a=local(q)
 advance(1,{forward:-1});advance(1)
 assert(local(q)[1]<a[1])
 advance(11,{lift:-1});assert(q.landed)
 exitShip(q);assert(q.walk)
 console.log('Lift, hover, reverse, strafe, camera orbit, climb, touchdown at',fps,'fps')
}
const q=home()
board(q);setGeo(q,home().lat,home().lon,0,0);liftOff(q)
let last=0,peak=0
for(let i=0;i<480;i++){
 fly(q,1/60,{forward:1})
 const z=height(q)+q.h
 assert(Math.abs(z-last)<3,'jump '+last+' to '+z+' at '+local(q))
 last=z;peak=Math.max(peak,z)
}
assert(peak<7&&local(q)[1]>60)
q.auto=q.precision=true;const a=local(q);fly(q,12,{})
assert(q.landed);close(local(q)[0],a[0]);close(local(q)[1],a[1])
console.log('Low flight stays level and landing in place passed')
const physics=js.split('const alpine=')[0]
for(const name of ['ascent','expedition','flight'])Function(physics+'\n'+read('source/test-'+name+'.js','utf8'))()
// Exercise the actual DOM handlers with both pointer-lock and drag-only hosts.
const ui=read('public/flight.js','utf8')
const eventTarget=()=>({addEventListener(name,fn){this[name]=fn}})
for(const relative of [true,false]){
 const canvas=eventTarget(),win=eventTarget(),doc=eventTarget()
 doc.body={classList:{toggle(){}}}
 doc.exitPointerLock=()=>{doc.pointerLockElement=null;doc.pointerlockchange()}
 if(relative)canvas.requestPointerLock=()=>{doc.pointerLockElement=canvas;doc.pointerlockchange()}
 const mount=home();board(mount);liftOff(mount)
 const getInput=Function('s','canvas','document','window','steerMount',`
 let keys={},paused=false,panel='',drag=null,firstPerson=false,focusPoint,dpr=1
 const flightDeck={settings:{level:true}},companions={pointer:()=>false},forge={pointer:()=>false},$=()=>({}),manual=()=>{},walkInput=()=>({forward:0,side:0})
 `+ui.slice(ui.indexOf('function navInput'),ui.indexOf('function flightKey'))+
 'function flightKey(){}\n'+ui.slice(ui.indexOf('let steering=false'))+';return navInput')(mount,canvas,doc,win,steerMount)
 const before=mount.yaw
 const down={button:2,buttons:2,pointerType:'mouse',clientX:400,clientY:330}
 canvas.onpointerdown(down);canvas.mousedown(down)
 if(relative)doc.mousemove({movementX:140,movementY:-60,buttons:2})
 else canvas.onpointermove({...down,clientX:540,clientY:270})
 close(mount.yaw-before,.616);close(mount.pitch,-.228)
 canvas.mousedown({button:0,buttons:3})
 assert.equal(getInput().forward,1)
 win.mouseup({button:2,buttons:1})
 assert.equal(getInput().forward,0)
 assert(!doc.pointerLockElement)
}
console.log('Right-drag, simultaneous mouse buttons, pointer release and fallback controls passed')
