// Names and online saves. The game is playable without either. A name with
// no password is open to anyone, which the sign-in page says before it is
// created. Tokens and passwords are only ever stored as hashes.
const hex=/^[a-f0-9]{32}$/,digest=/^[a-f0-9]{64}$/,slots=['solo','world']
const saveLimit=1800000,playerLimit=5000,tries=8,wait=60000,sessionLife=180*86400000
const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}})
const no=(status,error)=>reply({error},status)
const token=()=>crypto.randomUUID().replaceAll('-','')
async function hash(text){
 const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text)))
 return Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('')
}
export function cleanName(value){
 if(typeof value!=='string')return ''
 const name=value.normalize('NFKC').trim().replace(/\s+/g,' ')
 return name.length<=20&&/^[\p{L}\p{N}][\p{L}\p{M}\p{N} '._-]*$/u.test(name)?name:''
}
export const labelOf=name=>name.toLowerCase()
let ready
export async function players(req,db,schema,now=Date.now()){
 if(req.method!=='POST'||!req.headers.get('content-type')?.startsWith('application/json'))return no(405,'Unsupported request.')
 if(req.headers.get('sec-fetch-site')==='cross-site')return no(403,'Open the game to sign in.')
 const raw=await req.text()
 if(raw.length>saveLimit+1000)return no(413,'This save is too large to keep online. It is still saved on this device.')
 let msg
 try{msg=JSON.parse(raw)}catch{}
 if(!msg||typeof msg!=='object')return no(400,'Invalid request.')
 // Create the tables on first use, so a deploy needs no manual database step.
 ready??=db.batch(schema.split('--> statement-breakpoint').map(q=>db.prepare(q.trim()).bind()))
 try{await ready}catch(e){ready=undefined;throw e}
 const all=async(q,...values)=>(await db.prepare(q).bind(...values).run()).results
 const {action}=msg
 if(action==='list'){
  const part=typeof msg.query==='string'?labelOf(msg.query.normalize('NFKC').trim()).slice(0,20):''
  const rows=await all("SELECT name,secret<>'' AS locked,seen FROM players WHERE substr(label,1,length(?))=? ORDER BY seen DESC LIMIT 60",part,part)
  return reply({players:rows.map(r=>({name:r.name,locked:!!r.locked,seen:r.seen}))})
 }
 if(action==='names'){
  const ids=msg.pilots
  if(!Array.isArray(ids)||!ids.length||ids.length>24||!ids.every(id=>typeof id==='string'&&hex.test(id)))return no(400,'Invalid request.')
  const rows=await all('SELECT s.pilot,p.name FROM player_sessions s JOIN players p ON p.id=s.player WHERE s.pilot IN ('+ids.map(()=>'?').join(',')+')',...ids)
  return reply({names:Object.fromEntries(rows.map(r=>[r.pilot,r.name]))})
 }
 const secret=msg.password??''
 if(secret!==''&&(typeof secret!=='string'||!digest.test(secret)))return no(400,'Invalid password.')
 if(action==='enter'){
  const name=cleanName(msg.name),label=labelOf(name)
  if(!name)return no(400,'Use 1 to 20 letters, numbers or spaces for your name.')
  let [player]=await all('SELECT * FROM players WHERE label=?',label)
  if(msg.create===true){
   if(player)return no(409,'That name is taken. Choose it from the list if it’s yours.')
   if((await all('SELECT count(*) AS n FROM players'))[0].n>=playerLimit)return no(503,'No more names are available right now.')
   const id=token(),salt=token()
   const made=await all('INSERT INTO players(id,label,name,salt,secret,seen) VALUES(?,?,?,?,?,?) ON CONFLICT(label) DO NOTHING RETURNING *',id,label,name,salt,secret?await hash(salt+secret):'',now)
   if(!made.length)return no(409,'That name is taken. Choose it from the list if it’s yours.')
   player=made[0]
  }else{
   if(!player)return no(404,'No player has that name.')
   if(player.secret){
    if(!secret)return no(401,'Enter the password for '+player.name+'.')
    // Claim an attempt before checking it, so parallel guesses all count.
    const [turn]=await all('UPDATE players SET fails=CASE WHEN until>0 THEN 1 ELSE fails+1 END,until=CASE WHEN until=0 AND fails+1>=? THEN ? ELSE 0 END WHERE id=? AND until<=? RETURNING id',tries,now+wait,player.id,now)
    if(!turn)return no(429,'Too many tries. Wait a minute and try again.')
    if(await hash(player.salt+secret)!==player.secret)return no(401,'That password doesn’t match '+player.name+'.')
   }
   await all('UPDATE players SET fails=0,until=0,seen=? WHERE id=?',now,player.id)
  }
  const key=token()
  await all('INSERT INTO player_sessions(token,player,seen) VALUES(?,?,?)',await hash(key),player.id,now)
  if(Math.random()<.05)await all('DELETE FROM player_sessions WHERE seen<?',now-sessionLife)
  const saves=await all('SELECT slot FROM player_saves WHERE player=?',player.id)
  return reply({token:key,id:player.id,name:player.name,locked:!!player.secret,saves:saves.map(r=>r.slot)})
 }
 if(typeof msg.token!=='string'||!hex.test(msg.token))return no(401,'Sign in again.')
 const session=await hash(msg.token)
 const [me]=await all('SELECT p.id,p.name,p.salt,p.secret FROM player_sessions s JOIN players p ON p.id=s.player WHERE s.token=?',session)
 if(!me)return no(401,'Sign in again.')
 if(action==='leave'){
  await all('DELETE FROM player_sessions WHERE token=?',session)
  return reply({left:true})
 }
 if(action==='pilot'){
  if(typeof msg.pilot!=='string'||!hex.test(msg.pilot))return no(400,'Invalid request.')
  // Never take over an id that another session is already flying.
  await all('UPDATE OR IGNORE player_sessions SET pilot=?,seen=? WHERE token=?',msg.pilot,now,session)
  return reply({name:me.name})
 }
 if(action==='password'){
  await db.batch([
   db.prepare('UPDATE players SET secret=?,fails=0,until=0 WHERE id=?').bind(secret?await hash(me.salt+secret):'',me.id),
   db.prepare('DELETE FROM player_sessions WHERE player=? AND token<>?').bind(me.id,session)
  ])
  return reply({locked:!!secret})
 }
 const {slot,revision=0}=msg
 if(!slots.includes(slot)||!Number.isSafeInteger(revision)||revision<0)return no(400,'Invalid request.')
 if(action==='load'){
  const [head]=await all('SELECT revision FROM player_saves WHERE player=? AND slot=?',me.id,slot)
  const about={name:me.name,locked:!!me.secret}
  if(!head)return reply({...about,revision:0})
  if(head.revision===revision)return reply({...about,revision})
  const [row]=await all('SELECT revision,data FROM player_saves WHERE player=? AND slot=?',me.id,slot)
  return reply({...about,revision:row.revision,data:row.data})
 }
 if(action==='save'){
  const {data}=msg
  if(typeof data!=='string'||!data||!/^[A-Za-z0-9+/]+={0,2}$/.test(data))return no(400,'Invalid save.')
  if(data.length>saveLimit)return no(413,'This save is too large to keep online. It is still saved on this device.')
  // A second device holding an older copy must never replace a newer one.
  const [row]=revision
   ?await all('UPDATE player_saves SET revision=revision+1,stamp=?,data=? WHERE player=? AND slot=? AND revision=? RETURNING revision',now,data,me.id,slot,revision)
   :await all('INSERT INTO player_saves(player,slot,revision,stamp,data) VALUES(?,?,1,?,?) ON CONFLICT(player,slot) DO NOTHING RETURNING revision',me.id,slot,now,data)
  if(!row)return no(409,'A newer save from another device is online. Reload the page to open it.')
  await db.batch([
   db.prepare('UPDATE players SET seen=? WHERE id=?').bind(now,me.id),
   db.prepare('UPDATE player_sessions SET seen=? WHERE token=?').bind(now,session)
  ])
  return reply({revision:row.revision})
 }
 return no(400,'Invalid request.')
}
