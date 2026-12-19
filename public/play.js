// One menu for mouse, controller and touch. All thumbnails are baked
// directly from the game's meshes and precipitation effects.
const playMenu=(()=>{
 const dialog=$('menu'),all=selector=>dialog.querySelectorAll(selector)
 const grades=['Light','Moderate','Strong','Severe','Extreme']
 const pages={changesPage:'What’s new',worldFiles:'Saved worlds',waterPage:'Earthworks',labPage:'Dev lab',worldTools:'World',gearPage:'Actions',animalsPage:'Animals',weatherPage:'Weather',giantsPage:'Giants',controlsPage:'Controls',optionsPage:'Settings'}
 const distance=$('renderDistance')
 if(distance&&typeof earthBoot!=='undefined'){
  const saved=Number.parseInt((()=>{try{return (globalThis.worldVault||localStorage).getItem('perigee.renderDistance')}catch{}})(),10)
  distance.value=Number.isFinite(saved)?saved:earthBoot.state.mobile?100:110
  const setRange=()=>{
   const pct=Number(distance.value)
   earthBoot.state.range=pct/100
   $('distanceRead').textContent=pct+'% · '+(pct*.0224).toFixed(1)+' km trees'
   distance.setAttribute('aria-valuetext',pct+' percent')
  }
  distance.oninput=()=>{setRange();try{(globalThis.worldVault||localStorage).setItem('perigee.renderDistance',distance.value)}catch{}}
  setRange()
 }
 let selected=0,level=3,category='All',cards=[]
 let activePage=''
 const parent={animalsPage:'worldTools',weatherPage:'worldTools',giantsPage:'worldTools',waterPage:'worldTools'}
 function back(){
  if(!activePage)return false
  const from=activePage
  page(parent[from]||'')
  dialog.querySelector('[data-page="'+from+'"]')?.focus()
  return true
 }
 function page(id){
  activePage=id
  for(const el of all('.menuPage'))el.hidden=el.id!==id
  for(const k of ['quickTip','quickOptions','menuLinks'])$(k).hidden=!!id
  $('title').textContent=pages[id]||(s.walk?'Explore':s.trip?'In transit':'Flight')
  if(id==='worldFiles')globalThis.worlds?.show()
  if(id==='animalsPage'){animals();$('animalGrid').scrollTop=0}
  if(id==='weatherPage')weather()
  if(!id||id==='worldTools')rules()
  dialog.scrollTop=0
  if(dialog.open)$(id||'quickOptions').querySelector('button:not([hidden])')?.focus()
 }
 function rules(){
  $('alwaysDay').setAttribute('aria-checked',skyRules.dayLock)
  $('fairClouds').hidden=!skyRules.calm
  $('fairClouds').setAttribute('aria-checked',skyRules.fair)
  $('noWeather').setAttribute('aria-checked',skyRules.calm)
  $('padWeather').textContent=skyRules.calm?'Weather off':'Sky · '+forecasts[s.climate]
  $('ruleStatus').textContent=(room?'Shared with your crew':'Saved on this device')+'  ·  '+(skyRules.dayLock?'Always day':'Day & night')+'  ·  '+(skyRules.calm?'No weather':forecasts[s.climate])
  $('browseAnimals').disabled=!s.walk||s.trip||s.body!==0||!!s.climb
  $('browseGiants').disabled=s.body!==0||!!s.trip||s.h>3200||!!s.climb||s.homing
 }
 $('alwaysDay').onclick=()=>{skyRules.set(s,'dayLock',!skyRules.dayLock);rules()}
 $('fairClouds').onclick=()=>{skyRules.clouds(!skyRules.fair);rules()}
 $('noWeather').onclick=()=>{skyRules.set(s,'calm',!skyRules.calm);rules()}
 function art(el,i,wide=false){
  const cols=wide?3:12,rows=wide?4:12
  el.style.backgroundPosition=(i%cols)*100/(cols-1)+'% '+Math.floor(i/cols)*100/(rows-1)+'%'
 }
 function card(label,i,wide,choose){
  const button=document.createElement('button')
  const pic=document.createElement('i')
  pic.className=wide?'panorama':'portrait'
  pic.setAttribute('aria-hidden','true')
  art(pic,i,wide);button.append(pic,lineElement('span',label))
  button.onclick=choose
  button.setAttribute('aria-label',(wide&&i<9?'Apply ':wide?'Summon ':'Spawn ')+label)
  return button
 }
 function animals(){
  if(!cards.length){
   for(const group of groups){
    const b=lineElement('button',group)
    b.onclick=()=>{category=group;animals();dialog.scrollTop=0}
    $('habitats').append(b)
   }
   cards=species.map((name,i)=>card(name,i,false,()=>{
    menu(false);spawnLife.place(i)
   }))
   $('animalGrid').replaceChildren(...cards)
  }
  for(const b of $('habitats').children)b.setAttribute('aria-pressed',b.textContent===category)
  const fold=v=>v.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
  const q=fold($('spawnSearch').value.trim())
  let n=0
  cards.forEach((b,i)=>{
   b.hidden=category!=='All'&&category!==family(i)||!fold(species[i]).includes(q)
   if(!b.hidden)n++
  })
  $('animalTotal').textContent=n+' / '+species.length+' SPECIES'
  $('nothingFound').hidden=n>0
 }
 $('spawnSearch').oninput=()=>{animals();dialog.scrollTop=0}
 $('spawnSearch').onkeydown=e=>{
  if(e.key==='Enter'){
   e.preventDefault()
   const list=cards.filter(b=>!b.hidden)
   if(list.length===1)list[0].click()
   else list[0]?.focus()
  }
 }
 handlers.Backquote=()=>{if(s.walk&&!s.body&&!s.trip&&!s.climb){menu(true);page('animalsPage')}else notify('Explore Earth on foot to spawn animals')}
 $('steady').checked=motionFx.steady
 $('steady').onchange=()=>motionFx.reduce($('steady').checked)
 $('quakeButton').onclick=()=>{
  menu(false);motionFx.trigger(s,level)
 }
 function weather(){
  $('quakeButton').disabled=!!(s.body||s.trip||s.h>400)
  $('quakeLabel').textContent=$('quakeButton').disabled?'Return to Earth’s surface':motionFx.level?'Stop shaking':'Trigger · Level '+level
  for(const b of $('skies').children)b.setAttribute('aria-pressed',!skyRules.calm&&+b.value===selected)
  for(const b of $('grades').children)b.setAttribute('aria-pressed',+b.value===level)
  $('gradeLabel').textContent=grades[level-1]
  $('activeSky').textContent=skyRules.calm?'WEATHER OFF':forecasts[selected].toUpperCase()+(selected>=3?' · LEVEL '+stormLevel(s,selected):'')
  $('weatherHelp').textContent=(skyRules.calm?'Selecting a picture turns weather back on':'Choose a picture to change the sky')+(room?' for the whole crew.':'.')
 }
 grades.forEach((title,i)=>{
  const b=lineElement('button',String(i+1))
  b.title=title;b.value=i+1;b.onclick=()=>{level=i+1;weather()}
  $('grades').append(b)
 })
 forecasts.forEach((label,i)=>{
  const b=card(label,i,true,()=>{
   if(i>=3)(s.grades??={})[i]=level
   menu(false);setForecast(i)
  })
  b.value=i;$('skies').append(b)
 })
 for(const [i,name] of ['Cairn','Vesper','Beacon'].entries()){
  const b=card(name,i+9,true,()=>{menu(false);giants.summon(i)})
  b.append(lineElement('small',['Stone giant','Thunder beast','Steel giant'][i]))
  $('giantGrid').append(b)
 }
 art($('browseAnimals').firstElementChild,1)
 art($('browseSkies').firstElementChild,6,true)
 art($('browseGiants').firstElementChild,11,true)
 for(const b of all('[data-page]'))b.onclick=()=>b.dataset.page?page(b.dataset.page):back()
 for(const b of all('[data-act],[data-key]'))b.onclick=()=>{
  menu(false)
  if(b.dataset.key)handlers[b.dataset.key]()
  else $(b.dataset.act).click()
 }
 function show(help){
  if(panel)openPanel('')
  selected=s.climate;level=selected>=3?stormLevel(s,selected):3;weather()
  const here=s.body===0&&!s.trip,foot=here&&s.walk
  for(const b of all('[data-foot]'))b.hidden=!foot
  for(const b of all('[data-fly]'))b.hidden=s.walk||!!s.trip
  for(const b of all('[data-act="climb"],[data-act="exit"],[data-act="jumpTo"],[data-act="goHome"]')){
   const src=$(b.dataset.act);b.hidden=src.hidden||src.disabled||!!s.trip
  }
  const actions=[...all('#quickOptions [data-icon]')].filter(b=>!b.hidden)
  actions.forEach((b,i)=>b.classList.toggle('solo',i===actions.length-1&&actions.length%2===1))
  $('menuRate').hidden=!landingSpeed.available()
  $('dropMode').hidden=s.walk||s.trip||!solid(s.body)||s.auto||s.launch||s.homing||s.h<=20000||!(s.free||s.coast)
  $('dropMode').firstChild.nodeValue=s.coast?'Deorbit':s.fallFast?'Real time':'Fast fall'
  $('gearTitle').textContent=foot?'On foot':s.walk?'Camera':'Flight'
  $('gearLabel').textContent=foot?'Tools & companions':'Pilot controls'
  $('gearAbout').textContent=foot?'Tools & companions':s.walk?'Change view':'Pilot controls'
  $('gearTitle').parentElement.hidden=!!s.trip
  $('gearTitle').parentElement.classList.toggle('pilotCard',!foot)
  if(typeof waterLab!=='undefined'){$('waterMenu').hidden=!here;waterLab.display()}
  $('menuLand').textContent=$('autoText').textContent
  $('menuExit').textContent=$('exit').firstChild.nodeValue.trim()
  $('menuSound').textContent=audio?'Sound on':'Sound off'
  $('menuPlanet').textContent=titleOf(s.body).toUpperCase()
  $('title').textContent=s.walk?'Explore':s.trip?'In transit':'Flight'
  $('quickTip').textContent=s.walk?(foot?(fieldcraft.unlimited?'Dev · ∞':fieldcraft.logs)+' logs  ·  '+$('petCount').textContent+'  ·  '+$('sunClock').textContent:'On foot'):
   s.trip?'Flying to '+titleOf(s.trip.to):s.landed?'Parked  ·  '+titleOf(s.body):s.course?'Course locked':'In flight  ·  '+titleOf(s.body)
  page(help?'controlsPage':'')
 }
 function hud(){
  const id=stormKind(s),l=stormLevel(s,id),tag=$('severe')
  tag.hidden=s.body!==0||!!s.trip||s.h>3600||id<3
  if(!tag.hidden){
   const text=forecasts[id]+'  ·  Lv '+l
   if(tag.textContent!==text)tag.textContent=text
   tag.classList.toggle('extreme',l>=4)
  }
  if(motionFx.level){
   tag.hidden=false;tag.textContent='Earthquake  ·  Lv '+motionFx.level
   tag.classList.toggle('extreme',motionFx.level>=4)
  }
  const close=s.walk&&s.ship&&surfaceDelta(s,s.ship.lat,s.ship.lon)[2]<=17
  $('exit').classList.toggle('nearShip',!!close)
  $('condition').classList.toggle('alert',!!$('damage').textContent)
  $('auto').classList.toggle('prompt',!!(!s.walk&&!s.trip&&(s.landed||s.auto||s.launch||s.h<90)))
 }
 return {show,hud,page,back}
})()
