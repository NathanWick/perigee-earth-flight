// On a phone the world fills the screen. The stick, jump, the tool in hand and
// what it does stay; maps, readouts and hints live in the menu. Anything that
// matters right now (danger, damage, a door, a person) still shows itself.
// The styles are in phone-screen.css under body.clear-view.
globalThis.phoneScreen=(()=>{
 const key='perigee.clearView',body=document.body,touch=matchMedia('(pointer: coarse)')
 const hud=$('hud'),belt=$('belt'),use=$('useItem'),setting=$('clearView')
 let wanted=true
 try{wanted=localStorage.getItem(key)!=='0'}catch{}
 // Notices sit at the top, clear of the hands, instead of in the control dock.
 const note=$('note'),dock=note.parentElement,after=note.nextSibling
 const tool=document.createElement('button'),low=document.createElement('button')
 tool.id='handTool';tool.setAttribute('aria-haspopup','true')
 low.id='trayCrouch';low.setAttribute('aria-label','Crouch')
 low.innerHTML='<svg viewBox="0 0 32 32"><path d="M16 4v17m-7-7 7 7 7-7M6 28h20" fill="none" stroke="#c9f3ee" stroke-width="3"/></svg>'
 hud.append(tool)
 // Aiming at timber offers one action. The rest wait behind this button.
 const more=document.createElement('button')
 more.id='timberMore';more.textContent='•••';more.setAttribute('aria-label','More timber tools')
 more.onclick=()=>more.setAttribute('aria-expanded',String(body.classList.toggle('timber-more')))
 $('joinTools')?.after(more)
 const open=on=>{
  if(body.classList.contains('tray-open')===on)return
  body.classList.toggle('tray-open',on)
  tool.setAttribute('aria-expanded',String(on))
 }
 tool.onclick=()=>open(!body.classList.contains('tray-open'))
 low.onclick=()=>crouch()
 // Each tool answers its own button first, then the tray folds away with the
 // name of the tool, which the picture in the hand already tells.
 belt.addEventListener('click',()=>{if(api.on){open(false);clearNotice();refresh()}})
 addEventListener('pointerdown',e=>{if(!belt.contains(e.target)&&!tool.contains(e.target))open(false)},true)
 let shown=null,seen=-1e9
 function refresh(){
  if(!api.on)return
  if(use.hidden)open(false)
  const held=belt.querySelector('[aria-pressed=true]')||belt.firstElementChild
  if(held.id+held.title!==shown){
   shown=held.id+held.title
   tool.replaceChildren(held.querySelector('svg').cloneNode(true))
   tool.setAttribute('aria-label',held.getAttribute('aria-label')+' · Choose a tool')
  }
  // Empty hands offer a button only with something to chop or mine. It stays
  // a moment longer than the aim does, so a shaky thumb can't make it blink.
  const busy=trail.hand>=0||!!globalThis.garden?.walking,now=performance.now()
  if(!busy&&!use.hidden&&s.walk){
   const target=trail.reach
   if(target){seen=now;if(use.textContent!==target.verb)use.textContent=target.verb}
  }
  body.classList.toggle('can-use',busy||now-seen<500)
  // Up and down matter with wings, in water and in the submarine.
  body.classList.toggle('needs-down',$('wingDown').textContent!=='Crouch')
 }
 function apply(){
  const on=wanted&&touch.matches
  api.on=on
  body.classList.toggle('clear-view',on)
  setting.hidden=!touch.matches
  setting.setAttribute('aria-pressed',String(wanted))
  setting.textContent='Simple phone screen · '+(wanted?'On':'Off')
  if(on){hud.append(note);belt.append(low);refresh()}
  else{open(false);dock.insertBefore(note,after);low.remove()}
 }
 setting.onclick=()=>{
  wanted=!wanted
  try{localStorage.setItem(key,wanted?'1':'0')}catch{}
  apply()
 }
 // A notice without the parts that name a key or a mouse button.
 const keys=/\b([Cc]lick|Space(?! [Ss]tation)|Shift|Ctrl|Enter|Esc|Tab|Backspace|WASD|Left-drag)\b|(^|\b(?:[Pp]ress|[Hh]old|[Uu]se|or|and|then) )[B-Z](?=\s|$)/
 const words=text=>String(text).split(/\s+·\s+/).filter(part=>!keys.test(part)).join(' · ')
 const api={on:false,refresh,words}
 touch.addEventListener?.('change',apply)
 apply()
 setInterval(refresh,120)
 return api
})()
