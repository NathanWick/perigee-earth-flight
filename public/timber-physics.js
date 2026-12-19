// Only newly edited wood is awake. The author simulates the motion, then
// sends one rigid transform through the journal. Opening an old world never
// starts a simulation, changes its joints, or depends on the display rate.
function timberPhysics(g,shop,beams,mesh,commit,settled){
 const {add,sub,scale,dot,cross,unit,mid,span,bounds}=g
 const up=[0,0,1],zero=[0,0,0],active=new Map()
 const step=1/60
 let stormCheck=-Infinity
 let last,lag=0
 const valid=t=>t?.stage===3&&t.placed&&!t.board&&!t.rig&&!t.stock
 function wake(t,delay=0){
  if(!valid(t))return
  const key=t.group||t,prior=active.get(key)
  if(prior&&current(key,prior))return
  const list=shop.parts(t)
  if(!list.every(valid))return
  const start=list.map(t=>t.pose),weights=start.map(p=>Math.hypot(...span(p))*p[6]*(p[12]?4*p[12]:Math.PI*p[6]))
  const mass=weights.reduce((a,b)=>a+b)
  const center=start.reduce((sum,p,i)=>add(sum,scale(mid(p),weights[i]/mass)),zero)
  const inertia=start.reduce((sum,p,i)=>sum+weights[i]/mass*(dot(span(p),span(p))/12+dot(sub(mid(p),center),sub(mid(p),center))),0)
  const hinges=new Map()
  for(const u of list)if(u.hinge)hinges.set(u.hinge,u.hinge.ends)
  const pins=(shop.links?.(t)||[]).filter(e=>e.offset).map(e=>[e,e.offset])
  active.set(key,{t,list,start,poses:start,hinges,pins,center,inertia,age:-delay,vel:[0,0,0],omega:0,spin:0,
   axes:[[1,0,0],[0,1,0],up],changed:false,quiet:0})
 }
 function nearby(x,y,r=2){
  for(const t of beams.values())if(valid(t)){
   const p=t.pose
   const d=r+p[6]+(p[12]||0)
   if(x+d>=Math.min(p[0],p[3])&&x-d<=Math.max(p[0],p[3])&&y+d>=Math.min(p[1],p[4])&&y-d<=Math.max(p[1],p[4]))wake(t)
  }
 }
 // Gaps are measured at real end faces, bottom edges and intermediate
 // points. This distinguishes e.g. two feet from a single central post.
 function samples(p,visit){
  const {axes:[axis,side,normal]}=bounds(p),r=p[6]
  const n=Math.min(32,Math.ceil(Math.hypot(...span(p))/.29))
  const bottom=scale(unit(sub(up,scale(axis,axis[2]))),-r)
  for(let i=0;i<=n;i++){
   const pt=g.at(p,i/n)
   if(p[12]){
    // A wide tread can sit across narrow stringers between its corners.
    if(p[6]>.15)visit(add(pt,scale(normal,normal[2]>0?-p[12]:p[12])))
    for(const j of [-1,1])for(const k of [-1,1])
     visit(add(add(pt,scale(side,j*r)),scale(normal,k*p[12])))
   }else if(Math.abs(axis[2])>.72&&(i===0||i===n)){
    visit(pt)
    for(let j=0;j<8;j++){
     const a=j*Math.PI/4
     visit(add(add(pt,scale(side,r*.52*Math.cos(a))),scale(normal,r*.52*Math.sin(a))))
     visit(add(add(pt,scale(side,r*Math.cos(a))),scale(normal,r*Math.sin(a))))
    }
   }else visit(add(pt,bottom))
  }
 }
 // Closest point of the convex support polygon to the centre of mass.
 // An overhang rotates around this point. The torque vanishes inside.
 function support(points,c){
  points.sort((a,b)=>a[0]-b[0]||a[1]-b[1])
  const turn=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0])
  function chain(){
   const a=[]
   for(const v of points){
    while(a.length>=2&&turn(a.at(-2),a.at(-1),v)<=1e-8)a.pop()
    a.push(v)
   }
   a.pop();return a
  }
  if(points.length===1)return points[0]
  const hull=chain();points.reverse();hull.push(...chain())
  let nearest,dist=Infinity,inside=hull.length>=3
  for(let i=0;i<hull.length;i++){
   const a=hull[i],b=hull[(i+1)%hull.length],d=sub(b,a)
   if(turn(a,b,c)<-1e-6)inside=false
   const t=Math.max(0,Math.min(1,((c[0]-a[0])*d[0]+(c[1]-a[1])*d[1])/(d[0]**2+d[1]**2||1)))
   const p=add(a,scale(d,t)),r=Math.hypot(p[0]-c[0],p[1]-c[1])
   if(r<dist){dist=r;nearest=p}
  }
  return inside?null:nearest
 }
 function advance(b){
  b.age+=step
  if(b.age<0)return
  const {list,t,vel,poses}=b,m=mesh(),dt=step
  let gap=Infinity,contacts=[],wood=false
  const round=list.length===1&&!poses[0][12]&&Math.abs(bounds(poses[0]).axes[0][2])<.88
  const obstacles=[],bases=new Map(),bottom=g.bottom(poses)
  // Only a lower body can support a higher body. Rank whole assemblies,
  // never individual rows. This makes the contact graph acyclic even
  // when several interleaved walls wake up on the same simulation step.
  for(const other of beams.values()){
   if(!valid(other)||other===t||t.group&&t.group===other.group)continue
   const q=other.pose
   if(Math.abs(q[0]-b.center[0])>25+Math.sqrt(b.inertia)||Math.abs(q[1]-b.center[1])>25+Math.sqrt(b.inertia))continue
   const key=other.group||other
   if(!bases.has(key))bases.set(key,g.bottom(shop.parts(other).map(v=>v.pose)))
   if(bases.get(key)<bottom-.001)obstacles.push(q)
  }
  // An interior seam cannot act as a foot. At an actual contact check
  // whether another piece in this body already fills the space below it.
  function exterior(x,y,z,piece){
   for(const q of poses){
    if(q===piece)continue
    const r=q[6]+(q[12]||0)
    if(z<Math.min(q[2],q[5])-r||z>Math.max(q[2],q[5])+r+.07||
       x<Math.min(q[0],q[3])-r||x>Math.max(q[0],q[3])+r||
       y<Math.min(q[1],q[4])-r||y>Math.max(q[1],q[4])+r)continue
    const hit=timberRayHit(g,q,[x,y,z],[0,0,-1],-.0002)
    if(hit&&hit.depth<.064)return false
   }
   return true
  }
  function test(p,piece){
   const [x,y,z]=p
   // The ground may have risen under us. A neighbouring board, however,
   // only supports the underside at contact. Never step up onto the next
   // tread or use a rail passing through a top corner as a new floor.
   let h=m.terrainFoot?m.terrainFoot(x,y,z+.24):m.footing(x,y,z+.24),supported=false
   if(m.stockFloor&&h<z+.018){
    const deck=m.stockFloor(x,y,z+.018)
    if(deck>h+.0001&&exterior(x,y,z,piece)){h=deck;supported=true}
   }
   for(const q of obstacles){
    const r=q[6]
    if(x<Math.min(q[0],q[3])-r||x>Math.max(q[0],q[3])+r||y<Math.min(q[1],q[4])-r||y>Math.max(q[1],q[4])+r||
       z<Math.min(q[2],q[5])-r-.22||z>Math.max(q[2],q[5])+r+.25)continue
    const top=Math.max(q[2],q[5])+r+.1
    const hit=timberRayHit(g,q,[x,y,top],[0,0,-1],-.0002)
    if(hit&&top-hit.depth>h&&top-hit.depth<=z+.06&&exterior(x,y,z,piece)){h=top-hit.depth;supported=true}
   }
   const d=z-h
   if(d<gap-.025)contacts=[]
   gap=Math.min(gap,d)
   if(d<=gap+.025)contacts.push({p,d,supported})
  }
  for(const p of poses)samples(p,v=>test(v,p))
  // Apply wind to the assembly as a whole. Long joined walls catch
  // lateral gusts but have much more dead weight per exposed face.
  const wind=typeof alpine!=='undefined'&&alpine.gust?.(b.center[0],b.center[1],Math.max(0,gap))
  if(wind&&m.ceiling(...b.center)>9999){
   const load=Math.sqrt(list.length),drag=dt*2.65/(1+.36*load)
   vel[0]+=(wind[0]-vel[0])*drag;vel[1]+=(wind[1]-vel[1])*drag
   vel[2]+=dt*(wind[2]/load-1.1*vel[2])
  }
  const landed=(gap<=.004||b.grounded&&gap<.14)&&vel[2]<=9.81*dt
  b.grounded=landed
  let delta=[0,0,0],rotation=v=>v,pivot=b.center,angle=0
  if(!landed){
   vel[2]=Math.max(-16,vel[2]-9.81*dt)
   delta=scale(vel,dt);delta[2]=Math.max(-gap,delta[2])
  }else{
   const feet=contacts.filter(a=>a.d<=gap+.023)
   wood=feet.some(a=>a.supported)
   const edge=support(feet.map(a=>a.p),b.center)
   const arm=edge?sub(b.center,edge):zero
   const lever=Math.hypot(arm[0],arm[1])
   // A small contact patch models bark compression, preventing chatter
   // on a level stack. Eccentric loading and lost posts still tip it.
   if(lever>.028&&arm[2]>0){
    const axis=unit(cross(up,arm))
    b.omega=Math.min(3.4,b.omega+dt*9.81*lever/(b.inertia+dot(arm,arm)+.001))
    angle=Math.min(dt*b.omega,Math.atan2(lever,arm[2])+.02)
    pivot=edge
    rotation=v=>add(add(scale(v,Math.cos(angle)),scale(cross(axis,v),Math.sin(angle))),scale(axis,dot(axis,v)*(1-Math.cos(angle))))
   }else b.omega=0
   // Rolling resistance is low across the grain. Sliding axially,
   // and dragging a flat board or a complete wall, costs more force.
   let gx=0,gy=0
   if(!wood)for(const {p:[x,y,z]} of feet){
    const floor=(u,v)=>(m.terrainFoot||m.footing)(u,v,z+.45)
    gx+=(floor(x+.16,y)-floor(x-.16,y))/.32
    gy+=(floor(x,y+.16)-floor(x,y-.16))/.32
   }
   gx/=feet.length;gy/=feet.length
   const slope=Math.hypot(gx,gy),tangent=1+slope*slope
   const axis=unit(span(poses[0])),along=unit([axis[0],axis[1],0]),across=cross(up,along)
   const slide=(dir,resistance,k)=>{
    const drive=dot([gx,gy,0],dir),rate=dot(vel,dir)
    const v=rate-9.81*dt*drive*k/tangent
    return Math.sign(v)*Math.max(0,Math.abs(v)-9.81*dt*resistance*k/Math.sqrt(tangent))
   }
   const roll=round&&!wood
   const a=slide(along,.46,1),r=slide(across,roll?.075:.46,roll?2/3:1)
   vel[0]=a*along[0]+r*across[0];vel[1]=a*along[1]+r*across[1];vel[2]=0
   const speed=Math.hypot(vel[0],vel[1])
   if(speed>10){vel[0]*=10/speed;vel[1]*=10/speed}
   delta=[vel[0]*dt,vel[1]*dt,-gap]
   if(roll)b.spin-=r*dt/poses[0][6]
  }
  const moving=Math.hypot(...delta)>.0001||angle>0
  b.quiet=moving?0:b.quiet+dt
  if(!moving)return
  // Follow lost contacts up a stack. A deck can move off a post which
  // was itself resting on a different piece. Test the entire former span.
  if(!b.changed)for(const other of beams.values()){
   if(!valid(other)||active.has(other.group||other))continue
   const q=other.pose
   if(poses.some(p=>mid(q)[2]>=mid(p)[2]&&g.touching(p,q,.035)))wake(other)
  }
  const dest=add(pivot,delta)
  b.axes=b.axes.map(rotation)
  b.center=add(dest,rotation(sub(b.center,pivot)))
  shop.change(list,pivot,dest,rotation)
  b.poses=list.map(u=>u.pose);b.changed=true
  if(round)t.spin=b.spin
 }
 function current(key,b){
  return (b.t.group||b.t)===key&&b.list.every((t,i)=>valid(t)&&t.pose===b.poses[i])
 }
 function finish(key,b){
  active.delete(key)
  if(!b.changed||!current(key,b))return
  const rot=v=>b.axes.reduce((sum,a,i)=>add(sum,scale(a,v[i])),zero)
  const data=[6,...mid(b.t.pose).map(n=>Math.round(n*1000)),...g.angles(rot).map(n=>Math.round(n*1000))]
  // Replay applies the transform once, from the unmodified source pose.
  b.list.forEach((t,i)=>t.pose=b.start[i])
  for(const [hinge,ends] of b.hinges)hinge.ends=ends
  for(const [joint,offset] of b.pins)joint.offset=offset
  if(commit(b.t,data)===false){
   b.list.forEach((t,i)=>t.pose=b.start[i])
   shop.change(b.list,mid(b.start[0]),mid(b.poses[0]),rot)
  }
 }
 function tick(now,hold){
  const elapsed=last==null?0:Math.max(0,Math.min(now-last,.18))
  last=now
  const storm=typeof alpine!=='undefined'&&alpine.funnel
  if(storm&&(now>=stormCheck||now+.3<stormCheck)){
   stormCheck=now+.26
   const [x,y,grade]=storm
   // At the skirt wind is weaker than static friction. Avoid waking
   // every body on the map or disturbing unrelated saved builds.
   nearby(x,y,9+8*grade)
  }
  if(!active.size){lag=0;return}
  lag+=elapsed
  while(lag>=step){
   lag-=step
   for(const [key,b] of active){
    if(!current(key,b)){active.delete(key);continue}
    if(hold&&b.list.includes(hold))continue
    advance(b)
    if(b.quiet>.22){
     finish(key,b)
     settled?.(b.list)
    }
   }
  }
 }
 // Saving or editing a different wall must never freeze a falling one.
 // Record a rigid checkpoint and retain its velocity for the next frame.
 function flush(resume=false){
  for(const [key,b] of [...active]){
   if(resume&&!b.changed)continue
   finish(key,b)
   if(resume&&valid(b.t)){
    wake(b.t)
    const next=active.get(b.t.group||b.t)
    if(next)Object.assign(next,{vel:b.vel,omega:b.omega,spin:b.spin,quiet:b.quiet,grounded:b.grounded})
   }
  }
 }
 function saveMotion(){
  return [...active].filter(([key,b])=>current(key,b)).map(([,b])=>[...b.t.ids,...b.vel,b.omega,b.spin])
 }
 function restoreMotion(rows){
  if(!Array.isArray(rows))return
  for(const a of rows){
   if(!Array.isArray(a)||a.length!==7||!a.every(Number.isFinite)||!a.slice(0,2).every(Number.isSafeInteger))continue
   const t=shop.lookup(a.slice(0,2))
   if(!valid(t)||Math.hypot(...a.slice(2,5))>20||Math.abs(a[5])>3.5)continue
   wake(t)
   const b=active.get(t.group||t)
   if(b){b.vel=a.slice(2,5);b.omega=a[5];b.spin=a[6]}
  }
 }
 return {tick,flush,wake,nearby,saveMotion,restoreMotion,get moving(){return active.size>0},clear(){active.clear();last=undefined;lag=0}}
}
