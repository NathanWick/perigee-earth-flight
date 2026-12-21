import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
const file=name=>read('public/'+name+'.js','utf8')
const ui={}
const element=()=>({children:[],attributes:{},lastChild:{},append(child){this.children.push(child)},setAttribute(n,v){this.attributes[n]=String(v)}})
const find=id=>ui[id]??=element()
const flight=file('flight'),viewer=flight.slice(flight.indexOf('function flightView()'),flight.indexOf('function baseView()'))
const alpine=file('alpine')
const camera=alpine.slice(alpine.indexOf('function spaceCamera('),alpine.indexOf('let layer,ink,pixels'))
const {trials,skyRules,flightView,s}=Function('$','document',
 file('physics')+'\n'+file('universe')+'\n'+file('trials')+'\n'+camera+'\nconst alpine={spaceCamera};\n'+viewer+
 '\nconst s=initial(),trail={option(){}};function baseView(){return view(s)};return {trials,skyRules,flightView,s}')(find,{createElement:element})
const button=name=>ui.labCards.children.find(n=>n.innerHTML.includes('<strong>'+name+'</strong>'))
assert(trials.falls&&trials.fear&&trials.sound&&!trials.risk)
assert(skyRules.dayLock&&trials.materials&&!skyRules.calm)
button('Unlimited materials').onclick()
assert.equal(trials.materials,false)
ui.endTrial.onclick()
assert.equal(trials.materials,true)
const cloud=button('No clouds'),haze=button('Distance haze')
assert.equal(cloud.attributes['aria-pressed'],'false')
assert.equal(haze.attributes['aria-pressed'],'true')
for(const calm of [true,false])for(const fair of [true,false]){
 skyRules.set(s,'calm',calm,true);skyRules.clouds(fair)
 if(!calm){s.rain=.5;s.cover=.25;s.charge=.2}
 for(const h of [3630000,1250000,131200,63500,24400,12000,5700,3600,2700,1447,22,6,1.72]){
  s.walk=h<6;s.h=Math.max(0,h-6);s.jump=0
  const state=JSON.stringify(s),visible=flightView()
  cloud.onclick();haze.onclick()
  const p=flightView()
  assert.deepEqual(p.weather,[-1,0,0,0])
  assert(p.noClouds&&!p.fairClouds&&!p.aerial)
  assert.equal(p.h,h)
  ui.endTrial.onclick()
  assert(!trials.noClouds&&trials.aerial)
  assert.deepEqual(flightView().weather,visible.weather)
  assert.equal(JSON.stringify(s),state)
  assert.equal(skyRules.calm,calm);assert.equal(skyRules.fair,fair)
 }
}
console.log('Passed 52 altitude and weather combinations, reset, unchanged simulation and sky settings')
