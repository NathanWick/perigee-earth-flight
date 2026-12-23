// Far timber is drawn in parts that each fall behind on their own.
// Together they must still hold every beam a single fresh layer shows.
import assert from 'node:assert/strict'
const load=async tag=>(await import('./earth-fixture.mjs?'+tag)).m
const extra=5,first=2+3 // timber ranges follow two borders and three forest parts
function setup(m,divided){
 const c=new Float32Array(m.memory.buffer,m.config(),256)
 const near=new Int32Array(m.memory.buffer,m.batches(),12),far=new Int32Array(m.memory.buffer,m.terrainBands(),2*(first+extra))
 m.seedPark();m.enableWalkTrees();m.forestParts()
 if(divided)assert.equal(m.timberParts(),extra)
 m.renderRange(2);m.detailRange(1);m.treeRange(2.5)
 const held=Array(1+extra).fill(new Float64Array),work={frames:0,most:0}
 const world=(start,n)=>{
  const p=new Float32Array(m.memory.buffer,m.geometry()+16*start,4*n),b=c.slice(7,16),z=c[123],out=new Float64Array(3*n)
  for(let i=0;i<n;i++)for(let k=0;k<3;k++)
   out[3*i+k]=[c[0],c[1],z][k]+p[4*i]*b[k]+p[4*i+1]*b[3+k]+p[4*i+2]*b[6+k]
  return out
 }
 const frame=(x,y,a,t)=>{
  c.set([x,y,1.72,t,0,-1,1.235,Math.cos(a),-Math.sin(a),0,.1*Math.sin(a),.1*Math.cos(a),.995,.995*Math.sin(a),.995*Math.cos(a),-.1,0])
  c[20]=c[128]=c[131]=c[144]=1;c[21]=m.terrainLevel(x,y);c.set([1,-.6,0,.8,1,1,-.6,0,.8,0],170)
  m.prepareFrame(1280,720,2,0)
  let written=0
  for(let k=0;k<=extra;k++){
   const at=k?far.subarray(2*(first+k-1)):near.subarray(4)
   if(at[0]<0)continue
   held[k]=at[1]?world(at[0],at[1]):new Float64Array
   written+=at[1]
  }
  return written
 }
 return {m,c,near,far,held,frame}
}
const key=(x,y,z)=>(x+4096)*8192*512+(y+4096)*512+z+256
// Corners by the metre. A stored corner answers for the cells around it.
const grid=layers=>{
 const cells=new Set
 for(const p of layers)for(let k=0;k<p.length;k+=3)cells.add(key(Math.round(p[k]),Math.round(p[k+1]),Math.round(p[k+2])))
 return cells
}
const around=(cells,p,k)=>{
 const [r,s,t]=[0,1,2].map(j=>Math.round(p[k+j]))
 for(let q=0;q<27;q++)if(cells.has(key(r+q%3-1,s+(q/3|0)%3-1,t+(q/9|0)-1)))return true
 return false
}
const whole=setup(await load('whole'),false),split=setup(await load('split'),true)
let clock=0,checks=0
// Walk, turn on the spot, do both, and drive through.
for(const [x0,y0,v,spin] of [[270,-60,3,0],[270,-20,0,1.2],[262,-30,3,.8],[270,-90,14,.3]]){
 let before=0
 for(let i=0;i<240;i++){
  const a=spin*i/60,x=x0,y=y0+v*i/60
  clock+=1/60
  split.frame(x,y,a,clock)
  if(i%30!==29)continue
  // From far away and back, the single layer is always drawn afresh. Skip
  // what a step of 5 m brings into range or turns to face the player.
  whole.frame(x+400,y,a,clock);whole.frame(x-5*Math.sin(a),y-5*Math.cos(a),a,clock)
  const steady=grid([whole.held[0]])
  whole.frame(x+400,y,a,clock);before=whole.frame(x,y,a,clock)
  assert(before>50000,'the zoo is in view')
  const drawn=grid(split.held)
  const eye=[x,y,whole.c[123]],b=whole.c.slice(7,16),p=whole.held[0];let lost=0,seen=0
  for(let k=0;k<p.length;k+=3){
   const d=[0,1,2].map(j=>p[k+j]-eye[j]),u=[0,3,6].map(j=>d[0]*b[j]+d[1]*b[j+1]+d[2]*b[j+2])
   if(u[2]<.3||Math.abs(u[0])>1.09*u[2]||Math.abs(u[1])>.61*u[2])continue
   seen++
   if(!around(drawn,p,k)&&steady.has(key(...[0,1,2].map(j=>Math.round(p[k+j])))))lost++
  }
  if(process.argv.includes('-v'))console.log(x0,i,'seen',seen,'lost',lost,'single',before,'split',split.held.map(p=>p.length/3))
  assert(seen>5000);assert.equal(lost,0,'timber missing at '+[x,y,a]);checks++
 }
}
// The far parts keep still while the near one follows the player's steps.
let near=0,parts=0,together=0
for(let i=0;i<300;i++){
 clock+=1/60;split.frame(270,-60+i*3/60,0,clock)
 if(i<30)continue
 const n=[0,1,2,3,4].filter(k=>split.far[2*(first+k)]>=0).length
 near+=+(split.near[4]>=0);parts+=n;if(n>1)together++
}
console.log(checks,'views complete; near',near,'far',parts,'refreshes in 4.5 s')
assert(parts/extra<.6*near,'far timber waits longer than the near layer')
assert(!together,'far parts take turns')
// An edit still replaces all of it. If one frame has no room for every
// layer, the rest follows in the next.
split.c[144]=.9
const renewed=new Set
for(let i=0;i<2;i++){
 split.c[3]=clock+=1/60;split.m.prepareFrame(1280,720,2,0)
 if(!i)assert(split.near[4]>=0)
 for(let k=0;k<extra;k++)if(split.far[2*(first+k)]>=0)renewed.add(k)
}
assert.equal(renewed.size,extra)
// Clients that do not opt in keep the single layer.
assert(whole.far.slice(2*first).every((v,i)=>v===(i&1?0:-1)))
