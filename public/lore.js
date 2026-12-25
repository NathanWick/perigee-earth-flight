// What players learn about a creature: what it is, how to know it in the wild,
// where it lives, what it eats and what is special. The words are the `lore`
// of its record in a cast (docs/casts.md), for the built-in animals too. The
// field guide reads them, and a card shows them at the first meeting.
//  lore.card(name)  a promise of {name,group,latin,spot,lives,eats,special}
//  lore.get(name)   the same at once, if the records are here already
//  lore.show(card)  the card on screen, one after the other
globalThis.lore=(()=>{
 const sets=['mammals','birds','sealife','reptiles','insects'],known=new Map(),met=new Set(),waiting=[]
 const parts=[['spot','Know it by'],['lives','Lives'],['eats','Eats'],['special','Special']]
 // A card whose turn comes long after the animal was there says nothing any more.
 const seconds=16,near=16,late=24
 let coming=null,shown=null,left=0,then=0,panelOf=null
 // Read once, when somebody first asks. A set that can't be reached is asked for again.
 async function read(id){
  const res=await fetch('./casts/'+id+'.json',{signal:AbortSignal.timeout(12000)})
  if(!res.ok)throw Error('No records for '+id)
  for(const t of (await res.json()).things)if(t.wild&&t.lore)known.set(t.wild,{name:t.name,...t.lore})
 }
 const load=()=>coming??=Promise.allSettled(sets.map(read)).then(all=>{if(all.some(r=>r.status==='rejected'))coming=null})
 const get=name=>known.get(name)||null
 const card=async name=>{if(!known.has(name))await load();return get(name)}
 // Every word a search may look for.
 const words=name=>{const c=get(name);return c?[c.group,c.latin,...parts.map(([k])=>c[k])].filter(Boolean).join(' '):''}
 const node=(tag,text,css)=>{const e=document.createElement(tag);if(text)e.textContent=text;if(css)e.className=css;return e}
 function frame(){
  if(panelOf)return panelOf
  panelOf=node('aside');panelOf.id='loreCard';panelOf.hidden=true;panelOf.setAttribute('role','status')
  panelOf.onclick=()=>{left=0;step()}
  document.getElementById('hud').append(panelOf)
  return panelOf
 }
 function draw(c){
  const p=frame(),kind=node('small',c.group),list=node('dl')
  if(c.latin)kind.append(' · ',node('i',c.latin))
  for(const [k,title] of parts)if(c[k]){const row=node('div','',k);row.append(node('dt',title),node('dd',c[k]));list.append(row)}
  p.replaceChildren(kind,node('strong',c.name),list)
 }
 function show(c){
  if(!c||shown===c||waiting.some(w=>w.c===c))return false
  waiting.push({c,age:0});return true
 }
 const busy=()=>typeof started==='undefined'||!started||paused||!!panel||document.hidden||!!s.trip
 // Characters of a cast are met when the player comes near one.
 function meet(){
  const all=globalThis.games?.cast?.actors;if(!all?.length)return
  const [x,y]=alpine.local(s)
  for(const a of all){
   const c=a.def.lore,key=a.def.name
   if(c&&!a.gone&&!met.has(key)&&Math.hypot(a.p[0]-x,a.p[1]-y)<near){met.add(key);show({name:key,...c});return}
  }
 }
 function step(now=performance.now()){
  const dt=Math.min(1,(now-then)/1000);then=now
  if(busy()){if(panelOf)panelOf.hidden=true;return}
  meet()
  left-=dt
  for(const w of waiting)w.age+=dt
  if(left<=0){while(waiting[0]?.age>late)waiting.shift()
   shown=waiting.shift()?.c||null;if(shown){draw(shown);left=waiting.length?seconds*.6:seconds}}
  if(panelOf)panelOf.hidden=!shown
 }
 if(typeof document!=='undefined'&&document.getElementById?.('hud')){
  globalThis.signals?.on('first',f=>{if(f.species)card(f.species).then(show)})
  setInterval(step,500)
 }
 return {card,get,load,words,show,step,sets,parts,get open(){return shown},get waiting(){return waiting.length}}
})()
