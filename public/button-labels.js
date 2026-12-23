// Shows the controller button beside the name of each action that has one.
// Keys are written in Xbox names and turned into the connected controller's
// by pad.legend. The style sheet draws `data-button` after the label, so the
// words themselves, their search and their screen reader names never change.
// Give a new button a line here only if that key really does the same thing.
globalThis.buttonLabels=(()=>{
 const find=id=>document.getElementById(id)
 const god=id=>()=>globalThis.godMode?.active?godMode.button(id):''
 const wideMap=()=>find('miniMap')?.hasAttribute('data-compact')?'':pad.touchpad?'Touchpad':'View'
 const slot=b=>b.previousElementSibling===document.activeElement?'X':''
 // [selector, key or key(element), word in place of a bare ×]
 const rules=[
  ['#menuBack,#menu .menuPage [data-page=""]','B'],
  ['#resumeGame,#pause,#godSettings','Start'],
  ['#godButton','L3 + R3'],
  ['.saveSlot button+button',slot,'Delete'],
  ['#close,#cancelSky,#closeAdmin,#kitExit,.fg-exit,#fixClose,#findClose,#shutBag,#rateClose,#sitesClose,#tableActions [data-close]','B','Close'],
  ['#worldCancel,#quitStudio,#closeReview,#leaveKeep,#later,#geoStop,#census form button,#writeSign form button:last-of-type','B'],
  ['#tableActions [data-grab]','Y'],
  ['#geoSkip','A'],['#geoRide','RB'],
  ['#dialBack','B'],['#dialList','X'],['#dialMenu','Start'],
  ['#kitLeft','LB'],['#kitRight','RB'],
  ['#fixSpeak','X'],
  // On the ground B puts the hoe away. In the air it descends.
  ['#seedDone',()=>!s.wings&&!globalThis.garden?.choosing?'B':'','Done'],
  ['#fieldGuide .fg-pin','A'],
  ['#miniOpen',wideMap],
  ...['godToggle','godSitesToggle','godFly','godRide','godClouds','godHome','godBack','godParent','godLayout','godRepeat','dialCore','godSmall','godBig','godUndo','godApply','godFlow','atlasNext',
   'eventUndo','eventWatch','eventGround','eventOrder','eventRate','eventSpeed','eventHarm','eventCount','eventMap','eventAdd','eventEnd'].map(id=>['#'+id,god(id)]),
  ['#farmPlant',()=>globalThis.garden?.choosing?s.wings&&!globalThis.godMode?.active?'':'B':globalThis.godMode?.active?'A':'RT']
 ]
 // Help written for a keyboard, with its controller version in the page.
 const sentences=new Map()
 let list=[],due=0,shown=false
 // Most of these are in the page from the start. Pages and save slots that
 // are built later are picked up within half a second.
 function collect(now=performance.now()){
  due=now+500
  list=rules.flatMap(([where,key,word])=>[...document.querySelectorAll(where)].map(e=>({e,key,word})))
 }
 function write(e,name,value){
  if(value){if(e.getAttribute(name)!==value)e.setAttribute(name,value)}
  else if(e.hasAttribute(name))e.removeAttribute(name)
 }
 function clear(){
  for(const e of document.querySelectorAll('[data-button],[data-word]')){e.removeAttribute('data-button');e.removeAttribute('data-word')}
  for(const [e,text] of sentences)e.textContent=text
 }
 function refresh(now=performance.now()){
  if(!pad.using){if(shown){shown=false;clear()}return}
  if(!shown||now>due)collect(now)
  if(!shown)for(const e of document.querySelectorAll('[data-pad-text]')){
   if(!sentences.has(e))sentences.set(e,e.textContent)
   e.textContent=pad.legend(e.dataset.padText)
  }
  shown=true
  for(const {e,key,word} of list){
   const k=typeof key==='function'?key(e):key
   write(e,'data-button',k&&pad.legend(k));write(e,'data-word',word)
  }
 }
 // One small tag follows the highlighted control and says how to press it.
 // It floats above every dialog and never takes part in their layout.
 const tag=document.createElement('div')
 tag.id='pressTag';tag.setAttribute('aria-hidden','true')
 let host=null
 if(tag.showPopover){tag.popover='manual';document.body.append(tag)}
 // These have their own layout, or name the button in a line of their own.
 const own='#film,#fieldGuide,#quickFind,#siegeHall,[data-button]'
 function press(){
  const e=pad.using&&document.activeElement
  const at=e&&e!==document.body&&e.closest?.('dialog[open],#drawer')
  if(!at||e.closest(own)||e===at||e.checkVisibility?.()===false)return ''
  const steps=['range','number','datetime-local'].includes(e.type)||e.tagName==='SELECT'||e.id==='petName'
  return steps?'← →':pad.legend('A')
 }
 function follow(){
  if(!tag.showPopover)return
  const text=press()
  if(!text){if(host){host=null;tag.hidePopover()}return}
  const e=document.activeElement,at=e.closest('dialog[open],#drawer'),r=e.getBoundingClientRect(),frame=at.getBoundingClientRect()
  // A control scrolled out of its panel takes its tag with it.
  if(r.bottom<frame.top+4||r.top>frame.bottom-4){if(host){host=null;tag.hidePopover()}return}
  if(tag.textContent!==text)tag.textContent=text
  if(host!==at){if(host)tag.hidePopover();host=at;tag.showPopover()}
  const place='translate('+Math.round(Math.min(innerWidth-22,r.right-5))+'px,'+Math.round(Math.max(12,r.top+4))+'px) translate(-50%,-50%)'
  if(tag.style.transform!==place)tag.style.transform=place
 }
 function tick(now){
  if(!document.hidden){refresh(now);follow()}
  requestAnimationFrame(tick)
 }
 requestAnimationFrame(tick)
 return {refresh,collect,rules}
})()
