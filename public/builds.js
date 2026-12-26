// Sharing a build. A house becomes a link, and the link puts the house in the
// hands of whoever opens it, in their own world or in a room. The data is
// checked in build-check.js, tried out in build-plan.js and set up in camp.js.
globalThis.builds=(()=>{
 const endpoint='/api/builds',store='nmc.builds',hex=/^[a-f0-9]{12}$/
 const read=()=>{try{return JSON.parse(localStorage.getItem(store))||{}}catch{return {}}}
 // A key of this device's own, kept beside the account and never in a world.
 function key(){
  const kept=read()
  if(/^[a-f0-9]{32}$/.test(kept.key||''))return kept.key
  const made=crypto.randomUUID().replaceAll('-','')
  localStorage.setItem(store,JSON.stringify({...kept,key:made}))
  return made
 }
 async function call(path='',method='GET',msg){
  let res,data
  try{
   const own=method!=='GET'||path==='/mine'
   res=await fetch(endpoint+path,{method,headers:{...msg&&{'content-type':'application/json'},...own&&{authorization:'Bearer '+key()},...own&&account.token&&{'x-player':account.token}},...msg&&{body:JSON.stringify(msg)},signal:AbortSignal.timeout(12000)})
   data=await res.json()
  }catch{throw Error('Can’t reach the server. Try again in a moment.')}
  if(!res.ok)throw Error(data?.error||'Something went wrong. Try again.')
  return data
 }
 let geo,plans
 const bench=()=>plans??=buildPlan(geo=createJoinery(),id=>[parseInt(id.slice(0,8),16)&0x7fffffff,parseInt(id.slice(8,16),16)|0])
 const line=d=>'<svg class="siteArt" viewBox="0 0 24 24"><path d="'+d+'"/></svg>'
 const house=line('M3 11 12 4l9 7M5 10v10h14V10M10 20v-6h4v6')
 // After a trip the game runs inside a frame of the page.
 const page=()=>globalThis.voyage?.page||globalThis
 const act=go=>()=>{menu(false);go()}
 const link=id=>page().location.origin+'/resources/'+id

 const shown=name=>String(name||'').replaceAll('&','&amp;').replaceAll('<','&lt;')

 // ---- Share -------------------------------------------------------------
 let sharing=null
 function share(){
  const got=fieldcraft.readBuild()
  if(got.problem)return notify(got.problem)
  const open=bench().open(got.data)
  if(open.problem)return notify(open.problem)
  sharing={...got,size:open.size}
  menu(true);$('menu').close()
  $('sharePicture').innerHTML=buildPicture(geo,open.poses)
  $('shareAbout').textContent=got.pieces+(got.pieces===1?' piece':' pieces')+' · '+open.size.map(v=>v.toFixed(1)).join(' × ')+' m'+
   (got.nearly?' · '+got.nearly+(got.nearly===1?' unusual piece becomes':' unusual pieces become')+' the nearest log or board':'')
  $('shareName').value='';$('shareName').placeholder=open.size[2]>2?'My house':'My build'
  $('shareAsk').hidden=false;$('shareDone').hidden=$('shareCopy').hidden=true;$('shareSend').hidden=false;$('shareSend').disabled=false
  $('shareState').textContent='Anyone with the link can place a copy. Yours stays as it is.'
  $('shareBuild').showModal()
 }
 const box=$('shareBuild')
 box.onkeydown=e=>e.stopPropagation()
 box.onclose=()=>{sharing=null;menu(false)}
 $('shareClose').onclick=()=>box.close()
 $('shareForm').onsubmit=async e=>{
  e.preventDefault()
  if(!sharing||$('shareSend').disabled||!$('shareDone').hidden)return
  const {data,pieces,size}=sharing,mine=sharing
  $('shareSend').disabled=true;$('shareState').textContent='Sharing…'
  try{
   const {id}=await call('','POST',{name:buildCheck.title($('shareName').value)||$('shareName').placeholder,listed:$('shareListed').checked,data,pieces,size})
   if(sharing!==mine)return
   $('shareAsk').hidden=true;$('shareDone').hidden=$('shareCopy').hidden=false;$('shareSend').hidden=true
   $('shareLink').value=link(id);$('shareState').textContent='Ready. Whoever opens this link can place it in their world.'
   $('shareCopy').focus()
  }catch(e){if(sharing===mine){$('shareState').textContent=e.message;$('shareSend').disabled=false}}
 }
 $('shareCopy').onclick=async()=>{
  try{await navigator.clipboard.writeText($('shareLink').value);$('shareState').textContent='Link copied.'}
  catch{$('shareLink').select();$('shareState').textContent='Copy the marked link.'}
 }

 // ---- Place -------------------------------------------------------------
 let held='',since=0,kept
 async function place(id){
  notify('Fetching the build…')
  try{
   const b=await call('/'+id),problem=fieldcraft.holdBuild(b.data,buildCheck.title(b.name)||'Build')
   if(problem)return notify(problem)
   held=id;since=Date.now();kept=b
   notify(pad.using?pad.legend('Look to move · ← → Turn · RT Place'):'Look to move · ← → to turn · Click to place')
  }catch(e){notify(e.message)}
 }
 // Placed or put away: the address no longer asks for it.
 function put(){
  held=''
  const url=new URL(page().location.href)
  if(url.searchParams.has('build')){url.searchParams.delete('build');page().history.replaceState(null,'',url)}
 }

 // ---- The dial ----------------------------------------------------------
 let recent=[],mine=[],news=''
 const about=b=>b.pieces+' pieces · '+b.size.slice(0,2).map(v=>Math.round(v)).join(' × ')+' m'+(b.author?' · by '+b.author:'')
 async function load(){
  try{
   const [a,b]=await Promise.all([call(),call('/mine')])
   recent=a.builds.slice(0,10);mine=b.builds.slice(0,10);news=''
  }catch(e){news=e.message}
 }
 const choice=(b,more=[])=>({name:b.name,note:about(b),art:house,children:[
  {name:'Place it here',note:about(b),art:house,choose:act(()=>place(b.id))},...more
 ]})
 function show(){
  const back=fieldcraft.canTakeBack()
  menu(true);$('menu').close()
  itemDial.show({title:'Shared builds',detail:news||'Send a house to another world',exit:()=>menu(false),items:[
   {name:'Share a build',note:'The one in front of you, as a link',art:line('M4 12v8h16v-8M12 15V3M7 8l5-5 5 5'),choose:act(share)},
   ...back?[{name:'Take back',note:back.name,art:line('M9 7H5V3M5 7a8 8 0 1 1-1 7'),choose:act(()=>fieldcraft.takeBack())}]:[],
   {name:'My builds',art:house,note:mine.length?mine.length+' shared':'Nothing shared yet',disabled:!mine.length,examples:[],children:mine.length?mine.map(b=>choice(b,[
    {name:'Copy link',note:link(b.id),art:line('M10 14a4 4 0 0 0 6 0l4-4a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-4 4a4 4 0 0 0 6 6l1-1'),choose:act(async()=>{try{await navigator.clipboard.writeText(link(b.id));notify('Link copied')}catch{notify(link(b.id))}})},
    {name:'Take it down',note:'The link stops working',art:line('M6 6l12 12M18 6 6 18'),children:[
     {name:'Keep it',note:b.name,art:house,choose:act(()=>{})},
     {name:'Take it down',note:'Copies people placed stay',art:line('M6 6l12 12M18 6 6 18'),choose:act(async()=>{try{await call('/'+b.id,'DELETE');notify(b.name+' is no longer shared')}catch(e){notify(e.message)}})}
    ]}])):null},
   {name:'New builds',art:house,note:recent.length?'By everyone':'Nothing here yet',disabled:!recent.length,examples:[],children:recent.length?recent.map(b=>choice(b)):null},
   {name:'All builds',note:'Opens the builds page',art:line('M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z'),choose:act(()=>pad.using?gamePortal.site('/resources'):open('/resources','_blank','noopener'))}
  ]})
 }
 async function openDial(){menu(false);notify('Looking up shared builds…');await load();show()}
 const option=()=>({name:'Shared builds',note:'Send a house to another world',art:house,examples:[],choose:openDial})

 // A link opens the game as usual and then hands the build over.
 const wanted=new URLSearchParams(page().location.search).get('build')
 if(hex.test(wanted||'')){
  const watch=setInterval(()=>{
   if(!started||paused||panel||!s.walk||document.querySelector('dialog[open]'))return
   clearInterval(watch);place(wanted)
   // A world that finishes loading late empties the hands. Give it back once
   // the world is there.
   const guard=setInterval(()=>{
    if(!held){if(since)clearInterval(guard);return}
    if(Date.now()-since>15000)return clearInterval(guard)
    if(!paused&&!fieldcraft.wallMove){clearInterval(guard);fieldcraft.holdBuild(kept.data,buildCheck.title(kept.name)||'Build')}
   },500)
  },400)
 }
 return {share,place,put,option,open:openDial,shown,get held(){return held}}
})()
