// All positions are in the renderer's metre grid, never relative to the camera.
const companions=(()=>{
 const colors=[['Lagoon','#19e5df'],['Rose','#ff4878'],['Gold','#ffbd32'],['Iris','#a08aff'],['Sky','#43a5ff'],['Lime','#a9ee4f']]
 const key='perigee.bonds.v1'
 let records=[],collected=new Set(),selected=0,armed=false,mesh,slots,lookup,labels=[],previous=null
 function fromRecord([id,type,scale,name,color]){
  return {id,type,scale,name,color,phase:0,motion:0}
 }
 function basic(p){return [p.id,p.type,p.scale,p.name,p.color]}
 try{
  const v=JSON.parse(localStorage.getItem(key))
  if(v&&Array.isArray(v.pets))records=v.pets.filter(row=>Array.isArray(row)&&Number.isInteger(row[0])&&species[row[1]]&&row[2]>0&&row[2]<4&&typeof row[3]==='string'&&colors[row[4]]).map(fromRecord)
  if(v&&Array.isArray(v.eggs))collected=new Set(v.eggs.slice(-4096).filter(Number.isInteger))
 }catch{}
 function save(){
  try{localStorage.setItem(key,JSON.stringify({pets:records.map(basic),eggs:[...collected].slice(-4096)}))}
  catch{notify('Storage full · Changes kept until reload')}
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
  mesh=m;slots=new Float32Array(m.memory.buffer,m.petBuffer(),4096*16)
  lookup=new Uint32Array(m.memory.buffer,m.eggBuffer(),8192)
  syncEggs()
 }
 let recallUntil=-1,callAngle=0
 const stepGrid=new Map()
 const clearance=p=>Math.min(6,Math.max(2.65,1.9+1.22*p.scale,p.type===1?4.7:0))
 const gap=(a,b)=>Math.min(3.2,1.03+.49*(a.scale+b.scale))
 const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
 function call(){
  delete s.tracking
  const total=records.length+herd.count
  if(!total){notify('Adopt a companion in the field guide');return}
  recallUntil=s.time+7;callAngle=s.yaw
  for(const r of records)r.goal=null
  openPanel('');notify('Calling '+total+(total===1?' companion':' companions'))
 }
 function follow(p,i,x,y,q,dt,reset){
  const v=Math.hypot(q.east||0,q.north||0),moving=v>1.1,called=q.time<recallUntil
  const seed=(Math.imul(p.id,2654435761)>>>0)/4294967296,slot=i*2.399963
  const keep=clearance(p),spread=Math.min(24,Math.sqrt(i)*.86)
  const radius=(called?.45:1.1)+keep+spread
  const travel=Math.atan2(-q.east,-q.north)
  if(reset||p.bearing==null)p.bearing=moving?travel:q.yaw
  if(moving)p.bearing+=wrap(travel-p.bearing)*(1-Math.exp(-dt*(3.5+seed)))
  // Fixed, staggered lanes around the direction of travel. Turning the head
  // does not rotate the animals. Choose opposite flanks when backing up.
  const side=i%2?1:-1,lane=side*(.54+((i>>1)%3)*.62)
  const offset=Math.abs(wrap(p.bearing-q.yaw))<.83?.48:0
  const floor=Number.isFinite(q.feet)?q.feet:mesh.elevation(x,y)
  const free=(u,w)=>{
   const z=mesh.footing(u,w,floor+1.05)
   return Math.abs(z-floor)<2.6&&mesh.ceiling(u,w,z)-z>1.27
  }
  function target(a,r){
   for(let j=0;j<12;j++){
    const b=a+(j%2?1:-1)*Math.ceil(j/2)*.49
    const k=Math.max(keep+.2,r+(j>8?1.2:0)),u=x+Math.sin(b)*k,w=y+Math.cos(b)*k
    if(free(u,w))return [u,w]
   }
   return Number.isFinite(p.x)&&!reset?[p.x,p.y]:[x+Math.sin(a)*r,y+Math.cos(a)*r]
  }
  let dist=Math.hypot(x-p.x,y-p.y)
  if(reset||!Number.isFinite(dist)){
   ;[p.x,p.y]=target(q.yaw+Math.PI+lane,radius)
   p.a=Math.atan2(y-p.y,x-p.x);p.goal=null;p.stuck=0;dist=radius
  }
  // Each animal picks an independent destination in world space, pauses,
  // then chooses another. Camera motion alone never changes the destination.
  if(moving||called||q.tracking){
   const dir=q.tracking&&!moving?p.bearing+Math.PI+lane:called?callAngle+.38+slot:p.bearing+lane+side*offset+.13*Math.sin(q.time*.83+seed*17)
   p.goal=target(dir,radius+(called?0:.41*Math.sin(seed*16+q.time*.9)))
   p.until=0
  }else if(!p.goal||q.time>p.until||dist>radius+5){
   const n=(p.wander||0)+1;p.wander=n
   const angle=Math.atan2(p.x-x,p.y-y)+side*(.39+seed*.93)*Math.sin(n*2.1+seed*8)
   p.goal=target(angle,radius+.6+1.7*Math.sin(n+seed*8))
   p.until=q.time+3.4+seed*3.3+Math.sin(n*3.47)*1.4
  }
  let dx=p.goal[0]-p.x,dy=p.goal[1]-p.y
  if(dist<keep+1.3&&dist>.001){
   const f=(keep+1.3-dist)*4/dist
   dx+=(p.x-x)*f;dy+=(p.y-y)*f
  }
  const d=Math.hypot(dx,dy),speed=called?9:dist>radius+2?7:1.36+seed*1.43
  const length=d<.17?0:Math.min(d,dt*(speed+v+Math.max(0,d-5)*1.6))
  let advanced=0
  if(length>0){
   for(const angle of [0,.66,-.66,1.32,-1.32]){
    const a=Math.cos(angle),b=Math.sin(angle)
    const u=p.x+(dx*a-dy*b)*length/d,w=p.y+(dy*a+dx*b)*length/d
    if(!free(u,w))continue
    p.x=u;p.y=w;advanced=length

    break
   }
  }
  p.stuck=length&&!advanced?(p.stuck||0)+dt:0
  if(p.stuck>1.5||Math.hypot(p.x-x,p.y-y)>radius+(v>12?2.6:16)){
   ;[p.x,p.y]=p.goal;p.goal=null;p.stuck=0
  }
  if(dt||reset||p.oldX==null){
   // Every occupant stays in its bucket. Resolve the final step as well as
   // the steering goal so a reversal cannot carry the camera into an elk.
   const bx=Math.floor(p.x/4),by=Math.floor(p.y/4)
   const neighbours=[]
   for(let u=bx-1;u<=bx+1;u++)for(let w=by-1;w<=by+1;w++){
    const bucket=stepGrid.get(u+','+w)
    if(bucket)neighbours.push(...bucket)
   }
   for(let pass=0;pass<5;pass++){
    let dirty=false
    for(const other of neighbours){
     const a=p.x-other.x,b=p.y-other.y,d=Math.hypot(a,b),limit=gap(p,other)
     if(d>=limit)continue
     const k=(limit-d+.015)/(d||1),u=p.x+(d?a*k:side*limit),w=p.y+b*k
     if(free(u,w)){p.x=u;p.y=w;dirty=true}
    }
    const a=Math.atan2(p.x-x,p.y-y)
    if(Math.hypot(p.x-x,p.y-y)<keep){
     ;[p.x,p.y]=target(a,keep+.25);dirty=true
     if(Math.hypot(p.x-x,p.y-y)<keep){p.x=x+Math.sin(a)*keep;p.y=y+Math.cos(a)*keep}
    }
    if(!dirty)break
   }
   // A wall can pin one companion between two others. Search outward from
   // its last step and accept the nearest open arc instead of the player.
   const valid=(u,w)=>Math.hypot(u-x,w-y)>=keep-.001&&free(u,w)&&
    neighbours.every(o=>Math.hypot(u-o.x,w-o.y)>=.86*gap(p,o))
   if(!valid(p.x,p.y)){
    search:for(let r=.18;r<=8;r+=.24)for(let k=0;k<16;k++){
     const a=k*Math.PI/8+seed,u=p.x+r*Math.cos(a),w=p.y+r*Math.sin(a)
     if(valid(u,w)){p.x=u;p.y=w;break search}
    }
   }
   const moved=Math.hypot(p.x-p.oldX,p.y-p.oldY)
   if(dt&&!reset&&Number.isFinite(moved)){
    advanced=moved
    const facing=moved>.004?Math.atan2(p.y-p.oldY,p.x-p.oldX):called?Math.atan2(y-p.y,x-p.x):p.a+.18*Math.sin(q.time*1.8+seed*20)
    p.a=wrap(p.a+wrap(facing-p.a)*(1-Math.exp(-dt*(moved>.004?10:called?5:1.4))))
   }
   p.oldX=p.x;p.oldY=p.y
  }
  const cell=Math.floor(p.x/4)+','+Math.floor(p.y/4)
  if(!stepGrid.has(cell))stepGrid.set(cell,[])
  stepGrid.get(cell).push(p)
  p.motion=mix(p.motion,sat(advanced/Math.max(.001,dt)/3),1-Math.exp(-dt*8))
  p.phase+=dt*(.38+3.7*p.motion)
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
  return records.filter(p=>Number.isFinite(p.x)).map(p=>[...basic(p),p.x,p.y,p.a,p.motion])
 }
 function prepare(p,config,nearby){
  labels=[];stepGrid.clear()
  const [x,y]=alpine.local(p)
  function push(r,owner){
   const j=labels.length*16
   if(j>=slots.length)return
   slots.set([r.id&65535,r.id>>>16,r.type,r.x||0,r.y||0,r.a||0,r.scale,r.phase,r.motion,parseInt(colors[r.color][1].slice(1),16),owner,0,0,+!!r.group,0,0],j)
   labels.push(r)
  }
  if(previous&&s.time<previous.time)recallUntil=-1
  const reset=!previous||previous.player!==s||Math.hypot(x-previous.x,y-previous.y)>300
  const dt=reset?0:Math.max(0,Math.min(.35,s.time-previous.time))
  previous=s.walk?{player:s,x,y,time:s.time}:null
  records.forEach((r,i)=>{
   if(s.walk)follow(r,i,x,y,s,dt,reset)
   push(r,s.walk?-1:-2)
  })
  for(const [peer,index,t] of nearby){
   const prior=peer.priorPets??(peer.priorPets=new Map((peer.from[17]||[]).map(r=>[r[0],r])))
   for(const data of peer.a[17]||[]){
    const [id,type,scale,name,color,u,v,a,motion]=data
    const old=prior.get(id)
    const blend=old&&Math.hypot(old[5]-u,old[6]-v)<40?t:1
    push({id,type,scale,name,color,x:blend<1?mix(old[5],u,t):u,y:blend<1?mix(old[6],v,t):v,a,phase:p.time*(.44+motion*3.8),motion},index)
   }
  }
  if(s.walk&&s.body===0)herd.move(mesh,x,y,dt,reset,s.time<recallUntil,callAngle,push)
  for(const [peer,index,t] of nearby)herd.remote(peer,index,t,push,x,y,p.time)
  config[130]=labels.length
 }
 function draw(p){
  if(hidden||p.body!==0||p.h>160||s.trip||!mesh)return
  const [x,y]=alpine.local(p)
  for(let i=0;i<labels.length;i++){
   const j=i*16,r=labels[i]
   if(r.group)break
   if(i>8&&Math.hypot(r.x-x,r.y-y)>5)continue
   if(!slots[j+15]||Math.hypot(r.x-x,r.y-y)>36)continue
   const pt=pointInView(p,r.x-x,r.y-y,slots[j+14]+.19-alpine.height(p)-p.h)
   if(pt)tag(pt[0],Math.max(26*dpr,pt[1]),r.name,colors[r.color][1])
  }
 }
 function refresh(){
  $('petCount').textContent=herd.count?(records.length+herd.count)+' following':records.length?records.length+(records.length===1?' pet':' pets'):'Adopt'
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
   const btn=lineElement('button',p.name)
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
  $('herdHelp').textContent=(herd.count?herd.count+' · '+(herd.kind<0?'Mixed wildlife':species[herd.kind]):'Herd off')+'  /  '+records.length+(records.length===1?' personal pet':' personal pets')
  if(!pet)return
  $('petKind').textContent=species[pet.type]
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
  sight(type);adopt(type,id,scale,x,y,a)
  return true
 }
 function bind(){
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
   save();openPanel('');notify(pet.name+' is following you')
  }
  $('petRelease').onclick=()=>{
   const [r]=records.splice(selected,1)
   save();refresh();openPanel('');notify(r.name+' returned to the wild')
  }
  $('bondButton').onclick=()=>{if(armed){arm(false);return}togglePanel('bonds')}
  $('pickPet').onclick=()=>{openPanel('');arm(true)}
  for(const n of herd.sizes)$('herd'+n).onclick=()=>{herd.set(n,herd.kind);menu()}
  $('herdMixed').onclick=()=>{herd.set(herd.count||300,-1);menu()}
  $('herdMatch').onclick=()=>{if(records[selected]){herd.set(herd.count||300,records[selected].type);menu()}}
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
 return {adopt,call,attach,prepare,draw,packet,menu,pointer,arm,bind,follow,get armed(){return armed}}
})()
companions.bind()
