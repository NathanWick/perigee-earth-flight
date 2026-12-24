// Every loose rock can be picked up by the lift button, whatever its size. It
// keeps that size in the world, in the save and after it is set down again.
import {aimingCode} from './aiming-fixture.mjs'
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {game as g,wasm as m,frame,draw,data} from './timber-fixture.mjs'
const storage={setItem:(k,v)=>data.set(k,v),getItem:k=>data.get(k)}
const saved=()=>JSON.parse(data.get('perigee.loose.v1')).items
let here=[0,0],notice,props
function boot(){
 const build=Function('s','fieldcraft','$','localStorage','trail','alpine','notify','species',`
 const lifeProfiles=[{sexes:{horn:'antler'}},{sexes:{horn:'none'}}],room='',panel='',paused=false,earthBoot={state:{}},family=()=>'Mammals',view=p=>p
 `+aimingCode+read('public/makings.js','utf8')+read('public/field-items.js','utf8')+';return globalThis.fieldItems')
 props=build(g.s,g.kit,g.$,storage,{},{local:()=>here,hydro:()=>m},text=>notice=text,['Red deer'])
}
boot()
const rows=new Float32Array(m.memory.buffer,m.portableData(),1280)
const tick=(t=.05)=>{frame(t);props.populate(m,[],...here,()=>{})}
// Real rocks from the hillside, one large and one that fits a palm.
const found={}
for(let r=60;r<900&&!(found.big&&found.small);r+=7)for(let a=0;a<6.28&&!(found.big&&found.small);a+=9/r){
 const x=r*Math.cos(a),y=r*Math.sin(a),v=Array.from(new Float32Array(m.memory.buffer,m.brushNear(x,y),513))
 for(let k=0;k<v[0];k++){
  const [,,,u,w,z,size,rock]=v.slice(1+8*k,9+8*k)
  if(rock&&size>.95)found.big??={u,w,z,size}
  if(rock&&size>.4&&size<.7)found.small??={u,w,z,size}
 }
}
assert(found.big&&found.small)
for(const [name,{u,w,z,size}] of Object.entries(found)){
 let aimed
 for(let a=0;a<8&&!aimed;a++){
  here=[u+1.9*Math.cos(a*.785),w+1.9*Math.sin(a*.785)]
  g.at(...here);g.s.yaw=Math.atan2(u-here[0],w-here[1])
  g.s.tilt=Math.atan2(m.elevation(...here)+1.72-z-size*.2,1.9)
  tick();aimed=props.label.startsWith('Lift')
 }
 assert(aimed,'aim at '+name)
 assert.equal(props.label,name==='big'?'Lift rock':'Lift stone')
 assert(g.kit.beamKey('KeyF')||g.kit.padMove(),'F or Y lifts it')
 assert(props.holding);tick(.4)
 const o=saved().at(-1);assert.equal(o.kind,2)
 assert.equal(o.scale,name==='big'?size*5.5:1)
 if(name==='big'){
  const at=10*(saved().length-1)
  assert.equal(rows[at+3],2,'drawn in front of the player');assert(Math.abs(rows[at+5])>1)
  assert(props.dimensions(o).weight>100)
  assert(o.id>0,'keeps the look of its place')
  assert.equal(new Uint32Array(rows.buffer,rows.byteOffset,1280)[at+9],o.id%2**32)
 }
 for(let i=0;i<8&&!props.label.startsWith('Set down');i++){g.s.tilt=.4+i*.1;tick()}
 assert.equal(props.label,'Set down')
 assert(g.kit.padMove());assert(!props.holding);tick(.6)
 const put=saved().at(-1)
 assert(Math.abs(put.z-m.footing(put.x,put.y,put.z+.3))<.05,'on the ground')
 boot();tick()
 assert.equal(saved().at(-1).scale,o.scale)
 let shown=false
 const n=saved().length
 for(let i=0;i<n;i++)if(Math.abs(rows[10*i]-put.x)<.01&&rows[10*i+3]===2){shown=true;if(name==='big')assert(Math.abs(Math.abs(rows[10*i+5])-o.scale)<.01,'full size on the ground')}
 assert(shown);draw()
}
console.log('Rocks: big and small lift, keep their size, set down and reload OK')
