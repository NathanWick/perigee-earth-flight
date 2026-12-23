// The always-on frame rate in public/fps-counter.js: right at every refresh
// rate, honest about a stall, and close to no work per frame.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8')
let writes=0,text='',touched=0,hide
const node={get data(){return text},set data(v){text=v;writes++}}
const document={createElement:()=>({setAttribute(){},append(){}}),createTextNode:t=>(text=t,node),addEventListener:(_,f)=>hide=f}
const box={}
Function('globalThis','document','$',read('fps-counter.js'))(box,document,()=>(touched++,{append(){}}))
const {frame,reset}=box.fpsCounter
assert.equal(text,'--')
let now=1000
for(const hz of [10,30,60,120,144,240]){
 reset()
 for(let i=0;i<=hz*3;i++)frame(now+=1000/hz)
 assert(Math.abs(text-hz)<=1,hz+' Hz reads '+text)
}
// A steady rate leaves the page alone.
reset();for(let i=0;i<=600;i++)frame(now+=1000/60)
writes=0;for(let i=0;i<6000;i++)frame(now+=1000/60)
assert.equal(writes,0);assert.equal(touched,1,'the page is looked up once')
// A changing rate writes at most twice a second.
for(let i=0,t=0;t<60000;i++){const d=8+i%37;t+=d;frame(now+=d)}
assert(writes<=120,writes+' writes in a minute')
// A freeze shows. Time spent in a menu or another tab does not.
frame(now+=2000);assert(+text<30,'a two second freeze reads '+text)
for(const pause of [reset,()=>hide()]){
 pause();now+=60000
 for(let i=0;i<=60;i++)frame(now+=1000/60)
 assert.equal(text,'60')
}
const from=performance.now();for(let i=0;i<1e6;i++)frame(now+=1000/60)
const cost=(performance.now()-from)/1e6
assert(cost<.005,'one frame costs '+cost+' ms')
console.log('Frame rate counter: right from 10 to 240 Hz, at most two page changes a second, '+(cost*1e6).toFixed(0)+' ns a frame')
