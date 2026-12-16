// Read-only movement inspection. No player identifiers, remote edits or save data.
;(()=>{
 const modal=document.createElement('dialog')
 modal.id='inspector'
 modal.innerHTML=`<div class="topLine">PERIGEE <span>ADMIN</span></div>
 <div class="sheetTitle"><h2>Movement &amp; performance</h2><button id="closeAdmin" aria-label="Close admin">×</button></div>
 <div id="runtime"></div>
 <div class="quality"><label for="qualityChoice">Surface detail</label>
 <select id="qualityChoice"><option value="2">Performance</option><option value="0">Balanced</option><option value="1">High</option></select></div>
 <p id="qualityNote"></p>
 <a id="benchmark" href="./lab.html" target="_blank" rel="noopener">Run surface benchmark ↗</a>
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
  $('qualityNote').textContent=['Balanced terrain and up to 1.55 million pixels.','Full terrain density and up to 2.55 million pixels.','Coarser terrain, simpler distant animals and up to 720,000 pixels.'][level]+' Resolution and detail update on resume. Antialiasing and orbital textures update next launch.'
  $('benchmark').href='./lab.html?quality='+level
 }
 function display(){
  const m=state.model
  fill('runtime',[['Surface',alpine.accelerated?'WebGL 2':'Software'],['Earth setup',state.started.toFixed(0)+' ms · '+state.prep],['WASM allocation',(state.wasm/1048576).toFixed(1)+' MiB'],['Last frame sample',$('renderer').textContent]])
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
 $('qualityChoice').onchange=e=>{
  setQuality(Number(e.target.value))
  try{localStorage.setItem('perigee.quality1',String(state.level))}catch{}
 }
 modal.oncancel=e=>{e.preventDefault();close(false)}
 window.addEventListener('keydown',e=>{
  if(e.code==='F8'&&!e.repeat){
   e.preventDefault();e.stopImmediatePropagation()
   if(modal.open)close(false);else show()
  }else if(modal.open)e.stopImmediatePropagation()
 },true)
})()
