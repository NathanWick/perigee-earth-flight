// A tree that a storm or an axe takes changes the shade around it, and nothing
// else. It must not redraw the ground out to the horizon in one frame, and
// what is kept must look exactly like ground that is worked out anew.
import assert from 'node:assert/strict'
import {m} from './earth-fixture.mjs'
m.prepare();m.worldStreams(1);m.enableWalkTrees();m.standOn(1);m.renderRange(1);m.detailRange(1);m.treeRange(1)
const c=new Float32Array(m.memory.buffer,m.config(),256)
const near=new Int32Array(m.memory.buffer,m.batches(),12),far=new Int32Array(m.memory.buffer,m.terrainBands(),4)
const x=3736,y=652,z=m.elevation(x,y)
let clock=0,ring=new Map()
const frame=(dt=1/60)=>{
 c.fill(0);c.set([x,y,1.72,clock+=dt,0,0,1.235,1,0,0,0,0,1,0,1,0,1]);c[20]=c[114]=c[128]=c[224]=1;c[21]=z;c[22]=1.72;c[141]=8000
 c.set([1,-.421,-.441,.792,1,1.571,-.421,-.441,.792],170);c[209]=-.532;c[210]=-.557;c[243]=c[249]=1;c[244]=2
 m.render(320,180,2,0)
 const land=near[2]>=0?new Uint32Array(m.memory.buffer,m.geometry(),4*(near[2]+near[3])).slice(4*near[2]):null
 const rings=[far[0]>=0&&far[1]>0,far[2]>=0&&far[3]>0]
 for(const l of [near.subarray(2,4),far.subarray(0,2),far.subarray(2,4)]){
  if(l[0]<0||!l[1])continue
  const n=m.weld(l[0],l[1],0)
  if(l.byteOffset!==far.byteOffset)continue
  // Colours of the 8 and 16 m rings by place. The eye looks north.
  const at=m.geometry()+16*l[0],p=new Float32Array(m.memory.buffer,at,4*n),k=new Uint32Array(m.memory.buffer,at,4*n)
  ring=new Map();for(let i=0;i<n;i++)ring.set(Math.round(p[4*i]*2)+','+Math.round(p[4*i+2]*2),k[4*i+3])
 }
 return {land,rings}
}
// The game prepares ground in the time left after each frame.
const spare=()=>{for(let i=0;i<60&&m.warmBands(0,0,0)>0;i++);}
const settle=n=>{const seen=[0,0];for(let i=0;i<n;i++){const f=frame();f.rings.forEach((v,k)=>seen[k]+=v);spare()}return seen}
const trees=(cx,cy,r)=>{
 const found=[]
 for(const layer of [0,1,2]){
  const side=m.standSquare(layer)
  for(let j=Math.floor((cy-r)/side);j<=Math.floor((cy+r)/side);j++)for(let i=Math.floor((cx-r)/side);i<=Math.floor((cx+r)/side);i++){
   const n=m.standFill(layer,i,j),s=new Float32Array(m.memory.buffer,m.standSites(),n*16)
   for(let k=0;k<n*16;k+=16){const u=i*side+s[k],v=j*side+s[k+1];if(s[k+3]>5&&Math.hypot(u-cx,v-cy)<r)found.push([u,v])}
  }
 }
 return found.sort((a,b)=>Math.hypot(a[0]-cx,a[1]-cy)-Math.hypot(b[0]-cx,b[1]-cy))
}
settle(300)
const same=(name,before)=>{
 const kept=frame(0).land;assert(kept,name+': the near ground was not drawn again')
 if(before){let moved=0;for(let i=0;i<kept.length;i++)moved+=kept[i]!==before[i];assert(moved>0,name+': the shade did not change')}
 // Planting far away names no place, so all shade is measured again.
 assert.equal(m.groundsTree(x+40000,y+planted++*20,6,1),1)
 const anew=frame(0).land
 assert.equal(kept.length,anew.length)
 let wrong=0;for(let i=0;i<kept.length;i++)wrong+=kept[i]!==anew[i]
 assert.equal(wrong,0,name+': kept ground differs from new ground in '+wrong+' places')
 settle(120)
}
let planted=0
const stand=trees(x,y,60);assert(stand.length>8,'no trees to try')
const shade=()=>{assert.equal(m.groundsTree(x+40000,y+planted++*20,6,1),1);const f=frame(0).land;settle(120);return f}
for(const [name,act] of [['bare',m.stripLeaves],['felled',(u,v)=>{m.stripLeaves(u,v);m.fell(Math.floor(u),Math.floor(v))}],['cleared',(u,v)=>{m.fell(Math.floor(u),Math.floor(v));m.removeStump(Math.floor(u),Math.floor(v))}]]){
 const [u,v]=stand.splice(0,3)[1],before=shade()
 act(u,v);same(name,before)
}
// Logs that settle on the plants under them, are carried off, or are cut out of
// the middle of the list. Their shade waits for the next ordinary refresh.
const logs=stand.slice(0,4).map(([u,v],i)=>{const g=m.elevation(u,v)+.3;return [u-3,v,g,u+3,v+i,g,.3,0,4,0,0,0,0,0,0,0]})
const lay=list=>{const p=new Float32Array(m.memory.buffer,m.stemData(),16*list.length);list.forEach((l,i)=>p.set(l,16*i));m.stemSize(list.length,1)}
for(const list of [logs.slice(0,1),logs,[logs[0],logs[3]],[]]){
 lay(list)
 const kept=frame(.3).land;assert(kept)
 assert.equal(m.groundsTree(x+40000,y+planted++*20,6,1),1)
 const anew=frame(0).land;let wrong=0
 for(let i=0;i<kept.length;i++)wrong+=kept[i]!==anew[i]
 assert(kept.length===anew.length&&!wrong,list.length+' logs: the ground differs in '+wrong+' places')
 settle(60)
}
// Where the storm in the note stood: beyond the opening of the nearest kept rings.
const revision=m.worldRevision()
for(const [u,v] of trees(x-60,y+130,45).slice(0,4)){
 m.stripLeaves(u,v);m.fell(Math.floor(u),Math.floor(v))
 const f=frame()
 assert.deepEqual(f.rings,[false,false],'one tree redrew the ground to the horizon')
 spare()
 const seen=settle(150)
 assert(seen[0]>0,'the shade of a distant tree is never brought up to date')
}
const kept=ring
assert.equal(m.groundsTree(x+40000,y+planted++*20,6,1),1);settle(150)
let shared=0,wrong=0;for(const [k,v] of kept)if(ring.has(k)){shared++;wrong+=ring.get(k)!==v}
assert(kept!==ring&&shared>2000,'the distant rings were not compared')
assert.equal(wrong,0,'distant shade differs in '+wrong+' of '+shared+' places')
assert.equal(m.worldRevision(),revision,'a bare tree is not a change of the land')
console.log('Felled and bare trees renew only the ground around them')
