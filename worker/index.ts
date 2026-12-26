import shell from '../source/shell.html?raw'
import guide from '../source/homepage.html?raw'
import { homepage } from './homepage.js'
import { packed } from './packed.js'
import { film } from './film.js'
import films from './film-parts.js'
import { sync } from './session.js'
import { players } from './players.js'
import { release } from './release.js'
import playerTables from '../drizzle/0003_players.sql?raw'
import { plays } from './plays.js'
import playTable from '../drizzle/0005_play_time.sql?raw'
import visitTable from '../drizzle/0011_visits.sql?raw'
import { fixes } from './fixes.js'
import fixTables from '../drizzle/0004_fix_requests.sql?raw'
import gameTable from '../drizzle/0006_made_games.sql?raw'
import { feedback } from './feedback.js'
import feedbackTables from '../drizzle/0012_feedback.sql?raw'
import { builds } from './builds.js'
import buildTable from '../drizzle/0008_builds.sql?raw'
import resources from '../source/resources.html?raw'
import { species } from './species.js'
import { publicGames } from './public-games.js'
import publicTables from '../drizzle/0007_public_games.sql?raw'
import castTables from '../drizzle/0009_casts.sql?raw'
import everybodyTable from '../drizzle/0013_everybody.sql?raw'
import { casts } from './casts.js'
import { rehearsal } from './everybody.js'
import dinosaurs from '../public/casts/dinosaurs.json?raw'
import beavers from '../public/casts/beavers.json?raw'
import mammals from '../public/casts/mammals.json?raw'
import birds from '../public/casts/birds.json?raw'
import sealife from '../public/casts/sealife.json?raw'
import reptiles from '../public/casts/reptiles.json?raw'
import insects from '../public/casts/insects.json?raw'
import castGuide from '../docs/casts.md?raw'
import { gamesPage, guide as gameGuide } from './games-page.js'
import gamesShell from '../source/games-page.html?raw'
import gamesApi from '../docs/games-api.md?raw'
import gameFields from '../docs/games.md?raw'
import gameSample from '../examples/balloon-game.json?raw'
import { simulations, simulationsPage } from './simulations.js'
import simulationTables from '../drizzle/0010_simulations.sql?raw'
import simulationsShell from '../source/simulations-page.html?raw'
import tristate from '../public/simulations/tristate.json?raw'
import aug61945 from '../public/simulations/aug61945.json?raw'
import apollo11 from '../public/simulations/apollo11.json?raw'
import pearl741 from '../public/simulations/pearl741.json?raw'
import titanic1 from '../public/simulations/titanic1.json?raw'
import kpgtanis from '../public/simulations/kpgtanis.json?raw'
import nevada53 from '../public/simulations/nevada53.json?raw'
import { scoutWorld } from './scout.js'
import { scoutPage } from './scout-page.js'
import scoutShell from '../source/scout-page.html?raw'
import wild from '../public/wild.js?raw'
import reserves from '../public/reserves.js?raw'
const animals=species(wild),openTables=[fixTables,publicTables,castTables,everybodyTable].join('\n--> statement-breakpoint\n')
// Casts that ship with the game. They are written into the tables when they change.
const ownCasts={dinosaurs,beavers,mammals,birds,sealife,reptiles,insects}
// Works out what a change to a built-in animal does before it is taken.
const rehearse=rehearsal(animals,wild,reserves,[mammals,birds,sealife,reptiles,insects])
// Real events that ship with the game, by the name of their file.
const events={pearl741,titanic1,kpgtanis,apollo11,nevada53,tristate,aug61945}
export default {
 async fetch(request: Request, env: any, ctx: any) {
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
  if(path==='/api/play')return plays(request,env.DB,[playerTables,fixTables,playTable,visitTable])
  if(path==='/api/builds'||path.startsWith('/api/builds/'))return builds(request,env.DB,[playerTables,fixTables,buildTable])
  if(path==='/api/version')return Response.json(release(shell),{headers:{'cache-control':'no-store'}})
  if(path==='/api/fix')return fixes(request,env,fixTables+'\n--> statement-breakpoint\n'+gameTable,Date.now(),animals)
  if(path==='/api/feedback')return feedback(request,env.DB,[playerTables,fixTables,feedbackTables])
  if(path==='/api/games'||path.startsWith('/api/games/'))return publicGames(request,env,openTables,animals,gameSample)
  if(path==='/api/world'||path.startsWith('/api/world/'))return scoutWorld(request,env,publicTables,release(shell).build,ctx)
  if(path==='/games/scout')return new Response(scoutPage(scoutShell),{headers:{'content-type':'text/html; charset=utf-8','cache-control':'no-store'}})
  if(path==='/api/simulations'||path.startsWith('/api/simulations/'))return simulations(request,env,simulationTables,events)
  if(path==='/simulations/')return Response.redirect(new URL('/simulations',request.url).href,308)
  if(path==='/simulations')return new Response(simulationsPage(simulationsShell,events),{headers:{'content-type':'text/html; charset=utf-8','cache-control':'no-store'}})
  // The short address of one simulation opens it, in the role that was chosen.
  const event=/^\/simulations\/([a-z0-9]{8})\/?$/.exec(path),role=/^[a-z0-9]{1,24}$/i.exec(new URL(request.url).searchParams.get('as')||'')?.[0]
  if(event)return Response.redirect(new URL('/?sim='+event[1]+(JSON.parse((events as any)[event[1]]||'{}').event?.on==='moon'?'&on=moon':'')+(role?'&as='+role:''),request.url).href,302)
  if(path==='/api/casts'||path.startsWith('/api/casts/'))return casts(request,env,openTables,ownCasts,Date.now(),animals,rehearse)
  if(path==='/casts/guide.md')return new Response(castGuide,{headers:{'content-type':'text/markdown; charset=utf-8','cache-control':'no-store','access-control-allow-origin':'*'}})
  if(path==='/games/')return Response.redirect(new URL('/games',request.url).href,308)
  if(path==='/games')return new Response(gamesPage(gamesShell),{headers:{'content-type':'text/html; charset=utf-8','cache-control':'no-store'}})
  if(path==='/games/guide.md'||path==='/games/guide')return new Response(gameGuide(gamesApi,gameFields,gameSample,animals,new URL(request.url).origin),{headers:{'content-type':'text/markdown; charset=utf-8','cache-control':'no-store','access-control-allow-origin':'*'}})
  // The short address of one game opens it in the world.
  const shared=/^\/games\/([a-z0-9]{8})\/?$/.exec(path)
  if(shared)return Response.redirect(new URL('/?game='+shared[1],request.url).href,302)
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
  // The files that exist never reach the Worker.
  if(path.startsWith('/build/'))return packed(request,env.ASSETS)
  if(env.ASSETS) return env.ASSETS.fetch(request)
  return new Response('Not found',{status:404})
 }
}
