// A shared house in the running game: share it, open the link as somebody
// else, place it, reload, take it back, and once more in a room for two.
// node source/test-builds-play.mjs [http://127.0.0.1:3000] [folder for pictures] [solo|room|pad]
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)('playwright')
const url=(process.argv[2]||'http://127.0.0.1:3000').replace(/\/$/,''),out=process.argv[3]||'',part=process.argv[4]
const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
const log=(...a)=>console.log(...a)
async function visit(path='/',options={},saved={}){
 const c=await browser.newContext({viewport:{width:1280,height:720},...options}),p=await c.newPage();p.errors=[]
 p.on('pageerror',e=>p.errors.push(e.message))
 await p.addInitScript(o=>{localStorage.setItem('perigee.lessons','{"met":true,"done":[]}');for(const k in o)localStorage.setItem(k,o[k])},saved)
 await p.goto(url+path);await ready(p);return p
}
const ready=p=>p.waitForFunction("typeof started!=='undefined'&&started&&!paused&&document.readyState==='complete'&&!!alpine.hydro?.()",null,{timeout:45000})
const shot=(p,name)=>out&&p.screenshot({path:out+'/'+name+'.png'})
const wood=p=>p.evaluate("fieldcraft.standingTimber(-1e5,-1e5,1e5,1e5).length")
const said=(p,text)=>p.waitForFunction(t=>document.body.innerText.includes(t),text,{timeout:20000})
// Four walls with a doorway and a window, a roof and a chair, out in a field.
const raise=p=>p.evaluate(async()=>{
 const geo=createJoinery(),kind=k=>geo.recipes.findIndex(r=>r[0]===k)+1,[x,y]=alpine.local(s),m=alpine.hydro()
 const X=x+Math.sin(s.yaw)*6,Y=y+Math.cos(s.yaw)*6
 let z=-1e9;for(const a of [-2,0,2])for(const b of [-2,0,2])z=Math.max(z,m.terrainLevel(X+a,Y+b))
 const put=(k,a,b,c,yaw)=>{if(!forge.campEdit(0,0,[4,k,300,18,0x70432a,...[X+a,Y+b,z+c,yaw,0,0].map(v=>Math.round(v*1000)),1000],234))throw Error('no edit')}
 const wall=kind('wallKit')
 put(wall,0,-1.6,0,0);put(wall,1.6,0,0,90);put(wall,0,1.6,0,0);put(wall,-1.6,0,0,90);put(kind('rocker'),0,.3,0,20)
 return [X,Y,z]
})
// A maker with a house in a field, and its link.
async function house(saved){
 const maker=await visit('/',{},saved)
 await field(maker);const n0=await wood(maker);await raise(maker);await maker.waitForTimeout(1500)
 return {maker,built:await wood(maker)-n0}
}
const field=(p,x=-90,y=60)=>p.evaluate(([x,y])=>{const m=alpine.hydro();setGeo(s,HOME_LAT+y/R,HOME_LON+x/(R*Math.cos(HOME_LAT)),0,0);Object.assign(s,{feet:m.terrainLevel(x,y),jump:0,yaw:0,tilt:.1})},[x,y]).then(()=>p.waitForTimeout(600))
const data=p=>p.evaluate('fieldcraft.readBuild().data')
async function link(maker){
 const {data,pieces}=await maker.evaluate('fieldcraft.readBuild()')
 const r=await fetch(url+'/api/builds',{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+crypto.randomUUID().replaceAll('-','')},body:JSON.stringify({name:'Lake hut',data,pieces,size:[4,4,3]})})
 return '/resources/'+(await r.json()).id
}
const inHand=p=>p.waitForFunction('fieldcraft.holdsBuild',null,{timeout:20000})
if(!part||part==='solo'){
 const {maker,built}=await house();log('built',built);assert(built>20)
 await shot(maker,'1-house')
 await maker.evaluate('builds.open()');await maker.waitForTimeout(1500);await shot(maker,'2-dial')
 await maker.evaluate("menu(false);builds.share()");await maker.waitForTimeout(400)
 await maker.fill('#shareName','Lake <b>hut</b>');await shot(maker,'3-share')
 await maker.click('#shareSend');await maker.waitForFunction("$('shareLink').value",null,{timeout:15000})
 const link=await maker.inputValue('#shareLink');log('link',link,await maker.textContent('#shareAbout'));await shot(maker,'4-link')
 await maker.click('#shareClose');await maker.waitForFunction('!paused');assert.deepEqual(maker.errors,[])
 const query=link.slice(link.indexOf('/resources'))
 // Somebody else opens the link.
 const guest=await visit(query);
 await inHand(guest)
 const g0=await wood(guest);await guest.waitForTimeout(800);await shot(guest,'5-ghost')
 await guest.keyboard.press('ArrowRight');await guest.keyboard.press('ArrowUp');await guest.keyboard.press('ArrowDown');await guest.waitForTimeout(400)
 await shot(guest,'6-turned')
 await guest.keyboard.press('Enter');await guest.waitForTimeout(2500);await shot(guest,'7-placed')
 log('placed',await wood(guest)-g0);assert.equal(await wood(guest)-g0,built)
 assert(!guest.url().includes('build='));await guest.waitForTimeout(3000)
 await guest.reload();await ready(guest);await guest.waitForTimeout(1500);log('after reload',await wood(guest)-g0);assert.equal(await wood(guest)-g0,built)
 // A second copy, turned, and taken back.
 await guest.evaluate(id=>builds.place(id),query.split('/')[2]);await guest.waitForTimeout(1500)
 await guest.evaluate('s.yaw+=2.2');await guest.waitForTimeout(700);await shot(guest,'8-second')
 await guest.keyboard.press('Enter');await guest.waitForTimeout(1500);assert.equal(await wood(guest)-g0,2*built)
 assert(await guest.evaluate('fieldcraft.takeBack()'));await guest.waitForTimeout(1000);assert.equal(await wood(guest)-g0,built);assert.deepEqual(guest.errors,[])
 // The page.
 const c=await browser.newContext({viewport:{width:1280,height:900}}),page=await c.newPage();page.on('pageerror',e=>{throw e})
 await page.goto(url+'/resources');await page.waitForSelector('.view svg');await shot(page,'9-page')
 await page.setViewportSize({width:390,height:760});await page.waitForTimeout(300);await shot(page,'10-page-phone')
 assert(await page.evaluate('document.documentElement.scrollWidth<=innerWidth'))
}
if(!part||part==='pad'){
 // The same with a controller, then on a phone, on the slow renderer, and
 // putting it away with Backspace.
 const {maker,built}=await house(),at=await link(maker);await maker.context().close()
 const p=await visit(at,{},{'perigee.surface':'cpu'});await inHand(p)
 const n=await wood(p),press=async(...b)=>{await p.evaluate(b=>{game.buttons=Array.from({length:18},(_,i)=>({pressed:b.includes(i),value:+b.includes(i)}))},b);await p.waitForTimeout(260);await p.evaluate('game.buttons=game.buttons.map(()=>({pressed:false,value:0}))');await p.waitForTimeout(260)}
 await p.evaluate("window.game={index:0,id:'DualSense',mapping:'standard',connected:true,timestamp:1,axes:[0,0,0,0],buttons:Array.from({length:18},()=>({pressed:false,value:0}))};Object.defineProperty(navigator,'getGamepads',{value:()=>[game]})")
 await press(5);await press(15);await press(12);await p.waitForTimeout(400);await shot(p,'pad');log('controller',await p.evaluate("[pad.using,fieldcraft.holdsBuild].join()"))
 await inHand(p);await press(7);await p.waitForTimeout(1500);assert.equal(await wood(p)-n,built,'RT places');assert.deepEqual(p.errors,[]);await p.context().close()
 const q=await visit(at,{viewport:{width:390,height:760},hasTouch:true,isMobile:true});await inHand(q);await q.waitForTimeout(600);await shot(q,'phone')
 const m=await wood(q);await q.locator('[data-key="joinPlace"]').tap();await q.waitForTimeout(1500);assert.equal(await wood(q)-m,built,'a tap places');assert.deepEqual(q.errors,[]);await q.context().close()
 const k=await visit(at);await inHand(k);await k.keyboard.press('Backspace');await k.waitForTimeout(400)
 assert(!await k.evaluate('fieldcraft.wallMove'));assert(!k.url().includes('build='));await k.waitForTimeout(1500);assert(!await k.evaluate('fieldcraft.wallMove'),'it stays put away')
}
if(!part||part==='room'){
 // One places it in a room, the other sees it, and it goes for both.
 const {maker,built}=await house(),design=await data(maker);await maker.context().close()
 const [a,b]=await Promise.all([visit(),visit()])
 const key=await a.evaluate("($('host').click(),room)");await a.waitForFunction('joined');await b.evaluate(k=>startRoom(k,true),key);await b.waitForFunction('joined&&peers.size===1',null,{timeout:20000})
 await field(a);await field(b,-90,54)
 const n=[await wood(a),await wood(b)]
 assert.equal(await a.evaluate(d=>fieldcraft.holdBuild(d,'Hut'),design),'');await a.waitForTimeout(800);await a.keyboard.press('Enter')
 const count=(p,n)=>p.waitForFunction(n=>fieldcraft.standingTimber(-1e5,-1e5,1e5,1e5).length===n,n,{timeout:20000})
 await count(a,n[0]+built);await count(b,n[1]+built);await shot(b,'room');log('both see it')
 await b.evaluate('fieldcraft.takeBack()');assert.equal(await wood(b),n[1]+built,'a friend cannot take it back')
 assert(await a.evaluate('fieldcraft.takeBack()'));await count(a,n[0]);await count(b,n[1]);assert.deepEqual([...a.errors,...b.errors],[])
}
await browser.close();console.log('A house travels by link, stands after a reload and can be taken back')
