// Menu choices are written at once, are the same in every world, and never
// change what a world file holds. Every switch in the menus must be kept.
import assert from 'node:assert/strict'
import {webcrypto} from 'node:crypto'
import {readFileSync} from 'node:fs'
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8')
const vaultSource=read('public/world-vault.js'),{openWorldVault,fieldStorage}=Function(vaultSource+';return {openWorldVault,fieldStorage}')()
const storage=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k),key:i=>[...m.keys()][i],get length(){return m.size}}}
const localStorage=storage(),sessionStorage=storage()
const load=()=>{const g={};Function('globalThis','localStorage',read('public/settings.js'))(g,localStorage);return g.playerSettings}
const open=async(extra={})=>{
 const playerSettings=load(),v=openWorldVault({localStorage,sessionStorage,crypto:webcrypto,playerSettings,...extra})
 await v.open();return v
}
const far='perigee.renderDistance',lab='perigee.trials.v1',sky='perigee.sky.v1'
// Old worlds bring their settings with them.
localStorage.setItem(far,'230')
let v=await open()
assert.equal(v.getItem(far),'230');assert.equal(load().get(far),'230')
// The page closes before the world was saved again.
v.setItem(far,'150');v.setItem(lab,'{"noClouds":true}');v.setItem(sky,'{"calm":true}')
v=await open()
assert.equal(v.getItem(far),'150','a quick refresh lost a slider')
assert.equal(v.getItem(lab),'{"noClouds":true}','a quick refresh lost a switch')
assert.equal(v.getItem(sky),'{"calm":true}')
await v.commit({})
// A new world starts with the last choices, then may have its own rules.
const first=v.current.id,second=await v.create('Second')
v.select(second.id);v=await open()
assert.equal(v.current.id,second.id)
assert.equal(v.getItem(far),'150');assert.equal(v.getItem(lab),'{"noClouds":true}')
v.setItem(far,'260');v.setItem(lab,'{"noClouds":false}');await v.commit({})
v.select(first);v=await open()
assert.equal(v.getItem(far),'260','the picture differs between worlds')
assert.equal(v.getItem(lab),'{"noClouds":true}','a world lost its own rules')
// World files keep their shape.
const file=v.unpack(v.portable({...v.current,entries:v.snapshot()}))
assert.equal(file.entries[far],'260')
assert(!v.portable(v.current).includes('nmc.setting'))
// The shared world never takes a sky from a player's own world.
{
 const own=storage(),shared=await open({localStorage:own,sessionStorage:storage(),place:'world',choices:load().forWorld([sky])})
 assert.equal(shared.getItem(far),'260');assert.equal(shared.getItem(sky),null)
 shared.setItem(far,'180');v=await open();assert.equal(v.getItem(far),'180','a choice made in the shared world was lost')
}
// A test world keeps the picture but never changes the player's rules.
{
 const page={localStorage,sessionStorage,crypto:webcrypto,playerSettings:load()},test=openWorldVault(fieldStorage(page))
 await test.open();assert.equal(test.getItem(far),'180');assert.equal(test.getItem('perigee.winter'),'off')
 test.setItem(lab,'{"materials":false}');test.setItem(far,'200')
 v=await open();assert.equal(v.getItem(lab),'{"noClouds":true}');assert.equal(v.getItem(far),'200')
}
// A damaged entry or blocked storage must not stop the game.
localStorage.setItem('nmc.setting.'+lab,'{');v=await open();assert(v.getItem(lab))
{
 const g={},bad={getItem(){throw 1},setItem(){throw 1}}
 Function('globalThis','localStorage',read('public/settings.js'))(g,bad)
 g.playerSettings.set('x',1);assert.equal(g.playerSettings.get('x'),null)
}
// data-keep puts a control back and tells its own handlers.
{
 const heard=[],handlers={},box={type:'checkbox',checked:false,dataset:{keep:'demo'},dispatchEvent:e=>heard.push(e.type),addEventListener:(t,f)=>handlers[t]=f}
 const store=storage(),start=()=>{let ready;const g={document:{addEventListener:(t,f)=>ready=f}};Function('globalThis','localStorage','document',read('public/settings.js'))(g,store,{querySelectorAll:()=>[box]});ready()}
 start();assert.equal(heard.length,0);box.checked=true;handlers.change();box.checked=false
 start();assert.equal(box.checked,true);assert.deepEqual(heard,['input','change'])
}
// Every switch, slider and list in the menus, and where it is kept.
const kept={
 villageFolk:'trail nmc.villageTrolls',vehicleGravity:'buggy vehicleGravity',grassSetting:'sward perigee.grass',pictureChoice:'settings-page ownPicture',menuSound:'flight sound',
 powerLayout:'god perigee.godLayout',divineHands:'divine perigee.hands',eggSetting:'play perigee.paintedEggs',targetTint:'play nmc.targetTint',
 controlGuide:'flood nmc.controlGuide',clearView:'phone-screen perigee.clearView',clearHands:'clear-hands clearHands',questFilms:'quest-film nmc.questFilms',truckGrapple:'buggy perigee.truckGrapple',
 petZoc:'play perigee.petZoc',autoGraphics:'auto-graphics perigee.autoGraphics',upscaleMode:'upscale perigee.upscale',enhancedLook:'enhanced perigee.enhanced',renderDistance:'settings perigee.renderDistance',
 detailDistance:'settings perigee.detailDistance',treeDetailDistance:'settings perigee.treeDetailDistance',detailHeight:'play perigee.detailHeight',
 beamToggle:'settings perigee.shipLights',landToggle:'settings perigee.shipLights',beamFlux:'settings perigee.shipLights',beamAngle:'settings perigee.shipLights',beamTilt:'settings perigee.shipLights',sprintSpeed:'controller perigee.superSprint',
 airSprint:'controller perigee.flySprint',gameFlight:'games gameFlight',rifleAim:'marksman nmc.rifleAim',musicVolume:'music nmc.music',steady:'settings perigee.steady',
 christmas:'settings perigee.winter',alwaysDay:'settings perigee.sky.v1',noWeather:'settings perigee.sky.v1',weatherSwitch:'settings perigee.sky.v1',naturalMeteors:'world-events perigee.meteors',
 cragLines:'play cragLines',eventPin:'event-watch perigee.eventWatch',fairClouds:'settings perigee.fairClouds'
}
const html=read('source/shell.html'),page=id=>{const a=html.indexOf('id="'+id+'"');assert(a>0,id);const b=html.indexOf('class="menuPage"',a+80);return html.slice(a,b)}
let seen=0
for(const id of ['optionsPage','labPage','worldTools'])for(const [tag] of page(id).matchAll(/<(?:input|select|button)\b[^>]*>/g)){
 if(!/<input|<select|aria-pressed=|role="switch"/.test(tag)||tag.includes('data-keep='))continue
 const name=/\bid="([^"]+)"/.exec(tag)?.[1]
 // Which world is made, what a page does next and typed text are not settings.
 if(!name||/type="(?:text|file|search|password)"/.test(tag)||['worldBase','worldRoads'].includes(name))continue
 const where=kept[name]
 assert(where,'The setting "'+name+'" is not remembered. Use playerSettings or data-keep (public/settings.js), then list it here.')
 const [file,key]=where.split(' ')
 assert(read('public/'+file+'.js').includes(key),name+' is no longer kept under '+key);seen++
}
assert(seen>=20,'the menus were not found: '+seen)
for(const [file,name] of [['flight','sound'],['god','godClouds'],['chart','mapRivers'],['buggy','vehicleGravity'],['sky-time','figures']])
 assert(read('public/'+file+'.js').includes("playerSettings?.set('"+name+"'"),name)
assert(html.indexOf('./settings.js')<html.indexOf('./account.js')&&html.indexOf('./account.js')<html.indexOf('./world-vault.js'))
console.log('Settings survive a quick refresh, new worlds, the shared world and new builds ('+seen+' menu switches checked)')
