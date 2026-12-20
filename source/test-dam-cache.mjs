// A cache hit must leave the same solid wall, wet footprint and downstream
// bed as rebuilding at the identical time. Check real WebGL input geometry.
import assert from 'node:assert/strict'
import {m} from './earth-fixture.mjs'
const config=new Float32Array(m.memory.buffer,m.config(),256)
const ranges=new Int32Array(m.memory.buffer,m.batches(),12)
const x=-3600
m.worldStreams(1)
m.liveFlow(1)
let frame=0
function draw(){
 m.prepareFrame(880,512,2,0)
 const end=m.visualPass(9)
 const waveCount=m.waveVertices()
 assert(waveCount>0&&ranges[2]>=0&&ranges[3]>0)
 function mesh(first,count){
  const data=new Uint32Array(m.memory.buffer,m.geometry()+first*16,count*4).slice()
  // Base paint updates on a different cadence from depth and wet coverage.
  for(let i=3;i<data.length;i+=4)data[i]>>>=24
  return data
 }
 return [mesh(ranges[2],ranges[3]),mesh(end-waveCount,waveCount)]
}
function check(stage,east=0){
 config.set([x+east,-38,38,++frame,0,-1,1.19,1,0,0,0,.707107,.707107,0,.707107,-.707107,0])
 config[20]=config[128]=config[131]=1
 config[21]=17
 const warm=draw()
 // Invalidate every terrain cache without advancing physics or changing
 // any survey parameters between renders.
 m.tuneEarth(1,0,0,0)
 m.tuneEarth(0,0,0,0)
 const cold=draw()
 for(const [i,name] of ['bed','water'].entries()){
  assert.equal(warm[i].length,cold[i].length,stage+' '+name+' coverage')
  const index=warm[i].findIndex((v,k)=>v!==cold[i][k])
  assert.equal(index,-1,stage+' '+name+' first difference at '+index)
 }
}
function advance(n){for(let i=0;i<n;i++)m.flowStep(.25)}
function raise(offset){for(let i=0;i<16;i++)assert(m.edit(x+offset,0,0,22))}
check('before')
for(let u=-24;u<=24;u+=8)raise(u)
advance(4)
check('closed')
const area=m.lakeArea(x,0)
for(let j=0;j<4;j++){
 assert(m.edit(x-j,0,0,22))
 advance(2)
 check('restack '+j)
}
assert.equal(m.lakeArea(x,0),area)
advance(140)
assert(m.waterDepth(x,16)>6&&m.waterDepth(x-10,-15)<.05)
check('moving bank',14)
for(let k=0;k<26;k++)m.edit(x,0,0,25)
advance(8)
check('breach')
advance(160)
check('recovery',-15)
m.resetWorld()
check('new world')
console.log('Dam edits, moving shore, breach and recovery agree with uncached water and bed meshes')
