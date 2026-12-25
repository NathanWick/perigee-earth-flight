// A standing tree nearby is an instance of a shared model. The first cut makes
// it a mesh of its own. That mesh must be the same tree: not turned, widened,
// recoloured or grown again, in every species.
import assert from 'node:assert/strict'
import {m} from './earth-fixture.mjs'
const c=new Float32Array(m.memory.buffer,m.config(),256)
const total=m.enableWalkTrees(),groups=m.walkGroups()
const length=new Int32Array(m.memory.buffer,m.walkLengths(),groups)
const counts=new Int32Array(m.memory.buffer,m.walkCounts(),groups)
const models=new Float32Array(m.memory.buffer,m.walkModels(),7*total)
const batch=new Int32Array(m.memory.buffer,m.batches(),12)
c[128]=c[131]=c[20]=1
c.set([1,-.6,-.42,.67,1,.45,-.6,-.42,.67],170)
const smooth=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)}
const H=14,X=0,Y0=175
function look(y){
 c.set([X,y,1.72,c[3]+1/30,0,0,1.235,1,0,0,0,0,1,0,1,0,0]);c[21]=m.walkHeight(X,y);c[22]=1.72
 m.render(960,600,2,0)
}
// Points of the crown in metres east, up and north of the root.
function shared(y,dist){
 const n=m.walkVisible(),sites=new Float32Array(m.memory.buffer,m.walkSites(),12*n)
 let i=0
 for(let k=0;k<groups;k++)for(let j=0;j<counts[k];j++,i+=12){
  const [bx,by,bz,h,,,,turn,width,girth]=sites.slice(i,i+12)
  if(Math.hypot(bx,by-dist)>.05)continue
  const start=length.slice(0,k).reduce((a,b)=>a+b,0),out=[]
  for(let v=start;v<start+length[k];v++){
   const [a,b,z]=models.slice(7*v,7*v+3),spread=girth+(width-girth)*smooth(.04,.17,Math.hypot(a,b))
   out.push([h*spread*(a*Math.cos(turn)-b*Math.sin(turn)),h*z,h*spread*(a*Math.sin(turn)+b*Math.cos(turn))])
  }
  root=bz
  return out
 }
}
let root
function own(y,dist){
 const [start,n]=batch.slice(8,10),v=new Float32Array(m.memory.buffer,m.geometry()+16*start,4*n),out=[]
 for(let i=0;i<v.length;i+=4){
  const p=[v[i],v[i+1]-root,v[i+2]-dist]
  if(Math.hypot(p[0],p[2])<H*.9&&p[1]<H*1.4)out.push(p)
 }
 return out
}
const crown=l=>l.filter(p=>p[1]>H*.35)
function worst(from,to){
 let max=0,sum=0
 for(const p of from){
  let best=1e9
  for(const q of to){const d=(p[0]-q[0])**2+(p[1]-q[1])**2+(p[2]-q[2])**2;if(d<best)best=d}
  max=Math.max(max,best);sum+=Math.sqrt(best)
 }
 return [Math.sqrt(max),sum/from.length]
}
// Dead wood has no crown and is a mesh of its own, so it may not stand nearby. The
// planted tree itself has to be grown up.
function living(y){
 for(let dy=-15;dy<=15;dy+=3)for(let dx=-15;dx<=15;dx+=3){
  const v=new Float32Array(m.memory.buffer,m.woodNear(X+dx,y+dy,m.elevation(X+dx,y+dy)),769)
  for(let k=0;k<v[0];k++){const [stump,a,b,,h,lo,hi]=v.subarray(1+16*k,17+16*k);if(!stump&&(m.treeDead(hi*65536+lo,a,b)>=0||a===X&&b===y&&h<.9*H))return false}
 }
 return true
}
let checked=0
for(let kind=0;kind<16;kind++){
 let y=Y0+40*kind
 for(let k=0;k<60;k++,y+=7){m.clearGroundsTrees();if(m.groundsTree(X,y,H,kind)&&living(y))break}
 look(y-11)
 const before=shared(y-11,11)
 if(!before)continue
 assert.equal(kind===11?0:crown(own(y-11,11)).length,0,'the shared tree is not drawn twice')
 m.setCut(X,y,1.08);m.notch(X,y,Math.PI/2,.2)
 look(y-11)
 assert(!shared(y-11,11),'a wounded tree leaves the shared list')
 const a=crown(before),b=crown(own(y-11,11))
 const [,gap]=worst(a,b),[,extra]=kind===11?[0,0]:worst(b,a) // A neighbour reaches into plot 11.
 assert(b.length&&gap<.1&&extra<.1,`species ${kind} changes by ${gap.toFixed(3)} and ${extra.toFixed(3)} m at the first cut`)
 checked++
}
assert(checked>=15,'species checked '+checked)
console.log('First cut leaves the shape and turn of '+checked+' species alone')
