// Things of the screen in a running game, with a mouse and keys on a computer
// and two thumbs on a phone, upright and sideways.
// node source/test-game-display-play.mjs [http://127.0.0.1:3000] [screenshot directory]
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)('playwright')
const url=process.argv[2]||'http://127.0.0.1:3000/',shots=process.argv[3]
const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
// One of each, in looks of their own, while the player walks about.
const all={id:'all',name:'One of each',note:'',intro:'Hello',solo:true,minutes:5,vars:{score:7,aboard:12,power:20,steam:6},modes:[{id:'a',name:'A',note:''}],show:[['S','{score}']],results:[{title:'Over',text:''}],
 screen:{bare:true,card:false,color:'#d98a4e',paper:'#2b1a10e6',ink:'#ffeeda'},view:{from:'above',distance:14,tilt:-50},
 scene:{pictures:{wheel:{size:[20,20],parts:[{shape:'ball',size:17,color:'#00000000',edge:'#e8b27a',wide:2},...[0,45,90,135].map(turn=>({shape:'box',size:[19,1.6],turn,color:'#e8b27a'})),{shape:'ball',size:5,color:'#8a4b22'}]}},
  kinds:{hut:{name:'Hut',look:'camp',r:2,hp:10,fixed:true},
   stick:{name:'Stick',screen:{form:'stick',knob:'wheel'}},bell:{name:'Bell',screen:{form:'button',label:'Bell'}},horn:{name:'Horn',screen:{form:'button',picture:'storm',size:13}},
   lever:{name:'Lever',screen:{form:'slider',way:'up',dock:'right',size:[9,34],input:'none',sets:'power',range:[0,40],stays:true,label:'{power}'}},
   ark:{name:'Ark',screen:{form:'meter',label:'Aboard {aboard} of 20',value:'$aboard',most:20,steps:20}},steam:{name:'Steam',screen:{form:'meter',way:'round',size:15,value:'$steam',most:9}},hut2:{name:'Hut health',screen:{form:'meter',way:'up',size:20,dock:'left',of:'hut'}},
   sign:{name:'Sign',screen:{form:'board',letters:'serif',title:'Noah’s Yard',rows:[['Score','{score}'],['Time','{left}']],press:true}}},
  rules:[{on:'act',when:{value:'bell'},add:{score:1}},{on:'act',when:{value:'sign'},add:{score:100}}]},
 narrator:{controls:{side:true,forward:true,run:true},setup:{start:[{kind:'hut',at:[0,8]},...['stick','bell','horn','lever','ark','steam','hut2','sign'].map(kind=>({kind}))]}}}
async function play(name,viewport,touch){
 const context=await browser.newContext({viewport,screen:viewport,hasTouch:touch,isMobile:touch}),page=await context.newPage(),faults=[]
 page.on('pageerror',e=>faults.push(e.message))
 await page.goto(url);await page.waitForFunction(()=>typeof started!=='undefined'&&started&&!document.getElementById('load'),null,{timeout:90000})
 const cdp=await context.newCDPSession(page),send=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints}),wait=ms=>page.waitForTimeout(ms)
 const shot=n=>shots&&page.screenshot({path:shots+'/display-'+name+'-'+n+'.png'})
 const middle=async(form,i=0)=>{const b=await page.locator('.gameThing[data-form='+form+'] .gameBody').nth(i).boundingBox();assert(b,form);return {x:b.x+b.width/2,y:b.y+b.height/2,w:b.width,h:b.height}}
 const apart=()=>page.evaluate(()=>{
  const list=[...document.querySelectorAll('.gameThing')].concat([...document.querySelectorAll('#pause,#exit,#gameCard')]).filter(e=>e.checkVisibility({visibilityProperty:true})).map(e=>({n:e.id||e.getAttribute('aria-label'),r:e.getBoundingClientRect()})),out=[]
  for(const [i,a] of list.entries()){if(a.r.left<-1||a.r.top<-1||a.r.right>innerWidth+1||a.r.bottom>innerHeight+1)out.push(a.n+' leaves the screen');for(const b of list.slice(i+1))if(a.r.left<b.r.right-1&&a.r.right>b.r.left+1&&a.r.top<b.r.bottom-1&&a.r.bottom>b.r.top+1)out.push(a.n+' over '+b.n)}
  return out})
 const state=()=>page.evaluate(()=>{const c=games.cast,a=c.actors.find(a=>a.kind==='cannon');return {x:a&&c.frame.of(a.p)[0],...games.active.vars,me:alpine.local(s),free:!document.pointerLockElement}})
 // Glim cannon: the slider with one hand and the button with the other.
 assert.equal(await page.evaluate(()=>games.why('cannon')||games.start('cannon')),true);await wait(1500)
 let slider=await middle('slider'),fire=await middle('button'),a=await state();const right={x:slider.x+slider.w*.4,y:slider.y,id:1}
 if(touch){await send('touchStart',[{...slider,id:1}]);await send('touchMove',[right]);await send('touchStart',[right,{x:fire.x,y:fire.y,id:2}])}
 else{assert(await page.evaluate(()=>games.pointer));await page.mouse.move(slider.x,slider.y);await page.mouse.down();await page.mouse.move(right.x,right.y,{steps:3});await page.keyboard.down('KeyY')}
 await wait(1100);let b=await state();assert(b.x>a.x+6,name+': the slider moves the cannon '+b.x);await shot('cannon')
 assert.deepEqual(b.me,a.me,'the player stays');assert(await page.evaluate(()=>games.cast.stats.made)>40,'holding the button keeps firing')
 if(touch)await send('touchEnd',[]);else{await page.mouse.up();await page.keyboard.up('KeyY');await page.keyboard.down('KeyA');await wait(700);await page.keyboard.up('KeyA');a=b;b=await state();assert(b.x<a.x-5,'keys move the same slider');assert(b.free)}
 await wait(300);a=await state();await wait(300);assert.equal((await state()).x,a.x,'let go, it stands still')
 await page.evaluate(()=>games.stop());assert.equal(await page.locator('.gameThing').count(),0)
 // One of each, and nothing lies on anything else.
 assert.equal(await page.evaluate(g=>{games.bring([g],'test');return games.start('all')},all),true);await wait(9500);await shot('all')
 assert.deepEqual(await apart(),[],name)
 const where=()=>page.evaluate(()=>[...document.querySelectorAll('.gameThing')].map(e=>{const r=e.getBoundingClientRect();return [Math.round(r.x),Math.round(r.y)]}))
 const spots=JSON.stringify(await where()),stick=await middle('stick');a=await state()
 if(touch){await send('touchStart',[{...stick,id:1}]);await send('touchMove',[{x:stick.x,y:stick.y-stick.h/2,id:1}])}else await page.keyboard.down('KeyW')
 await wait(1200);b=await state();assert(Math.hypot(b.me[0]-a.me[0],b.me[1]-a.me[1])>1,'the stick walks');assert.equal(JSON.stringify(await where()),spots,'nothing on the screen moves with the player')
 assert(await page.evaluate(()=>games.cast.control('stick').set[1]>.9),'the stick shows it')
 if(touch)await send('touchEnd',[]);else await page.keyboard.up('KeyW')
 const press=async p=>{if(touch){await send('touchStart',[{x:p.x,y:p.y,id:1}]);await wait(60);await send('touchEnd',[])}else await page.mouse.click(p.x,p.y);await wait(200)}
 await press(await middle('button'));assert.equal((await state()).score,8);const sign=await page.locator('.gameThing[data-form=board]').boundingBox();await press({x:sign.x+sign.width/2,y:sign.y+sign.height/2});assert.equal((await state()).score,108,'a board can be pressed too')
 const lever=await middle('slider');await press({x:lever.x,y:lever.y-lever.h*.49});assert.equal((await state()).power,40,'a slider stays where it is put')
 await page.evaluate(()=>games.stop());assert.deepEqual(faults,[]);console.log(name+' passed');await context.close()
}
try{const list=[['computer',{width:1280,height:760},false],['phone',{width:390,height:760},true],['sideways',{width:760,height:390},true]],done=await Promise.allSettled(list.map(o=>play(...o)));for(const d of done)if(d.reason)console.error(d.reason);if(done.some(d=>d.reason))process.exitCode=1}finally{await browser.close()}
