// The Settings page in the running game: with a mouse, a controller and on a
// phone. Old choices stay, and the picture choices do what they say.
// node source/test-settings-page-play.mjs [http://127.0.0.1:3000] [folder for pictures]
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)('playwright')
const url=process.argv[2]||'http://127.0.0.1:3000',out=process.argv[3]
const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
const ready="typeof started!=='undefined'&&started&&!paused&&document.readyState==='complete'&&!!globalThis.settingsPage"
const sections=['setGame','setPicture','setSound','setScreen','setControls','setVehicles']
async function visit(kept={},options={viewport:{width:1280,height:720}}){
 const c=await browser.newContext(options),p=await c.newPage();p.errors=[];p.on('pageerror',e=>p.errors.push(e.message))
 await p.addInitScript(kept=>{localStorage.setItem('perigee.lessons','{"met":true,"done":[]}');if(!localStorage.getItem('seen')){localStorage.setItem('seen','1');for(const k in kept)localStorage.setItem(k,kept[k])}},kept)
 await p.goto(url);await p.waitForFunction(ready,null,{timeout:90000});return p
}
const reload=async p=>{await p.reload();await p.waitForFunction(ready,null,{timeout:90000});await p.evaluate('openSettings()')}
const done=async p=>{assert.deepEqual(p.errors,[]);await p.context().close()}
const shown=p=>p.evaluate("[...document.querySelectorAll('.setPanel')].filter(e=>!e.hidden).map(e=>e.id).join()")
const value=(p,id)=>p.evaluate(id=>$(id).value,id),pressed=(p,id)=>p.evaluate(id=>$(id).getAttribute('aria-pressed'),id)

async function mouse(){
 // Someone who chose all this in the old Settings.
 const p=await visit({'perigee.grass':'light','perigee.superSprint':'1','perigee.runBoost':'super','perigee.flySprint':'1','perigee.flightBoost':'8','nmc.villageTrolls':'0','nmc.setting.vehicleGravity':'Moon','nmc.targetTint':'0','perigee.truckGrapple':'1','nmc.setting.perigee.renderDistance':'150'})
 await p.keyboard.press('Escape',{delay:60});await p.waitForFunction("playMenu.current==='optionsPage'")
 assert.deepEqual(await Promise.all(['grassSetting','sprintSpeed','airSprint','villageFolk','vehicleGravity','renderDistance','pictureChoice'].map(id=>value(p,id))),['light','super','8','people','Moon','150','own'])
 assert.equal(await pressed(p,'targetTint'),'false');assert.equal(await pressed(p,'truckGrapple'),'true')
 for(const id of sections){await p.click('#'+id+'Tab');assert.equal(await shown(p),id);if(out)await p.screenshot({path:out+'/'+id+'.png'})
  // Every row says what it is.
  assert.deepEqual(await p.evaluate(id=>[...$(id).querySelectorAll('.setRow')].filter(e=>e.checkVisibility()&&!e.textContent.trim()).map(e=>e.id),id),[])}
 await p.click('#setControlsTab');await p.selectOption('#sprintSpeed','2');await p.selectOption('#airSprint','0')
 await p.click('#setVehiclesTab');await p.click('#landToggle');await p.selectOption('#vehicleGravity','Mars');assert.equal(await p.evaluate('physicalBodies.pull'),.378)
 await p.click('#setScreenTab');await p.click('#targetTint');assert.equal(await p.evaluate('earthBoot.state.highlight'),true)
 await p.click('#setSoundTab');const before=await p.evaluate('audio');await p.click('#menuSound');assert.equal(await p.evaluate('audio'),!before);assert.equal(await pressed(p,'menuSound'),String(!before))
 await p.click('#setGameTab');await p.selectOption('#villageFolk','trolls')
 // The list of controls leads back here.
 await p.click('#setControlsTab');await p.click('#setControls [data-page=controlsPage]');assert.equal(await p.evaluate('playMenu.current'),'controlsPage')
 await p.keyboard.press('Escape',{delay:60});assert.equal(await p.evaluate('playMenu.current'),'optionsPage');assert.equal(await shown(p),'setControls')
 // Ready-made pictures, and back to the player's own.
 await p.click('#setPictureTab');await p.selectOption('#pictureChoice','smooth')
 assert.deepEqual([await p.evaluate('sward.mode'),await p.evaluate('upscale.mode'),await p.evaluate('earthBoot.state.range'),await pressed(p,'cragLines')],['simple','fast',1.1,'false'])
 await p.selectOption('#pictureChoice','auto');assert(await p.evaluate("enhanced.automatic&&upscale.automatic&&sward.mode==='full'"))
 await p.selectOption('#pictureChoice','own');assert.deepEqual([await p.evaluate('sward.mode'),await value(p,'renderDistance')],['light','150'])
 await p.selectOption('#pictureChoice','pretty');assert.equal(await p.evaluate('enhanced.chosen'),'on')
 await reload(p)
 assert.deepEqual(await Promise.all(['pictureChoice','sprintSpeed','airSprint','vehicleGravity','villageFolk'].map(id=>value(p,id))),['pretty','2','0','Mars','trolls'])
 assert.equal(await pressed(p,'landToggle'),'false');assert.equal(await pressed(p,'targetTint'),'true')
 // Search opens the right section, also inside the fine tuning.
 await p.evaluate("playMenu.page('optionsPage',$('treeDetailDistance'))");assert.equal(await p.evaluate('document.activeElement.id'),'treeDetailDistance');assert.equal(await shown(p),'setPicture')
 await done(p)
}
async function controller(){
 const p=await visit()
 await p.evaluate("window.game={index:0,id:'DualSense',mapping:'standard',connected:true,timestamp:1,axes:[0,0,0,0],buttons:Array.from({length:18},()=>({pressed:false,value:0}))};Object.defineProperty(navigator,'getGamepads',{value:()=>[game]})")
 const push=async n=>{for(const on of [true,false]){await p.evaluate(([n,on])=>{game.buttons[n]={pressed:on,value:+on};game.timestamp++},[n,on]);await p.waitForFunction(([n,on])=>pad.held(n)===on,[n,on],{timeout:9000});await p.waitForTimeout(60)}}
 const at=()=>p.evaluate('document.activeElement.id')
 await push(13);await p.evaluate('openSettings()');await p.waitForTimeout(300);assert.equal(await at(),'setGameTab')
 assert.equal(await value(p,'pictureChoice'),'auto','a new player')
 await push(15);assert.equal(await at(),'setPictureTab');await push(13);assert.equal(await at(),'pictureChoice')
 await push(15);assert.equal(await value(p,'pictureChoice'),'smooth');await push(14);assert.equal(await value(p,'pictureChoice'),'auto')
 await push(13);await push(0);assert(await p.evaluate("$('steady').checked"));if(out)await p.screenshot({path:out+'/controller.png'})
 // Up from any row leads to the open section, never to another one.
 await push(12);await push(12);assert.equal(await at(),'setPictureTab')
 for(const id of [...sections.slice(2),...sections.slice(0,1)]){await push(7);assert.equal(await at(),id+'Tab');assert.equal(await shown(p),id)}
 await push(6);assert.equal(await shown(p),'setVehicles');await push(1);assert.equal(await p.evaluate('playMenu.current'),'');await done(p)
}
async function phone(){
 const p=await visit({},{viewport:{width:390,height:760},hasTouch:true,isMobile:true});await p.evaluate('openSettings()')
 assert.equal(await value(p,'pictureChoice'),'auto','a new phone')
 for(const id of sections){
  await p.tap('#'+id+'Tab');assert.equal(await shown(p),id)
  if(id==='setPicture')await p.tap('#pictureMore summary')
  const bad=await p.evaluate(id=>[...$(id).querySelectorAll('.setRow')].filter(e=>e.checkVisibility()).filter(e=>{const r=e.getBoundingClientRect();return r.left<0||r.right>innerWidth||r.height<44||e.scrollWidth>e.clientWidth+1}).map(e=>e.textContent),id)
  assert.deepEqual(bad,[],id)
 }
 await done(p)
}
await Promise.all([mouse(),controller(),phone()]);await browser.close()
console.log('Settings: six sections, old choices kept, with mouse, controller and phone')
