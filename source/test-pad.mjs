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
  getClientRects(){return [1]},getBoundingClientRect(){return {left:id==='gearPage'?184:0,top:id==='padTravel'?0:id==='christmas'?120:60,height:42,width:160}},
  scrollIntoView(){},focus(){document.activeElement=this},click(){this.onclick()},querySelectorAll(){return [$('padTravel'),$('worldTools'),$('gearPage'),$('christmas')]}})
 return els.get(id)
}
// The pictures the dials borrow, in #dialArt, are not choices on the wheel.
const commands=Array.from(read('source/shell.html','utf8').split('id="padWheel"')[1].matchAll(/<div( data-flight| data-walk)? data-action="(\w+)" data-kind="(\w+)">.*?<span[^>]*>([^<]+)/g),
 ([,flight,action,kind,textContent])=>({
  dataset:{action,kind,flight:flight===' data-flight'?flight:undefined,walk:flight===' data-walk'?flight:undefined},textContent,querySelector(){return null},style:{},setAttribute(k,v){this[k]=v}
 }))
const dial=$('padWheel')
dial.style.setProperty=(k,v)=>dial.style[k]=v
dial.querySelectorAll=()=>commands
$('scout').querySelector=selector=>({click(){events.push(selector)}})
const flight=source('flight'),exp=source('expedition')
// Sprint speeds are remembered by the device. A linked owner's computer keeps
// the ordinary ones, which the rest of this file measures.
const kept=new Map([['nmc.fix','{}']])
const localStorage={getItem:k=>kept.get(k)??null,setItem:(k,v)=>kept.set(k,String(v)),removeItem:k=>kept.delete(k)}
const boot=()=>Function('navigator','document','$','events','localStorage',`
 let keys={},joyX=0,joyY=0,pendingFlight,drag,firstPerson,mobileDisplay=false
 const listeners={},window={addEventListener(k,f){listeners[k]=f}},innerWidth=900,innerHeight=600,started=true,flightDeck={advance(){},settings:{level:true}}
 let panel='',paused=false
 const earthChart={padMap(t){if(t===0){openPanel('chartPanel');return true}return false}}
 const forge={active:()=>false}
 const waterLab={active:false,drop(){events.push('pour')},exit(){this.active=false;events.push('exitWater')}}
 const companions={call(){events.push('recall')},arm(v){this.armed=v},pointer(e){events.push([e.clientX,e.clientY])}}
 const fieldcraft={releaseAxe(){},key(k){events.push(k)}}
 const trail={stopBeam(){},key(){return false},action(){return false},cycle(i){events.push('slot'+i)}}
 function releaseSteering(){}
 const godMode={enter(){events.push('god')},swap(){events.push('swap')},garden(){events.push('garden')}}
 const buggy={drive(){},toggle(kind){
  if(kind==='tractor')s.rover={tractor:true,plow:false}
  else delete s.rover
 },plow(){s.rover.plow=!s.rover.plow}}
 const landingSpeed={close(){},available:()=>false,padInput:()=>false}
 let wakes=0
 function wakeAudio(){wakes++}
 const handlers={KeyK:()=>events.push('orbit hold'),FlyHome:()=>events.push('home'),KeyV:()=>events.push('camera'),KeyM:()=>events.push('sound')}
 function openPanel(p){panel=p}
 function menu(v){paused=v}
 function canToggleMenu(){return true}
 function toggleMenu(){menu(!paused)}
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
 $('padTravel').onclick=()=>menu(false)
 return {get pad(){return pad},get wakes(){return wakes},s,fieldcraft,trail,companions,waterLab,listeners,get keys(){return keys},get panel(){return panel},get paused(){return paused},get snow(){return festive},step(t){
  const v=pad.poll(t);pad.display()
  const c=navInput();pad.mixInput(c,v)
  if(!paused){courseInput(s,c,.016);fly(s,.016,c)}
  return c
 }}`)(navigator,document,$,events,localStorage)
let game=boot(),t=0
function step(...buttons){
 padDevice.buttons.forEach((b,i)=>{b.value=+buttons.includes(i);b.pressed=!!b.value})
 return game.step(t+=16)
}
function tap(i){step(i);step()}
// The first press must start saved sound. Sticks and an idle pad are not a
// browser gesture. Every later press can revive a suspended device.
step();padDevice.axes[0]=.8;step();padDevice.axes[0]=0;step()
assert.equal(game.wakes,0,'an idle pad or a stick alone is no gesture')
step(5);assert.equal(game.wakes,1,'first pad press starts sound')
step(5);assert.equal(game.wakes,1,'holding does not retry each frame')
step();assert.equal(game.wakes,2)
events.length=0
// Tab shares the controller command list without requiring a connected pad.
function keyboard(code,extra={}){
 let handled=false
 game.listeners.keydown({code,preventDefault(){handled=true},stopImmediatePropagation(){},...extra})
 return handled
}
function keyboardWheel(ship){
 const input=n=>({closest:()=>({getClientRects:()=>Array(n)})})
 assert(!keyboard('Tab',{target:input(1)}),'a visible slider keeps native Tab')
 assert(!keyboard('Tab',{shiftKey:true}))
 assert(keyboard('Tab',{target:input(0)}),'hidden sliders cannot steal Tab')
 assert(!dial.hidden&&dial.dataset.choice==='up')
 assert.equal(dial.dataset.mode,ship?'ship':'walk')
 assert.match($('wheelTip').textContent,/Enter/)
 assert.match($('wheelCancel').textContent,/Esc/)
 assert.equal(commands.find(i=>i.dataset.action==='craft').hidden,ship)
 assert.equal(commands.find(i=>i.dataset.action==='groupSpeed').hidden,ship)
 keyboard('ArrowRight')
 assert.equal(dial.dataset.choice,'groupCrew')
 keyboard('Enter')
 assert.equal(dial.dataset.page,'crew')
 assert.equal(dial.dataset.choice,'fieldGuide')
 keyboard('ArrowDown')
 keyboard('ArrowUp')
 keyboard('Escape')
 assert.equal(dial.dataset.choice,'groupCrew')
 for(let i=0;i<2;i++)keyboard('ArrowLeft')
 assert.equal(dial.dataset.choice,'sound')
 game.step(t+=1800)
 assert(!dial.hidden,'keyboard highlights cannot time out')
 keyboard('Enter')
 assert.equal(events.pop(),'sound')
 assert(!dial.hidden)
 keyboard('Escape');assert(dial.hidden)
 keyboard('Tab');keyboard('Tab')
 assert(dial.hidden)
 keyboard('Tab');game.listeners.blur()
 assert(dial.hidden)
}
keyboardWheel(false)
padDevice.axes=[.03,-.12,.1,.082]
assert.equal(step().forward,0)
assert(!classes.has('gamepad'))
const heldAim=game.s.tilt
padDevice.axes=[0,-1,0,.04]
for(let i=0;i<30;i++)step()
assert.equal(game.s.tilt,heldAim)
padDevice.axes=[.5,-.75,.62,-.46]
let c=step()
assert(classes.has('gamepad')&&c.forward>.55&&c.forward<1&&c.side>.32&&!c.boost&&c.look>.3&&c.vertical<-.1)
game.s.scoped=true
const aim=step()
assert(Math.abs(aim.look/c.look-1.05)<.01&&Math.abs(aim.vertical/c.vertical-1.05)<.01,'aim keeps normal turn authority')
game.s.scoped=false
padDevice.axes=[0,-1,0,0]
for(let j=0;j<40;j++)step(6)
assert(Math.abs(game.s.v-3.2)<.02,'LT must not sprint')
padDevice.axes.fill(0);step()
padDevice.axes[1]=-1;step()
padDevice.axes.fill(0);step()
padDevice.axes[1]=-1;assert(!step().boost,'double push must not toggle')
for(let j=0;j<55;j++)assert(step(10).boost)
assert(Math.abs(game.s.v-11)<.02)
padDevice.axes.fill(0)
for(let j=0;j<40;j++)step()
assert(game.s.v<.01)
padDevice.axes[1]=-1
assert(step().boost,'run survives stopping')
tap(10)
for(let j=0;j<40;j++)step()
assert(Math.abs(game.s.v-3.2)<.02)
padDevice.axes.fill(0)
function speedWheel(){
 step(4,5);game.step(t+=1010)
 assert(!$('padWheel').hidden)
 step(4,5,10);step(4,5);step();tap(1);step()
}
speedWheel()
assert(!step().boost&&step().superSprint,'wheel L3 must not latch running')
padDevice.axes[1]=-1
for(let i=0;i<42;i++)step()
assert(Math.abs(game.s.v-3.2)<.02)
tap(10)
for(let i=0;i<340;i++)step()
assert(game.s.v>600&&game.s.v<=621)
tap(10);padDevice.axes.fill(0)
speedWheel()
assert(!step().superSprint)
console.log('L3 press, hold, idle, wheel speed and toggle off passed')
// Mode taps are independent of both sticks. Holding LT must only change
// mode once and must not drop even one frame of movement or flight lift.
{
 const tool=game.trail,oldKey=tool.key
 tool.select=i=>events.push(i)
 tool.key=k=>{events.push(k);return true}
 padDevice.axes=[.55,-.73,.42,-.31]
 tool.spadeMode='Dig'
 function checkMode(expected,...buttons){
  const before=step(...buttons)
  for(const c of [step(6,...buttons),step(6,...buttons),step(...buttons)]){
   for(const key of ['forward','side','look','vertical','boost','lift'])assert.equal(c[key],before[key],key)
  }
  assert.deepEqual(events.splice(0),[expected])
 }
 checkMode(8)
 tap(10);assert(step().boost);checkMode(8);tap(10)
 game.s.wings=true;game.s.jump=18
 checkMode(8,1)
 for(let i=0;i<32;i++)assert(!step(10).fastDive,'premature dive')
 assert(step(10).fastDive,'L3 hold must dive after 500 ms')
 const release=step()
 assert(!release.fastDive&&!release.boost,'dive release must not latch')
 tap(10);assert(step().boost);tap(10)
 assert(!step().boost)
 game.s.wings=false;game.s.jump=game.s.jv=0
 // On foot the same button slams from a jump. A tap still toggles the run.
 game.s.jump=.5;game.s.jv=2
 for(let i=0;i<8;i++)assert(!step(10).fastDive,'jump slam too eager')
 for(let i=0;i<14;i++)step(10)
 assert(step(10).fastDive,'L3 hold must slam from a jump')
 game.s.jump=game.s.jv=0;assert(!step(10).fastDive)
 game.s.jump=.5;for(let i=0;i<40;i++)assert(!step(10).fastDive,'a held button must not slam the next jump')
 game.s.jump=0;step();assert(!step().boost,'a slam must not latch the run')
 delete tool.spadeMode
 tool.handTorch=true;checkMode(3);delete tool.handTorch
 tool.torchTool=true;checkMode(7);delete tool.torchTool
 tool.axe=true;checkMode('Slash')
 game.fieldcraft.target={wood:{group:true}}
 game.fieldcraft.beamKey=k=>tool.key(k)
 checkMode('Slash')
 delete game.fieldcraft.target;delete game.fieldcraft.beamKey
 delete tool.axe;delete tool.select;tool.key=oldKey
 padDevice.axes.fill(0);step()
}
console.log('Tool modes change once while walking, running and descending without interrupting either stick')
// Moving the wood must leave the stick live on every input frame.
const kit=game.fieldcraft
kit.padMove=nudge=>{events.push(nudge?'nudge':'lift');kit.placing=true;return true}
kit.moveGroupSize=3
kit.beamKey=k=>events.push(k)
game.trail.axe=true
padDevice.axes[1]=-1
for(const c of [step(6),step(6),step()])assert.equal(c.forward,1)
assert(kit.placing)
kit.placing=false
step(2,6);step(2);step()
assert.deepEqual(events.splice(0),['lift','Slash'],'LT lifts a joined build once, X + LT changes cut scope')
kit.canStack=kit.canCopyOne=true
tap(12);step(2,12);step(2);step()
assert.deepEqual(events.splice(0),['copyOne','copyAll'],'Up copies one log of a joined build, X + Up copies all of it')
kit.canStack=false
tap(12);step(2,12);step(2);step()
assert.deepEqual(events.splice(0),['copyOne','copyAll'],'Up copies one upright or board that has no stack')
// Hold Up: the copy in hand grows to the whole group, once.
kit.beamKey=k=>{events.push(k);kit.placing=true;return true}
kit.padBuild=k=>events.push(k)
for(let i=0;i<30;i++)step(12)
step();assert.deepEqual(events.splice(0),['copyOne','copyAll'],'holding Up copies the group')
kit.placing=false
step(12);step(12);step(12,7);for(let i=0;i<30;i++)step(12)
step();assert.deepEqual(events.splice(0),['copyOne','place'],'placing during the hold keeps the single copy')
kit.placing=false
kit.beamKey=k=>events.push(k);delete kit.padBuild
delete kit.canStack;delete kit.canCopyOne
delete kit.moveGroupSize;delete kit.beamKey;delete game.trail.axe
padDevice.axes.fill(0);step()
tap(3);kit.placing=false
step(2);step(2,3);step(2);step();kit.placing=false
step(3,2);step();kit.placing=false
assert.deepEqual(events.splice(0),['lift','nudge','nudge'],'Utility release must not cycle snap or tools')
kit.canNudge=true
tap(3);kit.placing=false
for(let i=0;i<25;i++)step(3)
step()
assert.deepEqual(events.splice(0),['lift','nudge'],'tap lifts once, holding starts nudge without placing')
kit.placementItem={nudge:true}
kit.switchCamera=()=>events.push('view')
kit.padBuild=action=>events.push(action)
for(let i=0;i<55;i++)step(3)
step()
assert.deepEqual(events.splice(0),['view'],'second hold changes camera once without dropping')
for(let i=0;i<25;i++)step(3)
step()
tap(3)
assert.deepEqual(events.splice(0),['view','place'],'toggle back and tap to place')
step(3)
kit.placementItem={nudge:true}
step()
assert.deepEqual(events.splice(0),[],'stale release cannot place another pickup')
delete kit.placementItem
delete kit.switchCamera
kit.placing=false
delete kit.canNudge
delete kit.padMove
Object.assign(kit,{placing:true,joining:true,wallMove:true,padBuild(action){events.push(action)}})
padDevice.axes[1]=-1
for(let i=0;i<35;i++)step()
for(const button of [12,13,15,11,2,10,7]){
 for(const input of [step(button),step(button),step()]){
  assert.equal(input.forward,1)
  assert(!input.boost)
 }
 assert(Math.abs(game.s.v-3.2)<.02)
}
assert.deepEqual(events.splice(0),['up','down','right','adjust','turn','stand','place'])
for(const input of [step(6),step(6,11),step(6),step()])assert.equal(input.forward,1)
assert.deepEqual(events.splice(0),['face'],'LT + R3 should re-centre without opening Adjust or cycling tools')
assert(step(6,10).boost)
assert(step(6).boost&&step().boost)
assert(!step(6,10).boost)
assert(!step().boost)
assert.deepEqual(events,[], 'Instant run while carrying must not rotate, stand, cycle snap or drop')
tap(4);tap(5)
step(6);step(6,14);step();step(6);step(6,15);step();tap(6)
assert.deepEqual(events.splice(0),['slot-1','slot1','previous','snap','shape'])
function holdRun(){
 for(let i=0;i<36;i++)assert.equal(step(10).forward,1)
 return step()
}
assert(holdRun().boost)
assert(!holdRun().boost)
assert.deepEqual(events,[],'Holding L3 should never flip the piece')
game.s.wings=true;game.s.jump=12
assert(holdRun().boost)
for(let i=0;i<20;i++){
 const input=step(0)
 assert(input.boost&&input.forward===1)
 assert.equal(input.lift,i*16<210?0:1)
}
step()
assert.deepEqual(events,[],'Climbing should never join the piece')
game.s.wings=false;game.s.jump=game.s.jv=0
// The first Cross/A of a flight command must never join or drop a piece.
step()
tap(0);tap(0)
assert(game.s.wings&&kit.placing)
for(let j=0;j<30;j++)step()
assert.deepEqual(events,[])
tap(0);tap(0)
assert(game.s.gliding||!game.s.wings)
Object.assign(game.s,{wings:false,gliding:false,landLatch:false,jump:0,jv:0})
step();tap(0)
for(let j=0;j<26;j++)step()
assert.deepEqual(events.splice(0),['join'])
tap(0);step(7);step()
for(let j=0;j<26;j++)step()
assert.deepEqual(events.splice(0),['place'],'placing cancels pending join')
kit.placing=kit.joining=false
globalThis.fieldItems={heldItem:{},primary(){events.push('put down');return true}}
tap(0);tap(0)
assert(game.s.wings)
assert.deepEqual(events,[])
tap(7)
assert.deepEqual(events.splice(0),['put down'])
delete globalThis.fieldItems
Object.assign(game.s,{wings:false,gliding:false,landLatch:false,jump:0,jv:0})
step()
kit.binding=true;kit.bindAction=()=>events.push('bind')
assert.equal(step(7).forward,1)
assert.deepEqual(events.splice(0),['bind'])
kit.bindPending=true
tap(0);tap(0)
assert(game.s.wings)
assert.deepEqual(events,[])
kit.bindPending=false
Object.assign(game.s,{wings:false,gliding:false,landLatch:false,jump:0,jv:0})
step()
kit.beamKey=k=>{if(k==='Enter'){events.push('use');return true}}
assert.equal(step(0).forward,1)
step()
assert.deepEqual(events.splice(0),['use'],'Use furniture before an idle binding tool consumes A')
delete kit.beamKey
kit.binding=false
padDevice.axes.fill(0);step()
game.trail.resizeShovel=dir=>{events.push(dir);return true}
tap(13);tap(12);assert.deepEqual(events.splice(0),[-1,1])
// Held, it runs on after a third of a second, and stops on release, on any
// other press or once nothing can be resized.
for(let i=0;i<20;i++)step(12)
assert.deepEqual(events.splice(0),[1],'a short hold is still one step')
for(let i=0;i<30;i++)step(12)
assert(events.length>=4&&events.length<=6&&events.every(d=>d===1),events.join());events.length=0
step();for(let i=0;i<40;i++)step();assert.deepEqual(events.splice(0),[])
step(13);step(13,14);for(let i=0;i<60;i++)step(13);assert.deepEqual(events.splice(0).filter(Number),[-1])
step();
delete game.trail.resizeShovel
console.log('Build actions, binding and flight keep the stick live, L3 tap and hold are separate')
tap(0);assert(game.s.jump>0)
let peak=0
for(let i=0;i<55;i++){step();peak=Math.max(peak,game.s.jump)}
assert(peak>.83&&peak<.85&&game.s.jump===0,'Single jump height and touchdown')
tap(2);assert.equal(events.pop(),'KeyZ')
tap(12);tap(13);assert.equal(game.panel,'')
step(4,5);game.step(t+=649);assert($('padWheel').hidden);step();step()
assert.deepEqual(events.splice(0),[])
// A move with no target must leave the ship parked where it was.
game.s.ship.lat+=0.0001
const oldShip={...game.s.ship}
tap(3);assert.deepEqual(game.s.ship,oldShip);assert(game.s.walk)
game.companions.quickRide=()=>{events.push("ride");return true}
tap(3);assert.equal(events.pop(),"ride");assert(game.s.walk)
delete game.companions.quickRide
game.s.rover={contacts:4,vz:0,pitch:0}
assert.equal(step(7).forward,1)
assert.equal(step(6).forward,-1)
assert(step(7,0).handbrake)
assert(step(10).boost)
tap(14);assert.equal(events.pop(),'camera')
tap(3);assert(!game.s.rover)
step()
assert(!step().boost)
console.log('Truck controls for throttle, brake, drift, boost, camera and pack passed')
function wheel(dir){
 step(4,5);game.step(t+=649);assert($('padWheel').hidden);game.step(t+=1)
 assert(!$('padWheel').hidden)
 step(4,5,dir);step();assert(!dial.hidden);tap(0);step()
 assert($('padWheel').hidden)
}
const visible=()=>commands.filter(item=>!item.hidden)
const action=id=>commands.find(item=>item.dataset.action===id)
function point(item,extra=0){
 assert(!item.hidden)
 const angle=Math.atan2(parseFloat(item.style.left)-50,50-parseFloat(item.style.top))+extra*2*Math.PI/visible().length
 const axes=[Math.sin(angle),-Math.cos(angle)]
 padDevice.axes=game.s.walk?[...axes,0,0]:[0,0,...axes]
 step()
}
function confirm(){padDevice.axes.fill(0);tap(0)}
function testRing(ship){
 const linked=!!globalThis.fixDesk
 step(4,5);game.step(t+=1010)
 const main=visible(),found=[]
 assert.deepEqual(main.map(i=>i.dataset.action==='god'?i.dataset.action:i.dataset.kind),['nav','crew','viewKey','god',...(ship?[]:['vehicles']),'world','clock',...(ship?[]:['craft','games','learn','speed']),'pilot','soundKey',...(linked?['fix']:[])])
 const geometry=()=>visible().map(item=>[item.style.left,item.style.top,item.style.width,item.style.height])
 const before=geometry()
 for(const parent of main){
  point(parent)
  assert.equal(dial.dataset.choice,parent.dataset.action)
  assert.equal(parent['aria-current'],'true')
  game.step(t+=760)
  assert(!dial.hidden)
  assert.deepEqual(geometry(),before,'browsing cannot move or resize categories')
  const kind=parent.dataset.kind
  if(!parent.dataset.action.startsWith('group')){assert(!dial.hidden);found.push(parent.dataset.action);continue}
  if(!ship&&kind==='pilot'){
   assert(!dial.hidden)
   found.push('down') // sole on-foot ship action is a shortcut on the first ring
   continue
  }
  if(kind==='crew'||kind==='world')game.step(t+=21)
  else tap(0)
  assert.equal(dial.dataset.page,kind)
  assert.equal(dial.dataset.choice,'','held direction must not pick a destination')
  const items=visible(),fixed=geometry()
  assert(items.length>1&&items.length<=(kind==='pilot'?12:9))
  if(kind==='vehicles')assert.deepEqual(items.map(i=>i.dataset.action),['buggy','roadster','tractor','front','leveler','submarine','ski','takeMe'])
  if(kind==='crew')assert(['fieldGuide','left','character'].every(id=>items.includes(action(id))),'the field guide, pets and Character belong together')
  if(kind==='world')assert(['weather','giants','christmas'].every(id=>items.includes(action(id))))
  // Rotate straight to another sector without centring first.
  if(kind==='world'){point(items[2]);assert.equal(dial.dataset.choice,items[2].dataset.action)}
  padDevice.axes.fill(0);step()
  for(const item of items){
   point(item)
   assert.equal(dial.dataset.choice,item.dataset.action)
   assert.equal(item.dataset.kind,kind)
   assert.equal(item['aria-current'],'true')
   game.step(t+=755);assert(!dial.hidden&&dial.dataset.page===kind)
   found.push(item.dataset.action)
  }
  assert.deepEqual(geometry(),fixed)
  if(kind==='world'){
   point(items[4]);point(items[4],.54)
   assert.equal(dial.dataset.choice,items[4].dataset.action,'jitter at boundary')
   tap(7)
   assert.equal(dial.dataset.choice,items[5].dataset.action,'held stick must not undo fine step')
   tap(6)
   assert.equal(dial.dataset.choice,items[4].dataset.action)
  }
  padDevice.axes.fill(0);tap(1)
  assert.equal(dial.dataset.choice,parent.dataset.action,'return to highlighted parent')
  assert.deepEqual(geometry(),before)
 }
 const expected=commands.filter(i=>!i.dataset.action.startsWith('group')&&i.dataset[ship?'walk':'flight']===undefined&&(i.dataset.action!=='fix'||linked))
 assert.equal(found.includes('roadster'),!ship)
 assert.equal(found.includes('submarine'),!ship)
 assert.equal(found.length,(ship?31:37)+(linked?1:0))
 assert(found.includes('fieldGuide')&&found.includes('equipment'))
 assert.deepEqual(found.sort(),expected.map(i=>i.dataset.action).sort())
 point(action(ship?'groupPilot':'groupWorld'));confirm()
 point(action(ship?'orbitHold':'garden'))
 game.step(t+=779);assert(!dial.hidden)
 game.step(t+=1);assert(dial.hidden)
 padDevice.axes.fill(0);step()
 assert.equal(events.pop(),ship?'orbit hold':'garden')
 step(4,5);game.step(t+=1010)
 point(main[1]);tap(1);padDevice.axes.fill(0);step();step()
 assert(dial.hidden)
 assert.equal(game.panel,'')
 assert.equal(events.length,0)
}
testRing(false)
// Players send feedback from the same place where the owner tells Claude.
globalThis.fixDesk={linked:false};testRing(false);fixDesk.linked=true;testRing(false)
{
 // A spoken note keeps the dial up and owns every button until it ends.
 const keys=[]
 Object.assign(fixDesk,{talking:false,talk(){return this.talking=true},endTalk(){this.talking=false},
  talkKey(key){keys.push(key);if(key!=='new')game.pad.closeWheel()}})
 const speak=()=>{step();step();step(4,5);game.step(t+=1010);point(action('fix'));confirm();assert(!dial.hidden&&fixDesk.talking)}
 speak();tap(3);tap(12);assert(!dial.hidden);tap(0);assert(dial.hidden&&!fixDesk.talking)
 speak();tap(1);assert(dial.hidden)
 speak();tap(2);assert(dial.hidden)
 assert.deepEqual(keys,['new','send','cancel','edit'])
 // Without a microphone the full screen opens instead.
 let opened=0
 fixDesk.talk=()=>false;fixDesk.open=()=>opened++
 step();step();step(4,5);game.step(t+=1010);point(action('fix'));confirm()
 assert(dial.hidden);assert.equal(opened,1);step();step()
}
delete globalThis.fixDesk
{
 const opened=[]
 globalThis.quickFind={open:(entries,controller)=>opened.push({entries,controller}),move:()=>false}
 step(4,5);game.step(t+=1010);step();tap(2)
 assert(!dial.hidden&&opened.length===0,'a tap must not enter search')
 step(2);game.step(t+=550);step()
 assert(dial.hidden&&opened[0].controller)
 assert(opened[0].entries.some(item=>item.tags==='ski')&&!opened[0].entries.some(item=>item.tags.startsWith('group')))
 keyboard('Tab');keyboard('Slash');step()
 assert(dial.hidden&&!opened[1].controller)
 delete globalThis.quickFind
}
step(4,5);game.step(t+=1010)
point(action('groupVehicles'));confirm()
point(action('tractor'));confirm();step()
assert(dial.hidden&&game.s.rover.tractor)
tap(13);assert(game.s.rover.plow)
tap(13);assert(!game.s.rover.plow)
tap(3);assert(!game.s.rover)
assert.equal(step().flightBoost,3)
step(4,5);game.step(t+=1010)
point(action('groupSpeed'));confirm()
assert.deepEqual(visible().map(i=>i.dataset.action),['flySprint','runSprint','wings'])
point(action('flySprint'))
for(const factor of [2,3,4,8,16,0]){
 tap(factor===3?0:11)
 assert(!dial.hidden&&dial.dataset.page==='speed')
 assert.equal(action('flySprint').dataset.state,factor?factor+'×':'Off')
}
padDevice.axes.fill(0);step()
point(action('runSprint'));confirm()
assert.equal(action('runSprint').dataset.state,'2×')
confirm()
assert.equal(action('runSprint').dataset.state,'Super')
assert.equal(action('flySprint').dataset.state,'Off')
tap(1);tap(1)
assert(dial.hidden)
assert(step().superSprint&&!step().flySprint)
for(const factor of [2,3,4,8,16,0]){
 $('airSprint').onchange({target:{value:String(factor)}})
 const c=step()
 assert.equal(c.flySprint,!!factor)
 assert.equal(c.superSprint,true)
 assert.equal(c.flightBoost,factor||16)
}
$('sprintSpeed').onchange({target:{value:'0'}})
assert(!step().superSprint&&!step().flySprint&&step().runBoost===1)
$('sprintSpeed').onchange({target:{value:'2'}})
assert(!step().superSprint&&step().runBoost===2)
$('sprintSpeed').onchange({target:{value:'0'}})
step(4,5);game.step(t+=1010)
point(action('god'));confirm();step()
assert(dial.hidden)
assert.deepEqual(events.splice(0),['god'])
// Releasing both shoulders and returning to neutral retains the selection.
step(4,5);game.step(t+=1002)
point(action('view'));game.step(t+=620);padDevice.axes.fill(0);step();game.step(t+=2020)
step();step()
assert(!dial.hidden&&dial.dataset.choice==='view')
assert.equal(dial.dataset.filling,'')
assert.equal(events.length,0)
tap(0);step()
assert(dial.hidden)
assert.deepEqual(events.splice(0),['camera'])
step(4,5);game.step(t+=1002)
point(action('sound'));game.step(t+=390)
assert.equal(dial.dataset.filling,'pad')
game.step(t+=389)
assert(!dial.hidden&&dial.dataset.choice==='sound')
assert.equal(events.length,0)
game.step(t+=1);game.step(t+=2050);padDevice.axes.fill(0);step()
assert(!dial.hidden,'a preference keeps the wheel open')
assert.deepEqual(events.splice(0),['sound'],'a held direction toggles sound exactly once')
tap(1);step()
assert(dial.hidden)
wheel(12);assert.equal(game.panel,'reserves');tap(1)
wheel(13);assert(game.s.walk&&game.s.ship.lat!==oldShip.lat)
wheel(13);assert(game.s.exitHop?.boarding)
// Wait for the animated hatch rather than the old jump's fixed frame.
let opened=false,seated=false,latched=false
for(let j=0;j<250&&game.s.exitHop;j++){
 const {door,seat}=game.s.exitHop
 if(door===1)opened=true
 if(seat>0&&seat<1)assert.equal(door,1,'cockpit clear while crossing')
 if(seat===1&&opened)seated=true
 if(seated&&door===0)latched=true
 step()
}
assert(opened&&seated&&latched)
assert(!game.s.walk&&game.s.landed)
testRing(true)
keyboardWheel(true)
step()
console.log('Tab wheel, Settings, Sound, cancel, blur and focus protection passed on foot and in ship')
console.log('All walking and ship wheel targets, fine steps, cancel, Orbit and Coast passed')
step(7);assert(!game.s.landed)
console.log('Y left the ship alone, wheel recalled and boarded, then RT launched')
padDevice.axes=[0,-1,.85,.4]
c=step(7,5)
assert(c.lift===1&&c.turn>0&&c.forward===1&&c.pitch>0&&c.boost)
padDevice.axes.fill(0);assert.equal(step(6).lift,-.54)
Object.assign(game.s,{h:1000,launch:false,auto:false,coast:false,landed:false,hold:false})
padDevice.axes[1]=-1
tap(10);assert(step().shipBoost)
assert(step(5).quick)
tap(10);assert(!step().boost)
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
assert(!keyboard('Tab'),'pause menu owns Tab')
tap(13);assert.equal(document.activeElement.id,'worldTools')
tap(15);assert.equal(document.activeElement.id,'gearPage')
tap(13);assert.equal(document.activeElement.id,'christmas')
tap(13);assert.equal(document.activeElement.id,'padTravel')
tap(13);assert.equal(document.activeElement.id,'worldTools')
tap(13);assert.equal(document.activeElement.id,'christmas')
tap(15);assert.equal(document.activeElement.id,'padTravel')
tap(14);assert.equal(document.activeElement.id,'christmas')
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
assert(!$('padHints').textContent.includes('Wheel'),'No persistent controls banner')
const dialInputs=[]
globalThis.garden={walking:true,groundPad(edge,dial){dialInputs.push(dial)}}
padDevice.axes[2]=.92
tap(4);tap(5)
assert.deepEqual(events.splice(0),['slot-1','slot1'])
assert(!dialInputs.some(Boolean),'shoulders while looking must not steer the garden dial')
step(6);assert(dialInputs.at(-1));step()
padDevice.axes.fill(0)
delete globalThis.garden
globalThis.fieldSession='pond'
globalThis.fieldStation={release(){events.push('openBank')}}
step(2);step(2,15);step(2,15);step()
assert.equal(events.pop(),'openBank')
assert(!events.includes('openBank'),'one release per utility chord')
delete globalThis.fieldStation;delete globalThis.fieldSession
game.waterLab.active=true
tap(12);tap(13)
assert(!events.includes('pour')&&game.waterLab.active)
step(2);step(2,12);step(2,12);step()
assert.equal(events.pop(),'pour')
assert(!events.includes('pour'),'held chord must only drop water once')
step(2);step(2,13);step()
assert.equal(events.pop(),'exitWater')
assert(!game.waterLab.active)
wheel(14);assert.equal(game.panel,'bonds')
tap(1);tap(17);assert.equal(game.panel,'chartPanel')
tap(1);tap(11);assert.equal(events.pop(),'recall')
// Both sticks together are one gesture. Neither click may leave its own
// effect behind, and each still works alone.
{
 const quiet=()=>{for(let i=0;i<12;i++)step();events.length=0}
 padDevice.axes.fill(0);quiet()
 game.s.walk=true;game.s.wings=false;delete game.s.rover
 quiet()
 const ran=step().boost
 step(10);step(10);step(10,11)
 assert.deepEqual(events.splice(0),['swap'],'left click first')
 step(10,11);step(10);quiet()
 assert.equal(step().boost,ran,'the chord cannot leave sprint switched')
 step(11);step(11);assert.deepEqual(events,[],'the right click waits for its partner')
 step(10,11);assert.deepEqual(events.splice(0),['swap'],'right click first');quiet()
 step(10,11);assert.deepEqual(events.splice(0),['swap'],'same poll');quiet()
 tap(11);assert.deepEqual(events.splice(0),['recall'],'a lone tap still calls')
 for(let i=0;i<9;i++)step(11)
 assert.deepEqual(events.splice(0),['recall'],'a lone hold calls once');quiet()
 console.log('Both sticks enter God mode without side effects')
}
{ // B crouches and stands. X + B has the torch, without opening Crafting.
 Object.assign(game.s,{walk:true,jump:0,jv:0,falling:false});events.length=0
 tap(1);assert(game.s.ducking,'B crouches');tap(1);assert(!game.s.ducking,'B stands')
 step(2);step(2,1);step(2);step()
 assert.deepEqual(events.splice(0),['KeyT'],'X + B is the torch alone');assert(!game.s.ducking);assert.equal(game.panel,'')
 tap(1);tap(0);assert(!game.s.ducking,'jumping stands up')
 for(let i=0;i<90;i++)step()
 console.log('B crouches, X + B lights the torch')
}
tap(4);assert.equal(events.pop(),'slot-1')
assert(!step(5).boost);step();assert.equal(events.pop(),'slot1')
wheel(15);assert.equal(game.panel,'party')
tap(1);tap(9);assert(game.paused)
tap(9);assert(!game.paused)
keyboard('Tab');assert(!dial.hidden)
padDevice.axes[0]=.9
step(9);assert(game.paused,'Start interrupts the keyboard wheel even with a held stick')
step(9);assert(game.paused,'holding Start does not toggle twice')
step();step(9);assert(!game.paused,'no neutral stick required to resume')
padDevice.axes.fill(0);step()
console.log('DualSense glyphs, D-pad, touchpad, recall and Options passed')
console.log('Gamepad movement, dead zone, jumping, leashing, building, flight, menus, focus loss and disconnect passed')

// Who gets which sprint speeds. A new visitor starts at double speed on foot
// and in the air. Saved choices and the owner's linked computer are left alone.
connected=true;focus=true
padDevice.axes.fill(0);padDevice.buttons.forEach(b=>{b.value=0;b.pressed=false})
function arrive(saved){
 kept.clear()
 for(const [k,v] of Object.entries(saved))kept.set(k,v)
 game=boot();for(let i=0;i<4;i++)step()
 const c=step()
 return [c.superSprint,c.runBoost,c.flySprint,c.flightBoost]
}
function sprintPace(){
 tap(10);padDevice.axes[1]=-1
 for(let i=0;i<340;i++)step()
 padDevice.axes.fill(0)
 return game.s.v
}
assert.deepEqual(arrive({}),[false,2,true,2])
assert(Math.abs(sprintPace()-22)<.1,'a new player runs twice as fast')
assert.deepEqual(arrive({'nmc.fix':'{}'}),[false,1,false,3])
assert(Math.abs(sprintPace()-11)<.1,'the linked computer keeps its speed')
assert.deepEqual(arrive({'perigee.superSprint':'0','perigee.flySprint':'0'}),[false,1,false,3])
assert.deepEqual(arrive({'perigee.superSprint':'1'}),[true,1,true,3])
assert.deepEqual(arrive({'perigee.superSprint':'0','perigee.flySprint':'1','perigee.flightBoost':'8'}),[false,1,true,8])
// A new player's own choice is remembered.
arrive({});$('sprintSpeed').onchange({target:{value:'0'}});$('airSprint').onchange({target:{value:'3'}})
assert.deepEqual(arrive(Object.fromEntries(kept)),[false,1,true,3])
console.log('New players start at 2x, saved choices and the linked computer keep theirs')
// On a slow frame a whole tap can begin and end unseen by the frames.
{
 connected=focus=true;padDevice.axes.fill(0);game=boot()
 const set=(i,on)=>{padDevice.buttons[i].value=+on;padDevice.buttons[i].pressed=on}
 step();tap(5)
 const run=!!step().boost
 assert.equal(game.pad.sense(),false,'an idle pad asks for nothing')
 set(10,true);assert(game.pad.sense(),'a press between two frames is news')
 assert.equal(game.pad.sense(),false,'and only once')
 set(10,false);game.pad.sense()
 assert.equal(!!game.step(t+=90).boost,!run,'the tap still counts')
 assert.equal(!!step().boost,!run,'once')
 // Let go and pressed again between two frames: a second press.
 step(10);step(10)
 assert.equal(!!step().boost,run)
 step(10);const now=!run
 set(10,false);game.pad.sense();set(10,true);game.pad.sense()
 assert.equal(!!game.step(t+=90).boost,!now)
 step();padDevice.axes[2]=.7;assert(game.pad.sense(),'a moved stick is news');padDevice.axes[2]=0;step()
}
console.log('Taps between slow frames count once each')
