// The page at /games and the instructions at /games/guide.md. The guide joins
// docs/games-api.md with the field reference in docs/games.md, so there is one
// description of a game for everybody.
import '../public/game-check.js'
import '../public/game-list.js'
import {limits} from './public-games.js'
const escape=text=>String(text).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
// The parts of docs/games.md that a maker needs.
const wanted=['A game','Actors: a game\'s own things','Sections, buttons and a screen of its own','Things that stand on the screen','Physics and the world around','A picture-book look','Who gives what to whom','The narrator','One thing sets off another','Forces of nature','Signals']
export function guide(api,fields,sample,species,origin){
 const parts=new Map(fields.split(/^## /m).slice(1).map(p=>[p.slice(0,p.indexOf('\n')).trim(),p]))
 const chosen=wanted.map(name=>{if(!parts.has(name))throw Error('docs/games.md has no part '+name);return '## '+parts.get(name).trim()}).join('\n\n')
  // How to add a signal is for people who change the engine.
  .replaceAll('](casts.md)',']('+origin+'/casts/guide.md)').replace(/\n\nWho an animal is comes from[\s\S]*$/,'')
 const fill={origin,perHour:limits.perHour,perDay:limits.perDay,sample:sample.trim(),fields:chosen,
  animals:species.filter((_,t)=>!globalThis.gameCheck.swims(t)).join(', ')+'.\n\nIn water: '+species.filter((_,t)=>globalThis.gameCheck.swims(t)).join(', ')+'.'}
 return api.replace(/<!--(\w+)-->/g,(all,k)=>fill[k]??all)
}
// The games that come with the world, written into the page by the server.
export function gamesPage(page){
 return page.replace('<!--ours-->',()=>globalThis.gameList.map(g=>'<li class="game" data-icon="'+escape(g.icon)+'"><div><h3>'+escape(g.name)+'</h3><p>'+escape(g.note)+'</p></div><a class="play" href="./?game='+escape(g.id)+'" aria-label="Play '+escape(g.name)+'">Play</a></li>').join('\n'))
}
