// Whatever a game or a player puts into the world holds together anywhere on
// Earth. A 32-bit number near the edge of the chart only holds every quarter,
// half or second metre. Parts placed with one jumped by that much as their boat
// moved, each at another moment, so pillars went in and out of the floors.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {m} from './earth-fixture.mjs'
const c=new Float32Array(m.memory.buffer,m.config(),256)
globalThis.window=globalThis
const pieces=(0,eval)(read('public/pieces.js','utf8')+';pieces')
const fleet=new Float32Array(m.memory.buffer,m.parkedRigs(),1+27*12),tails=new Float32Array(m.memory.buffer,m.parkedTails(),24)
const casters=new Float32Array(m.memory.buffer,m.casters()),range=new Int32Array(m.memory.buffer,m.casterParts(),21)
// The eye looks along north from exactly x, y, so a corner is where it is.
function frame(x,y,z,soft){
 const ex=Math.fround(x),ey=Math.fround(y)
 c.fill(0);c.set([ex,ey,1.72,frame.t=(frame.t||30)+(soft?0:.2),0,-1,1.235,1,0,0,0,0,1,0,1,0,0]);c[20]=c[128]=c[131]=1;c[21]=z;c[22]=1.72
 c[241]=x-ex;c[242]=y-ey;c.set([1,-.6,0,.8,1,1,-.6,0,.8,0],170);frame.put?.()
 soft?m.render(320,180,1,0):m.prepareFrame(640,360,2,0)
}
// The land around the eye without anything put there. It is the same for all of them.
let bare
function shot(x,y,z,soft){
 frame(x,y,z,soft);const v=new Float32Array(m.memory.buffer,m.geometry(),m.triangles()*12),near=[]
 for(let k=0;k<v.length;k+=4)if(v[k+2]>1&&v[k+2]<14&&Math.abs(v[k])<5)near.push([v[k],v[k+2],v[k+1]]) // right, ahead, up
 return near
}
const mark=p=>Math.round(p[0]*1e4)+','+Math.round(p[1]*1e4)+','+Math.round(p[2]*1e4)
function corners(x,y,z,put,soft=true){
 frame.put=null
 if(bare?.x!==x){put(null);bare={x,seen:new Set()};for(let i=0;i<2;i++)for(const p of shot(x,y,z,soft))bare.seen.add(mark(p))}
 put(true);const out=shot(x,y,z,soft).filter(p=>!bare.seen.has(mark(p)))
 put(null);return out
}
const middle=list=>[0,1].map(i=>(Math.min(...list.map(p=>p[i]))+Math.max(...list.map(p=>p[i])))/2)
const places={ark:[3589362.21,-7794872.73],edge:[19800555.61,-2100300.37]}
const flat=[[0,1,0],[1,0,0]],things={
 box:(x,y,z)=>({kind:{id:16},p:[x,y,z],axes:flat,size:2,paint:0x4b2225,style:0,more:[.3,.3,1.5,1,.1,0]}),
 pillar:(x,y,z)=>({kind:{id:18},p:[x,y,z],axes:flat,size:2,paint:0x4b2225,style:0,more:[.3,.3,1.5,1,.1,0]}),
 ball:(x,y,z)=>({kind:{id:17},p:[x,y,z],axes:flat,size:1,paint:0x4b2225,style:0,more:[.5,.5,.5,1,.1,0]}),
 ring:(x,y,z)=>({kind:{id:19},p:[x,y,z],axes:flat,size:1,paint:0x4b2225,style:0,more:[.5,.5,.5,.1,.1,0]}),
 ray:(x,y,z)=>({kind:{id:20},p:[x,y,z],axes:flat,size:2,paint:0x4b2225,style:0,more:[1,.05,0,1]}),
 crate:(x,y,z)=>({kind:{id:9},p:[x,y,z],axes:flat,size:1,paint:0x4b2225,style:0}),
 wheel:(x,y,z)=>({kind:{id:1},p:[x,y,z],axes:flat,size:1,paint:0x4b2225,style:0})
}
let worst=0
for(const [name,[x,y]] of Object.entries(places)){
 const z=m.elevation(x,y)
 for(const [kind,make] of Object.entries(things)){
  // Moved by a hand's width, it moves by a hand's width.
  let first
  for(const step of [0,.11,.31]){
   const at=[x+.4+step,y+7+step]
   const list=corners(x,y,z,on=>{globalThis.games={rows:on?[make(...at,z+1.7)]:[]};pieces.draw(m,x,y)})
   assert(list.length>8,`${kind} is drawn at ${name}`)
   const now=middle(list).map((n,i)=>n-step);first??=now
   const off=Math.hypot(now[0]-first[0],now[1]-first[1]);worst=Math.max(worst,off)
   assert(off<.004,`${kind} at ${name} is ${off.toFixed(3)} m off after ${step} m`)
  }
  if(kind==='box'||kind==='pillar'||kind==='ball')assert(Math.hypot(first[0]-.4,first[1]-7)<.03,`${kind} at ${name} stands where it was put: ${first}`)
 }
 // A parked vehicle, whose row is a float and its rest.
 let first
 for(const step of [0,.13,.41]){
  const u=x+.4+step,v=y+9+step
  const list=corners(x,y,z,on=>{fleet.fill(0);if(on){fleet[0]=1;fleet.set([2,u,v,z,-1,0,0,0,0,.4,.518,.518,.518,.518,0,0,0,1],1);tails.set([u-Math.fround(u),v-Math.fround(v)])}})
  assert(list.length>100,'the car is drawn at '+name)
  const now=middle(list).map((n,i)=>n-step);first??=now;const off=Math.hypot(now[0]-first[0],now[1]-first[1]);worst=Math.max(worst,off)
  assert(off<.02,`a car at ${name} is ${off.toFixed(3)} m off after ${step} m`)
 }
 // The shadow goes with it.
 let shade
 for(const step of [0,.13,.27]){
  globalThis.games={rows:[things.box(x+2+step,y+3+step,z+1)]};pieces.draw(m,x,y)
  frame.put=null;for(let i=0;i<4;i++)frame(x,y,z,false)
  const from=range[15],n=range[16],list=[];assert(n>=36,'it throws a shadow at '+name)
  for(let k=from+n-36;k<from+n;k++)list.push([casters[3*k]+m.casterX()-x,casters[3*k+1]+m.casterY()-y])
  const now=middle(list).map(n=>n-step);shade??=now
  assert(Math.hypot(now[0]-shade[0],now[1]-shade[1])<.004,`the shadow at ${name} is off: ${now} ${shade}`)
  assert(Math.hypot(shade[0]-2,shade[1]-3)<.02,`the shadow at ${name} falls from the thing: ${shade}`)
 }
 globalThis.games={rows:[]};pieces.draw(m,x,y)
}
// ---- Two solids that end in the same plane ----------------------------------
// The engine brings a lifted one a hair nearer and leaves it where it is on the screen.
{
 const [x,y]=places.edge,z=m.elevation(x,y);bare=null
 const [low,high]=[0,3].map(lift=>corners(x,y,z,on=>{globalThis.games={rows:on?[{...things.box(x+.4,y+7,z+1.7),lift}]:[]};pieces.draw(m,x,y)}))
 assert.equal(low.length,high.length);assert(low.length>8)
 low.forEach((p,i)=>{
  const q=high[i],near=(1/q[1]-1/p[1])/6e-6
  assert(near>2&&near<4,'three steps nearer, not '+near)
  assert(Math.abs(p[0]/p[1]-q[0]/q[1])<1e-6&&Math.abs(p[2]/p[1]-q[2]/q[1])<1e-6,'at the same spot of the picture')
 })
}
// The model says which one: the smaller side lies on top.
{
 const text=read('public/games.js','utf8'),flush=Function(text.slice(text.indexOf(' function flush(parts)'),text.indexOf(' // One row for each solid'))+';return flush')()
 const box=(at,half,paint,o={})=>({id:16,at,half,paint,end:1,style:0,shine:.25,metal:0,spin:0,f:[1,0,0],r:[0,1,0],u:[0,0,1],...o})
 const lifts=(...parts)=>{flush(parts);return parts.map(p=>p.lift)}
 const board=box([0,0,0],[2,1,.1],1),stripe=box([0,0,.05],[2.5,.1,.05],2)
 assert.deepEqual(lifts(board,stripe),[0,1],'a stripe flush with its board');assert.deepEqual(lifts(stripe,board),[1,0],'in either order')
 assert.deepEqual(lifts(board,stripe,box([0,0,.09],[.05,.05,.01],3)),[0,1,2],'and a stud flush with both')
 assert.deepEqual(lifts(board,box([0,0,.06],[2.5,.1,.05],2)),[0,0],'one that stands out needs nothing')
 assert.deepEqual(lifts(board,box([0,0,.05],[2.5,.1,.05],1)),[0,0],'nor does one of the same colour')
 assert.deepEqual(lifts(board,box([5,0,.05],[1,.1,.05],2)),[0,0],'nor one beside it')
 assert.deepEqual(lifts(board,box([0,0,.2],[1,.5,.1],2)),[0,0],'nor one that stands on it')
 assert.deepEqual(lifts(board,box([0,0,.05],[.2,.2,.05],2,{id:18})),[0,1],'a round end counts too')
 const big=n=>{const t=performance.now();flush(Array.from({length:n},(_,i)=>box([i%22,i/22|0,0],[.5,.5,.1],i)));return performance.now()-t},took=Math.min(big(485),big(485))
 assert(took<500,`a big model takes a moment at most, not ${took|0} ms`);console.log('flush of 485 parts',took|0,'ms')
 // A model may repeat a part exactly. One of the two has to win every time.
 const twins=lifts(board,box([0,0,0],[2,1,.1],2));assert.notEqual(twins[0],twins[1])
}
console.log('Parts far from home passed. The farthest any was from its place:',worst.toFixed(4),'m')
