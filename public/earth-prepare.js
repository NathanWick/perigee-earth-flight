// Transfer 512 KiB at a time. The main renderer owns the final arrays.
onmessage=({data:{module,land}})=>{
 try{
  const m=new WebAssembly.Instance(module,{}).exports
  m.worldLand?.(land)
  for(let pass=0;pass<2;pass++)for(let start=0;start<2048;start+=64){
   ;(pass?m.bakeRows:m.prepareRows)(start,start+64)
   const row=pass?start:(start+1024)&2047
   const ptr=(pass?m.rock():m.reliefData())+row*8192
   const buf=m.memory.buffer.slice(ptr,ptr+64*8192)
   postMessage({pass,row,buf,progress:start+64},[buf])
  }
  postMessage({pass:2})
 }catch(e){postMessage({error:e.message})}
}
