// Project the native edit plan into the current view. Only the edit stamp
// invalidates the samples, not camera movement or animation.
globalThis.instruments=(()=>{
 const names=['Dig','Fill','Level','Inspect','Cavern','Clear','Trench','Fill','Drill']
 const colors=['#ff9b55','#6affaf','#68c9ff','#dbffff','#ff635c','#d19bff','#ffdf53','#7cffc8','#ff7a4d']
 let last,pose,mode=-1,recoil=-1,dial=-1,reach=0,info,warning,controller,lastBuzz=-1
 const fragments=[]
 const vibration={snap:[38,.09,.36],rock:[115,.78,.28],wood:[85,.4,.44],laser:[65,.12,.34],pump:[170,.28,.08],stride:[380,.62,.12]}
 function buzz(kind){
  const a=controller?.vibrationActuator
  if(!a?.playEffect||performance.now()-lastBuzz<55)return
  lastBuzz=performance.now()
  const [duration,strongMagnitude,weakMagnitude]=vibration[kind]||vibration.laser
  try{a.playEffect('dual-rumble',{duration,strongMagnitude,weakMagnitude})?.catch(()=>{})}catch{}
 }
 // A blow by hand: heavier and longer the more weight stood behind it.
 function thump(force){
  const a=controller?.vibrationActuator
  if(!a?.playEffect||force<.05)return
  lastBuzz=performance.now()
  try{a.playEffect('dual-rumble',{duration:50+90*force,strongMagnitude:.75*force,weakMagnitude:.2+.25*force})?.catch(()=>{})}catch{}
 }
 // The controller follows an explosion: one full strike, then a long shake
 // that dies away. The ground wave ahead of it is the heavy motor alone.
 let shaking=0
 function quake(force,ground=false){
  const a=controller?.vibrationActuator
  clearTimeout(shaking)
  if(!a?.playEffect||force<.08)return
  const run=(duration,strongMagnitude,weakMagnitude)=>{
   lastBuzz=performance.now()
   try{a.playEffect('dual-rumble',{duration,strongMagnitude:Math.min(1,strongMagnitude),weakMagnitude:Math.min(1,weakMagnitude)})?.catch(()=>{})}catch{}
  }
  if(ground)return run(900,force,0)
  let step=0
  const tail=()=>{
   if(step)run(330,.75*force*Math.exp(-step/4),.4*force*Math.exp(-step/2))
   else run(260,1.3*force,1.2*force)
   if(++step<11&&force*Math.exp(-step/4)>.05)shaking=setTimeout(tail,step===1?250:310)
  }
  tail()
 }
 function equip(m,id,firing){
  if(!m.toolPose)return
  if(!pose||pose.buffer!==m.memory.buffer)pose=new Float32Array(m.memory.buffer,m.toolPose(),12)
  if(mode!==id){mode=id;dial=s.time}
  pose[0]=id;pose[1]=Math.max(firing?.44:0,1-6*Math.abs(s.time-recoil),0)
  pose[2]=.013*Math.sin(2*s.time)*Math.min(1,s.v/4)
  pose[3]=Math.max(0,1-4*Math.abs(s.time-dial));pose[4]=reach
  pose[5]=pose[7]=0
 }
 // A constant number of samples from 25 m to map scale. Concentric
 // rings follow the radial falloff and share vertices at every seam.
 function regionalPlan(m,t){
  const r=t.cut?Math.floor(t.radius/2):t.radius
  const cm=t.cm??(t.op===46?Math.round(m.terrainLevel(t.x,t.y)*100):0)
  const key=['region',m.worldRevision(),t.x,t.y,r,t.op,cm].join('/')
  if(last?.key===key&&last.m===m)return last
  const quads=[],spans=[],sides=32,bands=8
  let prev,volume=0
  for(let j=0;j<=bands;j++){
   const row=[],radius=r*j/bands
   for(let k=0;k<(j?sides:1);k++){
    const angle=k*Math.PI*2/sides
    const x=t.x+radius*Math.cos(angle),y=t.y+radius*Math.sin(angle)
    const from=m.regionBed(x,y),delta=m.regionDelta(t.x,t.y,r,t.op,cm,x,y)
    row.push([x,y,from+delta])
    if(Math.abs(delta)>.001){
     if(k%2===0)spans.push([x,y,from+delta,from])
     const area=Math.PI*(r/bands)**2*(j?2*j/sides:.25)
     volume+=Math.abs(delta)*area
    }
   }
   if(j)for(let k=0;k<sides;k++){
    const n=(k+1)%sides
    quads.push(j===1?[prev[0],row[k],row[n]]:[prev[k],row[k],row[n],prev[n]])
   }
   prev=row
  }
  return last={m,key,spans,quads,volume}
 }
 function plan(m,t){
  if(t.regional)return regionalPlan(m,t)
  const key=[m.worldRevision(),t.x,t.y,t.op,t.value].join('/')
  if(last?.key===key&&last.m===m)return last
  const args=[t.x,t.y,t.value,t.op],spans=[],quads=[]
  let volume=0
  if([33,34,35,39].includes(t.op)){
   const cave=t.op===39,stride=cave?5:4
   const n=cave?m.chamberPreview(...args):m.digVolume(...args)
   const off=cave?m.chamberCells():m.digSlices()
   const f=new Float32Array(m.memory.buffer,off,n*stride),i=new Int32Array(f.buffer,off,f.length)
   const step=Math.max(1,Math.ceil(n/128))
   for(let j=0;j<n;j++){
    const a=stride*j
    volume+=f[a+3]-f[a+2]
    if(j%step===0)spans.push([i[a]+.5,i[a+1]+.5,f[a+2],f[a+3]])
   }
  }else{
   const n=m.digSurface(...args),r=(n-1)/2
   const f=new Float32Array(m.memory.buffer,m.digSkin(),2*n*n)
   const node=k=>[t.x+k%n-r,t.y+Math.floor(k/n)-r,f[2*k+1]]
   for(let j=0;j<n*n;j++){
    const delta=f[j*2]-f[j*2+1]
    if(delta){
     volume+=Math.abs(delta)*(j%n===0||j%n===n-1?.5:1)*(j<n||j>=n*n-n?.5:1)
     spans.push([...node(j),f[j*2]])
    }
    if(j%n===n-1||j>=n*n-n)continue
    const ids=[j,j+1,j+1+n,j+n]
    if(ids.some(i=>f[i*2]!==f[i*2+1]))quads.push(ids.map(node))
   }
  }
  return last={m,key,spans,quads,volume}
 }
 function project(p){
  const [x,y]=alpine.local(p),z=alpine.height(p)+p.h
  return a=>pointInView(p,a[0]-x,a[1]-y,a[2]-z)
 }
 function path(pts,c,w=1,fill,pen=ctx){
  if(pts.some(a=>!a))return
  pen.beginPath();for(const [x,y] of pts)pen.lineTo(x,y)
  if(fill){pen.closePath();pen.fillStyle=fill;pen.fill()}
  pen.strokeStyle=c;pen.lineWidth=w*dpr;pen.stroke()
 }
 function dot(a,r,c){
  if(!a)return
  ctx.beginPath();ctx.arc(a[0],a[1],r*dpr,0,Math.PI*2);ctx.fillStyle=c;ctx.fill()
 }
 function label(a,text,c){
  if(!a)return
  ctx.font='600 '+12*dpr+'px system-ui';ctx.lineWidth=3*dpr;ctx.strokeStyle='#102130';ctx.fillStyle=c
  ctx.strokeText(text,a[0],a[1]);ctx.fillText(text,a[0],a[1])
 }
 function preview(p,name,t,m,frame){
  if(!p.walk||!t||globalThis.godMode?.active)return
  const ink=name==='Mine'?colors[0]:colors[mode]||'#a3f4ff',show=project(p),at=t.face||[t.x,t.y,t.z]
  if(t.error){warning=t.error;return}
  if(!Number.isFinite(at[2]))return
  const id=m.surfaceMaterial(...at)||m.surfaceMaterial(at[0],at[1],at[2]-.1)
  const rock=t.op===33||t.op===34||t.op===35
  const diameter=rock?forge.rockWidth(t):t.op===43||t.cut?t.radius:t.radius*2
  info={label:kinds.ground[id],at,ink,diameter}
  // The plan would jump about under a beam that never rests.
  if(t.picking||!t.op||name==='Drill'&&trail.firing)return
  const {spans,quads}=plan(m,t)
  if(!spans.length){warning='No change at this surface';return}
  drawPlan(t,ink,show,spans,quads,frame)
  // When a distant metre brush would occupy just a few pixels, show
  // its actual sampled surface in a labelled loupe beside the reticle.
  const center=show(at)
  if(!rock&&center&&diameter*center[2]<25*dpr&&W>410*dpr){
   const cx=center[0]+96*dpr,cy=center[1]-62*dpr,scale=40*dpr/diameter
   ctx.save()
   ctx.beginPath();ctx.arc(cx,cy,44*dpr,0,Math.PI*2)
   ctx.fillStyle='#031c2cdb';ctx.fill();ctx.strokeStyle=ink;ctx.lineWidth=dpr;ctx.stroke()
   ctx.clip()
   drawPlan(t,ink,([x,y,z])=>[cx+(x-t.x)*scale,cy-((y-t.y)*.63+(z-t.z)*.52)*scale],spans,quads)
   ctx.restore()
   label([cx-33*dpr,cy+58*dpr],'Detail · Ø '+diameter+' m',ink)
  }
 }
 // The caller has already scaled to CSS pixels. Stroke an outline
 // behind the direction so it reads on both snow and dark rock.
 function arrow(ink,tail=0){
  ctx.lineJoin=ctx.lineCap='round'
  ctx.beginPath()
  ctx.moveTo(-5.6,-7);ctx.lineTo(0,0);ctx.lineTo(-5.6,7)
  if(tail){ctx.moveTo(-tail,0);ctx.lineTo(0,0)}
  ctx.strokeStyle='#062131e6';ctx.lineWidth=7.2;ctx.stroke()
  ctx.strokeStyle=ink;ctx.lineWidth=4.4;ctx.stroke()
 }
 function drawPlan(t,ink,show,spans,quads,frame){
  const u=(s.time*1.5)%1
  const color=warning?'#ff604e':ink,arrows=[],stride=Math.ceil(spans.length/128)
  ctx.save()
  for(const q of quads)path(q.map(show),ink+'66',.75,ink+'30')
  for(const [i,[x,y,z,h]] of spans.entries()){
   const a=show([x,y,z]),b=show([x,y,h])
   path([a,b],color+'91',1.35)
   if(!quads.length){
    const floor=t.op===35?h:z
    path([[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]].map(([i,j])=>show([x+i,y+j,floor])),ink+'8c',.85,ink+'35')
   }
   // Thin only the arrows, never the sampled edit. Space them using
   // stationary midpoints so they don't blink as the animation loops.
   if(!a||!b||i%stride||Math.hypot(a[0]-b[0],a[1]-b[1])<11*dpr)continue
   const cx=(a[0]+b[0])/2,cy=(a[1]+b[1])/2
   if(!arrows.some(q=>Math.abs(q.cx-cx)<58*dpr&&Math.abs(q.cy-cy)<40*dpr))arrows.push({a,b,cx,cy})
  }
  // From directly above a vertical arrow collapses to a point. Keep
  // the footprint legible with a moving contour on the preview surface.
  if(t.regional){
   const band=(t.op===44?1-u:u)*7,index=Math.floor(band),f=band-index
   const points=quads.slice(index*32,index*32+32).map(q=>show(q[0].map((x,j)=>x+f*(q[1][j]-x))))
   path([...points,points[0]],ink+'d9',1.8)
  }
  if(frame&&[33,34,35,39].includes(t.op)){
   const {center,normal,tangent,across}=frame
   const radius=t.op===39?1.4:forge.rockWidth(t)/2
   for(let j=0;j<3;j++){
    const depth=(j+u)*.58
    const ring=Array.from({length:29},(_,i)=>{
     const a=i*Math.PI/14
     return show(center.map((x,k)=>x-normal[k]*depth+radius*(tangent[k]*Math.cos(a)+across[k]*Math.sin(a))))
    })
    path(ring,ink,1.35)
   }
  }
  for(const {a,b} of arrows){
   const v=t.op===35?1-u:u
   ctx.save();ctx.translate(a[0]*v+b[0]*(1-v),a[1]*v+b[1]*(1-v))
   ctx.rotate(Math.atan2(a[1]-b[1],a[0]-b[0])+(t.op===35?Math.PI:0))
   ctx.scale(dpr,dpr);arrow(color);ctx.restore()
  }
  ctx.restore()
 }
 function mapPreview(m,x,y,r,op,cm,project){
  if(!m.regionDelta||r<25)return
  const t={x,y,radius:r,op,cm,regional:true}
  const {spans,quads}=plan(m,t)
  if(!spans.length)return
  const projected=new Map()
  drawPlan(t,colors[op-44],point=>{
   if(!projected.has(point)){
    const [u,v,z]=point
    projected.set(point,project(u,v,z-m.terrainLevel(u,v)))
   }
   return projected.get(point)
  },spans,quads)
 }
 function hit(at,id=4,bark){
  recoil=s.time
  const wood=id===10,water=id===0
  buzz(wood?'wood':id>0&&id<=4?'rock':'laser')
  if(!at||!Number.isFinite(at[0]+at[1]+at[2]))return
  if(id&&typeof trail!=='undefined')trail.noise?.(at,wood?18:id===7?45:24)
  const tint=['#a1ecff','#e09c62','#95acc0','#affcff','#adadab','#a49465','#97664a','#ecc480','#f0fbff','#d6946d','#f9c685','#949ba6'][id]||'#bd935b'
  for(let i=0;i<(id===7?25:14);i++){
   const a=i*2.4,k=(id===7?3:wood?2:1.5)*Math.random()
   fragments.push({at,id,start:s.time,body:s.body,c:wood&&bark&&i%2?'#'+(bark&0xffffff).toString(16).padStart(6,'0'):tint,
    dx:k*Math.sin(a),dy:k*Math.cos(a),dz:(id===8?.42:water?2.6:1.8)*(.4+Math.random())})
  }
  if(fragments.length>96)fragments.splice(0,fragments.length-96)
 }
 function detail(p,tree,t,progress,plan,nudge){
  const show=project(p)
  ctx.save()
  if(tree?.point&&!tree.wood&&tree.depth){
   const a=tree.point,b=[a[0]+Math.sin(tree.dir??s.yaw)*1.5,a[1]+Math.cos(tree.dir??s.yaw)*1.5,a[2]-.18]
   path([show(a),show(b)],'#ffcf78a8',1.6);dot(show(b),3,'#ffcf78')
  }
  if(t){
   const a=show(t.point||[t.i??t.a+.5,t.j??t.b+.5,t.z])
   reach=Math.max(0,Math.min(1,((t.d||4)-3)/1.5))
   if(a){
    ctx.translate(a[0],a[1]);ctx.scale(dpr,dpr)
    const r=Math.min(44,Math.max(10,(t.size||.19)*a[2]/dpr))
    ctx.strokeStyle='#b8f6fa';ctx.lineWidth=1.4
    for(let i=0;i<4;i++){ctx.rotate(Math.PI/2);ctx.beginPath();ctx.arc(0,0,r,-.46,.46);ctx.stroke()}
    for(let j=0;j<progress*4;j++){ctx.rotate(2.4);path([[0,0],[r*.3,2],[r*.43,-2],[r*.8,1]],'#31251e',1.5)}
    if(t.kind)dot([r*.4,-r*.24],1.6+Math.sin(s.time*7),'#ffffff')
   }
  }else reach=0
  ctx.restore()
  if(!plan?.pose)return
  const q=plan.pose,a=show(q),b=show(q.slice(3))
  const ink=plan.problem?'#ff6e60':plan.snap?'#ffd478':'#7ce9ec'
  ctx.save()
  if(plan.problem)warning=plan.problem
  for(const pt of [a,b])dot(pt,plan.snap?5+Math.sin(6*s.time):3,ink)
  if(plan.post||Math.abs(q[5]-q[2])>2*Math.hypot(q[3]-q[0],q[4]-q[1])){
   const z=alpine.hydro().terrainLevel(q[0],q[1]),lower=q[2]<q[5]?a:b
   ctx.setLineDash([4*dpr,3*dpr]);path([lower,show([q[0],q[1],z])],ink,2)
   label(q[2]>q[5]?a:b,Math.max(0,Math.max(q[2],q[5])-z).toFixed(2)+' m',ink)
  }
  if(nudge&&a&&b){
   const x=(a[0]+b[0])/2,y=(a[1]+b[1])/2
   ctx.translate(x,y);ctx.scale(dpr,dpr)
   for(let j=0;j<4;j++){
    ctx.rotate(Math.PI/2);ctx.save();ctx.translate(42,0);arrow(ink,19);ctx.restore()
   }
   ctx.beginPath();ctx.arc(0,0,18,0,4.9);ctx.strokeStyle=ink;ctx.lineWidth=2;ctx.stroke()
  }
  ctx.restore()
 }
 let crafting,load,lastLoad=-1
 function assemble(item){crafting={item,start:s.time}}
 function assembly(p,item,plan){
  if(!crafting)return
  const u=(s.time-crafting.start)/.89
  if(item!==crafting.item||u<0||u>1){crafting=null;return}
  const show=project(p),parts=plan.poses.slice(0,48)
  ctx.save()
  for(let i=0;i<parts.length;i++){
   const v=Math.max(0,Math.min(1,u*1.6-i/parts.length*.6)),q=parts[i]
   const z=(1-v)**2
   const a=show([q[0],q[1],q[2]+z*.84]),b=show([q[3],q[4],q[5]+z*.84])
   if(!a||!b)continue
   path([a,b],'#ffdb8fbd',Math.min(20,Math.max(2,q[6]*a[2])))
   if(v>.85&&v<1)dot(a,3,'#ffe6bb')
  }
  ctx.restore()
 }
 function supports(p,plan,sample){
  if(s.time<lastLoad||s.time-lastLoad>.16){lastLoad=s.time;load=sample()}
  if(!load)return
  const {center,mass,gap,feet,pivot}=load,show=project(p),top=show(center)
  ctx.save()
  const ink=gap>.04||pivot?'#ff9264':'#86ffbd'
  for(let i=0;i<feet.length;i+=Math.ceil(feet.length/30))dot(show(feet[i]),3,ink)
  if(pivot&&gap<=.04){
   const a=show(pivot),b=show(center.map((x,i)=>i===2?pivot[i]:x+(x-pivot[i])))
   path([a,b],ink,3);dot(b,5,ink)
  }
  label(top,Math.round(mass)+' kg · '+(gap>.04?'Unsupported':pivot?'May tip':'Balanced'),ink)
  ctx.restore()
 }
 function inspect(p,m){
  const t=fieldcraft.inspect(30,p)
  if(!t){warning='Aim at terrain';return}
  const show=project(p),pt=[t.i,t.j,t.z],a=show(pt)
  info={at:pt,label:t.name}
  if(!a)return
  const dz=m.soilChange(Math.round(t.i),Math.round(t.j))
  ctx.save()
  const x=a[0]+32*dpr
  for(let i=0;i<4;i++){
   const z=t.z-i*.5,y=a[1]+(i*16-30)*dpr
   path([show([t.i,t.j,z]),[x-4*dpr,y]],'#99e7e58c',1)
   label([x,y],(i*.5).toFixed(1)+' m · '+kinds.ground[m.surfaceMaterial(t.i,t.j,z-.08)],'#bffbff')
  }
  label([x,a[1]+39*dpr],'Surface Δ '+dz.toFixed(2)+' m','#ffd584')
  const y=a[1]+(s.time%1-.5)*68*dpr
  path([[a[0]-20*dpr,y],[x+89*dpr,y]],'#c2fff88e',1.6)
  ctx.restore()
 }
 function torch(p,plan){
  if(!plan.f)return
  const {f,path:at,distance,launch}=plan,show=project(p)
  const a=[f.x,f.y,f.z],b=a.map((x,i)=>x+f.arm[i])
  ctx.save()
  if(launch){
   ctx.setLineDash([5*dpr,5*dpr])
   path(Array.from({length:41},(_,i)=>show(at(distance*i/40))),'#ffd190b3',1.5)
   ctx.setLineDash([])
  }
  path([show(a),show(b)],'#ffbf6b99',6)
  dot(show(a),4,'#74ffcd')
  dot(show(b),6+Math.sin(15*s.time),'#ffbc59')
  ctx.restore()
 }
 function gardenAim(p,at,m,till,wet,pen){
  if(!pen)return
  const ctx=pen
  const line=(pts,c,w,fill)=>path(pts,c,w,fill,pen)
  const show=project(p),x=at.x,y=at.y,z=m.terrainLevel(x,y)
  ctx.save()
  if(till){
   const co=Math.cos(s.yaw),si=Math.sin(s.yaw)
   for(let i=-2;i<=2;i++){
    const pos=d=>{
     const a=x+.17*i*co+d*si,b=y-.17*i*si+d*co
     return show([a,b,m.terrainLevel(a,b)+.03])
    }
    line([pos(-.42),pos(.42)],'#50301c99',4)
    line([pos(-.42),pos((s.time%1-.5)*.84)],'#ffcf89',1.6)
   }
  }else{
   const leaf=(d,h)=>show([x+d*Math.cos(s.yaw),y-d*Math.sin(s.yaw),z+h])
   const c=wet===null||wet>.4?'#9bff9d':'#dfc079'
   line([leaf(0,0),leaf(0,.62)],c,1.8)
   for(let i=0;i<4;i++){
    const h=.14+i*.106,d=i%2?.19:-.19
    line([leaf(0,h),leaf(.55*d,h+.14),leaf(d,h+(wet<.3?-.05:.09)),leaf(.55*d,h+.015)],c,1,c+'68')
   }
  }
  ctx.restore()
 }
 function plumbing(p,w,line,tip,drive){
  const {head,flow}=line.discharge(w,tip,drive)
  const show=project(p),pts=[line.anchor(w),...w.pipe,tip],active=w.open&&w.wet&&flow>0&&w.flow>0
  const blocked=!flow||w.open&&w.pending>0&&!w.flow
  const color=active?'#70edff':blocked||!w.wet?'#ff8669':'#f1cf8c'
  ctx.save()
  for(let i=1;i<pts.length;i++){
   const a=pts[i-1],b=pts[i]
   path([show(a),show(b)],color+'77',4)
   if(active){
    const u=(s.time*Math.min(3,flow))%1
    dot(show(a.map((x,i)=>x+(b[i]-x)*u)),3,color)
   }
  }
  const at=show([w.x,w.y,w.z+1.52])
  if(at){
   const status=!w.wet?'Dry':blocked?'Blocked':active?w.flow.toFixed(1)+' L/s':w.open?'Waiting':'Closed'
   const pressure=w.wet?Math.max(0,head)*9.81:0
   ctx.translate(at[0],at[1]);ctx.scale(dpr,dpr)
   const angle=Math.PI*(1+Math.min(1,pressure/500))
   ctx.lineWidth=3
   ctx.beginPath();ctx.arc(0,0,17,Math.PI,2*Math.PI)
   ctx.strokeStyle=color;ctx.fillStyle='#062330db';ctx.fill();ctx.stroke()
   ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(15*Math.cos(angle),15*Math.sin(angle))
   ctx.strokeStyle='#fff';ctx.stroke()
   ctx.font='600 12px system-ui';ctx.fillStyle='#062330ec';ctx.fillRect(-78,4,156,40)
   ctx.textAlign='center';ctx.fillStyle=color
   ctx.fillText(Math.round(pressure)+' kPa · '+status,0,18,150)
   if(!w.intake&&w.capacity){
    ctx.fillStyle='#204053';ctx.fillRect(-73,37,146,4)
    ctx.fillStyle='#70edff';ctx.fillRect(-73,37,146*w.reserve/w.capacity,4)
   }
   ctx.fillText((w.intake?'Intake':Math.floor(w.reserve)+' L')+(drive?' · Wheel '+Math.round(drive*100)+'%':''),0,33,146)
  }
  ctx.restore()
 }
 let shot=-2
 // Where the tool in hand ends in the picture. In third person that is about
 // the right hand of the figure.
 function muzzle(p){
  if(!(p.buildThird??s.third)&&pose?.[7])return [pose[7]*W,pose[8]*H]
  const [x,y]=alpine.local(s),a=s.yaw-(s.walkOrbit||0),z=(s.feet??0)+(s.jump||0)-(s.crouch||0)
  return project(p)([x+.55*Math.sin(a)+.28*Math.cos(a),y+.55*Math.cos(a)-.28*Math.sin(a),z+1.22])
 }
 function draw(p){
  const on=p.walk&&!panel&&!paused&&(!s.trip||s.trip.suit)&&!globalThis.godMode?.active
  const screen=!!(on&&mode>=0&&pose?.[5]&&!(p.buildThird??s.third)&&!fieldcraft.placing&&!globalThis.garden?.walking)
  document.body.classList.toggle('instrumentOn',screen)
  const note=$('toolReason')
  if(note){note.hidden=!(on&&warning);if(!note.hidden)note.textContent=warning}
  if(!on)return
  globalThis.lodestone?.draw(p,ctx,muzzle(p))
  ctx.save()
  const age=s.time-shot
  if(trail.rifle&&age>=0&&age<.45&&!(p.buildThird??s.third)){
   ctx.save()
   ctx.globalAlpha=.33*(1-age/.45)
   for(let j=0;j<6;j++)dot([W*.59+Math.sin(j*6.8+age*3)*age*65,H*(.56-age*(.22+.036*j))],5+j+age*30,'#d9e2da')
   ctx.restore()
  }
  if(fragments.length){
   const show=project(p)
   for(let i=fragments.length-1;i>=0;i--){
    const f=fragments[i],t=s.time-f.start
    if(t>.56||t<0||f.body!==s.body){fragments.splice(i,1);continue}
    const a=show([f.at[0]+t*f.dx,f.at[1]+t*f.dy,f.at[2]+t*(f.dz-5*t)])
    if(!a)continue
    ctx.save();ctx.translate(a[0],a[1]);ctx.rotate(i+t*11)
    ctx.globalAlpha=1-t/.56;ctx.fillStyle=f.c
    ctx.fillRect(0,0,dpr*(f.id===10?8:f.id===7?1:3),dpr*(f.id===8?1:2));ctx.restore()
   }
  }
  if(warning){
   const x=W/2+2*dpr*Math.sin(36*s.time),y=H/2
   path([[x-9,y-9],[x+9,y+9]],'#ff675c',2);path([[x-9,y+9],[x+9,y-9]],'#ff675c',2)
  }
  if(screen){
   const ink=warning?'#ff8574':colors[mode],x=pose[5]*W,y=pose[6]*H
   const power=pose[1]
   if(power&&info?.at){
    const pt=project(p)(info.at)
    if(pt){
     const origin=[pose[7]*W,pose[8]*H]
     ctx.shadowColor=ink;ctx.shadowBlur=16
     path([origin,pt],ink,3*power);dot(pt,12*power,ink+'85')
     const k=(s.time*7)%1;dot([origin[0]+k*(pt[0]-origin[0]),origin[1]+k*(pt[1]-origin[1])],3,'white')
    }
   }
   ctx.translate(x,y);ctx.scale(Math.min(1.5*dpr,H/720),Math.min(1.5*dpr,H/720))
   ctx.transform(1,.055,-.09,.98,0,0)
   ctx.shadowColor='#011323';ctx.shadowBlur=7;ctx.fillStyle='#11283c'
   ctx.beginPath();ctx.roundRect(-71,-42,142,84,11);ctx.fill()
   ctx.shadowBlur=0;ctx.fillStyle='#04131f';ctx.strokeStyle=ink;ctx.lineWidth=1.5
   ctx.beginPath();ctx.roundRect(-65,-36,130,72,7);ctx.fill();ctx.stroke()
   ctx.textAlign='left';ctx.fillStyle=ink;ctx.font='bold 17px system-ui'
   ctx.fillText(names[mode].toUpperCase(),-54,-12)
   ctx.font='bold 12px monospace';ctx.fillStyle='#e3f8ff'
   const size=mode===4?70:info?.diameter||2*forge.sizeOf(trail.sizeKind)
   ctx.fillText((mode===5||mode===3?'':('Ø '+size+' m  '))+(info?.label||'—'),-54,9,112)
   for(let i=0;i<10;i++){ctx.fillStyle=i<10*(1-power*.7)?ink:'#234758';ctx.fillRect(-54+11*i,19,8,5)}
  }
  ctx.restore()
 }
 return {mapPreview,assemble,assembly,supports,inspect,torch,gardenAim,plumbing,shot(){shot=s.time;buzz('rock')},plan,equip,hit,buzz,thump,quake,project,path,dot,label,preview,detail,draw,connect:g=>controller=g,
  begin(){info=warning=null},reject:t=>warning=t,target:(at,label)=>info={at,label}}
})()
