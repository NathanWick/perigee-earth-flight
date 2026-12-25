// A list of the large events running in this world. Each one can be paused
// without losing it, and a short test compares frames with and without it.
// A pause never edits the world. Saves keep the event as unfinished, and it
// continues when it is resumed or when the world is opened again.
globalThis.eventWatch=(()=>{
 const el=id=>document.getElementById(id),pinKey='perigee.eventWatch'
 const shared=()=>typeof room!=='undefined'&&!!room
 const far=d=>d<1000?Math.round(d)+' m':(d/1000).toFixed(d<10000?1:0)+' km'
 const sources=[],held=new Set(),results=new Map()
 function add(entry){
  const old=sources.findIndex(e=>e.id===entry.id)
  if(old<0)sources.push(entry)
  else sources[old]=entry
 }
 // World-clock time, the same clock that ages the events. It is also how a
 // sped-up day shows an event ending sooner.
 const clock=v=>{
  v=Math.max(0,Math.round(v))
  const h=Math.floor(v/3600),two=n=>String(n).padStart(2,'0')
  return (h?h+':'+two(Math.floor(v/60)%60):Math.floor(v/60))+':'+two(v%60)
 }
 function span(t){
  if(!t||!Number.isFinite(t.gone))return ''
  const left=t.left>20?5*Math.ceil(t.left/5):t.left
  return clock(t.gone)+' so far'+(t.open?', until you change it':
   Number.isFinite(left)?', '+(t.least?'at least ':'about ')+clock(left)+' left':'')
 }
 // Events without an end of their own are timed from when they were seen.
 // A short gap, such as water pausing between two steps, is the same event.
 const seen=new Map()
 function since(name){
  const now=performance.now(),at=globalThis.atmosphere?.time?.(s)??s.time
  let e=seen.get(name)
  if(!e||now-e.last>6000||at<e.start)seen.set(name,e={start:at})
  e.last=now
  return {gone:at-e.start}
 }
 const timed=e=>span(e.timing?.()||since(e.id))
 // How finely the nearest event of this kind is worked on and drawn.
 const fine=e=>{const d=globalThis.eventAtlas?.gauge?.(e.id)?.detail;return d?[d.work&&'Calculated: '+lower(d.work),d.drawn&&'Drawn: '+lower(d.drawn)].filter(Boolean):[]}
 const lower=v=>v[0].toLowerCase()+v.slice(1)
 const described=e=>[e.detail?.(),timed(e)].filter(Boolean).join(' · ')
 // Water kinds come from alpine.waterEvents. The bits match runoff::Pause.
 let water=[],waterAt=-1e9,waterMask=0
 function places(kinds){
  const now=performance.now()
  if(now-waterAt>240){waterAt=now;water=alpine.waterEvents?.()||[]}
  return water.filter(e=>kinds.includes(e[0]))
 }
 // Standing water that only sinks into the ground is still an event.
 const soaking=()=>{
  const m=alpine.hydro?.(),at=m?.floodSoaking?.()
  return !!at&&new Float64Array(m.memory.buffer,at,1)[0]>=.5
 }
 for(const [id,name,bit,kinds] of [
  ['channels','Dam and channel water',1,[12,13,14]],
  ['inlets','River inlet or large flood',2,[8,9]],
  ['waves','Impact wave',4,[7]],
  ['rivers','River rising or falling',8,[10]],
  ['floods','Poured and spreading water',16,[1,2,3,4,5,6]],
  ['tunnels','Tunnel water',32,[11]]])add({
  id,name,
  active:()=>places(kinds).length>0||id==='floods'&&soaking(),
  detail(){
   const list=places(kinds)
   if(!list.length)return ''
   const [x,y]=alpine.local(s),near=Math.min(...list.map(e=>Math.hypot(e[1]-x,e[2]-y)))
   return (list.length>1?list.length+' places, nearest ':'')+far(near)+' away'
  },
  hold(on){
   waterMask=on?waterMask|bit:waterMask&~bit
   alpine.hydro()?.waterPause?.(waterMask)
  }
 })
 const strikes=()=>globalThis.worldEvents
 add({id:'strikes',name:'Meteor, bomb, volcano or storm',active:()=>!!strikes()?.active,detail:()=>strikes()?.activity||'',timing:()=>strikes()?.timing,hold:on=>strikes()?.hold?.(on)})
 add({id:'quake',name:'Earthquake',active:()=>typeof motionFx!=='undefined'&&motionFx.shaking>0,timing:()=>motionFx.timing,hold:on=>{if(typeof motionFx!=='undefined')motionFx.hold(on)}})
 add({id:'timber',name:'Falling timber',active:()=>typeof fieldcraft!=='undefined'&&!!fieldcraft.timberMoving,hold(){}})
 add({id:'clouds',name:'Smoke, ash and drifting clouds',active:()=>!globalThis.groundId&&(globalThis.atmosphere?.drifting||0)>0,
  detail:()=>{const n=globalThis.atmosphere.drifting;return n+(n===1?' cloud':' clouds')},timing:()=>globalThis.atmosphere.timing,hold(){}})
 // Events that a rule gave a name (happenings.js).
 const named=()=>globalThis.happenings?.list||[]
 add({id:'stories',get name(){return named().at(-1)?.name||'Named event'},active:()=>named().length>0,
  detail(){const n=named().length;return n>1?n+' at once':''},timing(){const e=named().at(-1);return e&&happenings.timing(e)},hold(){}})
 const running=e=>{try{return !!e.active()}catch{return false}}
 function listed(){
  for(const e of globalThis.eventSources||[])if(!sources.includes(e))add(e)
  return sources.filter(e=>held.has(e.id)||running(e))
 }
 function set(id,on){
  const e=sources.find(e=>e.id===id)
  if(!e||on===held.has(id)||on&&shared())return false
  if(on)held.add(id)
  else held.delete(id)
  try{e.hold?.(on)}catch(error){console.warn('Event pause',id,error)}
  waterAt=-1e9
  return true
 }
 function release(){
  test=null
  for(const id of [...held])set(id,false)
  // A replayed or replaced world starts with every kind of water running.
  waterMask=0;alpine.hydro?.()?.waterPause?.(0)
 }

 // Work is the main thread's share of a frame. Alternate with and without
 // each event, so that turning the camera or loading affects both sides.
 const settle=350,phase=1200,longest=2500,enough=24,rounds=2
 let sampledAt=0,test=null,summary='',summaryUntil=0,last,work=0,worst=0,world
 const sum=()=>({ms:0,squares:0,frames:0,time:0,worst:0})
 let recent={...sum(),start:0},phaseFrames=0
 function find(){
  if(test||shared())return false
  const list=listed().filter(e=>!held.has(e.id)&&running(e)).slice(0,8)
  results.clear()
  if(!list.length){summary='No large events are running.';summaryUntil=performance.now()+8000;return false}
  const steps=[]
  for(let r=0;r<rounds;r++)for(const e of list)steps.push([e,false],[e,true])
  phaseFrames=0
  test={list,steps,at:0,clock:0,data:new Map(list.map(e=>[e.id,[sum(),sum()]]))}
  summary=''
  return true
 }
 function advance(gap,cpu){
  const [e,off]=test.steps[test.at]
  test.clock+=gap;phaseFrames++
  if(test.clock>settle&&phaseFrames>3){
   const a=test.data.get(e.id)[+off]
   a.ms+=cpu;a.squares+=cpu*cpu;a.frames++;a.time+=gap;a.worst=Math.max(a.worst,cpu)
  }
  // A slow computer needs longer for a fair number of frames.
  if(test.clock<phase||phaseFrames<enough&&test.clock<longest)return
  if(off)set(e.id,false)
  test.clock=phaseFrames=0
  if(++test.at<test.steps.length){
   const [next,pause]=test.steps[test.at]
   if(pause)set(next.id,true)
   return
  }
  finish()
 }
 function finish(){
  const done=test;test=null
  for(const e of done.list){
   const [on,off]=done.data.get(e.id)
   if(!on.frames||!off.frames)continue
   // Ordinary variation between frames is not a cost.
   const error=a=>Math.max(0,a.squares/a.frames-(a.ms/a.frames)**2)/a.frames
   const difference=on.ms/on.frames-off.ms/off.frames
   results.set(e.id,{ms:difference>2*Math.sqrt(error(on)+error(off))?difference:0,worst:on.worst,without:off.worst,
    fps:1000*on.frames/on.time,free:1000*off.frames/off.time})
  }
  const ranked=done.list.filter(e=>results.has(e.id)).sort((a,b)=>results.get(b.id).ms-results.get(a.id).ms)
  const top=ranked[0],r=top&&results.get(top.id)
  summary=!r?'The test had no frames to compare.':
   r.ms>=1?'Slowest: '+top.name+'. '+cost(r):'None of these slows the game much right now.'
  summaryUntil=performance.now()+20000
 }
 function cost(r){
  if(!r.ms)return 'No measurable cost'
  const fps=Math.round(r.fps),free=Math.round(r.free)
  return r.ms.toFixed(1)+' ms a frame'+(free>fps?' · '+fps+' fps with it, '+free+' without':'')
 }
 function cancel(){
  if(!test)return
  const [e,off]=test.steps[test.at]
  test=null
  if(off)set(e.id,false)
 }
 // Called once for each played frame with its main-thread work.
 function sample(t,cpu){
  const place=(shared()?'room':'solo')+(globalThis.groundId||0)
  if(world!==undefined&&world!==place)release()
  world=place
  const gap=last===undefined?0:t-last
  last=t
  globalThis.eventAtlas?.tick(t);globalThis.rainTrial?.sample(t,cpu)
  if(gap>0&&gap<1000){
   recent.ms+=cpu;recent.frames++;recent.worst=Math.max(recent.worst,cpu)
   if(t-recent.start>=1000){work=recent.ms/recent.frames;worst=recent.worst;recent={...sum(),start:t}}
   if(test)advance(gap,cpu)
  }
  if(t-sampledAt>=1000){sampledAt=t;for(const e of sources)if(!e.timing&&running(e))since(e.id)}
  draw(t)
 }

 const barred=()=>{const bar=el('eventLive');return !!bar&&!bar.hidden&&!bar.hasAttribute('data-crowded')}
 // The strip over the game stays up while anything is paused, so a paused
 // river is never mistaken for a broken one.
 let pinned=false,drawnAt=0,strip
 try{pinned=localStorage.getItem(pinKey)==='on'}catch{}
 function row(name,note,state,more){
  const line=document.createElement('p'),title=document.createElement('b'),text=document.createElement('span')
  title.textContent=name;text.textContent=note
  if(state)line.dataset.state=state
  line.append(title,text)
  for(const words of [more].flat())if(words){const small=document.createElement('small');small.textContent=words;line.append(small)}
  return line
 }
 function draw(now){
  if(now-drawnAt<250)return
  drawnAt=now
  strip??=el('eventStrip')
  if(!strip)return
  // The event viewer lists the same events, paused ones too.
  const show=test||now<summaryUntil||(pinned||held.size)&&!globalThis.eventViewer?.active
  strip.hidden=!show
  if(!show)return
  const rows=[],step=test?.steps[test.at]
  rows.push(row(test?'Testing '+(test.at+1)+' of '+test.steps.length:'Running events',
   work.toFixed(1)+' ms · worst '+Math.round(worst)))
  for(const e of listed()){
   const off=held.has(e.id),r=results.get(e.id)
   // The bar with the Cancel button already shows the time of an event the player set off.
   const told=!test&&!off&&!r&&(e.id==='strikes'||e.id==='quake'&&motionFx.called)&&barred()
   rows.push(row(e.id==='strikes'&&strikes()?.activity||e.name,test?(step[0]===e?off?'Paused to compare':'Measuring':off?'Paused':''):
    off?'Paused':r?(r.ms?r.ms.toFixed(1)+' ms':'No cost'):'',off?'held':'',test||off?'':[told?'':e.id==='strikes'?timed(e):described(e),...fine(e)]))
  }
  if(rows.length===1)rows.push(row('Nothing large is running',''))
  if(!test&&now<summaryUntil&&summary)rows.push(row(summary,'','note'))
  const key=typeof pad!=='undefined'&&pad.using?'':'Shift + F3 to pause or test'
  if(key&&!test)rows.push(row(key,'','hint'))
  strip.replaceChildren(...rows)
 }

 // The list itself is a menu page, so mouse, touch, keyboard and controller
 // all use the same switches.
 let direct=false,timer
 // The dial has room for one line and a bar: where it is, how much of it is
 // left and how often the game works on it.
 function brief(e){
  const state=held.has(e.id)?null:globalThis.eventAtlas?.gauge?.(e.id)
  return {share:state?.fade,note:[e.detail?.(),state?.fade!=null&&Math.round(100*state.fade)+'% left',state?.pulse&&'Refresh: '+state.pulse.toLowerCase()].filter(Boolean).join(' · ')}
 }
 function button(e){
  const b=document.createElement('button'),name=document.createElement('strong'),note=document.createElement('span')
  const off=held.has(e.id),r=results.get(e.id),hit=globalThis.eventAtlas?.impact(e),state=off?null:globalThis.eventAtlas?.gauge?.(e.id)
  b.type='button';b.dataset.event=e.id
  b.setAttribute('role','switch');b.setAttribute('aria-checked',String(!off))
  name.textContent=e.name
  note.textContent=(off?'Paused':'Running')+(off?'':' · '+described(e))+(off||r||!hit?'':' · Impact '+hit.score+' · '+hit.ms.toFixed(1)+' ms a frame')+(r?' · '+cost(r):'')+(state?.detail?'':state?.pulse?' · Refreshed: '+state.pulse.toLowerCase():'')
  b.append(name,note)
  if(state?.detail)for(const words of [...fine(e),state.detail.farther.replace(/^(?=\d)/,'By distance: ')]){
   if(!words)continue
   const line=document.createElement('small');line.className='fineLine';line.textContent=words;b.append(line)
  }
  if(state?.fade!=null){
   const left=document.createElement('small');left.className='fadeLine'
   left.append(eventAtlas.bar(state.fade),Math.round(100*state.fade)+'% left')
   b.append(left)
  }
  b.onclick=()=>{cancel();set(e.id,!held.has(e.id));list(e.id)}
  return b
 }
 function list(focus){
  const box=el('eventList')
  if(!box)return
  const active=focus||document.activeElement?.dataset?.event,items=shared()?[]:listed()
  box.replaceChildren(...items.map(button))
  if(active)box.querySelector('[data-event="'+active+'"]')?.focus({preventScroll:true})
  el('eventNote').textContent=shared()?'Events in a shared world run for everyone, so they cannot be paused here.':
   !items.length?'Nothing large is running right now. Start one, then come back.':
   summary||'Turn one off to pause it where it is. Turn it on to let it continue.'
  el('eventFind').disabled=!items.some(e=>!held.has(e.id)&&running(e))
  const all=items.length>0&&items.every(e=>held.has(e.id))
  el('eventAll').disabled=!items.length
  el('eventAll').textContent=all?'Resume all':'Pause all'
  el('eventAll').dataset.resume=all?'yes':''
  el('eventPin').setAttribute('aria-checked',String(pinned))
 }
 function show(){
  cancel();list()
  clearInterval(timer)
  timer=setInterval(()=>{if(el('eventPage').hidden||!el('menu').open){clearInterval(timer);direct=false}else if(document.activeElement?.closest?.('#eventList')==null)list()},1000)
 }
 function open(){
  menu(true);playMenu.page('eventPage');direct=true
 }
 function toggle(){
  if(el('menu').open){if(!el('eventPage').hidden)menu(false)}
  else open()
 }
 if(el('eventFind')){
  el('eventFind').onclick=()=>{if(find())menu(false);else list()}
  el('eventAll').onclick=()=>{
   const on=!el('eventAll').dataset.resume
   for(const e of listed())set(e.id,on)
   list()
  }
  el('eventPin').onclick=()=>{
   pinned=!pinned
   try{localStorage.setItem(pinKey,pinned?'on':'off')}catch{}
   list()
  }
  window.addEventListener('keydown',e=>{
   if(e.code!=='F3'||!e.shiftKey||e.repeat||e.metaKey||e.ctrlKey||e.altKey||typeof started==='undefined'||!started||
      e.target?.matches?.('input:not([type=range]),textarea,select')||typeof panel!=='undefined'&&panel)return
   e.preventDefault();e.stopImmediatePropagation();toggle()
  },true)
 }
 return {clock,span,since,add,brief,set,release,find,cancel,sample,listed,show,open,toggle,held:id=>held.has(id),
 get barred(){return barred()},get shown(){return !!strip&&!strip.hidden&&!strip.hasAttribute('data-crowded')},get direct(){return direct},get testing(){return !!test},get results(){return results},get summary(){return summary}}
})()
