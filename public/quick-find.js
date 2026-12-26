// Search is a view onto the current menus. Build it only on demand and leave
// execution, confirmation, availability and inventory to the original owners.
globalThis.quickFind=(()=>{
 const box=$('quickFind'),input=$('searchInput'),list=$('findRows')
 const fold=value=>value.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()
 const aliases={
  buggy:'vehicle truck car cybertruck',ski:'watercraft jetski',front:'tractor plow',tractor:'plow farming',takeMe:'self driving autopilot drive there destination zoo tour ride',flyMe:'autopilot destination scenic trip around earth cabin',leveler:'bulldozer dozer grader flat ground foundation level terrain',
  left:'companion friend',marker:'waypoint pin ping flag mark place compass point here',fieldGuide:'animals wildlife rolodex animal picker spawn eggs adopt track plants quests wildlife log',up:'teleport fast travel planets map places towns zoo',time:'clock sky date calendar speed',giants:'titans summon worm sandworm dragon pterodactyl bird flying',wings:'fly jetpack suit',ride:'ride animal climb on dragon roof shoulders tree vantage',right:'multiplayer online join invite',view:'camera first third person',character:'skin outfit avatar toon create creator custom',
  sound:'volume audio mute',musicVolume:'soundtrack song quiet sound off',god:'map disasters asteroid meteor',garden:'hoe plant farm crops seeds soil wetness',
  options:'preferences',websiteButton:'homepage web page guide how to play games simulations builds site',pickGame:'play minigame simulation event choose select',restartGame:'restart reset replay again simulation',fps:'performance frames',craft:'build workbench crafting',down:'spaceship',sprint:'run speed',
  controlGuide:'control guide hints help',targetTint:'target outline highlight',clearHands:'clear view empty hands immersion',questFilms:'quest cinematics',villageFolk:'village trolls people',gameFlight:'flying in games',steady:'reduce shake comfort motion sickness',pictureChoice:'graphics quality fps slow fast lag performance preset',detailDistance:'graphics high detail distance',treeDetailDistance:'graphics tree distance',vehicleGravity:'vehicle gravity car moon mars',truckGrapple:'grapple suspension cybertruck',sprintSpeed:'walk sprint run speed super',airSprint:'flight sprint fly speed',powerLayout:'god mode layout',divineHands:'god mode hands',loadGuide:'timber balance supports wood',restart:'return to earth home reset',menuSound:'volume audio mute',
  refreshGame:'reload restart tab update new version latest build',
  cragLines:'graphics mountain peak ridge cliff crag rock outline jagged rugged',grassSetting:'graphics grass meadow prairie field lawn flowers blades density',enhancedLook:'graphics quality pretty beautiful realistic lighting clouds grass shaders',lookCompare:'graphics fps speed benchmark performance enhanced',
  autoGraphics:'slow fps lag performance quality weak computer',upscaleMode:'fps performance sharp blurry resolution fsr dlss pixels graphics',renderDistance:'graphics render distance',detailHeight:'graphics zoom altitude far god view flying zoo textures',petZoc:'pet zoc companions zone follow distance',pilotPage:'character creator create toon avatar custom skins skin tone color hands hair face',
  fieldPage:'experiments playground',waterPage:'water physics',gearPage:'tools',weatherPage:'sky climate'
 }
 let entries=[],visible=[],index=0,held=0,again=0,pad,labels,recalled=false
 // The last search belongs to this browser, not to any world's save.
 const lastKey='nmc.lastSearch'
 function focus(el){
  if(!el||el.disabled)return false
  for(let p=el.parentElement;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true
  globalThis.settingsPage?.reveal(el)
  if(!el.getClientRects().length)return false
  el.classList.add('foundControl')
  el.addEventListener('blur',()=>el.classList.remove('foundControl'),{once:true})
  el.focus({preventScroll:true});el.scrollIntoView({block:'center',inline:'nearest'})
  return true
 }
 function picture(b){
  const art=b.querySelector('svg,.portrait,.panorama,.pilotPortrait,img')
  if(art)return art
  if(b.dataset.icon){const icon=document.createElement('i');icon.dataset.icon=b.dataset.icon;return icon}
 }
 function controls(){
  const items=[]
  const drawers={hangar:'Ship setup',party:'Co-op',bonds:'Companions',reserves:'Travel'}
  const selector='#menu button,#menu label,#menu summary,#hangar button,#hangar label,#party button,#petActions button,#petExtras button,#zooFeature button,#civicTrips button'
  for(const b of document.querySelectorAll(selector)){
   if(b.closest('#changesPage,#worldShelf,#grades')||b.dataset.page===''||b.role==='tab'||b.id==='menuBack'||b.hidden)continue
   const el=b.tagName==='LABEL'?b.control:b
   if(!el)continue
   const root=b.closest('.menuPage'),id=root?.id||'',drawer=b.closest('#hangar,#party,#bonds,#reserves')?.id
   const text=b.cloneNode(true)
   for(const extra of text.querySelectorAll('kbd,output,small,em,svg,i'))extra.remove()
   const name=(text.querySelector('strong')?.textContent||text.textContent.trim()||b.getAttribute('aria-label')||b.title||'').replace(/\s+/g,' ').trim()
   if(!name||name.length<2||name==='Back'||name.length>96)continue
   const section=drawers[drawer]||(id==='optionsPage'?settingsPage.title(b):playMenu.pages[id])||'Menu'
   const reason=el.disabled?'Unavailable here':b.closest('[data-foot][hidden]')?'On foot only':b.closest('[data-fly][hidden]')?'Board the ship first':
    id==='giantsPage'&&$('browseGiants').disabled?'Near Earth only':id==='waterPage'&&(s.body||0)!==(globalThis.groundId||0)?'Land first':''
   items.push({name,section,tags:[aliases[id],aliases[el.id],b.title,b.querySelector('small')?.textContent].join(' '),art:()=>picture(b),reason,
    choose:()=>{
     if(drawer){openPanel(drawer,true);if(b.closest('#petExtras')&&$('petExtras').hidden)$('petMore').click();focus(el);return}
     menu(true)
     if(b.dataset.page)b.click()
     else playMenu.page(id,el)
    }})
  }
  return items
 }
 function catalog(wheel){
  const seen=new Set(wheel.map(x=>fold(x.name)))
  const items=[...wheel,...(globalThis.panelDial?.finds?.()||[]).filter(x=>!seen.has(fold(x.name))),...controls().filter(x=>!seen.has(fold(x.name))),...fieldcraft.searchRecipes(),...garden.seeds()]
  // Select a tool or event, but never fire it from a text search.
  for(const b of document.querySelectorAll('button[id^=tool][aria-label]')){
   if(!/^tool\d+$/.test(b.id))continue
   items.push({name:b.getAttribute('aria-label'),section:'Tools',tags:b.id==='tool4'?'gun rifle':'equip',
    reason:s.walk&&!s.rover&&!s.riding&&(s.body||0)===(globalThis.groundId||0)?'':'Explore on foot',art:()=>picture(b),choose:()=>b.click()})
  }
  const god=Array.from($('godTools').children)
  const openTool=i=>{if(!godMode.enter())return false;god[i].click();return true}
  god.slice(0,7).forEach((b,i)=>items.push({name:b.textContent.trim(),section:'God mode',art:()=>picture(b),choose:()=>openTool(i)}))
  worldEvents.options().forEach((name,i)=>items.push({name,section:'God mode · Events',tags:'disaster '+(i?'':'asteroid'),
   art:()=>picture(god[6]),choose:()=>{if(openTool(6))worldEvents.select(i)}}))
  for(const [i,name] of species.entries())items.push({
   name,section:'Field guide',tags:'wildlife animals spawn egg creature adopt track rolodex',
   art:()=>{const pic=document.createElement('i');pic.className='portrait';pic.style.backgroundPosition=(i%12)*100/11+'% '+Math.floor(i/12)*100/11+'%';return pic},
   choose:()=>fieldGuide.open('animals',i)
  })
  for(const [i,[name,tags]] of reserves.entries())items.push({name,tags,section:'Travel · Earth',
   art:()=>{const img=document.createElement('img');img.alt='';img.src='reserve'+i+'.webp?v='+(i?18:90);return img},
   choose:()=>{openPanel('reserves',true);focus($('trails').querySelector('[data-reserve="'+i+'"]'))}})
  for(const id of atlasDestinations())items.push({name:titleOf(id),section:'Travel · Planets',tags:'space orbit',art:()=>glyph(id),
   choose:()=>{choose(id);openPanel('atlas',true);focus($('worldList').querySelector('.selected'))}})
  return items.map(item=>{
   const name=fold(item.name),words=fold([item.section,aliases[item.tags],item.tags].join(' '))
   return {...item,key:name,words:name+' '+words}
  })
 }
 function select(next){
  if(!visible.length)return
  list.children[index]?.setAttribute('aria-current','false')
  index=(next+visible.length)%visible.length
  const row=list.children[index]
  row.setAttribute('aria-current','true')
  input.setAttribute('aria-activedescendant',row.id)
  row.scrollIntoView({block:'nearest'})
 }
 function refresh(){
  const q=fold(input.value),terms=q.split(' ')
  const score=e=>e.key===q?0:e.key.startsWith(q)?1:e.key.includes(q)?2:3
  visible=entries.filter(e=>terms.every(t=>e.words.includes(t)))
  if(q)visible.sort((a,b)=>score(a)-score(b)||Number(!!a.reason)-Number(!!b.reason))
  $('findTotal').textContent=visible.length+' found'
  list.replaceChildren();index=0;list.scrollTop=0;input.removeAttribute('aria-activedescendant')
  if(!visible.length){list.append(lineElement('p','No matches. Try a shorter name.'));return}
  // Keep the full result set navigable without rendering hundreds of
  // recipe previews and animal portraits on each keystroke.
  appendRows()
  select(0)
 }
 function appendRows(){
  const start=list.children.length
  visible.slice(start,start+16).forEach((item,j)=>{
   const i=start+j,row=document.createElement('button'),thumb=document.createElement('span'),text=document.createElement('span')
   row.id='findRow'+i;row.type='button';row.tabIndex=-1
   const art=menuPicture(item)
   // Inline SVG comes from the game's own recipe and seed renderers.
   if(typeof art==='string'){thumb.innerHTML=art;thumb.firstElementChild?.classList.add('art')}
   else if(art){const copy=art.cloneNode(true);copy.removeAttribute('id');thumb.append(copy)}
   else thumb.textContent=item.name.slice(0,1)
   text.append(lineElement('strong',item.name),lineElement('small',item.section))
   row.append(thumb,text,lineElement('small',item.reason||item.note||'›'))
   row.setAttribute('aria-disabled',String(!!item.reason))
   row.onclick=()=>{select(i);accept()}
   list.append(row)
  })
 }
 list.onscroll=()=>{if(list.scrollTop+list.clientHeight>=list.scrollHeight-120)appendRows()}
 function step(d){
  if(!visible.length)return
  const next=Math.max(0,Math.min(index+d,visible.length-1))
  if(next>=list.children.length)appendRows()
  select(next)
 }
 // Which characters can come next and still find something.
 function nextLetters(){
  const letters=new Set(),term=/\s$/.test(input.value)?'':fold(input.value).split(' ').at(-1)
  for(const {words} of visible)for(let at=words.indexOf(term);at>=0&&at+term.length<words.length;at=words.indexOf(term,at+1))letters.add(words[at+term.length])
  return letters
 }
 function type(){padText.open(input,{fresh:recalled,live:{next:nextLetters,step,choose:accept}});hints()}
 function close(){
  try{localStorage.setItem(lastKey,input.value.trim())}catch{}
  padText.dismiss();box.close()
  list.replaceChildren();entries=[];visible=[];held=0
  menu(false)
 }
 function accept(){
  const item=visible[index]
  if(!item||item.reason)return
  close();item.choose()
 }
 function open(wheel,withPad,legend){
  pad=withPad;labels=legend
  menu(true)
  entries=catalog(wheel)
  $('menu').close();box.showModal()
  input.value='';try{input.value=localStorage.getItem(lastKey)||''}catch{}
  // Offer it as if selected, so typing starts a new search.
  recalled=!!input.value;input.classList.toggle('recalled',recalled)
  input.focus();input.select();refresh()
  if(pad)type()
  hints()
 }
 function hints(){
  $('findKeys').textContent=!pad?'↑ ↓  Browse     Enter  Choose     Esc  Close':labels($('padText')?'A  Type     X  Erase     RB  Space     RT  Choose     Y  Results':'↑ ↓  Browse     A  Choose     X  Type     B  Close')
 }
 input.oninput=()=>{recalled=false;input.classList.remove('recalled');refresh()}
 box.oncancel=e=>{e.preventDefault();close()}
 $('findClose').onclick=close
 box.onkeydown=e=>{
  e.stopPropagation()
  if(e.key==='Escape'){e.preventDefault();close();return}
  if(e.target!==input)return
  if(['ArrowDown','ArrowUp','Enter'].includes(e.key)){
   e.preventDefault()
   if(e.key==='Enter'){if(!e.repeat)accept()}
   else step(e.key==='ArrowDown'?1:-1)
  }
 }
 function move(now,pressed,btn,x,y){
  if(!box.open)return false
  if(!pad){pad=true;hints()}
  if(pressed[1]||pressed[9])close()
  else if(pressed[2])type()
  else if(pressed[0])accept()
  else{
   const d=btn[12]||y<-.55?-1:btn[13]||y>.55?1:0
   if(d&&(held!==d||now>=again)){step(d);again=now+(held===d?125:360)}
   held=d
  }
  return true
 }
 input.onfocus=()=>{if(box.open)hints()}
 return {open,move,focus}
})()
