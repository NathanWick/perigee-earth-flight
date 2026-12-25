// Shared builds: a house as data under a short address, and the public list.
// Whoever shares one keeps a random key on their device, stored here only as
// a hash, and can take it down again. Everything has a ceiling, so the table
// can never outgrow the plan: 2000 builds of 60 KB are 120 MB at the most.
import '../public/build-check.js'
const hex=/^[a-f0-9]{32}$/,address=/^[a-f0-9]{12}$/,link=/https?:|www\.|\b[\w-]{2,}\.(com|net|org|io|gg|ru|cn|co|me|app|dev|xyz|shop|site|online|top|info|link|ly|tv)\b/i
const most={all:2000,mine:40,person:30,day:200,page:60,flags:4},day=86400000
const {check,title,most:size}=globalThis.buildCheck
const reply=(data,status=200,cache='no-store')=>Response.json(data,{status,headers:{'Cache-Control':cache}})
const no=(status,error)=>reply({error},status)
async function hash(text){
 const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text)))
 return Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('')
}
const row=r=>({id:r.id,name:r.name,author:r.author||'',pieces:r.pieces,size:JSON.parse(r.size),made:new Date(r.stamp).toISOString()})
const listing='SELECT b.id,b.name,b.pieces,b.size,b.stamp,b.listed,n.name AS author FROM builds b LEFT JOIN players n ON n.id=b.player '
// Addresses, as at /api/games:
//  GET    /api/builds            the public list, newest first (?before=made)
//  POST   /api/builds            share {name, listed, data, pieces, size}
//  GET    /api/builds/mine       what this key or this player shared
//  GET    /api/builds/ID         one build with its data
//  DELETE /api/builds/ID         take it down
//  POST   /api/builds/ID/report  say that it is unsuitable
// The key goes along as Authorization: Bearer KEY, a signed-in player's token
// as X-Player.
let ready
export async function builds(req,db,schemas,now=Date.now()){
 const url=new URL(req.url),method=req.method,[id='',act='',...rest]=url.pathname.replace(/^\/api\/builds\/?/,'').split('/')
 if(!['GET','POST','DELETE'].includes(method))return no(405,'Use GET, POST or DELETE.')
 if(method!=='GET'&&req.headers.get('sec-fetch-site')==='cross-site')return no(403,'Open the game to do that.')
 if(rest.length||id&&id!=='mine'&&!address.test(id)||act&&act!=='report')return no(404,'There is no such build.')
 let msg={}
 if(method==='POST'){
  if(!req.headers.get('content-type')?.startsWith('application/json'))return no(415,'Send JSON.')
  const raw=await req.text()
  if(raw.length>size.size+1000)return no(413,'This build is too large to share.')
  try{msg=JSON.parse(raw)}catch{return no(400,'This is not valid JSON.')}
  if(!msg||typeof msg!=='object')return no(400,'Send one JSON object.')
 }
 const bearer=/^Bearer ([a-f0-9]{32})$/.exec(req.headers.get('authorization')||'')?.[1],player=req.headers.get('x-player')||''
 if(player&&!hex.test(player))return no(400,'Invalid request.')
 // Create the tables on first use, so a deploy needs no manual database step.
 ready??=db.batch(schemas.flatMap(s=>s.split('--> statement-breakpoint')).map(q=>db.prepare(q.trim()).bind()))
 try{await ready}catch(e){ready=undefined;throw e}
 const all=async(q,...values)=>(await db.prepare(q).bind(...values).run()).results
 // The owner's linked computers, the same ones that send fix requests.
 const host=async()=>!!bearer&&(await all('SELECT 1 AS yes FROM fix_devices WHERE token=?',await hash(bearer))).length>0
 if(method==='GET'&&!id){
  const before=Date.parse(url.searchParams.get('before'))||now+1,every=await host()
  const rows=await all(listing+'WHERE b.listed'+(every?'<>0':'=1')+' AND b.stamp<? ORDER BY b.stamp DESC LIMIT ?',before,most.page)
  return reply({builds:rows.map(r=>({...row(r),...r.listed===2&&{hidden:true}})),more:rows.length===most.page,...every&&{owner:true}})
 }
 if(method==='GET'&&id!=='mine'){
  const [r]=await all(listing.replace('b.stamp,','b.stamp,b.data,')+'WHERE b.id=?',id)
  return r&&!act?reply({...row(r),data:JSON.parse(r.data)},200,'public, max-age=300'):no(404,'This build has been taken down.')
 }
 // Who is asking, only as a mark that changes every day. A home network has
 // many IPv6 addresses, so the first half stands for it.
 const from=req.headers.get('cf-connecting-ip')||'local',net=from.includes(':')?from.split(':').slice(0,4).join(':'):from
 const who=(await hash('builds:'+Math.floor(now/day)+':'+net)).slice(0,24)
 // Four reports take a build off the public list, one a day from each
 // address. Its link still works for the people it was sent to. 2 marks one
 // that stays off.
 if(act){
  if(method!=='POST')return no(404,'There is no such build.')
  const [r]=await all('SELECT reports,listed FROM builds WHERE id=?',id)
  if(!r)return no(404,'This build has been taken down.')
  const by=[...new Set([...JSON.parse(r.reports),who])].slice(0,most.flags)
  await all('UPDATE builds SET reports=?,listed=? WHERE id=?',JSON.stringify(by),by.length>=most.flags&&r.listed?2:r.listed,id)
  return reply({reported:true})
 }
 if(!bearer)return no(401,'This needs a key, as Authorization: Bearer KEY.')
 const owner=await hash('build:'+bearer),[me]=player?await all('SELECT player FROM player_sessions WHERE token=?',await hash(player)):[]
 if(method==='GET'){
  const rows=await all(listing+"WHERE b.owner=? OR b.player<>'' AND b.player=? ORDER BY b.stamp DESC LIMIT ?",owner,me?.player||'',most.mine)
  return reply({builds:rows.map(r=>({...row(r),listed:r.listed===1}))})
 }
 if(method==='DELETE'){
  const gone=await all("DELETE FROM builds WHERE id=? AND (owner=? OR player<>'' AND player=? OR ?) RETURNING id",id,owner,me?.player||'',+await host())
  return gone.length?reply({removed:true}):no(403,'Only its maker can take this build down.')
 }
 if(id)return no(404,'There is no such build.')
 const name=title(msg.name)||'A build',wrong=check(msg.data)
 if(wrong)return no(400,wrong)
 if(link.test(name))return no(400,'A name can’t hold a link.')
 const data=JSON.stringify(msg.data),box=msg.size
 if(data.length>size.size)return no(413,'This build is too large to share.')
 if(!Number.isInteger(msg.pieces)||msg.pieces<1||msg.pieces>size.pieces||!Array.isArray(box)||box.length!==3||box.some(v=>!Number.isFinite(v)||v<0||v>200))return no(400,'Invalid request.')
 // The same build again keeps its link.
 const [old]=await all('SELECT id FROM builds WHERE owner=? AND data=?',owner,data)
 if(old){
  await all('UPDATE builds SET name=?,listed=CASE WHEN listed=2 THEN 2 ELSE ? END WHERE id=?',name,msg.listed===false?0:1,old.id)
  return reply({id:old.id,name})
 }
 const [n]=await all('SELECT count(*) AS n,coalesce(sum(owner=?),0) AS mine,coalesce(sum(mark=?),0) AS person,coalesce(sum(stamp>?),0) AS day FROM builds',owner,who,now-day)
 if(n.mine>=most.mine)return no(409,'You have shared '+most.mine+' builds. Take one down to share another.')
 if(n.person>=most.person)return no(429,'That’s '+most.person+' builds today. Try again tomorrow.')
 if(n.n>=most.all||n.day>=most.day)return no(503,'No more builds can be shared right now. Try again tomorrow.')
 const made=crypto.randomUUID().replaceAll('-','').slice(0,12)
 await all('INSERT INTO builds(id,owner,player,mark,stamp,listed,name,pieces,size,data) VALUES(?,?,?,?,?,?,?,?,?,?)',made,owner,me?.player||'',who,now,msg.listed===false?0:1,name,msg.pieces,JSON.stringify(box.map(v=>Math.round(v*10)/10)),data)
 return reply({id:made,name},201)
}
