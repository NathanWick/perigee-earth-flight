// Search the running game with a controller and a keyboard, on both screens the
// controller's keyboard lays out for, and check that the last search returns.
// node source/test-search-keyboard-play.mjs [http://127.0.0.1:3000] [folder for pictures]
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)('playwright')
const url=process.argv[2]||'http://127.0.0.1:3000/',out=process.argv[3]
const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
const p=await browser.newPage({viewport:{width:1280,height:720}}),errors=[]
p.on('pageerror',e=>errors.push(e.message))
await p.addInitScript(()=>{
 localStorage.setItem('perigee.lessons','{"met":true,"done":[]}')
 const raf=window.requestAnimationFrame.bind(window)
 // The test polls the controller itself, so the drawing loop can rest.
 window.requestAnimationFrame=f=>f.name==='loop'&&window.resting?0:raf(f)
 const g={index:0,id:'DualSense Wireless Controller',mapping:'standard',buttons:[],axes:[0,0,0,0]}
 Object.defineProperty(navigator,'getGamepads',{value:()=>[g]})
 let now=1e6
 window.poll=(keys=[],ms=30,axes=[0,0,0,0])=>{
  g.axes=axes;g.buttons=Array.from({length:18},(_,i)=>({pressed:keys.includes(i),value:+keys.includes(i)}));pad.poll(now+=ms)}
 window.tap=(...n)=>{for(const k of n){poll([k]);poll()}}
 window.find=()=>{poll();poll([4,5]);poll([4,5],750);poll();poll([2]);poll([2],560);poll()}
 window.state=()=>({open:document.getElementById('quickFind').open,text:document.getElementById('searchInput').value,
  keys:!!document.getElementById('padText'),at:document.activeElement.textContent.slice(0,40),
  top:document.querySelector('#findRows [aria-current=true] strong')?.textContent,
  dead:[...document.querySelectorAll('#padText .nowhere')].map(b=>b.textContent).join('')})
})
const start=async()=>{
 await p.waitForFunction("typeof started!=='undefined'&&started&&!paused&&document.readyState==='complete'",null,{timeout:90000})
 await p.evaluate('resting=true')
}
const shot=n=>out&&p.screenshot({path:out+'/'+n+'.png'})
const run=code=>p.evaluate(`(()=>{${code};return state()})()`)
await p.goto(url);await start()
let q=await run('find()')
assert(q.open&&q.keys&&q.at==='G'&&q.text==='',JSON.stringify(q))
await shot('first')
// G down to B, up twice and left twice to E, down to D.
q=await run('tap(13,0,12,12,14,14,0,13,0)')
assert.equal(q.text,'BED');assert(q.dead.includes('Q')&&!q.dead.includes('Space'),q.dead)
await shot('typed')
const first=q.top
q=await run('poll([],30,[0,0,0,1]);poll()')
assert.notEqual(q.top,first,'the right stick browses while typing')
const second=q.top
q=await run('tap(3)');assert(!q.keys&&q.top===second,'the choice survives going to the results')
await shot('results')
q=await run('tap(1)');assert(!q.open)
await p.reload();await start()
q=await run('find()');assert.equal(q.text,'BED','the last search returns after a reload');assert.equal(q.top,first);assert.equal(q.dead,'')
await shot('returned')
q=await run('tap(0)');assert.equal(q.text,'G','a letter starts a new search')
q=await run('tap(1,1)');assert(!q.open)
q=await run('find();tap(2)');assert.equal(q.text,'','erase clears it at once')
q=await run('tap(13,0);tap(7)');assert(!q.open,'the right trigger takes the highlighted result')
await p.reload();await start()
// The same search from a keyboard: remembered text is selected, so typing replaces it.
await p.keyboard.press('Tab');await p.keyboard.press('Slash')
q=await run('');assert(q.open&&q.text==='B',JSON.stringify(q));await p.keyboard.type('tomato')
assert.equal((await run('')).text,'tomato');await p.keyboard.press('Escape')
await p.keyboard.press('Tab');await p.keyboard.press('Slash');assert.equal((await run('')).text,'tomato')
await p.keyboard.press('Escape')
const fits=()=>p.evaluate(()=>{
 const keys=[...document.querySelectorAll('#padText button:not(.padTextHelp)')].map(e=>e.getBoundingClientRect())
 return keys.length>0&&keys.every(r=>r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&r.width>20)})
// Other text fields use the same keys in their own style, down to a phone's width.
for(const [width,height] of [[1280,720],[844,390],[390,760]]){
 await p.setViewportSize({width,height})
 await run('find()');await shot('search-'+width)
 assert(await fits(),'every search key is on screen at '+width+' by '+height)
 await run('tap(1,1);fieldGuide.open();poll();tap(10)');await shot('guide-'+width)
 const why=await p.evaluate("JSON.stringify([document.getElementById('fieldGuide').scrollLeft,document.getElementById('padText').getBoundingClientRect()])")
 assert(await fits(),'every guide key is on screen at '+width+' by '+height+' '+why);await run('tap(1);poll();tap(1)')
}
assert.deepEqual(errors,[]);await browser.close()
console.log('Search by controller and keyboard passed in the game')
