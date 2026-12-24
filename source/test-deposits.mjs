import assert from 'node:assert/strict'
import {m} from './earth-fixture.mjs'

// Enter a real branching cave using the same foot-height query as the player.
const c=new Float32Array(m.memory.buffer,m.config(),256)
const veins=new DataView(m.memory.buffer,m.oreList(),4096)
const west=-131072
let h=m.terrainLevel(west,-5)
for(let y=0;y<=100;y++)h=m.footing(m.tubePath(west,y,0),y,h+.5)
const draw=()=>{
 c.set([m.tubePath(west,100,0),100,1.7,3,0,0,1.2,1,0,0,0,.1,1,0,1,-.1,0])
 c[20]=1;c[21]=h;c[128]=1
 m.render(640,360,2,0)
 return Array.from({length:m.oreCount()},(_,i)=>({
  x:veins.getInt32(16*i,true)+.5,y:veins.getInt32(16*i+4,true)+.5,
  kind:veins.getInt32(16*i+8,true),z:veins.getFloat32(16*i+12,true),size:m.oreScale(i),
  left:m.oreCrystals(i),total:m.oreTotal(i),
  parts:Array.from({length:m.oreTotal(i)},(_,k)=>[...new Float32Array(m.memory.buffer,m.oreParts()+144*i+16*k,4)])
 }))
}
const exposed=draw()
assert(exposed.length>=4)
for(const {x,y,z,size} of exposed){
 assert(m.solidHit(x,y,z,.1,0))
 assert(size>1.38)
 assert(m.tube(x-2,y)!==m.tube(x+2,y),'socket must be on a wall bordering open space')
}
for(const {total,parts} of exposed)for(const [i,p] of parts.entries()){
 if(!p[3])continue
 assert(Math.hypot(p[0],p[1],p[2])<2.2)
 for(const q of parts.slice(i+1,total))assert(Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])>.2,'ores must stand apart')
}
const {x,y,z,kind,size}=exposed.reduce((a,b)=>Math.abs(b.y-100)<Math.abs(a.y-100)?b:a)
const sameSite=v=>v.x===x&&v.y===y
const a=Math.floor(x),b=Math.floor(y),find=()=>draw().find(sameSite)
// Take one ore. The rock and every other ore must stay exactly as they were.
{
 const before=find()
 assert(before.total>=6&&before.total<=9&&before.left===before.total)
 // Repeating an edit, as a replay or a second player can, changes nothing.
 for(let n=0;n<2;n++)m.fieldEdit(a,b,58,3)
 const after=find()
 assert.equal(after.left,before.total-1)
 assert(after.size===size&&after.kind===kind&&m.solidHit(x,y,z,.1,0),'the rock keeps its size and stays solid')
 for(let k=0;k<before.total;k++){
  assert.equal(m.oreTaken(a,b,k+1),+(k===2))
  if(k===2)assert.equal(after.parts[k][3],0)
  else assert.deepEqual(after.parts[k],before.parts[k],'ore '+(k+1)+' moved')
 }
 // When two players each take one of the last two, no one sends the final
 // edit. The bed must still go.
 for(let k=1;k<=before.total;k++)m.fieldEdit(a,b,58,k)
 assert(!find()&&!m.solidHit(x,y,z,.1,0))
 m.clearField();assert.deepEqual(find(),before)
 // Older worlds stored one and two strikes without naming an ore.
 m.fieldEdit(a,b,58,0);assert.equal(find().left,before.total-1)
 m.fieldEdit(a,b,59,0);assert.equal(find().left,before.total-2)
}
m.fieldEdit(Math.floor(x),Math.floor(y),55)
assert(!draw().some(sameSite)&&!m.solidHit(x,y,z,.1,0))
assert.deepEqual(draw(),exposed.filter(v=>!sameSite(v)),'other veins should be undisturbed')
m.clearField()
assert.deepEqual(draw(),exposed)

// A buried lode has a solid interior in all three axes, even when the
// excavation above it changes. Sample the public material query.
const found=new Map()
for(let a=1000;a<1100&&found.size<3;a++)for(let b=-70;b<70;b++){
 const k=m.materialAt(a,b,-90)
 if(k<1||k>3||found.has(k))continue
 const points=[]
 for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(let l=-1;l<=1;l++)
  points.push([a+i,b+j,-90+l])
 if(points.every(v=>m.materialAt(...v)===k))found.set(k,points)
}
assert.equal(found.size,3,'find solid copper, iron and quartz interiors')
assert(m.edit(1050,0,150,44))
for(const [k,points] of found)for(const v of points)assert.equal(m.materialAt(...v),k)
console.log('Cave wall placement, solid contact, mining, reset and buried lodes passed')
