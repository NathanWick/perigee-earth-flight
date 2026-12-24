// Mountains and rivers under both land recipes (source/landform.h).
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {m} from './earth-fixture.mjs'
import {readFileSync as read} from 'node:fs'

// Every world made before the second recipe stands on the first one. If this
// changes, builds in saved worlds end up under or above their ground.
function print(){
 const hash=createHash('sha1');let s=1
 const r=()=>(s=Math.imul(s,48271)%2147483647,(s>>>0)/4294967296)
 for(let i=0;i<20000;i++){
  const k=[6000,30000,2e6,2e7][i&3],x=(r()-.5)*2*k,y=(r()-.5)*(k>1e7?1.2e7:2*k)
  hash.update(Buffer.from(new Float32Array([m.elevation(x,y),m.waterDepth(x,y),m.shoreDistance(x,y)]).buffer))
 }
 return hash.digest('hex')
}
const probes=[[470234,902396],[2049083,1319462],[13745757,2276811],[18461895,-591768]]
// How many river stations stand above the land on both sides, and by how much
// the gorge country is steeper than 60 degrees.
function measure(){
 let stations=0,raised=0
 for(const [x,y] of probes){
  const n=m.streamLines(x,y,3600,3600)
  const row=new Float32Array(m.memory.buffer,m.streamPort(),24*n).slice(),wide=new Float32Array(m.memory.buffer,m.streamWidths(),9*n).slice()
  for(let i=0;i<n;i++){
   let head=Infinity
   for(let p=1;p<8;p++){
    const a=24*i+2*p,X=row[a],Y=row[a+1],u=row[a+2]-row[a-2],v=row[a+3]-row[a-1],l=Math.hypot(u,v)
    if(!l)continue
    const z=m.terrainLevel(X,Y),out=wide[9*i+p]+45
    assert(m.waterDepth(X,Y)>.05,'dry river at '+[X,Y]);assert(z<=head+.06,'uphill river at '+[X,Y]);head=z
    stations++
    if([-1,1].every(k=>m.elevation(X+k*out*v/l,Y-k*out*u/l)<z-1))raised++
   }
  }
 }
 let steep=0,count=0,needles=0
 for(let y=2000;y<5200;y+=20)for(let x=-1500;x<1500;x+=20){
  const z=m.elevation(x,y),e=m.elevation(x+8,y),n=m.elevation(x,y+8);count++
  if(Math.hypot(e-z,n-z)/8>1.73)steep++
  if([[24,0],[-24,0],[0,24],[0,-24]].every(([a,b])=>m.elevation(x+a,y+b)<z-20))needles++
 }
 return {stations,raised:raised/stations,steep:steep/count,needles}
}
const first=print()
assert.equal(first,'de39dfd8978498ea2e4268ed6fc9b0c5c9b4e269','the land of existing worlds changed')
const old=measure()
const water=[];for(let y=1900;y<5300;y+=37)for(let x=-1700;x<1700;x+=37)water.push(m.shoreDistance(x,y)<0?m.terrainLevel(x,y):null)
const village=[];for(let a=0;a<6.28;a+=.2)for(const r of [0,30,66])village.push(m.elevation(r*Math.cos(a),r*Math.sin(a)))

m.worldLand(1);m.prepare();m.bake()
const now=measure()
console.log('before',old,'\nafter',now)
assert(now.stations>1000&&now.raised<.01&&now.raised<old.raised/5,'rivers on raised banks')
assert(now.steep<.08&&now.steep<old.steep/4,'spiky gorge')
assert(now.needles*20<old.needles,'needles '+now.needles)
// The reserve's water keeps its place and level, so dams and gauges agree.
let i=0,wet=0
for(let y=1900;y<5300;y+=37)for(let x=-1700;x<1700;x+=37){
 const level=water[i++];assert.equal(m.shoreDistance(x,y)<0,level!=null)
 if(level!=null){wet++;assert(Math.abs(m.terrainLevel(x,y)-level)<.1,'reserve water moved at '+[x,y])}
}
assert(wet>50)
i=0;for(let a=0;a<6.28;a+=.2)for(const r of [0,30,66])assert(Math.abs(m.elevation(r*Math.cos(a),r*Math.sin(a))-village[i++])<.05,'village floor')
const second=print()
assert.notEqual(second,first)
// Back again gives the first land, not a mixture from a cache.
m.worldLand(0);m.prepare();m.bake()
assert.equal(print(),first)

// Which worlds and rooms get it.
const boot=read('public/boot.js','utf8'),line=boot.match(/const landOf=.*/)[0]
const landOf=(saved,room)=>Function('globalThis',line+';return landOf')({worldVault:{getItem:k=>k==='perigee.land'?saved:null}})(room)
const key=c=>'0'.repeat(12)+c+'0'.repeat(19)
assert.equal(landOf(null),false);assert.equal(landOf('1'),true)
for(const c of '489a')assert.equal(landOf('1',key(c)),false)
for(const c of 'bc')assert.equal(landOf(null,key(c)),true)
console.log('Natural land, unchanged old worlds and room keys passed')
