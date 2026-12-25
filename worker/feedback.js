// Feedback from players, sent from the screen the owner uses for fix requests.
// It is kept for the owner to read and goes nowhere else: no note from a
// player starts any work. Only the owner's linked computers, the ones in
// fix_devices, can read or delete it. Everything has a ceiling, so strangers
// can't fill the database: 2000 notes of 14 KB and 300 pictures of 500 KB.
import {callsign} from './plays.js'
const hex=/^[a-f0-9]{32}$/,day=86400000
const most={text:4000,detail:10000,picture:500000,pictures:300,all:2000,day:200,person:15,page:50},pictureLife=60*day
const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}})
const no=(status,error)=>reply({error},status)
const clean=(v,limit)=>typeof v==='string'?v.replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g,' ').trim().slice(0,limit):''
async function hash(text){
 const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text)))
 return Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('')
}
// Actions. For everyone: send {note, text, detail, picture, visitor, player}.
// For the owner, with the token of a linked computer: list {before}, picture
// {note} and drop {note}.
let ready
export async function feedback(req,db,schemas,now=Date.now()){
 if(req.method!=='POST'||!req.headers.get('content-type')?.startsWith('application/json'))return no(405,'Unsupported request.')
 if(req.headers.get('sec-fetch-site')==='cross-site')return no(403,'Open the game to send feedback.')
 const raw=await req.text()
 if(raw.length>most.picture+most.detail+4*most.text+2000)return no(413,'That is too large to send.')
 let msg
 try{msg=JSON.parse(raw)}catch{}
 if(!msg||typeof msg!=='object')return no(400,'Invalid request.')
 // Create the tables on first use, so a deploy needs no manual database step.
 ready??=db.batch(schemas.flatMap(s=>s.split('--> statement-breakpoint')).map(q=>db.prepare(q.trim()).bind()))
 try{await ready}catch(e){ready=undefined;throw e}
 const all=async(q,...values)=>(await db.prepare(q).bind(...values).run()).results
 const {action,note}=msg

 if(action==='send'){
  const text=clean(msg.text,most.text),picture=msg.picture??'',player=msg.player||'',visitor=msg.visitor||''
  if(!hex.test(note||'')||player&&!hex.test(player)||visitor&&!hex.test(visitor))return no(400,'Invalid request.')
  if(!text)return no(400,'Say or type your feedback first.')
  const detail=JSON.stringify(msg.detail&&typeof msg.detail==='object'&&!Array.isArray(msg.detail)?msg.detail:{})
  if(detail.length>most.detail)return no(400,'Invalid request.')
  if(typeof picture!=='string'||picture.length>most.picture||!/^[A-Za-z0-9+/]*={0,2}$/.test(picture))return no(400,'Invalid picture.')
  // A retry after a lost response carries the same note id.
  if((await all('SELECT seq FROM feedback WHERE note=?',note)).length)return reply({kept:true})
  // Who is sending, only as a mark that changes every day, as in builds.js.
  const from=req.headers.get('cf-connecting-ip')||'local',net=from.includes(':')?from.split(':').slice(0,4).join(':'):from
  const mark=(await hash('feedback:'+Math.floor(now/day)+':'+net)).slice(0,24)
  const [n]=await all('SELECT count(*) AS n,coalesce(sum(mark=?),0) AS person,coalesce(sum(stamp>?),0) AS day FROM feedback',mark,now-day)
  if(n.person>=most.person)return no(429,'Thanks, that’s a lot of feedback for one day. Send more tomorrow.')
  if(n.n>=most.all||n.day>=most.day)return no(503,'No more feedback can be taken right now. Try again tomorrow.')
  const [me]=player?await all('SELECT player FROM player_sessions WHERE token=?',await hash(player)):[]
  // The same callsign that this guest has in the player lists.
  const guest=visitor?callsign(await hash('visitor:'+visitor)):'A guest'
  await db.batch([
   db.prepare('INSERT OR IGNORE INTO feedback(note,stamp,mark,player,guest,text,detail) VALUES(?,?,?,?,?,?,?)').bind(note,now,mark,me?.player||'',guest,text,detail),
   ...picture?[db.prepare('INSERT OR IGNORE INTO feedback_pictures(note,stamp,data) VALUES(?,?,?)').bind(note,now,picture)]:[],
   db.prepare('DELETE FROM feedback_pictures WHERE stamp<? OR note IN (SELECT note FROM feedback_pictures ORDER BY stamp DESC LIMIT -1 OFFSET ?)').bind(now-pictureLife,most.pictures)
  ])
  return reply({kept:true})
 }

 if(typeof msg.token!=='string'||!hex.test(msg.token)||!(await all('SELECT 1 AS yes FROM fix_devices WHERE token=?',await hash(msg.token))).length)return no(401,'Only the owner can read feedback.')
 if(action==='list'){
  const before=Number.isSafeInteger(msg.before)?msg.before:Number.MAX_SAFE_INTEGER
  const rows=await all('SELECT f.seq,f.note,f.stamp,f.text,f.detail,f.guest,n.name,p.note IS NOT NULL AS picture FROM feedback f LEFT JOIN players n ON n.id=f.player LEFT JOIN feedback_pictures p ON p.note=f.note WHERE f.seq<? ORDER BY f.seq DESC LIMIT ?',before,most.page)
  const [{n}]=await all('SELECT count(*) AS n FROM feedback')
  return reply({count:n,more:rows.length===most.page,feedback:rows.map(r=>({seq:r.seq,note:r.note,stamp:r.stamp,from:r.name||r.guest,guest:!r.name,text:r.text,detail:JSON.parse(r.detail),picture:!!r.picture}))})
 }
 if(!hex.test(note||''))return no(400,'Invalid request.')
 if(action==='picture'){
  const [row]=await all('SELECT data FROM feedback_pictures WHERE note=?',note)
  return row?reply({data:row.data}):no(404,'This feedback has no picture.')
 }
 if(action==='drop'){
  await db.batch([db.prepare('DELETE FROM feedback WHERE note=?').bind(note),db.prepare('DELETE FROM feedback_pictures WHERE note=?').bind(note)])
  return reply({dropped:true})
 }
 return no(400,'Invalid request.')
}
