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
 const sum=document.getElementById('playersSum'),lists=document.getElementById('playersLists')
 const places={solo:'Own world',world:'Shared world',crew:'Co-op room'}
 const many=(n,word)=>n.toLocaleString()+' '+word+(n===1?'':'s')
 const long=s=>s<60?'under a minute':s<3600?Math.floor(s/60)+' min':Math.floor(s/3600)+' h '+Math.floor(s%3600/60)+' min'
 const ago=s=>s<120?'now':s<3600?Math.floor(s/60)+' min ago':s<86400?many(Math.floor(s/3600),'hour')+' ago':many(Math.floor(s/86400),'day')+' ago'
 const show={playing:p=>places[p.place],top:p=>long(p.seconds),recent:p=>ago(p.ago)}
 const empty={playing:'Nobody right now',top:'Nobody yet',recent:'Nobody yet'}
 let asked=-Infinity
 async function load(){
  if(document.hidden||performance.now()-asked<25000)return
  asked=performance.now()
  try{
   const res=await fetch('./api/play',{cache:'no-store',signal:AbortSignal.timeout(8000)})
   if(!res.ok)throw Error()
   const data=await res.json()
   for(const [name,line] of Object.entries(show)){
    const rows=data[name].map(p=>{
     const row=document.createElement('li'),who=document.createElement('b'),what=document.createElement('span')
     who.textContent=p.name;what.textContent=line(p);row.append(who,what);return row
    })
    if(!rows.length){const row=document.createElement('li');row.className='none';row.textContent=empty[name];rows.push(row)}
    lists.querySelector('[data-list='+name+']').replaceChildren(...rows)
   }
   sum.textContent=data.players?many(data.count,'player')+' on now. '+many(data.players,'person').replace('persons','people')+' played '+long(data.seconds)+' in all since '+new Date(data.since).toLocaleDateString(undefined,{day:'numeric',month:'long',year:'numeric'})+'.':'Counting has just started. Be the first on the list.'
   lists.hidden=false
  }catch{if(lists.hidden)sum.textContent='The player lists can’t be reached right now.'}
 }
 load();setInterval(load,30000);document.addEventListener('visibilitychange',load)
})()
