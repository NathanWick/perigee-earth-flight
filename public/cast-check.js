// Casts: sets of characters and objects that games share, as data. A record
// states what a thing is, what it is made of and what it can do. This file
// checks a whole cast and combines each record with the type it is one of, so
// a poodle only says how it differs from a dog. The browser and the server run
// this same file. docs/casts.md explains the fields.
globalThis.castCheck=(()=>{
 const plain=v=>v!==null&&typeof v==='object'&&!Array.isArray(v),has=(o,k)=>Object.prototype.hasOwnProperty.call(o,k)
 const named=/^[a-z][A-Za-z0-9]{0,23}$/,word=/^[a-z][a-z0-9 -]{0,23}$/,hex=/^#[0-9a-f]{6}$/i
 // What sort of record it is says which fields it has, which it must have and
 // whether it has a shape. One without a shape never stands in the world.
 const common=['id','name','about','kind','type','categories','is','of','abstract'],bodily=['group','hunts','body','model','size','kg','hp','speed','turn','hover','fixed','lasts','nature','drives','abilities','habits','voice','wild','life','lore','floats','keel','sail','motor','aboard','steer','berths','holds','heat','degrees','mild','effects','with','feels','wants']
 // What a package may bring. It is laid over whoever has it, so it says nothing
 // about their shape, their size or what they are called.
 const packed=['hp','speed','turn','nature','drives','abilities','habits','voice','effects','feels','wants']
 const forms={package:{fields:packed,shape:false},world:{fields:['world'],needs:['world'],shape:false},place:{fields:['at','land','family'],needs:['at','family'],shape:false},change:{fields:['wild','thing','group','hunts','kg','hp','nature','drives','life','effects'],shape:false},creature:{fields:bodily,shape:true},object:{fields:bodily,shape:true},part:{fields:bodily,shape:true},display:{fields:['screen'],shape:false,screen:true},ability:{fields:['settings','every','if','do'],needs:['every','do'],shape:false}}
 const kinds=Object.keys(forms),formOf=k=>has(forms,k)?forms[k]:forms.object
 // Broad on purpose: who eats whom goes by these, never by species.
 const groups={giant:'Elephant, giraffe and larger',bigGrazer:'Horse, bison, cattle',grazer:'Deer, sheep, goat, pig',small:'Hare, hedgehog, raccoon',bird:'Anything with feathers',reptile:'Lizards, snakes, turtles, frogs',bug:'Insects and spiders',fish:'Fish and sharks',shellfish:'Crabs, octopus and squid',jelly:'Jellyfish',seaBeast:'Seals, dolphins, whales',hunter:'Wolves, foxes, bears, cats, dogs',person:'People'}
 // Where an individual of this type may lie, 0 to 1. .5 changes nothing.
 const traits=['bold','fierce','curious','playful','social','patient','trust']
 // What it wants. base: the weight when nothing presses. rise: how steeply a
 // need lifts it. hours: how long until the need is full.
 const drives=['safety','water','food','shelter','defend','company','rest','look','play','mate','young','build']
 // What a player learns about it, and how long each text may be. `latin` is
 // for what exists or existed. Every creature needs the others.
 const lore={group:60,latin:60,spot:160,lives:160,eats:160,special:160}
 // The types everything goes back to. A cast's own types build on them.
 const roots={
  thing:{kind:'object',hp:50,size:1},
  animal:{is:'thing',kind:'creature',hp:60,speed:5,turn:9,nature:{bold:[.3,.7],fierce:[.1,.4],curious:[.2,.6],playful:[.1,.4],social:[.3,.7],patient:[.3,.7],trust:[.1,.5]},
   drives:{safety:{base:.3,rise:1},water:{base:.1,rise:3,hours:18},food:{base:.12,rise:3,hours:30},rest:{base:.08,rise:2,hours:16},company:{base:.15,rise:1.5,hours:3},look:{base:.1,rise:1,hours:1}}},
  person:{is:'animal',group:'person',hp:100,speed:4,nature:{bold:[.3,.8],curious:[.4,.9],social:[.4,.9]}},
  machine:{is:'thing',kind:'creature',hp:120,speed:5,turn:8,nature:{bold:[.8,1],fierce:[.2,.8],patient:[.6,1]}}}
 const limits={family:8,route:40,things:60,cast:400000,thing:24000,deep:5,abilities:6,habits:4,packages:6,skills:12}
 // What a change to a built-in animal leaves alone: homes, saves and drawings go by it.
 const steady=['reserve','home','roams','form','party','group','apart','habitat','tracks','breathes','names','dimorphism','males','grow','horn','points','sack','udder','shelf','giant','pet']
 // What stands or drives in the world without being an animal, by its row in
 // kinds.js. A change says how each gives and gets damage.
 const fixtures=['vehicle','titan','bush','lampPost','bench','stall','bin','hydrant','trafficLight','car','planter','cabin','house','signboard','mailbox','fence','rack','scarecrow','hive','trough','lantern','well','boulder','hedge']
 const layers=['nature','drives','abilities','lore','life','effects','feels','wants']

 // How a kind of animal lives in the world: `life`. The engine's own animals
 // are made of it (source/ecology.mjs). A list is one of these words, a pair the
 // lowest and highest number. The order of the words is the engine's: add at the end.
 const life={
  reserve:'text',habitat:'text',tracks:'text',
  form:'solo pair herd pack pod pride colony school flock family sounder coalition bloom gathering'.split(' '),
  party:[1,48,2],group:[1,48,2],roams:[.1,24],apart:[60,5000],
  response:'shy curious bold'.split(' '),wary:[0,5],territorial:'yes',
  home:'den burrow nest roost hive mound lodge bed reed reef shoal range rock flower ice'.split(' '),
  diet:'graze browse hunt forage fish nectar filter scavenge'.split(' '),menu:'words',quarry:[0,1e6],
  active:'day night dawn any'.split(' '),breathes:'air water'.split(' '),
  escape:'run zigzag freeze stand'.split(' '),play:[0,1],watch:[0,1],team:[0,1],fierce:[0,1],trust:[0,1],
  names:'words',dimorphism:[.4,1.6],males:[-1,1],grow:[.38,1],points:[0,8],sack:[0,1],udder:[0,1],
  horn:'none antler rack ram ibex cow goat tusk ivory ossicone'.split(' '),
  walk:[.01,20],run:[.02,20],wings:{style:'ground soar cloud line'.split(' '),low:[.1,1000],high:[.1,1000],pace:[.1,60],loop:[1,1000],aloft:[1,3600],rest:[1,3600]},
  calls:{call:'howl bark yelp roar growl bellow bleat whinny grunt trumpet bugle hoot shriek whistle song chatter squawk quack honk croak chirr buzz hiss rattle meow'.split(' '),hz:[20,20000],reach:[1,20000],often:[.1,200],when:'day night dawn any'.split(' '),alarm:null},
  foot:{shape:'cloven hoof dog cat bear round bird web hand hare camel'.split(' '),cm:[.05,200],flies:'yes'},
  scat:'pellets balls pat twist splash tubes'.split(' '),pet:'dog cat'.split(' '),shelf:'text',giant:'yes'}
 life.calls.alarm=life.calls.call
 function checkLife(v,at,bad,rule=life){
  if(!plain(v))return bad(at,'must be an object')
  for(const [k,q] of Object.entries(v)){
   const r=has(rule,k)?rule[k]:null,here=at+'.'+k
   if(!r)bad(at,'unknown field '+k+'. Known: '+Object.keys(rule).join(', '))
   else if(r==='text'){if(typeof q!=='string'||q.length<2||q.length>120)bad(here,'must be text of at most 120 characters')}
   else if(r==='yes'){if(typeof q!=='boolean')bad(here,'must be true or false')}
   else if(r==='words'){if(!Array.isArray(q)||!q.length||q.length>30||q.some(w=>typeof w!=='string'||w.length>30))bad(here,'must be a list of words')}
   else if(k==='horn'){if(!Array.isArray(q)||!r.includes(q[0])||q.length>3||q.slice(1).some(n=>!(n>=0&&n<=4)))bad(here,'must be [kind, metres of a male, metres of a female], with a kind from '+r.join(', '))}
   else if(plain(r)){checkLife(q,here,bad,r);if(plain(q))for(const m of Object.keys(r))if(q[m]===undefined&&r[m]!=='yes')bad(here,'needs '+m)}
   else if(typeof r[0]==='string'){if(!r.includes(q))bad(here,'must be one of '+r.join(', '))}
   else if(k==='quarry'){if(!Array.isArray(q)||q.length!==2||!q.every(Number.isFinite)||q[0]<0||q[1]<=q[0])bad(here,'must be [lightest, heaviest] in kilograms')}
   else if(r.length===3){if(!Array.isArray(q)||q.length!==2||!q.every(Number.isInteger)||q[0]<r[0]||q[1]>r[1]||q[0]>q[1])bad(here,'must be [fewest, most], from '+r[0]+' to '+r[1])}
   else if(!Number.isFinite(q)||q<r[0]||q>r[1])bad(here,'must be a number from '+r[0]+' to '+r[1])
  }
 }

 // The chain of types above a record, nearest first, or why there is none.
 function above(things,o){
  const chain=[],seen=new Set([o?.id])
  for(let at=o?.is;at!==undefined;){
   const t=things.get(at)||(has(roots,at)?roots[at]:null)
   if(!t)return {chain,why:'there is no type "'+at+'"'}
   if(things.has(at)&&seen.has(at))return {chain,why:'it goes round in a circle at "'+at+'"'}
   seen.add(at);if(things.has(at))chain.push(t);else{for(let k=at;k;k=roots[k].is)chain.push(roots[k]);break}
   if(chain.filter(q=>things.has(q.id)).length>=limits.deep)return {chain,why:'more than '+limits.deep+' types above it'}
   at=t.is
  }
  return {chain}
 }
 // One record with everything it inherits. Later levels win field by field.
 // Traits, drives and abilities are combined one by one, and an ability that is
 // false is taken away. A body or a model is taken whole, but for its coat.
 function whole(things,o){
  return joined(levels(things,[...above(things,o).chain].reverse().concat(o)),o)
 }
 // Each type and the record itself, with the packages it names right before it.
 // So a package adds to what is inherited, and what the record says still wins.
 function levels(things,chain){
  return chain.flatMap(t=>[...(Array.isArray(t?.with)?t.with:[]).map(id=>things.get(id)).filter(p=>p?.kind==='package'),t])
 }
 // A world with the settings of the worlds it starts from, or null.
 function planetOf(things,t){
  const chain=[];let q=t
  while(q?.kind==='world'&&!chain.includes(q)){chain.unshift(q);if((q.is??'earth')==='earth')return {name:t.name,world:Object.assign({},...chain.map(w=>w.world))};q=things.get(q.is)}
  return null
 }
 function joined(chain,o){
  const out={},packages=[],habits=[]
  for(const t of chain){
   const pack=t.kind==='package'
   if(pack){if(packages.includes(t.id))continue;packages.push(t.id);habits.push(...t.habits||[])}
   for(const [k,v] of Object.entries(t)){
    if(['is','of','abstract','about','id','with'].includes(k)||pack&&!packed.includes(k)||pack&&k==='habits')continue
    if(layers.includes(k)&&plain(v)){out[k]={...out[k]};for(const [n,q] of Object.entries(v)){if(q===false)delete out[k][n];else out[k][n]=plain(q)&&plain(out[k][n])?{...out[k][n],...q}:q}}
    else if((k==='body'||k==='screen')&&plain(v)&&plain(out[k]))out[k]={...out[k],...v}
    else out[k]=v
   }
  }
  if(habits.length)out.habits=[...habits,...out.habits||[]]
  return {...out,id:o.id,about:o.about||'',...o.is!==undefined&&{is:o.is},...packages.length&&{packages}}
 }
 const index=cast=>new Map((Array.isArray(cast?.things)?cast.things:[]).filter(plain).map(t=>[t.id,t]))
 // A model with the parts of others put in, so a wheel is written once.
 function built(things,model,scale=1,at=[0,0,0],depth=0){
  if(!plain(model)||!Array.isArray(model.parts)||depth>3)return []
  return model.parts.flatMap(p=>{
   const spot=(p?.at||[0,0,0]).map((n,i)=>at[i]+n*scale)
   if(p?.part!==undefined){const t=things.get(p.part);return t?built(things,whole(things,t).model,scale*(p.size??1),spot,depth+1):[]}
   return [{...p,at:spot,size:Array.isArray(p.size)?p.size.map(n=>n*scale):p.size*scale,...p.thick!==undefined&&{thick:p.thick*scale}}]
  })
 }
 const ability=(things,name)=>{const t=things.get(name);return t?.kind==='ability'?t:has(castSkills.abilities,name)?castSkills.abilities[name]:has(castSkills.crafts,name)?castSkills.crafts[name]:null}
 const crafts=['gnaw','carry','place']

 function check(cast){
  const problems=[],bad=(at,text)=>{if(problems.length<40)problems.push(at+': '+text)}
  if(!plain(cast))return ['cast: must be one object']
  let size=0
  try{size=JSON.stringify(cast).length}catch{return ['cast: must be plain data']}
  if(size>limits.cast)return ['cast: larger than '+limits.cast+' characters']
  const text=(v,most,at,must)=>{if(v===undefined?must:typeof v!=='string'||v.length>most||must&&v.trim().length<2)bad(at,'must be text of at most '+most+' characters')}
  const num=(v,lo,hi,at)=>{if(v!==undefined&&(!Number.isFinite(v)||v<lo||v>hi))bad(at,'must be a number from '+lo+' to '+hi)}
  for(const k of Object.keys(cast))if(!['id','name','about','things'].includes(k))bad('cast','unknown field '+k+'. Known: name, about, things')
  text(cast.name,30,'cast.name',true);text(cast.about,400,'cast.about')
  if(!Array.isArray(cast.things)||!cast.things.length||cast.things.length>limits.things)return bad('cast.things','must be a list of 1 to '+limits.things),problems
  const things=index(cast)
  cast.things.forEach((t,i)=>{
   const at='cast.things['+i+']'
   if(!plain(t))return bad(at,'must be an object')
   if(typeof t.id!=='string'||!named.test(t.id))return bad(at+'.id','must be a simple name that starts with a small letter')
   if(cast.things.findIndex(q=>q?.id===t.id)!==i)bad(at+'.id','"'+t.id+'" is there twice')
   if(has(roots,t.id))bad(at+'.id','"'+t.id+'" is one of the types that everything is built on')
   if(JSON.stringify(t).length>limits.thing)bad(at,'larger than '+limits.thing+' characters')
   const form=formOf(t.kind),fields=[...common,...form.fields]
   for(const k of form.needs||[])if(t[k]===undefined)bad(at+'.'+k,'is missing, and every '+t.kind+' needs it')
   for(const k of Object.keys(t))if(!fields.includes(k))bad(at,'unknown field '+k+'. Known: '+fields.join(', '))
   text(t.name,30,at+'.name',true);text(t.about,300,at+'.about')
   if(t.kind!==undefined&&!kinds.includes(t.kind))bad(at+'.kind','must be one of '+kinds.join(', '))
   if(t.type!==undefined&&(typeof t.type!=='string'||!word.test(t.type)))bad(at+'.type','must be one simple word')
   if(t.categories!==undefined&&(!Array.isArray(t.categories)||t.categories.length>8||t.categories.some(c=>typeof c!=='string'||!word.test(c))))bad(at+'.categories','must be a list of at most 8 simple words')
   if(t.abstract!==undefined&&typeof t.abstract!=='boolean')bad(at+'.abstract','must be true or false')
   if(t.of!==undefined&&(!things.has(t.of)||t.of===t.id))bad(at+'.of','names the thing it is a part of, and there is no other "'+t.of+'"')
   if(t.kind==='ability'){
    if(t.is!==undefined)bad(at+'.is','an ability stands alone')
    if(has(castSkills.abilities,t.id)||has(castSkills.crafts,t.id))bad(at+'.id','there is an ability "'+t.id+'" already')
    const settings=t.settings??{}
    if(!plain(settings)||Object.keys(settings).length>10)return bad(at+'.settings','must be an object with at most 10 settings')
    for(const [k,s] of Object.entries(settings)){
     if(!named.test(k))bad(at+'.settings','"'+k+'" is not a simple name')
     if(!plain(s)||(s.color?s.color!==true||!hex.test(s.def):![s.lo,s.hi,s.def].every(Number.isFinite)||s.lo>s.def||s.def>s.hi))bad(at+'.settings.'+k,'must be {lo, hi, def}, or {color:true, def:"#bfe6ff"}')
    }
    const {id,kind,type,categories,of,abstract,...rest}=t
    return castSkills.check({...rest,settings},at,bad,settings)
   }
   if(t.kind==='place'){
    // A family that lives somewhere in the open world, and the land it needs.
    if(t.is!==undefined)bad(at+'.is','a place stands alone')
    const spot=(p,here)=>{if(!Array.isArray(p)||p.length!==2||p.some(n=>!Number.isFinite(n)||Math.abs(n)>3e7))bad(here,'must be [metres east, metres north] of the village')}
    if(t.at!==undefined)spot(t.at,at+'.at')
    if(t.land!==undefined){
     if(!plain(t.land)||Object.keys(t.land).some(k=>k!=='brook'))bad(at+'.land','may have a brook')
     else if(t.land.brook!==undefined){
      const b=t.land.brook,here=at+'.land.brook'
      if(!plain(b)||Object.keys(b).some(k=>!['route','wide','fall'].includes(k)))bad(here,'may have route, wide and fall')
      else{
       num(b.wide,6,60,here+'.wide');num(b.fall,.002,.1,here+'.fall')
       if(!Array.isArray(b.route)||b.route.length<2||b.route.length>limits.route)bad(here+'.route','must be 2 to '+limits.route+' places, from its spring to its mouth')
       else b.route.forEach((p,j)=>spot(p,here+'.route['+j+']'))
      }
     }
    }
    if(!Array.isArray(t.family)||!t.family.length||t.family.length>limits.family)return bad(at+'.family','must be a list of 1 to '+limits.family)
    t.family.forEach((f,j)=>{
     const here=at+'.family['+j+']',who=plain(f)&&things.get(f.who)
     if(!plain(f)||Object.keys(f).some(k=>!['who','size'].includes(k)))return bad(here,'must be {who, size}')
     num(f.size,.1,3,here+'.size')
     const all=who&&who.kind!=='place'&&who.kind!=='ability'&&!above(things,who).why&&whole(things,who)
     if(!all||who.abstract||all.kind!=='creature')return bad(here+'.who','there is no creature "'+f.who+'"')
     if(all.drives?.build)for(const k of crafts)if(!all.abilities?.[k])bad(here+'.who','"'+f.who+'" wants to build and cannot '+k)
    })
    return
   }
   if(t.kind==='world'){
    // A planet: the Earth, or another world, with other settings (docs/worlds.md).
    const from=planetOf(things,t)
    if(!from)bad(at+'.is','must be earth, or another world that leads back to it')
    return planetMaker.check(t.world,at+'.world',bad)
   }
   if(t.kind==='package'){
    if(t.is!==undefined)bad(at+'.is','a package stands alone')
    if(!packed.some(k=>t[k]!==undefined))bad(at,'brings nothing. It may have '+packed.join(', '))
   }
   if(t.with!==undefined){
    if(!Array.isArray(t.with)||t.with.length>limits.packages||new Set(t.with).size!==t.with.length)bad(at+'.with','must be a list of at most '+limits.packages+' different packages')
    else t.with.forEach((p,j)=>{if(things.get(p)?.kind!=='package')bad(at+'.with['+j+']','there is no package "'+p+'"')})
   }
   const {why}=above(things,t)
   if(why)return bad(at+'.is',why)
   if(['ability','place','change','package','world'].includes(things.get(t.is)?.kind))return bad(at+'.is','that is not a type')
   const all=whole(things,t)
   if(things.has(t.is)&&(things.get(t.is).kind==='display')!==(t.kind==='display'))return bad(at+'.is','a thing of the screen builds on another one, and nothing else does')
   if(t.kind==='display'){
    if(has(roots,t.is))return bad(at+'.is','a thing of the screen builds on another one, or on nothing')
    if(!all.screen)return t.abstract||bad(at+'.screen','is missing. It says how the thing looks on the screen (games.md)')
    return globalThis.gameCheck?.checkScreen?.(all.screen,at+'.screen',bad)
   }
   if(t.group!==undefined&&!has(groups,t.group))bad(at+'.group','must be one of '+Object.keys(groups).join(', '))
   if(t.hunts!==undefined&&(!Array.isArray(t.hunts)||t.hunts.length>8||t.hunts.some(g=>!has(groups,g))))bad(at+'.hunts','must be a list from '+Object.keys(groups).join(', '))
   num(t.size,.05,12,at+'.size');num(t.kg,.01,1e6,at+'.kg');num(t.hp,1,1e5,at+'.hp');num(t.speed,0,40,at+'.speed');num(t.turn,.1,60,at+'.turn');num(t.hover,0,60,at+'.hover')
   const vessel=gameCheck.vessel(bad);for(const k of Object.keys(vessel))if(t[k]!==undefined)vessel[k](t[k],at+'.'+k)
   gameCheck.vesselFits(all,!!all.model,bad,at)
   for(const k of ['fixed','lasts'])if(t[k]!==undefined&&typeof t[k]!=='boolean')bad(at+'.'+k,'must be true or false')
   if(t.nature!==undefined){if(!plain(t.nature))bad(at+'.nature','must be an object');else for(const [k,v] of Object.entries(t.nature)){
    if(!traits.includes(k))bad(at+'.nature','unknown trait '+k+'. Known: '+traits.join(', '))
    else if(!Array.isArray(v)||v.length!==2||!v.every(Number.isFinite)||v[0]<0||v[1]>1||v[0]>v[1])bad(at+'.nature.'+k,'must be [lowest, highest], from 0 to 1')}}
   if(t.effects!==undefined)effects.check(t.effects,at+'.effects',bad)
   weighing.check(t,at,bad)
   if(t.life!==undefined)checkLife(t.life,at+'.life',bad)
   if(t.kind==='change'){
    if(t.is!==undefined)bad(at+'.is','a change stands alone')
    if((t.wild===undefined)===(t.thing===undefined))bad(at,'needs wild, the name of a built-in animal, or thing')
    if(t.thing!==undefined){
     if(!fixtures.includes(t.thing))bad(at+'.thing','must be one of '+fixtures.join(', '))
     for(const k of Object.keys(t))if(!['id','name','about','kind','type','categories','thing','effects'].includes(k))bad(at+'.'+k,'a change to a thing takes only effects')
     if(!plain(t.effects)||Object.keys(t.effects).some(k=>k!=='damage'))bad(at+'.effects','must be {"damage":{…}} for a thing')
    }
    for(const k of steady)if(plain(t.life)&&t.life[k]!==undefined)bad(at+'.life.'+k,'cannot change while the game runs')
    if([t.nature,t.drives,t.life].some(q=>plain(q)&&Object.values(q).includes(false)&&q!==t.life))bad(at,'a change replaces, it takes nothing away')
   }
   if(t.drives!==undefined){if(!plain(t.drives))bad(at+'.drives','must be an object');else for(const [k,v] of Object.entries(t.drives)){
    if(!drives.includes(k))bad(at+'.drives','unknown drive '+k+'. Known: '+drives.join(', '))
    else if(v!==false){if(!plain(v)||Object.keys(v).some(q=>!['base','rise','hours'].includes(q)))bad(at+'.drives.'+k,'may have base, rise and hours');else{num(v.base,0,1,at+'.drives.'+k+'.base');num(v.rise,1,4,at+'.drives.'+k+'.rise');num(v.hours,.05,2000,at+'.drives.'+k+'.hours')}}}}
   if(t.abilities!==undefined){if(!plain(t.abilities))bad(at+'.abilities','must be an object');else for(const [k,v] of Object.entries(t.abilities)){
    const a=ability(things,k)
    if(!a)bad(at+'.abilities','nobody has written an ability "'+k+'". Known: '+[...Object.keys(castSkills.abilities),...Object.keys(castSkills.crafts)].join(', '))
    else if(v!==false)castSkills.checkSettings(v,plain(a.settings)?a.settings:{},at+'.abilities.'+k,bad)}}
   if(!all.packages&&Object.keys(all.abilities||{}).length>limits.abilities)bad(at+'.abilities','at most '+limits.abilities+', with those it inherits')
   if(all.packages&&Object.keys(all.abilities||{}).length+(all.habits||[]).length>limits.skills)bad(at+'.with','at most '+limits.skills+' abilities and habits, with those of its packages')
   if(t.habits!==undefined){if(!Array.isArray(t.habits)||t.habits.length>limits.habits)bad(at+'.habits','must be a list of at most '+limits.habits);else t.habits.forEach((h,j)=>castSkills.check(h,at+'.habits['+j+']',bad))}
   for(const [j,h] of (Array.isArray(t.habits)?t.habits:[]).entries())for(const d of Array.isArray(h?.do)?h.do:[])for(const k of ['learn','forget'])if(typeof d?.[k]==='string'&&!ability(things,d[k])?.do&&things.get(d[k])?.kind!=='package')bad(at+'.habits['+j+']','nobody has written an ability or a package "'+d[k]+'"')
   if(t.voice!==undefined&&(!Array.isArray(t.voice)||!t.voice.length||t.voice.length>8||t.voice.some(v=>v!==0&&!(v>=60&&v<=2000))))bad(at+'.voice','must be a list of 1 to 8 notes from 60 to 2000, or 0 for a rest')
   if(t.lore!==undefined){if(!plain(t.lore))bad(at+'.lore','must be an object');else for(const [k,v] of Object.entries(t.lore)){
    if(!has(lore,k))bad(at+'.lore','unknown field '+k+'. Known: '+Object.keys(lore).join(', '))
    else if(v!==false)text(v,lore[k],at+'.lore.'+k,true)}}
   text(t.wild,40,at+'.wild')
   if(t.kind!=='change'&&all.wild&&(all.body||all.model||all.kind!=='creature'))bad(at+'.wild','names an animal the engine draws, so it is a creature without a body or model of its own')
   if(all.body&&all.model)bad(at,'has a body or a model, never both')
   if(all.body&&all.kind!=='creature')bad(at,'only a creature has a body')
   // Only a finished thing needs a shape. A type may leave it to those below.
   if(all.body&&(t.body||!things.has(t.is)))castBody.check(all.body,at+'.body',problems)
   else if(!all.body&&!all.model&&!all.wild&&!t.thing&&!t.abstract&&t.kind!=='package')bad(at,'needs a body or a model, or abstract:true if it is only a type')
   if(t.model!==undefined){
    if(!plain(t.model)||Object.keys(t.model).some(k=>k!=='parts')||!Array.isArray(t.model.parts)||!t.model.parts.length||t.model.parts.length>24)bad(at+'.model','must be {parts:[...]} with 1 to 24 parts')
    else{
     t.model.parts.forEach((p,j)=>{const here=at+'.model.parts['+j+']'
      if(!plain(p))return bad(here,'must be an object')
      if(p.at!==undefined&&(!Array.isArray(p.at)||p.at.length!==3||p.at.some(n=>!Number.isFinite(n)||Math.abs(n)>20)))bad(here+'.at','must be [forward, right, up]')
      if(p.part!==undefined){
       if(Object.keys(p).some(k=>!['part','at','size'].includes(k)))bad(here,'a part that is a thing of its own takes only part, at and size')
       if(!things.has(p.part)||!whole(things,things.get(p.part)).model)bad(here+'.part','there is no thing "'+p.part+'" with a model')
       num(p.size,.05,20,here+'.size')
      }else globalThis.gameCheck?.checkSolid?.(p,here,bad)
     })
     if(!problems.length){const n=built(things,t.model).length;if(!n||n>24)bad(at+'.model','has '+n+' parts with everything put in, 1 to 24 are drawn')}
    }
   }
  })
  // Parts of parts must end somewhere.
  for(const t of things.values()){let q=t,n=0;while(q?.of&&n++<limits.things)q=things.get(q.of);if(n>limits.things){bad('cast.things','the parts of "'+t.id+'" go round in a circle');break}}
  return problems
 }
 // What a new cast must also have. Casts from before this rule still open, so
 // the game doesn't ask, only the server and the tests do.
 function missing(cast){
  const things=index(cast),out=[]
  if(Array.isArray(cast?.things))cast.things.forEach((t,i)=>{
   if(!plain(t)||t.abstract||['ability','package','world'].includes(t.kind))return
   const all=whole(things,t)
   if(all.kind==='creature')for(const k of Object.keys(lore))if(k!=='latin'&&!all.lore?.[k])out.push('cast.things['+i+'].lore.'+k+': is missing. Every creature tells players about itself, in its own record or its type')
  })
  return out.slice(0,40)
 }
 // What it can do by itself, ready to run. An ability has the same id wherever
 // it came from, so nobody has one twice.
 const skillsOf=(things,o,mark='')=>[...Object.entries(o.abilities||{}).filter(([k,own])=>own!==false&&!has(castSkills.crafts,k)).map(([k,own])=>({id:k,...castSkills.fit(ability(things,k),own===true?{}:own)})),...(o.habits||[]).map((h,i)=>({id:mark+'habit'+i,...castSkills.fit(h)}))]
 // Every record that can stand in a world, complete. Done once, on loading.
 function complete(cast){
  const things=index(cast),out=new Map()
  for(const t of things.values()){
   if(!formOf(t.kind).shape&&!formOf(t.kind).screen||t.abstract)continue
   const o=whole(things,t)
   if(o.screen){out.set(t.id,{...o,skills:[],crafts:{}});continue}
   if(o.model)o.model={parts:built(things,o.model)}
   o.crafts=Object.fromEntries(Object.entries(o.abilities||{}).filter(([k])=>has(castSkills.crafts,k)).map(([k,own])=>[k,Object.fromEntries(Object.entries(castSkills.crafts[k].settings).map(([n,s])=>[n,own?.[n]??s.def]))]))
   o.skills=skillsOf(things,o)
   out.set(t.id,o)
  }
  return {things:out,worlds:new Map([...things.values()].filter(t=>t.kind==='world'&&!t.abstract).map(t=>[t.id,planetMaker.clean(planetOf(things,t))])),places:[...things.values()].filter(t=>t.kind==='place'),learn:name=>{
   const p=things.get(name);if(p?.kind==='package')return {id:name,package:true,skills:skillsOf(things,p,name+'.'),...Object.fromEntries(['nature','drives','voice','effects','feels','wants'].filter(k=>p[k]).map(k=>[k,p[k]]))}
   const a=ability(things,name);return a?.do&&{id:name,...castSkills.fit(a,{})}
  }}
 }
 // Rows for the tables, one for each thing, and one for each shared part.
 function rows(cast){
  const things=index(cast)
  return {things:cast.things.map(t=>{const o=formOf(t.kind).shape||formOf(t.kind).screen?whole(things,t):t;return {id:t.id,kind:o.kind||'object',name:t.name,type:o.type||'',categories:[...new Set(o.categories||[])].join(','),is:t.is||'',of:t.of||'',group:o.group||'',hunts:(o.hunts||[]).join(' '),abstract:t.abstract||t.kind==='package'?1:0,data:JSON.stringify(t)}}),
   uses:cast.things.flatMap(t=>[...new Set([...(t.model?.parts||[]).map(p=>p?.part).filter(Boolean),...Object.keys(t.abilities||{}).filter(k=>things.has(k)),...(t.family||[]).map(f=>f.who),...(t.with||[])])].map(part=>({whole:t.id,part})))}
 }
 // A record with what its own types give it, but without the types everything is built on.
 const own=(cast,id)=>{const things=index(cast),o=things.get(id);return o?joined(levels(things,[...above(things,o).chain].filter(t=>things.get(t.id)===t).reverse().concat(o)),o):null}
 return {check,life,own,missing,complete,rows,whole:(cast,id)=>{const all=index(cast);return all.has(id)?whole(all,all.get(id)):null},groups,traits,drives,roots,limits,kinds,packed,lore,steady,fixtures}
})()
