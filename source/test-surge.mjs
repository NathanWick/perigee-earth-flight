// Inspect the actual emitted tide triangles over the Pearl Lagoon earthworks.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const m=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
m.prepare();m.bake()
const c=new Float32Array(m.memory.buffer,m.config(),256)
function waves(y=-15,t=1,proj=1) {
 const x=7200
 c.set([x,y,26,t,.88,-1,1.51,1,0,0,0,1,0,0,0,-1,0]);c[20]=c[131]=1;c[21]=14
 m.render(576,414,proj,0)
 const end=m.triangles()*3,n=m.waveVertices()
 const v=new Float32Array(m.memory.buffer,m.geometry()+(end-n)*16,n*4)
 let bad=0,max=0,high=-100,at=[]
 for(let i=0;i<v.length;i+=12){
 if(Math.abs(v[i])>9||Math.abs(v[i+1])>10)continue
 let diff=Math.max(v[i+2],v[i+6],v[i+10])-Math.min(v[i+2],v[i+6],v[i+10])
 if(diff>.8)bad++
 if(max<diff){max=diff;at=[Math.round(v[i]),Math.round(v[i+1]+y),40-v[i+2],40-v[i+6],40-v[i+10]]}
 high=Math.max(high,40-v[i+2])}
 return [bad,max.toFixed(2),high.toFixed(2),at.map(x=>+x.toFixed(2))]}
function cut(i){m.edit(7200,-i,Math.round((16.6-i*.06)*100),30)}

function release(rate,mesh){
 m.liveFlow(0)
 m.resetWorld()
 for(let i=36;i>=-4;i-=2)cut(i)
 m.edit(7200,-36,1100,31)
 const depth=y=>m.waterDepth(7200,-y)
 assert(depth(36)>5)
 for(let j=0;j<10;j++){
  m.edit(7200,-15,0,21)
  if(mesh){
   const [bad,max,,at]=waves()
   assert(at.length&&bad===0,'Dam pass '+(j+1)+' rise '+max)
  }
 }
 assert.equal(depth(36),0)
 m.liveFlow(1)
 for(let i=22;i>6;i-=2)cut(i)
 assert.equal(depth(36),0)
 const times=[],stations=[12,15,20,25,31,36]
 let active
 for(let i=1;i<=10*rate;i++){
  active=m.flowStep(1/rate)
  stations.forEach((y,k)=>{if(!times[k]&&depth(y)>.05)times[k]=i/rate})
  if(i===3*rate)assert(depth(20)>1&&depth(36)===0)
  if(i===6*rate)assert(depth(36)>.1&&depth(36)<4)
 }
 assert.equal(active,0)
 assert(depth(36)>5.8)
 assert(times.length===6&&stations.every((_,i)=>times[i]>0&&(!i||times[i]>times[i-1])))
 if(mesh)for(let i=0;i<5;i++)assert.equal(waves(-15,10+i)[0],0)
 const prior=m.snapshotFlow(),filled=depth(36)
 m.resetWorld()
 for(let i=36;i>=-4;i-=2)cut(i)
 m.edit(7200,-36,1100,31)
 for(let j=0;j<10;j++)m.edit(7200,-15,0,21)
 for(let i=22;i>6;i-=2)cut(i)
 m.restoreFlow(prior)
 assert.equal(depth(36),filled,'replaying unrelated edits drained a settled basin')
 for(let i=0;i<8;i++)m.edit(7200,-15,0,21)
 assert(depth(36)>5.8)
 for(let i=0;i<10*rate;i++)active=m.flowStep(1/rate)
 assert.equal(depth(36),0)
 assert.equal(active,0)
 console.log('First water at',stations,'metres, '+rate+' Hz',times)
 return times
}
const first=release(30,true),second=release(120,false)
assert(first.every((t,i)=>Math.abs(t-second[i])<.04))
