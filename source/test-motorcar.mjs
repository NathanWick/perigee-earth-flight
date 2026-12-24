// The generated car bodies: closed-looking smooth shapes that stay inside
// their own size, stand on the ground, and get simpler with distance.
import assert from 'node:assert/strict'
import {m} from './earth-fixture.mjs'
await import('../public/motorcar.js')
const {styles,solid,specs}=globalThis.motorcar
assert.equal(m.motorStyles(),styles.length)
assert(specs(m).every(Number.isFinite))
const most=[8000,2600,900]
for(let i=0;i<styles.length;i++){
 const [half,wide,high]=new Float32Array(m.memory.buffer,m.motorSpec(i),3)
 let before=Infinity
 for(let detail=0;detail<3;detail++){
  const v=solid(m,i,detail),name=`${styles[i]} at detail ${detail}`,count=v.length/30
  assert(Number.isInteger(count)&&count<most[detail]&&count<before,`${name}: ${count} triangles`)
  before=count
  assert(v.every(Number.isFinite),name)
  const low=[9,9,9],top=[-9,-9,-9]
  let gentle=0,joined=0,outward=0,edges=new Map
  for(let t=0;t<v.length;t+=30){
   const p=[0,10,20].map(o=>[v[t+o]*half,v[t+o+1]*wide,(v[t+o+2]+1)*high/2])
   const n=[0,10,20].map(o=>[v[t+o+3]/half,v[t+o+4]/wide,v[t+o+5]*2/high])
   for(const q of p)q.forEach((x,a)=>{low[a]=Math.min(low[a],x);top[a]=Math.max(top[a],x)})
   for(const q of n)assert(Math.abs(Math.hypot(...q)-1)<.001,`${name}: normal ${q}`)
   // Glass and roof face outward, or a renderer that skips far sides drops them.
   if(Math.round(v[t+6])===1)for(let k=0;k<3;k++)outward+=n[k][1]*p[k][1]+n[k][2]*(p[k][2]-high*.6)>-.05?1:-1
   const a=p[1].map((x,k)=>x-p[0][k]),b=p[2].map((x,k)=>x-p[0][k])
   const f=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],area=Math.hypot(...f)
   if(area<1e-6)continue
   // How far the shading leans from the flat face: small means a round look.
   gentle+=area*Math.abs(f.reduce((s,x,k)=>s+x*(n[0][k]+n[1][k]+n[2][k])/3,0)/area);joined+=area
  }
  assert(outward>0,`${name}: the cabin faces inward`)
  assert(gentle/joined>(detail>1?.9:.93),`${name}: shading follows the surface, ${gentle/joined}`)
  assert(Math.abs(low[2])<.03,`${name}: tires touch the ground, ${low[2]}`)
  assert(Math.abs(top[2]-high)<.08,`${name}: roof at ${top[2]}, not ${high}`)
  assert(Math.abs(top[0]-half)<.06&&Math.abs(low[0]+half)<.06,`${name}: length ${low[0]} to ${top[0]}`)
  assert(Math.max(top[1],-low[1])<wide+.16&&Math.max(top[1],-low[1])>wide-.05,`${name}: width ${top[1]}`)
  if(!detail)console.log(styles[i],count,'triangles',(top[0]-low[0]).toFixed(2),'x',(wide*2).toFixed(2),'x',top[2].toFixed(2),'m')
 }
}
console.log('Smooth cars passed')
