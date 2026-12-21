// Both clients run the same solver. Send the inputs once. A room lease
// selects one browser to checkpoint the sparse, live part of that solver
// for newcomers and for recovery after packet loss or a suspended tab.
const crewWater=(()=>{
 let players=0,owner='',tag='',next=0,revision=0,editing=false,previous=-1,ready=null,packing=false
 const applied=new Set()
 const actions=['clearFlood','pourWater','pourBelow','spillTin','spillTinBelow','scoopTin','scoopTinBelow']
 function reset(){
  players=0;owner=tag='';previous=-1;next=0;revision++;editing=packing=false;ready=null;applied.clear()
 }
 function changed(){editing=true;next=Math.min(next,performance.now()+600)}
 function record(id,x=0,y=0,z=0,amount=0){
  if(!room)return
  // Pour and collect need immediate success feedback from the local
  // engine. Only skip this exact request on the authoritative echo.
  applied.add(liveWorld.post([9,id,x,y,z,amount]))
  changed()
 }
 liveWorld.on(9,(a,info)=>{
  if(!a){reset();return}
  if(applied.delete(info.id))return
  const [,id,x,y,z,amount]=a,m=alpine.hydro()
  m[actions[id]](x,y,id===1?amount:z,amount)
  changed()
 })
 const MAX=4194304
 async function transform(bytes,compress){
  const stream=new Blob([bytes]).stream().pipeThrough(compress?new CompressionStream('gzip'):new DecompressionStream('gzip'))
  const reader=stream.getReader(),parts=[]
  let size=0
  for(;;){
   const {done,value}=await reader.read()
   if(done)break
   if((size+=value.length)>(compress?375000:MAX)){await reader.cancel();throw Error('Water snapshot too large')}
   parts.push(value)
  }
  return new Uint8Array(await new Blob(parts).arrayBuffer())
 }
 async function pack(blocks){
  if(blocks.reduce((n,b)=>n+b.length,32)>MAX)throw Error('Water snapshot too large')
  const header=new Uint32Array(blocks.map(b=>b.length))
  const bytes=await transform(await new Blob([header,...blocks]).arrayBuffer(),true)
  let str=''
  for(let i=0;i<bytes.length;i+=8192)str+=String.fromCharCode(...bytes.subarray(i,i+8192))
  return btoa(str)
 }
 async function unpack(payload){
  const bytes=await transform(Uint8Array.from(atob(payload),c=>c.charCodeAt(0)),false)
  const sizes=new Uint32Array(bytes.buffer,0,8)
  if(sizes[0]!==32||sizes.reduce((a,b)=>a+b,32)!==bytes.length)throw Error('Invalid water record')
  let i=32
  return Array.from(sizes,n=>{
   if(n%32)throw Error('Invalid water block')
   const values=new Float32Array(bytes.buffer,i,n/4)
   for(let j=0;j<values.length;j++)if(j%8>=2&&(!Number.isFinite(values[j])||Math.abs(values[j])>1e10))throw Error('Invalid water value')
   i+=n
   return bytes.subarray(i-n,i)
  })
 }
 const busy=()=>!!(forge.queued()||liveWorld.queued())
 function packet(msg){
  if(typeof CompressionStream==='undefined'||typeof DecompressionStream==='undefined')return
  const flow={tag}
  if(owner!==pilotId||busy())return flow
  if(ready){
   if(ready.after===msg.after&&ready.events===msg.eventCursor)flow.frame=ready
   else changed()
   ready=null
  }
  const now=performance.now()
  if(packing||now<next)return flow
  const flags=alpine.hydro().waterWork()
  if(previous===flags&&!editing&&!(flags&15)){next=now+1200;return flow}
  previous=flags;editing=false;next=now+6000
  const blocks=worlds.waterSnapshot()
  if(!blocks)return flow
  const at=revision
  packing=true
  pack(blocks).then(payload=>{
   if(revision===at)ready={tag:keygen(),after:msg.after,events:msg.eventCursor,payload}
  }).catch(e=>{if(revision===at)console.warn(e.message)}).finally(()=>{if(revision===at)packing=false})
  return flow
 }
 function receive(data){
  if(!data.flow)return
  if(owner!==data.flow.owner||data.edits?.length||data.peers.length>players)changed()
  players=data.peers.length
  owner=data.flow.owner
  const frame=data.flow.frame
  if(!frame||frame.tag===tag)return
  // An older checkpoint cannot be used after advancing either journal.
  // Acknowledge the tag so it isn't downloaded on every subsequent poll.
  if(frame.after<data.cursor||frame.events<data.eventCursor){tag=frame.tag;return}
  if(busy()||frame.after!==data.cursor||frame.events!==data.eventCursor)return
  const at=revision
  unpack(frame.payload).then(blocks=>{
   if(at!==revision||busy()||forge.cursor!==frame.after||liveWorld.cursor!==frame.events)return
   const prior=worlds.waterSnapshot()
   try{worlds.resumeWater(blocks);tag=frame.tag}
   catch(e){if(prior)worlds.resumeWater(prior);else alpine.hydro().clearFlood();throw e}
  }).catch(e=>console.warn('Water checkpoint skipped',e.message))
 }
 return {record,packet,receive}
})()
