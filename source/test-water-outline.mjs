// A curved trench off Ember Canyon. Walk a wet/dry quad's perimeter
// instead of cutting across its arbitrary diagonal. View the same
// authoritative water at two heights without advancing it.
import assert from 'node:assert/strict'
import {m} from './earth-fixture.mjs'
m.worldStreams(1);m.liveFlow(1)
const c=new Float32Array(m.memory.buffer,m.config(),256)
function center(i){return [-3583+i,Math.round(.7*i+3*Math.sin(i*.28))]}
for(let i=30;i>=0;i--)m.edit(...center(i),1410,29)
for(let i=0;i<350;i++)m.flowStep(.1)
const depths=()=>Array.from({length:31},(_,i)=>m.waterDepth(...center(i)))
const before=depths()
assert(before.filter(x=>x>.05).length>12)
function sample(h){
 c.set([-3570,9,h,1,0,-1,1.23,1,0,0,0,1,0,0,0,-1,0]);c[20]=c[128]=1;c[21]=17
 const start=m.prepareFrame(880,512,2,0)
 const t=performance.now(),end=m.visualPass(9)
 return {ms:performance.now()-t,start,end}
}
for(const height of [4.72,17.72]){
 const {start,end}=sample(height)
 const data=new Float32Array(m.memory.buffer,m.geometry(),end*4)
 const bytes=new Uint8Array(data.buffer,data.byteOffset,data.byteLength)
 let shoreline=0,diagonal=0
 for(let i=start;i<end;i++){
  const material=bytes[i*16+15]
  if(material<10||material>50)continue
  const x=data[4*i],y=data[4*i+1]
  if(Math.abs(x)>14||Math.abs(y)>13)continue
  const a=Math.abs(x-Math.round(x)),b=Math.abs(y-Math.round(y))
  if(Math.max(a,b)>.001)shoreline++
  if(Math.min(a,b)>.001)diagonal++
 }
 console.log({height,shoreline,diagonal,vertices:end-start})
 assert(shoreline>20)
 assert.equal(diagonal,0,'extra corners along the interior diagonal of a cell')
}
if(process.argv.includes('--bench')){
 const times=Array.from({length:110},()=>sample(17.72).ms).slice(10).sort((a,b)=>a-b)
 console.log({median:times[50],p95:times[95]})
}
assert.deepEqual(depths(),before,'view changes must preserve simulated water')
