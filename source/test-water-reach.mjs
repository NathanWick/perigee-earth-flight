// Detailed waves reach 192 m through a second, coarser ring, and the
// inspection map can widen to 321 m. Neither may alter the simulation.
import assert from 'node:assert/strict'
import {m} from './earth-fixture.mjs'
m.worldStreams(1);m.liveFlow(1)
const c=new Float32Array(m.memory.buffer,m.config(),256)
const save=()=>Array.from({length:8},(_,k)=>Buffer.from(new Uint8Array(m.memory.buffer,m.waterPort(),m.saveWater(k)*32).slice()))
let clock=0
// Level camera with a slight dip. Returns the wave vertices in metres
// east, ahead of the lens and above the waterline.
function look(x,y,h,yaw=0){
 const u=Math.cos(yaw),v=Math.sin(yaw),dip=.1,r=Math.sqrt(1-dip*dip)
 c.set([x,y,h,clock+=1/60,0,-1,1.23,u,-v,0,v*dip,u*dip,r,v*r,u*r,-dip,0])
 c[20]=0;c[128]=c[131]=1;c[21]=m.terrainLevel(x,y);c[22]=h
 m.prepareFrame(1280,720,2,0);m.visualPass(9)
 const end=m.triangles()*3,n=m.waveVertices()
 const a=new Float32Array(m.memory.buffer,m.geometry()+(end-n)*16,n*4),out=[]
 for(let i=0;i<a.length;i+=4){
  const [right,up,front]=[a[i],a[i+1],a[i+2]]
  out.push([right,front*r+up*dip,up*r-front*dip+h])
 }
 return out
}
const settle=(...view)=>{let a;for(let i=0;i<16;i++)a=look(...view);return a}
const range=p=>Math.hypot(p[0],p[1])
for(const [name,x,y,h,yaw] of [['Pearl Lagoon',7060,130,8,1.57],['Pacific',-515483,-50000,6,0]]){
 m.resetWorld()
 const first=look(x,y,h,yaw),full=settle(x,y,h,yaw)
 const far=full.filter(p=>range(p)>120)
 assert(far.length>300,name+' has no detailed water past 120 m')
 assert(Math.max(...full.map(range))<200)
 // The first frame after arriving is already complete.
 assert(first.filter(p=>range(p)>120).length>.9*far.length)
 // Far troughs stay clear of the level surface drawn by the land pass.
 const low=Math.min(...far.map(p=>p[2]+(p[0]**2+p[1]**2)/12742000))
 assert(low>-.12,name+' trough at '+low)
 // The join is continuous. Both levels meet along an 88 m square.
 const bins=new Set(full.filter(p=>Math.abs(p[0])<12&&p[1]>70&&p[1]<120).map(p=>Math.floor(p[1]/5)))
 assert(bins.size>=9,name+' has a gap at the join')
 console.log(name,'vertices',full.length,'past 120 m',far.length,'lowest trough',low.toFixed(3))
}
// A front crossing the outer ring must appear without moving the camera.
m.resetWorld()
const x=36,y=138
assert.equal(settle(x,y-150,12).length,0,'dry meadow')
for(let i=0;i<12;i++)assert(m.pourWater(x,y,3000))
for(let i=0;i<40;i++)m.flowStep(.25)
const early=settle(x,y-150,12).length
for(let i=0;i<280;i++)m.flowStep(.25)
const later=settle(x,y-150,12).length
assert(early>0&&later>early,'distant flood did not redraw: '+[early,later])
// Resizing and reading the map leaves every saved byte alone.
const before=save()
const wet=(span,east,north)=>{
 const mid=span>>1,row=mid-north
 return new Uint8Array(m.memory.buffer,m.floodMap(row,1)+4*(row*span+mid+east),4)[2]===252
}
m.floodFocus(x,y)
assert.equal(m.floodSpan(161),161)
const points=[[0,0],[40,-30],[-60,20],[70,70]],close=points.map(p=>wet(161,...p))
assert(close[0])
assert.equal(m.floodSpan(321),321)
assert.deepEqual(points.map(p=>wet(321,...p)),close,'the wide map moved')
let outside=0
for(let j=-160;j<=160;j+=2)for(let i=-160;i<=160;i+=2)if(Math.max(Math.abs(i),Math.abs(j))>80){
 const flooded=m.floodAt(x+i,y+j)>.003
 assert.equal(wet(321,i,j),flooded,'map disagrees at '+[i,j]);outside+=flooded
}
assert(outside>20,'flood should extend past the close map: '+outside)
assert.equal(m.floodSpan(161),161)
assert(wet(161,0,0))
assert.deepEqual(save(),before,'views must not change the water ledger')
console.log('Distant front',early,'to',later,'vertices · wide map agrees at',outside,'outer points · saves untouched')
