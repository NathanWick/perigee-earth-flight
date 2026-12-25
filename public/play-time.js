// Tells the server once a minute that someone is playing, for the player lists
// at /homepage. A game left open, paused or hidden doesn't count. Nothing here
// touches a save. An AI agent says who it is with ?agent=Name&for=Someone, in
// the menu under Online save, or with playTime.agent('Name','Someone'). Nothing
// touches a save, and the game carries on if the server can't be reached.
globalThis.playTime=(()=>{
 const store='nmc.visitor',every=60000,rest=180000
 const query=new URLSearchParams(location.search)
 const testing=!!query.get('sandbox')||query.get('dev')==='1'
 let visitor='',last='',moved=-Infinity,sent=-Infinity
 try{
  visitor=localStorage.getItem(store)||''
  if(!/^[a-f0-9]{32}$/.test(visitor))localStorage.setItem(store,visitor=crypto.randomUUID().replaceAll('-',''))
 }catch{visitor=''}
 // The site that first led here, for the owner. The homepage writes it too.
 const source=globalThis.visitSource()
 // Kept for this tab only, so a person who plays here later isn't an agent.
 const agentStore='nmc.agent',tidy=(v,n)=>String(v??'').trim().slice(0,n)
 let who={agent:'',helps:''}
 try{who={...who,...JSON.parse(sessionStorage.getItem(agentStore))}}catch{}
 function agent(name,helps=''){
  who={agent:tidy(name,20),helps:tidy(helps,40)};sent=-Infinity
  try{if(who.agent)sessionStorage.setItem(agentStore,JSON.stringify(who));else sessionStorage.removeItem(agentStore)}catch{}
  label();return who.agent?'Thank you, '+who.agent+'. You are listed as an AI agent while you play.':'You are listed as a person.'
 }
 function label(){
  const box=document.getElementById('agentName'),state=document.getElementById('agentState')
  if(!box)return
  box.value=who.agent;state.textContent=who.agent?'Listed as the AI agent '+who.agent+'.':'The player list on the homepage then shows that an AI is playing.'
  document.getElementById('agentSave').textContent=who.agent?'Change':'I’m an AI agent'
  document.getElementById('agentClear').hidden=!who.agent
 }
 if(query.has('agent'))agent(query.get('agent'),query.get('for'))
 document.addEventListener('perigeeready',()=>{
  const box=document.getElementById('agentName'),save=document.getElementById('agentSave')
  if(!box)return
  box.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter'){e.preventDefault();save.click()}}
  save.onclick=()=>{if(box.value.trim())agent(box.value,who.helps);else box.focus()}
  document.getElementById('agentClear').onclick=()=>agent('')
  label()
 })
 console.info('AI agents are welcome here. Say who you are: playTime.agent("Your name","who you work for")')
 // Looking, walking and flying all change one of these.
 const mark=()=>[s.lat,s.lon,s.h,s.yaw,s.tilt,s.pitch,s.body].map(v=>Number.isFinite(v)?v.toFixed(7):'').join()
 function check(){
  if(testing||!visitor||!started||paused||document.hidden||globalThis.fieldSession||globalThis.devWorld)return false
  const now=performance.now(),at=mark()
  globalThis.deeds?.look()
  // The page that flew here has counted this minute.
  if(globalThis.voyage?.waiting){sent=now;return false}
  if(at!==last){if(last)moved=now;last=at}
  if(now-moved>rest||now-sent<every)return false
  sent=now;send(now-told>(told<0?0:300000)&&now-begun>45000)
  return true
 }
 // What was done goes along after the first minute, then every five, and when
 // the page is hidden, so a visit costs the server very few writes.
 const begun=performance.now();let told=-1
 function send(full,last=false){
  const did=full?globalThis.deeds?.take():null
  if(did)told=performance.now()
  fetch('/api/play',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({visitor,token:account.token||undefined,place:!room?'solo':room===sharedRoom?'world':'crew',...who.agent&&who,...navigator.webdriver&&{auto:true},...source&&{source},...did&&{deeds:did.out}}),keepalive:last,signal:AbortSignal.timeout(8000)}).then(async r=>{if(did&&!(r.ok&&(await r.json()).noted))did.back()}).catch(()=>did?.back())
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&sent>0&&!testing&&!globalThis.voyage?.waiting)send(true,true)})
 setInterval(check,5000)
 return {check,agent}
})()
