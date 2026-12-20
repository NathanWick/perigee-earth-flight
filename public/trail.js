// Personal expedition progress is independent of the shared building journal.
const trail=(()=>{
 const store='perigee.rangers.1',gear=['Axe','Sword','Water tin','Torch','Longshot','Pickaxe','Shovel','Place torch','Arc beam','Flight pack','Binding tool'],parts=['Helm','Vest','Boots']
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
  {job:0,title:'Water for the camp',action:'Fill water tin',request:'The cooking pot is empty. Bring back fresh water from a river or the desert oasis. Leave the salt water in the lagoon.'},
  {job:1,title:'A hunter’s trail',type:0,action:'Hunt red deer',request:'The camp needs venison. Follow a wild red deer and take it with your sword or Longshot. Leave the tame ones alone.'},
  {job:2,title:'Above Pinecrest',site:0,action:'Survey the summit',request:'We need the height of the ridge north of the manor. Get your boots on the North summit and take a reading.'},
  {job:1,title:'Along the shallows',type:17,action:'Watch a flamingo',request:'I’m keeping a count of the birds at Rosewater Delta. Get a clear look at a wild flamingo without hurting it.'},
  {job:1,title:'Prairie watch',type:2,action:'Watch a bison',request:'The bison move across Thunder Prairie. See how close you can get to one without disturbing the herd.'},
  {job:1,title:'At the treeline',type:1,action:'Watch an elk',request:'I’ve seen elk come down from the woods. See if you can spot one of the wild ones from the trail.'},
  {job:2,title:'Above the bend',site:1,action:'Survey the overlook',request:'The river cuts deep into Ember Canyon. Take a reading from the sandstone overlook on the east bank.'},
  {job:2,title:'The ice line',site:4,action:'Survey the gorge',request:'We need another reading above the ice at Frostcut Gorge. Stand at the trailhead on the rim.'},
  {job:0,title:'Oasis water',basin:7,action:'Sample the oasis',request:'The trail crew needs a water sample from the oasis at Mirage Springs. Fill your water tin there.'}
 ]
 const where=i=>i===-1?'Underground spring':reserves[i][0]
 const surveySite=i=>i?{name:where(i),x:reserves[i][2],y:reserves[i][3],radius:12}:northSummit
 const observed=g=>g.job===1&&g.type!==0
 const matches=(g,area)=>!g.basin||area===g.basin
 const state={hand:-1,crowns:[],armor:0,hp:100,full:false,done:[0,0,0],quest:null}
 try{Object.assign(state,JSON.parse((globalThis.worldVault||localStorage).getItem(store)||'{}'))}catch{}
 let eggType=-1,previousHand=-1
 const save=()=>{try{(globalThis.worldVault||localStorage).setItem(store,JSON.stringify(state.hand===11?{...state,hand:previousHand}:state))}catch{notify('Expedition progress could not be saved')}}
 // Keep rewards, full water tins, equipment, crowns and ready turn-ins.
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
 'M5 27 20 10M9 5Q20 4 27 20L18 12Z',
 'M7 26 20 13M19 14 16 9 25 4 29 8 24 16Z',
 'M15 27h3V15h-3ZM12 13Q8 10 16 2Q26 13 20 13ZM6 25h6m-3-3v6',
 'M3 22 12 13l7 7-9 9-2-5ZM11 10l3-3 11 11-3 3ZM19 11l9-9m-6 12 7-5m-13-1 5-6',
 'M10 8h12v17H10ZM6 9h4v12H4ZM22 9h4l2 12h-6ZM12 26v4m8-4v4']
 const html=(tag,id,host,content='')=>{const el=document.createElement(tag);el.id=id;el.innerHTML=content;host.append(el);return el}
 const hud=$('hud'),tray=html('div','belt',hud),talk=html('button','interact',$('pilot')),way=html('div','questArrow',hud,'<i>↑</i><span></span>'),use=html('button','useItem',hud),hp=html('div','vitals',hud)
 const sheet=html('dialog','ranger',document.body,'<small></small><h2></h2><p></p><div id="jobInfo"></div><div class="pay">Reward · 3 logs and full health</div><div class="jobButtons"><button id="takeJob"></button><button id="otherJob"></button><button id="later">Close</button></div>')
 const gearBox=html('div','outfit',$('trailBag'))
 $('trailBag').querySelector('h2').after(gearBox)
 const story=html('div','mission',gearBox),arm=html('div','armorSlots',gearBox)
 const icons=arts.map((path,i)=>'<svg viewBox="0 0 32 32" aria-hidden="true"><path d="'+path+'"/></svg><small>'+('1234567890'[i])+'</small>')
 icons.push('<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 15l6-6M7 11l-2 2a4.25 4.25 0 0 0 6 6l2-2m-2-10 2-2a4.25 4.25 0 1 1 6 6l-2 2"/></svg><span>Bind</span>')
 icons.push('<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c-4 0-8 8-8 12a8 8 0 0 0 16 0c0-4-4-12-8-12Z"/><g fill="currentColor" stroke="none"><circle cx="11" cy="8" r="2"/><circle cx="15" cy="14" r="2.4"/><circle cx="9" cy="17" r="1.6"/></g></svg><span>Eggs</span>')
 const enabled=()=>s.walk&&!s.trip&&!s.body&&!s.riding
 let m,c,scene,wild,field,waterCache,watchTime=0,watchId=0,nearest,target,sites=[],actors=[],key='',lastTime=0,clock=0,swing=-2,struck=true,hitUntil=0,lastWound=-10,lastSearch=-3,previous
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
   if(r.mode==='flee'||r.down){r.mode='rest';r.gx=r.x;r.gy=r.y;r.wait=s.time+.24;r.aim=r.a;r.pace=r.motion=0}
   delete r.fright;r.down=false
  }
  for(let i=bodies.length-1;i>=0;i--)if(bodies[i].ref)bodies.splice(i,1)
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
    animalMotion.init(p,49080+i,s.time,3,6);pack.push(p)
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
  const [x,y]=alpine.local(s),z=c[21]+1.72+(s.jump||0)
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
    if(m.footing(px,py,pz+.02)>pz-.01||m.ceiling(px,py,pz)<pz+.015||m.petTrunk?.(px,py,.015))return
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
  if(clock-swing>.49){
   swing=clock;struck=true;stroke=null;punch={target,player:s}
   fieldcraft.releaseAxe?.();fieldcraft.stow?.();fieldcraft.swish()
  }
  return true
 }
 function listMember(r,owner){
  if(owner<0&&owner!==-5&&isFox(r.type)&&!r.down)foxes.push(r)
  if((owner===-1||owner===-4)&&r.house==null&&!r.down&&Number.isFinite(r.x)){
   if(!r.combatKey)r.combatKey='local/'+(++serial)
   party.push({ref:r,id:r.combatKey,x:r.x,y:r.y,z:r.visualZ+r.scale*.69,type:r.type,k:r.scale,a:r.a})
  }
 }
 function beginParty(){party.length=foxes.length=0}
 function populate(x,y,dt,push,follow){
  if(online()&&(points||pack.length||labWounds.size))restoreParty()
  if(!online()&&s.walk)for(let i=0;i<pack.length;i++){
   const r=pack[i];if(r.down)continue
   follow(r,i,x,y,s,dt,false);push(r,-1)
  }
  globalThis.fieldItems?.populate(m,bodies,x,y,push)
  const terrainRev=bodies.length?m.worldRevision():0
  for(const b of bodies){
   if(b.ref&&online())continue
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
      const slope=Math.hypot(gx,gy),speed=Math.hypot(b.vx,b.vy)
      sliding=slope>(speed>.09?.255:.36)&&slope<6
      const g=9.81/(1+slope*slope)
      if(sliding){b.vx-=gx*g*h;b.vy-=gy*g*h}
      const drag=Math.max(0,1-h*(sliding?.245*g:4.6)/Math.max(.0001,Math.hypot(b.vx,b.vy))-.17*h)
      b.vx*=drag;b.vy*=drag
      b.vz=Math.min(0,b.vx*gx+b.vy*gy)
     }
     const fx=b.x+h*b.vx,fy=b.y+h*b.vy
     const next=m.footing(fx,fy,b.z+.35)
     if(next<b.z+.22&&m.ceiling(fx,fy,next)>next+.58*b.scale){
      b.x=fx;b.y=fy;b.base=next
     }else b.vx=b.vy=0
     b.vz-=9.81*h;b.z+=b.vz*h
     if(b.z<=b.base&&b.vz<-.95){
      // A short, damped hinge impulse travels into the limbs on contact.
      b.kick=Math.min(1,b.kick+Math.min(14,-b.vz)*.069)
      b.spin+=Math.min(1.4,-b.vz*.17)*(1-b.roll/1.54)
     }
     b.kick*=Math.exp(-h*5.2);b.age+=h
     if(contact&&Math.abs(b.z-b.base)<.08){b.z=b.base;b.vz=0}
     b.spin+=(11*Math.cos(b.roll)/Math.max(.48,b.scale)-2.7*b.spin)*h
     b.roll+=b.spin*h
     if(b.roll>1.54){b.roll=1.54;b.spin*=-.14}
     if(b.z<=b.base){
      b.z=b.base;b.vz=b.vz< -1?-b.vz*.15:0
      if(!sliding&&b.kick<.01&&b.roll>1.51&&Math.abs(b.spin)<.18&&Math.hypot(b.vx,b.vy,b.vz)<.06)b.asleep=true
     }
    }
   }
   b.glance=b.side*b.roll;b.graze=Math.min(1,b.roll*.69);b.visualZ=b.z
   b.motion=b.asleep?0:b.kick*Math.sin(b.age*19)
   if(!b.kind&&distance(b,x,y)<154)push(b,-5)
  }
 }
 function fall(o,src){
  const a=o.a??o.facing??0,k=o.k||1,dir=Math.atan2(o.y-src.y,o.x-src.x)
  const base=m.footing(o.x,o.y,o.z+.25)
  const v=Math.min(4.2,1.9/Math.max(.42,k))+(o.ref?.pace||0)*.33
  if(bodies.length>=128){
   const old=bodies.shift()
   if(!old.ref){m.revive(old.id);down.delete(old.id)}
  }
  bodies.push({...o,scale:k,base,phase:o.ref?.phase||0,color:0,resident:true,motion:0,age:0,kick:.8,revision:m.worldRevision(),stamp:s.time,
   z:Math.max(base,o.z-.69*k),vx:v*Math.cos(dir),vy:v*Math.sin(dir),vz:.46,roll:0,spin:1.52,side:Math.sin(dir-a)>0?-1:1,a})
 }
 // At distant longitudes a rounded chart sample can be a metre
 // from the ray. Use the same interpolated ground as walking wildlife.
 function sightGround(x,y){
  return m.walkHeight&&Math.max(Math.abs(x),Math.abs(y))>=524288?m.walkHeight(x,y):m.terrainLevel(x,y)
 }
 function sees(o,v,d){
  const n=Math.max(2,Math.ceil(d*1.6)),z=o.z+(o.kind?1.55:.23),h=v.z+(v.kind?1.12:0)
  for(let i=1;i<n;i++){
   const f=i/n,x=mix(o.x,v.x,f),y=mix(o.y,v.y,f),a=mix(z,h,f)
   if(sightGround(x,y)>a||m.solidAt(Math.floor(x),Math.floor(y),Math.floor(a)))return false
  }
  return true
 }
 function respond(src,victim){
  const sound=!victim
  const alarm=!!victim?.ref&&chase()
  if((sound?flags.sound:flags.fear||flags.falls||alarm)&&(!sound||Math.abs(src.z-c[21])<190)){
   const list=readAnimals().concat(party)
   for(const o of list){
    if(o.ref?.down||down.get(o.id)>clock)continue
    const direct=victim&&o.id===victim.id
    const p=victim||src,d=Math.hypot(p.x-o.x,p.y-o.y,p.z-o.z)
    const group=victim&&victim.ref&&o.ref&&o.type===victim.type
    if(sound?d>(src.ship?175:106):!direct&&!(group&&alarm)&&(!flags.fear||d>36||!sees(o,p,d)))continue
    const severity=direct?3:sound?1:2
    const origin=!direct&&victim&&!group?victim:src
    if(o.ref){
     const r=o.ref
     if(r.fright?.end>s.time&&r.fright.severity>severity)continue
     const dir=Math.atan2(o.y-origin.y,o.x-origin.x)+.97*((r.temper??.5)-.5)
     const rush=group&&alarm
     const range=rush?34+9*(r.temper??.5):severity===1?16:27
     if(rush)r.mode='flee'
     r.fright={severity,rush,end:s.time+(rush?7.8:sound?2.75:4.8),x:o.x+range*Math.cos(dir),y:o.y+range*Math.sin(dir),dir,kick:direct?.21:0}
     r.bypass=r.route=null;r.planAt=s.time;scared.add(r)
    }else m.startle(o.id,origin.x,origin.y,severity,o.k||1)
   }
  }
  if(flags.people)for(const o of actors){
   const p=victim||src,d=distance(o,p.x,p.y)
   if(o===victim||victim?.id===o.id)alertActor(o,src,4)
   else if(sound?Math.hypot(d,o.z-p.z)<88:d<34&&sees(o,p,d))alertActor(o,src,sound?2:3)
  }
 }
 function reportShot(x,y,z,ship){
  const src={x,y,z,ship}
  respond(src)
  if(online()&&(flags.sound||flags.people))liveWorld.post([8,x,y,z,+ship])
 }
 function alertActor(o,src,rank,direct=false){
  if(o.until>clock&&o.rank>=rank)return
  const brave=o.resolve,armed=o.kind===3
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
    if(Math.abs(h-z)>.59||m.ceiling(x,y,h)<h+1.87||m.petTrunk(x,y,.31))break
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
  let travel=0
  const gap=a=>Math.atan2(Math.sin(a),Math.cos(a))
  const clearStep=(a,b)=>{
   const z=m.footing(a,b,o.z+.53)
   return Math.abs(z-o.z)<.54&&m.ceiling(a,b,z)>z+1.82&&!m.petTrunk(a,b,.23)?z:null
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
   const target=Math.min(pace,Math.sqrt(10*d))*Math.max(.14,Math.cos(turn))
   o.speed=(o.speed||0)+Math.max(-7*h,Math.min(5.6*h,target-(o.speed||0)))
   const step=Math.min(d,h*o.speed)
   const x=o.x+step*Math.cos(direction),y=o.y+step*Math.sin(direction),z=clearStep(x,y)
   if(z==null){o.speed=0;break}
   o.x=x;o.y=y;o.z=z;travel+=step
  }
  o.phase=((o.phase||0)+travel*4.25)%TAU
  return dt?Math.min(1,travel/(dt*2.45)):0
 }
 function think(o,item,x,y,dt,index){
  const d=distance(o,x,y),src={x,y,z:c[21]+1.72+(s.jump||0)}
  if(state.hand===4&&enabled()&&!panel&&d<32&&d>.35){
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
  const active=o.until>clock
  if(!active){o.mode='';o.rank=0}
  const retreat=active&&(o.mode==='Retreating'||o.mode==='Taking cover')
  if(retreat&&d<3.5&&clock>=(o.planAt||0)&&
     (distance(o,o.gx,o.gy)<1.3||(o.gx-o.x)*(o.x-x)+(o.gy-o.y)*(o.y-y)<0||!o.speed)){
   const rank=o.rank
   o.until=0;alertActor(o,src,rank,true);o.planAt=clock+.45
  }
  // An idle sentinel has a separate patrol goal. Never integrate both.
  const moving=!active&&o.kind===3?0:walkActor(o,active?o.gx:item.x,active?o.gy:item.y,
   !active?1.55:retreat?3.35+.34*o.resolve:1.6,dt)
  if(!moving&&!(o.kind===3&&!active)){
   const angle=Math.atan2(y-o.y,x-o.x)-o.facing
   o.facing+=Math.atan2(Math.sin(angle),Math.cos(angle))*(1-Math.exp(-dt*6))
  }
  const wave=!active&&o.kind!==3&&d<5&&d>1.5&&clock%9<1.45
  const pose=[o.mode==='Hands up',wave||o.mode==='Warning',active&&!moving&&o.rank>=2]
  for(let i=0;i<3;i++){const j=index*3+i;gestures[j]+=(+pose[i]-gestures[j])*(1-Math.exp(-dt*9))}
  return moving
 }
 function combatants(){
  const list=actors.concat(readAnimals()).filter(o=>!(down.get(o.id)>clock))
  if(!online()&&flags.risk)for(const o of party)if(!o.ref.down)list.push(o)
  return list
 }
 function captureAllowed(id,x,y){
  if(!flags.tag||online())return true
  if(marked===id&&distance({x,y},...alpine.local(s))<=6){marked=null;return true}
  notify('Mark with Longshot, then L + click within 6 m');return false
 }
 let bound=false
 function attach(mesh,config){
  if(!bound&&typeof fieldcraft!=='undefined'){fieldcraft.axeButton?.(use,action);bound=true}
  dims=new Float32Array(mesh.memory.buffer,mesh.trailSizes(),4096)
  wildOffset=mesh.trailOffsets?new Float32Array(mesh.memory.buffer,mesh.trailOffsets(),4096):new Float32Array(4096)
  phases=mesh.trailPhases?new Float32Array(mesh.memory.buffer,mesh.trailPhases(),64):null
  gestures=new Float32Array(mesh.memory.buffer,mesh.trailGestures(),192)
  m=mesh;c=config;scene=new Float32Array(m.memory.buffer,m.trailObjects(),512)
  key=null;waterCache=null;field=new Float32Array(m.memory.buffer,m.fieldPoint(),3)
  wild=new DataView(m.memory.buffer,m.trailTargets(),2048*20)
 }
 const spadeModes=['Dig','Fill','Level','Dev','Cavern']
 let compare=true
 const inspecting=()=>enabled()&&state.hand===6&&spadeModes[spade]==='Dev'
 let ignite=false,sling=false,beamMode=0
 let spade=state.shovel===3&&state.inspect?3:[0,1,2].includes(state.shovel)?state.shovel:0,stroke=null,readAt=-1
 const aerial=()=>enabled()&&state.hand===6&&spade<3&&forge.aerial?.()
 let holding=null,lastWide=false,lastPad=false,beam=null
 function stopBeam(source){
  if(!source||beam?.source===source)beam=null
 }
 function fireBeam(source){
  if(state.hand!==8||!enabled()||paused||panel)return false
  if(fieldcraft.seated)return fieldcraft.beamKey('Enter')
  beam={source,owner:s,at:s.time}
  if(fieldcraft.removeTarget(false,true)==='joint')stopBeam()
  return true
 }
 function toolHint(text){
  const row=$('toolHint')
  if(row.textContent!==text)row.textContent=text
 }
 const sizing=$('shovelSize')
 function showSize(){
  const radius=forge.shovelRadius
  $('shovelRadius').textContent=radius+' m'
  $('shovelLess').disabled=radius===3
  $('shovelMore').disabled=radius===10
 }
 function resizeShovel(dir){
  if(!aerial()||paused||panel)return false
  forge.sizeShovel(dir)
  showSize()
  return true
 }
 $('shovelLess').onclick=()=>resizeShovel(-1)
 $('shovelMore').onclick=()=>resizeShovel(1)
 function shovelHint(line=''){
  const wide=aerial(),controller=typeof pad!=='undefined'&&pad.using
  if(inspecting()){
   const keys=controller?pad.legend('RT compare · LT mode'):'Click to compare · 7 mode'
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
  const action=wide?(controller?pad.legend('Hold RT · LT mode'):'Hold click · 7 mode'):
   controller?pad.legend('RT use · LT mode'):s.wings?'Click · 7 mode':'X use · 7 mode'
  const hint=spadeModes[spade]+' · '+action
  toolHint(line?line+'\n'+hint:hint)
  if(wide){
   showSize()
   $('shovelDown').textContent=controller?'↓':'['
   $('shovelUp').textContent=controller?'↑':']'
   $('radiusKey').textContent=controller?'D-pad':'Radius'
  }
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
 function refresh(){
  Array.from(tray.children).forEach((b,i)=>b.setAttribute('aria-pressed',String(state.hand===i)))
  use.textContent=['Chop','Swing',state.full?'Pour':'Fill','Torch','Fire','Mine',spadeModes[spade],sling?'Launch':'Place','Fire','Wings','Select','Hatch'][state.hand]||'Equip'
  if(state.hand===6){readAt=-1;shovelHint()}
  else if(state.hand===3){
   const using=typeof pad!=='undefined'&&pad.using
   toolHint(ignite?'Ignite · '+(using?pad.legend('RT burn · LT switch'):'Click or X to burn · 4 switch'):
    'Torch · '+(using?pad.legend('RT toggle · LT ignite mode'):'X toggle · 4 ignite mode'))
   if(ignite)use.textContent='Ignite'
  }
  else if(state.hand===7)toolHint((sling?'Torch sling · Aim a little high':'Place torch')+(typeof pad!=='undefined'&&pad.using?' · RT use   LT switch':' · X use   8 switch'))
  else if(state.hand===11)toolHint(species[eggType]+' egg · '+(pad.using?pad.legend('RT hatch · LT eggs'):mobileDisplay?'Tap Hatch':'Click or X to hatch'))
  else if(state.hand===2)toolHint(state.full?'Water tin · 12 L · X or RT to pour':'Water tin · Empty · X or RT near water')
  else toolHint('')
  for(let i=0;i<3;i++)arm.children[i].setAttribute('aria-pressed',String(!!(state.armor&(1<<i))))
  const q=state.quest
  story.textContent=(state.crowns?.length?'Giant crowns · '+state.crowns.length+' · '+state.crowns.at(-1).name+'\n':'')+'Health '+state.hp+' / 100   ·   Armor '+protection()+'%   ·   '+(state.full?'Full water tin':'Empty water tin')+'\n'+(q?goals[q.goal].title+' · '+rangers[q.job]+'\n'+(q.change?q.change+'\n':'')+directions(q):'Talk to Mira, Rowan or Ivo on Pinecrest Green.')+'\n'+state.done.reduce((a,b)=>a+b,0)+' quests completed'
  hp.textContent=state.hp+' HP  ·  '+protection()+'% armor'
 }
 function protection(){return (state.armor&1?12:0)+(state.armor&2?30:0)+(state.armor&4?13:0)}
 function cycle(dir){select(state.hand===11?(dir<0?10:0):(state.hand+dir+gear.length)%gear.length)}
 function select(i,chosen){
  if(i===11){
   if(!Number.isInteger(chosen)||!species[chosen])return
   if(state.hand!==11)previousHand=state.hand
   eggType=chosen
  }

  if(typeof fieldcraft!=='undefined')fieldcraft.stow?.()
  if((i===10||state.hand===10)&&typeof fieldcraft!=='undefined')fieldcraft.bindingChanged?.(i===10)
  if(typeof giants!=='undefined')giants.equip(i,state.hand)
  stroke=holding=beam=null
  if(typeof fieldcraft!=='undefined')fieldcraft.releaseAxe?.()
  ignite=i===3&&state.hand===3&&!ignite
  beamMode=i===8&&state.hand===8?(beamMode+1)%3:0
  sling=i===7&&state.hand===7&&!sling
  if(i===6){
   spade=spadeModes.includes(chosen)?spadeModes.indexOf(chosen):state.hand===6?(spade+1)%(s.wings?4:spadeModes.length):0
   compare=true
  }
  state.hand=i
  if(i===6){state.shovel=spade;state.inspect=spade===3;notify(['Dig · Look down for a shaft, up for steps','Fill · Add soil or backfill a hole','Level · Match the ground beneath your feet','Dev · Inspect changes without digging','Cavern · Underground only · Opens a 70 m chamber'][spade])}
  else if(!i)notify(typeof pad!=='undefined'&&pad.using?pad.legend('Axe · Hold RT to chop'):'Axe · Hold click or X to chop')
  else if(i===3&&!fieldcraft.lit)fieldcraft.key('KeyT')
  else if(i===7)notify(sling?'Torch sling · Aim at a wall or floor · 84 m range':'Place torch · Press again for sling')
  else if(i===8)notify(['Clear · Sweep objects or tap a joint','Dig · Cut soil, cave rock or trees','Raise · Build up open ground'][beamMode]+' · '+(typeof pad!=='undefined'&&pad.using?pad.legend('LT'):'9')+' to switch')
  else if(i===11)notify(species[eggType]+' spawn egg · Aim at open space')
  else if(i!==4&&i!==10)notify(gear[i]+(i<=1?'  ·  Click or X to swing':i===2?'  ·  Use at a water source':' equipped'))
  save();refresh()
 }
 icons.forEach((icon,i)=>{
  const b=html('button','tool'+i,tray,icon)
  if(i===11){
   b.title='Spawn eggs';b.setAttribute('aria-label',b.title)
   b.onclick=()=>{menu(true);playMenu.eggs()}
   return
  }
  b.title=gear[i]+' ('+(i===10?'Shift+B':'1234567890'[i])+')';b.setAttribute('aria-label',gear[i])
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
   if(below?m.scoopTinBelow(Math.floor(u),Math.floor(v),z+.05):m.scoopTin(Math.round(u),Math.round(v)))return -1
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
  if(q.ready)return {...(guards.get(residents[q.job].id)||residents[q.job]),name:'Return to '+rangers[q.job]}
  const g=goals[q.goal]
  if(g.job===0){
   const o=water(x,y,g.basin)
   if(!o)return null
   const near=s.walk&&distance(o,x,y)<6
   return {...o,name:near?(atWater(x,y)===o.area?'Fill water tin · 3 + X':'Approach the water'):where(o.area)+' · Water'}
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
  if(g.job===0)return (g.basin?where(g.basin):'Fresh water')+' · Stand at the bank, select the water tin with 3 and press X.'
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
     notify(supplied?'Tin ready · Talk to Mira':g.title)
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
   if(sightGround(a,b)>h||m.solidAt(Math.floor(a),Math.floor(b),Math.floor(h)))return false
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
  for(const o of combatants()){
   const v=[o.x-x,o.y-y,o.z+(o.kind?1.12:0)-z],d=dot(v,ray)
   if(d<.6||d>best||length3(add(v,ray,-d))>(o.kind?.87:.79))continue
   best=d;victim=o
  }
  if(!victim)return false
  for(let t=.5;t<best-.55;t+=.44){
   const u=x+t*ray[0],v=y+t*ray[1],h=z+t*ray[2]
   if(h<sightGround(u,v)||m.solidAt(Math.floor(u),Math.floor(v),Math.floor(h)))return false
  }
  if(!online()&&flags.tag&&!victim.kind){
   if(!victim.ref){marked=victim.id;notify('Tagged '+species[victim.type]+' · L + click within 6 m')}
   else notify('Capture mode · Aim at wild animals')
   return true
  }
  if(victim.ref){hurt(victim,true,0,true);return true}
  const site=sites.find(a=>a.id===victim.id)||victim
  liveWorld.post([2,victim.kind||0,victim.kind?0:victim.id,victim.type||0,site.x,site.y])
  hitUntil=clock+.18;return true
 }
 function strike(x,y){
  if(typeof giants!=='undefined'&&giants.slash())return
  let victim,best=Infinity
  const candidates=combatants()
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
  if(!victim.kind&&isFox(victim.type)&&typeof companions!=='undefined'&&companions.foxCall){
   if(foxInReach(victim.ref||victim.id)!=null){hitUntil=clock+.18;companions.foxCall()}
   return
  }
  if(typeof room!=='undefined'&&room){
   const base=sites.find(site=>site.id===victim.id)||victim
   liveWorld.post([2,victim.kind||0,victim.kind?0:victim.id,victim.type||0,base.x,base.y])
   hitUntil=clock+.18
   return
  }
  hurt(victim,true,0)
 }
 let assisting=false
 function hurt(o,mine,age,rifle=false){
  if(o.ref&&(!chase()||o.ref.down))return
  if((down.get(o.id)??-Infinity)>clock-age)return
  o=o.ref?o:o.kind?actors.find(v=>v.id===o.id)||o:readAnimals(o.id)[0]||o
  const [x,y]=alpine.local(s),src={x,y,z:c[21]+1.72}
  if(age<1.3)respond(src,o)
  const injuries=o.ref?labWounds:wounds
  const health=rifle&&o.ref?0:(injuries.get(o.id)??(o.kind===3?90:o.kind?100:60))-(mine&&!online()&&state.hand===1&&fieldcraft.goods?.sword?48:32)
  if(mine)hitUntil=clock+.18
  if(mine&&audio)trailSound('stone',1.37)
  if(health>0){injuries.set(o.id,health);if(mine)notify((o.kind===3?'Sentinel':o.kind?rangers[o.kind-4]:species[o.type])+' · '+health+' HP');return}
  injuries.delete(o.id)
  if(flags.falls&&age<2)fall(o,src)
  if(o.ref){
   o.ref.down=true;scared.add(o.ref)
   if(mine){
    groupType=o.type;hitUntil=clock+.18
    if(rifle){points+=100;notify('+100  ·  '+chaseText())}
    else notify('Companion down · Reset in Dev lab')
   }
   return
  }
  if(o.kind){
   down.set(o.id,clock-age+(o.kind===3?65:12))
   if(mine)notify(o.kind===3?'Sentinel defeated':'Sparring over · Ranger resting')
  }else{
   const life=flags.falls&&!online()?1e9:150
   down.set(o.id,clock-age+life);if(age<life)m.defeat(o.id,s.time+life-age)
   if(mine)notify(species[o.type]+' defeated')
   if(mine&&o.type===0)complete(1,'Wild red deer taken')
  }
 }
 if(typeof liveWorld!=='undefined'){
  liveWorld.on(8,(a,event)=>{
   if(a&&!event.mine&&event.age<2)respond({x:a[1],y:a[2],z:a[3],ship:a[4]})
  })
  liveWorld.on(2,(a,event)=>{
   if(!a){resetExperiments();wounds.clear();guards.clear();down.clear();clock=0;swing=-2;lastWound=-10;struck=true;lastSearch=-3;return}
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
  return [state.hand>=10?0:state.hand+1,state.armor,Math.max(0,1-Math.abs(clock-swing-.22)*4),s.tilt||0,+fieldcraft.lit,state.hp]
 }
 function action(){
  if(!enabled())return false
  if(typeof fieldcraft!=='undefined'&&fieldcraft.seated)return fieldcraft.beamKey('Enter')
  if(inspecting()){compare=!compare;shovelHint();return true}
  if(punchFox())return true
  if(state.hand<0){select(0);return true}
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
    if(clock-swing>=.16){
     swing=clock;struck=true;stroke=null
     fieldcraft.swish();fieldcraft.useCraft(6,spadeModes[spade])
    }
    return true
   }
   if(clock-swing>.46){
    swing=clock;struck=true;fieldcraft.swish()
    if(state.hand===6)stroke={player:s,mode:spadeModes[spade]}
    else fieldcraft.useCraft(state.hand,sling?'Sling':'Place')
   }
   return true
  }
  if(state.hand===0)return false
  if(state.hand===4){giants.fire();return true}
  if(state.hand===1){
   if(clock-swing>.49){swing=clock;struck=false;fieldcraft.swish()}
  }else if(state.hand===2){
   swing=clock;struck=true
   if(state.full){
    if(waterLab.spill()){
     state.full=false;state.source=0
     if(state.quest?.job===0){state.quest.ready=false;delete state.quest.note;trackReset()}
     save();refresh()
    }
    return true
   }
   const area=gatherWater(...alpine.local(s)),q=state.quest
   if(!area)notify('Stand at an open freshwater bank or in the shallows')
   else{
    state.full=true;state.source=area
    if(q?.job===0&&!q.ready&&matches(goals[q.goal],area))complete(q.goal,'Water from '+where(area))
    else{save();refresh();notify('Tin filled · 12 L · Use again to pour')}
   }
  }else if(ignite)fieldcraft.ignite()
  else fieldcraft.key('KeyT')
  return true
 }
 function press(){
  if(state.hand===8)return fireBeam('pointer')
  if(aerial())holding=s
  return action()
 }
 for(const event of ['pointerup','pointercancel','blur'])globalThis.addEventListener?.(event,()=>{holding=null;stopBeam(event==='blur'?null:'pointer')})
 globalThis.addEventListener?.('keyup',e=>{if(e.code==='KeyX')stopBeam('key')})
 function keyDown(k){
  if(!enabled())return false
  if((k==='BracketLeft'||k==='BracketRight')&&resizeShovel(k==='BracketLeft'?-1:1))return true
  if(k==='Enter'&&typeof fieldcraft!=='undefined'&&fieldcraft.seated)return fieldcraft.beamKey(k)
  if(state.hand===8&&k==='KeyX')return beam?.source==='key'||fireBeam('key')
  if(state.hand===8&&k==='Backspace'){forge.undo(beamMode?'beam':'remove');return true}
  if(k==='Enter'&&state.hand!==0&&typeof fieldcraft!=='undefined'&&fieldcraft.beamKey?.(k))return true
  if(state.hand===10){
   if(k==='KeyG')return fieldcraft.bindAction('mode')
   if(k==='KeyV')return fieldcraft.bindAction('ends')
   if(['KeyB','KeyX','Enter'].includes(k))return fieldcraft.bindAction('enter')
   if(k==='Backspace')return fieldcraft.bindAction('back')
   if(k==='Escape')return fieldcraft.bindAction('done')
  }
  if(k==='KeyX'&&state.hand===0&&punchFox())return true
  if(state.hand===0&&typeof fieldcraft!=='undefined'&&fieldcraft.beamKey?.(k,k==='KeyF'&&fieldcraft.target?.wood?.placed))return true
  if(/^Digit[1-9]$/.test(k)){select(+k[5]-1);return true}
  if(state.hand===4&&typeof giants!=='undefined'&&giants.key(k))return true
  if(k==='KeyF'&&takeReading())return true
  if(k==='KeyF'&&nearest){converse();return true}
  if(k==='KeyV'&&typeof handlers!=='undefined'){handlers.KeyV();return true}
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
    talk.hidden=false;talk.textContent='Take reading · '+(typeof pad!=='undefined'&&pad.using?pad.legend('Y'):'F')
    label='Survey point'
   }else label='Stand on the ground'
  }
  if(foot&&!q.ready&&observed(g)&&watchTime>0)label='Observing · '+Math.floor(50*watchTime)+'%'
  way.firstChild.style.transform='rotate('+(Math.atan2(target.x-x,target.y-y)-s.yaw)+'rad)'
  way.lastChild.textContent=label+' · '+formatRange(d)
 }
 function frame(p,x,y){
  const on=enabled()&&!panel&&!p.sitting
  tray.hidden=use.hidden=!on
  hp.hidden=!on||state.hp===100
  talk.hidden=way.hidden=true
  c[247]=c[248]=0;nearest=null
  const wide=on&&!!aerial()
  if(!wide||paused||holding!==s)holding=null
  if(beam){
   if(!on||paused||s!==beam.owner||state.hand!==8||document.hidden)stopBeam()
  }
  const controller=typeof pad!=='undefined'&&pad.using
  if(sizing.hidden===wide)sizing.hidden=!wide
  if(lastWide!==wide||lastPad!==controller){
   lastWide=wide;lastPad=controller
   if(on&&state.hand===6){readAt=-1;shovelHint()}
  }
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
   if(holding)action()
   if(state.hand===6&&spade===1)checkDam(x,y,wide)
   c[248]=sling?12:state.hand===10?0:state.hand<5?state.hand+1:state.hand+2
   c[249]=sat((clock-swing)/.49)
   c[250]=state.hand===11?eggType:+state.full
   if(state.hand===5)toolHint(fieldcraft.rockHint)
   if(state.hand===0)c[182]=1
   else{$('chop').hidden=true;c[182]=0}
  }
  let count=0,rangerSlot=-1;actors=[]
  for(const item of sites){
   const d=distance(item,x,y)
   if(d>310||down.get(item.id)>clock||count>=64)continue
   let o=item,motion=0
   if(flags.people){
    if(!guards.has(item.id))guards.set(item.id,{...item,facing:Math.atan2(y-item.y,x-item.x),resolve:item.kind===3?.86:Math.abs(Math.sin(item.x*1.27+item.y*.66))})
    o=guards.get(item.id);motion=think(o,item,x,y,dt,count)
   }
   if(item.kind===3&&!o.mode){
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
     motion=walkActor(o,goalX,goalY,chase?2.23:1.6,dt,chase?1.64:.28)
    }else if(chase&&self&&clock-lastWound>1.55&&clear(o,x,y)){
     lastWound=clock;state.hp-=Math.round(18*(1-protection()/100))
     if(state.hp<=0){state.hp=100;down.set(o.id,clock+35);notify('Knocked down · Recovered at the trail')}
     else notify('Sentinel attack · '+state.hp+' HP')
     save();refresh()
    }
   }
   if(item.kind>=3){
    if(typeof blowLoose==='function'&&(o.windHeight||alpine.funnel)){
     if(o===item){
      if(!guards.has(item.id))guards.set(item.id,{...item})
      o=guards.get(item.id)
     }
     if(blowLoose(o,dt,m,o.z))o.z=m.elevation(o.x,o.y)
    }
    actors.push(o)
    if(o.kind>=4&&distance(o,x,y)<3.7&&Math.abs(o.z-c[21])<2.5&&(!nearest||d<distance(nearest,x,y))){nearest=o;rangerSlot=count}
   }
   const yaw=flags.people||motion?o.facing:o.kind>=3?Math.atan2(y-o.y,x-o.x):0
   // Ease only the rendered stride. Contacts and steering still stop
   // immediately, including when a ranger yields or a patrol turns.
   o.gait=(o.gait||0)+(motion-(o.gait||0))*(1-Math.exp(-dt*16))
   if(phases)phases[count]=o.phase||0
   scene.set([o.kind,o.x,o.y,o.z+(o.windHeight||0),yaw,o.gait,o.x-Math.fround(o.x),o.y-Math.fround(o.y)],count++*8)
  }
  for(let i=bodies.length-1;i>=0;i--){
   const b=bodies[i]
   if(!b.kind)continue
   if(!(down.get(b.id)>clock)){bodies.splice(i,1);continue}
   if(count<64&&distance(b,x,y)<154)
    scene.set([b.kind,b.x,b.y,b.z,b.a,-Math.max(.001,b.roll),b.x-Math.fround(b.x),b.y-Math.fround(b.y)],count++*8)
  }
  m.targetRanger?.(on&&nearest&&(typeof earthBoot==='undefined'||earthBoot.state.highlight!==false)?rangerSlot:-1)
  c[247]=count
  const prompt=on&&state.hand<=1&&!punch&&foxInReach()!=null
  if(prompt!==foxPrompt){
   foxPrompt=prompt
   if(prompt)use.textContent='Punch'
   else refresh()
  }
  if(!on||punch&&(punch.player!==s||clock-swing>=.49||clock<swing))punch=null
  if(!on){stroke=null;struck=true;watchTime=0;return}
  if(punch){
   c[248]=14;c[182]=0
   if(!punch.hit&&clock-swing>=.164){
    punch.hit=true
    if(foxInReach(punch.target)!=null){
     hitUntil=clock+.18;companions.foxCall()
    }
   }
  }
  if(stroke&&clock-swing>=.18){
   const hit=stroke;stroke=null
   if(hit.player===s&&state.hand===6&&clock-swing<.8)fieldcraft.useCraft(6,hit.mode)
  }
  if(!struck&&clock-swing>=.164){struck=true;strike(x,y)}
  if(nearest){
   talk.hidden=false;talk.textContent='Talk to '+rangers[nearest.kind-4]+' · '+(typeof pad!=='undefined'&&pad.using?pad.legend('Y'):'F')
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
  const prompt=$('contextAction')
  let name='',actions=[],animal=0,slot=0
  const gamepad=pad.using
  if(enabled()&&!hidden&&!panel&&!paused&&!s.riding&&talk.hidden&&
     typeof fieldcraft!=='undefined'&&!fieldcraft.placing&&!fieldcraft.binding&&!fieldcraft.seated&&
     typeof companions!=='undefined'&&companions.inspectAim){
   const focus=companions.inspectAim(),site=fieldcraft.siteHint
   if(focus&&!fieldcraft.canMove){
    animal=focus.id
    if(!animal&&focus.slot!=null)slot=focus.slot+1
    name=focus.name
    if(focus.ride)actions.push([gamepad?pad.legend('Y'):'E','Ride'])
    if(focus.select&&(!gamepad||!fieldcraft.joining&&!aerial()&&!fieldcraft.removing))
     actions.push([gamepad?'↑':mobileDisplay?'Tap':'L + click',focus.select])
   }else if(site&&!ignite&&!fieldcraft.removing&&!fieldcraft.canMove){
    name=site.rock?'Rock':'Bush'
    const equipped=site.rock?fieldcraft.pickaxe:fieldcraft.axe
    actions.push([equipped?(gamepad?pad.legend('RT'):'Click'):gamepad?pad.legend('LB / RB'):site.rock?'6':'1',
     equipped?(site.rock?'Mine':'Clear'):site.rock?'Pickaxe':'Axe'])
   }
   if(foxPrompt)actions.push([mobileDisplay?'Tap Punch':gamepad?pad.legend('RT'):'Click or X','Send pets home'])
  }
  const loose=globalThis.fieldItems
  if(loose?.label&&enabled()&&!hidden&&!panel&&!paused){
   name=loose.title;animal=slot=0
   actions=[[gamepad?pad.legend('A'):mobileDisplay?'Tap':'Enter',loose.label]]
  }
  const tint=typeof earthBoot==='undefined'||earthBoot.state?.highlight!==false
  m?.targetAnimal?.(tint?animal:0,tint?slot:0)
  const signature=name+'|'+actions.join('|')
  if(prompt.dataset.actions!==signature){
   prompt.dataset.actions=signature
   prompt.textContent=''
   if(name){const title=document.createElement('strong');title.textContent=name;prompt.append(title)}
   for(const [key,label] of actions){
    const ride=label==='Ride',select=label==='Adopt'||label==='Collect'
    const row=document.createElement(ride||select||label===loose?.label?'button':'span'),cap=document.createElement('kbd')
    cap.textContent=key
    row.append(cap,' '+label)
    if(label===loose?.label)row.onclick=()=>loose.use()
    if(ride)row.onclick=()=>companions.quickRide()
    if(select)row.onclick=()=>{
     companions.arm(true)
     companions.pointer({button:0,clientX:innerWidth/2,clientY:innerHeight/2,preventDefault(){}})
     companions.arm(false)
    }
    prompt.append(row)
   }
  }
  prompt.hidden=!actions.length
  if(!enabled()||hidden||panel)return
  const [x,y]=alpine.local(p)
  if(typeof spawnLife!=='undefined')spawnLife.drawEgg?.(p,x,y,c[21])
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
   if(d>32||d<1||!clear(o,x,y))continue
   const pt=pointInView(p,o.x-x,o.y-y,o.z+2.17-c[21]-p.h)
   if(!pt||pt[1]<86*dpr)continue
   let label=o.kind===3?'Sentinel':rangers[o.kind-4]+'  ·  '+['Water','Wildlife','Survey'][o.kind-4]
   if(o.mode)label=(o.kind===3?"Sentinel":rangers[o.kind-4])+" · "+o.mode
   if(wounds.has(o.id))label+='  '+wounds.get(o.id)+' HP'
   tag(pt[0],pt[1],label,o.kind===3?'#ffac92':'#ffde8f')
  }
  if(clock<hitUntil){
   ctx.save();ctx.strokeStyle='#fff2be';ctx.lineWidth=2*dpr;ctx.translate(W/2,H/2)
   for(let j=0;j<4;j++){ctx.rotate(Math.PI/2);ctx.beginPath();ctx.moveTo(6,6);ctx.lineTo(13,13);ctx.stroke()}
   ctx.restore()
  }
 }
 return {flush:save,attach,frame,draw,key:keyDown,eat(){state.hp=Math.min(100,state.hp+25);save();refresh()},get chase(){return chase()},chaseText,option,listMember,beginParty,populate,reportShot,captureAllowed,action,press,resizeShovel,fireBeam,stopBeam,get beamMode(){return ['Clear','Dig','Raise'][beamMode]},get firing(){return !!beam},get sweeping(){return !!beam&&s.time-beam.at>.18},get aerial(){return aerial()},refresh,kit,blast,select,cycle,claim,shoot,get pickaxe(){return enabled()&&state.hand===5},get removing(){return enabled()&&state.hand===8},get binding(){return enabled()&&state.hand===10},get axe(){return enabled()&&state.hand===0},get tin(){return enabled()&&state.hand===2},get handTorch(){return enabled()&&state.hand===3},get igniting(){return enabled()&&state.hand===3&&ignite},get torchTool(){return enabled()&&state.hand===7},get editView(){return inspecting()&&compare},get spadeMode(){return enabled()&&state.hand===6?spadeModes[spade]:null},get spawnEgg(){return enabled()&&state.hand===11},get rifle(){return state.hand===4&&enabled()},hide(){$('contextAction').hidden=sizing.hidden=tray.hidden=use.hidden=talk.hidden=way.hidden=hp.hidden=true}}
})()
