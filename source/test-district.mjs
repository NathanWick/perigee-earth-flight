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
assert.equal(m.solidAt(0,25,6),10)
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
