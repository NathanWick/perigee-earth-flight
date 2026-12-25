// Two permanent Earth destinations. The building plan, path names, animal
// clock, map pins and individual gate addresses all use this metre grid.
globalThis.civic=(()=>{
 const paw='M10 18q6-10 12 0c8 9 0 12-6 9-6 3-14 0-6-9ZM5 10a2 3 0 1 0 .1 0M12 4a2 3 0 1 0 .1 0M20 4a2 3 0 1 0 .1 0M27 10a2 3 0 1 0 .1 0'
 const cityIcon='M2 28h28M5 28V13h7v15m0-16V5h10v23m0-12h6v12M16 10h2m-2 5h2m-2 5h2'
 const zones=['Welcome gardens','Blue Lagoon','Great Plains','Sun Dunes','Forest Trail','Ice Ridge','Canopy Walk','Butterfly Grove','Marsh Trail']
 const accents=[0x247d71,0x138ca2,0xc7782e,0xe55c3e,0x358565,0x4376b4,0xa35066,0x9b62ac,0x55943a]
 const wet=t=>lifeProfiles[t].habitatType==='aquatic'
 function zone(t){
  const {home,area}=lifeProfiles[t]
  if(wet(t))return 1
  if([17,18,73,74,75,76,78,124,125].includes(t))return 8
  if([10,21,22,126,127,128,129,130,131,132].includes(t))return 6
  if(t===11||t===23||t>=79&&t<=99)return 7
  if(home==='ice'||area===4||t===26)return 5
  if(area===7||t>=59&&t<=72)return 3
  return area===3||area===5||[7,13,14,15,16,116,117,119,120,121].includes(t)?2:4
 }
 // Preserve the original 137 gates. New exhibits take spare plazas
 // without moving any resident or changing existing addresses.
 const plaza=[24,35,132,65,66,77,78]
 const enabled=t=>globalThis.worldContent?.speciesEnabled?.(t)??true
 const section=t=>zone(t)===1?9:zone(t)
 const order=species.slice(0,137).map((_,t)=>t).sort((a,b)=>section(a)-section(b)||a-b)
 const extras=species.slice(order.length).map((_,i)=>order.length+i)
 const plots=[],byType=[],sites=[]
 const lots=[[{x:576,y:-516,z:58},{x:1100,y:0,z:85}],[{x:0,y:-550,z:17},{x:-1050,y:0,z:85}]]
 let soloLots=0,activeLots,soloCity=0,soloFarm=0,activeFarm,soloTowns=0,activeTowns,soloHollow=0,activeHollow
 function locate(mask,n=0){
  activeLots=mask+4*n
  metro.place(n)
  for(let k=0;k<2;k++)sites[k]=lots[k][(mask>>k)&1]
  layout()
 }
 let mesh,layouts
 const destroyed=p=>p.structure&&mesh?.groundsDestroyed(p.structure)
 function layout(){
  const [park,town]=sites
  let n=0
  for(let i=0;i<144;i++){
   const col=i%12,row=Math.floor(i/12),type=plaza.includes(i)?(extras[plaza.indexOf(i)]??-1):order[n++]
   const x=park.x+(col-5.5)*26,y=park.y+(row-5.5)*26
   const plot={x,y,type,i,zone:type<0?0:zone(type),code:String.fromCharCode(65+row)+(col+1)}
   plots[i]=plot
   if(type<0)continue
   const p=lifeProfiles[type],kit=animalPen.needs(p).map(([key])=>animalPen.preferred(p,key))
   const swim=wet(type),fly=plot.zone===6||p.fly==='free'
   const scale=Math.max(.65,Math.min(swim?1.55:2.1,p.scale))
   Object.assign(plot,{swim,fly,kit,scale,fittings:swim?[kit[0],'bask']:kit,animal:{breed:50021+type*7,type,scale,id:0,resident:true,publicPen:true,color:0,name:species[type]}})
   byType[type]=plot
  }
  layouts=[
   {id:'wildpark',name:'Wildhaven Zoo',place:'Habitats & gardens',icon:paw,x:park.x,y:park.y-165,tilt:-.16},
   {id:'city',name:'Juniper City',place:'2.4 km of streets & towers',icon:cityIcon,x:metro.square[0],y:metro.square[1]-34,tilt:.02},
   {id:'pineZoo',name:'Pinecrest Zoo',place:'56 habitats',icon:paw,x:280.5,y:-76},
   {id:'oldTown',name:'Pinecrest Village',place:'Home & shops',icon:cityIcon,x:0,y:0}
  ].map(a=>({...a,landmark:true}))
 }
 locate(0)
 // Keep the landscape under a previous solo build unchanged. Select a
 // fallback lot just once, before replay, and export it with that world.
 function chooseLots(log){
  const vault=globalThis.worldVault
  if(!vault)return 0
  const key='perigee.civicLots'
  let saved=vault.getItem(key)
  if(saved==null){
   const occupied=(a,b)=>log.some(([,x,y,z,m])=>{
    if(m===234&&z[0]===4){x=z[5]/1000;y=z[6]/1000}
    else if(m>=50&&m!==53&&m!==57)return false
    const margin=m>=44&&m<=48?Math.abs(z):24
    return Math.max(Math.abs(a-x),Math.abs(b-y))<236+margin
   })
   saved=String(+occupied(lots[0][0].x,lots[0][0].y)+2*occupied(lots[1][0].x,lots[1][0].y))
   vault.setItem(key,saved)
  }
  return Number(saved)&3
 }
 // The full-size city is newer than many worlds. If somebody built where
 // it stands, theirs goes to the emptier second site.
 function chooseCity(log){
  const vault=globalThis.worldVault
  if(!vault)return 0
  const key='perigee.cityLot'
  let saved=vault.getItem(key)
  if(saved==null)vault.setItem(key,saved=String(+(metro.occupied(log,0)>metro.occupied(log,1))))
  return +(saved==='1')
 }
 // A room copies its host's builds, so its key records the host's farms and
 // city site. The digit is 8 to b in keys that predate both, and f in those
 // that only know about farms. Rooms that began with the towns use 0 to 3.
 // Digit 12 says which land the room has, and 5, 6, 7, d, e and f also say
 // that it began with Tamarack Hollow.
 const hollow={4:'5',8:'6',9:'7',a:'d',b:'e',c:'f'}
 const invite=key=>key.slice(0,12)+(soloHollow===0?hollow[key[12]]||key[12]:key[12])+key.slice(13,16)+(soloTowns===0?'0123':'c7de')[+(soloFarm===0)+2*soloCity]+key.slice(17)
 // Other rooms are older than the city. It stands aside if anything had been
 // built on its first site before it arrived. The server says which edits are
 // that old, so every visitor counts the same ones.
 let room='',roomCity=0,early=[0,0]
 // The public world has a key of its own, older than all of this.
 const open=key=>key===(typeof sharedRoom==='string'?sharedRoom:'6e6d63776f72a0000000000000000001')
 const settled=key=>!open(key)&&'c7de0123'.includes(key[16])
 // The towns do the same there, with the edits made before they arrived.
 let taken=new Set(),takenHollow=new Set()
 function heed(key,edits,prior,before){
  if(!mesh||settled(key))return false
  const hills=open(key)&&before?.length?globalThis.tamarack?.crowded(before).filter(i=>!takenHollow.has(i))||[]:[]
  for(const i of hills)takenHollow.add(i)
  const towns=open(key)&&prior?.length?globalThis.townland?.crowded(prior).filter(i=>!taken.has(i)):[]
  for(const i of towns||[])taken.add(i)
  if(!edits?.length)return !!(towns?.length||hills.length)
  early=early.map((n,i)=>n+metro.occupied(edits,i))
  const n=+(early[0]>early[1]),moved=n!==roomCity
  roomCity=n
  return moved||!!(towns?.length||hills.length)
 }
 // Room visitors must see the same streets independent of solo save history.
 function sync(shared){
  if(room!==(shared||'')){
   room=shared||'';early=[0,0];taken=new Set();takenHollow=new Set();roomCity=+(!!shared&&'de23'.includes(room[16]))
  }
  const mask=shared?0:soloLots,n=shared?roomCity:soloCity
  const farm=shared?globalThis.farmland?.inRoom(String(shared)):soloFarm
  const corners=shared?globalThis.townland?.inRoom(String(shared),taken):soloTowns
  const hills=shared?globalThis.tamarack?.inRoom(String(shared),takenHollow):soloHollow
  if(!mesh||activeLots===mask+4*n&&activeFarm===farm&&activeTowns===corners&&activeHollow===hills)return false
  activeFarm=farm;activeTowns=corners;activeHollow=hills
  locate(mask,n);build(mesh)
  return true
 }
 const wood=0x864c32,honey=0xcb8549,trim=0xffda8d,cream=0xffedc3,ink=0x26394a,teal=0x146777
 const signs=[-1,1]
 const recipes=new Map()
 // The dragon stands in the clear middle of Clock Square and faces the
 // people arriving from the south.
 let dragon
 function perch(m){
  dragon=undefined
  if(!m.groundsDragon)return
  const [x,y]=metro.square,z=metro.grade,at=y+10
  const site=m.groundsDistrict(x,y,z,50,60,1,0xa8947a)
  const structure=m.groundsGroup?.()
  if(!m.groundsDragon(site,x,at,z,-Math.PI/2))throw Error('No room for the dragon')
  m.groundsEndGroup?.()
  dragon={x,y:at,z,structure}
 }

 function build(m){
  const [park,town]=sites
  m.clearGroundsTrees()
  const buffer=m.groundsStart(park.x,park.y,park.z,town.x,town.y,town.z)
  new Uint8Array(m.memory.buffer,buffer,144).set(plots.map(p=>p.zone))
  let site=0,x=0,y=0,z=park.z
  function member(a,b,w,t,side,color,style){
   if(!m.groundsMember(site,x+a[0],y+a[1],z+a[2],x+b[0],y+b[1],z+b[2],w,t,...side,color,style))throw Error('Invalid landmark section')
  }
  const box=(x,y,z,w,d,h,color,style=0)=>member([x,y,z-h/2],[x,y,z+h/2],w/2,d/2,[1,0,0],color,style)
  const pole=(x,y,z,h,r,color,style=1)=>member([x,y,z],[x,y,z+h],r,0,[0,0,0],color,style)
  const beam=(a,b,r,color,style=1)=>member(a,b,r,0,[0,0,0],color,style)
  const leaf=(x,y,z,w,d,h,color)=>box(x,y,z,w,d,h,color,3)
  function furnish(key,u,v,k=1,color=honey,base=0){
   for(const p of recipes.get(key).parts){
    const at=j=>[u+k*p[j],v+k*p[j+1],base+k*p[j+2]]
    member(at(0),at(3),k*p[6],k*(p[12]||0),p[12]?p.slice(9,12):[0,0,0],color,2)
   }
  }
  function tree(u,v,k,species=12){
   if(!m.groundsTree(x+u,y+v,6.8*k,species))throw Error('Invalid zoo planting')
  }
  function lamp(u,v,k=1){
   pole(u,v,0,3.05*k,.09*k,ink)
   box(u,v,3.2*k,.47*k,.47*k,.72*k,0xffd164,1)
   box(u,v,3.6*k,.71*k,.71*k,.13*k,ink,1)
  }
  function gate(y){
   for(const s of signs){
    box(s*5,y,3,1.08,1.14,6,wood)
    box(s*5,y,1,1.55,1.55,2,0x95533a)
    box(s*5,y,5.54,1.64,1.75,.45,trim)
    beam([s*5,y,3.1],[s*3,y,5.45],.23,honey)
    tree(8*s,y+1,1.6)
    lamp(3.8*s,y-1)
   }
   box(0,y,6.42,12.5,1,2.55,teal)
   box(0,y,7.83,13.3,1.7,.32,trim)
   for(const u of [-.12,2.42])for(let i=0;i<10;i++){
    const at=j=>[u+Math.cos(j*Math.PI/5)*.87,y-.62,6.42+Math.sin(j*Math.PI/5)*.85]
    beam(at(i),at(i+1),.15,cream)
   }
   for(const s of signs)box(-2.61,y-.64,6.42+s*.8,1.87,.2,.27,cream,1)
   beam([-3.45,y-.64,5.65],[-1.83,y-.64,7.2],.16,cream)
  }
  for(const p of plots){
   x=p.x;y=p.y
   p.structure=m.groundsGroup?.()
   const {zone:g,type:t,kit}=p,color=accents[g]
   if(!g){
    tree(-7,4,1.65);tree(7,4,1.15)
    furnish('gallerySeat',1,4,1.3)
    furnish('stall',-2,-3,1,wood)
    lamp(7,-7)
    m.groundsEndGroup?.()
    continue
   }
   const tall=g===6,small=g===7,rail=tall?4.8:small?1.14:1.64
   for(const s of signs){
    for(let i=-10;i<=10;i+=5){
     if(i||s>0)pole(i,s*10,0,rail,.165,wood)
     if(Math.abs(i)<10)pole(s*10,i,0,rail,.165,wood)
     if(i%10===0)box(i,s*10,rail,.48,.48,.24,color,1)
    }
    for(const h of [.3,small?.68:.88]){
     box(s*10,0,h,.15,20,.13,honey,1)
     box(0,s*10,h,20,.15,.13,honey,1)
    }
    if(tall){
     box(s*10,0,rail,.21,20,.22,color,1);box(0,s*10,rail,20,.21,.22,color,1)
     for(let j=1;j<5;j++)box(s*j*2,0,rail,.08,20,.1,trim,2)
    }
   }
   // Species plaque to the left of the main viewing point.
   box(-5,-10.2,1.38,2.25,.21,.94,color,1)
   for(const u of [-.41,0,.41])box(-5+u,-10.34,1.38,.2,.09,.24,cream,2)
   if(p.swim){
    furnish(kit[0],-5,8,.85);furnish('bask',4.8,8.6,1.28,wood)
    const habitat=lifeProfiles[t].home,ice=t===48||t===50||t===55
    for(const s of signs){
     leaf(7*s,6,.66,3.3,3,2.4,ice?0xf2ffff:0x7c9297)
     if(ice)leaf(8*s,8,1.55,3.7,3.1,4.4,0xc5e7fd)
     else tree(8*s,8,1.2)
     if(habitat==='reef'){
      const coral=s>0?0xec6856:0xee9e5f
      for(let j=-2;j<=2;j++){
       const u=7*s+.34*j,v=2+s
       beam([7*s,v,-.6],[u,v,1.44-.3*Math.abs(j)],.097,coral,2)
       leaf(u,v,1.44-.3*Math.abs(j),.31,.29,.35,0xffbd8e)
      }
     }else if(!ice&&(habitat==='reed'||habitat==='shoal')){
      for(let j=0;j<6;j++)pole(7.7*s,1+j*.3,-.5,1.5+Math.sin(t+j)*.56,.084,0x739b35,2)
     }else leaf(7.6*s,1,0,2.9,3,.85,ice?0xd9f8ff:0x657984)
    }
   }else{
    // The front feeding & drinking stations face the open loop. The
    // rear corners have larger furnishings and shelter for this species.
    furnish(kit[0],-6,-4,1.24);furnish(kit[1],6,-4,1.23,wood)
    furnish(kit[2],-5,5,1.46,wood);furnish(kit[3],5,4.8,1.34)
    if(kit[0]==='browse'||kit[0]==='nectar')for(const s of signs)
     leaf(-6+s*.8,-4,kit[0]==='browse'?2.8+s*.68:1.45+s*.2,.9,.8,.65,kit[0]==='browse'?0x74ba49:0xee6c61)
    if(g===3||g===5){
     for(const s of signs)leaf(7*s,7,1,4.3,3.9,3.9,g===5?0xe0f3ff:0xbe744a)
     if(g===3)for(const a of [0,.45,-.45])pole(8+a,2,0,a?1.54:2.7,.18,0x43895d)
    }else{
     tree(-7.9,7.7,1.13+t%5*.14,g===8?13:12);tree(7.6,7.5,.85+t%4*.29,g===8?13:10)
     if(g===4||g===6)tree(-8,0,1.4,g===4?0:15)
     if(g===7||g===8)for(let i=0;i<6;i++){
      const u=i*1.36-3.4
      leaf(u,8,.52,1.85,1.7,1.2,0x528f49)
      leaf(u,8,1.21,.72,.66,.61,i%2?0xf76f94:0xffc444)
     }
    }
   }
   if(p.i%2===0)lamp(10.7,-10.7)
   m.groundsEndGroup?.()
  }
  layouts[0].structure=m.groundsGroup?.()
  x=park.x;y=park.y;gate(-151)
  m.groundsEndGroup?.()
  // The first small town stood here. Its level ground remains, since
  // people may have built beside it, and is now a tree-lined green.
  for(let i=0;i<40;i++){
   const a=i*2.39996,r=46+7*Math.sqrt(i)*2.4
   if(r<152&&!m.groundsTree(town.x+r*Math.cos(a),town.y+r*Math.sin(a),7+i%5*1.3,i%3?12:15))throw Error('Invalid town green')
  }
  metro.open(m)
  globalThis.marketPlace?.install(m,globalThis.worldContent?.base==='trip')
  perch(m)
  globalThis.farmland?.build(m,activeFarm)
  globalThis.townland?.build(m,activeTowns)
  globalThis.tamarack?.build(m,activeHollow)
  globalThis.wayside?.build(m,room)
  m.groundsFinish()
 }
 function install(m,log){
  if(!m.groundsStart||mesh===m)return
  soloLots=chooseLots(log);soloCity=chooseCity(log);locate(soloLots,soloCity)
  soloFarm=activeFarm=globalThis.farmland?.choose(log)
  soloTowns=activeTowns=globalThis.townland?.choose(log)
  soloHollow=activeHollow=globalThis.tamarack?.choose(log)
  const geo=createJoinery()
  geo.recipes.forEach(([key,name],i)=>recipes.set(key,{name,parts:geo.pattern(i+1,3,.18,0)}))
  build(m);mesh=m
 }
 // Residents are exhibit animals like Pinecrest's, never pet slots or
 // wild spawn records. Only evaluate the cells around the visitor.
 function populate(x,y,time,push,range=76){
  globalThis.farmland?.populate(x,y,time,push,range)
  globalThis.townland?.populate(x,y,time,push,range)
  const park=sites[0]
  if(!mesh||Math.abs(x-park.x)>range+160||Math.abs(y-park.y)>range+160)return
  const u=Math.floor((x-park.x)/26)+6,v=Math.floor((y-park.y)/26)+6
  const cells=Math.ceil(range/26)
  for(let j=Math.max(0,v-cells);j<=Math.min(11,v+cells);j++)for(let i=Math.max(0,u-cells);i<=Math.min(11,u+cells);i++){
   const p=plots[j*12+i],r=p.animal
   if(!r||!enabled(r.type)||(p.x-x)**2+(p.y-y)**2>range**2||destroyed(p))continue
   // One on foot decides for itself: a meal at the left rack, a drink at the
   // right one, a nap by the shelter, or a look at the visitors.
   if(!p.fly&&!p.swim){
    p.ground??={x:p.x,y:p.y,pace:1,romp:1.7,inward:1,spots:{eat:[[-4.5,-3.5,-2.8]],drink:[[4.5,-3.5,-.35]],
     look:[[-1.6,-4.4,-Math.PI/2],[1.6,-4.4,-Math.PI/2],[0,-4.4,-1.2]],rest:[[-1.4,.7,-.9],[1.4,.7,-2.2],[0,1.2,-Math.PI/2]],play:[[0,-3,0]]}}
    decide.penned(r,p.i*37+j*101+i,time,p.ground);r.z=mesh.terrainLevel(r.x,r.y);push(r,-3);continue
   }
   const a=time*(p.fly?.47:p.swim?.32:.25)+p.i*2.39
   const t=p.swim?a:a+.48*Math.sin(2*a),dx=p.swim?3.42:4.7,dy=p.swim?2.78:3.4
   // Slow down alongside either station, then turn toward its rack.
   const bend=p.swim?0:2.35
   r.x=p.x+dx*Math.sin(t);r.y=p.y+dy*Math.cos(t)-(p.swim?.55:1.22)-bend*Math.sin(t)**2
   r.a=Math.atan2(-(dy+2*bend*Math.cos(t))*Math.sin(t),dx*Math.cos(t))
   r.motion=p.swim?1:.54+.46*Math.cos(2*a)
   r.phase=t*(p.fly?2:6);r.glance=.14*Math.sin(t*3)
   r.graze=p.swim||p.fly?0:Math.max(0,1-3*r.motion)
   if(r.graze){
    const facing=Math.atan2(p.y-4-r.y,p.x+(r.x>p.x?6:-6)-r.x)-r.a
    r.a+=Math.atan2(Math.sin(facing),Math.cos(facing))*r.graze
   }
   r.sipping=r.x>p.x&&r.graze>.31
   r.z=mesh.terrainLevel(r.x,r.y)
   push(r,-3)
  }
 }
 function nearby(x,y){
  const park=sites[0]
  const row=Math.floor((y-park.y+13)/26)+6
  if(row<0||row>=12)return
  const lane=Math.floor((x-park.x)/26)+6
  if(lane<0||lane>=12)return
  // Each front rail looks south. On a shared path indicate the pen ahead.
  const p=plots[12*row+lane]
  if(p.type>=0&&enabled(p.type)&&Math.abs(p.x-x)<12.6&&y>=p.y-15&&y<=p.y+5&&!destroyed(p))return p
 }
 function entrance(x,y){
  const gate=layouts[0]
  return Math.abs(x-gate.x)<9&&y>=gate.y-4&&y<=gate.y+17&&!destroyed(gate)
 }
 function trading(x,y){
  return metro.trading(x,y)
 }
 function name(x,y,z){
  const market=globalThis.marketPlace?.name(x,y)||globalThis.farmland?.name(x,y)||globalThis.townland?.name(x,y)||globalThis.tamarack?.name(x,y)||globalThis.wayside?.name(x,y)||globalThis.scenes?.name(x,y)
  if(market)return market
  if(Math.max(Math.abs(x-sites[0].x),Math.abs(y-sites[0].y))<173){
   const p=nearby(x,y)
   return 'Wildhaven'+(p?' · '+zones[p.zone]+' '+p.code:' Zoo')
  }
  const here=metro.name(x,y,z??(typeof s==='undefined'?metro.grade:s.feet))
  if(here)return here
  if(Math.max(Math.abs(x-sites[1].x),Math.abs(y-sites[1].y))<164)return 'Old Juniper Green'
 }
 function visit(place){
  if(typeof place==='string'){
   const id=place
   place=all().find(p=>p.id===id)
   if(!place&&id==='farms'&&mesh)return notify('This world has builds where the farms would be')
   if(!place&&id==='corners'&&mesh)return notify('This world has no room for the little towns')
  }
  if(!place||!mesh)return
  if(place.type>=0&&destroyed(place))return notify('This habitat was destroyed')
  if(s.homing||s.trip||s.riding||s.rover||s.climb||fieldcraft.placing||fieldcraft.joining||fieldcraft.seated)return notify('Finish your current activity before travelling')
  if(place.id==='pineZoo')return park.travel()
  if(place.id==='oldTown')return visitReserve(0)
  const q=home(),gate=place.type>=0
  // Step back far enough to see the whole dragon, not just its feet.
  const facing=place.id==='city'&&dragon&&!destroyed(dragon)&&dragon.y<place.y+30
  const x=place.x,y=place.y-(gate?12.65:facing?16:0)
  setGeo(q,HOME_LAT+y/R,HOME_LON+x/(R*Math.cos(HOME_LAT)),place.yaw||0,0)
  q.tilt=gate?(place.swim?.28:.106):place.tilt
  arriveEarth(q,gate?place.code+' · '+species[place.type]+' · '+zones[place.zone]:place.name)
 }
 function directory(){
  if(globalThis.panelDial)return panelDial.animals()
  search()
 }
 function search(){
  const p=nearby(...alpine.local(s))
  const card=$('wildHere')
  card.hidden=!p
  if(p){
   const kit=p.fittings.map(k=>recipes.get(k).name)
   card.replaceChildren(portrait(p),lineElement('strong',species[p.type]+' · '+p.code),
    lineElement('span',lifeProfiles[p.type].habitat),lineElement('small',kit.join(' · ')))
  }
  openPanel('reserves',true)
  $('wildGuideList').open=true
  $('wildSearch').value=''
  refresh()
  $('wildSearch').focus()
 }
 function portrait(p){
  const icon=document.createElement('i')
  icon.className='portrait'
  icon.style.backgroundPosition=(p.type%12)*100/11+'% '+Math.floor(p.type/12)*100/11+'%'
  return icon
 }
 function refresh(){
  const search=$('wildSearch').value.trim().toLowerCase()
  const list=byType.filter(p=>enabled(p.type)&&!destroyed(p)&&[species[p.type],zones[p.zone],p.code,...p.fittings.map(k=>recipes.get(k).name)].join(' ').toLowerCase().includes(search))
  $('wildCount').textContent=list.length+(list.length===1?' pen':' pens')
  $('wildList').replaceChildren(...list.map(p=>{
   const b=document.createElement('button'),icon=portrait(p)
   b.dataset.animal=p.type
   const info=lineElement('span',species[p.type])
   info.append(lineElement('small',p.code+' · '+zones[p.zone]))
   b.title=p.fittings.map(k=>recipes.get(k).name).join(' · ')
   b.append(icon,info)
   b.onclick=()=>visit(p)
   return b
  }))
  if(!list.length)$('wildList').append(lineElement('p','No matches. Try deer, lagoon or nest.'))
 }
 function bind(){
  $('goPark').onclick=()=>visit('wildpark')
  $('goCity').onclick=()=>visit('city')
  if($('goFarms'))$('goFarms').onclick=()=>visit('farms')
  if($('goTowns'))$('goTowns').onclick=()=>visit('corners')
  if($('goBikini'))$('goBikini').onclick=()=>visit('bikini')
  $('wildSearch').oninput=refresh
  $('wildGuideList').ontoggle=()=>{if($('wildGuideList').open&&mesh)refresh();else $('wildHere').hidden=true}
 }
 // A slow way round the whole zoo. Every pen lies beside one of the six long
 // paths, and each turn is made on the open ground outside the fences.
 function tour(){
  const {x,y}=sites[0],list=[[0,-165],[-150,-165],[-162,-162],[-170,-153]]
  for(let k=0;k<6;k++){
   const v=-130+52*k,a=k%2?1:-1
   list.push([a*170,v-10],[a*168,v-4],[a*161,v],[-a*161,v],[-a*168,v+4],[-a*170,v+10])
  }
  // Out of the last lane and straight back to the gate.
  list.splice(-2,2,[-168,126],[-170,120],[-170,-153],[-162,-162],[-150,-165],[0,-165])
  return list.map(([u,v])=>({x:x+u,y:y+v}))
 }
 // The pens on both sides of someone passing with this heading.
 function sights(x,y,heading){
  const seen={}
  for(const p of plots){
   const u=p.x-x,v=p.y-y,f=u*Math.sin(heading)+v*Math.cos(heading),r=u*Math.cos(heading)-v*Math.sin(heading)
   if(p.type<0||Math.abs(f)>13||Math.abs(r)>24||Math.abs(r)<8||!enabled(p.type)||destroyed(p))continue
   seen[r<0?'left':'right']=species[p.type]
  }
  return seen
 }
 const all=()=>[...layouts,...globalThis.farmland?.places||[],...globalThis.townland?.places||[],...globalThis.tamarack?.places||[],...globalThis.wayside?.places||[],...globalThis.crossroads?.places||[],...globalThis.scenes?.places||[]]
 // For things.js. The dragon is ridden like any other animal. While somebody
 // is on it, here or in a friend's game, or it is on its way home, its place
 // in the square is empty.
 const dragonId=0xd2a60001,dragonSize=10
 const dragonHosts=()=>dragon&&mesh?.dragonHere?.()?[{name:'City dragon',x:dragon.x,y:dragon.y,z:dragon.z,h:14,r:8,reach:42}]:[]
 const dragonOut=out=>mesh?.dragonOut?.(out?1:0)
 const dragonBeast=()=>({id:dragonId,type:139,scale:dragonSize,name:'City dragon',color:0,home:{x:dragon.x,y:dragon.y,z:dragon.z,a:-Math.PI/2,out:dragonOut}})
 return {dragonHosts,dragonBeast,dragonOut,dragonId,get places(){return all()},get city(){return metro},get dragon(){return dragon},action:(q,x,y)=>metro.action(q,x,y),
  use:(q,x,y)=>metro.use(q,x,y),step:(q,dt)=>metro.step(q,dt),plots,byType,install,sync,heed,invite,populate,visit,tour,sights,nearby,entrance,name,directory,search,zones,get mapped(){return !!mesh},standing:p=>enabled(p.type)&&!destroyed(p),bind,trading}
})()
civic.bind()
