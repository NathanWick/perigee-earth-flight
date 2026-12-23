// The buttons on this page follow the device in the player's hands. The
// server writes the keyboard name in each <kbd> and keeps the others beside it.
(()=>{
 const store='nmc.guideDevice',keys=[...document.querySelectorAll('kbd[data-pad]')],buttons=[...document.querySelectorAll('[data-device]')]
 // The same names the game uses. See legend in controller.js.
 const sony={A:'×',B:'○',X:'□',Y:'△',RT:'R2',LT:'L2',LB:'L1',RB:'R1',Start:'Options',View:'Create'}
 for(const k of keys)k.dataset.keys=k.textContent
 const name=(k,device)=>device==='keys'?k.dataset.keys:device==='touch'?k.dataset.touch:
  device==='ps'?k.dataset.pad.replace(/\b(A|B|X|Y|RT|LT|LB|RB|Start|View)\b/g,b=>sony[b]):k.dataset.pad
 function show(device){
  for(const k of keys){
   const text=name(k,device),cell=k.closest('dd'),row=cell||k.closest('tr')
   k.textContent=text;k.classList.toggle('path',text.includes('›'))
   // Leave out what this device has no button for.
   if(row){row.hidden=!text;if(cell)cell.previousElementSibling.hidden=!text}
  }
  for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.device===device))
 }
 let chosen=''
 try{chosen=localStorage.getItem(store)||''}catch{}
 if(!buttons.some(b=>b.dataset.device===chosen))chosen=''
 show(chosen||(matchMedia('(hover:none) and (pointer:coarse)').matches?'touch':'keys'))
 for(const b of buttons)b.onclick=()=>{
  chosen=b.dataset.device;show(chosen)
  try{localStorage.setItem(store,chosen)}catch{}
 }
 addEventListener('gamepadconnected',e=>{if(!chosen)show(/054c|playstation|dualshock|dualsense|sony/i.test(e.gamepad.id)?'ps':'xbox')})
})()
