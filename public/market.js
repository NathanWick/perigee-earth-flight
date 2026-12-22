// Physical products share one catalogue between shelves, hands, baskets,
// the delivery box, checkout and the shopping list. Prices are in cents.
globalThis.marketGoods=(()=>{
 // Model, width, depth and height in metres.
 const shapes={
  fruit:[1,.11,.11,.115],leaf:[2,.17,.17,.16],loaf:[3,.15,.25,.13],
  tin:[4,.095,.095,.13],bottle:[5,.1,.1,.24],carton:[6,.115,.11,.23],
  packet:[7,.15,.084,.21],box:[8,.17,.11,.23],flat:[9,.165,.22,.085],
  pot:[10,.16,.16,.139],roll:[11,.16,.16,.18],vase:[12,.145,.145,.24]
 }
 const departments=[
  ['Produce',[
   ['Apple','fruit',0xe83939,99,.18],['Cabbage','leaf',0x85c241,189,.48],
   ['Orange','fruit',0xfe961f,129,.21],['Pear','fruit',0xcada46,119,.2],
   ['Red onion','fruit',0xa03d72,97,.15],['Lettuce','leaf',0x53bd69,195,.26],
   ['Tomato','fruit',0xed4322,79,.18],['Cantaloupe','fruit',0xe7bf76,324,.63],
   ['Lime','fruit',0x95d443,59,.12],['Butter lettuce','leaf',0xb3d747,247,.24]]],
  ['Bakery',[
   ['Sourdough','loaf',0xe9b777,449,.42],['Rye bread','loaf',0x8e5428,319,.44],
   ['Whole wheat','loaf',0xb36f31,268,.45],['French bread','loaf',0xe8a541,289,.38],
   ['Oat cookies','packet',0x8c6149,279,.24],['Crackers','box',0xefa21a,319,.29],
   ['Cinnamon rolls','flat',0xd88639,499,.26],['Brownies','flat',0x713931,449,.22],
   ['Shortbread','tin',0x197978,489,.28],['Muffins','flat',0x698aca,429,.24]]],
  ['Dairy',[
   ['Whole milk','carton',0x558cfc,249,.96],['Oat milk','carton',0xecae42,348,.96],
   ['Yogurt','pot',0x529ade,199,.35],['Soft cheese','pot',0xdf6556,317,.22],
   ['Butter','flat',0xf5d970,448,.34],['Eggs','flat',0x89b9b1,299,.36],
   ['Cream','carton',0xd867a9,339,.65],['Kefir','bottle',0x78cddb,249,.46],
   ['Swiss cheese','packet',0xffc656,398,.2],['Ricotta','pot',0x79c27a,378,.32]]],
  ['Pantry',[
   ['Black beans','tin',0x644c80,129,.35],['Tomato soup','tin',0xc8362a,167,.4],
   ['Oat flakes','box',0x187cba,349,.32],['Rice','packet',0xf4ac32,299,.5],
   ['Penne','box',0x2964ba,239,.55],['Corn','tin',0xf3b22d,99,.34],
   ['Cocoa','tin',0x87524b,479,.32],['Trail mix','packet',0x97bd51,385,.26],
   ['Granola','box',0xd64534,419,.35],['Sea salt','tin',0x4da8cc,149,.21]]],
  ['Freezer',[
   ['Peas','packet',0x4dba5c,156,.32],['Vanilla ice cream','pot',0x96beee,349,.41],
   ['Blueberries','packet',0x654fb4,379,.31],['Pizza','flat',0xb93b46,549,.49],
   ['Waffles','box',0xedab4c,349,.31],['Dumplings','packet',0xe07644,539,.36],
   ['Fries','packet',0xcc3434,297,.51],['Berry sorbet','pot',0xfb7894,398,.34],
   ['Fish sticks','box',0x3578c9,529,.36],['Mango chunks','packet',0xedac33,349,.24]]],
  ['Drinks',[
   ['Spring water','bottle',0x45b4eb,129,.5],['Apple juice','carton',0x6fa742,239,.95],
   ['Lemonade','bottle',0xffce27,195,.48],['Orange juice','carton',0xff8b19,379,.94],
   ['Lime soda','tin',0x4fb974,136,.35],['Cola','tin',0xdd343c,145,.35],
   ['Iced tea','bottle',0xba6225,239,.49],['Berry punch','bottle',0xdc466b,149,.47],
   ['Grape juice','carton',0x8e5eae,288,.85],['Sparkling water','tin',0x5cbccc,179,.35]]],
  ['Household',[
   ['Dish soap','bottle',0x2592c2,339,.52],['Laundry powder','box',0xf47932,754,.74],
   ['Sponges','packet',0xf3be34,237,.14],['Paper towels','roll',0xebf0f7,289,.21],
   ['Tissues','flat',0xb69ada,224,.16],['Shampoo','bottle',0x7f4dbc,649,.45],
   ['Hand soap','bottle',0xc74c76,339,.43],['Bath salts','pot',0x35add2,539,.52],
   ['Cotton pads','roll',0xd0f0ff,279,.13],['Bin liners','box',0x389783,549,.21]]],
  ['Home',[
   ['Ceramic vase','vase',0x36aca1,1249,.62],['Plant pot','pot',0xd6734e,579,.49],
   ['Garden twine','roll',0xdaaa6c,249,.22],['Flower seeds','packet',0xee7fac,249,.08],
   ['Tea caddy','tin',0x3b8e64,699,.27],['Pillar candle','roll',0xc5728b,479,.33],
   ['Lunch box','flat',0x5298c9,729,.25],['Mosaic vase','vase',0x8a79dc,1198,.6],
   ['Plant food','box',0x52af71,699,.66],['Glass vase','vase',0x4397c9,899,.55]]]
 ]
 const items=departments.flatMap(([department,products],i)=>products.map(([name,shape,color,price,weight],j)=>{
  const [model,width,depth,height]=shapes[shape],shelf=i*10+j
  return {kind:'product',id:'market.'+name.toLowerCase().replaceAll(' ','-'),name,shelf,department,model,color,price,weight,width,depth,height}
 }))
 worldContent.register({id:'market',name:'Supermarket',layer:'addon',version:1,enabled:true,records:items})
 const cart={model:20,width:.68,depth:.87,height:1.05}
 const box={model:21,width:.53,depth:.4,height:.42}
 let data,grip,focus,submitted=false
 function aim(goal){focus=goal?.shelf}
 function display(index){
  const stand=globalThis.marketPlace?.shelves[index],item=items[index]
  if(!stand||!item||globalThis.marketPlace.storeDestroyed)return
  // The shelf address marks the middle of a .44 m slot. Seat the stock
  // on its tray and start the pickup arc at exactly that same location.
  const {x,y,z}=stand.display
  return {x,y,z:z-.22+.032+item.height*.5,yaw:stand.side*Math.PI/2}
 }
 function frame(p){
  const m=alpine.hydro(),shop=globalThis.marketPlace,load=globalThis.cargo
  if(!m?.productBatch)return
  if(!shop?.enabled||!load||p.body||p.mirror||!worldContent.get('product','market.apple')){
   if(submitted){m.productCount(0);grip[3]=0;submitted=false}
   return
  }
  if(data?.buffer!==m.memory.buffer){
   data=new Float32Array(m.memory.buffer,m.productBatch(),256*11)
   grip=new Float32Array(m.memory.buffer,m.productCount(0),7)
  }
  submitted=true;grip.fill(0)
  let count=0
  function place(point,item,display=false){
   if(!point||!item||count>=256||!Number.isFinite(point.x+point.y+point.z))return
   const {width,depth,height,model,color,shelf}=item
   data.set([point.x,point.y,point.z,point.yaw||0,model,color||0,width,depth,height,+display,+(display&&focus===shelf)],11*count++)
  }
  const [x,y]=alpine.local(p)
  if(Math.abs(x-shop.shop.x)<150&&Math.abs(y-shop.shop.y)<165){
   for(const index of load.items('shelf')){
    const stand=shop.shelves[index]
    if(!stand||Math.abs(stand.y-y)>38||Math.abs(stand.x-x)>38)continue
    place(display(index),items[index],true)
   }
   for(let i=1;i<5;i++){
    const x=shop.cartDisplay.x+i*1.25
    if(!m.impactArea?.(x,shop.cartDisplay.y,.48))place({...shop.cartDisplay,x},cart)
   }
  }
  const trolley=load.point('cart')
  if(trolley){
   place(trolley,cart)
   if(trolley.pushed)grip.set([trolley.x-.56*Math.sin(trolley.yaw),trolley.y-.56*Math.cos(trolley.yaw),trolley.z+1.05,3,0,0,1])
  }
  let priority=0
  for(const at of load.placements()){
   const product=at.id==='box'?box:items[at.item]
   if(!product)continue
   place(at,product)
   const carry=at.place==='hand',transfer=at.place==='flight'&&at.progress>=0
   if(!carry&&!transfer)continue
   const reach=carry?1:Math.min(1,at.from==='hand'?1:at.progress*6,at.to==='hand'?1:(1-at.progress)*6)
   const rank=carry?2:reach
   if(rank<=priority)continue
   priority=rank
   grip.set([at.x,at.y,at.z,product===box?2:1,product.width,product.height,reach])
  }
  m.productCount(count)
 }
 return {items,aim,frame,display}
})()
