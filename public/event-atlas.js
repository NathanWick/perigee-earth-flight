// Every event in the world as one card: what is happening, where it goes,
// when and why it started, about how long is left and what it costs. The
// maps, the event viewer, the diagnostics tool and the Running events list all
// read from here.
//
// Three kinds of numbers are kept apart on purpose. Costs are measured. The
// time left is an estimate, and says so. When nobody can know it, the card
// says that instead of guessing. Nothing here is saved.
globalThis.eventAtlas=(()=>{
 const frame=1000/60,every=500
 const el=id=>document.getElementById(id)
 const far=d=>d<1000?Math.round(d)+' m':(d/1000).toFixed(d<10000?1:0)+' km'
 const sides=['north','northeast','east','southeast','south','southwest','west','northwest']
 const bearing=(x,y)=>sides[(8+Math.round(Math.atan2(x,y)/(Math.PI/4)))%8]
 const here=()=>typeof s!=='undefined'&&!s.trip&&(s.body||0)===(globalThis.groundId||0)?alpine.local(s):null
 const clock=()=>globalThis.atmosphere?.time?.(s)??s.time
 const colors={water:'#52e6ff',good:'#9fe3c4',plain:'#ffe39a',fire:'#ff8a4a',smoke:'#c3ccd6',storm:'#d9b98a',quake:'#ffd45e',strike:'#ff6f61',timber:'#a8dd86'}

 // The water kinds of runoff::saves::waterEvents. `end` explains what the
 // event waits for when it keeps no schedule.
 const settles='It ends when the water has settled or soaked in'
 const water={
  1:['floods','Poured water','Water that was released here is running downhill and soaking in.',settles],
  2:['floods','Poured water','Water that was poured here is running downhill and soaking in.',settles],
  3:['floods','Pond running out','Standing water has found a way out and is running off.',settles],
  4:['floods','Water spreading','Loose water is running over the ground to its lowest place.',settles],
  5:['floods','Water leaving a shaft','A flooded shaft or tunnel is spilling onto the ground.',settles],
  6:['floods','Lake draining','Water is leaving this lake through an opening.',settles],
  7:['waves','Impact wave','A wave runs outward from the impact and dies down.'],
  8:['inlets','Basin filling','Water runs through a channel into dug-out ground and fills it.','The water has not arrived yet'],
  9:['inlets','River filling a basin','A river or the sea runs into dug-out ground and fills it.','The water has not arrived yet'],
  10:['rivers','River changing downstream'],
  11:['tunnels','Water in tunnels','Water is finding its level in shafts and tunnels.','It ends when the tunnel water stands still'],
  12:['channels','Reservoir'],
  13:['channels','Water going down','Water that was held back is draining away.'],
  14:['channels','Channel water','A river or ditch is finding its new level.','It ends when the channel has its new level'],
  15:['clouds','Rain running off','Rain or melted snow from a cloud is running into the river.']
 }
 const volume=v=>v>=1e9?(v/1e9).toFixed(v<1e10?1:0)+' km³':Math.round(v).toLocaleString('en-US')+' m³'

 // Only the most recent changes to the world, so that an event can name the
 // one that set it off. Edits made before the world was opened stay out.
 let marks=[],known=null,opened=0
 function noteEdits(now){
  const recent=typeof forge!=='undefined'&&forge.history?.(60)
  if(!recent)return
  const ids=new Set(recent.map(e=>e.op[0]))
  if(known)for(const e of recent)if(!known.has(e.op[0])){
   const edit=typeof describeEdit==='function'&&describeEdit(e,0)
   if(edit?.pos)marks.push({now,x:edit.pos[0],y:edit.pos[1],r:edit.r||0,label:edit.label,mine:e.mine,god:e.op[4]>=43&&e.op[4]<=49})
  }
  known=ids
  if(marks.length>60)marks=marks.slice(-60)
 }
 function editNear(x,y,reach,now){
  let best=null
  for(const e of marks){
   if(now-e.now>25000)continue
   const d=Math.hypot(e.x-x,e.y-y)
   if(d<=e.r+reach&&(!best||e.now>best.e.now||e.now===best.e.now&&d<best.d))best={e,d}
  }
  return best
 }
 function because(item,now){
  const near=editNear(item.x,item.y,(item.r||0)+260,now)||item.to&&editNear(...item.to,(item.r||0)+260,now)
  if(near){
   const {e,d}=near
   return (e.mine?'You changed the ground':'Another player changed the ground')+(d<e.r+3?' here':' '+far(d)+' away')+' ('+(e.label||'edit').toLowerCase()+')'
  }
  return now-opened<6000?'It was already going when this world was opened':''
 }

 const strikeNames=['','Meteor','Nuclear burst','Volcano','Fire','Tsunami','Tornado','Earthquake','Haboob','','Avalanche','Mudslide','Hurricane']
 const strikeText=['','A meteor is on its way down.','The blast, its shock wave and its cloud are running their course.','A volcano is pushing up and throwing out ash.',
  'Flames are burning what stands here.','A great wave is pushing outward.','A funnel of wind is crossing the land.','The ground is shaking.','A wall of dust is rolling over the land.','','Snow is about to break loose.','Soaked soil is about to give way.','Gales and rain circle a calm eye. The wind is worst right around it.']
 function strikes(add){
  const world=globalThis.worldEvents
  for(const q of world?.sites||[]){
   if(q.kind===4&&q.time>=0||q.kind===5&&q.time>1||(q.kind===7||q.kind===10||q.kind===11)&&q.time>=0)continue // The fire, wave and quake have their own cards.
   const coming=q.time<0,name=q.shower?'Meteor shower':strikeNames[q.kind]
   add({id:'strikes',key:'strike '+q.key,kind:'strike '+q.kind,name:coming?name+' coming in':q.kind===1&&!q.shower?'Meteor impact':name,
    what:q.shower?q.count+' meteors land one after the other.':q.kind===1&&!coming?'The crater is fresh and the dust is settling.':strikeText[q.kind],
    x:q.x,y:q.y,r:q.r,color:colors[q.kind===6||q.kind===8||q.kind===12?'storm':'strike'],age:coming?null:q.age,left:coming?q.until+q.left:q.left,
    dir:q.dir,speed:q.pace,why:q.wild?'It came by itself, out of the sky':q.quick?'You cast it in God mode':'You set it off from the disasters menu',
    note:coming?'Lands in about '+eventWatch.clock(q.until):''})
  }
 }
 function storm(add){
  if(typeof stormKind!=='function'||s.eventStorm||s.h>3600)return
  const id=stormKind(s),where=(id===5||id===6)&&here()&&alpine.stormPlace?.()
  if(!where)return
  const time=stormTiming(s)
  add({id:'storm',key:'storm '+id,kind:'storm '+id,name:id===6?'Tornado':'Haboob',what:strikeText[id===6?6:8],color:colors.storm,
   x:where.x,y:where.y,dir:where.dir,speed:where.speed,r:id===6?90:0,age:time?.gone,left:time?.left,open:time?.open,
   why:s.climate?'You picked it in the weather menu':'It formed by itself, as part of the weather'})
 }
 function fires(add){
  const list=globalThis.wildfire?.active?wildfire.report():[]
  for(const f of list){
   const speed=Math.hypot(...f.wind)
   add({id:'wildfire',key:'fire '+f.id,kind:'fire',name:f.name==='Firestorm'?'Firestorm':'Fire',what:f.burning+(f.burning===1?' spot is':' spots are')+' burning'+(f.rained?', and rain is putting it out.':'.'),
    x:f.x,y:f.y,r:f.r,cell:f.size,color:colors.fire,age:f.age,left:f.left,least:true,size:f.burning,dir:speed>.5?f.wind:null,drift:'The wind drives it',
    why:f.cause?'The heat of a '+f.cause+' lit it':f.cast?'You set it off in God mode':'Something hot touched the ground, such as a torch or an impact'})
  }
 }
 function slides(add){
  if(!globalThis.slides?.active)return
  for(const e of globalThis.slides.report()){
   const amount=Math.round(e.volume/100)*100
   add({id:'slides',key:'slide '+e.id,kind:'slide',name:e.name,what:e.what+(e.moving?' '+amount.toLocaleString('en-US')+' m³ at up to '+Math.round(e.top)+' m/s.':' '+e.depth.toFixed(1)+' m deep at most.'),
    x:e.x,y:e.y,r:e.r,cell:e.cell,size:e.volume,color:e.color,age:e.age,left:e.left,end:e.moving?'It ends where the slope no longer carries it':'',dir:e.dir,speed:e.moving?e.speed:0,drift:'Gravity pulls it downhill',
    why:e.cast?'You set it off in God mode':'You set it off from the disasters menu'})
  }
 }
 function clouds(add,at){
  if(globalThis.groundId||!globalThis.atmosphere?.state)return
  const names={tornado:['Tornado cloud','A tornado drew this cloud up'],ash:['Volcanic ash','A volcano threw it out'],fallout:['Blast cloud','A nuclear burst raised it']}
  for(const c of atmosphere.state().clouds){
   if(c.source==='soil'&&c.start<=at)add({id:'clouds',key:'cloud '+c.id,kind:'cloud rain',name:'Rain cloud',what:'It carries '+Math.round(c.water)+' m³ of water that the ground gave back.',
    x:c.x,y:c.y,r:c.r,color:colors.storm,age:at-c.start,left:c.life-(at-c.start),dir:[c.vx,c.vy],speed:Math.hypot(c.vx,c.vy),why:'Flood water soaked into the soil and rose as vapour'})
   if(c.kind==='ocean'||c.kind==='front'||c.start>at)continue
   const [name,why]=names[c.kind]||['Smoke',c.source==='meteor'?'A meteor impact raised it':'A fire gave it off']
   add({id:'clouds',key:'cloud '+c.id,kind:'cloud '+c.kind,name,what:'It drifts with the wind and thins out, '+far(c.z)+' up.',x:c.x,y:c.y,r:c.r,
    color:colors.smoke,age:at-c.start,left:c.life-(at-c.start),dir:[c.vx,c.vy],speed:Math.hypot(c.vx,c.vy),why})
  }
  for(const f of atmosphere.runoffSites||[]){
   const [id,name,what]=water[15]
   add({id,key:'runoff '+f.x+' '+f.y,kind:'runoff',name,what,x:f.x,y:f.y,r:f.r,color:colors.water,age:at-f.start,left:f.left,why:'A cloud rained out over the hills above'})
  }
 }
 function quake(add){
  if(typeof motionFx==='undefined'||!motionFx.shaking)return
  const c=motionFx.centre
  add({id:'quake',key:'quake',kind:'quake',name:'Earthquake',what:'The ground shakes at level '+motionFx.shaking+'.',x:c?.x,y:c?.y,r:c?2100:0,color:colors.quake,
   age:motionFx.timing?.gone,left:motionFx.timing?.left,why:c?'You set it off':'It came by itself',place:c?'':'Felt everywhere'})
 }
 // What a rule of a game or of the world gave a name.
 function stories(add){
  for(const e of globalThis.happenings?.list||[]){
   const time=happenings.timing(e)
   add({id:'stories',key:'story '+e.id,kind:'story',name:e.name,what:e.what||'Something set this off.',x:e.at?.[0],y:e.at?.[1],r:e.r,
    color:colors[e.tone==='bad'?'strike':e.tone==='good'?'good':'plain'],age:time.gone,left:time.left,why:e.why||(e.by?'Set off by '+e.by:'Something set it off')})
  }
 }
 function lagoon(add){
  const q=globalThis.crossroads?.report()
  if(q)add({id:'crossroads',key:'crossroads',kind:'crossroads',name:'Bikini Atoll test',color:colors.strike,...q,why:'You set it off at the firing post'})
 }
 // Water that no longer runs, only sinks. Nothing moves, so the engine lists
 // no event for it, but it is still going away.
 const sinkRate=.1/60
 function puddles(add,m){
  const at=m?.floodSoaking?.()
  if(!at||m.waterSignals()&8)return
  const [volume,deepest,x,y,r]=new Float64Array(m.memory.buffer,at,5)
  if(volume<.5)return
  add({id:'floods',key:'soaking',kind:'soaking',name:'Water soaking in',what:Math.round(volume).toLocaleString('en-US')+' m³ is sinking into the ground, '+(deepest<1?Math.round(100*deepest)+' cm':deepest.toFixed(1)+' m')+' deep at most. It comes back later as a rain cloud.',
   x,y,r,rank:volume,moved:'Straight down',color:colors.water,left:Math.max(0,deepest-.04)/sinkRate,why:'Water was poured or spilled on open ground'})
 }
 function flows(add,m){
  if(!m?.waterEvents||!m.waterNews)return
  const list=[],data=new Int32Array(m.memory.buffer,m.waterEvents(),768)
  for(let i=0;data[i];i+=3)list.push([data[i],data[i+1],data[i+2]])
  if(!list.length)return
  const news=new Float64Array(m.memory.buffer,m.waterNews(),8*list.length)
  const items=list.map(([k,x,y],i)=>{
   const [toX,toY,heading,left,todo,amount,age,reach]=news.subarray(8*i,8*i+8)
   let [id,name,what,end]=water[k],r=reach,moved=''
   if(k===8||k===9){
    // Several stamps of one basin share an inlet and a clock.
    what+=' It takes '+volume(amount)+'.';r=0
   }else if(k===10){
    const drying=reach>.01
    name=drying?'River running dry':'River coming back'
    what=(drying?'Less water arrives, so the river drops downstream. ':'The water is on its way back downstream. ')+far(amount)+' of '+far(todo)+' so far.'
    r=0
   }else if(k===12){
    name=amount>0?'Water rising behind a dam':'Water level dropping'
    what=amount>0?'The river is held back. It rises '+amount.toFixed(1)+' m more, then runs over.':'It drops '+(-amount).toFixed(1)+' m more.'
    moved=amount>0?'Rising in place':'Dropping in place';r=0
   }else if(k===13){what+=' It drops '+todo.toFixed(1)+' m more.';moved='Dropping in place'}
   else if(k<=6&&amount>=1)what+=' '+volume(amount)+' is on the move.'
   else if(k===11&&amount>=1)what+=' '+volume(amount)+' in all.'
   else if(k===7)moved='Outward in every direction'
   return {id,k,kind:'water '+k,name,what,end,x,y,r,moved,color:colors.water,left:left>=0?left:null,todo,rank:amount,
    age:age>=0?age:null,to:heading===1?[toX,toY]:null,dir:heading===2?[toX,toY]:null}
  })
  // One dam moves the pool, the channel at its foot and the river below it.
  // The channel is part of the other two. Stamps of one basin are one event.
  const kept=[]
  for(const e of items){
   if(e.k===14&&items.some(o=>[10,12,13].includes(o.k)&&Math.hypot(o.x-e.x,o.y-e.y)<900))continue
   const twin=(e.k===8||e.k===9)&&kept.find(o=>o.k===e.k&&o.x===e.x&&o.y===e.y)
   if(twin){
    if(Math.hypot(e.to[0]-e.x,e.to[1]-e.y)>Math.hypot(twin.to[0]-twin.x,twin.to[1]-twin.y))twin.to=e.to
    twin.left=Math.max(twin.left??-1,e.left??-1);if(twin.left<0)twin.left=null
    continue
   }
   kept.push(e)
  }
  for(const e of kept)add(e)
 }

 // Follow each event from one look to the next. Water reports the busiest
 // spot, which wanders, so the nearest event of its kind is the same one.
 let events=[],tales=new Map(),serial=0,readAt=-1e9,world
 function follow(e,at,now,taken){
  let story=e.key&&tales.get(e.key)
  if(!e.key){
   let best=Math.max(160,2*(e.r||0))
   for(const [key,o] of tales){
    if(o.kind!==e.kind||taken.has(key))continue
    const d=Math.hypot(o.x-e.x,o.y-e.y)
    if(d<best){best=d;story=o;e.key=key}
   }
   e.key??=e.kind+' '+ ++serial
  }
  taken.add(e.key)
  if(!story||at<story.start){
   story={kind:e.kind,start:at-(e.age??0),first:now,known:e.age!=null,why:'',trend:[]}
   story.why=e.why||because(e,now)
   tales.set(e.key,story)
  }
  Object.assign(story,{x:e.x,y:e.y,last:now})
  if(e.id==='floods'&&e.rank>0)e.size=e.rank // Water still on the move.
  if(e.size>0)e.peak=story.peak=Math.max(story.peak||0,e.size)
  if(e.age!=null&&e.id!=='floods'){story.start=at-e.age;story.known=true}
  // Without a schedule, watch how fast the remaining work shrinks. Water
  // slows down as it settles, so take the time until a fiftieth is left. Say
  // nothing until it has been shrinking for a while, and ease every change.
  if(e.left==null&&e.todo>0&&!e.open){
   const t=story.trend
   t.push([at,e.todo]);while(t.length>60)t.shift()
   story.most=Math.max(story.most||0,e.todo)
   const old=t[Math.max(0,t.length-40)],mid=t[Math.max(0,t.length-20)],span=at-old[0],passed=at-(story.asked??at)
   const falling=t.length>=24&&old[1]>1.12*mid[1]&&mid[1]>1.06*e.todo
   const next=falling?Math.log(Math.max(1,50*e.todo/story.most))*span/Math.log(old[1]/e.todo):null
   story.asked=at
   if(next!=null){
    story.rest=story.rest==null?next:Math.max(0,story.rest-passed)+.12*(next-Math.max(0,story.rest-passed))
    story.told=now
   }else if(story.rest!=null)story.rest=now-story.told<8000?Math.max(0,story.rest-passed):null
   if(story.rest>=10){e.left=10*Math.ceil(story.rest/10);e.rough=true}
  }
  e.gone=Math.max(0,at-story.start)
  e.sure=story.known||story.first-opened>6000
  e.why=story.why||e.why||'The cause was not seen'
  e.began=(typeof skyTime!=='undefined'?skyTime.utc:Date.now())-1000*e.gone
  return e
 }
 function read(force){
  const now=performance.now()
  if(!force&&now-readAt<every)return events
  readAt=now
  const place=(typeof room!=='undefined'&&room||'solo')+(globalThis.groundId||0)
  if(world!==place){world=place;tales.clear();marks=[];known=null;opened=now;history=null}
  if(typeof alpine==='undefined'||typeof s==='undefined')return events=[]
  noteEdits(now)
  const at=clock(),found=[],taken=new Set(),add=e=>found.push(e),m=alpine.hydro?.()
  for(const source of [strikes,storm,quake,fires,slides,lagoon,stories,add=>flows(add,m),add=>puddles(add,m),add=>clouds(add,at)]){
   try{source(add)}catch(error){console.warn('Event list',error)}
  }
  for(const e of globalThis.eventWatch?.listed()||[]){
   if(e.id==='timber')add({id:'timber',key:'timber',kind:'timber',name:'Falling timber',what:'Logs or beams are falling or rolling.',color:colors.timber,end:'It ends when they lie still',why:'A tree or a build lost its support',place:'Near you'})
   else if(eventWatch.held(e.id)&&!found.some(o=>o.id===e.id))add({id:e.id,key:'held '+e.id,kind:'held',name:e.name,what:'Paused by you. It goes on when you resume it.',color:'#ffb369',open:true,why:''})
  }
  events=found.map(e=>follow(e,at,now,taken))
  const me=here()
  for(const e of events)e.away=me&&Number.isFinite(e.x)?Math.hypot(e.x-me[0],e.y-me[1]):Infinity
  events.sort((a,b)=>a.away-b.away)
  // Rules may answer when an event begins or is over. What was already going
  // when the world was opened is no news. Named events tell it themselves.
  for(const e of events){
   const o=tales.get(e.key)
   if(!o||o.told||e.id==='stories'||e.kind==='held')continue
   o.told=true;o.id=e.id;o.name=e.name
   if(o.first-opened>6000)report(o,'began',e.away)
   else o.old=true
  }
  for(const [key,o] of tales)if(now-o.last>6000){tales.delete(key);if(o.told&&!o.old)report(o,'ended',me?Math.hypot(o.x-me[0],o.y-me[1]):NaN)}
  return events
 }

 const report=(o,outcome,away)=>globalThis.signals?.report('event',()=>({value:o.id,name:o.name,outcome,by:'world',at:Number.isFinite(o.x)?[o.x,o.y,0]:undefined,metres:Number.isFinite(away)?Math.round(away):undefined}))

 // The engine lends no clock of its own. A tiny module turns the page's
 // timer into a function that can stand in the engine's table.
 const helper=[0,97,115,109,1,0,0,0,1,5,1,96,0,1,124,2,7,1,1,101,1,116,0,0,7,5,1,1,102,0,0]
 const slots=['channels','inlets','waves','rivers','floods','tunnels']
 let timed=null,before=null
 function waterCosts(m){
  if(!m?.waterClock||!m.__indirect_function_table||typeof WebAssembly==='undefined')return
  if(timed!==m){
   timed=m;before=null
   try{
    const tick=new WebAssembly.Instance(new WebAssembly.Module(new Uint8Array(helper)),{e:{t:()=>performance.now()}}).exports.f
    m.__indirect_function_table.set(m.waterClock(1),tick)
   }catch(error){m.waterClock(0);console.warn('Water timing',error)}
  }
  const total=Array.from(new Float64Array(m.memory.buffer,m.waterSpent(),6)),old=before
  before=total
  if(old)return total.map((v,i)=>[slots[i],Math.max(0,v-old[i])])
 }
 // Main-thread time per frame of each kind, averaged over a second and
 // smoothed over a few. Everything here was measured.
 const charges=new Map(),costs=new Map()
 let frames=0,since=0
 function charge(id,work){
  const start=performance.now()
  try{return work()}
  finally{const ms=performance.now()-start;charges.set(id,(charges.get(id)||0)+ms);globalThis.effectStudio?.spent?.(id,ms)}
 }
 function count(now){
  frames++
  if(!since){since=now;return}
  if(now-since<1000)return
  for(const [id,ms] of waterCosts(alpine.hydro?.())||[])charges.set(id,ms)
  const running=new Set(events.map(e=>e.id))
  for(const id of running){
   const ms=(charges.get(id)||0)/frames,old=costs.get(id)
   costs.set(id,old===undefined?ms:old+.4*(ms-old))
  }
  for(const id of costs.keys())if(!running.has(id))costs.delete(id)
  charges.clear();frames=0;since=now
 }
 // Whoever draws an event says what this frame took for it: pixels and steps
 // of a volume, flames, puffs. An event that no one has drawn for a while is
 // out of view or too small to show. Counted in frames, so a menu that stops
 // the game leaves the last picture standing.
 const sights=new Map(),painters=new Set(['clouds','wildfire','storm','crossroads'])
 let turn=0
 function drew(id,what,part=id){
  let list=sights.get(id)
  if(!list)sights.set(id,list=new Map())
  list.set(part,{...what,turn})
 }
 function sight(id){
  const list=sights.get(id),sum={}
  for(const [part,o] of list||[]){
   if(turn-o.turn>20){list.delete(part);continue}
   for(const k of ['pixels','flames','puffs'])if(o[k])sum[k]=(sum[k]||0)+o[k]
   if(o.steps)sum.steps=Math.max(sum.steps||0,o.steps)
  }
  return Object.keys(sum).length?sum:null
 }
 function tick(now){turn++;read();count(now);draw(now)}

 // 100 means the event alone fills a whole frame at 60 FPS.
 function impact(e){
  const ms=costs.get(e.id)
  if(ms===undefined)return null
  const score=Math.min(100,Math.round(100*ms/frame))
  return {ms,score,level:score<3?'very low':score<12?'low':score<30?'medium':'high',shared:events.filter(o=>o.id===e.id).length}
 }
 function left(e){
  if(e.open)return e.kind==='held'?'Until you resume it':'Until you change the weather'
  if(e.left==null||!Number.isFinite(e.left))return e.todo>0&&/^floods|tunnels|channels$/.test(e.id)?'Not known yet. '+e.end:e.end?'Not known. '+e.end:'Not known'
  return (e.least?'At least ':'About ')+eventWatch.clock(e.left>20?5*Math.ceil(e.left/5):e.left)+' · '+(e.rough?'rough estimate':'estimate')
 }
 const brief=e=>e.open?'':e.left==null||!Number.isFinite(e.left)?'time left not known':(e.least?'at least ':'about ')+eventWatch.clock(e.left>20?5*Math.ceil(e.left/5):e.left)+' left'
 function going(e){
  if(e.moved)return e.moved
  if(e.to){
   const [dx,dy]=[e.to[0]-e.x,e.to[1]-e.y],d=Math.hypot(dx,dy)
   if(d>4)return 'Going '+bearing(dx,dy)+', '+far(d)+' from where it began'
  }
  if(e.dir&&Math.hypot(...e.dir)>1e-6)return (e.drift||'Going')+' '+bearing(...e.dir)+(e.speed>=1?', about '+Math.round(e.speed)+' m/s':'')
  return ''
 }
 // How much of the event is left, 1 to 0. A schedule gives the share of its
 // time. Without one, its size now is set against the largest it has been.
 function fade(e){
  const share=e.kind==='held'||e.open||e.note?null:e.size>0?e.size/e.peak:e.left!=null&&Number.isFinite(e.left)?e.left/Math.max(1,e.left+e.gone):null
  return share==null?null:Math.max(0,Math.min(1,share))
 }
 // When the game works on an event again. Floods and fires are followed
 // closely beside the player and every few seconds from afar.
 const often=every=>every<.05?'Every frame':every<.67?Math.round(1/every)+' times a second':every<1.05?'Every second':'Every '+Number(every.toFixed(1))+' seconds'
 const pulseOf=e=>e.kind==='held'?null:e.id==='floods'?alpine.floodPulse:e.id==='wildfire'?globalThis.wildfire?.pulse:null
 function pulse(e){
  if(e.kind==='held')return ''
  if(e.id==='floods'||e.id==='wildfire'){
   const p=pulseOf(e)
   if(!p)return ''
   return often(p.every)+(p.behind>Math.max(1.5,1.5*p.every)?', catching up '+Math.ceil(p.behind)+' s':'')
  }
  return e.id==='stories'||e.id==='clouds'||e.id==='storm'||e.id==='inlets'?'Worked out from the clock':e.id==='rivers'?'When the water gets somewhere new':
   e.id==='channels'||e.id==='tunnels'?'30 times a second':'Every frame'
 }
 // The level of detail. `work` is the finest piece the game calculates with,
 // `drawn` what the picture is made of right now. Both are read back from the
 // code that does it, never worked out here from the distance.
 const metres=v=>v>=1000?(v/1000).toFixed(v<10000?1:0)+' km':Number(v.toFixed(v<10?1:0))+' m'
 const grounded=new Set(['floods','channels','inlets','waves','rivers'])
 function work(e){
  if(e.kind==='held')return ''
  switch(e.id){
   case 'floods':case 'tunnels':return '1 m squares'
   case 'channels':return e.k===14?'1 m squares':'One level per lake, 1 m squares in the river'
   case 'inlets':return 'One level for the whole basin'
   case 'rivers':return 'One change travelling down the river'
   case 'waves':return e.r?metres(e.r/48)+' squares':''
   case 'slides':case 'wildfire':return e.cell?metres(e.cell)+' squares':''
   case 'clouds':return 'One body each'
   case 'storm':return 'One body'
   case 'strikes':case 'crossroads':return 'One body each'
   case 'timber':return 'Every log'
   case 'stories':return 'A name and a time, no simulation'
  }
  return ''
 }
 function squares(e,x=e.x,y=e.y){
  const g=grounded.has(e.id)&&Number.isFinite(x)?alpine.grain?.(x,y):null
  return !g?'':!g.ground?'not drawn from here':metres(g.water)+' squares, '+often(g.wait).toLowerCase()
 }
 function drawn(e){
  if(e.kind==='held')return ''
  const o=sight(e.id),list=[]
  if(o?.pixels)list.push(o.pixels.toLocaleString('en-US')+' pixels, '+o.steps+' steps deep')
  if(o?.flames)list.push(o.flames+(o.flames===1?' flame':' flames'))
  if(o?.puffs)list.push(o.puffs+(o.puffs===1?' soft puff':' soft puffs'))
  const g=squares(e)
  if(g)list.push(g)
  const text=list.join(', ')
  return text?text[0].toUpperCase()+text.slice(1):painters.has(e.id)?'Out of view, or too small to see':''
 }
 // The same questions for a place at other distances, asked of the same code
 // with the present height, lens and settings.
 const ranges=[1000,10000,100000]
 function farther(e){
  if(e.kind==='held')return ''
  const p=pulseOf(e),me=here()
  if(!p?.at&&!grounded.has(e.id))return e.id==='timber'?'':'Calculated the same at any distance'
  const list=ranges.map(d=>[d/1000+' km',[p?.at&&often(p.at(d)).toLowerCase(),me&&grounded.has(e.id)&&drawnAs(squares(e,me[0]+d,me[1]))].filter(Boolean).join(', ')]).filter(([,text])=>text)
  return (p?.at?'':'Calculated the same at any distance. ')+list.map(([d,text])=>d+': '+text).join('. ')
 }
 const drawnAs=text=>text&&(text.startsWith('not')?text:'drawn in '+text.split(',')[0])
 // Both in one line, for the list over the game.
 function detail(e){
  const a=[work(e),pulse(e).toLowerCase().replace('worked out ','')].filter(Boolean).join(', '),b=drawn(e)
  return {work:a,drawn:b,farther:farther(e)}
 }
 // The same for a whole kind, for the list of running events.
 function gauge(id){
  const list=events.filter(e=>e.id===id&&e.kind!=='held'),shares=list.map(fade).filter(v=>v!=null)
  return {fade:shares.length?Math.max(...shares):null,pulse:list.length?pulse(list[0]):'',detail:list.length?detail(list[0]):null}
 }
 function bar(share){
  const b=document.createElement('i'),fill=document.createElement('i')
  b.className='fading';b.setAttribute('role','img');b.setAttribute('aria-label',Math.round(100*share)+'% left')
  fill.style.width=Math.max(2,Math.round(100*share))+'%';b.append(fill)
  return b
 }
 function where(e,from){
  if(e.place)return e.place
  if(!from||!Number.isFinite(e.x))return ''
  const [dx,dy]=[e.x-from[0],e.y-from[1]],d=Math.hypot(dx,dy)
  return d<Math.max(8,e.r||0)?'Right here':far(d)+' '+bearing(dx,dy)+' of you'
 }
 // The card as [label, text] pairs. `from` is where the reader stands.
 function lines(e,from=here()){
  const cost=impact(e),out=[['',e.what]]
  const place=[where(e,from),going(e)].filter(Boolean).join('. ')
  if(place)out.push(['Where',place])
  if(e.kind!=='held'){
   // The same clock as the time under the map.
   const time=globalThis.worldClimate?.calendar(s,e.began).time
   out.push(['Started',e.note||(e.sure?eventWatch.clock(e.gone)+' ago'+(time?', at '+time+' on the game clock':''):'More than '+eventWatch.clock(e.gone)+' ago')])
   out.push(['Why',e.why])
  }
  out.push(['Time left',left(e)])
  const share=fade(e),rate=pulse(e)
  if(share!=null)out.push(['Fading',Math.round(100*share)+'% left',share])
  if(rate)out.push(['Refreshed',rate])
  const fine=work(e),seen=drawn(e),away=farther(e)
  if(fine)out.push(['Calculated in',fine])
  if(seen)out.push(['Drawn in',seen])
  if(away)out.push(['Farther off',away])
  out.push(['Cost',cost?(cost.ms<.05?'Under 0.1':cost.ms.toFixed(1))+' of '+frame.toFixed(1)+' ms a frame · measured'+
   (cost.shared>1?', '+cost.shared+' of these together':''):'Being measured'])
  return out
 }
 function badge(e){
  const cost=impact(e),b=document.createElement('i')
  b.className='impact';b.dataset.level=cost?cost.level:''
  b.textContent=cost?'Impact '+cost.score:'Impact …'
  b.title=cost?'Impact '+cost.score+' of 100, '+cost.level+'. 100 fills a whole frame at 60 FPS. Processor time only, without the graphics card.':'Being measured'
  return b
 }
 // A plain card leaves out how the game works on the event and what it costs.
 const everyday=new Set(['','Where','Started','Why','Time left'])
 function fill(box,e,title=true,plain=false){
  const parts=lines(e).filter(([label])=>!plain||everyday.has(label)),cost=impact(e),text=e.key+e.name+(cost?.score??'')+parts.flat().join('|')
  if(box.dataset.text===text)return
  box.dataset.text=text
  const rows=[]
  if(title){
   const head=document.createElement('header'),name=document.createElement('b')
   name.textContent=e.name;head.style.setProperty('--event',e.color);head.append(name,badge(e));rows.push(head)
  }
  for(const [label,line,share] of parts){
   const row=document.createElement('p')
   if(label){const b=document.createElement('b');b.textContent=label;row.append(b)}
   const span=document.createElement('span');span.textContent=line;row.append(span)
   if(share!=null)row.append(bar(share))
   rows.push(row)
  }
  box.replaceChildren(...rows)
 }

 // Marks on a map. An arrow leads from where the event is to where it is
 // going. `project` turns metres into canvas pixels, `unit` is their size.
 function marksOn(ctx,project,unit,options={}){
  const list=(options.list||read()).filter(e=>Number.isFinite(e.x)),{width,height}=ctx.canvas,placed=[]
  if(!list.length)return
  ctx.save();ctx.lineCap=ctx.lineJoin='round'
  for(const e of list){
   const at=project(e.x,e.y)
   if(!at)continue
   const [u,v]=at,target=e.to||(e.dir&&Math.hypot(...e.dir)>1e-6?null:undefined)
   let end=target&&project(...target)
   if(target===null){
    // A direction alone gets a short arrow of a fixed length on the map.
    const d=Math.hypot(...e.dir),step=Math.max(30,e.r||0),near=project(e.x+e.dir[0]/d*step,e.y+e.dir[1]/d*step)
    if(near){const k=Math.hypot(near[0]-u,near[1]-v);if(k>.01)end=[u+(near[0]-u)/k*34*unit,v+(near[1]-v)/k*34*unit]}
   }
   if(!(u>=-60*unit&&v>=-60*unit&&u<=width+60*unit&&v<=height+60*unit))continue
   // The size of a storm, plume or fire on the ground.
   if(e.r>0&&!options.small){
    const edge=project(e.x+e.r,e.y),size=edge?Math.hypot(edge[0]-u,edge[1]-v):0
    if(size>14*unit&&size<Math.max(width,height)){
     ctx.beginPath();ctx.arc(u,v,size,0,7);ctx.globalAlpha=.12;ctx.fillStyle=e.color;ctx.fill()
     ctx.globalAlpha=.6;ctx.lineWidth=1.5*unit;ctx.strokeStyle=e.color;ctx.setLineDash([4*unit,5*unit]);ctx.stroke();ctx.setLineDash([]);ctx.globalAlpha=1
    }
   }
   if(end){
    const dx=end[0]-u,dy=end[1]-v,d=Math.hypot(dx,dy)
    if(d>16*unit){
     const a=Math.atan2(dy,dx),h=8*unit,from=9*unit
     for(const [w,c] of [[6,'#052539'],[3,e.color]]){
      ctx.lineWidth=w*unit;ctx.strokeStyle=c;ctx.beginPath()
      ctx.moveTo(u+dx/d*from,v+dy/d*from);ctx.lineTo(end[0],end[1])
      ctx.moveTo(end[0]-h*Math.cos(a-.55),end[1]-h*Math.sin(a-.55));ctx.lineTo(end[0],end[1]);ctx.lineTo(end[0]-h*Math.cos(a+.55),end[1]-h*Math.sin(a+.55))
      ctx.stroke()
     }
    }
   }
   // Events in one spot at this scale share a pin with their number.
   const twin=placed.find(p=>Math.hypot(p.u-u,p.v-v)<18*unit)
   if(twin){twin.n++;continue}
   placed.push({u,v,e,n:1})
  }
  for(const {u,v,e,n} of placed.reverse()){
   const size=(options.small?6:8)*unit
   ctx.lineWidth=2.5*unit;ctx.fillStyle=e.color;ctx.strokeStyle='#052539'
   ctx.beginPath();ctx.arc(u,v,size,0,7);ctx.fill();ctx.stroke()
   if(e.key===chosen?.key||n>1){
    if(e.key===chosen?.key){ctx.lineWidth=2*unit;ctx.strokeStyle='#fff';ctx.beginPath();ctx.arc(u,v,size+3.5*unit,0,7);ctx.stroke()}
    if(n>1){ctx.fillStyle='#052539';ctx.font='700 '+11*unit+'px Space,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(n,u,v+unit)}
   }
  }
  ctx.restore()
 }

 // The list on the full map. The event nearest to the middle of the view
 // opens by itself, so mouse, touch and controller need no extra steps.
 let chosen=null,go=null,center=null,folded=false,drawnAt=0,shownAt=0
 function open(options){({go,center}=options);shownAt=performance.now();folded=innerWidth<=745||innerHeight<=540;chosen=null}
 function close(){go=center=chosen=null;const box=el('eventAtlas');if(box)box.hidden=true}
 function pick(e){
  if(!e||!go)return
  folded=false;chosen=e
  if(Number.isFinite(e.x))go(e)
  drawnAt=0;draw(performance.now())
 }
 function next(step=1){
  const list=read()
  if(!list.length)return false
  const i=list.findIndex(e=>e.key===chosen?.key)
  pick(list[(i+step+list.length)%list.length]);return true
 }
 function draw(now){
  if(!center||now-drawnAt<250)return
  const box=el('eventAtlas')
  if(!box)return
  drawnAt=now
  const list=read(),view=center()
  box.hidden=!view||!list.length
  if(box.hidden)return
  if(view&&view.free){
   // Keep a chosen event while the view is still close to it.
   const reach=view.h*.35,d=e=>Number.isFinite(e.x)?Math.hypot(e.x-view.x,e.y-view.y):Infinity
   const same=chosen&&list.find(e=>e.key===chosen.key),near=list.reduce((a,b)=>d(b)<d(a)?b:a)
   chosen=same&&(d(same)<Math.max(reach,1.5*(same.r||0))||!Number.isFinite(same.x))?same:d(near)<reach?near:null
  }
  const head=el('atlasTitle'),text=list.length===1?'1 event':list.length+' events'
  if(head.textContent!==text)head.textContent=text
  el('atlasFold').setAttribute('aria-expanded',String(!folded))
  el('atlasNext').hidden=list.length<2&&!!chosen
  const rows=el('atlasRows'),card=el('atlasCard')
  let turned=false
  // A small screen shows the open event or the list, never both.
  const small=innerWidth<=745||innerHeight<=540
  rows.hidden=folded||small&&!!chosen;card.hidden=!chosen||folded
  if(!rows.hidden){
   const key=list.slice(0,7).map(e=>e.key+e.name+brief(e)+(impact(e)?.score??'')+(e.key===chosen?.key)).join('|')
   // A press that has not been let go keeps its row.
   if(rows.dataset.text!==key&&!rows.matches(':active')){
    const scroll=rows.scrollTop,focus=[...rows.children].indexOf(document.activeElement),moved=rows.dataset.chosen!==chosen?.key
    rows.dataset.text=key;rows.dataset.chosen=chosen?.key||''
    rows.replaceChildren(...list.slice(0,7).map(e=>{
     const b=document.createElement('button'),name=document.createElement('strong'),time=document.createElement('small')
     b.type='button';b.style.setProperty('--event',e.color);b.setAttribute('aria-pressed',String(e.key===chosen?.key))
     name.textContent=e.name;time.textContent=[far(e.away)==='Infinity km'?'':Number.isFinite(e.away)?far(e.away):'',brief(e)].filter(Boolean).join(' · ')
     b.append(name,badge(e),time);b.onclick=()=>pick(e)
     return b
    }))
    if(list.length>7){const more=document.createElement('small');more.textContent=list.length-7+' more farther away';rows.append(more)}
    rows.scrollTop=scroll
    if(focus>=0)rows.children[focus]?.focus({preventScroll:true})
    if(moved)turned=true
   }
  }
  if(chosen)fill(card,chosen,small||list.findIndex(e=>e.key===chosen.key)>6)
  // Only now is the list as tall as it will be beside the card.
  if(turned&&!rows.hidden)rows.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest'})
 }
 if(typeof document!=='undefined'&&el('atlasFold')){
  el('atlasFold').onclick=()=>{folded=!folded;drawnAt=0;draw(performance.now())}
  el('atlasNext').onclick=()=>next()
 }
 // What the diagnostics tool shows: the event the player stands in or next
 // to. A plume or basin reaches as far as it is wide.
 function near(from=here(),reach=60){
  if(!from)return null
  let best=null
  for(const e of read()){
   if(!Number.isFinite(e.x)||e.kind==='held')continue
   let d=Math.hypot(e.x-from[0],e.y-from[1])-(e.r||0)
   // Beside flowing water, count the way it takes and not only its start.
   if(e.to){
    const dx=e.to[0]-e.x,dy=e.to[1]-e.y,t=Math.max(0,Math.min(1,((from[0]-e.x)*dx+(from[1]-e.y)*dy)/(dx*dx+dy*dy||1)))
    d=Math.min(d,Math.hypot(e.x+t*dx-from[0],e.y+t*dy-from[1]))
   }
   // The smoke of a fire comes second to the fire itself.
   d+=e.id==='clouds'?40:0
   if(d<reach&&(!best||d<best.d))best={e,d}
  }
  return best?.e||null
 }
 // The weather overhead, also when it is too ordinary to be an event.
 function sky(){
  if(typeof stormKind!=='function'||s.trip)return {name:'In space',note:''}
  const ground=(s.body||0)===(globalThis.groundId||0),air=ground&&(!s.body||kind(s.body)===11)
  if(!ground)return {name:'In space',note:''}
  if(!air)return {name:'No weather',note:'There is no air here'}
  if(alpine.belowRock?.(s))return {name:'Underground',note:'Out of the weather'}
  if(s.h>3600)return {name:'Above the weather',note:''}
  const id=stormKind(s)
  return id<3?{name:id===2?'Cloudy':'Fair',note:skyRules.calm?'Weather is off':'No storm here'}:
   {name:stormName(id)+' · Level '+stormLevel(s,id),note:eventWatch.span(stormTiming(s))}
 }
 const cloud=id=>read().find(e=>e.key==='cloud '+id)||null
 return {get shown(){return !!center&&!el('eventAtlas')?.hidden},tick,read,cloud,sky,where:(e,from=here())=>where(e,from),charge,drew,impact,fade,pulse,detail,gauge,bar,lines,fill,near,marks:marksOn,open,close,next,pick,brief,get chosen(){return chosen},get events(){return events}}
})()
