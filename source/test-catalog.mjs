// Exercise the same ring state as a gamepad, without a browser or GPU.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const elements=new Map(),style={setProperty(){}}
class Element {
 constructor(){
  this.style=style;this.children=[];this.dataset={}
 }
 setAttribute(k,v){this[k]=v}
 removeAttribute(k){delete this[k]}
 append(e){this.children.push(e)}
 replaceChildren(...items){this.children=items}
 focus(){this.onfocus?.()}
 showModal(){this.open=true}
 close(){this.open=false}
}
function get(id){
 if(!elements.has(id))elements.set(id,new Element())
 return elements.get(id)
}
const document={createElement:()=>new Element(),getElementById:get,body:new Element()}
get('dialHub').children=[{},{},{}]
const dial=Function('document','window','pad',readFileSync('public/catalog.js','utf8')+';return itemDial')(
 document,{addEventListener(){}},{using:true,legend:x=>x})
const events=[]
const root={title:'Build',items:[
 {name:'Tools',children:[{name:'Axe',disabled:true,choose:()=>events.push('disabled')},{name:'Pickaxe',choose:()=>events.push('pick')}]},
 {name:'Timber',children:[{name:'Plank',choose:()=>events.push('plank')},{name:'Fence',choose:()=>events.push('fence')}]}
],exit:()=>events.push('exit'),list:()=>events.push('list'),alternate:{name:'Pack',choose:()=>events.push('pack')}}
const step=(button,y=0)=>dial.input({[button]:true},0,y,0,0)
const name=()=>get('dialHub').children[1].textContent
dial.show(root)
step(null,1);assert.equal(name(),'Timber')
step(0,1)
for(let i=0;i<240;i++)step(null,1)
assert.equal(name(),'Plank')
assert.deepEqual(events,[])
step(1,1);assert.equal(name(),'Timber')
step(12);step(0);step(0)
assert.equal(name(),'Axe')
assert.deepEqual(events,[])
step(7);step(0);assert.deepEqual(events,['pick'])
assert.equal(step(0),false)
for(const key of [1,2,3]){dial.show(root);step(key)}
assert.deepEqual(events,['pick','exit','list','pack'])
events.length=0
const hold=(y,now,btn=[])=>dial.input([],0,y,0,0,now,btn)
dial.show(root)
hold(1,10);hold(1,789);assert.equal(get('dialFace').dataset.filling,'pad');assert.equal(name(),'Timber')
hold(1,790);assert.equal(name(),'Plank')
hold(1,2400);hold(1,4010);assert.deepEqual(events,[])
hold(0,4020);hold(1,4030);hold(1,4800)
hold(0,5000);hold(0,6010);assert.deepEqual(events,[])
hold(1,6020);hold(1,7020);assert.deepEqual(events,['fence'])
assert(!hold(1,8400))
dial.show(root)
hold(-1,10);hold(-1,1010);hold(0,1020)
hold(-1,1030);hold(-1,2200);assert.equal(name(),'Axe')
const dp={13:true}
dial.input(dp,0,0,0,0,2300,dp)
hold(0,3079,dp);assert.equal(name(),'Pickaxe')
hold(0,3080,dp);assert.deepEqual(events,['fence','pick'])
console.log('Hold to select, one action per gesture, release, disabled choice and D-pad passed')
console.log('Nested catalog, neutral handoff, disabled items, back, list and alternate action passed')
dial.show({title:'World',items:[{name:'Build',choose:()=>dial.show(root)}]})
hold(1,10);hold(1,1010);hold(1,1200);hold(1,2500)
assert.equal(name(),'Tools')
hold(0,2600);hold(1,2700);hold(1,3700)
assert.equal(name(),'Plank')
console.log('A held stick does not activate a second menu opened by an action')

let enabled=false
dial.show({title:'Settings',exit(){},items:[{name:'Sky',children:[
 {name:'Weather',readState:()=>enabled,cycleValue:()=>{enabled=!enabled}}
]}]})
step(0)
const state=()=>get('dialChoices').children[0].dataset.state
assert.equal(state(),'Off')
step(11);assert.equal(state(),'On')
assert.equal(name(),'Weather')
step(0);assert.equal(state(),'Off')
step(1);assert.equal(name(),'Sky')
step(1);assert(!step(11))
console.log('Nested switches report their actual state, retain focus and go back one level')

// Run the flight loop and the real catalog together. Start the wheel over
// a paused page, the same way Character and Weather open from the menu.
const js=file=>readFileSync('public/'+file+'.js','utf8')
const flight=js('flight')
const slice=(source,a,b)=>source.slice(source.indexOf(a),source.indexOf(b,source.indexOf(a)))
const sim=Function('itemDial','$','window','document',[
 js('physics'),js('universe'),js('cabin'),
 slice(js('expedition'),'function walkInput()', 'function wings()'),
 slice(flight,'function navInput()', 'function flightKey('),
 slice(flight,'function tick(t,early=', 'let currentSound'),
 `const fieldcraft={releaseAxe(){}},landingSpeed={close(){}},flightDeck={advance(){},settings:{level:true}},
 pad={poll(){},display(){},mixInput(){},cancelWheel(){}},
 playMenu={show(){this.current=''},page(id){this.current=id}},
 alpine={height:()=>0,flowStep(dt){water+=dt}}
 function notify(){} function updateAudio(){} function displays(){} function draw(){}
 function releaseSteering(){} function reportFrame(){}
 let started=true,paused=false,panel='',s=home(),keys={},drag,firstPerson=false,
 joyX=0,joyY=0,lastTime=0,lastHUD=0,water=0,extraWork=0,earlyScene,
 gpuRender=true,flightTap,footTap`,
 slice(flight,'function menu(v,help=', 'function manual('),
 `board(s);s.landed=false;setGeo(s,.3,.3,0,450)
 s.v=42;s.vel=mul(s.nose,42)
 return {s,menu,toggleSettings,toggleMenu,setPanel(v){panel=v},playMenu,cabin:shipCabin,get paused(){return paused},
 advance(dt){tick(lastTime+dt);return [s.time,s.lat,water]}}`
].join('\n'))(dial,get,{addEventListener(){}},document)
for(const inside of [false,true]){
 if(inside)sim.cabin.toggle()
 const start=sim.advance(100)
 sim.toggleSettings()
 assert.equal(sim.playMenu.current,'optionsPage')
 assert.deepEqual(sim.advance(5000),start)
 sim.toggleSettings()
 assert.equal(sim.cabin.active,inside)
 assert.equal(sim.s.walk,false)
 const after=sim.advance(100)
 assert(after[0]>start[0]&&after[0]<start[0]+.12&&after[1]>start[1])
}
sim.menu(true)
sim.playMenu.page('worldTools')
dial.show({...root,at:0})
step(0);step(13)
assert.equal(name(),'Pickaxe')
const before=sim.advance(100)
const moving=sim.advance(100)
assert(moving.every((n,i)=>n>before[i]),'time, ship and water advance during selection')
sim.toggleSettings()
assert(!dial.active&&sim.paused)
assert.deepEqual(sim.advance(8000),moving)
sim.toggleSettings()
assert(dial.active&&!sim.paused&&sim.cabin.active)
assert.equal(name(),'Pickaxe')
assert.equal(sim.playMenu.current,'worldTools')
step(1);step(1)
assert(!dial.active&&sim.paused,'back to a non-wheel page restores its pause')
assert.deepEqual(sim.advance(1000),moving)

// Start opens the main menu in play and leaves it from any wheel inside it.
dial.show({...root,at:0})
sim.toggleMenu()
assert(!dial.active&&!sim.paused&&!get('menu').open,'Start leaves a menu wheel and resumes')
sim.toggleMenu()
assert(sim.paused&&get('menu').open)
assert.equal(sim.playMenu.current,'')
sim.toggleMenu()
assert(!sim.paused&&!get('menu').open)
// A wheel opened during play and the map keep their place under Settings.
dial.show({...root,at:0})
sim.toggleMenu()
assert.equal(sim.playMenu.current,'optionsPage')
assert(!dial.active&&sim.paused)
sim.toggleMenu()
assert(dial.active&&!sim.paused)
dial.suspend()
sim.setPanel('chartPanel')
sim.toggleMenu()
assert.equal(sim.playMenu.current,'optionsPage')
sim.toggleMenu()
assert(!sim.paused)
sim.setPanel('')
console.log('Start opens the main menu, or Settings over a wheel or the map.')
console.log('Settings freezes the pilot, cabin and water. Nested wheels run live and retain selection.')
