// Smart upscaling: the choice, its fallbacks and where each frame is drawn.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const store={},localStorage={getItem:k=>store[k]??null,setItem(k,v){store[k]=v}}
const load=()=>Function('localStorage','globalThis',read('public/upscale.js','utf8')+';return globalThis.upscale')(localStorage,{})
// A drawing context that remembers what is bound and what was made.
function context({complete=true}={}){
 const calls=[],bound={},live=new Set;let n=0,program='world'
 const known={
  createFramebuffer:()=>{const id='fb'+ ++n;live.add(id);return id},createTexture:()=>{const id='tex'+ ++n;live.add(id);return id},createRenderbuffer:()=>{const id='rb'+ ++n;live.add(id);return id},
  deleteFramebuffer:x=>live.delete(x),deleteTexture:x=>live.delete(x),deleteRenderbuffer:x=>live.delete(x),
  createProgram:()=>'p'+ ++n,useProgram:p=>{program=p},getParameter:k=>k==='CURRENT_PROGRAM'?program:4,
  getShaderParameter:()=>true,getProgramParameter:()=>true,
  checkFramebufferStatus:()=>complete?'FRAMEBUFFER_COMPLETE':'no',
  bindFramebuffer:(k,x)=>{bound[k]=x},viewport:(...a)=>{bound.view=a}
 }
 const gl=new Proxy({},{get:(_,k)=>/^[A-Z]/.test(k)?k==='TEXTURE0'?0:k:(...a)=>{calls.push([k,...a]);return known[k]?.(...a)}})
 return {gl,calls,bound,live,get program(){return program}}
}
let u=load(),c=context()
assert.equal(u.mode,'off','the picture stays as it was until the player chooses')
assert.equal(u.share,1);assert.equal(u.active,false)
let pass=u.attach(c.gl,false)
assert.equal(pass.begin(1960,1102,0),null,'off draws straight to the canvas')
assert.equal(c.live.size,0,'and takes no memory')
u.set(1);assert.equal(u.mode,'fast');assert.equal(u.share,.5);assert(u.floor>.8);assert(u.active)
const fb=pass.begin(1386,779,0)
assert(fb&&c.bound.FRAMEBUFFER===null,'setup leaves the canvas bound')
assert.equal(c.program,'world','and the running program')
const size=c.live.size
assert.equal(pass.begin(1386,779,0),fb);assert.equal(c.live.size,size,'a steady size makes nothing new')
pass.finish(2400,1350)
assert.equal(c.bound.FRAMEBUFFER,null);assert.deepEqual(c.bound.view,[0,0,2400,1350])
const all=c.live.size
for(let i=0;i<9;i++){pass.begin(1300+i%2*86,730+i%2*49,0);pass.finish(2400,1350)}
assert.equal(c.live.size,all,'a changing size gives its memory back')
assert(!c.calls.some(([k])=>k==='renderbufferStorageMultisample'),'one sample a pixel, as on the canvas')
// The choice is remembered. A test shows others without changing it.
u=load();assert.equal(u.mode,'fast');assert.equal(u.active,false,'not before there is a renderer')
pass=u.attach(c.gl,false)
u.preview('sharp');assert.equal(u.share,1);assert(u.active);assert.equal(u.mode,'fast')
u.preview('off');assert(!u.active);u.preview(null);assert.equal(u.share,.5);assert.equal(store['perigee.upscale'],'fast')
u.lost();assert.equal(u.share,1,'software drawing keeps its own size')
store['perigee.upscale']='nonsense';assert.equal(load().mode,'off')
// The buttons wake up by themselves once the graphics are ready, whatever order the page loads in.
{
 const page={};for(const id of ['upscaleMode','upscaleCompare','upscaleTip'])page[id]={setAttribute(){}}
 const document={getElementById:id=>page[id]}
 const v=Function('localStorage','globalThis','document',read('public/upscale.js','utf8')+';return globalThis.upscale')(localStorage,{document},document)
 v.label();assert(page.upscaleCompare.disabled);assert.match(page.upscaleTip.textContent,/Needs the 3D/)
 v.attach(context().gl);assert.equal(page.upscaleCompare.disabled,false);assert.doesNotMatch(page.upscaleTip.textContent,/Needs the 3D/)
 v.lost();assert(page.upscaleCompare.disabled)
}
// Without room for the target the usual picture carries on.
const warn=console.warn;console.warn=()=>{}
store['perigee.upscale']='fast';u=load();c=context({complete:false});pass=u.attach(c.gl,false)
assert.equal(pass.begin(1386,779,0),null);assert(pass.failed);assert.equal(c.bound.FRAMEBUFFER,null);assert.equal(c.live.size,0)
assert.equal(u.share,1,'and at full size');assert(!u.active)
console.warn=warn
// Every pass that comes back to the visible picture goes through `stage`.
const alpine=read('public/alpine.js','utf8')
assert(!/page\.live\.fb:null/.test(alpine))
assert.equal(alpine.match(/conclude\(\)/g).length,3)
console.log('Upscaling: choice, memory, fallback and targets hold')
