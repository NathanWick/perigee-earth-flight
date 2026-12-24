// An old page and a new one on the same world: does either lose a flood? Needs
// a running local game with the co-op tables in place (HANDOFF, Run locally):
// node source/play-old-page.cjs open|load|online|room old.wasm new.wasm
const {chromium}=require('playwright'),fs=require('fs')
const [,,which,OLD,NEW]=process.argv,B='http://127.0.0.1:3000'
const W={old:fs.readFileSync(OLD),new:fs.readFileSync(NEW)}
;(async()=>{
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']})
const ctx=()=>b.newContext({viewport:{width:420,height:300}})
const page=async(c,kind)=>{const p=await c.newPage();p.kind=kind;p.warn=[]
 p.on('console',m=>{if(/water|save/i.test(m.text()))p.warn.push(m.text().slice(0,90))});p.on('pageerror',e=>p.warn.push('ERR '+e.message.slice(0,90)))
 await p.route('**/earth3d.wasm*',r=>r.fulfill({body:W[p.kind],contentType:'application/wasm'}));return p}
const ready=async p=>{await p.waitForFunction("typeof started!=='undefined'&&started&&document.readyState==='complete'&&typeof alpine!=='undefined'&&alpine.hydro()",null,{timeout:100000});await p.waitForTimeout(1500)
 await p.evaluate(()=>{openPanel('');paused=false})}
const go=async p=>{await p.goto(B+'/');await ready(p)}
const look=p=>p.evaluate(()=>{const m=alpine.hydro();let d=0;for(let y=-190;y<=190;y+=2)for(let x=-190;x<=190;x+=2)d+=m.floodSoil(x,y)>0
 m.saveWater(0);const n=m.saveWater(6),f=n&&new Float32Array(m.memory.buffer,m.waterPort(),8)[2]
 return {pool:+m.floodVolume().toFixed(0),damp:d,rows:n,format:n?f<0?'new':'old':'-',revision:worldVault.current.revision,edits:forge.history().length,label:document.getElementById('worldLabel').textContent,msg:document.getElementById('worldMessage').textContent}})
const flood=p=>p.evaluate(()=>{const m=alpine.hydro();for(let i=0;i<2;i++)m.pourWater(18*i,67,3000);for(let i=0;i<240;i++)m.flowStep(.25)})
const save=async p=>{await p.evaluate(()=>window.dispatchEvent(new Event('pagehide')));await p.waitForTimeout(1500)}
const say=async(t,p)=>console.log(which,'|',t,JSON.stringify(await look(p)),p.warn.splice(0,3).join(' ; '))
if(which==='open'){ // an old page left open beside a new one
 const c=await ctx(),o=await page(c,'old');await go(o);await flood(o);await save(o);await say('old tab, flood saved',o)
 const n=await page(c,'new');await go(n);await save(n);await say('new tab opened and saved it',n)
 await save(o);await say('old tab tries to save',o);await n.reload();await ready(n);await say('new tab again',n)
}
if(which==='load'){ // an old page opens a converted world
 const c=await ctx(),p=await page(c,'new');await go(p);await flood(p);await save(p);await say('new, flood saved',p)
 p.kind='old';await p.reload();await ready(p);await say('old page opens it',p);await p.waitForTimeout(14000);await save(p);await say('old page after autosave',p)
 p.kind='new';await p.reload();await ready(p);await say('new page again',p)
}
if(which==='online'){
 const name='F'+Date.now()%1e8,c1=await ctx(),o=await page(c1,'old');await go(o);await flood(o)
 const menu=p=>p.evaluate(()=>{menu(true);document.getElementById('accountButton').click()}),msg=(p,t)=>p.waitForFunction(t=>document.getElementById('accountMessage').textContent.startsWith(t),t,{timeout:25000})
 const done=async p=>{await menu(p);await p.evaluate(()=>document.getElementById('accountDone').click());await p.waitForTimeout(3500);return p.evaluate(()=>document.getElementById('accountMessage').textContent)}
 await menu(o);await o.fill('#accountNewName',name);await o.click('#accountCreate');await msg(o,'Saved online as');await say('old device, saved online',o)
 const n=await page(await ctx(),'new');await go(n);await menu(n);await n.fill('#accountFind',name);await n.waitForTimeout(800)
 await Promise.all([n.waitForNavigation({timeout:60000}),n.click('#accountList button')]);await ready(n);await say('new device opens it',n);console.log('new device saves:',await done(n))
 console.log('old open tab saves:',await done(o));await n.reload();await ready(n);await say('new device again',n)
 await n.close();await o.reload();await ready(o);await say('old page opens the converted online save',o);await o.waitForTimeout(3000);console.log('and saves:',await done(o))
 const z=await page(n.context(),'new');await go(z);await say('new device again',z)
}
if(which==='room'){
 const a=await page(await ctx(),'new'),o=await page(await ctx(),'old');await Promise.all([go(a),go(o)]);await flood(o);await save(o);await say('old player, own solo world',o)
 const key=await a.evaluate(()=>{$('host').click();return room});await a.waitForFunction('joined')
 await o.evaluate(k=>startRoom(k,true),key);await o.waitForFunction('joined&&peers.size===1',null,{timeout:30000})
 await a.evaluate(()=>{for(const x of [0,18]){alpine.hydro().pourWater(x,67,3000);crewWater.record(1,x,67,0,3000)}})
 for(let i=0;i<4;i++){await a.waitForTimeout(6000);await say('new player',a);await say('old player',o)}
 const late=await page(await ctx(),'old');await go(late);await late.evaluate(k=>startRoom(k,true),key);await late.waitForFunction('joined',null,{timeout:30000});await late.waitForTimeout(9000);await say('old page joins late',late);await say('new player',a)
 await o.evaluate(()=>leaveRoom());await o.waitForTimeout(3000);await say('old player back in the solo world',o)
}
await b.close()})().catch(e=>{console.error(which,e.message.slice(0,500));process.exit(1)})
