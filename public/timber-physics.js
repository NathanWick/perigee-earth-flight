// Only newly edited wood is awake. The author simulates the motion, then
// sends one rigid transform through the journal. Opening an old world never
// starts a simulation, changes its joints, or depends on the display rate.
// The terrain chart uses the waterline as its tread in natural rivers.
// Seat a wheel's frame into the wet bed by up to half a metre. Banks,
// bridges and the real dry floor still support its feet.
function wheelFoot(m,x,y,h){
 const d=m.waterDepth(x,y)
 if(d<=0)return h
 const line=m.terrainLevel(x,y)
 return Math.abs(line-h)<.02?line-Math.min(.54,d):h
}
function timberPhysics(g,shop,beams,mesh,commit,settled,getAnimals,standing){
 const {add,sub,scale,dot,cross,unit,mid,span,bounds}=g
 const up=[0,0,1],zero=[0,0,0],active=new Map()
 const step=1/60
 // A beam can lift a whole building of several joined groups. They are one
 // body until it lies still: `along` tells whose body each of them is in.
 const along=new Map(),keyOf=t=>t.group||t
 const busy=key=>active.get(key)||active.get(along.get(key))
 const drop=(key,b)=>{active.delete(key);for(const k of b.keys)if(along.get(k)===key)along.delete(k)}
 let stormCheck=-Infinity
 let last,lag=0
 const valid=t=>t?.stage===3&&t.placed&&!t.board&&!t.rig&&!t.stock
 // Wood set by a builder stands on a footing instead of on its few exact
 // contact points: the foot of a plumb post, the level bottom course of a
 // joined build, or a level log let into the soil. The footing resists
 // tipping within a small margin around its base. Derive it from the poses
 // and the live ground, so nothing is saved and digging it out still
 // brings the build down. Storms, blasts and vehicles wake it by force.
 const settling=.65
 function footed(list){
  const m=mesh(),ground=m.terrainFoot||m.footing
  if(!ground)return false
  const feet=[]
  let touching=false,center=[0,0,0],mass=0
  function rest(x,y,z,spread,slack){
   const gap=z-ground(x,y,z+.7)
   if(gap>slack||gap<-1)return
   if(gap<.035)touching=true
   for(let i=0;i<8;i++)feet.push([x+spread*Math.cos(i*Math.PI/4),y+spread*Math.sin(i*Math.PI/4),z])
  }
  const fixed=[]
  for(const {pose:p,item} of list){
   const weight=Math.hypot(...span(p))*p[6]*(p[12]?4*p[12]:Math.PI*p[6])
   center=add(center,scale(mid(p),weight));mass+=weight
   // Furniture settles onto the floor like any other loose object.
   if(!item?.category||item.category==='Building')fixed.push(p)
  }
  for(const p of footprint(fixed)){
   const v=span(p),length=Math.hypot(...v),lean=Math.abs(v[2])/length
   if(lean>.985){
    const foot=g.at(p,v[2]>0?0:1)
    rest(...foot,.5,.12)
   }else if(lean<.02){
    const low=bounds(p).extent(up)-Math.abs(v[2])/2,n=Math.max(1,Math.ceil(length/.5))
    const bottoms=Array.from({length:n+1},(_,i)=>{const [x,y,z]=g.at(p,i/n);return [x,y,z-low]})
    // A single log only counts when its bark is let into the soil.
    if(list.length===1&&!bottoms.some(([x,y,z])=>ground(x,y,z+.7)-z>.02))continue
    for(const [x,y,z] of bottoms)rest(x,y,z,.3,settling)
   }
  }
  return touching&&mass>0&&!support(feet,scale(center,1/mass))
 }
 // How deep the foot of an upright piece stands in the soil, straight
 // down, once that is deep enough to hold it. Like a footing this comes
 // from the pose and the live ground, so a save needs nothing new and
 // digging the post out frees it again.
 function driven(p){
  const m=mesh(),ground=m.terrainFoot||m.footing,v=span(p),steep=Math.abs(v[2])/Math.hypot(...v)
  if(!ground||!(steep>.5))return 0
  const [x,y,z]=g.at(p,v[2]>0?0:1),depth=ground(x,y,z+1.2)-z
  return depth>=.22*steep?depth:0
 }
 function wake(t,delay=0,force=false,whole){
  if(!valid(t))return
  const key=keyOf(t),lead=along.get(key),prior=busy(key)
  if(prior&&current(lead||key,prior)){
   // It may still be settling by itself when somebody takes the whole of it.
   if(!whole?.some(u=>busy(keyOf(u))!==prior))return
   finish(lead||key,prior)
  }else if(prior)drop(lead||key,prior)
  const parts=[t,...whole||[]].filter((u,i,all)=>valid(u)&&all.findIndex(v=>keyOf(v)===keyOf(u))===i)
  const sections=parts.map(u=>({t:u,list:shop.parts(u)})),list=sections.flatMap(q=>q.list)
  if(!list.every(valid))return
  // A plumb post driven into the bed is a foundation until dug free.
  // Re-evaluate on each terrain wake, including after moving the post.
  if(globalThis.fieldSession==='channel'&&list.some(({pose:p})=>
   !p[12]&&Math.hypot(p[3]-p[0],p[4]-p[1])<.01&&
   mesh().elevation(p[0],p[1])-Math.min(p[2],p[5])>=.24))return
  // One driven post holds everything joined to it. Only a storm or a blast
  // can pull it out.
  if(!force&&(list.some(u=>driven(u.pose))||footed(list)))return
  const start=list.map(t=>t.pose),weights=start.map(p=>Math.hypot(...span(p))*p[6]*(p[12]?4*p[12]:Math.PI*p[6]))
  const mass=weights.reduce((a,b)=>a+b)
  const center=start.reduce((sum,p,i)=>add(sum,scale(mid(p),weights[i]/mass)),zero)
  const inertia=start.reduce((sum,p,i)=>sum+weights[i]/mass*(dot(span(p),span(p))/12+dot(sub(mid(p),center),sub(mid(p),center))),0)
  const hinges=new Map(),controls=new Map()
  for(const u of list){
   if(u.hinge)hinges.set(u.hinge,u.hinge.ends)
   if(u.control&&u===u.item.list[u.control.ids[0]])controls.set(u.control,u.control.axis)
  }
  const pins=parts.flatMap(u=>shop.links?.(u)||[]).filter(e=>e.offset).map(e=>[e,e.offset])
  for(const u of parts.slice(1)){
   const k=keyOf(u),b=active.get(k)
   if(b)finish(k,b)
   along.set(k,key)
  }
  for(const q of sections)q.start=q.list.map(u=>u.pose)
  start.splice(0,start.length,...list.map(u=>u.pose))
  const radius=Math.max(...start.flatMap(p=>[0,1].map(i=>Math.hypot(...sub(g.at(p,i),center))+p[6]+(p[12]||0))))
  // Whoever pulls a build out of the ground may push it in again: its posts
  // go as deep where it comes down as they stood before.
  const roots=whole?list.map(u=>driven(u.pose)):null
  active.set(key,{roots:roots?.some(d=>d)?roots:null,radius,mass:mass*kinds.materials.wood.density,yawRate:0,t,list,start,poses:start,sections,keys:new Set(parts.map(keyOf)),hinges,controls,pins,center,inertia,age:-delay,vel:[0,0,0],omega:0,spin:0,
   axes:[[1,0,0],[0,1,0],up],changed:false,quiet:0})
 }
 function nearby(x,y,r=2,force=false){
  for(const t of beams.values())if(valid(t)){
   const p=t.pose
   const d=r+p[6]+(p[12]||0)
   if(x+d>=Math.min(p[0],p[3])&&x-d<=Math.max(p[0],p[3])&&y+d>=Math.min(p[1],p[4])&&y-d<=Math.max(p[1],p[4]))wake(t,0,force)
  }
 }
 // A rigid run of identical, touching courses has one exposed underside.
 // Reduce only support probes. Mass, collisions, joints and editable poses
 // still use the real pieces. A gap, cut, change of roll or lean starts a
 // new run. Pose arrays are replaced on motion, so a tip invalidates it.
 function footprint(poses){
  if(poses.length<2)return poses
  const runs=new Map(),feet=[]
  for(const p of poses){
   if(Math.abs(p[5]-p[2])>1e-7||p[12]&&Math.abs(p[11])>1e-7){
    feet.push(p);continue
   }
   const key=[p[0],p[1],p[3],p[4],p[6],...(p[12]?[p[9],p[10],p[12],p[13]||0]:[])].join(',')
   if(!runs.has(key))runs.set(key,[])
   runs.get(key).push(p)
  }
  if(runs.size+feet.length===poses.length)return poses
  for(const run of runs.values()){
   let top=-Infinity
   for(const p of run.sort((a,b)=>a[2]-b[2])){
    const h=p[12]||p[6]
    if(p[2]-h>top+.0005)feet.push(p)
    top=p[2]+h
   }
  }
  return feet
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
 // The renderer and the axe share a scratch buffer. Copy each plot before
 // another query can overwrite it. One cell owns each tree or rock, even
 // when several forest layers or overlapping searches report the same site.
 const cells=new Map()
 let stamp,animals,held
 const holiday=()=>typeof festive!=='undefined'&&festive?1:0
 function survey(m){
  const revision=2*(m.contactStamp?.()||0)+holiday()
  if(stamp!==revision){cells.clear();stamp=revision}
  return revision
 }
 // Trunks, stumps and boulders around a point, shared by timber and vehicles.
 function columns(x,y,r,m){
  if(!m?.contactSites)return []
  survey(m)
  const items=[]
  for(let i=Math.floor((x-r)/10);i<=Math.floor((x+r)/10);i++)
  for(let j=Math.floor((y-r)/10);j<=Math.floor((y+r)/10);j++){
   const key=i+','+j
   if(!cells.has(key)){
    const ptr=m.contactSites(10*i+5,10*j+5)
    const v=new Float32Array(m.memory.buffer,ptr),found=new Map()
    for(let k=1;k<=v[0]*8;k+=8){
     const u=v[k+3],w=v[k+4]
     if(Math.floor(u/10)!==i||Math.floor(w/10)!==j)continue
     found.set(u+','+w,{type:v[k],x:u,y:w,z:v[k+5],h:v[k+6],r:v[k+7]})
    }
    if(cells.size>=96)cells.delete(cells.keys().next().value)
    cells.set(key,[...found.values()])
   }
   items.push(...cells.get(key))
  }
  return items
 }
 function scenery(b,m){
  if(!m.contactSites)return []
  const [x,y,z]=b.center,r=b.radius+2.65
  const old=b.region,revision=survey(m)
  if(old&&old.revision===revision&&Math.hypot(x-old.x,y-old.y,z-old.z)<.9)return old.items
  const items=(standing?standing(x,y,r):columns(x,y,r,m)).filter(o=>Math.hypot(o.x-x,o.y-y)<b.radius+o.r+1.28)
  // Include the original joinery at the village and zoo, even before a
  // player picks those pieces up and turns them into editable timber.
  const stock=[]
  if(m.stockNearby&&m.stockData){
   const ids=new Int32Array(m.memory.buffer,m.stockNearby(x,y,z,1))
   for(let i=1;i<=ids[0];i++){
    const ptr=m.stockData(ids[i])
    if(!ptr)continue
    const q=new Float32Array(m.memory.buffer,ptr,14)
    stock.push([...q.slice(0,9),...q.slice(10)])
   }
  }
  b.region={x,y,z,items,stock,revision}
  return items
 }
 // Closest points on finite axes, including the parallel and end cases.
 // A vertical axis models the occupied height of a trunk, stone or animal.
 const clamp=t=>Math.max(0,Math.min(1,t))
 function contact(p,q){
  const a=span(p),d=span(q),v=sub(p.slice(0,3),q)
  const aa=dot(a,a)||1e-10,dd=dot(d,d)||1e-10,ad=dot(a,d),av=dot(a,v),dv=dot(d,v)
  const det=aa*dd-ad*ad
  let u=det>1e-9?clamp((ad*dv-dd*av)/det):.5
  let t=clamp((ad*u+dv)/dd)
  u=clamp((ad*t-av)/aa)
  t=clamp((ad*u+dv)/dd)
  return [g.at(p,u),g.at(q,t)]
 }
 function collide(b,solids,rails,delta,tilt,pivot,angle){
  const {vel,center,poses}=b
  let yaw=b.yawRate*step
  const reach=Math.hypot(delta[0],delta[1])+b.radius*(Math.abs(yaw)+angle)
  if(reach<1e-7)return 0
  const hits=[],I=b.inertia+.004
  function hull(p,o){
   const c=physicalBodies.member(o.hull,p,bounds,reach+.05)
   if(!c||c.gap>reach+.001)return
   const nx=-c.nx,ny=-c.ny,n=[nx,ny,0],offset=sub([c.x,c.y,c.z],pivot)
   hits.push({nx,ny,arm:(c.x-center[0])*ny-(c.y-center[1])*nx,tip:angle?dot(sub(tilt(offset),offset),n):0,
    gap:Math.max(0,c.gap),o,rise:9,overlap:c.gap<-.025,at:[c.x,c.y,c.z]})
  }
  function pair(p,q,o){
   const width=p[6]+(p[12]||0)+q[6]+(q[12]||0)+reach
   if(Math.min(p[0],p[3])>Math.max(q[0],q[3])+width||Math.max(p[0],p[3])<Math.min(q[0],q[3])-width||
      Math.min(p[1],p[4])>Math.max(q[1],q[4])+width||Math.max(p[1],p[4])<Math.min(q[1],q[4])-width)return
   const A=bounds(p),B=bounds(q)
   // Resting on a deck is a floor contact, not a sideways obstruction.
   if(Math.abs(A.center[2]-B.center[2])>=A.extent(up)+B.extent(up)-.012)return
   const [pt,target]=contact(p,q),x=pt[0]-target[0],y=pt[1]-target[1],d=Math.hypot(x,y)
   if(d<1e-6||d>width)return
   const nx=x/d,ny=y/d,n=[nx,ny,0]
   const radius=(pose,box)=>pose[12]?box.extent(n)-.5*Math.abs(dot(span(pose),n)):pose[6]
   const gap=d-radius(p,A)-radius(q,B)
   if(gap>reach+.001)return
   const arm=(pt[0]-center[0])*ny-(pt[1]-center[1])*nx
   const offset=sub(pt,pivot),tip=angle?dot(sub(tilt(offset),offset),n):0
   const rise=o?o.z+o.h-pt[2]+p[6]:0
   if(o&&o===b.ramp&&!b.grounded&&vel[2]>0) return
   hits.push({nx,ny,arm,tip,gap:Math.max(0,gap),o,rise,overlap:gap<-.025})
  }
  for(const p of poses)for(const q of rails)pair(p,q)
  for(const o of [...solids,...animals]){
   if(Math.abs(o.x-center[0])>b.radius+o.r+reach||Math.abs(o.y-center[1])>b.radius+o.r+reach)continue
   // The vehicle it lies on is a floor to it, not something in its way.
   if(o.hull){if(!b.bed||b.bed.rig!==o.rig)for(const p of poses)hull(p,o);continue}
   const q=o.bone?[...o.bone.slice(0,6),(o.bone[6]+o.bone[7])/2]:[o.x,o.y,o.z,o.x,o.y,o.z+o.h,o.r]
   for(const p of poses)pair(p,q,o)
  }
  // Limit only inward travel. Never lift or eject a pre-existing overlap.
  // An eccentric impact converts some of the linear momentum into a turn.
  for(let pass=0;pass<3;pass++)for(const hit of hits){
   const {nx,ny,arm,tip,gap,o}=hit
   if(hit.ramped)continue
   const depth=-(delta[0]*nx+delta[1]*ny+yaw*arm+tip+gap)
   if(depth<=1e-8)continue
   const speed=-(vel[0]*nx+vel[1]*ny+b.yawRate*arm+tip/step)
   // A low stone can redirect a rolling cylinder's inward velocity.
   // Require the ballistic arc to clear the crest. Never add energy
   // from a stationary overlap, an animal push or a rotating wall.
   if(!pass&&b.grounded&&poses.length===1&&!poses[0][12]&&!hit.overlap&&
      (o?.type===2||o?.type===3)&&o.h<.46&&hit.rise>0&&hit.rise<.44){
    const inward=-vel[0]*nx-vel[1]*ny
    const lift=inward*.54,forward=inward*Math.sqrt(1-.54**2)
    const time=(o.r+poses[0][6])/forward
    if(inward>4.2&&lift*time-4.905*time*time>=hit.rise){
     vel[0]+=nx*(inward-forward);vel[1]+=ny*(inward-forward);vel[2]=lift
     delta[0]=step*vel[0];delta[1]=step*vel[1];delta[2]+=step*lift
     b.grounded=false;b.ramp=o;hit.ramped=true;continue
    }
   }
   const resistance=1+arm*arm/I
   let ratio=0,moved=0
   if(o?.push&&!pass){
    ratio=b.mass/o.mass
    const request=Math.min(.3,depth*ratio/(resistance+ratio))
    moved=o.push(-nx,-ny,request,speed)||0
    if(moved<request-.00001)ratio=0
    o.x-=nx*moved;o.y-=ny*moved;hit.gap+=moved
   }
   const correction=(depth-moved)/resistance
   delta[0]+=nx*correction;delta[1]+=ny*correction;yaw+=arm*correction/I
   if(speed>0){
    if(o?.strike&&!pass){
     ratio=b.mass/o.mass
     o.strike(-nx,-ny,b.mass*physicalBodies.impulse(speed,resistance,ratio),...hit.at)
    }
    const kick=speed*(speed>.85?1.12:1)/(resistance+ratio)
    vel[0]+=nx*kick;vel[1]+=ny*kick
    b.yawRate=Math.max(-2.6,Math.min(2.6,b.yawRate+arm*kick/I))
   }
  }
  return yaw
 }
 // Only on request. Use the solver's actual feet and support polygon
 // without waking a body, integrating forces or journalling a transform.
 function balance(poses,t={}){
  if(!poses.length||poses.length>64)return
  const weights=poses.map(p=>Math.hypot(...span(p))*p[6]*(p[12]?4*p[12]:Math.PI*p[6]))
  const mass=weights.reduce((a,b)=>a+b)
  if(!(mass>0))return
  const center=poses.reduce((sum,p,i)=>add(sum,scale(mid(p),weights[i]/mass)),zero)
  const radius=Math.max(...poses.flatMap(p=>[0,1].map(i=>Math.hypot(...sub(g.at(p,i),center))+p[6]+(p[12]||0))))
  if(radius>40)return
  return advance({poses,t:t||{},center,radius,inertia:radius*radius,age:0,mass:mass*kinds.materials.wood.density,list:poses},true)
 }
 function advance(b,inspect=false){
  const gravity=gravityHere(globalThis.groundId||0)
  b.age+=step
  if(b.age<0)return
  const {list,t,vel,poses}=b,m=mesh(),dt=step,wheel=t.item?.key==='wheel'
  let gap=Infinity,contacts=[],wood=false
  const sweep=[] // underside samples within one maximum tipping step
  const sweepDepth=2*b.radius*3.4*dt
  const round=list.length===1&&!poses[0][12]&&Math.abs(bounds(poses[0]).axes[0][2])<.88
  // A long cylinder may otherwise count its midpoint as supported while
  // the raised tip is still nearly twice the contact tolerance in the air.
  const patch=round?.0015:.023
  const solids=scenery(b,m),rails=b.region?.stock.slice()||[]
  if(b.sampled!==poses){
   b.sampled=poses;b.feet=footprint(poses)
   b.sunk=b.roots&&new Map(poses.map((p,i)=>[p,b.roots[i]]))
   b.bottom=g.bottom(b.feet)
   b.ceiling=Math.max(...b.feet.map(p=>mid(p)[2]+bounds(p).extent(up)))
   // A whole house stands on its lowest courses, not on its roof.
   if(b.feet.length>40)b.feet=b.feet.filter(p=>mid(p)[2]-bounds(p).extent(up)<b.bottom+1.2)
  }
  const obstacles=[],bases=new Map(),bottom=b.bottom,decks=animals?.filter(o=>o.hull)||[]
  let deck
  let activeSupport=false
  // Only a lower body can support a higher body. Rank whole assemblies,
  // never individual rows. This makes the contact graph acyclic even
  // when several interleaved walls wake up on the same simulation step.
  for(const other of beams.values()){
   if(!valid(other)||(b.keys?b.keys.has(keyOf(other)):other===t||t.group&&t.group===other.group)||other===held||held?.group&&held.group===other.group)continue
   const q=other.pose
   if(Math.abs(q[0]-b.center[0])>25+Math.sqrt(b.inertia)||Math.abs(q[1]-b.center[1])>25+Math.sqrt(b.inertia))continue
   rails.push(q)
   // Same vertical rejection as the point tests, before expanding
   // another assembly to compute its lowest member.
   if(bottom>Math.max(q[2],q[5])+q[6]+.25||b.ceiling<Math.min(q[2],q[5])-q[6]-.22)continue
   const key=other.group||other
   if(!bases.has(key))bases.set(key,g.bottom(shop.parts(other).map(v=>v.pose)))
   if(bases.get(key)<bottom-.001){
    obstacles.push(q)
    if(busy(key))activeSupport=true
   }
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
   if(wheel)h=wheelFoot(m,x,y,h)
   for(const site of solids){
    const top=site.z+site.h
    if(site.type&&top>h&&top<=z+.045&&(x-site.x)**2+(y-site.y)**2<=site.r**2){h=top;supported=true}
   }
   for(const o of decks){
    if(o.bed){const on=frames.under([o.bed],p,.06);if(on&&on.z>h){h=on.z;supported=true;deck=o}continue}
    const [f,l]=o.hull.local(x,y)
    if(Math.abs(f)>o.hull.length||Math.abs(l)>o.hull.width)continue
    const top=o.hull.top(f,l)
    if(top>h&&top<=z+.06){h=top;supported=true;deck=o}
   }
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
   if(d<=gap+sweepDepth)sweep.push(x,y,z,d)
   if(d<gap-.025)contacts=[]
   gap=Math.min(gap,d)
   if(d<=gap+.025)contacts.push({p,d,supported})
  }
  for(const p of b.feet){const d=b.sunk?.get(p)||0;samples(p,d?v=>test([v[0],v[1],v[2]+d],p):v=>test(v,p))}
  if(inspect){
   const feet=contacts.filter(a=>a.d<=gap+patch).map(a=>a.p)
   if(!feet.length)return
   const pivot=support(feet.slice(),b.center)
   return {center:b.center,mass:b.mass,feet,gap,pivot:pivot&&Math.hypot(pivot[0]-b.center[0],pivot[1]-b.center[1])>.028?pivot:null}
  }
  // Apply wind to the assembly as a whole. Long joined walls catch
  // lateral gusts but have much more dead weight per exposed face.
  const wind=typeof alpine!=='undefined'&&(alpine.airMoving||globalThis.slides?.moving)&&alpine.flow?.(...b.center,{tall:.3,mass:b.mass||30,u:vel[0],v:vel[1],dt,dry:true})
  if(wind){for(let i=0;i<3;i++)vel[i]+=wind.go[i];if(wind.go[2])vel[2]*=Math.exp(-1.1*dt)}
  const landed=(gap<=.004||b.grounded&&gap<.14)&&vel[2]<=gravity*dt
  b.grounded=landed
  let delta=[0,0,0],rotation=v=>v,pivot=b.center,angle=0,bed=null
  if(!landed){
   // Wood from the hand falls like everything else that is thrown.
   vel[2]=Math.max(-40,vel[2]-(b.thrown?thrownGravity(vel[2]):gravity)*dt)
   delta=scale(vel,dt);delta[2]=Math.max(-gap,delta[2])
  }else{
   const feet=contacts.filter(a=>a.d<=gap+patch)
   wood=feet.some(a=>a.supported)
   const edge=support(feet.map(a=>a.p),b.center)
   const arm=edge?sub(b.center,edge):zero
   const lever=Math.hypot(arm[0],arm[1])
   // A small contact patch models bark compression, preventing chatter
   // on a level stack. Eccentric loading and lost posts still tip it.
   // A downhill end still has weight when the uphill end pivots
   // above the mass centre. Only the horizontal moment arm matters.
   // The sweep below stops the rotation at the far end or any earlier
   // contact (a ridge, rock or supporting beam).
   if(lever>.028){
    const axis=unit(cross(up,arm))
    // A new support can reverse the pivot. Reusing an unsigned speed
    // then drives the opposite end into the floor at full impact speed.
    const carried=b.tipAxis?b.omega*Math.max(0,dot(axis,b.tipAxis)):b.omega
    b.tipAxis=axis
    b.omega=Math.min(3.4,carried+dt*gravity*lever/(b.inertia+dot(arm,arm)+.001))
    angle=Math.min(dt*b.omega,Math.atan2(lever,arm[2])+.02)
    pivot=edge
    // Stop at the first new support, accounting for the common -gap
    // translation. Reuse ground samples instead of querying terrain again.
    const sin=Math.sin(angle),drop=1-Math.cos(angle)
    let fraction=1
    for(let i=0;i<sweep.length;i+=4){
     const free=sweep[i+3]-gap
     if(free<=patch)continue
     const fall=(sweep[i+2]-edge[2])*drop+
      (axis[1]*(sweep[i]-edge[0])-axis[0]*(sweep[i+1]-edge[1]))*sin
     if(fall>free)fraction=Math.min(fraction,free/fall)
    }
    if(fraction<1){angle*=fraction;b.omega=0}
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
    const v=rate-gravity*dt*drive*k/tangent
    return Math.sign(v)*Math.max(0,Math.abs(v)-gravity*dt*resistance*k/Math.sqrt(tangent))
   }
   const roll=round&&!wood
   // Friction drags timber along with the vehicle under it. On a carrier of
   // frames.js the bed has taken it along already, see haul: what is left to
   // move here is its own way over the bed.
   const under=deck?.bed||null,ride=under?frames.pace(under,b.center):deck?.moving?deck.velocity:null
   bed=under
   if(under&&!b.bed)b.yawRate+=under.body.spin
   if(ride){vel[0]-=ride[0];vel[1]-=ride[1];activeSupport=true}
   const hold=under?frames.grip:.46,a=slide(along,hold,1),r=slide(across,roll?.075:hold,roll?2/3:1)
   vel[0]=a*along[0]+r*across[0];vel[1]=a*along[1]+r*across[1];vel[2]=0
   const speed=Math.hypot(vel[0],vel[1])
   if(speed>10){vel[0]*=10/speed;vel[1]*=10/speed}
   if(ride){vel[0]+=ride[0];vel[1]+=ride[1]}
   // The contact ray is inset by .2 mm to reject grazing edges. Do
   // not turn that inset into vertical motion and another journal edit
   // on every seated course. The journal itself resolves millimetres.
   const own=under?sub(vel,ride):vel
   delta=[own[0]*dt,own[1]*dt,wood&&Math.abs(gap)<.0005?0:-gap]
  }
  b.yawRate*=landed?.966:.997
  if(b.bed&&!bed)b.yawRate-=b.bed.of.body.spin
  b.bed=bed&&{of:bed,rig:deck.rig,p:bed.p,axes:bed.axes,pace:frames.pace(bed,b.center)}
  if(Math.abs(b.yawRate)<.003)b.yawRate=0
  const yaw=collide(b,solids,rails,delta,rotation,pivot,angle)
  if(yaw){
   const turn=g.rotation(-yaw*180/Math.PI,0,0),tilt=rotation
   // Rotate about the mass centre after the existing support-edge tilt.
   const offset=tilt(sub(b.center,pivot))
   delta=add(delta,sub(offset,turn(offset)))
   rotation=v=>turn(tilt(v))
  }
  if(round&&landed&&!wood)b.spin-=dot(delta,unit(cross(up,span(poses[0]))))/poses[0][6]
  const moving=Math.hypot(...delta)>.0001||angle>0||Math.abs(yaw)*b.radius>.0001
  b.quiet=moving?0:b.quiet+dt
  if(!moving){
   // A newly seated assembly at rest on static supports needs no more
   // identical solves. A moved support, storm or terrain edit wakes it.
   if(landed&&!activeSupport&&!wind&&!b.changed&&!b.omega&&!b.yawRate&&
      (poses.length>1||poses[0][12])&&vel.every(v=>!v))b.quiet=.23
   return
  }
  // Follow lost contacts up a stack. A deck can move off a post which
  // was itself resting on a different piece. Test the entire former span.
  if(!b.changed)for(const other of beams.values()){
   if(!valid(other)||busy(keyOf(other)))continue
   const q=other.pose
   if(poses.some(p=>{
    const r=p[6]+(p[12]||0)+q[6]+(q[12]||0)+.035
    return q[2]+q[5]>=p[2]+p[5]&&Math.min(q[2],q[5])<=Math.max(p[2],p[5])+r&&g.touching(p,q,.035)
   }))wake(other)
  }
  const dest=add(pivot,delta)
  b.axes=b.axes.map(rotation)
  b.center=add(dest,rotation(sub(b.center,pivot)))
  for(const q of b.sections)shop.change(q.list,pivot,dest,rotation)
  b.poses=list.map(u=>u.pose);b.changed=true
  if(round)t.spin=b.spin
 }
 function current(key,b){
  return (b.t.group||b.t)===key&&b.list.every((t,i)=>valid(t)&&t.pose===b.poses[i])
 }
 function finish(key,b){
  drop(key,b)
  if(!b.changed||!current(key,b))return
  const rot=v=>b.axes.reduce((sum,a,i)=>add(sum,scale(a,v[i])),zero)
  const row=t=>[6,...mid(t.pose).map(n=>Math.round(n*1000)),...g.angles(rot).map(n=>Math.round(n*1000))]
  const rows=b.sections.map(q=>[q,row(q.t),q.list.map(u=>u.pose)])
  // Replay applies the transform once, from the unmodified source pose.
  b.list.forEach((t,i)=>t.pose=b.start[i])
  for(const [hinge,ends] of b.hinges)hinge.ends=ends
  for(const [control,axis] of b.controls)control.axis=axis
  for(const [joint,offset] of b.pins)joint.offset=offset
  for(const [q,data,poses] of rows)if(commit(q.t,data)===false){
   q.list.forEach((t,i)=>t.pose=q.start[i])
   shop.change(q.list,mid(q.start[0]),mid(poses[0]),rot)
  }
 }
 // Where the bed under it has gone since the last tick, turned and tilted with
 // it. It comes first, so a slow picture loses nothing on the road.
 function haul(b,elapsed){
  const {rig,p,axes,pace}=b.bed,of=animals.find(o=>o.rig===rig&&o.hull)?.bed
  if(!of){b.yawRate-=b.bed.of.body.spin;b.bed=null;return}
  const turn=v=>axes.reduce((sum,a,i)=>add(sum,scale(of.axes[i],dot(a,v))),zero),go=sub(add(of.p,turn(sub(b.center,p))),b.center)
  // It takes over every change of speed that its grip can hold. A harder one
  // is left to the steps, where it slides.
  const now=frames.pace(of,add(b.center,go)),change=sub(now,pace)
  if(Math.hypot(change[0],change[1])<=frames.grip*gravityHere(globalThis.groundId||0)*elapsed)b.vel=add(b.vel,change)
  b.bed={of,rig,p:of.p,axes:of.axes,pace:now}
  if(Math.hypot(...go)<1e-5&&Math.abs(dot(axes[0],of.axes[1]))<1e-6)return
  b.axes=b.axes.map(turn);b.center=add(b.center,go)
  for(const q of b.sections)shop.change(q.list,p,of.p,turn)
  b.poses=b.list.map(u=>u.pose);b.changed=true;b.quiet=0
 }
 function tick(now,hold){
  const elapsed=last==null?0:Math.max(0,Math.min(now-last,.18))
  last=now
  const storm=typeof alpine!=='undefined'&&alpine.funnel
  if(storm&&(now>=stormCheck||now+.3<stormCheck)){
   stormCheck=now+.26
   const [x,y,grade,wide=1]=storm
   // At the skirt wind is weaker than static friction. Avoid waking
   // every body on the map or disturbing unrelated saved builds.
   nearby(x,y,(9+8*grade)*wide,true)
  }
  if(!active.size){lag=0;return}
  lag+=elapsed
  if(lag<step)return
  // Include next-frame travel and large animals in this broad phase.
  // The exact test below uses the current pose at every physics step.
  let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity
  for(const b of active.values()){
   const [x,y]=b.center,r=b.radius+6
   x0=Math.min(x0,x-r);x1=Math.max(x1,x+r)
   y0=Math.min(y0,y-r);y1=Math.max(y1,y+r)
  }
  animals=getAnimals?.((x0+x1)/2,(y0+y1)/2,Math.hypot(x1-x0,y1-y0)/2)||[]
  held=hold
  for(const o of animals)if(o.hull)o.bed=o.carrier||null
  for(const [key,b] of active)if(b.bed&&current(key,b))haul(b,elapsed)
  while(lag>=step){
   lag-=step
   for(const [key,b] of active){
    if(!current(key,b)){drop(key,b);continue}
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
    wake(b.t,0,true,b.sections.map(q=>q.t))
    const next=busy(keyOf(b.t))
    if(next)Object.assign(next,{vel:b.vel,yawRate:b.yawRate,omega:b.omega,tipAxis:b.tipAxis,spin:b.spin,quiet:b.quiet,grounded:b.grounded,bed:b.bed,thrown:b.thrown,held:b.held})
   }
  }
 }
 function saveMotion(){
  return [...active].filter(([key,b])=>current(key,b)).flatMap(([,b])=>{
   // A row over 20 m/s is refused on reload and would hang in the air.
   const slow=Math.min(1,19.9/Math.hypot(...b.vel))
   return b.sections.map(q=>[...q.t.ids,...b.vel.map(v=>v*slow),b.omega,b.spin])
  })
 }
 function restoreMotion(rows){
  if(!Array.isArray(rows))return
  for(const a of rows){
   if(!Array.isArray(a)||a.length!==7||!a.every(Number.isFinite)||!a.slice(0,2).every(Number.isSafeInteger))continue
   const t=shop.lookup(a.slice(0,2))
   if(!valid(t)||Math.hypot(...a.slice(2,5))>20||Math.abs(a[5])>3.5)continue
   wake(t,0,true)
   const b=active.get(t.group||t)
   if(b){b.vel=a.slice(2,5);b.omega=a[5];b.spin=a[6]}
  }
 }
 // A vehicle meets a loose piece. Share the momentum, then move the timber
 // out of the way as far as the trees, walls and animals behind it allow.
 function strike(t,nx,ny,distance,speed,mass,x,y){
  wake(t,0,true)
  const b=busy(keyOf(t)),m=mesh()
  if(!b||held&&b.list.includes(held))return null
  const arm=(x-b.center[0])*ny-(y-b.center[1])*nx,I=b.inertia+.004,resistance=1+arm*arm/I
  const j=physicalBodies.impulse(speed,resistance/b.mass,1/mass),dv=j/b.mass
  b.vel[0]+=nx*dv;b.vel[1]+=ny*dv;b.quiet=0;b.age=Math.max(0,b.age)
  b.yawRate=Math.max(-2.6,Math.min(2.6,b.yawRate+arm*dv/I))
  const d=Math.min(.6,distance),delta=[nx*d,ny*d,0],rails=[]
  const [cx,cy]=b.center,range=b.radius+1
  for(const o of beams.values()){
   if(!valid(o)||b.list.includes(o))continue
   const q=o.pose,r=range+q[6]+(q[12]||0)
   if(Math.min(q[0],q[3])<cx+r&&Math.max(q[0],q[3])>cx-r&&Math.min(q[1],q[4])<cy+r&&Math.max(q[1],q[4])>cy-r)rails.push(q)
  }
  const around=animals
  animals=(getAnimals?.(cx,cy,range+4)||[]).filter(o=>!o.hull)
  const same=v=>v,rate=b.yawRate
  b.yawRate=0
  const solids=scenery(b,m)
  collide(b,solids,rails.concat(b.region?.stock||[]),delta,same,b.center,0)
  b.yawRate+=rate;animals=around
  const moved=Math.max(0,delta[0]*nx+delta[1]*ny)
  if(moved>1e-6){
   const dest=add(b.center,delta)
   shop.change(b.list,b.center,dest,same)
   b.center=dest;b.poses=b.list.map(u=>u.pose);b.changed=true
  }
  return {moved,impulse:j}
 }
 // Wake whatever is lying on a roof that is about to move, tied to where that
 // is now, so that it starts with it and not a picture later.
 function unseat(hull,rig,of){
  const {x,y,reach}=hull
  for(const t of beams.values()){
   if(!valid(t)||busy(keyOf(t)))continue
   const p=t.pose,r=reach+p[6]+(p[12]||0)
   if(Math.min(p[0],p[3])>x+r||Math.max(p[0],p[3])<x-r||Math.min(p[1],p[4])>y+r||Math.max(p[1],p[4])<y-r)continue
   const box=bounds(p),low=box.extent(up)-Math.abs(p[5]-p[2])/2
   for(let i=0;i<=8;i++){
    const a=g.at(p,i/8),[f,l]=hull.local(a[0],a[1])
    if(Math.abs(f)<=hull.length&&Math.abs(l)<=hull.width&&Math.abs(a[2]-low-hull.top(f,l))<.05){
     wake(t)
     const b=busy(keyOf(t));if(of&&b&&!b.bed){b.bed={of,rig,p:of.p,axes:of.axes,pace:[0,0,0]};b.grounded=true}
     break
    }
   }
  }
 }
 function launch(t,velocity){
  wake(t,0,true)
  const body=busy(keyOf(t))
  if(!body)return
  body.vel=velocity(body.mass)
  body.grounded=false;body.age=body.quiet=0;body.thrown=true
 }
 // For a beam (things.js): the piece, or everything joined to it, as one body.
 // It stays this body when it comes to rest and is woken again.
 function hold(t,whole=[t]){
  const body=()=>{const k=keyOf(t),b=busy(k);return b&&current(along.get(k)||k,b)?b:null}
  wake(t,0,true,whole)
  if(!body())return
  return {kind:'timber',meets:true,alive:()=>valid(t)&&t!==held&&(!!body()||beams.get(t.key)===t),at:()=>[...body()?.center||mid(t.pose)],velocity:()=>[...body()?.vel||zero],
   pull(){const b=body();return thrownGravity(b?.vel[2]||0)},
   push(d){
    if(!body())wake(t,0,true,whole)
    const b=body()
    if(!b)return
    b.vel=add(b.vel,d);b.thrown=true;b.age=Math.max(0,b.age);b.quiet=0
    if(d[2]>0)b.grounded=false
   }}
 }
 const weigh=(t,list)=>!list&&busy(keyOf(t))?.mass||kinds.materials.wood.density*(list||shop.parts(t)).reduce((n,{pose:p})=>n+Math.hypot(...span(p))*p[6]*(p[12]?4*p[12]:Math.PI*p[6]),0)
 // Really under way, as opposed to settling by a hair where it lies.
 function rolling(t){
  const b=busy(keyOf(t))
  return !!b&&b.changed&&(Math.hypot(...b.vel)>.12||Math.abs(b.omega)>.12)
 }
 return {strike,unseat,ridden:t=>busy(keyOf(t))?.bed?.rig,columns,balance,tick,flush,wake,launch,hold,weigh,nearby,awake:t=>!!busy(keyOf(t)),rolling,driven,saveMotion,restoreMotion,get moving(){return active.size>0},clear(){active.clear();along.clear();cells.clear();last=undefined;lag=0}}
}
