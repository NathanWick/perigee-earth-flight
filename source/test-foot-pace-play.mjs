// Running by default in the running game, with a mouse and keyboard.
// node source/test-foot-pace-play.mjs [http://127.0.0.1:3000] [folder for pictures]
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)('playwright')
const url=process.argv[2]||'http://127.0.0.1:3000/',out=process.argv[3]
const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
async function visit(saved={}){
 const c=await browser.newContext({viewport:{width:1280,height:720}}),p=await c.newPage();p.errors=[]
 p.on('pageerror',e=>p.errors.push(e.message))
 await p.addInitScript(o=>{localStorage.setItem('perigee.lessons','{"met":true,"done":[]}');for(const k in o)localStorage.setItem(k,o[k])},saved)
 await p.goto(url)
 await p.waitForFunction("typeof started!=='undefined'&&started&&!paused&&document.readyState==='complete'",null,{timeout:90000})
 await p.evaluate("globalThis.top_=0;setInterval(()=>top_=Math.max(top_,s.v),20)")
 return p
}
// Top speed over a stretch. Hills, stairs and leaves only ever slow a runner.
const pace=async(p,ms)=>{await p.evaluate('top_=0');await p.waitForTimeout(ms);return p.evaluate('top_')}
const tap=async(p,ms=80)=>{await p.keyboard.press('Shift',{delay:ms});await p.waitForTimeout(700)}
const log=(...a)=>console.log(...a)
let p=await visit()
const hint=()=>p.evaluate(()=>$('controlGuide')?.textContent+' | '+[...document.querySelectorAll('kbd')].filter(e=>/Shift/.test(e.textContent)&&e.checkVisibility()).map(e=>e.textContent+' '+e.nextSibling?.textContent).join(', '))
log('hints:',await hint())
await p.keyboard.down('w')
let v=await pace(p,1800);log('W alone',v);assert(v>7&&v<11.3)
if(out)await p.screenshot({path:out+'/run.png'})
await tap(p);v=await pace(p,1200);log('after a tap',v);assert(v>2&&v<3.6)
if(out)await p.screenshot({path:out+'/walk.png'})
await p.keyboard.down('Shift');await p.waitForTimeout(300);v=await pace(p,1200);log('Shift held',v);assert(v>12)
await p.keyboard.up('Shift');await p.waitForTimeout(700);v=await pace(p,900);log('let go, still walking',v);assert(v<3.6)
await tap(p);v=await pace(p,1200);log('tapped again',v);assert(v>7&&v<11.3)
await p.keyboard.up('w');await p.waitForTimeout(500)
// Shift + 1 takes the saw and isn't a tap.
await p.keyboard.press('Shift+Digit1');assert(await p.evaluate('footPace.running&&trail.selected===15'),'Shift + 1')
// Crouched it creeps, and in flight Shift is still only the boost.
await p.keyboard.press('c');await p.keyboard.down('w');v=await pace(p,900);await p.keyboard.up('w')
log('crouched',v,await p.evaluate('!!s.ducking'));assert(v<2.6)
await p.keyboard.press('c');await p.waitForTimeout(400)
await p.evaluate('wings()');await p.waitForTimeout(600);await tap(p)
assert(await p.evaluate('s.wings&&footPace.running&&!walkInput().boost'),'flying');assert.deepEqual(p.errors,[]);await p.context().close()
// Super stays a held Shift: W alone must not run off at 620 m/s.
p=await visit({'perigee.superSprint':'1'})
await p.keyboard.down('w');v=await pace(p,6500);log('Super chosen, W alone for 6.5 s',v);assert(v<11.3)
await p.keyboard.up('w');assert.deepEqual(p.errors,[])
await browser.close()
console.log('Running by default, a tap to walk and a hold to sprint work in the game')
