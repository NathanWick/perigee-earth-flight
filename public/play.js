// One menu for mouse, controller and touch. All thumbnails are baked
// directly from the game's meshes and precipitation effects.
const playMenu=(()=>{
 const dialog=$('menu'),all=selector=>dialog.querySelectorAll(selector)
 const hunt=$('eggSetting')
 if(hunt?.setAttribute){
  const key='perigee.paintedEggs'
  let show=false
  try{show=localStorage.getItem(key)==='on'}catch{}
  const update=()=>{
   globalThis.paintedEggs=show
   hunt.setAttribute('aria-pressed',String(show))
   $('eggState').textContent=show?'On':'Off'
   $('eggHunt').hidden=!show
   $('pickPet').textContent=show?'Select an animal or egg':'Select an animal'
  }
  hunt.onclick=()=>{
   show=!show;update()
   alpine.hydro()?.paintedEggs?.(+show)
   try{localStorage.setItem(key,show?'on':'off')}catch{}
  }
  update()
 }
 const roster=$('pilotGrid')
 if(roster?.replaceChildren){
  // A picture of anyone, drawn by the game itself and kept while the page is open.
  const shots=new Map()
  function likeness(who){
   const m=alpine.hydro?.()
   if(!m?.gearPortrait||!m.wearLook)return null
   const key=who.who+(who.look?'':$('villageFolk')?.textContent)
   if(shots.has(key))return shots.get(key)
   const mine=globalThis.pilotLook
   characters.wear(0,who.who)
   const at=m.gearPortrait(11,-1,1.3,-.3)
   const canvas=document.createElement('canvas'),full=document.createElement('canvas')
   full.width=480;full.height=600;canvas.width=220;canvas.height=288
   full.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(m.memory.buffer,at,480*600*4).slice(),480,600),0,0)
   canvas.getContext('2d').drawImage(full,11,0,458,600,0,0,220,288)
   characters.wear(0,mine)
   const url=canvas.toDataURL();shots.set(key,url)
   return url
  }
  const portraitOf=who=>{const url=likeness(who);if(!url)return null;const i=document.createElement('img');i.className='lookPortrait';i.alt='';i.src=url;return i}
  globalThis.characterLooks=()=>characters.looks().map(who=>({id:who.who,name:who.name,note:who.place||who.title,art:portraitOf(who),worn:globalThis.pilotLook===who.who}))
  const names=['Pioneer','Foxfire','Diver','Prism','Bramble','Mochi','Comet','Ranger','Frost','Cinder','Sprout']
  const key='perigee.pilotStyle'
  const lookKey='perigee.pilotLook'
  function equip(i){
   globalThis.pilotStyle=i;globalThis.pilotLook=''
   characters.wear(0,'')
   $('pilotName').textContent=names[i]
   $('wheelPilot').style.backgroundPosition=roster.children[i].firstElementChild.style.backgroundPosition
   Array.from(roster.children).forEach((b,k)=>b.setAttribute('aria-pressed',String(k===i)))
  }
  // Wear the look of anyone who can be met. It stays on this device.
  globalThis.wearCharacter=id=>{
   const who=characters.find(id)
   if(!who)return false
   Array.from(roster.children).forEach(b=>b.setAttribute('aria-pressed','false'))
   globalThis.pilotStyle=11;globalThis.pilotLook=who.who
   characters.wear(0,who.who)
   $('pilotName').textContent=who.name
   try{localStorage.setItem(lookKey,who.who)}catch{}
   return true
  }
  for(const [i,name] of names.entries()){
   const b=document.createElement('button')
   b.innerHTML='<i class="pilotPortrait" aria-hidden="true" style="background-position:'+10*i+'% center"></i>'+name
   b.onclick=()=>{equip(i);try{localStorage.setItem(key,String(i));localStorage.removeItem(lookKey)}catch{}}
   roster.append(b)
  }
  let saved=0
  try{saved=Number(localStorage.getItem(key))}catch{}
  equip(Number.isInteger(saved)&&names[saved]?saved:0)
  try{const look=localStorage.getItem(lookKey);if(look)wearCharacter(look)}catch{}
  // Zero keeps each character's own skin. The plain suit starts out light.
  const tones=[['Original'],['Fair','#f8d6c4'],['Light','#f2bda2'],['Tan','#d9a077'],['Olive','#b97f55'],['Brown','#8a5238'],['Deep','#5f3a29']]
  const toneKey='perigee.pilotSkin',swatches=$('skinTones')
  function wear(i){
   globalThis.pilotSkin=i
   $('skinName').textContent='· '+tones[i][0]
   swatches.querySelectorAll('button').forEach((b,k)=>b.setAttribute('aria-pressed',String(k===i)))
  }
  for(const [i,[name,color]] of tones.entries()){
   const b=document.createElement('button')
   b.title=name;b.setAttribute('aria-label',name+' skin')
   if(color)b.style.setProperty('--tone',color);else b.textContent='Original'
   b.onclick=()=>{wear(i);try{localStorage.setItem(toneKey,String(i))}catch{}}
   swatches.append(b)
  }
  let tone=0
  try{tone=Number(localStorage.getItem(toneKey))}catch{}
  wear(Number.isInteger(tone)&&tones[tone]?tone:0)
 }
 const grades=['Light','Moderate','Strong','Severe','Extreme']
 const pages={kitsPage:'Content',pilotPage:'Pilot',fieldPage:'Sandbox',editPage:'World edits',changesPage:'What’s new',worldFiles:'Saved worlds',accountPage:'Your save',waterPage:'Earthworks',labPage:'Dev lab',eventPage:'Running events',worldTools:'World',gearPage:'Actions',animalsPage:'Animals',weatherPage:'Weather',giantsPage:'Giants',controlsPage:'Controls',optionsPage:'Settings'}
 function distanceSetting(id,output,state,initial,describe){
  const input=$(id),key='perigee.'+id
  if(!input||typeof earthBoot==='undefined')return
  let saved
  try{saved=Number.parseInt((globalThis.worldVault||localStorage).getItem(key),10)}catch{}
  // Keep the previous visibility preference independent of mesh detail.
  input.value=Number.isFinite(saved)?saved:initial
  const apply=()=>{
   const pct=Number(input.value)
   earthBoot.state[state]=pct/100
   $(output).textContent=describe(pct)
   input.setAttribute('aria-valuetext',pct+' percent')
  }
  input.oninput=()=>{apply();try{(globalThis.worldVault||localStorage).setItem(key,input.value)}catch{}}
  apply()
 }
 if(typeof earthBoot!=='undefined'){
  const tint=$('targetTint')
  if(tint){
   const setting='nmc.targetTint',state=earthBoot.state
   function display(){
    tint.setAttribute('aria-pressed',String(state.highlight))
    tint.textContent='Target outline · '+(state.highlight?'On':'Off')
   }
   state.highlight=true
   try{state.highlight=localStorage.getItem(setting)!=='0'}catch{}
   tint.onclick=()=>{
    state.highlight=!state.highlight
    try{localStorage.setItem(setting,state.highlight?'1':'0')}catch{}
    display()
   }
   display()
  }
  const zone=$('petZoc')
  if(zone&&typeof animalMotion!=='undefined'){
   // Like the sprint preference, this belongs to the player across worlds.
   const key='perigee.petZoc'
   const update=value=>{
    animalMotion.setZoc(value)
    zone.value=animalMotion.zoc
    $('petZocRead').textContent=zone.value+' m'
    zone.setAttribute('aria-valuetext',zone.value+' metres')
   }
   let saved
   try{saved=Number(localStorage.getItem(key))}catch{}
   update(saved>0?saved:animalMotion.zoc)
   zone.oninput=()=>{
    update(zone.valueAsNumber)
    try{localStorage.setItem(key,zone.value)}catch{}
   }
  }
  const auto=$('autoGraphics'),graphics=earthBoot.state.graphics
  if(auto&&graphics){
   const display=()=>{
    auto.setAttribute('aria-pressed',String(graphics.on))
    auto.textContent='Automatic graphics · '+(graphics.on?'On':'Off')
   }
   auto.onclick=()=>{graphics.toggle();display()}
   display()
  }
  const lines=$('cragLines')
  if(lines&&globalThis.playerSettings){
   // Rocky outlines on mountains away from the player (source/crag-land.h).
   let on=playerSettings.get('cragLines')!=='off'
   const show=()=>{
    alpine.hydro()?.cragLand?.(+on)
    lines.setAttribute('aria-pressed',String(on))
    lines.textContent='Sharper mountains · '+(on?'On':'Off')
    lines.disabled=!rainTrial.card
    lines.title=rainTrial.card?'':'Needs the 3D graphics of this computer'
   }
   lines.onclick=()=>{on=!on;playerSettings.set('cragLines',on?'on':'off');show()}
   globalThis.enhanced?.listen(show);show()
  }
  const lawn=$('grassSetting')
  if(lawn&&globalThis.sward){
   const names={full:'Full',light:'Light',simple:'Simple'},display=()=>lawn.textContent='Grass · '+names[sward.mode]
   lawn.onclick=()=>sward.set(sward.modes[(sward.modes.indexOf(sward.mode)+1)%3])
   sward.listen(display);display()
  }
  const look=$('enhancedLook')
  if(look&&globalThis.enhanced){
   const display=()=>{
    look.setAttribute('aria-pressed',String(enhanced.chosen!=='off'))
    look.textContent='Enhanced look · '+(enhanced.chosen!=='off'?'On':'Off')
    look.disabled=$('lookCompare').disabled=!rainTrial.card
    look.title=rainTrial.card?'':'Needs the 3D graphics of this computer'
   }
   look.onclick=()=>enhanced.set(enhanced.chosen==='off'?'on':'off')
   $('lookCompare').onclick=()=>{openPanel('');rainTrial.start('look')}
   enhanced.listen(display);display()
  }
  if(globalThis.upscale&&$('upscaleMode')){
   $('upscaleMode').onclick=()=>upscale.set(upscale.modes.findIndex(v=>v.id===upscale.mode)+1)
   $('upscaleCompare').onclick=()=>{openPanel('');rainTrial.start('upscale')}
   upscale.label()
  }
  distanceSetting('renderDistance','distanceRead','range',200,
   pct=>pct+'% · '+(pct*.0224).toFixed(1)+' km trees')
  distanceSetting('detailDistance','detailRead','detailRange',100,pct=>pct+'%')
  distanceSetting('treeDetailDistance','treeDetailRead','treeRange',250,pct=>pct+'%')
  const height=$('detailHeight')
  if(height){
   // What this computer can draw stays with it, not with a world file.
   const key='perigee.detailHeight'
   const update=()=>{
    const metres=height.valueAsNumber
    earthBoot.state.fullDetail=metres
    $('detailHeightRead').textContent=(metres/1000).toFixed(2).replace(/0$/,'')+' km'
    height.setAttribute('aria-valuetext',metres+' metres')
   }
   let saved
   try{saved=Number(localStorage.getItem(key))}catch{}
   // Phones have smaller pages and vertex budgets.
   height.value=saved>0?saved:earthBoot.state.mobile?1000:2000
   update()
   height.oninput=()=>{update();try{localStorage.setItem(key,height.value)}catch{}}
  }
 }
 let selected=0,level=3,category='All',cards=[]
 let activePage=''
 const parent={kitsPage:'optionsPage',pilotPage:'optionsPage',editPage:'labPage',eventPage:'labPage',animalsPage:'worldTools',weatherPage:'worldTools',giantsPage:'worldTools',waterPage:'worldTools'}
 // Travel, World and On foot live on the L1 + R1 or Tab wheel. Touch has no
 // wheel, and trips block it, so their menu cards remain there.
 function wheelReady(){
  return !s.trip&&!s.homing&&!s.exitHop&&
   (pad.using||!matchMedia('(hover:none) and (pointer:coarse)').matches)
 }
 function back(){
  if(!activePage)return false
  const from=activePage
  if(from==='eventPage'&&globalThis.eventWatch?.direct){menu(false);return true}
  if((from==='worldTools'||from==='gearPage')&&wheelReady()){menu(false);return true}
  page(parent[from]||'')
  dialog.querySelector('[data-page="'+from+'"]')?.focus()
  return true
 }
 function page(id,focusItem,list=false){
  activePage=id
  if(!id)playMenu.direct=false
  for(const el of all('.menuPage'))el.hidden=el.id!==id
  for(const k of ['quickTip','quickOptions','menuLinks'])$(k).hidden=!!id
  $('title').textContent=pages[id]||(s.walk?'Explore':s.trip?'In transit':'Flight')
  if(id==='editPage')worldEdits.open()
  if(id==='worldFiles')globalThis.worlds?.show()
  if(id==='accountPage')globalThis.account?.show()
  if(id==='pilotPage')lookList()
  if(id==='kitsPage')globalThis.kitPanel?.show()
  if(id==='animalsPage'){animals();$('animalGrid').scrollTop=0}
  if(id==='weatherPage')weather()
  if(id==='eventPage')globalThis.eventWatch?.show()
  if(!id||id==='worldTools')rules()
  dialog.scrollTop=0
  if(dialog.open){
   if(focusItem){
    const target=typeof focusItem==='function'?focusItem():focusItem
    if(globalThis.quickFind?.focus(target))return
   }
   $(id||'quickOptions').querySelector('button:not([hidden])')?.focus()
   if(!list&&typeof itemDial!=='undefined')pickPage(id)
  }
 }
 // Picker pages open on the same actions as their full lists. Keep
 // search, advanced controls and all existing shortcuts available.
 function pickPage(id){
  const exit=()=>back(),list=()=>page(id,null,true)
  // Reuse each button's handler so that a wheel observes the same locks,
  // world rules and resource costs as the list underneath it.
  function action(b,name,icon,again=false){
   const attr=b.hasAttribute('aria-checked')?'aria-checked':'aria-pressed'
   if(again&&b.hasAttribute(attr))return {name,icon,disabled:b.disabled,
    readState:()=>b.getAttribute(attr)==='true',cycleValue:()=>b.click()}
   return {name,icon,disabled:b.disabled,choose:()=>{
    b.click()
    if(again&&dialog.open&&activePage===id)pickPage(id)
   }}
  }
  if(id==='pilotPage')return chooseCharacter(true)
  if(id==='fieldPage'){
   const sites=Array.from($('stationList').children,b=>({
    ...action(b,b.querySelector('strong').textContent),art:b.firstElementChild,id:b.dataset.site,
    note:b.dataset.site==='race'?'Visit track':'Temporary experiment'
   }))
   const items=destinationChoices(sites)
   if(!$('fieldActions').hidden)for(const b of $('fieldActions').children){
    if(!b.hidden)items.push(action(b,b.textContent,'lab'))
   }
   itemDial.show({title:'Sandbox',items,exit,list})
  }else if(id==='worldTools'){
   const items=Array.from(all('#galleryLinks button'),b=>({
    ...action(b,b.querySelector('strong').textContent),art:b.firstElementChild,
    readState:b.id==='browseSkies'?()=>!skyRules.calm:undefined,
    note:b.disabled?'Unavailable here':'Open'
   }))
   for(const b of all('#worldTools .optionGrid button')){
    if(!b.hidden)items.push(action(b,b.id==='christmas'?'Christmas':b.firstChild.textContent,b.dataset.icon,true))
   }
   items.push({name:'Sky rules',icon:'sun',children:[
    ['alwaysDay','Always day','sun'],['noWeather','Weather','cloud'],['fairClouds','Fair clouds','cloud'],['naturalMeteors','Wild meteors','lab']
   ].map(([key,name,icon])=>({...action($(key),name,icon,true),note:key==='fairClouds'?'When weather is off':''}))})
   itemDial.show({title:'World',items,exit,list})
  }else if(id==='waterPage'){
   const items=Array.from(all('[data-rain]'),b=>({name:b.firstChild.textContent,icon:'drop',readState:()=>b.getAttribute('aria-pressed')==='true'?'Active':null,
    note:'Drop '+b.querySelector('small').textContent,choose:()=>{b.click();$('rainGo').click()}}))
   if(s.walk)for(const b of all('[data-shovel]'))items.push({...action(b,b.textContent,'layers'),note:'Equip laser'})
   items.push({...action($('rainSwitch'),'Water mode','settings'),readState:()=>waterLab.active},
    action($('rainReset'),'Clear water','minus'))
   itemDial.show({title:'Earthworks',items,exit,list,listName:'All controls'})
  }else if(id==='labPage'){
   const items=[action($('openEdits'),'World edits','layers'),action($('studioLaunch'),'Earth Studio','map')]
   const wildlife=new Set(['people','sound','fear','risk','falls','range','tag'])
   const flags=Array.from($('labCards').children,b=>({
    wildlife:wildlife.has(b.dataset.trial),
    ...action(b,b.querySelector('strong').textContent,null,true),art:b.firstElementChild
   }))
   items.push({name:'World tests',icon:'lab',children:flags.filter(v=>!v.wildlife)},
    {name:'Wildlife tests',icon:'paw',children:flags.filter(v=>v.wildlife)})
   for(const b of all('#labPage .optionGrid button'))items.push(action(b,b.id==='perfToggle'?'Frame graph':b.firstChild.textContent,b.dataset.icon,true))
   items.push(action($('fixSetup'),'Fix requests','crew'))
   items.push(action($('runTrial'),'Herd test','crew',true),action($('endTrial'),'Reset tests','minus',true))
   itemDial.show({title:'Dev lab',items,exit,list,listName:'All controls'})
  }else if(id==='eventPage'){
   const running=globalThis.eventWatch.listed(),shared=!!room
   const items=shared?[]:running.map(e=>({name:e.name,icon:{quake:'shake',strikes:'flame',wildfire:'flame',timber:'tree',clouds:'cloud'}[e.id]||'drop',...eventWatch.brief(e),
    readState:()=>eventWatch.held(e.id)?'Paused':'Running',cycleValue:()=>{eventWatch.cancel();eventWatch.set(e.id,!eventWatch.held(e.id))}}))
   if(!items.length)items.push({name:shared?'Shared world':'Nothing large is running',icon:'drop',disabled:true,
    note:shared?'Events here run for everyone':'Start one, then come back'})
   else items.push({...action($('eventFind'),'Find the slow one','gauge'),note:'Compares each one, paused and running'},
    {...action($('eventAll'),$('eventAll').textContent,'clock',true),choose:()=>{$('eventAll').click();pickPage(id)}})
   items.push(action($('eventPin'),'Show on screen','eye',true))
   itemDial.show({title:'Running events',items,exit,list})
  }else if(id==='gearPage'){
   const items=Array.from(all('#gearPage .optionGrid button')).filter(b=>!b.hidden).map(b=>{
    const name=b.cloneNode(true)
    name.querySelector('kbd')?.remove()
    return {name:name.textContent.trim(),icon:b.dataset.icon,disabled:b.disabled,choose:()=>b.click()}
   })
   itemDial.show({title:$('gearLabel').textContent,items,exit,list})
  }else if(id==='animalsPage'){
   const items=groups.slice(1).map(name=>{
    const animals=cards.flatMap((b,i)=>family(i)===name?[{name:species[i],art:b.firstElementChild,
     note:eggMode?'Equip egg':'Spawn now',choose:()=>b.click()}]:[]).sort((a,b)=>a.name.localeCompare(b.name))
    return {name,children:dialPages(animals,'species'),note:animals.length+' species',art:animals[0]?.art}
   }).filter(o=>o.children.length)
   itemDial.show({title:eggMode?'Spawn eggs':'Animals',items,exit,listName:'Search',
    list:()=>{category='All';animals();$('spawnSearch').focus()},
    alternate:{name:eggMode?'Spawn now':'Use eggs',choose:()=>{chooseMode(!eggMode);pickPage(id)}}})
  }else if(id==='giantsPage'){
   const items=Array.from($('giantGrid').children,b=>({name:b.querySelector('span').textContent,
    art:b.firstElementChild,note:b.querySelector('small').textContent,choose:()=>b.click()}))
   itemDial.show({title:'Summon a giant',items,exit,list})
  }else if(id==='weatherPage'){
   const items=Array.from($('skies').children,(b,i)=>{
    const opt={name:forecasts[i],art:b.firstElementChild,examples:[],readState:()=>!skyRules.calm&&i===selected?'Active':null}
    if(i<3)opt.choose=()=>b.click()
    else opt.children=grades.map((name,j)=>({name,art:opt.art,readState:()=>!skyRules.calm&&i===selected&&stormLevel(s,i)===j+1?'Active':null,note:'Apply · Level '+(j+1),choose:()=>{
     $('grades').children[j].click();b.click()
    }}))
    return opt
   })
   items.push(action($('weatherSwitch'),'Weather','cloud',true))
   const quake=$('quakeButton')
   items.push(motionFx.level?{...action(quake,'Stop earthquake','shake'),note:$('quakeLabel').textContent}:
    {name:'Earthquake',icon:'shake',disabled:quake.disabled,note:quake.disabled?$('quakeLabel').textContent:'Choose its strength',examples:[],
     children:quake.disabled?null:grades.map((name,j)=>({name,icon:'shake',note:'Trigger · Level '+(j+1),choose:()=>{$('grades').children[j].click();quake.click()}}))})
   itemDial.show({title:'Weather',items,exit,list,at:skyRules.calm?items.length-2:selected,detail:room?'Whole crew':'Local sky',listName:'All controls'})
  }
 }
 function rules(){
  $('alwaysDay').setAttribute('aria-checked',skyRules.dayLock)
  $('fairClouds').hidden=!skyRules.calm
  $('fairClouds').setAttribute('aria-checked',skyRules.fair)
  $('noWeather').setAttribute('aria-checked',!skyRules.calm)
  $('weather').setAttribute('aria-pressed',!skyRules.calm)
  $('weather').title=skyRules.calm?'Weather off':'Weather · '+forecasts[s.climate]+' (B)'
  $('padWeather').textContent=skyRules.calm?'Weather off':'Sky · '+forecasts[s.climate]
  $('ruleStatus').textContent=(room?'Shared with your crew':'Saved on this device')+'  ·  '+(skyRules.dayLock?'Always day':'Day & night')+'  ·  '+(skyRules.calm?'No weather':forecasts[s.climate])
  $('browseAnimals').disabled=!s.walk||s.trip||s.body!==(globalThis.groundId||0)||!!s.climb
  $('browseGiants').disabled=s.body!==(globalThis.groundId||0)||!!s.trip||s.h>3200||!!s.climb||s.homing
 }
 $('alwaysDay').setAttribute('aria-checked',skyRules.dayLock)
 $('alwaysDay').onclick=()=>{skyRules.set(s,'dayLock',!skyRules.dayLock);rules()}
 $('fairClouds').onclick=()=>{skyRules.clouds(!skyRules.fair);rules()}
 $('weatherSwitch').onclick=$('noWeather').onclick=()=>{skyRules.set(s,'calm',!skyRules.calm);rules();weather()}
 function art(el,i,wide=false){
  const cols=wide?3:12,rows=wide?5:12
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
 let eggMode=false
 function chooseMode(eggs){
  eggMode=eggs
  $('instantSpawn').setAttribute('aria-pressed',String(!eggs))
  $('chooseEgg').setAttribute('aria-pressed',String(eggs))
  $('animalGrid').dataset.eggs=String(eggs)
  $('spawnHelp').textContent=eggs?'Pick a reusable egg. Aim and use it to hatch a visitor for 3 minutes. Adopt it to keep it.':'Choose an animal to spawn it ahead of you for 3 minutes. Adopt it to keep it.'
  animals()
 }
 $('instantSpawn').onclick=()=>chooseMode(false)
 $('chooseEgg').onclick=()=>chooseMode(true)
 function animals(){
  if(!cards.length){
   for(const group of groups){
    const b=lineElement('button',group)
    b.onclick=()=>{category=group;animals();dialog.scrollTop=0}
    $('habitats').append(b)
   }
   cards=species.map((name,i)=>card(name,i,false,()=>{
    menu(false)
    if(eggMode)trail.select(11,i)
    else spawnLife.place(i)
   }))
   $('animalGrid').replaceChildren(...cards)
  }
  for(const b of $('habitats').children)b.setAttribute('aria-pressed',b.textContent===category)
  const fold=v=>v.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
  const q=fold($('spawnSearch').value.trim())
  let n=0,total=0
  cards.forEach((b,i)=>{
   b.setAttribute('aria-label',eggMode?species[i]+' spawn egg':'Spawn '+species[i])
   const enabled=globalThis.worldContent?.speciesEnabled?.(i)!==false
   if(enabled)total++
   b.hidden=!enabled||category!=='All'&&category!==family(i)||!fold(species[i]).includes(q)
   if(!b.hidden)n++
  })
  $('animalTotal').textContent=n+' / '+total+' SPECIES'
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
 handlers.Backquote=()=>{if(s.walk&&(s.body||0)===(globalThis.groundId||0)&&!s.trip&&!s.climb){menu(true);page('animalsPage')}else notify('Explore Earth on foot to spawn animals')}
 $('steady').checked=motionFx.steady
 $('steady').onchange=()=>motionFx.reduce($('steady').checked)
 $('quakeButton').onclick=()=>{
  menu(false);motionFx.trigger(s,level)
 }
 function weather(){
  $('weatherSwitch').setAttribute('aria-checked',!skyRules.calm)
  $('quakeButton').disabled=!!((s.body||0)!==(globalThis.groundId||0)||s.trip||s.h>400)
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
 for(const [i,name] of ['Cairn','Vesper','Beacon','Bellwether'].entries()){
  const b=card(name,i+9,true,()=>{menu(false);giants.summon(i)})
  b.append(lineElement('small',['Stone giant','Thunder beast','Steel giant','Gentle iron robot'][i]))
  $('giantGrid').append(b)
 }
 art($('browseAnimals').firstElementChild,1)
 art($('browseSkies').firstElementChild,6,true)
 art($('browseGiants').firstElementChild,11,true)
 for(const b of all('[data-page]'))b.onclick=()=>{
  if(!activePage)playMenu.rooted=true
  b.dataset.page?page(b.dataset.page):back()
 }
 for(const b of all('[data-act],[data-key]'))b.onclick=()=>{
  if(b.id==='menuSound'){
   $('sound').click()
   b.setAttribute('aria-pressed',String(audio))
   b.textContent=audio?'Sound on':'Sound off'
   return
  }
  menu(false)
  if(b.dataset.key)handlers[b.dataset.key]()
  else $(b.dataset.act).click()
 }
 function show(help,keepPanel=false){
  playMenu.rooted=playMenu.direct=false
  if(panel&&!keepPanel)openPanel('')
  selected=s.climate;level=selected>=3?stormLevel(s,selected):3;weather()
  const here=s.body===(globalThis.groundId||0)&&!s.trip,foot=here&&s.walk
  if($('godButton'))$('godButton').hidden=!here||!!room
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
  const wheel=wheelReady()
  $('padTravel').hidden=$('worldCard').hidden=wheel
  $('gearTitle').parentElement.hidden=wheel||!!s.trip
  $('gearTitle').parentElement.classList.toggle('pilotCard',!foot)
  if(typeof waterLab!=='undefined'){$('waterMenu').hidden=!here;waterLab.display()}
  $('menuLand').textContent=$('autoText').textContent
  $('menuExit').textContent=$('exit').firstChild.nodeValue.trim()
  $('menuSound').setAttribute('aria-pressed',String(audio))
  $('menuSound').textContent=audio?'Sound on':'Sound off'
  $('menuPlanet').textContent=titleOf(s.body).toUpperCase()
  $('title').textContent=s.walk?'Explore':s.trip?'In transit':'Flight'
  $('quickTip').textContent=typeof pad!=='undefined'&&pad.using?pad.legend('D-pad  Browse    ·    LB / RB  Cycle    ·    A  Select    ·    B  Back'):''
  page(help?'controlsPage':'')
 }
 // Reuse the weather card. Read the live flags twice a second without
 // requesting a water survey, walking the map or starting another clock.
 let nextActivity=0
 function showActivity(now,weather){
  if(now<nextActivity)return
  nextActivity=now+500
  // The Running events box lists the same events with their cost, so while
  // it is up this row keeps only what the box does not cover.
  const row=$('worldActivity'),labels=[],times=new Map(),listed=!!eventWatch.shown
  if(!s.trip&&s.body===(globalThis.groundId||0)){
   // An event the player set off has its own bar with a Cancel button.
   const event=!eventWatch.barred&&!alpine.belowRock(s)&&globalThis.worldEvents?.activity,source=alpine.waterSources?.(s)
   // Keep its clock running while the box shows it.
   if(source)eventWatch.since(source.split(' · ')[0])
   // The diagnostics tool has the full card of the event next to you.
   const told=globalThis.fieldPhone?.telling||''
   if(!listed){
    if(event&&!weather.startsWith(event)){labels.push(event);times.set(event,worldEvents.timing)}
    if(globalThis.wildfire?.burning&&event!=='Fire'&&told!=='fire'){labels.push('Fire');times.set('Fire',wildfire.timing)}
    // A named water event already says what the water is doing.
    const work=alpine.hydro()?.waterSignals?.()||0
    if(told.startsWith('water')){}
    else if(source)labels.push(source)
    else if(work&8)labels.push('Flood leveling')
    else if(work&3)labels.push(work&2?'River flow':'Water leveling')
    else if(work&4)labels.push('Tunnel flow')
    if(!s.body)globalThis.atmosphere?.appendActivity?.(labels,times)
    if(source?.startsWith('Runoff')&&labels.at(-1)==='Runoff')labels.pop()
   }else if(!s.body&&globalThis.atmosphere?.runoffSites?.length)labels.push('Runoff')
  }
  const lines=labels.map(label=>{
   const name=label.split(' · ')[0]
   return [label,eventWatch.span(times.has(name)?times.get(name):eventWatch.since(name))]
  }),text=lines.flat().join('')
  if(row.textContent!==text)row.replaceChildren(...lines.flatMap(([label,time])=>[lineElement('b',label),lineElement('small',time)]))
  if(row.hidden!==!text)row.hidden=!text
 }
 // The time sits on its own line, so the name keeps its place.
 function stormTag(tag,name,timing){
  const time=eventWatch.span(timing),text=name+(time)
  if(tag.textContent===text)return
  const small=lineElement('small',time)
  tag.replaceChildren(name,small)
 }
 function hud(){
  const id=stormKind(s),l=stormLevel(s,id),tag=$('severe')
  // Weather needs air. Only the Earth and worlds like it have any.
  tag.hidden=s.body!==(globalThis.groundId||0)||!!s.body&&kind(s.body)!==11||!!s.trip||s.h>3600||id<3||alpine.belowRock(s)
  if(!tag.hidden){
   stormTag(tag,forecasts[id]+'  ·  Lv '+l,stormTiming(s))
   tag.classList.toggle('extreme',l>=4)
  }
  // An event the player set off is in its own bar, and a quake is in the
  // Running events box while that is up.
  const barred=eventWatch.barred
  if(barred&&s.eventStorm)tag.hidden=true
  if(motionFx.level&&!eventWatch.shown&&!(barred&&motionFx.called)){
   tag.hidden=false;stormTag(tag,'Earthquake  ·  Lv '+motionFx.level,motionFx.timing)
   tag.classList.toggle('extreme',motionFx.level>=4)
  }
  showActivity(performance.now(),tag.hidden?'':tag.textContent)
  const close=s.walk&&s.ship&&surfaceDelta(s,s.ship.lat,s.ship.lon)[2]<=17
  $('exit').classList.toggle('nearShip',!!close||!!s.riding||!!s.rover||canSkydive(s))
  $('condition').classList.toggle('alert',!!$('damage').textContent)
  $('auto').classList.toggle('prompt',!!(!s.walk&&!s.trip&&(s.landed||s.auto||s.launch||s.h<90)))
 }
 // The list view of the same looks, drawn when the page opens.
 function lookList(){
  const grid=$('lookGrid')
  if(!grid||!globalThis.characterLooks)return
  grid.replaceChildren(...characterLooks().map(l=>{
   const b=document.createElement('button')
   if(l.art)b.append(l.art)
   b.append(l.name);b.setAttribute('aria-pressed',String(l.worn))
   b.onclick=()=>{wearCharacter(l.id);lookList()}
   return b
  }))
 }
 function chooseCharacter(inSettings=false){
  if(!inSettings)menu(true)
  const at=globalThis.pilotStyle
  const items=Array.from(roster.children,(b,i)=>({
   name:b.textContent,art:b.firstElementChild,note:i===at?'Equipped':'Equip',
   choose:()=>{b.click();menu(false);notify(b.textContent+' equipped')}
  }))
  // The first swatch shows the plain suit's light default.
  const swatch=b=>{const i=document.createElement('i');i.className='skinSwatch';i.style.background=b.style.getPropertyValue('--tone')||'linear-gradient(135deg,#f2bda2 50%,#8a5238 50%)';return i}
  const worn=$('skinTones').querySelector('[aria-pressed=true]')
  items.push({name:'Skin',art:worn&&swatch(worn),note:$('skinName').textContent.slice(2),children:Array.from($('skinTones').querySelectorAll('button'),b=>({
   name:b.title,art:swatch(b),readState:()=>b.getAttribute('aria-pressed')==='true'?'Active':null,note:'Skin',
   choose:()=>{b.click();menu(false);notify(b.title+' skin')}
  }))})
  const looks=globalThis.characterLooks?.()||[]
  if(looks.length)items.push({name:'People',art:(looks.find(l=>l.worn)||looks[0]).art,note:looks.find(l=>l.worn)?.name||'Look like someone you meet',
   children:dialPages(looks.map(l=>({name:l.name,art:l.art,note:l.note,readState:()=>globalThis.pilotLook===l.id?'Worn':null,
    choose:()=>{wearCharacter(l.id);menu(false);notify('You look like '+l.name)}})),'people')})
  itemDial.show({title:'Character',items,at:globalThis.pilotLook?items.length-1:at,exit:inSettings?back:()=>menu(false),list:()=>page('pilotPage',null,true)})
 }
 function findAnimal(i){
  category='All';$('spawnSearch').value=''
  menu(true);page('animalsPage',()=>cards[i])
 }
 return {show,hud,page,pages,get current(){return activePage},findAnimal,back,characters:chooseCharacter,eggs(){chooseMode(true);page('animalsPage')}}
})()
