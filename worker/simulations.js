// Simulations of real events, at /simulations and /api/simulations. One is a
// game record (docs/games.md) that names a real `event`. Each file in
// public/simulations is written into the tables of drizzle/0010_simulations.sql
// when it changes: the whole record once, and its characters, moments, roles
// and facts as rows of their own, so they can be found by kind and name.
// The files stay the original. Nobody can change a simulation from outside.
import '../public/effects.js'
import '../public/weighing.js'
import '../public/game-check.js'
import {cors,reply,no,hash} from './public-games.js'
const code=/^[a-z0-9]{8}$/,kinds=['actor','moment','role','fact']
const escape=text=>String(text).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
// What a record is made of, one row for each part.
export function parts(game){
 const rows=[],add=(kind,id,name,data)=>rows.push({kind,id:String(id),place:rows.filter(r=>r.kind===kind).length,name,data})
 for(const [id,k] of Object.entries(game.scene?.kinds||{}))add('actor',id,k.name||id,k)
 // A rule that waits for a second of the clock is a moment of the event.
 const told=(rules,role)=>{for(const r of rules||[]){const at=r.if?.t?.min;if(r.on==='beat'&&at!==undefined)add('moment',(role?role+':':'')+at+':'+rows.length,typeof r.say==='string'?r.say:'',{at,...role&&{role},...r})}}
 told(game.rules)
 for(const m of game.modes||[]){add('role',m.id,m.name,{note:m.note,ego:m.camera?'camera':'person',...m.camera&&{camera:m.camera}});told(m.rules,m.id)}
 for(const [i,f] of (game.event.facts||[]).entries())add('fact',i,f,{})
 return rows
}
const file=text=>{const game=JSON.parse(text);if(!game.event)throw Error('A simulation needs an event: '+game.name);return game}
async function store(db,schema,own,now){
 await db.batch(schema.split('--> statement-breakpoint').map(q=>db.prepare(q.trim()).bind()))
 const stored=new Map((await db.prepare('SELECT id,built FROM simulations INDEXED BY simulations_year').bind().run()).results.map(r=>[r.id,r.built]))
 for(const [id,text] of Object.entries(own)){
  const mark=await hash(text)
  if(stored.get(id)===mark)continue
  const g=file(text),e=g.event,q=(text,...v)=>db.prepare(text).bind(...v)
  // One batch: all of it is stored or none.
  await db.batch([q('DELETE FROM simulation_parts WHERE simulation_id=?',id),
   q('INSERT INTO simulations(id,changed,name,event,date,year,place,lat,lon,built,data) VALUES(?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET changed=excluded.changed,name=excluded.name,event=excluded.event,date=excluded.date,year=excluded.year,place=excluded.place,lat=excluded.lat,lon=excluded.lon,built=excluded.built,data=excluded.data',
    id,now,g.name,e.name,e.date,yearOf(e),e.place,...e.at,mark,JSON.stringify(g)),
   ...parts(g).map(p=>q('INSERT INTO simulation_parts(simulation_id,kind,id,place,name,data) VALUES(?,?,?,?,?,?)',id,p.kind,p.id,p.place,p.name,JSON.stringify(p.data)))])
 }
 // A file that is gone takes its rows along.
 for(const id of stored.keys())if(!Object.hasOwn(own,id))await db.batch([db.prepare('DELETE FROM simulation_parts WHERE simulation_id=?').bind(id),db.prepare('DELETE FROM simulations WHERE id=?').bind(id)])
}
// `ago` counts back from the date, for what no calendar reaches.
const yearOf=e=>Number(/^-?\d+/.exec(e.date)[0])-(e.ago||0)
let ready
export const forget=()=>{ready=undefined}
export async function simulations(req,env,schema,own,now=Date.now()){
 const url=new URL(req.url),db=env.DB
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers:cors})
 if(req.method!=='GET')return no(405,'Simulations come with the world and can only be read here.')
 const [id='',what='',...rest]=url.pathname.replace(/^\/api\/simulations\/?/,'').replace(/\/$/,'').split('/')
 if(rest.length||id&&id!=='parts'&&!code.test(id))return no(404,'There is nothing at this address.')
 if(!db)return no(503,'The simulations can’t be reached right now.')
 ready??=store(db,schema,own,now)
 try{await ready}catch(e){ready=undefined;throw e}
 const all=async(q,...v)=>(await db.prepare(q).bind(...v).run()).results
 const show=r=>({id:r.id,name:r.name,event:r.event,date:r.year<-271000?null:r.date,year:r.year,place:r.place,at:[r.lat,r.lon],open:url.origin+'/simulations/'+r.id})
 const columns='id,name,event,date,year,place,lat,lon',part=r=>({simulation:r.simulation_id,kind:r.kind,id:r.id,name:r.name,...JSON.parse(r.data)})
 if(!id){
  const roles=await all("SELECT simulation_id,id,name,data FROM simulation_parts WHERE kind='role' ORDER BY simulation_id,place LIMIT 1000")
  return reply({simulations:(await all('SELECT '+columns+' FROM simulations ORDER BY year,id LIMIT 200')).map(r=>({...show(r),
   roles:roles.filter(q=>q.simulation_id===r.id).map(q=>({id:q.id,name:q.name,note:JSON.parse(q.data).note||''}))}))})
 }
 if(id==='parts'){
  const kind=url.searchParams.get('kind'),name=url.searchParams.get('name')
  if(what||!kinds.includes(kind))return no(400,'Ask for one kind: '+kinds.join(', ')+'.')
  return reply({parts:(await all('SELECT * FROM simulation_parts WHERE kind=?'+(name?' AND name=?':'')+' ORDER BY name LIMIT 200',kind,...name?[name.slice(0,200)]:[])).map(part)})
 }
 const [row]=await all('SELECT '+columns+',data FROM simulations WHERE id=?',id)
 if(!row)return no(404,'There is no such simulation.')
 if(what==='parts')return reply({parts:(await all('SELECT * FROM simulation_parts WHERE simulation_id=? ORDER BY kind,place',id)).map(part)})
 if(what)return no(404,'There is nothing at this address.')
 return reply({...show(row),game:JSON.parse(row.data)})
}
// The page. It is written from the same files, so it opens without a database.
export function simulationsPage(page,own){
 const list=Object.entries(own).map(([id,text])=>[id,file(text)]).sort((a,b)=>yearOf(a[1].event)-yearOf(b[1].event)||(a[1].event.date<b[1].event.date?-1:1))
 // The day it was there, by the sun: in Japan it can be tomorrow already.
 const day=e=>e.ago?e.when:new Date(Date.parse(e.date)+e.at[1]*24e4).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'})
 return page.replace('<!--simulations-->',()=>list.map(([id,g])=>`<article class="sim" id="${escape(id)}">
 <img src="./simulations/${escape(id)}.webp" alt="${escape(g.event.name)}, as it looks in the simulation" width="1600" height="900">
 <div class="words">
  <p class="when">${escape(day(g.event))} · ${escape(g.event.place)}</p>
  <h2>${escape(g.event.name)}</h2>
  <p>${escape(g.event.about)}</p>
  <ul class="roles">${g.modes.map((m,i)=>`<li><a class="play${i?' second':''}" href="./simulations/${escape(id)}?as=${escape(m.id)}">${escape(m.name)}</a><span>${escape(m.note||'')}</span></li>`).join('')}</ul>
  <details><summary>What really happened</summary><ul>${(g.event.facts||[]).map(f=>'<li>'+escape(f)+'</li>').join('')}</ul>${g.event.sources?.length?'<p>Sources: '+g.event.sources.map(s=>`<a href="${escape(s.link)}" rel="noopener">${escape(s.name)}</a>`).join(', ')+'</p>':''}</details>
 </div>
</article>`).join('\n'))
}
