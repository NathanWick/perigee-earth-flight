// Browser standard gamepad layout. Keep per-pad edges independent of keyboard state.
const pad=(()=>{
 let index=-1,prev=[],active=false,held='',repeatAt=0,ui='',lastHint='',nextPaint=0,trigger=0,ready=true
 let boarding=null
 let running=false,owner=null,travelMode='',raking=false
 function releaseTrigger(){if(typeof fieldcraft!=='undefined')fieldcraft.releaseAxe?.('pad')}
 function walkReset(){running=false;raking=false;releaseTrigger()}
 let connected=false,ps=false,suggest=0
 const hints=[['exit','Y'],['bondButton','←'],['travelButton','↑'],['terraform','↓'],['auto','X'],['goHome','↓'],['climb','↑'],['fast','LB'],['applyEdit','RT'],['dig','LT'],['undoEdit','X'],['closeEdit','B']]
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
  active=on;lastHint='';ui='';trigger=0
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
 function poll(now){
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
  if(!btn[7]||panel||paused||forge.enabled||companions.armed)releaseTrigger()
  const edge=i=>btn[i]&&!prev[i]
  const pressed=btn.map((_,i)=>edge(i))
  prev=btn
  let [x,y]=stick(...game.axes.slice(0,2)),[look,pitch]=stick(...game.axes.slice(2,4),1.58)
  const modeKey=s.walk?s.wings?'wings':s.swim?'swim':'foot':'ship'
  if(owner!==s||travelMode!==modeKey||s.trip||s.homing)walkReset()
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
  if(pressed[9]&&paused&&$('ranger')?.open){$('later').click();return}
  if(pressed[9]){
   if(panel)openPanel('')
   else menu(!paused)
   trigger=0;ui='';return
  }
  if(paused||panel){
   navigate(now,pressed,btn,x,y,pitch)
   trigger=0;return
  }
  ui='';held=''
  if(pressed[10]&&!s.trip&&!s.homing){
   running=!running
   const label=s.walk?(s.wings||s.swim?'Boost':'Run'):'Ship boost'
   notify(label+(running?' on':' off')+' · L3')
  }
  if(pressed[8]){openPanel(s.body===0?'reserves':'atlas');return}
  // Chromium may expose a separate DualSense touchpad button.
  if(ps&&pressed[17]&&s.walk&&s.body===0&&!forge.enabled){openPanel('bonds');return}
  if(s.trip)return
  if(forge.enabled){
   if(pressed[1]||pressed[13]){forge.close();trigger=0;return}
   if(pressed[0])leap()
   if(pressed[2])forge.undo()
   if(pressed[3]||pressed[12])forge.key('KeyQ')
   if(pressed[4]||pressed[5])forge.cycle(pressed[4]?-1:1)
   if(pressed[14]||pressed[15])forge.key(pressed[14]?'BracketLeft':'BracketRight')
   const action=btn[6]?-1:btn[7]?1:0
   if(action&&(pressed[6]||pressed[7]||trigger===action&&now>=nextPaint&&(!forge.explosive||action<0))){
    forge.stroke(action<0);nextPaint=now+(trigger===action?185:360)
    trigger=action
   }
   if(!action)trigger=0
  }else{
   trigger=0
   if(typeof landingSpeed!=='undefined'&&landingSpeed.padInput(pressed))return
   if(pressed[12]&&typeof waterLab!=='undefined'&&waterLab.active){waterLab.drop();return}
   if(pressed[15]){openPanel('party');return}
   if(s.walk&&typeof fieldcraft!=='undefined'&&fieldcraft.adjust){
    if(pressed[11]&&fieldcraft.adjust('KeyR'))return
    if(fieldcraft.adjusting){
     const j=[12,13,14,15,4,5,1,2].findIndex(i=>pressed[i])
     if(j>=0){fieldcraft.adjust(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','BracketLeft','BracketRight','Comma','Period'][j],!!btn[10]);return}
    }
   }
   if(pressed[3]&&s.walk&&typeof giants!=='undefined'&&giants.interact('KeyE'))return
   if(pressed[3]&&s.walk&&typeof trail!=='undefined'&&trail.key('KeyF'))return
   if(pressed[3]&&s.landed){
    const walking=s.walk
    surfaceMode()
    // A held walk stick or held tool trigger must not launch the ship.
    // Only gate those axes, never the camera, next press or other inputs.
    if(walking!==s.walk){
     walkReset()
     boarding=s.walk?null:{x,y,stick:!!(x||y),lift:btn[0]||game.buttons[7].value>.09}
     return {x:0,y:0,look,pitch,lift:0,boost:false,quick:false}
    }
    // Recall kept us on foot. Continue through normal stick polling.
   }
   if(s.walk){
    if(pressed[0]&&!companions.armed)leap()
    if(pressed[12]){openPanel('reserves');return}
    if(pressed[4]||pressed[5]){
     if(btn[4]&&btn[5]||s.body!==0||typeof trail==='undefined')openPanel('guideBook')
     else trail.cycle(pressed[4]?-1:1)
     if(panel)return
    }
    if(s.body===0){
     if(typeof fieldcraft!=='undefined'&&!companions.armed){
      if(s.wings&&typeof trail!=='undefined'&&trail.aerial){
       if(pressed[7])raking=true
       if(raking&&btn[7])trail.action()
      }else if(pressed[7]&&((typeof trail!=='undefined'&&trail.action())||fieldcraft.holdAxe('pad')))return
      if(pressed[1]&&!s.wings&&!s.swim){fieldcraft.key('KeyT');return}
      if(pressed[6]){
       if(typeof trail!=='undefined'&&trail.rifle){giants.zoom();return}
       if(!x&&!y&&typeof trail!=='undefined'&&trail.axe){trail.key('Slash');return}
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
     if(pressed[14]){openPanel('bonds');return}
     if(pressed[13]){forge.key('KeyG');return}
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
    if(pressed[4]){fastForward();return}
    if(pressed[3]&&!s.landed){aimTarget(innerWidth/2,innerHeight/2);return}
    if(pressed[11]){
     if(s.course||(!s.landed&&y<-.3&&s.h>=30))toggleCourse()
     else recenter()
    }
   }
  }
  if(s.homing)return
  const pull=i=>Math.max(0,Math.min(1,((game.buttons[i]?.value||0)-.09)/.91))
  const fire=!s.walk&&typeof giants!=='undefined'&&giants.canFly()&&!$('cannon').hidden
  let lift=s.walk?s.wings||s.swim?+btn[0]-btn[1]:0:Math.max(fire?0:+btn[0],pull(7))-Math.max(+btn[1],.54*pull(6)**1.65)
  if(s.walk||!s.landed)boarding=null
  if(boarding){
   if(!lift||pressed[0]||pressed[7])boarding.lift=false
   if(boarding.lift)lift=0
   if(!x&&!y||Math.hypot(x-boarding.x,y-boarding.y)>.22)boarding.stick=false
   if(boarding.stick)x=y=0
  }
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
  const desc=panel==='bonds'?'D-pad  Choose herd     A  Select     B  Back':panel?'D-pad  Navigate     A  Select     B  Back':forge.enabled?'LB / RB  Tool     Y  Group     RT / LT  Use     X  Undo     B  Done':
   s.walk&&s.swim?'A  Rise    B  Dive    L3  Swim fast':s.walk&&s.wings?'A  Up    B  Down    L3  Boost    LB / RB  Item    A twice  Land':s.walk?'LB / RB  Item    A  Jump    L3  Toggle run    X  Inventory    Y  Ship    R3  Call':
   s.trip?'Start  Menu':s.landed?'RT  Lift off     Y  Exit     ↑  Orbit     View  Travel':
   s.course?'Right stick  Look around     R3  Release course':
   'RT / LT  Up / down     RB  Boost     X  Land     ←  Camera     Forward + R3  Lock course'
  if(desc!==lastHint){$('padHints').textContent=legend(desc);lastHint=desc}
  $('padHints').hidden=paused||forge.enabled
 }
 for(const type of ['pointerdown','keydown'])window.addEventListener(type,()=>mode(false),true)
 window.addEventListener('gamepaddisconnected',e=>{if(e.gamepad.index===index)disconnect()})
 window.addEventListener('blur',()=>{walkReset();ready=false;trigger=0})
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
