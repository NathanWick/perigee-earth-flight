// A flooded hall east of the 2^24 metre boundary. In v122 the hydraulic
// cells were wet but two of every four rendered columns were missing.
import assert from 'node:assert/strict'
import {m} from './earth-fixture.mjs'

m.worldStreams(1)
const config=new Float32Array(m.memory.buffer,m.config(),256)
const x=19053906,y=-327182,floor=1080.75
function overhead(east,north,z,pass){
 config.set([east,north,17.72,1,0,-1,1.23,1,0,0,0,1,0,0,0,-1,0])
 config[20]=config[128]=1
 config[21]=z
 config[241]=east-config[0]
 config[242]=north-config[1]
 const start=m.prepareFrame(880,512,2,0)
 const end=pass==='lake'?start:m.visualPass(9)
 const data=new Float32Array(m.memory.buffer,m.geometry(),end*4)
 const bytes=new Uint8Array(data.buffer,data.byteOffset,data.byteLength)
 const cells=new Map()
 for(let i=pass==='lake'?0:start;i<end;i+=3){
  const material=bytes[i*16+15]
  if(pass==='waves' ? material<10||material>50 : material<210||material>214)continue
  const k=4*i
  // Beyond the metre-fine rock a cave and its water are drawn in larger steps.
  if(Math.max(Math.abs(data[k]),Math.abs(data[k+1]))>55)continue
  // A sloping top still covers half a square metre in plan view.
  const area2=Math.abs((data[k+4]-data[k])*(data[k+9]-data[k+1])-
                       (data[k+5]-data[k+1])*(data[k+8]-data[k]))
  if(pass==='flood'&&area2<1e-7)continue // A genuine vertical drop.
  // Shores are cut or drawn in along the waterline. Open water stays in
  // whole metres, and every wet cell is counted below.
  if(pass!=='waves'&&Math.abs(area2-1)>.0001)continue
  assert(Math.abs(area2-1)<.0001,'A water triangle must cover half a square metre, got '+area2/2)
  const a=east+Math.min(data[k],data[k+4],data[k+8])
  const b=north+Math.min(data[k+1],data[k+5],data[k+9])
  assert(Math.abs(a-Math.round(a))<.0001&&Math.abs(b-Math.round(b))<.0001,'corner moved with camera')
  const key=Math.round(a)+','+Math.round(b)
  cells.set(key,(cells.get(key)||0)+1)
 }
 return cells
}

// The old static lake happened to look continuous because stretched
// triangles hid collapsed neighbours. Both meshes must use the same grid.
assert(overhead(x-14,y,1087,'lake').size>100)
assert(m.edit(x,y,floor*100,39)>0)
const line=m.caveWater(x+.5,y+.5,floor)
// The brook fills the chamber to its lowest natural rim, 2.9 m up. It used
// to stand at the height of the spring and run off across the cave.
assert(line>floor+2.5)
for(const [dx,dy] of [[0,0],[.66,-.44],[-2.35,1.125]]){
 const cells=overhead(x+dx,y+dy,floor,'flood')
 for(let i=x-6;i<x+7;i++)for(let j=y-4;j<y+4;j++){
  assert(m.caveWater(i+.5,j+.5,floor)>floor)
  assert.equal(cells.get(i+','+j),2,'missing or duplicate wet cell at '+[i,j])
 }
}
console.log('Natural lake and flooded cavern retain metre-wide coverage across camera positions')

// A new release stacks up over a lower neighbour. A top-only mesh or a
// two-metre skirt would leave a strip of air in this measured opening.
m.resetWorld();m.liveFlow(1)
{
 const u=-131072+27,v=157,z=35
 assert(m.pourBelow(u,v,z,700))
 m.flowStep(1/30)
 const high=m.caveWater(u+.5,v+.5,z),low=m.caveWater(u+.5,v+1.5,z)
 assert(high-low>3&&low>z)
 config.set([u,v,17.72,1,0,-1,1.23,1,0,0,0,1,0,0,0,-1,0])
 config[21]=z;config[241]=config[242]=0
 const first=m.prepareFrame(880,512,2,0),last=m.visualPass(9)
 const data=new Float32Array(m.memory.buffer,m.geometry(),last*4)
 const rgba=new Uint32Array(data.buffer,data.byteOffset,data.length)
 let area=0
 for(let k=4*first;k<last*4;k+=12){
  const tag=rgba[k+3]>>>24
  if(tag<210||tag>214)continue
  const indices=[k,k+4,k+8]
  if(!indices.every(i=>data[i+1]===1&&data[i]>=0&&data[i]<=1))continue
  const heights=indices.map(i=>z+config[2]-data[i+2])
  assert(Math.abs(Math.max(...heights)-high)<.001)
  assert(Math.abs(Math.min(...heights)-low)<.001)
  area+=Math.abs((data[k+4]-data[k])*(data[k+10]-data[k+2])-
    (data[k+8]-data[k])*(data[k+6]-data[k+2]))/2
 }
 assert(Math.abs(area-(high-low))<.001,'water must cover the entire side of the drop')
 console.log('Exposed water face height',area)
}
m.clearFlood();m.resetWorld()
{
 // A gentle grade should meet its neighbour at the same height, with
 // no vertical one-metre-wide stair risers visible along the trench.
 const x=-131080,y=1958
 for(let i=26;i>=10;i-=2)for(let z=97;z<=101;z+=2)m.edit(x+i,y+1,z*100,34)
 for(let i=0;i<40;i++)m.flowStep(.25)
 const upstream=m.caveWater(x+19.5,y+.5,99),downstream=m.caveWater(x+24.5,y+.5,99)
 assert(upstream>downstream+.1&&downstream>97)
 config.set([x+21,y,10,1,0,-1,1.23,1,0,0,0,1,0,0,0,-1,0])
 config[21]=99
 const first=m.prepareFrame(880,512,2,0),last=m.visualPass(9)
 const data=new Float32Array(m.memory.buffer,m.geometry(),last*4)
 const rgba=new Uint32Array(data.buffer,data.byteOffset,data.length)
 const corners=new Map()
 for(let k=first*4;k<last*4;k+=4){
  const tag=rgba[k+3]>>>24
  if(tag<210||tag>214||Math.abs(data[k])>2||Math.abs(data[k+1])<1||Math.abs(data[k+1])>1.5)continue // Drawn in under the wall.
  const key=data[k]+','+data[k+1]
  if(corners.has(key))assert.equal(corners.get(key),data[k+2],'step at '+key)
  corners.set(key,data[k+2])
 }
 assert(corners.size>=5&&new Set(corners.values()).size>=4)
 console.log('Continuous sloping water along the cut',corners.size,'shared corners')
}
m.liveFlow(0)

// An edit switches the outdoor wave patch from two metres to one.
m.resetWorld()
const sea=24500000,south=-2500000
assert(m.waterDepth(sea,south)>5)
assert(m.edit(sea,south,0,20))
const waves=overhead(sea+.5,south+.25,0,'waves')
for(let i=sea-6;i<=sea+6;i++)assert.equal(waves.get(i+','+south),2)
console.log('Fine surface waves retain adjacent corners far from the chart origin')
