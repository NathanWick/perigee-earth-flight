import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
const m=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
m.prepare();m.bake()
const params=new Float32Array(m.memory.buffer,m.config(),256)
const lib=['physics','universe','alpine'].map(n=>read('public/'+n+'.js','utf8')).join('\n')
const {home,local,height,fly,view,board,takeoff}=Function('wasm','values',lib.replace('let m,config,nHull','let m=wasm,config=values,nHull')+';return {home,local:alpine.local,height:alpine.height,fly,view,board,takeoff}') (m,params)
for(const slot of [0,1,2,5,10]){
 const q=home(slot)
 let last=0,peak=0
 for(let i=0;i<60*480;i++){
  fly(q,1/60,{forward:1,boost:true})
  const [x,y]=local(q)
  let z=height(q)
  assert(Math.abs(z-last)<14,'Discontinuity at '+y)
  last=z;peak=Math.max(peak,z)
  if(Math.hypot(x,y-1550)<17){
   fly(q,.6,{})
   console.log('Spawn slot',slot,'at summit after',i/60,'s',local(q),'elevation',height(q))
   assert(height(q)>640)
   break
  }
 }
 assert(peak>640&&height(q)>640)
 const [x,y]=local(q),p=view(q)
 params.set([x,y,p.h,p.time,0,0,p.fov,...p.basis.flat(),0])
 for(const gpu of [0,1]){
  m.render(720,405,gpu,0)
  if(gpu)assert(m.triangles()>500&&m.triangles()<366666)
 }
 board(q);takeoff(q);fly(q,35,{})
 assert(!q.landed&&q.h>1000000)
}
m.solidSlide(-11,12.3,m.terrainLevel(-11,12.3),1.8,.62,0,.04)
assert(params[121]<.04)
console.log('Mountain routes, geometry, collision and orbit passed')
