// The event viewer in the running game: by keyboard, with a pretend
// controller, on a phone and in the ship.
// node source/test-event-viewer-play.mjs [http://127.0.0.1:3000] [folder for pictures]
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)('playwright')
const url=process.argv[2]||'http://127.0.0.1:3000/',out=process.argv[3]
const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
async function visit(options,controller){
 const c=await browser.newContext(options),p=await c.newPage();p.errors=[]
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
const until=(p,test)=>p.waitForFunction(test,null,{timeout:20000})
const text=p=>p.evaluate(()=>document.getElementById('eventViewer').innerText)
const shown=p=>p.evaluate(()=>{const e=document.getElementById('eventViewer');return !e.hidden&&getComputedStyle(e).visibility!=='hidden'})
const shot=(p,n)=>out&&p.screenshot({path:out+'/event-viewer-'+n+'.png'})
const stir=p=>p.evaluate(()=>{
 const [x,y]=alpine.local(s),m=alpine.hydro()
 atmosphere.emit('smoke',x+600,y+900,40,220,3,'meteor');atmosphere.emit('ash',x-2500,y+400,40,300,3)
 m.pourWater(x+30,y+20,300);setForecast(4)
})
const inside=(p,id)=>p.evaluate(id=>{const e=document.getElementById(id),r=e.getBoundingClientRect(),fits=(a,b)=>a.left>=b.left-1&&a.top>=b.top-1&&a.right<=b.right+1&&a.bottom<=b.bottom+1;return fits(r,{left:0,top:0,right:innerWidth,bottom:innerHeight})&&[...e.querySelectorAll('*')].every(k=>fits(k.getBoundingClientRect(),r))},id)
async function keys(){
 const p=await visit({viewport:{width:1280,height:800}})
 await p.keyboard.press('8');await stir(p);await wait(p,1200)
 assert(!await shown(p),'nothing on the screen until the tool is out')
 assert.equal(await p.locator('#worldActivity').count(),0)
 await p.keyboard.press('Shift+O');await until(p,'eventViewer.active&&eventAtlas.events.length>=3');await wait(p,700)
 const all=await text(p);assert.match(all,/Thunderstorm · Level/);assert.match(all,/\d running/);assert.match(all,/Smoke/);assert.match(all,/Volcanic ash/)
 assert(await inside(p,'eventViewer'));await shot(p,'keys')
 // Every event of the list opens in turn, and then the first one again.
 const seen=[],n=await p.evaluate(()=>eventAtlas.events.length)
 for(let i=0;i<n;i++){seen.push(await p.evaluate(()=>eventViewer.open));await p.keyboard.press('x');await wait(p,500)}
 assert(new Set(seen).size>=3,seen.join())
 assert.equal(await p.locator('#eventViewer [data-open=true]').count(),1)
 // The arrow points at its event.
 const off=await p.evaluate(()=>{
  s.yaw+=1;return new Promise(done=>setTimeout(()=>{
   const [x,y]=alpine.local(s),e=eventAtlas.events.find(e=>e.key===eventViewer.open),a=document.querySelector('#eventViewer [data-open=true] .way')
   const want=Math.atan2(e.x-x,e.y-y)-s.yaw,d=parseFloat(a.style.rotate)-want
   done(a.textContent?Math.abs(Math.atan2(Math.sin(d),Math.cos(d))):0)
  },400))
 })
 assert(off<.1,'arrow '+off)
 // A save never holds this hand, and Escape puts the tool away.
 assert.equal(await p.evaluate(()=>trail.hand),20)
 await p.evaluate(()=>{if(document.pointerLockElement)document.exitPointerLock()});await wait(p,200)
 if(await p.evaluate(()=>paused))await p.keyboard.press('Escape')
 await p.keyboard.press('Escape');await wait(p,300);assert(!await shown(p));assert.equal(await p.evaluate(()=>trail.hand),-1);assert(!await p.evaluate(()=>paused))
 await shot(p,'away')
 await p.keyboard.press('Shift+O');await wait(p,300);assert(await shown(p));await p.keyboard.press('Shift+O');await wait(p,300);assert(!await shown(p))
 // In the ship it opens the same way.
 await p.evaluate(()=>{s.walk=false;s.landed=false;s.h=900;s.v=60});await wait(p,500)
 await p.keyboard.press('Shift+O');await until(p,'eventViewer.active');await wait(p,500);assert(await shown(p));await shot(p,'ship')
 await p.keyboard.press('Shift+O');await wait(p,300);assert(!await shown(p))
 assert.deepEqual(p.errors,[]);await p.context().close()
 console.log('Keyboard: open, step through '+n+' events, arrows, Escape, in the ship')
}
async function controller(){
 const p=await visit({viewport:{width:1280,height:800}},true)
 const press=async(i,on)=>{await p.evaluate(([i,on])=>{testPad.buttons[i]={pressed:on,value:+on}},[i,on])}
 await stir(p);await press(4,true);await wait(p,450)
 await p.evaluate(()=>{testPad.axes=[0,0,0,1]});await wait(p,250)
 for(let i=0;i<2;i++){await press(6,true);await wait(p,130);await press(6,false);await wait(p,130)}
 await press(4,false);await wait(p,250);await p.evaluate(()=>{testPad.axes=[0,0,0,0]});await until(p,'eventViewer.active&&eventAtlas.events.length>1')
 await wait(p,600);const first=await p.evaluate(()=>eventViewer.open);await press(7,true);await wait(p,130);await press(7,false);await wait(p,700)
 assert.notEqual(await p.evaluate(()=>eventViewer.open),first,'RT opens the next event');assert.match(await text(p),/RT for the next event/);await shot(p,'pad')
 assert.deepEqual(p.errors,[]);await p.context().close();console.log('Controller: wheel and RT')
}
async function phone(viewport,name){
 const p=await visit({viewport,hasTouch:true,isMobile:true})
 await stir(p);await p.evaluate(()=>trail.select(20));await until(p,'eventViewer.active&&eventAtlas.events.length>1');await wait(p,900)
 assert(await shown(p));assert(await inside(p,'eventViewer'));await shot(p,name)
 // The button that steps on, and the one that puts the tool away, stay in reach.
 const first=await p.evaluate(()=>eventViewer.open);await p.locator('#useItem').tap({timeout:5000});await wait(p,700)
 assert.notEqual(await p.evaluate(()=>eventViewer.open),first,'Next opens the next event')
 await p.locator('#handTool').tap({timeout:5000});await wait(p,400);await p.locator('#wheelEmpty').tap({timeout:5000});await wait(p,400);assert(!await shown(p))
 assert.deepEqual(p.errors,[]);await p.context().close();console.log('Phone, '+name)
}
await Promise.all([keys(),controller()])
await Promise.all([phone({width:390,height:844},'upright'),phone({width:844,height:390},'sideways')])
await browser.close()
