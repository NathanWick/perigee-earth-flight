// A shallow cut connects to a roofed passage. Read both ends while the
// wave is crossing the opening. RAF cadence must not change the answer.
import assert from 'node:assert/strict'
import {m} from './earth-fixture.mjs'
m.worldStreams(1)
const x=-3600
const wet=i=>m.caveWater(x+i+.5,.5,15.5)
const step=(n,rate)=>{for(let j=0;j<n;j++)m.flowStep(1/rate)}
function start(){
 m.liveFlow(0);m.clearFlood();m.resetWorld();m.liveFlow(1)
}
function channel(rate){
 start()
 for(let i=39;i>=25;i-=2)assert(m.edit(x+i,1,1550,34))
 step(rate,rate)
 assert(wet(26)<0&&wet(38)<0,'intact bank')
 assert(m.edit(x+23,1,1550,34))
 assert(m.edit(x+21,1,1550,34))
 step(2*rate,rate)
 assert(m.waterDepth(x+22,0)>1&&wet(26)>15.5&&wet(38)<0,'inlet before tail')
 const front=Array.from({length:14},(_,i)=>wet(25+i))
 assert.equal(m.waterDepth(x+32,0),0,'roof above tunnel stays dry')
 step(9*rate,rate)
 assert(wet(38)>16.5&&Math.abs(wet(38)-wet(26))<.005)
 assert.equal(m.waterWork(),0)
 return front
}
const expected=channel(60)
for(const rate of [30,10,5]){
 const actual=channel(rate)
 actual.forEach((z,i)=>assert(Math.abs(z-expected[i])<.0001,'flow at '+rate+' Hz, column '+i+' '+z+' vs '+expected[i]))
}

// Exercise the real multi-buffer path. Stroke and camera share a snapped
// centre, then move across a seam, then invalidate with a non-local edit.
start()
const c=new Float32Array(m.memory.buffer,m.config(),256)
const ranges=new Int32Array(m.memory.buffer,m.batches(),12)
const outer=new Int32Array(m.memory.buffer,m.terrainBands(),4)
let frame=0
function render(east){
 c.set([east,-38,39,++frame/60,0,-1,1.19,1,0,0,0,.707107,.707107,0,.707107,-.707107,0])
 c[20]=c[128]=c[131]=1;c[21]=17
 m.riverView(east,-38,2100)
 m.flowStep(1/60)
 m.render(1280,720,2,0)
 assert(ranges[2]>=0&&ranges[3]>0&&m.waveVertices()>0)
 let end=ranges[2]+ranges[3]
 for(const i of [0,2])if(outer[i]>=0){
  assert.equal(outer[i],end)
  assert(outer[i+1]>0&&outer[i+1]%3===0)
  end+=outer[i+1]
 }
 assert(end<=m.stillEnd())
}
render(x+20)
assert(outer[0]>0&&outer[2]>0)
for(let i=0;i<6;i++){
 assert(m.edit(x+19,0,0,25))
 render(x+20)
 assert.deepEqual([...outer],[-1,0,-1,0],'near dig retains the horizon')
}
assert(m.soilChange(x+19,0)<-6)
render(x+50)
assert(outer[0]>0&&outer[2]<0,'only the first border moved')
render(x+148)
assert(outer[0]>0&&outer[2]>0,'both borders moved')
assert(m.edit(x+820,0,0,23))
render(x+148)
assert(outer[2]>0,'distant stroke redraws the outer terrain')
start()
render(x+48)
assert(outer[2]>0&&m.soilChange(x+19,0)===0,'world change')
console.log('River into tunnel at 5–60 Hz, dry roof, rest, retained terrain and seam invalidation passed')

// The outside world should stay asleep on a cut deep in a tunnel.
// Break through to daylight and face it. The very first frame needs
// both the new tunnel and the whole landscape beyond the opening.
start()
const a=-131072+23,b=156,z=m.footing(a,b,36)
function tunnel(up=false){
 c.set([a,b,1.65,++frame/60,0,-1,1.19,0,-1,0,0,0,1,1,0,0,0])
 if(up)c.set([-.98,0,.199,.199,0,.98],10)
 c[21]=z
 m.riverView(a,b,2100)
 m.flowStep(1/60)
 m.render(1280,720,2,0)
}
tunnel();tunnel();tunnel()
assert(m.interiorPass())
assert(m.edit(a+4,b,3444,33))
tunnel()
assert(m.interiorPass()&&ranges[2]<0&&outer[0]<0&&outer[2]<0,'blind cut retains hidden exterior')
assert(ranges[4]>=0&&ranges[5]>0,'rebuild the cut itself')
const top=m.elevation(a+4,b)
for(let t=33;t<=top+5;t+=2)m.edit(a+4,b,100*t,34)
assert(m.shaftAt(a+3.5,b-.5))
tunnel(true)
assert(!m.interiorPass()&&ranges[2]>=0&&ranges[3]>0&&outer[0]>=0&&outer[2]>=0,'first frame at an open shaft')
console.log('Sealed excavation and immediate daylight after breaking through passed')
