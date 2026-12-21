// Browser standard gamepad layout. Keep per-pad edges independent of keyboard state.
const pad=(()=>{
 let index=-1,prev=[],active=false,held='',repeatAt=0,ui='',lastHint='',ready=true
 // A device preference, independent of saved worlds and the run latch.
 let turbo=false
 try{turbo=localStorage.getItem('perigee.superSprint')==='1'}catch{}
 function sprintLabel(){
  const speed=turbo?'On':'Off'
  $('sprintSpeed').textContent='Super sprint · '+speed
  $('sprintSpeed').setAttribute('aria-pressed',String(turbo))
  $('wheelPace').textContent='Super sprint · '+speed
  $('wheelSprint').textContent='L3 · Toggle super sprint'
 }
 function toggleSprint(){
  turbo=!turbo
  if(s.walk)s.dashTime=0
  try{localStorage.setItem('perigee.superSprint',turbo?'1':'0')}catch{}
  sprintLabel()
  notify(turbo?'Super sprint · Faster runs and 2.5× flight':'Super sprint off · Normal run and flight')
 }
 $('sprintSpeed').onclick=toggleSprint
 sprintLabel()
 let carryPress=null
 let running=false,owner=null,travelMode='',raking=false,rotating=false,lastPoll=0,airButton=null
 function releaseTrigger(){if(typeof trail!=='undefined')trail.stopBeam?.('pad');if(typeof fieldcraft!=='undefined')fieldcraft.releaseAxe?.('pad')}
 function toggleRun(){
  running=!running
  const label=s.walk?(s.rover||s.wings||s.swim?'Boost':turbo?'Super sprint':'Run'):'Ship boost'
  notify(label+(running?' on':' off')+' · L3')
 }
 function walkReset(){carryPress=airButton=null;if(rotating)fieldcraft.padRotate(0,0,0);rotating=false;closeWheel();stepKey=-1;running=false;raking=false;releaseTrigger()}
 let connected=false,ps=false,suggest=0
 const hints=[['exit','Y'],['bondButton','LB + RB'],['travelButton','View'],['auto','X'],['goHome','↓'],['climb','↑'],['fast','LB']]
 const labels={A:'×',B:'○',X:'□',Y:'△',RT:'R2',LT:'L2',LB:'L1',RB:'R1',Start:'Options',View:'Create'}
 const legend=str=>ps?str.replace(/\b(A|B|X|Y|RT|LT|LB|RB|Start|View)\b/g,k=>labels[k]):str
 const cap=n=>Math.max(-1,Math.min(1,n))
 function stick(x=0,y=0,curve=1){
  const r=Math.hypot(x,y)
  if(!Number.isFinite(r)||r<=.16)return [0,0]
  const power=Math.pow(Math.min(1,(r-.16)/.82),curve)/r
  return [x*power,y*power]
 }
 function mode(on){
  if(on===active)return
  if(!on)walkReset()
  active=on;lastHint='';ui=''
  document.body.classList.toggle('gamepad',on)
  document.body.classList.toggle('dualsense',on&&ps)
  for(const [id,label] of hints){
   const key=$(id).querySelector('kbd')
   if(!key)continue
   key.dataset.original??=key.textContent
   key.textContent=on?legend(label):key.dataset.original
  }
  $('padPick').textContent=legend('X')
  if(!on)$('padHints').hidden=true
 }
 function disconnect(){
  if(typeof giants!=='undefined')giants.zoom(false,'pad')
  releaseTrigger()
  if(active&&started&&!paused)menu(true)
  mode(false);index=-1;connected=false;prev=[];held=''
  $('padState').textContent='Press a button on a connected controller'
 }
 // Delay single shoulder taps until release. Once the buttons overlap
 // neither release can change the equipped tool, even on an early cancel.
 const kinds={warp:'Teleport',nav:'Navigation',craft:'Building',viewKey:'Camera',soundKey:'Sound',pilot:'Ship',view:'Settings',crew:'People & wildlife',vehicles:'Vehicles',world:'Nature'}
 function wheelAction({action,kind}){
  const panels={up:s.body===0?'reserves':'atlas',left:'bonds',right:'party',atlas:'atlas',guide:'guideBook',hangar:'hangar'}
  if(action==='buggy'||action==='roadster'||action==='tractor'||action==='front'||action==='ski')return buggy.toggle(action)
  if(action==='census')return wildlifeClock.report()
  if(action==='hour')return garden.hour()
  if(action==='garden')return globalThis.garden?garden.onFoot():godMode.garden()
  if(action==='god')return godMode.enter()
  if(action==='craft')return fieldcraft.key('KeyZ')
  if(action==='character')return playMenu.characters()
  if(action==='ride')return companions.ride()
  if(action==='sprint')return toggleSprint()
  if(action==='zoo')return park.directory()
  if(panels[action])return openPanel(panels[action])
  if(action==='down')return s.walk||s.landed?surfaceMode():guidance()
  if(kind==='warp'&&action!=='experiments'){
   openPanel('reserves')
   return $('scout').querySelector('[data-explore="'+action+'"]').click()
  }
  if(action==='map')return earthChart.padMap(0,null,null,0,0,0,0,ps)
  const sub={options:'optionsPage',animals:'animalsPage',water:'waterPage',weather:'weatherPage',lab:'labPage',experiments:'fieldPage'}
  if(sub[action]){
   menu(true);playMenu.page(sub[action]);return
  }
  const key={view:'KeyV',sound:'KeyM',fps:'F3',orbit:'KeyR',orbitHold:'KeyK',course:'Course',hover:'Digit0',base:'KeyY',fall:'Digit8'}
  if(key[action])return handlers[key[action]]()
  if(action==='rate')return landingSpeed.open()
  if(action==='fast')return fastForward()
  if(action==='center')return recenter()
  if(action==='levelFly'||action==='repair')$(action==='repair'?'repair':'level').click()
 }
 function locked(action){
  if((action==='god'||action==='buggy'||action==='roadster'||action==='tractor'||action==='front'||action==='ski'||action==='experiments')&&s.body)return 'Earth only'
  if(s.rover&&['god','ride','craft','hover'].includes(action))return 'Exit the vehicle first'
  if(action==='ride'&&!s.riding&&(s.body||s.climb))return 'Explore Earth on foot first'
  if(action==='ride'&&!s.riding&&typeof fieldcraft!=='undefined'&&fieldcraft.joining)return 'Finish building first'
  if((action==='water'||action==='zoo')&&s.body!==0)return 'Earth only'
  if(action==='animals'&&(!s.walk||s.body))return 'Walk on Earth first'
  if(action==='hover'&&s.landed)return 'Lift off first'
  if((action==='fast'||action==='rate')&&!landingSpeed.available())return 'Fly above 35 m first'
  if(action==='fall'&&!(s.free||s.coast))return 'Release thrust at 20 km'
  if(action==='orbit'&&(s.launch||s.h>=START))return 'Already in space'
  if(action==='repair'&&$('repair').disabled)return 'Land to repair'
  return ''
 }
 // DOM order is clockwise. Derive rendering, hit sectors and fine steps
 // from the same visible commands. Teleport is always north.
 let ring=[],page='',aim=-1,angles=[],sector=0,shortcut=null
 let shoulder=0,downAt=null,choice=null,neutral=false,stepKey=-1,stepAt=0
 const wheelDelay=650
 const holdMs=typeof dialHoldMs==='number'?dialHoldMs:780
 // Per-device action counts. No pointer paths, coordinates or world data.
 const usageKey='perigee.wheel.frequencies'
 let counts={}
 try{const data=JSON.parse(localStorage.getItem(usageKey));if(data&&typeof data==='object'&&!Array.isArray(data))counts=data}catch{}
 const score=b=>Number.isSafeInteger(counts[b.dataset.action])?counts[b.dataset.action]:0
 function remember(action){
  counts[action]=Math.min(99999,1+(Number(counts[action])||0))
  try{localStorage.setItem(usageKey,JSON.stringify(counts))}catch{}
 }
 let dwelling=null,dwellAt=0,keyboardWheel=false,holdSource=null
 const press=typeof dialPress!=='undefined'?dialPress:null
 const deltaAngle=(a,b)=>((a-b)%360+540)%360-180
 function position(item,angle,radius){
  const a=angle*Math.PI/180
  item.style.left=(50+radius*Math.sin(a))+'%'
  item.style.top=(50-radius*Math.cos(a))+'%'
 }
 // Keep the visible arc, icon and hit sector fixed for the whole session.
 function spaceRing(wheel){
  sector=360/ring.length
  angles=ring.map((item,i)=>i*sector)
  const arcs=ring.map((item,i)=>{
   position(item,angles[i],38)
   const start=i*sector,end=start+sector
   return 'transparent '+start+'deg '+(start+1)+'deg, var(--'+item.dataset.kind+') '+(start+1)+'deg '+(end-1)+'deg, transparent '+(end-1)+'deg '+end+'deg'
  })
  wheel.style.setProperty('--sectors','from '+(-sector/2)+'deg,'+arcs.join(','))
 }
 const group=item=>item.dataset.action.startsWith('group')
 const groups={warp:'Fast travel',crew:'People & wildlife',vehicles:'Vehicles',world:'Nature & time',pilot:'Flight controls',view:'Settings',nav:'Navigation'}
 function showRing(wheel,next='',back=''){
  dwelling=holdSource=null;press?.clear()
  wheel.dataset.filling=''
  wheel.style.setProperty('--hold-time',holdMs+'ms')
  page=wheel.dataset.page=next
  $('wheelSprint').hidden=keyboardWheel||!s.walk||page!==''
  shortcut=null;aim=-1
  const commands=Array.from(wheel.querySelectorAll('[data-action]'))
  const available=commands.filter(b=>!group(b)&&(s.walk?b.dataset.flight:b.dataset.walk)===undefined)
  const favorite=available.filter(b=>score(b)>0).sort((a,b)=>score(b)-score(a)).slice(0,3)
  ring=commands.filter(item=>{
   item.dataset.favorite=String(favorite.includes(item)||group(item)&&favorite.some(b=>b.dataset.kind===item.dataset.kind&&!['god','sprint'].includes(b.dataset.action)))
   const {kind,flight,walk}=item.dataset
   const main=group(item)||['craft','viewKey','soundKey'].includes(kind)||['god','sprint'].includes(item.dataset.action)
   item.hidden=(s.walk?flight!==undefined:walk!==undefined)||(page?main||kind!==page:!main)
   return !item.hidden
  })
  // All hit areas and labels are fixed for the lifetime of this ring.
  wheel.dataset.dense=String(ring.length>8)
  $('wheelCancel').textContent=keyboardWheel?(page?'Esc  Back':'Esc  Close'):legend(page?'B  Back':'B  Cancel')
  for(const item of ring){
   item.setAttribute('aria-disabled',String(!!locked(item.dataset.action)))
   item.setAttribute('aria-current','false')
  }
  choice=back?ring.find(item=>group(item)&&item.dataset.kind===back):keyboardWheel?ring[0]:null
  wheel.dataset.choice=wheel.dataset.kind=''
  spaceRing(wheel)
  if(typeof dialExamples==='function'){
   const parents=ring.map(item=>({item,tint:'var(--'+item.dataset.kind+')'}))
   dialExamples(wheel,parents,({item})=>{
    const kind=item.dataset.kind
    if(page||!group(item)||kind==='pilot'&&s.walk)return []
    const kids=available.filter(b=>b.dataset.kind===kind&&!['god','sprint'].includes(b.dataset.action))
    return kids.sort((a,b)=>score(b)-score(a)).slice(0,3).map(b=>({
       name:item.textContent.trim()+' › '+b.textContent.trim(),art:b.firstElementChild.cloneNode(true),at:b
     }))
   },(i,b)=>{
    if(!keyboardWheel)return
    showRing(wheel,ring[i].dataset.kind)
    chooseIndex(ring.indexOf(b))
   })
  }
  trackChoice(wheel)
 }
 function layoutWheel(wheel){
  $('wheelHold').hidden=true;wheel.hidden=false
  wheel.dataset.choice=wheel.dataset.kind=''
  wheel.dataset.input=keyboardWheel?'keyboard':'gamepad'
  wheel.dataset.mode=s.walk?'walk':'ship'
  $('frontLabel').textContent=s.rover?.front?'Pack tiller':'Front tiller'
  $('skiLabel').textContent=s.rover?.ski?'Pack jet ski':'Jet ski'
  $('tractorLabel').textContent=s.rover?.tractor&&!s.rover.front?'Pack tractor':'Tractor'
  $('roadsterLabel').textContent=s.rover?.roadster?'Pack car':'Roadster'
  $('buggyLabel').textContent=s.rover&&!s.rover.roadster&&!s.rover.tractor&&!s.rover.ski?'Pack truck':'Cybertruck'
  $('wheelShip').textContent=s.rover?'Exit vehicle':s.riding?'Dismount':s.walk?(surfaceDelta(s,s.ship.lat,s.ship.lon)[2]>17?'Recall ship':'Board ship'):
   s.landed?'Exit ship':s.homing||s.launch||s.auto?'Manual':'Land'
  $('wheelSound').textContent=typeof audio!=='undefined'&&audio?'Sound · On':'Sound · Off'
  $('wheelView').textContent=s.walk?(typeof walkingThird==='function'?walkingThird():s.third)?'First person':'Third person':firstPerson?'Chase camera':'Pilot view'
  $('wheelRide').textContent=s.riding?'Dismount':'Ride animal'
  searchHint()
  showRing(wheel)
 }
 let searchAt=null
 function searchHint(){
  $('wheelStep').textContent=keyboardWheel?'← →  Browse  ·  / Search':legend('LT / RT  ·  Hold X to search')
 }
 function findMenu(pad){
  if(!globalThis.quickFind||wheel.hidden)return
  const entries=Array.from(wheel.querySelectorAll('[data-action]')).filter(b=>!group(b)).map(b=>{
   const {action,kind}=b.dataset
   const reason=(s.walk?b.dataset.flight:b.dataset.walk)!==undefined?(s.walk?'Board the ship first':'On foot only'):locked(action)
   return {name:b.querySelector('span')?.textContent||b.textContent.trim(),section:groups[kind]||'Quick wheel',
    tags:action,art:()=>b.querySelector('svg'),reason,choose:()=>{remember(action);wheelAction({action,kind})}}
  })
  closeWheel();ready=false
  quickFind.open(entries,pad,legend)
 }
 function closeWheel(){
  searchAt=null
  if(keyboardWheel)press?.clear()
  holdSource=null
  $('padWheel').dataset.filling=''
  keyboardWheel=false
  shoulder=0;downAt=null;dwelling=choice=shortcut=null;aim=-1;neutral=false;page=''
  $('padWheel').hidden=$('wheelHold').hidden=true
 }
 function trackChoice(wheel){
  const action=shortcut||choice?.dataset.action,kind=choice?.dataset.kind
  const changed=wheel.dataset.choice!==(action||'')
  if(changed){
   wheel.dataset.choice=action||''
   wheel.dataset.kind=kind||''
   const art=$('wheelArt'),svg=choice?.firstElementChild
   if(art?.replaceChildren){
    art.hidden=!svg||!!shortcut
    if(!art.hidden){
     const copy=svg.cloneNode(true);copy.removeAttribute('id');art.replaceChildren(copy)
    }
   }
   for(const item of ring)item.setAttribute('aria-current',String(item===choice))
  }
  const opens=choice&&group(choice)&&!shortcut&&!(kind==='pilot'&&s.walk)
  const reason=choice&&locked(action)
  if(choice)wheel.style.setProperty('--bearing',angles[ring.indexOf(choice)]+'deg')
  const style=action==='river'&&typeof riverStyle==='function'?riverStyle()+' · ':''
  const write=(id,val)=>{if($(id).textContent!==val)$(id).textContent=val}
  const direct={up:'Travel',down:$('wheelShip').textContent,left:'Pets',right:'Co-op'}
  const title=shortcut?direct[shortcut]:!page&&kind==='pilot'&&s.walk?direct.down:choice?.textContent.trim()
  write('wheelType',page?groups[page]:opens?'Quick actions':kind?kinds[kind]:'Quick actions')
  write('wheelHelp',title||(page?'Pick an option':'Aim either stick'))
  if(keyboardWheel){
   write('wheelTip',reason||style+(opens?'Enter  Open':'Enter  Select')+' · Hold arrow')
   return
  }
  const label=opens?'A  Open':action==='sprint'?(turbo?'A  Regular speed':'A  Super sprint'):'A  Select'
  write('wheelTip',reason||style+legend(!choice?(page?'Aim either stick':'Release shoulders to browse'):label+' · Hold direction'))

 }
 function activate(changeRing){
  const {kind}=choice.dataset
  const direct=shortcut||(!page&&kind==='pilot'&&s.walk?'down':'')
  if(!direct&&group(choice)){
   changeRing(kind)
   return true
  }
  const command=direct?{action:direct,kind}:choice.dataset,reason=locked(command.action)
  if(reason){notify(reason);return true}
  remember(command.action)
  closeWheel();ready=false
  wheelAction(command)
  return true
 }
 // Tab and the bumpers share one set of sectors, locks and actions.
 // Only a deliberate press can start the one-second shortcut.
 const wheel=$('padWheel')
 function chooseIndex(index){
  const next=ring[(index+ring.length)%ring.length]
  if(choice!==next)press?.clear()
  choice=next
  trackChoice(wheel)
 }
 function armWheel(e){
  if(!choice||locked(choice.dataset.action)||!press)return
  press.arm(e,confirmKey,holdMs,()=>wheel.dataset.filling='')
  wheel.dataset.filling='key'
 }
 function confirmKey(){activate(next=>showRing(wheel,next))}
 function backKey(){
  if(page)showRing(wheel,'',page)
  else closeWheel()
 }
 function wheelKey(e){
  if(e.metaKey||e.ctrlKey||e.altKey)return
  const k=e.code
  if(!keyboardWheel){
   if(k!=='Tab'||e.shiftKey||e.repeat||!started||paused||panel||s.trip||s.homing||s.exitHop||
      document.querySelector?.('dialog[open]'))return
   // A just-closed dialog can leave focus on an invisible slider until
   // the next layout. Only visible editors own native Tab traversal.
   if(e.target?.closest?.('input,select,textarea,[contenteditable=true]')?.getClientRects().length)return
   // Don't leave a held movement key, swing, or captured mouse steering
   // the player while the arrow keys and pointer belong to the wheel.
   closeWheel()
   keys={runToggle:keys.runToggle};drag=null
   landingSpeed.close()
   releaseSteering()
   if(document.pointerLockElement)document.exitPointerLock()
   fieldcraft.releaseAxe()
   trail.stopBeam()
   keyboardWheel=true
   layoutWheel(wheel)
  }else if(k==='Slash'||k==='KeyF'){
   if(!e.repeat)findMenu(false)
  }else if(k.startsWith('Arrow')){
   if(!e.repeat){
    chooseIndex(ring.indexOf(choice)+(['ArrowLeft','ArrowUp'].includes(k)?-1:1))
    armWheel(e)
   }
  }else if(!e.repeat){
   if(k==='Tab')closeWheel()
   else if(k==='Escape'||k==='Backspace')backKey()
   else if(k==='Enter'||k==='NumpadEnter'||k==='Space')confirmKey()
  }
  e.preventDefault()
  e.stopImmediatePropagation()
 }
 function pointAtWheel(e){
  if(e.target===$('wheelStep')||e.target.closest('.dialExample'))return false
  const item=e.target.closest('[data-action]')
  const box=wheel.getBoundingClientRect()
  const x=(e.clientX-box.left)/box.width-.5,y=(e.clientY-box.top)/box.height-.5
  if(!item&&Math.hypot(x,y)<.275)return false
  const index=item?ring.indexOf(item):Math.round(Math.atan2(x,-y)*180/Math.PI/sector)
  chooseIndex(index)
  return true
 }
 wheel.onpointermove=e=>{if(keyboardWheel&&e.pointerType!=='touch')pointAtWheel(e)}
 wheel.onpointerdown=e=>{
  if(keyboardWheel&&e.button===0&&e.target!==$('wheelCancel')&&
     (pointAtWheel(e)||e.target.closest('.hub')))armWheel(e)
 }
 wheel.onpointerleave=()=>press?.clear()
 wheel.onclick=e=>{
  if(!keyboardWheel)return
  if(e.target===$('wheelCancel'))backKey()
  else if(pointAtWheel(e)||e.target.closest('.hub'))confirmKey()
 }
 $('wheelStep').onpointerdown=e=>e.stopPropagation()
 $('wheelStep').onclick=e=>{e.stopPropagation();findMenu(false)}
 $('wheelShield').onclick=closeWheel
 function quickMenu(now,btn,pressed,x,y,look,pitch){
  if(downAt==null){
   if(pressed[4]||pressed[5])shoulder=pressed[4]?-1:1
   if(!shoulder)return false
   if(btn[4]&&btn[5]){
    neutral=Math.hypot(x,y)<.36&&Math.hypot(look,pitch)<.36
    downAt=now;shoulder=0
    $('wheelHold').hidden=false
    releaseTrigger()
   }else{
    if(!btn[shoulder<0?4:5]){
     if(!s.walk){if(shoulder<0)fastForward()}
     else if(typeof fieldcraft!=='undefined'&&fieldcraft.placing)fieldcraft.padBuild(shoulder<0?'previous':'snap')
     else if(s.walk&&typeof trail!=='undefined')trail.cycle(shoulder)
     shoulder=0
    }
    return false
   }
  }
  const wheel=$('padWheel')
  const [u,v]=Math.hypot(look,pitch)>.4?[look,pitch]:[x,y]
  const amount=Math.hypot(u,v),bearing=Math.atan2(u,-v)*180/Math.PI
  const sectorAtStick=()=>Math.round((bearing+360)/sector)%ring.length
  function changeRing(next,back){
   showRing(wheel,next,back)
   // Ignore the carried direction until the player turns or releases the stick.
   neutral=true
   if(amount>=.36)aim=sectorAtStick()
  }
  if(pressed[1]){
   if(page)changeRing('',page)
   else{closeWheel();ready=false}
   return true
  }
  if(wheel.hidden){
   if(!btn[4]||!btn[5]){closeWheel();ready=false;return true}
   const elapsed=now-downAt
   if(elapsed<wheelDelay){
    $('wheelProgress').style.width=100*elapsed/wheelDelay+'%'
    return true
   }
   layoutWheel(wheel)
  }
  if(btn[2]&&globalThis.quickFind){
   searchAt??=now;dwelling=holdSource=null;press?.clear()
   const progress=Math.min(1,(now-searchAt)/480)
   wheel.dataset.filling=''
   $('wheelStep').textContent='Search · '+Math.round(progress*100)+'%'
   if(progress>=1)findMenu(true)
   return true
  }
  if(searchAt!=null){searchAt=null;searchHint();neutral=false}
  if(pressed[0]&&choice)return activate(changeRing)
  const size=ring.length
  const dpad=[12,15,13,14].findIndex(i=>pressed[i])
  if(amount<.36){neutral=true;aim=-1}
  if(s.walk&&pressed[10]){
   toggleSprint()
   choice=shortcut=holdSource=null;neutral=false;aim=-1
  }else if(pressed[6]||pressed[7]){
   holdSource=pressed[6]?6:7;dwelling=null
   shortcut=null
   const i=choice?ring.indexOf(choice):pressed[6]?0:-1
   choice=ring[(i+(pressed[6]?-1:1)+size)%size]
   // Keep the old stick sector until the thumb leaves it.
  }else if(dpad>=0){
   holdSource=[12,15,13,14][dpad];dwelling=null
   if(page)choice=ring[Math.round(dpad*size/4)%size]
   else{
    shortcut=['up','right','down','left'][dpad]
    choice=ring.find(item=>item.dataset.kind===['nav','crew','pilot','crew'][dpad])
   }
   // Keep the old stick sector until the thumb leaves it.
  }else if(neutral&&amount>=.45){
   if(aim<0||Math.abs(deltaAngle(bearing,angles[aim]))>sector*.59){
    aim=sectorAtStick()
    if(aim>=0){shortcut=null;choice=ring[aim];holdSource='stick'}
   }
  }
  // A ring change clears holdSource. Staying in the same direction
  // cannot spend wood or teleport until the player aims again.
  const steady=holdSource==='stick'?neutral&&amount>=.58&&ring[aim]===choice&&sectorAtStick()===aim:
   holdSource!=null&&btn[holdSource]
  if(steady&&choice&&!locked(shortcut||choice.dataset.action)){
   if(dwelling!==choice){dwelling=choice;dwellAt=now}
   const fraction=Math.min(1,(now-dwellAt)/holdMs)
   wheel.style.setProperty('--hold-arc',360*fraction+'deg')
   wheel.dataset.filling='pad'
   if(fraction===1){wheel.dataset.filling='';dwelling=null;return activate(changeRing)}
  }else{dwelling=null;wheel.dataset.filling=''}
  trackChoice(wheel)
  return true
 }
 function poll(now){
  if(keyboardWheel){
   if(paused||panel||s.trip||s.homing||s.exitHop||wheel.dataset.mode!==(s.walk?'walk':'ship'))closeWheel()
   else return
  }
  const step=Math.max(.001,Math.min(.09,(now-lastPoll)/1000));lastPoll=now
  if(!navigator.getGamepads)return
  let list
  try{list=navigator.getGamepads()}catch{return}
  let game=list[index]
  if(!game||game.connected===false){
   if(connected)disconnect()
   game=Array.from(list).find(p=>p&&p.connected!==false&&p.buttons.length>=10&&p.axes.length>=4)
   if(!game)return
   index=game.index;connected=true
   ps=/dualshock|dualsense|playstation|054c|wireless controller/i.test(game.id)
   const device=/dualsense|054c.*(0ce6|0df2)/i.test(game.id)?'DualSense':ps?'PlayStation controller':'Controller'
   $('padState').textContent=device+' connected'+(game.mapping==='standard'?'':' · standard layout assumed')
   $('padGuide').textContent=legend($('padGuide').dataset.copy)
  }
  const btn=Array.from(game.buttons,b=>b.pressed||b.value>.52)
  if(typeof giants!=='undefined'&&(!btn[6]||panel||paused))giants.zoom(false,'pad')
  if(!btn[7]||panel||paused||companions.armed)releaseTrigger()
  const edge=i=>btn[i]&&!prev[i]
  const pressed=btn.map((_,i)=>edge(i))
  prev=btn
  let [x,y]=stick(...game.axes.slice(0,2)),[look,pitch]=stick(...game.axes.slice(2,4),1.58)
  if(s.scoped){look*=.36;pitch*=.36}else if(typeof trail!=='undefined'&&trail.rifle){look*=1.24;pitch*=1.24}
  const modeKey=s.walk?s.wings?'wings':s.swim?'swim':'foot':'ship'
  if(owner!==s||travelMode!==modeKey||s.trip)walkReset()
  owner=s;travelMode=modeKey
  if(!btn[7]||paused||panel||!s.wings||typeof trail==='undefined'||!trail.aerial)raking=false
  if(document.hidden||!document.hasFocus()){walkReset();ready=false;return}
  if(!ready){
   if(!btn.some(Boolean)&&!x&&!y&&!look&&!pitch)ready=true
   return
  }
  if(!active){
   if(!pressed.some(Boolean)&&!x&&!y&&!look&&!pitch)return
   mode(true)
  }
  if(globalThis.godMode?.active){godMode.pad(pressed,btn,x,y,step,look,pitch);return}
  if(typeof earthChart!=='undefined'&&earthChart.travelling){
   if(pressed[0]||pressed[1]||pressed[9]){ready=false;$(pressed[0]?'geoSkip':'geoStop').click()}
   return
  }
  if(typeof padText!=='undefined'&&padText.move(now,pressed,btn,x,y))return
  if(globalThis.quickFind?.move(now,pressed,btn,x,y))return
  if(paused||panel||pressed[9]){carryPress=airButton=null;closeWheel()}
  // Several tools replace the pause dialog with their own modal. Route
  // input to the visible surface, never to the menu underneath it.
  if(paused&&typeof itemDial!=='undefined'&&itemDial.input(pressed,x,y,look,pitch,now,btn)){ui='';return}
  const modal=paused&&document.querySelector?.('dialog[open]:not(#menu):not(#ranger)')
  if(modal){navigate(now,pressed,btn,x,y,pitch,modal);return}
  if(pressed[9]&&paused&&$('ranger')?.open){$('later').click();return}
  if(pressed[9]){
   if(panel)openPanel('')
   else menu(!paused)
   ui='';return
  }
  if(!paused&&typeof earthChart!=='undefined'&&earthChart.padMap){
   if((pressed[17]||pressed[8]&&(!ps||btn.length<18))&&!s.trip&&!s.homing){
    closeWheel();earthChart.padMap(0,null,null,0,0,0,0,ps);return
   }
   if(panel==='chartPanel'&&earthChart.padMap(now,pressed,btn,x,y,look,pitch,ps))return
  }
  if(paused||panel){
   navigate(now,pressed,btn,x,y,pitch)
   return
  }
  ui='';held=''
  if(globalThis.fieldItems?.busy){
   const key=pressed[1]?'Escape':pressed[14]?'ArrowLeft':pressed[15]?'ArrowRight':pressed[0]||pressed[7]?'Enter':''
   if(key)fieldItems.controls(key)
   return
  }
  const placing=s.walk&&s.body===0&&typeof fieldcraft!=='undefined'&&fieldcraft.placing
  if(!placing||downAt!=null||btn[4]&&btn[5])carryPress=null
  if(pressed[10]&&!placing&&downAt==null&&!(btn[4]&&btn[5])&&!s.trip&&!s.homing&&
     !(s.walk&&typeof fieldcraft!=='undefined'&&fieldcraft.joining))toggleRun()
  if(pressed[8]){openPanel(s.body===0?'reserves':'atlas');return}
  if(s.trip||s.exitHop)return
  if(s.skydive){
   if(pressed[0])leap()
   if(pressed[14])handlers.KeyV()
   return {x,y,look,pitch,lift:0,boost:false,quick:false}
  }
  if(!s.walk&&btn[4]&&!btn[5]&&pressed[3]&&typeof canSkydive==='function'&&canSkydive(s)){
   shoulder=0;surfaceMode();walkReset();ready=false;return
  }
  if(downAt==null&&s.riding&&pressed[3]){companions.dismount();walkReset();ready=false;return}
  const rotate=downAt==null&&btn[4]&&!btn[5]&&placing
  if(rotating&&!rotate){rotating=false;fieldcraft.padRotate(0,0,0)}
  if(rotate&&(look||pitch||rotating)&&fieldcraft.padRotate?.(look,pitch,step)){
   rotating=true;shoulder=0;look=pitch=0
  }
  if(pressed[11]&&btn[4]&&globalThis.fieldCheck?.unwrap?.()){shoulder=0;return}
  if(!rotating&&quickMenu(now,btn,pressed,x,y,look,pitch))return
  if(globalThis.garden?.walking){
   garden.groundPad(pressed)
   return {x,y,look,pitch,lift:0,boost:running,quick:false}
  }
  if(s.walk&&(pressed[0]||pressed[7])&&globalThis.fieldItems?.primary?.())return
  if(pressed[3]&&typeof buggy!=='undefined'&&buggy.board?.()){walkReset();ready=false;return}
  if(s.rover){
   if(s.rover.tractor&&pressed[13])buggy.plow()
   if(pressed[3]){buggy.toggle();walkReset();ready=false;return}
   if(pressed[14])handlers.KeyV()
   const drive=(game.buttons[7]?.value||0)-(game.buttons[6]?.value||0)
   return {x,y:drive?-drive:y,look,pitch,handbrake:btn[0],boost:running}
  }
  if(s.riding){
   if(pressed[0])leap()
   if(pressed[7]&&!x&&!y)companions.frontView()
   if(pressed[14])handlers.KeyV()
   return {x,y,look,pitch,lift:s.wings||s.swim?+btn[0]-btn[1]:0,boost:running,quick:false}
  }
  if(typeof landingSpeed!=='undefined'&&landingSpeed.padInput(pressed))return
  // A bare direction always belongs to travel, tools or construction.
  // Consume the bumper too, so releasing it cannot switch tools.
  if(globalThis.fieldStation?.tool&&btn[4]&&!btn[5]&&!placing&&pressed[14]){
   shoulder=0;globalThis.fieldStation.cycle()
   return {x,y,look,pitch,lift:0,boost:running,quick:false}
  }
  if(globalThis.fieldSession&&btn[4]&&!btn[5]&&!placing&&pressed[15]){
   shoulder=0;globalThis.fieldStation.release()
   return {x,y,look,pitch,lift:0,boost:running,quick:false}
  }
  if(btn[4]&&!btn[5]&&!placing&&(pressed[12]||pressed[13])&&typeof waterLab!=='undefined'&&waterLab.active){
   shoulder=0
   if(pressed[13])waterLab.exit()
   else waterLab.drop()
   pressed[12]=pressed[13]=false
  }
  if(s.walk){
   const kit=typeof fieldcraft==='undefined'?null:fieldcraft
   if(s.body===0&&kit){
    // Tool buttons consume their own action, never the movement stick.
    // Dropping even one poll brakes the player during repeated nudges.
    // Keep climbing if the flight button was already held on pickup.
    const heldLift=(s.wings||s.swim)&&!pressed[0]&&!pressed[1]?+btn[0]-btn[1]:0
    const motion={x,y,look,pitch,lift:heldLift,boost:running,quick:false}
    if(!placing||!s.wings)airButton=null
    if(placing){
     // Consume the shoulder as part of the run shortcut, including
     // simultaneous presses. It must not cycle Snap on release.
     if(rotate&&pressed[10]){
      shoulder=0;carryPress=null;toggleRun();motion.boost=running;return motion
     }
     if(rotate&&pressed[11]&&kit.wallMove){shoulder=0;kit.padBuild('face');return motion}
     // A tap still stands the piece up. A hold lets the player change
     // an existing sprint or boost without having to put the piece down.
     if(pressed[10]){
      if(btn[2]){kit.padBuild('flip');return motion}
      carryPress=now
     }
     if(carryPress!=null){
      if(now-carryPress>=450){
       carryPress=null;toggleRun();motion.boost=running
      }else if(!btn[10]){
       carryPress=null;kit.padBuild('stand');return motion
      }
     }
     // In flight short taps still join or cancel. Once held, rise and
     // descend at the regular flight speed with the same boost setting.
     if(s.wings){
      if(!airButton&&(pressed[0]||pressed[1]))airButton={i:pressed[0]?0:1,at:now}
      if(airButton){
       const {i,at}=airButton
       if(!btn[i]){
        airButton=null
        if(now-at<210){kit.padBuild(i?'cancel':'join');return motion}
       }else if(!pressed[7]&&!pressed[3]){
        motion.lift=now-at<210?0:i?-1:1
        return motion
       }
      }
     }
     if(!kit.adjusting&&(btn[12]||btn[13])&&(kit.wallMove||kit.stackable)){
      if(rotate&&pressed[13]&&kit.wallMove){shoulder=0;kit.padBuild('height')}
      else if(pressed[12]||pressed[13])kit.padBuild(pressed[12]?'up':'down')
      return motion
     }
     const direction=[12,13,14,15].find(i=>btn[i])??-1
     if(direction<0)stepKey=-1
     else if(pressed[direction]||stepKey===direction&&now>=stepAt){
      stepKey=direction;stepAt=now+(pressed[direction]?330:88)
      kit.padBuild(['up','down','left','right'][direction-12]);return motion
     }
     const k=[1,3,7,0,2,6,11].findIndex(i=>pressed[i])
     if(k>=0)kit.padBuild(['cancel','place','place','join','turn','shape','adjust'][k])
     else if(s.swim)motion.lift=+btn[0]-btn[1]
     return motion
    }else if(pressed[0]&&kit.beamKey?.('Enter'))return motion
    else if(pressed[12]&&!kit.binding&&!kit.removing&&!kit.joining&&!trail.aerial&&companions.inspectAim?.()?.select){
     companions.arm(true)
     companions.pointer({button:0,pointerType:'gamepad',clientX:innerWidth/2,clientY:innerHeight/2,preventDefault(){}})
     companions.arm(false);return motion
    }else if((pressed[12]||pressed[13])&&typeof trail!=='undefined'&&trail.resizeShovel?.(pressed[12]?1:-1)){
     return motion
    }else if(pressed[3]){
     // A move request is independent of the tool in hand. It never
     // summons the ship or accidentally activates the current tool.
     // Consume the shoulder here so releasing it cannot cycle tools or snap.
     const nudge=btn[5]
     if(nudge)shoulder=0
     if(kit.padMove?.(nudge))return motion
     if(nudge){notify('Aim at placed wood to nudge');return motion}
     if(companions.quickRide?.())return motion
     if(facingShip(s)){surfaceMode();walkReset();ready=false;return}
     if(typeof giants!=='undefined'&&giants.interact('KeyE'))return
     if(typeof trail!=='undefined'&&trail.key('KeyF'))return
     for(const id of ['keepHint','zooGate']){
      const b=$(id)
      if(b?.hidden===false&&b.onclick){b.click();return}
     }
     notify('Aim at wood to lift it');return
    }else if(kit.removing&&pressed[2]){
     forge.undo(trail.beamMode&&trail.beamMode!=='Clear'?'beam':'remove');return
    }else if(kit.binding){
     if(pressed[1]||pressed[2]||pressed[7]||pressed[0]||pressed[13]||pressed[12]){
      kit.bindAction(pressed[13]?'mode':pressed[12]?'ends':pressed[1]?'done':pressed[2]?'back':pressed[0]?'join':undefined);return motion
     }
    }else if(pressed[10]&&!btn[2]&&kit.target?.wood&&!kit.target.wood.group&&kit.beamKey?.('KeyG'))return
    else if(pressed[6]&&!(typeof trail!=='undefined'&&trail.rifle)&&kit.target?.wood?.group&&kit.beamKey?.('Slash'))return motion
    else if(pressed[13]&&kit.target?.wood?.group){kit.padBuild('house');return motion}
    else if(pressed[12]&&kit.beamKey?.('KeyC'))return motion
    else if(pressed[14]||pressed[15]){
     kit.padBuild?.(pressed[14]?'bind':'build');return panel||paused?undefined:motion
    }else if(btn[10]&&pressed[2]&&kit.beamKey?.('Backspace'))return
   }
  }else if(pressed[15]){openPanel('party');return}
  if(pressed[3]&&!s.walk&&s.landed){
   surfaceMode()
   walkReset()
   return {x:0,y:0,look,pitch,lift:0,boost:false,quick:false}
  }
  if(s.walk){
   if(s.body!==0&&pressed[3]&&facingShip(s)){surfaceMode();walkReset();ready=false;return}
   if(pressed[0]&&!companions.armed)leap()
   if(s.body===0){
    if(typeof fieldcraft!=='undefined'&&!companions.armed){
     // LT changes the tool, never the stick state. End a continuous
     // stroke before switching so held RT can't turn a dig into a fill.
     const motion={x,y,look,pitch,lift:s.wings||s.swim?+btn[0]-btn[1]:0,boost:running,quick:false}
     if(pressed[6]&&typeof trail!=='undefined'){
      if(trail.spawnEgg){menu(true);playMenu.eggs();return}
      if(trail.rifle){giants.zoom(true,'pad');if(pressed[7])giants.fire();return motion}
      if(trail.axe){trail.key('Slash');return motion}
      if(trail.handTorch){trail.select(3);return motion}
      if(trail.torchTool){trail.select(7);return motion}
      if(trail.removing){trail.select(8);return motion}
      if(trail.spadeMode){raking=false;trail.select(8);return motion}
     }
     if(pressed[7]&&typeof trail!=='undefined'&&trail.removing){trail.fireBeam('pad');return motion}
     if(s.wings&&typeof trail!=='undefined'&&trail.aerial){
      if(pressed[7])raking=true
      if(raking&&btn[7])trail.action()
     }else if(pressed[7]&&((typeof trail!=='undefined'&&trail.action())||fieldcraft.holdAxe('pad')))return motion
     if(pressed[1]&&!s.wings&&!s.swim){fieldcraft.key('KeyT');return}
     if(pressed[6]&&!x&&!y){fieldcraft.key('KeyV');return}
     if(pressed[11]&&typeof trail!=='undefined'&&trail.rifle){if(!trail.assess?.())giants.locate();return}
    }
    if(pressed[11]){
     if(typeof trail!=='undefined'&&trail.assess?.())return
     companions.call()
     try{game.vibrationActuator?.playEffect?.('dual-rumble',{duration:115,startDelay:0,strongMagnitude:.18,weakMagnitude:.36})?.catch(()=>{})}catch{}
     return
    }
    if(pressed[1])companions.arm(false)
    if(pressed[2]&&!companions.armed&&typeof fieldcraft!=='undefined'){fieldcraft.key('KeyZ');ready=false;return}
    if(pressed[2]||pressed[7]&&!raking||pressed[0]&&companions.armed){
     companions.arm(true)
     companions.pointer({button:0,pointerType:'gamepad',clientX:innerWidth/2,clientY:innerHeight/2,preventDefault(){}})
     companions.arm(false)
     if(panel)return
    }
   }
  }else{
   if(typeof giants!=='undefined'&&giants.canFly()){
    if(pressed[0]&&!$('cannon').hidden)giants.fire()
    if(pressed[3]&&!$('cannon').hidden){giants.locate();return}
   }
   if(pressed[2]){guidance();ready=false;return}
   if(pressed[12]){orbitAssist();ready=false;return}
   if(pressed[13]){handlers.KeyY();ready=false;return}
   if(pressed[14])handlers.KeyV()
   if(pressed[3]&&!s.landed){aimTarget(innerWidth/2,innerHeight/2);return}
   if(pressed[11]){
    if(s.course||(!s.landed&&y<-.3&&s.h>=30))toggleCourse()
    else recenter()
   }
  }
  if(s.homing)return
  const pull=i=>Math.max(0,Math.min(1,((game.buttons[i]?.value||0)-.09)/.91))
  const fire=!s.walk&&typeof giants!=='undefined'&&giants.canFly()&&!$('cannon').hidden
  let lift=s.walk?s.wings||s.swim?+btn[0]-btn[1]:0:Math.max(fire?0:+btn[0],pull(7))-Math.max(+btn[1],.54*pull(6)**1.65)
  if(!s.walk){
   const drive=x||y||lift>0
   if((s.auto||s.launch||s.coast)&&(drive||lift||!s.auto&&(look||pitch)))manual()
   if(s.landed&&drive)flightKey('KeyW')
  }
  return {x,y,look,pitch,lift,boost:running||(!s.walk&&btn[5]),quick:!s.walk&&running&&btn[5],cruise:!s.walk&&running}
 }
 function navigate(now,pressed,btn,x,y,scroll,modal){
  const quest=paused&&$('ranger')?.open
  const dialog=modal||(quest?$('ranger'):paused?$('menu'):$('drawer'))
  const which=modal?.id||(quest?'ranger':paused?'pause':panel)
  if(pressed[1]||modal&&pressed[9]){
   if(modal){
    const id={trailBag:'shutBag',skyPanel:'cancelSky',earthStudio:'quitStudio',siegeHall:'leaveKeep',inspector:'closeAdmin'}[modal.id]
    if(modal.id==='earthStudio'&&!$('studioReview').hidden)$('closeReview').click()
    else if(id)$(id).click()
    else modal.requestClose?.()
    ui='';return
   }
   if(!quest&&paused&&typeof playMenu!=='undefined'&&playMenu.back())return
   quest?$('later').click():paused?menu(false):openPanel('');ui='';return}
  const choices=Array.from(dialog.querySelectorAll('button:not(:disabled), input:not(:disabled):not([type=hidden]), select:not(:disabled), summary, [role=button][tabindex], a[href], textarea:not(:disabled)')).filter(e=>e.id!=='menuBack'&&e.getClientRects().length)
  if(!choices.length)return
  const home=paused&&!quest&&!modal&&choices.includes($('padTravel'))
  let current=document.activeElement
  const focus=e=>{e.focus({preventScroll:true});e.scrollIntoView({block:'nearest',inline:'nearest'})}
  if(current?.classList?.contains('foundControl')&&choices.includes(current))ui=which
  if(ui!==which||!choices.includes(current)){
   current=dialog.id==='trailBag'&&dialog.dataset.crafting==='yes'?dialog.querySelector('#craftAreas [aria-pressed=true]'):quest?$('takeJob'):home?$('padTravel'):paused?choices[0]:choices.find(e=>e.dataset?.route===panel)||choices.find(e=>e.id!=='close')||choices[0]
   focus(current);ui=which;held=''
  }
  if(scroll)dialog.scrollTop+=scroll*21
  const dir=btn[12]||y<-.57?'up':btn[13]||y>.57?'down':btn[14]||x<-.57?'left':btn[15]||x>.57?'right':''
  if(!dir)held=''
  if(dir&&(held!==dir||now>=repeatAt)){
   repeatAt=now+(held===dir?142:365);held=dir
   const delta=dir==='left'||dir==='up'?-1:1
   // Read the home grid left to right before advancing a row.
   if(home||dialog.id!=='trailBag'&&(dir==='up'||dir==='down')){
    focus(choices[(choices.indexOf(current)+delta+choices.length)%choices.length])
    return
   }
   if(current.type==='range'&&(dir==='left'||dir==='right')){
    const step=current.id==='scaleStudio'?100:Number(current.step)||1
    current.value=Number(current.value)+step*delta
    current.dispatchEvent(new Event('input',{bubbles:true}))
    current.dispatchEvent(new Event('change',{bubbles:true}));return
   }
   if(current.tagName==='SELECT'){
    current.selectedIndex=(current.selectedIndex+delta+current.length)%current.length
    current.dispatchEvent(new Event('change',{bubbles:true}));return
   }
   if(current.type==='datetime-local'){
    if(current.value)current.valueAsNumber+=delta*3600000
    current.dispatchEvent(new Event('input',{bubbles:true}));return
   }
   if(current.id==='petName'&&(dir==='left'||dir==='right')){
    const names=['Holly','Comet','Pippin','Frost','Pepper','Noel','Maple','Juniper','Star','Willow']
    suggest=(suggest+names.length+delta)%names.length;current.value=names[suggest];return
   }
   const row=current.getBoundingClientRect(),horizontal=dir==='left'||dir==='right'
   const center=r=>[r.left+r.width/2,r.top+r.height/2]
   const [cx,cy]=center(row)
   let best=null,score=Infinity
   for(const choice of choices){
    const [u,v]=center(choice.getBoundingClientRect())
    const forward=(horizontal?u-cx:v-cy)*delta,offset=Math.abs(horizontal?v-cy:u-cx)
    if(forward<5||horizontal&&offset>row.height*.8)continue
    if(forward+offset*1.45<score){score=forward+offset*1.45;best=choice}
   }
   focus(best||choices[(choices.indexOf(current)+delta+choices.length)%choices.length])
  }else if(pressed[0]){
   if(current.type==='range')return
   if(typeof padText!=='undefined'&&!current.readOnly&&['text','search'].includes(current.type)){
    padText.open(current);return
   }
   if(current.id==='petName')focus($('petSave'))
   else current.click()
  }
 }
 function mixInput(c,v){
  if(s.walk){
   c.superSprint=turbo
   if(keys.runToggle)c.boost=true
  }
  if(!v)return
  if(s.rover&&v.handbrake)c.handbrake=true
  if(v.cruise){c.shipBoost=true;c.quick=v.quick}
  if(!c.boost&&v.boost){
   if(!s.walk||s.wings||s.swim)c.padPower=1
   else c.quick=v.quick
  }
  c.forward=cap(c.forward-v.y);c.side=cap(c.side+v.x);c.boost=c.boost||v.boost
  if(s.walk){if(s.wings||s.swim)c.lift=cap((c.lift||0)+v.lift);c.look=cap(c.look+v.look);c.vertical=cap(c.vertical+v.pitch)}
  else{c.turn=cap(c.turn+v.look);c.pitch=cap(c.pitch+v.pitch);c.lift=cap(c.lift+v.lift)}
 }
 function display(){
  if(!active)return
  const exit=$('exit').querySelector('kbd')
  const boardNow=s.walk&&facingShip(s)&&!(typeof fieldcraft!=='undefined'&&fieldcraft.canMove)
  const prompt=legend(!s.walk&&!s.landed?'LB + Y':s.walk&&!s.riding&&!s.rover&&!boardNow?'LB + RB ↓':'Y')
  if(exit&&exit.textContent!==prompt)exit.textContent=prompt
  const desc=s.rover?.ski?(s.rover.beached?'RT Push   LT Back   Y Exit':'RT Drive   A Carve   Y Exit'):s.rover?.tractor?'RT  Drive    LT  Brake    ↓  '+(s.rover.plow?'Raise plow':'Lower plow')+'    Y  Exit':s.rover?.roadster?'L  Drive    R  Jets    A  Drift    Y  Exit':s.rover?'RT  Drive    LT  Brake    A  Drift    ←  Camera    Y  Exit':s.riding?'Y  Dismount    ←  Camera    RT  Front':boardNow?'Y  Board ship':
   s.walk&&typeof fieldcraft!=='undefined'&&fieldcraft.canMove?'Y  Move':''
  if(desc!==lastHint){$('padHints').textContent=legend(desc);lastHint=desc}
  $('padHints').hidden=!desc||paused||!!panel||!$('padWheel').hidden||boardNow

 }
 $('pilot')?.append?.($('padHints'))
 window.addEventListener('pointerdown',()=>mode(false),true)
 window.addEventListener('keydown',e=>{mode(false);wheelKey(e)},true)
 window.addEventListener('gamepaddisconnected',e=>{if(e.gamepad.index===index)disconnect()})
 window.addEventListener('blur',()=>{walkReset();ready=false})
 $('padGuide').dataset.copy=$('padGuide').textContent
 return {poll,mixInput,display,legend,
  get running(){return active?running:!!keys.runToggle},
  toggleRun(){
   if(active)toggleRun()
   else keys.runToggle=!keys.runToggle
  },get using(){return active}}
})()
let festive=true
try{festive=(globalThis.worldVault||localStorage).getItem('perigee.winter')!=='off'}catch{}
function showChristmas(){
 document.body.classList.toggle('festive',festive)
 $('christmas').textContent=festive?'Christmas on':'Christmas off'
 $('christmas').setAttribute('aria-pressed',String(festive))
}
$('christmas').onclick=()=>{
 festive=!festive;showChristmas()
 if(typeof roomSky!=='undefined'&&room){roomSky.change('season');return}
 try{(globalThis.worldVault||localStorage).setItem('perigee.winter',festive?'on':'off')}catch{}
}
showChristmas()
for(const [id,name] of [['padShip','hangar'],['padCrew','party'],['padTravel','reserves']]){
 $(id).onclick=()=>{menu(false);openPanel(id==='padTravel'&&s.body!==0?'atlas':name)}
}
