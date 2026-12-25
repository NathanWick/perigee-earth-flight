// Project the actual placement geometry through the walking camera. The
// guide lives above the lighting pass so a dark log stays legible at night.
// Only walk the joint graph when a different member comes under the cursor.
let selectionWave
function drawBuildGuide(p,geo,eye,plan,selected,marked,overlay){
 const [x,y]=alpine.local(p)
 const project=([a,b,z])=>pointInView(p,a-x,b-y,z-eye-p.h)
 const scale=W/innerWidth
 const gold='#ffcf61',mint='#71ffdc'
 const color=plan?.problem?'#ff9575':plan?.sections?mint:plan?.snap?gold:mint
 const poses=plan?.poses||[plan?.pose||selected?.pose].filter(Boolean)
 const cross=([x,y],[a,b],[u,v])=>(a-x)*(v-y)-(b-y)*(u-x)
 function outline(points){
  points.sort((a,b)=>a[0]-b[0]||a[1]-b[1])
  const edge=list=>{
   const out=[]
   for(const v of list){
    while(out.length>1&&cross(out.at(-2),out.at(-1),v)<=0)out.pop()
    out.push(v)
   }
   out.pop()
   return out
  }
  return [...edge(points),...edge(points.reverse())]
 }
 function path(points){
  ctx.beginPath()
  for(const [a,b] of points)ctx.lineTo(a,b)
  ctx.closePath()
 }
 function stroke(tint,width){
  ctx.strokeStyle='#031624ce';ctx.lineWidth=(width+2.6)*scale;ctx.stroke()
  ctx.strokeStyle=tint;ctx.lineWidth=width*scale;ctx.stroke()
 }
 function dotAt(v,tint){
  if(!v)return
  ctx.beginPath();ctx.arc(v[0],v[1],5*scale,0,Math.PI*2)
  ctx.fillStyle='#062130';ctx.fill();stroke(tint,2)
 }
 function trace(q,tint,ghost,binding=false){
  // A board has four real corners. Round timber uses rings at the caps.
  const board=q[8]===6||q[8]===7||q[8]>=4&&q[12]>0
  const {axes:[axis,side,up]}=geo.bounds(q),cuts=geo.miters(q)
  const points=[],caps=[[],[]],rings=[[],[]]
  // Clip edges in camera space. A cap behind the eye still has a
  // visible barrel, and leaving the near plane must never erase it.
  const off=p.shoulder||[0,0,0],near=.065
  function append(v,k){
   const f=H/p.fov/v[2],pt=[W*.5+v[0]*f,H*.5-v[1]*f]
   points.push(pt);if(k!=null)caps[k].push(pt)
  }
  function clip(a,b,k){
   if((a[2]<near)===(b[2]<near))return
   const t=(near-a[2])/(b[2]-a[2])
   append([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,near],k)
  }
  const n=board?4:16
  for(let j=0;j<n;j++){
   const a=q[6]*(board?(j<2?1:-1):Math.cos(j*Math.PI*2/n))
   const b=board?(q[12]||.12)*(j%2?1:-1):q[6]*Math.sin(j*Math.PI*2/n)
   for(let k=0;k<2;k++){
    const inset=cuts[k]?(k?-1:1)*geo.trim(q,cuts[k],a):0
    const pos=side.map((d,i)=>q[3*k+i]+axis[i]*inset+d*a+up[i]*b-off[i])
    const v=toBasis(p.basis,[pos[0]-x,pos[1]-y,pos[2]-eye-p.h])
    rings[k].push(v)
    if(v[2]>=near)append(v,k)
   }
  }
  for(let j=0;j<n;j++){
   for(let k=0;k<2;k++)clip(rings[k][j],rings[k][(j+1)%n],k)
   clip(rings[0][j],rings[1][j])
  }
  if(points.length<3)return false
  const shape=outline(points)
  if(shape.every(v=>v[0]<0)||shape.every(v=>v[0]>W)||shape.every(v=>v[1]<0)||shape.every(v=>v[1]>H))return false
  path(shape)
  // The depth-tested model supplies bark, grain and end caps. Outline only.
  if(binding==='parent'){
   ctx.strokeStyle=tint+'bb';ctx.lineWidth=1.45*scale;ctx.stroke()
   return true
  }
  if(binding){ctx.fillStyle=tint+'10';ctx.fill()}
  stroke(tint,ghost&&poses.length===1?1.7:1.15)
  if(ghost&&poses.length===1){
   for(const ring of caps)if(ring.length>=3){
    path(outline(ring));ctx.strokeStyle=tint;ctx.lineWidth=1.5*scale;ctx.stroke()
   }
   for(const f of [0,1])dotAt(project(geo.at(q,f)),tint)
  }
  return true
 }
 ctx.save()
 ctx.lineJoin='round';ctx.lineCap='round'
 const joined=!plan&&selected?.group
 if(!joined)selectionWave=null
 else{
  const time=performance.now()
  if(selectionWave?.member!==selected||selectionWave.group!==joined){
   const neighbors=new Map(),depth=new Map([[selected,0]])
   for(const u of joined)neighbors.set(u,[])
   for(const {a,b} of joined.joints||[]){
    neighbors.get(a)?.push(b);neighbors.get(b)?.push(a)
   }
   // Map visits newly added entries in insertion order.
   for(const [u,d] of depth)for(const v of neighbors.get(u)||[])if(!depth.has(v))depth.set(v,d+1)
   selectionWave={member:selected,group:joined,depth,time}
  }
  ctx.save()
  for(const u of joined)if(u!==selected){
   const delay=Math.min(240,35*(selectionWave.depth.get(u)||1))
   ctx.globalAlpha=.32+.68*Math.max(0,Math.min(1,(time-selectionWave.time-delay)/110))
   trace(u.pose,mint,false,'parent')
  }
  ctx.restore()
 }
 if(overlay)overlay({trace,project,scale,stroke})
 if(marked)trace(marked.pose,mint,false)
 function patch(vertices,tint,locked){
  const points=vertices.map(project)
  if(points.some(v=>!v))return
  ctx.save()
  path(points)
  ctx.fillStyle=tint+(locked?'40':'1b');ctx.fill()
  if(!locked)ctx.setLineDash([6*scale,5*scale])
  stroke(tint,locked?2:1.35);ctx.restore()
 }
 if(plan?.bay)patch(plan.bay,plan.posts?gold:mint,!!plan.posts)
 if(plan?.seat&&!plan.face)trace(plan.seat,gold,false)
 if(plan?.posts&&!plan.short)trace(plan.posts[1].pose,gold,false)
 let visible=false
 if(plan?.footprint){patch(plan.footprint,color,true);visible=true}
 else for(const q of poses)if(trace(q,joined?gold:color,!!plan&&plan.project!=='mill',!!joined))visible=true
 if(plan){
  if(plan.boardFit)patch(timberBoardOutline(geo,plan.seat,plan.boardFit.end),plan.problem?color:mint,true)
  if(plan.face)patch(timberFaceOutline(geo,plan.face),plan.problem?color:mint,true)
  for(const joint of [plan.joint,plan.second])if(joint&&!plan.problem){
   const pt=project(joint)
   if(pt){
    ctx.beginPath();ctx.arc(pt[0],pt[1],11*scale,0,Math.PI*2)
    ctx.fillStyle=gold;ctx.fill();stroke('#fff7df',1.5)
    ctx.beginPath()
    for(const [u,v] of [[-5,0],[-1,4],[6,-4]])ctx.lineTo(pt[0]+scale*u,pt[1]+scale*v)
    ctx.strokeStyle='#123046';ctx.lineWidth=2.8*scale;ctx.stroke()
    if(plan.slide!=null){
     const a=project(geo.at(plan.seat,0)),b=project(geo.at(plan.seat,1))
     if(a&&b){
      ctx.save();ctx.translate(pt[0],pt[1]);ctx.scale(scale,scale)
      ctx.rotate(Math.atan2(b[1]-a[1],b[0]-a[0]))
      ctx.beginPath()
      for(const k of [-1,1]){
       ctx.moveTo(k*17,-5);ctx.lineTo(k*23,0);ctx.lineTo(k*17,5)
      }
      ctx.strokeStyle='#172333';ctx.lineWidth=5;ctx.stroke()
      ctx.strokeStyle=gold;ctx.lineWidth=2.6;ctx.stroke();ctx.restore()
     }
    }
   }
  }
  plan.unseen=!visible
 }
 ctx.restore()
}

// Measure in the neighbouring wall's frame. Centre lines can meet
// across a gap, including at an oblique building heading. No angle is
// changed. The two outside door jambs span 1.53 m in the door recipe.
function timberAlignment(geo,poses,nearby,pinned){
 const center=geo.mid(poses[0]),dot=geo.dot
 center[2]=poses.reduce((sum,p)=>sum+(p[2]+p[5])*.5,0)/poses.length
 const tolerance=pinned?.007:.115
 let best
 const extent=(list,n)=>{
  let min=Infinity,max=-Infinity
  for(const p of list){
   const box=geo.bounds(p),a=dot(box.center,n),r=box.extent(n)
   min=Math.min(min,a-r);max=Math.max(max,a+r)
  }
  return {min,max,mid:(min+max)*.5}
 }
 for(const p of nearby){
  const q=geo.mid(p),dx=q[0]-center[0],dy=q[1]-center[1],dist=Math.hypot(dx,dy)
  if(dist>11||dist<.18||Math.abs(center[2]-q[2])>5)continue
  const [x,y]=geo.span(p),len=Math.hypot(x,y)
  const along=len<.02?[1,0,0]:[x/len,y/len,0],across=[-along[1],along[0],0]
  const shift=[0,0,0],lines=[]
  let score=dist*.004+.009*Math.abs(center[2]-q[2])
  const box=geo.bounds(p)
  for(const n of [across,along]){
   const moving=extent(poses,n),fixed=dot(q,n),half=box.extent(n)
   let delta=fixed-moving.mid,label='Centre',a=moving.mid,b=fixed
   const offer=(u,v,gap,kind)=>{
    const shift=v+gap-u
    if(Math.abs(shift)<Math.abs(delta)){
     delta=shift;a=u;b=v;label=kind
    }
   }
   if(n===along){
    offer(moving.min,fixed-half,0,'Edge')
    offer(moving.min,fixed+half,0,'Edge')
    offer(moving.max,fixed-half,0,'Edge')
    offer(moving.max,fixed+half,0,'Edge')
    if(Math.abs(dot(across,[dx,dy,0]))<.25){
     offer(moving.min,fixed+half,1.53,'Door')
     offer(moving.max,fixed-half,-1.53,'Door')
    }
   }
   if(Math.abs(delta)>tolerance)continue
   for(let k=0;k<2;k++)shift[k]+=n[k]*delta
   score+=Math.abs(delta)-.15
   lines.push({n,a,b,label})
  }
  if(lines.length&&(!best||score<best.score))best={shift,score,lines,q}
 }
 if(!best)return
 const {shift,lines,q}=best
 const guides=lines.map(({n,a,b,label})=>{
  const moved=center.map((v,j)=>v+shift[j])
  const from=q.map((v,j)=>v+n[j]*(b-dot(n,q)))
  const to=moved.map((v,j)=>v+n[j]*(a-dot(n,center)))
  from[2]=to[2]=Math.max(center[2],q[2])
  return {from,to,label}
 })
 return {shift,guides}
}

// A dark underlay keeps the kerf legible against bark, snow and water.
// The mint segment advances with each completed tool stroke.
function drawSawGuide(project,scale,stroke,plan,progress){
 ctx.save()
 ctx.lineCap='round'
 for(const line of plan.lines){
  const [a,b]=line.map(project)
  if(!a||!b)continue
  ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1])
  stroke('#081625',5);stroke('#ffcf61',2.5)
  if(progress){
   ctx.beginPath();ctx.moveTo(a[0],a[1])
   ctx.lineTo(a[0]+(b[0]-a[0])*progress,a[1]+(b[1]-a[1])*progress)
   stroke('#74ffe1',3)
  }
  for(const pt of [a,b]){
   ctx.beginPath();ctx.arc(pt[0],pt[1],3*scale,0,2*Math.PI)
   ctx.fillStyle='#fff4cc';ctx.fill()
  }
 }
 ctx.restore()
}
function drawTimberMarks(geo,project,scale,stroke,aim,plan){
 const mint='#89ffe0',gold='#ffd06a'
 function tag(pt,label,color){
  if(!pt)return
  ctx.font='bold '+Math.round(13*scale)+'px system-ui'
  ctx.textAlign='center';ctx.textBaseline='middle'
  const w=ctx.measureText(label).width+16*scale,h=23*scale
  const x=Math.min(W-w/2-4,Math.max(w/2+4,pt[0])),y=pt[1]-30*scale
  ctx.fillStyle='#061c2bf2';ctx.beginPath()
  ctx.roundRect(x-w/2,y-h/2,w,h,7*scale);ctx.fill()
  ctx.fillStyle=color;ctx.fillText(label,x,y)
 }
 function guide(a,b,color){
  if(!a||!b)return
  ctx.save()
  ctx.beginPath();ctx.moveTo(...a.slice(0,2));ctx.lineTo(...b.slice(0,2))
  ctx.setLineDash([5*scale,4*scale]);stroke(color,1.7)
  ctx.restore()
  for(const p of [a,b]){
   ctx.beginPath();ctx.arc(p[0],p[1],3*scale,0,2*Math.PI)
   ctx.fillStyle=color;ctx.fill()
  }
 }
 if(aim?.cm&&aim.wood?.cm>=20){
  const q=aim.wood.pose,a=project(geo.mid(q))
  if(!a)return
  const left=project(geo.at(q,.46)),right=project(geo.at(q,.54))
  const tint=aim.half?gold:mint
  if(left&&right){
   const angle=Math.atan2(right[1]-left[1],right[0]-left[0])
   const tick=(f,h)=>{
    const pt=project(geo.at(q,f))
    if(!pt)return
    const x=Math.sin(angle)*h*scale,y=-Math.cos(angle)*h*scale
    ctx.beginPath();ctx.moveTo(pt[0]-x,pt[1]-y);ctx.lineTo(pt[0]+x,pt[1]+y)
    stroke(f===.5?tint:mint,1.8)
   }
   if(aim.wood.cm>80){tick(.25,5);tick(.75,5)}
   tick(.5,12)
  }
  tag(a,aim.half?'½  ·  '+(aim.wood.cm/200).toFixed(aim.wood.cm%2?3:2)+' m':'½',tint)
 }
 if(plan?.guides){
  let named=false
  for(const {from,to,label} of plan.guides){
   if(label!=='Door'&&plan.guides.some(g=>g.label==='Door'))continue
   const a=project(from),b=project(to)
   if(!a||!b)continue
   guide(a,b,label==='Door'?gold:mint)
   if((label==='Door'||!named&&plan.guides.length===1)&&Math.min(a[1],b[1])>112*scale){
    tag([(a[0]+b[0])/2,(a[1]+b[1])/2],label==='Door'?'Door · 1.53 m':label,label==='Door'?gold:mint)
    named=true
   }
  }
 }
}

// Rebase the drag plane at the current centre after each orientation change.
function timberGrip(eye,yaw,pitch,center,angles){
 const depth=Math.max(.28,(center[0]-eye[0])*Math.sin(yaw)+(center[1]-eye[1])*Math.cos(yaw))
 return {eye,yaw,pitch,depth,center,angles}
}
// As the aim drops, transition away from the pickup plane. When looking
// at the ground, turning in place must trace a circle about the feet,
// independent of where the wood was originally lifted.
function timberFootAim(x,y,height,yaw,pitch,aim){
 let a=Math.sin(yaw)*Math.cos(pitch),b=Math.cos(yaw)*Math.cos(pitch),c=-Math.sin(pitch)
 if(aim?.cursor){
  ;[a,b,c]=aim.ray
  x=aim.from[0];y=aim.from[1]
  height=aim.from[2]-aim.floor
 }
 if(c>=-.8||height<=0||height>12)return
 const t=Math.min(1,(-c-.8)/.14,(12-height)/3)
 return {x:x-height*a/c,y:y-height*b/c,weight:t*t*(3-2*t)}
}
function timberPull(grip,eye,yaw,pitch,locked,follow=false,height=1.72,aim=null){
 const {depth,center}=grip
 if(grip.nudge){
  // Translate by the change of the sight ray at pickup depth. Keep
  // the original grab offset even at the feet or across the yaw seam.
  const look=(a,b)=>[Math.sin(a)*Math.cos(b),Math.cos(a)*Math.cos(b),-Math.sin(b)]
  const from=look(grip.yaw,grip.pitch),to=look(yaw,pitch)
  const radius=Math.max(.28,from.reduce((d,n,i)=>d+n*(center[i]-grip.eye[i]),0))
  return center.map((v,i)=>locked&&i===2?v:v+(eye[i]-grip.eye[i])+radius*(to[i]-from[i]))
 }
 const turn=yaw-grip.yaw
 const slope=Math.max(-4,Math.min(12,Math.tan(pitch)))
 const start=Math.max(-4,Math.min(12,Math.tan(grip.pitch)))
 const down=locked?1:Math.max(0,Math.min(1,(grip.pitch-.18)/.56))
 const foot=timberFootAim(eye[0],eye[1],height,yaw,pitch,aim)
 const forward=1-down
 // Blend out sideways compensation before the ray becomes vertical.
 const plane=follow||locked?1:1-(1-Math.max(.35,Math.cos(turn)))*(1-(foot?.weight||0))
 // Keep the ray finite if it passes the horizon. A horizontal pan can
 // slide along a whole face without drifting backwards along an arc.
 const den=forward*plane+down*Math.max(.15,slope)
 const num=forward+down*Math.max(.15,start)
 const reach=Math.min(depth+5,Math.max(.18,depth*num/den))
 const dx=eye[0]-grip.eye[0]+Math.sin(yaw)*reach-Math.sin(grip.yaw)*depth
 const dy=eye[1]-grip.eye[1]+Math.cos(yaw)*reach-Math.cos(grip.yaw)*depth
 const dz=locked?0:eye[2]-grip.eye[2]+Math.max(-4,Math.min(5,forward*depth*(start-slope)))
 const x=center[0]+dx,y=center[1]+dy
 return foot?[x+(foot.x-x)*foot.weight,y+(foot.y-y)*foot.weight,center[2]+dz]:[x,y,center[2]+dz]
}

// Use the nearest faces of the moving solids, even when the reticle is
// still over empty space. Keep the raw hand position independent of the
// result. The wider release radius prevents flicker at a joint.
function timberMagnet(g,poses,near,prior,locked){
 const {dot,sub,add,scale,bounds,cross,unit}=g
 let best
 const boxes=poses.map(bounds)
 for(const t of near){
  const B=bounds(t.pose)
  for(const [i,A] of boxes.entries()){
   const stay=prior?.t===t&&prior.i===i
   const delta=sub(A.center,B.center)
   // Catch top contact a little earlier than a side joint. Never
   // attract a rail up an entire course from beside the wall.
   const above=!locked&&delta[2]>0&&Math.abs(B.axes[0][2])<.18
   const max=above?(stay?.215:.145):(stay?.145:.07)
   if(Math.hypot(...delta)>A.extent(A.axes[0])+B.extent(B.axes[0])+poses[i][6]+t.pose[6]+1)continue
   let gap=-Infinity,normal
   function test(n){
    const d=dot(delta,n),dist=Math.abs(d)-A.extent(n)-B.extent(n)
    if(dist>gap){gap=dist;normal=scale(n,d<0?-1:1)}
   }
   for(const a of A.axes)test(a)
   for(const b of B.axes)test(b)
   if(gap>max)continue
   for(const a of A.axes)for(const b of B.axes){
    const axis=cross(a,b)
    if(Math.hypot(...axis)>.001)test(unit(axis))
   }
   // Cylindrical sides need the radial separating direction as well.
   if(!poses[i][12]&&!t.pose[12]&&Math.abs(dot(A.axes[0],B.axes[0]))>.9999){
    const axis=B.axes[0],radial=sub(delta,scale(axis,dot(axis,delta)))
    if(Math.hypot(...radial)>.001)test(unit(radial))
   }
   if(Math.abs(gap)>(normal[2]>.93?max:stay?.145:.07)||locked&&Math.abs(normal[2]*gap)>.001)continue
   const score=Math.abs(gap)-(stay?.09:0)
   if(best&&score>=best.score)continue
   let shift=scale(normal,-gap),edge=false
   // Tangential movement remains free except at matching ends/centres.
   for(const n of B.axes){
    if(Math.abs(dot(normal,n))>.005||locked&&Math.abs(n[2])>.001)continue
    const d=dot(delta,n),r=B.extent(n)-A.extent(n)
    const match=[-d,r-d,-r-d].sort((a,b)=>Math.abs(a)-Math.abs(b))[0]
    if(Math.abs(match)<(stay&&prior.edge?.085:.045)){
     shift=add(shift,scale(n,match));edge=true
    }
   }
   if(locked)shift[2]=0
   best={t,i,score,shift,edge,normal}
  }
 }
 return best
}

// Sweep the leading face across the finite segment of each wall. Choose
// the approach side from the previous clear pose, never from the overshoot.
function timberWallContact(g,before,poses,near){
 if(!before||before.length!==poses.length)return
 const {dot,sub,scale,bounds,unit,span}=g,up=[0,0,1]
 const boxes=poses.map(bounds),old=before.map(bounds)
 let best
 for(const t of near){
  const wall=bounds(t.pose),axis=wall.axes[0]
  if(Math.abs(axis[2])>.12||Math.hypot(...span(t.pose))<.55)continue
  const line=unit([axis[0],axis[1],0]),normal=[-line[1],line[0],0]
  const width=wall.extent(normal),half=wall.extent(line),height=wall.extent(up)
  for(let i=0;i<boxes.length;i++){
   const a=old[i],b=boxes[i],d0=sub(a.center,wall.center),d1=sub(b.center,wall.center)
   if(Math.abs(d1[2])>=height+b.extent(up)-.005)continue
   const n=dot(d0,normal)<0?scale(normal,-1):normal
   const gap=dot(d1,n)-width-b.extent(n)
   if(gap>.002)continue
   const prev=dot(d0,n)-width-a.extent(n)
   if(prev<-.005||gap>prev+.0005)continue
   // Crossing the end plane or coming down on top is not a side hit.
   if(Math.abs(dot(d1,line))>=half+b.extent(line)-.025||
      Math.abs(d0[2])>=height+a.extent(up)-.005)continue
   const time=Math.max(0,prev)/Math.max(.0001,prev-gap)
   if(best&&time>=best.time)continue
   if(Math.abs(dot(d0,line)*(1-time)+dot(d1,line)*time)>=half+b.extent(line)-.01)continue
   best={t,i,n,line,wall,width,half,height,time}
  }
 }
 return best
}

// Minimum travel back along a wall to clear a second obstruction. The
// first separating axis frees a pair. All members share one translation.
function timberSlideLimit(g,poses,near,back){
 let distance=0
 for(const p of poses)for(const {pose:q} of near){
  if(!g.touching(p,q,-.002))continue
  const a=g.bounds(p),b=g.bounds(q),delta=g.sub(a.center,b.center)
  let exit=Infinity
  function test(n){
   const speed=g.dot(back,n)
   if(Math.abs(speed)<1e-6)return
   const overlap=a.extent(n)+b.extent(n)-Math.sign(speed)*g.dot(delta,n)
   exit=Math.min(exit,overlap/Math.abs(speed))
  }
  for(const n of a.axes)test(n)
  for(const n of b.axes)test(n)
  for(const u of a.axes)for(const v of b.axes){
   const n=g.cross(u,v)
   if(Math.hypot(...n)>.0001)test(g.unit(n))
  }
  distance=Math.max(distance,exit)
 }
 return distance
}

function canSnapGroup(item){
 return !item.source.rig&&Math.hypot(...item.source.pose.slice(0,3).map((x,i)=>item.source.pose[i+3]-x))>.001
}

// Highlight only the face in contact, including the actual diagonal.
function timberBoardOutline(g,p,id){
 const [axis,side,up]=g.bounds(p).axes,cuts=g.miters(p)
 return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>{
  const end=id<2?id:+(a>0)
  const y=p[6]*(id<2?a:id<4?id===2?-1:1:b)
  const z=p[12]*(id<4?b:id===4?-1:1)
  const run=(end?-1:1)*g.trim(p,cuts[end],y)
  return g.add(g.at(p,end),g.add(g.scale(axis,run),g.add(g.scale(side,y),g.scale(up,z))))
 })
}

// The two end faces, two narrow sides and two broad faces of the
// actual board. The long edges can have different lengths after sawing.
function timberBoardFaces(g,p){
 const {axes:[axis,side,up],center}=g.bounds(p),cuts=g.miters(p)
 const w=p[6],h=p[12],faces=[]
 const offset=(v,n,d)=>g.add(v,g.scale(n,d))
 const edge=(end,y)=>offset(offset(g.at(p,end),side,y),axis,(end?-1:1)*g.trim(p,cuts[end],y))
 for(const i of [0,1]){
  const n=g.miterNormal(p,i)
  faces.push({id:i,cut:cuts[i],n,c:g.miterCenter(p,i),u:g.cross(up,n),v:up,
   half:w*Math.hypot(1,g.slope(cuts[i])),width:h})
 }
 for(const s of [-1,1]){
  const a=edge(0,s*w),b=edge(1,s*w)
  faces.push({id:faces.length,n:g.scale(side,s),c:g.scale(g.add(a,b),.5),
   u:axis,v:up,half:Math.hypot(...g.sub(b,a))/2,width:h})
 }
 for(const s of [-1,1]){
  const n=g.scale(up,s)
  faces.push({id:faces.length,n,c:offset(center,n,h),u:axis,v:side,
   half:Math.hypot(...g.span(p))/2,width:w})
 }
 return faces
}

// Compare both flush fits in the support's frame. The centre of the
// carried piece identifies which way its free end should point. Small
// movements around the bisector should not flip a seated joint.
function timberApproach(g,p,end,source,heldEnd,center,prior){
 let best
 for(const splice of [false,true]){
  const fit=g.miterFit(p,end,source,heldEnd,splice)
  const swing=Math.hypot(...g.sub(fit.center,center))
  const score=swing-(prior?.splice===splice ? .08 : 0)
  if(!best||score<best.score)best={...fit,swing,splice,score}
 }
 return best
}

// Score from the free hand pose on every frame, never from last frame's
// snapped preview. Pulling away can then release a fit without a drop.
function timberBoardFits(g,p,q,source,heldFaces,prior,reach=.105){
 const {add,sub,scale,dot,cross}=g,results=[]
 const {center,axes:[axis,,up]}=g.bounds(q)
 for(const a of timberBoardFaces(g,p))for(const b of heldFaces){
  const stay=prior?.end===a.id&&prior.heldEnd===b.id
  const delta=sub(b.c,a.c),distance=Math.hypot(...delta)
  if(distance>a.half+a.width+b.half+b.width+.5)continue
  if(a.cut&&b.cut){
   // The same bevel can accept either a turn or a splice. Choose the
   // one whose free end is closest to where the player is holding it.
   const reach=Math.min(.60,.12+p[6]+q[6])
   if(distance>reach+(stay?.06:0)||Math.abs(dot(delta,a.v))>=a.width+b.width-.002)continue
   const fit=timberApproach(g,p,a.id,source,b.id,center,stay&&prior)
   results.push({...fit,score:distance*.56+fit.swing*.27-.1-(stay?.035:0)})
   continue
  }
  // Align opposing planes with the smallest rotation. Keep the
  // tangential offset so a board can slide along a wall or across a top.
  const cosine=-dot(a.n,b.n)
  const ends=a.id<2&&b.id<2
  if(cosine<(ends?.68:.84))continue
  const gap=dot(delta,a.n)
  if(gap>(stay?Math.max(reach,.17):reach)||gap<-.14||dot(sub(center,a.c),a.n)<=0)continue
  const k=cross(a.n,b.n)
  const rotate=v=>{
   const r=cross(k,v)
   return add(add(v,r),scale(cross(k,r),1/(1+cosine)))
  }
  const u=rotate(b.u),v=rotate(b.v)
  let shift=scale(a.n,-gap),joint=a.c
  let valid=true
  for(const [t,limit] of [[a.u,a.half],[a.v,a.width]]){
   const extent=Math.abs(dot(t,u))*b.half+Math.abs(dot(t,v))*b.width
   let d=dot(delta,t)
   if(Math.abs(d)>limit+extent-.006){valid=false;break}
   // Centre end joints and line up matching edges within easy reach.
   if(ends||Math.abs(d)<Math.min(.065,limit*.5)){
    shift=add(shift,scale(t,-d));d=0
   }
   joint=add(joint,scale(t,(Math.max(-limit,d-extent)+Math.min(limit,d+extent))*.5))
  }
  if(!valid)continue
  const dest=add(add(b.c,shift),rotate(sub(center,b.c)))
  const travel=Math.hypot(...sub(dest,center))
  if(!ends&&travel>.55)continue
  const [yaw,tilt,roll]=g.orient(source,rotate(axis),rotate(up),[source])
  const mode=a.cut||b.cut?'Bevel · '+15*Math.abs(a.cut||b.cut)+'°':a.id<2?'End face':a.id<4?'Side face':'Flat face'
  results.push({mode,center:dest,joint,yaw,tilt,roll,end:a.id,heldEnd:b.id,
   score:Math.abs(gap)+travel*.3+(1-cosine)*.55-(stay?.035:0)})
 }
 return results
}

// Fit the actual cut surfaces, in the supporting timber's local frame.
// A groove takes either the flat face or the narrow edge of a board.
function timberCutFit(g,hit,q,flip=false,free){
 const t=hit.t,p=t.pose
 if(!p[12])return
 const {axes:[axis,side,up]}=g.bounds(p)
 const pose=(mode,dir,normal,joint,offset)=>{
  const [yaw,tilt,roll]=g.orient(q,dir,normal,[q])
  return {mode,joint,center:g.add(joint,offset),yaw,tilt,roll}
 }
 if(t.groove&&t.group){
  const gap=Math.hypot(...g.span(p)),h=q[12]||q[6]
  const edge=q[12]&&(flip||2*q[6]>gap+.001)&&2*h<=gap+.001
  if(2*(edge?h:q[6])>gap+.001)return
  const joint=g.add(g.mid(p),g.scale(up,p[12]))
  return pose(edge?'Groove · Edge':'Groove · Flat',side,edge?axis:up,joint,g.scale(up,edge?q[6]:h))
 }
 if(!q[12])return
 const end=hit.f>.5?1:0,step=g.miters(p)[end]
 const len=Math.hypot(...g.span(p)),slope=g.slope(step)
 if(!step||Math.abs(hit.f-end)*len>2*p[6]*Math.abs(slope)+.12)return
 if(free&&g.hasMiter(q)){
  const joint=g.miterCenter(p,end),center=g.mid(free)
  // A direct aim centred on the joint has no directional preference.
  // Outside that small region use the end actually being offered.
  if(Math.hypot(...g.sub(center,joint))>.25){
   const distances=g.miters(free).map((k,i)=>k?Math.hypot(...g.sub(g.miterCenter(free,i),joint)):Infinity)
   const heldEnd=distances[0]<=distances[1]?0:1
   const fit=timberApproach(g,p,end,q,heldEnd,center)
   if(!flip)return fit
   return g.miterFit(p,end,q,heldEnd,!fit.splice)
  }
 }
 return g.miterFit(p,end,q,undefined,flip)
}

// Follow only the contiguous row in the requested direction. A wall
// across the room, a crossing beam and an unrelated roof are not edges.
// Pick a side once on the aimed member, in world space. Re-evaluating
// against the outer member can reverse the sign on a wide roof.
function timberSide(geo,p,player,hit){
 const axis=geo.span(p),side=Math.hypot(axis[0],axis[1])<.001?[0,1,0]:geo.unit([-axis[1],axis[0],0])
 const c=geo.mid(p),offset=q=>(q[0]-c[0])*side[0]+(q[1]-c[1])*side[1]
 const aim=hit?offset(hit):0
 const sense=Math.abs(aim)>Math.min(.035,p[6]*.25)?aim:offset(player)
 return geo.scale(side,Math.sign(sense||side[0]||side[1]))
}
function timberEdge(geo,t,mode,flip,player,toward=timberSide(geo,t.pose,player),step){
 if(!t.group||!['Side','Stack'].includes(mode))return t
 const p=t.pose,{axes:[axis,side,up],center}=geo.bounds(p)
 if(Math.abs(axis[2])>.98)return t
 const sign=(geo.dot(toward,side)<0?-1:1)*(flip?-1:1)
 const rise=step?geo.unit(geo.sub(step,geo.scale(axis,geo.dot(step,axis)))):up
 const n=mode==='Side'?geo.scale(side,sign):rise,across=mode==='Side'?up:geo.cross(rise,axis)
 const end=geo.bounds(p).extent(axis)
 const options=[]
 for(const u of t.group){
  const q=u.pose
  if(t===u||u.hinge||Math.abs(geo.dot(axis,geo.unit(geo.span(q))))<.998)continue
  const rel=geo.sub(geo.mid(q),center),a=geo.dot(rel,n),b=geo.bounds(q)
  if(a<.01||Math.abs(geo.dot(across,rel))>.045||Math.abs(geo.dot(axis,rel))>=end+b.extent(axis)-.04)continue
  options.push({u,a,r:b.extent(n)})
 }
 let edge=t,high=geo.bounds(p).extent(n)
 for(const {a,r,u} of options.sort((a,b)=>a.a-b.a)){
  if(a-r>high+.081)break
  if(a+r>high){high=a+r;edge=u}
 }
 return edge
}

// Use the full frame of the grabbed rail. A world yaw alone leaves a
// tilted wall touching at just one end. Rotate every member about the
// grabbed centre, then seat the lowest parallel rail against the support.
function timberSnap(geo,p,f,item,mode,flip,player,toward=timberSide(geo,p,player),step){
 const v=geo.span(p),len=Math.hypot(...v),run=Math.hypot(v[0],v[1])
 if(len<.01||item.kind>1||item.board||p[8]===6||item.source&&!canSnapGroup(item))return
 if(run<.02&&mode!=='Extend'&&mode!=='Side')return
 const axis=v.map(x=>x/len),side=run>.001?[-v[1]/run,v[0]/run,0]:[0,1,0]
 const up=geo.cross(axis,side)
 const end=f>.5?1:0,along=end?1:-1
 const sign=(geo.dot(toward,side)<0?-1:1)*(flip?-1:1)
 const flush=Math.abs(len-item.len)/2
 let offset=Math.round((f-.5)*len*100)/100
 const stack=mode==='Stack'||mode==='Below',slide=stack||mode==='Side'
 if(!slide||Math.abs(offset)<.065||item.copy&&flush<.025&&Math.abs(f-.5)<.4)offset=0
 else if(flush>.08&&Math.abs(Math.abs(offset)-flush)<.055)offset=Math.sign(offset)*flush
 const center=geo.at(p,slide?.5+offset/len:end),joint=center.slice()
 const grab=item.pose||item.source?.pose,origin=grab?geo.mid(grab):[0,0,0]
 const beams=grab?[...(!item.single&&item.group||[item.source])].map(t=>t===item.source?grab:t.pose):geo.pattern(item.kind||0,item.len,item.r,item.bark)
 const dest=mode==='Corner'?side.map(x=>x*sign):axis
 const rise=stack&&step?geo.unit(geo.sub(step,geo.scale(axis,geo.dot(step,axis)))):up
 const normal=mode==='Corner'?[0,0,1]:rise
 const angles=geo.orient(grab||beams[0],dest,normal,beams)
 const shapes=geo.transform(beams,origin,[0,0,0],geo.rotation(...angles))
 const support=geo.bounds(p)
 const advance=(a,n,d)=>{for(let i=0;i<3;i++)a[i]+=n[i]*d}
 const extent=(q,n)=>geo.bounds(q).extent(n)
 const bottom=n=>Math.min(...shapes.map(q=>geo.dot(geo.mid(q),n)-extent(q,n)))
 if(mode==='Extend')advance(center,axis,along*item.len/2)
 else if(mode==='Corner'){
  advance(joint,axis,-along*extent(shapes[grab?beams.indexOf(grab):0],axis))
  advance(joint,side,sign*support.extent(side))
  center.splice(0,3,...joint)
  advance(center,dest,item.len/2)
 }else{
  const n=mode==='Side'?side.map(x=>sign*x):mode==='Below'?geo.scale(rise,-1):rise
  advance(joint,n,support.extent(n))
  const travel=stack&&step?geo.scale(step,mode==='Below'?-1:1):n
  advance(center,travel,support.extent(n)-bottom(n))
 }
 if(!stack&&run>.01)advance(center,normal,-bottom(normal)-support.extent(up))
 const [yaw,pitch,roll]=angles
 return {center,joint,yaw:(yaw+360)%360,pitch,roll,mode,slide:slide?offset:null}
}

const buildIcons={
 saw:'M2 10l14-4 5 1 1 6-3 3-4-3-2 2-2-1-2 2-2-1-2 2-3-1zM15 7l1 6m2-4 1 3',
 plane:'M2 13h19v5H2zm3 0-1-6 4-1 2 7m4 0 2-6h3l1 6M2 20h19',
 lathe:'M2 6v12m20-12v12M2 12h3m14 0h3M5 8q4 4 7 2 3 2 7-2v8q-4-4-7-2-3-2-7 2zM4 20h16',
 window:'M3 4h18v16H3zM12 4v16M3 12h18',
 door:'M4 21h16M6 21V3h12v18M14 12h1',
 roof:'M2 12l10-8 10 8M5 10v10h14V10M5 13h14',
 copy:'M8 8h13v13H8zM4 15H3V3h12v1',
 log:'M7 6a4 6 0 1 0 0 12 4 6 0 1 0 0-12m0 0h10a4 6 0 1 1 0 12H7m0-8v4m7-4h4',
 build:'M14 3l7 7-4 4-7-7zM12 10L3 19l2 2 9-9M5 5l5 2 4-4',
 turn:'M4 12a8 8 0 1 1 3 6M4 5v7h7',
 snap:'M3 4h6v9a3 3 0 0 0 6 0V4h6v9a9 9 0 1 1-18 0zM3 9h6m6 0h6',
 tune:'M3 7h4m4 0h10M3 17h10m4 0h4M7 4h4v6H7zM13 14h4v6h-4z',
 place:'M3 12l6 6L21 6',
 join:'M9 15l6-6M7 11l-2 2a4.25 4.25 0 0 0 6 6l2-2m-2-10 2-2a4.25 4.25 0 1 1 6 6l-2 2',
 flip:'M3 8h18l-5-5M21 16H3l5 5',
 lift:'M12 16V3l-6 6m6-6 6 6M4 16v5h16v-5',
 aim:'M2 12h5m10 0h5M12 2v5m0 10v5M12 4a8 8 0 1 0 .001 0',
 Stack:'M3 4h18v6H3zM3 14h18v6H3z',
 Extend:'M2 8h8v8H2zM14 8h8v8h-8z',
 Corner:'M3 4h6v16H3zm10 10h8v6h-8z',
 Side:'M4 3h6v18H4zm10 0h6v18h-6z',
 Auto:'M12 2l2.6 7.4L22 12l-7.4 2.6L12 22l-2.6-7.4L2 12l7.4-2.6z',
 Off:'M12 3a9 9 0 1 0 .001 0M6 6l12 12'
}
const buildAxes=[['Side','ArrowLeft','ArrowRight'],['Reach','ArrowDown','ArrowUp'],['Turn Z','BracketLeft','BracketRight'],['Lift','PageDown','PageUp'],['Tilt Y','Comma','Period'],['Roll X','Semicolon','Quote']]
function buildButton(code,label,icon,active=false){
 const svg=icon?'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+buildIcons[icon]+'"/></svg>':''
 return '<button type="button" data-key="'+code+'"'+(active?' aria-pressed="true"':'')+'>'+svg+label+'</button>'
}

// A single finite surface intersection for the axe, join tool and snap
// cursor. Thin planks intersect at the face, not at a log-sized radius.
function timberRayHit(geo,q,from,ray,pad=0){
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
 const {axes,center}=geo.bounds(q),half=Math.hypot(...geo.span(q))/2
 const rel=from.map((n,i)=>n-center[i])
 const a=axes.map(n=>dot(n,rel)),d=axes.map(n=>dot(n,ray))
 const size=[half,q[6],q[12]]
 let lo=.02,hi=Infinity
 for(let j=0;j<(q[12]?3:1);j++){
  const r=size[j]+pad
  if(Math.abs(d[j])<1e-8){if(Math.abs(a[j])>r)return;continue}
  const start=(-r-a[j])/d[j],end=(r-a[j])/d[j]
  lo=Math.max(lo,Math.min(start,end));hi=Math.min(hi,Math.max(start,end))
 }
 if(lo>hi)return
 if(q[12]&&q[13]>=10){
  for(const [i,step] of geo.miters(q).entries()){
   if(!step)continue
   const sign=i?-1:1
   const gap=half+pad+sign*a[0]-geo.trim(q,step,a[1]),speed=sign*d[0]-geo.slope(step)*d[1]
   if(Math.abs(speed)<1e-8){if(gap<0)return}
   else if(speed>0)lo=Math.max(lo,-gap/speed)
   else hi=Math.min(hi,-gap/speed)
  }
 }
 if(!q[12]){
  const A=d[1]**2+d[2]**2,B=a[1]*d[1]+a[2]*d[2]
  const C=a[1]**2+a[2]**2-(q[6]+pad)**2
  if(A<1e-10){if(C>0)return}
  else{
   const discr=B*B-A*C
   if(discr<0)return
   const root=Math.sqrt(discr)
   lo=Math.max(lo,(-B-root)/A);hi=Math.min(hi,(-B+root)/A)
  }
 }
 if(lo>hi||!Number.isFinite(lo))return
 const f=Math.min(1,Math.max(0,.5+(a[0]+lo*d[0])/(2*half)))
 return {depth:lo,f,point:from.map((x,i)=>x+lo*ray[i])}
}

// Resolve the actual face of the finite solid, including reversed posts.
// A small rim at the high end also lets a shorter player target a tall cap.
function timberFace(geo,p,hit,ray,prior){
 const {axes:[axis,side,up]}=geo.bounds(p),length=Math.hypot(...geo.span(p))
 const post=geo.postAxis(axis),top=axis[2]>0?1:0
 // Looking up, the near side hides the cap centre by one radius.
 const hidden=post&&ray[2]>0?p[6]*ray[2]/Math.max(.1,Math.hypot(ray[0],ray[1])):0
 const margin=prior?.p===p?(prior.upper?.145:.065):.10
 const rim=post&&Math.abs(hit.f-top)*length<Math.min(margin,length*.14)+Math.min(hidden,length*.3)
 const cap=rim||Math.min(hit.f,1-hit.f)*length<.0001
 const f=cap?(rim?top:Math.round(hit.f)):hit.f
 const center=geo.at(p,f),offset=geo.sub(hit.point,center)
 let normal,across,width
 if(cap)normal=geo.scale(axis,f?1:-1)
 else if(p[12]){
  const y=geo.dot(offset,side),z=geo.dot(offset,up)
  const edge=Math.abs(y)*p[12]>Math.abs(z)*p[6]
  normal=geo.scale(edge?side:up,Math.sign(edge?y:z))
  across=edge?up:side;width=edge?p[12]:p[6]
 }else{
  normal=geo.unit(offset)
  if(Math.abs(axis[2])<.01)normal=normal[2]>.5?up:geo.scale(side,Math.sign(geo.dot(side,normal))||1)
  across=geo.unit(geo.cross(axis,normal));width=p[6]
 }
 const upper=normal[2]>.5
 const point=cap?center:geo.add(center,geo.scale(normal,p[12]&&across===side?p[12]:p[6]))
 return {p,post,cap,f,center,point,normal,across,width,side,up,upper}
}

function timberFaceOutline(geo,face){
 const {p,cap,center,normal,across,width,side,up}=face
 const offset=(point,u,x,v,y)=>geo.add(point,geo.add(geo.scale(u,x),geo.scale(v,y)))
 if(cap){
  if(p[12])return [[1,1],[1,-1],[-1,-1],[-1,1]].map(([x,y])=>offset(center,side,p[6]*x,up,p[12]*y))
  return Array.from({length:24},(_,i)=>offset(center,side,p[6]*Math.cos(i*Math.PI/12),up,p[6]*Math.sin(i*Math.PI/12)))
 }
 // A band on round bark follows the arc instead of drawing a flat box.
 const strip=f=>{
  const end=geo.at(p,f)
  if(p[12])return [-1,1].map(k=>offset(end,normal,across===side?p[12]:p[6],across,k*width))
  return Array.from({length:9},(_,i)=>offset(end,normal,width*Math.cos((i-4)*.21),across,width*Math.sin((i-4)*.21)))
 }
 return [...strip(0),...strip(1).reverse()]
}

// Pick the wood under the finger, including off-centre taps in shoulder
// view. Use the finite cylinder or board in its own coordinate frame.
const bindReach=()=>s.wings?14:6
function pickTimber(geo,targets,p,eye,u,v,points=false,ends=true){
 const [x,y]=alpine.local(p),off=p.shoulder||[0,0,0]
 const from=[x+off[0],y+off[1],eye+p.h+off[2]]
 const [right,up,front]=p.basis
 const ray=front.map((d,i)=>d+p.fov*(right[i]*(u-.5)*W/H+up[i]*(.5-v)))
 let best=Infinity,pick=null,nearby,miss=7
 for(const {t,q} of targets){
  // A few screen pixels of forgiveness only on a complete miss. An
  // actual timber hit always wins, even between two adjacent endpoints.
  if(points&&ends&&!pick)for(const f of [0,1]){
   const pt=geo.miterCenter(q,f),d=geo.sub(pt,from),depth=geo.dot(d,front)
   if(depth<=0||Math.hypot(pt[0]-x,pt[1]-y,pt[2]-eye-p.h)>bindReach())continue
   const residual=geo.sub(d,geo.scale(ray,depth))
   const px=Math.hypot(...residual)*innerHeight/(p.fov*depth)
   if(px<miss){miss=px;nearby={ids:t.ids,f,end:f,offset:geo.sub(pt,geo.mid(q)).map(n=>Math.round(n*1000))}}
  }
  const hit=timberRayHit(geo,q,from,ray,points?0:.012)
  if(!hit||hit.depth>=best)continue
  const {f,depth:lo}=hit
  const point=geo.at(q,f)
  if(Math.hypot(point[0]-x,point[1]-y,point[2]-eye-p.h)>bindReach())continue
  best=lo;pick={ids:t.ids,f}
  if(points){
   const end=f<.5?0:1,run=geo.trim(q,geo.miters(q)[end],0)
   if(ends&&Math.abs(f-end)*Math.hypot(...geo.span(q))<2*run+Math.min(.12,t.cm*.002))pick.end=end
   const pin=pick.end==null?hit.point:geo.miterCenter(q,end)
   pick.offset=geo.sub(pin,geo.mid(q)).map(n=>Math.round(n*1000))
  }
 }
 return pick||nearby||null
}

function createBinder(geo,shop,sound){
 const dock=document.createElement('aside'),targets=[]
 dock.id='bindDock';dock.hidden=true
 dock.setAttribute('aria-label','Binding tool')
 dock.innerHTML='<div class="bindSteps" aria-hidden="true"><b>1</b><i></i><b>2</b></div>'+
  '<div class="bindCopy"><strong>Binding tool</strong><span id="bindHint" role="status"></span></div>'+
  '<div class="bindModes"><button id="bindMode" aria-pressed="false">Point to point</button>'+
  '<button id="bindEnds" aria-pressed="true" hidden>Snap ends</button></div>'+
  '<button id="bindBack">Back</button>'+buildButton('join','Join','join')+'<button id="bindDone">Done</button>'
 $('toolRack').append(dock)
 const chosen=[]
 let points=false,ends=true,all=false,batch=null,plan=null,pickedAt=0
 let view,base,cursor,warning='',effect=null,last=''
 const same=(a,b)=>a.key===b.key||a.group&&a.group===b.group
 const read=pick=>pick&&shop.lookup(pick.ids)
 function reset(){
  points=all=false;ends=true;plan=batch=null;last=''
  chosen.length=targets.length=0;cursor=view=effect=null;warning=''
  dock.hidden=true
 }
 function update(size){
  const step=effect?'joined':String(chosen.length)
  const padMode=typeof pad!=='undefined'&&pad.using&&pad.legend
  let hint=warning||(effect?'Joined · '+effect.size+' pieces':chosen.length===2?'Ready to join':chosen.length?'Tap touching wood':'Tap the first piece')
  if(padMode&&!warning&&!effect)hint=pad.legend(chosen.length===2?'A  Join':chosen.length?'RT  Pick touching wood':'RT  Pick first piece')
  if(points&&!warning&&!effect){
   hint=chosen.length===2?(plan?.angle?'Miter · '+plan.angle+'°':'Pull B to A'):chosen.length?'Pick B · moves to A':'Pick A · stays here'
   if(padMode)hint=pad.legend((chosen.length===2?'A  ':'RT  ')+hint)
  }
  if(all&&!warning&&!effect)hint=batch?batch.members.length+' pieces · '+batch.seams.length+' new joints':(padMode?pad.legend('RT  '):'')+'Pick touching wood'
  if(s.wings&&!effect&&!warning&&!batch&&chosen.length<2)hint+=' · 14 m'
  if(size&&!warning&&!effect&&!batch)hint+=' · 1 of '+size
  if(hint===last&&dock.dataset.step===step)return
  const mode=$('bindMode'),snap=$('bindEnds')
  mode.textContent=(padMode?'↓ ':'')+'Point to point'
  mode.setAttribute?.('aria-pressed',String(points))
  snap.hidden=false
  snap.setAttribute?.('aria-pressed',String(points?ends:all))
  snap.textContent=(padMode?'↑ ':points?'':'V · ')+(points?(ends?'Snap ends':'Exact'):'Bind all')
  dock.dataset.all=String(all)
  dock.querySelectorAll?.('.bindSteps b').forEach((b,i)=>b.textContent=(points?'AB':'12')[i])
  $('bindBack').textContent=padMode?pad.legend('X Back'):'Back'
  $('bindDone').textContent=padMode?pad.legend('B Done'):'Done'
  last=hint;dock.dataset.step=step
  $('bindHint').textContent=hint
  $('bindBack').disabled=!chosen.length
  const button=dock.querySelector?.('[data-key=join]')
  if(button){
   button.disabled=all?!batch:chosen.length!==2
   button.textContent=(padMode?pad.legend('A '):'')+(all?'Join all':'Join')
  }
  dock.dataset.warning=warning?'yes':'no'
 }
 function fail(reason){
  warning=reason;sound(245,.10,.035);update()
 }
 function check(a,b,pick=chosen[1]){
  if(!a||!b)return 'Wood has changed'
  if(same(a,b))return 'Already joined'
  if(shop.parts(a).length+shop.parts(b).length>shop.limit)return 'Too many pieces'
  if(points){
   const i=chosen[0].end,j=pick.end
   plan=ends&&geo.miters(shop.pose(a))[i]&&geo.miters(shop.pose(b))[j]?
    shop.pullMiter(a,b,i,j):shop.pull(a,b,chosen[0].offset,pick.offset)
   return plan.problem
  }
  if(!shop.connect(a,b))return 'Pieces must touch'
 }
 function select(pick){
  effect=null;warning=''
  const t=read(pick)
  if(!t)return fail('Tap wood within '+bindReach()+' m')
  if(all){
   batch=shop.cluster(t,targets.map(x=>x.t))
   chosen.length=0
   if(!batch?.members){
    const reason=batch?.problem||'Aim at two or more touching pieces'
    batch=null;return fail(reason)
   }
   chosen.push(pick);pickedAt=s.time
   sound(650,.16,.055);update();return
  }
  if(points&&(!pick.offset||t.stock||t.rig||t.board))return fail('Pick loose or built wood')
  const first=read(chosen[0])
  if(!first)chosen.length=0
  if(first&&same(first,t)){
   if(points){chosen.splice(0,2,pick);sound(610,.085,.045);update();return}
   if(t.key!==first.key)return fail('Already joined')
   chosen.length=0
  }else if(first){
   chosen.length=1
   const reason=check(first,t,pick)
   if(reason)return fail(reason)
   chosen[1]=pick;pickedAt=s.time
  }else chosen.push(pick)
  sound(chosen.length===2?840:610,.085,.045)
  update()
 }
 function join(){
  if(all){
   if(!batch)return fail('Pick touching wood first')
   const a=read(chosen[0]),check=shop.cluster(a,batch.members)
   if(!a||!check?.members||check.members.length!==batch.members.length||batch.members.some(t=>!check.members.includes(t))){
    batch=null;chosen.length=0;return fail('Wood changed · Pick again')
   }
   if(!forge.campEdit(...a.ids,check.payload,234)||!check.members.every(t=>a.group?.has(t))){
    batch=null;chosen.length=0;return fail('Could not join · Pick again')
   }
   effect={marks:chosen.splice(0),time:s.time,size:check.members.length,seams:check.seams}
   batch=null;warning='';cursor=null
   sound(550,.16,.06);sound(830,.26,.045);sound(1245,.34,.033);update();return
  }
  if(chosen.length!==2)return
  const [a,b]=chosen.map(read),reason=check(a,b)
  if(reason){chosen.length=a?1:0;return fail(reason)}
  if(!forge.campEdit(...a.ids,points?plan.payload:shop.bind(a,b),234))return fail('Could not join')
  const result=read(chosen[0])
  if(!result?.group||!result.group.has(read(chosen[1]))){
   chosen.length=0;return fail('Wood has changed')
  }
  effect={marks:chosen.splice(0),time:s.time,size:result.group.size}
  warning='';cursor=null
  globalThis.instruments?.buzz('snap')
  sound(1230,.17,.055);sound(820,.23,.04);update()
 }
 function action(key){
  if(key==='mode'){
   points=!points;all=false;chosen.length=0;effect=plan=batch=null;warning=last='';update()
  }else if(key==='ends'&&points){
   ends=!ends;last='';update()
  }else if(key==='ends'){
   all=!all;effect=plan=batch=null;warning=last=''
   const first=chosen[0];chosen.length=0
   if(all&&first)select(first)
   else update()
  }else if(key==='back'){
   effect=batch=null;warning='';chosen.pop();update()
  }else if(key==='done')trail.select(0)
  else if(key==='join'||all&&batch&&key==='enter'||chosen.length===2&&(!points||key==='enter'))join()
  else if(view)select(pickTimber(geo,targets,view,base,.5,.5,points,ends))
  return true
 }
 dock.onclick=e=>{
  const b=e.target.closest('button')
  if(!b||b.disabled||dock.hidden)return
  action(b.id==='bindMode'?'mode':b.id==='bindEnds'?'ends':b.id==='bindDone'?'done':b.id==='bindBack'?'back':'join')
 }
 function pointer(x,y,tap){
  cursor=x==null?null:[x/innerWidth,y/innerHeight]
  if(tap&&view&&cursor){
   select(pickTimber(geo,targets,view,base,...cursor,points,ends))
   cursor=null
  }
 }
 function draw(p,eye){
  view=p;base=eye
  if(effect&&(s.time-effect.time>1.25||effect.marks.some(m=>!read(m))))effect=null
  const missing=chosen.findIndex(pick=>!read(pick))
  if(missing>=0){batch=null;chosen.length=missing;warning='Wood has changed'}
  const hover=!effect&&chosen.length<2&&pickTimber(geo,targets,p,eye,...(cursor||[.5,.5]),points,ends)
  const hovered=hover&&read(hover)
  update(hovered?.group?.size)
  drawBuildGuide(p,geo,eye,null,null,null,({trace,project,scale,stroke})=>{
   const mint='#7dffdc',gold='#ffce68',marks=effect?.marks||chosen
   const at=pick=>{
    const q=shop.pose(read(pick))
    if(points&&pick.end!=null)return project(geo.miterCenter(q,pick.end))
    return project(points?geo.add(geo.mid(q),pick.offset.map(n=>n/1000)):geo.at(q,pick.f))
   }
   const lit=new Set()
   const highlight=(t,color)=>{
    for(const part of shop.parts(t)){
     if(lit.has(part.key))continue
     lit.add(part.key);trace(shop.pose(part),color,false,true)
    }
   }
   const age=effect?s.time-effect.time:0
   if(effect)ctx.globalAlpha=Math.min(1,(1.25-age)*4)
   for(const [i,pick] of marks.entries())highlight(read(pick),i||effect?gold:mint)
   if(all&&(batch||effect)){
    const seams=effect?.seams||batch.seams,elapsed=effect?age:s.time-pickedAt
    if(batch)for(const u of batch.heads)highlight(u,mint)
    // Draw a travelling gold fastener at each real contact.
    for(const [i,seam] of seams.entries()){
     const pt=project(shop.jointPoint(seam))
     if(!pt)continue
     const wave=Math.max(0,Math.min(1,(elapsed-i*.42/seams.length)*4))
     const pulse=Math.sin(Math.PI*wave)
     ctx.beginPath();ctx.arc(pt[0],pt[1],(5+4*pulse)*scale,0,2*Math.PI)
     ctx.fillStyle=effect?gold:'#1c554d';ctx.fill();stroke(effect?'#fff7de':mint,1.4)
     if(effect&&pulse>0){
      ctx.beginPath();ctx.arc(pt[0],pt[1],(9+16*wave)*scale,0,2*Math.PI);stroke(gold,1.7*pulse)
     }
    }
    return
   }
   if(hovered){
    if(hovered.group)for(const u of hovered.group)if(!lit.has(u.key)&&u!==hovered)trace(shop.pose(u),mint,false,'parent')
    trace(shop.pose(hovered),hovered.group?gold:'#e5faff',false,true)
   }
   if(points&&chosen.length===2&&plan?.poses){
    const slide=Math.max(0,1-(s.time-pickedAt)/.38)**3
    const delta=geo.scale(geo.sub(plan.from,plan.to),slide)
    for(const q of geo.transform(plan.poses,[0,0,0],delta,v=>v))trace(q,mint,true,true)
   }
   const [one,two]=marks.map(at)
   if(points&&hover&&read(hover)){
    const spot=at(hover)
    if(spot){
     const [x,y]=spot
     if(one&&!same(read(marks[0]),read(hover))){
      ctx.beginPath();ctx.moveTo(...one);ctx.lineTo(x,y);stroke(gold,1.6)
     }
     ctx.beginPath();ctx.arc(x,y,6*scale,0,Math.PI*2);stroke(one?gold:mint,2)
    }
   }
   const progress=effect?1-Math.max(0,1-age/.36)**3:0
   function badge(x,y,tint,text){
    ctx.beginPath();ctx.arc(x,y,14*scale,0,Math.PI*2)
    ctx.fillStyle=tint;ctx.fill();stroke('#fff7de',1.45)
    ctx.fillStyle='#052331';ctx.font='bold '+16*scale+'px system-ui'
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,x,y)
   }
   if(one&&two){
    const x=(one[0]+two[0])/2,y=(one[1]+two[1])/2
    const span=Math.hypot(one[0]-two[0],one[1]-two[1])
    if(span<42*scale&&(!points||effect)){one[0]=x-22*scale;two[0]=x+22*scale}
    for(const pt of [one,two]){
     pt[0]+=(x-pt[0])*progress;pt[1]+=(y-pt[1])*progress
    }
    for(const sign of [-1,1]){
     ctx.beginPath();ctx.moveTo(one[0],one[1])
     ctx.quadraticCurveTo(x,y+sign*(21+7*Math.sin(s.time*8))*scale*(1-progress),two[0],two[1])
     stroke(sign>0?mint:gold,2.3)
    }
    if(progress>.84){
     for(let i=0;i<10&&age<.68;i++){
      const a=i*Math.PI/5,r=scale*(19+Math.max(0,age-.15)*62)
      const u=Math.cos(a),v=Math.sin(a)
      ctx.beginPath();ctx.moveTo(x+u*r,y+v*r)
      ctx.lineTo(x+u*(r+7*scale),y+v*(r+7*scale));stroke(gold,2.3)
     }
     badge(x,y,gold,'✓');return
    }
   }
   if(points&&!effect){
    for(const [spot,tint,text,dx] of [[one,mint,'A',-19],[two,gold,'B',19]])if(spot){
     const [x,y]=spot,u=x+dx*scale,v=y-30*scale
     ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);stroke(tint,2)
     ctx.beginPath();ctx.arc(x,y,4*scale,0,Math.PI*2);ctx.fillStyle=tint;ctx.fill();stroke(tint,1)
     badge(u,v,tint,text)
    }
   }else{
    if(one)badge(one[0],one[1],mint,'1')
    if(two)badge(two[0],two[1],gold,'2')
   }
  })
 }
 return {targets,reset,select,action,pointer,draw,get mode(){return points?(ends?'Snap ends':'Exact points'):all?'Bind all':'Pair'},get pending(){return chosen.length>0},show(on){dock.hidden=!on}}
}

// Anchor each measurement on the corresponding side of the saw plane.
// Long beams may extend off-screen, so keep both labels close to the cut.
function drawCutLengths(p,geo,eye,ends,age){
 const [x,y]=alpine.local(p),scale=W/innerWidth
 const labels=ends.map(({pose,cm},i)=>{
  const f=Math.min(.5,75/cm)
  const [u,v,h]=geo.at(pose,i?f:1-f)
  return pointInView(p,u-x,v-y,h-eye-p.h)
 })
 const [a,b]=labels
 if(a&&b&&Math.abs(a[0]-b[0])<90*scale&&Math.abs(a[1]-b[1])<36*scale){
  const j=Math.abs(a[0]-b[0])>Math.abs(a[1]-b[1])?0:1
  const half=(j?20:46)*scale*(a[j]>b[j]?1:-1),mid=(a[j]+b[j])/2
  a[j]=mid+half;b[j]=mid-half
 }
 ctx.save()
 ctx.globalAlpha=Math.min(1,(1.55-age)*3)
 ctx.scale(scale,scale);ctx.font='bold 14px system-ui';ctx.textAlign='center';ctx.textBaseline='middle'
 labels.forEach((pt,i)=>{
  if(!pt)return
  const x=pt[0]/scale,y=pt[1]/scale-7
  ctx.beginPath();ctx.roundRect(x-38,y-15,76,30,11)
  ctx.fillStyle='#071d2bf5';ctx.fill()
  ctx.strokeStyle=ctx.fillStyle=i?'#ffcf61':'#71ffdc';ctx.lineWidth=1.6;ctx.stroke()
  ctx.fillText((ends[i].cm/100).toFixed(2)+' m',x,y)
 })
 ctx.restore()
}

// Project the committed cut through the same camera as the timber. The
// two small arcs close on impact and stay on the mark during the swing.
function drawAxeGuide(p,eye,aim,t){
 const [x,y]=alpine.local(p),[a,b,h]=aim.point
 const hit=pointInView(p,a-x,b-y,h-eye-p.h)
 if(!hit)return
 const scale=W/innerWidth,pull=smooth(0,.218,t),r=(13-6*pull)*scale
 ctx.save()
 ctx.lineCap='round'
 function ink(){
  ctx.strokeStyle='#331d0a';ctx.lineWidth=4.5*scale;ctx.stroke()
  ctx.strokeStyle='#ffd265';ctx.lineWidth=2.1*scale;ctx.stroke()
 }
 if(aim.arc){
  ctx.beginPath()
  for(const [i,j,k] of aim.arc){
   const v=pointInView(p,i-x,j-y,k-eye-p.h)
   if(v)ctx.lineTo(v[0],v[1])
  }
  ink()
 }
 for(const side of [0,Math.PI]){
  const a=side+pull*Math.PI*.5
  ctx.beginPath();ctx.arc(hit[0],hit[1],r,a-.94,a+.94);ink()
 }
 ctx.beginPath();ctx.arc(hit[0],hit[1],2.5*scale,0,2*Math.PI)
 ctx.fillStyle='#fff7e5';ctx.fill()
 ctx.restore()
}
// Slide an upright post along finite faces. Use the actual section of
// each rail at the post's height, including the rounding at a log end.
// A second independent contact constrains a corner. Height stays fixed.
function fitTimberPost(g,post,others,player,magnet){
 const {axes,extent}=g.bounds(post),up=[0,0,1],{dot,scale,sub,mid,unit}=g
 const floor=g.bottom([post]),height=Math.abs(post[5]-post[2]),top=floor+height
 const box=p=>g.bounds(p)
 const reach=post[6]+(post[12]||0)+.9
 const rails=[]
 let x=post[0],y=post[1]
 for(const t of others){
  const p=t.pose,b=box(p),q=b.center
  const low=q[2]-b.extent(up),high=q[2]+b.extent(up)
  if(high<=floor+.001||low>=top-.001||Math.abs(x-q[0])>b.extent([1,0,0])+reach||
     Math.abs(y-q[1])>b.extent([0,1,0])+reach)continue
  const axis=b.axes[0],along=unit([axis[0],axis[1],0])
  const upright=Math.abs(axis[2])>.999999
  const circle=upright&&!p[12]
  const u=upright?(circle?[1,0,0]:b.axes[1]):along,v=[-u[1],u[0],0]
  const round=!p[12]&&Math.abs(axis[2])<.00001
  const half=b.extent(u),r=b.extent(v)
  const dy=round?Math.max(0,floor-q[2],q[2]-top):0
  const width=round?Math.sqrt(Math.max(0,r*r-dy*dy)):r
  const normals=circle?[]:[u,v]
  if(post[12])normals.push(axes[1],axes[2])
  function contact(){
   const d=[x-q[0],y-q[1],0]
   let gap=-Infinity,n
   function test(a){
    const dist=dot(d,a)
    const delta=Math.abs(dist)-extent(a)-(circle?r:half*Math.abs(dot(a,u))+width*Math.abs(dot(a,v)))
    if(delta>gap){
     const sign=Math.sign(dist)||Math.sign(dot(sub(player,q),a))||1
     gap=delta;n=scale(a,sign)
    }
   }
   for(const a of normals)test(a)
   // A circular post can clear the corner of a square beam more
   // closely than the bounding box of the post would allow.
   if(!post[12]||circle){
    const side=(a,h)=>dot(d,a)-Math.max(-h,Math.min(h,dot(d,a)))
    const i=circle?axes[1]:u,j=circle?axes[2]:v
    const du=side(i,circle?(post[12]?post[6]:0):half),dv=side(j,circle?(post[12]||0):width)
    if(Math.hypot(du,dv)>.000001)test(unit(g.add(scale(i,du),scale(j,dv))))
    else if(!normals.length)test(unit([player[0]-x,player[1]-y,0]))
   }
   return {gap,n}
  }
  // At the edge of a rounded ceiling log the clearance can exceed
  // that directly below its axis.
  function ceiling(){
   if(!round)return low
   const d=[x-q[0],y-q[1],0],end=Math.max(0,Math.abs(dot(d,u))-half)
   const span=post[12]?extent(v):Math.sqrt(Math.max(0,post[6]**2-end**2))
   const off=Math.max(0,Math.abs(dot(d,v))-span)
   return q[2]-Math.sqrt(Math.max(0,r*r-off*off))
  }
  rails.push({t,contact,ceiling,overhead:low>=floor+1.72})
 }
 // Resolve penetration before pulling across a small remaining gap.
 // Ignore remote faces, even if their infinite planes cross here.
 const moved=new Set()
 for(let pass=0;pass<5;pass++){
  let changed=false
  for(const rail of rails){
   if(rail.overhead)continue
   const {gap,n}=rail.contact()
   if(!n||gap>=-.0008&&(!magnet||gap>.075||gap<.001||moved.has(rail)))continue
   x=Math.round((x-gap*n[0])*1000)/1000;y=Math.round((y-gap*n[1])*1000)/1000
   moved.add(rail);changed=true
  }
  if(!changed)break
 }
 const faces=[]
 let limit=Infinity,blocked=false
 for(const rail of rails){
  const {gap,n}=rail.contact()
  if(!n)continue
  if(gap<-.001){
   if(rail.overhead)limit=Math.min(limit,rail.ceiling()-floor)
   else blocked=true
  }else if(gap<.002&&!rail.overhead&&!faces.some(f=>Math.abs(dot(n,f.n))>.98)){
   const z=Math.max(floor,Math.min(top,mid(rail.t.pose)[2]))
   faces.push({t:rail.t,n,point:sub([x,y,z],scale(n,extent(n)))})
  }
 }
 return {x,y,faces,blocked,limit}
}
