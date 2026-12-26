// Earth workshop. Every action uses absolute metre cells in the same
// east/north/up frame as the surface renderer.
const forge=(()=>{
 const uuid=()=>crypto.randomUUID().replaceAll('-','')
 let memoryOK=true
 function read(k,def){try{return JSON.parse((globalThis.worldVault||localStorage).getItem('pg10:'+k))??def}catch{return def}}
 function save(k,v){try{if(k==='solo'&&globalThis.worldVault?.setJournal)return worldVault.setJournal(v);(globalThis.worldVault||localStorage).setItem('pg10:'+k,JSON.stringify(v))}catch{memoryOK=false}}
 const author=read('author',uuid());save('author',author)
 const committed=new Set()
 let activityRevision=0
 let m,shared='',cursor=0,pending=[],log=read('solo',[]),owned=new Set(),rendered=[],more=false
 let dust=[],flash=null,chips
 // The world day on which the player's timber was laid. A mark names the first
 // edit of a stretch, and every later edit shares its day until the next mark.
 // Kept beside the journal, so the journal itself reads as it always did.
 const madeKey='perigee.built',monthDays=30
 let today=Math.floor(globalThis.worldVault?.current?.runtime?.garden?.days||0),laid=0
 let made=(()=>{try{return new Map(JSON.parse(globalThis.worldVault?.getItem(madeKey))?.marks)}catch{return new Map()}})()
 const saveMade=()=>globalThis.worldVault?.setItem(madeKey,JSON.stringify({marks:[...made]}))
 // Something that was carried off and put down (238, public/collapse.js). Pages
 // since build 467 lay such an edit; writing it is for a later build, so that
 // nobody's open page meets one it can't read.
 const writesMoves=()=>!!globalThis.keepsMoves,movesKept=()=>writesMoves()||[log,rendered].some(l=>l.some(e=>e[4]===238))
 const isTimber=op=>op[4]===60||op[4]===61||op[4]===63||op[4]>=232&&op[4]<=234
 // What stood before dates were kept counts as new on the day of the update.
 const oldest=log.find(e=>e.length===5)
 if(!made.size&&oldest){made.set(oldest[0],today);saveMade()}
 function mark(ops){
  const op=ops.find(isTimber)
  if(!op)return
  const last=[...made.values()].at(-1)
  if(last!=null&&today-last<monthDays)return
  made.set(op[0],today);saveMade()
 }
 // Undoing the edit that carries a mark hands the mark to the next one.
 function drop(gone){
  const kept=log.filter(e=>!gone.has(e[0]))
  let changed=false
  for(const id of gone)if(made.has(id)){
   const next=log.slice(log.findIndex(e=>e[0]===id)+1).find(e=>!gone.has(e[0]))
   const marks=[...made].flatMap(([k,day])=>k!==id?[[k,day]]:next&&!made.has(next[0])?[[next[0],day]]:[])
   made=new Map(marks);changed=true
  }
  if(changed)saveMade()
  log=kept
 }
 // Never reshape an existing build. Freeze the choice on first load
 // and keep it with the world through later edits, exports and resets.
 const circuit=(()=>{
  const vault=globalThis.worldVault
  if(!vault)return false
  const key='perigee.raceway',saved=vault.getItem(key)
  if(saved!=null)return saved==='1'
  const ok=!log.length&&!vault.current?.water?.some(b=>b?.length)
  vault.setItem(key,ok?'1':'0')
  return ok
 })()
 const raceOn=()=>shared?'9ac7df'.includes(shared[12]):circuit||!!globalThis.fieldSession
 // Worlds made since build 293 let their rivers move over the years.
 const wandering=()=>!shared&&globalThis.worldVault?.getItem('perigee.rivers')==='1'
 function seed(){
  if(globalThis.groundId){
   m.racewayEnabled?.(0);m.worldStreams?.(0);m.riversAge?.(0);globalThis.ponds?.lay(m,{shared,log});scoopPlan=null;return
  }
  m.racewayEnabled?.(+raceOn())
  scoopPlan=null
  // Room keys created by legacy worlds have the UUID v4 marker.
  // Select the same terrain on every client before replaying any edits.
  m.worldStreams?.(shared?+('8abc6def'.includes(shared[12])):+(globalThis.worldVault?.current?.streams===1))
  m.riversAge?.(+wandering())
  // Streams of their own, before the ponds, which keep clear of them.
  globalThis.scenes?.lay(m,{shared,log})
  // After the towns, roads and rivers, which the ponds keep clear of.
  globalThis.ponds?.lay(m,{shared,log})
  const historic=(x,y)=>x===-2200000000&&y>=0&&y<65536
  if(shared||log.some(([,x,y,z,op])=>historic(x,y)||op===234&&Array.isArray(z)&&historic(z[1],z[2])))m.archiveStock?.()
  m.seedVillage();m.seedPark?.()
 }
 // Tokens often encode a timber or lamp identity, not map coordinates.
 // Capture the original location before a change can delete the target.
 const locations=new WeakMap()
 function layRiver([,x,y,[r,top,bottom,...route]]){
  if(!m.drawRiver||route.length>254||route.length%2)return 0
  new Int32Array(m.memory.buffer,m.riverPen(),2+route.length).set([x,y,...route])
  return m.drawRiver(1+route.length/2,r,top,bottom)
 }
 // Dispatch at the same point in the journal as the terrain stamp.
 // Later construction survives reload. Only fresh hits affect live actors.
 function impact(op,live){
  let [token,x,y,r,k]=op
  if(k===8){
   x+=.5;y+=.5
   const dz=r+.5-m.terrainLevel(x,y)
   if(Math.abs(dz)>=5)return
   r=Math.sqrt(25-dz*dz)
  }
  if(!shared)globalThis.atmosphere?.impactSnow?.(m,token,x,y,r,live)
  globalThis.things?.impact(x,y,r,token,live)
 }
 function applyEdit(op,receipt=false,live=false){
  if(!shared&&made.has(op[0]))laid=made.get(op[0])
  if(isTimber(op)&&typeof fieldcraft!=='undefined')fieldcraft.dated?.(shared?0:laid)
  if(op[4]===46&&Array.isArray(op[3]))return m.levelRegion(op[1],op[2],...op[3])
  if(op[4]===48){
   const [radius,date]=Array.isArray(op[3])?op[3]:[op[3],0]
   if(m.edit(op[1],op[2],radius,48))m.fireDate?.(date)
   return
  }
  if(op[4]===47){
   if(m.edit(op[1],op[2],op[3],47)&&clearedOn(op)>=0)m.fireDate?.(clearedOn(op))
   return
  }
  if(blastedOn(op)>=0){
   if(m.edit(...op.slice(1))){blow(op);if(op[4]===44)impact(op,live)}
   return
  }
  if(slipOn(op)>=0)return slip(op)
  if(op[4]===49)return layRiver(op)
  if(op[4]===238)return m.carryTo?.(op[1],op[2],op[3][0],op[3][1]/1000,op[3][2]/1000,op[3][3]/1000,+live)
  if(op[4]>=50&&op[4]<=63||op[4]>=232&&op[4]<=235){
   if(typeof fieldcraft!=='undefined'){
    const at=fieldcraft.editSite?.(op)
    if(at)locations.set(op,at)
    fieldcraft.replay(op,receipt)
   }
  }else if(m.edit(...op.slice(1))&&(op[4]===44||op[4]===8))impact(op,live)
 }
 // All of them, or only the last few.
 function history(last=0){
  return rendered.slice(-last).map(op=>({op,at:locations.get(op),mine:!shared||owned.has(op[0])}))
 }
 function settleChanges(){
  if(globalThis.godMode?.active){godMode.rebase();return}
  if(s.walk&&!s.swim&&s.body===(globalThis.groundId||0)&&m.size())settle(s)
  if(!m.size())s.feet=undefined
 }
 function update(receipts,recent){
  if(!m)return
  const removed=new Set(),combined=shared?[...log,...pending]:log
  for(const op of combined)if(op.length===2)removed.add(op[1])
  const list=combined.filter(e=>e.length===5&&!removed.has(e[0]))
  let snapshot=0
  if(rendered.length>list.length||rendered.some((e,i)=>e[0]!==list[i][0])){
   snapshot=m.snapshotFlow?.()||0
   if(movesKept())m.movesHome?.()
   m.resetWorld();seed();rendered=[]
   globalThis.fieldStation?.restoreBed(m)
   if(typeof fieldcraft!=='undefined')fieldcraft.clear()
  }
  if(!rendered.length)laid=made.size?made.values().next().value:today
  // Only local, outstanding rack operations need inventory receipts.
  for(let i=rendered.length;i<list.length;i++){
   const op=list[i]
   applyEdit(op,op[4]===234&&[21,22].includes(op[3][0])&&
    (receipts?.has(op[0])||pending.includes(op)),!!recent?.has(op[0]))
  }
  if(snapshot)m.restoreFlow(snapshot)
  if(snapshot)globalThis.fieldStation?.resetMeter()
  activityRevision++
  rendered=list
  // Buildings that were already down, or are back up, never fall again here.
  globalThis.civic?.city?.losses?.()
  settleChanges()
 }
 let attached=false
 function restart(){
  if(movesKept())m.movesHome?.()
  m.resetWorld();rendered=[];seed()
  if(typeof fieldcraft!=='undefined')fieldcraft.clear()
 }
 // The same ground again, laid from the start with every edit in place.
 function relay(){
  if(!attached)return
  m.liveFlow?.(0);restart();update()
  if(typeof fieldcraft!=='undefined')fieldcraft.restoreCuts?.()
  m.liveFlow?.(1)
 }
 // Set the world's date. When that moves the rivers, lay every edit again on
 // the new ground, exactly as opening the world on this date would.
 function redate(day){
  today=day
  const bends=m?.riversAge?.(-1)
  if(!bends&&!wandering()){m?.natureDate?.(day);return}
  const [x,y]=alpine.local(s),ground=m.terrainLevel(x,y)
  m.natureDate(day)
  if(m.riversAge(-1)===bends||!attached)return
  const flow=m.snapshotFlow?.()||0,feet=s.feet
  m.liveFlow?.(0)
  restart();update()
  if(typeof fieldcraft!=='undefined')fieldcraft.restoreCuts?.()
  if(flow)m.restoreFlow(flow)
  m.liveFlow?.(1)
  // Whoever stands on a moved bank rises or sinks with it.
  if(feet!=null)s.feet=feet+m.terrainLevel(x,y)-ground
 }
 function world(id,copy=false){
  globalThis.worldEvents?.stop();globalThis.worldEvents?.forget?.();globalThis.wildfire?.douse();globalThis.slides?.stop()
  grade.choose(0);mapGrade.choose(0)
  warnedFlow=false;beamEdits.clear();drill=null
  m?.clearFlood?.()
  if(typeof fieldcraft!=='undefined')fieldcraft.travel(id)
  committed.clear()
  if(id)m.natureDate?.(0)
  globalThis.collapse?.clear()
  shared=id;cursor=0;more=false;dust=[];flash=null
  owned=new Set(read('mine'+id,[]))
  log=id?[]:read('solo',[])
  pending=id?read('queue'+id,[]):[]
  if(copy){
   // Preserve structural identities when exporting solo builds to a room.
   pending=rendered.filter(e=>e[4]<44||e[4]>49&&e[4]!==236&&e[4]!==237&&e[4]!==238).map(e=>[[60,61,63,232,233,234,235].includes(e[4])?e[0]:uuid(),e[1],e[2],e[4]===53||e[4]===57?0:e[3],e[4]])
   for(const op of pending)owned.add(op[0])
   save('mine'+id,[...owned]);save('queue'+id,pending)
  }
  s.feet=undefined
  const version=shared?+('8abc6def'.includes(shared[12])):+(globalThis.worldVault?.current?.streams===1)
  const strewn=rendered.some(e=>e[4]===238)
  if(globalThis.civic?.sync(shared)||strewn||m.worldStreams&&m.worldStreams(-1)!==version||m.racewayEnabled&&m.racewayEnabled(-1)!==+raceOn()||!wandering()&&m.riversAge?.(-1)||globalThis.ponds?.lay(m,{shared,log}))restart()
  if(shared&&!rendered.length)m.archiveStock?.()
  m.liveFlow?.(0)
  update()
  if(!id&&typeof fieldcraft!=='undefined')fieldcraft.restoreCuts?.()
  m.liveFlow?.(1)
 }
 function attach(module){m=module;if(!globalThis.groundId)globalThis.civic?.install(m,log);chips=new Float64Array(m.memory.buffer,m.chips(),192*6);seed();update()
  if(!shared&&typeof fieldcraft!=='undefined')fieldcraft.restoreCuts?.()
  attached=true
 }
 function resetExperiment(){
  // A station adds unjournaled bed cuts. Discard them even if there
  // were no user edits to trigger the ordinary journal reconciliation.
  drill=null;m.resetWorld();rendered=[];fieldcraft.clear();seed();world('')
 }
 function payload(most=24){return {after:cursor,author,edits:pending.slice(0,most)}}
 // The room cannot store this edit. Take it back here too, or this world
 // would differ from everyone else's and the queue behind it would never go.
 function refuse(id){
  if(!pending.some(e=>e[0]===id))return
  pending=pending.filter(e=>e[0]!==id&&e[1]!==id)
  save('queue'+shared,pending);update()
  notify('The shared world can’t keep that change')
 }
 function receive(data){
  if(!data.edits)return
  // Another player's edit may lay the ground anew, without a cut that isn't saved yet.
  drillSave()
  more=data.edits.length===512
  if(!data.edits.length&&!data.reject.length)return
  const ack=new Set(data.reject),recent=new Set()
  const transfers=pending.filter(p=>p[4]===234&&[21,22].includes(p[3][0]))
  for(const op of data.edits){
   ack.add(op[0])
   if(committed.has(op[0]))continue
   committed.add(op[0])
   // Two clients can swing in the same frame. Only the earliest
   // accepted cut of each half earns a drop. Never reward a replay.
   if((op[4]===53||op[4]===57)&&op[3]===1&&pending.some(p=>p[0]===op[0])&&
      !log.some(p=>p[1]===op[1]&&p[2]===op[2]&&(p[4]===op[4]||p[4]===53)))
    fieldcraft.stumpLog(op[1]+.5,op[2]+.5,op[4])
   if(op[4]===62&&pending.some(a=>a[0]===op[0])&&!log.some(a=>a[4]===62&&a[1]===op[1]&&a[2]===op[2]&&a[3]>=Math.min(4,op[3])))
    fieldcraft.rewardWood(op[1],op[2],op[3])
   if(op[4]===234&&op[3][0]===8&&pending.some(a=>a[0]===op[0])&&
      !log.some(a=>a[4]===234&&a[3][0]===8&&a[1]===op[1]&&a[2]===op[2]&&a[3][1]===op[3][1]))
    fieldcraft.collectSite(op)
   if(op[4]===232&&op[3]<=0&&pending.some(a=>a[0]===op[0])&&!log.some(a=>a[4]===232&&a[1]===op[1]&&a[2]===op[2]))
    fieldcraft.collectPiece(op[1],op[2],op[3])
   log.push(op)
   if(m&&(op[4]===8||op[4]>=40&&op[4]<50)&&data.recent?.includes(op[0])&&!owned.has(op[0])&&!more&&s.body===(globalThis.groundId||0)){burst(op);recent.add(op[0])}
  }
  if(data.reject.length)notify('Edit declined · Check room permissions')
  cursor=data.cursor;pending=pending.filter(e=>!ack.has(e[0]))
  // An older room may need the city on its other site. Replay the journal there.
  if(globalThis.civic?.heed?.(shared,data.edits.slice(0,data.early||0),data.edits.slice(0,data.prior||0),data.edits.slice(0,data.before||0))){
   civic.sync(shared);restart();s.feet=undefined
  }
  save('queue'+shared,pending);update(new Set(transfers.map(op=>op[0])),recent)
  for(const op of transfers)if(ack.has(op[0]))fieldcraft.rackAck(op)
 }
 function submit(op){
  activityRevision++
  if(shared){
   owned.add(op[0]);pending.push(op)
   save('mine'+shared,[...owned]);save('queue'+shared,pending)
  }else{
   mark([op]);log.push(op);save('solo',log)
  }
  // A new action is always at the end. Only reconciliation and undo
  // need to check the older prefix. Ground tools already applied theirs.
  if(op.length===2)return update()
  // A fresh destructive edit counts once, never during replay or undo.
  if(globalThis.marketTrip?.active){
   const k=op[4]
   const damage=k===8||k===50||k===61?1:k===39||k===44||k===48?12:0
   if(damage)marketTrip.incident('damage',damage)
  }
  if(rendered.at(-1)!==op){applyEdit(op,true,true);rendered.push(op)}
  else if(op[4]===44||op[4]===8)impact(op,true)
  if(op[4]===236||op[4]===44||op[4]===8)globalThis.collapse?.notice()
  // The hand hoe never moves the floor, even when working underfoot.
  if(op[4]!==19||op[3]!==-51200001)settleChanges()
 }
 function enter(ops){
  activityRevision++
  if(shared){
   for(const op of ops)owned.add(op[0])
   pending.push(...ops)
   save('mine'+shared,[...owned]);save('queue'+shared,pending)
  }else{
   mark(ops);log.push(...ops);save('solo',log)
  }
 }
 // Save and settle once for a group, never once per object.
 function submitAll(ops){
  enter(ops)
  if(ops[0].length===2)return update()
  for(const op of ops){applyEdit(op,true,true);rendered.push(op)}
  settleChanges()
 }
 // A shared build is a run of ordinary edits whose identities end alike.
 const builtBy=(e,stroke)=>e.length===5&&e[4]===234&&e[0].slice(16)===stroke&&(!shared||owned.has(e[0]))
 function takeBack(stroke){
  const ops=rendered.filter(e=>builtBy(e,stroke))
  if(!ops.length)return false
  fieldcraft.prepareImpact?.()
  if(shared)submitAll(ops.map(e=>[uuid(),e[0]]))
  else{drop(new Set(ops.map(e=>e[0])));save('solo',log);update()}
  return true
 }
 // Aim in camera space. Project the shoulder onto the eye plane so a
 // chase boom follows the reticle without extending the tool's reach.
 function shovelRay(){
  const [x,y]=alpine.local(s),pitch=s.tilt||0
  // A pickaxe lands a fifth of a second after the press. On a slow screen
  // it must still land where the outline was, not beside it.
  const camera=shovelCamera?.actor===s&&Math.abs(s.time-shovelCamera.time)<(shovelCamera.pick?.6:.18)?shovelCamera:null
  const current=camera&&camera.yaw===s.yaw&&camera.pitch===pitch
  const [u,v,w]=current?camera.direction:[Math.sin(s.yaw)*Math.cos(pitch),Math.cos(s.yaw)*Math.cos(pitch),-Math.sin(pitch)]
  const eye=(s.feet??m.elevation(x,y))+(current?camera.height:1.72+(s.jump||0)-(s.crouch||0))
  const off=(camera?.lens||(camera?.third??s.third))&&camera?.offset
  const along=off?off[0]*u+off[1]*v+off[2]*w:0
  const ox=off?x+off[0]-along*u:x,oy=off?y+off[1]-along*v:y,oz=off?eye+off[2]-along*w:eye
  return {u,v,w,ox,oy,oz,drawn:current&&camera.revision===m.worldRevision()}
 }
 function sightReach(){
  const {oz,u,v,w}=shovelRay()
  return m.toolReach(oz,u,v,w)
 }
 // Keep the fractional intersection for the guide and debris. Round only
 // the final address of the existing metre-node terrain journal. At a
 // steep lip the closest surface node can differ from the closest XY.
 // Brush size controls the stamp, never its range. The old hand-tool
 // cutoff made the same crosshair lose ground on switching laser modes.
 // A river, lake or sea that a fill has buried is ordinary soil to dig.
 const buried=(x,y)=>m.waterBed?.(x,y)===1
 const firm=(x,y)=>m.soilAt(x,y)>=.93||buried(x,y)
 function soilVertex(x,y,h,height){
  let hit=null,best=Infinity
  for(let i=Math.floor(x);i<=Math.ceil(x);i++)for(let j=Math.floor(y);j<=Math.ceil(y);j++){
   const d=(x-i)**2+(y-j)**2
   if(d>1||d>=best||!firm(i,j)||m.modified(i,j)||m.modified(i-1,j)||m.modified(i,j-1)||m.modified(i-1,j-1))continue
   const score=d+Math.min(.9,(height(i,j)-h)**2)
   if(score<best){best=score;hit=[i,j]}
  }
  return hit
 }
 function soilHit({survey=false,bed=false,reach=sightReach(),feedback}={}){
  const blocked=()=>{feedback?.('Build protected · Aim at open soil');return null}
  const {u,v,w,ox,oy,oz,drawn}=shovelRay()
  const height=survey?(x,y)=>m.terrainLevel(x,y):bed?(x,y)=>m.elevation(x,y):drawn?(x,y)=>m.drawHeight(x,y):(x,y)=>m.terrainLevel(x,y)
  let lo=0
  while(lo<reach){
   // Walk in sub-cell increments. The outer terrain rings double their
   // spacing as they recede, so a sky miss costs logarithmic work.
   const stride=lo<5 ? .125 : Math.max(.5,lo/144)
   let hi=Math.min(reach,lo+stride)
   const a=ox+u*hi,b=oy+v*hi,z=oz+w*hi
   if(m.modified(Math.floor(a),Math.floor(b))&&m.solidAt(Math.floor(a),Math.floor(b),Math.floor(z)))return blocked()
   const ground=height(a,b)
   if(z>ground){lo=hi;continue}
   for(let n=0;n<18&&hi-lo>.0001;n++){
    const mid=(lo+hi)*.5
    if(oz+w*mid>height(ox+u*mid,oy+v*mid))lo=mid
    else hi=mid
   }
   const x=ox+u*hi,y=oy+v*hi,h=oz+w*hi
   if(survey)return [x,y]
   // Never slide a hit off a protected structure onto unrelated ground.
   if(m.modified(Math.floor(x),Math.floor(y)))return blocked()
   const hit=soilVertex(x,y,h,height)
   if(!hit)feedback?.(!firm(x,y)?'Aim at solid ground':'Foundation here · Aim at open soil')
   return hit?{hit,d:hi,face:[x,y,h],height}:null
  }
  return null
 }
 function bankTarget(){
  let error='Aim at the bank'
  const t=soilHit({bed:true,feedback:reason=>error=reason})
  if(!t)return {error}
  const [x,y]=t.hit
  return {...t,x,y,z:m.elevation(x,y)}
 }
 // The surface target is often many metres above the swimmer. Find
 // the bed in the occupied air interval, even in a newly cut channel.
 function swimmingBelow(){
  if(!s.swim||!Number.isFinite(s.feet))return false
  const [x,y]=alpine.local(s)
  return m.ceiling(x,y,s.feet)<9999||m.caveWater?.(x,y,s.feet)>-1e6
 }
 // Trace the same metre columns as the rendered cave. Choose the corner
 // of the 2x2 stamp inside the hit cell, even on a diagonal or a sliver.
 function rockProbe(ox,oy,oz,u,v,w,reach){
  const face=m.digFace?.(ox,oy,oz,u,v,w,reach)
  return face?new Float64Array(m.memory.buffer,face,13):null
 }
 function rockTarget(feet,crafted,reach=4.55,visibleOnly=false,hand=false){
  const {ox,oy,oz,u,v,w}=shovelRay()
  // The drawn rim may protrude into an empty column. Use its owning
  // cell for the stamp, but leave the impact on the visible triangle.
  // The analytic ray also works between a cut and the next mesh bake.
  const face=rockProbe(ox,oy,oz,u,v,w,reach)
  // A player on dry land can still be looking into an excavation.
  // Leave the uncut hillside around its rim to the surface brush.
  if(visibleOnly&&(!face||face[7]>0&&!m.shaftAt(face[3]+.5,face[4]+.5)))return null
  if(visibleOnly&&face[8]>4.55&&soilHit({reach:face[8]-.75}))return null
  const ptr=!face&&m.digRay(ox,oy,oz,u,v,w,reach)
  if(!face&&!ptr)return {error:'Move closer to the rock'}
  return rockStamp(face||new Float64Array(m.memory.buffer,ptr,9),feet,crafted,hand,w)
 }
 function rockStamp(hit,feet,crafted,hand,w,beam=''){
  const face=hit.length===13
  let [a,b,impact,i,j,nx,ny,nz,d,h=impact]=hit
  // Rounded corners let a floor or roof face stand almost upright at the
  // end of a bore. Judge it by the wall that the player sees, and cut the
  // solid column behind it instead of a slot in the floor or roof.
  if(face&&nz&&Math.abs(hit[12])<.6){
   const east=Math.abs(hit[10])>Math.abs(hit[11]),u=east?Math.sign(hit[10]):0,v=east?0:Math.sign(hit[11])
   const behind=m.digVolume(i-u+1,j-v+1,Math.round((impact-.1)*100),33)
   const cells=new Int32Array(m.memory.buffer,m.digSlices(),behind*4)
   for(let k=0;k<behind*4;k+=4)if(cells[k]===i-u&&cells[k+1]===j-v&&!m.modified(i-u,j-v)){
    i-=u;j-=v;nx=u;ny=v;nz=0;h=impact;break
   }
  }
  if(m.modified(i,j))return {error:'Build protected'}
  let x=i+Number(nx<0||!nx&&a-i>=.5),y=j+Number(ny<0||!ny&&b-j>=.5)
  const close=hand&&d<=4.55
  const floor=nz>0,roof=nz<0,steps=close&&!floor&&!roof&&w>.12&&h>feet+.56&&h<feet+3.1
  // Keep the shaft centred under both boots when this same floor face
  // belongs to the shaft. Never move a hit off a thin wall or a ledge.
  if(floor&&s.tilt>=1&&!s.swim&&close){
   const [rx,ry]=alpine.local(s).map(Math.round)
   if(i>=rx-1&&i<=rx&&j>=ry-1&&j<=ry){x=rx;y=ry}
  }
  const op=floor||roof?33:34
  // A passage stamp is 2.65 m tall. Centre a laser cut on the ray
  // within its owning span, independent of the shooter's foot height.
  const z=floor?h-(crafted?.50:.35):roof?h-.12:beam?h-1.325:steps?feet+.52:Math.min(h-.12,Math.max(feet,h-2.4))
  // The foot of a bank slopes up inside the cell in front of the wall. From
  // eye level that cell looks open, yet it would leave a sill across the hole.
  if(op===34&&(!beam||boreWidth(beam)===2)&&!m.shaftAt(i+nx,j+ny)&&!m.modified(i+nx,j+ny)){
   const sill=m.elevation(i+nx+.5,j+ny+.5)
   // In a cave this is the hill overhead, far above the aim.
   if(sill>z+.53&&sill<=h){x+=nx;y+=ny}
  }
  let value=Math.round(z*100)
  if(beam&&value>=-1500000&&value<=900000){
   // An odd width is centred on the cell, an even one on its corner.
   const wide=boreWidth(beam)
   if(wide%2){x=i;y=j}
   // A drill takes one metre off the face at a time, however wide it is.
   if(beam==='drill'&&op===34){
    const back=n=>n>0?Math.floor(wide/2):1-Math.ceil(wide/2)
    if(nx)x=i+back(nx)
    if(ny)y=j+back(ny)
   }
   value=sizeTag(wide,value)
  }
  const n=m.digVolume(x,y,value,op)
  // A neighbouring column can be cut even when the actual target is
  // protected. Never report such a miss as a successful pillar cut.
  const cells=new Int32Array(m.memory.buffer,m.digSlices(),n*4)
  let owner=false
  for(let k=0;k<n*4;k+=4)if(cells[k]===i&&cells[k+1]===j){owner=true;break}
  // A natural hollow behind an uncut bank is not drawn until it is opened,
  // so the bank still shows a wall there. Let the stroke break through it.
  if(!owner&&(!firm(i+.5,j+.5)||m.shaftAt(i,j)))return {error:'Protected or empty rock'}
  const len=Math.hypot(nx,ny,nz)
  return {x,y,z:floor?h:z,value,op,steps,roof,d,face:[a,b,impact],
   normal:face?Array.from(hit.subarray(10,13)):[nx/len,ny/len,nz/len]}
 }
 function digTarget(fill,crafted,steps){
  const submerged=swimmingBelow()
  if((s.wings||s.swim)&&!submerged&&(!Number.isFinite(s.feet)||m.ceiling(...alpine.local(s),s.feet)>=9999)){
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
  let x,y
  const below=m.ceiling(u,v,feet)<9999,deep=below||m.shaftAt(u,v)||m.rockCover(u,v)<=0
  if(!fill&&m.digRay&&(deep||submerged)){
   const hit=rockTarget(feet,crafted,sightReach(),false,true)
   // At the top of a stairway the eye can clear the rim before the feet.
   // Only a sky miss may fall through to the existing tread below it.
   if(!deep||s.tilt>=-.12||hit.error!=='Move closer to the rock')return hit
  }
  // At depth a horizontal stroke cuts a two-metre-wide walking passage.
  // Find its first solid wall, never a remote surface above the player.
  // A slight upward aim in a shaft cuts a tread. Steps also works
  // at level gaze, so you can keep the same heading as you walk out.
  steps=steps||(!fill&&s.tilt<-.12&&(deep||m.soilChange(u,v)<-.45))
  const down=s.tilt>=1
  if(steps||!fill&&!down&&deep){
   const {ox,oy,oz}=shovelRay(),dx=Math.sin(s.yaw),dy=Math.cos(s.yaw)
   const slope=Math.tan(s.tilt)
   let floor=feet
   for(let d=.125;d<=3.5;d+=.125){
    let a=ox+dx*d,b=oy+dy*d
    const h=m.footing(a,b,floor+.6)
    if(h<=floor+.6&&m.ceiling(a,b,h)>Math.max(floor,h)+1.8){
     // The first surface wins. At a downward angle the same ray can
     // hit the floor in a wide passage and the wall in a narrow shaft.
     if(!steps&&oz-d*slope<=h)break
     if(steps){
      if(h<floor-.72)return {error:'Gap ahead · Face a solid wall'}
      floor=h
     }
     continue
    }
    // Refine the boundary, including when looking diagonally across
    // a cut. A rotating camera must not step through eighth-metre jumps.
    const open=(i,j)=>m.footing(i,j,floor+.6)<=floor+.6&&m.ceiling(i,j,floor)>floor+1.8?1:0
    let lo=d-.125,hi=d
    for(let n=0;n<10;n++){
     const mid=(lo+hi)*.5
     if(open(ox+dx*mid,oy+dy*mid))lo=mid
     else hi=mid
    }
    if(!steps&&oz-hi*slope<=floor)break
    a=ox+dx*hi;b=oy+dy*hi
    x=Math.floor(a)+(dx>0?1:0);y=Math.floor(b)+(dy>0?1:0)
    if(Math.abs(dx)<.35)x=Math.round(a)
    if(Math.abs(dy)<.35)y=Math.round(b)
    const z=steps?floor+.52:feet
    // Find the exposed face where the tunnel first meets solid rock.
    let east=0,north=0
    for(let k=0;k<16;k++){
     const theta=(k+.5)*Math.PI/8,ex=Math.cos(theta),ny=Math.sin(theta)
     if(open(a+.24*ex,b+.24*ny)){east+=ex;north+=ny}
    }
    const length=Math.hypot(east,north)
    const normal=length>.001?[east/length,north/length,0]:[-dx,-dy,0]
    const face=[a,b,Math.max(floor+.1,Math.min(floor+2.55,oz-hi*slope))]
    return {x,y,z,op:34,value:Math.round(z*100),steps,face,normal}
   }
   if(steps||slope<=0)return {error:steps?'Walk forward to the next wall':'Aim at a nearby wall or look down'}
  }
  // In a shaft the floor belongs to this storey, never the skin above.
  // Hold the full two-metre shaft under the boots for repeated vertical cuts.
  let target
  if(deep||submerged){
   const {ox,oy,oz,u:dx,v:dy,w}=shovelRay()
   if(w>=0)return {error:'Look down to reach the floor'}
   const floor=(a,b)=>m.footing(a,b,feet+.75)
   let lo=0,hi=.125
   const heightAt=d=>floor(ox+d*dx,oy+d*dy)
   while(oz+hi*w>heightAt(hi)){
    if(hi>=4.55)return {error:submerged?'Dive closer to the bed':'Look down to reach the floor'}
    lo=hi;hi=Math.min(4.55,hi+.125)
   }
   for(let n=0;n<10;n++){
    const mid=(lo+hi)*.5
    if(oz+mid*w>heightAt(mid))lo=mid
    else hi=mid
   }
   const a=ox+hi*dx,b=oy+hi*dy
   target={face:[a,b,floor(a,b)],height:floor}
   x=Math.round(down&&!submerged?u:a);y=Math.round(down&&!submerged?v:b)
  }else{
   let error='Aim at exposed ground'
   target=soilHit({feedback:reason=>error=reason})
   if(!target)return {error}
   ;[x,y]=target.hit
   if(down&&Math.hypot(target.face[0]-u,target.face[1]-v)<.75){
    x=Math.round(u);y=Math.round(v)
   }
  }
  const z=down&&!submerged&&(deep||m.shaftAt(x,y))?feet:m.footing(x,y,feet+.75)
  if(submerged&&Math.abs(feet+1.72-z)>4.55)return {error:'Dive closer to the bed'}
  const cm=(fill?1:-1)*(crafted?50:35)
  const shaft=m.shaftAt(x,y)
  if((deep||submerged)&&!down&&Math.abs(feet-target.face[2])>2.55&&!(fill&&m.rockCover(x,y)<=0))return {error:'Out of reach · Aim closer'}
  if(shaft||below||!fill&&(m.rockCover(x,y)<=0||m.soilChange(x,y)<=-2.999)){
   if(!fill&&!down&&Math.abs(feet-z)>1.5)return {error:'Look down to deepen this shaft'}
   return {...target,x,y,z,op:fill?35:33,value:Math.round(z*100)+cm}
  }
  return {...target,x,y,z,op:32,value:cm}
 }
 // The first two metres keep the narrow bank tool for opening small pools.
 // Both the reticle and the journal stroke use the pilot's exact sightline.
 function aerial(){
  if(!s.walk||!s.wings||s.swim||s.jump<2||(s.body||0)!==(globalThis.groundId||0)||s.climb||s.trip)return false
  return !Number.isFinite(s.feet)||m.ceiling(...alpine.local(s),s.feet)>=9999
 }
 // The first three sizes use metre-scale journals. Larger surface
 // stamps share the regional journal, cache invalidation and undo path.
 // Each step is about a fifth larger than the last, in tidy numbers.
 const sizeSteps=[1,2,3,4,5,6,7,8]
 for(let k=10;k<1e7;k*=10)for(const n of [1,1.2,1.5,1.8,2,2.5,3,3.5,4,5,6,7,8])sizeSteps.push(Math.round(k*n))
 const radii=sizeSteps.filter(r=>r<=12000)
 const fineSteps=radii.filter(r=>r<=10)
 // Every tool shares one radius, so switching tools never resizes the
 // brush. A tool that cannot do it uses its closest size and leaves the
 // shared one alone. Clear also has One, a single object, below 1 m. It
 // starts there and stays until a size is chosen in any tool.
 let radius=3,single=true,shovelCamera
 // Bores and trenches are whole metres wide, so they also take halves.
 const halves={dig:[.5,1.5],drill:[.5,1.5,2.5],trench:[.5,1.5,2.5]}
 function sizes(kind){
  if(kind==='clear')return [0,...shared?fineSteps:radii]
  const top=kind==='drill'?5:!shared?12000:kind==='trench'?5:10
  return [...halves[kind]||[],...radii].filter(r=>r<=top).sort((a,b)=>a-b)
 }
 function sizeOf(kind){
  if(kind==='clear'&&single)return 0
  return sizes(kind).filter(Boolean).reduce((a,b)=>Math.abs(b-radius)<=Math.abs(a-radius)?b:a)
 }
 function resize(direction,kind){
  const list=sizes(kind),i=list.indexOf(sizeOf(kind)),next=list[Math.max(0,Math.min(list.length-1,i+Math.sign(direction)))]
  if(next===list[i])return
  single=!next
  if(next)radius=next
 }
 // Saved strokes name their size by its place in this list, which must
 // match laserWidth in source/strata.h. Only ever add to the end.
 const savedSizes=[1,2,3,6,10,4,5,7,8,9]
 const sizeTag=(r,cm)=>2500000+savedSizes.indexOf(r)*3000000+cm
 const taggedSize=z=>z>=1000000?savedSizes[Math.floor((z-1000000)/3000000)]:0
 // Metre-scale Fill, Dig and Level. The 3, 6 and 10 m strokes keep their
 // original operations. Other sizes tag the height slot. At 1 m only one
 // metre node changes, joined to the untouched banks on either side.
 function brushOp(kind,r,cm=0){
  const tier=[3,6,10].indexOf(r),op={fill:20,dig:23,level:29}[kind]
  return tier>=0?{op:op+tier,value:cm}:{op,value:kind==='level'?sizeTag(r,cm):-100000-r}
 }
 // The width of a bore or trench, or the radius of a brush.
 function strokeSize([,,,z,k]){
  return k===20||k===23?z< -100000&&z> -100010?-100000-z:3:k>20&&k<=31?k===29&&taggedSize(z)||[3,6,10][(k-20)%3]:taggedSize(z)||2
 }
 // The first successful stroke fixes an absolute floor until the player
 // changes depth or leaves Trench. Persist the grade in every journal dab.
 const trench={
  depths:[.5,1,2,3,5,10],index:2,cm:null,
  get label(){return this.cm==null?'Depth '+this.depths[this.index]+' m':'Floor '+(this.cm/100).toFixed(2)+' m'},
  choose(){this.index=(this.index+1)%this.depths.length;this.cm=null},
  reset(){this.cm=null}
 }
 const boreWidth=kind=>Math.min(10,2*sizeOf(kind))
 function surfaceBeam(at,x,y,kind){
  // Ground moves in whole metre nodes.
  const r=Math.max(1,Math.min(10,Math.round(sizeOf(kind))))
  return {...at,x,y,z:m.terrainLevel(x,y),...brushOp(kind==='fill'?'fill':'dig',r),wide:true,radius:r,distance:at.d}
 }
 function airPoint(){
  return soilHit()
 }
 let warnedFlow=false
 // One targeting path for input and the animated shovel reticle.
 // A reference pick is read-only. Snapshot centimetres once so the next
 // pass cannot follow a moving waterline or change on save replay.
 function reference(auto){
  const names=[auto,'Sea level','Pick water','Pick ground','Dry bank']
  const order=[0,4,2,3,1]
  let mode=0,cm=null
  return {
   get mode(){return mode},get cm(){return cm},get picking(){return mode>=2&&cm==null},
   get label(){return mode===4?(cm==null?'Sample river':'Bank +5 cm · '+(cm/100).toFixed(2)+' m'):mode>=2&&cm!=null?names[mode].slice(5)+' · '+(cm/100).toFixed(2)+' m':names[mode]},
   choose(i=order[(order.indexOf(mode)+1)%order.length]){mode=i;cm=i===1?0:null},
   pick(x,y){
    const wet=m.waterDepth(x,y)>.01
    if((mode===2||mode===4)&&!wet)return 'Aim at water to sample it'
    if(mode===3&&wet)return 'Aim at dry ground'
    // Sample the actual local free surface (including impoundments).
    // Round up for a dry shelf. Freeze the grade for the entire pass.
    const height=m.terrainLevel(x,y)*100
    const n=mode===4?Math.ceil(height)+5:Math.round(height)
    if(!Number.isInteger(n)||Math.abs(n)>1500000)return 'Outside leveling range'
    cm=n
    return mode===4?'Bank locked · +5 cm · Paint the shore':'Locked · '+(n/100).toFixed(2)+' m · Aim where you want to level'
   }
  }
 }
 const grade=reference('Underfoot'),mapGrade=reference('At cursor')
 function shovelTarget(mode,crafted){
  if(mode==='Cavern'){
   const [u,v]=alpine.local(s),z=s.feet??m.elevation(u,v)
   if(s.wings||s.swim||m.buriedDepth(u,v,z)<6||m.ceiling(u,v,z)>9999)return {error:'Stand underground · 6 m of cover'}
   return {x:Math.round(u+Math.sin(s.yaw)*13),y:Math.round(v+Math.cos(s.yaw)*13),z,op:39,value:Math.round(z*100)}
  }
  const fill=mode==='Fill'||mode==='Raise',level=mode==='Level',size=sizeOf('brush')
  const [u,v]=alpine.local(s),feet=s.feet??m.elevation(u,v)
  if(size<=10&&mode==='Dig'&&m.digFace&&m.ceiling(u,v,feet)>=9999&&!m.shaftAt(u,v)&&!swimmingBelow()){
   const wall=rockTarget(feet,crafted,sightReach(),true,true)
   if(wall)return wall
  }
  if(level&&grade.picking)return {picking:true,error:(grade.mode===3?'Aim at land':'Aim at water')+' · Tap to sample'}
  if(level&&grade.cm!=null&&Math.abs(grade.cm)>400000)return {error:'Out of tool range · Use map Level'}
  if(aerial()||level&&size>10){
   let error='Aim at open land'
   const at=soilHit({feedback:reason=>error=reason})
   if(!at)return {error}
   const [x,y]=at.hit,z=m.terrainLevel(x,y)
   if(size>10&&mode!=='Refill')return {...at,x,y,z,op:level?46:fill?45:44,regional:true,wide:true,radius:size,
    cm:level?grade.cm??Math.round(m.terrainLevel(u,v)*100):null,distance:at.d}
   if(mode==='Refill')return {...at,x,y,z,op:37,value:0,wide:true,radius:10,distance:at.d}
   const cm=level?grade.cm??Math.round(m.terrainLevel(u,v)*100):0
   return {...at,x,y,z,cm,...brushOp(level?'level':fill?'fill':'dig',size,cm),wide:true,radius:size,distance:at.d}
  }
  let t=digTarget(fill||level,crafted,false)
  if(t.error)return t
  if(!firm(t.x,t.y))return {error:'Aim at soil on land'}
  if(m.modified(t.x,t.y)||m.modified(t.x-1,t.y)||m.modified(t.x,t.y-1)||m.modified(t.x-1,t.y-1))return {error:'Foundation here · Aim at open soil'}
  if(level){
   const target=grade.cm??Math.round(feet*100),dz=target/100-t.z
   if(t.op===35){
    if(Math.abs(dz)>.8)return {error:'Move closer to the floor to level it'}
    return {...t,op:dz<0?33:35,value:target}
   }
   return {...t,cm:target,...brushOp('level',size,target),wide:true,radius:size,distance:t.distance??Math.hypot(t.x-u,t.y-v)}
  }
  if(fill&&t.op===32)t.op=38
  return t
 }
 // The regular edit journal owns the soil tag and grade together.
 function till(u,v,cm){
  const hoe=cm===undefined
  const a=Math.round(u*16),b=Math.round(v*16),x=Math.floor(hoe?u:a/16),y=Math.floor(hoe?v:b/16)
  if(!m||Math.abs(x)>30000000||Math.abs(y)>16000000||m.waterDepth(u,v)>.025)return false
  const code=hoe?-51200001:cm*256+(a&15)+16*(b&15)
  const before=m.worldRevision(),done=m.edit(x,y,code,19)
  if(typeof alpine!=='undefined')alpine.surfaceEdit?.(before,x,y,done?6:0)
  if(!done)return false
  const op=[uuid(),x,y,code,19]
  rendered.push(op);submit(op)
  if(hoe)globalThis.instruments?.hit([u,v,m.terrainLevel(u,v)],6)
  if(!hoe)fieldcraft.wakeGround?.(x,y,4)
  return true
 }
 // The leveler's blade is the shovel's six-metre Level stroke. Look before
 // cutting: flat ground adds nothing to the journal, and a stroke that would
 // reach water, a cave or joined timber stops the blade instead.
 let gradeSeen
 function gradePlan(u,v,cm){
  const x=Math.round(u),y=Math.round(v),key=[m.worldRevision(),x,y,cm].join()
  if(gradeSeen?.key===key)return gradeSeen
  const plan=gradeSeen={key,x,y,change:0,error:''},r=6,side=2*r+1
  const stop=text=>{plan.error=text;return plan}
  if(m.waterDepth(x,y)>.025||m.soilAt(x,y)<.93)return stop('Water ahead · Can’t level here')
  if(!m.digSurface(x,y,cm,30))return Math.abs(m.terrainLevel(x,y)-cm/100)>.03?stop('Can’t level here'):plan
  const grid=new Float32Array(m.memory.buffer,m.digSkin(),2*side*side).slice()
  const drop=(i,j)=>{const k=2*((j-y+r)*side+i-x+r);return grid[k]-grid[k+1]}
  let most=0
  for(let j=y-r;j<=y+r;j++)for(let i=x-r;i<=x+r;i++){
   const d=drop(i,j)
   if(Math.abs(d)<.001)continue
   most=Math.max(most,Math.abs(d))
   if(Math.hypot(i-x,j-y)<=2.5)plan.change=Math.max(plan.change,Math.abs(d))
   if(m.shaftAt(i,j)||d>0&&!((i+j)&1)&&m.rockCover(i,j)-d<1.5)return stop('Cave below · Can’t level here')
  }
  if(most>12)return stop('Too far from the set height')
  for(const t of fieldcraft.hullTimber?.(x,y,r,m.terrainLevel(x,y))||[]){
   const p=t.pose,upright=Math.abs(p[5]-p[2])>Math.hypot(p[3]-p[0],p[4]-p[1])
   if(!t.group&&!upright)continue
   for(let n=0;n<=4;n++){
    const i=Math.round(p[0]+(p[3]-p[0])*n/4),j=Math.round(p[1]+(p[4]-p[1])*n/4)
    if(Math.max(Math.abs(i-x),Math.abs(j-y))<=r&&Math.abs(drop(i,j))>.05)return stop('Your build is in the way')
   }
  }
  return plan
 }
 function levelStroke(u,v,cm,id){
  if(!m)return {change:0,error:''}
  const plan=gradePlan(u,v,cm),{x,y,change,error}=plan
  if(error||change<.02)return {change:0,error}
  const z=m.terrainLevel(x,y),voice=groundVoice(x,y,z),before=m.worldRevision()
  if(!m.edit(x,y,cm,30))return {change:0,error:'Can’t level here'}
  const op=[id,x,y,cm,30]
  rendered.push(op);submit(op)
  fieldcraft.wakeGround?.(x,y,7)
  if(typeof alpine!=='undefined')alpine.surfaceEdit?.(before,x,y,6)
  burst([id,x-.5,y-.5,z-.55,32],null,voice)
  if(!memoryOK)notify('Ground changed · Storage full, session only')
  return {change,error:''}
 }
 // Explicit site preparation reuses the six-metre Level stroke.
 // Only shallow changes to clear, unbuilt land are eligible here.
 function levelSite(a,b,z){
  const x=Math.round(a),y=Math.round(b),cm=Math.round(z*100)
  if(!m||!s.walk||(s.body||0)!==(globalThis.groundId||0)||s.trip||Math.abs(cm)>400000)return
  for(let j=y-6;j<=y+6;j++)for(let i=x-6;i<=x+6;i++){
   if(Math.hypot(i-x,j-y)>=6)continue
   if(m.modified(i,j))continue // The soil brush preserves authored cells.
   if(m.shaftAt(i,j)||m.soilAt(i,j)<.93||m.waterDepth(i,j)>.025||Math.abs(m.terrainLevel(i,j)-z)>1.5)
    return notify('Protected or steep site · Use laser Level on open soil')
  }
  if(!m.edit(x,y,cm,30))return notify('Already level or obstructed')
  const op=[uuid(),x,y,cm,30]
  rendered.push(op);submit(op)
  fieldcraft.wakeGround?.(x,y,7)
  notify('Soil leveled · Check the preview')
 }
 // The bank of a trench is one steep triangle between two metre nodes, so
 // the ground under the reticle can belong to a column whose centre is open.
 function steepAt(x,y){
  const h=m.terrainLevel
  return Math.hypot(h(x+.5,y)-h(x-.5,y),h(x,y+.5)-h(x,y-.5))>1.2
 }
 // One plan for the pickaxe outline and its strike. Open ground takes a
 // scoop. A bank, cave or shaft shares the shovel's rock stamp, which
 // finds the solid column behind the visible face.
 function mineTarget(){
  if(!m||!s.walk||(s.body||0)!==(globalThis.groundId||0)||s.trip||s.climb)return null
  const ray=shovelRay(),t=fieldcraft.inspect(4.5,null,ray)
  const [u,v]=alpine.local(s),feet=s.feet??m.elevation(u,v),open=m.ceiling(u,v,feet)>=9999
  let stamp
  if(t){
   if(t.id>9||!t.id)return t
   if(m.modified(Math.floor(t.i),Math.floor(t.j)))return {...t,error:'Build protected'}
   const x=Math.round(t.i),y=Math.round(t.j)
   const outside=open&&t.z>m.elevation(t.i,t.j)-.3&&!m.shaftAt(t.i,t.j)&&!m.shaftAt(x,y)&&(buried(x,y)||ray.w<-.85||!steepAt(t.i,t.j))
   if(outside){
    const at={x,y,z:t.z,d:t.d,face:[t.i,t.j,t.z]}
    if(m.rockCover(x,y)>0&&(buried(x,y)||t.depth<3&&Math.abs(m.elevation(x,y)-t.z)<.7))stamp={...at,op:32,value:-50}
    else{
     const value=Math.round((t.z-.44)*100)
     if(m.digVolume(x,y,value,33))stamp={...at,op:33,value}
    }
   }
  }
  if(!stamp){
   // A bank not cut before has no drawn columns yet. The first solid one
   // can stand up to a metre behind its slope.
   stamp=rockTarget(feet,true,t?5.6:4.5,false,true)
   if(stamp.error){
    if(!t)return null
    // The crest of a bank can rise above the centre of every column beside
    // it. Lower that crest, or there would be nothing to cut.
    const at=open&&soilVertex(t.i,t.j,t.z,m.elevation)
    if(!at||m.shaftAt(...at)||m.rockCover(...at)<=0||!m.digSurface(...at,-50,32))return {...t,error:stamp.error}
    stamp={x:at[0],y:at[1],z:t.z,d:t.d,face:[t.i,t.j,t.z],op:32,value:-50}
   }
  }
  const [i,j,z]=stamp.face
  if(!t||stamp.op!==32&&Math.hypot(i-t.i,j-t.j,z-t.z)>.05){
   // Read the rock just behind the face. The face itself touches air.
   const n=stamp.normal||[0,0,1],id=m.surfaceMaterial(i-.1*n[0],j-.1*n[1],z-.1*n[2])||t?.id
   if(!id||id>9)return t||null
   return {terrain:true,id,name:t?.id===id?t.name:'',i,j,z,d:stamp.d,depth:m.buriedDepth(i,j,z),stamp}
  }
  return {...t,stamp}
 }
 function mineGuide(p,t){
  if(!t?.stamp||cutVolume(t.stamp)<.001)return
  globalThis.instruments?.preview(p,'Mine',t.stamp,m,brushFrame(t.stamp))
  drawScoop(p,t.stamp)
 }
 // Use the same journal, undo and water wake as hand excavation.
 function mineFace(t){
  if(!m||!s.walk||(s.body||0)!==(globalThis.groundId||0)||s.trip||s.climb)return false
  if(!t.stamp)return notify(t.error||'Cannot mine here · Aim at open rock')
  const loose=t.id>4&&t.id<9,voice=digVoice(t.id),{x,y,value,op:kind}=t.stamp
  if(!m.edit(x,y,value,kind))return notify(m.waterBed?.(x,y)===2?'River bed · Use the laser to dig deeper':'Cannot mine here · Aim at open rock')
  const op=[uuid(),x,y,value,kind]
  rendered.push(op);submit(op)
  fieldcraft.wakeGround?.(x,y,3)
  const reward=fieldcraft.awardSample(op,t.id,t.z,t.id===3?'crystal':loose?undefined:'rock')
  burst([op[0],t.i-.5,t.j-.5,t.z-.5,32],undefined,voice==='digrock'?'mine':voice)
  globalThis.lessons?.mark('mine')
  notify(reward||(loose?'Ground dug':'Rock cut'))
  return true
 }
 // Beam and shovel commit the same terrain operations. The exact ray,
 // dry-run geometry, flood wake and save replay stay in the same system.
 const beamEdits=new Set()
 // A continuous height field can locate the hillside cheaply, but it
 // cannot tell whether the ray passes through an existing tunnel.
 function beamDig(feet,inside,reach,kind){
  const {ox,oy,oz,u,v,w}=shovelRay()
  const face=rockProbe(ox,oy,oz,u,v,w,reach)
  const at=!inside&&soilHit({reach:face?face[8]:reach})
  const rock=hit=>rockStamp(hit,feet,true,false,w,kind)
  if(face&&(!at||face[8]<=at.d+.75))return rock(face)
  if(!inside&&!at)return null
  if(at){
   const [x,y]=at.hit,[a,b]=at.face
   // Retain the broad brush for descending shots into open ground.
   // A slope rising across the beam, even outdoors, is a wall.
   const level=w>=-.14
   const bank=w>-.85&&at.height(a+u,b+v)-at.height(a-u,b-v)>1.45
   if(!level&&!bank&&!m.shaftAt(a,b)&&!m.shaftAt(x,y))
    return surfaceBeam(at,x,y,kind)
  }
  // Start just short of the first surface so a distant target does
  // not require sampling every metre of empty sky. Traverse the solid
  // and air intervals along the original 3D ray, including after a cut
  // invalidates the visible mesh. A clear exit must stay clear.
  const start=at?Math.max(0,at.d-2):0
  const ptr=m.digRay(ox+u*start,oy+v*start,oz+w*start,u,v,w,reach-start)
  if(!ptr)return face?rock(face):null
  const hit=new Float64Array(m.memory.buffer,ptr,9).slice()
  hit[8]+=start
  if(face&&face[8]<=hit[8]+.75)return rock(face)
  return rock(hit)
 }
 function beamTrace(mode,feedback){
  if(!m||!s.walk||s.body!==(globalThis.groundId||0)||s.trip||s.climb)return null
  const [u,v]=alpine.local(s),feet=s.feet??m.elevation(u,v)
  const inside=m.ceiling(u,v,feet)<9999||m.shaftAt(u,v)||m.rockCover(u,v)<=0||swimmingBelow()
  const reach=sightReach()
  // A trench is measured across, like the cut it leaves in the ground.
  const digs=mode==='Dig'||mode==='Drill',cut=mode==='Trench',size=sizeOf(digs?mode.toLowerCase():cut?'trench':'fill')*(cut?2:1)
  // Oversized landscape settings must never turn a forward bore
  // into a surface crater or disable the tool inside the tunnel.
  if(size>10&&!(mode==='Dig'&&(inside||shovelRay().w>=-.14))){
   if(inside){feedback?.('Use a bore up to 10 m underground');return null}
   const at=soilHit({reach,feedback})
   if(!at)return null
   const [x,y]=at.hit,z=m.elevation(x,y)
   const cm=cut?trench.cm??Math.round((z-trench.depths[trench.index])*100):null
   return {...at,x,y,z,cm,cut,regional:true,wide:true,radius:size,
    op:cut?46:mode==='Dig'?44:45,distance:at.d}
  }
  if(digs){
   const t=beamDig(feet,inside,reach,mode.toLowerCase())
   if(t?.error){feedback?.(t.error);return null}
   if(t)t.exterior=!inside
   return t
  }
  if(inside)return null
  const at=soilHit({reach,feedback})
  if(!at)return null
  const [x,y]=at.hit
  if(m.shaftAt(x,y)||m.rockCover(x,y)<=0)return null
  if(cut){
   const cm=trench.cm??Math.round((m.elevation(x,y)-trench.depths[trench.index])*100)
   if(cm< -1500000||cm>=1500000)return null
   return {...at,x,y,z:m.elevation(x,y),cm,value:sizeTag(size,cm),op:43,wide:true,radius:size,distance:at.d}
  }
  return surfaceBeam(at,x,y,'fill')
 }
 function beamGround(p,mode,feedback,t=beamTrace(mode,feedback)){
  if(!p||!t)return t
  globalThis.instruments?.preview(p,mode,t,m,t.error?null:brushFrame(t))
  if(mode==='Dig'||mode==='Trench')drawScoop(p,t)
  else if(mode==='Drill'){if(!trail.firing)footprint(p,t,'#ff9d7a')}
  else footprint(p,t,'#83f6dc')
  return t
 }
 function regionalStroke(t,beam){
  const r=t.cut?Math.floor(t.radius/2):t.radius
  const token=godEdit(t.x,t.y,r,t.op,t.cm)
  if(!token){notify('No terrain change here');return false}
  if(beam)beamEdits.add(token)
  if(t.cut)trench.cm=t.cm
  globalThis.lessons?.mark('shape')
  return true
 }
 function beamStroke(t){
  if(!s.walk||s.body!==(globalThis.groundId||0)||s.trip||s.climb)return false
  if(t.regional)return regionalStroke(t,true)
  const {x,y,z,value,op:kind}=t,impact=brushFrame(t)
  const feet=s.feet??m.elevation(...alpine.local(s))
  const voice=groundVoice(x,y,z,impact),before=m.worldRevision()
  if(!m.edit(x,y,value,kind))return false
  alpine.surfaceEdit?.(before,x,y,(t.radius||10)+1)
  globalThis.instruments?.hit(impact.center,m.surfaceMaterial(x,y,z-.2)||6)
  if(s.feet==null&&!s.swim)s.feet=feet
  const op=[uuid(),x,y,value,kind]
  if(kind===43)trench.cm=t.cm
  beamEdits.add(op[0]);rendered.push(op);submit(op)
  globalThis.lessons?.mark('shape')
  fieldcraft.wakeGround?.(x,y,t.wide?t.radius+1:3)
  burst([op[0],x-.5,y-.5,z-.55,32],impact,voice)
  if(!memoryOK)notify('Ground changed · Storage full, session only')
  return true
 }
 // Drill is the same laser held down. Open ground sinks a few centimetres at
 // a time in three nested rings, each cut to a height of its own. Cuts to a
 // height leave the lowest one, so many small steps are saved as the last of
 // each ring and lay the same ground again. Rock goes a metre at a time.
 // Everything one press takes shares the first 28 characters of its identity,
 // and one undo brings it all back.
 const drilled='d2111ed0',sink=4.5
 let drill=null
 const drillStart=()=>drill??={stroke:drilled+uuid().slice(12),n:0,rings:null,bored:-1,dust:-1}
 function drillId(){
  drillStart()
  if(drill.n>65535){drill.stroke=drilled+uuid().slice(12);drill.n=0}
  return drill.stroke+(drill.n++).toString(16).padStart(4,'0')
 }
 function drillSave(){
  const at=drill?.rings,ops=at?at.list.filter(ring=>ring.fresh).map(ring=>[drillId(),at.x,at.y,sizeTag(ring.wide,ring.cm),43]):[]
  if(!ops.length)return
  for(const ring of at.list)ring.fresh=false
  at.since=s.time
  for(const op of ops)beamEdits.add(op[0])
  // The ground already has these cuts. Laying them again would only cost time.
  rendered.push(...ops);enter(ops)
  if(!memoryOK)notify('Ground changed · Storage full, session only')
 }
 function drillEnd(){drillSave();drill=null}
 function drillRings(x,y,r){
  if(drill.rings?.x===x&&drill.rings.y===y&&drill.rings.r===r)return drill.rings
  drillSave()
  const list=[]
  for(const [part,pace] of [[1,.7],[.65,.88],[.3,1]]){
   const wide=Math.max(1,2*Math.round(r*part)-1)
   if(list.at(-1)?.wide===wide){list.at(-1).pace=pace;continue}
   let top=-Infinity
   const n=(wide-1)/2
   for(let j=-n;j<=n;j++)for(let i=-n;i<=n;i++)if(Math.hypot(i,j)<wide/2)top=Math.max(top,m.regionBed(x+i,y+j))
   list.push({wide,pace,top,cm:null,fresh:false})
  }
  return drill.rings={x,y,r,list,since:s.time}
 }
 function drillStroke(t,dt){
  if(!s.walk||s.body!==(globalThis.groundId||0)||s.trip||s.climb)return false
  drillStart()
  const {x,y,z}=t,before=m.worldRevision(),impact=brushFrame(t),feet=s.feet??m.elevation(...alpine.local(s))
  const sooty=s.time<drill.dust||s.time-drill.dust>.09,voice=sooty&&groundVoice(x,y,z,impact)
  let bore=!t.wide&&t,reach=5,cut=false
  if(t.wide){
   const at=drillRings(x,y,t.radius)
   for(const ring of at.list){
    ring.top-=sink*ring.pace*dt
    const cm=Math.round(ring.top*100)
    if(cm===ring.cm||Math.abs(cm)>=1500000)continue
    if(m.edit(x,y,sizeTag(ring.wide,cm),43)){ring.cm=cm;ring.fresh=cut=true}
    // Open ground sinks 60 m at most. Below that a shaft goes on.
    else if(ring.wide===1)bore={op:33,value:sizeTag(boreWidth('drill'),Math.round((z-.5)*100))}
   }
   reach=t.radius+2
   if(cut)bore=null
   if(s.time<at.since||s.time-at.since>1)drillSave()
  }
  if(bore){
   if(s.time>=drill.bored&&s.time-drill.bored<.12)return true
   drillSave()
   if(!m.edit(x,y,bore.value,bore.op))return false
   drill.bored=s.time;cut=true
   const op=[drillId(),x,y,bore.value,bore.op]
   beamEdits.add(op[0]);rendered.push(op);enter([op])
  }
  if(!cut)return false
  alpine.surfaceEdit?.(before,x,y,reach)
  if(s.feet==null&&!s.swim)s.feet=feet
  settleChanges()
  if(sooty){
   drill.dust=s.time
   globalThis.instruments?.hit(impact.center,m.surfaceMaterial(x,y,z-.2)||6)
   globalThis.lessons?.mark('shape')
   fieldcraft.wakeGround?.(x,y,reach)
   burst([drill.stroke,x-.5,y-.5,z-.55,32],impact,bore?voice:'')
  }
  return true
 }
 function finishShovel(op,z,wake,impact,voice){
  const [,x,y]=op
  globalThis.instruments?.hit(impact?.center||[x,y,z],m.surfaceMaterial(x,y,z-.2)||6)
  rendered.push(op);submit(op)
  if(typeof fieldcraft!=='undefined')fieldcraft.wakeGround?.(x,y,wake)
  burst([op[0],x-.5,y-.5,z-.55,32],impact,voice)
 }
 // One edit for a whole building, at its middle. Shared towns stay up.
 function raze(x,y,name,how='is down'){
  if(!m||shared||m.metroLotAt(x+.5,y+.5)<0&&!m.houseUnder?.(x+.5,y+.5))return false
  if(m.houseRoom?.()<1&&m.metroLotAt(x+.5,y+.5)<0){notify('This world can’t keep any more fallen houses');return false}
  const id=uuid()
  submit([id,x,y,0,236])
  notify(name+' '+how+' · Undo with the laser'+(memoryOK?'':' · Storage full, session only'))
  return id
 }
 // One edit for something carried off: the square metre it was built on, 1 for
 // a thing of a street or 0 for a building, and how far away it stands, in
 // millimetres. The last one counts, and undo goes back to the one before.
 function put(id,at){
  const p=writesMoves()&&!shared&&m?.carryTo&&m.houseHome(id)
  if(!p)return false
  const [x,y,thing]=new Int32Array(m.memory.buffer,p,3)
  submit([uuid(),x,y,[thing,...at.map(n=>Math.round(n*1000))],238])
  if(!memoryOK)notify('Storage full, session only')
  return true
 }
 // One edit for one thing on a city street: which way it lies, or 4 to clear
 // it away. A car that somebody drove off is cleared away too, and its id says
 // so: undo leaves it alone, because the car is somewhere else now, and an
 // older page reads the edit like any other. source/metro.h keeps the list.
 const drivenOff='ca50ffca'
 // Land cleared of plants is one edit however much grew there. Its id carries
 // the day, so nature can take the place back, and older pages read the edit
 // like any other. A clearing from before that stays open for good. The first
 // 28 characters name the press, like those of eraseMany.
 const clearing='c1ea4ed0'
 const clearedOn=op=>op[4]===47&&op[0].startsWith(clearing)?parseInt(op[0].slice(8,14),16):-1
 const dayMark=()=>Math.floor(globalThis.garden?.days||0).toString(16).padStart(6,'0')
 const clearingId=(stroke=uuid(),n=0)=>clearing+dayMark()+stroke.slice(14,28)+n.toString(16).padStart(4,'0')
 // The crater or cone of an explosion carries its day the same way. How far
 // its wind felled the forest follows from its size, so nothing else is kept.
 // A crater from before that has the forest standing around it, as it was.
 const blasted='b1a57ed0'
 const blastId=()=>blasted+dayMark()+uuid().slice(14)
 const blastedOn=op=>(op[4]===44||op[4]===45)&&op[0].startsWith(blasted)?parseInt(op[0].slice(8,14),16):-1
 // Ground that a slide dug out (44) or left behind (45). Its id carries the
 // day, the slide that did it, the way it went and a number within it. Older
 // pages read the edit as an ordinary hole or mound of the same shape.
 const slid='51de0ff5'
 const slipOn=op=>(op[4]===44||op[4]===45)&&op[0].startsWith(slid)?parseInt(op[0].slice(8,14),16):-1
 function slip(op){
  const a=parseInt(op[0].slice(28,30),16)/128*Math.PI
  return m.earthSlip?.(op[1],op[2],op[3],op[4],slipOn(op),Math.cos(a),Math.sin(a))
 }
 function earthSlip(x,y,r,kind,[east,north],stroke,n){
  if(!m?.earthSlip||shared||n>255)return null
  const hex=v=>v.toString(16).padStart(2,'0'),way=Math.round(Math.atan2(north,east)/Math.PI*128)&255
  const item=[slid+dayMark()+stroke.slice(14,28)+hex(way)+hex(n),x,y,r,kind],before=m.worldRevision?.()
  if(!slip(item))return null
  rendered.push(item);submit(item)
  fieldcraft.wakeGround?.(x,y,r)
  if(typeof alpine!=='undefined')alpine.surfaceEdit?.(before,x,y,r)
  return item[0]
 }
 // A cone that rises out of the ground is slower than a bomb or a rock.
 const windOf=(kind,r)=>kind===45?r*.45:r
 const blow=op=>m.blowDown?.(op[1],op[2],windOf(op[4],Math.abs(op[3])),blastedOn(op))
 function clearLand(x,y,r,stroke,n){
  return godEdit(x,y,r,47,null,false,clearingId(stroke,n))
 }
 function smash(x,y,state,driven=false){
  if(!m||shared)return false
  if(m.metroRoom()<1){notify('This world can’t keep any more broken street things');return false}
  const id=driven?drivenOff+uuid().slice(8):uuid()
  submit([id,x,y,state,237])
  if(!memoryOK)notify('Storage full, session only')
  return id
 }
 // A held dive can stamp one ordinary wide Dig operation at touchdown.
 // Reject water, floors and protected cells before snapping to a soil vertex.
 function slam(x,y,z,speed){
  if(speed>=120&&globalThis.collapse?.slam(x,y,z,speed))return
  if(speed<120||m.waterDepth(x,y)>.01||m.modified(Math.floor(x),Math.floor(y))||
     Math.abs(m.terrainLevel(x,y)-z)>.25)return
  const hit=soilVertex(x,y,z,m.terrainLevel)
  if(!hit)return
  const [i,j]=hit,tier=speed>=320?2:speed>=220?1:0
  const op=[uuid(),i,j,0,23+tier]
  if(!m.edit(i,j,0,op[4]))return
  finishShovel(op,z,[3,6,10][tier]+1)
 }
 function workShovel(mode,crafted){
  if(mode==='Dev')return
  if(!m||!s.walk||s.body!==(globalThis.groundId||0)||s.trip||s.climb||!s.wings&&!s.swim&&(s.jump>.12||s.falling))return notify('Land or hover low to shape soil')
  if(mode==='Level'&&grade.picking){
   const point=soilHit({survey:true})
   return notify(point?grade.pick(...point):'Aim at a visible surface')
  }
  const t=shovelTarget(mode,crafted)
  if(t.error)return notify(t.error)
  if(t.regional)return regionalStroke(t,false)
  const {x,y,z,op:kind,value,steps:stair}=t,fill=mode==='Fill'||mode==='Raise'
  const [u,v]=alpine.local(s),feet=s.feet??m.elevation(u,v)
  const harvest=mode==='Dig'&&!t.wide&&[32,33,34].includes(kind)
  const impact=t.face&&brushFrame(t)
  const sampleZ=t.face?.[2]??(kind===34?z+1.3:z)
  const id=harvest?m.surfaceMaterial?.(x,y,sampleZ):0
  const gravel=id&&m.riverGravel?.(x,y,sampleZ)
  const op=[uuid(),x,y,value,kind],voice=groundVoice(x,y,z,impact)
  if(!m.edit(x,y,value,kind))return notify(mode==='Cavern'?'Too little solid cover or excavation full':mode==='Level'?'Already level or obstructed':'Aim at open soil nearby')
  if(s.feet==null&&!s.swim)s.feet=feet
  finishShovel(op,z,t.wide?t.radius+1:3,impact,voice)
  const reward=id&&typeof fieldcraft!=='undefined'&&fieldcraft.awardSample?.(op,id,sampleZ,gravel?'river':undefined)
  if(gravel&&reward)return notify('Riverbed · '+reward)
  if(kind===39)return notify('Chamber opened · Cycle 4 to the torch sling')
  if(mode==='Level')return notify('Leveled to '+(value/100).toFixed(2)+' m')
  if(t.wide||kind===38)return notify((fill?'Filled':'Dug')+' · '+m.terrainLevel(x,y).toFixed(2)+' m')
  const remaining=m.rockCover(x,y),depth=-m.soilChange(x,y)
  if(!memoryOK)notify('Ground changed · Storage full, session only')
  else if(!fill&&kind===32&&m.floodAt&&[0,1,-1,2,-2].some(d=>m.floodAt(x+d,y)>.001||m.floodAt(x,y+d)>.001))notify('Bank lowered · Keep cutting toward lower ground')
  else if(kind===32&&m.waterDepth(x,y)>.02)notify('Channel connected · '+m.waterDepth(x,y).toFixed(2)+' m of water')
  else if(kind>=33&&!fill&&m.caveWater?.(x-.5,y-.5,value/100)>value/100+.02)notify('Water reached the cut')
  else if(stair)notify('Step cut · Walk forward and dig again')
  else if(kind===34)notify('Passage cut · T for torch')
  else if(!s.wings&&s.jump>1.1||!fill&&kind===32&&remaining<=0)notify('Cave opened · '+(typeof pad!=='undefined'&&pad.using?pad.legend('X + B'):'T')+' for torch')
  else if(kind!==32)notify((fill?'Refilled':'Dug')+' · '+m.buriedDepth(x,y,m.footing(x,y,z+.65)).toFixed(1)+' m deep · Aim up for steps')
  else if(!fill&&remaining<=3)notify('Hollow below · '+Math.ceil(remaining*100)+' cm of cover')
  else notify(reward?reward+' · '+depth.toFixed(2)+' m deep':depth<.001?'Ground restored':(fill?'Refilled · ':'Dug · ')+depth.toFixed(2)+' m deep')
 }
 // Wild brush is addressed by its cell, a garden plant by its number.
 function brushSpot(i,j,layer){
  if(!layer&&m?.gardenSpot){
   const v=new Float32Array(m.memory.buffer,m.gardenSpot(i,j),3)
   if(v[0])return [v[1],v[2]]
  }
  return [i,j].map(u=>(u+.5)*(layer?9:3))
 }
 // The engine remembers a fixed number of cleared trees and of cleared
 // bushes and rocks. Past that an edit would be saved without effect.
 function clears(x,y,z,op){
  if(op===50||op===61||op===235&&z[0]===2&&!m.treeCut?.(x,y))return 'tree'
  if(op===234&&z[0]===8||op===235&&z[0]===7)return 'brush'
 }
 const clearRoom=kind=>(kind==='tree'?m.treeRoom?.():m.brushRoom?.())??Infinity
 let toldFull=-Infinity
 function tellFull(kind){
  const now=performance.now()
  if(now-toldFull<900)return
  toldFull=now
  notify(kind==='tree'?'Tree limit reached · This world can’t clear any more trees':'Limit reached · This world can’t clear any more bushes or rocks')
 }
 function campEdit(x,y,z,material,id=uuid()){
  if(material===50&&rendered.some(op=>op[4]===50&&op[1]===Math.floor(x)&&op[2]===Math.floor(y)))return true
  if(!m)return false
  const a=Math.floor(x),b=Math.floor(y)
  if((material===53||material===57)&&rendered.some(p=>p[1]===a&&p[2]===b&&(p[4]===53||p[4]===material)))return false
  if(material===234&&z[0]===8&&rendered.some(p=>p[4]===234&&p[3][0]===8&&p[1]===a&&p[2]===b&&p[3][1]===z[1]))return false
  // A live hit can arrive after the shared edit. Resubmitting its ID would
  // wait forever for a second journal entry and stall water checkpoints.
  if(shared&&(committed.has(id)||pending.some(op=>op[0]===id)))return true
  const kind=clears(a,b,z,material)
  if(kind&&clearRoom(kind)<1){tellFull(kind);return false}
  if(material===8&&typeof fieldcraft!=='undefined')fieldcraft.prepareImpact?.()
  const wake=typeof fieldcraft!=='undefined'&&fieldcraft.prepareWood?.(a,b,z,material)
  submit([id,a,b,material===234||material===235?z:Math.round(z),material])
  if(wake)wake()
  if(!shared&&material===234&&z[0]===8)fieldcraft.collectSite([id,a,b,z,material])
  if(material>=61&&material<=62)globalThis.lessons?.mark(material===61?'fell':'trim',Math.round(z))
  if(!shared&&(material===53||material===57))fieldcraft.stumpLog(a+.5,b+.5,material)
  return true
 }
 // A stroke's edits share the first 28 characters of their identity, so
 // one undo restores all of them, also after a reload. Each stays an
 // ordinary removal in the journal, readable by every earlier build.
 const strokeId=()=>uuid().slice(0,28)
 function eraseMany(list,stroke,start=0){
  if(!m||!list.length)return 0
  const left={tree:clearRoom('tree'),brush:clearRoom('brush')}
  let full
  const ops=list.map(({ids,data},i)=>[stroke+(start+i).toString(16).padStart(4,'0'),Math.floor(ids[0]),Math.floor(ids[1]),data,235]).filter(op=>{
   const kind=clears(op[1],op[2],op[3],235)
   if(!kind||left[kind]-->0)return true
   full??=kind
  })
  if(full)tellFull(full)
  if(!ops.length)return 0
  // Preparing timber can journal a piece that is still moving. Finish
  // that for the whole group before the first piece goes.
  const wakes=ops.map(op=>fieldcraft.prepareWood?.(op[1],op[2],op[3],235))
  submitAll(ops)
  for(const wake of wakes)wake?.()
  return ops.length
 }
 // Store the grade, too. Reopening a world during a flood must never
 // resurvey a river against an earlier waterline.
 function godRiver(points,r){
  if(!m||shared||points.length<2||points.length>128)return null
  const first=points[0],last=points.at(-1)
  const wet=p=>m.waterDepth(...p)>.02
  const head=m.terrainLevel(...first)-(wet(first)?0:.38)
  let length=0
  for(let i=1;i<points.length;i++)length+=Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1])
  const end=m.terrainLevel(...last)
  // A dry destination gets a graded valley, even across a higher ridge.
  // Never cut an uphill connection through a higher body of water.
  const mouth=wet(last)?end:Math.min(end-.38,head-Math.max(.12,Math.min(75,.004*length)))
  if(!(head>mouth))return null
  const item=[uuid(),...first,[r,Math.round(head*100),Math.round(mouth*100),...points.slice(1).flat()],49]
  if(!layRiver(item))return null
  rendered.push(item);submit(item)
  return item[0]
 }
 function godEdit(x,y,r,kind,gradeCm=null,explosive=false,id=kind===47?clearingId():explosive?blastId():uuid()){
  if(!m||shared||!Number.isInteger(kind)||kind<44||kind>48)return null
  // Hand-scale stamps go through the same operation codes as the shovel.
  const surveyed=kind===46&&gradeCm!=null
  if(surveyed&&(!Number.isSafeInteger(gradeCm)||Math.abs(gradeCm)>1500000))return null
  const fine=!explosive&&fineSteps.includes(r)&&kind<47&&Math.abs(x)<=16000000&&(!surveyed||Math.abs(gradeCm)<=400000)
  const small=fine&&brushOp(['dig','fill','level'][kind-44],r,kind===46?gradeCm??Math.round(m.terrainLevel(x,y)*100):0)
  const op=fine?small.op:kind
  const v=fine?small.value:surveyed?[r,gradeCm]:kind===45?-r:r
  const before=m.worldRevision?.()
  if(op===44&&typeof fieldcraft!=='undefined')fieldcraft.prepareImpact?.()
  if(Array.isArray(v)?!m.levelRegion(x,y,...v):Math.abs(v)>(fine?31000000:1500000)||!m.edit(x,y,v,op))return null
  const burned=kind===48&&Math.floor(globalThis.garden?.days||0)
  const item=[id,x,y,burned?[r,burned]:v,op]
  if(kind===47)m.fireDate?.(clearedOn(item))
  if(blastedOn(item)>=0)blow(item)
  rendered.push(item);submit(item)
  if(kind===48)m.hotGround?.(x,y,r)
  if(kind<47)fieldcraft.wakeGround?.(x,y,r)
  if(typeof alpine!=='undefined')alpine.surfaceEdit?.(before,x,y,blastedOn(item)<0?r:7*windOf(op,r))
  return item[0]
 }
 function undo(impactOnly=false){
  drillEnd()
  const beam=impactOnly==='beam',removing=impactOnly==='remove'||beam
  const op=rendered.findLast(e=>(removing?e[4]===235||e[4]===238||clearedOn(e)>=0||e[4]===236||e[4]===237&&!e[0].startsWith(drivenOff)||beam&&(beamEdits.has(e[0])||e[0].startsWith(drilled)):e[4]<50||e[4]>=64&&e[4]<232)&&(!shared||owned.has(e[0])))
  if(!op&&removing)return notify('Nothing removed yet')
  if(!op||impactOnly===true&&!(op[4]>=40&&op[4]<=42))return notify('No recent impacts to undo')
  // The leveler shares one identity per pass in the same way.
  const press=op[0].startsWith(drilled)
  if(press||op[4]===235||op[4]===30||clearedOn(op)>=0||slipOn(op)>=0){
   const stroke=op[0].slice(0,28)
   const ops=rendered.filter(e=>(press||e[4]===op[4]||slipOn(op)>=0)&&e[0].slice(0,28)===stroke&&(!shared||owned.has(e[0])))
   if(slipOn(op)>=0)globalThis.slides?.stop()
   if(ops.length>1){
    dust=[];flash=null
    if(shared)submitAll(ops.map(e=>[uuid(),e[0]]))
    else{
     const ids=new Set(ops.map(e=>e[0]))
     drop(ids);save('solo',log);update()
    }
    for(const e of ops)beamEdits.delete(e[0])
    if(press)globalThis.lessons?.mark('undo')
    return notify(press?'Drilling undone':op[4]===30?'Leveling undone':op[4]===47?'Plants restored':slipOn(op)>=0?'Hillside restored':ops.length+' objects restored')
   }
  }
  beamEdits.delete(op[0])
  dust=[];flash=null
  if(typeof fieldcraft!=='undefined')fieldcraft.undoSample?.(op[0])
  if(op[4]===44||op[4]===8)globalThis.garden?.undoImpact?.(op[0])
  if(shared)submit([uuid(),op[0]])
  else{drop(new Set([op[0]]));save('solo',log);update()}
  globalThis.lessons?.mark('undo')
  notify(op[4]>=40&&op[4]<=42?'Impact undone':op[4]===8?'Blast undone':op[4]===236?'Building restored':op[4]===237?'Street restored':op[4]===238?'Put back':op[4]===47?'Plants restored':'Edit undone')
 }
 function offset(q){
  if(!m||q.body!==(globalThis.groundId||0))return 0
  if(!q.walk)return alpine.height(q)-m.elevation(...alpine.local(q))
  if(!Number.isFinite(q.feet))return 0
  return q.feet-m.elevation(...alpine.local(q))
 }
 function deck(x,y,floor,limit,walking=false){
  const cap=typeof alpine==='undefined'?floor:alpine.stoneCap?.(x,y,floor)??floor
  if(cap<=limit)floor=Math.max(floor,cap)
  return typeof fieldcraft==='undefined'?floor:fieldcraft.timberFloor?.(x,y,floor,limit,walking)??floor
 }
 // A cave is an opening in the terrain. Sweep the same column
 // intervals as the terrain mesh, in chart metres even at high latitude.
 function cavity(x,y){
  return !!m?.rockStep&&!m.modified(Math.floor(x),Math.floor(y))&&!m.frameAt?.(x,y)&&(m.tubeZone(x,y)||m.shaftAt(x,y))
 }
 function roofLimit(x,y,z,q){
  if(typeof fieldcraft==='undefined')return Infinity
  // Start below the head so a fast upward step still sees a thin plank.
  return (fieldcraft.timberCeiling?.(x,y,z)??Infinity)-1.78+(q?.crouch||0)
 }
 function bodyHeight(q,stone){
  return Math.max(stone?1.96:1.79,(q.riding?.eye||0)+.2)-(q.crouch||0)
 }
 // Room to rise from a crouch. Check the shoulders too, so a beam beside
 // the head cannot end up inside the body.
 function headroom(q,crouch){
  if(!m)return true
  const [x,y]=alpine.local(q),stone=cavity(x,y),floor=q.feet??m.elevation(x,y),up=floor+(q.jump||0)
  if(stone)m.rockStep(x,y,floor,.53)
  if(Math.min(stone?m.rockTop():m.ceiling(x,y,floor),globalThis.things?.roof(x,y,up)??Infinity)<up+bodyHeight(q,stone)+(q.crouch||0)-crouch)return false
  for(let i=0;i<9;i++){
   const a=i*Math.PI/4,r=i<8?.26:0
   if(roofLimit(x+r*Math.sin(a),y+r*Math.cos(a),up,{crouch})<up)return false
  }
  return true
 }
 // A cut can remove the support under just one shoulder. A fill can
 // also close an occupied tunnel. Resolve only a proven overlap at the
 // current position. Never use this to bypass a rejected movement.
 function recoverFooting(q,x,y,z){
  if(!Number.isFinite(z))return false
  function place(dx,dy,level){
   const a=x+dx,b=y+dy,stone=cavity(a,b)
   const base=stone?m.rockStep(a,b,level,.53):m.footing(a,b,level+.53)
   if(!Number.isFinite(base)||base>level+.531)return false
   const cap=stone?m.rockTop():m.ceiling(a,b,base)
   const floor=deck(a,b,base,level+.53)
   const up=Math.max(floor,level)
   if(cap<up+bodyHeight(q,stone)||roofLimit(a,b,up,q)<up)return false
   chartMove(q,dx,dy)
   q.feet=floor;q.jump=up-floor
   q.jv=0;q.skid=0;q.falling=false
   if(dx||dy)q.east=q.north=q.v=0
   return true
  }
  // Preserve the current storey, including personal flight, whenever
  // there is a free spot. Test small corrections before crossing a cell.
  if(place(0,0,z)||place(0,0,z-.5))return true
  for(const r of [.1,.2,.32,.46,.64,.83,1.12,1.5,2,2.8])for(let i=0;i<16;i++){
   const dx=r*Math.sin(i*Math.PI/8),dy=r*Math.cos(i*Math.PI/8)
   if(place(dx,dy,z)||place(dx,dy,z-.5))return true
  }
  // Flight may resolve a stuck shoulder locally but must never move
  // the pilot to the surface above a cave when the ceiling is solid.
  if(q.wings&&(cavity(x,y)||m.ceiling(x,y,z)<9999))return false
  // Only a sealed pocket or badly stale save should need open ground.
  // Revalidate the destination against both the rock and built geometry.
  for(const r of [0,1,2,4,8])for(let i=0;i<(r?8:1);i++){
   const dx=r*Math.sin(i*Math.PI/4),dy=r*Math.cos(i*Math.PI/4)
   if(place(dx,dy,m.elevation(x+dx,y+dy)))return true
  }
  return false
 }
 function settle(q){
  const [x,y]=alpine.local(q),bed=m.elevation(x,y),prev=q.feet??alpine.stoneCap?.(x,y,bed)??bed
  const rock=cavity(x,y)
  let floor=rock?m.rockStep(x,y,prev,.53):m.footing(x,y,prev+.05)
  const cap=rock?m.rockTop():m.ceiling(x,y,floor)
  const z=prev+(q.jump||0)
  floor=deck(x,y,floor,prev+Math.max(q.jump||0,q.feet==null?.46:.05))
  let clearance=cap-floor-bodyHeight(q,rock)
  if(floor>1e6||clearance<0||floor>z+1.05){
   if(!recoverFooting(q,x,y,z))q.jv=Math.min(0,q.jv)
   return
  }
  if(Math.abs(prev-floor)>.0001)q.jump=Math.max(0,(q.jump||0)+prev-floor)
  q.feet=floor
  if(q.jv>0)clearance=Math.min(clearance,roofLimit(x,y,floor+q.jump,q)-floor)
  if(q.jump>clearance){q.jump=Math.max(0,clearance);q.jv=Math.min(0,q.jv)}
 }
 // Personal flight shares the walking camera, gear and 120 Hz simulation.
 // Preserve world altitude when passing over a wall or a drop. Sweep the
 // whole body through the same voxel columns used for walking and jumping.
 function soar(q,dt,c){
  const terrain=q.body===(globalThis.groundId||0)
  if(terrain&&!m)return
  const [x,y]=terrain?alpine.local(q):[0,0]
  const f=c.forward||0,r=c.side||0,l=c.lift||0,boost=c.boost
  let z=(terrain?(q.feet??m.elevation(x,y)):0)+q.jump
  const dragon=q.riding?.animal?.type===139?q.riding:null
  const k=1-Math.exp(-dt*(dragon?4.5:10))
  if(dragon){
   // Bank in proportion to lateral acceleration, easing level in a hover.
   const turn=q.yaw-(dragon.heading??q.yaw)
   const speed=q.north*Math.cos(q.yaw)+q.east*Math.sin(q.yaw)
   const omega=Math.atan2(Math.sin(turn),Math.cos(turn))/Math.max(dt,.001)
   const bank=Math.atan((omega*speed+r*4)/footGravity(q))
   dragon.bank=mix(dragon.bank||0,Math.max(-.7,Math.min(.7,bank)),k)
   dragon.heading=q.yaw
  }
  // Personal flight only. Keep glides, mount speed and the last metres
  // of descent under the same control as a normal landing.
  const turbo=(c.flySprint??c.superSprint)&&!q.riding?(flightSprints.includes(c.flightBoost)?c.flightBoost:3):1
  const cruise=dragon?(boost?38:12)*dragon.pace:boost?c.padPower?10.5+14*c.padPower:51:10.5
  // Above the detailed terrain use the transported tangent, avoiding
  // thousands of ground collision probes per tick at orbital speeds.
  const space=!q.riding?smooth(6000,16000,q.jump):0
  const cruiseGain=space*Math.min(150000,q.jump*.27)
  const altitudeGain=(dragon||!boost?1:1+7*smooth(175,1800,q.jump))+cruiseGain/(boost?51:64)
  const orbital=!q.riding&&q.jump>6000
  const pace=altitudeGain*turbo*cruise/Math.max(1,Math.hypot(f,r))
  if(l<=0)q.landLatch=false
  if(l>0&&!q.landLatch)q.gliding=false
  // On release carry the actual horizontal velocity through the collision
  // solver. Recover steering as the feet come down, matching the next gait.
  const dive=!!c.fastDive&&!q.riding&&l<=0
  const landing=q.gliding&&(!q.riding||dragon)
  if(!dive||!q.fastDive)q.slamDrop=0
  q.fastDive=dive
  q.glideAge=landing?(q.glideAge||0)+dt:0
  const brake=smooth(7,0,q.jump)
  const steer=landing?1-Math.exp(-dt*(1.45+brake*7+smooth(.6,1.4,q.glideAge)*2)):k
  const target=landing?(boost?c.quick?16:11:3.2)/Math.max(1,Math.hypot(f,r)):pace
  q.east=mix(q.east,target*(Math.sin(q.yaw)*f+Math.cos(q.yaw)*r),steer)
  q.north=mix(q.north,target*(Math.cos(q.yaw)*f-Math.sin(q.yaw)*r),steer)
  const soft=Math.min(1,q.jump/4)
  if(dive){
   // Thrust builds with the length of the dive. From space, close a fixed
   // share of the remaining height each second, so even the farthest dive
   // takes about 15 seconds. The swept floor below stops the body.
   const limit=1200+.9*Math.max(0,q.jump-650)
   const thrust=(79+footGravity(q))*(1+Math.min(1,q.slamDrop/400))+1.2*(limit-1200)
   q.jv=Math.max(-limit,q.jv-thrust*dt)
  }else if(landing){
   // Release the lift. Keep gravity through contact and limit long falls
   // with drag. Positive thrust left over from a climb decays quickly.
   const vz=q.jv>0?q.jv*Math.exp(-dt*6):q.jv
   const g=footGravity(q)
   const terminal=q.riding?19:62
   q.jv=(vz-g*dt)/(1+dt*g*Math.max(0,-vz)/(terminal*terminal))
  }else{
   const rise=l>0?l*turbo*(boost?dragon?21*dragon.pace:32:8):l<0?l*(4+soft*(boost?23:5))*(1+soft*(turbo-1)):0
   q.jv=mix(q.jv,rise*altitudeGain,k)
  }
  const wind=terrain&&!orbital&&alpine.flow?.(x,y,(q.feet??0)+q.jump,{dry:true})?.air
  if(wind&&!alpine.belowRock(q)){
   q.east+=k*wind[0];q.north+=k*wind[1];q.jv+=k*wind[2]*.42
  }
  if(Math.abs(q.jv)<.015)q.jv=0
  q.skid=0;q.falling=false;q.dashTime=0
  if(orbital){
   const ratio=R/(R+q.jump)
   displace(q,q.east*dt*ratio,q.north*dt*ratio)
   q.jump=Math.min(farRange,q.jump+q.jv*dt)
   if(q.jump>=farRange)q.jv=Math.min(0,q.jv)
   if(dive)q.slamDrop+=Math.max(0,-q.jv*dt)
   q.v=Math.hypot(q.east,q.north,q.jv)
   return
  }
  let a=x,b=y
  const steps=Math.ceil(Math.max(1,Math.hypot(q.east,q.north)*dt/.21))
  function moveTo(u,v){
   if(!terrain){a=u;b=v;return true}
   const stone=cavity(u,v)
   const floor=stone?m.rockStep(u,v,z,.04):m.footing(u,v,z+.02)
   if(floor>z+.041||(stone?m.rockTop():m.ceiling(u,v,floor))<z+bodyHeight(q,stone))return false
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
  const support=terrain?deck(a,b,floor,z+.02):0
  let top=terrain?(stone?m.rockTop():m.ceiling(a,b,support))-bodyHeight(q,stone):Infinity
  if(terrain&&(floor>z+.041||top<support)){
   if(!recoverFooting(q,a,b,z))q.jv=0
   return
  }
  q.feet=support
  if(terrain&&q.jv>0)top=Math.min(top,roofLimit(a,b,z,q),(globalThis.things?.roof(a,b,z)??Infinity)-bodyHeight(q,stone))
  let next=z+q.jv*dt
  if(next>=top){next=top;q.jv=Math.min(0,q.jv)}
  const limit=q.riding?175:farRange
  if(next>q.feet+limit){next=Math.max(q.feet+limit,z-12*dt);q.jv=Math.min(q.jv,0)}
  q.jump=Math.max(0,next-q.feet)
  if(dive)q.slamDrop+=Math.max(0,z-Math.max(next,support))
  if(!q.jump&&q.jv<=0){
   if(l<0||q.gliding||dive){
    const speed=-q.jv
    q.fastDive=false
    landOnFoot(q)
    const retain=landing?Math.min(1,16/Math.max(1,Math.hypot(q.east,q.north))):.22
    q.gliding=q.wings=false;q.glideAge=0;q.east*=retain;q.north*=retain
    if(dive&&q.slamDrop>=100&&terrain&&q===s&&!stone&&support===floor)slam(a,b,floor,speed)
    if(dragon){dragon.bank=0;dragon.heading=q.yaw}
   }else q.jv=0
  }
  q.v=Math.hypot(q.east,q.north,q.jv)
 }
 function joinFloor(q,offset){
  if(!m||q.body!==(globalThis.groundId||0))return false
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
 function activeTerrain(){
  if(m?.size()>0)return true
  if(!m?.tubeZone||!s.walk)return false
  // A fresh world can have laser cuts without a single placed block.
  const [x,y]=alpine.local(s)
  return !!(m.tubeZone(x,y)||m.shaftAt(x,y))
 }
 // Each collision step is shorter than half a cell even at super sprint.
 function move(q,dx,dy){
  let [x,y]=alpine.local(q)
  const rock=cavity(x,y)
  const n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/(rock?.22:.37)))
  const buried=q.feet!=null&&q.feet<m.terrainLevel(x,y)-1
  const cut=(a,b)=>buried||m.frameAt?.(a,b)||m.modified(Math.floor(a),Math.floor(b))||m.tubeZone?.(a,b)||m.shaftAt?.(a,b)
  const onFoot=timberStep(q)>.02&&!q.riding
  let near=cut(x,y)||feetOnDeck(x,y)
  function feetOnDeck(a,b){return deck(a,b,-Infinity,(q.feet??m.elevation(a,b))+q.jump+timberStep(q),onFoot)>-Infinity}
  for(let i=1;!near&&i<=n;i++)near=cut(x+i*dx/n,y+i*dy/n)||feetOnDeck(x+i*dx/n,y+i*dy/n)
  if(!near)return false
  let feet=q.feet,ex=0,ny=0
  function step(u,v){
   let a=x+u,b=y+v
   const modified=cut(a,b),edge=modified||cut(x,y)
   const stone=cavity(a,b)
   const level=feet+q.jump
   const walking=stone&&!q.wings&&!q.riding&&!q.swim&&!q.falling&&!q.climb&&q.jump<=.01&&q.jv<=0
   const limit=walking?1.45:1.025
   const ground=stone?m.rockStep(a,b,level,limit):m.footing(a,b,level+1.025)
   if(ground>1e6)return false
   const floor=deck(a,b,ground,level+timberStep(q),onFoot)
   if(edge&&(floor>level+limit+.005||(stone?m.rockTop():m.ceiling(a,b,floor))<Math.max(floor,level)+bodyHeight(q,stone)))return false
   // Leave head clearance for the curved rock between air samples.
   // Only test the leading edge so a player against a wall can slide out.
   const eye=Math.max(floor,feet+q.jump)+1.65-(q.crouch||0)
   if(!stone&&edge&&m.buriedDepth?.(a,b,eye)>.03&&!m.modified(Math.floor(a),Math.floor(b))){
    const i=Math.floor(a),j=Math.floor(b)
    const k=Math.floor(a+Math.sign(u)*.35),l=Math.floor(b+Math.sign(v)*.35)
    const rock=(x,y)=>!m.modified(x,y)&&m.solidAt(x,y,Math.floor(eye))
    if((k!==i&&rock(k,j))||(l!==j&&rock(i,l))||(k!==i&&l!==j&&rock(k,l)))return false
   }
   if(walking&&floor-level>.53){
    if(roofLimit(a,b,level,q)<floor)return false
    q.ledgeTime=q.time
    q.ledgeRise=floor-level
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
 function brushFrame(t){
  const [x,y,z]=t.face||[t.x,t.y,t.z]
  let normal=t.normal
  if(!normal){
   // Central differences sample the same storey as the tool. A shaft
   // floor must never take its slope from the ground above the cave.
   const h=t.height||((i,j)=>t.op===33||t.op===35?m.footing(i,j,z+.75):m.terrainLevel(i,j))
   // Weight the local face, averaging over two baselines to cross the
   // triangle diagonal without a jump. A plane retains its exact normal.
   const slope=(u,v)=>.75*(h(x-.25*u,y-.25*v)-h(x+.25*u,y+.25*v))/.5+
     .25*(h(x-.65*u,y-.65*v)-h(x+.65*u,y+.65*v))/1.3
   const a=slope(1,0),b=slope(0,1)
   const length=Math.hypot(a,b,1)
   normal=[a/length,b/length,1/length]
  }
  // Rotate the horizontal basis onto the normal, including vertical
  // walls. Near-flat faces no longer spin the ring around its centre.
  if(normal[2]<-.99999)return {center:[x,y,z],normal,tangent:[1,0,0],across:[0,-1,0]}
  const [a,b,c]=normal,q=-1/(1+c)
  const tangent=[1+a*a*q,a*b*q,-a],across=[a*b*q,1+b*b*q,-b]
  return {center:[x,y,z],normal,tangent,across}
 }
 function brushPulse(p,t,mode,phase,col){
  const {center,normal,tangent,across}=brushFrame(t)
  const [x,y]=alpine.local(p),z=alpine.height(p)+p.h
  const origin=[center[0]-x,center[1]-y,center[2]-z]
  const level=mode==='Level'
  const depth=t.roof?-.76:level?(t.cm??t.value)/100-t.z:t.op===33||t.op===35?t.value/100-t.z:
   t.wide?(mode==='Dig'?-1.2:1.2):t.op===34?-.45:t.value/100
  const radius=t.wide?Math.min(t.radius*.69,Math.max(.78,t.distance*.065)):level?1.32:.78
  const travel=Math.max(-radius,Math.min(radius,depth))
  const ease=phase*phase*(3-2*phase)
  // A change in radius keeps the moving stroke visible when looking
  // straight down the normal, where parallel rings project onto one another.
  ctx.save();ctx.strokeStyle=col;ctx.shadowColor='#042132';ctx.shadowBlur=4*dpr
  function ring(lift,scale,alpha,width){
   const r=radius*scale
   const cx=origin[0]+normal[0]*lift,cy=origin[1]+normal[1]*lift,cz=origin[2]+normal[2]*lift
   ctx.lineWidth=width*dpr;ctx.globalAlpha=alpha;ctx.beginPath()
   let first=true
   for(let j=0;j<=40;j++){
    const a=j*Math.PI/20,u=r*Math.cos(a),v=r*Math.sin(a)
    const dx=tangent[0]*u+across[0]*v,dy=tangent[1]*u+across[1]*v,dz=tangent[2]*u+across[2]*v
    // Bend the contact rim around small ridges. Keep travel on the
    // centre normal, without bridging a separate ledge or cave roof.
    const error=t.height&&normal[2]>0?t.height(center[0]+dx,center[1]+dy)-center[2]-dz:0
    const bend=Math.max(-r*.32,Math.min(r*.32,error))*normal[2]
    const q=pointInView(p,cx+dx,cy+dy,cz+dz+bend)
    if(!q){first=true;continue}
    if(first)ctx.moveTo(q[0],q[1]);else ctx.lineTo(q[0],q[1])
    first=false
   }
   ctx.stroke()
  }
  const inward=depth<0
  ring(0,inward?1:.76,.72,1.6)
  ring(travel,inward?.76:1,.44,1.4)
  ring(travel*ease,inward?1-.24*ease:.76+.24*ease,Math.sin(phase*Math.PI),2.1)
  ctx.restore()
 }
 function sound(blast,distance,name='dig'){
  if(!audio||!ac||!noiseBuffer||!soundLive)return
  const bus=blast&&!underwaterAudio?outsideBus:fxBus
  if(globalThis.fieldAudio?.play(ac,blast?'boom':name,(blast?1.16:1)*(.92+.16*Math.random()),(name==='snow'||name==='sand'?2.2:1)/(1+distance*.083),bus))return
  const t=ac.currentTime,g=ac.createGain(),f=ac.createBiquadFilter(),n=ac.createBufferSource()
  n.buffer=noiseBuffer;f.type='lowpass';f.frequency.value=blast?1150:2300
  f.frequency.exponentialRampToValueAtTime(85,t+(blast?.72:.10))
  soundEnvelope(g.gain,t,blast?1.1:.16,(blast?.82:.17)/(1+distance*.083),.003)
  n.connect(f);f.connect(g);g.connect(bus);n.start(t,Math.random()*2);n.stop(t+(blast?1.12:.18))
 }
 // The ground under the tool decides how a dig sounds. Read it before the
 // edit: a fresh cut always reports soil.
 const digVoice=material=>material===8?'snow':material===7?'sand':material===5||material===6||material===9||material===10?'dig':'digrock'
 const groundVoice=(x,y,z,impact)=>{
  const [a,b,c]=impact?.center||[x,y,z]
  return digVoice(m.surfaceMaterial?.(a,b,c-.02)||6)
 }
 function burst(op,impact,voice='dig'){
  const [,x,y,z,k]=op,[a,b]=alpine.local(s),boom=k===8||k>=40
  const distance=Math.hypot(x-a,y-b,impact?impact.center[2]-(s.feet??0)-(s.jump||0):0)
  // A drill hums by itself and only throws up dust.
  if(voice&&(distance<=52||impact))sound(boom,distance,voice)
  if(distance>52)return
  if(boom)flash={x:x+.5,y:y+.5,z:z+.8,t:s.time}
  for(let i=0;i<(boom?92:10);i++){
   const angle=TAU*Math.random(),v=(boom?11:2.8)*Math.random()
   const chip={x:x+.5,y:y+.5,z:z+.8,dx:Math.cos(angle)*v,dy:Math.sin(angle)*v,dz:(boom?13:4)*Math.random()+1,t:s.time,scale:k>=40?.16+.47*Math.random():boom?.08+.21*Math.random():.07,col:boom&&i%5===0?2:i%3===0?1:0}
   if(impact){
    const {center,normal,tangent,across}=impact
    const velocity=i=>chip.dx*tangent[i]+chip.dy*across[i]+chip.dz*normal[i]
    const [dx,dy,dz]=[velocity(0),velocity(1),velocity(2)]
    Object.assign(chip,{x:center[0]+.04*normal[0],y:center[1]+.04*normal[1],z:center[2]+.04*normal[2],dx,dy,dz})
   }
   dust.push(chip)
  }
  dust=dust.slice(-190)
 }
 // A collision is one deterministic, replayable edit, even when it
 // disconnects a whole roof. Only crafted blocks can be fractured.
 function shipImpact(q){
  if(!m||q.body!==(globalThis.groundId||0)||q.h>94)return
  const [x,y]=alpine.local(q)
  if(!m.shipHit(x,y,alpine.height(q)+shipHeight(q),q.yaw,q.levelFlight?0:q.pitch*smooth(.5,10,q.h),.41*q.bank*smooth(0,5,q.h)))return
  const [i,j,z,material]=new Int32Array(m.memory.buffer,m.contactCell(),4)
  const k=q.v>32?42:q.v>10?41:40
  const broken=m.edit(i,j,z,k)
  if(!broken)return
  globalThis.marketTrip?.incident('damage',broken)
  const op=[uuid(),i,j,z,k]
  rendered.push(op);submit(op);burst(op)
  if(typeof fieldcraft!=='undefined')fieldcraft.wakeGround?.(i,j,3)
  return {broken,material}
 }
 function breakThrough(q,low,high){
  if(!m||q.body!==(globalThis.groundId||0)||low>110)return 0
  const [x,y]=alpine.local(q),cell=new Int32Array(m.memory.buffer,m.contactCell(),4)
  let damage=0
  // Sweep only the section actually traversed by this step. Use the same
  // replayable impact edits as normal collisions. Keep demolition undoable.
  for(let n=0;n<6&&!m.launchSpan(x,y,q.yaw,low,high);n++){
   const [i,j,z]=cell
   const count=m.edit(i,j,z,40)
   if(!count)break
   globalThis.marketTrip?.incident('damage',count)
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
  if((q.body||0)===(globalThis.groundId||0)&&low<68&&typeof fortress!=='undefined'&&fortress.blockedPad(...alpine.local(q)))return false
  if(q.body!==(globalThis.groundId||0))return true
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
 // The instrument and the volume label share one native dry run.
 let scoopPlan
 function cutVolume(t){
  if(globalThis.instruments)return instruments.plan(m,t).volume
  const key=[m.worldRevision(),t.x,t.y,t.value,t.op].join()
  if(scoopPlan?.key===key)return scoopPlan.volume
  const args=[t.x,t.y,t.value,t.op]
  let volume=0
  if(t.op===33||t.op===34){
   const n=m.digVolume(...args)
   const slices=new Float32Array(m.memory.buffer,m.digSlices(),4*n)
   for(let i=0;i<n;i++)volume+=slices[4*i+3]-slices[4*i+2]
  }else{
   const side=m.digSurface(...args)
   const grid=new Float32Array(m.memory.buffer,m.digSkin(),2*side*side)
   for(let j=0;j<side;j++)for(let i=0;i<side;i++){
    const k=2*(j*side+i)
    const weight=(i&&i<side-1?1:.5)*(j&&j<side-1?1:.5)
    volume+=weight*Math.max(0,grid[k]-grid[k+1])
   }
  }
  scoopPlan={key,volume}
  return volume
 }
 // Horizontal stamps use the same snapped centre and edge as sculpt.h.
 // On rock, face the ring along the strike normal, including ceilings.
 function rockWidth(t){return taggedSize(t.value)||2}
 // From high up the true outline shrinks to a dot. Mark the spot with a
 // broken ring of fixed size, so it never passes for the size of the cut.
 // The middle stays open, and it says whether it was needed.
 function finder(q,r,color){
  if(!q||r*q[2]>=15*dpr)return false
  ctx.save();ctx.lineCap='round'
  for(const [ink,width] of [['#082335d9',6.5],[color,3.2]]){
   ctx.strokeStyle=ink;ctx.lineWidth=width*dpr
   for(let i=0;i<4;i++){
    const a=(i+.5)*TAU/4
    ctx.beginPath();ctx.arc(q[0],q[1],22*dpr,a-.6,a+.6);ctx.stroke()
   }
  }
  ctx.restore()
  return true
 }
 function footprint(p,t,color){
  const [x,y]=alpine.local(p),z=alpine.height(p)+p.h
  const rock=t.op===33||t.op===34||t.op===35
  const trench=t.op===43,offset=trench&&t.radius%2===0?.5:0
  const r=t.cut?Math.floor(t.radius/2):trench?t.radius/2:rock?rockWidth(t)/2:t.radius||1
  const points=[]
  const frame=rock&&brushFrame(t)
  for(let k=0;k<96;k++){
   const angle=k*TAU/96,u=r*Math.cos(angle),v=r*Math.sin(angle)
   let a,b,h
   if(frame){
    const {center,tangent,across}=frame
    a=center[0]+u*tangent[0]+v*across[0]
    b=center[1]+u*tangent[1]+v*across[1]
    h=center[2]+u*tangent[2]+v*across[2]
   }else{
    a=t.x+offset+u;b=t.y+offset+v
    h=(t.height?t.height(a,b):m.terrainLevel(a,b))+.035
   }
   points.push(pointInView(p,a-x,b-y,h-z))
  }
  // A nearby rim can cross behind the camera. Never close the path
  // across a missing arc, which would draw a chord through the player.
  const gap=points.indexOf(null)
  ctx.save()
  ctx.beginPath()
  let start=true
  for(let i=0;i<points.length;i++){
   const q=points[(gap+1+i)%points.length]
   if(!q){start=true;continue}
   if(start)ctx.moveTo(q[0],q[1]);else ctx.lineTo(q[0],q[1])
   start=false
  }
  if(gap<0){
   ctx.closePath()
   ctx.fillStyle=color+'2b';ctx.fill()
  }
  ctx.lineCap=ctx.lineJoin='round'
  ctx.strokeStyle='#082335b3';ctx.lineWidth=4.5*dpr;ctx.stroke()
  ctx.strokeStyle=color;ctx.lineWidth=2.4*dpr;ctx.stroke()
  ctx.restore()
  const [a,b,h]=frame?frame.center:[t.x+offset,t.y+offset,t.height?t.height(t.x,t.y):m.terrainLevel(t.x,t.y)]
  return finder(pointInView(p,a-x,b-y,h-z),r,color)
 }
 function drawScoop(p,t){
  footprint(p,t,t.op===43||t.cut?'#ffdc74':'#ffb566')
  if(t.regional)return
  const volume=cutVolume(t)
  if(volume<.001)return
  ctx.save()
  ctx.font='bold '+14*dpr+'px Space,system-ui';ctx.textAlign='center'
  ctx.shadowBlur=4*dpr;ctx.shadowColor='#071829';ctx.fillStyle='#fff2d3'
  const label='≈ '+volume.toFixed(volume<1?2:1)+' m³'
  ctx.strokeStyle='#092032de';ctx.lineJoin='round';ctx.lineWidth=3*dpr
  ctx.strokeText(label,W/2,H/2+39*dpr);ctx.fillText(label,W/2,H/2+39*dpr)
  ctx.restore()
 }
 function shovelCursor(p,mode,t){
  globalThis.instruments?.preview(p,mode,t,m,t.error?null:brushFrame(t))
  const dig=mode==='Dig',level=mode==='Level',phase=s.time*1.8%1
  const col=t.picking?'#8bf9ff':t.error?'#ff927d':level?'#ffe391':dig?'#ffbe88':'#89f8dc'
  if(dig&&!t.error&&m.digVolume)drawScoop(p,t)
  const found=t.wide&&!dig&&footprint(p,t,col)
  if(!dig&&!t.wide&&!t.error&&t.op!==39)brushPulse(p,t,mode,phase,col)
  ctx.save();ctx.translate(W/2,H/2);ctx.scale(dpr,dpr)
  ctx.shadowBlur=4;ctx.shadowColor='#061622';ctx.lineWidth=2;ctx.strokeStyle=ctx.fillStyle=col
  ctx.lineCap=ctx.lineJoin='round';ctx.beginPath();ctx.arc(0,0,14,0,TAU);ctx.stroke()
  ctx.beginPath()
  if(t.error&&!t.picking){ctx.moveTo(-4,-4);ctx.lineTo(4,4);ctx.moveTo(4,-4);ctx.lineTo(-4,4)}
  else if(level){
   for(const sign of [-1,1]){ctx.moveTo(-8,sign*(6-3*phase));ctx.lineTo(8,sign*(6-3*phase))}
  }else{
   const dir=dig?1:-1,k=dir*(8*phase*phase*(3-2*phase)-2)
   ctx.globalAlpha=.8+.2*Math.sin(Math.PI*phase)
   ctx.moveTo(-6.6,k-5.6*dir);ctx.lineTo(0,k);ctx.lineTo(6.6,k-5.6*dir)
  }
  ctx.lineWidth=6;ctx.strokeStyle='#062131';ctx.stroke()
  ctx.lineWidth=3.4;ctx.strokeStyle=col;ctx.stroke()
  ctx.globalAlpha=1;ctx.font='bold 12px Inter';ctx.textAlign='center'
  const label=mode==='Cavern'?t.error||'Carve ahead · 70 m across':t.error?t.error:level?'Level · '+((t.cm??t.value)/100).toFixed(2)+' m':t.roof?'Dig ceiling':t.op===34?t.steps?'Dig step':'Dig passage':mode+' · '+(t.wide?'1.2 m':fieldcraft.goods.spade?'50 cm':'35 cm')
  ctx.fillText(label,0,found?41:31);ctx.restore()
 }
 function draw(p){
  if(s.body!==(globalThis.groundId||0)||s.trip){flash=null;dust=[];return}
  paintEffects(p)
  if(!s.walk||panel||typeof trail==='undefined'||globalThis.garden?.walking)return
  if(s.rover?.leveler)buggy.guide(p)
  const mode=trail.spadeMode
  shovelCamera=mode||trail.removing||trail.torchTool||trail.pickaxe?{actor:s,pick:!!trail.pickaxe,time:s.time,third:p.buildThird??s.third,offset:p.shoulder,lens:!!p.ownEye,height:p.h,direction:p.basis[2],
   yaw:s.yaw,pitch:s.tilt||0,revision:m.worldRevision()}:null
  if(globalThis.fieldStation?.tool&&!fieldcraft.placing){
   const a=airPoint()
   if(a){
    const [x,y]=a.hit,post=fieldStation.tool==='Set post'
    footprint(p,{x,y,radius:post?.19:1.45},post?'#ffd27f':'#84ffe2')
   }
  }else if(mode==='Dev'){
   if(trail.editView)worldEdits.overlay(p,rendered)
  }else if(mode==='Dev'&&globalThis.instruments)instruments.inspect(p,m)
  else if(mode)shovelCursor(p,mode,shovelTarget(mode,true))
  if(trail.tin)waterLab.drawTin(p)
 }
 // Map redrawing is explicit. Only revisit tiles touched by the existing
 // journal, never scan planetary terrain every frame.
 function soilTiles(fn){
  const seen=new Set()
  for(const op of rendered){
   const [,x,y,,mat]=op
   if(mat<19||mat>32&&mat!==36&&mat!==37&&mat!==38)continue
   const r=mat===36?23:mat===32||mat===19?8:mat===37?15:strokeSize(op)+5
   for(let i=(x-r)>>3;i<=(x+r)>>3;i++)for(let j=(y-r)>>3;j<=(y+r)>>3;j++){
    const key=i+','+j
    if(seen.has(key))continue
    seen.add(key);fn(i*8,j*8)
   }
  }
 }
 return {journal:()=>log,get shared(){return !!shared},raze,put,smash,headroom,get activityRevision(){return activityRevision},get cursor(){return cursor},resetExperiment,history,redate,relay,grade,mapGrade,godEdit,earthSlip,slipOn,godRiver,shovelRay,rockProbe,sightReach,trench,beamTrace,beamGround,finder,rockWidth,beamStroke,drilled:op=>op[0].startsWith(drilled),drillStroke,drillId,drillEnd,mineTarget,mineGuide,mineFace,strokeId,eraseMany,clearLand,clearedOn,levelSite,levelStroke,till,soilTiles,aerial,airPoint,sizes,sizeOf,resize,strokeSize,sizeSteps,soar,workShovel,scoop:(fill,crafted)=>workShovel(fill?'Fill':'Dig',crafted),campEdit,putAll(ops){if(!m||!ops.length)return false;fieldcraft.prepareImpact?.();submitAll(ops);return true},takeBack,attach,shipImpact,breakThrough,padClear,landingClear,landingSite,revision:()=>m?.worldRevision(),undo,joinFloor,fragments,world,payload,refuse,receive,draw,move,settle,offset,cavity,active:activeTerrain,queued:()=>more||pending.length,brushSpot}
})()
