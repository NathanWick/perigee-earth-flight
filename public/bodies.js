// One set of physical bodies. Timber, vehicles and animals keep their own
// steering and suspension, then meet here: the same shapes, the same contact
// test and the same exchange of momentum, whichever of them moved first.
// Metres, kilograms, seconds. Axes are chart east, chart north and up.
// ---- What floats, and how deep ----------------------------------------------
// One calculation for a raft, a car, a ship, a tyre and a crate: a thing sinks
// until the water it pushes aside weighs as much as it does. A body is a list
// of parts: {size, low, half, round}, how much water one keeps out in cubic
// metres, the height of its middle and half its height. Kilograms and metres.
globalThis.buoyancy=(()=>{
 const WATER=1000*(globalThis.builtWorld?.sea??1)
 // A box that keeps out `sealed` of its room, from its lowest point up.
 const box=(length,width,tall,sealed=1)=>[{size:length*width*tall*sealed,mid:tall/2,half:tall/2}]
 const room=parts=>{let n=0;for(const p of parts)n+=p.size;return n}
 // Cubic metres under a waterline.
 function displaced(parts,line){
  let total=0
  for(const p of parts){
   const d=Math.max(-1,Math.min(1,(line-p.mid)/p.half))
   total+=p.size*(p.round?.5+(Math.asin(d)+d*Math.sqrt(1-d*d))/Math.PI:.5+.5*d)
  }
  return total
 }
 // The height of the waterline on it, or null for what goes under.
 function line(parts,kg,rho=WATER){
  const need=kg/rho
  if(!(room(parts)>need))return null
  let lo=Infinity,hi=-Infinity
  for(const p of parts){lo=Math.min(lo,p.mid-p.half);hi=Math.max(hi,p.mid+p.half)}
  if(parts.length===1&&!parts[0].round)return lo+(hi-lo)*need/parts[0].size
  for(let i=0;i<16;i++){const mid=(lo+hi)/2;if(displaced(parts,mid)<need)lo=mid;else hi=mid}
  return hi
 }
 // How hard water lifts what is wholly under, against its weight. Above 1 it
 // floats. Something solid only needs its density.
 const lift=(kg,parts,rho=WATER)=>rho*room(parts)/kg,solid=(density,rho=WATER)=>rho/density
 return {WATER,box,room,displaced,line,lift,solid}
})()
const physicalBodies=(()=>{
 // Weight in this world. A game can set `physicalBodies.pull` to make the Earth
 // feel like the Moon (.165), Mars (.38) or Jupiter (2.5). 1 is real.
 let pull=1
 const gravity=()=>typeof gravityHere==='function'?gravityHere():9.81*pull
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
 const limit=(n,a,b)=>Math.max(a,Math.min(n,b))
 // A hull is a rectangle on the ground with a floor and a roof. Both follow
 // the slope of the chassis. An optional profile lowers the bonnet and bed.
 function hull({x,y,yaw,length,width,z,low=0,high,pitch=0,roll=0,profile}){
  const sin=Math.sin(yaw),cos=Math.cos(yaw)
  const slope=(f,l)=>z+pitch*f+roll*l
  function roof(f){
   if(!profile)return high
   for(let i=1;i<profile.length;i++)if(f<=profile[i][0]||i===profile.length-1){
    const [a,p]=profile[i-1],[b,q]=profile[i]
    return p+(q-p)*limit((f-a)/(b-a),0,1)
   }
  }
  return {x,y,sin,cos,length,width,reach:Math.hypot(length,width),
   local:(u,v)=>[(u-x)*sin+(v-y)*cos,(u-x)*cos-(v-y)*sin],
   bottom:(f,l)=>slope(f,l)+low,top:(f,l)=>slope(f,l)+roof(f)}
 }
 // A rail can be stored on edge, with its long side as the width or the
 // thickness. Turn it to run along its length. The tests below follow that line.
 function lengthwise(p){
  if(!p[12])return p
  const d=[(p[3]-p[0])/2,(p[4]-p[1])/2,(p[5]-p[2])/2],l=Math.hypot(...d)
  if(l<1e-6)return p
  const a=d.map(v=>v/l),b=[p[9],p[10],p[11]]
  const c=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
  const run=Math.hypot(d[0],d[1]),wide=p[6]*Math.hypot(b[0],b[1]),thick=p[12]*Math.hypot(c[0],c[1])
  if(run>=Math.max(wide,thick)-1e-3)return p
  const turned=wide>=thick,k=turned?b:c,half=turned?p[6]:p[12],n=Array.from(p)
  for(let i=0;i<3;i++){
   const mid=p[i]+d[i]
   n[i]=mid-k[i]*half;n[3+i]=mid+k[i]*half
   if(turned)n[9+i]=a[i]
  }
  if(turned)n[6]=l
  else n[12]=l
  return n
 }
 // Separating axes in plan between a hull and a timber member. A leaning
 // member only counts where it passes through the height of the hull.
 // The normal points from the member toward the hull.
 function member(h,p,bounds,margin=.5){
  p=lengthwise(p)
  const size=p[6]+(p[12]||0),range=h.reach+size+margin
  if(Math.min(p[0],p[3])-range>h.x||Math.max(p[0],p[3])+range<h.x||
     Math.min(p[1],p[4])-range>h.y||Math.max(p[1],p[4])+range<h.y)return
  const dx=p[3]-p[0],dy=p[4]-p[1],dz=p[5]-p[2]
  const near=limit(((h.x-p[0])*dx+(h.y-p[1])*dy)/(dx*dx+dy*dy||1),0,1)
  if((p[0]+dx*near-h.x)**2+(p[1]+dy*near-h.y)**2>range*range)return
  const [f0,l0]=h.local(p[0],p[1]),[f1,l1]=h.local(p[3],p[4])
  const L=h.length+size+margin,W=h.width+size+margin
  let a=0,b=1
  for(const [at,d,w] of [[f0,f1-f0,L],[l0,l1-l0,W]]){
   if(Math.abs(d)<1e-9){if(Math.abs(at)>w)return;continue}
   const u=(-w-at)/d,v=(w-at)/d
   a=Math.max(a,Math.min(u,v));b=Math.min(b,Math.max(u,v))
  }
  if(a>b)return
  const box=bounds(p),thick=n=>box.extent(n)-.5*Math.abs(dx*n[0]+dy*n[1]+dz*n[2])
  const tall=thick([0,0,1])
  let from=2,to=-1
  for(let i=0;i<=8;i++){
   const t=a+(b-a)*i/8,f=f0+(f1-f0)*t,l=l0+(l1-l0)*t,z=p[2]+dz*t
   const u=limit(f,-h.length,h.length),v=limit(l,-h.width,h.width)
   if(z-tall<h.top(u,v)-.03&&z+tall>h.bottom(u,v)){from=Math.min(from,t);to=Math.max(to,t)}
  }
  if(to<from)return
  const A=[f0+(f1-f0)*from,l0+(l1-l0)*from],B=[f0+(f1-f0)*to,l0+(l1-l0)*to]
  let gap=-Infinity,nf=0,nl=0
  function axis(u,v){
   const n=[u*h.sin+v*h.cos,u*h.cos-v*h.sin,0],r=thick(n)
   const s=A[0]*u+A[1]*v,t=B[0]*u+B[1]*v,w=h.length*Math.abs(u)+h.width*Math.abs(v)
   const ahead=Math.min(s,t)-r-w,behind=-w-Math.max(s,t)-r
   const d=Math.max(ahead,behind)
   if(d>gap+1e-6){gap=d;const k=ahead>behind?-1:1;nf=k*u;nl=k*v}
  }
  axis(1,0);axis(0,1)
  const run=Math.hypot(B[0]-A[0],B[1]-A[1])
  if(run>.05)axis((B[1]-A[1])/run,(A[0]-B[0])/run)
  // The touching end of a member, or the middle of a flush face.
  const s=A[0]*nf+A[1]*nl,t=B[0]*nf+B[1]*nl
  const k=Math.abs(s-t)>.1*run?s>t?0:1:.5
  const at=from+(to-from)*k
  return {gap,nx:nf*h.sin+nl*h.cos,ny:nf*h.cos-nl*h.sin,
   x:p[0]+dx*at,y:p[1]+dy*at,z:p[2]+dz*at}
 }
 // A hull against an upright trunk, stump or boulder. The normal points from
 // the column toward the hull. A boulder is rounded and narrows with height.
 function column(h,o,margin=.5){
  const range=h.reach+o.r+margin
  if(Math.abs(o.x-h.x)>range||Math.abs(o.y-h.y)>range)return
  const [f,l]=h.local(o.x,o.y),u=limit(f,-h.length,h.length),v=limit(l,-h.width,h.width)
  const low=h.bottom(u,v)
  if(o.z>h.top(u,v)-.03||o.z+o.h<=low)return
  const r=o.rock?o.r*Math.sqrt(1-limit((low-.25-o.z)/o.h,0,1)**2):o.r
  const d=Math.hypot(f-u,l-v)
  let gap,nf=0,nl=0
  if(d>1e-6){gap=d-r;nf=(u-f)/d;nl=(v-l)/d}
  else if(Math.abs(f)-h.length>Math.abs(l)-h.width){gap=Math.abs(f)-h.length-r;nf=f>0?-1:1}
  else{gap=Math.abs(l)-h.width-r;nl=l>0?-1:1}
  const nx=nf*h.sin+nl*h.cos,ny=nf*h.cos-nl*h.sin
  return {gap,nx,ny,x:o.x+nx*r,y:o.y+ny*r,z:Math.max(o.z,Math.min(o.z+o.h,(low+h.top(u,v))/2))}
 }
 // Two hulls. The normal points from the second toward the first.
 function pair(a,b){
  if(Math.hypot(a.x-b.x,a.y-b.y)>a.reach+b.reach+.5)return
  const [f,l]=a.local(b.x,b.y),[u,v]=b.local(a.x,a.y)
  const pf=limit(f,-a.length,a.length),pl=limit(l,-a.width,a.width)
  const qf=limit(u,-b.length,b.length),ql=limit(v,-b.width,b.width)
  if(a.bottom(pf,pl)>b.top(qf,ql)-.03||b.bottom(qf,ql)>a.top(pf,pl)-.03)return
  let gap=-Infinity,nx=0,ny=0
  const dx=a.x-b.x,dy=a.y-b.y
  for(const [x,y] of [[a.sin,a.cos],[a.cos,-a.sin],[b.sin,b.cos],[b.cos,-b.sin]]){
   const d=dx*x+dy*y
   const w=h=>h.length*Math.abs(x*h.sin+y*h.cos)+h.width*Math.abs(x*h.cos-y*h.sin)
   const free=Math.abs(d)-w(a)-w(b)
   if(free>gap+1e-6){gap=free;const k=d<0?-1:1;nx=k*x;ny=k*y}
  }
  const world=(h,f,l)=>[h.x+f*h.sin+l*h.cos,h.y+f*h.cos-l*h.sin]
  const p=world(a,pf,pl),q=world(b,qf,ql)
  return {gap,nx,ny,x:(p[0]+q[0])/2,y:(p[1]+q[1])/2,z:(a.bottom(pf,pl)+a.top(pf,pl))/2}
 }
 // A round limb, thicker at one end: use its girth beside the hull.
 function limb(h,b,margin){
  const [dx,dy]=[b[3]-b[0],b[4]-b[1]],t=limit(((h.x-b[0])*dx+(h.y-b[1])*dy)/(dx*dx+dy*dy||1),0,1),r=b[6]+(b[7]-b[6])*t
  const d=[dx,dy,b[5]-b[2]]
  const c=member(h,[...b.slice(0,6),r],()=>({extent:n=>.5*Math.abs(dot(d,n))+r}),margin)
  if(!c)return
  // They meet at the skin of the limb, beside the hull, not at its core.
  const x=c.x+c.nx*r,y=c.y+c.ny*r,[f,l]=h.local(x,y),u=limit(f,-h.length,h.length),v=limit(l,-h.width,h.width)
  return {...c,x,y,z:limit(c.z,h.bottom(u,v),h.top(u,v))}
 }
 // Whatever shape the outline has, this is how a hull meets it.
 const touch=(h,o,margin=.5)=>o.hull?pair(h,o.hull):o.bone?limb(h,o.bone,margin):column(h,o,margin)
 // A small round thing against the same outlines, `r` its own size. Negative
 // inside, and the way out in plan.
 function point(o,x,y,z,r){
  let px=o.x,py=o.y,thick=o.r
  if(o.hull){
   const h=o.hull,[f,l]=h.local(x,y),u=limit(f,-h.length,h.length),v=limit(l,-h.width,h.width)
   if(z>h.top(u,v)+r||z<h.bottom(u,v)-r)return
   const d=Math.hypot(f-u,l-v),end=Math.abs(f)-h.length>Math.abs(l)-h.width
   const [nf,nl]=d>1e-6?[(f-u)/d,(l-v)/d]:end?[Math.sign(f)||1,0]:[0,Math.sign(l)||1]
   return {gap:(d>1e-6?d:end?Math.abs(f)-h.length:Math.abs(l)-h.width)-r,nx:nf*h.sin+nl*h.cos,ny:nf*h.cos-nl*h.sin}
  }
  if(o.bone){
   const b=o.bone,d=[b[3]-b[0],b[4]-b[1],b[5]-b[2]],t=limit(((x-b[0])*d[0]+(y-b[1])*d[1]+(z-b[2])*d[2])/(dot(d,d)||1),0,1)
   px=b[0]+d[0]*t;py=b[1]+d[1]*t
   const up=Math.max(0,Math.abs(z-b[2]-d[2]*t)-r)
   thick=b[6]+(b[7]-b[6])*t
   if(up>=thick)return
   thick=Math.sqrt(thick*thick-up*up)
  }else if(z>o.z+o.h+r||z<o.z-r)return
  const a=x-px,b=y-py,d=Math.hypot(a,b)
  return {gap:d-thick-r,nx:d>1e-6?a/d:1,ny:d>1e-6?b/d:0}
 }
 // Momentum passed between two bodies closing at this speed. Each side
 // supplies the inverse of its effective mass at the point of contact.
 const impulse=(speed,first,second,bounce=.12)=>speed>0?(1+(speed>.85?bounce:0))*speed/(first+second):0
 // The map reports the waterline as the ground. Anything heavy goes through it:
 // the bed lies one depth further down.
 function water(m,x,y){
  const depth=m.waterDepth?.(x,y)||0
  return depth>.05?{depth,top:m.terrainLevel(x,y)}:null
 }
 function bed(m,x,y,ground){
  const w=water(m,x,y)
  return w&&Math.abs(ground-w.top)<.05?ground-w.depth:ground
 }
 // Water on a body, by the share of it that is under. `lift` is the weight of
 // water it pushes aside when fully under, against its own weight: above 1 it
 // floats. `drag` is the share of speed lost for each metre travelled, against
 // the water itself, so whatever drifts ends up as fast as its stream.
 const still=[0,0]
 const stream=(m,x,y)=>typeof alpine==='undefined'?still:alpine.flow?.(x,y,m.terrainLevel(x,y)-m.waterDepth(x,y),{tall:1})?.water||still
 function immerse(v,dt,under,lift,drag,g=gravity(),[east,north]=still){
  if(!(under>0))return v
  const a=v[0]-east,b=v[1]-north,side=1/(1+dt*under*(drag*Math.hypot(a,b)+.35)),up=1/(1+dt*under*(drag*2.2*Math.abs(v[2])+1.3))
  v[0]=east+a*side;v[1]=north+b*side;v[2]=(v[2]+g*under*lift*dt)*up
  return v
 }
 // Free rigid body of unit mass. Rows of axes are forward, right and up.
 // Points are fixed to the body. The floor may be ground, a deck or rock.
 function rigid(body,dt,points,floor,normal,friction=.55,g=gravity()){
  const {p,v,w,axes,k}=body
  const world=r=>axes.reduce((sum,a,i)=>sum.map((n,j)=>n+a[j]*r[i]),[0,0,0])
  const turnable=t=>world(axes.map((a,i)=>dot(a,t)/k[i]))
  v[2]-=g*dt
  for(let i=0;i<3;i++)p[i]+=v[i]*dt
  const angle=Math.hypot(...w)*dt
  if(angle>1e-9){
   const n=w.map(c=>c*dt/angle),c=Math.cos(angle),s=Math.sin(angle)
   for(let i=0;i<3;i++){
    const a=axes[i],b=cross(n,a),d=dot(n,a)*(1-c)
    axes[i]=a.map((x,j)=>x*c+b[j]*s+n[j]*d)
   }
   // Remove rounding drift, keeping the frame orthonormal.
   const [f,r]=axes,fl=Math.hypot(...f);axes[0]=f.map(x=>x/fl)
   const d=dot(r,axes[0]),q=r.map((x,j)=>x-axes[0][j]*d),rl=Math.hypot(...q)
   axes[1]=q.map(x=>x/rl);axes[2]=cross(axes[1],axes[0])
  }
  const hits=[]
  let deepest=0,wall=false
  for(let i=0;i<points.length;i++){
   const r=world(points[i]),z=p[2]+r[2],depth=floor(p[0]+r[0],p[1]+r[1],z)-z
   if(depth<=-.012)continue
   // What reaches so far into the ground met a wall. A giant's arm may.
   if(depth>(body.deep||1)){wall=true;continue}
   hits.push({r,i});deepest=Math.max(deepest,depth)
  }
  const n=normal
  for(let pass=0;pass<4;pass++)for(let k=0;k<hits.length;k++){
   const {r}=hits[k]
   const spin=cross(w,r),u=v.map((c,j)=>c+spin[j]),into=-dot(u,n)
   if(into<=0)continue
   const give=t=>{const c=cross(r,t);return 1+dot(c,turnable(c))}
   const j=(1+(into>1.5&&!pass?.06:0))*into/give(n)
   if(!pass)hits[k].into=into
   const slide=u.map((c,q)=>c+n[q]*into),rate=Math.hypot(...slide)
   const push=n.map(c=>c*j)
   if(rate>1e-6){
    const t=slide.map(c=>-c/rate),f=Math.min(friction*j,rate/give(t))
    for(let q=0;q<3;q++)push[q]+=t[q]*f
   }
   const turn=turnable(cross(r,push))
   for(let q=0;q<3;q++){v[q]+=push[q];w[q]+=turn[q]}
  }
  if(deepest>.006)for(let i=0;i<3;i++)p[i]+=n[i]*(deepest-.006)*.35
  // Something big takes its time to topple, so its turning lasts longer too.
  const loss=Math.exp(-dt*(hits.length?2.4/Math.sqrt(Math.max(1,body.deep||1)):.08))
  for(let i=0;i<3;i++)w[i]*=loss
  return {hits,wall}
 }
 return {hull,member,touch,point,pair,impulse,rigid,water,bed,stream,immerse,dot,cross,gravity,get pull(){return pull},set pull(n){pull=Math.max(.02,Math.min(5,+n||1))}}
})()
