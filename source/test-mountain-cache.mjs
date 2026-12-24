// Sample five complete distance bands in the actual WebGL upload buffer.
// In camera coordinates x is east, y up, z north for the initial pose.
import assert from 'node:assert/strict'
import {m} from './earth-fixture.mjs'
const c=new Float32Array(m.memory.buffer,m.config(),256)
const near=new Int32Array(m.memory.buffer,m.batches(),12)
const bands=new Int32Array(m.memory.buffer,m.terrainBands(),4)
c[20]=c[128]=c[131]=c[144]=1
function render(x,y,yaw=0,pitch=0){
 const a=Math.cos(yaw),b=Math.sin(yaw),s=Math.sin(pitch),f=Math.cos(pitch)
 c.set([x,y,1.72,c[3]+1/30,0,-1,1.19,a,-b,0,s*b,s*a,f,f*b,f*a,-s,0])
 c[21]=m.terrainLevel(x,y)
 m.render(960,540,2,0)
 assert(m.triangles()*48<=m.geometryBytes())
}
for(const [x,y] of [[18461888,-591776],[-29504,2496]]){
 render(x,y)
 assert(bands[2]>=0&&bands[3]>0)
 const v=new Float32Array(m.memory.buffer,m.geometry()+16*bands[2],4*bands[3])
 const counts=new Int32Array(20)
 let low=Infinity,high=-Infinity
 for(let i=0;i<v.length;i+=4){
  const u=v[i],z=v[i+1],w=v[i+2]
  const layer=Math.floor(Math.log2(Math.max(Math.abs(u),Math.abs(w))/576))
  if(layer<0||layer>=5)continue
  counts[layer*4+Number(u>0)+2*Number(w>0)]++
  low=Math.min(low,z);high=Math.max(high,z)
 }
 assert(counts.every(n=>n>200),'empty direction or level '+counts)
 assert(high-low>40,'lost mountain depth')
 for(const [yaw,pitch] of [[1,.35],[Math.PI,-.25],[4.7,1],[0,0]]){
  render(x,y,yaw,pitch)
  assert(near[2]>=0,'near terrain should follow the turn')
  assert.equal(bands[2],-1,'turn rebuilt the five outer rings')
 }
 // Cross only the inner border, then its parent. Test the exact cache
 // anchor, independent of the changing elevation beneath the eye.
 render(x+12,y)
 assert.equal(bands[2],-1)
 render(x+90,y)
 assert.equal(bands[2],-1,'the outer rings stay for a few cells')
 render(x+130,y)
 assert(bands[2]>=0)
 console.log('Retained outer terrain at',x,y,'height span',Math.round(high-low),'m')
}

// In high surveys the 8 m or 16 m grid becomes the moving centre.
// The previous middle buffer must disappear and the far range must
// survive a camera tilt without retaining its original view clipping.
function survey(height,pitch){
 const f=Math.cos(pitch),s=Math.sin(pitch)
 c.set([-29504,2496,height,c[3]+1/30,0,-1,1.19,1,0,0,0,s,f,0,f,-s,0])
 c[21]=m.terrainLevel(c[0],c[1])
 m.render(960,540,4,0)
 assert(near[2]>=0&&near[3]>0)
}
m.distanceHaze(2)
for(const height of [800,1700,3200,1700,800]){
 survey(height,1.56)
 assert(bands[2]>=0&&bands[3]>0)
 assert.equal(bands[1]>0,height===800,'wrong middle range at '+height)
 survey(height,.68)
 assert.equal(bands[2],-1,'tilt evicted the outer map terrain')
}
m.distanceHaze(0)
survey(800,.68)
assert(bands[2]>=0,'map haze persisted in flight')
console.log('Survey tilt, ring retirement and return to flight passed')
