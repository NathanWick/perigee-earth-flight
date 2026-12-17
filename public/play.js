// Keep one set of action handlers across hotkeys, the controller and the menu.
const playMenu=(()=>{
 const dialog=$('menu'),all=selector=>dialog.querySelectorAll(selector)
 const grades=['Light','Moderate','Strong','Severe','Extreme']
 const descriptions=['','','','Rain density, wind and splash size','Lightning frequency, rain and cloud cover','Dust wall height, speed and visibility','Funnel width, debris and wind','Ice size, impact bounce and wind']
 let selected,level
 function page(id){
  for(const el of all('.menuPage'))el.hidden=el.id!==id
  for(const k of ['quickTip','quickOptions','menuLinks'])$(k).hidden=!!id
  dialog.scrollTop=0
  if(dialog.open)$(id||'quickOptions').querySelector('button:not([hidden])')?.focus()
 }
 function weather(){
  for(const b of $('skies').children)b.setAttribute('aria-pressed',String(+b.value===selected))
  for(const b of $('grades').children)b.setAttribute('aria-pressed',String(+b.value===level))
  $('intensity').hidden=selected<3
  $('gradeLabel').textContent=grades[level-1]
  $('gradeHint').textContent=descriptions[selected]
 }
 function options(id,labels,start,choose){
  labels.forEach((title,i)=>{
   const b=document.createElement('button')
   b.textContent=title;b.value=i+start;b.onclick=()=>{choose(+b.value);weather()}
   $(id).appendChild(b)
  })
 }
 options('skies',forecasts,0,k=>{selected=k;level=stormLevel(s,k)})
 options('grades',[1,2,3,4,5],1,n=>level=n)
 $('applyWeather').onclick=()=>{
  if(selected>=3)(s.grades??={})[selected]=level
  menu(false);setForecast(selected)
 }
 for(const b of all('[data-page]'))b.onclick=()=>page(b.dataset.page)
 for(const b of all('[data-act],[data-key]'))b.onclick=()=>{
  menu(false)
  if(b.dataset.key)handlers[b.dataset.key]()
  else $(b.dataset.act).click()
 }
 function show(help){
  if(panel)openPanel('')
  $('applyWeather').textContent=room?'Apply to crew':'Apply weather'
  selected=s.climate;level=stormLevel(s,selected);weather()
  const here=s.body===0&&!s.trip,foot=here&&s.walk
  for(const b of all('[data-foot]'))b.hidden=!foot
  for(const b of all('[data-fly]'))b.hidden=s.walk||!!s.trip
  for(const b of all('[data-act="climb"],[data-act="exit"],[data-act="jumpTo"],[data-act="goHome"]')){
   const src=$(b.dataset.act);b.hidden=src.hidden||src.disabled||!!s.trip
  }
  $('dropMode').hidden=s.walk||s.trip||!solid(s.body)||s.auto||s.launch||s.homing||s.h<=20000||!(s.free||s.coast)
  $('dropMode').firstChild.nodeValue=s.coast?'Deorbit':s.fallFast?'Real time':'Fast fall'
  $('padTravel').hidden=!here
  $('menuLand').textContent=$('autoText').textContent
  $('menuExit').textContent=$('exit').firstChild.nodeValue.trim()
  $('menuSound').textContent=audio?'Sound on':'Sound off'
  $('padWeather').textContent='Sky · '+forecasts[selected]
  $('menuPlanet').textContent='PERIGEE   /   '+titleOf(s.body).toUpperCase()
  $('title').textContent=s.walk?'Explore':s.trip?'In transit':'Flight'
  $('mirrorData').textContent=here?solarMirror.info(flightView()):''
  $('quickTip').textContent=s.walk?(foot?fieldcraft.logs+' logs  ·  '+$('petCount').textContent+'  ·  '+$('sunClock').textContent:'On foot'):
   s.trip?'Flying to '+titleOf(s.trip.to):pad.using?pad.legend('RB + RT to boost up · 0 for hover'):mobileDisplay?'Hold Boost with Up, Down or the stick. Use Hold to hover.':'Shift + Space to boost up, Shift + W to boost forward. 0 toggles hover.'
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
  const close=s.walk&&s.ship&&surfaceDelta(s,s.ship.lat,s.ship.lon)[2]<=17
  $('exit').classList.toggle('nearShip',!!close)
  $('condition').classList.toggle('alert',!!$('damage').textContent)
  $('auto').classList.toggle('prompt',!!(!s.walk&&!s.trip&&(s.landed||s.auto||s.launch||s.h<90)))
 }
 return {show,hud}
})()
