// Personal expedition progress is independent of the shared building journal.
const trail=(()=>{
 const store='perigee.rangers.1',gear=['Axe','Sword','Water tin','Torch','Longshot','Pickaxe','Laser earthworks','Place torch','Laser','Flight pack','Binding tool'],parts=['Helm','Vest','Boots']
 // Everyone comes from characters.js. The rest of this file asks a person
 // for their traits, never for who they are.
 const roster=characters.list,anyone=characters.find('mira').traits
 const traitsOf=o=>o.traits||characters.find(o.id)?.traits||anyone
 // Whoever hands out a line of quests.
 const residents=jobs.givers.map((_,job)=>roster.find(p=>p.traits.job===job)),rangers=residents.map(p=>p?.name)
 // The jobs are data, in jobs.js. Their numbers also identify the exact
 // objective in the shared event log and in saves.
 const {givers,pay,place:green}=jobs,goals=jobs.list,taskOf=q=>goals[q?.goal]?.task
 const where=i=>i===-1?'Underground spring':reserves[i][0]
 const surveySite=i=>i?{name:where(i),x:reserves[i][2],y:reserves[i][3],radius:12}:northSummit
 const observed=g=>g.task==='watch'
 const matches=(g,area)=>!g.basin||area===g.basin
 const state={hand:-1,crowns:[],armor:0,hp:100,full:false,done:jobs.givers.map(()=>0),quest:null}
 try{Object.assign(state,JSON.parse((globalThis.worldVault||localStorage).getItem(store)||'{}'))}catch{}
 // Every start is with empty hands, whatever was out when the game was left.
 state.hand=-1
 // Regions 0..5 are torso, head, left/right forelimbs and left/right
 // hindlimbs. The stored number is remaining function as a fraction.
 const whole=()=>[1,1,1,1,1,1]
 state.deaths=Number.isSafeInteger(state.deaths)&&state.deaths>=0?state.deaths:0
 if(state.condition?.length!==6||!Array.isArray(state.condition)||!state.condition.every(v=>v>=0&&v<=1))state.condition=whole()
 const traits=species.map((name,t)=>{
  const profile=lifeProfiles[t]
  const {build,scale:size}=profile,bear=build==='bear'
  const definition=globalThis.worldContent?.profile?.('animal',t)
  const max=definition?.hp??profile.hp
  const bold=bear||profile.response==='bold'&&size>=.75
  const hunt=bold&&(bear||profile.food==='hunt')
  return {bird:build==='bird',bear,low:build==='crawler',max,bold,hunt,scale:size,damage:definition?.damage??profile.bite}
 })
 const maxHealth=o=>o.kind?traitsOf(o).health:traits[o.type]?.max||60
 // Which plan in things.bodies a character or an animal has.
 const planOf=o=>o.kind?'person':traits[o.type]?.bird?'bird':'beast'
 const mobility=(o,condition)=>Math.max(.24,things.able(planOf(o),condition).move)
 const clumsy=()=>1-things.able('person',state.condition).work
 function repair(n){
  state.hp=Math.min(100,state.hp+n)
  state.condition=state.condition.map(v=>Math.min(1,v+n/65))
 }
 // Intersect the nearest oriented body volumes before testing cover. Wild
 // coordinates are at 69% of the unit rig, people are anchored at the feet.
 function regionHit(o,x,y,z,ray,reach=181){
  const person=!!o.kind,k=person?o.tall||1:Math.max(.12,o.k||1),a=person?o.renderYaw??o.facing??0:o.a||0
  const u=Math.cos(a),v=Math.sin(a),px=x-o.x,py=y-o.y
  const rel=[(px*u+py*v)/k,(py*u-px*v)/k,(z-o.z)/k+(person?0:.69)]
  const dir=[(ray[0]*u+ray[1]*v)/k,(ray[1]*u-ray[0]*v)/k,ray[2]/k]
  let best=reach,part=-1
  function ellipsoid(id,f,l,h,w,b,r){
   const dx=(rel[0]-f)/w,dy=(rel[1]-l)/b,dz=(rel[2]-h)/r
   const i=dir[0]/w,j=dir[1]/b,t=dir[2]/r
   const A=i*i+j*j+t*t,B=dx*i+dy*j+dz*t,D=B*B-A*(dx*dx+dy*dy+dz*dz-1)
   if(D<0||A===0)return
   const d=(-B-Math.sqrt(D))/A
   if(d>=.04&&d<best){best=d;part=id}
  }
  if(person){
   ellipsoid(0,0,0,1.15,.25,.245,.45);ellipsoid(1,.01,0,1.65,.21,.207,.238)
   for(let i=0;i<2;i++){
    const side=i?-1:1
    ellipsoid(2+i,.03,.305*side,1.14,.15,.114,.42)
    ellipsoid(4+i,0,.128*side,.445,.163,.126,.49)
   }
  }else{
   const {bird,bear,low}=traits[o.type]||{}
   const middle=low?.28:bird?.57:.79
   ellipsoid(0,-.04,0,middle,low?.94:bird?.47:.70,bear?.404:.345,low?.235:bird?.38:.415)
   ellipsoid(1,low?.88:bird?.39:.684,0,low?.32:bird?.901:bear?1:1.21,.29,.255,.32)
   for(let i=0;i<2;i++){
    const side=i?-1:1
    if(bird)ellipsoid(2+i,0,.45*side,.648,.29,.44,.18)
    else ellipsoid(2+i,.403,.187*side,middle*.43,.163,.136,middle*.5)
    ellipsoid(4+i,bird?0:-.411,.187*side,middle*.43,.171,.136,middle*.5)
   }
  }
  // The heart sits behind the ribs. A line that crosses it on the way through
  // finds it, whichever limb or flank it enters by.
  if(part>=0&&part!==1){
   const at=best
   best=Infinity
   if(person)ellipsoid(6,.02,.04,1.36,.075,.07,.085)
   else{
    const {bird,low}=traits[o.type]||{}
    ellipsoid(6,low?.3:bird?.08:.27,0,low?.24:bird?.52:.7,bird?.08:.11,.08,.1)
   }
   best=at
  }
  return part<0?null:{d:best,part}
 }
 let spawn=null,grace=-1,scanAt=-1
 function playerHit(points,part,name){
  // Whoever travels through time is out of everybody's reach.
  if(clock<grace||globalThis.livingClock?.away)return
  const {lost,name:where}=things.harm('person',state.condition,part,{edge:'blunt',force:Math.ceil(points*(1-protection()/100))},100)
  state.hp-=lost;lastWound=clock
  const died=state.hp<=0
  if(died){
   globalThis.marketTrip?.incident('casualty')
   state.deaths++;state.hp=100;state.condition=whole();grace=clock+7*(globalThis.livingClock?.pace??1)
   const point=spawn||home()
   if(s.riding&&typeof companions!=='undefined')companions.dismount()
   if(s.rover&&typeof buggy!=='undefined')buggy.toggle()
   Object.assign(s,{lat:point.lat,lon:point.lon,body:0,walk:true,feet:undefined,yaw:point.yaw,tilt:-.12,
    jump:0,jv:0,north:0,east:0,v:0,swim:false,dive:0,climb:null,gliding:false,falling:false,wings:false,skid:0})
   if(typeof giants!=='undefined')giants.stun()
   notify('You died · '+name+' · Deaths '+state.deaths+' · Pack kept')
  }else notify(name+' · '+where+' −'+lost+' HP')
  save();refresh()
  if(died)globalThis.worlds?.auto?.()
  return died
 }
 let attack,menace=0
 // Every animal with a mind of its own, spawned ones included.
 function wildOnes(id){
  return readAnimals(id).concat(party.filter(o=>o.ref?.wildAgent&&!o.ref.down&&(id===undefined||o.ref.id===id)).map(o=>({...o,id:o.ref.id,ref:null})))
 }
 function danger(x,y){
  if(clock<grace||globalThis.livingClock?.away||s.wings||s.jump>2.8||s.trip||s.exitHop){attack=null;menace=0;return}
  // Resolve the hit at full extension. An escape, counter-hit or newly
  // placed obstruction during the crouch must actually dodge the attack.
  if(attack){
   if(clock<attack.due)return
   const {id,due}=attack;attack=null
   const o=wildOnes(id)[0]
   if(o&&clock-due<.28&&clock-lastWound>1.65&&!(down.get(id)>clock)&&
      distance(o,x,y)<=1.05+.77*o.k&&clear(o,x,y)){
    const health=wounds.get(id),part=(id+Math.floor(clock*3))%6
    const {work,sense}=things.able(planOf(o),health?.condition),strength=(.4+.6*sense)*(.65+.35*work)
    const bite=(traits[o.type].damage||Math.min(18,4+9*o.k))*strength*effects.passes('damage',lifeProfiles[o.type]?.effects)
    if(bite>0)playerHit(bite,part,species[o.type])
   }
   scanAt=clock+.39
   return
  }
  if(clock<scanAt)return
  scanAt=clock+.18
  menace=0
  // Two or three close in at once and the others ring the player.
  const list=wildOnes().filter(o=>distance(o,x,y)<45).sort((a,b)=>distance(a,x,y)-distance(b,x,y))
  let front=0,pack=0
  for(const o of list){
   const profile=traits[o.type]
   if(down.get(o.id)>clock)continue
   const health=wounds.get(o.id)
   if(health)m.injury?.(o.id,mobility(o,health.condition))
   // A game can make any kind harmless, or set it on people.
   const fierce=globalThis.wildRules?.get(o.type).aggression??1,hostile=fierce>1.5
   // Some of a group stand up for one of their own. See rouse in minds.h.
   const roused=!!fierce&&m.wildRoused?.(o.id)>0
   if(!fierce||!profile?.bold&&!hostile&&!roused)continue
   const d=distance(o,x,y)
   const provoked=roused||health?.angry>clock
   // It likes the player, and is not hungry enough to forget that.
   if(!provoked&&!hostile&&m.wildEase?.(o.id)>.5)continue
   // Hunters that are merely about are felt before they do anything, and
   // several of them that circle more than one.
   if(profile?.hunt||hostile||provoked)menace=Math.max(menace,Math.min(.5,.32*(1-d/45)*(1+.25*pack++)))
   // Only some roaming hunters seek out a player unprovoked, and only
   // with room in the stomach. A fed one has no reason to.
   if(d>(provoked?29:Math.min(45,8*Math.max(1,fierce)))||!provoked&&!hostile&&(!profile.hunt||(m.wildFury?m.wildFury(o.id)<.76:o.id%7!==0)))continue
   if(!provoked&&!hostile){
    const ptr=m.needs?.(o.id)
    if(ptr&&new Float32Array(m.memory.buffer,ptr,1)[0]<.3)continue
   }
   if(!clear(o,x,y))continue
   const reach=1.05+.77*o.k
   menace=Math.max(menace,Math.min(1,.5+.35*(1-d/45)+.08*front))
   m.pursue?.(o.id,x,y,++front>3?reach*.8+2.4:reach*.8)
   if(d<=reach&&clock-lastWound>1.65){
    attack={id:o.id,due:clock+.31}
    m.animalReaction?.(o.id,livingNow(),x-o.x,y-o.y,1,1)
    return
   }
  }
 }
 // Tools that never write their hand number into a save. An older page would
 // not know them, so it is given the tool that was out before.
 const borrowed=[11,14,16,18,19,20]
 let eggType=-1,previousHand=-1
 const save=()=>{try{(globalThis.worldVault||localStorage).setItem(store,JSON.stringify(borrowed.includes(state.hand)?{...state,hand:previousHand}:state))}catch{notify('Expedition progress could not be saved')}}
 // Keep rewards, full water tins, equipment, crowns and ready turn-ins.
 // A retired trail camp now routes to that ranger's permanent home.
 if(state.quest){
  const q=state.quest,home=residents[q.job]
  if(home){
   if(goals[q.goal]?.job!==q.job){
    q.goal=goals.findIndex(g=>g.job===q.job)
    if(!q.ready&&givers[q.job].moved)q.change=givers[q.job].moved
   }
   if(q.id!==home.id)q.change=q.change||'Your ranger is now on '+green+'.'
   q.id=home.id;q.x=home.x;q.y=home.y
  }
 }
 const arts=[
 'M6 27 20 7M13 5l9 1 6 7-7 5-5-6-6-3z',
 'M5 27l6-6M6 16l10 10M10 18 22 4l6-1-1 6-13 13Z',
 'M13 4h6v7l6 6v7l-4 4H11l-4-4v-7l6-6zM8 19h16M12 6h8',
 'M13 16h6l-1 12h-4zM10 16h12M16 2c-1 6-7 6-5 11h10c3-5-2-6-2-8l-2 4z',
 'M3 25l7-7 4 1 9-9 2 2-8 9-2 6-3-1 1-5-7 7zm17-14 8-8m-9 4-7 7m-1-2 3 3m3-10 4 4',
 'M5 27 20 10M9 5Q20 4 27 20L18 12Z',
 null,null, // Legacy brush and torch placement slots share the laser and torch icons.
 'M3 22 12 13l7 7-9 9-2-5ZM11 10l3-3 11 11-3 3ZM19 11l9-9m-6 12 7-5m-13-1 5-6',
 'M10 8h12v17H10ZM6 9h4v12H4ZM22 9h4l2 12h-6ZM12 26v4m8-4v4']
 const html=(tag,id,host,content='')=>{const el=document.createElement(tag);el.id=id;el.innerHTML=content;host.append(el);return el}
 const hud=$('hud'),tray=html('div','belt',hud),talk=html('button','interact',$('controlDock')),way=html('div','questArrow',hud,'<i>↑</i><span></span>'),use=html('button','useItem',hud),hp=html('div','vitals',hud)
 const sheet=html('dialog','ranger',document.body,'<small></small><h2></h2><p></p><div id="jobInfo"></div><div class="pay">Reward · '+pay.text+'</div><div class="jobButtons"><button id="takeJob"></button><button id="otherJob"></button><button id="walkAlong"></button><button id="tradeGoods">Trade</button><button id="later">Close</button></div>')
 const gearBox=html('div','outfit',$('trailBag'))
 $('trailBag').querySelector('h2').after(gearBox)
 const story=html('div','mission',gearBox),arm=html('div','armorSlots',gearBox)
 const icons=arts.map((path,i)=>path&&'<svg viewBox="0 0 32 32" aria-hidden="true"><path d="'+path+'"/></svg><small>'+('1234567890'[i])+'</small>')
 const enabled=()=>s.walk&&!s.skydive&&!s.trip&&(s.body||0)===(globalThis.groundId||0)&&!s.riding&&!s.rover
 // Creatures live by their own clock (living-clock.js), the player by s.time.
 const livingNow=()=>globalThis.livingClock?.now()??s.time
 // `clock` is for animals and people, `hands` for what the player does.
 let m,c,scene,wears,actorKeys,wild,field,waterCache,watchTime=0,watchId=0,nearest,target,sites=[],actors=[],key='',lastTime=0,clock=0,hands=0,previousHands=null,swing=-2,struck=true,hitUntil=0,lastWound=-10,lastSearch=-3,previous
 const wounds=new Map(),guards=new Map(),down=new Map()
 // Independent observers use the same immutable stimulus. No polling the player's
 // velocity or permanent avoidance radius. The observer can be any NPC.
 const flags=typeof trials==='undefined'?{}:trials
 const online=()=>typeof room!=='undefined'&&!!room
 let phases
 const bodies=[],scared=new Set(),party=[],labWounds=new Map()
 let dims,wildOffset,gestures,marked,pack=[],serial=0,points=0,groupType=-1
 const chase=()=>!!flags.risk&&!online()
 function restoreParty(){
  for(const r of scared){
   if(r.mode==='flee'||r.down){r.mode='rest';r.gx=r.x;r.gy=r.y;r.wait=livingNow()+.24;r.aim=r.a;r.pace=r.motion=0}
   delete r.fright;r.down=false
  }
  for(let i=bodies.length-1;i>=0;i--)if(bodies[i].ref&&!bodies[i].patient)bodies.splice(i,1)
  party.length=0;scared.clear();labWounds.clear()
  pack.length=points=0;groupType=-1
 }
 function chaseText(){
  let left=0
  if(groupType>=0)for(const o of party)if(o.type===groupType&&!o.ref.down)left++
  return points+' pts   ·   '+(groupType<0?'Pet chase':species[groupType]+'  '+left+' left')
 }
 function resetExperiments(){
  for(const b of bodies){if(b.ref)b.ref.down=false;else if(!online()){m?.revive(b.id);down.delete(b.id)}}
  restoreParty()
  scared.clear();bodies.length=pack.length=0;marked=null;guards.clear();labWounds.clear()
 }
 function option(name,on){
  if(name==='reset'){resetExperiments();return}
  if(name==='risk'&&!on)restoreParty()
  if(name==='people')guards.clear()
  if(name==='range')m?.wideWild(+on)
  if(name==='people'&&!on){guards.clear();gestures?.fill(0)}
  if(name==='tag')marked=null
  if(name==='herd'){
   const [x,y]=alpine.local(s),a=s.yaw
   for(let i=0;i<8;i++){
    const l=6+Math.floor(i/4)*3,u=(i%4-1.5)*2.22
    const p={type:0,id:0,group:true,color:0,trial:true,seed:i/9,scale:.98+i*.018,phase:i*.3,
     x:x+Math.sin(a)*l+Math.cos(a)*u,y:y+Math.cos(a)*l-Math.sin(a)*u,a:Math.PI/2-a}
    animalMotion.init(p,49080+i,livingNow(),3,6);pack.push(p)
   }
  }
 }
 // Wild foxes are published by the surface engine. Visitors, companions
 // and exhibit animals use the same punch, even with pet combat disabled.
 const isFox=t=>t===3||t===135
 const foxes=[]
 let punch=null,foxPrompt=false
 function foxInReach(wanted){
  if(!enabled()||!m||s.exitHop||typeof companions==='undefined'||!companions.foxCall||
    typeof fieldcraft!=='undefined'&&fieldcraft.placing)return
  const [x,y]=alpine.local(s),z=c[21]+1.72+(s.jump||0)-(s.crouch||0)
  let best=Infinity,hit
  function check(id,u,v,h,k){
   if(wanted!=null&&id!==wanted)return
   const a=u-x,b=v-y,f=h-z,d=Math.hypot(a,b)
   if(d>3.35||Math.abs(f)>2.4)return
   const along=a*c[13]+b*c[14]+f*c[15]
   const miss=Math.hypot(a-along*c[13],b-along*c[14],f-along*c[15])
   if(along<.05||miss>.44+.4*k+.06*d+(wanted!=null ? .48 : 0))return
   const score=miss+.11*d
   if(score>=best)return
   for(let t=.13;t<along-.1;t+=.12){
    const q=t/along,px=x+a*q,py=y+b*q,pz=z+f*q
    if(m.footing(px,py,pz+.02)>pz-.01||m.ceiling(px,py,pz)<pz+.015||m.solidHit?.(px,py,pz,.015,0))return
   }
   best=score;hit=id
  }
  for(const r of foxes)if(!r.down)check(r,r.x,r.y,r.visualZ+.69*r.scale,r.scale)
  for(let i=0;i<m.trailCount();i++){
   const j=i*20
   if(!isFox(wild.getInt32(j+4,true)))continue
   const id=wild.getUint32(j,true)
   if(!(down.get(id)>clock))check(id,wild.getFloat32(j+8,true)+wildOffset[2*i],wild.getFloat32(j+12,true)+wildOffset[2*i+1],wild.getFloat32(j+16,true),dims[i*2])
  }
  return hit
 }
 function punchFox(){
  if(state.hand>1||typeof companions==='undefined'||!companions.foxCall)return false
  if(punch)return true
  const target=foxInReach()
  if(target==null)return false
  if(hands-swing>.49){
   swing=hands;struck=true;stroke=null;punch={target,player:s}
   fieldcraft.releaseAxe?.();fieldcraft.stow?.();fieldcraft.swish()
  }
  return true
 }
 function listMember(r,owner){
  if(owner<0&&owner!==-5&&isFox(r.type)&&!r.down)foxes.push(r)
  if((owner===-1||owner===-4)&&r.house==null&&!r.down&&Number.isFinite(r.x)){
   if(!r.combatKey)r.combatKey='local/'+(++serial)
   if(!r.id&&!r.cutKey)r.cutKey=(0xff000000+serial*2)>>>0
   party.push({ref:r,id:r.combatKey,x:r.x,y:r.y,z:r.visualZ+r.scale*.69,type:r.type,k:r.scale,a:r.a})
  }
 }
 function beginParty(){party.length=foxes.length=0}
 // Static and sliding coefficients indexed by geology::Material.
 // Loose soil and vegetation catch fur and feathers. Snow and smooth
 // rock offer less support. Refresh on entering a new patch or edit.
 const grip=[[.56,.42],[.44,.33],[.44,.33],[.43,.32],[.47,.36],
  [.79,.63],[.72,.57],[.76,.61],[.24,.16],[.61,.45],[.5,.37],[.52,.4]]
 function groundDrag(b,gx,gy,h){
  const slope2=gx*gx+gy*gy
  if(slope2>36){b.vx=b.vy=b.vz=0;return false}
  const i=Math.floor(b.x*2),j=Math.floor(b.y*2)
  if(b.patchX!==i||b.patchY!==j||b.patchRev!==b.revision||!b.grip){
   b.patchX=i;b.patchY=j;b.patchRev=b.revision
   b.grip=grip[m.surfaceMaterial?.(b.x,b.y,b.base-.055)]||grip[0]
  }
  const [rest,slide]=b.grip
  if(slope2<=rest*rest&&Math.hypot(b.vx,b.vy)<.035){
   b.vx=b.vy=b.vz=0;return false
  }
  // Project gravity onto the slope. Friction opposes velocity along
  // that plane, never reversing motion during the final time step.
  const scale=1/(1+slope2),fall=fallOf(b)*h,gdt=fall*scale
  b.vx-=gx*gdt;b.vy-=gy*gdt
  const vertical=b.vx*gx+b.vy*gy
  const speed=Math.hypot(b.vx,b.vy,vertical)
  const keep=Math.max(0,1-slide*fall*Math.sqrt(scale)/Math.max(.00001,speed)-.17*h)
  b.vx*=keep;b.vy*=keep;b.vz=Math.min(0,vertical*keep)
  return keep>0
 }
 // What a body falls with, by its place and what its kind gets of gravity.
 function fallOf(b){return gravityHere()*(b.kind?1:effects.passes('gravity',null,lifeProfiles[b.type]?.effects))}
 let pendingRemains=[]
 function saveRemains(){
  const poses=bodies.filter(b=>(b.cause||b.fatalInjury)&&!b.ref&&!b.patient&&!b.kind).map(b=>[b.id,b.x,b.y,b.z,b.a,b.whole??b.scale,b.side,b.roll])
  return [...pendingRemains,...poses].slice(-128)
 }
 function restoreRemains(poses){
  for(let i=bodies.length-1;i>=0;i--)if(bodies[i].cause){
   down.delete(bodies[i].id);bodies.splice(i,1)
  }
  pendingRemains=poses
 }
 function populate(x,y,dt,push,follow){
  if(pendingRemains.length&&!online()){
   for(const [id,u,v,z,a,k,side,roll] of pendingRemains){
    const death=globalThis.wildlifeClock?.loss(id)
    if(!death||down.has(id))continue
    const b=collapse({id,type:death.type,x:u,y:v,z:z+.69*k,a,k},death.cause)
    if(b)Object.assign(b,{side,roll,spin:0})
    if(b&&!keeps(b))bodies.pop()
   }
   pendingRemains=[]
  }
  if(online()&&(points||pack.length||labWounds.size))restoreParty()
  if(!online()&&s.walk)for(let i=0;i<pack.length;i++){
   const r=pack[i];if(r.down)continue
   follow(r,i,x,y,s,dt,false);push(r,-1)
  }
  checkPatients()
  m.clearRemains?.()
  globalThis.fieldItems?.populate(m,bodies,x,y,push)
  if(globalThis.fieldItems?.priority){stopBeam();holding=null;fieldcraft.releaseAxe?.()}
  const terrainRev=bodies.length?m.worldRevision():0
  for(const b of bodies){
   if(b.ref&&online()&&!b.patient)continue
   // Excavation can remove a support even after the body has gone to sleep.
   if(b.revision!==terrainRev){
    b.revision=terrainRev
    const surface=m.footing(b.x,b.y,b.z+.36)
    if(Math.abs(surface-b.base)>.008){b.asleep=false;b.base=surface;b.stamp=s.time}
   }
   if(!b.asleep){
    let left=Math.min(.28,Math.max(0,s.time-b.stamp));b.stamp=s.time
    while(left>1e-6){
     const h=Math.min(left,1/90);left-=h
     // Damped roll about the body's long axis. Stop at the flank instead
     // of continuing through the floor. Ballistic translation uses metres.
     // Sample the support under the torso, not just its centre. Project
     // gravity down the tangent, with static and kinetic friction.
     const contact=b.z<=b.base+.018&&b.vz<.38
     let sliding=false
     if(contact){
      const r=Math.max(.18,Math.min(.8,b.scale*.52)),height=(x,y)=>m.footing(x,y,b.base+1.15)
      const gx=(height(b.x+r,b.y)-height(b.x-r,b.y))/(2*r)
      const gy=(height(b.x,b.y+r)-height(b.x,b.y-r))/(2*r)
      sliding=groundDrag(b,gx,gy,h)
     }
     const fx=b.x+h*b.vx,fy=b.y+h*b.vy
     const next=m.footing(fx,fy,b.z+.35)
     if(next<b.z+.22&&m.ceiling(fx,fy,next)>next+.58*b.scale){
      b.x=fx;b.y=fy;b.base=next
     }else b.vx=b.vy=0
     b.vz-=fallOf(b)*h;b.z+=b.vz*h
     if(b.z<=b.base&&b.vz<-.95){
      // A short, damped hinge impulse travels into the limbs on contact.
      b.kick=Math.min(1,b.kick+Math.min(14,-b.vz)*.069)
      b.spin+=Math.min(1.4,-b.vz*.17)*(1-b.roll/1.54)
     }
     if(b.lifted&&b.z<=b.base&&b.vz<-HARD&&b.patient&&!b.patient.pet&&!b.patient.critical)wound(b)
     b.kick*=Math.exp(-h*5.2);b.age+=h
     if(contact&&Math.abs(b.z-b.base)<.08){b.z=b.base;b.vz=0}
     if(s.time-b.held<.2){
      // In a beam nothing pulls it over. It dangles and struggles.
      b.spin=(.34+.16*Math.sin(b.age*2.3)-b.roll)*4;b.kick=Math.max(b.kick,.5)
     }else b.spin+=(11*Math.cos(b.roll)/Math.max(.48,b.scale)-2.7*b.spin)*h
     b.roll+=b.spin*h
     if(b.roll>1.54){b.roll=1.54;b.spin*=-.14}
     if(b.z<=b.base){
      b.z=b.base;b.vz=b.vz< -1?-b.vz*.15:0
      if((!sliding||Math.hypot(b.vx,b.vy)<.01)&&b.kick<.01&&b.roll>1.51&&Math.abs(b.spin)<.18&&Math.hypot(b.vx,b.vy,b.vz)<.06){
       b.asleep=true;b.roll=1.54;b.vx=b.vy=b.vz=b.kick=b.spin=0
       break
      }
     }
    }
   }
   if(b.lifted&&b.patient&&!b.patient.critical&&b.recover<clock+1.6&&(s.time-b.held<.3||b.z>b.base+.1))rest(b,2.2)
   b.glance=b.side*b.roll;b.graze=Math.min(1,b.roll*.69);b.visualZ=b.z
   b.motion=b.patient?.critical?.14*Math.sin(s.time*26):b.asleep?0:b.kick*Math.sin(b.age*19)
   if(distance(b,x,y)<Math.max(154,m.huntReach?.()||0)){
    if(!b.kind)push(b,-5)
    if(b.asleep)m.noteRemains?.(b.id,b.patient||s.time-b.fellAt<6?-2:b.kind?-1:b.type,b.x,b.y,b.z,b.scale)
   }
  }
 }
 // A brief look for unfamiliar animals, a closer visit for the same
 // species. Check only between decisions, never while fleeing or called.
 function noticeBody(o,now){
  if(!bodies.length||now<(o.bodyCheck||0))return
  o.bodyCheck=now+.68
  let best,value=0
  for(const b of bodies){
   if(!b.asleep||b.patient||b.id===o.id||b.id===o.visitedBody||s.time-b.fellAt<6)continue
   const d=distance(o,b.x,b.y),interest=(o.kind||b.type===o.type?10:5)-d
   if(interest<=value||Math.abs((o.floor??o.z??b.z)-b.z)>3)continue
   let blocked=false
   for(let j=1;j<d;j++){
    const u=o.x+(b.x-o.x)*j/d,v=o.y+(b.y-o.y)*j/d
    if(m.modified(Math.floor(u),Math.floor(v))||m.terrainLevel(u,v)>b.z+1.45){blocked=true;break}
   }
   if(!blocked){best=b;value=interest}
  }
  if(best)o.visitedBody=best.id
  return best
 }
 const today=()=>online()?undefined:globalThis.garden?.days
 const keeps=b=>globalThis.wildlifeClock?.wither?.(b,today())??true
 function fall(o,src){
  const a=o.a??o.facing??0,k=o.k||1,dir=Math.atan2(o.y-src.y,o.x-src.x)
  const base=m.footing(o.x,o.y,o.z+.25)
  const v=Math.min(2.35,1.9/Math.max(.42,k))+(o.ref?.pace||0)*.33
  if(bodies.length>=128){
   const old=bodies.shift()
   if(old.patient)wake(old.patient,old,old.ref)
   else if(!old.ref){m.revive(old.id);down.delete(old.id)}
  }
  // Combat keys for companions can be strings. Keep their actual numeric
  // coat seed (including zero) and freeze any visible signs of illness.
  const skinId=o.ref?o.ref.id||0:o.id
  const needs=!o.ref&&!o.kind&&m.needs?.(skinId)
  const fatigue=needs?new Float32Array(m.memory.buffer,needs,3)[2]:0
  bodies.push({...o,skinId,breed:o.ref&&!skinId?globalThis.wildTraits?.breed(o.ref):undefined,fatigue,cutKey:o.ref?.id||o.ref?.cutKey||o.id,fellAt:s.time,scale:k,base,phase:o.ref?.phase||0,color:0,died:o.ref?today():globalThis.wildlifeClock?.loss?.(o.id)?.day??today(),resident:true,motion:0,age:0,kick:.8,revision:m.worldRevision(),stamp:s.time,
   z:Math.max(base,o.z-.69*k),vx:v*Math.cos(dir),vy:v*Math.sin(dir),vz:.46,roll:0,spin:1.52,side:Math.sin(dir-a)>0?-1:1,a})
  return bodies.at(-1)
 }
 // The roster, spawn system and natural wildlife all publish in the same
 // coordinates. Only the driver emits an impact for a shared animal.
 function wildAt(i){
  const j=i*20
  return {id:wild.getUint32(j,true),index:i,type:wild.getInt32(j+4,true),x:wild.getFloat32(j+8,true)+wildOffset[2*i],y:wild.getFloat32(j+12,true)+wildOffset[2*i+1],z:wild.getFloat32(j+16,true),k:dims[2*i],a:dims[2*i+1]}
 }
 // Something loose hit a person or an animal hard enough to throw them. `o` is
 // an outline from things.around. In a shared world they only step aside.
 function knock(o,vx,vy,vz,critical){
  if(!m||online())return false
  let t
  if(o.kind==='person')t=actors.find(p=>p.id===o.id)
  else if(o.ref)t=party.find(p=>p.ref===o.ref&&!p.ref.journey&&!p.ref.yard)
  else if(o.index<m.trailCount()){t=wildAt(o.index);if(t.id!==o.id)t=null}
  if(!t||t.ref?.down||down.get(t.id)>clock)return false
  crash(t,vx,vy,vz,critical)
  return true
 }
 function vehicleStep(b,x,y,z,dx,dy,dt){
  if(!m||dt<=0)return 1
  const visit=(test,extent)=>{
   for(const o of actors)if(!(down.get(o.id)>clock))test(o)
   for(const o of party)if(!o.ref.down&&!o.ref.journey&&!o.ref.yard)test(o)
   for(let i=0,n=m.trailCount();i<n;i++){
    const o=wildAt(i)
    if(!(Math.abs(o.x-x)>extent||Math.abs(o.y-y)>extent||down.get(o.id)>clock))test(o)
   }
  }
  function dodge(o,nx,ny){
   if(o.kind){
    const r=guard(o)
    if(!(r.avoidCar>clock)){
     r.gx=o.x+nx*6;r.gy=o.y+ny*6;r.avoidCar=clock+1.75
    }
   }else if(o.ref){
    const r=o.ref
    if(r.fright?.end>livingNow()+1)return
    r.fright={end:livingNow()+2.5,severity:2,x:r.x+nx*10,y:r.y+ny*10,dir:Math.atan2(ny,nx),kick:0}
    r.bypass=r.route=null;r.planAt=livingNow()
   }else{
    const warned=b.warned??=new Map()
    if(warned.get(o.id)>s.time)return
    if(warned.size>=256)warned.clear()
    m.startle(o.id,o.x-nx*4,o.y-ny*4,2,o.k);warned.set(o.id,s.time+1.5)
   }
  }
  function bump(o,nx,ny,d,speed){
   dodge(o,nx,ny)
   if(o.kind){
    const r=guard(o)
    walkActor(r,r.x+nx,r.y+ny,speed,dt)
   }else if(o.ref)companions.shove?.(o.ref,nx*d,ny*d)
   else m.pushWild?.(o.index,o.id,nx,ny,d,speed)
  }
  function hit(o,vx,vy,vz,critical){
   if(online()&&(!o.ref||o.ref.visitor)){
    const id=o.ref?.id??o.id,lock=b.pendingHits??=new Map()
    if(lock.get(id)>s.time)return false
    if(lock.size>=128)lock.clear()
    lock.set(id,s.time+2)
    const site=o.kind&&characters.find(id)
    liveWorld.post([10,o.kind||0,o.kind?0:id,o.type||0,o.x,o.y,o.z,o.k||1,o.a??o.facing??0,vx,vy,vz,+critical,site?.x||0,site?.y||0])
   }else crash(o,vx,vy,vz,critical,0,b===s.rover)
   return true
  }
  return trafficSweep(b,x,y,z,dx,dy,dt,visit,dodge,bump,hit)
 }
 function guard(o){
  if(!guards.has(o.id))guards.set(o.id,{...o,facing:o.facing||0,resolve:o.brave??.52})
  return guards.get(o.id)
 }
 function crash(o,vx,vy,vz,critical,age=0,by=false){
  if(o.ref?.down||down.get(o.id)>clock)return
  const life=online()?critical?35:6:critical?180:5
  if(age>=life)return
  if(critical&&!online())globalThis.marketTrip?.incident('casualty')
  if(!o.kind&&age<4)animalReport(o,critical?'injured':'knocked','vehicle',by)
  Object.assign(offFeet(o,vx,vy,vz,life-age),{stamp:s.time-age})
  if(critical)wound(bodies.at(-1),life-age)
 }
 // Nobody stands up while they are off their feet. `life` is how long that
 // takes, in seconds.
 function offFeet(o,vx,vy,vz,life){
  const visitor=o.ref?.visitor,pet=o.ref&&!visitor
  const id=visitor?o.ref.id:o.id
  const body=fall({...o,id}, {x:o.x-vx,y:o.y-vy})
  Object.assign(body,{vx,vy,vz,spin:2+vz*.5})
  if(o.ref)o.ref.down=true
  body.patient={id:o.kind?id:pet?o.ref.id:id,kind:o.kind||0,pet:!!pet,critical:false}
  rest(body,life)
  return body
 }
 function rest(b,life){
  const {id,kind,pet}=b.patient
  b.recover=clock+life
  if(pet)return
  down.set(id,b.recover)
  if(!kind)m.defeat(id,livingNow()+life)
 }
 function wound(b,life=180){
  b.patient.critical=true;rest(b,life)
  if(online())return
  if(!b.kind&&globalThis.garden)b.patient.until=garden.days+life/86400
  notify((b.kind?characters.name(b.patient.id,b.kind):species[b.type])+' injured · Bring to a table and apply a wrap')
 }
 // Every person and animal on a line of sight, for whoever can lift them from
 // afar (things.js). Lifted ones hang limp and kick, get up a moment after
 // they are back on the ground, and are hurt by a fall that would hurt anyone.
 // In a shared world each one's place belongs to everybody.
 const HARD=12 // m/s, a fall from about seven metres
 function loose(line,far){
  if(!m||online()||(s.body||0)!==(globalThis.groundId||0))return []
  const list=[],row=(o,key,k,hold)=>{
   const h=o.kind?1.8*(o.tall||1):1.22*k,r=o.kind?.4:Math.max(.12,.42*k)
   if(things.beside(line,far,o.x,o.y,o.z+h/2,h/2+r))list.push({key,name:o.kind?characters.name(o.patient?.id??o.id,o.kind):species[o.type],kg:things.mass(o.kind?'person':'animal',o.kind?o:{type:o.type,scale:k}),
    x:o.x,y:o.y,z:o.z,h,r,foot:o.z,hold})
  }
  const free=o=>!(o.ref?o.ref.down||o.ref.journey||o.ref.yard:down.get(o.id)>clock)
  const fresh=o=>()=>{const now=o.kind?actors.find(p=>p.id===o.id):o.ref?o:wildAt(o.index);return now?.id===o.id&&free(now)?hoist(offFeet(now,0,0,0,2)):null}
  for(const o of actors)if(free(o))row(o,o.id,1,fresh(o))
  for(const o of party)if(free(o))row({...o,z:o.z-.69*o.k},o.ref,o.k,fresh(o))
  for(let i=0,n=m.trailCount();i<n;i++){
   const o=wildAt(i)
   if(o.k&&free(o))row({...o,z:o.z-.69*o.k},o.id,o.k,fresh(o))
  }
  for(const b of bodies)if(b.patient)row(b,b.ref||b.patient.id,b.scale,()=>hoist(b))
  return list
 }
 function hoist(b){
  const mid=b.kind?.9*(b.tall||1):.61*b.scale
  b.lifted=true;b.spin=0;b.kick=1
  return {kind:b.kind?'person':'animal',alive:()=>!!b.patient&&bodies.includes(b),at:()=>[b.x,b.y,b.z+mid],velocity:()=>[b.vx,b.vy,b.vz],pull:()=>fallOf(b),
   push(d){
    b.vx+=d[0];b.vy+=d[1];b.vz+=d[2];b.held=s.time
    if(b.asleep){b.asleep=false;b.stamp=s.time}
   }}
 }
 function wake(patient,o,ref){
  const {kind,id,pet}=patient
  if(o.bandaged===true&&patient.critical&&!kind)bandage(id,true)
  if(!pet){down.delete(id);wounds.delete(id)}
  const x=o.x,y=o.y,z=o.z,a=o.a??o.yaw
  if(kind){
   const site=sites.find(v=>v.id===id)
   if(site)Object.assign(guard(site),{x,y,z,facing:a,mode:'',speed:0,avoidCar:0,until:0})
   return
  }
  if(pet){
   const r=ref||companions.patient?.(id)
   if(r)Object.assign(r,{down:false,x,y,a,floor:z,visualZ:z,fright:null,mode:'rest',wait:livingNow()+1.2,gx:x,gy:y,pace:0,motion:0})
   return
  }
  m.revive(id)
  // A fish that came down on land is back in its own water.
  if(lifeProfiles[o.type]?.habitatType==='aquatic'&&!(m.waterDepth?.(x,y)>.3)){if(ref)ref.down=false;return}
  if(typeof spawnLife!=='undefined'&&!online())spawnLife.returnMount({id,x,y,z,a,type:o.type,scale:o.scale,visitor:true,color:0,name:species[o.type]})
  if(ref)ref.down=false
 }
 function expire(b){
  const patient=b.patient
  if(!patient)return
  if(patient.pet)companions.losePatient?.(patient.id)
  else{
   if(b.ref&&typeof spawnLife!=='undefined')spawnLife.adopt(patient.id)
   down.set(patient.id,clock+1e9);m.revive(patient.id);m.defeat(patient.id,livingNow()+1e9)
  }
  if(!patient.pet&&!patient.kind)globalThis.wildlifeClock?.died?.({...b,id:patient.id},'Injury')
  b.fatalInjury='Vehicle injuries';b.ref=null;b.patient=null;b.kick=b.motion=0;b.died=today()
  globalThis.fieldItems?.save?.()
 }
 // A loss from unmet needs has no impact impulse or recovery timer.
 function collapse(o,cause){
  if(online()||o.ref||down.get(o.id)>clock)return
  const b=fall(o,{x:o.x+Math.sin(o.a),y:o.y-Math.cos(o.a)})
  Object.assign(b,{cause,vx:0,vy:0,vz:0,kick:0,spin:.36})
  down.set(o.id,Infinity)
  return b
 }
 function calendar(day,elapsed=0){
  if(online())return
  for(const b of [...bodies,...(globalThis.fieldItems?.patients?.()||[])])
   if(b.patient?.critical&&b.patient.until<=day)expire(b)
  const clock=globalThis.wildlifeClock
  if(!clock?.wither)return
  const loose=globalThis.fieldItems?.groundBodies?.()||[]
  const ptr=m?.remainsEaten?.()
  if(ptr){
   const bites=new Float64Array(m.memory.buffer,ptr,33)
   for(let i=0;i<bites[0];i++){
    const b=[...bodies,...loose].find(b=>b.id===bites[1+2*i]&&!b.kind&&!b.patient)
    if(b)clock.devour(b,bites[2+2*i])
   }
   bites[0]=0
  }
  // The animal stays gone. Only what was left of it goes back to the soil.
  for(let i=bodies.length-1;i>=0;i--){
   const b=bodies[i]
   if(!b.kind&&!b.patient&&!clock.wither(b,day))bodies.splice(i,1)
  }
  globalThis.fieldItems?.wither?.(day,elapsed)
 }
 function checkPatients(){
  for(let i=bodies.length-1;i>=0;i--){
   const b=bodies[i]
   if(!b.patient||b.patient.until!=null||clock<b.recover)continue
   if(!online()&&b.patient.critical&&!b.kind)expire(b)
   else{wake(b.patient,b,b.ref);bodies.splice(i,1)}
  }
 }
 // At distant longitudes a rounded chart sample can be a metre
 // from the ray. Use the same interpolated ground as walking wildlife.
 function sightGround(x,y){
  return m.walkHeight&&Math.max(Math.abs(x),Math.abs(y))>=524288?m.walkHeight(x,y):m.terrainLevel(x,y)
 }
 // Metres to the first trunk, wall or post on a line. The same answer stops a
 // round, a look and the sight's range. The ground is asked for separately.
 function solidTo(from,ray,len){
  const d=len>0&&m.solidRay?m.solidRay(...from,...ray,len):-1
  return d<0?Infinity:d
 }
 function sees(o,v,d){
  const n=Math.max(2,Math.ceil(d*1.6)),z=o.z+(o.kind?1.55:.23),h=v.z+(v.kind?1.12:0)
  const u=v.x-o.x,q=v.y-o.y,w=h-z,long=Math.hypot(u,q,w)
  if(long>1&&solidTo([o.x,o.y,z],[u/long,q/long,w/long],long-.4)<long)return false
  for(let i=1;i<n;i++){
   const f=i/n,x=mix(o.x,v.x,f),y=mix(o.y,v.y,f),a=mix(z,h,f)
   if(sightGround(x,y)>a||m.solidAt(Math.floor(x),Math.floor(y),Math.floor(a)))return false
  }
  return true
 }
 // Residents live their day around a home spot. The person keeps this
 // record while they walk about or run from trouble.
 function resident(item,x,y){
  if(!guards.has(item.id))guards.set(item.id,{...item,facing:Math.atan2(y-item.y,x-item.x),resolve:item.brave})
  return guards.get(item.id)
 }
 // A short walk, then a pause. The shared clock picks the spot, so a crew
 // sees much the same thing. Anyone who comes close gets their attention.
 function stroll(o,item,x,y,d,dt){
  const t=traitsOf(item),far=t.roam>6,near=d<7&&distance(o,item.x,item.y)<t.roam+4
  if(near||dt<=0){
   o.speed=0
   if(near){
    const gap=Math.atan2(y-o.y,x-o.x)-o.facing
    o.facing+=Math.atan2(Math.sin(gap),Math.cos(gap))*(1-Math.exp(-dt*6))
   }
   return 0
  }
  const span=far?Math.min(90,13+2*t.roam/t.walk*.5):13
  const beat=(clock+o.resolve*13)/span,turn=Math.floor(beat)
  const pick=k=>{const v=Math.sin(turn*12.9898+item.x*.731+item.y*.417+k*78.233)*43758.5453;return v-Math.floor(v)}
  if(distance(o,item.x,item.y)<=t.roam+.5&&(beat-turn>(far?.8:.55)||pick(3)<.25)){o.speed=0;return 0}
  const a=pick(1)*TAU,r=1+(t.roam-1)*(far?Math.sqrt(pick(2)):pick(2))
  return walkActor(o,item.x+r*Math.cos(a),item.y+r*Math.sin(a),t.walk,dt)
 }
 function respond(src,victim){
  const sound=!victim,reach=src.reach??(src.ship?175:106),great=reach>=60
  const alarm=!!victim?.ref&&chase()
  // A hit always reaches its victim. Hearing, bystander reactions
  // and fallen-body physics are independent options.
  if(!sound||flags.sound&&Math.abs(src.z-c[21])<190){
   const list=readAnimals().concat(party)
   if(victim&&!victim.kind&&!list.some(o=>o.id===victim.id))list.push(victim)
   for(const o of list){
    if(o.ref?.down||down.get(o.id)>clock)continue
    const direct=victim&&o.id===victim.id
    const p=victim||src,d=Math.hypot(p.x-o.x,p.y-o.y,p.z-o.z)
    // A replayed hit outside this tile may have no local height.
    if(!direct&&!Number.isFinite(d))continue
    const group=victim?.ref&&o.ref&&(o.type===victim.type||alarm&&!o.ref.visitor&&!victim.ref.visitor&&typeof companions!=='undefined'&&companions.patient?.(o.ref.id))
    if(sound?d>reach*(!great&&lifeProfiles[o.type]?.response==='bold'?.5:1)||!great&&o.ref&&!o.ref.visitor:!direct&&!(group&&alarm)&&(!flags.fear||d>36||!sees(o,p,d)))continue
    const severity=direct?3:sound?1:2
    const origin=!direct&&victim&&!group?victim:src
    if(o.ref){
     const r=o.ref
     if(r.fright?.end>livingNow()&&r.fright.severity>severity)continue
     // Solo land visitors already have a live wildlife brain. Keep
     // recoil, escape, avoidance and recovery on that same position.
     if(r.wildAgent&&!r.fright&&!chase()&&
        (sound&&great&&m.gunAlarm?m.gunAlarm(r.id,origin.x,origin.y,o.type,o.k):m.startle(r.id,origin.x,origin.y,severity,o.k)))continue
     const dir=Math.atan2(o.y-origin.y,o.x-origin.x)+.97*((r.temper??.5)-.5)
     const rush=group&&alarm
     const range=rush?44+12*(r.temper??.5):severity===1?16:27
     if(rush){r.mode='flee';r.shakenUntil=livingNow()+14+(r.temper??.5)*9}
     r.fright={severity,rush,end:livingNow()+(rush?7.8:sound?2.75:4.8),x:o.x+range*Math.cos(dir),y:o.y+range*Math.sin(dir),dir,kick:direct?.21:0}
     r.bypass=r.route=null;r.planAt=livingNow()
     if(!r.visitor||chase())scared.add(r)
    }else if(sound&&great&&m.gunAlarm)m.gunAlarm(o.id,origin.x,origin.y,o.type,o.k||1)
    else m.startle(o.id,origin.x,origin.y,severity,o.k||1)
   }
  }
  // Everyone reacts to a blow, to one of them or close by. The trial adds
  // aiming and watching from farther off. Someone who fights stands their
  // ground until a blow leaves them below their nerve.
  for(let o of actors){
   const t=traitsOf(o),struck=o===victim||victim?.id===o.id
   if(!flags.people)o=resident(o,src.x,src.y)
   if(t.fight&&!flags.people){
    if(struck)o.angry=clock+20
    if((wounds.get(o.id)?.hp??t.health)>t.health*t.nerve)continue
   }
   const p=victim||src,d=distance(o,p.x,p.y)
   if(struck)alertActor(o,src,4)
   else if(!flags.people&&!victim?.kind&&(sound?!flags.sound:d>14))continue
   else if(sound?great&&Math.hypot(d,o.z-p.z)<.83*reach:d<34&&sees(o,p,d))alertActor(o,src,sound?2:3)
  }
 }
 // An animal ran into a resident. They run, and a few blows put them down
 // for a moment. Nothing about it is kept.
 const mauls=new Map()
 function mauled(x,y,a){
  let o,best=2.2
  for(const p of actors){const d=distance(p,x,y);if(d<best&&!(down.get(p.id)>clock)){best=d;o=p}}
  if(!o)return
  const src={x:x-3*Math.cos(a),y:y-3*Math.sin(a),z:c[21]}
  alertActor(resident(o,src.x,src.y),src,4)
  const hits=(mauls.get(o.id)||0)+1
  mauls.set(o.id,hits%3)
  if(hits>=3)down.set(o.id,clock+12)
 }
 // A place in the herd is filled again: the newcomer has no wounds.
 function reborn(id){down.delete(id);wounds.delete(id);m?.revive(id);m?.injury?.(id,1)}
 // Something ran into a resident. They step aside, and a hard knock scares them.
 function nudge(id,nx,ny,d,speed){
  const o=actors.find(o=>o.id===id)
  if(!o||down.get(id)>clock||online())return 0
  const r=resident(o,o.x-nx,o.y-ny),x=r.x,y=r.y
  if(speed>.7)alertActor(r,{x:o.x-2*nx,y:o.y-2*ny,z:o.z},2)
  walkActor(r,r.x+nx,r.y+ny,Math.max(.4,speed),Math.min(.25,d/Math.max(.4,speed)))
  return Math.max(0,(r.x-x)*nx+(r.y-y)*ny)
 }
 function reportShot(x,y,z,ship){
  const src={x,y,z,ship}
  respond(src)
  if(online()&&(flags.sound||flags.people))liveWorld.post([8,x,y,z,+ship])
 }
 // One sense of hearing. Any loud thing says where it is and how many metres
 // off it is heard. Everything with ears nearby answers in its own way: wild
 // animals leave, bold ones only when it is close, pets are used to work, and
 // people mind only what sounds like danger.
 let heard=-9,loudest=0
 function noise([x,y,z],reach){
  if(!m||online()||!flags.sound||s.time>=heard&&s.time-heard<.4&&reach<=loudest)return
  heard=s.time;loudest=reach
  globalThis.routines?.hear(x,y,reach)
  respond({x,y,z,reach})
 }
 function alertActor(o,src,rank,direct=false){
  if(o.until>clock&&o.rank>=rank)return
  const brave=o.resolve,armed=traitsOf(o).fight?.when==='near'
  const yieldNow=rank===1&&direct&&brave<.62
  const signal=rank===1&&!direct&&brave>.63
  const cautious=rank===2&&armed&&distance(o,src.x,src.y)>27
  o.rank=rank;o.until=clock+(rank===1?1.8:3.8+brave*1.6)
  o.mode=yieldNow?'Hands up':signal?'Warning':cautious?'Investigating':rank===1&&armed?'Guarding':'Retreating'
  o.gx=o.x;o.gy=o.y;o.source=src
  if(yieldNow)return
  const a=Math.atan2(o.y-src.y,o.x-src.x)
  if(signal||cautious){o.gx-=Math.cos(a)*2.6;o.gy-=Math.sin(a)*2.6;return}
  let best=-1
  for(let j=0;j<9;j++){
   const b=a+(j%2?1:-1)*Math.ceil(j*.5)*.38+.2*(brave-.5)
   let z=o.z
   for(let k=1;k<=26;k++){
    const x=o.x+Math.cos(b)*k*.48,y=o.y+Math.sin(b)*k*.48,h=m.footing(x,y,z+.61)
    if(Math.abs(h-z)>.59||m.ceiling(x,y,h)<h+1.87||m.solidHit(x,y,h,.31,0))break
    z=h
    if(k>2&&k%4)continue
    const hidden=k>5&&!sees({x,y,z,kind:o.kind},src,Math.min(38,distance(src,x,y)))
    const score=k*.42*Math.cos(b-a)+(hidden?16:0)
    if(score>best){best=score;o.gx=x;o.gy=y;o.mode=hidden?'Taking cover':'Retreating'}
   }
  }
 }
 // Integrate positions in world metres. A fast turn costs speed, and
 // stride phase follows actual displacement even on a blocked route.
 function walkActor(o,gx,gy,pace,dt,stop=0){
  pace*=mobility(o,wounds.get(o.id)?.condition)
  let travel=0
  const gap=a=>Math.atan2(Math.sin(a),Math.cos(a))
  // Rocks carry people like the ground does, unless this one was put down
  // around somebody: then the way out is open.
  const ledge=(a,b)=>{const z=m.footing(a,b,o.z+.53);return Math.max(z,m.rockTread?.(a,b,z)??z)}
  const stuck=ledge(o.x,o.y)>o.z+.54,tread=(a,b)=>stuck?m.footing(a,b,o.z+.53):ledge(a,b)
  const clearStep=(a,b)=>{
   const z=tread(a,b)
   return Math.abs(z-o.z)<.54&&m.ceiling(a,b,z)>z+1.82&&!m.solidStep?.(o.x,o.y,a,b,z,.25)?z:null
  }
  for(let left=dt;left>1e-6;){
   const h=Math.min(left,1/40);left-=h
   const d=distance(o,gx,gy)-stop
   if(d<=.035){o.speed=0;break}
   const goal=Math.atan2(gy-o.y,gx-o.x)
   const room=Math.min(d,.36+.12*(o.speed||0))
   let direction
   for(const j of [0,1,-1,2,-2,3,-3,4,-4]){
    const a=goal+(o.avoid||1)*j*.42
    if(clearStep(o.x+room*Math.cos(a),o.y+room*Math.sin(a))==null)continue
    direction=a
    if(j<0)o.avoid=-(o.avoid||1)
    break
   }
   if(direction==null){o.speed=0;break}
   o.facing??=direction
   const turn=gap(direction-o.facing)
   o.facing+=Math.max(-6*h,Math.min(6*h,turn))
   // A high step takes its time, up or down.
   const rise=Math.abs(tread(o.x+.42*Math.cos(direction),o.y+.42*Math.sin(direction))-o.z)
   const over=rise>.14&&rise<.54?Math.max(.9,.5/rise)*(pace>3?1.6:1):pace
   const target=Math.min(pace,over,Math.sqrt(10*d))*Math.max(.14,Math.cos(turn))
   o.speed=(o.speed||0)+Math.max(-7*h,Math.min(5.6*h,target-(o.speed||0)))
   const step=Math.min(d,h*o.speed)
   const x=o.x+step*Math.cos(direction),y=o.y+step*Math.sin(direction),z=clearStep(x,y)
   if(z==null){o.speed=0;break}
   // The hips rise over the step while the leg straightens.
   o.sunk=((o.sunk||0)+z-o.z)*Math.exp(-9*h)
   o.x=x;o.y=y;o.z=z;travel+=step
  }
  if(!travel&&o.sunk)o.sunk*=Math.exp(-9*dt)
  o.phase=((o.phase||0)+travel*4.25)%TAU
  return dt?Math.min(1,travel/(dt*2.45)):0
 }
 // Residents wave once when someone walks up, and again after a real absence.
 const met=new Map()
 function greet(item,index,d,dt){
  const {chatty}=traitsOf(item)
  if(d>22-10*chatty)met.delete(item.id)
  else if(d<4+5*chatty&&!met.has(item.id))met.set(item.id,clock+.6)
  const since=clock-met.get(item.id),wave=chatty>0&&since>0&&since<1.8+1.4*chatty
  for(let i=0;i<3;i++){const j=index*3+i;gestures[j]+=(+(wave&&i===1)-gestures[j])*(1-Math.exp(-dt*7))}
 }
 // What a person notices. True while something alarms them.
 function notice(o,x,y,dt){
  const t=traitsOf(o),d=distance(o,x,y),src={x,y,z:c[21]+1.72+(s.jump||0)-(s.crouch||0)}
  if(flags.people&&state.hand===4&&enabled()&&!panel&&d<32&&d>.35){
   const v=[o.x-x,o.y-y,o.z+1.18-src.z],ray=[c[13],c[14],c[15]],along=dot(v,ray)
   const aimed=along>0&&length3(add(v,ray,-along))<.76+d*.018&&sees(o,src,d)
   o.aim=aimed?(o.aim||0)+dt:0
   if(o.aim>.19){
    alertActor(o,src,1,true)
    if(o.rank===1)o.until=clock+1.8
    if(o.aim>.39&&o.aim-dt<=.39)for(const peer of guards.values()){
     const d=distance(o,peer.x,peer.y)
     if(peer!==o&&d<26&&sees(peer,o,d)&&sees(peer,src,distance(peer,x,y)))alertActor(peer,src,1)
    }
   }
  }else o.aim=0
  if(flags.people&&!(o.until>clock)){
   const b=noticeBody(o,clock)
   if(b){
    const d=Math.max(1.6,distance(o,b.x,b.y))
    o.gx=b.x+(o.x-b.x)*1.6/d;o.gy=b.y+(o.y-b.y)*1.6/d
    o.mode='Checking';o.until=clock+Math.min(9,d/1.5+2);o.rank=0
    o.watchX=b.x;o.watchY=b.y
   }
  }
  const active=o.until>clock
  if(!active){o.mode='';o.rank=0}
  return active
 }
 // What they do about it: hide, back off, raise the hands or have a look.
 function react(o,x,y,dt,index){
  const t=traitsOf(o),d=distance(o,x,y),src={x,y,z:c[21]+1.72+(s.jump||0)-(s.crouch||0)}
  const retreat=(o.mode==='Retreating'||o.mode==='Taking cover')
  if(retreat&&d<3.5&&clock>=(o.planAt||0)&&
     (distance(o,o.gx,o.gy)<1.3||(o.gx-o.x)*(o.x-x)+(o.gy-o.y)*(o.y-y)<0||!o.speed)){
   const rank=o.rank
   o.until=0;alertActor(o,src,rank,true);o.planAt=clock+.45
  }
  const moving=walkActor(o,o.gx,o.gy,retreat?t.run+.34*o.resolve:Math.min(1.6,t.run),dt)
  if(!moving){
   const angle=(o.mode==='Checking'?Math.atan2(o.watchY-o.y,o.watchX-o.x):Math.atan2(y-o.y,x-o.x))-o.facing
   o.facing+=Math.atan2(Math.sin(angle),Math.cos(angle))*(1-Math.exp(-dt*6))
  }
  const pose=[o.mode==='Hands up',o.mode==='Warning',!moving&&o.rank>=2]
  for(let i=0;i<3;i++){const j=index*3+i;gestures[j]+=(+pose[i]-gestures[j])*(1-Math.exp(-dt*9))}
  return moving
 }
 // Flames within reach send anyone to open ground. Cover is no help here,
 // and running from one flame must not lead through the next, so every
 // direction is judged by the closest it comes to any of them.
 function fleeFire(o){
  if(clock<(o.fireCheck||0)||!globalThis.wildfire?.active)return
  o.fireCheck=clock+.4
  const flames=[]
  for(const f of wildfire.fires){
   if(Math.hypot(f.x-o.x,f.y-o.y)>f.span+f.size+22)continue
   for(const v of f.live)if(Math.hypot(v.x-o.x,v.y-o.y)<22)flames.push(v)
  }
  const room=(x,y)=>flames.reduce((d,v)=>Math.min(d,Math.hypot(v.x-x,v.y-y)),22)
  const now=room(o.x,o.y)
  if(now>=10||o.rank>3&&o.until>clock)return
  let best=now
  o.mode='Retreating';o.rank=3;o.until=clock+1.2;o.gx=o.x;o.gy=o.y
  for(let j=0;j<16;j++){
   const u=Math.cos(j*Math.PI/8)*.48,v=Math.sin(j*Math.PI/8)*.48
   let z=o.z,tight=now
   for(let k=1;k<=24;k++){
    const x=o.x+u*k,y=o.y+v*k,h=m.footing(x,y,z+.61)
    if(Math.abs(h-z)>.59||m.ceiling(x,y,h)<h+1.87||m.solidHit(x,y,h,.31,0))break
    z=h
    if(k%3)continue
    const d=room(x,y);tight=Math.min(tight,d)
    if(d-3*(now-tight)>best){best=d-3*(now-tight);o.gx=x;o.gy=y}
   }
  }
 }
 // In cold or heat people shorten the walk and take breaks.
 function weatherBreak(o){
  const {temperature:t}=globalThis.worldClimate?.at(o.x,o.y,o.z)||{}
  if(!(t<10||t>24)||(clock+o.resolve*12)%16>=6)return false
  o.mode=t<10?'Warming up':'Cooling off'
  return true
 }
 // Close in on the nearest explorer and strike. Sight is measured from the
 // home, so nobody is hunted across the map.
 function duel(o,item,x,y,d,dt,on){
  const f=traitsOf(o).fight
  if(!f||!(f.when==='near'||o.angry>clock)||(wounds.get(o.id)?.hp??Infinity)<=traitsOf(o).health*traitsOf(o).nerve)return null
  const sight=f.sight*(o.angry>clock?2.5:1)
  let u=x,v=y,near=on?d:Infinity,self=true
  if(joined)for(const peer of peers.values()){
   if(peer.a[0]!==0||peer.a[5]!==2)continue
   const [a,b]=alpine.local({lat:peer.a[1],lon:peer.a[2]}),r=distance(item,a,b)
   if(r<near){near=r;u=a;v=b;self=false}
  }
  if(near>=sight)return null
  if(Math.hypot(u-o.x,v-o.y)>f.reach)return walkActor(o,u,v,f.speed,dt,f.reach-.06)
  const turn=Math.atan2(v-o.y,u-o.x)-o.facing
  o.facing+=Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-dt*6))
  if(self&&clock-lastWound>f.every&&clear(o,x,y)){
   const power=.55+.45*things.able('person',wounds.get(o.id)?.condition).work
   if(playerHit(f.damage*power,Math.floor(clock*3)%6,item.name))down.set(o.id,clock+35)
  }
  return 0
 }
 // Someone asked along keeps a step behind. Solo only: in a room each
 // explorer would lead a different copy.
 function tagAlong(o,x,y,dt){
  if(!o.follows)return null
  const d=distance(o,x,y)
  if(online()||d>90){o.follows=false;notify(o.name+' turned back');return null}
  o.mode='With you'
  if(globalThis.elbowRoom?.waits(o,d-2.1)){o.speed=0;return 0}
  return walkActor(o,x,y,d>6?Math.max(traitsOf(o).run,5.2):Math.max(traitsOf(o).walk,2.4),dt,2.1)
 }
 // Somebody or a game asked for this, see urges.js. How much it matters
 // decides whether it comes before what the person wants.
 function obey(o,item,told,dt){
  const at=urges.place(told,{x:o.x,y:o.y,home:{x:item.x,y:item.y}})
  if(!at)return null
  o.mode=told.to.stay?'Waiting':told.to.go==='home'?'Going home':'On an errand'
  if(told.to.stay||distance(o,at.x,at.y)<1.2){o.speed=0;return 0}
  return walkActor(o,at.x,at.y,Math.max(1.5,traitsOf(o).walk*1.2),dt,1)
 }
 // One person's next step, by the one decision model (decide.js). Each line is
 // something a person may want: a drive, how much it presses, and the rule that
 // does it. A rule returns how far the stride goes, or null when there is
 // nothing to do, and then the next strongest has the turn.
 const alarm=[.35,.75,.85,.93,.98]
 function live(o,item,x,y,dt,index,on){
  const t=traitsOf(o),d=distance(o,x,y)
  const dodging=o.avoidCar>clock;if(!dodging)delete o.avoidCar
  if(t.fire&&!dodging)fleeFire(o)
  const alarmed=!dodging&&(flags.people||o.until>clock)&&notice(o,x,y,dt)
  const told=globalThis.urges?.top(o.id),mode=o.mode
  if(!alarmed&&!dodging)greet(item,index,d,dt)
  const seed=o.seed??=Math.floor(o.resolve*1e6)
  // Most people have nothing to weigh up: they get on with their day.
  const plain=()=>{o.mode='';return item.routine!=null?routines.follow(o,item,dt,walkActor):stroll(o,item,x,y,d,dt)}
  if(!dodging&&!alarmed&&!told&&!t.fight&&!o.follows&&!(t.weather&&item.routine==null&&d>=7)){o.doing=o.wants=undefined;return plain()}
  return decide.pick(o,[
   dodging&&{name:'Get out of the way',drive:'safety',need:1,seed,act(){o.mode='Dodging';return walkActor(o,o.gx,o.gy,4.5,dt)}},
   alarmed&&{name:mode==='Checking'||o.mode==='Checking'?'See what happened':'Stay safe',drive:'safety',need:alarm[o.rank]??1,seed,act:()=>react(o,x,y,dt,index)},
   told&&{name:urges.wants(o.id)[0]?.name,weight:told.rank,act:()=>obey(o,item,told,dt)},
   t.fight&&{name:'Fight',drive:'defend',need:o.angry>clock?.8:.7,seed,act(){const step=duel(o,item,x,y,d,dt,on);if(step!=null)o.mode='';return step}},
   o.follows&&{name:'Follow you',drive:'company',need:.45,seed,act:()=>tagAlong(o,x,y,dt)},
   t.weather&&item.routine==null&&d>=7&&{name:'Get comfortable',drive:'shelter',need:.35,seed,act:()=>weatherBreak(o)?(o.speed=0):null},
   {name:item.routine!=null?'Get on with the day':'Walk around',weight:.2,act:plain}])
 }
 // Visitors share the companion renderer, but have no owner. Bonded
 // animals remain protected unless the solo pet-chase trial is on.
 function canHit(r){
  return !r.down&&!online()&&(flags.risk||r.visitor&&!flags.tag)
 }
 function combatants(){
  const list=actors.concat(readAnimals()).filter(o=>!(down.get(o.id)>clock))
  for(const o of party)if(canHit(o.ref))list.push(o)
  return list
 }
 function captureAllowed(id,x,y){
  if(!flags.tag||online())return true
  if(marked===id&&distance({x,y},...alpine.local(s))<=6){marked=null;return true}
  notify('Mark with Longshot, then L + click within 6 m');return false
 }
 // Who lives in the village: the masked trolls, or people for who picked them.
 const folkKey='nmc.villageTrolls'
 let trolls=true
 try{trolls=localStorage.getItem(folkKey)!=='0'}catch{}
 function showFolk(){
  m?.villageTrolls?.(+trolls);characters.redress()
  const b=$('villageFolk')
  if(b)b.value=trolls?'trolls':'people'
 }
 if($('villageFolk'))$('villageFolk').onchange=()=>{
  trolls=$('villageFolk').value!=='people';showFolk()
  try{localStorage.setItem(folkKey,trolls?'1':'0')}catch{}
 }
 let bound=false
 function attach(mesh,config){
  globalThis.gear?.attach(mesh,config)
  if(!bound&&typeof fieldcraft!=='undefined'){fieldcraft.axeButton?.(use,action,press);bound=true}
  dims=new Float32Array(mesh.memory.buffer,mesh.trailSizes(),4096)
  wildOffset=mesh.trailOffsets?new Float32Array(mesh.memory.buffer,mesh.trailOffsets(),4096):new Float32Array(4096)
  phases=mesh.trailPhases?new Float32Array(mesh.memory.buffer,mesh.trailPhases(),64):null
  gestures=new Float32Array(mesh.memory.buffer,mesh.trailGestures(),192)
  m=mesh;c=config;characters.attach(mesh);wears=mesh.castWears&&new Int32Array(mesh.memory.buffer,mesh.castWears(),64);showFolk();syncWraps();syncCuts();actorKeys=m.actorKeys&&new Uint32Array(m.memory.buffer,m.actorKeys(),64);scene=new Float32Array(m.memory.buffer,m.trailObjects(),512)
  key=null;stations=null;waterCache=null;field=new Float32Array(m.memory.buffer,m.fieldPoint(),3)
  wild=new DataView(m.memory.buffer,m.trailTargets(),2048*20)
 }
 const spadeModes=['Dig','Fill','Level','Dev','Cavern']
 let compare=true
 const inspecting=()=>enabled()&&state.hand===6&&spadeModes[spade]==='Dev'
 const beamModes=['Clear','Dig','Drill','Trench','Fill']
 let ignite=false,sling=false,beamMode=0
 let spade=state.shovel===3&&state.inspect?3:[0,1,2].includes(state.shovel)?state.shovel:0,stroke=null,readAt=-1
 const aerial=()=>enabled()&&state.hand===6&&spade<3&&forge.aerial?.()
 if(state.hand===6&&spade<2){state.hand=8;beamMode=beamModes.indexOf(spade?'Fill':'Dig')}
 const shaping=()=>state.hand===8&&beamMode!==0
 const erasing=()=>state.hand===8&&beamMode===0
 let holding=null,lastWide=false,lastBeamMode=-1,lastPad=false,beam=null
 function stopBeam(source,released=true){
  globalThis.fishing?.release(source,released&&!paused&&!panel)
  globalThis.lodestone?.release(source)
  // A cancelled trigger (disconnect, blur or menu) is never a tap.
  if(source&&released&&holding?.source===source&&holding.hand===1&&holding.armed&&!paused&&!panel){
   holding.released??=hands
   return
  }
  if(!source||beam?.source===source){beam=null;forge.drillEnd?.()}
  if(!source||holding?.source===source)holding=null
 }
 function fireBeam(source){
  if(state.hand!==8||!enabled()||paused||panel)return false
  if(globalThis.fieldItems?.primary?.())return true
  if(fieldcraft.seated)return fieldcraft.beamKey('Enter')
  beam={source,owner:s,at:s.time}
  if(fieldcraft.removeTarget(false,true)==='joint')stopBeam()
  return true
 }
 function toolHint(text,status=false){
  const row=$('toolHint')
  if(row.dataset&&row.dataset.status!==String(status))row.dataset.status=String(status)
  if(row.textContent!==text)row.textContent=text
 }
 const sizing=$('shovelSize')
 $('gradeMode').onclick=()=>beamModes[beamMode]==='Trench'?forge.trench.choose():forge.grade.choose()
 $('dryBank').onclick=()=>{forge.grade.choose(4);notify('Tap the river, then paint the bank')}
 $('brushRange').oninput=e=>{
  const current=forge.sizes(sizeKind()).indexOf(forge.sizeOf(sizeKind()))
  const diff=Number(e.target.value)-current
  for(let j=0;j<Math.abs(diff);j++)resizeShovel(Math.sign(diff))
 }
 // One radius for every tool. This names whose limits apply.
 const sizeKind=()=>erasing()?'clear':shaping()?beamModes[beamMode].toLowerCase():'brush'
 function showSize(){
  const kind=sizeKind(),erase=kind==='clear',radius=forge.sizeOf(kind),scale=forge.sizes(kind)
  const ctl=typeof pad!=='undefined'&&pad.using
  $('shovelDown').textContent=ctl?'↓':'['
  $('shovelUp').textContent=ctl?'↑':']'
  $('radiusKey').textContent=(ctl?'D-pad · ':'')+'Radius'
  $('brushRange').max=scale.length-1
  $('brushRange').value=scale.indexOf(radius)
  $('brushRange').setAttribute?.('aria-valuetext',erase&&!radius?'One object':radius+' metres')
  $('shovelRadius').textContent=erase&&!radius?'One':radius+' m'
  $('shovelLess').disabled=radius===scale[0]
  $('shovelMore').disabled=radius===scale.at(-1)
 }
 function resizeShovel(dir){
  if(paused||panel||!enabled())return false
  if(erasing())fieldcraft.sizeEraser(dir)
  else if(shaping()||aerial()||state.hand===6&&spade===2)forge.resize(dir,sizeKind())
  else return false
  showSize()
  return true
 }
 $('shovelLess').onclick=()=>resizeShovel(-1)
 $('shovelMore').onclick=()=>resizeShovel(1)
 function shovelHint(line=''){
  const wide=aerial(),controller=typeof pad!=='undefined'&&pad.using
  if(inspecting()){
   const keys=controller?pad.legend('RT compare · LT mode'):'Click to compare · 9 mode'
   const hint=$('toolHint')
   const title='Dev · '+(compare?'Edits on':'Edits hidden')+' · '+keys
   hint.textContent=title
   if(compare){
    const legend=document.createElement('span')
    legend.className='editLegend'
    legend.innerHTML='<b>Grid · original</b><b>Fill</b><b>Dig</b><b>Level</b><b>Build</b><b>Remove</b>'
    hint.append(legend)
   }
   return
  }
  const action=wide?(controller?pad.legend('Hold RT · LT mode'):'Hold click · 9 mode'):
   controller?pad.legend('RT use · LT mode'):s.wings?'Click · 9 mode':'X use · 9 mode'
  const hint='Laser brush · '+spadeModes[spade]+' · '+action
  toolHint(line?line+'\n'+hint:hint,!!line)
  if(wide)showSize()
 }
 function checkDam(x,y,wide){
  if(clock<readAt&&readAt-clock<.25)return
  readAt=clock+.2
  if(wide){
   const hit=forge.airPoint?.()?.hit
   if(!hit)return shovelHint()
   x=hit[0];y=hit[1]
  }
  const i=Math.round(x),j=Math.round(y)
  const status=m.riverStatus?.(i,j)
  if(!status)return shovelHint()
  if(status===1){
   if(!m.riverGap?.(i,j,2))return shovelHint('River open · Check for gaps')
   const dx=m.riverGap(i,j,0)-i,dy=m.riverGap(i,j,1)-j
   const side=['N','NE','E','SE','S','SW','W','NW'][Math.round(Math.atan2(dx,dy)*4/Math.PI)&7]
   return shovelHint('Water gets through · Fill '+Math.round(Math.hypot(dx,dy))+' m '+side)
  }
  if(status===5)return shovelHint('Flow diverted')
  const rise=m.riverGauge(i,j),sill=m.lakeCrest?.(i,j)||0,front=m.riverExtent?.(i,j)||0
  const path=front>=1000?(front/1000).toFixed(1)+' km':Math.floor(front)+' m'
  const room=Math.max(0,sill-rise)
  const dx=(m.riverLip?.(i,j,0)??i)-i,dy=(m.riverLip?.(i,j,1)??j)-j
  const metres=Math.round(Math.hypot(dx,dy))
  const bearing=['N','NE','E','SE','S','SW','W','NW'][Math.round(Math.atan2(dx,dy)*4/Math.PI)&7]
  const low=metres<2?'here':metres+' m '+bearing
  const label=status===4?'Overflow · Raise '+low:status===3?'Holding · '+room.toFixed(2)+' m to spill · '+low:'Dam holding'
  shovelHint(label+'\nLake +'+rise.toFixed(2)+' m'+(front>2?'  ·  Downstream ↓ '+path:''))
 }
 const viewfinder=()=>globalThis.pocketPhone?.mode!=='photos'
 // Read the same state that consumes the trigger, even if the optional
 // control guide is off. Only touch the DOM when the readout changes.
 let lastBadge=''
 const graded=(tool,name)=>globalThis.toolCare?.state(tool)?toolCare.title(tool):name
 function toolBadge(){
  const badge=$('toolBadge')
  const hide=()=>{if(!badge.hidden)badge.hidden=true}
  const show=(i,name,mode='',detail='')=>{
   const key=[i,name,mode,detail].join('|')
   if(badge.hidden)badge.hidden=false
   if(key===lastBadge)return
   lastBadge=key
   badge.dataset.mode=mode
   $('activeName').textContent=name
   $('activeMode').textContent=mode
   $('activeDetail').textContent=detail
   const icon=$('tool'+i)?.querySelector('svg')?.cloneNode?.(true)
   const art=$('activeIcon')
   art.replaceChildren()
   if(icon)art.append(icon)
  }
  if(paused||panel||s.trip||s.exitHop||globalThis.godMode?.active)return hide()
  if(!s.walk){
   if(globalThis.fieldPhone?.active)return show(14,'Diagnostics','Scan')
   if(globalThis.eventViewer?.active)return show(20,'Event viewer')
   return hide()
  }
  if(!enabled()||fieldcraft.seated)return hide()
  if(fieldcraft.hauling)return show(0,'Carry','Tree')
  if(fieldcraft.placing)return show(0,'Build',fieldcraft.adjusting?'Adjust':'Place',fieldcraft.toolMode)
  if(globalThis.fieldStation?.tool)return show(8,'Workshop',fieldStation.tool)
  if(globalThis.garden?.walking)return garden.sowing?show(13,'Seeds',garden.seedName):show(12,'Hoe','Till')
  const i=state.hand
  if(i===8){
   const mode=beamModes[beamMode]
   if((mode==='Dig'||mode==='Drill')&&fieldcraft.rockWidth)return show(8,'Laser',mode,'Rock · Width '+fieldcraft.rockWidth+' m')
   const size=beamMode||fieldcraft.eraseRadius?'Radius '+forge.sizeOf(sizeKind())+' m'+(mode==='Trench'?'  ·  '+forge.trench.label:''):'One at a time'
   return show(8,'Laser',mode,size)
  }
  if(i===6)return show(8,'Brush',spadeModes[spade],spade===2?forge.grade.label+'  ·  R '+forge.sizeOf('brush')+' m':spade===3?(compare?'Compare':'Current'):'')
  if(i===0)return saw?show(15,'Saw',fieldcraft.toolMode):show(0,graded('axe','Axe'),fieldcraft.toolMode,globalThis.toolCare?.state('axe'))
  if(i===1&&long)return show(17,'Longsword','Two hands',globalThis.toolCare?.state('longsword'))
  if(i===2)return show(i,'Water tin',state.full?'Pour':'Fill',state.full?'12 L':'Empty')
  if(i===3||i===7)return show(3,'Torch',i===7?sling?'Sling':'Place':ignite?'Ignite':fieldcraft.lit?'Lit':'Off')
  if(i===4)return show(i,'Rifle',s.scoped?'Scope':'')
  if(i===9)return show(i,'Wings',s.gliding?'Glide':s.wings?'Fly':'Ready')
  if(i===10)return show(i,'Bind',fieldcraft.toolMode)
  if(i===11)return show(i,'Spawn egg',species[eggType])
  if(i===14)return show(i,'Diagnostics','Scan')
  if(i===20)return show(i,'Event viewer')
  if(i===18)return show(i,'Lodestone',lodestone.holding?'Holding':'Gravity beam',lodestone.holding?lodestone.held.name:'')
  if(i===19)return show(i,'Fishing rod',(globalThis.fishing?.verb()||'Cast'))
  if(i===16)return show(i,'Phone',viewfinder()?'Camera':'Photos',viewfinder()?(globalThis.pocketPhone?.zoom||1)+'×':'')
  if(gear[i])return i===5||i===1?show(i,graded(i===5?'pick':'sword',gear[i]),'',globalThis.toolCare?.state(i===5?'pick':'sword')):show(i,gear[i])
  hide()
 }
 function equippedSlot(){
  return globalThis.garden?.walking?(garden.sowing?13:12):saw&&state.hand===0?15:long&&state.hand===1?17:slot(state.hand)
 }
 // The left guide and tool logic read the same equipped state. Each row
 // is an action followed by its controller and keyboard bindings.
 const titled=(tool,name)=>{
  const worn=globalThis.toolCare?.state(tool)
  return worn?(tool==='longsword'?name:toolCare.title(tool))+' · '+worn:name
 }
 function guide(){
  if(!enabled()||fieldcraft.seated)return
  const use=s.wings||s.swim?'Click':'Click / X'
  if(globalThis.garden?.walking){
   const packet=garden.sowing
   return [packet?garden.packet.name+' seeds':'Hoe',
    packet?'Plant / tend':'Till / tend','RT','Click','Seed dial','LT + R','`',
    'Select','LT + A','Enter','Check','R3','Shift + I','Back',s.wings?'LT + B':'B','Esc']
  }
  if(state.hand===0){
   // Keep the core shortcuts anchored while scanning. The live timber
   // buttons already carry their own nudge, stack and scope bindings.
   const rows=saw&&!fieldcraft.placing?
    ['Saw','Saw through','Hold RT','Hold click','Cut type','R3','`','Angle / size','← →','[ / ]']:
    [titled('axe','Axe'),'Chop / cut','RT',use]
   rows.push('Lift','Y','F')
   if(!saw)rows.push('Bind / Build','← / →','B / Z')
   return rows
  }
  if(state.hand===1)return [titled(long?'longsword':'sword',long?'Longsword':'Sword'),'Strike','RT',use,'Heavy sweep','Hold RT','Hold click']
  if(state.hand===2)return ['Water tin · '+(state.full?'12 L':'Empty'),state.full?'Pour':'Fill at water','RT',use]
  if(state.hand===3||state.hand===7)return ['Torch',state.hand===7?sling?'Sling · aim high':'Place':ignite?'Ignite':'Toggle light','RT',use,'Change mode','LT','4']
  if(state.hand===4)return ['Rifle','Aim','Hold LT','RMB / C','Fire','RT','Click','Zoom while aiming','↑ / ↓','Wheel / + −','Check / locate','R3','Shift + I']
  if(state.hand===5)return [titled('pick','Pickaxe'),'Mine','Hold RT','Hold click']
  if(state.hand===6||state.hand===8){
   const beam=state.hand===8,mode=beam?beamModes[beamMode]:spadeModes[spade]
   const rows=[(beam?'Laser':'Brush')+' · '+mode,inspecting()?'Compare':mode==='Level'&&forge.grade.picking?'Sample':mode,mode==='Drill'?'Hold RT':'RT',mode==='Drill'?'Hold click':'Click','Change mode','LT','9']
   if(!$('shovelSize').hidden)rows.push('Brush size','↓ / ↑','[ / ]')
   if(mode==='Trench')rows.push(forge.trench.label,'→','L')
   if(mode==='Level')rows.push('Reference','→','L')
   if(beam)rows.push('Undo','X','Backspace')
   return rows
  }
  if(state.hand===9)return ['Wings',s.wings?'Land':'Fly','RT','0','Rise / dive','A / B','Space / C']
  if(state.hand===10){
   const pair=['Pair','Bind all'].includes(fieldcraft.toolMode)
   return ['Bind','Select','RT','Click','Join','A','Enter','Mode','↓','G',pair?'Bind all':'Snap ends','↑','V','Undo','X','Backspace','Finish','B','Esc']
  }
  if(state.hand===18)return lodestone.holding?
   ['Lodestone · '+lodestone.held.name,'Let go','Release RT',lodestone.gripped?'Release '+use:use,'Hurl','LT','Right-click','Nearer / farther','↓ / ↑','[ / ] or wheel']:
   ['Lodestone','Grab and carry','Hold RT','Hold '+use]
  if(state.hand===14)return ['Diagnostics','Scan','Aim','Aim','Put away','RT','Shift + P']
  if(state.hand===20)return ['Event viewer','Next event','RT',use,'Put away','Hold LB, then B','Shift + O']
  if(state.hand===16)return viewfinder()?
   ['Phone','Take photo','RT','Click / X','Photos','LT',globalThis.canSink?.()?'Right-click':'C','Zoom','← / →','[ / ]','Put away',s.wings||s.swim?'LB / RB':'B',globalThis.canSink?.()?'Esc':'Shift + C']:
   ['Phone · Photos','Browse','← / →','[ / ]','Camera','LT',globalThis.canSink?.()?'Right-click':'C','Delete','X','Backspace','Save to computer','R3','Enter']
  if(state.hand===19)return ['Fishing rod','Cast','Hold RT','Hold click','Hook a bite','RT','Click','Reel','Hold RT','Hold click']
  if(state.hand===11)return [species[eggType]+' egg','Hatch','RT',use,'Choose egg','LT','Tab']
 }
 function refreshBelt(){
  const current=equippedSlot()
  Array.from(tray.children).forEach((b,i)=>{
   b.setAttribute('aria-pressed',String(current===belt[i]))
   if(belt[i]===13&&current===13){
    const packet=garden.packet
    if(packet?.art){
     b.innerHTML=packet.art
     b.title=packet.name+' seeds · Choose seeds'
     b.setAttribute('aria-label',b.title)
    }
   }
  })
 }
 function refresh(){
  refreshBelt()
  use.textContent=['Chop','Swing',state.full?'Pour':'Fill','Torch','Fire','Mine',spadeModes[spade],sling?'Launch':'Place','Fire','Wings','Select','Hatch'][state.hand]||'Equip'
  if(saw&&state.hand===0)use.textContent='Saw'
  if(state.hand===19){use.textContent=(globalThis.fishing?.verb()||'Cast');toolHint(globalThis.fishing?.hint()||'')}
  else if(state.hand===20){use.textContent='Next';toolHint('')}
  else if(state.hand===14){use.textContent='Stow';toolHint('Diagnostics · Aim at wildlife, water, clouds or land')}
  else if(state.hand===16){use.textContent=viewfinder()?'Photo':'Next';toolHint('')}
  else if(state.hand===18){use.textContent=lodestone.holding?'Let go':'Grab';toolHint(lodestone.hint())}
  else if(state.hand===6){readAt=-1;shovelHint()}
  else if(state.hand===3){
   const using=typeof pad!=='undefined'&&pad.using
   toolHint(ignite?'Ignite · '+(using?pad.legend('RT burn · LT switch'):'Click or X to burn · 4 switch'):
    'Torch · '+(using?pad.legend('RT toggle · LT mode'):'X toggle · 4 mode'))
   if(ignite)use.textContent='Ignite'
  }
  else if(state.hand===1)toolHint((typeof pad!=='undefined'&&pad.using?pad.legend('RT'):typeof mobileDisplay!=='undefined'&&mobileDisplay?'Swing':'Click or X')+' · Tap to strike · Hold to sweep')
  else if(state.hand===4)toolHint(typeof pad!=='undefined'&&pad.using?pad.legend('Hold LT to aim · RT fire'):typeof mobileDisplay!=='undefined'&&mobileDisplay?'':'Hold right mouse or C to aim · Click to fire')
  else if(state.hand===7)toolHint((sling?'Torch sling · Aim a little high':'Place torch')+(typeof pad!=='undefined'&&pad.using?pad.legend(' · RT use   LT switch'):' · X use   4 switch'))
  else if(state.hand===11)toolHint(species[eggType]+' egg · '+(pad.using?pad.legend('RT hatch · LT eggs'):mobileDisplay?'Tap Hatch':'Click or X to hatch'))
  else if(state.hand===2)toolHint((state.full?'Water tin · 12 L · ':'Water tin · Empty · ')+(typeof pad!=='undefined'&&pad.using?pad.legend('RT'):'Click or X')+(state.full?' to pour':' near water'))
  else toolHint('')
  for(let i=0;i<3;i++)arm.children[i].setAttribute('aria-pressed',String(!!(state.armor&(1<<i))))
  const q=state.quest
  story.textContent=(state.crowns?.length?'Giant crowns · '+state.crowns.length+' · '+state.crowns.at(-1).name+'\n':'')+'Health '+state.hp+' / 100   ·   Armor '+protection()+'%   ·   '+(state.full?'Full water tin':'Empty water tin')+'\n'+(q?goals[q.goal].title+' · '+rangers[q.job]+'\n'+(q.change?q.change+'\n':'')+directions(q):'Talk to Mira, Rowan or Ivo on Pinecrest Green.')+'\n'+state.done.reduce((a,b)=>a+b,0)+' quests completed'
  const injured=state.condition.map((v,i)=>v<1?things.bodies.person[i].name+' '+Math.round(v*100)+'%':'').filter(Boolean)
  story.textContent+='\nDeaths '+state.deaths+(injured.length?' · '+injured.join(' · '):'')
  hp.textContent=state.hp+' HP  ·  '+(injured.at(-1)||protection()+'% armor')
 }
 function protection(){return globalThis.gear?.armor??(state.armor&1?12:0)+(state.armor&2?30:0)+(state.armor&4?13:0)}
 // Keep old save slot numbers and shortcuts, with one visible slot per tool.
 // Keep the prior tool in the save, but suspend its targeting and
 // actions while the hoe owns both hands. Ranger AI still runs.
 const rodOut=()=>state.hand===19&&handActive()&&!fieldcraft.seated
 const handActive=()=>enabled()&&!globalThis.garden?.walking
 const beaming=()=>state.hand===18&&handActive()
 // The saw shares the timber hand and its animation. Keep saved and
 // network hand numbers stable. Explicitly equipping the axe clears it.
 let saw=false
 // The longsword shares the sword's hand in the same way.
 let long=false
 const belt=[-1,0,15,5,12,13,1,17,2,19,3,4,18,8,9,16,14,20]
 const slot=i=>i===6?8:i===7?3:i
 const canFarm=()=>!(!globalThis.garden||online()||!s.walk||(s.body||0)!==(globalThis.groundId||0)||s.swim||s.riding||s.rover)
 // What the tool in hand is set to, in the words that select() takes.
 const setting=()=>state.hand===8?beamModes[beamMode]:state.hand===6?spadeModes[spade]:
  state.hand===3?ignite?'Ignite':'Light':state.hand===7?sling?'Sling':'Place':''
 function cycle(dir){
  // The hoe temporarily occupies a belt slot and restores the prior
  // hand on Done. Cycling past it should advance to the next tool.
  const i=belt.indexOf(equippedSlot())
  let next=i<0?(dir<0?belt.length-1:0):(i+dir+belt.length)%belt.length
  while((belt[next]===12||belt[next]===13)&&!canFarm())
   next=(next+dir+belt.length)%belt.length
  select(belt[next])
 }
 // Picking the tool already in hand on the belt puts it away. Tools with
 // several modes step through those instead. The number keys never put one
 // away, because a job may have just handed over the tool you reach for.
 function pick(i){
  const plain=[0,1,2,4,5,9,15,17,18,19].includes(i)
  // Picking the beam again sets down what it holds before it is put away.
  if(i===18&&i===equippedSlot()&&globalThis.lodestone?.letGo())return
  if(plain&&i===equippedSlot()&&!fieldcraft.placing&&!fieldcraft.hauling&&!s.wings)i=-1
  select(i)
 }
 function select(i,chosen){
  if(globalThis.games&&!games.allows('tools'))return
  const cutting=i===15
  if(cutting)i=0
  const great=i===17
  if(great)i=1
  if([14,16,20].includes(i)&&state.hand===i)i=previousHand
  if(state.hand===19&&i!==19)globalThis.fishing?.stop()
  if(i===16)globalThis.pocketPhone?.select()
  if(borrowed.includes(i)&&!borrowed.includes(state.hand))
   previousHand=state.hand===10?-1:state.hand
  if(i===12||i===13)return globalThis.garden?.onFoot(i===13)
  globalThis.garden?.leave?.()
  // Torch → Ignite → Place → Sling. The Earthworks modes use the
  // same ray gun and keep the saved brush size and aerial controls.
  // The tool wheel names the setting it wants instead of stepping.
  const torch=['Light','Ignite','Place','Sling'].indexOf(chosen)
  if(torch>=0)i=torch<2?3:7
  else if(i===3&&state.hand===3&&ignite)i=7
  else if((i===3||i===7)&&state.hand===7)i=sling?3:7
  // The old 7 shortcut and Earthworks buttons select the same laser.
  if(i===6&&(!chosen||chosen==='Dig'||chosen==='Trench'||chosen==='Fill')){i=8;chosen=chosen||'Dig'}
  if(i===8&&chosen==null){
   if(state.hand===8&&beamModes[beamMode]==='Fill'){i=6;chosen='Level'}
   else if(state.hand===6&&spade+1<(s.wings?4:spadeModes.length))i=6
  }
  if(i===11){
   if(!Number.isInteger(chosen)||!species[chosen])return
   eggType=chosen
  }

  if(typeof fieldcraft!=='undefined'){
   fieldcraft.stow?.()
   if(i!==3&&i!==7)fieldcraft.toolTorch?.(false)
  }
  if((i===10||state.hand===10)&&typeof fieldcraft!=='undefined')fieldcraft.bindingChanged?.(i===10)
  if(typeof giants!=='undefined')giants.equip(i,state.hand)
  if(beam)forge.drillEnd?.()
  stroke=holding=beam=null
  if(typeof fieldcraft!=='undefined')fieldcraft.releaseAxe?.()
  ignite=torch>=0?torch===1:i===3&&state.hand===3&&!ignite
  if(beamModes[beamMode]==='Trench')forge.trench.reset()
  beamMode=i!==8?0:beamModes.includes(chosen)?beamModes.indexOf(chosen):state.hand===8?(beamMode+1)%beamModes.length:0
  sling=torch>=0?torch===3:i===7&&state.hand===7&&!sling
  if(i===6){
   spade=spadeModes.includes(chosen)?spadeModes.indexOf(chosen):state.hand===6?(spade+1)%(s.wings?4:spadeModes.length):0
   compare=true
  }
  globalThis.aimDock?.reset()
  $('controlDock').scrollTop=0
  state.hand=i
  saw=cutting;long=great
  if(saw)notify('Saw · Aim at timber · Hold to cut')
  else if(i===6){state.shovel=spade;state.inspect=spade===3;notify(['Dig · Look down for a shaft, up for steps','Fill · Add soil or backfill a hole','Level · '+(forge.grade?.label||'Underfoot'),'Dev · Inspect changes without digging','Cavern · Underground only · Opens a 70 m chamber'][spade])}
  else if(!i)notify(typeof pad!=='undefined'&&pad.using?pad.legend('Axe · Hold RT to chop'):'Axe · Hold click or X to chop')
  else if(i===3)fieldcraft.toolTorch?.(true)
  else if(i===7)notify(sling?'Torch sling · Aim at a wall or floor · 84 m range':'Place torch · Press again for sling')
  else if(i===8)notify(['Clear · One object, or set a range · Tap gold for one joint','Dig · Remove chunks of earth or rock','Drill · Hold to keep digging through anything natural','Trench · First cut locks the floor','Fill · Build up open ground'][beamMode]+' · '+(typeof pad!=='undefined'&&pad.using?pad.legend('LT'):'9')+' to switch')
  else if(i===18)notify('Lodestone · Gravity beam that lifts anything, even trees and Titans')
  else if(i===14)notify('Diagnostics · Aim to inspect')
  else if(i===20)notify('Event viewer · Weather and running events')
  else if(i===16)notify('Phone · '+(typeof pad!=='undefined'&&pad.using?pad.legend('RT photo · LT album'):typeof mobileDisplay!=='undefined'&&mobileDisplay?'Tap the white button for a photo':'Click for a photo · C for your album'))
  else if(i===19)notify('Fishing rod · Hold to wind up, let go to cast')
  else if(i===11)notify(species[eggType]+' spawn egg · Aim at open space')
  else if(long)notify('Longsword  ·  Click or X to swing · Both hands')
  else if(i<0)notify('Hands free')
  else if(i!==4&&i!==10)notify(gear[i]+(i<=1?'  ·  Click or X to swing':i===2?'  ·  Use at a water source':' equipped'))
  save();refresh()
 }
 belt.forEach(i=>{
  if(i<0){
   const b=html('button','toolNone',tray,'<svg viewBox="0 0 32 32" stroke-linejoin="round"><path d="M9 29 4 18l3-2 4 4V7q2-2 3 0v8-11q2-2 3 0v11-10q2-2 3 0v11-8q2-2 3 0v13l-3 8Z" fill="#f2bda2" stroke="#ffe3d3"/></svg><small>8</small>')
   b.title='Empty hands (8)';b.setAttribute('aria-label','Empty hands');b.onclick=()=>select(-1)
   return
  }
  if(i===15){
   const b=html('button','tool15',tray,'<svg viewBox="0 0 32 32"><path d="M2 25 21 7l5 7-4 1-1 4-4-1-1 4-4-1-2 4-4-1-2 3Z" fill="#cae5ed"/><path d="M18 6 25 4l5 8-5 6-3-4 3-3-2-3-3 2Z" fill="#c67e35" stroke="#ffcb87"/></svg><small>⇧1</small>')
   b.title='Saw · Shift + 1';b.setAttribute('aria-label','Saw');b.onclick=()=>pick(i)
   return
  }
  if(i===17){
   const b=html('button','tool17',tray,'<svg viewBox="0 0 32 32" stroke-linejoin="round"><path d="M30 2 26.500 3 11.500 18l2.500 2.500L29 5.500Z" fill="#dfeef4"/><path d="m8.500 16.500 7 7" fill="none" stroke="#ffcb87" stroke-width="2.600" stroke-linecap="round"/><path d="m11 21-6 6" fill="none" stroke="#bd8444" stroke-width="2.800"/><circle cx="4" cy="28" r="2" fill="#ffcb87"/></svg><small>⇧2</small>')
   b.title='Longsword · Shift + 2';b.setAttribute('aria-label','Longsword');b.onclick=()=>pick(i)
   return
  }
  if(i===18){
   const b=html('button','tool18',tray,'<svg viewBox="0 0 32 32" stroke-linejoin="round" stroke-linecap="round"><path d="m3 29 9-9 3 3-8 8Z" fill="#8a5a2c" stroke="#e0ad6c"/><path d="M12 20Q9 10 19 4M13 21q4 1 6-1M15 22Q25 24 29 13M13 20q4-2 6-6" fill="none" stroke="#e5b45c" stroke-width="2.400"/><path d="m23 5 4 4-4 5-5-4Z" fill="#26333d" stroke="#8ff0df"/></svg><small>⇧3</small>')
   b.title='Lodestone, gravity beam · Shift + 3';b.setAttribute('aria-label','Lodestone, gravity beam');b.onclick=()=>pick(i)
   return
  }
  if(i===19){
   const b=html('button','tool19',tray,'<svg viewBox="0 0 32 32" stroke-linejoin="round"><path d="M4 28 27 3" fill="none" stroke="#c67e35" stroke-width="2.400" stroke-linecap="round"/><path d="M27 3q3 8 1 15" fill="none" stroke="#e9f3f2" stroke-width="1.200"/><circle cx="11" cy="23" r="3" fill="#ffcb87" stroke="#8a5a24"/><circle cx="28" cy="20" r="2.600" fill="#e2342a" stroke="#fff"/></svg><small>⇧4</small>')
   b.title='Fishing rod · Shift + 4';b.setAttribute('aria-label','Fishing rod');b.onclick=()=>pick(i)
   return
  }
  if(i===14){
   const b=html('button','tool14',tray,'<svg viewBox="0 0 32 32" stroke-linejoin="round"><path d="M11 6V2h10v4" fill="none" stroke="#f0a33c"/><rect x="4" y="6" width="24" height="22" rx="2" fill="#102432" stroke="#f0a33c"/><path d="M7 16h4l3-6 4 11 2-5h5" stroke="#75f8d8" fill="none"/><path d="M8 24.500h7" stroke="#b6e6fb"/></svg><small>⇧P</small>')
   b.title='Diagnostics tool · Shift + P';b.setAttribute('aria-label','Diagnostics tool');b.onclick=()=>select(14)
   return
  }
  if(i===20){
   const b=html('button','tool20',tray,'<svg viewBox="0 0 32 32" stroke-linejoin="round" stroke-linecap="round"><rect x="4" y="3" width="24" height="26" rx="6" fill="#123050" stroke="#7fb4dc"/><path d="M10 15a3.500 3.500 0 0 1 .6-7 5 5 0 0 1 9.400 1 3 3 0 0 1 1.500 6Z" fill="#cfe6f7" stroke="none"/><path d="m16 15-3 5h4l-2 5" fill="none" stroke="#ffd45e" stroke-width="2"/><path d="M9 20v3M22 20v3" stroke="#52e6ff"/></svg><small>⇧O</small>')
   b.title='Event viewer · Shift + O';b.setAttribute('aria-label','Event viewer');b.onclick=()=>select(20)
   return
  }
  if(i===16){
   const b=html('button','tool16',tray,'<svg viewBox="0 0 32 32" stroke-linejoin="round"><rect x="8" y="2" width="17" height="28" rx="4" fill="#2f8f8a" stroke="#c9f3ee"/><path d="M10.5 6h12v17h-12Z" fill="#8fd0f0" stroke="none"/><path d="M10.500 23v-4l4-4 3 3 2-2 3 3v4Z" fill="#4f9a62" stroke="none"/><circle cx="16.500" cy="26.500" r="1.600" fill="#fff" stroke="none"/></svg><small>⇧C</small>')
   b.title='Phone · Shift + C';b.setAttribute('aria-label','Phone');b.onclick=()=>select(16)
   return
  }
  if(i===13){
   const b=html('button','tool13',tray,'<svg viewBox="0 0 32 32" stroke-linejoin="round"><path d="M4 4h24l-2 25H6Z" fill="#e3b473" stroke="#ffdead"/><path d="M5 9h22" stroke="#865730"/><path d="M16 23Q4 20 10 13Q17 13 16 23M16 23Q14 11 24 12Q25 19 16 23" fill="#61933d" stroke="#bcf092"/></svg>')
   b.title='Choose seeds';b.setAttribute('aria-label',b.title);b.onclick=()=>select(i)
   return
  }
  if(i===12){
   const b=html('button','tool12',tray,'<svg viewBox="0 0 32 32"><path d="M6 28 21 6l3 2L9 29Z" fill="#bd8444" stroke="#ffcd7a"/><path d="M16 6 27 11 24 19 15 13Z" fill="#538590" stroke="#e3faff"/><path d="M5 20Q1 13 10 12L8 19Z" fill="#67c868" stroke="#bbf991"/></svg><small>⇧J</small>')
   b.title='Garden hoe · Shift + J';b.setAttribute('aria-label','Garden hoe');b.onclick=()=>select(i)
   return
  }
  const b=html('button','tool'+i,tray,icons[i])
  b.title=gear[i]+' ('+'1234567890'[i]+')'
  b.setAttribute('aria-label',gear[i])
  b.onclick=()=>pick(i)
 })
 parts.forEach((part,i)=>{
  const b=html('button','armor'+i,arm,part+' +'+[12,30,13][i]+'%')
  b.onclick=()=>{
   if(globalThis.gear){
    const socket=['head','torso','boots'][i]
    return globalThis.gear.wear(socket,state.armor&1<<i?null:'set-pioneer.'+socket)
   }
   state.armor^=1<<i;save();refresh()
  }
 })
 if(globalThis.gear){
  html('button','gearFromPack',gearBox,'Equipment').onclick=()=>globalThis.gear.open()
  globalThis.gear.connect({legacy:state.armor,armor:bits=>{state.armor=bits;refresh()},select,save,hand:()=>state.hand})
 }
 refresh()
 // Rebuild only on a change to the impact journal. Patrols at an
 // erased camp are gone. Essential quest NPCs respawn on safe ground
 // beyond the rim. Keep original roster coordinates as wire IDs.
 let stations,stationRevision,rosterVersion
 function shelter(o){
  if(o.there&&!o.there())return null
  if(!m.impactArea?.(o.x,o.y,0))return o
  if(o.traits.fight?.when==='near')return null
  for(let d=8;d<4e6;d*=1.65)for(let i=0;i<12;i++){
   const a=(i+o.kind*4)*Math.PI/6,x=o.x+d*Math.cos(a),y=o.y+d*Math.sin(a)
   if(m.impactArea(x,y,3)||m.waterDepth(x,y)>.1||m.modified(Math.floor(x),Math.floor(y)))continue
   const z=m.elevation(x,y)
   if(m.solidHit?.(x,y,z,.45,0)||m.ceiling(x,y,z)<z+2)continue
   return {...o,x,y}
  }
  return null
 }
 function rangerAt(job){
  const home=residents[job]
  return guards.get(home.id)||sites.find(o=>o.id===home.id)||home
 }
 const distance=(a,x,y)=>Math.hypot(a.x-x,a.y-y)
 function locate(x,y){
  const revision=m.worldRevision()
  if(revision===key&&rosterVersion===characters.version)return
  if(rosterVersion!==characters.version){stations=null;rosterVersion=characters.version}
  key=revision
  const version=m.impactVersion?.()
  if(!stations||stationRevision!==version){
   stationRevision=version
   // The village and its guards are on the Earth.
   stations=globalThis.groundId?[]:roster.map(shelter).filter(Boolean)
  }
  const posts=new Map(sites.map(o=>[o.id,o]))
  sites=stations.map(o=>({...o,z:m.footing(o.x,o.y,m.terrainLevel(o.x,o.y)+1.5)}))
  // Digging nearby must not send anyone back to their post.
  for(const [id,o] of guards){
   const old=posts.get(id),item=sites.find(item=>item.id===id)
   // A crater can move a post. Its keeper goes with it.
   if(item&&old&&item.x===old.x&&item.y===old.y)o.z=m.footing(o.x,o.y,o.z+1.5)
   else if(!globalThis.routines?.find(id))guards.delete(id)
  }
  waterCache=null;lastSearch=-3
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
  const foot=c[21]+(s.jump||0)
  const line=m.caveWater?.(u,v,foot)??-1e7
  const below=line> -1e6
  if(!below&&m.ceiling?.(x,y,foot)<9999)return 0
  const area=below?-1:m.freshWater(u,v)
  if(!area)return 0
  const z=below?line:m.terrainLevel(u,v)
  if(Math.abs(foot-z)>1.55)return 0
  for(let i=1;i<=8;i++){
   const f=i/9,a=mix(x,u,f),b=mix(y,v,f),h=mix(foot+1.2,z+.15,f)
   if(below?m.solidAt(Math.floor(a),Math.floor(b),Math.floor(h)):m.terrainLevel(a,b)>h+.1||m.modified(Math.floor(a),Math.floor(b))&&m.solidAt(Math.floor(a),Math.floor(b),Math.floor(h)))return 0
  }
  return area
 }
 function gatherWater(x,y){
  const area=atWater(x,y)
  if(area)return area
  const floor=s.feet??c[21],below=m.ceiling(x,y,floor)<9999
  for(let k=0;k<10;k++){
   const u=x+Math.sin(s.yaw)*k*.23,v=y+Math.cos(s.yaw)*k*.23
   const z=m.footing(u,v,floor+1.1)
   if(m.modified(Math.floor(u),Math.floor(v))||Math.abs(z-floor)>1.4||m.ceiling(u,v,z)<floor+.9)break
   const a=below?Math.floor(u):Math.round(u),b=below?Math.floor(v):Math.round(v)
   if(below?m.scoopTinBelow(a,b,z+.05):m.scoopTin(a,b)){
    if(typeof crewWater!=='undefined')crewWater.record(below?6:5,a,b,below?z+.05:0)
    return -1
   }
  }
  return 0
 }
 function atWater(x,y){
  if(s.climb||s.falling||s.jump>.1)return 0
  const here=reachable(x,y,x,y)
  if(here)return here
  if(m.shoreDistance(x,y)>4&&!(m.ceiling?.(x,y,c[21])<9999))return 0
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
   list.push({id:wild.getUint32(j,true),type:wild.getInt32(j+4,true),x:wild.getFloat32(j+8,true)+wildOffset[2*i],y:wild.getFloat32(j+12,true)+wildOffset[2*i+1],z:wild.getFloat32(j+16,true),k:dims[2*i],a:dims[2*i+1]})
  }
  return list
 }
 function aim(q,x,y){
  if(q.ready)return {...rangerAt(q.job),name:'Return to '+rangers[q.job]}
  const g=goals[q.goal]
  if(g.task==='fetch'){
   const o=water(x,y,g.basin)
   if(!o)return null
   const near=s.walk&&distance(o,x,y)<6
   return {...o,name:near?(atWater(x,y)===o.area?'Fill water tin · 3 + X':'Approach the water'):where(o.area)+' · Water'}
  }
  if(g.task==='survey')return surveySite(g.site)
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
 // What a quest introduction should show. A live sighting leads to that same
 // animal, a range to the herd that lives there.
 function preview(goal){
  if(!m||!goals[goal])return null
  const g=goals[goal],q={job:g.job,goal},p=aim(q,...alpine.local(s))
  if(!p)return null
  const target=g.task==='fetch'?{kind:'water',x:p.x,y:p.y,name:'Fresh water'}:
   g.task==='survey'?{kind:'place',x:p.x,y:p.y,radius:p.radius,name:p.name}:
   {kind:'animal',type:g.type,x:p.x,y:p.y,name:species[g.type]}
  // Say what to do. The buttons depend on the device and are in the prompts.
  const task=g.task==='fetch'?'Fill your water tin '+(g.basin?'at '+where(g.basin):'with fresh water')+'.':
   g.task==='survey'?'Stand at '+(g.site?where(g.site):'the North summit')+' and take a reading.':
   observed(g)?'Get within 15 m of a wild '+species[g.type].toLowerCase()+' and watch it for two seconds.':
   'Hunt a wild '+species[g.type].toLowerCase()+' with your sword or Longshot.'
  return {id:'ranger.'+goal,name:g.title,goal:task,target}
 }
 // Residents keep out of each other, and make way for the people of a game.
 function sidle(o,x,y){
  const low=m.footing(x,y,o.z+.53),z=Math.max(low,m.rockTread?.(x,y,low)??low)
  if(Math.abs(z-o.z)>=.54||m.ceiling(x,y,z)<=z+1.82||m.solidStep?.(o.x,o.y,x,y,z,.25))return false
  o.x=x;o.y=y;o.z=z;return true
 }
 let players=[]
 function makeRoom(dt){
  if(!globalThis.elbowRoom||!(dt>0))return
  const list=[]
  for(const o of actors){
   if(o.windHeight||down.get(o.id)>clock)continue
   const v=o.speed||0,a=o.facing||0
   // Beyond 120 m nobody is followed step by step, so there they stay put.
   list.push({who:o,x:o.x,y:o.y,z:o.z,r:.33*(o.tall||1),kg:things.mass('person',o),vx:v*Math.cos(a),vy:v*Math.sin(a),fixed:guards.get(o.id)!==o})
  }
  if(list.length)for(const o of players)if(o.gait>=0)list.push({who:o,x:o.x,y:o.y,z:o.z,r:.33,kg:75,vx:0,vy:0,fixed:true})
  elbowRoom.part(list,dt,sidle)
 }
 // Leave the rangers and sentinels in place while a film visits the village.
 // People of a game walk, stand and fall like everybody else.
 function troupe(x,y,count){
  players=globalThis.games?.people(x,y)||[]
  for(const o of players){
   if(count>=64)break
   if(actorKeys)actorKeys[count]=0
   if(phases)phases[count]=o.phase
   if(wears)wears[count]=o.look
   scene.set([4,o.x,o.y,o.z,o.a,o.gait,o.x-Math.fround(o.x),o.y-Math.fround(o.y)],count++*8)
  }
  return count
 }
 function stand(x,y){
  let count=0
  actorKeys?.fill(0)
  for(const item of sites){
   if(count>=64||item.kind<3||distance(item,x,y)>310||down.get(item.id)>clock)continue
   const o=guards.get(item.id)||item
   if(actorKeys)actorKeys[count]=personKey(o)
   if(phases)phases[count]=o.phase||0
   if(wears)wears[count]=item.look||0
   scene.set([o.kind,o.x,o.y,o.z-(o.sunk||0)+(o.windHeight||0),o.renderYaw??item.renderYaw??0,0,o.x-Math.fround(o.x),o.y-Math.fround(o.y)],count++*8)
  }
  count=troupe(x,y,count)
  m.targetRanger?.(-1)
  c[247]=count
 }
 function trackReset(){
  target=null;lastSearch=-3;watchId=0;watchTime=0
 }
 function directions(q){
  const g=goals[q.goal]
  if(q.ready)return (q.note?q.note+'\n':'')+'Report to '+rangers[q.job]+' on '+green+'.'
  if(g.task==='fetch')return (g.basin?where(g.basin):'Fresh water')+' · Stand at the bank, select the water tin with 3 and press X.'
  if(g.task==='survey')return surveySite(g.site).name+' · Stand on the ground inside the survey area and press F.'
  if(observed(g))return 'Face a wild '+species[g.type].toLowerCase()+' within 15 m for two seconds. Keep it in sight.'
  return 'Hunt a wild '+species[g.type].toLowerCase()+' with the sword (2) or Longshot (5). Use X or click.'
 }
 function complete(goal,note){
  const q=state.quest
  if(q?.goal!==goal||q.ready)return
  q.ready=true;q.note=note;delete q.change;trackReset();save();refresh()
  if(typeof room!=='undefined'&&room&&!assisting)liveWorld.post([3,goal,...alpine.local(s)])
  notify('Objective complete · Return to '+rangers[q.job])
 }
 function jobOffers(job){
  return givers[job].offers(state.done[job])
 }
 // A pin is a route, never a remote quest acceptance. Pending jobs point to
 // the moving ranger, accepted ones inherit the exact live quest objective.
 function guideJobs(){
  const q=state.quest
  return goals.map((g,type)=>{
   const {job}=g,active=q?.goal===type,available=jobOffers(job).includes(type)
   const ready=active&&q.ready
   const location=m?.impactArea?.(residents[job].x,residents[job].y,0)?' beyond the crater rim.':' on '+green+'.'
   const objective=active?directions(q):available?'Talk to '+rangers[job]+location:'Finish more jobs for '+rangers[job]+' to unlock this offer.'
   return {type,name:g.title,description:g.request,objective,ranger:rangers[job],animal:g.type,available,active,ready,
    destination(){
     if(active&&!ready)return target
     return rangerAt(job)
    }}
  })
 }
 function converse(){
  const npc=nearest
  if(!npc)return
  const t=traitsOf(npc),{job}=t,q=state.quest,same=job!=null&&q?.job===job
  const main=$('takeJob'),other=$('otherJob'),info=$('jobInfo'),along=$('walkAlong')
  menu(true);$('menu').close()
  sheet.querySelector('small').textContent=job==null?[npc.title,npc.place.toUpperCase()].filter(Boolean).join('  /  '):npc.name+(npc.place?'  /  '+npc.place.toUpperCase():'')
  sheet.querySelector('.pay').hidden=main.hidden=job==null
  $('tradeGoods').hidden=!t.trades
  const who=resident(npc,npc.x,npc.y)
  along.hidden=!t.follows||online()
  along.textContent=who.follows?'Head home':'Walk with me'
  along.onclick=()=>{
   who.follows=!who.follows;sheet.close();menu(false)
   notify(npc.name+(who.follows?' is coming along · Talk again to part ways':' is heading home'))
  }
  if(job==null){
   const says=npc.says.length?npc.says:['Nice day for a walk.']
   const say=()=>{who.line=((who.line??-1)+1)%says.length;sheet.querySelector('p').textContent=says[who.line]}
   sheet.querySelector('h2').textContent=npc.name
   info.textContent='';other.hidden=says.length<2;other.textContent='Go on';other.onclick=say
   say();sheet.showModal()
   return
  }
  const [offered,alt=null]=jobOffers(job)
  function offer(goal){
   const g=goals[goal],ready=same&&q.ready
   const guide=same?q:{job,goal},pos=aim(guide,npc.x,npc.y)
   sheet.querySelector('h2').textContent=g.title
   sheet.querySelector('p').textContent=ready?givers[job].thanks:g.request
   const supplied=g.task==='fetch'&&state.full&&matches(g,state.source)
   const route=pos&&!ready&&!supplied?(g.task==='fetch'?where(pos.area):g.type!=null?(pos.range?'Wildlife habitat':species[g.type]):pos.name)+' · '+formatRange(distance(pos,npc.x,npc.y)):''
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
     if(g.task==='fetch'){state.full=false;state.source=0}
     repair(pay.health);state.done[job]++;state.quest=null;fieldcraft.reward(pay.logs)
     const reward=globalThis.gear?.reward('quest',q.goal+'/'+state.done[job])
     notify('Quest complete · '+pay.note+(reward?' · '+reward.name:''))
    }else if(!same){
     state.quest={job,goal,x:npc.x,y:npc.y,id:npc.id,ready:supplied}
     notify(supplied?'Tin ready · Talk to '+rangers[job]:g.title)
     if(!supplied){
      const film=preview(goal),here=alpine.local(s)
      // A good-looking place may turn up beside the way there.
      if(film)globalThis.wayside?.raise({x:here[0],y:here[1]},film.target)
      globalThis.questFilm?.play(film)
     }
    }
    trackReset();save();refresh()
   }
  }
  offer(same?q.goal:offered)
  sheet.showModal()
 }
 $('tradeGoods').onclick=()=>{sheet.close();fieldcraft.market(true)}
 $('later').onclick=()=>{sheet.close();menu(false)}
 sheet.oncancel=e=>{e.preventDefault();$('later').click()}
 talk.onclick=()=>{if(!globalThis.gear?.collect()&&!takeReading())converse()}
 function clear(o,x,y){
  const z=c[21]+1.4,to=o.kind?o.z+1:o.z
  for(let t=.1;t<.96;t+=.08){
   const a=mix(x,o.x,t),b=mix(y,o.y,t),h=mix(z,to,t)
   if(sightGround(a,b)>h||m.solidAt(Math.floor(a),Math.floor(b),Math.floor(h)))return false
  }
  return Math.abs(to-z)<2.4
 }
 function claim(name,id){
  if(state.crowns.some(v=>v.id===id))return
  state.crowns.push({name,id});save();refresh()
  notify(name+' crown collected · Z for backpack')
 }
 function syncCuts(){
  m?.clearCuts?.()
  if(!Array.isArray(state.scars))state.scars=[]
  if(!online())for(const row of state.scars){
   if(Array.isArray(row)&&[8,10].includes(row.length)&&Number.isInteger(row[0])&&row[0]>0&&row.every(Number.isFinite))
    m?.bladeContact?.(...row.slice(0,8),0,row[8]??.548,row[9]??0)
  }
 }
 let windup
 // One contact per swing. Input begins the backswing immediately. A tap
 // follows through, holding commits to a heavier stroke after 380 ms.
 const chargeTime=.38
 function swordSwing(style,source,preload=0){
  windup={yaw:source.yaw,tilt:source.tilt,style,span:style===2||long?.69:.49,owner:s}
  swing=hands-preload*windup.span;struck=false
  // Through the air, until it meets something.
  m.toolBite?.(0)
  if(audio)trailSound('swing',long?.85:1.15,null,null,Math.max(0,windup.span*(.164/.49-preload)-.09))
 }
 function lightStyle(){return windup?.style===0&&hands-swing<(long?1.6:1.27)?1:0}
 function bladeFrame(){
  const span=windup?.span||.49,h=holding
  c[249]=sat((hands-swing)/span)
  c[250]=windup?.style===2?3:windup?.style||0
  if(!h||hands-swing<span+.32*clumsy())return
  if(!h.armed)Object.assign(h,{armed:true,start:hands,yaw:s.yaw,tilt:s.tilt})
  // A tap queued during recovery retains its actual hold duration.
  const elapsed=(h.released??hands)-h.start,heavy=elapsed>=chargeTime
  const load=sat((elapsed-.16)/(chargeTime-.16))
  const phase=.164*sat(elapsed/.16)
  c[249]=phase
  // 0 slash, 1 jab, 2..3 continuous shoulder load for the wide swing.
  c[250]=load>0?2+load:lightStyle()
  if(heavy||h.released!=null){
   const style=heavy?2:lightStyle()
   swordSwing(style,h,phase)
   c[250]=heavy?3:style
   h.armed=false
   if(h.released!=null)holding=null
  }
 }
 function slashAngle(){
  const turn=(s.yaw-(windup?.yaw??s.yaw))
  const sweep=(s.east||0)*Math.cos(s.yaw)-(s.north||0)*Math.sin(s.yaw)
  const pitch=(s.tilt||0)-(windup?.tilt||0)
  return Math.atan2((windup?.style===2||long&&windup?.style===1?.12:windup?.style===1?-.55:.74)+Math.min(.8,Math.max(-.55,pitch*5)),1+Math.sin(turn)*7+.32*sweep)
 }
 function bladeProbe(key,human,angle){
  const ptr=m.bladeProbe?.(key,human)
  if(!ptr)return
  const data=new Float32Array(m.memory.buffer,ptr,10)
  const roll=Math.atan2(data[9],data[8])-angle
  const cut=[...data.slice(0,6),Math.atan2(Math.sin(roll),Math.cos(roll)),data[6]]
  if(cut.slice(0,6).every(n=>Math.abs(n)<=3))return {cut,d:data[7]}
 }
 function rememberCut(key,human,cut,age){
  if(m.bladeContact?.(key,human,...cut.slice(0,6),age,cut[6]??.548,cut[7]??0)&&!online()){
   state.scars.push([key,human,...cut])
   save()
  }
 }
 // Prone torso in body axes. Used by rescue, rifle and sword targeting.
 function proneHit(b,x,y,z,ray){
  const k=Math.max(.16,b.scale),a=b.a??b.yaw,u=Math.cos(a),v=Math.sin(a)
  const T=(a,c,h)=>[(a*u+c*v)/(.86*k),(c*u-a*v)/(.38*k),h/(.34*k)]
  const delta=T(x-b.x,y-b.y,z-b.z-.27*k),dir=T(...ray)
  const dot=(a,c)=>a[0]*c[0]+a[1]*c[1]+a[2]*c[2]
  const aa=dot(dir,dir),bb=dot(dir,delta),disc=bb*bb-aa*(dot(delta,delta)-1)
  return disc>=0?(-bb-Math.sqrt(disc))/aa:Infinity
 }
 function bodyAim(x,y,angle=slashAngle()){
  const loose=globalThis.fieldItems?.groundBodies?.()||[]
  if(!bodies.length&&!loose.length)return
  const ray=[c[13],c[14],c[15]],z=c[21]+1.72+(s.jump||0)-(s.crouch||0)
  let best=3.35,b,exact
  for(const o of bodies.concat(loose)){
   if(o.kind||o.patient||distance(o,x,y)>3.35+o.scale)continue
   const hit=bladeProbe(o.cutKey||o.id,0,angle)
   const t=hit&&!s.third?hit.d:proneHit(o,x,y,z,ray)
   if(t>0&&t<best){best=t;b=o;exact=hit}
  }
  if(!b)return
  for(let t=.12;t<best-.06;t+=.12){
   const u=x+t*ray[0],v=y+t*ray[1],h=z+t*ray[2]
   if(h<sightGround(u,v)||m.solidAt(Math.floor(u),Math.floor(v),Math.floor(h)))return
  }
  if(exact)return {b,d:best,cut:exact.cut}
  const k=b.scale,a=b.a??b.yaw,U=Math.cos(a),V=Math.sin(a)
  const roll=b.glance??1.54,C=Math.cos(roll),S=Math.sin(roll)
  // Undo the rotation around the spine used by space() in the rig.
  function local(dx,dy,dz){
   const side=dy*U-dx*V
   return [dx*U+dy*V,side*C+dz*S,dz*C-side*S]
  }
  const p=local((x-b.x+best*ray[0])/k,(y-b.y+best*ray[1])/k,(z-b.z+best*ray[2])/k-.27)
  p[2]+=.62
  return {b,d:best,cut:[...p,...local(-ray[0],-ray[1],-ray[2]),angle,0]}
 }
 function strikeBody(b,cut,age=0){
  rememberCut(b.cutKey||b.id,0,cut,age)
  if(age>.4)return
  if(b.roll==null){globalThis.fieldItems?.nudgeBody?.(b);return}
  const force=Math.min(1.3,.78/Math.max(.25,b.scale)),a=b.a
  const side=cut[4]*Math.cos(b.glance)-cut[5]*Math.sin(b.glance)
  b.asleep=false;b.stamp=s.time;b.kick=Math.max(b.kick,.65*force)
  b.spin-=1.3*force
  b.vx-=force*(Math.cos(a)*cut[3]-Math.sin(a)*side)
  b.vy-=force*(Math.sin(a)*cut[3]+Math.cos(a)*side)
  b.vz=Math.max(b.vz,.51*force)
 }
 // The drawn ground stands in for the surveyed one far away, where the
 // terrain mesh is coarser. A round stops at the ridge the player sees.
 const shotGround=(x,y,d)=>d>140&&m.drawHeight?m.drawHeight(x,y):sightGround(x,y)
 const shotBlocked=(x,y,z,d)=>z<shotGround(x,y,d)||!!m.solidAt(Math.floor(x),Math.floor(y),Math.floor(z))
 // One straight piece of a round's flight against bodies, then cover.
 function shotStep([x,y,z],ray,len,gone,round){
  let best=len,victim,part
  for(const o of combatants()){
   if(Math.hypot(o.x-x,o.y-y)>len+12)continue
   if(round&&!o.kind)marksman.watch(round,o,[x,y,z],ray,len,gone,o.z+.1*(o.k||1))
   const contact=regionHit(o,x,y,z,ray,len)
   if(!contact||contact.d>=best)continue
   best=contact.d;victim=o;part=contact.part
  }
  if(!online()&&!flags.tag)for(const b of bodies){
   if(!b.patient?.critical||b.patient.kind)continue
   const t=proneHit(b,x,y,z,ray)
   if(t>0&&t<best){best=t;victim=b;part=0}
  }
  const rig=typeof buggy==='undefined'?null:buggy.aimed?.([x,y,z],ray,best)
  if(rig){best=rig.d;victim=rig;part=rig.part}
  const prop=globalThis.games?.aimed([x,y,z],ray,best)
  if(prop){best=prop.d;victim=Object.assign(prop,{way:ray,speed:round?Math.hypot(round.vx,round.vy,round.vz):700});part=0}
  const wall=solidTo([x,y,z],ray,best)
  if(wall<best){best=wall;victim=null}
  const cover=victim?best-.55:best
  for(let t=gone?.22:.5;t<cover;t+=.44){
   const d=gone+t
   if(shotBlocked(x+t*ray[0],y+t*ray[1],z+t*ray[2],d))return {d:t}
  }
  return victim?{d:best,victim,part}:wall===best?{d:wall}:undefined
 }
 // Kinds that a round finds by itself in shotStep.
 const alive=['animal','person','vehicle','actor']
 function shotEnd(round,hit,at,missed){
  if(hit?.victim)shotHit(hit.victim,hit.part)
  // A strike close by scatters the animals around it, wherever the rifle is.
  if(hit&&!hit.victim)noise(at,60)
  // Whatever stopped it takes the blow like that of any other tool.
  const {vx,vy,vz}=round,way=[vx,vy,vz].map(n=>n/Math.hypot(vx,vy,vz))
  const thing=hit&&!hit.victim&&things.reach(at.map((n,i)=>n-way[i]),way,1.7,alive)
  if(thing)return void things.land(thing,things.hit('rifle'))
  if(!hit?.victim)missed?.(round,hit,at)
 }
 // True when the round has already struck someone as the trigger breaks.
 function shoot(missed){
  if(!enabled()||!m)return false
  const [x,y]=alpine.local(s),z=c[21]+1.72+(s.jump||0)-(s.crouch||0)
  return marksman.fire(x,y,z,[c[13],c[14],c[15]],{step:shotStep,end:(o,hit,at)=>shotEnd(o,hit,at,missed)})
 }
 // Does anybody, or anything solid, stand in front of this sight line? A giant
 // behind it must wait.
 function inFront(reach=600){
  if(!enabled()||!m)return false
  const [x,y]=alpine.local(s),z=c[21]+1.72+(s.jump||0)-(s.crouch||0)
  const ray=[c[13],c[14],c[15]]
  return solidTo([x,y,z],ray,reach)<reach||!!shotStep([x,y,z],ray,Math.min(600,reach),0)?.victim
 }
 function sightRange(reach){
  if(!enabled()||!m)return
  const [x,y]=alpine.local(s),z=c[21]+1.72+(s.jump||0)-(s.crouch||0),ray=[c[13],c[14],c[15]]
  let best=reach,name=''
  for(const o of combatants()){
   if(Math.hypot(o.x-x,o.y-y)>best+4)continue
   const d=regionHit(o,x,y,z,ray,best)?.d
   if(d<best){best=d;name=o.kind?'':species[o.type]}
  }
  best=(typeof buggy==='undefined'?null:buggy.aimed?.([x,y,z],ray,best))?.d??best
  const wall=solidTo([x,y,z],ray,best)
  if(wall<best){best=wall;name=''}
  // Longer strides far out. The reading is to the nearest metre at best.
  for(let t=.5;t<best-.55;t+=Math.max(.44,t*.004))
   if(shotBlocked(x+t*ray[0],y+t*ray[1],z+t*ray[2],t))return {range:t,name:''}
  return best<reach?{range:best,name}:{range:0,name:''}
 }
 function shotHit(victim,part){
  if(victim.actor){hitUntil=hands+.18;games.shot(victim.actor,victim.way,victim.speed);return true}
  if(victim.rig){const c=victim.rig;noise(c.rover?[...alpine.local(c),c.rover.z]:[c.x,c.y,c.z],60);buggy.pierce(victim,things.hit('rifle'),true);hitUntil=hands+.18;return true}
  if(victim.patient){animalReport(victim,'killed','rifle',true);expire(victim);return true}
  if(!online()&&flags.tag&&!victim.kind){
   if(!victim.ref){marked=victim.id;notify('Tagged '+species[victim.type]+' · L + click within 6 m')}
   else notify('Capture mode · Aim at wild animals')
   return true
  }
  if(victim.ref){hurt(victim,true,0,true,part);return true}
  const site=characters.find(victim.id)||victim
  liveWorld.post([2,victim.kind||0,victim.kind?0:victim.id,victim.type||0,site.x,site.y,part,1])
  hitUntil=hands+.18;return true
 }
 // Slit coordinates travel with the target, including on co-op clients.
 // A glancing swing inside the melee cone may miss the centre ray. In
 // that case the contact is the near flank at the height of the blade.
 const personKey=o=>characters.find(o.id)?.key||0
 function bladePoint(o,x,y){
  const z=c[21]+1.72+(s.jump||0)-(s.crouch||0),ray=[c[13],c[14],c[15]]
  const k=o.kind?1:Math.max(.12,o.k||1),a=o.renderYaw??o.a??o.facing??0
  const u=Math.cos(a),v=Math.sin(a),hit=regionHit(o,x,y,z,ray)
  const dx=x-o.x,dy=y-o.y,d=Math.hypot(dx,dy)||1
  const direct=hit&&hit.d<4
  const nx=direct?-ray[0]:dx/d,ny=direct?-ray[1]:dy/d
  const forward=nx*u+ny*v,left=ny*u-nx*v
  if(!direct)return [.25*forward,.25*left,o.kind?1.17:.81,forward,left,0]
  return [(dx*u+dy*v-hit.d*forward)/k,(dy*u-dx*v-hit.d*left)/k,
   (o.kind?0:.69)+(z+hit.d*ray[2]-o.z)/k,forward,left,-ray[2]]
 }
 function strike(x,y,heavy=false){
  let victim,best=Infinity
  const candidates=combatants(),reach=long&&!online()?(heavy?4.55:4.05):heavy||long?3.85:3.35
  for(const o of candidates){
   const d=distance(o,x,y)
   if(d>reach)continue
   const dir=Math.atan2(o.x-x,o.y-y)-s.yaw
   const delta=Math.atan2(Math.sin(dir),Math.cos(dir))
   const score=d+.95*Math.abs(delta)
   if(Math.abs(delta)>(heavy?1.32:.94)||score>=best||!clear(o,x,y))continue
   best=score;victim=o
  }
  const hit=bodyAim(x,y)
  if(hit&&(!victim||hit.d<(regionHit(victim,x,y,c[21]+1.72+(s.jump||0)-(s.crouch||0),[c[13],c[14],c[15]])?.d??Infinity))){
   const {b,cut}=hit
   if(online())liveWorld.post([2,0,b.id,b.type,b.x,b.y,0,2,...cut])
   else strikeBody(b,cut)
   hitUntil=hands+.18
   m.toolBite?.(things.blow(things.mass(b.kind?'person':'animal',b),.7))
   if(audio)trailSound('stone',1.18)
   return
  }
  if(!victim){
   // A game's own things are met last.
   const from=[x,y,c[21]+1.72+(s.jump||0)-(s.crouch||0)],way=[c[13],c[14],c[15]]
   if(globalThis.games?.slash(from,way,(heavy?3.1:2.6)+(long?.7:0),heavy?1.32:.94)){hitUntil=hands+.18;if(audio)trailSound('stone',1.18);return}
   // The blade does to things what their material lets it.
   const thing=things.reach(from,way,kinds.tools[long?'longsword':'sword'].reach)
   if(thing){hitUntil=hands+.18;m.toolBite?.(things.blow(Infinity,.8));if(audio)trailSound(kinds.materials[thing.material].noise||'stone',1.18);things.land(thing,bladeBlow(heavy))}
   return
  }
  if(!victim.kind&&isFox(victim.type)&&typeof companions!=='undefined'&&companions.foxCall){
   if(foxInReach(victim.ref||victim.id)!=null){hitUntil=hands+.18;companions.foxCall()}
   return
  }
  m.toolBite?.(things.blow(things.mass(victim.kind?'person':'animal',victim),.7))
  const angle=slashAngle()
  const key=victim.kind?personKey(victim):victim.ref?.id||victim.ref?.cutKey||victim.id
  const cut=bladeProbe(key,+!!victim.kind,angle)?.cut||[...bladePoint(victim,x,y),angle,0]
  if(typeof room!=='undefined'&&room){
   const base=characters.find(victim.id)||victim
   liveWorld.post([2,victim.kind||0,victim.kind?0:victim.id,victim.type||0,base.x,base.y,0,heavy?3:0,...cut])
   hitUntil=hands+.18
   return
  }
  hurt(victim,true,0,false,0,cut,heavy)
 }
 // What the sword in hand lands with. Holding it back for a wide swing adds.
 function bladeBlow(heavy){
  const by=things.hit(long?'longsword':fieldcraft.goods?.sword?'forgedSword':'sword')
  by.force=(by.force+(globalThis.gear?.power||0))*(heavy?1.75:1)*(globalThis.toolCare?.force('sword')||1)
  return by
 }
 // Any other tool that lands on somebody.
 function meets(person,[x,y,z],ray,len){
  if(!enabled()||!m||flags.tag)return
  let best
  for(const o of combatants()){
   if(!!o.kind!==person||Math.hypot(o.x-x,o.y-y)>len+4)continue
   const hit=regionHit(o,x,y,z,ray,best?.d??len)
   if(hit)best={d:hit.d,part:hit.part,who:o,name:person?characters.name(o.id,o.kind):species[o.type],material:'flesh'}
  }
  return best
 }
 function take({who,part},by){
  if(!online()||who.ref)return hurt(who,true,0,false,part,null,false,by)
  const site=characters.find(who.id)||who
  liveWorld.post([2,who.kind||0,who.kind?0:who.id,who.type||0,site.x,site.y,part,0])
  hitUntil=hands+.18
 }
 let assisting=false
 // Tell listeners what became of an animal. Who was hit, by what and how
 // far away are facts of the world. What they are worth is a game's business.
 function animalReport(o,outcome,cause,by){
  globalThis.signals?.report('animal',()=>{
   const id=o.ref?.visitor||o.ref?.wildAgent?o.ref.id:o.skinId??o.id,scale=o.k||o.scale||1,[x,y]=alpine.local(s)
   return {...animalTraits({id,type:o.type,scale}),id,type:o.type,species:species[o.type],outcome,cause,by:by?'player':'other',
    at:[o.x,o.y,o.z||0],pet:!!o.ref&&!o.ref.visitor,distance:Math.round(Math.hypot(o.x-x,o.y-y))}
  })
 }
 function hurt(o,mine,age,rifle=false,part=0,cut,heavy=false,by){
  if(o.ref&&!canHit(o.ref))return
  if((down.get(o.id)??-Infinity)>clock-age)return
  o=o.ref?o:o.kind?actors.find(v=>v.id===o.id)||o:readAnimals(o.id)[0]||o
  const [x,y]=alpine.local(s),src={x,y,z:c[21]+1.72-(s.crouch||0)}
  if(cut&&!rifle){
   const key=o.kind?personKey(o):o.ref?.id||o.ref?.cutKey||o.id
   rememberCut(key,+!!o.kind,cut,age)
  }
  if(!o.kind){
   if(attack?.id===o.id){attack=null;scanAt=clock+.42}
   if(age<.68)m.animalReaction?.(o.ref?.id||o.ref?.cutKey||o.id,livingNow()-age,o.x-x,o.y-y,0,rifle?1:.83)
  }
  if(age<1.3)respond(src,o)
  const visitor=o.ref?.visitor&&!chase()
  const injuries=o.ref?labWounds:wounds
  const max=maxHealth(o),record=(visitor?o.ref.injury:injuries.get(o.id))||{hp:max,condition:things.whole(planOf(o))}
  // In a shared world everybody's sword is the plain one, so all agree.
  by??=rifle?things.hit('rifle'):mine&&!online()&&state.hand===1?bladeBlow(heavy):things.hit('sword',heavy?1.75:1)
  // How much of a blow this kind gets (`effects` in its record).
  const share=o.kind?1:effects.passes('damage',null,lifeProfiles[o.type]?.effects)
  if(share!==1)by={...by,force:by.force*share}
  const hit=share?things.harm(planOf(o),record.condition,part,by,max):{name:'Not hurt',lost:0,broke:false}
  record.hp=Math.max(0,record.hp-hit.lost)
  const health=record.hp
  if(!o.ref&&!o.kind){
   if(mine&&traits[o.type]?.bold)record.angry=clock+Math.max(0,18-age)
   m.injury?.(o.id,health>0?mobility(o,record.condition):1)
  }
  if(mine)hitUntil=hands+.18
  if(mine&&audio)trailSound('stone',1.37)
  // Whoever strikes one answers to its group.
  const turned=!o.kind&&mine&&(!o.ref||o.ref.wildAgent)&&m.rouse?.(o.ref?.id||o.id,x,y,+(health<=0))||0
  const stand=turned?' · '+turned+' of the group '+(turned>1?'defend':'defends')+' it':''
  if(!o.kind&&age<4)animalReport(o,health>0?'hurt':'killed',rifle?'rifle':'blade',mine)
  if(health>0){
   if(visitor)o.ref.injury=record
   else injuries.set(o.id,record)
   if(mine)notify((o.kind?characters.name(o.id,o.kind):species[o.type])+' · '+hit.name+(hit.broke?' ruined':'')+' · '+health+' / '+max+' HP'+stand)
   return
  }
  injuries.delete(o.id)
  if(mine)globalThis.marketTrip?.incident('casualty')
  if(flags.falls&&age<2)fall(o,src).fatalInjury=rifle?'Longshot wound':'Combat wounds'
  if(visitor){
   o.ref.down=true
   spawnLife.remove(o.ref.id)
   if(mine)notify(species[o.type]+' defeated'+stand)
   return
  }
  if(o.ref){
   o.ref.down=true;scared.add(o.ref)
   if(mine){
    groupType=o.type;hitUntil=hands+.18
    if(rifle){points+=100;notify('+100  ·  '+chaseText())}
    else notify('Companion down · Reset in Dev lab')
   }
   return
  }
  if(o.kind){
   const t=traitsOf(o)
   down.set(o.id,clock-age+t.rest)
   const who=guards.get(o.id);if(who)who.angry=0
   if(mine)notify(characters.name(o.id,o.kind)+(t.fight?.when==='near'?' defeated':' is out of breath · Resting'))
  }else{
   if(!online())globalThis.wildlifeClock?.died?.(o,'Hunted')
   const life=flags.falls&&!online()?1e9:150
   down.set(o.id,clock-age+life);if(age<life)m.defeat(o.id,livingNow()+life-age)
   if(mine)notify(species[o.type]+' defeated'+(part===6?' · Heart':'')+stand)
   if(mine&&o.type===0)complete(1,'Wild red deer taken')
  }
 }
 if(typeof liveWorld!=='undefined'){
  liveWorld.on(10,(a,event)=>{
   if(!a||!m||!online())return
   const [,kind,key,type,x,y,z,k,heading,vx,vy,vz,critical,hx,hy]=a
   const id=kind?[kind,hx,hy].join(':'):key
   if(kind&&!characters.find(id))return
   crash({id,kind,type,x,y,z,k,a:heading},vx,vy,vz,!!critical,event.age,event.mine)
  })
  liveWorld.on(8,(a,event)=>{
   if(a&&!event.mine&&event.age<2)respond({x:a[1],y:a[2],z:a[3],ship:a[4]})
  })
  liveWorld.on(2,(a,event)=>{
   if(!a){attack=null;syncCuts();resetExperiments();wounds.clear();guards.clear();down.clear();clock=hands=0;grace=scanAt=-1;spawn=null;swing=-2;lastWound=-10;struck=true;lastSearch=-3;return}
   const [,kind,id,type,x,y]=a
   if(a[7]===2){
    const b=bodies.find(b=>b.id===id&&!b.kind&&!b.patient)
    if(b)strikeBody(b,a.slice(8),event.age)
    return
   }
   hurt({id:kind?[kind,x,y].join(':'):id,kind,type,x,y},event.mine&&event.age<4,event.age,a[7]===1,a[6]||0,[14,16].includes(a.length)?a.slice(8):null,a[7]===3)
  })
  liveWorld.on(3,(a,event)=>{
   if(!a||event.mine||event.age>4||!enabled()||state.quest?.goal!==a[1])return
   const [x,y]=alpine.local(s)
   if(Math.hypot(x-a[2],y-a[3])>100)return
   if(goals[a[1]].task==='fetch'){state.full=true;state.source=goals[a[1]].basin??m.region(a[2],a[3])}
   assisting=true;complete(a[1],'Completed with your crew');assisting=false
  })
 }
 // Called exactly once per new crater, never while loading or undoing
 // the terrain journal. Native colonies independently test the same
 // footprint on habitat admission and against their last live position.
 function impact(x,y,r){
  if(!m||!(r>0))return
  function hit(o){
   if(!(Math.hypot(o.x-x,o.y-y)<r-(o.windHeight||0)))return false
   const z=o.visualZ??o.z
   return !Number.isFinite(z)||m.ceiling(o.x,o.y,z)>=9999||m.buriedDepth(o.x,o.y,z)<1
  }
  if(typeof spawnLife!=='undefined')spawnLife.impact?.(hit)
  for(const o of actors)if(hit(o))down.set(o.id,clock+traitsOf(o).rest)
  // Use the existing opt-in policy for owned companions. As with other
  // Dev lab hits, a reset restores the original bonded pet.
  if(chase())for(const {ref} of party){
   if(ref.visitor||ref.down||ref===s.riding?.animal||!hit(ref))continue
   ref.down=true;scared.add(ref)
  }
  for(let i=bodies.length-1;i>=0;i--){
   const b=bodies[i]
   if(b.patient?.pet||!hit(b))continue
   bodies.splice(i,1)
  }
 }
 function blast(amount,name='Blast'){
  playerHit(amount,0,name)
 }
 function kit(){
  // A borrowed look rides in the fraction of the tool number, which older
  // pages and the server ignore. They show the person made from the name.
  const look=globalThis.pilotStyle===11?characters.sign(globalThis.pilotLook)/16384:0
  // Friends see the longsword by a smaller fraction still.
  return [(state.hand>=10?0:slot(state.hand)+1)+look+(long&&state.hand===1?.25/16384:0),state.armor+8*(look?0:globalThis.pilotStyle||0)+(globalThis.pilotSkin||0)/16,Math.max(0,1-Math.abs(hands-swing-.22)*4),s.tilt||0,+fieldcraft.lit,state.hp]
 }
 // Explicit targeting actions take precedence. Every other hand can
 // harvest a specific prop. Bare terrain remains a valid brush/seed target.
 function harvest(commit){
  if(!enabled()||s.scoped||saw&&state.hand===0||[14,16,18,19,20].includes(state.hand)||!globalThis.garden?.walking&&
     (ignite||state.hand===10||inspecting()||state.hand===6&&spade===2&&forge.grade?.picking))return
  const material=!globalThis.garden?.walking&&[-1,0,1,3,5].includes(state.hand)
  if(typeof fieldcraft!=='undefined')return fieldcraft.harvestTarget?.(commit,material)
 }
 function autoEquip(){
  const target=harvest(true)
  if(!target)return false
  if(target.hand!==state.hand||globalThis.garden?.walking)select(target.hand)
  return true
 }
 const wraps=new Set(Array.isArray(state.wraps)?state.wraps.filter(id=>Number.isInteger(id)&&id>0).slice(-4096):[])
 function syncWraps(){
  if(!m?.animalWraps)return
  const a=new Uint32Array(m.memory.buffer,m.animalWraps(),4097)
  a[0]=wraps.size;a.set(Array.from(wraps).sort((a,b)=>a-b),1)
 }
 function bandage(id,on){
  if(!Number.isInteger(id)||!id)return
  if(on)wraps.add(id);else wraps.delete(id)
  if(wraps.size>4096)wraps.delete(wraps.values().next().value)
  state.wraps=Array.from(wraps);syncWraps();save()
 }
 // Phone and field card use the same body geometry as the gameplay ray.
 function scanAnimal(p){
  if(!m||!p?.basis||p.trip||p.body)return
  const [u,v]=alpine.local(p),[a,b,h]=p.shoulder||[0,0,0]
  const x=u+a,y=v+b,z=alpine.height(p)+p.h+h,ray=p.basis[2]
  let best=60,hit
  function test(o,fallen){
   if(o.kind||!species[o.type]||Math.hypot(o.x-x,o.y-y)>best+4)return
   if(!fallen&&(o.ref?.down||down.get(o.id)>clock))return
   const d=fallen?proneHit(o,x,y,z,ray):regionHit(o,x,y,z,ray)?.d
   if(d>0&&d<best){best=d;hit={o,fallen}}
  }
  for(const o of bodies)test(o,true)
  for(const o of globalThis.fieldItems?.groundBodies?.()||[])test(o,true)
  const kill=globalThis.wildlifeClock?.carcass?.(m)
  if(kill)test(kill,true)
  for(const o of readAnimals())test(o,false)
  for(const o of party)test(o,false)
  if(!hit)return
  for(let d=.3;d<best-.14;d+=.32){
   const i=x+d*ray[0],j=y+d*ray[1],k=z+d*ray[2]
   if(k<sightGround(i,j)||m.solidAt(Math.floor(i),Math.floor(j),Math.floor(k)))return
  }
  const {o,fallen}=hit,id=o.ref?.wildAgent?o.ref.id:o.id,title=globalThis.wildTraits?.of(o)?.label||species[o.type]
  const loss=globalThis.wildlifeClock?.loss?.(id)
  if(fallen){
   const cause=o.patient?'Injured · '+(o.patient.critical?'Critical':'Recovering'):
    o.cause||loss?.cause||o.fatalInjury||'Cause unknown'
   const lines=[cause]
   if(Number.isFinite(loss?.day))lines.push('Day '+Math.floor(loss.day))
   if(Number.isFinite(loss?.hungry))lines.push('At death · Food '+percent(1-loss.hungry)+' · Water '+percent(1-loss.dry))
   return {o,fallen,title:title+(o.patient?' · Down':' · Dead'),lines}
  }
  function percent(n){return Number.isFinite(n)?Math.round(100*Math.max(0,Math.min(1,n)))+'%':'—'}
  function where(i,j){
   const dx=i-o.x,dy=j-o.y,r=Math.hypot(dx,dy)
   if(r<.6)return 'here'
   return r.toFixed(1)+' m '+['N','NE','E','SE','S','SW','W','NW'][(Math.round(Math.atan2(dx,dy)*4/Math.PI)+8)%8]
  }
  const ptr=(!o.ref||o.ref.wildAgent)&&m.wildCondition?.(id)
  const [hunger,thirst,ill]=ptr?new Float32Array(m.memory.buffer,ptr,3):[o.ref?.hunger,o.ref?.thirst,0]
  const address=(!o.ref||o.ref.wildAgent)&&m.wildPlan?.(id)
  const plan=address?new Float32Array(m.memory.buffer,address,12):[]
  const [diet,fx,fy,wet,wx,wy,home,hx,hy,energy,action,prey]=plan
  const vital=globalThis.wildlifeClock?.vitals?.(id),record=o.ref?.injury||(o.ref?labWounds:wounds).get(o.id)
  const health=Math.min(record?record.hp/maxHealth(o):1,vital?.health??1,1-ill)
  const type=lifeProfiles[o.type]
  const wanted=(type.eats||[]).join(' or ')||'food'
  const state=['Resting','Exploring','Eating','Returning home','Fleeing','Sheltering','Watching','Stalking','Chasing','Regrouping','Investigating','Recovering','Travelling','Sniffing','Charging','Competing','Feeding','Seeking water','Drinking','Swimming to shore'][action]
  const named=n=>{const w=globalThis.wildMotives?.meal(o.type,n)||'food';return w[0].toUpperCase()+w.slice(1)},meal=!diet?'':diet===5?species[prey]:named(diet)
  const lines=[(state||'Companion')+' · Health '+percent(health),'Fullness '+percent(1-hunger)+' · Water '+percent(1-thirst)]
  const urgency=thirst>.7?'Water critical':thirst>.4?'Very thirsty':hunger>.7?'Very hungry':hunger>.5?'Hungry':thirst>.2?'Thirsty':''
  if(type.breath)lines.push([urgency,'Breathes '+type.breath,type.habitatType,vital?.age!=null?(vital.age*type.lifeYears).toFixed(1)+' yr':''].filter(Boolean).join(' · '))
  const lean=address&&m.wildNature?.(id,o.type)
  if(lean){
   const [bold,play,watch,escape]=new Float32Array(m.memory.buffer,lean,4)
   const fury=m.wildFury?.(id)??0
   const nature=[bold>.66?'Bold':bold<.33?'Timid':'Steady',fury>.6?'fierce':fury>.35?'quick to fight':fury<.12&&'gentle',play>.3&&'playful',watch>.3&&'watchful',
    ['','darts when chased','hides when scared','stands its ground'][escape]].filter(Boolean)
   lines.push('Nature · '+nature.join(', '))
  }
  const agenda=address&&globalThis.wildMotives?.of(id)
  if(agenda)lines.push(agenda.heading,...agenda.missions.slice(0,4).map((q,i)=>(i+1)+' '+q.text+' · '+q.strength))
  if(address)lines.push('Energy '+percent(energy),'Food · '+(meal?meal+' '+where(fx,fy):'Seeking '+wanted),
   'Water · '+(wet?where(wx,wy):'No known source'),'Home · '+(home?type.home+' '+where(hx,hy):'Unsettled'))
  else if(o.ref){
   const food=m.wildForage?.(o.x,o.y,o.type,hunger||0)
   lines.push('Food · '+(food?named(food)+' here':wanted))
   if(o.ref.waterStop)lines.push('Water · '+where(o.ref.waterStop.x,o.ref.waterStop.y))
  }
  return {o,fallen,title,lines}
 }
 // Anyone and anything else in front of the player, from its card.
 function assessThing(){
  const [x,y]=alpine.local(s),ray=[c[13],c[14],c[15]],z=c[21]+1.72+(s.jump||0)-(s.crouch||0)
  let best=8,who
  for(const o of actors){
   if(down.get(o.id)>clock)continue
   const d=regionHit(o,x,y,z,ray,best)?.d
   if(d<best){best=d;who=o}
  }
  const loose=who?null:globalThis.fieldItems?.aimed,car=who||loose||typeof buggy==='undefined'?null:buggy.nearby(),taxi=who||loose||car?null:globalThis.routines?.aimed([x,y,z],ray,12)?.rig
  const show=(kind,o,key,here,state,meters=()=>[])=>fieldCheck.open(kind+'/'+key,()=>here()?{x:(at=things.card(kind,o()).at)[0],y:at[1],z:at[2]}:null,()=>{
   const card=things.card(kind,o())
   return card&&{kind:{person:'Person',item:'Thing',vehicle:'Vehicle'}[kind],title:card.name,state:state(card),meters:meters(card),details:things.lines(card)}
  })
  let at
  if(who){
   const now=()=>actors.find(o=>o.id===who.id)||who
   return show('person',()=>({...now(),z:now().z+1.2}),who.id,()=>actors.some(o=>o.id===who.id),()=>now().mode==='flee'?'Running away':'Doing well',()=>{
    const max=maxHealth(who),hp=wounds.get(who.id)?.hp??max
    return [['health','Health',hp/max,hp+' / '+max+' HP']]
   })
  }
  if(loose?.kind)return show('item',()=>loose,loose.kind+'/'+loose.x+'/'+loose.y,()=>globalThis.fieldItems.aimed===loose,()=>'Can be picked up')
  if(taxi)return show('vehicle',()=>taxi,'city/'+taxi.routine,()=>routines.close.includes(taxi),v=>v.note,v=>[['health','Condition',v.condition,'']])
  if(car)return show('vehicle',()=>car,car.id||car.rover.kind,()=>buggy.nearby()===car,v=>v.note||'Ready to drive',v=>[['health','Condition',v.condition,'']])
  return false
 }
 function assess(){
  if(!enabled()||paused||panel||s.riding||fieldcraft.placing||!globalThis.fieldCheck)return false
  const body=typeof view==='function'&&scanAnimal(view(s))
  if(body?.fallen){
   const o=body.o
   return fieldCheck.open('remains/'+o.id,()=>bodies.includes(o)||globalThis.fieldItems?.groundBodies?.().includes(o)||globalThis.wildlifeClock?.carcass?.(m)?.id===o.id?
    {x:o.x,y:o.y,z:o.z+.27*o.scale}:null,
    ()=>({kind:'Wildlife',title:body.title,state:body.lines[0],meters:[],details:[...body.lines.slice(1),things.weight(things.mass('animal',o))]}))
  }
  const focus=typeof companions!=='undefined'&&companions.inspectAim?.(),p=focus?.animal
  if(!p){
   if(globalThis.garden?.track?.())return true
   if(fieldCheck.active)return fieldCheck.close()
   if(assessThing())return true
   if(typeof view==='function'&&globalThis.tracks?.check(view(s),m))return true
   return fieldcraft.checkMaterial?.()||false
  }
  const id=focus.id
  const locate=()=>{
   if(p.down||down.get(id)>clock)return
   if(!p.visitor||Number.isFinite(p.visualZ))return {x:p.x,y:p.y,z:p.visualZ+.69*p.scale}
   return readAnimals(id)[0]
  }
  return fieldCheck.open('animal/'+(id||p.combatKey),locate,initial=>{
   const ptr=p.visitor&&m.animalAssessment?.(id)
   const f=ptr?new Float32Array(m.memory.buffer,ptr,10):null
   let picture
   if(initial){
    picture=document.createElement('div');picture.className='portrait'
    picture.style.backgroundPosition=(p.type%12)*100/11+'% '+Math.floor(p.type/12)*100/11+'%'
   }
   const record=p.injury||labWounds.get(p.combatKey)||wounds.get(id),max=maxHealth(p),hp=record?.hp??max
   const vital=p.visitor&&globalThis.wildlifeClock?.vitals?.(id)
   const range=p.visitor&&m.wildRanges?.(id)
   const nearest=range&&new Float32Array(m.memory.buffer,range,2)
   const resource=i=>nearest?nearest[i]<0?' · Searching':' · '+nearest[i].toFixed(1)+' m away':''
   const hunger=f?.[0]??p.hunger,thirst=f?.[1]??p.thirst
   const ago=n=>!(n>=0)?'Unknown':n<3?'Just now':n<60?Math.floor(n)+'s ago':Math.floor(n/60)+' min ago'
   const hurt=things.hurt(planOf(p),record?.condition)
   const status=hp<max*.25?'Critical':hp<max?'Injured':f?.[2]>.25?'Weak':thirst>.7?'Urgent water':thirst>.4?'Very thirsty':hunger>.5?'Needs food':thirst>.2?'Thirsty':f||!p.visitor?'Doing well':'Watching…'
   const family=f?.[7]?'Parent nearby':f?.[8]?f[8]+' young nearby':f?.[9]?'With group':''
   const agenda=p.visitor&&globalThis.wildMotives?.of(id)
   const told=globalThis.lore?.get(species[p.type]);if(!told)globalThis.lore?.load()
   return {lore:told?told.group+'. '+told.special:'',kind:p.visitor?'Wildlife':'Companion',title:focus.name,state:status,picture,agenda,meters:[
    ['health','Health',Math.min(hp/max,vital?.health??1),hurt.length?hurt.join(', '):vital?Math.round(100*vital.health)+'% condition':hp+' / '+max+' HP'],
    ['food',hunger>.92?'Starving':hunger>.65?'Hungry':'Fullness',1-hunger,'Last meal · '+ago(f?.[3]??livingNow()-p.lastMeal)+resource(0)],
    ['water',thirst>.2?'Thirsty':'Hydration',1-thirst,'Last drink · '+ago(f?.[4]??livingNow()-p.lastDrink)+resource(1)]],
    details:[things.weight(things.mass('animal',p)),lifeProfiles[p.type]?.eats?'Eats '+lifeProfiles[p.type].eats.join(', '):'',p.visitor&&m.wildFury?(n=>'Aggression '+Math.round(n*100)+'%')(m.wildFury(id)):'',globalThis.wildTraits?.of(p)?.note||(f?(f[5]?'Young':'Adult'):''),family,wraps.has(id)?'Bandaged':''],
    remove:wraps.has(id)?()=>bandage(id,false):null}
  })
 }
 const toolPace=()=>state.hand===5&&globalThis.toolCare?.pace('pick')||1
 function action(repeat=false,trigger=false){
  if(state.hand===14&&handActive()){if(!repeat)select(14);return true}
  if(state.hand===16&&handActive()){if(!repeat)pocketPhone.use();return true}
  if(state.hand===20&&handActive()){if(!repeat)eventViewer.step();return true}
  if(beaming())return repeat||(lodestone.holding?lodestone.letGo():lodestone.tap())
  if(rodOut())return true
  if(globalThis.garden?.walking){garden.work();return true}
  if(!enabled())return false
  if(!repeat&&globalThis.fieldItems?.primary?.())return true
  if(typeof fieldcraft!=='undefined'&&fieldcraft.seated)return fieldcraft.beamKey('Enter')
  if(inspecting()){compare=!compare;shovelHint();return true}
  if(state.hand===6&&spade===2&&forge.grade?.picking){forge.workShovel('Level',true);return true}
  // Empty hands look at things closely, unless the phone's button has just
  // offered to chop or mine what is there.
  if(state.hand<0&&!(globalThis.phoneScreen?.on&&harvest(false))&&assess())return true
  const prone=repeat||state.hand===1&&bodyAim(...alpine.local(s))
  if(!prone&&!saw&&punchFox())return true
  if(!prone)autoEquip()
  // Empty hands stay empty unless there is something to chop or mine.
  if(state.hand<0)return true
  if(typeof fieldcraft!=='undefined')fieldcraft.stow?.()
  if(state.hand===11){spawnLife.hatch(eggType);return true}
  if(state.hand===10)return fieldcraft.bindAction()
  if(state.hand===8){
   fieldcraft.removeTarget()
   return true
  }
  if(state.hand===9){handlers.Digit0();return true}
  if(state.hand>=5){
   if(aerial()){
    if(hands-swing>=.16){
     swing=hands;struck=true;stroke=null
     fieldcraft.swish();fieldcraft.useCraft(6,spadeModes[spade])
    }
    return true
   }
   if(hands-swing>.46/toolPace()){
    swing=hands;struck=true
    if(state.hand!==5)fieldcraft.swish();else if(audio)trailSound('swing',.95,null,null,.07/toolPace())
    if(state.hand===6)stroke={player:s,mode:spadeModes[spade]}
    else fieldcraft.useCraft(state.hand,sling?'Sling':'Place')
   }
   return true
  }
  if(state.hand===0)return false
  if(state.hand===4){
   // A game that listens for the trigger decides what leaves the barrel.
   if(globalThis.signals?.live('fire')){
    const [x,y]=alpine.local(s)
    signals.report('fire',()=>({by:'player',at:[x,y,c[21]+1.72+(s.jump||0)-(s.crouch||0)],ray:[c[13],c[14],c[15]]}))
   }else giants.fire()
   return true
  }
  if(state.hand===1){
   if(!trigger&&hands-swing>(windup?.span||.49)+.32*clumsy())swordSwing(lightStyle(),s)
  }else if(state.hand===2){
   swing=hands;struck=true
   if(state.full){
    if(waterLab.spill()){
     state.full=false;state.source=0
     if(taskOf(state.quest)==='fetch'){state.quest.ready=false;delete state.quest.note;trackReset()}
     save();refresh()
    }
    return true
   }
   const area=gatherWater(...alpine.local(s)),q=state.quest
   if(!area)notify('Stand at an open freshwater bank or in the shallows')
   else{
    state.full=true;state.source=area
    if(taskOf(q)==='fetch'&&!q.ready&&matches(goals[q.goal],area))complete(q.goal,'Water from '+where(area))
    else{save();refresh();notify('Tin filled · 12 L · Use again to pour')}
   }
  }else if(ignite)fieldcraft.ignite()
  else fieldcraft.key('KeyT')
  return true
 }
 function press(source='pointer'){
  if(globalThis.games&&!games.allows('use'))return !!games.primary?.()
  if([14,16,20].includes(state.hand)&&handActive())return action()
  if(beaming())return lodestone.press(source)
  if(rodOut())return !s.swim&&!s.wings&&!!globalThis.fishing?.press(source)
  if(globalThis.garden?.walking){garden.press(source);return true}
  if(globalThis.fieldItems?.primary?.())return true
  // Clear and Drill take what is marked. They never swap to an axe or pick.
  if(state.hand===8&&(erasing()||beamModes[beamMode]==='Drill'||!autoEquip()))return fireBeam(source)
  if(holding?.source===source)return true
  const single=inspecting()||state.hand===6&&spade===2&&forge.grade?.picking
  const used=action(false,true)
  // Capture the auto-equipped tool after the first press. The repeat
  // cannot switch tools, activate a table, toggle light or pour water.
  if(!used&&state.hand===0)return fieldcraft.holdAxe?.(source)||false
  if(used&&!single&&[1,4,5,6].includes(state.hand)&&!fieldcraft.seated&&!punch)
   holding={owner:s,source,hand:state.hand,...(state.hand===1?{start:hands,armed:true,yaw:s.yaw,tilt:s.tilt}:{})}
  return used
 }
 // Lifting the thumb that walks must not end what another finger holds down.
 let finger=null
 use.addEventListener?.('pointerdown',e=>{finger=e.pointerId})
 for(const event of ['pointerup','pointercancel','blur'])globalThis.addEventListener?.(event,e=>{
  if(event!=='blur'&&finger!=null&&e?.pointerId!==finger)return
  finger=null
  stopBeam(event==='blur'?null:'pointer',event==='pointerup')
  if(typeof fieldcraft!=='undefined')fieldcraft.releaseAxe?.('pointer')
 })
 globalThis.addEventListener?.('keyup',e=>{if(e.code==='KeyX')stopBeam('key')})
 function keyDown(k){
  if(!enabled())return false
  if(state.hand===14&&handActive()&&(k==='KeyX'||k==='Escape'))return action()
  if(state.hand===20&&handActive()&&(k==='KeyX'||k==='Escape')){if(k==='KeyX')action();else select(20);return true}
  if(state.hand===16&&handActive()&&(k==='KeyX'?action():pocketPhone.key(k)))return true
  if(beaming()&&lodestone.key(k))return true
  if((k==='Enter'||k==='KeyX')&&globalThis.fieldItems?.primary?.())return true
  if((k==='BracketLeft'||k==='BracketRight')&&resizeShovel(k==='BracketLeft'?-1:1))return true
  if(k==='Enter'&&typeof fieldcraft!=='undefined'&&fieldcraft.seated)return fieldcraft.beamKey(k)
  if(state.hand===8&&k==='KeyX')return beam?.source==='key'||press('key')
  if(state.hand===8&&k==='Backspace'){forge.undo(beamMode?'beam':'remove');return true}
  if(k==='Enter'&&state.hand!==0&&typeof fieldcraft!=='undefined'&&fieldcraft.beamKey?.(k))return true
  if(state.hand===10){
   if(k==='KeyG')return fieldcraft.bindAction('mode')
   if(k==='KeyV')return fieldcraft.bindAction('ends')
   if(['KeyB','KeyX','Enter'].includes(k))return fieldcraft.bindAction('enter')
   if(k==='Backspace')return fieldcraft.bindAction('back')
   if(k==='Escape')return fieldcraft.bindAction('done')
  }
  if(k==='KeyX'&&state.hand===0&&!saw&&punchFox())return true
  if(state.hand===0&&typeof fieldcraft!=='undefined'&&fieldcraft.beamKey?.(k,k==='KeyF'&&fieldcraft.target?.wood?.placed))return true
  if(/^Digit[1-9]$/.test(k)){
   // 7 is an old shortcut for the laser brushes. 8 empties the hands.
   const key=+k[5]-1
   if(key===7)select(-1)
   else select(key===6&&state.hand===6?8:key)
   return true
  }
  if(state.hand===4&&typeof giants!=='undefined'&&giants.key(k))return true
  if(k==='KeyF'&&(globalThis.gear?.collect()||takeReading()))return true
  if(k==='KeyF'&&nearest){converse();return true}
  // Lifting never depends on the tool in hand. The axe comes out for wood.
  if(k==='KeyF'&&typeof fieldcraft!=='undefined'&&fieldcraft.padMove?.())return true
  if(k==='KeyV'&&typeof handlers!=='undefined'){handlers.KeyV();return true}
  if(k==='KeyZ')refresh()
  return k==='KeyX'&&press('key')
 }
 function surveyReady(q,x,y){
  if(taskOf(q)!=='survey'||q.ready||!enabled()||s.climb||s.jump>.06||s.falling||s.skid)return false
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
  const eye=c[21]+1.72+(s.jump||0)-(s.crouch||0)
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
  if(hands-lastSearch>.22||lastSearch===-3||previous!==s||(target?.type!==undefined&&distance(target,x,y)>200)){
   target=aim(q,x,y);lastSearch=hands
  }
  if(!q.ready&&observed(g)&&foot)observe(q,x,y,dt)
  if(!target&&q.ready)target=aim(q,x,y)
  way.hidden=false
  way.firstChild.hidden=!target
  if(!target){
   way.lastChild.textContent=g.task==='fetch'?'No open bank · Try another river':'No fresh tracks · Searching'
   return
  }
  const d=distance(target,x,y)
  let label=target.name
  if(foot&&!q.ready&&g.task==='survey'&&d<=target.radius){
   if(surveyReady(q,x,y)){
    talk.hidden=false;talk.textContent='Take reading · '+(typeof pad!=='undefined'&&pad.using?pad.legend('Y'):'F')
    label='Survey point'
   }else label='Stand on the ground'
  }
  if(foot&&!q.ready&&observed(g)&&watchTime>0)label='Observing · '+Math.floor(50*watchTime)+'%'
  way.firstChild.style.transform='rotate('+(Math.atan2(target.x-x,target.y-y)-s.yaw)+'rad)'
  way.lastChild.textContent=label+' · '+formatRange(d)
 }
 // Pose the held tool. Out of reach of the ground it rests in the hand.
 function wield(resting){
  c[248]=state.hand===6?10:sling?12:[10,14,20].includes(state.hand)?0:state.hand<5?state.hand+1:state.hand+2
  globalThis.instruments?.equip(m,state.hand===6?spade:state.hand===8?[5,0,8,6,7][beamMode]:-1,!!beam&&!resting)
  c[249]=resting?1:sat((hands-swing)*toolPace()/.49)
  if(state.hand===18){c[248]=17;c[249]=1;globalThis.instruments?.equip(m,-1,lodestone.holding)}
  if(state.hand===16){c[248]=16;c[249]=1;globalThis.pocketPhone?.frame(m)}
  if(state.hand===19){c[248]=18;c[249]=1}
  c[250]=state.hand===11?eggType:state.hand===1?0:+state.full
  m.longBlade?.(+(long&&state.hand===1))
  if(state.hand===1&&!resting)bladeFrame()
  c[182]=+(state.hand===0)
 }
 // Busy with something other than their own day.
 const strangers=new Set()
 function occupied(id){
  const o=guards.get(id)
  return down.get(id)>clock||!!o&&(o.until>clock||o.avoidCar>clock||o.angry>clock||!!o.follows)
 }
 function frame(p,x,y){
  const on=enabled()&&!panel&&!p.sitting
  tray.hidden=use.hidden=!on
  hp.hidden=!on||state.hp===100
  talk.hidden=way.hidden=true
  if(globalThis.gear?.frame(on,x,y,c[21])){
   talk.hidden=false;talk.textContent='Open cave chest · '+(typeof pad!=='undefined'&&pad.using?pad.legend('Y'):'F')
  }
  c[247]=c[248]=0;nearest=null
  const wide=on&&!!aerial()
  if(holding&&(!on||paused||holding.owner!==s||holding.hand!==state.hand||fieldcraft.placing||
    fieldcraft.seated||globalThis.garden?.walking||globalThis.fieldItems?.priority||document.hidden))holding=null
  if(beam){
   if(!on||paused||s!==beam.owner||state.hand!==8||document.hidden)stopBeam()
  }
  const controller=typeof pad!=='undefined'&&pad.using
  const leveling=on&&state.hand===6&&spade===2
  const cutting=on&&state.hand===8&&beamModes[beamMode]==='Trench'
  $('gradeControls').hidden=$('gradeMode').hidden=!leveling&&!cutting
  $('dryBank').style.display=cutting?'none':''
  if(cutting)$('gradeMode').textContent=(controller?'→ ':'L · ')+forge.trench.label
  if(leveling)$('dryBank').setAttribute?.('aria-pressed',String(forge.grade.mode===4))
  if(leveling){
   const text=(controller?'→ ':'L · ')+forge.grade.label
   if($('gradeMode').textContent!==text)$('gradeMode').textContent=text
  }
  const sized=wide||leveling||on&&state.hand===8
  if(sizing.hidden===sized||lastPad!==controller||lastBeamMode!==beamMode){lastBeamMode=beamMode;sizing.hidden=!sized;if(sized)showSize()}
  if(lastWide!==wide||lastPad!==controller){
   lastWide=wide;lastPad=controller
   if(on&&state.hand===6){readAt=-1;shovelHint()}
  }
  if(!m||p.h>320||p.body!==(globalThis.groundId||0)){
   if(m&&on)wield(true)
   watchTime=0;return
  }
  const dt=previous===s?Math.max(0,Math.min(.4,livingNow()-lastTime)):0
  if(previous!==s){attack=null;swing=-2;struck=true;trackReset();key=null;previous=s}
  if(typeof room!=='undefined'&&room&&joined){
   const instant=liveWorld.now()
   if(Math.abs(instant-clock)>5){
    const jump=instant-clock
    for(const [id,value] of down)down.set(id,value+jump)
    swing=-2;lastSearch=-3;struck=true
   }
   clock=instant
  }else clock+=dt
  lastTime=livingNow();hands+=previousHands==null?0:Math.max(0,Math.min(.25,s.time-previousHands));previousHands=s.time
  if(on&&!paused&&s.walk&&!s.trip&&!s.exitHop){
   if(!spawn&&Number.isFinite(s.lat+s.lon+s.yaw)&&!s.wings&&!s.swim)spawn={lat:s.lat,lon:s.lon,yaw:s.yaw}
   if(dt>0)danger(x,y)
  }else{attack=null;menace=0}
  locate(x,y)
  if(on){
   if(holding&&holding.hand!==1)action(true)
   if(state.hand===6&&spade===1)checkDam(x,y,wide)
   wield()
   if(state.hand===5)toolHint(fieldcraft.rockHint)
   if(state.hand===18){toolHint(lodestone.hint());const word=lodestone.holding?'Let go':'Grab';if(use.textContent!==word)use.textContent=word}
   if(state.hand===19){
    globalThis.fishing?.frame(m,c,!s.swim&&!s.wings&&!panel)
    toolHint(globalThis.fishing?.hint()||'')
    if(use.textContent!==(globalThis.fishing?.verb()||'Cast'))use.textContent=(globalThis.fishing?.verb()||'Cast')
   }
   if(state.hand)$('chop').hidden=true
  }
  makeRoom(dt)
  let count=0,rangerSlot=-1;actors=[]
  actorKeys?.fill(0)
  const crowd=globalThis.routines?.crowd(x,y,(a,b)=>m.footing(a,b,m.terrainLevel(a,b)+.5),dt,occupied)||[],gone=new Set(strangers)
  strangers.clear()
  for(const item of crowd.length?sites.concat(crowd):sites){
   if(item.routine!=null){
    strangers.add(item.id);gone.delete(item.id)
    // Far away their day alone says where they are.
    if(item.far>=120&&!occupied(item.id))guards.delete(item.id)
   }
   // Someone who was led away is where they walked to, not at home.
   const d=distance(guards.get(item.id)||item,x,y)
   if(d>310)guards.delete(item.id)
   if(d>310||down.get(item.id)>clock||globalThis.fieldItems?.treating?.(item.id)||count>=64)continue
   // Beyond 120 m people stand at home, unless something is under way.
   let o=item,motion=item.gait||0
   if(d<120||guards.has(item.id)){
    o=resident(item,x,y)
    motion=live(o,item,x,y,dt,count,on)
   }
   if(item.kind>=3){
    if(typeof blowLoose==='function'&&(o.windHeight||alpine.airMoving||globalThis.slides?.moving||d<120&&m.waterDepth(o.x,o.y)>.25)){
     o=resident(item,x,y)
     if(blowLoose(o,dt,m,o.z,things.mass('person',o)))o.z=m.elevation(o.x,o.y)
    }
    actors.push(o)
    if(!(traitsOf(o).fight?.when==='near')&&!(o.angry>clock)&&distance(o,x,y)<3.7&&Math.abs(o.z-c[21])<2.5&&(!nearest||d<distance(nearest,x,y))){nearest=o;rangerSlot=count}
   }
   const yaw=o.facing??Math.atan2(y-o.y,x-o.x)
   o.renderYaw=yaw
   // Ease only the rendered stride. Contacts and steering still stop
   // immediately, including when a ranger yields or a patrol turns.
   o.gait=(o.gait||0)+(motion-(o.gait||0))*(1-Math.exp(-dt*16))
   if(actorKeys&&o.kind>=3)actorKeys[count]=personKey(o)
   if(phases)phases[count]=o.phase||0
   if(wears)wears[count]=item.look
   scene.set([o.kind,o.x,o.y,o.z-(o.sunk||0)+(o.windHeight||0),yaw,o.gait,o.x-Math.fround(o.x),o.y-Math.fround(o.y)],count++*8)
  }
  for(const id of gone)if(!occupied(id))guards.delete(id)
  for(let i=bodies.length-1;i>=0;i--){
   const b=bodies[i]
   if(!b.kind)continue
   if(!(down.get(b.id)>clock)){bodies.splice(i,1);continue}
   if(actorKeys)actorKeys[count]=personKey(b)
   if(count<64&&wears)wears[count]=characters.find(b.id)?.look||0
   if(count<64&&distance(b,x,y)<154)
    scene.set([b.kind,b.x,b.y,b.z,b.a,-Math.max(.001,b.roll),b.x-Math.fround(b.x),b.y-Math.fround(b.y)],count++*8)
  }
  for(const o of globalThis.fieldItems?.people||[]){
   if(count<64&&wears)wears[count]=characters.find(o.id)?.look||0
   if(count<64)scene.set([o.kind,o.x,o.y,o.z,o.a,-1.54,o.x-Math.fround(o.x),o.y-Math.fround(o.y)],count++*8)
  }
  count=troupe(x,y,count)
  m.targetRanger?.(on&&nearest&&(typeof earthBoot==='undefined'||earthBoot.state.highlight!==false)?rangerSlot:-1)
  c[247]=count
  const prompt=on&&state.hand<=1&&!punch&&foxInReach()!=null
  if(prompt!==foxPrompt){
   foxPrompt=prompt
   if(prompt)use.textContent='Punch'
   else refresh()
  }
  if(!on||punch&&(punch.player!==s||hands-swing>=.49||hands<swing))punch=null
  if(!on){stroke=null;struck=true;watchTime=0;return}
  if(punch){
   c[248]=14;c[182]=0
   if(!punch.hit&&hands-swing>=.164){
    punch.hit=true
    if(foxInReach(punch.target)!=null){
     hitUntil=hands+.18;companions.foxCall()
    }
   }
  }
  if(stroke&&hands-swing>=.18){
   const hit=stroke;stroke=null
   if(hit.player===s&&state.hand===6&&hands-swing<.8)fieldcraft.useCraft(6,hit.mode)
  }
  if(!struck){
   if(state.hand!==1||windup?.owner!==s||paused)struck=true
   else if(hands-swing>=windup.span*(.164/.49)){
    const before=hitUntil
    struck=true;strike(x,y,windup.style===2)
    if(hitUntil!==before)globalThis.toolCare?.use('sword')
   }
  }
  if(nearest&&!globalThis.mounts?.active){
   talk.hidden=false;talk.textContent='Talk to '+nearest.name+' · '+(typeof pad!=='undefined'&&pad.using?pad.legend('Y'):'F')
  }
  navigate(x,y,dt,true)
 }
 // The bright arc behind the blade: where its outer half really was in the last
 // moments, so it belongs to the sword from either camera.
 let cuts=[],bladeAt=-1
 function drawCut(){
  const seen=s.walk&&state.hand===1&&!hidden&&!paused&&!panel&&m.bladeOnScreen&&new Float32Array(m.memory.buffer,m.bladeOnScreen(),5)
  const phase=c[249],mark=.164/.49
  if(!seen||!(phase>mark*.45&&phase<.75)){cuts=[];return}
  if(seen[4]!==bladeAt){bladeAt=seen[4];cuts.push({at:hands,p:[...seen.slice(0,4)]})}
  cuts=cuts.filter(q=>hands-q.at<.11)
  if(cuts.length<2)return
  const heavy=c[250]>2||long
  ctx.save();ctx.fillStyle=heavy?'#ffe3ae':'#d8f3ff'
  for(let i=1;i<cuts.length;i++){
   const a=cuts[i-1],b=cuts[i],before=cuts[i-2]||a,after=cuts[i+1]||b
   // Between two pictures the point runs on a curve, not on a chord.
   const bend=k=>(a.p[k]+b.p[k])*.75-(before.p[k]+after.p[k])*.25
   const far=Math.hypot(b.p[2]-a.p[2],b.p[3]-a.p[3])
   ctx.globalAlpha=(heavy?.34:.26)*Math.min(1,far*9)*(1-(hands-a.at)/.11)
   if(!(ctx.globalAlpha>.01))continue
   ctx.beginPath();ctx.moveTo(a.p[0]*W,a.p[1]*H);ctx.lineTo(a.p[2]*W,a.p[3]*H)
   ctx.quadraticCurveTo(bend(2)*W,bend(3)*H,b.p[2]*W,b.p[3]*H)
   ctx.lineTo(b.p[0]*W,b.p[1]*H);ctx.closePath();ctx.fill()
  }
  ctx.restore()
 }
 function draw(p){
  drawCut()
  if(!s.walk)way.hidden=true
  if(!s.walk&&!s.trip&&!s.homing&&!s.auto&&!s.launch&&s.body===(globalThis.groundId||0)&&s.h<10000&&!p.mirror&&m&&state.quest){
   // Keep guidance visible when flying between reserves. The ground
   // engine can be paused here, so do not use a stale animal sighting.
   if(s.h>=310){
    clock+=Math.max(0,Math.min(.4,livingNow()-lastTime));lastTime=livingNow()
   }
   navigate(...alpine.local(s),0,false)
  }
  const prompt=$('contextAction')
  let name='',actions=[],animal=0,slot=0,lift=''
  const gamepad=pad.using
  if(enabled()&&!hidden&&!panel&&!paused&&!s.riding&&talk.hidden&&
     typeof fieldcraft!=='undefined'&&!fieldcraft.placing&&!fieldcraft.binding&&!fieldcraft.seated&&
     typeof companions!=='undefined'&&companions.inspectAim){
   const focus=companions.inspectAim(),resource=harvest(false),site=fieldcraft.siteHint
   if(focus&&!fieldcraft.canMove){
    animal=focus.id
    if(!animal&&focus.slot!=null)slot=focus.slot+1
    name=focus.name
    if(focus.animal)actions.push([gamepad?pad.legend('R3'):'Shift + I','Check'])
    if(focus.ride)actions.push([gamepad?pad.legend('Y'):'Y','Ride'])
    if(focus.select&&(!gamepad||!fieldcraft.joining&&!aerial()&&!fieldcraft.removing))
     actions.push([gamepad?'↑':mobileDisplay?'Tap':'L + click',focus.select])
   }else if(resource){
    name=resource.name
    actions.push([gamepad?pad.legend('RT'):mobileDisplay?'Tap':'Click or X',resource.verb])
   }else if(site&&!ignite&&!fieldcraft.removing&&!fieldcraft.canMove){
    name=site.ore?['Copper','Iron','Quartz'][site.ore-1]:site.rock?'Rock':'Bush'
    const equipped=site.rock?state.hand===5:state.hand===0
    actions.push([equipped?(gamepad?pad.legend('RT'):'Click'):gamepad?pad.legend('LB / RB'):site.rock?'6':'1',
     equipped?(site.rock?'Mine':'Clear'):site.rock?'Pickaxe':'Axe'])
   }
   lift=state.hand!==0&&fieldcraft.liftable
   if(lift&&!actions.length){
    name=lift
    actions.push([gamepad?pad.legend('Y'):mobileDisplay?'Tap':'F','Pick up'])
   }
   if(foxPrompt)actions.push([mobileDisplay?'Tap Punch':gamepad?pad.legend('RT'):'Click or X','Send pets home'])
  }
  // Prints and droppings answer when nothing standing does.
  const sign=!actions.length&&enabled()&&!hidden&&!panel&&!paused&&!s.riding&&talk.hidden&&!fieldcraft.placing&&!fieldcraft.binding&&!fieldcraft.seated&&
   !globalThis.fieldCheck?.active&&globalThis.tracks?.aim(p,m)
  if(sign){name=tracks.label(sign);actions=[[gamepad?pad.legend('R3'):'Shift + I','Check']]}
  const loose=globalThis.fieldItems
  if(loose?.label&&enabled()&&!hidden&&!panel&&!paused){
   name=loose.title;animal=slot=0
   actions=[[gamepad?pad.legend('A'):mobileDisplay?'Tap':'Enter',loose.label]]
   if(loose.canTake)actions.push([gamepad?pad.legend('Y'):mobileDisplay?'Tap':'Y','Pick up'])
  }
  // A crop answers only when nothing else is in reach.
  const crop=(!actions.length||sign)&&enabled()&&!hidden&&!panel&&!paused&&talk.hidden&&!fieldcraft.placing&&!fieldcraft.binding&&!fieldcraft.seated&&
   !globalThis.garden?.walking&&globalThis.farmland?.target
  if(crop){
   name=crop.name+(crop.count?' · '+crop.count+' picked':'')
   actions=[[gamepad?pad.legend('Y'):mobileDisplay?'Tap':'F','Pick']]
  }
  const critter=!actions.length&&enabled()&&!hidden&&!panel&&!paused&&talk.hidden&&!fieldcraft.placing&&!fieldcraft.binding&&globalThis.townland?.target
  if(critter){
   name=critter.name
   actions=[[gamepad?pad.legend('Y'):mobileDisplay?'Tap':'F','Take home']]
  }
  const rideable=enabled()&&!hidden&&!paused&&!panel&&typeof buggy!=='undefined'&&buggy.nearby?.()
  if(rideable&&!loose?.canTake){
   name=buggy.label(rideable)
   actions=[[gamepad?pad.legend('Y'):'Y','Get in']]
  }
  // The last claim on the button: something big enough to climb on.
  // A game with buttons of its own offers its boats there (games.js).
  const byGame=globalThis.games?.penned&&games.offers.some(o=>o.id==='steer'||o.id==='letgo')
  const host=!actions.length&&!name&&(enabled()||s.climb&&!s.climb.mount)&&!hidden&&!panel&&!paused&&talk.hidden&&!facingShip(s)&&!byGame&&globalThis.mounts?.target()
  if(host){
   name=host.name
   actions=host.far?[]:[[gamepad?pad.legend('Y'):mobileDisplay?'Tap':'Y',host.steers?'Steer':things.steered(host.kind)&&host.kind!=='actor'?'Drive':things.beast(host.kind,host)?'Ride':'Climb on']]
  }
  if(host?.ask)actions.push([gamepad?'↑':mobileDisplay?'Tap':'F',host.ask.label])
  globalThis.mounts?.show?.(host)
  // The same buttons get you off a mount or to its next place.
  // A phone has no keys for that, so there they stay on the screen.
  const mounted=globalThis.mounts?.active,own={'Climb on':()=>mounts.press(),Steer:()=>mounts.press(),Drive:()=>mounts.press()}
  if(host?.ask)own[host.ask.label]=()=>mounts.ask()
  if(mounted){
   name='';actions=[]
   if(mobileDisplay&&!gamepad&&!panel){
    if(mounts.driving)for(const [label,kind] of ['sweep','both'].filter(kind=>mounts.words()[kind]).map(kind=>{const w=mounts.words()[kind];return [w[0].toUpperCase()+w.slice(1),kind]})){actions.push(['',label]);own[label]=()=>mounts.strike(kind)}
    if(!byGame){actions.push(['','Get off']);own['Get off']=()=>mounts.off()}
   }
  }
  prompt.classList.toggle('mountActions',!!(host||mounted))
  const tint=!globalThis.clearHands?.on&&(typeof earthBoot==='undefined'||earthBoot.state?.highlight!==false)
  m?.targetAnimal?.(tint?animal:0,tint?slot:0)
  const signature=name+'|'+actions.join('|')
  const hold=globalThis.aimDock?.hold(prompt,actions.length?signature:'',
   hidden||paused||!!panel||!enabled()||!!fieldcraft.placing||!!fieldcraft.binding)
  if(!hold&&prompt.dataset.actions!==signature){
   prompt.dataset.actions=signature
   prompt.textContent=''
   if(name){const title=document.createElement('strong');title.textContent=name;prompt.append(title)}
   for(const [key,label] of actions){
    const ride=label==='Ride',select=label==='Adopt'||label==='Collect'
    const row=document.createElement(ride||select||label==='Get in'||(host||mounted)&&own[label]||label==='Pick'||label==='Take home'||label==='Check'||label===loose?.label||(loose?.canTake||lift)&&label==='Pick up'?'button':'span'),cap=document.createElement('kbd')
    cap.textContent=key
    row.append(...key?[cap]:[],' '+label)
    if(label===loose?.label)row.onclick=()=>loose.use()
    if(loose?.canTake&&label==='Pick up')row.onclick=()=>loose.take()
    else if(lift&&label==='Pick up')row.onclick=()=>fieldcraft.padMove()
    if(label==='Pick')row.onclick=()=>farmland.use('tap')
    if(label==='Take home')row.onclick=()=>townland.use()
    if((host||mounted)&&own[label])row.onclick=own[label]
    if(label==='Get in')row.onclick=()=>buggy.board()
    if(label==='Check')row.onclick=assess
    if(ride){row.className='rideAction';row.onclick=()=>host?mounts.press():companions.quickRide()}
    if(select)row.onclick=()=>{
     companions.arm(true)
     companions.pointer({button:0,clientX:innerWidth/2,clientY:innerHeight/2,preventDefault(){}})
     companions.arm(false)
    }
    prompt.append(row)
   }
  }
  if(!hold)prompt.hidden=!actions.length
  if(!enabled()||hidden||panel)return
  const [x,y]=alpine.local(p)
  if(typeof spawnLife!=='undefined')spawnLife.drawEgg?.(p,x,y,c[21],state.hand===11?eggType:-1)
  if(flags.tag&&marked&&!online()){
   const v=readAnimals(marked)[0]
   if(v){
    const pt=pointInView(p,v.x-x,v.y-y,v.z+1.2-c[21]-p.h)
    const side=Math.sin(Math.atan2(v.x-x,v.y-y)-s.yaw)>0?'→ ':'← '
    tag(pt?.[0]??W*.5,pt?.[1]??H*.29,(pt?'':side)+species[v.type]+' · '+Math.ceil(distance(v,x,y))+' m','#adffe8')
   }
  }
  for(const o of actors){
   const d=distance(o,x,y)
   // On a phone and in a crowd only the closest have a name, until something is up.
   if(d>(globalThis.phoneScreen?.on?5:o.routine!=null&&!o.mode&&!wounds.has(o.id)?6:32)||d<1||Math.abs(o.z-c[21]-p.h)>32||!clear(o,x,y))continue
   const pt=pointInView(p,o.x-x,o.y-y,o.z+2.17*(o.tall||1)-c[21]-p.h)
   if(!pt||pt[1]<86*dpr)continue
   const foe=traitsOf(o).fight?.when==='near'||o.angry>clock
   let label=o.name+(o.mode?' · '+o.mode:o.title?'  ·  '+o.title:'')
   if(wounds.has(o.id))label+='  '+wounds.get(o.id).hp+' HP'
   tag(pt[0],pt[1],label,foe?'#ffac92':'#ffde8f')
  }
  if(hands<hitUntil){
   ctx.save();ctx.strokeStyle='#fff2be';ctx.lineWidth=2*dpr;ctx.translate(W/2,H/2)
   for(let j=0;j<4;j++){ctx.rotate(Math.PI/2);ctx.beginPath();ctx.moveTo(6,6);ctx.lineTo(13,13);ctx.stroke()}
   ctx.restore()
  }
 }
 return {flush:save,attach,frame,draw,key:keyDown,get tinFull(){return !!state.full},fillTin(){
  if(state.full)return false
  state.full=true;state.source=-1;save();refresh();return true
 },toolBadge,saveRemains,restoreRemains,meets,take,loose,collapse,impact,guideJobs,preview,stand,refreshBelt,guide,autoEquip,get threat(){return enabled()?menace:0},get reach(){return harvest(false)},get hand(){return state.hand},get beaming(){return beaming()},scanAnimal,assess,mauled,noticeBody,calendar,reborn,noise,nudge,knock,people:()=>actors.map(({kind,id,x,y,z,tall,name,mode,wants})=>({kind,id,x,y,z,tall,name,mode,wants,charisma:traitsOf({kind,id}).charisma,down:down.get(id)>clock})),nearby:()=>m?readAnimals().concat(party.map(o=>o.ref?.wildAgent?{...o,id:o.ref.id,ref:null}:o)):[],eventHit:playerHit,get gait(){return mobility({kind:1},state.condition)},eat(){repair(25);save();refresh()},get phone(){return state.hand===14&&handActive()},get pocket(){return state.hand===16&&handActive()},get viewer(){return state.hand===20&&handActive()},get saw(){return saw&&state.hand===0&&handActive()},get selected(){return state.hand===11?previousHand:saw&&state.hand===0?15:long&&state.hand===1?17:state.hand},get chase(){return chase()},chaseText,option,listMember,beginParty,populate,vehicleStep,wake,reportShot,captureAllowed,action,press,resizeShovel,get sizeKind(){return sizeKind()},fireBeam,stopBeam,get beamMode(){return beamModes[beamMode]},get firing(){return !!beam},get drilling(){return !!beam&&beamModes[beamMode]==='Drill'},get sweeping(){return !!beam&&(beamModes[beamMode]==='Drill'||s.time-beam.at>.18)},get aerial(){return aerial()},refresh,kit,blast,select,cycle,get equipped(){return equippedSlot()},get setting(){return handActive()?setting():''},get canFarm(){return canFarm()},claim,shoot,inFront,sightRange,get pickaxe(){return handActive()&&state.hand===5},get rod(){return rodOut()},get removing(){return handActive()&&state.hand===8},get binding(){return handActive()&&state.hand===10},get axe(){return handActive()&&state.hand===0},get tin(){return handActive()&&state.hand===2},get handTorch(){return handActive()&&state.hand===3},get igniting(){return handActive()&&state.hand===3&&ignite},get sling(){return sling},get torchTool(){return handActive()&&state.hand===7},get editView(){return inspecting()&&compare},get spadeMode(){return handActive()&&state.hand===6?spadeModes[spade]:null},get spawnEgg(){return handActive()&&state.hand===11},get rifle(){return state.hand===4&&handActive()},wield,hide(flying){tray.hidden=!(flying&&enabled()&&!panel);$('contextAction').hidden=$('gradeControls').hidden=$('gradeMode').hidden=sizing.hidden=use.hidden=talk.hidden=way.hidden=hp.hidden=true}}
})()
