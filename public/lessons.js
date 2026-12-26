// Short, hands-on lessons. The player learns in the real world, with the
// real tools: a card names one thing to do, watches for it, and moves on.
// Nothing here blocks the game, and a lesson can be skipped at any time.
// Progress stays on this device and never enters a world save.
//
// Text in braces is a control, written {controller|keyboard|touch}.
const lessonText=(text,device,legend=t=>t)=>{
 const parts=[]
 let from=0
 for(const m of text.matchAll(/\{([^|}]*)\|([^|}]*)\|([^|}]*)\}/g)){
  if(m.index>from)parts.push([text.slice(from,m.index)])
  const label=m[device==='pad'?1:device==='keys'?2:3]
  parts.push([device==='pad'?legend(label):label,true])
  from=m.index+m[0].length
 }
 if(from<text.length)parts.push([text.slice(from)])
 return parts
}
// The closest ground a small house can stand on: nearly level, dry and
// away from anything already built. Searches outward and stops early.
function lessonSite(m,x,y,reach=140){
 const level=(u,v)=>{
  let low=Infinity,high=-Infinity
  for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
   const a=u+i*1.6,b=v+j*1.6,z=m.terrainLevel(a,b)
   low=Math.min(low,z);high=Math.max(high,z)
   if(high-low>.4||m.modified(Math.floor(a),Math.floor(b)))return false
  }
  return !(m.waterDepth(u,v)>.02)
 }
 if(level(x,y))return {x,y,d:0}
 for(let r=6;r<=reach;r+=6){
  const n=Math.max(8,Math.round(r*.9))
  for(let i=0;i<n;i++){
   const a=i*2*Math.PI/n,u=x+r*Math.sin(a),v=y+r*Math.cos(a)
   if(level(u,v))return {x:u,y:v,d:r}
  }
 }
 return null
}
function lessonList(){
 const hand=()=>fieldcraft.building
 const wheel='{LB + RB|Tab|Menu}'
 const tool=(name,key,ready)=>({say:'Take out the '+name+' with {LB / RB, or hold LB for all tools|'+key+', or hold U for all tools|the tool button}',done:ready})
 const logs=(n,why)=>({
  skip:()=>fieldcraft.unlimited||fieldcraft.logs>=n,
  say:()=>why+' takes '+n+' logs. You have '+fieldcraft.logs+'. Aim at a tree and hold {RT|Click|Chop} to fell and trim it, then {LT|/|Split} cuts it into logs. Walk over them',
  done:()=>fieldcraft.unlimited||fieldcraft.logs>=n
 })
 // The planner knows why a piece can't go here. Say what to do about it.
 const trouble=()=>{
  const why=hand()?.problem
  return !why?'':why.startsWith('Uneven')?(hand().room?'The ground is uneven. {X|G|Level soil} levels it':'Try flatter ground'):why
 }
 const copyWall='Aim at the wall. {Hold ↑|Press C|Tap Copy group} to copy the whole wall'
 return [
  {id:'move',name:'Getting around',note:'Walk, run, jump and fly',icon:'move',steps:[
   {say:'Walk with {Left stick|W A S D|the left pad}',done:b=>b.moved()>3},
   {say:'Look around with {Right stick|the mouse|a drag}',done:b=>b.turned()>.9},
   {say:'Press {A|Space|Jump} to jump',done:()=>s.jump>.25},
   {say:'Crouch with {B|C|Crouch}. The same button stands you up',done:()=>s.ducking},
   {say:'Go faster: {click L3|hold Shift|hold Sprint} while you move',done:b=>b.moved()>4&&(pad.using?pad.running:(mobileDisplay||keys.ShiftLeft||keys.ShiftRight)&&Math.hypot(s.east||0,s.north||0)>5),tip:()=>pad.using||mobileDisplay?'':'You run by default. Tap Shift to walk, and again to run'},
   {say:'Fly: press {A twice|Space twice|Jump twice}',done:()=>s.wings},
   {say:'Hold {A|Space|Up} to climb',done:b=>s.wings&&b.climbed()>8,tip:()=>s.wings?'':'Press {A twice|Space twice|Jump twice} to fly again'},
   {say:'Land: press {A twice|0|Up twice} and glide down',done:()=>!s.wings&&!(s.jump>.1)},
   {say:'Everything else is on the quick wheel. Hold '+wheel+' to look',touch:'Everything else is under {||Menu}. Open it to look',done:()=>!$('padWheel').hidden||mobileDisplay&&paused}
  ],end:'You can go anywhere now'},
  {id:'house',name:'Build a house',note:'Walls, a door and a roof',icon:'house',steps:[
   {say:'Find flat, open ground',tip:b=>b.site?'':'Fly or walk until the ground is flat',arrow:b=>b.site,
    begin:b=>{b.site=lessonSite(alpine.hydro(),...alpine.local(s))},
    done:b=>{
     const [x,y]=alpine.local(s)
     if(b.site)return Math.hypot(b.site.x-x,b.site.y-y)<4
     if(b.moved()>12)b.again()
     return false
    }},
   tool('axe','1',()=>trail.axe),
   logs(28,'Four walls'),
   {say:'Open {X|Z|Menu › On foot › Crafting} and choose Walls & roofs › Log wall',done:()=>hand()?.kit==='wallKit'},
   {say:'Look at the ground ahead and place it with {RT|Click|Place}',tip:trouble,done:b=>b.saw('place',e=>e.kit==='wallKit')},
   {say:copyWall,done:b=>hand()?.copy&&hand().walls||b.ahead('square')},
   {say:'Turn it into four walls: {↑|H|Square}',tip:()=>!hand()?.copy?copyWall:hand().walls?'':'That is one log. Cancel, then hold for the whole wall',done:b=>hand()?.room||b.ahead('square')},
   {say:'Build all four: {A|Enter|Build square}',tip:()=>hand()?.room?trouble():hand()?.copy?'Press {↑|H|Square} first':copyWall+', then {↑|H|Square}',done:b=>b.saw('square')},
   {say:'Now a way in. Aim at a wall, press {↓|H|Doorway}, then {A|Enter|Cut opening}',tip:trouble,done:b=>b.saw('door')},
   logs(10,'The roof'),
   {say:'Add a roof. Aim at a wall, press {↓, then X|H|Roof} until it says Flat roof, then {A|Enter|Join roof}',tip:trouble,done:b=>b.saw('roof')},
   logs(3,'The door'),
   {say:'Open {X|Z|Menu › On foot › Crafting} again and choose Timber › Door',done:()=>hand()?.kit==='door'},
   {say:'Carry it to the doorway until it says Fits the doorway, then {RT|Click|Place}',tip:()=>hand()?hand().door?'It fits. Place it now':'':'Take a door from Crafting › Timber',done:b=>b.saw('place',e=>e.kit==='door')},
   {say:'Aim at the door and press {A|Enter|Open}. Go on in',done:b=>b.saw('open')}
  ],end:'You built a house'},
  {id:'logs',name:'Build log by log',note:'Posts, rails and stacked walls',icon:'logs',steps:[
   tool('axe','1',()=>trail.axe),
   logs(6,'This wall'),
   {say:'Take a log: {→|Z › Timber|Build}',done:()=>!!hand()&&!hand().copy&&!hand().kit},
   {say:'Stand it on end with {L3|/|Stand on end}',done:()=>!!hand()?.post,tip:()=>hand()?'':'Take a log first: {→|Z › Timber|Build}'},
   {say:'Place the post with {RT|Click|Place}. {↓|↓|Drive in} first sinks it into the ground, so it stays put',tip:trouble,done:b=>b.saw('place',e=>e.post)},
   {say:'Now a second post, about 3 steps to the side. {→|Z › Timber|Build} takes another log',tip:()=>hand()&&!hand().post?'{L3|/|Stand on end} stands it up':trouble(),done:b=>b.saw('place',e=>e.post)},
   {say:'Take a third log, aim at the gap between the posts and place it. It is cut to fit',tip:()=>hand()?.post?'{L3|/|Stand on end} lays the log flat again':trouble(),done:b=>b.saw('fit')},
   {say:'Stack it higher: aim at that log, press {↑|↑|Copy one}, then {RT|Click|Place}',tip:trouble,done:b=>b.saw('fit')||b.saw('place',e=>e.copy||e.stack)}
  ],end:'Repeat for more walls. Four posts make a room'},
  {id:'wood',name:'Chop a tree',note:'Fell it, trim it, split it',icon:'wood',steps:[
   tool('axe','1',()=>trail.axe),
   {say:'Stand close to a tree and hold {RT|Click|Chop}',done:b=>b.saw('fell')},
   {say:'Aim at the fallen tree and keep chopping to clear the branches',done:b=>b.saw('trim',n=>n>=3)},
   {say:'Aim at the bare trunk and press {LT|/|Split} to cut it into logs',done:b=>b.saw('trim',n=>n===4)},
   {say:'Walk over the logs to pick them up',done:b=>fieldcraft.logs>b.logs}
  ],end:'Logs build anything in Crafting'},
  {id:'dig',name:'Shape the land',note:'Dig, fill and undo',icon:'dig',steps:[
   tool('laser','9',()=>trail.removing),
   {say:'Press {LT|9|the mode button} until it says Dig',done:()=>trail.beamMode==='Dig'},
   {say:'Aim at the ground and hold {RT|Click|Fire} to dig',done:b=>trail.beamMode==='Dig'&&b.saw('shape')},
   {say:'Press {LT|9|the mode button} until it says Fill',done:()=>trail.beamMode==='Fill'},
   {say:'Step back, aim at the hole and hold {RT|Click|Fire} to fill it',done:b=>trail.beamMode==='Fill'&&b.saw('shape')},
   {say:'Made a mess? {X|Backspace|Undo} takes the last one back',done:b=>b.saw('undo')}
  ],end:'{↑ / ↓|[ / ]|The size buttons} change how much you dig'},
  {id:'mine',name:'Mine for ore',note:'Break rock and crystals',icon:'mine',steps:[
   tool('pickaxe','6',()=>trail.pickaxe),
   {say:'Walk up to rock or glowing crystals and hold {RT|Click|Mine}',done:b=>b.saw('mine')},
   {say:'Keep going. Crystals drop ore you can pick up',done:b=>b.saw('mine')}
  ],end:'Ore goes in your backpack. Tools wear with use, and Crafting repairs and upgrades them'},
  {id:'garden',name:'Grow a garden',note:'Till, sow and harvest',icon:'garden',solo:true,steps:[
   {say:'Take out the hoe: '+wheel+' › World › Garden hoe, or {the tool bar|Shift + J|the tool bar}',done:()=>!!garden.walking},
   {say:'Aim at bare soil and hold {RT|Click|Till}',done:b=>b.saw('till')},
   {say:'Seeds are next on the tool bar: {RB|`|the seed packet}. Choose a kind, then a seed, with {D-pad and A|the arrows and Enter|a tap}',done:()=>!!garden.sowing&&!garden.choosing},
   {say:'Aim at the dark soil and plant with {RT|Click|Plant}',done:b=>b.saw('plant')},
   {say:'Put the seeds away with {B|Esc|Done}',done:()=>!garden.walking}
  ],end:'{LT + right stick|`|The seed dial} has more kinds. Come back when they are grown and harvest them the same way'},
  {id:'fish',name:'Catch a fish',note:'Cast, hook and reel in',icon:'water',steps:[
   tool('fishing rod','Shift + 4',()=>trail.rod),
   {say:'Look out over a pond, a river or the sea. Hold {RT|Click|Cast}, and let go when the ring lies on open water',done:b=>b.saw('cast')},
   {say:'Wait. When the float goes under, press {RT|Click|Hook}',tip:()=>globalThis.fishing?.state==='ready'?'Cast again: hold {RT|Click|Cast} and let go':'',done:b=>b.saw('hooked')},
   {say:'Hold {RT|Click|Reel} to pull it in. Let go while it runs, before the bar turns red',tip:()=>globalThis.fishing?.state==='ready'?'It got away. Cast again and hook another':'',done:b=>b.saw('landed')}
  ],end:'Sell it in Pinecrest, or cook it at a campfire: Backpack › Catch'},
  {id:'animals',name:'Make an animal friend',note:'Adopt a pet and ride it',icon:'animals',steps:[
   {say:'Walk up to a wild animal and aim at it. Go slowly',done:()=>!!companions.inspectAim?.()?.select},
   {say:'Adopt it with {↑|hold L and click|Companions › New friend}',done:b=>b.saw('adopt')},
   {say:'Stand next to a pet that is big enough and ride it with {Y|Shift + R|Ride}',done:()=>!!s.riding}
  ],end:'Your friends follow you. {Y|Shift + R|Ride} gets you off again'},
  {id:'drive',name:'Drive something',note:'Trucks, cars and tractors',icon:'drive',steps:[
   {say:'Open '+wheel+' › Vehicles and pick one',done:()=>!!s.rover},
   {say:'Drive: {RT|W|Up} goes, {LT|S|Down} slows and reverses, {Left stick|A D|the left pad} steers',done:b=>!!s.rover&&b.moved()>40},
   {say:'Get out with {Y|Y|Exit}',done:()=>!s.rover}
  ],end:'It stays where you left it. While driving, {D-pad left|V|Camera} goes to the roof, the hood and the back'},
  {id:'beam',name:'Lift and hurl',note:'The gravity beam, for anything at all',icon:'beam',steps:[
   tool('Lodestone','Shift + 3',()=>trail.beaming),
   {say:'Aim at a tree, a rock, a vehicle, a house or somebody and carry it: keep {RT|the left mouse button|Grab} held down',tip:()=>globalThis.lodestone?.target?'':'A ring shows what it can lift, up to 26 metres away, and a Titan from farther',done:b=>b.saw('beamhold')},
   {say:'Look around and it follows. {↑ / ↓|The mouse wheel|Walking} moves it farther or nearer',done:b=>b.turned()>.7},
   {say:'Look where it should go and hurl it with {LT|a right-click|a tap on the view}, still holding',tip:()=>globalThis.lodestone?.holding===false?'It slipped away. Take hold of something again':'',done:b=>b.saw('hurl')}
  ],end:'Heavy things leave slower but hit harder. Let go of {RT|the mouse button|Grab} to put a thing down gently instead'},
  {id:'photo',name:'Take a photo',note:'Your phone and its album',icon:'photo',steps:[
   {say:'Take out your phone: '+wheel+' › Crew & wildlife › Phone{| or Shift + C|}',done:()=>!!trail.pocket},
   {say:'Point it at something and press {RT|Click|Photo}',done:b=>b.saw('photo')},
   {say:'Put it away with {B|Shift + C|Done}',done:()=>!trail.pocket}
  ],end:'{LT|C|Photos} opens your album while you hold the phone'},
  {id:'god',name:'Use God mode',note:'Shape the world from above',icon:'god',solo:true,steps:[
   {say:'Rise above the world: {L3 + R3|Shift + G|Menu › God mode}',done:()=>!!godMode.active},
   {say:'Choose Terrain, then a power, with {right stick and A|the arrows and Enter|a tap}',done:()=>godMode.armed},
   {say:'Aim at the land and press {A|Space|Apply}. {LT and RT|The mouse wheel|The slider} zooms, and {Y|Z|Undo} takes it back',tip:()=>godMode.armed?'':'Choose a power first',done:b=>b.saw('god')},
   {say:'Come back down with {L3 + R3|Shift + G|Exit}',done:()=>!godMode.active}
  ],end:'Raise mountains, cut rivers or call a storm'},
  {id:'disasters',name:'Watch disasters up close',note:'Plan them, then stand among them',icon:'god',solo:true,steps:[
   {say:'Rise above the world: {L3 + R3|Shift + G|Menu › God mode}',done:()=>!!godMode.active},
   {say:'Choose Disasters, then one you like, with {right stick and A|the arrows and Enter|a tap}',done:()=>godMode.armed&&godMode.disaster},
   {say:'Move the map with {the left stick|W A S D|a finger} and put it in your plan with {A|Enter|Add}',done:()=>worldEvents.planning>0},
   {say:'Add another one somewhere else. {LB|Esc|Back} shows the others',done:()=>worldEvents.planning>1},
   {say:'Choose where to stand: {RB|R|Pick your spot and start}',done:()=>worldEvents.locked},
   {say:'Move the pin if you like, then press {A|Enter|Stand here and start}',done:()=>!godMode.active}
  ],end:'In a hurry? Strike now does not wait for a plan. You can also drag an icon onto the map with a mouse or a finger'}
 ]
}
globalThis.lessons=(()=>{
 const storeKey='perigee.lessons',$=id=>document.getElementById(id)
 let saved={done:[],met:false}
 try{
  const row=JSON.parse(localStorage.getItem(storeKey))
  if(Array.isArray(row?.done))saved={done:row.done.filter(id=>typeof id==='string'),met:!!row.met}
 }catch{}
 const keep=()=>{try{localStorage.setItem(storeKey,JSON.stringify(saved))}catch{}}
 const list=lessonList(),card=$('lessonCard')
 const title=card.querySelector('strong'),dots=card.querySelector('i'),text=card.querySelector('p'),tip=card.querySelector('small')
 const arrow=card.querySelector('svg'),foot=card.querySelector('footer'),next=$('lessonSkip'),stop=$('lessonStop')
 let active=null,at=0,base=null,events=[],ticked=0,timer=0,hint=0,shown=''
 const device=()=>pad.using?'pad':typeof mobileDisplay!=='undefined'&&mobileDisplay?'touch':'keys'
 const alone=()=>typeof room==='undefined'||!room
 const blocked=l=>l.solo&&!alone()?'Solo play only':(s.body||0)!==(globalThis.groundId||0)||!s.walk?'Walk on Earth first':''
 const read=(v,...a)=>typeof v==='function'?v(...a):v||''
 function write(node,source){
  const parts=lessonText(source,device(),pad.legend)
  node.replaceChildren(...parts.filter(p=>p[0]).map(([t,key])=>{
   if(!key)return document.createTextNode(t)
   const k=document.createElement('kbd');k.textContent=t;return k
  }))
 }
 function baseline(){
  const [x,y]=alpine.local(s),feet=()=>alpine.height(s)
  const from=feet()
  let yaw=s.yaw,tilt=s.tilt||0,turn=0
  return {
   logs:fieldcraft.logs,
   moved:()=>{const [u,v]=alpine.local(s);return Math.hypot(u-x,v-y)},
   turned:()=>{
    turn+=Math.abs(Math.atan2(Math.sin(s.yaw-yaw),Math.cos(s.yaw-yaw)))+Math.abs((s.tilt||0)-tilt)
    yaw=s.yaw;tilt=s.tilt||0;return turn
   },
   climbed:()=>Math.max(0,feet()-from,(s.jump||0)),
   // An event finishes one step. A quick player may already be past it,
   // so what happens meanwhile is kept for the steps that follow.
   saw:(name,ok)=>{
    const hit=events.some(e=>e[0]===name&&(!ok||ok(e[1]||{})))
    if(hit)events=events.filter(e=>e[0]!==name)
    return hit
   },
   ahead:name=>events.some(e=>e[0]===name),
   again:begin
  }
 }
 function begin(){
  base=baseline();ticked=0
  active.steps[at].begin?.(base)
 }
 function enter(i){
  at=i
  while(at<active.steps.length&&active.steps[at].skip?.())at++
  if(at>=active.steps.length)return finish()
  begin();shown='';draw()
 }
 function finish(){
  const done=active,first=!saved.done.includes(done.id)
  if(first){saved.done.push(done.id);keep()}
  active=null;base=null
  if(typeof sound==='function')for(const f of [660,880,1175])sound(f,.5,.035)
  const more=list.find(l=>!saved.done.includes(l.id)&&!blocked(l))
  say('done',done.name,done.end+(more?'. Next: '+more.name+', under {LB + RB|Tab|Menu › On foot} › Lessons':'. That was every lesson'),9000)
 }
 // A short notice in the same place as the lesson card.
 function say(state,name,line,ms){
  hint=performance.now()+ms
  card.dataset.state=state;card.hidden=false
  title.textContent=name;dots.replaceChildren();write(text,line)
  tip.hidden=true;arrow.style.display='none'
  next.hidden=state!=='hint';next.textContent='Show lessons';stop.hidden=false;stop.textContent='Close'
  foot.querySelector('span').textContent=''
  run()
 }
 function draw(){
  const step=active.steps[at],mode=device()
  const line=mode==='touch'&&step.touch||read(step.say,base),help=ticked?'':read(step.tip,base)
  const goal=!ticked&&step.arrow?.(base)
  if(goal){
   const [x,y]=alpine.local(s)
   arrow.style.display=''
   arrow.style.transform='rotate('+(Math.atan2(goal.x-x,goal.y-y)-s.yaw).toFixed(2)+'rad)'
   arrow.nextElementSibling.textContent=Math.round(Math.hypot(goal.x-x,goal.y-y))+' m'
  }else arrow.style.display='none'
  arrow.parentElement.hidden=!goal
  const stamp=[active.id,at,ticked>0,mode,line,help].join('|')
  if(stamp===shown)return
  shown=stamp
  card.hidden=false;card.dataset.state=ticked?'tick':'step'
  title.textContent=active.name
  dots.replaceChildren(...active.steps.map((x,i)=>{
   const b=document.createElement('b');b.dataset.on=String(i<at||i===at&&ticked>0);if(i===at)b.setAttribute('aria-current','step');return b
  }))
  write(text,line)
  tip.hidden=!help;if(help)write(tip,help)
  next.hidden=stop.hidden=false;next.textContent='Skip step';stop.textContent='Stop'
  foot.querySelector('span').replaceChildren()
  if(mode!=='touch')write(foot.querySelector('span'),'Skip or stop: {LB + RB|Tab|} › Lessons')
 }
 // Films, maps and open panels own the screen. God mode hides the usual
 // display but not the lesson about it.
 function veil(){
  card.toggleAttribute('data-low',!!globalThis.godMode?.active||!!globalThis.garden?.walking)
  card.toggleAttribute('data-veiled',!!panel||document.body.classList.contains('questFilm')||
   !globalThis.godMode?.active&&getComputedStyle($('hud')).visibility==='hidden')
 }
 function step(){
  veil()
  if(!active){
   // Time spent behind a menu or the wheel doesn't count as shown.
   if(getComputedStyle(card).visibility==='hidden')hint+=120
   if(performance.now()>hint)hide()
   return
  }
  if(!started||paused||document.hidden)return checkMenu()
  if(ticked){if(performance.now()>ticked)enter(at+1);return}
  let done=false
  try{done=active.steps[at].done(base)}catch(e){console.warn('Lesson step',active.id,at,e)}
  if(done)tick()
  else draw()
 }
 // The menu itself can be the thing to open, and it pauses the game.
 function checkMenu(){if(active&&!ticked&&device()==='touch'&&active.steps[at].touch&&active.steps[at].done(base))tick()}
 function tick(){
  ticked=performance.now()+850
  if(typeof sound==='function')sound(980,.16,.04)
  draw()
 }
 function run(){if(!timer)timer=setInterval(step,120)}
 function hide(){clearInterval(timer);timer=0;card.hidden=true;shown='';hint=0}
 function start(id){
  const lesson=list.find(l=>l.id===id)
  if(!lesson)return
  const why=blocked(lesson)
  if(why)return notify(why)
  active=lesson;events=[];saved.met=true;keep();enter(0);run()
 }
 function quit(){active=null;hide()}
 function skip(){if(active){events=[];enter(at+1)}}
 const icons={
  move:'<circle cx="26" cy="8" r="5" fill="#ffe5a2"/><path d="m12 22 7-7 9 3-7 11 9 5-3 11m-6-14-6 9H6m21-20 5 6 9-2" stroke="#97f8dc" stroke-width="4.5"/>',
  house:'<path fill="#b87549" d="M8 22H40V44H8Z"/><path fill="#ffda84" d="M3 24 24 5 45 24Z"/><path fill="#4c2c18" d="M19 29H29V44H19Z"/>',
  logs:'<g fill="#b87549"><path d="M7 7h7v37H7zM34 7h7v37h-7z"/></g><g fill="#ffda84"><path d="M12 15h24v7H12zM12 25h24v7H12zM12 35h24v7H12z"/></g>',
  wood:'<path fill="#69c091" d="M14 36 24 25H17L27 6 37 25H31L41 36Z"/><path fill="#b87549" d="M24 36H31V45H24Z"/><path fill="#c4e7f9" d="M3 22 13 17V31Z"/>',
  water:'<path fill="#ff7f22" d="M4 25Q14 9 31 20L44 12Q40 24 44 37L31 29Q14 41 4 25Z"/><circle cx="12" cy="22.500" r="2" fill="#101c26"/>',
  dig:'<path fill="#b9854f" d="M2 28H15Q24 46 33 28H46V45H2Z"/><path d="M24 4V31" stroke="#83f6dc" stroke-width="5"/>',
  mine:'<path fill="#8197b5" d="M5 43 14 25 29 21 43 43Z"/><path fill="#8edcff" d="M20 41 18 28 25 20 31 31 29 41Z"/><path d="M8 13Q24 1 40 13M24 8V22" stroke="#ffda84" stroke-width="4"/>',
  garden:'<path fill="#8a5b36" d="M4 36H44V44H4Z"/><path d="M24 37V20" stroke="#69c091" stroke-width="4"/><path fill="#9ae996" d="M24 24Q8 24 8 9 24 9 24 24ZM24 20Q24 7 40 6 40 20 24 20Z"/>',
  animals:'<path fill="#ffb783" d="M12 31Q24 13 36 31 39 43 24 40 9 43 12 31Z"/><g fill="#ffd3a0"><circle cx="9" cy="20" r="4.5"/><circle cx="18" cy="11" r="4.5"/><circle cx="30" cy="11" r="4.5"/><circle cx="39" cy="20" r="4.5"/></g>',
  drive:'<path fill="#ff7a5c" d="M4 31V23L14 21 20 12H34L40 22 45 25V33H4Z"/><circle cx="14" cy="34" r="6" fill="#354559"/><circle cx="35" cy="34" r="6" fill="#354559"/>',
  beam:'<path fill="#b87549" d="M3 45 17 31 22 36 9 47Z"/><path d="M17 33Q10 18 24 11M21 36Q35 36 37 24" stroke="#ffda84" stroke-width="4.5"/><path fill="#97f8dc" d="M36 3 45 12 35 23 26 14Z"/>',
  photo:'<path fill="#9fc6e0" d="M4 13H14L18 7H30L34 13H44V40H4Z"/><circle cx="24" cy="26" r="9" fill="#274a63"/><circle cx="24" cy="26" r="4" fill="#8edcff"/>',
  god:'<circle cx="24" cy="29" r="16" fill="#53addd"/><path fill="#9ae996" d="M12 25 24 18 33 23 29 31 20 33 15 39 10 33Z"/><path fill="#ffe386" d="M27 1 16 17H24L20 27 35 11H26Z"/>',
  skip:'<path fill="#8edcff" d="M6 8 26 24 6 40ZM28 8H38V40H28Z"/>',
  stop:'<path fill="#ff9c8a" d="M10 10H38V38H10Z"/>'
 }
 const art=name=>()=>'<svg viewBox="0 0 48 48"><g fill="none" stroke="#10293d" stroke-width="1.45" stroke-linejoin="round">'+icons[name]+'</g></svg>'
 function open(){
  if(!active)hide()
  saved.met=true;keep()
  const act=run=>()=>{menu(false);run()}
  menu(true);$('menu').close()
  itemDial.show({title:'Lessons',detail:'Learn by doing',exit:()=>menu(false),items:[
   ...(active?[
    {name:'Skip this step',note:active.name,art:art('skip'),choose:act(skip)},
    {name:'Stop lesson',note:active.name,art:art('stop'),choose:act(quit)}]:[]),
   ...list.filter(l=>l!==active).map(l=>{
    const why=blocked(l)
    return {name:l.name,note:why||l.note,disabled:!!why,art:art(l.icon),readState:()=>saved.done.includes(l.id)?'Done':null,choose:act(()=>start(l.id))}
   })]})
 }
 next.onclick=()=>active?skip():open()
 stop.onclick=quit
 // Say once, on a device that has never seen them, that lessons exist.
 function greet(){
  if(saved.met||active||globalThis.phoneScreen?.on)return
  if(!started||paused||panel||!s.walk||(s.body||0)!==(globalThis.groundId||0)||document.hidden||document.body.classList.contains('questFilm'))return setTimeout(greet,3000)
  saved.met=true;keep()
  say('hint','New here?','Learn to walk, fly and build a house: {LB + RB|Tab|Menu › On foot} › Lessons',16000)
 }
 setTimeout(greet,6000)
 return {
  mark(name,detail){globalThis.signals?.report(name,typeof detail==='object'?detail||{}:{value:detail});if(active){events.push([name,detail]);if(events.length>40)events.shift()}},
  open,start,skip,stop:quit,step,list,
  get active(){return active&&{id:active.id,step:at,of:active.steps.length,ticked:!!ticked}},
  get done(){return [...saved.done]}
 }
})()
$('openLessons').onclick=()=>{menu(false);lessons.open()}
