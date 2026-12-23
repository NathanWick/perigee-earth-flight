// A shopping list is a set of product IDs. The cargo ledger is the only
// authority on where a product is. Looking at a shelf never buys anything.
function shoppingTrip(place,products,cargo,saved,signal){
 const list=[0,12,25,79]
 const stages=['out','cart','shop','pay','load','back','pack','carry','done']
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
 const close=(a,b,r)=>!!a&&!!b&&distance(a,b)<=r&&(!Number.isFinite(a.z)||!Number.isFinite(b.z)||Math.abs(a.z-b.z)<4)
 const price=ids=>ids.reduce((sum,i)=>sum+(products[i]?.price||0),0)
 const wallet=20000
 const has=(name,ids=list)=>ids.every(i=>cargo.items(name).includes(i))
 const valid=saved&&stages.includes(saved.stage)
 const state={
  stage:valid?saved.stage:'out',travel:valid&&Number.isFinite(saved.travel)?Math.max(0,saved.travel):0,
  receipt:valid&&Array.isArray(saved.receipt)?[...new Set(saved.receipt.filter(id=>Number.isInteger(id)&&products[id]))]:[],
  casualties:valid&&Number.isInteger(saved.casualties)?Math.max(0,saved.casualties):0,
  damage:valid&&Number.isInteger(saved.damage)?Math.max(0,saved.damage):0
 }
 const paid=()=>list.every(i=>state.receipt.includes(i))
 const safe=()=>!state.casualties&&state.damage<12
 const lostDestination=()=>state.stage!=='done'&&(
  place.homeDestroyed?'Home':place.storeDestroyed&&!paid()?'Walmart':null)
 let last,via
 const go=(stage,message)=>{
  if(state.stage===stage)return
  state.stage=stage;via=null;signal(message)
 }
 function incident(kind,count){
  if(state.stage==='done')return
  const clean=safe()
  if(kind==='casualty')state.casualties++
  else if(kind==='damage'&&Number.isInteger(count)&&count>0)state.damage+=count
  else return
  signal(clean&&!safe()?'The clean run is lost. You can still deliver the groceries.':'')
 }
 function tick(actor){
  if(lostDestination()){last=null;return}
  const {truck,driving,speed,time}=actor
  const {stage}=state
  if(stage==='out'||stage==='back'){
   const end=stage==='out'?place.bay:place.driveway
   // Integrate displacement only while the driver is actually in a truck.
   // A map jump, reloading the world, and delivery on foot do not count.
   if(last&&driving&&last.driving){
    const d=distance(actor,last),dt=Math.min(1,Math.max(0,time-last.time))
    if(d<=dt*(Math.min(85,Math.max(speed,last.speed))+8)+.8)state.travel+=d
   }
   last=actor
   if(state.travel>=distance(place.driveway,place.bay)*.75&&close(truck,end,23)&&(!driving||speed<2)){
    if(stage==='out')go('cart','Walmart · Park here and take a cart at the front entrance.')
    else go('pack','Home again. Carry the shopping box inside.')
   }
  }else if(!cargo.busy){
   if(stage==='cart'&&cargo.cart?.pushed)go('shop','Look for four items. The glass vase is in the far corner.')
   if(stage==='shop'&&has('cart'))go('pay','That’s the whole list. Take the cart to checkout.')
   if(stage==='pay'&&!has('cart'))go('shop','A listed item is missing from the cart.')
   if(stage==='load'&&has('truck')&&paid()){
    if(cargo.cart?.pushed)cargo.toggleCart()
    last=null;state.travel=0
    go('back','Loaded. Drive the Cybertruck back to your house.')
   }
   if(stage==='pack'&&has('box')&&cargo.box?.held)go('carry','Put the box down near the refrigerator.')
   if(stage==='carry'&&cargo.box&&!cargo.box.held&&has('box')&&paid()&&close(cargo.box,place.fridge,3.5))
    go('done',safe()?'You win! Everything arrived safely.':'Groceries delivered. Try for a clean run next time.')
  }
 }
 function use(actor){
  const {stage}=state,{truck}=actor
  if(actor.driving||!actor.foot)return false
  if(cargo.busy)return true
  if(lostDestination())return !!cargo.use()
  if(stage==='pay'&&close(actor,place.checkout,4.8)&&close(cargo.cart,place.checkout,6)){
   const goods=cargo.items('cart')
   if(!has('cart'))return false
   if(price(goods)>wallet){signal('Over budget. Remove an extra item before paying.');return true}
   state.receipt=[...goods]
   go('load','Payment accepted. Take the cart to the truck bed.')
   return true
  }
  if(stage==='load'&&close(actor,truck,4.8)&&close(cargo.cart,truck,6)){
   if(cargo.holding!=null)return cargo.stow('cart')
   if(!actor.bedOpen){actor.openBed();return true}
   if(!paid()||!has('cart')){signal('Bring the paid items back to the cart.');return true}
   const paidItems=cargo.items('cart').filter(i=>state.receipt.includes(i))
   if(!cargo.transfer('cart','truck',paidItems))signal('Make room in the truck bed for your shopping.')
   return true
  }
  if(stage==='pack'&&close(actor,truck,4.8)){
   if(!actor.bedOpen){actor.openBed();return true}
   if(cargo.holding!=null)return cargo.stow('truck')
   if(!has('box')){
    if(!has('truck')){signal('Put all four groceries in the truck bed.');return true}
    const goods=cargo.items('truck').filter(i=>state.receipt.includes(i))
    if(!cargo.transfer('truck','box',goods.length>cargo.capacity('box')?list:goods)){signal('Make room in the box.');return true}
   }
   if(!cargo.busy&&has('box'))cargo.carryBox()
   return true
  }
  if(stage==='carry'&&cargo.box?.held&&close(actor,place.fridge,3.5)){
   cargo.dropBox(place.fridge)
   return true
  }
  if(stage==='cart'&&close(actor,cargo.cart||place.carts,3.8)&&!cargo.cart?.pushed)return cargo.toggleCart()
  if(stage==='carry'&&cargo.box&&!cargo.box.held&&close(actor,cargo.box,3.5))return cargo.carryBox()
  return !!cargo.use()
 }
 // Send the shopper along the open cross-aisles. Recompute the route if
 // the next product changes, or if the shopper goes to another aisle.
 function shelfRoute(actor,point){
  if(!via||via.target!==point){
   const rows=[20,68,119].map(d=>place.door.y+d)
   const cost=y=>Math.abs(actor.y-y)+Math.abs(point.y-y)
   rows.sort((a,b)=>cost(a)-cost(b)||Math.abs(actor.y-a)-Math.abs(actor.y-b))
   via={target:point,row:rows[0],aligned:false}
  }
  if(Math.abs(actor.y-via.row)<2.5)via.aligned=true
  if(Math.abs(actor.x-point.x)<1.7)return point
  if(!via.aligned||Math.abs(actor.y-via.row)>4)return {x:actor.x,y:via.row,name:'Cross-aisle'}
  return {x:point.x,y:via.row,name:'Aisle '+point.aisle}
 }
 function objective(actor){
  const {stage}=state,{truck,driving}=actor
  const action=(point,title,hint,goal)=>({point,title,hint,goal})
  const lost=lostDestination()
  if(lost)return action(null,lost+' destroyed','Undo the impact or load an earlier save')
  const door=place.door
  const cart=cargo.cart||place.carts
  const board=()=>action(truck||place.driveway,'Get in the Cybertruck',truck?'E  ·  Enter truck':'Vehicles  ·  Cybertruck')
  if(stage==='done')return action(null,safe()?'You win!':'Trip complete',safe()?'Clean delivery':'Delivery without a clean run')
  if(stage==='out'||stage==='back'){
   if(!driving)return board()
   const home=stage==='back',park=home?place.driveway:place.bay
   return action(park,home?'Drive home':'Drive to Walmart',close(actor,park,45)?'Brake and park':'W  ·  Drive      S  ·  Brake')
  }
  if(driving)return action(truck,'Park and get out','E  ·  Exit truck')
  if(stage==='pack')return action(truck,'Pack the shopping box',!actor.bedOpen?'F  ·  Open truck bed':has('box')?'F  ·  Carry box':'F  ·  Move items to box')
  if(stage==='carry'){
   if(!cargo.box?.held)return action(cargo.box,'Pick up the box','F  ·  Carry box')
   const enter=actor.y>place.porch.y+1
   const hall=actor.y>place.home.y+1&&actor.x>-3
   return action(enter?place.porch:hall?place.home:place.fridge,'Take the box inside',enter||hall?'Walk through the front door':'F  ·  Set down by fridge')
  }
  if(!cargo.cart?.pushed){
   const outside=actor.y<door.y-3&&cart.y>=door.y
   return action(outside?door:cart,'Grab a shopping cart','F  ·  Push cart')
  }
  if(stage==='load'){
   if(actor.y>door.y+4)return action(door,'Leave through the front door','Push the cart to your truck')
   return action(truck,'Load the truck bed',actor.bedOpen?'F  ·  Transfer shopping':'F  ·  Open truck bed')
  }
  if(stage==='pay'){
   const row=door.y+20
   const point=actor.y>row+3?{x:actor.x,y:row,name:'Front aisle'}:
    Math.abs(actor.x-place.checkout.x)>2.5?{x:place.checkout.x,y:row,name:'Checkout lane'}:place.checkout
   return action(point,'Pay at checkout',point.name||'F  ·  Pay for cart')
  }
  const index=list.find(i=>!cargo.items('cart').includes(i))
  if(index==null)return action(place.checkout,'Go to checkout','F  ·  Pay for cart')
  const product=products[index],slot=place.shelves[index]
  const title=product.name+' · Aisle '+slot.aisle
  if(cargo.holding===index)return action(cart,title,'F  ·  Put in cart',product)
  const dropped=cargo.placements?.().find(o=>o.item===index&&o.place==='ground')
  if(dropped)return action(dropped,title,'F  ·  Recover item',product)
  const point=actor.y<door.y-2?door:shelfRoute(actor,slot)
  return action(point,title,point===slot?'F  ·  Add to cart':point.name||'Enter the store',product)
 }
 return {tick,use,objective,incident,state,list,stages,get paid(){return paid()},get clean(){return safe()},
  get total(){return price(state.receipt.length?state.receipt:cargo.items('cart'))},get balance(){return wallet-price(state.receipt)}}
}

globalThis.marketTrip=(()=>{
 const store='perigee.trip.v1'
 const enabled=()=>globalThis.worldContent?.base==='trip'&&!!worldContent.get('product','market.apple')&&!globalThis.groundId&&!(typeof room!=='undefined'&&room)
 const money=n=>'$'+(n/100).toFixed(2)
 const title='Trip to Walmart'
 let run,action=null,products=[],until=0,previous='',wasDone=false
 const ui=document.createElement('aside'),cinema=document.createElement('div')
 ui.id='marketTask';cinema.id='marketCaption';ui.hidden=cinema.hidden=true
 ui.innerHTML='<button class="mt-title"><span>Walmart run</span><small></small></button><div class="mt-bar"><i></i></div><strong class="mt-step"></strong><ul></ul><span class="mt-total"></span><button class="mt-use"></button>'
 cinema.setAttribute('role','status')
 cinema.append(document.createElement('span'))
 $('hud').append(ui,cinema)
 const task=ui.querySelector('.mt-step'),progress=ui.querySelector('.mt-bar i'),help=ui.querySelector('.mt-use'),list=ui.querySelector('ul'),total=ui.querySelector('.mt-total')
 const rows=[]
 ui.querySelector('.mt-title').onclick=()=>globalThis.fieldGuide?.open('quest')
 help.onclick=()=>{
  if(!run||paused||panel)return
  if(s.rover)buggy.toggle()
  else if(['out','back'].includes(run.state.stage))buggy.board()
  else use()
 }
 function save(){
  if(!run||!enabled())return
  try{worldVault.setItem(store,JSON.stringify(run.state))}catch{notify('Could not save shopping progress')}
 }
 function caption(message){
  save()
  if(!message)return
  cinema.firstChild.textContent=message
  until=performance.now()+(run.state.stage==='done'?7200:4200)
 }
 function spawn(){
  const {x,y,z}=marketPlace.driveway
  // Park a standard truck with its suspension at rest. Leave by the normal
  // door code so the player starts at the actual driver-side exit.
  setGeo(s,HOME_LAT+y/R,HOME_LON+x/(R*Math.cos(HOME_LAT)),0,0)
  Object.assign(s,{walk:true,landed:true,feet:z,tilt:.08,v:0,east:0,north:0,jump:0,jv:0,swim:false})
  forge.settle(s)
  buggy.toggle('truck')
  if(s.rover)buggy.toggle()
  // Frame both the front porch and the driver door on first entry.
  s.third=true;s.yaw=Math.PI-.31;s.tilt=.18
 }
 function restore(){
  ui.hidden=cinema.hidden=true;run=null;action=null;previous='';until=0
  if(!enabled()||!globalThis.cargo||!globalThis.marketPlace)return
  products=[]
  for(const item of worldContent.list('product'))products[item.shelf]=item
  if(products.filter(Boolean).length!==marketPlace.shelves.length)return
  let state
  try{state=JSON.parse(worldVault.getItem(store))}catch{}
  run=shoppingTrip(marketPlace,products,cargo,state,caption)
  rows.length=0;list.replaceChildren()
  for(const index of run.list){
   const li=document.createElement('li')
   li.append(document.createElement('i'),document.createElement('span'),document.createElement('small'))
   li.children[1].textContent=products[index].name
   li.lastChild.textContent=money(products[index].price)
   list.append(li);rows.push(li)
  }
  wasDone=run.state.stage==='done'
  if(!state&&!worldVault.current.runtime?.player){
   spawn()
   caption('Four things on the list. Walmart is a mile up Juniper Road.')
   globalThis.questFilm?.play(introduction())
  }
  action=run.objective(actor())
 }
 function introduction(){
  const {door:{x,y},shop}=marketPlace,d=Math.hypot(shop.x-x,shop.y-y)
  return {id:'quest.shopping',name:title,goal:'Drive to Walmart, buy the four things on your list and carry them home.',
   target:{kind:'place',x,y,radius:34,behind:[(shop.x-x)/d,(shop.y-y)/d],name:'Walmart'}}
 }
 function actor(){
  const [x,y]=alpine.local(s)
  return {x,y,z:s.feet,time:s.time,speed:Math.hypot(s.east||0,s.north||0),foot:s.walk&&!s.rover,
   driving:!!s.rover&&s.rover.kind==='buggy',truck:globalThis.truckBed?.point?.(),
   bedOpen:!!globalThis.truckBed?.open,openBed:()=>globalThis.truckBed?.toggle(true)}
 }
 function use(){
  if(!s.walk||s.rover||s.trip||paused||panel)return false
  if(!run||!enabled()||s.body)return !!globalThis.cargo?.use?.()
  const a=actor(),ok=run.use(a)
  if(ok){run.tick(a);save()}
  return ok
 }
 function render(a){
  const {stage}=run.state
  const active=run.stages.indexOf(stage),paid=run.paid
  const packed=run.list.map(i=>paid||cargo.items('cart').includes(i))
  const padMode=typeof pad!=='undefined'&&pad.using
  const buttons=padMode?pad.legend(action.hint.replace(/^[EF]  ·/,'Y  ·').replace('W  ·  Drive      S  ·  Brake','RT  ·  Drive    LT  ·  Brake')):action.hint
  const signature=[stage,run.clean,packed.join(''),run.total,action.title,buttons,cargo.busy].join('/')
  if(signature===previous)return
  previous=signature
  ui.dataset.stage=stage
  ui.querySelector('.mt-title small').textContent=run.clean?'✓ Safe':'Incident'
  progress.style.width=(active+1)*100/run.stages.length+'%'
  task.textContent=action.title
  help.textContent=cargo.busy?'Moving items…':buttons
  help.disabled=stage==='done'||cargo.busy||a.driving&&['out','back'].includes(stage)
  for(let i=0;i<rows.length;i++){
   rows[i].firstChild.textContent=packed[i]?'✓':'○'
   rows[i].classList.toggle('packed',packed[i])
   rows[i].classList.toggle('needed',!packed[i]&&run.list[i]===action.goal?.shelf)
  }
  total.textContent=paid?'Paid '+money(run.total)+' · '+money(run.balance)+' left':'Cart '+money(run.total)
 }
 function frame(p){
  if(!run||!enabled()||s.body||s.trip||p?.mirror){ui.hidden=cinema.hidden=true;return}
  const a=actor()
  if(!paused)run.tick(a)
  action=run.objective(a)
  const done=run.state.stage==='done',now=performance.now()
  if(done&&!wasDone){wasDone=true;globalThis.worlds?.auto?.();globalThis.fieldGuide?.completeTrip?.()}
  ui.hidden=hidden||paused||!!panel||done&&now>until
  cinema.hidden=ui.hidden||now>until
  if(!ui.hidden)render(a)
  globalThis.marketGoods?.aim?.(action.goal)
 }
 function incident(kind,count=1){
  if(run&&enabled())run.incident(kind,count)
 }
 function card(){
  if(!run||!enabled())return
  const {stage}=run.state
  return {kind:'quest',id:'quest.shopping',name:title,icon:'🛒',shopping:true,default:stage!=='done',
   description:'Drive to Walmart, pay at checkout, then deliver the shopping box by your fridge. Avoid casualties and major damage.',
   objective:action?.title,list:run.list.map(i=>products[i].name).join(' · '),complete:stage==='done',
   status:run.clean?'Clean run':'Incident recorded'}
 }
 function destination(){
  const p=action?.point
  if(!p)return
  return {...p,name:p.name||action.goal?.name||action.title}
 }
 globalThis.addEventListener?.('contentchange',()=>{if(!run&&enabled())restore()})
 return {restore,save,use,frame,incident,card,introduction,destination,get active(){return !!run&&enabled()},get paid(){return !!run?.paid},
  get stage(){return run?.state.stage},get won(){return run?.state.stage==='done'&&run.clean}}
})()
