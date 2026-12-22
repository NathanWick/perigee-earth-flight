// Read-only movement inspection. No player identifiers, remote edits or save data.
;(()=>{
 const modal=document.createElement('dialog')
 modal.id='inspector'
 modal.innerHTML=`<div class="topLine">NO MAN’S CRAFT <span>ADMIN</span></div>
 <div class="sheetTitle"><h2>Movement &amp; performance</h2><button id="closeAdmin" aria-label="Close admin">×</button></div>
 <div id="runtime"></div>
 <div class="quality"><label for="qualityChoice">World detail</label>
 <select id="qualityChoice"><option value="2">Performance</option><option value="0">Balanced</option><option value="1">High</option></select></div>
 <div class="quality"><label for="surfaceChoice">Earth renderer</label>
 <select id="surfaceChoice"><option value="auto">Automatic</option><option value="gpu">Prefer WebGL 2</option><option value="cpu">Software 3D</option></select></div>
 <p id="qualityNote"></p>
 <a id="benchmark" href="./lab.html" target="_blank" rel="noopener">Run surface benchmark ↗</a>
 <hr><div class="topLine">NEARBY WILDLIFE</div><div id="behaviors"></div>
 <p>Last surface frame, including animals outside your view. Decisions run at staggered intervals. Pets are counted separately.</p>
 <hr><div class="topLine">MOVEMENT WEIGHTS</div><div id="modelReport"></div>
 <p>Paths, habitats and group behavior are procedural. No other creature or NPC movement weights are loaded.</p>
 <button id="backGame">Resume game</button>`
 document.body.append(modal)
 let wasPaused=false
 const state=earthBoot.state
 function fill(id,entries){
  $(id).replaceChildren(...entries.map(([name,value])=>{
   const row=document.createElement('div'),item=document.createElement('span'),val=document.createElement('strong')
   item.textContent=name;val.textContent=value;row.append(item,val);return row
  }))
 }
 function setQuality(level){
  state.level=level
  $('qualityChoice').value=String(level)
  $('surfaceChoice').value=state.surface
  if(state.mobile){
   const pixels=(alpine.accelerated?[700,1000,430]:[240,380,160])[level]
   $('qualityNote').textContent='Mobile · Single display canvas · Up to '+pixels+'k surface pixels. Detail changes apply on resume. Renderer changes apply on reload.'
  }else $('qualityNote').textContent=alpine.accelerated?['Balanced terrain and up to 2.16 million pixels.','Full terrain density and up to 3.6 million pixels.','Coarser terrain, simpler distant animals and up to 720,000 pixels.'][level]+' Balanced and Performance scale the world resolution to limit dropped frames. High keeps fixed detail. Renderer changes apply on reload.':'Software 3D keeps the same resolution budget in motion. High uses a fixed scale. Balanced and Performance adapt to sustained frame load. '+(state.switched?'Automatic mode detected slow frames. ':'')+'Renderer changes apply on reload.'
  $('benchmark').href='./lab.html?quality='+level
 }
 function display(){
  const m=state.model
  fill('runtime',[['Surface',alpine.accelerated?'WebGL 2':'Software'],['Flight resolution',state.flightSize||'—'],['Surface resolution',(state.surfaceSize||'—')+(state.level===1?' · fixed':' · adaptive')],['Earth setup',state.started.toFixed(0)+' ms · '+state.prep],['WASM allocation',(state.wasm/1048576).toFixed(1)+' MiB'],['Scene rate',$('renderer').textContent],['20s median / p95',state.pacing||'Measuring…'],['20s update & draw (main thread)',state.mainMs?state.mainMs.toFixed(1)+' ms':'Measuring…']])
  const stats=alpine.wildlifeStats()
  const names=['Resting','Exploring','Feeding','Going home','Fleeing','Sheltering','Alert','Stalking','Chasing','Regrouping','Investigating','Recovering','Traveling']
  const visible=stats&&s.body===0&&s.h<210&&!s.trip
  fill('behaviors',visible?[
   ['Wild animals',stats[0]],['Decisions this frame',stats[1]],
   ...names.map((name,i)=>[name,stats[2+i]]).filter(([,n])=>n>0),
   ['Your companions',$('petCount').textContent==='Adopt'?'0':$('petCount').textContent]
  ]:[['Wildlife','No nearby surface sample']])
  fill('modelReport',m?[
   [m.name,state.reason],['File',m.file+' · '+m.bytes+' B'],['Model',m.method],['Parameters',m.weights+' × float32'],['Outputs',m.outputs.join(', ')],
   ['Training source',m.source],['Fit / held out',m.train+' / '+m.validation+' poses'],
   ['Hoof position RMSE',m.rmseCm+' cm · procedural '+m.oldCm+' cm'],
   ['Runtime use',state.count().toLocaleString()+' pose evaluations'],['SHA-256',m.sha256]
  ]:[['No active weight files',state.reason]])
  if(m){
   const p=document.createElement('p')
   p.textContent='Synthetic test cycles only. No animal recordings were used. Red deer use this stride up close. Elk share the scaled model, without separate training. Distance traveled sets the stride phase.'
   $('modelReport').append(p)
  }
 }
 let timer
 function show(){
  if(!started||modal.open)return
  wasPaused=paused
  if(!paused)menu(true)
  $('menu').close()
  setQuality(state.level);display();modal.showModal()
  timer=setInterval(display,1000)
 }
 function close(resume){
  clearInterval(timer);modal.close()
  menu(!resume&&wasPaused)
 }
 $('adminButton').onclick=show
 $('closeAdmin').onclick=()=>close(false)
 $('backGame').onclick=()=>close(true)
 $('surfaceChoice').onchange=e=>{
  state.surface=e.target.value
  try{(globalThis.worldVault||localStorage).setItem('perigee.surface',state.surface)}catch{}
 }
 $('qualityChoice').onchange=e=>{
  setQuality(Number(e.target.value))
  try{(globalThis.worldVault||localStorage).setItem('perigee.quality1',String(state.level))}catch{}
 }
 modal.oncancel=e=>{e.preventDefault();close(false)}
 window.addEventListener('keydown',e=>{
  if(e.code==='F8'&&!e.repeat){
   e.preventDefault();e.stopImmediatePropagation()
   if(modal.open)close(false);else show()
  }else if(modal.open)e.stopImmediatePropagation()
 },true)
})()
