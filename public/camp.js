// Personal supplies stay local. Finished cuts and hearths follow the same
// ordered, room-scoped journal as the buildings, including late joins.
const fieldcraft=(()=>{
 const bagKey='perigee.pack.v1',fires=new Map(),scars=new Map()
 const goods={kindling:0,stone:0,sand:0,soil:0,snow:0,clay:0,torches:0,axe:false,pick:false,spade:false,sword:false,copper:0,iron:0,quartz:0}
 const terrainNames=kinds.ground,woodDensity=kinds.materials.wood.density
 const dugSamples=new Map()
 // Names also serve as stable pack keys. Each find is tied to a
 // successful edit, so replaying that edit never rolls a second prize.
 const {recipes}=makings,gems=Object.entries(makings.goods).filter(([,g])=>g.found).map(([name,g])=>[name,g.colour,g.found])
 const gemVeins=Object.fromEntries(Object.keys(makings.finds).map(k=>[k,gems.filter(g=>g[2].includes(k))]))
 function gemRoll(key,method){
  if(!gemVeins[method])return
  let roll=2166136261
  for(const char of key)roll=Math.imul(roll^char.charCodeAt(0),16777619)
  roll=Math.imul(roll^(roll>>>16),0x7feb352d)
  roll=Math.imul(roll^(roll>>>15),0x846ca68b)
  roll=(roll^(roll>>>16))>>>0
  if(roll%makings.finds[method].one)return
  const pool=gemVeins[method],name=pool[(roll>>>8)%pool.length][0]
  return name
 }
 function gemFind(key,method){
  const name=gemRoll(key,method)
  if(name)gain(name)
  return name
 }
 // Read the reward from the same journal key used when mining. Merely
 // tracking an unworked site must never pay or consume the find.
 function guideGem(i,j,layer){
  const vein=layer===undefined
  const key=(vein?[scope(),'outcrop',i,j]:[scope(),'site',i,j,layer]).join('/')
  if(!dugSamples.has(key))return gemRoll(key,vein?'crystal':'rock')
 }
 function gemBadge([name,color]){
  const stripes=name==='Agate'?'<path d="M10 26Q31 19 41 29T70 26L63 34Q50 45 38 35T16 34Z" fill="#f9d592"/><path d="M20 39Q27 32 38 41T59 39L54 45Q44 51 35 44L24 43Z" fill="#622f24"/>':''
  return '<svg viewBox="0 0 80 64"><path d="M6 22L21 6H59L74 22L40 60Z" fill="'+color+'" stroke="#cfe9fa" stroke-width="2"/><path d="M7 22L40 60L25 22L40 6L54 22L40 60L73 22" fill="#001034" opacity=".35"/><path d="M7 22L21 6H59L38 12L25 22ZM40 6L54 22H25Z" fill="#fff" opacity=".48"/>'+stripes+'<path d="M23 10V25M16 17H30M58 30L44 48" stroke="white" stroke-width="2.6" stroke-linecap="round"/></svg>'
 }
 const drops=[],buried=[]
 // What lies about until somebody walks over it, by the number in saved packs.
 const lying=[]
 for(const [k,g] of Object.entries(makings.goods))if(g.lies>=0)lying[g.lies]=k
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
 // Any mix of goods is a price. Logs are kept by their wood, the rest by number.
 // Some are kept elsewhere, a harvest in the garden's own basket, and are
 // counted, taken and added there.
 makings.check()
 const kept=k=>makings.goods[k]?.kept
 const held=k=>k==='log'?logs:kept(k)?kept(k).count():goods[k]||0
 const has=k=>unlimited()?Infinity:held(k)
 const affords=needs=>Object.entries(needs).every(([k,n])=>has(k)>=n)
 function gain(k,n=1){
  if(k==='log')collectLog(barks[nextWood()],n)
  else if(kept(k))kept(k).add(n)
  else goods[k]=(goods[k]||0)+n
 }
 function lose(k,n=1){
  if(k==='log')for(;n>0&&logs;n--){bins[bins[preferred]?preferred:bins.findIndex(b=>b>0)]--;logs--}
  else if(kept(k))kept(k).take(n)
  else goods[k]=Math.max(0,(goods[k]||0)-n)
 }
 function pay(needs){
  const {log=0,...rest}=needs
  if(!unlimited())for(const k in rest)lose(k,rest[k])
  return spend(log)
 }
 // The wood in hand remembers what it cost, so that cancelling gives it back.
 function reserve(needs){
  const bark=barks[nextWood()],{log=0,...rest}=needs,free=!!unlimited()
  return {cost:log,bark,free,used:pay(needs),...!free&&Object.keys(rest).length?{also:rest}:{}}
 }
 const listed=list=>list.map(([k,n])=>'+'+n+' '+(k==='log'&&n>1?'logs':makings.one(k))).join(' · ')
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
  for(const d of bag?.drops||[])if(d.pose?.length===9&&d.pose.every(Number.isFinite)){
   const drop={pose:d.pose,world:d.world,bark:d.bark,blast:d.blast}
   if(d.windHeight>0&&Number.isFinite(d.windHeight)&&Number.isFinite(d.windSpeed)){
    drop.windHeight=d.windHeight;drop.windSpeed=d.windSpeed
   }
   drops.push(drop)
  }
  snake=bag?.snake===true // The torch always starts put away.
  Object.assign(goods,bag?.goods||{})
  if(Array.isArray(bag?.samples))for(const row of bag.samples)if(Array.isArray(row)&&row.length===2)dugSamples.set(...row)
 }catch{}
 globalThis.toolCare?.attach(goods,()=>save(),text=>notify(text))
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
   for(let i=3;i<row.length;i+=3){
    m.setCut(x,y,row[i]);tally(k,row[i+2],m.notch(x,y,row[i+1],row[i+2]))
   }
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
 const eligible=()=>s.walk&&!s.skydive&&s.body===(globalThis.groundId||0)&&!s.trip&&!s.riding&&!s.rover
 const fireIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c-1 6-6 8-6 12a6 6 0 0 0 12 0c0-3-1-5-3-7l-.3 4c-2-1-1-6-2.7-9Z"/><path d="M4 22l16-3M4 19l16 3"/></svg>'
 const packIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 6V4c0-2 8-2 8 0v2M4 19V9c0-5 16-5 16 0v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2ZM4 11h16M8 10v3m8-3v3M8 17h8"/></svg>'
 const torchIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 12c-5-3 0-6 0-8l2 3 2-6c0 4 6 7 2 11Z M8 13h8l-1 3H9z M11 16v6h2v-6"/></svg>'
 const box=document.createElement('aside')
 box.id='trailKit';box.hidden=true
 box.innerHTML='<button id="packOpen" aria-label="Backpack" title="Backpack (Z)">'+packIcon+'<span id="packCount"></span><kbd>Z</kbd></button><button id="lightHand" title="Torch (T)" aria-label="Toggle torch">'+torchIcon+'<kbd>T</kbd></button><span id="sunClock"></span>'
 $('hud').append(box)
 const hit=document.createElement('button')
 hit.id='chop';hit.hidden=true;hit.innerHTML='<span id="chopText"></span><i><b id="chopBar"></b></i>'
 $('toolRack').append(hit)
 const pack=document.createElement('dialog')
 pack.id='trailBag'
 pack.innerHTML='<button id="shutBag" aria-label="Close backpack">×</button><small>EARTH &nbsp; / &nbsp; FIELD KIT</small><h2 id="bagTitle">Crafting</h2><nav id="packTabs"><button id="viewCraft">Craft</button><button id="viewPack">Backpack</button></nav><div class="wood">'+packIcon+'<strong id="woodTotal"></strong><span>Logs</span></div><details id="woodGuide"><summary>How to gather and build</summary><p><b>Drag</b> to aim. Tap <b>Place</b> to set wood down. When it turns gold, <b>Join</b> sticks the pieces together. Try <b>Snap</b> to make a corner or <b>Adjust</b> for small moves.</p><p>Forest trees and decorated pines yield logs. Stand within 3.2 m, aim at the trunk, then hold click, X or RT. Walk within 1.2 m of each split log. Work the same notch to fell a tree. Stumps up to 50 cm yield one log in one swing. Taller stumps yield two. Chop bushes for kindling. Mine small stones with a pickaxe. Aim the Arc beam at a gold dot to detach a joint. Mine exposed veins on slopes and in caves with three pickaxe strikes, then collect the pieces. Trim fallen crowns for kindling. Strip three sections, then aim the axe. The gold line shows the cut and both lengths. Click or RT cuts, pieces up to 2 m go in your pack when you walk close or press F or △. F or △ lifts longer beams, / or LT makes firewood. Aim at water to float a beam or use a raft plank below. Click or RT on a plank to lash another log beside it. Walk onto the deck to ride. To build a log raft, bind two or three logs side by side and set the bundle on deep water. Step on and ride. On land, / or LT cycles through beam, post and plank. Press R to pin the preview. Nudge with arrows, turn with [ ], tilt with comma and period. Hold Shift for 1 cm or 1°. Press R again to aim freely. One kindling replaces one campfire log.</p><p><b>Woodshop</b> · With the axe, aim at a separate log or board. Press G or L3 to try the rip saw, hand plane or lathe. Choose a size, then Make. On joined wood, LT lifts the whole group. Use /, X + LT or Square + L2 to switch between one piece and the group. Tap D-pad up to copy one log and stack it, or hold it to copy the whole group. C copies the selection. Cut twice in One piece mode and lift the middle to make a custom gap, or use Doorway or Window to preview an opening through stacked logs and planks. Slide it with the arrows, then choose Cut opening.</p><p><b>Joinery</b> · Choose Bind → Point to point. Pick A on the wall that stays, then B on the wall to move. Join pulls B to A. Turn off Snap ends to pick an exact spot. With the axe, aim at one piece and press B, then B on a touching piece. Ends and sides can meet at any angle. F lifts the whole assembly. Backspace cancels a move or detaches a piece. Gold bands mark every piece a cut will cross. Enter swings a door or gate.</p><p>B while carrying a log makes a plank. In Adjust, use Page Up/Down for height and semicolon/apostrophe for roll. Tracks are wooden rails and sleepers.</p></details><button id="makeFire">'+fireIcon+'<span id="makeText"></span><kbd>9</kbd></button><p id="siteText"></p><button id="holdSnake">Hold snake</button><button id="packTorch">'+torchIcon+'<span id="torchText"></span><kbd>T</kbd></button><button id="waitFire">Rest by the fire</button><p id="campTime"></p>'
 document.body.append(pack)
 const geo=typeof createJoinery==='function'?createJoinery():null
 const supplies=geo?.recipes||[]
 // Draw the same recipe geometry used by placement, including the bark
 // rings and plank sections. The fixed view keeps the cards comparable.
 const pictures=new Map()
 function craftPicture(key){
  if(pictures.has(key))return pictures.get(key)
  const care=byKey.get(key)?.care,metal=care&&makings.care.grades.find(g=>g.key===care.grade)?.colour
  const kind=supplies.findIndex(r=>r[0]===key)+1
  let art=''
  if(geo&&(kind||key==='log'||key==='plank')){
   const shapes=key==='plank'?[-.54,0,.54].map(y=>[-1.35,y,0,1.35,y,0,.255,0,4,0,1,0,.095]):
    geo.pattern(kind,3,kind===7?.36:kind?.24:.205,0)
   const project=([x,y,z])=>[.87*x-.56*y,-.23*x-.39*y-.98*z]
   const faces=[]
   let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity
   function face(v,fill,bias=0){
    const points=v.map(p=>{
     const [x,y]=project(p)
     x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)
     return x.toFixed(3)+','+y.toFixed(3)
    })
    faces.push({points,fill,depth:bias+v.reduce((k,[x,y,z])=>k-.56*x-.87*y+.48*z,0)/v.length})
   }
   for(const p of shapes){
    const {axes:[axis,side,up]}=geo.bounds(p),flat=!!p[12],n=flat?4:12
    const ring=(end,r)=>Array.from({length:n},(_,i)=>{
     const a=(i+(flat?.5:0))*2*Math.PI/n,k=flat?Math.SQRT2:1
     return geo.add(geo.at(p,end),geo.add(geo.scale(side,p[6]*k*r*Math.cos(a)),geo.scale(up,(p[12]||p[6])*k*r*Math.sin(a))))
    })
    const a=ring(0,1),b=ring(1,1)
    for(let i=0;i<n;i++){
     const j=(i+1)%n,normal=geo.unit(geo.sub(geo.scale(geo.add(a[i],a[j]),.5),geo.at(p,0)))
     if(geo.dot(normal,[-.56,-.87,.48])<0)continue
     const shade=geo.dot(normal,[.15,-.52,.83])
     face([a[i],a[j],b[j],b[i]],shade>.65?'#e5a364':shade>.3?'#bb7043':flat?'#99512f':'#773e29')
    }
    const end=+(geo.dot(axis,[-.56,-.87,.48])>0)
    face(ring(end,1),'#ffcf84')
    if(!flat)for(const r of [.74,.43,.18])face(ring(end,r),r===.43?'#ffd991':'#cc8040',.01*(1-r))
   }
   const k=Math.min(89/(x1-x0),55/(y1-y0))
   art='<g transform="translate(54 31) scale('+k+') translate('+(-(x0+x1)/2)+' '+(-(y0+y1)/2)+')" stroke="#60311c" stroke-width="'+(.65/k)+'" stroke-linejoin="round">'+
    faces.sort((a,b)=>a.depth-b.depth).map(f=>'<polygon fill="'+f.fill+'" points="'+f.points.join(' ')+'"/>').join('')+'</g>'
  }else if(key==='torches'){
   art=[-10,10].map(x=>'<g transform="translate('+x+' 0) rotate('+(x*.9)+' 54 52)"><path stroke="#bc7341" stroke-width="7" d="M54 58V26"/><path fill="#ff802e" d="M49 32Q36 25 54 3Q54 11 61 16T59 32"/><path fill="#ffec87" d="M51 31Q46 25 55 16L59 31"/><path stroke="#673726" stroke-width="4" d="M47 32H61M48 37H60"/></g>').join('')
  }else{
   const d={axe:'M43 16L58 13L64 23L72 24L69 40Q44 37 43 16',pick:'M22 23Q50 -1 85 24L57 18L54 23L45 18Z',sword:'M49 36V12L54 3L60 12V36Z'}[care?.tool||key]
   art='<g transform="rotate(38 54 30)" stroke-linejoin="round"><path d="M54 58V15" stroke="#d78e4f" stroke-width="7"/><path d="'+d+'" fill="'+(metal?'rgb('+metal.map(v=>Math.round(255*v))+')':'#90bdce')+'" stroke="#d0faff" stroke-width="2"/>'+(care?.mend?'<path d="M80 44v14M73 51h14" stroke="#8bf7de" stroke-width="5"/>':'')+'<path d="M49 35H59M49 40H59" stroke="#814126" stroke-width="3"/></g>'
  }
  const svg='<svg viewBox="0 0 108 68" aria-hidden="true"><ellipse cx="54" cy="60" rx="31" ry="4" fill="#071624" opacity=".58"/>'+art+'</svg>'
  pictures.set(key,svg)
  return svg
 }
 const byKey=new Map(recipes.map(r=>[r.key,r])),areas=['Basics',...new Set(recipes.map(r=>r.shelf).filter(a=>a!=='Basics'&&a!=='Tools')),'Tools']
 let shelf='Basics'
 const owns=r=>typeof r.gives==='string'&&goods[r.gives]
 const farm=new Set(),oreTaken=new Set(),craft=document.createElement('section')
 craft.id='recipes'
 craft.innerHTML='<p id="woodTip"></p><p id="stock"></p><section id="timberBins" aria-label="Wood for the next build"></section><nav id="craftAreas" aria-label="Recipe categories">'+areas.map(name=>'<button type="button" id="area'+name+'">'+name+'</button>').join('')+'</nav><div>'+recipes.map(r=>'<button id="make'+r.key+'">'+r.name+'<small>'+makings.price(r.needs)+'</small></button>').join('')+'</div><p id="result"></p>'
 if(pack.insertBefore)pack.insertBefore(craft,$('makeFire'))
 else pack.append(craft)
 $('timberBins').onclick=e=>{
  const type=Number(e.target.closest('button')?.dataset.wood)
  if(!woodNames[type]||!unlimited()&&!bins[type])return
  preferred=type;save();stock()
 }
 for(const area of areas)$('area'+area).onclick=()=>{
  shelf=area;stock();pack.scrollTop=0
 }
 function stock(){
  for(const area of areas)$('area'+area).setAttribute?.('aria-pressed',String(shelf===area))
  $('timberBins').innerHTML=supply()?'<small>Wood for your next build</small>'+woodNames.map((name,i)=>
   '<button type="button" data-wood="'+i+'" aria-pressed="'+(i===nextWood())+'"'+(!unlimited()&&!bins[i]?' disabled':'')+
   '><i style="background:'+tones[i]+'"></i>'+name+' · '+(unlimited()?'∞':bins[i])+'</button>').join(''):''
  $('woodTip').textContent=goods.beam||moving?'Place or cancel the piece you’re holding before crafting another.':!supply()?'Chop a tree and collect its logs to craft.':shelf==='Tools'?'Make a tool to equip it.':shelf==='Basics'?'Select a recipe to place it. Cancel returns your wood.':'Place it as one piece. Move, copy or take it apart with the axe.'
  const pile=Object.entries(makings.goods),always=pile.filter(([,g])=>g.always)
  $('stock').textContent=unlimited()?'Dev · ∞ '+always.map(([,g])=>g.name.toLowerCase()).join(', '):
   always.concat(pile.filter(([k,g])=>!g.always&&held(k))).map(([k,g])=>held(k)+' '+(g.found?g.name:g.name.toLowerCase())).join(' · ')
  for(const r of recipes){
   const {key,name:label}=r,b=$('make'+key)
   b.hidden=r.shelf!==shelf
   if(b.hidden)continue
   const done=owns(r),stop=r.care&&toolCare.stops(r.care)
   // What can't be paid yet can still be pinned.
   const short=!affords(r.needs)
   b.disabled=!!done||!!stop||(short?!globalThis.recipePin:!r.gives&&!r.care&&!!(goods.beam||moving))
   b.dataset.short=String(short)
   const price=makings.price(r.needs)
   const status=done?'Equipped':stop?stop:unlimited()?price+' · ∞':short&&globalThis.recipePin?price+(recipePin.is(key)?' · Pinned':' · Pin'):price
   if(b.dataset.price!==status){
    b.dataset.price=status
    b.innerHTML=craftPicture(key)+'<strong>'+label+'</strong><small>'+status+'</small>'
   }
  }
  $('woodTotal').textContent=countLabel()
 }
 for(const r of recipes)$('make'+r.key).onclick=()=>{
  const {key,name:label,needs,gives}=r
   if(owns(r)||r.care&&toolCare.stops(r.care))return
   if(!affords(needs)){globalThis.recipePin?.toggle(key);stock();return}
  const kind=supplies.findIndex(r=>r[0]===key)+1
  if(kind||key==='log'){
   if(goods.beam||moving)return
   goods.beam={kind,len:3,r:kind===7?.36:kind?.24:.18,world:scope(),...reserve(needs)}
   globalThis.recipePin?.made(key)
   globalThis.instruments?.assemble(goods.beam)
   fine=preview=null;vertical=snake=false;save();close()
   if(typeof trail!=='undefined')trail.select(0)
   notify(geo.penSizes[key]?'Place it, then use a fence rail to manage the habitat':kind===7?'Log rack · Place it, then aim at it with your axe':label+' ready')
   return
  }
  if(key==='plank'){
   if(goods.beam||moving)return
   goods.beam={len:3,r:.36,board:true,world:scope(),...reserve(needs)}
   globalThis.recipePin?.made(key)
   vertical=false;preview=null;snake=false;save();close()
   if(typeof trail!=='undefined')trail.select(0)
   notify('Plank ready · Aim at water or another plank · '+(pad.using?pad.legend('RT'):'Click'))
   return
  }
  // The bench keeps nothing: what goes in comes out as something else.
  const tool=typeof gives==='string'||r.care
  if(!makings.deal({who:{gives:unlimited()?{}:needs,gets:tool?{}:gives}},pocket,makings.holder()).ok)return
  if(r.care)toolCare.make(r.care)
  else if(tool)goods[gives]=true
  globalThis.recipePin?.made(key)
  $('result').textContent=label+(r.care?.mend?' · ':' crafted · ')+r.says
  save();stock()
 }
 function useCraft(i,mode='Dig'){
  if(!eligible()||panel)return
  if(i===6)return forge.workShovel(mode,true)
  const [x,y]=alpine.local(s),u=Math.sin(s.yaw),v=Math.cos(s.yaw)
  if(i===5){
   if(!goods.pick&&!unlimited())return notify('Craft a wooden pickaxe in your backpack · Z')
   if(!mine){mine={start:s.time,pace:globalThis.toolCare?.pace('pick')||1,target:looseRock()||minable(x,y)||forge.mineTarget()}}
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
 let torchSample
 function mountTorch(x,y,u,v,launch=false,previewCamera){
  const report=text=>previewCamera?globalThis.instruments.reject(torchSample.error=text):notify(text)
  if(previewCamera&&torchSample&&torchSample.actor===s&&launch===torchSample.launch&&Math.abs(s.time-torchSample.time)<.075){
   if(torchSample.error)return report(torchSample.error)
   return globalThis.instruments.torch(previewCamera,torchSample)
  }
  if(previewCamera)torchSample={actor:s,launch,time:s.time}
  if(bolt)return
  if(!unlimited()&&!goods.torches)return report('Craft torches with '+makings.price(byKey.get('torches').needs)+' · Z')
  const view=forge.shovelRay?.()
  if(view){x=view.ox;y=view.oy}
  const eye=view?.oz??((s.feet??c[21])+1.72+(s.jump||0)-(s.crouch||0))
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
  let mounted,path,distance,rockMount=false
  function pin(X,Y,Z,nx,ny,nz,ray){
   let n=Math.hypot(nx,ny,nz)
   if((launch||rockMount)&&(n<.001||nz<-.62*n)){
    // A ceiling mount hangs down from its contact point.
    if(ray[2]>.05)return [Math.round(100*X),Math.round(100*Y),Math.round(100*Z-112)*65536+255]
    nx=-ray[0];ny=-ray[1];nz=0;n=Math.hypot(nx,ny)
   }
   if(n<.001||nz<-.62*n)return null
   const angle=Math.round(Math.atan2(ny,nx)*128/Math.PI)&255
   const tilt=nz>.88*n?255:Math.round(510/Math.PI*Math.max(.39,Math.min(1.42,Math.atan2(nz+.96*n,Math.hypot(nx,ny)))))
   return [Math.round(100*X),Math.round(100*Y),Math.round(100*Z)*65536+angle*256+tilt]
  }
  function trace(pitch){
   const ray=view&&pitch===(s.tilt||0)?[view.u,view.v,view.w]:[u*Math.cos(pitch),v*Math.cos(pitch),-Math.sin(pitch)]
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
   // Intersect the same triangles as the shovel and laser. A 3 m
   // chord of the sling arc deviates from the bolt by less than 4 mm.
   let wall
   if(forge.rockProbe)for(let start=0;start<closest;){
    const end=Math.min(closest,start+(launch?3:5))
    const a=at(start),b=at(end),delta=b.map((n,i)=>n-a[i]),len=Math.hypot(...delta)
    const hit=forge.rockProbe(...a,...delta.map(n=>n/len),len)
    if(hit){
     closest=start+(end-start)*hit[8]/len
     wall=Array.from(hit);host=null;break
    }
    if(end>=closest)break
    // Overlap the ray's near epsilon so a wall exactly at a chord
    // boundary is still picked by at least one segment.
    start=end-.025
   }
   for(let d=.1;d<=closest+stride;d+=stride){
    if(wall&&d>=closest){
     if(closest<.18)return null
     distance=closest;rockMount=true
     return pin(wall[0],wall[1],wall[2],wall[10],wall[11],wall[12],ray)
    }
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
    if(d>closest)break
    if(wall){
     const [X,Y,Z]=at(d)
     if(!m.modified(Math.floor(X),Math.floor(Y)))continue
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
    return pin(X,Y,Z,nx,ny,nz,ray)
   }
  }
  const aim=s.tilt||0,edit=trace(aim)??(!launch&&aim>=-.05&&aim<.42?trace(.64):null)
  if(!edit)return report(launch?'No dry surface in range · Aim lower':'Aim at a wall or floor within 4.8 m')
  const f=mounted?{x:edit[0],y:edit[1],z:edit[2],arm:geo.scale(edit[3],.86)}:fixture(...edit),[dx,dy,dz]=f.arm
  // Test the arm against the rounded shell as well. Its anchor can sit
  // inside the unsmoothed metre column by several centimetres.
  if(rockMount&&forge.rockProbe(f.x,f.y,f.z,dx/.86,dy/.86,dz/.86,.99))return report('Make room above the torch')
  for(let t=.12;t<=1.15;t+=.08){
   const a=f.x+dx*t,b=f.y+dy*t,h=f.z+dz*t
   if((rockMount&&!m.modified(Math.floor(a),Math.floor(b))?wood.some(([,p])=>contains(p,a,b,h)):solid(a,b,h)))return report('Make room above the torch')
  }
  if(m.caveWater?.(f.x,f.y,f.z)>f.z||m.waterDepth(f.x,f.y)>.02&&f.z<m.terrainLevel(f.x,f.y)&&f.z>m.terrainLevel(f.x,f.y)-m.waterDepth(f.x,f.y)-.05)return report('Choose a dry spot')
  for(const other of fires.values())if(mountPosition(other)&&Math.hypot(f.x-other.x,f.y-other.y,f.z-(other.z??m.elevation(other.x,other.y)))<.45)return report('Too close to another light')
  if(previewCamera){
   Object.assign(torchSample,{f,path,distance})
   return globalThis.instruments.torch(previewCamera,torchSample)
  }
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

 // Every deposit holds several separate ores. Those facing away only win
 // once nothing nearer the eye is left.
 function oreAim(n,t){
  const left=m.oreCrystals(n),total=m.oreTotal(n),q=aiming.line(c[21],m),list=[]
  const part=new Float32Array(m.memory.buffer,m.oreParts()+n*144,36)
  for(let k=0;k<total;k++){
   const [a,b,h,r]=part.subarray(k*4,k*4+4)
   if(!r||m.oreTaken(t.a,t.b,k+1))continue
   const at=[t.a+.5+a,t.b+.5+b,t.z+h],[dx,dy,dz]=[at[0]-q.x,at[1]-q.y,at[2]-q.z]
   const away=Math.max(0,(a*dx+b*dy+h*dz)/((Math.hypot(dx,dy,dz)||1)*(Math.hypot(a,b,h)||1)))
   list.push({key:t.key+'/'+k,part:k+1,size:r,point:at,ball:[...at,r],facing:-1,extra:away,open:true})
  }
  const best=aiming.pick('ore part',q,list)
  return best?Object.assign(t,{left,total,part:best.part,size:best.size,point:best.point}):undefined
 }
 function vein(x,y){
  const view=new DataView(m.memory.buffer,m.oreList(),4096),list=[]
  for(let n=0;n<m.oreCount();n++){
   const off=n*16,a=view.getInt32(off,true),b=view.getInt32(off+4,true),kind=view.getInt32(off+8,true)+1,z=view.getFloat32(off+12,true)
   const d=Math.hypot(a+.5-x,b+.5-y,z-c[21]),key=point(a,b)
   const bulk=m.oreScale?.(n)||1,range=d-.72*Math.max(0,bulk-1)
   if(range<=4.5&&!oreTaken.has(key))list.push({a,b,kind,z,key,bulk,n,ball:[a+.5,b+.5,z+.3*bulk,.5*bulk],foot:z,range,facing:.68,open:true})
  }
  const target=list.length&&aiming.pick('ore',aiming.line(c[21],m),list)
  return target?oreAim(target.n,target):undefined
 }
 // What the pickaxe strikes: a rock in the ground or a deposit.
 function minable(x,y){
  const rock=brush?.rock?brush:null,ore=vein(x,y)
  return rock&&!(ore&&ore.aim.cost<rock.aim.cost)?rock:ore
 }
 function stumpLog(x,y,op){
  // Clear the remaining wood. Drop each section on its own side.
  const k=point(x,y)
  if(!pulling)leave('stump','cut',0,(i,lies)=>scatter(x,y,m.elevation(x,y),lies,(op===53?1:-1)*(1+.4*i),scope()?undefined:cuts.get(k)?.[2]))
  if(!scope()&&op===53&&cuts.delete(k))saveCuts()
 }
 // What a thing turns into. Logs and ore wait on the ground, where `lay` puts
 // each one. The rest goes into the pack.
 function leave(kind,done,long,lay){
  const list=makings.from(kind,done,long),kept=[]
  for(const [k,n] of list){
   const {lies}=makings.goods[k]
   if(lay&&lies>=0)for(let i=0;i<n;i++)lay(i,lies)
   else{gain(k,n);kept.push([k,n])}
  }
  return kept
 }
 function scatter(x,y,z,kind,side=0,bark){
  const a=x+(side?.749*side:kind?0:-.37),b=y+(side?.042:kind?0:.08),size=kind?.16:.2,len=kind?.1:.35
  const g=m.footing(a,b,z+.9)
  const u=Math.abs(g-z)<1.35?a:x,v=Math.abs(g-z)<1.35?b:y,h=(u===a?g:z)+size
  const dx=side?.269:len,dy=side?-.224*side:0
  drops.push({pose:[u-dx,v-dy,h,u+dx,v+dy,h,size,0,kind],world:scope(),bark,bounce:s.time})
  save()
 }
 let brush=null,siteHint=null,cutHint=null
 // Bushes and rocks in the ground about a place.
 function sitesNear(x,y){
  const sites=new Float32Array(m.memory.buffer,m.brushNear(x,y),513),list=[]
  for(let k=0;k<sites[0];k++){
   const n=k*8+1,rock=!!sites[n+7],ore=Math.max(0,sites[n+7]-1)
   const a=sites[n+3],b=sites[n+4],size=sites[n+6],z=sites[n+5]+size*(rock?.2:.36)
   if(size<.05)continue
   const i=sites[n],j=sites[n+1],layer=sites[n+2]
   list.push({i,j,layer,rock,ore,size,brush:true,x:a,y:b,key:'site'+[i,j,layer],point:[a,b,z],d:Math.hypot(a-x,b-y,z-c[21]),f:1,hits:0,need:1,
    ball:[a,b,z,size*(rock?.85:.71)],foot:sites[n+5]})
  }
  return list
 }
 function groundTarget(p,x,y){
  brush=siteHint=null
  const pick=typeof trail!=='undefined'&&trail.pickaxe
  if(!m.brushNear||!p.basis||!eligible()||panel||paused||!pick&&(carrying()||tree?.wood||binding()||lighting()))return
  const list=sitesNear(x,y).filter(o=>o.d<=(pick&&o.rock?4.5:axeReach))
  brush=aiming.pick('site',aiming.line(c[21],m),list)
  siteHint=brush
  if(brush&&(brush.rock!==!!pick||!pick&&!axeOut()))brush=null
  if(brush&&!pick){
   if(tree&&within(tree)&&tree.aim.cost<=brush.aim.cost)return
   tree=brush
  }
 }
 // The reward for one edit that took a thing out of the world. Undoing the edit
 // takes it back, and the same place never pays twice.
 function collect(op,list,method){
  const key=[scope(),'site',op[1],op[2],op[4]===237?'street':op[3][1]].join('/')
  if(!list.length||dugSamples.has(key))return ''
  const gem=method&&gemFind(key,method),each=list.flatMap(([k,n])=>Array(n).fill(k))
  for(const [k,n] of list)gain(k,n)
  // One entry a piece. The first and the find keep their old places.
  dugSamples.set(key,[op[0],each[0],gem||null,...each.slice(1)])
  save()
  return ' · '+listed(gem?[...list,[gem,1]]:list)
 }
 function collectSite(op){
  const plant=op[3][2],ore=!plant&&m.rockOre?.(op[1],op[2],op[3][1])||0
  const got=collect(op,ore?[[makings.ground[terrainNames[ore]],1]]:makings.from(plant?'bush':'rock','broken'),plant?undefined:'rock')
  if(got)notify((plant?'Bush cleared':ore?terrainNames[ore]+' mined':'Rock mined')+got)
 }
 // Something a street lost for good.
 function collectThing(op,kind,done){
  notify(kinds.list[kind].name+(done==='broken'?' cleared':' cleared away')+collect(op,makings.from(kind,done)))
 }
 const lodeLeft=t=>{
  let n=0
  if(!oreTaken.has(t.key))for(let k=1;k<=t.total;k++)n+=!m.oreTaken(t.a,t.b,k)
  return n
 }
 // What the engine knows of a plant, in words (standTree and standBush).
 const plantAt=p=>things.growing(p&&Array.from(new Float32Array(m.memory.buffer,p,8)))
 // Share the same contacts and reach limits as the actual strike. The
 // hint is independent of the optional outline and the equipped tool.
 function checkMaterial(){
  if(!m||!eligible())return false
  const [x,y]=alpine.local(s),ore=vein(x,y)
  const wood=tree&&!tree.wood&&tree.d<4&&!tree.brush?tree:null
  const rock=!ore&&siteHint?.rock?siteHint:null
  if(rock){
   const size=rock.size
   return fieldCheck.open('rock/'+rock.key,()=>siteHint?.key===rock.key?{x:rock.x,y:rock.y,z:rock.point[2]}:null,()=>{
    const c=things.card('rock',{size,name:rock.ore?terrainNames[rock.ore]+' rock':'Rock',x:rock.x,y:rock.y,z:rock.point[2]})
    return {kind:'Resource',title:c.name,state:size>.74||rock.ore?'Use a pickaxe':'Pick it up or use a pickaxe',meters:[],details:things.lines(c)}
   })
  }
  const bush=!ore&&siteHint&&!siteHint.rock&&(!wood||siteHint.aim.cost<wood.aim.cost)?siteHint:null
  if(bush){
   const plant=()=>plantAt(m.standBush(bush.i,bush.j,bush.layer))
   return fieldCheck.open('bush/'+bush.key,()=>plant()?{x:bush.x,y:bush.y,z:bush.point[2]}:null,initial=>{
    const q=plant();if(!q)return
    let picture
    if(initial){picture=document.createElement('span');picture.textContent=q.alive&&q.leaves>=.25?'🌿':q.picture}
    const c=things.card('bush',{...q,x:bush.x,y:bush.y,z:bush.point[2]})
    return {kind:'Plant',title:c.name,state:q.state,picture,meters:[],details:[...things.lines(c),'Use an axe']}
   })
  }
  if(!ore&&!wood)return false
  const plant=()=>wood.stump?null:plantAt(m.standTree(u,v,wood.h,wood.hi*65536+wood.lo))
  const name=ore?makings.ground[terrainNames[ore.kind]]:'Tree',u=ore?ore.a+.5:wood.x,v=ore?ore.b+.5:wood.y
  if(!name||!Number.isFinite(u+v))return false
  return fieldCheck.open('site/'+u+'/'+v,()=>ore?lodeLeft(ore)?{x:u,y:v,z:ore.z}:null:
   {x:u,y:v,z:m.terrainLevel(u,v)+1.25},initial=>{
    let picture
    const q=ore?null:plant()
    if(initial){picture=document.createElement('span');picture.textContent=ore?'⛏':q?.picture||'🪵'}
    const life=ore?lodeLeft(ore)/ore.total:1-(wood.hits||0)/Math.max(1,wood.need||1)
    return {kind:'Resource',title:name[0].toUpperCase()+name.slice(1),state:ore?'Use a pickaxe':q?.state||'Use an axe',picture,
     meters:[['wood','Remaining',life,'','neutral']],details:ore?[lodeLeft(ore)+' of '+ore.total+' ores left']:
      [...things.lines(things.card('tree',{...wood,years:q?.years??null,alive:q?.alive})),q?'Use an axe':'']}
   })
 }
 function harvestTarget(commit=false,material=true){
  if(!eligible()||paused||panel||sitting||globalThis.mounts?.active||s.swim||s.wings||haul||carrying()||marked||snake||mine||swing)return
  const [x,y]=alpine.local(s)
  // Keep the actual hit fraction found by measureStem, including which
  // side of a joint was hit. Tool changes must not lose the first cut.
  if(focus?.stage>=3||tree?.wood){
   const hit=tree?.wood?tree:cutHint
   if(!hit||hit.wood!==focus||focus.item||focus.loose||focus.board||
      siteHint&&siteHint.aim.cost<hit.aim.cost)return
   if(commit)tree=hit
   return {hand:0,name:'Timber',verb:hit.stage===3?'Slice':'Chop'}
  }
  if(tree&&!tree.brush&&tree.aim.sure&&tree.d<=axeReach&&(!siteHint||tree.aim.cost<siteHint.aim.cost))return {hand:0,name:tree.stump?'Stump':'Tree',verb:'Chop'}
  if(siteHint){
   const {rock}=siteHint
   if(commit){
    brush=siteHint
    if(!rock)tree=brush
   }
   return {hand:rock?5:0,name:siteHint.ore?terrainNames[siteHint.ore]:rock?'Rock':'Bush',verb:rock?'Mine':'Clear'}
  }
  if(looseRock())return {hand:5,name:'Rock',verb:'Break'}
  // Terrain picking is only necessary on a deliberate press.
  if(!commit)return
  const ore=vein(x,y)
  const contact=ore||!material?null:inspect(4.5)
  if(ore||contact&&(contact.id===9||contact.id>=1&&contact.id<=4))return {hand:5}
 }
 // A rock that already lies loose, nearer than any that still sits in the ground.
 function looseRock(){
  const o=globalThis.fieldItems?.rockAimed
  return o&&!(siteHint&&siteHint.aim.cost<=globalThis.fieldItems.aimCost)?{loose:o}:null
 }
 // The same blow breaks a rock from the ground, a loose one and its pieces.
 function breakRock(o){
  const n=globalThis.fieldItems.split(o)
  if(n)notify('The rock broke into '+n+' pieces')
  return n
 }
 const sameSite=hit=>brush?.key===hit.key||void notify('Aim at the same '+(hit.rock?'rock':'bush'))
 function clearSite(hit){
  if(!forge.campEdit(hit.i,hit.j,[8,hit.layer,hit.rock?0:1],234))return
  globalThis.instruments?.hit(hit.point,hit.ore||(hit.rock?4:5))
  if(hit.rock&&!hit.ore&&!room&&globalThis.fieldItems)breakRock({x:hit.x,y:hit.y,z:hit.point[2],scale:things.rockScale(hit.size),id:(m.rockLook(hit.i,hit.j,hit.layer)>>>0)+hit.layer*2**32})
  if(hit.rock)debris={a:hit.x-.5,b:hit.y-.5,z:hit.point[2],kind:hit.ore||2,time:s.time}
  if(audio&&hit.ore)trailSound('ore',[1,1,.84,1.22][hit.ore])
  if(audio)trailSound(hit.rock?'shatter':'chop',hit.rock?1.08:1.3)
  brush=tree=null
  return true
 }
 // A material is sampled at the first solid intersection. Refine the
 // boundary so an oblique ray cannot identify stone beneath shallow snow.
 function inspect(limit=30,camera=null,ray=null){
  if(!eligible()||!m?.surfaceMaterial||panel||paused)return
  const [px,py]=alpine.local(s),base=(s.feet??m.elevation(px,py))+1.72+(s.jump||0)-(s.crouch||0)
  const [dx,dy,dz]=ray?[ray.ox-px,ray.oy-py,ray.oz-base]:camera?.shoulder||[0,0,0],x=px+dx,y=py+dy,eye=base+dz
  const a=s.tilt||0,[u,v,w]=ray?[ray.u,ray.v,ray.w]:camera?.basis?.[2]||[Math.sin(s.yaw)*Math.cos(a),Math.cos(s.yaw)*Math.cos(a),-Math.sin(a)]
  const reach=limit
  limit+=Math.hypot(dx,dy,dz)
  const hit=d=>m.torchSolid(x+u*d,y+v*d,eye+w*d)
  let last=.02
  for(let d=.1;d<=limit;d=d===limit?Infinity:Math.min(limit,d+(d<4?.12:d<12?.29:.5))){
   if(!hit(d)){last=d;continue}
   for(let k=0;k<6;k++){
    const mid=(last+d)*.5
    if(hit(mid))d=mid
    else last=mid
   }
   const i=x+u*d,j=y+v*d,z=eye+w*d,id=m.surfaceMaterial(i,j,z)
   if(camera&&Math.hypot(i-px,j-py,z-base)>reach)return
   return {terrain:true,id,name:terrainNames[id],i,j,z,d,depth:m.buriedDepth(i,j,z)}
  }
 }
 function inspectText(limit=30,probe){
  if(!eligible()||!m||panel||paused)return ''
  const [x,y]=alpine.local(s)
  const close=vein(x,y)
  const near=minable(x,y)
  if(near?.rock)return near.ore?terrainNames[near.ore]+' · Single ore':'Stone · Loose rock'
  if(close)return terrainNames[close.kind]+' · Deposit · '+close.left+' of '+close.total+' left'
  // Name what the pickaxe will strike, along the same sight line.
  const t=!probe&&limit<=4.5&&typeof trail!=='undefined'&&trail?.pickaxe&&forge.mineTarget?forge.mineTarget():inspect(limit)
  if(t&&!t.name)t.name=terrainNames[t.id]
  if(probe){
   probe.target=t
   if(focus?.stage===3&&!focus.board){
    const group=shop.parts(focus)
    probe.wood=group.slice(0,64).map(u=>shop.pose(u))
    probe.links=shop.links(focus).length
    probe.count=group.length
    return 'Timber · '+group.length+' pieces · '+probe.links+' joints'
   }
   if(tree&&!tree.wood&&!tree.miss){
    const z=m.terrainLevel(tree.x,tree.y)
    probe.root=[tree.x,tree.y,z]
    return 'Tree · '+Math.round(m.rootWetness(tree.x,tree.y,z)*100)+'% root moisture · '+Math.round((tree.depth||0)*100)+'% cut'
   }
   if(t)probe.layers=[.15,.6,1.5,3].map(depth=>terrainNames[m.surfaceMaterial(t.i,t.j,t.z-depth)]||'Unknown')
  }
  return t?t.name+' · '+t.d.toFixed(1)+' m'+(t.depth>.2?' · '+t.depth.toFixed(1)+' m deep':''):''
 }
 function awardSample(op,id,z,method){
  if(!(id>=1&&id<=9))return ''
  const item=makings.ground[terrainNames[id]]
  if(!item)return ''
  const k=[scope(),op[1],op[2],Math.round(z*10)].join('/')
  // A refilled cut, replay or late join cannot pay for the same layer twice.
  if(dugSamples.has(k))return ''
  const gem=gemFind(k,method)
  dugSamples.set(k,[op[0],item,gem]);gain(item);save()
  return listed(gem?[[item,1],[gem,1]]:[[item,1]])
 }
 function undoSample(id){
  for(const [k,[op,...got]] of dugSamples)if(op===id){
   for(const name of got)if(name)lose(name)
   dugSamples.delete(k);save();break
  }
 }
 // What stands right under the crosshair, of any kind, once a tool finds
 // nothing that it was made for.
 function inWay(tool,skip,before=Infinity){
  const {u,v,w,ox,oy,oz}=forge.shovelRay()
  return things.reach([ox,oy,oz],[u,v,w],Math.min(kinds.tools[tool].reach,before),skip)
 }
 function strikeAny(tool,skip,before){
  const o=inWay(tool,skip,before)
  if(!o)return false
  if(audio)trailSound(tool==='pick'&&o.kind==='city'&&!o.thing?'rock':kinds.materials[o.material].noise||'stone',tool==='pick'?.94:1)
  globalThis.instruments?.hit(o.point,o.material==='wood'||o.material==='leaf'?10:4)
  things.land(o,things.hit(tool,globalThis.toolCare?.force(tool)))
  globalThis.toolCare?.use(tool)
  return true
 }
 // Standing wood, bushes and rocks in the ground, and what was built of wood,
 // as things that any blow can land on. Felled and loose wood is left to the
 // axe and the hands. Shared worlds know only the strokes of the axe.
 const more=(name,{more})=>notify(name+' · '+more+(more===1?' more hit':' more hits'))
 const nearest=list=>list.reduce((a,b)=>!a||b.d<a.d?b:a,undefined)
 const lineTo=(o,from,dir,len)=>{
  const {d,miss}=aiming.meet(aiming.sight(from,dir),o)
  return miss>0||d>len?undefined:d
 }
 const meets={
  tree(from,dir,len){
   if(!m?.woodNear||scope()||len>12)return
   const x=from[0]+dir[0]*len/2,y=from[1]+dir[1]*len/2
   return nearest(woodNear(x,y,m.terrainLevel(x,y)).map(o=>{
    const d=lineTo({...o,foot:undefined},from,dir,len),{tree}=o
    return d!==undefined&&{d,tree,foot:o.foot,name:tree.stump?'Stump':'Tree',material:'wood'}
   }).filter(Boolean))
  },
  brush(from,dir,len){
   if(!m?.brushNear||len>12)return
   return nearest(sitesNear(from[0]+dir[0]*len/2,from[1]+dir[1]*len/2).map(site=>{
    const d=lineTo({ball:site.ball},from,dir,len),k=kinds.list[site.rock?'rock':'bush']
    return d!==undefined&&{d,site,name:site.ore?terrainNames[site.ore]+' rock':k.name,material:k.material}
   }).filter(Boolean))
  },
  timber(from,dir,len){
   if(!shop||!geo||scope()||len>12)return
   let best
   for(const t of beams.values()){
    if(t.stage!==3||!t.placed||t.loose||lifted(t)||!t.pose)continue
    const q=shop.pose(t)
    if(Math.min(q[0],q[3])>from[0]+len+1||Math.max(q[0],q[3])<from[0]-len-1||Math.min(q[1],q[4])>from[1]+len+1||Math.max(q[1],q[4])<from[1]-len-1)continue
    const d=timberRayHit(geo,q,from,dir)?.depth
    if(d<=(best?.d??len))best={d,wood:t,thick:200*Math.min(q[6],q[12]||q[6]),name:t.board?'Raft':q[12]?'Plank':t.stock?'Beam':'Log',material:'wood'}
   }
   return best
  }
 }
 // The engine measures a trunk in strokes of a plain axe, five centimetres each.
 const trunkShare=(by,strokes)=>things.through(by,'wood')/things.holds('wood',5*strokes)
 const take={
  tree({tree:t,point,foot,dir,name},by,quiet){
   if(t.stump){
    const now=things.wear('stump'+t.key,by,'wood',kinds.list.stump.thick)
    if(now.broke)cutStump(t);else if(!quiet)more(name,now)
    return
   }
   const part=trunkShare(by,m.cutResistance(t.x,t.y,t.h))
   const height=Math.max(.2,Math.min(3.9,point[2]-foot)),angle=Math.atan2(dir[1],dir[0])
   // An edge leaves its mark on the trunk, which is kept. A round only wears it.
   const mark=by.edge==='round'?0:Math.max(0,recordCut(t,height,angle,part)),depth=tally(t.key,part,mark)
   if(depth>=.9999)return fell(t,height,angle)
   if(!quiet)more(name,{more:Math.ceil((1-depth)/part-1e-4)})
  },
  brush({site,name},by,quiet){
   const k=kinds.list[site.rock?'rock':'bush'],now=things.wear(site.key,by,k.material,k.thick)
   if(now.broke)clearSite(site);else if(!quiet)more(name,now)
  },
  timber({wood,thick,name,point,dir},by,quiet){
   if(wood.stock&&globalThis.collapse?.jolt?.(point,dir,by)){things.worn.delete('wood'+wood.key);return}
   const now=things.wear('wood'+wood.key,by,'wood',thick)
   if(!now.broke){if(!quiet)more(name,now);return}
   // The same edit as the Arc beam's, so it undoes like one.
   if(!forge.campEdit(...wood.ids,[0],235))return
   beamCache=remoteCache=null
   if(audio)trailSound('crack')
   notify(name+' broken · Undo with the laser')
  }
 }
 function fracture(x,y,target){
  if(target?.terrain){
   const t=forge.mineTarget()
   if(!t||t.id!==target.id||Math.hypot(t.i-target.i,t.j-target.j,t.z-target.z)>.55)return notify('Keep aiming at the same spot')
   if(t.id>9||!t.id)return notify('Aim at natural ground')
   if(forge.mineFace(t)){
    globalThis.toolCare?.use('pick')
    // Loose ground throws dust. Only rock and clay break into chips.
    if(t.id<5||t.id===9)debris={a:t.i-.5,b:t.j-.5,z:t.z,kind:Math.min(3,t.id),time:s.time}
    globalThis.instruments?.hit([t.i,t.j,t.z],t.id)
   }
   return
  }
  if(target?.brush){
   if(sameSite(target)&&clearSite(target))globalThis.toolCare?.use('pick')
   return
  }
  if(target?.loose){
   const o=target.loose
   if(globalThis.fieldItems?.rockAimed!==o)return notify('Aim at the same rock')
   debris={a:o.x-.5,b:o.y-.5,z:o.z+.1*o.scale,kind:2,time:s.time}
   globalThis.toolCare?.use('pick')
   globalThis.instruments?.hit([o.x,o.y,o.z+.1*o.scale],4)
   if(audio)trailSound('shatter',1.2)
   if(!breakRock(o)){const got=leave('rock','broken');save();notify('Rock broken up'+(got.length?' · '+listed(got):''))}
   return
  }
  const now=target&&vein(x,y)
  if(!target)return notify('Move closer · The pickaxe reaches 4.5 m')
  if(!now||now.key!==target.key)return notify('Face exposed crystals within 4.5 m')
  // Keep the ore chosen as the swing began, unless a friend took it first.
  const {a,b,z,kind,part,point:at}=m.oreTaken(target.a,target.b,target.part)?now:target
  const left=lodeLeft(now)-1,extraction=crypto.randomUUID().replaceAll('-','')
  // Each ore leaves alone. The last one brings down the empty bed.
  if(!forge.campEdit(a,b,left?part:0,left?58:55,extraction))return
  globalThis.toolCare?.use('pick')
  debris={a:at[0]-.5,b:at[1]-.5,z:at[2]-.38,kind,time:s.time}
  globalThis.instruments?.hit(at,kind)
  // Copper, iron and quartz ring at different pitches.
  if(audio){
   trailSound('ore',[1,1,.84,1.22][kind]||1)
   if(!left)trailSound('shatter',1.12)
  }
  let gem
  if(!left){
   const source=[scope(),'outcrop',a,b].join('/')
   if(!dugSamples.has(source)){
    gem=gemFind(source,'crystal')
    dugSamples.set(source,[extraction,null,gem])
   }
  }
  // Drop it clear of the rock on the near side, below the socket it left.
  const dx=x-a-.5,dy=y-b-.5,d=Math.hypot(dx,dy)||1,reach=Math.min(d,.8*now.bulk+.25)
  const slide=Math.max(-.6,Math.min(.6,((at[1]-b-.5)*dx-(at[0]-a-.5)*dy)/d))
  {
   const ore=makings.ground[terrainNames[kind]],{lies}=makings.goods[ore]
   if(lies>=0)scatter(a+.5+(dx*reach-dy*slide)/d,b+.5+(dy*reach+dx*slide)/d,z,lies)
   else{gain(ore);save()}
  }
  globalThis.lessons?.mark('mine')
  notify(terrainNames[kind]+' knocked loose · '+(left?left+' of '+now.total+' left':'Deposit mined out'+(gem?' · +1 '+gem:'')))
 }
 // Whole trees use the same ordered edit stream as stumps and hearths.
 // 61 stores the hinge, species seed and heading. 62 advances one cut.
 // 63 stores a structural member in absolute centimetres.
 const fallen=new Map(),beams=new Map(),landing=new Map()
 const rafts=typeof createRafts==='function'?createRafts(()=>m,scope,t=>forge.campEdit(...t.ids,shop.payload(t,14),234),woodIndex,geo):null
 window.addEventListener('pagehide',()=>{dynamics?.flush(true);if(!scope())save();rafts?.save()})
 function raftStep(q,dt,ctrl){return rafts?.step(q,dt,ctrl)}
 // 232 consumes one addressed piece. Children receive distinct, replayable
 // identities even when many members share one footprint in a wall.
 const address=(id,side=0)=>[(parseInt(id.slice(0,8),16)&0x7fffffff)|(side<<31),parseInt(id.slice(8,16),16)|0]
 const timberId=a=>a[0]+':'+a[1]
 const packLimit=200 // centimetres
 // World day of the edit being laid. Every piece remembers when it was made.
 let buildDay=0
 function member(ids,pose,cm,cut=false){
  const key=timberId(ids)
  const t={key,ids,pose,cm,loose:cut&&cm<=packLimit,r:pose[6],bark:pose[7],stage:3,placed:true,born:buildDay}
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
 // A cut that would run on through the other walls of a building takes one
 // piece until the player chooses Cut all.
 let everything=false
 const transfers=new Map()
 let rackFlight=null
 function rackAck(op){
  // Multiplayer rewards only the winning withdrawal after ordered replay.
  const log=transfers.get(op[0]),payload=op[3]
  if(payload[0]===22&&log&&!log.timber)collectLog(log.bark)
  if(payload[0]===21&&payload.length===3&&!log)collectLog(payload[2])
  transfers.delete(op[0]);save()
 }
 function rackUse(rack,take){
  const {root,slot,loads,capacity}=rack
  if(take&&!loads.length){notify('Rack empty · Add a log first');return true}
  if(!take&&slot==null){notify('Rack full · '+capacity+' logs');return true}
  if(!take&&!supply()){notify('No logs in your pack');return true}
  const last=loads.at(-1),type=nextWood()
  const args=take?[22,...last.ids]:[21,slot,barks[type]]
  const token=crypto.randomUUID().replaceAll('-','')
  if(!forge.campEdit(...root.ids,args,234,token))return true
  const log=transfers.get(token)
  if(!log){notify('Slot blocked · Check the rack');return true}
  if(!take)spend(1)
  if(!scope())rackAck([token,...root.ids,args])
  else save()
  if(take&&log.timber){
   if(!axeOut())trail.select(0)
   focus=log;joinKey('KeyF',true)
   notify('Lifted · '+(log.cm/100).toFixed(2)+' m timber · Aim to place')
   return true
  }
  rackFlight={log,pose:log.pose,take,start:s.time}
  sound(take?680:260+loads.length*22,.15,.085)
  sound(take?940:390+loads.length*33,.18,.038)
  notify(woodNames[woodIndex(log.bark)]+(take?' → Pack':' → Rack')+' · '+(loads.length+(take?-1:1))+' / '+capacity)
  return true
 }
 const woodTools=['Axe','Saw','Plane','Adze']
 let handTool=0
 const toolArt=[
  'M4 21L16 3M9 5l6 4 6 2-4 6-4-5-7-3Z',
  'M2 17L17 3l5 5-3 3-3-3-1 4-3 1-1 3-3 1-2 3Z',
  'M2 15h20v5H2zM5 15V9h3v6m4 0 6-12 3 2-5 10',
  'M3 21L17 5M10 6l6-3 5 3-2 5-6-2Z'
 ]
 // The saw shares the axe ray but follows the selected cut. Only the first
 // stroke chooses a workpiece. The last stroke commits one journal edit.
 const sawActive=()=>typeof trail!=='undefined'&&trail.saw&&!carrying()&&!marked
 const joinedCut=t=>!!(t?.built&&t.group&&!t.rig&&!shop.rackState(t))
 const sawModes=['Crosscut','Rip','Groove','Square','Dugout']
 let sawMode=0
 const settings=[0,2,20,0,0]
 function sawLabel(){
  const n=settings[sawMode]
  return [n?(n>0?'+':'')+n*15+'°':'Straight',n+' strips',n+' cm',n?'Slim':'Full','Hull'][sawMode]
 }
 function sawKey(key){
  if(!sawActive()||paused||panel||sitting)return false
  if(swing)return true
  if(key==='next')sawMode=(sawMode+1)%sawModes.length
  else{
   const d=key==='less'?-1:1,n=settings[sawMode]
   settings[sawMode]=[Math.max(-3,Math.min(3,n+d)),5-n,Math.max(10,Math.min(40,n+10*d)),1-n,0][sawMode]
  }
  sound(550+40*settings[sawMode],.045,.03)
  return true
 }
 function sawHint(){
  if(!tree?.wood||tree.stage!==3)return 'Aim at stripped timber'
  if(tree.d>3.2)return 'Step closer · 3.2 m reach'
  if(joinedCut(tree.wood)){
   if(sawMode||settings[0])return 'Choose Straight for joined wood'
  }else if(!shop.workable(tree.wood))return 'Use loose timber · Detach assemblies first'
  if(!tree.saw)return ['Rip a plank first or move clear of the cut','Need wider stock','Move away from the end','Need uncut stock','Log · 2.4–6 m · Ø 80 cm+'][sawMode]
  const pass=swing?.tree?.saw?' · '+swing.done+'/'+swing.tree.saw.passes:''
  return tree.saw.label+' · Hold '+(pad.using?pad.legend('RT'):'click or X')+pass
 }
 function sawPlan(hit){
  const t=hit?.wood
  if(!t||t.stage!==3||!hit.cm||hit.fresh||hit.d>3.2)return
  if(!shop.workable(t)&&!(joinedCut(t)&&!sawMode&&!settings[0]))return
  const p=shop.pose(t),length=Math.hypot(...geo.span(p)),r=p[6],h=p[12]||r
  const {axes:[axis,side,up]}=geo.bounds(p)
  const point=(x,y,z)=>geo.add(geo.at(p,x/length),geo.add(geo.scale(side,y),geo.scale(up,z)))
  const station=(hit.half?.5:hit.cm/t.cm)*length,n=settings[sawMode],lines=[],paths=[]
  let label=sawModes[sawMode]+' · '+sawLabel(),edit,tool=1
  const across=(x,slope=0)=>{
   paths.push({origin:point(x,0,h),dir:geo.unit(geo.add(side,geo.scale(axis,slope))),normal:up})
   if(p[12]){
    lines.push([-r,r].map(y=>point(x+slope*y,y,h)))
    for(const y of [-r,r])lines.push([point(x+slope*y,y,h),point(x+slope*y,y,sawMode===2?0:-h)])
   }else{
    // Follow the curved surface around the log, including the underside.
    const count=sawMode===2?8:16
    const at=i=>point(x,r*Math.cos(i*Math.PI/8),r*Math.sin(i*Math.PI/8))
    for(let i=0;i<count;i++)lines.push([at(i),at(i+1)])
   }
  }
  const along=(y,z)=>lines.push([point(0,y,z),point(length,y,z)])
  if(sawMode===0){
   if(!n){
    if(!shop.canCut(t,hit.half?t.cm/2:hit.cm,hit.single))return
    label=(t.group?hit.single?'One piece':'Group':'Cut')+' · '+measure(hit.cm);across(station)
   }else{
    if(!p[12])return
    const slope=geo.slope(n),run=r*Math.abs(slope),end=station>length/2?1:0
    if(Math.min(station,length-station)<=run+.025){
     if(!shop.carve(t,end,n))return
     edit=[29,end,n,t.cm];label='Miter · '+sawLabel()
     across(end?length-run:run,end?-slope:slope)
    }else{
     if(!shop.carve(t,4,hit.cm,n))return
     edit=[29,4,hit.cm,n,t.cm];across(hit.cm*length/t.cm,slope)
    }
   }
  }else if(sawMode===1||sawMode===3){
   const toolId=sawMode===1?0:1,option=toolId?n:n-2
   const shapes=shop.mill(t,toolId,option)
   if(!shapes)return
   edit=[16,toolId,option,t.cm]
   if(toolId){
    tool=2
    for(const sign of [-1,1])along(sign*shapes[0][6],shapes[0][12])
   }else for(let i=1;i<n;i++){
    const v=(2*i/n-1)*((p[12]?r:r*.70)+.002)
    if(p[12]){
     along(v,h)
     paths.push({origin:point(station,v,h),dir:axis,normal:up})
    }else{
     const edge=Math.sqrt(r*r-v*v)
     for(const sign of [-1,1])along(sign*edge,v)
     const sign=geo.dot(geo.sub(hit.point,p),side)<0?-1:1
     paths.push({origin:point(station,sign*edge,v),dir:axis,normal:geo.scale(side,sign)})
    }
   }
  }else if(sawMode===2){
   const shapes=shop.carve(t,2,hit.cm,n)
   if(!shapes)return
   edit=[29,2,hit.cm,n,t.cm]
   for(const q of [shapes[1].slice(0,3),shapes[1].slice(3,6)])across(geo.dot(geo.sub(q,p),axis))
  }else{
   if(!shop.carve(t,3,0))return
   edit=[29,3,0,t.cm];tool=3
   for(const sign of [-1,1])along(sign*r*.65,r*.46)
   across(.66*r);across(length-.66*r)
  }
  const [x,y,z]=geo.mid(p)
  const top=counterSpot(x,y,z-h)
  const bench=!!top&&cuttingTable(beams.get(top.anchor[0]))
  return {lines,paths,label,edit,tool,bench,group:t.group,pose:p.slice(),passes:sawMode===4?4:sawMode===2?3:2}
 }
 // Capture the stroke direction once, with the grip on the near
 // side (or the right side for a transverse cut). Turning the camera
 // during a stroke must never reverse the blade or move the kerf.
 function bladePaths(plan){
  const [x,y]=alpine.local(s),eye=[x,y,c[21]+1.72+(s.jump||0)-(s.crouch||0)]
  const right=[Math.cos(s.yaw),-Math.sin(s.yaw),0]
  return plan.paths.map(({origin,dir,normal})=>{
   const away=geo.dot(geo.sub(origin,eye),dir)
   if(Math.abs(away)<.18?geo.dot(right,dir)>0:away<0)dir=geo.scale(dir,-1)
   return {origin,dir,normal}
  })
 }
 let blade
 function animateSaw(p,x,y){
  if(!blade)return
  blade[9]=0
  if(!sawActive()||!swing?.blade?.length)return
  const pass=swing.pass,cycle=sat((s.time-swing.start)/.502)
  const paths=swing.blade,index=Math.min(pass,paths.length-1)
  const {origin,dir,normal}=paths[index]
  const first=pass===swing.first||index!==Math.min(pass-1,paths.length-1)
  const last=!heldAxe||pass+1>=swing.tree.saw.passes||pass+1<paths.length
  const weight=(first?smooth(0,.18,cycle):1)*(last?smooth(1,.61,cycle):1)
  const feed=(pass+smooth(.09,.44,cycle))/swing.tree.saw.passes
  blade.set([origin[0]-x,origin[1]-y,origin[2]-c[21]-p.h,...dir,...normal,weight,cycle,pass,feed])
 }
 function cutProgress(){
  if(!swing?.tree?.saw)return 0
  return (swing.pass+sat((s.time-swing.start)/.218))/swing.tree.saw.passes
 }
 function sawStroke(target){
  const t=target.wood,plan=target.saw
  if(!sawActive()||focus!==t||shop.lookup(t.ids)!==t||t.group!==plan.group||
     !(plan.group?joinedCut(t)&&!plan.edit:shop.workable(t))||
     plan.pose.some((v,i)=>v!==shop.pose(t)[i])){
   releaseAxe();notify('Cut stopped · Aim again');return
  }
  if(++swing.done<plan.passes){
   // Every pass bites. The last one goes through with the heavier blow.
   if(audio)trailSound('chop',1.03-.02*swing.done)
   t.kerf={cm:target.cm,label:plan.label,done:swing.done,until:s.time+6}
   return
  }
  delete t.kerf
  releaseAxe()
  if(plan.edit){
   if(!forge.campEdit(...t.ids,plan.edit,234)||t.stage!==4)return
  }else if(t.built){
   if(!crosscut(t,target.cm,target.half,target.single))return
  }else shape(t,target.cm,target.half)
  impact=s.time;tree=focus=null
  if(audio)trailSound('crack')
  notify(plan.label+' · Done')
 }
 // The optional wheel has its own selection. It cannot equip a tool or
 // redirect normal axe swings. Invalidate edits if the target changed.
 function modifiers(tool=handTool){
  const t=focus,hit=tree
  if(!shop||!axeOut()||!eligible()||paused||panel||sitting||swing||marked||carrying()||
     !t||t.stage!==3||hit?.wood!==t||t.stock||t.board||t.loose||shop.rackState(t))return
  const {cm,half,single}=hit,group=t.group,pose=t.pose,original=shop.pose(t).slice()
  const board=!!original[12],end=cm>t.cm/2?1:0
  const title=woodTools[tool]+' · '+(board?'Plank':'Log')
  const options=[]
  function option(label,icon,tip,apply){
   options.push({label,icon,tip,run(){
    if(!eligible()||paused||panel||sitting||!axeOut()||tool!==handTool||swing||marked||carrying()||
       focus!==t||tree?.wood!==t||shop.lookup(t.ids)!==t||group!==t.group||pose!==t.pose||
       original.some((v,i)=>v!==shop.pose(t)[i])){notify('Timber changed · Aim again');return}
    return apply()
   }})
  }
  function edit(data,label){
   if(!forge.campEdit(...t.ids,[...data,t.cm],234)||t.stage!==4)return
   notify(label);sound(460,.14,.06);releaseAxe()
   tree=focus=null;impact=s.time
  }
  const cut=(n,h)=>()=>{
   if(!t.built){shape(t,n,h);return}
   if(crosscut(t,n,h,single)){
    notify('Cut at '+measure(n));tree=focus=null;impact=s.time
    if(audio)trailSound('crack')
   }
  }
  const scopeLabel=group?(single?'One piece':'Group'):'Crosscut'
  if(group){
   option(single?'Group':'One piece','M3 4h18v6H3zM3 14h18v6H3z','Switch cut and copy scope',()=>{
    beamKey(single?'through':'only')
    return modifiers()
   })
   if(shop.canCopy(t))option(single?'Copy one':'Copy group','M3 3h12v12H3zM9 15v6h12V9h-6',scopeLabel,()=>beamKey('KeyC'))
  }
  if((tool===0||tool===1)&&cm){
   option('Cut here','M2 9h20v6H2zM9 4v16',scopeLabel+' · '+measure(cm),cut(cm,half))
   if(!half&&t.cm>1)option('Halve','M2 9h20v6H2zM12 4v16',scopeLabel+' · ½',cut(Math.round(t.cm/2),true))
  }
  const mill=shop.canMill(t)
  let hint=group?'Detach to shape one piece':measure(t.cm)+' · Choose tool'
  if(tool===1&&board){
   const side=end?'Second':'First'
   for(const angle of [-3,-2,-1,1,2,3]){
    if(!shop.carve(t,end,angle))continue
    const label=(angle<0?'−':'+')+Math.abs(angle)*15+'°'
    const dx=6*geo.slope(angle)*(end?-1:1),x=end?16:8,back=end?2:22
    option(label,'M'+back+' 6H'+(x-dx)+'L'+(x+dx)+' 18H'+back+'Z',side+' end · '+measure(t.cm),()=>edit([29,end,angle],'Miter · '+label))
   }
   if(!group)hint=geo.miters(original)[end]?'Already cut · Aim at other end':side+' end · Miter across width'
  }
  if(mill&&(tool===1||tool===2))for(const i of [0,1]){
   const label=(2+i)+(board?' slats':' planks')
   option(label,'M3 4h18v16H3zM3 '+(i?'9h18M3 15':'12')+'h18','Rip along the grain',()=>edit([16,0,i],label))
  }
  if(mill&&tool===2)for(const i of [0,1]){
   const label=i?'Slim beam':'Square'
   option(label,toolArt[2],i?'Plane to ⅔ width':'Plane four faces',()=>edit([16,1,i],label))
  }
  if(tool===3){
   if(shop.carve(t,2,cm))option('Notch','M2 7h6v6h8V7h6v11H2Z','20 cm wide · Half depth',()=>edit([29,2,cm],'Notch · '+measure(cm)))
   if(shop.carve(t,3,0))option('Dugout','M2 8q10 6 20 0l-4 9H6ZM8 12l8-9','Hew hull · Hollow center',()=>edit([29,3,0],'Dugout · Lift onto water'))
   else if(!group)hint='Dugout · 2.4–6 m log · Ø 80 cm+'
  }
  if(tool===0)option('Lift','M3 16v4h18v-4M12 16V3m-5 5 5-5 5 5','Pick up timber',()=>{beamKey('KeyF')})
  woodTools.forEach((name,i)=>{
   if(i!==tool)option(name,toolArt[i],['Lift & cut','Crosscuts & miters','Planks & beams','Notch & hollow'][i],()=>{
    handTool=i
    return modifiers()
   })
  })
  return {title,hint,options}
 }
 function crosscut(t,cm,half=false,single=false){
  if(single&&(!t.group||t.group.size>=shop.limit)){
   notify('Detach one piece first · Assembly limit');return false
  }
  if(!shop.canCut(t,half?t.cm/2:cm,single)){notify('Move the cut clear of the miter');return false}
  const data=single?shop.payload(t,27,cm,+!!half,t.group.size):shop.payload(t,2,cm,half&&t.cm%2?2:1)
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
 // Three blows of the axe sink a new post. Each one lands at the same
 // moment of the swing as a cut does.
 const blow=.46
 let hammer=null
 function driveProgress(age){
  const n=Math.floor(age/blow),u=sat((age-n*blow-.2)/.07)
  return Math.min(1,(n+u*(2-u))/3)
 }
 function hammerStep(){
  if(!hammer)return
  const {t,start,pose}=hammer,age=s.time-start
  if(age<0||age>=3*blow+.05||t.pose!==pose||t.stage!==3){hammer=null;return}
  const hits=Math.min(3,Math.floor((age-.2)/blow)+1)
  if(hits>hammer.hits){
   hammer.hits=hits
   sound(128-13*hits,.17,.22);sound(61,.24,.2)
   if(audio)trailSound('chop')
   globalThis.instruments?.buzz('snap')
  }
 }
 function settlingPose(t){
  if(hammer?.t===t&&hammer.pose===t.pose){
   const up=hammer.sink*(1-driveProgress(Math.max(0,s.time-hammer.start))),q=t.pose.slice()
   for(let i=0;i<6;i++)q[i]+=up*hammer.axis[i%3]
   dirty=true
   return q
  }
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
  return {key:timberId(ids),ids,pose,cm,r:p[6],bark:p[7],built:pose.length>9,profile:p[9],stage:3,placed:true,stock:true,born:0}
 }
 let stems,fractions,built,stemLimit=256,dirty=false,vertical=false,preview=null,focus=null
 const axeOut=()=>typeof trail==='undefined'||trail.axe
 const shop=geo&&timberWorkshop(geo,{beams,fallen,stockPiece,settlement,mesh:()=>m,rafts,member,address,timberId,trunkPose,onSettle})
 // Physics temporarily restores the start pose to journal a fall. The
 // synchronous replay below then allocates fresh poses for every member.
 // Keep the grip and camera untouched across our own checkpoint. An
 // external edit still has to pass the normal source and group checks.
 function saveMotion(t,data){
  const b=moving
  const held=b&&(b.source===t||b.group&&b.group===t.group)
  const ok=forge.campEdit(...t.ids,data,234)
  if(ok&&held&&moving===b&&b.group===b.source.group&&b.source.stage===3){
   if(b.pose===b.original)b.pose=b.source.pose
   b.original=b.source.pose
  }
  return ok
 }
 const dynamics=shop&&typeof timberPhysics==='function'?timberPhysics(geo,shop,beams,()=>m,saveMotion,list=>{
  if(rafts?.afloat(list))forge.campEdit(...list[0].ids,[13,list.length],234)
 },(x,y,r)=>things.around(x,y,r),(x,y,r)=>things.standing(x,y,r).filter(o=>o.kind!=='item')):null
 // What a vehicle can run into. A joined, fitted or loaded piece belongs to
 // a build and holds. A single log lying free gives way.
 function hullTimber(x,y,range,z){
  const list=[]
  for(const t of beams.values()){
   if(t.stage!==3||t.board||t.rig||t.loose||lifted(t))continue
   const p=t.pose,r=range+p[6]+(p[12]||0)
   if(Math.min(p[0],p[3])>x+r||Math.max(p[0],p[3])<x-r||Math.min(p[1],p[4])>y+r||Math.max(p[1],p[4])<y-r||
      Math.min(p[2],p[5])>z+r+4||Math.max(p[2],p[5])<z-r)continue
   list.push(t)
  }
  return list
 }
 // Felled trees still in one piece, branches on or off.
 function fallenTrunks(x,y,range){
  const list=[]
  for(const t of fallen.values()){
   if(t.stage>=3&&t.placed||t.loose||aloft.has(t.key)||s.time<(landing.get(t.key)??-1))continue
   if(Math.hypot(t.x-x,t.y-y)>t.h+range)continue
   list.push({key:t.key,pose:trunkPose(t)})
  }
  return list
 }
 // A vehicle runs into a standing tree. It shakes, or it goes over with the
 // same journal entry and the same fall as under the axe. Returns its key.
 // Nathan agreed to save these trees like any other felled tree.
 const rammed=new Map()
 function ramTree(o,u,v,down,speed){
  if(!m||s.body!==(globalThis.groundId||0))return
  const key=point(o.x,o.y),dir=Math.atan2(v,u)
  if(!down&&s.time-(rammed.get(key)??-9)<.7)return
  // Look at the trunk from a little way off, on whichever side is clear.
  const saved=Array.from(c.slice(162,169));let t
  for(const turn of [0,1.6,-1.6,3.1]){
   const a=dir+turn,x=o.x-1.4*Math.cos(a),y=o.y-1.4*Math.sin(a)
   if(m.findTree(x,y,Math.atan2(o.x-x,o.y-y),o.z)&&point(c[162],c[163])===key){
    t={key,x:c[162],y:c[163],h:c[164],lo:c[165],hi:c[166]};break
   }
  }
  c.set(saved,162)
  if(!t)return
  if(rammed.size>200)rammed.clear()
  rammed.set(key,s.time)
  continueFall()
  if(!down){
   action={...t,start:s.time,mode:1,angle:dir,n:0}
   return
  }
  // It falls onward and to the side with more room, off the road ahead.
  let best=dir,reach=-1
  for(const delta of [.55,-.55,.95,-.95,.2,1.4,-1.4]){
   const a=dir+delta;let r=1
   for(;r<t.h;r+=1.3){
    const x=t.x+r*Math.cos(a),y=t.y+r*Math.sin(a)
    if(m.elevation(x,y)>o.z+1.05||m.covered(x,y,o.z+.83))break
   }
   if(r>reach){reach=r;best=a}
  }
  if(!fellWhole({...t,angle:best},.34,undefined,s.time))return
  action={...t,start:s.time,mode:2,angle:best,n:0}
  if(tree?.key===key)tree=null
  return key
 }
 function looseTimber(t){
  if(!dynamics||scope()||t.group||t.item||t.hinge||t.control||t.rig||t.board||t.stock||!t.placed||t.stage!==3)return false
  const p=t.pose,axis=geo.unit(geo.span(p))
  if(Math.abs(axis[2])>.5)return false
  if(t.bearing?.pose===p&&t.bearing.count===beams.size&&t.bearing.until>s.time)return t.bearing.free
  let free=true
  const size=p[6]+(p[12]||0)
  for(const o of beams.values()){
   if(o===t||o.stage!==3)continue
   const q=o.pose,r=size+q[6]+(q[12]||0)+.05
   if(q[2]+q[5]<=p[2]+p[5]||Math.min(q[2],q[5])>Math.max(p[2],p[5])+r||
      Math.min(q[0],q[3])>Math.max(p[0],p[3])+r||Math.max(q[0],q[3])<Math.min(p[0],p[3])-r||
      Math.min(q[1],q[4])>Math.max(p[1],p[4])+r||Math.max(q[1],q[4])<Math.min(p[1],p[4])-r)continue
   if(geo.touching(p,q,.035)){free=false;break}
  }
  t.bearing={pose:p,count:beams.size,until:s.time+.5,free}
  return free
 }
 function driveOver(t,x,y,z,line,rise){
  const p=t.pose,axis=geo.unit(geo.span(p)),{axes,extent}=geo.bounds(p)
  const tall=extent([0,0,1])-.5*Math.abs(p[5]-p[2])
  const top=Math.abs(axis[2])>.6?Math.max(p[2],p[5]):z+tall
  if(top<=line+rise)return true
  // A sloping deck lifts the nose before it lifts the wheels.
  return !!p[12]&&Math.abs(axes[2][2])>.72&&Math.abs(axes[2][2])<.997&&top<=line+1.15
 }
 // Everything that is joined to a piece or touches it, and so on: a chest, a
 // bridge or a whole house of many joined walls. Its first piece speaks for it.
 const clusters=new WeakMap(),MOST=600
 function cluster(t){
  const was=clusters.get(t)
  if(was?.count===beams.size&&was.pose===t.pose&&(was.until>s.time||dynamics.awake(t)))return was
  const all=[],seen=new Set(),list=[],fits=o=>o.stage===3&&o.placed&&!o.loose&&!o.stock&&!o.board&&!o.rig&&!lifted(o)
  for(const o of beams.values())if(fits(o)){
   const p=o.pose,r=p[6]+(p[12]||0)+.03
   all.push([o,Math.min(p[0],p[3])-r,Math.max(p[0],p[3])+r,Math.min(p[1],p[4])-r,Math.max(p[1],p[4])+r,Math.min(p[2],p[5])-r,Math.max(p[2],p[5])+r])
  }
  const box=new Map(all.map(q=>[q[0],q])),take=o=>{for(const u of shop.parts(o))if(!seen.has(u)&&box.has(u)){seen.add(u);list.push(u)}}
  take(t)
  for(let i=0;i<list.length&&list.length<=MOST;i++){
   const [o,x0,x1,y0,y1,z0,z1]=box.get(list[i])
   for(const [u,a0,a1,b0,b1,c0,c1] of all)if(a0<x1&&a1>x0&&b0<y1&&b1>y0&&c0<z1&&c1>z0&&!seen.has(u)&&geo.touching(o.pose,u.pose,.035))take(u)
  }
  let foot=Infinity,top=-Infinity,x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity
  for(const u of list){const [,a,b,c,d,e,f]=box.get(u);x0=Math.min(x0,a);x1=Math.max(x1,b);y0=Math.min(y0,c);y1=Math.max(y1,d);foot=Math.min(foot,e);top=Math.max(top,f)}
  const it={count:beams.size,until:s.time+1,list,heads:[],foot,key:list[0]?.group||list[0],mid:[(x0+x1)/2,(y0+y1)/2,(foot+top)/2,Math.hypot(x1-x0,y1-y0,top-foot)/2],fits:list.length<=MOST}
  const groups=new Set();for(const u of list)if(!groups.has(u.group||u)){groups.add(u.group||u);it.heads.push(u)}
  it.kg=dynamics.weigh(t,list)
  for(const u of list)clusters.set(u,{...it,pose:u.pose})
  return clusters.get(t)
 }
 // Wood that a beam can take, for things.js: a log, whatever somebody built,
 // and a felled tree with its branches still on.
 function looseWood(line,far){
  if(!m||!dynamics||(s.body||0)!==(globalThis.groundId||0)||carrying()||haul)return []
  const list=[]
  const near=p=>{const c=geo.mid(p);return things.beside(line,far,...c,Math.hypot(...geo.span(p))/2+p[6]+(p[12]||0))}
  if(!scope())for(const t of beams.values()){
   if(t.stage!==3||!t.placed||t.loose||t.stock||t.board||t.rig||lifted(t)||!t.pose||!near(t.pose))continue
   const it=cluster(t);if(!it?.fits)continue
   const p=shop.pose(t),r=Math.max(p[6],p[12]||0),many=it.list.length>12
   list.push({key:it.key,name:many?'Timber build':t.item?.name||(t.group||it.list.length>1?'Timber':p[12]?'Plank':'Log'),kg:it.kg,bone:[...p.slice(0,6),r,r],foot:it.foot,
    ...many&&{open:true,mid:it.mid,low:it.mid[2]-it.foot},hold:()=>dynamics.hold(it.heads[0],it.heads)})
  }
  for(const t of fallen.values()){
   if(!haulable(t)&&!aloft.has(t.key)||guestHolds(t))continue
   const p=aloft.get(t.key)?.pose||trunkPose(t)
   if(near(p))list.push({key:t,name:'Felled tree',kg:treeWeight(t),bone:[...p.slice(0,6),t.r+.15,t.r+.15],foot:Math.min(p[2],p[5])-t.r,hold:()=>loft(t)})
  }
  if(scope())return list
  if(rafts)list.push(...rafts.loose(line,far))
  const mid=far/2
  for(const t of strewn(line.x+line.u*mid,line.y+line.v*mid,mid+22))
   if(near(t.pose))list.push({key:'strewn/'+t.key,name:'Fallen tree',kg:treeWeight(t),bone:[...t.pose.slice(0,6),t.r+.15,t.r+.15],foot:Math.min(t.pose[2],t.pose[5])-t.r,hold:()=>loft(claim(t))})
  return list.concat(rooted(line,far))
 }
 // Trees that still stand come out of the ground, roots and all. For the
 // journal that is a tree felled at its foot and a stump cleared, so a world
 // needs nothing new to remember it.
 const ROOT=.18
 function rooted(line,far){
  const seen=new Map()
  for(let d=2;d<far+3;d+=4){
   const x=line.x+line.u*d,y=line.y+line.v*d
   for(const o of woodNear(x,y,m.terrainLevel(x,y)))if(!o.tree.stump&&o.tree.h>ROOT+.4&&!fallen.has(o.key))seen.set(o.key,o)
  }
  return [...seen.values()].map(o=>{
   const {tree:t,bone:b}=o,k=t.h*.9/Math.max(.3,b[5]-b[2]),low=t.h/2
   return {key:'tree/'+t.key,name:'Tree',kg:woodDensity*Math.PI*trunkRadius(t.h,t.x,t.y)**2*t.h*.6,bone:[b[0],b[1],b[2],b[0]+(b[3]-b[0])*k,b[1]+(b[4]-b[1])*k,b[2]+t.h*.9,b[6]+.06,.12],foot:o.foot,open:true,
    mid:[t.x,t.y,o.foot+low,low],low,hold:()=>uproot(t)}
  })
 }
 // Trees that a blast, a Titan or a slide knocked over. The land remembers the
 // event, not each tree, so the engine names those near a place. The first
 // blow or lift makes one a felled tree of its own (claim).
 const wild=new Map()
 let wildSpot
 function strewn(x,y,reach){
  if(!m?.strewnNear||(s.body||0)!==(globalThis.groundId||0))return []
  const spot=[Math.round(x),Math.round(y),reach,m.treeRoom?.(),Math.floor(s.time*3)].join()
  if(wildSpot?.spot===spot)return wildSpot.list
  const at=m.strewnNear(x,y,reach),v=new Float32Array(m.memory.buffer,at,577),list=[]
  if(wild.size>400)wild.clear()
  for(let k=0;k<v[0];k++){
   const [a,b,z,h,lo,hi,dx,dy,slope]=v.subarray(1+9*k,10+9*k),key=point(a,b)
   if(fallen.has(key))continue
   let t=wild.get(key)
   if(!t||t.h!==h){
    t={wild:true,key,x:a,y:b,rootX:a,rootY:b,h,cut:ROOT,lo,hi,angle:Math.atan2(dy,dx),bark:m.logBark(a,b,h,lo,hi),r:trunkRadius(h,a,b),stage:0}
    wild.set(key,t)
   }
   const len=h-ROOT,run=len/Math.hypot(1,slope),low=z+.7*t.r
   t.pose=[a,b,low,a+dx*run,b+dy*run,low+slope*run,t.r,t.bark,0,a,b,h,lo,hi]
   list.push(t)
  }
  wildSpot={spot,list}
  return list
 }
 // For the journal this is a tree felled at its foot and a stump cleared, as
 // when one is pulled up, so saves hold nothing new.
 function claim(t){
  if(!t?.wild)return t
  if(!fellWhole(t,ROOT,undefined,s.time))return
  const log=fallen.get(t.key);if(!log)return
  landing.delete(t.key);wild.delete(t.key);wildSpot=null
  pulling=true;try{forge.campEdit(t.x,t.y,0,53)}finally{pulling=false}
  if(focus===t)focus=log
  dirty=true
  return log
 }
 // Giant redwoods are 22 to 99 m tall in whole metres, every other tree is
 // shorter. The 11 bits that the journal has for a height in centimetres can't
 // hold that, but no tree is under a metre: there they count the metres.
 const giant=h=>h>21
 const heightCode=h=>giant(h)?Math.min(99,Math.round(h)):Math.min(2047,Math.round(100*h))
 const heightOf=code=>code>21&&code<100?code:code/100
 const trunkRadius=(h,x,y)=>m.giantRadius?.(x,y,h)||(h===20.46?.62:Math.min(.31,Math.max(.08,h*.019)))
 let pulling=false
 function uproot(t){
  const [x,y]=alpine.local(s)
  if(fallen.has(t.key)||!fellWhole({...t,angle:Math.atan2(t.y-y,t.x-x)},ROOT,undefined,s.time))return
  const log=fallen.get(t.key);if(!log)return
  landing.delete(t.key)
  pulling=true;try{forge.campEdit(t.x,t.y,0,53)}finally{pulling=false}
  if(audio)trailSound('timber',1)
  return loft(log,true)
 }
 const strikeTimber=(t,...hit)=>looseTimber(t)?dynamics.strike(t,...hit):null
 // Wake the changed members and anything they were supporting. Keep
 // unrelated saved structures asleep, even after a full journal replay.
 function prepareWood(x,y,z,op){
  if(!dynamics)return
  // Recheck a stopped log if the obstacle holding it is actually removed.
  if(op===234&&z[0]===8||op===235&&z[0]===7){
   const spot=!z[1]&&m.gardenSpot?new Float32Array(m.memory.buffer,m.gardenSpot(x,y),3):[0]
   if(spot[0]){const [,a,b]=spot;return ()=>dynamics.nearby(a,b,3)}
   const size=z[1]?9:3
   return ()=>dynamics.nearby((x+.5)*size,(y+.5)*size,size/2+1.5)
  }
  if([50,53,57].includes(op)||op===235&&z[0]===2)return ()=>dynamics.nearby(x+.5,y+.5,1.4)
  if(op===61)return ()=>dynamics.nearby(Math.floor(x/512)/100,y/100,1)
  if(op===234&&[5,6,13,17,28].includes(z[0]))return
  if(![232,233,234,235,63].includes(op)||op===235&&![0,5,6].includes(z[0]))return
  dynamics.flush(true)
  const old=op===233||op===63||op===234&&[4,7,20].includes(z[0])||op===235&&z[0]===5?null:shop.lookup([x,y])
  const list=old?shop.parts(old):[]
  if(op===234&&[18,19,23].includes(z[0])){
   for(const i of [1,3]){
    const t=shop.lookup(z.slice(i,i+2))
    if(t)list.push(t)
   }
  }
  if(op===234&&z[0]===31){
   const seen=new Set(list)
   for(let i=4;i<z.length;i+=2){
    const row=shop.lookup(z.slice(i,i+2))
    if(row&&!seen.has(row))for(const u of shop.parts(row)){seen.add(u);list.push(u)}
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
   // One rigid group owns one physics body, including after a bind.
   const seen=new Set()
   const wake=t=>{
    if(t.stage!==3||seen.has(t.group||t))return
    seen.add(t.group||t);dynamics.wake(t,delay)
   }
   for(const t of list)wake(t)
   if(beams.size>count)for(const t of [...beams.values()].slice(count))wake(t)
   if(op===235&&z[0]===5)dynamics.nearby(x,y)
   if(op===232||op===235||op===234&&[1,2,3,5,12,15,16,18,19,26,29].includes(z[0]))for(const p of before){
    const n=Math.ceil(Math.hypot(...geo.span(p)))
    for(let j=0;j<=n;j++){
     const [a,b]=geo.at(p,j/(n||1))
     dynamics.nearby(a,b,.55+p[6])
    }
   }
  }
 }
 const binder=shop&&createBinder(geo,shop,sound)
 const burning=new Map()
 let tinder=null
 const lighting=()=>!sitting&&!!binder&&typeof trail!=='undefined'&&trail.igniting&&eligible()&&!paused&&!panel&&!s.swim
 const removing=()=>!sitting&&!!binder&&typeof trail!=='undefined'&&trail.removing&&eligible()&&!paused&&!panel
 const binding=()=>!sitting&&!!binder&&typeof trail!=='undefined'&&trail.binding&&eligible()&&!paused&&!panel
 function bindingChanged(enter){
  binder?.reset()
  if(enter){
   letGo()
   moving=marked=fine=preview=swing=freshEnds=null
   if(typeof clearNotice==='function'&&!noticeState)clearNotice()
   if(document.pointerLockElement===canvas)document.exitPointerLock?.()
  }
 }
 let marked=null,moving=null,postPair=null,buildCursor=null
 const carrying=()=>moving||(goods.beam?.world===scope()?goods.beam:null)
 function fellWhole(t,contact,token,time){
  const cm=Math.floor(t.x*100),north=Math.floor(t.y*100)
  const mark=Math.max(18,Math.min(400,Math.round(contact*100)))
  const bearing=Math.round(t.angle*1024/tau)&1023
  const data=((t.hi*65536+t.lo)*2048+heightCode(t.h))*1024+bearing
  if(!forge.campEdit(cm*512+mark,north,data,61,token))return false
  landing.set(t.key,time+fallTime(t.h))
  t.n=0
  return true
 }
 function trunkPose(t){
  if(t.wild)return t.pose
  // Queries for supports and guides must not replace a valid source
  // pose. Pruning invalidates rev, as does a change of the terrain.
  if(t.pose&&t.rev===m.worldRevision())return t.pose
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
  // Until then the branches under it prop up the trunk a little: most of them
  // break or fold under the weight. Find a rigid angle
  // above the shoulder of the slope, keeping the true length throughout.
  if(t.stage<3){
   const crown=t.h*(giant(t.h)?.018:.045)*(1-t.stage*.31)
   const support=(d,f)=>{
    const w=crown*smooth(.14,.62,f)*smooth(1.12,.78,f)
    const x=t.x+dx*d,y=t.y+dy*d
    return Math.max(at(d)+w,m.terrainLevel(x-dy*w,y+dx*w)+w*.4,
     m.terrainLevel(x+dy*w,y-dx*w)+w*.4)
   }
   let angle=Math.atan2(dz,span)
   const steps=Math.max(24,Math.ceil(len/.22))
   if(giant(t.h)){
    // So long and heavy a trunk settles until its weight is as low as the
    // ground lets it, on two humps or bridging a hollow, foot in the air or not.
    const beds=Array.from({length:49},(_,j)=>[len*j/48,support(len*j/48,j/48)])
    const height=slope=>beds.reduce((v,[d,h])=>Math.max(v,h-slope*(d-len*.38)),-1e9)
    let low=-1.5,high=1.5
    for(let i=0;i<40;i++){
     const a=low+(high-low)/3,b=high-(high-low)/3
     if(height(a)<height(b))high=b;else low=a
    }
    angle=Math.atan((low+high)/2)
   }else for(let i=0;i<4;i++){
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
   lift=giant(t.h)?-1e9:0
   for(let j=giant(t.h)?0:1;j<=steps;j++){
    const f=j/steps
    lift=Math.max(lift,support(f*span,f)-z-rise*f)
   }
   t.pose=[t.x,t.y,z+lift,t.x+dx*span,t.y+dy*span,z+lift+rise,t.r,t.bark,t.stage,t.rootX,t.rootY,t.h,t.lo,t.hi]
  }else t.pose=[t.x,t.y,z+lift,t.x+dx*span,t.y+dy*span,z+lift+dz,t.r,t.bark,t.stage,t.rootX,t.rootY,t.h,t.lo,t.hi]
  t.rev=m.worldRevision()
  return t.pose
 }
 function replayWood(x,y,z,op,token,nudge=false,half=false){
  dirty=true
  if(op===61){
   const a=Math.floor(x/512),cut=(x-a*512)/100,angle=(z%1024)*tau/1024
   const h=heightOf(Math.floor(z/1024)%2048),id=Math.floor(z/2097152),lo=id&65535,hi=id>>>16
   x=a/100;y/=100
   const key=point(x,y)
   if(h<1||cut>=h||fallen.has(key))return
   m.fell(Math.floor(x),Math.floor(y));m.setCut(x,y,cut);scars.delete(key)
   if(action?.key===key&&action.mode===1)action=null
   const bark=m.logBark(x,y,h,lo,hi),r=trunkRadius(h,x,y)
   // The root identifies the tree and seeds its shape. x and y are where
   // the trunk lies now, which changes when somebody carries it.
   fallen.set(key,{key,x,y,rootX:x,rootY:y,h,cut,lo,hi,angle,bark,r,stage:0,cm:Math.round((h-cut)*100),ids:address(token),born:buildDay})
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
    a.born=b.born=t.born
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
   const got=leave('tree','limbed')
   notify((got.length?listed(got)+' · ':'')+(stage===3?'Stem cleared · Aim to cut':(3-stage)+' branch groups left'))
  }else if(stage===5){
   goods.beam={len:t.cm/100,r:t.r,bark:t.bark,board:!!t.board,world:scope()}
   fine=null;vertical=false;notify('Carrying '+(t.cm/100).toFixed(2)+' m timber · Aim to place')
  }else{
   const [a,b,z,u,v]=t.placed?t.pose:trunkPose(t),full=t.placed&&t.cm+(goods.offcuts||0)
   const places=[]
   leave(t.placed?'timber':'tree','split',t.placed?full/100:t.h,()=>places.push(0))
   const n=places.length
   if(t.placed)goods.offcuts=full%(100*(makings.becomes.timber.split.log?.per||3))
   const at=f=>{const x=a+(u-a)*f,y=b+(v-b)*f;return [x,y,m.terrainLevel(x,y)+t.r]}
   for(let j=0;j<n;j++)drops.push({pose:[...at((j+.04)/n),...at((j+.96)/n),t.r,0,0],world:scope(),bark:t.bark,bounce:s.time})
   notify(n?'Split into '+n+' logs · Walk close to collect':'Offcuts saved · '+measure(goods.offcuts)+' of 3 m for one log')
  }
  save()
 }
 function workWood(t,stage){
  if(!t||t.stage>=4||stage!==t.stage+1&&!(stage===5&&t.stage===3))return
  const lay=t.wild&&t.pose
  t=claim(t);if(!t)return
  if(lay)t.pose=lay // it eases from where it lay
  const a=Math.floor(t.rootX),b=Math.floor(t.rootY)
  if(!forge.campEdit(a,b,stage,62))return
  if(!scope())rewardWood(a,b,stage)
  // Only the player clearing the last branches initiates a roll. A replay
  // of a historical cut must leave the old trunk exactly where it was.
  if(stage===3&&dynamics&&!t.placed&&t.stage===3){
   const center=geo.mid(trunkPose(t)),[x,y]=center,u=-Math.sin(t.angle)*.25,v=Math.cos(t.angle)*.25
   if(Math.abs(m.terrainLevel(x+u,y+v)-m.terrainLevel(x-u,y-v))>.038)
    forge.campEdit(...t.ids,[3,...center.map(n=>Math.round(n*1000)),0,0,0],234)
  }
  if(audio)trailSound(stage===4?'crack':'chop')
  if(stage>=3)releaseAxe()
  tree=null;focus=null;impact=s.time
 }
 // A felled tree is carried whole, at any stage of trimming. The journal
 // keeps the original until it is set down, so leaving the game, travelling
 // or losing the tree to a blast can never duplicate or delete it.
 let haul=null,hands
 // The ground takes the blow: dust along the trunk, and a jolt close by.
 function thump(t,p){
  const [x,y]=alpine.local(s),far=Math.hypot((p[0]+p[3])/2-x,(p[1]+p[4])/2-y)
  if(far<140)globalThis.collapse?.thump?.(p,t.h,q=>m.terrainLevel(...q),q=>m.waterDepth?.(...q)>.02)
  const force=Math.min(.45,t.h/40)*Math.max(0,1-far/(8+1.6*t.h))
  if(force>.05&&s.walk&&!globalThis.worldEvents?.soft)globalThis.instruments?.quake?.(force)
 }
 const treeWeight=t=>woodDensity*Math.PI*t.r*t.r*(t.h-t.cut)*.6
 const haulable=t=>!!t?.wild||!!t&&t.stage<3&&!aloft.has(t.key)&&fallen.get(t.key)===t&&!landing.has(t.key)&&!t.release&&!t.board
 const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
 function liftTree(t){
  if(!haulable(t)||haul||carrying()||marked||sitting||s.swim||!eligible()||panel||paused||globalThis.cargo?.carrying||globalThis.fieldItems?.busy||globalThis.fieldItems?.holding)return false
  const from=trunkPose(t).slice()
  t=claim(t);if(!t)return false
  if(!axeOut())trail.select(0)
  // Hold the bare foot of the trunk, clear of the branches. A top
  // that pointed back through the player swings to the nearer side.
  const turn=Math.max(-tau/4,Math.min(tau/4,wrap(tau/4-s.yaw-t.angle)))
  haul={t,turn,to:turn,kg:treeWeight(t),drag:things.drag(.5),along:Math.min((t.h-t.cut)*.07,.8),from,start:s.time,last:s.time}
  releaseAxe();swing=tree=focus=null
  if(audio)trailSound('plank',.7)
  notify('Picked up the whole tree · '+(pad.using?pad.legend('RT Set down · X Turn · B Let go'):'Click or tap to set down · X to turn'))
  return true
 }
 function haulFrame(x,y){
  const {t}=haul
  if(t.stage>=3||fallen.get(t.key)!==t){
   haul=null;dirty=true
   notify('Tree changed · Pick it up again');return
  }
  if(!eligible()){flingTree();return}
  // Changing tools frees both hands. Leave the tree here, not far behind.
  if(!axeOut()){flingTree();return}
  const dt=Math.max(0,Math.min(.1,s.time-haul.last));haul.last=s.time
  haul.turn+=(haul.to-haul.turn)*(1-Math.exp(-dt*Math.min(11,1.6*things.heave(haul.kg))))
  // The trunk comes round after the player, and swings on a little.
  const yaw=s.yaw+haul.drag(s.yaw,s.time,haul.kg)
  const sin=Math.sin(yaw),cos=Math.cos(yaw),reach=.58+t.r
  const angle=tau/4-yaw-haul.turn,along=Math.max(.3,haul.along*Math.abs(Math.sin(haul.turn)))
  const at={...t,x:x+sin*reach-Math.cos(angle)*along,y:y+cos*reach-Math.sin(angle)*along,angle}
  // Solve the resting place, then hold the same rigid tree at the waist.
  // A rising slope keeps its branches above ground without bending it.
  const key=[at.x,at.y,angle].map(v=>Math.round(v*50)).join()+'/'+m.worldRevision()
  if(haul.key!==key){
   at.pose=null;at.rev=-1
   haul.key=key;haul.rest=trunkPose(at).slice()
  }
  const p=haul.rest.slice(),len=t.h-t.cut,dz=p[5]-p[2]
  p[0]=at.x;p[1]=at.y
  const run=Math.sqrt(Math.max(.01,len*len-dz*dz))
  p[3]=at.x+Math.cos(angle)*run;p[4]=at.y+Math.sin(angle)*run
  const waist=(s.feet??c[21])+(s.jump||0)+1.02
  const lift=Math.max(.12,waist-p[2]-dz*along/run)
  p[2]+=lift;p[5]+=lift
  haul.at=at;haul.lift=lift;haul.pose=p.slice()
  haul.grip=[x+sin*(reach-t.r*.7),y+cos*(reach-t.r*.7),p[2]+dz*along/run-t.r*.45]
  const u=sat((s.time-haul.start)/.5)
  if(u<1){
   // Move the rigid axis, never its two ends, so the trunk cannot shrink.
   const f=u*u*(3-2*u),a=haul.from,b=Math.asin((a[5]-a[2])/len),e=Math.asin(dz/len)
   const way=t.angle+wrap(angle-t.angle)*f,tilt=b+(e-b)*f
   for(let i=0;i<3;i++)p[i]=a[i]+(p[i]-a[i])*f
   p[3]=p[0]+len*Math.cos(tilt)*Math.cos(way);p[4]=p[1]+len*Math.cos(tilt)*Math.sin(way);p[5]=p[2]+len*Math.sin(tilt)
  }
  haul.shown=p;dirty=true
  haul.problem=haulProblem(x,y)
  if(!haul.problem)haul.good={at,rest:haul.rest,pose:haul.pose,lift}
 }
 // Felled trees rest on open ground. Refuse a place under a roof, inside a
 // cave or through a wall, instead of moving the tree somewhere unseen.
 function haulProblem(x,y,loose=false){
  if(!s.wings&&Math.abs((s.feet??c[21])-m.terrainLevel(x,y))>(loose?4:1.6))return 'Step onto open ground'
  return treeProblem(haul.at,haul.rest,haul.pose,haul.lift)
 }
 function treeProblem(at,rest,pose,lift){
  const p=rest,n=Math.ceil((at.h-at.cut)*5)
  for(let i=0;i<=n;i++){
   const [a,b,z]=geo.at(pose,i/n)
   if(m.torchSolid(a,b,z-lift+.08)||m.torchSolid(a,b,z))return 'Something is in the way'
  }
  for(const o of beams.values()){
   if(o.stage!==3||o.loose||Math.abs(o.pose[0]-at.x)>45||Math.abs(o.pose[1]-at.y)>45)continue
   if(geo.touching(p.slice(0,9),o.pose,-.03))return 'Timber is in the way'
  }
 }
 // Let go of the whole tree. It lands as far on as it was moving, or as
 // close to that as there is room.
 function flingTree(){
  if(haul?.at){
   const {t,at,rest,pose,lift}=haul,[x,y]=[at.x,at.y]
   const mass=haul.kg,time=Math.min(1.6,dropTime(lift))
   const v=handVelocity(1,mass),far=Math.min(1,4/Math.max(.01,Math.hypot(v[0],v[1])*time))*time
   for(const f of [1,.5,0]){
    const X=x+v[0]*far*f,Y=y+v[1]*far*f
    const to={...at,x:X,y:Y,pose:null,rev:-1},down=trunkPose(to).slice()
    const up=pose.slice();up[0]=X;up[1]=Y;up[3]+=X-x;up[4]+=Y-y
    Object.assign(haul,{at:to,rest:down,pose:up})
    haul.problem=haulProblem(X,Y,true)
    if(!haul.problem&&dropTree(pose)){notify('Let go');return true}
    if(!haul)return true
   }
   if(haul.good){
    Object.assign(haul,haul.good,{problem:null})
    if(dropTree()){notify('Let go');return true}
   }else Object.assign(haul,{at,rest,pose})
  }
  haul=null;dirty=true;notify('No room · Tree left where it was')
  return false
 }
 function dropTree(shown){
  if(!haul?.at)return false
  if(haul.problem){notify(haul.problem);return false}
  const {t,at,lift}=haul,from=shown||haul.pose
  if(!layTree(t,at))return false
  haul=null;focus=tree=null;dirty=true
  t.release={from,start:s.time,duration:Math.min(1.6,Math.max(.14,dropTime(lift))),thud:true}
  return true
 }
 const layTree=(t,at)=>forge.campEdit(...t.ids,[32,Math.round(at.x*1000),Math.round(at.y*1000),((Math.round(at.angle*10000)%62832)+62832)%62832],234)
 // Felled trees in the air, held by a beam or thrown by one. Each is one rigid
 // trunk. As with one that is carried, the journal hears of it once, when it
 // lies still, so it can never be lost or doubled on the way.
 const aloft=new Map()
 function loft(t,upright=false){
  if(!haulable(t)&&!aloft.has(t.key))return
  if(!aloft.has(t.key)){
   const p=trunkPose(t).slice(),len=t.h-t.cut,b={t,len,upright,tip:0,at:geo.mid(p),lean:Math.asin(Math.max(-1,Math.min(1,(p[5]-p[2])/len))),pose:p,vel:[0,0,0],time:s.time,held:s.time}
   if(upright){b.lean=tau/4;b.at=[t.x,t.y,m.terrainLevel(t.x,t.y)+t.cut+len/2];b.pose=treeAt(b,b.at)}
   aloft.set(t.key,b)
   if(tree?.key===t.key)tree=focus=null
   dirty=true
  }
  const b=aloft.get(t.key)
  return {kind:'tree',alive:()=>aloft.get(t.key)===b,at:()=>[...b.at],velocity:()=>[...b.vel],pull:()=>thrownGravity(b.vel[2]),
   push(d){b.vel=geo.add(b.vel,d);b.held=s.time}}
 }
 // The trunk about its middle, and where it would lie on the ground there.
 function treeAt(b,[x,y,z],lean=b.lean){
  const {t,len}=b,run=len*Math.cos(lean)/2,rise=len*Math.sin(lean)/2,u=Math.cos(t.angle),v=Math.sin(t.angle),pose=b.pose.slice()
  pose.splice(0,6,x-u*run,y-v*run,z-rise,x+u*run,y+v*run,z+rise)
  return pose
 }
 function treeStep(now){
  for(const [key,b] of aloft){
   const {t}=b,dt=Math.max(0,Math.min(.1,now-b.time));b.time=now;dirty=true
   if(fallen.get(key)!==t||t.stage>=3||guestHolds(t)){aloft.delete(key);continue}
   const n=Math.max(1,Math.ceil(dt*60)),h=dt/n
   for(let i=0;i<n&&dt;i++){
    b.vel[2]=Math.max(-40,b.vel[2]-thrownGravity(b.vel[2])*h)
    const to=b.at.map((v,k)=>v+b.vel[k]*h),wide=b.len*Math.cos(b.lean),level=z=>[-.35,0,.35].some(f=>m.torchSolid(to[0]+f*wide*Math.cos(t.angle),to[1]+f*wide*Math.sin(t.angle),z))
    if(level(b.at[2]+.1)){to[0]=b.at[0];to[1]=b.at[1];b.vel[0]*=-.25;b.vel[1]*=-.25}
    b.at=to
   }
   const run=b.len*Math.cos(b.lean)/2,at={...t,x:b.at[0]-run*Math.cos(t.angle),y:b.at[1]-run*Math.sin(t.angle),pose:null,rev:-1}
   const spot=[at.x,at.y].map(v=>Math.round(v*50)).join()+'/'+m.worldRevision()
   if(b.spot!==spot){b.spot=spot;b.rest=trunkPose(at).slice()}
   const rest=b.rest,lean=Math.asin(Math.max(-1,Math.min(1,(rest[5]-rest[2])/b.len))),holding=now-b.held<.3
   let floor=(rest[2]+rest[5])/2
   if(b.upright){
    // It hangs as it stood. Let go, it comes down on its foot and topples
    // about it, slowly at first, like any tall thing.
    if(holding){b.tip=0;b.lean+=(tau/4-b.lean)*(1-Math.exp(-3*dt))}
    else{
     const was=Math.cos(b.lean);b.tip=Math.max(.35,b.tip)+1.5*gravityHere()/b.len*was*dt;b.lean=Math.max(lean,b.lean-b.tip*dt)
     if(b.stood){const go=b.len*(Math.cos(b.lean)-was)/2;b.at[0]+=go*Math.cos(t.angle);b.at[1]+=go*Math.sin(t.angle)}
    }
    floor=Math.max(floor,m.terrainLevel(at.x,at.y)+t.r+b.len*Math.sin(b.lean)/2)
   }else b.lean+=(lean-b.lean)*(1-Math.exp(-3*dt))
   const touch=b.at[2]<=floor,down=touch&&(!b.upright||holding||b.lean<=lean+.01)
   b.stood=touch&&!holding
   if(touch&&!down){b.at[2]=floor;b.vel=[b.vel[0]*Math.exp(-6*dt),b.vel[1]*Math.exp(-6*dt),Math.max(0,b.vel[2])]}
   if(down){b.at[2]=floor;if(!holding)b.lean=lean}
   b.pose=treeAt(b,b.at)
   if(!down)continue
   const blow=Math.max(-b.vel[2],holding?0:b.tip*b.len/3)
   b.vel=[b.vel[0]*.5,b.vel[1]*.5,Math.max(0,b.vel[2])]
   if(blow>2.5&&audio)trailSound('timber',1.1,Math.hypot(b.at[0]-alpine.local(s)[0],b.at[1]-alpine.local(s)[1])*.5)
   const free=!treeProblem(at,rest,b.pose,0)
   if(free)b.good=at
   // A beam that still holds it gets to lift it off again.
   if(holding)continue
   aloft.delete(key)
   if(!b.good||!layTree(t,b.good))notify('No room · Tree left where it was')
  }
 }
 function haulKey(k){
  if(['KeyF','Enter','place','join'].includes(k)){
   if(s.time-haul.start>=.25)dropTree()
  }else if(k==='Backspace'||k==='Escape'||k==='cancel'){
   flingTree()
  }else if(k==='KeyX'||k==='turn'||k==='shape'){
   // Right side, straight ahead, left side.
   haul.to=haul.to>.1?0:haul.to>-.1?-tau/4:tau/4
  }else if(['BracketLeft','BracketRight','ArrowLeft','ArrowRight','left','right'].includes(k)){
   haul.to=Math.max(-tau/4,Math.min(tau/4,haul.to+(/left/i.test(k)?-1:1)*tau/24))
  }else return ['KeyG','KeyB','KeyC','Slash','ArrowUp','ArrowDown'].includes(k)
  return true
 }
 // Timber that is close enough lies in both hands. Further away it is a plan.
 function timberHold(){
  const p=axeOut()&&eligible()&&carrying()&&preview?.pose
  if(!p)return
  const [x,y]=alpine.local(s),z=(s.feet??c[21])+(s.jump||0)+1.25-(s.crouch||0)
  const v=geo.span(p),f=sat(geo.dot(geo.sub([x,y,z],p),v)/(geo.dot(v,v)||1)),at=geo.at(p,f)
  const near=smooth(1.35,.95,Math.hypot(at[0]-x,at[1]-y,at[2]-z)-p[6])
  if(!near)return
  const across=Math.abs(v[0]*Math.cos(s.yaw)-v[1]*Math.sin(s.yaw))/(Math.hypot(...v)||1)
  return [...at,across>.6?3:2,2*p[6],0,near]
 }
 // The wood in the player's arms, for friends: which pieces of the world it
 // is, and how they lie ahead of the feet. A plan for a new piece stays private.
 function inHands(yaw){
  const b=carrying()
  if(!haul?.shown&&!(axeOut()&&preview?.pose&&b&&(b===goods.beam||lifted(b.source)))&&!timberHold())return
  const z=(s.feet??c[21])+(s.jump||0),[x,y]=alpine.local(s),sin=Math.sin(yaw),cos=Math.cos(yaw)
  const poses=haul?[haul.shown]:preview.poses||[preview.pose]
  if(poses.length>12)return
  const own=haul?[haul.t]:!b.source||b.copy?[]:b.group&&!b.single?[...b.group]:[b.source]
  const turn=(u,v)=>[u*sin+v*cos,u*cos-v*sin]
  const rows=poses.map(p=>{
   const q=Array.from({length:16},(_,i)=>p[i]??0)
   ;[q[0],q[1]]=turn(q[0]-x,q[1]-y);[q[3],q[4]]=turn(q[3]-x,q[4]-y);[q[9],q[10]]=turn(q[9],q[10])
   q[2]-=z;q[5]-=z;q[14]=0
   if(q[8]===4)q[15]=-1
   return q.map(v=>Math.round(v*1000)/1000)
  })
  if(rows.some(q=>q.some((v,i)=>!Number.isFinite(v)||i<6&&Math.abs(v)>60)))return
  return [own.filter(t=>t?.ids).slice(0,12).map(t=>[t.ids[0],t.ids[1]]),rows]
 }
 // What friends hold is drawn in their arms, and not where they took it from.
 let taken=new Set(),shared=false
 const guestHolds=t=>taken.size>0&&!!t.ids&&taken.has(t.ids[0]+':'+t.ids[1])
 function guestWood(draw){
  const before=shared
  taken=new Set();shared=false
  if(typeof peers==='undefined'||!joined||(s.body||0)!==(globalThis.groundId||0))return()=>{if(before)dirty=true}
  const list=[]
  for(const peer of peers.values()){
   const load=peer.a[26]
   if(!load||peer.a[0]||peer.a[5]!==2)continue
   shared=true
   for(const [a,b] of load[0])taken.add(a+':'+b)
   list.push([peer,load[1]])
  }
  if(before||shared)dirty=true
  return()=>{
   for(const [peer,rows] of list){
    const way=crewMotion.pose(peer),[x,y]=alpine.local(way),z=m.elevation(x,y)+way.h+way.lift
    if(Math.hypot(x-alpine.local(s)[0],y-alpine.local(s)[1])>woodRange)continue
    const sin=Math.sin(way.yaw),cos=Math.cos(way.yaw),turn=(f,r)=>[f*sin+r*cos,f*cos-r*sin]
    for(const row of rows){
     const q=row.slice()
     ;[q[0],q[1]]=turn(q[0],q[1]);[q[3],q[4]]=turn(q[3],q[4]);[q[9],q[10]]=turn(q[9],q[10])
     q[0]+=x;q[3]+=x;q[1]+=y;q[4]+=y;q[2]+=z;q[5]+=z
     draw(q)
    }
   }
  }
 }
 // Both arms reach the bark. The same grip carries shopping and boxes.
 function haulHands(){
  if(!hands||hands.buffer!==m.memory.buffer)return
  const load=haul?.grip?[...haul.grip,3,.4,.1,sat((s.time-haul.start)/.4)]:globalThis.fieldItems?.grip||timberHold()
  if(load){hands.set(load);hands.used=true}
  else if(hands.used){hands[3]=0;hands.used=false}
 }
 function axis(dir,len){return dir===16?[0,0]:[Math.cos(dir*tau/16)*len/2,-Math.sin(dir*tau/16)*len/2]}
 function nearestOn(p,x,y){
  const dx=p[3]-p[0],dy=p[4]-p[1]
  const t=Math.min(1,Math.max(0,((x-p[0])*dx+(y-p[1])*dy)/(dx*dx+dy*dy||1)))
  return [p[0]+dx*t,p[1]+dy*t,t]
 }
 // Project the sight ray onto the finite 3-D axis. For rays that hit
 // the bark, use entry depth instead of the (hidden) centre of the stem.
 // How far ahead wood can be set on the ground. Looking up, the same hand
 // also reaches the top of a tall wall or pillar, from close by or from
 // far enough back to see it.
 const floorReach=()=>s.wings?16:8
 const buildReach=()=>s.wings?16+8*lookUp():8+16*lookUp()
 const lookUp=()=>sat((-(s.tilt||0)-.12)/.45)
 const woodRange=280
 function sight(p,x,y,reach,assist){
  const pitch=s.tilt||0,cs=Math.cos(pitch)
  const u=Math.sin(s.yaw)*cs,v=Math.cos(s.yaw)*cs,w=-Math.sin(pitch)
  const a=p[0]-x,b=p[1]-y,h=p[2]-(c[21]+1.72+(s.jump||0)-(s.crouch||0))
  const dx=p[3]-p[0],dy=p[4]-p[1],dz=p[5]-p[2],l2=dx*dx+dy*dy+dz*dz
  const q=dx*u+dy*v+dz*w,k=a*u+b*v+h*w,r=a*dx+b*dy+h*dz
  const clamp=t=>Math.min(1,Math.max(0,t))
  const t=clamp((q*k-r)/Math.max(.0000001,l2-q*q))
  const dist=k+t*q
  if(dist<.1||dist>reach+.55)return
  const gap=Math.hypot(a+t*dx-u*dist,b+t*dy-v*dist,h+t*dz-w*dist)
  const over=gap-(p[12]?Math.hypot(p[6],p[12]):p[6])
  if(over>(assist??aiming.slack(dist)))return
  const enter=Math.max(0,dist-Math.sqrt(Math.max(0,p[6]*p[6]-gap*gap)/Math.max(.0001,1-q*q/l2)))
  const eye=c[21]+1.72+(s.jump||0)-(s.crouch||0)
  const precise=geo&&timberRayHit(geo,p[8]===3?p.slice(0,9):p,[x,y,eye],[u,v,w])
  if(!precise&&p[8]===4&&p[12]&&p[13]>=10)return
  const f=precise?.f??clamp((q*enter-r)/l2)
  const X=p[0]+dx*f,Y=p[1]+dy*f,d=Math.hypot(x-X,y-Y)
  if(d>reach)return
  return {X,Y,d,f,slide:t,point:precise?.point,aim:precise?.point||[x+dist*u,y+dist*v],score:precise?.depth??enter+.3+Math.max(0,gap-p[6])*22,
   cost:precise?aiming.cost(precise.depth):aiming.cost(enter,Math.max(.01,over))}
 }
 const foot=(a,b)=>m.footing?.(a,b,(s.feet??c[21])+2.05)??m.elevation(a,b)
 function supports(skip){
  return [...beams.values()].filter(t=>t.stage===3&&!skip?.has(t))
 }
 function supportLevel(x,y,width,nearby,wheel=false){
  let z=foot(x,y)
  if(wheel)z=wheelFoot(m,x,y,z)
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
  const wheel=src?.item?.key==='wheel'||supplies[kind-1]?.[0]==='wheel'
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
  const roll=orient?orient.roll:src?.rig||b.copy?0:src||kind>=6||kind===1?geo.grade(foot,X,Y,yaw-90,2)-(b.gradeY||0):0
  const args=[Math.round(X*1000),Math.round(Y*1000),0,yaw,pitch,roll]
  const poses=shop.move(shapes,origin,args)
  // The posts of a moved or copied house go back in as deep as they were.
  if(dynamics&&parts?.length>1)parts.forEach((t,i)=>{const d=dynamics.driven(t.pose);if(d)poses[i].sunk=Math.min(d,sink)})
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
     for(const j of [-p[6],0,p[6]])lift=Math.max(lift,supportLevel(x+j*p[9],y+j*p[10],.02,nearby,wheel)+dz-z-j*p[11]-(p.sunk||0))
    }else lift=Math.max(lift,supportLevel(x,y,p[6],nearby,wheel)+dz-z-(p.sunk||0))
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
  if(moving.pin)return unpin()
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
  if(!fine&&!adjust('KeyR'))return
  const poses=moving.single?[moving.pose]:shop.parts(moving.source).map(t=>t.pose)
  const [yaw,tilt,roll]=geo.levelAngles(poses,moving.pose,post,[Math.cos(s.yaw),-Math.sin(s.yaw),0])
  const previous=planBuild(fine.x,fine.y,moving,0,null,fine)
  Object.assign(fine,{yaw,tilt,roll,mode:'',support:null,post})
  const next=planBuild(fine.x,fine.y,moving,0,null,fine)
  // Pivot at the feet. Standing a log on end must not bury half of it.
  fine.base+=geo.bottom(previous.poses)-geo.bottom(next.poses)
  axisIndex=post?4:2
  resumeCarry(fine)
  notify((post?'On end':'Level')+' · Aim to move')
 }
 // Rebase the pull at the new pivot. The Adjust pin, any old magnetic
 // contact and the old cursor ray must all expire on the same frame.
 function resumeCarry(pin){
  const {yaw,tilt,roll,post}=pin
  moving.orient={yaw,tilt,roll,post}
  if(moving.lock)moving.lock={yaw,tilt,roll,base:pin.base+(pin.raise||0)/100}
  if(!moving.copy)startGrip(moving,pin)
  if(snapMode!=='Off')snapMode='Auto'
  fine=preview=buildCursor=postPair=null;drawer=''
 }
 function faceMe(centerOnly=false){
  if(!moving||moving.room||moving.project)return
  const b=moving,[x,y]=alpine.local(s)
  b.nudge=false
  const right=[Math.cos(s.yaw),-Math.sin(s.yaw),0],front=[-right[1],right[0],0]
  const origin=geo.mid(b.pose),p=preview
  const pin=fine||{x:p?.x??origin[0],y:p?.y??origin[1],base:p?.base??origin[2],
   yaw:p?.yaw||0,tilt:p?.pitch||0,roll:p?.roll||0,post:b.orient?.post}
  // Rotate the whole shape rigidly. Keep the roof pitch, plank roll and
  // upright posts. Centre its silhouette even when grabbed by an edge.
  const parts=b.single?[b.pose]:shop.parts(b.source).map(t=>t===b.source?b.pose:t.pose)
  const rotate=geo.rotation(pin.yaw,pin.tilt,pin.roll)
  let dir=rotate(geo.span(b.pose))
  if(Math.hypot(dir[0],dir[1])<.001){
   for(const q of parts){
    const span=rotate(geo.span(q))
    if(Math.hypot(span[0],span[1])>.001){dir=span;break}
   }
   if(Math.hypot(dir[0],dir[1])<.001&&b.pose[12])dir=rotate(b.pose.slice(9,12))
  }
  if(!centerOnly&&Math.hypot(dir[0],dir[1])>.001){
   const angle=Math.atan2(geo.dot(dir,front),geo.dot(dir,right))
   pin.yaw+=(angle-Math.round(angle/Math.PI)*Math.PI)*360/tau
  }
  const shapes=geo.transform(parts,origin,[0,0,0],geo.rotation(pin.yaw,pin.tilt,pin.roll))
  let left=Infinity,end=-Infinity
  for(const q of shapes){
   const offset=geo.dot(geo.mid(q),right),radius=geo.bounds(q).extent(right)
   left=Math.min(left,offset-radius);end=Math.max(end,offset+radius)
  }
  const depth=Math.max(1.1,Math.min(buildReach(),geo.dot([pin.x-x,pin.y-y,0],front)))
  pin.x=x+depth*front[0]-(left+end)*right[0]/2
  pin.y=y+depth*front[1]-(left+end)*right[1]/2
  if(centerOnly&&!b.lock)pin.base=c[21]+1.72+(s.jump||0)-(s.crouch||0)-Math.max(-4,Math.min(5,depth*Math.tan(s.tilt||0)))
  if(!b.lock)pin.base+=groundLift(planBuild(pin.x,pin.y,b,0,null,pin).poses)
  resumeCarry(pin)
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
 const woodObstruction='Wood in the way'
 function checkFootprint(plan,b,slide=false){
  const others=slide&&[...beams.values()].filter(t=>t.stage===3&&!lifted(t)&&Math.abs(t.pose[0]-plan.x)<24&&Math.abs(t.pose[1]-plan.y)<24)
  let high=0,low=0
  const floor=geo.bottom(plan.poses.some(p=>!p.sunk)?plan.poses.filter(p=>!p.sunk):plan.poses)
  for(const p of plan.poses){
   if(others&&others.some(t=>geo.touching(p,t.pose,-.045)))return woodObstruction
   const axis=geo.unit(geo.span(p))
   const height=p[12]?Math.abs(p[11])*p[6]+Math.abs(geo.cross(axis,p.slice(9,12))[2])*p[12]:p[6]*Math.hypot(axis[0],axis[1])
   if(Math.min(p[2],p[5])-height>floor+.05)continue
   const n=Math.ceil(Math.hypot(...geo.span(p))/.25)
   for(let j=0;j<=n;j++){
    const [x,y,z]=geo.at(p,j/n)
    const d=foot(x,y)-(z-height)-(p.sunk||0)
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
  if(audio)trailSound('joint',.73)
  notify('Four walls joined · '+countLabel()+' logs left')
  globalThis.lessons?.mark('square')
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
 // Cache the available shapes while the same board stays under the
 // crosshair. Always rebuild the actual cut on selection and confirmation.
 let wallMenu
 function wallChoices(t){
  if(!t||!t.placed||t.stage!==3||t.loose||t.stock||t.rig||t.board)return []
  if(wallMenu?.t===t&&wallMenu.pose===t.pose&&wallMenu.group===t.group&&wallMenu.size===beams.size)return wallMenu.choices
  const rows=shop.wallRows(t),choices=[]
  if(rows)for(const kind of ['door','window'])if(shop.opening(t,kind,0,0,rows))choices.push(kind)
  if(t.group&&shop.roof(t))choices.push('roof')
  wallMenu={t,pose:t.pose,group:t.group,size:beams.size,choices}
  return choices
 }
 // A shared build, read from the wood here or held as a plan for this world.
 // It stands on the highest ground under it, clear of the player, and turns
 // with the view, so the side its maker saw comes first.
 let plans
 const sharing=()=>plans??=geo&&shop&&typeof buildPlan==='function'?buildPlan(geo,address):null
 // The wood under the crosshair, or else the nearest build ahead.
 function readBuild(){
  if(!sharing())return {problem:'Not available here'}
  if(dynamics)dynamics.flush(true)
  let first=focus?.stage===3&&focus.placed?focus:null
  if(!first){
   const [x,y]=alpine.local(s),dx=Math.sin(s.yaw),dy=Math.cos(s.yaw)
   let best=30
   for(const t of beams.values()){
    if(t.stage!==3||!t.placed||t.loose||t.board||t.rig||!t.group)continue
    const [u,v]=geo.mid(t.pose),a=u-x,b=v-y,d=Math.hypot(a,b),ahead=a*dx+b*dy
    if(d>3&&ahead<d*.5)continue
    if(d<best){best=d;first=t}
   }
  }
  return first?plans.read(first,beams,shop.parts,s.yaw*360/tau,p=>dynamics?.driven(p)):{problem:'Stand in front of something you built'}
 }
 function holdBuild(data,name){
  if(!sharing()||!eligible())return 'Stand on the ground to place a build'
  if(carrying()||haul)return 'Put down what you hold first'
  const open=plans.open(data)
  if(open.problem)return open.problem
  trail.select(0)
  const first=open.list[0],{lo,hi}=open,poses=open.poses
  // Where wood comes near the ground, for finding out how level it is.
  const feet=[]
  for(const p of poses){
   const low=geo.bottom([p])
   if(low>.6)continue
   for(const f of [0,.5,1]){const [x,y]=geo.at(p,f);feet.push([x,y,low])}
  }
  const step=Math.ceil(feet.length/90)
  moving={source:first,group:first.group,pose:first.pose,project:{project:'build',data,name,open,poses,pose:poses[0],
   feet:feet.filter((_,i)=>!(i%step)),turn:0,raise:0,reach:Math.hypot(hi[0]-lo[0],hi[1]-lo[1])/2+4}}
  marked=fine=focus=tree=swing=null;drawer=''
  return ''
 }
 function planShared(x,y,b){
  const p=b.project,ahead=p.reach+Math.min(8,Math.max(0,1.7/Math.tan(Math.max(.2,s.tilt||0))-1.7))
  const X=Math.round((x+Math.sin(s.yaw)*ahead)*100)/100,Y=Math.round((y+Math.cos(s.yaw)*ahead)*100)/100
  const yaw=Math.round((s.yaw*360/tau+p.turn)*10)/10,key=[X,Y,yaw,p.raise,beams.size,forge.activityRevision].join()
  if(p.key===key)return p
  p.key=key
  const turn=geo.rotation(yaw,0,0),at=(u,v,z)=>geo.add([X,Y,z],turn([u,v,0]))
  let high=-Infinity,low=Infinity
  for(const [u,v,z] of p.feet){
   const [a,d]=at(u,v,0),h=foot(a,d)-z
   high=Math.max(high,h);low=Math.min(low,h)
  }
  const base=Math.round((high+p.raise)*1000)/1000,{lo,hi}=p.open
  p.poses=geo.transform(p.open.poses,[0,0,0],[X,Y,base],turn)
  for(const q of p.poses){q[8]=5;q[15]=0}
  p.pose=p.poses[0]
  p.footprint=[[lo[0],lo[1]],[hi[0],lo[1]],[hi[0],hi[1]],[lo[0],hi[1]]].map(([u,v])=>at(u,v,base+.04))
  Object.assign(p,{x:X,y:Y,yaw,base,hang:base-low,problem:''})
  // Compare only with wood whose middle can reach the build.
  const r=p.reach,close=[]
  for(const t of beams.values()){
   if(t.stage!==3||!t.pose)continue
   const at=geo.mid(t.pose),half=Math.hypot(...geo.span(t.pose))/2+t.pose[6]
   if(Math.hypot(at[0]-X,at[1]-Y)<r+half)close.push({pose:t.pose,at,half})
  }
  const meets=q=>{
   const at=geo.mid(q),half=Math.hypot(...geo.span(q))/2+q[6]
   return close.some(t=>Math.hypot(at[0]-t.at[0],at[1]-t.at[1],at[2]-t.at[2])<half+t.half&&geo.touching(q,t.pose,-.03))
  }
  if(close.length&&p.poses.some(meets))p.problem=woodObstruction
  else if(p.poses.some(q=>{const m0=geo.mid(q);return m0[2]>high+.6&&m.torchSolid(...m0)}))p.problem='Something is in the way'
  return p
 }
 let lastShared=null
 function sharedAction(action){
  const b=moving,p=b.project
  if(action==='cancel'||action==='Backspace'){moving=preview=null;drawer='';globalThis.builds?.put(p,false);return}
  if(['left','right','BracketLeft','BracketRight'].includes(action)){
   p.turn=(p.turn+(action.toLowerCase().endsWith('left')?-15:15))%360;return
  }
  if(action==='turn'){p.turn=(p.turn+90)%360;return}
  if(action==='up'||action==='down'){p.raise=Math.max(-3,Math.min(6,Math.round((p.raise+(action==='up'?.1:-.1))*10)/10));return}
  if(!['joinPlace','Enter','place','KeyX','KeyF'].includes(action))return
  planShared(...alpine.local(s),b)
  if(p.problem)return notify(p.problem)
  const {ops,heads,stroke}=plans.edits(p.data,{x:p.x,y:p.y,z:p.base,yaw:p.yaw}),joins=[]
  if(!forge.putAll(ops))return
  plans.bind(p.data,heads,shop,(ids,args)=>joins.push([crypto.randomUUID().replaceAll('-','').slice(0,16)+stroke,...ids,args,234]))
  if(joins.length)forge.putAll(joins)
  lastShared={stroke,world:scope(),ground:globalThis.groundId||0,name:p.name}
  moving=preview=tree=focus=null;drawer='';save();globalThis.worlds?.auto?.()
  if(audio)trailSound('joint',.73)
  notify(p.name+' placed · '+p.open.pieces+' pieces')
  globalThis.builds?.put(p,true)
 }
 const canTakeBack=()=>lastShared&&lastShared.world===scope()&&lastShared.ground===(globalThis.groundId||0)?lastShared:null
 function takeBack(){
  const last=canTakeBack()
  if(!last)return false
  lastShared=null
  const ok=forge.takeBack(last.stroke)
  notify(ok?last.name+' taken back':'Nothing left to take back')
  return ok
 }
 const projectNames={door:'Doorway',window:'Window',roof:'Roof'}
 function startProject(project,source=focus){
  if(!source||source.rig)return
  const opening=project==='door'||project==='window'
  if(!opening&&(!source.group||!source.built))return
  const design=opening?shop.opening(source,project):project==='roof'?shop.roof(source):null
  if(!design)return
  const [x,y]=geo.mid(source.pose)
  const plan={...design,project,x,y,snap:true,mode:project,offset:0}
  plan.pose=plan.poses[0]
  moving={source,group:source.group,pose:source.pose,project:plan}
  releaseAxe()
  marked=fine=focus=tree=swing=null;drawer='';preview=plan
  if(document.pointerLockElement===canvas)document.exitPointerLock?.()
 }
 function projectProblem(b){
  const t=b.source,p=b.project
  if(p.project==='build')return p.problem
  if(t.stage!==3||t.pose!==b.pose||t.group!==b.group||shop.lookup(t.ids)!==t)return 'Wood changed · Select again'
  const [x,y]=alpine.local(s)
  const [u,v]=p.sections?nearestOn(t.pose,x,y):[p.x,p.y]
  if(Math.hypot(u-x,v-y)>buildReach()-1)return 'Move closer'
  if(p.sections){
   if(p.sections.some(({u,pose,group})=>u.stage!==3||u.pose!==pose||u.group!==group))return 'Wall changed · Select again'
   if(p.blocked)return 'Wood in the opening · Slide the cut'
  }
  if(p.cost>supply())return 'Need '+p.cost+' logs'
  if(p.project==='mill')return shop.canMill(t)?undefined:'Detach the piece first'
 }
 function projectAction(action){
  const b=moving,p=b.project,t=b.source
  if(p.project==='build')return sharedAction(action)
  if(action==='cancel'||action==='Backspace'){
   moving=preview=null;drawer='';return
  }
  if(p.project==='mill')return millAction(action)
  if(action==='door'||action==='window'||action==='roof'){startProject(action,t);return}
  if(p.sections&&['left','right','center','up','down'].includes(action)){
   const rise=action==='up'?1:action==='down'?-1:0
   if(rise&&p.project!=='window')return
   const sign=geo.dot(p.along,[Math.cos(s.yaw),-Math.sin(s.yaw),0])>=0?1:-1
   const offset=rise?p.offset:action==='center'?0:Math.min(p.range,Math.max(-p.range,p.offset+(action==='left'?-10:10)*sign))
   const design=shop.opening(t,p.project,offset,p.lift+rise)
   if(design)Object.assign(p,design,{offset,pose:design.poses[0]})
   return
  }
  // A drag, axe swing or held trigger must never authorize removal.
  if(action!=='joinPlace'&&action!=='Enter')return
  const problem=projectProblem(b)
  if(problem)return notify(problem)
  const roof=p.project==='roof'
  if(!roof){
   const check=shop.opening(t,p.project,p.offset,p.lift)
   if(!check||check.blocked||check.payload.length!==p.payload.length||check.payload.some((v,i)=>p.payload[i]!==v))
    return notify('Wall changed · Select again')
  }
  const data=roof?[11,b.group.size,p.cost]:p.payload
  if(!forge.campEdit(...t.ids,data,234))return
  if(!roof&&p.sections.some(({u})=>u.stage!==4))return notify('Wall changed · Select again')
  if(roof){
   spend(p.cost);save()
   notify('Roof joined · '+p.cost+' logs')
  }else notify(projectNames[p.project]+' cut · '+p.poses.length+' pieces on this wall')
  globalThis.lessons?.mark(p.project)
  sound(720,.16,.067);moving=preview=tree=focus=null;drawer=''
 }
 let buildCamera=null
 // The mouse turns the player with wood in hand as it does with any tool, so
 // there is no edge of the screen to stop at. A right click frees the pointer
 // for the buttons and takes it back. Projects are chosen with those buttons and keep it free.
 const mouseLook=()=>document.pointerLockElement===canvas
 let lookedWith=null
 // A menu takes the mouse for a moment. Take it back when the menu closes.
 document.addEventListener?.('pointerlockchange',()=>{if(!mouseLook()&&(paused||panel))lookedWith=null})
 function followMouse(b){
  if(!b||paused||panel||pack.open){lookedWith=null;return}
  if(b.project&&b.project.project!=='build'){if(mouseLook())document.exitPointerLock?.();return}
  if(mouseLook()){
   lookedWith=b;buildCursor=null
   if(b.grip)b.grip.follow=true
  }else if(lookedWith!==b&&!pad.using&&globalThis.matchMedia?.('(hover:hover) and (pointer:fine)').matches){
   // Ask once for each piece. A pointer that was freed stays free.
   lookedWith=b
   try{canvas.requestPointerLock?.()?.catch(()=>{})}catch{}
  }
 }
 function buildPointer(u,v){
  if(postLock)return
  if(u!=null&&!lockPin.hidden&&Math.hypot((.5+u*innerHeight/innerWidth-parseFloat(lockPin.style.left)/innerWidth)*innerWidth,(.5-v-parseFloat(lockPin.style.top)/innerHeight)*innerHeight)<26)return
  buildCursor=u==null?null:{item:carrying(),u,v}
 }
 function carryRay(x,y,b){
  const camera=buildCamera,off=camera?.shoulder||[0,0,0]
  const cursor=!pad.using&&buildCursor?.item===b?buildCursor:null
  const eye=[x,y,c[21]+(camera?.h??1.72+(s.jump||0)-(s.crouch||0))],from=geo.add(eye,off)
  const tilt=s.tilt||0,si=Math.sin(s.yaw),co=Math.cos(s.yaw)
  const front=[si*Math.cos(tilt),co*Math.cos(tilt),-Math.sin(tilt)]
  const [right,up,look]=camera?.basis||[[co,-si,0],[si*Math.sin(tilt),co*Math.sin(tilt),Math.cos(tilt)],front]
  const ray=cursor?geo.unit(look.map((n,i)=>n+(camera?.fov||1.235)*(cursor.u*right[i]+cursor.v*up[i]))):look
  return {from,ray,cursor,eye,floor:c[21]}
 }
 function buildAim(x,y,b){
  const aim=carryRay(x,y,b),{from,ray,eye}=aim
  const reach=buildReach()
  let hit=null
  for(const t of beams.values()){
   if(t.stage!==3||t.board||lifted(t))continue
   const p=t.pose
   if(Math.abs(p[0]-x)>reach+22||Math.abs(p[1]-y)>reach+22)continue
   const h=timberRayHit(geo,p,from,ray)
   if(!h||hit&&hit.depth<=h.depth||Math.hypot(...geo.sub(h.point,eye))>reach+.3)continue
   hit={...h,t}
  }
  return {...aim,hit}
 }
 // Use the same surface for the contact preview and the recorded edit.
 // Assemblies keep their wall, corner and roof rules.
 function surfaceFit(b,aim,angles){
  if(!aim?.hit||b.source?.rig||b.source?.hinge)return
  const t=aim.hit.t,p=t.pose,face=timberFace(geo,p,aim.hit,aim.ray,b.grip?.face)
  if(b.grip)b.grip.face=face
  const shape=b.source?b.pose:geo.pattern(b.kind||0,b.len,b.r,b.bark)[0]
  const pin=angles||b.orient||{yaw:s.yaw*360/tau,tilt:vertical?90:0,roll:0}
  const turn=geo.rotation(pin.yaw,pin.tilt,pin.roll)
  const axis=geo.unit(turn(geo.span(shape)))
  const standing=Math.abs(axis[2])>.99999
  let plan,joint=face.point
  if(standing||face.post){
   if(!face.upper&&!standing&&Math.abs(axis[2])>.01)return
   if(!face.post&&(!face.upper||Math.abs(geo.unit(geo.span(p))[2])>.01))return
   if(face.cap&&!face.upper)return
   // Carry the chosen orientation into the post frame, even when the
   // original post was placed upside down. A side rail runs tangent to it.
   const up=face.post?geo.unit(geo.scale(geo.span(p),Math.sign(p[5]-p[2]))):[0,0,1]
   const n=face.normal
   let pose=pin
   if(!standing&&!face.cap){
    const [yaw,tilt,roll]=geo.orient(shape,geo.unit(geo.cross(up,n)),up,[shape])
    pose={yaw,tilt,roll}
   }else if(up[2]<.999999){
    // Shortest rotation from world up to post up preserves the hand's roll.
    const k=[-up[1],up[0],0]
    const [yaw,tilt,roll]=geo.angles(v=>{
     const a=turn(v),b=geo.cross(k,a)
     return geo.add(geo.add(a,b),geo.scale(geo.cross(k,b),1/(1+up[2])))
    })
    pose={yaw,tilt,roll}
   }
   const rotate=geo.rotation(pose.yaw,pose.tilt,pose.roll)
   const box=geo.bounds(geo.transform([shape],[0,0,0],[0,0,0],rotate)[0])
   const offset=b.kind===2?0:box.extent(up)
   let center=joint
   if(!face.upper){
    const foot=geo.at(p,p[5]>p[2]?0:1)
    const anchor=standing?geo.add(foot,geo.sub(joint,face.center)):joint
    center=geo.add(anchor,geo.scale(n,box.extent(n)))
   }
   if(standing||face.upper)center=geo.add(center,geo.scale(up,offset))
   const place=([x,y,base])=>planBuild(x,y,b,0,p,{...pose,base})
   plan=place(center)
   if(!face.upper){
    const lift=groundLift(plan.poses,true)
    if(lift>-.16)plan=place(geo.add(center,geo.scale(up,lift/up[2])))
    if(groundLift(plan.poses)>.02)return
   }
   if(!geo.touching(plan.pose,p,.004))return
  }else{
   if(face.cap||face.f<.085||face.f>.915||Math.abs(axis[2])>.01||Math.abs(geo.unit(geo.span(p))[2])>.01)return
   if(t.group&&!aim.cursor&&b.copy||(!face.upper&&face.normal[2]<-.5))return
   const fit=timberSnap(geo,p,face.f,b,face.upper?'Stack':'Side',false,aim.from,face.normal,face.upper&&courseRise(t))
   if(!fit)return
   const [X,Y,base]=fit.center
   plan=planBuild(X,Y,b,0,p,{yaw:fit.yaw,tilt:fit.pitch,roll:fit.roll,base})
   joint=fit.joint
  }
  if(snapMode==='Auto'){
   plan.snap=true
   for(const q of plan.poses||[plan.pose])q[15]=1
  }
  return {...plan,face,joint,seat:p,support:t,mode:face.upper?'Top face':'Side face'}
 }
 // The plane through the two posts is tilted. With unequal leans its
 // direction also changes with height, so refine near the cursor.
 function openingDepth(p,q,z,step,{from,ray}){
  let depth
  for(let pass=0;pass<3;pass++){
   const a=geo.postAt(p,z),b=geo.postAt(q,z)
   const normal=geo.unit(geo.cross(step,geo.sub(b,a)))
   const den=geo.dot(ray,normal)
   if(Math.abs(den)<=.12)return
   depth=geo.dot(geo.sub(a,from),normal)/den
   const next=from[2]+ray[2]*depth
   if(Math.abs(next-z)<.0001)break
   z=next
  }
  return depth
 }
 function wallOpening(b,plan){
  if(!shop||b.single||!plan.poses||b.room||b.project||fine||snapMode!=='Auto'||b.nudge&&!b.pin)return
  const fresh=!b.source&&b.kind===shop.wallKind
  if(!fresh&&!b.group)return
  const panel=fresh?shop.wallPanel(null,b.bark):shop.wallPanel(b.source)
  if(!panel)return
  const [x,y]=alpine.local(s),center=geo.mid(plan.poses[0]),base=geo.bottom(plan.poses)
  const axis=geo.unit(geo.span(plan.poses[0]))
  if(Math.abs(axis[2])>.45)return
  const posts=supports(b.group).filter(t=>shop.isPost(t)&&Math.hypot(t.pose[0]-center[0],t.pose[1]-center[1])<panel.length*.7+2)
  let best
  for(let i=0;i<posts.length;i++)for(let j=i+1;j<posts.length;j++){
   let a=posts[i],d=posts[j]
   if(b.pin&&b.pin.post!==a&&b.pin.post!==d)continue
   const sill=Math.max(...[a,d].map(t=>Math.min(t.pose[2],t.pose[5])))
   const ceiling=Math.min(...[a,d].map(t=>Math.max(t.pose[2],t.pose[5])))
   if(ceiling<=sill)continue
   const A=geo.postAt(a.pose,sill),B=geo.postAt(d.pose,sill)
   const dx=B[0]-A[0],dy=B[1]-A[1],width=Math.hypot(dx,dy)
   const alignment=(dx*axis[0]+dy*axis[1])/width
   if(!(Math.abs(alignment)>.82))continue
   const u=(A[0]+B[0])/2,v=(A[1]+B[1])/2
   if(Math.hypot(u-x,v-y)>(s.wings?13:7)+16*lookUp())continue
   const distance=Math.hypot(u-center[0],v-center[1])
   const stay=b.bay?.includes(a)&&b.bay.includes(d)
   if(distance>Math.min(2.3,.58+.22*width)+(stay?.35:0))continue
   // A tall wall carried past a post often hovers above its foot.
   // Seat it on the shared sill without overriding an explicit height.
   const headroom=Math.max(0,ceiling-sill-(panel.hi-panel.lo))
   const catchHeight=Math.min(1.35,.52+.28*(panel.hi-panel.lo))+(stay?.2:0)
   // A copied assembly may already have snapped onto the top course
   // before we inspect the opening. Prefer the gap under the reticle.
   let through=false
   if((b.copy||fresh)&&!b.lock&&headroom<.65){
    const pick=carryRay(x,y,b),step=geo.courseStep(geo.unit(geo.sub(B,A)),[a.pose,d.pose])
    const depth=openingDepth(a.pose,d.pose,(sill+ceiling)/2,step,pick)
    if(depth>0){
     const point=geo.add(pick.from,geo.scale(pick.ray,depth))
     const middle=geo.add([u,v,sill],geo.scale(step,(point[2]-sill)/step[2]))
     through=point[2]>=sill-.12&&point[2]<=ceiling&&Math.hypot(...geo.sub(point,middle))<width*.43
    }
   }
   if(!through&&(base<sill-catchHeight||base>ceiling+.05))continue
   const seat=!b.lock&&(through||Math.abs(base-sill)<.65||headroom<.65&&Math.abs(base-sill)<catchHeight)
   const level=Math.round(1000*(seat?sill:base))
   const score=distance+(1-Math.abs(alignment))*width+Math.abs(width-a.pose[6]-d.pose[6]-panel.length)+Math.abs(level/1000-base)*.3-(stay?.22:0)
   if(best&&best.score<=score)continue
   if(alignment*geo.dot(geo.span(b.source?.pose||panel.list[0].pose),geo.span(panel.list[0].pose))<0)[a,d]=[d,a]
   const fit=shop.wallFit(panel,a,d,level/1000)
   if(!fit)continue
   const poses=fit.poses,ordered=poses.slice().sort((p,q)=>p[2]-q[2])
   if(groundLift(poses)>.045)continue
   const rail=ordered[0],high=ordered.at(-1),span=Math.hypot(...geo.span(rail))
   for(const p of poses){p[8]=5;p[15]=1}
   const data=[23,...a.ids,...d.ids,level,poses.length,...(fresh?[2,b.bark]:[+b.copy])]
   if(fit.tilted)data[7]+=3
   best={...plan,wallFit:true,score,problem:null,poses,pose:poses[0],snap:true,mode:'Fit wall',posts:[a,d],
    seat:a.pose,support:a,joint:geo.at(high,0),second:geo.at(high,1),fit:span,
    bay:[geo.at(rail,0),geo.at(rail,1),geo.at(high,1),geo.at(high,0)],edit:[...(fresh?[0,0]:b.source.ids),data,234]}
  }
  b.bay=best?.posts
  return best
 }
 // A vertical choice belongs to one contact, never to the wood in the
 // backpack. Losing the target releases it. Adjust and Nudge keep their
 // own arrow controls. Post joints use the same choice in betweenPosts.
 // A lock lives only in the carry preview. Refit against both live posts
 // on each step and on confirmation using the ordinary journal operation.
 let courseChoice=null,postLock=null,postOffer=null,hoverPosts=null
 const openings=[]
 const lockable=p=>p?.posts&&p.second&&!p.short&&!p.problem
 const samePosts=(a,b)=>a&&b&&a.every(t=>b.includes(t))
 const lockPlan=()=>lockable(preview)?preview:postOffer?.item===carrying()?postOffer.plan:null
 const canLock=()=>!!(carrying()&&!fine&&!carrying().pin&&lockPlan())
 // A visible opening is an invitation to snap. Aiming a carried piece
 // through its plane is optional. The same fit and journal rules apply.
 function offerPosts(x,y,b,plan,aim){
  const hover=hoverPosts
  postOffer=null
  if(b.pin||fine||b.room||b.project||b.board||vertical||b.kind>1||plan.rack||!shop||b.source?.group&&!b.single||snapMode!=='Auto')return plan
  // Manual targets are independent of the carried angle and height lock.
  // A nudged or locked rail can still be deliberately attached with R3.
  aim??=carryRay(x,y,b)
  const shape=b.pose||geo.pattern(b.kind||0,b.len,b.r,b.bark)[0]
  const near=supports().filter(t=>t!==b.source&&Math.abs(t.pose[0]-x)<26&&Math.abs(t.pose[1]-y)<26)
  const fit=betweenPosts(x,y,b,null,shape,near,null,aim)
  if(!lockable(fit))return plan
  postOffer={item:b,plan:fit}
  if(hover&&!samePosts(hover,fit.posts))hoverPosts=null
  return samePosts(hover,fit.posts)?fit:plan
 }
 function cycleSnap(direction=1){
  if(!carrying()||fine||postLock)return false
  const choices=openings.filter(lockable).sort((a,b)=>a.rank-b.rank)
  if(!choices.length)return false
  const i=choices.findIndex(t=>samePosts(hoverPosts||preview?.posts,t.posts))
  hoverPosts=choices[(i<0?0:(i+direction+choices.length)%choices.length)].posts
  preview=planBeam(...alpine.local(s),carrying())
  return true
 }
 function togglePosts(selected=null){
  hoverPosts=null
  if(postLock){postLock=null;preview=planBeam(...alpine.local(s),carrying());return true}
  if(!canLock())return false
  const item=carrying(),plan=selected||lockPlan()
  const panel=plan.wallFit&&shop.wallPanel(item.source||null,item.source?undefined:item.bark)
  postLock={item,plan,panel,original:plan.posts.map(t=>t.pose),mm:plan.cutToFit?Math.round(plan.base*1000):plan.edit[2][5]}
  const fitted=fitLocked(...alpine.local(s),postLock.mm)
  if(!fitted){postLock=postOffer=null;return false}
  preview=fitted;postOffer=null
  courseChoice=null;drawer='';sound(1080,.105,.045)
  return true
 }
 function fitLocked(x,y,mm){
  const {item:b,plan,panel,original}=postLock
  const [a,d]=plan.posts
  if(plan.posts.some((t,i)=>shop.lookup(t.ids)!==t||t.pose!==original[i])||
     Math.hypot(plan.x-x,plan.y-y)>(s.wings?13:7)+16*lookUp())return
  const level=mm/1000,edit=plan.edit.slice()
  edit[2]=plan.edit[2].slice()
  if(!plan.cutToFit)edit[2][5]=mm
  let joint,second,poses
  if(plan.wallFit){
   const fit=shop.wallFit(panel,a,d,level)
   if(!fit)return
   poses=fit.poses
   const high=poses.reduce((p,q)=>p[2]>q[2]?p:q)
   joint=geo.at(high,0);second=geo.at(high,1)
  }else{
   const raw=b.pose||geo.pattern(b.kind||0,b.len,b.r,b.bark)[0]
   if(plan.cutToFit&&raw[12])raw[12]=raw[6]
   const fit=shop.postFit(a,d,level,b.copy?null:b.source,raw)
   if(fit&&plan.cutToFit&&!plan.short)fit.short=false
   if(!fit||fit.short||!plan.cutToFit&&!!fit.over!==!!plan.over)return
   if(plan.cutToFit){
    const board=boardPlan(b,plan.posts,level,fit)
    return groundLift(board.poses)>.045?undefined:{...board,course:null,mode:'Posts locked'}
   }
   poses=[fit.rail];joint=fit.first;second=fit.last
  }
  if(groundLift(poses)>.045)return
  for(const p of poses){p[8]=5;p[15]=1}
  return {...plan,course:null,mode:'Posts locked',joint,second,poses,pose:poses[0],base:level,edit}
 }
 function slidePosts(direction,small=false){
  const [x,y]=alpine.local(s),from=postLock.mm
  // Stop flush at the first obstruction, including fractional last steps.
  let low=0,high=small?10:100,plan
  while(low<high){
   const step=Math.ceil((low+high)/2)
   const fit=fitLocked(x,y,from+direction*step)
   if(fit){low=step;plan=fit}else high=step-1
  }
  if(plan){preview=plan;postLock.mm=from+direction*low}
  return true
 }
 function freeGrip(){
  return moving?.grip&&!moving.nudge&&!moving.lock&&!moving.pin&&!moving.project&&!moving.room&&!moving.group&&!moving.board&&!postLock&&!fine
 }
 function centerGrip(){
  if(!freeGrip())return false
  courseChoice=hoverPosts=null
  faceMe(true)
  notify('Holding the middle')
  return true
 }
 function changeCourse(direction){
  if(postLock)return slidePosts(direction)
  const item=carrying(),rail=preview?.course
  if(!item||!rail||fine||item.lock||item.nudge)return false
  courseChoice={item,rail,direction,pair:preview.posts||courseChoice?.pair}
  preview=planBeam(...alpine.local(s),item)
  return true
 }
 function coursePlan(b,plan){
  if(fine||b.nudge||b.lock||b.room||b.project||b.board||vertical||b.kind>1||
     b.group&&!b.single||b.source?.hinge||b.source?.rig||!['Auto','Stack'].includes(snapMode))return plan
  const rail=plan.course||(!plan.posts&&plan.snap&&plan.support)
  if(!rail||rail.stage!==3||rail.board||!rail.pose||rail.hinge||
     Math.abs(geo.unit(geo.span(rail.pose))[2])>.25||Math.abs(geo.unit(geo.span(plan.pose))[2])>.25)return plan
  plan.course=rail
  if(!courseChoice||courseChoice.item!==b||courseChoice.rail!==rail||plan.posts)return plan
  const p=rail.placed?rail.pose:shop.pose(rail),v=geo.span(p)
  const f=sat(geo.dot(geo.sub(geo.mid(plan.pose),p),v)/geo.dot(v,v))
  const mode=courseChoice.direction>0?'Stack':'Below'
  const fit=timberSnap(geo,p,f,b,mode,false,alpine.local(s),undefined,courseRise(rail))
  if(!fit)return plan
  const [X,Y,base]=fit.center
  const result=planBuild(X,Y,b,0,p,{yaw:fit.yaw,tilt:fit.pitch,roll:fit.roll,base})
  if(courseChoice.pair)result.problem='No room between posts'
  if(groundLift(result.poses)>.02)result.problem='Ground in the way · ↑ Above'
  return {...result,mode,course:rail,seat:p,support:rail,joint:fit.joint,slide:fit.slide}
 }
 // Auto-snap a single lifted round log into a yard rack. Keep both
 // its address and its measured diameter instead of cashing it into stock.
 // A withdrawal begins inside the rack. Require a fresh approach before
 // automatic storage so the player can walk away with the same piece.
 let rackApproach
 function carryPose(x,y,b){
  const r=b.source?.r||b.r,len=b.source?b.source.cm/100:b.len
  const a=Math.sin(s.yaw),d=Math.cos(s.yaw),z=c[21]+(s.jump||0)+1.05
  return [x+.93*a-d*len/2,y+.93*d+a*len/2,z,x+.93*a+d*len/2,y+.93*d-a*len/2,z,r]
 }
 function throwableBeam(){
  const b=!haul&&carrying()
  return dynamics&&b&&!scope()&&axeOut()&&eligible()&&!b.kind&&!b.copy&&!b.project&&!b.board&&
    !b.group&&!b.pin&&!b.lock&&!b.room&&!fine&&(!b.source||b.source.placed&&!b.source.rig&&
      !b.source.group&&!b.source.board&&!b.source.stock)&&b
 }
 // Commit the same loose beam edit as placing by hand, then give its
 // existing rigid body the release velocity. No second log or inventory.
 function throwTimber(velocity){
  const b=throwableBeam()
  if(!b)return false
  const [x,y]=alpine.local(s)
  const [u,v,z]=geo.mid(carryPose(x,y,b))
  const pin={base:z,yaw:Math.round(s.yaw*360/tau),tilt:0,roll:0}
  const plan=planBuild(u,v,b,0,false,pin)
  const token=crypto.randomUUID().replaceAll('-','')
  if(!forge.campEdit(...plan.edit,token))return false
  const placed=shop.lookup(b.source?.ids||address(token))
  if(!placed)return false
  if(!moving)delete goods.beam
  moving=fine=preview=focus=tree=lastSnap=marked=craftGrip=null;drawer=''
  dynamics.launch(placed,velocity)
  save()
  return true
 }
 // How fast the hand is moving: the player's own speed plus the sweep of the
 // view, over the last tenth of a second. The trace stops when the player
 // leaves, so a thing let go by boarding still gets the speed before it.
 const trace=[]
 function traceHand(){
  const last=trace.at(-1)
  if(last&&s.time===last.t)return
  if(last&&(s.time<last.t||s.time-last.t>.3||last.actor!==s))trace.length=0
  trace.push({t:s.time,actor:s,yaw:s.yaw,tilt:s.tilt||0,v:[s.east||0,s.north||0,(s.jv||0)]})
  while(trace.length>2&&s.time-trace[0].t>.12)trace.shift()
 }
 function handVelocity(reach=1,mass=1){
  const a=trace[0],b=trace.at(-1)
  if(!b)return [0,0,0]
  const dt=b.t-a.t,limit=v=>Math.max(-7,Math.min(7,v))
  const turn=dt?limit(wrap(b.yaw-a.yaw)/dt):0,nod=dt?limit((b.tilt-a.tilt)/dt):0
  const sin=Math.sin(b.yaw),cos=Math.cos(b.yaw),level=Math.cos(b.tilt),drop=Math.sin(b.tilt)
  // Arms swing a heavy load slower than a light one.
  const arm=Math.min(3,reach)/(1+mass/900)
  const side=arm*turn*level,push=-arm*nod*drop
  const v=[b.v[0]+side*cos+push*sin,b.v[1]-side*sin+push*cos,b.v[2]-arm*nod*level]
  const speed=Math.hypot(v[0],v[1])
  // A thing on the move leaves the hand in an arc, not along the ground.
  if(speed>.6)v[2]+=Math.min(2.2,speed*.4)
  const total=Math.hypot(...v)
  return total>19?v.map(n=>n*19/total):v
 }
 // The piece in hand and the spot where the player last saw it.
 let grip=null
 // A copied group, a kit or a house plan is only a plan until it is placed.
 // Everything else in the hand is a real piece of wood.
 function solidGrip(b=carrying()){
  if(!b||b.project||b.room)return false
  if(b.copy)return !(b.group&&!b.single)&&supply()>=b.cost
  return !!b.source||!(b.cost>1)&&!(b.kind>2)
 }
 // Wood in the way, or ground above the bottom of the piece.
 function blockedAt(poses,b){
  const own=b.copy?null:b.source&&(b.single?[b.source]:shop.parts(b.source))
  for(const t of beams.values()){
   if(t.stage!==3||own?.includes(t)||Math.abs(t.pose[0]-poses[0][0])>45||Math.abs(t.pose[1]-poses[0][1])>45)continue
   if(poses.some(p=>geo.touching(p,t.pose,-.03)))return true
  }
  return poses.some(p=>[.05,.5,.95].some(f=>m.torchSolid(...geo.at(p,f))))
 }
 function releasePlans(b,held){
  const {plan,x,y}=held,list=[],shape=b.source?b.pose:geo.pattern(b.kind||0,b.len,b.r,b.bark)[0]
  const add=(X,Y,base,yaw,tilt,roll)=>{
   if([X,Y,base,yaw,tilt,roll].every(Number.isFinite))list.push(planBuild(X,Y,b,0,false,{base,yaw,tilt,roll}))
  }
  if(plan&&!plan.board){
   if(b.group&&!b.single)for(const up of [0,.15,.4,.8])add(plan.x,plan.y,plan.base+up,plan.yaw,plan.pitch,plan.roll)
   else{
    const p=plan.pose
    const [line,,normal]=geo.bounds(p).axes
    const angles=geo.orient(shape,line,normal,[shape]),[u,v,z]=geo.mid(p)
    const out=plan.driven?geo.scale(plan.driven.axis,plan.driven.sink):[0,0,0]
    for(const up of [0,.15,.4])add(u+out[0],v+out[1],z+out[2]+up,...angles)
   }
  }
  if(!b.group||b.single){
   const [u,v,z]=geo.mid(carryPose(x,y,b)),angles=geo.orient(shape,[Math.cos(s.yaw),-Math.sin(s.yaw),0],[0,0,1],[shape])
   for(const up of [0,.6,1.2])add(u,v,z+up,...angles)
  }
  return list
 }
 // Let go without placing. The piece leaves from where it was shown, at the
 // speed of the hand, and never goes back to where it was picked up.
 function letGo(){
  const b=carrying(),held=grip
  if(!geo||!shop||haul||!solidGrip(b)||held?.item!==b||held.world!==scope()||held.ground!==(globalThis.groundId||0))return false
  if(b.source&&(b.source.stage!==3||b.source.group!==b.group))return false
  const done=()=>{
   if(!moving)delete goods.beam
   moving=fine=preview=focus=tree=lastSnap=marked=craftGrip=postLock=buildCursor=grip=null;drawer='';save()
   return true
  }
  // Not lifted yet. Leave it, with its joints.
  if(b.source&&!b.copy&&held.plan){
   const parts=b.group&&!b.single?shop.parts(b.source):[b.source],to=held.plan.poses||[held.plan.pose]
   if(parts.length===to.length&&parts.every((t,i)=>[0,1,2,3,4,5].every(j=>Math.abs(t.pose[j]-to[i][j])<.06))){notify('Left in place');return done()}
  }
  const plain=held.plan?.board||b.board||b.source?.rig||b.source?.board
  const next=plain?!held.plan?.problem&&held.plan:releasePlans(b,held).find(p=>!blockedAt(p.poses,b)&&groundLift(p.poses)<.05)
  if(!next)return false
  const copy=b.copy,token=crypto.randomUUID().replaceAll('-','')
  if(!forge.campEdit(...next.edit,token))return false
  if(copy)spend(b.cost)
  const placed=plain?null:shop.lookup(!copy&&b.source?.ids||address(token))
  if(placed&&dynamics){
   const mass=shop.parts(placed).reduce((a,{pose:p})=>a+woodDensity*Math.hypot(...geo.span(p))*p[6]*(p[12]?4*p[12]:Math.PI*p[6]),0)
   const [u,v]=geo.mid(placed.pose),speed=handVelocity(Math.hypot(u-held.x,v-held.y),mass)
   if(Math.hypot(...speed)>.6)dynamics.launch(placed,()=>speed)
   else dynamics.wake(placed)
  }
  if(audio)trailSound('plank',.6)
  notify('Let go')
  return done()
 }
 function storeTimber(next,from){
  const token=crypto.randomUUID().replaceAll('-','')
  if(!forge.campEdit(...next.rack.root.ids,next.args,234,token))return
  const log=transfers.get(token)
  if(!log){notify('No room · Check clearance at both ends');return}
  if(!moving)delete goods.beam
  if(!scope())transfers.delete(token)
  moving=fine=preview=focus=tree=lastSnap=rackApproach=null;drawer='';save()
  rackFlight={log,pose:log.pose,from,start:s.time,duration:.58}
  sound(260+next.rack.loads.length*9,.14,.07)
  notify('Racked · '+(log.cm/100).toFixed(2)+' m · '+(next.rack.loads.length+1)+' / '+next.rack.capacity)
 }
 function rackDrop(x,y,b,contact=false){
  const src=b.source
  if(snapMode!=='Auto'||b.kind||b.copy||b.nudge||b.board||b.room||b.project||b.lock||fine||b.group||b.pin||
     src&&(src.rack||src.rig||src.item||src.stock||src.board||src.loose||b.pose[12])||!src&&scope())return
  let best=Infinity,found
  for(const root of beams.values()){
   if(root.rack?.[0]!==root||root.rack.length!==20||root.stage!==3||
      Math.hypot(x-root.pose[0],y-root.pose[1])>12)continue
   let hit
   if(contact){
    const p=root.pose,axis=geo.unit(geo.span(p)),side=p.slice(9,12),up=geo.cross(axis,side)
    const d=geo.sub([x,y,c[21]+(s.jump||0)+.92],geo.mid(p))
    const h=geo.dot(d,up)
    if(h<-.85||h>2.95)continue
    const dx=Math.max(0,Math.abs(geo.dot(d,axis))-2.05),dy=Math.max(0,Math.abs(geo.dot(d,side))-1.65)
    const distance=Math.hypot(dx,dy)
    if(distance>.48||!rackApproach?.armed)continue
    hit={score:distance}
   }else hit=sight(rackTarget(root),x,y,s.wings?9:5,.12)
   if(!hit||hit.score>=best)continue
   const rack=shop.rackState(root)
   if(!rack||rack.slot==null)continue
   const cm=src?src.cm:Math.round(b.len*100),r=src?src.r:b.r,bark=src?src.bark:b.bark
   const pose=shop.cargoPose(root,rack.slot,bark,cm/100,r)
   if(!pose)continue
   const args=[21,rack.slot,...(src?src.ids:[bark,cm,Math.round(r*1e6)])]
   const [u,v,z]=geo.mid(pose)
   pose[8]=5;best=hit.score
   found={rack,args,pose,poses:[pose],x:u,y:v,z,snap:true,mode:'Store · '+(cm/100).toFixed(2)+' m'}
  }
  return found
 }
 function rackTarget(root){
  const p=root.pose,up=geo.cross(geo.unit(geo.span(p)),p.slice(9,12))
  const big=root.rack.length===20,d=geo.scale(up,big?1.12:.535)
  return [...geo.add(p.slice(0,3),d),...geo.add(p.slice(3,6),d),big?1.23:.61,root.bark,4]
 }
 // Keep the table a physical support. A workpiece placed here remains
 // independent of the furniture and can be picked up after every cut.
 const cuttingTable=t=>['craftTable','workTable','fieldTable'].includes(t?.item?.key)
 function cutPlacement(b,hit,free){
  if(!hit||vertical||b.kind>1||b.source?.rig||b.source?.hinge||!b.copy&&b.source===hit.t)return
  const t=hit.t,p=t.pose,q=b.pose||geo.pattern(b.kind||0,b.len,b.r,b.bark)[0]
  let fit=timberCutFit(geo,hit,q,b.flipCut,free)
  const bench=hit.point&&cuttingTable(t)&&counterAt(t,...hit.point)
  if(bench&&Math.abs(bench.z-hit.point[2])<.02){
   const {axes:[axis,,up]}=geo.bounds(p)
   if(up[2]<.9)return
   const [yaw,tilt,roll]=geo.orient(q,axis,up,[q])
   const joint=geo.add(geo.mid(p),geo.scale(up,p[12]))
   fit={mode:'Cutting table',joint,center:geo.add(joint,geo.scale(up,q[12]||q[6])),yaw,tilt,roll}
  }
  if(fit)return seatBoard(b,t,fit)
 }
 function seatBoard(b,t,fit,near){
  const p=t.pose
  const {center:[x,y,base],yaw,tilt,roll,mode,joint}=fit
  const plan=planBuild(x,y,b,0,p,{yaw,tilt,roll,base})
  const index=b.group&&!b.single?shop.parts(b.source).indexOf(b.source):0
  if(!geo.touching(plan.poses[index],p,.004))return
  if(fit.end!=null){
   plan.boardFit=fit
   // Keep a nudge on its locked plane, including when an upper
   // course passes directly over a lower course.
   if(b.lock&&Math.abs(base-b.lock.base)>.002)return
   const others=near||supports().filter(u=>!lifted(u)&&!u.board&&Math.abs(u.pose[0]-x)<32&&Math.abs(u.pose[1]-y)<32)
   if(plan.poses.some(a=>others.some(u=>geo.touching(a,u.pose,-.002))))plan.problem=woodObstruction
   if(mode==='Miter')plan.miter=fit
   if(plan.miter)for(const u of others){
    if(u===t)continue
    const second=shop.seatedMiter(plan.poses[index],u.pose)
    if(second&&Math.hypot(...geo.sub(second,joint))>.002){
     plan.other=u;plan.second=second;break
    }
   }
  }
  return {...plan,mode,joint,support:t,seat:p,bench:mode==='Cutting table'}
 }
 // Search the actual moving solid before trying a crosshair snap.
 // A re-grip, a copy and a controller rotation all use the same faces.
 function boardPlacement(b,plan,near,source=b.pose){
  if(snapMode!=='Auto'||b.pin||!source?.[12]||b.board||b.source?.rig||b.source?.hinge)return
  const q=plan.poses[b.group&&!b.single?shop.parts(b.source).indexOf(b.source):0]
  const center=geo.mid(q),radius=Math.hypot(...geo.span(q))/2+q[6]+q[12]+.65
  const fits=[]
  let faces
  for(const t of near){
   const p=t.pose
   if(!p[12]||t.groove||t.rig||t.item&&t.item.key!=='sawn'||t.hinge||
      Math.hypot(...geo.sub(center,geo.mid(p)))>radius+Math.hypot(...geo.span(p))/2+p[6]+p[12])continue
   faces??=timberBoardFaces(geo,q)
   const prior=preview?.support===t&&preview.boardFit
   for(const fit of timberBoardFits(geo,p,q,source,faces,prior,b.source?undefined:.2))fits.push({t,fit})
  }
  fits.sort((a,b)=>a.fit.score-b.fit.score)
  let blocked
  for(const {t,fit} of fits){
   let match=fit
   if(fit.mode==='Miter'&&b.flipCut){
    match=geo.miterFit(t.pose,fit.end,source,fit.heldEnd,!fit.splice)
    match.splice=fit.splice
   }
   const seated=seatBoard(b,t,match,near)
   if(!seated)continue
   if(!seated.problem)return seated
   blocked??=seated
  }
  return blocked
 }
 // Pieces of a building, as opposed to furniture, racks and rafts.
 const structural=t=>t?.stage===3&&t.placed&&!t.stock&&!t.loose&&!t.board&&!t.rig&&!t.rack&&!t.hinge&&
  (!t.item?.category||t.item.category==='Building')&&t.item?.key!=='tracks'
 const wallKits=['wallKit','windowKit','entry']
 const kitOf=b=>b.source?'':supplies[b.kind-1]?.[0]||''
 // Walls start level and plumb. Let the high end into the soil by half the
 // fall of the ground, so the next wall can meet this one at its corner.
 // Steep ground keeps the ordinary placement along the slope.
 function levelFooting(X,Y,yaw,b){
  if(snapMode==='Off'||fine||vertical||b.source||b.orient||b.board||b.kind>1&&!wallKits.includes(kitOf(b)))return
  const shapes=geo.transform(geo.pattern(b.kind||0,b.len,b.r,b.bark),[0,0,0],[X,Y,0],geo.rotation(yaw,0,0))
  const bottom=geo.bottom(shapes)
  let high=-Infinity,low=Infinity,cross=0
  for(const p of shapes){
   const {axes:[axis],extent}=geo.bounds(p)
   if(geo.mid(p)[2]-extent([0,0,1])>bottom+.05)continue
   const n=Math.max(1,Math.ceil(Math.hypot(...geo.span(p))/.3)),side=geo.unit([-axis[1],axis[0],0])
   for(let i=0;i<=n;i++){
    const [x,y]=geo.at(p,i/n),z=foot(x,y)
    high=Math.max(high,z);low=Math.min(low,z)
    if(Math.abs(axis[2])<.5)cross=Math.max(cross,Math.abs(foot(x+.3*side[0],y+.3*side[1])-foot(x-.3*side[0],y-.3*side[1]))/.6)
   }
  }
  const fall=high-low
  if(fall<.012&&cross<.012||fall>.62||cross>.35)return
  return {yaw,tilt:0,roll:0,raise:0,base:high-Math.max(.04,fall/2)-bottom}
 }
 // A board with an angled end turns the corner at another angled end. On
 // sloping ground the free board lies along the soil, out of reach of the
 // cut it belongs to, so look for the whole seat instead of the faces.
 function miterCorner(x,y,b,plan){
  if(!shop||snapMode!=='Auto'||fine||vertical||b.orient||b.board||b.lock||b.nudge||b.pin||b.stack||b.flipCut||
     !b.source||b.source.rig||b.source.hinge||b.group&&!b.single||!geo.hasMiter(b.pose)||plan.boardFit||plan.posts)return
  const aim=carryRay(x,y,b),free=geo.mid(plan.pose),length=Math.hypot(...geo.span(b.pose))
  const near=supports().filter(t=>!lifted(t)&&!t.board&&Math.abs(t.pose[0]-x)<24&&Math.abs(t.pose[1]-y)<24)
  let best
  for(const t of near){
   const p=t.pose
   if(!structural(t)||!geo.hasMiter(p)||!b.copy&&t===b.source)continue
   for(const [end,cut] of geo.miters(p).entries())if(cut)for(const [heldEnd,k] of geo.miters(b.pose).entries())if(k){
    const fit=geo.miterFit(p,end,b.pose,heldEnd),at=fit.center
    const depth=aim.ray[2]<-.02?(at[2]-aim.from[2])/aim.ray[2]:buildReach()
    const seen=geo.add(aim.from,geo.scale(aim.ray,Math.min(depth,buildReach()+2)))
    const gap=Math.min(Math.hypot(seen[0]-at[0],seen[1]-at[1]),Math.hypot(free[0]-at[0],free[1]-at[1]))
    if(gap>.5+.2*length||best&&best.gap<=gap)continue
    const seated=seatBoard(b,t,fit,near)
    if(!seated||seated.problem)continue
    const q=seated.pose,drop=[0,.5,1].map(f=>{const c=geo.at(q,f);return foot(c[0],c[1])-c[2]})
    if(Math.max(...drop)>.62||Math.min(...drop)<-.9&&p[2]-foot(...geo.mid(p))<.6)continue
    best={...seated,gap,snap:true}
   }
  }
  return best
 }
 // A wall or a log laid near the end of a standing bottom course closes the
 // corner: butted against its side, lapped over its end, or in line with it.
 // Prefer the place that also reaches a second wall.
 function cornerFit(x,y,b,plan){
  const kit=kitOf(b)
  if(!shop||snapMode!=='Auto'||fine||vertical||b.orient||b.board||b.lock||b.nudge||b.pin||b.room||b.project||b.stack||
     b.source&&!b.copy||b.source?.rig||b.source?.hinge||!b.source&&b.kind&&!wallKits.includes(kit)||
     plan.posts||plan.boardFit||plan.rack||plan.bench||plan.post)return
  const shapes=b.source?(b.single?[b.pose]:shop.parts(b.source).map(t=>t===b.source?b.pose:t.pose)):geo.pattern(b.kind||0,b.len,b.r,b.bark)
  const own=geo.unit(b.source?geo.span(b.pose):[1,0,0])
  if(b.source&&(b.pose[12]||Math.abs(own[2])>.05||!shapes.every(p=>Math.abs(geo.dot(geo.unit(geo.span(p)),own))>.999)))return
  const aim=carryRay(x,y,b),ghost=b.source?null:beamTarget(x,y,b),heading=Math.atan2(own[1],own[0])
  const facing=b.copy&&!pad.using?[own[0],own[1],0]:[Math.cos(s.yaw),-Math.sin(s.yaw),0]
  const near=[...beams.values()].filter(t=>structural(t)&&Math.abs(t.pose[0]-x)<24&&Math.abs(t.pose[1]-y)<24)
  const refs=near.filter(({pose:p})=>{
   const {axes:[axis,side],extent}=geo.bounds(p),[u,v,z]=geo.mid(p)
   return Math.abs(axis[2])<.1&&(!p[12]||Math.abs(side[2])>.9)&&Math.hypot(...geo.span(p))>.6&&
    Math.abs(z-extent([0,0,1])-foot(u,v))<.6&&
    !near.some(({pose:q})=>q!==p&&geo.mid(q)[2]<z-.05&&Math.hypot(geo.mid(q)[0]-u,geo.mid(q)[1]-v)<.08)
  })
  if(!refs.length)return
  // Aiming at the middle or the top of a wall still means stacking.
  const hit=buildAim(x,y,b).hit
  const shaped=new Map()
  function shape(dir){
   const key=dir.map(n=>n.toFixed(5)).join()
   if(!shaped.has(key)){
    const yaw=(heading-Math.atan2(dir[1],dir[0]))*360/tau,origin=b.source?geo.mid(b.pose):[0,0,0]
    const list=geo.transform(shapes,origin,[0,0,0],geo.rotation(yaw,0,0)),side=[-dir[1],dir[0],0]
    const range=n=>list.reduce(([lo,hi],p)=>{
     const c=geo.dot(geo.mid(p),n),r=geo.bounds(p).extent(n)
     return [Math.min(lo,c-r),Math.max(hi,c+r)]
    },[Infinity,-Infinity])
    shaped.set(key,{yaw,side,along:range(dir),across:range(side),bottom:geo.bottom(list)})
   }
   return shaped.get(key)
  }
  let best
  for(const ref of refs){
   const p=ref.pose,box=geo.bounds(p),axis=geo.unit([box.axes[0][0],box.axes[0][1],0]),half=box.extent([-axis[1],axis[0],0])
   for(const end of [0,1]){
    const tip=geo.at(p,end),out=geo.scale(axis,end?1:-1)
    const base=tip[2]-box.extent([0,0,1])+Math.abs(p[5]-p[2])/2
    const sides=[[-axis[1],axis[0],0],[axis[1],-axis[0],0]]
    for(const [dir,mode] of [...sides.map(n=>[n,'butt']),...sides.map(n=>[n,'lap']),[out,'line']]){
     if(Math.abs(geo.dot(dir,facing))<.8)continue
     const f=shape(dir),width=(f.across[1]-f.across[0])/2,length=f.along[1]-f.along[0]
     const start=mode==='line'?tip:mode==='butt'?geo.add(tip,geo.add(geo.scale(out,-width),geo.scale(dir,half))):
      geo.add(tip,geo.add(geo.scale(out,width),geo.scale(dir,-half)))
     const middle=geo.add(start,geo.scale(dir,length/2))
     // Where the view crosses the level of this course.
     const depth=aim.ray[2]<-.02?(base+.1-aim.from[2])/aim.ray[2]:buildReach()
     const covered=hit&&hit.depth<depth-.05&&!refs.includes(hit.t)
     const at=geo.add(aim.from,geo.scale(aim.ray,Math.min(depth,buildReach()+2)))
     // From behind the shoulder the crosshair and new wood are apart.
     // Either of them near the corner is a request for it.
     const gap=Math.min(covered?Infinity:Math.hypot(at[0]-middle[0],at[1]-middle[1]),
      ghost&&!(covered&&hit.t.group?.has(ref))?Math.hypot(ghost.X-middle[0],ghost.Y-middle[1]):Infinity)
     if(gap>.5+.2*length)continue
     const score=gap+(mode==='butt'?0:mode==='lap'?.12:.2)
     if(best&&best.closed&&score-.6>=best.score)continue
     const move=geo.sub(middle,geo.add(geo.scale(dir,(f.along[0]+f.along[1])/2),geo.scale(f.side,(f.across[0]+f.across[1])/2)))
     const fit=planBuild(move[0],move[1],b,0,p,{yaw:f.yaw,tilt:0,roll:0,base:base-f.bottom})
     if(fit.poses.some(q=>near.some(t=>geo.touching(q,t.pose,-.045)))||!fit.poses.some(q=>geo.touching(q,p,.02)))continue
     // Keep the walls at one level where the ground allows it.
     const drop=[0,.25,.5,.75,1].map(k=>{
      const q=geo.add(start,geo.scale(dir,k*length))
      return foot(q[0],q[1])-base
     })
     if(Math.max(...drop)>.62||Math.min(...drop)<-.9)continue
     const other=near.find(t=>t!==ref&&Math.abs(geo.mid(t.pose)[2]-geo.mid(p)[2])<.1&&geo.dot(geo.sub(geo.mid(t.pose),tip),dir)>length*.4&&
      fit.poses.some(q=>geo.touching(q,t.pose,.02)))
     const total=score-(other?.6:0)
     if(best&&best.score<=total)continue
     best={...fit,score:total,closed:!!other,mode:mode==='line'?'In line':other?'Both ends':'Corner',joint:mode==='line'?tip:geo.add(tip,geo.scale(dir,mode==='butt'?half:0)),
      support:ref,seat:p,snap:true,corner:true}
     if(other)best.second=geo.add(start,geo.scale(dir,length))
    }
   }
  }
  if(best)for(const q of best.poses)q[15]=1
  return best
 }
 // A plank aimed at the top of a wall spans to the opposite wall, the ridge
 // or the next beam. Walls of different heights give a pitched roof. Each
 // board meets the edge of the one before it. Turn lays it along the wall.
 function acrossFit(x,y,b){
  if(!shop||b.kind!==1||b.source||b.board||b.orient||b.along||vertical||fine||snapMode!=='Auto')return
  const aim=carryRay(x,y,b),reach=buildReach()+.6
  const near=[...beams.values()].filter(t=>structural(t)&&Math.abs(t.pose[0]-x)<16&&Math.abs(t.pose[1]-y)<16)
  const level=near.filter(({pose:p})=>Math.abs(p[5]-p[2])<.03&&Math.hypot(p[3]-p[0],p[4]-p[1])>.9)
  const over=(p,q)=>{
   const [u,v,z]=geo.mid(q)
   return z>p+.05&&z<p+.75?[u,v,z]:null
  }
  // Nothing may stand on this beam where the board has to rest.
  function open(t,at,far){
   const z=at[2]
   for(const {pose:p} of level){
    if(p===t.pose||!over(z,p))continue
    if(p[12]&&Math.abs(geo.dot(geo.unit(geo.span(p)),geo.unit(geo.span(t.pose))))<.9)continue
    const v=geo.span(p),f=sat(((at[0]-p[0])*v[0]+(at[1]-p[1])*v[1])/(v[0]*v[0]+v[1]*v[1]))
    if(Math.hypot(at[0]-p[0]-f*v[0],at[1]-p[1]-f*v[1])<.12)return false
   }
   // Leave room for the remaining courses between two taller posts.
   return far||near.filter(u=>shop.isPost(u)&&Math.max(u.pose[2],u.pose[5])>z+geo.bounds(t.pose).extent([0,0,1])+.33&&geo.touching(u.pose,t.pose,.02)).length<2
  }
  const hit=buildAim(x,y,b).hit
  let first
  for(const t of level){
   const p=t.pose,line=geo.span(p),length=Math.hypot(...line)
   if(p[12]&&Math.abs(p[11])<.9&&Math.abs(geo.dot(geo.unit(line),aim.ray))>.8)continue
   const rise=geo.bounds(p).extent([0,0,1]),n=Math.ceil(length/.08)
   for(let i=0;i<=n;i++){
    const q=geo.at(p,i/n),d=geo.sub(geo.add(q,[0,0,rise]),aim.from),depth=geo.dot(d,aim.ray)
    if(depth<.4||depth>reach||hit&&hit.depth<depth-.7)continue
    const miss=geo.sub(d,geo.scale(aim.ray,depth)),gap=Math.hypot(...miss)
    if(gap>.3||miss[2]>.16||first&&first.gap<=gap)continue
    first={t,p,at:q,f:i/n,gap,depth,length,line:geo.unit(line)}
   }
  }
  if(!first||!open(first.t,first.at))return
  const {t,p,line}=first,shape=geo.pattern(1,b.len,b.r,b.bark)[0],w=shape[6],h=shape[12]
  const out=geo.unit([-line[1],line[0],0])
  let second
  for(const u of level){
   const q=u.pose
   if(u===t||q[12]&&Math.abs(q[11])<.9||Math.abs(geo.dot(geo.unit(geo.span(q)),line))<.995)continue
   const d=geo.sub(geo.mid(q),first.at),run=geo.dot(d,out),rise=d[2],length=Math.hypot(...geo.span(q))
   if(Math.abs(run)<.6||Math.hypot(run,rise)>b.len*1.2||Math.abs(rise)>Math.abs(run)*1.75||
      Math.abs(geo.dot(d,line))>length/2+.8)continue
   const at=geo.add(geo.mid(q),geo.scale(line,-geo.dot(d,line)))
   if(!open(u,at,true))continue
   // Prefer the wall ahead, then the nearest support.
   const score=Math.abs(run)+(run*(out[0]*aim.ray[0]+out[1]*aim.ray[1])<0?4:0)-Math.abs(rise)*.1
   if(!second||score<second.score)second={u,q,at,run,score}
  }
  if(!second)return
  const dir=geo.unit(geo.sub(second.at,first.at)),normal=geo.cross(out[0]*dir[0]+out[1]*dir[1]>0?geo.scale(line,-1):line,dir)
  const up=normal[2]<0?geo.scale(normal,-1):normal
  const lift=(geo.bounds(p).extent(up)+geo.bounds(second.q).extent(up))/2+h
  const ends=geo.bounds(p).extent(dir)+geo.bounds(second.q).extent(dir),span=Math.hypot(...geo.sub(second.at,first.at))
  const len=Math.round(100*Math.min(b.len*1.2,span+ends+.2))/100
  if(len<span+.08)return
  const [yaw,tilt,roll]=geo.orient(shape,dir,up,[shape])
  const middle=geo.add(geo.scale(geo.add(first.at,second.at),.5),geo.scale(up,lift))
  // The head of a corner post may end inside the thickness of a board.
  const flush=(u,q)=>shop.isPost(u)&&Math.max(u.pose[2],u.pose[5])<Math.min(q[2],q[5])+h+.02
  // A pitched board dips slightly into the end of the wall beside it.
  const beside=new Set(level.filter(u=>!u.pose[12]&&Math.abs(geo.dot(geo.unit(geo.span(u.pose)),out))>.99))
  // Meet the edge of a neighbouring board, or the end of the wall.
  const places=[0]
  for(const {pose:q} of near){
   if(!q[12]||Math.abs(geo.dot(geo.unit(geo.span(q)),dir))<.999)continue
   const d=geo.sub(geo.mid(q),middle),along=geo.dot(d,line)
   if(Math.abs(geo.dot(d,up))>.03||Math.abs(geo.dot(d,dir))>.4||Math.abs(along)>(w+q[6])*2)continue
   places.push(along-w-q[6],along+w+q[6])
  }
  const start=-first.f*first.length+w,end=(1-first.f)*first.length-w
  if(places.length===1)places.push(start,end)
  let best
  for(const [i,shift] of [...places,...[.09,.18,.27,.36,.45,.54,.63,.72].flatMap(n=>[n,-n])].entries()){
   const snapped=i&&i<places.length
   if(snapped&&Math.abs(shift)>(places.length===3?.38:w*1.5))continue
   const at=geo.add(middle,geo.scale(line,shift)),score=Math.abs(shift)-(snapped?.6:0)
   if(best&&best.score<=score)continue
   const plan=planBuild(at[0],at[1],{...b,len},0,p,{yaw,tilt,roll,base:at[2]}),q=plan.pose
   if(!geo.touching(q,p,.02)||!geo.touching(q,second.q,.02)||near.some(u=>geo.touching(q,u.pose,beside.has(u)?-.1:-.03)&&!flush(u,q)))continue
   best={...plan,score,mode:'Across',across:true,support:t,other:second.u,seat:p,snap:true,
    joint:geo.add(geo.add(first.at,geo.scale(line,shift)),geo.scale(up,lift-h)),second:geo.add(geo.add(second.at,geo.scale(line,shift)),geo.scale(up,lift-h))}
  }
  if(best)for(const q of best.poses)q[15]=1
  return best
 }
 // Placing a piece where it snapped fastens it to every part of the building
 // it touches. Separate walls then share one body and hold each other up.
 // Snap Off, furniture and stored timber still leave pieces separate.
 // The last piece went on top of another one like it. Holding the trigger
 // repeats that step, so a pillar or a wall grows until the wood, the room
 // or the reach runs out. The view follows the top.
 let tower=null
 function startTower(placed,below,one){
  tower=null
  if(!placed?.pose||!one||!below?.pose||!structural(placed)||!structural(below)||below===placed)return
  const step=geo.sub(geo.mid(placed.pose),geo.mid(below.pose))
  if(step[2]<Math.hypot(...step)*.7||!geo.touching(placed.pose,below.pose,.02)||
     Math.abs(geo.dot(geo.unit(geo.span(placed.pose)),geo.unit(geo.span(below.pose))))<.99)return
  tower={t:placed,step,look:null}
 }
 function buildUp(){
  const held=tower
  if(!held||carrying()||haul||!eligible()||!axeOut()||paused||panel||held.t.stage!==3||!held.t.pose)return false
  const t=held.t,cost=shop.copyCost(t,true),stop=text=>{tower=null;notify(text);return false}
  if(!shop.canCopy(t))return tower=null,false
  if(supply()<cost)return stop('Out of logs')
  const b={source:t,group:t.group,pose:shop.pose(t),copy:true,single:!!t.group,cost,len:t.cm/100,turnStart:s.yaw}
  const [x,y]=alpine.local(s),[u,v,z]=geo.add(geo.mid(t.pose),held.step)
  if(Math.hypot(u-x,v-y,z-(c[21]+1.72+(s.jump||0)-(s.crouch||0)))>24)return stop('As high as you can reach from here')
  const plan=planBuild(u,v,b,0,t.pose,{base:z,yaw:0,tilt:0,roll:0})
  if(blockedAt(plan.poses,b))return stop('Something is in the way')
  const token=crypto.randomUUID().replaceAll('-','')
  if(!forge.campEdit(...plan.edit,token))return tower=null,false
  const placed=shop.lookup(address(token))
  if(!placed)return tower=null,false
  spend(cost)
  if(snapMode!=='Off')fasten(placed)
  tower={t:placed,step:held.step,look:geo.mid(placed.pose)}
  repeatLayer=null;focus=tree=null;save()
  if(audio)trailSound('joint')
  notify('Built up · '+countLabel()+' logs left')
  return true
 }
 function followTower(dt){
  if(!tower?.look)return
  const [x,y]=alpine.local(s),[u,v,z]=tower.look,d=Math.hypot(u-x,v-y)
  if(d<.12)return
  const f=1-Math.exp(-9*dt),tilt=Math.max(-1.44,Math.atan2(c[21]+1.72+(s.jump||0)-(s.crouch||0)-z,d))
  s.yaw+=wrap(Math.atan2(u-x,v-y)-s.yaw)*f;s.tilt+=(tilt-s.tilt)*f
 }
 function fasten(placed){
  if(!structural(placed))return 0
  let count=0
  for(const u of shop.parts(placed)){
   if(!structural(u))continue
   for(const t of [...beams.values()]){
    if(!structural(t)||t===u||t.group&&t.group===u.group||
       Math.abs(t.pose[2]-u.pose[2])>12||Math.abs(t.pose[0]-u.pose[0])>24||Math.abs(t.pose[1]-u.pose[1])>24||
       !geo.touching(u.pose,t.pose,.02)||!shop.connect(u,t))continue
    if(forge.campEdit(...u.ids,shop.bind(u,t),234))count++
   }
  }
  return count
 }
 // A standing piece can be set down free, or driven a foot into open soil
 // along its own length. Driven wood holds at that angle, and so does
 // everything joined to it. The choice lasts until it is changed.
 const sink=.3
 let driving=false
 function drivable(plan,b){
  const p=plan?.pose,data=plan?.edit?.[2]
  if(!p||!dynamics||!m.terrainFoot||plan.poses?.length>1||scope()||s.swim||fine?.sawn||b.nudge||b.board||b.kind>2||
     plan.posts||plan.rack||plan.bench||plan.doorFit||plan.wallFit||!Array.isArray(data)||![3,4,7,20].includes(data[0])||
     b.source&&(!structural(b.source)&&!b.source.stock||b.group&&!b.single))return
  const v=geo.unit(geo.span(p)),up=v[2]<0?geo.scale(v,-1):v
  if(up[2]<=.5)return
  // Open soil under the foot, not a floor, a rock face or other wood.
  const [x,y,z]=geo.at(p,v[2]>0?0:1),ground=m.terrainFoot(x,y,z+.6),gap=z-ground
  // Tilting in Adjust turns a log about its middle and buries its end.
  if(gap<(fine?-4:-.1)||gap>.2||m.footing(x,y,Math.max(z,ground)+.3)>ground+.02)return
  return {up,gap:gap/up[2]}
 }
 function planBeam(x,y,b){
  const plan=freeBeam(x,y,b),way=plan&&drivable(plan,b)
  if(!way)return plan
  plan.drivable=true
  if(!driving&&(way.gap>-.1||plan.support))return plan
  const move=geo.scale(way.up,-way.gap-(driving?sink:0)),data=plan.edit[2].slice(),at=data[0]===4?5:1
  const shift=p=>p.map((n,i)=>i<6?n+move[i%3]:n)
  for(let i=0;i<3;i++)data[at+i]+=Math.round(move[i]*1000)
  const edit=plan.edit.slice();edit[2]=data
  const poses=(plan.poses||[plan.pose]).map(shift)
  // x, y and base still describe the free pose. Adjust and Lock height
  // start from them, so the piece never sinks twice.
  return {...plan,edit,poses,pose:poses[0],driven:driving&&{axis:way.up,sink}}
 }
 // Up and Down choose. In Adjust they keep moving the piece.
 function chooseDriven(k,pinned=false){
  if(fine&&!pinned||!preview?.drivable||k!=='ArrowUp'&&k!=='ArrowDown')return false
  driving=k==='ArrowDown';if(!fine)preview=null
  notify(driving?'Drive in · Stays put and holds what you attach':'Free · Rests on the ground')
  return true
 }
 function freeBeam(x,y,b){
  openings.length=0
  if(b.project)return placement(x,y,b)
  if(postLock){
   const fit=postLock.item===b&&fitLocked(x,y,postLock.mm)
   if(fit)return fit
   postLock=null
  }
  postOffer=null
  const stack=stackPlan(x,y,b)
  if(stack)return stack.layer?stack:offerPosts(x,y,b,stack)
  const store=rackDrop(x,y,b)
  if(store)return store
  const across=!b.lock&&!b.nudge&&acrossFit(x,y,b)
  if(across)return across
  const aim=geo&&!b.nudge&&!fine&&!b.lock&&!b.project&&!b.room&&(!b.group||b.single)&&!b.board&&!(b.kind>2)&&snapMode==='Auto'?buildAim(x,y,b):null
  // Let the free pose choose the joint even if the aiming ray crosses
  // a different cut. Keep deliberate workshop and groove targeting.
  if(aim?.hit&&(aim.hit.t.groove||cuttingTable(aim.hit.t))){
   const fitted=cutPlacement(b,aim.hit)
   if(fitted)return fitted
  }
  const placed=placement(x,y,b,aim)
  if(placed?.doorFit)return placed
  const corner=placed&&!placed.posts&&(miterCorner(x,y,b,placed)||cornerFit(x,y,b,placed))
  if(corner)return corner
  let plan=coursePlan(b,placed)
  if(courseChoice&&(courseChoice.item!==b||courseChoice.rail!==plan.course))courseChoice=null
  const wall=wallOpening(b,plan)
  if(wall)return wall
  if(aim?.bay&&!plan.posts)plan.bay=aim.bay
  if(fine?.stickGrip&&!b.lock&&plan.poses){
   const lift=groundLift(plan.poses)
   if(lift>.0005)plan=planBuild(fine.x,fine.y,b,0,null,{...fine,base:fine.base+lift})
  }
  return offerPosts(x,y,b,plan,aim)
 }
 function startGrip(b,pin){
  const [x,y]=alpine.local(s),eye=[x,y,c[21]+1.72+(s.jump||0)-(s.crouch||0)]
  const center=[pin.x,pin.y,pin.base+(pin.raise||0)/100]
  const angles={yaw:pin.yaw,tilt:pin.tilt,roll:pin.roll}
  b.grip=timberGrip(eye,s.yaw,s.tilt||0,center,angles)
  if(b.nudge)b.grip.nudge=true
  b.magnet=postPair=null
 }
 // A new plank fills the space between two posts on its edge, like a wall
 // board. Turn lays it flat as a shelf or a seat instead. Copies and moved
 // boards keep the profile they already have.
 const wallBoard=b=>!b.board&&!b.orient&&!b.flat&&(b.copy?!!b.pose?.[12]&&Math.abs(b.pose[11])>.9&&plainStock(b.pose):b.kind===1&&!b.source)
 // The dimensions that a new log or plank can have. Wood cut from a tree or
 // a mill keeps its own and is copied first, then fitted.
 const plainStock=p=>!p[12]||!(p[13]>=10)&&Math.abs(p[6]*100-Math.round(p[6]*100))<.001&&Math.abs(p[12]-Math.min(.065,p[6]*.4))<.0001
 const riseOf=p=>p[12]&&Math.abs(p[11])>.9?p[6]:p[12]||p[6]
 // Cut the new board to the opening and record it as an ordinary recipe.
 function boardPlan(b,pair,level,fit){
  if(b.copy)b={kind:+!!b.pose[12],len:b.len,r:Math.round(b.pose[6]*100)/100,bark:b.pose[7],cost:b.cost}
  const n=geo.unit(geo.sub(fit.last,fit.first)),len=fit.short?b.len:Math.ceil(fit.gap*100-.2)/100
  const [x,y]=fit.short?geo.add(fit.first,geo.scale(n,len/2)):geo.scale(geo.add(fit.first,fit.last),.5)
  const plan=planBuild(x,y,{...b,len},0,pair[0].pose,{yaw:-Math.atan2(n[1],n[0])*360/tau,tilt:0,roll:b.kind?90:0,base:level})
  return {...plan,mode:'Between posts',snap:true,cutToFit:true,joint:fit.first,second:fit.short?null:fit.last,
   posts:pair,seat:pair[0].pose,fit:fit.gap,short:fit.short}
 }
 // Both direct placement and quick stack record the same two live seams.
 function railPlan(b,shape,pair,level,fit){
  // A new log that is too long is cut as well, instead of jutting out into
  // the next wall or the hillside.
  if(wallBoard(b)||fit.cut)return boardPlan(b,pair,level,fit)
  const source=b.copy?null:b.source,pose=fit.rail
  const exact=b.copy&&!plainStock(shape)
  const kind=source||exact?-1:b.copy?+!!shape[12]:b.kind||0
  const data=[fit.short||fit.over?19:18,...pair[0].ids,...pair[1].ids,Math.round(level*1000),kind,Math.round(b.len*100),Math.round(shape[6]*100),shape[7]]
  const [yaw,pitch,roll]=b.source?geo.orient(b.pose,geo.unit(geo.span(pose)),[0,0,1],[b.pose]):[Math.atan2(pose[1]-pose[4],pose[3]-pose[0])*360/tau,0,0]
  const [x,y]=geo.mid(pose)
  pose[8]=5;pose[15]=1
  return {x,y,base:level,yaw,pitch,roll,mode:'Between posts',
   snap:true,pose,poses:[pose],joint:fit.first,second:fit.short?null:fit.last,posts:pair,seat:pair[0].pose,fit:fit.gap,short:fit.short,over:fit.over,
   edit:[...(source?.ids||[0,0]),data,234],
   copyFirst:exact?[...b.source.ids,[20,...geo.mid(pose).map(n=>Math.round(n*1000)),...[yaw,pitch,roll].map(n=>Math.round(n*1000)),1],234]:undefined}
 }
 function betweenPosts(x,y,b,center,shape,near,pick,groundAim){
  if(snapMode!=='Auto'||b.group&&!b.single||b.board||b.source?.rig||b.source?.hinge||
   !groundAim&&Math.abs(geo.unit(geo.span(shape))[2])>.55)return
  // A new log and a copy of one are cut to the opening, from one log or
  // from as much wood as the copy takes.
  const round=!shape[12]&&(b.copy||!b.source&&!b.kind)
  if(wallBoard(b))shape=[...shape.slice(0,12),shape[6]]
  const length=b.len,h=shape[12]||shape[6]
  const reachLimit=(buildReach())+.3
  const posts=near.filter(t=>shop.isPost(t)&&Math.hypot(t.pose[0]-x,t.pose[1]-y)<reachLimit+13)
  if(groundAim&&posts.length>16){
   const range=t=>Math.hypot(t.pose[0]-x,t.pose[1]-y)
   posts.sort((a,b)=>range(a)-range(b));posts.length=16
  }
  const eye=c[21]+1.72+(s.jump||0)-(s.crouch||0)
  const axis=geo.unit(geo.span(shape))
  const atHeight=geo.postAt
  let best,full=Infinity
  for(let i=0;i<posts.length;i++)for(let j=i+1;j<posts.length;j++){
   const a=posts[i],d=posts[j],p=a.pose,q=d.pose
   const stay=postPair?.includes(a)&&postPair.includes(d)
   const low=Math.max(Math.min(p[2],p[5]),Math.min(q[2],q[5]))+h
   const high=Math.min(Math.max(p[2],p[5]),Math.max(q[2],q[5]))-h
   if(high<low)continue
   const reach=Math.hypot((p[0]+p[3]+q[0]+q[3])/4-x,(p[1]+p[4]+q[1]+q[4])/4-y)
   let aim=center?center[2]:eye-reach*Math.tan(s.tilt||0)
   let through=false,edge=false,depth,course
   const left=atHeight(p,low),right=atHeight(q,low)
   const step=geo.courseStep(geo.unit(geo.sub(right,left)),[p,q])
   const inBay=r=>{
    if(Math.abs(r[2]-r[5])>.03)return false
    const z=(r[2]+r[5])/2,d=(z-low)/step[2]
    if(Math.hypot((r[0]+r[3]-left[0]-right[0])/2-d*step[0],
                  (r[1]+r[4]-left[1]-right[1])/2-d*step[1])>.13)return false
    const span=geo.sub(atHeight(q,z),atHeight(p,z))
    return Math.abs(geo.dot(geo.unit(geo.span(r)),geo.unit(span)))>.995
   }
   if(pick){
    depth=openingDepth(p,q,(low+high)/2,step,pick)
    if(depth>0){
     const point=geo.add(pick.from,geo.scale(pick.ray,depth))
     const hit=pick.hit?.t,onPost=hit===a||hit===d
     if(hit&&!onPost&&Math.abs(depth-pick.hit.depth)<.85&&inBay(hit.pose))course=hit
     if(depth>.05&&(course||onPost||depth<(pick.hit?.depth??Infinity)+.025)&&(point[2]>low-h-.25||low-h-point[2]<.8&&point[2]>foot(point[0],point[1])-.05)&&point[2]<high+h+.25){
      const a=atHeight(p,point[2]),d=atHeight(q,point[2])
      const v=geo.unit(geo.sub(d,a))
      const margin=Math.min(geo.dot(geo.sub(point,a),v)-p[6],geo.dot(geo.sub(d,point),v)-q[6])
      // The lower post stands below the upper one on a slope. The space
      // under the first level course still belongs to this opening.
      through=!onPost&&margin>=-.002&&point[2]<=high+h&&(point[2]>=low-h||point[2]>foot(point[0],point[1])-.05)
      edge=!through&&margin>-.26-2*Math.max(p[6],q[6])
      if(through||edge)aim=point[2]
     }
    }
   }
   if(groundAim)aim=low
   if(aim<low-(through?1.2:stay?.75:.5)||aim>high+(stay?.65:.42))continue
   const catchLow=Math.min(.27,(high-low)*.23),catchHigh=Math.min(.21,(high-low)*.2)
   let level=b.lock?Math.min(high,Math.max(low,aim)):
    aim<low+catchLow?low:aim>high-catchHigh?high:aim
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
   const byHand=!pick?.cursor&&(!edge||center)&&gap<=radius&&(Math.abs(across)<=radius*.88||gap<=.35)
   let groundScore
   if(groundAim){
    const delta=[u-groundAim.from[0],v-groundAim.from[1],low-h-groundAim.from[2]]
    const facing=geo.dot(delta,groundAim.ray)/Math.max(.01,Math.hypot(...delta))
    if(facing<-.05||width-p[6]-q[6]>length*1.15+.08)continue
    groundScore=1-facing+reach*.018+Math.min(.25,mismatch*.08)
    if(hoverPosts?.includes(a)&&hoverPosts.includes(d))groundScore-=2
    if(openings.length>=4&&best.score<=groundScore)continue
    aim=Math.max(low,foot(u,v)+h)
    if(aim>high+.001)continue
    level=aim
   }else if(!through&&!edge&&!byHand)continue
   // When filling a bay, let the next course rest on the previous one.
   const chosen=course&&courseChoice?.item===b&&courseChoice.rail===course
   if(chosen){
    const r=course.pose
    level=geo.mid(r)[2]+courseChoice.direction*step[2]*(riseOf(r)+h)
    if(level<low-.001||level>high+.001)continue
   }else if(!b.lock||groundAim)for(const rail of near){
    const r=rail.pose
    if(!inBay(r))continue
    const top=(r[2]+r[5])/2+step[2]*(riseOf(r)+h)
    if(top>=level-.085&&top-aim<2*h+.2&&top<=high)level=top
   }
   // Aiming at a filled row means the next free one above it. A full
   // opening has no room for one more course.
   if(!b.lock){
    const rows=near.map(t=>t.pose).filter(inBay).sort((r,q)=>geo.mid(r)[2]-geo.mid(q)[2])
    for(const r of rows){
     const z=geo.mid(r)[2],gap=step[2]*(riseOf(r)+h)
     if(Math.abs(level-z)<gap-.09)level=z+gap
    }
    if(level>high+.001){
     if(through)full=Math.min(full,depth)
     continue
    }
   }
   if(b.lock&&!groundAim&&Math.abs(level-aim)>.001)continue
   level=Math.round(level*1000)/1000
   // Sample the target ground, not the floor at the old hand position.
   // Lift a low rail over a small ridge, but never break a height lock.
   if(!b.lock||groundAim){
    let ground=level
    const start=atHeight(p,level),end=atHeight(q,level)
    for(let j=1;j<8;j++)ground=Math.max(ground,foot(
     start[0]+(end[0]-start[0])*j/8,start[1]+(end[1]-start[1])*j/8)+h)
    if(ground>high+.001||!groundAim&&ground-level>(chosen?.02:.45))continue
    level=Math.ceil(ground*1000-.00001)/1000
   }
   const score=groundAim?groundScore:through?depth*.1-10:gap+Math.abs(level-aim)*.3+Math.min(.5,mismatch*.28)+(1-alignment)*.35-(stay?.18:0)
   if(!groundAim&&best&&best.score<=score)continue
   // Keep the same endpoint order near the midpoint so a small
   // stick wobble between the preview and RT doesn't cancel the fit.
   const side=through?geo.dot(geo.sub(geo.add(pick.from,geo.scale(pick.ray,depth)),L),[dx,dy,0])-width/2:along
   const reverse=stay&&Math.abs(side)<.09?postPair[0]===d:side>.001
   const pair=reverse?[d,a]:[a,d]
   const source=b.copy?null:b.source
   const fit=shop.postFit(...pair,level,source,shape)||null
   if(fit&&round&&(fit.over||fit.short&&fit.gap<=Math.max(3,length)*1.1)&&shop.parts(pair[0]).length+shop.parts(pair[1]).length<shop.limit){
    fit.short=fit.over=false;fit.cut=true
   }
   if(!fit||groundAim&&fit.short)continue
   const plan=railPlan(b,shape,pair,level,fit)
   if(groundLift(plan.poses)>.04)continue
   const row=z=>[fit.first,fit.last].map((point,i)=>geo.add(point,geo.sub(atHeight(pair[i].pose,z),atHeight(pair[i].pose,level))))
   const bay=[...row(low-h),...row(high+h).reverse()]
   if(!groundAim&&!through&&!byHand){if(!pick.bay)pick.bay=bay;continue}
   const opening={...plan,bay,course,score,depth}
   if(groundAim){
    opening.rank=score+(samePosts(hoverPosts,pair)?2:0)
    openings.push(opening)
   }
   if(!best||score<best.score)best=opening
  }
  // A finished wall hides the openings behind it.
  if(best&&full<Infinity&&!(best.depth<full+.2))best=undefined
  if(!groundAim)postPair=best?.posts
  return best
 }
 function groundLift(poses,signed=false){
  let dz=signed?-Infinity:0
  for(const p of poses){
   const n=Math.max(1,Math.ceil(Math.hypot(p[3]-p[0],p[4]-p[1])/.2))
   const height=geo.bounds(p).extent([0,0,1])-Math.abs(p[5]-p[2])/2
   for(let i=0;i<=n;i++){
    const [a,d,z]=geo.at(p,i/n)
    // Authored wood, including the stair still awaiting a move edit,
    // isn't terrain. Only the sculpted ground can lift a dragged piece.
    const ground=m.terrainFoot?.(a,d,(s.feet??c[21])+2.05)??foot(a,d)
    dz=Math.max(dz,ground+height-z-(p.sunk||0))
   }
  }
  return dz
 }
 // Side contact is measured at the end's own height, even for a leaning
 // post. A captured end is a local preview until the final confirmation.
 function pegFace(post,z,dir){
  const p=post.pose
  if(z<Math.min(p[2],p[5])-.001||z>Math.max(p[2],p[5])+.001)return
  const axis=geo.postAt(p,z),r=geo.postRadius(p,dir)
  return {axis,point:geo.add(axis,geo.scale(dir,r))}
 }
 function fitStackEnd(b,plan,near){
  if(!b.group||b.copy||b.single||b.pin||fine||snapMode!=='Auto'||plan.edit?.[2][0]!==3)return
  const posts=near.filter(shop.isPost)
  if(!posts.length)return
  const args=[...plan.edit[2].slice(1,4),...[plan.yaw,plan.pitch,plan.roll].map(n=>Math.round(n*1000))]
  let best
  for(const post of posts){
   if(!plan.poses.some(p=>[0,3].some(k=>Math.hypot(post.pose[0]-p[k],post.pose[1]-p[k+1])<1.4)))continue
   const fit=shop.fitEnds(b.source,post,args)
   if(!fit||best&&best.gap<=fit.gap)continue
   const {poses,rows,gap}=fit
   if(checkFootprint({poses,x:plan.x,y:plan.y},b))continue
   for(const p of poses){p[8]=5;p[15]=1}
   const tips=rows.map(({q,tip})=>geo.at(q,Math.hypot(q[0]-tip[0],q[1]-tip[1])<.4?0:1)).sort((p,q)=>p[2]-q[2])
   best={...plan,poses,pose:poses[0],gap,endFit:rows.length,mode:'Fit ends',support:post,seat:post.pose,
    joint:tips[0],second:tips.at(-1),snap:true,edit:[...b.source.ids,[25,...args,...post.ids,poses.length,rows.length],234]}
  }
  return best
 }
 function pegEnd(b,plan,near){
  let best
  const posts=near.filter(shop.isPost)
  if(!posts.length)return
  for(const [i,p] of plan.poses.entries()){
   const axis=geo.unit(geo.span(p))
   if(Math.abs(axis[2])>.18)continue
   for(const end of [0,1]){
    const point=geo.at(p,end),inward=geo.unit([axis[0],axis[1],0].map(v=>end?-v:v))
    for(const post of posts){
     const stay=b.peg?.post===post&&i===b.peg.i&&end===b.peg.end
     if(Math.hypot(post.pose[0]-point[0],post.pose[1]-point[1])>4)continue
     const face=pegFace(post,point[2],inward)
     if(!face)continue
     const shift=geo.sub(face.point,point),gap=Math.hypot(...shift)
     const score=gap-(stay?.13:0)
     if(gap>(stay?.48:.32)||best&&score>=best.score)continue
     best={post,i,end,shift,score,point:face.point,inward}
    }
   }
  }
  b.peg=best
  if(!best)return
  const {shift,post}=best
  const fit=planBuild(plan.x+shift[0],plan.y+shift[1],b,0,null,{...b.grip.angles,base:plan.base})
  if(!geo.touching(fit.poses[best.i],post.pose,.003)||checkFootprint(fit,b))return
  return {...fit,peg:best,joint:best.point,seat:post.pose,support:post,snap:true,mode:'Pin end'}
 }
 function swingEnd(b,near){
  const pin=b.pin,{post,i,end,point,inward}=pin
  if(!near.includes(post)||post.pose!==pin.original)return {...pin.plan,problem:'Post moved · Release pin'}
  const pivot=delta=>{
   const turn=geo.rotation(delta,0,0),dir=turn(inward)
   const face=pegFace(post,point[2],dir)
   const dest=geo.add(face.point,turn(geo.sub(pin.center,point)))
   const plan=planBuild(dest[0],dest[1],b,0,null,{yaw:pin.plan.yaw+delta,tilt:pin.plan.pitch,roll:pin.plan.roll,base:b.lock.base})
   return {...plan,seat:post.pose,joint:face.point,support:post,snap:true,mode:'Pinned'}
  }
  const delta=(s.yaw-pin.yaw)*360/tau+pin.turn
  const plan=pivot(delta),rail=plan.poses[i],tip=geo.at(rail,1-end)
  const dir=geo.unit(geo.sub(tip,plan.joint))
  let best
  for(const other of near){
   if(other===post||!shop.isPost(other))continue
   const face=pegFace(other,tip[2],geo.scale(dir,-1))
   if(!face)continue
   const gap=Math.hypot(...geo.sub(tip,face.point))
   if(gap>(b.second===other?.64:.46)||best&&gap>=best.gap)continue
   if(!b.group&&!b.source.stock&&Math.abs(rail[2]-rail[5])<.002){
    // Reuse the normal between-posts journal, including its stock limits.
    const level=Math.round(plan.base*1000)
    const fit=shop.postFit(post,other,level/1000,b.source,rail)
    if(fit&&!fit.short&&!fit.over){
     const pose=fit.rail
     if([0,.25,.5,.75,1].some(f=>{const [x,y,z]=geo.at(pose,f);return foot(x,y)>z-(pose[12]||pose[6])+.04}))continue
     pose[8]=5;pose[15]=1
     const data=[19,...post.ids,...other.ids,level,-1,b.source.cm,Math.round(rail[6]*100),rail[7]]
     best={...plan,gap,pose,poses:[pose],posts:[post,other],second:fit.last,joint:fit.first,
      fit:fit.gap,mode:'Both ends',edit:[...b.source.ids,data,234]}
     continue
    }
   }
   // A wall is rigid. Rotate the whole wall, never stretch a single row.
   const axis=pegFace(post,point[2],dir).axis
   const a=Math.atan2(dir[1],dir[0]),v=geo.sub(face.axis,axis)
   const match=pivot(delta+(a-Math.atan2(v[1],v[0]))*360/tau)
   const p=match.poses[i]
   if(!geo.touching(p,other.pose,.012)||checkFootprint(match,b))continue
   best={...match,gap,other,second:geo.at(p,1-end),mode:'Both ends'}
  }
  b.second=best?.other||best?.posts?.[1]
  if(best)return best
  plan.problem=checkFootprint(plan,b)
  return plan
 }
 function unpin(){
  const b=moving,p=preview||b.pin.plan
  b.pin=b.peg=b.second=null
  startGrip(b,{...p,tilt:p.pitch})
  preview=null;drawer=''
  notify('Released · Height locked')
 }
 // Align in yaw only. Moving along the wall, lifting and backing out
 // remain independent. Only a deliberate approach changes the grip.
 function wallSlide(b,plan,near,grip,angles){
  const previous=grip.clear
  if(!near.length||!previous||snapMode!=='Auto'||b.pin||b.board||b.source?.rig)return
  const hit=timberWallContact(geo,previous.poses,plan.poses,near)
  if(!hit)return
  const {line,n,wall,width,half,height,t}=hit
  const up=[0,0,1],face=plan.poses[hit.i]
  let axis=geo.unit(geo.span(face))
  // The first contact can be the upright corner of a cabinet. Square
  // the cabinet using the horizontal axes of its rectangular section.
  if(face[12]&&Math.abs(axis[2])>.98){
   const [,a,c]=geo.bounds(face).axes
   axis=Math.abs(geo.dot(a,line))>Math.abs(geo.dot(c,line))?a:c
  }
  let turn=0
  if(Math.abs(geo.dot(axis,line))>.72&&Math.abs(axis[2])<.2){
   turn=Math.atan2(geo.cross(line,axis)[2],geo.dot(line,axis))*360/tau
   turn-=180*Math.round(turn/180)
  }
  const pin={...angles,yaw:angles.yaw+turn,base:plan.base}
  const at=(x,y)=>planBuild(x,y,b,0,null,pin)
  const aligned=turn?at(plan.x,plan.y):plan
  let push=-Infinity,index
  for(const [i,p] of aligned.poses.entries()){
   const box=geo.bounds(p),delta=geo.sub(box.center,wall.center)
   if(Math.abs(delta[2])>=box.extent(up)+height-.005||
      Math.abs(geo.dot(delta,line))>=box.extent(line)+half-.005)continue
   const step=width+box.extent(n)-geo.dot(delta,n)
   if(step>push){push=step;index=i}
  }
  if(index==null)return
  let dx=n[0]*push,dy=n[1]*push
  let fit=at(plan.x+dx,plan.y+dy)
  if(!geo.touching(fit.poses[index],t.pose,.004))return
  // A diagonal approach can hit two walls in a single frame. Keep
  // contact with the first and stop the slide at the second. Returning
  // grip.clear here used to send the preview all the way back to pickup.
  let problem=checkFootprint(fit,b,true)
  if(problem===woodObstruction){
   const along=(previous.x-fit.x)*line[0]+(previous.y-fit.y)*line[1]
   const back=geo.scale(line,Math.sign(along))
   const retreat=timberSlideLimit(geo,fit.poses,near,back)
   if(retreat>0&&retreat<=Math.abs(along)+.002){
    dx+=back[0]*retreat;dy+=back[1]*retreat
    fit=at(plan.x+dx,plan.y+dy)
   }
   problem=checkFootprint(fit,b)
  }
  if(problem)return {...fit,problem}
  if(!geo.touching(fit.poses[index],t.pose,.004))return fit
  // Rebase the normal displacement, so withdrawing even a little moves
  // immediately, however far the cursor would have gone through the wall.
  grip.dx=(grip.dx||0)+dx;grip.dy=(grip.dy||0)+dy
  grip.angles.yaw+=turn
  b.magnet=null
  for(const p of fit.poses)p[15]=1
  const joint=shop.jointPoint({a:{pose:fit.poses[index],placed:true},b:t})
  return {...fit,support:t,seat:t.pose,mode:'Against wall',snap:true,wallSlide:true,joint}
 }
 function dragPlacement(x,y,b,aim){
  const grip=b.grip,eye=[x,y,c[21]+1.72+(s.jump||0)-(s.crouch||0)]
  const ray=aim||(!pad.using&&buildCursor?.item===b?carryRay(x,y,b):null)
  let [X,Y,Z]=timberPull(grip,eye,s.yaw,s.tilt||0,!!b.lock,pad.using||!!grip.follow,eye[2]-c[21],ray)
  if(snapMode==='Off'){grip.clear=null;grip.dx=grip.dy=0}
  X+=grip.dx||0;Y+=grip.dy||0
  const angles={...grip.angles}
  if((pad.using||grip.follow&&!b.copy)&&!b.lock&&!b.nudge){
   // The grip follows the view while preserving the rigid local rotation.
   // With a mouse a copy stays parallel to its original.
   const t=s.yaw-grip.yaw
   const turn=Math.atan2(Math.sin(t),Math.cos(t))*360/tau
   angles.yaw+=turn
  }
  const {yaw,tilt,roll}=angles
  const move=(a,d,z,pose=angles)=>planBuild(a,d,b,0,null,{...pose,base:z})
  let plan=move(X,Y,b.lock?.base??Z)
  const delta=Math.hypot(...geo.sub([X,Y,Z],grip.center))
  const initial=!b.pin&&!grip.started&&delta<(b.nudge?.0005:.008)&&!aim?.cursor
  if(initial&&b.nudge)return move(...grip.center)
  if(!initial)grip.started=true
  if(!b.nudge&&b.lock&&!tilt&&!roll&&b.walls?.b){
   const match=matchCorner(b,X,Y)
   if(match)return {...match,problem:checkFootprint(match,b)}
  }
  const near=supports(new Set(shop.parts(b.source))).filter(t=>!t.board&&Math.abs(t.pose[0]-X)<32&&Math.abs(t.pose[1]-Y)<32)
  // A pickup or a rotation can already be pointing into the opening.
  // Let the posts catch it even with no change in hand position.
  // A stationary first grip still needs the full contact search. The
  // held timber is excluded from near and from buildAim, even before adoption.
  if(!aim?.hit)grip.face=null
  const direct=aim?.hit&&shop.isPost(aim.hit.t)&&surfaceFit(b,aim,angles)
  if(direct){b.magnet=postPair=null;return direct}
  const post=!b.nudge&&!b.lock&&postAt(x,y,X,Y,b,yaw/22.5,null)
  // A raised post can slide toward a corner without dropping to the
  // player's storey. Keep the close-range nudge for a flush fit.
  if(post?.post&&Math.hypot(post.x-X,post.y-Y,post.base-Z)<.1)return post
  // Terrain can support a carried load. A neighbouring wall must never
  // silently become a new floor just because one end crossed its outline.
  if(!b.lock){
   const settle=snapMode==='Auto'&&!b.group&&!b.source.rig&&!b.board
   const dz=groundLift(plan.poses,settle)
   if(dz>.0005||settle&&dz<-.0005&&dz>=-.16)plan=move(X,Y,plan.base+dz)
  }
  const contact=boardPlacement(b,plan,near)
  if(contact)return contact
  const cut=cutPlacement(b,aim?.hit,plan.pose)
  if(cut)return cut
  // Stay at the original height. Only the very end of a rail can
  // attract a post. Do not recenter on the cursor or stack on a wall.
  if(b.nudge){
   if(b.pin)return swingEnd(b,near)
   if(b.lock&&snapMode==='Auto'){
    // A whole stack is a stronger constraint than any one of its ends.
    const ends=fitStackEnd(b,plan,near)
    if(ends)return ends
    const peg=pegEnd(b,plan,near)
    if(peg)return peg
   }
   const slide=wallSlide(b,plan,near,grip,angles)
   if(slide)return slide
   // Falling through to a loose join must not bury a cut end in
   // another board. Free placement remains available with Snap Off.
   if(snapMode==='Auto'&&plan.poses.some(q=>near.some(t=>
      (geo.hasMiter(q)||geo.hasMiter(t.pose))&&geo.touching(q,t.pose,-.002)))){
    if(grip.clear)return grip.clear
    plan.problem=woodObstruction
    return plan
   }
   plan.support=near.find(t=>plan.poses.some(q=>geo.touching(q,t.pose,.025)))
   if(b.lock)plan.problem=checkFootprint(plan,b)
   return plan
  }
  const ends=fitStackEnd(b,plan,near)
  if(ends)return ends
  const slot=betweenPosts(x,y,b,[X,Y,plan.base],plan.poses[0],near,aim)
  if(slot){b.magnet=null;return slot}
  const slide=wallSlide(b,plan,near,grip,angles)
  if(slide)return slide
  const face=surfaceFit(b,aim,angles)
  if(face){b.magnet=postPair=null;return face}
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
 // Hang a carried door in the doorway under the reticle. A fresh door is
 // built to the opening. A finished one keeps its size and must fit it.
 function doorFit(x,y,b,aim){
  const item=b.source?.item
  if(fine||snapMode!=='Auto'||b.nudge||b.lock||b.pin||b.single||
     !(b.source?item?.key==='door'&&shop.parts(b.source).length===item.list.length&&shop.intact(b.source,item.list.map((_,i)=>i)):supplies[b.kind-1]?.[0]==='door'))return
  aim??=carryRay(x,y,b)
  const feet=s.feet??c[21],target=beamTarget(x,y,b)
  const skip=b.source&&!b.copy?new Set(shop.parts(b.source)):null
  let bay,best=Infinity
  for(const q of shop.doorways(x,y,feet,foot,buildReach()-.5,skip)){
   const side=geo.cross(q.up,q.along),center=geo.add([q.x,q.y,q.z],geo.scale(q.up,q.height/2))
   const run=geo.dot(aim.ray,side),depth=geo.dot(geo.sub(center,aim.from),side)/(run||1e-9)
   const point=geo.sub(geo.add(aim.from,geo.scale(aim.ray,depth)),center)
   const through=depth>0&&depth<buildReach()+5&&Math.abs(geo.dot(point,q.along))<q.width/2+.35&&Math.abs(geo.dot(point,q.up))<q.height/2+.5
   const near=Math.hypot(target.X-q.x,target.Y-q.y)
   if(!through&&near>1.15)continue
   const score=(through?0:2)+Math.hypot(q.x-x,q.y-y)*.1+near*.2
   if(score<best){best=score;bay=q}
  }
  if(!bay)return
  // Face the pull toward the builder. Turn hangs it from the other side.
  const {along}=bay,front=(x-bay.x)*along[1]-(y-bay.y)*along[0]>0
  const flip=front===!!b.flipDoor?-1:1
  const yaw=Math.round(Math.atan2(-along[1]*flip,along[0]*flip)*360/tau*1000)/1000
  const tilt=Math.round(Math.asin(along[2]*flip)*360/tau*1000)/1000,base=bay.z
  let plan
  if(!b.source){
   const stock=geo.doorStock(bay.width,bay.height)
   if(!stock)return
   plan=planBuild(bay.x,bay.y,{...b,...stock},0,bay.wall.pose,{yaw,tilt,roll:0,base})
  }else{
   const list=item.list.map(u=>u===b.source?b.pose:u.pose),[p,q]=list
   // Rotate the finished frame, including one that already leans.
   const target=geo.rotation(yaw,tilt,0),own=geo.unit(geo.sub(q.slice(0,3),p.slice(0,3))),post=geo.unit(geo.span(p)),back=geo.cross(post,own)
   const [turn,pitch,roll]=geo.angles(v=>target([geo.dot(v,own),geo.dot(v,back),geo.dot(v,post)])).map(n=>Math.round(n*1000)/1000)
   const rotate=geo.rotation(turn,pitch,roll),foot=geo.scale(geo.add(p.slice(0,3),q.slice(0,3)),.5)
   const center=geo.add([bay.x,bay.y,base],rotate(geo.sub(geo.mid(b.pose),foot)))
   plan=planBuild(center[0],center[1],b,0,bay.wall.pose,{yaw:turn,tilt:pitch,roll,base:center[2]})
   const width=Math.hypot(...geo.sub(q.slice(0,3),p.slice(0,3)))+p[6]+q[6]
   if(Math.hypot(...geo.span(p))>bay.height+.02)plan.problem='Door is too tall · Craft a new one to fit'
   else if(width>bay.width+.01)plan.problem='Door is too wide · Craft a new one to fit'
  }
  return {...plan,doorFit:true,support:bay.wall,seat:bay.wall.pose,mode:'Doorway',joint:geo.add([bay.x,bay.y,base],geo.add(geo.scale(along,-bay.width/2),geo.scale(bay.up,bay.height/2)))}
 }
 // A floor board or an upright board beside another one keeps its level, so
 // a floor stays flat and a board wall stays even while the ground falls
 // away. Never let a board vanish into rising ground.
 function boardLevel(X,Y,base,pin,near){
  let level=base,best=.62
  for(const t of near){
   const p=t.pose
   if(!p[12]||!structural(t))continue
   const {axes:[axis,,up],center}=geo.bounds(p),standing=pin.tilt===90
   if(standing?Math.abs(axis[2])<.999:Math.abs(up[2])<.999)continue
   const d=geo.sub([X,Y,center[2]],center),along=geo.dot(d,axis)
   if(!standing&&Math.abs(along)>Math.hypot(...geo.span(p))/2+.3)continue
   const gap=Math.hypot(...geo.sub(d,geo.scale(axis,along))),drop=Math.abs(center[2]-base)
   if(gap>p[6]*2+.16||drop>=best||center[2]<base-(standing?.6:.11))continue
   best=drop;level=center[2]
  }
  return level
 }
 function placement(x,y,b,aim){
  if(b.project?.project==='build')return planShared(x,y,b)
  if(b.project){
   b.project.problem=projectProblem(b)
   return b.project
  }
  if(b.room){
   b.room.problem=supply()<b.room.cost?'Need '+b.room.cost+' logs':checkFootprint(b.room,b)
   return b.room
  }
  const hung=geo&&shop&&doorFit(...alpine.local(s),b,aim)
  if(hung)return hung
  // Match startGrip's simulation position, including between display frames.
  if(!fine&&b.grip&&(snapMode==='Auto'||snapMode==='Off'))return dragPlacement(...alpine.local(s),b,aim)
  if(aim?.hit&&shop.isPost(aim.hit.t)){
   const contact=surfaceFit(b,aim)
   if(contact)return contact
  }
  if(!fine&&(!b.source||b.copy&&(!b.group||b.single))&&!vertical&&!b.board&&!b.lock&&!(b.kind>1)&&snapMode==='Auto'&&shop){
   const near=supports().filter(t=>Math.hypot(t.pose[0]-x,t.pose[1]-y)<(s.wings?25:18))
   let shape=b.pose||geo.pattern(b.kind||0,b.len,b.r,b.bark)[0]
   if(b.orient)shape=geo.transform([shape],geo.mid(shape),[0,0,0],geo.rotation(b.orient.yaw,b.orient.tilt,b.orient.roll))[0]
   const fit=betweenPosts(x,y,b,null,shape,near,aim)
   if(fit)return fit
  }
  // A new board or copy has no prior pickup pose. Try the same free
  // position as ground placement before a ray hit promotes it to a stack.
  if(geo&&!fine&&!vertical&&!b.board&&(!b.group||b.single)&&snapMode==='Auto'&&
     (b.copy&&b.pose?.[12]||!b.source&&b.kind===1)){
   const source=b.pose||geo.pattern(1,b.len,b.r,b.bark)[0]
   const {X,Y,dir}=beamTarget(x,y,b)
   const yaw=b.copy?(pad.using?(s.yaw-b.turnStart)*360/tau:0):pad.using?s.yaw*360/tau:dir*22.5
   const pin=b.orient||{yaw,tilt:0,roll:0}
   const near=supports().filter(t=>!t.board&&Math.abs(t.pose[0]-X)<32&&Math.abs(t.pose[1]-Y)<32)
   const base=b.copy?geo.mid(source)[2]:boardLevel(X,Y,foot(X,Y)-geo.bottom(geo.transform([source],[0,0,0],[0,0,0],geo.rotation(pin.yaw,pin.tilt,pin.roll))),pin,near)
   const raw=planBuild(X,Y,b,0,null,{...pin,base})
   const fit=boardPlacement(b,raw,near,source)||cutPlacement(b,aim?.hit,raw.pose)
   if(fit)return fit
  }
  const target=surfaceFit(b,aim)
  if(target)return target
  if(b.source&&!fine&&(b.lock||!b.orient&&b.walls?.b)){
   const z=b.lock?.base??geo.mid(b.pose)[2]
   // The locked plane can be over the player's head.
   const drop=c[21]+1.72+(s.jump||0)-(s.crouch||0)-z
   const d=Math.min(buildReach(),Math.max(.42,drop<0?drop/Math.tan(Math.min(-.04,s.tilt||0)):drop/Math.tan(Math.max(.04,s.tilt||0))))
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
  if(b.board||b.group||b.source?.rig||!vertical&&b.kind!==2&&!b.source&&!b.orient&&!fine)return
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
 // Recipes live in the pack until placed. Keep transient contact and
 // references to other world objects out of the saved pack.
 let craftGrip
 function slideRecipe(b,X,Y,dir){
  const state=craftGrip
  if(!state?.clear||state.item!==b)return
  const angle=b.orient?.yaw??(b.copy?pad.using?(s.yaw-b.turnStart)*360/tau:0:Math.round(dir*22.5)%360)
  const angles={yaw:angle+state.angles.yaw,tilt:state.clear.pitch,roll:state.clear.roll}
  X+=state.dx;Y+=state.dy
  const near=[]
  for(const t of beams.values())if(t.stage===3&&!t.board&&Math.abs(t.pose[0]-X)<24&&Math.abs(t.pose[1]-Y)<24)near.push(t)
  if(!near.length&&!state.contact)return
  const plan=planBuild(X,Y,b,0,null,{...angles,base:state.clear.base})
  const slide=wallSlide(b,plan,near,state,angles)
  if(slide){state.contact=true;return slide}
  if(!state.contact)return
  // Keep the turn while withdrawing. Resume ordinary ground support
  // when leaving the wall. Adjust or Snap Off releases the correction.
  const lifted=planBuild(X,Y,{...b,orient:angles},dir,null)
  lifted.problem=checkFootprint(lifted,b)
  return lifted
 }
 function beamTarget(x,y,b){
  const dir=vertical?16:fine?fine.yaw/22.5:Math.round(s.yaw*16/tau)&15
  const d=Math.max(s.swim?.9:1.45,Math.min(s.swim?2.85:floorReach(),(s.swim?.46:1.68+(s.wings?s.jump||0:0))/Math.tan(Math.max(.12,s.tilt||0))))
  let X=fine?fine.x:Math.round((x+Math.sin(s.yaw)*d)*100)/100,Y=fine?fine.y:Math.round((y+Math.cos(s.yaw)*d)*100)/100
  // On a slope the view meets the ground nearer or farther than on a flat
  // floor. Follow the ground so the wood lands under the crosshair.
  if(!fine&&!s.swim&&!s.wings&&(s.tilt||0)>.12){
   const eye=c[21]+1.68+(s.jump||0),far=floorReach(),slope=Math.tan(s.tilt)
   let run=d
   for(let i=0;i<4;i++){
    const rise=foot(x+Math.sin(s.yaw)*run,y+Math.cos(s.yaw)*run)-c[21]
    if(Math.abs(rise)<.02||Math.abs(rise)>1.4)break
    run=Math.max(1.45,Math.min(far,(run+(eye-c[21]-rise)/slope)/2))
   }
   if(run!==d){X=Math.round((x+Math.sin(s.yaw)*run)*100)/100;Y=Math.round((y+Math.cos(s.yaw)*run)*100)/100}
  }
  if(!fine&&!s.swim&&typeof timberFootAim==='function'){
   const ray=!pad.using&&buildCursor?.item===b?carryRay(x,y,b):null
   const foot=timberFootAim(x,y,1.72+(s.jump||0)-(s.crouch||0),s.yaw,s.tilt||0,ray)
   if(foot&&Math.hypot(foot.x-x,foot.y-y)<=floorReach()){
    X+=(foot.x-X)*foot.weight
    Y+=(foot.y-Y)*foot.weight
   }
  }
  return {X,Y,dir}
 }
 function beamAt(x,y,b,shift){
  let {X,Y,dir}=beamTarget(x,y,b)
  let seat=null,support=null,best=Infinity,contact
  if(shift){X+=shift[0];Y+=shift[1]}
  const aimX=X,aimY=Y
  // A freshly stripped stem is also a valid support, before its first lift.
  function consider(t,p){
   if(!b.copy&&(t===b.source||b.group&&t.group===b.group)||t.stage!==3||Math.abs(x-p[0])>27||Math.abs(y-p[1])>27)return
   const hit=sight(p,x,y,(s.wings?13:5.4)+18*lookUp(),.32)
   if(!hit||hit.score>=best)return
   best=hit.score;seat=p;support=t;contact=hit
  }
  if(!fine&&(!b.orient||snapMode!=='Auto')&&snapMode!=='Off'){
   for(const t of beams.values())consider(t,t.pose)
   for(const t of fallen.values())if(t.stage===3&&!lifted(t)&&Math.abs(x-t.x)<27&&Math.abs(y-t.y)<27)
    consider(t,trunkPose(t).slice(0,9))
  }
  const post=postAt(x,y,X,Y,b,dir,contact)
  if(post)return post
  if(!fine&&snapMode==='Auto'&&craftGrip?.item===b){
   const slide=slideRecipe(b,X,Y,dir)
   if(slide)return slide
  }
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
   // The broad assist volume includes the floor in front of the bottom
   // row. Stay beside it instead of promoting that miss to the roof.
   const lowAim=!b.copy&&!b.group&&!(b.kind>1)&&Math.abs(seat[5]-seat[2])<.025&&
    c[21]+1.72+(s.jump||0)-(s.crouch||0)-contact.d*Math.tan(s.tilt||0)<seat[2]-.04
   const want=snapMode==='Auto'?(b.flat||lowAim?'Side':f<.085||f>.915?b.walls&&!b.walls.b?'Corner':'Extend':'Stack'):snapMode
   const toward=timberSide(geo,seat,[x,y],lowAim?null:contact.aim)
   const step=want==='Stack'&&courseRise(support)
   const edge=timberEdge(geo,support,want,flip,[x,y],toward,step)
   if(edge!==support){
    const q=edge.pose,line=geo.span(q)
    f=sat(geo.dot(geo.sub(geo.at(seat,f),q),line)/geo.dot(line,line))
    support=edge;seat=q
   }
   const fit=timberSnap(geo,seat,f,b,want,flip,[x,y],toward,step)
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
  if(!seat&&!pin&&shop&&!s.swim&&foot(X,Y)>=0){
   const yaw=b.kind>1||!pad.using?Math.round(dir*22.5)%360:s.yaw*360/tau
   const level=levelFooting(X,Y,yaw,b)
   if(level)return finish(planBuild(X,Y,b,dir,null,level))
  }
  if(pad.using&&!pin&&!vertical&&!b.board&&!seat&&!b.source&&!b.orient&&!(b.kind>1)&&!s.swim&&foot(X,Y)>=0)return finish(planBuild(X,Y,b,s.yaw*16/tau,null))
  if(b.source||b.kind||pin&&!vertical&&!b.board&&(!Number.isInteger(pin.tilt)||!Number.isInteger(pin.yaw)||Math.abs(Math.sin(pin.tilt*tau/360))>.5))return finish(planBuild(X,Y,b,dir,seat,pin))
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
  if(sawActive()&&eligible()&&(k==='BracketLeft'||k==='BracketRight'))
   return sawKey(k==='BracketLeft'?'less':'more')
  if(!carrying()||!axeOut()||!eligible()||panel||paused)return false
  if(postLock){
   if(k==='ArrowUp'||k==='ArrowDown')return slidePosts(k==='ArrowUp'?1:-1,small)
   return ['ArrowLeft','ArrowRight','BracketLeft','BracketRight','Home','KeyR','Comma','Period','Quote','Semicolon'].includes(k)
  }
  if(moving?.project){
   if(['mill','window','build'].includes(moving.project.project)&&(k==='ArrowUp'||k==='ArrowDown')){
    projectAction(k==='ArrowUp'?'up':'down');return true
   }
   if(moving.project.project==='build'&&k.startsWith('Bracket')){projectAction(k);return true}
   if(k==='ArrowLeft'||k==='ArrowRight'){projectAction(k==='ArrowLeft'?'left':'right');return true}
   return false
  }
  if(moving?.pin){
   if(['ArrowLeft','ArrowRight','BracketLeft','BracketRight'].includes(k)){
    moving.pin.turn+=(k.endsWith('Left')?-1:1)*(small?1:5)
    return true
   }
   return false
  }
  if(moving?.room)return false
  if((k==='ArrowUp'||k==='ArrowDown')&&changeCourse(k==='ArrowUp'?1:-1))return true
  if(chooseDriven(k))return true
  if(k==='ArrowUp'&&centerGrip())return true
  if(k==='Home'&&moving){faceMe();return true}
  if(k==='KeyR'&&fine){
   if(moving?.lock)moving.lock={base:fine.base+fine.raise/100,yaw:fine.yaw,tilt:fine.tilt,roll:fine.roll}
   if(moving?.grip){
    startGrip(moving,fine)
    moving.grip.started=true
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
  if((side||along)&&Math.hypot(X-x,Y-y)<(buildReach())){fine.x=X;fine.y=Y}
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
 // Animations live on the members they actually move. Only the final
 // state belongs to the world journal. Replaying a save never starts a sound.
 let sitting=null,measured=null,gesture=null,nearDoor=null
 const actionsByItem={
  craftTable:'Craft',workTable:'Craft',fieldTable:'Craft',
  hallTable:'Craft',trestle:'Craft',sideTable:'Craft',lowTable:'Craft',potting:'Craft',writing:'Craft',
  stall:'Backpack',planter:'Backpack',cart:'Backpack',bookcase:'Field guide',birdhouse:'Field guide',
  kennel:'Companions',shelter:'Zoo map',signpost:'Write sign',bed:'Rest',bunk:'Rest'
 }
 function penId(item){return scope()+'/'+item.list[0].key}
 function surveyPen(id){
  const slash=id.lastIndexOf('/')
  if(id.slice(0,slash)!==scope())return false
  return animalPen.survey(beams.get(id.slice(slash+1)),shop,beams,geo)
 }
 function habitatMenu(item){
  const id=penId(item),pen=surveyPen(id)
  if(!pen)return notify('Needs an intact, upright pen · Check fence and gate')
  const roster=companions.keeper(id,pen),pet=roster.resident
  const needs=pet?animalPen.needs(lifeProfiles[pet.type]):animalPen.facilities.map(k=>[k,''])
  const score=needs.filter(([k])=>pen.features.has(k)).length
  const done=()=>menu(false)
  const items=[]
  if(pet){
   items.push({name:'Let out',icon:'paw',note:pet.exiting?'Leaving through gate':pet.name+' · Follow me',disabled:pet.exiting,
    choose:()=>{done();roster.release()}})
  }else{
   const pets=roster.available.map(r=>({name:r.name,icon:'paw',note:species[r.type]+' · Move in',
    choose:()=>{done();roster.assign(r)}}))
   const page=list=>list.length<=8?list:[...list.slice(0,7),{name:'More pets',icon:'paw',children:page(list.slice(7))}]
   items.push({name:'Move in',icon:'paw',note:pets.length?'Choose one companion':'Adopt a nearby land animal',disabled:!pets.length,children:page(pets)})
  }
  const gate=item.list[pen.gate.ids[0]],use=shop.mechanism(gate)
  if(use)items.push({name:use.label,art:()=>craftPicture('gate'),note:pet?.activity||'Main entrance',choose:()=>{done();useFurniture(gate,use)}})
  for(const [key,verb] of needs){
   const has=pen.features.has(key),plan=pen.installed.get(key)||(pet&&animalPen.preferred(lifeProfiles[pet.type],key))||key
   const {name,needs:price}=byKey.get(plan)
   items.push({name:(has?'✓ ':'')+name,art:()=>craftPicture(plan),
    note:(verb?verb+' · ':'')+(has?'Ready':(affords(price)?'Make · ':'Need ')+makings.price(price)),
    disabled:has||!affords(price),choose:()=>{done();$('make'+plan).click()}})
  }
  menu(true);$('menu').close()
  const happy=pet?.settled&&score===needs.length&&!pen.gate.open
  itemDial.show({title:pet?pet.name+' · '+score+'/'+needs.length+' needs'+(happy?' · Happy':''):item.name+' · One resident',
   items,detail:pet?(pet.activity||'Settling in'):'Choose a companion',exit:done,listName:'Crafting',list:()=>{done();backpack()}})
 }
 // A table is a set of physical boards. Only surviving horizontal
 // boards accept work. Keep each anchor local to the supporting board.
 function counterAt(t,x,y){
  if(!t?.item||t.stage!==3||lifted(t)||!t.pose?.[12]||
     actionsByItem[t.item.key]!=='Craft'&&t.item.key!=='stall')return
  const p=t.pose,z=geo.floor(p,x,y)
  if(!Number.isFinite(z))return
  const a=Math.atan2(p[4]-p[1],p[3]-p[0]),u=Math.cos(a),v=Math.sin(a)
  const dx=x-p[0],dy=y-p[1]
  return {x,y,z,anchor:[t.key,dx*u+dy*v,dy*u-dx*v],a}
 }
 function counterAnchor([key,i,j]){
  const t=beams.get(key),p=t?.pose
  if(!p)return
  // Moving furniture is a ghost until placement. Carry its contents
  // visually without detaching them or saving the provisional positions.
  if(lifted(t)){
   const pose=preview?.poses?.[shop.parts(moving.source).indexOf(t)]||p
   const a=Math.atan2(pose[4]-pose[1],pose[3]-pose[0])
   const x=pose[0]+i*Math.cos(a)-j*Math.sin(a),y=pose[1]+i*Math.sin(a)+j*Math.cos(a)
   return {x,y,z:geo.floor(pose,x,y)??pose[2]+pose[12],a,preview:true}
  }
  const a=Math.atan2(p[4]-p[1],p[3]-p[0])
  return counterAt(t,p[0]+i*Math.cos(a)-j*Math.sin(a),p[1]+i*Math.sin(a)+j*Math.cos(a))
 }
 // The anchor belongs to one board, but an action can use the whole
 // surviving worktop of that piece of furniture, even after rotation.
 function sameCounter(a,b){
  const item=a&&beams.get(a[0])?.item
  return !!item&&!!b&&beams.get(b[0])?.item===item
 }
 function counterTop(anchor){
  const target=counterAnchor(anchor),item=beams.get(anchor[0])?.item
  if(!target||!item)return []
  // Work in tabletop coordinates. Merge only adjacent, equal-length
  // slats. A removed board splits the support into two distinct strips.
  const ux=Math.cos(target.a),uy=Math.sin(target.a)
  const rows=[],seats=[]
  for(const t of item.list){
   const p=t?.pose
   if(!p?.[12]||t.item!==item||Math.abs(p[5]-p[2])>.06)continue
   const dx=(p[3]-p[0])/2,dy=(p[4]-p[1])/2
   if(Math.abs(dy*ux-dx*uy)>.003)continue
   const mid=counterAt(t,p[0]+dx,p[1]+dy)
   if(!mid||Math.abs(mid.z-target.z)>.025)continue
   const x=mid.x-target.x,y=mid.y-target.y
   rows.push({t,c:x*ux+y*uy,v:y*ux-x*uy,w:Math.hypot(dx,dy),h:p[6]})
  }
  rows.sort((a,b)=>a.v-b.v)
  const point=(row,i,j)=>counterAt(row.t,target.x+i*ux-j*uy,target.y+i*uy+j*ux)
  for(const [index,row] of rows.entries()){
   let low=row.v-row.h,high=row.v+row.h
   for(const step of [-1,1]){
    for(let i=index+step;rows[i];i+=step){
     const b=rows[i]
     if(Math.abs(b.c-row.c)+Math.abs(b.w-row.w)>.003)continue
     if(b.v+b.h<low-.012||b.v-b.h>high+.012)break
     low=Math.min(low,b.v-b.h);high=Math.max(high,b.v+b.h)
    }
   }
   const n=Math.floor(row.w/.115),m=Math.floor(row.h/.115)
   for(let j=-m;j<=m;j++)for(let i=-n;i<=n;i++){
    const u=row.c+.115*i,v=row.v+.115*j,hit=point(row,u,v)
    if(hit)seats.push({...hit,u,v,along:row.w-Math.abs(u-row.c),across:Math.min(v-low,high-v),low:v-low,high:high-v})
   }
  }
  return seats
 }
 function counterSpot(x,y,z){
  let highest
  for(const t of beams.values()){
   if(!t.item||!t.pose||Math.abs(t.pose[0]-x)>5||Math.abs(t.pose[1]-y)>5)continue
   const hit=counterAt(t,x,y)
   if(hit&&Math.abs(hit.z-z)<.12&&(!highest||hit.z>highest.z))highest=hit
  }
  return highest
 }
 // The closest point of any worktop to something on the ground.
 function counterNear(x,y,z,reach){
  let best=reach,result
  for(const t of beams.values()){
   const p=t.pose
   if(!t.item||!p?.[12]||Math.abs(p[0]-x)>reach+7||Math.abs(p[1]-y)>reach+7)continue
   const l=Math.hypot(p[3]-p[0],p[4]-p[1])
   if(l<.05)continue
   const u=(p[3]-p[0])/l,v=(p[4]-p[1])/l
   const i=Math.max(.02,Math.min(l-.02,(x-p[0])*u+(y-p[1])*v)),j=Math.max(.02-p[6],Math.min(p[6]-.02,(y-p[1])*u-(x-p[0])*v))
   const a=p[0]+i*u-j*v,b=p[1]+i*v+j*u,d=Math.hypot(a-x,b-y)
   if(d>=best)continue
   const spot=counterAt(t,a,b)
   if(spot&&spot.z>z-.3&&spot.z<z+1.8){best=d;result=spot}
  }
  return result
 }
 function counterRay(x,y,z,dir){
  if(dir[2]>=-.025)return
  let best=3.5,result
  for(const t of beams.values()){
   const p=t.pose
   if(!t.item||!p?.[12]||Math.abs(p[0]-x)>7||Math.abs(p[1]-y)>7)continue
   const hit=timberRayHit(geo,p,[x,y,z],dir,.015)
   if(!hit||hit.depth>=best)continue
   const spot=counterAt(t,...hit.point)
   if(spot&&Math.abs(spot.z-hit.point[2])<.08){best=hit.depth;result=spot}
  }
  return result
 }
 // Rocks and bushes on a line of sight that come out of the ground. A rock
 // with ore holds fast.
 function looseSites(line,far){
  if(!m?.brushNear||scope())return []
  // Leaves can be met well before the line comes down to the soil behind them.
  const seen=new Map()
  for(let d=2,end=false;d<far+4&&!end;d+=4){
   const x=line.x+line.u*d,y=line.y+line.v*d,up=line.z+line.w*d-m.terrainLevel(x,y)
   end=up<-1.5
   if(up<4)for(const o of sitesNear(x,y))if(!o.ore&&things.beside(line,far,...o.ball))seen.set(o.key,o)
  }
  return [...seen.values()]
 }
 function gatherLoose(hit,far=false){
  if(!hit||hit.ore||!far&&hit!==siteHint||!forge.campEdit(hit.i,hit.j,[8,hit.layer,hit.rock?0:1],234))return false
  for(const [good,n] of makings.from(hit.rock?'rock':'bush','broken'))lose(good,n)
  siteHint=brush=tree=null;save()
  return true
 }
 // Doors and gates answer to a nearby walker, without a precise aim at
 // one board. The range is what an outstretched arm and a step can cover.
 const doorReach=2.1
 const swings=use=>!!use?.hinge||use?.control?.label==='gate'||use?.village!=null||!!use?.post
 const leafOf=use=>{
  const {list}=use.actor.item
  return use.hinge?list.filter(u=>u?.hinge===use.hinge):use.control.ids.map(i=>list[i])
 }
 function doorRange(use){
  const [x,y]=alpine.local(s),z=(s.feet??c[21])+(s.jump||0)
  let range=Infinity
  for(const u of leafOf(use)){
   const p=u.pose
   if(Math.min(p[2],p[5])>z+2.4||Math.max(p[2],p[5])<z-.6)continue
   const [a,b]=nearestOn(p,x,y)
   range=Math.min(range,Math.hypot(a-x,b-y))
  }
  return range
 }
 // List a door for the frame. Look toward the leaf or toward the bay
 // it closes, so an open door can be shut from the middle of its doorway.
 function considerDoor(t,x,y,list){
  const p=t.pose
  if(Math.abs(p[0]-x)>6||Math.abs(p[1]-y)>6)return
  const use=shop.mechanism(t)
  if(!use||use.actor!==t||!swings(use))return
  const range=doorRange(use)
  if(range>doorReach)return
  const mid=ids=>ids.reduce((sum,q)=>sum.map((n,i)=>n+q[i]/ids.length),[0,0,0])
  const places=[mid(leafOf(use).map(u=>geo.mid(u.pose)))]
  if(use.hinge)places.push(mid([t.item.list[0],t.item.list[1]||t.item.list[0]].map(u=>geo.mid(u.pose))))
  for(const [a,b,z] of places)list.push({t,key:t.key,x:a,y:b,z:z-1,h:2,r:.42,range,facing:.42,open:true})
 }
 // The aimed object keeps priority when it has its own action in reach.
 function currentUse(){
  const use=focus&&itemUse(focus)
  const door=nearDoor?.t
  if(door&&door!==focus&&!swings(use)&&!binding()&&!marked&&!carrying()){
   const [x,y]=alpine.local(s),[a,b]=use?nearestOn(focus.pose,x,y):[]
   const idle=!use||/^(Measure|Hide size)$/.test(use.label)||Math.hypot(a-x,b-y)>2.6
   const open=idle&&!shop.rackState(focus)&&itemUse(door)
   if(swings(open))return {t:door,use:open,near:true}
  }
  // The village's own doors answer in the same way.
  if(!swings(use)&&!binding()&&!marked&&!carrying()&&!sitting&&!s.wings&&!s.swim&&!(s.jump>.1)){
   const [x,y]=alpine.local(s),own=[globalThis.villageDoors?.use(x,y),globalThis.crossroads?.use(x,y)].filter(Boolean).sort((a,b)=>a.aim.cost-b.aim.cost)[0]
   if(own){
    const [a,b]=use?nearestOn(focus.pose,x,y):[]
    if((!use||/^(Measure|Hide size)$/.test(use.label)||Math.hypot(a-x,b-y)>own.range+.5)&&!shop.rackState(focus))return {use:own,near:true}
   }
  }
  return use?{t:focus,use}:null
 }
 function itemUse(t){
  if(!t?.item||t.stage!==3||marked||carrying())return
  const {item}=t
  const mech=shop.mechanism(t)
  if(mech&&swings(mech)&&!(doorRange(mech)<=doorReach))return
  if(mech&&item.key==='well'&&globalThis.plumbing&&!globalThis.groundId&&typeof room!=='undefined'&&!room)
   return {...mech,label:'Well & hose'}
  if(mech)return mech
  if(geo.penSizes[item.key]&&item.list[0])return {label:'Habitat'}
  if(t.control||t.hinge||item.key==='rack')return
  if(item.seat!=null&&shop.intact(t,[item.seat]))return {label:'Sit',seat:item.list[item.seat]}
  const label=actionsByItem[item.key]
  if(label&&shop.intact(t,item.list.map((_,i)=>i)))return {label}
  return {label:measured===item?'Hide size':'Measure'}
 }
 function writeSign(item){
  const dialog=$('writeSign'),input=$('signName'),post=item.list[0]
  menu(true);$('menu').close()
  input.value=item.inscription||''
  dialog.onkeydown=e=>e.stopPropagation()
  dialog.onclose=()=>menu(false)
  $('signForm').onsubmit=e=>{
   e.preventDefault()
   if(e.submitter?.id==='saveSign'){
    const text=input.value.trim()
    if(shop.lookup(post.ids)?.item!==item||!forge.campEdit(...post.ids,[28,...Array.from(text,c=>c.codePointAt(0))],234)){
     notify('Sign has moved or is gone');dialog.close();return
    }
    globalThis.worlds?.auto?.()
    notify((text||'Trail sign')+' · Map → Places')
   }
   const map=e.submitter?.id==='signMap'
   dialog.close()
   if(map){dialog.onclose=null;menu(false);$('openChart').click()}
  }
  dialog.showModal();input.select()
 }
 function useFurniture(t,use){
  const {label,control,hinge,actor,pulse}=use
  if(use.post){
   const hand=crossroads.press()
   if(!hand)return
   sound(235,.12,.05)
   gesture={start:s.time,actor:{stage:3},grip:hand,end:.45}
   return
  }
  if(use.village!=null){
   const hand=villageDoors.press(use.village)
   if(hand==='blocked')return notify('Step clear of the doorway')
   if(!hand)return
   if(hand.open)globalThis.lessons?.mark('open')
   sound(hand.open?335:225,.14,.043)
   gesture={start:s.time,actor:{stage:3},grip:hand,end:.1+.44*.62}
   return
  }
  if(label==='Well & hose')return plumbing.bore(t)
  if(label==='Write sign')return writeSign(t.item)
  if(label==='Habitat')return habitatMenu(t.item)
  if(hinge||control){
   const h=control||hinge
   if(actor.motion&&s.time<actor.motion.end)return
   const seat=pulse&&t.item.seat!=null?t.item.list[t.item.seat]:null
   if(seat&&sitDown(seat)!==true)return
   const open=!h.open,door=swings(use)
   if(door&&!open&&doorBlocked(use))return notify('Step clear of the doorway')
   if(!pulse){
    const edit=hinge?shop.payload(actor,5,...(open&&openToward(use)?[1]:[])):[26,+open]
    if(!forge.campEdit(...actor.ids,edit,234)||h.open!==open)return
   }
   if(door&&open)globalThis.lessons?.mark('open')
   const list=hinge?shop.parts(actor).filter(u=>u.hinge===hinge):control.ids.map(i=>t.item.list[i])
   // Heavy leaves take longer to get going.
   const kg=woodDensity*list.reduce((n,{pose:p})=>n+Math.hypot(...geo.span(p))*p[6]*(p[12]?4*p[12]:Math.PI*p[6]),0)
   const duration=pulse?2.4:things.swingTime(kg)
   // The glove takes hold of a door first. The leaf follows the hand.
   const wait=door?.1:0,start=s.time+(seat?sitting.approach+.39:wait)
   const motion={actor,h,open,start,end:start+duration,duration,slow:Math.min(1,kg/60)}
   for(const u of list)u.motion=motion
   if(t.item.key==='belfry'){
    for(const f of [392,784,1177])sound(f,2,.09)
   }else sound(pulse?236:open?335:225,.14,.043)
   dirty=true
   if(!seat)gesture={start:s.time,actor,grip:pulse?null:gripFor(use),end:pulse?.48:wait+duration*.62}
   return
  }
  if(use.seat)return sitDown(use.seat)
  if(label==='Craft'||label==='Backpack'){backpack(label==='Craft');return}
  const page={'Field guide':'guideBook',Companions:'bonds','Zoo map':'zoo',Map:'chartPanel'}[label]
  if(page==='zoo')return park.directory()
  if(page==='chartPanel')return $('openChart').click()
  if(page)return openPanel(page)
  if(label==='Rest'){
   if(joined||skyRules.dayLock)return notify('Time is locked in this world')
   skyTime.rest(s,night?9:21)
   notify(night?'Rested until morning':'Rested until night')
   return
  }
  measured=measured===t.item?null:t.item
 }
 function furniturePose(u){
  const a=u.motion
  if(!a)return u.pose
  const use=shop.mechanism(a.actor)
  dirty=true
  if(s.time>=a.end||!(use?.control===a.h||use?.hinge===a.h)||
     u.group!==a.actor.group||u.stage!==3){
   delete u.motion;return u.pose
  }
  const h=a.h
  if(s.time<a.start&&(h.mode==='rock'||h.mode==='pulse'))return u.pose
  const t=(s.time-a.start)/a.duration,ease=progress(a)
  const amount=h.mode==='rock'?Math.sin(t*Math.PI*6)*(1-t)**1.4:
   h.mode==='pulse'?ease:(a.open?-1:1)*(1-ease)
  return shop.motionPose(u.pose,h.axis||h.ends,h.angle??(h.back?-1:1)*Math.PI/2,amount)
 }
 // Swing a hinged leaf away from whoever opens it, unless something
 // stands on that side only.
 function openToward(use){
  const h=use.hinge,leaf=leafOf(use),grip=leaf.find(u=>!u.pose[12])
  if(!grip)return false
  const [x,y]=alpine.local(s),out=geo.unit(geo.span(grip.pose))
  const behind=geo.dot(geo.sub([x,y,0],[grip.pose[0],grip.pose[1],0]),[out[0],out[1],0])<-.1
  const own=new Set(shop.parts(use.actor).filter(u=>u.item===use.actor.item))
  const near=[...beams.values()].filter(u=>u.stage===3&&!own.has(u)&&Math.abs(u.pose[0]-x)<9&&Math.abs(u.pose[1]-y)<9)
  const blocked=back=>leaf.some(u=>{
   const p=shop.motionPose(u.pose,h.ends,Math.PI/2,back?-1:1)
   return near.some(q=>geo.touching(p,q.pose,-.03))
  })
  return behind!==(blocked(behind)&&!blocked(!behind))
 }
 // Never shut a door through the person standing in it.
 function doorBlocked(use){
  const h=use.hinge||use.control,[x,y]=alpine.local(s),z=(s.feet??c[21])+(s.jump||0)
  return leafOf(use).some(u=>{
   const p=shop.motionPose(u.pose,h.axis||h.ends,h.angle??(h.back?-1:1)*Math.PI/2,-1)
   if(Math.min(p[2],p[5])>z+1.78||Math.max(p[2],p[5])<z+.2)return false
   const [a,b]=nearestOn(p,x,y)
   return Math.hypot(a-x,b-y)<p[6]+.14
  })
 }
 // Find what the glove holds: this side's pull, a drawer knob, or the free
 // edge of a plain leaf. Keep the choice for the whole swing.
 function gripFor(use){
  const {item}=use.actor
  if(use.hinge){
   const [x,y]=alpine.local(s),pulls=leafOf(use).filter(u=>!u.pose[12])
   const facing=u=>{
    const out=geo.unit(geo.span(u.pose))
    return geo.dot(geo.sub([x,y,0],[u.pose[0],u.pose[1],0]),[out[0],out[1],0])
   }
   const u=pulls.sort((a,b)=>facing(b)-facing(a))[0]
   if(!u)return
   return facing(u)>-.12?{u,f:.85}:{u,f:-1.35}
  }
  const list=use.control.ids.map(i=>item.list[i])
  if(!swings(use))return {u:list.at(-1),f:.5}
  const pivot=use.control.axis
  let best,far=-1
  for(const u of list)for(const f of [0,1]){
   const p=geo.at(u.pose,f),d=Math.hypot(p[0]-pivot[0],p[1]-pivot[1])-Math.abs(p[2]-pivot[2]-1)*.5
   if(d>far){far=d;best={u,f}}
  }
  return best
 }
 // Probe once per wheel, not once per spoke. The moving water that turns
 // the paddles remains in the channel. Only the pump intake spends water.
 const wheelReadings=new WeakMap()
 function wheelDrive(item){
  const axle=item.list[40]
  const pose=axle?.pose
  if(!pose||!m?.waterMotion)return
  const now=s.time
  let a=wheelReadings.get(item)
  if(!a||a.pose!==pose||a.time>now){
   a={pose,time:now,next:-1,phase:0,rpm:0,power:0}
   wheelReadings.set(item,a)
  }
  if(a.time!==now){
   a.phase=(a.phase+a.rpm*(now-a.time)/60)%1
   a.time=now
  }
  if(now<a.next)return a
  a.next=now+.18
  a.power=a.rpm=0
  if(lifted(axle)||!shop.mechanism(axle))return a
  const [x,y,z]=geo.mid(pose),axis=geo.unit(geo.span(pose))
  const address=m.waterMotion(x,y,z-1.3)
  const [level,depth,east,north]=new Float32Array(m.memory.buffer,address,4)
  const immersion=Math.min(level-z+1.305,depth,z+1.305-level)
  if(immersion<=0)return a
  const current=(north*axis[0]-east*axis[1])*sat(immersion/.32)
  a.rpm=60*current/(1.16*tau)
  a.power=sat((Math.abs(current)/1.25)**3)
  return a
 }
 function wellPose(arg){
  const t=typeof arg==='string'?beams.get(arg):arg
  if(t?.item?.key!=='well')return
  const actor=shop.mechanism(t)?.actor
  if(!actor)return
  const p=actor.pose,[x,y,z]=geo.mid(p)
  return {id:timberId(actor.ids),x,y,z:z-1.4,yaw:Math.atan2(p[4]-p[1],p[3]-p[0])}
 }
 function windWell(id){
  const t=beams.get(id),use=t&&shop.mechanism(t)
  if(use)useFurniture(t,use)
 }
 function wheelPower(x,y){
  let power=0
  for(const t of beams.values()){
   if(t.item?.key!=='wheel'||t!==t.item.list[40]||t.stage!==3)continue
   const [u,v]=geo.mid(t.pose)
   if(Math.hypot(x-u,y-v)<=6)power=Math.max(power,wheelDrive(t.item)?.power||0)
  }
  return power
 }
 function wheelPose(t,p){
  const drive=wheelDrive(t.item)
  if(!drive?.phase)return p
  if(drive.rpm)dirty=true
  return shop.motionPose(p,t.control.axis,tau,drive.phase)
 }
 // The crank is part of the well spindle. Keep the saved recipe's
 // member order and follow its rotation even after moving the well.
 function crank(u,p,draw){
  if(!shop.mechanism(u))return
  const end=p.slice(3,6),axis=geo.unit(geo.span(p))
  const post=u.item.list[36]
  const up=geo.unit(geo.span(post.pose))
  const handle=geo.add(end,geo.scale(up,.32))
  const bar=[...end,...handle,.045,u.bark,4]
  const arm=u.motion?shop.motionPose(bar,u.control.axis,u.control.angle,progress(u.motion)):bar
  draw(arm)
  const start=arm.slice(3,6)
  draw([...start,...geo.add(start,geo.scale(axis,.19)),.048,0xc9894a,4])
 }
 function progress(motion){
  const t=sat((s.time-motion.start)/motion.duration)
  return things.ease(t,motion.slow)
 }
 function drawerTray(u,p,draw){
  const h=u.control
  if(h?.mode!=='slide'||u.item.list[h.ids[0]]!==u||!shop.mechanism(u))return
  const dir=geo.unit(geo.span(h.axis))
  const depth=geo.dot(dir,geo.sub(geo.mid(p),geo.mid(u.pose)))+(h.open?Math.hypot(...geo.span(h.axis)):0)
  if(depth<.012)return
  const across=geo.unit(geo.span(p)),up=geo.cross(dir,across)
  const width=Math.hypot(...geo.span(p))/2-.02
  const bottom=geo.add(geo.mid(p),geo.scale(up,-p[12]+.025))
  const front=geo.add(bottom,geo.scale(dir,-p[6])),back=geo.add(front,geo.scale(dir,-depth))
  const board=(a,b,r,d,t)=>draw([...a,...b,r,u.bark,4,...d,t])
  board(front,back,width,across,.016)
  for(const sign of [-1,1]){
   const delta=geo.add(geo.scale(across,sign*(width-.015)),geo.scale(up,p[12]*.65))
   board(geo.add(front,delta),geo.add(back,delta),.015,across,p[12]*.63)
  }
 }
 function measureItem(t){
  const list=t.item.list.filter(u=>u?.stage===3&&(u===t||t.group&&t.group===u.group))
  const boxes=list.map(u=>geo.bounds(u.pose))
  const size=[[1,0,0],[0,1,0],[0,0,1]].map(n=>{
   let low=Infinity,high=-Infinity
   for(const box of boxes){
    const a=geo.dot(n,box.center),r=box.extent(n)
    low=Math.min(low,a-r);high=Math.max(high,a+r)
   }
   return (high-low).toFixed(2)
  })
  return size.join(' × ')+' m · '+list.length+' / '+t.item.list.length+' pieces'
 }
 // The player keeps a collision-safe standing spot. The displayed body walks
 // up to the seat, turns, and sits. Reverse that path on stand, even mid-sit.
 function sitDown(board){
  if(!board||s.wings||s.riding||s.swim||s.climb||s.falling||s.jump>.1)return notify('Stand on the ground to sit')
  const p=board.pose,front=geo.scale(p.slice(9,12),-1)
  if(!p[12]||!board.group||Math.abs(front[2])>.18||Math.abs(p[5]-p[2])>.2||geo.cross(geo.span(p),p.slice(9,12))[2]<=0)return notify('Set the seat upright first')
  const [x,y]=alpine.local(s),point=geo.mid(p)
  const distance=Math.hypot(x-point[0],y-point[1])
  if(distance>3.5)return notify('Move closer to the seat')
  releaseAxe()
  s.scoped=false
  s.east=s.north=s.v=0
  const approach=.27+distance*.14
  sitting={board,lat:s.lat,lon:s.lon,group:board.group,start:s.time,yaw:s.yaw,approach,distance,third:true,tilt:s.tilt}
  notify('Move to stand')
  return true
 }
 function seatTime(a){
  return a.leave==null?Math.min(a.approach+.44,Math.max(0,s.time-a.start)):a.from-(s.time-a.leave)*1.45
 }
 function standUp(){
  const a=sitting
  if(a&&a.leave==null){a.from=seatTime(a);a.leave=s.time;a.exitYaw=s.yaw}
 }
 function seatStep(q,dt,input){
  const a=sitting
  if(!a||q!==s)return false
  if(input.forward||input.side||s.jv>0)standUp()
  if(a.leave!=null&&seatTime(a)<=0){sitting=null;return false}
  if(a.leave==null&&Math.abs(s.tilt-a.tilt)<.001&&s.time-a.start<a.approach){
   s.tilt=a.tilt=mix(s.tilt,.22,1-Math.exp(-dt*6))
  }
  if(s.wings||s.riding||s.swim||s.climb||s.falling||s.jv>0){sitting=null;return false}
  return true
 }
 // The seated body as it is drawn: its place, eye height and heading.
 function seatPose(){
  if(!sitting)return
  const p={lat:s.lat,lon:s.lon,h:1.72,yaw:s.yaw,feet:s.feet}
  seatView(p)
  return p.sitting&&{...p.sitting,lat:p.lat,lon:p.lon,h:p.h,yaw:p.yaw+p.sitting.angle}
 }
 function seatView(p){
  const a=sitting
  if(!a)return
  const {board,lat,lon,group,approach,distance}=a
  if(!eligible()||s.wings||s.jump>.1||s.swim||s.climb||carrying()||s.time<a.start||
     board.stage!==3||!group||board.group!==group||shop.lookup(board.ids)!==board||
     Math.hypot(s.lat-lat,s.lon-lon)*R>.045){sitting=null;return}
  const t=seatTime(a)
  if(t<=0&&a.leave!=null){sitting=null;return}
  // Use the animated slat's axes so the sitter follows the rocker or swing.
  const q=furniturePose(board),[x,y,z]=geo.mid(q)
  const walk=smooth(0,approach,t),turn=smooth(approach*.44,approach+.13,t)
  const fold=smooth(approach,approach+.44,t),camera=smooth(0,.34,t)
  const shortest=v=>Math.atan2(Math.sin(v),Math.cos(v))
  const seatYaw=Math.atan2(-q[9],-q[10])
  // During stand-up turn toward the current view. Interpolate the
  // relative angle to avoid flipping turn direction across north.
  const entry=shortest(a.yaw-seatYaw)
  const exit=a.leave==null?entry:mix(entry,shortest(a.exitYaw-seatYaw),smooth(a.from,0,t))
  const heading=seatYaw+exit*(1-turn)
  const angle=shortest(heading-p.yaw)
  const forward=.44-.36*fold
  const gait=Math.sin(Math.PI*walk)*Math.min(1,distance*1.5)
  p.lat=mix(p.lat,HOME_LAT+(y-forward*q[10])/R,walk)
  p.lon=mix(p.lon,HOME_LON+(x-forward*q[9])/(R*Math.cos(HOME_LAT)),walk)
  p.h=mix(p.h,z+q[12]+.96-(p.feet||0),fold)+.026*gait*Math.sin(2*t*12)
  // Leave the soles on the floor within leg reach. On a tall swing
  // the feet hang freely instead of stretching to the ground.
  const floor=foot(x-.42*q[9],y-.42*q[10])
  const drop=Math.max(.38,Math.min(.54,z+q[12]+.037-floor))
  p.sitting={fold,drop,camera,angle,phase:walk*Math.PI*Math.max(1,Math.round(distance/.61)),gait,
   lean:.18*Math.sin(Math.PI*fold)+Math.asin(q[11])*fold,glance:-.58*Math.sin(angle)*fold}
 }
 // Up copies just the aimed course. Moving the view frees the preview
 // for ordinary placement. C retains the existing group-copy command.
 function stackableLog(t){
  return t?.stage===3&&shop.canCopy(t)&&!t.rack&&!t.hinge&&!t.board&&
    !t.pose[12]&&Math.abs(geo.unit(geo.span(t.pose))[2])<.25
 }
 // Use the broad face as the stacking plane. A closed frame can have
 // many headings and several courses, but has one shared face normal.
 function plankLayer(t,one=onePiece){
  if(!t?.pose?.[12]||t.stage!==3||!shop.canCopy(t))return
  const parts=one?[t]:shop.parts(t),up=geo.bounds(t.pose).axes[2]
  if(Math.abs(up[2])<.95)return
  const normal=up[2]>0?up:geo.scale(up,-1)
  let low=Infinity,high=-Infinity
  for(const u of parts){
   const p=u.pose
   if(!p?.[12]||u.stage!==3||u.item&&u.item.key!=='sawn'||u.rack||u.hinge||u.rig||u.board||u.stock)return
   const box=geo.bounds(p)
   if(Math.abs(geo.dot(normal,box.axes[2]))<.99999)return
   const h=geo.dot(normal,box.center),r=box.extent(normal)
   low=Math.min(low,h-r);high=Math.max(high,h+r)
  }
  return geo.scale(normal,high-low)
 }
 // Aiming at a low course should keep building at the top. Only climb
 // contiguous copies of this same footprint. A stray beam is a blocker.
 function topLayer(t,step,one=onePiece){
  const parts=u=>one?[u]:shop.parts(u)
  const base=parts(t),index=base.indexOf(t),levels=new Map()
  const matches=(u,v,offset)=>{
   const a=u.pose,b=v.pose
   return [6,9,10,11,12,13].every(i=>(a[i]||0)===(b[i]||0))&&
    offset.every((d,i)=>Math.abs(b[i]-a[i]-d)<.002&&Math.abs(b[i+3]-a[i+3]-d)<.002)
  }
  for(const u of beams.values()){
   if(u.stage!==3||!u.pose?.[12]||u.pose[2]<=t.pose[2]||!one&&u.group?.size!==t.group?.size)continue
   const n=Math.round((u.pose[2]-t.pose[2])/step[2])
   if(n<1||!matches(t,u,geo.scale(step,n))||!plankLayer(u,one))continue
   const list=parts(u),offset=geo.sub(geo.mid(u.pose),geo.mid(t.pose))
   if(list[index]===u&&base.every((v,i)=>matches(v,list[i],offset)))levels.set(n,u)
  }
  let top=t
  for(let n=1;levels.has(n);n++)top=levels.get(n)
  return top
 }
 let repeatLayer=null
 function layerTarget(){
  const a=repeatLayer
  if(!a)return
  const [x,y]=alpine.local(s)
  if(!axeOut()||marked||Math.abs(a.z-c[21])>.15||a.single!==onePiece||a.source.stage!==3||
     a.source.pose!==a.pose||a.source.group!==a.group||shop.lookup(a.source.ids)!==a.source||
     Math.hypot(x-a.x,y-a.y)>.12||Math.abs(s.tilt-a.tilt)>.025||
     Math.abs(Math.sin((s.yaw-a.yaw)/2))>.0125){
   repeatLayer=null;return
  }
  return a.source
 }
 // One log of a building, as opposed to a whole chest, rack or door.
 const canCopyOne=()=>!!(focus?.group&&structural(focus)&&!focus.hinge&&!focus.rack&&shop.canCopy(focus))
 function canStack(){
  return snapMode!=='Off'&&(stackableLog(focus)||['Auto','Stack'].includes(snapMode)&&!!(layerTarget()||plankLayer(focus)))
 }
 function plankStack(b,a,direction){
  const step=geo.scale(a.layer,direction)
  const [u,v,base]=geo.add(geo.mid(b.pose),step)
  const plan=planBuild(u,v,b,0,b.pose,{yaw:0,tilt:0,roll:0,base})
  // A level wall may start in the soil of a slope. It can go on upwards.
  const lift=groundLift(plan.poses)
  if(lift>.02&&(direction<0||lift>groundLift(plan.poses.map(p=>[...geo.sub(p.slice(0,3),step),...geo.sub(p.slice(3,6),step),...p.slice(6)]))))plan.problem='Ground in the way · ↑ Above'
  // Reject penetration, including a cross beam through the far wall.
  // Cull by height and footprint before testing the bevels.
  const low=[Infinity,Infinity,Infinity],high=[-Infinity,-Infinity,-Infinity]
  const boxes=plan.poses.map(p=>{
   const {center,extent}=geo.bounds(p)
   const r=[extent([1,0,0]),extent([0,1,0]),extent([0,0,1])]
   for(let i=0;i<3;i++){
    low[i]=Math.min(low[i],center[i]-r[i]);high[i]=Math.max(high[i],center[i]+r[i])
   }
   return {p,center,r}
  })
  for(const t of beams.values()){
   const p=t.pose
   if(t.stage!==3||!p)continue
   const r=p[6]+(p[12]||0)
   if(low[2]>Math.max(p[2],p[5])+r||high[2]<Math.min(p[2],p[5])-r||
      low[0]>Math.max(p[0],p[3])+r||high[0]<Math.min(p[0],p[3])-r||
      low[1]>Math.max(p[1],p[4])+r||high[1]<Math.min(p[1],p[4])-r)continue
   if(boxes.some(q=>q.center.every((v,i)=>v+q.r[i]+r>=Math.min(p[i],p[i+3])&&
      v-q.r[i]-r<=Math.max(p[i],p[i+3]))&&geo.touching(p,q.p,-.002))){
    plan.problem='Layer blocked · Move the copy to aim';break
   }
  }
  return {...plan,mode:direction===1?'Stack':'Below',course:b.source,stack:true,layer:true}
 }
 // Find actual end contacts, including a sill placed before binding.
 // A house group can contain many other posts and perpendicular walls.
 function coursePosts(rail){
  const p=rail.pose,ends=[geo.at(p,0),geo.at(p,1)]
  const axis=geo.unit(geo.span(p)),dir=geo.unit([axis[0],axis[1],0])
  const pair=[],dist=[.035,.035]
  let side
  for(const t of beams.values()){
   const q=t.pose
   if(t===rail||!q||Math.abs(q[0]-p[0])>34||Math.abs(q[1]-p[1])>34||!shop.isPost(t))continue
   for(const [i,tip] of ends.entries()){
    if(tip[2]<Math.min(q[2],q[5])-.001||tip[2]>Math.max(q[2],q[5])+.001)continue
    const delta=geo.sub(geo.postAt(q,tip[2]),tip)
    if(Math.hypot(...delta)>q[6]+(q[12]||0)+.18)continue
    const face=geo.add(delta,geo.scale(dir,(i?-1:1)*geo.postRadius(q,dir)))
    const gap=Math.hypot(...face)
    if(gap<dist[i]){pair[i]=t;dist[i]=gap}
   }
   if(rail.group?.has(t)&&geo.touching(p,q,.005))side=t
  }
  const posts=pair.filter(Boolean)
  return posts.length?posts:side?[side]:[]
 }
 function courseRise(rail,posts){
  if(!rail.placed||Math.abs(geo.unit(geo.span(rail.pose))[2])>.25)return
  posts??=coursePosts(rail)
  if(posts.length)return geo.courseStep(geo.unit(geo.span(rail.pose)),posts.map(t=>t.pose))
 }
 function stackPlan(x,y,b){
  const a=b.stack
  if(!a)return
  if(fine||b.lock||snapMode==='Off'||b.source.pose!==b.original||
     a.layer&&(b.orient||!['Auto','Stack'].includes(snapMode))||
     Math.hypot(a.x-x,a.y-y)>.32||Math.abs(s.tilt-a.tilt)>.09||
     Math.abs(Math.sin((s.yaw-a.yaw)/2))>.045||buildCursor?.item===b){
   b.stack=null;return
  }
  const rail=b.source,seat=rail.pose
  const direction=courseChoice?.item===b?courseChoice.direction:1
  if(a.layer)return plankStack(b,a,direction)
  const mode=direction===1?'Stack':'Below'
  const posts=coursePosts(rail)
  const step=courseRise(rail,posts)
  const fit=timberSnap(geo,seat,.5,b,mode,false,[x,y],undefined,step)
  if(!fit)return
  const [u,v,base]=fit.center
  let plan
  if(posts.length===2&&Math.abs(seat[5]-seat[2])<.002&&Math.abs(seat[6]*100-Math.round(seat[6]*100))<.001){
   const level=Math.round(base*1000)/1000
   const span=shop.postFit(...posts,level,null,seat)
   if(span&&!span.short&&!span.over)plan=railPlan(b,seat,posts,level,span)
  }
  plan??=planBuild(u,v,b,0,seat,{yaw:fit.yaw,tilt:fit.pitch,roll:fit.roll,base})
  if(groundLift(plan.poses)>.02)plan.problem='Ground in the way · ↑ Above'
  if(Math.hypot(x-u,y-v,base-(c[21]+1.72+(s.jump||0)-(s.crouch||0)))>buildReach()+.3)plan.problem='Move closer to stack'
  // A one-ended stack uses a rigid copy. Keep the new course in the
  // assembly while it touches the same post, including side-mounted rails.
  const attached=posts.some(t=>rail.group?.has(t)&&geo.touching(plan.pose,t.pose,.005))
  return {...plan,mode,support:rail,course:rail,joint:plan.joint||fit.joint,stack:true,attached}
 }
 function followStack(log,f=.5){
  if(!log?.pose)return
  const [x,y]=alpine.local(s),[u,v,z]=geo.at(log.pose,f)
  const d=Math.hypot(u-x,v-y)
  if(d<.12)return
  s.yaw=Math.atan2(u-x,v-y)
  s.tilt=Math.max(-1.44,Math.min(1.54,Math.atan2(c[21]+1.72+(s.jump||0)-(s.crouch||0)-z,d)))
  buildCursor=null
 }
 function joinKey(k,dragLoose=false){
  if(!shop||swing)return false
  if(k==='Backspace'&&(moving||marked)){
   if(moving?.project){projectAction('cancel');return true}
   if(moving&&letGo())return true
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
  const repeat=['KeyC','ArrowUp','copyOne','copyAll'].includes(k)&&['Auto','Stack'].includes(snapMode)&&layerTarget()
  if(goods.beam)return false
  if(repeat)return pickTimber(k,dragLoose,repeat,repeatLayer.fraction)
  if(!focus||focus.stage!==3)return false
  if(focus.group&&['Slash','only','through'].includes(k)){
   releaseAxe()
   // Flip what the next swing would do, not only what was last chosen.
   const single=tree?.wood===focus?tree.single:onePiece
   onePiece=k==='Slash'?!single:k==='only'
   everything=!onePiece
   // A second input may arrive before the next draw. Rebuild the plane
   // and its gold bands now.
   if(tree?.wood===focus)woodFrame(...alpine.local(s),true)
   notify(onePiece?'Cut one piece':'Cut all'+(tree?.crossings?' '+tree.crossings:'')+' · Check the gold bands')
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
    if(audio)trailSound('joint')
    marked=null;notify('Bound · '+shop.lookup(first.ids).group.size+' pieces')
   }
   return true
  }
  if(k==='Backspace'&&focus.group){
   if(forge.campEdit(...focus.ids,shop.payload(focus,1),234))notify('Timber detached')
   return true
  }
  return pickTimber(k,dragLoose,focus)
 }
 // Corners and flat bundles fit in their own ways. Read this from the
 // assembly as it lies, not while it is tumbling.
 function readShape(b){
  const t=b.source,whole=!b.single&&t.group
  b.unread=false
  b.walls=whole&&geo.wallShape(shop.parts(t).map(u=>u.pose))
  if(!b.copy||!whole)return
  const axis=geo.unit(geo.span(t.pose))
  b.flat=Math.abs(axis[2])<.01&&shop.parts(t).every(u=>
   Math.abs(geo.mid(u.pose)[2]-geo.mid(t.pose)[2])<.035&&Math.abs(geo.dot(axis,geo.unit(geo.span(u.pose))))>.999)
 }
 // A copy leaves its original free to roll or fall. The new wood is made
 // from the original's pose at that moment, so keep up with it. An edit by
 // someone else still has to pass the source checks.
 function followSource(b){
  if(b.source.pose!==b.original&&b.source.stage===3&&b.source.group===b.group&&dynamics?.awake(b.source)){
   b.pose=b.original=b.source.pose
   if(dynamics.rolling(b.source)){b.stack=b.room=null;b.walls=b.flat=false;b.unread=true}
  }
  if(b.unread&&!dynamics.awake(b.source))readShape(b)
 }
 function pickTimber(k,dragLoose,sample,repeatFraction){
  // One piece or the whole assembly, whatever the axe is set to cut.
  const one=k==='copyOne',all=k==='copyAll',alone=!all&&(one||onePiece)
  if(all)k='KeyC'
  const layer=(one||k==='KeyC'||k==='ArrowUp')&&['Auto','Stack'].includes(snapMode)&&plankLayer(sample,alone)
  const fraction=repeatFraction??(tree?.wood===sample&&tree.cm?tree.cm/sample.cm:.5)
  if(layer&&repeatFraction==null){
   const top=topLayer(sample,layer,alone)
   if(top!==sample){sample=top;followStack(sample,fraction)}
  }
  // Nothing can be stacked on wood that is rolling away. Copy it freely.
  const rolling=!!dynamics?.rolling(sample)
  const stack=!rolling&&(!!layer||(one||k==='ArrowUp')&&stackableLog(sample)&&snapMode!=='Off')
  if(k==='ArrowUp')k='KeyC'
  if(!sample.built&&!(dragLoose&&!sample.loose&&!sample.board)&&!(['KeyC','copyOne'].includes(k)&&shop.canCopy(sample)))return false
  if(k==='Slash'){notify('Use Backspace to detach · Click to cut');return true}
  if(one)k='KeyC'
  const copy=k==='KeyC',nudge=k==='nudge',single=!!(copy&&(alone||stack&&!layer)&&sample.group)
  if(copy){
   if(sample.rig){notify('Bring the raft ashore to copy');return true}
   const cost=shop.copyCost(sample,single)
   if(supply()<cost){notify('Copy needs '+cost+' logs · '+logs+' in pack');return true}
  }else if(k!=='KeyF'&&!nudge)return false
  // A lift is a local ghost. The source survives disconnects, reloads and
  // cancellation. Placement replaces it in one journal entry.
  const [x,y]=geo.mid(sample.pose)
  const run=Math.max(.5,...shop.parts(sample).map(t=>Math.hypot(t.pose[3]-t.pose[0],t.pose[4]-t.pose[1])))
  moving={source:sample,group:sample.group,pose:shop.pose(sample),original:sample.pose,len:sample.cm/100,
   copy,single,wall:one,turnStart:s.yaw,cost:copy?shop.copyCost(sample,single):0,remaining:1,gradeX:geo.grade(foot,x,y,0,run),gradeY:geo.grade(foot,x,y,-90,2)}
  if(rolling)moving.unread=true
  else readShape(moving)
  if(nudge){
   moving.nudge=true;moving.lock={};snapMode='Auto'
   resumeCarry({x,y,base:geo.mid(moving.pose)[2],yaw:0,tilt:0,roll:0})
  }else if(!copy){fine=preview=null;faceMe()}
  if(stack){
   const [x,y]=alpine.local(s)
   moving.stack={x,y,yaw:s.yaw,tilt:s.tilt,layer,fraction}
  }
  repeatLayer=null
  marked=fine=focus=tree=null;vertical=false
  // The most likely destination of a copied elbow is its own opposite.
  // Offer a complete preview immediately, with an explicit free-copy exit.
  if(copy&&!stack&&moving.walls?.b&&snapMode!=='Off'&&Math.abs(moving.walls.a.length-moving.walls.b.length)<.04){
   beginSquare()
   if(moving.room)return true
  }
  if(stack){
   preview=planBeam(...alpine.local(s),moving)
   notify(pad.using?pad.legend('RT · Stack above'+(one&&sample.group?' · Hold ↑ for the whole group':'')):'X or click · Stack above')
   return true
  }
  // R3/J can arrive before the next render. Seed its candidates now.
  if(!copy){buildCamera=null;lastSnap=hoverPosts=null;preview=planBeam(...alpine.local(s),moving)}
  notify(copy?pad.using&&(moving.single||!moving.group)&&Math.abs(geo.unit(geo.span(sample.pose))[2])>.9?pad.legend('Aim at the top · Hold RT to keep building up'):'Aim to place a copy · Original stays put':nudge?'Nudge · Height locked · Slide faces together':pad.using?pad.legend((moving.group?moving.group.size+' pieces · ':'')+'RT place · B let go'):'Drag to move · Backspace lets go')
  return true
 }
 function beamKey(k,dragLoose=false){
  if(!eligible()||panel||paused)return false
  if(haul)return haulKey(k)
  // Holding Up turns the single copy in hand into a copy of its group.
  if(k==='copyAll'&&carrying()){
   const held=moving
   if(!held?.copy||!held.single||held.source.group!==held.group)return false
   moving=preview=fine=lastSnap=null
   if(!pickTimber(k,false,held.source)||!moving)moving=held
   return true
  }
  if(k==='KeyF'&&globalThis.fieldItems?.holding)return !!globalThis.fieldItems.grab()
  if(k==='KeyF'&&haulable(focus))return liftTree(focus)
  if(k==='Enter'&&sitting){standUp();return true}
  if(k==='Enter'&&!carrying()&&!marked){
   if(binding()&&binder.pending)return false
   if(globalThis.fieldItems?.use())return true
   const rack=shop?.rackState(focus)
   if(rack)return rackUse(rack,!!rack.loads.length)
   const target=currentUse()
   if(!target)return false
   useFurniture(target.t,target.use);return true
  }
  if(!axeOut()||sitting)return false
  if(carrying()&&k==='KeyJ'&&!preview&&!fine)preview=planBeam(...alpine.local(s),carrying())
  if(carrying()&&k==='KeyJ'&&(postLock||canLock()))return togglePosts()
  if(postLock&&['KeyG','KeyC','Slash'].includes(k))return true
  if(!moving&&!marked&&!carrying()&&['KeyX','Slash'].includes(k)){
   const rack=shop?.rackState(focus)
   if(rack)return rackUse(rack,k!=='KeyX')
  }
  // One key builds on from a wall: four walls from a copy, then doorway,
  // window and roof. A controller has the same on its D-pad.
  if(k==='KeyH'){
   if(moving?.copy&&moving.walls&&!fine){beginSquare();return true}
   if(moving?.project){
    if(moving.project.project!=='mill')padBuild('turn')
    return true
   }
   if(carrying()||!wallChoices(focus).length)return false
   padBuild('house');return true
  }
  if(moving?.project){
   if(k==='Escape'){projectAction('cancel');return true}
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
  if(moving?.room&&k==='KeyG'&&preview?.problem?.startsWith('Uneven')){buildAction('levelSite');return true}
  if(moving&&k==='KeyG'){lockHeight();return true}
  if(moving?.copy&&k==='KeyC'&&moving.room){beginSquare();return true}
  if(moving?.room&&k==='Enter'){placeSquare();return true}
  if(k==='ArrowUp'&&!carrying()&&!canStack())return false
  if(joinKey(k,dragLoose))return true
  if(carrying()){
   if(k==='Slash'&&(moving||carrying().kind)){notify('R to adjust · [ ] turn · , . tilt · ; and ’ roll');return true}
   if(k==='Slash'){
    fine=buildCursor=null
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
   if(fine&&Math.hypot(fine.x-x,fine.y-y)>(buildReach())){notify('Out of reach · R to release aim');return true}
   const next=planBeam(x,y,carrying())
   if(next.problem){notify(next.problem);return true}
   if(next.rack||preview?.rack){
    if(!next.rack||preview?.rack?.root!==next.rack.root){notify('Check the highlighted rack');return true}
    storeTimber(next,rackApproach?.last||carryPose(x,y,carrying()))
    return true
   }
   if(next.endFit||preview?.endFit){
    if(!moving||!next.endFit||next.endFit!==preview?.endFit||next.support!==preview.support||
       Math.abs(next.gap-preview.gap)>.035||moving.source.group!==moving.group||moving.source.pose!==moving.original){
     notify('Check the highlighted ends');return true
    }
    if(!forge.campEdit(...next.edit))return true
    if(!moving.source.group?.has(next.support)){notify('Pillar changed · Try again');return true}
    postLock=moving=fine=preview=focus=tree=postPair=null;drawer='';save()
    sound(980,.21,.07);notify(next.endFit+' ends fitted to pillar')
    return true
   }
   if(next.wallFit||preview?.wallFit){
    if(!next.wallFit||!preview?.wallFit||next.posts.some((t,i)=>t!==preview.posts[i])||next.edit[2][5]!==preview.edit[2][5]){
     notify('Check the highlighted posts');return true
    }
    if(moving&&(moving.source.group!==moving.group||moving.source.pose!==moving.original||
     moving.copy&&(shop.copyCost(moving.source)!==moving.cost||supply()<moving.cost))){
     notify('Wall or supplies changed · Pick again');return true
    }
    const token=crypto.randomUUID().replaceAll('-','')
    if(!forge.campEdit(...next.edit,token))return true
    const wall=!moving||moving.copy?shop.lookup(address(token)):moving.source
    if(!wall?.group?.has(next.posts[0])||!wall.group.has(next.posts[1])){notify('Opening changed · Try again');return true}
    if(!moving)delete goods.beam
    else if(moving.copy)spend(moving.cost)
    moving=fine=preview=focus=tree=postPair=null;drawer='';save()
    sound(980,.21,.07);notify('Wall fitted · Both ends joined');globalThis.lessons?.mark('fit')
    return true
   }
   if(next.peg&&k!=='joinPlace'){
    if(preview?.peg?.post!==next.peg.post||preview.peg.i!==next.peg.i||preview.peg.end!==next.peg.end){
     notify('Check the highlighted end');return true
    }
    moving.pin={...next.peg,original:next.support.pose,plan:next,center:[next.x,next.y,next.base],yaw:s.yaw,turn:0}
    fine=null;drawer=''
    notify('End pinned · Turn to aim the other end')
    return true
   }
   if(moving?.pin&&(!preview?.support||preview.other!==next.other)){
    notify('Check the free end');return true
   }
   if(next.posts||preview?.posts){
    if(!next.posts||!preview?.posts||next.posts.some((t,i)=>t!==preview.posts[i])||Math.abs(next.base-preview.base)>.08){
     notify('Check both ends before fitting');return true
    }
    const copy=moving?.copy&&moving
    if(copy&&(copy.source.stage!==3||copy.source.group!==copy.group||copy.source.pose!==copy.original||
      shop.copyCost(copy.source,copy.single)!==copy.cost||supply()<copy.cost)){
     notify('Sample or supplies changed · Pick again');return true
    }
    const expected=new Set((next.short?next.posts.slice(0,1):next.posts).flatMap(t=>shop.parts(t))).size+1
    const token=crypto.randomUUID().replaceAll('-','')
    // Wood with its own dimensions is copied first and then fitted.
    if(next.copyFirst){
     if(forge.campEdit(...next.copyFirst,token))next.edit.splice(0,2,...address(token))
     else next.edit=null
    }
    if(next.edit&&forge.campEdit(...next.edit,...(next.copyFirst?[]:[token]))){
     if(next.cutToFit){
      const board=shop.lookup(address(token))
      for(const t of next.short?next.posts.slice(0,1):next.posts)
       if(board&&!board.group?.has(t)&&shop.connect(board,t))forge.campEdit(...board.ids,shop.bind(board,t),234)
     }
     const rail=next.posts[0].group
     if(rail?.size!==expected||!next.short&&!rail.has(next.posts[1])){notify('Posts changed · Try again');return true}
     if(next.stack)followStack(shop.lookup(address(token)))
     if(!moving)delete goods.beam
     if(copy)spend(copy.cost)
     if(!copy||--copy.remaining<=0||copy.source.group!==copy.group||supply()<copy.cost)moving=null
     postLock=postPair=courseChoice=fine=preview=focus=tree=lastSnap=null;drawer='';save()
     if(audio)trailSound('joint')
     globalThis.lessons?.mark('fit')
     notify(next.short?'Attached to one post':next.over?'Joined both posts · Trim the ends with the axe':'Fitted to both posts · '+next.fit.toFixed(2)+' m')
    }
    return true
   }
   const snapped=k==='KeyF'&&next.snap&&next.support===preview?.support&&!next.doorFit&&structural(next.support)&&
    (moving?structural(moving.source)||moving.copy&&shop.parts(moving.source).every(structural):!(carrying().kind>1)||wallKits.includes(kitOf(carrying())))
   const join=!next.layer&&!next.bench&&(k==='joinPlace'||!!moving?.pin||next.attached||snapped)
   if(join&&(!next.support||next.support!==preview?.support||
    (next.boardFit||preview?.boardFit)&&(next.boardFit?.end!==preview?.boardFit?.end||
     next.boardFit?.heldEnd!==preview?.boardFit?.heldEnd||next.boardFit?.angle!==preview?.boardFit?.angle||next.other!==preview?.other))){notify('Aim at the joint again');return true}
   // Releasing a prebuilt part in its original slot keeps its fastenings.
   // Do not replace it with a loose body or add a no-op to the journal.
   if(!join&&(moving?.source?.stock||moving?.nudge)&&!moving.copy&&next.pose&&
      [0,1,2,3,4,5,9,10,11].every(i=>Math.abs((next.pose[i]||0)-(moving.pose[i]||0))<.0006)){
    moving=preview=fine=focus=tree=lastSnap=null;drawer=''
    notify('Left in place');return true
   }
   const copy=moving?.copy&&moving
   if(copy&&(copy.source.stage!==3||copy.source.group!==copy.group||copy.pose!==copy.source.pose||
    shop.copyCost(copy.source,copy.single)!==copy.cost||supply()<copy.cost)){
    moving=fine=preview=null;notify('Check your supplies and select the sample again');return true
   }
   const token=join||copy||next.driven?crypto.randomUUID().replaceAll('-',''):undefined
   const made={kit:moving?'':kitOf(carrying()),post:vertical&&!moving,copy:!!copy,stack:!!(next.layer||next.stack),across:!!next.across,door:!!next.doorFit}
   if(forge.campEdit(...next.edit,token)){
    globalThis.lessons?.mark('place',made)
    const placed=copy||!moving&&(join||next.driven)?shop.lookup(address(token)):moving&&shop.lookup(moving.source.ids)
    if(next.driven&&placed)hammer={t:placed,pose:placed.pose,start:s.time,hits:0,...next.driven}
    if(copy){
     if(!placed){moving=fine=preview=null;notify('Sample changed · No logs spent');return true}
     spend(copy.cost)
     if(next.layer){
      // A single board belongs to the wall it was copied from.
      if(copy.wall&&snapMode!=='Off')fasten(placed)
      // The token addresses the first member, which need not be the
      // board under the crosshair. Follow that same point up the wall.
      const index=copy.single?0:shop.parts(copy.source).indexOf(copy.source)
      const source=shop.parts(placed)[index],fraction=copy.stack.fraction
      followStack(source,fraction)
      repeatLayer={source,pose:source.pose,group:source.group,fraction,single:onePiece,x,y,z:c[21],yaw:s.yaw,tilt:s.tilt}
      if(copy.remaining>1){
       copy.source=source;copy.group=source.group;copy.pose=copy.original=source.pose
       Object.assign(copy.stack,{x,y,yaw:s.yaw,tilt:s.tilt})
      }
     }else if(next.stack||next.mode==='Stack'&&next.course&&stackableLog(placed))followStack(placed)
    }
    const bound=join&&placed&&shop.connect(placed,next.support)&&forge.campEdit(...placed.ids,shop.bind(placed,next.support),234)
    const both=bound&&next.other&&(placed.group?.has(next.other)||shop.connect(placed,next.other)&&forge.campEdit(...placed.ids,shop.bind(placed,next.other),234))
    if(join&&placed&&snapMode!=='Off')fasten(placed)
    startTower(placed,copy?copy.source:next.support,!copy||copy.single||!copy.group)
    drawer='';lastSnap=craftGrip=null
    if(copy&&--copy.remaining>0&&copy.source.group===copy.group&&supply()>=copy.cost)moving=copy
    else if(moving)moving=null
    else delete goods.beam
    fine=null;preview=null;focus=tree=marked=null;save()
    if(audio)trailSound(bound?'joint':'plank')
    if(next.bench&&!moving&&typeof trail!=='undefined'){
     trail.select(15)
     notify('Cutting table · Walk around and aim at your timber')
    }else if(copy)notify((bound?'Copied and joined':join?'Copied separately':'Copied')+' · '+countLabel()+' logs left'+(moving?' · '+moving.remaining+' to place':''))
    else if(both)notify('Joined both ends')
    else if(join)notify(bound?'Joined · '+shop.parts(placed).length+' pieces':'Placed separately · Move closer to join')
    else notify(next.poses?(next.poses.length===1?'Timber placed':'Placed · '+next.poses.length+' pieces'):next.board?(next.snap?'Plank lashed · Walk onto the deck':'Plank set · Aim and click with a log to widen it'):vertical?'Timber post set':'Beam placed')
    if(next.driven&&placed)notify('Driven in · Stays put'+(copy?' · '+countLabel()+' logs left':''))
   }
   return true
  }
  if(focus?.board&&k==='KeyX'&&!goods.beam){
   if(!supply()){notify('One log to add a plank · '+(pad.using?pad.legend('Y'):'F')+' to lift');return true}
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
 // The boot spans the gap on either side of a round rung. Use the live
 // timber axes so a turned, moved or dismantled ladder follows the build.
 function ladderRung(t,x,y){
  if(t.item?.key!=='roost'||!t.group)return
  const list=t.item.list,i=list.indexOf(t)
  // Two sets of feet, inclined rails and uprights precede the rungs.
  if(i<6||!shop.intact(t,[1,4]))return
  const p=t.pose,rail=list[1].pose
  if(Math.abs(p[5]-p[2])>.04||rail[5]-rail[2]<1.8)return
  const u=p[3]-p[0],v=p[4]-p[1],length=Math.hypot(u,v)
  const a=x-(p[0]+p[3])*.5,b=y-(p[1]+p[4])*.5
  if(Math.abs(a*u+b*v)>.31*length)return
  const depth=(b*u-a*v)/length
  return {depth,top:(p[2]+p[5])*.5+p[6],first:i===6}
 }
 // Cast onto the actual round side, flat end or top of a board. Only
 // the surface below the feet (or a single walking step) is a floor.
 function timberFloor(x,y,z,limit=z+.46,walking=false){return timberSurface(x,y,z,limit,false,walking)}
 function timberCeiling(x,y,z){return timberSurface(x,y,z+1,z+2.1,true)}
 function timberSurface(x,y,z,limit,overhead,walking){
  let level=overhead?Infinity:z
  if(!geo)return level
  const sample=t=>{
   if(t.stage!==3||t.loose||t.board||t.rig||lifted(t))return
   const p=t.placed?t.pose:t.pose?.slice(0,9)
   if(!p)return
   const ladder=!overhead&&t.item?.key==='roost'
   const r=Math.max(ladder?.136:0,p[6]+(p[12]||0))
   if(x<Math.min(p[0],p[3])-r||x>Math.max(p[0],p[3])+r||
      y<Math.min(p[1],p[4])-r||y>Math.max(p[1],p[4])+r||Math.min(p[2],p[5])-r>limit)return
   if(ladder){
    const rung=ladderRung(t,x,y)
    if(rung&&Math.abs(rung.depth)<=.135001){
     if(rung.top<=limit+(walking&&rung.first?.18:.001))level=Math.max(level,rung.top)
     return
    }
   }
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
  const step=timberStep(q),ramp=timberStep(q,.55),tall=1.78-(q.crouch||0)
  for(const t of beams.values()){
   const p=t.pose
   if(lifted(t)||t.board||t.loose||t.stage!==3)continue
   const radius=p[6]+(p[12]||0)
   if(z>=Math.max(p[5],p[2])+radius||z+tall<=Math.min(p[2],p[5])-radius)continue
   // Most members of a large wall cannot touch this step. The
   // closest point must be within the expanded horizontal bounds.
   const margin=radius+.3
   if(x+dx<Math.min(p[0],p[3])-margin||x+dx>Math.max(p[0],p[3])+margin||
      y+dy<Math.min(p[1],p[4])-margin||y+dy>Math.max(p[1],p[4])+margin)continue
   const {center,extent}=geo.bounds(p)
   const height=extent([0,0,1])
   if(center[2]+height<=z+step||center[2]-height>=z+tall)continue
   if(step>.02&&!q.riding&&t.item?.key==='roost'){
    const rung=ladderRung(t,x+dx,y+dy)
    // Only approach from the climbing face, with an unbroken path
    // from the bottom. Keep the back and unsupported rails solid.
    if(rung&&rung.depth<=.135&&shop.intact(t,[6,7,8,9,10])&&t.item.list[6].pose[2]+p[6]<=z+.64)continue
   }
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
  cutHint=focus=preview=nearDoor=null
  if(repeatLayer)layerTarget()
  if(!stems)return
  // Wood competes with the trunk or stump already under the crosshair.
  const passing=!(on&&!sitting&&axeOut()&&!haul)
  let n=0,best=!passing&&tree&&!tree.wood&&within(tree)?tree.aim.cost:Infinity
  const q=aiming.line(c[21],m),held=aiming.recall('wood')
  if(moving?.copy)followSource(moving)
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
   if(built){built[i/8]=t?.born??-1;built[i/8+1]=t?t.ids[1]&65535:0}
   if(t?.spin&&!p[12])stems[i+13]=t.spin
   if(t&&p[8]===4&&dynamics?.awake(t))stems[i+15]=-1
   if(t&&first&&(t===first||first.group&&t.group===first.group))stems[i+15]=2
   if(t?.group)t.row=i
  }
  if(haul)haulFrame(x,y)
  const showGuestWood=guestWood(draw)
  const use=on&&!sitting&&axeOut()&&!haul,picking=on&&!haul&&on&&(binding()||removing()||lighting())
  let b=use&&carrying()
  // Another tool, a vehicle or a ship: the hands are gone, so it falls.
  if(!b&&!sitting&&grip&&!paused&&carrying()===grip.item)letGo()
  if(!b)grip=null
  if(!b||b!==rackApproach?.item){
   rackApproach=b?{item:b,x,y,armed:true}:null
   if(b&&rackDrop(x,y,b,true))rackApproach.armed=false
  }
  else if(!paused&&!panel&&!s.wings&&!s.swim){
   const step=Math.hypot(x-rackApproach.x,y-rackApproach.y)
   if(step>.001){
    rackApproach.x=x;rackApproach.y=y
    const next=rackDrop(x,y,b,true)
    if(next){
     rackApproach.armed=false
     storeTimber(next,rackApproach.last||carryPose(x,y,b))
     b=carrying()
    }else if(!rackApproach.armed){
     // Rearm only outside the contact zone, including after a failed transfer.
     rackApproach.armed=true
     if(rackDrop(x,y,b,true))rackApproach.armed=false
    }
   }
  }
  m.previewStock?.(b?.source?.stock&&lifted(b.source)?b.source.ids[1]:-1)
  const passive=on&&!use&&!sitting&&!haul,previousTree=tree
  let crown=-1
  if(haul){tree=null;draw(haul.shown)}
  showGuestWood()
  if(picking){
   binder.targets.length=0
   if(binding()&&document.pointerLockElement===canvas)document.exitPointerLock?.()
  }
  followMouse(b)
  if(b){
   const recipe=!fine&&!vertical&&!b.board&&!b.room&&!b.project&&snapMode==='Auto'&&
    (b.kind>2||b.copy&&b.source?.item&&!b.single&&!b.walls)
   if(!recipe)craftGrip=null
   else if(craftGrip?.item!==b)craftGrip={item:b,angles:{yaw:0},dx:0,dy:0}
   preview=planBeam(x,y,b)
   if(craftGrip)craftGrip.clear=!preview.problem&&!preview.posts&&!preview.wallFit&&preview.poses?preview:null
   if(b.grip&&!fine&&!preview.problem&&preview.poses&&!preview.posts&&!preview.endFit&&!b.pin)b.grip.clear=preview
   const snap=preview.snap?(preview.support?.key||'raft')+preview.mode:null
   if(snap&&snap!==lastSnap){sound(960,.095,.045);globalThis.instruments?.buzz('snap')}
   lastSnap=snap
   tower=null
   grip={item:b,plan:preview,x,y,world:scope(),ground:globalThis.groundId||0}
   if(preview.rack){
    // Keep the carried log in view while approaching a bay. Do not teleport
    // its preview to the slot just because the camera turned toward it.
    const p=carryPose(x,y,b)
    p.push(preview.pose[7],5);draw(p);rackApproach.last=p
   }else if(!preview.project||preview.project==='roof'||preview.project==='mill'||preview.project==='build')for(const p of preview.poses||[preview.pose]){
    if(preview.project==='mill'){draw(p);stems[(n-1)*16+13]=1}
    else if(preview.project&&preview.project!=='build')draw([...p.slice(0,8),5,0,0,0,0,0,0,1])
    else{
     draw(p)
     if(rackApproach&&p&&!b.group&&!b.kind)rackApproach.last=p.slice(0,7)
    }
   }
   tree=null
  }
  else postLock=hoverPosts=postOffer=craftGrip=courseChoice=null
  let selected=-1
  function reachTree(t,p,row){
   // The bare butt first, then the leafy volume with the branches resting
   // below a tall trunk. It shrinks with each pruning pass. Only the part in
   // reach counts, never the upright stump's cell. A giant's bark lies metres
   // from its middle, so its reach starts there.
   const thick=giant(t.h)?t.r:0,reach=axeReach+thick
   if(Math.min(p[0],p[3])>x+reach||Math.max(p[0],p[3])<x-reach||
      Math.min(p[1],p[4])>y+reach||Math.max(p[1],p[4])<y-reach)return
   for(const [from,to,size] of [[0,8,t.r],[8,24,Math.max(t.r,t.h*.12*(1-t.stage*.31))]]){
    let first,last,at,f=-2
    for(let i=from;i<=to;i++){
     const v=[0,1,2].map(k=>p[k]+(p[k+3]-p[k])*i/24),dx=v[0]-x,dy=v[1]-y,d=Math.hypot(dx,dy)
     if(d>reach||Math.abs(v[2]-c[21])>reach+.75)continue
     first??=v;last=v
     const facing=(dx*q.sy+dy*q.cy)/Math.max(.3,d)
     if(facing>f){f=facing;at=v}
    }
    if(!first)continue
    const key='log'+t.key,aim=aiming.judge(q,{bone:[...first,...last,size,size],at,range:Math.max(.3,Math.hypot(at[0]-x,at[1]-y)-thick),foot:m.terrainLevel(at[0],at[1]),facing:from?.6:null},held===key)
    if(!aim||aim.cost>=best)continue
    best=aim.cost;focus=t;crown=row
    tree={wood:t,key,x:at[0],y:at[1],d:aim.range,f:1,aim,stage:t.stage,hits:t.stage,need:3}
   }
  }
  function measureStem(t,p){
   if(picking&&n<stemLimit&&Math.abs(x-p[0])<28&&Math.abs(y-p[1])<28){
    binder.targets.push({t,q:t.board?shop.pose(t):t.placed?p:p.slice(0,9)})
   }
   if(!(use||passive)||b||n>=stemLimit)return
   const reach=t.built||t.placed?buildReach():3.2
   if(Math.min(p[0],p[3])>x+reach||Math.max(p[0],p[3])<x-reach||
      Math.min(p[1],p[4])>y+reach||Math.max(p[1],p[4])<y-reach)return
   const hit=sight(p,x,y,reach)
   if(!hit||hit.cost>=best)return
   selected=n;best=hit.cost;focus=t
   const half=!t.loose&&!t.board&&t.cm>=20&&Math.abs(hit.f-.5)*t.cm<=Math.min(Math.max(7,t.cm*.009),12,t.cm*.055)
   const cm=t.board||t.loose||t.cm<2?0:half?Math.round(t.cm/2):Math.min(t.cm-1,Math.max(1,Math.round(hit.f*t.cm)))
   // Round the guide and the blade together to the journal centimetre.
   const fraction=half?.5:cm/t.cm
   const point=cm&&geo?(hit.point?hit.point.map((v,j)=>v+(p[j+3]-p[j])*(fraction-hit.f)):geo.at(p,fraction)):null
   tree={wood:t,single:!!t.group&&onePiece,key:'log'+t.key,x:hit.X,y:hit.Y,d:hit.d,f:1,aim:{cost:hit.cost,sure:true},stage:3,hits:cm,need:t.cm,cm,point,half}
  }
  // Spend finite render slots on local builds, independent of creation
  // order. Order large sites by distance bands, preserving insertion
  // order within each band so a camera turn cannot shuffle a wall.
  let nearby=beams.values()
  if(beams.size>192){
   const bands=Array.from({length:Math.ceil(woodRange/8)},()=>[])
   for(const t of nearby){
    const p=t.pose
    if(t.stage!==3||!p)continue
    const d=Math.max(Math.abs(x-p[0]),Math.abs(y-p[1]))
    if(d<woodRange)bands[Math.floor(d/8)].push(t)
    else if(t.group)t.row=-1
   }
   nearby=bands.flat()
  }
  const doors=[],reaching=on&&geo&&!b&&!marked&&!binding()&&!sitting&&!s.wings&&!s.swim&&!(s.jump>.1)
  for(const t of nearby){
   if(t.stage!==3)continue
   if(reaching&&(t.hinge||t.control?.label==='gate'))considerDoor(t,x,y,doors)
   let p=t.motion?furniturePose(t):settlingPose(t)
   if(t.control&&t.item?.key==='wheel'&&Math.abs(x-p[0])<woodRange&&Math.abs(y-p[1])<woodRange)p=wheelPose(t,p)
   if(t.group)t.row=-1
   if(lifted(t)||guestHolds(t)||Math.abs(x-p[0])>=woodRange||Math.abs(y-p[1])>=woodRange)continue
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
   // A broad picking volume lets a child aim through an empty bay.
   // It never enters the collision or stem buffers.
   if(t.rack?.[0]===t&&(use||passive)&&!b&&shop.rackState(t)){
    measureStem(t,rackTarget(t))
   }
   measureStem(t,p)
   if(rackFlight?.log===t&&!rackFlight.take){
    const progress=sat((s.time-rackFlight.start)/(rackFlight.duration||.32)),q=p.slice()
    if(rackFlight.from){
     const from=rackFlight.from,a=geo.unit(geo.span(from)),axis=geo.unit(geo.span(p))
     // Rotate a unit axis and translate its midpoint. Interpolating endpoints
     // instead would make perpendicular logs visibly shrink halfway through.
     const f=smooth(0,.94,progress),dir=geo.dot(a,axis)<0?-1:1
     const v=geo.scale(geo.unit(geo.add(geo.scale(a,1-f),geo.scale(axis,dir*f))),t.cm*.005)
     const mid=geo.add(geo.scale(geo.mid(from),1-f),geo.scale(geo.mid(p),f))
     mid[2]+=Math.sin(f*Math.PI)*.74+.056*Math.sin(Math.PI*sat((progress-.94)/.06))
     for(let j=0;j<3;j++){q[j]=mid[j]-v[j];q[j+3]=mid[j]+v[j]}
     if(progress>.83&&!rackFlight.seated){rackFlight.seated=true;sound(155,.15,.09);sound(426,.09,.04)}
    }else{
     const hop=.47*(1-progress)**3+.07*Math.abs(Math.sin(progress*2*Math.PI))*(1-progress)
     q[2]+=hop;q[5]+=hop
    }
    dirty=true;draw(q,t)
   }else{
    draw(p,t)
    if(t.motion&&n)stems[(n-1)*16+15]=-1
    if(t.control?.mode==='slide')drawerTray(t,p,draw)
    if(t.control&&t.item.key==='well')crank(t,p,draw)
   }
  }
  if(rackFlight){
   const age=(s.time-rackFlight.start)/(rackFlight.duration||.32)
   if(age>=1||age<0){rackFlight=null;dirty=true}
   else if(rackFlight.take){
    const q=rackFlight.pose.slice(),f=age*age
    const hand=[x+.85*Math.sin(s.yaw),y+.85*Math.cos(s.yaw),c[21]+(s.jump||0)+1.24]
    for(let i=0;i<6;i++)q[i]+=(hand[i%3]-q[i])*f+(i%3===2?.42*Math.sin(age*Math.PI):0)
    q[6]*=1-f;dirty=true
    if(f<.985)draw(q)
   }
  }
  for(const t of fallen.values()){
   const air=aloft.get(t.key)
   if(air){air.pose[8]=t.stage;dirty=true;draw(air.pose);continue}
   if(t.stage>=4||lifted(t)||guestHolds(t)||t===haul?.t||Math.abs(t.x-x)>woodRange*(giant(t.h)?5:1)||Math.abs(t.y-y)>woodRange*(giant(t.h)?5:1))continue
   const end=landing.get(t.key)
   if(end!=null&&s.time<end)continue
   const p=trunkPose(t)
   if(t.release){
    const {from,start,duration=.26,thud}=t.release,u=(s.time-start)/duration
    dirty=true
    if(u>=0&&u<1){
     const q=p.slice(),f=u*u,len=t.h-t.cut
     const angle=a=>Math.asin(Math.max(-1,Math.min(1,(a[5]-a[2])/len)))
     const a=angle(from)*(1-f)+angle(p)*f,run=len*Math.cos(a)
     q[2]=from[2]*(1-f)+p[2]*f
     // It keeps moving sideways at an even speed while it falls.
     q[0]=from[0]*(1-u)+p[0]*u;q[1]=from[1]*(1-u)+p[1]*u
     q[3]=q[0]+run*Math.cos(t.angle);q[4]=q[1]+run*Math.sin(t.angle);q[5]=q[2]+len*Math.sin(a)
     draw(q);continue
    }
    delete t.release
    if(thud&&audio)trailSound('timber',1.25,Math.hypot(t.x-x,t.y-y)*.5)
   }
   if(end!=null){
    dirty=true
    if(!t.landed&&s.time-end<1){t.landed=true;thump(t,p)}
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
   const row=n
   draw(p)
   if((use||passive)&&!b)reachTree(t,p,row)
  }
  // The same for trees that lie where something knocked them over. They are
  // drawn with the forest.
  if((use||passive)&&!b&&!marked)for(const t of strewn(x,y,axeReach+(m.giantsWithin?.(x,y,0)?88:22)))reachTree(t,t.pose,-1)
  if((use||picking||passive)&&!b&&m.stockNearby&&n<stemLimit){
   const list=new Int32Array(m.memory.buffer,m.stockNearby(x,y,c[21]+(s.jump||0)+1.72-(s.crouch||0),+(removing()||lighting())),384)
   for(let j=1;j<=list[0];j++){
    const t=stockPiece(list[j])
    if(t)measureStem(t,t.pose)
   }
   if(use&&focus?.stock){selected=n;const guide=focus.pose.slice();guide[8]=8;draw(guide)}
  }
  if(tree?.wood)aiming.remember('wood',tree.key)
  nearDoor=doors.length?aiming.pick('door',q,doors):null
  if(freshEnds&&(s.time-freshEnds.start>=1.55||freshEnds.parts.some(t=>t.stage!==3)||!use||b||marked))freshEnds=null
  m.targetWood?.(typeof earthBoot!=='undefined'&&earthBoot.state?.highlight===false?-1:selected>=0?selected:focus?.stage<3?crown:-1)
  if(passive){
   if(tree?.wood&&tree.wood===focus&&(tree.stage!==3||tree.point))cutHint=tree
   tree=previousTree;selected=-1
  }
  if(selected>=0){
   // A seam under the cursor is not a request for a new 1 cm sliver.
   if(shop?.rackState(focus)&&!marked){tree.cm=0;tree.half=false;tree.point=null}
   if(freshEnds&&(!swing||swing.struck)){
    const [a,b]=freshEnds.parts
    // Cut all opens the same seam in the neighbouring pieces.
    if(focus===a&&a.cm-tree.cm<=5||focus===b&&tree.cm<=5||
       everything&&focus!==a&&focus!==b&&Math.min(tree.cm,focus.cm-tree.cm)<=5){
     tree.cm=0;tree.fresh=true
    }else freshEnds=null
   }
   if(stillFocused(swing?.tree?.wood)){
    tree.cm=swing.tree.cm;tree.point=swing.tree.point;tree.half=swing.tree.half
   }
   if(sawActive())tree.saw=stillFocused(swing?.tree?.wood)?swing.tree.saw:sawPlan(tree)
   const crosscut=!gesture&&(!sawActive()||!!(focus.group&&tree.saw))
   stems[16*selected+14]=!crosscut?0:tree.half?.5:tree.cm/focus.cm
   if(crosscut&&focus.group&&tree.cm&&!tree.single){
    const cut=geo.plane(focus,tree.half?focus.cm/2:tree.cm)
    let wide=false
    tree.crossings=0
    const axis=geo.unit(geo.span(focus.pose)),side=geo.cross([0,0,1],axis)
    const origin=geo.mid(focus.pose)
    for(const t of focus.group){
     const {f}=cut(t.pose),n=Math.round(t.cm*f)
     if(n>0&&n<t.cm){
      tree.crossings++;if(t.row>=0)stems[t.row+14]=f
      if(!focus.rig&&Math.abs(axis[2])<.02&&Math.abs(geo.dot(geo.sub(geo.mid(t.pose),origin),side))>.16)wide=true
     }
    }
    if(wide)tree.wide=tree.crossings
    if(wide&&!everything){
     for(const t of focus.group)if(t!==focus&&t.row>=0)stems[t.row+14]=0
     tree.single=true;tree.crossings=0
     if(tree.saw&&!stillFocused(swing?.tree?.wood))tree.saw=sawPlan(tree)
    }
   }
  }
  m.woodTool?.(use&&sawActive()?tree?.saw?.tool||1:0)
  m.stemSize(n,+dirty);dirty=false
 }
 function cutLabel(t,hit){
  if(hit.half&&t.cm%2)return '½ · '+(t.cm/200).toFixed(3)+' m each'
  return measure(hit.cm)+' + '+measure(t.cm-hit.cm)
 }
 function woodHint(){
  if(!marked&&shop?.rackState(focus))return pad.using?pad.legend('RT Store · LT Take · Y Lift'):'Click to store · / to take · F to move'
  if(tree?.brush)return 'Bush · '+(pad.using?'RT':'Click or X')+' to clear · +1 kindling'
  if(preview&&fine)return 'Turn '+fine.yaw+'° · Tilt '+fine.tilt+'° · Roll '+fine.roll+'° · '+fine.raise+' cm'+(pad.using?' · R3 release':' · R release')
  if(preview?.project==='mill')return preview.problem||millTools[preview.tool]
  if(preview?.project)return preview.problem||(preview.sections?'Highlighted wood will be removed':preview.project==='build'?'Look to move · '+preview.open.pieces+' pieces':preview.project==='roof'?'Check the roof before joining':'Review every highlighted piece')
  if(preview?.poses)return (moving?preview.poses.length+(preview.poses.length===1?' piece':' pieces'):supplies[carrying().kind-1]?.[1]||'Timber')+' · R adjust · Click to place'
  if(marked)return 'Marked · B on touching timber to bind · Backspace cancels'
  if(preview?.board)return (preview.snap?'Lash beside raft':preview.wet?'Float plank':'Lay plank')+(pad.using?' · R3 adjust · RT':' · R adjust · Click')
  if(focus?.board)return focus.raft.parts.size+' plank deck · '+(pad.using?'RT':'Click')+' add log · '+(pad.using?'△':'F')+' lift'
  if(preview)return (preview.snap?'Snap · ':'')+measure(Math.round(carrying().len*100))+(vertical?' post':' beam')+' · '+(pad.using?'LT shape · R3 adjust · RT place':'/ shape · R adjust · Click to place')
  if(focus?.stage===3&&tree?.wood){
   if(focus.loose)return measure(focus.cm)+' log · '+(pad.using?'△':'F')+' pick up · Walk within 1.2 m'
   const label=tree.cm?cutLabel(focus,tree)+(pad.using?' · RT cut':' · Click to cut'):measure(focus.cm)
   if(focus.built)return (focus.group?focus.group.size+' bound · ':'')+label+(tree.crossings?' × '+tree.crossings:'')+' · F lift'
   return label+(pad.using?' · △ lift · LT firewood':' · F lift · / firewood')
  }
  if(focus)return 'Strip branches · '+focus.stage+'/3 · '+(pad.using?'Hold RT':'Hold click or X')+(pad.using?' · Y  Pick up':' · F  Pick up')
  if(action?.mode===2&&!action.n&&!tree?.stump)return s.time-action.start<fallTime(action.h)?'Timber!':'Aim at the fallen tree'
 }
 // How many logs a trunk falls apart into.
 const logsIn=h=>makings.from('tree','felled',h).find(([k])=>k==='log')?.[1]||0
 function split(t){
  leave('tree','felled',t.h,()=>{})
  m.splitPose(t.x,t.y,t.h,t.angle,t.n)
  const bark=m.logBark(t.x,t.y,t.h,t.lo,t.hi)
  for(let j=0;j<t.n;j++)drops.push({pose:Array.from(loot.subarray(9*j,9*j+9)),world:scope(),tree:t,bark})
  save()
 }
 function gather(on,x,y){
  let n=0,change=false,world=scope(),best=9
  nearDrop=''
  for(let j=drops.length-1;j>=0;j--){
   const d=drops[j]
   if(d.world!==world||s.body!==(globalThis.groundId||0))continue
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
    if(kind)gain(lying[kind])
    else collectLog(d.bark)
    drops.splice(j,1);change=true
    if(audio)trailSound('pickup',1+.04*(j%5))
    notify('+1 '+lying[kind]+' · '+(kind?goods[lying[kind]]:logs)+' in pack')
    continue
   }
   if(dist<best){best=dist;nearDrop=lying[kind]+' · '+dist.toFixed(1)+' m · Walk within 1.2 m'}
   if(n<128){loot.set(d.pose,n*9);loot[9*n+7]=progress;if(!kind&&d.bark>0&&d.bark<=0xffffff)loot[9*n+8]=-d.bark;n++}
  }
  m.lootSize(n)
  if(change)save()
 }
 function save(){
  const pickups=drops.concat(buried).map(({pose,world,bark,blast,windHeight,windSpeed})=>
   windHeight?{pose,world,bark,blast,windHeight,windSpeed}:{pose,world,bark,blast})
  try{(globalThis.worldVault||localStorage).setItem(bagKey,JSON.stringify({logs,bins,preferred,torch,snake,goods,samples:[...dugSamples],motion:scope()?undefined:dynamics?.saveMotion(),drops:pickups}))}
  catch{notify('Backpack changes could not be saved')}
 }
 const fallTime=h=>m?.fallSeconds?.(h)??1.46
 // The leaves of a falling crown are heard this long before the trunk lands.
 const crownLead=.9
 let falling
 const motions=new Map(),sharedHits=new Set()
 // A new trunk can shake while the previous one is still toppling.
 function continueFall(){
  const a=action
  if(a?.mode!==2)return
  motions.set(a.key,{local:a,start:a.start,values:[a.x,a.y,a.h,a.lo,0,2,a.angle,a.n,a.hits,a.hi,0,0,0]})
 }
 function attach(mesh,config){m=mesh;c=config;hands=m.productCount?new Float32Array(m.memory.buffer,m.productCount(0),7):null;blade=m.sawPose?new Float32Array(m.memory.buffer,m.sawPose(),13):null;stemLimit=m.stemCapacity?.()||256;fractions=m.stemFractions?new Float32Array(m.memory.buffer,m.stemFractions(),stemLimit*4):null;built=m.stemDays?new Float32Array(m.memory.buffer,m.stemDays(),stemLimit*2):null;stems=m.stemData?new Float32Array(m.memory.buffer,m.stemData(),stemLimit*16):null;loot=new Float32Array(m.memory.buffer,m.lootBuffer(),128*9);falling=new Float32Array(m.memory.buffer,m.timberData(),12*13)}
 // All players remove wood in server order. The finishing strike is also
 // the unique key of the durable stump, even if two axes land together.
 if(typeof liveWorld!=='undefined')liveWorld.on(1,(a,event)=>{
  if(!a){motions.clear();sharedHits.clear();scars.clear();m?.clearNotches();return}
  const [,x,y,h,lo,hi,dir,best,u,v,z,contact=1.08]=a,k=point(x,y)
  if(sharedHits.has(k))return
  const need=m.cutResistance(x,y,h)
  m.setCut(x,y,contact)
  const depth=m.notch(x,y,dir,a[12]?-.055:1/need),total=tally(k,a[12]?0:1/need,depth),hits=total*need
  // An old room replays its blows. Let its half cut trees stand until the next one.
  const cut=depth>=.9999||total>=.9999&&event.age<30,n=cut?logsIn(h):0
  const long=cut&&a[13]===1
  if(cut&&!(long?fellWhole({key:k,x,y,h,lo,hi,angle:best},contact,event.id,s.time-event.age):forge.campEdit(x,y,contact*100,50,event.id)))return
  if(cut)sharedHits.add(k)
  if(event.age>(cut?fallTime(h)+1.94:.62))return
  if(audio&&s.body===(globalThis.groundId||0)&&!s.trip){
   const range=Math.hypot(...alpine.local(s).map((v,i)=>v-a[i+1]),s.walk?s.jump:s.h)
   trailSound(cut?'crack':'chop',1,range)
  }
  const angle=cut?best:dir,mode=cut?2:1
  if(event.mine&&s.walk&&s.body===(globalThis.groundId||0)){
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
  sitting=measured=gesture=nearDoor=null
  for(const d of buried)drops.push(d)
  buried.length=0
  transfers.clear();rackFlight=null
  burning.clear();tinder=null
  binder?.reset();repeatLayer=freshEnds=buildCursor=buildCamera=postPair=null;onePiece=everything=false
  moving=marked=fine=preview=focus=null
  beamCache=lastBeam=null;dynamics?.clear();target=null;(typeof companions!=='undefined'&&companions.clearErased?companions:m).clearErased?.();m.clearBrush?.();brush=null;m.clearGrove();rafts?.clear();haul=null;aloft.clear();fallen.clear();beams.clear();shop?.clearSigns?.();dirty=true;fires.clear();farm.clear();oreTaken.clear();m.clearField()
 }
 // Replay the blast at its place in the edit journal. Only existing pieces
 // can be hit. Rebuilding over a crater later must remain possible.
 function destroyArea(x,y,r,token,live){
  if(!(r>0)||!Number.isFinite(x+y+r))return
  const inside=(a,b,pad=0)=>(a-x)**2+(b-y)**2<=(r+pad)**2
  const crosses=(p,width=p[6])=>{
   const d=r+width
   if(x+d<Math.min(p[0],p[3])||x-d>Math.max(p[0],p[3])||
      y+d<Math.min(p[1],p[4])||y-d>Math.max(p[1],p[4]))return false
   const [a,b]=nearestOn(p,x,y)
   return inside(a,b,width)
  }
  const hit=[]
  for(const t of beams.values())if(t.stage===3&&crosses(t.pose,t.pose[6]+(t.pose[12]||0)))hit.push(t)
  for(const t of fallen.values()){
   if(t.stage>=4||!inside(t.x,t.y,t.h+t.r))continue
   if(!inside(t.x,t.y,t.r)&&!crosses(trunkPose(t)))continue
   landing.delete(t.key);motions.delete(t.key)
   if(action?.key===t.key)action=null
   hit.push(t)
  }
  if(hit.length){
   if(shop)shop.shatter(hit,token)
   else for(const t of hit)t.stage=4
   dirty=true
   if(sitting?.board.stage===4)sitting=null
   if(moving&&(moving.source.stage!==3||moving.source.group!==moving.group))moving=fine=preview=null
   if(focus?.stage===4)focus=null
   if(target?.wood?.stage===4||target?.a?.stage===4||target?.b?.stage===4)target=null
   if(tinder?.wood?.stage===4)tinder=null
   if(postLock?.plan.posts.some(t=>t.stage!==3))postLock=postOffer=null
   if(postPair?.some(t=>t.stage!==3))postPair=null
  }
  beamCache=remoteCache=lastBeam=null
  if(tree&&(tree.wood?.stage===4||inside(tree.x,tree.y))){releaseAxe();tree=swing=null}
  if(action&&inside(action.x,action.y))action=null
  for(const [key,a] of motions)if(inside(a.values[0],a.values[1]))motions.delete(key)
  for(const [key,f] of fires){
   if(f.ids&&!mountPosition(f)&&!shop.lookup(f.ids)){fires.delete(key);continue}
   if(inside(f.x,f.y)){fires.delete(key);if(near===f)near=null}
  }
  for(const [key,b] of burning)if(inside(b.pos[0],b.pos[1])||b.data[0]===0&&!shop.lookup(b.ids))burning.delete(key)
  // Personal pickups are saved separately from the journal. Tag the ones
  // actually lost now, so replay neither consumes later drops nor pays a
  // resource reward. Undo reactivates them when the blast is absent.
  const world=scope(),before=buried.length
  let keep=0
  for(const d of drops){
   const lost=d.world===world&&(live?crosses(d.pose):token&&token===d.blast)
   if(!lost){drops[keep++]=d;continue}
   buried.push(d);d.blast=token
   delete d.pull;delete d.tree
  }
  drops.length=keep
  if(live&&before!==buried.length)save()
 }
 function editSite([,x,y,z,op]){
  if(op===234&&[18,19,23].includes(z[0])){
   const a=shop?.lookup(z.slice(1,3)),b=shop?.lookup(z.slice(3,5))
   if(a?.pose&&b?.pose)return geo.mid(a.pose).slice(0,2).map((v,i)=>(v+geo.mid(b.pose)[i])*.5)
  }
  if(op===235&&z[0]===4){
   for(const [id,lamp] of fires){
    const [a,b]=address(id)
    if(a===x&&b===y)return [lamp.x,lamp.y]
   }
  }
  if(op===232||op===234&&![3,4,6,7,8,20].includes(z[0])||op===235&&[0,6].includes(z[0])){
   const t=shop?.lookup([x,y])
   if(t?.pose)return [(t.pose[0]+t.pose[3])/2,(t.pose[1]+t.pose[4])/2]
   if(t)return [t.x,t.y]
  }
 }
 function replay([token,x,y,z,op],receipt=false){
  if(op===234||op===235||op===63||op===233||op===232)wallMenu=null
  const k=point(x,y)
  if(op===235){
   beamCache=remoteCache=null
   const [kind,height]=z
   if(kind===7)m.harvestBrush(x,y,height)
   if(kind===8){oreTaken.add(k);m.fieldEdit(x,y,55)}
   if(kind===6){shop.detach([x,y],z.slice(1),token);dirty=true}
   if(kind===0){shop.remove([x,y],token);dirty=true}
   if(kind===1)(typeof companions!=='undefined'&&companions.eraseAnimal?companions:m).eraseAnimal(x+y*65536)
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
   if(z[0]===32){
    // A whole tree, moved with its branches. Its root, stump and shape stay
    // tied to the place where it grew.
    const id=timberId([x,y])
    for(const t of fallen.values())if(t.stage<3&&timberId(t.ids)===id){
     Object.assign(t,{x:z[1]/1000,y:z[2]/1000,angle:z[3]/10000,rev:-1,pose:null})
     delete t.release
     landing.delete(t.key)
    }
    return
   }
   const result=shop?.replay([x,y],z,token)
   if(receipt&&result&&(z[0]===21||z[0]===22))transfers.set(token,result)
   return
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
  else if(op===58||op===59)m.fieldEdit(x,y,op,z)
  else if(op===56){farm.add(k);m.fieldEdit(x,y,op)}
 }
 function travel(id){
  sitting=measured=gesture=nearDoor=null
  bolt=null
  if(id!==undefined){burning.clear();dynamics?.flush()}
  tinder=null
  for(const [key,move] of motions)if(move.local)motions.delete(key)
  binder?.reset();repeatLayer=freshEnds=buildCursor=buildCamera=postPair=null;onePiece=everything=false
  drawer='';lastSnap=null;outOfView=false
  haul=moving=marked=null;landing.clear();fine=null;focus=preview=null;mine=debris=null;for(const d of drops){delete d.pull;delete d.bounce;delete d.tree}
  releaseAxe();near=spot=action=swing=tree=null;if(id!==undefined){scars.clear();m?.clearNotches()}
  if(pack.open)close()
 }
 function sound(freq,length,volume){
  if(!audio||!ac||!soundLive)return
  const osc=ac.createOscillator(),gain=ac.createGain(),t=ac.currentTime
  osc.type='triangle';osc.frequency.value=freq;osc.frequency.exponentialRampToValueAtTime(freq*.26,t+length)
  soundEnvelope(gain.gain,t,length,volume,.003)
  osc.connect(gain);gain.connect(fxBus);osc.start();osc.stop(t+length)
 }
 // Metres from the player to the middle of a trunk, as in trunkAim in camp.h.
 const axeReach=3.6
 // Is this trunk or stump the one to strike? With the axe in hand, squarely
 // facing it is enough, whatever the height of the crosshair.
 const within=t=>t.d<=axeReach&&(t.aim.sure||t.f>=.94)
 // Fills t.contact, t.dir, t.r and t.at with the place the crosshair meets.
 function axeImpact(t){
  const q=aiming.line(c[21],m),eye=c[21]+1.72+(s.jump||0)-(s.crouch||0)
  const a=new Float32Array(m.memory.buffer,m.trunkAim(q.px,q.py,eye,s.yaw,s.tilt||0,t.x,t.y,t.h,t.lo,t.hi,(q.z-eye)/Math.max(.05,Math.cos(s.tilt||0))),5)
  if(a[0]>0)Object.assign(t,{contact:a[0],r:a[1],dir:a[2],at:[a[3],a[4]]})
  return a[0]
 }
 // The trunks and stumps about the player, with their outlines.
 function woodNear(x,y,floor=c[21]){
  const v=new Float32Array(m.memory.buffer,m.woodNear(x,y,floor),769),list=[]
  for(let k=0;k<v[0];k++){
   const [stump,a,b,z,h,lo,hi,ax,ay,ar,bx,by,br,top,need,hits]=v.subarray(1+16*k,17+16*k)
   // To the middle of a trunk, or as far from the bark of a thick one.
   const d=Math.hypot(a-Math.fround(x),b-Math.fround(y))-(ar>1?ar-.4:0),key=point(a,b)
   if(stump){
    // Until it is drawn once, only its square metre is known.
    if(d<=axeReach)list.push({x:a,y:b,z,h,r:ar||.6,key,foot:z,range:d,facing:d>.9?.63:-1,open:true,
     tree:{x:a,y:b,key,stump:true,radius:ar,h:1,need,hits,d}})
   }else list.push({bone:[a+ax,b+ay,z+.1,a+bx,b+by,z+top,ar,br],key,foot:z,range:d,facing:-1,extra:+(d>axeReach),open:true,
    tree:{key,x:a,y:b,h,lo,hi,d,thick:ar>1?ar-.4:0}})
  }
  return list
 }
 // Every blow brings a tree closer to falling, wherever on the trunk it lands.
 // The engraving strokes of old rooms only deepen their own mark.
 function tally(key,strength,depth){
  const total=Math.min(1,Math.max(depth,(scars.get(key)||0)+Math.max(0,strength)))
  scars.set(key,total)
  return total
 }
 function scan(x,y,p){
  aiming.see(p)
  tree=null
  if(!eligible()||sitting)return
  // The cut creates a stump immediately. Falling timber is a separate body.
  const found=aiming.pick('tree',aiming.line(c[21],m),woodNear(x,y))
  if(!found)return
  tree={...found.tree,aim:found.aim,f:found.aim.f}
  if(tree.stump)return
  const need=m.cutResistance(tree.x,tree.y,tree.h)-(goods.axe&&!scope()?1:0)
  const depth=scars.get(tree.key)||0
  Object.assign(tree,{need,depth,hits:Math.round(depth*need)})
 }
 function markAxe(p,x,y){
  c[118]=0
  if(!tree||!axeOut()||tree.d>axeReach||carrying()||tree.fresh)return
  if(!tree.wood&&!tree.brush){
   let h,dir,r
   if(tree.stump){
    h=tree.hits||tree.need===1?.055:m.cutHeight(tree.x,tree.y)*.51
    dir=Math.atan2(tree.y-y,tree.x-x);r=tree.radius||.2
   }else{
    h=within(tree)?axeImpact(tree):-1
    if(h<=0){tree.miss=true;return}
    dir=tree.dir;r=tree.r
   }
   const z=m.terrainLevel(tree.x,tree.y)+h
   const [u,v]=tree.at||[0,0]
   const at=a=>[tree.x+u-Math.cos(a)*r,tree.y+v-Math.sin(a)*r,z]
   tree.arc=Array.from({length:15},(_,j)=>at(dir+.13*(j-7)))
   tree.point=tree.arc[7]
  }
  if(!tree.point)return
  const [a,b,h]=tree.point
  // The engine sweeps across at a standing trunk and chops down at the rest.
  c.set([a-x,b-y,h-c[21]-p.h,tree.wood||tree.brush||tree.stump?1:2],115)
 }
 // The axe has its own ways with wood that was built: it saws, joins and lifts.
 const ownWood=['timber']
 function chop(){
  if(sitting){standUp();return true}
  if(!m||!eligible()||panel||paused)return false
  if(sawActive()){
   if(swing)return true
   if(!tree?.saw){notify(sawHint());return true}
   const mark=tree.wood.kerf
   const resume=mark&&mark.until>s.time&&mark.cm===tree.cm&&mark.label===tree.saw.label
   const done=resume?mark.done:0
   swing={key:tree.key,start:s.time,struck:false,tree:{...tree},done,first:done,pass:done,
    blade:tree.saw.tool===1?bladePaths(tree.saw):null}
   return true
  }
  if(beamKey("KeyX"))return true
  if(swing){
   if(swing.struck&&swing.key!=null&&swingAge()>.25)swing.buffered=true
   return true
  }
  if(tree?.wood?.loose)return beamKey('KeyF')
  if(!tree&&inWay('axe',ownWood)){
   swing={start:s.time,struck:false,any:true}
   if(audio)trailSound('swing',1,null,null,.12/(globalThis.toolCare?.pace('axe')||1))
   return true
  }
  if(!tree){
   // An empty swing animates, but cannot acquire a hit after wind-up.
   if(c?.[248]===1&&!snake){
    swing={start:s.time,struck:true}
    if(audio)trailSound('swing',1,null,null,.12/(globalThis.toolCare?.pace('axe')||1))
    return true
   }
   if(!action)notify('Axe · Aim at a tree within '+axeReach+' m · F to lift timber')
   return false
  }
  if(!within(tree)&&tree.d<=axeReach){notify('Turn '+turnHint()+' toward the trunk');return false}
  if(tree.d>axeReach){notify('Step closer to the trunk');return false}
  swing={key:tree.key,start:s.time,struck:false,tree:{...tree,saw:null}}
  if(audio)trailSound('swing',1,null,null,.12/(globalThis.toolCare?.pace('axe')||1))
  return true
 }
 // One log from a stump, or its second and last.
 function cutStump(t){
  const done=!!t.hits||t.need===1
  if(!forge.campEdit(t.x,t.y,1,done?53:57))return
  if(audio)trailSound(done?'crack':'chop')
  if(done){tree=null;releaseAxe()}
  notify(done?(t.need===1?'Low stump cleared · One log':'Stump cleared · Second log'):'First log cut · One swing left')
 }
 // Prefer a clear strip away from the pilot and nearby walls.
 function clearWay(t,dir,floor){
  let best=dir,reach=-1
  for(const delta of [0,.46,-.46,.91,-.91,1.31,-1.31]){
   const a=dir+delta
   let r=.65
   for(;r<t.h;r+=.65){
    const u=t.x+r*Math.cos(a),v=t.y+r*Math.sin(a)
    if(m.elevation(u,v)>floor+1.05||m.covered(u,v,floor+.83))break
   }
   if(r>reach){reach=r;best=a}
  }
  return best
 }
 // A trunk that is cut through goes over, whatever cut it.
 function fell(t,contact,dir,angle=clearWay(t,dir,m.terrainLevel(t.x,t.y))){
  releaseAxe()
  const long=whole()||giant(t.h)||Math.round(t.h*100)===2046
  if(!(long?fellWhole({...t,angle},contact,undefined,s.time):forge.campEdit(t.x,t.y,contact*100,50)))return
  continueFall()
  action={...t,start:s.time,mode:2,angle,n:long?0:logsIn(t.h)}
  if(!long)split(action)
  tree=null
 }
 let missed=false
 // How far a stroke of the axe has come, in seconds of the plain one. The saw
 // and the plane share the hand and keep their own pace.
 const swingAge=()=>(s.time-swing.start)*(swing.tree?.saw?1:globalThis.toolCare?.pace('axe')||1)
 const miss=text=>{missed=true;releaseAxe();return notify(text)}
 function strike(x,y){
  missed=false
  // Commit to the chosen trunk through the backswing. Do not steal
  // the hit if the next frame sees a different trunk or a new yaw.
  if(swing.any){missed=!strikeAny('axe',ownWood);return}
  const target=swing.tree
  // The same trunk or stump, if it is still there and still meant.
  const standing=t=>{
   const o=woodNear(x,y).find(o=>o.key===t.key&&!!o.tree.stump===!!t.stump)
   return o&&(o.aim=aiming.judge(aiming.line(c[21],m),o,true))?o:null
  }
  if(Math.hypot(target.x-x,target.y-y)-(target.thick||0)>axeReach+.25||!eligible()){
   return miss('Swing missed · Move within '+axeReach+' m')
  }
  if(target.saw)return sawStroke(target)
  if(target.brush){releaseAxe();return sameSite(target)&&clearSite(target)}
  if(target.wood){
   if(stillFocused(target.wood)&&target.stage===focus.stage){
    if(target.stage===3){
     if(target.cm&&focus.built){
      if(crosscut(focus,target.cm,target.half,target.single)){
       if(audio)trailSound('crack')
       notify(target.single?(focus.sawn?'Section free · '+(pad.using?pad.legend('Y'):'F')+' to lift':'Cut again to free a section'):'Cut at '+measure(target.cm));focus=tree=marked=null;impact=s.time
      }
     }else if(target.cm)shape(focus,target.cm,target.half)
    }
    else workWood(focus,focus.stage+1)
   }
   return
  }
  if(target.stump){
   const now=standing(target)
   if(now)cutStump(now.tree)
   return
  }
  const now=standing(target)
  if(!now)return miss('Trunk blocked or already cut')
  const {contact:was,dir:from}=target
  let contact=now.aim.sure||now.aim.f>=.94?axeImpact(target):-1
  if(contact<=0)return miss('Swing missed · Face the trunk and adjust height')
  tree=target;impact=s.time
  const online=scope()
  let dir=target.dir
  if(was&&Math.abs(contact-was)<.07&&Math.cos(dir-from)>.99){
   contact=was;dir=from
  }
  if(heldAxe){
   // Stabilise tiny head-bob changes, but let a deliberate re-aim cut
   // a different face or height. Contact is still ray-tested each hit.
   if(notchAim?.key===target.key&&Math.abs(contact-notchAim.height)<.10&&Math.cos(dir-notchAim.dir)>.995){
    contact=notchAim.height;dir=notchAim.dir
   }else notchAim={key:target.key,height:contact,dir}
  }
  const part=trunkShare(things.hit('axe',globalThis.toolCare?.force('axe')),tree.need)
  let depth=online?0:recordCut(tree,contact,dir,part)
  if(depth<0){releaseAxe();return notify('No room for new marks')}
  if(!online)depth=tally(tree.key,part,depth)
  const fall=depth>=.9999
  globalThis.instruments?.hit([tree.x,tree.y,c[21]+contact],10,tree.bark)
  {const [a,b,h]=tree.point||[tree.x-Math.cos(dir)*tree.r,tree.y-Math.sin(dir)*tree.r,m.terrainLevel(tree.x,tree.y)+contact];m.woodChips?.(a,b,h,dir,tree.h,tree.lo,tree.hi)}
  if(!online){tree.depth=depth;tree.hits=Math.round(depth*tree.need)}
  if(audio&&!online)trailSound(fall?'crack':'chop',1-.02*tree.hits)
  if(fall||online){
   const best=clearWay(tree,dir,c[21])
   if(online){
    liveWorld.post([1,tree.x,tree.y,tree.h,tree.lo,tree.hi,dir,best,x,y,c[21],contact,...(whole()||giant(tree.h)||Math.round(tree.h*100)===2046?[0,1]:[])])
    return
   }
   fell(tree,contact,dir,best)
  }else{
   continueFall()
   action={...tree,start:s.time,mode:1,angle:dir,n:0}
  }
 }
 const fuel=()=>makings.campfire.find(affords)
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
  for(const fire of burning.values()){
   const [a,b,z]=fire.pos,d=(a-x)**2+(b-y)**2+(z-c[21])**2
   if(d<10000)list.push({x:a,y:b,z,d,burn:fire})
  }
  for(const f of [...globalThis.wildfire?.lights()||[],...globalThis.games?.lights?.(x,y)||[]])
   list.push({x:f.x,y:f.y,z:f.z,d:(f.x-x)**2+(f.y-y)**2+(f.z-c[21])**2,burn:f})
  list.sort((a,b)=>a.d-b.d)
  const mounts=new Float32Array(m.memory.buffer,m.torchBuffer(),193)
  const previous=mounts[0]
  mounts[0]=0
  for(const f of list)if(f.arm&&mounts[0]<32){
   mounts.set([f.x,f.y,f.z,...f.arm],1+6*mounts[0]++)
  }
  if(previous!==mounts[0])m.lampChanged?.()
  c[192]=Math.min(4,list.length)
  const count=Math.min(16,list.length),extra=new Float32Array(m.memory.buffer,m.lampBuffer(),48)
  m.setLampCount(count-4)
  for(let i=0;i<count;i++){
   const f=list[i],t=s.time+f.x,into=i<4?c:extra,at=i<4?193+4*i:4*(i-4)
   if(f.burn){
    // A wildfire draws its own flames. It only lends its light here.
    if(f.burn.light){into.set([f.x,f.y,f.z+1,-f.burn.light*(f.burn.still?1:1+.07*Math.sin(9*t)+.05*Math.sin(15.1*t))],at);continue}
    // Values above 3 identify a free flame, not a torch stand.
    into.set([f.x,f.y,f.z,3+f.burn.size],at)
    continue
   }
   if(f.arm){
    into.set([f.x+f.arm[0],f.y+f.arm[1],f.z+f.arm[2]-.62,-2.4-.08*Math.sin(10*t)],at)
    continue
   }
   into.set([f.x,f.y,f.post?f.z:m.elevation(f.x,f.y),(f.post?2.4:1)+.055*Math.sin(9*t)+.07*Math.sin(15.1*t)],at)
  }
  spot=null
  if(!eligible()||near||!fuel())return
  const u=Math.floor(x+Math.sin(s.yaw)*2.95)+.5,v=Math.floor(y+Math.cos(s.yaw)*2.95)+.5
  const z=m.elevation(u,v)
  if(Math.abs(z-c[21])>1||m.covered(u,v,z+1.1))return
  for(const f of list)if(Math.hypot(u-f.x,v-f.y)<2.25)return
  for(const [e,n] of [[0,0],[.75,0],[-.75,0],[0,.75],[0,-.75]]){
   if(Math.abs(m.elevation(u+e,v+n)-z)>.42||m.ceiling(u+e,v+n,z)<9999)return
  }
  if(m.findTree(u,v,s.yaw,z)&&c[168]<1.45)return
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
  if(!fuel())return notify('Campfire needs '+[...makings.campfire].reverse().map(makings.price).join(' or '))
  if(!spot)return notify('Choose flat, open ground away from trees')
  if(!forge.campEdit(spot[0],spot[1],spot[2],51))return
  pay(fuel());globalThis.recipePin?.made('campfire');save();sound(520,.38,.095);notify('Campfire lit · Step closer and open your pack to rest')
 }
 // Choosing the torch as a tool lights it, and the next tool puts it away.
 // Lit with its own button, it stays in the left hand beside any tool.
 let fromBelt=false
 function toolTorch(on){
  if(on?torch:!torch||!fromBelt)return
  toggle();fromBelt=on
 }
 function toggle(){
  fromBelt=false
  snake=false;torch=!torch;save();notify(torch?'Torch lit':'Torch stowed')
 }
 function close(){pack.close();menu(false)}
 function craftTab(show){
  pack.dataset.crafting=show?'yes':'no'
  $('bagTitle').textContent=show?'Crafting':'Backpack'
  $('viewCraft').setAttribute?.('aria-pressed',String(show))
  $('viewPack').setAttribute?.('aria-pressed',String(!show))
  pack.scrollTop=0
 }
 // Any recipe by its key, with the prices it can be made for: those of the
 // list, the campfire, and timber kits that other content brings.
 function recipeFor(key){
  if(key==='campfire')return {key,name:'Campfire',ways:makings.campfire}
  const r=byKey.get(key)
  if(r)return owns(r)||r.care&&toolCare.stops(r.care)?null:{key,name:r.name,ways:[r.needs]}
  const own=globalThis.worldContent?.list('recipe')?.find(r=>r.id===key)
  return own?{key,name:own.name,ways:[{log:own.cost}]}:null
 }
 const pinning={recipe:recipeFor,
  // What is really in the pack, also in a world where building is free.
  has:held,
  // The nearest piece of it that waits on the ground.
  lying(k){
   const [x,y]=alpine.local(s),world=scope(),kind=makings.goods[k].lies
   let best,far=96
   for(const d of drops){
    if(d.world!==world||d.tree||(d.pose[8]||0)!==kind)continue
    const a=(d.pose[0]+d.pose[3])/2,b=(d.pose[1]+d.pose[4])/2,r=Math.hypot(a-x,b-y)
    if(r<far){far=r;best=[a,b]}
   }
   return best
  },
  open:key=>key==='campfire'?backpack(false,'makeFire'):backpack(true,key)}
 // How a dial offers to pin a recipe, for any item of one.
 const pinMark=key=>!globalThis.recipePin?{}:{readState:()=>recipePin.is(key)?'Pinned':null,
  mark:{name:()=>recipePin.is(key)?'Unpin':'Pin',toggle:()=>recipePin.toggle(key)}}
 function craftDial(requested){
  if(typeof itemDial==='undefined')return
  const covers={Basics:'log',Building:'gable',Town:'chalet',Seats:'windsor',Home:'cupboard',Tables:'workTable',Garden:'cart',Zoo:'paddock',Tools:'axe',Upgrades:'pickDiamond'}
  const previews={
   Basics:['sawn','pillar','rack'],Building:['wallKit','steps','entry'],Town:['well','stall','belfry'],
   Seats:['armchair','sofa','stool'],Home:['bed','trestle','bookcase'],Garden:['signpost','wheel','planter'],
   Tables:['craftTable','workTable','fieldTable'],Tools:['pick','sword','torches'],Upgrades:['pickDiamond','axeIron','swordCopper']
  }
  const titles={Basics:'Timber',Town:'Village',Building:'Walls & roofs',Seats:'Seating',Garden:'Outdoors'}
  const items=areas.map(area=>{
   const children=recipes.filter(r=>r.shelf===area).map(r=>{
    const {key,name,needs}=r,owned=owns(r),busy=!r.gives&&!r.care&&(goods.beam||moving),stop=r.care&&toolCare.stops(r.care)
    const price=makings.price(needs),short=!affords(needs)
     const pins=owned||stop?{}:pinMark(key)
     return {name,key,art:()=>craftPicture(key),disabled:owned||!!stop||(short?!pins.mark:busy),...pins,
      note:owned?'Equipped':stop?stop:short?'Need '+price:busy?'Finish placing first':(r.care?.mend?'Repair · ':'Craft · ')+price,
      choose:short&&pins.mark?null:()=>{
      shelf=area;stock();$('make'+key).click()
      if(pack.open){close();notify(labelForTool(key,name))}
     }}
   })
   if(area==='Zoo'){
    const groups=[
     ['Enclosures','aviary',Object.keys(geo.penSizes)],
     ['Food & water','hayCradle',['manger','trough','hayCradle','browse','nectar','fishTray']],
     ['Shelters','nestBox',['shade','nestBox','tunnel']],
     ['Play & rest','roost',['perches','forage','bask','scratcher','roost']]
    ]
    return {name:area,art:()=>craftPicture(covers.Zoo),note:children.length+' recipes',
     children:groups.map(([name,image,keys])=>({name,art:()=>craftPicture(image),children:children.filter(item=>keys.includes(item.key))}))}
   }
   if(area==='Garden'&&globalThis.plumbing)children.push({name:'Water line',key:'intake',art:()=>craftPicture('well'),
    note:'Place at water · Pipes & hose',choose:()=>{close();plumbing.start()}})
   const examples=previews[area]?.map(key=>children.findIndex(child=>child.key===key))
   return {name:titles[area]||area,children,examples,art:()=>craftPicture(covers[area]),note:children.length+' recipes'}
  })
  function labelForTool(key,name){return key==='torches'?'Two torches · Slot 4':byKey.get(key)?.care?.mend?name+' · As good as new':name+' equipped'}
  if(globalThis.gear)items.push(globalThis.panelDial?.gear()||{name:'Equipment',icon:'shield',note:'View and equip',choose:()=>globalThis.gear.open()})
  if(!scope()&&globalThis.garden?.seedMenu)items.push(garden.seedMenu(close))
  if(supply())items.push({name:'Wood type',icon:'tree',note:'Choose for next build',
   children:woodNames.map((name,i)=>({name,art:'<svg viewBox="0 0 80 64"><circle cx="40" cy="32" r="29" fill="'+tones[i]+'"/><circle cx="40" cy="32" r="22" fill="#ffd58e"/><circle cx="40" cy="32" r="14" stroke="#ab6843" stroke-width="4" fill="none"/><circle cx="40" cy="32" r="5" fill="#ab6843"/></svg>',disabled:!unlimited()&&!bins[i],
    note:(unlimited()?'∞':bins[i])+' logs'+(i===nextWood()?' · Selected':''),
    choose:()=>{preferred=i;save();stock();craftDial()}}))})
  const custom=globalThis.worldContent?.list('recipe')||[]
  if(custom.length)items.push({name:'Timber kits',art:()=>craftPicture('sawn'),children:custom.map(r=>({
   key:r.id,name:r.name,art:()=>craftPicture(r.shape==='plank'?'sawn':'log'),
   disabled:!!(goods.beam||moving||supply()<r.cost&&!globalThis.recipePin),note:r.length+' m · '+r.cost+' logs',...pinMark(r.id),
   choose:supply()<r.cost&&globalThis.recipePin?null:()=>{
    if(goods.beam||moving||supply()<r.cost)return
    goods.beam={len:r.length,r:r.radius,kind:0,board:r.shape==='plank',world:scope(),...reserve({log:r.cost})}
    globalThis.recipePin?.made(r.id)
    fine=preview=null;vertical=snake=false;save();close();trail.select(0);notify(r.name+' ready · Aim and place')
   }
  }))})
  if(requested){
   const area=items.flatMap(row=>row.name==='Zoo'?row.children:[row]).find(group=>group.children?.some(item=>item.key===requested))
   if(area){
    itemDial.show({title:area.name,items:area.children,at:area.children.findIndex(item=>item.key===requested),
     exit:()=>craftDial(),alternate:{name:'All recipes',choose:()=>craftDial()}})
    return
   }
  }
  itemDial.show({title:'Crafting',items,detail:countLabel()+' logs · '+(supply()?woodNames[nextWood()]:'Collect wood'),
   exit:close,list:()=>{$('area'+shelf).focus()},alternate:{name:'Backpack',choose:()=>packDial()}})
 }
 // Money and stock occupy the same pack snapshot. A trade cannot be
 // replayed by the terrain journal or spend a dev-mode virtual supply.
 const merchandise=()=>Object.entries(makings.goods).filter(([,g])=>g.worth).map(([k,g])=>[k,g.name,g.worth,g.shelf])
 const coins=()=>Number.isSafeInteger(goods.coins)&&goods.coins>0?goods.coins:0
 const quantity=key=>Number.isSafeInteger(held(key))?held(key):0
 // A trader has a purse and a shelf of their own, filled again every day. What
 // you sell them is there to buy back. None of it is saved.
 const traders=new Map()
 function trader(name){
  const day=Math.floor(globalThis.garden?.days??s.time/86400)
  let t=traders.get(name)
  if(t?.day!==day)traders.set(name,t={day,...makings.holder({coins:1200,...Object.fromEntries(merchandise().map(([k,,worth])=>[k,Math.max(5,Math.min(60,Math.round(240/worth)))]))})})
  return t
 }
 const pocket={count:k=>k==='coins'?coins():quantity(k),room:k=>k!=='coins'&&kept(k)?.room()===false?0:Number.MAX_SAFE_INTEGER-pocket.count(k),
  take(k,n){if(k==='coins')goods.coins=coins()-n;else lose(k,n)},add(k,n){if(k==='coins')goods.coins=coins()+n;else gain(k,n)}}
 function trade(key,count,buy,from='Pinecrest'){
  const row=merchandise().find(r=>r[0]===key)
  if(!row||!Number.isSafeInteger(count)||count<=0||unlimited())return false
  const price=buy?Math.ceil(row[2]*1.5):row[2],money={gives:{coins:price}},ware={gives:{[key]:1}}
  if(!makings.deal(buy?{who:money,what:ware}:{who:ware,what:money},pocket,trader(from),count).ok)return false
  save();globalThis.worlds?.auto?.();return true
 }
 const coinArt='<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="27" fill="#c47324" stroke="#ffda71" stroke-width="4"/><circle cx="32" cy="30" r="21" fill="#ffc84c"/><path d="M32 13L45 30 32 47 19 30Z" fill="#b96221"/><path d="M32 13V31L19 30Z" fill="#fff7bf"/></svg>'
 const tradeArt=k=>makings.goods[k].art?.()||(k==='log'?craftPicture('log'):k==='torches'?torchIcon.replace('<svg','<svg style="fill:#ffc562"'):k==='kindling'?fireIcon.replace('<svg','<svg style="fill:#ff9765"'):gemBadge([k,makings.goods[k].colour]))
 function market(fromRanger=false,receipt=''){
  if(typeof itemDial==='undefined')return
  const place=fromRanger==='Juniper'?'Juniper':'Pinecrest',seller=trader(place)
  function amount(row,buy){
   const [k,name,value]=row,price=buy?Math.ceil(1.5*value):value,held=quantity(k)
   const max=buy?kept(k)?.room()===false?0:Math.min(seller.count(k),Math.floor(coins()/price)):Math.min(held,Math.floor(seller.count('coins')/price))
   const items=[...new Set([1,5,10,...(buy?[]:[max])])].filter(n=>n>0&&n<=max).map(n=>({
    name:(buy?'Buy ':'Sell ')+n,art:tradeArt(k),note:(buy?'Pay ':'Get ')+price*n+' coins',
    choose:()=>{
     const ok=trade(k,n,buy,place)
     if(ok){sound(buy?533:705,.16,.066);$('woodTotal').textContent=countLabel();stock()}
     market(fromRanger,ok?(buy?'Bought ':'Sold ')+n+' '+name+' · '+(buy?'−':'+')+n*price:'Stock changed')
    }
   }))
   return {name,short:name,art:tradeArt(k),disabled:!items.length,note:(buy?seller.count(k)+' here':held+' owned')+' · '+price+' coins each',
    detail:held+' owned · '+coins()+' coins'+(buy?'':' · The trader has '+seller.count('coins')),children:items}
  }
  const shelves=[...new Set(merchandise().map(r=>r[3]))].map(name=>[name,merchandise().filter(r=>r[3]===name)])
  const items=[false,true].map(buy=>({name:buy?'Buy':'Sell',art:buy?packIcon.replace('<svg','<svg style="fill:none;stroke:#8bf7de;stroke-width:1.6"'):coinArt,disabled:unlimited(),
   note:unlimited()?'Turn off free materials':buy?'Restock your pack':'The trader has '+seller.count('coins')+' coins today',
   children:shelves.map(([name,list])=>{
    const tray=r=>makings.goods[r[0]].tray,on=t=>list.filter(r=>tray(r)===t).map(r=>amount(r,buy))
    const more=[...new Set(list.map(tray).filter(Boolean))]
    return {name,art:tradeArt(list[0][0]),detail:coins()+' coins',children:[...on(undefined),...more.map(t=>{
     const children=on(t)
     return {name:t,art:children[0].art,detail:coins()+' coins',disabled:children.every(c=>c.disabled),children}
    })]}
   })}))
  itemDial.show({title:(fromRanger==='Juniper'?'Juniper market':'Pinecrest trading post')+' · '+coins()+' coins',items,detail:receipt||'Trade with the rangers',
   exit:()=>fromRanger?menu(false):packDial(),listName:'Backpack',list:()=>{if(fromRanger){menu(false);backpack(false)}else packDial()}})
 }
 function cook(k){
  if(!near||!held(k))return
  lose(k);save();close();trail.eat()
  if(typeof trailSound==='function')trailSound('spark',.7)
  notify('Cooked and ate a '+makings.one(k)+' · '+held(k)+' left')
 }
 function packDial(requested){
  craftTab(false)
  if(typeof itemDial==='undefined')return
  const items=[{name:'Crafting',art:craftPicture('log'),note:'Open recipes',choose:()=>{craftTab(true);craftDial()}}]
  items.push({name:'Trade',art:coinArt,note:coins()+' coins · Pinecrest',choose:()=>market()})
  const progress=gems.filter(([name])=>goods[name]).length+' / '+gems.length+' collected'
  items.push({name:'Gems',art:gemBadge(gems[4]),note:progress,detail:progress,
   children:gems.map(g=>{
    const [name,,ways]=g,note=ways.map(k=>makings.finds[k].says).join(' · ')
    return {name:name+' ×'+(goods[name]||0),art:gemBadge(g),note,choose:()=>{close();notify(name+' · '+note)}}
   })})
  for(const [id,label,icon] of [['packTorch','torchText','flame'],['makeFire','makeText','sun'],['waitFire',null,'clock'],['holdSnake',null,'paw']]){
   const button=$(id)
   if(!button.hidden)items.push({key:id,name:$(label||id).textContent,icon,disabled:button.disabled,
    note:button.disabled?'Check campsite or supplies':'Use',choose:()=>button.click(),...id==='makeFire'&&!near?pinMark('campfire'):{}})
  }
  if(globalThis.gear)items.push(globalThis.panelDial?.gear()||{name:'Equipment',icon:'shield',note:'View and equip',choose:()=>globalThis.gear.open()})
  if(!scope()&&globalThis.garden?.seedMenu)items.push(garden.seedMenu(close))
  const food=globalThis.harvest?.foods()||[]
  // The day's catch is cooked over a fire, and eaten there.
  const catch_=Object.entries(makings.goods).filter(([k,g])=>g.cook&&held(k))
  if(catch_.length)items.push({name:'Catch',art:tradeArt(catch_[0][0]),note:near?'Cook and eat':'Cook it at a campfire',children:catch_.map(([k,g])=>(
   {name:g.name+' ×'+held(k),art:tradeArt(k),disabled:!near,note:near?'Cook and eat · Restores health':'Stand at a campfire to cook it',choose:()=>cook(k)}))})
  if(food.length)items.push({name:'Harvest',art:food[0].art,note:food.length+(food.length===1?' crop':' crops')+' to eat or brew',children:food})
  if(requested?.gem!=null){
   itemDial.show({title:'Gems',items:items[2].children,at:requested.gem,exit:()=>packDial()})
   return
  }
  const at=Math.max(0,items.findIndex(it=>requested&&(it.key===requested||it.name===requested)))
  itemDial.show({title:'Backpack',items,at,detail:countLabel()+' logs · '+goods.kindling+' kindling',
   exit:close,listName:'Inventory',list:()=>$('viewPack').focus()})
 }
 $('viewCraft').onclick=()=>{craftTab(true);craftDial()}
 $('viewPack').onclick=packDial
 function backpack(crafting=true,requested){
  if(!eligible()||panel)return
  // A pinned recipe that can be made now is what they came for.
  if(crafting&&!requested&&!goods.beam&&!moving){
   const ready=globalThis.recipePin?.ready
   if(ready&&ready!=='campfire')requested=ready
  }
  menu(true);$('menu').close()
  if(typeof trail!=='undefined')trail.refresh()
  stock()
  $('woodTotal').textContent=countLabel()
  $('makeText').textContent=near?'Put out campfire':unlimited()?'Campfire · Free':'Build campfire · '+makings.price(fuel()||makings.campfire.at(-1))
  $('makeFire').disabled=!near&&(!spot||!fuel())
  $('siteText').textContent=near?'The fire stays here until you put it out.':!fuel()?'Gather '+makings.price(makings.campfire.at(-1))+' to build a campfire.':!spot?'Face level ground outdoors, away from trees.':'Place it three meters ahead on the ground.'
  $('holdSnake').textContent=snake?'Put snake away':'Hold snake'
  $('torchText').textContent=torch?'Stow torch':'Light torch'
  $('waitFire').hidden=!near||joined||skyRules.dayLock
  $('waitFire').textContent=night?'Rest until morning':'Rest until nightfall'
  $('campTime').textContent=clock+'  ·  '+(typeof skyTime!=='undefined'?'Local solar time · F7 for date and speed':'Earth turns in real time.')
  craftTab(crafting)
  pack.showModal();pack.scrollTop=0
  if(crafting)craftDial(requested)
  else packDial(requested)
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
  if(sitting||!axeOut()||!chop())return false
  if(swing?.tree?.saw){heldAxe=source;return true}
  if(!swing||swing.tree?.stage===3||carrying())return true
  if(heldAxe!==source)notchAim=null
  heldAxe=source
  lockKey=swing.key??null
  return true
 }
 function releaseAxe(source){
  if(source!=null&&heldAxe!==source)return
  if(swing?.tree?.saw&&!swing.struck)swing=null
  heldAxe=null;lockKey=null;notchAim=null
 }
 function axeButton(button,other,press){
  let down=false
  button.onpointerdown=e=>{
   if(e.button!==0)return
   down=axeOut()||removing()||!!press
   if(!down)return
   e.preventDefault()
   button.setPointerCapture?.(e.pointerId)
   if(removing()){trail.press();return}
   if(press?press('pointer'):other?.())return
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
 $('toolRack').append(controls)
 const usePrompt=document.createElement('button')
 usePrompt.id='objectUse';usePrompt.hidden=true
 usePrompt.onclick=()=>!usePrompt.inert&&beamKey('Enter')
 $('controlDock').append(usePrompt)
 let lastTools='',outOfView=false
 // A tap clears one target. A held stroke also samples between frames.
 let target=null,flashAt=-10,lastSculpt=-10,drillGap=.17
 const removeBar=document.createElement('div')
 removeBar.id='removeBar';removeBar.hidden=true
 const removeLabel=document.createElement('span'),restore=document.createElement('button')
 const arcMode=document.createElement('button')
 arcMode.onclick=()=>trail.select(8)
 restore.onclick=()=>forge.undo(trail.beamMode==='Clear'?'remove':'beam')
 removeBar.append(arcMode,removeLabel,restore);$('toolRack').append(removeBar)
 const nails=document.createElement('div'),buttons=[]
 nails.id='jointPins';$('hud').append(nails)
 const lockPins=[]
 function makePin(){
  const pin=document.createElement('button')
  if(!lockPins.length)pin.id='postLock'
  pin.className='postTarget';pin.hidden=true;$('hud').append(pin)
  lockPins.push(pin)
  pin.onpointerenter=()=>{if(!postLock)hoverPosts=pin.plan?.posts}
  pin.onpointerleave=()=>{if(samePosts(hoverPosts,pin.plan?.posts))hoverPosts=null}
  pin.onpointerdown=e=>{e.stopPropagation();pin.pair=pin.plan?.posts}
  pin.onclick=e=>{
   e.stopPropagation()
   if(!eligible()||panel||paused||pin.hidden||!canLock()||e.detail&&!samePosts(pin.pair,pin.plan.posts))return
   togglePosts(pin.plan)
  }
  return pin
 }
 const lockPin=makePin()
 function drawLock(p){
  const target=lockPlan(),plans=[target]
  if(!postLock)for(const t of openings){
   if(plans.length>=4)break
   if(!samePosts(t.posts,target.posts))plans.push(t)
  }
  const dock=controls.getBoundingClientRect()
  const available=new Set(lockPins)
  // Keep the same button under the pointer when the preferred bay changes.
  const pins=plans.map(t=>{
   const pin=lockPins.find(b=>available.has(b)&&samePosts(b.plan?.posts,t.posts))
   if(pin)available.delete(pin)
   return pin
  })
  for(let i=0;i<plans.length;i++){
   const pin=pins[i]||available.values().next().value||makePin()
   available.delete(pin);drawOpening(p,plans[i],pin,dock,i)
  }
 }
 function drawOpening(p,plan,lockPin,dock,index){
  const [x,y]=alpine.local(p)
  const base=t=>geo.at(t.pose,t.pose[2]<t.pose[5]?0:1)
  const [a,b]=plan.posts.map(base),[u,v,h]=geo.scale(geo.add(a,b),.5)
  const floor=Math.max(foot(u,v),h)+.045
  const q=pointInView(p,u-x,v-y,floor-c[21]-p.h)
  // Aiming at the middle of a tall post often puts the ground below
  // the screen. Keep the handle just above the build panel in that case.
  if(!q||q[0]<0||q[0]>W||q[1]<0||q[1]>H*2.5)return
  const left=Math.max(33,Math.min(innerWidth-33,q[0]*innerWidth/W)),ground=q[1]*innerHeight/H
  const top=Math.max(28,Math.min(ground,innerHeight-34,left>dock.left-24&&left<dock.right+24?dock.top-38:Infinity))
  for(let i=0;i<index;i++){
   const other=lockPins[i]
   if(other!==lockPin&&!other.hidden&&Math.hypot(parseFloat(other.style.left)-left,parseFloat(other.style.top)-top)<55)return
  }
  lockPin.plan=plan
  lockPin.hidden=false
  lockPin.style.left=left+'px';lockPin.style.top=top+'px'
  lockPin.style.setProperty('--stem',Math.max(0,ground-top)+'px')
  lockPin.dataset.pad=String(pad.using&&!index)
  lockPin.dataset.primary=String(!index)
  if(lockPin.dataset.locked!==String(!!postLock)){
   lockPin.dataset.locked=String(!!postLock)
   lockPin.title=postLock?'Unlock posts':'Lock both posts'
   lockPin.setAttribute('aria-label',lockPin.title)
   lockPin.setAttribute('aria-pressed',lockPin.dataset.locked)
   lockPin.innerHTML='<svg viewBox="0 0 24 24"><path d="M3 4v16M21 4v16M3 13h4m10 0h4M9 10V8a3 3 0 0 1 6 0'+(postLock?'v2':'')+'"/><rect x="7" y="10" width="10" height="8" rx="2"/><path d="M12 13v2"/></svg>'
  }
 }
 let activePin
 const sameJoint=(a,b)=>a&&b&&a.a===b.a&&a.b===b.b
 function closestPin(e,button){
  if(!Number.isFinite(e.clientX))return button.hit
  let chosen,best=22
  for(const b of buttons)if(b.hit){
   const {v}=b.hit,dist=Math.hypot(v[0]*innerWidth/W-e.clientX,v[1]*innerHeight/H-e.clientY)
   if(dist<=best){chosen=b.hit;best=dist}
  }
  return chosen
 }
 function markJoints(p,x,y,eye,reach,aim=22){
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
    const bias=sameJoint(pin,activePin)&&error>5?2:0
    const score=error-bias+depth*.1
    if(depth<=reach+.55&&error<aim+bias&&score<best){active=pin;best=score}
   }
  }
  points.sort((a,b)=>b.depth-a.depth)
  activePin=active
  if(active)target=active
  for(let n=0;n<Math.max(buttons.length,points.length);n++){
   const pin=points[n]
   let btn=buttons[n]
   if(!btn){
    btn=document.createElement('button')
    btn.setAttribute('aria-label','Detach joint');btn.title='Detach joint'
    btn.onpointerdown=e=>{e.stopPropagation();btn.down=closestPin(e,btn)}
    btn.onclick=e=>{
     e.stopPropagation()
     const hit=e.detail?btn.down:btn.hit
     if(!hit||!sameJoint(hit,e.detail?closestPin(e,btn):btn.hit)||!removing())return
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
 // What the laser takes with the ground. Dig fells trees. Drill never stops
 // for anything that grew or lies there by nature. Builds stop both.
 const melts=(mode,kind)=>kind===2&&mode==='Dig'||mode==='Drill'&&[2,7,8].includes(kind)
 let felled=false
 function removeTarget(repeat=false,quiet=false){
  if(globalThis.fieldItems?.priority)return false
  if(repeat&&target?.a)return false
  if(!target||!removing()){if(!quiet)notify('Aim at a piece, wall or wild animal');return false}
  const hit=target;target=null
  if(hit.mode&&hit.mode!==trail.beamMode)return false
  if(hit.wall){
   if(repeat&&s.time>=lastSculpt&&s.time-lastSculpt<.17)return false
   lastSculpt=s.time;flashAt=s.time
   if(audio)trailSound('rock',.82)
   // One held stroke brings down one building or street thing.
   if(felled)return false
   const struck=collapse.strike(hit.wall,things.hit('arcBeam'),true)
   felled=collapse.finished(hit.wall)
   return struck
  }
  if(hit.area)return removeArea(hit.area,repeat)
  if(hit.sculpt&&hit.mode==='Drill'){
   const dt=s.time-lastSculpt
   if(repeat&&dt>=0){
    // New ground takes a while to lay. The first frame after a step tells how
    // long, and a slow computer gets fewer, larger steps, never past Dig's.
    drillGap??=Math.min(.17,Math.max(.045,2.5*dt))
    if(dt<drillGap)return false
   }
   lastSculpt=s.time;drillGap=null
   return forge.drillStroke(hit.sculpt,repeat&&dt>=0?Math.min(.25,dt):.1)
  }
  if(hit.sculpt){
   if(repeat&&s.time>=lastSculpt&&s.time-lastSculpt<.17)return false
   lastSculpt=s.time
   if(!forge.beamStroke(hit.sculpt))return false
   flashAt=s.time
   return true
  }
  if(trail.beamMode&&trail.beamMode!=='Clear'&&!melts(trail.beamMode,hit.data[0]))return false
  if(!forge.campEdit(...hit.ids,hit.data,235,trail.beamMode==='Drill'?forge.drillId():undefined))return false
  if(!hit.a){flashAt=s.time;beamCache=remoteCache=null}
  if(!repeat||s.time>=nextZap){sound(hit.a?212:repeat?570:740,.11,.064);nextZap=s.time+.065}
  if(!repeat)notify(hit.a?'Joint detached · Both pieces kept':hit.label+' removed')
  if(hit.a)return 'joint'
  return true
 }
 // Clear takes one object, or everything within a radius of the aim
 // point. A joint pin always acts on its own joint, whatever the range.
 // A shared world takes one network packet's worth of edits at a time.
 const eraseLimit=()=>scope()?24:240
 let areaStroke=null,areaAt=-10,stockCache
 const clearing=()=>typeof trail!=='undefined'&&trail.beamMode==='Clear'
 function sizeEraser(d){
  forge.resize(d,'clear')
  stockCache=null
 }
 // Settlement pieces around the aim point. The nearby list used for
 // single picks is centred on the player and stops at 12 m.
 function stockAround(x,y,z){
  const rev=m.worldRevision(),old=stockCache
  if(old&&old.rev===rev&&Math.hypot(x-old.x,y-old.y,z-old.z)<1)return old.list
  const list=[]
  if(m.stockNearby){
   const found=new Int32Array(m.memory.buffer,m.stockNearby(x,y,z,1),384).slice()
   for(let i=1;i<=found[0];i++){
    const t=stockPiece(found[i])
    if(t)list.push(t)
   }
  }
  stockCache={rev,x,y,z,list}
  return list
 }
 function eraseArea(at,radius,candidates){
  const [x,y,z]=at,found=new Map()
  // Ground separates a cave from the forest standing above it.
  const below=(a,b,h)=>m.elevation(a,b)-h>2
  const buried=below(x,y,z)
  function test(label,ids,data,q){
   const v=[q[3]-q[0],q[4]-q[1],q[5]-q[2]],w=[x-q[0],y-q[1],z-q[2]]
   const f=Math.max(0,Math.min(1,geo.dot(v,w)/(geo.dot(v,v)||1)))
   const d=Math.max(0,Math.hypot(...w.map((n,i)=>n-v[i]*f))-Math.min(q[6],.6))
   if(d>radius||below(q[0]+v[0]*f,q[1]+v[1]*f,Math.max(q[2],q[5]))!==buried)return
   const key=data[0]+(data[0]===7?'/'+data[1]:'')+'@'+ids,old=found.get(key)
   if(!old||d<old.d)found.set(key,{label,ids,data,q:old&&old.q[6]<q[6]?old.q:q,d})
  }
  for(const o of candidates)if(!o.wood)test(o.label,o.ids,o.data,o.q)
  const wood=t=>{
   const q=shop.pose(t)
   if(q&&!lifted(t)&&Math.abs(q[0]-x)<radius+30&&Math.abs(q[1]-y)<radius+30)
    test(t.board?'Raft':q[12]?'Plank':t.stock?'Beam':'Log',t.ids,[0],q)
  }
  for(const list of [beams.values(),fallen.values()])for(const t of list)if(t.stage===3)wood(t)
  for(const t of stockAround(x,y,z))wood(t)
  for(const o of trail.nearby?.()||[]){
   if(!o.id||o.ref||o.kind||o.type===512||!species[o.type])continue
   const h=.5*(o.k||1)
   test(species[o.type],[o.id&65535,o.id>>>16],[1,Math.round(100*o.x),Math.round(100*o.y)],
    [o.x,o.y,o.z,o.x,o.y,o.z+2*h,h,0,4])
  }
  const all=[...found.values()].sort((a,b)=>a.d-b.d),limit=eraseLimit()
  return {at,radius,list:all.slice(0,limit),total:all.length}
 }
 // Wider than an arm's work, the beam takes the plants of a whole area. That
 // is one dated edit, the same for ten trees or ten thousand, and the forest
 // comes back with time. Everything built and every animal stays.
 const widest=10
 function clearWide(area,repeat){
  const last=areaStroke?.at,[x,y]=area.at.map(Math.round)
  if(repeat&&(s.time>=areaAt&&s.time-areaAt<.17||last&&Math.hypot(x-last[0],y-last[1])<.5*area.radius))return false
  areaAt=s.time
  if(m.elevation(...area.at)-area.at[2]>2){if(!repeat)notify('Aim at open ground to clear this wide');return false}
  areaStroke??={id:forge.strokeId(),used:0}
  areaStroke.used??=0
  if(!forge.clearLand(x,y,area.radius,areaStroke.id,areaStroke.used)){
   if(!repeat)notify('This world can’t keep any more cleared areas')
   return false
  }
  areaStroke.used++;areaStroke.at=[x,y]
  flashAt=s.time;beamCache=remoteCache=stockCache=null
  sound(repeat?570:740,.14,.07)
  notify('Plants cleared · '+(pad.using?pad.legend('X Undo'):mobileDisplay?'Undo':'Backspace')+' to bring back')
  return true
 }
 function removeArea(area,repeat){
  if(area.wide)return clearWide(area,repeat)
  if(repeat&&s.time>=areaAt&&s.time-areaAt<(areaStroke?.count?.26:.46))return false
  // One press is one undo step, however far the beam is swept.
  areaStroke??={id:forge.strokeId(),used:0,count:0,gone:0}
  if(areaStroke.used+area.list.length>65535)return false
  const gone=forge.eraseMany(area.list,areaStroke.id,areaStroke.used)
  if(!gone){areaAt=s.time;return false}
  areaStroke.gone+=gone
  areaStroke.used+=area.list.length
  if(repeat)areaStroke.count++
  areaAt=flashAt=s.time;beamCache=remoteCache=stockCache=null
  sound(repeat?570:740,.14,.07)
  if(gone===area.list.length)notify(areaStroke.gone+(areaStroke.gone===1?' object':' objects')+' removed · '+(pad.using?pad.legend('X Undo'):mobileDisplay?'Undo':'Backspace')+' to bring back')
  return true
 }
 function drawArea(p,area,tools){
  const [x,y]=alpine.local(p),base=c[21]+p.h
  const at=(a,b,z)=>pointInView(p,a-x,b-y,z-base)
  // Outline what is closest in full. Mark the rest in a single path.
  for(const o of area.list.slice(0,48))tools.trace(o.q,'#ff7a58',false,true)
  ctx.save();ctx.lineCap='round';ctx.beginPath()
  for(const {q} of area.list.slice(48)){
   const a=at(q[0],q[1],q[2]),b=at(q[3],q[4],q[5])
   if(a&&b){ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1])}
  }
  ctx.strokeStyle='#ff8769b8';ctx.lineWidth=3*tools.scale;ctx.stroke()
  // The ring follows the ground, or stays level on a deck or in a cave.
  const [u,v,z]=area.at,level=Math.abs(m.terrainLevel(u,v)-z)>1.5
  ctx.beginPath()
  let open=false
  for(let i=0;i<=56;i++){
   const a=u+area.radius*Math.cos(i*Math.PI/28),b=v+area.radius*Math.sin(i*Math.PI/28)
   const q=at(a,b,(level?z:m.terrainLevel(a,b))+.06)
   if(!q){open=false;continue}
   if(open)ctx.lineTo(q[0],q[1])
   else ctx.moveTo(q[0],q[1])
   open=true
  }
  tools.stroke('#ff987d',2);ctx.restore()
  forge.finder(at(u,v,z),area.radius,'#ff987d')
  // Say how many will go before the first press.
  const n=area.list.length,label=area.wide?'Plants within '+area.radius+' m':n?n+(n===1?' object':' objects')+(area.total>n?' of '+area.total:''):'Nothing in range'
  globalThis.instruments?.target(area.at,n||area.wide?label:'')
  ctx.save();ctx.font='600 '+15*tools.scale+'px system-ui';ctx.textAlign='center';ctx.lineJoin='round'
  ctx.strokeStyle='#031624d9';ctx.lineWidth=4*tools.scale;ctx.fillStyle=n||area.wide?'#ffd2c4':'#e6eef2'
  ctx.strokeText(label,W/2,H/2+38*tools.scale);ctx.fillText(label,W/2,H/2+38*tools.scale);ctx.restore()
 }
 let beamCache,remoteCache,lastBeam,nextZap=0
 function scenery(x,y,remote=false){
  // Reuse the nearby patch until the player moves, the world changes
  // or a new bird perch may have appeared. Never retain a stale hit.
  const rev=m.worldRevision()
  const cache=remote?remoteCache:beamCache
  if(cache&&Math.hypot(x-cache.x,y-cache.y)<3&&rev===cache.rev&&Math.abs(s.time-cache.time)<1)return cache.list
  const list=[]
  if(remote)remoteCache={x,y,rev,time:s.time,list}
  else beamCache={x,y,rev,time:s.time,list}
  if(m.beamNear){
   const v=new Float32Array(m.memory.buffer,m.beamNear(x,y),1+768*8)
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
 // A mounted torch is a lamp. Only the explicit ignite mode starts
 // combustion. Keep the object intact until the final, undoable edit.
 function ignite(){
  if(!lighting()||!torch||!tinder)return notify('Aim the lit torch at something that burns within 4 m')
  // What the camp doesn't own burns in the fire that everything shares.
  if(tinder.thing){
   const [x,y]=tinder.thing.point
   if(!globalThis.wildfire?.ignite(x,y,{power:1,reach:140,spot:0,size:8}))return notify(room?'Fire stays off in shared worlds':'Too wet to burn')
   sound(126,.22,.06);notify(tinder.label+' ignited · Water puts it out');return
  }
  const {ids,data,label,q}=tinder,key=data+'@'+ids
  if(burning.has(key))return notify('Already burning')
  if(burning.size>=4)return notify('Wait for a fire to burn out')
  const duration=label==='Tree'?8:label==='Bush'?2.6:4.5
  burning.set(key,{ids,data,label,q,start:s.time,litAt:globalThis.atmosphere?.time?.(s),duration,pos:q.slice(0,3),size:.45})
  sound(126,.22,.06);notify(label+' ignited · Water puts it out')
 }
 function burnStep(){
  for(const [key,b] of burning){
   const elapsed=b.litAt==null?s.time-b.start:globalThis.atmosphere.time(s)-b.litAt
   const f=Math.max(0,elapsed/b.duration)
   let q=b.q
   if(b.data[0]===0){
    const wood=shop.lookup(b.ids)
    if(!wood){burning.delete(key);continue}
    q=shop.pose(wood)
   }
   const r=Math.min(.75,q[6]),a=s.time*3.1
   const t=b.label==='Tree'?.04+Math.min(.68,f*f*.78):.5+.3*Math.sin(f*7)
   const [x,y,z]=q.slice(0,3).map((v,i)=>v+t*(q[i+3]-v))
   b.pos=[x+Math.cos(a)*r,y+Math.sin(a)*r,z+.08]
   b.size=(b.label==='Tree'?1.72:.91)*Math.min(1,.24+f*6,.14+(1-f)*6)+.05*Math.sin(a*4)
   const outdoor=m.ceiling?.(x,y,z)>9999
   if(outdoor&&(s.rain>.25||globalThis.atmosphere?.rain?.(x,y)>.25)||
     m.waterDepth?.(x,y)>.04&&m.elevation(x,y)+m.waterDepth(x,y)>z||
     m.caveWater?.(x,y,z)>z+.05){burning.delete(key);continue}
   const band=Math.min(6,Math.floor(f*6))
   if(outdoor&&band&&band!==b.band){
    b.plume??={x,y,z,r:30,power:b.label==='Tree'?.46:b.label==='Bush'?.09:.18}
    globalThis.atmosphere?.burn?.(b.plume,key,band)
    b.band=band
   }
   // A burning tree or bush lights what stands around it.
   if(outdoor&&f>.4&&!b.passed&&(b.label==='Tree'||b.label==='Bush')){
    b.passed=true
    globalThis.wildfire?.ignite(b.q[0],b.q[1],{power:1,reach:140})
   }
   if(f>=1){
    burning.delete(key)
    forge.campEdit(...b.ids,b.data,235)
    beamCache=remoteCache=null
   }
  }
 }
 function aimRemove(p,fire=false){
  const ray=p.basis[2],off=p.shoulder||[0,0,0]
  const [x,y]=alpine.local(p),eye=c[21]+p.h
  const from=[x+off[0],y+off[1],eye+off[2]]
  const mode=fire?'Clear':trail.beamMode||'Clear',sculpt=mode!=='Clear'
  let status=''
  const ground=!fire&&forge.beamTrace(sculpt?mode:'Dig',why=>status=why)
  // Query the hit neighbourhood too. Growing the player-centred query
  // with altitude would enumerate an entire forest on every frame.
  const limit=(fire?4:forge.sightReach())+Math.hypot(...off),candidates=scenery(x,y).slice()
  if(ground&&(ground.wide||ground.exterior)&&Math.hypot(ground.x-x,ground.y-y)>22)
   candidates.push(...scenery(ground.x,ground.y,true))
  let reach=limit
  target=null
  function choose(label,ids,data,q,wood){candidates.push({label,ids,data,q,wood})}
  for(const {t,q} of binder.targets)choose(t.board?'Raft':q[12]?'Plank':t.stock?'Beam':'Log',t.ids,[0],q,t)
  if(m.oreCount?.()){
   const ore=new DataView(m.memory.buffer,m.oreList(),4096)
   for(let i=0;i<m.oreCount();i++){
    const a=ore.getInt32(16*i,true),b=ore.getInt32(16*i+4,true),z=ore.getFloat32(16*i+12,true)
    if(!oreTaken.has(point(a,b)))choose('Ore',[a,b],[8],[a+.5,b+.5,z,a+.5,b+.5,z+.95*(m.oreScale?.(i)||1),.76*(m.oreScale?.(i)||1),0,4])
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
  const firing=trail.firing&&!fire&&!globalThis.fieldItems?.priority
  const range=sculpt||fire?0:forge.sizeOf('clear')
  if(!trail.firing){areaStroke=null;felled=false}
  const previous=firing&&lastBeam&&lastBeam.player===s&&s.time-lastBeam.at<.26&&
   Math.hypot(...from.map((v,i)=>v-lastBeam.from[i]))<2?lastBeam.ray:ray
  const arc=Math.hypot(...ray.map((v,i)=>v-previous[i]))
  const steps=range||arc>1.35?1:Math.max(1,Math.ceil(arc*128))
  lastBeam=firing?{player:s,from,ray,at:s.time}:null
  const hits=new Map()
  // Reject sites outside the swept cone before doing precise solid tests.
  const visible=candidates.filter(({q})=>{
   const a=(q[0]+q[3])*.5-from[0],b=(q[1]+q[4])*.5-from[1],z=(q[2]+q[5])*.5-from[2]
   const d=a*ray[0]+b*ray[1]+z*ray[2]
   const r=.13+q[6]+(q[12]||0)+.5*Math.hypot(q[3]-q[0],q[4]-q[1],q[5]-q[2])+(steps>1?arc*Math.hypot(a,b,z):0)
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
     hit={label:species[type]||'Wild animal',ids:[id&65535,id>>>16],data:[1,Math.round(100*(from[0]+dir[0]*reach)),Math.round(100*(from[1]+dir[1]*reach))]}
    }
   }
   // Work only on exposed objects. Terrain stays intact, and blocks
   // hits on the far side of a hill or a cavern wall.
   if(hit&&k===steps&&ground&&reach>ground.d-geo.dot(off,ray)+.12)hit=null
   if(hit)for(let d=.08;d<reach;d+=Math.max(.095,Math.min(d,reach-d)/100)){
    const a=from[0]+dir[0]*d,b=from[1]+dir[1]*d,h=from[2]+dir[2]*d
    if(m.torchSolid(a,b,h)&&!m.stockCell(Math.floor(a),Math.floor(b),Math.floor(h))){
     hit=null;break
    }
   }
   if(firing&&hit&&!range&&(!sculpt||melts(mode,hit.data[0]))&&(arc>.002||trail.sweeping))hits.set(hit.data+'@'+hit.ids,hit)
   if(k===steps)target=hit
  }
  // A building in the way takes the beam itself, in every mode.
  const wall=!fire&&globalThis.collapse?.aim(from,ray,Math.min(60,target?reach:limit))
  if(wall){
   target={wall,mode:trail.beamMode,label:collapse.title(wall),data:[-1]}
   hits.clear()
   if(firing&&trail.sweeping)removeTarget(true,true)
  }
  // A solid object shields the soil. Do not cut through a wall or
  // erase a build while aiming the terrain beam. Trees absorb a Dig hit.
  const occluded=!!target
  let area
  if(range&&!wall){
   // Without an object under the reticle, centre on the first surface.
   let depth=target?reach:ground?ground.d-geo.dot(off,ray):Infinity
   if(!target)for(let d=.25;d<Math.min(depth,limit);d+=Math.max(.2,d/100)){
    const a=from[0]+ray[0]*d,b=from[1]+ray[1]*d,h=from[2]+ray[2]*d
    if(m.elevation(a,b)>h&&!(m.ceiling(a,b,h)<9999)||m.torchSolid(a,b,h)){depth=d;break}
   }
   if(depth<=limit){
    const at=from.map((v,i)=>v+ray[i]*depth)
    if(range>widest)area={at,radius:range,list:[],total:0,wide:true}
    else{
     if(Math.hypot(at[0]-x,at[1]-y)>16)candidates.push(...scenery(at[0],at[1],true))
     area=eraseArea(at,range,candidates)
    }
   }
   target=area?.wide?{area,label:'Plants'}:area?.list.length?{area,label:area.list.length+(area.list.length===1?' object':' objects')}:null
   if(firing&&trail.sweeping&&target){removeTarget(true,true);target=null}
  }
  if(firing&&hits.size){
   for(const hit of hits.values()){
    target=hit
    if(!removeTarget(true,true))break
   }
   target=null
  }
  if(fire){
   const row=target&&(kinds.list[target.label.toLowerCase()]||target.data[0]===0&&kinds.list.stick)
   tinder=row&&kinds.materials[row.material].burns?target:null
   // A beam that is part of a house stands for the house.
   const other=things.light(from,ray,!target?limit:reach+(target.wood?.stock?.3:0),['timber','brush','tree'])
   if(other)tinder={thing:other,label:other.name}
   if(tinder?.thing){globalThis.instruments?.target(other.point,other.name);return}
   if(tinder)drawBuildGuide(p,geo,c[21],null,null,null,({trace})=>trace(tinder.q,'#ffac47',false,true))
   return
  }
  if(sculpt){
   if(wall)status=''
   else if(occluded){
    if(target&&!melts(mode,target.data[0])){status=target.label+' · Blocked';target=null}
   }else if(!hits.size){
    const t=forge.beamGround(p,mode,null,ground)
    if(t){
     target={mode,sculpt:t,label:t.wide?'Soil':'Rock'}
     if(firing&&trail.sweeping)removeTarget(true,true)
    }else if(!status)status=mode==='Dig'||mode==='Drill'?'Aim at earth or rock':'Aim at open ground'
   }
  }else status=''
  if(status)globalThis.instruments?.reject(status)
  arcMode.textContent=mode+' · '+(pad.using?pad.legend('LT'):mobileDisplay?'Switch':'9')
  const joints=firing||sculpt?0:markJoints(p,x,y,eye,reach,range?8:22)
  if(firing||sculpt)for(const button of buttons)button.hidden=true
  removeLabel.textContent=status?status:target?.a?(pad.using?pad.legend('RT'):'Click or X')+' · Detach joint':
   'Hold '+(pad.using?pad.legend('RT'):mobileDisplay?'Fire':'click or X')+' · '+(target?target.label+(target.wood?.group?' · 1 of '+target.wood.group.size:''):sculpt?'Shape terrain':range?'Nothing in range':'Sweep to clear')+(range&&target?.area?' · '+range+' m'+(area.total>area.list.length?' · nearest of '+area.total:''):'')+(target?.sculpt?' · '+Math.round(target.sculpt.d)+' m':'')+(joints?' · Tap gold to detach':'')
  restore.textContent=pad.using?pad.legend('X Undo'):mobileDisplay?'↶ Undo':'⌫ Undo'
  drawBuildGuide(p,geo,c[21],null,null,null,({trace,scale,stroke})=>{
   if(target?.a){
    for(const u of [target.a,target.b])trace(shop.pose(u),'#ffd376',false,true)
    return
   }
   if(area)drawArea(p,area,{trace,scale,stroke})
   if(target?.q){
    trace(target.q,'#de9aff',false,true)
    globalThis.instruments?.target(target.q.slice(0,3),target.label)
    const r=Math.max(16*scale,Math.min(H*.14,H*target.q[6]/(p.fov*Math.max(.1,reach))))
    ctx.beginPath();ctx.arc(W/2,H/2,r,0,2*Math.PI)
    ctx.fillStyle='#ff876925';ctx.fill();stroke('#ff987d',2)
   }
   const age=s.time-flashAt
   if(trail.firing||age>=0&&age<.13){
    const x=W/2,y=H/2,heat=age>=0&&age<.16?1-age/.16:0
    const dx=.31*x*Math.min(1,1.92*H/(p.fov*W)),dy=.33*y
    ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineCap='round'
    if(!p.shoulder||p.ownEye){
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
   if(target?.sculpt)return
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
 // The view belongs to this pickup only. Neither the normal camera
 // preference nor the held piece in the world journal is overwritten.
 let subject=null,selectionThird
 function selectionView(){
  if(sitting)return sitting.third
  const item=eligible()&&axeOut()&&(haul||carrying())||null
  if(subject!==item){
   subject=item;selectionThird=item?!item.nudge:undefined
   pullback=0;lastFrameTime=s.time
  }
  return selectionThird
 }
 function switchCamera(){
  if(sitting){sitting.third=!sitting.third;return true}
  if(selectionView()==null)return false
  selectionThird=!selectionThird
  return true
 }
 // Only the third-person camera backs away to frame a large assembly.
 let pullback=0,lastFrameTime=0
 function buildView(p,aspect){
  seatView(p)
  if(gesture){
   const age=s.time-gesture.start
   if(age<0||age>gesture.end+.2||gesture.actor.stage!==3||carrying()||sitting)gesture=null
   else if(!gesture.grip)p.useReach=smooth(0,.16,age)*smooth(.48,.18,age)
   else{
    const {u,f,at}=gesture.grip,q=u?.motion?furniturePose(u):u?.pose
    const [x,y]=alpine.local(p),hold=at?at():geo.at(q,f)
    p.useHand=[hold[0]-x,hold[1]-y,hold[2]-(s.feet??c[21])-p.h]
    // Let go when the leaf swings beyond a comfortable stretch.
    p.useReach=smooth(0,.1,age)*smooth(gesture.end+.2,gesture.end,age)*smooth(2.7,2.2,Math.hypot(...p.useHand))
   }
  }
  p.buildThird=selectionView()
  // Change only the projection. Keep the aim ray and locked height fixed.
  if(moving?.nudge&&!p.buildThird){
   p.buildLens=.74+.38*smooth(.15,-.8,s.tilt||0)
   // A long cut board can run down past the bottom of the zoomed
   // view. Widen just enough to keep its ends in frame near the feet.
   if(geo.hasMiter(moving.pose)&&preview?.poses){
    const [x,y]=alpine.local(p),eye=(s.feet??c[21])+p.h
    const q=preview.poses[moving.group?shop.parts(moving.source).indexOf(moving.source):0]
    if(q)for(const i of [0,3]){
     const point=[q[i]-x,q[i+1]-y,q[i+2]-eye]
     const [a,b,d]=p.basis.map(v=>geo.dot(v,point))
     const margin=Math.max(q[6],q[12])
     const span=Math.max((Math.abs(a)+margin)/aspect,Math.abs(b)+margin)
     if(d>0)p.buildLens=Math.max(p.buildLens,Math.min(1.32,2.12*span/(d*1.235)))
    }
   }
  }
  if(!(p.buildThird??s.third)){pullback=0;lastFrameTime=s.time;return}
  const item=haul||carrying(),plan=item&&axeOut()&&!panel&&!paused&&(haul?haul.pose&&{pose:haul.pose}:preview)
  if(!plan&&!pullback)return
  let back=0
  if(plan){
   const [x,y]=alpine.local(p),eye=(s.feet??c[21])+p.h
   const parts=plan.poses||[plan.pose]
   const fov=p.fov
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
  pullback+=(back-pullback)*ease
  if(!plan&&pullback<.025)pullback=0
  p.buildBack=pullback
 }
 function drawBuild(p){
  for(const pin of lockPins)pin.hidden=true
  if(globalThis.fieldItems?.busy)return
  if(!geo||!p.walk||p.body!==(globalThis.groundId||0)||hidden)return
  if(focus?.item?.inscription&&itemUse(focus)?.label==='Write sign'){
   const [a,b,z]=geo.mid(shop.pose(focus.item.list[1])),[x,y]=alpine.local(p)
   const pt=pointInView(p,a-x,b-y,z+.74-c[21]-p.h)
   if(pt){
    ctx.save();ctx.font='bold 16px system-ui';ctx.textAlign='center'
    const name=focus.item.inscription,w=Math.min(300,ctx.measureText(name).width)
    ctx.fillStyle='#302017ed';ctx.fillRect(pt[0]-w/2-10,pt[1]-20,w+20,29)
    ctx.fillStyle='#ffe7bb';ctx.fillText(name,pt[0],pt[1],300);ctx.restore()
   }
  }
  buildCamera=carrying()?p:null
  if(globalThis.instruments){
   const [x,y]=alpine.local(s)
   if(trail.torchTool)mountTorch(x,y,Math.sin(s.yaw),Math.cos(s.yaw),trail.sling,p)
   if(trail.pickaxe||axeOut()){
    const t=trail.pickaxe&&(minable(x,y)||forge.mineTarget())
    if(preview?.poses){
     instruments.assembly(p,carrying(),preview)
     if($('loadGuide')?.checked&&dynamics?.balance&&!preview?.driven)instruments.supports(p,preview,()=>dynamics.balance(preview.poses,moving?.source))
    }
    if(t?.terrain&&!paused&&!panel&&(goods.pick||unlimited()))forge.mineGuide(p,t)
    instruments.detail(p,tree,t,0,preview,moving?.nudge||fine)
   }
  }
  tinder=null
  if(lighting()){aimRemove(p,true);return}
  if(removing()){aimRemove(p);return}
  if(binding()){binder.draw(p,c[21]);return}
  if(brush?.rock&&trail.pickaxe)drawAxeGuide(p,c[21],brush,mine?(s.time-mine.start)*mine.pace:0)
  if(!axeOut())return
  // Cut marks belong to a still piece, not to a leaf in the hand.
  if(gesture){outOfView=false;return}
  if(!sawActive()&&tree?.point&&!tree.fresh&&!swing?.struck&&!paused&&!panel)
   drawAxeGuide(p,c[21],tree,swing?swingAge():0)
  if(controls.hidden)return
  if(canLock())drawLock(p)
  if(freshEnds){
   const ends=freshEnds.parts.map(t=>({pose:settlingPose(t),cm:t.cm}))
   drawCutLengths(p,geo,c[21],ends,s.time-freshEnds.start);return
  }
  const wood=t=>t&&(t.placed?t:{pose:trunkPose(t).slice(0,9)})
  const first=marked&&shop.lookup(marked)
  if(preview||first||focus?.stage===3){
   drawBuildGuide(p,geo,c[21],preview,wood(focus),wood(first),({project,scale,stroke})=>{
    if(tree?.saw){
     const progress=cutProgress()
     drawSawGuide(project,scale,stroke,tree.saw,progress)
    }else if(!sawActive()&&(preview?.guides||tree?.cm&&!tree.fresh))drawTimberMarks(geo,project,scale,stroke,tree,preview)
   })
   outOfView=!!preview?.unseen
  }else outOfView=false
 }
 function findBuild(){
  if(preview?.layer&&moving?.stack){
   const i=moving.single?0:shop.parts(moving.source).indexOf(moving.source)
   followStack({pose:preview.poses[i]},moving.stack.fraction)
   Object.assign(moving.stack,{yaw:s.yaw,tilt:s.tilt})
   return
  }
  if(!fine){s.tilt=.5;return}
  const [x,y]=alpine.local(s)
  s.yaw=Math.atan2(fine.x-x,fine.y-y)
  s.tilt=Math.max(-1.34,Math.min(1.54,Math.atan2(c[21]+1.72+(s.jump||0)-(s.crouch||0)-fine.base-fine.raise/100,Math.hypot(fine.x-x,fine.y-y))))
 }
 function buildAction(key){
  if(!key||!eligible()||panel||paused||!axeOut())return
  if(haul){haulKey(key);return}
  if(key==='KeyF'&&haulable(focus)){liftTree(focus);return}
  const item=carrying()
  if(key==='shareBuild')return globalThis.builds?.share()
  if(key==='saw')return trail.select(15)
  if(key==='axe')return trail.select(0)
  if(key==='straight'){sawMode=settings[0]=0;return}
  if(key.startsWith('blade-'))return sawKey(key.slice(6))
  if(key==='modify')return pad.openModifier()
  if(key==='nextSnap'){cycleSnap();return}
  if(key==='postLock'){togglePosts();return}
  if(key==='centerGrip'){centerGrip();return}
  if(key==='drive-free'||key==='drive-in'){chooseDriven(key==='drive-in'?'ArrowDown':'ArrowUp',true);return}
  if(key==='above'||key==='below'){changeCourse(key==='above'?1:-1);return}
  if(item&&key==='toggleRun'){pad.toggleRun();return}
  if(moving?.project){projectAction(key);return}
  if(!item&&(key==='door'||key==='window'||key==='roof')){startProject(key);return}
  if(key==='KeyB'&&!item&&!marked&&focus?.stage===3&&typeof trail!=='undefined'){
   const pick={ids:focus.ids,f:tree?.cm?tree.cm/focus.cm:.5}
   trail.select(10);binder.select(pick);return
  }
  if(item?.pin&&key!=='cancel'){
   if(key==='height')unpin()
   if(key==='KeyF'||key==='joinPlace')beamKey(key)
   if(key==='turn')item.pin.turn+=90
   return
  }
  if(key==='nudge'&&!item){padMove(true);return}
  if(key==='pack'&&!item){beamKey('KeyF');return}
  if(key==='crafting'){backpack();return}
  if(key==='build'){
   if(goods.beam||moving||!affords(byKey.get('log').needs))return
   goods.beam={world:scope(),kind:0,len:3,r:.18,...reserve(byKey.get('log').needs)}
   vertical=snake=false;marked=fine=preview=null;drawer='';save()
   return
  }
  if(key==='cancel'&&item){
   if(letGo())return
   postLock=null
   if(moving)beamKey('Backspace')
   else if(Number.isInteger(item.cost)&&(item.cost>0||item.also)&&item.cost<=(supplies[item.kind-1]?.[2]||4)){
    if(!item.free)for(let i=0;i<item.cost;i++)collectLog(barks[item.used?.[i]])
    for(const k in item.also)gain(k,item.also[k])
    delete goods.beam;save()
   }
   else if(typeof trail!=='undefined'){trail.select(1);notify('Wood saved · Select the axe to resume')}
   fine=preview=null;drawer='';return
  }
  if(key==='face'){faceMe();return}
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
   if(other)return notify('Other wood nearby · Use laser Level for a smaller patch')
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
   if(key==='flip'&&(preview?.miter||preview?.mode?.startsWith('Groove')))item.flipCut=!item.flipCut
   else if(key==='flip')flip=!flip
   else{
    snapMode=key.slice(5)
    if(item?.nudge&&!['Auto','Off'].includes(snapMode)){
     item.nudge=false
     if(preview)startGrip(item,{...preview,tilt:preview.pitch})
    }
    if(item?.grip){item.magnet=postPair=null}
    else if(item)item.orient=null
   }
   fine=preview=null
   return
  }
  if(item&&!moving&&key.startsWith('form-')){
   buildCursor=null;item.orient=null;vertical=key==='form-Post'
   item.board=key==='form-Raft';item.kind=+(key==='form-Plank')
   fine=preview=null;drawer='';save();return
  }
  drawer=''
  if(key==='turn'){
   if(!fine&&preview?.doorFit){item.flipDoor=!item.flipDoor;preview=null;return}
   if(!fine&&!moving&&item.kind===1&&(preview?.across||item.along)){item.along=!item.along;preview=null;return}
   if(!fine&&preview?.posts&&item.kind===1&&!moving){item.flat=!item.flat;preview=null;return}
   if(fine&&[2,4,5].includes(axisIndex)){
    const axis=axisIndex===2?'yaw':axisIndex===4?'tilt':'roll'
    const angle=Math.round(fine[axis]/45)*45+45
    const max=axis==='tilt'?moving||item.kind||fine.sawn?180:90:360
    fine[axis]=angle>max?axis==='tilt'?-max+45:45:angle
    fine.mode='';preview=null;return
   }
   if(!fine&&preview?.support&&!preview.boardFit&&snapModes(item).includes('Corner')){
    snapMode=preview.mode==='Corner'?'Stack':'Corner'
    preview=null;return
   }
   const free=!fine
   if(free)adjust('KeyR')
   if(fine)fine.yaw=(fine.yaw+90)%360
   if(free&&fine&&moving)resumeCarry(fine)
   preview=null;return
  }
  if(!adjust(key,precision))beamKey(key,key==='KeyF'&&focus?.placed)
 }
 controls.onclick=e=>!controls.inert&&buildAction(e.target.closest('button')?.dataset.key)
 // Lifting always uses the intact assembly, even with single-piece cuts
 // selected. Use focus here as passive tools don't populate the axe target.
 function moveGroupSize(){
  if(haul||!focus?.group||focus.stage!==3||carrying()||marked||sitting||swing||!eligible()||
     shop.rackState(focus)||binding()&&binder.pending||globalThis.fieldItems?.holding)return 0
  return focus.group.size
 }
 function padMove(nudge=false){
  if(!eligible()||panel||paused)return false
  if(sitting){standUp();return true}
  if(!focus&&!carrying()&&!haul)woodFrame(...alpine.local(s),true)
  if(haul)return !nudge&&haulKey('place')
  if(!nudge&&globalThis.fieldItems?.holding)return !!globalThis.fieldItems.grab()
  if(!nudge&&haulable(focus))return liftTree(focus)
  if(!carrying()&&focus?.stage!==3)return !nudge&&!!(globalThis.fieldItems?.grab?.()||globalThis.farmland?.use?.()||globalThis.townland?.use?.())
  if(nudge&&(carrying()||focus.loose||focus.board))return false
  if(!axeOut())trail.select(0)
  if(carrying()&&!preview)return true
  return beamKey(nudge?'nudge':'KeyF',true)
 }
 const formOf=b=>vertical?'Post':b.board?'Raft':b.kind===1?'Plank':'Log'
 const snapModes=b=>!vertical&&!b.board&&(moving?canSnapGroup(moving):!(b.kind>1))?
  ['Auto','Stack','Extend','Side','Corner','Off']:['Auto','Off']
 // Holding the shoulder button turns the timber in place. Rebase
 // the grip when released so carrying resumes without a second lift.
 function padRotate(turn,pitch,step){
  if(haul){
   haul.to=Math.max(-tau/4,Math.min(tau/4,haul.to+turn*step*2))
   return !!step
  }
  if(postLock)return false
  if(moving?.pin&&step){moving.pin.turn+=turn*step*90;return true}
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
  if(haul){haulKey(action);return}
  if(action==='adjust'&&carrying()&&!preview&&!fine)preview=planBeam(...alpine.local(s),carrying())
  if(action==='adjust'&&(postLock||canLock()))return togglePosts()
  if(postLock&&!['place','join','up','down','cancel'].includes(action))return
  if(preview?.trim&&action==='join'){beamKey('KeyG');return}
  if(action==='house'){
   if(focus&&axeOut())startProject(wallChoices(focus)[0])
   return
  }
  if(moving?.project){
   if(moving.project.project==='mill'||moving.project.project==='build'){projectAction(action==='join'?'joinPlace':action);return}
   if(action==='join')projectAction('joinPlace')
   else if(action==='turn'){
    const choices=wallChoices(moving.source)
    if(choices.length)projectAction(choices[(choices.indexOf(moving.project.project)+1)%choices.length])
   }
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
   if(!carrying())buildAction(supply()?'build':'crafting')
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
  if(moving?.pin){
   if(action==='down')unpin()
   else if(action==='left'||action==='right')adjust(action==='left'?'ArrowLeft':'ArrowRight',precision)
   else if(['place','join','turn','cancel'].includes(action))buildAction(action==='place'||action==='join'?'KeyF':action)
   return
  }
  if(action==='height'&&moving&&!fine){lockHeight();return}
  if((action==='up'||action==='down')&&changeCourse(action==='up'?1:-1))return
  if((action==='up'||action==='down')&&chooseDriven(action==='up'?'ArrowUp':'ArrowDown'))return
  if(moving&&!fine&&action==='down'){lockHeight();return}
  if(moving?.lock&&!fine&&action==='up'&&preview?.problem?.startsWith('Uneven')){buildAction('levelSite');return}
  if(moving?.copy&&moving.walls&&!fine&&action==='up'){beginSquare();return}
  if(action==='face'){faceMe();return}
  if(action==='stand'&&(preview?.mode==='Miter'||preview?.mode?.startsWith('Groove')))return buildAction('flip')
  if(action==='stand'){
   if(!moving){
    if(item.kind===2||item.kind===0||!item.kind)buildAction(vertical||item.kind===2?'form-Log':'form-Post')
    else if(item.kind===1){
     fine=preview=null
     item.orient=item.orient?null:{yaw:Math.round(s.yaw*360/tau)+90,tilt:90,roll:0}
    }
    return
   }
   levelPiece(wantsPost())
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
   else buildAction('mode-'+cycle(item.nudge?['Auto','Off']:snapModes(item),snapMode,action==='previous'?-1:1))
   return
  }
  if(action==='join'&&!preview?.layer&&!preview?.support){notify('Aim at touching wood first');return}
  buildAction(({place:'KeyF',join:'joinPlace'})[action]||action)
 }
 function tools(show){
  const item=carrying()
  const ready=supply()&&!goods.beam&&!marked
  const passive=show&&!axeOut()&&!item&&!marked&&!(binding()&&binder.pending)
  const rack=passive&&shop?.rackState(focus)
  const target=(passive||show&&!item&&!marked&&!sitting)&&!rack?currentUse():null
  const label=sitting?'Stand':rack?(rack.loads.length?'Take log':'Store log'):(passive||target?.near)&&target?.use.label
  const usable=show&&label&&!globalThis.fieldItems?.label
  if(!globalThis.aimDock?.hold(usePrompt,usable?'use':'',!passive&&!target?.near||!!sitting||usePrompt.dataset.seat==='true')){
   usePrompt.hidden=!usable
   if(usePrompt.dataset.seat!==String(!!sitting))usePrompt.dataset.seat=String(!!sitting)
   if(usable){
    const thing=target?.t||focus
    const name=sitting||!thing?.item||swings(target?.use)?'':measured===thing.item?measureItem(thing):thing.item.name
    const text=(pad.using&&pad.legend?pad.legend('A'):'Enter')+' · '+label+(name?' · '+name:'')
    if(usePrompt.textContent!==text)usePrompt.textContent=text
   }
  }
  const active=focus?.stage===3
  const aiming=show&&shop&&!sitting&&axeOut()&&!item&&!haul&&!marked&&!repeatLayer
  const family=sawActive()?(active&&focus.group?'sawGroup':'saw'):active?(focus.group?'joined':'piece'):haulable(focus)?'tree':''
  if(globalThis.aimDock?.hold(controls,aiming?family:'',
     !aiming||controls.dataset.mode==='place'))return
  controls.hidden=!show||!shop||!!sitting||!axeOut()||!!(s.wings&&!item&&!haul&&!marked&&!repeatLayer&&focus?.stage!==3&&!haulable(focus))
  if(controls.hidden||item&&!preview)return
  const gamepad=pad.using&&pad.legend
  const shortcuts={modify:'R3',toggleRun:'LT + L3',nudge:'Hold Y',face:'LT + R3',KeyG:'L3',left:'←',right:'→',house:'↓',square:item?.room?'B':'↑',height:'↓',stand:'L3',levelSite:'X',KeyC:item?'LT':'↑',KeyF:'Y',KeyB:'←',Enter:'A',Backspace:'L3 + X',build:'→',crafting:'X',cancel:'B',turn:'X',snap:'LT + ← →',shape:'LT',KeyR:'R3',joinPlace:'A',flip:item?.room?'L3':'X + L3',fine:'LT + →',find:'Y'}
  if(canLock())shortcuts.postLock='R3'
  shortcuts.copyOne='Tap ↑';shortcuts.copyAll=canCopyOne()?'Hold ↑':'↑'
  if(!item&&focus?.group)shortcuts.KeyF='LT'
  if(preview?.course||preview?.drivable&&!fine)shortcuts.height='LT + ↓'
  if(preview?.drivable)Object.assign(shortcuts,fine?{'drive-free':'LT + ↑','drive-in':'LT + ↓'}:{'drive-free':'↑','drive-in':'↓'})
  const button=(key,label,icon,active)=>{
   const glyph=gamepad&&shortcuts[key]
   // A phone has no keys to name.
   if(globalThis.phoneScreen?.on)label=label.replace(/^(Shift )?(Enter|Click|[A-Z/↑]) · /,'')
   return buildButton(key,(glyph?'<kbd>'+pad.legend(glyph)+'</kbd>':'')+label,gamepad?null:icon,active)
  }
  const row=(html,cls='')=>'<div class="'+cls+'">'+html+'</div>'
  const choices=(prefix,values,current)=>values.map(k=>button(prefix+k,k,prefix==='mode-'?k:null,k===current)).join('')
  const scoped=active&&focus.group&&!marked&&!item&&!shop.rackState(focus)
  const scopeButtons=()=>{
   const text=gamepad?pad.legend('X + LT')+' · Cut one or all':'/ · Cut or copy'
   // An aim outside reach or on a seam has no cut to describe yet.
   const single=tree?.wood===focus&&tree.cm?tree.single:onePiece
   const n=tree?.wood===focus&&(tree.wide||tree.crossings)
   let buttons=button('only','Cut one',null,single)+button('through','Cut all'+(n?' '+n:''),null,!single)
   if(shop.canCopy(focus)){
    if(gamepad&&canCopyOne())buttons+=button('copyOne','Copy one','copy')
    buttons+=gamepad?button('copyAll','Copy group · '+shop.copyCost(focus),'copy'):
     button('KeyC',(globalThis.canSink?.()?'Ctrl + C · ':'C · ')+(onePiece?'Copy one':'Copy group')+' · '+shop.copyCost(focus,onePiece),'copy')
   }
   if(!gamepad&&globalThis.builds&&shop.canCopy(focus))buttons+=button('shareBuild','Share','copy')
   return row('<small>'+text+'</small>'+buttons,'cutScope')
  }
  function wallButtons(t,current){
   const choices=wallChoices(t),index=choices.indexOf(current)
   const next=choices[(index+1)%choices.length]
   return choices.filter(k=>k!==current).map(k=>{
    const hint=gamepad&&k===next?(current?pad.legend('X '):'↓ '):!gamepad&&k===next?'H · ':''
    return button(k,hint+projectNames[k],k)
   }).join('')
  }
  let html='',extra='',title='',hint='',actions=''
  if(haul){
   html=row('<strong>Whole tree · '+(haul.t.h-haul.t.cut).toFixed(1)+' m</strong><span>'+(haul.problem||'Walk to move it')+'</span>'+button('cancel','Let go'),'summary')
   actions=button('turn',(gamepad?'':'X · ')+'Turn','turn')+buildButton('KeyF',(gamepad?'<kbd>'+pad.legend('RT')+'</kbd>':'F · ')+'Set down','place',!haul.problem)
  }else if(haulable(focus)&&!marked){
   html='<strong>Felled tree · '+(focus.h-focus.cut).toFixed(1)+' m</strong>'
   actions=button('KeyF',(gamepad?'':'F · ')+'Pick up','lift')
  }else if(sawActive()){
   title=tree?.saw?.bench?'Cutting table':'Saw'
   html='<strong>'+title+'</strong>'+row(button('blade-next',(gamepad?pad.legend('R3'):'`')+' · '+sawModes[sawMode],'saw'))
   if(scoped)html=scopeButtons()+html
   if(scoped&&(sawMode||settings[0]))html+=row(button('straight','Straight cut','saw'))
   if(sawMode!==4)html+=row(button('blade-less','−')+'<span>'+sawLabel()+'</span>'+button('blade-more','+'),'bladeSetting')
   actions=wallButtons(focus)+button('axe','Back to axe','log')
  }else if(item?.project?.project==='mill'){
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
  }else if(item?.project?.project==='build'){
   const r=item.project,keyed=(k,label)=>(gamepad||globalThis.phoneScreen?.on?'':k+' · ')+label
   title=globalThis.builds?.shown(r.name)||'Build'
   hint=r.problem||(r.hang>.35?'One side hangs '+r.hang.toFixed(1)+' m over the ground':r.open.pieces+' pieces · '+r.open.size.slice(0,2).map(v=>Math.round(v)).join(' × ')+' m')
   html=row('<strong>'+title+'</strong><span>'+hint+'</span>'+button('cancel','Cancel'),'summary')
   html+=row(button('left',pad.using?'Turn':'← Turn')+button('turn','90°','turn')+button('right',pad.using?'Turn':'Turn →')+button('down','↓ Lower')+button('up','↑ Raise'),'modes')
   if(!r.problem)actions+=button('joinPlace',keyed('Click','Place'),'place')
  }else if(item?.project){
   const r=item.project,opening=!!r.sections,n=r.poses.length
   title=opening?projectNames[r.project]:'Flat roof'
   hint=r.problem||(opening?'This wall only · '+r.width.toFixed(2)+' × '+r.height.toFixed(2)+' m':n+' logs · Four walls')
   html=row('<strong>'+title+'</strong><span>'+hint+'</span>'+button('cancel','Cancel'),'summary')
   if(opening)html+=row(button('left','Left')+button('center',r.offset?Math.abs(r.offset)+' cm · Center':'Centered',null,!r.offset)+button('right','Right'),'modes')
   if(r.project==='window')html+=row(button('down','↓ Lower')+button('up','↑ Raise'),'modes')
   actions+=wallButtons(item.source,r.project)
   if(!r.problem)actions+=button('joinPlace',opening?'Cut opening':'Join roof',r.project)
  }else if(item){
   const form=formOf(item)
   const simple=!moving&&!(item.kind>1),full=!vertical&&(!item.board||fine?.sawn)
   title=moving?.copy?(moving.single?'Copy one · ':'Copy · ')+moving.cost+(moving.cost===1?' log':' logs')+' / '+countLabel():moving?(moving.nudge?'Nudge · ':'Move · ')+preview.poses.length+(preview.poses.length===1?' pc':' pcs'):simple?form+' · '+Number(item.len.toFixed(2))+' m':supplies[item.kind-1]?.[1]||'Timber'
   hint=outOfView?'Out of view':fine?(preview.snap&&fine.mode==='Stack'?'Parallel · Pinned':gamepad?'↑ ↓ Reach':mouseLook()?'Pinned · Mouse to look':'Pinned · drag to look'):preview.slide!=null?(preview.mode==='Stack'?'Parallel':preview.mode)+' · Slide ↔':preview.doorFit?'Fits the doorway':preview.snap?'Snapped · '+(preview.mode||'Raft'):preview.guides?.some(g=>g.label==='Door')?'Door gap · 1.53 m':preview.guides?.length?'Aligned · Adjust to nudge':snapMode==='Off'?'Free · snap off':gamepad?'Right stick · Aim':(mouseLook()?'Look to aim':'Drag to aim')
   if(preview.support?.group&&preview.slide===0)hint=preview.mode==='Side'?'Outside edge · Flush':'Top edge · Flush'
   if(item.lock&&!fine)hint=preview.mode==='Both ends'?'Both ends fit · Height locked':'Height locked · Slide to aim'
   if(preview.post&&preview.mode)hint=preview.mode+' · '+(fine?'Nudge':'Slide to adjust')
   if(item.grip&&!fine&&!item.lock&&!preview.snap&&!outOfView&&snapMode==='Auto')hint=gamepad?pad.legend('Turn · LT + stick to tilt'):mouseLook()?'Look to move':'Drag to move'
   if(preview.snap&&item.grip&&!fine&&snapMode==='Auto')hint=preview.mode+' · Pull away to free'
   if(preview.bay&&!preview.posts)hint='Aim between posts'
   if(preview.face)hint=preview.mode+' · '+(gamepad?pad.legend('RT'):'Click')+' to place'
   if(preview.posts)hint=preview.short?'One end · '+(preview.fit-item.len).toFixed(2)+' m short':preview.over?'Trim '+((item.len-preview.fit)/2).toFixed(2)+' m per end':'Between posts · '+preview.fit.toFixed(2)+' m'
   if(gamepad&&s.wings&&!fine&&!preview.snap&&!outOfView)hint=pad.legend('Hold A / B · Fly ↑ ↓')
   if(item.nudge&&!fine&&!item.lock&&!outOfView)hint=gamepad?'Right stick · Slide':mouseLook()?'Look to slide':'Drag to slide'
   if(preview.boardFit&&!preview.miter)hint=preview.mode+' · Slide to adjust'
   if(preview.miter)hint='Miter · '+(preview.miter.angle?preview.miter.angle+'°':'Straight')
   if(item.nudge&&gamepad&&!fine&&!outOfView)hint+=pad.legend(' · Hold Y for '+(selectionView()?'1st':'3rd')+' person')
   if(fine?.stickGrip)hint='Turn '+Math.round(fine.yaw)+'° · Tilt '+Math.round(fine.tilt)+'°'
   if(preview.across)hint='Across · Rests on both'
   if(preview.wallFit)hint='Both posts · '+preview.fit.toFixed(2)+' m'
   if(preview.wallSlide)hint='Against wall · Slide or pull back'
   if(preview.endFit)hint=preview.endFit+' ends · +'+Math.round(preview.gap*100)+' cm'
   if(postLock)hint='Posts locked · ↑ ↓ · '+(postLock.mm/1000).toFixed(2)+' m'
   if(preview.peg)hint='Post found · Pin this end'
   if(item.pin)hint=preview.second?'Both ends fit':'Pinned · Turn to aim free end'
   if(preview.rack)hint='Walk up to store · '+preview.rack.loads.length+' / '+preview.rack.capacity
   if(preview.problem)hint=preview.problem
   if(item.room){title=(item.room.n===1?'Close square':'Square')+' · '+item.room.cost+' logs / '+countLabel();hint=preview.problem||(item.room.n===1?'Both ends fit · 180°':'Four walls fit')}
   html=row('<strong>'+title+'</strong><span>'+hint+'</span>'+button('toggleRun',(s.wings||s.swim?'Boost':'Run')+(pad.running?' ✓':''),null,pad.running)+button('cancel',solidGrip(item)?'Let go':moving||item.cost?'Cancel':'Stow'),'summary')
   if(postLock){
    actions=button('below','↓ Lower')+button('above','↑ Raise')+button('postLock',gamepad?'Unlock':'J · Unlock')+button('KeyF',preview.wallFit?'Fit wall':'Fit both','join',true)
   }else if(item.pin){
    actions=button('height','Release pin')+button('turn','90°','turn')
    if(!preview.problem)actions+=buildButton('KeyF',(gamepad?pad.legend('RT')+' · ':'')+(preview.second?'Join both':'Join here'),'join',true)
   }else if(item.room){
    actions=button('square',item.room.n===1?'Free copy':'Back')
    if(item.room.n===1)actions+=button('height','Slide at this height')
    if(item.room.n===3)actions+=button('flip','Flip','flip')
    if(preview.problem?.startsWith('Uneven'))actions+=button('levelSite',(gamepad?'':'G · ')+'Level soil · 6 m')
    else if(!preview.problem)actions+=button('joinPlace',item.room.n===1?'Join both':'Build square','join')
   }else{
   const centerButton=freeGrip()?button('centerGrip',preview.course?'Center grip':'↑ Center grip'):''
   if(!postLock&&canLock()&&(openings.length>1||!preview.posts))html+=row(button('nextSnap',gamepad?pad.legend('X + ← →')+' · Target':'Next opening'),'modes')
   if(canLock()||centerButton)html+=row(centerButton+(canLock()?button('postLock',gamepad?'R3 · Lock posts':'J · Lock posts'):''),'modes')
   if(preview.drivable)html+=row(button('drive-free','Free',null,!driving)+button('drive-in','Drive in',null,driving),'modes')
   if(preview.course&&!fine&&!drawer){
    const dz=preview.layer?(preview.mode==='Stack'?1:-1):geo.mid(preview.pose)[2]-geo.mid(preview.course.pose)[2]
    html+=row(button('below','↓ Below',null,dz<-.02)+button('above','↑ Above',null,dz>.02),'modes')
   }
   if(moving&&!fine&&!drawer){
    if(!gamepad&&item.copy&&!item.lock&&!item.walls?.b)
     html+=row(button('mode-Stack','Stack on top','Stack',preview.mode==='Stack')+button('mode-Side','Side by side','Side',preview.mode==='Side')+(['Side','Corner'].includes(snapMode)?button('flip','Flip','flip'):''),'modes')
    let locks=button('height',item.lock?'Height locked':(gamepad?'':'G · ')+'Lock height',null,!!item.lock)
    if(item.lock&&preview.problem?.startsWith('Uneven'))locks+=buildButton('levelSite',(gamepad?'↑ ':'')+'Level soil · 6 m')
    else if(item.copy&&item.walls)locks+=button('square',(gamepad?'':'H · ')+'Square · '+item.cost*(item.walls.b?1:3))
    if(gamepad)locks+=button('stand',wantsPost()?'Stand on end':'Level')
    if(!gamepad)locks+=button('upright',item.group?'Level wall':'Lay flat')+button('post','Stand on end')
    html+=row(locks+button('face','Face me','aim'),'modes')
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
    else html+=row(button('upright',item.group?'Level wall':'Lay flat')+button('post','Stand on end')+button('height','Slide at this height'),'modes')
   }
   if(gamepad&&!moving&&(simple||item.kind===2))html+=row(button('stand',wantsPost()?'Stand on end':'Lay flat'),'modes')
   if(simple&&!(gamepad&&fine))actions+=button('shape','Shape','log',drawer==='shape')
   if(moving?.copy&&!(gamepad&&fine)){
    const count=Math.min(4,Math.floor(supply()/moving.cost))
    if(count>1)actions+=button('KeyC','Copies ×'+moving.remaining,'copy',moving.remaining>1)
   }
   if(!vertical)actions+=button('turn',fine&&[2,4,5].includes(axisIndex)?'45°':'90°','turn')
   if(!(gamepad&&fine))actions+=button('snap',item.nudge?(snapMode==='Off'?'Snap · Off':'Snap · Auto'):gamepad?'Snap · '+snapMode:'Snap','snap',drawer==='snap')
   if(gamepad&&!fine&&['Side','Corner'].includes(snapMode))actions+=button('flip','Flip')
   if(!gamepad||!canLock())actions+=button('KeyR',fine?'Free aim':'Adjust',fine?'aim':'tune',!!fine)
   if(outOfView)actions+=button('find','Find','aim')
   else{
    if(preview.trim)actions+=buildButton('KeyG',(gamepad?pad.legend('A'):'G')+' · Trim to '+measure(preview.trim),'saw')
    if(preview.posts)actions+=buildButton('KeyF',(gamepad?pad.legend('RT')+' · ':'')+(preview.wallFit?'Fit wall':preview.short?'Attach end':preview.over?'Join both':'Fit both'),'join',true)
    else if(preview.endFit)actions+=buildButton('KeyF',(gamepad?pad.legend('RT')+' · ':'')+'Fit ends','join',true)
    else if(preview.peg)actions+=buildButton('KeyF',(gamepad?pad.legend('RT')+' · ':'')+'Pin end','join',true)
    else if(preview.layer&&!preview.problem)actions+=button('joinPlace',gamepad?'Stack layer':'X · Stack layer','place')
    else if(!preview.problem)actions+=button('KeyF',preview.rack?'Store log':'Place','place')
    if(preview.mode==='Miter'||preview.mode?.startsWith('Groove'))actions+=button('flip','Flip fit','flip',!!item.flipCut)
    if(preview.support&&!preview.bench&&!preview.endFit&&!preview.posts&&!preview.problem)actions+=button('joinPlace',preview.mode==='Both ends'||preview.miter&&preview.other?'Join both':'Join','join')
   }
   }
  }else{
   drawer='';lastSnap=null;outOfView=false
   if(marked)title='Aim at touching wood'
   else if(active)title=focus.group?focus.group.size+' joined':focus.stock?'Timber':woodNames[woodIndex(focus.bark)]
   if(title)html='<strong>'+title+'</strong>'
   const use=active&&itemUse(focus)
   if(use){
    html='<strong>'+focus.item.name+'</strong>'
    if(measured===focus.item)html+='<small>'+measureItem(focus)+'</small>'
    actions+=button('Enter',(gamepad?'':'Enter · ')+use.label,'',true)
   }
   if(active&&focus.group&&!marked){
    const piece=focus.pose?.[12]?'Plank':'Log'
    html='<strong class="pieceKey">'+piece+' · '+measure(focus.cm)+'</strong><strong class="groupKey">'+(focus.item?.name||'Joined')+' · '+focus.group.size+' pcs</strong>'
    if(measured&&measured===focus.item)html+='<small>'+measureItem(focus)+'</small>'
   }
   const rack=active&&!marked&&shop.rackState(focus)
   if(rack){
    const n=rack.loads.length
    html+='<strong>Log rack · '+n+' / '+rack.capacity+'</strong><span class="rackMeter">'+Array.from({length:rack.capacity},(_,i)=>'<i'+(i<n?' style="background:'+tones[woodIndex(rack.loads[i].bark)]+'"':'')+'></i>').join('')+'</span>'
    actions+=button('KeyX',(gamepad?pad.legend('RT'):'Click')+' · Store','log',n<rack.capacity&&supply()>0)
    actions+=button('Slash',(gamepad?pad.legend('LT'):'/')+' · Take','lift',n>0)
    actions+=button('KeyF','Lift')+button('nudge',gamepad?'Nudge':'Shift F · Nudge')
   }else if(active){
    if(!marked&&!focus.loose&&!focus.board&&!focus.stock&&!shop.rackState(focus)){
     if(shop.workable(focus)||joinedCut(focus))actions+=button('saw','Saw','saw')
     actions+=button('modify',(gamepad?'':'` · ')+'More tools','log')
    }
    if(!marked&&shop.canMill(focus))actions+=button('KeyG',(gamepad?'':'G · ')+'Woodshop')
    if(focus.group&&!marked)html=scopeButtons()+html
    if(!marked)actions+=wallButtons(focus)
    actions+=button('KeyF',focus.loose?'Collect':focus.group?'Lift group':'Lift','lift')
    if(!marked&&!focus.loose&&!focus.board)actions+=button('nudge',gamepad?'Nudge':'Shift F · Nudge')
    if(!marked&&focus.placed&&!focus.built&&!focus.loose&&!focus.board&&!focus.group)actions+=button('pack','Pack','log')
    if(!marked&&shop.canCopy(focus)){
     if(!(gamepad&&scoped)&&canStack())actions+=button('ArrowUp','↑ Stack','copy')
     if(!scoped)actions+=button('KeyC',(gamepad?'':globalThis.canSink?.()?'Ctrl + C · ':'C · ')+'Copy · '+shop.copyCost(focus,false),'copy')
    }
    actions+=button('KeyB',marked?'Join here':'Bind','join')
   }
   if(!rack&&(marked||focus?.group))actions+=button('Backspace',marked?'Cancel':'Detach')
   if(!rack&&ready)actions+=button('build','Build · '+countLabel(),'build')
   if(!active&&repeatLayer)actions+=button('KeyC','Stack another layer','copy')
   if(!active&&!marked)actions+=button('crafting','Crafting','log')
  }
  const content=html+row(actions,'actions')
  controls.dataset.mill=String(item?.project?.project==='mill')
  controls.dataset.blocked=String(!!(haul||preview)?.problem)
  const mode=item||haul?'place':active||haulable(focus)||marked||repeatLayer||sawActive()?'select':'ready',snap=preview?.snap?'on':'off'
  if(controls.dataset.mode!==mode){
   if(mode==='place'||controls.dataset.mode==='place')$('controlDock').scrollTop=0
   controls.dataset.mode=mode
  }
  if(controls.dataset.snap!==snap)controls.dataset.snap=snap
  if(lastTools!==content){controls.innerHTML=content;lastTools=content}
 }
 function hud(show){
  binder?.show(show&&binding())
  removeBar.hidden=!show||!removing()
  nails.hidden=removeBar.hidden
  if(removeBar.hidden)target=null
  tools(show&&!paused&&!globalThis.fieldItems?.busy)
  if(controls.hidden||!canLock()){for(const pin of lockPins)pin.hidden=true;hoverPosts=null}
  box.hidden=!show
  if(!show){
   globalThis.aimDock?.hold(hit,'',true)
   hit.hidden=true
   return
  }
  let hideHit=!!sitting||!!preview||!!haul||!!tree?.fresh||(!tree&&!action)
  const text=unlimited()?'Dev · ∞ logs':logs+(logs===1?' log':' logs')
  if(lastDisplay!==text+clock+torch){
   $('packCount').textContent=text
   $('sunClock').textContent=clock+' local'
   $('lightHand').setAttribute('aria-pressed',String(torch))
   lastDisplay=text+clock+torch
  }
  const ready=tree&&!tree.miss&&within(tree)
  const hitText=clock&&s.time-impact<.32&&s.time>=impact
  let hint=(axeOut()?woodHint():null)??(action?.mode===2&&!ready?(s.time-action.start<fallTime(action.h)?'Timber!':s.time-action.start<fallTime(action.h)+.8?'Splitting '+action.n+' logs':'Walk up to each log'):tree?
   (tree.d>axeReach?'Step closer · '+axeReach+' m reach':!within(tree)?'Turn '+turnHint()+' to trunk':tree.miss?'Aim at the trunk':tree.stump?'Chop stump':hitText?'Hit!':pad.using?'Hold RT · Chop':'Hold click or X · Chop')+'  ·  '+tree.d.toFixed(1)+' m  ·  '+(tree.stump?tree.hits+'/'+tree.need:'Cut '+Math.round(tree.depth*100)+'%'):nearDrop||'')
  if(tree&&!tree.wood&&!tree.brush&&!axeOut()&&!pad.using)hint=lighting()?'Click · Ignite':'Click · Chop tree'
  if(pad.using&&pad.legend){
   if(lighting()&&tree)hint='RT  Ignite'
   else if(tree&&!tree.wood&&!axeOut())hint=pad.legend('RT · Chop tree')
   else if(tree?.stump&&ready)hint='RT  Chop stump · '+tree.hits+'/'+tree.need
   else if(tree?.wood&&focus?.stage===3&&!focus.loose&&!focus.board)
    hint=(tree.cm?cutLabel(focus,tree)+' · RT  Cut':'Y  Lift')+(tree.crossings?' × '+tree.crossings:'')
   else if(tree?.wood&&focus?.stage<3)hint='RT  Strip branches · '+focus.stage+'/3 · Y  Pick up'
   hint=pad.legend(hint.replaceAll('△','Y'))
  }
  if(tree&&!tree.wood&&giant(tree.h))hint='Giant redwood · '+tree.h+' m · '+hint
  else if(tree&&!tree.wood&&Math.round(tree.h*100)===2046)hint='Redwood · '+hint
  if(tree?.crossings>1&&axeOut())hint='Cut all '+tree.crossings+' · '+cutLabel(focus,tree)+(pad.using?pad.legend(' · RT'):' · Click')
  if(tree?.cm&&tree.single&&axeOut())hint='Cut one · '+cutLabel(focus,tree)+(pad.using?pad.legend(' · RT'):' · Click')
  if(sawActive()){
   hint=sawHint()
   if(!paused&&!panel)hideHit=false
  }
  const nearby=$('contextAction')
  if(!hint||lighting()||!nearby.hidden&&!nearby.inert&&nearby.textContent)hideHit=true
  if(globalThis.aimDock?.hold(hit,hideHit?'':tree?.wood?'wood':'chop',
     !!(swing||action||sitting||preview||sawActive()||paused||panel||!nearby.hidden&&!nearby.inert)))return
  hit.hidden=hideHit
  hit.dataset.state=hitText?'impact':ready?'ready':'aim'
  const changed=lastHint!==hint
  if(changed){lastHint=hint;$('chopText').textContent=hint}
  if(changed||swing?.tree?.saw){
   $('chopBar').style.width=(sawActive()?100*cutProgress():tree?(tree.depth??tree.hits/tree.need)*100:100)+'%'
  }
 }
 let nextGust=0,lastGust
 function weatherStep(now){
  const dt=Math.max(0,Math.min(.12,now-(lastGust??now)))
  lastGust=now
  const storm=alpine.funnel,moving=alpine.airMoving
  if(!dt||(s.body||0)!==(globalThis.groundId||0)||s.trip||scope()||typeof blowLoose!=='function')return
  for(const d of drops){
   if(d.world||d.pull||d.tree||!moving&&!d.windHeight)continue
   const p=d.pose,x=(p[0]+p[3])/2,y=(p[1]+p[4])/2
   d.x=x;d.y=y
   if(!blowLoose(d,dt,m,(p[2]+p[5])/2-(d.windHeight||0),3))continue
   // Carry both ends with the air at the centre of mass. Turn airborne
   // pieces with their actual orbit while keeping their length fixed.
   let u=p[3]-x,v=p[4]-y
   if(storm&&d.windHeight){
    const a=x-storm[0],b=y-storm[1],i=d.x-storm[0],j=d.y-storm[1]
    const angle=Math.max(-dt*5,Math.min(dt*5,Math.atan2(a*j-b*i,a*i+b*j)))
    const cs=Math.cos(angle),sn=Math.sin(angle)
    ;[u,v]=[u*cs-v*sn,u*sn+v*cs]
   }
   const z=m.elevation(d.x,d.y)+p[6]+d.windHeight
   const w=(p[5]-p[2])/2
   p[3]=d.x+u;p[4]=d.y+v;p[5]=z+w
   p[0]=d.x-u;p[1]=d.y-v;p[2]=z-w
  }
  if(!storm||storm[2]<3||!m.stripLeaves||now<nextGust&&nextGust-now<4)return
  const [x,y,grade,wide=1]=storm
  nextGust=now+.31
  // Probe a bounded patch of the actual forest. Never fake a tree or
  // apply an axe hit to a pre-existing structure under the canopy.
  for(let i=0;i<6;i++){
   const angle=now*2.14+i*2.4,r=(i+1)*2.1*wide
   const a=x+r*Math.cos(angle),b=y+r*Math.sin(angle)
   if(!m.findTree(a,b,angle,m.terrainLevel(a,b)))continue
   const [u,v,h,lo,hi]=c.slice(162,167),air=alpine.flow(u,v,m.terrainLevel(u,v),{dry:true})?.air
   if(!air||h<2||m.logBark(u,v,h,lo,hi)===0||Math.hypot(u-x,v-y)>15*wide)continue
   const key=point(u,v)
   if(fallen.has(key)||key===action?.key||key===tree?.key)continue
   m.stripLeaves(u,v)
   if(grade<4||air[2]<30||((lo+hi)%4)>grade-4)continue
   const dir=Math.atan2(air[1],air[0])
   if(!fellWhole({x:u,y:v,key,h,lo,hi,angle:dir},.25,undefined,now))break
   motions.set(key,{local:{},start:now,values:[u,v,h,lo,0,2,dir,0,0,hi,0,0,0]})
   nextGust=now+2.6/wide
   break
  }
 }
 // A violent front snaps some of the trees around the player. They topple away
 // from the burst and stay down, through the same journal entry as a tree a
 // tornado or an axe brings down. One falls per frame at most.
 const snapWind=48,snapLimit=12,snapReach=75
 const snapping=[]
 function snapStep(now){
  if(typeof shockwave==='undefined'||scope()||s.trip||(s.body||0)!==(globalThis.groundId||0)||!m?.fireFuel)return snapping.length=0
  const [x,y]=alpine.local(s),front=shockwave.take()
  if(front?.wind>snapWind){
   const found=[]
   for(let j=-4;j<=4;j++)for(let i=-4;i<=4;i++){
    const v=new Float32Array(m.memory.buffer,m.fireFuel(x+i*16,y+j*16,8),23)
    for(let k=0;k<Math.min(6,v[0]);k++){
     const u=v[4+3*k],w=v[5+3*k],h=v[6+3*k],d=Math.hypot(u-x,w-y)
     // Never drop one on the player's head. Young trees only bend.
     if(h>5&&d>h*.4+2&&d<snapReach)found.push([u,w,h,Math.random()*(1+d/60)])
    }
   }
   found.sort((a,b)=>a[3]-b[3])
   const share=Math.min(1,(front.wind-snapWind)/40)
   for(const [u,w,h] of found.slice(0,Math.ceil(Math.min(snapLimit*(.35+.65*share),found.length*(.2+.4*share)))))
    snapping.push({x:u,y:w,h,at:now+.25+1.1*Math.random()+Math.hypot(u-x,w-y)/343,angle:Math.atan2(front.ny,front.nx)+(Math.random()-.5)*.35})
  }
  const i=snapping.findIndex(t=>now>=t.at)
  if(i<0)return
  const [t]=snapping.splice(i,1)
  const a=t.x-Math.sin(t.angle),b=t.y-Math.cos(t.angle)
  if(!m.findTree(a,b,t.angle,m.terrainLevel(t.x,t.y)))return
  const [u,w,h,lo,hi]=c.slice(162,167),key=point(u,w)
  if(Math.hypot(u-t.x,w-t.y)>.5||fallen.has(key)||key===action?.key||key===tree?.key||m.logBark(u,w,h,lo,hi)===0)return
  if(!fellWhole({x:u,y:w,key,h,lo,hi,angle:t.angle},.25+.5*Math.random(),undefined,now))return snapping.length=0
  motions.set(key,{local:{},start:now,values:[u,w,h,lo,0,2,t.angle,0,0,hi,0,0,0]})
 }
 function woodStep(now){
  if(!paused&&aloft.size)treeStep(now)
  if(!paused&&m&&typeof alpine!=='undefined'){weatherStep(now);snapStep(now)}
  if(!paused&&dynamics&&!globalThis.eventWatch?.held('timber')){
   if(dynamics.moving)dirty=true
   // A held blade pins only its workpiece during the stroke. Ordinary
   // gravity and contact resume as soon as the tool is withdrawn.
   // An opening preview leaves every layer in place as support.
   const held=moving?.copy||moving?.project?.sections?null:moving?.source
   const pinned=held||(swing?.tree?.saw&&sawActive()?swing.tree.wood:null)
   if(dynamics.moving&&globalThis.eventAtlas)eventAtlas.charge('timber',()=>dynamics.tick(now,pinned))
   else dynamics.tick(now,pinned)
  }
 }
 function frame(p,x,y){
  if(player!==s){travel();player=s}
  flyTorch()
  const on=eligible()
  if(on&&!paused){
   followTower(Math.max(0,Math.min(.1,s.time-(trace.at(-1)?.t??s.time))));traceHand()
  }
  woodStep(s.time)
  const minutes=Math.floor(p.solar.hour*60)
  clock=String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0')
  night=p.sun[2]<-.04
  if(burning.size&&!paused&&!panel)burnStep()
  locate(x,y);scan(x,y,p);woodFrame(x,y,on);groundTarget(p,x,y);markAxe(p,x,y)
  if(m.targetOre){
   const ore=on&&!paused&&!panel&&!brush&&!focus&&typeof trail!=='undefined'&&trail.pickaxe&&
    (typeof earthBoot==='undefined'||earthBoot.state.highlight!==false)&&vein(x,y)
   m.targetOre(+!!ore,ore?.a||0,ore?.b||0,ore?.part||0)
  }
  if(!on||panel||paused||!axeOut()||s.swim||s.wings&&!sawActive())releaseAxe()
  if(!on)swing=null
  if(swing?.tree?.saw&&(!sawActive()||!swing.struck&&!stillFocused(swing.tree.wood))){
   releaseAxe();swing=null
  }
  if(swing){
   const t=swingAge()
   if(t>=.218&&!swing.struck){
    swing.struck=true
    const plane=swing.tree?.saw?.tool===2
    const cutting=swing.key!=null||swing.any,sawing=!!swing.tree?.saw
    strike(x,y)
    if(cutting&&!sawing&&!missed&&!swing?.any)globalThis.toolCare?.use('axe')
    // The edge stops in the wood. The last blow and a plane carry on through.
    if(swing)swing.bite=missed||plane?0:action?.mode===2&&action.start===s.time?.35:1
    if(swing?.bite)things.blow(Infinity,.8)
   }
   m.toolBite?.(t>=.218&&swing?.bite||0)
   if(t>=.502){
    const queued=swing.buffered&&swing.key===tree?.key
    if(swing.tree?.saw&&heldAxe&&sawActive()&&swing.done<swing.tree.saw.passes){
     swing.pass=swing.done;swing.struck=false;swing.start=s.time
    }else swing=null
    if(queued&&tree?.stump&&!heldAxe)chop()
   }
  }
  if(!swing&&heldAxe){
   if(lockKey!=null&&tree?.key!==lockKey||tree&&(!within(tree)||tree.stage===3)||carrying())releaseAxe()
   else if(chop())lockKey=swing?.key??null
   else releaseAxe()
  }
  const age=action?s.time-action.start:0
  if(action?.mode===2){
   const split=fallTime(action.h)
   if(age>=split-crownLead&&!action.leaves){if(audio)trailSound('treefall');action.leaves=true}
   if(age>=split&&!action.sound){if(typeof trail!=='undefined')trail?.noise?.([action.x,action.y,c[21]],55);action.sound=true}
  }
  // The chips fly as the point lands.
  if(mine&&(!on||(s.time-mine.start)*mine.pace>=.164)){
   const deposit=mine.target&&!mine.target.terrain,wall=on&&!deposit&&strikeAny('pick',[],mine.target&&mine.target.d+.3)
   if(on&&!wall)fracture(x,y,mine.target)
   m.toolBite?.(wall||mine.target?things.blow(Infinity):0)
   mine=null
  }
  if(debris&&s.time-debris.time>.65)debris=null
  m.rockStrike(debris?.a+.5||0,debris?.b+.5||0,debris?.z||0,debris?s.time-debris.time:-1,(debris?.kind||1)-1)
  if(drops.length)gather(on,x,y)
  else{nearDrop='';m.lootSize(0)}
  if(action&&age>(action.mode===2?fallTime(action.h)+1.94:.62)){
   action=null
  }
  c[180]=on&&torch&&!(typeof trail!=='undefined'&&trail.rifle)&&!(s.swim&&s.dive>-.06)?1.24+.045*Math.sin(17*s.time)+.073*Math.sin(s.time*10):0
  animateSaw(p,x,y)
  hammerStep()
  c[181]=swing&&!swing.blade?Math.min(1,swingAge()/.502):hammer?(s.time-hammer.start)%blow/blow:0
  c[182]=+(on&&!!(tree||swing||hammer))
  c[188]=0
  if(action){
   c[169]=action.hi
   c.set([action.x,action.y,action.h,action.lo,age,action.mode,action.angle,action.n,action.hits],183)
  }
  c[255]=0
  for(const [key,move] of motions){
   const a=move.values,t=(move.local?s.time:liveWorld.now())-move.start
   if(move.local&&!move.local.sound&&t>=fallTime(a[2])-crownLead){
    if(audio)trailSound('treefall')
    move.local.sound=true
   }
   if(t>(a[5]===2?fallTime(a[2])+1.94:.62)){motions.delete(key);continue}
   if(c[255]===12||Math.hypot(a[0]-x,a[1]-y)>100)continue
   a[4]=Math.max(0,t)
   falling.set(a,13*c[255]++)
  }
  hud(on&&!panel)
 }
 if($('openCrafting'))$('openCrafting').onclick=()=>{menu(false);backpack()}
 axeButton(hit);$('packOpen').onclick=()=>backpack(false);$('lightHand').onclick=toggle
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
  if(!pack.open||$('menu').open)return
  e.stopImmediatePropagation()
  if(['KeyZ','Escape','KeyT','KeyV'].includes(e.code)){
   e.preventDefault();close()
   if(e.code==='KeyT'||e.code==='KeyV')key(e.code)
  }
 },true)
 function searchRecipes(){
  const reason=eligible()?'':'On foot on Earth'
  const extras=[['Trading post','Trade',coinArt,'coins buy sell money shop'],['Campfire','makeFire',fireIcon,'fire campsite'],
   ['Carry torch','packTorch',torchIcon,'light'],['Hold snake','holdSnake',null,'snake']]
  if(!skyRules.dayLock)extras.push(['Rest by fire','waitFire',fireIcon,'sleep night morning'])
  const pack=extras.map(([name,key,art,tags])=>({name,section:'Backpack',tags,reason,art:()=>art,choose:()=>backpack(false,key)}))
  gems.forEach((g,i)=>pack.push({name:g[0],section:'Backpack · Gems',tags:'minerals gem ore',art:()=>gemBadge(g),reason,choose:()=>backpack(false,{gem:i})}))
  if(globalThis.plumbing)pack.push({name:'Water line',section:'Crafting · Outdoors',tags:'hose pipe intake pump spigot',reason,art:()=>craftPicture('well'),choose:()=>backpack(true,'intake')})
  for(const r of globalThis.worldContent?.list('recipe')||[])pack.push({name:r.name,section:'Crafting · Timber kits',tags:'timber wood '+r.shape,reason,art:()=>craftPicture(r.shape==='plank'?'sawn':'log'),choose:()=>backpack(true,r.id)})
  return pack.concat(recipes.map(({key,name,needs,shelf})=>({name,section:'Crafting · '+shelf,tags:key+' make build',
   note:unlimited()?'Free':makings.price(needs),art:()=>craftPicture(key),
   reason,choose:()=>backpack(true,key)})))
 }
 // Check the live timbers too. A beam may have rolled or been carried
 // away from the location recorded by the original build operation.
 function timberNear(x,y,pad){
  for(const t of beams.values()){
   const p=t.pose
   if(t.stage===3&&p&&x+pad>=Math.min(p[0],p[3])&&x-pad<=Math.max(p[0],p[3])&&
      y+pad>=Math.min(p[1],p[4])&&y-pad<=Math.max(p[1],p[4]))return true
  }
  return false
 }
 // What is in hand and what stands in its way, for the lessons.
 function building(){
  const b=carrying()
  if(!b||!axeOut())return null
  return {kit:moving?'':kitOf(b),post:vertical&&!moving,plank:b.kind===1,copy:!!moving?.copy,walls:!!moving?.walls,
   room:!!moving?.room,project:moving?.project?.project||'',door:!!preview?.doorFit,problem:preview?.problem||moving?.project?.problem||''}
 }
 // A short reach toward something picked by hand.
 const reachTo=point=>{if(!gesture&&!carrying())gesture={start:s.time,actor:{stage:3},grip:{at:()=>point},end:.2}}
 // A camera without a body sees by the same lamps (vantage.js).
 const lampsFor=(x,y)=>{if(!m)return;const was=near;locate(x,y);near=was}
 return {prepareImpact:()=>dynamics?.flush(true),lampsFor,earn(k,n=1){gain(k,n);save()},looseWood,looseSites,get holdsBuild(){return moving?.project?.project==='build'},readBuild,holdBuild,takeBack,canTakeBack,meets,take,reachTo,destroyArea,wellPose,windWell,timberNear,searchRecipes,guideGem,guideGems:()=>gems.map(g=>({name:g[0],sources:g[2],art:gemBadge(g),owned:goods[g[0]]||0})),checkMaterial,signPlaces:()=>shop?.signPlaces()||[],inspect,harvestTarget,pinning,counterNear,counterRay,counterNear,counterAnchor,counterSpot,counterTop,sameCounter,gatherLoose,surveyPen,rackAck,get siteHint(){return siteHint},get hoverSite(){
  if(!eligible()||focus||carrying()||paused||panel||typeof earthBoot!=='undefined'&&earthBoot.state.highlight===false)return
  if(tree&&!tree.wood&&tree.d<=axeReach&&tree.aim.sure&&(!siteHint||tree.aim.cost<siteHint.aim.cost))return tree
  return siteHint
 },prepareWood,collectSite,collectThing,inspectText,awardSample,undoSample,get rockHint(){
   const name=inspectText(4.5).split(' · ')[0];let struck
   if((!name||name==='Built surface'||name==='Timber')&&(struck=inWay('pick')))return struck.name+' · '+(goods.pick||unlimited()?(pad.using?pad.legend('RT'):'Click or X')+(struck.thing?.state>=0?' to clear':' to break'):'Craft pickaxe in backpack')
   if(!name)return 'Pickaxe · Aim at rock, soil or a seam'
   if(name==='Timber'||name==='Built surface')return name
   return name+' · '+(goods.pick||unlimited()?(pad.using?pad.legend('RT'):'Click or X')+(['Grass','Sand','Soil','Snow','Clay'].includes(name)?' to dig':' to mine'):'Craft pickaxe in backpack')
  },inHands,get grip(){return hands?.used?hands:null},get stacking(){return !!preview?.stack},get canDrive(){return !!preview?.drivable},chooseDriven,get canStack(){return canStack()},get canCopyOne(){return canCopyOne()},get canOpenWall(){return axeOut()&&!!wallChoices(focus).length},woodStep,hullTimber,fallenTrunks,ramTree,looseTimber,driveOver,strikeTimber,unseat:(...a)=>dynamics?.unseat(...a),ridden:t=>dynamics?.ridden(t),columns:(x,y,r)=>dynamics?.columns(x,y,r,m)||[],timberRay:(p,from,ray,pad)=>timberRayHit(geo,p,from,ray,pad),timberBounds:p=>geo.bounds(p),wakeGround:(x,y,r=3)=>dynamics?.nearby(x,y,r),get wallMove(){return !!moving},get postLocked(){return !!postLock},get stackable(){return !!preview?.course},get moveGroupSize(){return moveGroupSize()},get canMove(){return !!haul||!!carrying()||focus?.stage===3||haulable(focus)},get liftable(){return haul||carrying()||!haulable(focus)?'':'Felled tree'},get hauling(){return !!haul},haulHands,ignite,removeTarget,get removing(){return removing()},padMove,padBuild,cycleSnap,get canNudge(){return !carrying()&&focus?.stage===3&&!focus.loose&&!focus.board&&!sitting},get binding(){return binding()},bindingChanged,
  get night(){return night},
  // Settled pieces that players built, for the village to make room for.
  standingTimber(west,south,east,north){
   const list=[]
   for(const t of beams.values()){
    const p=t.pose
    if(t.stage!==3||!t.placed||t.stock||t.loose||t.board||t.rig||!p||lifted(t))continue
    if(Math.max(p[0],p[3])<west||Math.min(p[0],p[3])>east||Math.max(p[1],p[4])<south||Math.min(p[1],p[4])>north)continue
    list.push(p)
   }
   return list
  },
  get fireRange(){
   // Reuse the visible light shortlist, bounded to four nearest fixtures.
   if(!c||player!==s||!c[192])return Infinity
   const [x,y]=alpine.local(s)
   let best=Infinity
   for(let j=0;j<Math.min(4,c[192]);j++){
    const i=193+4*j
    if(Math.abs(c[i+3])<1.5)best=Math.min(best,Math.hypot(x-c[i],y-c[i+1],c[21]+s.jump-c[i+2]))
   }
   return best
  },
  bindPointer(x,y,tap){if(binding())binder.pointer(x,y,tap)},
  bindAction(key){return binding()&&binder.action(key)},
  get rockWidth(){return target?.sculpt&&!target.sculpt.wide?forge.rockWidth(target.sculpt):0},get toolMode(){
   if(binding())return binder?.mode
   if(sawActive())return sawModes[sawMode]+' · '+sawLabel()
   if(carrying())return 'Snap · '+snapMode
   return tree?.wood?.group?(tree.single?'One piece':'Group'):tree?.wood?'Cut':'Chop'
  },
  get placementItem(){return haul||carrying()},get bindPending(){return !!binder?.pending},
  handVelocity,letGo,get canBuildUp(){return !!tower&&!carrying()},buildUp,stopBuildUp(){tower=null},get canThrowTimber(){return !!throwableBeam()},throwTimber,wheelPower,
  dated(day){buildDay=day},modifiers,sawKey,sizeEraser,get eraseRadius(){return forge.sizeOf('clear')},get eraseArea(){return clearing()&&target?.area||null},get sawActive(){return sawActive()},get seated(){return !!sitting},get seatPose(){return seatPose()},seatStep,buildView,selectionView,switchCamera,buildPointer,padRotate,adjust,drawBuild,get choosing(){return !!moving?.project},
  // Whether a right click switches between looking and the wood buttons.
  get pointing(){return axeOut()&&eligible()&&!paused&&!panel&&!controls.hidden&&!moving?.project&&!globalThis.fieldItems?.holding},
  get placing(){return !!(haul||carrying())&&axeOut()&&eligible()&&!paused&&!panel},get joining(){return axeOut()&&!!(haul||carrying()||marked||focus?.stage===3)},get adjusting(){return !!fine&&!!carrying()&&axeOut()},flush(){dynamics?.flush(true);if(!scope()){rafts?.save();save();saveCuts()}},raftStep,holdAxe,releaseAxe,axeButton,collectPiece,beamKey,timberBlock,timberFloor,timberCeiling,rewardWood,restoreCuts,stumpLog,goods,market,useCraft,get snake(){return snake},stow(){snake=false},get lit(){return torch},toolTorch,get timberMoving(){return !!dynamics?.moving},swish(){sound(326,.19,.06)},reward(n){collectLog(barks[0],n);save()},attach,frame,clear,replay,editSite,travel,key,chop,hide:()=>hud(false),get unlimited(){return !!unlimited()},get building(){return building()},get logs(){return logs},get target(){return tree}}
})()
