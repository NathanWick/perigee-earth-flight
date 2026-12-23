// The running events list: pausing, the comparison test and world changes.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const nodes=new Map()
const node=()=>({hidden:true,dataset:{},children:[],setAttribute(k,v){this[k]=v},append(...a){this.children.push(...a)},replaceChildren(...a){this.children=a},querySelector(){return null}})
globalThis.document={getElementById:id=>nodes.get(id)||nodes.set(id,node()).get(id),createElement:node}
globalThis.window={addEventListener(){}}
let mask=0,signals=[[12,10,0],[4,30,40]],strike=''
const calls=[]
globalThis.alpine={hydro:()=>({waterPause:n=>n<0?mask:mask=n}),waterEvents:()=>signals,local:()=>[0,0]}
globalThis.s={};globalThis.room=''
globalThis.worldEvents={get active(){return !!strike},get activity(){return strike},hold:on=>calls.push(on)}
globalThis.eventSources=[{id:'fire',name:'Wildfire',active:()=>true,hold:on=>calls.push('fire '+on)}]
Function(readFileSync('public/event-watch.js','utf8'))()
const w=eventWatch,names=()=>w.listed().map(e=>e.id)
assert.deepEqual(names(),['channels','floods','fire'])
assert(w.set('channels',true)&&w.set('floods',true));assert.equal(mask,17)
assert(!w.set('floods',true),'a repeated pause does nothing')
signals=[]
assert.deepEqual(names(),['channels','floods','fire'],'a paused event stays listed so it can be resumed')
w.release();assert.equal(mask,0);assert.deepEqual(names(),['fire'])
signals=[[12,10,0],[4,30,40]];await new Promise(r=>setTimeout(r,260))
// Channel water costs six milliseconds. Everything else is noise.
let t=0,seed=1
const noise=()=>{seed=seed*16807%2147483647;return seed/2147483647}
const play=n=>{for(let i=0;i<n&&(w.testing||i===0);i++)w.sample(t+=16.7,9+noise()+(mask&1?0:6))}
w.set('fire',true);assert(w.find());play(5000)
assert(!w.testing);assert.equal(mask,0,'the test leaves every event as it was');assert(w.held('fire'))
assert(Math.abs(w.results.get('channels').ms-6)<.5)
assert(w.results.get('floods').ms<.5);assert(!w.results.has('fire'))
assert.match(w.summary,/^Slowest: Dam and channel water\. 6\.\d ms a frame/)
// Opening the list in the middle of a comparison restores that event.
w.set('fire',false);w.find();for(let i=0;i<90;i++)w.sample(t+=16.7,9)
assert.equal(mask,1);w.cancel();assert.equal(mask,0)
// Entering a shared world releases everything and refuses new pauses.
w.sample(t+=16.7,9);w.set('channels',true);room='shared';w.sample(t+=16.7,9)
assert.equal(mask,0);assert(!w.set('channels',true));assert(!w.find())
console.log('Event pauses, comparisons, late sources and shared worlds passed')
