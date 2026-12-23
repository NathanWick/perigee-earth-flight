// Dens, burrows, nests and hives keep their shape far from the start.
// A float near x = 20,000 km spans two metres. Corners rounded to that grid
// used to squash a den into a flat slab.
import assert from 'node:assert/strict'
import {m} from './earth-fixture.mjs'
const c=new Float32Array(m.memory.buffer,m.config(),256)
c[20]=c[128]=c[131]=c[134]=1
// Look down the ground from each point, so camera x is chart x. Count the vertices
// outside animal models that landed exactly on the coarse grid.
function look(x,y,facing=1){
 c.set([x,y,1.72,130,0,-1,1.235,facing,0,0,0,facing*.5,.866,0,facing*.866,-.5,0])
 x=c[0];y=c[1];c[21]=m.walkHeight(x,y)
 m.prepareFrame(640,360,1,0)
 const first=m.triangles()*3;m.visualPass(1)
 const v=new Float32Array(m.memory.buffer,m.geometry(),m.triangles()*12)
 const items=new DataView(m.memory.buffer,m.itemBuffer()),animals=[]
 for(let j=0;j<m.itemCount();j++)animals.push([items.getInt32(j*32+24,true),items.getInt32(j*32+28,true)])
 let total=0,snapped=0;const columns=new Set()
 for(let k=first;k<v.length/4;k++){
  if(animals.some(([a,b])=>k>=a&&k<b))continue
  // Shelters fade out by 55 m. Farther shapes are the wide animal view.
  if(Math.hypot(v[k*4],v[k*4+1],v[k*4+2])>40)continue
  const east=x+facing*v[k*4]
  total++;columns.add(east.toFixed(2))
  if(Math.abs(east/2-Math.round(east/2))<.001)snapped++
 }
 return {total,snapped,columns:columns.size}
}
// The fox den in the player's report, from a few metres away.
const den=look(20226180,830286,-1)
console.log('Reported den',den)
assert(den.total>300,'the den is in view')
assert(den.columns>40,'the den has depth in every direction')
let seen=0,total=0,snapped=0
for(const [x,y] of [[20226180,830280],[17000000,600000],[20000000,-2000000],[12000000,3000000],[10000000,-1500000],[-9000000,-3000000]])
 for(let i=0;i<5;i++)for(let j=0;j<5;j++){
  const s=look(x+i*60,y+j*60)
  if(s.total>100)seen++
  total+=s.total;snapped+=s.snapped
 }
console.log('Far shelters',{seen,total,snapped})
assert(seen>30,'the sweep passes shelters')
// Only the centre line of a rounded stone may sit on the grid.
assert(snapped<total*.05,'shelter corners were rounded to the planet grid')
