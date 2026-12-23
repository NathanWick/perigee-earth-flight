// Portable things live in the world. A held preview never mutates the saved
// position. A preparation commits once, only while its inputs still exist.
globalThis.fieldItems=(()=>{
 const key='perigee.loose.v1',items=[],solids=[]
 const names=['','Stick','Stone','Field meal','Feathers','Hide','Horns','Head','Trophy staff','Egg dish','Egg','Stone hatchet','Feather fan','Horn fork','Hide mallet']
 // [head, stick] is one recipe in the same system as other lashings.
 const lashings=[[7,8],[2,11],[4,12],[6,13],[5,14]]
 const bird=o=>family(o.type)==='Birds'
 const horns=o=>/deer|elk|moose|bison|buffalo|goat|ibex|sheep|antelope|gazelle|kudu|oryx|rhino|yak|caribou/i.test(species[o.type])&&!o.dehorned
 const name=o=>o.patient?(o.patient.kind?['Sentinel','Mira','Rowan','Ivo'][o.patient.kind-3]:species[o.type])+' · Injured':!o.kind?species[o.type]:[7,8,10].includes(o.kind)?species[o.type]+' '+names[o.kind].toLowerCase():rock(o)?'Rock':names[o.kind]
 const TAU=2*Math.PI
 // Measured bounds of the resting rig at scale 1, in metres. The centre is
 // the middle of the whole animal, which is not where its rig is anchored.
 const shape=o=>{
  const [x0,x1,y0,y1,h,belly]=(globalThis.restShapes?.[o.type]||[-90,90,-65,45,80,0]).map((v,i)=>i<5?v/100:v)
  return {w:(x1-x0)/2,h:(y1-y0)/2,cx:(x0+x1)/2,cy:(y0+y1)/2,tall:h,belly}
 }
 // Share of its real size an animal is shown at while on a table.
 const fits=new WeakMap()
 const size=o=>o.scale*(o.anchor?fits.get(o)??1:1)
 const height=o=>[o.anchor?.5*shape(o).tall*size(o):.34*o.scale,.04,.09,.1,.05,.1,.08,.15,.79,.1,.1,.08,.06,.08,.09][o.kind]*(rock(o)?o.scale:1)
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)
 // A stone fits a palm. A rock keeps the size it had on the hillside and
 // takes both arms. Its scale is relative to the small stone.
 const rock=o=>o.kind===2&&o.scale>1
 const rockScale=size=>size<.74?1:size*5.5
 let loaded=false,held,spot,focus,site,task,fallen,title='',label='',rows,progress
 // Stay in the live first-person view. This strip owns the primary action
 // while open, including the laser trigger and the controller's use button.
 const bar=globalThis.document?.getElementById?.('tableActions')
 const people=[]
 let picker,session
 const same=(a,b)=>!!a?.anchor&&!!b?.anchor&&fieldcraft.sameCounter(a.anchor,b.anchor)
 const contents=o=>items.filter(t=>t!==held&&same(t,o))
 const ease=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)}
 const glides=new WeakMap()
 // One pose for drawing, wherever the object is. c shifts an animal from its
 // rig's anchor (on the ground) to its visual centre (on a table or in hand).
 function pose(o){
  const table=!!o.anchor&&!o.cargo
  if(table&&!o.kind&&!o.patient?.kind&&!fits.has(o))refit(o)
  return {x:o.x,y:o.y,z:o.z,a:o.yaw,k:table?size(o):o.scale,c:+table}
 }
 const turn=(a,b,t)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t
 function blend(p,q,t){
  const v={a:turn(p.a,q.a,t)}
  for(const k of ['x','y','z','k','c'])v[k]=p[k]+(q[k]-p[k])*t
  return v
 }
 function glide(o,from,duration=.33,arc=.07,land=false){
  glides.set(o,{from,start:s.time,duration,arc,land})
 }
 function displayed(o){
  const to=pose(o),g=glides.get(o)
  if(!g)return to
  const t=(s.time-g.start)/g.duration
  if(t>=1||t<0){
   glides.delete(o)
   if(g.land){
    nudges.set(o,s.time)
    if(typeof trailSound==='function')trailSound(o.kind===2?'stone':o.kind?'plank':'land',o.kind?1.1:Math.max(.7,1.25-.2*o.scale))
   }
   return to
  }
  const p=blend(g.from,to,ease(t))
  p.z+=g.arc*Math.sin(t*Math.PI)
  return p
 }
 function move(o,p,k=1){
  const from=displayed(o),was=fits.get(o)
  // Turn with the boards, but keep whichever way round it already lies.
  const flip=o.anchor&&Math.cos(o.yaw-p.a)<0?Math.PI:0
  if(!o.kind)fits.set(o,k)
  place(o,p);o.yaw=p.a+flip
  if(dist(from,p)>.01||Math.abs((was??k)-k)>.01)glide(o,from)
 }
 // Conservative half extents of portable meshes, aligned to the grain.
 // Products keep their real scale on the worktop.
 const bounds=[null,[.34,.12],[.16,.16],[.23,.23],[.29,.15],[.1,.14],[.19,.17],
  [.3,.19],[.3,.19],[.23,.23],[.09,.09],[.35,.24],[.43,.26],[.4,.2],[.37,.13]]
 const bigger='Table is full · Clear a space or get a bigger table'
 function footprint(o){
  if(rock(o))return bounds[2].map(v=>v*o.scale)
  if(o.kind)return bounds[o.kind]
  if(o.patient?.kind)return [1.08,.44]
  const {w,h}=shape(o)
  return [w*o.scale,h*o.scale]
 }
 // Heads and tails may hang past the ends of a table. Across it, keep
 // everything on, or the legs would take the space and the torso would hang.
 const overhang=o=>o.kind?[1,1]:o.patient?.kind?[1.4,1]:[1.22,1]
 const smallest=.16
 // The corners of an animal's bounds are empty. Let small parts tuck in.
 const tuck=(a,b)=>a.soft!==b.soft?.86:1
 // Sizes for a saved animal whose fit has not been worked out this session.
 function refit(o){
  const seats=fieldcraft.counterTop(o.anchor)
  if(!seats.length)return
  const p=seats.reduce((a,b)=>dist(b,o)<dist(a,o)?b:a),[w,h]=footprint(o),over=overhang(o)
  let k=Math.min(1,over[0]*p.along/w,over[1]*p.across/h)
  for(const t of contents(o)){
   if(t===o)continue
   const [a,b]=footprint(t),q=t.kind?1:fits.get(t)??0
   const dx=t.x-o.x,dy=t.y-o.y,u=Math.abs(dx*Math.cos(p.a)+dy*Math.sin(p.a)),v=Math.abs(dy*Math.cos(p.a)-dx*Math.sin(p.a))
   k=Math.min(k,Math.max((u-a*q)/w,(v-b*q)/h)/(t.kind?.86:1))
  }
  fits.set(o,Math.max(smallest/Math.max(w,h),k))
 }
 // Put o where the player points, or front-centre, and leave the rest alone
 // if possible. Large animals are drawn smaller until everything fits. Only
 // then repack from a corner. Nothing moves until the whole layout works.
 function arrange(o,preview=false,skip=null,anchor=o.anchor,at=null){
  const seats=fieldcraft.counterTop(anchor)
  if(!seats.length)return false
  const [x,y]=alpine.local(s)
  let u=0,v=0,long=0
  for(const p of seats){u+=p.x;v+=p.y;long=Math.max(long,p.along)}
  u/=seats.length;v/=seats.length
  const d=Math.hypot(x-u,y-v)||1,front={x:u+.15*(x-u)/d,y:v+.15*(y-v)/d}
  const settled=!!o.anchor&&items.includes(o)&&same(o,{anchor})
  const wish=at||(settled?o:front)
  const entries=[o,...contents({anchor}).filter(t=>t!==o&&t!==skip)].map(t=>{
   const [w,h]=footprint(t)
   return {t,w,h,over:overhang(t),soft:!t.kind&&!t.patient?.kind}
  })
  const soft=entries.filter(e=>e.soft)
  const largest=Math.min(1.25*long,Math.max(smallest,...soft.map(e=>Math.max(e.w,e.h))))
  for(const compact of [false,true]){
   const order=entries.slice().sort(compact?(a,b)=>b.h-a.h||b.w-a.w:
    (a,b)=>(settled?0:(a.t===o)-(b.t===o))||b.w*b.h-a.w*a.h)
   for(let cap=largest;;cap=Math.max(smallest,cap*.9)){
    const plan=[]
    for(const e of order){
     const k=e.soft?Math.min(1,cap/Math.max(e.w,e.h)):1,w=e.w*k,h=e.h*k
     let best,score=Infinity
     for(const p of seats){
      if(w/e.over[0]+.004>p.along||h/e.over[1]+.004>p.across)continue
      if(plan.some(q=>{
       const f=tuck(e,q),a=e.soft?f:1,b=q.soft?f:1
       return Math.abs(q.p.u-p.u)<w*a+q.w*b+.03&&Math.abs(q.p.v-p.v)<h*a+q.h*b+.03
      }))continue
      const goal=e.t===o?wish:e.t
      const cost=compact?p.v*100+p.u:Math.hypot(p.x-goal.x,p.y-goal.y)
      if(cost<score){score=cost;best=p}
     }
     if(!best)break
     plan.push({t:e.t,soft:e.soft,w,h,k,p:best})
    }
    if(plan.length===entries.length){
     if(preview){const q=plan.find(q=>q.t===o);return {...q.p,k:q.k}}
     for(const {t,p,k} of plan)move(t,p,k)
     return true
    }
    if(!soft.length||cap<=smallest)break
   }
  }
  return false
 }
 // Lie with the legs (or the near edge) toward the player.
 function facing(p){
  const [x,y]=alpine.local(s)
  return p.a+((x-p.x)*Math.sin(p.a)-(y-p.y)*Math.cos(p.a)>0?Math.PI:0)
 }
 // Hovering should cost one layout per approach, not one per frame.
 // Always solve again on release in case a board or another item moved.
 let hover
 function fitPreview(table,x,y){
  if(!hover||hover.held!==held||!same(table,hover.table)||
     Math.abs(table.z-hover.table.z)>.01||Math.hypot(x-hover.x,y-hover.y)>.18||dist(table,hover.table)>.05||
     s.time<hover.at||s.time-hover.at>.25){
   hover={held,table,x,y,at:s.time,fit:arrange(held,true,null,table.anchor,table)}
  }
  return hover.fit
 }
 function close(){
  picker=session=null
  if(bar)bar.hidden=true
 }
 function select(index){
  if(!picker)return
  const {options}=picker
  picker.index=(index+options.length)%options.length
  if(!bar)return
  const buttons=bar.querySelectorAll('button[data-task]')
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===picker.index)))
  const b=buttons[picker.index]
  b.scrollIntoView({block:'nearest',inline:'nearest'})
  bar.querySelector('small').textContent=options[picker.index].note
 }
 function choose(i=picker?.index){
  const option=picker?.options[i]
  if(!option||option.disabled)return
  const o=picker.o
  picker=null
  if(bar)bar.hidden=true
  if(!items.includes(o))return close()
  const result=option.run()
  if(!task&&!held)resume(o,result)
 }
 function resume(o,result){
  if(!session)return
  const next=items.includes(result)?result:items.includes(o)?o:contents(o)[0]
  if(!next?.anchor)return close()
  arrange(next)
  actions(next)
 }
 function cycle(dir){
  if(!picker)return
  const list=contents(picker.o)
  if(list.length>1)actions(list[(list.indexOf(picker.o)+dir+list.length)%list.length])
 }
 function take(){
  const o=picker?.o||focus
  if(task||held||!o?.anchor||!available()||paused||panel||!items.includes(o))return false
  lift(o);return true
 }
 function controls(k){
  if(!picker&&!task)return false
  if(k==='Escape'){
   if(task){task=null;notify('Work stopped')}
   close()
  }else if(picker){
   if(k==='KeyE')take()
   if(k==='ArrowUp'||k==='ArrowDown')cycle(k==='ArrowUp'?-1:1)
   if(k==='ArrowLeft'||k==='ArrowRight')select(picker.index+(k==='ArrowRight'?1:-1))
   if(k==='Enter'||k==='KeyX'||k==='Space')choose()
  }
  return true
 }
 function show(o,options){
  session??={start:s.time}
  picker={o,options,index:Math.max(0,options.findIndex(opt=>!opt.disabled))}
  if(!bar)return
  if(document.pointerLockElement)document.exitPointerLock?.()
  bar.hidden=false
  const switchable=contents(o).length>1
  for(const b of bar.querySelectorAll('[data-cycle]')){
   b.hidden=!switchable
   b.onclick=()=>cycle(+b.dataset.cycle)
  }
  const grab=bar.querySelector('[data-grab]')
  grab.hidden=!o.anchor
  grab.onclick=take
  bar.querySelector('strong').textContent=name(o)
  bar.querySelector('footer').textContent=typeof pad!=='undefined'&&pad.using?
   pad.legend((switchable?'↑↓ Item · ':'')+'← → Action · A Use · '+(o.anchor?'Y Pick up · ':'')+'B Back'):
   (switchable?'↑↓ Item · ':'')+'← → Action · Enter Use · '+(o.anchor?'E Pick up · ':'')+'Esc Back'
  const list=bar.querySelector('div')
  list.replaceChildren(...options.map((opt,i)=>{
   const b=document.createElement('button')
   b.type='button';b.dataset.task=i;b.innerHTML=opt.art
   b.append(opt.name)
   b.setAttribute('aria-disabled',String(!!opt.disabled))
   b.onclick=()=>choose(i)
   b.onpointerenter=()=>select(i)
   b.onfocus=()=>select(i)
   return b
  }))
  bar.querySelector('button[data-close]').onclick=close
  select(picker.index)
 }
 function primary(){
  if(picker||task)return controls('Enter')
  return (held||focus?.anchor||focus?.patient)&&use()
 }
 // Release beside the worktop, never inside it or through a wall.
 function releaseSpot(o){
  const m=alpine.hydro(),[x,y]=alpine.local(s)
  const a=Math.atan2(y-o.y,x-o.x),r=Math.max(.34,Math.min(.96,o.scale*.45))
  for(const reach of [1.3,1.85,2.45,3.15])for(let i=0;i<16;i++){
   const d=a+Math.PI*(.5+i/8),u=o.x+Math.cos(d)*reach,v=o.y+Math.sin(d)*reach
   if(Math.hypot(u-x,v-y)<r+.45)continue
   const z=m.footing(u,v,o.z+.3)
   if(Math.abs(z-o.z)>2.25||m.ceiling(u,v,z)<z+Math.max(1.9,o.scale*1.5)||m.petTrunk?.(u,v,r)||m.waterDepth(u,v)>.36)continue
   if(fieldcraft.timberFloor(u,v,z,z+1.65)>z+.1||fieldcraft.counterSpot(u,v,o.z))continue
   let clear=true
   for(let j=1;j<=8;j++)if(m.torchSolid(o.x+(u-o.x)*j/8,o.y+(v-o.y)*j/8,o.z+.26)){clear=false;break}
   if(clear)return {x:u,y:v,z}
  }
 }
 const vault=()=>globalThis.worldVault||localStorage
 function save(){
  try{vault().setItem(key,JSON.stringify({items}))}
  catch{notify('Could not save loose items · Storage full')}
 }
 function load(m){
  loaded=true
  try{
   const saved=JSON.parse(vault().getItem(key)||'{}')
   for(const o of saved.items||[]){
    if(!o||!Number.isInteger(o.kind)||!Object.hasOwn(names,o.kind)||!Number.isInteger(o.type)||!species[o.type]||
       ![o.x,o.y,o.z,o.scale,o.yaw].every(Number.isFinite)||o.scale<=0||o.scale>12||!Number.isSafeInteger(o.id))continue
    if(!Array.isArray(o.anchor)||typeof o.anchor[0]!=='string'||!o.anchor.slice(1,3).every(Number.isFinite)||o.anchor.length!==3)delete o.anchor
    if(o.patient){
     const {kind,pet,id}=o.patient
     if(o.kind||![0,3,4,5,6].includes(kind)||(kind?typeof id!=='string':!Number.isSafeInteger(id)))continue
     if(pet){
      const r=companions.patient(id)
      if(!r)continue
      r.down=true
     }
    }
    items.push(o)
    if(o.cargo)globalThis.cargo?.attach?.(o)
    if(o.id&&!o.kind&&!o.patient?.pet)m.defeat(o.id,s.time+1e9)
   }
  }catch{notify('Loose items could not be loaded')}
 }
 function place(o,p){
  Object.assign(o,{x:p.x,y:p.y,z:p.z,anchor:p.anchor,angle:p.a})
 }
 function make(kind,p,type=0,scale=1,id=0){
  const o={kind,type,scale,id,yaw:s.yaw}
  if(!kind){
   if(Number.isSafeInteger(p.skinId))o.skinId=p.skinId
   if(p.fatigue>0)o.fatigue=p.fatigue
  }
  place(o,p);items.push(o)
  return o
 }
 function remove(o){const i=items.indexOf(o);if(i>=0)items.splice(i,1)}
 function available(){return s.walk&&!s.trip&&(s.body||0)===(globalThis.groundId||0)&&!s.climb&&!s.riding&&!s.rover&&!fieldcraft.seated&&!fieldcraft.placing&&!room&&
   globalThis.cargo?.holding==null&&!globalThis.cargo?.box?.held&&!globalThis.plumbing?.holding}
 const supports=new WeakMap(),nudges=new WeakMap(),carried=new Map()
 let ghost
 function support(o,m){
  if(o.anchor){
   const p=fieldcraft.counterAnchor(o.anchor)
   if(p?.preview){carried.set(o,p);return}
   if(p){
    if(Number.isFinite(o.angle))o.yaw+=p.a-o.angle
    place(o,p);return
   }
   // The board is gone. Drop from where it was last seen.
   const from=displayed(o)
   delete o.anchor
   supports.delete(o);fits.delete(o)
   glide(o,from,.4,0,true)
  }
  const due=supports.get(o)
  if(due&&due.rev===m.worldRevision()&&s.time<due.time)return
  supports.set(o,{rev:m.worldRevision(),time:s.time+.3})
  const ground=m.footing(o.x,o.y,o.z+.25)
  o.z=fieldcraft.timberFloor(o.x,o.y,ground,o.z+.12)
 }
 // The ray stops at the first solid. A shallow angle still lets a player
 // set something at their feet instead of throwing it into the distance.
 function destination(m,x,y,eye,dir){
  const [u,v,w]=dir
  const table=fieldcraft.counterRay(x,y,eye,dir)
  let p
  for(let d=.15;d<3.55;d+=.11){
   const a=x+u*d,b=y+v*d,h=eye+w*d
   if(table&&d>=Math.hypot(table.x-x,table.y-y,table.z-eye)-.08)return table
   if(m.torchSolid(a,b,h))break
   if(d>Math.max(2.35,Math.min(3.4,.75*(held&&!held.kind?held.scale:0)+(held&&rock(held)?.16*held.scale:0)+.9))&&!table)break
   p={x:a,y:b,z:h}
  }
  if(!p)return
  const base=m.footing(p.x,p.y,p.z+.18)
  p.z=fieldcraft.timberFloor(p.x,p.y,base,p.z+.12)
  return fieldcraft.counterSpot(p.x,p.y,p.z)||p
 }
 function target(m,x,y,eye,dir){
  let best=Infinity,found
  function test(o,body){
   if(o.cargo)return
   if(body&&((o.kind||o.ref&&!o.ref.visitor)&&!o.patient||o.age<.25||o.patient&&Math.hypot(o.vx,o.vy,o.vz)>2))return
   const a=o.x-x,b=o.y-y,h=o.z-eye+(body ? .34*o.scale : height(o))
   const d=a*dir[0]+b*dir[1]+h*dir[2]
   if(d<.08||d>3.65)return
   const error=Math.hypot(a-dir[0]*d,b-dir[1]*d,h-dir[2]*d)
   const radius=!o.kind?Math.max(.36,Math.min(1.15,.56*size(o))):o.kind===8?.54:rock(o)?.15*o.scale:.24
   if(error>radius+.05*d||error+d*.047>=best)return
   for(let r=.18;r<d-radius;r+=.16)if(m.torchSolid(x+r*dir[0],y+r*dir[1],eye+r*dir[2]))return
   best=error+d*.047;found=o
  }
  for(const o of items)test(o,false)
  for(const o of fallen)test(o,true)
  // The board under the cursor is a useful target too. Prefer an exact
  // item hit, otherwise take the nearest item on this same assembly.
  if(!found&&items.some(o=>o.anchor)){
   const p=fieldcraft.counterRay(x,y,eye,dir)
   if(p?.anchor){
    for(const o of items)if(same(p,o)){
     const d=dist(p,o)
     if(d<best){found=o;best=d}
    }
   }
  }
  return found
 }
 function populate(m,bodies,x,y,push){
  solids.length=0;carried.clear()
  if(!m.portableData)return
  if(!rows||rows.buffer!==m.memory.buffer){
   rows=new Float32Array(m.memory.buffer,m.portableData(),1280)
   progress=new Float32Array(m.memory.buffer,m.portableCount(0),5)
  }
  people.length=0;progress[0]=0;label=title='';focus=site=spot=null;fallen=bodies
  if(room||s.body!==(globalThis.groundId||0)){m.portableCount(0);task=held=null;close();return}
  if(!loaded)load(m)
  const eye=(s.feet??m.elevation(x,y))+1.72+(s.jump||0),tilt=s.tilt||0
  const dir=[Math.sin(s.yaw)*Math.cos(tilt),Math.cos(s.yaw)*Math.cos(tilt),-Math.sin(tilt)]
  const active=available()
  if(!active){held=null;task=null;close()}
  if(!items.length&&!bodies.length&&!fieldcraft.siteHint){m.portableCount(0);task=null;close();return}
  const nearby=items.filter(o=>o===held||Math.abs(o.x-x)<100&&Math.abs(o.y-y)<100)
  if(nearby.length>128){
   const range=o=>o===held?-1:Math.hypot(o.x-x,o.y-y)
   nearby.sort((a,b)=>range(a)-range(b))
  }
  for(const o of nearby)if(o!==held&&!o.cargo)support(o,m)
  if(picker){
   const {o}=picker
   if(!items.includes(o)||(!o.anchor&&![3,9].includes(o.kind))||Math.hypot(o.x-x,o.y-y)>3.65||paused||panel)close()
   else progress[0]=-2
  }
  if(task){
   const {o,other}=task
   if(!active||!o.anchor||!items.includes(o)||Math.hypot(o.x-x,o.y-y)>3.65||
       other&&(!items.includes(other)||!same(o,other)||dist(o,other)>1.7)){
    task=null;close();notify('Work stopped · Return to the table')
   }else{
    const t=(s.time-task.start)/task.duration
    if(t>=1){
     const end=task.finish;task=null
     resume(o,end());save()
     if(picker)progress[0]=-2
    }else{
     const w=workPoint(o,x,y)
     progress.set([Math.max(.001,t),w.x-x,w.y-y,w.z-eye,task.motion])
     title=name(o);label=task.action+' · '+Math.floor(t*100)+'%'
    }
   }
  }else if(!picker&&active&&!paused&&!panel){
   if(held){
    spot=destination(m,x,y,eye,dir)
    if(spot?.anchor)spot.fit=fitPreview(spot,x,y)
    else hover=null
    title=name(held)
    progress.set([-1,rock(held)?0:held.kind,held.type,+bird(held)+2*horns(held),held.scale])
    label=spot?.anchor&&!spot.fit?bigger:spot?.anchor?held.patient?'Set on table · Treat':'Set on table':spot?'Set down':'Aim at a clear spot'
   }else{
    focus=target(m,x,y,eye,dir)
    if(focus){
     title=name(focus)
     label=focus.patient?focus.anchor?'Treat · Apply wrap':'Rescue · Pick up':focus.anchor?'Table actions':[3,9].includes(focus.kind)?'Use meal':'Pick up'
    }else if(fieldcraft.siteHint&&(fieldcraft.siteHint.rock||fieldcraft.siteHint.size<.74)&&!fieldcraft.canMove){
     site=fieldcraft.siteHint
     const large=site.rock&&rockScale(site.size)>1
     title=large?'Rock':site.rock?'Stone':'Bush';label=large?'Lift rock':site.rock?'Lift stone':'Gather stick'
    }
   }
  }
  const glow=earthBoot.state?.highlight!==false
  for(const b of bodies)b.highlight=glow&&b===focus
  let n=0
  for(const o of nearby){
   // When the ground is out of view, keep the object in hand and
   // let it settle onto its support on release.
   if(o===held&&o.kind&&!rock(o))continue // The same mesh is now in the hand pass.
   const moving=carried.get(o)
   let p=o===held?carry(o,x,y,eye,dir):moving?{...pose(o),x:moving.x,y:moving.y,z:moving.z,a:o.yaw+moving.a-(o.angle??moving.a)}:displayed(o)
   if(task?.other===o){
    const t=ease((s.time-task.start)/task.duration/.51)
    p={...p,x:p.x+(task.o.x-p.x)*t,y:p.y+(task.o.y-p.y)*t,z:p.z+.16*Math.sin(t*Math.PI)}
   }
   const jolt=task?.o===o?react((s.time-task.start)/task.duration):0
   if(jolt)p={...p,z:p.z-.012*jolt}
   // An animal that is used up dwindles under the knife, then the product lands.
   if(task?.o===o&&task.uses&&!o.kind)p={...p,k:p.k*(1-.6*ease(((s.time-task.start)/task.duration-.72)/.28))}
   const yaw=p.a
   const targeted=o===focus||o===picker?.o
   if(o!==held&&!o.anchor&&!o.cargo){
    const r=o.kind?[.25,.28,.11,.17,.11,.24,.18,.21,.16,.16,.08,.24,.19,.24,.24][o.kind]*(rock(o)?o.scale:1):.45*o.scale
    const h=height(o)
    if(Math.abs(x-p.x)<10&&Math.abs(y-p.y)<10)solids.push({x:p.x,y:p.y,z:p.z,r,h})
    if(!o.kind&&!o.patient&&o.id)m.noteRemains?.(o.id,o.type,p.x,p.y,p.z,o.scale)
    else m.placedItem?.(p.x,p.y,p.z,r,h)
   }
   if(o.patient?.kind){
    people.push({kind:o.patient.kind,x:p.x,y:p.y,z:p.z,a:yaw})
   }else if(!o.kind){
    const age=s.time-(nudges.get(o)??-1)
    const wobble=age>=0&&age<.6?Math.sin(19*age)*Math.exp(-6*age):0
    const {cx,cy,belly}=shape(o),C=Math.cos(yaw)*p.k*p.c,S=Math.sin(yaw)*p.k*p.c
    push({id:o.id||0x76dc901,skinId:o.skinId,fatigue:o.fatigue,type:o.type,scale:p.k,x:p.x-cx*C+cy*S,y:p.y-cx*S-cy*C,z:p.z,a:yaw,phase:0,flat:p.c>.5,
     motion:o.patient?.critical?.14*Math.sin(s.time*26):.68*wobble+.3*jolt,
     color:0,resident:true,graze:1,glance:1.54*(1-belly*p.c)-.16*wobble,highlight:glow&&(o===held||targeted)},-5)
   }else if(n<128){
    const outline=(targeted||o===held)&&glow
    rows.set([p.x,p.y,p.z,o.kind,yaw,rock(o)?p.k:o.type,+bird(o)+2*outline,p.x-Math.fround(p.x),p.y-Math.fround(p.y),+horns(o)],10*n++)
   }
  }
  m.portableCount(n)
 }
 // Hold an animal at arm's length, small enough to see past. Near a table or
 // clear ground it eases into the exact pose it will be set down in.
 function carry(o,x,y,eye,dir){
  let to
  const low=spot&&!spot.anchor&&!(spot.z<eye-1.3&&dir[2]>-.4&&Math.hypot(spot.x-x,spot.y-y)>1.3)
  if(spot?.fit)to={...spot.fit,a:facing(spot.fit),k:o.scale*spot.fit.k,c:1}
  else if(low)to={...spot,a:s.yaw,k:o.scale,c:0}
  else{
   const k=Math.min(1,.62/Math.max(...footprint(o)))
   to={x:x+dir[0]*1.22,y:y+dir[1]*1.22,z:eye+dir[2]*1.22-(rock(o)?.1:.6*shape(o).tall)*o.scale*k-.27,a:s.yaw,k:o.scale*k,c:1}
  }
  // Ease relative to the player, so walking does not leave it behind.
  if(ghost?.o!==o)ghost={o,time:s.time,p:{...(ghost?.from||to)}}
  else Object.assign(ghost.p,{x:ghost.p.x+x-ghost.x,y:ghost.p.y+y-ghost.y,z:ghost.p.z+eye-ghost.eye})
  ghost.p=blend(ghost.p,to,1-Math.exp(-15*Math.max(0,s.time-ghost.time)))
  Object.assign(ghost,{x,y,eye,time:s.time})
  return ghost.p
 }
 // The workpiece gives under each stroke of the hands in camp.h.
 function react(t){
  const mode=task.motion,on=ease(t/.15)*ease((1-t)/.15)
  if(mode===0||mode===7){
   const f=ease((t-.14)/.72)*(mode===7?2:3)%1
   return on*ease((f-.18)/.3)*ease((1-f)/.4)
  }
  return on*(mode===6?.25:.4)*Math.max(0,Math.sin(t*TAU*(mode===1||mode===3?2:3)))
 }
 // Work on the near flank of an animal, above the middle, so that hands and
 // blade stay in view instead of sinking into a large body.
 function workPoint(o,x,y){
  if(o.kind||o.patient?.kind)return o
  const near=.45*shape(o).h*size(o),d=Math.hypot(x-o.x,y-o.y)||1
  return {x:o.x+near*(x-o.x)/d,y:o.y+near*(y-o.y)/d,z:o.z+.72*shape(o).tall*size(o)}
 }
 // Where a small object leaves the hand when it is set down.
 function handPose(){
  const [x,y]=alpine.local(s),tilt=s.tilt||0
  return {x:x+Math.sin(s.yaw)*.62,y:y+Math.cos(s.yaw)*.62,z:(s.feet??0)+1.72+(s.jump||0)-.45-.3*Math.max(0,Math.sin(tilt)),a:s.yaw,k:1,c:0}
 }
 function camera(p){
  if(!s.walk||s.rover||s.riding||(!picker&&!task&&!held))return p
  const work=task||picker
  if(!work)return {...view({...s,third:false}),buildThird:false,fov:1.235}
  const [x,y]=alpine.local(s),dest=displayed(work.o)
  // One camera blend per visit, with a short pan between workpieces.
  const w=ease((s.time-session.start)/.28)
  if(session.subject!==work.o)Object.assign(session,{subject:work.o,from:session.at||dest,pan:s.time})
  const k=ease((s.time-session.pan)/.28),from=session.from
  const o=session.at={x:from.x+(dest.x-from.x)*k,y:from.y+(dest.y-from.y)*k,z:dest.z}
  const a=Math.atan2(o.x-x,o.y-y)-s.yaw
  const yaw=s.yaw+Math.atan2(Math.sin(a),Math.cos(a))*w
  const dx=o.x-x,dy=o.y-y,d=Math.hypot(dx,dy),body=work.o.kind||work.o.patient?.kind?0:size(work.o)*shape(work.o).h
  const lean=w*Math.max(0,1-(.78+.75*Math.max(0,body-.2))/Math.max(.01,d))
  const workLean=[dx*lean,dy*lean,-.1*w]
  const pitch=Math.atan2(s.feet+1.72+s.jump-o.z-.12-.35*body+workLean[2],d*(1-lean))
  return {...view({...s,third:false,yaw,cameraPitch:s.tilt+w*(pitch-s.tilt)}),workLean,buildThird:false,fov:1.235}
 }
 function lift(o){
  close();hover=null
  ghost={from:displayed(o)}
  glides.delete(o);held=o;focus=site=null;label=''
  notify(name(o)+' · Aim at a table or the ground')
 }
 function dimensions(o){
  const [a,b]=footprint(o)
  // Large objects keep their real extents in the basket. Weight sets
  // the impulse needed to launch a stone, a feather or a full carcass.
  const weight=[18*o.scale**3,.32,1.7*(rock(o)?o.scale**3:1),.42,.03,.85,.9,2,2.3,.28,.09,1.8,.4,.8,1.2][o.kind]
  return {width:2*a,depth:2*b,height:height(o),weight}
 }
 function releaseCargo(record){
  if(!held||held.patient||!items.includes(held))return false
  glides.delete(held)
  delete held.anchor
  held.cargo=record
  hover=spot=focus=held=null;label=''
  return true
 }
 function liftCargo(o){
  if(!o.cargo||held||!items.includes(o)||!available())return false
  delete o.cargo
  lift(o)
  return true
 }
 function use(){
  if(!available()||paused||panel)return false
  if(task||picker)return controls('Enter')
  if(held){
   if(!held.patient&&globalThis.cargo?.deposit?.())return true
   if(!spot){notify('Aim at a clear spot');return true}
   if(spot.anchor){
    const fit=arrange(held,true,null,spot.anchor,spot)
    if(!fit){hover=null;notify(bigger);return true}
    // Commit exactly what was previewed, already turned toward the player.
    delete held.anchor
    held.yaw=facing(fit)
    const yaw=held.yaw
    arrange(held,false,null,spot.anchor,spot)
    held.yaw=yaw
   }else{delete held.anchor;fits.delete(held);place(held,spot);held.yaw=s.yaw}
   glide(held,held.kind&&!rock(held)||ghost?.o!==held?handPose():ghost.p,held.kind&&!rock(held)?.26:.2,.05,true)
   held=ghost=null;label='';save()
   notify(spot.anchor?'On table · Aim at it for actions':'Set down')
   return true
  }
  if(site&&fieldcraft.gatherLoose(site)){
   const o=make(site.rock?2:1,{x:site.x,y:site.y,z:site.point[2]},0,site.rock?rockScale(site.size):1)
   lift(o);save();return true
  }
  let o=focus
  if(!o)return false
  if(!items.includes(o)){
   const index=fallen.indexOf(o)
   if(index<0||(o.kind||o.ref&&!o.ref.visitor)&&!o.patient)return false
   fallen.splice(index,1)
   const b=o
   const {patient,ref}=o
   // A hatched animal is known by its visitor record, not its combat key.
   const id=patient?patient.kind?0:patient.id:ref?.visitor?ref.id:o.id
   o=make(0,{...o,a:undefined},o.type||0,o.scale,Number.isSafeInteger(id)?id:0)
   if(Number.isFinite(b.a))o.yaw=b.a
   if(patient){
    o.patient=patient
    if(ref?.visitor)spawnLife.adopt(ref.id)
    if(!patient.kind&&!patient.pet){
     const m=alpine.hydro()
     m.revive(o.id);m.defeat(o.id,s.time+1e9)
    }
   }
   save()
  }
  if(o.anchor||[3,9].includes(o.kind))actions(o)
  else lift(o)
  return true
 }
 // The same button that lifts wood lifts whatever else is in reach, and
 // sets it down again. Things on a table keep their own Pick up action.
 function grab(){
  if(!available()||paused||panel||task||picker)return false
  if(held)return use()
  if(focus?.anchor)return take()
  if(focus&&items.includes(focus)&&!focus.patient){lift(focus);return true}
  return !!(focus||site)&&use()
 }
 function freeSpot(o,kind){
  return arrange({...o,kind},true)
 }
 const art=path=>'<svg viewBox="0 0 32 32" width="100%" height="100%" fill="none" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path stroke="currentColor" d="'+path+'"/></svg>'
 function actions(o){
  const options=[]
  const add=(name,note,path,run,disabled=false)=>options.push({name,note,art:art(path),disabled,run})
  const work=(action,finish,other,motion=0,uses=false)=>()=>{
   const duration=motion===6?2.4:motion===4?2:motion===3?1.28:1.6
   task={action,o,other,finish,start:s.time,motion,duration,uses}
  }
  const change=(k,item=o,mate=null)=>{
   const old=item.kind,from=displayed(item)
   item.kind=k
   if(!arrange(item,false,mate)){item.kind=old;notify(bigger);return}
   if(mate)remove(mate)
   fits.delete(item)
   glide(item,{...from,z:from.z+.16,a:item.yaw},.3,.05,true)
   notify(name(item)+' ready')
   return item
  }
  const part=(label,desc,path,kind,flag)=>{
   const free=freeSpot(o,kind)
   add(label,free?desc:bigger,path,work(label,()=>{
    const p=freeSpot(o,kind)
    if(!p)return notify(bigger)
    o[flag]=true;const result=make(kind,p,o.type)
    const from=displayed(o)
    glide(result,{...from,z:from.z+.21,a:result.yaw},.38,.12,true)
    notify(names[kind]+' · On the table')
    return result
   },null,kind===10?3:kind===5?4:kind===6?5:1),!free)
  }
  if(o.patient)add('Apply wrap','First aid · Wrap and release','M4 11l7-7 17 17-7 7zM9 16l-5 5 7 7 5-5M23 16l5-5-7-7-5 5M13 16h6m-3-3v6',work('Wrapping',()=>{
   if(!o.patient)return notify('No longer responsive')
   const p=releaseSpot(o)
   if(!p)return notify('Clear a safe space beside the table')
   trail.wake(o.patient,{...o,...p,bandaged:true})
   remove(o);notify('Wrap applied · Back on their feet')
  },null,6))
  if(!o.anchor)add('Pick up','Move this piece','M5 21v-8q0-3 3-1l4 4V5q2-4 4 0v9-7q2-3 4 0v8-5q2-3 4 0v6-3q3-3 3 2v6l-4 7H12Z',()=>lift(o))
  if(!o.kind&&!o.patient){
   if(bird(o)){
    if(!o.plucked)part('Pluck','Gather feathers','M4 28L22 10M8 24Q6 4 28 4Q28 22 8 24M15 17H24',4,'plucked')
    if(!o.egg)part('Collect egg','One egg per bird','M16 4C10 4 5 16 7 22C10 30 22 30 25 22C27 16 22 4 16 4ZM12 16l2-4',10,'egg')
   }else if(!o.skinned&&['Reptiles','Mammals'].includes(family(o.type)))part('Skin','Roll the hide','M8 6h16v20H8a4 4 0 0 1 0-8h16M14 6v12M18 6v12',5,'skinned')
   if(horns(o))part('Remove horns','Keep the pair','M4 4Q4 21 14 20V27Q1 23 4 4ZM28 4Q28 21 18 20V27Q31 23 28 4Z',6,'dehorned')
   add('Prepare food','Knife · Uses the animal','M4 28L12 20M9 17L15 23M12 18L27 3Q30 16 15 21Z',work('Preparing',()=>change(3),null,0,true))
   add('Keep head','Trophy · Uses the animal','M5 5L13 10H19L27 5L24 19L16 27L8 19ZM12 16h.1M20 16h.1',work('Preparing trophy',()=>change(7),null,7,true))
  }
  if(o.kind===10)add('Make egg dish','Prepare one meal','M4 17h24q-2 11-12 11T4 17M11 12q-4-4 0-8M20 12q-4-4 0-8',work('Cooking',()=>change(9),null,8))
  if([3,9].includes(o.kind))add('Eat','Restore up to 25 HP','M16 27L4 14Q2 2 12 6L16 10L20 6Q30 2 28 14Z',()=>{remove(o);trail.eat();save();notify('Meal eaten')})
  for(const [piece,product] of lashings){
   if(o.kind===piece||o.kind===1){
    const mate=items.find(v=>v.kind===(o.kind===1?piece:1)&&same(o,v)&&dist(v,o)<=1.7)
    if(!mate&&o.kind===1&&piece!==7)continue
    const note=mate?'Bind · '+names[product]:o.kind===1?'Add a head, stone, horns, hide or feathers':'Set a stick beside it'
    add(product===8?'Attach':names[product],note,'M16 29V16M8 5L16 9L24 5L22 16L16 20L10 16ZM11 24H21',
     work('Binding',()=>{
      const head=o.kind===piece?o:mate
      return change(product,head,head===o?mate:o)
     },mate,product===8?2:product),!mate)
   }
   if(o.kind===product)add('Unbind','Recover both pieces','M5 20L12 13M20 13L27 6M5 6L27 28',work('Unbinding',()=>{
    const old=o.kind
    o.kind=piece
    const p=freeSpot(o,1)
    if(!p){o.kind=old;return notify(bigger)}
    const stick=make(1,p)
    const from=displayed(o)
    glide(stick,{...from,z:from.z+.1},.33,.07,true)
    return stick
   },null,10))
  }
  if(!options.length)add('Pick up','Move this piece','M6 18l10-10 10 10M16 8v21',()=>lift(o))
  show(o,options)
 }
 return {solids,dimensions,releaseCargo,liftCargo,groundBodies:()=>room?[]:items.filter(o=>!o.kind&&o.id&&!o.patient&&!o.anchor&&!o.cargo&&o!==held),
  nudgeBody:o=>nudges.set(o,s.time),patients:()=>items.filter(o=>o.patient),save,populate,camera,use,grab,take,get canTake(){return !!focus?.anchor},primary,controls,people,choose,get options(){return picker?.options},get busy(){return !!(picker||task)},
  lean(delta){if(progress?.[0]>0)for(let i=0;i<3;i++)progress[1+i]-=delta[i]},
  treating:id=>items.some(o=>o.patient?.kind&&o.patient.id===id),
  get heldItem(){return held},get holding(){return !!held},
  get priority(){return !!(focus?.anchor||focus?.patient||held||picker||task)},
  get food(){return [3,9,10].includes(held?.kind)?'Meat':null},get title(){return title},get label(){return label},
  seed(x,y,z,type=species.findIndex(v=>/mallard/i.test(v)),scale=.6){
   if(!globalThis.fieldSession)return
   make(0,{x,y,z},type,scale)
   make(1,{x:x+.76,y,z})
  }}
})()
