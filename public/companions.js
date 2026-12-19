// All positions are in the renderer's metre grid, never relative to the camera.
const companions=(()=>{
 let tails
 const colors=[['Lagoon','#19e5df'],['Rose','#ff4878'],['Gold','#ffbd32'],['Iris','#a08aff'],['Sky','#43a5ff'],['Lime','#a9ee4f']]
 const key='perigee.bonds.v1'
 let nudge=false
 let records=[],collected=new Set(),selected=0,armed=false,mesh,slots,lookup,labels=[],previous=null
 function fromRecord([id,type,scale,name,color]){
  return {id,type,scale,name,color,phase:0,motion:0}
 }
 function basic(p){return [p.id,p.type,p.scale,p.name,p.color]}
 try{
  nudge=(globalThis.worldVault||localStorage).getItem('perigee.nudge.v1')==='1'
  const v=JSON.parse((globalThis.worldVault||localStorage).getItem(key))
  if(v&&Array.isArray(v.pets))records=v.pets.filter(row=>Array.isArray(row)&&Number.isInteger(row[0])&&species[row[1]]&&row[2]>0&&row[2]<4&&typeof row[3]==='string'&&colors[row[4]]).map(fromRecord)
  if(typeof park!=='undefined'&&Array.isArray(v?.homes)){
   const map=new Map(records.map(p=>[p.id,p]))
   for(const row of v.homes)if(Array.isArray(row)){
    const [id,i]=row,p=map.get(id)
    if(p&&park.vacant(i)&&p.house==null)p.house=i
   }
  }
  if(v&&Array.isArray(v.eggs))collected=new Set(v.eggs.slice(-4096).filter(Number.isInteger))
 }catch{}
 function save(){
  try{(globalThis.worldVault||localStorage).setItem(key,JSON.stringify({pets:records.map(basic),homes:records.filter(r=>r.house!=null).map(r=>[r.id,r.house]),eggs:[...collected].slice(-4096)}))}
  catch{notify('Storage full · Changes kept until reload')}
 }
 const tenant=i=>records.find(r=>r.house===i)
 function arrange(){
  const groups=new Map()
  for(const p of records)if(p.house!=null){
   if(!groups.has(p.house))groups.set(p.house,[])
   groups.get(p.house).push(p)
  }
  for(const group of groups.values())group.forEach((r,j)=>{r.penSlot=j;r.penCount=group.length})
 }
 arrange()
 function houseAll(){
  if(typeof park==='undefined')return
  // Keep every existing assignment and use the least occupied pen first.
  const free=park.types.map((t,i)=>t<0?i:-1).filter(i=>i>=0)
  const sizes=park.types.map(()=>0)
  for(const r of records)if(r.house!=null)sizes[r.house]++
  let moved=0
  for(const r of records)if(r.house==null){
   r.house=free.reduce((a,b)=>sizes[a]<=sizes[b]?a:b)
   sizes[r.house]++;moved++
  }
  if(moved){
   arrange()
   for(const p of records)park.pose(p,park.clock(s))
   save()
  }
  if(herd.count)herd.parked(true)
  refresh()
 }
 function place(p,i){
  if(!records.includes(p)||!park.vacant(i)||tenant(i))return false
  p.house=i;arrange()
  park.pose(p,s.time)
  save();refresh()
  return true
 }
 function reclaim(p){
  if(p?.house==null)return
  delete p.house;delete p.penSlot;delete p.penCount;arrange()
  p.x=p.y=p.key=p.floor=p.visualZ=undefined
  save();refresh();openPanel('');notify(p.name+' is coming with you')
 }
 function hatch(id){
  if(collected.has(id))return
  collected.add(id)
  if(collected.size>4096)collected.delete(collected.values().next().value)
  syncEggs();save();refresh()
  notify('Painted egg found · '+collected.size+' collected')
 }
 function syncEggs(){
  if(!lookup)return
  lookup.fill(0)
  for(const id of collected){
   let n=id&8191
   while(lookup[n])n=(n+1)&8191
   lookup[n]=id
  }
 }
 function attach(m){
  tails=m.petOffsets&&new Float32Array(m.memory.buffer,m.petOffsets(),8192)
  mesh=m;slots=new Float32Array(m.memory.buffer,m.petBuffer(),4096*16)
  lookup=new Uint32Array(m.memory.buffer,m.eggBuffer(),8192)
  // Run the move once. Reclaimed companions remain with their owner after a reload.
  if(typeof park!=='undefined'){
   try{
    const version='perigee.zoo.settled.v1'
    if(!(globalThis.worldVault||localStorage).getItem(version)){houseAll();(globalThis.worldVault||localStorage).setItem(version,'1')}
   }catch{}
  }
  syncEggs()
 }
 let recallUntil=-1,rally=null
 const stepGrid=new Map()
 const arrivalRange=p=>Math.min(3.5,1.32+.83*p.scale)
 const gap=(a,b)=>Math.min(3.2,1.03+.49*(a.scale+b.scale))
 function call(){
  delete s.tracking
  const total=records.filter(r=>r.house==null).length+(herd.inZoo?0:herd.count)
  if(!total){notify(records.length?'Use Companions to bring pets back from the zoo':'Adopt a companion in the field guide');return}
  recallUntil=s.time+7;const [x,y]=alpine.local(s);rally={x,y,angle:s.yaw}
  openPanel('');notify('Calling '+total+(total===1?' companion':' companions'))
 }
 function follow(p,i,x,y,q,dt,reset){
  const fish=p.type===12||p.type===24||p.type>=27&&p.type<=58||p.type===77
  const swimming=fish&&mesh.waterDepth&&(mesh.waterDepth(x,y)>0||mesh.shoreDistance(x,y)<18||mesh.waterDepth(p.x??x,p.y??y)>0)
  const keep=arrivalRange(p),seed=(Math.imul(p.id,2654435761)>>>0)/4294967296
  const side=i%2?1:-1
  // A pet that is downstairs stays downstairs when the pilot climbs.
  const arrival=reset||!Number.isFinite(p.x)||Math.hypot(p.x-x,p.y-y)>58
  const floor=(!arrival?p.floor:null)??(Number.isFinite(q.feet)?q.feet:mesh.elevation(x,y))
  const free=(u,w)=>{
   if(swimming&&mesh.waterDepth)return mesh.waterDepth(u,w)>.42+.75*p.scale
   if(!p.air&&mesh.petTrunk?.(u,w,Math.min(.49,p.scale*.28)))return false
   const z=mesh.footing(u,w,floor+.82)
   return Math.abs(z-floor)<2.6&&mesh.ceiling(u,w,z)-z>Math.min(3,Math.max(.64,1.4*p.scale))
  }
  const spread=Math.min(24,Math.sqrt(i)*.86)
  if(arrival||swimming&&!free(p.x,p.y)&&q.time>=(p.checkWater??0)){
   if(swimming)p.checkWater=q.time+.65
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
   animalMotion.init(p,p.id,q.time,keep,spread*.54)
  }
  const call=q.time<recallUntil?rally:null
  const prevX=p.x,prevY=p.y
  animalMotion.move(p,q.time,x,y,dt,call,free)
  if(dt||arrival){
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
     if(d>=limit)continue
     const amount=Math.max(1.25-d,Math.min(budget,limit-d+.015)),k=amount/(d||1)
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
 function adopt(type,id,scale,x,y,a){
  if(!s.walk||s.body!==0){notify('Explore Earth on foot to adopt');return}
  if(!id){
   do{id=1+Math.floor(Math.random()*4294967294)}while(records.some(p=>p.id===id))
   scale=wildlife[type-27]?.[2]??[1,1.16,1.4,.75,1,1.25,.5,1.5,.98,.84,1,.16,1,1,1,1,1,1,1,1,1,.5,.9,.26,1,1,1.35][type]
  }
  const pet=fromRecord([id,type,scale,species[type],records.length%colors.length])
  if(Number.isFinite(x))Object.assign(pet,{x,y,a})
  records.push(pet);selected=records.length-1
  save();refresh();arm(false);openPanel('bonds')
 }
 function packet(){
  if(!s.walk||s.body!==0)return []
  return records.filter(p=>Number.isFinite(p.x)).map(p=>[...basic(p),p.x,p.y,p.a,p.motion,...(p.house!=null?[p.house]:[])])
 }
 let windAt
 function prepare(p,config,nearby){
  const windDt=Math.min(.14,Math.max(0,p.time-(windAt??p.time)))
  windAt=p.time
  labels=[];stepGrid.clear()
  const watch=typeof trail!=='undefined'&&trail.beginParty
  if(watch)trail.beginParty()
  const [x,y]=alpine.local(p)
  function push(r,owner){
   if(r.down&&owner!==-5)return
   // Reserve the original packet index for saved pets even on dry land.
   if(r.house==null&&owner!==-5&&owner!==-3&&mesh.waterDepth&&(r.type===12||r.type===24||r.type>=27&&r.type<=58||r.type===77)&&mesh.waterDepth(r.x,r.y)<.42+.75*r.scale)owner=-2
   const j=labels.length*16
   if(j>=slots.length)return
   // Slots 13 and 14 are input until the renderer writes the collar.
   // Smooth stair steps, with a tight bound on the separation from terrain.
   const housed=r.house!=null
   const placed=(owner===-5||owner===-1||owner===-4||housed)&&Number.isFinite(r.x)
   if(owner===-4||owner===-5)r.visualZ=r.z
   else if(housed){
    r.visualZ=mesh.footing(r.x,r.y,15.06)
   }else if(placed){
    if(reset){r.floor=undefined;r.visualZ=undefined}
    const z=mesh.footing(r.x,r.y,(r.floor??config[21]??0)+.82)
    r.floor=z
    const lag=Math.max(-.27,Math.min(.27,(r.visualZ??z)-z))
    r.visualZ=z+lag*Math.exp(-dt*19)
   }
   if(placed&&!housed&&owner!==-5&&typeof blowLoose==='function'&&
     blowLoose(r,windDt,mesh,r.visualZ,.7+.3*r.scale)){
    const floor=mesh.elevation(r.x,r.y)
    r.visualZ=floor+r.windHeight
    if(owner===-4){r.cx=r.x;r.cy=r.y;r.cz=r.z=floor;r.range=0}
   }
   slots.set([r.id&65535,r.id>>>16,r.type,r.x||0,r.y||0,r.a||0,housed?Math.min(1.6,r.scale):r.scale,r.phase,r.motion,parseInt(colors[r.color][1].slice(1),16),owner,r.graze||0,r.glance||0,placed?r.visualZ:0,placed?-1:0,0],j)
   if(tails){tails[j/8]=(r.x||0)-slots[j+3];tails[j/8+1]=(r.y||0)-slots[j+4]}
   if(watch&&placed)trail.listMember(r,owner)
   labels.push(r)
  }
  if(previous&&p.time<previous.time)recallUntil=-1
  // Discontinuous travel (including the 620 m/s super sprint). Do not
  // integrate a missed valley as an animal step or slide the pet through it.
  const jump=previous?Math.hypot(x-previous.x,y-previous.y):0
  const crossed=previous?.player===s&&jump>24
  const reset=!previous||previous.player!==s||crossed||(previous.crossed&&jump<1)
  const recovering=crossed||previous?.player===s&&!!previous.crossed&&jump>=1
  if(reset)recallUntil=-1
  const dt=reset?0:Math.max(0,Math.min(.35,p.time-previous.time))
  // No reaction to mouse movement, speed input, jumping or fast travel.
  const elapsed=reset?0:p.time-previous.time
  const contact=nudge&&s.walk&&p.h<2.25&&elapsed>0&&elapsed<=.35&&jump>0&&jump<=elapsed*12+.025
  const dx=contact?x-previous.x:0,dy=contact?y-previous.y:0
  animalMotion.begin(contact?(r,free)=>{
   if(!mesh.brush(r.x,r.y,r.a,r.scale,x,y,dx,dy,elapsed))return
   const u=r.x+config[235],v=r.y+config[236],floor=config[21]
   if(Math.abs(mesh.footing(r.x,r.y,floor+1.05)-floor)>.62||!free(u,v))return
   if(mesh.petTrunk(u,v,Math.min(.49,r.scale*.28)))return
   r.x=u;r.y=v
  }:null)
  previous=s.walk?{player:s,x,y,time:p.time,crossed:recovering}:null
  const clock=typeof park!=='undefined'?park.clock(p):p.time
  let walking=0
  records.forEach(r=>{
   if(r.down)return
   if(r.house!=null){
    park.pose(r,clock);push(r,-1)
    return
   }
   if(s.walk)follow(r,walking++,x,y,s,dt,reset)
   push(r,s.walk?-1:-2)
  })
  for(const [peer,index,t] of nearby){
   const prior=peer.priorPets??(peer.priorPets=new Map((peer.from[17]||[]).map(r=>[r[0],r])))
   for(const data of peer.a[17]||[]){
    const [id,type,scale,name,color,u,v,a,motion,house]=data
    const old=prior.get(id)
    const blend=old&&old[9]===house&&Math.hypot(old[5]-u,old[6]-v)<40?t:1
    const memory=peer.strides??(peer.strides=new Map())
    const gait=memory.get(id)??{time:p.time,phase:(id%173)*.033}
    const pace=blend<1?mix(old[8],motion,t):motion
    const heading=blend<1?a+Math.atan2(Math.sin(old[7]-a),Math.cos(old[7]-a))*(1-t):a
    gait.phase+=Math.min(.3,Math.max(0,p.time-gait.time))*(.24+pace*3.7)
    gait.time=p.time;memory.set(id,gait)
    push({id,type,scale,name,color,house,x:blend<1?mix(old[5],u,t):u,y:blend<1?mix(old[6],v,t):v,a:heading,phase:gait.phase,motion:pace},index)
   }
  }
  if(typeof spawnLife!=='undefined'&&p.body===0)spawnLife.populate(x,y,push)
  if(typeof park!=='undefined'&&p.body===0&&p.h<100)park.populate(x,y,clock,push)
  if(herd.inZoo&&p.body===0)herd.exhibit(x,y,clock,push)
  else if(s.walk&&s.body===0)herd.move(mesh,x,y,dt,reset,s.time<recallUntil?rally:null,push)
  for(const [peer,index,t] of nearby)herd.remote(peer,index,t,push,x,y,p.time)
  if(watch&&p.body===0)trail.populate(x,y,dt,push,follow)
  config[130]=labels.length
 }
 function draw(p){
  if(hidden||p.body!==0||p.h>160||s.trip||!mesh)return
  const [x,y]=alpine.local(p)
  for(let i=0;i<labels.length;i++){
   const j=i*16,r=labels[i]
   if(r.group||r.resident)break
   if(i>8&&Math.hypot(r.x-x,r.y-y)>5)continue
   if(!slots[j+15]||Math.hypot(r.x-x,r.y-y)>36)continue
   const pt=pointInView(p,r.x-x,r.y-y,slots[j+14]+.19-alpine.height(p)-p.h)
   if(pt)tag(pt[0],Math.max(26*dpr,pt[1]),r.name,colors[r.color][1])
  }
 }
 function refresh(){
  const roaming=records.filter(p=>p.house==null).length
  $('callPets').textContent=roaming===records.length?'Call all pets':'Call roaming pets'
  $('houseAll').disabled=!roaming&&(!herd.count||herd.inZoo)
  $('takeHerd').hidden=!herd.inZoo
  $('petCount').textContent=herd.count&&!herd.inZoo?(roaming+herd.count)+' following':records.length?records.length+(records.length===1?' pet':' pets'):'Adopt'
  $('eggCount').textContent=collected.size
  $('bondButton').classList.toggle('hasPets',records.length+herd.count>0)
  $('bondButton').title=records.length?'Companions (K) · Hold L and click to add':'Hold L and click an animal or egg'
 }
 function arm(on){
  armed=on
  document.body.classList.toggle('leashing',on)
  $('leashPrompt').hidden=!on
 }
 function select(i){
  selected=i
  const pet=records[i]
  $('petEdit').hidden=!pet
  $('petList').replaceChildren(...records.map((p,j)=>{
   const btn=lineElement('button',p.name+(p.house!=null?' · Zoo '+park.number(p.house):''))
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
  $('herdHelp').textContent=(herd.count?herd.count+(herd.inZoo?' in zoo':' following')+' · '+(herd.kind<0?'Mixed wildlife':species[herd.kind]):'Herd off')+'  /  '+records.length+(records.length===1?' personal pet':' personal pets')
  if(!pet)return
  const activity=pet.route?'Finding a way around':pet.mode==='rest'?pet.attention==='inspect'?(pet.dog?'Sniffing':pet.cat?'Investigating':'Foraging'):pet.attention==='watch'?'Watching':'Resting':({follow:'Catching up',browse:'Exploring',come:'Answering your call'})[pet.mode]
  $('petKind').textContent=species[pet.type]+(pet.house!=null?' · Zoo '+park.number(pet.house):activity?' · '+activity:'')
  $('housePet').textContent=pet.house!=null?'Visit house '+park.number(pet.house):'Move to zoo'
  $('bringPet').hidden=pet.house==null
  $('petRelease').hidden=pet.house!=null
  $('petSave').textContent=pet.house!=null?'Save name & collar':'Save & roam'
  $('petName').value=pet.name
  for(const [j,b] of [...$('bands').children].entries())b.setAttribute('aria-pressed',String(j===pet.color))
 }
 function menu(){
  arm(false);refresh();select(Math.min(selected,records.length-1))
 }
 function pointer(e){
  if(!s.walk||s.body!==0||!mesh||e.button!==0||(!armed&&!keys.KeyL))return false
  e.preventDefault()
  const rect=canvas.getBoundingClientRect(),locked=document.pointerLockElement===canvas
  const u=locked?.5:(e.clientX-rect.left)/rect.width,v=locked?.5:(e.clientY-rect.top)/rect.height
  const idx=mesh.animalAt(u,v,(e.pointerType==='touch'?18:9)/rect.height)
  if(idx<0){notify(e.pointerType==='gamepad'?'Center the dot on an animal or egg':'Click an animal or egg in view');return true}
  const view=new DataView(mesh.memory.buffer,mesh.itemBuffer()+idx*32,32)
  const id=view.getUint32(0,true),type=view.getInt32(4,true),x=view.getFloat32(8,true),y=view.getFloat32(12,true)
  const scale=view.getFloat32(16,true),a=view.getFloat32(20,true)
  if(type===512){hatch(id);if(!keys.KeyL)arm(false);return true}
  if(records.some(p=>p.id===id))return true
  if(typeof trail!=="undefined"&&trail.captureAllowed&&!trail.captureAllowed(id,x,y))return true
  if(typeof spawnLife!=='undefined')spawnLife.adopt(id)
  sight(type);adopt(type,id,scale,x,y,a)
  return true
 }
 function bind(){
  $('houseAll').onclick=()=>{houseAll();menu();notify('Moved to Pinecrest Zoo · Visit from the directory')}
  $('takeHerd').onclick=()=>{herd.parked(false);menu()}
  refresh()
  for(const [i,[name,hex]] of colors.entries()){
   const b=document.createElement('button')
   b.type='button';b.setAttribute('aria-label',name+' collar');b.title=name;b.style.setProperty('--band',hex)
   b.onclick=()=>{
    records[selected].color=i
    for(const btn of $('bands').children)btn.setAttribute('aria-pressed',String(btn===b))
    save()
   }
   $('bands').append(b)
  }
  $('petEdit').onsubmit=e=>{
   e.preventDefault()
   const pet=records[selected]
   pet.name=$('petName').value.trim()||species[pet.type]
   save();openPanel('');notify(pet.name+(pet.house==null?' is following you':' · Zoo '+park.number(pet.house)))
  }
  $('housePet').onclick=()=>{
   const pet=records[selected];if(!pet)return
   pet.name=$('petName').value.trim()||pet.name;save()
   if(pet.house!=null)park.travel(pet.house)
   else park.directory(pet)
  }
  $('bringPet').onclick=()=>reclaim(records[selected])
  $('petRelease').onclick=()=>{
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
  $('findPets').onclick=()=>openPanel('guideBook')
  const orbit=handlers.KeyR
  handlers.KeyR=()=>s.walk&&s.body===0?call():orbit()
  const coast=handlers.KeyK
  handlers.KeyK=()=>s.walk&&s.body===0?togglePanel('bonds'):coast()
  const landing=handlers.KeyL
  handlers.KeyL=()=>{
   if(!s.walk)return landing()
   if(s.body!==0)return
   if(panel)openPanel('')
   keys.KeyL=true;arm(true)
  }
  window.addEventListener('keyup',e=>{if(e.code==='KeyL')arm(false)})
  window.addEventListener('blur',()=>arm(false))
 }
 return {squad:()=>records.filter(p=>p.house==null).map(({name,type,scale})=>({name,type,scale})),tenant,place,reclaim,adopt,call,attach,prepare,draw,packet,menu,pointer,arm,bind,follow,get armed(){return armed}}
})()
companions.bind()
