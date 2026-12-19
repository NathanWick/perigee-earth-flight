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
// Real drainage table, no mocked flow or terrain. Observe the two GPU
// uploads independently, including removal of old changes after refill.
const chart=Function('document',read('public/chart.js','utf8').replace('return {load,attach,',
  'return {init(m){mesh=m;enabled=true;lines=new Int32Array(m.memory.buffer,m.lineIndex()+16,5*new Uint32Array(m.memory.buffer,m.lineIndex(),1)[0]);buildBins()},load,attach,')+'\nreturn earthChart')({addEventListener(){}})
chart.init(m)
function renderer(){
 const codes=new Uint8Array(512*512),ramp=new Uint8Array(37*1024)
 let uploads=0
 const gl=new Proxy({texSubImage3D(_,mip,x,y,z,w,h,l,f,t,a){
  if(z!==1||!mip)return
  uploads++
  if(mip===1)for(let i=0;i<w*h;i++)codes[y*w+i]=a[4*i+3]
  else ramp.set(a)
 }},{get:(o,k)=>o[k]||(()=>{})})
 const frame=chart.upload(gl,5)
 return ()=>{frame(null,null,-18037,13617,5);return {codes,ramp,uploads}}
}
const flight=renderer(),ground=renderer()
const tick=seconds=>{for(let i=0;i<seconds*4;i++)m.flowStep(.25)}
const wall=(x,y,from,end,height,heading=1)=>{
 for(let j=from;j<=end;j+=12)for(let h=0;h<height;h++)
  assert.equal(m.edit(x+(heading?j:0),y+(heading?0:j),heading,36),24)
}
const depth=p=>m.waterDepth(...p)
const dam=[-18037,13617],local=[-18225,13688],gila=[-52052,7957],delta=[-277089,-209046]
const remote=[[-49797,25160],[83907,836414]],original=remote.map(depth)
const before=[local,gila,delta].map(depth)
m.liveFlow(1)
assert.equal(m.riverRoutes(),0)
assert.equal(flight().uploads,flight().uploads)
wall(...dam,-59,64,4,0)
assert.equal(m.riverStatus(...dam),3)
const tiles=m.flowTiles()
assert(m.riverRoutes()>1000)
tick(3)
assert.equal(depth(local),before[0])
tick(22)
assert.equal(depth(local),0)
assert.equal(depth(gila),before[1])
const gfx=flight(),surf=ground()
assert(gfx.codes.includes(127)&&gfx.codes.some(x=>x>=128))
assert.deepEqual(gfx.codes,surf.codes)
assert.deepEqual(gfx.ramp,surf.ramp)
tick(120)
assert.equal(m.riverStatus(...dam),4)
assert.equal(depth(local),before[0])
assert(depth(gila)>1&&depth(gila)<before[1]-1)
assert.equal(m.riverLoss(...delta),0)
assert.deepEqual(remote.map(depth),original)
tick(137)
assert(m.riverLoss(...delta)>0)
assert.equal(depth(delta),before[2],'sea level')
assert.equal(m.flowTiles(),tiles,'propagation allocated local grids')
assert(m.riverExtent(...dam)>550000)
console.log('Salt to delta',m.riverExtent(...dam),'metres, local tiles',tiles)
tick(100)
assert.equal(m.riverRoutes(),0)
assert.equal(m.riverLoss(...delta),0)
assert.equal(flight().codes.some(Boolean),false)
assert.equal(ground().codes.some(Boolean),false)
assert.deepEqual(remote.map(depth),original)
m.resetWorld()
// A mountain river. Maintain a level surface above a widening shoreline
// hundreds of metres beyond the edited tiles. Raise the crest after spill.
const gorge=[0,3600]
const path=y=>Math.round(.48*(62*Math.sin(.007*y)+20*Math.sin(.016*y)))
const z=y=>m.terrainLevel(path(y),3600+y)
const natural=z(300),bank=m.waterDepth(path(300)+15,3900)
const down=[path(-300),3300]
wall(...gorge,-24,12,6)
tick(5)
assert(z(5)>17.4&&z(5)<natural)
assert.equal(z(300),natural)
assert(m.lakeCrest(...gorge)>5.8)
tick(35)
assert.equal(m.riverStatus(...gorge),3)
assert(m.riverLoss(...down)>.9&&depth(down)<.05)
assert(flight().ramp[35*1024+Math.round(2100/8)]>200)
tick(60)
assert.equal(m.riverStatus(...gorge),4)
assert(z(5)>23&&Math.abs(z(5)-z(300))<.025)
assert(m.waterDepth(path(300)+15,3900)>bank)
const area=m.lakeArea(...gorge),first=z(5)
wall(...gorge,-36,24,5)
tick(5)
assert.equal(m.riverStatus(...gorge),3)
assert(z(5)>first&&z(300)>=first-.02)
tick(145)
assert.equal(m.riverStatus(...gorge),4)
assert(m.lakeArea(...gorge)>area)
assert(z(5)>28&&Math.abs(z(600)-z(5))<.025)
console.log('Gorge wall raised, surface',first,'→',z(5),'area',area,'→',m.lakeArea(...gorge))
m.resetWorld()
assert.equal(m.lakeSize(),0)
assert.equal(m.riverRoutes(),0)
assert.equal(z(300),natural)
assert(!ground().ramp.subarray(32*1024).some(Boolean))
