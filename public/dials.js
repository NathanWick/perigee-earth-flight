// The travel panels as dials. Every choice runs the same function as its
// button in the drawer, which stays one press away as the list view.
globalThis.panelDial=(()=>{
 const el=(name,cls)=>{const e=document.createElement(name);if(cls)e.className=cls;return e}
 // The wheel's pictures. Its plain line icons take the color of the badge.
 const wheelArt=action=>()=>{
  const art=$('padWheel').querySelector('[data-action="'+action+'"] svg')
  if(art.classList.contains('art'))return art
  const line=art.cloneNode(true)
  line.classList.add('siteArt');return line
 }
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
 function townsRing(){
  const trip=(id,name,note,art)=>({name,note:busy()||note,art,disabled:!!busy(),choose:()=>civic.visit(id)})
  return [
   trip('wildpark','Wildhaven Zoo','137 habitats · Main gate',photo('park')),
   trip('city','Juniper City','2.4 km of streets, towers and shops',photo('city')),
   trip('farms','Terrace Farms','Rice terraces and herds',photo('farms')),
   {name:'Pinecrest Zoo',note:busy()||'Visit the alligator habitat',art:photo('zoo'),disabled:!!busy(),choose:()=>$('goZoo').click()},
   {name:'Pinecrest residents',note:'56 homes · Watch, visit or release',icon:'paw',choose:()=>$('mapZoo').click()}
  ]
 }
 function portrait(type){
  const icon=el('i','portrait')
  icon.style.backgroundPosition=(type%12)*100/11+'% '+Math.floor(type/12)*100/11+'%'
  return icon
 }
 function animalsRing(){
  const pen=p=>({name:species[p.type],art:portrait(p.type),disabled:!!busy(),
   note:busy()||p.code+' · '+civic.zones[p.zone],choose:()=>civic.visit(p)})
  const pens=civic.byType.filter(civic.standing)
  const ring=civic.zones.map((name,zone)=>{
   const group=pens.filter(p=>p.zone===zone)
   return {name,note:group.length+(group.length===1?' animal':' animals'),children:dialPages(group.map(pen),'animals'),art:group[0]&&portrait(group[0].type)}
  }).filter(o=>o.children.length)
  const here=s.body===0&&civic.nearby(...alpine.local(s))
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
 const order=['explore','places','towns','planets','map','animals','guide']
 function travel(section,item,toggle='KeyU'){
  const {at,path}=section==='planets'?planetPath():{at:item||0,path:[]}
  const inner=(key,option,make)=>lazy({...option,at:key===section?at:0},make)
  const items=[
   inner('explore',{name:'Wild Earth',art:wheelArt('forest'),note:'Forests, coasts, caves and views'},wildRing),
   inner('places',{name:'Places',art:wheelArt('mountain'),note:'Ten landmarks'},placesRing),
   inner('towns',{name:'Towns & zoos',art:wheelArt('city'),note:'City, farms and zoos'},townsRing),
   inner('planets',{name:'Planets',art:wheelArt('atlas'),note:'Planets, moons and stars'},planetsRing),
   {name:'Map',art:wheelArt('map'),note:'Pick any spot on Earth',choose:()=>openPanel('chartPanel')},
   civic.mapped?inner('animals',{name:'Zoo animals',art:wheelArt('animals'),note:'137 pens at Wildhaven'},animalsRing):
    {name:'Zoo animals',art:wheelArt('animals'),note:'Loading the zoo',disabled:true},
   {name:'Field guide',art:wheelArt('guide'),note:'Track or adopt wildlife',choose:()=>openPanel('guideBook')}
  ]
  const start=order.indexOf(section)
  itemDial.show({title:'Travel',detail:'From '+titleOf(s.body),items,toggle,
   path:start<0?[]:[start,...path],exit(){},
   list:()=>openPanel(section==='planets'?'atlas':'reserves',true)})
 }
 const panels={reserves:()=>travel(),atlas:()=>travel('planets',0,'KeyN')}
 return {
  has:id=>id in panels,open:id=>panels[id](),
  animals:()=>{openPanel('');travel('animals')},
  // The quick wheel names a kind of place. Show the search on its dial.
  explore(kind){
   openPanel('')
   travel('explore',wild.findIndex(([id])=>id===kind))
   itemDial.confirm()
  }
 }
})()
