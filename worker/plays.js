// Who is playing, and for how long. An open game reports once a minute while
// someone is actually moving. The server does the counting from its own clock,
// so a browser can't claim more time than has passed. A signed-in player is
// listed by name. A guest gets a made-up callsign and nothing that leads back
// to them: the browser's random id is stored only as a hash. Everyone sees
// who is an AI agent. The owner's linked computers see more, from visits.js.
import {keepVisit,visitOf,visitValues} from './visits.js'
const hex=/^[a-f0-9]{32}$/,places=['solo','world','crew']
const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}})
const no=(status,error)=>reply({error},status)
// A gap longer than this was a break. Reports closer together are ignored.
const gap=90000,least=20000,nowFor=120000,guestLimit=5000,guestLife=90*86400000,visitorLimit=100
const callsigns=['Vega','Pioneer','Arc','Skylark','Apollo','Aster','Ceres','Helix','Ibis','Echo','Quest','Tern']
async function hash(text){
 const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text)))
 return Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('')
}
export const callsign=id=>callsigns[parseInt(id.slice(0,2),16)%callsigns.length]+' '+id.slice(2,4).toUpperCase()
let ready
export async function plays(req,db,schemas,now=Date.now()){
 const reading=req.method==='GET'
 if(!reading&&(req.method!=='POST'||!req.headers.get('content-type')?.startsWith('application/json')))return no(405,'Unsupported request.')
 if(req.headers.get('sec-fetch-site')==='cross-site')return no(403,'Open the game to do that.')
 let msg
 if(!reading){
  const raw=await req.text()
  if(raw.length>1500)return no(413,'Invalid request.')
  try{msg=JSON.parse(raw)}catch{}
  if(!msg||typeof msg!=='object'||!hex.test(msg.visitor)||!places.includes(msg.place)||msg.token&&!hex.test(msg.token))return no(400,'Invalid request.')
 }
 // Create the tables on first use, so a deploy needs no manual database step.
 ready??=db.batch(schemas.flatMap(s=>s.split('--> statement-breakpoint')).map(q=>db.prepare(q.trim()).bind()))
 try{await ready}catch(e){ready=undefined;throw e}
 const all=async(q,...values)=>(await db.prepare(q).bind(...values).run()).results
 if(reading){
  const list="SELECT p.id,p.first,p.seen,p.seconds,p.place,n.name,v.how,v.agent FROM plays p LEFT JOIN players n ON n.id=p.player LEFT JOIN visits v ON v.id=p.id "
  // The owner's linked computers, the same ones that send fix requests.
  const key=/^Bearer ([a-f0-9]{32})$/.exec(req.headers.get('authorization')||'')?.[1]
  const owner=!!key&&(await all('SELECT 1 AS yes FROM fix_devices WHERE token=?',await hash(key))).length>0
  const [top,recent,[sum]]=await Promise.all([
   // A guest who only looked in is counted but not ranked.
   all(list+"WHERE p.seconds>=60 ORDER BY p.seconds DESC,p.seen DESC LIMIT 10"),
   all(list+'ORDER BY p.seen DESC LIMIT 30'),
   all('SELECT count(*) AS players,coalesce(sum(seconds),0) AS seconds,min(first) AS since,coalesce(sum(seen>?1),0) AS playing,coalesce(sum(seen>?1 AND place=\'solo\'),0) AS alone FROM plays',now-nowFor)
  ])
  const show=r=>({name:r.name||callsign(r.id),guest:!r.name,seconds:r.seconds,ago:Math.max(0,Math.round((now-r.seen)/1000)),place:r.place,...r.agent&&{agent:r.agent},...r.how==='auto'&&{auto:true}})
  const visitors=owner?(await all(list.replace('v.agent','v.agent,v.helps,v.source,v.country,v.region,v.city,v.network,v.device')+'ORDER BY p.seen DESC LIMIT ?',visitorLimit)).map(r=>({...show(r),now:r.seen>now-nowFor,first:r.first,seen:r.seen,...r.how&&{how:r.how},...Object.fromEntries(['helps','source','country','region','city','network','device'].filter(k=>r[k]).map(k=>[k,r[k]]))})):null
  return reply({playing:recent.filter(r=>r.seen>now-nowFor).map(show),count:sum.playing,alone:sum.alone,top:top.map(show),recent:recent.slice(0,10).map(show),players:sum.players,seconds:sum.seconds,since:sum.since,...owner&&{owner:true,visitors}})
 }
 const guest=await hash('visitor:'+msg.visitor)
 const [me]=msg.token?await all('SELECT player FROM player_sessions WHERE token=?',await hash(msg.token)):[]
 const id=me?.player||guest
 const [row]=await all(`UPDATE plays SET seconds=seconds+CASE WHEN ?-seen<=? THEN (?-seen)/1000 ELSE 0 END,seen=?,place=? WHERE id=? AND seen<=? RETURNING id`,now,gap,now,now,msg.place,id,now-least)
 if(!row){
  if(!me&&(await all("SELECT count(*) AS n FROM plays WHERE player=''"))[0].n>=guestLimit){
   await all("DELETE FROM plays WHERE player='' AND seen<?",now-guestLife)
   await all('DELETE FROM visits WHERE id NOT IN (SELECT id FROM plays)')
   return reply({counted:false})
  }
  await all('INSERT INTO plays(id,player,first,seen,seconds,place) VALUES(?,?,?,?,0,?) ON CONFLICT(id) DO NOTHING',id,me?.player||'',now,now,msg.place)
 }
 await all(keepVisit,...visitValues(id,visitOf(req,msg)))
 // Time played as a guest moves to the name once that browser signs in.
 if(me){
  const [before]=await all('DELETE FROM plays WHERE id=? RETURNING seconds,first',guest)
  if(before){
   await all('UPDATE plays SET seconds=seconds+?,first=min(first,?) WHERE id=?',before.seconds,before.first,id)
   await all('DELETE FROM visits WHERE id=?',guest)
  }
 }
 return reply({counted:true})
}
