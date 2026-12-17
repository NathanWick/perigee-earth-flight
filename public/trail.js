// Personal expedition progress is independent of the shared building journal.
const trail=(()=>{
 const store='perigee.rangers.1',gear=['Axe','Sword','Flask','Torch','Longshot'],parts=['Helm','Vest','Boots']
 const rangers=['Mira','Rowan','Ivo'],titles=['Water for the camp','A hunter’s trail','The lost arch']
 const requests=['Fill your flask at a spring or river and bring it back to me.','Hunt one wild red deer with your sword, then return to me.','Find a stone arch and survey it up close. Report back when you’re done.']
 const state={hand:4,crowns:[],armor:0,hp:100,full:false,done:[0,0,0],quest:null}
 try{Object.assign(state,JSON.parse(localStorage.getItem(store)||'{}'))}catch{}
 const save=()=>{try{localStorage.setItem(store,JSON.stringify(state))}catch{notify('Expedition progress could not be saved')}}
 const arts=[
 'M6 27 20 7M13 5l9 1 6 7-7 5-5-6-6-3z',
 'M5 27l6-6M6 16l10 10M10 18 22 4l6-1-1 6-13 13Z',
 'M13 4h6v7l6 6v7l-4 4H11l-4-4v-7l6-6zM8 19h16M12 6h8',
 'M13 16h6l-1 12h-4zM10 16h12M16 2c-1 6-7 6-5 11h10c3-5-2-6-2-8l-2 4z',
 'M3 25l7-7 4 1 9-9 2 2-8 9-2 6-3-1 1-5-7 7zm17-14 8-8m-9 4-7 7m-1-2 3 3m3-10 4 4',
 'M11 9V5h10v4M6 28V14q0-5 5-5h10q5 0 5 5v14zM6 18h20M11 22h10']
 const html=(tag,id,host,content='')=>{const el=document.createElement(tag);el.id=id;el.innerHTML=content;host.append(el);return el}
 const hud=$('hud'),tray=html('div','belt',hud),talk=html('button','interact',hud),way=html('div','questArrow',hud,'<i>↑</i><span></span>'),use=html('button','useItem',hud),hp=html('div','vitals',hud)
 const sheet=html('dialog','ranger',document.body,'<small></small><h2></h2><p></p><button id="takeJob"></button><button id="later">Close</button>')
 const gearBox=html('div','outfit',$('trailBag'))
 $('trailBag').querySelector('h2').after(gearBox)
 const story=html('div','mission',gearBox),arm=html('div','armorSlots',gearBox)
 const icons=arts.map((path,i)=>'<svg viewBox="0 0 32 32" aria-hidden="true"><path d="'+path+'"/></svg><small>'+('12345Z'[i])+'</small>')
 const enabled=()=>s.walk&&!s.trip&&!s.body&&!forge.enabled
 let m,c,scene,wild,sel,nearest,target,sites=[],actors=[],key='',lastTime=0,clock=0,swing=-2,struck=true,hitUntil=0,lastWound=-10,lastSearch=-3,previous
 const wounds=new Map(),guards=new Map(),down=new Map()
 function attach(mesh,config){
  m=mesh;c=config;scene=new Float32Array(m.memory.buffer,m.trailObjects(),512)
  wild=new DataView(m.memory.buffer,m.trailTargets(),2048*20)
 }
 function refresh(){
  Array.from(tray.children).forEach((b,i)=>b.setAttribute('aria-pressed',String(state.hand===i)))
  use.textContent=['Chop','Swing','Fill','Torch','Fire'][state.hand]
  for(let i=0;i<3;i++)arm.children[i].setAttribute('aria-pressed',String(!!(state.armor&(1<<i))))
  const q=state.quest
  story.textContent=(state.crowns?.length?'Giant crowns · '+state.crowns.length+' · '+state.crowns.at(-1).name+'\n':'')+'Health '+state.hp+' / 100   ·   Armor '+protection()+'%   ·   '+(state.full?'Full flask':'Empty flask')+'\n'+(q?titles[q.job]+' · '+(q.ready?'Return to '+rangers[q.job]:requests[q.job]):'Talk to a ranger at Pinecrest or a trail camp.')+'\n'+state.done.reduce((a,b)=>a+b,0)+' quests completed'
  hp.textContent=state.hp+' HP  ·  '+protection()+'% armor'
 }
 function protection(){return (state.armor&1?12:0)+(state.armor&2?30:0)+(state.armor&4?13:0)}
 function select(i){
  if(i===5){refresh();$('packOpen').click();return}
  if(typeof giants!=='undefined')giants.equip(i,state.hand)
  state.hand=i
  if(i===3&&!fieldcraft.lit)fieldcraft.key('KeyT')
  else if(i!==4)notify(gear[i]+(i===1?'  ·  Click or X to swing':i===2?'  ·  Use at a water source':' equipped'))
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
 // Seeded cells have a bounded search radius and stay fixed as the camera turns.
 function locate(x,y){
  const a=Math.round(x/220),b=Math.round(y/220),id=a+','+b
  if(id===key)return
  key=id;sites=[]
  const add=(kind,x,y,name)=>sites.push({kind,x,y,id:name||[kind,x,y].join(':'),z:m.terrainLevel(x,y)})
  if(!a&&!b){add(4,2.65,5.8);add(5,-4.8,6.4);add(6,6.8,-1)}
  for(let i=a-2;i<=a+2;i++)for(let j=b-2;j<=b+2;j++){
   const seed=(Math.imul(i,24023)^Math.imul(j,51613))|0
   let n=seed^0xa4bd5023
   const rand=()=>{n=(Math.imul(n,1664525)+1013904223)|0;return (n>>>0)/4294967296}
   for(const k of [1,2,4+Math.abs(seed)%3]){
    if(k>=4&&!i&&!j)continue
    let low=Infinity,place
    for(let trial=0;trial<18;trial++){
     const u=i*220+Math.round(rand()*196-98),v=j*220+Math.round(rand()*196-98)
     if(Math.hypot(u,v)<77||m.shoreDistance(u,v)<4||m.modified(u,v))continue
     const z=m.terrainLevel(u,v)
     const span=Math.max(...[[3,0],[-3,0],[0,3],[0,-3]].map(([e,n])=>Math.abs(m.terrainLevel(u+e,v+n)-z)))
     if(span<low){low=span;place=[u,v]}
     if(low<.2)break
    }
    if(!place||low>(k===1?.85:3.5))continue
    add(k,...place)
    if(k===2)add(3,place[0]+4,place[1]+1)
   }
  }
  if(!a&&!b&&!sites.some(o=>o.kind===1&&Math.hypot(o.x,o.y)<165))add(1,82,-3)
 }
 const distance=(a,x,y)=>Math.hypot(a.x-x,a.y-y)
 function closest(arr,test,x,y){
  let best=null,d=Infinity
  for(const o of arr)if(test(o)){const r=distance(o,x,y);if(r<d){d=r;best=o}}
  return best
 }
 function water(x,y){
  const spring=closest(sites,o=>o.kind===1,x,y)
  let best=spring?distance(spring,x,y):3800,result=spring
  // Search real channel masks along spokes. Only run while looking for water.
  if(m.shoreDistance(x,y)<=0)return {x,y,kind:0}
  for(let i=0;i<32;i++){
   const a=i*Math.PI/16,dx=Math.sin(a),dy=Math.cos(a)
   for(let d=1;d<best;d+=d<8?1:5){
    if(m.shoreDistance(x+d*dx,y+d*dy)>0)continue
    result={x:x+d*dx,y:y+d*dy,kind:0};best=d;break
   }
  }
  return result
 }
 function atWater(x,y){
  return m.shoreDistance(x,y)<2.7||sites.some(o=>o.kind===1&&distance(o,x,y)<4.4&&Math.abs(o.z-c[21])<4)
 }
 function readAnimals(){
  const list=[]
  for(let i=0;i<m.trailCount();i++){
   const j=i*20
   list.push({id:wild.getUint32(j,true),type:wild.getInt32(j+4,true),x:wild.getFloat32(j+8,true),y:wild.getFloat32(j+12,true),z:wild.getFloat32(j+16,true)})
  }
  return list
 }
 function aim(q,x,y){
  if(q.ready)return {...q,name:'Return to '+rangers[q.job]}
  if(q.job===0){
   const o=water(x,y)
   return o?{...o,name:'Fill flask · 3 + X'}: {x:82,y:-3,name:'Spring'}
  }
  if(q.job===1){
   const animal=closest(readAnimals(),o=>o.type===0,x,y)
   if(animal)return {...animal,name:'Red deer · 2 + X'}
   const lead=alpine.scout(0,joined?(Date.now()/1000)%86400:s.time)
   return {x:lead[9],y:lead[10],name:'Deer habitat'}
  }
  const arch=closest(sites,o=>o.kind===2,x,y)
  return arch?{...arch,name:'Survey arch'}:null
 }
 function complete(job){
  if(state.quest?.job!==job||state.quest.ready)return
  state.quest.ready=true;lastSearch=-3;save();refresh()
  if(typeof room!=='undefined'&&room&&!assisting)liveWorld.post([3,job,...alpine.local(s)])
  notify('Objective complete · Return to '+rangers[job])
 }
 function converse(){
  const npc=nearest
  if(!npc)return
  const job=npc.kind-4,q=state.quest,same=q?.id===npc.id
  menu(true);$('menu').close()
  sheet.querySelector('small').textContent=rangers[job]+'  /  RANGER'
  sheet.querySelector('h2').textContent=titles[job]
  sheet.querySelector('p').textContent=same&&q.ready?'Good work. Take these three logs and a health refill.':requests[job]+' Reward · 3 logs and full health.'
  const b=$('takeJob')
  b.textContent=same?(q.ready?'Claim reward':'Keep tracking'):q?'Replace current quest':'Accept quest'
  b.onclick=()=>{
   sheet.close();menu(false)
   if(same&&q.ready){
    if(job===0)state.full=false
    state.hp=100;state.done[job]++;state.quest=null;fieldcraft.reward(3)
    notify('Quest complete · +3 logs · Full health')
   }else{
    state.quest={job,x:npc.x,y:npc.y,id:npc.id,ready:false}
    if(job===0&&state.full)state.quest.ready=true
    notify(titles[job])
   }
   lastSearch=-3;save();refresh()
  }
  sheet.showModal()
 }
 $('later').onclick=()=>{sheet.close();menu(false)}
 sheet.oncancel=e=>{e.preventDefault();$('later').click()}
 talk.onclick=converse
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
   if(mine&&o.type===0)complete(1)
  }
 }
 if(typeof liveWorld!=='undefined'){
  liveWorld.on(2,(a,event)=>{
   if(!a){wounds.clear();guards.clear();down.clear();clock=0;swing=-2;lastWound=-10;struck=true;lastSearch=-3;return}
   const [,kind,id,type,x,y]=a
   hurt({id:kind?[kind,x,y].join(':'):id,kind,type,x,y},event.mine&&event.age<4,event.age)
  })
  liveWorld.on(3,(a,event)=>{
   if(!a||event.mine||event.age>4||!enabled()||state.quest?.job!==a[1])return
   const [x,y]=alpine.local(s)
   if(Math.hypot(x-a[2],y-a[3])>100)return
   if(a[1]===0)state.full=true
   assisting=true;complete(a[1]);assisting=false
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
  if(state.hand===0)return false
  if(state.hand===4){giants.fire();return true}
  if(state.hand===1){
   if(clock-swing>.49){swing=clock;struck=false;fieldcraft.swish()}
  }else if(state.hand===2){
   if(!atWater(...alpine.local(s)))notify('Move closer to a spring or river')
   else{state.full=true;save();refresh();notify('Flask filled');complete(0)}
  }else fieldcraft.key('KeyT')
  return true
 }
 use.onclick=()=>{if(!action())fieldcraft.chop()}
 function keyDown(k){
  if(!enabled())return false
  if(/^Digit[1-5]$/.test(k)){select(+k[5]-1);return true}
  if(state.hand===4&&typeof giants!=='undefined'&&giants.key(k))return true
  if(k==='KeyF'&&nearest){converse();return true}
  if(k==='KeyZ')refresh()
  return k==='KeyX'&&action()
 }
 function frame(p,x,y){
  const on=enabled()&&!panel
  tray.hidden=use.hidden=!on
  hp.hidden=!on||state.hp===100
  talk.hidden=way.hidden=true
  c[247]=c[248]=0;nearest=null
  if(!m||p.h>320||p.body!==0)return
  const dt=previous===s?Math.max(0,Math.min(.25,s.time-lastTime)):0
  if(previous!==s){swing=-2;struck=true;lastSearch=-3;key='';previous=s}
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
  if(!on){struck=true;return}
  if(!struck&&clock-swing>=.164){struck=true;strike(x,y)}
  if(nearest){
   talk.hidden=false;talk.textContent='Talk to '+rangers[nearest.kind-4]+' · F'
  }
  const q=state.quest
  if(!q)return
  if(clock-lastSearch>.22){target=aim(q,x,y);lastSearch=clock}
  if(!target)return
  const d=distance(target,x,y)
  if(q.job===2&&!q.ready&&d<4&&Math.abs((target.z??0)-c[21])<5)complete(2)
  way.hidden=false
  way.firstChild.style.transform='rotate('+(Math.atan2(target.x-x,target.y-y)-s.yaw)+'rad)'
  way.lastChild.textContent=target.name+' · '+(d>1000?(d/1000).toFixed(2)+' km':Math.round(d)+' m')
 }
 function draw(p){
  if(!enabled()||hidden||panel)return
  const [x,y]=alpine.local(p)
  for(const o of actors){
   const d=distance(o,x,y)
   if(d>32||d<1||!clear(o,x,y))continue
   const pt=pointInView(p,o.x-x,o.y-y,o.z+2.17-c[21]-p.h)
   if(!pt||pt[1]<86*dpr)continue
   let label=o.kind===3?'Sentinel':rangers[o.kind-4]+'  ·  '+['Spring','Hunt','Survey'][o.kind-4]
   if(wounds.has(o.id))label+='  '+wounds.get(o.id)+' HP'
   tag(pt[0],pt[1],label,o.kind===3?'#ffac92':'#ffde8f')
  }
  if(clock<hitUntil){
   ctx.save();ctx.strokeStyle='#fff2be';ctx.lineWidth=2*dpr;ctx.translate(W/2,H/2)
   for(let j=0;j<4;j++){ctx.rotate(Math.PI/2);ctx.beginPath();ctx.moveTo(6,6);ctx.lineTo(13,13);ctx.stroke()}
   ctx.restore()
  }
 }
 return {attach,frame,draw,key:keyDown,action,refresh,kit,blast,select,claim,shoot,get rifle(){return state.hand===4&&enabled()},hide(){tray.hidden=use.hidden=talk.hidden=way.hidden=hp.hidden=true}}
})()
