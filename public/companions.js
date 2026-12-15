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
  if(v&&Array.isArray(v.pets))records=v.pets.slice(0,3).filter(row=>Array.isArray(row)&&Number.isInteger(row[0])&&species[row[1]]&&row[2]>0&&row[2]<4&&typeof row[3]==='string'&&colors[row[4]]).map(fromRecord)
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
  mesh=m;slots=new Float32Array(m.memory.buffer,m.petBuffer(),36*16)
  lookup=new Uint32Array(m.memory.buffer,m.eggBuffer(),8192)
  syncEggs()
 }
 function follow(p,i,x,y,q,dt,reset){
  const vx=q.east||0,vy=q.north||0,v=Math.hypot(vx,vy)
  const moving=v>.45
  const sx=moving?vx/v:Math.sin(q.yaw),sy=moving?vy/v:Math.cos(q.yaw)
  const spacing=p.type===13||p.type===14?1.56:p.type===12?1.25:p.type===11||p.type===23?.63:1
  const f=moving?-(2.6+i*.75)*spacing:3.65*spacing+(i===2?2.3:0)
  const side=(i===2?0:(i?-1:1))*(moving?1.48:1.86)*spacing
  let tx=x+f*sx+side*sy,ty=y+f*sy-side*sx
  // Reject steep ledges, walls and drops when choosing the resting spot.
  if(mesh&&!moving){
   const ground=Number.isFinite(q.feet)?q.feet:mesh.elevation(x,y)
   for(let j=0;j<5;j++){
    const u=x+(tx-x)*(1-j*.14),w=y+(ty-y)*(1-j*.14)
    const floor=mesh.footing(u,w,ground+1.25)
    if(Math.abs(floor-ground)<2.4&&mesh.ceiling(u,w,floor)-floor>1.45){tx=u;ty=w;break}
    if(j===4){tx=x+sx*1.7;ty=y+sy*1.7}
   }
  }
  if(reset||!Number.isFinite(p.x)){
   p.x=tx;p.y=ty;p.a=Math.atan2(y-ty,x-tx)
  }
  const dx=tx-p.x,dy=ty-p.y,d=Math.hypot(dx,dy)
  // Damp the last few steps. The sprint catch-up keeps the physical lead short.
  const gain=1-Math.exp(-dt*(4+.65*v))
  const distance=Math.min(d*gain,dt*(6.4+v+Math.max(0,d-6)*2))
  const u=d>.105?distance/d:0
  p.x+=dx*u;p.y+=dy*u
  if(Math.hypot(x-p.x,y-p.y)>Math.hypot(f,side)+2.5&&v>12){p.x=tx;p.y=ty}
  const aim=moving?Math.atan2(vy,vx):d>.65?Math.atan2(dy,dx):Math.atan2(y-p.y,x-p.x)+.45
  p.a+=Math.atan2(Math.sin(aim-p.a),Math.cos(aim-p.a))*(1-Math.exp(-dt*6))
  p.motion=mix(p.motion,u?sat(distance/Math.max(.001,dt)/3):0,1-Math.exp(-dt*8))
  p.phase+=dt*(.44+3.8*p.motion)
 }
 function packet(){
  if(!s.walk||s.body!==0)return []
  return records.filter(p=>Number.isFinite(p.x)).map(p=>[...basic(p),p.x,p.y,p.a,p.motion])
 }
 function prepare(p,config,nearby){
  labels=[]
  const [x,y]=alpine.local(p)
  function push(r,owner){
   const j=labels.length*16
   if(j>=slots.length)return
   slots.set([r.id&65535,r.id>>>16,r.type,r.x||0,r.y||0,r.a||0,r.scale,r.phase,r.motion,parseInt(colors[r.color][1].slice(1),16),owner,0,0,0,0,0],j)
   labels.push(r)
  }
  const reset=!previous||previous.player!==s||Math.hypot(x-previous.x,y-previous.y)>300
  const dt=reset?0:Math.max(0,Math.min(.35,s.time-previous.time))
  previous=s.walk?{player:s,x,y,time:s.time}:null
  records.forEach((r,i)=>{
   if(s.walk)follow(r,i,x,y,s,dt,reset)
   push(r,s.walk?-1:-2)
  })
  for(const [peer,index,t] of nearby){
   for(const data of peer.a[17]||[]){
    const [id,type,scale,name,color,u,v,a,motion]=data
    const old=peer.from[17]?.find(row=>row[0]===id)
    const blend=old&&Math.hypot(old[5]-u,old[6]-v)<40?t:1
    push({id,type,scale,name,color,x:blend<1?mix(old[5],u,t):u,y:blend<1?mix(old[6],v,t):v,a,phase:p.time*(.44+motion*3.8),motion},index)
   }
  }
  config[130]=labels.length
 }
 function draw(p){
  if(hidden||p.body!==0||p.h>160||s.trip||!mesh)return
  const [x,y]=alpine.local(p)
  for(let i=0;i<labels.length;i++){
   const j=i*16,r=labels[i]
   if(!slots[j+15]||Math.hypot(r.x-x,r.y-y)>36)continue
   const pt=pointInView(p,r.x-x,r.y-y,slots[j+14]+.19-alpine.height(p)-p.h)
   if(pt)tag(pt[0],Math.max(26*dpr,pt[1]),r.name,colors[r.color][1])
  }
 }
 function refresh(){
  $('petCount').textContent=records.length?records.length+' / 3':'Leash'
  $('eggCount').textContent=collected.size
  $('bondButton').classList.toggle('hasPets',records.length>0)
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
  $('drawerTag').textContent='FOLLOWING  ·  '+records.length+' / 3'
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
  if(type===27){hatch(id);if(!keys.KeyL)arm(false);return true}
  if(records.some(p=>p.id===id))return true
  if(records.length>=3){notify('Three companions · Release one with K');arm(false);return true}
  const pet=fromRecord([id,type,scale,species[type],records.length])
  Object.assign(pet,{x,y,a})
  records.push(pet);selected=records.length-1
  sight(type);save();refresh();arm(false)
  openPanel('bonds')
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
 return {attach,prepare,draw,packet,menu,pointer,arm,bind,follow,get armed(){return armed}}
})()
companions.bind()
