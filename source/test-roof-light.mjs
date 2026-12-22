// Compare the same roof courses in the actual retained building batch.
// Noon and no haze isolate winding errors from time of day and weather.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const m=new WebAssembly.Instance(new WebAssembly.Module(readFileSync(process.argv[2]||'public/earth3d.wasm'))).exports
m.prepare();m.bake();m.seedVillage()
const town=m.stockCount()
m.seedPark();m.distanceHaze(2)
const c=new Float32Array(m.memory.buffer,m.config(),256)
c[20]=c[170]=c[173]=c[174]=c[178]=1
const frames=new Int32Array(m.memory.buffer,m.batches(),12)
let time=1
for(const [start,end] of [[0,town],[town,m.stockCount()]]){
 const sides=[]
 for(let i=start;i<end&&sides.length<2;i++){
  const q=new Float32Array(m.memory.buffer,m.stockData(m.stockBase()+i),14)
  if(q[9]!==3||sides.some(a=>a[10]*q[10]>0))continue
  sides.push(q.slice())
 }
 assert.equal(sides.length,2)
 for(const q of sides){
  // Board runs along north. Its two top triangles share a diagonal
  // centred half a thickness above the axis, for either local side.
  const sign=Math.sign(q[10])
  const x=q[0]-sign*q[12]*q[13],y=(q[1]+q[4])/2,z=q[2]+Math.abs(q[10])*q[13]
  let base
  for(const [distance,angle] of [[40,0],[90,0],[90,.35],[90,-.35],[40,0]]){
   const a=Math.cos(angle),b=Math.sin(angle)
   c.set([x,y-distance*b,distance*a,time+=3,0,0,1.2,1,0,0,0,a,b,0,b,-a,0])
   c[21]=z
   m.prepareFrame(480,320,4,0)
   const offset=frames[4],n=frames[5]
   assert(offset>=0&&n>0)
   const v=new Float32Array(m.memory.buffer,m.geometry()+16*offset,n*4)
   const ink=new Uint32Array(v.buffer,v.byteOffset,v.length)
   let color
   for(let i=0;i<v.length;i+=12){
    if(Math.abs(v[i])>2)continue
    for(const j of [0,4,8]){
     const k=(j+4)%12
     if(Math.abs(v[i+j]+v[i+k])<.0004&&Math.abs(v[i+j+1]+v[i+k+1])<.0004&&Math.abs(v[i+j+2]+v[i+k+2]-2*distance)<.0004)
      color=ink[i+3]&0xffffff
    }
    if(color!=null)break
   }
   assert(color!=null,'roof vanished at '+[x,y,distance,angle])
   base??=color
   for(const shift of [0,8,16])assert(Math.abs((base>>shift&255)-(color>>shift&255))<=1,'roof lighting changed '+[x,y,distance,angle,base,color])
  }
 }
}
console.log('Town and zoo · both roof pitches retain geometry and noon lighting across simplification and tilt')
// Use a minimal civic block to isolate the true wall from its recessed
// distant mass. Both must remain visible past the window transition.
m.groundsStart(700,0,0,1200,0,0)
m.groundsBlock(1200,0,6)
for(const [style,y,w] of [[6,-4,8],[7,0,7]])
 assert(m.groundsMember(1,1200,y,0,1200,y,12,w/2,style===6?.2:3.6,1,0,0,0xbda553,style))
m.groundsEndBlock();m.groundsFinish()
for(const d of [105,125,160]){
 c.set([1200,-d,6,time+=3,0,0,1.2,1,0,0,0,0,1,0,1,0,0])
 c[21]=0
 m.prepareFrame(480,320,4,0)
 const offset=frames[6],n=frames[7]
 assert(offset>=0&&n>0)
 const v=new Float32Array(m.memory.buffer,m.geometry()+16*offset,n*4)
 const face=depth=>v.some((z,i)=>i%4===2&&Math.abs(z-depth)<.002)
 assert(face(d-4.2),'missing wall at '+d+' m')
 assert.equal(face(d-3.6),d>114,'inset window fill at '+d+' m')
}
console.log('City · original facade survives the recessed window fill transition')
// A rail runs along its local width, often with a very short vertical
// axis. Its long dimension must survive both member and batch culling.
m.groundsStart(700,0,0,1200,0,0)
assert(m.groundsMember(0,700,0,1,700,0,1.13,10,.075,1,0,0,0xcfa044,1))
m.groundsFinish()
for(const d of [325,500,660]){
 c.set([700,-d,85,time+=3,0,0,1.2,1,0,0,0,0,1,0,1,0,0])
 m.prepareFrame(480,320,4,0)
 const [offset,n]=frames.slice(6,8)
 assert(offset>=0&&n>0,'rail missing at '+d+' m')
 const v=new Float32Array(m.memory.buffer,m.geometry()+16*offset,n*4)
 assert(v.some((x,i)=>i%4===0&&Math.abs(x-10)<.002&&Math.abs(v[i+2]-d)<.08))
}
console.log('Long enclosure rail survives a full district of camera travel')
