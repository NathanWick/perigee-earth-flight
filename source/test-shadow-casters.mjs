// The WebGL shadow maps draw the silhouettes the engine collects. Check
// their bounds, their spread over frames, and lamps placed below ground.
import assert from 'node:assert/strict'
import {m} from './earth-fixture.mjs'
m.enableWalkTrees()
const c=new Float32Array(m.memory.buffer,m.config(),256)
const parts=new Int32Array(m.memory.buffer,m.casterParts(),21)
const starts=[0,330000,440000,535000,630000,725000,810000,930000]
const frame=(x,y,time)=>{
 c.set([x,y,1.72,time,0,-1,1.235,1,0,0,0,0,1,0,1,0,0]);c[128]=1
 c[20]=c[131]=1;c[21]=m.elevation(x,y);c[22]=1.72
 c.set([1,-.6,0,.8,1,1,-.6,0,.8,0],170)
 m.prepareFrame(1280,720,2,0)
}
for(let i=0;i<8;i++)frame(0,-26,1+i)
const total=[0,1,2,3,4,5,6].map(i=>parts[3*i+1])
assert(total[0]>10000,'trees around the village cast shadows')
assert(total.slice(1,5).every(n=>n>3000),'all four hands of timber are filled')
for(let i=0;i<7;i++){
 assert.equal(parts[3*i],starts[i])
 assert(parts[3*i+1]%3===0&&parts[3*i]+parts[3*i+1]<=starts[i+1],'each part keeps to its own range')
 const p=new Float32Array(m.memory.buffer,m.casters()+parts[3*i]*12,parts[3*i+1]*3)
 assert(p.every(Number.isFinite),'no broken vertices')
}
// Walking must not rebuild the whole town within one frame.
let most=0
for(let i=0;i<12;i++){
 const old=[...parts];frame(i*3,-26,20+i)
 most=Math.max(most,[1,2,3,4].filter(k=>old[3*k+2]!==parts[3*k+2]).length)
}
assert(most>=1&&most<=2,`${most} hands of timber were refreshed in one frame`)
// A lamp only receives what stands within its reach.
const z=m.elevation(0,-26)+2
const n=m.lampCasters(0,-26,z)
assert(n>0&&n%3===0)
const near=new Float32Array(m.memory.buffer,m.lampPoints(),n*3)
for(let i=0;i<n*3;i+=9)for(let k=0;k<3;k++){
 const v=[near[i+k],near[i+k+3],near[i+k+6]]
 assert(Math.min(...v)<=14&&Math.max(...v)>=-14,'silhouettes beyond a lamp are left out')
}
console.log('Shadow casters:',total.join(' '),'lamp',n)
