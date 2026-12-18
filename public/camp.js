// Personal supplies stay local. Finished cuts and hearths follow the same
// ordered, room-scoped journal as the buildings, including late joins.
const fieldcraft=(()=>{
 const bagKey='perigee.pack.v1',fires=new Map(),scars=new Map()
 const goods={torches:0,axe:false,pick:false,spade:false,sword:false,copper:0,iron:0,quartz:0}
 let snake=true
 let m,c,logs=0,torch=false,tree=null,action=null,swing=null,near=null
 let heldAxe=false,lockKey=null,impact=-100,spot=null,owed=0,player,clock=0,night=false,lastDisplay='',lastHint=''
 try{
  const bag=JSON.parse(localStorage.getItem(bagKey))
  if(bag&&Number.isSafeInteger(bag.logs)&&bag.logs>=0)logs=bag.logs
  torch=bag?.torch===true
  Object.assign(goods,bag?.goods||{})
 }catch{}
 const point=(x,y)=>Math.floor(x)+','+Math.floor(y)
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
 pack.innerHTML='<button id="shutBag" aria-label="Close backpack">×</button><small>EARTH &nbsp; / &nbsp; FIELD KIT</small><h2>Backpack</h2><div class="wood">'+packIcon+'<strong id="woodTotal"></strong><span>Logs</span></div><p>Forest trees and decorated pines yield logs. Stand within 3.2 m, aim at the trunk, then hold X or click repeatedly. Logs collect after the trunk splits. Crafted wood uses G instead.</p><button id="makeFire">'+fireIcon+'<span id="makeText"></span><kbd>9</kbd></button><p id="siteText"></p><button id="holdSnake">Hold snake</button><button id="packTorch">'+torchIcon+'<span id="torchText"></span><kbd>T</kbd></button><button id="waitFire">Rest by the fire</button><p id="campTime"></p>'
 document.body.append(pack)
 const recipes=[['torches','2 placeable torches',1],['axe','Carved axe',3],['pick','Wooden pickaxe',3],['spade','Wooden shovel',2],['sword','Hardwood sword',3]]
 const farm=new Set(),oreTaken=new Set(),craft=document.createElement('section')
 craft.id='recipes'
 craft.innerHTML='<h3>Workbench</h3><p id="stock"></p><div>'+recipes.map(([key,label,cost])=>'<button id="make'+key+'">'+label+'<small>'+cost+' log'+(cost===1?'':'s')+'</small></button>').join('')+'</div><p id="result"></p>'
 pack.append(craft)
 function stock(){
  $('stock').textContent=logs+' logs · '+goods.torches+' torches · '+goods.copper+' copper · '+goods.iron+' iron · '+goods.quartz+' quartz'
  for(const [key,label,cost] of recipes){
   const done=key!=='torches'&&goods[key]
   const b=$('make'+key)
   b.disabled=!!done||logs<cost
   b.innerHTML=label+'<small>'+(done?'Equipped':cost+' log'+(cost===1?'':'s'))+'</small>'
  }
  $('woodTotal').textContent=logs
 }
 for(const [key,label,cost] of recipes)$('make'+key).onclick=()=>{
  if(logs<cost||key!=='torches'&&goods[key])return
  logs-=cost
  if(key==='torches')goods.torches+=2
  else goods[key]=true
  $('result').textContent=label+' crafted · '+({torches:'Use slot 8',axe:'Cuts trees faster',pick:'Use slot 6 at ore',spade:'Use slot 7 on grass',sword:'Stronger strikes'})[key]
  save();stock()
 }
 function useCraft(i){
  if(!eligible()||panel)return
  if(i===8){build();return}
  const [x,y]=alpine.local(s),u=Math.sin(s.yaw),v=Math.cos(s.yaw)
  const reach=Math.max(1.05,Math.min(2.6,1.57/Math.tan(Math.max(.2,s.tilt||0))))
  const a=Math.floor(x+u*reach),b=Math.floor(y+v*reach),z=m.footing(a+.5,b+.5,c[21]+1.26),key=point(a,b)
  if(i===5){
   if(!goods.pick)return notify('Craft a wooden pickaxe in your backpack · Z')
   const view=new DataView(m.memory.buffer,m.oreList(),4096)
   let best=3.45,hit
   for(let n=0;n<m.oreCount();n++){
    const off=n*16,ox=view.getInt32(off,true),oy=view.getInt32(off+4,true),kind=view.getInt32(off+8,true),oz=view.getFloat32(off+12,true)
    const dx=ox+.5-x,dy=oy+.5-y,d=Math.hypot(dx,dy,oz-c[21])
    if(d<best&&dx*u+dy*v>Math.hypot(dx,dy)*.74&&!oreTaken.has(point(ox,oy))){best=d;hit=[ox,oy,kind]}
   }
   if(!hit)return notify('Face exposed crystals within 3.4 m')
   const [ox,oy,k]=hit,rock=['copper','iron','quartz'][k]
   if(forge.campEdit(ox,oy,0,55)){goods[rock]++;sound(390,.16,.09);save();notify('+1 '+rock+' · '+goods[rock]+' in pack')}
   return
  }
  if(Math.abs(z-c[21])>1.1||m.ceiling(a+.5,b+.5,z)<z+1.25)return notify('Aim at open ground nearby')
  if(i===6){
   if(!goods.spade)return notify('Craft a wooden shovel in your backpack · Z')
   if(farm.has(key))return notify('Already tilled')
   if(!m.grassland(a,b))return notify('Till only open, level grass')
   if(forge.campEdit(a,b,0,56)){sound(130,.18,.07);notify('Soil tilled')}
  }
  if(i===7){
   if(!goods.torches)return notify('Craft torches with one log · Z')
   if(fires.has(key)||m.waterDepth(a+.5,b+.5)>0||m.shoreDistance(a+.5,b+.5)<0)return notify('Choose a dry empty spot')
   if(forge.campEdit(a,b,Math.round(z*2),54)){goods.torches--;save();notify('Torch placed · '+goods.torches+' left')}
  }
 }

 function save(){
  // Award pending logs even when the page closes during the fall.
  try{localStorage.setItem(bagKey,JSON.stringify({logs:logs+owed,torch,goods}))}
  catch{notify('Backpack changes could not be saved')}
 }
 const fallTime=h=>m?.fallSeconds?.(h)??1.46
 let falling
 const motions=new Map(),sharedHits=new Map()
 function attach(mesh,config){m=mesh;c=config;falling=new Float32Array(m.memory.buffer,m.timberData(),12*13)}
 // All players count hits in server order. The finishing strike is also
 // the unique key of the durable stump, even if two axes land together.
 if(typeof liveWorld!=='undefined')liveWorld.on(1,(a,event)=>{
  if(!a){motions.clear();sharedHits.clear();scars.clear();m?.clearNotches();return}
  const [,x,y,h,lo,hi,dir,best,u,v,z,contact=1.08]=a,k=point(x,y)
  const need=3+Math.floor(h/5),hits=1+(sharedHits.get(k)||0)
  if(hits>need)return
  sharedHits.set(k,hits);scars.set(k,hits)
  const cut=hits===need,n=cut?Math.max(3,Math.floor(h/3)):0
  if(cut&&!forge.campEdit(x,y,contact*100,50,event.id))return
  m.setCut(x,y,contact);m.notch(x,y,dir,1/need)
  if(event.age>(cut?fallTime(h)+1.94:.62))return
  if(audio&&Math.hypot(...alpine.local(s).map((v,i)=>v-a[i+1]))<32)trailSound(cut?'crack':'chop')
  const angle=cut?best:dir,mode=cut?2:1
  if(event.mine&&s.walk&&s.body===0){
   motions.delete(k)
   if(cut){heldAxe=false;lockKey=null;logs+=owed;owed=n;save();tree=null}
   action={key:k,x,y,h,lo,hi,angle,hits,need,n,mode,start:s.time-event.age}
   impact=s.time
  }else{
   if(action?.key===k&&action.mode===1)action=null
   motions.set(k,{start:event.time,values:[x,y,h,lo,0,mode,angle,n,hits,hi,u,v,z]})
  }
 })
 function clear(){
  m.clearGrove();fires.clear();farm.clear();oreTaken.clear();m.clearField()
 }
 function replay([token,x,y,z,op]){
  const k=point(x,y)
  if(op===50){
   m.fell(x,y);if(z>0)m.setCut(x,y,z*.01);scars.delete(k)
   if(action?.key===k&&action.mode===1)action=null
  }else if(op===51)fires.set(k,{x:x+.5,y:y+.5,key:k})
  else if(op===52)fires.delete(k)
  else if(op===53)m.removeStump(x,y)
  else if(op===54)fires.set(k,{x:x+.5,y:y+.5,key:k,z:z*.5,post:true})
  else if(op===55){oreTaken.add(k);m.fieldEdit(x,y,op)}
  else if(op===56){farm.add(k);m.fieldEdit(x,y,op)}
 }
 function travel(){
  logs+=owed;owed=0
  heldAxe=false;lockKey=null;near=spot=action=swing=tree=null;if(typeof room==='undefined'||!room){scars.clear();m?.clearNotches()}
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
  if(!eligible()||action?.mode===2)return
  if(!m.findTree(x,y,s.yaw,c[21],+festive)){
   if(m.findStump(x,y,s.yaw,c[21]))tree={x:c[162],y:c[163],key:point(c[162],c[163]),stump:true,h:1,need:1,hits:0,f:c[167],d:c[168]}
   return
  }
  const key=point(c[162],c[163])
  tree={key,x:c[162],y:c[163],h:c[164],lo:c[165],hi:c[166],f:c[167],d:c[168],need:3+Math.floor(c[164]/5)-(goods.axe&&!joined?1:0),hits:scars.get(key)||0}
 }
 function chop(){
  if(!m||!eligible()||panel||paused)return false
  if(swing)return true
  if(!tree){
   // An empty swing animates, but cannot acquire a hit after wind-up.
   if(c?.[248]===1&&!snake){
    swing={start:s.time,struck:true}
    if(audio)trailSound('swing')
    return true
   }
   if(!action)notify('Axe · Aim at a pine or woodland trunk within 3.2 m · G for built blocks')
   return false
  }
  if(tree.f<.55){notify('Turn '+turnHint()+' toward the trunk');return false}
  if(tree.d>3.2){notify('Step closer to the trunk');return false}
  swing={key:tree.key,start:s.time,struck:false,tree:{...tree}}
  if(audio)trailSound('swing')
  return true
 }
 function strike(x,y){
  // Commit to the chosen trunk through the backswing. Do not steal
  // the hit if the next frame sees a different trunk or a new yaw.
  const target=swing.tree
  if(Math.hypot(target.x-x,target.y-y)>3.45||!eligible()){
   heldAxe=false;return notify('Swing missed · Move within 3.2 m')
  }
  if(target.stump){
   heldAxe=false
   if(m.findStump(x,y,s.yaw,c[21])&&point(c[162],c[163])===target.key&&forge.campEdit(target.x,target.y,0,53)){
    logs++;save();tree=null;notify('Stump cleared · +1 log')
   }
   return
  }
  if(!m.findTree(x,y,Math.atan2(target.x-x,target.y-y),c[21],+festive)||point(c[162],c[163])!==target.key){
   heldAxe=false;return notify('Trunk blocked or already cut')
  }
  const contact=m.axeContact(x,y,c[21]+1.72+(s.jump||0),s.yaw,s.tilt||0,target.x,target.y,target.h)
  if(contact<=0){heldAxe=false;notify('Swing missed · Face the trunk and adjust height');return}
  tree=target;impact=s.time
  const n=++tree.hits,fall=n>=tree.need
  const online=typeof room!=='undefined'&&room
  if(audio&&!online)trailSound(fall?'crack':'chop',1-.02*tree.hits)
  const dir=c[124]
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
    liveWorld.post([1,tree.x,tree.y,tree.h,tree.lo,tree.hi,dir,best,x,y,c[21],contact])
    if(fall){heldAxe=false;lockKey=null}
    return
   }
   heldAxe=false;lockKey=null
   if(!forge.campEdit(tree.x,tree.y,contact*100,50))return
   m.setCut(tree.x,tree.y,contact);m.notch(tree.x,tree.y,dir,1/tree.need)
   owed=Math.max(3,Math.floor(tree.h/3));save()
   action={...tree,start:s.time,mode:2,angle:best,n:owed}
   tree=null
  }else{
   m.setCut(tree.x,tree.y,contact);m.notch(tree.x,tree.y,dir,1/tree.need)
   scars.set(tree.key,n)
   action={...tree,start:s.time,mode:1,angle:dir,n:0}
  }
 }
 function locate(x,y){
  const list=[]
  near=null
  for(const f of fires.values()){
   const d2=(f.x-x)**2+(f.y-y)**2
   if(d2>10000)continue
   f.d=d2;list.push(f)
   if(!f.post&&d2<2.25**2&&(!near||near.d>d2))near=f
  }
  list.sort((a,b)=>a.d-b.d)
  c[192]=Math.min(4,list.length)
  for(let i=0;i<c[192];i++){
   const f=list[i],t=s.time+f.x
   c.set([f.x,f.y,f.post?f.z:m.elevation(f.x,f.y),(f.post?2.4:1)+.055*Math.sin(9*t)+.07*Math.sin(15.1*t)],193+4*i)
  }
  spot=null
  if(!eligible()||near||logs<3)return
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
  if(logs<3)return notify('Campfire needs 3 logs · Chop a nearby tree')
  if(!spot)return notify('Choose flat, open ground away from trees')
  if(!forge.campEdit(spot[0],spot[1],spot[2],51))return
  logs-=3;save();sound(520,.38,.095);notify('Campfire lit · Step closer and open your pack to rest')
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
  $('makeText').textContent=near?'Put out campfire':'Build campfire · 3 logs'
  $('makeFire').disabled=!near&&(!spot||logs<3)
  $('siteText').textContent=near?'The fire stays here until you put it out.':logs<3?'Gather '+(3-logs)+' more to build a campfire.':!spot?'Face level ground outdoors, away from trees.':'Place it three meters ahead on the ground.'
  $('holdSnake').textContent=snake?'Put snake away':'Hold snake'
  $('torchText').textContent=torch?'Stow torch':'Light torch'
  $('waitFire').hidden=!near||joined||skyRules.dayLock
  $('waitFire').textContent=night?'Rest until morning':'Rest until nightfall'
  $('campTime').textContent=clock+'  ·  '+(typeof skyTime!=='undefined'?'Local solar time · F7 for date and speed':'Earth turns in real time.')
  pack.showModal()
 }
 function key(k){
  if(!eligible()||panel)return false
  if(k==='KeyX'){
   const started=chop()
   if(started){heldAxe=true;lockKey=swing?.key}
   return started
  }
  if(k==='KeyT')toggle()
  else if(k==='KeyV')build()
  else if(k==='KeyZ')backpack()
  else return false
  return true
 }
 window.addEventListener('keyup',e=>{if(e.code==='KeyX')heldAxe=false})
 window.addEventListener('blur',()=>heldAxe=false)
 function turnHint(){
  const [x,y]=alpine.local(s)
  return (tree.x-x)*Math.cos(s.yaw)-(tree.y-y)*Math.sin(s.yaw)>0?'right':'left'
 }
 function hud(show){
  box.hidden=!show
  hit.hidden=!show||(!tree&&!action)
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
  const hint=action?.mode===2?(s.time-action.start<fallTime(action.h)?'Timber!':s.time-action.start<fallTime(action.h)+.8?'Splitting '+action.n+' logs':'Packing logs  ·  '+(action.n-owed)+'/'+action.n):tree?
   (tree.stump?'Chop stump · +1 log':tree.f<.55?'Turn '+turnHint()+' to trunk':tree.d>3.2?'Step closer · 3.2 m reach':hitText?'Hit!':pad.using?'RT · Chop':'Hold X / click · Chop')+'  ·  '+tree.d.toFixed(1)+' m  ·  '+tree.hits+'/'+tree.need:''
  if(!hint)hit.hidden=true
  if(lastHint!==hint){
   lastHint=hint
   $('chopText').textContent=hint
   $('chopBar').style.width=(tree?tree.hits/tree.need*100:100)+'%'
  }
 }
 function frame(p,x,y){
  if(player!==s){travel();player=s}
  const on=eligible()
  const minutes=Math.floor(p.solar.hour*60)
  clock=String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0')
  night=p.sun[2]<-.04
  locate(x,y);scan(x,y)
  if(!on||panel||paused)heldAxe=false
  if(!on)swing=null
  if(!swing&&heldAxe){
   if(tree&&tree.key===lockKey&&tree.f>=.55&&tree.d<=3.2)chop()
   else heldAxe=false
  }
  if(swing){
   const t=s.time-swing.start
   if(t>=.218&&!swing.struck){swing.struck=true;strike(x,y)}
   if(t>=.502)swing=null
  }
  const age=action?s.time-action.start:0
  if(action?.mode===2){
   const split=fallTime(action.h)
   if(age>=split&&!action.sound){if(audio)trailSound('timber');action.sound=true}
   // Mirror the staggered tuck in grove::action. The saved total includes
   // everything owed from the instant of felling, even on an interrupted trip.
   let picked=0
   while(owed&&age>=split+1.52+.36*(action.n-owed)/Math.max(1,action.n-1)){
    logs++;owed--;picked++
   }
   if(picked){
    if(audio)trailSound('pickup',1+.055*(action.n-owed))
    $('packOpen').animate?.([{transform:'scale(1)'},{transform:'scale(1.09)',background:'#7c4c22'},{transform:'scale(1)'}],{duration:215})
    if(!owed){notify('+'+action.n+' logs · '+logs+' in pack · V to build a campfire');save()}
   }
  }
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
   const a=move.values,t=liveWorld.now()-move.start
   if(t>(a[5]===2?fallTime(a[2])+1.94:.62)){motions.delete(key);continue}
   if(c[255]===12||Math.hypot(a[0]-x,a[1]-y)>100)continue
   a[4]=Math.max(0,t)
   falling.set(a,13*c[255]++)
  }
  hud(on&&!panel)
 }
 hit.onclick=chop;$('packOpen').onclick=backpack;$('lightHand').onclick=toggle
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
 return {goods,useCraft,get snake(){return snake},stow(){snake=false},get lit(){return torch},swish(){sound(326,.19,.06)},reward(n){logs+=n;save()},attach,frame,clear,replay,travel,key,chop,hide:()=>hud(false),get logs(){return logs},get target(){return tree}}
})()
