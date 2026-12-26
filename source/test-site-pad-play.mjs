// The pages outside the game with a simulated controller and nothing else:
// every choice can be reached, fields, lists, films and photos work, and the
// way into a game and back is there.
// node source/test-site-pad-play.mjs [http://127.0.0.1:3000] [folder for pictures] [pages|use|game] [/one,/or/more]
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)('playwright')
const url=(process.argv[2]||'http://127.0.0.1:3000').replace(/\/$/,''),out=process.argv[3]||'',part=process.argv[4]
const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
const A=0,B=1,X=2,Y=3,LB=4,RB=5,LT=6,RT=7,START=9,UP=12,DOWN=13,LEFT=14,RIGHT=15
async function visit(path,options={}){
 const c=await browser.newContext({viewport:{width:1280,height:800},...options}),p=await c.newPage();p.errors=[]
 p.on('pageerror',e=>p.errors.push(e.message))
 // As in Chrome, a page hears of the controller only once a button is pressed.
 await p.addInitScript(()=>{
  localStorage.setItem('perigee.lessons','{"met":true,"done":[]}')
  const pad={index:0,id:'DualSense Wireless Controller (Vendor: 054c Product: 0ce6)',mapping:'standard',connected:true,timestamp:1,axes:[0,0,0,0],buttons:Array.from({length:18},()=>({pressed:false,value:0}))}
  let known=false
  Object.defineProperty(navigator,'getGamepads',{value:()=>known?[pad]:[null]})
  window.padSet=(buttons=[],axes=[0,0,0,0])=>{
   pad.buttons=pad.buttons.map((_,i)=>({pressed:buttons.includes(i),value:+buttons.includes(i)}));pad.axes=axes
   if(!known&&buttons.length){known=true;const e=new Event('gamepadconnected');e.gamepad=pad;dispatchEvent(e)}
  }
 })
 await p.goto(url+path);await p.waitForLoadState('load');return p
}
const frames=(p,n=2)=>p.evaluate(n=>new Promise(r=>{const f=()=>n--?requestAnimationFrame(f):r();f()}),n)
async function tap(p,...b){await p.evaluate(b=>padSet(b),b);await frames(p);await p.evaluate(()=>padSet());await frames(p)}
async function stick(p,axes,ms){await p.evaluate(a=>padSet([],a),axes);await p.waitForTimeout(ms);await p.evaluate(()=>padSet());await frames(p)}
// A press that opens another page.
async function leave(p,b,to){await p.evaluate(b=>padSet([b]),b).catch(()=>{});await p.waitForURL(u=>to.test(u.pathname+u.search+u.hash),{timeout:20000});await p.waitForLoadState('load')}
const lit=p=>p.evaluate(()=>{const e=sitePad.lit;return e?(e.id||e.getAttribute('aria-label')||e.textContent.trim()||e.tagName):''})
const shot=(p,name)=>out&&p.screenshot({path:out+'/'+name+'.png'})
const light=(p,sel)=>p.evaluate(s=>{const e=document.querySelector(s);e.scrollIntoView({block:'center',behavior:'instant'});e.focus({preventScroll:true})},sel).then(()=>frames(p))
const game=JSON.parse(read('examples/balloon-game.json','utf8'))
const added=await(await fetch(url+'/api/games',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({game,author:'Test'})})).json()
assert(added.id,JSON.stringify(added))

if(!part||part==='pages')await Promise.all((process.argv[5]?.split(',')||['/homepage','/games','/simulations','/resources','/games/scout']).map(async path=>{
 const p=await visit(path)
 if(path==='/resources'){
  await p.route('**/api/builds*',r=>r.fulfill({json:{builds:['Hut','Barn','Boat shed'].map((name,i)=>({id:String(i).repeat(12),name,author:'Test',pieces:20,size:[4,4,3],made:9-i})),more:true}}));await p.reload()
 }
 await p.waitForTimeout(1500)
 assert.equal(await p.locator('.padBar').count(),0,'nothing shows without a controller')
 await tap(p,A);assert(new URL(p.url()).pathname===path,'the first press only wakes it')
 assert(await p.locator('.padBar').isVisible());assert(await lit(p));await shot(p,'page'+path.replaceAll('/','-'))
 // Walk everywhere the D-pad leads.
 const missed=await p.evaluate(async()=>{
  const wait=n=>new Promise(r=>{const f=()=>n--?requestAnimationFrame(f):r();f()})
  const all=()=>[...document.querySelectorAll('a[href],button,input,select,textarea,summary,canvas[tabindex],video[controls]')].filter(e=>e.getClientRects().length&&!e.disabled&&e.checkVisibility({visibilityProperty:true})&&!(e.tagName==='A'&&(new URL(e.href).origin!==location.origin||e.pathname.endsWith('.md')||e.search.includes('agent'))))
  const seen=new Set([sitePad.lit]),todo=[sitePad.lit]
  while(todo.length){
   const from=todo.shift()
   for(const dir of [13,12,15,14]){
    if(from.matches('video')&&dir>13)continue
    from.scrollIntoView({block:'center',behavior:'instant'});from.focus({preventScroll:true});await wait(1)
    for(let i=0;i<40&&sitePad.lit===from;i++){
     const y=scrollY;padSet([dir]);await wait(1);padSet();await wait(1);if(dir>13)break
     await wait(6);if(scrollY===y&&sitePad.lit===from)break
    }
    const to=sitePad.lit;if(to&&!seen.has(to)){seen.add(to);todo.push(to)}
   }
  }
  return {seen:seen.size,missed:all().filter(e=>!seen.has(e)).map(e=>e.id||e.textContent.trim()||e.outerHTML.slice(0,90))}
 })
 console.log(path,missed);assert.deepEqual(missed.missed,[]);assert(missed.seen>3)
 assert.deepEqual(p.errors,[]);await p.context().close()
}))

if(!part||part==='use'){
 const p=await visit('/homepage');await tap(p,DOWN);await p.waitForTimeout(400)
 // Buttons are named for this controller, and a mouse hides them.
 assert.match(await p.textContent('.padKeys'),/×.*○.*L2.*R2/);assert.equal(await lit(p),'Play now')
 await tap(p,RT);await p.waitForTimeout(700);const y1=await p.evaluate('scrollY');assert(y1>300)
 await stick(p,[0,0,0,1],500);assert(await p.evaluate('scrollY')>y1+100)
 // The film.
 await light(p,'#trailer .watch');await tap(p,A);await p.waitForTimeout(1500)
 assert.equal(await p.evaluate('sitePad.lit.tagName'),'VIDEO');await shot(p,'film')
 await tap(p,B);assert.equal(await p.evaluate("document.querySelector('#trailer video').paused"),true);assert.match(p.url(),/homepage/)
 // Photos.
 await light(p,'[data-photo*=fire]');await tap(p,A);assert(await p.locator('#photo').isVisible());const was=await p.textContent('#photo p')
 await tap(p,RIGHT);assert.notEqual(await p.textContent('#photo p'),was);await frames(p,20);await shot(p,'photo')
 assert(await p.locator('.padBar').isVisible());await tap(p,B);assert(!await p.locator('#photo').isVisible());assert.equal(await lit(p),'Caves and hidden lakes')
 await p.mouse.move(300,300);await p.mouse.move(340,330);await frames(p);assert.equal(await p.locator('.padBar').count(),0)
 await tap(p,DOWN);assert.equal(await p.locator('.padBar').count(),1)
 // R1 held down over the change of page does not run on to the one after it.
 await leave(p,RB,/^\/games$/)
 // The page takes a button down in its first half second for the old press.
 const late=await p.evaluate(()=>{padSet([5]);return performance.now()});assert(late<450,'this computer was too busy to hold R1 in time ('+Math.round(late)+' ms): run the part "use" by itself')
 await p.waitForTimeout(300);await p.evaluate(()=>padSet());await p.waitForTimeout(200)
 assert.match(p.url(),/\/games$/);assert(await p.locator('.padBar').isVisible());assert(await lit(p),'something is lit on arrival')
 // Search with the keyboard.
 await p.waitForSelector('#list .game');await light(p,'#find');await tap(p,A);assert(await p.locator('.padKeyboard').isVisible())
 await tap(p,A);assert.equal(await p.inputValue('#find'),'g');await tap(p,LB);await tap(p,RIGHT);await tap(p,A);await tap(p,RB)
 assert.equal(await p.inputValue('#find'),'gH ');await p.waitForTimeout(300);await shot(p,'keyboard');await tap(p,X);await tap(p,LT);await tap(p,A);assert.equal(await p.inputValue('#find'),'gHH')
 for(let i=0;i<3;i++)await tap(p,i<2?X:RT);await tap(p,X)
 await tap(p,B);assert.equal(await p.locator('.padKeyboard').count(),0);assert.equal(await lit(p),'find')
 await p.evaluate(()=>{const f=document.querySelector('#find');f.value='';f.dispatchEvent(new Event('input'))});await p.waitForTimeout(700)
 // A list, then JSON signs.
 await light(p,'#example');await tap(p,A);assert(await p.locator('.padList').isVisible());await frames(p,20);await shot(p,'list')
 await tap(p,DOWN);await tap(p,A);assert.equal(await p.locator('.padList').count(),0);assert.equal(await lit(p),'example');assert((await p.inputValue('#code')).startsWith('{'))
 await light(p,'#code');await tap(p,A);await tap(p,LB);await tap(p,LB);await tap(p,A);assert.match(await p.inputValue('#code'),/[-:;,.!?_/]$/);await tap(p,X);await tap(p,Y)
 // Back from a page.
 const c0=await p.inputValue('#code');assert(c0)
 await leave(p,B,/^\/homepage$/)
 // The map.
 await leave(p,LB,/^\/games\/scout$/);await p.waitForFunction("document.querySelector('#facts').children.length>0",null,{timeout:40000})
 await light(p,'#map');await tap(p,A);const place=await p.evaluate('location.search');await stick(p,[1,0,0,0],700);await p.waitForTimeout(600);await shot(p,'map');await tap(p,A);await frames(p)
 assert.notEqual(await p.evaluate('location.search'),place);await tap(p,B);assert.match(p.url(),/scout/)
 await light(p,'#facing');await tap(p,A);const f=await p.inputValue('#facing');await tap(p,RIGHT);assert.notEqual(await p.inputValue('#facing'),f);await tap(p,B)
 await leave(p,B,/^\/games$/)
 assert.deepEqual(p.errors,[]);await p.context().close()
 const xbox=await visit('/simulations',{viewport:{width:900,height:600}});await tap(xbox,A);await shot(xbox,'small')
 assert(await xbox.evaluate('document.documentElement.scrollWidth<=innerWidth'));await xbox.context().close()
}

if(!part||part==='game'){
 const ready=p=>p.waitForFunction("typeof started!=='undefined'&&started&&document.readyState==='complete'&&!!alpine.hydro?.()",null,{timeout:60000})
 const p=await visit('/games');await p.waitForSelector('#list .game');await tap(p,DOWN)
 const link='#list a[href*="'+added.id+'"]';await light(p,link)
 await leave(p,A,/^\/\?game=/);await ready(p);await p.waitForTimeout(1500);await shot(p,'in-game')
 // Start, Website, and back to the game that was chosen.
 const open=async()=>{for(let i=0;i<8&&!await p.evaluate("$('menu').open");i++){await p.evaluate(()=>padSet([9]));await p.waitForTimeout(200);await p.evaluate(()=>padSet());await p.waitForTimeout(400)}}
 await open();assert(await p.evaluate("$('menu').open"));await p.evaluate("$('websiteButton').focus()");await p.waitForTimeout(300);await shot(p,'menu')
 await leave(p,A,/^\/games$/);await p.waitForSelector('#list .game');await p.waitForTimeout(700)
 assert(await p.locator('.padBar').isVisible());assert.equal(await p.evaluate('sitePad.lit?.search'),'?game='+added.id);await shot(p,'back')
 // Start goes to the world.
 await p.evaluate(()=>padSet([14]));await p.waitForTimeout(100);await p.evaluate(()=>padSet());await p.waitForTimeout(100)
 await leave(p,START,/^\/$/);await ready(p);assert.deepEqual(p.errors,[]);await p.context().close()
}
await fetch(url+'/api/games/'+added.id,{method:'DELETE',headers:{authorization:'Bearer '+added.key}})
await browser.close();console.log('The website works with a controller.')
