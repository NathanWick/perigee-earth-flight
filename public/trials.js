// Per-world switches. A test herd never enters the companion save or network roster.
const trials=(()=>{
 const defaults={materials:true,timber:true,aerial:true,sound:true,fear:true,falls:true},flags={...defaults},choices=[
 ['materials','Unlimited materials','Solo dev mode · Build and craft for free. Your stored supplies stay yours. Turn off for normal costs.','M7 24C7 10 19 14 26 24S45 38 45 24 33 10 26 24 7 38 7 24Z'],
 ['tools','Standard tools','Dev mode · Plain tools that never wear. Turn off to use grades up to diamond, and wear them down.','M10 40 30 14M14 20Q28 4 46 18L33 15 29 20 21 15Z'],
 ['timber','Whole trees','Trim crowns, cut to length and lift with F / △. Set timber on water to start a raft. Turn off to split trees into logs automatically.','M5 31h40v8H5zM9 26l12-13h-6L25 3l10 10h-5l12 13zM23 26v4m5-4v4M11 31v8m26-8v8'],
 ['noClouds','No clouds','Clear the sky and cloud shadows from orbit to touchdown. Local view only.','M12 33a8 8 0 1 1 2-16 12 12 0 0 1 23 4 6 6 0 0 1 2 12H12M7 6l38 36'],
 ['aerial','Distance haze','A thin blue haze separates distant ridges. Disable for terrain checks.','M4 27l12-14 8 9 9-14 14 19M10 30h33M5 36h25m5 0h11M13 41h24'],
 ['people','Threat response','Aim 5 at a person. Watch their hands, route and witnesses.','M15 36v-9l-6-8m6 8 7-10m-7 12v6m-3-16a3 3 0 1 1 6 0a3 3 0 1 1-6 0M33 34l4-9 5 1 3 6m-9-7-6 3m5-8a3 3 0 1 1 6 0a3 3 0 1 1-6 0'],
 ['sound','Hearing','Shots, crashes, blasts, axes and pickaxes scatter the animals that hear them.','M9 25h6l7-7v15l-7-6H9zm19-6q6 6 0 12m5-16q10 10 0 20m6-24q14 14 0 28'],
 ['fear','Witness reactions','Nearby animals react to hits they see. The animal you hit always reacts.','M6 24Q26 5 46 24Q26 43 6 24ZM20 24a6 6 0 1 0 12 0a6 6 0 1 0-12 0M26 6v4M11 10l3 4m27-4-3 4'],
 ['risk','Pet chase','Solo · Fire 5 with X or click. Same species scatter. +100 per takedown. Switch off to restore pets.','M12 19l5 4h16l5-9 5 2 2 3h-6l-3 10 4 7m-8-7-2 7m3-7H18l-5 7m8-7 2 7M38 14l-5-5m5 5 3-7M9 14l-3-3m3 13H4'],
 ['falls','Impact physics','Hits cause recoil. Keep the last 128 fallen animals for this session.','M6 21h8m-3-6 9 6-9 6m12-7 6 6 10-5 4 7-14 5-8-5zm4 12-3 5m13-7 4 6M7 39h39'],
 ['range','Distant wildlife','Extend the wildlife view from 91 to 150 m. May cost frames.','M5 34l14-21 11 16 6-8 11 13H5Zm9-13 5 2 5-2m9-9a4 4 0 1 0 8 0a4 4 0 1 0-8 0'],
 ['tag','Live capture','Solo. Tag one wild animal with 5, follow it, then L + click within 6 m to adopt.','M8 19v-8h9m18 0h9v8m0 11v8h-9m-18 0H8v-8M19 24l5 5 10-11'],
 ['classic','Classic shading','Compare cloud opacity, hull details and ship vibration.','M26 6l5 14 14 12-15-3-4 9-4-9-15 3 14-12Z M21 36l-2 5m12-5 2 5']
 ]
 const prefs='perigee.trials.v1'
 const saved=JSON.parse(globalThis.worldVault?.getItem(prefs)||'{}')
 for(const [k] of choices)if(typeof saved[k]==='boolean')flags[k]=saved[k]
 const cards=$('labCards'),buttons=[]
 // The standard tools follow the other dev switches until somebody chooses
 // (tool-care.js, which loads later than this).
 const shown=name=>name==='tools'?globalThis.toolCare?.standard(flags)??true:!!flags[name]
 function set(name,on){
  if(flags[name]===on)return
  if(on&&name==='tag')set('risk',false)
  if(on&&name==='risk')set('tag',false)
  flags[name]=on
  globalThis.worldVault?.setItem(prefs,JSON.stringify(flags))
  if(typeof trail!=='undefined')trail.option?.(name,on)
  refresh()
 }
 function refresh(){
  buttons.forEach((b,i)=>{const on=shown(choices[i][0]);b.setAttribute('aria-pressed',on);b.lastChild.textContent=on?'ON':'OFF'})
 }
 for(const [name,title,desc,d] of choices){
  const b=document.createElement('button')
  b.setAttribute('data-trial',name)
  b.innerHTML='<svg viewBox="0 0 52 48" aria-hidden="true"><path fill="currentColor" opacity=".15" d="M0 34 9 22 16 30 30 16 52 36V48H0Z"/><path d="'+d+'" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg><span><strong>'+title+'</strong>'+desc+'</span><b></b>'
  b.onclick=()=>{set(name,!shown(name));$('trialTip').textContent=title+(shown(name)?' enabled':' disabled')+' · Remembered'}
  buttons.push(b);cards.append(b)
 }
 refresh()
 function reset(){
  for(const [k] of choices)if(k!=='tools')set(k,!!defaults[k])
  delete flags.tools
  globalThis.worldVault?.setItem(prefs,JSON.stringify(flags));refresh()
  trail.option('reset',false)
  $('trialTip').textContent='Tests cleared · Default play restored'
 }
 $('endTrial').onclick=reset
 $('runTrial').onclick=()=>{
  if(!s.walk||s.body||room){$('trialTip').textContent='Start the herd test on foot in solo play on Earth.';return}
  reset()
  for(const k of ['risk','falls'])set(k,true)
  trail.option('herd',true);menu(false);trail.select(4)
  notify('8 trial deer · X or click to shoot · C to scope · +100 each')
 }
 globalThis.showTrials=refresh
 return flags
})()
