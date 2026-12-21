// Observe both edges of a real interruption. A fixed-width gap which
// simply fades out on a timer can also pass an eventual-rest assertion.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const m=new WebAssembly.Instance(new WebAssembly.Module(read(process.env.WASM||'public/earth3d.wasm'))).exports
m.prepare();m.bake()
const x=-3600
const channel=y=>[x+Math.round(62*Math.sin(.007*y)+20*Math.sin(.016*y)),y]
const stations=[-120,-216,-320].map(y=>channel(y))
const naturalToe=m.waterDepth(x,-5)
const natural=stations.map(p=>m.waterDepth(...p))
assert(natural.every(d=>d>1),'dry gauge location')
const dt=1/8
function advance(seconds){
 for(let i=0;i<seconds/dt;i++)m.flowStep(dt)
}
function bank(radius,stroke){
 for(let i=-radius;i<=radius;i+=2)for(let j=0;j<3;j++)m.edit(x+i,0,0,stroke)
}
function start(length){
 m.resetWorld();m.liveFlow(1)
 bank(24,20)
 assert.equal(m.riverStatus(x,0),3,'expected a filling reservoir')
 advance(length)
 assert(m.waterDepth(x,-5)<naturalToe-.5,'toe did not drain')
 bank(4,23)
 assert.equal(m.riverStatus(x,0),1,'breach failed')
 assert(m.riverFronts()>0,'opening a gap should not instantly refill downstream')
}
function idle(){
 assert.equal(m.riverRoutes(),0)
 assert.equal(m.riverAffected(),0)
 assert.equal(m.riverFronts(),0)
 assert.equal(m.waterWork()&2,0)
 assert.equal(m.saveWater(4),0,'checkpoint kept an expired event')
 m.riverAtlas()
 const ramp=new Uint8Array(m.memory.buffer,m.riverProfiles()+32*1024,5*1024)
 assert(!ramp.some(Boolean),'renderer still shows an old gap')
 assert.deepEqual(stations.map(p=>m.waterDepth(...p)),natural)
}
// Measure actual separation of half-depth crossings in metres on the
// rendered Ember profile. Both gauge durations and spatial gaps must
// shrink when the river accelerates beyond the first 190 m.
const widths=[]
function checkGap(){
 m.riverAtlas()
 const ramp=new Uint8Array(m.memory.buffer,m.riverProfiles()+32*1024,451)
 const bank=y=>62*Math.sin(.007*y)+20*Math.sin(.016*y)
 const hits=[]
 let distance=0
 for(let i=226;i<=267;i++){
  const y=1800-i*8,length=Math.hypot(8,bank(y)-bank(y+8))
  const a=ramp[i-1],b=ramp[i]
  if((a>=128)!==(b>=128))hits.push(distance+length*(127.5-a)/(b-a))
  distance+=length
 }
 assert.equal(hits.length,2,'expected a single moving interruption')
 const width=hits[1]-hits[0]
 if(widths.length)assert(width<widths.at(-1)-1,'dry gap widened in metres '+[...widths,width])
 widths.push(width)
}
start(8)
const edges=stations.map(()=>({}))
for(let t=8;t<48;t+=dt){
 if(t>=12&&t<=32&&t%4===0)checkGap()
 for(const [i,p] of stations.entries()){
  const loss=m.riverLoss(...p),edge=edges[i]
  if(loss>.5){
   assert(!edge.wet,'a single interruption produced two gaps')
   edge.dry??=t
   assert(m.waterDepth(...p)<natural[i]*.7,'the visible channel did not drain')
  }else if(edge.dry)edge.wet??=t
 }
 advance(dt)
}
for(const [i,edge] of edges.entries()){
 assert(edge.wet>edge.dry,'both edges should reach gauge '+i)
 if(i===0)continue
 const previous=edges[i-1],drain=edge.dry-previous.dry,refill=edge.wet-previous.wet
 assert(refill>0&&refill<drain-dt,
  'recovery should close the gap between gauges '+(i-1)+' and '+i+' (drying '+drain+' s, refill '+refill+' s)')
}
advance(80);idle()
console.log('Dry gap widths in metres',widths.map(d=>d.toFixed(1)))
console.log('Downstream gauges, seconds from closure',edges)

// A much shorter cut-off must disappear before the last gauge, even
// though the natural route continues well beyond it.
start(2)
let peak=0
for(let t=2;t<40;t+=dt){
 peak=Math.max(peak,m.riverLoss(...stations[0]))
 assert.equal(m.riverLoss(...stations.at(-1)),0,'a spent pulse reached a distant gauge')
 advance(dt)
}
assert(peak>0&&peak<.5,'short breach did not send a partial pulse')
idle()
console.log('Short pulse caught up before the last gauge and left no simulation or renderer state')

// A second breach must not erase the first, longer interruption. By
// the time the latter reaches the last gauge the short one is gone.
start(8);advance(2)
bank(4,20);advance(2)
bank(4,23)
advance(24)
assert(m.riverLoss(...stations.at(-1))>.8,'a later pulse erased the earlier gap')
advance(70)
idle()

// Measure the wetting of real near-bank cells, independent of the
// distant profile. Watch the leading 5 cm of each change at 30 Hz.
m.resetWorld();m.liveFlow(1)
const local=[-30,-50].map(y=>channel(y))
const times=local.map(p=>({depth:m.waterDepth(...p)}))
bank(24,20)
for(let f=0;f<30*26;f++){
 if(f===30*12)bank(4,23)
 m.flowStep(1/30)
 for(const [i,p] of local.entries()){
  const depth=m.waterDepth(...p),g=times[i]
  if(depth<g.depth-.05)g.dry??=f
  if(depth<.001)g.empty=true
  if(g.empty&&depth>.05)g.wet??=f
 }
}
const [first,last]=times
assert(first.wet>first.dry&&last.wet>first.wet&&last.wet-first.wet<last.dry-first.dry,
 'water did not catch up on the local bed')
console.log('Independent pulses and near-bank refill passed')

// The drying toe creates a temporary reverse surface slope. Check both
// the water mesh velocity and the motion used by rafts during the cut.
for(const [cx,cy,scale] of [[-3600,0,1],[0,3600,.48],[-3600,3600,.55]]){
 m.resetWorld();m.liveFlow(1)
 const point=y=>[cx+Math.round(scale*(62*Math.sin(.007*y)+20*Math.sin(.016*y))),cy+y]
 const upper=m.terrainLevel(...point(15)),lower=m.waterDepth(...point(-30))
 assert(upper>m.terrainLevel(...point(-30)))
 for(let i=-24;i<=24;i+=2)for(let j=0;j<3;j++)m.edit(cx+i,cy,0,20)
 for(const dt of [.125,2,4]){
  advance(dt)
  let moving=0
  for(let y=-60;y<=60;y++){
   const p=point(y),z=m.terrainLevel(...p)
   if(m.waterDepth(...p)<.05)continue
   const drift=new Float32Array(m.memory.buffer,m.waterMotion(...p,z),4)[3]
   assert(m.flowNorth(...p)<=.001&&drift<=.001,'current back toward the dam at '+p)
   if(drift<-.1&&y<0)moving++
  }
  assert(moving>=8,'cut stopped downstream flow instantly')
 }
 assert(m.terrainLevel(...point(15))>upper+.3)
 assert(m.waterDepth(...point(-30))<lower-.5)
 assert.equal(m.riverLoss(...point(200)),0,'upstream was marked dry')
}
console.log('Mountain and canyon currents drain downhill while storage backs up')
