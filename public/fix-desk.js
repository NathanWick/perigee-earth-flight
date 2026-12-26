// One screen for telling the maker of the game something, from the couch. On a
// computer the owner has linked it holds fix requests: the words, a picture and
// the spot go to the game's own server, which passes them on to Claude, and
// answers come back as notices. For everyone else it sends feedback, which the
// server only keeps for the owner to read (worker/feedback.js).
globalThis.fixDesk=(()=>{
 const store='nmc.fix',seenStore='nmc.fixSeen',heardStore='nmc.feedbackSeen',endpoint='/api/fix',feedbackPoint='/api/feedback'
 const box=$('fixDesk'),words=$('fixText'),list=$('fixList'),state=$('fixState')
 const Listener=globalThis.SpeechRecognition||globalThis.webkitSpeechRecognition
 const read=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}}
 const write=(k,v)=>{try{if(v==null)localStorage.removeItem(k);else localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}}
 const labels={sent:'Sent',working:'Working on it',question:'Needs your answer',live:'Live',closed:'Closed'}
 let me=read(store),asks=[],made=new Map(),madeMark=0,target=null,shot=Promise.resolve(''),detail=null,note='',busy=false,ear=null,timer=0,polling=false,linking=false,players=[],playersAt=-Infinity
 if(!/^[a-f0-9]{32}$/.test(me?.token||''))me=null
 // Recent script errors explain more than any description can.
 const errors=[]
 const fault=text=>{errors.push(new Date().toISOString().slice(11,19)+' '+String(text).slice(0,300));if(errors.length>8)errors.shift()}
 window.addEventListener('error',e=>{if(e.message)fault(e.message+' '+(e.filename||'').split('/').pop()+':'+e.lineno)})
 window.addEventListener('unhandledrejection',e=>fault(e.reason?.stack||e.reason))
 const say=(text,bad=false)=>{state.textContent=text;state.classList.toggle('bad',bad)}
 const newId=()=>crypto.randomUUID().replaceAll('-','')
 const build=()=>String(globalThis.gameUpdate?.build||'')
 async function call(msg,point=endpoint){
  let res,data
  try{
   res=await fetch(point,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({...msg,token:msg.token||me?.token}),signal:AbortSignal.timeout(20000)})
   data=await res.json()
  }catch{throw Error('Can’t reach the game’s server. Your words are still here, so try again.')}
  if(!res.ok){
   if(res.status===401&&point===endpoint&&msg.action!=='link'){me=null;write(store,null);reveal()}
   throw Error(data?.error||'Something went wrong. Try again.')
  }
  return data
 }
 // The owner's words go to Claude, a player's to the owner.
 async function post({note,text,ask,detail,shot}){
  const seen=ask?{ask:ask.id}:{detail,picture:(await shot).split(',')[1]||''}
  if(me)return call({action:'send',note,text,...seen})
  let visitor
  try{visitor=localStorage.getItem('nmc.visitor')||undefined}catch{}
  return call({action:'send',note,text,...seen,visitor,player:globalThis.account?.token||undefined},feedbackPoint)
 }
 // How much of the farthest layer is pure black, from 0 to 1. The planet never
 // is, so a high number tells a failed picture from a dark night.
 let seen
 function blackness(from){
  if(!from?.width||!from.height)return
  const small=document.createElement('canvas'),w=small.width=32,h=small.height=18
  const ink=small.getContext('2d',{willReadFrequently:true});ink.drawImage(from,0,0,w,h)
  const d=ink.getImageData(0,0,w,h).data
  let n=0
  for(let i=0;i<d.length;i+=4)if(!(d[i]||d[i+1]||d[i+2]))n++
  return +(n/(w*h)).toFixed(2)
 }
 // Copies inside the frame it draws, because WebGL canvases are cleared once
 // they are shown. Packing the copy into a JPEG happens off to the side, so
 // it can't hold up the first words. Resolves to a data address, or ''.
 function picture(){
  try{
   draw()
   const layers=sceneLayers()
   const w=1280,h=Math.round(w*innerHeight/innerWidth),sheet=document.createElement('canvas')
   sheet.width=w;sheet.height=Math.min(h,1600)
   seen=blackness(layers[0]?.[0])
   const ink=sheet.getContext('2d');ink.fillStyle='#071019';ink.fillRect(0,0,w,sheet.height)
   for(const [from,weight,,top=0] of layers)if(from?.width&&from.height){ink.globalAlpha=weight;ink.drawImage(from,0,top*sheet.height,w,(1-top)*sheet.height)}
   const pack=quality=>new Promise(done=>sheet.toBlob(blob=>{
    if(!blob)return done('')
    const reader=new FileReader();reader.onload=()=>done(reader.result);reader.onerror=()=>done('');reader.readAsDataURL(blob)
   },'image/jpeg',quality))
   return me?pack(.8).then(url=>url.length<1200000?url:pack(.5)):pack(.6).then(url=>url.length<480000?url:pack(.3)).then(url=>url.length<480000?url:'')
  }catch(e){fault('Picture: '+e?.message);return Promise.resolve('')}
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
  // The animals close by, with what each wants and what is in its way.
  add(()=>{
   const list=near?globalThis.wildMotives?.meant?.(view(s),3):null
   return list?.length?{animals:list.map(({name,d,aimed,lines,row})=>({name,away:round(d,1),...aimed&&{aimed},state:lines.join('\n'),row}))}:{}
  })
  add(()=>({globe:{black:seen,...gpuRender?gpuRender.report?.(flightView()):{painted:true}}}))
  out.errors=errors.slice()
  return out
 }
 // Listening. Chrome sends speech to Google and Safari to Apple to turn it
 // into text, so it only ever runs while the player asked for it.
 const blocked=()=>me?'The microphone is blocked. Click the icon next to the web address, allow it, then press Speak.':'The microphone is off. Type your feedback here instead.'
 // `phase` follows the microphone, not the button: 'starting' until the
 // browser reports that sound is coming in, 'ready' from then on, 'hearing'
 // once it notices speech. Only the player turns it off.
 //
 // Measured in Chrome: words appear 0.2 to 0.6 seconds after they are said,
 // but one session that runs past about 35 seconds stalls for seconds and
 // drops whole sentences. So a long note is a chain of short sessions on one
 // open microphone. The next one starts in a pause, before the last one stops,
 // and each keeps its own part of the text. Browsers that can't listen to a
 // chosen track get one session at a time, started again whenever it ends.
 const young=12000,old=25000,oldest=32000
 function hear({heard,phase,failed,couch=false}){
  const parts=[]
  let mic=null,now=null,done=null,timer=0,watch=0,misses=0,over=false,state='',proven=false,said=0
  const tell=p=>{if(!over&&!done){state=p;phase(p,!!mic?.pad)}}
  const quit=()=>{
   over=true;clearTimeout(timer);clearInterval(watch);mic?.close()
   for(const p of parts)p.leave()
  }
  const finished=()=>{const after=done;quit();after?.()}
  const fail=code=>{
   quit()
   failed(code==='not-allowed'||code==='service-not-allowed'?blocked():code==='audio-capture'?'No microphone found.':
    code==='network'?'Speech needs the internet. Type instead, or try again.':'Listening stopped. Press Speak to try again.')
  }
  function begin(){
   const turn=new Listener(),part={turn,text:'',at:performance.now(),live:true,track:mic?.track.clone()}
   let error=''
   part.leave=()=>{
    if(!part.live)return
    part.live=false;part.track?.stop()
    turn.onresult=turn.onend=turn.onerror=turn.onaudiostart=turn.onaudioend=turn.onspeechstart=null
   }
   parts.push(part);now=part
   turn.continuous=true;turn.interimResults=true;turn.lang=navigator.language||'en-US'
   turn.onaudiostart=()=>{if(state==='starting')tell('ready')}
   turn.onspeechstart=()=>tell('hearing')
   turn.onaudioend=()=>{if(now===part)tell('starting')}
   turn.onresult=e=>{
    const text=Array.from(e.results,r=>r[0].transcript).join(' ').replace(/\s+/g,' ').trim()
    if(!text)return
    misses=0;proven=true;said=performance.now();part.text=text
    if(state!=='hearing')tell('hearing')
    heard(parts.map(p=>p.text).filter(Boolean).join(' '))
   }
   turn.onerror=e=>{
    error=e.error
    if(['no-speech','aborted','network'].includes(error)||now!==part)return
    if(done)finished()
    // The chosen microphone didn't work out. Let the browser use its own.
    else if(mic&&!proven&&error!=='not-allowed'){mic.close();mic=null}
    else fail(error)
   }
   turn.onend=()=>{
    part.leave()
    if(done){if(!parts.some(p=>p.live))finished();return}
    if(now!==part)return
    // Silence is normal. Only a microphone that keeps failing is given up on.
    if(error&&error!=='no-speech'){if(++misses>5)return fail(error)}else misses=0
    tell('starting')
    timer=setTimeout(start,misses*400)
   }
   if(part.track)turn.start(part.track);else turn.start()
  }
  const start=()=>{try{begin()}catch{fail('')}}
  // Checks for a pause to change sessions in, and for a controller whose
  // microphone gives no sound at all.
  function look(){
   if(!mic||done||over||!now?.live)return
   const t=performance.now(),age=t-now.at,quiet=mic.quiet(t)??t-said-500
   if(mic.pad&&!proven&&(mic.silent(t)??t-mic.at>6000)){deaf=true;listenOn();return}
   if(now.text&&age>young&&quiet>350||age>old&&quiet>150||age>oldest){
    const last=now.turn
    try{begin()}catch{return fail('')}
    try{last.stop()}catch{}
   }
  }
  // Opens a microphone and carries on there. Also runs when one is unplugged.
  async function listenOn(){
   try{now?.turn.stop()}catch{}
   mic?.close();mic=null;now=null
   tell('starting')
   let next=null
   try{next=await openMic(couch&&!deaf)}
   catch(e){
    if(over||done)return
    if(e?.name==='NotAllowedError')return fail('not-allowed')
    if(e?.name==='NotFoundError')return fail('audio-capture')
   }
   if(over||done){next?.close();return}
   mic=next
   if(mic)mic.track.onended=()=>{if(!over&&!done)listenOn()}
   start()
  }
  if('processLocally' in Listener.prototype&&navigator.mediaDevices?.getUserMedia){listenOn();watch=setInterval(look,60)}
  else{tell('starting');begin()}
  return {
   cancel(){
    if(over)return
    const live=parts.filter(p=>p.live),after=done
    quit()
    for(const {turn} of live)try{turn.abort?turn.abort():turn.stop()}catch{}
    after?.()
   },
   // The last words often arrive only after the microphone is told to stop.
   finish(){
    if(over||!parts.some(p=>p.live)){quit();return Promise.resolve()}
    return new Promise(after=>{
     tell('finishing')
     done=after;clearTimeout(timer);timer=setTimeout(finished,3000)
     try{now?.live&&now.turn.stop()}catch{finished()}
    })
   }
  }
 }
 // A PlayStation controller on a cable is also a microphone. Chrome adds the
 // maker and model numbers to its name.
 const padMic=/dualsense|dualshock|054c:(0ce6|0df2|05c4|09cc)/i
 let deaf=false
 async function openMic(couch){
  const ask=id=>navigator.mediaDevices.getUserMedia({audio:{...id&&{deviceId:{exact:id}},channelCount:1,echoCancellation:false,noiseSuppression:true,autoGainControl:true}})
  const find=async()=>couch?(await navigator.mediaDevices.enumerateDevices()).find(d=>d.kind==='audioinput'&&padMic.test(d.label)):null
  const held=async()=>{const d=await find().catch(()=>null);return d?ask(d.deviceId).catch(()=>null):null}
  let stream=await held(),pad=!!stream
  if(!stream){
   stream=await ask()
   // Names stay hidden until a microphone has been allowed once.
   const better=padMic.test(stream.getAudioTracks()[0].label)?null:await held()
   if(better){for(const t of stream.getTracks())t.stop();stream=better;pad=true}
  }
  const track=stream.getAudioTracks()[0],at=performance.now()
  let ctx=null,ear=null,wave=null,floor=1,loud=at,sound=false
  try{
   ctx=new AudioContext();ear=ctx.createAnalyser();ear.fftSize=2048;wave=new Float32Array(2048)
   ctx.createMediaStreamSource(stream).connect(ear)
  }catch{}
  // Loudness against the quietest the room has been lately.
  const level=t=>{
   if(ctx?.state!=='running')return false
   ear.getFloatTimeDomainData(wave)
   let sum=0
   for(const v of wave)sum+=v*v
   const rms=Math.sqrt(sum/wave.length)
   if(rms>1e-5)sound=true
   floor=Math.min(rms,floor*1.02+5e-6)
   if(rms>Math.max(.002,floor*3))loud=t
   return true
  }
  return {
   track,pad,at,
   quiet:t=>level(t)?t-loud:null,
   silent:t=>ctx?.state==='running'?!sound&&t-at>1500:null,
   close(){track.onended=null;for(const t of stream.getTracks())t.stop();ctx?.close().catch(()=>{});ctx=null}
  }
 }
 const signs={
  starting:['Wait…','Getting the microphone ready'],
  ready:['Talk now','The microphone stays on'],
  hearing:['I hear you','Pause as long as you like'],
  finishing:['Got it','The microphone is off']
 }
 function sign(host,phase,title,help,couch){
  if(host.dataset.phase!==phase)host.dataset.phase=phase
  const [a,b]=couch&&phase==='ready'?[signs.ready[0],'Through your controller']:signs[phase]||['','']
  for(const [el,text] of [[host.querySelector('.micSays'),title||a],[host.querySelector('.micHelp'),help||b]])if(el.textContent!==text)el.textContent=text
 }
 const waitingLong='If the browser asks, allow the microphone'
 let slow=0
 function mic(phase,couch){
  clearTimeout(slow)
  $('fixMic').hidden=!phase
  box.classList.toggle('hearing',phase==='ready'||phase==='hearing')
  if(!phase)return
  sign($('fixMic'),phase,'','',couch)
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
    couch:pad.using,phase:mic,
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
  talking=null;if(!was.sending)was.ear?.cancel();voice.hidden=true;$('padWheel').dataset.talking=''
  // Something else closed the wheel, such as another window or the menu.
  if(!was.settled&&was.text){draft=was;notify('Not sent yet. Pick '+title()+' again to carry on where you stopped.','warning')}
 }
 // Words can arrive 25 times a second. Draw them once a frame.
 let due=false
 function redraw(){if(!due){due=true;requestAnimationFrame(()=>{due=false;if(talking)drawTalk()})}}
 function talk(){
  if(!Listener||talking||box.open)return false
  const last=draft,ask=last?last.ask:asks.find(a=>a.state==='question')||null,start=last?.text||''
  const mine=talking={text:start,ask,phase:'starting',at:performance.now(),shot:last?.shot,detail:last?.detail,follow:true,size:0}
  try{
   mine.ear=hear({
    couch:pad.using,phase:(p,couch)=>{mine.phase=p;mine.couch=couch;mine.at=performance.now();redraw()},
    heard:text=>{mine.text=((start?start+' ':'')+text).slice(0,words.maxLength);redraw()},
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
 const wordSizes=[3.6,3.1,2.7]
 function drawTalk(){
  const {ask,text}=talking,keys=pad.using
  signTalk()
  $('voiceFor').textContent=ask?'Answer Claude':title()
  // Players see where their words go before they say any.
  const promise=!me&&!text
  $('voiceAsk').textContent=ask?ask.notes.filter(n=>n.claude).at(-1)?.text||'':promise?goesTo:''
  $('voiceAsk').hidden=!ask&&!promise;voice.classList.toggle('asking',!!ask)
  said.textContent=text;said.hidden=!text
  // A longer note opens into a card, with smaller words before any scrolling.
  // Words only shrink while a note grows, so each draw measures once.
  const long=text.length>(ask?0:44)
  if(long!==talking.long){talking.long=long;talking.size=0;voice.classList.toggle('long',long)}
  for(;;talking.size++){
   said.style.setProperty('--words',wordSizes[talking.size]+'cqw')
   if(talking.size===wordSizes.length-1||said.scrollHeight<=said.clientHeight+1)break
  }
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
  else sign(voice,phase,'','',talking.couch)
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
 // The wheel closes at once. The last words are still on their way, and the
 // note goes out when they are in.
 async function sendTalk(){
  const mine=talking
  if(mine.closing)return
  if(mine.phase==='starting'&&!mine.text)return quitTalk('Nothing to send yet')
  mine.closing=mine.sending=true
  const last=mine.ear.finish()
  quitTalk(me?'Sending to Claude…':'Sending your feedback…')
  await last
  const {text,ask,shot,detail}=mine
  if(!text)return notify('I didn’t hear anything')
  const kept={text,ask,shot,detail,note:newId()}
  try{
   const row=await post(kept)
   if(!me)return notify('Feedback sent. Thank you!')
   notify(row.delivered?'Sent to Claude · '+(text.length>90?text.slice(0,89)+'…':text):'Saved · The game will keep trying to reach Claude','claude')
   refresh()
  }catch(e){draft=kept;notify('Not sent. Your words are kept in '+title()+' in the menu.','warning')}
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
 const title=()=>me?'Tell Claude':'Send feedback'
 const goesTo='Goes to the maker of the game, with a picture of the game and where you are in it'
 function reveal(){
  const on=!!me
  if(on)linking=false
  box.classList.toggle('mine',on)
  $('fixUnlink').hidden=!on
  $('fixName').textContent=on?'Tell Claude what to fix':title()
  $('padWheel').querySelector('[data-action=fix] span').textContent=title()
  $('fixSetup').querySelector('span').textContent=on?'This computer is linked':'Owner only'
  $('fixLink').hidden=!linking;$('fixMain').hidden=$('fixTools').hidden=linking
  if(linking)$('fixTitle').textContent='Fix requests to Claude'
  if(!on){players=[];playersAt=-Infinity;show();showPlayers()}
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
  $('fixTitle').textContent=a?'Reply to Claude':title()
  $('fixAbout').textContent=a?'About: '+(a.notes[0]?.text||''):!me?goesTo+'.':[detail?.place,detail?.doing,'Build '+detail?.build].filter(Boolean).join(' · ')
  showShot()
  $('fixFresh').hidden=!a
  words.placeholder=a?'Your answer':me?'What should change?':'What do you like, what is broken, what is missing?'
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
   if(performance.now()-playersAt>(box.open?20000:300000))try{await fetchPlayers()}catch(e){fault('Feedback: '+e?.message)}
  }catch{}finally{polling=false;schedule()}
 }
 // What players sent, for the owner to read here. A stranger wrote it, so it
 // is only ever shown as text.
 async function fetchPlayers(){
  playersAt=performance.now()
  const before=players[0]?.seq,{feedback}=await call({action:'list'},feedbackPoint)
  if(!me)return
  const changed=feedback.length!==players.length||feedback[0]?.seq!==before
  players=feedback
  const top=players[0]?.seq||0,seen=read(heardStore)||0
  if(top>seen){
   write(heardStore,top)
   const news=players.filter(f=>f.seq>seen).length,{from,text}=players[0]
   if(!box.open&&started)notify('Feedback · '+(news>1?news+' new notes from players':from+': '+(text.length>120?text.slice(0,119)+'…':text)),'claude')
  }
  if(changed)showPlayers()
 }
 function showPlayers(){
  $('fixPlayers').hidden=!players.length
  $('playerList').replaceChildren(...players.map(f=>{
   const card=document.createElement('div'),row=document.createElement('div'),d=f.detail
   card.className='fixCard';row.className='fixRow'
   card.append(line('small',[f.from,new Date(f.stamp).toLocaleString([],{dateStyle:'medium',timeStyle:'short'}),d.place,d.mode,d.build&&'Build '+d.build].filter(v=>typeof v==='string').join(' · '),'fixTag'),line('p',f.text))
   const button=(name,run)=>{const b=line('button',name);b.type='button';b.onclick=()=>run(b).catch(e=>say(e.message,true));row.append(b)}
   if(f.picture)button('Show picture',async b=>{
    const {data}=await call({action:'picture',note:f.note},feedbackPoint),image=new Image()
    image.alt='What '+f.from+' saw';image.src='data:image/jpeg;base64,'+data
    row.before(image);$('fixClose').focus({preventScroll:true});b.remove()
   })
   button('Delete',async()=>{
    await call({action:'drop',note:f.note},feedbackPoint)
    players=players.filter(o=>o!==f);showPlayers();$('fixSend').focus();say('Feedback deleted.')
   })
   card.append(row);return card
  }))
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
  if(!text||!box.open){busy=false;if(box.open)say(me?'Say or type what you want changed first.':'Say or type your feedback first.',true);return}
  say('Sending…')
  try{
   const row=await post({note,text,ask:target,detail,shot})
   words.value='';aim(null)
   // The picture belongs to the request it was taken for.
   shot=picture();detail=describe();aim(null)
   say(!me?'Sent. Thank you! It goes straight to the maker of the game.':row.delivered?'Sent. Keep playing, and the answer will pop up here.':'Saved. Claude can’t be reached right now, so the game will keep trying while it’s open.')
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
 async function showShot(){
  const mine=shot,url=await mine
  if(mine!==shot)return
  $('fixShot').src=url||'data:,';$('fixShot').hidden=!url||!!target
 }
 function open(setup=false){
  if(box.open||!started)return
  linking=setup&&!me
  if(!linking){shot=picture();detail=describe()}
  if(!$('menu').open||itemDial.active)menu(true)
  $('menu').close();box.showModal();box.scrollTop=0
  reveal();say('')
  $('fixKeys').hidden=!pad.using&&matchMedia('(hover:none) and (pointer:coarse)').matches
  $('fixKeys').textContent=pad.using?pad.legend('A  Choose     X  Speak or stop     B  Close'):'Enter  Send     Esc  Close     F7  Open from anywhere'
  if(linking){$('fixPassword').focus();return}
  const kept=draft
  draft=null
  if(kept){shot=kept.shot;detail=kept.detail}
  words.value=''
  aim(kept?.ask||null,!!kept);show()
  if(kept){words.value=kept.text;note=kept.note||note;say('Change anything you like, then press Send.');words.focus()}
  // A player chooses whether to speak or type, so no question about the
  // microphone comes up unasked.
  else if(!me){if(pad.using)$('fixSpeak').focus();else words.focus()}
  else{$('fixSend').focus();if(!setup)listen()}
  refresh()
 }
 function close(){
  if(typeof padText!=='undefined')padText.dismiss()
  // Closing is not cancelling. Unsent words wait for the next time.
  const text=!linking&&!busy?words.value.trim():''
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
 $('fixUnlink').onclick=()=>{call({action:'unlink'}).catch(()=>{});me=null;asks=[];made=new Map();madeMark=0;globalThis.games?.bring([]);write(store,null);linking=true;reveal();say('This computer is no longer linked.');$('fixPassword').focus()}
 box.oncancel=e=>{e.preventDefault();close()}
 box.onkeydown=e=>{
  e.stopPropagation()
  if(e.key==='Escape'){e.preventDefault();close()}
  else if(e.key==='Enter'&&!e.shiftKey&&(e.target===words||e.target===$('fixPassword'))){e.preventDefault();e.target===words?send():link()}
 }
 window.addEventListener('keydown',e=>{
  if(e.code!=='F7'||e.repeat||!started||e.altKey||e.ctrlKey||e.metaKey)return
  e.preventDefault();e.stopImmediatePropagation();box.open?close():open()
 },true)
 document.addEventListener('visibilitychange',()=>{if(document.hidden){hush();if(talking)quitTalk();clearTimeout(timer)}else refresh()})
 document.addEventListener('perigeeready',refresh)
 reveal()
 return {open,listen,talk,talkKey,tickTalk,scrollTalk,endTalk,get talking(){return !!talking},get linked(){return !!me},get composing(){return !linking}}
})()
