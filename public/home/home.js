// The buttons on this page follow the device in the player's hands. The
// server writes the keyboard name in each <kbd> and keeps the others beside it.
(()=>{
 const store='nmc.guideDevice',keys=[...document.querySelectorAll('kbd[data-pad]')],buttons=[...document.querySelectorAll('[data-device]')]
 // The same names the game uses. See legend in controller.js.
 const sony={A:'×',B:'○',X:'□',Y:'△',RT:'R2',LT:'L2',LB:'L1',RB:'R1',Start:'Options',View:'Create'}
 for(const k of keys)k.dataset.keys=k.textContent
 const name=(k,device)=>device==='keys'?k.dataset.keys:device==='touch'?k.dataset.touch:
  device==='ps'?k.dataset.pad.replace(/\b(A|B|X|Y|RT|LT|LB|RB|Start|View)\b/g,b=>sony[b]):k.dataset.pad
 function show(device){
  for(const k of keys){
   const text=name(k,device),cell=k.closest('dd'),row=cell||k.closest('tr')
   k.textContent=text;k.classList.toggle('path',text.includes('›'))
   // Leave out what this device has no button for.
   if(row){row.hidden=!text;if(cell)cell.previousElementSibling.hidden=!text}
  }
  for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.device===device))
 }
 let chosen=''
 try{chosen=localStorage.getItem(store)||''}catch{}
 if(!buttons.some(b=>b.dataset.device===chosen))chosen=''
 show(chosen||(matchMedia('(hover:none) and (pointer:coarse)').matches?'touch':'keys'))
 for(const b of buttons)b.onclick=()=>{
  chosen=b.dataset.device;show(chosen)
  try{localStorage.setItem(store,chosen)}catch{}
 }
 addEventListener('gamepadconnected',e=>{if(!chosen)show(/054c|playstation|dualshock|dualsense|sony/i.test(e.gamepad.id)?'ps':'xbox')})
})();
// The trailers. Nothing of a film is fetched before the visitor asks, and it
// then plays with sound. Without this script the browser's own controls remain.
for(const film of document.querySelectorAll('.film')){
 const video=film.querySelector('video'),watch=film.querySelector('.watch'),cover=film.querySelector('.cover')
 video.controls=false;watch.hidden=false
 const begin=()=>{
  watch.hidden=true;video.controls=true;film.classList.add('on');if(cover)cover.hidden=true
  for(const other of document.querySelectorAll('.film video'))if(other!==video)other.pause()
 }
 watch.onclick=()=>{begin();video.focus();video.play().catch(()=>{})}
 video.addEventListener('play',begin)
 video.addEventListener('ended',()=>{if(!document.fullscreenElement){video.controls=false;watch.hidden=false;film.classList.remove('on');if(cover)cover.hidden=false;video.load()}})
}
// The photos open large, one at a time.
(()=>{
 const box=document.getElementById('photo'),large=box.querySelector('img'),name=box.querySelector('p')
 for(const b of document.querySelectorAll('[data-photo]'))b.onclick=()=>{
  const small=b.querySelector('img');large.src=small.currentSrc||small.src;large.alt=small.alt;name.textContent=b.textContent;box.showModal()
 }
 box.onclick=()=>box.close()
})();
// Who is playing. Names come from players, so they are only ever set as text.
(()=>{
 globalThis.visitSource?.()
 // The owner's linked computers also get the list of visitors.
 let host
 try{host=JSON.parse(localStorage.getItem('nmc.fix'))?.token}catch{}
 const sum=document.getElementById('playersSum'),lists=document.getElementById('playersLists')
 const places={solo:'Own world',world:'Co-op, shared world',crew:'Co-op, private room'}
 const many=(n,word)=>n.toLocaleString()+' '+word+(n===1?'':'s')
 const long=s=>s<60?'under a minute':s<3600?Math.floor(s/60)+' min':Math.floor(s/3600)+' h '+Math.floor(s%3600/60)+' min'
 const ago=s=>s<120?'now':s<3600?Math.floor(s/60)+' min ago':s<86400?many(Math.floor(s/3600),'hour')+' ago':many(Math.floor(s/86400),'day')+' ago'
 const show={playing:p=>places[p.place],top:p=>long(p.seconds),recent:p=>(p.place==='solo'?'Own world':'Co-op')+' · '+ago(p.ago)}
 const empty={playing:'Nobody right now',top:'Nobody yet',recent:'Nobody yet'}
 const make=(tag,text,name)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(name)e.className=name;return e}
 // An agent that said so or is known by its browser, or a browser that a program steers.
 const named=p=>{
  const who=make('b',p.name)
  if(p.agent||p.auto)who.append(' ',make('i',p.agent?'AI agent · '+p.agent:'Automated','tag'))
  return who
 }
 const land=code=>{try{return new Intl.DisplayNames(undefined,{type:'region'}).of(code)}catch{return code}}
 const day=t=>new Date(t).toLocaleDateString(undefined,{day:'numeric',month:'short'})
 const how={said:'says so itself',known:'known by its browser',auto:'a program steers the browser'}
 const cell=(...lines)=>{const td=make('td');for(const l of lines)if(l)td.append(typeof l==='string'?make('div',l):l);if(!td.childNodes.length)td.append(make('div','Unknown','none'));return td}
 const small=text=>text&&make('small',text)
 const km=m=>m<1000?m+' m':(m/1000).toFixed(m<20000?1:0)+' km'
 const by={foot:'On foot, ',animal:'Rode an animal for ',vehicle:'Drove ',wings:'Flew in the suit for ',ship:'Flew the ship for '}
 const did={travel:(n,d)=>by[d]&&by[d]+km(n),went:(n,d)=>'Went to '+d+(n>1?' '+n+' times':''),fell:n=>'Cut down '+many(n,'tree'),trim:n=>'Trimmed or split wood '+many(n,'time'),mine:n=>'Mined '+many(n,'time'),
  shape:n=>'Dug or shaped the ground '+many(n,'time'),place:n=>'Placed '+many(n,'piece'),fit:n=>'Fitted '+many(n,'log')+' into a wall',door:n=>'Made '+many(n,'door'),roof:n=>'Built '+many(n,'roof'),till:n=>'Tilled soil '+many(n,'time'),
  plant:n=>'Planted '+many(n,'time'),adopt:n=>'Adopted '+many(n,'animal'),photo:n=>'Took '+many(n,'photo'),hurl:n=>'Threw things '+many(n,'time'),track:n=>'Checked animal tracks '+many(n,'time'),
  catch:(n,d)=>'Caught '+d+(n>1?' × '+n:''),killed:(n,d)=>'Killed '+d+(n>1?' × '+n:''),struck:(n,d)=>'Hit '+d+(n>1?' × '+n:''),wrecked:(n,d)=>'Wrecked a '+d+(n>1?' × '+n:''),flooded:(n,d)=>'Sank a '+d+(n>1?' × '+n:''),
  game:(n,d)=>'Played the game '+d+(n>1?' '+n+' times':''),power:(n,d)=>'Used '+d+' in God mode'+(n>1?' '+n+' times':'')}
 // The list is drawn again every half minute. Opened visits stay as they are.
 const open=new Set(),boxes=new Map()
 async function story(id,box){
  try{
   const res=await fetch('./api/play?player='+encodeURIComponent(id),{cache:'no-store',headers:{authorization:'Bearer '+host},signal:AbortSignal.timeout(8000)})
   if(!res.ok)throw Error()
   const {stays}=await res.json()
   box.replaceChildren(...stays.map(v=>{
    const part=make('section'),list=make('ol'),minutes=Math.round(Math.max(0,v.last-v.start)/60000)
    const lines=v.deeds.map(([what,detail,n,at])=>{const text=did[what]?.(n,detail);if(!text)return;const li=make('li');li.append(make('small',at+' min'),make('span',text));return li}).filter(Boolean)
    list.append(...lines)
    part.append(make('h4',new Date(v.start).toLocaleString(undefined,{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'})),make('p',places[v.place]+(minutes?' · '+minutes+' min':'')),lines.length?list:make('p','Nothing noted yet.'))
    return part
   }))
   if(!stays.length)box.textContent='Nothing noted yet. Visits are written down from their next one on.'
  }catch{box.textContent='This can’t be reached right now.'}
 }
 function visitors(data){
  const box=document.getElementById('visitors')
  box.hidden=!data.owner
  if(!data.owner)return
  const agents=data.visitors.filter(p=>p.how).length
  document.getElementById('visitorsNote').textContent=(data.players>data.visitors.length?'The last '+data.visitors.length+' of '+data.players.toLocaleString()+' players.':many(data.players,'player')+' so far.')+' '+(agents?agents+(agents===1?' is an AI agent or a script.':' are AI agents or scripts.'):'No AI agents.')+' Choose a player to see what they did. Places are a guess from the internet connection.'
  const at=document.activeElement?.closest?.('#visitors button')?.dataset.id
  box.querySelector('tbody').replaceChildren(...data.visitors.flatMap(p=>{
   const row=make('tr'),who=make('th');who.scope='row'
   const more=make('button');more.append(named(p));who.append(more);if(p.how)who.append(small([how[p.how],p.helps&&'for '+p.helps].filter(Boolean).join(', ')))
   row.append(who,cell(places[p.place]),cell(p.now?make('div','Playing now','live'):ago(p.ago)),cell(long(p.seconds)),cell(p.times>1?many(p.times-1,'time'):'First visit'),cell(day(p.first)),
    cell([...new Set([p.city,p.region,p.country&&land(p.country)])].filter(Boolean).join(', '),small(p.network)),cell(p.source||'Typed in or not known'),cell(p.device))
   const below=make('tr'),box=boxes.get(p.id)||make('td',null,'story');boxes.set(p.id,box);box.colSpan=9;below.append(box);more.dataset.id=p.id
   const show=on=>{below.hidden=!on;more.setAttribute('aria-expanded',on);if(on){open.add(p.id);if(!box.childNodes.length)box.textContent='Loading…';story(p.id,box)}else open.delete(p.id)}
   more.onclick=()=>show(below.hidden);show(open.has(p.id))
   return [row,below]
  }))
  if(at)[...box.querySelectorAll('button')].find(b=>b.dataset.id===at)?.focus({preventScroll:true})
 }
 let asked=-Infinity
 async function load(){
  if(document.hidden||performance.now()-asked<25000)return
  asked=performance.now()
  try{
   const res=await fetch('./api/play',{cache:'no-store',...host&&{headers:{authorization:'Bearer '+host}},signal:AbortSignal.timeout(8000)})
   if(!res.ok)throw Error()
   const data=await res.json()
   for(const [name,line] of Object.entries(show)){
    const rows=data[name].map(p=>{
     const row=make('li');row.append(named(p),make('span',line(p)));return row
    })
    if(!rows.length){const row=document.createElement('li');row.className='none';row.textContent=empty[name];rows.push(row)}
    lists.querySelector('[data-list='+name+']').replaceChildren(...rows)
   }
   sum.textContent=data.players?many(data.count,'player')+' on now'+(data.count?': '+data.alone+' in their own world, '+(data.count-data.alone)+' in co-op. ':'. ')+many(data.players,'player')+', '+long(data.seconds)+' in all, since '+new Date(data.since).toLocaleDateString(undefined,{day:'numeric',month:'long',year:'numeric'})+'.':'Counting has just started. Be the first on the list.'
   lists.hidden=false;visitors(data)
  }catch{if(lists.hidden)sum.textContent='The player lists can’t be reached right now.'}
 }
 load();setInterval(load,30000);document.addEventListener('visibilitychange',load)
})();
// What players wrote from inside the game, for the owner's linked computers
// only. The words come from strangers, so they are only ever set as text.
(()=>{
 let token
 try{token=JSON.parse(localStorage.getItem('nmc.fix'))?.token}catch{}
 if(!token)return
 const box=document.getElementById('feedback'),list=box.querySelector('ul'),note=document.getElementById('feedbackNote'),more=document.getElementById('feedbackMore')
 let count=0,last
 async function ask(msg){
  const res=await fetch('./api/feedback',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({...msg,token}),signal:AbortSignal.timeout(15000)}),data=await res.json()
  if(!res.ok)throw Error(data.error)
  return data
 }
 const make=(tag,text)=>{const e=document.createElement(tag);e.textContent=text;return e}
 const total=()=>{note.textContent=count?count.toLocaleString()+' note'+(count===1?'':'s')+', newest first. Pictures are kept for 60 days.':'Nobody has sent any yet.'}
 function card(f){
  const row=document.createElement('li'),d=f.detail
  row.append(make('b',f.from),' ',make('small',[new Date(f.stamp).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'}),d.place,d.mode,d.build&&'Build '+d.build,d.screen].filter(v=>typeof v==='string').join(' · ')),make('p',f.text))
  const button=(name,run)=>{const b=make('button',name);b.type='button';b.onclick=()=>run(b).catch(e=>{note.textContent=e.message});row.append(b)}
  if(f.picture)button('Show picture',async b=>{
   const {data}=await ask({action:'picture',note:f.note}),image=new Image()
   image.alt='What '+f.from+' saw';image.src='data:image/jpeg;base64,'+data;b.replaceWith(image)
  })
  button('Delete',async()=>{await ask({action:'drop',note:f.note});row.remove();count--;total()})
  return row
 }
 async function load(){
  const data=await ask({action:'list',before:last})
  count=data.count;total();list.append(...data.feedback.map(card));last=data.feedback.at(-1)?.seq??last
  more.hidden=!data.more;box.hidden=false
 }
 more.onclick=()=>load().catch(e=>{note.textContent=e.message})
 load().catch(()=>{})
})()
