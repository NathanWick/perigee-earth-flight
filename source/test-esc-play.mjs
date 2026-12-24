// Esc and C in the running game, with a mouse and keyboard.
// node source/test-esc-play.mjs [http://127.0.0.1:3000] [folder for pictures]
// A test browser hands Esc to the page. A real one keeps the press that frees
// the mouse or leaves full screen, so that case is played by letting go of the
// mouse the way the browser does, without the game asking.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)('playwright')
const url=process.argv[2]||'http://127.0.0.1:3000/',out=process.argv[3]
const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
const p=await browser.newPage({viewport:{width:1280,height:720}}),errors=[]
p.on('pageerror',e=>errors.push(e.message))
await p.addInitScript(()=>localStorage.setItem('perigee.lessons','{"met":true,"done":[]}'))
await p.goto(url)
await p.waitForFunction("typeof started!=='undefined'&&started&&!paused&&document.readyState==='complete'",null,{timeout:90000})
const look=()=>p.evaluate(`({paused,menu:$('menu').open,page:playMenu.current,panel,locked:document.pointerLockElement===canvas,
 wings:!!s.wings,jump:s.jump,h:s.h,walk:s.walk,ducking:!!s.ducking,hand:trail.hand})`)
const wait=ms=>p.waitForTimeout(ms),key=(k,ms=60)=>p.keyboard.press(k,{delay:ms})
const settings=async why=>{await p.waitForFunction("$('menu').open",null,{timeout:5000}).catch(()=>{});const q=await look();assert(q.menu&&q.paused&&q.page==='optionsPage',why+' '+JSON.stringify(q))}
const playing=async why=>{const q=await look();assert(!q.menu&&!q.paused,why+' '+JSON.stringify(q))}

// On foot, mouse free. Esc opens and closes, also twice in a row.
for(let i=0;i<3;i++){
 await key('Escape');await settings('Esc on foot');if(out&&!i)await p.screenshot({path:out+'/settings.png'})
 await key('Escape');await playing('Esc closes Settings')
}
// The Back button still leads to the main menu, and Esc closes that.
await key('Escape');await p.click('#optionsPage [data-page=""]')
assert.equal((await look()).page,'');await key('Escape');await playing('Esc closes the main menu')
// P is still the main menu. Settings from there goes back to it.
await key('KeyP');assert.equal((await look()).page,'')
await p.click('#settingsButton');await key('Escape')
assert.deepEqual([(await look()).menu,(await look()).page],[true,'']);await key('Escape');await playing('P menu closed')
// The mouse captured.
const capture=async()=>{
 for(let i=0;i<6&&!(await look()).locked;i++){await p.mouse.click(640,300);await wait(500)}
 assert((await look()).locked,'the view takes the mouse')
}
await capture();await key('Escape');await settings('the page gets Esc');assert(!(await look()).locked)
await key('Escape');await capture()
await p.evaluate('Document.prototype.exitPointerLock.call(document)');await settings('the browser keeps Esc')
await key('Escape');await capture()
await p.evaluate('document.exitPointerLock()');await wait(300);await playing('the game letting go is not Esc')
// Something open closes first.
await key('Tab');await key('Escape');await playing('the wheel closes')
await p.evaluate("openPanel('party',true)");assert((await look()).panel,'a panel opens');await key('Escape')
assert.equal((await look()).panel,'');await playing('a panel closes')
// Full screen, left by the browser and by the game.
await key('KeyF');await wait(500)
if(await p.evaluate('!!document.fullscreenElement')){
 await p.evaluate('document.exitFullscreen()');await settings('leaving full screen');await key('Escape')
 await key('KeyF');await wait(500);await key('KeyF');await wait(500);await playing('F leaves full screen quietly')
}else console.log('Full screen was not available here')

// C crouches on foot and goes down in personal flight, with any tool out.
await key('KeyC');assert((await look()).ducking);await key('KeyC');assert(!(await look()).ducking)
// Two taps count within 350 ms, and a busy machine can hold one back longer.
for(let i=0;i<5&&!(await look()).wings;i++){
 if(i)await wait(1500)
 await key('Space',20);await key('Space',20);await wait(500)
}
assert((await look()).wings,'flying')
const hold=async(k,ms=900)=>{const a=(await look());await p.keyboard.down(k);await wait(ms);await p.keyboard.up(k);const b=await look();await wait(500);return b.walk?b.jump-a.jump:b.h-a.h}
for(const n of ['8','1','5','9','4']){
 await key('Digit'+n);await wait(250)
 assert(await hold('Space',1500)>1,'Space rises')
 const d=await hold('KeyC');assert(d<-.5,'C goes down with tool '+n+' '+d)
}
if(out)await p.screenshot({path:out+'/flying.png'})
assert(await hold('Space',1500)>1);assert(Math.abs(await hold('ControlLeft'))<1,'Ctrl does nothing')
assert(await hold('KeyX')<-.3||(await look()).hand===8,'X still goes down')
await playing('C opens nothing')
await key('Digit0');await wait(3000)

// The ship.
await p.evaluate(`(()=>{s.wings=false;s.walk=false;s.landed=false;s.h=900;s.pos=null;setGeo(s,s.lat,s.lon,s.yaw,900);s.hold=true;s.vel=[0,0,0];s.v=0})()`)
await wait(600)
assert(!(await look()).walk)
const up=await hold('Space'),down=await hold('KeyC',1500);assert(up>0&&down<0,'the ship '+up+' '+down)
await playing('C in the ship');if(out)await p.screenshot({path:out+'/ship.png'})
await key('Escape');await settings('Esc in the ship');await key('Escape');await playing('back in the ship')
assert.deepEqual(errors,[]);await browser.close()
console.log('Esc opens Settings and C goes down')
