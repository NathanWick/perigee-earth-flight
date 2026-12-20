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
start(8)
const edges=stations.map(()=>({}))
for(let t=8;t<48;t+=dt){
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
advance(26)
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
