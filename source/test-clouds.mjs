import {execFileSync} from 'node:child_process'
import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
const code=['physics','universe','world'].map(n=>read('public/'+n+'.js','utf8')).join('\n').split('\nonmessage=e=>')[0]
for(const mobile of [false,true]){
const dir=mobile?'compact/':''
function texture(name){
 const raw=execFileSync('python3',['-c',`from PIL import Image
import sys
sys.stdout.buffer.write(Image.open('public/'+sys.argv[1]+'.webp').convert('RGBA').tobytes())`,dir+name],{maxBuffer:125e6})
 return new Uint32Array(raw.buffer,raw.byteOffset,raw.byteLength/4)
}
Function('importScripts','self','loadTexture','assert',code+`
W=322;H=182;pixels={data:new Uint8ClampedArray(W*H*4)};ctx={putImageData(){}}
;[range,stone,zone,globe,galaxy,vapor]=['range','relief','basin','earth','galaxy','vapor'].map(loadTexture)
const a=pixels.data,q=initial()
a.fill(255);a.fill(0,4*(W*20+2),4*(W*20+7));fillSky(view(q))
assert(a.every((x,i)=>i%4!==3||x===255),'Sky hole between opaque samples')
// Hold camera, weather and clock fixed and cross each boundary by two
// metres. An altitude switch would change many pixels simultaneously.
const fixed=initial()
function sampleFrame(h,weatherOn){
 setGeo(fixed,47*RAD,11*RAD,.35,h-6)
 const p=view({...fixed,cameraPitch:.60})
 p.weather=weatherOn?[.025,0,0,0]:[-1,0,0,0]
 render(p);atmosphere(p)
 return a.slice()
}
function delta(a,b){
 let sum=0
 for(let i=0;i<a.length;i++)sum+=Math.abs(a[i]-b[i])
 return sum/(W*H*3)
}
let worst=0
for(const h of [173000,150000,120000,117000,112000,98000]){
 for(const on of [true,false]){
  const error=delta(sampleFrame(h-1,on),sampleFrame(h+1,on))
  worst=Math.max(worst,error)
  assert(error<.5,'Abrupt change at '+h+' m: '+error)
 }
}
assert(delta(sampleFrame(150000,true),sampleFrame(150000,false))>1)
console.log('L05 boundary checks, worst mean RGB difference',worst.toFixed(3),'of 255')
for(const fast of [false,true]){
 const q=initial();q.auto=true;q.fast=fast
 let entered,frames=0
 for(const h of [180000,173000,150000,120000,117000,100000,54000,38010,37000,18000,6000,5450,4500,2600]){
  for(let i=0;i<200000&&q.h>h;i++){fly(q,1/30,{});frames++}
  assert(q.h<=h&&q.h>h*.8)
  if(h===173000)entered=frames
  if(h===120000){
   const seconds=(frames-entered)/30
   assert(fast?seconds>1.3&&seconds<1.6:seconds>19.5&&seconds<19.8)
   console.log('L05 duration',seconds.toFixed(2),'s, fast = '+fast)
  }
  for(const pitch of [.04,.18]){
   const p=view({...q,cameraPitch:pitch})
   render(p);atmosphere(p)
   let holes=0
   for(let i=0;i<a.length;i+=4)if(a[i+3]<253||!(a[i]+a[i+1]+a[i+2]))holes++
   assert(!holes,'Empty pixels at '+q.h+' m: '+holes)
  }
 }
 console.log('28 horizon frames passed, compact = '+compact+', fast = '+fast)
}
`)(()=>{},{location:{search:mobile?'?mobile':'?terrain'}},texture,assert)
}
