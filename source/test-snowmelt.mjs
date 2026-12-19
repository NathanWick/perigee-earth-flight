import {readFileSync as read} from 'node:fs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
const m=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
const mono=(name,mode='L')=>execFileSync('python3',['-c','from PIL import Image;import sys;sys.stdout.buffer.write(Image.open("public/"+sys.argv[1]).convert(sys.argv[2]).tobytes())',name,mode],{maxBuffer:12e6})
const coast=Buffer.concat(['earth-land.png','basin-land.png'].map(name=>mono(name)))
const islands=mono('islands.png'),rivers=mono('waterways.png')
new Uint8Array(m.memory.buffer,m.coast(),coast.length).set(coast)
m.enableCoast();m.prepare()
import {gunzipSync} from 'node:zlib'
new Uint8Array(m.memory.buffer,m.islands(),islands.length).set(islands)
const net=gunzipSync(read('public/drainage.bin'))
new Uint8Array(m.memory.buffer,m.lineIndex(),net.length).set(net)
const dem=mono("district.png","RGB").filter((v,i)=>i%3===0)
new Uint8Array(m.memory.buffer,m.cityDEM(),dem.length).set(dem)
const grid=mono('watershed.png','RGB').filter((v,i)=>i%3!==0)
new Uint8Array(m.memory.buffer,m.climateGrid(),grid.length).set(grid)
assert(m.openChart(net.length))
m.bake();m.seedVillage()
const sc=Math.PI*6371000/180
const lines=new Int32Array(net.buffer,net.byteOffset+16,net.readUInt32LE(0)*5)
const nodes=JSON.parse(read('source/melt.json'))
const end=(net.length-16-lines.byteLength-net.readUInt32LE(4)*12-net.readUInt32LE(8)*4)/4
const profiles=new Int16Array(net.buffer,net.byteOffset+net.length-4*end,end*2)
const decode=n=>n<0?-n/3:n/16
let total=0,miss=0,rise=0,err=0
for(const [name,lat,lon,h] of JSON.parse(read('source/peaks.json'))){
 const x=(lon+111.7462)*sc*Math.cos(33.31*Math.PI/180),y=(lat-33.31)*sc
 assert(Math.abs(m.terrainLevel(x,y)-h)<1,name+' '+m.terrainLevel(x,y))
 assert(m.soilAt(x,y)===1&&m.waterDepth(x,y)===0)
 m.approachRows(64,65,x,y,0,0,1,0,128,64,65)
 const a=new Uint16Array(m.memory.buffer,m.approachHeights(),128*128)[64*129]
 assert(Math.abs((a>61440?a-61440+5632:a/8-2048)-h)<1)
 const [,start,n]=nodes.find(r=>r[0]===name)
 let last=Infinity
 for(let i=start;i<start+n;i++){
  const [u,v,w,t]=lines.subarray(5*i,5*i+4)
  const h0=decode(profiles[i*2]),h1=decode(profiles[i*2+1])
  assert(h1<=h0)
  if(i!==start){
   assert.equal(h0,decode(profiles[i*2-1]))
   assert.equal(u,lines[5*i-3]);assert.equal(v,lines[5*i-2])
  }
  if(i===start+n-1){
   let joined=false
   for(let j=0;j<nodes[0][1];j++)for(let b=0;b<2;b++)
    if(lines[j*5+b*2]===w&&lines[j*5+b*2+1]===t&&decode(profiles[j*2+b])===h1)joined=true
   assert(joined,name+' outlet')
  }
  for(let j=0;j<=20;j++){
   let q=j/20,px=u+(w-u)*q,py=v+(t-v)*q
   const z=m.terrainLevel(px,py),diff=Math.abs(z-(h0+q*(h1-h0)))
   if(z-last>rise+.01||diff>err+1)console.log(name,i,j,z,last,diff)
   rise=Math.max(rise,z-last);err=Math.max(err,diff);last=z
   total++;if(m.waterDepth(px,py)<=0)miss++
  }
 }
}
console.log(nodes.length,'summits and handoffs',total,'samples',miss,'dry',rise,'rise',err,'deviation')
assert.equal(miss,0)
assert(rise<1)
