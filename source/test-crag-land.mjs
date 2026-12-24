// Rocky outlines on far mountains (source/crag-land.h) are drawn only. The
// real ground, everything close to the player and the seams stay as they were.
import assert from 'node:assert/strict'
import {m} from './earth-fixture.mjs'
m.worldLand(1)
const c=new Float32Array(m.memory.buffer,m.config(),256),W=1280,H=720
const near=new Int32Array(m.memory.buffer,m.batches(),12),far=new Int32Array(m.memory.buffer,m.terrainBands(),4)
m.enableWalkTrees();m.renderRange(2);m.detailRange(1)
let time=0
// The village with the ridge to the north, and a deep valley.
const places=[[-40,-120,60,.12],[-56,2322,1.72,.15]]
function frame(x,y,h,pitch){
 const yaw=x===-40?.45:2.62,cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch)
 c.fill(0);c.set([x,y,m.elevation(x,y)+h,time+=.2,0,-1,1.235,cy,-sy,0,-sy*sp,-cy*sp,cp,sy*cp,cy*cp,sp])
 c[20]=c[128]=c[131]=c[144]=1;c[22]=h
 c.set([.6,-.5,.62,.8,1,.6,-.5,.62,0],170)
 m.prepareFrame(W,H,4,0)
}
// Every corner of the ground by its place on the chart, the higher one where a
// river tile meets a plain one, and the open edges.
function ground(x,y,h){
 const eye=[c[0],c[1],c[2]],R=c.slice(7,10),U=c.slice(10,13),F=c.slice(13,16),nodes=new Map(),edges=new Map();let count=0
 for(const [a,k] of [[near[2],near[3]],[far[0],far[1]],[far[2],far[3]]]){
  if(a<0||!k)continue
  const p=new Float32Array(m.memory.buffer,m.geometry()+16*a,4*k);count+=k
  const name=i=>{const q=j=>eye[j]+R[j]*p[4*i]+U[j]*p[4*i+1]+F[j]*p[4*i+2],s=[Math.round(2*q(0))/2,Math.round(2*q(1))/2]
   const z=q(2),was=nodes.get(s+'');if(!was||was[2]<z)nodes.set(s+'',[...s,z]);return s+''}
  for(let i=0;i<k;i+=3){const n=[name(i),name(i+1),name(i+2)]
   for(let e=0;e<3;e++){const u=n[e],v=n[(e+1)%3],key=u<v?u+' '+v:v+' '+u;edges.set(key,(edges.get(key)||0)+1)}}
 }
 let seam=0,joins=0
 const open=[...edges].filter(q=>q[1]===1).map(q=>q[0].split(' ')),mid=new Map(open.map(q=>{const [u,v]=q.map(k=>nodes.get(k));return [[(u[0]+v[0])/2,(u[1]+v[1])/2]+'',(u[2]+v[2])/2]}))
 for(const key of new Set(open.flat())){const z=mid.get(key);if(z===undefined)continue
  const q=nodes.get(key),d=Math.hypot(q[0]-x,q[1]-y);if(d>6000)continue
  joins++;seam=Math.max(seam,Math.abs(q[2]-z)/d)}
 return {nodes,count,seam,joins}
}
// The far ground is only made anew when something changes, so flip the switch.
function redraw(on,...view){for(const v of [on,1-on,on]){m.cragLand(v);frame(...view)}}
assert.equal(m.cragLand(-1),1,'on unless the player says otherwise')
for(const [x,y,h,pitch] of places){
 // River water settles in over a few seconds.
 for(let i=0;i<4;i++)redraw(0,x,y,h,pitch)
 const spots=[];for(let i=0;i<400;i++)spots.push([x+Math.cos(i*2.4)*i*9,y+Math.sin(i*2.4)*i*9])
 const pictures=[1,0].map(on=>{redraw(on,x,y,h,pitch);return {...ground(x,y,h),real:spots.map(q=>m.elevation(...q))}})
 const [rocky,plain]=pictures
 assert.deepEqual(rocky.real,plain.real,'the ground itself moved')
 let raised=0,most=0
 for(const [key,q] of plain.nodes){
  const r=rocky.nodes.get(key);if(!r)continue
  const lift=r[2]-q[2],d=Math.max(Math.abs(q[0]-x),Math.abs(q[1]-y))
  assert(lift>-.02-d*1e-5,'never below the real ground, which hides things: '+lift)
  if(d<310)assert(Math.abs(lift)<.02,'close to the player the picture is the real ground: '+lift+' at '+d)
  if(lift>1){raised++;most=Math.max(most,lift/d)}
 }
 assert(raised>20,'no crags in sight: '+raised);assert(most<.16,'a crag stands too tall '+most)
 assert(rocky.joins>100&&rocky.seam<Math.max(.0007,plain.seam*1.1),'open seam '+rocky.seam+' was '+plain.seam)
 assert(rocky.count<plain.count+250000,'more corners than allowed: '+(rocky.count-plain.count))
 // Switched off, the picture is the old one, and on again the same as before.
 redraw(1,x,y,h,pitch)
 assert.equal(ground(x,y,h).count,rocky.count)
 console.log('crags at',x,y+':',raised,'corners raised, seam',rocky.seam.toExponential(1),'(was '+plain.seam.toExponential(1)+'),',rocky.count-plain.count,'more corners')
}
// Rock and snow follow a slope that every corner carries. On a hillside by
// Pinecrest they once followed each flat triangle and drew squares. With the
// crags on or off, all corners at one place must name about the same slope.
for(const on of [1,0]){
 const x=-1411.5,y=-1044.2,h=19.1;redraw(on,x,y,h,.3)
 const [a,k]=[near[2],near[3]],p=new Float32Array(m.memory.buffer,m.geometry()+16*a,4*k),ink=new Uint32Array(p.buffer,p.byteOffset,4*k)
 const eye=[c[0],c[1]],R=c.slice(7,10),U=c.slice(10,13),F=c.slice(13,16),codes=new Map();let coded=0,all=0,apart=0,off=0
 for(let i=0;i<k;i++){
  const q=j=>eye[j]+R[j]*p[4*i]+U[j]*p[4*i+1]+F[j]*p[4*i+2],u=q(0),v=q(1)
  if(Math.hypot(u-x,v-y)>60)continue
  const code=ink[4*i+3]>>>24;all++;if(code<209||code>239)continue
  coded++;const key=Math.round(2*u)+' '+Math.round(2*v),was=codes.get(key)??code;codes.set(key,code);apart=Math.max(apart,Math.abs(code-was))
 }
 let n=0
 for(const [key,code] of codes){if(n++%97)continue
  const [u,v]=key.split(' ').map(q=>q/2),z=(a,b)=>m.elevation(u+a,v+b),real=Math.hypot(z(4,0)-z(-4,0),z(0,4)-z(0,-4))/8
  off=Math.max(off,Math.abs(Math.min(1.5,real)-(code-209.5)/20))}
 assert(coded>.97*all&&codes.size>1000,'corners close by without a slope: '+(all-coded)+' of '+all)
 assert(apart<=3,'a jump in slope where rings meet: '+apart)
 assert(off<.3,'not the slope of the place: '+off)
 console.log('slope close by, crags',on?'on:':'off:',codes.size,'places, largest jump',apart,'of 30, error',off.toFixed(2))
}
console.log('rocky outlines: the ground stays where it is, close by and at every seam')
