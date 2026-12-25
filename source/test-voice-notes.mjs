import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {setTimeout as rest} from 'node:timers/promises'
// Listening goes on through every pause and dropped session, and no word is
// lost, until the player stops it.
const code=readFileSync(new URL('../public/fix-desk.js',import.meta.url),'utf8')
const from=code.indexOf(' const young='),to=code.indexOf(' const signs=')
assert(from>0&&to>from)
const turns=[]
class Listener{
 start(){turns.push(this);this.onaudiostart?.()}
 stop(){this.stopped=true}
 abort(){this.aborted=true}
 say(...parts){this.onresult?.({results:parts.map(transcript=>[{transcript}])})}
}
const hear=Function('Listener','navigator','blocked',code.slice(from,to)+'return hear')(Listener,{language:'en-US'},()=>'blocked')
const start=()=>{
 const log={text:'',phase:'',failed:''}
 turns.length=0
 log.ear=hear({heard:t=>log.text=t,phase:p=>log.phase=p,failed:t=>log.failed=t})
 return log
}
const now=()=>turns.at(-1)
{
 const log=start()
 assert.equal(log.phase,'ready')
 now().say('make sure that')
 for(let i=0;i<12;i++){now().onerror({error:'no-speech'});now().onend();await rest(2)}
 assert.equal(turns.length,13);assert.equal(log.failed,'');assert.equal(log.phase,'ready')
 now().say('it keeps listening','through pauses')
 assert.equal(log.text,'make sure that it keeps listening through pauses')
 // The last words arrive after the microphone is told to stop.
 const sent=log.ear.finish()
 assert(now().stopped);assert.equal(log.phase,'finishing')
 now().say('it keeps listening','through pauses and to the end');now().onend()
 await sent
 assert.equal(log.text,'make sure that it keeps listening through pauses and to the end')
 await rest(5);assert.equal(turns.length,13)
}
{
 // A short network fault recovers. One that never clears is reported.
 const log=start()
 now().say('one');now().onerror({error:'network'});now().onend()
 await rest(450);now().say('two');assert.equal(log.text,'one two');assert.equal(log.failed,'')
 const last=now();log.ear.cancel();assert(last.aborted)
 last.onend?.();await rest(5);assert.equal(turns.length,2)
}
{const log=start();now().onerror({error:'not-allowed'});assert.equal(log.failed,'blocked')}
// A chosen microphone: a long note is a chain of short sessions, changed in a
// pause, and each keeps its own words.
{
 let clock=0,loud=true,silent=false,opened=[],refuse=''
 const devices=[{kind:'audioinput',deviceId:'mac',label:'MacBook Pro Microphone (Built-in)'},{kind:'audioinput',deviceId:'pad',label:'DualSense Wireless Controller (054c:0ce6)'}]
 const track=label=>({label,live:true,stop(){this.live=false},clone(){const t=track(label);opened.at(-1).clones.push(t);return t}})
 const mediaDevices={
  enumerateDevices:async()=>devices,
  getUserMedia:async({audio})=>{
   if(refuse)throw Object.assign(Error(refuse),{name:refuse})
   const id=audio.deviceId?.exact||'mac',t=track(devices.find(d=>d.deviceId===id).label)
   opened.push({id,t,clones:[]})
   return {getTracks:()=>[t],getAudioTracks:()=>[t]}
  }
 }
 class Context{
  state='running'
  createAnalyser(){return {getFloatTimeDomainData:w=>w.fill(silent?0:loud&&clock%250?.1:.0005)}}
  createMediaStreamSource(){return {connect(){}}}
  async close(){this.state='closed'}
 }
 class Tracked extends Listener{
  start(t){this.track=t;super.start()}
  get processLocally(){return false}
 }
 let look=null
 const make=()=>Function('Listener','navigator','blocked','performance','AudioContext','setInterval','clearInterval',code.slice(from,to)+'return hear')(
  Tracked,{language:'en-US',mediaDevices},()=>'blocked',{now:()=>clock},Context,f=>{look=f;return 1},()=>{look=null})
 const begin=async(couch=true,hear=make())=>{
  const log={text:'',phase:'',failed:'',phases:[]}
  turns.length=0;opened=[];clock+=1000
  log.ear=hear({couch,heard:t=>log.text=t,phase:(p,pad)=>{log.phase=p;log.pad=pad;log.phases.push(p)},failed:t=>log.failed=t})
  await rest(5);return log
 }
 const pass=ms=>{for(let i=0;i<ms;i+=50){clock+=50;look?.()}}
 let log=await begin()
 assert.equal(opened.length,1);assert.equal(opened[0].id,'pad');assert(log.pad);assert.equal(log.phase,'ready')
 now().say('first sentence');pass(14000);assert.equal(turns.length,1,'no change of session in the middle of speech')
 loud=false;pass(500);assert.equal(turns.length,2,'a pause changes sessions');assert(turns[0].stopped)
 loud=true;pass(300)
 // The new session hears words before the last ones of the old one are in.
 now().say('second');assert.equal(log.text,'first sentence second')
 turns[0].say('first sentence is whole');turns[0].onend()
 now().say('second one');assert.equal(log.text,'first sentence is whole second one')
 assert(!log.phases.slice(1).includes('starting'),'the sign stays green')
 pass(33000);assert.equal(turns.length,3,'nobody has to pause')
 // Both open sessions are waited for.
 const sent=log.ear.finish();let over=false;sent.then(()=>over=true)
 now().say('third');now().onend();await rest(2);assert(!over)
 turns[1].say('second one, done');turns[1].onend();await sent
 assert.equal(log.text,'first sentence is whole second one, done third')
 assert(opened[0].clones.length===3&&[opened[0].t,...opened[0].clones].every(t=>!t.live),'the microphone is off')
 // The controller stays out of it for a keyboard player.
 log=await begin(false);assert.equal(opened[0].id,'mac');assert(!log.pad);log.ear.cancel();assert(!opened[0].t.live)
 // A controller that gives no sound hands over, and is not tried again.
 silent=true;const hear=make();log=await begin(true,hear);pass(1700);await rest(5)
 assert.deepEqual(opened.map(o=>o.id),['pad','mac']);assert(!log.pad&&!opened[0].t.live);log.ear.cancel()
 log=await begin(true,hear);assert.deepEqual(opened.map(o=>o.id),['mac'])
 // Pulled out in the middle of a note.
 silent=false;now().say('before');opened[0].t.onended();await rest(5);now().say('after');assert.equal(log.text,'before after');log.ear.cancel()
 refuse='NotAllowedError';log=await begin();assert.equal(log.failed,'blocked');refuse=''
 // Cancelled while the microphone was still opening.
 {const l=await (async()=>{turns.length=0;opened=[];const e=make()({couch:true,heard(){},phase(){},failed(){}});e.cancel();await rest(5);return e})();assert(l);assert.equal(turns.length,0);assert(opened.every(o=>!o.t.live))}
}
console.log('voice notes ok')
