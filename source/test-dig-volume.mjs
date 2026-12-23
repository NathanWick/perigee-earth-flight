import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {m} from './earth-fixture.mjs'
const src=readFileSync('public/forge.js','utf8')
const aim=Function('s','alpine','m',src.slice(src.indexOf(' function shovelRay('),src.indexOf(' // Explicit site preparation'))+
 'const shared=null;return shovelTarget("Dig",false)')
function pillar(){
 m.resetWorld()
 for(let x=-5;x<=4;x++)for(let y=-41;y<=-31;y++){
  if(x<=-2||x>=1||y<=-38||y>=-35)m.edit(x,y,-1200,34)
 }
}
for(let k=0;k<12;k++){
 pillar()
 const yaw=k*Math.PI/6,x=-.5-2.9*Math.sin(yaw),y=-36.5-2.9*Math.cos(yaw)
 const s={walk:true,feet:-12,yaw,tilt:0,jump:0}
 const rev=m.worldRevision()
 const t=aim(s,{local:()=>[x,y]},m)
 assert.equal(t.op,34,t.error)
 const op=[t.x,t.y,t.value,t.op]
 assert.equal(m.digVolume(...op),1,'only the remaining pillar is rock')
 const [a,b]=new Int32Array(m.memory.buffer,m.digSlices(),2)
 assert.deepEqual([a,b],[-1,-37])
 assert.equal(m.worldRevision(),rev)
 assert(m.edit(...op))
 assert.equal(m.digVolume(...op),0)
 assert(m.ceiling(-.5,-36.5,-12)>-9.36)
}
pillar()
// A thin ledge above knee height. There is no solid floor at the
// requested altitude. Only the ray through the ledge should hit.
m.edit(-1,-36,-1200,33)
m.edit(-1,-36,-1020,34)
const ray=z=>m.digRay(-.5,-39,z,0,1,0,4)
assert(!ray(-11.6)&&ray(-10.5)&&!ray(-10))
const roof=aim({walk:true,feet:-12,yaw:0,tilt:-1.46,jump:0},{local:()=>[-.5,-39]},m)
assert(roof.roof)
assert(m.edit(roof.x,roof.y,roof.value,roof.op))
assert(m.ceiling(-.5,-39,-12)>-9)
// The exact surface dab, including its rounded edge, must match the
// projection without applying any edits during repeated previews.
for(const op of [[0,-36,-35,32],[0,-36,0,23],[0,-36,0,24],[0,-36,0,25],
 [0,-36,0,20],[0,-36,0,21],[0,-36,0,22],[0,-36,75,29],[0,-36,75,30],
 [0,-36,75,31],[0,-36,50,38],[0,-36,-150,43]]){
 m.resetWorld()
 const rev=m.worldRevision(),n=m.digSurface(...op)
 const plan=new Float32Array(m.memory.buffer,m.digSkin(),2*n*n).slice()
 assert(n>0&&m.worldRevision()===rev)
 assert(m.edit(...op))
 const r=(n-1)/2
 for(let k=0;k<n*n;k++)
  assert(Math.abs(m.terrainLevel(k%n-r,Math.floor(k/n)-r-36)-plan[2*k+1])<.001)
}
// A fill inside an existing cut must be repeatable and invalidate only on edit.
await import('../public/instruments.js')
m.resetWorld()
assert(m.edit(0,-36,-1200,34))
const target={x:0,y:-36,value:-1150,op:35},rev=m.worldRevision()
const plan=instruments.plan(m,target)
assert(plan.spans.length&&plan.volume>0)
assert.equal(instruments.plan(m,{...target}),plan)
assert.equal(m.worldRevision(),rev)
assert(m.edit(0,-36,-1150,35))
assert.equal(instruments.plan(m,target).volume,0)
console.log('Twelve pillar angles, suspended rock, ceiling, no phantom cuts and exact brush volumes passed')

// Large tools use an analytic regional stamp. The number of preview
// samples must be bounded even at the largest radius, and never mutate it.
function directions(target,dpr){
 const strokes=[]
 let angle,scale,ys
 // A side view makes the screen direction of the actual edit unambiguous.
 const ctx={
  save(){},restore(){},closePath(){},fill(){},translate(){},
  rotate(a){angle=a},scale(x){scale=x},
  beginPath(){ys=[]},moveTo(x,y){ys.push(y)},lineTo(x,y){ys.push(y)},
  stroke(){
   if(ys.length===3&&scale)strokes.push([Math.sign(Math.sin(angle)),
    (Math.max(...ys)-Math.min(...ys))*scale/dpr,this.lineWidth*scale/dpr])
  }
 }
 const tools=Function('globalThis','s','ctx','dpr',readFileSync('public/instruments.js','utf8')+
  ';return globalThis.instruments')({},{time:.3},ctx,dpr)
 const {x,y,radius,op,cm}=target
 tools.mapPreview(m,x,y,radius,op,cm,(u,v,z)=>[(u-x)*.2*dpr,-(m.terrainLevel(u,v)+z)*dpr])
 return strokes
}
for(const op of [45,44,46]){
 m.resetWorld()
 const x=-240000,y=355000,cm=56000
 const target={x,y,cm,op,radius:12000,regional:true}
 const before=m.soilChange(x,y),rev=m.worldRevision(),p=instruments.plan(m,target)
 assert.equal(m.worldRevision(),rev)
 assert.equal(p.quads.length,256)
 assert(p.spans.length>60&&p.spans.length<=129)
 const arrows=directions(target,1)
 assert(arrows.length>0&&arrows.length<=256)
 assert.deepEqual(directions(target,2),arrows,'arrow sizes must stay constant in CSS pixels')
 for(const [direction,width,weight] of arrows){
  if(op!==46)assert.equal(direction,op===44?1:-1)
  assert(width>=14&&weight>=3,'arrow too narrow or faint to see')
 }
 assert.equal(p,instruments.plan(m,{...target}))
 assert.notEqual(p,instruments.plan(m,{...target,radius:5000}))
 assert.equal(m.regionDelta(x,y,12000,op,cm,x+12000,y),0)
 assert(op===46?m.levelRegion(x,y,12000,cm):m.edit(x,y,op===45?-12000:12000,op))
 // The free surface can remain at river level while the bed drops.
 const [a,b,to,from]=p.spans[0]
 assert(Math.abs(m.soilChange(a,b)-before-(to-from))<.1,[op,to,from,m.soilChange(a,b)])
}
console.log('12 km Dig, Fill and Level previews match journal edits without sampling every metre')
