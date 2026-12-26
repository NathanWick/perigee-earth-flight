import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const load=Function('document','window','localStorage','location','setInterval','clearInterval','performance','console','fetch','setTimeout','clearTimeout',readFileSync('public/boot.js','utf8').replace('return {show,setup','return {trainData,show,setup')+';return earthBoot')
class Script{}
globalThis.HTMLScriptElement=Script
function run(fetch){
 const elements={}
 const getElementById=id=>id==='preview'?null:elements[id]??={hidden:true,focus(){}}
 let now=0,watch,reload=0,timeout,onError
 const location=globalThis.location={reload:()=>reload++,href:'https://game.local/',origin:'https://game.local'}
 const api=load({getElementById},{addEventListener(k,f){if(k==='error')onError=f}},{getItem(){}},location,f=>watch=f,()=>{},{now:()=>now},{error(){}},fetch,f=>timeout=f,()=>{})
 return {api,elements,scriptError(src){const target=new Script();target.src=src;onError({target})},advance(ms){now+=ms;watch()},abort(){timeout()},retry(re){globalThis.location=location;assert.equal(elements.retry.hidden,false);assert.match(elements.stepInfo.textContent,re);elements.retry.onclick();assert.equal(reload,1)}}
}
// An ad blocker may stop a script the host added. The game never needs it.
const scripts=run()
scripts.scriptError('https://static.cloudflareinsights.com/beacon.min.js')
assert(!scripts.api.stopped,'A blocked third-party script must not stop the game')
scripts.scriptError('./flight.js')
assert(scripts.api.stopped,'A missing game script must be reported')
const quiet=run()
quiet.advance(30000)
assert.equal(quiet.api.stopped,false,'Waiting for game scripts must not time out the engine')
quiet.api.show(50,'Preparing surface','500 rows')
quiet.advance(21000)
assert(quiet.elements.retry.hidden)
quiet.advance(2000)
quiet.retry(/Preparing surface.*22 seconds/)
// Keep one real mask pending. The old loader reported the same 87% for
// the mask reads, atlas transfer, river indexing, weather and all textures.
const unlock=new Map()
const habitat=Function('document','Image',readFileSync('public/ecology.js','utf8')+';return habitat')({
  createElement:()=>({getContext:()=>({drawImage(){},getImageData:()=>({data:new Uint8Array(4)})})})
 },class {decode(){return new Promise(resolve=>unlock.set(this.src,resolve))}})
const coast=run(),events=[]
habitat.watchCoast((n,pending)=>{
 events.push(n)
 coast.api.show(87+n*.2,'Reading coastlines · '+n+' / 4',pending.join(' · '))
})
for(const [file,finish] of unlock)if(!file.startsWith('waterways'))finish()
await new Promise(resolve=>setImmediate(resolve))
assert.deepEqual(events,[0,1,2,3])
coast.advance(4000)
assert.match(coast.elements.stepInfo.textContent,/87.6%.*Lakes and rivers.*4 s/)
unlock.get([...unlock.keys()].find(f=>f.startsWith('waterways')))()
await habitat.load
assert.equal(events.at(-1),4)
coast.advance(20000)
assert(!coast.api.stopped)
coast.advance(3000)
coast.retry(/Reading coastlines.*22 seconds/)
console.log('Coast mask counts, delayed lake layer and inactivity deadline passed')
const http=run(async()=>({ok:false,status:503}))
await http.api.download('earth3d.wasm').catch(http.api.fail)
http.retry(/earth3d.wasm returned HTTP 503/)
const stall=run((url,{signal})=>new Promise((resolve,reject)=>signal.addEventListener('abort',()=>reject(Error()))))
const pending=stall.api.download('hull.bin').catch(stall.api.fail)
// One wait that ends late is a page that froze, not a download that stalled.
let gone=false
pending.then(()=>gone=true)
stall.abort()
await new Promise(resolve=>setImmediate(resolve))
assert(!gone,'A page that froze once must still read its file')
for(let i=1;i<6;i++)stall.abort()
await pending
stall.retry(/hull.bin stalled for 18/)
const maps=run()
maps.api.finish()
maps.api.fail(Error('bad map'))
assert.equal(maps.elements.mapFault.hidden,false)
assert.equal(maps.elements.retry.hidden,true)
maps.elements.dismissMaps.onclick()
assert.equal(maps.elements.mapFault.hidden,true)
console.log('Passed startup inactivity, HTTP 503, stalled transfer, retry and late map failure')
// Independently compare each transferred row against a full reference bake.
const module=new WebAssembly.Module(readFileSync('public/earth3d.wasm'))
const m=new WebAssembly.Instance(module,{}).exports
m.prepare();m.bake()
let completed=false
const rows=new Set()
const worker=Function('postMessage','let onmessage;'+readFileSync('public/earth-prepare.js','utf8')+';return onmessage')(packet=>{
 if(packet.error)throw Error(packet.error)
 if(packet.pass===2){completed=true;return}
 const addr=packet.pass?m.rock():m.reliefData()
 assert.equal(packet.buf.byteLength,64*8192)
 assert.equal(Buffer.compare(Buffer.from(packet.buf),Buffer.from(m.memory.buffer,addr+8192*packet.row,64*8192)),0)
 rows.add(packet.pass*2048+packet.row)
})
worker({data:module})
assert(completed&&rows.size===64)
console.log('Worker matched full terrain and lighting byte for byte across 64 chunks')
for(const corrupt of [true,false]){
 const model=run(async path=>{
  const b=readFileSync('public/'+path.split('?')[0])
  if(corrupt&&path.includes('.f32'))b[1]^=1
  return new Response(b)
 })
 await model.api.trainData(m)
 assert.equal(!!model.api.state.model,!corrupt)
 if(corrupt)assert.match(model.api.state.reason,/verification failed/)
}
console.log('Verified weight acceptance and corruption fallback')
const slowSurface=Function(readFileSync('public/alpine.js','utf8').replace('return {scout(i,time)','return {slowSurface,scout(i,time)')+';return alpine.slowSurface')()
let t=300
for(let i=0;i<48;i++)assert(!slowSurface(t+=i%6?16:700,true,true))
for(let i=0;i<16;i++)assert(!slowSurface(t+=420,true,false))
for(let i=0;i<16;i++)assert(!slowSurface(t+=420,false,true))
for(let i=0;i<12;i++)assert(!slowSurface(t+=420,true,true))
assert(slowSurface(t+=420,true,true))
assert(!slowSurface(t+=30,false,true))
for(let i=0;i<48;i++)assert(!slowSurface(t+=100,true,true))
assert(slowSurface(t+=100,true,true))
console.log('Slow surface fallback excludes transient stalls, manual preference and background tabs')
assert(!slowSurface(t+=25,false,true))
assert(!slowSurface(t+=25,true,true))
assert(!slowSurface(t+=2300,true,true))
assert(!slowSurface(t+=16,true,true))
for(let i=0;i<3;i++)assert(!slowSurface(t+=2050,true,true))
assert(slowSurface(t+=2050,true,true),'repeated emulated frames over 1.8 s must not reset detection')
