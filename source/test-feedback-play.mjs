// Send feedback as a player in the running game, then read it as the owner.
// Set FIX_PASSWORD here and in the game (with CLAUDE_FIRE_URL and
// CLAUDE_FIRE_TOKEN) to check the owner's part too.
// node source/test-feedback-play.mjs [http://127.0.0.1:3000] [folder for pictures]
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)('playwright')
const url=process.argv[2]||'http://127.0.0.1:3000/',out=process.argv[3]
const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
const ready="typeof started!=='undefined'&&started&&!paused&&document.readyState==='complete'"
async function open(size,before,extra={}){
 const context=await browser.newContext({viewport:size,...extra}),p=await context.newPage(),errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.addInitScript(()=>localStorage.setItem('perigee.lessons','{"met":true,"done":[]}'))
 if(before)await p.addInitScript(before)
 await p.goto(url);await p.waitForFunction(ready,null,{timeout:90000})
 return {p,errors,shot:name=>out&&p.screenshot({path:out+'/'+name+'.png'})}
}
const words='The boat turns too slowly '+Date.now()
async function player({p,errors,shot},name,touch){
 // No speech service here, as in Firefox, so the wheel leads to the screen.
 assert.equal(await p.evaluate("document.querySelector('#padWheel [data-action=fix] span').textContent"),'Send feedback')
 if(!touch){
  await p.keyboard.press('Tab');await p.waitForFunction("!document.getElementById('padWheel').hidden")
  assert(await p.evaluate("!document.querySelector('#padWheel [data-action=fix]').hidden"));await shot(name+'-wheel')
  await p.keyboard.press('Escape');await p.keyboard.press('F7')
 }else{await p.evaluate("menu(true)");await shot(name+'-menu');await p.evaluate("document.getElementById('fixButton').click()")}
 await p.waitForFunction("document.getElementById('fixDesk').open&&document.getElementById('fixShot').naturalWidth>300")
 const seen=await p.evaluate("[fixTitle,fixAbout,fixMain,fixLink,fixUnlink,fixPlayers].map((e,i)=>i<2?e.textContent:e.hidden)")
 assert.deepEqual(seen,['Send feedback','Goes to the maker of the game, with a picture of the game and where you are in it.',false,true,true,true])
 await p.fill('#fixText',words+name);await shot(name+'-screen')
 await p.click('#fixSend');await p.waitForFunction("document.getElementById('fixState').textContent.startsWith('Sent. Thank you')")
 await shot(name+'-sent')
 await p.keyboard.press('Escape');await p.waitForFunction("!document.getElementById('fixDesk').open&&!paused")
 assert.deepEqual(errors,[])
}
// One player at a computer, one on a phone.
const [desk,phone]=await Promise.all([open({width:1512,height:860}),open({width:390,height:760},null,{hasTouch:true,isMobile:true})])
await player(desk,'desk');await player(phone,'phone',true)
await phone.p.close()
// The owner links this computer, and the same screen becomes Tell Claude.
if(process.env.FIX_PASSWORD){
 const {p,shot,errors}=desk
 await p.evaluate("fixDesk.open(true)")
 assert(await p.evaluate("!fixLink.hidden&&fixMain.hidden"))
 await p.fill('#fixPassword',process.env.FIX_PASSWORD);await p.click('#fixJoin')
 await p.waitForFunction("!document.getElementById('fixPlayers').hidden")
 assert.equal(await p.evaluate("document.querySelector('#padWheel [data-action=fix] span').textContent"),'Tell Claude')
 const cards=await p.evaluate("[...playerList.querySelectorAll('.fixCard p')].map(e=>e.textContent)")
 assert.deepEqual(cards.slice(0,2),[words+'phone',words+'desk'])
 await p.click('#playerList .fixCard:nth-child(2) button');await p.waitForFunction("document.querySelector('#playerList img')?.naturalWidth>300")
 await p.evaluate("playerList.scrollIntoView()");await shot('owner')
 // The same notes stand on the homepage, for this computer only.
 const [mine,other]=await Promise.all([p.context().newPage(),browser.newPage()])
 await Promise.all([mine,other].map(q=>q.goto(new URL('/homepage',url).href)))
 await mine.waitForFunction("!document.getElementById('feedback').hidden")
 assert.deepEqual((await mine.evaluate("[...document.querySelectorAll('#feedback li p')].map(e=>e.textContent)")).slice(0,2),[words+'phone',words+'desk'])
 await mine.click('#feedback li button');await mine.waitForFunction("document.querySelector('#feedback img')?.naturalWidth>300")
 if(out)await mine.locator('#feedback').screenshot({path:out+'/homepage.png'})
 assert(await other.evaluate("document.getElementById('feedback').hidden"));await mine.close();await other.close()
 for(let i=0;i<2;i++){const n=await p.evaluate("playerList.children.length");await p.click('#playerList .fixCard:first-child button:last-child');await p.waitForFunction(k=>document.getElementById('playerList').children.length===k-1,n)}
 await p.click('#fixUnlink')
 assert.equal(await p.evaluate("document.querySelector('#padWheel [data-action=fix] span').textContent"),'Send feedback')
 assert.deepEqual(errors,[])
}
await browser.close()
console.log('feedback play ok')
