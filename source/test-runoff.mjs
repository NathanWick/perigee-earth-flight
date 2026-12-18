import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const m=new WebAssembly.Instance(new WebAssembly.Module(readFileSync('public/earth3d.wasm'))).exports
m.prepare();m.bake()
const c=new Float32Array(m.memory.buffer,m.config(),256)
function mesh(){
 c.set([7200,-36,14,1,0,-1,1.2,1,0,0,0,1,0,0,0,-1,0])
 c[20]=1;c[21]=m.terrainLevel(7200,-36)
 m.render(512,360,1,0)
 const end=m.triangles()*3,n=m.waveVertices()
 const v=new Float32Array(m.memory.buffer,m.geometry()+(end-n)*16,n*4)
 let inside=0
 for(let i=0;i<v.length;i+=4)
  if(Math.hypot(v[i],v[i+1])<3&&Math.abs(v[i+2]-14)<.5)inside++
 return inside
}
const edit=(...op)=>assert(m.edit(...op),'rejected '+op)
const depth=()=>m.waterDepth(7200,-36)
const cut=[]
for(let i=36;i>=-4;i-=2)cut.push([7200,-i,Math.round((16.6-i*.06)*100),30])
cut.splice(10,0,[7200,-36,1100,31])
const record=()=>Array.from({length:41},(_,j)=>[m.waterDepth(7200,4-j),m.terrainLevel(7200,4-j)])
assert.equal(depth(),0)
assert.equal(mesh(),0)
for(const op of cut.slice(0,-5))edit(...op)
assert.equal(depth(),0,'closed basin must stay dry')
for(const op of cut.slice(-5))edit(...op)
const state=record()
assert(state.every(([d])=>d>.01))
assert(depth()>5.8&&depth()<6.1)
assert(m.flowNorth(7200,3)<0)
assert(m.shoreDistance(7200,-36)<0)
assert(mesh()>24,'water absent from rendered basin')
console.log('Connected depth',depth(),'wave vertices in basin',mesh(),'tiles',m.flowTiles())
for(let j=0;j<4;j++)edit(7200,-15,0,21)
assert.equal(depth(),0)
assert.equal(mesh(),0)
assert(m.waterDepth(7200,-5)>0)
m.resetWorld()
assert.equal(m.flowTiles(),0)
for(const op of cut)edit(...op)
assert.deepEqual(record(),state)
assert(mesh()>24)
m.resetWorld()
// Standard half-metre shovel cuts from an existing shoreline into dry land.
for(let i=6;i>=-3;i--)edit(7200,-i,-50,32)
assert(m.waterDepth(7200,-5)>.01)
console.log('Dry barrier, connected trench, dam, visual surface, reset, edit replay and shovel passed')

