// The event viewer: a tool that shows the weather overhead and every running
// event for as long as it is out. Put it away and the screen is clear again.
//
// It knows no event by name. What runs, where and for how long comes from
// event-atlas.js, so a new kind of event listed there shows up here too.
globalThis.eventViewer=(()=>{
 const box=document.createElement('aside')
 box.id='eventViewer';box.hidden=true;box.setAttribute('aria-label','Event viewer')
 box.innerHTML='<header>EVENTS <span></span></header><p class="sky"><b></b><small></small></p><div class="list"></div><footer></footer>'
 $('hud').append(box)
 const [head,sky,list,foot]=box.children,count=head.lastElementChild
 let flight=false,active=false,next=0,picked=null,open=null,arrows=[]
 const set=(e,text)=>{if(e.textContent!==text)e.textContent=text}
 const line=(tag,text)=>{const e=document.createElement(tag);e.textContent=text;return e}
 // The nearest event is open until the player steps to another one. Two at
 // about the same distance don't take turns.
 function choose(events){
  const at=key=>events.find(e=>e.key===key)
  const kept=at(picked)
  if(kept)return kept
  picked=null
  const old=at(open),first=events[0]
  return old&&!(first.away<.7*old.away)?old:first
 }
 function row(e,chosen){
  const card=document.createElement('div'),arrow=line('i',''),place=eventAtlas.where(e)
  card.className='one';card.style.setProperty('--event',e.color);card.dataset.open=String(chosen)
  arrow.className='way'
  if(Number.isFinite(e.away)&&!/^Right here/.test(place)){arrow.textContent='↑';arrows.push([arrow,e])}
  card.append(arrow,line('b',e.name))
  if(chosen){
   const more=document.createElement('div');more.className='eventCard'
   eventAtlas.fill(more,e,false,true);card.append(more)
  }else card.append(line('small',[place.replace(/ of you$/,''),eventAtlas.brief(e)].filter(Boolean).join(' · ')))
  const left=eventAtlas.fade(e)
  if(left!=null)card.append(eventAtlas.bar(left))
  return card
 }
 // The nearest ones, but many of one kind close by don't push the others off
 // the list: each kind gets half the rows until every kind had its turn. The
 // open one always has a place, also when it is far down the list.
 function pick(events,chosen,room){
  const count=new Map(),first=[],rest=[]
  for(const e of chosen?[chosen,...events.filter(e=>e!==chosen)]:events){
   const n=count.get(e.kind)||0
   count.set(e.kind,n+1);(n<room>>1?first:rest).push(e)
  }
  const kept=new Set([...first,...rest].slice(0,room))
  return events.filter(e=>kept.has(e))
 }
 function refresh(){
  const weather=eventAtlas.sky(),events=eventAtlas.read()
  set(sky.firstElementChild,weather.name);set(sky.lastElementChild,weather.note)
  set(count,events.length===1?'1 running':events.length+' running')
  const chosen=events.length?choose(events):null,room=innerHeight<=540||innerWidth<=745?3:5
  open=chosen?.key
  const shown=pick(events,chosen,room)
  arrows=[]
  if(events.length)list.replaceChildren(...shown.map(e=>row(e,e===chosen)))
  else if(list.firstElementChild?.tagName!=='P')list.replaceChildren(line('p','Nothing is happening right now.'))
  const using=typeof pad!=='undefined'&&pad.using,touch=typeof mobileDisplay!=='undefined'&&mobileDisplay
  const hidden=events.length-shown.length
  set(foot,[hidden>0?hidden+' more farther away.':'',s.walk&&events.length>1?(using?pad.legend('RT'):touch?'Tap Next':'Click')+' for the next event.':''].filter(Boolean).join(' '))
 }
 // The arrows turn with the view, not with the slower list.
 function point(){
  if(!arrows.length)return
  const [x,y]=alpine.local(s)
  for(const [arrow,e] of arrows)arrow.style.rotate=(Math.atan2(e.x-x,e.y-y)-s.yaw).toFixed(3)+'rad'
 }
 // Called at the end of each displayed frame.
 function draw(p){
  if(s.walk)flight=false
  const show=!paused&&!panel&&!hidden&&!p.pinFlight&&!s.trip&&!globalThis.godMode?.active&&!!(s.walk?trail.viewer:flight)
  if(show!==active){
   active=show;box.hidden=!show;next=0
   if(!show){picked=null;open=null}
  }
  if(!show)return
  const now=performance.now()
  if(now>=next){next=now+300;refresh()}
  point()
 }
 // The trigger, a click or the button on a phone: the next event, nearest first.
 function step(){
  const events=eventAtlas.read()
  if(events.length<2)return
  picked=events[(events.findIndex(e=>e.key===open)+1)%events.length].key
  next=0
 }
 function toggle(){
  if(s.walk)trail.select(20)
  else flight=!flight
 }
 return {draw,toggle,step,get active(){return active},get open(){return open}}
})()
