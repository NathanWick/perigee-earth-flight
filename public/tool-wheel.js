// Every tool at once, each always in the same place. Hold LB, the middle mouse
// button or U, point, and let go. On a phone the tool button opens it. A tap
// of LB or RB still steps along the belt.
//
// A place has a tool number from the belt in trail.js, or modes that name one.
// Tools that belong together share a place. A place whose tool is null is kept
// for one that isn't built yet: give it a number and it works.
globalThis.toolWheel=(()=>{
 const laser=(...names)=>names.map(name=>({name,tool:['Level','Dev','Cavern'].includes(name)?6:8,set:name}))
 const torch=(...names)=>names.map(name=>({name,tool:['Place','Sling'].includes(name)?7:3,set:name}))
 const places=[
  {name:'Axe',modes:[{name:'Axe',tool:0},{name:'Saw',tool:15}]},
  {name:'Pickaxe',tool:5},
  {name:'Laser',modes:laser('Clear','Dig','Trench','Fill','Level','Dev','Cavern')},
  {name:'Hoe',modes:[{name:'Hoe',tool:12},{name:'Seeds',tool:13}]},
  {name:'Water tin',tool:2},
  {name:'Fishing rod',tool:null,art:'<svg viewBox="0 0 32 32" stroke-linecap="round"><path d="M4 29 24 4" stroke="#ffcb87" stroke-width="2.4"/><path d="M24 4q5 7 3 17M27 21v3a2.500 2.500 0 0 1-5 0" fill="none" stroke="#e3faff"/><circle cx="10" cy="22" r="2.500" fill="#538590" stroke="#e3faff"/></svg>'},
  {name:'Phone',modes:[{name:'Phone',tool:16},{name:'Diagnostics',tool:14},{name:'Event viewer',tool:20}]},
  {name:'Torch',modes:torch('Light','Ignite','Place','Sling')},
  {name:'Wings',tool:9},
  {name:'Gravity beam',tool:null,art:'<svg viewBox="0 0 32 32" stroke-linecap="round" stroke-linejoin="round"><path d="M3 27 9 19l5 4-7 7Z" fill="#366581" stroke="#aacedc"/><path d="M12 18q2-7 8-9M15 21q7-1 9-7" fill="none" stroke="#75f8d8"/><path d="M20 4l6-1 4 5-2 5-6 1-3-5Z" fill="#8d8f94" stroke="#d6dade"/></svg>'},
  {name:'Rifle',tool:4},
  {name:'Sword',modes:[{name:'Sword',tool:1},{name:'Longsword',tool:17}]}
 ]
 const groups=[['Build and dig','#ffb783'],['Grow and catch','#b8ed83'],['Explore','#7bd7ff'],['Force','#ffabc9']]
 const each=360/places.length,span=places.length/groups.length
 for(const p of places)p.modes||=[{name:p.name,tool:p.tool}]
 const memory=places.map(()=>0)
 const api={on:'',open,close,aim,turn,empty,take,button,places,taken(){},get at(){return at}}
 // A page without this markup (tests) has no wheel.
 if(typeof document==='undefined'||!document.body?.append)return api
 const spot=(deg,r)=>{const a=deg*Math.PI/180;return (50+r*Math.sin(a)).toFixed(2)+' '+(50-r*Math.cos(a)).toFixed(2)}
 const colorOf=i=>groups[Math.floor(i/span)][1]
 const root=document.createElement('div'),hub=document.createElement('div')
 root.id='toolWheel';root.hidden=true
 root.setAttribute('role','group');root.setAttribute('aria-label','Tools')
 root.innerHTML='<svg class="rim" aria-hidden="true" viewBox="0 0 100 100"><path class="cuts" d="'+
  places.map((_,i)=>'M'+spot((i-.5)*each,28)+'L'+spot((i-.5)*each,47.6)).join('')+'"/><path class="wedge"/>'+
  groups.map(([,color],g)=>'<path d="M'+spot((g*span-.5)*each+1.5,48.9)+'A48.9 48.9 0 0 1 '+spot(((g+1)*span-.5)*each-1.5,48.9)+'" stroke="'+color+'" fill="none"/>').join('')+'</svg>'
 const wedge=root.querySelector('.wedge')
 const buttons=places.map((p,i)=>{
  const b=document.createElement('button'),[x,y]=spot(i*each,38.2).split(' ')
  b.type='button';b.className='place';b.style.left=x+'%';b.style.top=y+'%'
  b.innerHTML='<i></i><span></span>'
  b.onclick=e=>{e.stopPropagation();point(i);take()}
  root.append(b);return b
 })
 hub.className='hub';hub.innerHTML='<small></small><strong aria-live="polite"></strong><div class="modes"></div><p></p>'
 root.append(hub)
 const [kind,title,row,tip]=hub.children
 const none=document.createElement('button')
 none.type='button';none.id='wheelEmpty';none.innerHTML='Empty hands <kbd></kbd>'
 none.onclick=e=>{e.stopPropagation();empty()}
 root.append(none);$('hud').append(root)

 let at=-1,start='',vx=0,vy=0
 const usable=m=>m.tool!=null&&!(m.set==='Cavern'&&s.wings)
 const modes=i=>places[i].modes.filter(m=>m.tool==null||usable(m))
 const modeAt=i=>places[i].modes[memory[i]]
 const reason=m=>m.tool==null?'Its place is ready. Not built yet':(m.tool===12||m.tool===13)&&!trail.canFarm?'Only on Earth, on foot, playing solo':''
 // Where the tool in hand is. Its own buttons may have changed its mode.
 function held(){
  const tool=trail.equipped,set=trail.setting
  for(let i=0;i<places.length;i++){
   const n=places[i].modes.findIndex(m=>set&&m.set?m.set===set:!m.set&&m.tool===tool)
   if(n>=0){memory[i]=n;return i}
  }
  return -1
 }
 const label=i=>{const p=places[i],m=modeAt(i);return m.set?p.name+' · '+m.name:m.name}
 function ready(){
  return started&&!paused&&!panel&&s.walk&&!s.trip&&!s.exitHop&&!$('belt').hidden&&!globalThis.godMode?.active&&
   !globalThis.cinema?.active&&!globalThis.questFilm?.active&&!document.querySelector('dialog[open]')&&$('padWheel').hidden&&
   !(globalThis.games&&!games.allows('tools'))
 }
 function open(how){
  if(api.on||!ready())return false
  api.on=root.dataset.input=how;vx=vy=0
  places.forEach((p,i)=>{if(!modes(i).includes(modeAt(i)))memory[i]=0})
  at=held();start=at<0?'':label(at)
  root.hidden=false;draw()
  requestAnimationFrame(watch)
  return true
 }
 // Anything that takes the game away takes the wheel with it.
 function watch(){
  if(!api.on)return
  if(paused||panel||!s.walk||s.trip||$('belt').hidden||globalThis.godMode?.active)return close()
  requestAnimationFrame(watch)
 }
 function close(){
  if(!api.on)return
  api.on='';root.hidden=true
 }
 function draw(){
  const pad_=api.on==='pad',touch=api.on==='touch',m=at<0?null:modeAt(at)
  buttons.forEach((b,i)=>{
   const mode=modeAt(i),src=document.getElementById('tool'+(mode.tool===6?8:mode.tool===7?3:mode.tool))?.querySelector('svg')
   const key=String(mode.tool)+(mode.tool===13?$('tool13').title:'')
   if(b.dataset.art!==key){
    b.dataset.art=key
    const art=b.firstChild
    if(src){
     const copy=src.cloneNode(true),look=getComputedStyle(src)
     Object.assign(copy.style,{fill:look.fill,stroke:look.stroke,strokeWidth:look.strokeWidth});art.replaceChildren(copy)
    }else art.innerHTML=places[i].art||''
   }
   const name=mode.set?places[i].name:mode.name,why=reason(mode)
   if(b.lastChild.textContent!==name)b.lastChild.textContent=name
   b.setAttribute('aria-label',label(i)+(why?' · '+why:''))
   b.setAttribute('aria-current',String(i===at));b.dataset.off=String(!!why)
  })
  root.style.setProperty('--key',at<0?'#d3e7f2':colorOf(at))
  wedge.style.display=at<0?'none':''
  if(at>=0){
   const a=at*each-14.4,b=at*each+14.4
   wedge.setAttribute('d','M'+spot(a,28)+'L'+spot(a,47.6)+'A47.6 47.6 0 0 1 '+spot(b,47.6)+'L'+spot(b,28)+'A28 28 0 0 0 '+spot(a,28)+'Z')
  }
  kind.textContent=at<0?'Tools':groups[Math.floor(at/span)][0]
  title.textContent=m?m.set?places[at].name:m.name:touch?'Tap a tool':'Point at one'
  const list=at<0?[]:modes(at)
  row.replaceChildren(...(list.length<2?[]:list).map(mode=>{
   const b=document.createElement('button');b.type='button';b.textContent=mode.name
   b.setAttribute('aria-pressed',String(mode===m))
   b.onclick=e=>{e.stopPropagation();memory[at]=places[at].modes.indexOf(mode);if(touch)take();else draw()}
   return b
  }))
  row.hidden=list.length<2
  const go=pad_?pad.legend('Let go of LB to take it'):'Let go to take it'
  tip.textContent=m&&reason(m)||(touch?at<0?'':list.length>1?'Tap a mode or a tool':'Tap a tool':
   at<0?pad_?'Aim with a stick':'Move the mouse':(list.length>1?pad_?pad.legend('LT changes mode. '):'Scroll changes mode. ':'')+go)
  none.lastChild.textContent=pad_?pad.legend('B'):touch?'':'8'
 }
 function point(i){if(i!==at){at=i;draw()}}
 // From the middle of the wheel, right and down.
 function aim(x,y){
  if(!api.on||!(x||y))return
  const angle=(Math.atan2(x,-y)*180/Math.PI+360)%360,off=at<0?360:Math.abs((angle-at*each+540)%360-180)
  // A little past the line before it changes, so an unsteady thumb can't flicker.
  if(off>each*.58)point(Math.round(angle/each)%places.length)
 }
 function turn(dir){
  if(!api.on||at<0)return
  const list=modes(at),n=list.indexOf(modeAt(at))
  if(list.length<2)return
  memory[at]=places[at].modes.indexOf(list[(n+dir+list.length)%list.length]);draw()
 }
 function take(){
  if(!api.on)return
  const i=at,m=i<0?null:modeAt(i)
  close()
  if(!m||label(i)===start)return
  const why=reason(m)
  if(why)return notify(places[i].name+' · '+why)
  trail.select(m.tool,m.set);api.taken()
 }
 function empty(){
  close()
  if(trail.equipped!==-1)trail.select(-1)
  api.taken()
 }

 // --- Mouse and keyboard ---------------------------------------------------
 // U opens Travel, so a tap still does and only a hold is the wheel's.
 let timer=0,holding='',passing=false
 const stop=e=>{e.preventDefault();e.stopImmediatePropagation()}
 function letGo(){
  holding=''
  if(api.on==='keys')take()
 }
 addEventListener('keydown',e=>{
  if(passing)return
  if(api.on==='keys'){
   const k=e.code
   if(k==='Escape'){stop(e);close()}
   else if(k==='Digit8'){stop(e);empty()}
   else if(k==='Enter'){stop(e);take()}
   else if(k==='ArrowLeft'||k==='ArrowRight'){stop(e);point(((at<0?0:at)+(k==='ArrowLeft'?-1:1)+places.length)%places.length)}
   else if(k==='ArrowUp'||k==='ArrowDown'){stop(e);turn(k==='ArrowUp'?-1:1)}
   // Walking goes on. Nothing else reaches the game.
   else if(!/^(Key[WASD]|Shift.*)$/.test(k))stop(e)
   return
  }
  if(e.code!=='KeyU'||e.shiftKey||e.ctrlKey||e.metaKey||e.altKey)return
  if(holding==='KeyU')return stop(e)
  if(e.repeat||!ready()||e.target?.closest?.('input,select,textarea,[contenteditable=true]'))return
  stop(e);holding='KeyU';const target=e.target
  timer=setTimeout(()=>{timer=0;open('keys')},240)
  letGo.target=target
 },true)
 addEventListener('keyup',e=>{
  if(e.code!=='KeyU'||holding!=='KeyU')return
  stop(e)
  if(!timer)return letGo()
  clearTimeout(timer);timer=0;holding=''
  passing=true
  try{(letGo.target?.isConnected?letGo.target:document.body).dispatchEvent(new KeyboardEvent('keydown',{code:'KeyU',key:'u',bubbles:true,cancelable:true}))}
  finally{passing=false}
 },true)
 const onView=e=>e.target===canvas||document.pointerLockElement===canvas
 addEventListener('pointerdown',e=>{
  if(api.on==='touch'){
   if(root.contains(e.target)||e.target.closest?.('#stick,#jump,#handTool'))return
   e.stopImmediatePropagation();close();return
  }
  if(api.on==='keys'){
   e.stopImmediatePropagation()
   if(e.button===0&&!root.contains(e.target))take()
   return
  }
  if(e.button!==1||e.pointerType!=='mouse'||!onView(e)||!ready())return
  e.stopImmediatePropagation()
  if(open('keys'))holding='middle'
 },true)
 // Without this a middle press starts the browser's own scrolling.
 addEventListener('mousedown',e=>{if(e.button===1&&holding==='middle')e.preventDefault()},true)
 for(const type of ['pointerup','mouseup'])addEventListener(type,e=>{if(e.button===1&&holding==='middle'){stop(e);letGo()}},true)
 for(const type of ['pointermove','mousemove'])addEventListener(type,e=>{
  if(api.on!=='keys')return
  e.stopImmediatePropagation()
  if(type==='pointermove')return
  if(document.pointerLockElement){
   // A locked mouse has no place, so its last few centimetres point.
   vx+=e.movementX;vy+=e.movementY
   const far=Math.hypot(vx,vy)
   if(far>110){vx*=110/far;vy*=110/far}
   if(far>26)aim(vx,vy)
  }else{
   const box=root.getBoundingClientRect(),x=e.clientX-box.left-box.width/2,y=e.clientY-box.top-box.height/2
   if(Math.hypot(x,y)>box.width*.28)aim(x,y)
  }
 },true)
 let notch=-1e9
 addEventListener('wheel',e=>{
  if(api.on!=='keys')return
  stop(e)
  if(!e.deltaY||e.timeStamp-notch<140)return
  notch=e.timeStamp;turn(Math.sign(e.deltaY))
 },{capture:true,passive:false})
 addEventListener('blur',()=>{clearTimeout(timer);timer=0;holding='';close()})

 // --- Touch ------------------------------------------------------------------
 function button(b){
  let id=null,slid=false,was=false
  b.onpointerdown=e=>{
   e.preventDefault()
   was=!!api.on;slid=false
   if(was)close()
   else if(open('touch')){id=e.pointerId;try{b.setPointerCapture(id)}catch{}}
  }
  b.onpointermove=e=>{
   if(e.pointerId!==id||api.on!=='touch')return
   const box=root.getBoundingClientRect(),x=e.clientX-box.left-box.width/2,y=e.clientY-box.top-box.height/2,r=Math.hypot(x,y)/box.width
   slid=r>.28&&r<.52
   if(slid)aim(x,y)
  }
  b.onpointerup=e=>{if(e.pointerId===id){id=null;if(slid)take()}}
  b.onpointercancel=()=>{id=null}
  // A keyboard or a screen reader presses without a pointer.
  b.onclick=e=>{if(e.detail===0){if(api.on)close();else open('touch')}}
 }
 api.element=root
 return api
})()
