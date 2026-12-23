// Fix requests to Claude, sent from the couch. Only a computer the owner has
// linked shows the controls. The words, a picture and the spot go to the
// game's own server, which passes them on. Answers come back as notices.
globalThis.fixDesk=(()=>{
 const store='nmc.fix',seenStore='nmc.fixSeen',endpoint='/api/fix'
 const box=$('fixDesk'),words=$('fixText'),list=$('fixList'),state=$('fixState')
 const Listener=globalThis.SpeechRecognition||globalThis.webkitSpeechRecognition
 const read=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}}
 const write=(k,v)=>{try{if(v==null)localStorage.removeItem(k);else localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}}
 const labels={sent:'Sent',working:'Working on it',question:'Needs your answer',live:'Live',closed:'Closed'}
 let me=read(store),asks=[],target=null,shot='',detail=null,note='',busy=false,ear=null,timer=0,polling=false
 if(!/^[a-f0-9]{32}$/.test(me?.token||''))me=null
 // Recent script errors explain more than any description can.
 const errors=[]
 const fault=text=>{errors.push(new Date().toISOString().slice(11,19)+' '+String(text).slice(0,300));if(errors.length>8)errors.shift()}
 window.addEventListener('error',e=>{if(e.message)fault(e.message+' '+(e.filename||'').split('/').pop()+':'+e.lineno)})
 window.addEventListener('unhandledrejection',e=>fault(e.reason?.stack||e.reason))
 const say=(text,bad=false)=>{state.textContent=text;state.classList.toggle('bad',bad)}
 const newId=()=>crypto.randomUUID().replaceAll('-','')
 const build=()=>document.querySelector('script[src*="flight.js"]')?.src.match(/v=(\d+)/)?.[1]||''
 async function call(msg,timeout=20000){
  let res,data
  try{
   res=await fetch(endpoint,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({...msg,token:msg.token||me?.token}),signal:AbortSignal.timeout(timeout)})
   data=await res.json()
  }catch{throw Error('Can’t reach the game’s server. Your words are still here, so try again.')}
  if(!res.ok){
   if(res.status===401&&msg.action!=='link'){me=null;write(store,null);reveal()}
   throw Error(data?.error||'Something went wrong. Try again.')
  }
  return data
 }
 // Runs inside the frame it draws, because WebGL canvases are cleared once
 // they are shown.
 function picture(){
  try{
   draw()
   const layers=[],alpha=alpine.weight(flightView())
   if(!mobileDisplay){
    if(alpha<1)layers.push([gpuRender?$('gpu'):buffer,1])
    if(alpha>0)layers.push([$('alpine'),alpha])
    if(globalThis.godMode?.active)layers.push([$('divineArms'),1])
   }
   layers.push([canvas,1])
   const w=1280,h=Math.round(w*innerHeight/innerWidth),sheet=document.createElement('canvas')
   sheet.width=w;sheet.height=Math.min(h,1600)
   const ink=sheet.getContext('2d');ink.fillStyle='#071019';ink.fillRect(0,0,w,sheet.height)
   for(const [from,weight] of layers)if(from?.width&&from.height){ink.globalAlpha=weight;ink.drawImage(from,0,0,w,sheet.height)}
   const url=sheet.toDataURL('image/jpeg',.8)
   return url.length<1200000?url:sheet.toDataURL('image/jpeg',.5)
  }catch(e){fault('Picture: '+e?.message);return ''}
 }
 function describe(){
  const out={build:build(),page:location.pathname,mode:account?.shared?'Shared world':typeof room!=='undefined'&&room?'Co-op room':'Solo'}
  const add=fn=>{try{Object.assign(out,fn())}catch(e){fault('Detail: '+e?.message)}}
  const near=(s.body||0)===(globalThis.groundId||0),round=(v,n)=>Number.isFinite(v)?+v.toFixed(n):undefined
  out.place=near?'Near Earth':'Away from Earth'
  add(()=>({lat:round(s.lat,7),lon:round(s.lon,7),height:round(s.h,1),jump:round(s.jump,1),yaw:round(s.yaw,3),pitch:round(s.pitch,3),body:s.body||0}))
  add(()=>{
   if(!near)return {place:titleOf(s.body)||out.place}
   const [x,y]=alpine.local(s),info=globalThis.worldClimate?.current?.()
   const name=globalThis.civic?.name?.(x,y)||(typeof park!=='undefined'&&park.name(park.near(x,y)))||info?.region
   return {x:round(x,1),y:round(y,1),when:info?info.date+' '+info.time:undefined,...name&&{place:name}}
  })
  add(()=>({doing:globalThis.godMode?.active?'God mode':s.trip?'Travelling between planets':s.rover?'In a vehicle':s.riding?'Riding an animal':globalThis.shipCabin?.active?'In the ship cabin':
   s.walk?(s.wings?'Suit flight':s.swim?'Swimming':'On foot'):'Flying the ship',view:s.walk?walkingThird()?'Third person':'First person':firstPerson?'Pilot view':'Chase camera'}))
  add(()=>({holding:document.querySelector('button[id^=tool][aria-pressed=true]')?.getAttribute('aria-label')||undefined,panel:panel||undefined}))
  add(()=>({controller:pad.using,screen:innerWidth+'×'+innerHeight+' @'+devicePixelRatio,graphics:earthBoot.state.surface+' · level '+earthBoot.state.level,browser:navigator.userAgent}))
  out.errors=errors.slice()
  return out
 }
 // Listening. Chrome sends speech to Google and Safari to Apple to turn it
 // into text, so it only ever runs while this page is open.
 function hush(){const was=ear;ear=null;if(was){was.onresult=was.onend=was.onerror=null;try{was.stop()}catch{}}box.classList.remove('hearing');$('fixSpeak').textContent='Speak'}
 function listen(){
  if(ear){hush();say('Press Send when it reads right.');return}
  if(!Listener){say('This browser can’t listen. Type your request, or use Chrome or Safari.',true);return}
  const start=words.value.trim(),turn=new Listener()
  let heard=''
  turn.continuous=true;turn.interimResults=true;turn.lang=navigator.language||'en-US'
  turn.onresult=e=>{
   heard=Array.from(e.results,r=>r[0].transcript).join(' ').replace(/\s+/g,' ').trim()
   words.value=((start?start+' ':'')+heard).slice(0,words.maxLength);words.scrollTop=words.scrollHeight
  }
  turn.onerror=e=>{
   if(ear!==turn)return
   hush()
   if(e.error==='not-allowed'||e.error==='service-not-allowed')say('The microphone is blocked. Click the icon next to the web address, allow it, then press Speak.',true)
   else if(e.error==='audio-capture')say('No microphone found.',true)
   else if(e.error==='network')say('Speech needs the internet. Type instead, or try again.',true)
   else say(heard?'Press Send when it reads right.':'I didn’t hear anything. Press Speak to try again.')
  }
  turn.onend=()=>{if(ear===turn){hush();say(words.value.trim()?'Press Send, or Speak to add more.':'Press Speak to try again.')}}
  ear=turn
  try{turn.start()}catch{hush();say('Listening didn’t start. Press Speak again.',true);return}
  box.classList.add('hearing');$('fixSpeak').textContent='Stop';say('Listening…')
 }
 function reveal(){
  const on=!!me
  for(const id of ['fixButton','fixUnlink'])$(id).hidden=!on
  $('fixSetup').querySelector('span').textContent=on?'This computer is linked':'Owner only'
  $('fixLink').hidden=on;$('fixMain').hidden=$('fixTools').hidden=!on
  badge()
 }
 const latest=()=>Math.max(0,...asks.flatMap(a=>a.notes.filter(n=>n.claude).map(n=>n.seq)))
 function badge(){
  const waiting=asks.filter(a=>a.state==='question').length,open=asks.filter(a=>['sent','working'].includes(a.state)).length
  $('fixCount').textContent=waiting?waiting+' need'+(waiting>1?'':'s')+' your answer':open?open+' in progress':'Speak or type'
 }
 function line(tag,text,name){const el=document.createElement(tag);el.textContent=text;if(name)el.className=name;return el}
 function show(){
  badge()
  // Rebuilding under the selection would throw a controller to the top.
  const at=document.activeElement?.dataset?.ask,which=document.activeElement?.dataset?.job
  list.replaceChildren(...asks.map(a=>{
   const card=document.createElement('div'),row=document.createElement('div')
   card.className='fixCard';card.dataset.state=a.state
   const waiting=a.notes.some(n=>!n.claude&&!n.sent)
   card.append(line('small',waiting?'Waiting to reach Claude':labels[a.state]||a.state,'fixTag'))
   const mine=a.notes.filter(n=>!n.claude),last=a.notes.filter(n=>n.claude).at(-1)
   card.append(line('p',mine[0]?.text||''))
   if(mine.length>1)card.append(line('p','You: '+mine.at(-1).text,'fixAnswer'))
   if(last)card.append(line('p','Claude: '+last.text,'fixAnswer'))
   row.className='fixRow'
   const button=(name,job,run)=>{const b=line('button',name);b.type='button';b.dataset.ask=a.id;b.dataset.job=job;b.onclick=run;row.append(b)}
   button(a.state==='question'?'Answer':'Reply','reply',()=>aim(a))
   if(a.state==='live')button('Load the new build','load',renew)
   card.append(row);return card
  }))
  $('fixHistory').hidden=!asks.length
  if(at&&box.open)list.querySelector('[data-ask="'+at+'"][data-job="'+which+'"]')?.focus({preventScroll:true})
 }
 async function renew(){
  say('Saving, then loading the new build…')
  try{
   if(globalThis.gameUpdate?.refresh)await gameUpdate.refresh()
   else{await worlds.keep();location.reload()}
  }catch(e){say(e?.message||'The world didn’t save, so nothing was reloaded.',true)}
 }
 function aim(a){
  target=a||null;note=newId()
  $('fixTitle').textContent=a?'Reply to Claude':'Tell Claude'
  $('fixAbout').textContent=a?'About: '+(a.notes[0]?.text||''):[detail?.place,detail?.doing,'Build '+detail?.build].filter(Boolean).join(' · ')
  $('fixShot').hidden=!!a||!shot
  $('fixFresh').hidden=!a
  words.placeholder=a?'Your answer':'What should change?'
  if(a){hush();words.value='';box.scrollTop=0;$('fixSpeak').focus();listen()}
 }
 async function refresh(){
  if(!me||polling)return
  polling=true
  try{
   asks=(await call({action:'list'})).asks
   const top=latest(),seen=read(seenStore)
   if(seen==null)write(seenStore,top)
   else if(top>seen){
    write(seenStore,top)
    const fresh=asks.flatMap(a=>a.notes).filter(n=>n.claude&&n.seq>seen).at(-1)
    if(fresh&&!box.open&&started)notify('Claude · '+(fresh.text.length>140?fresh.text.slice(0,139)+'…':fresh.text),'claude')
   }
   show()
  }catch{}finally{polling=false;schedule()}
 }
 // Ask only while something is unanswered, so an idle game costs nothing.
 function schedule(){
  clearTimeout(timer)
  if(me&&!document.hidden&&(box.open||asks.some(a=>['sent','working','question'].includes(a.state))))timer=setTimeout(refresh,box.open?6000:20000)
 }
 async function send(){
  if(busy)return
  hush()
  const text=words.value.trim()
  if(!text){say('Say or type what you want changed first.',true);return}
  busy=true;say('Sending…')
  try{
   const row=await call({action:'send',note,text,...target?{ask:target.id}:{detail,picture:shot.split(',')[1]||''}})
   words.value='';aim(null)
   // The picture belongs to the request it was taken for.
   shot=picture();detail=describe();aim(null);paint()
   say(row.delivered?'Sent. Keep playing, and the answer will pop up here.':'Saved. Claude can’t be reached right now, so the game will keep trying while it’s open.')
   await refresh()
  }catch(e){say(e.message,true)}finally{busy=false}
 }
 async function link(){
  if(busy)return
  busy=true;say('Linking…')
  try{
   const {token}=await call({action:'link',password:$('fixPassword').value})
   me={token}
   if(!write(store,me)){me=null;throw Error('Browser storage is blocked. Allow site data to link this computer.')}
   $('fixPassword').value='';reveal();aim(null)
   say('Linked. Press Speak once now and allow the microphone, so it’s ready for the couch.');$('fixSpeak').focus()
   refresh()
  }catch(e){say(e.message,true)}finally{busy=false}
 }
 function paint(){$('fixShot').src=shot||'data:,';$('fixShot').hidden=!shot||!!target}
 function open(setup=false){
  if(box.open||!started||!me&&!setup)return
  if(me){shot=picture();detail=describe()}
  if(!$('menu').open||itemDial.active)menu(true)
  $('menu').close();box.showModal();box.scrollTop=0
  reveal();say('')
  $('fixKeys').textContent=pad.using?pad.legend('A  Choose     X  Speak or stop     B  Close'):'Enter  Send     Esc  Close     F7  Open from anywhere'
  if(!me){$('fixPassword').focus();return}
  aim(null);paint();show();$('fixSend').focus()
  if(!setup)listen()
  refresh()
 }
 function close(){
  if(typeof padText!=='undefined')padText.dismiss()
  hush();$('fixPassword').value='';box.close();menu(false);schedule()
 }
 $('fixClose').onclick=close
 $('fixSpeak').onclick=listen
 $('fixSend').onclick=send
 $('fixFresh').onclick=()=>{words.value='';aim(null);say('');$('fixSpeak').focus()}
 $('fixJoin').onclick=link
 $('fixButton').onclick=()=>open()
 $('fixSetup').onclick=()=>open(true)
 $('fixUnlink').onclick=()=>{call({action:'unlink'}).catch(()=>{});me=null;asks=[];write(store,null);reveal();say('This computer is no longer linked.');$('fixPassword').focus()}
 box.oncancel=e=>{e.preventDefault();close()}
 box.onkeydown=e=>{
  e.stopPropagation()
  if(e.key==='Escape'){e.preventDefault();close()}
  else if(e.key==='Enter'&&!e.shiftKey&&(e.target===words||e.target===$('fixPassword'))){e.preventDefault();e.target===words?send():link()}
 }
 window.addEventListener('keydown',e=>{
  if(e.code!=='F7'||e.repeat||!me||!started||e.altKey||e.ctrlKey||e.metaKey)return
  e.preventDefault();e.stopImmediatePropagation();box.open?close():open()
 },true)
 document.addEventListener('visibilitychange',()=>{if(document.hidden){hush();clearTimeout(timer)}else refresh()})
 document.addEventListener('perigeeready',refresh)
 reveal()
 return {open,listen,get linked(){return !!me}}
})()
