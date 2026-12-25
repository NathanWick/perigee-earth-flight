// Speak a long note on the quick wheel of the running game, with stand-ins for
// the microphone and the speech service, and check the words, the pace, the
// picture and that the wheel closes at once.
// node source/test-voice-notes-play.mjs [http://127.0.0.1:3000] [folder for pictures]
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)('playwright')
const url=process.argv[2]||'http://127.0.0.1:3000/',out=process.argv[3]
const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']})
const p=await browser.newPage({viewport:{width:1512,height:860}}),errors=[]
p.on('pageerror',e=>errors.push(e.message))
await p.addInitScript(()=>{
 localStorage.setItem('perigee.lessons','{"met":true,"done":[]}')
 localStorage.setItem('nmc.fix',JSON.stringify({token:'a'.repeat(32)}))
 const raf=window.requestAnimationFrame.bind(window)
 window.requestAnimationFrame=f=>f.name==='loop'&&window.resting?0:raf(f)
 const g={index:0,id:'DualSense Wireless Controller',mapping:'standard',buttons:[],axes:[0,0,0,0]}
 Object.defineProperty(navigator,'getGamepads',{value:()=>[g]})
 let now=1e6
 window.poll=(keys=[],ms=30)=>{
  g.buttons=Array.from({length:18},(_,i)=>({pressed:keys.includes(i),value:+keys.includes(i)}));pad.poll(now+=ms)}
 // The browser's stand-in microphone, under the name a controller gets.
 const list=navigator.mediaDevices.enumerateDevices.bind(navigator.mediaDevices)
 navigator.mediaDevices.enumerateDevices=async()=>(await list()).map((d,i)=>({kind:d.kind,deviceId:d.deviceId,label:d.kind==='audioinput'&&d.deviceId!=='default'?'DualSense Wireless Controller (054c:0ce6)':d.label}))
 window.turns=[];window.sent=[]
 window.SpeechRecognition=window.webkitSpeechRecognition=class{
  get processLocally(){return false}
  start(track){this.track=track;turns.push(this);setTimeout(()=>this.onaudiostart?.(),20)}
  stop(){setTimeout(()=>{this.say?.();this.onend?.()},400)}
  abort(){}
  hear(...parts){this.onresult?.({results:parts.map(transcript=>[{transcript}])})}
 }
 const real=window.fetch
 window.fetch=(u,o)=>{
  if(!/\/api\/(fix|feedback)/.test(u))return real(u,o)
  const msg={...JSON.parse(o.body),point:u};if(msg.action==='send')sent.push(msg)
  return Promise.resolve(Response.json({asks:[],feedback:[],delivered:true}))
 }
})
await p.goto(url)
await p.waitForFunction("typeof started!=='undefined'&&started&&!paused&&document.readyState==='complete'",null,{timeout:90000})
await p.evaluate("resting=true;poll();poll([0]);poll();fixDesk.talk()||0;document.getElementById('padWheel').hidden=false")
await p.waitForFunction("turns.length&&document.getElementById('fixVoice').dataset.phase==='ready'")
const sign=await p.evaluate("[document.querySelector('#fixVoice .micHelp').textContent,turns[0].track?.kind]")
assert.deepEqual(sign,['Through your controller','audio'])
if(out)await p.screenshot({path:out+'/ready.png'})
// 200 words in bursts, as Chrome sends them. Handling one must cost next to nothing.
const cost=await p.evaluate(async()=>{
 const words='when I walk into the village the doors open too slowly and the lamp next to the well flickers at night '.repeat(10).split(' '),costs=[],frames=[]
 for(let i=1;i<=200;i++){
  const at=performance.now();turns.at(-1).hear(words.slice(0,i).join(' '));costs.push(performance.now()-at)
  if(i%4===0){const t=performance.now();await new Promise(r=>setTimeout(r,33));frames.push(performance.now()-t-33)}
 }
 return {mean:costs.reduce((a,b)=>a+b)/costs.length,frame:frames.reduce((a,b)=>a+b)/frames.length}
})
assert(cost.mean<2,'each update is cheap: '+cost.mean)
if(out)await p.screenshot({path:out+'/long.png'})
assert((await p.evaluate("document.getElementById('voiceWords').textContent")).length>800)
const after=await p.evaluate(()=>{
 turns.at(-1).say=function(){this.hear('the whole note with its last words')}
 fixDesk.talkKey('send');return {open:!document.getElementById('padWheel').hidden,talking:fixDesk.talking}
})
assert.deepEqual(after,{open:false,talking:false},'the wheel closes at once')
await p.waitForFunction('sent.length')
const note=await p.evaluate("({text:sent[0].text,picture:sent[0].picture.length,place:!!sent[0].detail})")
assert.equal(note.text,'the whole note with its last words');assert(note.picture>5000,'the picture is there');assert(note.place)
// The full screen keeps its picture and listens too.
await p.evaluate('fixDesk.open()')
await p.waitForFunction("turns.length>1&&!document.getElementById('fixShot').hidden&&document.getElementById('fixShot').naturalWidth>300")
await p.evaluate("turns.at(-1).hear('typed screen')");assert.equal(await p.evaluate("document.getElementById('fixText').value"),'typed screen')
if(out)await p.screenshot({path:out+'/screen.png'})
await p.evaluate("document.getElementById('fixSend').click()");await p.waitForFunction('sent.length>1')
assert(await p.evaluate('sent[1].picture.length>5000'))
// On a computer nobody linked the same note is feedback, and says so first.
await p.evaluate("fixUnlink.onclick();document.getElementById('fixDesk').close();menu(false);resting=true;poll();poll([0]);poll();fixDesk.talk();document.getElementById('padWheel').hidden=false")
await p.waitForFunction("document.getElementById('fixVoice').dataset.phase==='ready'")
assert.deepEqual(await p.evaluate("[voiceFor.textContent,voiceAsk.hidden,/maker of the game/.test(voiceAsk.textContent)]"),['Send feedback',false,true])
if(out)await p.screenshot({path:out+'/player.png'})
await p.evaluate("turns.at(-1).hear('I like the boat');fixDesk.talkKey('send')")
await p.waitForFunction('sent.length>2')
assert.deepEqual(await p.evaluate("[sent[2].text,sent[2].point,'token' in sent[2],sent[2].visitor.length]"),['I like the boat','/api/feedback',false,32])
assert.deepEqual(errors,[])
await browser.close()
console.log('voice notes play ok',JSON.stringify(cost))
