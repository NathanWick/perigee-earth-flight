// Browser standard gamepad layout. Keep per-pad edges independent of keyboard state.
const pad=(()=>{
 let index=-1,prev=[],active=false,held='',repeatAt=0,ui='',lastHint='',ready=true
 let running=false,owner=null,travelMode='',raking=false,rotating=false,lastPoll=0,airButton=null
 function releaseTrigger(){if(typeof trail!=='undefined')trail.stopBeam?.('pad');if(typeof fieldcraft!=='undefined')fieldcraft.releaseAxe?.('pad')}
 function walkReset(){airButton=null;if(rotating)fieldcraft.padRotate(0,0,0);rotating=false;closeWheel();stepKey=-1;running=false;raking=false;releaseTrigger()}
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
  releaseTrigger()
  if(active&&started&&!paused)menu(true)
  mode(false);index=-1;connected=false;prev=[];held=''
  $('padState').textContent='Press a button on a connected controller'
 }
 // Delay single shoulder taps until release. Once the buttons overlap
 // neither release can change the equipped tool, even on an early cancel.
 const directions=['up','river','cave','right','lava','mountain','down','desert','coast','left','forest','land']
 const pages={explore:directions,tools:['map','atlas','cavern','view','sound','fps','guide','zoo','animals','weather','water','lab'],
  flight:['orbit','coast','course','hover','rate','fast','base','fall','center','hangar','levelFly','repair']}
 const names={explore:'Explore',tools:'More actions',flight:'Pilot'}
 const kinds={warp:'Teleport',nav:'Navigation',pilot:'Ship',view:'Display & sound',crew:'People & wildlife',world:'World'}
 let page='explore'
 function wheelAction(action){
  if(!action)return
  const panels={up:s.body===0?'reserves':'atlas',left:'bonds',right:'party',atlas:'atlas',guide:'guideBook',zoo:'zooMap',hangar:'hangar'}
  if(panels[action])return openPanel(panels[action])
  if(action==='down')return s.walk||s.landed?surfaceMode():guidance()
  if(directions.indexOf(action)%3>0||action==='cavern'){
   openPanel('reserves')
   return $('scout').querySelector('[data-explore="'+action+'"]').click()
  }
  if(action==='map')return earthChart.padMap(0,null,null,0,0,0,0,ps)
  const sub={animals:'animalsPage',water:'waterPage',weather:'weatherPage',lab:'labPage'}
  if(sub[action]){
   menu(true);playMenu.page(sub[action]);return
  }
  const key={view:'KeyV',sound:'KeyM',fps:'F3',orbit:'KeyR',coast:'KeyK',course:'Course',hover:'Digit0',base:'KeyY',fall:'Digit8'}
  if(key[action])return handlers[key[action]]()
  if(action==='rate')return landingSpeed.open()
  if(action==='fast')return fastForward()
  if(action==='center')return recenter()
  if(action==='levelFly'||action==='repair')$(action==='repair'?'repair':'level').click()
 }
 function locked(action){
  if((action==='water'||action==='zoo')&&s.body!==0)return 'Earth only'
  if(action==='animals'&&(!s.walk||s.body))return 'Walk on Earth first'
  if(action==='hover'&&s.landed)return 'Lift off first'
  if((action==='fast'||action==='rate')&&!landingSpeed.available())return 'Fly above 35 m first'
  if(action==='fall'&&!(s.free||s.coast))return 'Release thrust at 20 km'
  if(action==='orbit'&&(s.launch||s.h>=START))return 'Already in space'
  if(action==='repair'&&$('repair').disabled)return 'Land to repair'
  return ''
 }
 let shoulder=0,downAt=null,choice='',neutral=false,stepKey=-1,stepAt=0
 function closeWheel(){
  shoulder=0;downAt=null;choice='';neutral=false
  $('padWheel').hidden=$('wheelHold').hidden=true
 }
 function quickMenu(now,btn,pressed,x,y,look,pitch){
  if(downAt==null){
   if(pressed[4]||pressed[5])shoulder=pressed[4]?-1:1
   if(!shoulder)return false
   if(btn[4]&&btn[5]){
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
  if(pressed[1]){closeWheel();ready=false;return true}
  const wheel=$('padWheel')
  if(!btn[4]||!btn[5]){
   const action=choice
   closeWheel();ready=false
   const reason=locked(action)
   if(reason)notify(reason)
   else wheelAction(action)
   return true
  }
  const elapsed=now-downAt
  if(elapsed<1000){
   $('wheelProgress').style.width=100*elapsed/1000+'%'
   return true
  }
  const order=s.walk?['explore','tools']:['explore','flight','tools']
  if(wheel.hidden||pressed[2]||pressed[6]||pressed[7]){
   page=wheel.hidden?'explore':order[(order.indexOf(page)+(pressed[6]?-1:1)+order.length)%order.length]
   choice='';neutral=false
   $('wheelHold').hidden=true;wheel.hidden=false
   $('wheelShip').textContent=s.walk?(surfaceDelta(s,s.ship.lat,s.ship.lon)[2]>17?'Recall ship':'Board ship'):
    s.landed?'Exit ship':s.homing||s.launch||s.auto?'Manual':'Land'
   for(const item of wheel.querySelectorAll('[data-page-id]')){
    item.hidden=item.dataset.pageId!==page
    if(!item.hidden)item.setAttribute('aria-disabled',String(!!locked(item.dataset.action)))
   }
   // One arc per contiguous category, using the same order as stick selection.
   const arcs=[]
   let group
   for(let i=0;i<12;i++){
    const kind=wheel.querySelector('[data-action="'+pages[page][i]+'"]')?.dataset?.kind
    if(kind===group&&arcs.length)arcs.at(-1).end+=30
    else arcs.push({kind,start:i*30,end:i*30+30})
    group=kind
   }
   wheel.style?.setProperty?.('--sectors',arcs.map(({kind,start,end})=>
    'transparent '+start+'deg '+(start+1.4)+'deg, var(--'+kind+',#8bf7d2) '+(start+1.4)+'deg '+(end-1.4)+'deg, transparent '+(end-1.4)+'deg '+end+'deg').join(','))
   $('wheelNext').textContent=legend('X  '+names[order[(order.indexOf(page)+1)%order.length]]+'  ›')
  }
  if(Math.max(Math.abs(x),Math.abs(y),Math.abs(look),Math.abs(pitch))<.36)neutral=true
  const [u,v]=Math.hypot(look,pitch)>.4?[look,pitch]:[x,y]
  const sector=Math.round(Math.atan2(u,-v)*6/Math.PI)
  const card=btn[12]?0:btn[13]?6:btn[14]?9:btn[15]?3:-1
  const dir=card>=0?pages[page][card]:!neutral||Math.hypot(u,v)<.45?'':pages[page][(sector+12)%12]
  if(dir)choice=dir
  const selected=choice&&wheel.querySelector('[data-action="'+choice+'"]')
  if(wheel.dataset.choice!==choice){
   wheel.dataset.choice=choice
   for(const item of wheel.querySelectorAll('[data-action]'))item.setAttribute('aria-current',String(item===selected))
  }
  $('wheelType').textContent=choice?kinds[selected.dataset.kind]:names[page]
  wheel.dataset.kind=selected?.dataset?.kind||''
  $('wheelHelp').textContent=choice==='river'&&typeof riverStyles!=='undefined'?riverStyles[riverTurn]:choice?selected.textContent.trim():'Aim a stick'
  $('wheelTip').textContent=locked(choice)||(choice?'Release to select':(order.indexOf(page)+1)+' of '+order.length)
  $('wheelCancel').textContent=legend('B  Cancel')
  return true
 }
 function poll(now){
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
  if(!btn[7]||panel||paused||companions.armed)releaseTrigger()
  const edge=i=>btn[i]&&!prev[i]
  const pressed=btn.map((_,i)=>edge(i))
  prev=btn
  let [x,y]=stick(...game.axes.slice(0,2)),[look,pitch]=stick(...game.axes.slice(2,4),1.58)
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
  if(typeof earthChart!=='undefined'&&earthChart.travelling){
   if(pressed[0]||pressed[1]||pressed[9]){ready=false;$(pressed[0]?'geoSkip':'geoStop').click()}
   return
  }
  if(paused||panel||pressed[9]){airButton=null;closeWheel()}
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
  if(pressed[10]&&!s.trip&&!s.homing&&!(s.walk&&typeof fieldcraft!=='undefined'&&fieldcraft.joining)){
   running=!running
   const label=s.walk?(s.wings||s.swim?'Boost':'Run'):'Ship boost'
   notify(label+(running?' on':' off')+' · L3')
  }
  if(pressed[8]){openPanel(s.body===0?'reserves':'atlas');return}
  if(s.trip||s.exitHop)return
  const rotate=downAt==null&&btn[4]&&!btn[5]&&s.walk&&typeof fieldcraft!=='undefined'&&fieldcraft.placing
  if(rotating&&!rotate){rotating=false;fieldcraft.padRotate(0,0,0)}
  if(rotate&&(look||pitch||rotating)&&fieldcraft.padRotate?.(look,pitch,step)){
   rotating=true;shoulder=0;look=pitch=0
  }
  if(!rotating&&quickMenu(now,btn,pressed,x,y,look,pitch))return
  if(typeof landingSpeed!=='undefined'&&landingSpeed.padInput(pressed))return
  if(pressed[12]&&!(s.walk&&fieldcraft.placing)&&typeof waterLab!=='undefined'&&waterLab.active){waterLab.drop();return}
  if(s.walk){
   const kit=typeof fieldcraft==='undefined'?null:fieldcraft
   if(s.body===0&&kit){
    if(!kit.placing||!s.wings)airButton=null
    if(kit.placing){
     // A short tap still joins or cancels. Holding the same flight
     // controls keeps the piece in hand, with no action on release.
     if(s.wings){
      if(!airButton&&(pressed[0]||pressed[1]))airButton={i:pressed[0]?0:1,at:now}
      if(airButton){
       const {i,at}=airButton
       if(!btn[i]){
        airButton=null
        if(now-at<210){kit.padBuild(i?'cancel':'join');return}
       }else if(!pressed[7]&&!pressed[3]){
        return {x,y,look,pitch,lift:now-at<210?0:i?-1:1,boost:false,quick:false}
       }
      }
     }
     if(!kit.adjusting&&(btn[12]||btn[13])&&kit.wallMove){
      if(pressed[12]||pressed[13])kit.padBuild(pressed[12]?'up':'down')
      return
     }
     if(pressed[10]){kit.padBuild(btn[2]?'flip':'stand');return}
     const direction=[12,13,14,15].find(i=>btn[i])??-1
     if(direction<0)stepKey=-1
     else if(pressed[direction]||stepKey===direction&&now>=stepAt){
      stepKey=direction;stepAt=now+(pressed[direction]?330:88)
      kit.padBuild(['up','down','left','right'][direction]);return
     }
     const k=[1,3,7,0,2,6,11].findIndex(i=>pressed[i])
     if(k>=0){kit.padBuild(['cancel','place','place','join','turn','shape','adjust'][k]);return}
    }else if(pressed[3]){
     // A move request is independent of the tool in hand. It never
     // summons the ship or accidentally activates the current tool.
     if(kit.padMove?.())return
     if(facingShip(s)){surfaceMode();walkReset();ready=false;return}
     if(typeof giants!=='undefined'&&giants.interact('KeyE'))return
     if(typeof trail!=='undefined'&&trail.key('KeyF'))return
     notify('Aim at wood to lift it');return
    }else if(kit.removing&&pressed[2]){
     forge.undo('remove');return
    }else if(kit.binding){
     if(pressed[1]||pressed[2]||pressed[7]||pressed[0]||pressed[13]||pressed[12]){
      kit.bindAction(pressed[13]?'mode':pressed[12]?'ends':pressed[1]?'done':pressed[2]?'back':pressed[0]?'join':undefined);return
     }
    }else if(pressed[10]&&!btn[2]&&kit.target?.wood&&!kit.target.wood.group&&kit.beamKey?.('KeyG'))return
    else if(pressed[6]&&kit.target?.wood?.group&&kit.beamKey?.('Slash'))return
    else if(pressed[13]&&kit.target?.wood?.group){kit.padBuild('house');return}
    else if(pressed[12]&&kit.beamKey?.('KeyC'))return
    else if(pressed[14]||pressed[15]){
     kit.padBuild?.(pressed[14]?'bind':'build');return
    }else if(btn[10]&&pressed[2]&&kit.beamKey?.('Backspace'))return
    else if(pressed[0]&&kit.beamKey?.('Enter'))return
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
     if(pressed[7]&&typeof trail!=='undefined'&&trail.removing)return void trail.fireBeam('pad')
     if(s.wings&&typeof trail!=='undefined'&&trail.aerial){
      if(pressed[7])raking=true
      if(raking&&btn[7])trail.action()
     }else if(pressed[7]&&((typeof trail!=='undefined'&&trail.action())||fieldcraft.holdAxe('pad')))return
     if(pressed[1]&&!s.wings&&!s.swim){fieldcraft.key('KeyT');return}
     if(pressed[6]){
      if(typeof trail!=='undefined'&&trail.rifle){giants.zoom();return}
      if(!x&&!y&&typeof trail!=='undefined'&&trail.axe){trail.key('Slash');return}
      if(typeof trail!=='undefined'&&trail.torchTool){trail.select(7);return}
      if(!x&&!y&&typeof trail!=='undefined'&&trail.spadeMode){trail.select(6);return}
      if(!x&&!y){fieldcraft.key('KeyV');return}
     }
     if(pressed[11]&&typeof trail!=='undefined'&&trail.rifle){giants.locate();return}
    }
    if(pressed[11]){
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
   if((s.auto||s.launch||s.coast)&&(drive||lift||look||pitch))manual()
   if(s.landed&&drive)flightKey('KeyW')
  }
  return {x,y,look,pitch,lift,boost:running||(!s.walk&&btn[5]),quick:!s.walk&&running&&btn[5],cruise:!s.walk&&running}
 }
 function navigate(now,pressed,btn,x,y,scroll){
  const quest=paused&&$('ranger')?.open
  const dialog=quest?$('ranger'):paused?$('menu'):$('drawer')
  const which=quest?'ranger':paused?'pause':panel
  if(pressed[1]){
   if(!quest&&paused&&typeof playMenu!=='undefined'&&playMenu.back())return
   quest?$('later').click():paused?menu(false):openPanel('');ui='';return}
  const choices=Array.from(dialog.querySelectorAll('button:not(:disabled), #petName, #steady, summary, #renderDistance')).filter(e=>e.getClientRects().length)
  if(!choices.length)return
  let current=document.activeElement
  const focus=e=>{e.focus({preventScroll:true});e.scrollIntoView({block:'nearest',inline:'nearest'})}
  if(ui!==which||!choices.includes(current)){
   current=quest?$('takeJob'):paused?$('resume'):choices.find(e=>e.dataset?.route===panel)||choices.find(e=>e.id!=='close')||choices[0]
   focus(current);ui=which;held=''
  }
  if(scroll)dialog.scrollTop+=scroll*21
  const dir=btn[12]||y<-.57?'up':btn[13]||y>.57?'down':btn[14]||x<-.57?'left':btn[15]||x>.57?'right':''
  if(!dir)held=''
  if(dir&&(held!==dir||now>=repeatAt)){
   repeatAt=now+(held===dir?142:365);held=dir
   const delta=dir==='left'||dir==='up'?-1:1
   if(current.id==='renderDistance'&&(dir==='left'||dir==='right')){
    current.value=Number(current.value)+10*delta
    current.oninput();return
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
   if(current.id==='petName')focus($('petSave'))
   else current.click()
  }
 }
 function mixInput(c,v){
  if(!v)return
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
  const prompt=legend(s.walk&&!boardNow?'LB + RB ↓':'Y')
  if(exit&&exit.textContent!==prompt)exit.textContent=prompt
  const desc=panel==='bonds'?'D-pad  Choose herd     A  Select     B  Back':panel?'D-pad  Navigate     A  Select     B  Back':
   s.walk&&s.swim?'A  Rise    B  Dive    L3  Swim fast':s.walk&&s.wings?'A  Up    B  Down    L3  Boost    LB / RB  Item    A twice  Land':boardNow?'Y  Board ship    LB / RB  Tool    Hold LB + RB  Wheel':s.walk?'Y  Move    ←  Bind    →  Build    X  Pack    Hold LB + RB  Wheel':
   s.trip?'Start  Menu':s.landed?'RT  Lift off     Y  Exit     ↑  Orbit     Hold LB + RB  Wheel':
   s.course?'Right stick  Look around     R3  Release course':
   'RT / LT  Up / down     RB  Boost     X  Land     ←  Camera     Hold LB + RB  Wheel'
  if(desc!==lastHint){$('padHints').textContent=legend(desc);lastHint=desc}
  $('padHints').hidden=paused||!$('padWheel').hidden
 }
 for(const type of ['pointerdown','keydown'])window.addEventListener(type,()=>mode(false),true)
 window.addEventListener('gamepaddisconnected',e=>{if(e.gamepad.index===index)disconnect()})
 window.addEventListener('blur',()=>{walkReset();ready=false})
 $('padGuide').dataset.copy=$('padGuide').textContent
 return {poll,mixInput,display,legend,get using(){return active}}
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
