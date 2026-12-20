// At this longitude float world positions are two metres apart. Validate
// the vertex stream itself from both sides of a fixture, including flames.
import {m} from './earth-fixture.mjs'
import assert from 'node:assert/strict'
const c=new Float32Array(m.memory.buffer,m.config(),256),b=new Int32Array(m.memory.buffer,m.batches(),12)
const x=17000000,y=3800000,z=m.terrainLevel(x,y)
const colors=new Set([0xff8334,0xfff9df,0xffcd34,0xa799ff].map(x=>(x&255)*65536+(x&65280)+(x>>>16)))
c.set([x,y,6,9,0,-1,1.23,1,0,0,0,1,0,0,0,-1,0])
c[20]=c[128]=c[131]=1;c[21]=z
m.render(960,540,2,0)
const [start,n]=b.slice(10),p=new Float32Array(m.memory.buffer,m.geometry()+16*start,n*4),q=new Uint32Array(p.buffer,p.byteOffset,p.length)
const pos=new Map()
for(let i=0;i<p.length;i+=12)if(colors.has(q[i+3]&0xffffff))pos.set(p[i]+','+p[i+1],[p[i],p[i+1]])
assert(pos.size>80)
for(let k=0;k<2;k++){
 const locations=new Set([...pos.values()].map(v=>v[k].toFixed(2)))
 assert(locations.size>.78*pos.size,'Flowers aligned into rows')
}
const mount=new Float32Array(m.memory.buffer,m.torchBuffer(),193)
for(const sign of [-1,1])for(const fire of [false,true]){
 c.set([x,y-sign*5,1.72,11,0,-1,1.3,sign,0,0,0,0,1,0,sign,0,0])
 c[170]=1;c[174]=1
 mount.set([+!fire,x,y,z,0,0,.86])
 c.set([+fire,x,y,z,1],192)
 const a=m.prepareFrame(960,540,2,0),end=m.visualPass(8)
 const v=new Float32Array(m.memory.buffer,m.geometry()+16*a,4*(end-a))
 const ink=new Uint32Array(v.buffer,v.byteOffset,v.length)
 for(const flame of [false,true]){
  const spans=[[],[],[]]
  for(let i=0;i<v.length;i+=4){
   if((ink[i+3]>>>24===64)!==flame)continue
   for(let k=0;k<3;k++)spans[k].push(v[i+k])
  }
  for(const axis of spans){
   assert(axis.length>90)
   assert(Math.max(...axis)-Math.min(...axis)>.09,'Collapsed prop axis')
  }
 }
}
console.log(pos.size,'flowers, torch, campfire and embers at 17,000 km passed')
