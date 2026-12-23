// Travel by controller in a running game: the dial opens, every ring leads
// somewhere, a search can be stopped, and the chosen place is reached.
// node source/test-travel-dial-play.mjs [http://127.0.0.1:3000] [screenshot directory]
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
const {chromium}=createRequire(import.meta.url)('playwright')
const url=process.argv[2]||'http://127.0.0.1:3000/',shots=process.argv[3]
const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
const p=await browser.newPage({viewport:{width:860,height:440}}),errors=[]
p.on('pageerror',e=>errors.push(e.stack.slice(0,400)))
await p.addInitScript(()=>{
 localStorage.setItem('perigee.surface','gpu')
 localStorage.setItem('perigee.lessons','{"met":true,"done":[]}')
 const button=()=>({pressed:false,value:0})
 window.fake={id:'DualSense Wireless Controller (Vendor: 054c)',index:0,connected:true,mapping:'standard',timestamp:1,
  axes:[0,0,0,0],buttons:Array.from({length:18},button)}
 navigator.getGamepads=()=>[fake]
})
await p.goto(url)
await p.waitForFunction("typeof started!=='undefined'&&started&&typeof pocketPhone!=='undefined'&&civic.mapped",null,{timeout:90000})
// The controller is read once a frame, so hold each press for two frames.
const frames=n=>p.evaluate(n=>new Promise(done=>{const f=()=>n--?requestAnimationFrame(f):done();f()}),n)
const set=(b,down)=>p.evaluate(([b,down])=>{for(const i of [b].flat())fake.buttons[i]={pressed:down,value:+down};fake.timestamp++},[b,down])
const tap=async b=>{await set(b,true);await frames(2);await set(b,false);await frames(2)}
const read=()=>p.evaluate(()=>({open:itemDial.active,title:dialTitle.textContent,name:dialHub.children[1].textContent,
 note:dialHub.children[2].textContent,panel,paused,body:s.body||0,trip:!!s.trip,lat:s.lat}))
const until=async(test,ms=20000)=>{await p.waitForFunction(test,null,{timeout:ms})}
const shot=async n=>{if(shots)await p.screenshot({path:shots+'/'+n+'.png'})}
// Point at a choice directly. On a slow computer a D-pad press lasts long
// enough to count as a hold, which opens the choice it lands on.
const choose=async name=>{
 const found=await p.evaluate(name=>Array.from(dialChoices.children).some(b=>{b.focus();return dialHub.children[1].textContent===name}),name)
 if(!found)throw Error('No '+name+' in '+(await read()).title)
 await tap(0)
}
await tap(0);await frames(10)
// Create opens Travel, and closes it from an inner ring.
await tap(8);let v=await read()
assert(v.open&&v.title==='Travel'&&!v.panel&&!v.paused,JSON.stringify(v))
await shot('travel')
await choose('Planets');v=await read();assert.match(v.title,/Planets/)
await tap(8);assert(!(await read()).open);console.log('Create opens and closes Travel')
// Every ring opens, has choices that say what they do, and goes back.
await tap(8)
for(const ring of ['Wild Earth','Places','Towns & zoos','Planets','Zoo animals']){
 await choose(ring);v=await read();assert(v.title.endsWith(ring)&&v.name&&v.note,ring)
 await shot(ring.replace(/\W+/g,'-').toLowerCase());await tap(1)
}
// Square shows the list, whose tabs stay a list. Circle closes it.
await tap(2);v=await read();assert(!v.open&&v.panel==='reserves');await tap(1);assert.equal((await read()).panel,'')
console.log('All rings, Back and the list view passed')
// Start a search from the dial, stop it, then let the next one finish.
await tap(8);await choose('Wild Earth')
await p.evaluate(()=>{window.kept=earthScout;earthScout=()=>()=>{const t=performance.now();while(performance.now()-t<1);}})
await choose('Desert');await until("dialHub.children[2].textContent.includes('spots checked')");await shot('searching')
await tap(1);v=await read();assert(v.open&&v.name==='Desert'&&!v.note.includes('checked'))
await p.evaluate(()=>{earthScout=kept})
const before=(await read()).lat
await choose('Forest');await until('earthChart.travelling',40000);assert(!(await read()).open)
await tap(0);await until("!earthChart.travelling");v=await read();assert.notEqual(v.lat,before);assert.equal(v.panel,'')
console.log('Search, stop and arrival passed')
// The quick wheel's Forest shows its search on the same dial.
await p.evaluate(()=>{earthScout=()=>()=>{const t=performance.now();while(performance.now()-t<1);};pad.closeWheel();panelDial.explore('cave')})
await until("dialHub.children[2].textContent.includes('spots checked')");v=await read();assert.equal(v.name,'Cave');await tap(1);await tap(8)
await p.evaluate(()=>{earthScout=kept})
await tap(8);await choose('Places');await choose('Amberwood');v=await read();assert(!v.open&&v.lat!==before)
await tap(8);await choose('Planets');await choose('Mars');await until('s.trip?.to===2');console.log('Places and planets passed')
await browser.close()
assert.deepEqual(errors,[])
