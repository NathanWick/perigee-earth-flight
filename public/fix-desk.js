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
 let me=read(store),asks=[],made=new Map(),madeMark=0,target=null,shot='',detail=null,note='',busy=false,ear=null,timer=0,polling=false
 if(!/^[a-f0-9]{32}$/.test(me?.token||''))me=null
 // Recent script errors explain more than any description can.
 const errors=[]
 const fault=text=>{errors.push(new Date().toISOString().slice(11,19)+' '+String(text).slice(0,300));if(errors.length>8)errors.shift()}
 window.addEventListener('error',e=>{if(e.message)fault(e.message+' '+(e.filename||'').split('/').pop()+':'+e.lineno)})
 window.addEventListener('unhandledrejection',e=>fault(e.reason?.stack||e.reason))
 const say=(text,bad=false)=>{state.textContent=text;state.classList.toggle('bad',bad)}
 const newId=()=>crypto.randomUUID().replaceAll('-','')
 const build=()=>String(globalThis.gameUpdate?.build||'')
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
   const layers=sceneLayers()
   const w=1280,h=Math.round(w*innerHeight/innerWidth),sheet=document.createElement('canvas')
   sheet.width=w;sheet.height=Math.min(h,1600)
   const ink=sheet.getContext('2d');ink.fillStyle='#071019';ink.fillRect(0,0,w,sheet.height)
   for(const [from,weight,,top=0] of layers)if(from?.width&&from.height){ink.globalAlpha=weight;ink.drawImage(from,0,top*sheet.height,w,(1-top)*sheet.height)}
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
   s.walk?(s.wings?'Suit flight':s.swim?'Swimming':'On foot'):'Flying the ship',view:s.walk?walkingThird()?'Third person':'First person':globalThis.shipCabin?.active?shipCabin.third?'Third person':'First person':firstPerson?'Pilot view':'Chase camera'}))
  add(()=>({holding:document.querySelector('button[id^=tool][aria-pressed=true]')?.getAttribute('aria-label')||undefined,panel:panel||undefined}))
  add(()=>({controller:pad.using,screen:innerWidth+'×'+innerHeight+' @'+devicePixelRatio,graphics:earthBoot.state.surface+' · level '+earthBoot.state.level,browser:navigator.userAgent}))
  out.errors=errors.slice()
  return out
 }
 // Listening. Chrome sends speech to Google and Safari to Apple to turn it
 // into text, so it only ever runs while the player asked for it.
 const blocked='The microphone is blocked. Click the icon next to the web address, allow it, then press Speak.'
 // `phase` follows the microphone, not the button: 'starting' until the
 // browser reports that sound is coming in, 'ready' from then on, 'hearing'
 // once it notices speech. Browsers end a session on their own after a pause
 // or about a minute. It then starts again and keeps the words so far, so
 // only the player turns it off.
 function hear({heard,phase,failed}){
  let turn=null,before='',text='',done=null,timer=0,misses=0,over=false,idle=false
  const quit=()=>{over=true;clearTimeout(timer);if(turn)turn.onresult=turn.onend=turn.onerror=turn.onaudiostart=turn.onaudioend=turn.onspeechstart=null}
  const finished=()=>{const tell=done;quit();tell?.()}
  const fail=code=>{
   quit()
   failed(code==='not-allowed'||code==='service-not-allowed'?blocked:code==='audio-capture'?'No microphone found.':
    code==='network'?'Speech needs the internet. Type instead, or try again.':'Listening stopped. Press Speak to try again.')
  }
  function begin(){
   let live=false,error=''
   const awake=()=>{if(!live){live=true;if(!done)phase('ready')}}
   idle=false
   turn=new Listener()
   turn.continuous=true;turn.interimResults=true;turn.lang=navigator.language||'en-US'
   turn.onaudiostart=awake
   turn.onspeechstart=()=>{awake();if(!done)phase('hearing')}
   turn.onaudioend=()=>{live=false;if(!done)phase('starting')}
   turn.onresult=e=>{
    const now=Array.from(e.results,r=>r[0].transcript).join(' ').replace(/\s+/g,' ').trim()
    if(!now)return
    awake();misses=0
    text=(before?before+' ':'')+now
    if(!done)phase('hearing')
    heard(text)
   }
   turn.onerror=e=>{
    error=e.error
    if(['no-speech','aborted','network'].includes(error))return
    if(done)finished();else fail(error)
   }
   turn.onend=()=>{
    if(done)return finished()
    before=text
    // Silence is normal. Only a microphone that keeps failing is given up on.
    if(error&&error!=='no-speech'){if(++misses>5)return fail(error)}else misses=0
    phase('starting');idle=true
    timer=setTimeout(()=>{try{begin()}catch{fail('')}},misses*400)
   }
   turn.start()
  }
  phase('starting');begin()
  return {
   cancel(){if(over)return;const last=turn,tell=done;quit();try{last.abort?last.abort():last.stop()}catch{};tell?.()},
   // The last words often arrive only after the microphone is told to stop.
   finish(){
    if(over||idle){quit();return Promise.resolve()}
    return new Promise(tell=>{
     done=tell;timer=setTimeout(finished,3000)
     phase('finishing')
     try{turn.stop()}catch{finished()}
    })
   }
  }
 }
 const signs={
  starting:['Wait…','Getting the microphone ready'],
  ready:['Talk now','The microphone stays on'],
  hearing:['I hear you','Pause as long as you like'],
  finishing:['Got it','The microphone is off']
 }
 function sign(host,phase,title,help){
  if(host.dataset.phase!==phase)host.dataset.phase=phase
  const [a,b]=signs[phase]||['','']
  for(const [el,text] of [[host.querySelector('.micSays'),title||a],[host.querySelector('.micHelp'),help||b]])if(el.textContent!==text)el.textContent=text
 }
 const waitingLong='If the browser asks, allow the microphone'
 let slow=0
 function mic(phase){
  clearTimeout(slow)
  $('fixMic').hidden=!phase
  box.classList.toggle('hearing',phase==='ready'||phase==='hearing')
  if(!phase)return
  sign($('fixMic'),phase)
  if(phase==='starting')slow=setTimeout(()=>sign($('fixMic'),'starting','',waitingLong),2500)
 }
 function hush(){ear?.cancel();ear=null;mic('');$('fixSpeak').textContent='Speak'}
 async function settle(){
  const was=ear
  if(!was)return
  await was.finish()
  if(ear===was)hush()
 }
 async function listen(){
  if(ear){await settle();if(!busy)say('Press Send when it reads right.');return}
  if(!Listener){say('This browser can’t listen. Type your request, or use Chrome or Safari.',true);return}
  const start=words.value.trim()
  say('Listening until you press Stop or Send.')
  try{
   ear=hear({
    phase:mic,
    heard:text=>{words.value=((start?start+' ':'')+text).slice(0,words.maxLength);words.scrollTop=words.scrollHeight},
    failed:text=>{hush();say(text,true)}
   })
  }catch{hush();say('Listening didn’t start. Press Speak again.',true);return}
  $('fixSpeak').textContent='Stop'
 }
 // The dial's own voice note. The wheel stays up and shows every word. It
 // listens through pauses, and only the player sends or cancels it.
 const voice=$('fixVoice'),said=$('voiceWords')
 let talking=null,draft=null
 function endTalk(){
  const was=talking
  if(!was)return
  talking=null;was.ear?.cancel();voice.hidden=true;$('padWheel').dataset.talking=''
  // Something else closed the wheel, such as another window or the menu.
  if(!was.settled&&was.text){draft=was;notify('Not sent yet. Pick Tell Claude again to carry on where you stopped.','warning')}
 }
 function talk(){
  if(!me||!Listener||talking||box.open)return false
  const last=draft,ask=last?last.ask:asks.find(a=>a.state==='question')||null,start=last?.text||''
  const mine=talking={text:start,ask,phase:'starting',at:performance.now(),shot:last?.shot,detail:last?.detail,follow:true}
  try{
   mine.ear=hear({
    phase:p=>{mine.phase=p;mine.at=performance.now();if(talking===mine)drawTalk()},
    heard:text=>{mine.text=((start?start+' ':'')+text).slice(0,words.maxLength);if(talking===mine)drawTalk()},
    failed:text=>{mine.settled=true;pad.closeWheel();draft=mine.text?mine:null;open();hush();say(text,true)}
   })
  }catch{talking=null;return false}
  draft=null
  // The picture takes a moment, so the microphone starts first.
  if(!mine.detail){mine.shot=picture();mine.detail=describe()}
  $('padWheel').dataset.talking='yes';voice.hidden=false;drawTalk()
  return true
 }
 function quitTalk(text){if(talking)talking.settled=true;pad.closeWheel();if(text)notify(text)}
 function drawTalk(){
  const {ask,text}=talking,keys=pad.using
  signTalk()
  $('voiceFor').textContent=ask?'Answer Claude':'Tell Claude'
  $('voiceAsk').textContent=ask?ask.notes.filter(n=>n.claude).at(-1)?.text||'':''
  $('voiceAsk').hidden=!ask;voice.classList.toggle('asking',!!ask)
  said.textContent=text;said.hidden=!text
  // A longer note opens into a card, with smaller words before any scrolling.
  voice.classList.toggle('long',text.length>(ask?0:44))
  for(const size of [3.6,3.1,2.7]){said.style.setProperty('--words',size+'cqw');if(said.scrollHeight<=said.clientHeight+1)break}
  const more=said.scrollHeight>said.clientHeight+1
  if(talking.follow)said.scrollTop=said.scrollHeight
  $('voiceMore').hidden=!more;$('voiceMore').textContent=keys?'Stick  Scroll':'↑ ↓  Scroll'
  $('voiceSend').textContent=keys?pad.legend('A  Send'):'Enter  Send'
  $('voiceStop').textContent=keys?pad.legend('B  Cancel'):'Esc  Cancel'
  $('voiceEdit').textContent=keys?pad.legend('X  Type'):'T  Type'
  $('voiceNew').hidden=!ask;$('voiceNew').textContent=keys?pad.legend('Y  New request'):'N  New request'
 }
 function signTalk(){
  const {phase,text,at}=talking
  if(text.length>=words.maxLength&&phase!=='finishing')sign(voice,phase,'Full','Send this one, then start another')
  else if(phase==='starting')sign(voice,phase,text?'One moment':'',performance.now()-at>2500?waitingLong:'')
  else sign(voice,phase)
 }
 function scrollTalk(by){
  if(!talking||!by)return
  said.scrollTop+=by
  talking.follow=said.scrollTop>=said.scrollHeight-said.clientHeight-4
 }
 // Waits for the last words. False when the note was cancelled meanwhile.
 async function wrapUp(){
  const mine=talking
  if(!mine||mine.closing)return false
  mine.closing=true
  await mine.ear.finish()
  return talking===mine
 }
 async function sendTalk(){
  if(talking.phase==='starting'&&!talking.text)return quitTalk('Nothing to send yet')
  if(!await wrapUp())return
  const {text,ask,shot,detail}=talking
  if(!text)return quitTalk('I didn’t hear anything')
  const kept={text,ask,shot,detail,note:newId()}
  quitTalk('Sending to Claude…')
  try{
   const row=await call({action:'send',note:kept.note,text,...ask?{ask:ask.id}:{detail,picture:shot.split(',')[1]||''}})
   notify(row.delivered?'Sent to Claude · '+(text.length>90?text.slice(0,89)+'…':text):'Saved · The game will keep trying to reach Claude','claude')
   refresh()
  }catch(e){draft=kept;notify('Not sent. Your words are kept in Tell Claude in the menu.','warning')}
 }
 // One input path for the controller, the keyboard and the two buttons.
 function talkKey(key){
  if(!talking)return false
  if(key==='send')sendTalk()
  else if(key==='cancel')quitTalk()
  else if(key==='up'||key==='down')scrollTalk(key==='up'?-60:60)
  else if(key==='new'&&talking.ask){talking.ask=null;drawTalk()}
  else if(key==='edit')wrapUp().then(on=>{if(on){draft=talking;talking.settled=true;pad.closeWheel();open()}})
  return true
 }
 function tickTalk(){if(talking&&!talking.closing)signTalk()}
 for(const [id,key] of [['voiceSend','send'],['voiceStop','cancel'],['voiceEdit','edit'],['voiceNew','new']])
  $(id).onclick=e=>{e.stopPropagation();talkKey(key)}
 said.onwheel=e=>{e.stopPropagation();scrollTalk(e.deltaY)}
 voice.onpointerdown=voice.onclick=e=>e.stopPropagation()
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
   if(made.has(a.id)){
    button('Play '+made.get(a.id).name,'play',()=>{close();globalThis.games?.start(made.get(a.id).id)})
    button('Remove game','drop',()=>drop(a))
   }else if(a.state==='live')button('Load the new build','load',renew)
   card.append(row);return card
  }))
  $('fixHistory').hidden=!asks.length
  if(at&&box.open)list.querySelector('[data-ask="'+at+'"][data-job="'+which+'"]')?.focus({preventScroll:true})
 }
 // Games that Claude wrote from a description. They come as data and are
 // checked before they load, so they need no new build and no reload.
 async function fetchGames(mark){
  if(mark===madeMark||!globalThis.games)return
  const rows=(await call({action:'games'})).games.map(({ask,game})=>({ask,game:{...game,id:'made'+ask.slice(0,12)}}))
  const kept=new Set(games.bring(rows.map(r=>r.game)))
  made=new Map(rows.filter(r=>kept.has(r.game.id)).map(r=>[r.ask,r.game]))
  madeMark=mark
 }
 async function drop(a){
  try{await call({action:'drop',ask:a.id});say('Game removed.');await refresh()}catch(e){say(e.message,true)}
 }
 async function renew(){
  say('Saving, then loading the new build…')
  try{
   if(globalThis.gameUpdate?.refresh)await gameUpdate.refresh()
   else{await worlds.keep();(globalThis.voyage?.page||globalThis).location.reload()}
  }catch(e){say(e?.message||'The world didn’t save, so nothing was reloaded.',true)}
 }
 function aim(a,quietly=false){
  target=a||null;note=newId()
  $('fixTitle').textContent=a?'Reply to Claude':'Tell Claude'
  $('fixAbout').textContent=a?'About: '+(a.notes[0]?.text||''):[detail?.place,detail?.doing,'Build '+detail?.build].filter(Boolean).join(' · ')
  $('fixShot').hidden=!!a||!shot
  $('fixFresh').hidden=!a
  words.placeholder=a?'Your answer':'What should change?'
  if(a&&!quietly){hush();words.value='';box.scrollTop=0;$('fixSpeak').focus();listen()}
 }
 async function refresh(){
  if(!me||polling)return
  polling=true
  try{
   const row=await call({action:'list'})
   asks=row.asks
   // The game is in the Games dial before the message about it shows.
   try{await fetchGames(row.games||0)}catch(e){fault('Games: '+e?.message)}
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
  busy=true
  await settle()
  const text=words.value.trim()
  if(!text||!box.open){busy=false;if(box.open)say('Say or type what you want changed first.',true);return}
  say('Sending…')
  try{
   const row=await call({action:'send',note,text,...target?{ask:target.id}:{detail,picture:shot.split(',')[1]||''}})
   words.value='';aim(null)
   // The picture belongs to the request it was taken for.
   shot=picture();detail=describe();aim(null);paint()
   say(row.delivered?'Sent. Keep playing, and the answer will pop up here.':'Saved. Claude can’t be reached right now, so the game will keep trying while it’s open.')
   await refresh()
  }catch(e){say(e.message,true);if(!box.open)draft={text,ask:target,shot,detail}}finally{busy=false}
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
  const kept=draft
  draft=null
  if(kept){shot=kept.shot;detail=kept.detail}
  words.value=''
  aim(kept?.ask||null,!!kept);paint();show()
  if(kept){words.value=kept.text;note=kept.note||note;say('Change anything you like, then press Send.');words.focus()}
  else{$('fixSend').focus();if(!setup)listen()}
  refresh()
 }
 function close(){
  if(typeof padText!=='undefined')padText.dismiss()
  // Closing is not cancelling. Unsent words wait for the next time.
  const text=me&&!busy?words.value.trim():''
  if(text)draft={text,ask:target,shot,detail}
  hush();$('fixPassword').value='';box.close();menu(false);schedule()
 }
 $('fixClose').onclick=close
 $('fixSpeak').onclick=listen
 $('fixSend').onclick=send
 $('fixFresh').onclick=()=>{hush();words.value='';aim(null);say('');$('fixSpeak').focus()}
 $('fixJoin').onclick=link
 $('fixButton').onclick=()=>open()
 $('fixSetup').onclick=()=>open(true)
 $('fixUnlink').onclick=()=>{call({action:'unlink'}).catch(()=>{});me=null;asks=[];made=new Map();madeMark=0;globalThis.games?.bring([]);write(store,null);reveal();say('This computer is no longer linked.');$('fixPassword').focus()}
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
 document.addEventListener('visibilitychange',()=>{if(document.hidden){hush();if(talking)quitTalk();clearTimeout(timer)}else refresh()})
 document.addEventListener('perigeeready',refresh)
 reveal()
 return {open,listen,talk,talkKey,tickTalk,scrollTalk,endTalk,get talking(){return !!talking},get linked(){return !!me}}
})()
