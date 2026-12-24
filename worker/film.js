// The trailers on /homepage. A static file here may be 25 MB at most and is
// always sent whole, but Safari only plays a film it can ask for in pieces.
// So each film is stored in parts, and joined and cut to the asked range here.
const bytes=header=>/^bytes=(\d*)-(\d*)$/.exec(header||'')
export async function film(request,parts,open){
 const size=parts.reduce((sum,part)=>sum+part.size,0)
 const headers={'content-type':'video/mp4','accept-ranges':'bytes','cache-control':'public, max-age=31536000, immutable'}
 const ask=bytes(request.headers.get('range')),ranged=ask&&(ask[1]||ask[2])
 let from=0,to=size-1
 if(ranged){
  if(ask[1]){from=Number(ask[1]);if(ask[2])to=Math.min(to,Number(ask[2]))}
  else from=Math.max(0,size-Number(ask[2]))
  if(from>to||from>=size)return new Response(null,{status:416,headers:{'content-range':'bytes */'+size}})
  headers['content-range']='bytes '+from+'-'+to+'/'+size
 }
 headers['content-length']=String(to-from+1)
 const status=ranged?206:200
 if(request.method==='HEAD')return new Response(null,{status,headers})
 let index=0,at=0,reader=null
 const next=async()=>{
  for(;index<parts.length;index++){
   const part=parts[index]
   if(at+part.size<=from){at+=part.size;continue}
   if(at>to)return null
   if(!reader){
    const answer=await open(part.path)
    if(!answer.ok||!answer.body)throw Error('missing '+part.path)
    reader=answer.body.getReader()
   }
   const {done,value}=await reader.read()
   if(!done)return value
   reader=null
  }
  return null
 }
 const body=new ReadableStream({
  async pull(out){
   for(;;){
    const chunk=await next()
    if(!chunk)return out.close()
    const start=Math.max(0,from-at),end=Math.min(chunk.length,to+1-at)
    at+=chunk.length
    if(end>start){
     out.enqueue(chunk.subarray(start,end))
     if(at>to){reader?.cancel().catch(()=>{});out.close()}
     return
    }
   }
  },
  cancel(){return reader?.cancel()}
 })
 // Cloudflare drops content-length from a plain stream, and Safari wants it.
 if(typeof FixedLengthStream==='undefined')return new Response(body,{status,headers})
 const pipe=new FixedLengthStream(to-from+1)
 body.pipeTo(pipe.writable).catch(()=>{})
 return new Response(pipe.readable,{status,headers})
}
