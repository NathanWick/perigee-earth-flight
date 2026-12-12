import shell from '../source/shell.html?raw'
import { sync } from './session.js'
export default {
 async fetch(request: Request, env: any) {
  const path = new URL(request.url).pathname
  if(path==='/api/crew') return sync(request,env.DB)
  if(path==='/'||path==='/index.html') return new Response(shell,{headers:{'content-type':'text/html; charset=utf-8','cache-control':'no-store'}})
  if(env.ASSETS) return env.ASSETS.fetch(request)
  return new Response('Not found',{status:404})
 }
}
