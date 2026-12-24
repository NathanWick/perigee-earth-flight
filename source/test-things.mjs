// The one base object: every kind answers the same calls, with real weights.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=n=>readFileSync('public/'+n+'.js','utf8')
const nudged=[]
const env={
 companions:{timberBodies:(x,y,r)=>Math.hypot(1-x,y)<r?[{x:1,y:0,z:0,h:1,r:.4,mass:9,push:()=>.1}]:[]},
 trail:{people:()=>[{id:'a',kind:3,x:2,y:0,z:5},{id:'b',kind:3,x:90,y:0,z:5}],nudge:(...a)=>(nudged.push(a),a[3])},
 buggy:{bodies:(x,y,r)=>Math.hypot(4-x,y)<r?[{x:4,y:0,z:0,h:3,r:3,mass:3100,hull:{}}]:[],specs:{buggy:{mass:3100}},label:()=>'Truck'},
 characters:{find:()=>null,name:()=>'Resident'},alpine:{local:()=>[4,0]},s:{}
}
const make=Function('globalThis',...Object.keys(env),['wild','lives','bodies','pieces','crumple','kinds','things'].map(read).join('\n')+';const things=globalThis.things;return {things,species,lifeProfiles,crumple}')
const {things,species,lifeProfiles,crumple}=make({},...Object.values(env))
const id=n=>species.indexOf(n),kg=n=>things.mass('animal',{type:id(n),scale:lifeProfiles[id(n)].scale})

// One nearby list for a mouse, a person and a truck.
const list=things.around(0,0,10)
assert.deepEqual(list.map(o=>o.kind),['animal','person','vehicle'])
for(const o of list)assert([o.x,o.y,o.z,o.h,o.r,o.mass].every(Number.isFinite)&&o.mass>0,o.kind)
assert.equal(list[1].push(1,0,.2,1),.2);assert.equal(nudged[0][0],'a','a push moves a person, without a mind to ask')
assert.deepEqual(things.around(0,0,10,['vehicle','person']).map(o=>o.kind),['animal'])

// A blow is shared by weight. Hard ones knock down, light ones push.
{
 const fell=[],stood=[],g={trail:{knock:(o,x,y,z,bad)=>(fell.push([o.kind,Math.hypot(x,y),bad]),true)}}
 const t=make({},...Object.values({...env,...g})).things,body=(kind,mass)=>({kind,mass,x:0,y:0,push:(x,y,d,v)=>(stood.push(v),d)})
 const man=body('person',75),lost=t.strike(man,1,0,20,38,.1)
 assert(Math.abs(lost-20*75/113)<1e-9&&man.gone&&!fell[0][2],'a flying wheel knocks a person over')
 t.strike(body('person',75),1,0,25,190);assert.equal(fell[1][2],true,'an engine injures')
 const bull=body('animal',5000);assert(t.strike(bull,1,0,20,38,.1)>19.8&&!bull.gone,'and a wheel bounces off an elephant')
 assert.equal(stood.length,1);assert.equal(bull.x,.1)
}

// The weight is the animal's own everywhere.
assert.equal(kg('Red deer'),160);assert.equal(kg('Bison'),620);assert(kg('Hare')<5&&kg('Elephant')>2000)
assert.equal(things.weight(4),'4.0 kg');assert.equal(things.weight(3100),'3.1 t');assert.equal(things.age(.02),'7 days old')

// A truck is made of parts. One that comes off takes its weight along.
const car={rover:{kind:'buggy',z:0}},whole=things.card('vehicle',car),wheels=things.parts('vehicle',car).filter(p=>/^wheel/.test(p.name))
assert.equal(wheels.length,4);assert.equal(whole.kg,3100);assert.equal(whole.condition,1)
crumple.of(car.rover);assert(crumple.lose(car.rover,wheels[0].name))
const lame=things.card('vehicle',car);assert.equal(lame.kg,3100-38);assert(lame.condition<1&&/1 wheel missing/.test(lame.note))

// The lens behind the player never stands in a trunk, and turning all the way
// round between trunks moves it without a jump.
{
 const trees=[[2,1,.4],[-1.2,2.9,.6],[-.9,-.4,.45],[.2,-3.6,.3],[3.4,-2,.5]].map(([x,y,r])=>({x,y,z:0,h:9,r}))
 let last=null,least=1
 for(let i=0;i<=3600;i++){
  const a=i*Math.PI/1800,off=[-3.75*Math.sin(a)+.64*Math.cos(a),-3.75*Math.cos(a)-.64*Math.sin(a),.3],k=things.clearance([0,0,1.8],off,1,trees),at=off.map(n=>n*k)
  least=Math.min(least,k)
  if(k*3.8>1.01)for(const o of trees)assert(Math.hypot(at[0]-o.x,at[1]-o.y)>o.r+.15,'the lens is in a trunk at '+i/10)
  if(last)assert(Math.hypot(at[0]-last[0],at[1]-last[1])<.05,'the lens jumps at '+i/10)
  last=at
 }
 assert(least<.6);assert.equal(things.clearance([0,0,1.8],[0,-3.75,.3],1,[{x:0,y:-2,z:0,h:.6,r:.5}]),1,'it passes over a low stone')
 assert.equal(things.clearance([0,0,1.8],[0,-3.75,.3],.3,[]),.3)
}

// A stone has no mind, and any number of wishes sort the same way.
assert.deepEqual(things.mind('rock',{size:1}),[]);assert.equal(things.card('rock',{size:.5,x:0,y:0,z:0}).thinks,false)
things.define('dreamer',{read:o=>({name:'Dreamer',kg:70,material:'flesh'}),mind:o=>o.wishes})
const wishes=Array.from({length:1000},(_,i)=>({name:'w'+i,weight:(i*617%1000)/1000}))
const mind=things.mind('dreamer',{wishes});assert.equal(mind[0].weight,.999);assert.equal(mind.length,999)
assert.throws(()=>things.define('dreamer',{}));assert.throws(()=>things.define('x',{brain:1}))
console.log('Every thing answers the same calls, with one weight, parts and an optional mind')
