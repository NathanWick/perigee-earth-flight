// A cave runs on as far as its air does. Nothing closes it off a fixed distance
// from the player, there are no gaps where fine rock meets the coarser rock
// further away, and what is seen far ahead is still there on the way to it.
import assert from 'node:assert/strict'
import {m} from './earth-fixture.mjs'
const c=new Float32Array(m.memory.buffer,m.config(),256),ranges=new Int32Array(m.memory.buffer,m.batches(),12)
m.terrainBands()
let time=1
// Stand in a gallery and take the resident rock, in metres around the eye.
function stand(x,y,z,frames=1){
 let rock
 for(let i=0;i<frames;i++){
  c.fill(0);c[20]=c[128]=c[131]=1
  c.set([x,y,1.72,time+=1/60,0,-1,1.19,1,0,0,0,0,1,0,1,0]);c[21]=z
  m.prepareFrame(960,540,2,0)
  if(ranges[4]>=0){
   const at=m.geometry()+16*ranges[4],n=ranges[5],v=new Float32Array(m.memory.buffer,at,4*n)
   // Camera axes here are east, up and north.
   rock=new Float32Array(3*n);for(let k=0;k<n;k++){rock[3*k]=v[4*k];rock[3*k+1]=v[4*k+2];rock[3*k+2]=v[4*k+1]}
  }
  for(let k=0;k<10;k++)m.visualPass(k)
  m.finishFrame()
 }
 return rock
}
// Distance to the first face along each of a full circle of directions, Infinity for none.
const turns=720,dips=[-.12,-.06,-.03,0,.03,.06,.1,.16,.25,.4],rays=[]
for(let a=0;a<turns;a++)for(const e of dips)rays.push([Math.sin(a*2*Math.PI/turns)*Math.cos(e),Math.cos(a*2*Math.PI/turns)*Math.cos(e),Math.sin(e)])
function look(rock,from){
 const best=new Float64Array(rays.length).fill(Infinity),unit=turns/2/Math.PI
 for(let i=0;i<rock.length;i+=9){
  const ax=rock[i]-from[0],ay=rock[i+1]-from[1],az=rock[i+2]-from[2]
  const ux=rock[i+3]-rock[i],uy=rock[i+4]-rock[i+1],uz=rock[i+5]-rock[i+2],vx=rock[i+6]-rock[i],vy=rock[i+7]-rock[i+1],vz=rock[i+8]-rock[i+2]
  const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,h=ax*nx+ay*ny+az*nz,s=nx*nx+ny*ny+nz*nz
  // Only the directions that this face spans. One overhead spans them all.
  const p=Math.atan2(ax,ay)*unit;let q=Math.atan2(ax+ux,ay+uy)*unit-p,r=Math.atan2(ax+vx,ay+vy)*unit-p
  q-=turns*Math.round(q/turns);r-=turns*Math.round(r/turns)
  let first=Math.ceil(p+Math.min(0,q,r)-.01),last=Math.floor(p+Math.max(0,q,r)+.01)
  if(Math.hypot(ax,ay)<8){first=0;last=turns-1}
  for(let a=first;a<=last;a++)for(let e=0;e<dips.length;e++){
   const k=((a%turns)+turns)%turns*dips.length+e,d=rays[k],w=d[0]*nx+d[1]*ny+d[2]*nz;if(Math.abs(w)<1e-12)continue
   const t=h/w;if(t<=.05||t>=best[k])continue
   const x=t*d[0]-ax,y=t*d[1]-ay,z=t*d[2]-az
   const f=(y*vz-z*vy)*nx+(z*vx-x*vz)*ny+(x*vy-y*vx)*nz,g=(uy*z-uz*y)*nx+(uz*x-ux*z)*ny+(ux*y-uy*x)*nz
   if(f>=-1e-6*s&&g>=-1e-6*s&&f+g<=1.000001*s)best[k]=t
  }
 }
 return [...best]
}
// Close to home, Nathan's cave 19,000 km away where floats skip metres, and a great hall.
const sites=[['tube',-131072,0,1000,0],['far',19021620,721403,436,1],['hall',-131072,0,2560,0]]
for(const [name,mx,my,row,lane] of sites){
 const y=my+row,x=m.tubePath(mx,y,lane),z=m.footing(x,y,m.tubeBed(x,y)-(lane?14:0)+.5)
 assert(m.ceiling(x,y,z)<9999,name+': not underground')
 const rock=stand(x,y,z);assert(m.farRock(0),name+': the cave further off is missing')
 const seen=look(rock,[0,0,0])
 const open=seen.filter(d=>d===Infinity).length
 assert(open<=rays.length*.0005,`${name}: ${open} of ${rays.length} sight lines leave the rock`)
 let reach=0;for(let i=0;i<rock.length;i+=3)reach=Math.max(reach,Math.hypot(rock[i],rock[i+1]))
 assert(reach>200,`${name}: the rock ends ${reach.toFixed()} m away`)
 // Walk on. What was seen beyond the fine rock has to stay where it was.
 const step=9,y2=y+step,x2=m.tubePath(mx,y2,lane),z2=m.footing(x2,y2,z+1)
 const later=stand(x2,y2,z2,3),shift=[Math.fround(x)-Math.fround(x2),Math.fround(y)-Math.fround(y2),z-z2]
 const again=look(later,shift);let far=0,moved=0
 seen.forEach((d,k)=>{if(d>75&&d<230){far++;if(Math.abs(d-again[k])>6)moved++}})
 assert(moved<=Math.max(2,far*.2),`${name}: ${moved} of ${far} distant sight lines changed`)
 console.log(name.padEnd(5),'rock to',reach.toFixed(),'m, farthest sight line',Math.max(...seen.filter(isFinite)).toFixed(),'m,',far,'beyond 75 m, changed after a walk:',moved,'faces',rock.length/9)
}
