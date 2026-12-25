// The tool wheel in the running game, with a pretend controller and with a
// mouse and keyboard. Phones are in test-phone-play.mjs.
// node source/test-tool-wheel-play.mjs [http://127.0.0.1:3000] [folder for pictures]
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)('playwright')
const url=process.argv[2]||'http://127.0.0.1:3000/',out=process.argv[3]
const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
async function visit(controller){
 const c=await browser.newContext({viewport:{width:1280,height:800}}),p=await c.newPage();p.errors=[]
 p.on('pageerror',e=>p.errors.push(e.message))
 await p.addInitScript(on=>{
  localStorage.setItem('perigee.lessons','{"met":true,"done":[]}')
  if(!on)return
  const pad=globalThis.testPad={id:'Xbox 360 Controller',index:0,connected:true,mapping:'standard',timestamp:0,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))}
  navigator.getGamepads=()=>[pad]
 },controller)
 await p.goto(url)
 await p.waitForFunction("typeof started!=='undefined'&&started&&!paused&&document.readyState==='complete'",null,{timeout:90000})
 await p.waitForTimeout(800)
 return p
}
const wait=(p,ms)=>p.waitForTimeout(ms)
const shown=p=>p.evaluate(()=>!document.getElementById('toolWheel').hidden)
const tool=p=>p.evaluate(()=>[trail.equipped,trail.setting].join(' ').trim())
const shot=(p,n)=>out&&p.screenshot({path:out+'/tool-wheel-'+n+'.png'})
{
 const p=await visit(true),LB=4,RB=5,LT=6,B=1
 const set=(i,on)=>p.evaluate(([i,on])=>{testPad.buttons[i]={pressed:on,value:+on}},[i,on])
 const axes=(...a)=>p.evaluate(a=>{testPad.axes=a},a)
 const press=async i=>{await set(i,true);await wait(p,110);await set(i,false);await wait(p,140)}
 // Right stick at a place, 0 at the top.
 const point=async n=>{const a=n*Math.PI/6;await axes(0,0,Math.sin(a),-Math.cos(a));await wait(p,160)}
 await press(B);await wait(p,300);if(await p.evaluate(()=>!!s.ducking))await press(B)
 assert.equal(await tool(p),'-1')
 await press(LB);assert.equal(await tool(p),'20','a tap steps back');await press(RB);assert.equal(await tool(p),'-1')
 // Held and let go without pointing changes nothing.
 await set(LB,true);await wait(p,500);assert(await shown(p));await set(LB,false);await wait(p,200)
 assert(!await shown(p));assert.equal(await tool(p),'-1')
 // The laser, turned to Trench before it is taken.
 const yaw=await p.evaluate(()=>s.yaw)
 await set(LB,true);await wait(p,450);await point(2);await press(LT);await press(LT);await shot(p,'pad')
 assert.equal(await p.evaluate(()=>document.querySelector('#toolWheel .modes [aria-pressed=true]').textContent),'Trench')
 assert.equal(await tool(p),'-1','nothing is taken yet')
 await set(LB,false);await wait(p,300);assert.equal(await tool(p),'8 Trench')
 assert(Math.abs(await p.evaluate(()=>s.yaw)-yaw)<.01,'the stick that pointed does not turn the view')
 await axes(0,0,0,0);await wait(p,150)
 const take=async(n,turns=0)=>{await set(LB,true);await wait(p,450);await point(n);for(let i=0;i<turns;i++)await press(LT);await set(LB,false);await wait(p,200);await axes(0,0,0,0);await wait(p,200);return tool(p)}
 // Each place, and the second tool of the pairs.
 for(const [n,turns,want] of [[0,0,'0'],[0,1,'15'],[1,0,'5'],[2,0,'8 Trench'],[2,2,'8 Level'],[3,0,'12'],[3,1,'13'],[3,1,'12'],[4,0,'2'],[6,0,'16'],[6,1,'14'],[6,1,'20'],[7,0,'3 Light'],[7,1,'3 Ignite'],[7,1,'3 Place'],[7,1,'3 Sling'],[7,1,'3 Light'],[10,0,'4'],[11,0,'1'],[11,1,'17']])
  assert.equal(await take(n,turns),want,'place '+n+' after '+turns)
 assert.equal(await take(5),'17','no fishing rod yet');assert.equal(await take(9),'17','no gravity beam yet')
 // B empties the hands and doesn't crouch.
 await set(LB,true);await wait(p,450);await press(B);assert(!await shown(p));await set(LB,false);await wait(p,200)
 assert.equal(await tool(p),'-1');assert(!await p.evaluate(()=>!!s.ducking))
 // Legs that were moving go on under the wheel. RB on top is the quick wheel.
 await axes(0,-1,0,0);await wait(p,500);await set(LB,true);await wait(p,700)
 assert(await shown(p));assert(await p.evaluate(()=>s.v>1),'still walking')
 await axes(0,0,0,0);await set(RB,true);await wait(p,1100)
 assert(!await shown(p));assert(await p.evaluate(()=>!document.getElementById('padWheel').hidden),'the quick wheel')
 await set(LB,false);await set(RB,false);await wait(p,400);assert.equal(await tool(p),'-1')
 // The menu takes the wheel away.
 await set(LB,true);await wait(p,450);await press(9);assert(await p.evaluate(()=>paused));assert(!await shown(p))
 assert.deepEqual(p.errors,[]);await p.context().close()
 console.log('Controller: every place, modes, empty hands, walking on, quick wheel and menu')
}
{
 const p=await visit(false)
 const at=async n=>{const b=await p.locator('#toolWheel').boundingBox(),a=n*Math.PI/6;return [b.x+b.width/2+Math.sin(a)*b.width*.38,b.y+b.height/2-Math.cos(a)*b.width*.38]}
 const free=()=>p.evaluate(()=>{if(document.pointerLockElement)document.exitPointerLock()})
 // Hold U with a free pointer: point, scroll, let go.
 await p.keyboard.down('u');await wait(p,450);assert(await shown(p))
 await p.mouse.move(...await at(2),{steps:4});await p.mouse.wheel(0,100);await wait(p,200);await shot(p,'keys')
 await p.keyboard.up('u');await wait(p,200);assert.equal(await tool(p),'8 Dig')
 // A tap is still Travel, and U closes it again.
 const travel=()=>p.evaluate(()=>itemDial.active||!!panel)
 await p.keyboard.press('u',{delay:60});await wait(p,500);assert(await travel(),'Travel opens');assert(!await shown(p))
 await p.keyboard.press('u',{delay:60});await wait(p,500);assert(!await travel(),'and closes')
 // The middle button, pointer locked as in play.
 await p.mouse.move(640,300);await p.mouse.click(640,300);await wait(p,400)
 const locked=await p.evaluate(()=>!!document.pointerLockElement)
 const yaw=await p.evaluate(()=>s.yaw)
 await p.keyboard.down('w');await p.mouse.down({button:'middle'});await wait(p,200);assert(await shown(p))
 await p.mouse.move(560,300,{steps:8});await wait(p,120)
 assert.equal(await p.evaluate(()=>toolWheel.at),9,'pointing left')
 await p.mouse.move(560,200,{steps:8});await wait(p,120)
 const n=await p.evaluate(()=>toolWheel.at);await p.mouse.up({button:'middle'});await p.keyboard.up('w');await wait(p,200)
 assert(!await shown(p));assert([10,11,0].includes(n));assert.equal(await p.evaluate(()=>s.yaw),yaw,'the view stays put')
 // Escape and 8.
 await free();await wait(p,200)
 if(await p.evaluate(()=>paused))await p.keyboard.press('Escape')
 await p.keyboard.down('u');await wait(p,400);await p.keyboard.press('Escape');assert(!await shown(p));assert(!await p.evaluate(()=>paused));await p.keyboard.up('u')
 await p.keyboard.down('u');await wait(p,400);await p.keyboard.press('8');assert(!await shown(p));await p.keyboard.up('u');assert.equal(await tool(p),'-1')
 assert(!await travel())
 assert.deepEqual(p.errors,[]);await p.context().close()
 console.log('Mouse and keyboard: hold U, tap U, the middle button'+(locked?' with a locked pointer':'')+', scroll, Escape and 8')
}
await browser.close()
