// The one list of what grows to be picked. A garden bed, a farm field, the
// seed dial, the backpack and the field guide all read it, so a new crop is
// one row here. Append only: a row's place is its number in saved gardens.
const ear='<path stroke="#7d8f3a" stroke-width="3" fill="none" d="M24 46V20"/>'
const grain=c=>ear+'<g fill="'+c+'">'+[8,15,22].map(y=>'<ellipse cx="18" cy="'+(y+3)+'" rx="4" ry="6" transform="rotate(-24 18 '+(y+3)+')"/><ellipse cx="30" cy="'+(y+3)+'" rx="4" ry="6" transform="rotate(24 30 '+(y+3)+')"/>').join('')+'<ellipse cx="24" cy="6" rx="4" ry="6"/></g>'
const leaf='<path fill="#5f9a3e" d="M24 44Q4 34 8 8Q30 10 28 30Q34 16 44 16Q44 38 24 44Z"/><path stroke="#dff0b5" stroke-width="2" fill="none" d="M24 44Q22 26 12 13M25 42Q32 28 41 20"/>'
// Name, days, color, depth (m), lateral radius (m), water draw, tolerated load.
// Use the mature footprint for planning so a sowing preview stays valid as
// the bed grows. The last three values are game balance, not agronomic data.
// The last entry says what else sets a crop apart:
//  field    its name on the farms (farmland.js). A crop without a garden model
//           of its own is drawn as the plant of that field, from clump stems
//  verb     what the backpack does with it, 'Eat' if left out, and drink, the
//           name of what is brewed
//  picture  a seed packet drawing, icon, a sign for the field guide
//  climate  temperature, water and sun it likes
const cropList=[
 ['Radish',     30,'f9486f',.39,.24, .50,.38],
 ['Tomato',     60,'ef5037',.73,.62,1.35,.22],
 ['Sunflower',  75,'ffcb34',.96,.50,1.05,.30,{field:'sunflower',verb:'Eat the seeds of'}],
 ['Carrot',     70,'ff8530',.51,.23, .48,.40,{field:'carrot'}],
 ['Lettuce',    38,'a5de5a',.24,.30, .80,.26],
 ['Corn',       90,'ffc332',.89,.50,1.10,.40,{field:'corn'}],
 ['Beet',       55,'99314b',.43,.28, .65,.32],
 ['Onion',      90,'e5ab60',.28,.22, .45,.42],
 ['Garlic',    110,'fff2ca',.37,.22, .45,.40],
 ['Turnip',     48,'c882ca',.44,.30, .70,.30],
 ['Potato',     80,'c8955e',.57,.42, .90,.27],
 ['Yam',       100,'be6956',.73,.55,1.00,.25],
 ['Pepper',     70,'f33628',.60,.42, .90,.26],
 ['Eggplant',   85,'8547af',.74,.54,1.10,.22],
 ['Cucumber',   50,'62bb58',.46,.63,1.30,.20],
 ['Pumpkin',   105,'fd8b23',.87,.85,1.50,.16,{field:'pumpkin'}],
 ['Melon',      82,'62aa55',.68,.76,1.40,.18],
 ['Squash',     55,'ffd74d',.62,.70,1.30,.20],
 ['Pea',        58,'95ce45',.51,.29, .60,.42],
 ['Bean',       52,'519d3c',.58,.34, .70,.38],
 ['Strawberry', 65,'ff374d',.28,.33, .80,.32],
 ['Blueberry', 120,'7194ff',.40,.64,1.20,.24],
 ['Daisy',      50,'fffbeb',.35,.27, .45,.46],
 ['Poppy',      62,'f64f38',.45,.30, .50,.44],
 ['Rice',      110,'e3cf86',.35,.22, .95,.46,{field:'rice',clump:4,icon:'🌾',climate:[[8,26,42],.68,.62],picture:grain('#e3cf86')}],
 ['Tea',       150,'5f9a3e',.80,.45, .85,.34,{field:'tea',verb:'Brew',drink:'fresh tea',icon:'🍃',climate:[[2,20,36],.6,.5],picture:leaf}],
 ['Wheat',      95,'e8bd52',.90,.20, .45,.48,{field:'wheat',clump:4,icon:'🌾',climate:[[0,18,38],.4,.6],picture:grain('#e8bd52')}],
 ['Millet',     75,'b04a35',.85,.24, .38,.46,{field:'millet',clump:3,icon:'🌾',climate:[[8,27,46],.3,.62],picture:grain('#b04a35')}],
 ['Cabbage',    85,'7fb26c',.45,.38, .85,.30,{field:'cabbage',icon:'🥬',climate:[[0,15,33],.6,.45],picture:'<path fill="#7fb26c" d="M4 26Q4 6 24 6T44 26Q44 44 24 44T4 26"/><path fill="#b9d992" d="M12 26Q12 14 24 14T36 26Q36 38 24 38T12 26"/><path stroke="#6d9a58" stroke-width="2" fill="none" d="M24 38V18M24 30Q16 28 14 22M24 30Q32 28 34 22"/>'}],
 ['Lavender',   90,'9a77d3',.60,.32, .35,.40,{field:'lavender',clump:3,verb:'Brew',drink:'lavender tea',icon:'🪻',climate:[[-4,22,42],.3,.66],picture:'<path stroke="#7c9070" stroke-width="3" fill="none" d="M24 46V18M24 40Q14 34 13 24M24 40Q34 34 35 24"/><g fill="#9a77d3"><ellipse cx="24" cy="12" rx="5" ry="10"/><ellipse cx="12" cy="19" rx="4" ry="8"/><ellipse cx="36" cy="19" rx="4" ry="8"/></g>'}]
]
// The seed dial, ring by ring.
const cropGroups=[
 ['Roots','Carrot Radish Beet Onion Garlic Turnip Potato Yam'],
 ['Veggies','Tomato Lettuce Cabbage Pepper Eggplant'],
 ['Grains','Corn Wheat Rice Millet'],
 ['Vines','Pumpkin Cucumber Melon Squash'],
 ['Berries','Strawberry Blueberry'],
 ['Pods','Pea Bean'],
 ['Flowers','Sunflower Daisy Poppy'],
 ['Herbs','Tea Lavender']
].map(([name,list])=>[name,list.split(' ').map(n=>cropList.findIndex(c=>c[0]===n))])
// What has been picked, whatever it grew in. A garden and the farms each keep
// their own count in their own save entry, as they always have. They join here
// as sources, {count(type), take(type)}, and everything that uses a harvest
// up asks this, so nobody has to know where a carrot came from.
globalThis.harvest=(()=>{
 const sources=[],more=type=>cropList[type][7]||{}
 const count=type=>sources.reduce((n,s)=>n+(s.count(type)||0),0)
 const take=type=>sources.some(s=>s.count(type)>0&&s.take(type))
 // Bought or made, it goes to the first store that has room for its kind.
 const room=type=>sources.find(s=>s.add&&(s.room?.(type)??true))
 const add=(type,n)=>!!room(type)?.add(type,n)
 // Where one stands ripe, for whoever has to go and pick it.
 const near=type=>sources.map(s=>s.near?.(type)).find(Boolean)
 const byField=field=>cropList.findIndex((c,i)=>more(i).field===field)
 const art=type=>more(type).picture?'<svg viewBox="0 0 48 48">'+more(type).picture+'</svg>':globalThis.garden?.packetArt?.(type)
 function use(type){
  if(!take(type))return false
  const name=cropList[type][0].toLowerCase(),{drink}=more(type)
  trail.eat();notify((drink?'Drank '+drink:'Ate '+name)+' · '+count(type)+' left')
  return true
 }
 function foods(){
  return cropList.flatMap(([name],type)=>{
   const n=count(type),{verb='Eat'}=more(type)
   return n>0?[{name:name+' ×'+n,art:art(type),note:verb+' '+name.toLowerCase()+' · Restores health',choose:()=>use(type)}]:[]
  })
 }
 // A harvest is goods like any other: it can be sold, and a recipe can ask for
 // it. What took longer to grow is worth more.
 cropList.forEach(([name,days],type)=>globalThis.makings?.join(name,{name,one:name.toLowerCase(),worth:1+Math.round(days/25),shelf:'Harvest',tray:cropGroups.find(g=>g[1].includes(type))?.[0],art:()=>art(type),
  kept:{near:()=>near(type),count:()=>count(type),room:()=>!!room(type),add:n=>add(type,n),take(n){while(n-->0&&take(type));}}}))
 return {join:s=>{sources.push(s)},near,count,take,add,use,foods,art,more,byField}
})()
