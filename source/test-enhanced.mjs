// The enhanced look is a choice. Without it the engine draws what it always
// drew.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const page=(name,box={},stored=null)=>{
 box.localStorage={getItem:()=>stored,setItem(k,v){stored=v},removeItem(){stored=null}}
 Function('globalThis','localStorage','document','notify',read('public/'+name+'.js','utf8'))(box,box.localStorage,{getElementById:()=>null},()=>{})
 box.stored=()=>stored
 return box
}
// The choice.
{const box=page('enhanced'),e=box.enhanced
 assert.equal(e.mode,'off','the usual look by default');assert(!e.look&&!e.gpu)
 let heard=0;e.listen(()=>heard++)
 e.set('on');assert(e.look&&e.gpu&&heard===1);assert.equal(box.stored(),'on')
 e.set('look');assert(e.look&&!e.gpu);e.set('nonsense');assert.equal(e.mode,'off');assert.equal(box.stored(),null)
 // The speed test wears a look without touching the choice.
 e.force('on');assert(e.look);assert.equal(e.chosen,'off');assert.equal(box.stored(),null);e.force(null);assert(!e.look)
 assert(page('enhanced',{},'on').enhanced.look);assert(!page('enhanced',{},'broken').enhanced.on)
}
// The page.
const shell=read('source/shell.html','utf8'),order=['enhanced','alpine'].map(n=>shell.indexOf('./'+n+'.js'))
assert(order[0]>0&&order.every((v,i)=>!i||v>order[i-1]))
for(const id of ['enhancedLook','lookCompare'])assert(shell.includes('id="'+id+'"'))
// The speed test takes turns, then leaves everything as it found it.
{const box=page('enhanced');page('rain-trial',box)
 assert.equal(box.rainTrial.card,false);box.rainTrial.attach({getExtension:()=>null},false)
 assert(box.rainTrial.card);assert.equal(box.enhanced.mode,'off')}
// Eight turns, half of them in each look, and the choice is untouched.
{const box=page('enhanced');box.s={walk:true,h:0};globalThis.s=box.s;page('rain-trial',box)
 const panel={replaceChildren(){},hidden:true},node=()=>({append(){}})
 globalThis.document={getElementById:()=>panel,createElement:node}
 Function('globalThis','localStorage','document',read('public/rain-trial.js','utf8'))(box,box.localStorage,{getElementById:id=>id==='rainResult'?panel:null,createElement:node})
 const trial=box.rainTrial;trial.attach({getExtension:()=>null},false)
 trial.start('rain');assert(!trial.testing,'no rain test without the rain chip')
 trial.start('look');let worn=0,plain=0
 for(let t=0;t<30000&&trial.testing;t+=16){box.enhanced.look?worn++:plain++;trial.sample(t+1000,4)}
 assert(!trial.testing,'it ends by itself');assert(Math.abs(worn-plain)<20&&worn>500,[worn,plain].join())
 assert.equal(box.enhanced.mode,'off')
 trial.start('look');trial.sample(50000,4);trial.cancel();assert.equal(box.enhanced.mode,'off')}
console.log('Enhanced look: a choice, off by default')
