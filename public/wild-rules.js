// Settings a game can change for any kind of animal, for as long as the game
// runs. They live in memory only, so a game cannot alter a saved world.
//  wildRules.set('Lion',{count:3,aggression:4,hunger:5})
//  wildRules.rally('Lion',{x:0,y:-60})   gives the kind a place to gather
//  wildRules.charisma(0)                 animals treat the player as a stranger
//  wildRules.reset()                     back to nature
// kind is a species number, a species name, or '*' for every kind.
// 1 is normal for each. count 0 means none. aggression 0 is harmless, and
// above 1.5 the kind goes for people. hunger 0 is never hungry.
// Charisma belongs to a person, not to a kind. Everybody has 1: most animals
// are at ease with them. At 0 they keep away or run. Above 1 the shy kinds
// come round too. The player's is set here, a resident's is a trait in
// characters.js. It holds in shared rooms as well.
globalThis.wildRules=(()=>{
 const fresh=()=>({count:1,aggression:1,hunger:1}),limits={count:1000,aggression:10,hunger:20}
 let rows=new Map(),places=new Map(),engine=null,folkAt=-Infinity,charm=1
 const live=()=>typeof alpine!=='undefined'?alpine.hydro?.():null
 function index(kind){
  if(kind==='*'||kind===-1)return -1
  const t=typeof kind==='string'?species.findIndex(n=>n.toLowerCase()===kind.trim().toLowerCase()):kind
  if(!Number.isInteger(t)||t<0||t>=species.length)throw new Error('Unknown animal '+kind)
  return t
 }
 // Everyone's animals are shared in a room. One player cannot change them.
 const shared=()=>typeof room!=='undefined'&&!!room
 function apply(m){
  if(!m?.wildRule)return
  engine=m
  m.charisma?.(charm)
  m.wildRule(-2,1,1);m.wildCount?.(-2,1)
  for(let t=-1;t<species.length;t++){const p=places.get(t);m.wildRally(t,p?.x||0,p?.y||0,+(!!p&&!shared()))}
  if(shared())return
  for(const [t,r] of rows){m.wildRule(t,r.hunger,r.aggression);m.wildCount?.(t,r.count)}
 }
 function set(kind,change){
  const t=index(kind),r={...rows.get(t)||fresh()}
  for(const [k,v] of Object.entries(change||{})){
   if(!(k in limits)||!Number.isFinite(v))throw new Error('Unknown animal setting '+k)
   r[k]=Math.max(0,Math.min(limits[k],v))
  }
  rows.set(t,r);apply(live())
  return get(kind)
 }
 function get(kind){
  const t=index(kind),all=rows.get(-1)||fresh(),r=t<0?fresh():rows.get(t)||fresh()
  if(shared())return fresh()
  return {count:all.count*r.count,aggression:all.aggression*r.aggression,hunger:all.hunger*r.hunger}
 }
 function rally(kind,place){
  const t=index(kind)
  if(place){
   if(!Number.isFinite(place.x+place.y))throw new Error('A gathering place needs x and y')
   places.set(t,{x:place.x,y:place.y})
  }else places.delete(t)
  apply(live())
 }
 function charisma(v){
  if(v!==undefined){
   if(!Number.isFinite(v))throw new Error('Charisma needs a number')
   charm=Math.max(0,Math.min(10,v));live()?.charisma?.(charm)
  }
  return charm
 }
 // 0 to 1, for animals the page moves by itself.
 const trust=type=>Math.min(1,charm*(lifeProfiles[type]?.trust??1))
 function reset(){rows=new Map();places=new Map();charm=1;apply(live())}
 let inRoom=false
 function tick(m){
  if(m!==engine||inRoom!==shared()){inRoom=shared();if(rows.size||places.size||charm!==1||engine)apply(m);engine=m}
  if(s.time<folkAt)folkAt=-Infinity
  const hit=m.wildBlow?.()
  if(hit){const [x,y,a]=new Float64Array(m.memory.buffer,hit,3);if(typeof trail!=='undefined')trail.mauled?.(x,y,a)}
  if(s.time-folkAt<.2||!m.clearFolk)return
  folkAt=s.time;m.clearFolk()
  const enraged=[...rows.values()].some(r=>r.aggression>1.5),disliked=typeof characters!=='undefined'&&characters.list.some(p=>p.traits.charisma<.5)
  if((enraged||disliked)&&typeof trail!=='undefined')for(const p of trail.people?.()||[])if(enraged||p.charisma<.5)m.noteFolk(p.x,p.y,p.charisma??1)
 }
 return {set,get,rally,charisma,trust,reset,tick}
})()
// What one animal is after: every mission it has now, most urgent first, with
// its place, and the way it is heading. The engine decides by these weights.
globalThis.wildMotives=(()=>{
 const points=['east','northeast','north','northwest','west','southwest','south','southeast']
 const way=(dx,dy)=>points[(Math.round(Math.atan2(dy,dx)*4/Math.PI)+8)%8]
 const strength=w=>w>=.8?'urgent':w>=.55?'strong':w>=.3?'some':'slight'
 // The engine's kinds of meal, in the words of the species that eats it.
 const meal=(type,kind)=>{
  const p=lifeProfiles[type],own=p?.meals||[]
  return kind===4?'crops':kind===8?'carrion':kind===7?'nectar':kind===6?(own.length===1?own[0]:p?.food==='hunt'?'fish':'water plants'):own[kind-1]||({graze:'grass',browse:'leaves',forage:'seeds'})[p?.food]||'food'
 }
 const names=['Safety','Water','Food','Shelter','Rival','Herd','Gathering','People','Rest','Look around','Mate']
 const colors=['#ff9d8a','#74d9ff','#ffd275','#b7a5ff','#ff9d8a','#9ff0c0','#ffb25c','#ff7f6e','#b7a5ff','#c8dfe8','#ff9fd0']
 function of(id){
  const m=typeof alpine!=='undefined'?alpine.hydro?.():null,ptr=m?.wildMotives?.(id)
  if(!ptr)return null
  const f=new Float64Array(m.memory.buffer,ptr,61).slice(),[now,action,yaw,speed,gx,gy]=f
  const at=m.wildSpot?.(id),[x,y,type]=at?new Float64Array(m.memory.buffer,at,3):[NaN,NaN,-1]
  const where=(u,v)=>{const d=Math.hypot(u-x,v-y);return d<1.5?'here':Math.round(d)+' m '+way(u-x,v-y)}
  // A tie keeps its place in the list, except for the one it acts on.
  const missions=[]
  for(let i=0;i<11;i++){
   const [,weight,u,v,kind]=f.slice(6+5*i,11+5*i)
   if(weight<.1&&i!==now)continue
   const known=kind>=0,track=kind>=2000?species[kind-2000]:'',prey=kind>=1000&&!track?species[kind-1000]:'',food=i===2&&known&&kind<1000?meal(type,kind):'',spot=known?' · '+where(u,v):''
   let text=names[i]
   if(i===0)text=action===4?'Run for safety':action===5?'Hide':'Watch for danger'
   if(i===1)text=known&&kind===1?'Drink rain water':(action===18?'Drink':'Find water')+(known?kind===1?'':spot:' · none known')
   if(i===2)text=action===16?'Eat '+prey+' · here':action===8?'Chase '+prey+spot:action===7?'Stalk '+prey+spot:
    prey?'Hunt '+prey+spot:track?'Track '+track+spot:food?'Eat '+food+spot:'Look for '+(lifeProfiles[type]?.eats?.[0]||'food')
   if(i===3)text=(action===0&&i===now?'Rest in shelter':'Go to shelter')+spot
   if(i===4)text=['Drive off a rival','Fight back','Defend the group','Defend its young'][known?kind:0]+(kind>0?spot:'');if(i===5)text='Stay with the group';if(i===6)text='Gather'+spot
   if(i===7)text='Attack people';if(i===8)text=action===11?'Catch its breath':'Rest'
   if(i===9)text=action===13?'Say hello':'Look around'
   if(i===10)text=action===15&&i===now?'Fight a rival for a mate':'Court a female'
   missions.push({kind:names[i].toLowerCase(),text,weight:Math.min(1,Math.max(0,weight)),strength:strength(weight),now:i===now,x:known?u:undefined,y:known?v:undefined,color:colors[i],prey,food:food||(track?track+' tracks':'')})
  }
  missions.sort((a,b)=>b.weight-a.weight||b.now-a.now)
  const first=missions.find(q=>q.now),moving=speed>.12
  const label=first?.prey||first?.food&&first.food[0].toUpperCase()+first.food.slice(1)||{water:'Water',food:'Food',shelter:'Shelter',gathering:'Gathering'}[first?.kind]
  return {missions,action,yaw,speed,heading:moving?'Heading '+way(Math.cos(yaw),Math.sin(yaw))+' · '+speed.toFixed(1)+' m/s':'Standing, facing '+way(Math.cos(yaw),Math.sin(yaw)),
   target:first&&first.x!==undefined&&Math.hypot(first.x-x,first.y-y)>1.5?{x:first.x,y:first.y,color:first.color,label:label||'Heading here'}:null}
 }
 return {of,meal}
})()
