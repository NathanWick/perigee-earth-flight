// Rigid timber in east/north/up metres. A pose starts with the two end
// centres, half-width, bark and draw stage. Sawn boards also carry their
// width direction (9..11) and half-thickness (12), including after a roll.
function createJoinery(){
 const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i])
 const scale=(a,s)=>a.map(v=>v*s),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
 const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a]
 const unit=a=>scale(a,1/(Math.hypot(...a)||1))
 const start=p=>p.slice(0,3),end=p=>p.slice(3,6),span=p=>sub(end(p),start(p))
 const at=(p,f)=>add(start(p),scale(span(p),f)),mid=p=>at(p,.5)
 const rad=Math.PI/180
 function rotation(yaw,pitch,roll){
  const a=-yaw*rad,b=-pitch*rad,c=roll*rad
  const u=Math.cos(a),v=Math.sin(a),h=Math.cos(b),k=Math.sin(b),r=Math.cos(c),s=Math.sin(c)
  return ([x,y,z])=>{
   const j=r*y-s*z,w=s*y+r*z,i=h*x+k*w
   return [u*i-v*j,v*i+u*j,h*w-k*x]
  }
 }
 // Return the Z-Y-X angles used in edits for a rotation between frames.
 function angles(rotate){
  const [x,y,z]=[rotate([1,0,0]),rotate([0,1,0]),rotate([0,0,1])]
  const run=Math.hypot(x[0],x[1])
  const yaw=run<1e-7?Math.atan2(y[0],y[1]):Math.atan2(-x[1],x[0])
  return [yaw,Math.atan2(x[2],run),run<1e-7?0:Math.atan2(y[2],z[2])].map(a=>Math.round(a/rad*1000)/1000)
 }
 function orient(q,dir,normal,list){
  const {axes:[x,y,z]}=bounds(q)
  // A pair of stacked rails defines its own up, even after a roll.
  let vertical=z,best=.68
  if(!q[12])for(const p of list){
   if(p===q||Math.abs(dot(unit(span(p)),x))<.995)continue
   const d=sub(mid(p),mid(q)),n=unit(sub(d,scale(x,dot(x,d))))
   if(Math.abs(n[2])>best){vertical=scale(n,Math.sign(n[2]));best=Math.abs(n[2])}
  }
  const from=[x,cross(vertical,x),vertical],to=[dir,cross(normal,dir),normal]
  return angles(v=>to.reduce((sum,a,i)=>add(sum,scale(a,dot(v,from[i]))),[0,0,0]))
 }
 function transform(poses,origin,dest,rotate){
  const move=v=>add(dest,rotate(sub(v,origin)))
  return poses.map(p=>{
   const q=[...move(start(p)),...move(end(p)),...p.slice(6)]
   if(p[12])q.splice(9,3,...rotate(p.slice(9,12)))
   return q
  })
 }
 // Finite oriented boxes, including end contacts, crossed axes and edges.
 // Round timber uses the radius of its circular section on each test axis.
 function bounds(p){
  const v=span(p),axis=unit(v)
  const side=p[12]?p.slice(9,12):unit(cross(Math.abs(axis[2])>.99?[0,1,0]:[0,0,1],axis))
  const axes=[axis,side,cross(axis,side)],half=Math.hypot(...v)/2
  const extent=n=>half*Math.abs(dot(n,axis))+(p[12]?
   p[6]*Math.abs(dot(n,side))+p[12]*Math.abs(dot(n,axes[2])):
   p[6]*Math.hypot(dot(n,side),dot(n,axes[2])))
  return {axes,center:mid(p),extent}
 }
 function touching(a,b,margin=.08){
  const A=bounds(a),B=bounds(b),delta=sub(A.center,B.center)
  const separated=n=>Math.abs(dot(delta,n))>A.extent(n)+B.extent(n)+margin
  for(const n of [...A.axes,...B.axes])if(separated(n))return false
  for(const i of A.axes)for(const j of B.axes){
   const n=cross(i,j)
   if(Math.hypot(...n)>.0001&&separated(unit(n)))return false
  }
  return true
 }
 // The same intersections drive the gold marks and the committed cuts.
 function plane(target,cm){
  const normal=unit(span(target.pose)),origin=at(target.pose,cm/target.cm)
  return p=>{
   const a=dot(sub(start(p),origin),normal),b=dot(sub(end(p),origin),normal)
   const f=Math.abs(a-b)<1e-7?0:a/(a-b)
   return {f,side:a+b>0?1:0,reverse:a>0?1:0}
  }
 }
 const recipes=[['sawn','Sawn plank',1],['pillar','Pillar',1],['fence','Fence',3],['door','Door',3],['gate','Gate',4],['tracks','Tracks',4]]
 function pattern(kind,len,r,bark){
  const parts=[]
  const beam=(a,b,w=r)=>parts.push([...a,...b,w,bark,4])
  const board=(a,b,w,t,side)=>parts.push([...a,...b,w,bark,4,...side,t])
  const along=[1,0,0],across=[0,1,0],up=[0,0,1]
  const rail=(x1,x2,y,z,w,t)=>board([x1,y,z],[x2,y,z],w,t,up)
  if(kind===0)beam([-len/2,0,0],[len/2,0,0])
  if(kind===1)board([-len/2,0,0],[len/2,0,0],r,Math.min(.065,r*.4),across)
  if(kind===2)beam([0,0,0],[0,0,len],.17)
  if(kind===3){
   for(const x of [-1.4,1.4])beam([x,0,0],[x,0,1.38],.1)
   for(const z of [.42,1.08])rail(-1.5,1.5,-.135,z,.085,.04)
  }
  if(kind===4||kind===5){
   const door=kind===4,w=door?.6:1.4,h=door?2.2:1.32,n=door?6:8
   for(const x of [-w-.085,w+.085])beam([x,0,0],[x,0,h+.12],.08)
   for(let i=0;i<n;i++){
    const x=w*((2*i+1)/n-1)
    board([x,0,.05],[x,0,h],door?.097:.081,.04,along)
   }
   for(const z of [.24,h-.18])rail(-w,w,-.075,z,.07,.04)
   board([-w,-.075,.31],[w,-.075,h-.25],.052,.035,unit([.56-h,0,2*w]))
   beam([w-.17,-.102,h*.53],[w-.17,-.23,h*.53],.053)
  }
  if(kind===6){
   for(let i=-2;i<=2;i++)board([i*.6,-.96,0],[i*.6,.96,0],.094,.052,along)
   for(const y of [-.63,.63])board([-1.5,y,.12],[1.5,y,.12],.065,.068,across)
  }
  return parts
 }
 function hinge(poses){
  // Two fixed jambs precede the moving leaf. Both pivot points follow
  // the leaf through subsequent group moves and rotations.
  const a=poses[2],v=scale(a.slice(9,12),-a[6])
  return {ends:[...add(start(a),v),...add(end(a),v)],open:false}
 }
 function swing(h){
  const n=unit(span(h.ends)),sign=h.open?-1:1
  return v=>add(scale(n,dot(n,v)),scale(cross(n,v),sign))
 }
 // Sample the run along the timber and solve for pitch with a fixed
 // hypotenuse. A ridge can lift the entire piece, never bend or stretch it.
 function grade(foot,x,y,yaw,len){
  const u=Math.cos(yaw*rad)*len/2,v=-Math.sin(yaw*rad)*len/2
  let a=0
  for(let i=0;i<3;i++){
   const c=Math.cos(a)
   a=Math.atan2(foot(x+u*c,y+v*c)-foot(x-u*c,y-v*c),len*c)
  }
  return Math.round(a/rad)
 }
 function floor(p,x,y){
  if(!p[12])return
  const side=p.slice(9,12),axis=unit(span(p)),n=cross(axis,side)
  if(Math.abs(n[2])<.65)return
  const d=[x-p[0],y-p[1],0]
  d[2]=(Math.sign(n[2])*p[12]-dot(d,n))/n[2]
  const u=dot(d,axis)
  if(u>=-.04&&u<=Math.hypot(...span(p))+.04&&Math.abs(dot(d,side))<=p[6]+.04)return p[2]+d[2]
 }
 // A horizontal course has an axis, a centre and a thickness. Group
 // parallel courses at the same footprint, regardless of grab height.
 function wallShape(poses){
  const rails=[]
  for(const p of poses){
   const v=span(p),length=Math.hypot(...v)
   if(length<.45||Math.abs(v[2])>.012||p[12]||Math.abs(p[6]-poses[0][6])>.014)return
   const dir=unit([v[0],v[1],0]),m=mid(p),base=m[2]-p[6]
   m[2]=0
   const rail=rails.find(a=>Math.abs(dot(dir,a.dir))>.9999)
   if(rail){
    if(Math.abs(rail.length-length)>.035||Math.hypot(...sub(m,rail.m))>.035)return
    rail.base=Math.min(rail.base,base)
    rail.count++
   }else rails.push({dir,m,length,base,count:1,r:p[6]})
   if(rails.length>2)return
  }
  const [a,b]=rails
  if(!a)return
  if(!b)return {a,base:a.base}
  if(Math.abs(dot(a.dir,b.dir))>.01||Math.abs(a.base-b.base)>.035)return
  const delta=sub(b.m,a.m)
  if(dot(delta,a.dir)>0)a.dir=scale(a.dir,-1)
  if(dot(delta,b.dir)<0)b.dir=scale(b.dir,-1)
  const elbow=add(a.m,scale(a.dir,dot(delta,a.dir)))
  for(const r of rails){
   r.inner=r.length/2-dot(sub(r.m,elbow),r.dir)
   if(Math.abs(Math.abs(r.inner)-r.r)>.052)return
  }
  if(a.inner*b.inner>=0)return
  return {a,b,elbow,base:a.base}
 }
 // Rotate the wall around the centre of a square with alternating
 // butt joints. The second half of an L needs only a half turn.
 function square(shape,player,flip){
  if(!shape)return
  const {a,b,elbow}=shape
  if(b){
   if(Math.abs(a.length-b.length)>.04)return
   return {center:add(elbow,scale(add(scale(a.dir,a.length),scale(b.dir,b.length)),.5)),turns:[180]}
  }
  const side=cross([0,0,1],a.dir)
  const sign=(dot(sub([...player.slice(0,2),0],a.m),side)<0?-1:1)*(flip?-1:1)
  return {center:add(add(a.m,scale(side,sign*a.length/2)),scale(a.dir,-a.r)),turns:[90,180,270]}
 }
 // Mate opposite corners. Use both end contacts as constraints. Never
 // subtract an elevation difference when the builder has locked height.
 function mate(held,fixed,grab,aim,locked){
  if(!held?.b||!fixed?.b||locked&&Math.abs(held.base-fixed.base)>.035)return
  const source=cross(held.a.dir,held.b.dir)[2]
  const [a,b]=source*cross(fixed.a.dir,fixed.b.dir)[2]>0?[fixed.a,fixed.b]:[fixed.b,fixed.a]
  if(Math.abs(a.length-held.a.length)>.045||Math.abs(b.length-held.b.length)>.045||
    Math.abs(a.inner-held.a.inner)>.055||Math.abs(b.inner-held.b.inner)>.055)return
  const yaw=(Math.atan2(held.a.dir[1],held.a.dir[0])-Math.atan2(-a.dir[1],-a.dir[0]))/rad
  const goal=add(fixed.elbow,add(scale(a.dir,a.length),scale(b.dir,b.length)))
  const center=add(goal,rotation(yaw,0,0)(sub(grab,held.elbow)))
  if(!locked)center[2]+=fixed.base-held.base
  const joints=[a,b].map(q=>add(add(fixed.elbow,scale(q.dir,q.length)),[0,0,fixed.base+q.r]))
  const distance=Math.hypot(center[0]-aim[0],center[1]-aim[1])
  return {yaw,center,distance,joints}
 }
 function bottom(poses){
  return Math.min(...poses.map(p=>mid(p)[2]-bounds(p).extent([0,0,1])))
 }
 // Restore a wall's local up from its parallel courses, even if a wall
 // was previously laid flat. A lone beam can also stand on either end.
 function levelAngles(poses,grab,post){
  const x=unit(span(grab)),heading=unit([x[0],x[1],0])
  const dir=Math.hypot(x[0],x[1])>.001?heading:[1,0,0]
  let up=bounds(grab).axes[2],best=Infinity
  for(const p of poses){
   if(p===grab||Math.abs(dot(unit(span(p)),x))<.999)continue
   const d=sub(mid(p),mid(grab)),n=sub(d,scale(x,dot(d,x)))
   const size=Math.hypot(...n)
   if(size>.03&&size<best){up=scale(unit(n),n[2]<0?-1:1);best=size}
  }
  const from=[x,cross(up,x),up]
  const target=post?[[0,0,1],cross([0,0,1],dir),scale(dir,-1)]:[dir,cross([0,0,1],dir),[0,0,1]]
  return angles(v=>target.reduce((sum,a,i)=>add(sum,scale(a,dot(v,from[i]))),[0,0,0]))
 }
 return {wallShape,square,mate,bottom,levelAngles,angles,orient,add,sub,scale,unit,dot,cross,at,mid,span,rotation,transform,touching,plane,recipes,pattern,hinge,swing,grade,floor,bounds}
}

// Each join, move or cut is a single ordered edit. Rebuild the operation
// from local geometry, so no client has to stream a wall member by member.
function timberWorkshop(geo,{beams,fallen,stockPiece,settlement,mesh,rafts,member,address,timberId,trunkPose,onSettle}){
 const limit=192
 const parts=t=>t.group?[...t.group]:[t]
 const pose=t=>t.board?[...t.pose.slice(0,9),-t.ay,t.ax,0,.12]:t.placed?t.pose:trunkPose(t).slice(0,9)
 function lookup(ids){
  const k=timberId(ids)
  const t=beams.get(k)??(ids[0]===settlement?stockPiece(ids[1]):[...fallen.values()].find(t=>timberId(t.ids)===k))
  return t?.stage===3?t:null
 }
 // A group remembers the actual pair chosen at each bind. Mere proximity
 // never adds a second nail. Factory assemblies have no historical pair
 // IDs, so assign one deterministic contact per connecting step.
 function links(t){return t?.group?.joints||[]}
 function contact(a,b){
  const left=[a,...parts(a).filter(t=>t!==a)],right=[b,...parts(b).filter(t=>t!==b)]
  for(const u of left)for(const v of right)if(geo.touching(pose(u),pose(v)))return {a:u,b:v}
 }
 function connections(list,keep=[]){
  const roots=new Map(list.map(t=>[t,t])),edges=[]
  function root(t){while(t!==roots.get(t))t=roots.get(t);return t}
  function link(a,b,offset){
   if(root(a)===root(b))return
   roots.set(root(a),root(b));edges.push(offset?{a,b,offset}:{a,b})
  }
  for(const {a,b,offset} of keep)if(roots.has(a)&&roots.has(b))link(a,b,offset)
  for(let i=1;i<list.length&&edges.length<list.length-1;i++)for(let j=0;j<i;j++){
   const a=list[i],b=list[j]
   if(root(a)!==root(b)&&geo.touching(pose(a),pose(b)))link(a,b)
  }
  return edges
 }
 // Project onto each finite solid, including a rolled plank's wide face.
 // The midpoint of a shared face is stable even on anti-parallel beams.
 function jointPoint({a,b,offset}){
  if(offset)return geo.add(geo.mid(pose(a)),offset)
  const p=pose(a),q=pose(b)
  function closest(p){
   const {axes:[u,v,w],center}=geo.bounds(p),half=Math.hypot(...geo.span(p))/2
   const clamp=(x,r)=>Math.max(-r,Math.min(r,x))
   return x=>{
    const d=geo.sub(x,center),y=geo.dot(v,d),z=geo.dot(w,d)
    const scale=Math.min(1,p[6]/(Math.hypot(y,z)||1))
    const along=geo.add(center,geo.scale(u,clamp(geo.dot(u,d),half)))
    return geo.add(along,geo.add(geo.scale(v,p[12]?clamp(y,p[6]):y*scale),geo.scale(w,p[12]?clamp(z,p[12]):z*scale)))
   }
  }
  const A=closest(p),B=closest(q)
  let x=geo.scale(geo.add(geo.mid(p),geo.mid(q)),.5),y
  for(let i=0;i<12;i++){
   y=B(x)
   const next=A(y)
   if(Math.hypot(...geo.sub(next,x))<.0001){x=next;break}
   x=next
  }
  return geo.scale(geo.add(x,y),.5)
 }
 function detach(ids,other,token){
  const a=lookup(ids),b=lookup(other)
  const joint=links(a).find(e=>e.a===a&&e.b===b||e.a===b&&e.b===a)
  if(!joint)return
  const left=new Set([a]),remaining=links(a).filter(e=>e!==joint)
  for(const t of left)for(const e of remaining){
   if(e.a===t)left.add(e.b)
   if(e.b===t)left.add(e.a)
  }
  const rest=parts(a).filter(t=>!left.has(t))
  if(a.rig)rafts.unrig(a.rig)
  const hinges=new Map()
  for(const t of rest)if(t.hinge){
   const h=t.hinge
   if(!hinges.has(h))hinges.set(h,{open:h.open,ends:h.ends.slice()})
   t.hinge=hinges.get(h)
  }
  group([...left],token+'0',remaining.filter(e=>left.has(e.a)))
  if(rest.length)group(rest,token+'1',remaining.filter(e=>!left.has(e.a)))
 }
 function group(list,key,joints){
  const set=list.length>1?new Set(list):null
  if(set)set.joints=joints??connections(list)
  for(const t of list){t.group=set;t.built=true;t.loose=false}
  if(key)rafts?.rig(list,key)
 }
 function connect(a,b){
  if(!a||!b||a===b||a.group&&a.group===b.group)return false
  const left=parts(a),right=parts(b)
  return left.length+right.length<=limit&&left.some(t=>right.some(u=>geo.touching(pose(t),pose(u))))
 }
 // Capture the observed centre when changing a raft. Drift
 // is local to the raft simulation and can differ at replay time.
 const mm=v=>Math.round(v*1000)
 const center=t=>geo.mid(pose(t)).map(mm)
 function bind(a,b){return [0,...b.ids,...center(a),...center(b)]}
 // A and B are millimetre offsets from the two picked pieces. Moving
 // and joining are one edit, so no intermediate loose wall can fall.
 function pin(t,offset){
  const q=pose(t),d=offset.map(n=>n/1000)
  const [x,y,z]=geo.bounds(q).axes.map(u=>Math.abs(geo.dot(u,d)))
  const gap=Math.max(x-Math.hypot(...geo.span(q))/2,q[12]?Math.max(y-q[6],z-q[12]):Math.hypot(y,z)-q[6])
  if(Math.abs(gap)<.002)return geo.add(geo.mid(q),d)
 }
 function pull(a,b,oa,ob){
  if(!a||!b||!oa||!ob)return {problem:'Pick both points again'}
  if(a===b||a.group&&a.group===b.group)return {problem:'Already joined'}
  const left=parts(a),right=parts(b)
  if(left.length+right.length>limit)return {problem:'Too many pieces'}
  if([...left,...right].some(t=>t.board||t.rig||t.stock))return {problem:'Pick loose or built wood'}
  const to=pin(a,oa),from=pin(b,ob)
  if(!to||!from)return {problem:'Wood turned · pick again'}
  if(Math.hypot(...geo.sub(to,from))>28.01)return {problem:'Too far apart'}
  const poses=geo.transform(right.map(pose),from,to,v=>v)
  if(left.some(t=>poses.some(q=>geo.touching(q,pose(t),-.015))))return {problem:'Overlap · pick facing edges'}
  const moving=new Set(right)
  for(const t of beams.values()){
   if(t.stage!==3||moving.has(t)||left.includes(t))continue
   const p=pose(t),r=Math.hypot(...geo.span(p))*.5+p[6]+(p[12]||0)
   if(poses.some(q=>Math.hypot(...geo.sub(geo.mid(p),geo.mid(q)))<r+Math.hypot(...geo.span(q))*.5+q[6]+(q[12]||0)&&geo.touching(q,p,-.025)))return {problem:'Other wood in the way'}
  }
  return {from,to,poses,payload:[12,...b.ids,left.length,right.length,...oa,...ob]}
 }
 function payload(t,action,...args){return t.rig?[action,...args,...center(t)]:[action,...args]}
 function anchor(t,xyz){
  if(!t.rig)return
  rafts.unrig(t.rig)
  if(xyz.length===3)change(parts(t),geo.mid(t.pose),xyz.map(n=>n/1000),v=>v)
 }
 function adopt(t,xyz){
  anchor(t,xyz)
  if(t.stock){
   if(!mesh().unfastenStock(t.ids[1]))return
   t.stock=false;t.pose[8]=4;beams.set(t.key,t)
  }else if(!t.placed){
   t.stage=4
   t=member(t.ids,[...trunkPose(t).slice(0,8),4],t.cm)
  }else if(t.board){
   rafts.remove(t)
   const [x,y,z]=xyz.map(n=>n/1000),u=t.ax*t.cm/200,v=t.ay*t.cm/200
   t.pose=[x-u,y-v,z,x+u,y+v,z,.36,t.bark,4,-t.ay,t.ax,0,.12]
   t.board=false;t.raft=null;t.hull=true
  }
  return t
 }
 function build(token){
  const [a,b]=address(token)
  let index=0
  return (p,cm=Math.round(Math.hypot(...geo.span(p))*100))=>member([a,(b+index++)|0],p,cm)
 }
 // Six centimetres make the seam visible while keeping the two faces
 // within the join tolerance. A post keeps its foot and its upper part
 // shifts sideways instead of leaving a floating gap.
 function separate(p,sides,token,ends){
  const v=geo.span(p),len=Math.hypot(...v)
  if(!len)return
  const upright=Math.abs(v[2])>.8*len
  for(let i=0;i<2;i++){
   const side=sides[i]
   const delta=upright?[(i===(v[2]>0?1:0))?.055:0,0,0]:v.map(d=>(i?.031:-.031)*d/len)
   change(side,[0,0,0],delta,v=>v)
   onSettle?.(token,side,delta,i,ends[i])
  }
 }
 // Clip the original lathe profile when cutting a turned rail.
 function section(p,from,to){
  const q=[...geo.at(p,from),...geo.at(p,to),...p.slice(6)]
  if(!q[12]&&q[9]===-1)q[10]+=Math.hypot(...geo.span(p))*from
  return q
 }
 // A single-piece cut follows existing nails. An offset is relative to
 // the first member, so rebase it when that member gets a new centre.
 // Never infer a new connection across the saw line or an adjacent wall.
 function severOne(t,n,half,token){
  const list=parts(t),make=build(token),p=t.pose,f=half?.5:n/t.cm
  const a=make(section(p,0,f),n),b=make(section(p,f,1),t.cm-n)
  a.hull=b.hull=t.hull
  if(t.stockCm!=null){a.stockCm=t.stockCm*n/t.cm;b.stockCm=t.stockCm-a.stockCm}
  const edges=links(t).map(e=>{
   if(e.a!==t&&e.b!==t)return e
   const point=jointPoint(e),side=geo.dot(geo.sub(point,geo.at(p,f)),geo.unit(geo.span(p)))
   const child=side<0?a:b
   const edge=e.a===t?{a:child,b:e.b}:{a:e.a,b:child}
   edge.offset=geo.sub(point,geo.mid(edge.a.pose))
   return edge
  })
  const rest=new Set(list.flatMap(u=>u===t?[a,b]:[u]))
  t.stage=4;t.group=null
  let index=0
  while(rest.size){
   const component=new Set([rest.values().next().value])
   for(const u of component){
    rest.delete(u)
    for(const e of edges){
     if(e.a===u)component.add(e.b)
     if(e.b===u)component.add(e.a)
    }
   }
   // A cut through a swinging door may release a piece of its leaf.
   // Disconnected leaves must never share mutable hinge coordinates.
   const hinges=new Map()
   for(const u of component){
    const hinge=u===a||u===b?t.hinge:u.hinge
    if(!hinge||component.size===1){u.hinge=null;continue}
    if(!hinges.has(hinge))hinges.set(hinge,{open:hinge.open,ends:hinge.ends.slice()})
    u.hinge=hinges.get(hinge)
   }
   group([...component],token+index++,edges.filter(e=>component.has(e.a)))
  }
  // Show both lengths without shifting the wall or opening its seams.
  onSettle?.(token,[],[0,0,0],0,a)
  onSettle?.(token,[],[0,0,0],1,b)
 }
 // A mill consumes one free stem or board. Both the preview and replay
 // use local section axes. Leave a 4 mm kerf between independent pieces.
 function canMill(t){
  return t?.stage===3&&!t.group&&!t.rig&&!t.stock&&!t.board&&!t.hull&&!t.loose&&!t.hinge&&
   t.cm>=10&&t.r>=.045&&(!t.placed||t.pose[9]!==-1||!!t.pose[12])
 }
 function mill(t,tool,option){
  if(!canMill(t)||![0,1,2].includes(tool)||![0,1].includes(option))return
  const p=pose(t),{axes:[,side,up]}=geo.bounds(p),r=p[6],thick=p[12]||0
  const pieces=[],width=thick?r:r*.70,height=thick||width
  function board(w,h,normal,d){
   const shift=geo.scale(normal,d)
   pieces.push([...geo.add(p.slice(0,3),shift),...geo.add(p.slice(3,6),shift),w,p[7],4,...side,h])
  }
  if(tool===0){
   const count=option+2,half=((thick?width:height)+.002)/count
   for(let i=0;i<count;i++){
    const delta=(2*i+1-count)*half
    if(thick)board(half-.002,height,side,delta)
    else board(width,half-.002,up,delta)
   }
  }else if(tool===1){
   const h=Math.min(width,height)*(thick?.94:1)*(option?.66:1)
   board(h,h,up,0)
  }else{
   const radius=(thick?Math.min(width,height):r)*(option?.48:.82)
   pieces.push([...p.slice(0,6),radius,p[7],4,-1,0,Math.hypot(...geo.span(p))])
  }
  return pieces
 }
 function millStock(t,tool,option,token){
  const pieces=mill(t,tool,option)
  if(!pieces)return
  t.stage=4
  const make=build(token)
  for(const p of pieces){
   const u=make(p,t.cm)
   u.stockCm=(t.stockCm??t.cm)/pieces.length
   group([u])
  }
 }
 function sever(t,cm,token,nudge){
  if(cm<=0||cm>=t.cm)return
  const cut=geo.plane(t,cm),sides=[[],[]],make=build(token)
  const previous=links(t),split=new Map()
  let ends
  for(const u of parts(t)){
   const p=u.pose,{f,side,reverse}=cut(p),n=Math.round(f*u.cm)
   if(n<1||n>=u.cm){sides[side].push(u);continue}
   const first=section(p,0,f),last=section(p,f,1)
   u.stage=4
   const a=make(first,n),b=make(last,u.cm-n)
   split.set(u,reverse?[b,a]:[a,b])
   if(u===t)ends=[a,b]
   a.hull=b.hull=u.hull
   if(u.stockCm!=null){a.stockCm=u.stockCm*n/u.cm;b.stockCm=u.stockCm-a.stockCm}
   sides[reverse].push(a)
   sides[1-reverse].push(b)
  }
  // Don't leave a mutable hinge shared by two independently movable halves.
  const hinges=new Map()
  for(const u of sides[1])if(u.hinge){
   const h=u.hinge
   if(!hinges.has(h))hinges.set(h,{open:h.open,ends:h.ends.slice()})
   u.hinge=hinges.get(h)
  }
  const seams=sides.map((side,i)=>previous.map(({a,b,offset})=>{
    const u=split.get(a)?.[i]||a,v=split.get(b)?.[i]||b
    if(offset&&u!==a){
     const move=geo.sub(geo.mid(pose(u)),geo.mid(pose(a)))
     const delta=geo.sub(offset,move)
     offset=pin(u,delta.map(mm))?delta:undefined
    }
    return {a:u,b:v,offset}
   }))
  if(nudge&&ends)separate(t.pose,sides,token,ends)
  sides.forEach((side,i)=>{
   const keep=seams[i].filter(e=>side.includes(e.a)&&side.includes(e.b)&&geo.touching(pose(e.a),pose(e.b)))
   group(side,token+i,connections(side,keep))
  })
 }
 function change(list,origin,dest,rotate){
  for(const e of links(list[0]))if(e.offset&&list.includes(e.a))e.offset=rotate(e.offset)
  const apply=ps=>geo.transform(ps,origin,dest,rotate)
  const poses=apply(list.map(t=>t.pose))
  list.forEach((t,i)=>t.pose=poses[i])
  const hinges=new Set(list.map(t=>t.hinge).filter(Boolean))
  for(const h of hinges)h.ends=apply([h.ends])[0]
 }
 function move(poses,origin,args){
  const dest=args.slice(0,3).map(n=>n/1000)
  return geo.transform(poses,origin,dest,geo.rotation(...args.slice(3)))
 }
 // Standard stock is a 3 m log. Cut the longest lengths first, sharing
 // offcuts within a copy. A workbench recipe keeps its own stock yield
 // even when its parts are subsequently separated, cut or rejoined.
 function copyCost(t,single=false){
  const bins=[],lengths=[]
  let whole=0,recipe=0
  for(const u of single?[t]:parts(t)){
   if(u.stockCm!=null){recipe+=u.stockCm;continue}
   whole+=Math.floor(u.cm/300)
   if(u.cm%300)lengths.push(u.cm%300)
  }
  for(const n of lengths.sort((a,b)=>b-a)){
   const i=bins.findIndex(free=>free>=n)
   if(i<0)bins.push(300-n)
   else bins[i]-=n
  }
  return Math.max(1,whole+bins.length+Math.ceil((recipe-.000001)/300))
 }
 // Replay references the sample at this exact point in the ordered
 // journal. Later edits to either assembly never reach the other one.
 // One factory order is one replayable change. Preserve the source
 // objects and every internal fastener on each independent new side.
 function roomPlan(t,center,number){
  const list=parts(t)
  if(!t.built||t.rig||list.length*(number+1)>limit||list.some(u=>u.hinge||u.hull))return
  const poses=list.map(u=>u.pose),shape=geo.wallShape(poses)
  if(!shape||list.length<2||number!==(shape.b?1:3))return
  const layout=geo.square(shape,center,false)
  if(!layout||Math.hypot(...geo.sub(layout.center,center))>.005)return
  const sides=layout.turns.map(angle=>geo.transform(poses,center,center,geo.rotation(angle,0,0)))
  const rings=[poses,...sides],corners=[]
  for(let i=0;i<rings.length;i++){
   const p=rings[i],q=rings[(i+1)%rings.length]
   const pairs=[]
   for(let j=0;j<p.length;j++)for(let k=0;k<q.length;k++){
    if(Math.abs(p[j][2]-q[k][2])>.045||!geo.touching(p[j],q[k]))continue
    if(geo.touching(p[j],q[k],-.045))return
    pairs.push([j,k])
   }
   if(!pairs.length)return
   pairs.sort(([j],[k])=>p[j][2]-p[k][2])
   if(number===1){
    if(i)break
    const ends=[pairs[0],pairs.find(([j])=>Math.abs(geo.dot(geo.unit(geo.span(p[j])),geo.unit(geo.span(p[pairs[0][0]]))))<.05)]
    if(!ends[1])return
    for(const [j,k] of ends)corners.push([0,j,1,k])
   }else corners.push([i,pairs[0][0],(i+1)%rings.length,pairs[0][1]])
  }
  return {sides,corners,turns:layout.turns}
 }
 function completeRoom(t,v,token){
  const list=parts(t)
  if(v.length!==4||list.length!==v[0])return
  const layout=roomPlan(t,[v[2]/1000,v[3]/1000,0],v[1])
  if(!layout)return
  const make=build(token),edges=links(t).slice(),groups=[list]
  for(const poses of layout.sides){
   const copies=poses.map((p,i)=>{
    const u=make(p,list[i].cm)
    u.stockCm=list[i].stockCm
    return u
   })
   const map=new Map(list.map((u,i)=>[u,copies[i]]))
   const rotate=geo.rotation(layout.turns[groups.length-1],0,0)
   for(const {a,b,offset} of links(t))edges.push({a:map.get(a),b:map.get(b),offset:offset&&rotate(offset)})
   groups.push(copies)
  }
  for(const [i,j,k,l] of layout.corners)edges.push({a:groups[i][j],b:groups[k][l]})
  group(groups.flat(),token,edges)
 }
 // A door is a pair of cuts through one contiguous stack. Work in the
 // wall's local axes so reversing a log never swaps it with another wall.
 function doorway(t,offset=0){
  if(!t.group||!t.built||t.rig||t.hinge||t.pose[12]||t.cm<190)return
  const {mid,span,unit,dot,sub,cross,at}=geo
  const along=unit(span(t.pose)),side=cross([0,0,1],along),origin=mid(t.pose)
  if(Math.abs(along[2])>.005)return
  const rows=[]
  for(const u of t.group){
   const p=u.pose,m=mid(p)
   if(u.hinge||p[12]||u.cm<190||Math.abs(dot(unit(span(p)),along))<.99995||
    Math.abs(dot(sub(m,origin),side))>.036||Math.abs(p[2]-p[5])>.015)continue
   rows.push({u,z:m[2],r:p[6],x:dot(sub(m,origin),along)})
  }
  rows.sort((a,b)=>a.z-b.z)
  if(rows.length<5)return
  const floor=rows[0].z-rows[0].r,cut=[]
  let top=floor,left=-Infinity,right=Infinity
  for(const row of rows){
   const {z,r,x,u}=row
   // Keep a lintel when possible. Never climb into a roof course.
   if(top-floor>=2.32||row===rows.at(-1)&&top-floor>=1.92)break
   if(Math.abs(z-r-top)>.055||z+r-floor>2.85)return
   top=z+r
   const half=Math.hypot(...span(u.pose))*.5
   left=Math.max(left,x-half);right=Math.min(right,x+half)
   cut.push(row)
  }
  if(top-floor<1.92||right-left<1.9||cut.length+t.group.size>limit)return
  const range=Math.floor((right-left-1.90)*50),center=(left+right)/2+offset/100
  if(Math.abs(offset)>range)return
  const sections=cut.map(({u,x})=>{
   const p=u.pose,d=dot(span(p),along)
   const fractions=[-.77,.77].map(k=>.5+(center+k-x)/d).sort((a,b)=>a-b)
   const [a,b]=fractions
   return {u,removed:section(p,a,b),ends:[section(p,0,a),section(p,b,1)]}
  })
  // Reject any crossing beam, hinge or other wall already inside the gap.
  const keep=parts(t).filter(u=>!sections.some(s=>s.u===u))
  if(keep.some(u=>sections.some(s=>geo.touching(s.removed,u.pose,-.045))))return
  return {sections,range,along,height:top-floor,poses:sections.map(s=>s.removed)}
 }
 function openWall(t,v,token){
  if(v.length!==3||v[0]!==t.group?.size)return
  const plan=doorway(t,v[1])
  if(!plan||plan.sections.length!==v[2])return
  const make=build(token),edges=links(t),replaced=new Map()
  for(const {u,ends} of plan.sections){
   const pieces=ends.map(p=>{
    const part=make(p)
    if(u.stockCm!=null)part.stockCm=u.stockCm*part.cm/u.cm
    return part
   })
   replaced.set(u,pieces)
  }
  const result=parts(t).flatMap(u=>replaced.get(u)||[u]),joints=[]
  for(const edge of edges){
   const {a,b}=edge
   if(!replaced.has(a)&&!replaced.has(b)){joints.push(edge);continue}
   for(const u of replaced.get(a)||[a])for(const w of replaced.get(b)||[b])
    if(geo.touching(u.pose,w.pose))joints.push({a:u,b:w})
  }
  for(const u of replaced.keys()){u.stage=4;u.group=null}
  const patched=connections(result,joints)
  // Keep existing loops, including both corner fasteners of a closed room.
  for(const edge of patched)if(!joints.some(j=>j.a===edge.a&&j.b===edge.b))joints.push(edge)
  group(result,token,joints)
 }
 // Use the four level top rails, independent of where the player looks.
 // The span runs between wall centres, with symmetric eaves on both ends.
 function roof(t){
  if(!t.group||!t.built||t.rig||t.group.size<8)return
  const {mid,span,unit,dot,add,sub,cross,scale}=geo
  const list=parts(t),height=Math.max(...list.map(u=>Math.max(u.pose[2],u.pose[5])+u.pose[6]))
  const rails=list.filter(u=>Math.abs(mid(u.pose)[2]+u.pose[6]-height)<.032)
  if(rails.length!==4||rails.some(u=>u.hinge||u.pose[12]||Math.abs(span(u.pose)[2])>.012))return
  const p=(rails.find(u=>Math.abs(dot(unit(span(u.pose)),unit(span(t.pose))))>.9999)||rails[0]).pose,r=p[6],up=[0,0,1],a=unit([...span(p).slice(0,2),0]),b=cross(up,a)
  const base=mid(p),axis=u=>unit(span(u.pose))
  const ends=(dir,n)=>rails.filter(u=>Math.abs(dot(axis(u),dir))>.9999)
   .map(u=>dot(sub(mid(u.pose),base),n)).sort((a,b)=>a-b)
  const x=ends(b,a),y=ends(a,b)
  if(x.length!==2||y.length!==2||r<.06)return
  const len=x[1]-x[0],width=y[1]-y[0]
  if(len<1||len>3.005||width<1||width>3.005)return
  for(const u of rails){
   const q=u.pose,dir=Math.abs(dot(axis(u),a))>.99
   const [lo,hi]=dir?x:y,n=dir?a:b
   const center=dot(sub(mid(q),base),n),half=Math.hypot(...span(q))*.5
   if(Math.abs(center-half-lo)>r+.055||Math.abs(center+half-hi)>r+.055)return
  }
  const n=Math.ceil((width+2*r-.001)/(2*r))
  if(n+t.group.size>limit)return
  const poses=[]
  for(let i=0;i<n;i++){
   const point=add(base,scale(b,(y[0]+y[1])/2+(2*i+1-n)*r))
   point[2]=height+r
   poses.push([...add(point,scale(a,x[0])),...add(point,scale(a,x[1])),r,p[7],4])
  }
  return {poses,cost:n}
 }
 function coverRoom(t,v,token){
  if(v.length!==2||v[0]!==t.group?.size)return
  const plan=roof(t)
  if(!plan||plan.cost!==v[1])return
  const make=build(token),sheets=plan.poses.map(p=>make(p))
  const edges=links(t).slice()
  for(let i=1;i<sheets.length;i++)edges.push({a:sheets[i-1],b:sheets[i]})
  for(const a of [sheets[0],sheets.at(-1)]){
   const b=parts(t).find(u=>geo.touching(a.pose,u.pose))
   if(b)edges.push({a,b})
  }
  group([...parts(t),...sheets],token,edges)
 }
 function canCopy(t){
  return !t.rig&&(t.built||t.placed&&!t.stock&&!t.board&&!t.loose)
 }
 function duplicate(t,v,token,single=false){
  const list=single?[t]:parts(t)
  if(!canCopy(t)||v.length!==7||v[6]!==list.length||list.length>limit)return
  const dest=v.slice(0,3).map(n=>n/1000),origin=geo.mid(t.pose)
  const rotate=geo.rotation(...v.slice(3,6).map(n=>n/1000))
  const place=p=>geo.transform([p],origin,dest,rotate)[0]
  const make=build(token),hinges=new Map()
  const copies=list.map(u=>{
   const q=make(place(u.pose),u.cm)
   q.stockCm=u.stockCm;q.hull=u.hull
   const h=!single&&u.hinge
   if(h){
    if(!hinges.has(h))hinges.set(h,{open:h.open,ends:place(h.ends)})
    q.hinge=hinges.get(h)
   }
   return q
  })
  const copy=new Map(list.map((u,i)=>[u,copies[i]]))
  group(copies,token,single?[]:links(t).map(({a,b,offset})=>({a:copy.get(a),b:copy.get(b),offset:offset&&rotate(offset)})))
 }
 // One ordered edit fits the rail and records both actual seams. Build and
 // replay both derive the inside faces from the same two addressed posts.
 function isPost(u){
  // A level wall can have a small lean after it settles on a slope.
  // Intersect each post at the rail's height, including reversed posts.
  return u.stage===3&&u.placed&&!u.stock&&!u.loose&&!u.board&&!u.rig&&!u.hinge&&Math.abs(geo.unit(geo.span(u.pose))[2])>.985
 }
 function postFit(a,b,level,t,stock,legacy=false){
  if(!a||!b||a===b||t&&(t.group||t.hinge||t.rig||t.board||t===a||t===b||t.stock))return
  if(!isPost(a)||!isPost(b))return
  const same=a.group&&a.group===b.group
  const raw=t?pose(t):stock
  const r=raw[6],h=raw[12]||r,cm=t?t.cm:Math.round(100*Math.hypot(...geo.span(raw)))
  const low=p=>Math.min(p[2],p[5]),high=p=>Math.max(p[2],p[5])
  const bottom=Math.max(low(a.pose),low(b.pose))+h,top=Math.min(high(a.pose),high(b.pose))-h
  if(top<bottom||level<bottom-.001||level>top+.001)return
  const at=p=>geo.at(p,(level-p[2])/(p[5]-p[2]))
  const x=at(a.pose),y=at(b.pose),n=geo.unit(geo.sub(y,x))
  const face=p=>{
   const {axes:[axis,side,up]}=geo.bounds(p)
   if(!p[12])return p[6]/Math.sqrt(1-geo.dot(axis,n)**2)
   return Math.min(p[6]/Math.abs(geo.dot(side,n)),p[12]/Math.abs(geo.dot(up,n)))
  }
  const first=geo.add(x,geo.scale(n,face(a.pose))),last=geo.sub(y,geo.scale(n,face(b.pose)))
  const gap=geo.dot(geo.sub(last,first),n)
  if(gap<.1||gap>20.47)return
  // Valid v92 saves keep their original 80–120% fit. New mismatches
  // retain their stock length. Never manufacture a joint across air.
  if(legacy&&(cm<80*gap-.001||cm>120*gap+.001))return
  const short=!legacy&&cm<90*gap-.001,over=!legacy&&cm>110*gap+.001
  if(parts(a).length+(same||short?0:parts(b).length)>=limit)return
  const length=over||short?cm/100:gap
  const start=over?geo.add(first,geo.scale(n,(gap-length)/2)):first
  const rail=[...start,...geo.add(start,geo.scale(n,length)),r,raw[7],4]
  if(raw[12])rail.push(-n[1],n[0],0,h)
  if(!geo.touching(rail,a.pose,.003)||!short&&!geo.touching(rail,b.pose,.003))return
  for(const u of beams.values()){
   if(u.stage!==3||u===a||u===b||u===t||Math.hypot(u.pose[0]-x[0],u.pose[1]-x[1])>gap+22)continue
   if(geo.touching(rail,u.pose,-.015))return
  }
  return {rail,gap,same,length,short,over,first,last}
 }
 function fitRail(t,v,token,legacy){
  if(v.length!==9)return
  const [,,,,z,kind,cm,r,bark]=v
  if(![-1,0,1].includes(kind)||cm<10||cm>2047||r<1||r>64||bark<0||bark>0xffffff)return
  if(kind===-1&&(!t||t.cm!==cm))return
  const a=lookup(v.slice(0,2)),b=lookup(v.slice(2,4))
  const fit=postFit(a,b,z/1000,kind===-1?t:null,kind===-1?null:geo.pattern(kind,cm/100,r/100,bark)[0],legacy)
  if(!fit)return
  const rail=kind===-1?adopt(t,[]):build(token)(fit.rail)
  if(!rail)return
  rail.pose=fit.rail;rail.cm=Math.round(100*fit.length)
  if(fit.short)return group([...parts(a),rail],token,[...links(a),{a,b:rail}])
  const rest=fit.same?[]:parts(b),edges=fit.same?[]:links(b)
  group([...parts(a),...rest,rail],token,[...links(a),...edges,{a,b:rail},{a:rail,b}])
 }
 // 234 payloads: bind, detach, saw, rigid move, workbench placement, hinge.
 function replay(ids,args,token){
  if(!Array.isArray(args)||!args.every(Number.isSafeInteger))return
  const [action,...v]=args
  const t=lookup(ids)
  // Optional millidegrees preserve arbitrary slopes on a snapped move.
  if((action===3&&v.length===7||action===4&&v.length===11)&&v.at(-1)===1000){
   v.pop()
   for(let i=v.length-3;i<v.length;i++)v[i]/=1000
  }
  if(action===18||action===19)return fitRail(t,v,token,action===18)
  if(action===4&&v.length===10){
   const [kind,cm,r,bark,...transform]=v
   if(kind<0||kind>geo.recipes.length||cm<1||cm>2047||r<1||r>64||bark<0||bark>0xffffff)return
   const shapes=geo.pattern(kind,cm/100,r/100,bark)
   const poses=move(shapes,[0,0,0],transform),make=build(token)
   const list=poses.map(p=>make(p))
   if(kind===4||kind===5){
    const h=geo.hinge(poses)
    for(const u of list.slice(2))u.hinge=h
   }
   if(kind>=3){
    const length=list.reduce((n,u)=>n+u.cm,0),stock=geo.recipes[kind-1][2]*300
    for(const u of list)u.stockCm=stock*u.cm/length
   }
   if(kind)group(list)
   return
  }
  if(!t)return
  // Record the handoff between land and water once. Replaying the
  // journal must not depend on the current camera or the current tide.
  if(action===16&&v.length===3&&v[2]===t.cm)return millStock(t,v[0],v[1],token)
  if(action===15&&t.built&&t.group&&v[2]===t.group.size&&v[2]<limit&&
     v.length===(t.rig?6:3)&&v[0]>0&&v[0]<t.cm&&
     (v[1]===0||v[1]===1&&v[0]===Math.round(t.cm/2))){
   anchor(t,v.slice(3))
   return severOne(t,v[0],v[1],token)
  }
  if(action===13&&v.length===1&&parts(t).length===v[0]){
   rafts?.launch(parts(t),token)
   return
  }
  if(action===14&&v.length===3&&t.rig?.natural){anchor(t,v);return}
  if(action===12&&v.length===10){
   const other=lookup(v.slice(0,2))
   if(!other||parts(t).length!==v[2]||parts(other).length!==v[3])return
   const plan=pull(t,other,v.slice(4,7),v.slice(7))
   if(plan.problem)return
   const a=adopt(t,center(t)),b=adopt(other,center(other))
   change(parts(b),plan.from,plan.to,v=>v)
   const offset=v.slice(4,7).map(n=>n/1000)
   group([...parts(a),...parts(b)],token,[...links(a),...links(b),{a,b,offset}])
   return
  }
  if(action===10)return openWall(t,v,token)
  if(action===11)return coverRoom(t,v,token)
  if(action===9)return completeRoom(t,v,token)
  if(action===7||action===20)return duplicate(t,v,token,action===20)
  if(action===6&&v.length===6&&!t.rig&&!t.board&&t.placed&&!t.stock){
   change(parts(t),geo.mid(t.pose),v.slice(0,3).map(n=>n/1000),geo.rotation(...v.slice(3).map(n=>n/1000)))
   return
  }
  if(action===0&&v.length===8){
   const other=lookup(v.slice(0,2))
   if(!other||timberId(ids)===timberId(other.ids)||t.group&&t.group===other.group)return
   if(parts(t).length+parts(other).length>limit)return
   if(!t.board&&!other.board&&!t.rig&&!other.rig&&!connect(t,other))return
   const a=adopt(t,v.slice(2,5)),b=adopt(other,v.slice(5))
   if(a&&b){
    const pair=contact(a,b)||{a,b}
    const joints=[...links(a),...links(b),pair]
    // A closed frame has two distinct end seams. Record both so
    // detaching one seam still leaves the other one connected.
    if(geo.wallShape(parts(a).map(pose))?.b&&geo.wallShape(parts(b).map(pose))?.b){
     const dir=geo.unit(geo.span(pose(pair.a)))
     outer:for(const u of parts(a))if(Math.abs(geo.dot(dir,geo.unit(geo.span(pose(u)))))<.05)
      for(const w of parts(b))if(geo.touching(pose(u),pose(w))){joints.push({a:u,b:w});break outer}
    }
    group([...parts(a),...parts(b)],token,joints)
   }
  }else if(action===1&&[0,3].includes(v.length)&&t.group){
   anchor(t,v)
   const rest=parts(t).filter(u=>u!==t)
   t.hinge=null;group(rest,token+'0');group([t],token+'1')
  }else if(action===2&&t.built&&v[0]>0&&v[0]<t.cm){
   const half=[2,5].includes(v.length)&&v[1]===2&&v[0]===Math.round(t.cm/2)
   const nudge=half||[2,5].includes(v.length)&&v[1]===1
   if(!nudge&&![1,4].includes(v.length))return
   if(t.stock&&!adopt(t,[]))return
   anchor(t,v.slice(nudge?2:1))
   sever(t,half?t.cm/2:v[0],token,nudge)
  }else if(action===3&&v.length===6&&!t.board&&!t.loose){
   const piece=adopt(t,[])
   if(!piece)return
   change(parts(piece),geo.mid(piece.pose),v.slice(0,3).map(n=>n/1000),geo.rotation(...v.slice(3)))
   rafts?.rig(parts(piece),token)
  }else if(action===5&&[0,3].includes(v.length)&&t.hinge){
   anchor(t,v)
   const h=t.hinge,origin=h.ends.slice(0,3)
   change(parts(t).filter(u=>u.hinge===h),origin,origin,geo.swing(h))
   h.open=!h.open
   rafts?.rig(parts(t),token)
  }
 }
 function remove(ids,token){
  const t=lookup(ids)
  if(!t)return
  if(t.stock){mesh().unfastenStock(t.ids[1]);return}
  if(t.board)rafts?.remove(t)
  if(t.rig)rafts.unrig(t.rig)
  if(t.group)group(parts(t).filter(u=>u!==t),token)
  t.stage=4;t.group=null
 }
 return {isPost,postFit,mill,canMill,pull,pin,canCopy,doorway,roof,roomPlan,links,jointPoint,detach,copyCost,change,remove,parts,pose,connect,bind,lookup,replay,move,limit,payload,separate}
}
