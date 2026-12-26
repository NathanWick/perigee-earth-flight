// A bush comes out of the ground whole. It keeps its kind, its size and its
// looks, in the beam, where it is set down and after a reload.
import {aimingCode} from './aiming-fixture.mjs'
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {game as g,wasm as m,frame,data} from './timber-fixture.mjs'
const storage={setItem:(k,v)=>data.set(k,v),getItem:k=>data.get(k)}
const saved=()=>JSON.parse(data.get('perigee.loose.v1')).items
let here=[0,0],props,cargo
function boot(){
 const room={}
 Function('globalThis','s','fieldcraft','$','localStorage','trail','alpine','notify','species',`
 const lifeProfiles=[{sexes:{horn:'antler'}}],room='',panel='',paused=false,earthBoot={state:{}},family=()=>'Mammals',view=p=>p
 const cargo=globalThis.cargo={loft(o){return {o}}}
 `+aimingCode+read('public/makings.js','utf8')+read('public/field-items.js','utf8')+';globalThis.look=things')(room,g.s,g.kit,g.$,storage,{},{local:()=>here,hydro:()=>m},()=>{},['Red deer'])
 props=room.fieldItems
}
boot()
const rows=new Float32Array(m.memory.buffer,m.portableData(),1280)
const tick=(t=.05)=>{frame(t);props.populate(m,[],...here,()=>{})}
const pulls=()=>{const n=m.standPullCount();return Array.from({length:n},(_,k)=>[...new Float32Array(m.memory.buffer,m.standPulls()+64*k,16)])}
// The site that the graphics card draws at a place, wild or in a garden.
function drawn(x,y,garden){
 const [w,s]=garden?new Float32Array(m.memory.buffer,m.standBeds(),2):[36*Math.floor(x/36),36*Math.floor(y/36)]
 const n=garden?m.standFill(6,0,0):m.standFill(4,Math.floor(x/36),Math.floor(y/36)),v=new Float32Array(m.memory.buffer,m.standSites(),16*n)
 for(let o=0;o<v.length;o+=16)if(Math.hypot(w+v[o]-x,s+v[o+1]-y)<.05)return [...v.slice(o,o+16)]
}
const found={}
for(let x=-300;x<300;x+=8)for(let y=-300;y<300;y+=8){
 const v=[...new Float32Array(m.memory.buffer,m.brushNear(x,y),513)]
 for(let k=0;k<v[0];k++){
  const [i,j,layer,u,w,z,size,rock]=v.slice(1+8*k,9+8*k);if(rock||size<.4)continue
  const garden=!layer&&new Float32Array(m.memory.buffer,m.gardenSpot(i,j),1)[0]>0
  found[garden?'garden':layer?'large':'small']??={u,w,z,size,garden}
 }
}
assert.deepEqual(Object.keys(found).sort(),['garden','large','small'])
let count=0
for(const [name,{u,w,z,size,garden}] of Object.entries(found)){
 const before=drawn(u,w,garden);assert(before,name+' is drawn')
 here=[u-6,w];g.at(...here);tick()
 const eye=m.elevation(...here)+1.72,up=z+size*.4-eye,l=Math.hypot(6,up),line={x:here[0],y:w,z:eye,u:6/l,v:0,w:up/l}
 const row=props.loose(line,26).find(o=>o.name==='Bush'&&Math.hypot(o.ball[0]-u,o.ball[1]-w)<.05);assert(row,name+' can be meant')
 assert(row.kg>.5&&row.kg<200,name+' weighs '+row.kg)
 const body=row.hold();assert(body,name+' comes out');count++
 assert(!drawn(u,w,garden),name+' left its place');assert.equal(row.hold(),undefined,'only once')
 const o=body.o;assert.equal(saved().length,count);tick(.6)
 const same=(a,why)=>{assert(a,why);for(const k of [3,4,5,6,8,9,11,13,14,15])assert(Math.abs(a[k]-before[k])<=1e-3*Math.max(1,Math.abs(before[k])),name+' '+why+' has another number '+k+': '+a[k]+' for '+before[k])}
 const shown=()=>pulls().find(a=>Math.hypot(a[0]-o.x,a[1]-o.y)<.05)
 same(shown(),'in the beam')
 assert(!props.solids.some(q=>Math.hypot(q.x-o.x,q.y-o.y)<.1),'leaves stop nobody')
 // Set down where it stood, the beam finds it again.
 const again=props.loose(line,26).find(e=>e.key===o);assert(again&&Math.abs(again.kg-row.kg)<.01,name+' weighs as much out of the ground')
 // Somewhere else, it holds back whoever walks through it there.
 o.x+=3;o.z=m.elevation(o.x,o.y);const soft=m.softAt(o.x,o.y,o.z);tick(.6)
 assert(m.softAt(o.x,o.y,o.z)>=Math.max(soft,.15),name+' holds a walker back')
 props.save();boot();tick(.6);same(shown(),'after a reload')
}
// An older or damaged entry never breaks the others.
data.set('perigee.loose.v1',JSON.stringify({items:[...saved(),{kind:99,type:0,scale:1,id:0,x:0,y:0,z:0,yaw:0}]}));boot();tick();props.save();assert.equal(saved().length,count)
console.log('Bushes: wild and from the garden come out whole, keep their looks and are there after a reload')
