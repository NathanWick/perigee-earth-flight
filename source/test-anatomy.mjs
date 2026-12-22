// Exercise the shipping rigs, including quiet, moving and close-up poses.
// Isolation keeps other wildlife, collar tags and plants out of the samples.
import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
const roster=Function(read('public/wild.js','utf8')+';return species')()
const m=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
m.prepare();m.bake();m.mythicalEnabled(1)
const c=new Float32Array(m.memory.buffer,m.config(),256)
const p=new Float32Array(m.memory.buffer,m.petBuffer(),16)
c.set([0,-5,1.3,0,0,0,1.6,1,0,0,0,0,1,0,1,0,0])
c[20]=c[128]=c[130]=c[131]=c[132]=c[134]=c[144]=1
c[145]=3
const ids=new Map()
for(const [type,name] of roster.entries()){
 const poses=[]
 for(let frame=0;frame<3;frame++){
  c[3]=frame*.36+.08
  p.set([0,0,type,0,0,-.7,1,.32+frame*.71,frame?.75:0,0,-3,0,0,0,-1,0])
  m.render(320,240,frame%2,0)
  const a=frame%2?m.stillEnd():0,n=m.herdEnd()-a
  assert(n>100&&n%3===0&&n<24000,name+' vertex budget '+n)
  const v=new Float32Array(m.memory.buffer,m.geometry()+16*a,n*4)
  let x=0,y=0,z=0
  for(let j=0;j<v.length;j+=4){
   x+=Math.abs(v[j]);y+=Math.abs(v[j+1]);z+=Math.abs(v[j+2]-5)
  }
  assert([x,y,z].every(d=>d>0&&d<6*n),name+' invalid pose')
  poses.push([n,x,y,z].join('/'))
 }
 assert(poses[0]!==poses[2],name+' has no movement')
 const key=poses.join('|')
 assert(!ids.has(key),name+' duplicates geometry of '+ids.get(key))
 ids.set(key,name)
}
console.log(ids.size,'distinct moving animal rigs across the software and GPU geometry paths')
