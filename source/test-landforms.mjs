import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
const src=n=>read('public/'+n+'.js','utf8')
const worker=src('world')
const build=Function('wasm',src('physics')+'\n'+src('universe')+'\n'+
 src('alpine').replace('let m,config,nHull','let m=wasm,config,nHull')+'\n'+
 worker.slice(worker.indexOf('let coastData,'),worker.indexOf('function shoreCubic'))+
 '\nforms=alpine.landforms();return {forms,formLight,atlasShade,rockSites,taps}')
const raw=new Float32Array(2048*2048)
const profile=width=>{
 for(let j=0;j<2048;j++){
  const x=4*j
  const crest=Math.exp(-(((x-2048)/width)**2)),valley=Math.exp(-(((x-6144)/width)**2))
  raw[j]=100+.37*width*(crest-valley)
 }
 for(let i=1;i<2048;i++)raw.copyWithin(i*2048,0,2048)
 const {forms,formLight,atlasShade}=build({memory:raw,reliefData:()=>0})
 assert.equal(forms.length,10)
 assert(forms.at(-1).every(v=>v===128))
 const value=(px,x=2048)=>formLight(x,0,px,[0,0,1])-1
 let reach=0
 for(let i=0;i<=576;i++){
  const px=16*2**(i/64)
  assert(Math.abs(value(px)+value(px,6144))<.003)
  // The source atlas wraps seamlessly. The assembled world must not.
  assert(Math.abs(atlasShade(2048,0,px,[0,0,1])-atlasShade(2048-33*8192,0,px,[0,0,1]))<1e-8)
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
const {formLight,atlasShade,rockSites,taps}=build(m)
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

// A horizontal or vertical shift by the former atlas period was a
// perfect copy. Check actual relief and filtered light independently.
const surface=new Float32Array(m.memory.buffer,m.reliefData(),2048*2048)
function height(x,y){
 const n=rockSites(x,y)
 let z=0
 for(let i=0;i<n;i+=5){
  const u=taps[i]/4,v=taps[i+1]/4,a=Math.floor(u),b=Math.floor(v)
  for(let dx=0;dx<=1;dx++)for(let dy=0;dy<=1;dy++){
   z+=surface[((b+dy)&2047)*2048+((a+dx)&2047)]*(1-Math.abs(u-a-dx))*(1-Math.abs(v-b-dy))*taps[i+3]
  }
 }
 return z
}
function corr(a,b){
 const avg=v=>v.reduce((p,q)=>p+q,0)/v.length
 const x=avg(a),y=avg(b)
 let aa=0,bb=0,ab=0
 for(let i=0;i<a.length;i++){
  aa+=(a[i]-x)**2;bb+=(b[i]-y)**2;ab+=(a[i]-x)*(b[i]-y)
 }
 return ab/Math.sqrt(aa*bb)
}
const sun=[-.62,-.55,.56]
for(const [lat,lon,px] of [[44.45504,-72.11389,455],[44.21633,-71.52497,47],[44.22699,-71.52584,7.5],[-31,122,55],[23,-142,35],[17,101,21]]){
 const x=(lon+111.7462)*Math.PI/180*6371000*Math.cos(33.31*Math.PI/180),y=(lat-33.31)*Math.PI/180*6371000
 const field=(u,v)=>formLight(u,v,px,sun)-1
 const h=[],hx=[],hy=[],light=[],lx=[],ly=[]
 for(let j=0;j<96;j++)for(let i=0;i<96;i++){
  const u=Math.fround(x+(i-48)*Math.max(587,px*9.13)),v=Math.fround(y+(j-48)*Math.max(591,px*9.17))
  const z=m.nativeRelief(u,v)
  assert(Math.abs(z-height(u,v))<.003,[u,v,z,height(u,v)].join(','))
  h.push(z);hx.push(m.nativeRelief(u+8192,v));hy.push(m.nativeRelief(u,v+8192))
  light.push(field(u,v));lx.push(field(u+8192,v));ly.push(field(u,v+8192))
 }
 const c=[corr(h,hx),corr(h,hy),corr(light,lx),corr(light,ly)]
 console.log(lat,lon,px,'m/pixel, 8192 m shift correlations',c.map(v=>v.toFixed(3)))
 assert(c.every(v=>Math.abs(v)<.21))
 assert(light.some(v=>Math.abs(v)>.003))
}
// Cross the edges of many adjacent triangles, including the register
// between the original survey and newly sampled terrain.
for(let i=-12;i<18;i++)for(let k=-6;k<=6;k++){
 const x=3072+4096*i+2048*k+900,y=2368+3584*k
 const a=m.nativeRelief(x,y-.0078125),b=m.nativeRelief(x,y+.0078125)
 assert(Math.abs(a-b)<.4)
}
