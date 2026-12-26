// Make a toon in a running game with the mouse, a controller and a finger:
// node source/test-toon-play.mjs [http://127.0.0.1:3000] [screenshot directory]
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
const {chromium}=createRequire(import.meta.url)('playwright')
const base=(process.argv[2]||'http://127.0.0.1:3000').replace(/\/$/,''),shots=process.argv[3]
assert(!/nomanscraft/.test(base),'never play a test on the live site')
const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']}),errors=[]
async function enter(options){
 const page=await (await browser.newContext(options)).newPage()
 page.on('pageerror',e=>errors.push(String(e)))
 await page.addInitScript(()=>{
  window.fake=null;window.seen=null;navigator.getGamepads=()=>{if(window.seen)setTimeout(window.seen);return fake?[fake]:[]}
  window.plug=()=>{fake={index:0,id:'Xbox Wireless Controller',connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};dispatchEvent(Object.assign(new Event('gamepadconnected'),{gamepad:fake}))}
 })
 await page.goto(base+'/',{waitUntil:'domcontentloaded',timeout:90000})
 await ready(page);return page
}
const ready=async page=>{await page.waitForFunction("typeof started!=='undefined'&&started",null,{timeout:120000});await page.waitForTimeout(500)}
const shot=async(page,name)=>{if(shots)await page.screenshot({path:shots+'/'+name+'.png'})}
// Held until the game has looked once, not for a time: on a busy computer one
// frame can outlast a press, or be so long that the press repeats.
const press=async(page,i)=>{
 for(const pressed of [true,false])await page.evaluate(([i,pressed])=>new Promise(done=>{
  fake.buttons[i]={pressed,value:+pressed};window.seen=()=>{window.seen=null;done()}
 }),[i,pressed])
 await page.waitForTimeout(120)
}
const painted=page=>page.evaluate(()=>{const c=document.querySelector('.toonView canvas'),d=c.getContext('2d').getImageData(0,0,480,600).data;let n=0;for(let i=3;i<d.length;i+=4)n+=d[i]>0;return n})
async function mouse(){
 const page=await enter({viewport:{width:1280,height:760}})
 await page.evaluate(()=>{openPanel('');playMenu.characters()});await page.waitForTimeout(400)
 await shot(page,'dial')
 await page.locator('#dialChoices button',{hasText:'Create a toon'}).click()
 await page.waitForSelector('#toonMaker[open]');await page.waitForTimeout(900)
 assert(await painted(page)>9000,'the toon is drawn');await shot(page,'body')
 const pick=async(tab,field,n)=>{await page.locator('#toonMaker .toonTabs button',{hasText:tab}).click();await page.locator('[data-field='+field+'] button').nth(n).click()}
 await pick('Face','face',6);await page.waitForTimeout(1200);await shot(page,'face')
 await pick('Hair','cut',4);await pick('Hair','hair',11);await page.waitForTimeout(1200);await shot(page,'hair')
 await pick('Hat','hat',2);await page.waitForTimeout(900);await shot(page,'hat')
 await pick('Clothes','coat',7);await page.locator('[data-field=hem] input').fill('0.5');await page.waitForTimeout(400);await shot(page,'clothes')
 await pick('Extras','gear',1);await page.waitForTimeout(900);await shot(page,'extras')
 await page.fill('#toonName','');await page.click('#toonName');await page.keyboard.type('Pip Ewe')
 assert(await page.evaluate(()=>toonMaker.active&&paused),'letters stay in the name')
 await page.click('#toonSave');await page.waitForTimeout(500)
 const worn=()=>page.evaluate(()=>({look:pilotLook,style:pilotStyle,skin:pilotSkin,name:$('pilotName').textContent,paused,made:toonMaker.find(pilotLook)?.made,packet:toonMaker.packet()}))
 let now=await worn();assert.equal(now.look,'toon.1');assert.equal(now.name,'Pip Ewe');assert.equal(now.paused,false);assert.equal(now.made.face,'strong');assert.equal(now.made.cut,'curls');assert.equal(now.packet.length,29)
 await page.evaluate(()=>{s.third=true});await page.waitForTimeout(1500);await shot(page,'world')
 await page.reload({waitUntil:'domcontentloaded'});await ready(page)
 assert.deepEqual((await worn()).made,now.made,'kept after a reload')
 // Leaving without saving changes nothing, and the list view knows the toon.
 await page.evaluate(()=>toonMaker.open('toon.1'));await page.click('#toonRandom');await page.waitForTimeout(500);await shot(page,'surprise')
 await page.click('#toonExit');assert.deepEqual((await worn()).made,now.made);await page.waitForTimeout(300);await shot(page,'my-toons')
 await page.click('#dialList');await page.waitForTimeout(400);await shot(page,'list')
 assert.equal(await page.locator('#skinTones').isVisible(),false)
 await page.locator('#toonGrid button',{hasText:'Edit'}).click();await page.click('#toonDelete');assert.equal(await page.evaluate(()=>toonMaker.list().length),1,'it asks first')
 await page.click('#toonDelete');now=await worn();assert.equal(now.look,'');assert.equal(await page.evaluate(()=>localStorage.getItem('perigee.toons')),'[]')
}
async function controller(){
 const page=await enter({viewport:{width:1280,height:720}})
 await page.evaluate(()=>{openPanel('');plug()});await page.waitForTimeout(400);await press(page,13)
 await page.evaluate(()=>playMenu.characters());await page.waitForTimeout(400)
 await press(page,14);await press(page,0);assert(await page.evaluate(()=>toonMaker.active),'A opens it')
 await press(page,5);assert.equal(await page.locator('#toonMaker [aria-selected=true]').textContent(),'Face')
 await press(page,13);await press(page,15);await press(page,0)
 assert.equal(await page.locator('[data-field=face] [aria-pressed=true] span').textContent(),'Lean','D-pad and A choose a face')
 await shot(page,'controller')
 await press(page,4);await press(page,2);await press(page,1)
 assert(await page.evaluate(()=>!toonMaker.active&&itemDial.active),'B goes back to the wheel')
 await press(page,14);await press(page,0);await press(page,3);assert(await page.evaluate(()=>!toonMaker.active&&!paused&&pilotLook==='toon.1'),'Y saves')
}
async function touch(name,viewport){
 const page=await enter({viewport,hasTouch:true,isMobile:true})
 await page.evaluate(()=>{openPanel('');toonMaker.open()});await page.waitForTimeout(900)
 await page.locator('#toonMaker .toonTabs button',{hasText:'Face'}).tap();await page.waitForTimeout(1500);await shot(page,name)
 const size=await page.evaluate(()=>{const r=e=>document.querySelector(e).getBoundingClientRect();return {rows:r('#toonRows').height,save:r('#toonSave').bottom,h:innerHeight,wide:document.querySelector('#toonMaker').scrollWidth-innerWidth}})
 assert(size.rows>90&&size.save<=size.h&&size.wide<=0,name+' '+JSON.stringify(size))
 await page.locator('[data-field=face] button').nth(2).tap();await page.locator('#toonSave').tap()
 assert.equal(await page.evaluate(()=>pilotLook),'toon.1')
}
try{
 const done=await Promise.allSettled([mouse(),controller(),touch('phone',{width:390,height:760}),touch('phone-wide',{width:844,height:390})])
 for(const d of done)if(d.status==='rejected')errors.push(d.reason.stack)
 assert.deepEqual(errors,[])
 console.log('Toons are made, worn, kept, changed and deleted with mouse, controller and touch')
}finally{await browser.close()}
