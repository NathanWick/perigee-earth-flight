// The one base object: every kind answers the same calls, with real weights.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=n=>readFileSync('public/'+n+'.js','utf8')
const nudged=[]
const env={
 companions:{timberBodies:near=>near(1,0)?[{x:1,y:0,z:0,h:1,r:.4,mass:9,push:()=>.1}]:[]},
 trail:{people:()=>[{id:'a',kind:3,x:2,y:0,z:5},{id:'b',kind:3,x:90,y:0,z:5}],nudge:(...a)=>(nudged.push(a),a[3])},
 buggy:{bodies:near=>near(4,0)?[{x:4,y:0,z:0,h:3,r:3,mass:3100,hull:{}}]:[],specs:{buggy:{mass:3100}},label:()=>'Truck'},
 characters:{find:()=>null,name:()=>'Resident'},alpine:{local:()=>[4,0]},s:{}
}
const make=Function('globalThis',...Object.keys(env),['wild','lives','bodies','pieces','crumple','things'].map(read).join('\n')+';const things=globalThis.things;return {things,species,lifeProfiles,crumple}')
const {things,species,lifeProfiles,crumple}=make({},...Object.values(env))
const id=n=>species.indexOf(n),kg=n=>things.mass('animal',{type:id(n),scale:lifeProfiles[id(n)].scale})

// One nearby list for a mouse, a person and a truck.
const near=(x,y)=>Math.hypot(x,y)<10,list=things.around(near)
assert.deepEqual(list.map(o=>o.kind),['animal','person','vehicle'])
for(const o of list)assert([o.x,o.y,o.z,o.h,o.r,o.mass].every(Number.isFinite)&&o.mass>0,o.kind)
assert.equal(list[1].push(1,0,.2,1),.2);assert.equal(nudged[0][0],'a','a push moves a person, without a mind to ask')
assert.deepEqual(things.around(near,['vehicle','person']).map(o=>o.kind),['animal'])

// The weight is the animal's own everywhere.
assert.equal(kg('Red deer'),160);assert.equal(kg('Bison'),620);assert(kg('Hare')<5&&kg('Elephant')>2000)
assert.equal(things.weight(4),'4.0 kg');assert.equal(things.weight(3100),'3.1 t');assert.equal(things.age(.02),'7 days old')

// A truck is made of parts. One that comes off takes its weight along.
const car={rover:{kind:'buggy',z:0}},whole=things.card('vehicle',car),wheels=things.parts('vehicle',car).filter(p=>/^wheel/.test(p.name))
assert.equal(wheels.length,4);assert.equal(whole.kg,3100);assert.equal(whole.condition,1)
crumple.of(car.rover);assert(crumple.lose(car.rover,wheels[0].name))
const lame=things.card('vehicle',car);assert.equal(lame.kg,3100-38);assert(lame.condition<1&&/1 wheel missing/.test(lame.note))

// A stone has no mind, and any number of wishes sort the same way.
assert.deepEqual(things.mind('rock',{size:1}),[]);assert.equal(things.card('rock',{size:.5,x:0,y:0,z:0}).thinks,false)
things.define('dreamer',{read:o=>({name:'Dreamer',kg:70,material:'flesh'}),mind:o=>o.wishes})
const wishes=Array.from({length:1000},(_,i)=>({name:'w'+i,weight:(i*617%1000)/1000}))
const mind=things.mind('dreamer',{wishes});assert.equal(mind[0].weight,.999);assert.equal(mind.length,999)
assert.throws(()=>things.define('dreamer',{}));assert.throws(()=>things.define('x',{brain:1}))
console.log('Every thing answers the same calls, with one weight, parts and an optional mind')
