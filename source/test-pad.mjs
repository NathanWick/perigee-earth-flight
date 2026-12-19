import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const source=file=>read('public/'+file+'.js','utf8')
const padDevice={mapping:'standard',id:'Xbox',index:1,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({value:0,pressed:false}))}
let connected=true,focus=true
const navigator={getGamepads:()=>[null,connected?padDevice:null]}
const els=new Map(),events=[],classes=new Set()
const document={hasFocus:()=>focus,body:{classList:{toggle(name,on){if(on)classes.add(name);else classes.delete(name)}}}}
const $=id=>{
 if(!els.has(id))els.set(id,{id,style:{},dataset:{},textContent:id,setAttribute(){},querySelector(){return $(id+'Key')},
  getClientRects(){return [1]},getBoundingClientRect(){return {left:0,top:id==='resume'?0:60,height:42,width:160}},
  scrollIntoView(){},focus(){document.activeElement=this},click(){this.onclick()},querySelectorAll(){return [$('resume'),$('christmas')]}})
 return els.get(id)
}
const flight=source('flight'),exp=source('expedition')
const game=Function('navigator','document','$','events',`
 let keys={},joyX=0,joyY=0,pendingFlight,drag,firstPerson,mobileDisplay=false
 const window={addEventListener(){}},innerWidth=900,innerHeight=600,started=true,flightDeck={advance(){},settings:{level:true}}
 let panel='',paused=false
 const forge={active:()=>false,enabled:false,key(k){if(k==='KeyG')this.enabled=true;events.push(k)},close(){this.enabled=false},stroke(d){events.push(d?'dig':'place')},cycle(i){events.push(i)},undo(){events.push('undo')}}
 const companions={call(){events.push('recall')},arm(v){this.armed=v},pointer(e){events.push([e.clientX,e.clientY])}}
 const fieldcraft={key(k){events.push(k)}}
 const trail={key(){return false},action(){return false},cycle(i){events.push('slot'+i)}}
 const handlers={KeyY:()=>events.push('home'),KeyV:()=>events.push('camera')}
 function openPanel(p){panel=p}
 function menu(v){paused=v}
 function orbitAssist(){events.push('orbit')}
 function displays(){}
 function guidance(){events.push('land')}
 function flightKey(){liftOff(s)}
 function manual(){s.auto=false}
 function notify(){}
 function recenter(){}
 function fastForward(){}
 function aimTarget(){}
 `+source('physics')+'\n'+source('universe')+'\n'+exp.slice(exp.indexOf('function surfaceMode'),exp.indexOf('function pointInView'))+
 flight.slice(flight.indexOf('function navInput'),flight.indexOf('function flightKey'))+
 source('controller')+`
 let s=home()
 $('resume').onclick=()=>menu(false)
 return {s,get keys(){return keys},get panel(){return panel},get paused(){return paused},get snow(){return festive},step(t){
  const v=pad.poll(t);pad.display()
  const c=navInput();pad.mixInput(c,v)
  if(!paused){courseInput(s,c,.016);fly(s,.016,c)}
  return c
 }}`)(navigator,document,$,events)
let t=0
function step(...buttons){
 padDevice.buttons.forEach((b,i)=>{b.value=+buttons.includes(i);b.pressed=!!b.value})
 return game.step(t+=16)
}
function tap(i){step(i);step()}
padDevice.axes=[.03,-.12,.1,.082]
assert.equal(step().forward,0)
assert(!classes.has('gamepad'))
const heldAim=game.s.tilt
padDevice.axes=[0,-1,0,.04]
for(let i=0;i<30;i++)step()
assert.equal(game.s.tilt,heldAim)
padDevice.axes=[.5,-.75,.62,-.46]
let c=step(10)
assert(classes.has('gamepad')&&c.forward>.55&&c.forward<1&&c.side>.32&&!c.boost&&c.look>.3&&c.vertical<-.1)
padDevice.axes=[0,-1,0,0]
for(let j=0;j<40;j++)step(6)
assert(Math.abs(game.s.v-4.32)<.02,'LT must not sprint')
padDevice.axes.fill(0);step()
padDevice.axes[1]=-1
assert(!step().boost,'a long hold is not a tap')
padDevice.axes.fill(0);step()
padDevice.axes[1]=1;assert(!step().boost,'opposite flick')
padDevice.axes.fill(0);step()
padDevice.axes[1]=-1;assert(!step().boost)
padDevice.axes.fill(0);step();step()
padDevice.axes[1]=-1
assert(step().boost)
for(let j=0;j<45;j++)step()
assert(Math.abs(game.s.v-6.5)<.02)
for(let j=0;j<55;j++)step(10)
assert(Math.abs(game.s.v-12.8)<.02)
assert(!step().quick)
for(let j=0;j<40;j++)step()
assert(Math.abs(game.s.v-6.5)<.02)
padDevice.axes.fill(0)
for(let j=0;j<40;j++)step()
assert(game.s.v<.01)
padDevice.axes[1]=-1
assert(!step().boost)
tap(10);tap(10);assert(step().boost&&!step().quick)
padDevice.axes.fill(0)
console.log('Double push, direction, hold L3, release and neutral reset passed')
tap(0);assert(game.s.jump>0)
tap(2);assert.equal(events.pop(),'KeyZ')
tap(12);assert.equal(game.panel,'reserves')
tap(1);assert.equal(game.panel,'')
tap(13);tap(5);step(7);step(7);step();tap(6);tap(2)
assert.deepEqual(events.splice(0),['KeyG',1,'place','dig','undo'])
tap(1)
// Recall while using both sticks and a held movement key. Keep looking
// and board without ever returning the sticks to their dead zones.
game.s.ship.lat+=0.0001
game.keys.KeyW=true
padDevice.axes=[0,-.82,.7,.4]
let recall=step(3)
assert(game.s.walk&&game.keys.KeyW&&recall.look>0&&recall.forward>0,'recall dropped controls')
assert(step().look>0)
assert(step(3).turn>0&&!game.s.walk&&game.s.landed,'board should preserve look')
assert(step().turn>0&&game.s.landed,'old walk input launched the ship')
step(7);assert(!game.s.landed,'new throttle should launch without neutral')
console.log('Recall, turn, board, launch without releasing sticks passed')
padDevice.axes=[0,-1,.85,.4]
c=step(7,5)
assert(c.lift===1&&c.turn>0&&c.forward===1&&c.pitch>0&&c.boost)
padDevice.axes.fill(0);assert.equal(step(6).lift,-.54)
Object.assign(game.s,{h:1000,launch:false,auto:false,coast:false,landed:false,hold:false})
padDevice.axes[1]=-1
tap(11);assert(game.s.course)
padDevice.axes=[0,0,.86,-.41]
c=step();assert(c.forward===1&&c.pitch===0&&c.turn===0&&game.s.orbitYaw>.01)
padDevice.axes.fill(0);tap(11);assert(!game.s.course)
console.log('Forward + R3 engages course, pan independent, R3 releases')
padDevice.buttons[6].value=.5
const half=game.step(t+=16).lift
assert(half<0&&half>-.2)
tap(2);tap(12);tap(13);tap(14)
assert.deepEqual(events.splice(0),['land','orbit','home','camera'])
tap(9);assert(game.paused)
tap(13);assert.equal(document.activeElement.id,'christmas')
tap(0);assert.equal(game.snow,false)
tap(1);assert(!game.paused)
focus=false;padDevice.axes[0]=1;assert.equal(step().side,0)
focus=true;assert.equal(step().side,0)
padDevice.axes.fill(0);step()
connected=false;step();assert(game.paused&&!classes.has('gamepad'))
padDevice.id='DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)'
padDevice.buttons.push({value:0,pressed:false})
connected=true;step();tap(9)
assert(!game.paused)
Object.assign(game.s,{walk:true,body:0,landed:true})
step()
assert(classes.has('dualsense')&&$('padState').textContent.includes('DualSense'))
assert($('padHints').textContent.includes('△')&&$('padHints').textContent.includes('R3'))
tap(14);assert.equal(game.panel,'bonds')
tap(1);tap(17);assert.equal(game.panel,'bonds')
tap(1);tap(11);assert.equal(events.pop(),'recall')
tap(4);assert.equal(events.pop(),'slot-1')
assert(!step(5).boost);assert.equal(events.pop(),'slot1')
step();step(4,5);step();assert.equal(game.panel,'guideBook')
tap(1);tap(9);assert(game.paused)
console.log('DualSense glyphs, D-pad, touchpad, recall and Options passed')
console.log('Gamepad movement, dead zone, jumping, leashing, building, flight, menus, focus loss and disconnect passed')
