import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const m=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
m.prepare();m.bake()
const stub=()=>({children:[],dataset:{},classList:{add(){},remove(){}},append(b){this.children.push(b)},firstChild:{},setAttribute(){},addEventListener(){}})
const el={},$=id=>el[id]??=stub()
$('toolTabs').children=[stub(),stub(),stub()]
const data=new Map()
const code=['physics','universe','alpine','forge','ship'].map(n=>read('public/'+n+'.js','utf8')).join('\n')
const lib=Function('wasm','$','document','window','canvas','localStorage','handlers',code.replace('let m,config,nHull','let m=wasm,config=new Float32Array(wasm.memory.buffer,wasm.config(),256),nHull')+
`;let s=home(),panel='',paused=false,audio=false;forge.attach(wasm);function notify(text){s.notice=text}
return {run,alpine,takeoff,s,home,forge,board,fly,local:alpine.local,displace,height:alpine.height,liftOff,flightDeck,setGeo,HOME_LAT,HOME_LON,START}`)(
 m,$,{...stub(),body:stub(),createElement:stub},stub(),stub(),{setItem:(k,v)=>data.set(k,v),getItem:k=>data.get(k)}, {})
const {s,home,board,fly,local,displace,height,liftOff,flightDeck:d,setGeo,HOME_LAT,HOME_LON,START,forge}=lib

displace(s,7200,0)
const {run,alpine}=lib
function advance(sec,forward,lift=0){
 for(let j=0;j<sec*120;j++){
  run(s,1/120,{forward,lift})
  if(s.swim){
   assert(s.feet>=alpine.line(s)-alpine.water(s)-.001)
   assert(Math.abs(s.feet+1.72+s.dive-alpine.line(s))<.001)
  }
 }
 console.log(local(s),s.swim,s.dive)
}
advance(1.6,1)
assert(s.swim)
advance(8,1,-1);assert(s.dive>4)
const held=s.dive
advance(1,0);assert(Math.abs(s.dive-held)<.1)
advance(4,0,1);assert(s.dive<0)
advance(10.8,-1);assert(!s.swim)
const c=new Float32Array(m.memory.buffer,m.config(),256)
function surface(x,y,t){
 c.set([x,y,1.72,t,0,0,1.23,1,0,0,0,.222,.975,0,.975,-.222,0])
 c[128]=c[20]=1;c[21]=m.terrainLevel(x,y)
 m.render(400,300,1,0)
 return m.waveVertices()
}
assert(surface(7200,0,1)>100)
assert(surface(-3533,137,2)>100)
assert.equal(surface(0,0,3),0)
console.log('Water entry, floor, depth hold, surfacing, exit, lagoon, river and dry controls')
// Check the surface actually moves, and vertical motion is visible in
// the same coordinates as the fins and the underwater hit targets.
function meshSample(t){
 surface(7200,18,t)
 const raw=new DataView(m.memory.buffer,m.geometry(),m.triangles()*48)
 let sum=0,n=0
 for(let j=m.stillEnd()*16;j<raw.byteLength;j+=16){
  const a=raw.getUint8(j+15)
  if(a<10||a>50)continue
  sum+=Math.sin(n++*.15)*raw.getFloat32(j+4,true)
 }
 assert(n>100)
 return sum
}
assert(Math.abs(meshSample(3)-meshSample(3.24))>.1)
let fish=0
for(const y of [14,30,55,90,116]){
 surface(7200,y,6)
 const live=new DataView(m.memory.buffer,m.trailTargets(),m.trailCount()*20)
 for(let j=0;j<live.byteLength;j+=20){
  const type=live.getUint32(j+4,true)
  if(!(type===12||type===24||type>=27&&type<=58||type===77))continue
  const a=live.getFloat32(j+8,true),b=live.getFloat32(j+12,true)
  const depth=m.terrainLevel(a,b)-live.getFloat32(j+16,true)
  assert(depth>0&&depth<m.waterDepth(a,b),'type '+type+' depth '+depth)
  fish++
 }
}
assert(fish>10)
console.log(fish,'submerged animal target checks, time-varying surf')
m.waterEye(3.8)
c[21]-=5.52
m.render(400,300,0,0)
const image=new Uint8Array(m.memory.buffer,m.framebuffer(),400*300*4)
let blue=0,red=0,green=0
for(let i=0;i<image.length;i+=4){blue+=image[i+2];red+=image[i];green+=image[i+1]}
assert(blue>red&&green>red)
console.log('Software dive RGB means',[red,green,blue].map(n=>Math.round(n/120000)))
