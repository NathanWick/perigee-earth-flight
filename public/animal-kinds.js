// What follows from the records of the built-in animals (public/casts/, `life` in
// docs/casts.md): the profile of each kind, who eats whom, and what drives it.
// The build makes the tables of the engine and the page with this file
// (source/ecology.mjs, source/natures.mjs). The game loads it only when a record
// is changed while it runs, and then works out the same numbers itself.
globalThis.animalKinds=(()=>{
const words=castCheck.life
const assert=(ok,text)=>{if(!ok)throw Error(text||'A record does not fit')}
assert.equal=(a,b,text)=>assert(a===b,text)
// The rigs of the first animals. The others name theirs in public/wild.js.
const bodyTypes='deer elk bison fox wolf bear hare horse sheep boar eagle butterfly dolphin elephant giraffe zebra lion flamingo crocodile camel ibex starling macaw butterfly salmon tapir reindeer'.split(' ')
// One profile for each record, in the order of the engine's types.
function profilesOf(kinds,species,wildlife,reserves){
 const baseScale=[1,1.19,1.55,.8,1,1.34,.54,1.42,.97,.87,1,.115,1,1.7,1.58,1.36,1.24,1.03,1.45,1.61,1.13,.4,.68,.119,1,1.22,1.36]
 const forms=words.form
 const responses=words.response
 const homeTypes=words.home
 const dietTypes=words.diet
 const cycles=words.active
 const lives=kinds.map(k=>k.life)
 const profiles=lives.map((q,i)=>{
  const name=species[i],{party:[lo,hi],home,diet:food,active,roams:radius,form,response,territorial=false,habitat,tracks}=q
  const area=reserves.findIndex(r=>r[0]===q.reserve)
  assert(area>=0,name+' has no reserve "'+q.reserve+'"')
  assert(Number.isInteger(lo)&&Number.isInteger(hi)&&lo>0&&hi>=lo&&hi<=48,name)
  assert(homeTypes.includes(home)&&dietTypes.includes(food)&&cycles.includes(active),name)
  assert(radius>0&&radius<=24,name)
  assert(habitat.length>=20&&tracks.length>=18,name)
  const scale=i<27?baseScale[i]:wildlife[i-27][2]
  assert(scale>0&&scale<4&&forms.includes(form)&&responses.includes(response),name)
  assert.equal(form==='solo',hi===1,name)
  // `breathes` is only there for what lives in the water.
  const habitatType=q.breathes?'aquatic':home==='burrow'||home==='mound'?'underground':'surface',breath=q.breathes||'air'
  const lifeYears=Math.min(34,2+8*scale)
  return {area,lo,hi,home,food,active,radius,scale,form,response,territorial,habitat,tracks,habitatType,breath,lifeYears}
 })
 const inWater=i=>!!lives[i].breathes
 // Temperament separates animals with the same diet and herd size. Each
 // record may say how it departs from a default, set by social form, diet and response.
 // escape: run, zigzag, freeze (tuck in or sit tight) or stand (face it).
 // play: how often it romps. watch: how often it stops to look around.
 // team: how strongly hunters gang up on one quarry. All 0 to 1. The engine
 // varies them for every individual, and the young play more.
 const escapes=words.escape
 for(const [i,p] of profiles.entries()){
  const herd=['herd','colony','flock','family','school'].includes(p.form)
  const base={escape:'run',play:p.breath==='air'&&p.scale>.3?.12:0,watch:herd&&p.response!=='bold'?.3:.12,team:p.form==='pack'||p.form==='pride'?.6:0}
  for(const k of Object.keys(base))base[k]=lives[i][k]??base[k]
  assert(escapes.includes(base.escape),species[i])
  p.temper=base
 }
 // How ready a kind is to fight, 0 to 1. How it meets people gives a base and
 // its record may correct it. Each individual then lies somewhere around that, and hunger or
 // harm to its group raises it for a while. See fury in minds.h.
 for(const [i,p] of profiles.entries())p.fierce=lives[i].fierce??
  +({shy:.08,curious:.16,bold:.45}[p.response]+(p.temper.escape==='stand'?.15:0)).toFixed(2)
 // How readily a kind takes to a person, 0 to 1. Most kinds are at ease with
 // someone they like. These few stay very afraid of people. See ease in minds.h.
 for(const [i,p] of profiles.entries())p.trust=lives[i].trust??1
 // Sex, growth, horns, rarity and caution. Every species is listed by the
 // ways it departs from the defaults below. Source of truth for the rigs, the
 // territories, the field guide and any game that scores an animal.
 // names: male/female/young.
 // size: how long a grown male is for each metre of a grown female.
 // males: the share of animals that are male. Nobody is, of the snails.
 // grow: the part of a life over which males grow. Females stop at .38.
 // horn: kind, male length and female length in metres on a full-grown animal.
 // points: the most tines a side of a full-grown antler carries.
 // sack and udder: how much shows from behind and below, 0 to 1.
 // group: how many keep company in the wild. Named reserves hold more.
 // apart: typical metres between two groups in open country.
 // wary: how far off it minds a walker, against the default of 1.
 const hornTypes=words.horn
 for(const [i,p] of profiles.entries()){
  const r={names:['male','female','young'],size:1,males:.5,grow:.38,horn:'none',maleHorn:0,femaleHorn:0,points:0,sack:0,udder:0,
   group:[p.lo,p.hi],apart:Math.round(120+260*Math.min(2,p.scale)),wary:p.response==='shy'?1.2:1}
  const {names,dimorphism:size,males,grow,horn,points,sack,udder,group,apart,wary}=lives[i]
  for(const [k,v] of Object.entries({names,size,males,grow,points,sack,udder,apart,wary}))if(v!==undefined)r[k]=v
  if(group)r.group=group.map(n=>Math.min(p.hi,n))
  if(horn){[r.horn,r.maleHorn=0,r.femaleHorn=0]=horn;assert(hornTypes.includes(r.horn),species[i])}
  // Removal keys are paged by the largest group of the original profile.
  assert(r.names.length===3&&r.group[0]>0&&r.group[1]>=r.group[0]&&r.group[1]<=p.hi,species[i]+' group')
  assert(r.size>.4&&r.size<1.6&&r.males<=1&&r.grow>=.38&&r.grow<=1&&r.points<=8&&r.apart>=60,species[i])
  // The size of the roster stays that of a typical animal.
  const share=Math.max(0,r.males)
  r.femaleSize=1/(1+share*(r.size-1));r.maleSize=r.size*r.femaleSize
  for(const key of ['femaleSize','maleSize'])r[key]=+r[key].toFixed(3)
  r.kg=kinds[i].kg??+(9*p.scale**3).toPrecision(2)
  p.sexes=r
 }
 // What a body can do follows from the body itself. A row is one kind of body:
 // the rigs drawn with it, its shelf in the guide and its build. A build decides
 // where a hit lands and which plan in things.js it has. Some rows add how it
 // flies: free lives on the wing, short walks and takes off when it has to.
 const bodyRows=`
 eagle starling macaw owl toucan bird|Birds|bird|free
 flamingo duck peacock|Birds|bird|short
 penguin|Birds|bird
 butterfly bee flutter dragonfly|Bugs|insect|free
 beetle ant mantis spider scorpion snail|Bugs|insect
 crocodile gator lizard gecko snake cobra|Reptiles|crawler
 seaTurtle tortoise|Reptiles|shell
 dragon|Reptiles|dragon|free
 frog axolotl|Amphibians|beast
 shark hammer whaleShark octopus ray fish spiny puff sword eel whale jelly squid crab dolphin salmon|Aquatic|swimmer
 seal|Aquatic|beast
 bear|Mammals|bear
 deer elk bison fox wolf hare horse sheep boar elephant giraffe zebra lion camel ibex tapir reindeer dog cat panda cow goat alpaca pig hedgehog badger unicorn|Mammals|beast
 `.trim().split('\n').map(r=>r.split('|'))
 // Health and bite. The largest are worth more than their drawn size says: those
 // with `giant` in their record. A salamander borrows the gecko's rig, so its
 // record names its shelf.
 // The first animals also have a size of their own as pets and spawn eggs, and
 // a measured top speed in metres per second.
 const tame=[1,1.16,1.4,.75,1,1.25,.5,1.5,.98,.84,1,.16,1,1,1,1,1,1,1,1,1,.5,.9,.26,1,1,1.35]
 const paces=[6.6,6.15,4.1,5.65,6.8,4.6,5.85,7.75,5.25,4.45,7.6,1.1,6,3.5,5.35,6.85,7.2,5,2.8,4.8,5.45,6,5.7,1,3,4,6.2]
 for(const [i,p] of profiles.entries()){
  const name=species[i],rig=bodyTypes[i]??wildlife[i-27][1],rows=bodyRows.filter(([rigs])=>rigs.split(' ').includes(rig))
  assert.equal(rows.length,1,name+' needs one body row for '+rig)
  const [,family,build,fly]=rows[0],big=!!lives[i].giant,size=p.scale
  Object.assign(p,{family:lives[i].shelf??family,build},fly&&{fly})
  if(lives[i].pet)p.pet=lives[i].pet
  p.hp=kinds[i].hp??(build==='bear'?155:big?206:build==='bird'?30:Math.max(14,Math.round(60*size)))
  if(kinds[i].effects)p.effects=effects.of(kinds[i].effects)
  p.bite=build==='bear'?29:big?34:Math.round(10+6*size)
  p.tame=tame[i]??size
  if(paces[i])p.pace=paces[i]
 }
 // How high and how a bird flies: lowest and highest cruise in metres above its
 // home, pace in m/s, half the width of its rounds in metres, seconds in the air
 // and on the ground, and the style. soar: circles on still wings in rising air.
 // cloud: a swirling flock. line: together, each behind and beside another.
 // Waterfowl swim and walk between their flights, see grown and shore there.
 // Every other animal with wings stays close to the ground, as in minds.h.
 const wingStyles=words.wings.style
 for(const [i,p] of profiles.entries()){
  const w=lives[i].wings
  if(!w)continue
  const {low,high,pace,loop,aloft,rest,style}=w
  assert(p.fly&&wingStyles.includes(style)&&low>0&&high>=low&&pace>0&&loop>0&&aloft>0&&rest>0,species[i])
  p.wings={low,high,pace,loop,aloft,rest,style}
 }
 // One food web drives both prey selection and danger recognition. A hunter
 // takes the groups that its record `hunts`, if they weigh what it can bring
 // down: `quarry` in kilograms, or else what follows from its own weight and
 // whether it hunts together. Another hunter must be clearly lighter, so no two
 // kinds hunt each other. A kind without a group is hunted by nobody.
 const together=['pack','pride','coalition','colony']
 for(const [i,p] of profiles.entries()){
  const {kg}=p.sexes,[least,most]=lives[i].quarry??[kg<20?0:.05*kg,kg*(together.includes(p.form)?8:1.3)]
  p.prey=profiles.flatMap((q,j)=>{
   if(i===j||!kinds[i].hunts?.includes(kinds[j].group)||inWater(j)&&!inWater(i)&&p.food!=='fish')return []
   const other=q.sexes.kg
   return other>=least&&other<=most&&(!kinds[j].hunts||other<.6*kg)?[j]:[]
  })
  assert(!!kinds[i].hunts===['hunt','fish'].includes(p.food)&&(!kinds[i].hunts||p.prey.length),species[i]+' needs groups to hunt, and only a hunter does')
 }
 // What each kind finds to eat apart from prey: on the ground | from bushes and
 // trees | fallen under them. A dash is nothing. Aquatic feeders have one word.
 for(const [i,p] of profiles.entries()){
  const menu=lives[i].menu??[],plants=['graze','browse','forage'].includes(p.food)
  const land=menu.length===3
  assert(!land||plants,species[i])
  assert(!plants||land||menu.length===1&&inWater(i),species[i]+' needs a menu')
  // Names for the engine's meals: grass, leaves, seeds and food in the water.
  p.meals=land?[...menu]:p.food==='nectar'?['nectar']:menu.length?menu:['fish']
  const catches=p.food==='hunt'?[...new Set(p.prey.map(j=>kinds[j].group==='bug'?'insects':kinds[j].group==='jelly'?'jellyfish':inWater(j)?'fish':'meat'))]:[]
  if(p.food==='hunt')p.meals=[]
  p.eats=p.food==='hunt'?catches.sort((a,b)=>p.prey.length&&(b==='meat')-(a==='meat')):p.meals.filter(Boolean)
  assert(p.eats.length,species[i])
  // Bits: ground, leaves, fallen, and whether the ground food is a plant.
  p.menu=land?p.meals.reduce((n,w,j)=>n|(w?1<<j:0),0)|(/grass|lichen|roots/.test(p.meals[0])?8:0):plants?15:0
 }
 for(const [i,p] of profiles.entries())p.predators=profiles.flatMap((q,j)=>q.prey.includes(i)?[j]:[])
 // What gives an animal away: its voice, its feet and what it leaves behind.
 // Every kind with any of them has one row, and wild-voices.js, wild-calls.js
 // and tracks.js do the rest for all of them.
 // voice hz reach often when alarm: which voice, how high a typical grown animal
 // sounds, how many metres it carries, calls an hour from one group, and the
 // hours it keeps. The alarm is the voice of fright and anger.
 // foot shape cm: length of a typical print. scat: the shape of its droppings.
 const voices=words.calls.call
 const feet=words.foot.shape
 const scats=words.scat
 for(const [i,p] of profiles.entries()){
  const {calls,foot,scat}=lives[i]
  p.voice=calls??null;p.foot=null;p.scat=scat??null
  if(calls)assert(voices.includes(calls.call)&&voices.includes(calls.alarm)&&cycles.includes(calls.when)&&calls.hz>20&&calls.reach>0&&calls.often>0,species[i])
  if(foot){
   // Metres between two prints at a walk, one foot after the other. Those that
   // come and go by air leave prints only where they stand: `flies`.
   const {flies,...print}=foot
   p.foot={...print,stride:+Math.max(.05,.2*p.sexes.kg**.25).toFixed(3),...flies&&{flies}}
   assert(feet.includes(foot.shape)&&foot.cm>0,species[i])
  }
  assert(!scat||scats.includes(scat),species[i])
 }
 // How fast each kind goes in metres a second: at an easy walk, or cruising for
 // one that swims, and flat out. Real animals set the order and the walk. Flat
 // out is about six tenths of the real thing, so a chase stays within sight.
 // Whatever flies by itself has `wings` in its record instead. Read by source/gaits.h.
 for(const [i,p] of profiles.entries()){
  const {walk,run}=lives[i]
  p.gait=walk?{walk,run}:null
  assert(p.gait?p.gait.walk>0&&p.gait.run>p.gait.walk&&p.gait.run<=20:p.fly,species[i]+' needs a walk and a run')
 }
 return profiles
}
const driveNames='safety water food shelter defend company rest look play mate young build'.split(' ')
const natureNames='bold fierce curious playful social patient'.split(' ')
// What drives each kind, from its profile and what its record says against it.
function driven(profiles,kinds,species){
 const has=(list,v)=>list.includes(v)
 return profiles.map((p,i)=>{
  const hunter=p.food==='hunt',crowd=has(['herd','flock','school','colony','bloom'],p.form),kin=has(['pack','pride','family','pod','sounder','coalition'],p.form)
  const {play=.12,watch=.12}=p.temper||{},stands=p.temper?.escape==='stand'
  const drives={
   safety:[{shy:.65,curious:.58,bold:.4}[p.response]-(stands?.12:0),1],
   water:[.3,1,24],
   food:[hunter?.15:.32,hunter?1.6:1,24],
   shelter:[has(['den','burrow','lodge','nest'],p.home)?.35:p.home==='range'?.12:.22,1],
   defend:[.3,1],
   company:[crowd?.4:kin?.42:p.form==='solo'?.03:.25,1],
   rest:[hunter?.45:.22,1],
   look:[+(.12+.25*watch).toFixed(3),1],
   play:[+Math.min(1,.5*play).toFixed(3),1],
   mate:[.4,1],young:[kin||crowd?.5:.35,1],
   // Something of its own to build, such as a dam. None of these kinds does yet.
   build:[0,1]}
  const f=p.fierce??.1,r=n=>+Math.max(0,Math.min(1,n)).toFixed(3)
  const nature={
   bold:{shy:[.2,.6],curious:[.35,.75],bold:[.55,.95]}[p.response],
   fierce:[r(.6*f),r(1.4*f)],
   curious:{shy:[.1,.5],curious:[.45,.9],bold:[.2,.65]}[p.response],
   playful:[r(.45*play),r(1.55*play)],
   social:crowd?[.5,1]:kin?[.45,.95]:p.form==='solo'?[0,.3]:[.3,.7],
   patient:hunter?[.4,.8]:p.scale>1.2?[.45,.85]:p.scale<.6?[.1,.5]:[.3,.7]}
  // Its record says where it departs from that.
  for(const [key,q] of Object.entries(kinds[i].drives||{})){assert(drives[key],species[i]+': '+key);['base','rise','hours'].forEach((k,n)=>{if(q[k]!==undefined)drives[key][n]=q[k]})}
  for(const [key,q] of Object.entries(kinds[i].nature||{})){assert(nature[key],species[i]+': '+key);nature[key]=[...q]}
  for(const [key,[base,rise]] of Object.entries(drives))assert(base>=0&&base<=1&&rise>=1&&rise<=4,species[i]+': '+key)
  for(const [key,[lo,hi]] of Object.entries(nature))assert(lo>=0&&lo<=hi&&hi<=1,species[i]+': '+key)
  return {drives,nature}
 })
}
// A change to one of them: what its record says differently, for the parts of a
// life that can change while the game runs. Where it lives, how many there are
// and how big it is stay, because homes, saves and drawings go by them.
const {steady}=castCheck
const layers=['nature','drives','life','effects']
function changed(record,change){
 const out={...record}
 for(const k of ['group','hunts','kg','hp'])if(change[k]!==undefined)out[k]=change[k]
 for(const k of layers)if(change[k]){out[k]={...record[k]};for(const [n,q] of Object.entries(change[k])){if(k==='life'&&steady.includes(n))throw Error('life.'+n+' stays as it is');const had=out[k][n];out[k][n]=q&&had&&typeof q==='object'&&typeof had==='object'&&!Array.isArray(q)&&!Array.isArray(had)?{...had,...q}:q}}
 return out
}
// The numbers of one kind for the engine, in the order of Given in
// source/given.h, rounded as in source/lives.h. Prey is one bit for each kind.
const round=(v,n)=>+v.toFixed(n)
function wire(p,d){
 const w=p.wings,prey=new Uint32Array(8);for(const t of p.prey)prey[t>>>5]|=1<<(t&31)
 return {prey,numbers:Float32Array.from([words.diet.indexOf(p.food),words.active.indexOf(p.active),words.response.indexOf(p.response),words.escape.indexOf(p.temper.escape),+p.territorial,
  ...['play','watch','team'].map(k=>round(p.temper[k],2)),+p.sexes.kg.toPrecision(4),round(p.sexes.wary,2),p.menu,round(p.fierce,2),round(p.trust,2),round(p.gait?.walk||0,3),round(p.gait?.run||0,3),
  ...['low','high','pace','loop','aloft','rest'].map(k=>round(w?.[k]||0,1)),w?words.wings.style.indexOf(w.style):0,
  ...driveNames.flatMap(k=>d.drives[k].slice(0,2).map(v=>round(v,3))),round(d.drives.water[2],3),round(d.drives.food[2],3),...natureNames.flatMap(k=>d.nature[k].map(v=>round(v,3)))])}
}
function tell(m,rows){
 let told=0
 for(const [t,{numbers,prey}] of rows.entries()){
  const at=m.givenKind();new Float32Array(m.memory.buffer,at,numbers.length).set(numbers);new Uint32Array(m.memory.buffer,at+256,8).set(prey)
  told+=m.takeKind(t)
 }
 return told
}
// The running game. `set` works out every kind again with the changes, since a
// lighter hare or a new hunter matters to others too, and `give` writes them
// into the engine and the page. In a room with others nobody has changes of
// their own, only those that stand for everybody.
const shown=['food','active','response','territorial','temper','fierce','trust','hp','gait','wings','prey','predators','meals','eats','menu','voice','foot','scat','effects']
// `natural` is how everybody meets them: their records, with the changes that
// stand for everybody. `now` is what one game makes of that.
let base=null,natural=null,now=null
const table=kinds=>{const p=profilesOf(kinds,species,wildlife,reserves),d=driven(p,kinds,species);return {p,d,rows:p.map((q,i)=>wire(q,d[i]))}}
// These records with those changes in them.
function edit(kinds,species,changes){
 const all=[...kinds]
 for(const c of changes){
  const t=species.indexOf(c.wild);if(t<0)throw Error('There is no animal "'+c.wild+'"')
  all[t]=changed(all[t],c)
 }
 return all
}
function stand(kinds,changes){const all=edit(kinds,species,changes);natural=table(all);base=all}
function set(kinds,changes){
 natural??=table(kinds)
 if(!changes?.length){now=null;return []}
 now=table(edit(base||kinds,species,changes));return [...new Set(changes.map(c=>c.wild))]
}
let given=null
function give(m,alone=true){
 if(!natural||!m?.takeKind)return 0
 const use=alone&&now||natural,told=tell(m,use.rows)
 if(use===given)return told
 given=use
 for(const [i,p] of use.p.entries()){
  const to=lifeProfiles[i]
  for(const k of shown)if(p[k]===undefined)delete to[k];else to[k]=p[k]
  to.sexes.kg=p.sexes.kg;to.sexes.wary=p.sexes.wary;natures.take(i,use.d[i])
 }
 globalThis.decide?.forget();return told
}
return {profilesOf,driven,changed,edit,wire,tell,stand,set,give,rigOf:t=>bodyTypes[t],driveNames,natureNames}
})()
