// Hold requires an actual press. Hover and keyboard focus alone never
// commit. Cancel on a change of sector, page, tab or input device.
const dialHoldMs=780
const dialPress=(()=>{
 let timer,key,pointer,consumed,release
 function clear(){
  clearTimeout(timer);key=pointer=null;release?.();release=null
 }
 function arm(e,select,ms=dialHoldMs,onClear){
  clear();release=onClear
  key=e.code;pointer=e.pointerId
  timer=setTimeout(()=>{
   if(document.hidden||!document.hasFocus())return clear()
   consumed=pointer
   clear();select()
  },ms)
 }
 window.addEventListener('keyup',e=>{if(key===e.code)clear()},true)
 window.addEventListener('pointerdown',()=>{consumed=null;clear()},true)
 window.addEventListener('pointerup',e=>{if(pointer===e.pointerId)clear()},true)
 window.addEventListener('pointercancel',clear,true)
 window.addEventListener('blur',clear)
 window.addEventListener('click',e=>{
  if(consumed!=null&&e.pointerId===consumed){
   consumed=null;e.preventDefault();e.stopImmediatePropagation()
  }
 },true)
 return {arm,clear}
})()
// The radial and list views share the game's recipe, animal and action buttons.
// A short row of examples shares each parent sector. Selecting an
// example opens that category with the item in focus. It never spends
// resources or activates a command without a separate confirmation.
function dialExamples(face,parents,examples,browse){
 const tiles=[]
 parents.forEach((parent,i)=>{
  const samples=examples(parent,i).filter(Boolean).slice(0,parents.length>9?2:3)
  samples.forEach(({name,art,at},j)=>{
   const tile=document.createElement('button')
   tile.type='button';tile.className='dialExample'
   tile.title=name;tile.setAttribute('aria-label',name)
   tile.style.setProperty('--accent',parent.tint)
   const angle=(i+(j-(samples.length-1)/2)*parents.length*(parents.length>9?.039:.036))*2*Math.PI/parents.length
   tile.style.left=50+57.4*Math.sin(angle)+'%'
   tile.style.top=50-57.4*Math.cos(angle)+'%'
   tile.dataset.parent=i
   if(at?.dataset?.favorite==='true')tile.dataset.favorite='true'
   art.removeAttribute('id');tile.append(art)
   tile.onclick=e=>{e.stopPropagation();browse(i,at)}
   tiles.push(tile)
  })
 })
 face.dataset.examples=String(!!tiles.length)
 const layer=document.createElement('div')
 layer.className='dialExamples'
 layer.append(...tiles)
 face.querySelector?.('.dialExamples')?.remove()
 if(tiles.length)face.append(layer)
}
// The map and the pause menu offer the same stations and actions.
function destinationChoices(sites){
 const groups=new Map()
 for(const s of sites){
  s.art?.classList.add('siteArt')
  const name=s.activity?'My areas':s.landmark?'Landmarks':s.sign?'My signs':
   ['basin','valley','breach','overflow','dam'].includes(s.id)?'Floods':
   ['oasis','spring','cave','pond','branch'].includes(s.id)?'Lakes & rivers':'Field tests'
  if(!groups.has(name))groups.set(name,[])
  groups.get(name).push(s)
 }
 if(sites.length<=8)return sites
 return Array.from(groups,([name,group])=>{
  const pages=[]
  for(let i=0;i<group.length;i+=8)pages.push({name:name+' '+(1+i/8),children:group.slice(i,i+8),art:group[i].art})
  return {name,art:group[0].art,children:pages.length>1?pages:group,note:group.length+' places'}
 })
}
// Seed packets provide inline art, recipes and portraits can provide lazy
// artwork. Search and the dial have to resolve the same choices alike.
function menuPicture(option){
 return typeof option.art==='function'?option.art():option.art
}
// Families of any size stay legible as balanced alphabetical rings.
function dialPages(items,unit='choices',most=9){
 const list=items.slice().sort((a,b)=>a.name.localeCompare(b.name))
 if(list.length<=most+2)return list
 const size=Math.ceil(list.length/Math.ceil(list.length/most)),pages=[]
 for(let i=0;i<list.length;i+=size){
  const part=list.slice(i,i+size)
  pages.push({name:part[0].name+' – '+part.at(-1).name,short:part[0].name.slice(0,2)+' – '+part.at(-1).name.slice(0,2),
   children:part,art:part[0].art,note:part.length+' '+unit})
 }
 return pages
}
const itemDial=(()=>{
 const $=id=>document.getElementById(id)
 const dialog=document.createElement('dialog')
 dialog.id='itemDial'
 dialog.setAttribute('aria-labelledby','dialTitle')
 dialog.innerHTML='<header><button type="button" id="dialBack">‹ Back</button><strong id="dialTitle"></strong><button type="button" id="dialList">List view</button></header><div id="dialFace"><div id="dialChoices"></div><button id="dialHub" aria-live="polite"><small></small><strong></strong><span></span></button></div><footer><span id="dialKeys"></span><button id="dialMark" hidden></button><button id="dialAlt"></button></footer>'
 document.body.append(dialog)
 const settings=document.createElement('button')
 settings.type='button'
 settings.id='dialMenu'
 settings.textContent='Menu'
 settings.title='Pause and open the menu (P)'
 settings.onclick=()=>toggleMenu()
 $('dialKeys').parentElement?.append(settings)
 const face=$('dialFace'),hub=$('dialHub'),choices=$('dialChoices')
 const picture=document.createElement('div')
 picture.className='dialSample'
 picture.setAttribute('aria-hidden','true')
 hub.append(picture)
 // A bar for a choice that says how much of it is left (share, 0 to 1).
 const meter=document.createElement('i')
 meter.className='dialMeter'
 hub.append(meter)
 const colors=['#7edaff','#ffa9ca','#ffe183','#bae884','#ffb476','#8cf7d9','#c5aeff','#86e4ff','#ffa685','#e6cf8c','#95d1ff']
 const needle=document.querySelector?.('#padWheel .wheelNeedle')?.cloneNode(true)
 if(needle)face.append(needle)
 face.style.setProperty('--hold-time',dialHoldMs+'ms')
 function arm(e){
  if(items()[index].disabled)return
  dialPress.arm(e,confirm,dialHoldMs,()=>face.dataset.filling='')
  face.dataset.filling='key'
 }
 let config,levels,buttons,index,stickSector=-1,usingPad,held,heldAt,heldKey,task=null
 function stop(){
  held=heldKey=null;face.dataset.filling=''
  dialPress.clear()
 }
 window.addEventListener('blur',stop)
 const current=()=>levels.at(-1)
 const items=()=>current().items
 function pick(i){
  if(index===i||task)return
  stop()
  if(index>=0)buttons[index].removeAttribute('aria-current')
  index=i
  const option=items()[i]
  buttons[i].setAttribute('aria-current','true')
  face.style.setProperty('--aim',360*i/items().length+'deg')
  face.style.setProperty('--key',colors[i%colors.length])
  const badge=buttons[i].firstElementChild
  if(badge)picture.replaceChildren(badge.cloneNode(true))
  hub.children[0].textContent=current().detail||config.detail||current().title
  hub.children[1].textContent=option.name
  const state=buttons[i].dataset.state
  hub.children[2].textContent=state?state+(option.cycleValue?(usingPad?' · R3 Toggle':' · R Toggle'):'')+(option.note?' · '+option.note:''):option.note||(option.children?'Open':'Select')
  hub.disabled=!!option.disabled
  meter.hidden=option.share==null
  // A choice may also be marked without choosing it, such as a pinned recipe.
  const mark=option.mark
  $('dialMark').hidden=!mark
  if(mark)$('dialMark').textContent=(usingPad?pad.legend('R3 '):typeof mobileDisplay!=='undefined'&&mobileDisplay?'':'R ')+mark.name()
  if(!meter.hidden)meter.style.setProperty('--share',Math.max(2,100*option.share)+'%')
 }
 function help(){
  usingPad=typeof pad!=='undefined'&&pad.using
  $('dialKeys').textContent=usingPad?pad.legend('A Select · B Back'+(config.list?' · X '+(config.listName||'List'):'')):'Enter Select · Esc Back'
  $('dialAlt').hidden=!config.alternate
  if(config.alternate)$('dialAlt').textContent=(usingPad?pad.legend('Y '):'')+config.alternate.name
 }
 function badgeFor(opt){
  const image=menuPicture(opt)
  const badge=document.createElement('div')
  badge.className='dialBadge'
  if(typeof image==='string')badge.innerHTML=image
  else if(image)badge.append(image.cloneNode(true))
  else if(opt.icon)badge.dataset.icon=opt.icon
  return badge
 }
 function draw(){
  stop()
  const page=current(),n=page.items.length
  $('dialTitle').textContent=levels.length>1?config.title+'  /  '+page.title:page.title
  $('dialList').hidden=!config.list
  $('dialList').textContent=config.listName||'List view'
  face.style.setProperty('--slice',360/n+'deg')
  const arcs=items().map((_,i)=>colors[i%colors.length]+' '+(360*i/n+1)+'deg '+(360*(i+1)/n-1)+'deg,transparent '+(360*(i+1)/n-1)+'deg '+(360*(i+1)/n+1)+'deg')
  face.style.setProperty('--sectors','from '+(-180/n)+'deg,transparent 0deg 1deg,'+arcs.join(','))
  face.dataset.dense=String(n>8)
  buttons=items().map((opt,i)=>{
   const button=document.createElement('button')
   button.type='button'
   button.setAttribute('aria-label',opt.name+(opt.note?' · '+opt.note:''))
   button.setAttribute('aria-disabled',String(!!opt.disabled))
   const angle=i*Math.PI*2/n
   button.style.setProperty('--tint',colors[i%colors.length])
   button.style.left=50+38.7*Math.sin(angle)+'%'
   button.style.top=50-38.7*Math.cos(angle)+'%'
   button.append(badgeFor(opt))
   const name=document.createElement('span')
   name.textContent=opt.short||opt.name;button.append(name)
   const state=opt.readState?.()
   if(state!=null){
    button.dataset.state=name.dataset.state=typeof state==='boolean'?state?'On':'Off':state
    button.setAttribute('aria-pressed',String(state!==false))
    button.setAttribute('aria-label',opt.name+' · '+name.dataset.state)
   }
   button.onfocus=()=>pick(i)
   button.onclick=()=>{pick(i);confirm()}
   return button
  })
  choices.replaceChildren(...buttons)
  const parents=items().map((opt,i)=>({opt,tint:colors[i%colors.length]}))
  dialExamples(face,parents,({opt})=>{
   if(!opt.children||opt.disabled)return []
   const sample=opt.examples||[0,1,2]
   return sample.map(at=>{
    const child=opt.children[at]
    if(child&&(child.art||child.icon))return {name:opt.name+' › '+child.name,art:badgeFor(child),at}
   })
  },(i,at)=>{pick(i);confirm(at)})
  help();index=-1;pick(page.at||0)
  buttons[index].focus({preventScroll:true})
 }
 let restorePause
 function open(){
  stickSector=-1
  if(!dialog.open){
   dialog.showModal()
   restorePause=itemDial.onOpen?.()
  }
  draw()
 }
 function show(options){
  if(!options.items.length)return
  config=options;levels=[options]
  // Open on an inner ring, with Back leading to the ring around it.
  for(const i of options.path||[]){
   const page=current(),opt=page.items[i]
   if(!opt?.children)break
   page.at=i
   levels.push({title:opt.name,items:opt.children,detail:opt.detail,at:opt.at||0})
  }
  open()
 }
 // A choice that takes a moment, such as a search, reports in the middle of
 // the dial and holds the ring still. Back stops it.
 function begin(opt){
  stop()
  const mine=task={cancel:opt.cancel}
  face.dataset.busy='true'
  hub.children[2].textContent='Starting…'
  opt.run({
   say(text){if(task===mine)hub.children[2].textContent=text},
   fail(text){if(task!==mine)return;endTask();hub.children[2].textContent=text},
   leave(){if(task===mine){task=null;close()}}
  })
 }
 function endTask(){
  const old=task
  task=null;face.dataset.busy=''
  return old
 }
 function stopTask(){
  if(!task)return false
  endTask().cancel?.()
  return true
 }
 function close(){
  stopTask()
  face.dataset.busy=''
  stop()
  dialog.close()
  config=levels=buttons=null
  restorePause?.()
  restorePause=null
 }
 // Pause can interrupt even a nested recipe. Never run its back or
 // selection callback, and discard any partially held confirmation.
 function suspend(){
  if(!dialog.open)return
  current().at=index
  const stack=levels
  close()
  return ()=>{levels=stack;config=stack[0];open()}
 }
 function confirm(example){
  const opt=items()[index]
  if(opt.disabled||task)return
  if(opt.run)return begin(opt)
  if(!opt.cycleValue&&!opt.choose&&!opt.children&&opt.mark)return mark()
  if(opt.cycleValue){
   stop()
   current().at=index
   opt.cycleValue()
   // Stay on the same page, with no extra selection from a held stick.
   if(dialog.open)draw()
   return
  }
  if(opt.children){
   current().at=index
   levels.push({title:opt.name,items:opt.children,detail:opt.detail,at:Number.isInteger(example)?example:opt.at||0})
   draw()
  }else{
   const fn=opt.choose
   close()
   fn()
  }
 }
 function mark(){
  const opt=items()[index]
  if(!opt.mark||task)return
  stop()
  current().at=index
  opt.mark.toggle()
  if(dialog.open)draw()
 }
 function back(){
  if(stopTask()){current().at=index;draw();return}
  if(levels.length>1){levels.pop();draw();return}
  const fn=config.exit
  close();fn()
 }
 // The button that opened this dial also puts it away, from any ring.
 function leave(){
  const fn=config.exit
  close();fn()
 }
 function list(){
  const fn=config.list
  if(fn){close();fn()}
 }
 function alternate(){
  const opt=config.alternate
  if(opt){close();opt.choose()}
 }
 $('dialBack').onclick=back
 $('dialList').onclick=list
 $('dialAlt').onclick=alternate
 $('dialMark').onclick=mark
 hub.onclick=confirm
 // The whole wedge is a target, including the gaps between pictures.
 function point(e){
  const rect=face.getBoundingClientRect(),n=buttons.length
  const x=(e.clientX-rect.left)/rect.width-.5,y=(e.clientY-rect.top)/rect.height-.5
  const r=Math.hypot(x,y)
  if(e.target.closest?.('.dialExample')||r<.27||r>.5)return false
  pick((Math.round(Math.atan2(x,-y)*n/(2*Math.PI))+n)%n)
  return true
 }
 face.onpointermove=e=>{if(e.pointerType!=='touch'||e.buttons)point(e)}
 face.onpointerdown=e=>{
  if(e.button!==0)return
  if(point(e)||hub.contains(e.target))arm(e)
 }
 face.onpointerleave=dialPress.clear
 face.onclick=e=>{if(dialog.open&&!e.target.closest('button')&&point(e))confirm()}
 dialog.oncancel=e=>{e.preventDefault();back()}
 function step(d){
  pick((index+d+buttons.length)%buttons.length)
  buttons[index].focus({preventScroll:true})
 }
 window.addEventListener('keydown',e=>{
  if(!dialog.open)return
  if(e.code==='KeyP'&&!e.shiftKey&&!e.ctrlKey&&!e.metaKey&&!e.altKey)return
  e.stopImmediatePropagation()
  if(e.code==='Tab')return
  e.preventDefault()
  if(e.code.startsWith('Arrow')){
   if(e.repeat)return
   step(e.code==='ArrowUp'||e.code==='ArrowLeft'?-1:1)
   arm(e)
  }
  else if(!e.repeat){
   if(e.code==='Escape'||e.code==='Backspace')back()
   else if(e.code===config.toggle&&!e.shiftKey)leave()
   else if(e.code==='KeyR'&&items()[index].cycleValue)confirm()
   else if(e.code==='KeyR')mark()
   else if(e.code==='KeyL')list()
   else if(e.code==='Enter'||e.code==='Space'){
    if(document.activeElement?.classList?.contains('dialExample'))document.activeElement.click()
    else if(face.contains(document.activeElement))confirm()
    else document.activeElement?.click()
   }
  }
 },true)
 function input(pressed,x,y,look,pitch,now=performance.now(),btn=[]){
  if(!dialog.open)return false
  if(!usingPad)help()
  const [a,b]=Math.hypot(look,pitch)>.48?[look,pitch]:[x,y]
  const amount=Math.hypot(a,b),angle=Math.atan2(a,-b)*buttons.length/(2*Math.PI)
  const sector=Math.round(angle)
  const i=(sector+buttons.length)%buttons.length
  const delta=Math.abs(angle-stickSector)%buttons.length
  const turn=stickSector<0||Math.min(delta,buttons.length-delta)>.59
  if(amount<.36)stickSector=-1
  else if(amount>=.45&&turn){
   stickSector=i;pick(i);heldKey='stick';held=null
   buttons[index].focus({preventScroll:true})
  }
  const arrow=[12,13,14,15,6,7].find(k=>pressed[k])
  if(pressed[1]||pressed[9])back()
  else if(pressed[8]&&config.toggle)leave()
  else if(pressed[2])list()
  else if(pressed[3])alternate()
  else if(pressed[0]||pressed[11]&&items()[index].cycleValue)confirm()
  else if(pressed[11])mark()
  else{
   if(arrow!=null){
    step([12,14,6].includes(arrow)?-1:1)
    heldKey=arrow;held=null
   }
   const steady=heldKey==='stick'?amount>=.58&&i===index:heldKey!=null&&btn[heldKey]
   const opt=items()[index]
   if(!steady||opt.disabled){
    held=null
    if(face.dataset.filling==='pad')face.dataset.filling=''
   }else{
    if(held!==opt){held=opt;heldAt=now}
    const fraction=Math.min(1,(now-heldAt)/dialHoldMs)
    face.style.setProperty('--hold-arc',360*fraction+'deg')
    face.dataset.filling='pad'
    if(fraction===1){stop();confirm()}
   }
  }
  // Recompute in the new ring's coordinate system. A held direction
  // cannot choose a child, and a held confirm cannot fire twice.
  if(dialog.open&&amount>=.36&&heldKey!=='stick'){
   const n=buttons.length
   stickSector=(Math.round(Math.atan2(a,-b)*n/(2*Math.PI))+n)%n
  }
  return true
 }
 return {show,input,stop,suspend,confirm:()=>confirm(),get active(){return dialog.open}}
})()
