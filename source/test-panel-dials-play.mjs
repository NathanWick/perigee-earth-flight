// Pets, zoo homes, wildlife, co-op, ship setup, sky, equipment, running events
// and earthquakes by controller in a running game. Uses a local server only.
// Each part stands alone, so several can run at once: pets, zoo, ship, events, crew.
// node source/test-panel-dials-play.mjs [http://127.0.0.1:3000] [screenshot directory] [part]
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
const {chromium}=createRequire(import.meta.url)('playwright')
const url=process.argv[2]||'http://127.0.0.1:3000/',shots=process.argv[3],part=process.argv[4]
const wants=name=>!part||part===name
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
await p.waitForFunction("typeof started!=='undefined'&&started&&typeof pocketPhone!=='undefined'&&civic.mapped",null,{timeout:40000})
const frames=n=>p.evaluate(n=>new Promise(done=>{const f=()=>n--?requestAnimationFrame(f):done();f()}),n)
const set=(b,down)=>p.evaluate(([b,down])=>{fake.buttons[b]={pressed:down,value:+down};fake.timestamp++},[b,down])
const tap=async b=>{await set(b,true);await frames(2);await set(b,false);await frames(2)}
const read=()=>p.evaluate(()=>({open:itemDial.active,title:dialTitle.textContent,name:dialHub.children[1].textContent,
 note:dialHub.children[2].textContent,panel,paused,names:Array.from(dialChoices.children,b=>b.getAttribute('aria-label'))}))
const shot=async n=>{if(shots)await p.screenshot({path:shots+'/'+n+'.png'})}
const choose=async name=>{
 const found=await p.evaluate(([text,flags])=>{
  const test=flags===null?n=>n===text:n=>new RegExp(text).test(n)
  return Array.from(dialChoices.children).some(b=>{b.focus();return test(dialHub.children[1].textContent)})
 },name instanceof RegExp?[name.source,'']:[name,null])
 if(!found)throw Error('No '+name+' in '+JSON.stringify(await read()))
 await tap(0)
}
const run=code=>p.evaluate(code)
const until=(test,ms=20000)=>p.waitForFunction(test,null,{timeout:ms})
const show=async(code,title,name)=>{
 await run(code);await frames(2)
 const v=await read();assert(v.open&&!v.panel&&v.title===title,JSON.stringify([title,v]));await shot(name);return v
}
await tap(0);await frames(10)

// --- Wildlife and pets
let v
if(wants('pets')){
v=await show("openPanel('guideBook')",'Wildlife','wildlife')
await choose('Birds');await choose(/ – /);const bird=(await read()).name;await shot('birds')
await tap(0);await choose('Adopt');v=await read()
assert.equal(v.title,'Companions  /  '+bird,'a new pet opens on its own ring');await shot('pet')
assert(['Ride','Collar','Name','Release','Move to zoo'].every(n=>v.names.some(x=>x.startsWith(n))),v.names.join())
await choose('Collar');await choose('Lime');assert.equal(await run('companions.pets[0].color'),5);v=await read();assert.match(v.note,/Worn/);await tap(1)
await choose('Release');v=await read();assert.equal(v.name,'Back','releasing a pet asks first');await tap(0);v=await read();assert.equal(v.name,'Release')
await choose('Name');v=await read();assert(!v.open&&v.panel==='bonds');assert(await run("!petExtras.hidden&&petName.value===companions.pets[0].name"));await run("openPanel('')")
await run("companions.adopt(0);itemDial.active&&dialBack.click();dialBack.click()")
v=await show("openPanel('bonds')",'Companions','pets')
await choose('Herd');await shot('herd');await choose('100 animals');assert.equal(await run('herd.count'),100)
await choose(/^Off/);assert.equal(await run('herd.count'),0)
const nudge=await run('companions.nudging');await choose('Nudge pets');assert.equal(await run('companions.nudging'),!nudge);await choose('Nudge pets');await tap(1)
await choose('Snacks');await shot('snacks');await choose('Fish');assert(!(await read()).open);assert.equal(await run('companions.foodAtHand()'),'Fish')
for(let i=0;i<8;i++)await run(`companions.adopt(${20+i})`)
await run("while(itemDial.active)dialBack.click()")
v=await show("openPanel('bonds')",'Companions','many-pets');assert(v.names.some(n=>n.startsWith('My pets')))
const last=await run('companions.pets.at(-1).name');await run("while(itemDial.active)dialBack.click()");await run('panelDial.pet(companions.pets.length-1)')
assert.equal((await read()).title,'Companions  /  '+last)
await choose('Release');await choose(/^Release /);assert(!(await read()).open);assert.equal(await run('companions.pets.length'),9)
console.log('Wildlife and pets passed')
}

// --- Zoo homes
if(wants('zoo')){
await run('companions.adopt(0);dialBack.click();dialBack.click();companions.adopt(2)');await choose('Move to zoo');v=await read();assert.match(v.title,/^A home for /);await shot('choose-home')
await tap(1);v=await read();assert.match(v.title,/^Companions  \/  /,'Back from the homes returns to the pet')
await choose('Move to zoo');await tap(0);if((await read()).open)await tap(0)
v=await read();assert(!v.open&&v.panel==='zooMap'&&await run('!!park.watching'),JSON.stringify(v));await shot('watching')
await run('zooDone.click()');v=await read();assert(v.open&&v.title==='Pinecrest Zoo'&&!await run('park.watching'));await shot('homes')
await choose('Open homes');await tap(1);await choose('Residents');await tap(1);await run('while(itemDial.active)dialBack.click()')
assert.equal((await read()).panel,'')
console.log('Zoo homes passed')
}

// --- Ship, sky, equipment
if(wants('ship')){
await show("openPanel('hangar')",'Ship setup','ship')
await choose('Difficulty');await choose('Expert');assert.equal(await run('flightDeck.settings.mode'),2);await choose('Explorer');await tap(1)
const heavy=await run('flightDeck.settings.heavy');await choose('Heavy armor');assert.equal(await run('flightDeck.settings.heavy'),!heavy);await choose('Heavy armor');await tap(1)
await show('handlers.F7()','Sky & time','sky')
await choose('Skip ahead');await shot('skip');const t=await run('skyTime.utc');await choose('+1 day')
assert(Math.abs(await run('skyTime.utc')-t-864e5)<6e4);assert((await read()).open,'skipping keeps the dial up')
await choose('+10 years');assert.match((await read()).name,/^Back/);await choose('Skip 10 years');assert(await run('skyTime.utc')-t>3e11)
await run('handlers.F7()');await choose('Clock speed');await shot('speeds');await choose('10 min a second');assert.equal(await run('skyTime.speed'),600);await choose('Real time');assert.equal(await run('skyTime.speed'),1);await tap(1)
await choose('Constellations');assert.equal(await run('skyTime.figures'),false);await choose('Constellations')
await choose('Exact date');v=await read();assert(!v.open&&await run("document.getElementById('skyPanel').open"));await run('cancelSky.click()')
await run('handlers.F7()');await choose('Today, right now');assert(Math.abs(await run('skyTime.utc-Date.now()'))<5000)
await show('gear.open()','Equipment','equipment')
const piece=await run("gear.catalog().find(i=>i.slot==='head'&&i.owned)")
await choose('Helmet');await shot('helmets');const wore=await run("gear.catalog().find(i=>i.slot==='head'&&i.equipped)?.id")
await choose(piece.name);assert.equal(await run(`gear.catalog().find(i=>i.id==='${piece.id}').equipped`),wore!==piece.id);await tap(1)
await choose('Full sets');await tap(0);assert((await run('gear.catalog().filter(i=>i.equipped).length'))>1);await tap(1)
await choose('Take all off');assert.equal(await run('gear.catalog().filter(i=>i.equipped).length'),0)
await choose('See it on you');assert(await run('gear.active'));await run('gear.close()')
await run("fieldcraft.key('KeyZ')");await frames(3);await choose('Equipment');v=await read();assert.match(v.title,/Equipment$/);await tap(1);assert.match((await read()).title,/^Craft/);await run('while(itemDial.active)dialBack.click()')
assert(!(await run('paused')))
console.log('Ship, sky and equipment passed')
}

// --- Running events and earthquakes
if(wants('events')){
await run('eventWatch.open()');await frames(3);v=await read();assert(v.open&&v.title==='Running events');await shot('no-events')
await tap(1);assert(!await run('paused'))
await run("menu(true);playMenu.page('weatherPage')");await frames(2);await choose('Earthquake');await shot('earthquake');await tap(13);await tap(0)
await until('motionFx.shaking>0');if(await run('paused'))await run('menu(false)')
await run('eventWatch.open()');await frames(3);await shot('events')
await choose('Earthquake');assert(await run("eventWatch.held('quake')"));assert.match((await read()).note,/Paused/);await choose('Earthquake');assert(!await run("eventWatch.held('quake')"))
await choose('Pause all');await choose('Resume all');await tap(1)
console.log('Running events and earthquakes passed')
}

// --- Co-op
if(wants('crew')){
await show("openPanel('party')",'Co-op','co-op')
await choose('Create co-op link');await until("joined&&itemDial.active&&dialHub.children[0].textContent.startsWith('You')",30000);v=await read();await shot('crew')
assert(v.names.some(n=>n.startsWith('Copy link')),v.names.join());await choose(/^Leave/);assert.equal((await read()).name,'Back');await choose(/^Leave/)
assert.equal(await run('room'),'')
console.log('Co-op passed')
}
await browser.close()
assert.deepEqual(errors,[])
