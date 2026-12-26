// The Settings page: one section at a time, each behind its own tab, and one
// choice for the whole picture. Every row belongs to the script that owns the
// setting. This file only shows them. Rows are written in shell.html:
//   <button class="setRow" aria-pressed>  a switch
//   <label class="setRow"> with a select, a checkbox or a slider
//   <button class="setRow go">            opens something
globalThis.settingsPage=(()=>{
 const page=$('optionsPage'),tabs=[...page.querySelectorAll('[role=tab]')],panel=t=>$(t.getAttribute('aria-controls'))
 let open=tabs[0]
 function pick(tab){
  open=tab
  for(const t of tabs){
   t.setAttribute('aria-selected',String(t===tab));t.tabIndex=t===tab?0:-1
   panel(t).hidden=t!==tab
  }
  $('menu').scrollTop=0
  return tab
 }
 for(const t of tabs)t.onclick=()=>pick(t)
 const turn=d=>pick(tabs[(tabs.indexOf(open)+d+tabs.length)%tabs.length])
 const home=el=>tabs.find(t=>panel(t).contains(el))
 // Search and other pages can point at a row in any section.
 function reveal(el){const tab=home(el);if(tab&&tab!==open)pick(tab)}
 const title=el=>{const tab=home(el);return 'Settings'+(tab?' · '+tab.textContent:'')}

 // ---- One choice for the picture ---------------------------------------------
 // `null` leaves it to the computer (try-out.js). A mix the player made is
 // kept, so trying a ready-made choice never loses it.
 const choice=$('pictureChoice'),tip=$('pictureTip'),ownKey='ownPicture'
 const sliders={range:'renderDistance',detail:'detailDistance',tree:'treeDetailDistance',high:'detailHeight'}
 const ready={
  auto:{look:null,up:null,grass:'full',crags:true,smooth:true,range:200,detail:100,tree:250,high:earthBoot.state.mobile?1000:2000},
  smooth:{look:'off',up:'fast',grass:'simple',crags:false,smooth:true,range:110,detail:70,tree:100,high:1000},
  pretty:{look:'on',up:'sharp',grass:'full',crags:true,smooth:true,range:240,detail:140,tree:300,high:3000}
 }
 const about={
  auto:'The game picks what your computer can handle.',
  smooth:'A simpler picture that runs faster. Good for slow computers.',
  pretty:'The richest picture. Needs a good graphics card.',
  own:'Your own choices from the list below.'
 }
 const pressed=id=>$(id).getAttribute('aria-pressed')==='true'
 function now(){
  const q={look:enhanced.automatic?null:enhanced.chosen,up:upscale.automatic?null:upscale.mode,grass:sward.mode,crags:pressed('cragLines'),smooth:pressed('autoGraphics')}
  for(const k in sliders)q[k]=Number($(sliders[k]).value)
  return q
 }
 const same=(a,b)=>Object.keys(b).every(k=>a[k]===b[k])
 const which=q=>Object.keys(ready).find(k=>same(q,ready[k]))||'own'
 function own(){try{return JSON.parse(playerSettings.get(ownKey))}catch{return null}}
 function wear(q){
  if(q.look===null)enhanced.leave();else enhanced.set(q.look)
  if(q.up===null)upscale.leave();else upscale.set(upscale.modes.findIndex(m=>m.id===q.up))
  sward.set(q.grass)
  for(const [k,id] of [['crags','cragLines'],['smooth','autoGraphics']])if(pressed(id)!==q[k])$(id).onclick()
  for(const k in sliders){
   const input=$(sliders[k]);if(Number(input.value)===q[k])continue
   input.value=q[k];input.dispatchEvent(new Event('input',{bubbles:true}))
  }
 }
 function label(){
  const name=which(now())
  // Nothing to go back to until the player has made a mix.
  choice.querySelector('[value=own]').hidden=name!=='own'&&!own()
  choice.value=name;tip.textContent=about[name]
 }
 choice.onchange=()=>{
  const to=choice.value,q=now()
  if(which(q)==='own')playerSettings.set(ownKey,JSON.stringify(q))
  const next=ready[to]||own();if(next)wear(next)
  label()
 }
 for(const type of ['click','input','change'])$('setPicture').addEventListener(type,e=>{if(e.target!==choice)label()})
 label()
 return {show:label,turn,reveal,title,get tab(){return open}}
})()
