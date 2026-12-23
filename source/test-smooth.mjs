// Deterministic replay. Tests motion and buffer invalidation, not monitor FPS.
import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
const js=name=>read('public/'+name+'.js','utf8')
const game=Function(js('physics')+'\n'+js('universe')+';return {home,fly,walkingView,view,R,HOME_LON,HOME_LAT,exitShip,board,facingShip,setGeo}')()
const {home,fly,walkingView,R}=game
const at=q=>[(q.lon-game.HOME_LON)*R*Math.cos(game.HOME_LAT),(q.lat-game.HOME_LAT)*R]
for(const hz of [60,90,120,144,165,240]){
 const s=home()
 let prev
 for(let i=0;i<3*hz;i++){
  fly(s,1/hz,{forward:1})
  const p=walkingView(s)
  if(i>hz){
   const step=(p.lat-prev.lat)*R
   assert(Math.abs(step*hz-3.2)<.0002,'uneven movement at '+hz+' Hz')
  }
  prev=p
 }
 s.yaw+=.31
 assert.equal(walkingView(s).yaw,s.yaw)
 for(let i=0;i<hz;i++){
  const old=walkingView(s).yaw
  fly(s,1/hz,{look:1})
  if(i>2)assert(Math.abs((walkingView(s).yaw-old)*hz-2.15)<1e-7)
 }
 s.lat+=.012
 assert.equal(walkingView(s).lat,s.lat)
}
console.log('Steady walking and turns at six display cadences, immediate mouse aim, teleport reset')
for(const lat of [-70,0,33.31,65,76]){
 const q=home()
 game.board(q)
 game.setGeo(q,lat*Math.PI/180,game.HOME_LON,0,0)
 game.exitShip(q)
 assert(game.facingShip(q))
 assert(Math.abs(Math.hypot(...at(q).map((v,i)=>v-at(q.ship)[i]))-Math.hypot(4.8,1.6))<.001)
 q.yaw=0
 fly(q,1,{side:1})
 const x=at(q)[0]
 fly(q,1,{side:1})
 assert(Math.abs(at(q)[0]-x-3.2)<.001,'east speed at '+lat)
}
console.log('Consistent ship exit and lateral walking speed at five latitudes')
const alpine=Function(js('alpine').replace('return {scout(i,time)','return {resolution,keepsStill,scout(i,time)')+';return alpine')()
// Only Apple GPUs may show a still view through the retained-buffer copy.
for(const name of ['ANGLE (Apple, ANGLE Metal Renderer: Apple M3 Pro, Unspecified Version)','Apple GPU'])assert(alpine.keepsStill(name))
for(const name of ['ANGLE (Intel, Intel(R) UHD Graphics 620 Direct3D11 vs_5_0 ps_5_0, D3D11)','ANGLE (NVIDIA, NVIDIA GeForce GTX 1650 Direct3D11 vs_5_0 ps_5_0, D3D11)','Mesa Intel(R) HD Graphics 520','',null])assert(!alpine.keepsStill(name))
const scale=alpine.resolution()
let t=1
function feed(n,dt,q=0){
 let val
 for(let i=0;i<n;i++)val=scale(t+=dt,q,true,true)
 return val
}
assert.equal(feed(200,1000/60),1)
assert.equal(feed(1,250),1)
assert(feed(60,27)<1)
assert.equal(feed(700,1000/120),1)
assert.equal(feed(110,33,1),1)
for(const gpu of [true,false]){
 const adapt=alpine.resolution()
 for(let i=1;i<=90;i++)assert(adapt(i*65,0,gpu,true)>=.73,'Balanced collapsed under load')
 assert.equal(adapt(10000,0,gpu,true),1,'stale adaptation after suspension')
 for(let i=1;i<=90;i++)assert.equal(adapt(10000+i*65,1,gpu,true),1,'High must stay fixed')
}
// A slower machine that misses at one scale and keeps up at the next must
// settle. It used to resize the picture every few seconds indefinitely.
for(const gpu of [true,false])for(const quality of [0,2])for(const cost of [18,20,22,26,30]){
 if(!gpu&&cost===18)continue // Software frames under 18.8 ms count as on time.
 const adapt=alpine.resolution()
 let now=1000,ratio=1,early=0,later=0
 while(now<241000){
  const work=5+(cost-5)*ratio*ratio
  now+=gpu?Math.ceil(work/(1000/60))*1000/60:Math.max(1000/60,work)
  const next=adapt(now,quality,gpu,true)
  if(next!==ratio){if(now<61000)early++;else later++}
  ratio=next
 }
 assert(ratio<1,'overloaded scene must stay reduced')
 assert(early<=6&&later<=2,`${gpu?'GPU':'CPU'} ${cost} ms scene kept resizing: ${early} then ${later}`)
 // A menu keeps the settled scale. A lighter scene still earns it back.
 adapt(now+=16,quality,gpu,false)
 assert.equal(adapt(now+=4000,quality,gpu,true),ratio,'menu discarded the settled scale')
 for(let i=0;i<48*400*2;i++)ratio=adapt(now+=1000/60,quality,gpu,true)
 assert.equal(ratio,1,'a lighter scene must recover full resolution')
}
const m=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
m.prepare();m.bake();m.seedVillage()
const hull=read('public/hull.bin')
new Uint8Array(m.memory.buffer,m.hull(),hull.byteLength).set(hull)
const s=home(),c=new Float32Array(m.memory.buffer,m.config(),256)
const ranges=new Int32Array(m.memory.buffer,m.batches(),12)
c[20]=c[128]=1;c[134]=1;c[248]=2;c.set([1,.4,.3,.86,1,.47,.4,.3,.86],170)
function frame(gpu=2){
 s.time+=1/120
 const p=game.view(s),[x,y]=at(p),[u,v]=at(s.ship)
 c.set([x,y,p.h,p.time,0,0,p.fov,...p.basis.flat(),1,u-x,v-y,s.ship.yaw])
 c[21]=m.terrainLevel(x,y)
 // Supply the stable parked position used by the live camera. Subtracting
 // two independently rounded offsets moves a stationary ship on each step.
 c.set([u,v,1],112)
 m.render(1280,720,gpu,hull.length/16)
 assert(m.triangles()*3<999999)
 if(gpu!==2)return
 let n=0
 for(let i=0;i<12;i+=2)if(ranges[i]>=0){
  assert.equal(ranges[i],n);n+=ranges[i+1]
  assert.equal(n%3,0)
 }
 assert.equal(n,m.stillEnd())
 assert(n<m.triangles()*3)
 return ranges.filter((_,i)=>i%2===0)
}
function verifyMesh(offset,n,raw){
 const before=new Uint32Array(m.memory.buffer,raw,n*4).slice()
 const size=m.weld(offset,n,Number(raw===m.hull()))
 const remap=new Uint32Array(m.memory.buffer,m.framebuffer(),n)
 const packed=new Uint32Array(m.memory.buffer,m.geometry()+offset*16,size*4)
 for(let i=0;i<n;i++){
  const j=remap[i]
  assert(j<size)
  for(let k=0;k<4;k++)assert.equal(before[4*i+k],packed[4*j+k])
 }
 return size
}
assert(verifyMesh(0,hull.length/16,m.hull())<hull.length/16)
assert(frame().every(i=>i>=0))
for(let i=0;i<12;i+=2)if(ranges[i+1])verifyMesh(ranges[i],ranges[i+1],m.geometry()+ranges[i]*16)
console.log('Original vertex positions, colors and normals reconstructed bit for bit from GPU indices')
assert(new Float32Array(m.memory.buffer,m.parked(),16)[0]>0)
s.yaw+=.005;s.lat+=.03/R
assert(frame().every(i=>i<0))
assert(frame().every(i=>i<0))
const rev=m.worldRevision()
m.edit(1,4,2,3)
assert.notEqual(m.worldRevision(),rev)
assert(frame().slice(1).every(i=>i>=0))
assert(frame().every(i=>i<0))
c[188]=1;c[183]=6.18;c[184]=11.8
assert(frame()[4]>=0)
c[188]=0;assert(frame()[4]>=0)
s.yaw+=Math.PI
assert(frame().every(i=>i>=0))
s.lens=1.52
assert(frame().every(i=>i>=0))
c[144]=2;assert(frame().every(i=>i>=0))
frame(1);assert(frame().every(i=>i>=0))
frame(0);assert(frame().every(i=>i>=0))
console.log('Adaptive resolution, dynamic geometry, parked ship, building edit, tree action, turn, zoom, quality and renderer changes passed')


// Exercise reuse, edits and recovery across the software buffer boundary.
// Compare the moving view with a cold rebuild at the identical pose.
Object.assign(s,home())
function cpu(w=320,h=216){
 const p=game.view(s),[x,y]=at(p),[u,v]=at(s.ship)
 c.set([x,y,p.h,p.time,0,0,p.fov,...p.basis.flat(),1,u-x,v-y,s.ship.yaw])
 c[21]=m.terrainLevel(x,y)
 // Supply the stable parked position used by the live camera. Subtracting
 // two independently rounded offsets moves a stationary ship on each step.
 c.set([u,v,1],112)
 m.render(w,h,0,hull.length/16)
 const pixels=new Uint32Array(m.memory.buffer,m.framebuffer(),w*h)
 assert(pixels.every(p=>p>>>24===255))
 assert(new Set(pixels.subarray(0,Math.min(pixels.length,w*120))).size>50)
 return pixels.slice()
}
const offsets=()=>Array.from(ranges).filter((_,i)=>!(i%2)&&i<10)
let worst=0
for(let dir=0;dir<8;dir++){
 s.yaw=dir*Math.PI/4
 cpu()
 s.yaw+=.006
 s.time+=.016
 s.lat+=.05/R
 const warm=cpu()
 assert(offsets().every(i=>i<0))
 m.render(320,216,1,hull.length/16)
 const cold=cpu()
 let delta=0
 for(let i=0;i<warm.length;i++){
  let err=0
  for(let j=0;j<24;j+=8)err+=Math.abs((warm[i]>>j&255)-(cold[i]>>j&255))
  if(err>90)delta++
 }
 worst=Math.max(worst,delta/warm.length)
 if(dir===7)assert(delta<warm.length*.01,"cached foreground must not inherit GPU terrain shading")
 assert(worst<.05,'moving and cold views differ at '+worst)
}
m.edit(1,5,2,4);cpu()
assert(offsets().slice(1).every(i=>i>=0))
cpu(1000,500);cpu(1002,501);cpu(1000,500)
assert(offsets().every(i=>i>=0))
assert(frame().every(i=>i>=0))
console.log('Software motion and cold rebuild across eight headings, edit, resize, return to GPU. Worst fraction above 90 RGB difference',worst)
