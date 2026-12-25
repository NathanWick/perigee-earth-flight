// Names and online saves. Everyone starts playing at once as a guest. Signing
// in from the main menu keeps a copy of the save online under a chosen name.
// This file loads before the world vault, because a save has to be in place
// before any game system reads its preferences.
globalThis.account=(()=>{
 const store='nmc.account',linkStore='nmc.accountWorlds',oldDeviceStore='nmc.sharedDevice',endpoint='/api/player'
 const query=new URLSearchParams(location.search)
 // The room everyone at /world shares. The same key is in coop.js.
 const sharedKey='6e6d63776f72a0000000000000000001'
 let shared=location.pathname==='/world'&&!query.get('sandbox')&&query.get('dev')!=='1'
 // An invitation names its own room, whichever page it was opened from.
 const invited=location.hash.match(/^#(?:live)?crew=(.*)/i)?.[1].toLowerCase()
 if(invited===sharedKey&&!query.get('sandbox')&&query.get('dev')!=='1'){shared=true;history.replaceState(null,'','/world')}
 else if(shared&&invited!=null){shared=false;history.replaceState(null,'','/'+location.hash)}
 const isolated=!!query.get('sandbox')||query.get('dev')==='1',slot=shared?'world':'solo'
 // Personal belongings only. Terrain, water and city state are the room's.
 const belongings=['perigee.gear.v1','perigee.guide.v1','perigee.nudge.v1','perigee.bonds.v1','perigee.rangers.1','perigee.flight13','perigee.crests.v1','perigee.shipLights','perigee.pack.v1','perigee.trials.v1','perigee.loose.v1','perigee.farmCrops']
 const by=id=>document.getElementById(id)
 const read=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}}
 const write=(k,v)=>{try{if(v==null)localStorage.removeItem(k);else localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}}
 let me=read(store),arrival=null,revision=0,blocked='',savedAt=0,lastUpload=0,sending=false
 if(!/^[a-f0-9]{32}$/.test(me?.token||''))me=me?.name?{name:me.name}:null
 const signedIn=()=>!!me?.token
 const link=()=>read(linkStore)?.[me?.id]
 function setLink(v){const all=read(linkStore)||{};all[me.id]=v;write(linkStore,all)}
 async function call(msg,timeout=8000,keepalive=false){
  let res,data
  try{
   res=await fetch(endpoint,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(msg),signal:AbortSignal.timeout(timeout),keepalive})
   data=await res.json()
  }catch{throw Object.assign(Error('Can’t reach the save server. Try again in a moment.'),{status:0})}
  if(!res.ok)throw Object.assign(Error(data?.error||'Something went wrong. Try again.'),{status:res.status})
  return data
 }
 async function pack(text){
  const bytes=new Uint8Array(await new Response(new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer())
  let s=''
  for(let i=0;i<bytes.length;i+=16384)s+=String.fromCharCode(...bytes.subarray(i,i+16384))
  return btoa(s)
 }
 async function unpack(data){
  const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0))
  const reader=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')).getReader(),parts=[]
  let size=0
  for(;;){
   const {done,value}=await reader.read()
   if(done)break
   // Same ceiling as importing a world file.
   if((size+=value.length)>32*1024*1024){reader.cancel();throw Error('This online save is too large to open.')}
   parts.push(value)
  }
  return new Blob(parts).text()
 }
 // The password never leaves the browser. Letter case is ignored because
 // the controller keyboard only has capitals.
 async function secret(name,password){
  if(!password)return ''
  if(!crypto.subtle)throw Error('Passwords need a secure (https) page.')
  const text=new TextEncoder(),plain=v=>v.normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase()
  const key=await crypto.subtle.importKey('raw',text.encode(password.normalize('NFKC').toLowerCase()),'PBKDF2',false,['deriveBits'])
  const bits=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',iterations:600000,salt:text.encode('nomanscraft:'+plain(name))},key,256)
  return Array.from(new Uint8Array(bits),b=>b.toString(16).padStart(2,'0')).join('')
 }
 function forget(){me=me?.name?{name:me.name}:null;write(store,me)}
 // Fetch before the engine starts. A slow or missing server never stops play.
 async function fetchSave(known,at){
  if(!signedIn())return null
  try{
   const row=await call({action:'load',token:me.token,slot,revision:known},6000)
   me={...me,name:row.name,locked:row.locked};write(store,me)
   return row
  }catch(e){
   if(e.status===401){forget();blocked='Your sign-in ended. Sign in again to keep saving online.'}
   else if(shared||!at)blocked=shared?'Couldn’t load '+me.name+' from online. This visit isn’t being saved. Reload to try again.':
    'Couldn’t reach your online save. This world is still saved on this device.'
   return null
  }
 }
 function sharedStorage(source,entries){
  const data=new Map(Object.entries(entries))
  // Room queues and the edit author stay in real storage across reloads.
  const real=k=>k.startsWith('pg10:')&&k!=='pg10:solo'
  const get=k=>{try{return source.getItem(k)}catch{return null}}
  // The sky here belongs to everyone.
  return {crypto:globalThis.crypto,place:'world',choices:playerSettings.forWorld(['perigee.sky.v1']),localStorage:{
   getItem:k=>real(k)?get(k):data.get(k)??null,
   setItem:(k,v)=>{if(real(k))source.setItem(k,v);else data.set(k,String(v))},
   removeItem:k=>real(k)?source.removeItem(k):data.delete(k),
   key:i=>Array.from(data.keys())[i],get length(){return data.size}
  }}
 }
 async function openShared(solo){
  const entries={}
  // Before build 336 the shared world kept a list of its own.
  const chosen=read(oldDeviceStore)
  for(const k of playerSettings.device){
   const v=solo.getItem(k)??chosen?.[k]
   if(typeof v==='string'&&v.length<50)entries[k]=v
  }
  const row=await fetchSave(0)
  if(row?.data)try{
   const save=solo.unpack(await unpack(row.data))
   for(const k of belongings)if(save.entries[k]!=null)entries[k]=save.entries[k]
   arrival=save.runtime||null
  }catch(e){console.error(e);blocked='Your online save could not be read, so this visit isn’t being saved.'}
  if(row)revision=row.revision
  const vault=globalThis.worldVault=openWorldVault(sharedStorage(localStorage,entries))
  await vault.open()
  Object.assign(vault.current,{name:'Shared world',streams:1})
 }
 async function openSolo(vault){
  const at=link(),row=await fetchSave(at?.revision||0,at)
  if(!row)return
  if(row.revision&&row.revision!==at?.revision)try{
   const id=at?.world||crypto.randomUUID()
   await vault.adopt(id,vault.unpack(await unpack(row.data)),at?.local)
   setLink({world:id,revision:row.revision,local:vault.current.revision})
  }catch(e){console.error(e);blocked='Your online save could not be opened. This world is still saved on this device.'}
 }
 async function open(){
  await worldVault.open()
  // The page that is flying here just saved this very world.
  if(globalThis.voyage?.waiting)return
  if(shared)await openShared(worldVault)
  else if(!isolated)await openSolo(worldVault)
 }
 const here=()=>shared||link()?.world===worldVault.current.id
 // Compress and send at most once a minute, and when the page is hidden.
 async function upload(now=false){
  if(!signedIn()||isolated||sending||blocked||!now&&Date.now()-lastUpload<60000)return false
  if(!shared&&room)return false
  sending=true;lastUpload=Date.now()
  const who=me.id
  try{
   if(!shared&&!link())setLink({world:worldVault.current.id,revision:0,local:0})
   if(!here())return false
   const w=worldVault.current,at=shared?{revision}:link()
   const entries=shared?Object.fromEntries(Object.entries(worlds.belongings()).filter(([k])=>belongings.includes(k))):null
   const data=await pack(worldVault.portable(shared?{name:me.name,streams:1,entries,runtime:worlds.traveller()}:w))
   const body={action:'save',token:me.token,slot,revision:at.revision,data}
   const row=await call(body,20000,data.length<60000)
   if(me?.id!==who)return false
   if(shared)revision=row.revision
   else setLink({world:w.id,revision:row.revision,local:w.revision})
   savedAt=Date.now()
   return true
  }catch(e){
   if(e.status===401)forget()
   // Only an outage may be retried. Anything else would fail the same way.
   if(e.status){blocked=e.message;notify(e.message)}
   if(now===true)throw e
   return false
  }finally{sending=false;label()}
 }
 const names=new Map(),asked=new Map()
 async function meet(ids){
  const now=performance.now(),want=ids.filter(id=>!names.has(id)&&now-(asked.get(id)??-1e9)>20000).slice(0,24)
  if(!want.length)return
  for(const id of want)asked.set(id,now)
  try{for(const [id,name] of Object.entries((await call({action:'names',pilots:want})).names))names.set(id,name)}catch{}
 }
 async function announce(){
  if(!signedIn())return
  names.set(pilotId,me.name)
  try{await call({action:'pilot',token:me.token,pilot:pilotId})}catch{}
 }
 function label(){
  const row=by('accountButton')
  if(!row)return
  row.hidden=isolated
  row.firstElementChild.textContent=signedIn()?'Signed in':'Sign in to save'
  by('accountLabel').textContent=signedIn()?me.name:'Guest'
  if(!by('accountPage').hidden)show()
 }
 const status=(text,bad=false)=>{by('accountMessage').textContent=text;by('accountMessage').classList.toggle('bad',bad)}
 let choice=null,busy=false,listing=0
 function show(){
  const on=signedIn()
  by('accountGuest').hidden=on;by('accountMember').hidden=!on
  if(on){
   by('accountName').textContent=me.name
   by('accountState').textContent=blocked||(!here()?'This world is saved only on this device. Your online save is a different world.':
    savedAt?'Saved online · '+new Date(savedAt).toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'}):'Saves online while you play')
   by('accountReplace').hidden=here()||!!blocked||!!room
   by('accountLock').textContent=me.locked?'Password on. Only someone who knows it can open this save.':'No password. Anyone can pick your name and open this save.'
   by('accountSetPassword').textContent=me.locked?'Change password':'Add password'
   by('accountClearPassword').hidden=!me.locked
  }else by('accountIntro').textContent=shared?'You’re playing as a guest. Sign in to keep your player, pack and pets.':
   'This world is saved on this device. Sign in to open it on any computer.'
  by('accountUnlock').hidden=on||!choice
 }
 async function refresh(){
  const turn=++listing,box=by('accountList')
  try{
   const {players}=await call({action:'list',query:by('accountFind').value})
   if(turn!==listing)return
   box.replaceChildren(...players.map(p=>{
    const b=document.createElement('button'),name=document.createElement('strong'),note=document.createElement('small')
    name.textContent=p.name;note.textContent=p.locked?'Password':'Open';b.append(name,note)
    b.onclick=()=>pick(p);return b
   }))
   by('accountEmpty').hidden=!!players.length
   by('accountEmpty').textContent=by('accountFind').value?'No player has that name.':'No players yet. Be the first.'
  }catch(e){
   if(turn!==listing)return
   box.replaceChildren();by('accountEmpty').hidden=false;by('accountEmpty').textContent=e.message
  }
 }
 async function run(fn){
  if(busy)return
  busy=true
  try{await fn()}catch(e){status(e.message,true)}finally{busy=false}
 }
 function pick(p){
  choice=p;status('')
  if(!p.locked)return run(()=>enter(p.name,'',false))
  by('accountUnlockLabel').textContent='Password for '+p.name
  by('accountUnlock').hidden=false;by('accountUnlockPassword').value='';by('accountUnlockPassword').focus()
 }
 async function enter(name,password,create){
  if(!name.trim())throw Error('Enter a name first.')
  if(room&&!shared)throw Error('Leave the co-op room first, then sign in.')
  status(create?'Creating '+name.trim()+'…':'Signing in…')
  const row=await call({action:'enter',name,password:await secret(name,password),create})
  me={id:row.id,name:row.name,token:row.token,locked:row.locked}
  if(!write(store,me)){me=null;throw Error('Browser storage is blocked. Allow site data to sign in.')}
  blocked='';choice=null
  // Never leave a password behind for the next person at this browser.
  by('accountNewPassword').value=by('accountUnlockPassword').value=''
  if(row.saves.includes(slot)){
   // Keep the world being played now, then load the online one from the top.
   status('Opening '+row.name+'’s save…')
   if(!shared){
    await worlds.keep()
    const at=link()
    if(at&&(await worldVault.list()).some(w=>w.id===at.world))worldVault.select(at.world)
    else setLink(undefined)
   }
   leaving=true;(globalThis.voyage?.page||globalThis).location.reload();return
  }
  revision=0
  if(!shared){await worlds.keep();setLink({world:worldVault.current.id,revision:0,local:0})}
  announce();lastUpload=0
  label();by('accountDone').focus()
  await send()
  status('Saved online as '+me.name+'.');show()
 }
 async function send(){
  // An automatic save may already be on its way. Let it finish first.
  for(let i=0;sending&&i<100;i++)await new Promise(r=>setTimeout(r,200))
  if(!await upload(true))throw Error(blocked||'That didn’t save online. Try again.')
 }
 let leaving=false
 // Before a refresh. An upload cut off by the reload could still reach the
 // server and make this device's own save look like someone else's.
 async function finish(){
  if(!signedIn()||isolated||!here())return
  if(shared){if(blocked)throw Error(blocked);await send();leaving=true;return}
  // The copy on this device is already safe, so an outage must not hold it up.
  leaving=true
  if(!blocked)await Promise.race([send().catch(()=>{}),new Promise(r=>setTimeout(r,8000))])
 }
 // The same care before another page of this tab takes the world over.
 async function hush(){
  leaving=true
  for(let i=0;sending&&i<40;i++)await new Promise(r=>setTimeout(r,200))
  if(sending)throw Error('The online save is still on its way.')
 }
 function bind(){
  label()
  const submit={accountNewName:'accountCreate',accountNewPassword:'accountCreate',accountUnlockPassword:'accountOpen',accountPassword:'accountSetPassword',accountFind:''}
  for(const [id,target] of Object.entries(submit))by(id).onkeydown=e=>{
   e.stopPropagation()
   if(e.key==='Enter'&&target){e.preventDefault();by(target).click()}
  }
  let typing
  by('accountFind').oninput=()=>{clearTimeout(typing);typing=setTimeout(refresh,250)}
  by('accountCreate').onclick=()=>run(()=>enter(by('accountNewName').value,by('accountNewPassword').value,true))
  by('accountOpen').onclick=()=>run(()=>enter(choice.name,by('accountUnlockPassword').value,false))
  const password=async value=>{
   const row=await call({action:'password',token:me.token,password:await secret(me.name,value)})
   me.locked=row.locked;write(store,me);by('accountPassword').value='';show()
   status(row.locked?'Password saved. Other devices will need to sign in again.':'Password removed.')
  }
  by('accountSetPassword').onclick=()=>run(()=>{
   if(!by('accountPassword').value)throw Error('Type a password first.')
   return password(by('accountPassword').value)
  })
  by('accountClearPassword').onclick=()=>run(()=>password(''))
  by('accountReplace').onclick=()=>run(async()=>{
   await worlds.keep()
   const at=link()
   setLink({world:worldVault.current.id,revision:at?.revision||0,local:0})
   await send();status('This world is now your online save.');show()
  })
  by('accountDone').onclick=()=>run(async()=>{
   if(blocked)throw Error(blocked)
   if(!here())throw Error('This world isn’t your online save.')
   if(!shared)await worlds.keep()
   await send();status('Saved online.');show()
  })
  by('accountLeave').onclick=()=>run(async()=>{
   if(!blocked&&here())try{if(!shared)await worlds.keep();await send()}catch{}
   const token=me.token
   names.delete(pilotId);forget();blocked='';savedAt=0;label()
   // Do not hold up the next sign-in while the server closes this one.
   call({action:'leave',token}).catch(()=>{})
   status('Signed out. You can keep playing.');refresh()
  })
  if(shared){
   setInterval(()=>{if(!document.hidden&&!leaving)upload().catch(()=>{})},15000)
   const last=()=>{if(!leaving)upload('last').catch(()=>{})}
   document.addEventListener('visibilitychange',()=>{if(document.hidden)last()})
   window.addEventListener('pagehide',last)
  }
  announce()
  if(blocked)setTimeout(()=>notify(blocked),1500)
 }
 document.addEventListener('perigeeready',bind)
 return {open,bind,finish,hush,resume(){leaving=false},meet,upload,shared,room:shared?sharedKey:'',get arrival(){return arrival},get name(){return signedIn()?me.name:''},get token(){return signedIn()?me.token:''},nameOf:id=>names.get(id),
  // A fresh local save is the moment to send one. Hidden pages may not return.
  saved(){if(!leaving&&!busy)upload(document.hidden&&'last').catch(()=>{})},
  show(){choice=null;status('');show();if(!signedIn()){by('accountNewName').value||=me?.name||'';refresh()}}}
})()
