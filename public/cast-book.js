// Brings a cast of characters into the running game: from the server's tables,
// from a file that ships with the game, or from a draft in this browser. It is
// checked again here, written into the engine's recipes, and that is all it
// takes. Nothing is built, and nothing here touches a save. `/?cast=ID` meets
// every character of a cast. docs/casts.md explains how to write one.
globalThis.castBook=(()=>{
 const draftStore='nmc.castDraft',known=new Map(),coming=new Map()
 // Recipes in the engine, the one unused for longest goes first.
 const slots=new Array(castBody.slots).fill(null)
 const starters=['dinosaurs','beavers','mammals','birds','sealife','reptiles','insects']
 async function read(id){
  if(id==='draft'){
   let cast;try{cast=JSON.parse(localStorage.getItem(draftStore))}catch{}
   if(!cast)throw Error('There is no draft in this browser')
   return cast
  }
  if(!/^[a-z0-9]{2,24}$/i.test(id))throw Error('No cast has this name')
  // The ones that ship with the game work without the server.
  // A slow computer can be busy for longer than that while a game opens, so it asks twice.
  const ask=async()=>{const res=await fetch(starters.includes(id)?'./casts/'+id+'.json':'/api/casts/'+id,{signal:AbortSignal.timeout(12000)});return [res,await res.json().catch(e=>{if(e?.name==='TimeoutError')throw e;return null})]}
  const [res,data]=await ask().catch(e=>{if(e?.name==='TimeoutError')return ask();throw e})
  if(!res.ok||!data)throw Error(data?.error||'These characters can’t be reached right now')
  return id==='everybody'?data:data.cast||data
 }
 function add(id,cast){
  const problems=castCheck.check(cast)
  if(problems.length){console.warn('A cast was refused',problems);throw Error('These characters don’t fit this version of the world')}
  const old=known.get(id);if(old)for(const [i,q] of slots.entries())if(q?.of===old)slots[i]=null
  known.delete(id);const book={id,name:cast.name,about:cast.about||'',changes:cast.things.filter(t=>t.kind==='change'&&t.wild),fixes:cast.things.filter(t=>t.kind==='change'&&t.thing),...castCheck.complete(cast)}
  known.set(id,book);while(known.size>6)known.delete(known.keys().next().value)
  return book
 }
 // An empty one, when the real one is gone.
 const blank=id=>{const book={id,name:id,about:'',things:new Map(),changes:[],fixes:[],learn:()=>null};known.set(id,book);return book}
 // One request, however many ask at once. A draft is always read again.
 function load(id){
  if(known.has(id)&&id!=='draft')return Promise.resolve(known.get(id))
  if(!coming.has(id))coming.set(id,read(id).then(c=>add(id,c)).finally(()=>coming.delete(id)))
  return coming.get(id)
 }
 // Built-in animals that live differently for a while, by the changes in a
 // cast, or as they are again without one. The code and the records for it are
 // only fetched when the first change is asked for.
 const animals=['mammals','birds','sealife','reptiles','insects']
 let kinds=null,altered=null,turn=0
 async function records(){
  if(!globalThis.animalKinds)await new Promise((done,fail)=>{const e=document.createElement('script');e.src='./animal-kinds.js?v=425';e.onload=done;e.onerror=()=>fail(Error('These animals can’t be reached right now'));document.head.append(e)})
  return kinds??=await Promise.all(animals.map(read)).then(casts=>{
   const found=new Map();for(const c of casts)for(const t of c.things)if(t.wild)found.set(t.wild,castCheck.own(c,t.id))
   return species.map(n=>found.get(n))
  })
 }
 // Changes that stand for everybody, also in shared worlds. Every page asks for
 // them once. There are mostly none, and then nothing else is fetched.
 async function everybody(){
  const {cast}=await read('everybody')
  if(!cast?.things?.length)return false
  const problems=castCheck.check(cast);if(problems.length)throw Error(problems[0])
  const own=await records();animalKinds.stand(own,cast.things.filter(t=>t.kind==='change'))
  // A game that began before this arrived keeps its own on top.
  if(altered)animalKinds.set(own,altered.changes)
  wildRules.refresh();return true
 }
 async function alter(book){
  const mine=++turn,changes=book?.changes||[],fixes=typeof room!=='undefined'&&room?[]:book?.fixes||[]
  things.alter(fixes)
  if(fixes.length)notify(book.name+' changes how some things take damage')
  if(!changes.length&&!altered)return false
  try{
   const own=await records()
   if(mine!==turn)return false
   const done=animalKinds.set(own,changes);altered=done.length?book:null;wildRules.refresh()
   if(done.length)notify(done.slice(0,3).join(', ')+(done.length>3?' and '+(done.length-3)+' more':'')+(done.length>1?' live':' lives')+' differently now'+(typeof room!=='undefined'&&room?', but not in a shared world':''))
   return done.length>0
  }catch(e){console.warn('Animals',e);if(mine===turn)notify('That change to the animals does not work: '+e.message,'warning');return false}
 }
 // The type number the engine draws this body by.
 function beast(book,thing){
  const m=alpine.hydro();if(!m?.castRecipe)throw Error('The engine can’t take characters yet')
  let i=slots.findIndex(q=>q&&q.of===book&&q.id===thing.id)
  if(i<0){
   i=slots.findIndex(q=>!q);if(i<0)i=slots.indexOf(slots.reduce((a,b)=>a.used<b.used?a:b))
   slots[i]={of:book,id:thing.id,numbers:castBody.encode(thing.body)}
  }
  slots[i].used=performance.now()
  // The engine may have started again since, so it is written every time.
  new Float32Array(m.memory.buffer,m.castRecipe(i),castBody.size).set(slots[i].numbers)
  return castBody.first+i
 }
 // A thing as a kind of a game (game-cast.js). What the game itself says about
 // the kind comes last and wins. Models are carved by games.js.
 function kind(book,id,own={}){
  const t=book?.things.get(id);if(!t)return null
  // A thing of the screen brings how it looks. The game adds what it shows.
  if(t.screen)return {name:t.name,...own,screen:{...t.screen,...own.screen}}
  // An animal that the engine draws by itself gets its size and feet in games.js.
  if(t.wild){
   const type=gameCheck.find(species,t.wild),def={name:t.name,hp:t.hp,speed:t.speed,turn:t.turn,lasts:t.lasts,group:t.group,hunts:t.hunts,nature:t.nature,drives:t.drives,skills:t.skills,packages:t.packages,feels:t.feels,wants:t.wants,voice:t.voice,lore:t.lore,mind:[{go:'about'}],...own,effects:effects.laid(t.effects,own.effects),look:type<0||gameCheck.swims(type)?'crate':t.wild}
   for(const k of Object.keys(def))if(def[k]===undefined)delete def[k]
   return def
  }
  const size=(own.size??1)*(t.size??1),shape=t.body&&castBody.measure(t.body)
  const def={name:t.name,hp:t.hp,speed:t.speed,turn:t.turn,bounce:.1,fixed:t.fixed,lasts:t.lasts,group:t.group,hunts:t.hunts,nature:t.nature,drives:t.drives,skills:t.skills,packages:t.packages,feels:t.feels,wants:t.wants,voice:t.voice,lore:t.lore,floats:t.floats,keel:t.keel,sail:t.sail,motor:t.motor,heat:t.heat,degrees:t.degrees,mild:t.mild,aboard:t.aboard,steer:t.steer,berths:t.berths,holds:t.holds,...own,effects:effects.laid(t.effects,own.effects),size}
  def.tags=[...new Set([...t.group?[t.group]:[],...t.type?[t.type]:[],...t.packages||[],...own.tags||[]])]
  if(t.kind==='creature'&&!own.fixed&&!t.fixed)def.mind=own.mind||[{go:'about'}]
  if(shape)Object.assign(def,{kg:own.kg??t.kg??shape.kg*size**3,r:own.r??shape.r*size,hover:own.hover??Math.max(.2,.55*shape.tall*size),beast:beast(book,t)})
  else{
   // A model stands on its lowest part unless it says that it floats.
   const low=Math.max(.02,...t.model.parts.map(p=>{const q=Array.isArray(p.size)?p.size:[p.size,p.size,p.size];return (p.turn?Math.max(...q):p.shape==='ring'?2*(p.thick??.06*q[0]):q[2])/2-p.at[2]}))
   Object.assign(def,{kg:own.kg??t.kg??(t.floats||own.floats?undefined:20*size**3),parts:t.model,hover:own.hover??t.hover??low*size,stands:true})
  }
  for(const k of Object.keys(def))if(def[k]===undefined)delete def[k]
  return def
 }
 // A meeting with everyone in a cast, so a new one can be seen at once.
 function meeting(book){
  const all=[...book.things.values()].filter(t=>t.kind!=='part'&&!(t.wild&&(gameCheck.find(species,t.wild)<0||gameCheck.swims(gameCheck.find(species,t.wild))))).slice(0,24),kinds=Object.fromEntries(all.map(t=>[t.id,{look:t.id,name:t.name,...t.screen&&{screen:{}}}])),flat=all.filter(t=>t.screen)
  return {id:'meet',cast:book.id,name:('Meet '+book.name).slice(0,30),note:'Everyone in this cast',intro:'Walk up to them. They live by their own needs.',icon:'camp',solo:true,minutes:30,vars:{score:0},world:{animals:false,weather:false},
   scene:{kinds,place:all.filter(t=>!t.screen).map((t,i)=>({kind:t.id,count:all.length>8?1:t.group==='giant'?1:2,ring:[14+i%3*8,30+i%3*10]}))},
   ...flat.length&&{narrator:{setup:{start:flat.map(t=>({kind:t.id}))}}},
   show:[['Cast',book.name.slice(0,60)]],modes:[{id:'meet',name:'Meet them',note:'No goal'}],results:[{title:'Until next time',text:'They stay in the book.'}]}
 }
 async function meet(id){
  const book=await load(id)
  // One that only changes built-in animals has nobody to meet.
  if(!book.things.size&&(book.changes.length||book.fixes.length))return alter(book)
  games.bring([meeting(book)],'cast');return games.start('meet')
 }
 // A link that names a cast waits until the player stands on open ground.
 const id=new URLSearchParams(globalThis.location?.search||'').get('cast')
 if(id&&!(globalThis.voyage?.page&&globalThis.voyage.page!==globalThis))load(id).then(()=>{
  const ends=performance.now()+600000,t=setInterval(()=>{
   if(performance.now()>ends||games.active)return clearInterval(t)
   if(!started||paused||panel||document.hidden||globalThis.voyage?.waiting)return
   const book=known.get(id);if(!book.things.size&&(book.changes.length||book.fixes.length)){clearInterval(t);alter(book);return}
   games.bring([meeting(book)],'cast');if(!games.why('meet')){clearInterval(t);meet(id)}
  },400)
 }).catch(e=>notify(e?.name==='TimeoutError'||e instanceof TypeError?'These characters can’t be reached right now':e.message,'warning'))
 // Once the world is up, so it never holds up the start.
 if(globalThis.location){const t=setInterval(()=>{if(started&&!document.hidden){clearInterval(t);everybody().catch(e=>console.info('The animals stay as they ship: '+e.message))}},500)}
 return {load,meet,alter,everybody,kind,beast,add,blank,get:id=>known.get(id),starters}
})()
