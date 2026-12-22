// Replay camera motion through near and far grid boundaries with the
// full Earth survey. Inspect the triangles submitted to the GPU before
// welding. An image alone can hide a torn cell behind the next hillside.
import assert from 'node:assert/strict'
import {m} from './earth-fixture.mjs'
const c=new Float32Array(m.memory.buffer,m.config(),256)
const ranges=new Int32Array(m.memory.buffer,m.batches(),12)
const points=new Float32Array(m.memory.buffer,m.geometry(),4000000)
const locations=[
 ['Snow ridge',17075786,970910],
 ['Boreal forest',17500002,3912628],
 ['Western slope',-2984280,3186186],
 ['Rocky Mountains',563155,783456],
 ['Arctic',6377110,4524587]
]
let clock=0
for(const [name,x0,y0] of locations){
 let faces=0,builds=0,reused=0,drift=0,footError=0
 const probes=new Map()
 // Move both ring boundaries and the scheduler budget across test sites.
 c[144]=name==='Boreal forest'?2:name==='Western slope'?1:0
 m.renderRange(name==='Arctic'?.7:name==='Rocky Mountains'?1.5:1)
 assert(m.soilAt(x0,y0)>.99)
 for(let frame=0;frame<64;frame++){
  // Shift along both axes, then reverse at a fractional position.
  const t=frame<32?frame:63-frame
  const x=x0+t*.157,y=y0+t*.269
  c.set([x,y,1.72,clock+=1/30,0,0,1.22,1,0,0,0,0,1,0,1,0])
  c[20]=c[128]=c[131]=1
  c[241]=x-c[0];c[242]=y-c[1]
  c[21]=m.walkHeight(x,y)
  m.prepareFrame(960,540,2,0)
  if(ranges[2]<0)reused++
  else{
   builds++
   // Exactly one triangle should cover each ray in a central strip.
   // Sample off the diagonals and edges, through several ring changes.
   const hits=new Uint8Array(46)
   let pieces=0,covered=0,expected=0
   const same=(a,b)=>points[a]===points[b]&&points[a+1]===points[b+1]&&points[a+2]===points[b+2]
   for(let k=ranges[2]*4;k<(ranges[2]+ranges[3])*4;k+=12){
    // North-facing camera. World east and north project to x and z.
    const dx=points[k+4]-points[k],dy=points[k+6]-points[k+2]
    const ex=points[k+8]-points[k],ey=points[k+10]-points[k+2]
    const area=dx*ey-dy*ex
    // Shore clipping emits (u,e,f), (e,v,w), (e,w,f). Verify
    // shared positions, positive winding and the whole parent cell.
    if(!pieces&&k+36<=(ranges[2]+ranges[3])*4&&same(k+4,k+12)&&same(k+4,k+24)&&same(k+8,k+32)&&same(k+20,k+28)){
     const x=points[k],y=points[k+2],u=points[k+16]-x,v=points[k+18]-y,w=points[k+20]-x,z=points[k+22]-y
     expected=u*z-v*w
     // Three consecutive uncut faces may have this same adjacency.
     if(Math.abs(dx*v-dy*u)<.001*expected&&Math.abs(ex*z-ey*w)<.001*expected){
      assert(expected>.24&&Math.abs(expected-Math.max(Math.abs(u),Math.abs(v),Math.abs(w),Math.abs(z))**2)<.001*expected)
      covered=0;pieces=3
     }
    }
    if(pieces){
     assert(area>0,name+' inverted shoreline')
     covered+=area
     if(!--pieces)assert(Math.abs(expected-covered)<.001*expected,name+' torn shore')
    }else{
     assert(area>.24,JSON.stringify({name,frame,k,area,dx,dy,ex,ey}))
     const span=Math.max(Math.abs(dx),Math.abs(dy),Math.abs(ex),Math.abs(ey))
     assert(Math.abs(area-span*span)<.001*area,name+' stretched triangle at a ring boundary')
    }
    const rx=.113-points[k]
    if(rx>=Math.min(0,dx,ex)&&rx<=Math.max(0,dx,ex)){
     const y0=points[k+2]
     for(let row=Math.max(0,Math.ceil(y0+Math.min(0,dy,ey)-4.37));row<hits.length&&row+4.37<=y0+Math.max(0,dy,ey);row++){
      const ry=row+4.37-y0
      const a=rx*ey-ry*ex,b=dx*ry-dy*rx
      if(a>0&&b>0&&a+b<area)hits[row]++
     }
    }
    faces++
   }
   assert(hits.every(n=>n===1),name+' gap or overlapping ground at '+frame+' '+hits)
  }
  // The collision floor and retained terrain must agree throughout
  // a stride, including the frames when the land buffer is reused.
  footError=Math.max(footError,Math.abs(m.drawHeight(x,y)-c[21]))
  for(let u=0;u<=2;u++){
   const a=Math.floor(x)+u*.5,b=Math.floor(y)+2.5
   const id=a+','+b,z=m.drawHeight(a,b)
   if(probes.has(id))drift=Math.max(drift,Math.abs(z-probes.get(id)))
   else probes.set(id,z)
  }
  m.finishFrame()
 }
 console.log(name,{faces,builds,reused,drift,footError})
 assert(builds>4&&reused>4&&faces>10000)
 assert(drift<.001&&footError<.001,name+' moving surface')
}

// At this site the world-coordinate rounding interval exceeds the width
// of a whole mineral deposit. Its silhouette should surround the same
// half-metre aim point the pickaxe uses.
c.set([17075786,970910,1.72,++clock,0,0,1.22,1,0,0,0,0,1,0,1,0])
c[241]=c[242]=0
c[21]=m.walkHeight(c[0],c[1])
const start=m.prepareFrame(960,540,2,0),end=m.visualPass(4)
const ores=new DataView(m.memory.buffer,m.oreList(),4096)
let checked=0
for(let k=0;k<m.oreCount();k++){
 const x=ores.getInt32(16*k,true)+.5-c[0],y=ores.getInt32(16*k+4,true)+.5-c[1]
 if(y<2||y>15||Math.abs(x)>y*.75)continue
 let min=0,max=0
 for(let i=start*4;i<end*4;i+=4){
  const dx=points[i]-x
  if(Math.abs(dx)>.92||Math.abs(points[i+2]-y)>.92)continue
  min=Math.min(min,dx);max=Math.max(max,dx)
 }
 assert(min<-.3&&max>.3,'missing mineral volume around target')
 checked++
}
assert(checked>0)
m.finishFrame()
