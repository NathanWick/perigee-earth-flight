// Q and E step sideways in the running game, and what they did is on ` and Y.
// node source/test-strafe-play.mjs [http://127.0.0.1:3000] [folder for pictures]
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)('playwright')
const url=process.argv[2]||'http://127.0.0.1:3000/',out=process.argv[3]
const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
const c=await browser.newContext({viewport:{width:900,height:560}}),p=await c.newPage(),errors=[]
p.on('pageerror',e=>errors.push(e.message))
await p.addInitScript(()=>localStorage.setItem('perigee.lessons','{"met":true,"done":[]}'))
await p.goto(url)
await p.waitForFunction("typeof started!=='undefined'&&started&&!paused&&document.readyState==='complete'",null,{timeout:90000})
const get=e=>p.evaluate(e),wait=ms=>p.waitForTimeout(ms)
// How far to the right of the view a held key carries the player.
async function step(key,ms=900){
 const a=await get('[...alpine.local(s),s.yaw]')
 await p.keyboard.down(key);await wait(ms);const b=await get('[...alpine.local(s),s.yaw]');await p.keyboard.up(key);await wait(400)
 const x=b[0]-a[0],y=b[1]-a[1]
 return {right:x*Math.cos(a[2])-y*Math.sin(a[2]),ahead:x*Math.sin(a[2])+y*Math.cos(a[2]),turn:b[2]-a[2]}
}
const log=(...a)=>console.log(...a)
for(const [k,way] of [['q',-1],['e',1]]){
 const m=await step(k);log('on foot',k,m)
 assert(m.right*way>1.5&&Math.abs(m.ahead)<Math.abs(m.right)*.6&&Math.abs(m.turn)<.02,k)
 assert(await get("s.walk&&!s.rover&&!s.riding&&!panel&&!fieldGuide.active"),k+' does nothing else')
}
if(out){await p.keyboard.down('e');await wait(500);await p.screenshot({path:out+'/strafe.png'});await p.keyboard.up('e')}
// Aloft on the suit.
await get('wings()');await p.keyboard.down('Space');await wait(900);await p.keyboard.up('Space')
for(const [k,way] of [['q',-1],['e',1]]){const m=await step(k);log('suit',k,m);assert(m.right*way>1&&await get('s.wings'),k)}
await get('wings()');await wait(2500)
// The field guide is under Esc, and the letters are free inside a vehicle.
await p.keyboard.press('Backquote');await wait(400);assert(await get('fieldGuide.active'));await p.keyboard.press('Backquote');await wait(400);assert(!await get('fieldGuide.active'))
// Out of the ship and back in with Y. E stays at the helm.
await get("s.ship.altitude=0;board(s);boarded()");await wait(1200);assert(!await get('s.walk'),'aboard')
await p.keyboard.press('e');await wait(300);assert(!await get('s.walk'),'E stays aboard')
await p.keyboard.down('Space');await wait(2500);await p.keyboard.up('Space');await wait(500)
for(const [k,way] of [['q',-1],['e',1]]){const m=await step(k,1200);log('ship',k,m);assert(m.right*way>.5,k)}
await p.keyboard.press('Shift+H');await wait(400);assert(await get('!!s.homing||!!s.auto||!!s.trip'),'Shift + H flies home')
assert.deepEqual(errors,[])
await browser.close()
console.log('Q and E strafe on foot, on the suit and in the ship')
