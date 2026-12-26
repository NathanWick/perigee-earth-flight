// One moving object owns one location. Shelf addresses are stable product
// indices. Loose field items retain their original identity and save record.
// All positions use chart metres, yaw clockwise from north, velocities in m/s.
globalThis.cargo=(()=>{
 const key='perigee.cargo.v1',stock=new Map(),loose=new Set(),motions=new Map()
 const bins={
  cart:{w:.68,d:.87,h:.54,base:.38,nx:3,ny:4,levels:2},
  box:{w:.53,d:.4,h:.42,base:-.21,nx:3,ny:2,levels:2},
  truck:{w:1.6,d:1.75,h:.53,base:0,nx:8,ny:6,levels:2},
  fridge:{w:.8,d:.5,h:1.2,base:.24,nx:4,ny:2,levels:4}
 }
 const boxSize={width:.53,depth:.4,height:.42,weight:1.4}
 const capacity=name=>{const b=bins[name];return b?b.nx*b.ny*b.levels:name==='hand'?1:80}
 const sat=n=>Math.max(0,Math.min(1,n))
 const distance=(p,q)=>p&&q?Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z):Infinity
 const finite=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&Number.isFinite(p.z)&&Number.isFinite(p.yaw)&&
  Math.abs(p.x)<=3e7&&Math.abs(p.y)<=16e6&&Math.abs(p.z)<=1e6
 const at=(p,yaw=p.yaw??0)=>({x:p.x,y:p.y,z:p.z,yaw})
 const turned=(p,u,v,h)=>({x:p.x+u*Math.cos(p.yaw)+v*Math.sin(p.yaw),
  y:p.y-u*Math.sin(p.yaw)+v*Math.cos(p.yaw),z:p.z+h,yaw:p.yaw})
 const shop=()=>globalThis.marketPlace
 const bed=()=>globalThis.truckBed?.point?.()
 const product=i=>globalThis.marketGoods?.items?.[i]
 const portable=()=>globalThis.fieldItems
 const wood=()=>typeof fieldcraft!=='undefined'?fieldcraft:null
 const mesh=()=>typeof alpine!=='undefined'?alpine.hydro?.():null
 const solo=()=>!(typeof room!=='undefined'&&room)
 const market=()=>!globalThis.groundId&&!!shop()&&shop().enabled!==false&&(!globalThis.worldContent||!!globalThis.worldContent.get('product','market.apple'))
 const vault=()=>globalThis.worldVault||globalThis.localStorage
 const say=t=>{if(typeof notify==='function')notify(t);return true}
 let loaded=false,dirty=false,cart,box,t=0,saveAt=0,player
 const actor=()=>typeof s!=='undefined'?s:player
 function feet(q=actor()){
  if(!q)return null
  const [x,y]=alpine.local(q)
  return {x,y,z:(q.feet??mesh()?.terrainLevel(x,y)??0)+(q.jump||0),yaw:(q.yaw||0)-(q.third?q.walkOrbit||0:0)}
 }
 function available(){
  const q=actor()
  return q?.walk&&!q.trip&&!q.rover&&!q.riding&&!q.climb&&solo()&&(q.body||0)===(globalThis.groundId||0)&&
    !wood()?.seated&&!globalThis.plumbing?.holding&&!portable()?.busy&&
    !(typeof paused!=='undefined'&&paused)&&!(typeof panel!=='undefined'&&panel)
 }
 function hand(big=false){
  const q=actor(),tilt=q?.tilt||0
  if(q.third)return turned(feet(q),big?0:.17,big?.64:.55,1.09-(q.crouch||0))
  const f=big?.78:.64,down=big?.23:.136
  return turned(feet(q),big?0:.17,f*Math.cos(tilt)-down*Math.sin(tilt),1.72-(q.crouch||0)-f*Math.sin(tilt)-down*Math.cos(tilt))
 }
 function validBody(o){
  if(!o||!['cart','truck','box','fridge','ground','flight','hand'].includes(o.place))return false
  if(o.place==='ground'||o.place==='flight'){
   if(!finite(o))return false
   if(o.place==='flight'&&(![o.vx,o.vy,o.vz].every(Number.isFinite)||Math.hypot(o.vx,o.vy,o.vz)>200))return false
  }
  if(o.place==='hand')return o.slot==null||o.slot===0
  return o.place==='ground'||o.place==='flight'||Number.isInteger(o.slot)&&o.slot>=0&&o.slot<capacity(o.place)
 }
 function valid(v){
  if(v?.v!==1||!Array.isArray(v.items)||v.items.length>80||!finite(v.cart)||typeof v.cart.pushed!=='boolean'||
     !validBody(v.box)||v.box.place==='box'||!finite(v.box))return false
  const ids=new Set(),slots=new Set()
  for(const o of v.items){
   if(!validBody(o)||o.dimensions||!Number.isInteger(o.item)||o.item<0||o.item>=80||ids.has(o.item))return false
   ids.add(o.item)
   if(o.place==='ground'||o.place==='flight')continue
   const address=o.place+'-'+(o.slot??0)
   if(slots.has(address)||o.place==='hand'&&v.box.place==='hand')return false
   slots.add(address)
  }
  return true
 }
 function load(){
  if(loaded||!solo()||!market())return
  loaded=true
  const site=shop()
  cart={...at(site.cartDisplay||site.carts),pushed:false}
  box={...at(site.box||site.carts),place:'truck',slot:0,held:false}
  try{
   const v=JSON.parse(vault()?.getItem(key))
   if(valid(v)){cart=v.cart;box=v.box;box.held=box.place==='hand';for(const o of v.items)stock.set(o.item,o)}
  }catch{}
 }
 function save(){
  if(!dirty||!loaded||!solo()||globalThis.fieldSession)return
  try{
   vault()?.setItem(key,JSON.stringify({v:1,cart,box,items:[...stock.values()]}))
   dirty=false;saveAt=t
  }catch{say('Could not save carried items · Storage full')}
 }
 function changed(field=false){
  dirty=true;save()
  if(field)portable()?.save()
 }
 function reset(){
  stock.clear();motions.clear();loaded=false;cart=box=null
  try{vault()?.removeItem(key)}catch{}
  load()
 }
 function items(name){
  load()
  if(name==='shelf')return shop()?.storeDestroyed?[]:(globalThis.marketGoods?.items||[]).map(o=>o.shelf).filter(n=>!stock.has(n))
  return [...stock.values()].filter(o=>o.place===name).sort((a,b)=>a.slot-b.slot).map(o=>o.item)
 }
 const held=()=>{for(const o of stock.values())if(o.place==='hand')return o}
 function point(name){
  load()
  if(name==='hand')return hand()
  if(name==='truck')return bed()
  if(name==='cart')return cart
  if(name==='fridge'&&!shop()?.homeDestroyed)return shop()?.fridge
  if(name==='box')return box
 }
 const size=o=>o===box?boxSize:o.dimensions||product(o.item)
 function occupants(name){
  const list=[]
  for(const o of stock.values())if(o.place===name)list.push(o)
  for(const o of loose)if(o.cargo?.place===name)list.push(o.cargo)
  return list
 }
 function inside(p,name,margin=0){
  const q=point(name),b=bins[name]
  if(!q||!b)return false
  const a=q.yaw||0,x=p.x-q.x,y=p.y-q.y
  return Math.abs(x*Math.cos(a)-y*Math.sin(a))<=b.w*.5-margin&&Math.abs(x*Math.sin(a)+y*Math.cos(a))<=b.d*.5-margin
 }
 function slotPoint(o){
  const b=bins[o.place],origin=point(o.place)
  if(!origin||!b)return
  const {nx,ny}=b,i=o.slot,j=Math.floor(i/nx)%ny,l=Math.floor(i/(nx*ny))
  const u=((i%nx+.5)/nx-.5)*b.w,v=((j+.5)/ny-.5)*b.d
  const z=b.base+b.h*l/b.levels+Math.min(b.h/b.levels,size(o).height)*.5
  return turned(at(origin),u,v,z)
 }
 function updateBox(){
  if(!box)return
  const anchor=point(box.place)
  box.held=box.place==='hand'
  if(box.held)Object.assign(box,hand(true))
  else if(anchor&&box.place==='truck')Object.assign(box,turned(at(anchor),.47,.49,.21))
  else if(anchor&&box.place==='cart')Object.assign(box,turned(at(anchor),0,.16,.59))
 }
 function pointOf(o){
  if(o===box)return at(o)
  if(o.place==='shelf'){
   const site=shop()?.shelves?.[o.item]
   return site&&at(globalThis.marketGoods?.display?.(o.item)||site.display||site)
  }
  if(o.place==='hand')return hand()
  return bins[o.place]?slotPoint(o):at(o)
 }
 function position(o){
  const dst=pointOf(o),motion=motions.get(o)
  if(!dst||!motion)return dst
  const f=sat((t-motion.start)/motion.duration),u=f*f*(3-2*f),src=motion.src
  const mix=k=>src[k]+(dst[k]-src[k])*u
  return {x:mix('x'),y:mix('y'),z:mix('z')+Math.sin(f*Math.PI)*motion.arc,yaw:mix('yaw'),
    place:'flight',from:motion.from,to:o.place,progress:f}
 }
 function placements(){
  load()
  if(!loaded||!solo()||!market())return []
  updateBox()
  const out=[{id:'box',place:box.place,...position(box)}]
  for(const o of stock.values()){
   const p=position(o)
   if(p)out.push({id:product(o.item).id,item:o.item,place:o.place,...p})
  }
  return out
 }
 // Reserve before committing any transfer. An interrupted animation cannot
 // duplicate a product or leave it in neither inventory after reloading.
 function plan(name,list){
  if(name==='hand')return list.length===1&&!held()&&!box?.held&&!portable()?.holding?[0]:null
  const b=bins[name]
  if(!b||!point(name)||!market())return
  if(name==='truck'&&(!globalThis.truckBed?.open||bed()?.parked===false))return
  const occupied=new Set(occupants(name).map(o=>o.slot))
  const result=[]
  for(const o of list){
   const d=size(o)
   if(!d||!((d.width<=b.w&&d.depth<=b.d)||(d.width<=b.d&&d.depth<=b.w))||d.height>b.h+.14)return
   let slot=0
   for(;slot<capacity(name);slot++){
    if(occupied.has(slot))continue
    if(box?.place===name&&o!==box){
     const p=slotPoint({...o,place:name,slot})
     if(p&&inside(p,'box',-.09))continue
    }
    break
   }
   if(slot>=capacity(name))return
   occupied.add(slot);result.push(slot)
  }
  return result
 }
 function move(o,to,slot,delay=0){
  const src=position(o),from=o.place
  o.place=to;o.slot=slot
  if(o.item!=null)stock.set(o.item,o)
  const dst=pointOf(o)
  if(src&&dst){
   const d=distance(src,dst)
   motions.set(o,{src,from,start:t+delay,duration:Math.min(.66,.24+.07*d),arc:Math.min(1,.25+.14*d)})
  }
 }
 function transfer(from,to,ids){
  load()
  if(!loaded||!solo()||from===to||motions.size||!market())return false
  if(from==='shelf'&&shop()?.storeDestroyed)return false
  if(from==='truck'&&(!globalThis.truckBed?.open||bed()?.parked===false))return false
  const selection=ids==null?items(from):Array.isArray(ids)?ids:[ids]
  if(!selection.length||new Set(selection).size!==selection.length)return false
  const list=selection.map(item=>stock.get(item)||{item,place:'shelf'})
  if(list.some(o=>o.place!==from||!product(o.item)))return false
  const slots=plan(to,list)
  if(!slots)return false
  for(let i=0;i<list.length;i++)move(list[i],to,slots[i],.19*i)
  changed()
  return true
 }
 function pickup(id){load();return transfer(stock.get(id)?.place||'shelf','hand',id)}
 function pull(name){
  const last=occupants(name).at(-1)
  if(!last||motions.size||held()||box?.held||portable()?.holding)return false
  if(last.item!=null)return pickup(last.item)
  const item=[...loose].find(f=>f.cargo===last)
  if(!item||!portable()?.liftCargo?.(item))return false
  loose.delete(item);changed(true);return true
 }
 function stow(name){
  if(held())return transfer('hand',name,held().item)
  const f=portable()?.heldItem
  if(!f||f.patient)return false
  const o={...hand(),place:'hand',dimensions:portable().dimensions(f)}
  const slots=plan(name,[o])
  if(!slots||!portable().releaseCargo(o))return false
  loose.add(f);move(o,name,slots[0]);changed(true)
  return true
 }
 function carryBox(){
  load()
  if(!box||held()||portable()?.holding||box.held||box.place==='flight')return false
  if(cart)cart.pushed=false
  box.place='hand';updateBox();changed();return true
 }
 function dropBox(target){
  load()
  if(!box?.held)return false
  const p=target||turned(feet(),0,.98,0)
  Object.assign(box,at(p,p.yaw??actor().yaw),{place:'ground',held:false,z:p.z+.21})
  changed();return true
 }
 function toggleCart(){
  load()
  if(!cart||!available()||box.held||!market())return false
  if(!cart.pushed&&distance(feet(),cart)>2.6)return false
  cart.pushed=!cart.pushed
  changed();return true
 }
 function surface(p,m=mesh()){
  if(!m)return p.z
  const floor=m.footing(p.x,p.y,p.z+.08)
  return Math.max(floor,wood()?.timberFloor?.(p.x,p.y,floor,p.z+.08)??floor)
 }
 function follow(q,m){
  if(!cart?.pushed)return
  const p=feet(q),goal=turned(p,0,1.03,0),gap=distance(goal,cart)
  if(!q.walk||q.trip||q.rover||q.riding||gap>4||!market()){
   cart.pushed=false;dirty=true;return
  }
  const start=at(cart),steps=Math.ceil(gap/.17)
  for(let i=1;i<=steps;i++){
   const next={x:start.x+(goal.x-start.x)*i/steps,y:start.y+(goal.y-start.y)*i/steps,z:cart.z+.28,yaw:p.yaw}
   next.z=surface(next,m)
   if(!Number.isFinite(next.z)||Math.abs(next.z-cart.z)>.4)break
   if([-.31,.31].some(u=>[-.36,.36].some(v=>{
    const e=turned(next,u,v,.62)
    return m?.torchSolid(e.x,e.y,e.z)
   })))break
   Object.assign(cart,next);dirty=true
  }
  if(distance(p,cart)>2.6){cart.pushed=false;dirty=true;say('Cart stopped · Return to the handle')}
 }
 function velocity(weight=1,drop=false){
  const q=actor(),a=q.yaw||0,b=q.tilt||0
  // The arm swings up through the sightline, so a throw climbs before it
  // falls. Looking down is a softer, flatter toss at something close by.
  const down=Math.max(0,b),rise=.35*Math.cos(b)/(1+.3*down)-b
  const speed=drop?.84:(8.6-Math.min(1,down/.2))/Math.sqrt(1+Math.max(0,weight)*.42)
  const forward=speed*(drop?1:Math.cos(rise))
  const inherit=v=>Math.max(-65,Math.min(65,v||0))
  return [inherit(q.east)+forward*Math.sin(a),inherit(q.north)+forward*Math.cos(a),
   inherit(q.jv)+(drop?0:speed*Math.sin(rise))]
 }
 function launch(drop=false){
  load()
  if(!available()||motions.size)return false
  const field=portable()?.heldItem
  let o=held()||(box?.held&&box)
  if(!o&&field&&!field.patient){
   o={dimensions:portable().dimensions(field),place:'hand'}
   if(!portable().releaseCargo(o))return false
   loose.add(field)
  }
  if(!o)return !drop&&!!wood()?.throwTimber?.(velocity)
  const mass=size(o).weight+(o===box?occupants('box').reduce((a,i)=>a+size(i).weight,0):0)
  const [vx,vy,vz]=velocity(mass,drop)
  Object.assign(o,hand(o===box),{place:'flight',vx,vy,vz})
  if(o===box)box.held=false
  delete o.slot
  changed(!!o.dimensions)
  return true
 }
 // Let go of whatever is in the hand. It keeps the speed of the hand,
 // so it drops when standing still and flies on when moving.
 function letGo(){
  load()
  if(!available()||motions.size)return false
  const o=held()||(box?.held&&box)
  if(!o)return false
  const [vx,vy,vz]=wood()?.handVelocity?.(.8,size(o).weight)||[0,0,0]
  Object.assign(o,hand(o===box),{place:'flight',vx,vy,vz})
  if(o===box)box.held=false
  delete o.slot
  changed()
  return true
 }
 // A field item leaves from where it was shown, also when the player has
 // just boarded something and has no free hands any more.
 function fling(p,v){
  const field=portable()?.heldItem
  if(!field||field.patient||!solo())return false
  const d=portable().dimensions(field)
  const o={dimensions:d,place:'flight',x:p.x,y:p.y,z:p.z+d.height*.5,yaw:field.yaw,vx:v[0],vy:v[1],vz:v[2]}
  if(!validBody(o)||!portable().releaseCargo(o))return false
  loose.add(field);changed(true)
  return true
 }
 // One record under way, for whoever moves it with a beam (things.js). One that
 // came to rest takes off again with the next push.
 const floating=(record,alive)=>({kind:'item',alive:()=>alive()&&record().place==='flight',
  at(){const o=record();return [o.x,o.y,o.z]},velocity(){const o=record();return [o.vx||0,o.vy||0,o.vz||0]},
  push([x,y,z]){const o=record();o.vx+=x;o.vy+=y;o.vz+=z;dirty=true},pull:()=>thrownGravity(record().vz)})
 // A field item leaves the ground, or a table, with its own identity.
 function loft(f){
  const d=portable().dimensions(f)
  function record(){
   if(!f.cargo){
    f.cargo={dimensions:d,place:'flight',x:f.x,y:f.y,z:f.z+d.height*.5,yaw:f.yaw,vx:0,vy:0,vz:0}
    loose.add(f)
   }
   return f.cargo
  }
  record();changed(true)
  return floating(record,()=>portable().has(f))
 }
 // Shop goods that lie about.
 function lying(line,far){
  if(!loaded||!solo()||!market()||motions.size)return []
  return [...stock.values()].filter(o=>(o.place==='ground'||o.place==='flight')&&things.beside(line,far,o.x,o.y,o.z,.2)).map(o=>(
   {key:o,name:product(o.item).name,kg:size(o).weight,ball:[o.x,o.y,o.z,.16],foot:o.z-size(o).height*.5,hold(){
    const record=()=>{if(o.place==='ground')Object.assign(o,{place:'flight',vx:0,vy:0,vz:0});return o}
    record();changed()
    return floating(record,()=>stock.get(o.item)===o)
   }}))
 }
 function open(name){
  if(name==='truck')return globalThis.truckBed?.open&&bed()?.parked!==false
  if(name==='box')return box&&!box.held&&box.place!=='flight'&&(box.place!=='truck'||open('truck'))
  return !!cart
 }
 // Swept rim contact is shared by every open receiver. Only a descending
 // body can enter. A full bin or an oversized body cannot swallow a throw.
 const receivers=['box','cart','truck']
 function catchIn(o,p,half){
  if(!loaded||!market()||p.z>=o.z)return false
  for(const name of receivers){
   if(name==='box'&&o===box||!open(name))continue
   const bin=point(name),b=bins[name]
   if(!bin)continue
   const rim=bin.z+b.base+b.h+half
   if(o.z<rim||p.z>rim)continue
   const f=(o.z-rim)/(o.z-p.z)
   const hit={x:o.x+f*(p.x-o.x),y:o.y+f*(p.y-o.y)}
   if(!inside(hit,name,Math.min(.04,size(o).width*.25)))continue
   const slots=plan(name,[o])
   if(!slots)continue
   Object.assign(o,{place:name,slot:slots[0],vx:0,vy:0,vz:0})
   if(o===box)updateBox()
   dirty=true
   return true
  }
  return false
 }
 let decks
 function fly(o,dt,m){
  if(!m||o.place!=='flight')return
  const d=size(o),half=d.height*.5,bounce=.23/(1+.12*(d.weight||0))
  const n=Math.min(160,Math.ceil(dt*Math.max(90,Math.hypot(o.vx,o.vy,o.vz)*12))),h=dt/n
  for(let i=0;i<n;i++){
   const p=at(o)
   o.vz=Math.max(-65,o.vz-thrownGravity(o.vz)*h)
   p.x+=o.vx*h;p.y+=o.vy*h;p.z+=o.vz*h
   if(m.torchSolid(p.x,o.y,o.z)){p.x=o.x;o.vx*=-.35}
   if(m.torchSolid(p.x,p.y,o.z)){p.y=o.y;o.vy*=-.35}
   if(o.vz>0&&m.torchSolid(p.x,p.y,p.z+half)){p.z=o.z;o.vz*=-.25}
   if(catchIn(o,p,half))return
   // The bed of a truck is a floor too, one that may be under way.
   const on=typeof buggy==='undefined'?null:frames.under(decks??=buggy.carriers(),[p.x,p.y,o.z-half],.08),floor=surface({...p,z:o.z-half},m)
   const bed=on&&on.z>floor?on:null,z=(bed?bed.z:floor)+half,[gx,gy]=bed?bed.of.v:[0,0]
   if(p.z<=z&&o.vz<=0){
    p.z=z
    // A hard landing also grips: friction takes its share of the blow, so
    // a thing that comes down steeply stops there and does not skid on.
    const blow=-o.vz
    o.vz=blow>.82?blow*bounce:0
    const friction=Math.max(0,1-9*h)*Math.max(0,1-.5*(blow+o.vz)/Math.max(.001,Math.hypot(o.vx-gx,o.vy-gy)))
    o.vx=gx+(o.vx-gx)*friction;o.vy=gy+(o.vy-gy)*friction
    if(Math.hypot(o.vx-gx,o.vy-gy,o.vz)<.18){
     Object.assign(o,p,{place:'ground',vx:0,vy:0,vz:0})
     dirty=true
     return
    }
   }
   Object.assign(o,p)
  }
  dirty=true
 }
 // Portable items remain in fieldItems. A shared record moves the actual
 // object, so its appearance, recipes and identity survive a toss and reload.
 function attach(f){
  const o=f.cargo
  if(!o||f.patient||!validBody(o)||!['cart','truck','box','flight'].includes(o.place)||
     o.place!=='flight'&&!market()||o.item!=null){delete f.cargo;return}
  o.dimensions=portable().dimensions(f)
  loose.add(f)
 }
 function step(dt,q=actor()){
  if(!q||!solo()||!Number.isFinite(dt)||dt<=0)return
  player=q
  load()
  if(!loaded&&!loose.size)return
  const m=mesh()
  if(!m)return
  dt=Math.min(.5,dt);decks=null
  t+=dt
  for(const [o,a] of motions)if(t>=a.start+a.duration)motions.delete(o)
  if(loaded){
   follow(q,m)
   updateBox()
   if(box.place==='flight')fly(box,dt,m)
   for(const o of stock.values())if(o.place==='flight')fly(o,dt,m)
  }
  let settled=false
  for(const f of loose){
   const o=f.cargo
   if(o.place==='flight')fly(o,dt,m)
   const p=position(o)
   if(p)Object.assign(f,at(p),{z:p.z-size(o).height*.5})
   if(o.place==='ground'){
    delete f.cargo;loose.delete(f);settled=true
   }
  }
  if(settled||loose.size&&t-saveAt>2)portable()?.save()
  if(dirty&&t-saveAt>2){save();saveAt=t}
 }
 // Bins and goods within reach. Turning toward one is enough when the
 // crosshair rests on none of them.
 function bin(name){
  const p=feet(),e=point(name)
  if(!e||!open(name))return
  const d=distance(p,e)
  if(d>(name==='truck'?3.2:2.35))return
  return {name,key:name,x:e.x,y:e.y,z:e.z-.3,h:.6,r:.35,range:d,facing:-.2,open:true}
 }
 const sight=()=>aiming.line(feet().z,mesh())
 function nearestBin(full=false){
  const list=receivers.filter(name=>!full||occupants(name).length).map(bin).filter(Boolean)
  return list.length?aiming.pick('bin',sight(),list)?.name:undefined
 }
 function nearby(){
  const p=feet(),choose=()=>list.length?aiming.pick('goods',sight(),list)?.item:undefined
  let list=[]
  // Never a product through the back of the neighbouring shelf.
  const add=(item,e,d,at=e)=>list.push({item,key:item,ball:[at.x,at.y,at.z+.1,.16],range:d,facing:-1})
  for(const o of stock.values()){
   if(o.place!=='ground')continue
   const d=distance(p,o)
   if(d<=2.45)add(o.item,o,d)
  }
  // What lies loose comes before what stands on the shelves.
  const loose=choose()
  if(loose!=null||distance(shop().shop,p)>180)return loose
  list=[]
  for(const i of items('shelf')){
   const e=shop().shelves[i],d=distance(p,e)
   if(d<=2.15)add(i,e,d,e.display||e)
  }
  return choose()
 }
 function deposit(){
  load()
  if(!available()||!loaded||!market()||motions.size)return false
  const bin=nearestBin()
  return !!bin&&(stow(bin)||say('No room in this '+bin))
 }
 function interact(direct){
  load()
  if(!available()||!loaded||!market()||motions.size||wood()?.placing)return false
  if(held()||portable()?.holding)return !direct&&(deposit()||!!held()&&launch(true))
  if(box.held)return !direct&&launch(true)
  const id=nearby()
  if(id!=null){
   const target=!direct&&cart.pushed?'cart':'hand'
   return transfer(stock.get(id)?.place||'shelf',target,id)?
    say(product(id).name+(target==='cart'?' · In cart':' · In hand')):say('No room in '+target)
  }
  if(direct){
   const bin=nearestBin(true)
   if(bin)return pull(bin)
  }
  if(bin('box'))return carryBox()
  if(cart.pushed||distance(cart,feet())<=2.6)return toggleCart()
  return false
 }
 return {step,valid,save,reset,transfer,capacity,items,placements,point,pickup,stow,pull,toggleCart,carryBox,dropBox,attach,deposit,velocity,
  // An overturned bed drops its load as ordinary loose goods.
  spill(velocity){
   load()
   const all=[...stock.values(),...[...loose].map(f=>f.cargo),box].filter(o=>o?.place==='truck')
   all.forEach((o,i)=>{
    const p=position(o)
    if(!p)return
    Object.assign(o,at(p),{z:p.z+.2,place:'flight',vx:velocity[0]*.7+Math.cos(i*2.4),vy:velocity[1]*.7+Math.sin(i*2.4),vz:velocity[2]})
    delete o.slot
   })
   if(all.length)changed(true)
  },
  count(name){load();return occupants(name).length},
  use:()=>interact(false),grab:()=>interact(true),throw:()=>launch(),letGo,fling,loft,loose:lying,
  get cart(){load();return cart},get box(){load();return box},
  get busy(){return motions.size>0},
  get holding(){load();return held()?.item??null},
  get carrying(){load();return !!(cart?.pushed||box?.held||held()||motions.size)},
  get canThrow(){
   load()
   const f=portable()?.heldItem
   return available()&&!motions.size&&!!(held()||box?.held||f&&!f.patient||wood()?.canThrowTimber)
  }
 }
})()
