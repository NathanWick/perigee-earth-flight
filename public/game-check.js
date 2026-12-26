// Reads a game that arrives as data and says exactly what is wrong with it.
// A game can only be numbers, words and lists that games.js already knows, so
// one written from a description can be loaded without a new build. Anything
// unknown is refused by name. The browser and the server run this same file.
// docs/games.md explains the fields.
globalThis.gameCheck=(()=>{
 const looks=['rock','crate','bolt','drone','camp','bell','walker','lantern'],solids=['box','ball','tube','ring','hull'],icons=['hunt','dash','camp','storm','march','market','eyes','hush']
 // Contacts with things a game did not place itself, by what games.js calls them.
 const world=['narrator','player','round','shot','blade','vehicle','part','solid','tree','stump','rock','ore','post','item','person','animal','titan','dragon','timber']
 const facts='who what name other by again team otherTeam friendly damage worth otherWorth kg at speed push seconds lost left free room carrying why outcome cause pet distance id type species sex stage mass antlers points horn trophy label metres kind driver value coins gave got good depth late across up'.split(' ')
 // Empty lands in place of the Earth, in the order of source/blank.h.
 const blanks=['grass','sand','snow','rock','sea']
 // How a person keeps still: at a table, eating there, or down on the ground.
 const poses=['sit','eat','duck']
 const signals='touch stay edge hurt ended taken dropped delivered landed placed ready reached dealt refused fire shot beat animal travel vehicle fell trim mine shape undo place fit square door roof open till plant adopt photo god act chosen entered grown turned cold hot mild blast struck gaze first saw wet dry due event lifted moved afloat aground strike heard swept hooked unhooked release arrived launched flooding sunk'.split(' ')
 // Things that stand on the screen (game-display.js): their sorts, where they
 // sit, which input a control goes in by, and the shapes of a flat picture.
 const display={forms:['stick','slider','button','meter','board','picture'],docks:['top left','top','top right','left','middle','right','bottom left','bottom','bottom right'],
  inputs:['side','forward','walk','none'],flat:['box','ball','line','shape','pixels'],letters:['plain','arcade','serif']}
 // What a person of a game can look like (scene.people). The colours and the
 // names are those of characters.js, which source/test-simulations.mjs compares.
 const person={colours:'skin hair streak iris coat lining shirt trousers boots trim'.split(' '),
  cut:'short ponytail curls bob bun cropped braids swept bald spikes beehive jagged'.split(' '),hat:'none brim knit goggles helmet headset cap hood dome'.split(' '),
  gear:'spear satchel binoculars rope none pack air'.split(' '),face:'any square lean boyish soft clear bright strong calm weathered wise hearty young doll'.split(' '),body:'any man woman'.split(' ')}
 // Plants a kind can grow, by the names in plants.js (source/test-games.mjs compares).
 const greens='Radish,Tomato,Sunflower,Carrot,Lettuce,Corn,Beet,Onion,Garlic,Turnip,Potato,Yam,Pepper,Eggplant,Cucumber,Pumpkin,Melon,Squash,Pea,Bean,Strawberry,Blueberry,Daisy,Poppy,Rice,Wheat,Millet,Cabbage,Tea,Lavender,Reeds,Clipped bush,Flower cushion'.split(',')
 // The forces of nature that anybody can call (forces.js), by the world's own
 // names. The brief ones leave the land as it was. All others change it.
 const strikes=['meteor','nuclear burst','volcano','fire','tsunami','tornado','earthquake','haboob','meteor shower','avalanche','mudslide','hurricane','flood','rain','thunderstorm'],
  brief=['tsunami','tornado','earthquake','haboob','hurricane'],skies={clear:1,overcast:2,rain:3,thunderstorm:4}
 // Sounds that a rule can name (game-sounds.js).
 const sounds=['snap','rustle','creak','whisper','breath','knock','growl','sting','shriek','bell','gate','paper','shatter','crash','propeller','siren','tram','cicada','simmer','clink','tick','fire','ring','steps','snore','roar']
 // Sounds that go on and move along with a thing (hums.js).
 const hums=['propeller','jet','rocket','motor','steam','rotor','band']
 // Fish and whales need water, which actors don't know yet.
 const swims=t=>t===12||t===24||t>=27&&t<=58||t===77||t>=140
 const flies=t=>t===10||t===11||t>=21&&t<=23||t>=79&&t<=86||t>=126&&t<=131
 const find=(species,name)=>typeof name==='string'?species.findIndex(n=>n.toLowerCase()===name.trim().toLowerCase()):-1
 const plain=v=>v!==null&&typeof v==='object'&&!Array.isArray(v),named=/^[A-Za-z][A-Za-z0-9]{0,23}$/
 const has=(o,k)=>Object.prototype.hasOwnProperty.call(o,k)
 // ---- Values. Each takes the value and where it stands, and `bad` hears why
 // it won't do. `ref` answers for '$name', where that is allowed.
 const values=(bad,ref=(v,at)=>bad(at,'can\'t name a number here'))=>{
  const num=(lo,hi,ask)=>(v,at)=>{
   if(ask&&typeof v==='string'&&v[0]==='$')return ref(v,at)
   if(!Number.isFinite(v)||v<lo||v>hi)bad(at,'must be a number from '+lo+' to '+hi+(ask?', or \'$name\'':''))
  }
  const span=(lo,hi)=>(v,at)=>Array.isArray(v)?v.length===2&&v[0]<=v[1]?v.forEach((n,i)=>num(lo,hi)(n,at+'['+i+']')):bad(at,'a range is [low, high]'):num(lo,hi)(v,at)
  const flag=(v,at)=>{if(typeof v!=='boolean')bad(at,'must be true or false')}
  const one=(list,what='one of '+list.join(', '))=>(v,at)=>{if(!list.includes(v))bad(at,'must be '+what)}
  const list=(each,max,min=0)=>(v,at)=>{
   if(!Array.isArray(v)||v.length>max||v.length<min)return bad(at,'must be a list of '+min+' to '+max)
   v.forEach((o,i)=>each(o,at+'['+i+']'))
  }
  const map=(each,max,key=(k,at)=>{if(!named.test(k))bad(at,'"'+k+'" is not a simple name')})=>(v,at)=>{
   if(!plain(v)||Object.keys(v).length>max)return bad(at,'must be an object with at most '+max+' entries')
   for(const [k,o] of Object.entries(v)){key(k,at);each(o,at+'.'+k,k)}
  }
  const shape=(fields,must=[])=>(v,at)=>{
   if(!plain(v))return bad(at,'must be an object')
   for(const k of must)if(!has(v,k))bad(at,k+' is missing')
   for(const [k,o] of Object.entries(v))has(fields,k)?fields[k](o,at+'.'+k):bad(at,'unknown field '+k+'. Known: '+Object.keys(fields).join(', '))
  }
  return {num,span,flag,one,list,map,shape}
 }
 // What lets a thing float, carry people on its floors and be steered. A game's
 // kinds and the things of a cast say it in the same words (afloat.js, decks.js).
 const vessel=bad=>{
  const {num,flag,list,shape}=values(bad),spot=list(num(-250,250),3,3)
  const own=shape({full:num(.02,1),tall:num(.05,60),rooms:num(1,24),walls:num(.05,60),halves:flag}),floats=(v,at)=>v===true||(typeof v==='number'?num(.02,12)(v,at):plain(v)?own(v,at):bad(at,'must be true, or {full, tall, rooms, walls}'))
  return {heat:shape({power:num(-1e3,1e5)},['power']),lamps:list((v,at)=>{list(num(-250,250),4,4)(v,at);if(Array.isArray(v)&&!(v[3]>=.1&&v[3]<=6))bad(at,'the fourth number is how bright it is, .1 to 6')},40,1),degrees:num(-200,3000),mild:list(num(-100,200),2,2),floats,keel:shape({deep:num(.05,20)},['deep']),sail:shape({area:num(.1,5000)},['area']),motor:shape({power:num(.01,1e5)},['power']),aboard:flag,steer:shape({speed:num(.5,40),turn:num(2,180),at:spot}),berths:list(list(num(-360,360),4,2),60,1),holds:num(0,60),berth:num(1,60)}
 }
 const vesselFits=(d,solid,bad,at)=>{
  if(d.aboard&&!solid)bad(at,'aboard needs a model, because its solids are the floors and walls')
  if(d.fixed&&(d.floats!==undefined||d.steer))bad(at,'something fixed neither floats nor is steered')
  for(const k of ['keel','sail','motor'])if(d[k]&&d.floats===undefined)bad(at,k+' is a part of something that floats, so it needs floats')
  if(d.berths&&!d.holds)bad(at,'berths are for what it holds, so it needs holds')
 }
 // One simple solid of a model. Casts (cast-check.js) are held to it too.
 const solidRule=bad=>{
  const {num,flag,one,list,shape}=values(bad)
  const color=(v,at)=>{if(typeof v!=='string'||!/^#[0-9a-f]{6}$/i.test(v))bad(at,'must look like #83f6c4')}
  return (v,at)=>{
   shape({shape:one(solids),at:list(num(-200,200),3,3),size:(o,here)=>(Array.isArray(o)?list(num(.01,400),3,3):num(.01,400))(o,here),turn:list(num(-360,360),3,1),color,under:color,line:num(0,1),sheer:num(0,12),ends:list(num(0,120),3,3),lights:shape({color,gap:num(.3,40),rows:num(1,12),tall:num(.05,4)},['color']),top:num(0,3),thick:num(.005,5),shine:num(0,1),metal:num(0,1),glow:flag,spin:num(-3600,3600)},['shape','size','color'])(v,at)
   if(plain(v)&&has(v,'top')&&v.shape!=='tube')bad(at,'only a tube has a top')
   for(const k of ['under','line','sheer','ends'])if(plain(v)&&has(v,k)&&v.shape!=='hull')bad(at,'only a hull has '+k)
   if(plain(v)&&v.shape==='hull'&&!Array.isArray(v.size))bad(at,'a hull needs a length, a width and a depth')
   if(plain(v)&&has(v,'lights')&&v.shape!=='box'&&v.shape!=='hull')bad(at,'only a box or a hull has rows of windows')
   if(plain(v)&&has(v,'thick')&&v.shape!=='ring')bad(at,'only a ring has a thickness')
  }
 }
 // A flat picture: a few plain shapes, or rows of letters that are pixels.
 // Casts are held to this too. `near` says what else it may be: a name.
 const pictureRule=bad=>{
  const {num,one,list,map,shape}=values(bad),tint=(v,at)=>{if(typeof v!=='string'||!/^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(v))bad(at,'must look like #83f6c4')}
  const spot=list(num(-200,400),2,2),rows=list((v,at)=>{if(typeof v!=='string'||!v.length||v.length>48||/[^\w.]/.test(v))bad(at,'must be up to 48 letters, digits or dots, one for each pixel')},48,1)
  const part=(v,at)=>{
   shape({shape:one(display.flat),at:spot,size:(o,here)=>(Array.isArray(o)?list(num(.01,200),2,2):num(.01,200))(o,here),color:tint,edge:tint,wide:num(.01,40),round:num(0,100),turn:num(-360,360),points:list(spot,40,2),rows,
    colors:map(tint,24,(k,here)=>{if(!/^\w$/.test(k))bad(here,'"'+k+'" must be one letter or digit')})},['shape'])(v,at)
   if(!plain(v))return
   const need={box:['size','color'],ball:['size','color'],line:['points','color'],shape:['points','color'],pixels:['rows','colors']}[v.shape]||[]
   for(const k of need)if(!has(v,k))bad(at,k+' is missing')
   if(v.shape==='pixels'&&Array.isArray(v.rows)&&plain(v.colors))for(const c of new Set(v.rows.join('')))if(c!=='.'&&!has(v.colors,c))bad(at,'"'+c+'" is not in colors. A dot is empty')
  }
  return shape({size:list(num(1,200),2,2),parts:list(part,40,1)},['size','parts'])
 }
 // How something stands on the screen: the `screen` of a kind, or of a record
 // in a cast. `how` tells the game's own names apart, which a cast doesn't know.
 const screenRule=(bad,how={})=>{
  const {num,flag,one,list,shape}=values(bad,how.ref||(()=>{})),many=1e6,tint=(v,at)=>{if(typeof v!=='string'||!/^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(v))bad(at,'must look like #83f6c4')}
  const words=most=>how.text?how.text(most):(v,at)=>{if(typeof v!=='string'||v.length>most)bad(at,'must be text of at most '+most+' characters')}
  const picture=(v,at)=>{if(plain(v))pictureRule(bad)(v,at);else if(!how.picture?.(v))bad(at,'"'+v+'" is no picture of this game (scene.pictures) and no icon. Icons: '+[...icons,...strikes].join(', '))}
  const known=how.names||(()=>{}),inner=shape({
   form:one(display.forms),dock:one(display.docks),shift:list(num(-100,100),2,2),size:(v,at)=>(Array.isArray(v)?list(num(1,200),2,2):num(1,200))(v,at),layer:num(0,9),if:how.iff||(()=>{}),sections:how.sections||list(()=>{},12,1),
   label:words(40),color:tint,paper:tint,ink:tint,round:num(0,50),letters:one(display.letters),clear:flag,picture,knob:picture,
   input:one(display.inputs),way:one(['across','up','round']),sets:known('sets'),range:list(num(-many,many),2,2),stays:flag,rest:num(-1,1),again:num(.05,10),press:flag,
   value:num(-many,many,true),most:num(.01,many,true),of:known('of'),steps:num(2,60),count:num(0,40,true),title:words(40),text:words(200),rows:list((v,at)=>{if(!Array.isArray(v)||v.length!==2)return bad(at,'must be [label, text]');words(24)(v[0],at+'[0]');words(60)(v[1],at+'[1]')},12,1)})
  // Which fields belong to which form, so a slip is told and not passed over.
  const only={knob:['stick','slider'],input:['stick','slider'],sets:['slider'],range:['slider'],stays:['slider'],rest:['slider'],again:['button'],press:['meter','board','picture'],value:['meter'],most:['meter'],of:['meter'],steps:['meter'],count:['picture'],title:['board'],text:['board'],rows:['board'],way:['slider','meter']}
  return (v,at,form=v?.form)=>{
   inner(v,at)
   if(!plain(v))return
   if(!form)return bad(at,'form is missing')
   for(const k of Object.keys(v))if(has(only,k)&&!only[k].includes(form))bad(at,k+' is only for '+only[k].join(' and '))
   if(form==='slider'&&v.way==='round')bad(at+'.way','a slider goes across or up')
   if(form==='slider'&&v.input==='walk'||form==='stick'&&['side','forward'].includes(v.input))bad(at+'.input','a stick goes in by walk, a slider by side or forward')
   if(how.ref){
    if(form==='meter'&&(has(v,'of')===has(v,'value')||has(v,'value')&&!has(v,'most')))bad(at,'a meter needs value and most, or of')
    if(form==='picture'&&!has(v,'picture'))bad(at,'picture is missing')
    if(form==='board'&&!['title','text','rows','picture'].some(k=>has(v,k)))bad(at,'an empty board needs title, text, rows or picture')
    if(has(v,'range')&&!has(v,'sets'))bad(at,'range needs sets, the number it is for')
   }
  }
 }
 function check(game,species=[],cast,worlds){
  const problems=[],bad=(at,text)=>{if(problems.length<40)problems.push(at+': '+text)}
  if(!plain(game))return ['game: must be one object']
  let size=0
  try{size=JSON.stringify(game).length}catch{return ['game: must be plain data']}
  // What really happened ships with the game and may take more room. A visitor
  // can't share a game with an event, so theirs stay small.
  const room=plain(game.event)?60000:40000
  if(size>room)return ['game: larger than '+(room/1000)+',000 characters']
  const scene=plain(game.scene)?game.scene:{},kinds=plain(scene.kinds)?scene.kinds:{},modes=Array.isArray(game.modes)?game.modes:[]
  const vars=new Set([game.vars,...modes.map(m=>m?.set),scene.tally,scene.measures,scene.mine].flatMap(o=>plain(o)?Object.keys(o):[]))
  const tags=new Set(['player',...Array.isArray(scene.player?.tags)?scene.player.tags:[],...Object.entries(kinds).flatMap(([k,d])=>[k,...Array.isArray(d?.tags)?d.tags:[]])])
  // Every layout and target the narrator has, from the game and its modes.
  const plans=[game,...modes].map(o=>o?.narrator).filter(plain),setups=new Set(['start',...plans.flatMap(p=>plain(p.setup)?Object.keys(p.setup):[])])
  const rows=[...Array.isArray(scene.place)?scene.place:[],...plans.flatMap(p=>plain(p.setup)?Object.values(p.setup).flat():[])]
  const parts=plain(game.sections)?game.sections:{}
  const watched=plans.flatMap(p=>Array.isArray(p.watch)?p.watch:[]).filter(plain)
  const spots=new Set(['who','what','here','home','player',...rows.map(p=>p?.name),...watched.filter(q=>has(q,'at')||has(q,'near')).map(q=>q.name),...Object.keys(plain(game.spots)?game.spots:{})])
  // A force that is called stands in the game as a thing without a body. Its
  // sort and its own name are its tags, and a place that goes where it goes.
  const called=callsIn(game)
  for(const k of called.flatMap(o=>[o.strike,o.name]))if(typeof k==='string'){tags.add(k);spots.add(k)}

  // ---- Values. Each takes the value and where it stands.
  const text=(max,tokens)=>(v,at)=>{
   if(typeof v!=='string'||v.length>max)return bad(at,'must be text of at most '+max+' characters')
   if(tokens)for(const [,k] of v.matchAll(/\{(\w+)\}/g))if(!vars.has(k)&&!facts.includes(k)&&!['left','gain','time'].includes(k))bad(at,'{'+k+'} is not a number of the game or a field of a signal')
  }
  const ref=(v,at)=>{if(!vars.has(v.slice(1)))bad(at,v+' is not in vars')}
  const {num,span,flag,one,list,map,shape}=values(bad,ref)
  const name=(v,at)=>{if(typeof v!=='string'||!named.test(v))bad(at,'must be a simple name of letters and digits')}
  const tag=(v,at)=>{if(!tags.has(v))bad(at,'nothing in this game is called "'+v+'"')}
  const kind=(v,at)=>{if(typeof v!=='string'||!has(kinds,v))bad(at,'no kind "'+v+'"')}
  const place=(v,at)=>{if(!spots.has(v))bad(at,'no place "'+v+'"')}
  const team=text(24),many=1e6
  // A thing of the screen has no place in the world, and nothing meets it.
  const onScreen=d=>plain(d)&&has(d,'screen'),pictures=plain(scene.pictures)?scene.pictures:{}
  const models=plain(scene.models)?scene.models:{},people=plain(scene.people)?scene.people:{}
  const beast=(v,at)=>{
   if(looks.includes(v)||typeof v==='string'&&(has(models,v)||has(people,v)))return
   // One of the cast. Without the cast at hand, any simple name may be one.
   if(typeof v==='string'&&game.cast!==undefined&&(cast?cast.has(v):named.test(v)))return
   const t=find(species,v)
   if(t<0)bad(at,'"'+v+'" is not '+looks.join(', ')+', a model or a person of this game'+(game.cast!==undefined?', one of its cast':'')+' or the exact name of an animal in the game')
   else if(swims(t))bad(at,v+' lives in water, which game actors can\'t use yet')
  }

  // ---- Tests and amounts, as gameRun reads them.
  const limits=shape({min:num(-many,many,true),max:num(-many,many,true),above:num(-many,many,true),below:num(-many,many,true)})
  const single=(v,at)=>{if(typeof v==='string'){if(v[0]==='$')ref(v,at);else if(v.length>40)bad(at,'too long')}else if(typeof v!=='boolean'&&!Number.isFinite(v))bad(at,'must be text, a number, or true or false')}
  const test=(v,at)=>plain(v)?limits(v,at):Array.isArray(v)?list(single,20,1)(v,at):single(v,at)
  const when=(v,at)=>map((o,here,k)=>{
   if(!facts.includes(k))bad(here,'no signal has this field')
   test(o,here)
   if(k==='who'||k==='what')for(const q of [o].flat())if(typeof q==='string'&&!tags.has(q)&&!world.includes(q)&&find(species,q)<0)bad(here,'nothing is called "'+q+'"')
  },12)(v,at)
  const iff=map((o,here,k)=>{if(!vars.has(k))bad(here,'not in vars');test(o,here)},12)
  const amount=(v,at)=>{
   if(plain(v))return map((n,here,k)=>{if(!facts.includes(k))bad(here,'no signal has this field');num(-many,many)(n,here)},6)(v,at)
   if(typeof v==='string')return v[0]==='$'?ref(v,at):facts.includes(v)?undefined:bad(at,'"'+v+'" is not a field of a signal')
   num(-many,many)(v,at)
  }
  const sums=map((o,here,k)=>{if(!vars.has(k))bad(here,'not in vars');Array.isArray(o)&&o.length?span(-many,many)(o,here):amount(o,here)},12),gauge=(v,at)=>{if(!vars.has(v))bad(at,'"'+v+'" is not in vars')}
  const side=one(['who','what']),up=span(-50,200),ring=(v,at)=>Array.isArray(v)?span(0,400)(v,at):bad(at,'must be [near, far]')
  const pilot=(v,at)=>{if(v==='player')return;tag(v,at);if(!Object.entries(kinds).some(([k,d])=>onScreen(d)&&(k===v||d.tags?.includes?.(v))))bad(at,'"'+v+'" is not a stick or a slider of this game')}
  const routes=plain(scene.courses)?scene.courses:{},line=(v,at)=>{if(typeof v!=='string'||!has(routes,v))bad(at,'no course "'+v+'" in scene.courses')}
  const wish=shape({along:line,match:tag,turn:one(['back']),step:num(0,60,true),after:num(0,600),steps:one([true]),seek:tag,flee:tag,go:one(['home','on','about','rest','noise']),steer:pilot,to:one(['place']),if:one(['full','carrying','room','seen','unseen','heard','unheard']),within:num(.5,1000),speed:num(0,60,true),pull:num(0,20),stop:num(0,60),team:one(['own','other'])})
  const mind=list((v,at)=>{wish(v,at);if(plain(v)&&['along','seek','flee','go','match','turn','steer'].filter(k=>has(v,k)).length!==1)bad(at,'needs one of along, seek, flee, go, match, turn or steer');else if(has(v,'steps')&&!has(v,'seek'))bad(at+'.steps','goes with seek')
   if(plain(v)&&v.to==='place'&&!plans.some(p=>p.field?.width))bad(at,'to:place needs a field with a width in the narrator')
   if(plain(v)&&has(v,'to')&&!has(v,'steer'))bad(at,'to is only for steer')
   if(plain(v)&&has(v,'turn')&&!plans.some(p=>plain(p.field)))bad(at,'turning back needs a field in the narrator')},8)

  // ---- What belongs to whom, and how it changes hands.
  const deals=plain(scene.deals)?scene.deals:{},goods=new Set([scene.player,...Object.values(kinds)].flatMap(d=>plain(d)?[d.has,d.room,d.makes]:[]).concat(scene.goods).concat(Object.values(deals).flatMap(d=>['who','what'].flatMap(q=>plain(d?.[q])?Object.values(d[q]):[]))).flatMap(o=>plain(o)?Object.keys(o):[]))
  const stock=(each=num(0,many))=>map(each,12),pile=map(num(0,many,true),12),hands={has:stock(),room:stock()}
  const party=(v,at)=>{
   shape({gives:pile,gets:pile,left:pile,lost:pile})(v,at)
   if(plain(v)&&plain(v.lost))for(const [k,n] of Object.entries(v.lost))if(!(n<=v.gives?.[k]))bad(at,'loses more '+k+' than it gives')
  },bargain=shape({part:flag,every:num(.5,600),who:party,what:party})
  const good=(v,at)=>{if(!goods.has(v))bad(at,'nobody has "'+v+'"')}

  // ---- What a rule may do. One verb each.
  // What it gives and gets, by the table in effects.js.
  const powers=(v,at)=>effects.check(v,at,bad)
  const turn=shape({lit:num(0,1),team,hp:num(1,many),mind,kind,effects:powers,learn:name,forget:name})
  const whom=(v,at)=>{if(!['who','what'].includes(v)&&!tags.has(v))bad(at,'must be who, what or something of this game')},off3=list(num(-250,250),3,3)
  const verbs={
   setup:{setup:(v,at)=>{if(!setups.has(v))bad(at,'no setup "'+v+'"')},after:num(0,600,true)},
   spawn:{spawn:kind,count:num(0,12,true),at:place,ring,steep:num(.02,2),up,spread:num(0,60),speed:span(0,300),flat:flag,aim:one(['ray','player','near','ahead']),after:num(0,600,true),keep:list(one(['motion','team','credit']),3),team,by:team,any:tag},
   harm:{harm:side,by:amount},remove:{remove:side},leak:{leak:whom,at:off3,size:num(.001,2000,true),long:num(0,400)},lower:{lower:whom,by:num(-200,200,true),speed:num(.05,10,true)},take:{take:side,for:whom,berth:num(1,60,true)},drop:{drop:(v,at)=>{if(!['who','what'].includes(v)&&!tags.has(v))bad(at,'must be who, what or something of this game')}},deliver:{deliver:side},push:{push:side,by:num(-many,many,true)},
   deal:{deal:(v,at)=>{if(!has(deals,v))bad(at,'no deal "'+v+'"')},from:one(['who','what','player']),with:one(['who','what','player']),times:num(1,100,true)},
   warm:{warm:(v,at)=>{if(!['who','what'].includes(v)&&!tags.has(v))bad(at,'nobody of this game is called "'+v+'"')},by:num(-3000,3000,true)},
   feel:{feel:(v,at)=>{if(!['who','what'].includes(v)&&!tags.has(v))bad(at,'nobody of this game is called "'+v+'"')},what:name,by:num(-1,1,true)},
   change:{change:side,to:turn},all:{all:tag,to:turn},
   urge:{urge:(v,at)=>{if(!['who','what'].includes(v)&&!tags.has(v)&&find(species,v)<0)bad(at,'nobody is called "'+v+'"')},to:wish,for:num(1,3600,true)},
   event:{event:text(40,true),what:text(160,true),why:text(120,true),at:place,r:num(0,400),seconds:num(3,900,true),tone:one(['good','bad','']),over:flag},
   strike:{strike:one(strikes),name,at:(o,here)=>Array.isArray(o)?list(num(-20000,20000),2,2)(o,here):place(o,here),ring:span(0,5000),power:num(1,5,true),toward:place,heading:num(0,360),pace:num(0,80),wide:num(.05,12,true),follows:tag,fall:num(3,60),high:num(20,2000),reach:num(100,900),fuse:num(3,600),kilotons:num(1,50000),life:num(5,600,true),harm:num(0,many,true),push:num(0,60,true),after:num(0,600,true)},
   calm:{calm:(o,here)=>{if(o!=='strike'&&!called.some(q=>q.strike===o||q.name===o))bad(here,'must be strike for all, or the sort or name of one that this game calls')}},
   sky:{sky:(v,at)=>{if(typeof v!=='string'||!/^#[0-9a-f]{6}$/i.test(v))bad(at,'must look like #c8401a')},from:num(-360,360),share:num(0,1,true),light:num(.05,2,true),over:num(0,600,true),after:num(0,600,true)},
   dim:{dim:num(0,1,true),over:num(0,30,true),after:num(0,600,true),tint:(v,at)=>{if(typeof v!=='string'||!/^#[0-9a-f]{6}$/i.test(v))bad(at,'must look like #83f6c4')}},
   burn:{burn:num(0,1),over:num(1,900,true)},
   hook:{hook:(v,at)=>{if(v!=='who')tag(v,at)},to:tag},unhook:{unhook:(v,at)=>{if(v!=='who')tag(v,at)}},
   grow:{grow:(v,at)=>{if(!['who','what'].includes(v))tag(v,at)},to:num(.02,60,true),by:num(.02,60,true)},
   noise:{noise:place,loud:num(0,400,true)},
  bring:{bring:tag,at:place,away:(v,at)=>{if(!tags.has(v))place(v,at)},ring,arc:list(num(-360,360),2,2),hidden:flag,after:num(0,600,true)},
  look:{look:(v,at)=>{if(!['who','what'].includes(v)&&!tags.has(v)&&!spots.has(v))bad(at,'nothing is called "'+v+'"')},up:num(-20,20)},
  voice:{voice:one(sounds),at:(v,at)=>{if(!tags.has(v))place(v,at)},ring,after:num(0,600,true)},
   board:{board:(v,at)=>{if(!Object.entries(kinds).some(([k,d])=>d?.aboard&&(k===v||d.tags?.includes?.(v))))bad(at,'no kind "'+v+'" with aboard')},at:off3,facing:num(0,360)},cut:{cut:text(20),at:list(num(-4000,4000),2,2),title:text(60,true),text:text(200,true),after:num(0,600,true)},
   blast:{blast:place,size:num(1,150,true),harm:num(0,many,true),push:num(0,60,true),spares:tag,after:num(0,600,true)}}
  // What only some of the forces know.
  const only={pace:['tornado'],wide:['tornado'],follows:['tornado'],toward:['tornado','hurricane','haboob'],heading:['tornado','hurricane','haboob'],fall:['meteor','nuclear burst'],life:['tornado','hurricane','tsunami','flood','rain','thunderstorm'],push:['meteor','nuclear burst','volcano'],reach:['tsunami']}
  const force=(v,at)=>{
   for(const [k,list] of Object.entries(only))if(has(v,k)&&!list.includes(v.strike))bad(at+'.'+k,'is only for '+list.join(', '))
   if(has(v,'toward')&&has(v,'heading'))bad(at,'needs either toward or heading')
   if(has(v,'name')&&(strikes.includes(v.name)||has(kinds,v.name)||v.name==='strike'))bad(at+'.name','this name is already taken')
  }
  const deed=(v,at)=>{
   // A blast and a force say how hard they harm and push. Those words are verbs too.
   const verb=plain(v)&&(has(v,'blast')?['blast']:has(v,'strike')?['strike']:Object.keys(verbs).filter(k=>has(v,k)))
   if(!verb||verb.length!==1)return bad(at,'needs exactly one of '+Object.keys(verbs).join(', '))
   shape(verbs[verb[0]])(v,at)
   if(has(v,'urge')&&!tags.has(v.urge)&&!['who','what'].includes(v.urge)&&!v.to?.seek)bad(at,'a real animal can only be sent to something, with seek')
   if(has(v,'strike'))force(v,at)
   if(['high','fuse','kilotons'].some(k=>has(v,k))&&(v.strike!=='nuclear burst'||!has(v,'high')||!has(v,'fuse')))bad(at,'high and fuse belong together, to a nuclear burst, and kilotons goes with them')
   if(has(v,'cut')){const from=Date.parse(game.event?.date),to=Date.parse(v.cut);if(!plain(game.event))bad(at,'a cut to a later hour needs a simulation: say with event what really happened');else if(!/^\d{4}-\d\d-\d\dT\d\d:\d\dZ$/.test(v.cut)||!(to>from&&to-from<=(game.event.ago?3660:7)*86400000))bad(at,'cut is a later moment, at most a week after the event, like 1953-03-17T14:30Z, or ten years when it was long ago')}
   if(has(v,'burn')&&!scene.town)bad(at,'needs a town in the scene')
  }
  const section=(v,at)=>{if(typeof v!=='string'||!has(parts,v))bad(at,'no section "'+v+'"')}
  const question=shape({name:text(30),face:(v,at)=>{if(!has(people,v))bad(at,'nobody in scene.people is called "'+v+'"')},text:text(240,true),choices:(v,at)=>{
   list(shape({say:text(60,true),value:single,if:iff},['say','value']),8,1)(v,at)
   if(Array.isArray(v)&&v.length&&v.every(c=>plain(c?.if)))bad(at,'one choice must have no if, or nobody could answer')
  }},['text','choices'])
  const rules=list((v,at)=>{
   shape({go:section,ask:question,on:(o,here)=>(Array.isArray(o)?list(one(signals),6,1):one(signals))(o,here),when,if:iff,add:sums,set:sums,max:sums,time:amount,
    every:(o,here)=>{shape({metres:num(.5,many),seconds:num(.2,many,true)})(o,here);if(plain(o)&&Object.keys(o).length!==1)bad(here,'needs one of metres or seconds')},
    say:text(120,true),pop:text(24,true),tone:one(['good','bad','']),more:flag,wait:num(0,3600,true),sound:(o,here)=>(typeof o==='string'?one(sounds):Array.isArray(o)?list((n,q)=>n===0||num(60,2000)(n,q),12,1):num(60,2000))(o,here),do:list(deed,16,1)},['on'])(v,at)
   if(!plain(v))return
   for(const q of [v.when?.value].flat())if([v.on].flat().every(n=>n==='due'||n==='dry'||n==='wet')&&typeof q==='string'&&!watched.some(w=>w.name===q))bad(at,'nothing in watch is called "'+q+'"')
   if([v.on].flat().includes('beat')&&!v.every&&!v.wait)bad(at,'a rule on beat needs every, or it answers five times a second')
   if([v.on].flat().some(n=>['touch','stay'].includes(n))&&!v.when?.who&&!v.when?.what)bad(at,'a rule on touch or stay needs who or what in when')
  },plain(game.event)?80:40)
  const row=(v,at)=>{if(!Array.isArray(v)||v.length!==2)return bad(at,'must be [label, text]');text(24)(v[0],at+'[0]');text(60,true)(v[1],at+'[1]')}
  const show=list(row,5,1),end=list(shape({if:iff},['if']),8),results=list(shape({if:iff,title:text(40),text:text(160,true),tone:one(['good','bad',''])},['title','text']),10,1)
  // ---- What a section sets: buttons, the screen, the camera and the laws.
  const tools=['hoe','seeds','tin','pick','eat','sip'],crop=one(greens)
  const acts=list(shape({id:name,name:text(30,true),near:(v,at)=>[v].flat().forEach(q=>tag(q,at)),within:num(.2,60),when,if:iff,wait:num(0,600),tool:one(tools),seed:crop},['id','name']),16)
  const paint=(v,at)=>{if(typeof v!=='string'||!/^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(v))bad(at,'must look like #83f6c4')}
  const screen=shape({bare:flag,quiet:num(0,60),world:list(one(['map','tools','readouts']),3),card:flag,color:paint,paper:paint,ink:paint,bars:list(shape({name:text(20,true),value:num(-many,many,true),most:num(.01,many,true),color:paint},['name','value','most']),4)})
  // A seat rides along on a thing or stands at a place: metres right, ahead, up.
  const perch=(v,at)=>{if(!tags.has(v)&&!spots.has(v))bad(at,'nothing is called "'+v+'"')},off=list(num(-60,60),3,3)
  const view=(v,at)=>{shape({from:one(['above','behind','eyes','seat']),on:perch,at:off,distance:num(2,30),tilt:num(-80,60),lens:num(15,90),follows:(v,at)=>v==='turn'||flag(v,at)},['from'])(v,at);if(plain(v)&&v.follows&&!has(v,'on'))bad(at,'follows needs a thing in on');if(plain(v)&&(v.from==='seat'&&!has(v,'on')||has(v,'on')&&!['seat','behind'].includes(v.from)))bad(at,'a seat says what it is on, and behind may');if(plain(v)&&v.from==='above'&&!(v.tilt<=-20))bad(at,'from above needs a tilt of -20 to -80, looking down')}
  const physics=shape({gravity:num(.05,4),pace:num(.2,3,true),jump:num(0,3,true),top:num(.5,40,true),eye:num(.15,1.72),drag:num(0,5),wind:list(num(-30,30),2,2),bounce:num(0,1),degrees:num(-150,500),world:one(['all','ground','none'])})
  // ---- The narrator: layouts, and how many there should always be.
  const creature=(v,at)=>{if(find(species,v)<0)bad(at,'no animal "'+v+'"')}
  const fields={kind:(v,at)=>v==='player'||kind(v,at),move:list(num(-60,60,true),3,2),animal:creature,when,name,at:list(num(-4000,4000),3,2),near:place,ring,level:flag,arc:list(num(-360,360),2,2),otherwise:ring,steep:num(.02,2),up,count:num(0,40,true),most:num(1,40),rack:num(1,8),grid:list(num(1,20),2,2),gap:num(.02,60),rise:num(0,20),turn:num(-360,360),speed:span(0,60),team,by:team,home:place,berth:num(1,60),on:(v,at)=>{if(!Object.entries(kinds).some(([k,d])=>d?.aboard&&(k===v||d.tags?.includes?.(v))))bad(at,'no kind "'+v+'" with aboard')},aboard:(v,at)=>{if(!Object.entries(kinds).some(([k,d])=>d?.aboard&&d.holds&&(k===v||d.tags?.includes?.(v))))bad(at,'no kind "'+v+'" with aboard and holds')}}
  // ---- Models: what a game's own things look like, as simple solids.
  const solid=solidRule(bad)
  const model=shape({parts:list(solid,80,1)},['parts'])
  const site=shape({find:one(['water']),name,within:num(20,600),reach:num(0,100)},['find','name'])
  const lone=(v,at)=>{
   if(!plain(v))return
   if(has(v,'kind')===has(v,'animal'))bad(at,'needs either kind or animal')
   if(has(v,'otherwise')&&!(has(v,'ring')&&has(v,'near')))bad(at,'otherwise needs ring and near')
   if(has(v,'when')&&!has(v,'animal'))bad(at,'when only chooses among animals')
   if(has(v,'animal')&&!has(v,'ring'))bad(at,'an animal needs a ring')
   if(onScreen(kinds[v.kind])){
    for(const k of Object.keys(v))if(!['kind','count','team','by'].includes(k))bad(at,k+' is a matter of the world, and '+v.kind+' stands on the screen')
    return true
   }
   if(has(v,'rack')&&has(v,'grid')||plain(v)&&Array.isArray(v.grid)&&v.grid[0]*v.grid[1]>40)bad(at,'a pattern has at most 40 pieces')
  }
  const layout=list((v,at)=>{if(plain(v)&&has(v,'find'))return site(v,at);shape(fields)(v,at);if(lone(v,at))return;if(plain(v)&&['at','ring','aboard'].filter(k=>has(v,k)).length!==1)bad(at,'needs one of at, ring or aboard')
   if(plain(v)&&has(v,'on')&&!has(v,'at'))bad(at,'on needs at, a place of it')
   if(plain(v)&&has(v,'aboard')&&!has(v,'kind'))bad(at,'only a kind can start aboard')
   if(plain(v)&&has(v,'berth')&&!has(v,'aboard'))bad(at,'berth is a place aboard, so it needs aboard')},plain(game.event)?100:40)
  const target=(v,at)=>{
   const {at:spot,name:_,aboard,berth,rack,grid,gap,rise,...rest}=fields
   shape({...rest,after:num(3,600,true),hidden:flag},['count'])(v,at)
   if(lone(v,at))return bad(at,'only things of the world are kept up. Lay this one in setup')
   if(plain(v)&&!has(v,'ring')&&!has(v,'near'))bad(at,'needs ring or near')
  }
  // How far the player can go, and what they can do. Unlisted controls are off.
  const field=(v,at)=>{
   shape({radius:num(5,400),width:num(6,400),ahead:num(4,400),behind:num(0,400),face:one(['uphill','flat','woods']),facing:num(0,360)})(v,at)
   if(plain(v)&&has(v,'radius')===(has(v,'width')&&has(v,'ahead')))bad(at,'needs either radius, or width and ahead')
  }
  const swing=(v,at)=>v===true||span(-180,180)(v,at)
  const controls=shape({side:flag,forward:flag,turn:swing,tilt:swing,run:flag,jump:flag,use:flag,tools:flag,roam:flag})
  // Invisible things that wait: at a place, or for a time.
  const post=(v,at)=>{
   shape({name,at:list(num(-3e7,3e7),2,2),near:place,r:num(.5,400),within:num(10,20000),lasts:num(1,1440),hour:num(0,23.99),
    date:(d,here)=>{if(typeof d!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\dZ$/.test(d)||!Number.isFinite(Date.parse(d)))bad(here,'must look like 1941-12-07T17:48Z')}},['name'])(v,at)
   if(plain(v)&&(has(v,'at')||has(v,'near'))+has(v,'date')+has(v,'hour')!==1)bad(at,'needs one of at, near, date or hour')
  }
  const narrator=shape({setup:map(layout,plain(game.event)?32:8),keep:list(target,8),watch:list(post,40),field,controls})
  // What the screen adds: the way to go, points in a row, medals and advice.
 const guide=list((v,at)=>{
   shape({to:(o,here)=>[o].flat().forEach(q=>{if(!tags.has(q)&&!spots.has(q)&&find(species,q)<0)bad(here,'nothing is called "'+q+'"')}),when,if:iff,say:text(30),tone:one(['good','bad','']),count:num(1,6),within:num(1,1000),close:num(0,200),near:place,edge:flag,more:flag},['to'])(v,at)
   if(plain(v)&&Array.isArray(v.to)&&(!v.to.length||v.to.length>8))bad(at+'.to','names 1 to 8 things')
  },8,1)
  const extras={guide,chain:shape({seconds:num(.2,120),most:num(2,10)},['seconds','most']),nudge:shape({after:num(10,600),say:list(text(120,true),6,1)},['after','say']),
   medals:(v,at)=>{list(num(1,many),3,1)(v,at);if(Array.isArray(v)&&v.some((n,i)=>i&&n<=v[i-1]))bad(at,'each must be higher than the one before')}}
  // A camera instead of a body, and how a game opens and frames the picture.
  const camera=shape({at:list(num(-400,400),3,3),reach:num(10,1500),high:num(2,600),seats:list(shape({name:text(30),on:perch,at:list(num(-250,250),3,3)},['name','on']),8,1)})
  const point=list(num(-600,600),3,3),distant=list(num(-4000,4000),3,3),aim=(v,at)=>Array.isArray(v)?distant(v,at):perch(v,at)
  const cinema=shape({bars:flag,lens:num(25,90),light:num(.5,3),shots:list(shape({from:point,to:point,look:aim,seconds:num(1,20),title:text(60),text:text(220)},['from','look','seconds']),8,1)})
  // Where on Earth a game is played, and points on the real map with a name.
  const globe=(v,at)=>{
   list(num(-180,180),2,2)(v,at)
   if(Array.isArray(v)&&!(Math.abs(v[0])<=80))bad(at,'is [latitude, longitude], at most 80 degrees north or south')
  }
  const reach=(v,at)=>{
   globe(v,at);const o=game.place?.at
   if(!Array.isArray(o)||!Array.isArray(v))return
   const km=111.2*Math.hypot(v[0]-o[0],(v[1]-o[1])*Math.cos(o[0]*Math.PI/180))
   if(!(km<=20))bad(at,'is '+Math.round(km)+' km from the place of the game. At most 20')
  }
  const event=(v,at)=>{
   shape({name:text(60),on:one(['earth','moon']),date:(d,here)=>{if(typeof d!=='string'||!/^-?\d{4,6}-\d\d-\d\dT\d\d:\d\dZ$/.test(d)||!Number.isFinite(Date.parse(d))||Date.parse(d)<Date.UTC(1800,0)||Date.parse(d)>=Date.UTC(2100,0))bad(here,'must look like 1925-03-18T20:35Z, between 1800 and 2099')},
    at:list(num(-180,180),2,2),place:text(60),when:text(60),ago:num(1000,3e8),land:list(num(-180,180),2,2),weather:one(Object.keys(skies)),about:text(500),facts:list(text(240),8,1),sources:list(shape({name:text(60),link:(q,where)=>typeof q==='string'&&/^https:\/\/[^\s"<>]{4,200}$/.test(q)||bad(where,'must be an address that begins with https')},['name','link']),6,1)},['name','date','at','place','about','facts','sources'])(v,at)
   if(plain(v)&&has(v,'ago')&&!v.when)bad(at,'needs when, such as "About 66 million years ago, in spring", because ago has no calendar')
   if(plain(v)&&Array.isArray(v.land)&&!(Math.abs(v.land[0])<=80))bad(at+'.land','is [latitude, longitude], at most 80 degrees north or south')
   if(plain(v)&&Array.isArray(v.at)&&!(Math.abs(v.at[0])<=80))bad(at+'.at','is [latitude, longitude], at most 80 degrees north or south')
  }
  // One number that the picture and the ears follow: heartbeat, then static.
  const nerves=shape({value:num(0,many,true),most:num(.01,many,true)},['value','most'])
  const own={acts,screen,view,physics,nerves}
  // A town for the scene, in metres east and north of where it happened.
  const way=list(list(num(-9000,9000),3,3),40,2),town=(v,at)=>{
   shape({reach:num(80,4000),blend:num(40,3000),level:num(1,400),middle:list(num(-6000,6000),2,2),turn:num(-180,180),block:list(num(24,200),2,2),lane:num(2,20),deep:num(1,60),sea:flag,houses:num(0,1),ground:paint,seed:num(1,65000),grip:num(5,100),rivers:list(way,12),roads:list(way,24),clear:list(list(num(-9000,9000),3,3),40)},['reach'])(v,at)
   if(!plain(v))return
   if(!plain(game.event))bad(at,'a town needs a simulation: say with event what really happened')
   for(const k of ['rivers','roads'])if(Array.isArray(v[k])&&v[k].reduce((n,w)=>n+(Array.isArray(w)?w.length-1:0),0)>96)bad(at+'.'+k,'has more than 96 stretches')
  }
  const mode=shape({aboard:shape({on:(v,at)=>{if(!Object.entries(kinds).some(([k,d])=>d?.aboard&&(k===v||d.tags?.includes?.(v))))bad(at,'no kind "'+v+'" with aboard')},at:list(num(-250,250),3,3),facing:num(0,360)},['on','at']),...extras,acts,physics,nerves,narrator,id:name,name:text(30),note:text(90),camera,cinema,set:map(num(-many,many),24),rules,show,end,results},['id','name','note'])
  const tint=(v,at)=>{if(typeof v!=='string'||!/^#[0-9a-f]{6}$/i.test(v))bad(at,'must look like #83f6c4')}
  const folk=shape({...Object.fromEntries(person.colours.map(k=>[k,tint])),...Object.fromEntries(['cut','hat','gear','face','body'].map(k=>[k,one(person[k])])),beard:num(0,1),build:num(0,1),height:num(.4,1.2),belly:num(0,1),hem:num(0,1),smile:num(0,1),head:num(.8,2.4),eyes:num(.7,1.6),legs:num(.5,1.2),shoulders:num(.7,1.4)})
  const standing=screenRule(bad,{ref,text:most=>text(most,true),iff,picture:v=>typeof v==='string'&&(has(pictures,v)||icons.includes(v)||strikes.includes(v)),
   names:k=>k==='sets'?(v,at)=>{if(!vars.has(v))bad(at,'"'+v+'" is not in vars')}:(v,at)=>{if(!tags.has(v)||onScreen(kinds[v]))bad(at,'nothing in the world of this game is called "'+v+'"')},
   sections:list((v,at)=>section(v,at),12,1)})
  const seen={name:text(30),tags:list(name,8),look:(v,at)=>{if(typeof v!=='string'||game.cast===undefined||!(cast?cast.has(v):named.test(v)))bad(at,'a thing of the screen has its look in screen, or names one of its cast')},
   screen:(v,at,k)=>standing(v,at),hp:num(.1,many),worth:num(-many,many),life:span(.05,3600),team,by:team,effects:powers,grows:shape({into:kind,after:num(.2,3600,true)},['into','after'])}
  const glass=(v,at)=>{
   const lent=has(v,'look'),q=lent&&plain(v.screen)&&!v.screen.form
   shape({...seen,screen:q?(o,here)=>screenRule((p,why)=>/ is only for /.test(why)||bad(p,why),{text:most=>text(most,true),iff,picture:n=>has(pictures,n)||icons.includes(n)||strikes.includes(n),names:()=>()=>{}})(o,here,'board'):seen.screen},['name'])(v,at)
  }
  const def=shape({name:text(30),tags:list(name,8),look:beast,size:num(.05,12),r:num(.05,20),kg:num(.01,5e8),hp:num(.1,many),damage:num(0,many),worth:num(-many,many),
   speed:num(0,60),turn:num(0,60),bounce:num(0,1),spin:span(0,20),life:span(.05,3600),weight:num(-2,5),hover:num(0,60),rests:num(0,2),plant:shape({of:crop,grown:num(0,1),size:num(.2,3),rows:list(num(1,4),2,2),gap:num(.1,2),up:num(-1,2),droop:num(0,.9)},['of']),faces:one(['near','ahead']),fixed:flag,lasts:flag,solid:flag,pose:one(poses),ghost:flag,breaks:flag,bound:flag,flies:one(['wings','thrust']),hums:one(hums),loud:num(.1,5),carried:flag,inside:flag,smokes:(v,at)=>typeof v==='number'?num(0,1)(v,at):shape({thick:num(.05,1),high:num(2,900),wide:num(.3,60),oil:flag,fire:flag,at:list(num(-200,200),3,3)})(v,at),coasts:shape({rub:num(0,1),drag:num(0,.1),turn:num(0,5),grip:num(0,20),brake:num(0,20),push:num(0,10)}),hangs:shape({reach:num(2,200,true),reel:num(0,30),short:num(1,100),push:num(0,30),drag:num(0,.1),color:paint,marks:tag,steady:num(0,5)}),whirls:shape({wide:num(.1,40),high:num(.1,80),pace:num(0,60)}),hears:num(0,20,true),grip:num(0,200),sight:num(1,400),
   ...vessel(bad),...hands,effects:powers,feels:()=>{},wants:()=>{},makes:stock(shape({every:num(.5,600),count:num(1,many)},['every'])),shows:list(good,3,1),grows:shape({into:kind,after:num(.2,3600,true)},['into','after']),turns:list(shape({above:num(-200,3000),below:num(-200,3000),into:kind,takes:num(0,5000)},['into']),4,1),team,by:team,passes:list(tag,12),paint:num(0,0xffffff),mark:text(30),markFrom:num(0,1000),markUp:num(0,30),markColor:(v,at)=>{if(!/^#[0-9a-f]{6}$/i.test(v))bad(at,'must look like #83f6c4')},mind},['name','look'])
  // A line of points in time: [right, ahead, up, seconds], or a speed for all.
  const course=(v,at)=>{
   shape({points:list(list(num(-20000,20000),4,3),40,2),speed:num(.2,1000),loop:flag,rest:one(['start','end','both'])},['points'])(v,at)
   if(!plain(v)||!Array.isArray(v.points))return
   const timed=v.points.filter(q=>Array.isArray(q)&&q.length===4)
   if(has(v,'speed')?timed.length:timed.length!==v.points.length)bad(at,'needs either speed, or seconds as the fourth number of every point')
   else if(timed.some((q,i)=>i&&!(q[3]>timed[i-1][3])))bad(at,'each point must come later than the one before')
   if(v.loop&&!has(v,'speed'))bad(at,'a loop needs speed')
   if(v.loop&&has(v,'rest'))bad(at,'a loop never rests')
   v.points.forEach((q,i)=>{if(Array.isArray(q)&&!(q[2]>=-1))bad(at+'.points['+i+']','is below the ground')})
  }
  const being=(v,at)=>{def(v,at);if(plain(v))weighing.check(v,at,bad);if(plain(v))vesselFits(v,has(models,v.look)||game.cast!==undefined&&!looks.includes(v.look)&&!has(people,v.look)&&find(species,v.look)<0,bad,at)}
  shape({
   id:name,name:text(30),note:text(90),icon:one(icons),intro:text(140,true),solo:flag,fly:flag,event,cinema,place:shape({at:globe,facing:num(0,360)},['at']),spots:map(reach,20),cast:(v,at)=>{if(typeof v!=='string'||!/^[a-z0-9]{2,24}$/i.test(v))bad(at,'must be the id of a cast')},...own,begin:section,sections:map(shape({intro:text(140,true),...own,controls,show,guide,rules,end}),12),world:shape({blank:one(blanks),planet:(v,at)=>{if(typeof v!=='string'||game.cast===undefined||!(worlds?worlds.has(v):named.test(v)))bad(at,'must name a record of kind world in the cast of this game')},crystals:flag,weather:flag,animals:flag,month:num(1,12),hour:num(0,24,true),festive:flag,grass:shape({tall:num(0,2),thick:num(0,1)})}),equip:num(-1,12),charisma:num(0,10),minutes:num(.2,60,true),...extras,
   narrator,vars:map(num(-many,many),40),modes:list(mode,8,1),show,rules,end,results,
   wild:map(shape({count:num(0,60),aggression:num(0,10),hunger:num(0,20)}),8,(k,at)=>{if(k!=='*'&&find(species,k)<0)bad(at,'no animal "'+k+'"')}),
   scene:shape({town,clear:list(list(num(-4000,4000),3,3),24,1),courses:map(course,24),models:map((o,here,k)=>{if(looks.includes(k)||find(species,k)>=0)bad(here,'this name is already taken');model(o,here)},40),people:map((o,here,k)=>{if(looks.includes(k)||find(species,k)>=0||has(models,k))bad(here,'this name is already taken');folk(o,here)},24),goods:map(list(text(24),2,1),12),deals:map(bargain,20),mine:map(good,12),player:shape({look:(v,at)=>{if(!has(people,v))bad(at,'nobody in scene.people is called "'+v+'"')},carried:flag,holds:num(0,20),...hands,tags:list(name,8),hp:num(1,many),r:num(.2,3),grip:num(1,200),team,effects:powers,loud:gauge,audible:gauge}),pictures:map((o,here,k)=>{if(icons.includes(k)||strikes.includes(k))bad(here,'this name is already taken');pictureRule(bad)(o,here)},40),kinds:map((o,here)=>(onScreen(o)?glass:being)(o,here),60),
    place:list((v,at)=>{
     shape({kind,name,at:list(num(-400,400),3,2),ring,up,count:num(1,40),speed:span(0,60),team,by:team,home:place},['kind'])(v,at)
     if(plain(v)&&has(v,'at')===has(v,'ring'))bad(at,'needs either at or ring')
    },40),
    bounds:shape({radius:num(5,1000),low:num(0,200),high:num(1,400),edge:one(['turn','wrap'])},['radius','low','high']),
    tally:map(tag,12),measures:map((v,at)=>{const known=(q,i)=>q==='player'||q==='ground'||strikes.includes(q)||tag(q,i);Array.isArray(v)?list(known,2,2)(v,at):known(v,at)},6),rules,round:num(0,many),blade:num(0,many),most:num(1,plain(game.event)?240:120)},['kinds'])
  },['id','name','note','intro','vars','modes','results'])(game,'game')

  // ---- What only shows when the whole is read together.
  if(modes.some(m=>!has(m||{},'show'))&&!has(game,'show')&&!(Object.keys(parts).length&&Object.values(parts).every(q=>has(q||{},'show'))))bad('game','show is missing')
  if(new Set(modes.map(m=>m?.id)).size!==modes.length)bad('game.modes','two modes share an id')
  for(const k of ['scene','sections','acts','physics','world','view','event','cinema','place'])if(has(game,k)&&game.solo!==true)bad('game','a game with '+(k==='acts'?'acts':'a '+k)+' needs solo:true')
  if(has(game,'spots')&&!has(game,'place'))bad('game.spots','needs place, which says where the game begins')
  if(plain(game.world)&&has(game.world,'blank'))for(const k of ['place','event'])if(has(game,k))bad('game.world.blank','an empty world is no place on Earth, so leave out '+k)
  if(plain(game.world)&&has(game.world,'planet'))for(const k of ['blank','event'])if(has(game,k)||has(game.world,k))bad('game.world.planet','a game on another planet cannot have '+k)
  if(has(game,'place')&&has(game,'event'))bad('game.place','a simulation says where it is in event.at')
  for(const k of Object.keys(plain(game.spots)?game.spots:{}))if(['who','what','here','home','player'].includes(k)||rows.some(p=>p?.name===k)||watched.some(q=>q?.name===k)||tags.has(k))bad('game.spots.'+k,'this name is already taken')
  // The forces are things of a scene, even if the scene has nothing else.
  if(called.length&&!plain(game.scene))bad('game','strike needs a scene. It may be empty: {"kinds":{}}')
  // Whether somebody is seen is only worked out for kinds that say from where.
  if(JSON.stringify(game).includes('"gaze"')&&!Object.values(kinds).some(d=>has(d||{},'sight')))bad('game','a rule on gaze needs a kind with sight')
  if((JSON.stringify(game).includes('"heard"')||scene.player?.audible)&&!Object.values(kinds).some(d=>has(d||{},'hears')))bad('game','whoever is to hear needs hears')
  // Buttons borrow keys that the world uses, so the world has to let go of them.
  const usual=plans.map(p=>p.controls).filter(plain)
  for(const [k,q] of [['game',{}],...Object.entries(parts)])if(plain(q)){
   const buttons=[...Array.isArray(q.acts)?q.acts:[],...Array.isArray(game.acts)?game.acts:[],...modes.flatMap(m=>Array.isArray(m?.acts)?m.acts:[])],hands=[q.controls,...usual].find(plain)
   if(buttons.length&&(k!=='game'||!Object.keys(parts).length)&&(!hands||hands.roam))bad(k==='game'?k:'game.sections.'+k,'acts need controls without roam')
   if(!has(game,'scene')&&buttons.some(b=>has(b||{},'near')))bad(k,'an act with near needs a scene')
  }
  // Somebody has to bring a thing of the screen, or it is never seen.
  {
   const all=JSON.stringify([game.rules,modes,parts,scene.rules]),brought=new Set([...rows.map(p=>p?.kind),...Object.values(kinds).map(d=>d?.grows?.into)])
   for(const [k,d] of Object.entries(kinds))if(onScreen(d)&&!brought.has(k)&&!all.includes('"spawn":"'+k+'"')&&!all.includes('"kind":"'+k+'"'))bad('game.scene.kinds.'+k,'is never brought. Add {kind:"'+k+'"} to narrator.setup.start')
   // Its keys are the ones of the acts.
   if(Object.values(kinds).some(d=>onScreen(d)&&(d.screen?.form==='button'||d.screen?.press))&&![...usual,...Object.values(parts).map(q=>q?.controls).filter(plain)].some(q=>!q.roam))bad('game','a button on the screen needs controls without roam')
   for(const [k,d] of Object.entries(kinds))if(plain(d?.grows)&&has(kinds,d.grows.into)&&onScreen(d)!==onScreen(kinds[d.grows.into]))bad('game.scene.kinds.'+k+'.grows','a thing stays in the world or on the screen')
  }
  for(const [i,m] of modes.entries())if(has(m||{},'camera')&&(m.acts||m.narrator?.controls))bad('game.modes['+i+']','a camera has no acts or controls')
  if(Array.isArray(game.results)&&plain(game.results.at(-1))&&has(game.results.at(-1),'if'))bad('game.results','the last row must have no if')
  for(const m of modes)if(plain(m)){
   const start={...game.vars,...m.set},minutes=typeof game.minutes==='string'?start[game.minutes.slice(1)]:game.minutes
   if(minutes!==undefined&&!(minutes>=.2&&minutes<=60))bad('game.minutes','is not between 0.2 and 60 in mode '+m.id)
   if(minutes===undefined&&!(game.end?.length||m.end?.length||Object.values(parts).some(q=>q?.end?.length)))bad('game','needs minutes or an end, or it never stops')
   const all={...start,...Object.fromEntries(Object.keys(plain(scene.tally)?scene.tally:{}).map(k=>[k,1]))}
   // Limits only: enough to catch a game that is over before it begins.
   const holds=(t,v)=>plain(t)?Object.entries(t).every(([k,n])=>{n=typeof n==='string'?all[n.slice(1)]:n;return k==='min'?v>=n:k==='max'?v<=n:k==='above'?v>n:v<n}):Array.isArray(t)?t.includes(v):t===v
   for(const e of [...Array.isArray(game.end)?game.end:[],...Array.isArray(m.end)?m.end:[]])
    if(plain(e?.if)&&Object.keys(e.if).length&&!Object.keys(e.if).some(k=>scene.tally&&has(scene.tally,k))&&Object.entries(e.if).every(([k,t])=>holds(t,all[k])))bad('game.end','is already true when mode '+m.id+' starts')
  }
  return problems
 }
 // Every call for a force of nature, wherever it stands in a record.
 function callsIn(v,out=[],deep=0){
  if(v===null||typeof v!=='object'||deep>14)return out
  if(!Array.isArray(v)&&typeof v.strike==='string')out.push(v)
  for(const o of Object.values(v))callsIn(o,out,deep+1)
  return out
 }
 // Whether a game needs a world of its own, one that is never saved, because
 // it changes the land. `book` is the cast it brings, whose skills count too.
 const ownWorld=(game,book)=>!!game&&!game.event&&(!!game.place||!!game.world?.blank||!!game.world?.planet||callsIn(game).length>0||!!book&&[...book.things.values()].some(o=>callsIn(o.skills).length>0||callsIn(o.habits).length>0))
 // Rules that run in the open world, while no game does. The same words as a
 // game, without what only a game has: a clock, a score and controls. It is read as the smallest game around it, so there is one check.
 const lone=['id','name','note','always','vars','scene','narrator','rules']
 function director(d,species=[]){
  if(!plain(d))return ['director: must be one object']
  const own=[],bad=(at,text)=>own.push('director'+at+': '+text)
  for(const k of Object.keys(d))if(!lone.includes(k))bad('','unknown field '+k+'. Known: '+lone.join(', '))
  if(!Array.isArray(d.rules)||!d.rules.length)bad('','rules is missing')
  if('always' in d&&typeof d.always!=='boolean')bad('.always','must be true or false')
  const n=plain(d.narrator)?d.narrator:{}
  for(const k of Object.keys(plain(d.scene)?d.scene:{}))if(!['kinds','models','most'].includes(k))bad('.scene.'+k,'is only for games')
  for(const [k,q] of Object.entries(plain(d.scene?.kinds)?d.scene.kinds:{}))if(plain(q)&&'screen' in q)bad('.scene.kinds.'+k,'only a game has the screen')
  if(plain(d.scene)&&d.scene.most>40)bad('.scene.most','is at most 40 in the open world')
  for(const k of Object.keys(n))if(k!=='setup'&&k!=='watch')bad('.narrator.'+k,'is only for games')
  for(const [k,list] of Object.entries(plain(n.setup)?n.setup:{}))for(const [i,q] of (Array.isArray(list)?list:[]).entries()){
   if(q?.kind==='player')bad('.narrator.setup.'+k+'['+i+']','the open world never moves the player')
   if(!q?.near)bad('.narrator.setup.'+k+'['+i+']','needs near, the name of a place in watch')
  }
  if(n.setup&&'start' in n.setup)bad('.narrator.setup.start','the open world has no start. Name the setup and call it from a rule')
  for(const [i,r] of (Array.isArray(d.rules)?d.rules:[]).entries()){
   for(const k of ['go','ask','time'])if(r&&k in r)bad('.rules['+i+'].'+k,'is only for games')
   for(const o of Array.isArray(r?.do)?r.do:[])if(plain(o)&&'deal' in o)bad('.rules['+i+'].do','a deal is only for games')
   // This is somebody's saved world.
   for(const o of callsIn(r?.do))if(!brief.includes(o.strike))bad('.rules['+i+'].do','in the open world only '+brief.join(', ')+' can be called. A '+o.strike+' changes the land, and a game has a world of its own for that')
  }
  const {always,...rest}=d
  return own.concat(check({intro:'',vars:{},...Object.fromEntries(Object.entries(rest).filter(([k])=>lone.includes(k))),solo:true,minutes:1,show:[['Name','{left}']],modes:[{id:'world',name:'World',note:''}],results:[{title:'Over',text:''}]},species).map(p=>p.replace(/^game/,'director')))
 }
 return {check,director,checkSolid:(v,at,bad)=>solidRule(bad)(v,at),checkScreen:(v,at,bad)=>screenRule(bad,{picture:n=>icons.includes(n)||strikes.includes(n),names:()=>()=>{}})(v,at),display,find,flies,swims,vessel,vesselFits,looks,solids,icons,greens,signals,facts,person,strikes,brief,callsIn,ownWorld,blanks,skies,poses,sounds,hums}
})()
