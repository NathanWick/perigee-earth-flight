// Personal supplies stay local. Finished cuts and hearths follow the same
// ordered, room-scoped journal as the buildings, including late joins.
const fieldcraft=(()=>{
 const bagKey='perigee.pack.v1',fires=new Map(),scars=new Map()
 const goods={kindling:0,torches:0,axe:false,pick:false,spade:false,sword:false,copper:0,iron:0,quartz:0}
 const minerals=['log','copper','iron','quartz'],drops=[],cracks=new Map()
 const scope=()=>typeof room==='undefined'?'':room||''
 let snake=false
 let m,c,logs=0,torch=false,tree=null,action=null,swing=null,near=null
 let heldAxe=null,lockKey=null,notchAim=null,impact=-100,spot=null,mine=null,debris=null,loot,nearDrop,player,clock=0,night=false,lastDisplay='',lastHint=''
 try{
  const bag=JSON.parse((globalThis.worldVault||localStorage).getItem(bagKey))
  if(bag&&Number.isSafeInteger(bag.logs)&&bag.logs>=0)logs=bag.logs
  for(const d of bag?.drops||[])if(d.pose?.length===9&&d.pose.every(Number.isFinite))drops.push({pose:d.pose,world:d.world,bark:d.bark})
  snake=bag?.snake===true;torch=bag?.torch===true
  Object.assign(goods,bag?.goods||{})
 }catch{}
 const point=(x,y)=>Math.floor(x)+','+Math.floor(y)
 // The multiplayer strike stream already has ordering and replay. Only
 // solo needs a local record of the angle and depth of unfinished cuts.
 const cutKey='perigee.axe.v1',cuts=new Map()
 function saveCuts(){
  try{(globalThis.worldVault||localStorage).setItem(cutKey,JSON.stringify([...cuts.values()]))}
  catch{notify('Storage full · New axe marks are session only')}
 }
 function restoreCuts(){
  cuts.clear();scars.clear();m.clearNotches()
  let saved
  try{saved=JSON.parse((globalThis.worldVault||localStorage).getItem(cutKey))}catch{}
  if(!Array.isArray(saved))return
  for(const row of saved){
   if(!Array.isArray(row)||row.length<6||row.length%3||!row.every(Number.isFinite))continue
   const [x,y]=row,k=point(x,y)
   cuts.set(k,row)
   let depth=0
   for(let i=3;i<row.length;i+=3){
    m.setCut(x,y,row[i]);depth=m.notch(x,y,row[i+1],row[i+2])
   }
   scars.set(k,depth)
  }
 }
 function recordCut(t,height,dir,strength){
  const row=cuts.get(t.key)||[t.x,t.y,m.logBark(t.x,t.y,t.h,t.lo,t.hi)]
  m.setCut(t.x,t.y,height)
  const depth=m.notch(t.x,t.y,dir,strength)
  if(depth<0)return depth
  row.push(height,dir,strength)
  cuts.set(t.key,row)
  saveCuts()
  return depth
 }
 const eligible=()=>s.walk&&s.body===0&&!s.trip&&!forge.enabled
 const fireIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c-1 6-6 8-6 12a6 6 0 0 0 12 0c0-3-1-5-3-7l-.3 4c-2-1-1-6-2.7-9Z"/><path d="M4 22l16-3M4 19l16 3"/></svg>'
 const packIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 6V4c0-2 8-2 8 0v2M4 19V9c0-5 16-5 16 0v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2ZM4 11h16M8 10v3m8-3v3M8 17h8"/></svg>'
 const torchIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 12c-5-3 0-6 0-8l2 3 2-6c0 4 6 7 2 11Z M8 13h8l-1 3H9z M11 16v6h2v-6"/></svg>'
 const box=document.createElement('aside')
 box.id='trailKit';box.hidden=true
 box.innerHTML='<button id="packOpen" aria-label="Backpack" title="Backpack (Z)">'+packIcon+'<span id="packCount"></span><kbd>Z</kbd></button><button id="lightHand" title="Torch (T)" aria-label="Toggle torch">'+torchIcon+'<kbd>T</kbd></button><span id="sunClock"></span>'
 $('hud').append(box)
 const hit=document.createElement('button')
 hit.id='chop';hit.hidden=true;hit.innerHTML='<span id="chopText"></span><i><b id="chopBar"></b></i>'
 $('hud').append(hit)
 const pack=document.createElement('dialog')
 pack.id='trailBag'
 pack.innerHTML='<button id="shutBag" aria-label="Close backpack">×</button><small>EARTH &nbsp; / &nbsp; FIELD KIT</small><h2>Backpack</h2><div class="wood">'+packIcon+'<strong id="woodTotal"></strong><span>Logs</span></div><p>Forest trees and decorated pines yield logs. Stand within 3.2 m, aim at the trunk, then hold click, X or RT. Walk within 1.2 m of each split log. Work the same notch to fell a tree. Press / with the axe for lighter carving strokes. Stumps up to 50 cm yield one log in one swing. Taller stumps yield two. Mine exposed veins on slopes and in caves with three pickaxe strikes, then collect the pieces. Trim fallen crowns for kindling. Strip three sections, then aim the axe. The gold line shows the cut and both lengths. Click or RT cuts, pieces up to 2 m go in your pack when you walk close or press F or △. F or △ lifts longer beams, / or LT makes firewood. Aim at water to float a beam or use a raft plank below. Click or RT on a plank to lash another log beside it. Walk onto the deck to ride. On land, / or LT cycles through beam, post and plank. Press R to pin the preview. Nudge with arrows, turn with [ ], tilt with comma and period. Hold Shift for 1 cm or 1°. Press R again to aim freely. One kindling replaces one campfire log.</p><button id="makeFire">'+fireIcon+'<span id="makeText"></span><kbd>9</kbd></button><p id="siteText"></p><button id="holdSnake">Hold snake</button><button id="packTorch">'+torchIcon+'<span id="torchText"></span><kbd>T</kbd></button><button id="waitFire">Rest by the fire</button><p id="campTime"></p>'
 document.body.append(pack)
 const recipes=[['plank','Raft plank',1],['torches','2 placeable torches',1],['axe','Carved axe',3],['pick','Wooden pickaxe',3],['spade','Wooden shovel',2],['sword','Hardwood sword',3]]
 const farm=new Set(),oreTaken=new Set(),craft=document.createElement('section')
 craft.id='recipes'
 craft.innerHTML='<h3>Workbench</h3><p id="stock"></p><div>'+recipes.map(([key,label,cost])=>'<button id="make'+key+'">'+label+'<small>'+cost+' log'+(cost===1?'':'s')+'</small></button>').join('')+'</div><p id="result"></p>'
 pack.append(craft)
 function stock(){
  $('stock').textContent=logs+' logs · '+goods.kindling+' kindling · '+goods.torches+' torches · '+goods.copper+' copper · '+goods.iron+' iron · '+goods.quartz+' quartz'
  for(const [key,label,cost] of recipes){
   const done=key==='plank'?!!goods.beam:key!=='torches'&&goods[key]
   const b=$('make'+key)
   b.disabled=!!done||logs<cost
   b.innerHTML=label+'<small>'+(done?'Equipped':cost+' log'+(cost===1?'':'s'))+'</small>'
  }
  $('woodTotal').textContent=logs
 }
 for(const [key,label,cost] of recipes)$('make'+key).onclick=()=>{
  if(logs<cost||key!=='torches'&&goods[key])return
  if(key==='plank'){
   if(goods.beam)return
   logs--;goods.beam={len:3,r:.36,bark:barks[0],board:true,world:scope()}
   vertical=false;preview=null;snake=false;save();close()
   if(typeof trail!=='undefined')trail.select(0)
   notify('Plank ready · Aim at water or another plank · Click or RT')
   return
  }
  logs-=cost
  if(key==='torches')goods.torches+=2
  else goods[key]=true
  $('result').textContent=label+' crafted · '+({torches:'Slot 8 · Aim at a wall or floor',axe:'Cuts trees faster',pick:'Use slot 6 at ore',spade:'Deeper scoops · Tap 7 again to change modes',sword:'Stronger strikes'})[key]
  save();stock()
 }
 function useCraft(i,mode='Dig'){
  if(!eligible()||panel)return
  if(i===8){build();return}
  if(i===6)return forge.workShovel(mode,goods.spade)
  const [x,y]=alpine.local(s),u=Math.sin(s.yaw),v=Math.cos(s.yaw)
  if(i===5){
   if(!goods.pick)return notify('Craft a wooden pickaxe in your backpack · Z')
   if(!mine){mine={start:s.time,target:vein(x,y,u,v)}}
   return
  }
  if(i===7)return mountTorch(x,y,u,v)
 }
 // Store centimetres plus two direction bytes in the existing integer edit
 // journal. Older vertical posts (54) retain their original coordinates.
 function fixture(x,y,z){
  const cm=Math.floor(z/65536),code=z-cm*65536,a=(code>>8)*Math.PI/128,b=(code&255)*Math.PI/510
  return {x:x/100,y:y/100,z:cm/100,post:true,arm:[.86*Math.cos(b)*Math.cos(a),.86*Math.cos(b)*Math.sin(a),.86*Math.sin(b)]}
 }
 function mountTorch(x,y,u,v){
  if(!goods.torches)return notify('Craft torches with one log · Z')
  const eye=c[21]+1.72+(s.jump||0),solid=m.torchSolid
  function trace(pitch){
   const ray=[u*Math.cos(pitch),v*Math.cos(pitch),-Math.sin(pitch)]
   const at=r=>[x+r*ray[0],y+r*ray[1],eye+r*ray[2]]
   for(let d=.1;d<=4.81;d+=.05){
    if(!solid(...at(d)))continue
    let a=d-.05,b=d
    for(let i=0;i<10;i++){
     const t=(a+b)*.5
     if(solid(...at(t)))b=t;else a=t
    }
    if(a<.18)return null
    const [X,Y,Z]=at(a)
    // Integrate normals over a small contact disk to avoid a one-axis
    // answer on diagonal walls, grass slopes and the edge of a block.
    let nx=0,ny=0,nz=0
    for(let i=0;i<48;i++){
     const dz=(i+.5)/24-1,w=Math.sqrt(1-dz*dz),dx=w*Math.cos(i*2.39996),dy=w*Math.sin(i*2.39996)
     if(solid(X+.085*dx,Y+.085*dy,Z+.085*dz)){nx-=dx;ny-=dy;nz-=dz}
    }
    const n=Math.hypot(nx,ny,nz)
    if(n<1||nz<-.62*n)return null
    const angle=Math.round(Math.atan2(ny,nx)*128/Math.PI)&255
    const tilt=nz>.88*n?255:Math.round(510/Math.PI*Math.max(.39,Math.min(1.42,Math.atan2(nz+.96*n,Math.hypot(nx,ny)))))
    return [Math.round(100*X),Math.round(100*Y),Math.round(100*Z)*65536+angle*256+tilt]
   }
  }
  const aim=s.tilt||0,edit=trace(aim)??(aim>=-.05&&aim<.42?trace(.64):null)
  if(!edit)return notify('Aim at a wall or floor within 4.8 m')
  const f=fixture(...edit),[dx,dy,dz]=f.arm
  for(let t=.12;t<=1.15;t+=.08)if(solid(f.x+dx*t,f.y+dy*t,f.z+dz*t))return notify('Make room above the torch')
  if(m.caveWater?.(f.x,f.y,f.z)>f.z||m.waterDepth(f.x,f.y)>.02&&f.z<m.terrainLevel(f.x,f.y)&&f.z>m.terrainLevel(f.x,f.y)-m.waterDepth(f.x,f.y)-.05)return notify('Choose a dry spot')
  for(const other of fires.values())if(Math.hypot(f.x-other.x,f.y-other.y,f.z-(other.z??m.elevation(other.x,other.y)))<.45)return notify('Too close to another light')
  if(forge.campEdit(...edit,60)){goods.torches--;save();notify('Torch placed · '+goods.torches+' left')}
 }

 function vein(x,y,u,v){
  const view=new DataView(m.memory.buffer,m.oreList(),4096)
  let best=3.46,target
  for(let n=0;n<m.oreCount();n++){
   const off=n*16,a=view.getInt32(off,true),b=view.getInt32(off+4,true),kind=view.getInt32(off+8,true)+1,z=view.getFloat32(off+12,true)
   const dx=a+.5-x,dy=b+.5-y,d=Math.hypot(dx,dy,z-c[21]),key=point(a,b)
   const facing=(dx*u+dy*v)/Math.max(.01,Math.hypot(dx,dy))
   if(d<=3.45&&facing>.68&&d+(1-facing)*3<best&&!oreTaken.has(key)){
    target={a,b,kind,z,key};best=d+(1-facing)*3
   }
  }
  return target
 }
 function stumpLog(x,y,op){
  // Clear the remaining wood. Drop each section on its own side.
  const k=point(x,y)
  scatter(x,y,m.elevation(x,y),0,op===53?1:-1,scope()?undefined:cuts.get(k)?.[2])
  if(!scope()&&op===53&&cuts.delete(k))saveCuts()
 }
 function scatter(x,y,z,kind,side=0,bark){
  const count=kind?2:1
  for(let j=0;j<count;j++){
   const a=x+(side?.749*side:j?.52:-.37),b=y+(side?.042:j?.39:.08),size=kind?.16:.2,len=kind?.1:.35
   const g=m.footing(a,b,z+.9)
   const u=Math.abs(g-z)<1.35?a:x,v=Math.abs(g-z)<1.35?b:y,h=(u===a?g:z)+size
   const dx=side?.269:len,dy=side?-.224*side:0
   drops.push({pose:[u-dx,v-dy,h,u+dx,v+dy,h,size,0,kind],world:scope(),bark,bounce:s.time})
  }
  save()
 }
 function fracture(x,y,target){
  if(!target||vein(x,y,Math.sin(s.yaw),Math.cos(s.yaw))?.key!==target.key)return notify('Face exposed crystals within 3.4 m')
  const {a,b,z,kind,key}=target,hits=1+(cracks.get(key)||0)
  if(!forge.campEdit(a,b,0,hits>=3?55:57+hits))return
  debris={a,b,z,kind,time:s.time}
  sound(hits>=3?425:930-hits*83,.22,.085);sound(156,.14,.06)
  if(hits>=3)scatter(a+.5,b+.5,z,kind)
  notify(minerals[kind]+' · '+(hits>=3?'Broken · walk up to the pieces':hits+'/3'))
 }
 // Whole trees use the same ordered edit stream as stumps and hearths.
 // 61 stores the hinge, species seed and heading. 62 advances one cut.
 // 63 stores a structural member in absolute centimetres.
 const fallen=new Map(),beams=new Map(),landing=new Map()
 const rafts=typeof createRafts==='function'?createRafts(()=>m,scope):null
 window.addEventListener('pagehide',()=>rafts?.save())
 function raftStep(q,dt,ctrl){return rafts?.step(q,dt,ctrl)}
 // 232 consumes one addressed piece. Children receive distinct, replayable
 // identities even when many members share one footprint in a wall.
 const address=(id,side=0)=>[(parseInt(id.slice(0,8),16)&0x7fffffff)|(side<<31),parseInt(id.slice(8,16),16)|0]
 const timberId=a=>a[0]+':'+a[1]
 const packLimit=200 // centimetres
 function member(ids,pose,cm,cut=false){
  const key=timberId(ids)
  beams.set(key,{key,ids,pose,cm,loose:cut&&cm<=packLimit,r:pose[6],bark:pose[7],stage:3,placed:true})
 }
 function collectPiece(x,y,how){
  const t=beams.get(timberId([x,y]))
  if(!t)return
  // Only the winning consume operation gets the reward, including in
  // shared worlds. A reload replays geometry without awarding it again.
  if(t.loose){
   logs++;save()
   if(audio)trailSound('pickup')
   notify('+1 log · '+logs+' in pack')
   return
  }
  rewardWood(t,0,how===0?5:4)
 }
 function shape(t,cm){
  if(!t||t.stage!==3)return
  if(!forge.campEdit(...t.ids,cm,232))return
  if(cm<=0&&!scope())collectPiece(...t.ids,cm)
  if(cm>0)notify('Cut · '+measure(cm)+' + '+measure(t.cm-cm)+(Math.min(cm,t.cm-cm)<=packLimit?' · Walk up to collect':''))
  if(!t.loose||focus===t){releaseAxe();focus=tree=null;impact=s.time}
  if(audio&&(cm>0||!t.loose))trailSound(cm>0?'crack':'chop')
 }
 const measure=cm=>(cm/100).toFixed(2)+' m'
 const tau=2*Math.PI,barks=[0x70432a,0x693c25,0xcac6aa,0x755137]
 const whole=()=>typeof trials!=='undefined'&&trials.timber
 // Reserved outside the two signed words of a player timber address.
 const settlement=-2200000000
 let fine=null
 function stockPiece(index){
  const ptr=m.stockData?.(index)
  if(!ptr)return
  const p=new Float32Array(m.memory.buffer,ptr,10),pose=Array.from(p.subarray(0,9))
  const ids=[settlement,index],cm=Math.round(100*Math.hypot(p[3]-p[0],p[4]-p[1],p[5]-p[2]))
  return {key:timberId(ids),ids,pose,cm,r:p[6],bark:p[7],profile:p[9],stage:3,placed:true,stock:true}
 }
 let stems,dirty=false,vertical=false,preview=null,focus=null
 const axeOut=()=>typeof trail==='undefined'||trail.axe
 const carrying=()=>goods.beam?.world===scope()?goods.beam:null
 function fellWhole(t,contact,token,time){
  const cm=Math.floor(t.x*100),north=Math.floor(t.y*100)
  const mark=Math.max(18,Math.min(400,Math.round(contact*100)))
  const bearing=Math.round(t.angle*1024/tau)&1023
  const data=((t.hi*65536+t.lo)*2048+Math.min(2047,Math.round(100*t.h)))*1024+bearing
  if(!forge.campEdit(cm*512+mark,north,data,61,token))return false
  landing.set(t.key,time+fallTime(t.h))
  t.n=0
  return true
 }
 function trunkPose(t){
  const dx=Math.cos(t.angle),dy=Math.sin(t.angle),len=t.h-t.cut
  const at=d=>m.terrainLevel(t.x+dx*d,t.y+dy*d)+t.r
  // Fit the rigid axis to the terrain. Lift only by the highest
  // penetration so a crest can support the middle of the log.
  let span=len,z=at(0)
  for(let j=0;j<3;j++)span=len/Math.hypot(1,(at(span)-z)/span)
  const dz=at(span)-z
  let lift=0
  for(let j=1;j<20;j++)lift=Math.max(lift,at(span*j/20)-z-dz*j/20)
  t.pose=[t.x,t.y,z+lift,t.x+dx*span,t.y+dy*span,z+lift+dz,t.r,t.bark,t.stage,t.x,t.y,t.h,t.lo,t.hi]
  t.rev=m.worldRevision()
  return t.pose
 }
 function replayWood(x,y,z,op,token){
  dirty=true
  if(op===61){
   const a=Math.floor(x/512),cut=(x-a*512)/100,angle=(z%1024)*tau/1024
   const h=(Math.floor(z/1024)%2048)/100,id=Math.floor(z/2097152),lo=id&65535,hi=id>>>16
   x=a/100;y/=100
   const key=point(x,y)
   if(h<1||cut>=h||fallen.has(key))return
   m.fell(Math.floor(x),Math.floor(y));m.setCut(x,y,cut);scars.delete(key)
   if(action?.key===key&&action.mode===1)action=null
   const bark=m.logBark(x,y,h,lo,hi),r=Math.min(.31,Math.max(.08,h*.019))
   fallen.set(key,{key,x,y,h,cut,lo,hi,angle,bark,r,stage:0,cm:Math.round((h-cut)*100),ids:address(token)})
   return
  }
  if(op===62){
   const t=fallen.get(point(x,y))
   if(t&&t.stage<4&&(z===t.stage+1||z===5&&t.stage===3))t.stage=z
   return
  }
  if(op===232){
   const key=timberId([x,y])
   if(x===settlement){
    const part=stockPiece(y)
    if(!part||z>=part.cm||z< -1||!m.unfastenStock(y))return
    beams.set(key,part)
   }
   const t=beams.get(key)||Array.from(fallen.values()).find(a=>timberId(a.ids)===key)
   if(!t||t.stage!==3||z>=t.cm||z< -1||z<=0&&!t.placed)return
   const p=t.placed?t.pose:trunkPose(t)
   t.stage=4
   if(t.board)rafts?.remove(t)
   if(z>0){
    const cut=p.slice(0,3).map((val,i)=>val+(p[i+3]-val)*z/t.cm)
    member(address(token),[...p.slice(0,3),...cut,t.r,t.bark,4],z,true)
    member(address(token,1),[...cut,...p.slice(3,6),t.r,t.bark,4],t.cm-z,true)
   }
   return
  }
  if(op===233){
   const a=Math.floor(x/512),b=Math.floor(y/256),heading=x-512*a,tilt=y-256*b-90
   const base=Math.floor(z/16777216),meta=z-base*16777216,cm=meta%2048,r=((meta>>16)&63)/100
   const board=((meta>>11)&31)===17
   if(!cm||r<.05||heading>359||Math.abs(tilt)>90||board&&tilt)return
   const len=cm*.01,dir=heading/22.5,angle=tilt*tau/360,ids=address(token)
   const [u,v]=axis(dir,len*Math.cos(angle)),w=len*Math.sin(angle)
   member(ids,[a/100-u,b/100-v,base/100,a/100+u,b/100+v,base/100+w,r,barks[meta>>>22],board?6:4],cm)
   if(board)rafts?.add(beams.get(timberId(ids)),dir)
   return
  }
  const base=Math.floor(z/16777216),meta=z-base*16777216
  const length=(meta%2048)/100,dir=(meta>>11)&31,r=((meta>>16)&63)/100,bark=barks[meta>>>22]
  if(r<.05||length<.01||dir>24)return
  const board=dir>16
  const [u,v]=axis(board?dir-17:dir,length),ids=address(token)
  member(ids,[x/100-u,y/100-v,base/100,x/100+u,y/100+v,base/100+(dir===16?length:0),r,bark,board?6:4],meta%2048)
  if(board)rafts?.add(beams.get(timberId(ids)),dir-17)
 }
 function rewardWood(x,y,stage){
  const t=typeof x==="object"?x:fallen.get(point(x,y))
  if(!t)return
  if(stage<=3){
   goods.kindling=(goods.kindling||0)+1
   notify('+1 kindling · '+(stage===3?'Stem cleared · Aim to cut':(3-stage)+' branch groups left'))
  }else if(stage===5){
   goods.beam={len:t.cm/100,r:t.r,bark:t.bark,board:!!t.board,world:scope()}
   fine=null;vertical=false;notify('Carrying '+(t.cm/100).toFixed(2)+' m timber · Aim to place')
  }else{
   const [a,b,z,u,v]=t.placed?t.pose:trunkPose(t),n=t.placed?Math.floor((t.cm+(goods.offcuts||0))/300):Math.max(2,Math.floor(t.h/3))
   if(t.placed)goods.offcuts=(t.cm+(goods.offcuts||0))%300
   const at=f=>{const x=a+(u-a)*f,y=b+(v-b)*f;return [x,y,m.terrainLevel(x,y)+t.r]}
   for(let j=0;j<n;j++)drops.push({pose:[...at((j+.04)/n),...at((j+.96)/n),t.r,0,0],world:scope(),bark:t.bark,bounce:s.time})
   notify(n?'Split into '+n+' logs · Walk close to collect':'Offcuts saved · '+measure(goods.offcuts)+' of 3 m for one log')
  }
  save()
 }
 function workWood(t,stage){
  if(!t||t.stage>=4||stage!==t.stage+1&&!(stage===5&&t.stage===3))return
  const a=Math.floor(t.x),b=Math.floor(t.y)
  if(!forge.campEdit(a,b,stage,62))return
  if(!scope())rewardWood(a,b,stage)
  if(audio)trailSound(stage===4?'crack':'chop')
  if(stage>=3)releaseAxe()
  tree=null;focus=null;impact=s.time
 }
 function axis(dir,len){return dir===16?[0,0]:[Math.cos(dir*tau/16)*len/2,-Math.sin(dir*tau/16)*len/2]}
 function nearestOn(p,x,y){
  const dx=p[3]-p[0],dy=p[4]-p[1]
  const t=Math.min(1,Math.max(0,((x-p[0])*dx+(y-p[1])*dy)/(dx*dx+dy*dy||1)))
  return [p[0]+dx*t,p[1]+dy*t,t]
 }
 // Project the sight ray onto the finite 3-D axis. For rays that hit
 // the bark, use entry depth instead of the (hidden) centre of the stem.
 function sight(p,x,y,reach,assist){
  const pitch=s.tilt||0,cs=Math.cos(pitch)
  const u=Math.sin(s.yaw)*cs,v=Math.cos(s.yaw)*cs,w=-Math.sin(pitch)
  const a=p[0]-x,b=p[1]-y,h=p[2]-(c[21]+1.72+(s.jump||0))
  const dx=p[3]-p[0],dy=p[4]-p[1],dz=p[5]-p[2],l2=dx*dx+dy*dy+dz*dz
  const q=dx*u+dy*v+dz*w,k=a*u+b*v+h*w,r=a*dx+b*dy+h*dz
  const clamp=t=>Math.min(1,Math.max(0,t))
  const t=clamp((q*k-r)/Math.max(.0000001,l2-q*q))
  const dist=k+t*q
  if(dist<.1||dist>reach+.55)return
  const gap=Math.hypot(a+t*dx-u*dist,b+t*dy-v*dist,h+t*dz-w*dist)
  if(gap>p[6]+assist)return
  const enter=Math.max(0,dist-Math.sqrt(Math.max(0,p[6]*p[6]-gap*gap)/Math.max(.0001,1-q*q/l2)))
  const f=clamp((q*enter-r)/l2)
  const X=p[0]+dx*f,Y=p[1]+dy*f,d=Math.hypot(x-X,y-Y)
  if(d>reach)return
  return {X,Y,d,f,score:enter+Math.max(0,gap-p[6])*22}
 }
 function planBeam(x,y,b){
  let dir=vertical?16:fine?fine.yaw/22.5:Math.round(s.yaw*16/tau)&15
  const d=Math.max(s.swim?.9:1.45,Math.min(s.swim?2.85:5.2,(s.swim?.46:1.68)/Math.tan(Math.max(.12,s.tilt||0))))
  let X=fine?fine.x:Math.round((x+Math.sin(s.yaw)*d)*100)/100,Y=fine?fine.y:Math.round((y+Math.cos(s.yaw)*d)*100)/100
  let seat=null,support=null,best=Infinity
  const aimX=X,aimY=Y
  if(!fine)for(const t of beams.values()){
   const p=t.pose
   if(t.stage!==3||Math.abs(x-p[0])>27||Math.abs(y-p[1])>27)continue
   const hit=sight(p,x,y,5.4,.19)
   if(!hit||hit.score>=best)continue
   best=hit.score;seat=p;support=t
   const horizontal=Math.hypot(p[3]-p[0],p[4]-p[1])
   // Centre a parallel course, or snap a post/crosspiece along the rail.
   const line=Math.round(Math.atan2(p[1]-p[4],p[3]-p[0])*16/tau)&15
   const align=horizontal>.01&&!vertical&&Math.abs(Math.cos((line-dir)*tau/16))>.8
   if(align)dir=line
   const f=(align||horizontal<.01) ? .5 : Math.min(1,Math.round(hit.f*horizontal*4)/Math.max(1,Math.round(horizontal*4)))
   X=p[0]+(p[3]-p[0])*f;Y=p[1]+(p[4]-p[1])*f
  }
  if(!vertical&&rafts&&(!fine||!fine.tilt)&&(support?.board||!support||b.board)){
   const plan=rafts.plan(aimX,aimY,s.feet??c[21],dir,b,support?.board?support:null,b.board,!!fine)
   if(plan)return plan
  }
  X=Math.round(X*100)/100;Y=Math.round(Y*100)/100
  const pitch=vertical?Math.PI/2:fine&&!b.board?fine.tilt*tau/360:0
  const rise=b.len*Math.sin(pitch)
  const [u,v]=axis(dir,b.len*Math.cos(pitch))
  let z=-1e8
  const n=vertical?1:Math.ceil(b.len/.14)
  for(let i=0;i<=n;i++){
   const a=X+u*(2*i/n-1),q=Y+v*(2*i/n-1)
   const under=(s.feet??c[21])
   const foot=m.footing?.(a,q,under+2.05)??m.elevation(a,q)
   z=Math.max(z,foot-rise*i/n)
   for(const t of beams.values()){
    const p=t.pose
    if(t.stage!==3||Math.abs(a-p[0])>22||Math.abs(q-p[1])>22)continue
    const [j,k]=nearestOn(p,a,q)
    if(Math.hypot(j-a,k-q)<p[6]+b.r){
     const cap=Math.hypot(p[0]-p[3],p[1]-p[4])<.01?0:p[6]
     const f=nearestOn(p,a,q)[2]
     z=Math.max(z,(cap?p[2]+(p[5]-p[2])*f:Math.max(p[5],p[2]))+cap-rise*i/n)
    }
   }
  }
  z=Math.round((z+(vertical?0:b.r))*100)/100
  const data=Math.round(z*100)*16777216+(Math.max(0,barks.indexOf(b.bark))<<22)+(Math.round(b.r*100)<<16)+(dir<<11)+Math.round(b.len*100)
  const pose=[X-u,Y-v,z,X+u,Y+v,z+rise,b.r,b.bark,5]
  pose[15]=+!!seat
  const edit=fine&&!vertical?[Math.round(X*100)*512+fine.yaw,Math.round(Y*100)*256+90+fine.tilt,
   Math.round(z*100)*16777216+(Math.max(0,barks.indexOf(b.bark))<<22)+(Math.round(b.r*100)<<16)+Math.round(b.len*100),233]:
   [Math.round(X*100),Math.round(Y*100),data,63]
  return {edit,pose,snap:!!seat}
 }
 // Pin the ghost in world space to keep small movements independent of
 // mouse sensitivity. Ground contact is recomputed for every nudge.
 function adjust(k,small=false){
  if(!carrying()||!axeOut()||!eligible()||panel||paused)return false
  if(k==='KeyR'&&fine){fine=null;preview=null;return true}
  if(!['KeyR','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','BracketLeft','BracketRight','Comma','Period'].includes(k))return false
  const [x,y]=alpine.local(s)
  if(!fine){
   const p=planBeam(x,y,carrying()).pose
   const yaw=vertical?s.yaw:Math.atan2(p[1]-p[4],p[3]-p[0])
   fine={x:(p[0]+p[3])/2,y:(p[1]+p[4])/2,yaw:(Math.round(yaw*360/tau)%360+360)%360,tilt:0}
  }
  const n=small?1:5
  const side=(k==='ArrowRight')-(k==='ArrowLeft'),along=(k==='ArrowUp')-(k==='ArrowDown')
  const u=Math.sin(s.yaw),v=Math.cos(s.yaw)
  const X=Math.round(fine.x*100+n*(u*along+v*side))/100,Y=Math.round(fine.y*100+n*(v*along-u*side))/100
  if(Math.hypot(X-x,Y-y)<6){fine.x=X;fine.y=Y}
  fine.yaw=(fine.yaw+n*((k==='BracketRight')-(k==='BracketLeft'))+360)%360
  if(!vertical&&!carrying().board)fine.tilt=Math.min(85,Math.max(-85,fine.tilt+n*((k==='Period')-(k==='Comma'))))
  preview=null;return true
 }
 function beamKey(k){
  if(!eligible()||!axeOut()||panel||paused)return false
  if(carrying()){
   if(k==='Slash'){
    if(fine)fine.tilt=0
    const item=carrying()
    if(item.board){item.board=false;vertical=false}
    else if(vertical){vertical=false;item.board=true}
    else vertical=true
    preview=null;save();return true
   }
   if(k!=='KeyF'&&k!=='KeyX')return false
   const [x,y]=alpine.local(s)
   if(fine&&Math.hypot(fine.x-x,fine.y-y)>6){notify('Out of reach · R to release aim');return true}
   const next=planBeam(x,y,carrying())
   if(forge.campEdit(...next.edit)){
    delete goods.beam;fine=null;preview=null;save()
    notify(next.board?(next.snap?'Plank lashed · Walk onto the deck':'Plank set · Aim and click with a log to widen it'):vertical?'Timber post set':'Beam placed')
   }
   return true
  }
  if(focus?.board&&k==='KeyX'&&!goods.beam){
   if(!logs){notify('One log to add a plank · F or △ to lift');return true}
   const [x,y]=alpine.local(s)
   const plan=rafts.plan(x+2*Math.sin(s.yaw),y+2*Math.cos(s.yaw),s.feet??c[21],0,
     {len:Math.min(3,focus.cm/100),bark:barks[0]},focus,true)
   if(forge.campEdit(...plan.edit)){
    logs--;save();notify('Plank lashed · '+focus.raft.parts.size+' across · '+logs+(logs===1?' log left':' logs left'))
   }
   return true
  }
  if(!focus||focus.stage!==3||goods.beam||k!=='KeyF'&&k!=='Slash')return false
  if(!swing){
   if(focus.placed)shape(focus,focus.loose||k==='KeyF'?0:-1)
   else workWood(focus,k==='KeyF'?5:4)
  }
  return true
 }
 function timberBlock(q,x,y,dx,dy){
  if(!beams.size)return [dx,dy]
  const z=(q.feet??m.elevation(x,y))+(q.jump||0)
  for(const t of beams.values()){
   const p=t.pose
   if(t.board||t.loose||t.stage!==3||z>=Math.max(p[5],p[2])+p[6]||z+1.74<Math.min(p[2],p[5])-p[6]||Math.abs(x-p[0])>22||Math.abs(y-p[1])>22)continue
   const [a,b]=nearestOn(p,x+dx,y+dy),u=x+dx-a,v=y+dy-b,d=Math.hypot(u,v)
   if(d>=p[6]+.3||u*dx+v*dy>=0||d<.0001)continue
   const push=Math.min(p[6]+.3-d,-(u*dx+v*dy)/d)
   dx+=push*u/d;dy+=push*v/d
  }
  return [dx,dy]
 }
 function woodFrame(x,y,on){
  focus=preview=null
  if(!stems)return
  let n=0,best=1e6
  const draw=p=>{if(n<256){stems[16*n+14]=stems[16*n+15]=0;stems.set(p,16*n++)}}
  const use=on&&axeOut(),b=use&&carrying()
  if(b){preview=planBeam(x,y,b);draw(preview.pose);tree=null}
  let selected=-1
  function measureStem(t,p){
   if(!use||b||n>=256)return
   const hit=sight(p,x,y,3.2,.23)
   if(!hit||hit.score>=best||tree?.stump&&tree.f>.91&&hit.d>tree.d&&(s.tilt||0)<.69)return
   selected=n;best=hit.score;focus=t
   const cm=t.board||t.loose||t.cm<2?0:Math.min(t.cm-1,Math.max(1,Math.round(hit.f*t.cm)))
   tree={wood:t,key:'log'+t.key,x:hit.X,y:hit.Y,d:hit.d,f:1,stage:3,hits:cm,need:t.cm,cm}
  }
  for(const t of beams.values()){
   const p=t.pose
   if(t.stage!==3||Math.abs(x-p[0])>=210||Math.abs(y-p[1])>=210)continue
   if(t.loose){
    // Use the closest point in 3D, including the height of a cut post.
    const vx=p[3]-p[0],vy=p[4]-p[1],vz=p[5]-p[2]
    const a=x-p[0],b=y-p[1],h=c[21]+(s.jump||0)+t.r-p[2]
    const k=sat((vx*a+vy*b+vz*h)/(vx*vx+vy*vy+vz*vz||1))
    if(on&&!panel&&!paused&&Math.hypot(a-vx*k,b-vy*k,h-vz*k)<=1.2){
     shape(t,0)
     if(t.stage!==3)continue
    }
   }
   measureStem(t,p);draw(p)
  }
  for(const t of fallen.values()){
   if(t.stage>=4||Math.abs(t.x-x)>210||Math.abs(t.y-y)>210)continue
   const end=landing.get(t.key)
   if(end!=null&&s.time<end)continue
   const p=t.pose&&t.rev===m.worldRevision()?t.pose:trunkPose(t)
   if(end!=null){
    dirty=true
    const f=Math.max(0,1-(s.time-end)/.38)
    if(f>0){
     // Continue rotating off the hinge, settling as one rigid piece.
     const q=p.slice(),len=t.h-t.cut
     q[2]+=(m.terrainLevel(t.x,t.y)+t.cut-p[2])*f*f
     const dz=Math.max(-len,Math.min(len,p[5]-q[2])),span=Math.sqrt(len*len-dz*dz)
     q[3]=t.x+span*Math.cos(t.angle);q[4]=t.y+span*Math.sin(t.angle)
     q[5]=q[2]+dz
     draw(q);continue
    }
    landing.delete(t.key)
   }
   p[8]=t.stage;if(t.stage===3){measureStem(t,p);draw(p);continue}
   draw(p)
   if(!use||b)continue
   // Test points along the fallen crown, not the upright stump's cell.
   // A stripped log can be lifted from either end.
   const pitch=s.tilt||0,eye=c[21]+1.72+(s.jump||0)
   const u=Math.sin(s.yaw)*Math.cos(pitch),v=Math.cos(s.yaw)*Math.cos(pitch)
   for(let i=8;i<=24;i++){
    const a=p[0]+(p[3]-p[0])*i/24,j=p[1]+(p[4]-p[1])*i/24
    const z=p[2]+(p[5]-p[2])*i/24+.49
    const d=Math.hypot(a-x,j-y),r=Math.hypot(d,z-eye)
    if(d>3.2||r>3.95)continue
    const dot=((a-x)*u+(j-y)*v-(z-eye)*Math.sin(pitch))/Math.max(.01,r)
    const score=r*(1-dot)+.026*d
    if(dot<.60||focus?.stage===3||score>=best||tree?.stump&&tree.f>.91&&pitch<.69&&d>tree.d)continue
    best=score;focus=t
    tree={wood:t,key:'log'+t.key,x:a,y:j,d,f:1,stage:t.stage,hits:t.stage,need:3}
   }
  }
  if(use&&!b&&m.stockNearby&&n<256){
   const list=new Int32Array(m.memory.buffer,m.stockNearby(x,y,c[21]+(s.jump||0)+1.72),384)
   for(let j=1;j<=list[0];j++){
    const t=stockPiece(list[j])
    if(t)measureStem(t,t.pose)
   }
   if(focus?.stock){selected=n;const guide=focus.pose.slice();guide[8]=8;draw(guide)}
  }
  if(selected>=0){
   if(swing?.tree?.wood===focus)tree.cm=swing.tree.cm
   stems[16*selected+14]=tree.cm/focus.cm
  }
  m.stemSize(n,+dirty);dirty=false
 }
 function woodHint(){
  if(preview&&fine)return (pad.using?'D-pad move · LB/RB turn · R3 release':'Arrows move · [ ] turn · , . tilt · Shift fine · R release')+' · '+fine.yaw+'° / '+fine.tilt+'°'
  if(preview?.board)return (preview.snap?'Lash beside raft':preview.wet?'Float plank':'Lay plank')+(pad.using?' · R3 adjust · RT':' · R adjust · Click')
  if(focus?.board)return focus.raft.parts.size+' plank deck · '+(pad.using?'RT':'Click')+' add log · '+(pad.using?'△':'F')+' lift'
  if(preview)return (preview.snap?'Snap · ':'')+measure(Math.round(carrying().len*100))+(vertical?' post':' beam')+' · '+(pad.using?'LT shape · R3 adjust · RT place':'/ shape · R adjust · Click to place')
  if(focus?.stage===3&&tree?.wood){
   if(focus.loose)return measure(focus.cm)+' log · '+(pad.using?'△':'F')+' pick up · Walk within 1.2 m'
   const label=tree.cm?measure(tree.cm)+' + '+measure(focus.cm-tree.cm)+(pad.using?' · RT cut':' · Click to cut'):measure(focus.cm)
   return label+(pad.using?' · △ lift · LT firewood':' · F lift · / firewood')
  }
  if(focus)return 'Strip branches · '+focus.stage+'/3 · '+(pad.using?'Hold RT':'Hold click or X')
  if(action?.mode===2&&!action.n&&!tree?.stump)return s.time-action.start<fallTime(action.h)?'Timber!':'Aim at the fallen crown'
 }
 function split(t){
  m.splitPose(t.x,t.y,t.h,t.angle,t.n)
  const bark=m.logBark(t.x,t.y,t.h,t.lo,t.hi)
  for(let j=0;j<t.n;j++)drops.push({pose:Array.from(loot.subarray(9*j,9*j+9)),world:scope(),tree:t,bark})
  save()
 }
 function collect(on,x,y){
  let n=0,change=false,world=scope(),best=9
  nearDrop=''
  for(let j=drops.length-1;j>=0;j--){
   const d=drops[j]
   if(d.world!==world||s.body!==0)continue
   if(d.tree&&s.time-d.tree.start<fallTime(d.tree.h)+1.22)continue
   d.tree=null
   const [a,b,z,u,v,w,r,,kind]=d.pose
   if(Math.abs(a-x)>96||Math.abs(b-y)>96){delete d.pull;continue}
   const dx=u-a,dy=v-b,k=Math.max(0,Math.min(1,((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy||1)))
   const dist=Math.hypot(x-a-k*dx,y-b-k*dy,(c[21]+(s.jump||0)+r-z-k*(w-z)))
   const t=d.bounce==null?1:Math.min(1,(s.time-d.bounce)/.55)
   if(!on||dist>6)delete d.pull
   if(on&&dist<=1.2&&t>=1)d.pull??=s.time
   const progress=d.pull==null?t-1:(s.time-d.pull)/.43
   if(progress>=1){
    if(kind)goods[minerals[kind]]++
    else logs++
    drops.splice(j,1);change=true
    if(audio)trailSound('pickup',1+.04*(j%5))
    notify('+1 '+minerals[kind]+' · '+(kind?goods[minerals[kind]]:logs)+' in pack')
    continue
   }
   if(dist<best){best=dist;nearDrop=minerals[kind]+' · '+dist.toFixed(1)+' m · Walk within 1.2 m'}
   if(n<128){loot.set(d.pose,n*9);loot[9*n+7]=progress;if(!kind&&d.bark>0&&d.bark<=0xffffff)loot[9*n+8]=-d.bark;n++}
  }
  m.lootSize(n)
  if(change)save()
 }
 function save(){

  try{(globalThis.worldVault||localStorage).setItem(bagKey,JSON.stringify({logs,torch,snake,goods,drops:drops.map(({pose,world,bark})=>({pose,world,bark}))}))}
  catch{notify('Backpack changes could not be saved')}
 }
 const fallTime=h=>m?.fallSeconds?.(h)??1.46
 let falling
 const motions=new Map(),sharedHits=new Set()
 // A new trunk can shake while the previous one is still toppling.
 function continueFall(){
  const a=action
  if(a?.mode!==2)return
  motions.set(a.key,{local:a,start:a.start,values:[a.x,a.y,a.h,a.lo,0,2,a.angle,a.n,a.hits,a.hi,0,0,0]})
 }
 function attach(mesh,config){m=mesh;c=config;stems=m.stemData?new Float32Array(m.memory.buffer,m.stemData(),256*16):null;loot=new Float32Array(m.memory.buffer,m.lootBuffer(),128*9);falling=new Float32Array(m.memory.buffer,m.timberData(),12*13)}
 // All players remove wood in server order. The finishing strike is also
 // the unique key of the durable stump, even if two axes land together.
 if(typeof liveWorld!=='undefined')liveWorld.on(1,(a,event)=>{
  if(!a){motions.clear();sharedHits.clear();scars.clear();m?.clearNotches();return}
  const [,x,y,h,lo,hi,dir,best,u,v,z,contact=1.08]=a,k=point(x,y)
  if(sharedHits.has(k))return
  const need=m.cutResistance(x,y,h)
  m.setCut(x,y,contact)
  const depth=m.notch(x,y,dir,a[12]?-.055:1/need),hits=depth*need
  scars.set(k,depth)
  const cut=depth>=.9999,n=cut?Math.max(3,Math.floor(h/3)):0
  const long=cut&&a[13]===1
  if(cut&&!(long?fellWhole({key:k,x,y,h,lo,hi,angle:best},contact,event.id,s.time-event.age):forge.campEdit(x,y,contact*100,50,event.id)))return
  if(cut)sharedHits.add(k)
  if(event.age>(cut?fallTime(h)+1.94:.62))return
  if(audio&&Math.hypot(...alpine.local(s).map((v,i)=>v-a[i+1]))<32)trailSound(cut?'crack':'chop')
  const angle=cut?best:dir,mode=cut?2:1
  if(event.mine&&s.walk&&s.body===0){
   motions.delete(k)
   if(cut){releaseAxe();tree=null}
   continueFall()
   action={key:k,x,y,h,lo,hi,angle,hits,need,n:long?0:n,mode,start:s.time-event.age}
   if(cut&&!long)split(action)
   impact=s.time
  }else{
   if(action?.key===k&&action.mode===1)action=null
   motions.set(k,{start:event.time,values:[x,y,h,lo,0,mode,angle,long?0:n,hits,hi,u,v,z]})
  }
 })
 function clear(){
  m.clearGrove();rafts?.clear();fallen.clear();beams.clear();dirty=true;fires.clear();farm.clear();oreTaken.clear();cracks.clear();m.clearField()
 }
 function replay([token,x,y,z,op]){
  const k=point(x,y)
  if(op>=61&&op<=63||op===232||op===233)return replayWood(x,y,z,op,token)
  if(op===50){
   m.fell(x,y);if(z>0)m.setCut(x,y,z*.01);scars.delete(k)
   if(action?.key===k&&action.mode===1)action=null
  }else if(op===51)fires.set(k,{x:x+.5,y:y+.5,key:k})
  else if(op===52)fires.delete(k)
  else if(op===53)m.removeStump(x,y)
  else if(op===54)fires.set(k,{x:x+.5,y:y+.5,key:k,z:z*.5,post:true})
  else if(op===60)fires.set(token,fixture(x,y,z))
  else if(op===55){oreTaken.add(k);m.fieldEdit(x,y,op)}
  else if(op===57)m.chipStump(x,y)
  else if(op===58||op===59){cracks.set(k,op-57);m.fieldEdit(x,y,op)}
  else if(op===56){farm.add(k);m.fieldEdit(x,y,op)}
 }
 function travel(id){
  for(const [key,move] of motions)if(move.local)motions.delete(key)
  landing.clear();fine=null;focus=preview=null;mine=debris=null;for(const d of drops){delete d.pull;delete d.bounce;delete d.tree}
  releaseAxe();near=spot=action=swing=tree=null;if(id!==undefined){scars.clear();m?.clearNotches()}
  if(pack.open)close()
 }
 function sound(freq,length,volume){
  if(!audio||!ac)return
  const osc=ac.createOscillator(),gain=ac.createGain(),t=ac.currentTime
  osc.type='triangle';osc.frequency.value=freq;osc.frequency.exponentialRampToValueAtTime(freq*.26,t+length)
  gain.gain.value=volume;gain.gain.exponentialRampToValueAtTime(.0001,t+length)
  osc.connect(gain);gain.connect(ac.destination);osc.start();osc.stop(t+length)
 }
 function scan(x,y){
  tree=null
  if(!eligible())return
  // The cut creates a stump immediately. Falling timber is a separate body.
  const trunk=m.findTree(x,y,s.yaw,c[21],+festive)
  if((action?.mode===2||!trunk||c[167]<.55||c[168]>3.2)&&m.findStump(x,y,s.yaw,c[21])){
   tree={x:c[162],y:c[163],key:point(c[162],c[163]),stump:true,h:1,need:c[165],hits:c[164],f:c[167],d:c[168]}
   return
  }
  if(!trunk)return
  const key=point(c[162],c[163])
  const need=m.cutResistance(c[162],c[163],c[164])-(goods.axe&&!scope()?1:0)
  const depth=scars.get(key)||0
  tree={key,x:c[162],y:c[163],h:c[164],lo:c[165],hi:c[166],f:c[167],d:c[168],need,depth,hits:Math.round(depth*need)}
 }
 function chop(){
  if(!m||!eligible()||panel||paused)return false
  if(beamKey("KeyX"))return true
  if(swing){
   if(swing.struck&&swing.key!=null&&s.time-swing.start>.25)swing.buffered=true
   return true
  }
  if(tree?.wood?.loose)return beamKey('KeyF')
  if(!tree){
   // An empty swing animates, but cannot acquire a hit after wind-up.
   if(c?.[248]===1&&!snake){
    swing={start:s.time,struck:true}
    if(audio)trailSound('swing')
    return true
   }
   if(!action)notify('Axe · Aim at a pine or woodland trunk within 3.2 m · F to lift timber')
   return false
  }
  if(tree.f<.55){notify('Turn '+turnHint()+' toward the trunk');return false}
  if(tree.d>3.2){notify('Step closer to the trunk');return false}
  swing={key:tree.key,start:s.time,struck:false,tree:{...tree,carve:typeof trail!=='undefined'&&trail.carving}}
  if(audio)trailSound('swing')
  return true
 }
 function strike(x,y){
  // Commit to the chosen trunk through the backswing. Do not steal
  // the hit if the next frame sees a different trunk or a new yaw.
  const target=swing.tree
  if(Math.hypot(target.x-x,target.y-y)>3.45||!eligible()){
   releaseAxe();return notify('Swing missed · Move within 3.2 m')
  }
  if(target.wood){
   if(target.wood===focus&&target.stage===focus.stage){
    if(target.stage===3){if(target.cm)shape(focus,target.cm)}
    else workWood(focus,focus.stage+1)
   }
   return
  }
  if(target.stump){
   if(m.findStump(x,y,s.yaw,c[21])&&point(c[162],c[163])===target.key){
    const done=!!c[164]||c[165]===1
    if(!forge.campEdit(target.x,target.y,1,done?53:57))return
    if(audio)trailSound(done?'crack':'chop')
    if(done){tree=null;releaseAxe()}
    notify(done?(target.need===1?'Low stump cleared · One log':'Stump cleared · Second log'):'First log cut · One swing left')
   }
   return
  }
  if(!m.findTree(x,y,Math.atan2(target.x-x,target.y-y),c[21],+festive)||point(c[162],c[163])!==target.key){
   releaseAxe();return notify('Trunk blocked or already cut')
  }
  let contact=m.axeContact(x,y,c[21]+1.72+(s.jump||0),s.yaw,s.tilt||0,target.x,target.y,target.h)
  if(contact<=0){releaseAxe();notify('Swing missed · Face the trunk and adjust height');return}
  tree=target;impact=s.time
  const online=scope()
  let dir=c[124]
  if(heldAxe&&!tree.carve){
   // Stabilise tiny head-bob changes, but let a deliberate re-aim cut
   // a different face or height. Contact is still ray-tested each hit.
   if(notchAim?.key===target.key&&Math.abs(contact-notchAim.height)<.10&&Math.cos(dir-notchAim.dir)>.995){
    contact=notchAim.height;dir=notchAim.dir
   }else notchAim={key:target.key,height:contact,dir}
  }
  const depth=online?0:recordCut(tree,contact,dir,tree.carve?-.055:1/tree.need)
  if(depth<0){releaseAxe();return notify('No room for new marks')}
  const fall=depth>=.9999
  if(!online){tree.depth=depth;tree.hits=Math.round(depth*tree.need)}
  if(audio&&!online)trailSound(fall?'crack':'chop',1-.02*tree.hits)
  if(fall||online){
   // Prefer a clear strip away from the pilot and nearby walls.
   let best=dir,reach=-1
   for(const delta of [0,.46,-.46,.91,-.91,1.31,-1.31]){
    const a=dir+delta
    let r=.65
    for(;r<tree.h;r+=.65){
     const u=tree.x+r*Math.cos(a),v=tree.y+r*Math.sin(a)
     if(m.elevation(u,v)>c[21]+1.05||m.covered(u,v,c[21]+.83))break
    }
    if(r>reach){reach=r;best=a}
   }
   if(online){
    liveWorld.post([1,tree.x,tree.y,tree.h,tree.lo,tree.hi,dir,best,x,y,c[21],contact,...(whole()?[+tree.carve,1]:tree.carve?[1]:[])])
    return
   }
   releaseAxe()
   const long=whole()
   if(!(long?fellWhole({...tree,angle:best},contact,undefined,s.time):forge.campEdit(tree.x,tree.y,contact*100,50)))return
   continueFall()
   action={...tree,start:s.time,mode:2,angle:best,n:long?0:Math.max(3,Math.floor(tree.h/3))}
   if(!long)split(action)
   tree=null
  }else{
   scars.set(tree.key,depth)
   continueFall()
   action={...tree,start:s.time,mode:1,angle:dir,n:0}
  }
 }
 const fuel=()=>goods.kindling>0?2:3
 function locate(x,y){
  const list=[]
  near=null
  for(const f of fires.values()){
   const d2=(f.x-x)**2+(f.y-y)**2
   if(d2>10000)continue
   if(f.arm&&m.caveWater?.(f.x+f.arm[0],f.y+f.arm[1],f.z+f.arm[2])>f.z+f.arm[2])continue
   f.d=d2+(f.z!=null?(f.z-c[21])**2:0);list.push(f)
   if(!f.post&&d2<2.25**2&&(!near||near.d>d2))near=f
  }
  list.sort((a,b)=>a.d-b.d)
  const mounts=new Float32Array(m.memory.buffer,m.torchBuffer(),193)
  mounts[0]=0
  for(const f of list)if(f.arm&&mounts[0]<32){
   mounts.set([f.x,f.y,f.z,...f.arm],1+6*mounts[0]++)
  }
  c[192]=Math.min(4,list.length)
  for(let i=0;i<c[192];i++){
   const f=list[i],t=s.time+f.x
   if(f.arm){
    c.set([f.x+f.arm[0],f.y+f.arm[1],f.z+f.arm[2]-.62,-2.4-.08*Math.sin(10*t)],193+4*i)
    continue
   }
   c.set([f.x,f.y,f.post?f.z:m.elevation(f.x,f.y),(f.post?2.4:1)+.055*Math.sin(9*t)+.07*Math.sin(15.1*t)],193+4*i)
  }
  spot=null
  if(!eligible()||near||logs<fuel())return
  const u=Math.floor(x+Math.sin(s.yaw)*2.95)+.5,v=Math.floor(y+Math.cos(s.yaw)*2.95)+.5
  const z=m.elevation(u,v)
  if(Math.abs(z-c[21])>1||m.covered(u,v,z+1.1))return
  for(const f of list)if(Math.hypot(u-f.x,v-f.y)<2.25)return
  for(const [e,n] of [[0,0],[.75,0],[-.75,0],[0,.75],[0,-.75]]){
   if(Math.abs(m.elevation(u+e,v+n)-z)>.42||m.ceiling(u+e,v+n,z)<9999)return
  }
  if(m.findTree(u,v,s.yaw,z,+festive)&&c[168]<1.45)return
  spot=[u,v,z]
 }
 function build(){
  if(!m||!eligible()||panel)return
  const [x,y]=alpine.local(s)
  locate(x,y)
  if(near){
   if(forge.campEdit(near.x,near.y,0,52))notify('Campfire put out')
   near=null;return
  }
  if(logs<fuel())return notify('Campfire needs 3 logs or 2 logs + kindling')
  if(!spot)return notify('Choose flat, open ground away from trees')
  if(!forge.campEdit(spot[0],spot[1],spot[2],51))return
  logs-=fuel();if(goods.kindling>0)goods.kindling--;save();sound(520,.38,.095);notify('Campfire lit · Step closer and open your pack to rest')
 }
 function toggle(){
  snake=false;torch=!torch;save();notify(torch?'Torch lit':'Torch stowed')
 }
 function close(){pack.close();menu(false)}
 function backpack(){
  if(!eligible()||panel)return
  menu(true);$('menu').close()
  if(typeof trail!=='undefined')trail.refresh()
  stock()
  $('woodTotal').textContent=logs
  $('makeText').textContent=near?'Put out campfire':goods.kindling?'Campfire · 2 logs + kindling':'Build campfire · 3 logs'
  $('makeFire').disabled=!near&&(!spot||logs<fuel())
  $('siteText').textContent=near?'The fire stays here until you put it out.':logs<fuel()?'Gather '+(fuel()-logs)+' more to build a campfire.':!spot?'Face level ground outdoors, away from trees.':'Place it three meters ahead on the ground.'
  $('holdSnake').textContent=snake?'Put snake away':'Hold snake'
  $('torchText').textContent=torch?'Stow torch':'Light torch'
  $('waitFire').hidden=!near||joined||skyRules.dayLock
  $('waitFire').textContent=night?'Rest until morning':'Rest until nightfall'
  $('campTime').textContent=clock+'  ·  '+(typeof skyTime!=='undefined'?'Local solar time · F7 for date and speed':'Earth turns in real time.')
  pack.showModal()
 }
 function key(k){
  if(!eligible()||panel)return false
  if(k==='KeyX')return holdAxe('key')
  if(k==='KeyT')toggle()
  else if(k==='KeyV')build()
  else if(k==='KeyZ')backpack()
  else return false
  return true
 }
 // One source owns the current hold. Repeat full swings, with one
 // contact per animation, never a burst of catch-up edits after a stall.
 function holdAxe(source){
  if(!axeOut()||!chop())return false
  if(!swing||swing.tree?.stage===3||carrying())return true
  if(heldAxe!==source)notchAim=null
  heldAxe=source
  lockKey=swing.key??null
  return true
 }
 function releaseAxe(source){
  if(source!=null&&heldAxe!==source)return
  heldAxe=null;lockKey=null;notchAim=null
 }
 function axeButton(button,other){
  let down=false
  button.onpointerdown=e=>{
   if(e.button!==0)return
   down=axeOut()
   if(!down)return
   e.preventDefault()
   button.setPointerCapture?.(e.pointerId)
   if(typeof trail!=='undefined')fieldcraft.stow()
   holdAxe('p'+e.pointerId)
  }
  // Keyboard and assistive clicks have no preceding pointerdown.
  button.onclick=e=>{
   if(!down||!e?.detail){if(!other?.())chop()}
   down=false
  }
 }
 window.addEventListener('keyup',e=>{if(e.code==='KeyX')releaseAxe('key')},true)
 for(const type of ['pointerup','pointercancel'])window.addEventListener(type,e=>releaseAxe('p'+e.pointerId),true)
 window.addEventListener('blur',()=>releaseAxe())
 function turnHint(){
  const [x,y]=alpine.local(s)
  return (tree.x-x)*Math.cos(s.yaw)-(tree.y-y)*Math.sin(s.yaw)>0?'right':'left'
 }
 function hud(show){
  box.hidden=!show
  hit.hidden=!show||(!tree&&!action&&!preview)
  if(!show)return
  const text=logs+(logs===1?' log':' logs')
  if(lastDisplay!==text+clock+torch){
   $('packCount').textContent=text
   $('sunClock').textContent=clock+' local'
   $('lightHand').setAttribute('aria-pressed',String(torch))
   lastDisplay=text+clock+torch
  }
  const ready=tree&&tree.f>=.55&&tree.d<=3.2
  const hitText=clock&&s.time-impact<.32&&s.time>=impact
  hit.dataset.state=hitText?'impact':ready?'ready':'aim'
  const hint=woodHint()??(action?.mode===2&&!ready?(s.time-action.start<fallTime(action.h)?'Timber!':s.time-action.start<fallTime(action.h)+.8?'Splitting '+action.n+' logs':'Walk up to each log'):tree?
   (tree.stump?'Chop stump':tree.f<.55?'Turn '+turnHint()+' to trunk':tree.d>3.2?'Step closer · 3.2 m reach':hitText?'Hit!':pad.using?'Hold RT · Chop':'Hold click or X · Chop')+'  ·  '+tree.d.toFixed(1)+' m  ·  '+(tree.stump?tree.hits+'/'+tree.need:'Last cut '+Math.round(tree.depth*100)+'%'):nearDrop||'')
  if(!hint)hit.hidden=true
  if(lastHint!==hint){
   lastHint=hint
   $('chopText').textContent=hint
   $('chopBar').style.width=(tree?(tree.depth??tree.hits/tree.need)*100:100)+'%'
  }
 }
 function frame(p,x,y){
  if(player!==s){travel();player=s}
  const on=eligible()
  const minutes=Math.floor(p.solar.hour*60)
  clock=String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0')
  night=p.sun[2]<-.04
  locate(x,y);scan(x,y);woodFrame(x,y,on)
  if(!on||panel||paused||!axeOut()||s.swim||s.wings)releaseAxe()
  if(!on)swing=null
  if(swing){
   const t=s.time-swing.start
   if(t>=.218&&!swing.struck){swing.struck=true;strike(x,y)}
   if(t>=.502){
    const queued=swing.buffered&&swing.key===tree?.key
    swing=null
    if(queued&&tree?.stump&&!heldAxe)chop()
   }
  }
  if(!swing&&heldAxe){
   if(lockKey!=null&&tree?.key!==lockKey||tree&&(tree.f<.55||tree.d>3.2||tree.stage===3)||carrying())releaseAxe()
   else if(chop())lockKey=swing?.key??null
   else releaseAxe()
  }
  const age=action?s.time-action.start:0
  if(action?.mode===2){
   const split=fallTime(action.h)
   if(age>=split&&!action.sound){if(audio)trailSound('timber');action.sound=true}
  }
  if(mine&&(!on||s.time-mine.start>=.215)){
   if(on)fracture(x,y,mine.target)
   mine=null
  }
  if(debris&&s.time-debris.time>.65)debris=null
  m.rockStrike(debris?.a+.5||0,debris?.b+.5||0,debris?.z||0,debris?s.time-debris.time:-1,(debris?.kind||1)-1)
  if(drops.length)collect(on,x,y)
  else{nearDrop='';m.lootSize(0)}
  if(action&&age>(action.mode===2?fallTime(action.h)+1.94:.62)){
   action=null
  }
  c[180]=on&&torch&&!(s.swim&&s.dive>-.06)?1.24+.045*Math.sin(17*s.time)+.073*Math.sin(s.time*10):0
  c[181]=swing?Math.min(1,(s.time-swing.start)/.502):0
  c[182]=+(on&&!!(tree||swing))
  c[188]=0
  if(action){
   c[169]=action.hi
   c.set([action.x,action.y,action.h,action.lo,age,action.mode,action.angle,action.n,action.hits],183)
  }
  c[255]=0
  for(const [key,move] of motions){
   const a=move.values,t=(move.local?s.time:liveWorld.now())-move.start
   if(move.local&&!move.local.sound&&t>=fallTime(a[2])){
    if(audio)trailSound('timber')
    move.local.sound=true
   }
   if(t>(a[5]===2?fallTime(a[2])+1.94:.62)){motions.delete(key);continue}
   if(c[255]===12||Math.hypot(a[0]-x,a[1]-y)>100)continue
   a[4]=Math.max(0,t)
   falling.set(a,13*c[255]++)
  }
  hud(on&&!panel)
 }
 axeButton(hit);$('packOpen').onclick=backpack;$('lightHand').onclick=toggle
 $('makeFire').onclick=()=>{close();build()}
 $('holdSnake').onclick=()=>{snake=!snake;close()}
 $('packTorch').onclick=()=>{close();toggle()}
 $('waitFire').onclick=()=>{
  if(!near||joined||skyRules.dayLock)return
  if(typeof skyTime!=='undefined')skyTime.rest(s,night?9:21)
  else campTimeShift+=3600*(((night?9:21)-daylight(s).hour+24)%24)
  close()
 }
 $('shutBag').onclick=close
 pack.oncancel=e=>{e.preventDefault();close()}
 window.addEventListener('keydown',e=>{
  if(!pack.open)return
  e.stopImmediatePropagation()
  if(['KeyZ','Escape','KeyT','KeyV'].includes(e.code)){
   e.preventDefault();close()
   if(e.code==='KeyT'||e.code==='KeyV')key(e.code)
  }
 },true)
 return {adjust,get adjusting(){return !!fine&&!!carrying()&&axeOut()},flush(){if(!scope()){rafts?.save();save();saveCuts()}},raftStep,holdAxe,releaseAxe,axeButton,collectPiece,beamKey,timberBlock,rewardWood,restoreCuts,stumpLog,goods,useCraft,get snake(){return snake},stow(){snake=false},get lit(){return torch},swish(){sound(326,.19,.06)},reward(n){logs+=n;save()},attach,frame,clear,replay,travel,key,chop,hide:()=>hud(false),get logs(){return logs},get target(){return tree}}
})()
