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
 // tough    points of a blow that one centimetre of it takes before it gives way
 // gives    how much of a blow gets through to it, by the edge that lands. 1 when
 //          an edge is not named
 const materials={
  flesh:{name:'Flesh and bone',density:1000,tough:4},
  wood:{name:'Wood',density:560,burns:true,noise:'chop',ages:'Timber',tough:8,gives:{point:.5,slash:.4,round:.15}},
  leaf:{name:'Leaves and twigs',density:60,burns:true,soft:true,noise:'chop',ages:'Shrub',tough:10,gives:{round:.5}},
  stone:{name:'Stone',density:2600,noise:'stone',ages:'Stone',tough:8,gives:{cut:.5,slash:.2,round:.1}},
  giant:{name:'Living stone',density:2600,noise:'stone',ages:'Stone',tough:4},
  steel:{name:'Steel',density:7800,noise:'stone',ages:'Iron',tough:100,gives:{cut:.5,slash:.3,round:.4}},
  rubber:{name:'Rubber',density:1100,noise:'land',tough:10},
  cloth:{name:'Cloth and leather',density:300,burns:true,noise:'chop',ages:'Cloth',tough:4},
  food:{name:'Food',density:900,tough:1}
 }
 // What a blow is made with. Whoever swings, shoots or drives names a row.
 // edge     what lands: cut, point, slash, round, blunt or heat
 // force    in points. A hundred is the health of a person
 // reach    metres from the eye, for what is held in the hand
 const tools={
  axe:{edge:'cut',force:40,reach:3.2},
  pick:{edge:'point',force:40,reach:4.5},
  fist:{edge:'blunt',force:32},
  sword:{edge:'slash',force:32,reach:3},
  forgedSword:{edge:'slash',force:48,reach:3},
  longsword:{edge:'slash',force:56,reach:3.7},
  rifle:{edge:'round',force:68},
  shipGun:{edge:'round',force:126},
  arcBeam:{edge:'heat',force:24},
  vehicle:{edge:'blunt',force:40},
  dive:{edge:'blunt',force:40},
  hurled:{edge:'blunt',force:60},
  blast:{edge:'blunt',force:612}
 }
 // The ground itself, in the order of `geology` in source/materials.h.
 const ground=['Air','Copper','Iron','Quartz','Stone','Grass','Soil','Sand','Snow','Clay','Timber','Built surface']
 // name, material
 // tool     the one made for it: axe or pick. Others may do as well
 // street   its number on a street, which the engine and old saves know
 // thick    centimetres of its material to get through before it gives way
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
 // building its number among what is built of single members, see source/heaps.h.
 //          The first two are houses. The others are single things in a town or on
 //          a farm, with a thickness
 // heft     kg of one on a street
 // loose    its number among things to pick up, with kg and height in metres
 const list={
  tree:{name:'Tree',material:'wood',tool:'axe'},
  stump:{name:'Stump',material:'wood',thick:5,tool:'axe'},
  bush:{name:'Bush',heft:40,material:'leaf',tool:'axe',street:9,loose:15,high:1,thick:4,breaks:'flatten',crash:'chop',clears:true,drag:8,lasts:true},
  rock:{name:'Rock',material:'stone',thick:5,tool:'pick'},
  ore:{name:'Ore',material:'stone',tool:'pick'},
  lampPost:{name:'Street lamp',heft:180,material:'steel',tool:'pick',street:1,building:3,thick:1.2,breaks:'over',crash:'spark',post:[.09,2e5,22e3]},
  bench:{name:'Bench',heft:60,material:'wood',tool:'axe',street:2,building:4,thick:10,breaks:'over',crash:'timber',sideways:true,drag:60},
  stall:{name:'Market stall',heft:180,material:'wood',tool:'axe',street:3,thick:15,breaks:'collapse',crash:'crack',drag:60,stock:true},
  bin:{name:'Bin',heft:40,material:'steel',tool:'pick',street:4,thick:0.4,breaks:'over',crash:'land',post:[.28,12e3,1500]},
  hydrant:{name:'Hydrant',heft:150,material:'steel',tool:'pick',street:5,building:5,thick:0.8,breaks:'over',crash:'land',post:[.15,9e4,8e3]},
  trafficLight:{name:'Traffic light',heft:250,material:'steel',tool:'pick',street:6,thick:1.2,breaks:'over',crash:'spark',post:[.1,2.4e5,3e4]},
  car:{name:'Car',material:'steel',tool:'pick',street:7,thick:1.6,breaks:'crush',crash:'shatter',ages:'Coachwork'},
  planter:{name:'Planter',heft:700,material:'stone',tool:'pick',street:8,thick:15,breaks:'crumble',crash:'stone',lasts:true},
  cabin:{name:'Wooden building',material:'wood',tool:'axe',building:1,crash:'timber'},
  house:{name:'Building',material:'stone',tool:'pick',building:2,crash:'crack'},
  signboard:{name:'Signboard',heft:220,material:'wood',tool:'axe',building:6,thick:15,crash:'timber'},
  mailbox:{name:'Mailbox',heft:14,material:'wood',tool:'axe',building:7,thick:5,crash:'land'},
  fence:{name:'Fence',material:'wood',tool:'axe',building:8,thick:10,crash:'timber'},
  rack:{name:'Drying rack',heft:130,material:'wood',tool:'axe',building:9,thick:10,crash:'timber'},
  scarecrow:{name:'Scarecrow',heft:18,material:'wood',tool:'axe',building:10,thick:5,crash:'land'},
  hive:{name:'Beehive',heft:35,material:'wood',tool:'axe',building:11,thick:5,crash:'timber'},
  trough:{name:'Trough',heft:150,material:'wood',tool:'axe',building:12,thick:10,crash:'timber'},
  lantern:{name:'Lantern',heft:45,material:'wood',tool:'axe',building:13,thick:8,crash:'timber'},
  well:{name:'Well',heft:2600,material:'stone',tool:'pick',building:14,thick:25,crash:'stone'},
  boulder:{name:'Rock',material:'stone',tool:'pick',building:15,thick:25,crash:'stone'},
  hedge:{name:'Hedge',material:'leaf',tool:'axe',building:16,thick:6,crash:'chop'},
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
 const street=[],loose=[],buildings=[]
 for(const [id,k] of Object.entries(list)){
  k.id=id
  if(!materials[k.material])throw Error(id+' is made of nothing known')
  for(const [n,by] of [[k.street,street],[k.loose,loose],[k.building,buildings]])if(n){if(by[n])throw Error(id+' has the number of '+by[n].id);by[n]=k}
 }
 return {materials,tools,ground,list,street,loose,buildings}
})()
