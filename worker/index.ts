import shell from '../source/shell.html?raw'
import guide from '../source/homepage.html?raw'
import { homepage } from './homepage.js'
import { film } from './film.js'
import films from './film-parts.js'
import { sync } from './session.js'
import { players } from './players.js'
import { release } from './release.js'
import playerTables from '../drizzle/0003_players.sql?raw'
import { plays } from './plays.js'
import playTable from '../drizzle/0005_play_time.sql?raw'
import { fixes } from './fixes.js'
import fixTables from '../drizzle/0004_fix_requests.sql?raw'
import gameTable from '../drizzle/0006_made_games.sql?raw'
import { builds } from './builds.js'
import buildTable from '../drizzle/0008_builds.sql?raw'
import resources from '../source/resources.html?raw'
import { species } from './species.js'
import wild from '../public/wild.js?raw'
const animals=species(wild)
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
  if(path==='/api/player')return players(request,env.DB,playerTables)
  if(path==='/api/play')return plays(request,env.DB,[playerTables,playTable])
  if(path==='/api/builds'||path.startsWith('/api/builds/'))return builds(request,env.DB,[playerTables,fixTables,buildTable])
  if(path==='/api/version')return Response.json(release(shell),{headers:{'cache-control':'no-store'}})
  if(path==='/api/fix')return fixes(request,env,fixTables+'\n--> statement-breakpoint\n'+gameTable,Date.now(),animals)
  // The shell loads its files relative to the page, so keep one level.
  if(path==='/world/')return Response.redirect(new URL('/world',request.url).href,308)
  if(path==='/homepage/')return Response.redirect(new URL('/homepage',request.url).href,308)
  if(path==='/resources/')return Response.redirect(new URL('/resources',request.url).href,308)
  // The short address of one build opens it in the world.
  const build=/^\/resources\/([a-f0-9]{12})\/?$/.exec(path)
  if(build)return Response.redirect(new URL('/?build='+build[1],request.url).href,302)
  if(path==='/resources')return new Response(resources,{headers:{'content-type':'text/html; charset=utf-8','cache-control':'no-store'}})
  if(path==='/homepage')return new Response(homepage(guide,shell),{headers:{'content-type':'text/html; charset=utf-8','cache-control':'no-store'}})
  if(path==='/'||path==='/index.html'||path==='/world') return new Response(shell,{headers:{'content-type':'text/html; charset=utf-8','cache-control':'no-store'}})
  const parts=(films as Record<string,typeof films.trailer>)[/^\/home\/([a-z]+)\.mp4$/.exec(path)?.[1]||'']
  if(parts&&env.ASSETS)return film(request,parts,part=>env.ASSETS.fetch(new URL(part,request.url).href))
  if(env.ASSETS) return env.ASSETS.fetch(request)
  return new Response('Not found',{status:404})
 }
}
