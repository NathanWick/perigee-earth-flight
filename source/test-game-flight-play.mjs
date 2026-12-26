// The suit stays on the ground in games and simulations, and the switch.
// node source/test-game-flight-play.mjs [http://127.0.0.1:3000] [folder for pictures]
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)('playwright')
const url=process.argv[2]||'http://127.0.0.1:3000',out=process.argv[3]
const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
async function visit(path){
 const c=await browser.newContext({viewport:{width:1280,height:720}}),p=await c.newPage();p.errors=[]
 p.on('pageerror',e=>p.errors.push(e.message))
 await p.addInitScript(()=>localStorage.setItem('perigee.lessons','{"met":true,"done":[]}'))
 await p.goto(url+path)
 await p.waitForFunction("typeof started!=='undefined'&&started&&!paused&&document.readyState==='complete'&&!!alpine.hydro?.()",null,{timeout:90000})
 return p
}
const shot=(p,n)=>out&&p.screenshot({path:out+'/'+n+'.png'})
// Two taps as quick as a finger's, whatever the frame rate.
const twice=async p=>{await p.evaluate(()=>{for(let i=0;i<2;i++){dispatchEvent(new KeyboardEvent('keydown',{code:'Space',key:' ',bubbles:true}));dispatchEvent(new KeyboardEvent('keyup',{code:'Space',key:' ',bubbles:true}))}});await p.waitForTimeout(500)}
const landed=p=>p.waitForFunction('!s.wings&&!(s.jump>0)',null,{timeout:60000})
const guide=p=>p.evaluate(()=>[...document.querySelectorAll('kbd')].filter(e=>/Space ×2/.test(e.textContent)&&e.checkVisibility()).length)
let p=await visit('/')
await twice(p);assert(await p.evaluate('s.wings'),'outside a game it flies')
// Up in the air when a game begins: down again.
await p.evaluate("games.start('dash')");await p.waitForTimeout(600)
assert(await p.evaluate('s.gliding||!s.wings'),'the game brings the player down')
await p.keyboard.down('Space');await p.waitForTimeout(600);assert(await p.evaluate('s.gliding||!s.wings'),'Space does not lift off again');await p.keyboard.up('Space')
await landed(p);await p.waitForTimeout(500)
await twice(p);assert(!await p.evaluate('s.wings'),'no flight in a game')
assert.equal(await guide(p),0,'the key guide does not offer it');await shot(p,'game-off')
// The switch on the Games dial, the last before the top.
const press=async(...keys)=>{for(const k of keys){await p.keyboard.press(k,{delay:60});await p.waitForTimeout(500)}}
await landed(p);await p.evaluate('games.open()');await p.waitForTimeout(700);await press('ArrowLeft');await shot(p,'dial')
await press('Enter');await shot(p,'dial-on');assert.equal(await p.evaluate("$('gameFlight').getAttribute('aria-pressed')"),'true')
await press('Escape');await p.waitForFunction('!paused');await p.waitForTimeout(500);await twice(p)
assert(await p.evaluate('s.wings&&!s.gliding&&!!games.active'),'the switch gives it back')
await p.evaluate("$('gameFlight').click()");await landed(p)
await p.evaluate('games.stop()');await p.waitForTimeout(500);await twice(p);assert(await p.evaluate('s.wings'),'and it flies again after the game')
assert.deepEqual(p.errors,[]);await p.context().close()
// A simulation, played as somebody, and the switch there.
p=await visit('/?sim=tristate')
await p.waitForFunction('!!games.active',null,{timeout:90000})
await p.evaluate('vantage.skip?.()');await p.waitForFunction('!vantage.opening',null,{timeout:60000})
await twice(p);await p.waitForTimeout(500)
assert(await p.evaluate('!s.wings&&!!games.active&&!games.active.over'),'no flight, and the story goes on');await shot(p,'sim-off')
await landed(p);await p.evaluate("$('gameFlight').click()");await p.waitForTimeout(500);await twice(p)
assert(await p.evaluate('s.wings&&!!games.active'),'the switch works in a simulation')
const from=await p.evaluate('s.jump');await p.keyboard.down('Space');await p.waitForTimeout(1500);await p.keyboard.up('Space')
assert(await p.evaluate('s.jump')>from+1&&await p.evaluate('!!games.active&&!games.active.over'),'it climbs and stays in the story');await shot(p,'sim-on')
assert.deepEqual(p.errors,[])
await browser.close()
console.log('No suit flight in games and simulations, and a switch for it')
