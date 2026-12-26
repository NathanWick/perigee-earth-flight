// A save contains the player's changes and simulation state, never a copy
// of the continental rasters, the renderer heap, or a multiplayer room.
globalThis.worlds=(()=>{
 const vault=worldVault,by=id=>document.getElementById(id)
 // A planet from the World builder, kept on a shelf of its own (world-vault.js).
 const kept=!!globalThis.builtWorld&&vault.lasting
 let loaded=false,suspended=false,switching=false,busy=false,flushing=false,timer,mode
 let lastError='',lastSolo
 const title=()=>{by('worldLabel').textContent=globalThis.simWorld?'Simulation · Temporary':kept?builtWorld.name:globalThis.ownWorld?'Game · Temporary':globalThis.devWorld?'Dev · Temporary':vault.current.name}
 const status=text=>{by('worldMessage').textContent=text}
 const when=t=>t?new Date(t).toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}):'Unsaved'
 const solo=()=>!globalThis.fieldSession&&loaded&&!suspended&&!room&&!switching&&!globalThis.voyage?.waiting
 const error=e=>e.name==='QuotaExceededError'?'Storage full. Export a backup file now.':e.message||'Could not save your world.'
 function report(e){
  const message=error(e)
  if(lastError!==message)notify(message)
  lastError=message;status(message);by('worldLabel').textContent='Save failed · Open for details'
 }
 function waterSnapshot(){
  const m=alpine.hydro(),blocks=[]
  for(let k=0;k<8;k++){
   const n=m.saveWater(k)
   if(!n&&!k)return null
   blocks.push(new Uint8Array(m.memory.buffer,m.waterPort(),n*32).slice())
  }
  return blocks
 }
 function resumeWater(blocks){
  globalThis.eventWatch?.release()
  if(!blocks)return
  const m=alpine.hydro()
  for(let k=0;k<8;k++){
   const a=blocks[k]
   if(!(a instanceof Uint8Array)||a.length%32||a.length>131072*32)throw Error('Damaged water record')
   new Uint8Array(m.memory.buffer,m.waterPort(),a.length).set(a)
   if(!m.loadWater(k,a.length/32))throw Error('Water record could not be applied')
  }
  m.loadWater(8,0)
 }
 const scalars=q=>Object.fromEntries(Object.entries(q).filter(([,v])=>typeof v==='boolean'||Number.isFinite(v)))
 // A built world is never in the save of another. Somebody on the way to one is saved where
 // the flight began.
 function beforeTrip(q){
  const b=q.trip,out={...q,body:0,trip:null,v:0,vel:[0,0,0],thrust:0}
  if(b?.suit)out.jump=b.h
  setGeo(out,b?b.lat:HOME_LAT,b?b.lon:HOME_LON,b?b.yaw:0,b&&!b.suit?b.h:0)
  return out
 }
 function pilot(q){
  if(q.body===10||q.trip?.to===10)q=beforeTrip(q)
  const out=scalars(q)
  for(const k of ['pos','vel','nose','columnTarget'])if(Array.isArray(q[k])&&q[k].length===3&&q[k].every(Number.isFinite))out[k]=[...q[k]]
  for(const k of ['ship','trip','landingPlan','departure','homing','duskCruise','exitHop','skydive'])if(q[k])out[k]=scalars(q[k])
  const waiting=q.pod&&globalThis.dropPod?.entry(q.pod)
  if(waiting)out.pod=waiting
  // Re-evaluate the path and pad clearance when resuming a return flight.
  if(out.homing)out.homing={emergency:!!out.homing.emergency}
  return out
 }
 function validate(r){
  if(!r)return
  globalThis.garden?.validate(r.garden)
  if(typeof buggy!=='undefined')buggy.validate?.(r.vehicles)
  const q=r.player,geo=o=>o&&Math.abs(o.lat)<=1.571&&Math.abs(o.lon)<=4*Math.PI&&Number.isFinite(o.yaw)
  if(q.skydive){
   const d=q.skydive
   if(!q.walk||q.body||!['lat','lon','floor','time','z','bank','load','inflation'].every(k=>Number.isFinite(d[k]))||
     Math.abs(d.lat)>1.571||Math.abs(d.lon)>4*Math.PI||d.inflation<0||d.inflation>1)throw Error('Invalid skydive')
  }
  if(!geo(q)||!validBody(q.body)||!['h','v','pitch','time'].every(k=>Number.isFinite(q[k]))||
     !['pos','vel','nose'].every(k=>Array.isArray(q[k])&&q[k].length===3&&q[k].every(x=>Number.isFinite(x)&&Math.abs(x)<1e18))||
     (q.walk&&!geo(q.ship))||q.trip&&(!validBody(q.trip.from)||!validBody(q.trip.to)||!geo(q.trip)||!(q.trip.duration>0))||
     !Array.isArray(r.seen)||r.seen.length>10000||!r.sky||!(r.sky.utc>=Date.UTC(1800,0)&&r.sky.utc<Date.UTC(2301,0))||!Number.isFinite(r.sky.speed))
   throw Error('Invalid pilot or clock data. Your world is unchanged.')
 }
 function capture(){
  flushing=true
  try{
   fieldcraft.flush();trail.flush();companions.flush()
   globalThis.plumbing?.save?.();globalThis.atmosphere?.save?.();globalThis.cargo?.save?.();globalThis.marketTrip?.save?.();globalThis.farmland?.save?.();globalThis.scenes?.save?.();globalThis.games?.keepLives?.()
   return {groundId:vault.current.groundId,sites:vault.current.sites,streams:[1,2].includes(vault.current.streams)?vault.current.streams:0,entries:vault.snapshot(),water:waterSnapshot(),runtime:{
    player:pilot(globalThis.games?.before(s)||s),hull:flightDeck.condition,firstPerson,sound:audio,
    seen:[...sightings],sky:{utc:skyTime.utc,speed:skyTime.speed,follow:skyTime.follow,figures:skyTime.figures},
    driving:!!s.rover,vehicles:typeof buggy!=='undefined'?buggy.snapshot?.():undefined,garden:globalThis.garden?.snapshot(),flood:waterLab.snapshot()
   }}
  }finally{flushing=false}
 }
// A shared-world save holds the player. Terrain and water belong to the room.
 function traveller(){
  return {player:pilot(globalThis.games?.before(s)||s),hull:flightDeck.condition,firstPerson,sound:audio,seen:[...sightings],
   sky:{utc:skyTime.utc,speed:skyTime.speed,follow:skyTime.follow,figures:skyTime.figures},
   driving:!!s.rover,vehicles:typeof buggy!=='undefined'?buggy.snapshot?.():undefined}
 }
 function belongings(){fieldcraft.flush();trail.flush();companions.flush();return vault.snapshot()}
 function apply(data,visiting=false){
  const r=data.runtime
  if(r){
   validate(r)
   s=Object.assign(home(),pilot(r.player))
   if(!s.walk&&!s.landed&&!r.player.ship)s.ship=null
   if(!Number.isInteger(s.climate)||s.climate<0||s.climate>=forecasts.length)s.climate=0
   flightDeck.restoreHull(r.hull)
   firstPerson=r.firstPerson!==false
   const {utc,speed,figures}=r.sky
   // A room owns its clock. A returning player brings only themselves.
   if(!visiting)skyTime.set(utc,speed,false,true)
   skyTime.figures=(globalThis.playerSettings?.get('figures')??String(!!figures))==='true'
   sightings.clear();scanMask=0;extraSightings.clear();newSights=[]
   for(const id of r.seen)if(Number.isInteger(id)&&id>=0&&id<1000000)sight(id,true)
   if(!visiting)waterLab.restore(r.flood)
  }
  if(!visiting)globalThis.garden?.restore(r?.garden)
  if(typeof buggy!=='undefined')buggy.restore?.(r?.vehicles,r?.driving===true)
  if(!visiting)globalThis.dropPod?.recall(s,vault.current.id)
  resumeWater(data.water)
 }
 function soundOn(e){
  if(!e.isTrusted||e.code==='KeyM'||e.target.closest?.('#sound,#menuSound'))return
  wakeAudio()
 }
 window.addEventListener('pointerdown',soundOn,true)
 window.addEventListener('keydown',soundOn,true)
 window.addEventListener('touchend',soundOn,true)
 function restore(){
  const arrival=globalThis.account?.shared&&account.arrival
  if(arrival||!suspended&&!room){
   try{if(arrival)apply({runtime:arrival},true);else apply(vault.current)}catch(e){
    lastError=e.message+' · Restored the saved terrain and pack. Check your position.'
    setTimeout(()=>notify(lastError),950)
   }
  }
  loaded=true;title()
  if(!suspended&&!room)globalThis.marketTrip?.restore?.()
 }
 function saved(w){
  lastError='';title()
  by('worldStatus').textContent='Saved here · '+when(w.updated)
  globalThis.account?.saved()
  return w
 }
 function save(name,mark=false){
  if(!solo())return Promise.reject(Error('Return to solo play to save a world.'))
  clearTimeout(timer)
  return vault.commit(capture(),name,mark).then(saved)
 }
 function auto(){
  if(!solo()||busy||globalThis.earthStudio?.active)return
  try{save().catch(report)}catch(e){report(e)}
 }
 vault.onChange=()=>{
  if(!solo()||flushing||busy)return
  clearTimeout(timer);timer=setTimeout(auto,850)
 }
 setInterval(()=>{if(!document.hidden&&!paused)auto()},12000)
 window.addEventListener('pagehide',auto)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)auto()})
 function pauseSolo(){
  if(suspended)return
  globalThis.voyage?.drop()
  if(solo()){
   lastSolo=capture()
   vault.commit(lastSolo).then(saved,report)
  }
  suspended=true;vault.active=false
  return lastSolo?.water
 }
 function resumeSolo(){
  if(!suspended)return
  suspended=false;vault.active=true
  apply(lastSolo||vault.current);lastSolo=null
  displays()
 }
 // Finish every save, this device first, then close the world so that
 // nothing writes to it again while the page reloads.
 async function settle(){
  globalThis.voyage?.drop()
  if(busy||switching)throw Error('The game is busy with another world.')
  if(solo()){
   const pending=save()
   switching=true
   try{await pending}catch(e){switching=false;throw e}
  }
  await globalThis.account?.finish()
 }
 const actions=['saveWorld','freshWorld','copyWorld','renameWorld','importWorld','exportWorld','worldConfirm']
 let others=new Map(),deleting
 async function show(){
  globalThis.voyage?.drop(true)
  const w=vault.current
  by('worldPrompt').hidden=true
  by('worldCurrent').textContent=w.name
  by('worldRivers').textContent=w.streams>0?'Worldwide tributaries'+(vault.getItem('perigee.rivers')==='1'?' · Rivers move over the years':'')+(vault.getItem('perigee.land')==='1'?' · Natural mountains':''):'Original terrain · Start a new world for worldwide tributaries'
  by('worldStatus').textContent=solo()?'Autosave · '+when(w.updated):'Co-op expedition'
  status(solo()?lastError:'Leave co-op to manage your solo worlds.')
  for(const id of actions)by(id).disabled=!solo()
  const dev=!!globalThis.devWorld&&!kept
  by('worldDev').textContent=dev?'Reset dev world':'Fresh dev world'
  by('worldDev').disabled=!solo()
  by('exitDev').hidden=!dev&&!kept
  by('worldRevert').disabled=dev||!w.checkpointAt||!solo()
  by('worldRevert').textContent=w.checkpointAt?'Restore · '+when(w.checkpointAt):'No restore point'
  if(dev){
   by('worldCurrent').textContent='Dev · Temporary'
   by('worldStatus').textContent='Resets on reload'
   for(const id of actions)by(id).disabled=id!=='exportWorld'
   status('Your regular saves are isolated. Export before leaving to keep a copy.')
  }
  if(kept){
   for(const id of ['freshWorld','copyWorld','renameWorld','importWorld'])by(id).disabled=true
   if(!lastError)status('This planet is kept in this browser, apart from your own worlds.')
  }
  const m=alpine.hydro(),bits=m.waterWork()
  by('waterStatus').textContent=bits&16?'Water reached the simulation limit':bits&2?'Flow moving through '+(m.waterTravel()/1000).toFixed(1)+' km of river':bits&4?'Cave water flowing':bits&9?'Water settling':'Water at equilibrium'
  by('waterSources').textContent=alpine.waterSources?.(s,true)||''
  const shelf=by('worldShelf');shelf.replaceChildren();others.clear()
  for(const other of (await vault.list()).sort((a,b)=>b.updated-a.updated)){
   if(other.id===w.id)continue
   const b=document.createElement('button'),info=document.createElement('span'),label=document.createElement('strong'),line=document.createElement('small')
   label.textContent=other.name
   line.textContent=when(other.updated)+' · '+other.edits+' edits · '+other.pets+' pets'
   info.append(label,line);b.append(info,'Load ›');b.disabled=!solo()
   b.onclick=()=>run(async()=>{await save();if(kept){switching=true;(globalThis.voyage?.page||globalThis).location.assign(planetMaker.address({...planetMaker.unpack(other.id),name:other.name}))}else go(other.id)})
   const row=document.createElement('div'),remove=document.createElement('button')
   row.className='saveSlot';remove.textContent='×';remove.disabled=!solo()
   remove.setAttribute('aria-label','Delete '+other.name)
   b.dataset.saveId=other.id;others.set(other.id,other)
   remove.onclick=()=>askDelete(other.id);row.append(b,remove);shelf.append(row)
  }
 }
 function go(id){
  vault.select(id);switching=true;clearTimeout(timer)
  status('Opening world…');(globalThis.voyage?.page||globalThis).location.reload()
 }
 async function run(fn){
  if(busy||!solo())return
  busy=true;status('')
  try{await fn()}catch(e){status(error(e))}finally{busy=false}
 }
 function askDelete(id){
  if(!solo()||busy||!others.has(id))return
  deleting=others.get(id)
  confirmChange('delete','Delete “'+deleting.name+'” and its restore point permanently?','Delete')
 }
 function confirmChange(which,label,action){
  mode=which
  by('worldQuestion').textContent=label;by('worldConfirm').textContent=action
  by('worldRoads').hidden=by('worldName').hidden=by('worldBase').hidden=true
  by('worldPrompt').hidden=false;by('worldCancel').focus()
 }
 let roads=false
 function chooseRoads(on){
  roads=on
  by('worldRoads').setAttribute('aria-pressed',String(on))
  by('worldRoads').textContent='ROADS · US highways · '+(on?'On':'Off')
 }
 by('worldRoads').onclick=()=>chooseRoads(!roads)
 function ask(which){
  mode=which;status('')
  const copy=mode==='copy',fresh=mode==='fresh',name=vault.current.name
  by('worldQuestion').textContent=fresh?'Start with your ship and an empty pack. This world stays saved.':copy?'Continue in a separate copy of this world.':'Rename this world'
  by('worldConfirm').textContent=fresh?'Start world':copy?'Save as':'Rename'
  by('worldPrompt').hidden=false
  const input=by('worldName'),base=by('worldBase')
  input.hidden=false;by('worldRoads').hidden=base.hidden=!fresh;chooseRoads(worldContent.roads);base.replaceChildren()
  for(const p of worldContent.packs().filter(p=>p.base))base.add(new Option(p.name+' · v'+p.version,p.id,false,p.id===worldContent.base))
  input.value=fresh?'New world':copy?name.slice(0,42)+' copy':name
  input.focus();input.select()
 }
 by('worldName').onkeydown=e=>{
  e.stopPropagation()
  if(e.key==='Enter')by('worldConfirm').click()
  if(e.key==='Escape'){e.preventDefault();by('worldCancel').click()}
 }
 by('worldCancel').onclick=()=>{by('worldPrompt').hidden=true;by('freshWorld').focus()}
 by('copyWorld').onclick=()=>ask('copy')
 by('renameWorld').onclick=()=>ask('rename')
 by('freshWorld').onclick=()=>ask('fresh')
 by('saveWorld').onclick=()=>run(async()=>{await save(undefined,true);await show();status('Restore point saved. Autosave will keep it.')})
 by('worldRevert').onclick=()=>confirmChange('revert','Replace newer progress with your save from '+when(vault.current.checkpointAt)+'?','Restore')
 by('worldDev').onclick=()=>run(async()=>{
  if(!globalThis.devWorld)await save()
  const url=new URL(location.href);url.searchParams.set('dev','1');for(const k of ['sandbox','sim','world','game','as','planet'])url.searchParams.delete(k)
  switching=true;(globalThis.voyage?.page||globalThis).location.assign(url)
 })
 by('exitDev').onclick=()=>{
  const url=new URL(location.href);for(const k of ['dev','sim','world','game','as','planet'])url.searchParams.delete(k);switching=true;(globalThis.voyage?.page||globalThis).location.assign(url)
 }
 by('worldConfirm').onclick=()=>run(async()=>{
  if(mode==='delete'){await vault.remove(deleting.id,deleting.revision);await show();status('World deleted.');return}
  if(mode==='revert'){await vault.revert();go(vault.current.id);return}
  const name=by('worldName').value.trim()
  if(!name)throw Error('Enter a world name.')
  if(mode==='rename'){await save(name);await show();return}
  if(mode==='copy'){
   const snapshot=capture()
   try{await vault.commit(snapshot)}catch(e){if(!e.message.includes('Another tab'))throw e}
   go((await vault.create(name,snapshot)).id);return
  }
  await save();go((await vault.create(name,{streams:1,entries:{...worldContent.initial(by('worldBase').value,roads),'perigee.rivers':'1','perigee.land':'1'}})).id)
 })
 by('exportWorld').onclick=()=>run(()=>{
  const w={...vault.current,...capture()},a=document.createElement('a')
  a.download=w.name.replace(/[^\p{L}\p{N} _.-]/gu,'_')+'.perigee.json'
  a.href=URL.createObjectURL(new Blob([vault.portable(w)],{type:'application/json'}))
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
  status('Export requested · '+a.download)
 })
 by('importWorld').onclick=()=>by('worldInput').click()
 by('worldInput').onchange=()=>run(async()=>{
  const picker=by('worldInput'),file=picker.files[0];picker.value=''
  if(!file)return
  if(file.size>32*1024*1024)throw Error('This file exceeds the 32 MB import limit.')
  const {name,...data}=vault.unpack(await file.text())
  validate(data.runtime)
  await save();go((await vault.create(name,data)).id)
 })
 title()
 async function visitSandbox(url){
  if(busy||switching)return
  if(!solo())return notify('Return to solo play to visit the sandbox')
  busy=true
  try{
   await save()
   switching=true
   ;(globalThis.voyage?.page||globalThis).location.assign(url)
  }catch(e){busy=false;switching=false;report(e)}
 }
 // Rebuild the renderer once per interplanetary arrival. Wait for the
 // complete local save before leaving the old surface and its water.
 async function changeBody(intent=''){
  if(!solo()||!solid(s.body)||s.trip||s.body===(globalThis.groundId||0))return
  const beside=s.body===10
  const pending=save()
  switching=true
  try{
   await pending
   vault.carry()
   if(intent)sessionStorage.setItem('perigee.arrival',JSON.stringify([vault.current.id,s.body,intent]))
   if(beside)(globalThis.voyage?.page||globalThis).location.assign(neighbour.address())
   else (globalThis.voyage?.page||globalThis).location.reload()
  }catch(e){switching=false;report(e)}
 }
 // A trip loads its planet in a second page (voyage.js). Save the arrival
 // for that page to open, and write nothing here from then on.
 let sealed=null
 async function stage(arrived){
  if(!solo()||busy)throw Error('The game is busy with another world.')
  clearTimeout(timer);switching=true
  try{
   await globalThis.account?.hush()
   if(!switching)throw Error('The trip was called off.')
   const data=capture()
   data.runtime.player=pilot(arrived)
   sealed=data.entries
   await vault.commit(data)
   vault.carry()
  }catch(e){unstage();throw e}
 }
 function unstage(){
  if(!switching)return
  switching=false;sealed=null
  globalThis.account?.resume()
  auto()
 }
 // Has anything the player carries changed since that save?
 function outdated(){
  fieldcraft.flush();trail.flush();companions.flush()
  const now=vault.snapshot()
  return [...new Set([...Object.keys(now),...Object.keys(sealed)])].some(k=>!vault.stays(k)&&now[k]!==sealed[k])
 }
 function onArrival(){
  let data
  try{data=JSON.parse(sessionStorage.getItem('perigee.arrival'));sessionStorage.removeItem('perigee.arrival')}catch{}
  if(data?.[0]!==vault.current.id||data[1]!==s.body)return
  if(data[2]==='map')godMode.map()
  if(data[2]==='god')godMode.enter()
  if(data[2]==='exit')surfaceMode()
 }
 return {get solo(){return solo()},settle,pack:()=>vault.carry(),traveller,belongings,keep:()=>solo()?save():Promise.resolve(),askDelete,changeBody,stage,unstage,outdated,onArrival,waterSnapshot,resumeWater,show:()=>show().catch(report),restore,pauseSolo,resumeSolo,auto,visitSandbox}
})()
