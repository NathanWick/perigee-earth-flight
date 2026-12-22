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
