// The enhanced look is a choice. Without it the engine draws what it always
// drew, and with it the card's grass follows the engine's own rules.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {m} from './earth-fixture.mjs'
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
// The engine.
m.resetWorld();m.seedVillage()
const c=new Float32Array(m.memory.buffer,m.config(),256)
let time=3
const draw=(x=600,y=0)=>{
 c.fill(0);c[20]=c[128]=1
 c.set([x,y,1.72,time,0,.4,1.1,1,0,0,0,0,1,0,1,0,0],0)
 c[21]=m.elevation(x,y);c[170]=c[174]=1;c[173]=.8;c[244]=2
 const n=m.prepareFrame(640,360,1,0),ends=[];for(let i=0;i<8;i++)ends.push(m.visualPass(i))
 return {n:ends.join(),all:Buffer.from(new Uint8Array(m.memory.buffer,m.geometry(),ends[7]*16))}
}
for(let i=0;i<4;i++)draw()
const usual=draw()
m.swardLive(1);const bare=draw();assert.notEqual(bare.n,usual.n,'the card grows the grass now')
assert(bare.all.length<usual.all.length)
m.swardLive(0);const back=draw();assert.equal(back.n,usual.n);assert(back.all.equals(usual.all),'the usual meadow comes back whole')
// Its grass stands on the drawn ground, and nowhere it does not belong.
const cells=(i,j,n=256)=>{m.swardRow(i,j,n);const f=new Float32Array(m.memory.buffer,m.swardCells(),n*4).slice();return {f,u:new Uint32Array(f.buffer)}}
let standing=0
for(let j=-8;j<8;j++){const {f,u}=cells(560,j*16)
 for(let k=0;k<256;k++){const thick=u[k*4+2]>>>24
  assert(Number.isFinite(f[k*4])&&f[k*4+1]>=0&&f[k*4+1]<2)
  if(thick){standing++;assert(Math.abs(f[k*4]-m.elevation(560+k+.5,j*16+.5))<2)}}}
assert(standing>1500,'a meadow in the field: '+standing)
const none=(x,y,why)=>{const {u}=cells(x,y,16);for(let k=0;k<16;k++)assert.equal(u[k*4+2]>>>24,0,why)}
none(-25000000,0,'no grass at sea')
{const {u}=cells(-24,-44,64);assert(Array.from({length:64},(_,k)=>u[k*4+2]>>>24).some(v=>!v),'none through the houses')}
// The page.
const shell=read('source/shell.html','utf8'),order=['enhanced','sward','alpine'].map(n=>shell.indexOf('./'+n+'.js'))
assert(order[0]>0&&order.every((v,i)=>!i||v>order[i-1]))
for(const id of ['enhancedLook','lookCompare'])assert(shell.includes('id="'+id+'"'))
// The speed test takes turns, then leaves everything as it found it.
{const box=page('enhanced');globalThis.chipWork=page('chip-work').chipWork;page('rain-trial',box)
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
console.log('Enhanced look: a choice, off by default, grass by the same rules ('+standing+' cells)')
