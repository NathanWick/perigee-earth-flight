// The forest refreshes in parts and the ground is surveyed ahead of the
// camera. Neither may change what is drawn, only when it is prepared.
import assert from 'node:assert/strict'
const load=async tag=>(await import('./earth-fixture.mjs?'+tag)).m
const whole=await load('whole'),parts=await load('parts'),cold=await load('cold')
assert.notEqual(whole,parts)
function setup(m,divided){
 const c=new Float32Array(m.memory.buffer,m.config(),256)
 const near=new Int32Array(m.memory.buffer,m.batches(),12)
 const far=new Int32Array(m.memory.buffer,m.terrainBands(),divided?2*(1+m.forestParts()):4)
 let clock=0
 m.seedPark();m.enableWalkTrees()
 const frame=(x,y,h)=>{
  c.set([x,y,h,++clock/60,0,-1,1.235,1,0,0,0,.2,.9798,0,.9798,-.2,0])
  c[20]=c[128]=c[131]=1;c[21]=m.elevation(x,y)
  c.set([1,-.6,0,.8,1,1,-.6,0,.8,0],170)
  m.prepareFrame(1280,720,h>=210?4:2,0)
 }
 const forest=()=>[near[8]<0?-1:near[9],...[4,6,8].map(i=>far[i]===undefined?-1:far[i]<0?-1:far[i+1])]
 return {m,near,far,frame,forest}
}
const a=setup(whole,false),b=setup(parts,true)
for(const [x,y,h] of [[3595,-15,1.72],[-900,700,40],[3600,-140,320]]){
 a.frame(x,y,h);b.frame(x,y,h)
 const one=a.forest()[0],all=b.forest()
 assert(one>9000,'forest scene '+one)
 // A jump writes every part at once. Each carries a fair share.
 assert(all.every(n=>n>0),all.join())
 const sum=all.reduce((s,n)=>s+n)
 assert(Math.abs(sum-one)<.05*one,sum+' / '+one)
 for(const n of all)assert(n<.5*sum,'uneven parts '+all)
 // The close trees are the same set, whichever part holds each one.
 const p=whole.walkVisible(),q=parts.walkVisible()
 assert.equal(p,q)
 const sites=m=>Array.from({length:p},(_,i)=>[...new Float32Array(m.memory.buffer,m.walkSites()+48*i,4)].map(v=>v.toFixed(2)).join()).sort()
 assert.deepEqual(sites(whole),sites(parts))
}
// Walking and running never write the whole forest in one frame again,
// and every part still follows the camera.
let writes=[0,0,0,0]
b.frame(3595,-15,1.72)
for(let i=1;i<=600;i++){
 b.frame(3595,-15+i*.1,1.72)
 const live=b.forest().map(n=>+(n>=0))
 assert(live[0]+live[1]+live[2]+live[3]<2,'one part per frame')
 live.forEach((n,k)=>writes[k]+=n)
}
assert(writes.every(n=>n>=4),writes.join())
// Surveying ahead leaves the same surface as computing it on arrival.
const w=setup(whole,false),d=setup(cold,false)
let checked=0
for(let i=0;i<240;i++){
 const y=-500+i*1.1
 w.frame(-3598,y,38);d.frame(-3598,y,38)
 while(whole.warmTerrain(400,0,66,0)>0);
 assert.equal(w.near[2]<0,d.near[2]<0)
 if(w.near[2]<0)continue
 assert.equal(w.near[3],d.near[3])
 const n=w.near[3]
 const p=new DataView(whole.memory.buffer,whole.geometry()+16*w.near[2],16*n)
 const q=new DataView(cold.memory.buffer,cold.geometry()+16*d.near[2],16*n)
 let odd=0
 for(let k=0;k<n;k++){
  for(let j=0;j<3;j++)assert(Math.abs(p.getFloat32(16*k+4*j,true)-q.getFloat32(16*k+4*j,true))<.002)
  let e=0
  for(let j=0;j<3;j++)e=Math.max(e,Math.abs(p.getUint8(16*k+12+j)-q.getUint8(16*k+12+j)))
  // Moving water and canopy shares repaint on their own small steps.
  assert(e<=24,'color '+k+' differs by '+e);odd+=e>1
 }
 assert(odd<.02*n,'repainted samples '+odd+' / '+n)
 checked++
}
assert(checked>20,'terrain refreshes '+checked)
console.log('Forest parts '+writes.join('/')+', surveyed terrain identical over '+checked+' refreshes')
