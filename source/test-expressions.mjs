// Keep time moving with the translation, stride and interaction slots frozen.
// This catches idle animation accidentally coupled to distance travelled,
// abrupt disappearing facial geometry and a whole group blinking in sync.
import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
const roster=Function(read('public/wild.js','utf8')+';return species')()
const m=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
m.prepare();m.bake();m.mythicalEnabled(1)
const f=(ptr,n)=>new Float32Array(m.memory.buffer,ptr,n)
const c=f(m.config(),256),animal=f(m.petBuffer(),16)
c.set([0,-5,1.3,0,0,0,1.6,1,0,0,0,0,1,0,1,0,0])
c[20]=c[128]=c[130]=c[131]=c[132]=c[134]=c[144]=1
c[145]=3
function pose(type,t,id=7){
 animal.set([id,0,type,0,0,-.7,1,.4,0,0,-3,0,0,0,-1,0])
 c[3]=t
 m.render(320,240,0,0)
 const mesh=f(m.geometry(),m.herdEnd()*4).slice()
 assert(mesh.length>400&&mesh.length<4*24000,roster[type]+' pose budget')
 return mesh
}
function displacement(a,b,label){
 assert.equal(a.length,b.length,label+' popped geometry')
 let peak=0
 // A feather is drawn from its other side, with its corners in another order,
 // when it turns past the eye. Compare each corner with the nearest one.
 for(let i=0;i<a.length;i+=12)for(let j=i;j<i+12;j+=4){
  let least=Infinity
  for(let k=i;k<i+12;k+=4)least=Math.min(least,Math.max(Math.abs(a[j]-b[k]),Math.abs(a[j+1]-b[k+1]),Math.abs(a[j+2]-b[k+2])))
  peak=Math.max(peak,least)
 }
 assert(Number.isFinite(peak),label+' invalid pose')
 return peak
}
let active=0
for(const [id,name] of roster.entries()){
 // Swimming and serpentine rigs are driven by a water/spine phase.
 if(id===12||id===24||id>=27&&id<=54||id>=61&&id<=65)continue
 const a=pose(id,1.05),b=pose(id,1.23),d=pose(id,1.81)
 assert(Math.max(displacement(a,b,name),displacement(a,d,name))>.001,name+' froze with the stride')
 active++
}
for(const id of [3,14,74,101,105,111,126,133]){
 const name=roster[id]
 let prev=pose(id,0)
 assert(displacement(prev,pose(id,0,13),name)>.0001,name+' synchronized with neighbor')
 for(let i=1;i<=90;i++){
  const next=pose(id,i/20)
  assert(displacement(prev,next,name)<.12,name+' abrupt idle movement at '+i)
  prev=next
 }
}
console.log(active,'species move at rest, 8 close-ups keep continuous geometry across a full blink cycle')
