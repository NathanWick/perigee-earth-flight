// The page at /games: the public list, and a place to check, try and share a
// game of your own. Everything somebody else wrote is only ever set as text.
(()=>{
 const $=id=>document.getElementById(id),api='./api/games',keyStore='nmc.gameKeys',draftStore='nmc.gameDraft'
 const read=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}}
 const write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}}
 const keys=()=>{const all=read(keyStore);return all&&typeof all==='object'?all:{}}
 const make=(tag,text,name)=>{const el=document.createElement(tag);if(text!=null)el.textContent=text;if(name)el.className=name;return el}
 const button=(text,name,run)=>{const b=make('button',text,name);b.type='button';b.onclick=run;return b}
 const art=name=>'<svg viewBox="0 0 48 48" aria-hidden="true"><g stroke="#10293d" stroke-width="1.45" stroke-linejoin="round">'+(Object.hasOwn(gameIcons,name)?gameIcons[name]:gameIcons.dash)+'</g></svg>'
 async function call(path='',method='GET',body,key){
  let res,data
  try{
   res=await fetch(api+path,{method,headers:{...body&&{'content-type':'application/json'},...key&&{authorization:'Bearer '+key}},body:body&&JSON.stringify(body),signal:AbortSignal.timeout(15000)})
   data=await res.json()
  }catch{throw Error('The list of games can’t be reached. Try again in a moment.')}
  if(!res.ok)throw Object.assign(Error(data?.error||'Something went wrong. Try again.'),{problems:data?.problems,status:res.status})
  return data
 }
 for(const li of document.querySelectorAll('#ours .game'))li.insertAdjacentHTML('afterbegin',art(li.dataset.icon))

 // ---- The list -------------------------------------------------------------
 let sort='played',page=1,asked=0
 const plays=n=>n===1?'played once':n?'played '+n.toLocaleString('en')+' times':'not played yet'
 function row(g,acts){
  const li=make('li',null,'game'),box=make('div'),act=make('div',null,'act')
  li.innerHTML=art(g.icon)
  box.append(make('h3',g.name),make('p',g.about),make('small','By '+g.author+', '+plays(g.plays)))
  const go=make('a','Play','play');go.href='./?game='+encodeURIComponent(g.id);go.setAttribute('aria-label','Play '+g.name)
  act.append(...acts||[],go);li.append(box,act);return li
 }
 // The second press reports, so nobody does it by accident.
 function reporter(g){
  let sure=0
  const b=button('Report','quiet',async()=>{
   if(!sure){b.textContent='Report this game?';sure=setTimeout(()=>{sure=0;b.textContent='Report'},5000);return}
   clearTimeout(sure);b.disabled=true
   try{await call('/'+g.id+'/report','POST',{});b.textContent='Reported, thank you'}catch(e){b.textContent=e.message}
  })
  b.setAttribute('aria-label','Report '+g.name);return b
 }
 async function load(next=false){
  const mine=++asked;page=next?page+1:1
  const words=$('find').value.trim()
  try{
   const got=await call('?sort='+sort+'&page='+page+(words?'&q='+encodeURIComponent(words):''))
   if(mine!==asked)return
   const rows=got.games.map(g=>row(g,[reporter(g)]))
   next?$('list').append(...rows):$('list').replaceChildren(...rows)
   $('more').hidden=!got.more
   $('listState').textContent=$('list').children.length?'':words?'No game matches “'+words+'”.':'Nobody has added a game yet. Yours could be the first.'
  }catch(e){if(mine===asked){if(next)page--;$('listState').textContent=e.message}}
 }
 for(const b of document.querySelectorAll('[data-sort]'))b.onclick=()=>{
  sort=b.dataset.sort;for(const o of document.querySelectorAll('[data-sort]'))o.setAttribute('aria-pressed',String(o===b));load()
 }
 let typing=0
 $('find').oninput=()=>{clearTimeout(typing);typing=setTimeout(load,300)}
 $('more').onclick=()=>load(true)

 // ---- Making one -----------------------------------------------------------
 let editing=''
 const code=$('code')
 function say(text,tone='',problems=[]){
  $('answer').textContent=text;$('answer').dataset.tone=tone
  $('problems').replaceChildren(...problems.map(p=>make('li',p)));$('problems').hidden=!problems.length
 }
 // An assistant often puts its answer in a block, or sends the whole request.
 function current(){
  let text=code.value.trim();const fence=/```(?:json)?\s*([\s\S]*?)```/.exec(text);if(fence)text=fence[1]
  if(!text){say('Paste a game first, or start from an example.','bad');return null}
  let game
  try{game=JSON.parse(text)}catch(e){say('This is not valid JSON: '+e.message,'bad');return null}
  if(game?.game&&typeof game.game==='object'){
   if(!$('author').value&&typeof game.author==='string')$('author').value=game.author.slice(0,40)
   if(!$('about').value&&typeof game.about==='string')$('about').value=game.about.slice(0,400)
   game=game.game
  }
  return game
 }
 const body=game=>({game,...$('author').value.trim()&&{author:$('author').value},...$('about').value.trim()&&{about:$('about').value}})
 async function busy(b,work){b.disabled=true;try{await work()}catch(e){say(e.message,'bad',e.problems)}finally{b.disabled=false}}
 $('check').onclick=()=>busy($('check'),async()=>{
  const game=current();if(!game)return
  await call('/check','POST',body(game));say('This game fits. Try it in the world or add it to the list.','good')
 })
 $('try').onclick=()=>{
  // The tab has to open with the press itself, or a browser blocks it.
  const game=current();if(!game)return
  // With a controller it opens in this tab, which can go back again.
  const tab=globalThis.sitePad?.using?null:window.open('','_blank')
  busy($('try'),async()=>{
   try{await call('/check','POST',body(game))}catch(e){tab?.close();throw e}
   if(!write(draftStore,game)){tab?.close();throw Error('This browser doesn’t let the page keep a draft.')}
   if(tab)tab.location=new URL('./?game=draft',location.href).href
   else{
    try{sessionStorage.setItem('nmc.gameTry',JSON.stringify({text:code.value,author:$('author').value,about:$('about').value,editing,name:keys()[editing]?.name}))}catch{}
    location.href='./?game=draft'
   }
   say('It opens in the world. Come back here to change it or add it to the list.','good')
  })
 }
 $('publish').onclick=()=>busy($('publish'),async()=>{
  const game=current();if(!game)return
  const all=keys(),old=editing
  const got=await call(old?'/'+old:'',old?'PUT':'POST',body(game),old&&all[old]?.key)
  if(!old){
   all[got.id]={key:got.key,name:got.name}
   const kept=write(keyStore,all)
   edit(got.id,got.name)
   say('','good')
   const link=make('a',got.play);link.href=got.play
   $('answer').append('Your game is on the list: ',link,make('br'),'Its key, needed to change or remove it: ',make('code',got.key),kept?' This browser keeps a copy.':' Write it down, this browser can’t keep it.')
  }else{all[old].name=got.name;write(keyStore,all);say('Saved. Everyone gets the new version.','good')}
  showMine();sort='new';document.querySelector('[data-sort=new]').click()
 })
 function edit(id,name){
  editing=id;$('publish').textContent=id?'Save changes to '+name:'Add to the list';$('fresh').hidden=!id
 }
 $('fresh').onclick=()=>{edit('');code.value='';$('about').value='';say('');code.focus()}
 function showMine(){
  const all=Object.entries(keys());$('mine').hidden=!all.length
  $('mineList').replaceChildren(...all.map(([id,o])=>{
   const li=make('li',null,'game'),box=make('div'),act=make('div',null,'act');li.innerHTML=art('dash')
   box.append(make('h3',o.name))
   const show=button('Show key','quiet',()=>{show.textContent=o.key;show.style.userSelect='all'})
   let sure=0
   const drop=button('Remove','quiet',()=>{
    if(!sure){drop.textContent='Remove for everyone?';sure=setTimeout(()=>{sure=0;drop.textContent='Remove'},5000);return}
    clearTimeout(sure)
    busy(drop,async()=>{
     try{await call('/'+id,'DELETE',undefined,o.key)}catch(e){if(e.status!==404)throw e}
     const left=keys();delete left[id];write(keyStore,left);if(editing===id)edit('');showMine();load()
    })
   })
   const change=button('Change','quiet',()=>busy(change,async()=>{
    const got=await call('/'+id);code.value=JSON.stringify(got.game,null,1);$('author').value=got.author;$('about').value=got.about
    edit(id,got.name);say('');code.scrollIntoView({block:'center'});code.focus({preventScroll:true})
   }))
   const go=make('a','Play','play');go.href='./?game='+id;go.setAttribute('aria-label','Play '+o.name)
   act.append(show,drop,change,go);li.append(box,act);return li
  }))
 }
 const guide=new URL('./games/guide.md',location.href).href,address=new URL('./api/games',location.href).href
 $('copyPrompt').onclick=async()=>{
  const idea=$('idea').value.trim()
  const text='Make a game for No Man’s Craft, a planet you can walk on in the browser.\n\nMy idea: '+(idea||'surprise me with something small and fun')+
   '\n\nFirst read '+guide+'. It explains the engine, every field of a game and the API. Then write the game as one JSON object.\n\nIf you can send web requests: check it with POST '+address+'/check until it fits, show me what you made, and once I agree add it with POST '+address+'. Then give me the play link and the key.\nIf you can’t: give me only the JSON, and I’ll paste it into '+location.origin+'/games.'
  try{await navigator.clipboard.writeText(text);$('copyPrompt').textContent='Copied. Paste it to your assistant'}
  catch{$('idea').value=text;$('idea').select();$('copyPrompt').textContent='Press Ctrl or ⌘ + C to copy'}
  setTimeout(()=>$('copyPrompt').textContent='Copy it for your AI assistant',5000)
 }
 let examples=null
 const fill=async()=>{
  if(examples)return
  examples=[]
  try{
   examples=(await call('/examples')).games
   $('example').append(...examples.map((g,i)=>{const o=make('option',g.name);o.value=i;return o}))
  }catch(e){examples=null;say(e.message,'bad')}
 }
 $('example').onchange=()=>{const g=examples?.[$('example').value];if(g){edit('');code.value=JSON.stringify(g,null,1);say('')}}

 // ---- For the owner's linked computers ------------------------------------
 const owner=read('nmc.fix')?.token
 async function review(){
  if(!/^[a-f0-9]{32}$/.test(owner||''))return
  let got
  try{got=await call('?review','GET',undefined,owner)}catch{return}
  $('review').hidden=!got.games.length
  $('reviewList').replaceChildren(...got.games.map(g=>{
   const act=(text,run)=>{const b=button(text,'quiet',async()=>{b.disabled=true;try{await run();review();load()}catch(e){b.textContent=e.message}});return b}
   const li=row(g,[act(g.hidden?'Show again':'It is fine',()=>call('/'+g.id+'/review','POST',{hide:false},owner)),...g.hidden?[]:[act('Hide',()=>call('/'+g.id+'/review','POST',{hide:true},owner))],act('Delete',()=>call('/'+g.id,'DELETE',undefined,owner))])
   li.querySelector('small').textContent+=', '+g.reports+' reports'+(g.hidden?', hidden':'');return li
  }))
 }
 // Back from trying a game in this tab.
 try{
  const kept=JSON.parse(sessionStorage.getItem('nmc.gameTry'));sessionStorage.removeItem('nmc.gameTry')
  if(kept){code.value=kept.text;$('author').value=kept.author;$('about').value=kept.about;if(kept.editing)edit(kept.editing,kept.name)}
 }catch{}
 fill();load();showMine();review()
})()
