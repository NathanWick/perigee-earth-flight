// Fix requests the owner sends from inside the game. A computer is linked once
// with FIX_PASSWORD, then every note goes straight to the owner's Claude
// project. Both secrets live in Cloudflare. Without them the feature is off.
// An answer can bring a game, as data, for the owner's linked computers.
import '../public/effects.js'
import '../public/weighing.js'
import '../public/game-check.js'
const hex=/^[a-f0-9]{32}$/,states=['working','question','live','closed']
const pictureLimit=1200000,textLimit=6000,tries=10,wait=15*60000,mostGames=40,linkLife=365*86400000,pictureLife=60*86400000,hourly=25
const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}})
const no=(status,error)=>reply({error},status)
const token=()=>crypto.randomUUID().replaceAll('-','')
const show=bytes=>Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('')
const encode=text=>new TextEncoder().encode(text)
const hash=async text=>show(await crypto.subtle.digest('SHA-256',encode(text)))
// Each request has its own key, so whoever works on it can read and answer
// that request and nothing else. It is derived, never stored.
async function keyFor(env,ask){
 const key=await crypto.subtle.importKey('raw',encode(env.CLAUDE_FIRE_TOKEN),{name:'HMAC',hash:'SHA-256'},false,['sign'])
 return show(await crypto.subtle.sign('HMAC',key,encode('fix:'+ask))).slice(0,32)
}
const same=(a,b)=>{let d=a.length^b.length;for(let i=0;i<a.length;i++)d|=a.charCodeAt(i)^b.charCodeAt(i%b.length);return !d}
// The controller keyboard only has capitals, so letter case is ignored.
const plain=v=>typeof v==='string'?v.normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase():''
const clean=(v,limit)=>typeof v==='string'?v.replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g,' ').trim().slice(0,limit):''
let ready
export async function fixes(req,env,schema,now=Date.now(),species=[]){
 const db=env.DB,url=new URL(req.url),reading=req.method==='GET'
 if(!reading&&(req.method!=='POST'||!req.headers.get('content-type')?.startsWith('application/json')))return no(405,'Unsupported request.')
 if(req.headers.get('sec-fetch-site')==='cross-site')return no(403,'Open the game to send a request.')
 const password=plain(env.FIX_PASSWORD)
 if(!env.CLAUDE_FIRE_TOKEN||!env.CLAUDE_FIRE_URL||password.length<12)return no(503,'Fix requests aren’t set up on the server yet.')
 let msg
 if(reading)msg={action:url.searchParams.has('picture')?'picture':'read',id:url.searchParams.get('id'),key:url.searchParams.get('key')}
 else{
  const raw=await req.text()
  if(raw.length>pictureLimit+40000)return no(413,'That request is too large.')
  try{msg=JSON.parse(raw)}catch{}
 }
 if(!msg||typeof msg!=='object')return no(400,'Invalid request.')
 // Create the tables on first use, so a deploy needs no manual database step.
 ready??=db.batch(schema.split('--> statement-breakpoint').map(q=>db.prepare(q.trim()).bind()))
 try{await ready}catch(e){ready=undefined;throw e}
 const all=async(q,...values)=>(await db.prepare(q).bind(...values).run()).results
 const {action}=msg

 if(action==='read'||action==='picture'||action==='answer'){
  if(!hex.test(msg.id||'')||!hex.test(msg.key||'')||!same(msg.key,await keyFor(env,msg.id)))return no(403,'This link doesn’t open a request.')
  const [ask]=await all('SELECT * FROM fix_asks WHERE id=?',msg.id)
  if(!ask)return no(404,'That request is gone.')
  if(action==='picture'){
   const [row]=await all('SELECT data FROM fix_pictures WHERE ask=?',ask.id)
   if(!row)return no(404,'This request has no picture.')
   return new Response(Uint8Array.from(atob(row.data),c=>c.charCodeAt(0)),{headers:{'content-type':'image/jpeg','cache-control':'no-store','x-content-type-options':'nosniff'}})
  }
  if(action==='answer'){
   const text=clean(msg.text,500)
   if(!states.includes(msg.state)||!text)return no(400,'An answer needs a state ('+states.join(', ')+') and a short text.')
   const rows=[]
   if(msg.game!==undefined){
    // Every problem goes back at once, so the writer can fix them together.
    const problems=globalThis.gameCheck.check(msg.game,species)
    if(problems.length)return reply({error:'This game was not accepted, and the answer was not posted.',problems},400)
    if(msg.trial===true)return reply({fits:true})
    rows.push(db.prepare('INSERT INTO made_games(ask,stamp,data) VALUES(?,?,?) ON CONFLICT(ask) DO UPDATE SET stamp=excluded.stamp,data=excluded.data').bind(ask.id,now,JSON.stringify(msg.game)))
   }
   await db.batch([
    ...rows,
    db.prepare('UPDATE fix_asks SET state=? WHERE id=?').bind(msg.state,ask.id),
    db.prepare('INSERT INTO fix_notes(token,ask,author,text,stamp,sent) VALUES(?,?,1,?,?,1)').bind(token(),ask.id,text,now)
   ])
   return reply({answered:true})
  }
  const notes=await all('SELECT seq,author,text,stamp FROM fix_notes WHERE ask=? ORDER BY seq',ask.id)
  const [picture]=await all('SELECT 1 AS yes FROM fix_pictures WHERE ask=?',ask.id)
  const [made]=await all('SELECT data FROM made_games WHERE ask=?',ask.id)
  return reply({id:ask.id,state:ask.state,...made&&{game:JSON.parse(made.data)},sent:new Date(ask.stamp).toISOString(),detail:JSON.parse(ask.detail),
   picture:picture?url.origin+'/api/fix?id='+ask.id+'&key='+msg.key+'&picture':null,
   notes:notes.map(n=>({number:n.seq,from:n.author?'Claude':'Nathan',at:new Date(n.stamp).toISOString(),text:n.text}))})
 }

 if(action==='link'){
  // Count the attempt before checking it, so parallel guesses all count.
  await all('INSERT INTO fix_gate(id) VALUES(1) ON CONFLICT(id) DO NOTHING')
  const [turn]=await all('UPDATE fix_gate SET fails=CASE WHEN until>0 THEN 1 ELSE fails+1 END,until=CASE WHEN until=0 AND fails+1>=? THEN ? ELSE 0 END WHERE id=1 AND until<=? RETURNING id',tries,now+wait,now)
  if(!turn)return no(429,'Too many tries. Wait 15 minutes and try again.')
  if(!same(await hash(plain(msg.password)),await hash(password)))return no(401,'That isn’t the fix request password.')
  const made=token()
  await db.batch([
   db.prepare('UPDATE fix_gate SET fails=0,until=0 WHERE id=1').bind(),
   db.prepare('INSERT INTO fix_devices(token,seen) VALUES(?,?)').bind(await hash(made),now),
   db.prepare('DELETE FROM fix_devices WHERE seen<?').bind(now-linkLife)
  ])
  return reply({token:made})
 }

 if(typeof msg.token!=='string'||!hex.test(msg.token))return no(401,'Link this computer again.')
 const device=await hash(msg.token)
 const [known]=await all('SELECT seen FROM fix_devices WHERE token=?',device)
 if(!known)return no(401,'Link this computer again.')
 if(now-known.seen>86400000)await all('UPDATE fix_devices SET seen=? WHERE token=?',now,device)
 if(action==='unlink'){
  await all('DELETE FROM fix_devices WHERE token=?',device)
  return reply({unlinked:true})
 }

 if(action==='games')return reply({games:(await all('SELECT ask,stamp,data FROM made_games ORDER BY stamp DESC LIMIT ?',mostGames)).map(g=>({ask:g.ask,stamp:g.stamp,game:JSON.parse(g.data)}))})
 if(action==='drop'){
  if(!hex.test(msg.ask||''))return no(400,'Invalid request.')
  await all('DELETE FROM made_games WHERE ask=?',msg.ask)
  return reply({dropped:true})
 }

 async function deliver(note){
  // Claim the note first, so two open tabs cannot both deliver it.
  const [mine]=await all('UPDATE fix_notes SET tried=? WHERE seq=? AND sent=0 AND tried<? RETURNING seq',now,note.seq,now-60000)
  if(!mine)return false
  const [ask]=await all('SELECT detail FROM fix_asks WHERE id=?',note.ask)
  const detail=JSON.parse(ask.detail),link=url.origin+'/api/fix?id='+note.ask+'&key='+await keyFor(env,note.ask)
  const text=['Note '+note.seq+(note.first?', a new request':', a reply on an earlier request')+'. Nathan wrote:',note.text,'',
   'Place: '+(detail.place||'unknown')+'. Build: '+(detail.build||'unknown')+'.','Details: '+link].join('\n')
  try{
   const res=await fetch(env.CLAUDE_FIRE_URL,{method:'POST',signal:AbortSignal.timeout(12000),
    headers:{'authorization':'Bearer '+env.CLAUDE_FIRE_TOKEN,'anthropic-version':'2023-06-01','content-type':'application/json'},body:JSON.stringify({text})})
   if(!res.ok){console.error('Fix request not delivered',res.status);return false}
  }catch(e){console.error('Fix request not delivered',e?.name);return false}
  await all('UPDATE fix_notes SET sent=1 WHERE seq=?',note.seq)
  return true
 }

 if(action==='send'){
  const text=clean(msg.text,textLimit),{note,ask}=msg
  if(!hex.test(note||'')||ask!==undefined&&!hex.test(ask||''))return no(400,'Invalid request.')
  if(!text)return no(400,'Say or type what you want changed first.')
  const [recent]=await all('SELECT count(*) AS n FROM fix_notes WHERE author=0 AND stamp>?',now-3600000)
  if(recent.n>=hourly)return no(429,'That’s '+hourly+' notes this hour. Wait a little before sending more.')
  const id=ask||note
  if(ask){
   if(!(await all('SELECT id FROM fix_asks WHERE id=?',ask)).length)return no(404,'That request is gone. Send a new one.')
  }else{
   const detail=JSON.stringify(msg.detail&&typeof msg.detail==='object'&&!Array.isArray(msg.detail)?msg.detail:{})
   if(detail.length>12000)return no(400,'Invalid request.')
   const picture=msg.picture??''
   if(typeof picture!=='string'||picture.length>pictureLimit||!/^[A-Za-z0-9+/]*={0,2}$/.test(picture))return no(400,'Invalid picture.')
   const rows=[db.prepare("INSERT OR IGNORE INTO fix_asks(id,stamp,state,detail) VALUES(?,?,'sent',?)").bind(id,now,detail)]
   if(picture)rows.push(db.prepare('INSERT OR IGNORE INTO fix_pictures(ask,stamp,data) VALUES(?,?,?)').bind(id,now,picture))
   await db.batch(rows)
  }
  // A retry after a lost response carries the same note id.
  await db.batch([
   db.prepare('INSERT OR IGNORE INTO fix_notes(token,ask,author,text,stamp) VALUES(?,?,0,?,?)').bind(note,id,text,now),
   db.prepare("UPDATE fix_asks SET state='sent' WHERE id=?").bind(id),
   db.prepare('DELETE FROM fix_pictures WHERE stamp<?').bind(now-pictureLife)
  ])
  const [row]=await all('SELECT seq,ask,text,sent FROM fix_notes WHERE token=?',note)
  return reply({ask:id,delivered:!!row.sent||await deliver({...row,first:!ask})})
 }
 if(action==='list'){
  const late=await all('SELECT seq,ask,text FROM fix_notes WHERE author=0 AND sent=0 AND tried<? ORDER BY seq LIMIT 3',now-60000)
  for(const row of late){
   const [first]=await all('SELECT min(seq) AS seq FROM fix_notes WHERE ask=?',row.ask)
   if(!await deliver({...row,first:first.seq===row.seq}))break
  }
  const asks=await all('SELECT id,stamp,state FROM fix_asks ORDER BY stamp DESC LIMIT 12')
  const notes=asks.length?await all('SELECT seq,ask,author,text,stamp,sent FROM fix_notes WHERE ask IN ('+asks.map(()=>'?').join(',')+') ORDER BY seq',...asks.map(a=>a.id)):[]
  // Changes whenever a game comes, changes or goes.
  const [mark]=await all('SELECT count(*) AS n,max(stamp) AS stamp FROM made_games')
  return reply({games:mark.n?mark.stamp+mark.n:0,asks:asks.map(a=>({...a,notes:notes.filter(n=>n.ask===a.id).map(n=>({seq:n.seq,claude:!!n.author,text:n.text,stamp:n.stamp,sent:!!n.sent}))}))})
 }
 return no(400,'Invalid request.')
}
