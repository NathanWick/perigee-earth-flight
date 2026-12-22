// Exercise the actual animal mesh buffer. The same species switch gates
// world spawns and displayed companions even if a slot is still populated.
import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
const m=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
m.prepare();m.bake()
const values=new Float32Array(m.memory.buffer,m.config(),256)
const slot=new Float32Array(m.memory.buffer,m.petBuffer(),16)
const vertices=new Float32Array(m.memory.buffer,m.geometry())
const id=17318
function mesh(t,time=1,motion=0){
 const scale=t===137?.7:t===138?1.42:2.45
 values.set([0,-9,2.3,time,0,0,1.235,1,0,0,0,0,1,0,1,0])
 values[21]=m.terrainLevel(0,0);values[130]=values[20]=values[131]=1;values[145]=2
 slot.set([id,0,t,0,0,Math.PI/2,scale,.48,motion,0,-4,0,0,values[21],-1,0])
 m.render(256,180,2,0)
 const items=new Uint32Array(m.memory.buffer,m.itemBuffer(),m.itemCount()*8)
 for(let j=0;j<items.length;j+=8){
  if(items[j]!==id)continue
  const start=items[j+6],end=items[j+7]
  let left=0,right=0,tip=0
  for(let k=start;k<end;k++){
   const x=vertices[4*k],y=vertices[4*k+1],z=vertices[4*k+2]
   assert(Number.isFinite(x+y+z))
   left=Math.min(x,left)
   if(x>right){right=x;tip=y}
  }
  return {count:end-start,width:right-left,tip}
 }
}
assert(mesh(137).count>450,'missing badger')
for(const t of [138,139])assert.equal(mesh(t),undefined,'disabled creature rendered')
m.mythicalEnabled(1)
assert(mesh(138).count>900,'missing unicorn')
const folded=mesh(139)
const flight=Array.from({length:8},(_,i)=>mesh(139,1+i*.155,1))
const tips=flight.map(f=>f.tip)
assert(flight.every(f=>f.width>folded.width*3&&f.width>8))
assert(Math.max(...tips)-Math.min(...tips)>2,'wings did not flap')
m.mythicalEnabled(0)
assert.equal(mesh(139),undefined)
console.log('Badger, unicorn and dragon rendered. Wing animation and pack gating passed.')
