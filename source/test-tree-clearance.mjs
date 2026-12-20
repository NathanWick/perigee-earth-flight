import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const m=new WebAssembly.Instance(new WebAssembly.Module(readFileSync('public/earth3d.wasm'))).exports
m.prepare();m.bake();m.seedVillage()
const c=new Float32Array(m.memory.buffer,m.config(),256)
const wood=new Float32Array(m.memory.buffer,m.stemData(),16)
for(const [u,v] of [[-78,0],[-10,5.8]]){
 c[0]=u;c[1]=v
 assert(m.findTree(u,v,0,m.terrainLevel(u,v),0))
 const [x,y,h]=c.slice(162,165),z=m.terrainLevel(x,y)
 function tree(){
  const b=new Float32Array(m.memory.buffer,m.beamNear(x,y,0),768*8+1)
  let seen=false
  for(let i=1;i<=b[0]*8;i+=8)if(b[i]===0&&b[i+3]===x&&b[i+4]===y)seen=true
  const cuttable=!!m.findTree(u,v,0,m.terrainLevel(u,v),0)&&c[162]===x&&c[163]===y
  assert.equal(seen,cuttable,'beam and axe disagree')
  return seen
 }
 assert(tree())
 c[16]=1;c[114]=1;c[112]=x+6;c[113]=y+2
 assert(!tree(),'tree inside parked wing')
 c[19]=Math.PI/2
 assert(tree(),'moved wing left a permanent exclusion')
 c[112]=x;c[113]=y
 assert(!tree(),'tree inside cabin')
 c[16]=2
 assert(tree(),'overflight hides whole forest')
 c[16]=0;c[19]=0
 function beam(d,height,motion=0){
  wood.set([x-4,y+d,z+height,x+4,y+d,z+height,.2,0,4,0,0,0,0,0,0,motion])
  m.stemSize(1,1)
 }
 beam(0,1);assert(!tree(),'wall through trunk')
 beam(0,1,-1);assert(tree(),'rolling log needs tree collisions')
 beam(0,h+2);assert(tree(),'bridge above canopy')
 beam(1,h*.65);assert(!tree(),'canopy through upper floor')
 beam(0,-5);assert(tree(),'underground beams')
 m.stemSize(0,1);assert(tree())
}
console.log('Ship, wing, timber and canopy clearance agree across axe and beam queries')
