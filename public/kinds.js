// The one list of what things are and what they are made of. It is plain data:
// a bench is a bench wherever it stands, and a new kind is one more row. The
// engine reads the same rows through source/kinds.h, so run
// `node source/kinds.mjs` after a change. How a thing answers (facts, outlines,
// seats) is things.js, what animals are is source/ecology.mjs, and what a
// thing is worth in a game never belongs here. See docs/things.md.
globalThis.kinds=(()=>{
 // density  kg per cubic metre
 // burns    it can catch fire
 // soft     a walker pushes through it, slowly
 // noise    what a tool sounds like on it
 // ages     how years change it, a row in source/ages.h
 const materials={
  flesh:{name:'Flesh and bone',density:1000},
  wood:{name:'Wood',density:560,burns:true,noise:'chop',ages:'Timber'},
  leaf:{name:'Leaves and twigs',density:60,burns:true,soft:true,noise:'chop',ages:'Shrub'},
  stone:{name:'Stone',density:2600,noise:'stone',ages:'Stone'},
  steel:{name:'Steel',density:7800,noise:'stone',ages:'Iron'},
  cloth:{name:'Cloth and leather',density:300,burns:true,noise:'chop',ages:'Cloth'},
  food:{name:'Food',density:900}
 }
 // The ground itself, in the order of `geology` in source/materials.h.
 const ground=['Air','Copper','Iron','Quartz','Stone','Grass','Soil','Sand','Snow','Clay','Timber','Built surface']
 // name, material
 // tool     the one made for it: axe or pick. Others may do as well
 // street   its number on a street, which the engine and old saves know
 // blows    of a tool before it gives way
 // breaks   how: over (it falls), crush, collapse, crumble or flatten
 // crash    the noise of that
 // clears   nothing is left lying
 // sideways it goes over its long side, never onto its end
 // post     what a vehicle meets in a slim one: radius in metres, the force
 //          that shears it off in N, and the work until it is down in J. A lamp
 //          stands on bolts that break, so a car comes out dented, not dead
 // drag     a fast vehicle goes through it and loses speed as if to so many kg
 // ages     when it is not the row of its material
 // lasts    years never bring it down
 // stock    it has goods on show, which go first
 // loose    its number among things to pick up, with kg and height in metres
 const list={
  tree:{name:'Tree',material:'wood',tool:'axe'},
  stump:{name:'Stump',material:'wood',tool:'axe'},
  bush:{name:'Bush',material:'leaf',tool:'axe',street:9,blows:1,breaks:'flatten',crash:'chop',clears:true,drag:8,lasts:true},
  rock:{name:'Rock',material:'stone',tool:'pick'},
  ore:{name:'Ore',material:'stone',tool:'pick'},
  lampPost:{name:'Street lamp',material:'steel',tool:'pick',street:1,blows:3,breaks:'over',crash:'spark',post:[.09,2e5,22e3]},
  bench:{name:'Bench',material:'wood',tool:'axe',street:2,blows:2,breaks:'over',crash:'timber',sideways:true,drag:60},
  stall:{name:'Market stall',material:'wood',tool:'axe',street:3,blows:3,breaks:'collapse',crash:'crack',drag:60,stock:true},
  bin:{name:'Bin',material:'steel',tool:'pick',street:4,blows:1,breaks:'over',crash:'land',post:[.28,12e3,1500]},
  hydrant:{name:'Hydrant',material:'steel',tool:'pick',street:5,blows:2,breaks:'over',crash:'land',post:[.15,9e4,8e3]},
  trafficLight:{name:'Traffic light',material:'steel',tool:'pick',street:6,blows:3,breaks:'over',crash:'spark',post:[.1,2.4e5,3e4]},
  car:{name:'Car',material:'steel',tool:'pick',street:7,blows:4,breaks:'crush',crash:'shatter',ages:'Coachwork'},
  planter:{name:'Planter',material:'stone',tool:'pick',street:8,blows:3,breaks:'crumble',crash:'stone',lasts:true},
  stick:{name:'Stick',material:'wood',loose:1,kg:.32,high:.04},
  pebble:{name:'Stone',material:'stone',loose:2,high:.09},
  meal:{name:'Field meal',material:'food',loose:3,kg:.42,high:.1},
  feathers:{name:'Feathers',material:'cloth',loose:4,kg:.03,high:.05},
  hide:{name:'Hide',material:'cloth',loose:5,kg:.85,high:.1},
  horns:{name:'Horns',material:'stone',loose:6,kg:.9,high:.08},
  head:{name:'Head',material:'flesh',loose:7,kg:2,high:.15},
  trophyStaff:{name:'Trophy staff',material:'wood',loose:8,kg:2.3,high:.79},
  eggDish:{name:'Egg dish',material:'food',loose:9,kg:.28,high:.1},
  egg:{name:'Egg',material:'food',loose:10,kg:.09,high:.1},
  hatchet:{name:'Stone hatchet',material:'stone',loose:11,kg:1.8,high:.08},
  fan:{name:'Feather fan',material:'cloth',loose:12,kg:.4,high:.06},
  fork:{name:'Horn fork',material:'stone',loose:13,kg:.8,high:.08},
  mallet:{name:'Hide mallet',material:'wood',loose:14,kg:1.2,high:.09}
 }
 const street=[],loose=[]
 for(const [id,k] of Object.entries(list)){
  k.id=id
  if(!materials[k.material])throw Error(id+' is made of nothing known')
  for(const [n,by] of [[k.street,street],[k.loose,loose]])if(n){if(by[n])throw Error(id+' has the number of '+by[n].id);by[n]=k}
 }
 return {materials,ground,list,street,loose}
})()
