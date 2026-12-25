// A cloud follows its air mass, independently of every observer. Water is
// in m³ of liquid equivalent in a representative headwater catchment.
// Aerosol is counted separately in kg. No particle history is retained.
globalThis.atmosphere=(()=>{
 const {layers}=globalThis,{gas,water:h2o,change}=globalThis.matter
 const key='perigee.atmosphere.v1',R=6371000,rad=Math.PI/180,home=33.31*rad,west=-111.7462*rad
 const east=R*Math.cos(home),turn=2*Math.PI*east,left=(-Math.PI-west)*east,pole=Math.PI/2
 const sat=v=>Math.max(0,Math.min(1,v)),wrap=x=>x-turn*Math.floor((x-left)/turn)
 const smooth=(a,b,x)=>{const t=sat((x-a)/(b-a));return t*t*(3-2*t)}
 const span=x=>x-turn*Math.round(x/turn),local=q=>[(q.lon-west)*east,(q.lat-home)*R]
 const kinds=['ocean','front','tornado','smoke','ash','fallout']
 const total=()=>({evaporated:0,entrained:0,rain:0,snow:0,melt:0,river:0,soil:0,sea:0,dissipated:0,emitted:0,dispersed:0,washed:0,ended:0})
 const fresh=()=>({v:1,time:0,serial:0,clouds:[],settled:0,totals:total(),ocean:-1,coast:-1,front:-1,forecast:0})
 // Five layers that weather and floods lay over nature (layers.js).
 // Damp: how wet the ground was left. Its soil and warmth set `lasts`.
 const dries=8,showerLimit=256
 layers.define('damp',{limit:showerLimit,weigh:(o,t)=>o.wet*Math.exp(-Math.max(0,t-o.at)/o.lasts),
  state:(o,t)=>[o.x,o.y,o.r,o.wet,Math.max(0,t-o.at)],
  // Well soaked ground gives part of it back to the air as one cloud.
  causes(o,from,to){
   const at=o.at+h2o.back*o.lasts
   return o.wet>h2o.enough&&at>from&&at<=to?[{at,x:o.x,y:o.y,r:o.r,mass:h2o.cloud*h2o.gives*o.wet}]:[]
  }})
 // Wave: water on its way down a river. swell.h follows it from the inlet.
 const waveLimit=48,waveTop=.32,waveTravel=300
 const waveLasts=o=>Math.min(1500,240*Math.max(1,3*o.amount/(Math.PI*o.r*o.r)/waveTop))
 layers.define('wave',{limit:waveLimit,weigh:(o,t)=>o.amount*(o.ends-t),state:(o,t)=>[o.x,o.y,o.r,o.amount,t-o.at]})
 function wave(x,y,r,amount,at){
  const o={x,y,r,amount,at}
  o.ends=at+waveLasts(o)+1.36*waveTravel
  return o
 }
 // Spring: a flood that the ground drank. It dries out by the clock, sooner in
 // warm air, and its vapour gathers into rain clouds of `cloud` m³ over the
 // place that was flooded. `up` is vapour that already hung there at the start.
 const cloudful=h2o.cloud,nearlyAll=.97
 layers.define('spring',{limit:24,weigh:(o,t)=>remaining(o,t),
  state:(o,t)=>({x:o.x,y:o.y,water:o.amount*Math.exp(-(t-o.at)/o.pace),vapour:o.up-o.amount*Math.expm1(-(t-o.at)/o.pace)-o.cloud*formed(o,t)}),
  causes(o,from,to){
   const out=[]
   for(let k=1;k<=o.clouds;k++){const at=cloudAt(o,k);if(at>from&&at<=to)out.push({at,x:o.x,y:o.y,r:o.r,mass:o.cloud})}
   return out
  }})
 const cloudAt=(o,k)=>o.at+Math.max(1,-o.pace*Math.log1p(-Math.max(0,k*o.cloud-o.up)/o.amount))
 const formed=(o,t)=>{let k=0;while(k<o.clouds&&cloudAt(o,k+1)<=t)k++;return k}
 const remaining=(o,t)=>o.amount+o.up-o.cloud*formed(o,t)
 function spring(x,y,water,up,pace,at){
  const amount=Math.max(1e-6,water),cloud=Math.max(cloudful,(amount+up)/12)
  const o={x,y,amount,up,pace,cloud,at,clouds:Math.floor((up+nearlyAll*amount)/cloud)}
  o.r=1400+90*Math.sqrt(cloud)
  // Too little for a cloud waits a while for more, and is then forgotten.
  o.ends=Math.max(at+4*pace,o.clouds?cloudAt(o,o.clouds)+1:0)
  return o
 }
 // Snow: one patch per place, `amount` m³ of water where it lay at `at`. It
 // melts by the warmth of each day at its height, and the air takes a little
 // even in the deepest cold, so every patch has an end.
 const hourly=3600,daily=86400,snowLimit=256,forever=3650*daily
 // World second 0 as a UTC date. It moves when someone sets the calendar.
 let origin=null,melts=new WeakMap()
 const born=()=>origin??clock()-a.time*1000
 const bed=o=>Math.PI*o.r*o.r/3
 function unmelted(o,t){
  if(t<=o.at)return o.amount
  const from=(born()+o.at*1000)/86400000,to=(born()+t*1000)/86400000,first=Math.floor(from),last=Math.floor(to)
  let c=melts.get(o)
  if(!c)melts.set(o,c={rate:[],sum:[0]})
  const rate=k=>c.rate[k]??=change.thaw(thermal(o.x,o.y,o.z,(first+k+.5)*86400000))
  // sum[k] is what went before the end of day k-1.
  while(c.sum.length<=last-first){
   const k=c.sum.length-1,all=c.sum[k]+rate(k)*(k?1:first+1-from)
   if(all*bed(o)>=o.amount)return 0
   c.sum.push(all)
  }
  const k=last-first
  return Math.max(0,o.amount-bed(o)*(c.sum[k]+rate(k)*(k?to-last:to-from)))
 }
 function gone(o){
  let low=0,high=daily
  while(high<forever&&unmelted(o,o.at+high)>0){low=high;high*=2}
  high=Math.min(high,forever)
  while(high-low>60){const half=(low+high)/2;if(unmelted(o,o.at+half)>0)low=half;else high=half}
  return o.at+high
 }
 const snowy=o=>{o.ends=o.at+forever;o.ends=gone(o);return o}
 const deep=(o,amount=o.amount)=>amount*21/(Math.PI*o.r*o.r)
 // What is drawn goes down in steps too small to notice, because each one
 // redraws the ground.
 function lying(o,t){
  const amount=unmelted(o,Math.max(o.at,Math.floor(t/21600)*21600))
  if(deep(o,amount)<.001)return 0
  return o.amount*2**(-Math.floor(-4*Math.log2(amount/o.amount)+1e-9)/4)
 }
 layers.define('snow',{limit:snowLimit,weigh:unmelted,state:(o,t)=>[o.x,o.y,o.r,deep(o,lying(o,t))]})
 // Ash: a film that thins out over a week, in steps that all patches share.
 const ashLasts=7*daily,ashLimit=256
 layers.define('ash',{limit:ashLimit,weigh:(o,t)=>o.opacity*(o.ends-t),
  state:(o,t)=>[o.x,o.y,o.r,o.opacity*(1-(Math.max(0,Math.floor(t/daily)*daily-o.at)/ashLasts)**2)]})
 // The save keeps snow and ash in the two lists it always had. Older builds
 // take 64 of each, so the rest goes with the other layers.
 const kept=64
 function snowRows(){
  const hour=Math.floor(a.time/hourly)*hourly
  return book.list('snow').map(o=>{
   const at=Math.max(o.at,hour),amount=unmelted(o,at),row={...o,at,amount}
   if(o.buried)row.buried=Object.fromEntries(Object.entries(o.buried).map(([k,v])=>[k,Math.min(v,amount)]))
   return row
  }).filter(o=>o.amount>0)
 }
 const shared=()=>typeof room!=='undefined'&&room
 const clock=()=>typeof skyTime!=='undefined'?skyTime.utc:Date.UTC(2020,0,1)
 const here=()=>typeof alpine!=='undefined'?alpine.hydro?.():null
 const store=()=>globalThis.worldVault||globalThis.localStorage
 const inRange=(p,n)=>Array.isArray(p)&&p.length<=n&&p.every(c=>c&&Number.isFinite(c.x)&&Number.isFinite(c.y)&&Math.abs(c.y)<16e6&&Math.abs(c.x)<30e6)
 function valid(v){
  const positive=n=>Number.isFinite(n)&&n>=0&&n<1e16
  return v?.v===1&&positive(v.settled??0)&&inRange(v.deposits??[],64)&&
   (v.deposits??[]).every(c=>positive(c.at)&&positive(c.r)&&c.r<=2000&&positive(c.opacity))&&positive(v.time)&&positive(v.serial)&&Object.keys(total()).every(k=>positive(v.totals?.[k]))&&
   ['ocean','coast','front','forecast'].every(k=>Number.isFinite(v[k]))&&inRange(v.clouds,48)&&inRange(v.caps,64)&&
   (v.layers===undefined||typeof v.layers==='object'&&!!v.layers)&&
   v.clouds.every(c=>kinds.includes(c.kind)&&Number.isFinite(c.start)&&['id','life','power','r0','z0','age','water','dust','mass','released','yield'].every(k=>positive(c[k]))&&
    ['x0','y0','vx','vy','z','r'].every(k=>Number.isFinite(c[k]))&&c.life>0&&c.life<86400&&c.age<c.life&&Number.isInteger(c.released)&&c.released<=3&&
    (c.loft===undefined||Number.isSafeInteger(c.loft)&&c.loft>0&&c.water===0)&&positive(c.liftedKg??0))&&
   v.caps.every(c=>[c.amount,c.r,c.z,c.at].every(Number.isFinite)&&c.amount>0&&c.r>0&&c.r<=2000)
 }
 let book=layers.book(),a=fresh(),dirty=false,savedAt=0,lastTime=null,loaded=false,visible=0,published=null,ashNext=0
 function load(){
  if(loaded)return
  loaded=true
  try{const old=JSON.parse(store()?.getItem(key));if(valid(old)){a={settled:0,...old};savedAt=a.time
   book=layers.book(a.layers);if(!a.layers)older(a)
   for(const {x,y,z,r,at,amount,ends,buried} of a.caps)book.add('snow',{x,y,z,r,at,amount,ends:ends>at?ends:at+forever,...buried&&{buried}})
   for(const {x,y,r,at,opacity} of a.deposits||[])if(opacity>0)book.add('ash',{x,y,r,at,opacity,ends:at+ashLasts})
   for(const k of ['layers','flows','caps','deposits'])delete a[k]
   shorten()
  }}catch{}
 }
 // Worlds from before the layers kept wet ground, soaked-up floods and river
 // rises in three lists of their own. Each becomes the row it always was.
 function older(v){
  const rows=q=>Array.isArray(q)?q:Object.values(q||{})
  for(const c of rows(v.showers))if(c?.wet>0&&c.wet<=1&&c.lasts>0)book.add('damp',{x:c.x,y:c.y,r:c.r,wet:c.wet,lasts:c.lasts,at:c.at,ends:c.at+dries*c.lasts})
  for(const c of rows(v.soils))if(c?.water+c?.vapour>0)book.add('spring',spring(c.x,c.y,c.water,c.vapour,h2o.shallow,v.time))
  for(const c of rows(v.flows))if(c?.amount>0)book.add('wave',wave(c.x,c.y,c.r,c.amount,c.start))
  delete v.showers;delete v.soils;delete v.flows;dirty=true
 }
 // Seconds on the world clock, so a faster clock clears the sky sooner.
 // The aftermath of an event stays for 10 to 30 minutes: ten for a small
 // forest fire, half an hour for the largest blast. A bush smokes for five.
 // Cost goes by the area covered, counted in whole screens. One plume may
 // cover plumeShare of them and all smoke together smokeShare.
 const dry=kind=>kind==='smoke'||kind==='ash'||kind==='fallout',dryLimit=12,fillLimit=1.2e6,plumeShare=2.4,smokeShare=16
 function lifetime(kind,g){
  return kind==='ocean'?16000:kind==='front'?1750:kind==='tornado'?1200:
   kind==='smoke'?300+300*g:900+180*g
 }
 // Smoke that has cooled hangs over the place it came from, instead of
 // leaving with the wind within minutes. It widens for as long as it lasts
 // and thins by just as much (matter.js), so it ends when it is too thin to
 // see and never hangs over the land as one wide sheet.
 const linger=.15
 // Dust in kg of a fresh plume for each step of power.
 const loads={smoke:36,ash:235,fallout:153},parcel=12
 // What is left of its first content, 0 to 1.
 const stock=c=>Math.min(1,c.dust/((c.loft?parcel:loads[c.kind])*c.power))
 // How much light a dry plume takes away at an age. A funnel leaves a gap.
 const veil=(c,age=c.age)=>.82*gas.veil(gas.depth(stock(c),age/c.life))*(c.liftedKg?Math.sqrt(c.dust/(c.dust+c.liftedKg)):1)
 // When the sky is full, the oldest plume thins out over a few seconds so
 // that it does not blink away. Plume ID to the moment it began to leave.
 const leaving=new Map(),leaveTime=20
 // The wave of the burst that made a plume.
 const natal=new Map()
 function release(c){leaving.delete(c.id);finish(c);a.clouds.splice(a.clouds.indexOf(c),1)}
 // Older worlds kept smoke for up to two hours. Hold it to today's limit.
 function shorten(){
  a.clouds=a.clouds.filter(c=>{
   if(!c.loft)c.life=Math.min(c.life,lifetime(c.kind,c.power))
   if(c.age<c.life)return true
   finish(c);dirty=true
   return false
  })
 }
 function save(){
  if(!dirty||shared()||globalThis.fieldSession)return
  // An older build, should one open this world again, looks for `flows`.
  const snow=snowRows(),ash=book.list('ash')
  try{store()?.setItem(key,JSON.stringify({...a,flows:[],caps:snow.slice(0,kept),deposits:ash.slice(0,kept),
   layers:{...book.toJSON(),snow:snow.slice(kept),ash:ash.slice(kept)}}));dirty=false;savedAt=a.time}catch{}
 }
 // Integrated zonal and meridional flow of the cloud atlas. Keeping the
 // displacement bounded preserves sub-metre precision in the shader even
 // after years of calendar skips. Weather packets add shear at formation.
 function drift(t){return 21600*Math.sin(t/21600)}
 function wind(x,y,t=a.time){
  const lat=home+y/R,flow=Math.cos(t/21600)
  return [16*Math.cos(home)*flow+4*Math.sin(lat*6+t/2600),5*flow+3*Math.sin(x/east*5-t/2900)]
 }
 function position(c,t){
  const age=Math.max(0,t-c.start),f=sat(age/c.life)
  // A water cloud keeps forming at its edges while it grows. It thins by
  // raining, not by spreading. Everything dry has only what it began with.
  const spreads=dry(c.kind)&&!c.loft
  const r=dry(c.kind)?c.r0*gas.wider(f):c.r0+age*(1-.38*f)*(c.kind==='ocean'?5:2+c.power*1.7)
  // A burst cloud keeps climbing where its first minutes left off (blast.js).
  const burst=c.kind==='fallout'&&!c.loft
  const lift=c.loft?340:c.kind==='smoke'?1600:c.kind==='ash'?6800:burst?Math.min(24000,Math.max(4800,13200*(c.r0/1375)**.7)):2450
  // Hot smoke climbs. Once it has cooled to the air around it, it sinks.
  const z=c.z0+lift*(1-Math.exp(-age/(burst?85:56)))*(1-(spreads?.5:.32)*f*f)
  let x=c.x0+c.vx*age,lat=home+(c.y0+c.vy*age)/R
  if(Math.abs(lat)>pole){lat=Math.sign(lat)*(Math.PI-Math.abs(lat));x+=turn/2}
  return {x:wrap(x),y:(lat-home)*R,z,r,age}
 }
 function finish(c){
  a.totals.dissipated+=c.water;a.totals.dispersed+=c.dust;a.totals.ended++
 }
 function emit(kind,x,y,z=0,r=100,power=3,source=null,start,wet=false){
  load()
  if(shared()||globalThis.groundId||!kinds.includes(kind)||![x,y,z,r,power].every(Number.isFinite))return
  start??=a.time
  const ocean=kind==='ocean',front=kind==='front',tornado=kind==='tornado',steam=wet&&kind==='fallout'
  const g=Math.max(kind==='smoke'?.05:1,Math.min(5,power)),[vx,vy]=wind(x,y,start).map(v=>dry(kind)?linger*v:v),speed=Math.hypot(vx,vy)
  const life=lifetime(kind,g)
  const mass=(ocean?48+speed*5:front?58:tornado?112:steam?41:0)*g
  const dust=(loads[kind]??(tornado?12:0))*g
  // Each dry plume is drawn as many soft cards. Release the one closest to
  // its end before the sky holds more than it can draw in time.
  const plumes=dry(kind)?a.clouds.filter(c=>dry(c.kind)&&!c.loft&&!leaving.has(c.id)):[]
  if(plumes.length>=dryLimit){
   const worn=plumes.reduce((p,c)=>(start-c.start)/c.life>(start-p.start)/p.life?c:p)
   leaving.set(worn.id,a.time)
   if(leaving.size>4){
    const id=leaving.keys().next().value,first=a.clouds.find(c=>c.id===id)
    if(first)release(first);else leaving.delete(id)
   }
  }
  if(a.clouds.length>=48){
   let k=a.clouds.findIndex(c=>c.kind==='ocean')
   if(k<0){if(ocean)return;k=0}
   finish(a.clouds.splice(k,1)[0])
  }
  const family=ocean?'Marine cumulus':front?'Rain front':tornado?'Cumulonimbus · tornado':
   kind==='ash'?'Volcanic ash':kind==='fallout'?'Blast plume':source==='meteor'?'Meteor smoke':'Fire smoke'
  const c={id:++a.serial,kind,family,source,x0:wrap(x),y0:y,z0:Math.max(0,z)+(ocean?1800:front?1650:tornado?500:Math.min(1800,r*.6)),
   r0:Math.max(30,Math.min(240000,r)),power:g,vx,vy,life,start,water:mass,mass,dust,released:0,
   yield:ocean?sat(.15+.035*speed):.87}
  Object.assign(c,position(c,start))
  // Never saved: a wave is over long before a world is opened again.
  const own=dry(kind)&&globalThis.shockwave?.born?.(x,y)
  if(own){if(natal.size>47)natal.clear();natal.set(c.id,own)}
  a.clouds.push(c)
  a.totals[ocean||steam?'evaporated':'entrained']+=mass;a.totals.emitted+=dust
  dirty=true
  return c.id
 }
 // Neighbours can draw a cloud along.
 function nudge(id,e,n){
  const c=a?.clouds.find(c=>c.id===id)
  if(c){c.x0=wrap(c.x0+e);c.y0+=n}
 }
 // One growing fire feeds one plume. Debit fuel only on each newly
 // scorched annulus. A passing shower ends future emissions immediately.
 function burn(q,stamp,band){
  const fraction=(band/6)**2
  let c=q.smoking&&a.clouds.find(c=>c.id===q.smoking)
  if(!c){
   q.smoking=emit('smoke',q.x,q.y,q.z,q.r,q.power,stamp)
   c=a.clouds.find(c=>c.id===q.smoking)
   if(!c)return
   a.totals.emitted-=c.dust;c.dust=0
  }
  const increment=loads.smoke*c.power*Math.max(0,fraction-(q.consumed||0))
  q.consumed=fraction;c.dust+=increment;a.totals.emitted+=increment
  dirty=true
 }
 function cancel(source){
  if(!source)return
  a.clouds=a.clouds.filter(c=>{if(c.source!==source)return true;finish(c);dirty=true;return false})
 }
 // Gather only the intersecting fraction of a plume. The hot cap rides
 // the upper wind. Its cooler, short-lived stem also feeds a passing
 // funnel while dust near the source is still suspended. A high cloud
 // that has lost its stem cannot be tapped from the ground.
 // Calendar-driven, never coupled to rendering. The event path remains
 // authoritative when the observer leaves the local surface renderer.
 let storm,carry=0
 function sweep(q,m,dt){
  if(!m?.stormLoad||!(dt>0))return
  const e=q?.eventStorm
  const target=!q?.body&&!q?.trip&&!shared()&&!globalThis.groundId&&
   (e?(e.kind??6)===6&&[e.u,e.v,e.power]:typeof alpine!=='undefined'&&alpine.funnel)
  if(!target){
   if(storm){m.stormLoad(0,0,0,0,0,0,0);storm=null;carry=0}
   return
  }
  const [x,y,grade]=target
  if(!storm||storm.event!==e||Math.hypot(x-storm.x,y-storm.y)>135){
   m.stormLoad(0,0,0,0,0,0,0)
   storm={event:e,x,y};carry=0
  }
  carry+=dt
  if(carry<.1)return
  storm.x=x;storm.y=y
  const elapsed=Math.min(1,carry)
  carry=0
  const {smoke,ash,fallout}=entrain(x,y,grade,elapsed)
  m.stormLoad(x,y,grade,elapsed,smoke,ash,fallout)
 }
 function entrain(x,y,grade,dt){
  const caught={smoke:0,ash:0,fallout:0}
  if(shared()||globalThis.groundId||!(dt>0&&grade>0)||![x,y,grade,dt].every(Number.isFinite))return caught
  load()
  // Match the wind field and the rendered top in storms.h.
  const force=sat((grade-1)/4),reach=27+49*force,height=94+88*force
  let ground
  function fraction(u,v,r){
   const d=Math.hypot(span(u-x),v-y)
   return smooth(r+reach,Math.abs(r-reach),d)*Math.min(1,(reach/r)**2)
  }
  for(const c of a.clouds){
   if(c.loft||!Object.hasOwn(caught,c.kind)||c.dust<=0||c.start>a.time)continue
   const cap=fraction(c.x,c.y,c.r)
   const drift=.06*c.age
   const stem=smooth(160,18,c.age)*fraction(c.x0+c.vx*drift,c.y0+c.vy*drift,.58*c.r0+drift)
   if(!(cap||stem))continue
   ground??=Math.max(0,here()?.terrainLevel?.(x,y)??0)
   const contact=(z,r)=>smooth(r+reach,0,Math.max(0,ground-z,z-ground-height))
   const base=c.z0-Math.min(1800,c.r0*.6)
   const overlap=Math.max(cap*contact(c.z,Math.min(.7*c.r,1400)),.36*stem*contact(base,height))
   if(!(overlap>0))continue
   const kg=-c.dust*Math.expm1(-dt*(.14+.32*force)*overlap)
   // Keep a compact wind-borne exhaust packet per donor for a few
   // seconds. Release it to the normal rain, wind and dispersion pass
   // as soon as the funnel moves away. Never recycle its own exhaust,
   // evict an unrelated cloud, or mint a second mass of aerosol.
   let p=a.clouds.find(p=>p.loft===c.id&&p.age<8&&Math.hypot(span(p.x-x),p.y-y)<3*reach)
   if(!p){
    if(a.clouds.length>=48)continue
    const [vx,vy]=wind(x,y)
    p={id:++a.serial,kind:c.kind,source:c.source,loft:c.id,x0:wrap(x),y0:y,z0:ground+height*.84,
     r0:reach*.78,power:1,vx,vy,life:44,start:a.time,water:0,mass:0,dust:0,released:0,yield:0}
    a.clouds.push(p)
   }else{
    const w=kg/(p.dust+kg)
    p.x0=wrap(p.x0+span(x-p.x)*w);p.y0+=(y-p.y)*w
   }
   Object.assign(p,position(p,a.time))
   c.dust-=kg;c.liftedKg=(c.liftedKg||0)+kg;p.dust+=kg
   caught[c.kind]+=kg
   dirty=true
  }
  // Optical impulse per kg for the local streak renderer.
  for(const k of Object.keys(caught))caught[k]=-Math.expm1(-caught[k]*.48)
  return caught
 }
 function thermal(x,y,z,utc){
  return globalThis.worldClimate?.at(x,y,z,.7,utc).temperature??(24-.0065*z-32*Math.sin(home+y/R)**2)
 }
 // How wet earlier rain left a place, at that date.
 function wetness(x,y,t){
  let dry=1
  for(const o of book.list('damp')){
   const d=Math.hypot(span(o.x-x),o.y-y)
   if(d<o.r&&t<o.ends)dry*=1-sat(o.wet*smooth(o.r,.5*o.r,d)*Math.exp(-Math.max(0,t-o.at)/o.lasts))
  }
  return 1-dry
 }
 // Water that reaches a river travels down it as a wave. What enters at one
 // place within moments is one wave, and a millimetre is none.
 function flood(m,x,y,amount,t,share){
  if(!m.weatherOutlet)return 0
  const [u,v,bank]=new Float32Array(m.memory.buffer,m.weatherOutlet(x,y),3)
  if(!(bank>0))return 0
  const q=share*amount,r=Math.min(98,17+1.6*bank)
  const c=book.list('wave').find(c=>Math.abs(t-c.at)<100&&Math.hypot(span(c.x-u),c.y-v)<c.r)
  if(c)Object.assign(c,wave(c.x,c.y,c.r,c.amount+q,c.at))
  else if(3*q/(Math.PI*r*r)>.001)book.add('wave',wave(u,v,r,q,t))
  return q
 }
 // Ground that is already full takes less, so more runs off.
 function runoff(m,x,y,amount,t){
  if(m.soilAt(x,y)<.12){a.totals.sea+=amount;return}
  const q=flood(m,x,y,amount,t,.67+.15*wetness(x,y,t))
  a.totals.river+=q;a.totals.soil+=amount-q
 }
 // What rain leaves in the ground: one row for each wet place.
 function soak(m,x,y,r,wet,at){
  if(!m.publishShowers||!(wet>.002))return
  const c=book.list('damp').find(c=>Math.hypot(span(c.x-x),c.y-y)<.3*c.r&&r<2*c.r&&c.r<2*r)
  if(!c){
   const lasts=m.soilLasts(x,y)
   book.add('damp',{x,y,r,wet:sat(wet),lasts,at,ends:at+dries*lasts});return
  }
  const left=c.wet*Math.exp(-Math.max(0,at-c.at)/c.lasts)
  c.wet=1-(1-left)*(1-sat(wet));c.at=Math.max(at,c.at);c.ends=c.at+dries*c.lasts
 }
 // Start a patch of snow anew from what is left of it at that date.
 function relay(b,t,more=0){
  const amount=unmelted(b,t)
  if(b.buried)for(const k of Object.keys(b.buried))b.buried[k]=Math.min(b.buried[k],amount)
  b.amount=amount+more;b.at=Math.max(b.at,t)
  b.r=Math.min(2000,Math.max(b.r,Math.sqrt(12*b.amount)))
  melts.delete(b);snowy(b)
 }
 // Rain washes ash off the ground.
 function rinse(x,y,r,wet,t){
  for(const o of book.list('ash')){
   const d=Math.hypot(span(o.x-x),o.y-y)
   if(o.at>t||d>=r)continue
   o.opacity*=1-.7*sat(wet)*smooth(r,.5*r,d)
   if(o.opacity<.02)o.ends=Math.min(o.ends,t)
  }
 }
 function fall(m,c,n,t,utc){
  const {x,y}=position(c,t),mass=Math.min(c.water,c.mass*c.yield*[.25,.5,.25][n])
  c.water-=mass
  if(m.soilAt(x,y)<.12){a.totals.rain+=mass;a.totals.sea+=mass;return}
  const z=m.terrainLevel(x,y)
  if(change.frozen(thermal(x,y,z,utc))){
   // Integral of the squared radial taper is pi*r²/3. Fresh snow occupies
   // seven times the water volume. What falls on old snow makes one patch.
   let b=book.list('snow').find(b=>Math.hypot(span(b.x-x),b.y-y)<b.r)
   if(b){melt(m,b,t);relay(b,t,mass);a.totals.snow+=mass}
   else if(book.add('snow',snowy({x,y,z,r:Math.min(2000,Math.max(24,Math.sqrt(175*mass))),amount:mass,at:t})))a.totals.snow+=mass
   // With no room left, flakes too fine to draw go back into the air.
   else a.totals.dissipated+=mass
   return
  }
  rinse(x,y,position(c,t).r,c.yield*(.5+.12*c.power)*[.4,.7,.4][n],t)
  a.totals.rain+=mass;runoff(m,x,y,mass,t)
  if(c.kind!=='ocean'||c.source==='soil')soak(m,x,y,position(c,t).r,c.yield*(.5+.12*c.power)*[.4,.7,.4][n],t)
 }
 // Snapshot just the old snow at an impact, keyed by its journal ID.
 // Amount is liquid equivalent. A layer disappears with its parent cap.
 function impactSnow(m,token,x,y,r,live){
  if(!m.impactSnowLayer||shared()||globalThis.groundId)return
  load()
  m.impactSnowLayer(0,0,-1)
  for(const b of book.list('snow')){
   const lies=lying(b,a.time)
   if(!lies||Math.hypot(x-b.x,y-b.y)>1.35*r+b.r)continue
   if(live){
    b.buried??={}
    b.buried[token]=lies
    dirty=true
   }
   const prior=b.buried?.[token]
   if(Number.isFinite(prior)&&prior>0)m.impactSnowLayer(b.x,b.y,Math.min(prior,lies)*21/Math.PI)
  }
  if(live&&dirty)save()
 }
 // Meltwater runs off by the full hour, so it does not matter who is looking.
 // A river only shows what came in lately, so weeks at once make no wave.
 const drained=new WeakMap()
 function melt(m,o,t){
  const from=drained.get(o)??o.at
  if(t<=from)return
  const water=unmelted(o,from)-unmelted(o,t)
  drained.set(o,t)
  if(!(water>0))return
  a.totals.melt+=water
  if(t-from<=2*hourly)runoff(m,o.x,o.y,water,t)
  else{a.totals.river+=.67*water;a.totals.soil+=.33*water}
 }
 function thaw(m,end){
  for(const o of book.list('snow'))melt(m,o,o.ends<=end?end:Math.floor(end/hourly)*hourly)
 }
 // Someone set the calendar: the snow stays, and melts by the new season.
 function season(utc,start,end){
  const now=utc-end*1000
  if(origin!=null&&Math.abs(now-origin)<21600000)return
  const all=book.list('snow')
  if(origin!=null)for(const o of all)if(start>o.at){
   const amount=unmelted(o,start)
   if(o.buried)for(const k of Object.keys(o.buried))o.buried[k]=Math.min(o.buried[k],amount)
   o.amount=amount;o.at=start
  }
  origin=now;melts=new WeakMap()
  for(const o of all)if(o.amount>0)snowy(o);else o.ends=o.at
 }
 function publish(m){
  if(!m?.publishWeather)return
  if(m.publishShowers){
   const list=book.at('damp',a.time)
   const rows=new Float32Array(m.memory.buffer,m.showerPort(),5*showerLimit)
   list.forEach((c,i)=>rows.set(c,5*i))
   m.publishShowers(list.length)
  }
  published=m
  const snow=book.at('snow',a.time).filter(c=>c[3]>0)
  const pack=new Float32Array(m.memory.buffer,m.snowPort(),4*snowLimit)
  snow.forEach((c,i)=>pack.set(c,4*i))
  m.publishWeather(snow.length)
  if(m.publishWaves){
   const list=book.at('wave',a.time),rows=new Float32Array(m.memory.buffer,m.wavePort(),5*waveLimit)
   list.forEach((c,i)=>rows.set(c,5*i))
   m.publishWaves(list.length)
  }
  // New ash redraws the ground out to the horizon. While a plume is still
  // falling, lay it down in a few batches, and the rest when it has cleared.
  const real=typeof performance==='undefined'?0:performance.now()
  const falling=a.clouds.some(c=>c.kind==='ash'&&!c.loft)
  if(m.ashPort&&!(falling&&real<ashNext)){
   if(falling)ashNext=real+480000
   const list=book.at('ash',a.time),film=new Float32Array(m.memory.buffer,m.ashPort(),4*ashLimit)
   list.forEach((c,i)=>film.set(c,4*i))
   m.publishAsh(list.length)
  }
 }
 function rain(x,y){
  if(shared()||globalThis.groundId)return 0
  let strength=0
  for(const c of a.clouds){
   if(!c.water)continue
   const f=c.age/c.life,d=(span(x-c.x)**2+(y-c.y)**2)/(c.r*c.r)
   if(d<1)strength=Math.max(strength,smooth(1,0,d)*smooth(.035,.22,f)*smooth(.91,.65,f)*c.yield*(.5+.12*c.power))
  }
  return sat(strength)
 }
 function snow(x,y){
  let depth=0
  for(const [u,v,r,thick] of book.at('snow',a.time)){
   const d=(span(x-u)**2+(y-v)**2)/(r*r)
   if(d<1)depth+=thick*(1-d)**2
  }
  return depth
 }
 // Use a low-discrepancy series of global evaporation samples. The air
 // crossing the coastline gets a separate local sample. No camera position
 // enters the source calculation. Only the end of a skip knows the weather
 // where the player is, so fronts and funnels wait for that.
 function sources(m,q,start,end,utc,ending){
  if(typeof skyRules!=='undefined'&&skyRules.calm)return
  const last=Math.floor(end/900)
  for(let i=a.ocean<0?last-17:Math.max(a.ocean+1,last-17);i<=last;i++){
   const n=i+18,x=left+turn*((n*.618033989+.17)%1),y=R*(Math.asin(1.85*((n*.41421356+.31)%1)-.925)-home)
   const soil=m.soilAt(x,y)
   if(soil>.075||thermal(x,y,0,utc)< -2)continue
   const [u,v]=wind(x,y,i*900)
   const shore=m.soilAt(wrap(x+6500*u),y+6500*v)>.35
   emit('ocean',x,y,0,shore?172000:93000,shore?5:2,null,i*900)
  }
  a.ocean=last
  if(!q||q.body||q.trip||!Number.isFinite(q.lon)||!Number.isFinite(q.lat))return
  const [x,y]=local(q),slot=Math.floor(end/1800)
  if(a.coast!==slot){
   a.coast=slot
   const [u,v]=wind(x,y)
   for(const d of [0,500,1800,4000]){
    const px=wrap(x-u*d),py=y-v*d
    if(m.soilAt(px,py)>.075||thermal(px,py,0,utc)< -2)continue
    emit('ocean',px,py,0,45000,4,null,Math.max(start,slot*1800));break
   }
  }
  if(!ending)return
  const kind=typeof stormKind==='function'?stormKind(q):q.climate
  const grade=typeof stormLevel==='function'?stormLevel(q,kind):3
  const forecast=kind===6&&!q.eventStorm?6:[3,4,7].includes(kind)&&(q.climate||q.frontalRain>.1)?kind:0
  const period=forecast===6?480:900
  if(forecast&&(forecast!==a.forecast||end-a.front>=period)){
   const funnel=forecast===6&&typeof alpine!=='undefined'?alpine.funnel:null
   const [u,v]=funnel||[x,y]
   const id=emit(forecast===6?'tornado':'front',u,v,m.terrainLevel(u,v),forecast===6?780:16500,grade,null,start)
   if(id&&(forecast===4||forecast===7))a.clouds.at(-1).family='Cumulonimbus'
   a.front=start
  }
  a.forecast=forecast
 }
 // Floods hand over what they lose in batches: to the ground, which becomes a
 // spring, and to rivers, which becomes a wave. Exact books are not needed.
 const seepBatch=300,spillBatch=120
 let puddle=null
 function collect(k,x,y,water,at){
  const c=a[k]??={x,y,water:0,at},w=water/(c.water+water)
  c.x=wrap(c.x+span(x-c.x)*w);c.y+=(y-c.y)*w;c.water+=water
 }
 function drink(m,q,start){
  if(m.floodAbsorbed){
   const drunk=m.floodAbsorbed(),at=m.floodSoaking?.()
   if(at){
    const v=new Float64Array(m.memory.buffer,at,4)
    if(v[0]>0)puddle=[v[2],v[3]]
   }
   // A world opened from an older save starts from what is there now.
   const gained=Math.max(0,drunk-(a.drunk??drunk))
   if(a.drunk!==drunk){a.drunk=drunk;dirty=true}
   if(gained>0){
    const [x,y]=puddle||(q&&Number.isFinite(q.lon)?local(q):[0,0])
    // Two floods far apart are two springs.
    if(a.seep&&Math.hypot(span(a.seep.x-x),a.seep.y-y)>3000)seep(m,start,clock())
    collect('seep',x,y,gained,start)
   }
  }
  const out=m.floodLeaving?.()
  if(out){
   const [water,x,y]=new Float64Array(m.memory.buffer,out,3)
   if(water>0)collect('spill',x,y,water,start)
  }
 }
 function seep(m,t,utc){
  const {x,y,water}=a.seep;delete a.seep
  const pace=h2o.shallow*change.slow(thermal(x,y,m.terrainLevel(x,y),utc))
  const list=book.list('spring'),c=list.find(c=>Math.hypot(span(c.x-x),c.y-y)<3000)
  if(!c){book.add('spring',spring(x,y,water,0,pace,t));return}
  const old=layers.kinds.get('spring').state(c,t)
  list.splice(list.indexOf(c),1)
  book.add('spring',spring(c.x,c.y,old.water+water,Math.max(0,old.vapour),pace,t))
 }
 function batches(m,t,utc){
  if(a.seep&&t-a.seep.at>=seepBatch)seep(m,t,utc)
  if(a.spill&&t-a.spill.at>=spillBatch){
   const {x,y,water,at}=a.spill;delete a.spill
   if(m.soilAt(x,y)>=.12)flood(m,x,y,water,at,1)
  }
 }
 function rise({at,x,y,r,mass},m){
  if(typeof skyRules!=='undefined'&&skyRules.calm)return
  const id=emit('ocean',x,y,m.terrainLevel(x,y),r,3,'soil',at),c=a.clouds.find(c=>c.id===id)
  if(!c)return
  a.totals.evaporated+=mass-c.mass
  Object.assign(c,{family:'Rain cloud',mass,water:mass,life:2400,yield:.87*Math.min(1,mass/cloudful)})
  Object.assign(c,position(c,at))
 }
 // Sample the plume along its trajectory at fixed world times, even
 // across a calendar jump.
 function settle(c,end){
  if(c.kind!=='ash'||c.loft)return
  c.fallen??=0
  while(c.fallen<12){
   const at=c.start+c.life*(.04+.07*c.fallen)
   if(at>end)break
   const {x,y,r}=position(c,at)
   const kg=c.dust/(14-c.fallen++)
   c.dust-=kg;a.settled+=kg
   if(kg>0&&end-at<ashLasts)book.add('ash',{x,y,r:Math.min(2000,r),at,opacity:sat(kg/52),ends:at+ashLasts})
  }
 }
 // The world clock is walked in quarter hours that begin at fixed dates, so a
 // skipped month and a watched month meet the same clouds. A longer skip plays
 // out what was under way, then the last weeks, which are all that still show.
 const mark=900,playOut=2*86400,recent=58*86400
 function step(dt,q,m=here()){
  if(!(dt>0&&Number.isFinite(dt))||globalThis.groundId||shared()||globalThis.eventWatch?.held('clouds')||!m?.soilAt)return
  load()
  const start=a.time,end=start+dt,utc=clock(),skip=dt>playOut+recent
  lastTime=q?.time
  season(utc,start,end)
  drink(m,q,start)
  // An explosion nearby blows smoke aside, and there it stays: spread wider,
  // and thinner by just as much.
  if(globalThis.shockwave?.active)for(const c of a.clouds)if(dry(c.kind)&&!c.loft){
   const [e,n,torn=0]=globalThis.shockwave.sweep(c.x,c.y,Math.max(0,c.z-c.z0),dt,natal.get(c.id))
   if(e||n){c.x0=wrap(c.x0+e);c.y0+=n}
   if(torn>0){const wide=1+.3*torn,lost=c.dust*(1-wide**-2);c.dust-=lost;a.totals.dispersed+=lost;c.r0*=wide}
  }
  for(let t=start;t<end;){
   const next=skip&&t>=start+playOut&&t<end-recent?end-recent:Math.min(end,(Math.floor(t/mark)+1)*mark)
   advance(m,q,t,next,utc-(end-next)*1000,next===end)
   t=next
  }
  // The rain the player stands in. A jump of the clock says nothing about
  // the weather in between.
  if(q&&q.rain>.1&&!q.body&&!q.trip&&!q.eventStorm&&Number.isFinite(q.lon)&&Number.isFinite(q.lat)){
   const [x,y]=local(q)
   if(!change.frozen(thermal(x,y,m.terrainLevel(x,y),utc)))soak(m,x,y,2500,-.95*q.rain*Math.expm1(-Math.min(900,dt)/600),end)
  }
  publish(m)
  dirty=true
  if(end-savedAt>=Math.max(45,dt*30))save()
 }
 function advance(m,q,start,end,utc,ending){
  a.time=end
  sources(m,q,start,end,utc,ending)
  batches(m,end,utc)
  for(const c of book.causes(start,end))rise(c,m)
  // Rain falls in the order of its dates, whichever cloud it comes from.
  const falls=[]
  for(const c of a.clouds){
   settle(c,end)
   Object.assign(c,position(c,end))
   if(c.water)for(;c.released<3;c.released++){
    const t=c.start+[.22,.46,.7][c.released]*c.life
    if(t>end)break
    falls.push([t,c,c.released])
   }
  }
  falls.sort((p,q)=>p[0]-q[0])
  for(const [t,c,n] of falls)fall(m,c,n,t,utc-(end-t)*1000)
  for(let i=a.clouds.length-1;i>=0;i--){
   const c=a.clouds[i]
   if(c.dust>0){
    const washed=-c.dust*Math.expm1(-(end-start)*rain(c.x,c.y)/130)
    a.totals.washed+=washed;c.dust-=washed
   }
   // When rain has scrubbed a dry plume below the opacity cutoff,
   // book the residue immediately and release its slot.
   if(c.age>=c.life||!c.water&&c.dust<.09*c.power||end-leaving.get(c.id)>=leaveTime)release(c)
  }
  thaw(m,end)
  book.prune(end)
 }

 // Interpolate within a batched calendar tick. The survey camera can
 // inspect the same plume from space without advancing it by a frame.
 function now(q){
  load()
  if(shared()||globalThis.groundId)return q.time
  const speed=typeof skyTime!=='undefined'?skyTime.speed:1
  return a.time+(lastTime==null||!Number.isFinite(q.time)?0:sat((q.time-lastTime)*speed))
 }
 function cloudTime(q){
  load()
  if(!shared()&&!globalThis.groundId&&!published)publish(here())
  return shared()?weatherTime(q):drift(now(q))
 }
 // Concave scalloped edges and directional light are baked once into a
 // small set of reusable density sprites. Centres stay in world space.
 const colors={
  ocean:['#a0b5ca','#fffefe'],front:['#718799','#deebfd'],tornado:['#54616f','#b4c3cb'],
  smoke:['#494447','#b8a696'],ash:['#363443','#99919b'],fallout:['#7b6f70','#e9dccd'],dust:['#9a6c45','#e3b27c']
 }
 const tiles=new Map(),bins=[{}, {}, {}, {}]
 const rand=i=>{const v=Math.sin(i*143.14+9.13)*26784;return v-Math.floor(v)}
 function tile(kind,night){
  const key=kind+night
  if(tiles.has(key))return tiles.get(key)
  const ctx=document.createElement('canvas').getContext('2d')
  ctx.canvas.width=ctx.canvas.height=128
  for(let i=0;i<90;i++){
   const a=i*2.4,d=Math.sqrt(rand(i+2))*45,r=6+rand(i+83)*14
   const x=64+d*Math.cos(a),y=64+d*Math.sin(a)
   const g=ctx.createRadialGradient(x,y,0,x,y,r)
   g.addColorStop(0,'#ffffff');g.addColorStop(.61,'#ffffffb1');g.addColorStop(1,'#ffffff00')
   ctx.globalAlpha=(.49+.5*rand(i))*(1-.57*d/50);ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r)
  }
  ctx.globalCompositeOperation='source-in';ctx.globalAlpha=1
  const g=ctx.createLinearGradient(52,12,78,106),[shade,light]=colors[kind]
  g.addColorStop(0,night?'#738599':light);g.addColorStop(1,night?'#232833':shade)
  ctx.fillStyle=g;ctx.fillRect(0,0,128,128)
  ctx.globalCompositeOperation='source-atop'
  for(let i=0;i<122;i++){
   const a=i*2.4,d=Math.sqrt(rand(i+2))*45,r=5+rand(i+83)*13
   const x=64+d*Math.cos(a),y=64+d*Math.sin(a)
   const lit=ctx.createRadialGradient(x-r*.24,y-r*.3,0,x,y,r)
   lit.addColorStop(0,night?'#b4cdee':'#fffefa')
   lit.addColorStop(.6,night?'#46556e5a':light+'85')
   lit.addColorStop(.85,shade+'ad');lit.addColorStop(1,shade+'00')
   ctx.globalAlpha=.34*(1-y/150)
   ctx.fillStyle=lit;ctx.fillRect(x-r,y-r,2*r,2*r)
  }
  tiles.set(key,ctx.canvas)
  return ctx.canvas
 }
 // East, north and up from the eye, or nothing for a place whose top is
 // below the horizon.
 function offset(p,x,y,z,eye,top=z){
  // Spherical ENU with the actual geographic longitude. Use the ground
  // chart's east scale for close shots (native walking metres).
  const lat=home+y/R,lon=west+x/east-p.lon
  const ct=Math.cos(lat),st=Math.sin(lat),cp=Math.cos(p.lat),sp=Math.sin(p.lat)
  const u=ct*Math.sin(lon),v=ct*Math.cos(lon),cos=st*sp+v*cp
  const h=p.h+eye
  const e=(R+z)*u,n=(R+z)*(st*cp-v*sp),up=(R+z)*cos-R-h
  const distance=Math.hypot(e,n,up)
  if(distance>Math.sqrt(Math.max(0,h*(2*R+h)))+Math.sqrt(Math.max(0,top*(2*R+top))))return
  const close=smooth(6800,1000,distance)
  let dx=e
  if(close>0){
   const scale=p.walk?1:p.chartEast??Math.max(.175,cp)/Math.cos(home)
   dx+=(span(x-(p.lon-west)*east)*scale-e)*close
  }
  return [dx,n,up]
 }
 const geographic=(x,y)=>[home+y/R,west+x/east]
 function project(p,x,y,z,eye){
  const v=offset(p,x,y,z,eye)
  if(!v)return
  const [dx,n,up]=v,d=p.shoulder||[0,0,0]
  const dot=v=>v[0]*(dx-d[0])+v[1]*(n-d[1])+v[2]*(up-d[2])
  return [dot(p.basis[0]),dot(p.basis[1]),dot(p.basis[2])]
 }
 let aimed=null
 const spread=(at,half,full)=>Math.min(full,at+2*half)-Math.max(0,at)
 const covered=(c,W,H)=>spread(c.left-c.width,c.width,W)*spread(c.top-c.height,c.height,H)
 // Smoke widens as it ages, so each of its cards covers more. Draw it from
 // fewer cards then, each a little denser, and it costs no more than a fresh
 // plume. Cards ease out one after another as the smoke grows.
 function thin(cards,W,H){
  const area=new Map()
  for(const c of cards)if(dry(c.kind))area.set(c.c,(area.get(c.c)||0)+covered(c,W,H)/(W*H))
  let all=0
  for(const v of area.values())all+=Math.min(v,plumeShare)
  if(!all)return
  const room=Math.min(1,smokeShare/all)
  for(let n=cards.length-1;n>=0;n--){
   const c=cards[n]
   if(!area.has(c.c))continue
   const keep=room*Math.min(1,plumeShare/area.get(c.c))
   if(keep===1)continue
   const stay=sat((keep*1.15-(c.i*7%18+.5)/18)/.15)
   c.shade=stay*(1-(1-Math.min(.95,c.shade))**(1/keep))
   if(c.shade<=.008)cards.splice(n,1)
  }
 }
 // Smoke lies on the land under it. A hill lifts it and a valley lets it down,
 // instead of cutting through a level sheet. The land under a card is asked
 // for again only every few seconds, because smoke is slow.
 const footings=new Map()
 function footing(c,i,x,y,bottom,age){
  if(bottom>6000||c.loft)return 0
  let list=footings.get(c.id)
  if(!list){if(footings.size>47)footings.clear();footings.set(c.id,list=[])}
  const old=list[i]
  if(old&&Math.abs(age-old[0])<3)return old[1]
  const z=Math.max(0,here()?.terrainLevel?.(wrap(x),y)??0)
  list[i]=[age+i%5*.4,z]
  return z
 }
 // The everyday sky is no event. A card without a cloud belongs to a storm
 // that the globe shows.
 function report(cards){
  const atlas=globalThis.eventAtlas
  if(!atlas?.drew)return
  let puffs=0,storm=0
  for(const {c} of cards)if(!c)storm++;else if(c.source==='soil'||c.kind!=='ocean'&&c.kind!=='front')puffs++
  if(puffs)atlas.drew('clouds',{puffs})
  if(storm)atlas.drew(s.eventStorm?'strikes':'storm',{puffs:storm})
 }
 // The sheets suit the globe. On the ground, `loose` hands over the puffs
 // themselves, each with its own distance, for hills to hide (puffs.js).
 function layer(p,w,h,loose){
  aimed=null
  load()
  const god=!!p.godSurvey
  if(globalThis.eventWatch?.held('clouds')||p.body||!god&&!p.film&&(p.mirror||p.tune)||p.swim||!p.basis||shared()||globalThis.groundId||
     p.noClouds&&!god||typeof trials!=='undefined'&&trials.noClouds)return
  const t=now(p),night=p.sun?.[2]<-.04
  const size=Math.min(1,820/w,480/h),W=Math.round(w*size),H=Math.round(h*size)
  const eye=p.h<8200&&typeof alpine!=='undefined'?(p.anchor??alpine.height(p))*smooth(8200,4750,p.h):0
  // Seen from space an event keeps at least this size, in pixels.
  const speck=god?1.5*smooth(4e6,1.5e6,p.h):0,cards=[]
  const scanning=globalThis.fieldPhone?.active
  let packet
  function card(kind,x,y,z,r,opacity,flat,i,least=0){
   if(opacity<.009)return
   const pos=project(p,x,y,z,eye)
   if(!pos||pos[2]<=.12)return
   const [u,v,d]=pos,k=H/(p.fov*d),left=W/2+u*k,top=H/2-v*k
   const width=Math.max(least,r*k),height=width*flat
   if(width<.7||left+width<0||top+height<0||left-width>=W||top-height>=H)return
   const shade=opacity*smooth(.04,.5,d/r)*smooth(.7,2,width)
   if(scanning&&shade>.035&&(!aimed||d<aimed.depth)&&
      ((left-W/2)/width)**2+((top-H/2)/height)**2<.55)
    aimed={pose:p,cloud:packet,depth:d,width:W,height:H}
   if(shade>.008)cards.push({kind,left,top,width,height,shade,d,i,least,c:packet})
  }
  for(const c of a.clouds){
   const wet=c.kind==='front'||c.kind==='ocean'||c.kind==='tornado'
   // The Clouds button of God mode clears the weather, never the smoke.
   if(wet&&(p.noClouds||p.fairClouds||p.weather[0]<-.95&&!god||typeof skyRules!=='undefined'&&skyRules.calm))continue
   const {x,y,z,r,age}=position(c,t),life=age/c.life
   const delayed=c.loft?0:c.kind==='fallout'?(god?0:34):wet?0:3
   const behind=wet?0:globalThis.worldEvents?.shrouds?.(c.x0,c.y0,c.kind==='fallout'||c.source==='meteor')||0
   const opacity=smooth(delayed,delayed+(c.loft?1.6:god&&!wet?3:wet?18:22),age)*(god?.85:1)*(1-.92*behind)*
    (wet?.42*Math.sqrt(sat(c.water/c.mass))*smooth(1,.62,life)*smooth(1.55,.5,life):veil(c,age))*
    (leaving.has(c.id)?1-sat((t-leaving.get(c.id))/leaveTime):1)
   if(opacity<.01)continue
   const [px,py]=local(p),dist=Math.hypot(span(px-x),py-y)*Math.max(.2,Math.cos(p.lat))
   const horizon=Math.sqrt(2*R*Math.max(0,p.h+eye))+Math.sqrt(2*R*(z+1600))
   if(dist>horizon+2*r)continue
   packet=c
   const count=18
   const vertical=Math.min(1,.18+Math.abs(p.basis[2][2]))
   const tower=c.family?.startsWith('Cumulonimbus')
   const flat=vertical+(1-vertical)*Math.min(1,2400/r)
   for(let i=0;i<count;i++){
    // A dry plume breaks into wisps. Each card has its own end, so a plume
    // that has spread wide is drawn from fewer cards than a fresh one.
    const wisp=wet||c.loft?1:smooth(1,.72,life+.22*rand(3*i+c.id)*smooth(.1,.6,life))
    if(wisp<.02)continue
    const phi=i*2.4+c.id,rad=r*Math.sqrt((i+.5)/count)
    const dz=(rand(i+c.id)-(tower?.1:.24))*(tower?Math.min(8700,r*1.8):Math.min(.67*r,1900))
    // The heavy underside of smoke sags as it cools.
    const sag=wet||c.loft?0:.55*Math.max(0,.6-rand(i+c.id))*Math.min(r,2600)*smooth(.1,.9,life)
    const drift=(.22*age)*(rad/r-.6)
    const u=x+1.1*rad*Math.cos(phi)+c.vx*drift,v=y+.68*rad*Math.sin(phi)+c.vy*drift
    const size=r*(.49+.36*rand(i)),level=z+dz-sag,floor=wet?0:footing(c,i,u,v,level-size,age)+.3*Math.min(size,1500)
    card(c.kind,wrap(u),v,Math.max(floor,level),size,opacity*wisp*(.51+.48*rand(i+1)),flat,i,wet?0:speck)
   }
  }
  if(!loose&&globalThis.farEffects?.seen(p)){
   packet=undefined
   const add=(kind,x,y,z,r,opacity,flat,i)=>card(kind,wrap(x),y,z,r,opacity,flat,i,speck)
   farEffects.storms(add)
   if(typeof gpuRender==='undefined'||!gpuRender)farEffects.mushrooms(add)
  }
  if(aimed){
   aimed.cards=cards.length
   aimed.cloud={...aimed.cloud,...position(aimed.cloud,t)}
  }
  thin(cards,W,H)
  visible=cards.length
  report(cards)
  if(!cards.length)return
  if(loose)return cards.map(c=>[c.d,c.left/W,c.top/H,c.width/W,c.height/H,c.shade,tile(c.kind,night)])
  // From above, smoke and storms stay on top of the weather around them.
  const bin=c=>c.d>4400?0:c.d>660?1:c.d>64?2:3,deck=c=>+(god&&!c.least)
  cards.sort((a,b)=>bin(a)-bin(b)||deck(b)-deck(a)||b.d-a.d)
  // Keep nearby trees, hills and buildings in front using the surface
  // renderer's own depth texture, without a depth readback on WebGL.
  // A card costs by the area it covers. Under a large plume dozens of them
  // fill the view, so draw that soft sky smaller to stay within the budget. Whole
  // steps keep the canvases from being replaced every frame.
  const area=cards.reduce((n,c)=>n+covered(c,W,H),0)
  const fit=Math.max(.3,Math.min(1,Math.floor(10*Math.sqrt(fillLimit/area))/10)),cw=Math.ceil(W*fit),ch=Math.ceil(H*fit)
  const layers=[]
  let last=-1,ctx
  for(const c of cards){
   const i=bin(c)
   if(i!==last){
    last=i
    ctx=bins[i].ctx??=document.createElement('canvas').getContext('2d')
    const canvas=ctx.canvas
    if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch}
    ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,cw,ch);ctx.setTransform(cw/W,0,0,ch/H,0,0)
    layers.push({canvas,inverse:0})
   }
   layers.at(-1).inverse=Math.max(layers.at(-1).inverse,1/Math.max(.1,c.d*.83))
   ctx.globalAlpha=c.shade
   ctx.drawImage(tile(c.kind,night),c.left-c.width,c.top-c.height,c.width*2,c.height*2)
  }
  return layers
 }
 function airborne(ctx,p,w,h,alpha){
  if(alpha>=1)return
  const layers=layer(p,w,h)
  if(layers){
   ctx.save();ctx.globalAlpha=1-alpha
   for(const l of layers)ctx.drawImage(l.canvas,0,0,w,h)
   ctx.restore()
  }
  if(alpha<.5)globalThis.farEffects?.glow(ctx,p,w,h)
 }
 // The surface camera can cross the lower deck before the globe shader
 // takes over. Resolve nearby eddies against the atlas at the camera and
 // feather the intervening whiteout over both sides of the deck.
 function lens(ctx,p,w,h){
  if(p.body||p.walk&&p.h<10||p.mirror||p.tune||p.swim||p.noClouds||p.godSurvey||
     p.weather[0]<-.95||p.h>5800||!p.basis||!Number.isFinite(p.time))return
  const wet=p.weather[1],d=p.cloudTime??p.time
  const inside=smooth(1800,2550,p.h)*smooth(5700,4550,p.h)
  ctx.save()
  if(inside>0){
   const u=R*p.lon-16*d,v=R*p.lat-5*d
   const mass=(here()?.frontAt?.(u,v)??.4)+.56*p.weather[0]
   const density=inside*smooth(.18,.65,mass)*(.79+.21*Math.sin(v*.002+u*.00075+p.h*.003))
   if(density>.002){
    const night=p.sun?.[2]<-.04
    ctx.globalAlpha=density*.44;ctx.fillStyle=night?'#374967':wet>.36?'#8194aa':'#eaf5ff'
    ctx.fillRect(0,0,w,h)
    // World-locked small eddies slide past the eye at descent speed.
    const [x,y]=local(p),pitch=380
    const eye=typeof alpine!=='undefined'?alpine.height(p)*smooth(8200,4750,p.h):0
    const dx=d*16*Math.cos(home),dy=d*5
    const ox=Math.round((x-dx)/pitch),oy=Math.round((y-dy)/pitch),oz=Math.round((p.h+eye)/pitch)
    for(let i=ox-1;i<=ox+1;i++)for(let j=oy-1;j<=oy+1;j++)for(let k=oz-1;k<=oz+1;k++){
     const site=i*17+j*183+k*773
     const pos=project(p,(i+.48*rand(site))*pitch+dx,(j+.48*rand(site+1))*pitch+dy,(k+.4*rand(site+2))*pitch,eye)
     if(!pos||pos[2]<40)continue
     const [a,b,c]=pos,f=h/(p.fov*c),r=290*f
     const strength=smooth(40,180,c)*smooth(570,310,Math.hypot(...pos))
     if(strength<=0)continue
     ctx.globalAlpha=.36*density*strength
     ctx.drawImage(tile(wet>.35?'front':'ocean',night),w/2+f*a-r,h/2-f*b-r,2*r,2*r)
    }
   }
  }
  // Sparse sliding beads on a visor; no flashing, fixed HUD coordinates
  // remain unobstructed and the horizon stays legible in heavy weather.
  const strength=wet*smooth(4750,3000,p.h)
  if(strength>.04&&p.h>12){
   for(let i=0;i<6;i++){
    const tick=p.time*(.38+.3*rand(i+31))+i*.721
    const f=tick%1,q=i+Math.floor(tick)*31
    const x=w*(.05+.9*rand(q+6)+.016*f*f),y=h*(.04+.75*rand(q+27)+.15*f*f)
    const r=Math.max(2,h*(.0034+.0061*rand(q+68)))
    ctx.save();ctx.translate(x,y);ctx.rotate(-.105);ctx.scale(r,r*(1+.66*f))
    ctx.globalAlpha=smooth(0,.14,f)*smooth(1,.67,f)*Math.sqrt(strength)
    const g=ctx.createRadialGradient(-.23,-.24,.05,0,0,1)
    g.addColorStop(0,'#e1f5ff16');g.addColorStop(.67,'#1a3d621c');g.addColorStop(.94,'#12283c63');g.addColorStop(1,'#c9eafa25')
    ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,1,0,Math.PI*2);ctx.fill()
    ctx.strokeStyle='#faffffce';ctx.lineWidth=.18;ctx.beginPath();ctx.arc(0,0,.74,3.5,4.62);ctx.stroke()
    ctx.strokeStyle='#d8edff92';ctx.beginPath();ctx.arc(0,0,.84,.66,2.06);ctx.stroke()
    ctx.restore()
   }
  }
  ctx.restore()
 }
 // Up to 48 weather packets. Report each active effect once, excluding
 // background cloud cover, future emissions and settled deposits.
 // times holds how long each kind has been up and when its last one clears.
 function appendActivity(labels,times){
  for(const c of a.clouds){
   if(c.start>a.time||!c.dust||c.loft)continue
   const name=c.kind==='smoke'?'Smoke':c.kind==='ash'?'Volcanic ash':c.kind==='fallout'?'Blast plume':''
   if(!name)continue
   if(!labels.includes(name))labels.push(name)
   const age=a.time-c.start,old=times?.get(name)
   times?.set(name,{gone:Math.max(age,old?.gone||0),left:Math.max(c.life-age,old?.left||0)})
  }
  if(running().length)labels.push('Runoff')
 }
 // Rivers that are still taking in runoff. The wave itself goes on downstream.
 function running(){return book.list('wave').filter(o=>a.time>=o.at&&a.time-o.at<waveLasts(o)).map(o=>({x:o.x,y:o.y,r:o.r,start:o.at,left:o.at+waveLasts(o)-a.time}))}
 return {appendActivity,veil,get active(){return a.clouds.length},
  get timing(){
   const list=a.clouds.filter(c=>c.kind!=='ocean'&&c.kind!=='front'&&c.start<=a.time)
   return list.length?{gone:Math.max(...list.map(c=>a.time-c.start)),left:Math.max(...list.map(c=>c.life-a.time+c.start))}:null
  },
  // Sea clouds are the everyday sky. Only these come from an event.
  get drifting(){return a.clouds.filter(c=>c.kind!=='ocean'&&c.kind!=='front').length},get runoffSites(){return running()},get aimed(){return aimed},impactSnow,emit,nudge,burn,cancel,entrain,sweep,step,wind,rain,snow,layer,offset,geographic,airborne,lens,cloudTime,time:now,save,valid,
  state(){load();return {...a,caps:snowRows(),deposits:book.list('ash').map(o=>({...o})),layers:JSON.parse(JSON.stringify(book)),visible}}}
})()
