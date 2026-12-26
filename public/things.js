// The one base object. Anything in the world, from a pebble to a truck or a
// lion, is a kind here and answers the same calls. A kind only fills in what
// it needs:
//  read(o)   facts: what and where it is, its age, weight, material, condition
//  near(x,y,r)  outlines within r metres, {kind,x,y,z,h,r,mass,push}. One
//            upright column each, unless `hull` gives a vehicle's box or
//            `bone` one limb of something bigger, a round post from point to
//            point: [x,y,z,x,y,z,radius,radius]. A mouse has one outline, a
//            giant one for every limb. One that moves gives its `velocity`.
//            Without a mass nothing can move it.
//            push(nx,ny,metres,speed) moves it and returns how far it went. No
//            mind is needed for that.
//  solid     its outlines stand in the way of all who walk, see place()
//  parts(o)  what it is made of, as objects of their own
//  home(o)   where it belongs, {x,y}. Without an answer a thing is at home where it
//            stands or was put. {go:'home'} in urges.js leads there
//  mind(o)   what it wants, strongest first, and nothing for most kinds
//  hosts()   ones to climb on, for a kind that is too big or too few for near:
//            {x,y,z,h,r,reach,name}, a column and how far away one can start
//  meets(from,dir,reach)  the nearest of its own that a straight line hits:
//            {d,name,material,point}, with whatever its owner needs to know it by
//  take(hit,blow,quiet)  a blow lands on what `meets` found
//  beast(o)  the animal to ride instead, for one that is ridden like any other
//            (companions.ride): {id,type,scale,name,home:{x,y,z,a,out}}. It flies
//            back to its home by itself, and out(true) empties that place
//  reins(o)  how a rider steers it, for a kind that can be driven (mounts.js)
//  seats(o,rider)  its places to sit, {name,at:[x,y,z],yaw}, where they are
//            right now, or none once it is gone. The rider is only passed when seated
//  loose(line,far)  what nothing holds down, along a line of sight and within far
//            metres of it: outlines for aiming.pick with a key, a name and the
//            weight kg. hold() of one frees it and returns its body, for
//            whoever wants to move it, or nothing when it won't come:
//            {kind, alive(), at(), velocity(), push([x,y,z]) adds to its
//            velocity, pull() the fall it feels in m/s², meets when its own
//            physics settles what it runs into}. The owner keeps the body, so
//            its weight, its fall and its save stay as they were
// A body that can be hurt has a plan in `bodies`: its parts, how tough each is,
// and what the whole can no longer do without it.
// The facts belong to whoever owns the object and are read when asked, so
// nothing is stored twice and saves do not change. A crowd of animals or trees
// stays in the engine and answers through here.
globalThis.things=(()=>{
 // What things are made of and which sorts there are: kinds.js.
 const {materials,list,tools}=globalThis.kinds
 const kinds=new Map(),calls=['read','near','solid','parts','home','mind','hosts','seats','beast','reins','meets','take','fuel','burn','impact','gust','loose'],unit=n=>Math.max(0,Math.min(1,n))
 // read(o) gives name, kg, material, and where known at [x,y,z], years or
 // born (a world day), condition 0 to 1, id and a note.
 function define(kind,entry){
  if(kinds.has(kind))throw new Error('There is already a kind called '+kind)
  for(const k of Object.keys(entry))if(!calls.includes(k))throw new Error('Unknown '+k+' in '+kind)
  kinds.set(kind,entry)
 }
 // Everything nearby that can be touched, whatever it is. `skip` leaves out
 // kinds the caller meets in its own way.
 function around(x,y,r,skip=[]){
  const list=[]
  for(const [kind,k] of kinds)if(k.near&&!skip.includes(kind))for(const o of k.near(x,y,r)){o.kind??=kind;o.mass??=Infinity;list.push(o)}
  return list
 }
 // Which one it is, for as long as it exists. Outlines are made anew every time
 // they are asked for, so whoever wants to find the same one later keeps this.
 const numbers=new WeakMap();let numbered=0
 const number=o=>{if(!numbers.has(o))numbers.set(o,'n'+ ++numbered);return numbers.get(o)}
 function who(o){
  if(o.titan!=null)return o.titan+'/'+(o.part??'')
  const id=o.id??o.ref?.id
  if(id!=null)return id
  const owner=o.rig?.rover||o.car||o.actor
  return owner?number(owner):null
 }
 // The one of a kind that was known as `id`, looked for around its last place.
 function again(kind,id,x,y,r){
  let best=null
  for(const o of kinds.get(kind)?.near?.(x,y,r)||[])if(who(o)===id&&(!best||Math.hypot(o.x-x,o.y-y)<Math.hypot(best.x-x,best.y-y)))best=o
  return best
 }
 // Once a frame, tell the engine what stands or moves about the player. It adds
 // the trees, rocks, ore and builds, and stops whoever walks into any of them:
 // the player, animals and people all ask it the same question.
 let hanging=[]
 function place(m,x,y){
  if(!m.clearSolids)return
  m.clearSolids();hanging=[]
  for(const k of kinds.values())if(k.solid)for(const o of k.near(x,y,170)){
   if(o.overhead)hanging.push(o)
   const h=o.hull
   if(h){const low=h.bottom(0,0)-(o.overhead?0:.3);m.solidBox(h.x,h.y,low,h.top(0,0)-low,h.sin,h.cos,h.length,h.width)}
   else if(o.bone)m.solidBone(...o.bone)
   else m.solidPost(o.x,o.y,o.z,o.h,o.r)
  }
 }
 // Everything nearby that keeps its place, in the same form: trees, stumps,
 // rocks, ore, posts and things lying loose. `by` is who asks, since a post
 // only gives way to the player's own car.
 function standing(x,y,r,by){
  const m=alpine.hydro(),kit=typeof fieldcraft==='undefined'?null:fieldcraft
  return (kit?.columns?.(x,y,r)||[]).concat(kinds.get('item').near(x,y,r),typeof buggy==='undefined'?[]:buggy.posts?.(m,x,y,r,by)||[]).filter(o=>Math.hypot(o.x-x,o.y-y)<=r+o.r)
 }
 // The lowest underside over the head of somebody whose feet are at z. Only
 // outlines marked `overhead` have one a person fits under. As of this frame.
 function roof(x,y,z){
  let top=Infinity
  for(const o of hanging){
   const [f,l]=o.hull.local(x,y),low=o.hull.bottom(f,l)
   if(Math.abs(f)<o.hull.length&&Math.abs(l)<o.hull.width&&low>z+1)top=Math.min(top,low)
  }
  return top
 }
 // The first outline that a ball of radius r meets between two places.
 function sweep(a,b,r,skip){
  const d=b.map((n,i)=>n-a[i]),length=Math.hypot(...d),mid=[0,1].map(i=>(a[i]+b[i])/2),reach=length/2+r+1
  const list=standing(...mid,reach).filter(o=>!skip?.includes(o.kind)).concat(around(...mid,reach,['item',...skip||[]]))
  const n=Math.max(1,Math.ceil(length/Math.max(.1,r)))
  for(let i=0;i<=n;i++){
   const at=a.map((v,k)=>v+d[k]*i/n)
   let best=null
   for(const o of list){const c=physicalBodies.point(o,...at,r);if(c&&c.gap<(best?.gap??0))best={o,t:i/n,at,...c}}
   if(best)return best
  }
  return null
 }
 // Whether a straight line of sight is free of trunks, posts, rocks and walls.
 // The land itself is for whoever asks: it knows how far apart to look.
 function clear(a,b,skip=['actor']){
  const d=b.map((n,i)=>n-a[i]),flat=Math.hypot(d[0],d[1])
  if(flat<.1)return true
  const u=d[0]/flat,v=d[1]/flat,mid=[0,1].map(i=>(a[i]+b[i])/2),reach=flat/2+1
  for(const o of standing(...mid,reach).concat(around(...mid,reach,['item',...skip]))){
   if(skip.includes(o.kind))continue
   const dx=o.x-a[0],dy=o.y-a[1],along=dx*u+dy*v,aside=Math.abs(dx*v-dy*u)
   if(along<=o.r||along>=flat||aside>=.9*o.r)continue
   const z=a[2]+d[2]*along/flat
   if(z>o.z&&z<o.z+o.h)return false
  }
  return true
 }
 // How far back a lens may stand along `off`, as a share of it, so that no
 // trunk, post or rock cuts through the picture. It comes closer while the line
 // of sight nears an outline, not when it touches, so a turn never jumps.
 let around_=null
 function clearance(from,off,k,list){
  const flat=Math.hypot(off[0],off[1]),u=off[0]/flat,v=off[1]/flat,ramp=(a,b,n)=>{const t=Math.min(1,Math.max(0,(n-a)/(b-a)));return t*t*(3-2*t)}
  if(flat<1)return k
  let best=k
  for(const o of list){
   const dx=o.x-from[0],dy=o.y-from[1],along=dx*u+dy*v,aside=Math.abs(dx*v-dy*u),r=o.r+.3
   if(along<=0||aside>=r+.7||along-r>=flat)continue
   const hit=Math.max(0,along-r)/flat
   if(hit>=best)continue
   const z=from[2]+off[2]*Math.min(1,along/flat),over=Math.max(z-o.z-o.h,o.z-z)
   const free=Math.max(ramp(r,r+.7,aside),ramp(.1,.6,over),1-ramp(0,.6,along))
   const near=Math.max(hit,Math.min(k,1/flat))
   best=Math.min(best,near+(k-near)*free)
  }
  return best
 }
 function outlook(from,off,k){
  const [x,y]=from,now=performance.now()
  if(!around_||now-around_.now>250||Math.hypot(x-around_.x,y-around_.y)>1)around_={x,y,now,list:standing(x,y,Math.hypot(...off)+2)}
  k=clearance(from,off,k,around_.list)
  if(globalThis.decks?.on)k=decks.lens(from,off,k)
  // The lens stays on this side of a hull: below it with whoever is below.
  if(hanging.length){
   const length=Math.hypot(...off),inside=d=>hanging.some(o=>physicalBodies.point(o,...from.map((n,i)=>n+off[i]*d/length),.22)?.gap<0)
   let d=0
   while(d<k*length&&!inside(Math.min(k*length,d+.12)))d+=.12
   k=Math.min(k,Math.max(.25,d)/length)
  }
  return k
 }
 // Physics has settled a contact. Tell whoever listens, once for each blow, in
 // the words of docs/games.md. What it is worth is never decided here.
 const told=new WeakMap()
 function met(striker,who,o,facts){
  if(!globalThis.signals?.live?.('touch'))return
  const what=o?.tags||[o?.kind||'solid',...o?.type&&typeof o.type==='string'?[o.type]:[]],key=what[0]+'/'+(o?.id??''),last=told.get(striker)
  if(last?.key===key&&s.time>=last.time&&s.time-last.time<.5)return
  told.set(striker,{key,time:s.time})
  signals.report('touch',()=>({who,what,whatId:o?.id,...facts()}))
 }
 // Something of `kg` strikes an outline at `speed` metres a second along nx,ny.
 // Both share the blow by weight. A light one pushes, a hard one knocks down
 // whoever stands there. Returns the speed the striker loses.
 const knockdown=4.2,injury=12
 function strike(o,nx,ny,speed,kg,metres=0){
  const gain=speed*kg/(kg+(o.mass||Infinity)),kick=Math.min(22,gain*.69)
  if(gain>=knockdown&&typeof trail!=='undefined'&&trail.knock?.(o,nx*kick,ny*kick,Math.min(10.2,1.05+.31*gain),gain>=injury))o.gone=true
  else if(o.push){const d=o.push(nx,ny,Math.min(.28,metres),gain)||0;o.x+=nx*d;o.y+=ny*d}
  return speed-gain
 }
 const parts=(kind,o)=>kinds.get(kind)?.parts?.(o)||[]
 // What a person could climb on. Anything with an outline will do, without a
 // word from its kind. `any` adds those that already answer the same button.
 function hosts(any){
  const list=[],[x,y]=alpine.local(s)
  for(const [kind,k] of kinds){
   if(k.hosts)for(const o of k.hosts(any))list.push(Object.assign(o,{kind}))
   else if(any&&k.near)for(const o of k.near(x,y,9))if(o.h>.46&&!o.bone)list.push(Object.assign(o,{kind,reach:6,name:o.name||names[kind]||kind}))
  }
  return list
 }
 // Whoever is strong enough to carry a rider can be steered by one:
 // {steer(dt,input), strike(kind), call(), off(), lens(p,third,eye)}.
 const reins=(kind,o)=>kinds.get(kind)?.reins?.(o)||null
 const steered=kind=>!!kinds.get(kind)?.reins
 const beast=(kind,o)=>kinds.get(kind)?.beast?.(o)||null
 const names={animal:'Animal',person:'Shoulders',vehicle:'Vehicle'}
 function seats(kind,o,rider=null){
  const k=kinds.get(kind)
  if(k?.seats)return k.seats(o,rider)
  // Follow the outline. Its owner makes a new one every time it is asked.
  let best=null,gap=2.5
  for(const q of k?.near?.(o.x,o.y,3)||[]){
   const d=o.id!=null&&q.id===o.id?0:o.id!=null&&q.id!=null?9:Math.hypot(q.x-o.x,q.y-o.y)
   if(d<gap){best=q;gap=d}
  }
  if(!best)return []
  Object.assign(o,{x:best.x,y:best.y,z:best.z,h:best.h})
  return [{name:'On top',at:[o.x,o.y,o.z+o.h*(kind==='person'?.84:1)]}]
 }
 // Whatever else is solid: a roof, a statue, a crane, a boulder or a treetop.
 function solid(){
  const m=alpine.hydro(),tree=typeof fieldcraft==='undefined'?null:fieldcraft.target
  if(tree&&!tree.wood&&!tree.stump&&!tree.brush&&tree.h>2){
   const z=m.terrainLevel(tree.x,tree.y)
   return {kind:'tree',name:'Treetop',x:tree.x,y:tree.y,z,h:tree.h,r:.5}
  }
  const hit=typeof fieldcraft==='undefined'?null:fieldcraft.inspect?.(30)
  if(!hit)return null
  // Half a step past the face, so a wall leads to its roof.
  for(const d of [.5,.15,1]){
   const x=hit.i+d*Math.sin(s.yaw),y=hit.j+d*Math.cos(s.yaw),top=m.elevation(x,y),[a,b]=alpine.local(s),base=m.terrainLevel(x,y)
   if(top>alpine.height(s)+1.1&&top>hit.z+.2&&Math.hypot(x-a,y-b)<31)return {kind:'solid',name:'On top',x,y,z:base,h:top-base,r:.5}
  }
  return null
 }
 // Everything belongs somewhere: an animal to its den or its garden, a person
 // to a house, a stone to the place where it lies.
 function home(kind,o){
  const at=kinds.get(kind)?.home?.(o)
  if(at)return at
  if(o?.home&&Number.isFinite(o.home.x+o.home.y))return o.home
  const p=o&&card(kind,o)?.at
  return p&&Number.isFinite(p[0]+p[1])?{x:p[0],y:p[1]}:null
 }
 // The same shape for a hare with ten wishes and a person with a thousand.
 function mind(kind,o){
  const list=(kinds.get(kind)?.mind?.(o)||[]).filter(q=>q.weight>0)
  return list.sort((a,b)=>b.weight-a.weight)
 }
 function card(kind,o){
  const k=kinds.get(kind),r=o&&k?.read(o)
  if(!r)return null
  const material=materials[r.material]||materials.stone
  const years=r.years??(Number.isFinite(r.born)&&globalThis.garden?Math.max(0,(garden.days-r.born)/365.2425):null)
  return {kind,thinks:!!k.mind&&r.alive!==false,id:r.id??o.id??null,name:r.name,at:r.at||[o.x,o.y,o.z],
   years,kg:r.kg,material:r.material,made:material.name,burns:!!material.burns,condition:unit(r.condition??1),note:r.note||''}
 }
 // Weight alone, for physics that asks many times a second.
 const mass=(kind,o)=>{
  if(kind==='person')return 75*(o.tall||1)**2
  if(kind==='animal'){
   const p=lifeProfiles[o.type]
   return p.sexes.kg*((o.scale??o.k)/p.scale)**3
  }
  return card(kind,o)?.kg
 }
 // How fast arms move a weight, in radians a second. Everything that is held,
 // carried or pushed takes its pace from here: a stick follows at once, a
 // boulder starts late and swings on.
 const heave=kg=>Math.max(4,20/Math.sqrt(1+Math.max(0,kg||0)/2))
 // Seconds to swing a door or a lid of that weight. Short, because the next
 // press waits for it.
 const swingTime=kg=>.2+1.1/heave(kg)
 // Its way there, 0 to 1. A heavy one (slow 1) starts later and arrives faster.
 function ease(t,slow=0){t=t**(1+.45*slow);return t*t*(3-2*t)}
 // A load in the arms follows a turn of the body late, by its weight.
 function drag(limit=.8){
  let lag=0,speed=0,yaw,time
  return (now,at,kg)=>{
   const dt=at-time,turn=Math.atan2(Math.sin(now-yaw),Math.cos(now-yaw))
   time=at;yaw=now
   if(!(dt>=0&&dt<.3)){lag=speed=0;return 0}
   lag=Math.max(-limit,Math.min(limit,lag-turn))
   const w=heave(kg),n=Math.ceil(dt/.01)
   for(let i=0;i<n;i++){speed+=(-w*w*lag-1.5*w*speed)*dt/n;lag+=speed*dt/n}
   return lag
  }
 }
 // What the hands hold, by the engine's number for the picture (camp.h). 100
 // is the axe.
 const gear={2:1.4,3:4,4:.8,5:5.4,7:3.2,8:1.8,9:.8,10:2.6,12:.3,13:.06,15:1.7,18:.4,100:2.2}
 // A blow by the player's hand that landed. The arm feels how much weight
 // stood behind the surface: returns how far that stops it, 0 to 1.
 function blow(kg,hard=1){
  const force=kg===Infinity?1:kg/(kg+30)
  if(typeof motionFx!=='undefined')motionFx.knock?.(force*hard)
  globalThis.instruments?.thump?.(force*hard)
  return force
 }
 function weight(kg){
  if(!(kg>0))return ''
  if(kg>=1e9)return Math.round(kg/1e9)+' million t'
  if(kg>=1000)return (kg/1000).toFixed(kg<10000?1:0)+' t'
  return kg>=10?Math.round(kg)+' kg':kg>=1?kg.toFixed(1)+' kg':Math.max(1,Math.round(kg*1000))+' g'
 }
 function span(years){
  const days=years*365.2425,n=years>=1.5?Math.round(years):days>=60?Math.round(days/30.4):Math.round(days)
  return n<1?'':n+' '+(years>=1.5?'year':days>=60?'month':'day')+(n===1?'':'s')
 }
 const age=years=>years==null?'':span(years)?span(years)+' old':'New'
 // How a plant is doing, read from the numbers it is drawn with (standTree and
 // standBush in stand.h), so its info and its look can't disagree.
 function growing(at){
  if(!at)return null
  const [kind,leaves,years,since,blast,stripped,h,evergreen]=at,alive=since<0
  const time=since>=0?span(since):'',up=time?', standing for '+time:''
  const state=blast>=0?(leaves<0?'Dead':'Dying')+', broken by a blast':
   leaves<=-2?'Burnt'+up:!alive?'Dead'+up:stripped?'Alive, stripped by a storm':
   evergreen?'Alive and green':leaves<.25?'Alive, bare for the winter':leaves<.75?'Alive, half in leaf':'Alive, in leaf'
  return {kind,alive:alive&&!(leaves<=-2),leaves,years,since,h,state,picture:!alive||leaves<0?'🪵':leaves<.25?'🍂':evergreen?'🌲':'🌳'}
 }
 // The lines every inspector shows.
 const lines=c=>c?[weight(c.kg),age(c.years),c.made,c.note].filter(Boolean):[]

 // One row for each part, in the order that a hit reports it.
 //  tough  share of the whole's health it takes to ruin the part alone
 //  counts how much of a blow there the whole feels
 //  move, work, sense  what of each the whole loses with it, bit by bit
 //  lame   how much more movement goes once it is ruined
 //  material  flesh when it is not named
 //  ends   the whole stops with it: a body dies, an engine no longer drives
 const limb=(name,does,tough=.36)=>({name,tough,counts:.53,...does})
 const trunk={name:'Body',counts:1},skull={name:'Head',tough:.8,counts:2.7,move:.18,sense:1}
 const arm={work:.5},leg={move:.29,lame:.25},heart={name:'Heart',ends:true}
 const creature=(a,b,c,d,fore)=>[trunk,skull,limb(a,fore),limb(b,fore),limb(c,leg),limb(d,leg),heart]
 // For a vehicle, move is its grip on the road. One rifle round bursts a tire.
 const tire={material:'rubber',tough:.5,counts:0,move:.14}
 const bodies={
  person:creature('Left arm','Right arm','Left leg','Right leg',arm),
  beast:creature('Left front','Right front','Left hind','Right hind',{...arm,move:.15,lame:.25}),
  bird:creature('Left wing','Right wing','Left hind','Right hind',arm),
  vehicle:[{...trunk,material:'steel'},{name:'Engine',material:'steel',tough:.64,counts:0,ends:true},...['front left','front right','rear left','rear right'].map(n=>({...tire,name:'Tire, '+n}))],
  // Legs carry it, the left arm throws, and only the crown ends it.
  titan:[{name:'Stone armor',counts:0},{name:'Head',tough:7.7,counts:0,sense:1},
   {name:'Left arm',tough:7.7,counts:0,work:.5},{name:'Right arm',tough:7.7,counts:0,work:.5},
   {name:'Right leg',tough:7.7,counts:0,move:.3,lame:.12},{name:'Left leg',tough:7.7,counts:0,move:.3,lame:.12}].map(p=>({...p,material:'giant'})),
  // One that flies. Its wings carry it, its feet strike.
  umbra:[{name:'Hide',counts:0},{name:'Head',tough:7.7,counts:0,sense:1},
   {name:'Left wing',tough:7.7,counts:0,move:.3},{name:'Right wing',tough:7.7,counts:0,move:.3},
   {name:'Right talons',tough:7.7,counts:0,work:.5},{name:'Left talons',tough:7.7,counts:0,work:.5}].map(p=>({...p,material:'giant'})),
  // Only what glows in its throat ends the worm. Shut jaws keep that safe.
  // The rest of its six rows, like any other body's, are hide.
  worm:[0,1,2,3,4,5].map(i=>i===1?{name:'Jaws',tough:15.4,counts:0,work:1}:{name:'Hide',counts:0}).map(p=>({...p,material:'giant'}))
 }
 // The one rule for damage. A blow has an edge and a force in points, and the
 // material says how much of that gets through (kinds.js). Whatever is struck
 // holds for its thickness, a body for its health.
 // How strongly a kind gives and gets an effect (effects.js): vehicles, Titans,
 // buildings and what stands on a street. A kind's row may say it for good
 // (`effects` in kinds.js), a record of kind `change` for as long as it holds.
 let changed=null
 const given=kind=>changed?.[kind]||list[kind]?.effects
 const passes=(effect,from,to)=>changed||from&&list[from]?.effects||to&&list[to]?.effects?effects.passes(effect,given(from),given(to)):1
 // Changes in place of the last ones, or null for none.
 function alter(changes){changed=null;for(const t of changes||[])(changed||={})[t.thing]=effects.of(effects.laid(changed?.[t.thing]||list[t.thing]?.effects,t.effects))}
 // `from` is the kind that strikes, where one does.
 const hit=(tool,scale=1,from)=>({tool,edge:tools[tool].edge,force:tools[tool].force*scale*passes('damage',from)})
 const through=(by,material)=>by.force*(materials[material].gives?.[by.edge]??1)
 const holds=(material,thick)=>materials[material].tough*thick
 // How worn a thing is that keeps no record of its own, by any key. Gone on
 // reload, so it is in no save.
 const worn=new Map()
 function wear(key,by,material,thick,kind){
  const part=through(by,material)/holds(material,thick)*passes('damage',null,kind),share=(worn.get(key)||0)+part,broke=share>1-1e-6
  if(broke)worn.delete(key);else worn.set(key,share)
  return {broke,share:Math.min(1,share),more:broke?0:Math.ceil((1-share)/part-1e-6)}
 }
 // The first thing on a straight line, of any kind.
 function reach(from,dir,length,skip=[]){
  let best
  for(const [kind,k] of kinds)if(k.meets&&!skip.includes(kind)){
   const o=k.meets(from,dir,best?.d??length)
   if(o&&o.d<=(best?.d??length))best=Object.assign(o,{kind,dir,point:o.point||from.map((n,i)=>n+dir[i]*o.d)})
  }
  return best
 }
 // What stands within `half` metres and can burn, whatever it is, apart from
 // the trees, grass and beds that the engine counts itself. Each has a key, a
 // place, a height, what it is made of and how many seconds it burns.
 function fuel(x,y,half){
  const list=[]
  for(const [kind,k] of kinds)if(k.fuel)for(const o of k.fuel(x,y,half))if(materials[o.material].burns){o.kind=kind;list.push(o)}
  return list
 }
 // It has burnt. Its owner takes it away and returns the edit that says so.
 const burn=o=>kinds.get(o.kind).burn(o)
 // The first thing on a line, if a flame held to it would take.
 function light(from,dir,length,skip){
  const o=reach(from,dir,length,skip)
  return o&&kinds.get(o.kind).burn&&materials[o.material]?.burns?o:undefined
 }
 // A crater has opened here. `live` is false while a world is loading, when
 // only what was built has to follow.
 function impact(x,y,r,token,live){for(const k of kinds.values())k.impact?.(x,y,r,token,live)}
 // The front of an explosion moves on. Kinds that the wind alone can't hurt
 // look for themselves whether it has reached them.
 function gust(){for(const k of kinds.values())k.gust?.()}
 // Everything on a line of sight that somebody strong could pick up.
 function loose(line,far){
  const list=[]
  for(const [kind,k] of kinds)if(k.loose)for(const o of k.loose(line,far)){o.kind=kind;o.limit??=far;list.push(o)}
  return list
 }
 // Whether an outline comes near enough to a line of sight to be meant.
 function beside(line,far,x,y,z,r){
  const dx=x-line.x,dy=y-line.y,dz=z-line.z,t=Math.max(0,Math.min(far,dx*line.u+dy*line.v+dz*line.w))
  return Math.hypot(dx-line.u*t,dy-line.v*t,dz-line.w*t)<r+1
 }
 const land=(o,by,quiet)=>kinds.get(o.kind).take(o,by,quiet)
 const whole=plan=>bodies[plan].filter(p=>p.tough||!p.ends).map(()=>1)
 // A blow lands on one part. Changes `condition` and returns what the whole
 // feels, whether this ruined the part, and whether that ends the whole.
 function harm(plan,condition,part,by,max,kind=plan){
  const p=bodies[plan][part]
  if(!p)throw new Error('No part '+part+' in '+plan)
  const gets=passes('damage',null,kind)
  if(!gets)return {name:'Not hurt',lost:0,broke:false,ends:false}
  const points=through(by,p.material||'flesh')*gets
  const before=condition[part]??1
  if(p.tough)condition[part]=Math.max(0,before-points/(max*p.tough))
  const broke=p.tough?before>0&&!condition[part]:!!p.ends
  return {name:p.name,lost:p.ends&&broke&&!p.tough?Infinity:p.counts?Math.max(1,Math.round(points*p.counts)):0,broke,ends:broke&&!!p.ends}
 }
 // What is left of moving, working (arms, jaws, tools) and sensing, 0 to 1.
 function able(plan,condition){
  const out={move:1,work:1,sense:1}
  if(condition)bodies[plan].forEach((p,i)=>{
   const gone=1-(condition[i]??1)
   if(!gone)return
   for(const k of ['move','work','sense'])if(p[k])out[k]-=p[k]*gone
   if(p.lame&&gone===1)out.move-=p.lame
  })
  for(const k in out)out[k]=unit(out[k])
  return out
 }
 const hurt=(plan,condition)=>condition?bodies[plan].filter((p,i)=>(condition[i]??1)<.995).map(p=>p.name):[]

 const living=(person,...line)=>typeof trail==='undefined'?undefined:trail.meets?.(person,...line)
 const struck=(o,by)=>trail.take(o,by)
 define('animal',{loose:(...line)=>[...typeof trail==='undefined'?[]:trail.loose?.(...line)||[],...typeof companions==='undefined'?[]:companions.lofted?.(...line)||[]],meets:(...line)=>living(false,...line),take:struck,impact:(x,y,r,token,live)=>{if(live&&typeof trail!=='undefined')trail.impact?.(x,y,r)},near:(x,y,r)=>typeof companions==='undefined'?[]:companions.timberBodies?.(x,y,r)||[],
  home(o){
   const r=o.ref||o,i=r.house??r.journey?.house
   if(i!=null&&typeof park!=='undefined'){const [x,y]=park.center(i);return {x,y}}
   const m=typeof alpine==='undefined'?null:alpine.hydro?.(),at=m?.wildDen?.(r.id)
   if(at){const [x,y]=new Float64Array(m.memory.buffer,at,2);return {x,y}}
   const own=typeof park==='undefined'?null:park.homeFor(r.type)
   if(own==null)return null
   const [x,y]=park.center(own);return {x,y}
  },
  mind(o){
   const r=o.ref||o,wild=globalThis.wildMotives?.of(r.id)
   return wild?wild.missions.map(q=>({name:q.text,weight:q.weight,now:q.now})):r.traits&&typeof animalMotion!=='undefined'?animalMotion.wants(r,s.time):[]
  },
  read(o){
  const t=globalThis.wildTraits?.of(o),dead=o.died!=null||!!o.cause||!!o.fatalInjury
  return {name:t?.label||species[o.type],kg:mass('animal',o),material:'flesh',years:t?.age,alive:!dead,
   condition:dead&&o.whole>0?(o.scale/o.whole)**3:1}
 }})
 define('person',{meets:(...line)=>living(true,...line),take:struck,near:(x,y,r)=>(typeof trail==='undefined'?[]:trail.people?.()||[]).filter(o=>!o.down&&Math.hypot(o.x-x,o.y-y)<r).map(o=>(
   {x:o.x,y:o.y,z:o.z??0,h:1.8*(o.tall||1),r:.4,mass:mass('person',o),id:o.id,name:characters.name(o.id,o.kind),push:(nx,ny,d,speed)=>trail.nudge?.(o.id,nx,ny,d,speed)||0})),
  mind:o=>o.wants||(o.mode?[{name:o.mode,weight:1,now:true}]:[]),
  read(o){
  const who=characters.find(o.id)
  return {name:characters.name(o.id,o.kind),kg:mass('person',o),material:'flesh',note:who?.traits?.job?'Has work for you':''}
 }})
 // Trees, stumps, bushes, rocks and timber that was built answer from camp.js,
 // the city's buildings and street things from collapse.js.
 const camp=kind=>({meets:(...line)=>typeof fieldcraft==='undefined'?undefined:fieldcraft.meets?.[kind](...line),take:(...a)=>fieldcraft.take[kind](...a)})
 define('timber',{...camp('timber'),loose:(...line)=>typeof fieldcraft==='undefined'?[]:fieldcraft.looseWood?.(...line)||[],impact:(...a)=>{if(typeof fieldcraft!=='undefined')fieldcraft.destroyArea?.(...a)}})
 define('crop',{loose:(...line)=>typeof farmland==='undefined'?[]:farmland.loose?.(...line)||[],impact:(x,y,r,token,live)=>{if(live)globalThis.garden?.impact?.(x,y,r,token)}})
 define('brush',camp('brush'))
 define('city',{loose:(...line)=>globalThis.collapse?.loose(...line)||[],meets:(...line)=>globalThis.collapse?.aim(...line),take:(...a)=>collapse.strike(...a),fuel:(x,y,half)=>globalThis.collapse?.fuel(x,y,half)||[],burn:o=>collapse.burn(o)})
 define('tree',{...camp('tree'),seats:o=>alpine.hydro().treeNear?.(o.x,o.y,.6)?[{name:'Treetop',at:[o.x,o.y,o.z+o.h*.97]}]:[],read(o){
  // A trunk tapers, and its crown weighs about half as much again.
  const r=o.r||.2,h=o.h||6,cut=(o.hits||0)/Math.max(1,o.need||1)
  const k=o.stump?list.stump:list.tree
  return {name:k.name,kg:materials[k.material].density*Math.PI*r*r*h*(o.stump?1:.75),material:k.material,years:o.years,alive:o.alive,condition:1-cut,
   note:h.toFixed(1)+' m tall'}
 }})
 define('bush',{read:o=>({name:list.bush.name,material:list.bush.material,kg:o.h?16*o.h**2.4:undefined,years:o.years,alive:o.alive,note:o.h>=.1?Math.round(o.h*100)+' cm tall':''})})
 // How big the ground's rocks are once they lie loose. 1 is a stone for the hand.
 const rockScale=size=>size<.74?1:size*5.5
 define('rock',{read:o=>({name:o.name||list.rock.name,kg:1.7*(o.scale??rockScale(o.size))**3,material:list.rock.material})})
 // A blow breaks a rock into three smaller ones and some chips. Each is a rock
 // again, until the parts are stones for the hand. Nothing gains weight.
 const shares=[.4,.3,.2]
 function split(o){
  const parts=shares.map(n=>o.scale*Math.cbrt(n))
  return parts[2]<1.2?[]:parts
 }
 // A wheel is a thing. While it is bolted on, it is part of the car's weight.
 const partMass=name=>globalThis.pieces?.shapes[/^wheel/.test(name)?'wheel':name]?.mass||0
 define('vehicle',{solid:true,loose:(...line)=>typeof buggy==='undefined'?[]:buggy.loose?.(...line)||[],meets:(...line)=>typeof buggy==='undefined'?undefined:buggy.aimed?.(...line),take:(o,by)=>buggy.pierce(o,by,true),near:(x,y,r)=>typeof buggy==='undefined'?[]:buggy.bodies?.(x,y,r).map(o=>Object.assign(o,{kind:'vehicle',name:o.car?routines.label(o.car):buggy.label(o.rig)}))||[],
  mind:q=>q.routine==null?[]:routines.wants(q),
  seats:o=>typeof buggy==='undefined'?[]:buggy.seats(o),
  parts:q=>typeof crumple==='undefined'||!q.rover?[]:Object.keys(crumple.parts).filter(name=>partMass(name)).map(name=>({name,kg:partMass(name),on:!crumple.has(q.rover,name)})),
  read(q){
  if(!q.rover&&q.routine!=null)return {id:'city/'+q.routine,name:routines.label(q),at:[q.x,q.y,q.z+1],kg:q.mass,material:'steel',condition:q.condition?Math.min(...q.condition):1,note:routines.purpose(q)}
  const b=q.rover,spec=b&&buggy.specs[b.kind];if(!spec)return null
  const wreck=b.wreck,lost=wreck?Math.max(...wreck.crush):0,flat=typeof crumple==='undefined'?0:4-crumple.wheels(b)
  const burst=wreck?[0,1,2,3].filter(i=>crumple.flat(b,i)).length:0
  const [x,y]=alpine.local(q)
  return {id:q.id,name:buggy.label(q)||'Vehicle',at:[x,y,b.z+1],kg:spec.mass-parts('vehicle',q).reduce((n,p)=>n+(p.on?0:p.kg),0),material:'steel',condition:wreck?.dead?0:1-Math.max(lost,(flat+burst/2)/4),
   note:wreck?.dead?'Wrecked':burst?burst+' flat tire'+(burst>1?'s':''):flat?flat+(flat>1?' wheels':' wheel')+' missing':b.drowned?'Flooded':''}
 }})
 // The player's own ship where it is parked. People walk below it and meet its
 // legs. It is boarded with its own button, so it is nothing to climb on.
 define('ship',{solid:true,loose:(...line)=>typeof shipLoose==='undefined'||typeof s==='undefined'||typeof alpine==='undefined'?[]:shipLoose(...line),hosts:()=>[],near(x,y,r){
  const q=typeof s==='undefined'?null:s,p=q?.ship,m=typeof alpine==='undefined'?null:alpine.hydro?.()
  if(!p||!q.walk||p.altitude>0||(p.body??q.body??0)!==(globalThis.groundId||0)||!m?.parkedHeight)return []
  const [u,v]=alpine.local({...p,body:globalThis.groundId||0})
  if(Math.hypot(u-x,v-y)>r+8)return []
  return shipOutlines(u,v,m.parkedHeight(u,v,p.yaw),p.yaw,(a,b)=>m.terrainLevel(a,b)).filter(o=>Math.hypot(o.x-x,o.y-y)<r+o.r)
 },read:()=>({name:globalThis.dropPod?.out()?'Drop pod':'Ship',material:'steel'})})
 // One place, for as long as something still holds it up.
 define('solid',{seats:o=>Math.abs(alpine.hydro().elevation(o.x,o.y)-o.z-o.h)<.6?[{name:'On top',at:[o.x,o.y,o.z+o.h]}]:[]})
 // A walking mountain, in the build of a person but made of stone.
 define('titan',{solid:true,mind:o=>(o.wants?o:giants.lodger(o.id))?.wants||[],hosts:()=>typeof giants==='undefined'?[]:giants.hosts?.()||[],seats:o=>giants.seats(o),reins:o=>giants.reins(o),gust:()=>{if(typeof giants!=='undefined')giants.blast?.()},loose:(...line)=>typeof giants==='undefined'?[]:giants.loose?.(...line)||[],near:(x,y,r)=>typeof giants==='undefined'?[]:giants.solids?.(x,y,r)||[],
  parts:o=>bodies[titanKinds.plan(o.kind)].map((p,i)=>({name:p.name,condition:o.condition[i],on:o.condition[i]>0})),
  read:o=>({name:o.name,at:[o.x,o.y,o.z],kg:75*(656*o.k)**3*materials.stone.density/materials.flesh.density,material:'stone',alive:o.hp>0,condition:o.hp/4})})
 // A limb that came off one of the above. It is stone like any boulder now.
 define('limb',{solid:true,loose:(...line)=>globalThis.pieces?.loose(...line)||[],near:(x,y,r)=>globalThis.pieces?.solids(x,y,r)||[],read:o=>({name:o.name,at:[o.x,o.y,o.z],kg:o.mass,material:'stone'})})
 define('dragon',{hosts:()=>globalThis.civic?.dragonHosts?.()||[],beast:()=>globalThis.civic.dragonBeast(),
  read:()=>({name:'City dragon',kg:38000,material:'flesh',alive:true})})
 // What a running game has put here (game-cast.js). Cars, loose parts and
 // cameras meet it like anything else. It is gone when the game ends.
 define('actor',{loose:(...line)=>globalThis.games?.loose?.(...line)||[],meets:(...line)=>globalThis.games?.aimed(...line),take:(o,by)=>games.shot(o.actor,o.dir,6,1.4,'blade'),near:(x,y,r)=>globalThis.games?.outlines(x,y,r)||[],
  // Whatever a game or a cast lets the player steer (afloat.js, decks.js).
  hosts:any=>globalThis.games?.hosts?.(any)||[],seats:o=>games.seats(o),reins:o=>games.reins(o),
  read:o=>o.def&&{name:o.def.name||'Thing',kg:o.kg,material:games.madeOf(o.def)}})
 define('holiday',{loose:(...line)=>globalThis.holidays?.loose(...line)||[]})
 define('item',{solid:true,loose:(...line)=>[...globalThis.fieldItems?.loose?.(...line)||[],...globalThis.cargo?.loose?.(...line)||[]],near:(x,y,r)=>(globalThis.fieldItems?.solids||[]).filter(o=>Math.hypot(o.x-x,o.y-y)<r).map(o=>({...o,kind:'item'})),read:o=>globalThis.fieldItems?.facts?.(o)})
 return {materials,passes,alter,define,card,met,around,who,number,again,roof,standing,sweep,clear,clearance,outlook,place,home,hosts,seats,beast,reins,steered,solid,strike,knockdown,injury,parts,mind,split,rockScale,mass,heave,swingTime,ease,drag,gear,blow,weight,age,growing,lines,bodies,hit,through,holds,wear,worn,mend:()=>worn.clear(),fuel,burn,light,impact,gust,loose,beside,reach,land,whole,harm,able,hurt,kinds:()=>[...kinds.keys()]}
})()
