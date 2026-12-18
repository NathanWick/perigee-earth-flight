// Personal expedition progress is independent of the shared building journal.
const trail=(()=>{
 const store='perigee.rangers.1',gear=['Axe','Sword','Flask','Torch','Longshot'],parts=['Helm','Vest','Boots']
 const rangers=['Mira','Rowan','Ivo']
 // Coordinates of the original residents on Pinecrest Green. All three
 // exist whether or not a quest has been read. IDs stay stable across saves.
 const residents=[[2.65,5.8],[-4.8,6.4],[6.8,-1]].map(([x,y],j)=>({kind:j+4,x,y,id:[j+4,x,y].join(':')}))
 // Keep a handful of pre-existing wilderness sentinels at their original
 // homes. No generated camps or duplicated quest givers across the grid.
 const patrols=[[-3736,-19],[-3425,51],[97,3599],[-3607,3679],[3594,-3520],[3603,-124],[174,1630]].map(([x,y])=>({kind:3,x,y,id:[3,x,y].join(':')}))
 // Goal numbers also identify the exact objective in the shared event log.
 // The first three retain the original save format and reward counters.
 const goals=[
  {job:0,title:'Water for the camp',action:'Fill flask',request:'The cooking pot is empty. Bring back fresh water from a river or the desert oasis. Leave the salt water in the lagoon.'},
  {job:1,title:'A hunter’s trail',type:0,action:'Hunt red deer',request:'The camp needs venison. Follow a wild red deer and take it with your sword or Longshot. Leave the tame ones alone.'},
  {job:2,title:'Above Pinecrest',site:0,action:'Survey the summit',request:'We need the height of the ridge north of the manor. Get your boots on the North summit and take a reading.'},
  {job:1,title:'Along the shallows',type:17,action:'Watch a flamingo',request:'I’m keeping a count of the birds at Rosewater Delta. Get a clear look at a wild flamingo without hurting it.'},
  {job:1,title:'Prairie watch',type:2,action:'Watch a bison',request:'The bison move across Thunder Prairie. See how close you can get to one without disturbing the herd.'},
  {job:1,title:'At the treeline',type:1,action:'Watch an elk',request:'I’ve seen elk come down from the woods. See if you can spot one of the wild ones from the trail.'},
  {job:2,title:'Above the bend',site:1,action:'Survey the overlook',request:'The river cuts deep into Ember Canyon. Take a reading from the sandstone overlook on the east bank.'},
  {job:2,title:'The ice line',site:4,action:'Survey the gorge',request:'We need another reading above the ice at Frostcut Gorge. Stand at the trailhead on the rim.'},
  {job:0,title:'Oasis water',basin:7,action:'Sample the oasis',request:'The trail crew needs a water sample from the oasis at Mirage Springs. Fill your flask there.'}
 ]
 const where=i=>reserves[i][0]
 const surveySite=i=>i?{name:where(i),x:reserves[i][2],y:reserves[i][3],radius:12}:northSummit
 const observed=g=>g.job===1&&g.type!==0
 const matches=(g,area)=>!g.basin||area===g.basin
 const state={hand:4,crowns:[],armor:0,hp:100,full:false,done:[0,0,0],quest:null}
 try{Object.assign(state,JSON.parse(localStorage.getItem(store)||'{}'))}catch{}
 const save=()=>{try{localStorage.setItem(store,JSON.stringify(state))}catch{notify('Expedition progress could not be saved')}}
 // Keep rewards, full flasks, equipment, crowns and ready turn-ins.
 // A retired trail camp now routes to that ranger's permanent home.
 if(state.quest){
  const q=state.quest,home=residents[q.job]
  if(home){
   if(goals[q.goal]?.job!==q.job){
    q.goal=q.job
    if(q.job===2&&!q.ready)q.change='Ivo now needs a reading from the North summit.'
   }
   if(q.id!==home.id)q.change=q.change||'Your ranger is now on Pinecrest Green.'
   q.id=home.id;q.x=home.x;q.y=home.y
  }
 }
 const arts=[
 'M6 27 20 7M13 5l9 1 6 7-7 5-5-6-6-3z',
 'M5 27l6-6M6 16l10 10M10 18 22 4l6-1-1 6-13 13Z',
 'M13 4h6v7l6 6v7l-4 4H11l-4-4v-7l6-6zM8 19h16M12 6h8',
 'M13 16h6l-1 12h-4zM10 16h12M16 2c-1 6-7 6-5 11h10c3-5-2-6-2-8l-2 4z',
 'M3 25l7-7 4 1 9-9 2 2-8 9-2 6-3-1 1-5-7 7zm17-14 8-8m-9 4-7 7m-1-2 3 3m3-10 4 4',
 'M11 9V5h10v4M6 28V14q0-5 5-5h10q5 0 5 5v14zM6 18h20M11 22h10']
 const html=(tag,id,host,content='')=>{const el=document.createElement(tag);el.id=id;el.innerHTML=content;host.append(el);return el}
 const hud=$('hud'),tray=html('div','belt',hud),talk=html('button','interact',hud),way=html('div','questArrow',hud,'<i>↑</i><span></span>'),use=html('button','useItem',hud),hp=html('div','vitals',hud)
 const sheet=html('dialog','ranger',document.body,'<small></small><h2></h2><p></p><div id="jobInfo"></div><div class="pay">Reward · 3 logs and full health</div><div class="jobButtons"><button id="takeJob"></button><button id="otherJob"></button><button id="later">Close</button></div>')
 const gearBox=html('div','outfit',$('trailBag'))
 $('trailBag').querySelector('h2').after(gearBox)
 const story=html('div','mission',gearBox),arm=html('div','armorSlots',gearBox)
 const icons=arts.map((path,i)=>'<svg viewBox="0 0 32 32" aria-hidden="true"><path d="'+path+'"/></svg><small>'+('12345Z'[i])+'</small>')
 const enabled=()=>s.walk&&!s.trip&&!s.body&&!forge.enabled
 let m,c,scene,wild,field,waterCache,watchTime=0,watchId=0,nearest,target,sites=[],actors=[],key='',lastTime=0,clock=0,swing=-2,struck=true,hitUntil=0,lastWound=-10,lastSearch=-3,previous
 const wounds=new Map(),guards=new Map(),down=new Map()
 function attach(mesh,config){
  m=mesh;c=config;scene=new Float32Array(m.memory.buffer,m.trailObjects(),512)
  key=null;waterCache=null;field=new Float32Array(m.memory.buffer,m.fieldPoint(),3)
  wild=new DataView(m.memory.buffer,m.trailTargets(),2048*20)
 }
 function refresh(){
  Array.from(tray.children).forEach((b,i)=>b.setAttribute('aria-pressed',String(state.hand===i)))
  use.textContent=['Chop','Swing','Fill','Torch','Fire'][state.hand]
  for(let i=0;i<3;i++)arm.children[i].setAttribute('aria-pressed',String(!!(state.armor&(1<<i))))
  const q=state.quest
  story.textContent=(state.crowns?.length?'Giant crowns · '+state.crowns.length+' · '+state.crowns.at(-1).name+'\n':'')+'Health '+state.hp+' / 100   ·   Armor '+protection()+'%   ·   '+(state.full?'Full flask':'Empty flask')+'\n'+(q?goals[q.goal].title+' · '+rangers[q.job]+'\n'+(q.change?q.change+'\n':'')+directions(q):'Talk to Mira, Rowan or Ivo on Pinecrest Green.')+'\n'+state.done.reduce((a,b)=>a+b,0)+' quests completed'
  hp.textContent=state.hp+' HP  ·  '+protection()+'% armor'
 }
 function protection(){return (state.armor&1?12:0)+(state.armor&2?30:0)+(state.armor&4?13:0)}
 function cycle(dir){select((state.hand+dir+gear.length)%gear.length)}
 function select(i){
  if(i===5){refresh();$('packOpen').click();return}
  if(typeof fieldcraft!=='undefined')fieldcraft.stow?.()
  if(typeof giants!=='undefined')giants.equip(i,state.hand)
  state.hand=i
  if(i===3&&!fieldcraft.lit)fieldcraft.key('KeyT')
  else if(i!==4)notify(gear[i]+(i<=1?'  ·  Click or X to swing':i===2?'  ·  Use at a water source':' equipped'))
  save();refresh()
 }
 icons.forEach((icon,i)=>{
  const b=html('button','tool'+i,tray,icon)
  b.title=(gear[i]||'Backpack')+' ('+'12345Z'[i]+')';b.setAttribute('aria-label',gear[i]||'Backpack')
  b.onclick=()=>select(i)
 })
 parts.forEach((part,i)=>{
  const b=html('button','armor'+i,arm,part+' +'+[12,30,13][i]+'%')
  b.onclick=()=>{state.armor^=1<<i;save();refresh()}
 })
 refresh()
 // The roster is independent of the objective. Re-read footing after an
 // edit without shifting the ranger or moving the return marker.
 const distance=(a,x,y)=>Math.hypot(a.x-x,a.y-y)
 function locate(x,y){
  const revision=m.worldRevision()
  if(revision===key)return
  key=revision
  sites=residents.concat(patrols).map(o=>({...o,z:m.footing(o.x,o.y,m.terrainLevel(o.x,o.y)+1.5)}))
  guards.clear();waterCache=null;lastSearch=-3
 }
 function closest(arr,test,x,y){
  let best=null,d=Infinity
  for(const o of arr)if(test(o)){const r=distance(o,x,y);if(r<d){d=r;best=o}}
  return best
 }
 // The engine searches the same five watersheds used to shade the terrain.
 // Cache a real, wet point, never a synthetic fallback or a dry trailhead.
 function water(x,y,basin=0){
  const cached=waterCache
  if(cached&&cached.basin===basin&&cached.revision===m.worldRevision()&&
     Math.hypot(x-cached.x,y-cached.y)<Math.min(32,Math.max(.45,distance(cached.point,x,y)*.045))&&
     m.freshWater(cached.point.x,cached.point.y))return cached.point
  if(!m.nearestWater(x,y,basin))return null
  const point={x:field[0],y:field[1],area:field[2],z:m.terrainLevel(field[0],field[1])}
  waterCache={basin,x,y,revision:m.worldRevision(),point}
  return point
 }
 function reachable(x,y,u,v){
  const area=m.freshWater(u,v)
  if(!area)return 0
  const foot=c[21]+(s.jump||0),z=m.terrainLevel(u,v)
  if(Math.abs(foot-z)>1.55)return 0
  for(let i=1;i<=8;i++){
   const f=i/9,a=mix(x,u,f),b=mix(y,v,f),h=mix(foot+1.2,z+.15,f)
   if(m.terrainLevel(a,b)>h+.1||m.modified(Math.floor(a),Math.floor(b))&&m.solidAt(Math.floor(a),Math.floor(b),Math.floor(h)))return 0
  }
  return area
 }
 function atWater(x,y){
  if(s.climb||s.falling||s.jump>.1)return 0
  const here=reachable(x,y,x,y)
  if(here)return here
  if(m.shoreDistance(x,y)>4)return 0
  for(let i=1;i<=3;i++)for(let j=0;j<16;j++){
   const a=j*TAU/16,f=.8*i
   const area=reachable(x,y,x+Math.cos(a)*f,y+Math.sin(a)*f)
   if(area)return area
  }
  return 0
 }
 function readAnimals(id){
  const list=[]
  for(let i=0;i<m.trailCount();i++){
   const j=i*20
   if(id!==undefined&&wild.getUint32(j,true)!==id)continue
   list.push({id:wild.getUint32(j,true),type:wild.getInt32(j+4,true),x:wild.getFloat32(j+8,true),y:wild.getFloat32(j+12,true),z:wild.getFloat32(j+16,true)})
  }
  return list
 }
 function aim(q,x,y){
  if(q.ready)return {...residents[q.job],name:'Return to '+rangers[q.job]}
  const g=goals[q.goal]
  if(g.job===0){
   const o=water(x,y,g.basin)
   if(!o)return null
   const near=s.walk&&distance(o,x,y)<6
   return {...o,name:near?(atWater(x,y)===o.area?'Fill flask · 3 + X':'Approach the water'):where(o.area)+' · Water'}
  }
  if(g.job===2)return surveySite(g.site)
  // Prefer a real individual from the live simulation. Keep tracking that
  // animal through turns instead of switching every time two paths cross.
  const live=(!s.walk?[]:readAnimals()).filter(o=>o.type===g.type&&distance(o,x,y)<99&&!(down.get(o.id)>clock))
  let animal=closest(live,()=>true,x,y)
  const prev=live.find(o=>o.id===target?.id)
  if(prev&&distance(prev,x,y)<distance(animal,x,y)+6)animal=prev
  if(animal&&observed(g)){
   // In a herd, watch the animal in view, even if another is closer behind us.
   const visible=o=>inSight(o,x,y)>0
   animal=prev&&visible(prev)?prev:closest(live,visible,x,y)||animal
  }
  if(animal)return {...animal,name:observed(g)?'Watch '+species[g.type]+' · 15 m':species[g.type]+' · 2 or 5'}
  if(!m.wildRange(g.type,x,y))return null
  return {x:field[0],y:field[1],name:species[g.type]+' habitat',range:true}
 }
 function trackReset(){
  target=null;lastSearch=-3;watchId=0;watchTime=0
 }
 function directions(q){
  const g=goals[q.goal]
  if(q.ready)return (q.note?q.note+'\n':'')+'Report to '+rangers[q.job]+' on Pinecrest Green.'
  if(g.job===0)return (g.basin?where(g.basin):'Fresh water')+' · Stand at the bank, select the flask with 3 and press X.'
  if(g.job===2)return surveySite(g.site).name+' · Stand on the ground inside the survey area and press F.'
  if(observed(g))return 'Face a wild '+species[g.type].toLowerCase()+' within 15 m for two seconds. Keep it in sight.'
  return 'Hunt a wild red deer with the sword (2) or Longshot (5). Use X or click.'
 }
 function complete(goal,note){
  const q=state.quest
  if(q?.goal!==goal||q.ready)return
  q.ready=true;q.note=note;delete q.change;trackReset();save();refresh()
  if(typeof room!=='undefined'&&room&&!assisting)liveWorld.post([3,goal,...alpine.local(s)])
  notify('Objective complete · Return to '+rangers[q.job])
 }
 function converse(){
  const npc=nearest
  if(!npc)return
  const job=npc.kind-4,q=state.quest,same=q?.job===job
  const offered=job===2?[2,6,7][state.done[2]%3]:job
  const alt=job===1?3+state.done[1]%3:job===0&&state.done[0]?8:null
  menu(true);$('menu').close()
  sheet.querySelector('small').textContent=rangers[job]+'  /  PINECREST GREEN'
  const main=$('takeJob'),other=$('otherJob'),info=$('jobInfo')
  function offer(goal){
   const g=goals[goal],ready=same&&q.ready
   const guide=same?q:{job,goal},pos=aim(guide,npc.x,npc.y)
   sheet.querySelector('h2').textContent=g.title
   sheet.querySelector('p').textContent=ready?['That’s enough for the whole camp. Thank you.','That’s exactly what I needed. Thanks for going out there.','I’ll add that reading to our trail map.'][job]:g.request
   const supplied=job===0&&state.full&&matches(g,state.source)
   const route=pos&&!ready&&!supplied?(g.job===0?where(pos.area):g.job===1?(pos.range?'Wildlife habitat':species[g.type]):pos.name)+' · '+formatRange(distance(pos,npc.x,npc.y)):''
   info.textContent=ready?(q.note||'Ready to report'):supplied?'You already have the water.':directions(guide)+(route?'\n'+route:'')
   if(q&&!same)info.textContent+='\nReplaces “'+goals[q.goal].title+'”.'
   main.textContent=ready?'Claim reward':same?'Keep tracking':q?'Replace quest':'Accept quest'
   other.hidden=same||alt===null
   if(!other.hidden){
    const next=goal===offered?alt:offered
    other.textContent=goals[next].action
    other.onclick=()=>offer(next)
   }
   main.onclick=()=>{
    sheet.close();menu(false)
    if(ready){
     if(job===0){state.full=false;state.source=0}
     state.hp=100;state.done[job]++;state.quest=null;fieldcraft.reward(3)
     notify('Quest complete · +3 logs · Full health')
    }else if(!same){
     state.quest={job,goal,x:npc.x,y:npc.y,id:npc.id,ready:supplied}
     notify(supplied?'Flask ready · Talk to Mira':g.title)
    }
    trackReset();save();refresh()
   }
  }
  offer(same?q.goal:offered)
  sheet.showModal()
 }
 $('later').onclick=()=>{sheet.close();menu(false)}
 sheet.oncancel=e=>{e.preventDefault();$('later').click()}
 talk.onclick=()=>{if(!takeReading())converse()}
 function clear(o,x,y){
  const z=c[21]+1.4,to=o.kind?o.z+1:o.z
  for(let t=.1;t<.96;t+=.08){
   const a=mix(x,o.x,t),b=mix(y,o.y,t),h=mix(z,to,t)
   if(m.terrainLevel(a,b)>h||m.solidAt(Math.floor(a),Math.floor(b),Math.floor(h)))return false
  }
  return Math.abs(to-z)<2.4
 }
 function claim(name,id){
  if(state.crowns.some(v=>v.id===id))return
  state.crowns.push({name,id});save();refresh()
  notify(name+' crown collected · Z for backpack')
 }
 function shoot(){
  if(!enabled()||!m)return false
  const [x,y]=alpine.local(s),z=c[21]+1.72+(s.jump||0)
  const ray=[c[13],c[14],c[15]]
  let best=181,victim
  for(const o of actors.concat(readAnimals())){
   const v=[o.x-x,o.y-y,o.z+(o.kind?1.12:0)-z],d=dot(v,ray)
   if(d<.6||d>best||length3(add(v,ray,-d))>(o.kind?.87:.79))continue
   best=d;victim=o
  }
  if(!victim)return false
  for(let t=.5;t<best-.55;t+=.44){
   const u=x+t*ray[0],v=y+t*ray[1],h=z+t*ray[2]
   if(h<m.terrainLevel(u,v)||m.solidAt(Math.floor(u),Math.floor(v),Math.floor(h)))return false
  }
  const site=sites.find(a=>a.id===victim.id)||victim
  liveWorld.post([2,victim.kind||0,victim.kind?0:victim.id,victim.type||0,site.x,site.y])
  hitUntil=clock+.18;return true
 }
 function strike(x,y){
  if(typeof giants!=='undefined'&&giants.slash())return
  let victim,best=Infinity
  const candidates=actors.concat(readAnimals())
  for(const o of candidates){
   const d=distance(o,x,y)
   if(d>3.35)continue
   const dir=Math.atan2(o.x-x,o.y-y)-s.yaw
   const delta=Math.atan2(Math.sin(dir),Math.cos(dir))
   const score=d+.95*Math.abs(delta)
   if(Math.abs(delta)>.94||score>=best||!clear(o,x,y))continue
   best=score;victim=o
  }
  if(!victim)return
  if(typeof room!=='undefined'&&room){
   const base=sites.find(site=>site.id===victim.id)||victim
   liveWorld.post([2,victim.kind||0,victim.kind?0:victim.id,victim.type||0,base.x,base.y])
   hitUntil=clock+.18
   return
  }
  hurt(victim,true,0)
 }
 let assisting=false
 function hurt(o,mine,age){
  if((down.get(o.id)??-Infinity)>clock-age)return
  const health=(wounds.get(o.id)??(o.kind===3?90:o.kind?100:60))-32
  if(mine)hitUntil=clock+.18
  if(mine&&audio)trailSound('stone',1.37)
  if(health>0){wounds.set(o.id,health);if(mine)notify((o.kind===3?'Sentinel':o.kind?rangers[o.kind-4]:species[o.type])+' · '+health+' HP');return}
  wounds.delete(o.id)
  if(o.kind){
   down.set(o.id,clock-age+(o.kind===3?65:12))
   if(mine)notify(o.kind===3?'Sentinel defeated':'Sparring over · Ranger resting')
  }else{
   down.set(o.id,clock-age+150);if(age<150)m.defeat(o.id,s.time+150-age)
   if(mine)notify(species[o.type]+' defeated')
   if(mine&&o.type===0)complete(1,'Wild red deer taken')
  }
 }
 if(typeof liveWorld!=='undefined'){
  liveWorld.on(2,(a,event)=>{
   if(!a){wounds.clear();guards.clear();down.clear();clock=0;swing=-2;lastWound=-10;struck=true;lastSearch=-3;return}
   const [,kind,id,type,x,y]=a
   hurt({id:kind?[kind,x,y].join(':'):id,kind,type,x,y},event.mine&&event.age<4,event.age)
  })
  liveWorld.on(3,(a,event)=>{
   if(!a||event.mine||event.age>4||!enabled()||state.quest?.goal!==a[1])return
   const [x,y]=alpine.local(s)
   if(Math.hypot(x-a[2],y-a[3])>100)return
   if(goals[a[1]].job===0){state.full=true;state.source=a[1]===8?7:m.region(a[2],a[3])}
   assisting=true;complete(a[1],'Completed with your crew');assisting=false
  })
 }
 function blast(amount){
  const dmg=Math.ceil(amount*(1-protection()/100))
  state.hp-=dmg
  if(state.hp<=0){state.hp=100;giants.stun();notify('Knocked down · Longshot disabled for 5 s')}
  else notify('Boulder hit · −'+dmg+' HP')
  save();refresh()
 }
 function kit(){
  return [state.hand+1,state.armor,Math.max(0,1-Math.abs(clock-swing-.22)*4),s.tilt||0,+fieldcraft.lit,state.hp]
 }
 function action(){
  if(!enabled())return false
  if(typeof fieldcraft!=='undefined')fieldcraft.stow?.()
  if(state.hand===0)return false
  if(state.hand===4){giants.fire();return true}
  if(state.hand===1){
   if(clock-swing>.49){swing=clock;struck=false;fieldcraft.swish()}
  }else if(state.hand===2){
   swing=clock;struck=true
   const area=atWater(...alpine.local(s)),q=state.quest
   if(!area)notify('Stand at an open freshwater bank or in the shallows')
   else if(q?.job===0&&!matches(goals[q.goal],area))notify('Mira needs water from Mirage Springs')
   else{
    state.full=true;state.source=area
    if(q?.job===0&&!q.ready)complete(q.goal,'Water from '+where(area))
    else{save();refresh();notify('Flask filled · '+where(area))}
   }
  }else fieldcraft.key('KeyT')
  return true
 }
 use.onclick=()=>{if(!action())fieldcraft.chop()}
 function keyDown(k){
  if(!enabled())return false
  if(/^Digit[1-5]$/.test(k)){select(+k[5]-1);return true}
  if(state.hand===4&&typeof giants!=='undefined'&&giants.key(k))return true
  if(k==='KeyF'&&takeReading())return true
  if(k==='KeyF'&&nearest){converse();return true}
  if(k==='KeyZ')refresh()
  return k==='KeyX'&&action()
 }
 function surveyReady(q,x,y){
  if(q?.job!==2||q.ready||!enabled()||s.climb||s.jump>.06||s.falling||s.skid)return false
  const site=surveySite(goals[q.goal].site)
  if(distance(site,x,y)>site.radius)return false
  return Math.abs(c[21]-m.terrainLevel(x,y))<1.4
 }
 function takeReading(){
  const q=state.quest
  if(!q||!surveyReady(q,...alpine.local(s)))return false
  const site=surveySite(goals[q.goal].site)
  complete(q.goal,site.name+' · '+Math.round(c[21])+' m elevation')
  return true
 }
 function inSight(o,x,y){
  const eye=c[21]+1.72+(s.jump||0)
  const dx=o.x-x,dy=o.y-y,dz=o.z-eye,d=Math.hypot(dx,dy,dz)
  let visible=d<=15&&d>.3&&(dx*c[13]+dy*c[14]+dz*c[15])>d*.936
  for(let i=.45;visible&&i<d-.3;i+=.4){
   const u=x+dx*i/d,v=y+dy*i/d,h=eye+dz*i/d
   if(m.terrainLevel(u,v)>h||m.solidAt(Math.floor(u),Math.floor(v),Math.floor(h)))visible=false
  }
  return visible?d:0
 }
 function observe(q,x,y,dt){
  if(!target?.id||target.range||s.climb||target.type!==goals[q.goal].type){watchTime=0;return}
  // Look up the same individual in the most recent rendered world.
  const o=readAnimals(target.id)[0]
  if(!o||down.get(o.id)>clock){watchTime=0;lastSearch=-3;return}
  const d=inSight(o,x,y)
  if(o.id!==watchId){watchId=o.id;watchTime=0}
  watchTime=d?watchTime+dt:0
  if(watchTime>=2)complete(q.goal,species[o.type]+' observed · '+formatRange(d))
 }
 function formatRange(d){
  return d>=1000?(d/1000).toFixed(2)+' km':Math.round(d)+' m'
 }
 function navigate(x,y,dt,foot){
  const q=state.quest
  if(!q||panel)return
  const g=goals[q.goal]
  if(clock-lastSearch>.22||lastSearch===-3||previous!==s||(target?.type!==undefined&&distance(target,x,y)>200)){
   target=aim(q,x,y);lastSearch=clock
  }
  if(!q.ready&&observed(g)&&foot)observe(q,x,y,dt)
  if(!target&&q.ready)target=aim(q,x,y)
  way.hidden=false
  way.firstChild.hidden=!target
  if(!target){
   way.lastChild.textContent=g.job===0?'No open bank · Try another river':'No fresh tracks · Searching'
   return
  }
  const d=distance(target,x,y)
  let label=target.name
  if(foot&&!q.ready&&g.job===2&&d<=target.radius){
   if(surveyReady(q,x,y)){
    talk.hidden=false;talk.textContent='Take reading · F'
    label='Survey point'
   }else label='Stand on the ground'
  }
  if(foot&&!q.ready&&observed(g)&&watchTime>0)label='Observing · '+Math.floor(50*watchTime)+'%'
  way.firstChild.style.transform='rotate('+(Math.atan2(target.x-x,target.y-y)-s.yaw)+'rad)'
  way.lastChild.textContent=label+' · '+formatRange(d)
 }
 function frame(p,x,y){
  const on=enabled()&&!panel
  tray.hidden=use.hidden=!on
  hp.hidden=!on||state.hp===100
  talk.hidden=way.hidden=true
  c[247]=c[248]=0;nearest=null
  if(!m||p.h>320||p.body!==0){watchTime=0;return}
  const dt=previous===s?Math.max(0,Math.min(.25,s.time-lastTime)):0
  if(previous!==s){swing=-2;struck=true;trackReset();key=null;previous=s}
  if(typeof room!=='undefined'&&room&&joined){
   const instant=liveWorld.now()
   if(Math.abs(instant-clock)>5){
    const jump=instant-clock
    for(const [id,value] of down)down.set(id,value+jump)
    swing=-2;lastSearch=-3;struck=true
   }
   clock=instant
  }else clock+=dt
  lastTime=s.time
  locate(x,y)
  if(on){
   c[248]=state.hand+1
   c[249]=sat((clock-swing)/.49)
   c[250]=+state.full
   if(state.hand===0)c[182]=1
   else{$('chop').hidden=true;c[182]=0}
  }
  let count=0;actors=[]
  for(const item of sites){
   const d=distance(item,x,y)
   if(d>310||down.get(item.id)>clock||count>=64)continue
   let o=item,motion=0
   if(item.kind===3){
    if(!guards.has(item.id))guards.set(item.id,{...item})
    o=guards.get(item.id)
    let goalX=x,goalY=y,targetD=on?d:Infinity,self=true
    if(joined)for(const peer of peers.values()){
     if(peer.a[0]!==0||peer.a[5]!==2)continue
     const [u,v]=alpine.local({lat:peer.a[1],lon:peer.a[2]}),r=distance(item,u,v)
     if(r<targetD){targetD=r;goalX=u;goalY=v;self=false}
    }
    const chase=targetD<16,dx=(chase?goalX:item.x)-o.x,dy=(chase?goalY:item.y)-o.y
    const dist=Math.hypot(dx,dy)
    if(dist>(chase?1.65:.3)){
     const step=Math.min(dist,dt*2.23)/dist,u=o.x+dx*step,v=o.y+dy*step
     const floor=m.elevation(u,v)
     if(Math.abs(floor-o.z)<.65){o.x=u;o.y=v;o.z=floor;motion=1}
    }else if(chase&&self&&clock-lastWound>1.55&&clear(o,x,y)){
     lastWound=clock;state.hp-=Math.round(18*(1-protection()/100))
     if(state.hp<=0){state.hp=100;down.set(o.id,clock+35);notify('Knocked down · Recovered at the trail')}
     else notify('Sentinel attack · '+state.hp+' HP')
     save();refresh()
    }
   }
   if(item.kind>=3){
    actors.push(o)
    if(o.kind>=4&&d<3.7&&Math.abs(o.z-c[21])<2.5&&(!nearest||d<distance(nearest,x,y)))nearest=o
   }
   const yaw=o.kind>=3?Math.atan2(y-o.y,x-o.x):0
   scene.set([o.kind,o.x,o.y,o.z,yaw,motion,o.x-Math.fround(o.x),o.y-Math.fround(o.y)],count++*8)
  }
  c[247]=count
  if(!on){struck=true;watchTime=0;return}
  if(!struck&&clock-swing>=.164){struck=true;strike(x,y)}
  if(nearest){
   talk.hidden=false;talk.textContent='Talk to '+rangers[nearest.kind-4]+' · F'
  }
  navigate(x,y,dt,true)
 }
 function draw(p){
  if(!s.walk)way.hidden=true
  if(!s.walk&&!s.trip&&!s.homing&&!s.auto&&!s.launch&&s.body===0&&s.h<10000&&!p.mirror&&m&&state.quest){
   // Keep guidance visible when flying between reserves. The ground
   // engine can be paused here, so do not use a stale animal sighting.
   if(s.h>=310){
    clock+=Math.max(0,Math.min(.25,s.time-lastTime));lastTime=s.time
   }
   navigate(...alpine.local(s),0,false)
  }
  if(!enabled()||hidden||panel)return
  const [x,y]=alpine.local(p)
  for(const o of actors){
   const d=distance(o,x,y)
   if(d>32||d<1||!clear(o,x,y))continue
   const pt=pointInView(p,o.x-x,o.y-y,o.z+2.17-c[21]-p.h)
   if(!pt||pt[1]<86*dpr)continue
   let label=o.kind===3?'Sentinel':rangers[o.kind-4]+'  ·  '+['Water','Wildlife','Survey'][o.kind-4]
   if(wounds.has(o.id))label+='  '+wounds.get(o.id)+' HP'
   tag(pt[0],pt[1],label,o.kind===3?'#ffac92':'#ffde8f')
  }
  if(clock<hitUntil){
   ctx.save();ctx.strokeStyle='#fff2be';ctx.lineWidth=2*dpr;ctx.translate(W/2,H/2)
   for(let j=0;j<4;j++){ctx.rotate(Math.PI/2);ctx.beginPath();ctx.moveTo(6,6);ctx.lineTo(13,13);ctx.stroke()}
   ctx.restore()
  }
 }
 return {attach,frame,draw,key:keyDown,action,refresh,kit,blast,select,cycle,claim,shoot,get rifle(){return state.hand===4&&enabled()},hide(){tray.hidden=use.hidden=talk.hidden=way.hidden=hp.hidden=true}}
})()
