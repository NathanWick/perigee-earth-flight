// The middle and far terrain rings are drawn ahead of time, a part of a row
// per call, around a point the camera has yet to reach. The finished ground
// must join without gaps and look like the ground that a frame draws itself,
// at walking pace and far above the speeds where this used to stop.
import assert from 'node:assert/strict'
const load=async tag=>(await import('./earth-fixture.mjs?'+tag)).m
const plain=await load('plain'),ahead=await load('ahead')
function setup(m){
 const c=new Float32Array(m.memory.buffer,m.config(),256)
 const near=new Int32Array(m.memory.buffer,m.batches(),12),far=new Int32Array(m.memory.buffer,m.terrainBands(),4)
 m.seedPark();m.enableWalkTrees();m.renderRange(2);m.detailRange(1)
 // What the graphics card holds: near, middle and far ground by chart position.
 const held=[null,null,null]
 const frame=(x,y,h,t,speed=0)=>{
  c.set([x,y,h,t,0,-1,1.235,1,0,0,0,.2,.9798,0,.9798,-.2,0])
  c[20]=c[128]=c[131]=c[144]=1;c[21]=0;c[22]=h;c[129]=speed
  c.set([1,-.6,0,.8,1,1,-.6,0,.8,0],170)
  m.prepareFrame(1280,720,4,0)
  return [near.subarray(2,4),far.subarray(0,2),far.subarray(2,4)].map(([from,size],i)=>{
   if(from<0)return false
   const vertices=size?m.weld(from,size,0):0,at=m.geometry()+16*from
   const p=new Float32Array(m.memory.buffer,at,4*vertices),k=new Uint32Array(m.memory.buffer,at,4*vertices)
   const place=new Float64Array(3*vertices),tone=new Uint32Array(vertices)
   for(let j=0;j<vertices;j++){
    place[3*j]=x+p[4*j];place[3*j+1]=y+.2*p[4*j+1]+.9798*p[4*j+2];place[3*j+2]=h+.9798*p[4*j+1]-.2*p[4*j+2];tone[j]=k[4*j+3]
   }
   held[i]={place,tone,index:new Uint32Array(m.memory.buffer,m.framebuffer(),size).slice()}
   return true
  })
 }
 return {m,frame,held}
}
// Corners by chart position. Every corner lies on a whole half metre here.
const spot=(place,j)=>Math.round(2*place[3*j])/2+','+Math.round(2*place[3*j+1])/2
const corners=parts=>{
 const all=new Map()
 for(const {place,tone,index} of parts)for(const j of index)all.set(spot(place,j),[place[3*j+2],tone[j]])
 return all
}
// Every open edge has to lie along another one. An edge of the finer side is
// half of an edge of the coarser side.
function gaps(parts,x,y,h,reach){
 const nodes=corners(parts),edges=new Map()
 for(const {place,index} of parts){
  const name=j=>spot(place,j)
  for(let k=0;k<index.length;k+=3)for(let e=0;e<3;e++){
   const a=name(index[k+e]),b=name(index[k+(e+1)%3]);if(a===b)continue
   const key=a<b?a+' '+b:b+' '+a;edges.set(key,(edges.get(key)||0)+1)
  }
 }
 const open=[...edges].filter(([,n])=>n===1).map(([key])=>key.split(' ').map(p=>p.split(',').map(Number)))
 const mid=new Map(open.map(([a,b])=>[(a[0]+b[0])/2+','+(a[1]+b[1])/2,[a,b]]))
 let worst=0,joins=0
 for(const [a,b] of open)for(const p of [a,b]){
  const across=mid.get(p+'');if(!across)continue
  const d=Math.max(Math.abs(p[0]-x),Math.abs(p[1]-y));if(d>reach)continue
  const [u,v]=across.map(q=>nodes.get(q+'')[0]),z=nodes.get(p+'')[0]
  joins++;worst=Math.max(worst,Math.abs(z-(u+v)/2)/Math.hypot(p[0]-x,p[1]-y,h-z))
 }
 return {worst,joins}
}
let clock=0
const a=setup(plain),b=setup(ahead),verbose=process.argv.includes('-v')
// Rocky outlines (crag-land.h) stand a little differently for each eye, by a few
// milliradians here and there. The ground below them must not.
for(const rocks of [0,1])for(const [x,y0,h,v,climb] of [[3600,-300,320,66,0],[-900,700,120,40,0],[3600,-140,700,20,40],[-900,700,150,250,0],[3600,-300,900,700,0]]){
 let whole=0,middle=0,own=0
 plain.cragLand(rocks);ahead.cragLand(rocks)
 for(let i=0;i<120;i++){
  const y=y0+i*v/60,z=h+i*climb/60
  clock+=1/60
  const [,mid,far]=b.frame(x,y,z,clock,Math.hypot(v,climb))
  let work=0
  while(b.m.warmTerrain(400,0,v,climb)>0)assert(++work<3000,'the survey ends')
  while(b.m.warmBands(0,v,climb))assert(++work<30000,'preparation ends')
  if(!mid&&!far||!i)continue
  // Drawn whole ahead of time: the ground behind the camera is there too.
  const behind=b.held[2].place.some((n,j)=>j%3===1&&n<y-2000)
  if(mid&&b.held[1].place.some((n,j)=>j%3===1&&n<y-200))middle++
  if(far){if(behind)whole++;else own++}
  const {worst,joins}=gaps(b.held.filter(part=>part?.index.length),x,y,z,3000)
  // The other engine only sees this one view, so it draws every ring itself.
  a.m.renderRange(2);a.frame(x+4e4,y,z,clock);a.frame(x,y,z,clock,rocks*Math.hypot(v,climb))
  // Its own rings hold only the part in view.
  const seen=e=>new Map([...corners(e.held.slice(1))].filter(([k])=>{const [u,n]=k.split(',').map(Number);return n>y+100&&Math.abs(u-x)<.8*(n-y)}))
  const p=seen(a),q=seen(b)
  let shared=0,fixed=0,high=0,tone=0
  for(const [k,[z1,c]] of q){
   const w=p.get(k);if(!w)continue
   shared++
   const [e,n]=k.split(',').map(Number)
   // A pixel spans about a milliradian. Every second corner blends into the
   // next ring by its distance from the centre, which is not the same. The
   // others never move.
   const far=Math.max(Math.abs(e-x),n-y),grid=far<900?64:far<4000?256:1024
   if(e%grid||n%grid)continue
   fixed++
   if(Math.abs(w[0]-z1)/Math.hypot(e-x,n-y,z-z1)>.001)high++
   let d=0;for(let s=0;s<24;s+=8)d=Math.max(d,Math.abs((w[1]>>s&255)-(c>>s&255)))
   if(d>12)tone++
  }
  if(verbose)console.log(h,v,i,far?'far':'',mid?'middle':'','gap',worst.toFixed(5),'of',joins,'shared',shared,'of',p.size,q.size,'fixed',fixed,'height',(high/fixed).toFixed(4),'colour',(tone/fixed).toFixed(4))
  assert(joins>40,'the rings meet')
  assert(worst<.0007,'a gap of '+worst+' between two rings')
  assert(shared>.75*Math.min(p.size,q.size),'the same ground')
  assert(fixed>300&&high<(rocks?.08:.01)*fixed&&tone<(rocks?.1:.06)*fixed,`${high} heights and ${tone} colours of ${fixed}`)
 }
 assert(whole>=1&&middle>=2,`${whole} far and ${middle} middle sets were ready`)
 assert(own<=1,`${own} frames still drew the horizon themselves at ${v} m/s`)
}
console.log('ok')
