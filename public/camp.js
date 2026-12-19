// Personal supplies stay local. Finished cuts and hearths follow the same
// ordered, room-scoped journal as the buildings, including late joins.
const fieldcraft=(()=>{
 const bagKey='perigee.pack.v1',fires=new Map(),scars=new Map()
 const goods={kindling:0,stone:0,sand:0,soil:0,snow:0,clay:0,torches:0,axe:false,pick:false,spade:false,sword:false,copper:0,iron:0,quartz:0}
 const terrainNames=['Air','Copper','Iron','Quartz','Stone','Grass','Soil','Sand','Snow','Clay','Timber','Built surface']
 const dugSamples=new Map()
 const minerals=['log','copper','iron','quartz'],drops=[],cracks=new Map()
 const scope=()=>typeof room==='undefined'?'':room||''
 const unlimited=()=>typeof trials!=='undefined'&&trials.materials&&!scope()
 const supply=()=>unlimited()?Infinity:logs
 const countLabel=()=>unlimited()?'∞':logs
 // The total remains the inventory authority. Old packs and generic
 // quest rewards use the original pine stock without changing the count.
 const barks=[0x70432a,0x693c25,0xcac6aa,0x755137]
 const woodNames=['Pine','Hardwood','Pale wood','Brushwood']
 const tones=['#d69a54','#b46642','#e6c28b','#b98a58']
 const woodIndex=bark=>Math.max(0,barks.indexOf(bark))
 let bins=[0,0,0,0],preferred=0
 function collectLog(bark,n=1){
  const type=woodIndex(bark)
  if(!logs)preferred=type
  bins[type]+=n;logs+=n
 }
 function nextWood(){
  return unlimited()||bins[preferred]?preferred:Math.max(0,bins.findIndex(n=>n>0))
 }
 function spend(cost){
  const used=[]
  if(!unlimited())for(let i=0;i<cost;i++){
   const type=nextWood()
   bins[type]--;logs--;used.push(type)
  }
  return used
 }
 function reserve(cost){
  const bark=barks[nextWood()]
  return {cost,bark,free:!!unlimited(),used:spend(cost)}
 }
 let snake=false
 let m,c,logs=0,torch=false,tree=null,action=null,swing=null,near=null
 let heldAxe=null,lockKey=null,notchAim=null,impact=-100,spot=null,mine=null,debris=null,loot,nearDrop,player,clock=0,night=false,lastDisplay='',lastHint=''
 try{
  const bag=JSON.parse((globalThis.worldVault||localStorage).getItem(bagKey))
  if(bag&&Number.isSafeInteger(bag.logs)&&bag.logs>=0)logs=bag.logs
  bins[0]=logs
  if(Array.isArray(bag?.bins)&&bag.bins.length===4&&bag.bins.every(n=>Number.isSafeInteger(n)&&n>=0)&&
     bag.bins.reduce((a,b)=>a+b,0)===logs)bins=bag.bins
  if([0,1,2,3].includes(bag?.preferred))preferred=bag.preferred
  for(const d of bag?.drops||[])if(d.pose?.length===9&&d.pose.every(Number.isFinite))drops.push({pose:d.pose,world:d.world,bark:d.bark})
  snake=bag?.snake===true;torch=bag?.torch===true
  Object.assign(goods,bag?.goods||{})
  if(Array.isArray(bag?.samples))for(const row of bag.samples)if(Array.isArray(row)&&row.length===2)dugSamples.set(...row)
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
  try{
   const bag=JSON.parse((globalThis.worldVault||localStorage).getItem(bagKey))
   dynamics?.restoreMotion(bag?.motion)
  }catch{}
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
 const eligible=()=>s.walk&&s.body===0&&!s.trip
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
 pack.innerHTML='<button id="shutBag" aria-label="Close backpack">×</button><small>EARTH &nbsp; / &nbsp; FIELD KIT</small><h2>Backpack</h2><div class="wood">'+packIcon+'<strong id="woodTotal"></strong><span>Logs</span></div><details id="woodGuide"><summary>How to gather and build</summary><p><b>Drag</b> to aim. Tap <b>Place</b> to set wood down. When it turns gold, <b>Join</b> sticks the pieces together. Try <b>Snap</b> to make a corner or <b>Adjust</b> for small moves.</p><p>Forest trees and decorated pines yield logs. Stand within 3.2 m, aim at the trunk, then hold click, X or RT. Walk within 1.2 m of each split log. Work the same notch to fell a tree. Press / with the axe for lighter carving strokes. Stumps up to 50 cm yield one log in one swing. Taller stumps yield two. Chop bushes for kindling. Mine small stones with a pickaxe. Aim the hammer at a gold dot to detach a joint. Mine exposed veins on slopes and in caves with three pickaxe strikes, then collect the pieces. Trim fallen crowns for kindling. Strip three sections, then aim the axe. The gold line shows the cut and both lengths. Click or RT cuts, pieces up to 2 m go in your pack when you walk close or press F or △. F or △ lifts longer beams, / or LT makes firewood. Aim at water to float a beam or use a raft plank below. Click or RT on a plank to lash another log beside it. Walk onto the deck to ride. To build a log raft, bind two or three logs side by side and set the bundle on deep water. Step on and ride. On land, / or LT cycles through beam, post and plank. Press R to pin the preview. Nudge with arrows, turn with [ ], tilt with comma and period. Hold Shift for 1 cm or 1°. Press R again to aim freely. One kindling replaces one campfire log.</p><p><b>Woodshop</b> · With the axe, aim at a separate log or board. Press G or L3 to try the rip saw, hand plane or lathe. Choose a size, then Make. On joined wood, / or LT switches between One piece and Group. Cut twice and detach the middle to make a custom gap, or use Doorway for a full opening.</p><p><b>Joinery</b> · Choose Bind → Point to point. Pick A on the wall that stays, then B on the wall to move. Join pulls B to A. Turn off Snap ends to pick an exact spot. With the axe, aim at one piece and press B, then B on a touching piece. Ends and sides can meet at any angle. F lifts the whole assembly. Backspace cancels a move or detaches a piece. Gold bands mark every piece a cut will cross. Enter swings a door or gate.</p><p>B while carrying a log makes a plank. In Adjust, use Page Up/Down for height and semicolon/apostrophe for roll. Tracks are wooden rails and sleepers.</p></details><button id="makeFire">'+fireIcon+'<span id="makeText"></span><kbd>9</kbd></button><p id="siteText"></p><button id="holdSnake">Hold snake</button><button id="packTorch">'+torchIcon+'<span id="torchText"></span><kbd>T</kbd></button><button id="waitFire">Rest by the fire</button><p id="campTime"></p>'
 document.body.append(pack)
 const geo=typeof createJoinery==='function'?createJoinery():null
 const supplies=geo?.recipes||[]
 const recipes=[['log','Building log',1],...supplies,['plank','Raft plank',1],['torches','2 placeable torches',1],['axe','Carved axe',3],['pick','Wooden pickaxe',3],['spade','Wooden shovel',2],['sword','Hardwood sword',3]]
 const farm=new Set(),oreTaken=new Set(),craft=document.createElement('section')
 craft.id='recipes'
 craft.innerHTML='<h3>Workbench</h3><p id="woodTip"></p><p id="stock"></p><section id="timberBins" aria-label="Wood for the next build"></section><div>'+recipes.map(([key,label,cost])=>'<button id="make'+key+'">'+label+'<small>'+cost+' log'+(cost===1?'':'s')+'</small></button>').join('')+'</div><p id="result"></p>'
 if(pack.insertBefore)pack.insertBefore(craft,$('makeFire'))
 else pack.append(craft)
 $('timberBins').onclick=e=>{
  const type=Number(e.target.closest('button')?.dataset.wood)
  if(!woodNames[type]||!unlimited()&&!bins[type])return
  preferred=type;save();stock()
 }
 function stock(){
  $('timberBins').innerHTML=supply()?'<small>Wood for your next build</small>'+woodNames.map((name,i)=>
   '<button type="button" data-wood="'+i+'" aria-pressed="'+(i===nextWood())+'"'+(!unlimited()&&!bins[i]?' disabled':'')+
   '><i style="background:'+tones[i]+'"></i>'+name+' · '+(unlimited()?'∞':bins[i])+'</button>').join(''):''
  $('woodTip').textContent=supply()?'Pick a piece, then drag to aim. Gold means it fits.':'Chop a tree and strip the branches. Aim at the bare log and choose Woodshop, or split it and collect the logs.'
  $('stock').textContent=unlimited()?'Dev · ∞ logs, kindling, stone, torches, copper, iron and quartz':logs+' logs · '+goods.kindling+' kindling · '+goods.stone+' stone · '+goods.torches+' torches · '+goods.copper+' copper · '+goods.iron+' iron · '+goods.quartz+' quartz'+['soil','sand','snow','clay'].filter(k=>goods[k]).map(k=>' · '+goods[k]+' '+k).join('')
  for(const [key,label,cost] of recipes){
   const done=key==='log'||key==='plank'||supplies.some(r=>r[0]===key)?!!goods.beam||!!moving:key!=='torches'&&goods[key]
   const b=$('make'+key)
   b.disabled=!!done||supply()<cost
   b.innerHTML=label+'<small>'+(done?'Equipped':unlimited()?'Free':cost+' log'+(cost===1?'':'s'))+'</small>'
  }
  $('woodTotal').textContent=countLabel()
 }
 for(const [key,label,cost] of recipes)$('make'+key).onclick=()=>{
  if(supply()<cost||key!=='torches'&&goods[key])return
  const kind=supplies.findIndex(r=>r[0]===key)+1
  if(kind||key==='log'){
   if(goods.beam||moving)return
   goods.beam={kind,len:3,r:kind?.24:.18,world:scope(),...reserve(cost)}
   fine=preview=null;vertical=snake=false;save();close()
   if(typeof trail!=='undefined')trail.select(0)
   notify(label+' ready')
   return
  }
  if(key==='plank'){
   if(goods.beam||moving)return
   goods.beam={len:3,r:.36,board:true,world:scope(),...reserve(1)}
   vertical=false;preview=null;snake=false;save();close()
   if(typeof trail!=='undefined')trail.select(0)
   notify('Plank ready · Aim at water or another plank · Click or RT')
   return
  }
  spend(cost)
  if(key==='torches')goods.torches+=2
  else goods[key]=true
  $('result').textContent=label+' crafted · '+({torches:'Slot 8 · Aim at a wall or floor',axe:'Cuts trees faster',pick:'Use slot 6 at ore',spade:'Deeper scoops · Tap 7 again to change modes',sword:'Stronger strikes'})[key]
  save();stock()
 }
 function useCraft(i,mode='Dig'){
  if(!eligible()||panel)return
  if(i===6)return forge.workShovel(mode,goods.spade)
  const [x,y]=alpine.local(s),u=Math.sin(s.yaw),v=Math.cos(s.yaw)
  if(i===5){
   if(!goods.pick&&!unlimited())return notify('Craft a wooden pickaxe in your backpack · Z')
   if(!mine){mine={start:s.time,target:brush?.rock?brush:vein(x,y,u,v)||inspect(3.5)}}
   return
  }
  if(i===7)return mountTorch(x,y,u,v,mode==='Sling')
 }
 // Store centimetres plus two direction bytes in the existing integer edit
 // journal. Older vertical posts (54) retain their original coordinates.
 function fixture(x,y,z){
  const cm=Math.floor(z/65536),code=z-cm*65536,a=(code>>8)*Math.PI/128,b=(code&255)*Math.PI/510
  return {x:x/100,y:y/100,z:cm/100,post:true,arm:[.86*Math.cos(b)*Math.cos(a),.86*Math.cos(b)*Math.sin(a),.86*Math.sin(b)]}
 }
 // Express the pin and arm in the timber's own axes. Translation,
 // rotation and physics then move the light with its supporting member.
 function mountPosition(light){
  if(!light.ids)return true
  const t=shop.lookup(light.ids)
  if(!t||lifted(t))return false
  const {axes,center}=geo.bounds(shop.pose(t))
  const project=a=>axes.reduce((v,n,i)=>geo.add(v,geo.scale(n,a[i]/1000)),[0,0,0])
  ;[light.x,light.y,light.z]=geo.add(center,project(light.pin))
  light.arm=project(light.direction)
  return true
 }
 let bolt
 function flyTorch(){
  if(!m.slingBolt)return
  const dart=new Float32Array(m.memory.buffer,m.slingBolt(),7)
  dart[0]=0
  if(!bolt)return
  const {at,start,distance,source,land}=bolt
  if(s!==source||s.trip||!s.walk||s.time<start){bolt=null;return}
  const d=54*(s.time-start)
  if(d>=distance){bolt=null;land();return}
  dart.set([1,...at(d),...at(Math.max(0,d-.55))])
 }
 function mountTorch(x,y,u,v,launch=false){
  if(bolt)return
  if(!unlimited()&&!goods.torches)return notify('Craft torches with one log · Z')
  const eye=(s.feet??c[21])+1.72+(s.jump||0)
  const wood=[]
  if(shop){
   for(const t of [...beams.values(),...fallen.values()]){
    if(t.stage!==3||lifted(t)||t.loose)continue
    const p=shop.pose(t)
    if(Math.hypot(p[0]-x,p[1]-y)<t.cm/100+(launch?86:6))wood.push([t,p])
   }
   if(m.stockNearby){
    const list=new Int32Array(m.memory.buffer,m.stockNearby(x,y,eye,1),384)
    for(let i=1;i<=list[0];i++){
     const t=stockPiece(list[i])
     if(t)wood.push([t,t.pose])
    }
   }
  }
  const contains=(p,a,b,h)=>{
   const d=geo.sub([a,b,h],geo.mid(p)),{axes}=geo.bounds(p)
   if(Math.abs(geo.dot(d,axes[0]))>Math.hypot(...geo.span(p))*.5)return false
   const side=geo.dot(d,axes[1]),up=geo.dot(d,axes[2])
   return p[12]?Math.abs(side)<=p[6]&&Math.abs(up)<=p[12]:side*side+up*up<=p[6]*p[6]
  }
  const solid=(a,b,h)=>m.torchSolid(a,b,h)||wood.some(([,p])=>contains(p,a,b,h))
  let mounted,path,distance

  function trace(pitch){
   const ray=[u*Math.cos(pitch),v*Math.cos(pitch),-Math.sin(pitch)]
   // Use the same ballistic curve for collision and visible flight.
   const at=path=r=>[x+r*ray[0],y+r*ray[1],eye+r*ray[2]-(launch?4.905*(r/54)**2:0)]
   let closest=launch?84:4.81,host
   const stride=launch?.09:.05
   for(const [t,p] of wood){
    const span=launch?1:5
    for(let d=0;d<closest;d+=span){
     const from=at(d),to=at(d+span)
     const hit=timberRayHit(geo,p,from,to.map((c,i)=>(c-from[i])/span))
     if(hit&&hit.depth<=span&&d+hit.depth<closest){closest=d+hit.depth;host=t;break}
    }
   }
   for(let d=.1;d<=(launch?84:4.86);d+=stride){
    if(host&&d>=closest){
     distance=closest
     const [X,Y,Z]=at(closest)
     if(closest<.18)return
     const p=shop.pose(host),{axes,center}=geo.bounds(p)
     const local=v=>axes.map(n=>Math.round(1000*geo.dot(n,v)))
     const delta=geo.sub([X,Y,Z],center)
     const end=geo.dot(delta,axes[0]),a=geo.dot(delta,axes[1]),b=geo.dot(delta,axes[2])
     let normal
     if(Math.abs(end)>Math.hypot(...geo.span(p))*.5-.002)normal=geo.scale(axes[0],Math.sign(end))
     else if(p[12])normal=p[6]-Math.abs(a)<p[12]-Math.abs(b)?geo.scale(axes[1],Math.sign(a)):geo.scale(axes[2],Math.sign(b))
     else normal=geo.unit(geo.add(geo.scale(axes[1],a),geo.scale(axes[2],b)))
     if(normal[2]<-.66)return
     const up=normal[2]>.88?[0,0,1]:geo.unit([normal[0],normal[1],Math.max(.39,normal[2]+.96)])
     mounted=[...host.ids,[17,...local(delta),...local(geo.scale(up,.86))]]
     return [X,Y,Z,up]
    }
    if(!solid(...at(d)))continue
    let a=d-stride,b=d
    for(let i=0;i<10;i++){
     const t=(a+b)*.5
     if(solid(...at(t)))b=t;else a=t
    }
    distance=a
    if(a<.18)return null
    const [X,Y,Z]=at(a)
    // Integrate normals over a small contact disk to avoid a one-axis
    // answer on diagonal walls, grass slopes and the edge of a block.
    let nx=0,ny=0,nz=0
    for(let i=0;i<48;i++){
     const dz=(i+.5)/24-1,w=Math.sqrt(1-dz*dz),dx=w*Math.cos(i*2.39996),dy=w*Math.sin(i*2.39996)
     if(solid(X+.085*dx,Y+.085*dy,Z+.085*dz)){nx-=dx;ny-=dy;nz-=dz}
    }
    let n=Math.hypot(nx,ny,nz)
    if(launch&&(n<1||nz<-.62*n)){
     // A roof hit suspends a short upright flame just below the ceiling.
     if(ray[2]>.05)return [Math.round(100*X),Math.round(100*Y),Math.round(100*Z-112)*65536+255]
     nx=-ray[0];ny=-ray[1];nz=0;n=Math.hypot(nx,ny)
    }
    if(n<.001||nz<-.62*n)return null
    const angle=Math.round(Math.atan2(ny,nx)*128/Math.PI)&255
    const tilt=nz>.88*n?255:Math.round(510/Math.PI*Math.max(.39,Math.min(1.42,Math.atan2(nz+.96*n,Math.hypot(nx,ny)))))
    return [Math.round(100*X),Math.round(100*Y),Math.round(100*Z)*65536+angle*256+tilt]
   }
  }
  const aim=s.tilt||0,edit=trace(aim)??(!launch&&aim>=-.05&&aim<.42?trace(.64):null)
  if(!edit)return notify(launch?'No dry surface in range · Aim lower':'Aim at a wall or floor within 4.8 m')
  const f=mounted?{x:edit[0],y:edit[1],z:edit[2],arm:geo.scale(edit[3],.86)}:fixture(...edit),[dx,dy,dz]=f.arm
  for(let t=.12;t<=1.15;t+=.08)if(solid(f.x+dx*t,f.y+dy*t,f.z+dz*t))return notify('Make room above the torch')
  if(m.caveWater?.(f.x,f.y,f.z)>f.z||m.waterDepth(f.x,f.y)>.02&&f.z<m.terrainLevel(f.x,f.y)&&f.z>m.terrainLevel(f.x,f.y)-m.waterDepth(f.x,f.y)-.05)return notify('Choose a dry spot')
  for(const other of fires.values())if(mountPosition(other)&&Math.hypot(f.x-other.x,f.y-other.y,f.z-(other.z??m.elevation(other.x,other.y)))<.45)return notify('Too close to another light')
  function land(){
   if(!unlimited()&&!goods.torches)return
   if(mounted?forge.campEdit(...mounted,234):forge.campEdit(...edit,60)){
    if(!unlimited())goods.torches--
    save();notify((launch?'Torch landed · '+distance.toFixed(1)+' m':'Torch placed')+' · '+(unlimited()?'∞':goods.torches)+' left')
    if(launch&&audio)trailSound('stone',1.3)
   }
  }
  if(!launch)return land()
  bolt={at:path,distance,source:s,start:s.time,land}
  if(audio)trailSound('sling')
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
 let brush=null
 function groundTarget(p,x,y){
  brush=null
  const pick=typeof trail!=='undefined'&&trail.pickaxe
  if(!m.brushNear||!p.basis||!eligible()||panel||paused||!pick&&(!axeOut()||carrying()||tree?.wood))return
  const sites=new Float32Array(m.memory.buffer,m.brushNear(x,y),513)
  const [u,v,w]=p.basis[2],off=p.shoulder||[0,0,0]
  const eye=c[21]+p.h
  let best=Infinity
  for(let k=0;k<sites[0];k++){
   const n=k*8+1,rock=!!sites[n+7]
   if(rock!==!!pick)continue
   const a=sites[n+3],b=sites[n+4],size=sites[n+6],z=sites[n+5]+size*(rock?.2:.36)
   const d=Math.hypot(a-x,b-y,z-c[21])
   if(d>3.2||size<.05)continue
   const dx=a-x-off[0],dy=b-y-off[1],dz=z-eye-off[2],t=dx*u+dy*v+dz*w
   if(t<.05)continue
   const error=Math.hypot(dx-u*t,dy-v*t,dz-w*t)
   const radius=Math.max(.14,size*(rock?.85:.71))
   const score=t+error/radius*.55
   if(error>radius||score>=best)continue
   let blocked=false
   for(let r=.18;r<t-radius;r+=.15)if(m.torchSolid(x+off[0]+r*u,y+off[1]+r*v,eye+off[2]+r*w)){blocked=true;break}
   if(blocked)continue
   const i=sites[n],j=sites[n+1],layer=sites[n+2]
   brush={i,j,layer,rock,brush:true,x:a,y:b,key:'site'+[i,j,layer],point:[a,b,z],d,f:1,hits:0,need:1}
   best=score
  }
  if(brush&&!pick){
   if(tree?.d<brush.d&&tree.f>.55&&(tree.stump||m.axeContact(x,y,c[21]+1.72+(s.jump||0),s.yaw,s.tilt||0,tree.x,tree.y,tree.h)>0))return
   tree=brush
  }
 }
 function collectBrush(plant){
  goods[plant?'kindling':'stone']++
  save()
  notify(plant?'Bush cleared · +1 kindling':'Rock mined · +1 stone')
 }
 function clearSite(hit){
  if(brush?.key!==hit.key)return notify('Aim at the same '+(hit.rock?'rock':'bush'))
  if(!forge.campEdit(hit.i,hit.j,[8,hit.layer,hit.rock?0:1],234))return
  if(hit.rock)debris={a:hit.x-.5,b:hit.y-.5,z:hit.point[2],kind:2,time:s.time}
  sound(hit.rock?470:180,.16,.07)
  brush=tree=null
 }
 // A material is sampled at the first solid intersection. Refine the
 // boundary so an oblique ray cannot identify stone beneath shallow snow.
 function inspect(limit=30){
  if(!eligible()||!m?.surfaceMaterial||panel||paused)return
  const [x,y]=alpine.local(s),eye=(s.feet??m.elevation(x,y))+1.72+(s.jump||0)
  const a=s.tilt||0,u=Math.sin(s.yaw)*Math.cos(a),v=Math.cos(s.yaw)*Math.cos(a),w=-Math.sin(a)
  const hit=d=>m.torchSolid(x+u*d,y+v*d,eye+w*d)
  let last=.02
  for(let d=.1;d<=limit+.001;d+=d<4?.12:d<12?.29:.5){
   if(!hit(d)){last=d;continue}
   for(let k=0;k<6;k++){
    const mid=(last+d)*.5
    if(hit(mid))d=mid
    else last=mid
   }
   const i=x+u*d,j=y+v*d,z=eye+w*d,id=m.surfaceMaterial(i,j,z)
   return {terrain:true,id,name:terrainNames[id],i,j,z,d,depth:m.buriedDepth(i,j,z)}
  }
 }
 function inspectText(limit=30){
  if(!eligible()||!m||panel||paused)return ''
  const [x,y]=alpine.local(s)
  const close=vein(x,y,Math.sin(s.yaw),Math.cos(s.yaw))
  if(brush?.rock)return 'Stone · Loose rock'
  if(close)return terrainNames[close.kind]+' · Crystal'
  const t=inspect(limit)
  return t?t.name+' · '+t.d.toFixed(1)+' m'+(t.depth>.2?' · '+t.depth.toFixed(1)+' m deep':''):''
 }
 function awardSample(op,id,z){
  if(!(id>=1&&id<=9))return ''
  const item=id===5?'soil':terrainNames[id].toLowerCase()
  const k=[scope(),op[1],op[2],Math.round(z*10)].join('/')
  // A refilled cut, replay or late join cannot pay for the same layer twice.
  if(dugSamples.has(k))return ''
  dugSamples.set(k,[op[0],item]);goods[item]++;save()
  return '+1 '+item
 }
 function undoSample(id){
  for(const [k,[op,item]] of dugSamples)if(op===id){
   goods[item]=Math.max(0,goods[item]-1);dugSamples.delete(k);save();break
  }
 }
 function fracture(x,y,target){
  if(target?.terrain){
   const t=inspect(3.5)
   if(!t||t.id!==target.id||Math.hypot(t.i-target.i,t.j-target.j,t.z-target.z)>.55)return notify('Keep aiming at the seam')
   if(t.id>9||!t.id)return notify('Aim at natural rock')
   if(t.id>4&&t.id!==9)return notify(t.name+' · Use shovel 7')
   if(forge.mineFace(t)){
    debris={a:t.i-.5,b:t.j-.5,z:t.z,kind:Math.min(3,t.id),time:s.time}
    sound(520,.17,.095)
   }
   return
  }
  if(target?.brush)return clearSite(target)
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
 const rafts=typeof createRafts==='function'?createRafts(()=>m,scope,t=>forge.campEdit(...t.ids,shop.payload(t,14),234),woodIndex):null
 window.addEventListener('pagehide',()=>{dynamics?.flush(true);if(!scope())save();rafts?.save()})
 function raftStep(q,dt,ctrl){return rafts?.step(q,dt,ctrl)}
 // 232 consumes one addressed piece. Children receive distinct, replayable
 // identities even when many members share one footprint in a wall.
 const address=(id,side=0)=>[(parseInt(id.slice(0,8),16)&0x7fffffff)|(side<<31),parseInt(id.slice(8,16),16)|0]
 const timberId=a=>a[0]+':'+a[1]
 const packLimit=200 // centimetres
 function member(ids,pose,cm,cut=false){
  const key=timberId(ids)
  const t={key,ids,pose,cm,loose:cut&&cm<=packLimit,r:pose[6],bark:pose[7],stage:3,placed:true}
  beams.set(key,t)
  return t
 }
 function collectPiece(x,y,how){
  const t=beams.get(timberId([x,y]))
  if(!t)return
  // Only the winning consume operation gets the reward, including in
  // shared worlds. A reload replays geometry without awarding it again.
  if(t.built)return
  if(t.loose){
   collectLog(t.bark);save()
   if(audio)trailSound('pickup')
   notify('+1 log · '+logs+' in pack')
   return
  }
  rewardWood(t,0,how===0?5:4)
 }
 // The optional 1 in [2, cm, 1, ...raftCentre] opts new cuts into
 // separation. Older journals replay with their exact original geometry.
 let liveCut=null,freshEnds=null,onePiece=false
 function crosscut(t,cm,half=false,single=false){
  if(single&&(!t.group||t.group.size>=shop.limit)){
   notify('Detach one piece first · Assembly limit');return false
  }
  const data=single?shop.payload(t,15,cm,+!!half,t.group.size):shop.payload(t,2,cm,half&&t.cm%2?2:1)
  liveCut=crypto.randomUUID().replaceAll('-','')
  try{return forge.campEdit(...t.ids,data,234,liveCut)}
  finally{liveCut=null}
 }
 function onSettle(token,side,delta,index,end){
  if(token!==liveCut)return
  if(!index)freshEnds={start:s.time,parts:[]}
  freshEnds.parts.push(end)
  // Only the strike itself should bounce, never a replay or a reload.
  for(const t of side)t.settling={start:s.time,delta,index,pose:t.pose}
 }
 function settlingPose(t){
  const hop=t.settling
  if(!hop)return t.pose
  const age=(s.time-hop.start)/.30
  if(age>=1||age<0||hop.pose!==t.pose){delete t.settling;return t.pose}
  const q=t.pose.slice(),kick=4*age*(1-age)
  for(let i=0;i<3;i++){
   const d=hop.delta[i]*(kick*.6-(1-age)**3)+(i===2?kick*(hop.index?.093:.033):0)
   q[i]+=d;q[i+3]+=d
  }
  return q
 }
 function shape(t,cm,half=false){
  if(!t||t.stage!==3)return
  if(!(cm>0&&shop?crosscut(t,cm,half):forge.campEdit(...t.ids,cm,232)))return
  if(cm<=0&&!scope())collectPiece(...t.ids,cm)
  if(cm>0)notify('Cut · '+measure(cm)+' + '+measure(t.cm-cm)+(Math.min(cm,t.cm-cm)<=packLimit?' · Walk up to collect':''))
  if(!t.loose||focus===t){releaseAxe();focus=tree=null;impact=s.time}
  if(audio&&(cm>0||!t.loose))trailSound(cm>0?'crack':'chop')
 }
 const measure=cm=>(cm/100).toFixed(2)+' m'
 const tau=2*Math.PI
 const whole=()=>typeof trials!=='undefined'&&trials.timber
 // Reserved outside the two signed words of a player timber address.
 const settlement=-2200000000
 let fine=null,snapMode='Auto',flip=false,drawer='',precision=false,axisIndex=0,lastSnap=null
 function stockPiece(index){
  const ptr=m.stockData?.(index)
  if(!ptr)return
  const p=new Float32Array(m.memory.buffer,ptr,14),pose=Array.from(p.subarray(0,9))
  const ids=[settlement,index],cm=Math.round(100*Math.hypot(p[3]-p[0],p[4]-p[1],p[5]-p[2]))
  if(p[13])pose.push(...p.subarray(10,14))
  else if(p[9]===4)pose.push(-1,0,cm/100)
  return {key:timberId(ids),ids,pose,cm,r:p[6],bark:p[7],built:pose.length>9,profile:p[9],stage:3,placed:true,stock:true}
 }
 let stems,fractions,stemLimit=256,dirty=false,vertical=false,preview=null,focus=null
 const axeOut=()=>typeof trail==='undefined'||trail.axe
 const shop=geo&&timberWorkshop(geo,{beams,fallen,stockPiece,settlement,mesh:()=>m,rafts,member,address,timberId,trunkPose,onSettle})
 const dynamics=shop&&typeof timberPhysics==='function'?timberPhysics(geo,shop,beams,()=>m,(t,data)=>forge.campEdit(...t.ids,data,234),list=>{
  if(rafts?.afloat(list))forge.campEdit(...list[0].ids,[13,list.length],234)
 }):null
 // Wake the changed members and anything they were supporting. Keep
 // unrelated saved structures asleep, even after a full journal replay.
 function prepareWood(x,y,z,op){
  if(!dynamics||op===234&&[5,6,8,13,17].includes(z[0]))return
  if(![232,233,234,235,63].includes(op)||op===235&&![0,5,6].includes(z[0]))return
  dynamics.flush(true)
  const old=op===233||op===63||op===234&&[4,7,20].includes(z[0])||op===235&&z[0]===5?null:shop.lookup([x,y])
  const list=old?shop.parts(old):[]
  if(op===234&&[18,19].includes(z[0])){
   for(const i of [1,3]){
    const t=shop.lookup(z.slice(i,i+2))
    if(t)list.push(t)
   }
  }
  if(op===234&&z[0]===12){
   const other=shop.lookup(z.slice(1,3))
   if(other)list.push(...shop.parts(other))
  }
  const before=list.map(t=>shop.pose(t).slice())
  const count=beams.size
  return ()=>{
   const delay=op===232||op===234&&[2,15].includes(z[0])?.31:0
   for(const t of list)dynamics.wake(t,delay)
   if(beams.size>count)for(const t of [...beams.values()].slice(count))dynamics.wake(t,delay)
   if(op===235&&z[0]===5)dynamics.nearby(x,y)
   if(op===232||op===235||op===234&&[1,2,3,5,12,15,16,18,19].includes(z[0]))for(const p of before){
    const n=Math.ceil(Math.hypot(...geo.span(p)))
    for(let j=0;j<=n;j++){
     const [a,b]=geo.at(p,j/(n||1))
     dynamics.nearby(a,b,.55+p[6])
    }
   }
  }
 }
 const binder=shop&&createBinder(geo,shop,sound)
 const removing=()=>!!binder&&typeof trail!=='undefined'&&trail.removing&&eligible()&&!paused&&!panel
 const binding=()=>!!binder&&typeof trail!=='undefined'&&trail.binding&&eligible()&&!paused&&!panel
 function bindingChanged(enter){
  binder?.reset()
  if(enter){
   moving=marked=fine=preview=swing=freshEnds=null
   if(typeof clearNotice==='function'&&!noticeState)clearNotice()
   if(document.pointerLockElement===canvas)document.exitPointerLock?.()
  }
 }
 let marked=null,moving=null,postPair=null
 const carrying=()=>moving||(goods.beam?.world===scope()?goods.beam:null)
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
  // Leave the original stripped pose intact for old cut journals.
  // Until then each branch tier props up the trunk. Find a rigid angle
  // above the shoulder of the slope, keeping the true length throughout.
  if(t.stage<3){
   const crown=t.h*.11*(1-t.stage*.31)
   const support=(d,f)=>{
    const w=crown*smooth(.14,.62,f)*smooth(1.12,.78,f)
    const x=t.x+dx*d,y=t.y+dy*d
    return Math.max(at(d)+w,m.terrainLevel(x-dy*w,y+dx*w)+w*.4,
     m.terrainLevel(x+dy*w,y-dx*w)+w*.4)
   }
   let angle=Math.atan2(dz,span)
   const steps=Math.max(24,Math.ceil(len/.22))
   for(let i=0;i<4;i++){
    span=len*Math.cos(angle)
    let slope=-2
    for(let j=1;j<=steps;j++){
     const f=j/steps,d=span*f
     slope=Math.max(slope,(support(d,f)-z)/Math.max(.28,d))
    }
    angle=Math.atan(Math.min(2,slope))
   }
   span=len*Math.cos(angle)
   const rise=len*Math.sin(angle)
   lift=0
   for(let j=1;j<=steps;j++){
    const f=j/steps
    lift=Math.max(lift,support(f*span,f)-z-rise*f)
   }
   t.pose=[t.x,t.y,z+lift,t.x+dx*span,t.y+dy*span,z+lift+rise,t.r,t.bark,t.stage,t.x,t.y,t.h,t.lo,t.hi]
  }else t.pose=[t.x,t.y,z+lift,t.x+dx*span,t.y+dy*span,z+lift+dz,t.r,t.bark,t.stage,t.x,t.y,t.h,t.lo,t.hi]
  t.rev=m.worldRevision()
  return t.pose
 }
 function replayWood(x,y,z,op,token,nudge=false,half=false){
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
   if(t&&t.stage<4&&(z===t.stage+1||z===5&&t.stage===3)){
    if(t.pose&&z<=3)t.release={from:t.pose,start:s.time}
    t.stage=z;t.rev=-1
   }
   return
  }
  if(op===232){
   const key=timberId([x,y])
   if(x===settlement){
    const part=stockPiece(y)
    if(!part||z>=part.cm||z< -1||!m.unfastenStock(y))return
    if(part.built)return
    beams.set(key,part)
   }
   const t=beams.get(key)||Array.from(fallen.values()).find(a=>timberId(a.ids)===key)
   if(!t||t.built||t.stage!==3||z>=t.cm||z< -1||z<=0&&!t.placed)return
   const p=t.placed?t.pose:trunkPose(t)
   t.stage=4
   if(t.board)rafts?.remove(t)
   if(z>0){
    const cut=p.slice(0,3).map((val,i)=>val+(p[i+3]-val)*(half?.5:z/t.cm))
    const a=member(address(token),[...p.slice(0,3),...cut,t.r,t.bark,4],z,true)
    const b=member(address(token,1),[...cut,...p.slice(3,6),t.r,t.bark,4],t.cm-z,true)
    if(nudge)shop.separate(p,[[a],[b]],token,[a,b])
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
  const eye=c[21]+1.72+(s.jump||0)
  const precise=geo&&timberRayHit(geo,p[8]===3?p.slice(0,9):p,[x,y,eye],[u,v,w])
  const f=precise?.f??clamp((q*enter-r)/l2)
  const X=p[0]+dx*f,Y=p[1]+dy*f,d=Math.hypot(x-X,y-Y)
  if(d>reach)return
  return {X,Y,d,f,slide:t,point:precise?.point,aim:precise?.point||[x+dist*u,y+dist*v],score:precise?.depth??enter+.3+Math.max(0,gap-p[6])*22}
 }
 const foot=(a,b)=>m.footing?.(a,b,(s.feet??c[21])+2.05)??m.elevation(a,b)
 function supports(skip){
  return [...beams.values()].filter(t=>t.stage===3&&!skip?.has(t))
 }
 function supportLevel(x,y,width,nearby){
  let z=foot(x,y)
  for(const t of nearby){
   if(Math.abs(x-t.pose[0])>22||Math.abs(y-t.pose[1])>22)continue
   const p=t.pose,[a,b,f]=nearestOn(p,x,y)
   if(Math.hypot(x-a,y-b)>=p[6]+width)continue
   const top=t.board?p[2]+.12:p[12]?geo.floor(p,a,b):undefined
   const post=Math.hypot(p[3]-p[0],p[4]-p[1])<.01
   z=Math.max(z,top??(post?Math.max(p[2],p[5]):p[2]+(p[5]-p[2])*f+p[6]))
  }
  return z
 }
 function planBuild(X,Y,b,heading,seat,pin=fine){
  const src=b.source,kind=b.kind||0
  const parts=src?b.single?[src]:shop.parts(src):null
  const origin=src?geo.mid(b.pose):[0,0,0]
  const shapes=src?parts.map(t=>t===src?b.pose:t.pose):geo.pattern(kind,b.len,b.r,b.bark)
  const orient=pin||b.orient
  const yaw=orient?orient.yaw:pad.using&&b.copy?(s.yaw-b.turnStart)*360/tau:src?0:Math.round(heading*22.5)%360
  const upright=!src&&kind===2
  const run=src?Math.max(...shapes.map(p=>Math.hypot(p[3]-p[0],p[4]-p[1]))):b.len
  // Apply only the difference between the old and new grades. Adding
  // the whole slope again on each lift would tip a wall a little farther.
  const pitch=orient?orient.tilt:upright||src?.rig||b.copy?0:geo.grade(foot,X,Y,yaw,Math.max(.5,run))-(b.gradeX||0)
  const roll=orient?orient.roll:src?.rig||b.copy?0:src||kind===6||kind===1?geo.grade(foot,X,Y,yaw-90,2)-(b.gradeY||0):0
  const args=[Math.round(X*1000),Math.round(Y*1000),0,yaw,pitch,roll]
  const poses=shop.move(shapes,origin,args)
  const nearby=!pin&&supports(src&&!b.copy?new Set(parts):null)
  let lift=pin?.base??-Infinity
  // Pin height too. Nudging a corner into contact must not make the
  // entire assembly jump to the top of the neighbouring wall.
  if(!pin)for(const p of poses){
   const n=Math.max(1,Math.ceil(Math.hypot(p[3]-p[0],p[4]-p[1])/.18))
   const axis=geo.span(p),len=Math.hypot(...axis)
   const dz=p[12]?Math.abs(p[10]*axis[0]-p[9]*axis[1])/len*p[12]:p[6]*Math.hypot(axis[0],axis[1])/len
   for(let i=0;i<=n;i++){
    const [x,y,z]=geo.at(p,i/n)
    if(p[12]){
     for(const j of [-p[6],0,p[6]])lift=Math.max(lift,supportLevel(x+j*p[9],y+j*p[10],.02,nearby)+dz-z-j*p[11])
    }else lift=Math.max(lift,supportLevel(x,y,p[6],nearby)+dz-z)
   }
  }
  if(!pin&&parts?.some(t=>t.hull)){
   const plan=rafts.plan(X,Y,s.feet??c[21],0,b,null,true,true)
   if(plan.wet){
    const deck=poses.filter((p,i)=>parts[i].hull&&Math.abs(p[5]-p[2])<.02&&Math.abs(p[11])<.02)
    if(deck.length)lift=Math.max(lift,plan.pose[2]-Math.min(...deck.map(p=>p[2])))
   }
  }
  args[2]=Math.round(lift*1000)+(pin?.raise||0)*10
  for(const p of poses){
   p[2]+=args[2]/1000;p[5]+=args[2]/1000;p[8]=5;p[15]=+!!seat
  }
  if(b.copy){
   const data=[b.single?20:7,...args.slice(0,3),...args.slice(3).map(n=>Math.round(n*1000)),parts.length]
   return {edit:[...src.ids,data,234],poses,pose:poses[0],snap:!!seat,x:X,y:Y,yaw,pitch,roll,base:lift}
  }
  if(args.slice(3).some(n=>!Number.isInteger(n)))args.splice(3,3,...args.slice(3).map(n=>Math.round(n*1000)),1000)
  const edit=src?[...src.ids,[3,...args],234]:[0,0,[4,kind,Math.round(b.len*100),Math.round(b.r*100),b.bark,...args],234]
  return {edit,poses,pose:poses[0],snap:!!seat,x:X,y:Y,yaw,pitch,roll,base:lift}
 }
 // A height lock is a movable horizontal plane. It has no dependence on
 // the object under the cursor, unlike automatic support selection.
 function lockHeight(){
  if(!moving)return
  moving.room=null
  if(moving.lock&&!fine)moving.lock=null
  else{
   const z=moving.grip&&preview?preview.base:geo.mid(moving.pose)[2]
   moving.lock=fine?{base:fine.base+fine.raise/100,yaw:fine.yaw,tilt:fine.tilt,roll:fine.roll}:
    {base:z,yaw:0,tilt:0,roll:0}
  }
  if(moving.grip&&(fine||preview)){
   const p=fine||{...preview,tilt:preview.pitch}
   if(moving.lock)Object.assign(moving.lock,{yaw:p.yaw,tilt:p.tilt,roll:p.roll})
   startGrip(moving,p)
  }
  drawer='';fine=preview=null
  notify(moving.lock?'Height locked · Slide to line up the ends':'Height follows the ground')
 }
 function wantsPost(){
  if(!moving)return !(vertical||carrying()?.kind===2||carrying()?.orient)
  const choice=fine?.post??moving.orient?.post
  if(choice!=null)return !choice
  if(moving.group)return false
  return Math.abs(geo.unit(geo.span(preview?.pose||moving.pose))[2])<.9
 }
 function levelPiece(post){
  if(!moving)return
  if(!fine)adjust('KeyR')
  const poses=shop.parts(moving.source).map(t=>t.pose)
  const [yaw,tilt,roll]=geo.levelAngles(poses,moving.pose,post)
  const previous=planBuild(fine.x,fine.y,moving,0,null,fine)
  Object.assign(fine,{yaw,tilt,roll,mode:'',support:null,post})
  const next=planBuild(fine.x,fine.y,moving,0,null,fine)
  // Pivot at the feet. Standing a log on end must not bury half of it.
  fine.base+=geo.bottom(previous.poses)-geo.bottom(next.poses)
  preview=null;drawer='';axisIndex=post?4:2
 }
 function wallTarget(t,seen){
  if(t.stage!==3||!t.group||seen.has(t.group)||lifted(t))return
  seen.add(t.group)
  return geo.wallShape(shop.parts(t).map(u=>u.pose))
 }
 function matchCorner(b,X,Y){
  if(!b.walls?.b||!['Auto','Corner'].includes(snapMode)||fine)return
  const seen=new Set(),origin=geo.mid(b.pose)
  let candidate
  for(const support of beams.values()){
   if(Math.abs(support.pose[0]-X)>24||Math.abs(support.pose[1]-Y)>24)continue
   const fixed=wallTarget(support,seen)
   if(!fixed?.b)continue
   const fit=geo.mate(b.walls,fixed,origin,[X,Y],!!b.lock)
   if(!fit||fit.distance>(snapMode==='Corner'?3.4:Math.max(1.6,Math.min(2.6,b.len*.75)))||candidate&&fit.distance>=candidate.distance)continue
   if(b.lock&&Math.abs(fit.center[2]-b.lock.base)>.002)continue
   const [x,y,base]=fit.center
   const plan=planBuild(x,y,b,0,support.pose,{yaw:fit.yaw,tilt:0,roll:0,base})
   const refs=shop.parts(support)
   // Both ends have to make contact. A lookalike L with a different
   // footprint must not leave a gap or drive a course into another.
   const hits=plan.poses.filter(p=>refs.some(t=>geo.touching(p,t.pose)))
   if(!hits.length||!hits.some(p=>Math.abs(geo.dot(geo.unit(geo.span(p)),geo.unit(geo.span(hits[0]))))<.05))continue
   if(plan.poses.some(p=>refs.some(t=>geo.touching(p,t.pose,-.045))))continue
   candidate={...plan,support,seat:support.pose,joint:fit.joints[0],second:fit.joints[1],distance:fit.distance,mode:'Both ends'}
  }
  return candidate
 }
 function slideAtHeight(b,X,Y){
  const lock=b.lock
  const move=(x,y)=>planBuild(x,y,b,0,null,lock)
  let plan=move(X,Y)
  const near=[...beams.values()].filter(t=>t.stage===3&&!lifted(t)&&Math.abs(t.pose[0]-X)<24&&Math.abs(t.pose[1]-Y)<24)
  if(snapMode!=='Off'){
   const fit=timberAlignment(geo,plan.poses,near.map(t=>t.pose),false)
   if(fit){
    plan=move(X+fit.shift[0],Y+fit.shift[1])
    plan.guides=fit.guides
   }
  }
  const support=near.find(t=>plan.poses.some(p=>geo.touching(p,t.pose)))
  if(support){
   plan.support=support;plan.seat=support.pose;plan.snap=true;plan.mode='Touching'
   for(const p of plan.poses)p[15]=1
  }
  return plan
 }
 function beginSquare(){
  const b=moving
  if(!b?.copy||!b.walls||!b.group)return
  if(b.room){b.room=null;preview=null;return}
  const layout=geo.square(b.walls,alpine.local(s),b.reverse)
  if(!layout)return notify('Square needs matching wall lengths')
  const center=layout.center.map(n=>Math.round(n*1000)/1000),n=layout.turns.length
  const design=shop.roomPlan(b.source,center,n)
  if(!design)return notify('Use matching, upright walls · 192 pieces max')
  const poses=design.sides.flat()
  for(const p of poses){p[8]=5;p[15]=1}
  const [x,y]=center
  b.room={poses,pose:poses[0],x,y,base:b.walls.base,cost:n*b.cost,n,mode:'Square',snap:true,
   edit:[...b.source.ids,[9,b.group.size,n,Math.round(x*1000),Math.round(y*1000)],234]}
  if(n===1){
   const match=geo.mate(b.walls,b.walls,geo.mid(b.pose),center,true)
   if(match)[b.room.joint,b.room.second]=match.joints
  }
  fine=preview=null;drawer=''
 }
 function checkFootprint(plan,b){
  const others=[...beams.values()].filter(t=>t.stage===3&&!lifted(t)&&Math.abs(t.pose[0]-plan.x)<24&&Math.abs(t.pose[1]-plan.y)<24)
  let high=0,low=0
  const floor=geo.bottom(plan.poses)
  for(const p of plan.poses){
   if(others.some(t=>geo.touching(p,t.pose,-.045)))return 'Wood in the way'
   const axis=geo.unit(geo.span(p))
   const height=p[12]?Math.abs(p[11])*p[6]+Math.abs(geo.cross(axis,p.slice(9,12))[2])*p[12]:p[6]*Math.hypot(axis[0],axis[1])
   if(Math.min(p[2],p[5])-height>floor+.05)continue
   const n=Math.ceil(Math.hypot(...geo.span(p))/.25)
   for(let j=0;j<=n;j++){
    const [x,y,z]=geo.at(p,j/n)
    const d=foot(x,y)-(z-height)
    high=Math.max(high,d);low=Math.min(low,d)
   }
  }
  if(high>.045||b.room&&low<-.08)return 'Uneven base · Level soil'
 }
 function placeSquare(){
  const b=moving,r=b.room
  if(supply()<r.cost)return notify('Need '+r.cost+' logs for the missing walls')
  if(b.source.group!==b.group||b.pose!==b.source.pose||b.source.stage!==3||shop.copyCost(b.source)!==b.cost||
   !shop.roomPlan(b.source,[r.x,r.y,0],r.n))return notify('Wall changed · Select the sample again')
  const blocked=checkFootprint(r,b)
  if(blocked)return notify(blocked)
  if(!forge.campEdit(...r.edit))return
  spend(r.cost);save()
  moving=preview=fine=null;drawer=''
  sound(740,.18,.08);notify('Four walls joined · '+countLabel()+' logs left')
 }
 const millTools=['Rip saw','Hand plane','Lathe']
 function beginMill(tool=0,option=0){
  const t=moving?.project?.project==='mill'?moving.source:focus
  if(!shop.canMill(t)||marked||swing)return false
  const poses=shop.mill(t,tool,option)
  const [x,y]=geo.at(shop.pose(t),tree?.wood===t?tree.cm/t.cm:.5)
  const plan={project:'mill',tool,option,poses,pose:poses[0],x:moving?.project?.x??x,y:moving?.project?.y??y}
  moving={source:t,group:t.group,pose:t.pose,project:plan}
  releaseAxe();freshEnds=tree=focus=null;preview=plan;drawer=''
  if(document.pointerLockElement===canvas)document.exitPointerLock?.()
  sound(480+tool*130,.10,.037)
  return true
 }
 function millAction(action){
  const {source:t,project:p}=moving
  if(['joinPlace','Enter'].includes(action)){
   const problem=projectProblem(moving)
   if(problem)return notify(problem)
   if(!forge.campEdit(...t.ids,[16,p.tool,p.option,t.cm],234))return
   if(t.stage!==4)return notify('Wood changed · Select again')
   if(audio)trailSound(p.tool?'chop':'crack')
   sound([940,690,510][p.tool],.29,.07)
   notify(p.tool===0?p.poses.length+' separate pieces · Lift one at a time':p.tool===1?'Square beam ready':'Turned wood ready')
   moving=preview=tree=focus=null
   return
  }
  if(['left','right','previous','snap'].includes(action))
   return beginMill((p.tool+(['left','previous'].includes(action)?2:1))%3,p.option)
  if(['turn','shape','up','down','Slash','KeyG'].includes(action))return beginMill(p.tool,1-p.option)
  if(/^mill[012]$/.test(action))return beginMill(+action.at(-1),p.option)
  if(/^size[01]$/.test(action))return beginMill(p.tool,+action.at(-1))
 }
 // Preview the exact part list that the ordered timber edit will use.
 // A roof or doorway never follows the crosshair to a different wall.
 function startProject(project,source=focus,hit=tree){
  if(!source?.group||!source.built||source.rig)return
  const design=project==='door'?shop.doorway(source):project==='roof'?shop.roof(source):null
  if(!design&&project!=='through')return
  const [x,y]=geo.mid(source.pose)
  const plan={...design,project,x,y,snap:true,mode:project,offset:0}
  if(project==='through'){
   plan.cm=hit.cm;plan.half=hit.half
   const cut=geo.plane(source,hit.half?source.cm/2:hit.cm)
   plan.poses=shop.parts(source).filter(u=>{
    const n=Math.round(cut(u.pose).f*u.cm)
    return n>0&&n<u.cm
   }).map(u=>u.pose)
  }
  plan.pose=plan.poses[0]
  moving={source,group:source.group,pose:source.pose,project:plan}
  releaseAxe()
  marked=fine=focus=tree=swing=null;drawer='';preview=plan
  if(document.pointerLockElement===canvas)document.exitPointerLock?.()
 }
 function projectProblem(b){
  const t=b.source,p=b.project
  if(t.stage!==3||t.pose!==b.pose||t.group!==b.group||shop.lookup(t.ids)!==t)return 'Wood changed · Select again'
  const [x,y]=alpine.local(s)
  if(Math.hypot(p.x-x,p.y-y)>(s.wings?15:7))return 'Move closer'
  if(p.cost>supply())return 'Need '+p.cost+' logs'
  if(p.project==='mill')return shop.canMill(t)?undefined:'Detach the piece first'
  if(p.project==='through')return
  for(const u of beams.values()){
   if(u.stage!==3||u.group===b.group||Math.abs(p.x-u.pose[0])>24||Math.abs(p.y-u.pose[1])>24)continue
   if(p.poses.some(a=>geo.touching(a,u.pose,-.04)))return 'Wood in the way'
  }
 }
 function projectAction(action){
  const b=moving,p=b.project,t=b.source
  if(action==='cancel'||action==='Backspace'){
   moving=preview=null;drawer='';return
  }
  if(p.project==='mill')return millAction(action)
  if(action==='door'||action==='roof'){startProject(action,t);return}
  if(p.project==='door'&&['left','right','center'].includes(action)){
   const sign=geo.dot(p.along,[Math.cos(s.yaw),-Math.sin(s.yaw),0])>=0?1:-1
   const offset=action==='center'?0:Math.min(p.range,Math.max(-p.range,p.offset+(action==='left'?-10:10)*sign))
   const design=shop.doorway(t,offset)
   if(design)Object.assign(p,design,{offset,pose:design.poses[0]})
   return
  }
  // A drag, axe swing or held trigger must never authorize removal.
  if(action!=='joinPlace'&&action!=='Enter'&&!(p.project==='through'&&action==='only'))return
  const problem=projectProblem(b)
  if(problem)return notify(problem)
  const n=b.group.size
  if(p.project==='through'){
   const single=action==='only'
   if(!crosscut(t,p.cm,p.half,single))return
   if(single)onePiece=true
   notify(single?'Cut one piece':'Cut through '+p.poses.length+' pieces')
  }else{
   const roof=p.project==='roof'
   const data=roof?[11,n,p.cost]:[10,n,p.offset,p.poses.length]
   if(!forge.campEdit(...t.ids,data,234))return
   if(roof){
    spend(p.cost);save()
    notify('Roof joined · '+p.cost+' logs')
   }else notify('Doorway cut · '+p.poses.length+' logs on this wall')
  }
  sound(720,.16,.067);moving=preview=tree=focus=null;drawer=''
 }
 function planBeam(x,y,b){
  let plan=placement(x,y,b)
  if(fine?.stickGrip&&!b.lock&&plan.poses){
   const lift=groundLift(plan.poses)
   if(lift>.0005)plan=planBuild(fine.x,fine.y,b,0,null,{...fine,base:fine.base+lift})
  }
  // Reject a wall driven into another before charging a copy or writing
  // a transform. Ordinary end joints, shallow notches and flush fits stay legal.
  if(!b.room&&!b.project&&!plan.problem&&!plan.board&&!plan.posts&&(b.group||b.grip)){
   const poses=plan.poses||[plan.pose]
   for(const t of beams.values()){
    if(t.stage!==3||lifted(t)||t.board||Math.abs(t.pose[0]-plan.x)>32||Math.abs(t.pose[1]-plan.y)>32)continue
    if(poses.some(p=>geo.touching(p,t.pose,-Math.min(.095,.75*Math.min(p[12]||p[6],t.pose[12]||t.pose[6]))))){
     plan.problem='Walls overlap · Slide apart';break
    }
   }
  }
  return plan
 }
 function startGrip(b,pin){
  const [x,y]=alpine.local(s),eye=[x,y,c[21]+1.72+(s.jump||0)]
  const center=pin?[pin.x,pin.y,pin.base+(pin.raise||0)/100]:geo.mid(b.pose)
  const hit=pin?center:sight(b.pose,x,y,s.wings?12:6,.23)?.point||center
  const angles=pin?{yaw:pin.yaw,tilt:pin.tilt,roll:pin.roll}:{yaw:0,tilt:0,roll:0}
  b.grip=timberGrip(geo,eye,s.yaw,s.tilt||0,hit,center,angles)
  b.magnet=postPair=null
 }
 function betweenPosts(x,y,b,center,shape,near){
  if(snapMode!=='Auto'||b.group||b.copy||b.board||b.source?.stock||b.source?.rig||b.source?.hinge||
   Math.abs(geo.unit(geo.span(shape))[2])>.27)return
  const length=b.len,h=shape[12]||shape[6]
  const reachLimit=(s.wings?12:6)+.3
  const posts=near.filter(t=>shop.isPost(t)&&Math.hypot(t.pose[0]-x,t.pose[1]-y)<reachLimit+13)
  const eye=c[21]+1.72+(s.jump||0)
  const axis=geo.unit(geo.span(shape))
  const atHeight=(p,z)=>geo.at(p,(z-p[2])/(p[5]-p[2]))
  let best
  for(let i=0;i<posts.length;i++)for(let j=i+1;j<posts.length;j++){
   const a=posts[i],d=posts[j],p=a.pose,q=d.pose
   const stay=postPair?.includes(a)&&postPair.includes(d)
   const low=Math.max(Math.min(p[2],p[5]),Math.min(q[2],q[5]))+h
   const high=Math.min(Math.max(p[2],p[5]),Math.max(q[2],q[5]))-h
   if(high<low)continue
   const reach=Math.hypot((p[0]+p[3]+q[0]+q[3])/4-x,(p[1]+p[4]+q[1]+q[4])/4-y)
   const aim=center?center[2]:eye-reach*Math.tan(s.tilt||0)
   if(aim<low-(stay?.75:.5)||aim>high+(stay?.65:.42))continue
   let level=Math.min(high,Math.max(low,aim))
   const L=atHeight(p,level),R=atHeight(q,level)
   const u=(L[0]+R[0])/2,v=(L[1]+R[1])/2
   const width=Math.hypot(L[0]-R[0],L[1]-R[1])
   if(width<.1||width>22||Math.hypot(u-x,v-y)>reachLimit)continue
   const dx=(R[0]-L[0])/width,dy=(R[1]-L[1])/width
   const ax=center?.[0]??x+reach*Math.sin(s.yaw),ay=center?.[1]??y+reach*Math.cos(s.yaw)
   const along=(ax-u)*dx+(ay-v)*dy,across=(ay-v)*dx-(ax-u)*dy
   const gap=Math.hypot(along,across)
   // Catch a near match by BOTH ends, before an individual wall can
   // steal the magnet. A free pull away or Snap Off still releases it.
   const alignment=center?Math.abs(dx*axis[0]+dy*axis[1]):1
   const mismatch=Math.abs(width-p[6]-q[6]-length)
   const match=alignment>.79&&mismatch<Math.max(.48,.24*length)
   const radius=(match?Math.min(.76,.32+.14*length):.35)+(stay?.21:0)
   if(gap>radius||Math.abs(across)>radius*.88&&gap>.35)continue
   // When filling a bay, let the next course rest on the previous one.
   if(!b.lock)for(const rail of near){
    const r=rail.pose,m=geo.mid(r)
    if(Math.hypot(m[0]-u,m[1]-v)>.13||Math.abs(r[2]-r[5])>.03)continue
    const top=m[2]+(r[12]||r[6])+h
    if(top>=level-.085&&top-aim<2*h+.2&&top<=high)level=top
   }
   if(b.lock&&Math.abs(level-aim)>.001)continue
   level=Math.round(level*1000)/1000
   // Sample the target ground, not the floor at the old hand position.
   // Lift a low rail over a small ridge, but never break a height lock.
   if(!b.lock){
    let ground=level
    for(let j=1;j<8;j++)ground=Math.max(ground,foot(L[0]+dx*width*j/8,L[1]+dy*width*j/8)+h)
    if(ground>high+.001||ground-level>.45)continue
    level=Math.ceil(ground*1000-.00001)/1000
   }
   const score=gap+Math.abs(level-aim)*.3+Math.min(.5,mismatch*.28)+(1-alignment)*.35-(stay?.18:0)
   if(best&&best.score<=score)continue
   // Keep the same endpoint order near the midpoint so a small
   // stick wobble between the preview and RT doesn't cancel the fit.
   const reverse=stay&&Math.abs(along)<.09?postPair[0]===d:along>.001
   const pair=reverse?[d,a]:[a,d]
   const fit=shop.postFit(...pair,level,b.source,shape)
   if(!fit)continue
   const pose=fit.rail
   if([0,.25,.5,.75,1].some(f=>{const [X,Y]=geo.at(pose,f);return foot(X,Y)>level-h+.04}))continue
   const kind=b.source?-1:b.kind||0
   const data=[fit.short||fit.over?19:18,...pair[0].ids,...pair[1].ids,Math.round(level*1000),kind,Math.round(length*100),Math.round(shape[6]*100),shape[7]]
   const angles=b.source?geo.orient(b.pose,geo.unit(geo.span(pose)),[0,0,1],[b.pose]):[Math.atan2(pose[1]-pose[4],pose[3]-pose[0])*360/tau,0,0]
   pose[8]=5;pose[15]=1
   best={score,x:u,y:v,base:level,yaw:angles[0],pitch:angles[1],roll:angles[2],mode:'Between posts',
    snap:true,pose,poses:[pose],joint:fit.first,second:fit.short?null:fit.last,posts:pair,seat:pair[0].pose,fit:fit.gap,short:fit.short,over:fit.over,
    edit:[...(b.source?.ids||[0,0]),data,234]}
  }
  postPair=best?.posts
  return best
 }
 function groundLift(poses){
  let dz=0
  for(const p of poses){
   const n=Math.max(1,Math.ceil(Math.hypot(p[3]-p[0],p[4]-p[1])/.2))
   const height=geo.bounds(p).extent([0,0,1])-Math.abs(p[5]-p[2])/2
   for(let i=0;i<=n;i++){
    const [a,d,z]=geo.at(p,i/n)
    // Authored wood, including the stair still awaiting a move edit,
    // isn't terrain. Only the sculpted ground can lift a dragged piece.
    const ground=m.terrainFoot?.(a,d,(s.feet??c[21])+2.05)??foot(a,d)
    dz=Math.max(dz,ground+height-z)
   }
  }
  return dz
 }
 function dragPlacement(x,y,b){
  const grip=b.grip,eye=[x,y,c[21]+1.72+(s.jump||0)]
  let [X,Y,Z]=timberPull(grip,eye,s.yaw,s.tilt||0,!!b.lock,pad.using)
  const angles={...grip.angles}
  if(pad.using&&!b.lock){
   // Rotate about the point that was grabbed. A hand near the end of
   // a long beam must stay there even through a full turn.
   const t=s.yaw-grip.yaw
   const turn=Math.atan2(Math.sin(t),Math.cos(t))*360/tau
   const arm=geo.sub(grip.center,grip.hit)
   const shift=geo.sub(geo.rotation(turn,0,0)(arm),arm)
   X+=shift[0];Y+=shift[1];angles.yaw+=turn
  }
  const {yaw,tilt,roll}=angles
  const move=(a,d,z,pose=angles)=>planBuild(a,d,b,0,null,{...pose,base:z})
  let plan=move(X,Y,b.lock?.base??Z)
  const delta=Math.hypot(...geo.sub([X,Y,Z],grip.center))
  if(!grip.started&&delta<.008)return move(...grip.center)
  grip.started=true
  if(b.lock&&!tilt&&!roll&&b.walls?.b){
   const match=matchCorner(b,X,Y)
   if(match)return {...match,problem:checkFootprint(match,b)}
  }
  const near=supports(new Set(shop.parts(b.source))).filter(t=>!t.board&&Math.abs(t.pose[0]-X)<32&&Math.abs(t.pose[1]-Y)<32)
  const post=!b.lock&&postAt(x,y,X,Y,b,yaw/22.5,null)
  // A raised post can slide toward a corner without dropping to the
  // player's storey. Keep the close-range nudge for a flush fit.
  if(post?.post&&Math.hypot(post.x-X,post.y-Y,post.base-Z)<.1)return post
  // Terrain can support a carried load. A neighbouring wall must never
  // silently become a new floor just because one end crossed its outline.
  if(!b.lock){
   const dz=groundLift(plan.poses)
   if(dz>.0005)plan=move(X,Y,plan.base+dz)
  }
  const slot=betweenPosts(x,y,b,[X,Y,plan.base],plan.poses[0],near)
  if(slot){b.magnet=null;return slot}
  const magnet=snapMode==='Auto'&&timberMagnet(geo,plan.poses,near,b.magnet,!!b.lock)
  b.magnet=magnet
  if(magnet){
   const [dx,dy,dz]=magnet.shift
   const fit=move(X+dx,Y+dy,plan.base+dz)
   if(geo.touching(fit.poses[magnet.i],magnet.t.pose,.003)&&!checkFootprint(fit,b)){
    plan=fit
    plan.snap=true;plan.mode=magnet.edge?'Flush':'Touching'
    for(const p of plan.poses)p[15]=1
    plan.support=magnet.t;plan.seat=magnet.t.pose
    plan.joint=shop.jointPoint({a:{pose:plan.poses[magnet.i],placed:true},b:magnet.t})
   }else b.magnet=null
  }
  if(!plan.support){
   const t=near.find(t=>plan.poses.some(q=>geo.touching(q,t.pose,.025)))
   if(t){plan.support=t;plan.seat=t.pose}
  }
  if(b.lock)plan.problem=checkFootprint(plan,b)
  return plan
 }
 function placement(x,y,b){
  if(b.project){
   b.project.problem=projectProblem(b)
   return b.project
  }
  if(b.room){
   b.room.problem=supply()<b.room.cost?'Need '+b.room.cost+' logs':checkFootprint(b.room,b)
   return b.room
  }
  // Match startGrip's simulation position, including between display frames.
  if(!fine&&b.grip&&(snapMode==='Auto'||snapMode==='Off'))return dragPlacement(...alpine.local(s),b)
  if(!fine&&!b.source&&!vertical&&!b.board&&!b.orient&&!(b.kind>1)&&snapMode==='Auto'&&shop){
   const near=supports().filter(t=>Math.hypot(t.pose[0]-x,t.pose[1]-y)<(s.wings?25:18))
   const fit=betweenPosts(x,y,b,null,geo.pattern(b.kind||0,b.len,b.r,b.bark)[0],near)
   if(fit)return fit
  }
  if(b.source&&!fine&&(b.lock||!b.orient&&b.walls?.b)){
   const z=b.lock?.base??geo.mid(b.pose)[2]
   const d=Math.min(s.wings?12:6,Math.max(.42,(c[21]+1.72+(s.jump||0)-z)/Math.tan(Math.max(.04,s.tilt||0))))
   const X=x+Math.sin(s.yaw)*d,Y=y+Math.cos(s.yaw)*d
   const match=!b.lock||!b.lock.tilt&&!b.lock.roll?matchCorner(b,X,Y):null
   if(match)return {...match,problem:checkFootprint(match,b)}
   if(b.lock){
    const level=slideAtHeight(b,X,Y)
    level.problem=checkFootprint(level,b)
    return level
   }
  }
  const plan=beamAt(x,y,b)
  if(!geo||!plan||plan.post||plan.board||plan.snap||snapMode!=='Auto')return plan
  const poses=plan.poses||[plan.pose],p=poses[0]
  const refs=[]
  for(const t of beams.values()){
   if(t.stage!==3||t.board||lifted(t)||Math.abs(t.pose[0]-p[0])>32||Math.abs(t.pose[1]-p[1])>32)continue
   refs.push(t.pose)
  }
  const fit=timberAlignment(geo,poses,refs,fine)
  if(!fit)return plan
  const result=fine?plan:beamAt(x,y,b,fit.shift)
  result.guides=fit.guides
  return result
 }
 // Free-standing posts start on the walking surface. A beam high above
 // the player's feet can limit headroom but cannot become the floor.
 function postAt(x,y,X,Y,b,dir,hit){
  if(b.board||b.group||b.source?.rig||!vertical&&b.kind!==2&&!b.source&&!fine)return
  if(!b.source&&b.kind>2)return
  const pin=fine?{...fine}:b.orient?{...b.orient,raise:0}:{yaw:b.source?0:Math.round(dir*22.5)%360,tilt:0,roll:0,raise:0,base:0}
  if(vertical)pin.tilt=90
  const shape=b.source?b.source.pose:geo.pattern(b.kind||0,b.len,b.r,b.bark)[0]
  const angle=geo.rotation(pin.yaw,pin.tilt,pin.roll)
  const axis=geo.unit(angle(geo.span(shape)))
  if(Math.hypot(axis[0],axis[1])>.00001)return
  if(!fine&&hit?.point&&hit.d<Math.hypot(X-x,Y-y)+.25){
   X=hit.point[0];Y=hit.point[1]
  }
  const others=supports(!b.copy&&b.source?new Set([b.source]):null)
   .filter(t=>!t.board&&Math.abs(t.pose[0]-X)<24&&Math.abs(t.pose[1]-Y)<24)
  const feet=s.feet??c[21]
  if(m.stockNearby){
   const ids=new Int32Array(m.memory.buffer,m.stockNearby(X,Y,feet+1.6,0),384)
   for(let j=1;j<=ids[0];j++){
    const t=stockPiece(ids[j])
    if(t&&(b.copy||t.key!==b.source?.key))others.push(t)
   }
  }
  const floorAt=(a,d)=>{
   let floor=m.footing?.(a,d,feet+.14)??foot(a,d)
   for(const t of others){
    const q=t.pose,upper=Math.max(q[2],q[5])+q[6]+(q[12]||0)+.02
    const hit=timberRayHit(geo,q,[a,d,upper],[0,0,-1])
    if(hit&&upper-hit.depth<=feet+.14)floor=Math.max(floor,upper-hit.depth)
   }
   return floor
  }
  // A workbench pillar is drawn from its foot. A raised log pivots
  // about its centre. The same millimetre transform is sent on Place.
  const offset=b.kind===2?0:Math.hypot(...geo.span(shape))*.5
  if(!fine)pin.base=floorAt(X,Y)+offset
  const initial=planBuild(X,Y,b,dir,null,pin)
  const fit=fitTimberPost(geo,initial.pose,others,[x,y,0],!fine&&snapMode!=='Off')
  if(!fine)pin.base=floorAt(fit.x,fit.y)+offset
  const plan=planBuild(fit.x,fit.y,b,dir,null,pin)
  plan.post=true
  if(fit.blocked)plan.problem='Too narrow · Move the post'
  else if(fit.limit<Infinity){
   const cm=Math.floor(fit.limit*100+.001)
   if(!b.source&&cm>=10&&cm<Math.round(b.len*100))plan.trim=cm
   plan.problem='Ceiling at '+measure(cm)+(plan.trim?'':' · Shorten the post')
  }else if(fit.faces.length){
   const [a,c]=fit.faces
   plan.support=a.t;plan.seat=a.t.pose
   plan.joint=a.point;plan.second=c?.point
   plan.mode=c?'Inside corner':'Against wall'
   plan.snap=snapMode!=='Off'
   plan.pose[15]=+plan.snap
  }
  return plan
 }
 function beamAt(x,y,b,shift){
  let dir=vertical?16:fine?fine.yaw/22.5:Math.round(s.yaw*16/tau)&15
  const d=Math.max(s.swim?.9:1.45,Math.min(s.swim?2.85:s.wings?12:5.2,(s.swim?.46:1.68+(s.wings?s.jump||0:0))/Math.tan(Math.max(.12,s.tilt||0))))
  let X=fine?fine.x:Math.round((x+Math.sin(s.yaw)*d)*100)/100,Y=fine?fine.y:Math.round((y+Math.cos(s.yaw)*d)*100)/100
  let seat=null,support=null,best=Infinity,contact
  if(shift){X+=shift[0];Y+=shift[1]}
  const aimX=X,aimY=Y
  // A freshly stripped stem is also a valid support, before its first lift.
  function consider(t,p){
   if(!b.copy&&(t===b.source||b.group&&t.group===b.group)||t.stage!==3||Math.abs(x-p[0])>27||Math.abs(y-p[1])>27)return
   const hit=sight(p,x,y,s.wings?13:5.4,.32)
   if(!hit||hit.score>=best)return
   best=hit.score;seat=p;support=t;contact=hit
  }
  if(!fine&&!b.orient&&snapMode!=='Off'){
   for(const t of beams.values())consider(t,t.pose)
   for(const t of fallen.values())if(t.stage===3&&Math.abs(x-t.x)<27&&Math.abs(y-t.y)<27)
    consider(t,trunkPose(t).slice(0,9))
  }
  const post=postAt(x,y,X,Y,b,dir,contact)
  if(post)return post
  if(seat){
   const p=seat,hit=contact
   const horizontal=Math.hypot(p[3]-p[0],p[4]-p[1])
   // Align parallel courses and let posts slide along the support.
   const line=Math.round(Math.atan2(p[1]-p[4],p[3]-p[0])*16/tau)&15
   const align=horizontal>.01&&!vertical&&Math.abs(Math.cos((line-dir)*tau/16))>.8
   if(align)dir=line
   const f=horizontal<.01?.5:hit.slide
   X=p[0]+(p[3]-p[0])*f;Y=p[1]+(p[4]-p[1])*f
  }
  let pin=fine,mode='',joint,slide
  if(seat&&geo&&!vertical){
   let f=contact.slide
   const want=snapMode==='Auto'?(b.flat?'Side':f<.085||f>.915?b.walls&&!b.walls.b?'Corner':'Extend':'Stack'):snapMode
   const toward=timberSide(geo,seat,[x,y],contact.aim)
   const edge=timberEdge(geo,support,want,flip,[x,y],toward)
   if(edge!==support){
    const q=edge.pose,line=geo.span(q)
    f=sat(geo.dot(geo.sub(geo.at(seat,f),q),line)/geo.dot(line,line))
    support=edge;seat=q
   }
   const fit=timberSnap(geo,seat,f,b,want,flip,[x,y],toward)
   if(fit){
    if(['Corner','Side','Extend'].includes(fit.mode)&&support.group&&b.source){
     const wall=geo.wallShape(shop.parts(support).map(t=>t.pose))
     if(wall)fit.center[2]+=wall.base-(seat[2]+seat[5])/2+seat[6]
    }
    mode=fit.mode;joint=fit.joint;slide=fit.slide
    X=fit.center[0];Y=fit.center[1];dir=fit.yaw/22.5
    pin={yaw:fit.yaw,tilt:fit.pitch,roll:fit.roll,raise:0,base:fit.center[2]}
   }
  }
  function finish(plan){
   if(fine?.support&&fine.support.stage===3){
    support=fine.support;seat=support.placed?support.pose:support.pose.slice(0,9);mode=fine.mode||'Touching'
   }
   const poses=plan.poses||[plan.pose]
   // Free placement and pinned rotations can make a new contact at
   // any angle. Offer a nail joint without rotating either part.
   if(geo&&(fine||b.orient||snapMode==='Off')&&!plan.board){
    const touches=p=>poses.some(q=>geo.touching(q,p))
    if(!seat||!touches(seat)){
     support=null;seat=null
     let nearest=Infinity
     for(const t of beams.values()){
      if(t.stage!==3||lifted(t)||t.board)continue
      const p=t.pose,d=Math.hypot(p[0]-X,p[1]-Y)
      if(d<nearest&&d<44&&touches(p)){support=t;seat=p;nearest=d;mode='Touching'}
     }
    }
   }
   if(!support){plan.snap=false;for(const q of poses)q[15]=0;return plan}
   if(geo&&!poses.some(q=>geo.touching(q,seat))){
    for(const q of poses)q[15]=0
    plan.snap=false
    return plan
   }
   const aligned=snapMode!=='Off'
   for(const q of poses)q[15]=+aligned
   return {...plan,snap:aligned,support,seat,slide,joint:joint||(contact&&geo?.at(seat,contact.f)),mode:mode||'On top'}
  }
  if(fine?.sawn)return planBuild(X,Y,{...b,kind:1},dir,seat)
  if(pad.using&&!pin&&!vertical&&!b.board&&!seat&&!b.source&&!b.orient&&!(b.kind>1)&&!s.swim&&foot(X,Y)>=0)return finish(planBuild(X,Y,b,s.yaw*16/tau,null))
  if(b.source||b.kind||pin&&!vertical&&!b.board&&(!Number.isInteger(pin.tilt)||!Number.isInteger(pin.yaw)))return finish(planBuild(X,Y,b,dir,seat,pin))
  const slope=geo&&!pin&&!vertical?geo.grade(foot,X,Y,Math.round(dir*22.5),b.len):0
  if(!vertical&&rafts&&(!fine||!fine.tilt)&&(support?.board||!support||b.board)){
   const plan=rafts.plan(aimX,aimY,s.feet??c[21],dir,b,support?.board?support:null,b.board,!!fine||snapMode==='Off')
   if(plan){
    if(!plan.wet&&!plan.snap&&slope)return planBuild(X,Y,{...b,kind:1},dir,seat)
    return plan
   }
  }
  X=Math.round(X*100)/100;Y=Math.round(Y*100)/100
  const angle=pin?pin.tilt:slope
  const heading=pin?pin.yaw:Math.round(dir*22.5)%360
  if(!vertical&&angle)dir=heading/22.5
  const pitch=vertical?Math.PI/2:angle*tau/360
  const rise=b.len*Math.sin(pitch)
  const [u,v]=axis(dir,b.len*Math.cos(pitch))
  let z=-1e8
  if(pin&&!vertical&&pin.base!=null)z=Math.round((pin.base-rise/2)*100+pin.raise)/100
  else{
   const n=vertical?1:Math.ceil(b.len/.14),nearby=supports()
   for(let i=0;i<=n;i++){
    const a=X+u*(2*i/n-1),q=Y+v*(2*i/n-1)
    z=Math.max(z,supportLevel(a,q,b.r,nearby)-rise*i/n)
   }
   z=Math.round((z+(vertical?0:b.r))*100)/100
  }
  const data=Math.round(z*100)*16777216+(Math.max(0,barks.indexOf(b.bark))<<22)+(Math.round(b.r*100)<<16)+(dir<<11)+Math.round(b.len*100)
  const pose=[X-u,Y-v,z,X+u,Y+v,z+rise,b.r,b.bark,5]
  pose[15]=+!!seat
  const edit=(pin||angle)&&!vertical?[Math.round(X*100)*512+heading,Math.round(Y*100)*256+90+angle,
   Math.round(z*100)*16777216+(Math.max(0,barks.indexOf(b.bark))<<22)+(Math.round(b.r*100)<<16)+Math.round(b.len*100),233]:
   [Math.round(X*100),Math.round(Y*100),data,63]
  return finish({edit,pose,snap:!!seat,pitch:angle})
 }
 // Pin the ghost in world space to keep small movements independent of
 // mouse sensitivity. Release the pin to follow the ground again.
 function adjust(k,small=false){
  if(!carrying()||!axeOut()||!eligible()||panel||paused)return false
  if(moving?.project){
   if(moving.project.project==='mill'&&(k==='ArrowUp'||k==='ArrowDown')){
    projectAction(k==='ArrowUp'?'up':'down');return true
   }
   if(k==='ArrowLeft'||k==='ArrowRight'){projectAction(k==='ArrowLeft'?'left':'right');return true}
   return false
  }
  if(moving?.room)return false
  if(k==='KeyR'&&fine){
   if(moving?.lock)moving.lock={base:fine.base+fine.raise/100,yaw:fine.yaw,tilt:fine.tilt,roll:fine.roll}
   if(moving?.grip){
    startGrip(moving,fine)
    moving.orient={...moving.grip.angles,post:fine.post}
   }
   fine=null;preview=null;drawer='';return true}
  if(!['KeyR','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','BracketLeft','BracketRight','Comma','Period','Semicolon','Quote','PageUp','PageDown'].includes(k))return false
  const [x,y]=alpine.local(s)
  drawer=''
  if(!fine){
   const preview=planBeam(x,y,carrying()),p=preview.pose
   const yaw=vertical?s.yaw:Math.atan2(p[1]-p[4],p[3]-p[0])
   fine={mode:preview.mode,support:preview.support,sawn:!!(preview.poses&&carrying().board),x:preview.x??(p[0]+p[3])/2,y:preview.y??(p[1]+p[4])/2,yaw:preview.yaw??(Math.round(yaw*360/tau)%360+360)%360,
    tilt:preview.pitch||0,roll:preview.roll||0,raise:0,base:preview.base??(p[2]+p[5])/2}
  }
  if(['BracketLeft','BracketRight','Comma','Period','Semicolon','Quote'].includes(k))fine.mode=''
  const n=small?1:5
  const side=(k==='ArrowRight')-(k==='ArrowLeft'),along=(k==='ArrowUp')-(k==='ArrowDown')
  const u=Math.sin(s.yaw),v=Math.cos(s.yaw)
  const X=Math.round(fine.x*100+n*(u*along+v*side))/100,Y=Math.round(fine.y*100+n*(v*along-u*side))/100
  if((side||along)&&Math.hypot(X-x,Y-y)<(s.wings?12:6)){fine.x=X;fine.y=Y}
  fine.yaw=(fine.yaw+n*((k==='BracketRight')-(k==='BracketLeft'))+360)%360
  const b=carrying()
  if(!vertical&&(!b.board||fine.sawn)){
   const limit=b.source||b.kind||fine.sawn?180:90
   fine.tilt=Math.min(limit,Math.max(-limit,fine.tilt+n*((k==='Period')-(k==='Comma'))))
   fine.roll=(fine.roll+n*((k==='Quote')-(k==='Semicolon'))+360)%360
   fine.raise=Math.max(-1000,Math.min(2000,fine.raise+n*((k==='PageUp')-(k==='PageDown'))))
  }
  if(side||along){
   const plan=planBeam(x,y,b)
   if(plan?.post&&!plan.problem?.startsWith('Too narrow')){
    fine.x=plan.x;fine.y=plan.y
   }
  }
  preview=null;return true
 }
 function joinKey(k,dragLoose=false){
  if(!shop||swing)return false
  if(k==='Backspace'&&(moving||marked)){
   moving=marked=fine=preview=null
   notify('Cancelled');return true
  }
  const b=carrying()
  if(b){
   if(k==='KeyC'&&moving?.copy){
    const max=Math.min(4,Math.floor(supply()/moving.cost))
    moving.remaining=moving.remaining>=max?1:moving.remaining+1
    return true
   }
   if(k!=='KeyB'||moving||b.kind>1)return false
   b.kind=b.kind?0:1;b.board=vertical=false;preview=fine=null;save()
   notify(b.kind?'Sawn plank · Aim to place':'Round timber')
   return true
  }
  if(k==='KeyB'&&marked&&focus?.stage!==3){notify('Aim at the second piece · Backspace cancels');return true}
  if(!focus||focus.stage!==3||goods.beam)return false
  if(focus.group&&['Slash','only','through'].includes(k)){
   releaseAxe()
   onePiece=k==='Slash'?!onePiece:k==='only'
   if(tree?.wood===focus){
    tree.single=onePiece;tree.review=false;tree.crossings=0
   }
   notify(onePiece?'One piece · Only the outlined wood will be cut':'Group · Check all gold bands')
   return true
  }
  if(k==='KeyG'&&!marked)return beginMill()
  if(k==='KeyB'){
   const first=marked&&shop.lookup(marked)
   if(!first){
    marked=focus.ids;notify('Marked · Aim at touching timber and press B')
   }else if(timberId(first.ids)===timberId(focus.ids)||first.group&&first.group===focus.group){
    marked=null;notify('Selection cleared')
   }else if(!shop.connect(first,focus)){
    notify(shop.parts(first).length+shop.parts(focus).length>shop.limit?'Assembly limit · '+shop.limit+' pieces':'Move the pieces closer · Ends or sides must touch')
   }else if(forge.campEdit(...first.ids,shop.bind(first,focus),234)){
    marked=null;notify('Bound · '+shop.lookup(first.ids).group.size+' pieces')
   }
   return true
  }
  if(k==='Backspace'&&focus.group){
   if(forge.campEdit(...focus.ids,shop.payload(focus,1),234))notify('Timber detached')
   return true
  }
  if(k==='Enter'&&focus.hinge){
   if(forge.campEdit(...focus.ids,shop.payload(focus,5),234))notify(focus.hinge.open?'Opened':'Closed')
   return true
  }
  if(!focus.built&&!(dragLoose&&!focus.loose&&!focus.board)&&!(k==='KeyC'&&shop.canCopy(focus)))return false
  if(k==='Slash'){notify('Use Backspace to detach · Click to cut');return true}
  const copy=k==='KeyC',single=!!(copy&&onePiece&&focus.group)
  if(copy){
   if(focus.rig){notify('Bring the raft ashore to copy');return true}
   const cost=shop.copyCost(focus,single)
   if(supply()<cost){notify('Copy needs '+cost+' logs · '+logs+' in pack');return true}
  }else if(k!=='KeyF')return false
  // A lift is a local ghost. The source survives disconnects, reloads and
  // cancellation. Placement replaces it in one journal entry.
  const [x,y]=geo.mid(focus.pose)
  const run=Math.max(.5,...shop.parts(focus).map(t=>Math.hypot(t.pose[3]-t.pose[0],t.pose[4]-t.pose[1])))
  moving={source:focus,group:focus.group,pose:shop.pose(focus),original:focus.pose,len:focus.cm/100,
   copy,single,turnStart:s.yaw,cost:copy?shop.copyCost(focus,single):0,remaining:1,walls:!single&&focus.group&&geo.wallShape(shop.parts(focus).map(u=>u.pose)),
   gradeX:geo.grade(foot,x,y,0,run),gradeY:geo.grade(foot,x,y,-90,2)}
  if(!copy){
   if(snapMode!=='Off')snapMode='Auto'
   startGrip(moving)
  }
  if(copy&&!single&&focus.group){
   const axis=geo.unit(geo.span(focus.pose))
   moving.flat=Math.abs(axis[2])<.01&&shop.parts(focus).every(u=>
    Math.abs(geo.mid(u.pose)[2]-geo.mid(focus.pose)[2])<.035&&Math.abs(geo.dot(axis,geo.unit(geo.span(u.pose))))>.999)
  }
  marked=fine=focus=tree=null;vertical=false
  // The most likely destination of a copied elbow is its own opposite.
  // Offer a complete preview immediately, with an explicit free-copy exit.
  if(copy&&moving.walls?.b&&snapMode!=='Off'&&Math.abs(moving.walls.a.length-moving.walls.b.length)<.04){
   beginSquare()
   if(moving.room)return true
  }
  notify(copy?'Aim to place a copy · Original stays put':'Drag to move · Cancel puts it back')
  return true
 }
 function beamKey(k,dragLoose=false){
  if(!eligible()||!axeOut()||panel||paused)return false
  if(moving?.project){
   if(k==='Escape'&&moving.project.project==='mill'){projectAction('cancel');return true}
   projectAction(k)
   return ['Enter','Backspace','KeyF','KeyX','KeyG','KeyC','Slash'].includes(k)
  }
  if(preview?.trim&&k==='KeyG'){
   const b=carrying(),len=preview.trim/100
   if(fine&&b.kind!==2)fine.base-=(b.len-len)*.5
   b.len=len;preview=null;save()
   notify('Trimmed to '+len.toFixed(2)+' m · Check the fit before placing')
   return true
  }
  if(moving&&k==='KeyG'){lockHeight();return true}
  if(moving?.copy&&k==='KeyC'&&moving.room){beginSquare();return true}
  if(joinKey(k,dragLoose))return true
  if(carrying()){
   if(k==='Slash'&&(moving||carrying().kind)){notify('R to adjust · [ ] turn · , . tilt · ; and ’ roll');return true}
   if(k==='Slash'){
    fine=null
    const item=carrying()
    if(item.board){item.board=false;vertical=false}
    else if(vertical){vertical=false;item.board=true}
    else vertical=true
    preview=null;save();return true
   }
   if(k!=='KeyF'&&k!=='KeyX'&&k!=='joinPlace')return false
   if(preview?.unseen){findBuild();return true}
   if(moving?.room){placeSquare();return true}
   const [x,y]=alpine.local(s)
   if(fine&&Math.hypot(fine.x-x,fine.y-y)>(s.wings?12:6)){notify('Out of reach · R to release aim');return true}
   const next=planBeam(x,y,carrying())
   if(next.problem){notify(next.problem);return true}
   if(next.posts||preview?.posts){
    if(!next.posts||!preview?.posts||next.posts.some((t,i)=>t!==preview.posts[i])||Math.abs(next.base-preview.base)>.08){
     notify('Check both ends before fitting');return true
    }
    const expected=new Set((next.short?next.posts.slice(0,1):next.posts).flatMap(t=>shop.parts(t))).size+1
    if(forge.campEdit(...next.edit)){
     const rail=next.posts[0].group
     if(rail?.size!==expected||!next.short&&!rail.has(next.posts[1])){notify('Posts changed · Try again');return true}
     if(!moving)delete goods.beam
     moving=postPair=fine=preview=focus=tree=lastSnap=null;drawer='';save()
     sound(760,.14,.06);notify(next.short?'Attached to one post':next.over?'Joined both posts · Trim the ends with the axe':'Fitted to both posts · '+next.fit.toFixed(2)+' m')
    }
    return true
   }
   const join=k==='joinPlace'
   if(join&&(!next.support||next.support!==preview?.support)){notify('Aim at the joint again');return true}
   // Releasing a prebuilt part in its original slot keeps its fastenings.
   // Do not replace it with a loose body or add a no-op to the journal.
   if(!join&&moving?.source?.stock&&!moving.copy&&next.pose&&
      [0,1,2,3,4,5,9,10,11].every(i=>Math.abs((next.pose[i]||0)-(moving.pose[i]||0))<.0006)){
    moving=preview=fine=focus=tree=lastSnap=null;drawer=''
    notify('Left in place');return true
   }
   const copy=moving?.copy&&moving
   if(copy&&(copy.source.stage!==3||copy.source.group!==copy.group||copy.pose!==copy.source.pose||
    shop.copyCost(copy.source,copy.single)!==copy.cost||supply()<copy.cost)){
    moving=fine=preview=null;notify('Check your supplies and select the sample again');return true
   }
   const token=join||copy?crypto.randomUUID().replaceAll('-',''):undefined
   if(forge.campEdit(...next.edit,token)){
    const placed=copy||!moving&&join?shop.lookup(address(token)):moving&&shop.lookup(moving.source.ids)
    if(copy){
     if(!placed){moving=fine=preview=null;notify('Sample changed · No logs spent');return true}
     spend(copy.cost)
    }
    const bound=join&&placed&&shop.connect(placed,next.support)&&forge.campEdit(...placed.ids,shop.bind(placed,next.support),234)
    drawer='';lastSnap=null
    if(copy&&--copy.remaining>0&&copy.source.group===copy.group&&supply()>=copy.cost)moving=copy
    else if(moving)moving=null
    else delete goods.beam
    fine=null;preview=null;focus=tree=marked=null;save()
    if(copy)notify((bound?'Copied and joined':join?'Copied separately':'Copied')+' · '+countLabel()+' logs left'+(moving?' · '+moving.remaining+' to place':''))
    else if(join)notify(bound?'Joined · '+shop.parts(placed).length+' pieces':'Placed separately · Move closer to join')
    else notify(next.poses?(next.poses.length===1?'Timber placed':'Placed · '+next.poses.length+' pieces'):next.board?(next.snap?'Plank lashed · Walk onto the deck':'Plank set · Aim and click with a log to widen it'):vertical?'Timber post set':'Beam placed')
   }
   return true
  }
  if(focus?.board&&k==='KeyX'&&!goods.beam){
   if(!supply()){notify('One log to add a plank · F or △ to lift');return true}
   const [x,y]=alpine.local(s)
   const plan=rafts.plan(x+2*Math.sin(s.yaw),y+2*Math.cos(s.yaw),s.feet??c[21],0,
     {len:Math.min(3,focus.cm/100),bark:barks[nextWood()]},focus,true)
   if(forge.campEdit(...plan.edit)){
    spend(1);save();notify('Plank lashed · '+focus.raft.parts.size+' across · '+countLabel()+(logs===1?' log left':' logs left'))
   }
   return true
  }
  if(!focus||focus.stage!==3||goods.beam||k!=='KeyF'&&k!=='Slash')return false
  if(!swing){
   marked=null
   if(focus.placed)shape(focus,focus.loose||k==='KeyF'?0:-1)
   else workWood(focus,k==='KeyF'?5:4)
  }
  return true
 }
 function lifted(t){
  return moving&&(!moving.project||moving.project.project==='mill')&&!moving.copy&&axeOut()&&(t===moving.source||moving.group&&t.group===moving.group)
 }
 // Cast onto the actual round side, flat end or top of a board. Only
 // the surface below the feet (or a single walking step) is a floor.
 function timberFloor(x,y,z,limit=z+.46){return timberSurface(x,y,z,limit,false)}
 function timberCeiling(x,y,z){return timberSurface(x,y,z+1,z+2.1,true)}
 function timberSurface(x,y,z,limit,overhead){
  let level=overhead?Infinity:z
  if(!geo)return level
  const sample=t=>{
   if(t.stage!==3||t.loose||t.board||t.rig||lifted(t))return
   const p=t.placed?t.pose:t.pose?.slice(0,9)
   if(!p)return
   const r=p[6]+(p[12]||0)
   if(x<Math.min(p[0],p[3])-r||x>Math.max(p[0],p[3])+r||
      y<Math.min(p[1],p[4])-r||y>Math.max(p[1],p[4])+r||Math.min(p[2],p[5])-r>limit)return
   if(overhead){
    if(Math.max(p[2],p[5])+r<z)return
    const hit=timberRayHit(geo,p,[x,y,z],[0,0,1])
    if(hit)level=Math.min(level,z+hit.depth)
   }else{
    const h=Math.max(p[2],p[5])+r+.1
    const hit=timberRayHit(geo,p,[x,y,h],[0,0,-1])
    if(hit&&h-hit.depth<=limit+.001)level=Math.max(level,h-hit.depth)
   }
  }
  for(const t of beams.values())sample(t)
  for(const t of fallen.values())sample(t)
  return level
 }
 function timberBlock(q,x,y,dx,dy){
  if(!beams.size||(!dx&&!dy))return [dx,dy]
  const z=(q.feet??m.elevation(x,y))+(q.jump||0)
  const step=timberStep(q),ramp=timberStep(q,.55)
  for(const t of beams.values()){
   const p=t.pose
   if(lifted(t)||t.board||t.loose||t.stage!==3)continue
   const radius=p[6]+(p[12]||0)
   if(z>=Math.max(p[5],p[2])+radius||z+1.78<=Math.min(p[2],p[5])-radius)continue
   // Most members of a large wall cannot touch this step. The
   // closest point must be within the expanded horizontal bounds.
   const margin=radius+.3
   if(x+dx<Math.min(p[0],p[3])-margin||x+dx>Math.max(p[0],p[3])+margin||
      y+dy<Math.min(p[1],p[4])-margin||y+dy>Math.max(p[1],p[4])+margin)continue
   const {center,extent}=geo.bounds(p)
   const height=extent([0,0,1])
   if(center[2]+height<=z+step||center[2]-height>=z+1.78)continue
   if(t.built&&p[12]){
    const floor=geo.floor(p,x+dx,y+dy)
    if(floor!=null&&floor<=z+ramp)continue
    const axis=geo.span(p)
    if(Math.abs(axis[0]*p[10]-axis[1]*p[9])>.65*Math.hypot(...axis)&&Math.max(p[2],p[5])+p[12]<=z+ramp)continue
   }
   const [a,b]=nearestOn(p,x+dx,y+dy),u=x+dx-a,v=y+dy-b,d=Math.hypot(u,v)
   if(d>=p[6]+.3||u*dx+v*dy>=0||d<.0001)continue
   const push=Math.min(p[6]+.3-d,-(u*dx+v*dy)/d)
   dx+=push*u/d;dy+=push*v/d
  }
  return [dx,dy]
 }
 // Authored pieces are sampled anew from WASM each frame during the swing.
 function stillFocused(wood){
  return !!focus&&(wood===focus||wood?.stock&&focus.stock&&wood.key===focus.key)
 }
 function woodFrame(x,y,on){
  focus=preview=null
  if(!stems)return
  let n=0,best=1e6
  if(moving&&(moving.source.stage!==3||moving.source.group!==moving.group||moving.source.pose!==(moving.original||moving.pose))){
   moving=fine=null;notify('Timber changed · Pick it up again')
  }
  const first=marked&&shop.lookup(marked)
  if(!first)marked=null
  const draw=(p,t)=>{
   if(n>=stemLimit)return
   const i=16*n++
   // Sparse placement poses have no plank axes. Never pass NaN to the fast-math renderer.
   for(let j=0;j<16;j++)stems[i+j]=p[j]??0
   if(fractions){
    const k=i/4
    fractions[k]=p[0]-stems[i];fractions[k+1]=p[1]-stems[i+1]
    fractions[k+2]=p[3]-stems[i+3];fractions[k+3]=p[4]-stems[i+4]
   }
   if(t?.spin&&!p[12])stems[i+13]=t.spin
   if(t&&first&&(t===first||first.group&&t.group===first.group))stems[i+15]=2
   if(t?.group)t.row=i
  }
  const use=on&&axeOut(),b=use&&carrying(),picking=on&&(binding()||removing())
  m.previewStock?.(b?.source?.stock&&lifted(b.source)?b.source.ids[1]:-1)
  const passive=on&&!use&&pad.using,previousTree=tree
  if(picking){
   binder.targets.length=0
   if(binding()&&document.pointerLockElement===canvas)document.exitPointerLock?.()
  }
  if(b){
   if(document.pointerLockElement===canvas)document.exitPointerLock?.()
   preview=planBeam(x,y,b)
   const snap=preview.snap?(preview.support?.key||'raft')+preview.mode:null
   if(snap&&snap!==lastSnap)sound(960,.095,.045)
   lastSnap=snap
   if(!preview.project||preview.project==='roof'||preview.project==='mill')for(const p of preview.poses||[preview.pose]){
    if(preview.project==='mill'){draw(p);stems[(n-1)*16+13]=1}
    else if(preview.project)draw([...p.slice(0,8),5,0,0,0,0,0,0,1])
    else draw(p)
   }
   tree=null
  }
  let selected=-1
  function measureStem(t,p){
   if(picking&&n<stemLimit&&Math.abs(x-p[0])<28&&Math.abs(y-p[1])<28){
    binder.targets.push({t,q:t.board?shop.pose(t):t.placed?p:p.slice(0,9)})
   }
   if(!(use||passive)||b||n>=stemLimit)return
   const reach=s.wings&&(t.built||t.placed)?12:3.2
   if(Math.min(p[0],p[3])>x+reach||Math.max(p[0],p[3])<x-reach||
      Math.min(p[1],p[4])>y+reach||Math.max(p[1],p[4])<y-reach)return
   const hit=sight(p,x,y,reach,.23)
   if(!hit||hit.score>=best||!hit.point&&tree?.stump&&tree.f>.91&&hit.d>tree.d&&(s.tilt||0)<.69)return
   selected=n;best=hit.score;focus=t
   const half=!t.loose&&!t.board&&t.cm>=20&&Math.abs(hit.f-.5)*t.cm<=Math.min(Math.max(7,t.cm*.009),12,t.cm*.055)
   const cm=t.board||t.loose||t.cm<2?0:half?Math.round(t.cm/2):Math.min(t.cm-1,Math.max(1,Math.round(hit.f*t.cm)))
   // Round the guide and the blade together to the journal centimetre.
   const fraction=half?.5:cm/t.cm
   const point=cm&&geo?(hit.point?hit.point.map((v,j)=>v+(p[j+3]-p[j])*(fraction-hit.f)):geo.at(p,fraction)):null
   tree={wood:t,single:!!t.group&&onePiece,key:'log'+t.key,x:hit.X,y:hit.Y,d:hit.d,f:1,stage:3,hits:cm,need:t.cm,cm,point,half}
  }
  // Spend finite render slots on local builds, independent of creation
  // order. Order large sites by distance bands, preserving insertion
  // order within each band so a camera turn cannot shuffle a wall.
  let nearby=beams.values()
  if(beams.size>192){
   const bands=Array.from({length:27},()=>[])
   for(const t of nearby){
    const p=t.pose
    if(t.stage!==3||!p)continue
    const d=Math.max(Math.abs(x-p[0]),Math.abs(y-p[1]))
    if(d<210)bands[Math.floor(d/8)].push(t)
    else if(t.group)t.row=-1
   }
   nearby=bands.flat()
  }
  for(const t of nearby){
   const p=settlingPose(t)
   if(t.group)t.row=-1
   if(lifted(t)||t.stage!==3||Math.abs(x-p[0])>=210||Math.abs(y-p[1])>=210)continue
   if(t.loose){
    // Use the closest point in 3D, including the height of a cut post.
    const vx=p[3]-p[0],vy=p[4]-p[1],vz=p[5]-p[2]
    const a=x-p[0],b=y-p[1],h=c[21]+(s.jump||0)+t.r-p[2]
    const k=sat((vx*a+vy*b+vz*h)/(vx*vx+vy*vy+vz*vz||1))
    if(on&&!panel&&!paused&&!picking&&!marked&&!t.settling&&Math.hypot(a-vx*k,b-vy*k,h-vz*k)<=1.2){
     shape(t,0)
     if(t.stage!==3)continue
    }
   }
   measureStem(t,p);draw(p,t)
  }
  for(const t of fallen.values()){
   if(t.stage>=4||lifted(t)||Math.abs(t.x-x)>210||Math.abs(t.y-y)>210)continue
   const end=landing.get(t.key)
   if(end!=null&&s.time<end)continue
   const p=t.pose&&t.rev===m.worldRevision()?t.pose:trunkPose(t)
   if(t.release){
    const {from,start}=t.release,u=(s.time-start)/.26
    dirty=true
    if(u>=0&&u<1){
     const q=p.slice(),f=u*u,len=t.h-t.cut
     const angle=a=>Math.asin(Math.max(-1,Math.min(1,(a[5]-a[2])/len)))
     const a=angle(from)*(1-f)+angle(p)*f,run=len*Math.cos(a)
     q[2]=from[2]*(1-f)+p[2]*f
     q[3]=t.x+run*Math.cos(t.angle);q[4]=t.y+run*Math.sin(t.angle);q[5]=q[2]+len*Math.sin(a)
     draw(q);continue
    }
    delete t.release
   }
   if(end!=null){
    dirty=true
    const f=Math.max(0,1-(s.time-end)/.38)
    if(f>0){
     // Continue rotating off the hinge, settling as one rigid piece.
     const q=p.slice(),len=t.h-t.cut
     const base=m.terrainLevel(t.x,t.y)+t.cut
     q[2]+=(base-p[2])*f*f+.065*Math.sin(Math.PI*f)*f
     const strike=m.fallStop?.(t.x,t.y,t.h,t.cut,t.angle)??Math.acos(Math.max(-1,Math.min(1,(p[5]-base)/len)))
     const rest=Math.acos(Math.max(-1,Math.min(1,(p[5]-p[2])/len)))
     const a=rest+(strike-rest)*f*f,span=len*Math.sin(a),dz=len*Math.cos(a)
     q[3]=t.x+span*Math.cos(t.angle);q[4]=t.y+span*Math.sin(t.angle)
     q[5]=q[2]+dz
     draw(q);continue
    }
    landing.delete(t.key)
   }
   p[8]=t.stage;if(t.stage===3){measureStem(t,p);draw(p,t);continue}
   draw(p)
   if(!use||b)continue
   // Test points along the fallen crown, not the upright stump's cell.
   // A stripped log can be lifted from either end.
   const pitch=s.tilt||0,eye=c[21]+1.72+(s.jump||0)
   const u=Math.sin(s.yaw)*Math.cos(pitch),v=Math.cos(s.yaw)*Math.cos(pitch)
   for(let i=8;i<=24;i++){
    const a=p[0]+(p[3]-p[0])*i/24,j=p[1]+(p[4]-p[1])*i/24
    const axis=p[2]+(p[5]-p[2])*i/24
    const d=Math.hypot(a-x,j-y)
    // Aim anywhere in the leafy volume, including the branches resting
    // below a tall trunk. Shrink the selection with each pruning pass.
    const reach=t.h*.12*(1-t.stage*.31)
    const z=Math.max(axis-reach,Math.min(axis+reach,eye-d*Math.tan(pitch)))
    const r=Math.hypot(d,z-eye)
    if(d>3.2||r>3.95)continue
    const dot=((a-x)*u+(j-y)*v-(z-eye)*Math.sin(pitch))/Math.max(.01,r)
    const score=r*(1-dot)+.026*d
    if(dot<.60||focus?.stage===3||score>=best||tree?.stump&&tree.f>.91&&pitch<.69&&d>tree.d)continue
    best=score;focus=t
    tree={wood:t,key:'log'+t.key,x:a,y:j,d,f:1,stage:t.stage,hits:t.stage,need:3}
   }
  }
  if((use||picking||passive)&&!b&&m.stockNearby&&n<stemLimit){
   const list=new Int32Array(m.memory.buffer,m.stockNearby(x,y,c[21]+(s.jump||0)+1.72,+removing()),384)
   for(let j=1;j<=list[0];j++){
    const t=stockPiece(list[j])
    if(t)measureStem(t,t.pose)
   }
   if(use&&focus?.stock){selected=n;const guide=focus.pose.slice();guide[8]=8;draw(guide)}
  }
  if(freshEnds&&(s.time-freshEnds.start>=1.55||freshEnds.parts.some(t=>t.stage!==3)||!use||b||marked))freshEnds=null
  if(passive){tree=previousTree;selected=-1}
  if(selected>=0){
   // A seam under the cursor is not a request for a new 1 cm sliver.
   if(freshEnds&&(!swing||swing.struck)){
    const [a,b]=freshEnds.parts
    if(focus===a&&a.cm-tree.cm<=5||focus===b&&tree.cm<=5){
     tree.cm=0;tree.fresh=true
    }else freshEnds=null
   }
   if(stillFocused(swing?.tree?.wood)){
    tree.cm=swing.tree.cm;tree.point=swing.tree.point;tree.half=swing.tree.half
   }
   stems[16*selected+14]=tree.half?.5:tree.cm/focus.cm
   if(focus.group&&tree.cm&&!tree.single){
    const cut=geo.plane(focus,tree.half?focus.cm/2:tree.cm)
    tree.crossings=0
    const axis=geo.unit(geo.span(focus.pose)),side=geo.cross([0,0,1],axis)
    const origin=geo.mid(focus.pose)
    for(const t of focus.group){
     const {f}=cut(t.pose),n=Math.round(t.cm*f)
     if(n>0&&n<t.cm){
      tree.crossings++;if(t.row>=0)stems[t.row+14]=f
      if(!focus.rig&&Math.abs(axis[2])<.02&&Math.abs(geo.dot(geo.sub(geo.mid(t.pose),origin),side))>.16)tree.review=true
     }
    }
   }
  }
  m.stemSize(n,+dirty);dirty=false
 }
 function cutLabel(t,hit){
  if(hit.half&&t.cm%2)return '½ · '+(t.cm/200).toFixed(3)+' m each'
  return measure(hit.cm)+' + '+measure(t.cm-hit.cm)
 }
 function woodHint(){
  if(tree?.brush)return 'Bush · '+(pad.using?'RT':'Click or X')+' to clear · +1 kindling'
  if(preview&&fine)return 'Turn '+fine.yaw+'° · Tilt '+fine.tilt+'° · Roll '+fine.roll+'° · '+fine.raise+' cm'+(pad.using?' · R3 release':' · R release')
  if(preview?.project==='mill')return preview.problem||millTools[preview.tool]
  if(preview?.project)return preview.problem||(preview.project==='door'?'Highlighted wood will be removed':preview.project==='roof'?'Check the roof before joining':'Review every highlighted piece')
  if(preview?.poses)return (moving?preview.poses.length+(preview.poses.length===1?' piece':' pieces'):supplies[carrying().kind-1]?.[1]||'Timber')+' · R adjust · Click to place'
  if(marked)return 'Marked · B on touching timber to bind · Backspace cancels'
  if(preview?.board)return (preview.snap?'Lash beside raft':preview.wet?'Float plank':'Lay plank')+(pad.using?' · R3 adjust · RT':' · R adjust · Click')
  if(focus?.board)return focus.raft.parts.size+' plank deck · '+(pad.using?'RT':'Click')+' add log · '+(pad.using?'△':'F')+' lift'
  if(preview)return (preview.snap?'Snap · ':'')+measure(Math.round(carrying().len*100))+(vertical?' post':' beam')+' · '+(pad.using?'LT shape · R3 adjust · RT place':'/ shape · R adjust · Click to place')
  if(focus?.stage===3&&tree?.wood){
   if(focus.loose)return measure(focus.cm)+' log · '+(pad.using?'△':'F')+' pick up · Walk within 1.2 m'
   const label=tree.cm?cutLabel(focus,tree)+(pad.using?' · RT cut':' · Click to cut'):measure(focus.cm)
   if(focus.built)return (focus.hinge?(focus.hinge.open?'Enter close':'Enter open')+' · ':'')+(focus.group?focus.group.size+' bound · ':'')+label+(tree.crossings?' × '+tree.crossings:'')+' · F lift'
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
    else collectLog(d.bark)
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

  try{(globalThis.worldVault||localStorage).setItem(bagKey,JSON.stringify({logs,bins,preferred,torch,snake,goods,samples:[...dugSamples],motion:scope()?undefined:dynamics?.saveMotion(),drops:drops.map(({pose,world,bark})=>({pose,world,bark}))}))}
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
 function attach(mesh,config){m=mesh;c=config;stemLimit=m.stemCapacity?.()||256;fractions=m.stemFractions?new Float32Array(m.memory.buffer,m.stemFractions(),stemLimit*4):null;stems=m.stemData?new Float32Array(m.memory.buffer,m.stemData(),stemLimit*16):null;loot=new Float32Array(m.memory.buffer,m.lootBuffer(),128*9);falling=new Float32Array(m.memory.buffer,m.timberData(),12*13)}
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
  binder?.reset();freshEnds=null;onePiece=false
  moving=marked=fine=preview=focus=null
  beamCache=lastBeam=null;dynamics?.clear();target=null;m.clearErased?.();m.clearBrush?.();brush=null;m.clearGrove();rafts?.clear();fallen.clear();beams.clear();dirty=true;fires.clear();farm.clear();oreTaken.clear();cracks.clear();m.clearField()
 }
 function replay([token,x,y,z,op]){
  const k=point(x,y)
  if(op===235){
   beamCache=null
   const [kind,height]=z
   if(kind===7)m.harvestBrush(x,y,height)
   if(kind===8){oreTaken.add(k);m.fieldEdit(x,y,55)}
   if(kind===6){shop.detach([x,y],z.slice(1),token);dirty=true}
   if(kind===0){shop.remove([x,y],token);dirty=true}
   if(kind===1)m.eraseAnimal(x+y*65536)
   if(kind===2){m.fell(x,y);m.removeStump(x,y);scars.delete(k)}
   if(kind===3)fires.delete(k)
   if(kind===4)for(const id of fires.keys()){
    const [a,b]=address(id)
    if(a===x&&b===y){fires.delete(id);break}
   }
   if(kind===5&&!m.stockCell(x,y,height)&&m.modified(x,y)){
    const mat=m.solidAt(x,y,height)
    if(mat&&mat!==6&&mat!==7)m.edit(x,y,height,0)
   }
   return
  }
  if(op===234){
   if(z[0]===17){
    const light={post:true,ids:[x,y],pin:z.slice(1,4),direction:z.slice(4)}
    if(mountPosition(light)){
     const t=shop.lookup(light.ids)
     if(t.placed&&!t.stock&&!t.board)t.built=true
     fires.set(token,light)
    }
    return
   }
   if(z[0]===8){m.harvestBrush(x,y,z[1]);return}
   dirty=true
   if(shop&&Array.isArray(z)&&z.length===3&&z[0]===2&&[1,2].includes(z[2])&&Number.isSafeInteger(z[1])&&z[1]>0){
    const t=shop.lookup([x,y])
    if(t&&!t.built&&!t.board&&(z[2]===1||z[1]===Math.round(t.cm/2)))return replayWood(x,y,z[1],232,token,true,z[2]===2)
   }
   shop?.replay([x,y],z,token);return
  }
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
  bolt=null
  if(id!==undefined)dynamics?.flush()
  for(const [key,move] of motions)if(move.local)motions.delete(key)
  binder?.reset();freshEnds=null;onePiece=false
  drawer='';lastSnap=null;outOfView=false
  moving=marked=null;landing.clear();fine=null;focus=preview=null;mine=debris=null;for(const d of drops){delete d.pull;delete d.bounce;delete d.tree}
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
   tree={x:c[162],y:c[163],key:point(c[162],c[163]),stump:true,radius:c[166],h:1,need:c[165],hits:c[164],f:c[167],d:c[168]}
   return
  }
  if(!trunk)return
  const key=point(c[162],c[163])
  const need=m.cutResistance(c[162],c[163],c[164])-(goods.axe&&!scope()?1:0)
  const depth=scars.get(key)||0
  tree={key,x:c[162],y:c[163],h:c[164],lo:c[165],hi:c[166],f:c[167],d:c[168],need,depth,hits:Math.round(depth*need)}
 }
 function markAxe(p,x,y){
  c[118]=0
  if(!tree||!axeOut()||tree.d>3.2||tree.f<.55||carrying()||tree.fresh)return
  if(!tree.wood&&!tree.brush){
   let h,dir,r
   if(tree.stump){
    h=tree.hits||tree.need===1?.055:m.cutHeight(tree.x,tree.y)*.51
    dir=Math.atan2(tree.y-y,tree.x-x);r=tree.radius||.2
   }else{
    h=m.axeContact(x,y,c[21]+1.72+(s.jump||0),s.yaw,s.tilt||0,tree.x,tree.y,tree.h)
    if(h<=0){tree.miss=true;return}
    dir=c[124];r=c[119]
    tree.contact=h;tree.dir=dir
   }
   const z=m.terrainLevel(tree.x,tree.y)+h
   const at=a=>[tree.x-Math.cos(a)*r,tree.y-Math.sin(a)*r,z]
   tree.arc=Array.from({length:15},(_,j)=>at(dir+.13*(j-7)))
   tree.point=tree.arc[7]
  }
  if(!tree.point)return
  const [a,b,h]=tree.point
  c.set([a-x,b-y,h-c[21]-p.h,1],115)
 }
 function chop(){
  if(!m||!eligible()||panel||paused)return false
  if(beamKey("KeyX"))return true
  if(swing){
   if(swing.struck&&swing.key!=null&&s.time-swing.start>.25)swing.buffered=true
   return true
  }
  if(tree?.review){
   startProject('through',tree.wood,tree)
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
  swing={key:tree.key,start:s.time,struck:false,tree:{...tree}}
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
  if(target.brush){releaseAxe();return clearSite(target)}
  if(target.wood){
   if(stillFocused(target.wood)&&target.stage===focus.stage){
    if(target.stage===3){
     if(target.cm&&focus.built){
      if(crosscut(focus,target.cm,target.half,target.single)){
       if(audio)trailSound('crack')
       notify((target.single?'One piece cut at ':'Cut at ')+measure(target.cm));focus=tree=marked=null;impact=s.time
      }
     }else if(target.cm)shape(focus,target.cm,target.half)
    }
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
  if(target.contact&&Math.abs(contact-target.contact)<.07&&Math.cos(dir-target.dir)>.99){
   contact=target.contact;dir=target.dir
  }
  if(heldAxe){
   // Stabilise tiny head-bob changes, but let a deliberate re-aim cut
   // a different face or height. Contact is still ray-tested each hit.
   if(notchAim?.key===target.key&&Math.abs(contact-notchAim.height)<.10&&Math.cos(dir-notchAim.dir)>.995){
    contact=notchAim.height;dir=notchAim.dir
   }else notchAim={key:target.key,height:contact,dir}
  }
  const depth=online?0:recordCut(tree,contact,dir,1/tree.need)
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
    liveWorld.post([1,tree.x,tree.y,tree.h,tree.lo,tree.hi,dir,best,x,y,c[21],contact,...(whole()?[0,1]:[])])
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
   if(!mountPosition(f))continue
   const d2=(f.x-x)**2+(f.y-y)**2
   if(d2>10000)continue
   if(f.arm&&m.caveWater?.(f.x+f.arm[0],f.y+f.arm[1],f.z+f.arm[2])>f.z+f.arm[2])continue
   f.d=d2+(f.z!=null?(f.z-c[21])**2:0);list.push(f)
   if(!f.post&&d2<2.25**2&&(!near||near.d>d2))near=f
  }
  list.sort((a,b)=>a.d-b.d)
  const mounts=new Float32Array(m.memory.buffer,m.torchBuffer(),193)
  const previous=mounts[0]
  mounts[0]=0
  for(const f of list)if(f.arm&&mounts[0]<32){
   mounts.set([f.x,f.y,f.z,...f.arm],1+6*mounts[0]++)
  }
  if(previous!==mounts[0])m.lampChanged?.()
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
  if(!eligible()||near||supply()<fuel())return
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
  if(supply()<fuel())return notify('Campfire needs 3 logs or 2 logs + kindling')
  if(!spot)return notify('Choose flat, open ground away from trees')
  if(!forge.campEdit(spot[0],spot[1],spot[2],51))return
  spend(fuel());if(!unlimited()&&goods.kindling>0)goods.kindling--;save();sound(520,.38,.095);notify('Campfire lit · Step closer and open your pack to rest')
 }
 function toggle(){
  snake=false;torch=!torch;save();notify(torch?'Torch lit':'Torch stowed')
 }
 function close(){pack.close();menu(false)}
 function backpack(workshop=false){
  if(!eligible()||panel)return
  menu(true);$('menu').close()
  if(typeof trail!=='undefined')trail.refresh()
  stock()
  $('woodTotal').textContent=countLabel()
  $('makeText').textContent=near?'Put out campfire':unlimited()?'Campfire · Free':goods.kindling?'Campfire · 2 logs + kindling':'Build campfire · 3 logs'
  $('makeFire').disabled=!near&&(!spot||supply()<fuel())
  $('siteText').textContent=near?'The fire stays here until you put it out.':supply()<fuel()?'Gather '+(fuel()-logs)+' more to build a campfire.':!spot?'Face level ground outdoors, away from trees.':'Place it three meters ahead on the ground.'
  $('holdSnake').textContent=snake?'Put snake away':'Hold snake'
  $('torchText').textContent=torch?'Stow torch':'Light torch'
  $('waitFire').hidden=!near||joined||skyRules.dayLock
  $('waitFire').textContent=night?'Rest until morning':'Rest until nightfall'
  $('campTime').textContent=clock+'  ·  '+(typeof skyTime!=='undefined'?'Local solar time · F7 for date and speed':'Earth turns in real time.')
  pack.dataset.workshop=workshop===true?'yes':'no'
  pack.showModal();pack.scrollTop=0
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
   down=axeOut()||removing()
   if(!down)return
   e.preventDefault()
   button.setPointerCapture?.(e.pointerId)
   if(removing()){trail.press();return}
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
 // The buttons and keyboard share placement, inventory and journal actions.
 const controls=document.createElement('aside')
 controls.id='joinTools';controls.hidden=true
 controls.setAttribute('aria-label','Timber building')
 $('hud').append(controls)
 let lastTools='',outOfView=false
 // A tap clears one target. A held stroke also samples between frames.
 let target=null,flashAt=-10
 const removeBar=document.createElement('div')
 removeBar.id='removeBar';removeBar.hidden=true
 const removeLabel=document.createElement('span'),restore=document.createElement('button')
 restore.onclick=()=>forge.undo('remove')
 removeBar.append(removeLabel,restore);$('pilot').append(removeBar)
 const nails=document.createElement('div'),buttons=[]
 nails.id='jointPins';$('hud').append(nails)
 function markJoints(p,x,y,eye,reach){
  const seen=new Set(),scale=W/innerWidth,points=[]
  let best=Infinity,active
  for(const {t} of binder.targets){
   if(!t.group||seen.has(t.group))continue
   seen.add(t.group)
   for(const joint of shop.links(t)){
    const {a,b}=joint
    const [i,j,k]=shop.jointPoint(joint)
    const d=Math.hypot(i-x,j-y,k-eye)
    if(d>12)continue
    const v=pointInView(p,i-x,j-y,k-eye)
    if(!v||v[0]<0||v[0]>W||v[1]<0||v[1]>H)continue
    const depth=H/p.fov/v[2]
    const error=Math.hypot(v[0]-W/2,v[1]-H/2)/scale
    const pin={ids:a.ids,data:[6,...b.ids],label:'Detach joint',a,b,v,depth}
    points.push(pin)
    if(depth<=reach+.55&&error<18&&error+depth*.15<best){active=pin;best=error+depth*.15}
   }
  }
  points.sort((a,b)=>b.depth-a.depth)
  if(active)target=active
  for(let n=0;n<Math.max(buttons.length,points.length);n++){
   const pin=points[n]
   let btn=buttons[n]
   if(!btn){
    btn=document.createElement('button')
    btn.setAttribute('aria-label','Detach joint');btn.title='Detach joint'
    btn.onpointerdown=e=>{e.stopPropagation();btn.down=btn.hit}
    btn.onclick=e=>{
     e.stopPropagation()
     const hit=e.detail?btn.down:btn.hit
     if(!hit||hit.a!==btn.hit?.a||hit.b!==btn.hit?.b||!removing())return
     target=hit;removeTarget()
    }
    nails.append(btn);buttons.push(btn)
   }
   btn.hidden=!pin;btn.hit=pin
   if(!pin)continue
   btn.style.left=pin.v[0]*100/W+'%';btn.style.top=pin.v[1]*100/H+'%'
   btn.style.zIndex=String(n+1);btn.dataset.active=String(pin===active)
  }
  return points.length
 }
 function removeTarget(repeat=false,quiet=false){
  if(repeat&&target?.a)return false
  if(!target||!removing()){if(!quiet)notify('Aim at a piece, wall or wild animal');return false}
  const hit=target;target=null
  if(!forge.campEdit(...hit.ids,hit.data,235))return false
  if(!hit.a){flashAt=s.time;beamCache=null}
  if(!repeat||s.time>=nextZap){sound(hit.a?212:repeat?570:740,.11,.064);nextZap=s.time+.065}
  if(!repeat)notify(hit.a?'Joint detached · Both pieces kept':hit.label+' removed')
  if(hit.a)return 'joint'
  return true
 }
 let beamCache,lastBeam,nextZap=0
 function scenery(x,y){
  // Reuse the nearby patch until the player moves, the world changes
  // or a new bird perch may have appeared. Never retain a stale hit.
  const rev=m.worldRevision()
  if(beamCache&&Math.hypot(x-beamCache.x,y-beamCache.y)<3&&rev===beamCache.rev&&Math.abs(s.time-beamCache.time)<1)return beamCache.list
  const list=[]
  beamCache={x,y,rev,time:s.time,list}
  if(m.beamNear){
   const v=new Float32Array(m.memory.buffer,m.beamNear(x,y,+festive),1+768*8)
   for(let k=0;k<v[0];k++){
    const n=1+8*k,type=v[n],a=v[n+3],b=v[n+4],z=v[n+5],h=v[n+6],r=v[n+7]
    const ids=[v[n+1],v[n+2]],data=type<2?[2]:[7,type%2]
    const label=type===0?'Tree':type===1?'Stump':type<4?'Rock':'Bush'
    list.push({label,ids,data,q:[a,b,z,a,b,z+h,r,0,4]})
    if(!type)list.push({label,ids,data,q:[a,b,z+.51*h,a,b,z+h,Math.min(h*.16,r*6.5),0,4]})
   }
  }
  return list
 }
 function aimRemove(p){
  const ray=p.basis[2],off=p.shoulder||[0,0,0]
  const [x,y]=alpine.local(p),eye=c[21]+p.h
  const from=[x+off[0],y+off[1],eye+off[2]]
  const limit=24+Math.hypot(...off),candidates=scenery(x,y).slice()
  let reach=limit
  target=null
  function choose(label,ids,data,q){candidates.push({label,ids,data,q})}
  for(const {t,q} of binder.targets)choose(t.board?'Raft':q[12]?'Plank':t.stock?'Beam':'Log',t.ids,[0],q)
  if(m.oreCount?.()){
   const ore=new DataView(m.memory.buffer,m.oreList(),4096)
   for(let i=0;i<m.oreCount();i++){
    const a=ore.getInt32(16*i,true),b=ore.getInt32(16*i+4,true),z=ore.getFloat32(16*i+12,true)
    if(!oreTaken.has(point(a,b)))choose('Ore',[a,b],[8],[a+.5,b+.5,z,a+.5,b+.5,z+.95,.62,0,4])
   }
  }
  for(const [id,f] of fires){
   if(!mountPosition(f))continue
   const {x,y,arm}=f
   if(Math.abs(x-from[0])>reach+1||Math.abs(y-from[1])>reach+1)continue
   const z=f.z??m.elevation(x,y)
   choose(f.post?'Torch':'Campfire',arm?address(id):[Math.floor(x),Math.floor(y)],arm?[4]:[3],
    [x,y,z,x+(arm?.[0]||0),y+(arm?.[1]||0),z+(arm?.[2]??(f.post?1.4:.61)),f.post?.13:.47,0,4])
  }
  // Interpolate the angular sweep. Limit the arc on discontinuities
  // (changing cameras, teleporting or starting a different stroke).
  const firing=trail.firing
  const previous=firing&&lastBeam&&lastBeam.player===s&&s.time-lastBeam.at<.26&&
   Math.hypot(...from.map((v,i)=>v-lastBeam.from[i]))<2?lastBeam.ray:ray
  const arc=Math.hypot(...ray.map((v,i)=>v-previous[i]))
  const steps=arc>1.35?1:Math.max(1,Math.ceil(arc*128))
  lastBeam=firing?{player:s,from,ray,at:s.time}:null
  const hits=new Map()
  // Reject sites outside the swept cone before doing precise solid tests.
  const visible=candidates.filter(({q})=>{
   const a=(q[0]+q[3])*.5-from[0],b=(q[1]+q[4])*.5-from[1],z=(q[2]+q[5])*.5-from[2]
   const d=a*ray[0]+b*ray[1]+z*ray[2]
   const r=.13+q[6]+(q[12]||0)+.5*Math.hypot(q[3]-q[0],q[4]-q[1],q[5]-q[2])+(steps>1?arc*limit:0)
   return d>=-r&&d<limit+r&&a*a+b*b+z*z-d*d<=r*r
  })
  for(let k=1;k<=steps;k++){
   const dir=k===steps?ray:geo.unit(ray.map((v,i)=>previous[i]+(v-previous[i])*k/steps))
   let hit=null
   reach=limit
   for(const obj of visible){
    const contact=timberRayHit(geo,obj.q,from,dir,.095)
    if(contact&&contact.depth<reach){reach=contact.depth;hit=obj}
   }
   const f=p.fov*geo.dot(ray,dir)
   const index=k===steps||k%Math.ceil(steps/4)===0?m.animalAt(.5+geo.dot(dir,p.basis[0])*H/(f*W),.5-geo.dot(dir,p.basis[1])/f,0):-1
   if(index>=0&&m.animalDepth()<reach){
    const item=new DataView(m.memory.buffer,m.itemBuffer()+index*32,32)
    const type=item.getInt32(4,true),id=item.getUint32(0,true)
    if(type!==512&&id){
     reach=m.animalDepth()
     hit={label:species[type]||'Wild animal',ids:[id&65535,id>>>16],data:[1]}
    }
   }
   // Work only on exposed objects. Terrain stays intact, and blocks
   // hits on the far side of a hill or a cavern wall.
   if(hit)for(let d=.08;d<reach;d+=.095){
    const a=from[0]+dir[0]*d,b=from[1]+dir[1]*d,h=from[2]+dir[2]*d
    if(m.torchSolid(a,b,h)&&!m.stockCell(Math.floor(a),Math.floor(b),Math.floor(h))){
     hit=null;break
    }
   }
   if(firing&&hit&&(arc>.002||trail.sweeping))hits.set(hit.data+'@'+hit.ids,hit)
   if(k===steps)target=hit
  }
  if(firing&&hits.size){
   for(const hit of hits.values()){
    target=hit
    if(!removeTarget(true,true))break
   }
   target=null
  }
  const joints=firing?0:markJoints(p,x,y,eye,reach)
  if(firing)for(const button of buttons)button.hidden=true
  removeLabel.textContent=target?.a?(pad.using?pad.legend('RT'):'Click or X')+' · Detach joint':
   'Hold '+(pad.using?pad.legend('RT'):mobileDisplay?'Fire':'click or X')+' · '+(target?target.label:'Sweep to clear')+(joints?' · Tap gold to detach':'')
  restore.textContent=pad.using?pad.legend('X Undo'):mobileDisplay?'↶ Undo':'⌫ Undo'
  drawBuildGuide(p,geo,c[21],null,null,null,({trace,scale,stroke})=>{
   if(target?.a){
    for(const u of [target.a,target.b])trace(shop.pose(u),'#ffd376',false,true)
    return
   }
   if(target?.q)trace(target.q,'#ff8769',false,true)
   const age=s.time-flashAt
   if(trail.firing||age>=0&&age<.13){
    const x=W/2,y=H/2,heat=age>=0&&age<.16?1-age/.16:0
    const dx=.31*x*Math.min(1,1.92*H/(p.fov*W)),dy=.33*y
    ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineCap='round'
    if(!p.shoulder){
     ctx.beginPath();ctx.moveTo(x+dx,y+dy);ctx.lineTo(x,y)
     for(const [col,r] of [['#ff250733',15],['#ff5324aa',5],['#fff3ca',1.7]]){ctx.strokeStyle=col;ctx.lineWidth=r*scale;ctx.stroke()}
    }
    ctx.beginPath()
    for(let i=0;i<14;i++){
     const a=i*2.4+s.time*2,r=(4+(i%4)*2+heat*28)*scale
     ctx.moveTo(x+Math.cos(a)*r*.43,y+Math.sin(a)*r*.43)
     ctx.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r)
    }
    ctx.strokeStyle='#ffab52';ctx.lineWidth=1.8*scale;ctx.stroke();ctx.restore()
   }
   ctx.beginPath();ctx.arc(W/2,H/2,(target?12:6)*scale,0,2*Math.PI)
   stroke(target?'#ff8769':'#fff1db',2)
   if(target){
    ctx.beginPath()
    for(const j of [-1,1]){
     ctx.moveTo(W/2-4*scale,H/2+j*4*scale);ctx.lineTo(W/2+4*scale,H/2-j*4*scale)
    }
    stroke('#ffbb9b',2)
   }
  })
 }
 // Only the third-person camera backs away to frame a large assembly.
 let framing=0,pullback=0,lastFrameTime=0
 function buildView(p,aspect){
  if(!s.third){framing=pullback=0;lastFrameTime=s.time;return}
  const item=carrying(),plan=item&&axeOut()&&!panel&&!paused&&preview
  if(!plan&&!framing)return
  let back=0,wide=0
  if(plan){
   const [x,y]=alpine.local(p),eye=(s.feet??c[21])+p.h
   const parts=plan.poses||[plan.pose]
   wide=Math.min(1.75,Math.max(.23,1.2/aspect-1)+.045*Math.log2(parts.length))
   const fov=p.fov*(1+wide)
   for(const q of parts)for(const i of [0,3]){
    const point=[q[i]-x,q[i+1]-y,q[i+2]-eye]
    const [a,b,d]=p.basis.map(v=>geo.dot(v,point))
    const margin=Math.max(q[6],q[12]||0)+.1
    back=Math.max(back,Math.max((Math.abs(a)+margin)/aspect,Math.abs(b)+margin)*2.7/fov+margin-d)
   }
   back=Math.min(14,Math.max(item.grip?2.65:0,back))
  }
  const dt=Math.min(.08,Math.max(0,s.time-lastFrameTime))
  lastFrameTime=s.time
  const ease=1-Math.exp(-dt*10)
  framing+=(wide-framing)*ease;pullback+=(back-pullback)*ease
  if(!plan&&framing<.005&&pullback<.025)framing=pullback=0
  p.fov*=1+framing
  p.buildBack=pullback
 }
 function drawBuild(p){
  if(!geo||!p.walk||p.body!==0||hidden)return
  if(removing()){aimRemove(p);return}
  if(binding()){binder.draw(p,c[21]);return}
  if(brush?.rock&&trail.pickaxe)drawAxeGuide(p,c[21],brush,mine?s.time-mine.start:0)
  if(!axeOut())return
  if(tree?.point&&!tree.fresh&&!swing?.struck&&!paused&&!panel)
   drawAxeGuide(p,c[21],tree,swing?s.time-swing.start:0)
  if(controls.hidden)return
  if(freshEnds){
   const ends=freshEnds.parts.map(t=>({pose:settlingPose(t),cm:t.cm}))
   drawCutLengths(p,geo,c[21],ends,s.time-freshEnds.start);return
  }
  const wood=t=>t&&(t.placed?t:{pose:trunkPose(t).slice(0,9)})
  const first=marked&&shop.lookup(marked)
  if(preview||first||focus?.stage===3){
   drawBuildGuide(p,geo,c[21],preview,wood(focus),wood(first),({project,scale,stroke})=>{
    if(preview?.guides||tree?.cm&&!tree.fresh)drawTimberMarks(geo,project,scale,stroke,tree,preview)
   })
   outOfView=!!preview?.unseen
  }else outOfView=false
 }
 function findBuild(){
  if(!fine){s.tilt=.5;return}
  const [x,y]=alpine.local(s)
  s.yaw=Math.atan2(fine.x-x,fine.y-y)
  s.tilt=Math.max(-1.34,Math.min(1.54,Math.atan2(c[21]+1.72+(s.jump||0)-fine.base-fine.raise/100,Math.hypot(fine.x-x,fine.y-y))))
 }
 function buildAction(key){
  if(!key||!eligible()||panel||paused||!axeOut())return
  const item=carrying()
  if(moving?.project){projectAction(key);return}
  if(!item&&(key==='door'||key==='roof')){startProject(key);return}
  if(key==='KeyB'&&!item&&!marked&&focus?.stage===3&&typeof trail!=='undefined'){
   const pick={ids:focus.ids,f:tree?.cm?tree.cm/focus.cm:.5}
   trail.select(10);binder.select(pick);return
  }
  if(key==='pack'&&!item){beamKey('KeyF');return}
  if(key==='workbench'){backpack(true);return}
  if(key==='build'){
   if(goods.beam||moving||!supply())return
   goods.beam={world:scope(),kind:0,len:3,r:.18,...reserve(1)}
   vertical=snake=false;marked=fine=preview=null;drawer='';save()
   return
  }
  if(key==='cancel'&&item){
   if(moving)beamKey('Backspace')
   else if(Number.isInteger(item.cost)&&item.cost>0&&item.cost<=4){
    if(!item.free)for(let i=0;i<item.cost;i++)collectLog(barks[item.used?.[i]])
    delete goods.beam;save()
   }
   else if(typeof trail!=='undefined'){trail.select(1);notify('Wood saved · Select the axe to resume')}
   fine=preview=null;drawer='';return
  }
  if(key==='find'){findBuild();return}
  if(key==='stand'){padBuild('stand');return}
  if(key==='height'){lockHeight();return}
  if(key==='square'){beginSquare();return}
  if(key==='upright'||key==='post'){levelPiece(key==='post'||pad.using&&fine?.post===false);return}
  if(key==='levelSite'&&moving&&preview){
   const r=preview
   const other=[...beams.values()].some(t=>{
    if(t.stage!==3||t===moving.source||moving.group&&t.group===moving.group)return false
    const [x,y]=nearestOn(t.pose,r.x,r.y)
    return Math.hypot(x-r.x,y-r.y)<6.8
   })
   if(other)return notify('Other wood nearby · Use shovel Level for a smaller patch')
   forge.levelSite(r.x,r.y,geo.bottom(r.poses));return
  }
  if(moving?.room){
   const b=moving
   if(key==='flip'){b.reverse=!b.reverse;b.room=null;beginSquare();return}
   if(key==='KeyF'||key==='joinPlace')placeSquare()
   return
  }
  if(key==='fine'){precision=!precision;return}
  if(key.startsWith('axis-')){axisIndex=+key.slice(5);return}
  if(key==='shape'||key==='snap'){
   drawer=drawer===key?'':key
   return
  }
  if(key.startsWith('mode-')||key==='flip'){
   if(key==='flip')flip=!flip
   else{
    snapMode=key.slice(5)
    if(item?.grip){item.magnet=postPair=null}
    else if(item)item.orient=null
   }
   fine=preview=null
   return
  }
  if(item&&!moving&&key.startsWith('form-')){
   item.orient=null;vertical=key==='form-Post'
   item.board=key==='form-Raft';item.kind=+(key==='form-Plank')
   fine=preview=null;drawer='';save();return
  }
  drawer=''
  if(key==='turn'){
   if(fine&&[2,4,5].includes(axisIndex)){
    const axis=axisIndex===2?'yaw':axisIndex===4?'tilt':'roll'
    const angle=Math.round(fine[axis]/45)*45+45
    const max=axis==='tilt'?moving||item.kind||fine.sawn?180:90:360
    fine[axis]=angle>max?axis==='tilt'?-max+45:45:angle
    fine.mode='';preview=null;return
   }
   if(!fine&&preview?.support&&snapModes(item).includes('Corner')){
    snapMode=preview.mode==='Corner'?'Stack':'Corner'
    preview=null;return
   }
   if(!fine)adjust('KeyR')
   if(fine)fine.yaw=(fine.yaw+90)%360
   preview=null;return
  }
  if(!adjust(key,precision))beamKey(key,key==='KeyF'&&focus?.placed)
 }
 controls.onclick=e=>buildAction(e.target.closest('button')?.dataset.key)
 function padMove(){
  if(!eligible()||panel||paused)return false
  if(!focus&&!carrying())woodFrame(...alpine.local(s),true)
  if(!carrying()&&focus?.stage!==3)return false
  if(!axeOut())trail.select(0)
  if(carrying()&&!preview)return true
  return beamKey('KeyF',true)
 }
 const formOf=b=>vertical?'Post':b.board?'Raft':b.kind===1?'Plank':'Log'
 const snapModes=b=>!vertical&&!b.board&&(moving?canSnapGroup(moving):!(b.kind>1))?
  ['Auto','Stack','Extend','Side','Corner','Off']:['Auto','Off']
 // Holding the shoulder button turns the timber in place. Rebase
 // the grip when released so carrying resumes without a second lift.
 function padRotate(turn,pitch,step){
  if(!moving?.grip||!step){
   if(fine?.stickGrip){
    if(moving?.grip&&!moving.lock){
     const plan=planBuild(fine.x,fine.y,moving,0,null,fine)
     fine.base+=groundLift(plan.poses)
    }
    adjust('KeyR')
   }
   return false
  }
  if(!fine){
   if(!adjust('KeyR'))return false
   fine.stickGrip=true
  }
  fine.mode='';fine.support=null
  fine.yaw=(fine.yaw+turn*step*112+360)%360
  fine.tilt=Math.max(-180,Math.min(180,fine.tilt-pitch*step*90))
  return true
 }
 function padBuild(action){
  if(!eligible()||panel||paused)return
  if(preview?.trim&&action==='join'){beamKey('KeyG');return}
  if(action==='house'){
   if(focus?.group&&axeOut())startProject(shop.doorway(focus)?'door':'roof')
   return
  }
  if(moving?.project){
   if(moving.project.project==='mill'){projectAction(action==='join'?'joinPlace':action);return}
   if(action==='join')projectAction('joinPlace')
   else if(action==='turn')projectAction(moving.project.project==='door'?'roof':'door')
   else projectAction(action)
   return
  }
  if(action==='bind'){
   if(focus?.stage===3&&axeOut())buildAction('KeyB')
   else trail.select(10)
   return
  }
  if(action==='build'){
   if(!axeOut())trail.select(0)
   if(!carrying())buildAction(supply()?'build':'workbench')
   return
  }
  const item=carrying()
  if(!item)return
  if(moving?.room){
   if(action==='down'){lockHeight();return}
   if(action==='cancel')buildAction('square')
   if(action==='flip'||action==='stand')buildAction('flip')
   if(action==='place'||action==='join')placeSquare()
   if(action==='turn'&&preview?.problem?.startsWith('Uneven'))buildAction('levelSite')
   return
  }
  if(moving&&!fine&&action==='down'){lockHeight();return}
  if(moving?.lock&&!fine&&action==='up'&&preview?.problem?.startsWith('Uneven')){buildAction('levelSite');return}
  if(moving?.copy&&moving.walls&&!fine&&action==='up'){beginSquare();return}
  if(action==='stand'){
   if(!moving){
    if(item.kind===2||item.kind===0||!item.kind)buildAction(vertical||item.kind===2?'form-Log':'form-Post')
    else if(item.kind===1){
     fine=preview=null
     item.orient=item.orient?null:{yaw:Math.round(s.yaw*360/tau),tilt:90,roll:0}
    }
    return
   }
   levelPiece(wantsPost())
   const {yaw,tilt,roll,post,base}=fine
   // The player chose an orientation, not a stationary pivot. Preserve
   // height only if they explicitly locked it before pressing L3.
   moving.orient={yaw,tilt,roll,post}
   if(moving.lock)moving.lock={yaw,tilt,roll,base:base+fine.raise/100}
   if(moving.grip)startGrip(moving,fine)
   fine=preview=null
   notify((post?'On end':'Level')+' · Aim to move · L3 to turn back')
   return
  }
  const count=vertical||item.board&&!fine?.sawn?3:moving||item.kind||fine?.sawn?6:5
  const cycle=(arr,v,d=1)=>arr[(arr.indexOf(v)+d+arr.length)%arr.length]
  if(action==='adjust'){axisIndex=0;adjust('KeyR');return}
  if(action==='up'||action==='down'){
   if(!fine)axisIndex=0
   adjust(action==='up'?'ArrowUp':'ArrowDown',precision);return
  }
  if(action==='left'||action==='right'){
   if(!fine||axisIndex>=count)axisIndex=0
   adjust(buildAxes[axisIndex][action==='left'?1:2],precision);return
  }
  if(action==='shape'||action==='previous'&&fine){
   if(fine)axisIndex=(axisIndex+(action==='previous'?-1:1)+count)%count
   else if(moving?.copy)beamKey('KeyC')
   else if(!moving&&!(item.kind>1))buildAction('form-'+cycle(['Log','Post','Plank','Raft'],formOf(item)))
   return
  }
  if(action==='snap'||action==='previous'){
   if(fine)precision=!precision
   else buildAction('mode-'+cycle(snapModes(item),snapMode,action==='previous'?-1:1))
   return
  }
  if(action==='join'&&!preview?.support){notify('Aim at touching wood first');return}
  buildAction(({place:'KeyF',join:'joinPlace'})[action]||action)
 }
 function tools(show){
  const item=carrying()
  const ready=supply()&&!goods.beam&&!marked
  controls.hidden=!show||!shop||!axeOut()||!!(s.wings&&!item&&!marked&&focus?.stage!==3)
  if(controls.hidden||item&&!preview)return
  const gamepad=pad.using&&pad.legend
  const shortcuts={KeyG:'L3',left:'←',right:'→',house:'↓',square:item?.room?'B':'↑',height:'↓',stand:'L3',levelSite:'X',KeyC:item?'LT':'↑',KeyF:'Y',KeyB:'←',Enter:'A',Backspace:'L3 + X',build:'→',workbench:'X',cancel:'B',turn:'X',snap:'RB',shape:'LT',KeyR:'R3',joinPlace:'A',flip:item?.room?'L3':'X + L3',fine:'RB',find:'Y'}
  const button=(key,label,icon,active)=>{
   const glyph=gamepad&&shortcuts[key]
   return buildButton(key,(glyph?'<kbd>'+pad.legend(glyph)+'</kbd>':'')+label,gamepad?null:icon,active)
  }
  const row=(html,cls='')=>'<div class="'+cls+'">'+html+'</div>'
  const choices=(prefix,values,current)=>values.map(k=>button(prefix+k,k,prefix==='mode-'?k:null,k===current)).join('')
  const active=focus?.stage===3
  let html='',extra='',title='',hint='',actions=''
  if(item?.project?.project==='mill'){
   const {tool,option,poses,problem}=item.project,p=poses[0],t=item.source
   const name=woodNames[woodIndex(t.bark)]
   const kind=t.placed&&t.pose[12]?'slats':'boards'
   const choices=[[ '2 '+kind,'3 '+kind ],['Beam','Slim beam'],['Spindle','Thin spindle']][tool]
   const cm=n=>Number((n*200).toFixed(1))
   const dimensions=(p[12]?cm(p[6])+' × '+cm(p[12]):'Ø '+cm(p[6]))+' cm'
   const subtitle=problem||name+' · '+measure(t.cm)+' · '+dimensions
   html=row('<strong>Woodshop</strong><span>'+subtitle+'</span>'+button('cancel','Cancel'),'summary')
   html+=row(millTools.map((label,i)=>button('mill'+i,label,['saw','plane','lathe'][i],tool===i)).join(''),'mill')
   html+=row(choices.map((label,i)=>button('size'+i,label,null,option===i)).join(''),'modes')
   actions='<small>← → Tool · ↑ ↓ Size'+(gamepad?'':' · Enter to make')+'</small>'
   if(!problem)actions+=button('joinPlace','Make '+choices[option].toLowerCase(),'place')
  }else if(item?.project){
   const r=item.project,door=r.project==='door',roof=r.project==='roof'
   const n=r.poses.length
   title=door?'Doorway':roof?'Flat roof':'Cut through everything?'
   hint=r.problem||(door?'This wall only · 1.54 × '+r.height.toFixed(2)+' m':roof?n+' logs · Four walls':'All '+n+' pieces in the cut')
   html=row('<strong>'+title+'</strong><span>'+hint+'</span>'+button('cancel','Cancel'),'summary')
   if(door)html+=row(button('left','Left')+button('center',r.offset?Math.abs(r.offset)+' cm · Center':'Centered',null,!r.offset)+button('right','Right'),'modes')
   if(!door&&shop.doorway(item.source))actions+=button('door',(gamepad?pad.legend('X '):'')+'Doorway','door')
   if(door&&shop.roof(item.source))actions+=button('roof',(gamepad?pad.legend('X '):'')+'Roof','roof')
   if(!door&&!roof&&!r.problem&&item.group.size<shop.limit)actions+=button('only','Cut one piece','saw')
   if(!r.problem)actions+=button('joinPlace',door?'Cut opening':roof?'Join roof':'Cut all '+n,door?'door':roof?'roof':'join')
  }else if(item){
   const form=formOf(item)
   const simple=!moving&&!(item.kind>1),full=!vertical&&(!item.board||fine?.sawn)
   title=moving?.copy?(moving.single?'Copy one · ':'Copy · ')+moving.cost+(moving.cost===1?' log':' logs')+' / '+countLabel():moving?'Move · '+preview.poses.length+' pcs':simple?form+' · '+Number(item.len.toFixed(2))+' m':supplies[item.kind-1]?.[1]||'Timber'
   hint=outOfView?'Out of view':fine?(preview.snap&&fine.mode==='Stack'?'Parallel · Pinned':gamepad?'↑ ↓ Reach':'Pinned · drag to look'):preview.slide!=null?(preview.mode==='Stack'?'Parallel':preview.mode)+' · Slide ↔':preview.snap?'Snapped · '+(preview.mode||'Raft'):preview.guides?.some(g=>g.label==='Door')?'Door gap · 1.53 m':preview.guides?.length?'Aligned · Adjust to nudge':snapMode==='Off'?'Free · snap off':gamepad?'Right stick · Aim':'Drag to aim'
   if(preview.support?.group&&preview.slide===0)hint=preview.mode==='Side'?'Outside edge · Flush':'Top edge · Flush'
   if(item.lock&&!fine)hint=preview.mode==='Both ends'?'Both ends fit · Height locked':'Height locked · Slide to aim'
   if(preview.post&&preview.mode)hint=preview.mode+' · '+(fine?'Nudge':'Slide to adjust')
   if(item.grip&&!fine&&!item.lock&&!preview.snap&&!outOfView&&snapMode==='Auto')hint=gamepad?pad.legend('Turn · LB + stick to tilt'):'Drag to move'
   if(preview.snap&&item.grip&&!fine&&snapMode==='Auto')hint=preview.mode+' · Pull away to free'
   if(preview.posts)hint=preview.short?'One end · '+(preview.fit-item.len).toFixed(2)+' m short':preview.over?'Trim '+((item.len-preview.fit)/2).toFixed(2)+' m per end':'Between posts · '+preview.fit.toFixed(2)+' m'
   if(gamepad&&s.wings&&!fine&&!preview.snap&&!outOfView)hint=pad.legend('Hold A / B · Fly ↑ ↓')
   if(fine?.stickGrip)hint='Turn '+Math.round(fine.yaw)+'° · Tilt '+Math.round(fine.tilt)+'°'
   if(preview.problem)hint=preview.problem
   if(item.room){title=(item.room.n===1?'Close square':'Square')+' · '+item.room.cost+' logs / '+countLabel();hint=preview.problem||(item.room.n===1?'Both ends fit · 180°':'Four walls fit')}
   html=row('<strong>'+title+'</strong><span>'+hint+'</span>'+button('cancel',moving||item.cost?'Cancel':'Stow'),'summary')
   if(item.room){
    actions=button('square',item.room.n===1?'Free copy':'Back')
    if(item.room.n===1)actions+=button('height','Slide at this height')
    if(item.room.n===3)actions+=button('flip','Flip','flip')
    if(preview.problem?.startsWith('Uneven'))actions+=button('levelSite','Level soil · 6 m')
    else if(!preview.problem)actions+=button('joinPlace',item.room.n===1?'Join both':'Build square','join')
   }else{
   if(moving&&!fine&&!drawer){
    if(!gamepad&&item.copy&&!item.lock&&!item.walls?.b)
     html+=row(button('mode-Stack','Stack on top','Stack',preview.mode==='Stack')+button('mode-Side','Side by side','Side',preview.mode==='Side')+(['Side','Corner'].includes(snapMode)?button('flip','Flip','flip'):''),'modes')
    let locks=button('height',item.lock?'Height locked':(gamepad?'':'G · ')+'Lock height',null,!!item.lock)
    if(item.lock&&preview.problem?.startsWith('Uneven'))locks+=buildButton('levelSite',(gamepad?'↑ ':'')+'Level soil · 6 m')
    else if(item.copy&&item.walls)locks+=button('square','Square · '+item.cost*(item.walls.b?1:3))
    if(gamepad)locks+=button('stand',wantsPost()?'Stand on end':'Level')
    if(!gamepad)locks+=button('upright','Upright')+button('post','Stand on end')
    html+=row(locks,'modes')
   }
   if(gamepad&&fine){
    const [label]=buildAxes[axisIndex]
    const value=[null,null,fine.yaw,fine.raise,fine.tilt,fine.roll][axisIndex],units=axisIndex===2||axisIndex>3?'°':' cm'
    extra=button('shape',label)+'<span>← '+(value==null?'Nudge':value+units)+' →</span>'+button('fine',(precision?1:5)+units+' step')
   }else if(drawer==='shape'&&simple)extra=choices('form-',['Log','Post','Plank','Raft'],form)
   else if(drawer==='snap'){
    const modes=snapModes(item)
    extra=choices('mode-',modes,modes.includes(snapMode)?snapMode:'Auto')
    if(modes.length>2&&(snapMode==='Side'||snapMode==='Corner'))extra+=button('flip','Flip','flip',flip)
   }else if(fine){
    const count=!full?3:moving||item.kind||fine.sawn?6:5
    if(axisIndex>=count)axisIndex=0
    const [label,less,more]=buildAxes[axisIndex]
    const units=axisIndex===2||axisIndex>3?'°':' cm'
    html+=row(buildAxes.slice(0,count).map(([name],i)=>button('axis-'+i,name,null,axisIndex===i)).join(''),'axes')
    const value=[null,null,fine.yaw,fine.raise,fine.tilt,fine.roll][axisIndex]
    extra=button(less,'−')+'<span>'+label+(value==null?'':' '+value+units)+'</span>'+button(more,'+')+button('fine',(precision?1:5)+units+' step',null,precision)
   }
   if(extra)html+=row(extra,'options')
   if(moving&&fine){
    if(gamepad)html+=row(button('stand',wantsPost()?'Stand on end':'Level'),'modes')
    else html+=row(button('upright','Upright')+button('post','Stand on end')+button('height','Slide at this height'),'modes')
   }
   if(gamepad&&!moving&&(simple||item.kind===2))html+=row(button('stand',wantsPost()?'Stand on end':'Lay flat'),'modes')
   if(simple&&!(gamepad&&fine))actions+=button('shape','Shape','log',drawer==='shape')
   if(moving?.copy&&!(gamepad&&fine)){
    const count=Math.min(4,Math.floor(supply()/moving.cost))
    if(count>1)actions+=button('KeyC','Copies ×'+moving.remaining,'copy',moving.remaining>1)
   }
   if(!vertical)actions+=button('turn',fine&&[2,4,5].includes(axisIndex)?'45°':'90°','turn')
   if(!(gamepad&&fine))actions+=button('snap',gamepad?'Snap · '+snapMode:'Snap','snap',drawer==='snap')
   if(gamepad&&!fine&&['Side','Corner'].includes(snapMode))actions+=button('flip','Flip')
   actions+=button('KeyR',fine?'Free aim':'Adjust',fine?'aim':'tune',!!fine)
   if(outOfView)actions+=button('find','Find','aim')
   else{
    if(preview.trim)actions+=buildButton('KeyG',(gamepad?pad.legend('A'):'G')+' · Trim to '+measure(preview.trim),'saw')
    if(preview.posts)actions+=buildButton('KeyF',(gamepad?pad.legend('RT')+' · ':'')+(preview.short?'Attach end':preview.over?'Join both':'Fit both'),'join',true)
    else if(!preview.problem)actions+=button('KeyF','Place','place')
    if(preview.support&&!preview.problem)actions+=button('joinPlace',preview.mode==='Both ends'?'Join both':'Join','join')
   }
   }
  }else{
   drawer='';lastSnap=null;outOfView=false
   if(marked)title='Aim at touching wood'
   else if(active)title=focus.group?focus.group.size+' joined':focus.stock?'Timber':woodNames[woodIndex(focus.bark)]
   if(title)html='<strong>'+title+'</strong>'
   if(focus?.hinge)actions+=button('Enter',focus.hinge.open?'Close':'Open')
   if(active){
    if(!marked&&shop.canMill(focus))actions+=button('KeyG',(gamepad?'':'G · ')+'Woodshop')
    if(focus.group&&!marked){
     html+=row('<small>Cut / Copy · '+(gamepad?pad.legend('LT'):'/')+' to switch</small>'+
      button('only','One piece',null,onePiece)+button('through','Group',null,!onePiece),'cutScope')
     const door=shop.doorway(focus),roof=shop.roof(focus)
     if(door)actions+=button('door',(gamepad?'↓ ':'')+'Doorway','door')
     if(roof)actions+=button('roof',(gamepad&&!door?'↓ ':'')+'Roof','roof')
    }
    actions+=button('KeyF',focus.loose?'Collect':'Lift','lift')
    if(!marked&&focus.placed&&!focus.built&&!focus.loose&&!focus.board&&!focus.group)actions+=button('pack','Pack','log')
    if(!marked&&shop.canCopy(focus)){
     const single=onePiece&&!!focus.group,cost=shop.copyCost(focus,single)
     actions+=button('KeyC',(gamepad?'':'C · ')+(single?'Copy one · ':'Copy · ')+cost,'copy')
    }
    actions+=button('KeyB',marked?'Join here':'Bind','join')
   }
   if(marked||focus?.group)actions+=button('Backspace',marked?'Cancel':'Detach')
   if(ready)actions+=button('build','Build · '+countLabel(),'build')
   if(!active&&!marked)actions+=button('workbench','Workbench','log')
  }
  const content=html+row(actions,'actions')
  controls.dataset.mill=String(item?.project?.project==='mill')
  controls.dataset.blocked=String(!!preview?.problem)
  const mode=item?'place':active||marked?'select':'ready',snap=preview?.snap?'on':'off'
  if(controls.dataset.mode!==mode)controls.dataset.mode=mode
  if(controls.dataset.snap!==snap)controls.dataset.snap=snap
  if(lastTools!==content){controls.innerHTML=content;lastTools=content}
 }
 function hud(show){
  binder?.show(show&&binding())
  removeBar.hidden=!show||!removing()
  nails.hidden=removeBar.hidden
  if(removeBar.hidden)target=null
  tools(show&&!paused)
  box.hidden=!show
  hit.hidden=!show||!!preview||!!tree?.fresh||(!tree&&!action)
  if(!show)return
  const text=unlimited()?'Dev · ∞ logs':logs+(logs===1?' log':' logs')
  if(lastDisplay!==text+clock+torch){
   $('packCount').textContent=text
   $('sunClock').textContent=clock+' local'
   $('lightHand').setAttribute('aria-pressed',String(torch))
   lastDisplay=text+clock+torch
  }
  const ready=tree&&!tree.miss&&tree.f>=.55&&tree.d<=3.2
  const hitText=clock&&s.time-impact<.32&&s.time>=impact
  hit.dataset.state=hitText?'impact':ready?'ready':'aim'
  let hint=(axeOut()?woodHint():null)??(action?.mode===2&&!ready?(s.time-action.start<fallTime(action.h)?'Timber!':s.time-action.start<fallTime(action.h)+.8?'Splitting '+action.n+' logs':'Walk up to each log'):tree?
   (tree.miss?'Aim at the trunk':tree.stump?'Chop stump':tree.f<.55?'Turn '+turnHint()+' to trunk':tree.d>3.2?'Step closer · 3.2 m reach':hitText?'Hit!':pad.using?'Hold RT · Chop':'Hold click or X · Chop')+'  ·  '+tree.d.toFixed(1)+' m  ·  '+(tree.stump?tree.hits+'/'+tree.need:'Last cut '+Math.round(tree.depth*100)+'%'):nearDrop||'')
  if(pad.using&&pad.legend){
   if(tree&&!tree.wood&&!axeOut())hint='Tree · LB / RB  Select axe'
   else if(tree?.stump&&ready)hint='RT  Chop stump · '+tree.hits+'/'+tree.need
   else if(tree?.wood&&focus?.stage===3&&!focus.loose&&!focus.board)
    hint=(tree.cm?cutLabel(focus,tree)+' · RT  Cut':'Y  Lift')+(tree.crossings?' × '+tree.crossings:'')
   else if(tree?.wood&&focus?.stage<3)hint='RT  Strip branches · '+focus.stage+'/3'
   hint=pad.legend(hint.replaceAll('△','Y'))
  }
  if(tree?.review&&axeOut())hint=(pad.using?pad.legend('RT'):'Click')+' to review · '+tree.crossings+' pieces in cut'
  if(tree?.cm&&tree.single&&axeOut())hint='One piece · '+cutLabel(focus,tree)+(pad.using?' · RT':' · Click')
  if(!hint)hit.hidden=true
  if(lastHint!==hint){
   lastHint=hint
   $('chopText').textContent=hint
   $('chopBar').style.width=(tree?(tree.depth??tree.hits/tree.need)*100:100)+'%'
  }
 }
 let nextGust=0,lastGust
 function weatherStep(now){
  const dt=Math.max(0,Math.min(.12,now-(lastGust??now)))
  lastGust=now
  const storm=alpine.funnel
  if(!dt||s.body||s.trip||scope()||typeof blowLoose!=='function')return
  for(const d of drops){
   if(d.world||d.pull||d.tree||!storm&&!d.windHeight)continue
   const p=d.pose
   d.x=p[0];d.y=p[1]
   if(!blowLoose(d,dt,m,p[2]-(d.windHeight||0),.5))continue
   const z=m.elevation(d.x,d.y)+p[6]+d.windHeight
   p[3]+=d.x-p[0];p[4]+=d.y-p[1];p[5]+=z-p[2]
   p[0]=d.x;p[1]=d.y;p[2]=z
  }
  if(!storm||storm[2]<3||!m.stripLeaves||now<nextGust&&nextGust-now<4)return
  const [x,y,grade]=storm
  nextGust=now+.31
  // Probe a bounded patch of the actual forest. Never fake a tree or
  // apply an axe hit to a pre-existing structure under the canopy.
  for(let i=0;i<6;i++){
   const angle=now*2.14+i*2.4,r=(i+1)*2.1
   const a=x+r*Math.cos(angle),b=y+r*Math.sin(angle)
   if(!m.findTree(a,b,angle,m.terrainLevel(a,b),0))continue
   const [u,v,h,lo,hi]=c.slice(162,167),air=alpine.gust(u,v)
   if(!air||h<2||m.logBark(u,v,h,lo,hi)===0||Math.hypot(u-x,v-y)>15)continue
   const key=point(u,v)
   if(fallen.has(key)||key===action?.key||key===tree?.key)continue
   m.stripLeaves(u,v)
   if(grade<4||air[2]<30||((lo+hi)%4)>grade-4)continue
   const dir=Math.atan2(air[1],air[0])
   if(!fellWhole({x:u,y:v,key,h,lo,hi,angle:dir},.25,undefined,now))break
   motions.set(key,{local:{},start:now,values:[u,v,h,lo,0,2,dir,0,0,hi,0,0,0]})
   nextGust=now+2.6
   break
  }
 }
 function woodStep(now){
  if(!paused&&m&&typeof alpine!=='undefined')weatherStep(now)
  if(!paused&&dynamics){
   if(dynamics.moving)dirty=true
   dynamics.tick(now,moving?.source)
  }
 }
 function frame(p,x,y){
  if(player!==s){travel();player=s}
  flyTorch()
  const on=eligible()
  woodStep(s.time)
  const minutes=Math.floor(p.solar.hour*60)
  clock=String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0')
  night=p.sun[2]<-.04
  locate(x,y);scan(x,y);woodFrame(x,y,on);groundTarget(p,x,y);markAxe(p,x,y)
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
 return {prepareWood,collectBrush,inspectText,awardSample,undoSample,get rockHint(){
   const name=inspectText(3.5).split(' · ')[0]
   if(!name)return 'Pickaxe · Aim at rock or a seam'
   if(['Grass','Sand','Soil','Snow'].includes(name))return name+' · Use shovel 7'
   if(name==='Timber'||name==='Built surface')return name
   return name+' · '+(goods.pick||unlimited()?(pad.using?pad.legend('RT'):'Click or X')+' to mine':'Craft pickaxe in backpack')
  },woodStep,wakeGround:(x,y,r=3)=>dynamics?.nearby(x,y,r),get wallMove(){return !!moving},get canMove(){return !!carrying()||focus?.stage===3},removeTarget,get removing(){return removing()},padMove,padBuild,get binding(){return binding()},bindingChanged,
  bindPointer(x,y,tap){if(binding())binder.pointer(x,y,tap)},
  bindAction(key){return binding()&&binder.action(key)},
  buildView,padRotate,adjust,drawBuild,get placing(){return !!carrying()&&axeOut()&&eligible()&&!paused&&!panel},get joining(){return axeOut()&&!!(carrying()||marked||focus?.stage===3)},get adjusting(){return !!fine&&!!carrying()&&axeOut()},flush(){dynamics?.flush(true);if(!scope()){rafts?.save();save();saveCuts()}},raftStep,holdAxe,releaseAxe,axeButton,collectPiece,beamKey,timberBlock,timberFloor,timberCeiling,rewardWood,restoreCuts,stumpLog,goods,useCraft,get snake(){return snake},stow(){snake=false},get lit(){return torch},swish(){sound(326,.19,.06)},reward(n){collectLog(barks[0],n);save()},attach,frame,clear,replay,travel,key,chop,hide:()=>hud(false),get unlimited(){return !!unlimited()},get logs(){return logs},get target(){return tree}}
})()
