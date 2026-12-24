// God mode in a running game: disasters dragged onto the map with a mouse and
// with a finger, opening it in mid-air without moving the camera, and not one
// black or blank frame on the way in, up or out.
// node source/test-god-drag-play.mjs [http://127.0.0.1:3000/] [mouse|finger|smooth|hands]
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)('playwright')
const url=process.argv[2]||'http://127.0.0.1:3000/'
const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
async function open(viewport){
 const p=await browser.newPage({viewport}),errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.addInitScript(()=>{
  localStorage.setItem('perigee.surface','gpu');localStorage.setItem('perigee.lessons','{"met":true,"done":[]}')
  // Frames only pass when the test asks for them.
  const raf=requestAnimationFrame.bind(window);window.frozen=false
  window.requestAnimationFrame=f=>f.name==='loop'&&window.frozen?0:raf(f)
 })
 await p.goto(url)
 await p.waitForFunction("typeof started!=='undefined'&&started&&document.readyState==='complete'",null,{timeout:90000})
 await p.evaluate(()=>{
  window.frozen=true;let clock=performance.now()+1e5
  const small=document.createElement('canvas');small.width=48;small.height=30
  const pen=small.getContext('2d',{willReadFrequently:true})
  window.run=(n,ms=60)=>{
   const dark=[]
   for(let i=0;i<n;i++){
    tick(clock+=ms)
    pen.fillStyle='#000';pen.fillRect(0,0,48,30)
    for(const [from,weight] of sceneLayers())if(from?.width){pen.globalAlpha=weight;pen.drawImage(from,0,0,48,30)}
    pen.globalAlpha=1
    const d=pen.getImageData(0,0,48,30).data;let black=0
    for(let k=0;k<d.length;k+=4)if(d[k]+d[k+1]+d[k+2]<24)black++
    dark.push(black/1440)
   }
   return Math.max(...dark)
  }
 })
 return {p,errors}
}
async function drags(touch){
 const {p,errors}=await open(touch?{width:420,height:800}:{width:1200,height:680}),label=touch?'finger':'mouse'
 await p.evaluate(()=>{godMode.enter();run(40);document.getElementById('disasters').click();run(3)})
 const wire=await p.context().newCDPSession(p)
 const finger=(type,x,y)=>wire.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]})
 const spot=sel=>p.evaluate(sel=>{const r=document.querySelector(sel).getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]},sel)
 const tile=i=>`#eventTiles button:nth-child(${i+1})`
 async function drag(sel,x,y){
  const [a,b]=await spot(sel)
  if(touch)await finger('touchStart',a,b);else{await p.mouse.move(a,b);await p.mouse.down()}
  for(let k=1;k<=4;k++){const u=a+(x-a)*k/4,v=b+(y-b)*k/4;await(touch?finger('touchMove',u,v):p.mouse.move(u,v))}
  await p.evaluate(()=>run(1))
  const held=await p.evaluate(()=>!document.getElementById('dropGhost').hidden)
  if(touch)await finger('touchEnd');else await p.mouse.up()
  return {held,...await p.evaluate(()=>({say:document.getElementById('godMessage').textContent,picking:worldEvents.picking,quick:worldEvents.quick,plan:worldEvents.planning,undo:!document.getElementById('dropUndo').hidden,ghost:!document.getElementById('dropGhost').hidden}))}
 }
 const x=touch?150:400,y=touch?330:260
 let r=await drag(tile(5),x,y)
 assert(r.held&&r.plan===1&&!r.quick&&r.picking&&r.undo&&!r.ghost&&/^Added/.test(r.say),label+': a dropped tornado joins the plan and the icons stay out '+JSON.stringify(r))
 r=await drag(tile(4),x+40,y);assert(r.plan===2&&/^Added/.test(r.say),label+': a tsunami can be dropped on land '+JSON.stringify(r))
 await p.evaluate(()=>{document.getElementById('dropUndo').click()})
 const [a,b]=await spot(tile(0));r=await drag(tile(0),a+16,b+(touch?74:8))
 assert(!/Meteor/.test(r.say),label+': dropping it back where it came from does nothing')
 await p.evaluate(()=>{document.getElementById('dropUndo').click()})
 assert.equal(await p.evaluate(()=>document.getElementById('godMessage').textContent),'Took Tornado off the map')
 // Without a drag, the same press still chooses.
 const [c,d]=await spot(tile(6))
 if(touch){await finger('touchStart',c,d);await finger('touchEnd')}else await p.mouse.click(c,d)
 await p.waitForFunction('!worldEvents.picking&&worldEvents.index===6',null,{timeout:5000})
 await p.evaluate(()=>run(12,100))
 r=await drag('#eventIcon',x,y+20)
 assert(r.held&&r.plan===1&&!r.picking&&/^Added/.test(r.say),label+': the disaster in hand can be dropped too '+JSON.stringify(r))
 await p.evaluate(()=>{document.getElementById('eventNow').click();run(2)})
 assert(await p.evaluate(()=>worldEvents.quick&&!worldEvents.planning),label+': and Start it now begins the plan from above')
 assert.deepEqual(errors,[]);await p.close();console.log('Dragging with a '+label+' passed')
}
async function smooth(){
 const {p,errors}=await open({width:1000,height:560})
 await p.evaluate(()=>prepareFlight());await p.waitForFunction('!!gpuRender',null,{timeout:60000})
 const r=await p.evaluate(()=>{
  const eye=()=>{const q=godMode.camera||flightView();return [...alpine.local(q),alpine.height(q)+q.h,q.pitch]}
  const out={dark:0,drift:0},look=n=>{for(let i=0;i<n;i++){out.dark=Math.max(out.dark,run(1));const at=eye();out.drift=Math.max(out.drift,Math.hypot(at[0]-from[0],at[1]-from[1],at[2]-from[2]));out.dip=Math.max(out.dip||0,at[3]-from[3])}}
  s.wings=true;s.jump=450;s.jv=0;s.tilt=.15;run(2)
  const from=eye()
  godMode.enter();look(26);godMode.swap();look(30)
  out.back=!godMode.active;out.end=eye().map((v,i)=>v-from[i])
  // From the ground, up past the edge of the surface and home again.
  s.wings=false;s.jump=0;run(2);godMode.enter();out.dark=Math.max(out.dark,run(34))
  const slider=document.getElementById('godZoom');slider.value=560;slider.oninput();out.dark=Math.max(out.dark,run(30,90))
  out.high=godMode.camera.h
  // Before the globe is ready, a stand-in lies beneath the surface, never on top.
  gpuRender=null;scene=null;slider.value=480;slider.oninput();run(30,90)
  out.mid=alpine.weight(godMode.camera);out.stand=!document.getElementById('horizon')?.hidden
  const d=document.getElementById('space').getContext('2d').getImageData(8,Math.round(H*.6),1,1).data;out.cover=d[3]
  return out
 })
 console.log(r)
 assert(r.dark<.05,'no black frame going in, up or out');assert(r.drift<3,'the camera stays where the player flies')
 assert(r.dip<.2,'and barely lowers its gaze');assert(r.back&&r.end.every(v=>Math.abs(v)<.5),'leaving ends exactly at the player')
 assert(r.high>8200);assert(r.mid>0&&r.mid<1&&r.stand&&r.cover<255,'the stand-in sky never hides the surface')
 assert.deepEqual(errors,[]);await p.close();console.log('Smooth entry, zoom and exit passed')
}
async function hands(){
 const {p,errors}=await open({width:1000,height:560})
 await p.evaluate(()=>fetch('./divine-hand.bin'))
 const r=await p.evaluate(async()=>{
  const calm=async(n,ms=50)=>{for(let i=0;i<n;i++){tick(window.at=(window.at||performance.now()+2e5)+ms);await new Promise(r=>setTimeout(r))}},out={}
  // The plain map never brings hands, not even right after God mode.
  out.mapHands=0;godMode.enter();await calm(1)
  await new Promise(r=>setTimeout(r,1500));await calm(28);godMode.swap();for(let i=0;godMode.active&&i<60;i++)await calm(1)
  godMode.map();for(let i=0;i<48;i++){await calm(1);out.mapHands+=!document.getElementById('divineArms').hidden}
  godMode.swap();await calm(5);out.toggled=!document.getElementById('divineArms').hidden;godMode.swap();for(let i=0;godMode.active&&i<80;i++)await calm(1)
  // From behind the player's shoulder the camera leaves and returns without a step.
  s.third=true;await calm(3)
  const at=()=>{const q=drawnView,o=!q.pinFlight&&q.shoulder||[0,0,0],[x,y]=alpine.local(q);return [x+o[0],y+o[1],alpine.height(q)+q.h+o[2]]}
  const gap=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
  let a=at();godMode.enter();await calm(1,16);out.stepIn=gap(a,at());await calm(28)
  godMode.swap();while(godMode.active){a=at();await calm(1,33)}
  await calm(1);out.stepOut=gap(a,at());s.third=false
  return out
 })
 console.log(r)
 assert(!r.mapHands,'the map opens without hands');assert(r.toggled,'and God mode brings them out')
 assert(r.stepIn<.3&&r.stepOut<.3,'the third-person camera leaves and arrives without a step')
 assert.deepEqual(errors,[]);await p.close();console.log('Hands and the third-person camera passed')
}
const only=process.argv[3],parts={mouse:()=>drags(false),finger:()=>drags(true),smooth,hands}
const results=await Promise.allSettled(Object.keys(parts).filter(k=>!only||k===only).map(k=>parts[k]()))
await browser.close()
for(const r of results)if(r.status==='rejected'){console.error(r.reason);process.exitCode=1}
