// Tells the server once a minute that someone is playing, for the player lists
// at /homepage. A game left open, paused or hidden doesn't count. Nothing here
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
 // Looking, walking and flying all change one of these.
 const mark=()=>[s.lat,s.lon,s.h,s.yaw,s.tilt,s.pitch,s.body].map(v=>Number.isFinite(v)?v.toFixed(7):'').join()
 function check(){
  if(testing||!visitor||!started||paused||document.hidden||globalThis.fieldSession||globalThis.devWorld)return false
  const now=performance.now(),at=mark()
  // The page that flew here has counted this minute.
  if(globalThis.voyage?.waiting){sent=now;return false}
  if(at!==last){if(last)moved=now;last=at}
  if(now-moved>rest||now-sent<every)return false
  sent=now
  fetch('/api/play',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({visitor,token:account.token||undefined,place:account.shared?'world':room?'crew':'solo'}),signal:AbortSignal.timeout(8000)}).catch(()=>{})
  return true
 }
 setInterval(check,5000)
 return {check}
})()
