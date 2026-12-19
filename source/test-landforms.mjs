import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
const src=n=>read('public/'+n+'.js','utf8')
const worker=src('world')
const build=Function('wasm',src('physics')+'\n'+src('universe')+'\n'+
 src('alpine').replace('let m,config,nHull','let m=wasm,config,nHull')+'\n'+
 worker.slice(worker.indexOf('let coastData,'),worker.indexOf('function shoreCubic'))+
 '\nforms=alpine.landforms();return {forms,formLight}')
const raw=new Float32Array(2048*2048)
const profile=width=>{
 for(let j=0;j<2048;j++){
  const x=4*j
  const crest=Math.exp(-(((x-2048)/width)**2)),valley=Math.exp(-(((x-6144)/width)**2))
  raw[j]=100+.37*width*(crest-valley)
 }
 for(let i=1;i<2048;i++)raw.copyWithin(i*2048,0,2048)
 const {forms,formLight}=build({memory:raw,reliefData:()=>0})
 assert.equal(forms.length,10)
 assert(forms.at(-1).every(v=>v===128))
 const value=(px,x=2048)=>formLight(x,0,px,[0,0,1])-1
 let reach=0
 for(let i=0;i<=576;i++){
  const px=16*2**(i/64)
  assert(Math.abs(value(px)+value(px,6144))<.003)
  assert(Math.abs(value(px)-value(px,2048-33*8192))<1e-8)
  if(value(px)>.01)reach=px
  if(i%64===0)assert(Math.abs(value(px*.9999)-value(px*1.0001))<.0001)
 }
 assert.equal(value(8192),0)
 return Math.round(reach)
}
const reach=[48,192,768].map(profile)
assert(reach[0]>50&&reach[1]>reach[0]*1.6&&reach[2]>reach[1]*1.5)
console.log('Ridge and valley reach for 48, 192 and 768 m scales in metres per pixel',reach)
const m=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
m.prepare();m.bake()
const {formLight}=build(m)
for(const [lat,lon] of [[34.93717,-96.4183],[-16,-68],[47,11],[-34,18],[28,86],[64,-150],[-24,135],[1,179.999]]){
 const x=(lon+111.7462)*Math.PI/180*6371000*Math.cos(33.31*Math.PI/180),y=(lat-33.31)*Math.PI/180*6371000
 let near=0,far=0
 for(let j=0;j<84;j++){
  const sample=w=>formLight(x+j*47,y+j*71,w,[.6,-.5,.63])
  near+=Math.abs(1-sample(22));far+=Math.abs(1-sample(300))
  assert.equal(sample(8192),1)
 }
 assert(near>0&&far>0)
}
console.log('Filtered native relief verified at eight Earth locations')
