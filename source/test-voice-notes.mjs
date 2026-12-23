import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {setTimeout as rest} from 'node:timers/promises'
// Listening goes on through every pause and dropped session, and no word is
// lost, until the player stops it.
const code=readFileSync(new URL('../public/fix-desk.js',import.meta.url),'utf8')
const from=code.indexOf(' function hear('),to=code.indexOf(' const signs=')
assert(from>0&&to>from)
const turns=[]
class Listener{
 start(){turns.push(this);this.onaudiostart?.()}
 stop(){this.stopped=true}
 abort(){this.aborted=true}
 say(...parts){this.onresult?.({results:parts.map(transcript=>[{transcript}])})}
}
const hear=Function('Listener','navigator','blocked',code.slice(from,to)+'return hear')(Listener,{language:'en-US'},'blocked')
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
console.log('voice notes ok')
