// What a play report says about the visitor besides the time: whether an AI
// agent is playing, which site sent them, and roughly where they are. Only
// the agent is public. The rest is for the owner's linked computers. The
// network address itself is never stored.
const tidy=(v,limit)=>typeof v==='string'?v.normalize('NFKC').replace(/[^\p{L}\p{M}\p{N} '.,&_+-]/gu,' ').trim().replace(/\s+/g,' ').slice(0,limit).trim():''
// Agents that sign their requests or say who they are to every site.
const known=[[/chatgpt|openai|\boai-|gptbot/i,'ChatGPT'],[/claude|anthropic/i,'Claude'],[/perplexity/i,'Perplexity'],[/google-?agent|gemini|mariner/i,'Google'],[/copilot/i,'Copilot'],[/manus/i,'Manus']]
export function agentOf(headers,msg){
 const said=tidy(msg.agent,20)
 if(said)return {how:'said',agent:said,helps:tidy(msg.helps,40)}
 const ua=headers.get('user-agent')||'',signed=headers.get('signature-agent')||''
 for(const [test,agent] of known)if(test.test(signed)||test.test(ua))return {how:'known',agent,helps:''}
 // A browser under a program's control. It may be an AI agent or a plain script.
 return {how:msg.auto===true||/headless|playwright|puppeteer|selenium/i.test(ua)?'auto':'',agent:'',helps:''}
}
export function deviceOf(ua=''){
 const browser=/Edg/.test(ua)?'Edge':/OPR\//.test(ua)?'Opera':/SamsungBrowser/.test(ua)?'Samsung Internet':/Firefox|FxiOS/.test(ua)?'Firefox':/Chrome|CriOS/.test(ua)?'Chrome':/Safari/.test(ua)?'Safari':''
 const system=/iPhone/.test(ua)?'iPhone':/iPad/.test(ua)?'iPad':/Android/.test(ua)?'Android':/CrOS/.test(ua)?'Chromebook':/Windows/.test(ua)?'Windows':/Mac OS X/.test(ua)?'Mac':/Linux/.test(ua)?'Linux':''
 return browser&&system?browser+' on '+system:browser||system
}
// The deeds of a visit: [what, detail, how many, minutes after it began].
const mostDeeds=60
export function joinDeeds(old,add,start,now){
 const list=new Map(old.map(d=>[d[0]+'|'+d[1],d]))
 for(const d of Array.isArray(add)?add.slice(0,mostDeeds):[]){
  if(!Array.isArray(d)||!/^[a-z]{2,12}$/.test(d[0])||!Number.isFinite(d[2])||d[2]<=0||!Number.isFinite(d[3])||d[3]<0)continue
  const detail=tidy(d[1],40),n=Math.min(1e8,Math.round(d[2])),key=d[0]+'|'+detail,known=list.get(key)
  if(known)known[2]=Math.min(1e9,known[2]+n)
  else if(list.size<mostDeeds)list.set(key,[d[0],detail,n,Math.max(0,Math.round((now-d[3]*1000-start)/60000))])
 }
 return [...list.values()]
}
const fields=['how','agent','helps','source','country','region','city','network','device']
export function visitOf(req,msg){
 const cf=req.cf||{},source=typeof msg.source==='string'&&/^[a-z0-9][a-z0-9.-]{0,79}$/.test(msg.source)?msg.source:''
 return {...agentOf(req.headers,msg),source,country:/^[A-Z][A-Z0-9]$/.test(cf.country)?cf.country:'',region:tidy(cf.region,60),city:tidy(cf.city,60),network:tidy(cf.asOrganization,60),device:deviceOf(req.headers.get('user-agent')||'')}
}
// One row for each player, written only when something about it is new, so a
// minute of play costs no extra write. A later visit without a source keeps
// the one that first brought the player.
const next=f=>f==='source'?"CASE WHEN visits.source<>'' THEN visits.source ELSE excluded.source END":'excluded.'+f
export const keepVisit='INSERT INTO visits(id,'+fields+') VALUES(?'+',?'.repeat(fields.length)+') ON CONFLICT(id) DO UPDATE SET '+fields.map(f=>f+'='+next(f))+' WHERE '+fields.map(f=>'visits.'+f+'<>'+next(f)).join(' OR ')
export const visitValues=(id,v)=>[id,...fields.map(f=>v[f])]
