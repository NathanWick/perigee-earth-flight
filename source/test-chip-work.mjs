import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'

// Work moves to the graphics card by itself where there is one that works, and
// a choice the player made always wins.
const page=read('public/chip-work.js','utf8')
function start(card,stored=null,masked=false){
 const buttons={b:{firstChild:{}}},errors=[]
 const box={document:{getElementById:id=>buttons[id]}},kept={getItem:()=>stored,setItem(k,v){stored=v}}
 Function('globalThis','localStorage',page)(box,kept)
 const gl={RENDERER:1,getExtension:()=>masked?null:{UNMASKED_RENDERER_WEBGL:2},getParameter:k=>k===(masked?1:2)?card:'WebKit WebGL',getError:()=>errors.shift()||0}
 const work=box.chipWork.choice({key:'k',name:'Water',button:'b',note:'Who does it'})
 return {box,gl,errors,work,button:buttons.b,get stored(){return stored}}
}
for(const card of ['ANGLE (Apple, ANGLE Metal Renderer: Apple M2 Pro, Unspecified Version)','ANGLE (NVIDIA, NVIDIA GeForce GTX 1060 Direct3D11)','Mali-G78','Apple GPU'])for(const masked of [false,true]){
 const t=start(card,null,masked);assert.equal(t.work.on,false,'waits for the card');assert(t.button.disabled)
 t.box.chipWork.meet(t.gl);t.work.can(true)
 assert(t.work.on,card);assert.equal(t.button.firstChild.nodeValue,'Water: Graphics chip');assert.equal(t.stored,null,'the usual setting is not saved as a choice')
}
for(const card of ['ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)','llvmpipe (LLVM 15)','ANGLE (Microsoft, Microsoft Basic Render Driver Direct3D11)','Apple Software Renderer']){
 const t=start(card);t.box.chipWork.meet(t.gl);t.work.can(true);assert.equal(t.work.on,false,card)
 t.button.onclick();assert(t.work.on&&t.stored==='chip','can still be chosen')
}
// A choice wins over the usual setting, both ways.
for(const [card,stored,on] of [['Apple M2','old',false],['SwiftShader','chip',true]]){
 const t=start(card,stored);t.box.chipWork.meet(t.gl);t.work.can(true);assert.equal(t.work.on,on)
}
// A card that fails hands the work back. Older complaints don't count.
{const t=start('Apple M2');t.box.chipWork.meet(t.gl)
 t.errors.push(1280);assert(t.box.chipWork.proven(t.gl,()=>{}));assert(!t.box.chipWork.proven(t.gl,()=>t.errors.push(1281)))
 t.work.can(true);let drawn=0
 t.work.draw(t.gl,()=>drawn++);assert(t.work.on&&drawn===1)
 const f=start('Apple M2');f.box.chipWork.meet(f.gl);f.work.can(true);f.work.draw(f.gl,()=>f.errors.push(1282))
 assert.equal(f.work.on,false);assert(f.button.disabled);assert.equal(f.stored,null)}
for(const f of ['water-chip','body-chip'])assert.match(read('public/'+f+'.js','utf8'),/chipWork\.choice\(/)
const shell=read('source/shell.html','utf8'),order=['chip-work','rain-trial','water-chip','body-chip','alpine'].map(n=>shell.indexOf('./'+n+'.js'))
assert(order[0]>0&&order.every((v,i)=>!i||v>order[i-1]))
console.log('Graphics card work: on where there is a card, and a choice always wins')
