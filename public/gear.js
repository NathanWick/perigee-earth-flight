// A loadout belongs to its owner. Pass any serializable owner or subpart
// with slots (socket -> accepted item type) and mounts (socket -> item ID).
// Swapped-out content stays dormant until its pack becomes available again.
globalThis.attachments=(()=>{
 function resolve(owner,items,visit){
  const stats=Object.create(null)
  for(const [socket,type] of Object.entries(owner.slots)){
   const item=items.get(owner.mounts?.[socket])
   if(!item||item.slot!==type)continue
   for(const [stat,value] of Object.entries(item.stats||{})){
    if(Number.isFinite(value))stats[stat]=(stats[stat]||0)+value
   }
   visit?.(socket,item,owner)
  }
  return stats
 }
 function set(owner,socket,item){
  if(!Object.hasOwn(owner.slots,socket)||item&&(!item.id||owner.slots[socket]!==item.slot))return false
  if(!item){if(owner.mounts)delete owner.mounts[socket]}
  else owner.mounts={...owner.mounts,[socket]:item.id}
  return true
 }
 // Catalogues can include non-player sockets, such as a vehicle motor,
 // a branch graft or an NPC limb. Rendering is delegated to the visitor.
 function library(records){
  const result=new Map()
  for(const set of records)for(const part of set.slots){
   const id=set.id+'.'+part.id
   result.set(id,{id,name:part.name,slot:part.id,set:set.name,setId:set.id,stats:part.stats,source:part.source,color:set.color,trim:set.trim,shape:set.shape})
  }
  return result
 }
 return {set,resolve,library}
})()

globalThis.gear=(()=>{
 const store='perigee.gear.v1',storage=globalThis.worldVault||localStorage
 let saved
 try{saved=JSON.parse(storage.getItem(store))}catch{}
 const ids=['head','torso','boots','hands','back','blade','guard']
 const labels=['Helmet','Body','Boots','Gloves','Back','Sword','Shield']
 const owner={slots:Object.fromEntries(ids.map(id=>[id,id])),mounts:{}}
 const collected=new Set(Array.isArray(saved?.collected)?saved.collected:[])
 const claimed=new Set(Array.isArray(saved?.claimed)?saved.claimed:[])
 const items=new Map(),owned=new Map(),worn=new Map()
 let bonuses={},pilot,mesh,config,native,cache,dialog,angle=.39,slot='head',lastFrame=0,frameId,portrait,context,pausedHere,buttons
 function save(){
  try{storage.setItem(store,JSON.stringify({mounts:owner.mounts,collected:[...collected],claimed:[...claimed]}))}
  catch{notify('Equipment could not be saved')}
 }
 function refresh(){
  native?.fill(0);worn.clear()
  bonuses=attachments.resolve(owner,owned,(socket,item)=>{
   worn.set(socket,item)
   native?.set([parseInt(item.color.slice(1),16),parseInt(item.trim.slice(1),16),1+item.shape],3*ids.indexOf(socket))
  })
  const bits=(+worn.has('head'))+(worn.has('torso')?2:0)+(worn.has('boots')?4:0)
  pilot?.armor(bits)
  if(dialog?.open)draw()
 }
 function rebuild(){
  items.clear();owned.clear()
  for(const [id,item] of attachments.library(worldContent.list('gear'))){
   if(!ids.includes(item.slot))continue
   items.set(id,item)
   if(item.source==='starter'||collected.has(id))owned.set(id,item)
  }
  refresh()
 }
 function connect(adapter){
  pilot=adapter
  for(let i=0;i<ids.length;i++){
   const id=ids[i],legacy=i<3&&(adapter.legacy&1<<i)
   const item=saved?.mounts?.[id]||(!saved?.mounts&&legacy?'set-pioneer.'+id:null)
   if(typeof item==='string')owner.mounts[id]=item
  }
  refresh()
 }
 function attach(m,c){
  mesh=m;config=c
  native=m.wearables&&new Uint32Array(m.memory.buffer,m.wearables(),3*ids.length)
  cache=m.gearCache&&new Float32Array(m.memory.buffer,m.gearCache(),4)
  sites=null;refresh()
 }
 function wear(socket,id){
  if(id&&!owned.has(id))return false
  if(!attachments.set(owner,socket,owned.get(id)))return false
  if(socket==='blade'){
   if(id)pilot?.select(1)
   else if(pilot?.hand()===1)pilot.select(-1)
  }
  save();refresh();pilot?.save()
  return true
 }
 function wearSet(id){
  const pieces=Array.from(owned.values()).filter(item=>item.setId===id)
  for(const item of pieces)attachments.set(owner,item.slot,item)
  if(pieces.some(item=>item.slot==='blade'))pilot?.select(1)
  save();refresh();pilot?.save()
 }
 function undress(){
  for(const id of worn.keys())attachments.set(owner,id,null)
  if(worn.has('blade')&&pilot?.hand()===1)pilot.select(-1)
  save();refresh();pilot?.save()
 }
 function catalog(){return Array.from(items.values(),item=>({...item,owned:owned.has(item.id),equipped:worn.get(item.slot)===item}))}
 function next(source){return [...items.values()].find(item=>item.source===source&&!owned.has(item.id))||null}
 function grant(id){
  if(!items.has(id)||owned.has(id))return null
  collected.add(id);owned.set(id,items.get(id));save();refresh()
  return owned.get(id)
 }
 function reward(source,id){
  const key=source+'/'+id,item=next(source)
  if(!item||claimed.has(key))return null
  claimed.add(key)
  return grant(item.id)
 }
 // Survey once per cave and revision, using the same floor, water and
 // headroom queries as the walker. IDs survive edits to the surrounding rock.
 let sites,nearby
 function chests(x,y){
  if(!mesh?.tubeBed||!mesh.tubeZone(x,y))return []
  const i=Math.round(x/16384),j=Math.round(y/16384),key=[i,j,mesh.worldRevision()].join('/')
  if(key!==sites?.key){
   const a=config[162],b=config[163]
   const type=mesh.caveMouth(i,j),east=config[162],north=config[163]
   config[162]=a;config[163]=b
   sites={key,all:[]}
   if(type)for(const depth of [26,94,185,352,704,1056,1408,1760,2112,2464,2816,3168,3520,3872,4198]){
    const y=north+depth
    for(const offset of [0,1.5,-1.5,3,-3]){
     const x=Math.fround(mesh.tubePath(east,y,0)+offset),bed=mesh.tubeBed(x,y)
     if(bed<-1e6)continue
     const z=mesh.footing(x,y,bed+1.6),roof=mesh.ceiling(x,y,z)
     if(Math.abs(z-bed)>1.58||roof-z<2||roof>=9999||mesh.caveWater(x,y,z)>z+.1||mesh.solidHit?.(x,y,z,.7,0))continue
     const id=[globalThis.groundId||0,i,j,depth].join('/')
     sites.all.push({id,x,y,z,name:'Cave chest'})
     break
    }
   }
  }
  const item=next('chest')
  if(!item)return []
  const range=o=>Math.hypot(o.x-x,o.y-y)
  return sites.all.filter(o=>!claimed.has('chest/'+o.id)).sort((a,b)=>range(a)-range(b)).map(o=>({...o,item}))
 }
 function reachable(box,x,y,z){
  if(!box||Math.hypot(box.x-x,box.y-y)>2.65||Math.abs(box.z-z)>1.32)return false
  for(let j=1;j<7;j++){
   const a=x+(box.x-x)*j/7,b=y+(box.y-y)*j/7,h=z+1.4+(box.z-z-.89)*j/7
   if(mesh.solidAt(Math.floor(a),Math.floor(b),Math.floor(h)))return false
  }
  return true
 }
 function frame(on,x,y,z){
  nearby=null
  if(!cache)return
  cache[3]=0
  if(!on||!mesh.tubeZone(x,y))return
  const box=chests(x,y)[0]
  if(!box||Math.hypot(box.x-x,box.y-y)>50)return
  cache.set([box.x,box.y,box.z,1])
  if(reachable(box,x,y,z)){nearby=box;return box}
 }
 function collect(){
  if(!nearby||!s.walk||s.rover||s.riding||paused||panel||s.body!==(globalThis.groundId||0))return false
  const [x,y]=alpine.local(s),box=chests(x,y)[0]
  if(box?.id!==nearby.id||!reachable(box,x,y,config[21]))return false
  const item=reward('chest',box.id)
  if(!item)return false
  nearby=null;cache[3]=0
  globalThis.fieldcraft?.reachTo?.([box.x,box.y,box.z+.35])
  notify('Found '+item.name+' · Open Equipment to wear it')
  return true
 }

 // Slot illustrations are local paths. Names from packs only enter text nodes.
 const paths=[
  'M8 25 4 19v-6C4 0 28 0 28 13v6l-4 6-4 3h-8zM6 12h20l-3 7-7 1-7-1zM14 25h4',
  'M10 3Q16 11 22 3l7 4-2 7-3-1-2 15H10L8 13l-3 1-2-7zM10 12l6 4 6-4m-11 7 5 3 5-3',
  'M7 3h12l-1 13 4 4 6 2v6H4v-6l3-4zM6 8h13M4 24h24M12 16l7 2',
  'M9 27 4 17q-1-5 4-3l3 3V6q2-4 4 0v6-9q2-3 4 1v8-7q2-3 4 1v8-5q2-3 4 1v10l-4 7zM9 23h14',
  'M10 6v-3h12v3M7 7q9-3 18 0v20H7zM7 12H3v12h4m18-12h4v12h-4M12 15h8v7h-8zM10 10h12',
  'M10 18 23 4l6-1-1 6-14 13zM6 14l12 12M4 28l8-8M3 26l3 3M16 16l9-9',
  'M16 3 28 7v6q0 10-12 16Q4 23 4 13V7zM16 9l5 6-5 6-5-6z'
 ]
 function art(item){
  const ink=v=>/^#[0-9a-f]{6}$/i.test(v)?v:'#9bb8c9'
  return '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="'+(paths[ids.indexOf(item.slot)]||'')+'" style="fill:'+ink(item.color)+';stroke:'+ink(item.trim)+';stroke-width:1.8;stroke-linejoin:round;stroke-linecap:round"/></svg>'
 }
 const node=id=>dialog.querySelector('#'+id)
 function create(){
  dialog=document.createElement('dialog');dialog.id='equipment';dialog.setAttribute('aria-labelledby','equipmentTitle')
  document.body.append(dialog)
  dialog.innerHTML=`<div class="kitTop"><h2 id="equipmentTitle">Equipment</h2>
   <div id="kitStats" aria-live="polite"></div><button id="kitExit" aria-label="Close equipment">×</button></div>
   <div class="kitBody">
    <div class="kitSlots" id="kitSlots"></div>
    <div class="kitView"><canvas width="480" height="600" aria-label="Live equipped character. Drag to turn."></canvas>
     <div class="kitTurn"><button id="kitLeft" aria-label="Rotate left">‹</button>
      <span id="kitPilot"></span><button id="kitRight" aria-label="Rotate right">›</button></div>
    </div>
    <div class="kitOptions"><h3 id="kitHeading"></h3>
     <div id="kitChoices"></div><p id="kitHelp"></p><small id="kitGuide"></small>
     <div class="kitGroup"><button id="kitSet">Equip set</button><button id="kitClear">Remove all</button></div>
    </div>
   </div>`
  const canvas=dialog.querySelector('canvas')
  context=canvas.getContext('2d')
  node('kitExit').onclick=close
  dialog.oncancel=e=>{e.preventDefault();close()}
  node('kitLeft').onclick=()=>angle-=.58
  node('kitRight').onclick=()=>angle+=.58
  let origin
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);origin=[angle,e.clientX]}
  canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId))angle=origin[0]+(e.clientX-origin[1])*.019}
  for(const [i,id] of ids.entries()){
   const button=document.createElement('button')
   button.title=labels[i];button.dataset.slot=id
   button.innerHTML='<i></i><span>'+labels[i]+'<small></small></span>'
   button.onclick=()=>selectSlot(id)
   node('kitSlots').append(button)
  }
  node('kitClear').onclick=undress
 }
 function selectSlot(id){
  slot=id;angle=slot==='back'?2.85:-.37;draw()
 }
 function row(item){
  const b=document.createElement('button')
  const active=worn.get(slot)===item,available=owned.has(item.id)
  const wield=item.slot==='blade'&&pilot?.hand()!==1
  b.dataset.item=item.id
  b.setAttribute('aria-pressed',String(active))
  b.innerHTML=art(item)+'<span><strong></strong><small></small></span><em></em>'
  const summary=Object.entries(item.stats).map(([key,value])=>'+'+value+(key==='armor'?'% armor':key==='power'?' sword':' '+key)).join(' · ')||'Cosmetic'
  b.querySelector('strong').textContent=item.name
  b.querySelector('small').textContent=item.set+' · '+summary
  b.querySelector('em').textContent=!available?(item.source==='quest'?'Quest':'Chest'):active?wield?'Wield':'Remove':'Equip'
  b.disabled=!available
  b.onclick=()=>{
   wear(slot,active&&!wield?null:item.id)
   Array.from(node('kitChoices').children).find(el=>el.dataset.item===item.id)?.focus({preventScroll:true})
  }
  return b
 }
 function draw(){
  let i=0
  for(const button of node('kitSlots').children){
   const id=ids[i++],item=worn.get(id)
   button.setAttribute('aria-pressed',String(id===slot))
   button.querySelector('i').innerHTML=art(item||{slot:id,color:'#243c51',trim:'#94b4c8'})
   button.querySelector('small').textContent=item?.name||'Empty'
   button.setAttribute('aria-label',button.title+' · '+(item?.name||'Empty'))
  }
  const armor=Math.min(85,bonuses.armor||0),power=bonuses.power||0
  node('kitStats').textContent=armor+'% armor   ·   +'+power+' sword'
  node('kitHeading').textContent=labels[ids.indexOf(slot)]+' options'
  const choices=Array.from(items.values()).filter(item=>item.slot===slot)
  node('kitChoices').replaceChildren(...choices.map(row))
  node('kitPilot').textContent=document.getElementById('pilotName')?.textContent||'Pilot'
  const set=choices.find(item=>worn.get(slot)===item)||choices.find(item=>owned.has(item.id))
  const pieces=Array.from(owned.values()).filter(item=>item.setId===set?.setId)
  const group=node('kitSet');group.disabled=!pieces.length||pieces.every(item=>worn.get(item.slot)===item)
  group.textContent=set?'Equip '+set.set+' · '+pieces.length:'Equip set'
  group.onclick=()=>{
   wearSet(set.setId)
  }
  node('kitClear').disabled=!worn.size
  node('kitHelp').textContent=slot==='blade'?'Wield a sword with 2. Bonus damage applies in solo play.':
   choices.some(item=>!owned.has(item.id))?'Find chests inside caves. Return completed quests to rangers on Pinecrest Green.':'Choose a piece to wear it. Equip a set to wear all its collected pieces.'
  lastFrame=0
 }
 function animate(t){
  if(!dialog.open)return
  frameId=requestAnimationFrame(animate)
  if(t-lastFrame<62&&lastFrame||!mesh?.gearPortrait)return
  lastFrame=t
  const hand=pilot?.hand()??-1
  const ptr=mesh.gearPortrait((globalThis.pilotStyle||0)+(globalThis.pilotSkin||0)/16,hand<5?hand+1:hand===5?7:hand===8?10:0,t/1000,angle)
  if(!portrait||portrait.data.buffer!==mesh.memory.buffer)portrait=new ImageData(new Uint8ClampedArray(mesh.memory.buffer,ptr,480*600*4),480,600)
  context.putImageData(portrait,0,0)
 }
 function open(list=false){
  if(dialog?.open)return
  if(!list&&globalThis.panelDial)return panelDial.equipment()
  if(!dialog)create()
  pausedHere=!paused
  if(pausedHere){menu(true);$('menu').close()}
  buttons=null
  dialog.showModal();selectSlot(slot)
  node('kitSlots').children[ids.indexOf(slot)].focus({preventScroll:true})
  animate(performance.now())
 }
 function close(){
  if(!dialog?.open)return
  cancelAnimationFrame(frameId);dialog.close()
  if(pausedHere)menu(false)
 }
 function key(e){
  const k=e.code||e.key
  if(k==='Escape')close()
  else if(k==='KeyQ'||k==='KeyE')angle+=k==='KeyQ'?-.34:.34
  else if(k==='Enter'||k==='Space')document.activeElement.click()
  else if(k?.startsWith('Arrow')){
   const dir=k==='ArrowUp'||k==='ArrowLeft'?-1:1
   const current=document.activeElement
   const slots=node('kitSlots'),amongSlots=slots.contains(current)
   const list=[...node('kitChoices').children,node('kitSet'),node('kitClear')].filter(el=>!el.disabled)
   if(k==='ArrowLeft'||k==='ArrowRight'){
    const group=amongSlots?list[0]:slots.children[ids.indexOf(slot)]
    group?.focus()
   }else if(amongSlots||!list.length){
    selectSlot(ids[(ids.indexOf(slot)+ids.length+dir)%ids.length])
    slots.children[ids.indexOf(slot)].focus()
   }else list[(list.indexOf(current)+dir+list.length)%list.length].focus()
  }else return false
  e.preventDefault?.()
  return true
 }
 function pad(g,legend=x=>x){
  const hints=node('kitGuide')
  if(!buttons)hints.textContent=legend('↑ ↓ Browse  ·  ← → Switch side  ·  A Select  ·  LB / RB Turn  ·  B Close')
  const pressed=Array.from(g.buttons,b=>b.pressed)
  const [x,y,turn]=g.axes
  pressed[12]||=y<-.6;pressed[13]||=y>.6;pressed[14]||=x<-.6;pressed[15]||=x>.6
  if(Math.abs(turn)>.21)angle+=turn*.057
  const actions={0:'Enter',1:'Escape',4:'KeyQ',5:'KeyE',9:'Escape',12:'ArrowUp',13:'ArrowDown',14:'ArrowLeft',15:'ArrowRight'}
  if(buttons)for(const i of Object.keys(actions))if(pressed[i]&&!buttons[i]){key({code:actions[i]});break}
  buttons=pressed
  return true
 }
 rebuild()
 globalThis.addEventListener?.('contentchange',rebuild)
 return {wearSet,undress,get slots(){return ids.map((id,i)=>[id,labels[i]])},get held(){return pilot?.hand()},open,close,key,pad,get active(){return !!dialog?.open},connect,attach,catalog,art,grant,reward,next,chests,frame,collect,wear,
  get armor(){return Math.min(85,bonuses.armor||0)},get power(){return bonuses.power||0}}
})()
