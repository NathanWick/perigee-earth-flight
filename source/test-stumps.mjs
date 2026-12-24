// Check the visible cut face, not just the pickable journal cell. The animated
// trunk is drawn separately and cannot satisfy a stationary forest assertion.
import {stumpNear} from './aiming-fixture.mjs'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const m=new WebAssembly.Instance(new WebAssembly.Module(readFileSync(process.env.WASM||'public/earth3d.wasm'))).exports
m.prepare();m.bake();m.seedVillage()
const c=new Float32Array(m.memory.buffer,m.config(),256)
const batches=new Int32Array(m.memory.buffer,m.batches(),12)
const falls=new Float32Array(m.memory.buffer,m.timberData(),13)
for(const [u,v] of [[-78,0],[-10,5.8]]){
 assert(m.findTree(u,v,0,m.terrainLevel(u,v),0))
 const [x,y,h,lo,hi]=c.slice(162,167),ground=m.terrainLevel(x,y)
 const a=Math.floor(x),b=Math.floor(y),height=.86
 for(const mode of [1,2]){
  m.clearGrove()
  c.set([x,y-2.6,1.72,c[3]+1,0,-1,1.24,1,0,0,0,0,1,0,1,0,0])
  c[20]=c[128]=c[170]=1;c[21]=ground
  c[188]=c[255]=0
  let cap
  function check(phase,z=height,visible=true){
   c[3]+=.21
   m.render(640,400,mode,0)
   const [start,n]=mode===2?batches.slice(8,10):[0,m.stillEnd()]
   if(start>=0){
    const vertices=new Float32Array(m.memory.buffer,m.geometry()+16*start,n*4)
    cap=0
    for(let i=0;i<vertices.length;i+=4){
     if(Math.hypot(vertices[i],vertices[i+2]-2.6)<.35&&Math.abs(vertices[i+1]+c[2]-ground-z)<.04)cap++
    }
   }
   assert(visible?cap>100:cap<12,`${phase}, tree ${x}, renderer ${mode}: ${cap} stationary cut-face vertices`)
  }
  const fell=()=>{m.fell(a,b);m.setCut(x,y,height)}
  fell()
  const impact=m.fallSeconds(h)
  c.set([x,y,h,lo,.42,2,0,0,0],183);c[169]=hi
  check('falling')
  c[187]=impact+.1
  assert(stumpNear(m,x,y-2.6,ground))
  check('on impact')
  c[188]=0;c[255]=1
  falls.set([x,y,h,lo,impact+.5,2,0,0,0,hi])
  check('background fall')
  c[255]=0
  check('settled')
  m.clearGrove();fell()
  check('journal replay')
  // A processed log lies across the same plot. Only live trees
  // should be suppressed by a construction footprint.
  new Float32Array(m.memory.buffer,m.stemData(),16).set([x,y,ground+.2,x+3,y,ground+.2,.2,0x675832,4])
  m.stemSize(1,1);c[3]+=3
  check('settled wood at root')
  m.stemSize(0,1)
  m.chipStump(a,b)
  check('chipped',height*.51)
  m.removeStump(a,b)
  check('removed',height*.51,false)
  assert(!stumpNear(m,x,y-2.6,ground))
 }
}
console.log('Stump caps persisted through local and background falls, replay, chipping and removal in both forest render paths')
