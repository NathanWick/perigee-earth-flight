// A hill hides the smoke and glow behind it, whatever burns in front of it.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=f=>readFileSync(f,'utf8'),box={}
Function('globalThis',read('public/puffs.js'))(box)
const {blend}=box.softPuffs,w=128,h=64,W=w/2,H=h/2,wide=.8
const tile=rgb=>({width:8,height:8,getContext:()=>({getImageData:()=>({data:Uint8ClampedArray.from({length:256},(_,i)=>i%4<3?rgb[i%4]:255)})})})
const smoke=tile([90,90,90]),fire=tile([255,140,40])
// Left half: open ground at 2 km. Right half: a ridge at 400 m. Sky on top.
const depth=new Float32Array(w*h)
for(let y=0;y<h;y++)for(let x=0;x<w;x++)depth[y*w+x]=y<16?0:x<w/2?1/2000:1/400
const at=(ink,x,y)=>ink[4*(y*W+x)+3]
const paint=puffs=>{const ink=new Float32Array(4*W*H);blend(ink,depth,w,h,puffs,wide);return ink}
const far=(d,glow)=>[d,.5,.5,.4,.45,.8,glow?fire:smoke,glow]
for(const glow of [false,true])for(const d of [430,700,1500]){
 const alone=paint([far(d,glow)]),near=[60,.9,.9,.05,.05,1,fire,true],both=paint([far(d,glow),near])
 for(const ink of [alone,both]){
  assert(at(ink,20,20)>.6,'seen over open ground at '+d)
  assert(at(ink,44,4)>.6,'seen above the ridge at '+d)
  assert.equal(at(ink,44,20),0,'hidden by the ridge at '+d)
 }
}
assert(at(paint([far(300)]),44,20)>.79,'seen in front of the ridge')
const edge=at(paint([far(405)]),44,20)
assert(edge>0&&edge<.8,'fades where it touches the slope')
// Far puffs go under near ones, in any order.
const a=[1000,.25,.5,.2,.3,1,fire],b=[100,.25,.5,.2,.3,1,smoke]
for(const list of [[a,b],[b,a]])assert.equal(paint(list)[4*(20*W+16)],90)
// Both renderers and every source of smoke hand over loose puffs.
const shell=read('source/shell.html'),order=['puffs','alpine'].map(n=>shell.indexOf(`./${n}.js`))
assert(order[0]>0&&order[0]<order[1])
const alpine=read('public/alpine.js')
assert(alpine.includes('softPuffs.pass(gl)')&&alpine.includes('softPuffs.paint(depth'))
assert(!/layers\.push\(\{canvas,inverse/.test(read('public/wildfire.js')+read('public/world-events.js')))
console.log('Smoke and glow stay behind hills at every distance')
