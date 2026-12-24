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
const stops=Function('return '+read("public/chart.js","utf8").match(/const stops=(.*)/)[1])()
for(const [name,x,y] of stops.slice(2,9)){
 const d=m.channelDistance(x,y)
 console.log(name,d,m.waterDepth(x,y))
 assert(d<0&&m.waterDepth(x,y)>0)
}
console.log('South Mountain',m.terrainLevel(-29504,2496),'Village',m.solidAt(0,25,6))
assert(m.terrainLevel(-29504,2496)>340)
assert.equal(m.solidAt(0,25,6),3)
let roads=0
for(let x=-38000;x<5000;x+=3)if(m.roadDistance(x,14100)<0)roads++
assert(roads>100)
for(const [x0,type] of [[-98304,2],[-131072,1]])for(const lane of [0,1])for(const sign of [1,-1]){
 let z
 for(let j=0;j<=8448;j++){
  const y=sign===1?j/2:4224-j/2,x=m.tubePath(x0,y,lane)
  assert.equal(m.tube(x,y),type,x+" "+y)
  const h=m.footing(x,y,(z??m.terrainLevel(x0,sign===1?-.1:4224.1))+.8)
  assert(m.ceiling(x,y,h)-h>=3.49)
  if(j)assert(Math.abs(z-h)<.15,[x0,sign,lane,y,z,h].join(','))
  if(j===1408&&sign===1){
   if(lane===0)globalThis.upper=h
   else{
    assert(globalThis.upper-h>15)
    assert(m.solidAt(Math.floor(x),Math.floor(y),Math.floor(globalThis.upper-3)))
    assert.equal(m.solidAt(Math.floor(x),Math.floor(y),Math.floor(h+1)),0)
   }
  }
  z=h
 }
}
console.log('Road samples',roads,'Both cave paths in both directions on two sites')

const conf=new Float32Array(m.memory.buffer,m.config(),256)
let natural=0
for(let i=-16;i<-6;i++)for(let j=-6;j<=6;j++){
 if(!m.caveMouth(i,j)||i===-8&&!j)continue
 const [x,y]=conf.slice(162,164)
 let z=m.terrainLevel(x,y-8)
 for(let d=-7.75;d<=90;d+=.25){
  const a=m.tubePath(x,y+d,0),h=m.footing(a,y+d,z+1)
  assert(Math.abs(h-z)<.24,[x,y,d,h,z].join(','))
  assert(m.ceiling(a,y+d,h)>h+2)
  z=h
 }
 natural++
}
assert(natural>0)
console.log(natural,'separate dry hillside entrances tested, plus stacked tunnels')

// A natural skylight and a thin, still intact cap, with real geography
// loaded. Excavate without changing either of the underlying branches.
const sx=-131052,sy=64,cap=m.terrainLevel(sx,sy)
let exposed=0
for(let y=2;y<4222;y+=2)if(m.rockCover(m.tubePath(-131072,y,0),y)<=0)exposed++
assert(exposed>0)
assert(m.rockCover(sx,sy)>1.4&&m.rockCover(sx,sy)<1.75)
// Cast a vertical ray just off the grid diagonal through the actual
// terrain triangles and the 1 m aperture mask submitted to the GPU.
// Both the software rasterizer and GLSL discard masked land pixels.
function skinAcrossShaft(){
 const config=new Float32Array(m.memory.buffer,m.config(),256)
 config.set([sx,sy,4,1,0,0,1.25,1,0,0,0,1,0,0,0,-1,0])
 config[20]=1;config[21]=cap;config[128]=1;config[131]=1
 m.render(300,200,2,0)
 const [start,count]=new Int32Array(m.memory.buffer,m.batches()+8,2)
 assert(start>=0&&count>0)
 const mask=new Uint8Array(m.memory.buffer,m.maskData(),512*512)
 if(mask[256+512*256]){
  // Require real geometry at the bottom of the opening.
  const [at,num]=new Int32Array(m.memory.buffer,m.batches()+16,2)
  assert(at>=0&&num>0)
  const rock=new Float32Array(m.memory.buffer,m.geometry()+16*at,num*4)
  let bed=false
  for(let k=0;k<rock.length;k+=4)if(Math.abs(rock[k])<.01&&Math.abs(rock[k+1])<.01&&Math.abs(rock[k+2]-(cap+4-floor))<.03)bed=true
  assert(bed,'No visible floor below the opening')
  return false
 }
 const g=new Float32Array(m.memory.buffer,m.geometry()+16*start,4*count)
 function edge(i,j){return (g[i]-.04)*(g[j+1]-.07)-(g[i+1]-.07)*(g[j]-.04)}
 for(let i=0;i<g.length;i+=12){
  const a=edge(i,i+4),b=edge(i+4,i+8),c=edge(i+8,i)
  if(Math.abs(a+b+c)>.00001&&(Math.min(a,b,c)>=0||Math.max(a,b,c)<=0))return true
 }
 return false
}
assert(skinAcrossShaft())
const floor=m.footing(sx,sy,cap-6)
assert(floor<cap-10&&m.covered(sx,sy,floor+1.7))
for(let i=0;i<4;i++){
 assert(m.edit(sx,sy,-35,32)>0)
 const z=m.terrainLevel(sx,sy)
 assert(Math.abs(cap-(i+1)*.35-z)<.002)
 assert.equal(m.footing(sx,sy,z+.05),z)
 assert(m.ceiling(sx,sy,z)>9000)
 assert.equal(m.footing(sx,sy,floor+.12),floor)
}
assert(m.edit(sx,sy,-35,32)>0)
assert.equal(m.footing(sx,sy,cap+.1),floor)
assert.equal(m.terrainLevel(sx,sy),floor)
assert(!m.covered(sx,sy,floor+1.7))
assert(!skinAcrossShaft())
assert(m.ceiling(sx,sy,floor)>9000)
assert.equal(m.solidAt(sx,sy,Math.floor(cap-4)),0)
for(let i=0;i<5;i++)assert(m.edit(sx,sy,35,32)>0)
assert(Math.abs(m.terrainLevel(sx,sy)-cap)<.001)
assert.equal(m.footing(sx,sy,floor+.05),floor)
assert(m.covered(sx,sy,floor+1.7))
assert(skinAcrossShaft())
console.log('Natural skylight, thin rock, excavation, footing, roof, weather cover and resealing passed')

// Search with the same world chart, cave survey and standing volumes as Travel.
{
 const lib=['physics','universe','chart','reserves'].map(n=>read('public/'+n+'.js','utf8')).join('\n')
 let seed=937
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 const {find,local,distance}=Function('m','random','const document={addEventListener(){}},handlers={},$=()=>document;'+lib+
   ';return {distance:earthChart.distance,find:earthScout(m,random),local:q=>[(q.lon-HOME_LON)*R*Math.cos(HOME_LAT),(q.lat-HOME_LAT)*R]}')(m,rand)
 for(const k of ['land','river','cave','lava','forest','mountain','desert','coast']){
  const spots=new Set(),recent=[]
  assert(distance({lat:0,lon:Math.PI-.01},{lat:0,lon:-Math.PI+.01})<130000)
  for(let i=0;i<24000&&spots.size<5;i++){
   const q=find(k,recent)
   if(!q)continue
   assert(distance(q)>=1200000&&recent.every(p=>distance(q,p)>=1200000),k)
   recent.push(q)
   const [x,y]=local(q),[px,py]=local(q.ship)
   assert(q.walk&&q.body===0&&m.waterDepth(x,y)<=.001&&m.soilAt(x,y)>.046)
   assert(m.clearSpan(px,py,q.yaw,0,110)&&!m.treeSpan(px,py,q.yaw))
   assert(m.waterDepth(px,py)<=.001)
   if(k==='river'){
    const a=x+Math.sin(q.yaw)*10,b=y+Math.cos(q.yaw)*10
    assert(m.channelDistance(a,b)<0&&m.waterDepth(a,b)>.2)
   }
   if(k==='cave'||k==='lava')assert.equal(m.tube(x,y+8),k==='cave'?1:2)
   if(k==='forest')assert(m.groveCount(x,y)>=7)
   if(k==='mountain')assert(m.terrainLevel(x,y)>=400)
   if(k==='desert')assert(m.dryness(x,y)>=.72)
   if(k==='coast')assert(m.soilAt(x,y)<.5)
   spots.add([Math.floor(x/1000),Math.floor(y/1000)].join(','))
  }
  assert.equal(spots.size,5,k)
 }
 console.log('40 random Earth arrivals across eight features with dry ground and clear ship sites passed')
}

// Survey and dig agree on the mineral, including below the original surface.
const snow=m.elevation(0,1550)
assert.equal(m.surfaceMaterial(0,1550,snow),8)
const mineX=-131073,mineY=107,mineFloor=m.footing(mineX,mineY,39)
assert.equal(m.surfaceMaterial(mineX,mineY,mineFloor),3)
assert(m.buriedDepth(mineX,mineY,mineFloor)>12)
const veins=new Set()
for(let x=-131120;x<-131000;x+=2)for(let z=3;z<34;z++)
 veins.add(m.materialAt(x,112,z))
for(const ore of [1,2,3])assert(veins.has(ore))
const stormParams=new Float32Array(m.memory.buffer,m.config(),256)
const wind=(x,h)=>[...new Float32Array(m.memory.buffer,m.flowAt(x,10,m.terrainLevel(x,10)+h,1.7,75,.6,0,0,0),3)]
stormParams[134]=6;stormParams[136]=100;stormParams[137]=10;stormParams[244]=5
assert(wind(107,0)[2]>20&&wind(107,0)[2]>wind(130,0)[2])
assert.deepEqual(wind(107,120),[0,0,0])
assert.deepEqual(wind(181,0),[0,0,0])
stormParams[134]=1
assert.deepEqual(wind(107,0),[0,0,0])
console.log('Ground samples, deep veins and tornado falloff passed')
