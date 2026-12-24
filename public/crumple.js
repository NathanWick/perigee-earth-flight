// What a hard hit does to bodywork. The body sits in a coarse cage of cells.
// A blow pushes the cells around it inward, and every panel follows the cage,
// so any vehicle dents where it was struck. Deep damage tears parts loose and
// hands them to pieces.js. Damage lasts for the session and is never saved.
const crumple=(()=>{
 const limit=(n,a,b)=>Math.max(a,Math.min(n,b))
 // Cells along the body, across it and up. Same cage as source/crumple.h.
 const size=[8,5,4],low=[-2.8,-1.4,0],high=[2.8,1.4,2.4],count=size[0]*size[1]*size[2]
 const at=(k,i)=>low[k]+(high[k]-low[k])*i/(size[k]-1)
 const parts={wheel0:0,wheel1:1,wheel2:2,wheel3:3,hood:4,front:5,rear:6,left:7,right:8,engine:9}
 // Below this speed a bumper springs back. Above it metal folds, and the
 // force grows with depth. A trunk or post bites deeper than a flat wall.
 const firm=2.3
 const depthLimit=[.85,.7,.34,.34]
 const fresh=()=>({cage:new Float32Array(count*3),crush:[0,0,0,0],lost:0,condition:things.whole('vehicle'),dead:false,stamp:1})
 const of=b=>b.wreck??=fresh()
 // Push the cage at a point of the body, in metres forward, right and up.
 // Reach is how far the fold travels into the body along the push.
 function dent(b,point,dir,depth,radius=.7,reach=1.5){
  if(!(depth>1e-4))return
  const q=of(b),v=q.cage
  let n=0
  for(let i=0;i<size[0];i++)for(let j=0;j<size[1];j++)for(let k=0;k<size[2];k++,n+=3){
   const d=[at(0,i)-point[0],at(1,j)-point[1],at(2,k)-point[2]]
   const into=d[0]*dir[0]+d[1]*dir[1]+d[2]*dir[2]
   const off=Math.hypot(d[0]-into*dir[0],d[1]-into*dir[1],d[2]-into*dir[2])
   const w=Math.exp(-((off/radius)**2))*(into<0?1:Math.max(0,1-into/reach))
   if(w<.01)continue
   for(let a=0;a<3;a++)v[n+a]=limit(v[n+a]+dir[a]*depth*w,-.95,.95)
  }
  q.stamp++
 }
 // The side of the body that faces a push along this local direction.
 const faceOf=(nf,nl)=>Math.abs(nf)>=Math.abs(nl)*.8?nf<0?0:1:nl<0?3:2
 const crushOf=(b,face)=>b.wreck?.crush[face]||0
 // How much each metre of folding slows the body, per second. Measured cars set
 // it: a Cybertruck folds .445 m against a flat wall at 35 mph and .188 m on a
 // pole from the side at 20 mph (NHTSA), pickups .8 m on a pole at 30 mph (FHWA).
 const stiff=(spec,narrow,face=0)=>(spec.stiff||34)*(narrow?face<2?.4:1.03:1)
 // Deceleration of the body while this face folds, in m/s² for its mass.
 const resist=(spec,depth,narrow,face)=>{
  const k=stiff(spec,narrow,face)
  return k*(firm+k*depth)
 }
 function fold(b,face,point,dir,depth,radius){
  const q=of(b),room=depthLimit[face]-q.crush[face],d=Math.min(depth,room)
  if(d<=0)return 0
  q.crush[face]+=d
  dent(b,point,dir,d*1.05,radius,face<2?1.9:1.1)
  return d
 }
 const has=(b,name)=>!!(b.wreck&&b.wreck.lost>>parts[name]&1)
 function lose(b,name){
  const q=of(b)
  // The body of a street car is one piece.
  if(q.lost>>parts[name]&1||typeof buggy!=='undefined'&&buggy.specs[b.kind]?.car)return false
  q.lost|=1<<parts[name];q.stamp++
  const part=partOf(name)
  if(part)q.condition[part]=0
  return true
 }
 // The parts a vehicle cannot do without, in the order of things.bodies.
 const partOf=name=>name==='engine'?1:name.startsWith('wheel')?2+Number(name[5]):0
 // A burst tire leaves the wheel on its rim.
 const flat=(b,i)=>!!b.wreck&&!b.wreck.condition[2+i]&&!(b.wreck.lost>>i&1)
 // How much of its hold on the road is left. A missing wheel holds nothing.
 const grip=b=>b.wreck?things.able('vehicle',b.wreck.condition).move-.11*(4-wheels(b)):1
 // More bad wheels on one side pull that way. Below 0 is to the left.
 const pull=b=>b.wreck?[0,1,2,3].reduce((n,i)=>n+(i%2?1:-1)*(b.wreck.lost>>i&1?1.6:flat(b,i)?1:0),0):0
 // Something small and fast lands on one part.
 function pierce(b,part,by){
  const q=of(b),hit=things.harm('vehicle',q.condition,part,by,100)
  q.stamp++
  if(hit.ends)q.dead=true
  return hit
 }
 const wheels=b=>b.wreck?[0,1,2,3].filter(i=>!(b.wreck.lost>>i&1)).length:4
 // Which parts have torn loose by now, at this speed of the crash in m/s. The
 // side tells left from right. Hubs outlast the bodywork: in crash tests the
 // wheels stay on. One only goes when something narrow hits it squarely from
 // about 64 km/h, or in any crash far beyond what cars are tested at.
 function torn(b,face,side,speed){
  const c=of(b).crush[face],out=[],take=n=>{if(lose(b,n))out.push(n)}
  const square=face<2?Math.abs(side)>.75:Math.abs(Math.abs(side)-1.75)<.6,hub=speed>(square?17:30)
  if(face===0){
   if(c>.3)take('front')
   if(c>.42&&speed>16)take('hood')
   if(c>.7&&hub)take(side<0?'wheel0':'wheel1')
   if(c>.74&&speed>25)take('engine')
  }else if(face===1){
   if(c>.3)take('rear')
   if(c>.6&&hub)take(side<0?'wheel2':'wheel3')
  }else{
   if(c>.2)take(face===2?'left':'right')
   if(c>.3&&hub)take((face===2?['wheel0','wheel2']:['wheel1','wheel3'])[side<0?1:0])
  }
  const q=b.wreck
  if(!q.dead&&(q.crush[0]>.6||q.crush[0]>.3&&speed>14||has(b,'engine')||wheels(b)<3))q.dead=true
  return out
 }
 const buffers=new WeakMap()
 // Slot 0 is the vehicle being driven. The others follow the parked rows.
 function draw(m,slot,b){
  if(!m.dentCage)return
  let v=buffers.get(m)
  if(!v||v.data.buffer!==m.memory.buffer)buffers.set(m,v={data:new Float32Array(m.memory.buffer,m.dentCage(),13*(2+3*count)),seen:[]})
  const q=b?.wreck,key=q?q:null,start=slot*(2+3*count)
  if(v.seen[slot]?.key===key&&v.seen[slot]?.stamp===q?.stamp)return
  v.seen[slot]={key,stamp:q?.stamp}
  v.data[start]=+!!q;v.data[start+1]=q?.lost||0
  if(q)v.data.set(q.cage,start+2)
 }
 return {firm,stiff,parts,dent,fold,faceOf,crushOf,resist,torn,lose,has,wheels,flat,grip,pull,pierce,draw,of,count,size}
})()
globalThis.crumple=crumple
