// The Effects Studio in the running game: stepping, stepping back to the same
// picture, five strengths, several effects at once, measuring and leaving.
// node source/test-effect-studio-play.mjs [http://127.0.0.1:3000] [folder for pictures]
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)('playwright')
const url=process.argv[2]||'http://127.0.0.1:3000',out=process.argv[3]
const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
const p=await browser.newPage({viewport:{width:1100,height:680}}),errors=[]
p.on('pageerror',e=>errors.push(e.message))
await p.addInitScript(()=>localStorage.setItem('perigee.lessons','{"met":true,"done":[]}'))
const until=(test,timeout=60000)=>p.waitForFunction(test,null,{timeout})
const idle=()=>until('effectStudio.active&&!effectStudio.measuring&&!effectStudio.state.waiting&&!effectStudio.state.settle&&!effectStudio.state.comparing')
const state=()=>p.evaluate('effectStudio.state'),shot=n=>out&&p.screenshot({path:out+'/effect-studio-'+n+'.png'})
const picture=()=>p.evaluate(()=>{const c=document.createElement('canvas'),g=c.getContext('2d');c.width=275;c.height=170;for(const [from,a] of sceneLayers())if(from?.width){g.globalAlpha=a;g.drawImage(from,0,0,275,170)}return [...g.getImageData(0,0,275,170).data]})
const apart=(a,b)=>a.filter((v,i)=>Math.abs(v-b[i])>12).length/a.length
await p.goto(url.replace(/\/$/,'')+'/?world=own&studio=1&blank=grass');await idle()

// A second on, a frame on and a frame back.
await p.selectOption('#effectStudio select[aria-label="Length of a step"]','3');await p.keyboard.press('ArrowRight');await idle()
let q=await state();assert.equal(q.kind,'nuclear burst');assert(q.struck&&Math.abs(q.time-1)<1e-6,'a second after the strike: '+q.time)
await p.evaluate('effectStudio.stride=1');const first=await picture()
await p.keyboard.press('ArrowRight');await idle();assert(Math.abs((await state()).time-61/60)<1e-6)
await p.keyboard.press('ArrowLeft');await idle();q=await state();assert(Math.abs(q.time-1)<1e-6)
const again=apart(first,await picture());assert(again<.01,'the same frame again, '+again+' differs')
await shot('frame')
// The clock stands still while the camera moves.
const clock=await p.evaluate('s.time'),was=await p.evaluate('[...vantage.roaming.p]')
await p.keyboard.down('KeyW');await p.waitForTimeout(500);await p.keyboard.up('KeyW')
assert.equal(await p.evaluate('s.time'),clock);assert.notDeepEqual(await p.evaluate('[...vantage.roaming.p]'),was)
// All five strengths at this moment.
await p.keyboard.press('KeyB');await until('effectStudio.state.comparing===false');assert.equal(await p.locator('.sheet canvas').count(),5);await shot('five')
await p.locator('.sheet button').nth(4).click();await idle();q=await state();assert(q.power===5&&Math.abs(q.time-1)<1e-6)
// Another effect beside it, both striking together.
await p.getByRole('button',{name:'Add another'}).click();await p.selectOption('#effectStudio select[aria-label="Effect"]','volcano');await idle()
await p.evaluate('effectStudio.stride=3;effectStudio.forward()');await idle()
assert.deepEqual((await p.evaluate('forces.running.map(q=>q.kind)')).sort(),['nuclear burst','volcano'])
// What it costs.
await p.keyboard.press('KeyM');await p.getByRole('button',{name:'Measure this moment'}).click();await until('!effectStudio.measuring',240000)
const text=await p.evaluate('effectStudio.copy()');assert.match(text,/Added by the effects: [\d.]+ ms/);assert.match(text,/Volcano · Level 5: /);assert.match(text,/Working it out/)
await p.waitForTimeout(600);await shot('cost')
assert.equal((await state()).time.toFixed(3),'1.000','measuring ends on the same frame')
await p.locator('.chip button').nth(1).click();await idle();assert.equal(await p.evaluate('effectStudio.cast.length'),1)
await p.locator('#effectStudio header button').first().click();await p.waitForURL(u=>!/studio/.test(u.href),{timeout:30000})
assert.deepEqual(errors,[])
console.log('Effects Studio: stepping, strengths, several effects, costs and leaving work in the game')
await browser.close()
