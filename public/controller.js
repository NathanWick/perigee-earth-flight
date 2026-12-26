// Browser standard gamepad layout. Keep per-pad edges independent of keyboard state.
const pad=(()=>{
 let index=-1,prev=[],active=false,held='',repeatAt=0,ui='',lastHint='',ready=true
 // A device preference, independent of saved worlds and the run latch.
 // Walk sprint is off, 2 (twice the running speed) or 'super'.
 const runSprints=[0,2,'super']
 // Everyone starts at double speed, on foot and in the air, until they choose.
 let run=2,runBoost=2,flySprint=true,flightBoost=2
 try{
  const walk=localStorage.getItem('perigee.superSprint'),flight=localStorage.getItem('perigee.flySprint')
  // The owner's linked computer (fix-desk.js) keeps the ordinary speeds.
  if(walk!=null||flight!=null||localStorage.getItem('nmc.fix')){
   run=walk==='1'?'super':walk==='2'?2:0
   runBoost='super';flightBoost=3
   // Inherit the old combined setting until either preference changes.
   flySprint=flight==null?run==='super':flight==='1'
   if(run)runBoost=run
   else if(localStorage.getItem('perigee.runBoost')==='2')runBoost=2
  }
  const saved=Number(localStorage.getItem('perigee.flightBoost'))
  if(flightSprints.includes(saved))flightBoost=saved
 }catch{}
 const runName=()=>run==='super'?'Super':run?run+'×':'Off'
 function sprintLabel(flying=false){
  const air=flySprint?flightBoost+'×':'Off',foot=runName()
  $('sprintSpeed').value=String(run)
  $('airSprint').value=String(flySprint?flightBoost:0)
  $('wheelPace').textContent='Movement'
  $('runPace').textContent='Walk sprint'
  $('wheelSprint').textContent=flying?'L3 · Flight sprint · '+air:'L3 · Walk sprint · '+foot
 }
 function toggleSprint(air=!!s.wings){
  if(air)return setSprint(flySprint?0:flightBoost)
  setRun(run?0:runBoost)
 }
 function setRun(speed){
  run=speed
  if(run)runBoost=run
  s.dashTime=0
  rememberSprint('Walk sprint · '+runName())
 }
 const nextRun=()=>setRun(runSprints[(runSprints.indexOf(run)+1)%runSprints.length])
 function setSprint(speed){
  flySprint=speed>0
  if(flySprint)flightBoost=speed
  rememberSprint('Flight sprint · '+(flySprint?flightBoost+'×':'Off'))
 }
 function rememberSprint(message){
  try{
   localStorage.setItem('perigee.superSprint',run==='super'?'1':String(run))
   localStorage.setItem('perigee.runBoost',String(runBoost))
   localStorage.setItem('perigee.flySprint',flySprint?'1':'0')
   localStorage.setItem('perigee.flightBoost',String(flightBoost))
  }catch{}
  sprintLabel(s.wings)
  notify(message)
 }
 $('sprintSpeed').onchange=e=>setRun(e.target.value==='super'?'super':Number(e.target.value))
 function nextFlight(){
  const index=flySprint?flightSprints.indexOf(flightBoost)+1:0
  setSprint(flightSprints[index]??0)
 }
 $('airSprint').onchange=e=>setSprint(Number(e.target.value))
 sprintLabel()
 let triangle=null,carryPress=null,buildTap=null
 // Cross/A also joins wood and sets loose items down. Wait through the
 // double-tap window before committing a single tap to the same object.
 let dropPress=null,rise=null
 const inHand=()=>!!(globalThis.fieldItems?.holding||globalThis.cargo&&(cargo.holding!=null||cargo.box?.held))
 const dropHeld=()=>!!(globalThis.fieldItems?.letGo?.()||globalThis.cargo?.letGo?.())
 function buildFlight(now,btn,pressed,target,x,y,look,pitch){
  if(!target||pressed.some((v,i)=>v&&i!==0)){buildTap=null;return}
  if(buildTap?.target!==target)buildTap=null
  if(pressed[0]){
   if(buildTap&&now-buildTap.at<350){
    buildTap=null
    wings()
    return {x,y,look,pitch,lift:s.wings&&!s.gliding?1:0,boost:running,quick:false}
   }
   buildTap={at:now,target}
  }
  if(!buildTap)return
  const elapsed=now-buildTap.at
  if(btn[0]){
   if((s.wings||s.swim)&&elapsed>=210)buildTap.climbing=true
  }else if(buildTap.climbing||elapsed>=350){
   // Pass the original action through the normal control path once.
   pressed[0]=!buildTap.climbing&&elapsed<650
   buildTap=null
   return
  }
  return {x,y,look,pitch,lift:buildTap.climbing?1:0,boost:running,quick:false}
 }
 let utilityTap=false,shapeTap=false,copyHold=null,sizeHold=null
 let divePress=null,diving=false
 let running=false,owner=null,travelMode='',raking=false,rotating=false,lastPoll=0,airButton=null
 function releaseTrigger(released=false){globalThis.garden?.release?.('pad');if(typeof trail!=='undefined')trail.stopBeam?.('pad',released);if(typeof fieldcraft!=='undefined')fieldcraft.releaseAxe?.('pad')}
 // Clicking both sticks together enters or leaves God mode. The right stick
 // waits a moment for its partner so a chord cannot also call a pet or
 // change course. In the survey the left stick waits too, because it opens
 // Places there. Elsewhere the left click stays immediate and is taken back.
 const chordWait=110
 let stickWait=null,stickAt=[-1e9,-1e9],runToggle=null
 function bothSticks(now,btn,pressed){
  const survey=!!globalThis.godMode?.active
  if(paused||panel||downAt!=null||typeof itemDial!=='undefined'&&itemDial.active||
     !survey&&(s.trip||s.exitHop||s.homing||typeof fieldcraft!=='undefined'&&fieldcraft.placing)){stickWait=null;return false}
  for(const i of [10,11])if(pressed[i])stickAt[i-10]=now
  const gap=stickAt[1]-stickAt[0]
  if(btn[10]&&btn[11]&&(pressed[10]||pressed[11])&&gap<(survey?chordWait:350)&&gap>-chordWait){
   stickWait=null
   if(runToggle?.at===stickAt[0])running=runToggle.before
   closeWheel();divePress=null;diving=false;ready=false
   godMode.swap()
   return true
  }
  const i=pressed[11]?11:survey&&pressed[10]?10:-1
  const alone=j=>!btn.some((down,k)=>down&&k!==j)
  if(i>=0&&alone(i)){stickWait={i,at:now};pressed[i]=false}
  else if(stickWait&&(!btn[stickWait.i]||now-stickWait.at>=chordWait||!alone(stickWait.i))){
   pressed[stickWait.i]=true;stickWait=null
  }
  return false
 }
 function toggleRun(){
  runToggle={at:lastPoll,before:running}
  running=!running
  const label=s.walk?(s.rover||s.wings||s.swim?'Boost':run==='super'?'Super sprint':'Run'):'Ship boost'
  notify(label+(running?' on':' off')+' · L3')
 }
 function walkReset(){divePress=null;diving=false;triangle=carryPress=airButton=buildTap=null;if(rotating)fieldcraft.padRotate(0,0,0);rotating=false;closeWheel();stepKey=-1;running=false;raking=false;releaseTrigger()}
 let connected=false,ps=false,touchpad=false,suggest=0
 const hints=[['exit','Y'],['bondButton','LB + RB'],['travelButton','Travel'],['auto','X'],['goHome','↓'],['climb','↑'],['fast','LB']]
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
   // Create opens Travel when a touchpad has the map. Otherwise View has it.
   key.textContent=on?legend(label==='Travel'?touchpad?'View':'':label):key.dataset.original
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
 const kinds={nav:'Travel',craft:'Building',learn:'Lessons',games:'Games',gear:'On foot',viewKey:'Camera',fix:'Fix request',soundKey:'Sound',pilot:'Ship',crew:'People & wildlife',vehicles:'Vehicles',clock:'Time',world:'World'}
 function wheelAction({action,kind}){
  if(action==='cabin')return globalThis.shipCabin?.toggle()
  if(action==='pod')return globalThis.dropPod?.press()
  if(action==='fix')return globalThis.fixDesk?.open()
  if(action==='lessons')return globalThis.lessons?.open()
  if(action==='games')return globalThis.games?.open()
  if(action==='phone')return globalThis.fieldPhone?.toggle()
  if(action==='viewer')return globalThis.eventViewer?.toggle()
  if(action==='marker')return globalThis.waymarks?.open()
  if(action==='pocket')return trail.select(16)
  if(globalThis.shipCabin?.active){
   if(action==='hover')return shipCabin.hover()
   if(action==='orbitHold')return shipCabin.coast()
   if(action==='view')return shipCabin.switchView()
   if(['down','course','orbit','fall','center','god'].includes(action))shipCabin.toggle()
  }
  const panels={up:s.body===0?'reserves':'atlas',left:'bonds',right:'party',hangar:'hangar'}
  if(action==='submarine'){
   if(s.rover?.sub)return submarine.toggle()
   const choices=[
    ['','Dive here','⚓','Launch at this shoreline'],
    ['reef','Great Barrier Reef','🪸','Australia · Sunlit shallows'],
    ['titanic','Titanic','🔦','North Atlantic · Wreck survey'],
    ['bismarck','Bismarck','🧭','Bay of Biscay · Wreck survey'],
    ['volcano','Undersea vents','🌋','Pacific Ocean · Volcanic ridge'],
    ['mariana','Mariana Trench','🌑','Western Pacific · Hadal zone']
   ]
   menu(true);$('menu').close()
   itemDial.show({title:'Submarine',detail:'Choose a dive site',exit:()=>menu(false),
    items:choices.map(([key,name,pic,note])=>({name,note,art:()=>'<svg viewBox="0 0 60 60"><text x="30" y="44" text-anchor="middle" font-size="40">'+pic+'</text></svg>',
     choose:()=>{menu(false);submarine.toggle(key||undefined)}}))})
   return
  }
  if(action==='buggy'||action==='roadster'||action==='tractor'||action==='front'||action==='leveler'||action==='ski')return buggy.toggle(action)
  if(action==='takeMe'||action==='flyMe')return tripGuide.open()
  if(action==='fieldGuide')return globalThis.fieldGuide?.open()
  if(action==='time')return panelDial.sky()
  if(action==='wings')return handlers.Digit0()
  if(action==='christmas')return $('christmas').click()
  if(action==='equipment')return globalThis.gear?.open()
  if(action==='weatherPanel')return playControls.toggle(action)
  if(action==='garden')return globalThis.garden?garden.onFoot():godMode.garden()
  if(action==='god')return godMode.enter()
  if(action==='craft')return fieldcraft.key('KeyZ')
  if(action==='character')return playMenu.characters()
  if(action==='ride')return !s.riding&&!companions.inspectAim?.()?.ride&&globalThis.mounts?.press(true)||companions.ride()
  if(action==='runSprint')return nextRun()
  if(action==='flySprint')return nextFlight()
  if(action==='events')return eventWatch.open()
  if(panels[action])return openPanel(panels[action])
  if(action==='down')return s.walk||s.landed?surfaceMode():guidance()
  const sub={water:'waterPage',weather:'weatherPage',giants:'giantsPage',experiments:'fieldPage'}
  if(sub[action]){
   menu(true);playMenu.page(sub[action]);return
  }
  const key={view:'KeyV',sound:'KeyM',orbit:'KeyR',orbitHold:'KeyK',course:'Course',hover:'Digit0',fall:'Digit8'}
  if(key[action])return handlers[key[action]]()
  if(action==='rate')return landingSpeed.open()
  if(action==='fast')return fastForward()
  if(action==='center')return recenter()
 }
 function locked(action){
  const bar=globalThis.games?.bars(action);if(bar)return bar
  if(action==='submarine'&&s.body)return 'Earth only'
  if((action==='weatherPanel'||action==='weather')&&s.body)return 'Earth only'
  if(action==='weatherPanel'&&globalThis.garden?.clockBlocked)return 'Solo play only'
  if(action==='god'&&s.body&&!solid(s.body))return 'Choose a planet'
  if((action==='buggy'||action==='roadster'||action==='tractor'||action==='front'||action==='leveler'||action==='ski'||action==='experiments')&&s.body!==(globalThis.groundId||0))return 'Earth only'
  if(s.rover&&['god','ride','craft','hover'].includes(action))return 'Exit the vehicle first'
  if(action==='takeMe')return globalThis.journeys?.refusal()||''
  if(action==='flyMe')return globalThis.shipTrips?.refusal()||''
  if(action==='marker'&&(s.body||0)!==(globalThis.groundId||0))return 'Land on this world first'
  if(action==='pod')return globalThis.dropPod?.refusal()||''
  if(action==='cabin'&&s.pod&&!s.walk)return 'The pod has no cabin'
  if(action==='ride'&&!s.riding&&!globalThis.mounts?.active&&((s.body||0)!==(globalThis.groundId||0)||s.climb))return 'Explore on foot first'
  if(action==='ride'&&!s.riding&&typeof fieldcraft!=='undefined'&&fieldcraft.joining)return 'Finish building first'
  if((action==='water'||action==='giants')&&s.body!==(globalThis.groundId||0))return 'Earth only'
  if(action==='giants'&&(s.trip||s.climb||s.homing||s.h>3200))return 'Near the ground only'
  if(action==='wings'&&s.rover)return 'Exit the vehicle first'
  if(action==='hover'&&s.landed)return 'Lift off first'
  if((action==='fast'||action==='rate')&&!landingSpeed.available())return 'Fly above 35 m first'
  if(action==='fall'&&!(s.free||s.coast))return 'Release thrust at 20 km'
  if(action==='orbit'&&!s.pod&&(s.launch||s.h>=START))return 'Already in space'
  return ''
 }
 // DOM order is clockwise. Derive rendering, hit sectors and fine steps
 // from the same visible commands. Travel is always north.
 let ring=[],page='',aim=-1,angles=[],sector=0,shortcut=null
 let shoulder=0,shoulderAt=0,spent=[false,false],strolling=false,downAt=null,choice=null,neutral=false,stepKey=-1,stepAt=0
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
 let modifier=null,releaseChoice=false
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
 // Keep a choice in its original sector when changing a preference. The
 // badge reflects the actual value, rather than the action the button takes.
 const switches=new Set(['sound','runSprint','flySprint','weatherPanel','christmas'])
 function refreshSettings(){
  for(const item of ring){
   const k=item.dataset.action
   let on,value
   switch(k){
    case 'flySprint':on=flySprint;if(on)value=flightBoost+'×';break
    case 'runSprint':on=!!run;value=runName();break
    case 'weatherPanel':on=globalThis.playControls?.active===k;break
    case 'christmas':on=festive;break
    case 'weather':on=typeof skyRules!=='undefined'&&!skyRules.calm;break
    case 'sound':on=typeof audio!=='undefined'&&audio;break
    case 'hover':on=!!s.hold;break
    case 'fast':on=!!s.fast;break
    case 'course':on=!!s.course;break
    default:continue
   }
   value??=on?'On':'Off'
   const label=item.querySelector('span')
   item.setAttribute('aria-pressed',String(on))
   item.dataset.state=value
   if(label){
    label.dataset.state=value
    item.setAttribute('aria-label',label.textContent+' · '+value)
   }
  }
 }
 const group=item=>item.dataset.action.startsWith('group')
 const groups={speed:'Movement',crew:'People & wildlife',vehicles:'Vehicles',world:'World',pilot:'Flight controls'}
 function showRing(wheel,next='',back=''){
  dwelling=holdSource=null;press?.clear()
  wheel.dataset.filling=''
  wheel.style.setProperty('--hold-time',holdMs+'ms')
  page=wheel.dataset.page=next
  sprintLabel(s.wings)
  $('wheelSprint').hidden=keyboardWheel||!s.walk||page!==''
  shortcut=null;aim=-1
  const commands=Array.from(wheel.querySelectorAll('[data-action]'))
  const available=commands.filter(b=>!group(b)&&(s.walk?b.dataset.flight:b.dataset.walk)===undefined)
  const favorite=available.filter(b=>score(b)>0).sort((a,b)=>score(b)-score(a)).slice(0,3)
  ring=commands.filter(item=>{
   if(item.dataset.action==='fix'&&!globalThis.fixDesk){item.hidden=true;return false}
   item.dataset.favorite=String(favorite.includes(item)||group(item)&&favorite.some(b=>b.dataset.kind===item.dataset.kind&&b.dataset.action!=='god'))
   const {kind,flight,walk}=item.dataset
   const main=group(item)||['craft','learn','games','nav','clock','viewKey','soundKey','fix'].includes(kind)||item.dataset.action==='god'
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
  refreshSettings()
  choice=back?ring.find(item=>group(item)&&item.dataset.kind===back):keyboardWheel?ring[0]:null
  wheel.dataset.choice=wheel.dataset.kind=''
  spaceRing(wheel)
  if(typeof dialExamples==='function'){
   const parents=ring.map(item=>({item,tint:'var(--'+item.dataset.kind+')'}))
   dialExamples(wheel,parents,({item})=>{
    const kind=item.dataset.kind
    if(page||!group(item)||kind==='pilot'&&s.walk)return []
    const kids=available.filter(b=>b.dataset.kind===kind&&b.dataset.action!=='god')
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
  if($('subLabel'))$('subLabel').textContent=s.rover?.sub?'Exit sub':'Submarine'
  $('skiLabel').textContent=s.rover?.ski?'Pack jet ski':'Jet ski'
  if($('levelerLabel'))$('levelerLabel').textContent=s.rover?.leveler?'Pack leveler':'Ground leveler'
  $('tractorLabel').textContent=s.rover?.tractor&&!s.rover.front&&!s.rover.leveler?'Pack tractor':'Tractor'
  $('roadsterLabel').textContent=s.rover?.roadster?'Pack car':'Roadster'
  $('buggyLabel').textContent=s.rover?.kind==='buggy'?'Pack truck':'Cybertruck'
  $('wheelShip').textContent=s.rover?'Exit vehicle':s.riding?'Dismount':s.walk?(surfaceDelta(s,s.ship.lat,s.ship.lon)[2]>17?'Recall ':'Board ')+(s.pod?'pod':'ship'):
   s.landed?'Exit '+(s.pod?'pod':'ship'):s.homing||s.launch||s.auto?'Manual':'Land'
  if($('wheelPod'))$('wheelPod').textContent=s.pod?'Return to ship':'Drop pod'
  if($('wheelCabin')){
   $('wheelCabin').textContent=globalThis.shipCabin?.active?'Pilot ship':'Walk cabin'
   const orbit=wheel.querySelector?.('[data-action="orbitHold"] span')
   if(orbit)orbit.textContent=globalThis.shipCabin?.active?'Coast':'Orbit'
  }
  $('wheelSound').textContent='Sound'
  $('wheelView').textContent=globalThis.shipCabin?.active?shipCabin.third?'First person':'Third person':s.walk?(typeof walkingThird==='function'?walkingThird():s.third)?'First person':'Third person':firstPerson?'Chase camera':'Pilot view'
  $('wheelRide').textContent=s.riding||globalThis.mounts?.active?'Dismount':'Mount'
  searchHint()
  showRing(wheel)
 }
 let searchAt=null
 function searchHint(){
  $('wheelStep').textContent=keyboardWheel?'← →  Browse  ·  / Search':legend('LT / RT  ·  Hold X to search')
 }
 function findMenu(pad){
  if(!globalThis.quickFind||wheel.hidden)return
  const entries=Array.from(wheel.querySelectorAll('[data-action]')).filter(b=>!group(b)&&(b.dataset.action!=='fix'||globalThis.fixDesk)).map(b=>{
   const {action,kind}=b.dataset
   const reason=(s.walk?b.dataset.flight:b.dataset.walk)!==undefined?(s.walk?'Board the ship first':'On foot only'):locked(action)
   return {name:b.querySelector('span')?.textContent||b.textContent.trim(),section:groups[kind]||'Quick wheel',
    tags:action,art:()=>b.querySelector('svg,.pilotPortrait'),reason,choose:()=>{remember(action);wheelAction({action,kind})}}
  })
  closeWheel();ready=false
  quickFind.open(entries,pad,legend)
 }
 function closeWheel(){
  globalThis.toolWheel?.close()
  if(modifier){
   for(const item of ring)item.remove()
   wheel.setAttribute('aria-label','Quick actions')
   modifier=null;releaseChoice=false
  }
  // A button still held as a note ends must not reach the game.
  if(globalThis.fixDesk?.talking){fixDesk.endTalk();ready=false}
  utilityTap=shapeTap=false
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
  const write=(id,val)=>{if($(id).textContent!==val)$(id).textContent=val}
  if(modifier){
   const pick=modifier.options[ring.indexOf(choice)]
   write('wheelType',modifier.title)
   write('wheelHelp',pick?.label||'Modify')
   write('wheelTip',pick?.tip||modifier.hint)
   return
  }
  const direct={up:'Travel',down:$('wheelShip').textContent,left:'Pets',right:'Co-op'}
  const title=shortcut?direct[shortcut]:!page&&kind==='pilot'&&s.walk?direct.down:choice?.querySelector?.('span')?.textContent.trim()||choice?.textContent.trim()
  write('wheelType',page?groups[page]:opens?'Quick actions':kind?kinds[kind]:'Quick actions')
  const state=shortcut?'':choice?.dataset.state
  const detail=action==='weather'&&state==='On'&&typeof forecasts!=='undefined'?' · '+forecasts[s.climate||0]:''
  write('wheelHelp',state?title+' · '+state+detail:title||(page?'Pick an option':'Aim either stick'))
  if(action==='weather'||switches.has(action)){
   const cycle=action==='flySprint'||action==='runSprint'
   const keys=keyboardWheel?'Enter':'A'
   const quick=keyboardWheel?'R':'R3'
   write('wheelTip',reason||legend(action==='weather'?keys+'  Skies  ·  '+quick+'  Toggle':keys+' / '+quick+(cycle?'  Cycle':'  Toggle')))
   return
  }
  if(keyboardWheel){
   write('wheelTip',reason||(opens?'Enter  Open':'Enter  Select')+' · Hold arrow')
   return
  }
  const label=opens?'A  Open':'A  Select'
  write('wheelTip',reason||legend(!choice?(page?'Aim either stick':'Release shoulders to browse'):label+' · Hold direction'))

 }
 function quickSetting(){
  const action=choice?.dataset.action
  if(!choice||shortcut||(!switches.has(action)&&action!=='weather'))return false
  if(locked(action)){notify(locked(action));return true}
  // Latch until a new stick sector or a new press. Holding once must
  // never change the value repeatedly, even for a moving game clock.
  dwelling=holdSource=null
  press?.clear()
  wheel.dataset.filling=''
  remember(action)
  if(action==='weather')$('noWeather').click()
  else wheelAction(choice.dataset)
  refreshSettings()
  trackChoice(wheel)
  return true
 }
 function activate(changeRing){
  if(modifier){
   const action=modifier.options[ring.indexOf(choice)]
   if(!action)return true
   const keyboard=keyboardWheel
   closeWheel()
   const next=action.run()
   if(next?.options)showModifier(next,keyboard,false)
   else ready=false
   return true
  }
  const {kind}=choice.dataset
  const direct=shortcut||(!page&&kind==='pilot'&&s.walk?'down':'')
  if(!direct&&group(choice)){
   changeRing(kind)
   return true
  }
  const command=direct?{action:direct,kind}:choice.dataset,reason=locked(command.action)
  if(reason){notify(reason);return true}
  // A voice note is spoken and sent from the dial itself.
  if(command.action==='fix'&&globalThis.fixDesk?.talk?.()){
   dwelling=holdSource=null;press?.clear();wheel.dataset.filling=''
   remember('fix');return true
  }
  if(!direct&&switches.has(command.action))return quickSetting()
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
 function showModifier(menu,keyboard,held){
  keyboardWheel=keyboard;modifier=menu;releaseChoice=held
  if(!keyboard){downAt=performance.now();neutral=false;releaseTrigger()}
  wheel.hidden=false
  wheel.dataset.choice=wheel.dataset.kind=''
  wheel.dataset.input=keyboard?'keyboard':'gamepad'
  wheel.dataset.mode='walk';page=wheel.dataset.page='modify'
  $('wheelArt').hidden=true
  wheel.setAttribute('aria-label',menu.title)
  $('wheelSprint').hidden=true
  $('wheelCancel').textContent=keyboard?'Esc  Close':legend('B  Cancel')
  $('wheelStep').textContent=keyboard?'← →  ·  Enter or release Q':legend('A  Select  ·  Release R3')
  for(const item of wheel.querySelectorAll('[data-action]'))item.hidden=true
  for(const example of wheel.querySelectorAll('.dialExample'))example.remove()
  ring=menu.options.map(({label,icon},i)=>{
   const item=document.createElement('div')
   item.dataset.action='modify'+i;item.dataset.kind='craft'
   item.innerHTML='<svg viewBox="0 0 24 24"><path d="'+icon+'"/></svg><span></span>'
   item.lastElementChild.textContent=label
   wheel.append(item)
   return item
  })
  wheel.dataset.dense=String(ring.length>8)
  spaceRing(wheel);trackChoice(wheel)
 }
 function openModifier(){
  const menu=fieldcraft.modifiers?.()
  if(!menu)return false
  prepareWheel()
  showModifier(menu,true,false)
  return true
 }
 function armWheel(e){
  if(modifier)return
  if(!choice||locked(choice.dataset.action)||!press)return
  press.arm(e,confirmKey,holdMs,()=>wheel.dataset.filling='')
  wheel.dataset.filling='key'
 }
 function confirmKey(){activate(next=>showRing(wheel,next))}
 function backKey(){
  if(modifier)closeWheel()
  else if(page)showRing(wheel,'',page)
  else closeWheel()
 }
 function prepareWheel(){
   // Don't leave a held movement key, swing, or captured mouse steering
   // the player while the arrow keys and pointer belong to the wheel.
   closeWheel()
   globalThis.garden?.release?.()
   keys={runToggle:keys.runToggle};drag=null
   landingSpeed.close()
   releaseSteering()
   if(document.pointerLockElement)document.exitPointerLock()
   fieldcraft.releaseAxe()
   trail.stopBeam()
 }
 function wheelKey(e){
  // The survey hides the HUD, so its invisible wheel cannot own Tab or
  // consume the next controller poll.
  if(globalThis.godMode?.active)return
  if(e.metaKey||e.ctrlKey||e.altKey)return
  const k=e.code
  if(!keyboardWheel){
   if(k!=='Tab'&&k!=='Backquote'||e.shiftKey||e.repeat||!started||paused||panel||s.trip||s.homing||s.exitHop||
      document.querySelector?.('dialog[open]'))return
   // A just-closed dialog can leave focus on an invisible slider until
   // the next layout. Only visible editors own native Tab traversal.
   if(e.target?.closest?.('input,select,textarea,[contenteditable=true]')?.getClientRects().length)return
   if(k==='Backquote'&&s.walk&&fieldcraft.sawKey?.('next')){e.preventDefault();e.stopImmediatePropagation();return}
   const menu=k==='Backquote'&&s.walk&&fieldcraft.modifiers?.()
   if(k==='Backquote'&&!menu)return
   prepareWheel()
   if(menu)showModifier(menu,true,true)
   else{keyboardWheel=true;layoutWheel(wheel)}
  }else if(globalThis.fixDesk?.talking){
   const key={Enter:'send',NumpadEnter:'send',Escape:'cancel',Backspace:'cancel',Tab:'cancel',KeyT:'edit',KeyN:'new',ArrowUp:'up',ArrowDown:'down'}[k]
   if(key&&(!e.repeat||k.startsWith('Arrow')))fixDesk.talkKey(key)
  }else if(modifier&&k==='Backquote'){
   if(!e.repeat)confirmKey()
  }else if(!modifier&&(k==='Slash'||k==='KeyF')){
   if(!e.repeat)findMenu(false)
  }else if(k.startsWith('Arrow')){
   if(!e.repeat){
    const back=['ArrowLeft','ArrowUp'].includes(k)
    chooseIndex((choice?ring.indexOf(choice):back?0:-1)+(back?-1:1))
    armWheel(e)
   }
  }else if(!e.repeat){
   if(!modifier&&k==='KeyR')quickSetting()
   else if(k==='Tab')closeWheel()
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
 wheel.onpointermove=e=>{if(keyboardWheel&&!globalThis.fixDesk?.talking&&e.pointerType!=='touch')pointAtWheel(e)}
 wheel.onpointerdown=e=>{
  if(keyboardWheel&&e.button===0&&e.target!==$('wheelCancel')&&
     (pointAtWheel(e)||e.target.closest('.hub')))armWheel(e)
 }
 wheel.onpointerleave=()=>press?.clear()
 wheel.onclick=e=>{
  if(!keyboardWheel||globalThis.fixDesk?.talking)return
  if(e.target===$('wheelCancel'))backKey()
  else if(pointAtWheel(e)||e.target.closest('.hub'))confirmKey()
 }
 $('wheelStep').onpointerdown=e=>e.stopPropagation()
 $('wheelStep').onclick=e=>{e.stopPropagation();if(!modifier)findMenu(false)}
 window.addEventListener('keyup',e=>{
  if(e.code==='Backquote'&&modifier&&keyboardWheel&&releaseChoice){
   releaseChoice=false
   if(choice)confirmKey()
   e.preventDefault();e.stopImmediatePropagation()
  }
 },true)
 $('wheelShield').onclick=closeWheel
 // LB held: point with a stick, LT changes the setting, let go to take it.
 function toolWheelPad(btn,pressed,x,y,look,pitch){
  const left=Math.hypot(x,y),right=Math.hypot(look,pitch)
  if(left<.2)strolling=false
  if(right>=.45)toolWheel.aim(look,pitch)
  else if(!strolling&&left>=.45)toolWheel.aim(x,y)
  if(pressed[6])toolWheel.turn(1)
  const empty=pressed[1]
  if(empty||pressed[0]||!btn[4]){
   if(empty)toolWheel.empty()
   else toolWheel.take()
   // The stick that pointed must not swing the view or walk off.
   spent=[!strolling&&left>0,right>0]
  }
  return {x:strolling?x:0,y:strolling?y:0,look:0,pitch:0,lift:0,boost:running,quick:false}
 }
 function quickMenu(now,btn,pressed,x,y,look,pitch){
  if(downAt==null){
   if(pressed[4]||pressed[5]){shoulder=pressed[4]?-1:1;shoulderAt=now}
   if(globalThis.toolWheel?.on==='pad'){
    if(!btn[5])return toolWheelPad(btn,pressed,x,y,look,pitch)
    // Both shoulders are the quick wheel's, also from here.
    toolWheel.close();shoulder=-1
   }
   if(!shoulder)return false
   if(btn[4]&&btn[5]){
    neutral=Math.hypot(x,y)<.36&&Math.hypot(look,pitch)<.36
    downAt=now;shoulder=0
    $('wheelHold').hidden=false
    releaseTrigger()
   }else{
    if(!btn[shoulder<0?4:5]){
     if(!s.walk){if(shoulder<0)fastForward()}
     else if(typeof trail!=='undefined'){
      releaseTrigger();raking=false;shapeTap=utilityTap=false
      trail.cycle(shoulder)
     }
     shoulder=0
    }else if(shoulder<0&&s.walk&&now-shoulderAt>=240&&globalThis.toolWheel?.open('pad')){
     shoulder=0;releaseTrigger();raking=false
     // Legs that were already moving keep moving. The other stick aims.
     strolling=Math.hypot(x,y)>.3
     return toolWheelPad(btn,pressed,x,y,0,0)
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
  if(globalThis.fixDesk?.talking){
   const key=pressed[0]?'send':pressed[1]?'cancel':pressed[2]?'edit':pressed[3]?'new':''
   if(key)fixDesk.talkKey(key)
   else fixDesk.scrollTalk?.((Math.abs(y)>.25?y:Math.abs(pitch)>.25?pitch:0)*12)
   return true
  }
  if(pressed[1]){
   if(page&&!modifier)changeRing('',page)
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
  if(!modifier&&btn[2]&&globalThis.quickFind){
   searchAt??=now;dwelling=holdSource=null;press?.clear()
   const progress=Math.min(1,(now-searchAt)/480)
   wheel.dataset.filling=''
   $('wheelStep').textContent='Search · '+Math.round(progress*100)+'%'
   if(progress>=1)findMenu(true)
   return true
  }
  if(searchAt!=null){searchAt=null;searchHint();neutral=false}
  if(!modifier&&pressed[11]&&quickSetting())return true
  if(pressed[0]&&choice)return activate(changeRing)
  const size=ring.length
  const dpad=[12,15,13,14].findIndex(i=>pressed[i])
  if(amount<.36){neutral=true;aim=-1}
  if(!modifier&&s.walk&&pressed[10]){
   toggleSprint();refreshSettings()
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
  if(modifier&&releaseChoice&&!btn[11]){
   releaseChoice=false
   if(choice)return activate(changeRing)
  }
  if(!modifier&&steady&&choice&&!locked(shortcut||choice.dataset.action)){
   if(dwelling!==choice){dwelling=choice;dwellAt=now}
   const fraction=Math.min(1,(now-dwellAt)/holdMs)
   wheel.style.setProperty('--hold-arc',360*fraction+'deg')
   wheel.dataset.filling='pad'
   if(fraction===1){wheel.dataset.filling='';dwelling=null;return activate(changeRing)}
  }else{dwelling=null;wheel.dataset.filling=''}
  trackChoice(wheel)
  return true
 }
 // What the pad did since the last frame, noticed between slow frames.
 const down=b=>b.pressed||b.value>.52
 let tapped=[],seen=null,axesSeen=[]
 function sense(){
  let game
  try{game=navigator.getGamepads?.()[index]}catch{}
  if(!active||!game||game.connected===false)return false
  let news=false
  const last=seen||prev
  seen=Array.from(game.buttons,down)
  seen.forEach((on,i)=>{if(on&&!last[i])news=tapped[i]=true})
  if(game.axes.slice(0,4).some((v,i)=>Math.abs(v-(axesSeen[i]||0))>.25)){axesSeen=game.axes.slice(0,4);news=true}
  return news
 }
 function poll(now){
  globalThis.fixDesk?.tickTalk?.()
  diving=false
  if(keyboardWheel||paused||panel||globalThis.godMode?.active)divePress=null
  if(globalThis.godMode?.active&&(keyboardWheel||downAt!=null||shoulder))closeWheel()
  if(keyboardWheel){
   if(paused||panel||s.trip||s.homing||s.exitHop||wheel.dataset.mode!==(s.walk?'walk':'ship'))closeWheel()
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
   ps=/dualshock|dualsense|playstation|054c|wireless controller/i.test(game.id)&&!/xbox|045e/i.test(game.id)
   const device=/dualsense|054c.*(0ce6|0df2)/i.test(game.id)?'DualSense':ps?'PlayStation controller':'Controller'
   $('padState').textContent=device+' connected'+(game.mapping==='standard'?'':' · standard layout assumed')
   touchpad=ps&&game.buttons.length>=18
   $('padGuide').textContent=legend(touchpad?$('padGuide').dataset.copy.replace('Touchpad or View opens the full Earth map','The touchpad opens the full Earth map and View opens Travel'):$('padGuide').dataset.copy)
  }
  const btn=Array.from(game.buttons,down)
  // A tap that began and ended between two frames still counts, and so does
  // a second press of a button that was down on the last frame.
  tapped.forEach((on,i)=>{if(on){btn[i]=true;prev[i]=false}})
  tapped=[];seen=null;axesSeen=game.axes.slice(0,4)
  if(typeof giants!=='undefined'&&(!btn[6]||panel||paused))giants.zoom(false,'pad')
  if(!btn[7]||panel||paused||companions.armed)releaseTrigger(!btn[7]&&!panel&&!paused&&!companions.armed)
  globalThis.instruments?.connect(game)
  const edge=i=>btn[i]&&!prev[i]
  const pressed=btn.map((_,i)=>edge(i))
  const changed=btn.some((down,i)=>down!==!!prev[i])
  prev=btn
  // Pad buttons raise no DOM event, so the page's gesture listeners never
  // hear them. Browsers that count a press as a gesture start sound here.
  // The release retries when activation lands just after the first sample.
  if(changed&&typeof wakeAudio==='function')wakeAudio()
  if(keyboardWheel&&!pressed[9])return
  let [x,y]=stick(...game.axes.slice(0,2)),[look,pitch]=stick(...game.axes.slice(2,4),1.58)
  if(spent[0]&&(spent[0]=!!(x||y)))x=y=0
  if(spent[1]&&(spent[1]=!!(look||pitch)))look=pitch=0
  if(s.scoped){look*=1.05;pitch*=1.05}else if(typeof trail!=='undefined'&&trail.rifle){const rate=1.24*(globalThis.marksman?.hip()??1);look*=rate;pitch*=rate}
  const modeKey=s.walk?s.wings&&!s.plunge?'wings':s.swim?'swim':'foot':'ship'
  if(owner!==s||travelMode!==modeKey||s.trip)walkReset()
  owner=s;travelMode=modeKey
  if(!btn[7]||paused||panel||!s.wings||typeof trail==='undefined'||!trail.aerial)raking=false
  if(document.hidden||!document.hasFocus()){if(!globalThis.fixDesk?.talking)walkReset();ready=false;return}
  // Start is independent of helm, cabin, travel, placement and wheel
  // controls. A held stick must not prevent pausing or commit a choice.
  if(pressed[9]&&canToggleMenu()){
   mode(true)
   toggleMenu()
   ui=held='';ready=false
   return
  }
  // Entering from a wheel or regaining focus normally waits for a
  // fully neutral pad. A drifting stick must not block a fresh zoom or
  // exit press. Carried triggers still need a release before rearming.
  if(!ready&&!paused&&globalThis.godMode?.active&&
     (pressed[1]||pressed[6]||pressed[7]))ready=true
  if(!ready){
   if(!btn.some(Boolean)&&!x&&!y&&!look&&!pitch)ready=true
   return
  }
  if(!active){
   if(!pressed.some(Boolean)&&!x&&!y&&!look&&!pitch)return
   mode(true)
  }
  // The on-screen keyboard owns its buttons over every menu, even
  // when that menu has a dedicated controller layout.
  if(typeof padText!=='undefined'&&padText.move(now,pressed,btn,x,y,pitch))return
  if(globalThis.cinema?.active)return cinema.pad(pressed)
  if(globalThis.fieldGuide?.active)return fieldGuide.pad(game)
  if(globalThis.gear?.active)return globalThis.gear.pad(game,legend)
  if(bothSticks(now,btn,pressed))return
  if(paused&&pressed[2]&&document.activeElement?.dataset?.saveId){
   globalThis.worlds?.askDelete(document.activeElement.dataset.saveId);return
  }
  if(paused||panel||pressed[9]||globalThis.godMode?.active||globalThis.fieldItems?.busy||btn[4]||btn[5])triangle=buildTap=null
  // The menu names this shortcut on its God mode button, so it works there.
  if(paused&&btn[10]&&btn[11]&&(pressed[10]||pressed[11])&&$('menu').open&&$('godButton').checkVisibility?.()&&document.activeElement?.closest?.('#menu')){
   ready=false;$('godButton').click();return
  }
  if(typeof itemDial!=='undefined'&&itemDial.input(pressed,x,y,look,pitch,now,btn)){ui='';return}
  if(!paused&&globalThis.godMode?.active){godMode.pad(pressed,btn,x,y,step,look,pitch);return}
  if(!paused&&globalThis.questFilm?.active){questFilm.pad(pressed);return}
  if(!paused&&typeof earthChart!=='undefined'&&earthChart.travelling){
   if(pressed[0]||pressed[1]){ready=false;$(pressed[0]?'geoSkip':'geoStop').click()}
   return
  }
  if(globalThis.quickFind?.move(now,pressed,btn,x,y))return
  if(paused||panel||pressed[9]){carryPress=airButton=null;closeWheel()}
  // Several tools replace the pause dialog with their own modal. Route
  // input to the visible surface, never to the menu underneath it.
  const modalQuery='dialog[open]:not(#menu):not(#ranger)'
  const modal=paused&&!document.activeElement?.closest?.('#menu')&&
    (document.activeElement?.closest?.(modalQuery)||document.querySelector?.(modalQuery))
  if(modal?.id==='fixDesk'&&pressed[2]&&globalThis.fixDesk.composing){fixDesk.listen();return}
  if(modal?.id==='toonMaker'&&toonMaker.pad(pressed,look))return
  if(modal){navigate(now,pressed,btn,x,y,pitch,modal);return}
  const prompt=paused&&$('worldPrompt')
  if(prompt?.hidden===false&&$('worldFiles')?.hidden===false){
   navigate(now,pressed,btn,x,y,pitch,prompt);return
  }
  if(pressed[9]&&paused&&$('ranger')?.open){$('later').click();return}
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
  if(globalThis.effectStudio?.active)return effectStudio.pad(pressed,btn,x,y,look,pitch)
  if(s.walk&&!s.rover&&btn[7]&&globalThis.cargo){
   // Keep the usual place/workbench trigger for building and held field items.
   if(pressed[7]&&(cargo.carrying||btn[11])&&cargo.canThrow){cargo.throw();return}
   if(cargo.carrying)pressed[7]=btn[7]=false
  }
  if(s.walk&&!s.rover&&pressed[2]&&globalThis.cargo?.grab?.())return
  if(pressed[3]&&!paused&&!s.rover&&(globalThis.plumbing?.use?.()||globalThis.marketTrip?.use?.()))return
  if(pressed[3]&&globalThis.fieldItems?.take?.())return
  if(globalThis.fieldItems?.busy){
   const key=pressed[1]?'Escape':pressed[12]?'ArrowUp':pressed[13]?'ArrowDown':pressed[14]?'ArrowLeft':pressed[15]?'ArrowRight':pressed[0]||pressed[7]?'Enter':''
   if(key)fieldItems.controls(key)
   return
  }
  const placing=s.walk&&s.body===(globalThis.groundId||0)&&typeof fieldcraft!=='undefined'&&fieldcraft.placing
  if(!placing||downAt!=null||btn[4]&&btn[5])carryPress=null
  const canRun=!placing&&downAt==null&&!(btn[4]&&btn[5])&&!s.trip&&!s.homing&&
     !(s.walk&&typeof fieldcraft!=='undefined'&&fieldcraft.joining)
  // Release a short click to toggle boost. A long press never latches it.
  if(canRun&&s.walk&&(s.wings||canPlunge(s))&&!s.riding&&!s.swim&&!s.rover&&!btn[4]&&!btn[5]){
   // A jump is short, so its slam starts sooner than one from flight.
   const hold=s.wings&&!s.plunge?500:180
   if(pressed[10])divePress=now
   if(divePress!=null){
    if(!btn[10]){
     if(now-divePress<hold)toggleRun()
     divePress=null
    }else diving=now-divePress>=hold
   }
  }else{
   divePress=null
   if(canRun&&pressed[10])toggleRun()
  }
  if(pressed[8]){openPanel(s.body===0?'reserves':'atlas');return}
  // Keep the calendar available even during transfers where the main
  // wheel is locked. A lone arrow still controls the camera or landing.
  if(!s.walk&&!btn[4]&&btn[5]&&downAt==null&&(pressed[14]||pressed[15])&&
     globalThis.playControls?.clockStep?.(pressed[15]?1:-1))return
  if(s.trip||s.exitHop)return
  if(s.skydive){
   if(pressed[0])leap()
   if(pressed[14])handlers.KeyV()
   return {x,y,look,pitch,lift:0,boost:false,quick:false}
  }
  if(!s.walk&&!globalThis.shipCabin?.active&&btn[4]&&!btn[5]&&pressed[3]&&typeof canSkydive==='function'&&(canSkydive(s)||globalThis.dropPod?.label(s))){
   shoulder=0;surfaceMode();walkReset();ready=false;return
  }
  if(downAt==null&&s.riding&&pressed[3]){companions.dismount();walkReset();ready=false;return}
  // The two shoulders belong to the belt, including while aiming or
  // carrying. Only an overlapping pair can enter the wheel.
  if(downAt==null&&s.walk&&!s.riding&&!s.rover&&pressed[11]&&!btn[4]&&!btn[5]&&!btn[2]&&!btn[6]){
   const menu=!fieldcraft.sawActive&&fieldcraft.modifiers?.()
   if(menu){closeWheel();showModifier(menu,false,true)}
  }
  const menu=quickMenu(now,btn,pressed,x,y,look,pitch)
  if(menu){
   utilityTap=shapeTap=false
   if(rotating){rotating=false;fieldcraft.padRotate(0,0,0)}
   return menu===true?undefined:menu
  }
  if(globalThis.games?.penned){
   if(games.pad(pressed,btn))return {x:0,y:0,look:0,pitch:0,lift:0,boost:false,quick:false}
   if(pressed[0])leap()
   if(pressed[6]&&trail.rifle)giants.zoom(true,'pad')
   if(pressed[7])trail.press('pad')
   return {x,y,look,pitch,lift:0,boost:running,quick:false}
  }
  if(globalThis.shipCabin?.active){
   if(pressed[3]){shipCabin.toggle();ready=false;return}
   if(pressed[0])shipCabin.hover()
   if(pressed[1])shipCabin.coast()
   if(pressed[2])globalThis.fieldPhone?.toggle()
   if(pressed[14])shipCabin.switchView()
   if(pressed[15])tripGuide.press()
   if(pressed[11])shipCabin.center()
   return {x,y,look,pitch,lift:0,boost:btn[5]}
  }
  // On a trip the ship needs nobody at the helm.
  if(!s.walk&&globalThis.shipTrips?.active){
   if(pressed[3]&&!btn[4]){shipCabin.toggle();ready=false;return}
   if(pressed[15]){tripGuide.press();return}
  }
  const onFoot=s.walk&&!s.rover&&!s.riding&&(s.body||0)===(globalThis.groundId||0)
  // In placement LT is shape on tap, rotation or snap on a chord.
  const rotate=placing&&btn[6]
  if(!placing)shapeTap=false
  else if(pressed[6])shapeTap=true
  if(rotating&&!rotate){rotating=false;fieldcraft.padRotate(0,0,0)}
  if(rotate&&(look||pitch||rotating)&&fieldcraft.padRotate?.(look,pitch,step)){
   rotating=true;shapeTap=false;look=pitch=0
  }
  if(placing){
   pressed[6]=shapeTap&&!btn[6]
   if(!btn[6]||pressed.some((v,i)=>v&&i!==6))shapeTap=false
  }
  // Square/X still performs the usual action on a tap. A chord cannot
  // also open Crafting, undo a stroke or cycle the belt on release.
  // Pinned controls remain visible in a vehicle and aboard ship.
  // Defer the single-button action until a chord is ruled out.
  const canUse=onFoot&&!placing||!!globalThis.playControls?.active
  const utility=canUse&&btn[2]
  if(!canUse)utilityTap=false
  else{
   if(pressed[2])utilityTap=true
   if(btn[2]&&(btn[10]||pressed.some((v,i)=>v&&i!==2)))utilityTap=false
   pressed[2]=!btn[2]&&utilityTap||btn[10]&&pressed[2]
   if(!btn[2])utilityTap=false
  }
  if(utility&&pressed[11]&&globalThis.fieldCheck?.unwrap?.())return
  if(utility&&globalThis.playControls?.active){
   const i=[12,13,14,15].find(n=>pressed[n])
   if(i!=null){
    pressed.fill(false,12,16)
    playControls.command(['quick','close','prev','next'][i-12])
   }
  }
  // Through the sight, the D-pad steps the zoom.
  if(s.scoped&&!utility&&(pressed[12]||pressed[13])&&typeof giants!=='undefined'){
   giants.power?.(pressed[12]?1:-1);pressed[12]=pressed[13]=false
  }
  if(utility&&(pressed[12]||pressed[13])&&typeof waterLab!=='undefined'&&waterLab.active){
   if(pressed[13])waterLab.exit()
   else waterLab.drop()
   pressed[12]=pressed[13]=false
  }
  if(utility&&globalThis.fieldStation?.yard&&pressed[13]){
   globalThis.fieldStation.resetOne();pressed[13]=false
  }
  if(utility&&(globalThis.fieldStation?.tool||globalThis.fieldStation?.yard)&&pressed[14]){
   globalThis.fieldStation.cycle();pressed[14]=false
  }
  if(btn[2]&&(utility||s.riding||s.rover&&!s.rover.leveler)&&pressed[14]&&globalThis.waymarks){waymarks.mark();pressed[14]=false}
  if(utility&&globalThis.fieldSession&&pressed[15]){
   globalThis.fieldStation.release();pressed[15]=false
  }
  if(globalThis.garden?.walking){
   const dial=btn[6]
   garden.groundPad(pressed,dial,look,pitch,step)
   if(dial)look=pitch=0
   return {x,y,look,pitch,lift:s.wings&&!dial?+btn[0]-btn[1]:0,boost:running,quick:false}
  }
  // Walking somewhere by yourself: the same button ends it.
  if(onFoot&&pressed[15]&&globalThis.journeys?.active()){journeys.stop(s);return}
  if(onFoot&&!placing&&trail.pocket){
   // B still descends in the air, where the belt puts the phone away.
   const hit=pressed.slice(),air=s.wings||s.swim
   if(air)hit[1]=false
   if(pocketPhone.button(hit))return {x,y,look,pitch,lift:air?+btn[0]-btn[1]:0,boost:running,quick:false}
  }
  if(onFoot&&!placing&&!btn[2]&&!btn[4]&&!btn[5]&&trail.beaming&&globalThis.lodestone?.button(pressed,btn))
   return {x,y,look,pitch,lift:s.wings||s.swim?+btn[0]-btn[1]:0,boost:running,quick:false}
  if(globalThis.mounts?.active){
   if(mounts.driving){
    // At the reins of something big: the stick walks it, the triggers strike.
    if(pressed[3]){mounts.off();walkReset();ready=false;return}
    for(const [i,kind] of [[7,'hammer'],[6,'sweep'],[0,'stomp'],[5,'both']])if(pressed[i]&&!(i===5&&btn[4])&&!(i===0&&mounts.flies))mounts.strike(kind)
    if(pressed[1]&&!mounts.flies)mounts.key('KeyR')
    if(pressed[14])handlers.KeyV()
    return {x,y,look,pitch,lift:mounts.flies?+btn[0]-btn[1]:0,boost:running,quick:false}
   }
   if(pressed[3]||pressed[0]){mounts.off(!pressed[3]);walkReset();ready=false;return}
   if(pressed[7])mounts.next()
   if(pressed[14])handlers.KeyV()
   return {x,y,look,pitch,lift:0,boost:false,quick:false}
  }
  if(onFoot&&typeof fieldcraft!=='undefined'){
   const target=placing?fieldcraft.placementItem||fieldcraft:globalThis.fieldItems?.heldItem||
    (fieldcraft.binding&&fieldcraft.bindPending?'bind':null)
   const flying=buildFlight(now,btn,pressed,target,x,y,look,pitch)
   if(flying)return flying
  }else buildTap=null
  if(s.walk&&pressed[0]&&globalThis.fieldStation?.press?.())return
  if(s.walk&&(pressed[0]||pressed[7])&&globalThis.fieldItems?.primary?.())return
  if(pressed[3]&&typeof buggy!=='undefined'&&buggy.board?.()){walkReset();ready=false;return}
  if(pressed[15]&&globalThis.tripGuide&&(s.rover||s.riding)&&!btn[6]){tripGuide.press();return}
  if(s.rover){
   if(s.rover.sub&&pressed[12])submarine.flood()
   if(s.rover.sub&&pressed[13])submarine.lamps()
   if(s.rover.leveler)buggy.levelPad(btn,pressed,step)
   else if(s.rover.tractor&&pressed[13])buggy.plow()
   if(pressed[3]){buggy.toggle();walkReset();ready=false;return}
   if(pressed[14])handlers.KeyV()
   const drive=(game.buttons[7]?.value||0)-(game.buttons[6]?.value||0)
   return {x,y:drive?-drive:y,look,pitch,lift:s.rover.sub?+btn[0]-btn[1]:0,handbrake:btn[0],boost:running}
  }
  if(s.riding){
   if(pressed[0])leap()
   if(pressed[7]&&!x&&!y)companions.frontView()
   if(pressed[14])handlers.KeyV()
   return {x,y,look,pitch,lift:s.wings||s.swim?+btn[0]-btn[1]:0,boost:running,quick:false}
  }
  if(typeof landingSpeed!=='undefined'&&landingSpeed.padInput(pressed))return
  if(s.walk){
   const kit=typeof fieldcraft==='undefined'?null:fieldcraft
   if(s.body===(globalThis.groundId||0)&&kit){
    // Tool buttons consume their own action, never the movement stick.
    // Dropping even one poll brakes the player during repeated nudges.
    // Keep climbing if the flight button was already held on pickup.
    const heldLift=(s.wings||s.swim)&&!pressed[0]&&!pressed[1]?+btn[0]-btn[1]:0
    const motion={x,y,look,pitch,lift:heldLift,boost:running,quick:false}
    const copyKey=kit.moveGroupSize?kit.canCopyOne&&!utility?'copyOne':'copyAll':kit.canStack?'ArrowUp':'KeyC'
    // Tap Up for one log. Keep holding for the whole group. Any other
    // button means the single copy is already in use.
    if(copyHold&&(!btn[12]||!placing||pressed.some(Boolean)))copyHold=null
    if(copyHold&&now-copyHold.at>=400){copyHold=null;kit.beamKey('copyAll');return motion}
    if(!placing&&kit.sawActive&&(pressed[11]||pressed[14]||pressed[15])&&!btn[6]&&!btn[2]){
     kit.sawKey(pressed[11]?'next':pressed[14]?'less':'more')
     return motion
    }
    // A fresh press while nudging owns this pickup only. Defer
    // Place until release so holding again can change the view.
    const nudging=placing&&kit.placementItem?.nudge?kit.placementItem:null
    if(triangle&&(triangle.item!==nudging||!!placing!==!!triangle.item||
       pressed.some((v,i)=>v&&i!==3)))triangle=null
    if(pressed[3]&&!utility&&!btn[6]&&(nudging||!placing&&kit.canNudge))triangle={at:now,item:nudging}
    if(triangle){
     const hold=now-triangle.at>=330
     if(hold||!btn[3]){
      triangle=null
      if(!nudging)kit.padMove(hold)
      else if(hold)kit.switchCamera()
      else kit.padBuild('place')
     }
     return motion
    }
    if(!placing||!(s.wings||s.swim))airButton=null
    // Hold the trigger that set a piece on top of another to go on building
    // upwards. Turning the view or any other button ends it.
    if(rise&&(placing||!btn[7]||look||pitch||pressed.some(Boolean))){rise=null;kit.stopBuildUp?.()}
    if(rise){
     if(now>=rise.at){
      rise.at=now+340
      if(!kit.buildUp())rise=null
     }
     return motion
    }
    // Holding the D-pad runs through the brush sizes. Aim, movement and a
    // cut in progress carry on meanwhile.
    if(sizeHold&&(placing||!btn[sizeHold.button]||pressed.some(Boolean)))sizeHold=null
    if(sizeHold&&now>=sizeHold.at){
     sizeHold.at=now+88
     if(!trail.resizeShovel?.(sizeHold.button===12?1:-1))sizeHold=null
    }
    if(placing){
     if(btn[2]&&(pressed[14]||pressed[15])&&kit.cycleSnap?.(pressed[14]?-1:1))return motion
     if(rotate&&pressed[10]){
      carryPress=null;toggleRun();motion.boost=running;return motion
     }
     if(rotate&&pressed[11]&&kit.wallMove){kit.padBuild('face');return motion}
     if(rotate&&kit.adjusting&&kit.canDrive&&(btn[12]||btn[13])){
      if(pressed[12]||pressed[13])kit.chooseDriven(pressed[12]?'ArrowUp':'ArrowDown',true)
      return motion
     }
     if(rotate&&(btn[14]||btn[15])){
      if(pressed[14]||pressed[15])kit.padBuild(pressed[14]?'previous':'snap')
      return motion
     }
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
     // B still cancels on tap and descends on hold. A was disambiguated
     // before the item and construction handlers.
     if(s.wings||s.swim){
      if(pressed[1])airButton={at:now}
      if(airButton){
       const short=now-airButton.at<210
       if(!btn[1]){
        airButton=null
        if(short){kit.padBuild('cancel');return motion}
       }else if(!pressed[7]&&!pressed[3]){
        motion.lift=short?0:-1
        return motion
       }
      }
     }
     if(kit.stacking&&btn[12]&&pressed[7]){kit.padBuild('place');rise=kit.canBuildUp?{at:now+480}:null;return motion}
     if(!kit.postLocked&&!kit.adjusting&&(btn[12]||btn[13])&&(kit.wallMove||kit.stackable)){
      if(rotate&&pressed[13]&&kit.wallMove){kit.padBuild('height')}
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
     if(k===1&&btn[6])return motion // L2 + Triangle is a lift, never an instant drop.
     if(k>=0){
      kit.padBuild(['cancel','place','place','join','turn','shape','adjust'][k])
      if(k===2)rise=kit.canBuildUp?{at:now+480}:null
     }
     else if(s.swim)motion.lift=+btn[0]-btn[1]
     return motion
    }else if(pressed[6]&&kit.moveGroupSize&&!(typeof trail!=='undefined'&&trail.rifle)){
     if(utility&&trail.axe)kit.beamKey('Slash')
     else kit.padMove()
     return motion
    }else if(pressed[15]&&typeof trail!=='undefined'&&trail.beamMode==='Trench'){
     forge.trench.choose();return motion
    }else if(pressed[15]&&typeof trail!=='undefined'&&trail.spadeMode==='Level'){
     forge.grade.choose();return motion
    }else if(pressed[0]&&kit.beamKey?.('Enter'))return motion
    else if(pressed[12]&&!kit.binding&&!kit.removing&&!kit.joining&&!trail.aerial&&companions.inspectAim?.()?.select){
     companions.arm(true)
     companions.pointer({button:0,pointerType:'gamepad',clientX:innerWidth/2,clientY:innerHeight/2,preventDefault(){}})
     companions.arm(false);return motion
    }else if(pressed[12]&&globalThis.mounts?.ask?.()){return motion
    }else if((pressed[12]||pressed[13])&&typeof trail!=='undefined'&&trail.resizeShovel?.(pressed[12]?1:-1)){
     sizeHold={button:pressed[12]?12:13,at:now+330}
     return motion
    }else if(pressed[3]){
     // A move request is independent of the tool in hand. It never
     // summons the ship or accidentally activates the current tool.
     const nudge=utility
     if(kit.padMove?.(nudge))return motion
     if(nudge){notify('Aim at placed wood to nudge');return motion}
     const gate=$('zooGate')
     if(gate?.hidden===false&&gate.dataset?.civic==='1'){gate.click();return motion}
     if(companions.quickRide?.())return motion
     if(facingShip(s)){surfaceMode();walkReset();ready=false;return}
     if(typeof trail!=='undefined'&&trail.key('KeyF'))return
     for(const id of ['keepHint','zooGate']){
      const b=$(id)
      if(b?.hidden===false&&b.onclick){b.click();return}
     }
     if(globalThis.mounts?.press())return
     notify('Aim at something to pick it up');return
    }else if(kit.removing&&pressed[2]){
     forge.undo(trail.beamMode&&trail.beamMode!=='Clear'?'beam':'remove');return
    }else if(kit.binding){
     if(pressed[0]&&!kit.bindPending){leap();return motion}
     if(pressed[1]||pressed[2]||pressed[7]||pressed[0]||pressed[13]||pressed[12]){
      kit.bindAction(pressed[13]?'mode':pressed[12]?'ends':pressed[1]?'done':pressed[2]?'back':pressed[0]?'join':undefined);return motion
     }
    }else if(pressed[10]&&!btn[2]&&kit.target?.wood&&!kit.target.wood.group&&kit.beamKey?.('KeyG'))return
    else if(pressed[6]&&!(typeof trail!=='undefined'&&trail.rifle)&&kit.target?.wood?.group&&kit.beamKey?.('Slash'))return motion
    else if(pressed[13]&&(kit.target?.wood?.group||kit.canOpenWall)){kit.padBuild('house');return motion}
    else if(pressed[12]&&kit.beamKey?.(copyKey)){
     if(copyKey==='copyOne'){copyHold={at:now};stepKey=-1}
     if(pressed[7]&&kit.stacking&&kit.placing){kit.padBuild('place');rise=kit.canBuildUp?{at:now+480}:null}
     return motion
    }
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
   if(s.body!==(globalThis.groundId||0)&&pressed[3]&&facingShip(s)){surfaceMode();walkReset();ready=false;return}
   if(pressed[0]&&!companions.armed)leap()
   // Back lets go of what is in the hand. In the air B still descends, so
   // only a tap counts there.
   if(pressed[1]&&!btn[2]&&inHand()){
    if(!(s.wings||s.swim)){if(dropHeld())return}
    else dropPress=now
   }
   if(dropPress!=null&&!btn[1]){
    const tap=now-dropPress<210;dropPress=null
    if(tap&&dropHeld())return
   }
   if(pressed[1]&&!btn[2]&&!companions.armed&&crouch()&&s.ducking)running=false
   if(s.body===(globalThis.groundId||0)){
    if(typeof fieldcraft!=='undefined'&&!companions.armed){
     // LT changes the tool, never the stick state. End a continuous
     // stroke before switching so held RT can't turn a dig into a fill.
     const motion={x,y,look,pitch,lift:s.wings||s.swim?+btn[0]-btn[1]:0,boost:running,quick:false}
     if(pressed[6]&&typeof trail!=='undefined'){
      if(trail.spawnEgg){fieldGuide.open('animals');return}
      if(trail.rifle){giants.zoom(true,'pad');if(pressed[7])trail.press('pad');return motion}
      if(trail.axe){trail.key('Slash');return motion}
      if(trail.handTorch){trail.select(3);return motion}
      if(trail.torchTool){trail.select(7);return motion}
      if(trail.removing){trail.select(8);return motion}
      if(trail.spadeMode){raking=false;trail.select(8);return motion}
     }
     if(pressed[7]&&typeof trail!=='undefined'&&trail.removing){trail.press('pad');return motion}
     if(s.wings&&typeof trail!=='undefined'&&trail.aerial){
      if(pressed[7]&&trail.spadeMode==='Level'&&forge.grade.picking){raking=false;trail.action();return motion}
      if(pressed[7])raking=true
      if(raking&&btn[7])trail.action()
     }else if(pressed[7]&&((typeof trail!=='undefined'&&trail.press('pad'))||fieldcraft.holdAxe('pad')))return motion
     // X + B, so B alone can crouch.
     if(pressed[1]&&btn[2]&&!s.wings&&!s.swim){fieldcraft.key('KeyT');return motion}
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
   if(pressed[13]){handlers.FlyHome();ready=false;return}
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
 // Down starts a new reading row, even from a wide tile or the last column.
 function adjacent(choices,current,dir,delta){
  const horizontal=dir==='left'||dir==='right'
  const a=current.getBoundingClientRect()
  const cx=a.left+a.width/2,cy=a.top+a.height/2
  if(dir==='down'){
   const boxes=choices.map(choice=>({choice,...rect(choice)}))
   function rect(choice){
    const {left,top,height}=choice.getBoundingClientRect()
    return {left,top,mid:top+height/2}
   }
   const below=boxes.filter(b=>b.top>=a.top+a.height-2&&b.mid>cy)
   const pool=below.length?below:boxes
   const first=pool.reduce((p,q)=>p.top<=q.top?p:q)
   return pool.filter(b=>b.top<first.mid&&b.mid>first.top)
    .reduce((p,q)=>p.left<=q.left?p:q,first).choice
  }
  let best=null,score=Infinity
  for(const choice of choices){
   if(choice===current)continue
   const b=choice.getBoundingClientRect(),dx=b.left+b.width/2-cx,dy=b.top+b.height/2-cy
   const forward=delta*(horizontal?dx:dy)
   const half=(horizontal?a.width+b.width:a.height+b.height)*.5
   if(forward<Math.max(4,half*.7))continue
   const offset=Math.abs(horizontal?dy:dx)
   const gap=Math.max(0,offset-.5*(horizontal?a.height+b.height:a.width+b.width))
   if(horizontal&&gap>2)continue
   const cost=Math.max(0,forward-half)+gap*3+offset*.24
   if(cost<score){best=choice;score=cost}
  }
  return best||choices[(choices.indexOf(current)+delta+choices.length)%choices.length]
 }
 function scrollMenu(dialog,current,distance){
  // Long inventories, maps and guides can have their own scroll panel.
  let e=current.parentElement
  while(e&&e!==dialog){
   if(e.scrollHeight>e.clientHeight+1&&/auto|scroll/.test(getComputedStyle(e).overflowY))break
   e=e.parentElement
  }
  const target=e||dialog
  target.scrollTop+=distance
 }
 function menuHint(current){
  const tip=$('menuPadHelp')
  if(!tip||!paused)return
  const action=current.role==='tab'?'← → Section':current.type==='range'||current.tagName==='SELECT'||current.type==='number'?'← → Adjust':
   ['text','search','textarea'].includes(current.type)?'A Type':'A Select'
  const jump=current.closest?.('#optionsPage')?'LT / RT Next section':'LB / RB Step'
  const text=legend(action+'   ·   '+jump+'   ·   B Back')
  if(tip.textContent!==text)tip.textContent=text
 }
 function navigate(now,pressed,btn,x,y,scroll,modal){
  const quest=paused&&$('ranger')?.open
  const dialog=modal||(quest?$('ranger'):paused?$('menu'):$('drawer'))
  const which=modal?.id||(quest?'ranger':paused?'pause':panel)
  if(pressed[1]||modal&&pressed[9]){
   if(modal){
    const id={worldPrompt:'worldCancel',trailBag:'shutBag',skyPanel:'cancelSky',earthStudio:'quitStudio',siegeHall:'leaveKeep',inspector:'closeAdmin'}[modal.id]
    if(modal.id==='earthStudio'&&!$('studioReview').hidden)$('closeReview').click()
    else if(id)$(id).click()
    else if(modal.requestClose)modal.requestClose()
    else modal.close()
    ui='';return
   }
   if(!quest&&paused&&typeof playMenu!=='undefined'&&playMenu.back())return
   quest?$('later').click():paused?menu(false):openPanel('');ui='';return}
  // Avoid a full layout scan of hundreds of guide entries on idle frames.
  const focused=document.activeElement
  if(ui===which&&!scroll&&!x&&!y&&!pressed.some(Boolean)&&!btn[12]&&!btn[13]&&!btn[14]&&!btn[15]&&
     dialog.contains?.(focused)&&!focused.disabled&&focused.checkVisibility?.()){
   held='';menuHint(focused);return
  }
  // Chromium can give descendants of a collapsed <details> a box,
  // even though focus() is ignored. A trapped selection would prevent
  // both the D-pad and shoulders from reaching the next section.
  const choices=Array.from(dialog.querySelectorAll('button:not(:disabled), input:not(:disabled):not([type=hidden]), select:not(:disabled), summary, [role=button][tabindex], a[href], textarea:not(:disabled)')).filter(e=>{
   // Settings: only the open section's tab takes the focus, left and right turn to the others.
   if(e.id==='menuBack'||e.role==='tab'&&e.ariaSelected==='false'||e.closest?.('[inert],[hidden]')||e.checkVisibility?.()===false)return false
   const parent=e.closest?.('details:not([open])')
   if(parent&&parent.querySelector('summary')!==e)return false
   return !!e.getClientRects().length
  })
  if(!choices.length)return
  const home=paused&&!quest&&!modal&&choices.includes($('settingsButton'))
  let current=document.activeElement
  const focus=e=>{
   e.focus({preventScroll:true})
   const label=e.closest?.('.setRow')
   const anchor=label&&label.offsetHeight<dialog.clientHeight*.6?label:e
   anchor.scrollIntoView({block:'nearest',inline:'nearest'})
   menuHint(e)
  }
  if(current&&choices.includes(current)&&current.closest?.('#menu .menuPage'))ui=which
  if((which==='worldPrompt'||which==='fixDesk'||current?.classList?.contains('foundControl'))&&choices.includes(current))ui=which
  if(ui!==which||!choices.includes(current)){
   current=dialog.id==='trailBag'&&dialog.dataset.crafting==='yes'?dialog.querySelector('#craftAreas [aria-pressed=true]'):quest?$('takeJob'):home?$('settingsButton'):paused?choices[0]:choices.find(e=>e.dataset?.route===panel)||choices.find(e=>e.id!=='close')||choices[0]
   if(!choices.includes(current))current=choices[0]
   focus(current);ui=which;held=''
  }
  menuHint(current)
  if((pressed[6]||pressed[7])&&current.closest?.('#optionsPage')){
   focus(settingsPage.turn(pressed[7]?1:-1));return
  }
  // Linear fallback for irregular grids and controls surrounded by
  // larger tiles. Any enabled control is reachable in DOM order.
  if(pressed[4]||pressed[5]){
   const step=pressed[4]?-1:1
   focus(choices[(choices.indexOf(current)+step+choices.length)%choices.length])
   return
  }
  if(scroll)scrollMenu(dialog,current,scroll*21)
  const dir=btn[12]||y<-.57?'up':btn[13]||y>.57?'down':btn[14]||x<-.57?'left':btn[15]||x>.57?'right':''
  if(!dir)held=''
  if(dir&&(held!==dir||now>=repeatAt)){
   repeatAt=now+(held===dir?142:365);held=dir
   const delta=dir==='left'||dir==='up'?-1:1
   if(dir==='up'||dir==='down'){
    const next=adjacent(choices,current,dir,delta)
    // Up from the first row of Settings leads to its own tab, wherever the row's control stands.
    focus(dir==='up'&&current.closest?.('.setPanel')&&!next.closest?.('.setPanel')?settingsPage.tab:next)
    return
   }
   if(current.role==='tab'){focus(settingsPage.turn(delta));return}
   if((current.type==='range'||current.type==='number')&&!current.readOnly){
    const step=current.id==='scaleStudio'?100:Number(current.step)||1
    current.value=Number(current.value)+step*delta
    current.dispatchEvent(new Event('input',{bubbles:true}))
    current.dispatchEvent(new Event('change',{bubbles:true}));return
   }
   if(current.tagName==='SELECT'){
    const options=Array.from(current.options).filter(o=>!o.disabled&&!o.hidden&&!o.parentElement?.disabled)
    if(!options.length)return
    current.selectedIndex=options[(options.indexOf(current.selectedOptions[0])+delta+options.length)%options.length].index
    current.dispatchEvent(new Event('input',{bubbles:true}))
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
   focus(adjacent(choices,current,dir,delta))
  }else if(pressed[0]||pressed[11]&&current.matches?.('[role=switch],#optionsPage [aria-pressed],#labCards [aria-pressed],#christmas,#worldRoads,#kitGrid button[aria-pressed]')){
   if(current.type==='range'||current.type==='number')return
   if(current.tagName==='SELECT'){
    held='';navigate(now,[],{15:true},0,0,0,modal);held='';return
   }
   if(typeof padText!=='undefined'&&!current.readOnly&&['text','search','textarea','url','email','tel','password'].includes(current.type)){
    padText.open(current);return
   }
   if(current.id==='petName')focus($('petSave'))
   else current.click()
  }
 }
 function mixInput(c,v){
  if(s.walk){
   // The keyboard's ordinary run. Only a held Shift asks for the sprint, and
   // with the sprint off it still goes a little faster than that run.
   if(v?.boost||keys.runToggle)c.jog=false
   c.superSprint=run==='super'&&!c.jog
   c.runBoost=run===2&&!c.jog?2:1
   if(!run&&!c.jog&&(keys.ShiftLeft||keys.ShiftRight)&&globalThis.footPace?.running&&footPace.afoot())c.quick=true
   if((s.wings||canPlunge(s))&&!s.riding&&(v&&diving||(keys.KeyC||keys.KeyX)&&(keys.ShiftLeft||keys.ShiftRight)))c.fastDive=true
   c.flySprint=flySprint
   c.flightBoost=flightBoost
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
  if(s.walk){if(s.wings||s.swim||s.rover?.sub)c.lift=cap((c.lift||0)+v.lift);c.look=cap(c.look+v.look);c.vertical=cap(c.vertical+v.pitch)}
  else{c.turn=cap(c.turn+v.look);c.pitch=cap(c.pitch+v.pitch);c.lift=cap(c.lift+v.lift)}
 }
 function display(){
  if(!active)return
  const exit=$('exit').querySelector('kbd')
  const boardNow=s.walk&&facingShip(s)&&!(typeof fieldcraft!=='undefined'&&fieldcraft.canMove)
  const prompt=legend(!s.walk&&!s.landed?'LB + Y':s.walk&&!s.riding&&!s.rover&&!boardNow?'LB + RB ↓':'Y')
  if(exit&&exit.textContent!==prompt)exit.textContent=prompt
  const desc=globalThis.journeys?.active()?'→  Stop    L  Take over    Y  '+(s.rover?'Exit':s.riding?'Dismount':'Use'):s.rover?.sub?'RT Drive   A Rise   B Dive   Y Exit':s.rover?.ski?(s.rover.beached?'RT Push   LT Back   Y Exit':'RT Drive   A Carve   Y Exit'):s.rover?.leveler?'RT  Drive    LT  Brake    X  '+(s.rover.plow?'Raise blade':'Lower blade')+'    ↑ ↓  Height    Y  Exit':s.rover?.tractor?'RT  Drive    LT  Brake    ↓  '+(s.rover.plow?'Raise plow':'Lower plow')+'    Y  Exit':s.rover?.roadster?'L  Drive    R  Jets    A  Drift    Y  Exit':s.rover?'RT  Drive    LT  Brake    A  Drift    ←  Camera    →  Take me to    Y  Exit':s.riding?s.riding.air?'A Rise   B Descend   RT Front   Y Dismount':'Y  Dismount    ←  Camera    →  Take me to    RT  Front':globalThis.mounts?.active?'Y  Get off    A  Jump off    ←  Camera'+(mounts.more?'    RT  Next spot':''):boardNow?'Y  Board ship':
   s.walk&&typeof fieldcraft!=='undefined'&&fieldcraft.canMove?'Y  Move':''
  if(desc!==lastHint){$('padHints').textContent=legend(desc);lastHint=desc}
  $('padHints').hidden=!desc||paused||!!panel||!$('padWheel').hidden||boardNow

 }
 $('pilot')?.append?.($('padHints'))
 window.addEventListener('pointerdown',()=>mode(false),true)
 window.addEventListener('keydown',e=>{
  mode(false)
  if(!e.defaultPrevented&&!e.altKey&&!e.metaKey&&!e.ctrlKey&&(paused||panel)){
   const current=document.activeElement
   const host=current?.closest?.('#menu,#drawer')
   const direction={ArrowUp:12,ArrowDown:13,ArrowLeft:14,ArrowRight:15}[e.code]
   const section={PageUp:6,PageDown:7}[e.code]
   if(host&&(direction||section&&current.closest('#optionsPage'))&&!current.closest('#padText')&&
      !current.matches('textarea,input:not([type=range]):not([type=checkbox])')&&
      (paused&&host.id==='menu'||!document.querySelector('dialog[open]:not(#menu)')&&panel!=='chartPanel')){
    e.preventDefault();e.stopImmediatePropagation()
    held=''
    const edges=[]
    if(section)edges[section]=true
    navigate(performance.now(),edges,direction?{[direction]:true}:{},0,0,0)
    held=''
    return
   }
  }
  wheelKey(e)
 },true)
 window.addEventListener('gamepaddisconnected',e=>{if(e.gamepad.index===index)disconnect()})
 // A voice note keeps listening while another window has the focus.
 window.addEventListener('blur',()=>{if(!globalThis.fixDesk?.talking)walkReset();ready=false})
 $('padGuide').dataset.copy=$('padGuide').textContent
 // What a button already does must not start again on the next page.
 return {get stage(){return {index,prev,active,ready,connected,ps,touchpad,running}},
  set stage(v){({index,prev,ready,connected,ps,touchpad}=v);mode(v.active);running=v.running},
  held:i=>!!prev[i],poll,sense,mixInput,display,legend,openModifier,cancelWheel:walkReset,closeWheel,
  get running(){return active?running:!!keys.runToggle||!mobileDisplay&&!!globalThis.footPace?.afoot()&&footPace.running},
  toggleRun(){
   if(active)toggleRun()
   else if(!mobileDisplay&&globalThis.footPace?.afoot())footPace.toggle()
   else keys.runToggle=!keys.runToggle
  },get using(){return active},get touchpad(){return touchpad}}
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
