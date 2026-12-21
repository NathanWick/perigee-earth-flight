import shell from '../source/shell.html?raw'
import { sync } from './session.js'
export default {
 async fetch(request: Request, env: any) {
  const path = new URL(request.url).pathname
  if(path==='/api/crew'){
   // Only the game's Cloud preview can connect from another origin.
   // Credentials are never shared. Both players use this one database.
   const origin=request.headers.get('origin')||''
   if(/^https:\/\/[a-f0-9]{32}--3000--preview\.chatgpt\.site$/.test(origin)){
    const headers={'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'POST',
     'Access-Control-Allow-Headers':'Content-Type','Access-Control-Max-Age':'600','Vary':'Origin'}
    if(request.method==='OPTIONS')return new Response(null,{status:204,headers})
    const reply=await sync(request,env.DB,Date.now(),true)
    for(const [key,value] of Object.entries(headers))reply.headers.set(key,value)
    return reply
   }
   return sync(request,env.DB)
  }
  if(path==='/'||path==='/index.html') return new Response(shell,{headers:{'content-type':'text/html; charset=utf-8','cache-control':'no-store'}})
  if(env.ASSETS) return env.ASSETS.fetch(request)
  return new Response('Not found',{status:404})
 }
}
