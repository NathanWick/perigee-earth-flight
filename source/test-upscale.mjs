// Smart upscaling: the choice, its fallbacks and where each frame is drawn.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const store={},localStorage={getItem:k=>store[k]??null,setItem(k,v){store[k]=v}}
const load=()=>Function('localStorage','globalThis',read('public/upscale.js','utf8')+';return globalThis.upscale')(localStorage,{})
// A drawing context that remembers what is bound and what was made.
function context({complete=true,deep=false}={}){
 const calls=[],bound={},live=new Set;let n=0,program='world'
 const known={
  createFramebuffer:()=>{const id='fb'+ ++n;live.add(id);return id},createTexture:()=>{const id='tex'+ ++n;live.add(id);return id},createRenderbuffer:()=>{const id='rb'+ ++n;live.add(id);return id},
  deleteFramebuffer:x=>live.delete(x),deleteTexture:x=>live.delete(x),deleteRenderbuffer:x=>live.delete(x),
  createProgram:()=>'p'+ ++n,useProgram:p=>{program=p},getParameter:k=>k==='CURRENT_PROGRAM'?program:4,
  getShaderParameter:()=>true,getProgramParameter:()=>true,
  getExtension:k=>deep&&k==='EXT_color_buffer_float'?{}:null,getUniformLocation:(p,k)=>k,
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
// Thin things: every frame looks a little to the side and joins the picture so far.
{
 store['perigee.upscale']='fast';u=load();c=context({deep:true});pass=u.attach(c.gl)
 pass.begin(1337,808)
 assert.equal(pass.nudge(false),null,'a photo or a map stands for itself')
 const spots=Array.from({length:24},()=>pass.nudge(true))
 assert.equal(new Set(spots.map(String)).size,24,'each frame looks somewhere else')
 for(const k of [0,1]){
  assert(spots.every(p=>Math.abs(p[k])<=.5),'never past its own pixel')
  assert(Math.abs(spots.reduce((a,p)=>a+p[k],0)/24)<.05,'evenly, so the picture does not shift')
 }
 const straight=[1,0,0,0,0,1,0,1,0],view=(x,more={})=>({axes:straight,lens:[1,.6],eye:[x,0,2],east:1,near:0,place:0,...more})
 const fresh=()=>c.calls.filter(q=>q[0]==='uniform1f'&&q[1]==='fresh').at(-1)[2]
 const frame=v=>{pass.begin(1337,808);pass.nudge(true);pass.finish(2400,1451,v)}
 frame(view(0));assert.equal(fresh(),1,'nothing to remember at first')
 assert.equal(c.bound.FRAMEBUFFER,null);assert.deepEqual(c.bound.view,[0,0,2400,1451])
 const kept=c.live.size
 frame(view(.4));assert.equal(fresh(),0,'a step goes on')
 assert.deepEqual(c.calls.filter(q=>q[1]==='went').at(-1)[2],[.4,0,0])
 frame(view(900));assert.equal(fresh(),1,'a jump begins anew');frame(view(900));assert.equal(fresh(),0)
 frame(view(900,{place:1}));assert.equal(fresh(),1,'so does another world');frame(view(900,{place:1}))
 frame(view(900,{place:1,axes:[-1,0,0,0,0,1,0,-1,0]}));assert.equal(fresh(),1,'and turning right round')
 assert.equal(c.live.size,kept,'a steady size makes nothing new')
 // A photo in between neither uses nor disturbs what was gathered.
 const before=c.calls.length;pass.begin(1337,808);pass.nudge(false);pass.finish(2400,1451)
 assert(!c.calls.slice(before).some(q=>q[1]==='went'));frame(view(900,{place:1,axes:[-1,0,0,0,0,1,0,-1,0]}));assert.equal(fresh(),0)
 // Raindrops are in no two frames at one place: they are left out and laid on top.
 const since=c.calls.length,rainy=()=>c.calls.slice(since).filter(q=>q[0]==='uniform1f'&&q[1]==='rainy').map(q=>q[2])
 frame(view(900,{place:1,rain:true}));assert.deepEqual(rainy(),[1,1,0],'and the last pass is dry again for the next frame')
 frame(view(900,{place:1}));assert.deepEqual(rainy(),[1,1,0,0])
 u.preview('off');pass.begin(1337,808);assert.equal(c.live.size,0,'off gives all memory back');u.preview(null)
 // A graphics chip that cannot store it draws as before.
 c=context();pass=load().attach(c.gl);pass.begin(1337,808);assert.equal(pass.nudge(true),null)
}
// Every pass that comes back to the visible picture goes through `stage`.
assert(read('public/rain-chip.js','utf8').includes('254./255.')&&read('public/upscale.js','utf8').includes('255.-254.'),'both know a drop by the same mark')
const alpine=read('public/alpine.js','utf8')
assert(read('source/storms.h','utf8').includes('|0x3f000000')&&alpine.includes('receiveSun*255.-63.'),'so do the engine and the page')
assert(!/page\.live\.fb:null/.test(alpine))
// The tilted axes no longer stand square, so turned over they don't lead back
// to the land. Paving 300 m away was looked up 20 cm off and came and went.
{
 const body=alpine.slice(alpine.indexOf('  const outward='),alpine.indexOf('  // The last step of a frame.'))
 const config=new Float32Array(20),up=.36,flat=Math.sqrt(1-up*up),spin=[Math.cos(1.1),Math.sin(1.1)]
 const axes=[spin[0],-spin[1],0,up*spin[1],up*spin[0],flat,flat*spin[1],flat*spin[0],-up]
 let by=[.5,-.45]
 const {lookAside,outward}=Function('config','upscaler','stage','sight','chartScale',body+';return {lookAside,outward}')(config,{nudge:()=>by},{},null,()=>1)
 // As in the shaders: transpose(axes)*place, then back*point.
 const through=p=>{
  const v=[0,1,2].map(k=>p[0]*config[7+3*k]+p[1]*config[8+3*k]+p[2]*config[9+3*k])
  return [0,1,2].map(i=>outward[i]*v[0]+outward[3+i]*v[1]+outward[6+i]*v[2])
 }
 for(by of [[.5,-.45],[-.4,.3],null]){
  config.set(axes,7);lookAside({fov:1.2},1236,696)
  assert.equal(by!==null,axes.some((n,i)=>Math.abs(config[7+i]-n)>1e-5))
  for(const p of [[280,-90,-240],[-3,2,-1.6],[2600,900,-300]]){
   const q=through(p);assert(Math.hypot(...q.map((n,i)=>n-p[i]))<1e-6*Math.hypot(...p),p+' comes back as '+q)
  }
 }
 for(const f of ['alpine','blast','collapse','haboob','hurricane','twister','enhanced'])assert(!/\baxes\*/.test(read(`public/${f}.js`,'utf8')),f+'.js goes back to the land with `back`')
}
assert.equal(alpine.match(/conclude\(\)/g).length,3)
console.log('Upscaling: choice, gathered frames, memory, fallback and targets hold')
