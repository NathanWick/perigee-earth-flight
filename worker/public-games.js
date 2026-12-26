// The public list of games at /games, and its API. Anyone, or any AI agent,
// can add a game. A game is data that public/game-check.js knows, so nothing
// a stranger sends is ever run as code. Whoever adds one gets a key, shown
// once, that changes or removes it. docs/games-api.md explains it to them.
import '../public/effects.js'
import '../public/weighing.js'
import '../public/game-check.js'
import '../public/game-list.js'
const hex=/^[a-f0-9]{32}$/,code=/^[a-z0-9]{8}$/
const day=86400000,hour=3600000,page=24
// Every limit in one place. They keep the cost and the list within bounds.
export const limits={body:60000,games:2000,perHour:10,perDay:30,everyone:300,changes:60,hideAt:4}
export const cors={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'GET,POST,PUT,DELETE,OPTIONS','Access-Control-Allow-Headers':'Content-Type,Authorization','Access-Control-Max-Age':'86400'}
export const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store',...cors}})
export const no=(status,error,more)=>reply({error,...more},status)
export const token=()=>crypto.randomUUID().replaceAll('-','')
export const plain=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)
export async function hash(text){
 const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text)))
 return Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('')
}
// Letters and digits that can't be mixed up or spell anything.
export const newId=()=>Array.from(crypto.getRandomValues(new Uint8Array(8)),b=>'bcdfghjkmnpqrstvwxz23456789'[b%27]).join('')
export const line=(v,most)=>typeof v==='string'?v.normalize('NFKC').replace(/\s+/g,' ').trim().slice(0,most):''
// Links are what makes an open list worth spamming, and text that hides or
// turns other text around can fool a reader. Neither may appear anywhere.
const link=/https?:|www\.|\b[\w-]{2,}\.(com|net|org|io|gg|ru|cn|co|me|app|dev|xyz|shop|site|online|top|info|link|ly|tv)\b/i
const odd=/[\u0000-\u0008\u000b-\u001f\u007f-\u009f\u200b\u200e\u200f\u2028-\u202e\u2060-\u2069\ufeff]/
export function wordsIn(v,at,found=[],depth=0){
 if(found.length>=20||depth>40)return found
 if(typeof v==='string'){
  if(link.test(v))found.push(at+': links are not allowed')
  if(odd.test(v))found.push(at+': has invisible or control characters')
 }else if(Array.isArray(v))v.forEach((o,i)=>wordsIn(o,at+'['+i+']',found,depth+1))
 else if(plain(v))for(const [k,o] of Object.entries(v))wordsIn(o,at+'.'+k,found,depth+1)
 return found
}
// Who is asking, and how much more they may do. Casts (casts.js) ask the same.
export async function visitor(req,db,now){
 const all=async(q,...values)=>(await db.prepare(q).bind(...values).run()).results
 const bearer=/^Bearer\s+([a-f0-9]{32})$/i.exec(req.headers.get('authorization')||'')?.[1]?.toLowerCase()
 // The owner's linked computers, the same ones that send fix requests.
 const owner=async()=>!!bearer&&(await all('SELECT 1 AS yes FROM fix_devices WHERE token=?',await hash(bearer))).length>0
 // Who is asking, only as a mark that changes every day. A home network has
 // many IPv6 addresses, so the first half stands for it.
 const address=req.headers.get('cf-connecting-ip')||'local',net=address.includes(':')?address.split(':').slice(0,4).join(':'):address
 const today=Math.floor(now/day),who=(await hash('games:'+today+':'+net)).slice(0,24)
 // Counts before it allows, so parallel requests all count.
 async function within(key,most){
  const [row]=await all('INSERT INTO public_game_marks(id,n,stamp) VALUES(?,1,?) ON CONFLICT(id) DO UPDATE SET n=n+1 WHERE n<=? RETURNING n',key,now,most)
  return !!row&&row.n<=most
 }
 return {all,bearer,owner,today,who,within}
}
let ready
export async function publicGames(req,env,schema,species,sample,now=Date.now()){
 const url=new URL(req.url),db=env.DB,origin=url.origin,method=req.method
 if(method==='OPTIONS')return new Response(null,{status:204,headers:cors})
 const [id='',act='',...rest]=url.pathname.replace(/^\/api\/games\/?/,'').replace(/\/$/,'').split('/')
 const help={guide:origin+'/games/guide.md'}
 if(rest.length)return no(404,'There is nothing at this address.',help)

 // ---- What a maker needs to know, without the database.
 if(method==='GET'&&!act){
  if(id==='examples')return reply({games:[JSON.parse(sample),...globalThis.gameList]})
  if(id==='parts'){
   const {looks,solids,icons,signals,facts,sounds,strikes,swims,display}=globalThis.gameCheck
   return reply({looks,solids,icons,signals,facts,sounds,forces:strikes,screen:display,actors:species.filter((_,t)=>!swims(t)),animals:species,limits:{characters:40000,gamesPerHour:limits.perHour,gamesPerDay:limits.perDay}})
  }
 }

 let msg={}
 if(method!=='GET'){
  if(!['POST','PUT','DELETE'].includes(method))return no(405,'Use GET, POST, PUT or DELETE.',help)
  // Browsers ask first before they send JSON across sites.
  const raw=await req.text()
  if(raw.length>limits.body)return no(413,'This is larger than '+limits.body+' characters.',help)
  if(raw){
   if(!req.headers.get('content-type')?.toLowerCase().startsWith('application/json'))return no(415,'Send JSON with the header Content-Type: application/json.',help)
   try{msg=JSON.parse(raw)}catch{return no(400,'This is not valid JSON.',help)}
   if(!plain(msg))return no(400,'Send one JSON object.',help)
  }
 }
 // A game, read and checked. Every problem comes back at once.
 function read(own){
  if(!plain(msg.game))return {problems:['game: is missing. Send {"game":{...},"author":"Your name"}']}
  const game={...msg.game,id:'p'+own},author=line(msg.author,40),about=line(msg.about,400)
  const problems=globalThis.gameCheck.check(game,species)
  if(msg.author!==undefined&&typeof msg.author!=='string'||String(msg.author||'').length>40)problems.push('author: must be text of at most 40 characters')
  if(msg.about!==undefined&&typeof msg.about!=='string'||String(msg.about||'').length>400)problems.push('about: must be text of at most 400 characters')
  if(typeof game.name==='string'&&line(game.name,30).length<3)problems.push('game.name: needs at least 3 characters')
  if(game.event!==undefined)problems.push('game.event: real events are kept at /simulations and come with the world. Leave it out to share this as a game')
  wordsIn({game,author,about},'',problems)
  return {game,author:author||'Anonymous',about,problems:problems.map(p=>p.replace(/^\./,''))}
 }
 const refused=problems=>no(400,'This game was not accepted. Fix these and send it again.',{problems,...help})
 // A trial costs no database work, so it can be asked as often as needed.
 if(method==='POST'&&!id&&msg.trial===true||method==='POST'&&id==='check'&&!act){
  const {problems}=read('trial')
  return problems.length?refused(problems):reply({fits:true})
 }

 if(!db)return no(503,'The list of games can’t be reached right now.')
 // Create the tables on first use, so a deploy needs no manual database step.
 ready??=db.batch(schema.split('--> statement-breakpoint').map(q=>db.prepare(q.trim()).bind()))
 try{await ready}catch(e){ready=undefined;throw e}
 const {all,bearer,owner,today,who,within}=await visitor(req,db,now)
 // A game may use the characters of a cast, which has to be there and seen.
 async function missing(game){
  if(game.cast===undefined)return []
  const things=await all('SELECT t.id FROM cast_things t JOIN casts c ON c.id=t.cast_id WHERE t.cast_id=? AND c.hidden=0 AND t.abstract=0 AND t.kind NOT IN (?,?,?)',game.cast,'ability','package','world')
  const worlds=game.world?.planet===undefined?[]:await all('SELECT t.id FROM cast_things t WHERE t.cast_id=? AND t.abstract=0 AND t.kind=?',game.cast,'world')
  return things.length?globalThis.gameCheck.check(game,species,new Set(things.map(t=>t.id)),new Set(worlds.map(t=>t.id))):['game.cast: there is no cast "'+game.cast+'"']
 }
 const using=(id,game)=>game.cast===undefined?null:all('INSERT INTO cast_games(game,cast_id) VALUES(?,?) ON CONFLICT(game) DO UPDATE SET cast_id=excluded.cast_id',id,game.cast)
 const show=r=>({id:r.id,name:r.name,author:r.author,about:r.about,icon:r.icon,plays:r.plays,made:new Date(r.stamp).toISOString(),changed:new Date(r.changed).toISOString(),play:origin+'/games/'+r.id,...r.hidden!==undefined&&{hidden:!!r.hidden,reports:r.reports}})
 const columns='id,stamp,changed,name,author,about,icon,plays'

 if(method==='GET'&&!id){
  const sort=url.searchParams.get('sort')==='new'?'stamp':'plays',from=Math.max(0,Math.min(1000,Math.floor(Number(url.searchParams.get('page'))||1)-1))*page
  const part=line(url.searchParams.get('q')||'',40).toLowerCase(),review=url.searchParams.has('review')
  if(review&&!await owner())return no(403,'Only the owner can see this list.')
  const rows=review?await all('SELECT '+columns+',hidden,reports FROM public_games WHERE hidden=1 OR reports>0 ORDER BY reports DESC,stamp DESC LIMIT 100'):
   await all('SELECT '+columns+' FROM public_games WHERE hidden=0'+(part?' AND instr(lower(name||\' \'||author||\' \'||about),?)>0':'')+' ORDER BY '+sort+' DESC,id LIMIT ? OFFSET ?',...part?[part]:[],page+1,from)
  return reply({games:rows.slice(0,review?100:page).map(show),more:!review&&rows.length>page,...help})
 }
 if(method==='POST'&&!id){
  const {game,author,about,problems}=read('new')
  if(problems.length)return refused(problems)
  const lost=await missing(game);if(lost.length)return refused(lost)
  if(!await within('hour:'+who+':'+Math.floor(now/hour),limits.perHour))return no(429,'That’s '+limits.perHour+' games this hour. Try again in an hour.')
  if(!await within('day:'+who,limits.perDay)||!await within('all:'+today,limits.everyone))return no(429,'No more games can be added today. Try again tomorrow.')
  if((await all('SELECT count(*) AS n FROM public_games'))[0].n>=limits.games)return no(503,'The list is full right now.')
  const key=token(),own=newId();game.id='p'+own
  const [row]=await all('INSERT INTO public_games(id,stamp,changed,name,author,about,icon,secret,data) VALUES(?,?,?,?,?,?,?,?,?) RETURNING '+columns,own,now,now,line(game.name,30),author,about||line(game.note,90),game.icon||'dash',await hash(key),JSON.stringify(game))
  await using(own,game)
  // Marks only matter for a day. Now and then the old ones go.
  if(Math.random()<.1)await all('DELETE FROM public_game_marks WHERE stamp<?',now-2*day)
  return reply({...show(row),key,keep:'Keep the key. It is shown only once, and it is needed to change or remove this game.'},201)
 }
 if(!code.test(id))return no(404,'No game has this address.',help)
 const [row]=await all('SELECT * FROM public_games WHERE id=?',id)
 if(!row)return no(404,'This game is gone.',help)

 if(method==='GET'&&!act){
  if(row.hidden&&!await owner())return no(404,'This game is hidden until it has been looked at.')
  return reply({...show({...row,hidden:undefined}),game:JSON.parse(row.data)})
 }
 if(method==='POST'&&act==='play'){
  // One a day for each player, so a counter can't be run up by reloading.
  if(row.hidden)return no(404,'This game is hidden until it has been looked at.')
  const fresh=await all('INSERT INTO public_game_marks(id,n,stamp) VALUES(?,1,?) ON CONFLICT(id) DO NOTHING RETURNING n','play:'+id+':'+who,now)
  if(fresh.length)await all('UPDATE public_games SET plays=plays+1 WHERE id=?',id)
  return reply({counted:fresh.length>0})
 }
 if(method==='POST'&&act==='report'){
  const fresh=await all('INSERT INTO public_game_marks(id,n,stamp) VALUES(?,1,?) ON CONFLICT(id) DO NOTHING RETURNING n','report:'+id+':'+who,now)
  if(fresh.length)await all('UPDATE public_games SET reports=reports+1,hidden=CASE WHEN reports+1>=? THEN 1 ELSE hidden END WHERE id=?',limits.hideAt,id)
  return reply({reported:true})
 }
 if(method==='POST'&&act==='review'){
  if(!await owner())return no(403,'Only the owner can do that.')
  if(typeof msg.hide!=='boolean')return no(400,'Send {"hide":true} or {"hide":false}.')
  // Shown again means looked at: earlier reports no longer count.
  await all('UPDATE public_games SET hidden=?,reports=CASE WHEN ? THEN reports ELSE 0 END WHERE id=?',msg.hide?1:0,msg.hide?1:0,id)
  return reply({hidden:msg.hide})
 }
 if(act||method==='POST')return no(404,'There is nothing at this address.',help)

 // ---- Changing and removing need the key of this game, or its owner.
 const mine=!!bearer&&await hash(bearer)===row.secret
 if(!mine&&!(method==='DELETE'&&await owner()))return no(403,'This needs the key you got when the game was added, as Authorization: Bearer KEY.')
 if(method==='DELETE'){
  await all('DELETE FROM public_games WHERE id=?',id)
  if(JSON.parse(row.data).cast!==undefined)await all('DELETE FROM cast_games WHERE game=?',id)
  return reply({removed:true})
 }
 if(row.hidden)return no(403,'This game is hidden until it has been looked at, so it can’t be changed.')
 const {game,author,about,problems}=read(id)
 if(problems.length)return refused(problems)
 const lost=await missing(game);if(lost.length)return refused(lost)
 if(!await within('change:'+who+':'+Math.floor(now/hour),limits.changes))return no(429,'That’s '+limits.changes+' changes this hour. Try again in an hour.')
 const [after]=await all('UPDATE public_games SET changed=?,name=?,author=?,about=?,icon=?,data=? WHERE id=? RETURNING '+columns,now,line(game.name,30),msg.author===undefined?row.author:author,msg.about===undefined?row.about:about||line(game.note,90),game.icon||'dash',JSON.stringify(game),id)
 if(game.cast!==undefined)await using(id,game)
 else if(JSON.parse(row.data).cast!==undefined)await all('DELETE FROM cast_games WHERE game=?',id)
 return reply(show(after))
}
