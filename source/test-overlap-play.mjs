// Open every kind of on-screen notice and panel in a running game and fail if
// two of them cover each other or leave the screen.
// node source/test-overlap-play.mjs [http://127.0.0.1:3000] [screenshot directory] [screen name]
// PAD="DualSense Wireless Controller" plays with that controller, which adds its
// buttons to the labels.
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)('playwright')
const url=process.argv[2]||'http://127.0.0.1:3000/',shots=process.argv[3],only=process.argv[4]
const screens={desktop:{viewport:{width:1920,height:1080}},laptop:{viewport:{width:1280,height:720}},window:{viewport:{width:1000,height:640}},
 phone:{viewport:{width:844,height:390},hasTouch:true,isMobile:true},upright:{viewport:{width:390,height:844},hasTouch:true,isMobile:true}}

// Everything below runs in the page.
function helpers(){
 const show=(id,text)=>{const e=document.getElementById(id);if(text!=null)e.textContent=text;e.hidden=false;return e}
 const html=(id,text)=>{const e=document.getElementById(id);e.innerHTML=text;e.hidden=false;return e}
 // Notices that depend on the weather, a quest or an animal, filled with
 // their usual words.
 window.notices={
  lesson(){lessons.start('house')},
  game(){games.start('hunt');signals.report('animal',{outcome:'killed',by:'player',pet:false,sex:'male',stage:'adult',points:13,mass:210,label:'Red deer stag, 6 by 7'})},
  update(){show('updateNotice').classList.add('shown')},
  fps(){show('pacing')},
  speed(){document.querySelector('#speedometer span').textContent='145,000 mph · 8.5× the Space Station'},
  events(){html('eventStrip','<p>Running events<span>3.1 ms · worst 9</span></p><p><b>Kaibab flood</b><span>12 min</span></p><p><b>Tornado</b><span>held</span></p>')},
  pace(){show('timePace','1 day/sec · Resume 1×')},
  quest(){const e=show('questArrow');e.querySelector('i').hidden=false;e.lastElementChild.textContent='Tortoise survey · 412 m'},
  waypoint(){show('fieldCompass')},
  market(){const e=show('marketTask');e.dataset.stage='shop';e.querySelector('.mt-step').textContent='Get the milk';e.querySelector('ul').innerHTML='<li>1<b>Milk</b><small>Aisle 3</small></li>'.repeat(4)},
  titan(){html('titanName','<strong>Cairn</strong><span>The Walking Mountain  ·  1,180 m tall</span>')},
  strike(){show('incoming','LIGHTNING  ·  MOVE!  1.4 s')},
  whale(){show('whaleCall','🐋  Humpback whale nearby  ·  ↗  120 m  ·  18 m deep')},
  zoom(){show('lensValue','2.0×')},
  storm(){html('severe','Thunderstorm  ·  Lv 4<small>2:10 so far, until you change it</small>');html('worldActivity','<b>River inlet · 721 m NE +2</b><small>0:45 so far</small><b>Smoke</b><small>1:10 so far, about 5:20 left</small>')},
  clock(){playControls.toggle('clockPanel')},
  animal(){const e=show('fieldCard');document.getElementById('fieldName').textContent='Mule deer';document.getElementById('fieldState').textContent='Grazing · Calm';document.getElementById('fieldFacts').textContent='Adult · 84 kg · Follows the herd'
   document.getElementById('fieldMeters').innerHTML='<div class="fieldRow"><svg viewBox="0 0 24 24"></svg><span>Food</span><strong>60%</strong><div class="fieldTrack"><i></i></div></div>'.repeat(4)},
  race(){show('lapHud');document.getElementById('lapTime').textContent='01:12.40';document.getElementById('lapScore').textContent='Gate 4 / 12 · Best 01:09.10'},
  hose(){const e=document.getElementById('hoseAction');if(e){e.hidden=false;e.textContent='Pick up hose · F'}},
  titanHand(){show('palmAction');show('climbAction','Travel to heel · 6')},
  damage(){show('vitals')},
  landing(){show('landingSpeed')},
  disaster(){html('eventLive','<output id="eventReadout">Tornado · EF4 · 2 min 10 s</output><button id="eventStop">Stop</button>')},
  basin(){show('basinMeter')},
  trip(){const e=show('tripCard');e.querySelector('[data-show=name]').textContent='Zoo tour';e.querySelector('[data-show=left]').textContent='2.4 km to go';e.querySelector('[data-show=see]').textContent='Left: Mountain sheep  ·  Right: Aurora reindeer';e.querySelector('[data-show=keys]').textContent='G  Stop'},
  message(){show('godMessage','Undid the last cut').classList.add('shown')}
 }
 const label=e=>e.id?'#'+e.id:(e.closest('[id]')?.id||'')+' '+e.tagName.toLowerCase()+'.'+e.className
 const painted=(e,c)=>{
  if(e.matches('button,input,select,canvas,img,output,#fieldCompass,#titanName'))return true
  const a=/rgba?\(([^)]+)\)/.exec(c.backgroundColor)?.[1].split(/[ ,/]+/)
  return a&&(a.length<4||+a[3]>.02)||c.backgroundImage!=='none'||parseFloat(c.borderTopWidth)>0&&c.borderTopStyle!=='none'||
   [...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())
 }
 // World views, aiming marks and full-screen layers are meant to be covered.
 const scenery='#gpu,#projected,#alpine,#space,#pocketGlass,#shade,#wheelShield,#load,script,style,#marketCaption,#godPan,#godPins,#divineArms,#aim,#jointPins,.postTarget,#costRects,#godRing,#godTarget,#questFilm,#dialCore,#pressTag'
 window.overlaps=()=>{
  const list=[]
  const walk=(e,alpha)=>{
   if(e.hidden||e.matches(scenery))return
   const c=getComputedStyle(e)
   if(e.hasAttribute('data-crowded')||c.display==='none'||(alpha*=e.getAnimations().length?1:+c.opacity)<.05)return
   const r=e.getBoundingClientRect()
   // A list that scrolls shows only the part inside its frame.
   if(c.visibility!=='hidden'&&r.width>1&&r.height>1&&painted(e,c)){list.push([label(e),r]);return}
   for(const k of e.children)walk(k,alpha)
  }
  for(const e of document.body.children)if(e.tagName!=='DIALOG')walk(e,1)
  const bad=[]
  list.forEach(([a,p],i)=>{
   if(p.left<-3||p.top<-3||p.right>innerWidth+3||p.bottom>innerHeight+3)bad.push(a+' leaves the screen ['+[p.left,p.top,p.right,p.bottom].map(Math.round)+']')
   for(const [b,q] of list.slice(i+1)){
    const w=Math.min(p.right,q.right)-Math.max(p.left,q.left),h=Math.min(p.bottom,q.bottom)-Math.max(p.top,q.top)
    if(w>2&&h>2)bad.push(a+' × '+b+' '+Math.round(w)+'×'+Math.round(h))
   }
  })
  return {bad,waiting:[...document.querySelectorAll('[data-crowded]')].map(e=>e.id)}
 }
}
// What the player is doing. Each starts from standing outside, empty-handed.
const places={
 standing:'',laser:'trail.select(8)',shovel:'trail.select(6)',rifle:'trail.select(4)',wings:'s.wings=true;s.jump=3',
 diagnostics:'trail.select(14)',hoe:'garden.onFoot()',seeds:"garden.onFoot();garden.key('KeyQ')",
 log:"fieldcraft.reward(1,20);fieldcraft.key('KeyZ');makelog.click()",
 driving:"buggy.toggle('truck')",
 water:"waterLab.active||handlers.Period()",
 ship:"s.walk=false;s.landed=true",flying:"s.walk=false;s.landed=false;s.h=900;s.v=60",orbit:"s.walk=false;s.landed=false;s.h=400000;s.v=7000",
 travel:"openPanel('reserves',true)",planets:"openPanel('atlas',true)",pets:"openPanel('bonds',true)",
 god:'godMode.enter()',terrain:"godMode.enter();document.querySelector('#godTabs button').click()",
 wheel:'',sandbox:"fieldStation.visit('race')",
}
const alone=['lesson','update','fps','events','pace','quest','waypoint','market','titan','strike','whale','zoom','storm','clock','animal','race','hose','titanHand','damage']
const outside=[...alone.map(n=>[n]),['lesson','fps','storm'],['lesson','clock','fps'],['speed','quest','update','storm'],['waypoint','quest','update','titan'],['animal','fps','lesson','events'],
 ['market','lesson','fps','events'],['pace','waypoint','race'],['strike','titan','titanHand','damage'],['lesson','animal','clock','events','quest','update','storm']]
const god=[['lesson'],['disaster'],['basin'],['message'],['update'],['lesson','disaster','basin','message','update']]
const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
let failed=0,checked=0
const found=new Map(),errors=[]
async function run(name,options){
 const c=await browser.newContext(options),p=await c.newPage()
 p.on('pageerror',e=>errors.push(name+': '+e.stack.slice(0,300)))
 if(process.env.PAD)await p.addInitScript(id=>{
  const pad={index:0,id,mapping:'standard',axes:[0,0,0,0]}
  window.hold=(...k)=>pad.buttons=Array.from({length:18},(_,i)=>({pressed:k.includes(i),value:+k.includes(i)}))
  hold();Object.defineProperty(navigator,'getGamepads',{value:()=>[pad]})
 },process.env.PAD)
 // Draw only when asked: a software renderer spends the whole run on frames.
 await p.addInitScript(()=>{
  localStorage.setItem('perigee.surface','gpu')
  localStorage.setItem('perigee.lessons','{"met":true,"done":[]}')
  // Empty hands clear the screen, which would hide what this looks for.
  localStorage.setItem('nmc.setting.clearHands','0')
  window.frames_=1e9;let held
  const raf=window.requestAnimationFrame.bind(window)
  window.requestAnimationFrame=f=>f.name==='loop'?raf(t=>{if(frames_>0){frames_--;f(t)}else held=f}):raf(f)
  window.draws=n=>{frames_=n;if(held){const f=held;held=null;requestAnimationFrame(f)}}
 })
 await p.goto(url)
 await p.waitForFunction("typeof started!=='undefined'&&started&&typeof pocketPhone!=='undefined'&&document.readyState==='complete'",null,{timeout:90000})
 await p.evaluate(helpers)
 const steps=async n=>{await p.evaluate(n=>draws(n),n);await p.waitForFunction('frames_<=0',null,{timeout:30000})}
 for(const [place,enter] of Object.entries(places)){
  if(process.env.PLACES&&!process.env.PLACES.split(',').includes(place))continue
  await p.evaluate(()=>{
   if(globalThis.godMode?.active)godMode.leave()
   if(panel)openPanel('')
   if(paused)toggleMenu()
   for(const d of document.querySelectorAll('dialog[open]'))d.close()
   if(garden.walking)garden.onFoot();if(waterLab.active)waterLab.exit()
   pad.closeWheel()
   if(s.rover)buggy.toggle();s.landed=true;s.h=0;s.v=0;s.wings=false;s.jump=0
   s.walk=true;trail.select(-1)
  })
  const why=await p.evaluate(code=>{try{(0,eval)(code)}catch(e){return e.message}},enter)
  if(why)errors.push(name+' '+place+': '+why)
  if(place==='wheel'){if(options.isMobile)continue;await p.keyboard.press('Tab')}
  await steps(3)
  // A press that does nothing by itself brings the controller labels up.
  if(process.env.PAD){await p.evaluate(()=>hold(16));await steps(2);await p.evaluate(()=>hold());await steps(2)}
  await p.waitForTimeout(320)
  const inGod=place==='god'||place==='terrain'
  for(const group of [[],...inGod?god:outside]){
   const r=await p.evaluate(group=>{
    const before=new Map([...document.querySelectorAll('[id]')].map(e=>[e,e.hidden]))
    for(const n of group)notices[n]()
    dispatchEvent(new Event('resize'));globalThis.hudRoom?.arrange()
    const r=overlaps()
    window.undo=()=>{document.querySelector('#speedometer span').textContent='';lessons.stop?.();playControls.close();for(const [e,h] of before)if(e.hidden!==h&&!e.closest('dialog'))e.hidden=h}
    return r
   },group)
   checked++
   const base=found.get(name+place)||[]
   if(!group.length)found.set(name+place,r.bad)
   // The page keeps running. Nothing may drift back over something else.
   if(group.length!==1&&!r.bad.length){
    await p.waitForTimeout(260)
    r.bad=await p.evaluate(()=>overlaps().bad.map(b=>b+' (after a moment)'))
   }
   const bad=group.length?r.bad.filter(b=>!base.includes(b)):r.bad
   if(process.env.WAITING&&r.waiting.length)console.log('waiting: '+[name,place,group.join('+'),r.waiting].join(' : '))
   if(bad.length){failed++;console.log([name,place,group.join('+')||'as it is'].join(' · ')+'\n   '+bad.join('\n   '))}
   if(shots&&(!group.length||bad.length||group.length>3))await p.screenshot({path:[shots+'/'+name,place,group.join('+')||'plain'].join('-')+'.jpg',type:'jpeg',quality:70})
   await p.evaluate('undo()')
  }
 }
 await c.close()
}
try{await Promise.all(Object.entries(screens).filter(([n])=>!only||n===only).map(([n,o])=>run(n,o)))}
finally{await browser.close()}
console.log(checked+' screens checked, '+failed+' with something covered')
if(errors.length)console.log('Page errors:\n'+errors.join('\n'))
if(failed||errors.length)process.exitCode=1
