// Settings a game can change for any kind of animal, for as long as the game
// runs. They live in memory only, so a game cannot alter a saved world.
//  wildRules.set('Lion',{count:3,aggression:4,hunger:5})
//  wildRules.rally('Lion',{x:0,y:-60})   gives the kind a place to gather
//  wildRules.charisma(0)                 animals treat the player as a stranger
//  wildRules.reset()                     back to nature
// kind is a species number, a species name, or '*' for every kind.
// 1 is normal for each. count 0 means none. aggression 0 is harmless, and
// above 1.5 the kind goes for people. hunger 0 is never hungry. pace is how many
// times faster than usual the kind does everything it does on its feet.
// Charisma belongs to a person, not to a kind. Everybody has 1: most animals
// are at ease with them. At 0 they keep away or run. Above 1 the shy kinds
// come round too. The player's is set here, a resident's is a trait in
// characters.js. It holds in shared rooms as well.
globalThis.wildRules=(()=>{
 const fresh=()=>({count:1,aggression:1,hunger:1,pace:1}),limits={count:1000,aggression:10,hunger:20,pace:20}
 let rows=new Map(),places=new Map(),speeds=new Map(),engine=null,folkAt=-Infinity,charm=1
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
  globalThis.animalKinds?.give(m,!shared())
  m.wildRule(-2,1,1);m.wildCount?.(-2,1)
  for(let t=-1;t<species.length;t++){const p=places.get(t);m.wildRally(t,p?.x||0,p?.y||0,+(!!p&&!shared()))}
  for(let t=0;t<species.length;t++)m.wildHaste?.(t,hurry(t))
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
  return {count:all.count*r.count,aggression:all.aggression*r.aggression,hunger:all.hunger*r.hunger,pace:all.pace*r.pace}
 }
 // God mode's own factor on top of what a game asks for. creature-speeds.js
 // sets and keeps it. Pets and mounts ask here too.
 const hurry=t=>shared()?1:Math.max(.1,Math.min(20,(speeds.get(t)||1)*get(t).pace))
 function speed(kind,factor){
  const t=index(kind)
  if(factor===1)speeds.delete(t);else speeds.set(t,factor)
  live()?.wildHaste?.(t,hurry(t));return hurry(t)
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
  if(m!==engine||inRoom!==shared()){inRoom=shared();if(rows.size||places.size||speeds.size||charm!==1||engine)apply(m);engine=m}
  if(s.time<folkAt)folkAt=-Infinity
  const hit=m.wildBlow?.()
  if(hit){const [x,y,a]=new Float64Array(m.memory.buffer,hit,3);if(typeof trail!=='undefined')trail.mauled?.(x,y,a)}
  if(s.time-folkAt<.2||!m.clearFolk)return
  folkAt=s.time;m.clearFolk()
  const enraged=[...rows.values()].some(r=>r.aggression>1.5),disliked=typeof characters!=='undefined'&&characters.list.some(p=>p.traits.charisma<.5)
  if((enraged||disliked)&&typeof trail!=='undefined')for(const p of trail.people?.()||[])if(enraged||p.charisma<.5)m.noteFolk(p.x,p.y,p.charisma??1)
 }
 return {set,get,rally,refresh:()=>apply(live()),charisma,trust,reset,tick,hurry,speed,factor:kind=>speeds.get(index(kind))||1}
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
   const known=kind>=0,track=kind>=2000?species[kind-2000]:'',prey=i===2&&kind>=1000&&!track?species[kind-1000]:'',food=i===2&&known&&kind<1000?meal(type,kind):'',spot=known?' · '+where(u,v):''
   let text=names[i]
   if(i===0)text=action===4?'Run for safety':action===5?'Hide':'Watch for danger'
   if(i===1)text=known&&kind===1?'Drink rain water':(action===18?'Drink':'Find water')+(known?kind===1?'':spot:' · none known')
   if(i===2)text=action===16?'Eat '+prey+' · here':action===8?'Chase '+prey+spot:action===7?'Stalk '+prey+spot:
    prey?'Hunt '+prey+spot:track?'Track '+track+spot:food?'Eat '+food+spot:'Look for '+(lifeProfiles[type]?.eats?.[0]||'food')
   if(i===3)text=(action===0&&i===now?'Rest in shelter':'Go to shelter')+spot
   if(i===4)text=['Drive off a rival','Fight back','Defend the group','Defend its young'][known?kind:0]+(kind>0?spot:'');if(i===5)text='Stay with the group';if(i===6)text=['Gather','','Go there','Go home','Wait here'][known?kind:0]+(kind===4?'':spot)
   if(i===7)text='Attack people';if(i===8)text=action===11?'Catch its breath':'Rest'
   if(i===9)text=action===13?'Say hello':'Look around'
   if(i===10)text=action===15&&i===now?'Fight a rival for a mate':'Court a female'
   missions.push({kind:names[i].toLowerCase(),text,weight:Math.min(1,Math.max(0,weight)),strength:strength(weight),now:i===now,x:known?u:undefined,y:known?v:undefined,color:colors[i],prey,food:food||(track?track+' tracks':'')})
  }
  missions.sort((a,b)=>b.weight-a.weight||b.now-a.now)
  // Whom it fled from in the last few seconds: a kind, or a person.
  const fear=f[10],threat=fear>=1000?species[fear-1000]:fear===500?'person':''
  const first=missions.find(q=>q.now),moving=speed>.12
  const label=first?.prey||first?.food&&first.food[0].toUpperCase()+first.food.slice(1)||{water:'Water',food:'Food',shelter:'Shelter',gathering:'Gathering'}[first?.kind]
  return {missions,threat,action,yaw,speed,heading:moving?'Heading '+way(Math.cos(yaw),Math.sin(yaw))+' · '+speed.toFixed(1)+' m/s':'Standing, facing '+way(Math.cos(yaw),Math.sin(yaw)),
   target:first&&first.x!==undefined&&Math.hypot(first.x-x,first.y-y)>1.5?{x:first.x,y:first.y,color:first.color,label:label||'Heading here'}:null}
 }
 // Why one animal is where it is, in words, for the diagnostics tool and for
 // notes from the game. The row is written by wildPlight in minds.h.
 const doing=['resting','looking around','eating','going home','running away','sheltering','watching','stalking','chasing','joining its group','investigating','catching its breath','travelling','sniffing','charging','facing a rival','feeding','going to water','drinking','swimming to shore']
 const walls=['','a building or changed ground','the edge of the water','deep water','steep ground','something solid','a tree','a rock','an object','a bed or a rail']
 const secs=t=>t<10?t.toFixed(1)+' s':t<90?Math.round(t)+' s':t<5400?Math.round(t/60)+' min':'over an hour'
 function plight(id){
  const m=typeof alpine!=='undefined'?alpine.hydro?.():null,ptr=m?.wildPlight?.(id)
  if(!ptr)return null
  const v=[...new Float64Array(m.memory.buffer,ptr,42)]
  const [action,speed,desire,dx,dy,age,,,panic,,,stood,alarm,clock,,limp,,x,y,,roused]=v,ground=v[24],open=v[27],held=v[40],out=v[41]
  const far=Math.hypot(dx,dy),wants=desire>.02&&far>.1
  const ways=new Map();v.slice(28,40).forEach((no,i)=>{if(no)ways.set(no,(ways.get(no)||0)+1)})
  const blocks=[...ways].sort((a,b)=>b[1]-a[1]).map(([no,n])=>walls[no]+' ('+n+' of 12)').join(', ')
  const stale=age>1
  const verdict=stale?'Not being updated for '+secs(age):ground&&wants&&!open&&!out?'Stuck: no step is open':out?'Was held, now walking out':
   wants&&held>3?'Stuck: wants to go but gets nowhere':speed>.1?'Moving':wants?'About to move':panic>0?'Frightened':ground&&!open?'Shut in: no step is open, '+doing[action]:'Standing on purpose, '+doing[action]
  const task=of(id)?.missions.find(q=>q.now)?.text
  const lines=[verdict,
   'Wants: '+(task||'nothing right now'),
   'Doing: '+doing[action]+(wants?', going '+far.toFixed(1)+' m '+way(dx,dy)+' at '+desire.toFixed(1)+' m/s':', not going anywhere')+(limp>.05?', hurt leg '+Math.round(100*limp)+'%':'')+(roused>0?', angry for '+secs(roused):''),
   'Speed: '+speed.toFixed(1)+' m/s · on this spot for '+secs(Math.max(0,stood))+(wants?' · trying for '+secs(Math.max(0,held)):''),
   ...ground?['Next step: '+(open===12?'nothing in the way':(open?open+' of 12 ways open':'no way open')+'. Blocked by '+blocks)+(v[25]?'. Stands in '+walls[v[25]]:'')]:[],
   'Last hit or scare: '+(alarm<0?'none':secs(alarm)+' ago'),
   'Updated '+age.toFixed(2)+' s ago · animal clock '+clock.toFixed(1)+' s',
   'No. '+id+' at '+x.toFixed(1)+', '+y.toFixed(1)]
  return {id,verdict,lines,row:v.map(n=>+n.toFixed(2))}
 }
 // The animal the player means: the one pointed at, or the nearest, with those
 // in view first. Tiny ones only count when pointed at.
 function meant(p,count=1){
  if(typeof trail==='undefined'||!p?.basis||p.body||typeof alpine==='undefined'||p.h>60)return []
  const hit=trail.scanAnimal?.(p),aimed=hit&&!hit.fallen?hit.o.ref?.id??hit.o.id:null
  const [x,y]=alpine.local(p),[e,n]=p.basis[2],flat=Math.hypot(e,n)||1
  return (trail.nearby?.()||[]).map(o=>{
   const dx=o.x-x,dy=o.y-y,d=Math.hypot(dx,dy)
   return {o,d,aimed:o.id===aimed,rank:o.id===aimed?-1:d*(1.7-.7*(dx*e+dy*n)/(flat*Math.max(.1,d)))}
  }).filter(q=>q.aimed||q.d<40&&(q.o.k??1)>.2).sort((a,b)=>a.rank-b.rank).slice(0,count).map(({o,d,aimed})=>{
   const why=plight(o.id)
   return {id:o.id,name:species[o.type]||'Animal',d,aimed,lines:why?.lines||['Moved outside the animal simulation','No. '+o.id+' at '+o.x.toFixed(1)+', '+o.y.toFixed(1)],verdict:why?.verdict||'',row:why?.row}
  })
 }
 return {of,meal,plight,meant}
})()
