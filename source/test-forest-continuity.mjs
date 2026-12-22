// Exercise the real retained tree buffer through a pitch sweep, descent,
// an edit and a seasonal change. Include the large river bank that can
// consume most of the terrain arena when viewed vertically.
import assert from 'node:assert/strict'
import {m} from './earth-fixture.mjs'
const c=new Float32Array(m.memory.buffer,m.config(),256)
const batches=new Int32Array(m.memory.buffer,m.batches(),12)
m.terrainBands()
m.renderRange(2)
m.treeRange(2.5)
m.solarSeason(.409,.36)
c[20]=c[128]=c[131]=c[144]=1
function render(x,y,h,pitch){
 const f=Math.cos(pitch),s=Math.sin(pitch)
 c.set([x,y,h,c[3]+1/30,0,-1,1.235,1,0,0,0,s,f,0,f,-s,0])
 c[21]=m.terrainLevel(x,y)
 m.render(960,540,h>=210?4:2,0)
 assert(m.triangles()*48<=m.geometryBytes())
 return batches[8]
}
function vertices(layer){
 assert(batches[layer]>=0)
 return new Float32Array(m.memory.buffer,m.geometry()+batches[layer]*16,batches[layer+1]*4)
}
function extent(pitch){
 const v=vertices(8),areas=[0,0,0,0]
 for(let k=0;k<v.length;k+=4){
  const east=v[k],north=v[k+1]*Math.sin(pitch)+v[k+2]*Math.cos(pitch)
  if(Math.abs(east)>50&&Math.abs(north)>50)areas[+(east>0)+2*(north>0)]++
 }
 return areas
}
for(const [x,y] of [[3600,-140],[3600,3600]]){
 render(x,y,4200,1.5)
 assert.equal(batches[9],0)
 const counts=[]
 for(const h of [2900,2100,1300,800,350,210,168,80,1.72]){
  const pitch=h>=210?1.5:0
  render(x,y,h,pitch)
  const areas=extent(pitch)
  assert(areas.every(n=>n>300),'empty quadrant at '+[x,y,h,areas])
  counts.push(batches[9])
  for(const tilt of [.6,-.35,1.54,0])
   assert.equal(render(x,y,h,tilt),-1,'pitch evicted the forest at '+[x,y,h,tilt])
 }
 console.log('Resident vertices from 2900 m to eye level',x,y,counts)
}
const x=-78,y=0
assert(m.findTree(x,y,0,m.terrainLevel(x,y),0))
const [a,b]=c.slice(162,164)
const frame=()=>render(x,y,1.72,0)
frame()
const standing=batches[9]
m.fell(Math.floor(a),Math.floor(b))
// A detailed stump can have more triangles than a young tree.
assert(frame()>=0&&batches[9]!==standing)
assert(!m.petTrunk(a,b,.12))
m.clearGrove()
assert(frame()>=0&&batches[9]===standing)
assert(m.petTrunk(a,b,.12))
function pigments(layer){
 const v=vertices(layer)
 const colors=new Uint32Array(v.buffer,v.byteOffset,v.length)
 let g=0
 for(let i=3;i<colors.length;i+=4)g+=((colors[i]>>8)&255)-(colors[i]&255)
 return g*4/colors.length
}
const summer=[pigments(8),pigments(10)]
m.solarSeason(-.409,-.36)
assert(frame()>=0)
const winter=[pigments(8),pigments(10)]
assert(summer.every((value,i)=>value>winter[i]+1),'seasonal green '+[summer,winter])
assert.equal(batches[9],standing,'season changed tree positions')
m.solarSeason(.409,.36)
frame()
assert.deepEqual([pigments(8),pigments(10)],summer)
console.log('Standing tree, edited stump and seasonal green minus red',summer,winter)

// A planted city tree uses the same site for contact, axe and rendering.
// Re-entering the town must replay the site without restoring felled wood.
const plant=()=>m.groundsTree(7.4,5.5,9,12)
const probe=()=>m.findTree(7.4,4,0,m.terrainLevel(7.4,4),0)
assert(plant())
assert.equal(plant(),0)
assert(probe()&&Math.abs(c[162]-7.4)<.01)
assert(m.petTrunk(7.4,5.5,.12))
render(7.4,4,1.72,0)
m.fell(7,5)
assert(render(7.4,4,1.72,0)>=0)
m.clearGroundsTrees()
assert(plant())
assert(!m.petTrunk(7.4,5.5,.12))
m.clearGrove()
assert(m.petTrunk(7.4,5.5,.12))
m.clearGroundsTrees()
assert(!m.petTrunk(7.4,5.5,.12))

// Read only terrain triangles, never the tree buffer. A stationary
// overhead camera must see the live crowns in its filtered ground colour.
// Use both sides of the chart origin to check signed tile addressing.
function overhead(x,y){
 render(x,y,1220,Math.PI/2)
 const v=vertices(2),words=new Uint32Array(v.buffer,v.byteOffset,v.length)
 const pixels=[]
 for(let i=0;i<v.length;i+=4)if(Math.max(Math.abs(v[i]),Math.abs(v[i+1]))<35)
  pixels.push(words[i+3]&0xffffff)
 assert(pixels.length>0)
 return pixels
}
for(const [u,v] of [[10,10],[-10,-10]]){
 m.renderRange(u>0?1.9:2)
 const empty=overhead(u,v)
 function plantGroup(){
  for(let i=-6;i<=6;i+=4)for(let j=-6;j<=6;j+=4)
   assert(m.groundsTree(u+i,v+j,16,12))
 }
 plantGroup()
 const green=overhead(u,v)
 assert.notDeepEqual(green,empty,'crown field absent from terrain at '+u)
 for(let i=-6;i<=6;i+=4)for(let j=-6;j<=6;j+=4)m.fell(u+i,v+j)
 assert.deepEqual(overhead(u,v),empty,'stale canopy after felling')
 m.clearGrove()
 assert.deepEqual(overhead(u,v),green,'replay changed filtered crown colour')
 m.clearGroundsTrees()
 assert.deepEqual(overhead(u,v),empty,'stale canopy after clearing')
}
console.log('Ground colours followed live and felled crowns across the origin')
