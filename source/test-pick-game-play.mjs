// Choosing and restarting games and simulations from Settings, in the running
// game: with keys, a small screen, and from inside a simulation.
// node source/test-pick-game-play.mjs [http://127.0.0.1:3000] [folder for pictures]
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)('playwright')
const url=process.argv[2]||'http://127.0.0.1:3000',out=process.argv[3]
const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
const ready="typeof started!=='undefined'&&started&&!paused&&document.readyState==='complete'&&!!alpine.hydro?.()"
async function visit(path,options={viewport:{width:1280,height:720}}){
 const c=await browser.newContext(options),p=await c.newPage();p.errors=[]
 p.on('pageerror',e=>p.errors.push(e.message))
 await p.addInitScript(()=>localStorage.setItem('perigee.lessons','{"met":true,"done":[]}'))
 await p.goto(url+path);await p.waitForFunction(ready,null,{timeout:90000});return p
}
const shot=(p,n)=>out&&p.screenshot({path:out+'/'+n+'.png'})
const settings=async p=>{await p.evaluate('openSettings()');await p.waitForFunction("playMenu.current==='optionsPage'")}
const dial=p=>p.evaluate("[...document.querySelectorAll('#dialChoices button')].map(b=>b.getAttribute('aria-label').split(' · ')[0])")
// Turns the dial to a choice and takes it, the way a click does.
const take=async(p,name)=>{await p.waitForFunction(n=>[...document.querySelectorAll('#dialChoices button')].some(b=>b.getAttribute('aria-label').startsWith(n)),name,{timeout:15000});await p.evaluate(n=>[...document.querySelectorAll('#dialChoices button')].find(b=>b.getAttribute('aria-label').startsWith(n)).click(),name)}
const active=p=>p.evaluate('games.active')
let p=await visit('/')
await p.keyboard.press('Escape',{delay:60});await p.waitForFunction("playMenu.current==='optionsPage'")
assert(!await p.isVisible('#restartGame'),'nothing to restart yet');await shot(p,'settings-before')
// Back from the dial is Settings again, and Settings closes to the game.
await p.click('#pickGame');await p.waitForFunction('itemDial.active');await shot(p,'dial')
assert((await dial(p)).includes('Simulations'))
await p.keyboard.press('Escape',{delay:60});await p.waitForFunction("!itemDial.active&&$('menu').open&&playMenu.current==='optionsPage'&&paused")
await p.click('#pickGame');await take(p,'Built-in games');await p.waitForTimeout(300);await shot(p,'built-in');await take(p,'Distance dash');await p.waitForTimeout(300);await take(p,'')
await p.waitForFunction('games.active&&!paused');assert.equal((await active(p)).id,'dash')
await p.waitForTimeout(4000);const left=(await active(p)).left
await settings(p);assert.equal(await p.textContent('#restartGame'),'Start over');await shot(p,'settings-playing')
await p.click('#restartGame');await p.waitForFunction('games.active&&!paused');assert((await active(p)).left>left,'from the beginning')
await p.evaluate('games.stop()');await settings(p);assert.equal(await p.textContent('#restartGame'),'Play again')
await p.click('#restartGame');await p.waitForFunction("games.active?.id==='dash'&&!paused");await p.evaluate('games.stop()')
// From God mode, the game begins on the ground and not under the camera.
await p.evaluate('godMode.enter()');await p.waitForFunction('godMode.active');await settings(p);await p.click('#restartGame')
await p.waitForFunction('games.active&&!godMode.active&&!paused',null,{timeout:15000});await p.evaluate('games.stop()')
// Into a simulation, start it over, and out again.
await settings(p);await p.click('#pickGame');await take(p,'Simulations');await take(p,'The Tri-State Tornado');await p.waitForTimeout(400);await shot(p,'roles')
const roles=await dial(p);assert(roles.length>=2,String(roles))
await Promise.all([p.waitForURL(/sim=tristate/,{timeout:60000}),take(p,roles[1])]);await p.waitForFunction(ready+'&&!!games.active',null,{timeout:90000})
const role=new URL(p.url()).searchParams.get('as');assert.equal((await active(p)).mode,role)
await settings(p);await shot(p,'settings-simulation');assert.equal(await p.textContent('#restartGame'),'Start over')
await p.evaluate('window.stale=true');await p.click('#restartGame');await p.waitForFunction('!window.stale',null,{timeout:60000})
await p.waitForFunction(ready+'&&!!games.active',null,{timeout:90000});assert.equal((await active(p)).mode,role,'the same part again')
await settings(p);await p.click('#pickGame');await take(p,'Built-in games');await p.waitForTimeout(300);await take(p,'Distance dash');await p.waitForTimeout(300)
await Promise.all([p.waitForURL(u=>!u.searchParams.has('sim'),{timeout:60000}),take(p,'')]);await p.waitForFunction(ready+"&&games.active?.id==='dash'",null,{timeout:90000})
assert(!await p.evaluate('globalThis.simWorld'),'an ordinary game is played in the own world')
assert.deepEqual(p.errors,[]);await p.context().close()
// A game with a world of its own: started over there, and back home after it.
p=await visit('/')
await p.evaluate(()=>{const g=JSON.parse(JSON.stringify(gameList.find(g=>g.id==='dash')));Object.assign(g,{id:'draft',name:'Far dash',solo:true,place:{at:[46.5,8.1]}});localStorage.setItem('nmc.gameDraft',JSON.stringify(g))})
await p.goto(url+'/?game=draft');await p.waitForURL(/world=own/,{timeout:90000});await p.waitForFunction(ready+'&&!!games.active',null,{timeout:90000})
await settings(p);assert.equal(await p.textContent('#restartGame'),'Start over');await p.evaluate('window.stale=true');await p.click('#restartGame')
await p.waitForFunction('!window.stale',null,{timeout:60000});await p.waitForFunction(ready+'&&!!games.active',null,{timeout:90000})
await p.evaluate('games.open()');await Promise.all([p.waitForURL(u=>!u.searchParams.has('world'),{timeout:60000}),take(p,'Leave game')])
assert.deepEqual(p.errors,[]);await p.context().close()
// A controller: down to the first button, A for the dial, B back, and Start over.
p=await visit('/')
await p.evaluate("window.game={index:0,id:'DualSense',mapping:'standard',connected:true,timestamp:1,axes:[0,0,0,0],buttons:Array.from({length:18},()=>({pressed:false,value:0}))};Object.defineProperty(navigator,'getGamepads',{value:()=>[game]})")
const push=async n=>{for(const on of [true,false]){await p.evaluate(([n,on])=>{game.buttons[n]={pressed:on,value:+on};game.timestamp++},[n,on]);await p.waitForTimeout(220)}}
await push(13);await p.evaluate("games.start('dash')");await p.waitForTimeout(5000);await settings(p);await p.waitForTimeout(400)
for(let i=0;i<12&&await p.evaluate("document.activeElement.id")!=='pickGame';i++)await push(5)
assert.equal(await p.evaluate('document.activeElement.id'),'pickGame');await shot(p,'pad');await push(0);await p.waitForFunction('itemDial.active',null,{timeout:5000})
await push(1);await p.waitForFunction("!itemDial.active&&$('menu').open",null,{timeout:5000});await p.waitForTimeout(300)
for(let i=0;i<40&&await p.evaluate("document.activeElement.id")!=='restartGame';i++)await push(5)
const before=(await active(p)).left;await push(0);await p.waitForFunction('!paused&&games.active');assert((await active(p)).left>before,'started over with the controller')
assert.deepEqual(p.errors,[]);await p.context().close()
// A phone.
p=await visit('/',{viewport:{width:390,height:760},hasTouch:true,isMobile:true});await settings(p);await p.evaluate("games.start('dash');games.settings()");await shot(p,'phone')
for(const id of ['#pickGame','#restartGame']){const b=await p.locator(id).boundingBox();assert(b.x>=0&&b.x+b.width<=390&&b.height>=40,id+JSON.stringify(b))}
await p.tap('#pickGame');await p.waitForFunction('itemDial.active');await shot(p,'phone-dial')
assert.deepEqual(p.errors,[]);await browser.close()
console.log('Games and simulations are chosen and started over from Settings')
