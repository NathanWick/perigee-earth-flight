// Opens games from the public list at /games inside the world: from a link
// such as /?game=ID, or from the Games dial. A game arrives as data and is
// checked by games.js before it can run. Nothing here touches a save.
globalThis.gamePortal=(()=>{
 const endpoint='/api/games',draftStore='nmc.gameDraft',known=new Map(),makers={}
 const page=()=>globalThis.voyage?.page||globalThis
 async function call(path,options,from=endpoint){
  const res=await fetch(from+path,{signal:AbortSignal.timeout(12000),...options}),data=await res.json()
  if(!res.ok)throw Error(data?.error||'The list of games can’t be reached right now')
  return data
 }
 const idOf=name=>known.has(name)?name.replace(/^p(?=.)/,''):''
 function luggage(id){
  try{const q=JSON.parse(sessionStorage.getItem('nmc.ownGame'));return q?.alone&&[id,'p'+id].includes(q.game?.id)?q:null}catch{return null}
 }
 // Brings one game into the world, under the name the referee knows it by.
 async function fetchGame(id){
  let game,by
  // A game that needs a world of its own came along from the last page.
  const along=globalThis.ownWorld&&!globalThis.simWorld&&luggage(id)
  if(along){
   game=along.game;by=along.by
  }else if(id==='draft'){
   try{game=JSON.parse(localStorage.getItem(draftStore))}catch{}
   if(!game)throw Error('There is no draft in this browser')
   game={...game,id:'draft'};by='you, a draft'
  }else{
   // The simulations that come with the world work without the list, too.
   const real=globalThis.simWorld===id
   const row=await call('/'+encodeURIComponent(id),undefined,real?'/api/simulations':endpoint).catch(async e=>{
    const res=real&&await fetch('/simulations/'+encodeURIComponent(id)+'.json').catch(()=>null)
    if(!res?.ok)throw e
    return {game:await res.json(),author:'No Man’s Craft'}
   })
   game={...row.game,id:'p'+id};by=row.author||'No Man’s Craft'
  }
  known.delete(game.id);known.set(game.id,game);makers[game.id]=by
  while(known.size>12)known.delete(known.keys().next().value)
  if(!games.bring([...known.values()].reverse(),'portal',makers).includes(game.id))throw Error('This game doesn’t fit this version of the world')
  return game.id
 }
 function begin(name,id,view){
  // What really happened needs a world of its own, at another place and time.
  if(games.find(name)?.event&&!globalThis.simWorld){page().location.assign('/simulations/'+id);return false}
  if(!games.start(name,view))return false
  if(id&&id!=='draft'&&!globalThis.ownWorld)fetch(endpoint+'/'+encodeURIComponent(id)+'/play',{method:'POST',keepalive:true}).catch(()=>{})
  return true
 }
 const fail=e=>notify(e?.name==='TimeoutError'||e instanceof TypeError?'The list of games can’t be reached right now':e.message,'warning')
 async function play(id){
  try{begin(await fetchGame(id),id)}catch(e){fail(e)}
 }

 // ---- A link that names a game --------------------------------------------
 // It waits until the player stands somewhere the game can begin, and says so
 // once. Another game, or ten minutes, ends the wait.
 let wanted=''
 async function follow(id,view){
  wanted=id
  let name
  try{name=gameList.some(g=>g.id===id)?id:await fetchGame(id)}
  catch(e){await until(()=>started&&!globalThis.voyage?.waiting);wanted='';return fail(e)}
  let told='',ends=performance.now()+600000
  await until(()=>{
   if(performance.now()>ends||games.active)return true
   if(!started||paused||panel||document.hidden||globalThis.voyage?.waiting)return false
   const why=games.why(name)
   if(why&&why!==told&&!globalThis.simWorld){told=why;notify(games.find(name).name+' is ready · '+why)}
   return !why
  })
  wanted=''
  if(performance.now()>ends||games.active)return
  // A reload later on should open the world, not start the game again.
  const at=page().location,left=new URLSearchParams(at.search);if(!globalThis.ownWorld)left.delete('game')
  page().history.replaceState(null,'',at.pathname+(left.size?'?'+left:'')+at.hash)
  begin(name,gameList.some(g=>g.id===id)?'':id,view)
 }
 const until=test=>new Promise(done=>{const t=setInterval(()=>{if(test()){clearInterval(t);done()}},400)})

 // ---- The dial -------------------------------------------------------------
 let sort='played'
 async function open(){
  menu(true);$('menu').close()
  let got
  try{got=await call('?sort='+sort)}catch(e){menu(false);return fail(e)}
  const pick=run=>()=>{menu(false);run()}
  itemDial.show({title:'Games by players',detail:sort==='new'?'Newest first':'Most played first',exit:()=>menu(false),items:[
   ...got.games.map(g=>({name:g.name,note:'By '+g.author+' · '+g.about,art:games.art(g.icon),examples:[],choose:pick(()=>play(g.id))})),
   ...got.games.length>1?[{name:sort==='new'?'Most played':'Newest',note:'Change the order',art:games.art('again'),examples:[],choose:()=>{sort=sort==='new'?'played':'new';open()}}]:[],
   {name:'Make a game',note:'Opens nomanscraft.com/games in a new tab',art:games.art('portal'),examples:[],choose:pick(()=>{if(!page().open('/games#make','_blank'))notify('Open nomanscraft.com/games in your browser to make one')})}
  ]})
 }
 const asked=new URLSearchParams(location.search),id=globalThis.simWorld||asked.get('game')
 if(id&&/^[\w-]{2,40}$/.test(id)&&!(globalThis.voyage?.page&&globalThis.voyage.page!==globalThis))follow(id,asked.get('as')||undefined)
 return {open,play,idOf,get wanted(){return wanted}}
})()
