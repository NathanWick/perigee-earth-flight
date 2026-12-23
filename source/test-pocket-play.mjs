// Take, browse, save and delete photos in a running game:
// node source/test-pocket-play.mjs [http://127.0.0.1:3000] [screenshot directory]
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
const {chromium}=createRequire(import.meta.url)('playwright')
const B=process.argv[2]||'http://127.0.0.1:3000/',shots=process.argv[3]
const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
const errors=[]
async function start(options,surface='gpu'){
 const c=await browser.newContext(options),p=await c.newPage()
 p.on('pageerror',e=>errors.push(e.stack.slice(0,500)))
 await p.addInitScript(v=>{
  localStorage.setItem('perigee.surface',v)
  window.game={index:0,id:'Xbox',mapping:'standard',buttons:Array.from({length:18},()=>({pressed:false,value:0})),axes:[0,0,0,0]}
  Object.defineProperty(navigator,'getGamepads',{value:()=>[game]})
 },surface)
 await p.goto(B)
 await p.waitForFunction("typeof started!=='undefined'&&started&&typeof pocketPhone!=='undefined'&&document.readyState==='complete'",null,{timeout:90000})
 return p
}
const shot=(p,name)=>shots?p.screenshot({path:shots+'/pocket-'+name+'.png'}):null
const until=(p,test)=>p.waitForFunction(test,null,{timeout:20000})
try{
 const p=await start({viewport:{width:1280,height:720},acceptDownloads:true})
 await p.evaluate(()=>{s.third=false})
 // Keyboard.
 await p.keyboard.press('Shift+C');await until(p,"trail.pocket&&!pocketGlass.hidden&&pocketGlass.style.transform.startsWith('matrix3d')")
 await p.keyboard.press('x');await until(p,'pocketPhone.count===1')
 await p.keyboard.press(']');await p.keyboard.press(']');assert.equal(await p.evaluate('pocketPhone.zoom'),2)
 const lens=await p.evaluate('s.lens');await p.waitForTimeout(320)
 await p.keyboard.press('x');await until(p,'pocketPhone.count===2&&!pocketPhone.busy')
 assert.equal(await p.evaluate('s.lens'),lens,'zoomed photo changed the view')
 await shot(p,'camera')
 await p.keyboard.press('c');await until(p,'pocketPhone.photo?.id===2');await p.waitForTimeout(900);await shot(p,'album')
 // A photo holds a real picture, not a cleared canvas.
 const spread=await p.evaluate(()=>{
  const g=Object.assign(document.createElement('canvas'),{width:40,height:40}).getContext('2d')
  g.drawImage(pocketPhone.photo.image,0,0,40,40)
  const d=g.getImageData(0,0,40,40).data;let lo=255,hi=0
  for(let i=0;i<d.length;i+=4){lo=Math.min(lo,d[i+1]);hi=Math.max(hi,d[i+1])}
  return hi-lo
 })
 assert(spread>60,'photo is blank, spread '+spread)
 await p.keyboard.press('[');await until(p,'pocketPhone.photo?.id===1')
 const [file]=await Promise.all([p.waitForEvent('download'),p.keyboard.press('Enter')])
 assert(/^photo-.*\.jpg$/.test(file.suggestedFilename()))
 await p.keyboard.press('Backspace');assert.equal(await p.evaluate('pocketPhone.count'),2,'deleted without asking')
 await p.keyboard.press('Backspace');await until(p,'pocketPhone.count===1')
 // Controller, including the wheel item.
 await p.evaluate(()=>{
  let now=performance.now()
  window.tap=i=>{for(const on of [true,false]){game.buttons=Array.from({length:18},(_,j)=>({pressed:on&&j===i,value:+(on&&j===i)}));pad.poll(now=Math.max(now+35,performance.now()))}}
 })
 const tap=async i=>{await p.evaluate(i=>tap(i),i);await p.waitForTimeout(350)}
 await tap(16)
 await tap(6);assert.equal(await p.evaluate('pocketPhone.mode'),'camera')
 await p.waitForTimeout(320);await tap(7);await until(p,'pocketPhone.count===2&&!pocketPhone.busy')
 await tap(14);assert.equal(await p.evaluate('pocketPhone.zoom'),1.5)
 await tap(1);assert.equal(await p.evaluate('trail.pocket'),false)
 // Third person docks the same screen, where a cursor or finger can use it.
 await p.evaluate(()=>{s.third=true;trail.select(16)});await until(p,"pocketGlass.classList.contains('docked')")
 const box=await p.evaluate(()=>{const b=pocketGlass.getBoundingClientRect();return [b.left,b.top,b.width,b.height]})
 const press=(x,y)=>p.mouse.click(box[0]+box[2]*x,box[1]+box[3]*y)
 await press(.5,.835);await until(p,'pocketPhone.count===3&&!pocketPhone.busy');await shot(p,'third')
 await press(.72,.965);assert.equal(await p.evaluate('pocketPhone.mode'),'photos')
 // The album survives a reload and the phone is not saved as the held tool.
 await p.reload();await until(p,"typeof started!=='undefined'&&started&&typeof pocketPhone!=='undefined'&&document.readyState==='complete'")
 assert.equal(await p.evaluate('trail.pocket'),false)
 await p.evaluate('trail.select(16)');await until(p,'pocketPhone.count===3')
 // The diagnostics tool still has its readings.
 await p.keyboard.press('Shift+P');await until(p,"fieldPhone.active&&fieldPhone&&document.getElementById('fieldPhone').innerText.includes('DIAGNOSTICS')&&pocketGlass.hidden")
 assert(await p.locator('#fieldPhone #pacing').isVisible());await shot(p,'diagnostics')
 await p.context().close()
 // A touch screen, which draws everything into one canvas.
 const t=await start({viewport:{width:844,height:390},hasTouch:true,isMobile:true})
 await t.evaluate('trail.select(16)');await until(t,'!pocketGlass.hidden');await t.waitForTimeout(600)
 await t.evaluate('trail.action()');await until(t,'pocketPhone.count===1&&!pocketPhone.busy');await shot(t,'touch')
 // The tabs stay clear of the belt and the jump button.
 await t.touchscreen.tap(...await t.evaluate(()=>{const b=pocketGlass.getBoundingClientRect();return [b.left+b.width*.7,b.bottom-b.height*.05]}))
 assert.equal(await t.evaluate('pocketPhone.mode'),'photos');await t.waitForTimeout(1200);await shot(t,'touch-album')
 await t.touchscreen.tap(...await t.evaluate(()=>{const b=pocketGlass.getBoundingClientRect();return [b.left+b.width*.3,b.bottom-b.height*.05]}))
 assert.equal(await t.evaluate('pocketPhone.mode'),'camera')
 // The software renderer has no WebGL canvas to copy.
 const u=await start({viewport:{width:960,height:540}},'cpu')
 await u.evaluate('trail.select(16)');await until(u,'!pocketGlass.hidden')
 await u.evaluate('trail.action()');await until(u,'pocketPhone.count===1&&!pocketPhone.busy');await shot(u,'software')
 assert.deepEqual(errors,[])
 console.log('Phone photos by keyboard, controller, cursor and touch, album, save, delete and reload passed')
}finally{await browser.close()}
