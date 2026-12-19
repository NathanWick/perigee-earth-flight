import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
const m=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
m.prepare()
const src=['physics','universe','alpine'].map(n=>read('public/'+n+'.js','utf8')).join('\n')
const params=new Float32Array(m.memory.buffer,m.config(),256)
Function('wasm','values','assert',src.replace('let m,config,nHull','let m=wasm,config=values,nHull')+`
const p={body:0,lon:HOME_LON,lat:HOME_LAT,h:3100,walk:false}
for(let i=1;i<16;i++)assert.equal(alpine.survey(p),null)
let first=alpine.survey(p)
assert(first)
for(let i=0;i<20;i++)first=alpine.survey(p)
assert.equal(first.weight,1)
for(let y=0;y<128;y+=7)for(let x=0;x<128;x+=7){
 const z=first.data[x+y*128]/8-2048
 assert(Math.abs(z-wasm.terrainLevel((x-64)*128,(y-64)*128))<=.063)
}
p.lon+=2100/(R*Math.cos(HOME_LAT))
for(let i=1;i<16;i++)assert.equal(alpine.survey(p).id,first.id)
const next=alpine.survey(p)
assert.notEqual(first.id,next.id)
for(let y=0;y<128;y++)for(let x=16;x<128;x++)
 assert.equal(first.data[y*128+x],next.data[y*128+x-16])
console.log('Streaming survey matches terrain, 14,336 overlapping heights identical')
for(const fast of [false,true]){
 const q=initial();q.auto=true;q.fast=fast
 let prev=0,peak=0,frames=0,patches=0,last
 for(;frames<24000&&!q.landed;frames++){
  fly(q,1/30,{})
  const v=mountView(q,false,16/9)
  const alpha=alpine.weight(v)
  // The scene requests the survey during the overlap. The surface
  // renderer keeps streaming it above 360 m after taking over.
  const tile=alpha<1||v.h>360?alpine.survey(v):null
  if(tile&&tile.id!==last){last=tile.id;patches++}
  if(v.h>1500&&v.h<4800)assert(tile&&tile.weight>.84)
  assert(Number.isFinite(v.h+alpha+v.pitch))
  peak=Math.max(peak,Math.abs(alpha-prev))
  prev=alpha
 }
 assert(q.landed&&prev===1&&patches>0&&peak<.04)
 console.log('30 Hz trajectory fast =',fast,frames,'frames,',patches,'complete patches, max blend increment',peak.toFixed(4))
}
`)(m,params,assert)
