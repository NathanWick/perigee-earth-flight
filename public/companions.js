// All positions are in the renderer's metre grid, never relative to the camera.
const companions=(()=>{
 const aquatic=t=>lifeProfiles[t]?.habitatType==='aquatic'
 // Creatures live by their own clock (living-clock.js), the player by s.time.
 const alive=()=>globalThis.livingClock?.now()??s.time
 const life=t=>globalThis.livingClock?.at(t)??t
 let tails
 const colors=[['Lagoon','#19e5df'],['Rose','#ff4878'],['Gold','#ffbd32'],['Iris','#a08aff'],['Sky','#43a5ff'],['Lime','#a9ee4f']]
 const key='perigee.bonds.v1'
 // Empty positions survive a release. Other residents keep their exact
 // gate and walk, even if the first of two identical pets leaves.
 const rooms=new Map(),vacated=new Set()
 let nudge=true
 const homing=new Map()
 let records=[],collected=new Set(),selected=0,armed=false,mesh,slots,petKeys,breeds,labels=[],previous=null
 // A coat is an extra colour of the pet's own, 0xRRGGBB. Most have none.
 function fromRecord([id,type,scale,name,color,coat]){
  return {id,type,scale,name,color,...(Number.isInteger(coat)&&coat>=0&&coat<16777216?{coat}:{}),phase:0,motion:0}
 }
 function basic(p){return [p.id,p.type,p.scale,p.name,p.color,...(p.coat!=null?[p.coat]:[])]}
 try{
  nudge=(globalThis.worldVault||localStorage).getItem('perigee.nudge.v1')!=='0'
  const v=JSON.parse((globalThis.worldVault||localStorage).getItem(key))
  if(v&&Array.isArray(v.pets))records=v.pets.filter(row=>Array.isArray(row)&&Number.isInteger(row[0])&&species[row[1]]&&row[2]>0&&row[2]<4&&typeof row[3]==='string'&&colors[row[4]]).map(fromRecord)
  if(typeof park!=='undefined'&&Array.isArray(v?.homes)){
   const map=new Map(records.map(p=>[p.id,p]))
   for(const row of v.homes)if(Array.isArray(row)){
    const [id,i]=row,p=map.get(id)
    if(p&&(park.vacant(i)||park.homeFor(p.type)===i)&&p.house==null)p.house=i
   }
  }
  if(typeof park!=='undefined'&&Array.isArray(v?.walks)){
   const map=new Map(records.map(p=>[p.id,p]))
   for(const row of v.walks)if(Array.isArray(row)){
    const p=map.get(row[0])
    if(p&&p.house==null)park.resume(p,row[1])
   }
  }
  if(Array.isArray(v?.yards)){
   const occupied=new Set()
   for(const row of v.yards){
    if(!Array.isArray(row))continue
    const [id,yard,x,y,a,settled,exiting]=row,r=records.find(p=>p.id===id)
    if(!r||r.house!=null||r.journey||r.yard||typeof yard!=='string'||yard.length>160||
     occupied.has(yard)||![x,y,a].every(Number.isFinite))continue
    Object.assign(r,{yard,x,y,a,settled:!!settled,exiting:!!exiting});occupied.add(yard)
   }
  }
  if(Array.isArray(v?.vacated))for(const i of v.vacated)if(Number.isInteger(i)&&i>=0&&i<56)vacated.add(i)
  if(Array.isArray(v?.rooms))for(const row of v.rooms){
   if(!Array.isArray(row))continue
   const [i,ids]=row
   if(Number.isInteger(i)&&i>=0&&i<56&&Array.isArray(ids)&&ids.length<=4096)rooms.set(i,ids)
  }
  if(v&&Array.isArray(v.eggs))collected=new Set(v.eggs.filter(id=>Number.isInteger(id)&&id>0&&id<=0xffffffff))
 }catch{}
 function save(){
  const gaps=[...rooms].filter(([,ids])=>ids.includes(null)||ids.some((id,k)=>residents.get(id)?.order!==k))
  try{(globalThis.worldVault||localStorage).setItem(key,JSON.stringify({pets:records.map(basic),yards:records.some(r=>r.yard)?records.filter(r=>r.yard).map(r=>[r.id,r.yard,r.x,r.y,r.a||0,!!r.settled,!!r.exiting]):undefined,rooms:gaps.length?gaps:undefined,vacated:vacated.size?[...vacated]:undefined,walks:underway?records.filter(r=>r.journey).map(r=>[r.id,park.checkpoint(r)]):undefined,homes:records.filter(r=>r.house!=null).map(r=>[r.id,r.house]),eggs:[...collected]}))}
  catch{notify('Storage full · Changes kept until reload')}
 }
 const pens=new Map(),residents=new Map(),reservations=new Map()
 let underway=0,saveIn=5,nextDirectory=0
 const tenant=i=>pens.get(i)?.[0]
 const occupancy=i=>pens.get(i)?.length||0
 const reserved=i=>reservations.get(i)?.length||0
 const members=i=>reservations.get(i)||[]
 const span=i=>rooms.get(i)?.length||0
 function arrange(){
  pens.clear();reservations.clear();residents.clear();underway=0
  for(const r of records){
   const i=r.journey?.house??r.house
   if(i==null)continue
   if(!reservations.has(i))reservations.set(i,[])
   r.order=reserved(i)
   reservations.get(i).push(r)
   residents.set(r.id,r)
   if(r.journey){underway++;continue}
   if(!pens.has(i))pens.set(i,[])
   pens.get(i).push(r)
  }
  for(const [i,ids] of rooms){
   if(!reserved(i)&&!herd.span(i)){rooms.delete(i);continue}
   const seen=new Set()
   for(const [n,id] of ids.entries()){
    const r=residents.get(id)
    if(!r||seen.has(id)||(r.house??r.journey?.house)!==i)ids[n]=null
    else seen.add(id)
   }
  }
  for(const [i,list] of reservations){
   const ids=rooms.get(i)||[]
   rooms.set(i,ids)
   for(const r of list){
    let k=ids.indexOf(r.id)
    if(k<0){
     k=ids.indexOf(null)
     if(k<0)k=ids.length
     ids[k]=r.id
    }
    r.penSlot=k
   }
  }
 }
 arrange()
 function start(r,i){
  if(s.riding?.animal===r)dismount(true)
  if(r.house!=null&&!Number.isFinite(r.x))park.pose(r,park.clock(s))
  if(!Number.isFinite(r.x))follow(r,records.indexOf(r),...alpine.local(s),s,0,true)
  const floor=r.house!=null?15:r.floor??mesh.footing(r.x,r.y,(s.feet??mesh.elevation(r.x,r.y))+.82)
  park.depart(r,i,floor)
  if(!sentHome(r))urges.add(r,{go:'home'})
  r.journey.asked=true
 }
 const sentHome=r=>globalThis.urges?.top(r)?.to.go==='home'
 // Whoever has "go home" at the top of its list sets off, whether a punched
 // fox, a game or the player put it there. Taken back, it turns round.
 function heed(){
  let moved=0
  for(const r of records){
   if(r.journey&&!urges.top(r)){
    // One that was under way when the world was saved remembers why.
    if(!r.journey.asked){urges.add(r,{go:'home'});r.journey.asked=true}
    else{delete r.journey;r.key=undefined;moved++}
    continue
   }
   if(r.journey||!sentHome(r))continue
   const i=park.homeFor(r.type)
   if(r.down||r.yard||i==null||r.house===i||s.riding?.animal===r){urges.done(r);continue}
   start(r,i);moved++
  }
  if(moved){arrange();save();refresh()}
 }
 function foxCall(){
  if(s.riding)dismount(true)
  if(!mesh||!s.walk||s.body!==(globalThis.groundId||0)||s.trip)return
  urges.add(records.filter(r=>!r.journey),{go:'home'})
  heed()
  herd.beginTrip(mesh,...alpine.local(s))
  refresh()
  const n=underway+herd.onWay
  if(n)park.offerWalk()
  notify(n?n+(n===1?' animal is':' animals are')+' walking to Pinecrest Zoo':records.length||herd.count?'Everyone is home':'Adopt a pet or choose a herd first')
 }
 function flush(){
  if(underway||records.some(r=>r.yard))save()
  if(herd.marching)herd.save()
 }
 function step(dt){
  if(mesh)urges.tick(mesh)
  if(mesh&&(urges.size||underway))heed()
  if(!mesh||(!underway&&!herd.marching)||!(dt>0))return
  dt=Math.min(dt,.35)
  const time=park.clock(s)
  park.beginWalk()
  let arrived=false
  if(underway){
   for(const r of records)if(r.journey&&park.walk(r,mesh,time,dt))arrived=true
   if(arrived){arrange();save()}
  }
  const walking=herd.marching
  if(walking&&!herd.advance(mesh,time,dt))arrived=true
  if(walking&&!arrived&&time>=nextDirectory){
   nextDirectory=time+1
   if(panel==='zooMap'&&!park.watching)park.updateDirectory()
   if(panel==='bonds')refresh()
  }
  if(arrived){
   refresh()
   if(panel==='bonds')select(selected,true)
   if(panel==='zooMap'&&!park.watching)park.render()
   if(!underway&&!herd.marching)notify('Arrived at Pinecrest Zoo')
  }
  saveIn-=dt
  if(saveIn<=0){saveIn=5;flush()}
 }
 function place(p,i){
  if(!records.includes(p)||p.yard||!park.vacant(i)||reserved(i)||herd.reserved(i)||p.journey)return false
  start(p,i);arrange();save();refresh()
  notify(p.name+' is walking to '+park.name(i))
  return true
 }
 function reclaim(p){
  if(p?.house==null&&!p?.journey)return
  delete p.journey;globalThis.urges?.done(p)
  delete p.house;delete p.penSlot;delete p.penCount;arrange()
  p.x=p.y=p.key=p.floor=p.visualZ=undefined
  save();refresh();openPanel('');notify(p.name+' is coming with you')
 }
 // Releasing at the gate keeps ownership and starts the follower at
 // its last displayed position. Release to the wild stays separate.
 function releaseAt(r){
  const i=r.house
  if(i==null)return false
  const room=park.pen(r)
  if(r.group){
   if(!herd.release(r))return false
  }else{
   if(r.resident){
    if(vacated.has(i)||reserved(i)||herd.reserved(i))return false
    let id
    do{id=1+Math.floor(Math.random()*4294967294)}while(records.some(p=>p.id===id))
    r={...r,id,resident:false,color:records.length%colors.length}
    records.push(r)
   }
   if(!records.includes(r))return false
   selected=records.indexOf(r)
   delete r.house;delete r.penSlot
   r.leaveGate=true;r.key=undefined
  }
  r.visualZ=r.floor=15
  r.gateExit={x:room.x,y:room.y-room.d*.48,size:Math.min(1.6,r.scale,.22*Math.min(room.w,room.d))}
  if(park.types[i]>=0)vacated.add(i)
  arrange();save();refresh()
  return true
 }
 function hatch(id){
  if(collected.has(id))return
  collected.add(id)
  eggCell=null;save();refresh()
  notify('Painted egg found · '+collected.size+' collected')
 }
 // Preserve every removal in the JS world, with a fast direct path for
 // everyday journals. Once the rendering index fills, page it by territory
 // and rebuild on travel or a change to local terrain or animal IDs.
 const removed=new Set()
 let wildCell,eggCell,paging=false
 function clearErased(){
  mesh.clearErased();mesh.clearReborn?.();removed.clear();paging=false;wildCell=null
  if(!globalThis.fieldSession&&(typeof room==="undefined"||!room))globalThis.wildlifeClock?.reapply?.(mesh)
 }
 function eraseAnimal(id){
  if(!id||removed.has(id))return
  removed.add(id)
  if(!paging&&!mesh.eraseAnimal(id))paging=true
  wildCell=null
 }
 // Places that are filled again after a death.
 function restoreAnimals(back){
  const kept=[...removed].filter(id=>!back(id))
  mesh.clearErased();removed.clear();paging=false
  kept.forEach(eraseAnimal);wildCell=null
 }
 function localIds(x,y){
  if(paging){
   const i=Math.floor(x/41),j=Math.floor(y/41),revision=mesh.worldRevision()
   if(!wildCell||wildCell.i!==i||wildCell.j!==j||wildCell.revision!==revision){
    const count=mesh.wildPage(i,j),ids=new Uint32Array(mesh.memory.buffer,mesh.wildKeys(),count)
    mesh.clearErased()
    for(const id of ids)if(removed.has(id))mesh.eraseAnimal(id)
    wildCell={i,j,revision}
   }
  }
  if(!collected.size)return
  const i=Math.floor(x/36),j=Math.floor(y/36)
  if(eggCell&&eggCell.i===i&&eggCell.j===j)return
  const count=mesh.eggPage(i,j),ids=new Uint32Array(mesh.memory.buffer,mesh.eggBuffer(),count)
  for(let k=0;k<count;k++)if(!collected.has(ids[k]))ids[k]=0
  eggCell={i,j}
 }
 function attach(m){
  tails=m.petOffsets&&new Float32Array(m.memory.buffer,m.petOffsets(),8192)
  breeds=m.petBreeds&&new Uint32Array(m.memory.buffer,m.petBreeds(),4096)
  petKeys=m.petKeys&&new Uint32Array(m.memory.buffer,m.petKeys(),4096)
  offered=undefined;mesh=m;slots=new Float32Array(m.memory.buffer,m.petBuffer(),4096*16)
  eggCell=null
  if(m.eggPage)new Uint32Array(m.memory.buffer,m.eggBuffer(),m.eggPage(0,0)).fill(0)
  // Loading a world never initiates a transfer.
  if(typeof park!=='undefined'){park.attach(m);herd.resume()}
 }
 let recallUntil=-1,rally=null,snack,offered,offerUntil=0,server,gestureAt=-10
 function offer(food){
  if(!s.walk||(s.body||0)!==(globalThis.groundId||0)||s.riding||s.rover)return notify('Stand on Earth to offer a snack')
  snack=food;server=s;offerUntil=s.time+20
  openPanel('');notify(food?'Offering '+food.toLowerCase()+' · 20 seconds':'Snack put away')
 }
 function foodAtHand(){
  if(!s.walk||(s.body||0)!==(globalThis.groundId||0)||s.riding||s.rover)return null
  return globalThis.fieldItems?.food||(s===server&&s.time<offerUntil?snack:null)
 }

 const stepGrid=new Map(),paths=new Map()
 const arrivalRange=p=>Math.min(3.5,1.32+.83*p.scale)
 const gap=(a,b)=>Math.min(3.2,1.03+.49*(a.scale+b.scale))
 function call(){
  delete s.tracking
  const total=records.filter(r=>!r.yard&&r.house==null&&!r.journey).length+herd.following
  if(!total){notify(records.length?'Use Companions to bring pets back from the zoo':'Adopt a companion in the field guide');return}
  gestureAt=alive();recallUntil=alive()+7;const [x,y]=alpine.local(s);rally={x,y,angle:s.yaw}
  openPanel('');notify('Calling '+total+(total===1?' companion':' companions'))
 }
 // Stagger shore searches. Fleeing takes priority over food and calls.
 let shoreBudget=0
 function shoreline(p,time,dt,call,free,seed,limit){
  p.thirst=Math.min(1,(p.thirst??.6*seed)+dt*(p.type===19?.0016:.0056))
  const depth=mesh.waterDepth(p.x,p.y),swim=depth>limit
  const heat=mesh.animalHeat(p.x,p.y)
  if(swim||heat>-9){
   p.waterStop=null
   if(time>=(p.escapeAt??0)||swim!==p.swimming){
    const ptr=swim&&mesh.drinkSite(p.x,p.y,p.type,p.scale,p.a,1)
    const dir=swim?(ptr?new Float32Array(mesh.memory.buffer,ptr,3)[2]:p.a):heat
    p.fright={dir,x:p.x+12*Math.cos(dir),y:p.y+12*Math.sin(dir),end:time+1.5,severity:2,kick:0}
    p.escapeAt=time+.94
   }
   p.swimming=swim
   return
  }
  if(p.swimming){p.swimming=false;p.fright=null}
  if(call||p.fright||p.gateExit||!['rest','browse'].includes(p.mode)){
   p.waterStop=null;return
  }
  if(p.thirst>.2&&!p.waterStop&&time>=(p.searchAt??0)&&shoreBudget>0&&(p.mode==='rest'||p.thirst>.4)){
   shoreBudget--;p.searchAt=time+3+seed*3
   const ptr=mesh.drinkSite(p.x,p.y,p.type,p.scale,p.a+time*.31,0)
   if(ptr){
    const [dx,dy,yaw]=new Float32Array(mesh.memory.buffer,ptr,3)
    if(free(p.x+dx,p.y+dy)){
     p.gx=p.x+dx;p.gy=p.y+dy;p.mode='browse';p.route=null;p.planAt=0;p.weave=0
     p.waterStop={x:p.gx,y:p.gy,yaw,end:time+8+Math.hypot(dx,dy)/p.amble}
    }
   }
  }
  if(p.waterStop&&mesh.predatorNear?.(p.type,p.waterStop.x,p.waterStop.y)){p.waterStop=null;p.searchAt=time;p.gx=p.x;p.gy=p.y;p.mode="rest"}
  const site=p.waterStop
  if(!site)return
  if(p.thirst<.08||time>site.end||Math.hypot(p.gx-site.x,p.gy-site.y)>.35){
   p.waterStop=null;return
  }
  if(p.mode==='rest'&&Math.hypot(p.x-site.x,p.y-site.y)<.27){
   const nose=mesh.drinkReach(p.type,p.scale)
   if(mesh.waterDepth(p.x+nose*Math.cos(site.yaw),p.y+nose*Math.sin(site.yaw))<.025){
    p.waterStop=null;return
   }
   p.aim=site.yaw;p.wait=time+.4
   if(Math.cos(p.a-site.yaw)>.94){
    p.sipping=true
    if(p.graze>.75){p.thirst=Math.max(0,p.thirst-.16*dt);p.lastDrink=time}
   }
  }
 }
 function follow(p,i,x,y,q,dt,reset){
  const fish=aquatic(p.type)
  const swimming=fish&&mesh.waterDepth&&(mesh.waterDepth(x,y)>0||mesh.shoreDistance(x,y)<18||mesh.waterDepth(p.x??x,p.y??y)>0)
  const keep=arrivalRange(p),seed=(Math.imul(p.id,2654435761)>>>0)/4294967296
  const side=i%2?1:-1
  // A pet that is downstairs stays downstairs when the pilot climbs.
  const arrival=reset||!Number.isFinite(p.x)||Math.hypot(p.x-x,p.y-y)>animalMotion.recoveryDistance&&!globalThis.urges?.top(p)
  const floor=(!arrival?p.floor:null)??(Number.isFinite(q.feet)?q.feet:mesh.elevation(x,y))
  const limit=!fish&&!p.air&&mesh.drinkReach?mesh.wadeLimit(p.type,p.scale):null
  const free=(u,w)=>{
   if(limit!==null&&!p.swimming&&!p.gateExit&&mesh.waterDepth(u,w)>limit)return false
   if(!p.gateExit&&swimming&&mesh.waterDepth)return mesh.waterDepth(u,w)>.42+.75*p.scale
   const width=Math.min(.49,p.scale*.28)
   const z=mesh.footing(u,w,floor+.82)
   return (p.air||!mesh.solidStep?.(p.x??u,p.y??w,u,w,z,width))&&Math.abs(z-floor)<2.6&&mesh.ceiling(u,w,z)-z>Math.min(3,Math.max(.64,1.4*p.scale))
  }
  p.canStand=free
  const spread=Math.min(24,Math.sqrt(i)*.86)
  if(arrival)delete p.gateExit
  if(arrival||!p.gateExit&&swimming&&!free(p.x,p.y)&&life(q.time)>=(p.checkWater??0)){
   if(swimming)p.checkWater=life(q.time)+.65
   p.floor=undefined;p.visualZ=undefined
   // Once on arrival, distribute behind the landing point. Thereafter the
   // animal owns its world position and turns toward its own destination.
   const r=keep+2.35+spread*.7
   const a=(swimming?seed*6.28:q.yaw)+Math.PI+side*(.53+((i>>1)%4)*.63)+Math.floor(i/8)*2.4
   for(let j=0;j<20;j++){
    const b=a+(j%2?1:-1)*Math.ceil(j/2)*.39
    p.x=x+Math.sin(b)*(r+j*(swimming?.88:.09));p.y=y+Math.cos(b)*(r+j*(swimming?.88:.09))
    if(free(p.x,p.y))break
   }
   p.a=Math.atan2(y-p.y,x-p.x)+seed-.5
  }
  if(arrival||p.key==null){
   animalMotion.init(p,p.id,life(q.time),keep,spread*.54)
  }
  const call=life(q.time)<recallUntil?rally:null
  const prevX=p.x,prevY=p.y
  p.sipping=false
  if(arrival){p.waterStop=null;p.swimming=false;p.escapeAt=0}
  if(limit!==null&&!p.gateExit)shoreline(p,life(q.time),dt,call,free,seed,limit)
  if(dt&&!p.gateExit)animalMotion.alert(p,life(q.time),mesh)
  animalMotion.move(p,life(q.time),x,y,dt,call,free)
  if(!p.gateExit&&(dt||arrival)){
   // Only resolve pet-to-pet overlaps. A walker is never a grid obstacle.
   const bx=Math.floor(p.x/4),by=Math.floor(p.y/4)
   const neighbours=[]
   for(let u=bx-1;u<=bx+1;u++)for(let w=by-1;w<=by+1;w++){
    const bucket=stepGrid.get(u+','+w)
    if(bucket)neighbours.push(...bucket)
   }
   let budget=arrival?Infinity:dt*Math.max(7.5,p.pace+5)
   for(let pass=0;pass<(arrival?5:3);pass++){
    let dirty=false
    for(const other of neighbours){
     const a=p.x-other.x,b=p.y-other.y,d=Math.hypot(a,b),limit=gap(p,other)
     if(d>=limit||Math.abs((p.floor??floor)-(other.floor??floor))>1.6)continue
     let amount=Math.max(1.25-d,Math.min(budget,limit-d+.015))
     if(!arrival&&d>.001&&dt>0){
      const own=things.mass('animal',p),push=amount*own/(own+things.mass('animal',other))
      const tx=other.x-a*push/d,ty=other.y-b*push/d
      if(other.canStand?.(tx,ty)){other.x=tx;other.y=ty;amount-=push}
     }
     const k=amount/(d||1)
     const u=p.x+(d?a*k:side*amount),w=p.y+b*k
     if(free(u,w)){p.x=u;p.y=w;dirty=true;budget=Math.max(0,budget-amount)}
    }
    if(!dirty)break
   }
   // A wall can pin one companion between two others. Search outward from
   // its last step and accept the nearest open arc instead of the player.
   const valid=(u,w)=>free(u,w)&&
    neighbours.every(o=>Math.hypot(u-o.x,w-o.y)>=(arrival?.86*gap(p,o):1.21))
   if((arrival||neighbours.some(o=>Math.hypot(o.x-p.x,o.y-p.y)<1.21))&&!valid(p.x,p.y)){
    search:for(let r=arrival?.18:.042;r<=(arrival?8:.85);r+=arrival?.24:.055)for(let k=0;k<16;k++){
     const a=k*Math.PI/8+seed,u=p.x+r*Math.cos(a),w=p.y+r*Math.sin(a)
     if(valid(u,w)){p.x=u;p.y=w;break search}
    }
   }
  }
  const cell=Math.floor(p.x/4)+','+Math.floor(p.y/4)
  if(!stepGrid.has(cell))stepGrid.set(cell,[])
  stepGrid.get(cell).push(p)
  animalMotion.animate(p,dt,Math.hypot(p.x-prevX,p.y-prevY),false)
 }
 function adopt(type,id,scale,x,y,a,coat){
  if(globalThis.worldContent?.speciesEnabled?.(type)===false)return notify('Enable its wildlife pack first')
  if(!s.walk||s.body!==(globalThis.groundId||0)){notify('Explore Earth on foot to adopt');return}
  if(!id){
   do{id=1+Math.floor(Math.random()*4294967294)}while(records.some(p=>p.id===id))
   scale=lifeProfiles[type].tame
  }
  // Ocean adults can exceed the size of an entire public aquarium.
  // The portable companion uses its catalogue size, as do spawn eggs.
  if(aquatic(type)&&scale>=4)scale=lifeProfiles[type].tame
  const pet=fromRecord([id,type,scale,species[type],records.length%colors.length,coat])
  if(Number.isFinite(x))Object.assign(pet,{x,y,a})
  records.push(pet);selected=records.length-1
  globalThis.lessons?.mark('adopt')
  save();refresh();arm(false)
  if(globalThis.panelDial)panelDial.pet(selected)
  else openPanel('bonds')
 }
 // Back heights in centimetres at unit scale, measured at the seat on
 // each articulated rig. Fins, horns, wing beats and tails are excluded.
 const backs=[
  121,121,107,73,73,102,52,123,107,107,18,8,25, // 0–12
  153,164,124,85,112,26,146,93,18,18,8,14,92,121, // 13–26
  29,21,26,19,63,67,14,15,29,34,38,32,38,22,13, // 27–41
  25,20,33,17,38,22,31,31,29,44,44,48,48,47,47,44,42, // 42–58
  64,65,19,19,22,16,32,35,35,35,46,50,35,46,40,49,49,50,35,35, // 59–78
  48,54,44,37,37,37,39,40,61,52,52,49,44,40,40,62,48,66,43,43,89, // 79–99
  84,84,80,55,62,65,67,75,88,83,93,61,91,60,96,95, // 100–115
  98,113,90,99,108,72,52,120,62,62,106,106,78,90,76,78,123,62,75,68,108, // 116–136
  46,108,88, // 137–139
  27,46,22,32, // 140–143
 ]
 function saddle(r){
  const t=r.type
  const {fly,build}=lifeProfiles[t],air=!!fly,water=aquatic(t)
  // A temporary display scale lets even a ladybird carry an astronaut.
  // Never mutate a pet's stored size or a zoo exhibit's dimensions.
  // One with a home of its own, like the city's dragon, keeps its size.
  const scale=r.home?r.scale:Math.min(3.6,Math.max(r.scale,air?1.48:water?1.52:1.32,['snake','cobra'].includes(wildlife[t-27]?.[1])?2.1:0))
  const back=backs[t]*.01*scale
  // A dragon walks on its own legs, other fliers hover under their rider.
  const lift=t===139?0:air?.56:water?Math.max(.36,.32*scale):Math.max(0,.56-back)
  const width=Math.min(.405,Math.max(.18,scale*(t===13||build==='shell'?.38:air?.148:.223)))
  const jump=Math.sqrt(2*footGravity(s)*animalMotion.profile(t).leap)
  // Longer legs and wings cover more ground.
  const pace=Math.sqrt(Math.max(1,scale/3.6))
  return {animal:r,air,water,scale,back,width,eye:back+lift+.98,jump,pace}
 }
 function dismount(quiet=false){
  if(!s.riding)return
  const rig=s.riding,{animal:r,air}=rig
  const [x,y]=alpine.local(s),z=alpine.height(s)
  // Step to a free flank. Never restore a pre-ride position (even if
  // the ride lasted longer than a temporary animal's spawn timer).
  let u=x,v=y,h=z
  for(const angle of [.94,-.94,.46,-.46,1.56,-1.56,2.55,-2.55,0]){
   const d=1.2+.67*r.scale,a=s.yaw+angle
   const tx=x+d*Math.sin(a),ty=y+d*Math.cos(a)
   const floor=mesh.footing(tx,ty,z+.72)
   if(!s.swim&&(Math.abs(floor-z)>1||mesh.ceiling(tx,ty,floor)<floor+rig.eye||
      mesh.solidHit?.(tx,ty,mesh.elevation(tx,ty),.42,1)))continue
   if(rig.water&&mesh.waterDepth?.(tx,ty)<.42+.75*r.scale)continue
   u=tx;v=ty;h=floor;break
  }
  // It has a place to be. Once its rider is off, it flies back by itself.
  if(r.home)homing.set(r.id,{r,x,y,z:h+s.jump,a:Math.PI/2-s.yaw,start:alive()})
  Object.assign(r,{x:u,y:v,z:h,a:Math.PI/2-s.yaw,motion:0})
  if(r.visitor&&typeof spawnLife!=='undefined')spawnLife.returnMount(r)
  delete s.riding
  if(r.home&&!s.wings&&!s.jump){
   // Too tall to step off beside: down the flank, clear of its feet.
   setGeo(s,HOME_LAT+v/R,HOME_LON+u/(R*Math.cos(HOME_LAT)),s.yaw,0);s.feet=h;s.third=rig.priorThird
  }else if(!quiet&&s.third&&!s.swim&&!s.wings&&!s.jump){
   s.rideExit={rig,start:s.time,x,y,z,angle:s.yaw}
  }else s.third=rig.priorThird
  if(air&&s.wings&&s.jump<.08){s.wings=s.gliding=false;s.jv=0}
  if(records.includes(r)||r.group){
   r.key=undefined;r.motion=0;r.floor=r.visualZ=undefined
   if(r.group)r.leaveGate=true
  }
  if(!quiet){openPanel('');notify('Dismounted · '+(r.name||species[r.type]))}
 }
 // Wild and egg animals can be tried without adoption. Use the same
 // depth-tested ray as adoption. Only the local animal owns the saddle.
 function inspectAim(){
  if(!mesh?.animalAt||!s.walk||(s.body||0)!==(globalThis.groundId||0)||s.riding||s.trip||s.climb||s.exitHop)return
  // One depth-tested ray for the prompt, colour wash and mount button.
  // Its outline is the one on the screen, so the room beside it is too: about
  // a degree and a half, and more for the animal that was meant a moment ago.
  const held=aiming.recall('animal')!==undefined
  const tolerance=24*(held?aiming.grip:1)/900
  const i=mesh.rideAt?mesh.rideAt(tolerance):mesh.animalAt(.5,.5,tolerance)
  if(i===-1)return
  aiming.remember('animal',i)
  const near=mesh.animalDepth()<12
  if(i<-1){
   const r=labels[-2-i]
   if(!r||r.down||r.mount||r.house!=null||r.journey||r.gateExit||r.yard||!near)return
   return {name:r.name||species[r.type],id:r.id,slot:-2-i,ride:true,animal:r}
  }
  const v=new DataView(mesh.memory.buffer,mesh.itemBuffer()+i*32,32)
  const type=v.getInt32(4,true),id=v.getUint32(0,true)
  if(type===512)return {name:'Painted egg',select:'Collect',id}
  if(!species[type])return
  const animal={id,type,name:species[type],scale:v.getFloat32(16,true),color:0,visitor:true}
  return {name:globalThis.wildTraits?.of(animal)?.label||animal.name,id,select:records.some(p=>p.id===id)?null:'Adopt',ride:near,animal}
 }
 function quickRide(){
  if(typeof fieldcraft!=='undefined'&&(fieldcraft.placing||fieldcraft.binding||fieldcraft.seated||fieldcraft.canMove))return false
  if($('interact')?.hidden===false)return false
  const focus=inspectAim()
  if(!focus?.ride)return false
  ride(focus.animal)
  return true
 }
 function aimed(){
  const focus=inspectAim()
  return focus?.ride?focus.animal:null
 }
 function ride(r){
  if(s.rover)return notify("Exit the truck first")
  if(s.riding&&(!r||s.riding.animal===r))return dismount()
  if(!mesh||!s.walk||(s.body||0)!==(globalThis.groundId||0)||s.exitHop||s.climb||s.trip)return notify('Start on foot on Earth')
  if(typeof fieldcraft!=='undefined'&&(fieldcraft.placing||fieldcraft.binding))return notify('Finish building first')
  r??=aimed()
  if(!r){openPanel('bonds');return notify('Pick a pet to ride or aim at a nearby animal')}
  if(!r.home&&globalThis.worldContent?.speciesEnabled?.(r.type)===false)return notify('Enable its wildlife pack first')
  if(r.down||r.journey||r.yard||r.house!=null||r.gateExit)return notify('Bring this animal out of its enclosure first')
  if(r.home){
   // Too big to step up to: the rider climbs on where it stands.
   r.home.out(true)
   setGeo(s,HOME_LAT+r.home.y/R,HOME_LON+r.home.x/(R*Math.cos(HOME_LAT)),s.yaw,0)
   Object.assign(s,{yaw:Math.PI/2-r.home.a,feet:r.home.z,jump:0,jv:0,v:0,east:0,north:0,falling:false})
  }
  const rig=saddle(r),[x,y]=alpine.local(s),z=alpine.height(s)+s.jump
  if(!s.swim&&(mesh.ceiling(x,y,z)<z+rig.eye+.22||
    (typeof fieldcraft!=='undefined'&&fieldcraft.timberCeiling?.(x,y,z)<z+rig.eye+.22)))return notify('Find a spot with more headroom')
  if(s.riding)dismount(true)
  Object.assign(rig,{priorThird:s.rideExit?.rig.priorThird??!!s.third,start:s.time,orbit:0})
  delete s.rideExit
  s.third=true;s.riding=rig
  s.scoped=false;s.dashTime=0
  s.tilt=Math.max(-.15,Math.min(.35,s.tilt))
  if(rig.air&&!s.swim){s.wings=true;s.gliding=s.landLatch=s.falling=false;s.jv=0}
  else if(s.wings){s.wings=s.gliding=false;s.falling=s.jump>.02;s.jv=Math.min(0,s.jv)}
  arm(false);openPanel('')
  const action=typeof pad!=='undefined'&&pad.using?pad.legend('Y dismount · ← camera · RT front'):'Y dismount · V camera · ` front'
  const helm=typeof pad!=='undefined'&&pad.using?pad.legend('A rise · B descend · Y dismount'):'Space rise · C descend · Shift boost · Y dismount'
  notify((r.name||species[r.type])+' · '+(r.type===139?helm:action))
 }
 function frontView(){
  if(!s.riding||s.v>.35)return
  s.third=true;s.scoped=false;s.riding.front=!s.riding.front
 }
 function keeper(id,pen){
  const resident=records.find(r=>r.yard===id)
  const available=records.filter(r=>!r.yard&&!r.down&&!r.journey&&r.house==null&&!r.gateExit&&
   r!==s.riding?.animal&&!aquatic(r.type)&&Math.hypot(r.x-pen.origin[0],r.y-pen.origin[1])<32)
  function assign(r){
   if(resident||!available.includes(r))return
   Object.assign(r,{yard:id,exiting:false,settled:pen.inside(r),penCache:null,route:null})
   r.a??=0
   save();refresh()
   notify(r.name+(r.settled?' moved in':pen.gate.open?' is walking in':' is waiting · Open the pen gate'))
  }
  function release(){
   if(!resident)return
   resident.exiting=true;save()
   notify(pen.gate.open?resident.name+' is leaving':'Open the gate to let '+resident.name+' out')
  }
  return {available,resident,assign,release}
 }
 function stay(r,dt,time){
  if(!r.penCache||time>=r.checkPen||time<r.checkPen-1){
   r.penCache=fieldcraft.surveyPen(r.yard)
   r.checkPen=time+1
  }
  const pen=r.penCache
  if(pen===false)return true // A different save or multiplayer room is active.
  if(!pen){
   // Do not release a resident in the middle of journal replay.
   r.missing=(r.missing||0)+dt
   if(r.missing<2)return true
  }else{
   r.missing=0
   if(!animalPen.walk(r,pen,lifeProfiles[r.type],time,dt))return true
  }
  delete r.yard;delete r.penCache;delete r.activity
  r.exiting=r.settled=false;r.graze=0;r.leaveGate=true;r.key=undefined
  save();refresh();notify(r.name+' is following you')
  return false
 }
 function packet(){
  if(!s.walk||s.body!==(globalThis.groundId||0))return []
  return records.filter(p=>Number.isFinite(p.x)&&p!==s.riding?.animal).map(p=>[...basic(p).slice(0,5),p.x,p.y,p.a,p.motion,...(p.house!=null?[p.house]:[])])
 }
 let windAt
 // Only this player's free animals and the current wildlife simulation
 // accept forces. A camera, a passenger or a network replica has no mass.
 const loose=[]
 function shift(r,dx,dy,spawned,free){
  const x=r.x+dx,y=r.y+dy,w=Math.min(.49,r.scale*.28)
  const z=(spawned?r.z:r.floor)??mesh.elevation(r.x,r.y)
  if(free&&!free(x,y)||mesh.solidStep?.(r.x,r.y,x,y,z,w))return false
  const floor=mesh.footing(x,y,z+.42)
  if(Math.abs(z-floor)>.38||mesh.ceiling(x,y,floor)-floor<Math.min(2,r.scale))return false
  if(typeof fieldcraft!=='undefined'&&fieldcraft.timberBlock){
   const [a,b]=fieldcraft.timberBlock({feet:z},r.x,r.y,dx,dy)
   if(Math.hypot(a-dx,b-dy)>.0001)return false
  }
  r.x=x;r.y=y;r.floor=floor
  if(spawned){
   r.cx+=dx;r.cy+=dy;r.z=r.cz=floor
   r.phase+=Math.hypot(dx,dy)*2.2;r.motion=Math.max(.38,r.motion)
  }
  return true
 }
 function timberBodies(u,v,range=Infinity){
  const bodies=[]
  if(!mesh||(s.body||0)!==(globalThis.groundId||0)||s.trip)return bodies
  function add(x,y,z,k,push,type,who){
   bodies.push({x,y,z,h:1.22*k,r:Math.max(.09,.4*k),mass:things.mass('animal',{type,scale:k}),type,push,...who})
  }
  for(const {r,spawned} of loose){
   if(r.down||Math.hypot(r.x-u,r.y-v)>=range)continue
   add(r.x,r.y,r.visualZ,r.scale,(nx,ny,d,speed)=>{
    if(speed>.72&&!r.fright)r.fright={severity:1,end:alive()+1.6,dir:Math.atan2(ny,nx),x:r.x+nx*8,y:r.y+ny*8,speed:0,kick:0}
    return shift(r,nx*d,ny*d,spawned)?d:0
   },r.type,{ref:r})
  }
  const count=mesh.trailCount?.()||0
  if(count&&mesh.pushWild){
   const view=new DataView(mesh.memory.buffer,mesh.trailTargets(),count*20)
   const sizes=new Float32Array(mesh.memory.buffer,mesh.trailSizes(),count*2)
   const offsets=mesh.trailOffsets&&new Float32Array(mesh.memory.buffer,mesh.trailOffsets(),count*2)
   for(let i=0;i<count;i++){
    const j=i*20,key=view.getUint32(j,true),k=sizes[i*2]
    if(!k||aquatic(view.getInt32(j+4,true)))continue
    const x=view.getFloat32(j+8,true)+(offsets?.[2*i]||0),y=view.getFloat32(j+12,true)+(offsets?.[2*i+1]||0)
    if(Math.hypot(x-u,y-v)>=range)continue
    add(x,y,view.getFloat32(j+16,true)-k*.69,k,
     (nx,ny,d,speed)=>mesh.pushWild(i,key,nx,ny,d,speed),view.getInt32(j+4,true),{index:i,id:key})
   }
  }
  return bodies
 }
 // Animals of the zoo, the farms and the towns live by the clock alone, each in
 // its own place. Somebody strong can still lift one out (things.loose). It
 // falls, lies a moment, and walks back to where the clock has it by then.
 const penned=[],away=new Map()
 let lone=false
 const apart=()=>typeof room!=='undefined'&&room||(s.body||0)!==(globalThis.groundId||0)||!!s.trip
 function astray(r,home,dt){
  const f=away.get(r)
  if(home)Object.assign(f,{x0:r.x,y0:r.y})
  f.seen=s.time
  const n=Math.max(1,Math.ceil(dt*60)),h=dt/n,wet=aquatic(r.type)
  if(f.up)for(let i=0;i<n;i++){
   f.vz=Math.max(-60,f.vz-gravityHere()*h)
   const u=f.x+f.vx*h,v=f.y+f.vy*h
   if(mesh.torchSolid?.(u,v,f.z+.6*r.scale)){f.vx*=-.3;f.vy*=-.3}else{f.x=u;f.y=v}
   f.z+=f.vz*h
   const floor=mesh.footing(f.x,f.y,f.z+.5)
   if(f.z<=floor){
    f.z=floor;f.vz=Math.max(0,-.2*f.vz-.6);const k=Math.exp(-6*h);f.vx*=k;f.vy*=k
    if(Math.hypot(f.vx,f.vy,f.vz)<.35&&s.time-f.held>.3){f.up=false;f.rest=s.time+2;break}
   }
  }else if(s.time>f.rest){
   const dx=f.x0-f.x,dy=f.y0-f.y,d=Math.hypot(dx,dy),step=Math.min(d,(.9+1.6*Math.sqrt(r.scale))*(d>40?2.2:1)*dt)
   if(d<.25||wet){away.delete(r);return}
   f.x+=dx/d*step;f.y+=dy/d*step;f.z=mesh.footing(f.x,f.y,f.z+.9);f.a=Math.atan2(dy,dx);f.phase=(f.phase||0)+step*3.6/r.scale
  }
  const back=!f.up&&s.time>f.rest,kick=f.up?1:0
  Object.assign(r,{x:f.x,y:f.y,z:f.z,a:back?f.a:f.a??=r.a,graze:0,doze:0,sipping:false,motion:back?.8:kick,flat:!back,phase:back?f.phase:s.time*9})
 }
 function lofted(line,far){
  if(apart())return []
  const [big]=globalThis.civic?.dragonHosts?.()||[],list=[]
  // The dragon of the city stands in its square until somebody takes it.
  if(big&&![...away.keys()].some(r=>r.id===civic.dragonId)&&things.beside(line,42,big.x,big.y,big.z+7,8)){
   const {home,...beast}=civic.dragonBeast(),r={...beast,...home,phase:0,motion:0,publicPen:true}
   list.push({...raised(r),limit:42,open:true})
  }
  return list.concat(penned.filter(r=>things.beside(line,far,r.x,r.y,r.z+.6*r.scale,.6*r.scale)).map(raised))
 }
 function raised(r){
  const mid=.61*r.scale,dragon=r.id===globalThis.civic?.dragonId
  return {key:dragon?'dragon':r,name:r.name||species[r.type],kg:things.mass('animal',r),x:r.x,y:r.y,z:r.z,h:2*mid,r:Math.max(.12,.42*r.scale),foot:r.z,open:true,hold(){
   const f={x:r.x,y:r.y,z:r.z,x0:r.x,y0:r.y,vx:0,vy:0,vz:0,a:r.a,held:s.time,up:true,seen:s.time}
   away.set(r,f)
   return {kind:'animal',alive:()=>away.get(r)===f,at:()=>[f.x,f.y,f.z+mid],velocity:()=>[f.vx,f.vy,f.vz],pull:()=>gravityHere(),
    push(d){f.vx+=d[0];f.vy+=d[1];f.vz+=d[2];f.held=s.time;f.up=true}}
  }}
 }
 function prepare(p,config,nearby){
  const survey=p.godSurvey||p.mapPose
  // A survey is a spectator. Keep the simulation, followers, interaction
  // lists and elapsed time anchored to the player, never to the orbit eye.
  const range=(mesh.animalReach?.()??155)+10
  const visible=p.h<(mesh.animalCeiling?.()??210)
  if(survey&&(!visible||(p.body||0)!==(globalThis.groundId||0))){config[130]=0;return}
  const windDt=Math.min(.14,Math.max(0,p.time-(windAt??p.time)))
  if(!survey)windAt=p.time
  labels=[];if(!survey)stepGrid.clear()
  const watch=!survey&&!p.zooCam&&typeof trail!=='undefined'&&trail.beginParty
  if(watch)trail.beginParty()
  const [x,y]=alpine.local(p)
  if(paging||collected.size)localIds(x,y)
  if(!survey){loose.length=0;penned.length=0;if(away.size&&apart())away.clear()}
  const ground=!survey&&s.walk&&!p.zooCam&&!s.rover&&!s.riding&&!s.wings&&!s.swim&&(s.body||0)===(globalThis.groundId||0)&&p.h<2.25
  if(!survey)mesh.contactPilot?.(x,y,config[21],+ground)
  function push(r,owner){
   if(r.down&&owner!==-5)return
   if((owner===-3||away.has(r))&&!survey&&!p.zooCam){if(away.has(r))astray(r,!lone,windDt);penned.push(r)}
   if(owner===-4&&s.riding?.animal.id===r.id)return
   // Reserve the original packet index for saved pets even on dry land.
   if(owner!==-2&&!r.journey&&r.house==null&&owner!==-5&&owner!==-3&&mesh.waterDepth&&aquatic(r.type)&&mesh.waterDepth(r.x,r.y)<.42+.75*r.scale)owner=-2
   // Keep saved pets (and their IDs) in the roster if the platform
   // was destroyed. Never display them standing on a missing deck.
   const home=r.house??(r.journey?.atGate?r.journey.house:null)
   if(home!=null&&typeof park!=='undefined'&&park.destroyed?.(home))owner=-2
   const j=labels.length*16
   if(j>=slots.length)return
   // Slots 13 and 14 are input until the renderer writes the collar.
   // Smooth stair steps, with a tight bound on the separation from terrain.
   const housed=r.house!=null
   const placed=(r.publicPen||owner===-5||owner===-1||owner===-4||housed)&&Number.isFinite(r.x)
   const physical=!survey&&placed&&!r.yard&&(owner===-1||owner===-4)&&!r.journey&&!housed&&!r.air&&!aquatic(r.type)&&!(r.windHeight>.3)
   if(physical&&owner===-4&&ground&&touching)touch(r,null,true)
   let surveyZ
   if(survey){
    if(placed)surveyZ=r.publicPen||owner===-4?r.z:housed?mesh.footing(r.x,r.y,15.06):
      r.visualZ??r.floor??mesh.footing(r.x,r.y,mesh.elevation(r.x,r.y)+.82)
   }else if(r.publicPen||owner===-4||owner===-5)r.visualZ=r.z
   else if(housed){
    r.visualZ=mesh.footing(r.x,r.y,15.06)
   }else if(placed&&!r.journey){
    if(reset&&!r.gateExit&&!r.yard){r.floor=undefined;r.visualZ=undefined}
    const z=mesh.footing(r.x,r.y,(r.floor??config[21]??0)+.82)
    r.floor=z
    const lag=Math.max(-.27,Math.min(.27,(r.visualZ??z)-z))
    r.visualZ=r.swimming?mesh.terrainLevel(r.x,r.y)-Math.min(mesh.waterDepth(r.x,r.y),.54*r.scale):z+lag*Math.exp(-dt*19)
   }
   if(!survey&&placed&&!r.publicPen&&!r.yard&&!r.journey&&!housed&&owner!==-5&&typeof blowLoose==='function'&&
     blowLoose(r,windDt,mesh,r.visualZ,things.mass('animal',r))){
    const floor=mesh.elevation(r.x,r.y)
    r.visualZ=floor+r.windHeight
    if(owner===-4){r.cx=r.x;r.cy=r.y;r.cz=r.z=floor;r.range=0}
   }
   if(physical)loose.push({r,spawned:owner===-4})
   const scale=housed||r.journey?park.displaySize(r):r.gateExit?.size??r.scale
   const skin=owner===-5?r.skinId??r.id:r.id
   const tint=owner===-5?(r.highlight?-1-(r.fatigue||0):r.fatigue||0):r.coat!=null?0x1000000+r.coat:parseInt(colors[r.color][1].slice(1),16)
   slots.set([skin&65535,skin>>>16,r.type,r.x||0,r.y||0,r.a||0,scale,r.phase,r.motion,tint,owner,owner!==-5&&r.doze>.01&&!r.sipping?-r.doze:(r.sipping?2:0)+(r.graze||0),r.glance||0,placed?surveyZ??r.visualZ:0,placed?r.lean||(r.flat?-2:-1):0,0],j)
   if(tails){tails[j/8]=(r.x||0)-slots[j+3];tails[j/8+1]=(r.y||0)-slots[j+4]}
   if(watch&&placed&&!r.publicPen)trail.listMember(r,owner)
   if(petKeys)petKeys[j/16]=r.cutKey||r.id||0
   if(breeds)breeds[j/16]=globalThis.wildTraits?.breed(r)??0
   const exit=s.rideExit
   if(!survey&&exit&&r.id===exit.rig.animal.id&&(!r.group||r===exit.rig.animal)){
    const t=smooth(.1,.68,p.time-exit.start)
    const a=mix(exit.x,r.x,t),b=mix(exit.y,r.y,t)
    slots[j+3]=a;slots[j+4]=b;slots[j+6]=mix(exit.rig.scale,scale,t)
    slots[j+13]=mix(exit.z,slots[j+13],t);slots[j+14]=-1
    if(tails){tails[j/8]=a-slots[j+3];tails[j/8+1]=b-slots[j+4]}
   }
   labels.push(r)
  }
  if(survey){
   const clock=park.clock(p)
   // Named pets must precede the zero-ID residents for wild suppression.
   for(const r of records){
    if(r.down||globalThis.worldContent?.speciesEnabled?.(r.type)===false)continue
    const pose=r.house!=null?park.pose({...r},clock):r
    push(pose,Number.isFinite(pose.x)&&Math.hypot(pose.x-x,pose.y-y)<range?-1:-2)
   }
   if(typeof spawnLife!=='undefined')spawnLife.populate(x,y,push,range,true)
   park.populate(x,y,clock,push,range)
   globalThis.civic?.populate(x,y,clock,push,range)
   if(herd.inZoo)herd.exhibit(x,y,clock,push,range)
   else if(herd.marching)herd.parade(x,y,clock,push,range)
   if(herd.following)herd.survey(push)
   globalThis.scenes?.populate(x,y,push,range)
   config[130]=labels.length
   return
  }
  if(p.zooCam){
   // Never use a spectator position to move another pet or the player.
   const clock=park.clock(p)
   for(const r of records){
    if(r.house!=null)park.pose(r,clock)
    if(r.house!=null||r.journey)push(r,-1)
   }
   park.populate(x,y,clock,push)
   globalThis.games?.populate(x,y,push,150)
   if(herd.inZoo)herd.exhibit(x,y,clock,push)
   else if(herd.marching)herd.parade(x,y,clock,push)
   config[130]=labels.length
   return
  }
  if(previous&&life(p.time)<previous.time)recallUntil=-1
  // Discontinuous travel (including the 620 m/s super sprint). Do not
  // integrate a missed valley as an animal step or slide the pet through it.
  const jump=previous?Math.hypot(x-previous.x,y-previous.y):0
  const crossed=previous?.player===s&&jump>animalMotion.recoveryDistance
  const reset=!previous||previous.player!==s||crossed||(previous.crossed&&jump<1)
  const recovering=crossed||previous?.player===s&&!!previous.crossed&&jump>=1
  if(reset)recallUntil=-1
  const dt=reset?0:Math.max(0,Math.min(.35,life(p.time)-previous.time))
  // No reaction to mouse movement, speed input, jumping or fast travel.
  const elapsed=reset?0:life(p.time)-previous.time
  const touching=ground&&previous?.ground&&elapsed>0&&elapsed<=.35&&jump>0&&jump<=elapsed*17+.025
  const dx=touching?x-previous.x:0,dy=touching?y-previous.y:0
  function touch(r,free,spawned=false){
   if(!mesh.brush(r.x,r.y,r.a,r.scale,x,y,dx,dy,elapsed))return
   const floor=config[21]
   if(Math.abs(mesh.footing(r.x,r.y,floor+1.05)-floor)>.62)return
   shift(r,config[235],config[236],spawned,free)
  }
  const food=foodAtHand()
  if(offered!==food){
   if(food)gestureAt=alive()
   offered=food
   if(mesh.offerFood)for(let i=0;i<species.length;i++)mesh.offerFood(i,+(!!food&&animalMotion.profile(i).snack===food))
  }
  // Plan against everyone at the start of the tick, including pets
  // that have not yet moved. Keep contacts in a second, live index.
  shoreBudget=2
  paths.clear()
  if(s.walk&&!reset)for(const a of records){
   if(a.house!=null||a.journey||a.yard||a.down||a===s.riding?.animal||!Number.isFinite(a.x))continue
   const cell=Math.floor(a.x/4)+','+Math.floor(a.y/4)
   if(!paths.has(cell))paths.set(cell,[])
   const {x,y,id,a:angle,scale,mode,type,traits,dog,cat,air,aquatic,pace,floor}=a
   paths.get(cell).push({x,y,id,a:angle,scale,mode,type,traits,dog,cat,air,aquatic,pace,floor})
  }
  animalMotion.begin(touching&&nudge?touch:null,x,y,life(p.time),reset,paths,food)
  previous=s.walk?{player:s,x,y,time:life(p.time),crossed:recovering,ground}:null
  const clock=typeof park!=='undefined'?park.clock(p):life(p.time)
  let walking=0
  const riding=s.riding
  function saddleSlot(){
   const j=labels.length*16
   if(j>=slots.length)return
   const {animal:r,scale,back}=riding
   // The seat and rendering camera share one interpolated footprint.
   // The mounted animal replaces its follower slot and never resolves
   // collisions with its own rider or gets a second wind impulse.
   r.x=x;r.y=y;r.a=Math.PI/2-(p.yaw-(s.third||riding.gaze?riding.orbit:0))
   r.phase=(s.stride||0)*.51/riding.pace+life(p.time)*(riding.air?1.33:riding.water?.78:.14)
   r.motion=Math.min(1,p.speed/4)
   const bottom=config[21]+p.h-.98-back
   if(petKeys)petKeys[j/16]=r.id||0
   if(breeds)breeds[j/16]=globalThis.wildTraits?.breed(r)??0
   slots.set([r.id&65535,r.id>>>16,r.type,x,y,r.a,scale,r.phase,r.motion,0,-6,0,riding.bank||0,bottom,-1,0],j)
   if(tails){tails[j/8]=x-slots[j+3];tails[j/8+1]=y-slots[j+4]}
   labels.push(r)
  }
  if(riding&&!riding.animal.group)saddleSlot()
  // On their way home: up, across and down again into the place they left.
  for(const [id,f] of homing){
   const {r}=f,{home}=r,t=life(p.time)-f.start,far=Math.hypot(home.x-f.x,home.y-f.y),length=Math.min(40,7+far/45)
   if(!(t>=0&&t<length)||r===riding?.animal){homing.delete(id);continue}
   const j=labels.length*16
   if(j>=slots.length)break
   const u=smooth(2,length-2,t),lift=Math.min(60,20+far*.1)*smooth(0,3,t)*smooth(length,length-4,t)
   const way=far>4?Math.atan2(home.y-f.y,home.x-f.x):home.a,turn=(a,b,k)=>a+k*Math.atan2(Math.sin(b-a),Math.cos(b-a))
   const [u0,v0,h]=[mix(f.x,home.x,u),mix(f.y,home.y,u),mix(f.z,home.z,u)+lift],a=turn(turn(f.a,way,smooth(0,3,t)),home.a,smooth(length-4,length,t))
   if(petKeys)petKeys[j/16]=id
   if(breeds)breeds[j/16]=0
   slots.set([id&65535,id>>>16,r.type,u0,v0,a,r.scale,t*1.33,1,0,-6,0,0,Math.max(h,mesh.elevation(u0,v0)),-1,0],j)
   if(tails){tails[j/8]=u0-slots[j+3];tails[j/8+1]=v0-slots[j+4]}
   labels.push({...r,x:u0,y:v0,z:h,mount:true})
  }
  if(s.walk)for(const r of records){
   if(r.down||riding?.animal===r||r.house!=null||r.journey||r.yard||globalThis.worldContent?.speciesEnabled?.(r.type)===false)continue
   follow(r,walking++,x,y,s,dt,reset&&!r.leaveGate)
   r.leaveGate=false
  }
  records.forEach(r=>{
   if(r.down||riding?.animal===r||globalThis.worldContent?.speciesEnabled?.(r.type)===false)return
   if(r.house!=null){
    park.pose(r,clock);push(r,-1)
    return
   }
   if(r.journey){push(r,-1);return}
   if(r.yard&&stay(r,dt,life(p.time))){
    if(r.penCache&&Math.hypot(x-r.x,y-r.y)<range){
     r.floor??=r.penCache.origin[2]
     push(r,-1)
    }else push(r,-2)
    return
   }
   if(s.walk&&r.yard)follow(r,walking++,x,y,s,dt,reset)
   push(r,s.walk?-1:-2)
  })
  // The animal under a friend moves with its rider, in the air as well.
  for(const [peer,,t] of nearby){
   const held=peer.a[24],j=labels.length*16
   if(held?.[0]!==3||!held[4]||j>=slots.length)continue
   const [,,eye,type,scale,id]=held,way=crewMotion.pose(peer)
   const [e,n]=crewVector(p,peer),u=x+e,v=y+n,{yaw}=way
   const gait=peer.mountGait??(peer.mountGait={time:life(p.time),phase:0})
   gait.phase+=Math.min(.3,Math.max(0,life(p.time)-gait.time))*(.24+Math.min(1,way.v/4)*3.7);gait.time=life(p.time)
   const z=mesh.elevation(u,v)+way.h+way.lift+eye-.98-backs[type]*.01*scale
   if(petKeys)petKeys[j/16]=id
   if(breeds)breeds[j/16]=globalThis.wildTraits?.breed({id,type})??0
   slots.set([id&65535,id>>>16,type,u,v,Math.PI/2-yaw,scale,gait.phase,Math.min(1,way.v/4),0,-6,0,0,z,-1,0],j)
   if(tails){tails[j/8]=u-slots[j+3];tails[j/8+1]=v-slots[j+4]}
   labels.push({id,type,scale,x:u,y:v,z,mount:true})
  }
  // A place in the square is empty while its owner is out.
  const resident=globalThis.civic?.dragonId
  if(resident)civic.dragonOut(riding?.animal.id===resident||homing.has(resident)||[...away.keys()].some(r=>r.id===resident)||
   typeof peers!=='undefined'&&[...peers.values()].some(q=>q.a[24]?.[0]===3&&q.a[24][5]===resident))
  for(const [peer,index,t] of nearby){
   const prior=peer.priorPets??(peer.priorPets=new Map((peer.from[17]||[]).map(r=>[r[0],r])))
   for(const data of peer.a[17]||[]){
    const [id,type,scale,name,color,u,v,a,motion,house]=data
    const old=prior.get(id)
    const blend=old&&old[9]===house&&Math.hypot(old[5]-u,old[6]-v)<40?t:1
    const memory=peer.strides??(peer.strides=new Map())
    const gait=memory.get(id)??{time:life(p.time),phase:(id%173)*.033}
    const pace=blend<1?mix(old[8],motion,t):motion
    const heading=blend<1?a+Math.atan2(Math.sin(old[7]-a),Math.cos(old[7]-a))*(1-t):a
    gait.phase+=Math.min(.3,Math.max(0,life(p.time)-gait.time))*(.24+pace*3.7)
    gait.time=life(p.time);memory.set(id,gait)
    push({id,type,scale,name,color,house,x:blend<1?mix(old[5],u,t):u,y:blend<1?mix(old[6],v,t):v,a:heading,phase:gait.phase,motion:pace},index)
   }
  }
  // A zero ID marks the end of the named pet range in the wildlife engine.
  if(riding?.animal.group)saddleSlot()
  if(typeof spawnLife!=='undefined'&&p.body===(globalThis.groundId||0))spawnLife.populate(x,y,push,range)
  if(typeof park!=='undefined'&&p.body===(globalThis.groundId||0)&&visible){
   park.populate(x,y,clock,push,range)
   globalThis.civic?.populate(x,y,clock,push,range)
  }
  if(herd.inZoo&&p.body===(globalThis.groundId||0))herd.exhibit(x,y,clock,push,range)
  else if(herd.marching&&p.body===(globalThis.groundId||0))herd.parade(x,y,clock,push,range)
  if(herd.following&&s.walk&&s.body===(globalThis.groundId||0))herd.move(mesh,x,y,dt,reset,alive()<recallUntil?rally:null,push)
  if(p.body===(globalThis.groundId||0))globalThis.games?.populate(x,y,push,range)
  if(p.body===(globalThis.groundId||0))globalThis.scenes?.populate(x,y,push,range)
  // One that was carried farther than its own place can be seen from.
  lone=true;for(const [r,f] of away)if(f.seen!==s.time)push(r,r.id===globalThis.civic?.dragonId?-6:-3);lone=false
  for(const [peer,index,t] of nearby)herd.remote(peer,index,t,push,x,y,life(p.time))
  if(watch&&p.body===(globalThis.groundId||0))trail.populate(x,y,dt,push,follow)
  config[130]=labels.length
 }
 function draw(p){
  if(hidden||p.body!==(globalThis.groundId||0)||p.h>160||s.trip||!mesh)return
  const [x,y]=alpine.local(p)
  const age=alive()-gestureAt,calling=alive()<recallUntil
  const leash=s.walk&&!panel&&(armed||keys.KeyL)
  const hand=[W*.66,H*.91]
  if(s.walk&&!panel&&!s.third&&age>=0&&age<.92){
   const lift=Math.sin(age*Math.PI/.92),scale=H/720
   hand[1]=H+scale*(60-190*lift)
   ctx.save()
   ctx.translate(...hand);ctx.scale(scale,scale)
   ctx.rotate(calling?.41*Math.sin(13*age):.72*lift)
   ctx.lineCap='round'
   function finger(x,y,u,v,w,color){
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke()
   }
   finger(30,250,0,24,54,'#2b4451')
   finger(0,31,-2,-5,50,'#995537')
   for(let i=0;i<4;i++){
    const x=i*12-19
    finger(x,0,x*1.25,-31-(i===1||i===2?8:0)+9*Math.sin(age*15),11,'#d49368')
   }
   finger(-17,9,-34,-14,15,'#ce8757')
   if(!calling&&offered)finger(-15,-13,5,-16,21,'#dfad4e')
   ctx.restore()
  }
  for(let i=0;i<labels.length;i++){
   const j=i*16,r=labels[i]
   if(s.riding?.animal===r||r.mount)continue
   if(r.group||r.resident)break
   if(i>8&&Math.hypot(r.x-x,r.y-y)>5)continue
   if(!slots[j+15]||Math.hypot(r.x-x,r.y-y)>36)continue
   const pt=pointInView(p,r.x-x,r.y-y,slots[j+14]+.19-alpine.height(p)-p.h)
   if(pt&&leash&&!r.yard&&r.house==null&&!r.journey&&i<8){
    const end=pointInView(p,r.x-x,r.y-y,slots[j+14]-.26*r.scale-alpine.height(p)-p.h)
    if(end){
     ctx.save();ctx.beginPath();ctx.moveTo(...hand)
     ctx.quadraticCurveTo((hand[0]+end[0])/2,Math.max(hand[1],end[1])+15*dpr,end[0],end[1])
     ctx.strokeStyle='#482d20';ctx.lineWidth=3*dpr;ctx.stroke()
     ctx.strokeStyle='#f1c77d';ctx.lineWidth=1.5*dpr;ctx.stroke();ctx.restore()
    }
   }
   if(pt)tag(pt[0],Math.max(26*dpr,pt[1]),r.name,colors[r.color][1])
  }
 }
 function refresh(){
  const roaming=records.filter(p=>!p.yard&&p.house==null&&!p.journey).length
  $('callPets').textContent=roaming===records.length?'Call all pets':'Call roaming pets'
  const returning=underway+herd.onWay
  $('foxTitle').textContent=returning?'Walking to Pinecrest Zoo':'Punch a fox to send pets home'
  $('foxHint').textContent=returning?returning+(returning===1?' animal on the way':' animals on the way'):'Aim at a nearby red or fennec fox with the axe or sword equipped. '+(typeof pad!=='undefined'&&pad.using?pad.legend('Press RT.'):typeof mobileDisplay!=='undefined'&&mobileDisplay?'Tap Punch.':'Click or press X.')
  $('takeHerd').hidden=!herd.inZoo&&!herd.marching
  $('petCount').textContent=returning?'Walking home':herd.following?(roaming+herd.following)+' following':records.length?records.length+(records.length===1?' pet':' pets'):'Adopt'
  $('eggCount').textContent=collected.size
  $('bondButton').classList.toggle('hasPets',records.length+herd.count>0)
  $('bondButton').title=records.length?'Companions (K) · Hold L and click to add':'Hold L and click an animal or egg'
 }
 function arm(on){
  armed=on
  document.body.classList.toggle('leashing',on)
  $('leashPrompt').hidden=!on
 }
 function portrait(icon,t){
  icon.className='portrait'
  icon.style.backgroundPosition=(t%12)*100/11+'% '+Math.floor(t/12)*100/11+'%'
 }
 function advanced(on){
  $('namePanel').hidden=$('petExtras').hidden=!on
  $('petMore').textContent=on?'Less':'More options'
  $('petMore').setAttribute('aria-expanded',String(on))
 }
 function select(i,keepName=false){
  selected=i
  const pet=records[i]
  $('petEdit').hidden=!pet
  $('petList').hidden=records.length<2
  $('callPets').hidden=!records.length&&!herd.count
  $('petList').replaceChildren(...records.map((p,j)=>{
   const btn=lineElement('button',p.name+(p.yard?' · Animal pen':p.journey?' · Walking to '+park.number(p.journey.house):p.house!=null?' · Zoo '+park.number(p.house):''))
   const icon=document.createElement('i');portrait(icon,p.type);btn.prepend?.(icon)
   btn.type='button';btn.style.setProperty('--band',colors[p.color][1])
   btn.setAttribute('aria-pressed',String(j===selected))
   btn.onclick=()=>select(j)
   return btn
  }))
  $('drawerTag').textContent='COMPANIONS  ·  '+(records.length+herd.count)
  for(const n of herd.sizes)$('herd'+n).setAttribute('aria-pressed',String(herd.count===n))
  $('herdMixed').setAttribute('aria-pressed',String(herd.kind<0))
  $('herdMatch').disabled=!pet
  $('herdMatch').textContent=pet?'Match '+pet.name:'Match pet'
  $('herdMatch').setAttribute('aria-pressed',String(!!pet&&herd.kind===pet.type))
  const herdCounts=[[herd.following,'following'],[herd.onWay,'walking home'],[herd.count-herd.following-herd.onWay,'in zoo']].filter(([n])=>n).map(([n,status])=>n+' '+status).join(' · ')
  $('herdHelp').textContent=(herd.count?herdCounts+' · '+(herd.kind<0?'Mixed wildlife':species[herd.kind]):'Herd off')+'  /  '+records.length+(records.length===1?' personal pet':' personal pets')
  if(!pet)return
  portrait($('petPicture'),pet.type)
  $('petTitle').textContent=pet.name
  $('petCard').style.setProperty('--band',colors[pet.color][1])
  const snack=animalMotion.profile(pet.type).snack
  $('petSnack').hidden=!snack||!!pet.journey||pet.house!=null||!!pet.yard
  $('petSnack').textContent=snack?'Offer '+snack.toLowerCase():''
  $('petSnack').setAttribute('data-food',snack)
  $('petSnack').onclick=()=>offer(snack)
  const activity=pet.route?'Finding a way around':pet.mode==='rest'?pet.attention==='social'?'With a friend':pet.attention==='treat'?'Eating':pet.attention==='inspect'?({sniff:'Sniffing',stalk:'Investigating',graze:'Grazing',browse:'Browsing',watch:'Watching',nectar:'Sipping'}[pet.traits?.activity]||'Foraging'):pet.attention==='watch'?'Watching':'Resting':({follow:'Catching up',browse:'Exploring',come:'Answering your call'})[pet.mode]
  $('petKind').textContent=pet.yard?'Animal pen · '+(pet.activity||'Resident'):pet.journey?'Walking to '+park.name(pet.journey.house):pet.house!=null?'Zoo '+park.number(pet.house)+' · '+park.habitats[pet.house]:species[pet.type]+(activity?' · '+activity:'')
  const riding=s.riding?.animal===pet
  $('ridePet').hidden=!!pet.yard||!!pet.journey||pet.house!=null
  $('ridePet').textContent=riding?'Dismount':'Ride'
  $('petKind').textContent=riding?species[pet.type]+' · Riding':$('petKind').textContent
  $('watchPet').hidden=!pet.journey&&pet.house==null
  $('watchPet').textContent=pet.journey?'Watch the walk home':'Watch at home'
  $('housePet').hidden=!!pet.yard||!!pet.journey
  $('housePet').textContent=pet.house!=null?'Visit house '+park.number(pet.house):'Move to zoo'
  $('bringPet').hidden=pet.house==null&&!pet.journey
  $('petRelease').hidden=!!pet.yard||pet.house!=null||!!pet.journey
  if(!riding&&!pet.yard&&!pet.journey&&pet.house==null)$('petKind').textContent=activity||(pet.name===species[pet.type]?'Your friend':species[pet.type])
  if(!keepName)$('petName').value=pet.name
  for(const [j,b] of [...$('bands').children].entries())b.setAttribute('aria-pressed',String(j===pet.color))
 }
 function menu(){
  advanced(false);arm(false);refresh();select(Math.min(selected,records.length-1))
 }
 function pointer(e){
  if(!s.walk||s.body!==(globalThis.groundId||0)||!mesh||e.button!==0||(!armed&&!keys.KeyL))return false
  e.preventDefault()
  const rect=canvas.getBoundingClientRect(),locked=document.pointerLockElement===canvas
  const u=locked?.5:(e.clientX-rect.left)/rect.width,v=locked?.5:(e.clientY-rect.top)/rect.height
  const idx=mesh.animalAt(u,v,(e.pointerType==='touch'?18:9)/rect.height)
  if(idx<0){notify(e.pointerType==='gamepad'?'Center the dot on an animal or egg':'Click an animal or egg in view');return true}
  const view=new DataView(mesh.memory.buffer,mesh.itemBuffer()+idx*32,32)
  const id=view.getUint32(0,true),type=view.getInt32(4,true)
  const offset=mesh.itemOffsets&&new Float32Array(mesh.memory.buffer,mesh.itemOffsets()+idx*8,2)
  const x=view.getFloat32(8,true)+(offset?.[0]||0),y=view.getFloat32(12,true)+(offset?.[1]||0)
  const scale=view.getFloat32(16,true),a=view.getFloat32(20,true)
  if(type===512){hatch(id);if(!keys.KeyL)arm(false);return true}
  if(records.some(p=>p.id===id))return true
  if(typeof trail!=="undefined"&&trail.captureAllowed&&!trail.captureAllowed(id,x,y))return true
  if(typeof spawnLife!=='undefined')spawnLife.adopt(id)
  sight(type);adopt(type,id,scale,x,y,a)
  return true
 }
 function bind(){
  $('petMore').onclick=()=>{
   advanced($('petExtras').hidden)
   if(!$('petExtras').hidden)($('petEdit').hidden?$('petZoo'):$('petName')).focus?.()
  }
  for(const food of ['Hay','Leaves','Seeds','Fish','Meat','Nectar','Plankton','Put away']){
   const b=document.createElement('button');b.textContent=food
   if(food!=='Put away')b.setAttribute('data-food',food)
   b.onclick=()=>offer(food==='Put away'?null:food)
   $('petTreats').append(b)
  }
  $('takeHerd').onclick=()=>{herd.bring();menu()}
  window.addEventListener('pagehide',flush)
  refresh()
  for(const [i,[name,hex]] of colors.entries()){
   const b=document.createElement('button')
   b.type='button';b.setAttribute('aria-label',name+' collar');b.title=name;b.style.setProperty('--band',hex)
   b.onclick=()=>{
    records[selected].color=i
    $('petCard').style.setProperty('--band',hex)
    $('petList').children[selected]?.style.setProperty('--band',hex)
    for(const btn of $('bands').children)btn.setAttribute('aria-pressed',String(btn===b))
    save()
   }
   $('bands').append(b)
  }
  $('petEdit').onsubmit=e=>{
   e.preventDefault()
   const pet=records[selected]
   pet.name=$('petName').value.trim()||species[pet.type]
   save();openPanel('');notify(pet.name+(pet.journey?' · Walking home':pet.house==null?' is following you':' · Zoo '+park.number(pet.house)))
  }
  $('ridePet').onclick=()=>ride(records[selected])
  $('watchPet').onclick=()=>park.watch(records[selected])
  $('housePet').onclick=()=>{
   const pet=records[selected];if(!pet)return
   pet.name=$('petName').value.trim()||pet.name;save()
   if(pet.house!=null)park.travel(pet.house,pet)
   else park.directory(pet)
  }
  $('bringPet').onclick=()=>reclaim(records[selected])
  $('petRelease').onclick=()=>{
   if(s.riding?.animal===records[selected])dismount(true)
   const [r]=records.splice(selected,1)
   save();refresh();openPanel('');notify(r.name+' returned to the wild')
  }
  $('bondButton').onclick=()=>{if(armed){arm(false);return}togglePanel('bonds')}
  $('pickPet').onclick=()=>{openPanel('');arm(true)}
  for(const n of herd.sizes)$('herd'+n).onclick=()=>{herd.set(n,herd.kind);menu()}
  $('herdMixed').onclick=()=>{herd.set(herd.count||300,-1);menu()}
  $('herdMatch').onclick=()=>{if(records[selected]){herd.set(herd.count||300,records[selected].type);menu()}}
  $('petNudge').checked=nudge
  $('petNudge').onchange=()=>{
   nudge=$('petNudge').checked
   try{(globalThis.worldVault||localStorage).setItem('perigee.nudge.v1',nudge?'1':'0')}catch{}
  }
  $('callPets').onclick=call
  $('findPets').onclick=()=>fieldGuide.open('animals')
  const orbit=handlers.KeyR
  handlers.KeyR=()=>s.walk&&s.body===(globalThis.groundId||0)?call():orbit()
  const coast=handlers.KeyK
  handlers.KeyK=()=>s.walk&&s.body===(globalThis.groundId||0)?togglePanel('bonds'):coast()
  const landing=handlers.KeyL
  handlers.KeyL=()=>{
   if(!s.walk)return landing()
   if(s.body!==(globalThis.groundId||0))return
   if(panel)openPanel('')
   keys.KeyL=true;arm(true)
  }
  window.addEventListener('keyup',e=>{if(e.code==='KeyL')arm(false)})
  window.addEventListener('blur',()=>arm(false))
 }
 function losePatient(id){
  const i=records.findIndex(r=>r.id===id&&r.down)
  if(i<0)return
  records.splice(i,1);selected=Math.max(0,Math.min(selected,records.length-1));save();refresh()
 }
 return {lofted,get paged(){return paging},get pets(){return records},get selected(){return selected},get eggs(){return collected.size},get nudging(){return nudge},colors,select,losePatient,patient:id=>records.find(r=>r.id===id),shove:(r,dx,dy)=>shift(r,dx,dy,!!r.visitor),foodAtHand,frontView,keeper,inspectAim,quickRide,eraseAnimal,restoreAnimals,clearErased,timberBodies,ride,dismount,reserved,span,members,get returning(){return underway+herd.onWay},releaseAt,vacated:i=>vacated.has(i),foxCall,step,flush,squad:()=>records.filter(p=>!p.yard&&p.house==null&&!p.journey).map(({name,type,scale})=>({name,type,scale})),tenant,occupancy,place,reclaim,adopt,call,attach,prepare,draw,packet,menu,pointer,arm,bind,follow,get armed(){return armed}}
})()
companions.bind()
