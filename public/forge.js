// Earth workshop. Every action uses absolute metre cells in the same
// east/north/up frame as the surface renderer.
const forge=(()=>{
 const uuid=()=>crypto.randomUUID().replaceAll('-','')
 let memoryOK=true
 function read(k,def){try{return JSON.parse((globalThis.worldVault||localStorage).getItem('pg10:'+k))??def}catch{return def}}
 function save(k,v){try{(globalThis.worldVault||localStorage).setItem('pg10:'+k,JSON.stringify(v))}catch{memoryOK=false}}
 const author=read('author',uuid());save('author',author)
 let m,shared='',cursor=0,pending=[],log=read('solo',[]),owned=new Set(),rendered=[],more=false
 let dust=[],flash=null,chips
 function seed(){
  const historic=(x,y)=>x===-2200000000&&y>=0&&y<65536
  if(shared||log.some(([,x,y,z,op])=>historic(x,y)||op===234&&Array.isArray(z)&&historic(z[1],z[2])))m.archiveStock?.()
  m.seedVillage();m.seedPark?.()
 }
 function update(){
  if(!m)return
  const removed=new Set(),combined=shared?[...log,...pending]:log
  for(const op of combined)if(op.length===2)removed.add(op[1])
  const list=combined.filter(e=>e.length===5&&!removed.has(e[0]))
  let snapshot=0
  if(rendered.length>list.length||rendered.some((e,i)=>e[0]!==list[i][0])){
   snapshot=m.snapshotFlow?.()||0
   m.resetWorld();seed();rendered=[]
   if(typeof fieldcraft!=='undefined')fieldcraft.clear()
  }
  for(let i=rendered.length;i<list.length;i++){
   const op=list[i]
   if(op[4]>=50&&op[4]<=63||op[4]===232||op[4]===233||op[4]===234||op[4]===235){if(typeof fieldcraft!=='undefined')fieldcraft.replay(op)}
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
  shared=id;cursor=0;more=false;dust=[];flash=null
  owned=new Set(read('mine'+id,[]))
  log=id?[]:read('solo',[])
  pending=id?read('queue'+id,[]):[]
  if(copy){
   // Preserve structural identities when exporting solo builds to a room.
   pending=rendered.map(e=>[[60,61,63,232,233,234,235].includes(e[4])?e[0]:uuid(),e[1],e[2],e[4]===53||e[4]===57?0:e[3],e[4]])
   for(const op of pending)owned.add(op[0])
   save('mine'+id,[...owned]);save('queue'+id,pending)
  }
  s.feet=undefined
  if(shared&&!rendered.length)m.archiveStock?.()
  m.liveFlow?.(0)
  update()
  if(!id&&typeof fieldcraft!=='undefined')fieldcraft.restoreCuts?.()
  m.liveFlow?.(1)
 }
 function attach(module){m=module;chips=new Float32Array(m.memory.buffer,m.chips(),192*6);seed();update()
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
   if(op[4]===234&&op[3][0]===8&&pending.some(a=>a[0]===op[0])&&
      !log.some(a=>a[4]===234&&a[3][0]===8&&a[1]===op[1]&&a[2]===op[2]&&a[3][1]===op[3][1]))
    fieldcraft.collectBrush(op[3][2])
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
 function aerial(){return !!(s.walk&&s.wings&&!s.swim&&s.jump>=2&&!s.body&&!s.climb&&!s.trip)}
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
 // One targeting path for input and the animated shovel reticle.
 function shovelTarget(mode,crafted){
  if(mode==='Cavern'){
   const [u,v]=alpine.local(s),z=s.feet??m.elevation(u,v)
   if(s.wings||s.swim||m.buriedDepth(u,v,z)<6||m.ceiling(u,v,z)>9999)return {error:'Stand underground · 6 m of cover'}
   return {x:Math.round(u+Math.sin(s.yaw)*13),y:Math.round(v+Math.cos(s.yaw)*13),z,op:39,value:Math.round(z*100)}
  }
  const fill=mode==='Fill'||mode==='Raise',level=mode==='Level'
  const [u,v]=alpine.local(s),feet=s.feet??m.elevation(u,v)
  if(aerial()){
   const at=airPoint()
   if(!at)return {error:'Aim at land within 120 m'}
   const [x,y]=at.hit,z=m.terrainLevel(x,y)
   return {x,y,z,op:level?31:mode==='Refill'?37:fill?22:25,value:level?Math.round(m.terrainLevel(u,v)*100):0,wide:true}
  }
  let t=digTarget(fill||level,crafted,false)
  if(t.error)return t
  if(m.soilAt(t.x,t.y)<.93)return {error:'Aim at soil on land'}
  if(m.modified(t.x,t.y)||m.modified(t.x-1,t.y)||m.modified(t.x,t.y-1)||m.modified(t.x-1,t.y-1))return {error:'Foundation here · Aim at open soil'}
  if(level){
   const dz=feet-t.z
   if(t.op===35){
    if(Math.abs(dz)>.8)return {error:'Move closer to the floor to level it'}
    return {...t,op:dz<0?33:35,value:Math.round(feet*100)}
   }
   return {...t,op:29,value:Math.round(feet*100)}
  }
  if(fill&&t.op===32)t.op=38
  return t
 }
 // Explicit site preparation reuses the six-metre Level stroke.
 // Only shallow changes to clear, unbuilt land are eligible here.
 function levelSite(a,b,z){
  const x=Math.round(a),y=Math.round(b),cm=Math.round(z*100)
  if(!m||!s.walk||s.body||s.trip||Math.abs(cm)>400000)return
  for(let j=y-6;j<=y+6;j++)for(let i=x-6;i<=x+6;i++){
   if(Math.hypot(i-x,j-y)>=6)continue
   if(m.modified(i,j))continue // The soil brush preserves authored cells.
   if(m.shaftAt(i,j)||m.soilAt(i,j)<.93||m.waterDepth(i,j)>.025||Math.abs(m.terrainLevel(i,j)-z)>1.5)
    return notify('Protected or steep site · Use shovel Level on open soil')
  }
  if(log.length+pending.length>=8191)return notify('World edit limit reached')
  if(!m.edit(x,y,cm,30))return notify('Already level or obstructed')
  const op=[uuid(),x,y,cm,30]
  rendered.push(op);submit(op)
  fieldcraft.wakeGround?.(x,y,7)
  notify('Soil leveled · Check the preview')
 }
 // Use the same journal, undo and water wake as hand excavation.
 function mineFace(t){
  if(!m||!s.walk||s.body||s.trip||s.climb||t.d>3.5||log.length+pending.length>=8191)return false
  const x=Math.round(t.i),y=Math.round(t.j)
  if(m.modified(Math.floor(t.i),Math.floor(t.j)))return notify('Build protected')
  const surface=t.depth<3&&m.rockCover(x,y)>0&&!m.shaftAt(x,y)&&
   Math.abs(m.elevation(x,y)-t.z)<.7&&m.ceiling(...alpine.local(s),s.feet??m.elevation(...alpine.local(s)))>9999
  const kind=surface?32:33,value=surface?-50:Math.round((t.z-.44)*100)
  if(!m.edit(x,y,value,kind))return notify('Cannot mine here · Aim at open rock')
  const op=[uuid(),x,y,value,kind]
  rendered.push(op);submit(op)
  fieldcraft.wakeGround?.(x,y,3)
  const reward=fieldcraft.awardSample(op,t.id,t.z)
  burst([op[0],t.i-.5,t.j-.5,t.z-.5,32])
  notify(reward||'Rock cut')
  return true
 }
 function workShovel(mode,crafted){
  if(!m||!s.walk||s.body!==0||s.trip||s.climb||!s.wings&&!s.swim&&(s.jump>.12||s.falling))return notify('Land or hover low to shape soil')
  if(log.length+pending.length>=8191)return notify('World edit limit reached')
  const t=shovelTarget(mode,crafted)
  if(t.error)return notify(t.error)
  const {x,y,z,op:kind,value,steps:stair}=t,fill=mode==='Fill'
  const [u,v]=alpine.local(s),feet=s.feet??m.elevation(u,v)
  const harvest=mode==='Dig'&&!t.wide&&[32,33,34].includes(kind)
  const sampleZ=kind===34?z+1.3:z
  const id=harvest?m.surfaceMaterial?.(x,y,sampleZ):0
  const op=[uuid(),x,y,value,kind]
  if(!m.edit(x,y,value,kind))return notify(mode==='Cavern'?'Too little solid cover or excavation full':mode==='Level'?'Already level or obstructed':'Aim at open soil nearby')
  if(s.feet==null&&!s.swim)s.feet=feet
  rendered.push(op);submit(op)
  if(typeof fieldcraft!=='undefined')fieldcraft.wakeGround?.(x,y,t.wide?11:3)
  if(!t.wide)burst([op[0],x-.5,y-.5,z+(kind===34?.55:-.55),32])
  const reward=id&&typeof fieldcraft!=='undefined'&&fieldcraft.awardSample?.(op,id,sampleZ)
  if(kind===39)return notify('Chamber opened · Press 8 twice for the torch sling')
  if(mode==='Level')return notify('Leveled to '+(value/100).toFixed(2)+' m')
  if(t.wide||kind===38)return notify((fill?'Filled':'Dug')+' · '+m.terrainLevel(x,y).toFixed(2)+' m')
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
  else notify(reward?reward+' · '+depth.toFixed(2)+' m deep':depth<.001?'Ground restored':(fill?'Refilled · ':'Dug · ')+depth.toFixed(2)+' m deep')
 }
 function campEdit(x,y,z,material,id=uuid()){
  if(material===50&&rendered.some(op=>op[4]===50&&op[1]===Math.floor(x)&&op[2]===Math.floor(y)))return true
  if(!m||log.length+pending.length>=8191){notify('World edit limit reached');return false}
  const a=Math.floor(x),b=Math.floor(y)
  if((material===53||material===57)&&rendered.some(p=>p[1]===a&&p[2]===b&&(p[4]===53||p[4]===material)))return false
  if(material===234&&z[0]===8&&rendered.some(p=>p[4]===234&&p[3][0]===8&&p[1]===a&&p[2]===b&&p[3][1]===z[1]))return false
  const wake=typeof fieldcraft!=='undefined'&&fieldcraft.prepareWood?.(a,b,z,material)
  submit([id,a,b,material===234||material===235?z:Math.round(z),material])
  if(wake)wake()
  if(!shared&&material===234&&z[0]===8)fieldcraft.collectBrush(z[2])
  if(!shared&&(material===53||material===57))fieldcraft.stumpLog(a+.5,b+.5,material)
  return true
 }
 function undo(impactOnly=false){
  const removing=impactOnly==='remove'
  const op=rendered.findLast(e=>(removing?e[4]===235:e[4]<50||e[4]>=64&&e[4]<232)&&(!shared||owned.has(e[0])))
  if(!op&&removing)return notify('Nothing removed yet')
  if(!op||impactOnly===true&&!(op[4]>=40&&op[4]<=42))return notify('No recent impacts to undo')
  dust=[];flash=null
  if(typeof fieldcraft!=='undefined')fieldcraft.undoSample?.(op[0])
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
 function deck(x,y,floor,limit){
  return typeof fieldcraft==='undefined'?floor:fieldcraft.timberFloor?.(x,y,floor,limit)??floor
 }
 // A cave is an opening in the terrain. Sweep the same column
 // intervals as the terrain mesh, in chart metres even at high latitude.
 function cavity(x,y){
  return !!m?.rockStep&&!m.modified(Math.floor(x),Math.floor(y))&&!m.frameAt?.(x,y)&&(m.tubeZone(x,y)||m.shaftAt(x,y))
 }
 function roofLimit(x,y,z){
  if(typeof fieldcraft==='undefined')return Infinity
  // Start below the head so a fast upward step still sees a thin plank.
  return (fieldcraft.timberCeiling?.(x,y,z)??Infinity)-1.78
 }
 // A saved point from an earlier floor sampler can straddle a wall
 // by a fraction of a metre. Resolve an existing overlap only, within
 // the same gallery. Never attempt this on a rejected destination.
 function recoverFooting(q,x,y,z){
  if(!Number.isFinite(z)||!cavity(x,y)||m.shaftAt(x,y)||!m.tubeZone(x,y)||m.rockStep(x,y,z,.52)<1e6)return false
  for(const r of [.12,.25,.39,.55,.76])for(let i=0;i<8;i++){
   const dx=r*Math.sin(i*Math.PI/4),dy=r*Math.cos(i*Math.PI/4)
   const ground=m.rockStep(x+dx,y+dy,z,.52)
   if(Math.abs(ground-z)>.53||m.rockTop()<Math.max(ground,z)+1.96)continue
   chartMove(q,dx,dy)
   q.feet=ground;q.jump=Math.max(0,z-ground)
   return true
  }
  return false
 }
 function settle(q){
  const [x,y]=alpine.local(q),prev=q.feet??m.elevation(x,y)
  const rock=cavity(x,y)
  let floor=rock?m.rockStep(x,y,prev,.52):m.footing(x,y,prev+.05)
  if(floor>1e6&&Number.isFinite(q.feet)){if(rock)recoverFooting(q,x,y,prev+(q.jump||0));q.jv=Math.min(0,q.jv);return}
  if(floor>1e6||!rock&&m.ceiling(x,y,floor)<floor+1.8)floor=m.elevation(x,y)
  floor=deck(x,y,floor,prev+Math.max(q.jump||0,q.feet==null?.46:.05))
  if(Math.abs(prev-floor)>.0001)q.jump=Math.max(0,(q.jump||0)+prev-floor)
  q.feet=floor
  let clearance=(rock?m.rockTop():m.ceiling(x,y,floor))-floor-(rock?1.95:1.78)
  if(q.jv>0)clearance=Math.min(clearance,roofLimit(x,y,floor+q.jump)-floor)
  if(q.jump>clearance){q.jump=Math.max(0,clearance);q.jv=Math.min(0,q.jv)}
 }
 // Personal flight shares the walking camera, gear and 120 Hz simulation.
 // Preserve world altitude when passing over a wall or a drop. Sweep the
 // whole body through the same voxel columns used for walking and jumping.
 function soar(q,dt,c){
  const terrain=q.body===0
  if(terrain&&!m)return
  const [x,y]=terrain?alpine.local(q):[0,0]
  const f=c.forward||0,r=c.side||0,l=c.lift||0,boost=c.boost
  let z=(terrain?(q.feet??m.elevation(x,y)):0)+q.jump
  const precision=buildPace(q)
  const k=1-Math.exp(-dt*(precision?28:10))
  const pace=(precision||(boost?c.padPower?10.5+14*c.padPower:51:10.5))/Math.max(1,Math.hypot(f,r))
  q.east=mix(q.east,pace*(Math.sin(q.yaw)*f+Math.cos(q.yaw)*r),k)
  q.north=mix(q.north,pace*(Math.cos(q.yaw)*f-Math.sin(q.yaw)*r),k)
  if(l<=0)q.landLatch=false
  if(l>0&&!q.landLatch)q.gliding=false
  const soft=Math.min(1,q.jump/4)
  const rise=q.gliding?-Math.min(16,2+q.jump*1.9):precision?l*precision:l>0?l*(boost?32:8):l<0?l*(2+soft*(boost?25:7)):0
  q.jv=mix(q.jv,rise,k)
  if(precision){
   const scale=Math.max(1,Math.hypot(q.east,q.north,q.gliding?0:q.jv)/precision)
   q.east/=scale;q.north/=scale
   if(!q.gliding)q.jv/=scale
  }
  const wind=terrain&&alpine.gust?.(x,y,q.jump)
  if(wind&&!alpine.belowRock(q)){
   q.east+=k*wind[0];q.north+=k*wind[1];q.jv+=k*wind[2]*.42
  }
  if(Math.abs(q.jv)<.015)q.jv=0
  q.skid=0;q.falling=false;q.dashTime=0
  let a=x,b=y
  const rock=terrain&&cavity(x,y)
  const steps=Math.ceil(Math.max(1,Math.hypot(q.east,q.north)*dt/.21))
  function moveTo(u,v){
   if(!terrain){a=u;b=v;return true}
   const stone=cavity(u,v)
   const floor=stone?m.rockStep(u,v,z,.04):m.footing(u,v,z+.02)
   if(floor>z+.041||(stone?m.rockTop():m.ceiling(u,v,floor))<z+(stone?1.96:1.78))return false
   a=u;b=v
   return true
  }
  for(let i=0;i<steps;i++){
   let dx=q.east*dt/steps,dy=q.north*dt/steps
   if(terrain&&typeof fieldcraft!=='undefined'&&fieldcraft.timberBlock){
    ;[dx,dy]=fieldcraft.timberBlock(q,a,b,dx,dy)
    q.east=dx*steps/dt;q.north=dy*steps/dt
   }
   if(dx&&!moveTo(a+dx,b))q.east=0
   if(dy&&!moveTo(a,b+dy))q.north=0
  }
  chartMove(q,a-x,b-y)
  const stone=terrain&&cavity(a,b)
  const floor=stone?m.rockStep(a,b,z,.04):terrain?m.footing(a,b,z+.02):0
  if(floor>1e6){if(rock)recoverFooting(q,x,y,z);q.jv=0;return}
  q.feet=terrain?deck(a,b,floor,z+.02):0
  let top=stone?m.rockTop()-1.96:terrain?m.ceiling(a,b,q.feet)-1.79:Infinity
  if(terrain&&q.jv>0)top=Math.min(top,roofLimit(a,b,z))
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
   chartMove(q,dx,dy);q.feet=h;return true
  }
  return false
 }
 // Each collision step is shorter than half a cell even at super sprint.
 function move(q,dx,dy){
  let [x,y]=alpine.local(q)
  const rock=cavity(x,y)
  const n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/(rock?.22:.37)))
  const buried=q.feet!=null&&q.feet<m.terrainLevel(x,y)-1
  const cut=(a,b)=>buried||m.frameAt?.(a,b)||m.modified(Math.floor(a),Math.floor(b))||m.tubeZone?.(a,b)||m.shaftAt?.(a,b)
  let near=cut(x,y)||feetOnDeck(x,y)
  function feetOnDeck(a,b){return deck(a,b,-Infinity,(q.feet??m.elevation(a,b))+q.jump+timberStep(q))>-Infinity}
  for(let i=1;!near&&i<=n;i++)near=cut(x+i*dx/n,y+i*dy/n)||feetOnDeck(x+i*dx/n,y+i*dy/n)
  if(!near)return false
  let feet=q.feet,ex=0,ny=0
  function step(u,v){
   let a=x+u,b=y+v
   const modified=cut(a,b),edge=modified||cut(x,y)
   const stone=cavity(a,b)
   const level=feet+q.jump
   const ground=stone?m.rockStep(a,b,level,1.025):m.footing(a,b,level+1.025)
   if(ground>1e6)return false
   const floor=deck(a,b,ground,level+timberStep(q))
   if(edge&&(floor>level+1.03||(stone?m.rockTop():m.ceiling(a,b,floor))<Math.max(floor,level)+(stone?1.89:1.78)))return false
   // Leave head clearance for the curved rock between air samples.
   // Only test the leading edge so a player against a wall can slide out.
   const eye=Math.max(floor,feet+q.jump)+1.65
   if(!stone&&edge&&m.buriedDepth?.(a,b,eye)>.03&&!m.modified(Math.floor(a),Math.floor(b))){
    const i=Math.floor(a),j=Math.floor(b)
    const k=Math.floor(a+Math.sign(u)*.35),l=Math.floor(b+Math.sign(v)*.35)
    const rock=(x,y)=>!m.modified(x,y)&&m.solidAt(x,y,Math.floor(eye))
    if((k!==i&&rock(k,j))||(l!==j&&rock(i,l))||(k!==i&&l!==j&&rock(k,l)))return false
   }
   if(floor!==feet){
    q.jump=Math.max(0,q.jump+feet-floor)
    if(q.jump===0)q.jv=0
   }
   x=a;y=b;feet=floor;ex+=u;ny+=v
   return true
  }
  for(let i=0;i<n;i++){
   if(!step(dx/n,dy/n)){if(dx)step(dx/n,0);if(dy)step(0,dy/n)}
  }
  chartMove(q,ex,ny);q.feet=feet
  return true
 }
 function groundOutline(p,a,col){
  const [x,y]=alpine.local(p),z=alpine.height(p)+p.h,[i,j]=a.hit
  ctx.save();ctx.strokeStyle=col
  ctx.shadowBlur=4;ctx.shadowColor='#062230';ctx.lineWidth=2*dpr
  for(const r of [10,.26]){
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
  if(!m.shipHit(x,y,alpine.height(q)+shipHeight(q),q.yaw,q.levelFlight?0:q.pitch*smooth(.5,10,q.h),.41*q.bank*smooth(0,5,q.h)))return
  const [i,j,z,material]=new Int32Array(m.memory.buffer,m.contactCell(),4)
  const k=q.v>32?42:q.v>10?41:40
  if(log.length+pending.length>=8191){notify('World full · Cannot break more blocks');return}
  const broken=m.edit(i,j,z,k)
  if(!broken)return
  const op=[uuid(),i,j,z,k]
  rendered.push(op);submit(op);burst(op)
  if(typeof fieldcraft!=='undefined')fieldcraft.wakeGround?.(i,j,3)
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
   if(typeof fieldcraft!=='undefined')fieldcraft.wakeGround?.(i,j,4)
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
 function shovelCursor(p,mode,t){
  const dig=mode==='Dig',level=mode==='Level',phase=s.time*1.8%1
  const col=t.error?'#ff927d':level?'#ffe391':dig?'#ffbe88':'#89f8dc'
  if(t.wide)groundOutline(p,{hit:[t.x,t.y]},col)
  else if(!t.error&&t.op!==39){
   const [x,y]=alpine.local(p),z=alpine.height(p)+p.h
   const goal=level?t.value/100:t.op===34?t.z+.25:t.op===33||t.op===35?t.value/100:t.z+t.value/100
   const ring=(height,alpha)=>{
    ctx.save();ctx.strokeStyle=col;ctx.lineWidth=1.6*dpr;ctx.globalAlpha=alpha;ctx.beginPath()
    let started=false
    for(let j=0;j<=40;j++){
     const r=level?1.32:.78,a=j*Math.PI/20
     const pt=pointInView(p,t.x+r*Math.cos(a)-x,t.y+r*Math.sin(a)-y,height-z+.04)
     if(!pt){started=false;continue}
     if(started)ctx.lineTo(pt[0],pt[1]);else ctx.moveTo(pt[0],pt[1])
     started=true
    }
    ctx.stroke();ctx.restore()
   }
   ring(t.z,.46);ring(goal,.8);ring(t.z+(goal-t.z)*phase,1-phase*.65)
  }
  ctx.save();ctx.translate(W/2,H/2);ctx.scale(dpr,dpr)
  ctx.shadowBlur=4;ctx.shadowColor='#061622';ctx.lineWidth=2;ctx.strokeStyle=ctx.fillStyle=col
  ctx.lineCap='round';ctx.beginPath();ctx.arc(0,0,11,0,TAU);ctx.stroke()
  ctx.beginPath()
  if(t.error){ctx.moveTo(-4,-4);ctx.lineTo(4,4);ctx.moveTo(4,-4);ctx.lineTo(-4,4)}
  else if(level){
   for(const sign of [-1,1]){ctx.moveTo(-6,sign*(6-4*phase));ctx.lineTo(6,sign*(6-4*phase))}
  }else{
   const dir=dig?1:-1,k=dir*(8*phase-2)
   ctx.moveTo(-5,k-4*dir);ctx.lineTo(0,k);ctx.lineTo(5,k-4*dir)
  }
  ctx.stroke();ctx.font='bold 12px Inter';ctx.textAlign='center'
  const label=mode==='Cavern'?t.error||'Carve ahead · 70 m across':t.error?'Out of reach':level?'Level · '+(t.value/100).toFixed(2)+' m':t.op===34?t.steps?'Dig step':'Dig passage':mode+' · '+(t.wide?'1.2 m':fieldcraft.goods.spade?'50 cm':'35 cm')
  ctx.fillText(label,0,31);ctx.restore()
 }
 function draw(p){
  if(s.body!==0||s.trip){flash=null;dust=[];return}
  paintEffects(p)
  if(!s.walk||panel||typeof trail==='undefined')return
  const mode=trail.spadeMode
  if(mode)shovelCursor(p,mode,shovelTarget(mode,fieldcraft.goods.spade))
  if(trail.tin)waterLab.drawTin(p)
 }
 // Map redrawing is explicit. Only revisit tiles touched by the existing
 // journal, never scan planetary terrain every frame.
 function soilTiles(fn){
  const seen=new Set()
  for(const [,x,y,,mat] of rendered){
   if(mat<20||mat>32&&mat!==36&&mat!==37&&mat!==38)continue
   const r=mat===36?23:mat===32?8:[8,11,15][(mat-20)%3]
   for(let i=(x-r)>>3;i<=(x+r)>>3;i++)for(let j=(y-r)>>3;j<=(y+r)>>3;j++){
    const key=i+','+j
    if(seen.has(key))continue
    seen.add(key);fn(i*8,j*8)
   }
  }
 }
 return {mineFace,levelSite,soilTiles,aerial,airPoint,soar,workShovel,scoop:(fill,crafted)=>workShovel(fill?'Fill':'Dig',crafted),campEdit,attach,shipImpact,breakThrough,padClear,landingClear,landingSite,revision:()=>m?.worldRevision(),undo,joinFloor,fragments,world,payload,receive,draw,move,settle,offset,active:()=>m?.size()>0||!!(m?.tubeZone&&s.walk&&m.tubeZone(...alpine.local(s))),queued:()=>more||pending.length}
})()
