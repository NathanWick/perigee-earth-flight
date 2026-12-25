// Scan the world's spatial indexes in small batches. A complete ring bounds
// how near any unvisited cell can be, even when the player is on its edge.
function fieldSurvey(m,card,x,y,inside){
 const layers=[],gem=card.gem
 let best=null
 function layer(index,type,reach){
  const span=m.guideStep(index)
  if(span)layers.push({index,type,span,start:0,reach,next:0})
 }
 if(card.kind==='animal')layer(0,card.type,6500)
 if(card.kind==='plant'){
  if(card.type<16){layer(1,card.type,800);layer(2,card.type,1800)}
  else if(card.type<18)layer(card.type-13,0,360)
  else layer(7,0,40)
 }
 if(card.kind==='mineral'){
  if(gem?.sources.includes('rock')&&!inside){layer(3,1,280);layer(4,1,280)}
  if(!gem||gem.sources.includes('crystal'))layer(inside?8:5,gem?-1:card.type,inside?4224:1450)
 }
 // Rocks with a single ore lie about in open country too.
 if(card.kind==='mineral'&&!gem&&!inside)layer(3,2+card.type,280)
 if(card.kind==='tree'){layer(1,-1,800);layer(2,-1,1800)}
 if(card.kind==='bush'||card.kind==='rock')for(const i of [3,4])layer(i,+(card.kind==='rock'),360)
 if(card.kind==='cave'||card.loot)layer(6,card.kind==='cave'?card.type:0,190000)
 function batch(){
  if(!layers.length)return
  const l=layers.shift(),{index,start,type,span}=l
  const count=index===6?4:index===0?128:index===8?8:48
  // Named territories remain available beyond the regional search.
  const range=!start&&index===0?6e7:Math.min(l.reach,best?.d??Infinity)
  const ptr=m.guideScan(index,type,x,y,start,count,range)
  const data=new Float32Array(m.memory.buffer,ptr,1+new Float32Array(m.memory.buffer,ptr,1)[0]*4)
  for(let i=1;i<=4*data[0];i+=4){
   const [a,b,u,v]=[data[i],data[i+1],data[i+2],data[i+3]]
   const d=Math.hypot(a-x,b-y)
   if(best&&best.d<=d)continue
   if(gem&&fieldcraft.guideGem(u,v,index===3||index===4?index-3:undefined)!==gem.name)continue
   if(card.loot&&!globalThis.gear?.chests(u,v)?.length)continue
   best={x:a,y:b,u,v,d,source:index}
  }
  l.start+=count
  const ring=Math.floor((Math.sqrt(l.start)+1)/2)
  l.next=index===8?(l.start/2-1)*span:(ring-1)*span
  if(index!==7&&l.next<Math.min(l.reach,best?.d??Infinity))layers.push(l)
  layers.sort((a,b)=>a.next-b.next)
 }
 return {x,y,inside,batch,get point(){return best},get done(){return !layers.length}}
}

globalThis.fieldGuide=(()=>{
 const keyName='perigee.guide.v1',limit=6
 const colors=['#ffdf75','#8effcc','#ffad98','#91dcff','#e1afff','#e8fc91']
 const types=['Local','Animals','Plants','Quests','Finds','Gear','Crew','Pinned']
 const glyph={animal:'🐾',plant:'🌱',crop:'🌻',mineral:'◆',cave:'▲',quest:'⚑',gear:'⚔',chest:'▣',crew:'♟'}
 const node=(tag,cls,text)=>{
  const el=document.createElement(tag)
  if(cls)el.className=cls
  if(text!==undefined)el.textContent=text
  return el
 }
 const storage=()=>globalThis.worldVault||localStorage
 let seedArt=[],pins=[],done=new Set(),cards=[],rows=[],page=1,index=0,registered=false,dirty=true
 let family_='All',padButtons=null,held='',repeat=0,stamp=0,turn=0
 const scans=new Map(),routes=new Map(),dist=(p,x,y)=>Math.hypot(p.x-x,p.y-y)
 const meters=d=>d>=1000?(d/1000).toFixed(d<10000?2:1)+' km':Math.round(d)+' m'
 const pinIndex=c=>pins.indexOf(c.id)
 const climate=()=>globalThis.worldClimate?.current?.()||{}
 const root=node('dialog'),hud=node('div')
 root.id='fieldGuide';hud.id='fieldCompass';hud.hidden=true
 root.setAttribute('aria-label','Field guide')
 document.body.append(root);$('hud').append(hud)
 root.innerHTML=`
 <div class="fg-shell">
  <div class="fg-header">
   <div class="fg-emblem"><svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="19" stroke="currentColor" stroke-width="1.5" fill="none"/><path d="M22 0v7M22 37v7M0 22h7M37 22h7" stroke="currentColor" stroke-width="2"/><path d="M32 9L26 26 12 35 18 18Z" fill="currentColor"/><circle cx="22" cy="22" r="3" fill="#113d43"/></svg></div>
   <div class="fg-title"><small class="fg-seen"></small><h2>Field guide</h2></div>
   <div class="fg-where"><strong></strong><span></span></div>
   <button class="fg-exit" aria-label="Close field guide">×</button>
  </div>
  <div class="fg-nav"></div>
  <div class="fg-body">
   <div class="fg-browser">
    <div class="fg-search"><input type="search" aria-label="Search cards" placeholder="Search field guide…" maxlength="80"><small></small></div>
    <div class="fg-kinds" role="group" aria-label="Kinds of animals"></div>
    <div class="fg-grid" role="group" aria-label="Field cards"></div>
   </div>
   <div class="fg-focus"><div class="fg-notes"></div><div class="fg-do"></div></div>
  </div>
  <div class="fg-help"></div>
 </div>`
 const part=c=>root.querySelector('.fg-'+c),grid=part('grid'),notes=part('notes'),actions=part('do'),search=root.querySelector('input')
 function restore(){
  let saved
  try{saved=JSON.parse(storage().getItem(keyName)||'{}')}catch{}
  const valid=a=>Array.isArray(a)?[...new Set(a.filter(v=>typeof v==='string'&&v.length<=96))]:[]
  pins=valid(saved?.pins).slice(0,limit)
  done=new Set(valid(saved?.done))
  seenDefaults.clear()
  for(const id of valid(saved?.seenDefaults))seenDefaults.add(id)
  passed.clear();scans.clear();routes.clear();dirty=true
 }
 function save(){
  try{storage().setItem(keyName,JSON.stringify({pins,done:[...done],seenDefaults:[...seenDefaults]}))}
  catch{notify('Could not save field guide')}
 }
 function register(){
  const content=globalThis.worldContent
  if(registered||!content)return
  registered=true
  const rocks=['Copper','Iron','Quartz'].map((name,type)=>({id:'ore.'+name.toLowerCase(),name,type,kind:'mineral',
   description:'Look for exposed crystals on rough hillsides or the walls of a cave. Each strike of the pickaxe frees one ore. Single ores also turn up on loose rocks in open country.'}))
  const gems=fieldcraft.guideGems().map((g,i)=>({id:'gem.'+g.name.toLowerCase(),name:g.name,type:3+i,kind:'mineral'}))
  const jobs=trail.guideJobs().map(({name,type,description})=>({id:'ranger.'+type,name,type,description,kind:'quest'}))
  content.register({id:'field-notes',name:'Field notes',layer:'core',version:1,records:[...rocks,...gems,...jobs]})
 }
 function people(){
  if(typeof peers==='undefined')return []
  return [...peers.keys()].map(id=>({id:'crew.'+id,player:id,name:callsign(id),kind:'crew',description:'Follow this explorer’s latest reported position on the same world.'}))
 }
 function refresh(){
  register()
  seedArt=garden.seeds().map(s=>s.art)
  const list=k=>globalThis.worldContent?.list(k)||[],jobs=trail.guideJobs(),gems=fieldcraft.guideGems()
  cards=[...list('animal'),...list('plant'),...list('crop'),
   ...(globalThis.marineLife?.cards?.()||[]),
   ...list('quest').map(q=>({...q,job:jobs.find(j=>q.id==='ranger.'+j.type)})),
   ...['Nearest cave','Limestone cave','Lava cave'].map((name,type)=>({id:'cave.'+type,name,type,kind:'cave',
    description:'Follow the compass to the nearer entrance. Carry a torch and look for exposed veins in the walls.'})),
   {id:'find.chest',kind:'chest',name:'Treasure chest',loot:true,description:'Find an unopened chest. Follow the entrance marker, then the tunnel to the treasure.'},
   ...list('mineral').map(c=>({...c,gem:gems.find(g=>c.id==='gem.'+g.name.toLowerCase())})),
   ...(globalThis.gear?.catalog?.()||[]).map(g=>({...g,kind:'gear',id:'equipment.'+g.id,item:g.id,loot:g.source==='chest'&&!g.owned})),
   ...people()]
  const trip=globalThis.marketTrip?.card?.()
  if(trip)cards.unshift(trip)
  dirty=false
 }
 const fold=v=>String(v).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
 // The words a search looks through: names, places, habits and tracks.
 function about(c){
  const life=isAnimal(c)?lifeProfiles[c.type]:null
  return fold([c.name,c.kind,c.kind==='animal'?(c.mystical?'mystical':'real'):'',c.description,c.job?.ranger,c.set,c.biomes?.join(' '),
   ...life?[life.family,reserves[life.area][0],life.habitat,life.tracks,life.response,life.food,life.home,life.form,life.territorial?'territorial':'',
    {night:'nocturnal night',day:'diurnal day',dawn:'crepuscular dawn dusk'}[life.active],globalThis.lore?.words(c.name)]:[]].join(' '))
 }
 const get=id=>cards.find(c=>c.id===id)
 function localFit(card,weather){
  if(!['animal','crop','plant'].includes(card.kind))return 0
  return globalThis.worldClimate?.suitability?.(card,weather)??0
 }
 function landscape(card){
  const el=node('div','fg-land')
  const native=Number.isInteger(card.type)
  if(card.kind==='animal'&&native&&card.type>=0&&card.type<species.length){
   const tile=node('i','portrait'),type=card.type
   tile.style.backgroundPosition=(type%12)*100/11+'% '+Math.floor(type/12)*100/11+'%'
   el.dataset.area=lifeProfiles[type]?.area
   el.append(tile)
  }else if(card.wreck){
   el.dataset.area=9
   const liner=card.wreck==='titanic'
   const top=liner?'<path d="M25 41H93V51H25Z" fill="#fff5cf"/><path d="M31 41L28 26M47 41L44 26M63 41L60 26M79 41L76 26" stroke="#f39e43" stroke-width="8"/><path d="M28 26L27 22M44 26L43 22M60 26L59 22M76 26L75 22" stroke="#21313d" stroke-width="8"/>':'<path d="M18 50V41H42V27H48V14H50V27H55V34H65V40H95V50" fill="#adc6ce"/><path d="M54 39L68 24M78 43L96 31M22 43L6 33" stroke="#405a6b" stroke-width="3"/>'
   el.innerHTML='<svg viewBox="0 0 120 84"><g transform="rotate(-6 60 50)">'+top+'<path fill="#192c38" d="M6 47H94L114 40L101 63H20Z"/><path fill="#c65333" d="M15 57H104L100 64H21Z"/><path stroke="#ffdb85" stroke-dasharray="3,4" d="M23 51H100"/></g></svg>'
  }else if(card.kind==='crop'&&native&&seedArt[card.type]){
   el.innerHTML=seedArt[card.type]
  }else if(card.gem)el.innerHTML=card.gem.art
  else if(card.kind==='mineral'||card.kind==='cave'||card.kind==='plant'){
   // Little cut-paper silhouettes for cards that do not have a rig portrait.
   const tree=card.kind==='plant',t=card.type
   const hue=['#2a7553','#82bc64','#4eac67','#989a34','#5c7651','#a8ba4b','#f17f38','#8ccb4c','#94c649','#5bb86f','#b4d451','#d0bc49','#408c51','#80a34e','#db6b40','#6ea540'][t]||'#94ce54'
   const crown=t===0||t===4?'<path d="M60 4L41 34H48L34 50H43L26 68H94L77 50H86L72 34H79Z"/>':
    t===1?'<path d="M61 74V18M61 52Q40 55 40 40V31M61 42Q81 42 81 28" stroke="currentColor" stroke-width="13" stroke-linecap="round" fill="none"/>':
    [2,7,9].includes(t)?'<path d="M60 28Q27 8 18 40Q29 32 60 28Q33 35 40 57L60 28Q88 29 101 48Q99 18 60 28Q76 0 91 19Q70 -3 60 28Q45 1 29 17Z"/>':
    t>=16?'<path d="M60 76Q7 65 12 36Q53 37 60 76Q28 37 47 15Q66 31 60 76Q67 26 91 25Q96 47 60 76Q87 44 109 53Q98 74 60 76Z"/>':
    '<ellipse cx="60" cy="30" rx="23" ry="24"/><circle cx="40" cy="40" r="18"/><circle cx="78" cy="42" r="19"/><path d="M35 47Q77 52 83 16Q108 53 75 59L45 57Z" fill="#123522" opacity=".23"/>'
   const mineral=['#ed9857','#bacfe7','#74ffe9'][t]||'#ffa679'
   const art=tree?'<path d="M60 73L61 26M60 55L42 35M60 52L77 34" stroke="#855432" stroke-width="8"/><g fill="'+hue+'" color="'+hue+'">'+crown+'</g>':
    card.kind==='cave'?'<path d="M3 72L27 32 54 8 81 24 116 72Z" fill="#77868c"/><path d="M3 72L27 32 54 8 35 48 31 72Z" fill="#aebec0"/><path d="M30 72L40 44 58 31 78 40 90 72Z" fill="#11232f"/><path d="M34 72Q42 53 67 58T90 72Z" fill="'+(t===2?'#ff6c39':'#4c9695')+'"/>':
    '<g fill="'+mineral+'"><path d="M37 70L21 38 31 28 54 49 52 18 65 4 77 19 72 49 94 26 100 46 79 72Z"/><path d="M65 4L77 19 72 49 65 71 64 22 52 18Z" fill="#15334b" opacity=".39"/><path d="M52 18L65 4 64 22 54 49 31 28 44 55Z" fill="white" opacity=".65"/></g>'
   el.innerHTML='<svg viewBox="0 0 120 84"><ellipse cx="60" cy="73" rx="41" ry="6" fill="#041c2e" opacity=".28"/>'+art+'</svg>'
  }else if(card.kind==='quest'&&Number.isInteger(card.job?.animal))return landscape({kind:'animal',type:card.job.animal})
  else if(card.kind==='gear'&&globalThis.gear?.art)el.innerHTML=gear.art(card)
  else el.append(node('b','fg-symbol',card.icon||glyph[card.kind]))
  el.setAttribute('aria-hidden','true')
  return el
 }
 const label=s=>String(s||'').replace(/^./,v=>v.toUpperCase())
 const status=c=>c.shopping?(c.complete?'Delivered':'Active'):c.job?(c.job.ready?'Report back':c.job.active?'Active':c.job.available?'Available':'Later'):
  c.kind==='quest'?(done.has(c.id)?'Completed':'Expedition'):
  c.kind==='gear'?(c.equipped?'Equipped':c.owned?'Owned':label(c.source)):
  c.kind==='animal'&&typeof logged==='function'&&logged(c.type)?'Seen':label(c.kind)
 function detail(){
  const c=rows[index]
  notes.replaceChildren()
  actions.hidden=!c
  if(!c)return
  const portrait=landscape(c),head=node('div','fg-info'),told=c.kind==='animal'&&globalThis.lore?.get(c.name)
  const family=c.kind==='animal'?(c.mystical?'Mystical':c.type===143?'Extinct · speculative':'Real'):status(c)
  head.append(node('small',null,family+'  /  '+(c.job?.ranger||c.set||c.biomes?.[0]||c.pack||'World')),node('h3',null,c.name))
  if(told){const kind=node('p','fg-kind',told.group);if(told.latin)kind.append(' · ',node('i',null,told.latin));head.append(kind)}
  const stats=node('div','fg-stats')
  function stat(name,value){
   if(value==null||value==='')return
   const item=node('div')
   item.append(node('small',null,name),node('strong',null,value))
   stats.append(item)
  }
  const line=(title,value)=>{
   if(!value)return
   const p=node('p')
   if(title)p.append(node('strong',null,title+'  '))
   p.append(document.createTextNode(value))
   head.append(p)
  }
  const life=c.lifeYears
  if(life)stat('Lifespan',life<1?Math.round(life*365)+' days':Number(life.toFixed(1))+' yr')
  stat('Health',c.hp!=null?c.hp+' HP':null)
  stat('Speed',c.speed!=null?c.speed+' m/s':null)
  stat('Armor',c.armor!=null?c.armor+'%':null)
  stat('Dexterity',c.dexterity)
  const animal=c.kind==='animal'&&lifeProfiles[c.type]
  if(animal)stat('Movement',label(c.movement))
  if(animal)stat('Group',animal.lo===animal.hi?animal.lo:animal.lo+'–'+animal.hi)
  if(c.kind==='crop')stat('Harvest',cropList[c.type][1]+' days')
  if(['crop','plant'].includes(c.kind)){
   stat('Light',c.sun!=null?Math.round(c.sun*100)+'%':null)
   stat('Moisture',c.water!=null?Math.round(c.water*100)+'%':null)
   stat('Growth now',Math.round(localFit(c,climate())*100)+'%')
  }
  if(c.temperature)stat('Ideal',c.temperature[1]+'°C')
  if(c.kind==='gear')for(const [k,v] of Object.entries(c.stats||{}))stat(label(k),'+'+v)
  if(c.gem)stat('In pack',c.gem.owned)
  if(stats.children.length)head.append(stats)
  if(!told||c.description!==animal?.habitat)line('',c.description)
  if(told)for(const [k,title] of lore.parts)line(title,told[k])
  if(animal){
   if(!told&&c.description!==animal.habitat)line('Habitat',animal.habitat)
   line('Routine',[label(c.active||animal.active),animal.form,c.food||animal.food,c.response||animal.response,animal.home].join(' · '))
   line('Signs',animal.tracks)
  }
  if(!animal||c.layer!=='core')line('Behavior',c.behavior)
  line('Biomes',c.biomes?.join(' · '))
  line('Needs',c.consumes?.join(', '))
  line('Yields',c.produces?.join(', '))
  if(c.gem)line('Sources',c.gem.sources.map(s=>({rock:'Mine loose rocks',river:'Dig riverbeds',crystal:'Break seams'})[s]).join(' · '))
  if(c.kind==='quest'){
   line('Objective',c.job?.objective||c.objective||'Reach the marked location on foot.')
   if(c.wreck){
    const site=globalThis.ocean?.sites?.[c.wreck]
    if(site)line('Depth',Math.round(-site.z).toLocaleString()+' m')
    const dive=node('button','fg-dive',typeof pad!=='undefined'&&pad.using?pad.legend('RT  ·  Dive to site'):'D  ·  Dive to site')
    dive.onclick=launchDive
    head.append(dive)
   }
   if(globalThis.questFilm&&introduction(c)){
    const show=node('button','fg-dive',typeof pad!=='undefined'&&pad.using?pad.legend('LT  ·  Show me'):'V  ·  Show me')
    show.onclick=watch
    head.append(show)
   }
   if(c.shopping){line('Shopping list',c.list);line('Delivery',c.status)}
   const prize=c.job?globalThis.gear?.next('quest')?.name:cards.find(o=>o.item&&o.item===c.reward)?.name
   line('Reward',c.job?'3 logs · Full health'+(prize?' · '+prize:''):prize)
  }
  if(c.kind==='gear'&&!c.owned){
   const left=cards.filter(o=>o.kind==='gear'&&o.source===c.source&&!o.owned)
   const i=left.indexOf(c)
   line('Source',c.source==='quest'?'Ranger rewards':'Treasure chests')
   if(i>0)line('Queue',i+' earlier reward'+(i>1?'s':'')+' · Next up is '+left[0].name)
  }
  if(c.loot)line('Next chest',globalThis.gear?.next('chest')?.name||'All collected')
  const route=routes.get(c.id)
  if(route)line('Tracking',route.note||route.name)
  notes.append(portrait,head);notes.scrollTop=0
  actions.replaceChildren(...choices(c).map(o=>{
   const b=node('button','fg-act'+(o.main?' fg-main':'')+(o.on?' fg-marked':''))
   b.dataset.do=o.id;b.disabled=!!o.reason;b.title=o.reason||o.tip||''
   b.append(node('span',null,o.name),node('kbd',null,typeof pad!=='undefined'&&pad.using?pad.legend(o.pad):o.key))
   b.onclick=o.run
   return b
  }))
  const why=choices(c).find(o=>o.main&&o.reason)
  if(why)actions.append(node('small','fg-why',why.reason))
 }
 // Everything a card can do, first the one that Enter and A choose. Each runs
 // the same function as the rest of the game, so its rules stay in one place.
 function choices(c){
  const pinned=pinIndex(c)>=0
  const track={id:'track',pad:'Y',key:'T',on:pinned,run:pin,
   reason:!pinned&&(c.owned?'Already yours':c.complete||done.has(c.id)?'Completed':pins.length>=limit?'Unpin a card first':''),
   name:pinned?'★  Stop tracking':'⚑  Track '+(c.job&&!c.job.active?c.job.ranger:'on compass')}
  if(!isAnimal(c))return [{...track,main:true,pad:'A',key:'Enter'}]
  const t=c.type,here=s.body===(globalThis.groundId||0)
  const foot=!s.walk||!here||s.trip||s.climb?'Explore Earth on foot first':''
  const act=run=>()=>{close();run()}
  return [
   {id:'spawn',main:true,pad:'A',key:'Enter',name:'Place one here',tip:'Stays 3 minutes. Adopt it to keep it.',reason:foot,run:act(()=>spawnLife.place(t))},
   {id:'adopt',pad:'X',key:'F',name:'Adopt',tip:'It follows you',reason:foot,run:act(()=>companions.adopt(t))},
   track,
   {id:'visit',pad:'RT',key:'R',name:'Go to its home',tip:'Travel to '+reserves[lifeProfiles[t].area][0],reason:s.homing||s.trip?'Finish the current flight first':'',run:act(()=>wildlifeTrail.track(t))},
   {id:'egg',pad:'LT',key:'E',name:'Take its egg',tip:'Aim and use it to hatch one, as often as you like',reason:foot,run:act(()=>trail.select(11,t))}
  ]
 }
 const isAnimal=c=>c?.kind==='animal'&&Number.isInteger(c.type)&&!!species[c.type]&&!!lifeProfiles[c.type]
 function perform(id){
  const c=rows[index],o=c&&choices(c).find(o=>id?o.id===id:o.main)
  if(!o)return
  if(o.reason)notify(o.reason);else o.run()
 }
 function select(next){
  if(!rows.length)return
  grid.children[index]?.removeAttribute('aria-current')
  index=(next+rows.length)%rows.length
  const card=grid.children[index]
  card.setAttribute('aria-current','true')
  card.scrollIntoView({block:'nearest',inline:'nearest'})
  detail()
 }
 function render(preserve=false){
  const last=preserve&&rows[index]?.id,query=fold(search.value.trim())
  const weather=climate(),bio=['animal','plant','crop']
  const tabs=part('nav')
  tabs.replaceChildren()
  types.forEach((title,i)=>{
   const b=node('button',null,title+(i===7?' '+pins.length:''))
   b.onclick=()=>tab(i);b.setAttribute('aria-pressed',String(i===page))
   tabs.append(b)
  })
  tabs.children[page].scrollIntoView({block:'nearest',inline:'nearest'})
  const wild=page===1&&!query
  part('kinds').hidden=!wild
  if(wild&&!part('kinds').children.length)for(const name of [...groups,'Not seen yet']){
   const b=node('button',null,name)
   b.onclick=()=>{family_=name;render()}
   part('kinds').append(b)
  }
  for(const b of part('kinds').children)b.setAttribute('aria-pressed',String(b.textContent===family_))
  const known=cards.filter(isAnimal)
  part('seen').textContent=known.filter(c=>logged(c.type)).length+' OF '+known.length+' ANIMALS SEEN'
  let source=cards
  if(!query){
   if(page===0){
    const fit=c=>{
     if(c.kind!=='animal'){
      const possible=!weather.barren&&!weather.ice&&!weather.submerged&&weather.temperature>c.temperature?.[0]&&weather.temperature<c.temperature?.[2]
      return possible&&c.biomes?.includes(weather.biome) ? .32+.68*localFit(c,weather) : localFit(c,weather)
     }
     if(weather.barren&&!globalThis.groundId)return 0
     const native=lifeProfiles[c.type],reserve=native&&reserves[native.area]?.[0]===weather.region
     const biome=c.biomes?.some(b=>b.toLowerCase()===weather.biome?.toLowerCase())
     return (reserve ? .65 : biome ? .45 : 0)+localFit(c,weather)*.35
    }
    const matches=cards.filter(c=>bio.includes(c.kind)).map(c=>({c,score:fit(c)})).filter(r=>r.score>.28).sort((a,b)=>b.score-a.score)
    const animals=matches.filter(r=>r.c.kind==='animal'),plants=matches.filter(r=>r.c.kind!=='animal')
    source=[]
    for(let i=0;i<Math.max(animals.length,plants.length);i++){
     if(animals[i])source.push(animals[i].c)
     if(plants[i])source.push(plants[i].c)
    }
   }else if(page===7)source=pins.map(id=>get(id)||{kind:'crew',id,name:'Unavailable'})
   else source=cards.filter(c=>[[],['animal'],['plant','crop'],['quest'],['mineral','cave','chest'],['gear'],['crew']][page].includes(c.kind))
   if(wild&&family_!=='All')source=source.filter(c=>isAnimal(c)&&(family_==='Not seen yet'?!logged(c.type):family(c.type)===family_))
  }
  const words=query.split(/\s+/)
  rows=source.filter(c=>!query||words.every(w=>about(c).includes(w)))
  // A card whose own name fits comes before one that only mentions the word.
  if(query)rows.sort((a,b)=>fold(b.name).includes(query)-fold(a.name).includes(query))
  grid.replaceChildren()
  part('search').lastChild.textContent=rows.length+' '+(rows.length===1?'card':'cards')
  for(const [i,c] of rows.entries()){
   const b=node('button','fg-tile')
   b.append(landscape(c),node('strong',null,c.name))
   const p=pinIndex(c)
   if(p>=0){
    const star=node('span','fg-star','★');star.style.color=colors[p];b.append(star)
   }
   if(c.kind==='quest')b.append(node('small',null,status(c)))
   if(c.kind==='animal')b.append(node('small',null,c.mystical?'Mystical':isAnimal(c)&&logged(c.type)?'✓ Seen':isAnimal(c)?'Not seen yet':'Real'))
   b.onclick=()=>select(i)
   grid.append(b)
  }
  if(!rows.length)grid.append(node('p','fg-empty',query?'No matches. Try a name or biome.':page===6?'Join a co-op world to track other explorers.':page===7?'Flag a card to follow it on the compass.':'No close matches in these conditions. Browse the other tabs.'))
  index=Math.max(0,rows.findIndex(c=>c.id===last))
  if(rows.length)select(index)
  else detail()
  part('help').textContent=(typeof pad!=='undefined'&&pad.using?pad.legend('LB / RB  Tabs   ·   D-pad  Browse   ·   L3  Search   ·   R3  Kinds   ·   View  Wildlife log   ·   B  Close'):'[ ]  Tabs     ·     Arrows  Browse     ·     /  Search     ·     G  Kinds     ·     L  Wildlife log     ·     Q  Close')+'     ·     '+pins.length+' / '+limit+' pinned'
 }
 function tab(i){page=(i+types.length)%types.length;search.value='';search.blur();render()}
 function pin(){
  const card=rows[index]
  if(!card||choices(card).find(o=>o.id==='track').reason)return
  const i=pinIndex(card)
  if(i>=0){globalThis.questFilm?.cancel(card.id);pins.splice(i,1);scans.delete(card.id);routes.delete(card.id)}
  else{pins.push(card.id);if(!card.job||card.job.active)globalThis.questFilm?.play(introduction(card))}
  save();stamp=0;render(true)
 }
 // The film for a quest card, whether it is being tracked or replayed.
 function introduction(card){
  if(card?.kind!=='quest'||card.complete||done.has(card.id))return null
  if(card.job)return card.job.ready?null:trail.preview(card.job.type)
  if(card.shopping)return globalThis.marketTrip?.introduction()
  const quest={id:card.id,name:card.name,goal:card.description||card.objective}
  if(!card.wreck)return {...quest,target:{kind:'place',x:card.x,y:card.y,radius:card.id==='trails.zoo'?42:card.radius||6}}
  const site=globalThis.ocean?.sites?.[card.wreck],p=globalThis.marineLife?.course(card,0,0,0)
  if(!p)return null
  const dx=site.x-p.x,dy=site.y-p.y,d=Math.hypot(dx,dy)||1
  return {...quest,goal:card.objective,target:{kind:'wreck',x:p.x,y:p.y,z:p.z,yaw:site.yaw,behind:[dx/d,dy/d],name:'Survey point'}}
 }
 function watch(){
  const film=introduction(rows[index])
  if(!film||!globalThis.questFilm?.play({...film,tag:'Quest'},true))return
  close()
 }
 function launchDive(){
  const card=rows[index]
  if(!card?.wreck||!globalThis.submarine)return
  close()
  if(!submarine.diveTo(card.wreck))return
  if(!done.has(card.id)&&pinIndex(card)<0&&pins.length<limit){pins.push(card.id);save()}
  stamp=0
 }
 function move(code){
  const cols=Math.max(1,getComputedStyle(grid).gridTemplateColumns.split(' ').length)
  if(code==='ArrowDown'){const next=index-index%cols+cols;select(next<rows.length?next:0)}
  if(code==='ArrowUp')select(index-cols)
  if(code==='ArrowRight')select(index+1)
  if(code==='ArrowLeft')select(index-1)
 }
 function key(e){
  const k=e.code
  if(k==='Escape'||(k==='F1'||k==='KeyQ'||k==='Backquote')&&e.target!==search){if(!e.repeat)close()}
  else if(e.target===search&&!['ArrowDown','Enter'].includes(k)){e.stopPropagation();return}
  else if(k==='Enter'&&e.target===search){search.blur();select(index)}
  else if(k.startsWith('Arrow')){search.blur();move(k)}
  else if(k==='BracketLeft'||k==='BracketRight'||k==='Tab')tab(page+(k==='BracketLeft'||e.shiftKey?-1:1))
  else if({KeyF:1,KeyT:1,KeyR:1,KeyE:1}[k]){if(!e.repeat)perform({KeyF:'adopt',KeyT:'track',KeyR:'visit',KeyE:'egg'}[k])}
  else if(k==='KeyG')nextKind()
  else if(k==='KeyL'&&!e.repeat)census()
  else if(k==='KeyD'&&!e.repeat)launchDive()
  else if(k==='KeyV'&&!e.repeat)watch()
  else if(k==='Slash')search.focus()
  else if(k==='PageDown'||k==='PageUp')notes.scrollBy(0,k==='PageDown'?150:-150)
  else if((k==='Enter'||k==='Space')&&!e.repeat)perform()
  e.preventDefault();e.stopPropagation()
 }
 function gamepad(g){
  if(!g)return
  const b=g.buttons.map(x=>x.pressed),edge=i=>b[i]&&!padButtons[i]
  if(!padButtons){padButtons=b;return}
  const [x=0,y=0,,r=0]=g.axes||[],now=performance.now()
  const d=b[12]||y<-.5?'ArrowUp':b[13]||y>.5?'ArrowDown':b[14]||x<-.5?'ArrowLeft':b[15]||x>.5?'ArrowRight':''
  if(edge(1)||edge(9))close()
  else if(edge(10)&&typeof padText!=='undefined')padText.open(search)
  else if(edge(0))perform()
  else if(edge(3))perform('track')
  else if(edge(2))perform('adopt')
  else if(edge(8))census()
  else if(edge(11))nextKind()
  else if(edge(7))isAnimal(rows[index])?perform('visit'):launchDive()
  else if(edge(6))isAnimal(rows[index])?perform('egg'):watch()
  else if(edge(4)||edge(5))tab(page+(edge(4)?-1:1))
  else if(d&&(d!==held||now>repeat)){move(d);repeat=now+(held===d?120:310)}
  if(Math.abs(r)>.28)notes.scrollBy(0,r*11)
  held=d;padButtons=b
 }
 function nextKind(){
  if(page!==1||search.value){page=1;search.value=''}
  else{const all=[...part('kinds').children].map(b=>b.textContent);family_=all[(all.indexOf(family_)+1)%all.length]}
  render()
 }
 function census(){close();wildlifeClock.report()}
 // The one book of everything alive or worth finding. `kind` picks the tab and
 // `type` the animal to start on. Without them it opens where it was left.
 function open(kind,type){
  if(root.open)return
  if(kind==='quest')page=3
  if(kind==='animals')page=1
  if(type!=null)family_='All'
  if(!paused)menu(true)
  $('menu').close()
  if(typeof panel!=='undefined'&&panel)openPanel('')
  refresh();enterDefaults()
  if(globalThis.lore&&!lore.get(species[0]))lore.load().then(()=>{if(root.open&&lore.get(species[0]))render(true)})
  const w=climate(),where=part('where'),place=globalThis.marketPlace?.name(w.x,w.y)
  where.firstChild.textContent=[place||w.region,w.biome,Number.isFinite(w.temperature)?Math.round(w.temperature)+'°C':''].filter(Boolean).join(' · ')
  where.lastChild.textContent=[w.weekday,w.date,w.time,w.season].filter(Boolean).join(' · ')
  padButtons=null;held='';search.value=''
  root.showModal();render(kind!=='quest')
  if(type!=null){const i=rows.findIndex(c=>c.kind==='animal'&&c.type===type);if(i>=0)select(i)}
 }
 function close(){if(root.open){root.close();menu(false)}}
 part('exit').onclick=close
 root.oncancel=e=>{e.preventDefault();close()}
 search.oninput=()=>render()
 const seenDefaults=new Set(),passed=new Set()
 function enterDefaults(){
  for(const q of cards){
   if(q.kind!=='quest'||q.default!==true||seenDefaults.has(q.id)||done.has(q.id))continue
   seenDefaults.add(q.id)
   if(!pins.includes(q.id)&&pins.length<limit)pins.push(q.id)
   save()
  }
 }
 function near(list,x,y){
  let best,d=Infinity
  for(const p of list){
   const r=dist(p,x,y)
   if(r<d){best=p;d=r}
  }
  return best
 }
 function route(card,x,y,inside,m,live,jobs){
  const id=card.id,kind=card.kind
  if(kind==='crew'){
   const peer=peers.get(card.player)
   if(!peer||peer.a[0]!==s.body||peer.a[11]>=0)return
   const [u,v]=crewVector(s,peer)
   return {x:x+u,y:y+v}
  }
  if(card.wreck){
   const target=globalThis.marineLife?.destination(card,x,y)
   if(target&&target.d<=18&&(s.rover?.sub||s.swim)&&!done.has(id)){
    const prize=globalThis.gear?.reward?.('quest',id)
    done.add(id);pins=pins.filter(p=>p!==id);save()
    notify('Wreck surveyed · '+card.name+(prize?' · '+prize.name:''))
   }
   return target
  }
  if(card.shopping)return globalThis.marketTrip?.destination()
  if(kind==='quest'&&card.job){
   const job=jobs.find(j=>j.type===card.job.type)
   const p=job?.destination()
   return p&&{x:p.x,y:p.y,name:job.active&&!job.ready?p.name:job.ranger}
  }
  if(kind==='quest'){
   const {entrance}=card
   if(Number.isFinite(entrance?.x)&&Number.isFinite(entrance.y)&&!passed.has(id)){
    if(dist(entrance,x,y)>10)return {...entrance,name:'Entrance'}
    if(s.walk)passed.add(id)
   }
   if(s.walk&&dist(card,x,y)<=(card.radius||5)&&!s.gliding&&!s.falling&&!s.jump&&!done.has(id)){
    const prize=typeof card.reward==='string'&&globalThis.gear?.grant(card.reward)
    done.add(id);pins=pins.filter(p=>p!==id);save()
    notify('Quest complete · '+card.name+(prize?' · '+prize.name:''))
   }
   return card
  }
  if(kind==='gear'&&!card.loot){
   if(card.owned)return
   const task=jobs.find(j=>j.active)||jobs.find(j=>j.available)
   const p=task?.destination()
   return p&&{x:p.x,y:p.y,name:task.active?'Quest reward':task.ranger}
  }
  if(kind==='animal'){
   const deep=globalThis.marineLife?.destination(card,x,y)
   if(deep)return deep
   const o=near(live.filter(p=>!p.kind&&!p.ref&&p.type===card.type),x,y)
   if(o)return {x:o.x,y:o.y}
  }
  if(kind==='crop')return near(garden.beds().filter(c=>c.type===card.type&&!c.picked&&c.issue!==5),x,y)
  if(card.loot){
   const chest=inside&&globalThis.gear?.chests(x,y)?.[0]
   if(chest){
    // Aim down the tunnel, not through the rock on the inside of a bend.
    const row=y+Math.sign(chest.y-y)*Math.min(9,Math.abs(chest.y-y))
    return dist(chest,x,y)<12?chest:{x:m.tubePath(x,row,0),y:row,d:dist(chest,x,y),name:'Chest'}
   }
  }
  const result=scans.get(id)?.point
  if(result&&card.loot)return {...result,name:'Cave entrance'}
  if(result&&kind==='animal')return {...result,name:card.name+' range'}
  return result
 }
 function survey(m,list,x,y,inside,now){
  if(!m?.guideScan||!list.length)return
  const until=performance.now()+.65
  let active=0
  for(let n=0;n<list.length*4&&performance.now()<=until;n++){
   const c=list[turn++%list.length]
   if(!['animal','mineral','plant','cave','tree','bush','rock'].includes(c.kind)&&!c.loot)continue
   if(c.loot&&(!globalThis.gear?.next('chest')||inside&&gear.chests(x,y).length))continue
   let task=scans.get(c.id)
   const far=task&&dist(task,x,y),age=now-(task?.at||0)
   const travel=c.loot||c.kind==='cave'?500:c.kind==='animal'?70:20
   if(!task||inside!==task.inside||far>travel*4||(task.done&&(far>travel||age>(task.point?.d<60?1300:15000)))){
    task=fieldSurvey(m,c,x,y,inside);task.at=now
    scans.set(c.id,task)
   }
   if(!task.done){task.batch();active++}
   if(!active&&n>=list.length-1)break
  }
 }
 const underground=(m,x,y)=>!!m.tube(x,y)&&s.walk&&Number.isFinite(s.feet)&&(Math.abs(s.feet-m.tubeBed(x,y))<4||alpine.belowRock(s))
 // The same search for anybody else who needs the nearest of something. Ask
 // again every so often: it goes on a little each time. `list` is cards of
 // {id, kind, type}, and the answer has a search by id, {point, done}.
 function seek(list){
  const m=alpine.hydro(),[x,y]=alpine.local(s)
  if(m)survey(m,list,x,y,underground(m,x,y),performance.now())
  return scans
 }
 const strip=node('div','fg-bearing'),rail=node('div','fg-rail'),legend=node('div','fg-legend')
 for(const title of ['N','NE','E','SE','S','SW','W','NW'])strip.append(node('i',null,title))
 hud.append(strip,rail,legend)
 let blips=[],flags=new Map()
 // What the player and their friends have marked, as points on the same strip.
 function drawMarkers(list,yaw){
  for(const [id,b] of flags)if(!list.some(m=>m.id===id)){b.remove();flags.delete(id)}
  const shown=[]
  for(const m of list){
   let b=flags.get(m.id)
   if(!b){b=node('b','fg-marker');b.append(node('i',null,'◆'),node('small'));strip.append(b);flags.set(m.id,b)}
   b.style.color=m.color;b.style.left=ratio(m.turn-yaw)+'%'
   // Where two lie the same way, only the first says how far.
   const at=ratio(m.turn-yaw),far=shown.some(n=>Math.abs(n-at)<10)?'':m.far
   if(far)shown.push(at)
   if(b.lastChild.textContent!==far)b.lastChild.textContent=far
  }
 }
 const ratio=r=>(r/(2*Math.PI)+.5+100)%1*100
 function drawRoutes(list,x,y,yaw){
  const signature=list.map(c=>c.id).join('/')
  if(signature!==hud.dataset.key){
   hud.dataset.key=signature;rail.replaceChildren();legend.replaceChildren()
   blips=list.map(c=>{
    const mark=node('b',null,glyph[c.kind]),chip=node('div'),arrow=node('i',null,'↑'),text=node('span')
    const color=colors[pinIndex(c)]
    mark.style.color=chip.style.color=color
    chip.append(arrow,text);legend.append(chip);rail.append(mark)
    return {mark,chip,arrow,text}
   })
  }
  for(let i=0;i<8;i++)strip.children[i].style.left=ratio(i*Math.PI/4-yaw)+'%'
  list.forEach((card,i)=>{
   const {mark,arrow,text}=blips[i],p=routes.get(card.id)
   mark.hidden=arrow.hidden=!p
   if(!p){
    const note=card.kind==='crop'?'No planted bed':card.loot&&!globalThis.gear?.next('chest')?'Collected':scans.get(card.id)?.done?'No nearby site':card.kind==='crew'?'Away':'Searching'
    text.textContent=card.name+' · '+note
    return
   }
   const turn=Math.atan2(p.x-x,p.y-y)-yaw
   mark.style.left=ratio(turn)+'%'
   arrow.style.transform='rotate('+turn+'rad)'
   const vertical=Number.isFinite(p.delta)&&Math.abs(p.delta)>6&&p.d<3000?' · '+(p.delta>0?'↑':'↓')+meters(Math.abs(p.delta)):''
   text.textContent=(p.name||card.name)+' · '+meters(p.source==null&&p.d!=null?p.d:dist(p,x,y))+vertical
  })
 }
 function completeTrip(){
  pins=pins.filter(id=>id!=='quest.shopping')
  dirty=true;save()
 }
 function frame(p){
  globalThis.marketTrip?.frame?.(p)
  globalThis.marineLife?.frame?.(p)
  if(dirty){refresh();enterDefaults()}
  const marks=globalThis.waymarks?.ticks()||[]
  const show=(pins.length||marks.length&&s.walk)&&!paused&&!hidden&&!panel&&!p?.mirror&&!s.trip&&s.body===(globalThis.groundId||0)&&(s.walk||s.h<10000)
  hud.hidden=!show
  if(!show)return
  const m=alpine.hydro()
  if(!m)return
  const now=performance.now(),[x,y]=alpine.local(s)
  const list=pins.map(get).filter(Boolean)
  if(!list.length&&!marks.length){hud.hidden=true;return}
  drawMarkers(marks,p?.yaw??s.yaw)
  const inside=underground(m,x,y)
  if(list.length)survey(m,list,x,y,inside,now)
  if(!stamp||now-stamp>=150){
   stamp=now
   const live=list.some(c=>c.kind==='animal')?trail.nearby():[]
   const jobs=list.some(c=>c.kind==='quest'||c.kind==='gear')?trail.guideJobs():[]
   for(const card of list)routes.set(card.id,route(card,x,y,inside,m,live,jobs))
  }
  drawRoutes(list,x,y,p?.yaw??s.yaw)
 }
 restore()
 globalThis.addEventListener('contentchange',()=>{dirty=true;scans.clear();routes.clear();if(root.open){refresh();render(true)}})
 return {open,close,key,pad:gamepad,frame,restore,seek,completeTrip,get active(){return root.open},get pins(){return [...pins]}}
})()
