// Run the surface beam's narrowest stroke over an uneven pond and trench.
// Use real render passes at eye level and through both aerial ring changes.
import assert from 'node:assert/strict'
import {m} from './earth-fixture.mjs'
const x=400,y=138,c=new Float32Array(m.memory.buffer,m.config(),256)
const batch=new Int32Array(m.memory.buffer,m.batches(),12)
const journal=[]
m.worldStreams(1)
m.liveFlow(1)
for(let i=-8;i<=16;i++)for(let j=-3;j<=3;j++){
 const bed=i<=0?3+((i+8)*17+j*11)%5*.37:Math.abs(j)<=1?4+((i+5)*7+j*3)%4*.22:Infinity
 const op=[x+i,y+j,-100001,23]
 for(let k=0;k<10&&m.terrainLevel(x+i,y+j)>bed;k++){
  assert(m.edit(...op))
  journal.push(op)
 }
}
assert.equal(m.waterDepth(x+6,y),0)
assert(m.pourWater(x-4,y,180))
for(let i=0;i<300;i++)m.flowStep(.25)
const stage=m.terrainLevel(x+6,y)
assert(stage>4.8&&stage<5.1)
const close=(a,b,e=.01)=>assert(Math.abs(a-b)<e,'expected '+b+' got '+a)
function checkBank(){
 for(const side of [-1,1]){
  const line=m.terrainLevel(x+6,y+side)
  assert(m.waterDepth(x+6,y+side*1.125)>.2)
  close(m.terrainLevel(x+6,y+side*1.125),line)
  assert.equal(m.waterDepth(x+6,y+side*1.5),0,'dry bank pulled up the water surface')
 }
}
function overhead(h){
 c.set([x+6,y,h,c[3]+1,0,-1,1.235,1,0,0,0,1,0,0,0,-1,0])
 c[20]=c[128]=c[131]=1
 c[21]=6
 const start=m.prepareFrame(880,512,h>=210?4:2,0)
 const near=h<145,end=near?m.visualPass(9):batch[2]+batch[3]
 const data=new Float32Array(m.memory.buffer,m.geometry(),end*4)
 const rgba=new Uint32Array(data.buffer,data.byteOffset,data.length)
 const samples=new Set()
 for(let i=4*(near?start:batch[2]);i<data.length;i+=4){
  const tag=rgba[i+3]>>>24
  if(near&&(tag<10||tag>50))continue
  const u=Math.round(data[i]),v=Math.round(data[i+1])
  if(Math.abs(u)>3||Math.abs(v)>1||Math.abs(u-data[i])>.001||Math.abs(v-data[i+1])>.001)continue
  const expected=m.terrainLevel(x+6+u,y+v)
  close(h+6-data[i+2],expected,near?.09:.003)
  samples.add(u+','+v)
 }
 assert.equal(samples.size,21,'missing wet column at height '+h)
}
checkBank()
for(const h of [6,38,125,170,300,340,395,650,690,4])overhead(h)
close(m.floodVolume(),180)
const saved=Array.from({length:8},(_,i)=>new Uint8Array(m.memory.buffer,m.waterPort(),m.saveWater(i)*32).slice())
m.liveFlow(0)
m.clearFlood()
m.resetWorld()
for(const op of journal)assert(m.edit(...op))
m.liveFlow(1)
for(const [i,rows] of saved.entries()){
 new Uint8Array(m.memory.buffer,m.waterPort(),rows.length).set(rows)
 assert(m.loadWater(i,rows.length/32))
}
assert(m.loadWater(8,0))
checkBank()
overhead(650)
overhead(6)
close(m.terrainLevel(x+6,y),stage)
close(m.floodVolume(),180)
console.log('Laser trench, shoreline interpolation, aerial mesh and saved inventory passed',stage)
