// The farms on the rising ground north of the village. One plan lays the plots,
// fences, buildings and herds. The engine reads the same plots for height,
// water, soil and crops (source/farmland.h).
// u is metres north of the gate, v is metres east of the main lane.
globalThis.farmland=(()=>{
 const kinds=['pasture','yard','lane','pond','orchard','rice','tea','wheat','millet','cabbage','carrot','pumpkin','sunflower','lavender','corn']
 const kind=Object.fromEntries(kinds.map((k,i)=>[k,i]))
 const half={u:126,v:128},length=252
 // x, y is the gate, facing the village. The race circuit lies to the west.
 // The second hillside is only used
 // by worlds that already have something built on the first.
 const lots=[{x:6,y:72,z:0},{x:300,y:110,z:4.5}]
 const [structure,rail,furniture,foliage,trim,skyline,near]=[0,1,2,3,4,5,6]
 const log=0x5b4029,oak=0x74512f,pale=0x9a7a4e,plaster=0xd9c9a2,paper=0xf0e4c4,stone=0x77786c,moss=0x66793d,ink=0x33271c
 const thatch=[0x8d7646,0x9c8552,0x7f6a40],straw=0xd6b45e,rope=0xcbb27a
 const signs=[-1,1]
 // [kind, u, v, half width, half depth, level pad margin]
 const plots=[
  ['yard',20,21,14,13,5],['yard',19,52,14,6,4],
  ['cabbage',44,24,7,18],['carrot',59,24,6.5,18],['pumpkin',74,24,7,18],
  ['sunflower',57,52.5,23,5.5],['wheat',42.5,94,37,28],
  ['yard',26,-50,14,9,5],['pond',24,-21,12.5,9.5],['yard',45,-19,7,8,3],
  ['pasture',70,-19,12.5,12],['pasture',70,-47,12.5,12.5],
  ['pasture',23.5,-95,18.5,26],['pasture',63.5,-95,18.5,26],
  ['yard',112,14,11,7.5,4],['yard',156,14,11,7.5,4],['yard',204,14,11,7.5,4],['yard',238,16,8,8,4],
  ['millet',134,14,8.5,6],['corn',180,14,10,6],
  ['rice',169,74,81,54],
  ['pasture',110,-33,18.5,26],['pasture',150,-33,17.5,26],['pasture',194,-33,20,26],
  ['orchard',232,-33,15,26],
  ['tea',146,-96,52,27],['lavender',211,-96,9.5,26],['orchard',237,-96,12,26],
  // Lanes come last, so they stay open where they meet a yard.
  ['lane',125,0,125,2.3],['lane',86,0,2,125],['lane',26,-37,1.6,35]
 ]
 // Herd columns run back from the trough. Each animal keeps to its own
 // column, so a pen never crowds and every one reaches feed and water.
 const pens=[
  {id:'pigs',name:'Pig pen',u:70,v:-19,w:12.5,d:12,type:121,n:5,scale:.88,gate:'far'},
  {id:'goats',name:'Goat pen',u:70,v:-47,w:12.5,d:12.5,type:118,n:4,scale:.86,gate:'far'},
  {id:'dairy',name:'Dairy pasture',u:23.5,v:-95,w:18.5,d:26,type:117,n:5,scale:1.4,gate:'lane'},
  {id:'highland',name:'Highland pasture',u:63.5,v:-95,w:18.5,d:26,type:116,n:4,scale:1.38,gate:'far'},
  {id:'sheep',name:'Sheep fold',u:110,v:-33,w:18.5,d:26,type:8,n:6,scale:.86,gate:'lane'},
  {id:'alpacas',name:'Alpaca field',u:150,v:-33,w:17.5,d:26,type:119,n:5,scale:1.05,gate:'lane'},
  {id:'horses',name:'Horse paddock',u:194,v:-33,w:20,d:26,type:7,n:4,scale:1.38,gate:'lane'}
 ]
 const ducks={u:24,v:-21,n:5,type:124,scale:.6}
 const areas=[
  ['Rice terraces',88,250,24,128],['Tea hills',92,199,-125,-68],['Lavender rows',200,221,-124,-68],
  ['Hill orchard',222,250,-124,-68],['Orchard and hives',216,250,-60,-6],['Wheat field',4,82,64,124],
  ['Kitchen gardens',36,83,4,43],['Sunflowers',33,82,45,60],['Mill pond',8,54,-34,-8],
  ['Barnyard',8,42,-61,-39],['Gatehouse farm',4,36,4,60],['Upper farms',94,250,4,24]
 ]
 let mesh,lot=null,site=-1,places=[],built=[]
 // The crops are always grown and need no care. Picking or grazing takes one
 // plant, which grows back within half an hour of the world's own clock.
 // Only gaps are remembered, never the thousands of plants that stand.
 const crops=(()=>{
  const key='perigee.farmCrops',period=30*60000,reach=2.7,feedKey=2**31,most=2048
  // Names, verbs and pictures are in the one list of crops (crops.js).
  const crop=field=>globalThis.harvest?.byField(field)??-1
  const named=field=>cropList[crop(field)][0]
  let gaps=new Map(),away=new Map(),where='',basket={},loaded=false,dirty=false,savedAt=0
  let target=null,checked=-1,grownAt=-1,held='',next=0,resend=false,told=false
  const clock=()=>typeof skyTime==='undefined'?Date.now():skyTime.utc
  const shared=()=>typeof room==='undefined'?'':room||''
  const vault=()=>globalThis.worldVault
  const size=(at,now)=>{
   const e=(now-at)/period
   return e>=1?1:e<.12?0:.12+.8*(e-.12)/.88
  }
  function valid(d){
   return !!d&&typeof d==='object'&&!!d.basket&&typeof d.basket==='object'&&!Array.isArray(d.basket)&&
    Object.entries(d.basket).every(([k,n])=>crop(k)>=0&&Number.isSafeInteger(n)&&n>=0)&&
    Array.isArray(d.picked)&&d.picked.length<=2*most&&!(d.picked.length%2)&&d.picked.every(n=>Number.isSafeInteger(n)&&n>=0)
  }
  function load(){
   loaded=true;gaps=new Map();basket={};dirty=false
   try{
    const d=JSON.parse(vault()?.getItem(key)||'null')
    if(valid(d)){
     basket={...d.basket}
     for(let i=0;i<d.picked.length;i+=2)gaps.set(d.picked[i],d.picked[i+1]*1000)
    }
   }catch{}
   resend=true
  }
  function save(){
   if(!dirty||!loaded)return
   dirty=false;savedAt=performance.now()
   const now=clock(),list=[...gaps].filter(([k,at])=>k<feedKey&&now-at<period).slice(-most)
   vault()?.setItem(key,JSON.stringify({basket,picked:list.flatMap(([k,at])=>[k,Math.max(0,Math.floor(at/1000))])}))
  }
  // A room's fields are everyone's, so gaps there are kept for this visit
  // only. What the player carries goes with them.
  function list(){
   const id=shared()
   if(id!==where){where=id;away=new Map();resend=true}
   return id?away:gaps
  }
  function reset(){pulled.length=0;loaded=false;resend=true;target=null;checked=grownAt=-1}
  function open(k,at=clock()){
   const g=list()
   g.delete(k);g.set(k,at)
   // The oldest gap closes early when a whole hillside has been cleared.
   if(g.size>most){const old=g.keys().next().value;g.delete(old);if(old<feedKey)mesh.farmGrown?.(old,1)}
   dirty=true
  }
  function grow(){
   const now=clock(),g=list()
   if(resend){resend=false;mesh.farmForget?.()}
   for(const [k,at] of g){
    if(at>now)g.set(k,now)
    const v=size(Math.min(at,now),now)
    if(k<feedKey&&!mesh.farmGrown(k,v)||v>=1)g.delete(k)
   }
  }
  // A crop a friend picks is gone here too, for as long.
  if(typeof liveWorld!=='undefined')liveWorld.on(13,(a,event)=>{
   if(!a||event.mine||!mesh||event.age*1000>=period)return
   open(a[1],clock()-event.age*1000)
   if(a[1]<feedKey)mesh.farmGrown?.(a[1],0)
  })
  const feedLeft=id=>{const at=list().get(feedKey+id);return at==null?1:size(at,clock())}
  function aim(p){
   if(!s.walk||s.rover||s.riding||s.wings||s.swim&&s.dive>-.2||s.climb||s.trip||s.body||panel||paused||(s.jump||0)>.5)return null
   const [x,y]=alpine.local(s),z=(s.feet??mesh.elevation(x,y))+1.72+(s.jump||0)-(s.crouch||0)
   const look=a=>{
    const at=mesh.farmAim(x,y,z,Math.sin(s.yaw)*Math.cos(a),Math.cos(s.yaw)*Math.cos(a),-Math.sin(a),reach,
     aiming.beside,aiming.spread,aiming.grip,aiming.favour,aiming.recall('crop')??-1)
    if(!at)return null
    const q=new Float64Array(mesh.memory.buffer,at,7)
    aiming.remember('crop',q[0])
    return {key:q[0],x:q[1],y:q[2],z:q[3],kind:kinds[q[4]]}
   }
   // A glance downward is enough for a row at the player's feet.
   const tilt=s.tilt||0
   return look(tilt)||(tilt>.1&&tilt<.62?look(.62):null)
  }
  function pick(){
   if(!lot||!mesh?.farmAim)return false
   target=aim()
   if(!target)return false
   const t=target,label=named(t.kind)
   if(t.key<feedKey&&!mesh.farmGrown(t.key,0))return false
   open(t.key)
   if(shared()&&typeof liveWorld!=='undefined')liveWorld.post([13,t.key])
   basket[t.kind]=(basket[t.kind]||0)+1
   if(typeof fieldcraft!=='undefined')fieldcraft.reachTo?.([t.x,t.y,t.z])
   if(typeof trailSound==='function'&&audio)trailSound('pickup',.9+.2*Math.random())
   if(!told){told=true;notify(label+' picked · Backpack → Harvest')}
   next=s.time+.34;target=null;checked=-1
   return true
  }
  // A beam (things.js) pulls out a whole plant. Its place is a gap like any
  // that was picked. It falls, lies a minute, and goes into the backpack of
  // whoever walks up to it.
  const pulled=[],heavy={cabbage:2,pumpkin:6,corn:.8,sunflower:.9,tea:1.5}
  const tall={rice:.6,tea:.75,wheat:.95,millet:1.15,cabbage:.3,carrot:.35,pumpkin:.35,sunflower:1.6,lavender:.5,corn:1.9}
  let fellAt=0
  const row=o=>({name:named(o.kind),kg:heavy[o.kind]||.3,bone:[o.x,o.y,o.z,o.x,o.y,o.z+tall[o.kind],.12,.12],foot:o.z})
  function loose(line,far){
   if(!lot||!mesh?.farmAim||shared())return []
   const rows=pulled.filter(o=>things.beside(line,far,o.x,o.y,o.z+.4,.8)).map(o=>({...row(o),key:o,hold:()=>body(o)})),seen=new Set()
   for(let d=0;d<far;d+=3){
    const at=mesh.farmAim(line.x+line.u*d,line.y+line.v*d,line.z+line.w*d,line.u,line.v,line.w,3.4,aiming.beside,aiming.spread,aiming.grip,aiming.favour,-1)
    if(!at)continue
    const [key,x,y,,n]=new Float64Array(mesh.memory.buffer,at,7),kind=kinds[n]
    if(key>=feedKey||seen.has(key)||!tall[kind])continue
    seen.add(key)
    const o={kind,x,y,z:mesh.terrainLevel(x,y),v:[0,0,0],turn:key%6.28,rank:key%97/97,lain:0}
    rows.push({...row(o),key:'crop/'+key,hold(){
     if(!mesh.farmGrown(key,0))return
     open(key);checked=-1;pulled.push(o);if(pulled.length>24)pulled.shift()
     return body(o)
    }})
   }
   return rows
  }
  const body=o=>({kind:'crop',alive:()=>pulled.includes(o),at:()=>[o.x,o.y,o.z+tall[o.kind]/2],velocity:()=>[...o.v],pull:()=>physicalBodies.gravity(),
   push(d){o.lain=0;for(let i=0;i<3;i++)o.v[i]+=d[i]}})
  function fall(){
   const dt=Math.max(0,Math.min(.1,s.time-fellAt));fellAt=s.time
   if(!pulled.length||!dt)return
   const [px,py]=alpine.local(s)
   for(const o of [...pulled]){
    if(!o.lain){
     o.v[2]-=physicalBodies.gravity()*dt
     o.x+=o.v[0]*dt;o.y+=o.v[1]*dt;o.z+=o.v[2]*dt
     const floor=mesh.footing(o.x,o.y,o.z+.5)
     if(o.z>floor||o.v[2]>0)continue
     o.z=floor;o.v=[0,0,0];o.lain=dt
     continue
    }
    o.lain+=dt
    const near=o.lain>.6&&s.walk&&Math.hypot(o.x-px,o.y-py)<1.3&&Math.abs(o.z-(s.feet??o.z))<2
    if(near){basket[o.kind]=(basket[o.kind]||0)+1;dirty=true;notify(named(o.kind)+' picked · Backpack → Harvest');if(typeof trailSound==='function'&&audio)trailSound('pickup',1)}
    if(near||o.lain>60)pulled.splice(pulled.indexOf(o),1)
   }
  }
  // For whoever draws plants (games.js, plants.js).
  function uprooted(){
   const list=typeof plants==='undefined'?null:plants.kinds
   return list&&pulled.length?pulled.map(o=>({x:o.x,y:o.y,z:o.z,size:1,turn:o.turn,grown:1,kind:list.findIndex(k=>k.name===named(o.kind)),rank:o.rank,droop:o.lain?.8:.25})).filter(o=>o.kind>=0):[]
  }
  // Keep the button down to work along a row.
  function use(source=typeof pad!=='undefined'&&pad.using?'pad':'key'){
   if(!pick())return false
   held=source==='tap'?'':source;return true
  }
  function tick(){
   fall()
   if(!lot||!mesh?.farmGrown){target=null;return}
   if(!loaded)load()
   const bites=new Uint32Array(mesh.memory.buffer,mesh.farmBites(),65)
   for(let i=1;i<=bites[0];i++)open(bites[i])
   bites[0]=0
   const id=shared()
   if(id!==where||resend||s.time-grownAt>1.5||s.time<grownAt){grownAt=s.time;list();grow()}
   if(held){
    if(paused||panel||held==='pad'&&!pad.held?.(3))held=''
    else if(s.time>=next){if(!pick())next=s.time+.12}
   }
   if(s.time-checked>.09||s.time<checked){checked=s.time;target=aim()}
   if(dirty&&performance.now()-savedAt>4000)save()
  }
  globalThis.addEventListener?.('keyup',e=>{if(e.code==='KeyF'&&held==='key')held=''})
  globalThis.addEventListener?.('blur',()=>held='')
  globalThis.harvest?.join({
   count(type){
    if(!loaded&&mesh)load()
    return basket[harvest.more(type).field]||0
   },
   take(type){
    const {field}=harvest.more(type)
    if(!(basket[field]>0))return false
    basket[field]--;dirty=true;save();return true
   },
   room:type=>!!harvest.more(type).field,
   add(type,n){
    if(!loaded&&mesh)load()
    const {field}=harvest.more(type)
    basket[field]=(basket[field]||0)+n;dirty=true;save();return true
   }
  })
  return {loose,uprooted,reset,load,save,tick,use,feedLeft,valid,
   get target(){return target&&{...target,name:named(target.kind),count:basket[target.kind]||0}},
   get basket(){return {...basket}},get gaps(){return list().size}}
 })()
 const at=(u,v)=>[lot.x+v,lot.y+u]
 // A stable scatter for boulders, logs and thatch.
 const random=n=>{n=Math.imul(n^n>>>15,0x2c1b3c6d);n=Math.imul(n^n>>>12,0x297a2d39);return ((n^n>>>15)>>>0)/4294967296}

 // Anything in the journal may name its place in metres, or in smaller
 // units inside an identity. Read every plausible pair: a needless move
 // is harmless, but the farms must never land on a build.
 function touches(op,{x,y,half:size=half,margin:edge=14},margin=edge){
  if(!Array.isArray(op)||op.length!==5)return false
  const [,a,b,z,m]=op
  // Felled trees, stumps and picked shrubs are not construction.
  if(m===50||m===53||m===57||m===62||m===234&&z?.[0]===8||m===235&&(z?.[0]===7||z?.[0]===2))return false
  const near=(p,q,r=0)=>Math.abs(p-x)<size.v+margin+r&&Math.abs(q-y-size.u)<size.u+margin+r
  const reach=m>=44&&m<=48?Math.abs(Array.isArray(z)?z[0]:z):m===49?z[0]:0
  if(m<50||m===54||m===51||m===55||m===56)return near(a,b,reach)||m===49&&z.slice(3).some((v,i,p)=>i%2===0&&near(v,p[i+1],reach))
  // A building that was put down here stands here now.
  if(m===238)return near(a+z[1]/1000,b+z[2]/1000,32)
  // A moved timber lists its position first, then its bearing and size.
  if(m===234&&z?.[0]===3)return near(z[1]/1000,z[2]/1000)
  if(m===61)return near(Math.floor(a/512)/100,b/100)
  const pairs=[[a,b]]
  if(Array.isArray(z))for(let i=0;i+1<z.length;i++)pairs.push([z[i],z[i+1]])
  return pairs.some(([p,q])=>[1000,100].some(k=>near(p/k,q/k)))
 }
 function vacant(place,log,row){
  if(log.some(op=>touches(op,place)))return false
  const size=place.half||half,edge=place.margin??6
  const near=(x,y)=>Math.abs(x-place.x)<size.v+edge&&Math.abs(y-place.y-size.u)<size.u+edge
  for(const block of row?.water||[]){
   if(!block?.length)continue
   const ints=new Int32Array(block.buffer,block.byteOffset,block.byteLength>>2)
   for(let i=0;i<ints.length;i+=8)if(near(ints[i],ints[i+1]))return false
  }
  // Garden beds, vehicles, dropped goods and staying pets sit on the old ground.
  const run=row?.runtime
  const things=[...run?.garden?.plots||[],...run?.garden?.more?.plots||[]]
  if(typeof HOME_LAT==='number')for(const v of run?.vehicles||[])
   things.push({x:(v[2]-HOME_LON)*R*Math.cos(HOME_LAT),y:(v[1]-HOME_LAT)*R})
  return !things.some(t=>t&&near(t.x,t.y))
 }
 const key='perigee.farmLot'
 // The choice is made once, before replay, and travels with the world.
 function choose(log){
  const vault=globalThis.worldVault
  if(!vault)return 0
  let saved=vault.getItem(key)
  if(saved==null){
   const i=lots.findIndex(p=>vacant(p,log,vault.current))
   saved=String(i<0?lots.length:i)
   vault.setItem(key,saved)
  }
  return Math.min(lots.length,Number(saved)|0)
 }
 // The public world was empty here when the farms were added. An invite
 // room says in its key whether it began with them (civic.invite), so
 // nothing shifts under a room that is already in use.
 const marked=k=>'f7e13'.includes(k[16])
 const inRoom=k=>k===(typeof sharedRoom==='string'?sharedRoom:'6e6d63776f72a0000000000000000001')||marked(k)?0:lots.length

 function build(m,index){
  mesh=m;lot=lots[index]||null;site=-1;places=[];built=[]
  if(!lot||!m.farmOpen)return
  const cx=lot.x,cy=lot.y+half.u
  site=m.groundsDistrict(cx,cy,lot.z,half.v,half.u,20,0x7d9a45)
  if(site<0)throw Error('No room for the farms')
  m.farmOpen(site,lot.x,lot.y,lot.z)
  crops.reset()
  for(const [name,...p] of plots)if(!m.farmPlot(kind[name],p[0],p[1],p[2],p[3],p[4]||0))throw Error('Invalid farm plot '+name)
  const ground=(u,v)=>m.farmLevel(...at(u,v))
  function member(a,b,w,t,side,color,style){
   if(!m.groundsMember(site,...a,...b,w,t,...side,color,style))throw Error('Invalid farm section '+[a,b])
  }
  const group=kind=>{const id=m.groundsGroup?.(globalThis.kinds?.list[kind]?.building||0);built.push(id);return id},end=()=>m.groundsEndGroup?.()
  const single=(kind,make)=>(...a)=>{group(kind);make(...a);end()}
  // A frame puts x along the front, y into the building, on one level.
  // An unturned building has its back to the east.
  function frame(u,v,turn=0,base=ground(u,v)){
   const [x0,y0]=at(u,v),c=[0,1,0,-1][turn],s=[-1,0,1,0][turn]
   const p=(x,y,z)=>[x0+x*c-y*s,y0+x*s+y*c,base+z],d=(x,y)=>[x*c-y*s,x*s+y*c,0]
   return {
    box:(x,y,z,w,l,h,color,style=structure)=>member(p(x,y,z-h/2),p(x,y,z+h/2),w/2,l/2,d(1,0),color,style),
    pole:(x,y,z,h,r,color,style=structure)=>member(p(x,y,z),p(x,y,z+h),r,0,[0,0,0],color,style),
    beam:(a,b,r,color,style=structure)=>member(p(...a),p(...b),r,0,[0,0,0],color,style),
    plank:(a,b,w,t,side,color,style=structure)=>member(p(...a),p(...b),w/2,t/2,d(...side),color,style),
    // A roof panel from its eave to its ridge, l metres along x.
    pitch:(x,y0,z0,y1,z1,l,t,color,style=skyline)=>member(p(x,y0,z0),p(x,y1,z1),l/2,t/2,d(1,0),color,style)
   }
  }
  // Deep thatch in three overlapping courses under a bound ridge. Moss
  // takes hold on the lower courses, more on the shaded north side.
  function roof(f,w,d,eave,rise,over,salt){
   const reach=d/2+over,L=w+2*over
   for(const s of signs){
    for(let i=0;i<3;i++){
     const a=i/3-(i?.05:0),b=(i+1)/3,t=.46-.07*i,lift=.05*i
     f.pitch(0,s*reach*(1-a),eave+rise*a+lift,s*reach*(1-b),eave+rise*b+lift,L-.34*i,t,thatch[(i+salt)%3])
    }
    f.pitch(0,s*(reach+.05),eave-.16,s*(reach-.42),eave+.1,L-.1,.2,0x6b5834)
    for(let i=0;i<7;i++){
     const q=random(salt*91+i*7+(s>0?3:0)),a=.06+.52*random(salt*37+i*11),k=.5+1.3*q
     const x=(random(salt*13+i*17+s)-.5)*(L-2.2)
     f.pitch(x,s*reach*(1-a),eave+rise*a+.24,s*reach*(1-a-.12-.05*q),eave+rise*(a+.12+.05*q)+.26,k,.11,i%3?moss:0x82914d,trim)
    }
   }
   f.beam([-L/2-.12,0,eave+rise+.16],[L/2+.12,0,eave+rise+.16],.27,0x6a5533,skyline)
   for(let i=-3;i<=3;i++){
    const x=i*(L-1.2)/6.4
    for(const s of signs)f.beam([x,s*.62,eave+rise-.32],[x,-s*.36,eave+rise+.72],.075,log)
   }
   f.beam([-L/2+.2,0,eave+rise+.5],[L/2-.2,0,eave+rise+.5],.09,oak)
   // Slatted gables close the ends beneath the thatch.
   for(const s of signs)for(let i=0;i<6;i++){
    const h=rise*(i+.5)/6*.96,q=reach*(1-(i+.95)/6)-.35
    if(q>.12)f.box(s*(w/2-.1),0,eave+h-.1,.16,2*q,rise/6+.02,i%2?0x8a6b43:oak)
   }
  }
  function house(u,v,turn,w=10.6,d=7.2,salt=1){
   group('cabin');const f=frame(u,v,turn),{box,pole,beam,plank}=f,floor=.46,top=2.95
   for(let i=0;i<=4;i++)for(const y of [-d/2-1.35,-d/2,d/2])box((i/4-.5)*w,y,.1,.52,.52,.36,stone)
   box(0,0,floor-.09,w,d,.18,0xa9814f);box(0,-d/2-.75,floor-.13,w,1.5,.14,pale)
   box(0,-d/2-1.9,.13,2.2,.9,.26,stone);box(-w/2+1.5,-d/2-1.8,.1,1.3,.6,.2,0x6e7a58)
   for(let i=0;i<=4;i++){
    const x=(i/4-.5)*w
    for(const y of [-d/2,d/2])pole(x,y,floor-.1,top-floor+.2,.125,log)
    pole(x,-d/2-1.35,floor-.2,top-floor-.05,.095,oak)
   }
   for(const y of [-d/2,d/2])beam([-w/2-.4,y,top],[w/2+.4,y,top],.15,log)
   beam([-w/2-.3,-d/2-1.35,top-.24],[w/2+.3,-d/2-1.35,top-.24],.11,log)
   const bay=w/4,z=floor+(top-floor)/2,h=top-floor
   // Back and end walls are clay between timbers. The front slides open.
   for(let i=0;i<4;i++){
    const x=(i-1.5)*bay
    box(x,d/2,z,bay-.2,.13,h,plaster);box(x,d/2+.08,floor+.42,bay-.2,.05,.8,0x7a5a37)
    // The one to the hall slides along in front of the next.
    if(i===1){
     const [u0,v0]=at(u,v),c=[0,1,0,-1][turn],q=[-1,0,1,0][turn]
     if(m.groundsDoor&&!m.groundsDoor(site,u0+x*c+d/2*q,v0+x*q-d/2*c,ground(u,v)+floor,c,q,bay/2-.12,h-.14,1,1,1,1,paper))throw Error('Invalid farmhouse door')
     continue
    }
    box(x,-d/2,z,bay-.22,.09,h-.12,paper)
    for(let j=1;j<4;j++)box(x+(j/4-.5)*bay,-d/2-.055,z,.045,.05,h-.14,oak,furniture)
    for(let j=1;j<4;j++)box(x,-d/2-.06,floor+j*h/4,bay-.2,.05,.045,oak,furniture)
    box(x,-d/2-.05,floor+.28,bay-.2,.07,.5,0x7a5a37)
   }
   for(const s of signs){
    pole(s*w/2,0,floor-.1,h+.2,.12,log)
    for(const q of signs){
     box(s*w/2,q*d/4,z,.13,d/2-.2,h,plaster)
     box(s*(w/2+.075),q*d/4,floor+.42,.05,d/2-.2,.8,0x7a5a37)
     box(s*(w/2+.08),q*d/4,floor+1.55,.06,1.25,.8,ink,rail)
     for(let j=-2;j<=2;j++)box(s*(w/2+.12),q*d/4+j*.25,floor+1.55,.05,.06,.86,pale,furniture)
    }
   }
   // Inside: a sunken hearth with its hook, a low table, mats and stores.
   box(0,.4,floor+.03,1.5,1.5,.1,ink,furniture);box(0,.4,floor+.07,1.15,1.15,.08,0xb8b0a0,furniture)
   for(let i=0;i<3;i++)beam([-.3,.4+(i-1)*.16,floor+.17],[.32,.4-(i-1)*.18,floor+.17],.06,i===1?0xe0702a:ink,furniture)
   beam([0,.4,floor+.75],[0,.4,top],.025,ink,furniture);pole(0,.4,floor+.42,.3,.2,0x2b2c2c,furniture)
   for(const s of signs){box(s*1.55,.4,floor+.03,.9,.9,.05,0xa9a860,furniture);box(s*3.4,1.5,floor+.02,2.5,3,.04,0xb7b070,furniture)}
   box(3.4,-1.4,floor+.3,1.5,.8,.08,oak,furniture)
   for(const a of signs)for(const b of signs)box(3.4+a*.6,-1.4+b*.28,floor+.14,.09,.09,.28,oak,furniture)
   for(let i=0;i<3;i++)pole(-w/2+.7+i*.75,d/2-.6,floor,.62+.1*i,.29,i===1?0x6b4433:0x8c7a5e,furniture)
   box(-3.4,1.9,floor+.14,1.9,1.2,.24,0x47627a,furniture)
   roof(f,w,d+1.1,top+.12,d*.66,1.05,salt)
   // Firewood under the eaves, a rain barrel and drying radishes.
   for(let i=0;i<4;i++)for(let j=0;j<4-i;j++)beam([w/2+.45,-1.3+j*.3+i*.15,.17+i*.26],[w/2+1.2,-1.3+j*.3+i*.15,.17+i*.26],.145,j%2?0x8a6a41:0x9b7c50,furniture)
   pole(-w/2-.62,-d/2-.4,0,.98,.4,oak,furniture);pole(-w/2-.62,-d/2-.4,.88,.06,.34,0x3f6b72,trim)
   beam([1,-d/2-1.3,2.34],[w/2-.2,-d/2-1.3,2.34],.03,rope,furniture)
   for(let i=0;i<9;i++)pole(1.3+i*.4,-d/2-1.3,1.78,.5,.055,i%4===3?0xc85a32:0xeee3c6,furniture)
   end()
  }
  // Grain is kept off the damp ground. The wide discs stop mice climbing.
  function granary(u,v,turn,salt){
   group('cabin');const f=frame(u,v,turn),{box,pole,beam}=f
   for(const a of signs)for(const b of signs){
    box(a*1.3,b*1.1,.05,.6,.6,.24,stone);pole(a*1.3,b*1.1,0,1.75,.15,log)
    pole(a*1.3,b*1.1,1.56,.1,.42,0x8a8776)
   }
   box(0,0,1.8,3.7,3.3,.2,oak)
   for(let i=0;i<7;i++){
    const z=2.06+i*.3
    for(const s of signs){beam([-1.7,s*1.36,z],[1.7,s*1.36,z],.155,i%2?0x7b5a36:oak);beam([s*1.5,-1.55,z+.02],[s*1.5,1.55,z+.02],.15,i%2?oak:0x7b5a36)}
   }
   box(0,-1.54,2.75,.95,.12,1.35,0x8f6c40);box(0,-1.62,2.75,.09,.09,1.1,ink,furniture)
   for(const s of signs)beam([s*.3,-2.7,0],[s*.3,-1.75,1.9],.06,oak)
   for(let i=0;i<5;i++)beam([-.34,-2.58+i*.19,.3+i*.36],[.34,-2.58+i*.19,.3+i*.36],.04,pale,furniture)
   roof(f,3.3,3.1,4.15,2.05,.62,salt);end()
  }
  function barn(u,v,turn){
   group('cabin');const f=frame(u,v,turn),{box,pole,beam,plank,pitch}=f,w=15,d=8.6,h=3.7
   for(let i=0;i<=4;i++)for(const y of [-d/2,0,d/2]){
    const x=(i/4-.5)*w
    if(y||i===0||i===4||i===2)pole(x,y,-.1,y?h:h+2.6,.18,log)
   }
   for(const y of [-d/2,d/2])beam([-w/2-.5,y,h],[w/2+.5,y,h],.19,log)
   for(let i=0;i<=4;i++)beam([(i/4-.5)*w,-d/2,h],[(i/4-.5)*w,d/2,h],.15,oak)
   for(let j=0;j<9;j++){box(0,d/2,.24+j*.4,w,.1,.36,j%2?0x7a5836:0x6d4e30);for(const s of signs)box(s*w/2,0,.24+j*.4,.1,d,.36,j%2?0x6d4e30:0x7a5836)}
   for(const s of signs){
    for(let i=0;i<4;i++)box(s*w/2,0,h+.3+i*.58,.1,d*(1-(i+.7)/4.4),.56,i%2?oak:0x6d4e30)
    pitch(0,s*(d/2+.9),h-.3,0,h+2.9,w+1.8,.42,thatch[s>0?0:2])
    pitch(0,s*(d/2+.95),h-.42,s*(d/2+.3),h+.05,w+1.7,.2,0x6b5834)
    for(let i=0;i<9;i++){const a=.08+.5*random(i*31+s),x=(random(i*77+5*s)-.5)*15;pitch(x,s*(d/2+.9)*(1-a),h-.3+3.2*a+.22,s*(d/2+.9)*(1-a-.12),h-.3+3.2*(a+.12)+.24,1+random(i)*1.6,.1,i%3?moss:0x86954f,trim)}
   }
   beam([-w/2-1,0,h+3.04],[w/2+1,0,h+3.04],.27,0x6a5533,skyline)
   // Three stalls, a hay loft and bales along the open front.
   for(const x of [-w/4,w/4])for(let j=0;j<3;j++)box(x,1.7,.35+j*.42,.09,d/2-.6,.2,pale,rail)
   box(0,d/4,h-.05,w-.4,d/2-.3,.14,pale)
   for(let i=0;i<9;i++)box(-6+i*1.45,d/4+.3+(i%2)*.4,h+.35+(i%3)*.12,1.35,1.1,.72,i%2?straw:0xc7a34d,furniture)
   for(let i=0;i<5;i++)box(-6.1+(i%3)*1.35,-3.2,.32+(i>2?.62:0),1.25,.75,.6,i%2?straw:0xc7a34d)
   for(let i=0;i<3;i++)pole(4.4+i*.85,-3.4,0,.7,.34,oak,furniture)
   // A handcart waits by the door.
   box(1.4,-6.6,.78,2.3,1.2,.09,pale)
   for(const s of signs){box(1.4,-6.6+s*.58,1,2.3,.07,.34,oak);beam([2.4,-6.6+s*.4,.75],[4.1,-6.6+s*.34,.42],.045,oak)
    for(let i=0;i<10;i++){const a=i*Math.PI/5,b=a+Math.PI/5;beam([1.1+Math.cos(a)*.55,-6.6+s*.74,.58+Math.sin(a)*.55],[1.1+Math.cos(b)*.55,-6.6+s*.74,.58+Math.sin(b)*.55],.05,log,furniture);if(i%2)beam([1.1,-6.6+s*.74,.58],[1.1+Math.cos(a)*.52,-6.6+s*.74,.58+Math.sin(a)*.52],.03,oak,furniture)}
   }
   box(1.3,-6.6,1.05,1.7,.95,.42,straw,furniture);end()
  }
  function mill(u,v,turn){
   group('cabin');const f=frame(u,v,turn),{box,pole,beam}=f,w=5.6,d=5,h=3.1
   for(const s of signs)for(let i=0;i<8;i++){box(0,s*d/2,.25+i*.38,w,.11,.35,i%2?oak:0x684a2d);if(s>0||i>5)box(s*w/2,0,.25+i*.38,.11,d,.35,i%2?0x684a2d:oak);else for(const q of signs)box(s*w/2,q*1.65,.25+i*.38,.11,1.7,.35,i%2?0x684a2d:oak)}
   for(const a of signs)for(const b of signs)pole(a*w/2,b*d/2,-.4,h+.6,.17,log)
   box(0,0,.05,w,d,.12,pale);pole(.6,0,.1,.42,.75,0x8f8d80);pole(.6,0,.53,.24,.62,0xa3a091);pole(.6,0,.7,2.3,.08,log,furniture)
   for(let i=0;i<4;i++)box(-1.5+i*.5,1.75,.36,.44,.6,.6,i%2?0xc9b48a:0xbca67c,furniture)
   roof(f,w,d,h+.1,3.3,.9,5);end()
   // A flume brings water from the lower terrace over the wheel.
   const wu=u-4.1,base=ground(u,v),wheel=base+1.25
   m.farmWheel(...at(wu,v),wheel,-Math.PI/2,1.75)
   group()
   const g=frame(wu,v,0,base)
   for(const s of signs)for(let i=0;i<3;i++)g.beam([s*.62,3+i*3.1,-.6],[s*.4,3+i*3.1,3.2],.1,log)
   g.plank([0,.35,3.12],[0,10.6,3.5],1,.08,[1,0],0x5e4a30)
   for(const s of signs)g.plank([s*.48,.35,3.3],[s*.48,10.6,3.68],.08,.38,[1,0],moss)
   g.plank([0,.3,3.2],[0,10.5,3.58],.84,.06,[1,0],0x6fa8ad,trim)
   g.box(0,.12,2.55,.62,.09,1.25,0xb9dcdc,trim);g.box(0,.02,1.7,.5,.08,.6,0xcfe8e6,trim)
   for(const s of signs)g.beam([s*.95,-.1,-1.5],[s*.95,-.1,1.25],.13,log)
   end()
  }
  function tower(u,v,salt){
   group('cabin');const f=frame(u,v,0),{box,beam}=f,top=6.4
   for(const a of signs)for(const b of signs)beam([a*1.75,b*1.75,-.3],[a*1.15,b*1.15,top+2.5],.17,log)
   for(const s of signs)for(const z of [1.2,3.6]){const q=1.72-z*.09;beam([-q,s*q,z],[q-.1,s*(q-.12),z+2.1],.075,oak);beam([s*q,q,z],[s*(q-.12),-q+.1,z+2.1],.075,oak)}
   box(0,0,top,3.3,3.3,.16,pale)
   for(const s of signs){for(const z of [.5,1]){box(0,s*1.5,top+z,3.1,.09,.11,oak,rail);box(s*1.5,0,top+z,.09,3.1,.11,oak,rail)}}
   for(const s of signs)beam([s*.28,-2.5,0],[s*.28,-1.68,top],.06,oak)
   for(let i=0;i<14;i++)beam([-.3,-2.46+i*.058,.35+i*.44],[.3,-2.46+i*.058,.35+i*.44],.038,pale,furniture)
   roof(f,2.5,2.5,top+2.4,1.7,.6,salt);end()
  }
  // Two rails between turned posts, following the lie of the land.
  function fence(u,v,a,b,{height=1.18,gap,color=oak,step=3.8}={}){
   // Four lengths of it hang together, and whoever takes them away leaves the rest.
   const len=Math.hypot(a-u,b-v),n=Math.max(1,Math.round(len/step)),dir=[(b-v)/len,(a-u)/len,0]
   for(let k=0;k<n;k+=4){group('fence');stretch(k,Math.min(n,k+4));end()}
   function stretch(from,to){
   let prev
   for(let i=from;i<=to;i++){
    const t=i/n,p=u+(a-u)*t,q=v+(b-v)*t,[x,y]=at(p,q),z=ground(p,q)
    const tilt=.05*(random(p*31+q*17|0)-.5)
    member([x,y,z-.35],[x+tilt,y+tilt,z+height+.12+.1*random(p*7+q*3|0)],.088,0,[0,0,0],log,rail)
    const open=gap&&prev&&Math.abs((prev.t+t)/2-gap)<.5/n+.001
    if(prev&&!open)for(const h of [.36,.72,1.08])if(h<height)
     member([prev.x,prev.y,prev.z+h],[x,y,z+h+.03],.062,.034,[-dir[1],dir[0],0],h>1?color:pale,near)
    if(open){
     // A closed gate, lower and paler than its fence.
     const s=(k,h)=>[prev.x+(x-prev.x)*k,prev.y+(y-prev.y)*k,prev.z+(z-prev.z)*k+h]
     for(const h of [.3,.62,.94])member(s(.06,h),s(.94,h),.055,.035,[-dir[1],dir[0],0],0xb08c58,rail)
     member(s(.08,.28),s(.92,.95),.045,.03,[-dir[1],dir[0],0],0xb08c58,rail)
    }
    prev={x,y,z,t}
   }
   }
  }
  const trough=single('trough',(u,v,w,color)=>{
   const f=frame(u,v,0)
   for(const s of signs)f.box(0,s*.3,.38,w,.08,.4,oak,near)
   f.box(0,0,.24,w,.6,.09,oak,near);f.box(0,0,.5,w-.2,.5,.05,color,trim)
   for(const s of signs){f.box(s*(w/2-.04),0,.36,.09,.68,.44,log,near);f.box(s*(w/2-.4),0,.12,.14,.7,.24,log,near)}
  })
  function pen(p){
   const {u,v,w,d}=p,o={}
   for(const [side,a] of Object.entries({lane:[u-w,v+d,u+w,v+d],back:[u-w,v-d,u+w,v-d],near:[u-w,v-d,u-w,v+d],far:[u+w,v-d,u+w,v+d]}))
    fence(...a,side===p.gate?{gap:.5}:o)
   // Feed and fresh water alternate along the front of each column.
   const lane=2*(w-1.4)/p.n
   for(let i=0;i<p.n;i++){
    const x=u-w+1.4+lane*(i+.5)
    trough(x,v-d+1.5,Math.min(2.8,lane*.62),i%2?0x4d8c96:0xc9ab55)
   }
   // A lean-to in the far corner keeps the rain off.
   group('cabin');const f=frame(u-w+3.4,v+d-2.6,0)
   for(const a of signs)for(const b of signs)f.pole(a*2.5,b*1.7,-.2,b>0?2.7:2.2,.1,log)
   f.pitch(0,-2.4,2.1,2.4,2.86,6.1,.26,thatch[p.n%3])
   f.box(0,1.75,1,5,.09,1.7,0x7a5836);f.box(1.2,.9,.22,2.4,1.1,.4,straw,furniture)
   end()
  }
  // Sheaves dry on a long pole after the harvest.
  const rack=single('rack',(u,v,len,turn=0)=>{
   const f=frame(u,v,turn)
   for(const s of signs)for(const q of signs)f.beam([s*len/2,q*.62,-.1],[s*len/2,-q*.12,2.05],.065,log)
   f.beam([-len/2-.4,0,1.86],[len/2+.4,0,1.86],.07,oak)
   for(let i=0;i<Math.floor(len/.42);i++)for(const s of signs)
    f.pitch(-len/2+.3+i*.42,s*.3,.98+.1*(i%3),s*.03,1.94,.36,.15,i%2?straw:0xc6a24e,furniture)
  })
  const scarecrow=single('scarecrow',(u,v,salt)=>{
   const f=frame(u,v,salt%4)
   f.beam([0,0,-.2],[0,0,1.95],.05,log);f.beam([-.85,0,1.42],[.85,0,1.42],.045,log)
   f.box(0,0,1.18,.56,.26,.72,salt%2?0x50688a:0x8a4a3b);for(const s of signs)f.box(s*.5,0,1.41,.52,.17,.2,salt%2?0x50688a:0x8a4a3b)
   f.box(0,0,1.75,.27,.25,.3,0xd8c193);f.pole(0,0,1.88,.06,.42,straw);f.pole(0,0,1.92,.2,.2,0xb9984a)
   for(const s of signs)for(let i=0;i<3;i++)f.beam([s*.74,0,1.42],[s*(.95+.05*i),(i-1)*.09,1.34],.015,straw,furniture)
  })
  const hive=single('hive',(u,v,i)=>{
   const f=frame(u,v,0)
   f.box(0,0,.22,.68,.68,.12,oak);for(const s of signs)f.box(s*.24,0,.08,.09,.6,.3,log)
   f.pole(0,0,.28,.5,.32,0xc39c55);f.pole(0,0,.74,.14,.27,0xb58d49);f.box(0,-.33,.36,.17,.05,.07,ink,furniture)
   f.box(0,0,.94,.85,.85,.1,i%2?thatch[0]:moss)
  })
  const rock=single('boulder',(u,v,k,i=1)=>{const [x,y]=at(u,v),z=ground(u,v);member([x,y,z-.4*k],[x,y,z+.62*k],.72*k,.58*k,[Math.cos(i),Math.sin(i),0],i%3?0x7b7d6f:0x6d7063,foliage);member([x,y,z+.3*k],[x,y,z+.72*k],.52*k,.42*k,[Math.cos(i),Math.sin(i),0],i%2?moss:0x7d8f4a,foliage)})
  const tree=(u,v,h,type)=>{const [x,y]=at(u,v);if(!m.groundsTree(x,y,h,type))throw Error('Invalid farm tree '+[u,v])}
  const lantern=single('lantern',(u,v)=>{const f=frame(u,v);f.pole(0,0,-.2,1.75,.09,log,rail);f.box(0,0,1.72,.32,.32,.4,0xffd98a,rail);f.box(0,0,1.97,.6,.6,.1,0x6b5834,rail);f.box(0,0,1.5,.4,.4,.06,log,rail)})

  // Gate, with a thatched cap and a braided rope across the lintel.
  {
   group();const f=frame(1.5,0,1)
   for(const s of signs){f.pole(s*3.6,0,-.4,5,.32,log);f.box(s*3.6,0,.2,1,1,.5,stone);f.beam([s*3.6,0,3.1],[s*2.4,0,4.2],.12,oak);f.pole(s*3.6,1.5,-.3,2.6,.15,oak);f.beam([s*3.6,1.5,2.1],[s*3.6,0,2.9],.1,oak)}
   f.beam([-4.7,0,4.3],[4.7,0,4.3],.27,log);f.beam([-4,0,3.4],[4,0,3.4],.15,oak)
   for(let i=0;i<8;i++){const g=x=>3.3-.42*(1-(x/3.4)**2),a=-3.4+i*.85;f.beam([a,-.34,g(a)],[a+.85,-.34,g(a+.85)],.11,i%2?rope:0xb99c62)}
   for(let i=-2;i<=2;i++)f.pole(i*1.25,-.34,2.3+.04*i*i,.55,.075,0xe6d6a4)
   roof(f,8.6,1.2,4.5,1.2,.55,2);end()
  }
  house(20,22,0,11,7.4,1);granary(11,52,0,2);granary(19,52,0,3);granary(27,52,0,4)
  barn(26,-51,2);mill(46,-19,0)
  house(112,14.5,0,9.8,6.6,2);house(156,14.5,0,10.6,7,3);house(204,14.5,0,9.8,6.6,4)
  granary(236,17,0,6);granary(242,17,0,7)
  tower(247,-63,8);tower(247,122,9)
  for(const p of pens)pen(p)
  // Outer boundary. Pointed logs face the forest on the hill, so nothing
  // wild wanders in among the herds. Open rails border the village side.
  for(let i=0;i<=126;i++){
   if(i%6===0){if(i)end();group('fence')}
   const v=-126+i*2,u=250.6+.25*random(i*9),[x,y]=at(u,v),z=ground(250,v),h=2.35+.5*random(i*5+1)
   member([x,y,z-.5],[x+.1*(random(i)-.5),y,z+h],.2,0,[0,0,0],i%4?log:0x6a5334,structure)
   member([x,y,z+h-.04],[x,y,z+h+.42],.105,0,[0,0,0],pale,structure)
   if(i<126){const zz=ground(250,v+2);for(const g of [.7,1.75])member([x,y+.16,z+g],[x+2,y+.16,zz+g],.07,0,[0,0,0],oak,near)
    member([x+1,y,(z+zz)/2-.4],[x+1,y,(z+zz)/2+2.05+.3*random(i*3)],.17,0,[0,0,0],i%3?log:0x735a38,structure)}
  }
  end()
  for(const v of [-126.4,126.4])fence(1,v,249,v,{step:4,height:1.3})
  fence(1,-126.4,1,-5.2,{step:4});fence(1,5.2,1,126.4,{step:4})
  // Hens' yard, kitchen garden and roadside details.
  fence(8,9.5,8,34);fence(8,34,33,34)
  for(const [u,v,i] of [[42,96,1],[60,82,2],[58,20,3],[132,60,4]])scarecrow(u,v,i)
  for(const [u,v,l] of [[126,7.2,5],[142,7.2,6],[168,7.2,5],[190,7.2,6],[222,7.2,6]])rack(u,v,l)
  for(let i=0;i<8;i++)hive(222+(i%4)*2.4,-12-Math.floor(i/4)*3,i)
  for(const [u,v] of [[7,4.2],[34,4.2],[82.5,4.2],[104,4.2],[148,4.2],[196,4.2],[230,4.2],[16,-5],[60,-5],[128,-5],[170,-5]])lantern(u,v)
  // Well beside the first farmhouse.
  {group('well');const f=frame(30,12);for(let i=0;i<10;i++){const a=i*Math.PI/5;f.box(Math.cos(a)*.85,Math.sin(a)*.85,.35,.5,.5,.8,i%3?stone:moss)}f.pole(0,0,.02,.3,.7,0x2f5b66,trim);for(const s of signs)f.pole(s*1.05,0,0,2.3,.09,log);f.beam([-1.1,0,1.9],[1.1,0,1.9],.09,oak);for(const s of signs)f.pitch(0,s*.95,2.05,0,2.65,2.7,.16,thatch[1]);f.pole(.2,0,1.05,.3,.15,oak,furniture);end()}
  group()
  for(let i=0;i<9;i++){const f=frame(217+(i%3)*1.1,-7-Math.floor(i/3)*.9);f.pole(0,0,0,.42,.34,0x8f6c40,furniture);f.box(0,0,.45,.44,.44,.14,i%2?0xc63f2e:0xd98a35,furniture)}
  end()
  // Stone steps climb the terraces along the central bank.
  group()
  for(let u=94;u<248;u+=1.15){const [x,y]=at(u,72),z=ground(u,72);member([x,y,z-.22],[x,y,z+.05],.48,.72,[0,1,0],u%3<1?0x828474:0x74776a,furniture)}
  end()
  // Orchards, then old cedars and mossy stones where the forest begins.
  for(let i=0;i<4;i++)for(let j=0;j<6;j++)tree(222+i*7,-54+j*7.4,4.5+random(i*7+j)*.9,14)
  for(let i=0;i<3;i++)for(let j=0;j<7;j++)tree(229+i*7.4,-119+j*7.6,4.4+random(i*5+j+40)*.9,i%2?6:14)
  for(let j=0;j<12;j++){const v=-119+j*21;if(Math.abs(v)>9&&Math.abs(v+63)>5)tree(247.6,v+2*random(j),13+6*random(j+20),8)}
  for(const [u,v,h,t] of [[4,8.5,9,13],[37,-9,8.5,13],[10,-31,7.5,13],[34,40,7,14],[90,20,8,12],[90,-63,8.5,12],[173,-3.8,6.4,6],[100,5.6,5.6,6],[216,20,7.5,14],[88.5,124,9,12],[4,123,10,8],[4,-123,11,8],[81,124,9,8]])tree(u,v,h,t)
  for(let i=0;i<46;i++){const a=random(i*3+1),k=.4+1.1*random(i*3+2);rock(i%3?249-4*a:88+160*a,i%3?-124+248*random(i*3+3):124-.8*a,k,i)}
  for(let i=0;i<13;i++){const a=i*Math.PI*2/13;if(Math.sin(a)>-.75||i%2)rock(24+13.6*Math.cos(a),-21+10.6*Math.sin(a),.35+.4*random(i+70),i)}
  m.farmHens?.(20,14.5,6.5,7);m.farmHens?.(26,-41.5,4.5,5);m.farmHens?.(156,8.2,4,4)
  places=[{id:'farms',name:'Terrace Farms',place:'Rice, orchards and herds',landmark:true,x:lot.x,y:lot.y+9,yaw:0,tilt:-.03,
   icon:'M3 29V17L16 6l13 11v12M1 19 16 6l15 13M9 29v-8h6v8M20 21v8M24 21v8M20 24h4'}]
 }

 // Where a herd member is now. Every stop is a pure function of the clock
 // and its own column, so all players see the same grazing animal.
 const herd=pens.flatMap((p,k)=>Array.from({length:p.n},(_,i)=>({p,i,salt:k*97+i*13,animal:{breed:40961+k*97+i*13,type:p.type,scale:p.scale*(.94+.12*random(k*7+i)),id:0,resident:true,publicPen:true,color:0,name:p.name}})))
 const flock=Array.from({length:ducks.n},(_,i)=>({i,animal:{breed:41983+i,type:ducks.type,scale:ducks.scale*(.92+.05*i),id:0,resident:true,publicPen:true,color:0,name:'Mill pond ducks'}}))
 function stop({p,i,salt},n){
  const lane=2*(p.w-1.4)/p.n,x=p.u-p.w+1.4+lane*(i+.5),slack=Math.max(0,lane*.5-.75*p.scale)
  if((n+i)%4===0)return {u:x,v:p.v-p.d+2.35+.55*p.scale,feed:true}
  // Everywhere else it stops at a plant that grows in its own column, and
  // stands a neck's length short of it on the way from the last one.
  const k=meal({i},n),at=fodder({p,i,salt},k),before=(n-1+i)%4===0?{u:x,v:p.v-p.d+1.5}:fodder({p,i,salt},meal({i},n-1))
  const du=at.u-before.u,dv=at.v-before.v,d=Math.hypot(du,dv)||1,neck=(.3+.62*p.scale)*Math.min(1,d/2.4)
  // Never nose through the fence: stand on the side that leaves room.
  return {u:at.u-du/d*neck,v:at.v-dv/d*neck,meal:k,face:Math.atan2(du,dv)}
 }
 // Six plants stand along each column. The herd member takes them in a
 // fixed order, so one has the time of six stops to grow back.
 const meals=6,visit=({i},n)=>Math.floor((n+i)/4)*3+(n+i-4*Math.floor((n+i)/4))-1
 const meal=(q,n)=>[0,3,1,4,2,5][((visit(q,n)%meals)+meals)%meals]
 function fodder({p,i,salt},k){
  const lane=2*(p.w-1.4)/p.n,x=p.u-p.w+1.4+lane*(i+.5),slack=Math.max(0,Math.min(.5,lane*.5-.75*p.scale))
  // Columns under the lean-to stop short of its back wall.
  const front=p.v-p.d+4.9,back=p.v+p.d-(x<p.u-p.w+8?6.4:1.9*p.scale)
  return {u:x+slack*(2*random(salt+k*7919)-1),v:front+(back-front)*(k+.5+.3*(random(salt+k*331)-.5))/meals}
 }
 const clockOf=(q,time)=>{
  const span=(16+8*random(q.salt+1))*Math.max(1,q.p.d/8)
  return {span,t:time/span+random(q.salt+2)*50}
 }
 // How far a pen plant has grown since the animal last ate it, from the
 // clock alone. Every player sees the same bite at the same moment.
 function ripeness(q,k,time){
  const {t}=clockOf(q,time),n=Math.floor(t)
  let last
  // Between n and n+1 it walks to stop n+1, then stands there.
  for(let j=n;j>n-12;j--)if((j+1+q.i)%4!==0&&meal(q,j+1)===k&&doing(q,j+1)==='eat'){last=j;break}
  if(last==null)return 1
  const since=t-last
  // Bites take the last part of a stop. The plant is whole until then.
  if(since<.88)return 1
  if(since<1)return 1-(since-.88)/.12
  return Math.min(1,Math.max(0,(since-1.2)/5.2))
 }
 // At the trough it feeds. At every other stop it does what matters most to it.
 const doing=(q,n)=>(n+q.i)%4===0||q.p.n<1?'feed':(a=>a==='drink'||a==='play'?'eat':a)(decide.slot(q.p.type,q.salt+7,n))
 function pose(q,time){
  const r=q.animal,{span,t}=clockOf(q,time),n=Math.floor(t)
  const a=stop(q,n),b=stop(q,n+1),dx=b.v-a.v,dy=b.u-a.u,d=Math.hypot(dx,dy)
  const pace=.62*Math.sqrt(q.p.scale)+.25,walk=Math.min(.86,d/pace/span),e=(t-n)/walk
  const f=Math.min(1,e),ease=f*f*(3-2*f)
  const heading=Math.atan2(dy,dx),before=stop(q,n-1)
  const previous=a.feed?Math.PI:a.face??Math.atan2(a.u-before.u,a.v-before.v)
  const swing=(from,to,w)=>from+Math.atan2(Math.sin(to-from),Math.cos(to-from))*w
  const step=(x,y,v)=>{v=Math.min(1,Math.max(0,(v-x)/(y-x)));return v*v*(3-2*v)}
  r.x=lot.x+a.v+dx*ease;r.y=lot.y+a.u+dy*ease
  r.motion=f<1?Math.min(1,6*f*(1-f)*.72):0
  r.phase=d*ease*3.6/r.scale+q.salt
  r.a=swing(previous,heading,step(0,.07,f))
  const still=e>1?(e-1)*walk*span:0,left=(1-(t-n))*span
  r.a=swing(r.a,b.feed?Math.PI:b.face,step(.9,1,f))
  const act=b.feed?'feed':doing(q,n+1)
  r.doze=act==='rest'&&f>=1?step(1.5,5,still)*step(.3,2.6,left):0
  r.graze=f<1||act==='rest'||act==='look'?0:step(.5,2.2,still)*step(.2,1.5,left)*(b.feed||left<span*.2||Math.sin(time*.21+q.salt)>-.55?1:.15)
  r.sipping=!!b.feed&&q.i%2===1&&r.graze>.31
  r.glance=(1-r.graze)*(1-r.doze)*.22*Math.sin(time*.8+q.salt)
  r.z=mesh.terrainLevel(r.x,r.y)
  return r
 }
 const penCrop={pigs:'pumpkin',goats:'cabbage',dairy:'corn',highland:'cabbage',sheep:'wheat',alpacas:'millet',horses:'carrot'}
 function growFeed(x,y,time){
  if(!mesh.farmFeed)return
  mesh.farmFeed(-1,0,0,0,0)
  if(Math.abs(x-lot.x)>half.v+64||Math.abs(y-lot.y-half.u)>half.u+64)return
  for(let j=0;j<herd.length;j++){
   const q=herd[j],[a,b]=at(q.p.u,q.p.v)
   if(Math.hypot(a-x,b-y)>96||lostPen(q.p))continue
   for(let k=0;k<meals;k++){
    const f=fodder(q,k),id=j*meals+k
    mesh.farmFeed(id,...at(f.u,f.v),kind[penCrop[q.p.id]],Math.min(ripeness(q,k,time),crops.feedLeft(id)))
   }
  }
 }
 const lostPen=p=>mesh.impactArea?.(...at(p.u,p.v))
 function populate(x,y,time,push,range=76){
  if(!lot||!mesh||site<0)return
  mesh.farmTime?.(time);growFeed(x,y,time)
  if(Math.abs(x-lot.x)>half.v+range||Math.abs(y-lot.y-half.u)>half.u+range)return
  const enabled=t=>globalThis.worldContent?.speciesEnabled?.(t)??true
  for(const q of herd){
   const [a,b]=at(q.p.u,q.p.v)
   if(!enabled(q.p.type)||Math.hypot(a-x,b-y)>range+30||lostPen(q.p))continue
   const r=pose(q,time)
   if((r.x-x)**2+(r.y-y)**2<range*range)push(r,-3)
  }
  const [a,b]=at(ducks.u,ducks.v)
  if(enabled(ducks.type)&&Math.hypot(a-x,b-y)<range&&!lostPen(ducks))for(const {i,animal:r} of flock){
   const t=time*(.075+.01*i)+i*1.9,w=4.6+.8*(i%3),d=3.2+.5*(i%2)
   r.x=a+d*Math.sin(t+.3*Math.sin(t));r.y=b+w*Math.cos(t)
   r.a=Math.atan2(-w*Math.sin(t),d*Math.cos(t+.3*Math.sin(t))*(1+.3*Math.cos(t)))
   r.motion=.55;r.phase=time*1.7+i;r.glance=.2*Math.sin(time*.6+i);r.graze=0
   if(mesh.waterDepth(r.x,r.y)<.2)continue
   r.z=mesh.terrainLevel(r.x,r.y);push(r,-3)
  }
 }
 function name(x,y){
  if(!lot||site<0)return
  const u=y-lot.y,v=x-lot.x
  if(u<-2||u>length+2||Math.abs(v)>half.v+2)return
  const p=pens.find(p=>Math.abs(u-p.u)<p.w+2.5&&Math.abs(v-p.v)<p.d+2.5)
  const area=p?.name||areas.find(([,a,b,c,d])=>u>=a&&u<=b&&v>=c&&v<=d)?.[0]
  return 'Terrace Farms'+(area?' · '+area:'')
 }
 return {lots,plots,pens,ducks,half,length,kinds,choose,vacant,touches,inRoom,build,populate,name,
  graze:(x,y)=>!!lot&&!!mesh?.farmBite?.(x,y,.9),
  loose:crops.loose,uprooted:crops.uprooted,tick:crops.tick,use:crops.use,kindOf:name=>kind[name]??0,save:crops.save,load:crops.load,valid:crops.valid,
  get target(){return crops.target},get basket(){return crops.basket},get gaps(){return crops.gaps},
  get places(){return places},get lot(){return lot},get site(){return site},structures:()=>built}
})()
