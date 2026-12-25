// Play on a phone-sized touch screen in a running game: look, walk, chop, put
// the axe away, choose tools and drive, with real touches.
// node source/test-phone-play.mjs [http://127.0.0.1:3000] [screenshot directory]
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)('playwright')
const url=process.argv[2]||'http://127.0.0.1:3000/',shots=process.argv[3]
const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
async function play(name,viewport){
 const context=await browser.newContext({viewport,screen:viewport,hasTouch:true,isMobile:true}),page=await context.newPage(),faults=[]
 page.on('pageerror',e=>faults.push(e.message))
 await page.goto(url)
 await page.waitForFunction(()=>typeof started!=='undefined'&&started&&!document.getElementById('load'),null,{timeout:60000})
 await page.waitForTimeout(1500)
 const cdp=await context.newCDPSession(page),send=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
 const wait=ms=>page.waitForTimeout(ms),state=()=>page.evaluate(()=>({hand:trail.hand,yaw:s.yaw,tilt:s.tilt,lat:s.lat,lon:s.lon,v:s.v,run:!!keys.dash,duck:!!s.ducking,use:document.getElementById('useItem').checkVisibility()&&document.getElementById('useItem').textContent}))
 const middle=async id=>{const b=await page.locator(id).boundingBox();assert(b,name+': '+id+' is on screen');return {x:b.x+b.width/2,y:b.y+b.height/2}}
 const tap=async(p,ms=60)=>{await send('touchStart',[{...p,id:1}]);await wait(ms);await send('touchEnd',[]);await wait(350)}
 const drag=async(from,by,steps=8)=>{
  await send('touchStart',[{...from,id:1}])
  for(let i=1;i<=steps;i++){await send('touchMove',[{x:from.x+by.x*i/steps,y:from.y+by.y*i/steps,id:1}]);await wait(20)}
  await send('touchEnd',[]);await wait(350)
 }
 const shot=async n=>{if(shots)await page.screenshot({path:shots+'/phone-'+name+'-'+n+'.png'})}
 const view={x:viewport.width*.5,y:viewport.height*.45}
 assert.equal(await page.evaluate(()=>trail.hand),-1,'the game starts with empty hands')
 // Notices leave out keys that a phone does not have.
 assert.deepEqual(await page.evaluate(()=>['W drive · Shift boost','Axe  ·  Hold click or X to chop','Touchdown · E to dismount','Tin filled · 12 L · Use again to pour'].map(phoneScreen.words)),
  ['','Axe','Touchdown','Tin filled · 12 L · Use again to pour'])

 // Only the stick, jump, hand and menu, plus a door or ship within reach.
 const shown=await page.evaluate(()=>[...document.querySelectorAll('#hud button,#fpsCounter,#pilotHud,#fieldStatus,#miniMap,#belt,#toolBadge')].filter(e=>e.checkVisibility({visibilityProperty:true})).map(e=>e.id))
 assert.deepEqual(shown.filter(id=>!['exit','interact'].includes(id)).sort(),['handTool','jump','pause','stick'],name+': '+shown)
 await shot('empty')

 // Looking round and tapping never take anything out.
 let a=await state();await drag(view,{x:-90,y:20});let b=await state()
 assert(Math.abs(b.yaw-a.yaw)>.1,'a drag turns the view');assert.equal(b.hand,-1,'looking keeps the hands empty')
 await tap(view);assert.equal((await state()).hand,-1,'a tap keeps the hands empty')

 // Walk, then run by pushing past the ring, and look with the other thumb.
 const stick=await middle('#stick');a=await state()
 await send('touchStart',[{...stick,id:1}]);await send('touchMove',[{x:stick.x,y:stick.y-40,id:1}]);await wait(900)
 b=await state();assert(b.v>.5&&!b.run,'the stick walks')
 await send('touchMove',[{x:stick.x,y:stick.y-85,id:1}]);await wait(300);assert((await state()).run,'pushing past the ring runs')
 const hold={x:stick.x,y:stick.y-85,id:1},yaw=(await state()).yaw
 await send('touchStart',[hold,{...view,id:2}])
 for(let i=1;i<=6;i++){await send('touchMove',[hold,{x:view.x+i*8,y:view.y,id:2}]);await wait(20)}
 await wait(250)
 // A third finger does not throw the view about.
 const before=(await state()).yaw
 await send('touchStart',[hold,{x:view.x+48,y:view.y,id:2},{x:view.x+100,y:view.y-90,id:3}])
 await send('touchMove',[hold,{x:view.x+48,y:view.y,id:2},{x:view.x+101,y:view.y-90,id:3}]);await wait(60)
 const after=await state();assert(Math.abs(before-yaw)>.05);assert(Math.abs(after.yaw-before)<.02,'one finger owns the view')
 await send('touchEnd',[]);await wait(400);b=await state()
 assert(!b.run&&b.hand===-1,'walking keeps the hands empty')
 assert(Math.hypot(b.lat-a.lat,b.lon-a.lon)>1e-8,'the player moved')

 // The tray opens, gives the axe, and folds away.
 await tap(await middle('#handTool'));await shot('wheel')
 const place=n=>'#toolWheel .place:nth-of-type('+(n+1)+')'
 await tap(await middle(place(0)));b=await state()
 assert.equal(b.hand,0);assert.equal(b.use,'Chop');assert(!await page.locator('#toolWheel').isVisible(),'the wheel closes')
 await shot('axe')
 // Turning with the axe out does not swing it.
 const swings=()=>page.evaluate(()=>window.__swings)
 await page.evaluate(()=>{window.__swings=0;const f=fieldcraft.holdAxe;fieldcraft.holdAxe=(...a)=>{window.__swings++;return f(...a)}})
 await drag(view,{x:70,y:-10});assert.equal(await swings(),0,'turning does not swing')
 await tap(view);assert(await swings()>0,'a tap swings')
 // The empty hand puts it away. A place that waits for its tool gives nothing.
 await tap(await middle('#handTool'));await tap(await middle('#wheelEmpty'));b=await state();assert.equal(b.hand,-1,'the axe goes away')
 await tap(await middle('#handTool'));await tap(await middle(place(5)));assert.equal((await state()).hand,-1,'no fishing rod yet')
 await tap(await middle('#handTool'));await tap(await middle(place(1)));assert.equal((await state()).hand,5)
 // The laser comes out in the mode that is tapped.
 await tap(await middle('#handTool'));await tap(await middle(place(2)));assert.equal((await state()).hand,8)
 await tap(await middle('#handTool'));await shot('laser');await tap(await middle('#toolWheel .modes button:nth-child(3)'));assert.equal(await page.evaluate(()=>trail.beamMode),'Trench')
 // One touch: press the button, slide to a tool and let go. A tap outside closes.
 {const from=await middle('#handTool');await send('touchStart',[{...from,id:1}]);await wait(120);const to=await middle(place(11))
  for(let i=1;i<=6;i++){await send('touchMove',[{x:from.x+(to.x-from.x)*i/6,y:from.y+(to.y-from.y)*i/6,id:1}]);await wait(20)}
  await send('touchEnd',[]);await wait(350);assert.equal((await state()).hand,1,'a slide takes the sword')}
 await tap(await middle('#handTool'));await tap({x:8,y:viewport.height*.2});assert(!await page.locator('#toolWheel').isVisible())
 await tap(await middle('#handTool'));await tap(await middle('#wheelEmpty'));assert.equal((await state()).hand,-1)
 await tap(await middle('#handTool'));await tap(await middle('#trayCrouch'));assert((await state()).duck,'crouch')
 await tap(await middle('#wingDown'));assert(!(await state()).duck,'stand')

 // With empty hands the button appears at a tree, chops it and stays put.
 const tree=await page.evaluate(async()=>{
  const m=alpine.hydro(),[x,y]=alpine.local(s),frame=()=>new Promise(r=>setTimeout(r,120))
  const at={lat:s.lat,lon:s.lon,yaw:s.yaw}
  for(let r=20;r<160;r+=5)for(let k=0;k<24;k++){
   const a=x+r*Math.cos(k*.262),b=y+r*Math.sin(k*.262)
   for(let u=-2;u<=2;u+=.5)for(let v=-2;v<=2;v+=.5)if(m.treeNear?.(a+u,b+v,.05)&&!m.covered(a+u,b+v,m.terrainLevel(a+u,b+v)+1)){
    const q=[a+u,b+v-1.9]
    if(m.treeNear(...q,.4)||m.waterDepth(...q)>0)continue
    s.lat=HOME_LAT+q[1]/R;s.lon=HOME_LON+q[0]/(R*Math.cos(HOME_LAT));s.yaw=0;s.tilt=-.0;forge.settle(s)
    for(const t of [0,.12,.25]){s.tilt=t;for(let i=0;i<4;i++)await frame();if(trail.reach?.hand===0)return trail.reach}
   }
  }
  Object.assign(s,at);return null
 })
 assert(tree,'found a tree to stand at');await wait(400)
 b=await state();assert.equal(b.hand,-1);assert.equal(b.use,tree.verb,'the button names what it will do');await shot('tree')
 const use=await middle('#useItem');await send('touchStart',[{...use,id:1}]);await wait(2600);await send('touchEnd',[]);await shot('chopping')
 assert.equal((await state()).hand,0);assert(await swings()>1,'holding the button chops')
 // The full screen is one switch away, and comes back.
 await page.evaluate(()=>document.getElementById('clearView').click());await wait(400)
 assert(await page.locator('#pilotHud').isVisible()&&await page.locator('#belt').isVisible())
 await page.evaluate(()=>document.getElementById('clearView').click());await wait(400)
 assert(!await page.locator('#pilotHud').isVisible())
 assert.deepEqual(faults,[]);await context.close()
 console.log(name+': looking, walking, running, tools, empty hands and chopping by touch')
}
try{await Promise.all([play('upright',{width:390,height:760}),play('sideways',{width:844,height:390})])}
finally{await browser.close()}
