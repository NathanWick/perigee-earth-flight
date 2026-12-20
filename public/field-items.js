// Portable things live in the world. A held preview never mutates the saved
// position. A preparation commits once, only while its inputs still exist.
globalThis.fieldItems=(()=>{
 const key='perigee.loose.v1',items=[]
 const names=['','Stick','Stone','Field meal','Feathers','Hide','Horns','Head','Trophy staff','Egg dish','Egg','Stone hatchet','Feather fan','Horn fork','Hide mallet']
 // [head, stick] is one recipe in the same system as other lashings.
 const lashings=[[7,8],[2,11],[4,12],[6,13],[5,14]]
 const bird=o=>family(o.type)==='Birds'
 const horns=o=>/deer|elk|moose|bison|buffalo|goat|ibex|sheep|antelope|gazelle|kudu|oryx|rhino|yak|caribou/i.test(species[o.type])&&!o.dehorned
 const name=o=>!o.kind?species[o.type]:[7,8,10].includes(o.kind)?species[o.type]+' '+names[o.kind].toLowerCase():names[o.kind]
 const height=o=>[.34*o.scale,.04,.09,.1,.05,.1,.08,.15,.79,.1,.1,.08,.06,.08,.09][o.kind]
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)
 let loaded=false,held,spot,focus,site,task,fallen,title='',label='',rows,progress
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
    items.push(o)
    if(o.id&&!o.kind)m.defeat(o.id,s.time+1e9)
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
 function available(){return s.walk&&!s.trip&&!s.body&&!s.climb&&!s.riding&&!fieldcraft.seated&&!fieldcraft.placing&&!room}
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
   if(body&&(o.kind||o.ref||o.age<.25))return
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
  return found
 }
 function populate(m,bodies,x,y,push){
  if(!m.portableData)return
  if(!rows||rows.buffer!==m.memory.buffer){
   rows=new Float32Array(m.memory.buffer,m.portableData(),1280)
   progress=new Float32Array(m.memory.buffer,m.portableCount(0),5)
  }
  progress[0]=0;label=title='';focus=site=spot=null;fallen=bodies
  if(room||s.body!==0){m.portableCount(0);task=held=null;return}
  if(!loaded)load(m)
  const eye=(s.feet??m.elevation(x,y))+1.72+(s.jump||0),tilt=s.tilt||0
  const dir=[Math.sin(s.yaw)*Math.cos(tilt),Math.cos(s.yaw)*Math.cos(tilt),-Math.sin(tilt)]
  const active=available()
  if(!active)held=null
  if(!items.length&&!bodies.length&&!fieldcraft.siteHint){m.portableCount(0);return}
  const nearby=items.filter(o=>o===held||Math.abs(o.x-x)<100&&Math.abs(o.y-y)<100)
  if(nearby.length>128){
   const range=o=>o===held?-1:Math.hypot(o.x-x,o.y-y)
   nearby.sort((a,b)=>range(a)-range(b))
  }
  for(const o of nearby)if(o!==held)support(o,m)
  if(task){
   const {o,other}=task
   if(!active||!o.anchor||!items.includes(o)||Math.hypot(o.x-x,o.y-y)>3.65||
       other&&(!items.includes(other)||!other.anchor||dist(o,other)>1.7)){
    task=null;notify('Work stopped · Return to the table')
   }else{
    const t=(s.time-task.start)/1.6
    if(t>=1){
     const end=task.finish;task=null;end();save()
    }else{
     progress.set([Math.max(.001,t),o.x-x,o.y-y,o.z-eye,task.motion])
     title=name(o);label=task.action+' · '+Math.floor(t*100)+'%'
    }
   }
  }else if(active&&!paused&&!panel){
   if(held){
    spot=destination(m,x,y,eye,dir)
    if(spot?.anchor&&nearby.some(v=>v!==held&&dist(v,spot)<.29))spot=freeSpot(spot)
    title=name(held)
    label=spot?.anchor?'Set on table':spot?'Set down':'Aim at a clear spot'
   }else{
    focus=target(m,x,y,eye,dir)
    if(focus){
     title=name(focus)
     label=focus.anchor?'Table actions':[3,9].includes(focus.kind)?'Use meal':'Pick up'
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
   let p=o===held&&spot?spot:o
   if(o===held&&(!spot||!spot.anchor&&spot.z<eye-1.3&&dir[2]>-.4&&Math.hypot(spot.x-x,spot.y-y)>1.3)){
    p={x:x+dir[0]*1.22,y:y+dir[1]*1.22,z:eye+dir[2]*1.22-height(o)-.29}
   }
   const yaw=o===held?s.yaw:o.yaw
   if(!o.kind){
    push({id:o.id||0x76dc901,type:o.type,scale:o.scale,x:p.x,y:p.y,z:p.z,a:yaw,phase:0,motion:0,
     color:0,resident:true,graze:1,glance:1.54,highlight:glow&&(o===held||o===focus)},-5)
   }else if(n<128){
    const outline=(o===focus||o===held)&&glow
    rows.set([p.x,p.y,p.z,o.kind,yaw,o.type,+bird(o)+2*outline,p.x-Math.fround(p.x),p.y-Math.fround(p.y),+horns(o)],10*n++)
   }
  }
  m.portableCount(n)
 }
 function camera(p){
  if(!task)return p
  const [x,y]=alpine.local(s),o=task.o,t=(s.time-task.start)/1.6
  const w=Math.max(0,Math.min(1,t*5,(1-t)*5)),a=Math.atan2(o.x-x,o.y-y)-s.yaw
  const yaw=s.yaw+Math.atan2(Math.sin(a),Math.cos(a))*w
  const pitch=Math.atan2(s.feet+1.72+s.jump-o.z-.12,Math.hypot(o.x-x,o.y-y))
  return {...view({...s,third:false,yaw,cameraPitch:s.tilt+w*(pitch-s.tilt)}),buildThird:false,fov:1.235}
 }
 function lift(o){
  held=o;focus=site=null;label=''
  notify(name(o)+' · Aim at a table or the ground')
 }
 function use(){
  if(!available()||paused||panel)return false
  if(task)return true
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
   if(index<0||o.kind||o.ref)return false
   fallen.splice(index,1)
   o=make(0,o,o.type,o.scale,o.id);save()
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
  const options=[],exit=()=>menu(false)
  const add=(name,note,path,fn,disabled=false)=>options.push({name,note,art:art(path),disabled,choose(){exit();fn()}})
  const work=(action,finish,other,motion=0)=>()=>{
   task={action,o,other,finish,start:s.time,motion}
  }
  const change=k=>{o.kind=k;notify(name(o)+' ready')}
  const part=(label,desc,path,kind,flag)=>{
   const free=freeSpot(o)
   add(label,free?desc:'Clear space beside it',path,work(label,()=>{
    const p=freeSpot(o)
    if(!p)return notify('Clear space on the table')
    o[flag]=true;make(kind,p,o.type);notify(names[kind]+' · On the table')
   },null,kind===10?3:kind===5?0:1),!free)
  }
  add('Pick up','Move this piece','M5 21v-8q0-3 3-1l4 4V5q2-4 4 0v9-7q2-3 4 0v8-5q2-3 4 0v6-3q3-3 3 2v6l-4 7H12Z',()=>lift(o))
  if(!o.kind){
   if(bird(o)){
    if(!o.plucked)part('Pluck','Gather feathers','M4 28L22 10M8 24Q6 4 28 4Q28 22 8 24M15 17H24',4,'plucked')
    if(!o.egg)part('Collect egg','One egg per bird','M16 4C10 4 5 16 7 22C10 30 22 30 25 22C27 16 22 4 16 4ZM12 16l2-4',10,'egg')
   }else if(!o.skinned&&['Reptiles','Mammals'].includes(family(o.type)))part('Skin','Roll the hide','M8 6h16v20H8a4 4 0 0 1 0-8h16M14 6v12M18 6v12',5,'skinned')
   if(horns(o))part('Remove horns','Keep the pair','M4 4Q4 21 14 20V27Q1 23 4 4ZM28 4Q28 21 18 20V27Q31 23 28 4Z',6,'dehorned')
   add('Prepare food','Knife · Uses the animal','M4 28L12 20M9 17L15 23M12 18L27 3Q30 16 15 21Z',work('Preparing',()=>change(3)))
   add('Keep head','Trophy · Uses the animal','M5 5L13 10H19L27 5L24 19L16 27L8 19ZM12 16h.1M20 16h.1',work('Preparing trophy',()=>change(7)))
  }
  if(o.kind===10)add('Make egg dish','Prepare one meal','M4 17h24q-2 11-12 11T4 17M11 12q-4-4 0-8M20 12q-4-4 0-8',work('Preparing',()=>change(9)))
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
     },mate,2),!mate)
   }
   if(o.kind===product)add('Unbind','Recover both pieces','M5 20L12 13M20 13L27 6M5 6L27 28',work('Unbinding',()=>{
    const p=freeSpot(o);if(!p)return notify('Clear space on the table')
    make(1,p);change(piece)
   },null,2))
  }
  menu(true);$('menu').close()
  itemDial.show({title:name(o),detail:o.anchor?'Field table':'Meal',items:options,exit,list:()=>{exit();lift(o)},listName:'Pick up'})
 }
 return {populate,camera,use,get title(){return title},get label(){return label},
  seed(x,y,z){
   if(!globalThis.fieldSession)return
   make(0,{x,y,z},species.findIndex(v=>/mallard/i.test(v)),.6)
   make(1,{x:x+.76,y,z})
  }}
})()
