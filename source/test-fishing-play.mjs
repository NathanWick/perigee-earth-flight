// Fishing in the running game, from the cast to the plate.
// node source/test-fishing-play.mjs [http://127.0.0.1:3000] [folder for pictures] [keys|touch|pad]
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)('playwright')
const url=process.argv[2]||'http://127.0.0.1:3000/',out=process.argv[3],hands=process.argv[4]||'keys'
const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
const touch=hands==='touch',size=touch?{width:390,height:760}:{width:1280,height:720}
const c=await browser.newContext({viewport:size,screen:size,hasTouch:touch,isMobile:touch}),p=await c.newPage(),faults=[]
p.on('pageerror',e=>faults.push(e.message))
await p.addInitScript(pad=>{
 localStorage.setItem('perigee.lessons','{"met":true,"done":[]}')
 if(!pad)return
 const game=globalThis.fakePad={id:'Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 0b13)',index:0,mapping:'standard',connected:true,timestamp:1,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,touched:false,value:0}))}
 Object.defineProperty(navigator,'getGamepads',{value:()=>[game]})
 addEventListener('load',()=>{const e=new Event('gamepadconnected');Object.defineProperty(e,'gamepad',{value:game});dispatchEvent(e)})
},hands==='pad')
await p.goto(url)
await p.waitForFunction("typeof started!=='undefined'&&started&&!paused&&document.readyState==='complete'",null,{timeout:90000})
const cdp=touch&&await c.newCDPSession(p)
const button=(i,on)=>p.evaluate(([i,on])=>{const b=fakePad.buttons[i];b.pressed=b.touched=on;b.value=+on;fakePad.timestamp++},[i,on])
let thumb
async function down(){
 if(hands==='keys')return p.keyboard.down('x')
 if(hands==='pad')return button(7,true)
 const b=await p.locator('#useItem').boundingBox();thumb={x:b.x+b.width/2,y:b.y+b.height/2}
 return cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[thumb]})
}
const up=()=>hands==='keys'?p.keyboard.up('x'):hands==='pad'?button(7,false):cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
const shot=name=>out?p.screenshot({path:out+'/fishing-'+hands+'-'+name+'.png'}):null
const state=()=>p.evaluate('fishing.state')
if(hands==='pad'){await button(0,true);await p.waitForTimeout(250);await button(0,false);await p.waitForFunction('pad.using');await p.waitForTimeout(1500)}
// Stand on the bank of the nearest pond.
await p.evaluate(()=>{
 const m=alpine.hydro(),q=ponds.near(...alpine.local(s),3000);let best
 for(let r=2;r<60&&!best;r++)for(let a=0;a<6.28;a+=.2){const x=q.x+r*Math.cos(a),y=q.y+r*Math.sin(a);if(m.waterDepth(x,y)<.02&&Math.abs(m.terrainLevel(x,y)-q.level)<1.5){best=[x,y];break}}
 s.lat=HOME_LAT+best[1]/R;s.lon=HOME_LON+best[0]/(R*Math.cos(HOME_LAT));s.yaw=Math.atan2(q.x-best[0],q.y-best[1]);s.tilt=-.12
})
await p.waitForTimeout(1800)
if(hands==='keys'){await p.keyboard.press('Shift+Digit4')}
else await p.evaluate('trail.select(19)')
await p.waitForTimeout(700);assert(await p.evaluate('trail.rod'),'the rod is out')
let caught=0
for(let i=0;i<10&&!caught;i++){
 await down();await p.waitForFunction("fishing.state==='wind'",null,{timeout:5000})
 await p.waitForFunction("fishing.goal?.water?.depth>1.6||fishing.power===1",null,{polling:20});if(!i)await shot('cast')
 await up();await p.waitForFunction("!['wind','fly'].includes(fishing.state)",null,{timeout:15000})
 if(await state()!=='float'){await p.waitForFunction("fishing.state==='ready'");continue}
 if(!i){await p.waitForTimeout(800);await shot('float')}
 // A slow computer lets go late, and the float lands by the far bank.
 if(await p.evaluate('!fishing.fish')){await p.evaluate('fishing.stop()');continue}
 await p.waitForFunction("/^Now/.test(fishing.hint())||fishing.state!=='float'",null,{timeout:60000,polling:20})
 await down();await p.waitForTimeout(60);if(await state()!=='fight'){await up();await p.evaluate('fishing.stop()');continue}
 let held=true,n=0
 for(const end=Date.now()+60000;Date.now()<end&&await state()==='fight';){
  const level=await p.evaluate("$('lineMeter').dataset.level")
  if(held!==(level!=='high')){held=!held;await(held?down():up())}
  if(++n===10)await shot('fight')
  await p.waitForTimeout(80)
 }
 if(held)await up()
 caught=+['lift','show'].includes(await state())
 if(!caught)await p.waitForFunction("fishing.state==='ready'")
}
assert(caught,'nothing landed in ten casts')
await p.waitForTimeout(1500);await shot('caught')
const fish=await p.evaluate('fishing.caught.name'),bag=()=>p.evaluate(k=>JSON.parse((globalThis.worldVault||localStorage).getItem('perigee.pack.v1')).goods[k],fish)
console.log(hands+': caught',fish,await p.evaluate('fishing.hint()'));assert.equal(await bag(),1)
assert.notEqual(await p.evaluate(()=>JSON.parse((globalThis.worldVault||localStorage).getItem('perigee.rangers.1'))?.hand),19,'the rod is never in the save')
// Put it away, sell one and cook one.
await p.evaluate(k=>{trail.select(-1);trials.materials=false;fieldcraft.earn(k,2);fieldcraft.earn('log',4);fieldcraft.earn('kindling',2)
 globalThis.menus=[];const show=itemDial.show;itemDial.show=o=>{menus.push(o);return show.call(itemDial,o)}},fish)
assert.equal(await p.evaluate('fishing.state'),'ready')
const last="menus.at(-1)",pick=(list,name)=>p.evaluate(([list,name])=>{const it=eval(list).find(i=>i.name.startsWith(name));if(!it)throw Error('No '+name+' in '+eval(list).map(i=>i.name));it.choose?.();return !!it.disabled},[list,name])
await p.evaluate("$('viewPack').onclick()");assert.equal(await p.evaluate("!!menus.at(-1).items.find(i=>i.name==='Catch').children[0].disabled"),true,'no fire, no meal')
await shot('pack')
await pick(last+'.items','Trade')
const sell=await p.evaluate(k=>{const find=l=>{for(const i of l||[]){if(i.name==='Sell 1'&&i.art===makings.goods[k].art())return i;const q=find(i.children);if(q)return q}};const i=find(menus.at(-1).items);i?.choose();return !!i},fish)
assert(sell,'the market takes it');assert.equal(await bag(),2)
const shut=async()=>{await p.evaluate(()=>{for(let i=0;i<5&&document.querySelector('dialog[open]');i++)for(const d of document.querySelectorAll('dialog[open]'))if(d.id==='itemDial')$('dialBack').click();else d.close();if(paused)menu(false);if(panel)openPanel('')});await p.waitForTimeout(900)}
await shut()
await p.evaluate(()=>{const q=lessonSite(alpine.hydro(),...alpine.local(s));s.lat=HOME_LAT+q.y/R;s.lon=HOME_LON+q.x/(R*Math.cos(HOME_LAT))})
await p.waitForTimeout(1500)
for(let i=0;i<12;i++){await p.evaluate("$('viewPack').onclick()");if(!await p.evaluate("$('makeFire').disabled"))break;await shut();await p.evaluate('s.yaw+=.6')}
await p.evaluate("$('makeFire').click()");await shut()
await p.evaluate(()=>{const d=1.4;s.lat+=d*Math.cos(s.yaw)/R;s.lon+=d*Math.sin(s.yaw)/(R*Math.cos(HOME_LAT));trail.hurt?.({id:1,type:9,x:0,y:0,z:0},true,0,true,0)})
await p.waitForTimeout(1200);await p.evaluate("$('viewPack').onclick()");await shot('fire')
assert.equal(await p.evaluate("(()=>{const i=menus.at(-1).items.find(i=>i.name==='Catch').children[0];if(!i.disabled)i.choose();return i.disabled})()"),false,'cooked at the fire')
assert.equal(await bag(),1);await p.waitForTimeout(400);await shot('ate')
assert.deepEqual(faults,[]);await browser.close()
console.log('Fishing works in the game with '+hands)
