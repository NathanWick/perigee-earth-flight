// Test the real drainage network across widely separated climates. World
// coordinates here are probes, never inputs to the river generator.
import {m} from './earth-fixture.mjs'
import assert from 'node:assert/strict'
function survey(x,y){
 const n=m.streamLines(x,y,6400,6400)
 return Array.from({length:n},(_,j)=>Array.from(new Float32Array(m.memory.buffer,m.streamPort()+96*j,24)))
}
const sites=[[21650381, 2606138], [13745757, 2276811], [5530535, -6219762], [15128186, 2555381], [18309727, -248835], [12242051, -6569939], [467240, 901933], [12285551, 912070], [12618074, -3710100], [2049083, 1319462], [21699583, -1773855], [20097004, -1361574], [3866508, -3559946], [10454045, -2505254], [3922740, -9213855], [3697515, 1226065]]
let total=0,junctions=0,lakes=0
const before=survey(...sites[0])
for(const xy of sites){
 const rows=survey(...xy)
 const widths=new Float32Array(m.memory.buffer,m.streamWidths(),rows.length*9)
 for(let i=0;i<rows.length;i++){
  const r=rows[i],w=widths.subarray(i*9,i*9+9),peak=Math.max(...w),k=w.indexOf(peak)*2
  if(peak<Math.max(r[18],r[19])+22||!k||k===16)continue
  const dx=r[k+2]-r[k-2],dy=r[k+3]-r[k-1],scale=peak*.55/Math.hypot(dx,dy)
  for(const side of [-scale,scale])assert(m.waterDepth(r[k]+side*dy,r[k+1]-side*dx)>.05,"Dry river pool "+[r[k],r[k+1]])
  lakes++
 }
 const branches=rows.filter(l=>l[23]>=2)
 assert(branches.length,'No confluence at '+xy)
 total+=rows.length;junctions+=branches.length
 for(const row of rows){
  assert(row[20]>row[21]&&row[22]>=4)
  let head=Infinity
  for(let k=0;k<=16;k+=2){
   const x=row[k],y=row[k+1],h=m.terrainLevel(x,y)
   assert(m.waterDepth(x,y)>.05,'Disconnected bank '+[x,y])
   assert(h<=head+.06,'Uphill stream '+[x,y,h,head])
   head=h
  }
 }
}
assert(lakes>0);console.log(lakes,"broad river pools wet on both sides")
// Force every relevant cache page to be re-used elsewhere.
survey(sites[0][0]-65536,sites[0][1]+65536)
assert.deepEqual(survey(...sites[0]),before)
console.log(total,'downhill reaches and',junctions,'confluences across',sites.length,'regions')
// The old terrain is still available when an earlier world is loaded.
m.worldStreams(0)
assert.equal(m.streamLines(...sites[6],6400,6400),0)
const old=m.terrainLevel(470234,902396)
assert.equal(m.waterDepth(470234,902396),0)
m.worldStreams(1)
assert.notEqual(m.terrainLevel(470234,902396),old)

const list=survey(...sites[6])
let a=list.find(a=>Math.round(a[8])===470234)
let b=list.find(l=>l[0]===a[16]&&l[1]===a[17])
const [x,y]=a.slice(8,10),mag=Math.hypot(a[10]-a[6],a[11]-a[7]),u=(a[10]-a[6])/mag,v=(a[11]-a[7])/mag
const d=t=>m.waterDepth(x+t*u,y+t*v)
let edits=[]
const add=()=>{for(let i=-20;i<=20;i+=5)for(let j=0;j<9;j++){let op=[Math.round(x+i*v),Math.round(y-i*u),0,21];m.edit(...op);edits.push(op)}}
const tick=t=>{for(let i=0;i<t*4;i++)m.flowStep(.25)}
const report=()=>[m.riverStatus(x,y),m.riverGauge(x,y),d(-23),d(23),m.waterDepth(b[4],b[5]),m.riverLoss(b[4],b[5]),m.waterWork(),m.riverRoutes(),m.waterTravel()]
const save=()=>Array.from({length:8},(_,i)=>new Uint8Array(m.memory.buffer,m.waterPort(),m.saveWater(i)*32).slice())
function restore(data){
 m.liveFlow(0);m.resetWorld();m.seedVillage()
 for(const op of edits)m.edit(...op)
 m.liveFlow(1)
 for(const [i,a] of data.entries()){
  new Uint8Array(m.memory.buffer,m.waterPort(),a.length).set(a)
  if(!m.loadWater(i,a.length/32))throw Error('water '+i)
 }
 m.loadWater(8,0)
}
m.liveFlow(1)
const initial=report()
add()
tick(30)
const full=report(),saved=save()
assert(full[0]===3&&full[1]>2&&full[2]>initial[2]+1&&full[3]<.01)
assert(full[7]>1&&full[8]>1000)
assert(saved[4].length)
restore(saved)
report().forEach((v,i)=>assert(Math.abs(v-full[i])<.01,'resumed gauge '+i))
tick(15)
assert(m.waterDepth(b[4],b[5])<.01&&m.riverLoss(b[4],b[5])>.99)
tick(75)
assert.equal(m.riverStatus(x,y),4)
assert(d(23)>2,'spill must return downstream')
tick(80)
assert.equal(m.riverRoutes(),0)
assert.equal(m.waterWork(),0)
assert.equal(m.waterDepth(b[4],b[5]),initial[4])
console.log('New tributary dam, saved reservoir, downstream gap, overflow and recovery passed')
