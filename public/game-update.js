// Refresh from Settings, and a quiet word when a newer build is out. The game
// never reloads by itself, and a refresh waits for the save to finish.
globalThis.gameUpdate=(()=>{
 const minute=60000,every=5*minute,remind=60*minute
 // The newest changelog entry, as in worker/release.js.
 const build=Number(document.querySelector('[data-release]')?.dataset.release)||0
 const pill=$('updateNotice'),button=$('updateButton'),label=$('updateLabel'),setting=$('refreshGame'),status=$('refreshStatus')
 let latest=null,asked=-Infinity,told=-Infinity,busy=false,armed='',message='',disarm=0,hide=0
 const ready=()=>!!latest&&latest.build>build
 const plain=text=>new DOMParser().parseFromString(text,'text/html').body.textContent.slice(0,80)
 function display(){
  button.hidden=!ready()
  const detail=message||(ready()?'Build '+latest.build+(latest.title?' · '+latest.title:''):'')
  label.textContent=detail
  setting.textContent=busy?'Saving…':armed?'Refresh anyway':ready()?'Refresh to get the new version':'Refresh game'
  status.textContent=message||(ready()?detail+'. You have build '+build+'.':
   'Build '+build+(latest?' · Up to date.':'.')+' Saves your world, then reloads the game.')
 }
 function quiet(){clearTimeout(hide);pill.classList.remove('shown');hide=setTimeout(()=>{pill.hidden=true},400)}
 // Speak up during ordinary play only, and at most once an hour however many
 // builds go out. The row in the main menu stays until the refresh.
 function tell(){
  if(!ready()||performance.now()-told<remind||!started||paused||document.hidden||s.trip||globalThis.cinema?.active)return
  told=performance.now()
  $('updateKey').textContent=pad.using?pad.legend('Start'):matchMedia('(hover:none) and (pointer:coarse)').matches?'Menu':'P'
  clearTimeout(hide);pill.hidden=false
  requestAnimationFrame(()=>pill.classList.add('shown'))
  hide=setTimeout(quiet,9000)
 }
 async function check(gap=every){
  if(!build||document.hidden||performance.now()-asked<gap)return
  asked=performance.now()
  try{
   const res=await fetch('/api/version',{cache:'no-store',signal:AbortSignal.timeout(8000)})
   if(!res.ok)return
   const found=await res.json()
   if(!Number.isSafeInteger(found?.build)||found.build<1)return
   latest={build:found.build,title:typeof found.title==='string'?plain(found.title):''}
   display()
  }catch{}
 }
 // What a reload would lose even after saving.
 function warning(){
  if(globalThis.fieldSession||globalThis.devWorld&&!(globalThis.builtWorld&&worldVault.lasting))return 'This temporary world starts over when you refresh.'
  if(account.shared)return account.name?'':'You’re a guest here. What you built stays, but your pack and place are lost unless you sign in first.'
  return room?'What you built stays, and you rejoin from your own world. Your place and pack from this visit are lost.':''
 }
 function arm(text){
  armed=message=text;clearTimeout(disarm)
  disarm=setTimeout(()=>{armed=message='';display()},12000)
  display()
  return text
 }
 const reload=()=>(globalThis.voyage?.page||globalThis).location.reload()
 // Returns the reason when it stays, or nothing once the page is reloading.
 async function refresh(){
  if(busy)return
  const risk=armed?'':warning()
  if(risk)return arm(risk+' Press again to refresh.')
  const force=!!armed
  clearTimeout(disarm);armed='';message='Saving…';busy=true;display()
  try{
   for(let i=0;room&&forge.queued()&&i<30;i++)await new Promise(done=>setTimeout(done,100))
   await worlds.settle()
  }catch(e){
   busy=false
   if(!force)return arm('Not saved: '+(e.message||'storage is unavailable.')+' Press again to refresh without saving.')
  }
  message='Refreshing…';display();reload()
 }
 button.onclick=setting.onclick=refresh
 // The live page holds the newest notes only (scripts/vite/client-bundle.mjs).
 // The others come when What's new is opened.
 const older=$('olderNotes')
 let fetching=false
 if(older?.dataset?.from)document.querySelector('[data-page="changesPage"]')?.addEventListener('click',async()=>{
  if(fetching)return
  fetching=true
  try{
   const res=await fetch(older.dataset.from)
   if(!res.ok)throw Error()
   older.outerHTML=await res.text()
  }catch{fetching=false;older.textContent='Older notes can’t be reached right now. Open this page again to retry.'}
 })
 pill.onclick=()=>{quiet();if(!paused)toggleMenu()}
 $('settingsButton').addEventListener('click',()=>check(20000))
 document.addEventListener('visibilitychange',()=>check(minute))
 setInterval(()=>{
  if(paused&&!pill.hidden)quiet()
  check();tell()
 },5000)
 display()
 return {async refresh(){const reason=await refresh();if(reason)throw Error(reason)},check,get ready(){return ready()},get build(){return build},get latest(){return latest}}
})()
