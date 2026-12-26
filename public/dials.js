// The gameplay panels as dials. Every choice runs the same function as its
// button in the drawer, which stays one press away as the list view.
globalThis.panelDial=(()=>{
 const el=(name,cls)=>{const e=document.createElement(name);if(cls)e.className=cls;return e}
 // The wheel's pictures. Its plain line icons take the color of the badge.
 const wheelArt=action=>()=>{
  const art=document.querySelector(':is(#padWheel,#dialArt) [data-action="'+action+'"] svg')
  if(art.classList.contains('art'))return art
  const line=art.cloneNode(true)
  line.classList.add('siteArt');return line
 }
 const line=d=>'<svg class="siteArt" viewBox="0 0 24 24"><path d="'+d+'"/></svg>',plus=line('M12 5v14M5 12h14'),cross=line('M6 6l12 12M18 6 6 18')
 const photo=name=>()=>{const i=el('i');i.style.background='var(--art-'+name+') center/cover';return i}
 const busy=()=>s.homing||s.trip?'Finish the current flight first':''
 const range=(x,y)=>{
  if(s.body!==0)return 'On Earth'
  const d=surfaceDelta(s,HOME_LAT+y/R,HOME_LON+x/(R*Math.cos(HOME_LAT)))[2]
  return d<8?'You are here':d>=1000?(d/1000).toFixed(1)+' km away':Math.round(d)+' m away'
 }
 // Compute an inner ring only when the dial asks for it.
 const lazy=(option,make)=>{
  let ring
  return Object.defineProperty(option,'children',{enumerable:true,get:()=>ring??=make()})
 }

 // --- Earth -------------------------------------------------------------
 const wild=[
  ['land','Serene view','The best of ten views'],['forest','Forest'],['mountain','Mountain'],['desert','Desert'],['coast','Coast'],
  ['lake','Lakeshore'],['river','Riverbank'],['cave','Cave'],['cavern','Great cavern'],['lava','Lava tube']
 ]
 const wildRing=()=>wild.map(([kind,name,note])=>({
  name,art:wheelArt(kind),disabled:!!busy(),
  note:busy()||(kind==='river'?riverStyle()+' · Somewhere new':note||'Somewhere new each time'),
  run:ui=>exploreEarth($('scout').querySelector('[data-explore="'+kind+'"]'),ui),cancel:stopExploring
 }))
 function placesRing(){
  return [9,3,1,2,5,8,6,7,4,0].map(i=>{
   const [name,about,x,y,,,group]=reserves[i]
   const view=el('img');view.alt='';view.src='reserve'+i+'.webp?v='+(i?18:90)
   return {name,art:view,disabled:!!busy(),
    note:busy()||about+' · '+range(x,y)+' · '+group.filter(logged).length+' of '+group.length+' animals seen',
    choose:()=>visitReserve(i)}
  })
 }
 // The five little towns share one crossroads. A world without them says so.
 function cornersRing(){
  const about={butterfield:'Sunny suburb',northpark:'Snowy mountain town',chowder:'Harbor town',mesa:'Desert of fighters'}
  const trip=(id,name,note)=>({name,note:busy()||note,art:photo('towns'),disabled:!!busy(),choose:()=>civic.visit(id)})
  const there=globalThis.townland?.places||[]
  return [trip('corners','Critterton','Colorful pets · Middle of the crossroads'),
   ...there.filter(p=>p.id!=='corners').map(p=>trip(p.id,p.name,about[p.id]||p.place))]
 }
 function townsRing(){
  const trip=(id,name,note,art)=>({name,note:busy()||note,art,disabled:!!busy(),choose:()=>civic.visit(id)})
  return [
   trip('wildpark','Wildhaven Zoo','137 habitats · Main gate',photo('park')),
   trip('city','Juniper City','2.4 km of streets, towers and shops',photo('city')),
   trip('farms','Terrace Farms','Rice terraces and herds',photo('farms')),
   ...globalThis.tamarack?.places?.length?[trip('hollow','Tamarack Hollow','Bell founders in the autumn hills',photo('hollow'))]:[],
   lazy({name:'Saturday Corners',note:'Five little cartoon towns',art:photo('towns')},cornersRing),
   trip('bikini','Bikini Atoll','The 1946 fleet and its atomic test',photo('bikini')),
   {name:'Pinecrest Zoo',note:busy()||'Visit the alligator habitat',art:photo('zoo'),disabled:!!busy(),choose:()=>$('goZoo').click()},
   lazy({name:'Pinecrest residents',note:'56 homes · Watch, visit or release',icon:'paw'},()=>homesRing(null))
  ]
 }
 function portrait(type){
  const icon=el('i','portrait')
  icon.style.backgroundPosition=(type%12)*100/11+'% '+Math.floor(type/12)*100/11+'%'
  return icon
 }
 function animalsRing(go){
  const pen=p=>go?{...go(p),art:portrait(p.type)}:({name:species[p.type],art:portrait(p.type),disabled:!!busy(),
   note:busy()||p.code+' · '+civic.zones[p.zone],choose:()=>civic.visit(p)})
  const pens=civic.byType.filter(civic.standing)
  const ring=civic.zones.map((name,zone)=>{
   const group=pens.filter(p=>p.zone===zone)
   return {name,note:group.length+(group.length===1?' animal':' animals'),children:dialPages(group.map(pen),'animals'),art:group[0]&&portrait(group[0].type)}
  }).filter(o=>o.children.length)
  const here=s.body===0&&civic.nearby(...alpine.local(s))
  if(go)return ring
  if(here)ring.unshift({...pen(here),name:species[here.type],note:'You are here · '+lifeProfiles[here.type].habitat})
  ring.push({name:'Search by name',icon:'book',note:'Animal, area or pen',choose:()=>civic.search()})
  return ring
 }

 // --- Planets -----------------------------------------------------------
 function planet(id){
  const reason=driveBlocked(id),fly={name:titleOf(id),art:glyph(id),disabled:!!reason,
   readState:()=>s.body===id?'Here':null,
   note:reason?describe(id)+' · '+reason:describe(id)+' · '+driveLabel(id).replace('to '+titleOf(id)+'  ·  ','· '),
   choose:()=>{choose(id);launchDrive(id)}}
  if(id!==1)return fly
  lunarSky.offer(1)
  const look=$('findMoon')
  if(look.hidden)return fly
  return {name:fly.name,art:glyph(1),note:describe(1),children:[
   {...fly,name:'Fly to the Moon'},
   {name:look.textContent,art:glyph(1),disabled:look.disabled,note:'From where you stand',choose:()=>look.click()}
  ]}
 }
 function planetsRing(){
  const groups=new Map()
  for(const id of atlasDestinations()){
   const star=starOf(id)
   if(!groups.has(star))groups.set(star,[])
   groups.get(star).push(id)
  }
  const all=[...groups.values()].flat()
  if(all.length<=12)return all.map(planet)
  return Array.from(groups,([star,ids])=>ids.length===1?planet(ids[0]):{
   name:star===9?'Our solar system':titleOf(star)+' system',art:glyph(star),note:ids.length+' places',
   at:Math.max(0,ids.indexOf(selectedBody)),children:ids.map(planet)
  })
 }
 // Where the selected star or planet sits, as positions from the outer ring.
 function planetPath(){
  const ring=planetsRing(),name=titleOf(selectedBody)
  const group=ring.findIndex(o=>o.children?.some(c=>c.name===name))
  return group<0?{at:Math.max(0,ring.findIndex(o=>o.name===name)),path:[]}:{at:group,path:[group]}
 }

 // --- Travel ------------------------------------------------------------
 const order=['explore','places','towns','planets','map','animals']
 function travel(section,item,toggle='KeyU'){
  const {at,path}=section==='planets'?planetPath():{at:item||0,path:[]}
  const inner=(key,option,make)=>lazy({...option,at:key===section?at:0},make)
  const items=[
   inner('explore',{name:'Wild Earth',art:wheelArt('forest'),note:'Forests, coasts, caves and views'},wildRing),
   inner('places',{name:'Places',art:wheelArt('mountain'),note:'Ten landmarks'},placesRing),
   inner('towns',{name:'Towns & zoos',art:wheelArt('city'),note:'City, farms, zoos and Bikini'},townsRing),
   inner('planets',{name:'Planets',art:wheelArt('atlas'),note:'Planets, moons and stars'},planetsRing),
   {name:'Map',art:wheelArt('map'),note:'Pick any spot on Earth',choose:()=>openPanel('chartPanel')},
   civic.mapped?inner('animals',{name:'Zoo animals',art:wheelArt('animals'),note:'137 pens at Wildhaven'},()=>animalsRing()):
    {name:'Zoo animals',art:wheelArt('animals'),note:'Loading the zoo',disabled:true},
   ...onGround()?[{name:'Take me to',art:wheelArt('takeMe'),note:'Ride there and look around',choose:()=>tripGuide.open()}]:!s.walk&&!shipTrips.refusal()?[{name:'Fly me to',art:wheelArt('takeMe'),note:'The ship flies itself while you look around',choose:()=>tripGuide.open()}]:[],
   ...s.walk?[]:[{name:'Go home',art:wheelArt('base'),note:busy()||'Fly back to Pinecrest',disabled:!!busy(),choose:()=>handlers.FlyHome()},
    {name:'Chase sunset',art:wheelArt('sunset'),note:busy()||'Fly along with the evening',disabled:!!busy(),choose:()=>handlers.F4()}]
  ]
  // The places above are the Earth's. A built world has none of them yet.
  if(globalThis.builtWorld)for(let i=items.length;i--;)if(['Wild Earth','Places','Towns & zoos','Zoo animals','Take me to','Fly me to','Go home'].includes(items[i].name))items.splice(i,1)
  const start=globalThis.builtWorld?-1:order.indexOf(section)
  itemDial.show({title:'Travel',detail:'From '+titleOf(s.body),items,toggle,
   path:start<0?[]:[start,...path],exit(){},
   list:()=>openPanel(section==='planets'?'atlas':'reserves',true)})
 }
 // A ring that asks before something that cannot be taken back.
 const ask=(option,yes,run,stay='Keep things as they are')=>({...option,at:1,examples:[],children:[
  {name:yes,icon:option.icon,art:option.art,note:'This cannot be undone',choose:run},
  {name:'Back',icon:'home',note:stay,cycleValue(){$('dialBack').click()}}
 ]})
 const onGround=()=>s.walk&&s.body===(globalThis.groundId||0)

 // --- Pets --------------------------------------------------------------
 const band=hex=>'<svg viewBox="0 0 48 48"><path d="M7 8Q21 21 41 8v11Q26 32 7 19Z" fill="'+hex+'"/><circle cx="24" cy="29" r="10" fill="#ffd784"/></svg>'
 function petStatus(r){
  if(s.riding?.animal===r)return 'Riding'
  if(r.yard)return 'Animal pen'
  if(r.journey)return 'Walking to '+park.number(r.journey.house)
  return r.house!=null?'Pinecrest Zoo · Home '+park.number(r.house):(r.name===species[r.type]?'':species[r.type]+' · ')+'With you'
 }
 function petRing(r){
  const own=run=>()=>{
   const i=companions.pets.indexOf(r)
   if(i<0)return
   companions.select(i);run()
  }
  own(()=>{})()
  const press=(id,icon)=>$(id).hidden?[]:[{name:$(id).textContent,icon,choose:own(()=>$(id).click())}]
  return [
   ...press('ridePet','paw'),
   ...$('petSnack').hidden?[]:[{name:$('petSnack').textContent,art:snack($('petSnack').dataset.food),note:'20 seconds',choose:own(()=>$('petSnack').click())}],
   ...press('watchPet','eye'),...press('bringPet','crew'),...press('housePet','home'),
   {name:'Collar',art:()=>band(companions.colors[r.color][1]),get note(){return companions.colors[r.color][0]},examples:[],at:r.color,
    children:companions.colors.map(([name,hex],i)=>({name,art:band(hex),readState:()=>r.color===i?'Worn':null,
     cycleValue:own(()=>$('bands').children[i].click())}))},
   {name:'Name',icon:'keys',note:'Type or pick a name',choose:own(()=>{
    openPanel('bonds',true)
    if($('petExtras').hidden)$('petMore').click()
   })},
   ...$('petRelease').hidden?[]:[ask({name:'Release',icon:'tree',note:'Back to the wild'},'Release '+r.name,own(()=>$('petRelease').click()),'Keep '+r.name)]
  ]
 }
 const snack=food=>()=>{const i=el('i');i.dataset.food=food;return i}
 const pet=r=>lazy({name:r.name,pet:r,art:portrait(r.type),note:petStatus(r),examples:[]},()=>petRing(r))
 function snacksRing(){
  return Array.from($('petTreats').children,b=>({name:b.textContent,disabled:!onGround(),
   ...b.dataset.food?{art:snack(b.dataset.food)}:{art:cross},
   note:onGround()?b.dataset.food?'Hold it out for 20 seconds':'Stop offering':'Stand on Earth first',choose:()=>b.click()}))
 }
 function herdRing(){
  // Each button updates the hidden list, which knows every herd rule.
  const press=(id,name,icon,on,note)=>({name,icon,art:icon?undefined:cross,note,readState:()=>on()?'On':null,cycleValue:()=>$(id).click()})
  companions.menu()
  const mine=companions.pets[companions.selected]
  return [
   ...herd.sizes.map(n=>press('herd'+n,n?n+' animals':'Off',n?'crew':'',()=>herd.count===n,n?'Follow you':'No herd')),
   {...press('herdMixed','Mixed wildlife','paw',()=>herd.kind<0),short:'Mixed'},
   ...mine?[{...press('herdMatch','All '+species[mine.type],'',()=>herd.kind===mine.type,'Like '+mine.name),art:portrait(mine.type)}]:[],
   ...$('takeHerd').hidden?[]:[{name:'Bring herd',icon:'home',note:'From the zoo',choose:()=>$('takeHerd').click()}],
   {name:'Nudge pets',icon:'down',note:'Push them when you walk into them',readState:()=>companions.nudging,cycleValue:()=>$('petNudge').click()}
  ]
 }
 function petsRing(){
  companions.menu()
  const pets=companions.pets,few=pets.length<=4
  return [
   ...few?pets.map(pet):[lazy({name:'My pets',art:portrait(pets[0].type),note:pets.length+' pets'},()=>dialPages(pets.map(pet),'pets'))],
   ...pets.length||herd.count?[{name:$('callPets').textContent,icon:'sound',note:'They come to you',choose:()=>$('callPets').click()}]:[],
   {name:'New friend',art:plus,note:'Adopt from '+species.length+' animals',choose:()=>fieldGuide.open('animals')},
   {name:'Pick an animal',icon:'pin',note:'Aim at an animal or egg · '+companions.eggs+' eggs found',choose:()=>$('pickPet').click()},
   lazy({name:'Snacks',art:snack('Fish'),note:'Hold one out'},snacksRing),
   lazy({name:'Herd',icon:'crew',note:herd.count?herd.count+' following':'Up to 500 animals'},herdRing),
   lazy({name:'Zoo homes',art:photo('zoo'),note:companions.returning?$('foxHint').textContent:'Or punch a fox to send pets home'},()=>homesRing(null))
  ]
 }
 function pets(one){
  const items=petsRing()
  // Pages of a long list hold the pet one or two rings in.
  const find=(ring,deep)=>{
   for(const [i,o] of ring.entries()){
    if(o.pet)if(o.pet===one)return [i];else continue
    const rest=deep&&o.children&&find(o.children,deep-1)
    if(rest)return [i,...rest]
   }
  }
  const path=one&&(find(items,0)||find(items.slice(0,1),2))||[]
  itemDial.show({title:'Companions',detail:$('petCount').textContent,items,path,toggle:'KeyK',exit(){},list:()=>openPanel('bonds',true)})
 }

 // --- Pinecrest Zoo homes -------------------------------------------------
 function homesRing(moving){
  const {rows}=park.listing(moving),locked=!moving&&busy()
  const option=({i,r,name,note,go})=>({name,note,art:r?portrait(r.type):photo('zoo'),
   disabled:!!locked&&!r,choose:go})
  const group=(name,list,icon,none)=>({name,icon,art:list[0]?.r&&portrait(list[0].r.type),disabled:!list.length,
   note:list.length?list.length+(list.length===1?' animal':' animals'):none,children:list.length?dialPages(list.map(option),'animals'):null})
  const free=rows.filter(o=>!o.r),mine=rows.filter(o=>o.r&&o.mine)
  if(moving)return free.length?dialPages(free.map(option),'homes'):[{name:'All homes are taken',icon:'home',disabled:true}]
  return [
   group('My animals',mine,'paw','Move a pet in from Companions'),
   group('Walking home',rows.filter(o=>o.walking),'crew','Nobody right now'),
   group('Residents',rows.filter(o=>o.r&&!o.mine),'animals','None'),
   {name:'Open homes',icon:'home',disabled:!free.length,note:free.length+' of 56',children:free.length?dialPages(free.map(option),'homes'):null}
  ]
 }
 function homes(){
  const {choosing:moving,filter}=park.listing()
  const items=homesRing(moving)
  if(!moving)items.push({name:'Main gate',art:photo('zoo'),note:busy()||'Visit Pinecrest Zoo',disabled:!!busy(),choose:()=>$('goZoo').click()},
   lazy({name:'Companions',icon:'paw',note:'Your pets'},petsRing))
  itemDial.show({title:moving?'A home for '+moving.name:'Pinecrest Zoo',detail:moving?'They walk there':'56 homes',items,
   path:!moving&&filter==='walking'&&items[1].children?[1]:[],at:0,
   exit:()=>{if(moving)pets(moving)},list:()=>openPanel('zooMap',true)})
 }

 // --- Co-op ---------------------------------------------------------------
 function crew(){
  crewUI()
  const items=[]
  if(!room){
   let timer
   items.push({name:'Create co-op link',short:'Create link',art:plus,note:'Invite friends into this world',cancel(){
    clearInterval(timer)
    if(!joined)$('leave').click()
   },run(ui){
    $('host').click()
    if(!room)return ui.leave()
    timer=setInterval(()=>{
     if(joined){clearInterval(timer);ui.leave();crew()}
     else if(!room){clearInterval(timer);ui.fail('No room was made')}
     else ui.say(netState||'Connecting…')
    },200)
   }},{name:'Shared world',icon:'orbit',note:'Everyone plays here',choose:()=>$('sharedWorld').click()})
  }else{
   const ids=Array.from(peers.keys()).sort()
   const friends=ids.map(id=>{
    const away=()=>!peers.has(id)||peers.get(id).a[11]>=0
    return {name:callsign(id),icon:'crew',get disabled(){return away()},
     get note(){return away()?'In transit · Try again on arrival':'Quick travel · '+titleOf(peers.get(id).a[0])},choose:()=>meet(id)}
   })
   items.push(...ids.length<=6?friends:[{name:'Crew',icon:'crew',note:ids.length+' players',children:dialPages(friends,'players')}],
    {name:'Copy link',icon:'keys',disabled:!joined,note:joined?'Send it to a friend':netState,run(ui){
     navigator.clipboard.writeText($('invite').value).then(()=>ui.fail('Copied · Send it to a friend'),
      // A controller press may not write to the clipboard. Show the link.
      ()=>{ui.leave();openPanel('party',true);$('invite').select()})
    }},
    ask({name:$('leave').textContent,art:cross,note:'Back to your own world'},$('leave').textContent,()=>$('leave').click(),'Stay with your crew'))
   if(!ids.length)items.unshift({name:'Just you so far',short:'Just you',icon:'crew',disabled:true,note:netState||'Friends appear here'})
  }
  if(!$('sharedSite').hidden)items.push({name:'Public game',icon:'orbit',note:'Opens a new tab',choose:()=>$('sharedSite').click()})
  itemDial.show({title:'Co-op',detail:room?'You’re '+callsign(pilotId):'Play together',items,toggle:'KeyO',exit(){},list:()=>openPanel('party',true)})
 }

 // --- Ship setup ------------------------------------------------------------
 function ship(){
  flightDeck.refresh()
  const live=(b,option)=>({...option,get disabled(){return b.disabled}})
  const damage=['62% damage','100% damage','165% damage']
  const flag=(id,name,icon,note)=>({name,icon,note,readState:()=>flightDeck.settings[id],cycleValue:()=>$(id).click()})
  const items=[
   {name:'Difficulty',icon:'gauge',examples:[],at:flightDeck.settings.mode,get note(){return $('levels').children[flightDeck.settings.mode].textContent},
    children:Array.from($('levels').children,(b,i)=>({name:b.textContent,icon:['spring','plane','flame'][i],note:damage[i],
     readState:()=>flightDeck.settings.mode===i?'On':null,cycleValue:()=>b.click()}))},
   flag('level','Level flight','plane','Holds the ship level'),
   flag('heavy','Heavy armor','shield','Absorbs 81% of damage'),
   flag('invulnerable','Invincible','star','No damage from crashes'),
   live($('deckHome'),{name:'Land at Pinecrest',icon:'home',note:$('deckHome').disabled?$('deckHome').textContent:'Fly home and repair',choose:()=>$('deckHome').click()}),
   live($('repair'),{name:'Repair ship',icon:'wrench',get note(){const {hp,plate}=flightDeck.condition;return (s.landed?'':'Land first · ')+'Hull '+Math.ceil(hp)+'% · Armor '+Math.ceil(plate)+'%'},
    cycleValue:()=>$('repair').click()})
  ]
  itemDial.show({title:'Ship setup',items,toggle:'KeyI',exit(){},list:()=>openPanel('hangar',true)})
 }

 // --- Sky and time ------------------------------------------------------------
 function sky(){
  const solo=room?'Only in your own world':''
  const now=()=>new Date(skyTime.utc).toISOString().slice(0,16).replace('T',' ')+' UTC'
  const skip=(id,name)=>({name,art:wheelArt(id),disabled:!!room,get note(){return solo||now()},cycleValue:()=>garden.clock(id,true)})
  const speeds=[[0,'Hold still'],[.5,'0.5×'],[1,'Real time'],[2,'2×'],[4,'4×'],[60,'1 min a second'],[360,'6 min a second'],[600,'10 min a second'],
   [1440,'1 day a minute'],[3600,'1 hour a second'],[86400,'1 day a second']].filter(([n])=>!room||[0,1,2,4].includes(n))
  const items=[
   skip('hour','+1 hour'),skip('day','+1 day'),
   {name:'Skip further',art:wheelArt('month'),disabled:!!room,get note(){return solo||'A week to ten years'},children:room?null:[
    skip('week','+1 week'),skip('month','+1 month'),skip('twoMonths','+2 months'),
    {...ask({name:'+10 years',art:wheelArt('decade'),note:'Crops and wildlife age'},'Skip 10 years',()=>{garden.clock('decade',true);garden.clock('decade',true)},'Stay in '+new Date(skyTime.utc).getUTCFullYear())}
   ]},
   {name:'Clock speed',art:wheelArt('clockRate'),examples:[],get note(){return speeds.find(([n])=>n===skyTime.speed)?.[1]||skyTime.speed+'×'},
    at:Math.max(0,speeds.findIndex(([n])=>n===skyTime.speed)),
    children:speeds.map(([n,name])=>({name,...n?{icon:'clock'}:{art:cross},note:room?'For the whole crew':n===1?'Normal':'',
     readState:()=>skyTime.speed===n?'On':null,cycleValue:()=>skyTime.set(skyTime.utc,n,false)}))},
   {name:'Next sunset',icon:'sun',disabled:skyRules.dayLock||!!s.body||!!s.trip||!skyTime.available,
    note:skyRules.dayLock?'Turn off Always day first':room?'For the whole crew':'Where you stand',run(ui){
     const at=sunset.next(s,skyTime.utc)
     if(!at)return ui.fail('No sunset here in the next 24 hours')
     skyTime.set(at,1,false);ui.leave();notify('Sunset · '+now())
    }},
   {name:'Today, right now',icon:'clock',note:'The real date and time',choose:()=>{skyTime.set(Date.now(),1,true);notify('Sky · '+now())}},
   {name:'Always day',icon:'sun',note:'A high sun at any hour',readState:()=>skyRules.dayLock,cycleValue:()=>$('alwaysDay').click()},
   {name:'Constellations',short:'Star lines',icon:'star',note:'Lines and names',readState:()=>skyTime.figures,cycleValue(){skyTime.showFigures(!skyTime.figures)}},
   {name:'Pin time panel',short:'Time panel',art:wheelArt('clockPanel'),disabled:!!globalThis.garden?.clockBlocked,note:garden.clockBlocked?'Solo play only':'Keep it on screen while you play',
    readState:()=>playControls.active==='clockPanel',cycleValue:()=>playControls.toggle('clockPanel')},
   {name:'Exact date',icon:'keys',note:'Type any date from 1900 to 2300',choose:()=>skyPanel()}
  ]
  itemDial.show({title:'Sky & time',get detail(){return now()},items,toggle:'F7',exit(){}})
 }

 // --- Equipment ----------------------------------------------------------------
 const gearNote=item=>Object.entries(item.stats||{}).map(([key,value])=>'+'+value+(key==='armor'?'% armor':key==='power'?' sword':' '+key)).join(' · ')||'Looks only'
 function gearRing(){
  const all=gear.catalog(),find=id=>gear.catalog().find(item=>item.id===id)
  const worn=slot=>gear.catalog().find(item=>item.slot===slot&&item.equipped)
  const slots=gear.slots.map(([slot,name])=>({name,examples:[],get note(){return worn(slot)?.name||'Empty'},
   art:()=>gear.art(worn(slot)||{slot,color:'#243c51',trim:'#94b4c8'}),
   children:all.filter(item=>item.slot===slot).map(item=>({name:item.name,art:gear.art(item),disabled:!item.owned,
    note:item.owned?item.set+' · '+gearNote(item):item.source==='quest'?'From a ranger’s quest':'From a cave chest',
    readState:()=>find(item.id).equipped?slot==='blade'&&gear.held!==1?'Put away':'On':null,
    cycleValue:()=>gear.wear(slot,find(item.id).equipped&&(slot!=='blade'||gear.held===1)?null:item.id)}))}))
  const sets=new Map()
  for(const item of all)if(item.owned)sets.set(item.setId,[...sets.get(item.setId)||[],item])
  return [...slots.filter(o=>o.children.length),
   {name:'Full sets',icon:'star',note:'Wear every piece you own',disabled:!sets.size,examples:[],children:sets.size?dialPages(Array.from(sets,([id,pieces])=>({
    name:pieces[0].set,art:gear.art(pieces[0]),note:pieces.length+(pieces.length===1?' piece':' pieces'),
    readState:()=>pieces.every(item=>find(item.id).equipped)?'On':null,cycleValue:()=>gear.wearSet(id)})),'sets'):null},
   {name:'Take all off',art:cross,get disabled(){return !gear.catalog().some(item=>item.equipped)},cycleValue:()=>gear.undress()},
   {name:'See it on you',icon:'eye',note:'Turn your character around',choose:()=>gear.open(true)}]
 }
 const gearOption=()=>lazy({name:'Equipment',icon:'shield',note:'Armor, sword and shield'},gearRing)
 const equipment=()=>itemDial.show({title:'Equipment',items:gearRing(),exit(){}})

 const panels={reserves:()=>travel(),atlas:()=>travel('planets',0,'KeyN'),bonds:()=>pets(),zooMap:homes,party:crew,hangar:ship}
 // Choices one ring down, for the search on the quick wheel.
 const finds=()=>[
  ...wild.map(([kind,name])=>({name,section:'Travel · Wild Earth',tags:'teleport '+kind,art:wheelArt(kind),reason:busy(),choose:()=>api.explore(kind)})),
  ...[...townsRing(),...cornersRing()].filter(o=>o.choose).map(o=>({name:o.name,section:'Travel · Towns & zoos',tags:'town city zoo',art:o.art,reason:o.disabled?o.note:'',choose:o.choose})),
  {name:'Planets',section:'Travel',tags:'space atlas',art:wheelArt('atlas'),choose:()=>openPanel('atlas')},
  {name:'Map',section:'Travel',tags:'earth map',art:wheelArt('map'),choose:()=>openPanel('chartPanel')},
  {name:'Zoo homes',section:'Pets',tags:'zoo map pinecrest',art:wheelArt('zoo'),choose:()=>park.directory()},
  ...[['hour','+1 hour'],['day','+1 day'],['week','+1 week'],['month','+1 month'],['clockRate','Clock speed'],['clockPanel','Pin time panel']].map(([key,name])=>({name,section:'Time',tags:'fast forward calendar skip speed',art:wheelArt(key),reason:room?'Solo play only':'',choose:sky}))
 ]
 const api={finds,art:{wheel:wheelArt,photo,portrait},pens:animalsRing,
  // The live view of one animal at home stays a panel over the picture.
  has:id=>id in panels&&!(id==='zooMap'&&park.watching),open:id=>panels[id](),
  pet:i=>pets(companions.pets[i]),sky,equipment,gear:gearOption,
  animals:()=>{openPanel('');travel('animals')},
  // The quick wheel names a kind of place. Show the search on its dial.
  explore(kind){
   openPanel('')
   travel('explore',wild.findIndex(([id])=>id===kind))
   itemDial.confirm()
  }
 }
 return api
})()
