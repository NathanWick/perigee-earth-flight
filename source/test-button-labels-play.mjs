// Check every button label in a running game: pressing the button it names on
// the controller must do the same as clicking the control it stands on.
// node source/test-button-labels-play.mjs [http://127.0.0.1:3000] [part/parts]
// Set PAD to a controller's name to try another one, PLACES to a list of
// screens, and LIST=1 to print every label.
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)('playwright')
const url=process.argv[2]||'http://127.0.0.1:3000/',[part,parts]=(process.argv[3]||'0/1').split('/').map(Number)
const name=process.env.PAD||'DualSense Wireless Controller'

// Each screen starts from standing outside with empty hands.
const page=id=>`menu(true);playMenu.page('${id}',null,true)`
const god=code=>`godMode.enter();${code}`
const tile=(tab,list,i)=>god(`document.querySelector('${tab}').click();document.querySelector('${list}').children[${i}].click()`)
const places={
 menu:'menu(true)',
 ...Object.fromEntries(['optionsPage','worldFiles','accountPage','changesPage','controlsPage','gearPage','worldTools','weatherPage','waterPage','labPage','eventPage'].map(id=>[id,page(id)])),
 dialWorld:"menu(true);playMenu.page('worldTools')",
 ...Object.fromEntries(['reserves','atlas','bonds','party','hangar'].map(id=>[id,`openPanel('${id}')`])),
 zoo:'park.directory()',craft:"fieldcraft.reward(1,20);fieldcraft.key('KeyZ')",pack:"document.getElementById('packOpen').click()",
 sky:"document.getElementById('skyButton').click()",inspector:"document.getElementById('adminButton').click()",studio:"document.getElementById('studioLaunch').click()",
 fieldGuide:'fieldGuide.open()',equipment:'gear.open()',lessons:'lessons.open()',landing:'s.walk=false;s.landed=false;s.h=900;s.v=60;landingSpeed.open()',
 standing:'',hoe:'garden.onFoot()',seeds:"garden.onFoot();document.querySelector('#farmSeeds').click()",
 god:god(''),godDisasters:god("document.querySelector('#disasters').click()"),godTerrain:god("document.querySelector('#earthTools').click()"),
 godWorld:god("document.querySelector('#godWorld').click()"),godNature:god("document.querySelector('#gardening').click()"),
 godSeeds:god("document.querySelector('#gardening').click();document.querySelector('#farmSeeds').click()"),
 godDig:tile('#earthTools','#godTools',0),godLevel:tile('#earthTools','#godTools',2),godRiver:tile('#earthTools','#godTools',5),
 godMeteor:tile('#disasters','#eventTiles',0),godNuclear:tile('#disasters','#eventTiles',1),godTornado:tile('#disasters','#eventTiles',5),
 godPlan:tile('#disasters','#eventTiles',0)+";worldEvents.add([400,300],()=>{});worldEvents.select(5);worldEvents.add([900,300],()=>{})",
 godPin:tile('#disasters','#eventTiles',0)+";worldEvents.add([400,300],()=>{});worldEvents.select(5);worldEvents.add([900,300],()=>{});worldEvents.pick([0,0],()=>{})",
 godMap:'godMode.enter(null,true)'
}
// These start a cast, a recording or a cut at the aim point. What they do
// depends on the ground under the pointer, so only the key itself is read.
const aimed=['eventWatch','eventNow','eventGround','godApply','farmPlant','fixSpeak','godFlow','godUndo','eventUndo','eventEnd']
// These do the same on every screen, so pressing them once is enough.
const once=['pause','dialMenu','miniOpen','godSettings','godSitesToggle','godBack','godHome'],pressed=new Set()
// The choice these step through is kept, so the two ways end one step apart.
const steppers=['godClouds','eventSpeed','eventHarm','eventCount','eventOrder','eventRate','eventMap']
const keys={A:0,B:1,X:2,Y:3,LB:4,RB:5,LT:6,RT:7,View:8,Create:8,Start:9,Options:9,L3:10,R3:11,'↑':12,'↓':13,'←':14,'→':15,Touchpad:17,
 '×':0,'○':1,'□':2,'△':3,L1:4,R1:5,L2:6,R2:7}

const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
const p=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:.35}),errors=[]
let now='',checked=0,failed=0
p.on('pageerror',e=>errors.push(now+': '+e.message))
await p.addInitScript(id=>{
 localStorage.setItem('perigee.surface','gpu')
 localStorage.setItem('perigee.lessons','{"met":true,"done":[]}')
 // Empty hands clear the screen, and with it the labels this reads.
 localStorage.setItem('nmc.setting.clearHands','0')
 window.confirm=()=>false
 // Draw only when asked: a software renderer spends the whole run on frames.
 window.frames_=1e9;let held
 const raf=window.requestAnimationFrame.bind(window)
 window.requestAnimationFrame=f=>f.name==='loop'?raf(t=>{if(frames_>0){frames_--;f(t)}else held=f}):raf(f)
 window.draws=n=>{frames_=n;if(held){const f=held;held=null;requestAnimationFrame(f)}}
 const pad={index:0,id,mapping:'standard',axes:[0,0,0,0]}
 window.hold=(...k)=>pad.buttons=Array.from({length:18},(_,i)=>({pressed:k.includes(i),value:+k.includes(i)}))
 hold()
 Object.defineProperty(navigator,'getGamepads',{value:()=>[pad]})
},name)
await p.goto(url)
await p.waitForFunction("typeof started!=='undefined'&&started&&typeof pocketPhone!=='undefined'&&document.readyState==='complete'",null,{timeout:90000})
const steps=async n=>{await p.evaluate(n=>draws(n),n);await p.waitForFunction('frames_<=0',null,{timeout:30000})}
const until=async(test,most)=>{for(let i=0;i<most&&!await p.evaluate(test);i+=4)await steps(4)}
const press=async(...k)=>{await p.evaluate(k=>hold(...k),k);await steps(1);await p.evaluate(()=>hold());await steps(1)}
async function enter(code){
 await p.evaluate(()=>{
  hold();padText.dismiss();if(earthStudio.active)document.getElementById('quitStudio').click()
  // A wheel closes through its own Back, which can reopen what was under it.
  for(let i=0;i<9&&document.querySelector('dialog[open]');i++)for(const d of document.querySelectorAll('dialog[open]'))
   if(d.id==='itemDial')document.getElementById('dialBack').click();else if(d.id==='menu')menu(false);else d.close()
  if(godMode.active)godMode.leave()
  if(document.getElementById('menu').open||paused)menu(false)
  if(panel)openPanel('');playControls.close();if(garden.walking)garden.onFoot();pad.closeWheel()
  const layout=document.getElementById('powerLayout');layout.selectedIndex=0;layout.onchange()
  s.landed=true;s.h=0;s.v=0;s.wings=false;s.jump=0;s.walk=true;trail.select(-1)
 })
 await steps(2)
 if(await p.evaluate('godMode.active'))await until('!godMode.active',80)
 const why=await p.evaluate(code=>{try{(0,eval)(code)}catch(e){return e.message}},code)
 if(why)errors.push(now+': '+why)
 await steps(3)
 if(code.startsWith('godMode')){await until('!godMode.moving',80);await steps(2)}
 // Wake the controller labels without pressing anything that acts.
 await press(16);await p.evaluate(()=>{buttonLabels.collect();buttonLabels.refresh()})
}
const labels=()=>p.evaluate(()=>{
 for(const e of document.querySelectorAll('[data-at]'))e.removeAttribute('data-at')
 const top=document.elementFromPoint(innerWidth/2,innerHeight/2)?.closest('dialog[open]')||[...document.querySelectorAll('dialog[open]')].pop()||document.body
 return [...top.querySelectorAll('[data-button]')].filter(e=>e.checkVisibility({visibilityProperty:true,opacityProperty:true})&&!e.disabled).map((e,i)=>{
  e.dataset.at=i
  return {at:i,id:e.id,key:e.dataset.button,text:(e.dataset.word||e.innerText||e.getAttribute('aria-label')||'').replace(/\s+/g,' ').trim().slice(0,30)}
 })
})
// What is on screen, without words and numbers that move by themselves.
const state=()=>p.evaluate(()=>JSON.stringify([...document.querySelectorAll('dialog[open]')].map(d=>d.id).join()==='menu'?{menu:document.getElementById('title')?.textContent,items:[...document.querySelectorAll('#menu [id]')].filter(e=>e.checkVisibility()).map(e=>e.id)}:{
 open:[...document.querySelectorAll('dialog[open]')].map(d=>d.id||d.className),panel,paused,god:godMode.active,armed:godMode.armed,garden:!!garden.walking,choosing:!!garden.choosing,tool:trail.selected,
 heading:['title','godSection','godParent','dialTitle','packetPage','eventCount','eventHarm','eventSpeed','eventOrder','eventRate','godRadius'].map(id=>document.getElementById(id)).filter(e=>e?.checkVisibility()).map(e=>e.textContent),
 pressed:[...document.querySelectorAll('[id][aria-pressed=true]')].filter(e=>e.checkVisibility()).map(e=>e.id),
 shown:[...document.querySelectorAll('dialog[open] [id],#drawer [id],#godBar [id],#chart [id]')].filter(e=>e.checkVisibility()).map(e=>e.id)
}))
// God mode flies in and out, which takes longer than opening a menu.
const settle=async()=>{await steps(3);await p.waitForTimeout(120);await until('!godMode.moving',80);await steps(1)}
const wanted=Object.entries(places).filter(([n],i)=>process.env.PLACES?process.env.PLACES.split(',').includes(n):i%parts===part)
try{
 for(const [place,code] of wanted){
  now=place;await enter(code)
  const all=await labels()
  if(process.env.LIST)console.log(place+': '+all.map(l=>l.text+' ['+l.key+']').join(', '))
  if(!all.length){failed++;console.log(place+' names no button at all')}
  for(const l of all){
   const chord=(l.key==='← →'?'→':l.key==='↑ ↓'?'↑':l.key).split(' + ').map(k=>keys[k])
   checked++
   if(chord.includes(undefined)){failed++;console.log(place+' · '+l.text+' names an unknown button '+l.key);continue}
   if(aimed.includes(l.id)||once.includes(l.id)&&pressed.has(l.id+l.key))continue
   pressed.add(l.id+l.key)
   const seen=[]
   for(const way of ['click','press']){
    await enter(code)
    const before=await state()
    await labels()
    if(way==='click')await p.evaluate(at=>document.querySelector('[data-at="'+at+'"]')?.click(),l.at)
    else await press(...chord)
    await settle()
    const after=await state()
    seen.push(after===before?'nothing':after)
   }
   if(steppers.includes(l.id)?seen.includes('nothing'):seen[0]!==seen[1]){
    failed++
    const [a,b]=seen.map(x=>x==='nothing'?{}:JSON.parse(x)),differ=Object.keys({...a,...b}).filter(k=>JSON.stringify(a[k])!==JSON.stringify(b[k]))
    console.log(place+' · '+l.text+' ['+l.key+'] differs: '+differ.map(k=>k+' click '+JSON.stringify(a[k])?.slice(0,160)+' press '+JSON.stringify(b[k])?.slice(0,160)).join('\n   '))
   }else if(seen[0]==='nothing')console.log(place+' · '+l.text+' ['+l.key+'] changed nothing either way')
  }
 }
}finally{await browser.close()}
console.log(checked+' labels checked, '+failed+' wrong')
if(errors.length)console.log('Page errors:\n'+[...new Set(errors)].join('\n'))
if(failed||errors.length)process.exitCode=1
