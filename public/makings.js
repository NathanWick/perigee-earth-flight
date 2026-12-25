// What things turn into and what can be made of that. This is the game's own
// data: the engine knows how a tree falls and how a rock breaks (kinds.js,
// things.js), and asks here what the player has afterwards. A new material, a
// new yield or a new recipe is one more row. See docs/things.md.
globalThis.makings=(()=>{
 // Everything a pack can hold. The names on the left are in saved packs, so
 // they stay as they are.
 // one      what a single one is called, when that is not the name on the left
 // worth    coins for one. Without it nobody trades it
 // shelf    where the market keeps it
 // tray     a part of that shelf, for a shelf with much on it
 // always   the pack lists it, also when there is none
 // lies     its number among the things that wait on the ground to be walked
 //          over. Anything else goes straight into the pack
 // found    a lucky find: which kinds of digging turn it up
 // cook     it can be cooked and eaten at a campfire. `mark` is the second
 //          colour of its picture
 // kept     who keeps it, when that is not the pack itself (see `join`)
 const goods={
  log:{name:'Logs',worth:3,shelf:'Materials',always:true,lies:0},
  kindling:{name:'Kindling',worth:2,shelf:'Materials',always:true},
  stone:{name:'Stone',worth:2,shelf:'Materials',colour:'#818699',always:true},
  torches:{name:'Torches',one:'torch',worth:4,shelf:'Materials',always:true},
  copper:{name:'Copper',worth:8,shelf:'Metals & ore',colour:'#ec9951',always:true,lies:1},
  iron:{name:'Iron',worth:12,shelf:'Metals & ore',colour:'#b5c9db',always:true,lies:2},
  quartz:{name:'Quartz',worth:16,shelf:'Metals & ore',colour:'#66f8f0',always:true,lies:3},
  soil:{name:'Soil',worth:1,shelf:'Materials',colour:'#76502e'},
  sand:{name:'Sand',worth:1,shelf:'Materials',colour:'#ffe3a2'},
  snow:{name:'Snow',worth:1,shelf:'Materials',colour:'#fffafa'},
  clay:{name:'Clay',worth:3,shelf:'Materials',colour:'#df7647'},
  Ruby:{name:'Ruby',worth:48,shelf:'Gems',colour:'#b61235',found:['rock','river']},
  Topaz:{name:'Topaz',worth:26,shelf:'Gems',colour:'#ffbd18',found:['crystal','river']},
  Emerald:{name:'Emerald',worth:45,shelf:'Gems',colour:'#079758',found:['rock','crystal']},
  Turquoise:{name:'Turquoise',worth:19,shelf:'Gems',colour:'#1ccac2',found:['rock']},
  Sapphire:{name:'Sapphire',worth:44,shelf:'Gems',colour:'#2152cf',found:['rock','river']},
  Diamond:{name:'Diamond',worth:75,shelf:'Gems',colour:'#ecfbff',found:['rock','river']},
  Jacinth:{name:'Jacinth',worth:30,shelf:'Rare gems',colour:'#f1541d',found:['river','rock']},
  Agate:{name:'Agate',worth:17,shelf:'Rare gems',colour:'#ba784d',found:['crystal','river']},
  Amethyst:{name:'Amethyst',worth:31,shelf:'Rare gems',colour:'#a454ed',found:['crystal','rock']},
  Beryl:{name:'Beryl',worth:36,shelf:'Rare gems',colour:'#97e3cc',found:['crystal','rock']},
  Onyx:{name:'Onyx',worth:24,shelf:'Rare gems',colour:'#202036',found:['rock','crystal']},
  Jasper:{name:'Jasper',worth:18,shelf:'Rare gems',colour:'#a7472f',found:['rock','river']},
  Salmon:{name:'Salmon',one:'salmon',worth:14,shelf:'Fish',colour:'#e88a72',mark:'#9fb4bd',cook:true},
  'Rainbow trout':{name:'Rainbow trout',one:'rainbow trout',worth:9,shelf:'Fish',colour:'#9fb08a',mark:'#e06a78',cook:true},
  Koi:{name:'Koi',one:'koi',worth:16,shelf:'Fish',colour:'#f4efe6',mark:'#ee5a26',cook:true},
  Catfish:{name:'Catfish',one:'catfish',worth:10,shelf:'Fish',colour:'#7d7466',mark:'#5a5247',cook:true},
  Piranha:{name:'Piranha',one:'piranha',worth:8,shelf:'Fish',colour:'#7f93a0',mark:'#d8462f',cook:true},
  'Electric eel':{name:'Electric eel',one:'electric eel',worth:22,shelf:'Fish',colour:'#5f5a45',mark:'#f0d24a',cook:true},
  Clownfish:{name:'Clownfish',one:'clownfish',worth:7,shelf:'Fish',colour:'#ff7f22',mark:'#ffffff',cook:true},
  'Blue tang':{name:'Blue tang',one:'blue tang',worth:10,shelf:'Fish',colour:'#2461e0',mark:'#ffd43a',cook:true},
  Butterflyfish:{name:'Butterflyfish',one:'butterflyfish',worth:8,shelf:'Fish',colour:'#ffd95a',mark:'#2b2f3a',cook:true},
  Lionfish:{name:'Lionfish',one:'lionfish',worth:18,shelf:'Fish',colour:'#a8392b',mark:'#f2dcc8',cook:true},
  Pufferfish:{name:'Pufferfish',one:'pufferfish',worth:15,shelf:'Fish',colour:'#d8c07a',mark:'#7a6a3c',cook:true},
  Barracuda:{name:'Barracuda',one:'barracuda',worth:17,shelf:'Fish',colour:'#a9bcc6',mark:'#5d7480',cook:true},
  'Moray eel':{name:'Moray eel',one:'moray eel',worth:24,shelf:'Fish',colour:'#8a7a35',mark:'#4e4420',cook:true},
  Swordfish:{name:'Swordfish',one:'swordfish',worth:60,shelf:'Fish',colour:'#4f6f8f',mark:'#c8d6df',cook:true}
 }
 // Lucky finds: one dig in so many turns one up. The order of the rows above
 // decides which, so a find never changes for a place already known.
 const finds={
  rock:{says:'Mine rock',one:7},
  crystal:{says:'Extract crystals',one:2},
  river:{says:'Dig riverbeds',one:4}
 }
 // What one dig of the ground gives, by the names in `ground` in kinds.js.
 // Ore gives the same, in a rock of its own or in a deposit.
 const ground={Copper:'copper',Iron:'iron',Quartz:'quartz',Stone:'stone',Grass:'soil',Soil:'soil',Sand:'sand',Snow:'snow',Clay:'clay'}
 // What a thing of kinds.js turns into, by what was done to it. An amount is a
 // number, or {per,least}: one for every so many metres of its length.
 const becomes={
  tree:{
   // Cut through, it drops its logs where it falls.
   felled:{log:{per:3,least:3}},
   // Felled whole, each group of branches first, then the trunk.
   limbed:{kindling:1},
   split:{log:{per:3,least:2}}
  },
  stump:{cut:{log:1}},
  timber:{split:{log:{per:3}}},
  bush:{broken:{kindling:1}},
  rock:{broken:{stone:1}},
  // Street things are knocked over first, and give this once cleared away.
  bench:{cleared:{log:1}},
  stall:{cleared:{log:2}},
  lampPost:{cleared:{iron:1}},
  trafficLight:{cleared:{iron:1}},
  hydrant:{cleared:{iron:1}},
  planter:{cleared:{stone:1}},
  // Loose things, worked at a table or on the ground.
  egg:{cooked:'eggDish'},
  animal:{plucked:'feathers',laid:'egg',skinned:'hide',dehorned:'horns',prepared:'meal',mounted:'head'}
 }
 // What to go and look for when something is missing, and what to do there: a
 // kind of thing that stands about in the world, by what is done to it.
 const sought={tree:['felled','Fell a tree'],bush:['broken','Clear a bush'],rock:['broken','Break a rock']}
 // Ground that is found as ore, in a deposit or a rock of its own.
 const ores=['Copper','Iron','Quartz']
 // Two loose things bound together on a table. The second is the handle.
 const bindings=[
  ['head','stick','trophyStaff'],['pebble','stick','hatchet'],['feathers','stick','fan'],
  ['horns','stick','fork'],['hide','stick','mallet']
 ]
 // Whole pieces of timber: key, name, logs, shelf. The number of a row is in
 // the journal of every world, so only add at the end.
 const builds=[
  ['sawn','Sawn plank',1],['pillar','Pillar',1],['fence','Fence',3],['door','Door',3],['gate','Gate',4],['tracks','Tracks',4],['rack','Log rack',4],
  ['innBench','Inn bench',2,'Town'],['cabinBench','Cabin bench',3,'Town'],['gallerySeat','Zoo bench',2,'Town'],
  ['hallTable','Banquet table',4,'Town'],['stall','Market stall',14,'Town'],['well','Village well',8,'Town'],
  ['belfry','Bell tower',18,'Town'],['chalet','Log chalet',28,'Town'],['shelter','Zoo shelter',12,'Town'],['pavilion','Pavilion',16,'Town'],
  ['porchRail','Porch railing',2,'Building'],['steps','Porch steps',3,'Building'],['stair','Gallery stairs',6,'Building'],
  ['deck','Deck panel',4,'Building'],['gable','Roof truss',3,'Building'],['roofKit','Gable roof',9,'Building'],
  ['footbridge','Zoo bridge',9,'Building'],['wallKit','Log wall',7,'Building'],['windowKit','Window wall',6,'Building'],['entry','Door frame',4,'Building'],
  ['stool','Milking stool',1,'Seats'],['windsor','Spindle chair',2,'Seats'],['armchair','Armchair',2,'Seats'],['rocker','Rocking chair',3,'Seats'],
  ['lounger','Sun lounger',3,'Seats'],['sofa','Lodge sofa',4,'Seats'],['cornerSeat','Corner sofa',6,'Seats'],
  ['swingSeat','Porch swing',6,'Seats'],['throne','High throne',4,'Seats'],['pew','Long pew',3,'Seats'],
  ['trestle','Trestle table',3,'Home'],['sideTable','Side table',1,'Home'],['lowTable','Coffee table',2,'Home'],
  ['writing','Writing desk',3,'Home'],['bookcase','Bookcase',3,'Home'],['cupboard','Cupboard',4,'Home'],['dresser','Dresser',3,'Home'],
  ['bed','Sleigh bed',4,'Home'],['bunk','Bunk beds',6,'Home'],['chest','Hope chest',2,'Home'],
  ['picnic','Picnic table',5,'Garden'],['cart','Handcart',4,'Garden'],['planter','Planter box',2,'Garden'],['arch','Rose arch',4,'Garden'],
  ['pergola','Pergola',8,'Garden'],['birdhouse','Birdhouse',1,'Garden'],['kennel','Doghouse',3,'Garden'],
  ['signpost','Trail sign',1,'Garden'],['potting','Garden table',3,'Garden'],['wheel','Water wheel',5,'Garden'],
  ['paddock','Animal pen',12,'Zoo'],['manger','Feeding rack',2,'Zoo'],['trough','Water trough',2,'Zoo'],
  ['shade','Shade den',5,'Zoo'],['perches','Climbing tree',3,'Zoo'],['forage','Forage patch',2,'Zoo'],
  ['meadowPen','Pasture · 12 m',18,'Zoo'],['aviary','Aviary · 8 m',16,'Zoo'],['burrowPen','Small run · 6 m',8,'Zoo'],
  ['hayCradle','Hay cradle',3,'Zoo'],['browse','Leaf tower',3,'Zoo'],['nectar','Nectar stand',2,'Zoo'],
  ['fishTray','Fish bar',2,'Zoo'],['nestBox','Nesting loft',4,'Zoo'],['tunnel','Burrow tunnel',3,'Zoo'],
  ['bask','Basking deck',3,'Zoo'],['scratcher','Scratching frame',3,'Zoo'],['roost','Roost ladder',3,'Zoo'],
  ['craftTable','Crafting table · 1.6 m',3,'Tables'],['workTable','Workshop table · 3 m',6,'Tables'],
  ['fieldTable','Field station · 5 m',10,'Tables']
 ]
 // needs    what it takes out of the pack
 // gives    what it puts in. A tool is had once and never used up
 // Without `gives` it is a piece of timber to place by hand.
 const recipes=[
  {key:'log',name:'Building log',needs:{log:1},shelf:'Basics'},
  ...builds.map(([key,name,log,shelf='Basics'])=>({key,name,needs:{log},shelf})),
  {key:'plank',name:'Raft plank',needs:{log:1},shelf:'Basics'},
  {key:'torches',name:'2 placeable torches',needs:{log:1},shelf:'Tools',gives:{torches:2},says:'Torch · Press 4 for Place · Aim at a wall or floor'},
  {key:'axe',name:'Carved axe',needs:{log:3},shelf:'Tools',gives:'axe',says:'Cuts trees faster'},
  {key:'pick',name:'Wooden pickaxe',needs:{log:3},shelf:'Tools',gives:'pick',says:'Use slot 6 at ore'},
  {key:'sword',name:'Hardwood sword',needs:{log:3},shelf:'Tools',gives:'sword',says:'Stronger strikes'}
 ]
 // Tools of the hand come in grades and wear with every blow that lands. A tool
 // joins with a row here, and tool-care.js does the rest.
 // pace     strokes in the same time, 1 as today
 // force    how much harder each blow lands
 // lasts    blows until it is worn out
 // costs    what the grade takes out of the pack, once
 // mend     what a repair takes when it is worn out, less when it is not
 // colour   of its metal. `gem` is cut stone instead
 // like     shares grade and wear with another tool
 const care={
  grades:[
   {key:'standard',name:'Standard',pace:1,force:1,lasts:600,mend:{log:2}},
   {key:'copper',name:'Copper',pace:1.12,force:1.25,lasts:1200,costs:{log:1,copper:5,coins:20},mend:{copper:2},colour:[.78,.42,.22]},
   {key:'iron',name:'Iron',pace:1.25,force:1.5,lasts:2500,costs:{log:1,iron:6,coins:80},mend:{iron:3},colour:[.60,.68,.78]},
   {key:'diamond',name:'Diamond',pace:1.5,force:2,lasts:8000,costs:{iron:4,Diamond:3,coins:200},mend:{Diamond:1},colour:[.52,.86,.96],gem:true}
  ],
  tools:{
   pick:{name:'Pickaxe',says:'Digs and mines faster'},
   axe:{name:'Axe',says:'Cuts faster and deeper'},
   sword:{name:'Sword',says:'Hits harder, the longsword too'},
   longsword:{like:'sword'}
  }
 }
 for(const [tool,t] of Object.entries(care.tools))if(!t.like){
  for(const g of care.grades)if(g.costs)recipes.push({key:tool+g.name,name:g.name+' '+t.name.toLowerCase(),needs:g.costs,shelf:'Upgrades',care:{tool,grade:g.key},says:t.says})
  recipes.push({key:tool+'Repair',name:'Repair '+t.name.toLowerCase(),get needs(){return globalThis.toolCare?.repair(tool)||{}},shelf:'Upgrades',care:{tool,mend:true},says:'As good as new'})
 }
 // Built in the world rather than carried. The first way that can be paid is used.
 const campfire=[{log:2,kindling:1},{log:3}]
 const one=k=>goods[k]?.one||k
 // "3 logs + 1 iron"
 const price=needs=>Object.entries(needs).map(([k,n])=>n+' '+(k==='log'&&n!==1?'logs':one(k))).join(' + ')
 // What a kind turns into: a list of [good, how many]. `long` is in metres.
 const from=(kind,done,long=0)=>Object.entries(becomes[kind]?.[done]||{}).map(([k,n])=>
  [k,typeof n==='number'?n:Math.max(n.least||0,Math.floor(long/n.per))]).filter(([,n])=>n>0)
 for(const [kind,ways] of Object.entries(becomes))for(const list of Object.values(ways))
  if(typeof list==='object')for(const k in list)if(!goods[k])throw Error(kind+' turns into '+k+', which no pack can hold')
 // Every way to come by a good, read from the lists above, so that a new yield
 // or recipe is found without another word:
 //  {kind,says}  a thing in the world       {ore}     its number in `ores`
 //  {ground}     names of ground to dig     {found}   lucky finds
 //  {recipe}     it is made
 function sources(k){
  const out=[]
  for(const [kind,[done,says]] of Object.entries(sought))if(becomes[kind][done][k])out.push({kind,says})
  const dug=Object.keys(ground).filter(n=>ground[n]===k),plain=dug.filter(n=>!ores.includes(n))
  for(const n of dug)if(ores.includes(n))out.push({ore:ores.indexOf(n)})
  // Loose rocks are easier to come by than bare rock to dig.
  if(plain.length&&!out.length)out.push({ground:plain})
  if(goods[k].found)out.push({found:goods[k].found})
  for(const recipe of recipes)if(recipe.gives?.[k])out.push({recipe})
  return out
 }
 // Something another part of the game keeps, such as a harvest, joins the pack
 // with a row of the same shape and `kept`: how it counts, takes and adds, and
 // whether there is room for more now. From then on it can be a price, be made
 // and be traded like the rest, and it stays in the save it always was in.
 function join(name,row){
  if(goods[name])throw Error('A pack already holds '+name)
  goods[name]=row
 }
 // One rule for every exchange between two that meet: a sale, a wage, a gift,
 // a meal, a theft, a full tank. A row says what each side gives. The other
 // side gets that, unless `gets` says what it turns into on the way. `left` is
 // what stays behind with someone afterwards, such as peel or dung.
 //  sale   {who:{gives:{coins:5}},what:{gives:{bread:1},left:{crumbs:1}}}
 //  meal   {who:{gives:{hay:1}},what:{gets:{strength:3},left:{dung:1}}}
 //  theft  {part:true,what:{gives:{coins:10}}}
 // `lost` is how much of what a side gives goes nowhere: the other side does
 // not get it, and nobody else does. With `gets` that is what is missing there.
 //  drain  {part:true,every:1,what:{gives:{life:3},lost:{life:1}}}
 // It happens whole or not at all. `part` takes what there is instead.
 // `every` is how many seconds one such exchange takes while the two stay
 // together. `pace` says how many are due. Counted goods change hands in whole
 // pieces. A `fine` row is for what flows, such as life, water or heat: it can
 // be split as small as you like, and with `part` both sides shrink alike.
 // A holder answers count(k), take(k,n), add(k,n) and room(k), the most that
 // still fits. Nobody here knows whether it is a pack, a market or a wolf.
 function deal(row,who,what,times=1,value=n=>n){
  if(row.fine&&row.part)times*=reach(row,{who,what},times,value)
  const at={who,what},gives={},gets={},lost={},sum=list=>{
   const out={}
   for(const [k,v] of Object.entries(list||{})){const n=row.fine?value(v)*times:Math.round(value(v)*times);if(!(row.fine?Number.isFinite(n):Number.isSafeInteger(n))||n<0)return null;if(n)out[k]=n}
   return out
  }
  for(const side of ['who','what']){
   const list=sum(row[side]?.gives),loss=lost[side]=sum(row[side]?.lost)
   if(!list||!loss)return {ok:false,why:'amount'}
   for(const k in list){
    const has=at[side].count(k)
    if(has>=list[k]*(row.fine?1-1e-9:1))continue
    if(!row.part)return {ok:false,why:'short',side,good:k}
    // Less is taken, and the same share of it is lost.
    if(loss[k])loss[k]=Math.min(has,Math.ceil(loss[k]*has/list[k]))
    if(has>0)list[k]=has;else delete list[k]
   }
   gives[side]=list
  }
  if(row.part&&!Object.keys(gives.who).length&&!Object.keys(gives.what).length)return {ok:false,why:'nothing'}
  for(const [side,other] of [['who','what'],['what','who']]){
   const plain=!row[side]?.gets,list=plain?{...gives[other]}:sum(row[side].gets),rest=sum(row[side]?.left)
   if(!list||!rest)return {ok:false,why:'amount'}
   if(plain)for(const k in lost[other])if(!((list[k]-=lost[other][k])>0))delete list[k]
   for(const k in rest)list[k]=(list[k]||0)+rest[k]
   for(const k in list){
    const room=at[side].room(k)+(gives[side][k]||0)
    if(list[k]<=room*(row.fine?1+1e-9:1))continue
    // A thief with full pockets leaves the rest where it was.
    if(row.part&&room>0&&gives[other][k]-(plain&&lost[other][k]||0)===list[k]){gives[other][k]-=list[k]-room;list[k]=room;continue}
    return {ok:false,why:'full',side,good:k}
   }
   gets[side]=list
  }
  for(const side in gives)for(const k in gives[side])at[side].take(k,gives[side][k])
  for(const side in gets)for(const k in gets[side])at[side].add(k,gets[side][k])
  return {ok:true,gives,gets,lost}
 }
 // The share of a fine row that both sides can manage.
 function reach(row,at,times,value){
  let share=1
  for(const [side,other] of [['who','what'],['what','who']]){
   const {gives={},gets,left={}}=row[side]||{},from=row[other]||{},comes={...gets||from.gives}
   if(!gets)for(const k in from.lost)comes[k]-=from.lost[k]
   for(const k in left)comes[k]=(comes[k]||0)+left[k]
   for(const k in gives){const n=value(gives[k])*times;if(n>0)share=Math.min(share,at[side].count(k)/n)}
   for(const k in comes){const n=(value(comes[k])-value(gives[k]||0))*times;if(n>0)share=Math.min(share,at[side].room(k)/n)}
  }
  return Math.max(0,share)
 }
 // How often a row with `every` is due between two that stay together. `book`
 // is a Map of the caller's, `key` names the pair. The first time counts, and
 // whoever was apart for longer than one turn starts anew.
 function pace(row,book,key,now){
  if(!row.every)return 1
  const last=book.get(key)??-Infinity,gap=now-last
  if(row.fine){book.set(key,now);return gap<=Math.max(1,row.every)?gap/row.every:0}
  if(gap<row.every-1e-6)return 0
  book.set(key,now);return 1
 }
 // The plainest holder: a list of amounts, and how much of each fits.
 const holder=(has={},most={})=>({has,most,count:k=>has[k]||0,take(k,n){has[k]-=n},add(k,n){has[k]=(has[k]||0)+n},room:k=>(most[k]??Infinity)-(has[k]||0)})
 // Run once everything has joined.
 function check(){
  for(const r of recipes)for(const k in {...r.care?.mend?{}:r.needs,...typeof r.gives==='object'?r.gives:{}})if(!goods[k]&&k!=='coins')throw Error(r.key+' takes '+k+', which no pack can hold')
 }
 return {goods,finds,ground,becomes,bindings,builds,recipes,campfire,care,one,price,from,sources,deal,pace,holder,join,check}
})()
