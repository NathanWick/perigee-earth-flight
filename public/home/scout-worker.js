// Works the land out away from the page, so that the page never stands still.
import {createScout} from '../scout-core.js?v=435'
const file=async(path,packed)=>{
 const res=await fetch(path);if(!res.ok)throw Error('The Earth could not be loaded')
 return packed?res.body.pipeThrough(new DecompressionStream('gzip')):res.arrayBuffer()
}
const ready=(async()=>{
 const [code,data,net]=await Promise.all([file('../scout.wasm?v=435'),file('../scout.bin?v=435',true),file('../drainage.bin?v=395',true)])
 return createScout((await WebAssembly.instantiate(code,{})).instance,data,net)
})()
// Only the newest picture of each kind matters. Others are left out.
const newest={}
onmessage=async({data:{id,act,args,slot}})=>{
 if(slot)newest[slot]=id
 try{
  const scout=await ready
  await new Promise(done=>setTimeout(done))
  if(slot&&newest[slot]!==id)return postMessage({id,skipped:true})
  const got=scout[act]?.(...args)
  postMessage({id,got},got?.px?[got.px.buffer]:[])
 }catch(e){postMessage({id,error:e.message})}
}
