// Two permanent Earth destinations. The building plan, path names, animal
// clock, map pins and individual gate addresses all use this metre grid.
globalThis.civic=(()=>{
 const paw='M10 18q6-10 12 0c8 9 0 12-6 9-6 3-14 0-6-9ZM5 10a2 3 0 1 0 .1 0M12 4a2 3 0 1 0 .1 0M20 4a2 3 0 1 0 .1 0M27 10a2 3 0 1 0 .1 0'
 const cityIcon='M2 28h28M5 28V13h7v15m0-16V5h10v23m0-12h6v12M16 10h2m-2 5h2m-2 5h2'
 const zones=['Welcome gardens','Blue Lagoon','Great Plains','Sun Dunes','Forest Trail','Ice Ridge','Canopy Walk','Butterfly Grove','Marsh Trail']
 const accents=[0x247d71,0x138ca2,0xc7782e,0xe55c3e,0x358565,0x4376b4,0xa35066,0x9b62ac,0x55943a]
 const wet=t=>t===12||t===24||t>=27&&t<=58||t===77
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
 const plaza=new Set([24,35,65,66,77,78,132])
 const section=t=>zone(t)===1?9:zone(t)
 const order=species.map((_,t)=>t).sort((a,b)=>section(a)-section(b)||a-b)
 const plots=[],byType=[],sites=[]
 const lots=[[{x:576,y:-516,z:58},{x:1100,y:0,z:85}],[{x:0,y:-550,z:17},{x:-1050,y:0,z:85}]]
 let soloLots=0,activeLots
 function locate(mask){
  activeLots=mask
  for(let k=0;k<2;k++)sites[k]=lots[k][(mask>>k)&1]
  layout()
 }
 let mesh,layouts
 function layout(){
  const [park,town]=sites
  let n=0
  for(let i=0;i<144;i++){
   const col=i%12,row=Math.floor(i/12),type=plaza.has(i)?-1:order[n++]
   const x=park.x+(col-5.5)*26,y=park.y+(row-5.5)*26
   const plot={x,y,type,i,zone:type<0?0:zone(type),code:String.fromCharCode(65+row)+(col+1)}
   plots[i]=plot
   if(type<0)continue
   const p=lifeProfiles[type],kit=animalPen.needs(p).map(([key])=>animalPen.preferred(p,key))
   const swim=wet(type),fly=plot.zone===6||type===11||type===23||type>=79&&type<=86
   const scale=Math.max(.65,Math.min(swim?1.55:2.1,p.scale))
   Object.assign(plot,{swim,fly,kit,scale,fittings:swim?[kit[0],'bask']:kit,animal:{type,scale,id:0,resident:true,publicPen:true,color:0,name:species[type]}})
   byType[type]=plot
  }
  layouts=[
   {id:'wildpark',name:'Wildhaven Zoo',place:order.length+' species',icon:paw,x:park.x,y:park.y-165,tilt:-.16},
   {id:'city',name:'Juniper City',place:'Clocktower & market',icon:cityIcon,x:town.x,y:town.y-30,tilt:-.19},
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
 // Room visitors must see the same streets independent of solo save history.
 function sync(shared){
  const mask=shared?0:soloLots
  if(!mesh||activeLots===mask)return false
  locate(mask);build(mesh)
  return true
 }
 const wood=0x864c32,honey=0xcb8549,trim=0xffda8d,cream=0xffedc3,ink=0x26394a,teal=0x146777
 const signs=[-1,1]
 const recipes=new Map()
 function build(m){
  const [park,town]=sites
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
  function tree(u,v,k,color=0x379163){
   pole(u,v,0,3.75*k,.19*k,wood)
   leaf(u,v,4.22*k,4.6*k,4.1*k,4.4*k,color)
   leaf(u+.91*k,v-.4*k,4.92*k,3*k,3.1*k,3.4*k,0x7bb754)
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
   const {zone:g,type:t,kit}=p,color=accents[g]
   if(!g){
    tree(-7,4,1.65);tree(7,4,1.15)
    furnish('gallerySeat',1,4,1.3)
    furnish('stall',-2,-3,1,wood)
    lamp(7,-7)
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
     tree(-7.9,7.7,1.13+t%5*.14);tree(7.6,7.5,.85+t%4*.29)
     if(g===4||g===6)tree(-8,0,1.4,0x136c59)
     if(g===7||g===8)for(let i=0;i<6;i++){
      const u=i*1.36-3.4
      leaf(u,8,.52,1.85,1.7,1.2,0x528f49)
      leaf(u,8,1.21,.72,.66,.61,i%2?0xf76f94:0xffc444)
     }
    }
   }
   if(p.i%2===0)lamp(10.7,-10.7)
  }
  x=park.x;y=park.y;gate(-151)
  // The city grid has broad streets, a pedestrian clock square, corner
  // parks and a market. The arcades have actual walkable ground floors.
  site=1;z=town.z
  const colors=[0x984633,0x28736e,0xdd8444,0x505881,0x287099,0xa84644]
  const walls=[0xe4bd89,0xecddbd,0xb96a48,0x99b3b6,0xe5ad86]
  function pavilion(u,v,w,d,roof){
   for(const a of signs)for(const b of signs)box(u+a*(w/2-.3),v+b*(d/2-.3),1.9,.42,.42,3.8,wood)
   box(u,v,3.67,w+.85,d+.74,.42,cream)
   for(let j=0;j<4;j++)box(u,v,4.01+j*.43,w+1-j*w*.19,d+1-j*d*.19,.49,roof)
   furnish('stall',u,v,.94)
  }
  function tower(w,d,floors,color,roof){
   const top=4+floors*3.35
   box(0,0,2,w-4,d-4,4,color,5)
   for(const u of signs)for(const v of signs)box(u*(w/2-.6),v*(d/2-.6),2,.68,.68,4,cream)
   box(0,0,4.1,w+1,d+1,.46,roof,5)
   box(0,0,(4+top)/2,w,d,top-4,color,5)
   box(0,0,top,w+.85,d+.85,.57,cream,5)
   box(0,0,top+.54,w+.37,d+.37,.72,roof,5)
   if(floors>7){
    box(0,0,top+2.5,w*.74,d*.72,4.1,0x397480,5)
    box(0,0,top+4.6,w*.8,d*.8,.54,trim,5)
    pole(0,0,top+4.8,7,.19,ink,5)
   }else{
    for(let i=0;i<4;i++)box(0,0,top+1+i*.74,w+1-i*w*.21,d+1-i*d*.21,.82,roof,5)
   }
   const glass=floors>7?0x266080:0x304753
   for(const s of signs){
    for(let f=0;f<floors;f++){
     const hz=5.86+3.35*f
     box(0,s*d/2,hz,w-1.3,.18,2,glass,4)
     box(s*w/2,0,hz,.18,d-1.3,2,glass,4)
    }
    for(let i=-2;i<=2;i++){
     box(i*w/5,s*(d/2+.11),(4+top)/2,.37,.24,top-4,cream,4)
     box(s*(w/2+.11),i*d/5,(4+top)/2,.24,.37,top-4,cream,4)
    }
    box(0,s*(d/2-2),1.55,w-6,.15,2.64,glass,4)
    box(s*(w/2-2),0,1.55,.15,d-6,2.64,glass,4)
    for(let i=-3;i<=3;i++)box(i*1.55,s*(d/2-.45),3.12,1.55,3.35,.38,i%2?cream:roof,1)
   }
  }
  for(let j=-4;j<4;j++)for(let i=-4;i<4;i++){
   x=town.x+38*(i+.5);y=town.y+38*(j+.5)
   const n=i+4+(j+4)*8,k=(n*13+Math.floor(n/3)*11)%47
   if(Math.abs(i+.5)+Math.abs(j+.5)===1)continue
   if(n%9===2){
    for(const a of signs)for(const b of signs)tree(7*a,7*b,1.52+(a+b)*.16)
    furnish('pergola',0,0,1.45,teal);furnish('gallerySeat',0,-7)
   }else if(n%11===0){
    for(const a of signs)for(const b of signs)pavilion(6*a,6*b,8,7,colors[(k+a+b+6)%6])
   }else{
    const high=j>=0&&Math.abs(i+.5)<3
    tower(17+k%6,17+k%4,high?8+k%9:2+k%5,walls[k%5],colors[k%6])
   }
   tree(12,12,1.11+k%3*.22);lamp(-12,-12,1.25)
   for(const s of signs)for(let l=-1;l<=1;l++){
    box(s*19,l*9,.024,.18,4,.04,trim,4)
    box(l*9,s*19,.024,4,.18,.04,trim,4)
   }
  }
  x=town.x;y=town.y
  for(const s of signs){
   for(const side of signs){
    tree(s*24,side*21,1.65);lamp(12*s,side*24,1.35)
    pavilion(s*18,side*12,9,7,side===s?teal:0xc44638)
    furnish('gallerySeat',s*19,side*24,1.34)
   }
   for(const v of [-13,0,13])lamp(s*8,v,1.16)
  }
  // A four-sided clock and copper lantern form the city's orientation point.
  y+=5
  box(0,0,.52,12,12,1.04,ink)
  box(0,0,7.5,8,8,15,0xbb5d3e,5)
  for(const j of [1,5,12,15,21])box(0,0,j,9.5,9.5,.47,cream,5)
  for(const u of signs)for(const v of signs)box(4*u,4*v,8,.76,.76,15.2,trim)
  box(0,0,18,8,8,5.8,teal,5)
  for(const s of signs)for(const axis of [0,1]){
   const at=(a,b,d)=>axis?[s*d,a,18+b]:[a,s*d,18+b]
   beam(at(0,0,4),at(0,0,4.16),2.31,cream,0)
   for(const [a,b] of [[0,1.74],[1.28,-.43]])beam(at(0,0,4.25),at(a,b,4.25),.13,ink)
   for(let l=0;l<12;l++)box(...at(1.96*Math.cos(l*Math.PI/6),1.96*Math.sin(l*Math.PI/6),4.26),.19,.19,.19,wood,4)
  }
  for(let j=0;j<8;j++)box(0,0,21.64+j*.78,10-j*1.16,10-j*1.16,.91,teal,5)
  pole(0,0,27,5,.24,trim,5);box(1.56,0,30.8,3.2,.19,1.78,0xec5537,5)
  m.groundsFinish()
 }
 function install(m,log){
  if(!m.groundsStart||mesh===m)return
  soloLots=chooseLots(log);locate(soloLots)
  const geo=createJoinery()
  geo.recipes.forEach(([key,name],i)=>recipes.set(key,{name,parts:geo.pattern(i+1,3,.18,0)}))
  build(m);mesh=m
 }
 // Residents are exhibit animals like Pinecrest's, never pet slots or
 // wild spawn records. Only evaluate the cells around the visitor.
 function populate(x,y,time,push){
  const park=sites[0]
  if(!mesh||Math.abs(x-park.x)>236||Math.abs(y-park.y)>236)return
  const u=Math.floor((x-park.x)/26)+6,v=Math.floor((y-park.y)/26)+6
  for(let j=Math.max(0,v-3);j<=Math.min(11,v+3);j++)for(let i=Math.max(0,u-3);i<=Math.min(11,u+3);i++){
   const p=plots[j*12+i],r=p.animal
   if(!r||(p.x-x)**2+(p.y-y)**2>76**2)continue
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
  if(p.type>=0&&Math.abs(p.x-x)<12.6&&y>=p.y-15&&y<=p.y+5)return p
 }
 function entrance(x,y){
  const gate=layouts[0]
  return Math.abs(x-gate.x)<9&&y>=gate.y-4&&y<=gate.y+17
 }
 function trading(x,y){
  return Math.abs(Math.abs(x-sites[1].x)-18)<5&&Math.abs(Math.abs(y-sites[1].y)-12)<5
 }
 function name(x,y){
  if(Math.max(Math.abs(x-sites[0].x),Math.abs(y-sites[0].y))<173){
   const p=nearby(x,y)
   return 'Wildhaven'+(p?' · '+zones[p.zone]+' '+p.code:' Zoo')
  }
  if(Math.max(Math.abs(x-sites[1].x),Math.abs(y-sites[1].y))<164)
   return Math.max(Math.abs(x-sites[1].x),Math.abs(y-sites[1].y))<34?'Juniper · Clock Square':'Juniper City'
 }
 function visit(place){
  if(typeof place==='string')place=layouts.find(p=>p.id===place)
  if(!place||!mesh)return
  if(s.homing||s.trip||s.riding||s.rover||s.climb||fieldcraft.placing||fieldcraft.joining||fieldcraft.seated)return notify('Finish your current activity before travelling')
  if(place.id==='pineZoo')return park.travel()
  if(place.id==='oldTown')return visitReserve(0)
  const q=home(),gate=place.type>=0
  const x=place.x,y=place.y-(gate?12.65:0)
  setGeo(q,HOME_LAT+y/R,HOME_LON+x/(R*Math.cos(HOME_LAT)),0,0)
  q.tilt=gate?(place.swim?.28:.106):place.tilt
  arriveEarth(q,gate?place.code+' · '+species[place.type]+' · '+zones[place.zone]:place.name)
 }
 function directory(){
  const p=nearby(...alpine.local(s))
  const card=$('wildHere')
  card.hidden=!p
  if(p){
   const kit=p.fittings.map(k=>recipes.get(k).name)
   card.replaceChildren(portrait(p),lineElement('strong',species[p.type]+' · '+p.code),
    lineElement('span',lifeProfiles[p.type].habitat),lineElement('small',kit.join(' · ')))
  }
  openPanel('reserves')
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
  const list=byType.filter(p=>[species[p.type],zones[p.zone],p.code,...p.fittings.map(k=>recipes.get(k).name)].join(' ').toLowerCase().includes(search))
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
  $('wildSearch').oninput=refresh
  $('wildGuideList').ontoggle=()=>{if($('wildGuideList').open&&mesh)refresh();else $('wildHere').hidden=true}
 }
 return {get places(){return layouts},plots,byType,install,sync,populate,visit,nearby,entrance,name,directory,bind,trading}
})()
civic.bind()
