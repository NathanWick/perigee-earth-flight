// Portable things live in the world. A held preview never mutates the saved
// position. A preparation commits once, only while its inputs still exist.
globalThis.fieldItems=(()=>{
 // Creatures live by their own clock (living-clock.js), the player by s.time.
 const alive=()=>globalThis.livingClock?.now()??s.time
 const key='perigee.loose.v1',items=[],solids=[]
 const sorts=kinds.loose,names=['',...sorts.slice(1).map(k=>k.name)]
 // What becomes of things here is the game's own list. Its names are turned
 // into the numbers that saves keep: [head, handle, product].
 const number=id=>kinds.list[id].loose,lashings=makings.bindings.map(row=>row.map(number))
 const parts=makings.becomes.animal
 const bird=o=>family(o.type)==='Birds'
 const horns=o=>['antler','rack','ram','ibex','cow','goat'].includes(lifeProfiles[o.type]?.sexes.horn)&&!o.dehorned&&(globalThis.wildTraits?.of(o)?.horn??1)>0
 const name=o=>o.patient?(o.patient.kind?characters.name(o.patient.id,o.patient.kind):species[o.type])+' · Injured':!o.kind?species[o.type]:[7,8,10].includes(o.kind)?species[o.type]+' '+names[o.kind].toLowerCase():rock(o)?'Rock':names[o.kind]
 const TAU=2*Math.PI
 // Measured bounds of the resting rig at scale 1, in metres. The centre is
 // the middle of the whole animal, which is not where its rig is anchored.
 const shape=o=>{
  const [x0,x1,y0,y1,h,belly]=(globalThis.restShapes?.[o.type]||[-90,90,-65,45,80,0]).map((v,i)=>i<5?v/100:v)
  return {w:(x1-x0)/2,h:(y1-y0)/2,cx:(x0+x1)/2,cy:(y0+y1)/2,tall:h,belly}
 }
 const height=o=>o.kind?sorts[o.kind].high*(bulky(o)?o.scale:1):o.anchor?.5*shape(o).tall*o.scale:.34*o.scale
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)
 // A stone fits a palm. A rock keeps the size it had on the hillside and
 // takes both arms. Its scale is relative to the small stone.
 const rock=o=>o.kind===2&&o.scale>1
 const {rockScale}=things
 // A whole bush, roots and all. Its scale is its height in metres, and its id
 // holds which one it was (`Pulled` in source/stand.h). It takes both arms too.
 const SHRUB=kinds.list.bush.loose,shrub=o=>o.kind===SHRUB,bulky=o=>rock(o)||shrub(o)
 let loaded=false,aim=null,held,spot,focus,site,task,fallen,title='',label='',rows,looks,progress
 // Stay in the live first-person view. This strip owns the primary action
 // while open, including the laser trigger and the controller's use button.
 const bar=globalThis.document?.getElementById?.('tableActions')
 const people=[]
 let picker,session
 const same=(a,b)=>!!a?.anchor&&!!b?.anchor&&fieldcraft.sameCounter(a.anchor,b.anchor)
 const contents=o=>items.filter(t=>t!==held&&same(t,o))
 // A table's contents, with any large animal lying beside it.
 const bundle=o=>{
  const anchor=bench(o)
  return anchor?items.filter(t=>t!==held&&dist(t,o)<14&&same({anchor:bench(t)},{anchor})):[o]
 }
 const ease=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)}
 const glides=new WeakMap()
 // One pose for drawing, wherever the object is. c shifts an animal from its
 // rig's anchor (on the ground) to its visual centre (on a table or in hand).
 // b rests a low, sprawling animal on its belly for work.
 function pose(o){
  const table=!!o.anchor&&!o.cargo
  return {x:o.x,y:o.y,z:o.z,a:o.yaw,k:o.scale,c:+table,b:+(table||!!bench(o))}
 }
 const turn=(a,b,t)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t
 function blend(p,q,t){
  const v={a:turn(p.a,q.a,t)}
  for(const k of ['x','y','z','k','c','b'])v[k]=p[k]+(q[k]-p[k])*t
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
 function move(o,p){
  const from=displayed(o)
  // Turn with the boards, but keep whichever way round it already lies.
  const flip=o.anchor&&Math.cos(o.yaw-p.a)<0?Math.PI:0
  place(o,p);o.yaw=p.a+flip
  if(dist(from,p)>.01)glide(o,from)
 }
 // Conservative half extents of portable meshes, aligned to the grain.
 // Everything keeps its real size on the worktop.
 const bounds=[null,[.34,.12],[.16,.16],[.23,.23],[.29,.15],[.1,.14],[.19,.17],
  [.3,.19],[.3,.19],[.23,.23],[.09,.09],[.35,.24],[.43,.26],[.4,.2],[.37,.13],[.42,.42]]
 const bigger='Table is full · Clear a space or get a bigger table'
 function footprint(o){
  if(bulky(o))return bounds[o.kind].map(v=>v*o.scale)
  if(o.kind)return bounds[o.kind]
  if(o.patient?.kind)return [1.08,.44]
  const {w,h}=shape(o)
  return [w*o.scale,h*o.scale]
 }
 // Heads and tails may hang past the ends of a table, and the legs of an
 // animal lying on its side may reach over the edge they point to. The torso
 // always lies on the boards.
 const overhang=o=>o.kind?[1,1]:o.patient?.kind?[1.4,1]:[1.22,shape(o).belly?1:.4]
 const holds=(p,w,h,over,side)=>w/over[0]+.004<=p.along&&
  (side<=0&&h+.004<=p.high&&h*over[1]+.004<=p.low||side>=0&&h+.004<=p.low&&h*over[1]+.004<=p.high)
 const fitsTable=(o,anchor)=>{
  const [w,h]=footprint(o),over=overhang(o)
  return fieldcraft.counterTop(anchor).some(p=>holds(p,w,h,over,0))
 }
 const animal=o=>!o.kind&&!o.patient?.kind
 // The corners of an animal's bounds are empty. Let small parts tuck in.
 const tuck=(a,b)=>a.soft!==b.soft?.86:1
 // Put o where the player points, or front-centre, and leave the rest alone
 // if possible. Only then repack from a corner. Nothing ever changes size,
 // and nothing moves until the whole layout works.
 function arrange(o,preview=false,skip=null,anchor=o.anchor,at=null){
  const seats=fieldcraft.counterTop(anchor)
  if(!seats.length)return false
  const [x,y]=alpine.local(s)
  let u=0,v=0
  for(const p of seats){u+=p.x;v+=p.y}
  u/=seats.length;v/=seats.length
  const d=Math.hypot(x-u,y-v)||1,front={x:u+.15*(x-u)/d,y:v+.15*(y-v)/d}
  const settled=!!o.anchor&&items.includes(o)&&same(o,{anchor})
  const wish=at||(settled?o:front),A=fieldcraft.counterAnchor(anchor).a
  // Which edge the legs point to: 1 is up the board frame, -1 is down.
  const legs=t=>(t!==o||settled?Math.cos(t.yaw-A):(y-v)*Math.cos(A)-(x-u)*Math.sin(A))<0?-1:1
  const entries=[o,...contents({anchor}).filter(t=>t!==o&&t!==skip)].map(t=>{
   const [w,h]=footprint(t)
   return {t,w,h,over:overhang(t),soft:animal(t),side:legs(t)}
  })
  for(const compact of [false,true]){
   const order=entries.slice().sort(compact?(a,b)=>b.h-a.h||b.w-a.w:
    (a,b)=>(settled?0:(a.t===o)-(b.t===o))||b.w*b.h-a.w*a.h)
   const plan=[]
   for(const e of order){
    let best,score=Infinity
    for(const p of seats){
     if(!holds(p,e.w,e.h,e.over,e.side))continue
     if(plan.some(q=>{
      const f=tuck(e,q),a=e.soft?f:1,b=q.soft?f:1
      return Math.abs(q.p.u-p.u)<e.w*a+q.w*b+.03&&Math.abs(q.p.v-p.v)<e.h*a+q.h*b+.03
     }))continue
     const goal=e.t===o?wish:e.t
     // Keep heads and tails on the boards where there is room for them.
     const cost=compact?p.v*100+p.u:Math.hypot(p.x-goal.x,p.y-goal.y)+(e.t===o?3*Math.max(0,e.w-p.along)+3*Math.max(0,e.h-p.across):0)
     if(cost<score){score=cost;best=p}
    }
    if(!best)break
    plan.push({...e,p:best})
   }
   if(plan.length<entries.length)continue
   if(preview){const q=plan.find(q=>q.t===o);return {...q.p,face:A+(q.side<0?Math.PI:0)}}
   for(const {t,p} of plan)move(t,p)
   return true
  }
  return false
 }
 // An animal on the ground is drawn from its rig's anchor. These convert
 // between that and the middle of its measured bounds.
 function rooted(o,x,y,a){
  const {cx,cy}=shape(o),C=Math.cos(a)*o.scale,S=Math.sin(a)*o.scale
  return {x:x-cx*C+cy*S,y:y-cx*S-cy*C,a}
 }
 function frameOf(o){
  const [w,h]=footprint(o),a=o.anchor?o.yaw:o.yaw??o.a??0,{x,y}=rooted(o,0,0,a)
  return {w,h,a,x:o.x-(o.anchor?0:x),y:o.y-(o.anchor?0:y)}
 }
 const local=(b,x,y)=>{
  const c=Math.cos(b.a),d=Math.sin(b.a)
  return [(x-b.x)*c+(y-b.y)*d,(y-b.y)*c-(x-b.x)*d]
 }
 // Distance from a point to the outline of an animal, 0 inside.
 function gap(b,x,y){
  const [u,v]=local(b,x,y)
  return Math.hypot(Math.max(0,Math.abs(u)-b.w),Math.max(0,Math.abs(v)-b.h))
 }
 const range=(o,x,y)=>o.anchor||!animal(o)?Math.hypot(o.x-x,o.y-y):gap(frameOf(o),x,y)
 function ground(m,x,y,z){
  const base=m.footing(x,y,z)
  return fieldcraft.timberFloor(x,y,base,z)
 }
 // Open ground for something b.w by b.h, with no wall, tree, table or step.
 function open(m,b,z,slope){
  const n=Math.min(4,Math.ceil(b.w/.45)),k=Math.min(3,Math.ceil(b.h/.45)),c=Math.cos(b.a),d=Math.sin(b.a)
  for(let i=-n;i<=n;i++)for(let j=-k;j<=k;j++){
   const u=b.w*i/n,v=b.h*j/k,x=b.x+u*c-v*d,y=b.y+u*d+v*c,h=m.footing(x,y,z+.5)
   if(Math.abs(h-z)>.25+slope*Math.hypot(u,v)||m.torchSolid(x,y,h+.35)||m.waterDepth(x,y)>.36)return false
   if(fieldcraft.timberFloor(x,y,h,h+1.65)>h+.1)return false
  }
  return !m.treeNear?.(b.x,b.y,Math.min(b.w,b.h))
 }
 // An animal that is too big for the table lies full size on the ground
 // beside it, close to the player, and is worked on there.
 function beside(o,anchor){
  const at=fieldcraft.counterAnchor(anchor),seats=fieldcraft.counterTop(anchor)
  if(!at||!seats.length)return
  const m=alpine.hydro(),[x,y]=alpine.local(s),[w,h]=footprint(o)
  let u0=Infinity,u1=-Infinity,v0=Infinity,v1=-Infinity
  for(const p of seats){u0=Math.min(u0,p.u);u1=Math.max(u1,p.u);v0=Math.min(v0,p.v);v1=Math.max(v1,p.v)}
  const U=(u0+u1)/2,V=(v0+v1)/2,W=(u1-u0)/2+.3,H=(v1-v0)/2+.3,C=Math.cos(at.a),S=Math.sin(at.a)
  const mx=at.x+U*C-V*S,my=at.y+U*S+V*C,tall=shape(o).tall*o.scale,list=[]
  for(const turned of [0,1]){
   const e=turned?h:w,f=turned?w:h
   for(const [i,j] of [[1,0],[-1,0],[0,1],[0,-1]])for(let k=-4;k<=4;k++){
    const u=U+(i?i*(W+e):k/4*(W+e)),v=V+(j?j*(H+f):k/4*(H+f))
    const b={x:at.x+u*C-v*S,y:at.y+u*S+v*C,a:at.a+turned*Math.PI/2,w,h}
    const d=gap(b,x,y)
    if(d<.4||Math.hypot(b.x-x,b.y-y)<.45*o.scale+.3)continue
    // Keep the table in view: off to a side, not in front of it or behind
    // the player, and further back the taller the animal is.
    let hides=false
    for(let q=.1;q<1;q+=.1)hides||=gap(b,x+(mx-x)*q,y+(my-y)*q)<.25
    const ahead=((b.x-x)*(mx-x)+(b.y-y)*(my-y))/(Math.hypot(b.x-x,b.y-y)*Math.hypot(mx-x,my-y)||1)
    b.cost=Math.abs(d-.7-.25*tall)+.12*Math.abs(k)+4*hides+1.2*Math.max(0,.6-ahead)
    list.push(b)
   }
  }
  list.sort((a,b)=>a.cost-b.cost)
  for(const slope of [.25,.7])for(const b of list){
   const z=ground(m,b.x,b.y,at.z-.2)
   if(Math.abs(z-(s.feet??z))>2||!open(m,b,z,slope))continue
   return {...rooted(o,b.x,b.y,facing({...b})),z}
  }
 }
 // Parts that do not fit on the table go on the ground at the player's feet.
 function floorSpot(o,kind){
  const m=alpine.hydro(),[x,y]=alpine.local(s),[w,h]=footprint({...o,kind}),z=s.feet??m.footing(x,y,o.z+.3)
  const toward=Math.atan2(o.y-y,o.x-x),nearby=items.filter(t=>t!==held&&!t.anchor&&!t.cargo&&dist(t,{x,y,z})<12)
  for(const r of [.8,1.1,1.45,1.8])for(let i=0;i<13;i++){
   const a=toward+(i%2?1:-1)*Math.ceil(i/2)*.5,b={x:x+r*Math.cos(a),y:y+r*Math.sin(a),a:-s.yaw,w,h}
   if(nearby.some(t=>animal(t)?gap(frameOf(t),b.x,b.y)<Math.max(w,h)+.03:Math.hypot(t.x-b.x,t.y-b.y)<Math.max(w,h)+Math.max(...footprint(t))))continue
   const base=ground(m,b.x,b.y,z+.3)
   if(open(m,b,base,.6))return {x:b.x,y:b.y,z:base,a:b.a}
  }
 }
 // The table that a too-big animal is lying beside, if any.
 const stations=new WeakMap()
 function bench(o){
  if(!o)return
  if(o.anchor)return o.anchor
  if(!animal(o)||o.cargo||o===held||!items.includes(o))return
  const old=stations.get(o)
  if(old&&s.time>=old.time&&s.time-old.time<.25&&old.x===o.x&&old.y===o.y)return old.anchor
  const b=frameOf(o),p=fieldcraft.counterNear(b.x,b.y,o.z,Math.hypot(b.w,b.h)+1)
  const anchor=p&&gap(b,p.x,p.y)<1&&!fitsTable(o,p.anchor)?p.anchor:undefined
  stations.set(o,{time:s.time,x:o.x,y:o.y,anchor})
  return anchor
 }
 // Lie with the legs (or the near edge) toward the player.
 function facing(p){
  const [x,y]=alpine.local(s)
  return p.a+((x-p.x)*Math.sin(p.a)-(y-p.y)*Math.cos(p.a)>0?Math.PI:0)
 }
 // On the table if it fits there, otherwise beside it if it never could.
 function seat(o,p){
  const fit=arrange(o,true,null,p.anchor,p)
  return {fit,floor:!fit&&animal(o)&&!fitsTable(o,p.anchor)?beside(o,p.anchor):null}
 }
 // Hovering should cost one layout per approach, not one per frame.
 // Always solve again on release in case a board or another item moved.
 let hover
 function fitPreview(table,x,y){
  if(!hover||hover.held!==held||!same(table,hover.table)||
     Math.abs(table.z-hover.table.z)>.01||Math.hypot(x-hover.x,y-hover.y)>.18||dist(table,hover.table)>.05||
     s.time<hover.at||s.time-hover.at>.25){
   hover={held,table,x,y,at:s.time,...seat(held,table)}
  }
  table.fit=hover.fit;table.floor=hover.floor
 }
 const crowded=o=>fitsTable(o,o.anchor)?bigger:'No room beside the table · Clear a space'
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
  const next=[result,o,...contents(o)].find(t=>items.includes(t)&&bench(t))
  if(!next)return close()
  if(next.anchor)arrange(next)
  actions(next)
 }
 function cycle(dir){
  if(!picker)return
  const list=bundle(picker.o)
  if(list.length>1)actions(list[(list.indexOf(picker.o)+dir+list.length)%list.length])
 }
 function take(){
  const o=picker?.o||focus
  if(task||held||!bench(o)||!available()||paused||panel||!items.includes(o))return false
  lift(o);return true
 }
 function controls(k){
  if(!picker&&!task)return false
  if(k==='Escape'){
   if(task){task=null;notify('Work stopped')}
   close()
  }else if(picker){
   if(k==='KeyY')take()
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
  const switchable=bundle(o).length>1
  for(const b of bar.querySelectorAll('[data-cycle]')){
   b.hidden=!switchable
   b.onclick=()=>cycle(+b.dataset.cycle)
  }
  const grab=bar.querySelector('[data-grab]')
  grab.hidden=!bench(o)
  grab.onclick=take
  bar.querySelector('strong').textContent=name(o)
  bar.querySelector('footer').textContent=typeof pad!=='undefined'&&pad.using?
   pad.legend((switchable?'↑↓ Item · ':'')+'← → Action · A Use · '+(bench(o)?'Y Pick up · ':'')+'B Back'):
   (switchable?'↑↓ Item · ':'')+'← → Action · Enter Use · '+(bench(o)?'Y Pick up · ':'')+'Esc Back'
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
  return (held||bench(focus)||focus?.patient)&&use()
 }
 // Release beside the worktop, never inside it or through a wall.
 function releaseSpot(o){
  const m=alpine.hydro(),[x,y]=alpine.local(s)
  const a=Math.atan2(y-o.y,x-o.x),r=Math.max(.34,Math.min(.96,o.scale*.45))
  for(const reach of [1.3,1.85,2.45,3.15])for(let i=0;i<16;i++){
   const d=a+Math.PI*(.5+i/8),u=o.x+Math.cos(d)*reach,v=o.y+Math.sin(d)*reach
   if(Math.hypot(u-x,v-y)<r+.45)continue
   const z=m.footing(u,v,o.z+.3)
   if(Math.abs(z-o.z)>2.25||m.ceiling(u,v,z)<z+Math.max(1.9,o.scale*1.5)||m.solidHit?.(u,v,z,r,2)||m.waterDepth(u,v)>.36)continue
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
    if(!Number.isFinite(o.died))delete o.died
    if(!(o.whole>0&&o.whole<=12))delete o.whole
    items.push(o)
    if(o.cargo)globalThis.cargo?.attach?.(o)
    if(o.id&&!o.kind&&!o.patient?.pet)m.defeat(o.id,alive()+1e9)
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
   if(p.breed)o.breed=p.breed
   if(p.fatigue>0)o.fatigue=p.fatigue
   if(Number.isFinite(p.died))o.died=p.died
   if(p.whole>0)o.whole=p.whole
  }
  place(o,p);items.push(o)
  return o
 }
 function remove(o){const i=items.indexOf(o);if(i>=0)items.splice(i,1)}
 // Break a rock where it lies. Returns how many pieces came of it.
 function split(o){
  const parts=room?[]:things.split(o),m=alpine.hydro(),layer=Math.floor(o.id/2**32)
  if(items.includes(o)){remove(o);glides.delete(o);if(focus===o)focus=null}
  const turn=2*Math.PI*Math.random(),made=parts.map((k,i)=>{
   const a=turn+i*2.1+.5*Math.random(),d=.13*o.scale+.17*k,x=o.x+d*Math.cos(a),y=o.y+d*Math.sin(a)
   const p=make(2,{x,y,z:m.footing(x,y,o.z+.4)},0,k,Math.floor(2**32*Math.random())+layer*2**32)
   p.yaw=2*Math.PI*Math.random()
   glide(p,{x:o.x,y:o.y,z:o.z,a:p.yaw-2,k,c:0,b:0},.34+.1*i,.16+.1*Math.random(),true)
   return p
  })
  save()
  return made.length
 }
 // A loose rock the pickaxe can reach.
 const rockAimed=()=>!held&&focus&&rock(focus)&&items.includes(focus)&&!focus.anchor&&!focus.cargo?focus:null
 function available(){return s.walk&&!s.trip&&(s.body||0)===(globalThis.groundId||0)&&!s.climb&&!s.riding&&!s.rover&&!fieldcraft.seated&&!fieldcraft.placing&&!room&&
   globalThis.cargo?.holding==null&&!globalThis.cargo?.box?.held&&!globalThis.plumbing?.holding}
 const supports=new WeakMap(),nudges=new WeakMap(),carried=new Map()
 const checked=new WeakSet()
 function misfit(o){
  if(!fitsTable(o,o.anchor))return true
  const b=frameOf(o)
  return contents(o).some(t=>{
   if(t===o)return false
   const [u,v]=local(b,t.x,t.y)
   return Math.abs(u)<.6*b.w&&Math.abs(v)<.6*b.h // Buried in the body.
  })
 }
 let ghost,pull=things.drag()
 // What lies on a vehicle goes along by the rule in frames.js. Only its place
 // is kept, as for anything that lies about, so it is found on the vehicle again.
 const aboard=new WeakMap();let decks=[],last=0,noted=0,moved=false
 function ride(o,dt){
  let r=aboard.get(o)
  if(!r){
   if(o.anchor||!decks.length)return false
   const on=frames.under(decks,[o.x,o.y,o.z]);if(!on||o.z-on.z>.1)return false
   aboard.set(o,r={yaw:o.yaw,body:{p:[o.x,o.y,on.z],v:[...on.of.v],axes:frames.upright},was:[...on.of.v]})
   frames.lie(r.body,on.of);supports.delete(o)
  }else{
   const {body}=r,{of}=body.rest
   if(of.gone||!frames.lug(body,r.was,dt,gravityHere())){
    frames.free(body);aboard.delete(o)
    // Over the edge it flies on like anything that is thrown.
    const fall=globalThis.cargo?.loft?.(o);if(fall)fall.push(body.v)
    return !!fall
   }
   r.was=[...of.v]
  }
  const {p,axes}=r.body
  if(Math.hypot(o.x-p[0],o.y-p[1],o.z-p[2])>.004)moved=true
  Object.assign(o,{x:p[0],y:p[1],z:p[2],yaw:r.yaw+Math.atan2(axes[0][1],axes[0][0])})
  return true
 }
 function support(o,m){
  if(o.anchor){
   const p=fieldcraft.counterAnchor(o.anchor)
   if(p?.preview){carried.set(o,p);return}
   if(p){
    if(Number.isFinite(o.angle))o.yaw+=p.a-o.angle
    place(o,p)
    // Saves from build 224 can hold animals that were shrunk to fit.
    if(!checked.has(o)){
     checked.add(o)
     if(animal(o)&&misfit(o)&&!arrange(o)){
      const q=beside(o,o.anchor)
      if(q){delete o.anchor;place(o,q);o.yaw=q.a}
     }
    }
    return
   }
   // The board is gone. Drop from where it was last seen.
   const from=displayed(o)
   delete o.anchor
   supports.delete(o)
   glide(o,from,.4,0,true)
  }
  const due=supports.get(o)
  if(due&&due.rev===m.worldRevision()&&s.time<due.time)return
  supports.set(o,{rev:m.worldRevision(),time:s.time+.3})
  const ground=m.footing(o.x,o.y,o.z+.25)
  o.z=fieldcraft.timberFloor(o.x,o.y,ground,o.z+.12)
 }
 // The shape by which one is aimed at, and the bodies that are free to take.
 function outline(o,body){
  if(!o.anchor&&animal(o)){
   const b=frameOf(o)
   if(Math.max(b.w,b.h)>=.6){
    const sin=Math.cos(b.a),cos=Math.sin(b.a),high=o.z+shape(o).tall*o.scale
    return {foot:o.z,hull:{x:b.x,y:b.y,sin,cos,length:b.w,width:b.h,reach:Math.hypot(b.w,b.h),
     local:(u,v)=>[(u-b.x)*sin+(v-b.y)*cos,(u-b.x)*cos-(v-b.y)*sin],bottom:()=>o.z,top:()=>high}}
   }
  }
  const r=!o.kind?Math.max(.36,Math.min(1.15,.56*o.scale)):o.kind===8?.54:rock(o)?.15*o.scale:shrub(o)?.45*o.scale:.18
  return {ball:[o.x,o.y,o.z+(body?.34*o.scale:height(o)),r],foot:o.anchor?null:o.z}
 }
 const spare=o=>!((o.kind||o.ref&&!o.ref.visitor)&&!o.patient||o.age<.25||o.patient&&Math.hypot(o.vx,o.vy,o.vz)>2)
 // What a beam can take: anything lying loose, on a table, or still in flight,
 // the bodies of animals, and rocks that only sit in the ground (things.js).
 // Whoever is hurt is left alone.
 function loose(line,far){
  if(!loaded||!available()||held||task||picker||!globalThis.cargo?.loft)return []
  const near=o=>things.beside(line,far,o.x,o.y,o.z,Math.max(...footprint(o)))
  const row=(o,hold,body)=>({key:o,name:name(o),kg:dimensions(o).weight,hold,...outline(o,body)})
  const free=o=>{glides.delete(o);delete o.anchor;return cargo.loft(o)}
  const list=items.filter(o=>!o.patient&&(!o.cargo||o.cargo.place==='flight')&&near(o)).map(o=>row(o,()=>free(o)))
  for(const o of fallen||[])if(!o.patient&&!items.includes(o)&&spare(o)&&near(o))list.push(row(o,()=>{const made=adopt(o);return made&&free(made)},true))
  for(const site of fieldcraft.looseSites?.(line,far)||[]){
   if(!site.rock){
    // Pages since build 474 know a loose bush. Offering them is for the next
    // build, together with houses that stay (keepsMoves in forge.js).
    if(!globalThis.keepsMoves)continue
    const h=1.05*site.size
    list.push({key:site.key,name:sorts[SHRUB].name,kg:things.mass('bush',{h}),ball:site.ball,foot:site.foot,hold:()=>{const o=pullUp(site);if(!o)return;save();return free(o)}})
    continue
   }
   const k=rockScale(site.size),kg=things.mass('rock',{scale:k})
   list.push({key:site.key,name:k>1?'Rock':'Stone',kg,ball:site.ball,foot:site.foot,hold:()=>{const o=unearth(site,true);if(!o)return;save();return free(o)}})
  }
  return list
 }
 // The ray stops at the first solid. A shallow angle still lets a player
 // set something at their feet instead of throwing it into the distance.
 const within=(x,y,z)=>{const on=decks.length&&frames.under(decks,[x,y,z],4);return !!on&&z<on.z&&z>on.of.p[2]+on.of.body.box.keel}
 function destination(m,x,y,eye,dir){
  const [u,v,w]=dir
  const table=fieldcraft.counterRay(x,y,eye,dir)
  let p
  for(let d=.15;d<3.55;d+=.11){
   const a=x+u*d,b=y+v*d,h=eye+w*d
   if(table&&d>=Math.hypot(table.x-x,table.y-y,table.z-eye)-.08)return table
   if(m.torchSolid(a,b,h)||within(a,b,h))break
   if(d>Math.max(2.35,Math.min(3.4,.75*(held&&!held.kind?held.scale:0)+(held&&rock(held)?.16:held&&shrub(held)?.42:0)*(held?.scale||0)+.9))&&!table)break
   p={x:a,y:b,z:h}
  }
  if(!p)return
  const base=m.footing(p.x,p.y,p.z+.18)
  p.z=Math.max(fieldcraft.timberFloor(p.x,p.y,base,p.z+.12),decks.length&&frames.under(decks,[p.x,p.y,p.z],.12)?.z||-Infinity)
  const top=fieldcraft.counterSpot(p.x,p.y,p.z)
  if(top||!held||!animal(held))return top||p
  // Keep a large animal clear of the player, with its legs toward them.
  const [,half]=footprint(held),c=Math.sin(s.yaw),e=Math.cos(s.yaw)
  const near=Math.hypot(p.x-x,p.y-y),d=Math.max(near,half+.5)
  for(let r=near;r<d;r+=.2)if(m.torchSolid(x+c*r,y+e*r,p.z+.5))return
  const q=rooted(held,x+c*d,y+e*d,Math.PI-s.yaw)
  return {...q,z:d>near?ground(m,x+c*d,y+e*d,p.z+.5):p.z}
 }
 function target(m,x,y,eye,dir){
  let best=Infinity,found
  aim=null
  const board=items.length?fieldcraft.counterRay(x,y,eye,dir):null
  const top=board?Math.hypot(board.x-x,board.y-y,board.z-eye):Infinity
  const list=[]
  function add(o,body){
   if(o.cargo||body&&!spare(o))return
   const d=Math.hypot(o.x-x,o.y-y,o.z-eye),row={o,key:o,limit:3.65}
   if(!o.anchor&&animal(o)){
    // Large animals on the ground are aimed at by their outline.
    const b=frameOf(o)
    if(Math.max(b.w,b.h)>=.6){
     if(d>4+Math.max(b.w,b.h))return
     list.push({...row,limit:Math.min(3.65,top),...outline(o,body)})
     return
    }
   }
   if(d>5)return
   list.push({...row,...outline(o,body)})
  }
  for(const o of items)add(o,false)
  for(const o of fallen)add(o,true)
  const hit=list.length?aiming.pick('item',aiming.line(s.feet??m.elevation(x,y),m),list):null
  if(hit){found=hit.o;aim=hit.aim}
  // The board under the cursor is a useful target too. Prefer an exact
  // item hit, otherwise take the nearest item on this same assembly.
  if(!found&&items.some(o=>o.anchor)){
   const p=board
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
   rows=new Float32Array(m.memory.buffer,m.portableData(),1280);looks=new Uint32Array(rows.buffer,rows.byteOffset,1280)
   progress=new Float32Array(m.memory.buffer,m.portableCount(0),5)
  }
  people.length=0;progress[0]=0;label=title='';focus=site=spot=null;fallen=bodies
  if(room||s.body!==(globalThis.groundId||0)){m.portableCount(0);task=held=null;close();return}
  if(!loaded)load(m)
  const eye=(s.feet??m.elevation(x,y))+1.72+(s.jump||0)-(s.crouch||0),tilt=s.tilt||0
  const dir=[Math.sin(s.yaw)*Math.cos(tilt),Math.cos(s.yaw)*Math.cos(tilt),-Math.sin(tilt)]
  const active=available()
  if(!active){if(held)letGo();held=null;task=null;close()}
  if(!items.length&&!bodies.length&&!fieldcraft.siteHint){m.portableCount(0);task=null;close();return}
  const nearby=items.filter(o=>o===held||Math.abs(o.x-x)<100&&Math.abs(o.y-y)<100)
  if(nearby.length>128){
   const range=o=>o===held?-1:Math.hypot(o.x-x,o.y-y)
   nearby.sort((a,b)=>range(a)-range(b))
  }
  decks=typeof buggy==='undefined'?[]:buggy.carriers()
  const dt=Math.max(0,Math.min(.5,s.time-last));last=s.time
  for(const o of nearby)if(o===held||o.cargo)aboard.delete(o)
   else if(!ride(o,dt))support(o,m)
  if(moved&&!(Math.abs(s.time-noted)<2)){noted=s.time;moved=false;save()}
  if(picker){
   const {o}=picker
   if(!items.includes(o)||(!bench(o)&&![3,9].includes(o.kind))||range(o,x,y)>3.65||paused||panel)close()
   else progress[0]=-2
  }
  if(task){
   const {o,other}=task
   if(!active||!bench(o)||!!o.anchor!==task.raised||!items.includes(o)||range(o,x,y)>3.65||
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
    if(spot?.anchor)fitPreview(spot,x,y)
    else hover=null
    title=name(held)
    progress.set([-1,bulky(held)?0:held.kind,held.type,+bird(held)+2*horns(held),held.scale])
    label=spot?.floor?'Set beside table':spot?.anchor&&!spot.fit?crowded({...held,anchor:spot.anchor}):spot?.anchor?held.patient?'Set on table · Treat':'Set on table':spot?'Set down':'Aim at a clear spot'
   }else{
    focus=target(m,x,y,eye,dir)
    // A stone or bush still in the ground may be meant more than a loose thing.
    const near=fieldcraft.siteHint,planted=near&&!near.ore&&(near.rock||near.size<.74)&&!fieldcraft.canMove
    if(focus&&planted&&near.aim?.cost<aim?.cost)focus=null
    if(focus){
     title=name(focus)
     label=focus.patient?bench(focus)?'Treat · Apply wrap':'Rescue · Pick up':bench(focus)?'Table actions':[3,9].includes(focus.kind)?'Use meal':'Pick up'
    }else if(planted){
     site=near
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
   if(o===held&&o.kind&&!bulky(o))continue // The same mesh is now in the hand pass.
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
   // Leaves hold a walker back and stop nobody (softAt in source/solids.h).
   if(o!==held&&!o.anchor&&!o.cargo&&!shrub(o)){
    const r=o.kind?[.25,.28,.11,.17,.11,.24,.18,.21,.16,.16,.08,.24,.19,.24,.24][o.kind]*(rock(o)?o.scale:1):.45*o.scale
    const h=height(o)
    if(!o.kind&&!o.patient&&o.id)m.noteRemains?.(o.id,o.type,p.x,p.y,p.z,o.scale)
    else solids.push({x:p.x,y:p.y,z:p.z,r,h,id:o.id})
   }
   if(o.patient?.kind){
    people.push({kind:o.patient.kind,id:o.patient.id,x:p.x,y:p.y,z:p.z,a:yaw})
   }else if(!o.kind){
    const age=s.time-(nudges.get(o)??-1)
    const wobble=age>=0&&age<.6?Math.sin(19*age)*Math.exp(-6*age):0
    const {cx,cy,belly}=shape(o),C=Math.cos(yaw)*p.k*p.c,S=Math.sin(yaw)*p.k*p.c
    push({id:o.id||0x76dc901,skinId:o.skinId,breed:o.breed,fatigue:o.fatigue,type:o.type,scale:p.k,x:p.x-cx*C+cy*S,y:p.y-cx*S-cy*C,z:p.z,a:yaw,phase:0,flat:p.c>.5,
     motion:o.patient?.critical?.14*Math.sin(s.time*26):.68*wobble+.3*jolt,
     color:0,resident:true,graze:1,glance:1.54*(1-belly*p.b)-.16*wobble,highlight:glow&&(o===held||targeted)},-5)
   }else if(n<128){
    const outline=(targeted||o===held)&&glow
    rows.set([p.x,p.y,p.z,shrub(o)?o.kind+Math.floor(o.id/2**32)/64:o.kind,yaw,rock(o)?o.id>=2**32?-p.k:p.k:shrub(o)?p.k:o.type,shrub(o)?2*outline+4*(o===held):+bird(o)+2*outline,p.x-Math.fround(p.x),p.y-Math.fround(p.y),+horns(o)],10*n)
    if(bulky(o))looks[10*n+9]=o.id
    n++
   }
  }
  m.portableCount(n)
 }
 // Carry an animal at its real size, below the line of sight. One that is
 // too big for that is dragged alongside. Near a table or clear ground it
 // eases into the exact pose it will be set down in. Its weight decides how
 // fast it comes up and how late it follows a turn.
 function carry(o,x,y,eye,dir){
  let to
  const kg=dimensions(o).weight,yaw=s.yaw+pull(s.yaw,s.time,kg)
  const [w,h]=footprint(o),large=animal(o)&&Math.max(w,h)>.95
  const low=spot&&!spot.anchor&&(large||!(spot.z<eye-1.3&&dir[2]>-.4&&Math.hypot(spot.x-x,spot.y-y)>1.3))
  if(spot?.fit)to={...spot.fit,a:spot.fit.face,k:o.scale,c:1,b:1}
  else if(spot?.floor)to={...spot.floor,k:o.scale,c:0,b:1}
  else if(low)to={...spot,a:spot.a??-s.yaw,k:o.scale,c:0,b:0}
  else if(large){
   const c=Math.sin(yaw),d=Math.cos(yaw),r=h+.8,m=alpine.hydro()
   const p=rooted(o,x+.3*c+r*d,y+.3*d-r*c,Math.PI/2-yaw)
   to={...p,z:ground(m,p.x,p.y,(s.feet??0)+.6),k:o.scale,c:0,b:0}
  }else{
   // Hugged below the line of sight, and never lower than the ground.
   const r=.3+(bulky(o)?Math.max(w,h):h),top=(rock(o)?.17:shrub(o)?.7:shape(o).tall)*o.scale
   to={x:x+Math.sin(yaw)*r,y:y+Math.cos(yaw)*r,z:Math.max(eye-.6-top,eye-1.6),a:-yaw,k:o.scale,c:1,b:1}
  }
  // Ease relative to the player, so walking does not leave it behind.
  if(ghost?.o!==o)ghost={o,time:s.time,start:s.time,p:{...(ghost?.from||to)}}
  else Object.assign(ghost.p,{x:ghost.p.x+x-ghost.x,y:ghost.p.y+y-ghost.y,z:ghost.p.z+eye-ghost.eye})
  const heave=things.heave(kg),pace=Math.min(15,1.5*heave)*(.15+.85*ease((s.time-ghost.start)*heave/3))
  ghost.p=blend(ghost.p,to,1-Math.exp(-pace*Math.max(0,s.time-ghost.time)))
  Object.assign(ghost,{x,y,eye,time:s.time})
  return ghost.p
 }
 // Where both hands lie on what is carried in the arms, for camp.h: on
 // either side of it, where the player sees them. They reach for it on the way up and are the
 // last to let go. While it is only held over a spot out of reach, they rest.
 let laid
 function grip(){
  if(!alpine.hydro()?.productCount)return
  const o=held||laid?.o,loose=held?0:laid?ease((s.time-laid.time)/.24):1
  if(!o||loose>=1||o.kind&&!bulky(o)||o.patient||!s.walk){laid=null;return}
  const p=held?ghost?.o===o&&ghost.p:displayed(o)
  if(!p)return
  const [x,y]=alpine.local(s),[w,h]=footprint(o),dx=p.x-x,dy=p.y-y,d=Math.hypot(dx,dy)||1
  const large=animal(o)&&Math.max(w,h)>.95
  // An animal that is dragged gives one hand something to hold.
  // A big one is held by its near edge, as far round as the arms go.
  const near=large?.8*h:Math.min(.9*h,Math.max(.28*h,d-.6)),half=large?0:Math.min(.46,w*Math.sqrt(1-(near/h)**2))
  const at=[p.x-dx/d*near,p.y-dy/d*near,p.z+.85*o.scale*(rock(o)?.17:shrub(o)?.5:shape(o).tall)],eye=(s.feet??0)+1.72+(s.jump||0)-(s.crouch||0)
  const age=held?s.time-ghost.start:9,close=ease((1.25-Math.hypot(at[0]-x,at[1]-y,at[2]-eye+.4))/.3)
  const hold=(1-loose)*ease(age/.16)*Math.max(close,ease((.6-age)/.3))
  return hold>0?[...at,large?1:2,2*half,0,hold]:undefined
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
  const {h,tall}=shape(o)
  if(!o.anchor){
   // The near side of the torso, which lies away from the legs, at a handy
   // height. The corners of the bounds are empty.
   const b=frameOf(o),[u,v]=local(b,x,y),belly=shape(o).belly
   const i=Math.max(-.35*b.w,Math.min(.35*b.w,u)),j=Math.max((belly?-.35:-.7)*b.h,Math.min((belly?.35:-.05)*b.h,v))
   const c=Math.cos(b.a),d=Math.sin(b.a)
   return {x:b.x+i*c-j*d,y:b.y+i*d+j*c,z:o.z+Math.min(.95,.65*tall*o.scale)}
  }
  const near=.45*h*o.scale,d=Math.hypot(x-o.x,y-o.y)||1
  return {x:o.x+near*(x-o.x)/d,y:o.y+near*(y-o.y)/d,z:o.z+.72*tall*o.scale}
 }
 // Where a small object leaves the hand when it is set down.
 function handPose(){
  const [x,y]=alpine.local(s),tilt=s.tilt||0
  return {x:x+Math.sin(s.yaw)*.62,y:y+Math.cos(s.yaw)*.62,z:(s.feet??0)+1.72+(s.jump||0)-(s.crouch||0)-.45-.3*Math.max(0,Math.sin(tilt)),a:-s.yaw,k:1,c:0,b:0}
 }
 function camera(p){
  if(!s.walk||s.rover||s.riding||(!picker&&!task&&!held))return p
  const work=task||picker
  if(!work)return {...view({...s,third:false}),buildThird:false,fov:1.235}
  const [x,y]=alpine.local(s),low=!work.o.anchor&&animal(work.o),dest=low?workPoint(work.o,x,y):displayed(work.o)
  // One camera blend per visit, with a short pan between workpieces.
  const w=ease((s.time-session.start)/.28)
  if(session.subject!==work.o)Object.assign(session,{subject:work.o,from:session.at||dest,pan:s.time})
  const k=ease((s.time-session.pan)/.28),from=session.from
  const o=session.at={x:from.x+(dest.x-from.x)*k,y:from.y+(dest.y-from.y)*k,z:dest.z}
  const a=Math.atan2(o.x-x,o.y-y)-s.yaw
  const yaw=s.yaw+Math.atan2(Math.sin(a),Math.cos(a))*w
  const dx=o.x-x,dy=o.y-y,d=Math.hypot(dx,dy),body=low||!animal(work.o)?0:work.o.scale*shape(work.o).h
  const lean=w*Math.min(low?1.8/d:1,Math.max(0,1-(.78+.75*Math.max(0,body-.2)+(low?.3*Math.min(3,shape(work.o).tall*work.o.scale):0))/Math.max(.01,d)))
  const workLean=[dx*lean,dy*lean,-.1*w]
  const pitch=Math.atan2(s.feet+1.72+s.jump-(s.crouch||0)-o.z-.12-.35*body+workLean[2],d*(1-lean))
  return {...view({...s,third:false,yaw,cameraPitch:s.tilt+w*(pitch-s.tilt)}),workLean,buildThird:false,fov:1.235}
 }
 function lift(o){
  close();hover=null
  ghost={from:displayed(o)}
  glides.delete(o);held=o;pull=things.drag();focus=site=null;label=''
  notify(name(o)+' · Aim at a table or the ground · '+(typeof pad!=='undefined'&&pad.using?pad.legend('B'):'Backspace')+' lets go')
 }
 function dimensions(o){
  const [a,b]=footprint(o)
  // Large objects keep their real extents in the basket. Weight sets
  // the impulse needed to launch a stone, a feather or a full carcass.
  const weight=!o.kind?things.mass(o.patient?.kind?'person':'animal',o):o.kind===2?things.mass('rock',o):shrub(o)?things.mass('bush',{h:o.scale}):sorts[o.kind].kg
  return {width:2*a,depth:2*b,height:height(o),weight}
 }
 // Its card, for whoever asks (things.js).
 const facts=o=>o.kind?{name:name(o),kg:dimensions(o).weight,material:sorts[o.kind].material,id:o.id||null}:null
 function releaseCargo(record){
  if(!held||held.patient||!items.includes(held))return false
  glides.delete(held)
  delete held.anchor
  held.cargo=record
  hover=spot=focus=held=null;label=''
  return true
 }
 // Let go without choosing a spot. Whatever it is keeps the speed of the
 // hand. A patient is laid down instead.
 function letGo(){
  const o=held
  if(!o)return false
  const seen=o.kind&&!bulky(o)||ghost?.o!==o?handPose():ghost.p
  const v=fieldcraft.handVelocity?.(1.2,dimensions(o).weight)||[0,0,0]
  if(!o.patient){
   if(seen.a!=null)o.yaw=seen.a
   if(globalThis.cargo?.fling?.(seen,v)){ghost=null;save();notify('Let go');return true}
  }
  const m=alpine.hydro(),p=spot&&!spot.anchor?spot:{x:seen.x,y:seen.y,z:m.footing(seen.x,seen.y,(s.feet??seen.z)+.6)}
  delete o.anchor;place(o,p);o.yaw=p.a??-s.yaw
  glide(o,seen,.26,.05,true)
  held=ghost=hover=null;label='';save();notify('Set down')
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
    const {fit,floor}=seat(held,spot)
    if(!fit&&!floor){hover=null;notify(crowded({...held,anchor:spot.anchor}));return true}
    // Commit exactly what was previewed, already turned toward the player.
    delete held.anchor
    const yaw=fit?fit.face:floor.a
    if(fit)arrange(held,false,null,spot.anchor,spot)
    else place(held,floor)
    held.yaw=yaw
   }else{delete held.anchor;place(held,spot);held.yaw=spot.a??-s.yaw}
   const where=held.anchor?'On table · Aim at it for actions':spot.anchor?'Beside table · Aim at it for actions':'Set down'
   glide(held,held.kind&&!bulky(held)||ghost?.o!==held?handPose():ghost.p,held.kind&&!bulky(held)?.26:.2,.05,true)
   laid={o:held,time:s.time}
   // A small thing goes down with the hand still on it.
   if(held.kind&&!bulky(held))fieldcraft.reachTo?.(()=>{const p=displayed(laid?.o||o);return [p.x,p.y,p.z+.05]})
   held=ghost=null;label='';save()
   notify(where)
   return true
  }
  const dug=site&&unearth(site)
  if(dug){lift(dug);save();return true}
  let o=focus
  if(!o)return false
  if(!items.includes(o)){
   o=adopt(o)
   if(!o)return false
  }
  if(o===focus&&bench(o)||[3,9].includes(o.kind))actions(o)
  else lift(o)
  return true
 }
 // A stone, rock or bush leaves the ground and becomes a loose thing.
 function unearth(site,far){
  if(!fieldcraft.gatherLoose(site,far))return
  return make(site.rock?2:1,{x:site.x,y:site.y,z:site.point[2]},0,site.rock?rockScale(site.size):1,
   site.rock&&rockScale(site.size)>1?(alpine.hydro().rockLook(site.i,site.j,site.layer)>>>0)+site.layer*2**32:0)
 }
 // Not what a hand breaks off it: the bush itself, as it stood there.
 function pullUp(site){
  const m=alpine.hydro(),at=m.pullBush?.(site.i,site.j,site.layer)
  if(!at)return
  const [code,h,low,high,foot]=new Float32Array(m.memory.buffer,at,5)
  if(!fieldcraft.gatherLoose(site,true))return
  const o=make(SHRUB,{x:site.x,y:site.y,z:foot},0,h,low+high*65536+code*2**32)
  o.yaw=0
  return o
 }
 // A body that fell becomes a loose thing too.
 function adopt(o){
  const index=fallen.indexOf(o)
  if(index<0||(o.kind||o.ref&&!o.ref.visitor)&&!o.patient)return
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
    m.revive(o.id);m.defeat(o.id,alive()+1e9)
   }
  }
  save()
  return o
 }
 // The same button that lifts wood lifts whatever else is in reach, and
 // sets it down again. Things on a table keep their own Pick up action.
 function grab(){
  if(!available()||paused||panel||task||picker)return false
  if(held)return use()
  if(bench(focus))return take()
  if(focus&&items.includes(focus)&&!focus.patient){lift(focus);return true}
  return !!(focus||site)&&use()
 }
 function freeSpot(o,kind){
  return arrange({...o,kind,anchor:undefined},true,null,bench(o))||floorSpot(o,kind)
 }
 const art=path=>'<svg viewBox="0 0 32 32" width="100%" height="100%" fill="none" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path stroke="currentColor" d="'+path+'"/></svg>'
 function actions(o){
  const options=[]
  const add=(name,note,path,run,disabled=false)=>options.push({name,note,art:art(path),disabled,run})
  const work=(action,finish,other,motion=0,uses=false)=>()=>{
   const duration=motion===6?2.4:motion===4?2:motion===3?1.28:1.6
   task={action,o,other,finish,start:s.time,motion,duration,uses,raised:!!o.anchor}
  }
  const change=(k,item=o,mate=null)=>{
   const old=item.kind,from=displayed(item),anchor=bench(item)
   item.kind=k
   if(!arrange(item,false,mate,anchor)){
    const p=floorSpot(item,k)
    if(!p){item.kind=old;notify(bigger);return}
    place(item,p);item.yaw=p.a
   }
   if(mate)remove(mate)
   glide(item,{...from,z:from.z+.16,a:item.yaw},.3,.05,true)
   notify(name(item)+' ready')
   return item
  }
  const part=(label,desc,path,made,flag)=>{
   if(!made)return
   const kind=number(made)
   const free=freeSpot(o,kind)
   add(label,free?desc:bigger,path,work(label,()=>{
    const p=freeSpot(o,kind)
    if(!p)return notify(bigger)
    o[flag]=true;const result=make(kind,p,o.type)
    result.yaw=p.a
    const from=displayed(o)
    glide(result,{...from,z:from.z+.21,a:result.yaw},.38,.12,true)
    notify(names[kind]+(p.anchor?' · On the table':' · On the ground'))
    return result
   },null,kind===10?3:kind===5?4:kind===6?5:1),!free)
  }
  if(o.patient)add('Apply wrap','First aid · Wrap and release','M4 11l7-7 17 17-7 7zM9 16l-5 5 7 7 5-5M23 16l5-5-7-7-5 5M13 16h6m-3-3v6',work('Wrapping',()=>{
   if(!o.patient)return notify('No longer responsive')
   const p=o.anchor?releaseSpot(o):{x:o.x,y:o.y,z:o.z}
   if(!p)return notify('Clear a safe space beside the table')
   trail.wake(o.patient,{...o,...p,bandaged:true})
   remove(o);notify('Wrap applied · Back on their feet')
  },null,6))
  if(!bench(o))add('Pick up','Move this piece','M5 21v-8q0-3 3-1l4 4V5q2-4 4 0v9-7q2-3 4 0v8-5q2-3 4 0v6-3q3-3 3 2v6l-4 7H12Z',()=>lift(o))
  if(!o.kind&&!o.patient){
   if(bird(o)){
    if(!o.plucked)part('Pluck','Gather feathers','M4 28L22 10M8 24Q6 4 28 4Q28 22 8 24M15 17H24',parts.plucked,'plucked')
    if(!o.egg)part('Collect egg','One egg per bird','M16 4C10 4 5 16 7 22C10 30 22 30 25 22C27 16 22 4 16 4ZM12 16l2-4',parts.laid,'egg')
   }else if(!o.skinned&&['Reptiles','Mammals'].includes(family(o.type)))part('Skin','Roll the hide','M8 6h16v20H8a4 4 0 0 1 0-8h16M14 6v12M18 6v12',parts.skinned,'skinned')
   if(horns(o))part('Remove horns','Keep the pair','M4 4Q4 21 14 20V27Q1 23 4 4ZM28 4Q28 21 18 20V27Q31 23 28 4Z',parts.dehorned,'dehorned')
   if(parts.prepared)add('Prepare food','Knife · Uses the animal','M4 28L12 20M9 17L15 23M12 18L27 3Q30 16 15 21Z',work('Preparing',()=>change(number(parts.prepared)),null,0,true))
   if(parts.mounted)add('Keep head','Trophy · Uses the animal','M5 5L13 10H19L27 5L24 19L16 27L8 19ZM12 16h.1M20 16h.1',work('Preparing trophy',()=>change(number(parts.mounted)),null,7,true))
  }
  const cooked=o.kind&&makings.becomes[sorts[o.kind].id]?.cooked
  if(cooked)add('Make egg dish','Prepare one meal','M4 17h24q-2 11-12 11T4 17M11 12q-4-4 0-8M20 12q-4-4 0-8',work('Cooking',()=>change(number(cooked)),null,8))
  if([3,9].includes(o.kind))add('Eat','Restore up to 25 HP','M16 27L4 14Q2 2 12 6L16 10L20 6Q30 2 28 14Z',()=>{remove(o);trail.eat();save();notify('Meal eaten')})
  for(const [piece,handle,product] of lashings){
   if(o.kind===piece||o.kind===handle){
    const mate=items.find(v=>v.kind===(o.kind===handle?piece:handle)&&same(o,v)&&dist(v,o)<=1.7)
    // A handle alone gets one hint, not one for every head.
    if(!mate&&o.kind===handle&&piece!==lashings[0][0])continue
    const note=mate?'Bind · '+names[product]:o.kind===handle?'Add '+lashings.map(row=>names[row[0]].toLowerCase()).join(', '):'Set a '+names[handle].toLowerCase()+' beside it'
    add(product===8?'Attach':names[product],note,'M16 29V16M8 5L16 9L24 5L22 16L16 20L10 16ZM11 24H21',
     work('Binding',()=>{
      const head=o.kind===piece?o:mate
      return change(product,head,head===o?mate:o)
     },mate,product===8?2:product),!mate)
   }
   if(o.kind===product)add('Unbind','Recover both pieces','M5 20L12 13M20 13L27 6M5 6L27 28',work('Unbinding',()=>{
    const old=o.kind
    o.kind=piece
    const p=freeSpot(o,handle)
    if(!p){o.kind=old;return notify(bigger)}
    const stick=make(handle,p)
    const from=displayed(o)
    glide(stick,{...from,z:from.z+.1},.33,.07,true)
    return stick
   },null,10))
  }
  if(!options.length)add('Pick up','Move this piece','M6 18l10-10 10 10M16 8v21',()=>lift(o))
  show(o,options)
 }
 // A body left on the ground goes back to the soil. One on a table, aboard a
 // vehicle or in the player's arms waits.
 function wither(day,elapsed){
  if(room)return
  const before=items.length
  for(const o of items.filter(o=>!o.kind&&!o.patient)){
   if(o.anchor||o.cargo||o===held||bench(o)){if(o.died!=null)o.died+=elapsed}
   else if(!wildlifeClock.wither(o,day))remove(o)
  }
  if(items.length<before)save()
 }
 const groundBodies=()=>room?[]:items.filter(o=>!o.kind&&o.id&&!o.patient&&!o.anchor&&!o.cargo&&o!==held)
 return {loose,has:o=>items.includes(o)&&o!==held,get grip(){return grip()},get heldWeight(){return held?dimensions(held).weight:0},solids,split,get rockAimed(){return rockAimed()},get aimCost(){return aim?.cost??Infinity},dimensions,wither,facts,get aimed(){return held?null:focus},releaseCargo,liftCargo,letGo,groundBodies,holds:id=>items.some(o=>!o.kind&&o.id===id&&!o.patient?.kind),
  nudgeBody:o=>nudges.set(o,s.time),patients:()=>items.filter(o=>o.patient),save,populate,camera,use,grab,take,get canTake(){return !!bench(focus)},primary,controls,people,choose,get options(){return picker?.options},get busy(){return !!(picker||task)},
  lean(delta){
   if(!(progress?.[0]>0))return
   for(let i=0;i<3;i++)progress[1+i]-=delta[i]
   // Keep the hands within arm's reach when the body of a large animal is
   // further away. They work in front of it instead of leaving the sleeves.
   const d=Math.hypot(progress[1],progress[2],progress[3])
   if(task&&!task.raised&&d>.85)for(let i=0;i<3;i++)progress[1+i]*=.85/d
  },
  treating:id=>items.some(o=>o.patient?.kind&&o.patient.id===id),
  get heldItem(){return held},get holding(){return !!held},
  get priority(){return !!(bench(focus)||focus?.patient||held||picker||task)},
  get food(){return [3,9,10].includes(held?.kind)?'Meat':null},get title(){return title},get label(){return label},
  seed(x,y,z,type=species.findIndex(v=>/mallard/i.test(v)),scale=.6){
   if(!globalThis.fieldSession)return
   make(0,{x,y,z},type,scale)
   make(1,{x:x+.76,y,z})
  }}
})()
