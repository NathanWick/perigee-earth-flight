// Portable things live in the world. A held preview never mutates the saved
// position. A preparation commits once, only while its inputs still exist.
globalThis.fieldItems=(()=>{
 const key='perigee.loose.v1',items=[]
 const names=['','Stick','Stone','Field meal','Feathers','Hide','Horns','Head','Trophy staff','Egg dish','Egg','Stone hatchet','Feather fan','Horn fork','Hide mallet']
 // [head, stick] is one recipe in the same system as other lashings.
 const lashings=[[7,8],[2,11],[4,12],[6,13],[5,14]]
 const bird=o=>family(o.type)==='Birds'
 const horns=o=>/deer|elk|moose|bison|buffalo|goat|ibex|sheep|antelope|gazelle|kudu|oryx|rhino|yak|caribou/i.test(species[o.type])&&!o.dehorned
 const name=o=>o.patient?(o.patient.kind?['Sentinel','Mira','Rowan','Ivo'][o.patient.kind-3]:species[o.type])+' · Injured':!o.kind?species[o.type]:[7,8,10].includes(o.kind)?species[o.type]+' '+names[o.kind].toLowerCase():names[o.kind]
 const height=o=>[.34*o.scale,.04,.09,.1,.05,.1,.08,.15,.79,.1,.1,.08,.06,.08,.09][o.kind]
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)
 let loaded=false,held,spot,focus,site,task,fallen,title='',label='',rows,progress
 // Stay in the live first-person view. This strip owns the primary action
 // while open, including the laser trigger and the controller's use button.
 const bar=globalThis.document?.getElementById?.('tableActions')
 const people=[]
 let picker
 function close(){
  picker=null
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
  close()
  if(items.includes(o))option.run()
 }
 function controls(k){
  if(!picker&&!task)return false
  if(k==='Escape'){
   if(task){task=null;notify('Work stopped')}
   close()
  }else if(picker){
   if(k==='ArrowLeft'||k==='ArrowRight')select(picker.index+(k==='ArrowRight'?1:-1))
   if(k==='Enter'||k==='KeyX'||k==='Space')choose()
  }
  return true
 }
 function show(o,options){
  picker={o,options,index:0,start:s.time}
  if(!bar)return
  bar.hidden=false
  bar.querySelector('strong').textContent=name(o)
  bar.querySelector('footer').textContent=typeof pad!=='undefined'&&pad.using?
   pad.legend('← → Choose · A Use · B Back'):'← → Choose · Enter Use · Esc Back'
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
  select(0)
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
    if(o.id&&!o.kind&&!o.patient?.pet)m.defeat(o.id,s.time+1e9)
   }
  }catch{notify('Loose items could not be loaded')}
 }
 function place(o,p){
  Object.assign(o,{x:p.x,y:p.y,z:p.z,anchor:p.anchor,angle:p.a})
 }
 function make(kind,p,type=0,scale=1,id=0){
  const o={kind,type,scale,id,yaw:s.yaw}
  place(o,p);items.push(o)
  return o
 }
 function remove(o){const i=items.indexOf(o);if(i>=0)items.splice(i,1)}
 function available(){return s.walk&&!s.trip&&!s.body&&!s.climb&&!s.riding&&!s.rover&&!fieldcraft.seated&&!fieldcraft.placing&&!room}
 const supports=new WeakMap()
 function support(o,m){
  if(o.anchor){
   const p=fieldcraft.counterAnchor(o.anchor)
   if(p){
    if(Number.isFinite(o.angle))o.yaw+=p.a-o.angle
    place(o,p);return
   }
   delete o.anchor
   supports.delete(o)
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
   if(d>2.35&&!table)break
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
   if(body&&((o.kind||o.ref)&&!o.patient||o.age<.25||o.patient&&Math.hypot(o.vx,o.vy,o.vz)>2))return
   const a=o.x-x,b=o.y-y,h=o.z-eye+(body ? .34*o.scale : height(o))
   const d=a*dir[0]+b*dir[1]+h*dir[2]
   if(d<.08||d>3.65)return
   const error=Math.hypot(a-dir[0]*d,b-dir[1]*d,h-dir[2]*d)
   const radius=!o.kind?Math.max(.36,Math.min(1.15,.56*o.scale)):o.kind===8?.54:.24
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
    for(const o of items)if(o.anchor?.[0]===p.anchor[0]){
     const d=dist(p,o)
     if(d<best){found=o;best=d}
    }
   }
  }
  return found
 }
 function populate(m,bodies,x,y,push){
  if(!m.portableData)return
  if(!rows||rows.buffer!==m.memory.buffer){
   rows=new Float32Array(m.memory.buffer,m.portableData(),1280)
   progress=new Float32Array(m.memory.buffer,m.portableCount(0),5)
  }
  people.length=0;progress[0]=0;label=title='';focus=site=spot=null;fallen=bodies
  if(room||s.body!==0){m.portableCount(0);task=held=null;close();return}
  if(!loaded)load(m)
  const eye=(s.feet??m.elevation(x,y))+1.72+(s.jump||0),tilt=s.tilt||0
  const dir=[Math.sin(s.yaw)*Math.cos(tilt),Math.cos(s.yaw)*Math.cos(tilt),-Math.sin(tilt)]
  const active=available()
  if(!active){held=null;task=null;close()}
  if(!items.length&&!bodies.length&&!fieldcraft.siteHint){m.portableCount(0);return}
  const nearby=items.filter(o=>o===held||Math.abs(o.x-x)<100&&Math.abs(o.y-y)<100)
  if(nearby.length>128){
   const range=o=>o===held?-1:Math.hypot(o.x-x,o.y-y)
   nearby.sort((a,b)=>range(a)-range(b))
  }
  for(const o of nearby)if(o!==held)support(o,m)
  if(picker){
   const {o}=picker
   if(!items.includes(o)||(!o.anchor&&![3,9].includes(o.kind))||Math.hypot(o.x-x,o.y-y)>3.65||paused||panel)close()
   else progress[0]=-2
  }
  if(task){
   const {o,other}=task
   if(!active||!o.anchor||!items.includes(o)||Math.hypot(o.x-x,o.y-y)>3.65||
       other&&(!items.includes(other)||!other.anchor||dist(o,other)>1.7)){
    task=null;notify('Work stopped · Return to the table')
   }else{
    const t=(s.time-task.start)/task.duration
    if(t>=1){
     const end=task.finish;task=null;end();save()
    }else{
     progress.set([Math.max(.001,t),o.x-x,o.y-y,o.z-eye+(!o.kind?.28*o.scale:0),task.motion])
     title=name(o);label=task.action+' · '+Math.floor(t*100)+'%'
    }
   }
  }else if(!picker&&active&&!paused&&!panel){
   if(held){
    spot=destination(m,x,y,eye,dir)
    if(spot?.anchor&&nearby.some(v=>v!==held&&dist(v,spot)<.29))spot=freeSpot(spot)
    title=name(held)
    progress.set([-1,held.kind,held.type,+bird(held)+2*horns(held),held.scale])
    label=spot?.anchor?held.patient?'Set on table · Treat':'Set on table':spot?'Set down':'Aim at a clear spot'
   }else{
    focus=target(m,x,y,eye,dir)
    if(focus){
     title=name(focus)
     label=focus.patient?focus.anchor?'Treat · Apply wrap':'Rescue · Pick up':focus.anchor?'Table actions':[3,9].includes(focus.kind)?'Use meal':'Pick up'
    }else if(fieldcraft.siteHint?.size<.74&&!fieldcraft.canMove){
     site=fieldcraft.siteHint
     title=site.rock?'Stone':'Bush';label=site.rock?'Lift stone':'Gather stick'
    }
   }
  }
  const glow=earthBoot.state?.highlight!==false
  for(const b of bodies)b.highlight=glow&&b===focus
  let n=0
  for(const o of nearby){
   // When the ground is out of view, keep the object in hand and
   // let it settle onto its support on release.
   if(o===held&&o.kind)continue // The same mesh is now in the hand pass.
   let p=o===held&&spot?spot:o
   if(o===held&&(!spot||!spot.anchor&&spot.z<eye-1.3&&dir[2]>-.4&&Math.hypot(spot.x-x,spot.y-y)>1.3)){
    p={x:x+dir[0]*1.22,y:y+dir[1]*1.22,z:eye+dir[2]*1.22-height(o)-.29}
   }
   const yaw=o===held?s.yaw:o.yaw
   if(o.patient?.kind){
    people.push({kind:o.patient.kind,x:p.x,y:p.y,z:p.z,a:yaw})
   }else if(!o.kind){
    push({id:o.id||0x76dc901,type:o.type,scale:o.scale,x:p.x,y:p.y,z:p.z,a:yaw,phase:0,motion:o.patient?.critical?.14*Math.sin(s.time*26):0,
     color:0,resident:true,graze:1,glance:1.54,highlight:glow&&(o===held||o===focus)},-5)
   }else if(n<128){
    const outline=(o===focus||o===held)&&glow
    rows.set([p.x,p.y,p.z,o.kind,yaw,o.type,+bird(o)+2*outline,p.x-Math.fround(p.x),p.y-Math.fround(p.y),+horns(o)],10*n++)
   }
  }
  m.portableCount(n)
 }
 function camera(p){
  if(!s.walk||s.rover||s.riding||(!picker&&!task&&!held))return p
  const work=task||picker
  if(!work)return {...view({...s,third:false}),buildThird:false,fov:1.235}
  const [x,y]=alpine.local(s),o=work.o,t=s.time-work.start
  const w=Math.max(0,Math.min(1,task?(task.duration-t)*5:t*5)),a=Math.atan2(o.x-x,o.y-y)-s.yaw
  const yaw=s.yaw+Math.atan2(Math.sin(a),Math.cos(a))*w
  const dx=o.x-x,dy=o.y-y,d=Math.hypot(dx,dy),lean=w*Math.max(0,1-.78/Math.max(.01,d))
  const workLean=[dx*lean,dy*lean,-.1*w]
  const pitch=Math.atan2(s.feet+1.72+s.jump-o.z-.12+workLean[2],d*(1-lean))
  return {...view({...s,third:false,yaw,cameraPitch:s.tilt+w*(pitch-s.tilt)}),workLean,buildThird:false,fov:1.235}
 }
 function lift(o){
  held=o;focus=site=null;label=''
  notify(name(o)+' · Aim at a table or the ground')
 }
 function use(){
  if(!available()||paused||panel)return false
  if(task||picker)return controls('Enter')
  if(held){
   if(!spot){notify('Aim at a clear spot');return true}
   place(held,spot);held.yaw=s.yaw;held=null;label='';save()
   notify(spot.anchor?'On table · Aim at it for actions':'Set down')
   return true
  }
  if(site&&fieldcraft.gatherLoose(site)){
   const o=make(site.rock?2:1,{x:site.x,y:site.y,z:site.point[2]})
   lift(o);save();return true
  }
  let o=focus
  if(!o)return false
  if(!items.includes(o)){
   const index=fallen.indexOf(o)
   if(index<0||(o.kind||o.ref)&&!o.patient)return false
   fallen.splice(index,1)
   const {patient,ref}=o
   o=make(0,o,o.type||0,o.scale,patient?patient.kind?0:patient.id:o.id)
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
 function freeSpot(o){
  for(const r of [.4,.63,.86,1.09])for(let i=0;i<12;i++){
   const a=(o.angle||0)+i*Math.PI/6
   const p=fieldcraft.counterSpot(o.x+r*Math.cos(a),o.y+r*Math.sin(a),o.z)
   if(p&&items.every(t=>t===held||dist(t,p)>.31))return p
  }
 }
 const art=path=>'<svg viewBox="0 0 32 32" width="100%" height="100%" fill="none" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path stroke="currentColor" d="'+path+'"/></svg>'
 function actions(o){
  const options=[]
  const add=(name,note,path,run,disabled=false)=>options.push({name,note,art:art(path),disabled,run})
  const work=(action,finish,other,motion=0)=>()=>{
   const duration=motion===6?2.4:motion===4?2:motion===3?1.28:1.6
   task={action,o,other,finish,start:s.time,motion,duration}
  }
  const change=k=>{o.kind=k;notify(name(o)+' ready')}
  const part=(label,desc,path,kind,flag)=>{
   const free=freeSpot(o)
   add(label,free?desc:'Clear space beside it',path,work(label,()=>{
    const p=freeSpot(o)
    if(!p)return notify('Clear space on the table')
    o[flag]=true;make(kind,p,o.type);notify(names[kind]+' · On the table')
   },null,kind===10?3:kind===5?4:kind===6?5:1),!free)
  }
  if(o.patient)add('Apply wrap','First aid · Wrap and release','M4 11l7-7 17 17-7 7zM9 16l-5 5 7 7 5-5M23 16l5-5-7-7-5 5M13 16h6m-3-3v6',work('Wrapping',()=>{
   if(!o.patient)return notify('No longer responsive')
   const p=releaseSpot(o)
   if(!p)return notify('Clear a safe space beside the table')
   trail.wake(o.patient,{...o,...p,bandaged:true})
   remove(o);notify('Wrap applied · Back on their feet')
  },null,6))
  add('Pick up','Move this piece','M5 21v-8q0-3 3-1l4 4V5q2-4 4 0v9-7q2-3 4 0v8-5q2-3 4 0v6-3q3-3 3 2v6l-4 7H12Z',()=>lift(o))
  if(!o.kind&&!o.patient){
   if(bird(o)){
    if(!o.plucked)part('Pluck','Gather feathers','M4 28L22 10M8 24Q6 4 28 4Q28 22 8 24M15 17H24',4,'plucked')
    if(!o.egg)part('Collect egg','One egg per bird','M16 4C10 4 5 16 7 22C10 30 22 30 25 22C27 16 22 4 16 4ZM12 16l2-4',10,'egg')
   }else if(!o.skinned&&['Reptiles','Mammals'].includes(family(o.type)))part('Skin','Roll the hide','M8 6h16v20H8a4 4 0 0 1 0-8h16M14 6v12M18 6v12',5,'skinned')
   if(horns(o))part('Remove horns','Keep the pair','M4 4Q4 21 14 20V27Q1 23 4 4ZM28 4Q28 21 18 20V27Q31 23 28 4Z',6,'dehorned')
   add('Prepare food','Knife · Uses the animal','M4 28L12 20M9 17L15 23M12 18L27 3Q30 16 15 21Z',work('Preparing',()=>change(3)))
   add('Keep head','Trophy · Uses the animal','M5 5L13 10H19L27 5L24 19L16 27L8 19ZM12 16h.1M20 16h.1',work('Preparing trophy',()=>change(7),null,7))
  }
  if(o.kind===10)add('Make egg dish','Prepare one meal','M4 17h24q-2 11-12 11T4 17M11 12q-4-4 0-8M20 12q-4-4 0-8',work('Cooking',()=>change(9),null,8))
  if([3,9].includes(o.kind))add('Eat','Restore up to 25 HP','M16 27L4 14Q2 2 12 6L16 10L20 6Q30 2 28 14Z',()=>{remove(o);trail.eat();save();notify('Meal eaten')})
  for(const [piece,product] of lashings){
   if(o.kind===piece||o.kind===1){
    const mate=items.find(v=>v.kind===(o.kind===1?piece:1)&&v.anchor&&dist(v,o)<=1.7)
    if(!mate&&o.kind===1&&piece!==7)continue
    const note=mate?'Bind · '+names[product]:o.kind===1?'Add a head, stone, horns, hide or feathers':'Set a stick beside it'
    add(product===8?'Attach':names[product],note,'M16 29V16M8 5L16 9L24 5L22 16L16 20L10 16ZM11 24H21',
     work('Binding',()=>{
      const head=o.kind===piece?o:mate
      remove(head===o?mate:o);head.kind=product;notify(name(head)+' ready')
     },mate,product===8?2:product),!mate)
   }
   if(o.kind===product)add('Unbind','Recover both pieces','M5 20L12 13M20 13L27 6M5 6L27 28',work('Unbinding',()=>{
    const p=freeSpot(o);if(!p)return notify('Clear space on the table')
    make(1,p);change(piece)
   },null,10))
  }
  show(o,options)
 }
 return {patients:()=>items.filter(o=>o.patient),save,populate,camera,use,primary,controls,people,choose,get options(){return picker?.options},get busy(){return !!(picker||task)},
  lean(delta){if(progress?.[0]>0)for(let i=0;i<3;i++)progress[1+i]-=delta[i]},
  treating:id=>items.some(o=>o.patient?.kind&&o.patient.id===id),
  get priority(){return !!(focus?.anchor||focus?.patient||held||picker||task)},
  get food(){return [3,9,10].includes(held?.kind)?'Meat':null},get title(){return title},get label(){return label},
  seed(x,y,z){
   if(!globalThis.fieldSession)return
   make(0,{x,y,z},species.findIndex(v=>/mallard/i.test(v)),.6)
   make(1,{x:x+.76,y,z})
  }}
})()
