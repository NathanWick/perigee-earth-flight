// Characters and objects as records, at /api/casts. A cast is a set that games
// share. Whatever is sent is checked by public/cast-check.js before it reaches
// a table, the same check the game runs, so no record can miss a field or
// carry code. The rows and their indexes come from drizzle/0009_casts.sql, and
// docs/casts.md explains the format. Limits, keys and reports work as they do
// for games (public-games.js).
import '../public/effects.js'
import '../public/weighing.js'
import '../public/game-check.js'
import '../public/cast-body.js'
import '../public/cast-skills.js'
import '../public/cast-check.js'
import '../public/built-world.js'
import {everybody,standing} from './everybody.js'
import {cors,reply,no,token,plain,hash,newId,line,wordsIn,visitor} from './public-games.js'
const hour=3600000,page=24,code=/^[a-z0-9]{2,24}$/
export const limits={body:420000,casts:1000,perHour:6,perDay:20,everyone:200,changes:40,hideAt:4}
const {castCheck,castSkills,castBody}=globalThis
const row=(name,columns,n)=>'INSERT INTO '+name+'('+columns+') VALUES('+Array(n).fill('?').join()+')'
let ready
// The database for tests, which each start with an empty one.
export const forget=()=>{ready=undefined}
// Everything one cast writes, as one batch: all of it is stored or none.
function writing(db,id,cast,head){
 const {things,uses}=castCheck.rows(cast),q=(text,...v)=>db.prepare(text).bind(...v)
 return [
  ...['cast_things','cast_categories','cast_uses'].map(t=>q('DELETE FROM '+t+' WHERE cast_id=?',id)),head,
  ...things.map((t,i)=>q(row('cast_things','cast_id,id,place,kind,name,type,is_a,part_of,eco_group,hunts,abstract,data',12),id,t.id,i,t.kind,t.name,t.type,t.is,t.of,t.group,t.hunts,t.abstract,t.data)),
  ...things.flatMap(t=>t.categories.split(',').filter(Boolean).map(c=>q(row('cast_categories','category,cast_id,thing',3),c,id,t.id))),
  ...uses.map(u=>q(row('cast_uses','cast_id,whole,part',3),id,u.whole,u.part))]
}
const heading=(db,id,now,cast,author,about,built,secret)=>db.prepare('INSERT INTO casts(id,stamp,changed,name,author,about,things,built,secret) VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET changed=excluded.changed,name=excluded.name,author=excluded.author,about=excluded.about,things=excluded.things,built=excluded.built').bind(id,now,now,line(cast.name,30),author,about,cast.things.length,built,secret)
async function prepare(db,schema,own,now){
 await db.batch(schema.split('--> statement-breakpoint').map(q=>db.prepare(q.trim()).bind()))
 // Casts from the repository. The file is the original, the rows are its copy.
 for(const [id,text] of Object.entries(own)){
  const mark=await hash(text),[old]=(await db.prepare('SELECT built FROM casts WHERE id=?').bind(id).run()).results
  if(old?.built===mark)continue
  const cast=JSON.parse(text)
  await db.batch(writing(db,id,cast,heading(db,id,now,cast,'No Man’s Craft',cast.about||'',mark,'')))
 }
}
export async function casts(req,env,schema,own={},now=Date.now(),animals=[],rehearse=()=>[]){
 const url=new URL(req.url),db=env.DB,origin=url.origin,method=req.method
 if(method==='OPTIONS')return new Response(null,{status:204,headers:cors})
 const [id='',act='',...rest]=url.pathname.replace(/^\/api\/casts\/?/,'').replace(/\/$/,'').split('/')
 const help={guide:origin+'/casts/guide.md'}
 if(rest.length)return no(404,'There is nothing at this address.',help)
 if(method==='GET'&&id==='parts'&&!act)return reply({types:castCheck.roots,kinds:castCheck.kinds,screen:gameCheck.display,groups:castCheck.groups,traits:castCheck.traits,drives:castCheck.drives,effects:effects.list,packages:castCheck.packed,fixtures:castCheck.fixtures,worlds:planetMaker.dials,trees:Object.keys(planetMaker.kinds),lore:castCheck.lore,life:castCheck.life,steady:castCheck.steady,abilities:castSkills.abilities,crafts:castSkills.crafts,verbs:castSkills.verbs,near:castSkills.near,body:castBody.spec,bodyLimits:castBody.limits,limits:{...castCheck.limits,castsPerHour:limits.perHour,castsPerDay:limits.perDay}})
 if(method==='GET'&&id==='examples'&&!act)return reply({casts:Object.values(own).map(t=>JSON.parse(t))})
 let msg={}
 if(method!=='GET'){
  if(!['POST','PUT','DELETE'].includes(method))return no(405,'Use GET, POST, PUT or DELETE.',help)
  const raw=await req.text()
  if(raw.length>limits.body)return no(413,'This is larger than '+limits.body+' characters.',help)
  if(raw){
   if(!req.headers.get('content-type')?.toLowerCase().startsWith('application/json'))return no(415,'Send JSON with the header Content-Type: application/json.',help)
   try{msg=JSON.parse(raw)}catch{return no(400,'This is not valid JSON.',help)}
   if(!plain(msg))return no(400,'Send one JSON object.',help)
  }
 }
 function read(){
  if(!plain(msg.cast))return {problems:['cast: is missing. Send {"cast":{...},"author":"Your name"}']}
  const {id:_,...cast}=msg.cast,problems=castCheck.check(cast)
  if(!problems.length)problems.push(...castCheck.missing(cast))
  // A change must name one of the game's own animals, spelled as they are.
  if(!problems.length)for(const [i,t] of cast.things.entries())if(t.kind==='change'&&t.wild&&!animals.includes(t.wild))problems.push('cast.things['+i+'].wild: there is no animal "'+t.wild+'". See /api/casts/mammals, birds, sealife, reptiles and insects')
  if(!problems.length&&cast.things.some(t=>t.kind==='change'&&t.wild))problems.push(...rehearse(cast.things.filter(t=>t.kind==='change'&&t.wild)))
  if(msg.author!==undefined&&(typeof msg.author!=='string'||msg.author.length>40))problems.push('author: must be text of at most 40 characters')
  wordsIn({cast,author:msg.author},'',problems)
  return {cast,author:line(msg.author,40)||'Anonymous',about:line(cast.about,400),problems:problems.map(p=>p.replace(/^\./,''))}
 }
 const refused=problems=>no(400,'This cast was not accepted. Fix these and send it again.',{problems,...help})
 // A trial costs no database work.
 if(method==='POST'&&id==='check'&&!act){const {problems}=read();return problems.length?refused(problems):reply({fits:true})}

 if(!db)return no(503,'The characters can’t be reached right now.')
 const set=async()=>{ready??=prepare(db,schema,own,now);try{await ready}catch(e){ready=undefined;throw e}}
 if(method==='GET'&&id==='everybody'&&!act)return standing(db,set,now)
 await set()
 const {all,bearer,owner,today,who,within}=await visitor(req,db,now)
 if(id==='everybody')return everybody({req,env,act,read,refused,now,all,who,within})
 const show=r=>({id:r.id,name:r.name,author:r.author,about:r.about,things:r.things,made:new Date(r.stamp).toISOString(),changed:new Date(r.changed).toISOString(),ours:!!r.built,meet:origin+'/?cast='+r.id})
 const columns='id,stamp,changed,name,author,about,things,built'
 const from=Math.max(0,Math.min(1000,Math.floor(Number(url.searchParams.get('page'))||1)-1))*page

 if(method==='GET'&&!id){
  if(url.searchParams.has('review')){
   if(!await owner())return no(403,'Only the owner can see this list.')
   return reply({casts:(await all('SELECT '+columns+',hidden,reports FROM casts WHERE hidden=1 OR reports>0 ORDER BY reports DESC,stamp DESC LIMIT 100')).map(r=>({...show(r),hidden:!!r.hidden,reports:r.reports}))})
  }
  const rows=await all('SELECT '+columns+' FROM casts WHERE hidden=0 ORDER BY stamp DESC,id LIMIT ? OFFSET ?',page+1,from)
  return reply({casts:rows.slice(0,page).map(show),more:rows.length>page,...help})
 }
 // Look things up across every cast: by type, category, group or kind.
 if(method==='GET'&&id==='things'&&!act){
  const by={type:'t.type=?',group:'t.eco_group=?',kind:'t.kind=?',category:'g.category=?'}
  const asked=Object.keys(by).filter(k=>url.searchParams.get(k))
  if(!asked.length)return no(400,'Say which: type, category, group or kind.',help)
  const join=asked.includes('category')?'cast_categories g JOIN cast_things t ON t.cast_id=g.cast_id AND t.id=g.thing':'cast_things t'
  const rows=await all('SELECT t.cast_id,t.id,t.name,t.kind,t.type,t.is_a,t.part_of,t.eco_group,t.abstract FROM '+join+' JOIN casts c ON c.id=t.cast_id WHERE c.hidden=0 AND '+asked.map(k=>by[k]).join(' AND ')+' ORDER BY t.cast_id,t.place LIMIT ? OFFSET ?',...asked.map(k=>line(url.searchParams.get(k),40)),page+1,from)
  return reply({things:rows.slice(0,page).map(r=>({cast:r.cast_id,id:r.id,name:r.name,kind:r.kind,type:r.type,is:r.is_a,of:r.part_of,group:r.eco_group,abstract:!!r.abstract})),more:rows.length>page})
 }
 if(method==='POST'&&!id){
  const {cast,author,about,problems}=read()
  if(problems.length)return refused(problems)
  if(!await within('cast:hour:'+who+':'+Math.floor(now/hour),limits.perHour))return no(429,'That’s '+limits.perHour+' casts this hour. Try again in an hour.')
  if(!await within('cast:day:'+who,limits.perDay)||!await within('cast:all:'+today,limits.everyone))return no(429,'No more casts can be added today. Try again tomorrow.')
  if((await all('SELECT count(*) AS n FROM casts'))[0].n>=limits.casts)return no(503,'The list is full right now.')
  const key=token(),mine=newId()
  await db.batch(writing(db,mine,cast,heading(db,mine,now,cast,author,about,'',await hash(key))))
  const [made]=await all('SELECT '+columns+' FROM casts WHERE id=?',mine)
  return reply({...show(made),key,keep:'Keep the key. It is shown only once, and it is needed to change or remove this cast.'},201)
 }
 const [found]=code.test(id)?await all('SELECT * FROM casts WHERE id=?',id):[]
 if(!found)return no(404,'No cast has this address.',help)
 if(method==='GET'&&!act){
  if(found.hidden&&!await owner())return no(404,'This cast is hidden until it has been looked at.')
  const things=await all('SELECT data FROM cast_things WHERE cast_id=? ORDER BY place',id),games=await all('SELECT game FROM cast_games WHERE cast_id=? LIMIT 100',id)
  return reply({...show(found),games:games.map(g=>g.game),cast:{name:found.name,about:found.about,things:things.map(t=>JSON.parse(t.data))}})
 }
 if(method==='POST'&&act==='report'){
  const fresh=await all('INSERT INTO public_game_marks(id,n,stamp) VALUES(?,1,?) ON CONFLICT(id) DO NOTHING RETURNING n','cast:report:'+id+':'+who,now)
  // What ships with the game was looked at before it shipped.
  if(fresh.length&&!found.built)await all('UPDATE casts SET reports=reports+1,hidden=CASE WHEN reports+1>=? THEN 1 ELSE hidden END WHERE id=?',limits.hideAt,id)
  return reply({reported:true})
 }
 if(method==='POST'&&act==='review'){
  if(!await owner())return no(403,'Only the owner can do that.')
  if(typeof msg.hide!=='boolean')return no(400,'Send {"hide":true} or {"hide":false}.')
  await all('UPDATE casts SET hidden=?,reports=CASE WHEN ? THEN reports ELSE 0 END WHERE id=?',msg.hide?1:0,msg.hide?1:0,id)
  return reply({hidden:msg.hide})
 }
 if(act||method==='POST')return no(404,'There is nothing at this address.',help)
 if(found.built)return no(403,'This cast comes with the game. Change its file in public/casts instead.')
 const mine=!!bearer&&await hash(bearer)===found.secret
 if(!mine&&!(method==='DELETE'&&await owner()))return no(403,'This needs the key you got when the cast was added, as Authorization: Bearer KEY.')
 if(method==='DELETE'){
  await db.batch([...['cast_things','cast_categories','cast_uses'].map(t=>db.prepare('DELETE FROM '+t+' WHERE cast_id=?').bind(id)),db.prepare('DELETE FROM casts WHERE id=?').bind(id)])
  return reply({removed:true})
 }
 if(found.hidden)return no(403,'This cast is hidden until it has been looked at, so it can’t be changed.')
 const {cast,author,about,problems}=read()
 if(problems.length)return refused(problems)
 if(!await within('cast:change:'+who+':'+Math.floor(now/hour),limits.changes))return no(429,'That’s '+limits.changes+' changes this hour. Try again in an hour.')
 await db.batch(writing(db,id,cast,heading(db,id,now,cast,msg.author===undefined?found.author:author,about,'',found.secret)))
 return reply(show((await all('SELECT '+columns+' FROM casts WHERE id=?',id))[0]))
}
