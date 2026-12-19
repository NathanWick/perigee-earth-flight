// Earth workshop. Every action uses absolute metre cells in the same
// east/north/up frame as the surface renderer.
const forge=(()=>{
 const uuid=()=>crypto.randomUUID().replaceAll('-','')
 let memoryOK=true
 function read(k,def){try{return JSON.parse((globalThis.worldVault||localStorage).getItem('pg10:'+k))??def}catch{return def}}
 function save(k,v){try{(globalThis.worldVault||localStorage).setItem('pg10:'+k,JSON.stringify(v))}catch{memoryOK=false}}
 const author=read('author',uuid());save('author',author)
 let m,enabled=false,tool=0,shared='',cursor=0,pending=[],log=read('solo',[]),owned=new Set(),rendered=[],more=false,hold=null
 let dust=[],flash=null,aim=null,chips
 const names=['Turf','Stone','Wood','Brick','Alloy','TNT','Limestone','Slate','Lantern','Hedge','Glass','Pool tile','Raise','Lower','Smooth','Level']
 const ids=[1,2,3,4,5,8,9,10,11,12,13,14]
 const paints=['#90c557','#a5b2c4','#dda669','#db7256','#55dacf','#ff5736','#ffe9bd','#687894','#ffce65','#429e5d','#5499c9','#4ed9df']
 const radii=[3,6,10],last=[0,6,12]
 let size=1,group=0
 const shaping=()=>tool>=12
 function update(){
  if(!m)return
  const removed=new Set(),combined=shared?[...log,...pending]:log
  for(const op of combined)if(op.length===2)removed.add(op[1])
  const list=combined.filter(e=>e.length===5&&!removed.has(e[0]))
  let snapshot=0
  if(rendered.length>list.length||rendered.some((e,i)=>e[0]!==list[i][0])){
   snapshot=m.snapshotFlow?.()||0
   m.resetWorld();m.seedVillage();m.seedPark?.();rendered=[]
   if(typeof fieldcraft!=='undefined')fieldcraft.clear()
  }
  for(let i=rendered.length;i<list.length;i++){
   const op=list[i]
   if(op[4]>=50&&op[4]<=63||op[4]===232){if(typeof fieldcraft!=='undefined')fieldcraft.replay(op)}
   else m.edit(...op.slice(1))
  }
  if(snapshot)m.restoreFlow(snapshot)
  rendered=list
  if(s.walk&&!s.swim&&s.body===0&&m.size())settle(s)
  if(!m.size())s.feet=undefined
 }
 function world(id,copy=false){
  warnedFlow=false
  m?.clearFlood?.()
  if(typeof fieldcraft!=='undefined')fieldcraft.travel(id)
  shared=id;cursor=0;more=false;hold=null;dust=[];flash=null
  owned=new Set(read('mine'+id,[]))
  log=id?[]:read('solo',[])
  pending=id?read('queue'+id,[]):[]
  if(copy){
   // Preserve structural identities when exporting solo builds to a room.
   pending=rendered.map(e=>[[61,63,232].includes(e[4])?e[0]:uuid(),e[1],e[2],e[4]===53||e[4]===57?0:e[3],e[4]])
   for(const op of pending)owned.add(op[0])
   save('mine'+id,[...owned]);save('queue'+id,pending)
  }
  s.feet=undefined
  m.liveFlow?.(0)
  update()
  if(!id&&typeof fieldcraft!=='undefined')fieldcraft.restoreCuts?.()
  m.liveFlow?.(1)
 }
 function attach(module){m=module;chips=new Float32Array(m.memory.buffer,m.chips(),192*6);m.seedVillage();m.seedPark?.();update()
  if(!shared&&typeof fieldcraft!=='undefined')fieldcraft.restoreCuts?.()
 }
 function payload(){return {after:cursor,author,edits:pending.slice(0,24)}}
 function receive(data){
  if(!data.edits)return
  more=data.edits.length===512
  if(!data.edits.length&&!data.reject.length)return
  const ack=new Set(data.reject)
  for(const op of data.edits){
   // Two clients can swing in the same frame. Only the earliest
   // accepted cut of each half earns a drop. Never reward a replay.
   if((op[4]===53||op[4]===57)&&op[3]===1&&pending.some(p=>p[0]===op[0])&&
      !log.some(p=>p[1]===op[1]&&p[2]===op[2]&&(p[4]===op[4]||p[4]===53)))
    fieldcraft.stumpLog(op[1]+.5,op[2]+.5,op[4])
   if(op[4]===62&&pending.some(a=>a[0]===op[0])&&!log.some(a=>a[4]===62&&a[1]===op[1]&&a[2]===op[2]&&a[3]>=Math.min(4,op[3])))
    fieldcraft.rewardWood(op[1],op[2],op[3])
   if(op[4]===232&&op[3]<=0&&pending.some(a=>a[0]===op[0])&&!log.some(a=>a[4]===232&&a[1]===op[1]&&a[2]===op[2]))
    fieldcraft.collectPiece(op[1],op[2],op[3])
   ack.add(op[0]);log.push(op)
   if(m&&(op[4]===8||op[4]>=40&&op[4]<50)&&data.recent?.includes(op[0])&&!owned.has(op[0])&&!more&&s.body===0)burst(op)
  }
  if(data.reject.length)notify('Edit declined · Check world capacity or undo ownership')
  cursor=data.cursor;pending=pending.filter(e=>!ack.has(e[0]))
  save('queue'+shared,pending);update()
 }
 function submit(op){
  if(shared){
   owned.add(op[0]);pending.push(op)
   save('mine'+shared,[...owned]);save('queue'+shared,pending)
  }else{
   log.push(op);save('solo',log)
  }
  update()
 }
 // Resolve the same metre node for the preview, the stroke and replay.
 // Looking steeply down deliberately targets the ground beneath the boots.
 function spadePoint(){
  const [x,y]=alpine.local(s),angle=s.tilt||0
  const r=angle>=1?0:Math.min(2.75,1.55/Math.tan(Math.max(.35,angle)))
  return [Math.round(x+Math.sin(s.yaw)*r),Math.round(y+Math.cos(s.yaw)*r)]
 }
 // Aim through the surface of a pool at the soil. Keep the steep
 // underfoot shortcut for a low hover and the usual hand-tool reach.
 function bankTarget(){
  const [u,v]=alpine.local(s),tilt=s.tilt||0
  const feet=(s.feet??m.elevation(u,v))+(s.jump||0),eye=feet+1.72
  if(tilt<.16)return {error:'Look down toward the bank'}
  const under=tilt>=1&&(s.jump||0)<.6
  const dx=Math.sin(s.yaw),dy=Math.cos(s.yaw),slope=Math.tan(tilt)
  const limit=under?0:Math.min(3.25,4.5*Math.cos(tilt))
  for(let d=0;;d=Math.min(limit,d+.2)){
   const a=u+dx*d,b=v+dy*d
   if(d<limit&&eye-d*slope>m.elevation(a,b))continue
   const x=Math.round(a),y=Math.round(b),z=m.elevation(x,y)
   if(Math.hypot(x-u,y-v,z-eye)>4.55||z>eye+.25||(!under&&eye-d*slope-z>1.22))return {error:'Move closer · Aim at the bank'}
   if(m.ceiling(u,v,feet)<9999)return {error:'Land to tunnel or cut steps'}
   return {x,y,z}
  }
 }
 // The surface target is often many metres above the swimmer. Find
 // the bed in the occupied air interval, even in a newly cut channel.
 function swimmingBelow(){
  if(!s.swim||!Number.isFinite(s.feet))return false
  const [x,y]=alpine.local(s)
  return m.ceiling(x,y,s.feet)<9999||m.caveWater?.(x,y,s.feet)>-1e6
 }
 function digTarget(fill,crafted,steps){
  const submerged=swimmingBelow()
  if((s.wings||s.swim)&&!submerged){
   if(steps)return {error:'Land to cut steps'}
   const t=bankTarget()
   if(t.error)return t
   const cm=(fill?1:-1)*(crafted?50:35)
   // A breached surface may be deep below the old skin. Never
   // address a shaft using the altitude of a hovering player.
   if(m.shaftAt(t.x,t.y)||m.rockCover(t.x,t.y)<=0||m.soilChange(t.x,t.y)<=-2.999)
    return {error:'Land at the rim to dig deeper'}
   return {...t,op:32,value:cm}
  }
  const [u,v]=alpine.local(s),feet=s.feet??m.elevation(u,v)
  let [x,y]=spadePoint()
  const below=m.ceiling(u,v,feet)<9999,deep=below||m.shaftAt(u,v)||m.rockCover(u,v)<=0
  // At depth a horizontal stroke cuts a two-metre-wide walking passage.
  // Find its first solid wall, never a remote surface above the player.
  // A slight upward aim in a shaft cuts a tread. Steps also works
  // at level gaze, so you can keep the same heading as you walk out.
  steps=steps||(!fill&&s.tilt<-.12&&(deep||m.soilChange(u,v)<-.45))
  if(steps||!fill&&s.tilt<.64&&deep){
   const dx=Math.sin(s.yaw),dy=Math.cos(s.yaw)
   let floor=feet
   for(let d=.25;d<=3.5;d+=.125){
    const a=u+dx*d,b=v+dy*d,h=m.footing(a,b,floor+.6)
    if(h<=floor+.6&&m.ceiling(a,b,h)>Math.max(floor,h)+1.8){
     if(steps){
      if(h<floor-.72)return {error:'Gap ahead · Face a solid wall'}
      floor=h
     }
     continue
    }
    x=Math.floor(a)+(dx>0?1:0);y=Math.floor(b)+(dy>0?1:0)
    if(Math.abs(dx)<.35)x=Math.round(a)
    if(Math.abs(dy)<.35)y=Math.round(b)
    const z=steps?floor+.52:feet
    return {x,y,z,op:34,value:Math.round(z*100),steps}
   }
   return {error:steps?'Walk forward to the next wall':'Aim at a nearby wall or look down'}
  }
  const down=s.tilt>=1
  const z=down&&!submerged?feet:m.footing(x,y,feet+.75)
  if(submerged&&Math.abs(feet+1.72-z)>4.55)return {error:'Dive closer to the bed'}
  const cm=(fill?1:-1)*(crafted?50:35)
  const shaft=m.shaftAt(x,y)
  if(!down&&Math.abs(feet-z)>2.55&&!(fill&&m.rockCover(x,y)<=0))return {error:'Out of reach · Aim closer'}
  if(shaft||!fill&&(below||m.rockCover(x,y)<=0||m.soilChange(x,y)<=-2.999)){
   if(!fill&&!down&&Math.abs(feet-z)>1.5)return {error:'Look down to deepen this shaft'}
   return {x,y,z,op:fill?35:33,value:Math.round(z*100)+cm}
  }
  if(fill&&below)return {error:'Refill excavated ground from its floor or rim'}
  return {x,y,z,op:32,value:cm}
 }
 // The first two metres keep the narrow bank tool for opening small pools.
 // Both the reticle and the journal stroke use the pilot's exact sightline.
 function aerial(){return !!(s.walk&&s.wings&&!s.swim&&s.jump>=2&&!s.body&&!s.climb&&!s.trip&&!enabled)}
 function airPoint(){
  const [x,y]=alpine.local(s),eye=(s.feet??m.elevation(x,y))+s.jump+1.72
  const tilt=s.tilt||0,u=Math.sin(s.yaw)*Math.cos(tilt),v=Math.cos(s.yaw)*Math.cos(tilt),w=Math.sin(tilt)
  if(tilt<.04||m.ceiling(x,y,eye-1.72)<9999)return null
  for(let d=.5;d<=120;d+=.5){
   const a=x+u*d,b=y+v*d,z=eye-w*d
   if(m.modified(Math.floor(a),Math.floor(b))&&m.solidAt(Math.floor(a),Math.floor(b),Math.floor(z)))return null
   if(z>m.terrainLevel(a,b))continue
   const i=Math.round(a),j=Math.round(b)
   return m.soilAt(i,j)>=.93&&!m.modified(i,j)?{hit:[i,j],d}:null
  }
  return null
 }
 let warnedFlow=false
 function airStroke(kind){
  const point=airPoint()
  if(!point)return notify('Aim at open land within 120 m')
  const [x,y]=point.hit,op=[uuid(),x,y,0,kind]
  if(!m.edit(x,y,0,kind))return notify(kind===37?'No excavated soil here':'No room to shape terrain')
  rendered.push(op);submit(op)
  burst([op[0],x-.5,y-.5,m.elevation(x,y)-.5,32])
  if(!memoryOK)notify('Storage full · Session only')
  else if(m.flowLimited?.()&&!warnedFlow){
   warnedFlow=true
   notify('Water simulation limit reached · New channels may have reduced flow detail')
  }
 }
 function buildEarth(dam){
  if(!m||enabled||!s.walk||s.body!==0||s.trip||s.climb)return notify('Build on Earth')
  if(log.length+pending.length>=8191)return notify('World edit limit reached')
  if(!dam&&aerial())return airStroke(22)
  const [u,v]=alpine.local(s),feet=s.feet??m.elevation(u,v)
  const h=Math.round(s.yaw*2/Math.PI)&3
  if(m.ceiling(u,v,feet)<9999||swimmingBelow()){
   // Build into the same solid columns the water solver inspects.
   const a=[0,1,0,-1][h],b=[1,0,-1,0][h],ops=[]
   for(let i=dam?-6:-1;i<(dam?6:1);i++)for(let j=2;j<=3;j++){
    const x=Math.floor(u)+a*j+b*i,y=Math.floor(v)+b*j-a*i
    const floor=m.footing(x+.5,y+.5,feet+1.15)
    if(floor>feet+1.16||floor<feet-4.6||m.ceiling(x+.5,y+.5,floor)<floor+1.1)continue
    const z=Math.floor(floor+.5)
    if(m.solidAt(x,y,z)||m.solidAt(x,y,z+1))continue
    ops.push([uuid(),x,y,z,dam?2:1])
   }
   if(log.length+pending.length+ops.length>8191)return notify('World edit limit reached')
   let built=0
   for(const op of ops)if(m.edit(...op.slice(1))){rendered.push(op);submit(op);built++}
   return notify(built?(dam?'Stone dam':'Raised bed')+' · '+built+' blocks · Stack to close gaps':'Move closer to a clear bed')
  }
  let [x,y]=spadePoint()
  if(dam){
   x=Math.floor(u)+[0,2,0,-2][h]
   y=Math.floor(v)+[2,0,-2,0][h]
  }
  const op=[uuid(),x,y,dam?h:0,dam?36:20]
  if(!m.edit(...op.slice(1)))return notify('No room · Aim at open ground')
  rendered.push(op);submit(op)
  if(!s.swim&&!s.wings&&s.feet!=null&&Math.hypot(x-u,y-v)<2.3)settle(s)
  burst([op[0],x-.5,y-.5,m.elevation(x,y)-.5,32])
  const d=m.waterDepth(x,y)
  notify(!memoryOK?'Storage full · Session only':dam?'Stone dam · '+['North','East','South','West'][h]+' · Repeat to stack':d>.02?'Earth raised · '+d.toFixed(1)+' m below water':'Earth raised · Repeat to build higher')
 }
 function scoop(fill,crafted,steps=false){
  if(!m||enabled||!s.walk||s.body!==0||s.trip||s.climb||!s.wings&&!s.swim&&(s.jump>.12||s.falling))return notify('Land or hover low to dig')
  if(log.length+pending.length>=8191)return notify('World edit limit reached')
  if(!steps&&aerial())return airStroke(fill?37:25)
  const {x,y,z,op:kind,value,error,steps:stair}=digTarget(fill,crafted,steps)
  if(error)return notify(error)
  if(m.soilAt(x,y)<.93)return notify('Dig on the land side of the ocean')
  if(m.modified(x,y)||m.modified(x-1,y)||m.modified(x,y-1)||m.modified(x-1,y-1))return notify('Foundation here · Aim at open soil')
  const [u,v]=alpine.local(s),feet=s.feet??m.elevation(u,v)
  const op=[uuid(),x,y,value,kind]
  if(!m.edit(x,y,value,kind))return notify(fill?'No excavated soil here':'Aim at solid ground nearby')
  if(s.feet==null&&!s.swim)s.feet=feet
  rendered.push(op);submit(op)
  burst([op[0],x-.5,y-.5,z+(kind===34?.55:-.55),32])
  const remaining=m.rockCover(x,y),depth=-m.soilChange(x,y)
  if(!memoryOK)notify('Ground changed · Storage full, session only')
  else if(!fill&&kind===32&&m.floodAt&&[0,1,-1,2,-2].some(d=>m.floodAt(x+d,y)>.001||m.floodAt(x,y+d)>.001))notify('Bank lowered · Keep cutting toward lower ground')
  else if(kind===32&&m.waterDepth(x,y)>.02)notify('Channel connected · '+m.waterDepth(x,y).toFixed(2)+' m of water')
  else if(kind>=33&&!fill&&m.caveWater?.(x-.5,y-.5,value/100)>value/100+.02)notify('Water reached the cut')
  else if(stair)notify('Step cut · Walk forward and dig again')
  else if(kind===34)notify('Passage cut · T for torch')
  else if(!s.wings&&s.jump>1.1||!fill&&kind===32&&remaining<=0)notify('Cave opened · T for torch')
  else if(kind!==32)notify((fill?'Refilled':'Dug')+' · '+m.buriedDepth(x,y,m.footing(x,y,z+.65)).toFixed(1)+' m deep · Aim up for steps')
  else if(!fill&&remaining<=3)notify('Hollow below · '+Math.ceil(remaining*100)+' cm of cover')
  else notify(depth<.001?'Ground restored':(fill?'Refilled · ':'Dug · ')+depth.toFixed(2)+' m deep')
 }
 function campEdit(x,y,z,material,id=uuid()){
  if(material===50&&rendered.some(op=>op[4]===50&&op[1]===Math.floor(x)&&op[2]===Math.floor(y)))return true
  if(!m||log.length+pending.length>=8191){notify('World edit limit reached');return false}
  const a=Math.floor(x),b=Math.floor(y)
  if((material===53||material===57)&&rendered.some(p=>p[1]===a&&p[2]===b&&(p[4]===53||p[4]===material)))return false
  submit([id,a,b,Math.round(z),material])
  if(!shared&&(material===53||material===57))fieldcraft.stumpLog(a+.5,b+.5,material)
  return true
 }
 function undo(impactOnly=false){
  hold=null
  const op=rendered.findLast(e=>(e[4]<50||e[4]>=64&&e[4]<232)&&(!shared||owned.has(e[0])))
  if(!op||impactOnly===true&&!(op[4]>=40&&op[4]<=42))return notify('No recent impacts to undo')
  dust=[];flash=null
  if(shared)submit([uuid(),op[0]])
  else{log=log.filter(e=>e[0]!==op[0]);save('solo',log);update()}
  notify(op[4]>=40&&op[4]<=42?'Impact undone':op[4]===8?'Blast undone':'Edit undone')
 }
 function offset(q){
  if(!m||q.body!==0)return 0
  if(!q.walk)return alpine.height(q)-m.elevation(...alpine.local(q))
  if(!Number.isFinite(q.feet))return 0
  return q.feet-m.elevation(...alpine.local(q))
 }
 function settle(q){
  const [x,y]=alpine.local(q),prev=q.feet??m.elevation(x,y)
  let floor=m.footing(x,y,prev+.05)
  if(m.ceiling(x,y,floor)<floor+1.8)floor=m.elevation(x,y)
  if(prev>floor+.035)q.jump=(q.jump||0)+prev-floor
  q.feet=floor
  const clearance=m.ceiling(x,y,floor)-floor-1.78
  if(q.jump>clearance){q.jump=Math.max(0,clearance);q.jv=Math.min(0,q.jv)}
 }
 // Personal flight shares the walking camera, gear and 120 Hz simulation.
 // Preserve world altitude when passing over a wall or a drop. Sweep the
 // whole body through the same voxel columns used for walking and jumping.
 function soar(q,dt,c){
  if(!m)return
  const [x,y]=alpine.local(q)
  const f=c.forward||0,r=c.side||0,l=c.lift||0,boost=c.boost
  let z=(q.feet??m.elevation(x,y))+q.jump
  const k=1-Math.exp(-dt*10),pace=(boost?c.padPower?10.5+14*c.padPower:51:10.5)/Math.max(1,Math.hypot(f,r))
  q.east=mix(q.east,pace*(Math.sin(q.yaw)*f+Math.cos(q.yaw)*r),k)
  q.north=mix(q.north,pace*(Math.cos(q.yaw)*f-Math.sin(q.yaw)*r),k)
  if(l<=0)q.landLatch=false
  if(l>0&&!q.landLatch)q.gliding=false
  const soft=Math.min(1,q.jump/4)
  const rise=q.gliding?-Math.min(16,2+q.jump*1.9):l>0?l*(boost?32:8):l<0?l*(2+soft*(boost?25:7)):0
  q.jv=mix(q.jv,rise,k)
  if(Math.abs(q.jv)<.015)q.jv=0
  q.skid=0;q.falling=false;q.dashTime=0
  let a=x,b=y
  const steps=Math.ceil(Math.max(1,Math.hypot(q.east,q.north)*dt/.24))
  function moveTo(u,v){
   const floor=m.footing(u,v,z+.02)
   if(floor>z+.02||m.ceiling(u,v,floor)<z+1.78)return false
   a=u;b=v
   return true
  }
  const dx=q.east*dt/steps,dy=q.north*dt/steps
  for(let i=0;i<steps;i++){
   if(dx&&!moveTo(a+dx,b))q.east=0
   if(dy&&!moveTo(a,b+dy))q.north=0
  }
  if(a!==x||b!==y)displace(q,a-x,b-y)
  q.feet=m.footing(a,b,z+.02)
  const top=m.ceiling(a,b,q.feet)-1.79
  let next=z+q.jv*dt
  if(next>=top){next=top;q.jv=Math.min(0,q.jv)}
  // A gentle ceiling keeps the ship useful for orbital travel.
  if(next>q.feet+175){next=Math.max(q.feet+175,z-12*dt);q.jv=Math.min(q.jv,0)}
  q.jump=Math.max(0,next-q.feet)
  if(!q.jump&&q.jv<=0){
   q.jv=0
   if(l<0||q.gliding){q.gliding=q.wings=false;q.east*=.22;q.north*=.22}
  }
  q.v=Math.hypot(q.east,q.north,q.jv)
 }
 function joinFloor(q,offset){
  if(!m||q.body!==0)return false
  const [x,y]=alpine.local(q),z=m.elevation(x,y)+offset
  const floor=m.footing(x,y,z+.05)
  // Indoors, find a neighbouring free cell on the same storey.
  if(m.elevation(x,y)<=floor+1)return false
  for(const [dx,dy] of [[1.7,0],[-1.7,0],[0,1.7],[0,-1.7],[1,1],[-1,-1],[0,0]]){
   const h=m.footing(x+dx,y+dy,floor+1.01)
   if(Math.abs(h-floor)>.2||m.ceiling(x+dx,y+dy,h)<h+1.8)continue
   displace(q,dx,dy);q.feet=h;return true
  }
  return false
 }
 // Each collision step is shorter than half a cell even at super sprint.
 function move(q,dx,dy){
  let [x,y]=alpine.local(q)
  const n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/.37))
  const buried=q.feet!=null&&q.feet<m.terrainLevel(x,y)-1
  const cut=(a,b)=>buried||m.modified(Math.floor(a),Math.floor(b))||m.tubeZone?.(a,b)||m.shaftAt?.(a,b)
  let near=cut(x,y)
  for(let i=1;!near&&i<=n;i++)near=cut(x+i*dx/n,y+i*dy/n)
  if(!near)return false
  let feet=q.feet,ex=0,ny=0
  function step(u,v){
   let a=x+u,b=y+v
   const modified=cut(a,b),edge=modified||cut(x,y)
   const floor=m.footing(a,b,feet+q.jump+1.025)
   if(edge&&(floor>feet+q.jump+1.03||m.ceiling(a,b,floor)<Math.max(floor,feet+q.jump)+1.78))return false
   // Leave head clearance for the curved rock between air samples.
   // Only test the leading edge so a player against a wall can slide out.
   const eye=Math.max(floor,feet+q.jump)+1.65
   if(edge&&m.buriedDepth?.(a,b,eye)>.03&&!m.modified(Math.floor(a),Math.floor(b))){
    const i=Math.floor(a),j=Math.floor(b)
    const k=Math.floor(a+Math.sign(u)*.35),l=Math.floor(b+Math.sign(v)*.35)
    const rock=(x,y)=>!m.modified(x,y)&&m.solidAt(x,y,Math.floor(eye))
    if((k!==i&&rock(k,j))||(l!==j&&rock(i,l))||(k!==i&&l!==j&&rock(k,l)))return false
   }
   if(edge&&floor!==feet){
    q.jump=Math.max(0,q.jump+feet-floor)
    if(q.jump===0)q.jv=0
   }
   x=a;y=b;feet=floor;ex+=u;ny+=v
   return true
  }
  for(let i=0;i<n;i++){
   if(!step(dx/n,dy/n)){if(dx)step(dx/n,0);if(dy)step(0,dy/n)}
  }
  displace(q,ex,ny);q.feet=feet
  return true
 }
 // March the continuous surface separately from the block grid. A held
 // stroke keeps its centre while the hill beneath the cursor changes.
 function groundTarget(p){
  const [x,y]=alpine.local(p),z=alpine.height(p)+p.h
  if(hold?.anchor&&Math.hypot(x-hold.x,y-hold.y)<.1&&Math.hypot(p.yaw-hold.yaw,p.pitch-hold.pitch)<.003)return hold.anchor
  const [u,v,w]=p.basis[2]
  for(let d=.1;d<=30;d+=.1){
   const a=x+u*d,b=y+v*d,h=z+w*d,i=Math.floor(a),j=Math.floor(b)
   if(m.modified(i,j)){
    if(m.solidAt(i,j,Math.floor(h)))return null
   }else if(h<=m.terrainLevel(a,b)){
    const cx=Math.round(a),cy=Math.round(b)
    const hit={hit:[cx,cy,Math.round(m.terrainLevel(cx,cy)*100)],d}
    if(hold)Object.assign(hold,{anchor:hit,x,y,yaw:p.yaw,pitch:p.pitch})
    return hit
   }
  }
  return null
 }
 function groundOutline(p,a,action=tool,radius=radii[size]){
  const [x,y]=alpine.local(p),z=alpine.height(p)+p.h,[i,j]=a.hit
  ctx.save();ctx.strokeStyle=['#a1ffd5','#ffbc89','#a6e5ff','#ffe9ab'][action-12]
  ctx.shadowBlur=4;ctx.shadowColor='#062230';ctx.lineWidth=2*dpr
  for(const r of [radius,.26]){
   ctx.beginPath()
   let start=true
   for(let n=0;n<=100;n++){
    const t=TAU*n/100,u=i+r*Math.cos(t),v=j+r*Math.sin(t)
    const q=pointInView(p,u-x,v-y,m.terrainLevel(u,v)+.065-z)
    if(!q||m.modified(Math.floor(u),Math.floor(v))){start=true;continue}
    if(start)ctx.moveTo(q[0],q[1]);else ctx.lineTo(q[0],q[1])
    start=false
   }
   ctx.stroke()
  }
  ctx.restore()
 }
 // Packed forms retain the original one-byte cell, one-metre footprint
 // and one journal operation. Match the exact half space used by masonry.
 const forms=['Block','¼ slab','½ slab','¾ slab','Slope','Inverted slope']
 const form=k=>k<64?0:1+(k-64)%12,base=k=>k<64?k:1+Math.floor((k-64)/12)
 const piece=(mat,shape)=>shape?64+(mat-1)*12+shape-1:mat
 let shape=0,facing=0
 const chosen=()=>shape<4?shape:(shape===4?4:8)+facing
 const labelOf=k=>form(k)<4?forms[form(k)]:forms[form(k)<8?4:5]
 function formPanel(){
  $('shapes').hidden=shaping()||tool===5
  $('shapeSelect').value=String(shape)
  $('shapeTurn').hidden=shape<4
  $('shapeTurn').textContent='Rise '+['east','north','west','south'][facing]+' · T'
  $('shapeHelp').textContent=shape===0?'V · Shape':'Shift · Adjacent'
 }
 function rotate(){facing=(facing+1)%4;formPanel()}
 $('shapeSelect').onchange=e=>{shape=Number(e.target.value);formPanel();e.target.blur?.()}
 $('shapeTurn').onclick=rotate
 function design(a){
  const value=m.solidAt(...a.hit),old=form(value),mat=ids[tool],f=chosen()
  if(mat===8)return [a.hit,8]
  if(old&&base(value)===mat&&f&&!(typeof keys!=='undefined'&&(keys.ShiftLeft||keys.ShiftRight))){
   if(f<4&&old<4&&old+f<=4)
    return [a.hit,piece(mat,old+f===4?0:old+f)]
   if(old>=4&&f>=4&&Math.abs(old-f)===4)return [a.hit,mat]
  }
  return [a.add,piece(mat,f)]
 }
 function target(p){
  const [x,y]=alpine.local(p),z=alpine.height(p)+p.h
  const dir=p.basis[2],pos=[x+1e-5,y+1e-5,z],cell=pos.map(Math.floor)
  const step=dir.map(Math.sign),delta=dir.map(d=>d?Math.abs(1/d):Infinity)
  const next=dir.map((d,i)=>d?(cell[i]+(d>0?1:0)-pos[i])/d:Infinity)
  for(let i=0;i<48;i++){
   const a=next.indexOf(Math.min(...next)),d=next[a]
   if(d>22)return null
   const add=cell.slice()
   cell[a]+=step[a];next[a]+=delta[a]
   const value=m.solidAt(...cell)
   if(!value)continue
   if(value<64)return {hit:cell,add,d,axis:a,side:step[a]}
   const f=form(value),end=Math.min(22,...next)
   const plane=t=>{
    const u=pos[0]+dir[0]*t-cell[0],v=pos[1]+dir[1]*t-cell[1]
    const z=pos[2]+dir[2]*t-cell[2],top=f<4?f*.25:[u,v,1-u,1-v][f%4]
    return f>=8?top-z:z-top
   }
   const near=plane(d),far=plane(end)
   if(near<=1e-6)return {hit:cell,add,d,axis:a,side:step[a]}
   if(far<=0){
    const above=cell.slice();above[2]+=f>=8?-1:1
    return {hit:cell,add:above,d:d+(end-d)*near/(near-far),axis:2,side:f>=8?1:-1}
   }
  }
  return null
 }
 function sound(blast){
  if(!audio||!ac||!noiseBuffer)return
  const t=ac.currentTime,g=ac.createGain(),f=ac.createBiquadFilter(),n=ac.createBufferSource()
  n.buffer=noiseBuffer;f.type='lowpass';f.frequency.value=blast?1150:2300
  f.frequency.exponentialRampToValueAtTime(85,t+(blast?.72:.10))
  g.gain.setValueAtTime(blast?.82:.17,t)
  g.gain.exponentialRampToValueAtTime(.001,t+(blast?1.1:.16))
  n.connect(f);f.connect(g);g.connect(ac.destination);n.start();n.stop(t+1.2)
 }
 function burst(op){
  const [,x,y,z,k]=op,[a,b]=alpine.local(s),boom=k===8||k>=40
  if(Math.hypot(x-a,y-b)>52)return
  sound(boom)
  if(boom)flash={x:x+.5,y:y+.5,z:z+.8,t:s.time}
  for(let i=0;i<(boom?92:10);i++){
   const angle=TAU*Math.random(),v=(boom?11:2.8)*Math.random()
   dust.push({x:x+.5,y:y+.5,z:z+.8,dx:Math.cos(angle)*v,dy:Math.sin(angle)*v,dz:(boom?13:4)*Math.random()+1,t:s.time,scale:k>=40?.16+.47*Math.random():boom?.08+.21*Math.random():.07,col:boom&&i%5===0?2:i%3===0?1:0})
  }
  dust=dust.slice(-190)
 }
 // A collision is one deterministic, replayable edit, even when it
 // disconnects a whole roof. Only crafted blocks can be fractured.
 function shipImpact(q){
  if(!m||q.body!==0||q.h>94)return
  const [x,y]=alpine.local(q)
  if(!m.shipHit(x,y,alpine.height(q)+q.h+1.81,q.yaw,q.levelFlight?0:q.pitch*smooth(.5,10,q.h),.41*q.bank*smooth(0,5,q.h)))return
  const [i,j,z,material]=new Int32Array(m.memory.buffer,m.contactCell(),4)
  const k=q.v>32?42:q.v>10?41:40
  if(log.length+pending.length>=8191){notify('World full · Cannot break more blocks');return}
  const broken=m.edit(i,j,z,k)
  if(!broken)return
  const op=[uuid(),i,j,z,k]
  rendered.push(op);submit(op);burst(op)
  return {broken,material}
 }
 function breakThrough(q,low,high){
  if(!m||q.body!==0||low>110)return 0
  const [x,y]=alpine.local(q),cell=new Int32Array(m.memory.buffer,m.contactCell(),4)
  let damage=0
  // Sweep only the section actually traversed by this step. Use the same
  // replayable impact edits as normal collisions. Keep demolition undoable.
  for(let n=0;n<6&&!m.launchSpan(x,y,q.yaw,low,high);n++){
   const [i,j,z]=cell
   if(log.length+pending.length>=8191)break
   const count=m.edit(i,j,z,40)
   if(!count)break
   const op=[uuid(),i,j,z,40]
   rendered.push(op);submit(op);damage+=count
   if(!n)burst(op)
  }
  if(low<26){
   for(let n=0;n<4&&m.treeSpan(x,y,q.yaw);n++){
    const [i,j]=cell
    if(!campEdit(i,j,0,50))break
    m.fell(i,j);damage++
   }
  }
  return damage
 }
 function padClear(q,low=0,high=110){
  if(!q.body&&low<68&&typeof fortress!=='undefined'&&fortress.blockedPad(...alpine.local(q)))return false
  if(q.body!==0)return true
  return !!m&&!!m.clearSpan(...alpine.local(q),q.yaw,low,high)
 }
 function landingClear(q){
  return padClear(q)&&!m.treeSpan(...alpine.local(q),q.yaw)
 }
 function landingSite(q){
  q.obstacle=null
  if(landingClear(q))return q
  const [i,j,z,t]=new Int32Array(m.memory.buffer,m.contactCell(),4)
  const [x,y]=alpine.local(q)
  const label=t===-1?'Steep terrain':t===-2?'Ground cut':t===-3?'Tree':'Structure'
  const dist=Math.round(Math.hypot(i+.5-x,j+.5-y))
  const reason=q.obstacle={label,dist,range:0}
  if(q.h<110&&!padClear(q,q.h)){
   reason.above=true
   const [a,b,c,k]=new Int32Array(m.memory.buffer,m.contactCell(),4)
   reason.label=k>0?'Structure above':'Terrain beside hull'
   reason.dist=Math.round(Math.hypot(a+.5-x,b+.5-y,Math.max(0,c-alpine.height(q)-q.h)))
   return null
  }
  // Dense search in town. On mountains the nearest safe terrace may be
  // across the valley. Keep a local request local and a bounded scan in orbit.
  const limit=t>0||t===-2?64:q.precision&&q.h<110?256:1600
  reason.range=limit
  for(let r=4;r<=limit;r+=r<64?4:r<256?16:48){
   const steps=Math.min(96,Math.ceil(TAU*r/(r<=64?4:11)))
   for(let j=0;j<steps;j++){
    const a=q.yaw+j*TAU/steps+r*.07
    const test={...q};displace(test,r*Math.sin(a),r*Math.cos(a))
    if(landingClear(test))return test
   }
  }
  return null
 }
 function apply(dig=false){
  if(!enabled||paused||panel||!s.walk||s.body!==0)return
  if(log.length+pending.length>=8191||m.size()>81840){hold=null;return notify('World capacity reached')}
  if(shaping()){
   const a=groundTarget(view(s))
   if(!a){if(!hold?.anchor)notify('Aim at open ground within 30 m');return}
   const [x,y,cm]=a.hit
   if(hold&&hold.level===undefined)hold.level=cm
   const k=20+3*(dig?1:tool-12)+size,z=tool===15?(hold?.level??cm):0
   if(!m.edit(x,y,z,k)){
    if(!hold?.anchor||!hold.painted)notify('No change · Try open ground or a larger brush')
    if(hold)hold.painted=true
    return
   }
   if(hold)hold.painted=true
   if(m.waterDepth(x,y)>.02&&(!hold||!hold.wet)){
    if(hold)hold.wet=true
    notify('Water reached the cut · '+m.waterDepth(x,y).toFixed(2)+' m deep')
   }
   const op=[uuid(),x,y,z,k]
   rendered.push(op);submit(op)
   return
  }
  const a=target(view(s))
  if(!a){hold=null;return notify('Aim at a surface within 22 m')}
  const [cell,k]=dig?[a.hit,0]:design(a)
  const [x,y,z]=cell,[px,py]=alpine.local(s)
  if(cell!==a.hit&&k&&k!==8&&m.solidAt(x,y,z)){hold=null;return notify('Cell occupied · Match the slab material or fit the opposite slope')}
  const feet=alpine.height(s)+s.jump
  if(k>0&&k!==8&&px>x-.22&&px<x+1.22&&py>y-.22&&py<y+1.22&&feet<z+1&&feet+1.8>z){
   hold=null;return notify('Step back to build here')
  }
  const op=[uuid(),x,y,z,k]
  // Reject empty or out-of-range operations before sending them to the crew.
  if(!m.edit(x,y,z,k)){hold=null;return notify('Build or dig limit reached')}
  rendered.push(op);submit(op)
  if(k===0||k===8)burst(op);else sound(false)
 }
 function paintEffects(p){
  if(!flash&&!dust.length)return
  const [x,y]=alpine.local(p),z=alpine.height(p)+p.h
  ctx.save()
  if(flash){
   const t=s.time-flash.t,pt=pointInView(p,flash.x-x,flash.y-y,flash.z-z)
   if(t>.46||t<0)flash=null
   else if(pt){
    const [u,v,r]=pt
    ctx.globalCompositeOperation='lighter'
    ctx.globalAlpha=1-t/.46
    const glow=ctx.createRadialGradient(u,v,0,u,v,r*(2.3+t*10))
    glow.addColorStop(0,'#fff1ac');glow.addColorStop(.34,'#ff7931c0');glow.addColorStop(1,'#fc401000')
    ctx.fillStyle=glow;ctx.fillRect(0,0,W,H);ctx.globalCompositeOperation='source-over'
   }
  }
  ctx.restore()
 }
 function fragments(p){
  let count=0
  dust=dust.filter(b=>{
   const t=p.time-b.t
   if(t<0||t>1.5)return false
   const u=b.x+b.dx*t,v=b.y+b.dy*t,h=b.z+b.dz*t-.5*localGravity(p.body,b.z)*t*t
   if(t>.2&&m.solidAt(Math.floor(u),Math.floor(v),Math.floor(h)))return false
   chips.set([u,v,h,b.scale*smooth(1.5,.70,t),t*6+b.dx,b.col],count++*6)
   return true
  })
  return count
 }
 function outline(p,a){
  const [x,y]=alpine.local(p),z=alpine.height(p)+p.h
  const [cell,code]=design(a)
  if(tool!==5&&(code>=64||cell===a.hit)){
   const f=form(code),lo=[],hi=[]
   for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
    const cut=f<4?f/4:[u,v,1-u,1-v][f%4]
    const pt=h=>pointInView(p,cell[0]+u-x,cell[1]+v-y,cell[2]+h-z)
    lo.push(pt(f>=8?cut:0));hi.push(pt(!f||f>=8?1:cut))
   }
   ctx.save();ctx.lineWidth=dpr*1.65;ctx.strokeStyle='#a4ffec';ctx.fillStyle='#76ffe024'
   for(const poly of [lo,hi,...lo.map((v,i)=>[v,lo[(i+1)%4],hi[(i+1)%4],hi[i]])]){
    if(!poly.every(Boolean))continue
    ctx.beginPath();for(const v of poly)ctx.lineTo(...v);ctx.closePath();ctx.stroke();ctx.fill()
   }
   ctx.restore();return
  }
  const [i,j,k]=a.hit,pts=[]
  for(let n=0;n<8;n++)pts.push(pointInView(p,i+(n&1)-x,j+((n>>1)&1)-y,k+((n>>2)&1)-z))
  const color=tool===5?'#ff954b':'#98f6ff'
  ctx.save();ctx.strokeStyle=color;ctx.lineWidth=1.7*dpr;ctx.shadowBlur=5;ctx.shadowColor='#092432'
  const face=[[0,2,6,4],[0,1,5,4],[0,1,3,2]][a.axis]
  const front=face.map(n=>pts[n+(a.side<0?1<<a.axis:0)])
  if(front.every(Boolean)){
   ctx.beginPath();for(const q of front)ctx.lineTo(q[0],q[1]);ctx.closePath()
   ctx.fillStyle=color+'3b';ctx.fill();ctx.stroke()
  }
  if(tool===5){
   ctx.setLineDash([5*dpr,5*dpr]);ctx.beginPath()
   let start=true
   for(let n=0;n<=64;n++){
    const t=TAU*n/64,u=i+.5+4.9*Math.cos(t),v=j+.5+4.9*Math.sin(t)
    const pt=pointInView(p,u-x,v-y,m.elevation(u,v)+.06-z)
    if(pt){if(start)ctx.moveTo(pt[0],pt[1]);else ctx.lineTo(pt[0],pt[1]);start=false}else start=true
   }
   ctx.stroke()
  }
  ctx.restore()
 }
 function select(index){
  tool=index;hold=null;group=Math.floor(tool/6);last[group]=tool
  const buttons=$('materials').children
  for(let i=0;i<buttons.length;i++){
   buttons[i].hidden=Math.floor(i/6)!==group
   buttons[i].setAttribute('aria-pressed',String(i===tool))
  }
  for(let i=0;i<3;i++)$('toolTabs').children[i].setAttribute('aria-pressed',String(i===group))
  formPanel()
  $('brushSize').hidden=!shaping()
  $('applyEdit').firstChild.nodeValue=shaping()?names[tool]+' ':tool===5?'Blast ':'Place '
  $('dig').firstChild.nodeValue=shaping()?'Lower ':'Dig '
  $('brushHint').hidden=!shaping()
  $('brushHint').textContent=tool===15?'Hold and drag to match the starting height':'Hold to sculpt · Aim at grass or soil'
 }
 function resize(d){
  size=(size+d+3)%3;hold=null
  $('radius').textContent=radii[size]+' m radius'
 }
 function begin(dig,key){
  if(!dig&&tool===5){apply(false);return}
  hold={dig,key,next:performance.now()+360}
  apply(dig)
 }
 const allowed=()=>s.walk&&s.body===0&&!s.trip
 function close(){
  enabled=false;hold=null
  document.body.classList.remove('editing');$('workbench').hidden=true
 }
 function open(){
  if(!allowed())return
  if(panel)openPanel('')
  enabled=true;s.tilt=Math.max(.32,s.tilt)
  document.body.classList.add('editing');$('workbench').hidden=false;select(tool)
 }
 function key(k){
  if(!allowed())return false
  if(k==='KeyG'){enabled?close():open();return true}
  if(k==='Digit0'&&!enabled)return false
  if(/^Digit[0-9]$/.test(k)){
   if(!enabled)open()
   const n=+k.slice(-1)||10
   select(n>=7?n+5:(group===1?6:0)+n-1);return true
  }
  if(!enabled)return false
  if(k==='KeyV'&&!shaping()&&tool!==5){shape=(shape+1)%forms.length;formPanel()}
  else if(k==='KeyT'&&!shaping())rotate()
  else if(k==='KeyZ')undo()
  else if(k==='KeyQ')select(last[(group+1)%3])
  else if(shaping()&&['BracketLeft','Minus','BracketRight','Equal'].includes(k))resize(k==='BracketLeft'||k==='Minus'?-1:1)
  else if(k==='KeyR'||k==='KeyX')begin(k==='KeyX',k)
  else if(k==='Escape')close()
  else return false
  return true
 }
 function pointer(e){
  if(!enabled||e.pointerType!=='mouse')return false
  if(document.pointerLockElement!==canvas){
   if(e.button===2){apply(true);return true}
   const x=e.clientX,y=e.clientY
   window.addEventListener('pointerup',up=>{
    if(Math.hypot(up.clientX-x,up.clientY-y)<6)apply(false)
   },{once:true})
   return false
  }
  if(e.button===0||e.button===2){
   begin(e.button===2)
  }
  return true
 }
 function draw(p){
  $('terraform').hidden=!allowed()
  if(!allowed()){if(enabled)close();if(s.body===0&&!s.trip)paintEffects(p);else{flash=null;dust=[]}return}
  paintEffects(p)
  if(!enabled){
   const mode=typeof trail!=='undefined'?trail.spadeMode:null
   if(!panel&&aerial()&&['Dig','Raise','Refill'].includes(mode)){
    const t=airPoint()
    if(t)groundOutline(p,t,mode==='Dig'?13:12,10)
    if(t&&mode==='Raise'){
     const [a,b]=t.hit,status=m.riverStatus?.(a,b)
     if(status===3||status===4){
      const i=m.riverLip(a,b,0),j=m.riverLip(a,b,1),[x,y]=alpine.local(p)
      const at=pointInView(p,i-x,j-y,m.terrainLevel(i,j)+.45-alpine.height(p)-p.h)
      if(at){
       ctx.save();ctx.translate(at[0],at[1]);ctx.scale(dpr,dpr)
       ctx.lineWidth=2;ctx.strokeStyle=status===4?'#ffae73':'#ffdf91'
       ctx.shadowBlur=4;ctx.shadowColor='#102536'
       ctx.beginPath();ctx.moveTo(-6,-12);ctx.lineTo(0,-6);ctx.lineTo(6,-12);ctx.stroke()
       ctx.beginPath();ctx.arc(0,0,3,0,TAU);ctx.stroke();ctx.restore()
      }
     }
    }
    return
   }
   if((mode==='Steps'||mode==='Dig'&&s.tilt<-.12)&&!panel&&!s.wings&&!s.swim){
    const t=digTarget(false,false,mode==='Steps')
    if(t.steps){
     const [x,y]=alpine.local(p),eye=alpine.height(p)+p.h
     const sx=Math.sin(s.yaw),sy=Math.cos(s.yaw)
     ctx.save();ctx.strokeStyle='#94fbe8';ctx.lineWidth=2*dpr
     ctx.shadowColor='#09241c';ctx.shadowBlur=3;ctx.beginPath()
     for(const [r,h] of [[-.49,0],[0,.32],[.49,0]]){
      const q=pointInView(p,t.x-x+sy*r,t.y-y-sx*r,t.z+1.12+h-eye)
      if(q)(r<0?ctx.moveTo:ctx.lineTo).call(ctx,q[0],q[1])
     }
     ctx.stroke();ctx.restore()
    }
   }else if((mode==='Dig'||mode==='Refill')&&!panel&&s.tilt>.16){
    const bank=(s.wings||s.swim)&&!swimmingBelow()?bankTarget():null
    if(bank?.error)return
    const [i,j]=bank?[bank.x,bank.y]:spadePoint(),[x,y]=alpine.local(p),eye=alpine.height(p)+p.h
    const z=bank?bank.z:m.footing(i,j,eye-.76)
    if(Math.abs(eye-z)<5&&m.soilAt(i,j)>=.93&&!m.modified(i,j)){
     ctx.save();ctx.strokeStyle=mode==='Dig'?'#ffe7b2':'#8effd2';ctx.lineWidth=dpr*1.6
     ctx.shadowColor='#1e1309';ctx.shadowBlur=3;ctx.beginPath()
     for(let n=0;n<=24;n++){
      const a=n*TAU/24,u=i+.79*Math.cos(a),v=j+.79*Math.sin(a)
      const h=Math.max(m.footing(u,v,eye-.76),m.terrainLevel(u,v))
      const q=pointInView(p,u-x,v-y,h+.05-eye)
      if(q&&Math.abs(h-z)<1.3)(n%6?ctx.lineTo:ctx.moveTo).call(ctx,q[0],q[1])
     }
     ctx.stroke();ctx.restore()
    }
   }
   return
  }
  if(hold&&performance.now()>=hold.next){hold.next=performance.now()+180;apply(hold.dig)}
  aim=shaping()?groundTarget(p):target(p)
  if(aim)shaping()?groundOutline(p,aim):outline(p,aim)
  ctx.save();ctx.fillStyle='#fff';ctx.strokeStyle='#082033a0';ctx.lineWidth=dpr*2;ctx.beginPath()
  ctx.arc(W/2,H/2,2.6*dpr,0,TAU);ctx.stroke();ctx.fill();ctx.restore()
  const item=aim&&!shaping()?m.solidAt(...aim.hit):0
  const under=(names[ids.indexOf(base(item))]||'Ground')+(item>=64?' '+labelOf(item):'')
  const label=shaping()?(aim?names[tool]+' · '+(m.terrainLevel(...aim.hit)).toFixed(1)+' m':'Aim at open ground'):aim?under+' · '+aim.d.toFixed(1)+' m'+(tool===5?' · 5 m blast':''):'Aim closer · 22 m max'
  const status=!memoryOK?'Session only':shared?(pending.length?'Saving…':more?'Syncing…':joined?'Crew saved':'Connecting…'):'Local save'
  if($('targetInfo').textContent!==label)$('targetInfo').textContent=label
  if($('saved').textContent!==status)$('saved').textContent=status
 }
 names.forEach((name,i)=>{
  const b=document.createElement('button')
  const n=i>=12?(i-5)%10:i%6+1
  b.title=name+' ('+n+')';b.dataset.mat=i
  if(i>=12){
   const paths=['M3 30Q18 14 33 30 M18 19V4m-7 7 7-7 7 7','M3 24Q18 39 33 24 M18 4v15m-7-7 7 7 7-7','M2 26Q10 12 18 20T34 14 M4 10H30','M2 26H34M8 6v12m-5-5 5 5 5-5m15-7v12m-5-5 5 5 5-5']
   b.innerHTML='<small>'+n+'</small><svg viewBox="0 0 36 38" aria-hidden="true"><path fill="none" stroke="#8be6ed" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" d="'+paths[i-12]+'"/></svg>'+name
  }else
  b.innerHTML='<small>'+n+'</small><svg viewBox="0 0 36 38" aria-hidden="true"><path fill="'+paints[i]+'" d="M18 1 35 10v18l-17 9-17-9V10z"/><path fill="#fff4" d="M1 10 18 1l17 9-17 9z"/><path fill="#00112255" d="M18 19l17-9v18l-17 9z"/>'+(i===5?'<path fill="#fff1d2" d="M1 16l17 9 17-9v6l-17 9-17-9z"/>':'')+'</svg>'+name
  b.onclick=()=>select(i);$('materials').append(b)
 })
 for(let i=0;i<3;i++)$('toolTabs').children[i].onclick=()=>select(last[i])
 $('smaller').onclick=()=>resize(-1);$('larger').onclick=()=>resize(1);resize(0)
 window.addEventListener('keyup',e=>{if(hold?.key===e.code)hold=null})
 $('terraform').onclick=open;$('dig').onclick=()=>apply(true);$('undoEdit').onclick=undo
 $('applyEdit').onclick=()=>apply(false);$('closeEdit').onclick=close
 window.addEventListener('blur',()=>hold=null)
 window.addEventListener('pointerup',()=>hold=null)
 document.addEventListener('pointerlockchange',()=>hold=null)
 canvas.addEventListener('contextmenu',e=>{if(enabled)e.preventDefault()})
 canvas.addEventListener('wheel',e=>{if(enabled&&e.shiftKey){e.preventDefault();shaping()?resize(-Math.sign(e.deltaY)):select(group*6+(tool+Math.sign(e.deltaY)+6)%6)}},{passive:false})
 // Map redrawing is explicit. Only revisit tiles touched by the existing
 // journal, never scan planetary terrain every frame.
 function soilTiles(fn){
  const seen=new Set()
  for(const [,x,y,,mat] of rendered){
   if(mat<20||mat>32&&mat!==36&&mat!==37)continue
   const r=mat===36?23:mat===32?8:[8,11,15][(mat-20)%3]
   for(let i=(x-r)>>3;i<=(x+r)>>3;i++)for(let j=(y-r)>>3;j<=(y+r)>>3;j++){
    const key=i+','+j
    if(seen.has(key))continue
    seen.add(key);fn(i*8,j*8)
   }
  }
 }
 return {soilTiles,aerial,airPoint,soar,scoop,buildEarth,campEdit,cycle(delta){const n=shaping()?4:6;select(group*6+(tool-group*6+delta+n)%n)},stroke:apply,get explosive(){return tool===5},attach,shipImpact,breakThrough,padClear,landingClear,landingSite,revision:()=>m?.worldRevision(),undo,joinFloor,fragments,world,payload,receive,draw,move,settle,offset,key,close,pointer,active:()=>m?.size()>0||!!(m?.tubeZone&&s.walk&&m.tubeZone(...alpine.local(s))),queued:()=>more||pending.length,get enabled(){return enabled}}
})()
