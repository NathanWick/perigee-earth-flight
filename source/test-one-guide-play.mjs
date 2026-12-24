// The one field guide and the clear view with empty hands, in a running game:
// every way in, placing, adopting, tracking and taking an egg, then what stays
// on the screen with and without a tool. Uses a local server only.
// node source/test-one-guide-play.mjs [http://127.0.0.1:3000] [screenshot directory] [guide|view]
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
const {chromium}=createRequire(import.meta.url)('playwright')
const url=process.argv[2]||'http://127.0.0.1:3000/',shots=process.argv[3],part=process.argv[4]
const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
const p=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:.35}),errors=[]
p.on('pageerror',e=>errors.push(e.stack.slice(0,400)))
await p.addInitScript(()=>{localStorage.setItem('perigee.surface','gpu');localStorage.setItem('perigee.lessons','{"met":true,"done":[]}')})
await p.goto(url)
await p.waitForFunction("typeof started!=='undefined'&&started&&civic.mapped&&!document.getElementById('load')",null,{timeout:60000})
const run=code=>p.evaluate(code),press=async key=>{await p.keyboard.press(key);await frames(3)}
const frames=n=>p.evaluate(n=>new Promise(done=>{const f=()=>n--?requestAnimationFrame(f):done();f()}),n)
const until=test=>p.waitForFunction(test,null,{timeout:20000})
const shot=async n=>{if(shots)await p.screenshot({path:shots+'/'+n+'.png'})}
const open=()=>run("document.getElementById('fieldGuide').open"),card=()=>run("document.querySelector('.fg-focus h3').textContent")
const buttons=()=>run("[...document.querySelectorAll('.fg-act')].map(b=>b.dataset.do)")

if(part!=='view'){
 // Every key that used to open a different animal menu opens the same one.
 for(const key of ['KeyQ','F1','Backquote']){
  await press(key);assert(await open(),key+' opens the field guide')
  assert.equal(await run("document.querySelector('.fg-nav [aria-pressed=true]').textContent"),'Animals')
  await press(key);assert(!await open(),key+' closes it again')
 }
 for(const id of ['animalsPage','guideBook'])assert.equal(await run(`!!document.getElementById('${id}')`),false,'no second animal menu: '+id)
 await run("openPanel('guideBook')");assert(await open(),'older ways in still lead here');await press('Escape')

 await run("fieldGuide.open('animals',3)");assert.equal(await card(),'Red fox')
 assert.deepEqual((await buttons()).length,5,'place, adopt, track, home and egg');await shot('guide')
 const pets=await run('companions.pets.length');await press('KeyF')
 assert.equal(await run('companions.pets.length'),pets+1,'adopted from the guide')
 await run("openPanel('');fieldGuide.open('animals',3)")
 await press('KeyT');assert.match(await run("document.querySelector('.fg-act.fg-marked').textContent"),/Stop tracking/);await press('KeyT')
 await press('KeyG');assert.equal(await run("document.querySelector('.fg-kinds [aria-pressed=true]').textContent"),'Mammals')
 await run("(()=>{const s=document.querySelector('.fg-search input');s.value='penguin';s.dispatchEvent(new Event('input'))})()")
 assert.match(await card(),/penguin/i,'search finds an animal')
 await press('Escape');await run("fieldGuide.open('animals',3)");await press('KeyE')
 assert(!await open());assert.equal(await run('trail.hand'),11,'the egg is in hand')
 await run("trail.select(-1);fieldGuide.open('animals',0)")
 const near=()=>run('trail.nearby().filter(o=>o.type===0).length'),before=await near()
 await press('Enter');assert(!await open(),'placing goes back to the game')
 await until(`trail.nearby().filter(o=>o.type===0).length>${before}`)
 console.log('One field guide: every way in, place, adopt, track, kinds, search and egg passed')
}
if(part!=='guide'){
 const seen=()=>run(`[...document.querySelectorAll('#hud *')].filter(e=>e.id&&e.checkVisibility({visibilityProperty:true,opacityProperty:true})).map(e=>e.id)`)
 const extras=async()=>(await seen()).filter(id=>!/^(belt|tool(None|\d+))$/.test(id))
 await run('trail.select(-1)');await until('clearHands.on');await run('clearNotice()');await frames(4)
 assert.deepEqual(await extras(),[],'only the tool bar stays');await shot('empty-hands')
 // What the player opens still shows, and so does a message.
 await press('Tab');assert((await seen()).includes('padWheel'));await press('Escape')
 await run("notify('Hello')");await frames(2);assert((await seen()).includes('note'));await run('clearNotice()')
 // Any tool brings the screen back, exactly as it was.
 await press('Digit1');await until('!clearHands.on')
 for(const id of ['miniMap','fpsCounter','pause','fieldStatus'])assert((await seen()).includes(id),id+' comes back')
 await run('trail.select(-1)');await until('clearHands.on')
 // The switch in Settings is remembered.
 await run("document.getElementById('clearHands').click()");await until('!clearHands.on')
 assert((await seen()).includes('miniMap'));assert.equal(await run("playerSettings.get('clearHands')"),'0')
 await run("document.getElementById('clearHands').click()");await until('clearHands.on')
 // Driving and flying need their readouts.
 await run("buggy.toggle('buggy')");await until('s.rover&&!clearHands.on');await run("buggy.toggle('buggy')")
 console.log('Empty hands: tool bar only, wheel, messages, tools, the switch and driving passed')
}
assert.deepEqual(errors,[]);await browser.close()
