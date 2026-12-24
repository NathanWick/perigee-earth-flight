// A flood's damp ground carries its own dates, and a save holds eight metres in
// a few rows. Older saves with a row for every metre still open, and what they
// held is all there.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {m} from './earth-fixture.mjs'
const vault=Function(readFileSync('public/world-vault.js','utf8')+';return openWorldVault({})')()
m.worldStreams(1);m.liveFlow(1);m.datedFloods(1)
const reset=()=>m.clearFlood()
const run=s=>{for(let i=0;i<s*4;i++)m.flowStep(.25)}
const save=()=>Array.from({length:8},(_,k)=>new Uint8Array(m.memory.buffer,m.waterPort(),m.saveWater(k)*32).slice())
const put=(k,block)=>{new Uint8Array(m.memory.buffer,m.waterPort(),block.length).set(block);return m.loadWater(k,block.length/32)}
function open(pages){
 const water=vault.unpack(vault.portable({name:'Flood',entries:{},water:pages})).water
 assert.deepEqual(water,pages,'a world file carries the water as it is')
 reset();water.forEach((block,k)=>assert(put(k,block),'block '+k));assert(m.loadWater(8,0))
}
const R=230
function look(x,y){
 const water=[],damp=[]
 for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){water.push(m.floodAt(x+i,y+j));damp.push(m.floodSoil(x+i,y+j))}
 return {water,damp}
}
const sum=a=>a.reduce((n,v)=>n+v,0),size=p=>(p[6].length+p[7].length)/1024
const moved=(a,b)=>sum(a.map((v,i)=>Math.abs(v-b[i])))/Math.max(1,sum(a))
// The rows that older builds wrote: x, y, depth, flow, lake, age, damp.
function before340(pages,x,y,{water,damp},age=0){
 const rows=[]
 water.forEach((d,n)=>{
  const wet=damp[n]*.015
  if(d>0||wet>0)rows.push([x-R+n%(2*R+1),y-R+Math.floor(n/(2*R+1)),d,0,0,0,-age,wet])
 })
 const page=new Uint8Array(rows.length*32),ints=new Int32Array(page.buffer),floats=new Float32Array(page.buffer)
 rows.forEach((r,j)=>r.forEach((v,i)=>{(i<2?ints:floats)[j*8+i]=v}))
 return pages.map((p,k)=>k===6?page:p)
}

const x=-130,y=67
reset();for(let i=0;i<4;i++)assert(m.pourWater(x+i*20,y,3000));run(120)
{
 const seen=look(x,y),volume=m.floodVolume(),pages=save(),old=before340(pages,x,y,seen)
 assert(sum(seen.water)>.999*volume,'all of it is in view of this test')
 assert(size(pages)<size(old)/10,size(old)+' '+size(pages))
 open(pages)
 const mine=look(x,y)
 assert(Math.abs(m.floodVolume()-volume)<.01&&moved(seen.water,mine.water)<.002,'moving water: '+moved(seen.water,mine.water))
 open(old)
 assert(Math.abs(m.floodVolume()-volume)<.01&&moved(seen.water,look(x,y).water)<1e-6,'an old save opens with every litre in place')
 assert(size(save())<size(old)/10,'and is small the next time it is saved')
 console.log('12,000 m³ on the move:',size(old).toFixed(0),'KB in an old save,',size(pages).toFixed(0),'KB now')
}
run(780)
{
 const seen=look(x,y),pages=save(),old=before340(pages,x,y,seen),wet=seen.damp.filter(v=>v>0).length
 assert(m.floodVolume()<120&&wet>10000) // Some lies on paving in the village.
 assert(size(pages)<size(old)/40,'damp ground: '+size(old)+' '+size(pages))
 open(old)
 const mine=look(x,y).damp
 assert(mine.every((v,i)=>(v>0)===(seen.damp[i]>0)),'an old save keeps the same metres damp')
 console.log('Its damp ground:',size(old).toFixed(0),'KB in an old save,',size(pages).toFixed(0),'KB now')
 // The same day, seen in quarter hours, in hours and in one go.
 const days=[900,3600,43200].map(part=>{
  open(pages)
  const at=[]
  for(let t=part;t<=172800;t+=part){m.ageFloodSoil(part);if(t%43200===0)at.push(look(x,y).damp)}
  return at
 })
 for(const other of days.slice(1))for(const [k,at] of days[0].entries())
  assert(at.every((v,i)=>Math.abs(v-other[k][i])<1e-3),'watched and skipped ground is equally damp')
 assert(sum(days[0][3])===0,'and at the end nothing is left of it')
}
// Until every page can read the new rows, a world is saved in the old ones. They
// carry the same flood, and nothing drifts from one save to the next.
reset();for(let i=0;i<4;i++)assert(m.pourWater(x+i*20,y,3000));run(180)
{
 const seen=look(x,y),volume=m.floodVolume(),fresh=save()
 m.datedFloods(0)
 const old=save(),kinds=new Float32Array(old[6].buffer)
 assert(kinds.every((v,i)=>i%8!==2||v>=0)&&size(old)>5*size(fresh),'a row for each metre')
 for(const pages of [old,fresh,old]){
  open(pages);open(save())
  const mine=look(x,y),shift=mine.damp.map((v,i)=>Math.abs(v-seen.damp[i])).reduce((a,b)=>Math.max(a,b))
  assert(Math.abs(m.floodVolume()-volume)<.01&&moved(seen.water,mine.water)<.002)
  assert(shift<.002&&mine.damp.every((v,i)=>(v>0)===(seen.damp[i]>0)),'as damp as before: '+shift)
 }
 m.datedFloods(1)
}
// A lake that a flood reached is level: its head and its volume say it all.
reset();assert(m.edit(400,138,14,44)&&m.pourWater(400,138,3000));run(600);m.ageFloodSoil(172800);run(60)
{
 const seen=look(400,138),volume=m.floodVolume(),pages=save()
 assert(volume>250&&size(pages)<6,'a pond in a crater takes '+size(pages)+' KB')
 reset();pages.forEach((p,k)=>assert(put(k,p)));m.loadWater(8,0)
 assert(Math.abs(m.floodVolume()-volume)<.01&&moved(seen.water,look(400,138).water)<.001)
 run(600);assert(Math.abs(m.floodVolume()-volume)<.02*volume,'and it stays a pond')
 // A damaged record is refused, whatever is wrong with it.
 const broken=[p=>p.subarray(0,32),p=>p.subarray(0,64),(p,f)=>{f[2]=-9},(p,f)=>{f[2]=NaN},(p,f)=>{f[11]=NaN},(p,f)=>{f[19]=-5},(p,f,i)=>{i[0]=3},(p,f,i)=>{i[0]=2e9}]
 for(const [n,spoil] of broken.entries()){
  const copy=pages[6].slice(),page=spoil(copy,new Float32Array(copy.buffer),new Int32Array(copy.buffer))||copy
  reset();assert(put(0,pages[0]));assert.equal(put(6,page),0,'damage '+n)
 }
}
console.log('Floods by date: old saves, small saves, skipped days and damaged records passed')
