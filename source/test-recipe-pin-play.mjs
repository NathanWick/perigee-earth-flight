// Pinning a recipe in the running game, by keyboard and by controller.
// node source/test-recipe-pin-play.mjs [http://127.0.0.1:3000] [folder for pictures]
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)('playwright')
const url=process.argv[2]||'http://127.0.0.1:3000/',out=process.argv[3]
const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
const context=await browser.newContext({viewport:{width:1280,height:720}}),p=await context.newPage(),errors=[]
p.on('pageerror',e=>errors.push(e.message))
await p.addInitScript(()=>localStorage.setItem('perigee.lessons','{"met":true,"done":[]}'))
const ready=()=>p.waitForFunction("typeof started!=='undefined'&&started&&!paused&&document.readyState==='complete'",null,{timeout:90000})
await p.goto(url);await ready()
const says=text=>p.waitForFunction(t=>$('pinCard').innerText.includes(t),text,{timeout:8000})
const wait=ms=>p.waitForTimeout(ms),key=k=>p.keyboard.press(k,{delay:60}),shot=async n=>{if(out)await p.screenshot({path:out+'/'+n+'.png'})}
const card=()=>p.evaluate(`(()=>{const c=$('pinCard'),q=recipePin.state;return {shown:!c.hidden&&getComputedStyle(c).visibility!=='hidden',text:c.innerText,key:q.key,target:q.target&&{at:q.target.at,good:q.target.good,d:q.target.d},arrow:!!q.arrow,rows:q.rows}})()`)
// With free materials the card still counts what is really in the pack.
await p.evaluate("recipePin.toggle('wallKit')");await wait(1500);{const c=await card();assert.match(c.text,/0 \/ 7[\s\S]*Free here/);assert(c.arrow);await shot('free')}
await p.evaluate("recipePin.toggle('wallKit');trials.materials=false")
// Straight to a recipe that is far out of reach, and R pins it.
await p.evaluate("fieldcraft.pinning.open('wallKit')");await wait(400);await shot('dial')
assert.equal(await p.textContent('#dialMark'),'R Pin')
await key('KeyR');assert.equal(await p.textContent('#dialMark'),'R Unpin');await wait(300);await shot('dial-pinned')
await key('KeyR');assert.equal((await card()).key,'');await key('Enter');assert.equal((await card()).key,'wallKit','choosing it pins it too')
await key('Escape');await key('Escape');await wait(2500)
let c=await card();console.log(c);assert(c.shown&&c.target&&c.arrow);assert.match(c.text,/Log wall[\s\S]*0 \/ 7/);await shot('card')
// Turned away, the arrow says which way to go. Facing it, it stands over it.
await p.evaluate("(()=>{const [x,y]=alpine.local(s),t=recipePin.state.target.at;s.yaw=Math.atan2(t[0]-x,t[1]-y);s.tilt=.1})()");await wait(900);await shot('facing')
await p.evaluate("s.yaw+=2.4");await wait(900);await shot('away')
// Wood comes in, and Z opens the recipe that is ready.
await p.evaluate('fieldcraft.reward(4)');await says('4 / 7')
await p.evaluate('fieldcraft.reward(3)');await says('Ready to make');c=await card();assert(!c.arrow);await shot('ready')
await key('KeyZ');await wait(400);assert.equal(await p.textContent('#dialHub strong'),'Log wall');await shot('make')
await key('Enter');await wait(400);assert.equal((await card()).key,'','made, so it is off the list');assert(!(await card()).shown)
assert(await p.evaluate('!!fieldcraft.goods.beam'))
// It survives a reload, and the list view pins too.
await p.evaluate("recipePin.toggle('bed')");await p.reload();await ready();await p.evaluate('trials.materials=false');await wait(1500);c=await card();assert.equal(c.key,'bed');assert(c.shown)
await p.evaluate('$("pinCard").click()');await wait(400);assert.equal(await p.textContent('#dialHub strong'),'Sleigh bed')
await p.evaluate("recipePin.toggle('bed')")
await key('Escape');await key('KeyL');await wait(300);await shot('list')
assert.equal(await p.evaluate("(()=>{const b=$('makechest');$('areaHome').click();b.click();return recipePin.key+'|'+b.innerText})()").then(t=>t.replace(/\s+/g,' ')),'chest|Hope chest 2 logs · Pinned');await shot('list-pinned')
assert.deepEqual(errors,[])
// A phone: the card and the button in the dial both fit and can be tapped.
const phone=await browser.newContext({viewport:{width:390,height:760},hasTouch:true,isMobile:true}),q=await phone.newPage()
q.on('pageerror',e=>errors.push(e.message))
await q.addInitScript(()=>localStorage.setItem('perigee.lessons','{"met":true,"done":[]}'))
await q.goto(url);await q.waitForFunction("typeof started!=='undefined'&&started&&!paused",null,{timeout:90000})
await q.evaluate("trials.materials=false;fieldcraft.pinning.open('axe')");await q.waitForTimeout(500);await q.tap('#dialMark');await q.waitForTimeout(200);if(out)await q.screenshot({path:out+'/phone-dial.png'})
await q.tap('#dialBack');await q.waitForTimeout(200);await q.evaluate("document.querySelector('#itemDial').open&&$('dialBack').click()");await q.evaluate("document.querySelector('#itemDial').open&&$('dialBack').click()");await q.waitForTimeout(2500);if(out)await q.screenshot({path:out+'/phone.png'})
assert(await q.evaluate("!$('pinCard').hidden"));assert.deepEqual(errors,[])
console.log('Pinning works by keyboard, by touch and after a reload')
await browser.close()
