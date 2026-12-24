// Shared world and online saves in separate browser profiles, against a
// running local game with an empty room database:
// node source/test-account-play.mjs [http://127.0.0.1:3000] [screenshot directory]
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
const {chromium}=createRequire(import.meta.url)('playwright')
const B=(process.argv[2]||'http://127.0.0.1:3000').replace(/\/$/,''),shots=process.argv[3]
const log=console.log,shot=async(p,name)=>{if(shots)await p.screenshot({path:shots+'/'+name+'.png'})}
;(async()=>{
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
const mk=async n=>{const c=await b.newContext({viewport:{width:1000,height:680}});const p=await c.newPage();p.n=n;p.on('pageerror',e=>log('ERR',n,e.stack.slice(0,400)));return p}
const ready=p=>p.waitForFunction("typeof started!=='undefined'&&started&&typeof fieldGuide!=='undefined'&&document.readyState==='complete'",null,{timeout:90000})
const menu=p=>p.evaluate(()=>{menu(true);document.getElementById('accountButton').click()})
const name='T'+Date.now()%1e8
const a=await mk('a'),c=await mk('c')
await Promise.all([a.goto(B+'/world'),c.goto(B+'/world')]);await Promise.all([ready(a),ready(c)])
await Promise.all([a,c].map(p=>p.waitForFunction('joined&&peers.size===1',null,{timeout:30000})))
log('two guests share /world, no clicks',a.url(),await a.evaluate('[paused,s.walk]'))
// One player blasts a crater. The other sees it, and so does anyone who arrives later.
const depth=p=>p.evaluate(()=>alpine.hydro().elevation(130,90))
const ground=await depth(c)
await a.evaluate(z=>forge.campEdit(130,90,Math.floor(z),8),ground)
await c.waitForFunction(z=>Math.abs(alpine.hydro().elevation(130,90)-z)>.2,ground,{timeout:15000})
const dug=await depth(c);log('crater is shared',ground,dug)
await shot(a,'world')
await a.evaluate(()=>{menu(true)});await a.waitForTimeout(500);await shot(a,'menu')
await a.evaluate(()=>document.getElementById('accountButton').click());await a.waitForTimeout(600);await shot(a,'guest')
await a.fill('#accountNewName',name);await a.fill('#accountNewPassword','Hunter two');await a.click('#accountCreate')
await a.waitForFunction("document.getElementById('accountMessage').textContent.startsWith('Saved online as')",null,{timeout:20000})
await shot(a,'member');log('signed up & saved')
await a.evaluate(()=>menu(false))
await c.waitForFunction(n=>[...peers.keys()].some(id=>callsign(id)===n),name,{timeout:30000});log('other player sees the name')
await shot(c,'peer')
// move & collect, then save
await a.evaluate(()=>{displace(s,40,25);fieldcraft.reward(7)});await a.waitForTimeout(1500)
const before=await a.evaluate(()=>({p:alpine.local(s),logs:fieldcraft.logs}))
await menu(a);await a.click('#accountDone');await a.waitForFunction("document.getElementById('accountMessage').textContent==='Saved online.'",null,{timeout:15000})
await a.evaluate(()=>menu(false))
// another computer
const d=await mk('d');await d.goto(B+'/world');await ready(d);await d.waitForFunction('joined')
await menu(d);await d.fill('#accountFind',name.slice(0,5));await d.waitForTimeout(700)
await d.click('#accountList button:has-text("'+name+'")');await shot(d,'unlock')
await d.fill('#accountUnlockPassword','wrong');await d.click('#accountOpen')
await d.waitForFunction("document.getElementById('accountMessage').textContent.includes('match')",null,{timeout:15000});log('wrong password refused')
await d.fill('#accountUnlockPassword','HUNTER TWO')
await Promise.all([d.waitForNavigation(),d.click('#accountOpen')]);await ready(d);await d.waitForFunction('joined')
const after=await d.evaluate(()=>({p:alpine.local(s),logs:fieldcraft.logs,name:account.name}))
assert.equal(await depth(d),dug);log(before,after);assert(Math.hypot(before.p[0]-after.p[0],before.p[1]-after.p[1])<3);assert.equal(before.logs,after.logs)
// root on the same browser: straight into solo, cloud solo save made
await d.goto(B+'/');await ready(d);log('root',await d.evaluate('[room,paused,worldVault.current.name,s.walk]'))
await d.evaluate(()=>{fieldcraft.reward(3);displace(s,60,0)});await d.waitForTimeout(1500)
await menu(d);await d.click('#accountDone');await d.waitForFunction("document.getElementById('accountMessage').textContent==='Saved online.'",null,{timeout:15000})
const solo=await d.evaluate(()=>({p:alpine.local(s),logs:fieldcraft.logs}))
// computer with own guest solo world signs in
const e=await mk('e');await e.goto(B+'/');await ready(e);await e.evaluate(()=>fieldcraft.reward(99));await e.waitForTimeout(1200)
await menu(e);await e.waitForSelector('#accountList button');await e.fill('#accountFind',name);await e.waitForTimeout(700);await e.click('#accountList button');await e.fill('#accountUnlockPassword','hunter two')
await Promise.all([e.waitForNavigation(),e.click('#accountOpen')]);await ready(e)
assert.equal(await d.evaluate('room'),'');const got=await e.evaluate(async()=>({p:alpine.local(s),logs:fieldcraft.logs,worlds:(await worldVault.list()).map(w=>[w.id.slice(0,8),w.name]),links:localStorage['nmc.accountWorlds']}))
log(solo,got);assert.equal(got.logs,solo.logs);assert.equal(got.worlds.length,2)
// e saves newer, d reload picks it up, keeps its own copy
await e.evaluate(()=>fieldcraft.reward(5));await e.waitForTimeout(1300);await menu(e);await e.click('#accountDone');await e.waitForFunction("document.getElementById('accountMessage').textContent==='Saved online.'",null,{timeout:15000})
await menu(d);await d.click('#accountDone');await d.waitForFunction("document.getElementById('accountMessage').textContent.includes('newer')",null,{timeout:15000});log('older device cannot overwrite')
await d.reload();await ready(d);log(await d.evaluate(async()=>[fieldcraft.logs,(await worldVault.list()).map(w=>[w.id.slice(-10),w.name])]))
assert.equal(await d.evaluate('fieldcraft.logs'),solo.logs+5)
// The whole sign-in works from a controller, including typing.
const g=await mk('g');await g.goto(B+'/');await ready(g)
await g.evaluate(()=>{
 const game={index:0,id:'Xbox',mapping:'standard',buttons:[],axes:[0,0,0,0]}
 Object.defineProperty(navigator,'getGamepads',{value:()=>[game]})
 let now=performance.now()
 const poll=(...k)=>{game.buttons=Array.from({length:18},(_,i)=>({pressed:k.includes(i),value:+k.includes(i)}));pad.poll(now+=35)}
 window.tap=(...k)=>{poll(...k);poll()}
 window.seek=q=>{for(let i=0;i<200&&!document.activeElement.matches(q);i++)tap(5);if(!document.activeElement.matches(q))throw Error('Cannot reach '+q)}
 window.type=text=>{
  for(const ch of text){
   const at=()=>document.activeElement.getBoundingClientRect(),to=[...document.querySelectorAll('#padText button')].find(b=>b.textContent===ch).getBoundingClientRect()
   for(let i=0;i<9&&Math.abs(at().top-to.top)>2;i++)tap(13)
   for(let i=0;i<9&&Math.abs(at().left-to.left)>2;i++)tap(15)
   tap(0)
  }
  tap(3)
 }
 poll();tap(9)
})
const padName='P'+name.slice(1)
await g.evaluate(n=>{seek('#accountButton');tap(0);seek('#accountNewName');tap(0);type(n);seek('#accountNewPassword');tap(0);type('ABC1');seek('#accountCreate')},padName)
await shot(g,'pad')
await g.evaluate(()=>tap(0))
await g.waitForFunction("document.getElementById('accountMessage').textContent.startsWith('Saved online as')",null,{timeout:20000})
await g.evaluate(()=>{seek('#accountLeave');tap(0)})
await g.waitForFunction(n=>!account.name&&document.getElementById('accountList').textContent.includes(n),padName,{timeout:15000})
await g.evaluate(n=>{
 for(let i=0;i<80;i++){tap(5);if(document.activeElement.closest('#accountList')&&document.activeElement.textContent.startsWith(n))break}
 tap(0);if(document.activeElement.id!=='accountUnlockPassword')throw Error('No password prompt '+document.activeElement.outerHTML)
 tap(0);type('ABC1');seek('#accountOpen')
},padName)
await shot(g,'padUnlock')
await Promise.all([g.waitForNavigation(),g.evaluate(()=>setTimeout(()=>tap(0)))]);await ready(g)
assert.equal(await g.evaluate('account.name'),padName);log('controller sign-up, sign-out and sign-in passed')
// leave shared world
await a.evaluate(()=>leaveRoom());await a.waitForURL(B+'/');await ready(a);log('leave ->',a.url(),await a.evaluate('[room,worldVault.current.name,fieldcraft.logs]'))
await b.close()})().catch(e=>{console.log('FAIL',e.message);process.exit(1)})
