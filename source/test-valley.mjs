// Exercise both page sizes, including overlapping pages at the densest
// parts of the survey. No raster water proxy is used in this check.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {gunzipSync} from 'node:zlib'
const code=read('public/chart.js','utf8')
const chart=Function('document',code.replace('return {load,attach,','return {setup(v){lines=v;buildBins()},page,heads,refs,get bends(){return bends},load,attach,')+'\nreturn earthChart')({addEventListener(){}})
const data=gunzipSync(read('public/drainage.bin'))
const [n,slots,refs]=new Uint32Array(data.buffer,data.byteOffset,3)
const lines=new Int32Array(data.buffer,data.byteOffset+16,n*5)
const water=(data.length-16-n*20-slots*12-refs*4)/4
chart.setup(lines)
assert(water>262144&&water<=262144+32768)
let rounded=0
for(let i=0;i<water;i++){
 const code=lines[i*5+4]
 assert((code&2047)>0)
 assert.equal(chart.bends[i],code>>>11)
 if(chart.bends[i])rounded++
}
assert(rounded>100000)
const target=chart.stops.find(stop=>stop[0]==='Ridge bend')
assert(target)
for(const unit of [512,6144]){
 const pitch=unit*64,focus=[588311,574255]
 let rows=0
 for(const dx of [-1,0,1])for(const dy of [-1,0,1]){
  const a=Math.round(focus[0]/pitch)*pitch+dx*pitch,b=Math.round(focus[1]/pitch)*pitch+dy*pitch
  rows=Math.max(rows,chart.page(a,b,unit))
  const id=Math.floor((focus[0]-a)/unit)+256+512*(Math.floor((focus[1]-b)/unit)+256)
  const node=chart.heads[id],end=node&524287
  const joins=[]
  for(let j=end-(node>>>19);j<end;j++){
   const ref=chart.refs[j],i=(ref&262143)+((ref>>>30)<<18)
   assert(i<water)
   const k=i*5
   assert.equal((ref>>>18)&2047,lines[k+4]&2047)
   if([0,2].some(d=>lines[k+d]===focus[0]&&lines[k+d+1]===focus[1]))joins.push(i)
  }
  assert.equal(joins.length,2)
 }
 const heat=new Map()
 for(let j=0;j<water;j++){
  const i=Math.round(lines[j*5]/pitch),k=Math.round(lines[j*5+1]/pitch),key=i+4096*k
  if(!heat.has(key))heat.set(key,[i*pitch,k*pitch,0])
  heat.get(key)[2]++
 }
 for(const [x,y] of [...heat.values()].sort((a,b)=>b[2]-a[2]).slice(0,24))rows=Math.max(rows,chart.page(x,y,unit))
 assert(rows<512)
 console.log(unit,'metres per cell, max rows',rows,'of 512')
}
console.log(water,'records',rounded,'curved reaches')
