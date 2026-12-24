// Game definitions for the native roster. The runtime knows about profiles
// and slots, while names, habitat preferences and yields live in this layer.
;(()=>{
 const registry=globalThis.worldContent
 const habitats=[['Grassland','Woodland'],['Alpine','Frostland'],['Wetland','Water'],['Dryland','Grassland'],['Frostland','Ice cap'],['Grassland'],['Woodland'],['Dryland'],['Wetland','Woodland'],['Water']]
 const climates=[[-10,15,36],[-24,7,24],[4,21,38],[6,26,46],[-55,-6,18],[-12,15,40],[-12,16,37],[2,30,49],[12,25,39],[-3,16,35]]
 const years=[16,18,23,6,10,26,6,27,12,11,23,.12,40,65,25,24,16,35,64,44,16,5,44,.4,5,24,15]
 const speeds=[6.6,6.15,4.1,5.65,6.8,4.6,5.85,7.75,5.25,4.45,7.6,1.1,6,3.5,5.35,6.85,7.2,5,2.8,4.8,5.45,6,5.7,1,3,4,6.2]
 const diets={graze:'Grass',browse:'Leaves',hunt:'Prey',forage:'Fruit',fish:'Fish',nectar:'Nectar',filter:'Plankton',scavenge:'Carrion'}
 const diet=Object.keys(diets),cycles=['day','night','dawn','any'],responses=['shy','curious','bold']
 const animals=lifeProfiles.map((p,type)=>{
  const name=species[type],size=p.scale
  const bird=/bird|eagle|flamingo|parrot|macaw|starling|duck|swan|owl|puffin|toucan|peacock|fisher|penguin/i.test(name)
  const heavy=/bison|elephant|rhino|hippo|whale|giraffe|walrus/i.test(name),bear=/bear/i.test(name)
  const mystical=type===138||type===139
  const speed=type===110?12:type===139?12:type===138?9:type===137?5.4:speeds[type]??Math.min(5.25,1.2+size*3.25)
  const hp=type===139?320:type===138?135:type===137?48:bear?155:heavy?206:bird?30:Math.max(14,Math.round(60*size))
  const icon=type===139?'🐉':type===138?'🦄':type===137?'🦡':bird?'🪶':p.area===9?'🐟':p.food==='nectar'?'🦋':'🐾'
  const lifeYears=type===139?180:type===138?60:type===137?12:years[type]??(/tortoise|sea turtle|whale|orca/i.test(name)?70:p.food==='nectar'?.3:Math.max(2,Math.round(5+size*11)))
  return {id:'animal.'+type,kind:'animal',type,name,icon,mystical,category:mystical?'Mystical':'Wildlife',...p,hp,speed,lifeYears,
   temperature:climates[p.area],biomes:habitats[p.area],behavior:p.form+' · '+p.food+' · '+p.active,
   description:p.habitat,consumes:[...(p.eats?.map(w=>w[0].toUpperCase()+w.slice(1))||[diets[p.food]]),'Water'],produces:bird?['Eggs','Feathers']:p.food==='nectar'?['Pollination']:['Nutrients'],
   dexterity:Math.round(8+speed),armor:Math.round(8+size*2),strength:Math.round(size*12),accuracy:.75,
   movement:bird||type===139?'flight':p.area===9?'swim':'walk',traits:[...(mystical?['Mystical']:[]),p.response,p.form,p.home]}
 })
 for(const [n,hp,lifeYears,speed,zone,level,icon] of [
  [140,1650,90,9,'Open ocean','Dives for krill','🐋'],
  [141,310,5,6,'Deep ocean','Deep-sea hunter','🦑'],
  [142,200,35,4,'Continental slope','Hunts along the seabed','🦈'],
  [143,920,75,12,'Deep ocean','Extinct · Speculative encounter','🦈']
 ])if(animals[n])Object.assign(animals[n],{hp,lifeYears,speed,biomes:[zone],behavior:level,icon,category:n===143?'Extinct':'Marine',movement:'swim'})
 const trees=['Pine','Cactus','Date palm','Acacia','Oak','Savanna thorn','Maple','Fan palm','Cedar','Coconut palm','Aspen','Birch','Baobab','Willow','Beech','Spruce','Fern','Shrub','Meadow flowers']
 const plants=trees.map((name,type)=>{
  const area=[1,7,7,3,6,3,6,8,1,8,1,6,3,2,6,1,6,0,5][type]
  const water=area===7?.16:area===2||area===8?.68:.38
  return {name,kind:'plant',type,id:'flora.'+type,icon:type===1?'🌵':type>15?'🌿':area===1?'🌲':area===8?'🌴':'🌳',
   lifeYears:type<16?105:type===18?1:6,biomes:habitats[area],temperature:climates[area],water,sun:area===6?.4:.68,
   consumes:['Sunlight','Water'],produces:type===18?['Nectar']:type<16?['Wood','Shade']:['Brushwood'],description:type<16?'Matures in place. Fire restarts local succession.':'Shelter and food near the forest floor.'}
 })
 registry.register({id:'nature',name:'Living world',layer:'core',version:1,records:[...animals.filter(a=>!a.mystical),...plants]})
 registry.register({id:'mythical',name:'Mystical · Dragons & unicorns',version:1,layer:'addon',enabled:false,records:animals.filter(a=>a.mystical)})
 registry.speciesEnabled=type=>!!registry.profile('animal',type)
 registry.register({id:'roads',name:'ROADS · US highways',version:1,layer:'addon',creationOnly:true,enabled:false,records:[]})
 registry.register({id:'earth',name:'Earth · Original',version:1,layer:'scenario',base:true,records:[]})
 registry.register({id:'trip',name:'Trip to Walmart',version:1,layer:'scenario',base:true,records:[]})
 registry.register({id:'trails',name:'Wild trails',version:1,layer:'scenario',base:true,records:[
  {kind:'animal',id:'trail.deer',type:0,name:'Ridge deer',hp:74,group:[5,9],radius:19,speed:8.2,active:'day',food:'browse',response:'curious',behavior:'Daytime · browsing herds',consumes:['Leaves','Water'],description:'A curious mountain herd with a long, quick stride.'},
  {kind:'animal',id:'trail.fox',type:3,name:'Dusk fox',speed:7.2,active:'night',food:'hunt',response:'shy',behavior:'Night · solitary hunter',description:'A nocturnal hunter that retreats at loud noises.'},
  {kind:'quest',id:'trails.zoo',name:'Find the old zoo',description:'Walk to the wildlife enclosures by Pinecrest.',x:270,y:-40,default:true}
 ]})
 registry.register({id:'sawmill',name:'Sawmill · cut to size',layer:'addon',version:1,enabled:true,
 records:[['beam','Fence post',1.6,.1,1],['beam','Cabin spar',5.5,.18,2],['beam','Gate arch beam',7,.25,3],['plank','Short step',1.25,.28,1],['plank','Boardwalk',4.5,.45,2],['plank','Bridge deck',6,.49,3]].map(([shape,name,length,radius,cost],i)=>({id:'saw.'+i,name,kind:'recipe',shape,length,radius,cost,consumes:['Timber'],produces:[name]}))})
 // Imported behaviors select existing movement and need primitives.
 // Keep native model IDs stable for old equipment, saves and animations.
 const changed=[]
 for(const row of registry.list('animal')){
  if(row.layer!=='community'&&row.layer!=='scenario')continue
  const t=row.type,p=lifeProfiles[t]
  species[t]=row.name
  if(row.food!==p.food)delete p.meals,delete p.eats
  Object.assign(p,{food:row.food,response:row.response,radius:row.radius,active:row.active,territorial:row.territorial,scale:row.scale})
  if(row.group)[p.lo,p.hi]=row.group
  changed.push([t,p.lo,p.hi,p.radius,p.scale,diet.indexOf(p.food),cycles.indexOf(p.active),responses.indexOf(p.response),+p.territorial,row.speed])
 }
 registry.applyWildlife=m=>{
  for(const args of changed)if(m.contentAnimal?.(...args)===0)throw Error('Invalid wildlife profile')
  const update=()=>m.mythicalEnabled?.(+registry.speciesEnabled(139))
  update();globalThis.addEventListener?.('contentchange',update)
 }
 registry.seedCatalog=list=>{
  const cold=new Set([0,3,4,6,7,8,9,10,18,20,21]),warm=new Set([1,5,11,12,13,14,15,16,17])
  registry.register({id:'crops',name:'Garden seeds',layer:'core',version:1,records:list.map(([name,days,color,height],type)=>({
   id:'crop.'+type,name,days,color,height,type,kind:'crop',icon:['🌱','🍅','🌻','🥕','🥬','🌽','🌱','🧅','🧄','🌱','🥔','🍠','🌶','🍆','🥒','🎃','🍈','🌱','🫛','🫘','🍓','🫐','🌼','🌺'][type],
   temperature:cold.has(type)?[0,15,35]:warm.has(type)?[8,25,43]:[2,21,40],water:[2,7,8,22,23].includes(type)?.34:[4,14,16,20,21].includes(type)?.65:.5,
   sun:cold.has(type)?.43:.62,biomes:cold.has(type)?['Woodland','Grassland']:['Wetland','Grassland','Dryland'],
   description:'About '+days+' growing days in favorable soil.',consumes:['Water','Sunlight'],produces:[name]
  }))})
  for(const r of registry.list('crop'))list[r.type][0]=r.name
 }
})()
