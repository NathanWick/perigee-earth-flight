// Monotonic world time. A year need not allocate 31 million simulation
// ticks. Plants integrate across calendar days and remember their water.
// Append only. These indices also identify the native seed and plant models.
// Keep the save limit and the native publication buffer in step.
const bedLimit=4096
// Name, days, color, depth (m), lateral radius (m), water draw, tolerated load.
// Use the mature footprint for planning so a sowing preview stays valid as
// the bed grows. The last three values are game balance, not agronomic data.
const cropList=[
 ['Radish',     30,'f9486f',.39,.24, .50,.38],
 ['Tomato',     60,'ef5037',.73,.62,1.35,.22],
 ['Sunflower',  75,'ffcb34',.96,.50,1.05,.30],
 ['Carrot',     70,'ff8530',.51,.23, .48,.40],
 ['Lettuce',    38,'a5de5a',.24,.30, .80,.26],
 ['Corn',       90,'ffc332',.89,.50,1.10,.40],
 ['Beet',       55,'99314b',.43,.28, .65,.32],
 ['Onion',      90,'e5ab60',.28,.22, .45,.42],
 ['Garlic',    110,'fff2ca',.37,.22, .45,.40],
 ['Turnip',     48,'c882ca',.44,.30, .70,.30],
 ['Potato',     80,'c8955e',.57,.42, .90,.27],
 ['Yam',       100,'be6956',.73,.55,1.00,.25],
 ['Pepper',     70,'f33628',.60,.42, .90,.26],
 ['Eggplant',   85,'8547af',.74,.54,1.10,.22],
 ['Cucumber',   50,'62bb58',.46,.63,1.30,.20],
 ['Pumpkin',   105,'fd8b23',.87,.85,1.50,.16],
 ['Melon',      82,'62aa55',.68,.76,1.40,.18],
 ['Squash',     55,'ffd74d',.62,.70,1.30,.20],
 ['Pea',        58,'95ce45',.51,.29, .60,.42],
 ['Bean',       52,'519d3c',.58,.34, .70,.38],
 ['Strawberry', 65,'ff374d',.28,.33, .80,.32],
 ['Blueberry', 120,'7194ff',.40,.64,1.20,.24],
 ['Daisy',      50,'fffbeb',.35,.27, .45,.46],
 ['Poppy',      62,'f64f38',.45,.30, .50,.44]
]
const cropRoots=cropList.map(([,,,,radius,draw,tolerance])=>({radius,draw,tolerance}))
const rootCell=2*Math.max(...cropRoots.map(r=>r.radius))
globalThis.worldContent?.seedCatalog?.(cropList)
function gardenModel(m,initial,utc){
 const day=86400000,climate=globalThis.worldClimate
 let epoch=utc==null?Date.UTC(2020,0,1):utc-(initial?.days||0)*day
 const crops=cropList
 const status=['Healthy','Thirsty','Beetles','Blight','Sunburn','Dead','Cold stress','Low light']
 const stages=['Seed','Sprout','Young','Growing','Flowering','Harvest','Stubble']
 const plots=initial?.plots?.map(p=>({...p}))||[],basket=crops.map((_,i)=>initial?.basket?.[i]??0)
 let days=initial?.days??0
 function publish(){
  climate?.publish(m,epoch+days*day)
  if(m&&typeof forge!=='undefined'&&forge.redate&&m===alpine?.hydro?.())forge.redate(Math.floor(days))
  else m?.natureDate?.(Math.floor(days))
 }
 function rebase(ms){epoch=ms-days*day;publish()}
 publish()
 const sat=x=>Math.min(1,Math.max(0,x))
 const profile=type=>globalThis.worldContent?.profile?.('crop',type)
 const conditionsAt=(p,wet=p.wet,d=days)=>climate?.at(p.x,p.y,p.z,wet,epoch+d*day)
 const sunlight=(p,d=days)=>conditionsAt(p,p.wet,d)?.noon??1
 const efficiency=(p,c)=>c?climate.suitability(profile(p.type),c):1
 const date=d=>new Date(epoch+day*d).toISOString().slice(0,10)
 // The halo is a root footprint, not an exclusion zone. Only a tap on
 // the seed itself selects it. Inspection uses a wider nearest-centre ray.
 function find(x,y,r=.105){
  let best
  for(const p of plots){
   const d=Math.hypot(x-p.x,y-p.y)
   if(d<r){r=d;best=p}
  }
  return best
 }
 // Index mature footprints when the bed changes. Compare live identities,
 // not just the count (grazing and undo can swap two live plots).
 const live=p=>!p.picked&&p.issue!==5
 let layout,members=[]
 function rootLayout(){
  if(layout&&members.length===plots.length&&plots.every((p,i)=>members[i]===(live(p)?p:null)))return layout
  const previous=members
  members=plots.map(p=>live(p)?p:null)
  const cells=new Map(),beds=new Map()
  const key=(x,y)=>x*40000000+y
  const cell=x=>Math.floor(x/rootCell)
  for(const p of members)if(p){
   const id=key(cell(p.x),cell(p.y))
   if(!cells.has(id))cells.set(id,[])
   cells.get(id).push(p)
  }
  // A neighbour contributes its own draw, weighted by squared overlap.
  // Apply tolerance once to the sum so many small overlaps can add up.
  function measure(x,y,type,self){
   const {radius,tolerance}=cropRoots[type],cx=cell(x),cy=cell(y)
   let load=0,count=0
   for(let u=cx-1;u<=cx+1;u++)for(let v=cy-1;v<=cy+1;v++){
    const group=cells.get(key(u,v))
    if(group)for(const q of group){
     if(q===self)continue
     const other=cropRoots[q.type],reach=radius+other.radius
     const d2=(x-q.x)**2+(y-q.y)**2
     if(d2>=reach*reach)continue
     load+=other.draw*(1-Math.sqrt(d2)/reach)**2
     count++
    }
   }
   const cost=Math.max(0,load-tolerance)
   return {radius,count,cost,share:1/(1+cost)}
  }
  // A changed footprint can only affect its cell and the eight adjacent
  // cells. Keep the other measurements when planting a row or harvesting.
  const changed=new Set()
  function invalidate(p){
   const x=cell(p.x),y=cell(p.y)
   for(let u=x-1;u<=x+1;u++)for(let v=y-1;v<=y+1;v++)changed.add(key(u,v))
  }
  if(layout)for(let i=0;i<Math.max(previous.length,members.length);i++){
   if(previous[i]===members[i])continue
   if(previous[i])invalidate(previous[i])
   if(members[i])invalidate(members[i])
  }
  for(const [id,group] of cells){
   const reuse=layout&&!changed.has(id)
   for(const p of group)beds.set(p,reuse?layout.beds.get(p):measure(p.x,p.y,p.type,p))
  }
  layout={beds,measure}
  return layout
 }
 function rootSpace(x,y,self,type=self?.type??0){
  const {beds,measure}=rootLayout()
  if(self?.x===x&&self.y===y&&beds.has(self))return beds.get(self)
  return measure(x,y,type,self)
 }
 function competition(x,y,self,type){return rootSpace(x,y,self,type).cost}
 function stage(p){return p.picked?6:p.g>=1?5:p.g>=.72?4:p.g>=.38?3:p.g>=.17?2:p.g>=.04?1:0}
 function plant(x,y,type){
  if(!Number.isFinite(x)||!Number.isFinite(y)||!Number.isInteger(type)||!crops[type])return false
  const prev=find(x,y)
  if(prev&&!prev.picked&&prev.issue!==5)return false
  if(m.waterDepth(x,y)>.02||m.soilAt(x,y)<.93||m.modified(Math.floor(x),Math.floor(y))||m.shaftAt(x,y))return false
  const z=m.terrainLevel(x,y)
  // Recycle the oldest stubble before a dead plant. Never evict a living crop.
  const spent=prev||(plots.length>=bedLimit&&(plots.find(p=>p.picked)||plots.find(p=>p.issue===5)))
  if(!spent&&plots.length>=bedLimit)return false
  const key=Math.imul(Math.round(x*16),73856093)^Math.imul(Math.round(y*16),19349663)^Math.imul(type+1,83492791)
  const damage=.08*(Math.imul(key^(key>>>16),0x7feb352d)>>>0)/4294967296
  const p={type,x,y,z,born:days,g:0,wet:m.rootWetness(x,y,z),damage,issue:0,ripe:-1,picked:false}
  if(spent)plots.splice(plots.indexOf(spent),1)
  plots.push(p)
  return p
 }
 function harvest(p){
  if(!p||p.picked||p.issue===5||p.g<1)return 0
  const amount=p.damage<.22?3:p.damage<.55?2:1
  p.picked=true;basket[p.type]+=amount
  return amount
 }
 function advance(delta){
  if(!(delta>0))return
  const until=Math.min(102632,days+delta),began=days
  // Terrain is unchanged during a time jump. Sample it once per bed,
  // then recompute root competition on days when a neighbour dies.
  const conditions=plots.map(p=>{
   if(p.picked||p.issue===5)return
   const z=m.terrainLevel(p.x,p.y),depth=m.waterDepth(p.x,p.y)
   if(Math.abs(z-depth-p.z)>.65){p.issue=5;p.cause='Ground disturbance';return}
   const rain=globalThis.atmosphere?.rain?.(p.x,p.y)??0
   // A river stays. The rain in the ground runs out while the days go by.
   const wet=m.rootWetness(p.x,p.y,p.z),near=m.waterReach?.(p.x,p.y,p.z)??wet
   return {depth,near,rain,soaked:wet>near?wet:0,lasts:(m.soilLasts?.(p.x,p.y)??86400)/86400,tilled:m.tilled?.(Math.floor(p.x),Math.floor(p.y)),traits:profile(p.type)}
  })
  const startDay=Math.floor((epoch+days*day)/day),startAge=Math.floor(days)
  while(days<until){
   // Once there is no live crop, even a century jump is constant cost.
   if(!plots.some(p=>!p.picked&&p.issue!==5)){days=until;break}
   // Split at solar midnights, independent of when a world was created.
   const {beds}=rootLayout(),d=days,solarDay=Math.floor((epoch+d*day)/day)
   const next=Math.min(until,Math.floor(d)+1,solarDay+1-epoch/day),step=next-d
   if(!(step>0)){days=Math.min(until,d+1e-9);continue}
   for(const [i,p] of plots.entries()){
    if(p.picked||p.issue===5)continue
    const {depth,near,rain,soaked,lasts,tilled,traits}=conditions[i],since=d-began
    const showers=rain*Math.min(1,Math.max(0,1/48-since)/step)
    const ground=soaked&&soaked*Math.exp(-since/lasts)*-Math.expm1(-step/lasts)*lasts/step
    const target=Math.max(near,showers,ground)*beds.get(p).share
    const length=crops[p.type][1]
    const k=target>p.wet?(tilled?.34:.55):2.6
    const avg=target+(p.wet-target)*(-Math.expm1(-step/k))*k/step
    p.wet=target+(p.wet-target)*Math.exp(-step/k)
    const c=conditionsAt(p,avg,d+step*.5)
    const efficiency=c?climate.suitability(traits,c):1
    const bugs=Math.abs(31*p.x+13*p.y+solarDay+p.type*5)%37<3
    const [low,,high]=traits?.temperature||[0,18,41]
    const cold=c&&(c.ice||c.barren||c.temperature<=Math.max(0,low))
    p.issue=depth>.03?3:cold?6:c?.temperature>=high?4:avg<.23?(c?.sun>.91?4:1):
     c?.sun<.18?7:bugs?2:0
    const stress=[0,.065,.018,.19,.095,0,.062,.027][p.issue]
    p.damage=sat(p.damage+step*(stress||.023-.039*efficiency))
    const gain=step*sat((avg-.18)/(tilled?.42:.49))*(p.issue===3?0:efficiency)/length
    if(p.ripe<0&&p.g+gain>=1-1e-8){p.ripe=next;p.g=1}
    else p.g=sat(p.g+gain)
    if(p.damage>=1||p.ripe>=0&&next-p.ripe>=14||next-p.born>length*3){
     p.cause=p.damage>=1?['Poor growth','Drought','Beetles','Flooding','Heat','Dead','Cold','Low light'][p.issue]:'Old age'
     p.issue=5
    }
   }
   days=next
  }
  if(startAge!==Math.floor(days)||startDay!==Math.floor((epoch+days*day)/day))publish()
 }
 function snapshot(){return {days,plots:plots.map(p=>({...p})),basket:basket.slice()}}
 return {advance,rebase,conditionsAt,efficiency,sunlight,find,rootSpace,rootLayout,competition,plant,harvest,snapshot,crops,plots,basket,stages,status,stage,date,get days(){return days}}
}
function checkGarden(data){
 if(data==null)return
 const within=(n,a,b)=>Number.isFinite(n)&&n>=a&&n<=b
 if(!within(data.days,0,102632)||!Array.isArray(data.basket)||![3,cropList.length].includes(data.basket.length)||
  data.basket.some(n=>!Number.isSafeInteger(n)||n<0)||!Array.isArray(data.plots)||data.plots.length>bedLimit||
  data.plots.some(p=>!p||![p.type,p.issue].every(Number.isInteger)||!within(p.x,-30000000,30000000)||
   !within(p.y,-16000000,16000000)||!within(p.z,-30000,30000)||!within(p.type,0,data.basket.length-1)||!within(p.issue,0,7)||
   !within(p.born,0,data.days)||!within(p.ripe,-1,data.days)||typeof p.picked!=='boolean'||(p.grazed!=null&&typeof p.grazed!=='boolean')||
   ![p.damage,p.wet,p.g].every(n=>within(n,0,1))))throw Error('Invalid garden record')
}
globalThis.garden=(()=>{
 const packets=cropList.map(([name,days,color],i)=>{
  if(i<3)return $('seed'+name)
  const b=document.createElement('button')
  b.id='seed'+name
  const shape=[
   '<path d="M13 17Q36 6 35 23L19 45Z"/>',
   '<circle cx="13" cy="25" r="10"/><circle cx="32" cy="23" r="11"/><circle cx="22" cy="16" r="12"/><path fill="#568438" d="M5 28 24 41 43 27Q41 46 24 46T5 28"/>',
   '<ellipse cx="24" cy="21" rx="11" ry="19"/><path d="M2 21Q20 22 24 39Q28 16 44 12Q39 45 24 46T2 21" fill="#68b355"/>',
   ...Array(4).fill('<path d="M24 45C20 37 4 36 8 22Q12 15 24 12Q46 19 39 32Q36 38 24 45Z"/>'),
   ...Array(2).fill('<ellipse cx="24" cy="26" rx="20" ry="13" transform="rotate(-30 24 26)"/><path d="M17 25h2m5 5h2m1-12h2" stroke="#734027" stroke-width="3"/>'),
   '<path d="M24 16Q4 8 7 27T24 42Q41 47 42 26T24 16"/>',
   '<path d="M25 14Q30 32 9 27Q4 46 24 44Q42 41 37 15Z"/>',
   '<rect x="15" y="9" width="18" height="37" rx="9" transform="rotate(22 24 24)"/>',
   ...Array(3).fill('<ellipse cx="24" cy="28" rx="21" ry="16"/><ellipse cx="24" cy="28" rx="10" ry="16" stroke="#71341660" stroke-width="3"/>'),
   ...Array(2).fill('<path d="M37 8Q16 11 4 44Q42 42 37 8"/><g fill="#e0ee88"><circle cx="29" cy="19" r="4"/><circle cx="22" cy="27" r="4"/><circle cx="15" cy="35" r="4"/></g>'),
   '<path d="M23 45Q-11 12 24 14Q60 13 23 45"/><path stroke="#fff0a8" stroke-width="2" d="M16 21v3m8 7v3m7-14v3"/>',
   '<circle cx="15" cy="25" r="11"/><circle cx="33" cy="24" r="11"/><circle cx="24" cy="35" r="11" stroke="#3d4175"/>',
   ...Array(2).fill('<g transform="translate(24 24)">'+Array.from({length:8},(_,i)=>'<ellipse cy="-12" rx="7" ry="11" transform="rotate('+45*i+')"/>').join('')+'<circle r="9" fill="'+(i===22?'#efa91e':'#502532')+'"/></g>')
  ][i-3]
  b.title=name+' · '+days+' days'
  b.innerHTML='<svg viewBox="0 0 48 48"><g fill="#'+color+'">'+(i<22?'<path fill="#8bda5c" d="M24 18Q8 16 9 4Q20 4 23 12Q28 0 40 4Q37 17 24 18"/>':'')+shape+'</g><ellipse cx="17" cy="22" rx="4" ry="2.4" fill="#ffffff66"/></svg><span>'+name+'</span>'
  $('seedPacks').append(b)
  return b
 })
 const farmWheel=createActionDial($('farmDial'),$('farmPlant'))
 const groups=[
  ['Roots',[3,0,6,7,8,9,10,11]],
  ['Veggies',[1,4,5,12,13]],
  ['Vines',[15,14,16,17]],
  ['Berries',[20,21]],
  ['Pods',[18,19]],
  ['Flowers',[2,22,23]]
 ]
 const categories=groups.map(([name,indices],i)=>{
  const b=document.createElement('button')
  b.id='seeds'+name
  showDialCenter(b,packets[indices[0]],name)
  b.onclick=()=>arrange(i+1)
  $('seedPacks').append(b)
  return b
 })
 let walking=null,tilling=true,page=-1,browseTimer,held
 function arrange(n=-1){
  clearTimeout(browseTimer)
  held=null;page=n
  const actions=[$('farmSeeds'),$('farmTill')]
  const picks=n<0?actions:n===0?categories:groups[n-1][1].map(i=>packets[i])
  for(const b of [...actions,...categories,...packets])b.hidden=!picks.includes(b)
  $('packetPage').hidden=n<0
  $('packetPage').textContent=n<=0?'Seeds':'Seeds  ›  '+groups[n-1][0]
  farmWheel.arrange(picks)
  if(n<0){
   const seeds=$('farmSeeds'),enter=seeds.onpointerenter,leave=seeds.onpointerleave
   seeds.onpointerenter=e=>{
    enter(e)
    if(!walking&&e.pointerType==='mouse')browseTimer=setTimeout(()=>{if(showing&&page<0)arrange(0)},420)
   }
   seeds.onpointerleave=()=>{clearTimeout(browseTimer);leave()}
  }
  center()
  if(walking)trail.refreshBelt?.()
  // The dial's Back button names its key, and B has another job in here.
  else if(showing)globalThis.godMode?.guide?.()
 }
 function center(){
  const hoe=tilling&&page<0
  showDialCenter($('farmPlant'),hoe?$('farmTill'):packets[selected],hoe?'Till':cropList[selected][0],page>=0?'Back':verb)
  $('farmTill').setAttribute('aria-pressed',String(tilling))
  $('farmSeeds').setAttribute('aria-pressed',String(!tilling))
  $('farmPlant').disabled=page<0&&!point
 }
 let model,seconds=0,selected=0,rate=1,point=null,showing=false,verb='Prepare'
 arrange()
 const tick=()=>model??=gardenModel(alpine.hydro(),undefined,skyTime.utc)
 // Consume the previous frame's grazing marks before snapshots, time
 // changes or republishing. A slot belongs to that exact plot, even if
 // a bed got cleared or the player moved during the frame.
 const published=[]
 let bufferMesh
 function collectBites(){
  if(!published.length)return
  const a=new Float32Array(bufferMesh.memory.buffer,bufferMesh.cropData(),1+8*bedLimit)
  for(let i=0;i<published.length;i++)if(a[5+8*i]===-2){
   const bed=published[i]
   bed.grazed=bed.picked=true
   a[5+8*i]=-1
  }
 }
 function restore(data){
  checkGarden(data);published.length=0
  model=gardenModel(alpine.hydro(),data,skyTime.utc)
  globalThis.wildlifeClock?.restore(data?.wildlife,model.days)
  seconds=0;showPace(skyTime.speed);point=null
 }
 const cost=(id,work)=>globalThis.eventAtlas?eventAtlas.charge(id,work):work()
 function flush(){
  if(!seconds)return
  const before=tick().days,elapsed=seconds;seconds=0
  collectBites()
  cost('clouds',()=>globalThis.atmosphere?.step?.(elapsed,s,alpine.hydro()))
  model.advance(elapsed/86400)
  globalThis.wildlifeClock?.observe(model.days,model.days-before)
 }
 // Movement stays on the real input step. Biology can batch subsecond
 // intervals, but an active event must see every fraction immediately.
 function pass(dt,jump=false){
  cost('crossroads',()=>globalThis.crossroads?.step(s,dt))
  if(room||!(dt>0))return
  tick()
  if(jump)alpine.jumpWater?.(dt)
  cost('strikes',()=>globalThis.worldEvents?.step(s,dt,jump))
  cost('strikes',()=>globalThis.shockwave?.step(s,dt,jump))
  cost('wildfire',()=>globalThis.wildfire?.step(s,dt,jump))
  cost('clouds',()=>globalThis.atmosphere?.sweep?.(s,alpine.hydro(),dt))
  seconds+=dt
  if(seconds>=1||jump)flush()
 }
 function snapshot(){
  collectBites();flush()
  return {...tick().snapshot(),wildlife:globalThis.wildlifeClock?.snapshot()}
 }
 let decadeUntil=0
 const jumps={hour:1/24,day:1,week:7,month:30,twoMonths:60,decade:3652.425}
 const speeds={clockStop:0,clockSlow:.5,clockNormal:1,clockDouble:2,clockQuad:4,clockMinute:60,clockHour:360,clockTen:600,clockFast:1440,clockSixty:3600,clockRush:86400}
 function stamp(){
  const c=globalThis.worldClimate?.calendar()
  return c?c.weekday.slice(0,3)+' '+c.time+' · '+c.season+' · Day '+c.dayOfYear:tick().date(tick().days)
 }
 const paceLabel=()=>rate===0?'Paused':rate===60?'1 min/sec':rate===360?'1 hr/10 sec':rate===1440?'1 day/min':rate===86400?'1 day/sec':rate+'×'
 function showPace(n){
  rate=n
  const badge=$('timePace')
  badge.hidden=n===1||!!room
  if(!badge.hidden)badge.textContent='Time · '+paceLabel()+'  ↺'
 }
 function pace(n){skyTime.set(skyTime.utc,n,false,true);showPace(n)}
 $('timePace').onclick=()=>pace(1)
 // A backwards date correction changes the solar epoch, never resurrects
 // dead crops, reverses a terrain edit or subtracts biological age.
 function adjust(elapsed){
  if(room)return
  showPace(skyTime.speed)
  if(elapsed>0)pass(elapsed,true)
  else if(elapsed<0){flush();tick().rebase(skyTime.utc)}
 }
 function clock(action,quiet=false){
  if(room)return notify('Change time in solo play')
  if(Object.hasOwn(speeds,action)){
   pace(speeds[action])
   if(!quiet)notify('Time · '+paceLabel())
   return
  }
  if(!Object.hasOwn(jumps,action))return
  if(action==='decade'&&performance.now()>=decadeUntil){
   decadeUntil=performance.now()+7000
   return notify('Crops and wildlife will age · Choose +10 years again')
  }
  decadeUntil=0
  const amount=Math.min(jumps[action],102632-tick().days,(Date.UTC(2301,0)-1-skyTime.utc)/86400000)
  if(amount<=0)return notify('End of calendar')
  skyTime.set(skyTime.utc+amount*86400000,rate,false,true)
  pass(amount*86400,true)
  if(!alpine.settlingWater)globalThis.worlds?.auto?.()
  notify(stamp())
 }
 function elapse(dt,compressed=false){
  if(!(dt>0))return
  if(!room)tick()
  const delta=skyTime.update?.(dt,compressed)??dt*rate
  if(!room&&skyTime.update&&rate!==skyTime.speed)showPace(skyTime.speed)
  pass(delta)
 }
 function draw(m,p,x,y){
  if(!m.cropData)return
  // Always day shows a high sun over any hour. Animals get the physical
  // sun, plus the one on screen, so a herd in daylight is not asleep.
  // A shared clock can advance without stepping the solo garden.
  if(room)globalThis.worldClimate?.publish?.(m)
  if(m.habitatLight&&globalThis.worldClimate&&p.solar&&Number.isFinite(p.lat)){
   m.habitatLight(globalThis.worldClimate.solarHeight(p.lat,p.solar.hour))
   m.shownLight?.(skyRules.dayLock&&Number.isFinite(p.sun?.[2])?p.sun[2]:2)
  }
  globalThis.wildlifeClock?.signs(m)
  collectBites();published.length=0;bufferMesh=m
  const a=new Float32Array(m.memory.buffer,m.cropData(),1+8*bedLimit)
  a[0]=0
  if(room||(p.body||0)!==(globalThis.groundId||0)||p.h>180||!model)return
  for(const plot of model.plots){
   // The saved plot exists from the moment the stroke succeeds. Reveal
   // its mesh on contact so there is never a second seed under the throw.
   if(walking?.sow?.bed===plot&&s.time-walking.sow.start<.46*.86)continue
   if(plot.picked||Math.abs(plot.x-x)>175||Math.abs(plot.y-y)>175)continue
   published.push(plot)
   const {type,g,picked,z,issue,wet}=plot
   a.set([plot.x,plot.y,z,wet,picked?-1:g,type,issue,Math.sin(plot.x*2.56+plot.y)*3],1+8*a[0]++)
  }
 }
 // The map and the ground tool use one panel, clock and plot list.
 function leave(){
  if(!walking)return
  const old=walking;walking=null;held=null
  old.parent.insertBefore($('farmPanel'),old.next)
  $('seedKit').hidden=true
  setup(false)
  trail.refreshBelt?.()
 }
 // Direct tool selection is idempotent. A packet is its own equipped
 // item even though both use the same soil query and survey.
 function onFoot(packet=false){
  if(walking){
   if(packet){chooseSeed(selected);arrange(0)}
   else $('farmTill').onclick()
   return
  }
  if(room||!s.walk||(s.body||0)!==(globalThis.groundId||0)||s.swim||s.riding||s.rover||s.climb||s.skydive||s.trip||
     fieldcraft.placing||fieldcraft.seated||fieldcraft.joining||globalThis.fieldItems?.busy)
   return notify('Garden on Earth in solo play · Finish placing first')
  const bar=$('farmPanel')
  walking={actor:s,parent:bar.parentNode,next:bar.nextSibling}
  fieldcraft.releaseAxe();fieldcraft.stow?.();trail.stopBeam();giants.releaseAim?.()
  if(document.pointerLockElement)document.exitPointerLock()
  walking.stroke=-1
  walking.equipped=walking.seedsAt=s.time
  $('seedKit').append(bar);$('seedKit').hidden=false
  tilling=!packet
  verb=packet?'Plant':'Prepare'
  setup(true)
  if(packet)arrange(0)
  update(0)
 }
 function update(dt,elapsed=dt,compressed=false){
  collectBites();elapse(elapsed,compressed)
  if(!walking)return
  if(s!==walking.actor||!s.walk||(s.body||0)!==(globalThis.groundId||0)||s.swim||s.riding||s.rover||s.climb||s.skydive||s.trip||panel||fieldcraft.placing){
   leave();return
  }
  const hit=fieldcraft.inspect(s.wings?110:6,s.third?walking.camera:null)
  const valid=hit&&Math.abs(hit.z-alpine.hydro().terrainLevel(hit.i,hit.j))<.35
  // Keep the actual point under the cursor, including between metre nodes.
  inspect(hit?.i,hit?.j,valid?0:Infinity,true,dt,notify)
  if(held&&s.time>=held.next&&page<0){
   held.next=s.time+.46
   if(!held.started){held.started=true;work(true)}
   else if(point){
    const crop=tick().find(point.x,point.y)
    if(!crop||crop.picked)work(true,true)
   }
  }
  $('seedGuide').textContent=typeof pad!=='undefined'&&pad.using?pad.legend(page>=0?'D-pad Choose · A Select · B Back':tilling?'RT Till · LT + R Seeds':'RT Plant · LT + R Seeds'):
    (page>=0?'Arrows · Enter · Esc':tilling?'Q Seeds · Click to till':'Q Seeds · Click to plant')
 }
 // A free pointer can also drag the camera. Wait for a deliberate
 // hold or a completed tap before the first stroke in that mode.
 function press(source,delay=false){
  if(!walking||page>=0||held?.source===source)return
  if(!delay&&trail.autoEquip?.())return trail.press(source)
  held={source,next:s.time+(delay?.32:.46),started:!delay}
  if(!delay)work(true)
 }
 function release(source,tap=false){
  if(!held||source&&source!==held.source)return
  const pending=!held.started;held=null
  if(tap&&pending){
   if(trail.autoEquip?.()){trail.press(source);trail.stopBeam(source);fieldcraft.releaseAxe(source)}
   else work(true)
  }
 }
 globalThis.addEventListener?.('keyup',e=>{if(e.code==='KeyX')release('key')})
 globalThis.addEventListener?.('blur',()=>release())
 globalThis.addEventListener?.('pointercancel',()=>release('pointer'))
 globalThis.addEventListener?.('pointerup',()=>release('pointer'))
 function groundKey(k){
  if(!walking)return false
  if(k==='KeyJ')onFoot()
  else if(k==='Escape'){if(!back())leave()}
  else if(k==='KeyX'&&!s.wings)press('key')
  else if(dialKey(k))return true
  else if(k==='KeyQ')arrange(page<0?0:-1)
  else{
   if(/^Digit|^Key[ZE]/.test(k)||k==='Tab')leave()
   return false
  }
  return true
 }
 function groundPad(edge,aiming,x,y,dt){
  if(edge[11])trail.assess()
  else if(edge[1]&&(!s.wings||aiming)){if(!back())leave()}
  else if(edge[7])press('pad')
  else if(edge[0]&&!aiming&&page<0&&!farmWheel.focused)leap()
  else navigate(edge,aiming?x:0,aiming?y:0,dt)
 }
 // A shallow survey of the same water columns the roots drink from.
 // Cache world-space readings, not screen points, so looking around is free.
 function survey(ctx,p,x,y,m){
  const span=.65,ix=Math.round(point.x/span),iy=Math.round(point.y/span)
  const cache=walking.samples??=new Map(),now=s.time
  const eye=alpine.height(p)+p.h
  const project=(u,v,z)=>pointInView(p,u-x,v-y,z-eye)
  // Keep overlapping samples when the footprint slides. Rebuilding the
  // entire survey every few strides flashed a blank patch in first person.
  if(cache.size>230)for(const [key,p] of cache){
   if(Math.abs(ix-p.a)>6||Math.abs(iy-p.b)>6)cache.delete(key)
  }
  let budget=6,probe
  ctx.save()
  for(let i=-5;i<=5;i++)for(let j=-5;j<=5;j++){
   const r2=i*i+j*j
   if(r2>26)continue
   const a=ix+i,b=iy+j,u=a*span,v=b*span,key=a+','+b
   let sample=cache.get(key)
   if(budget&&(!sample||now-sample.at>.52)){
    const z=m.terrainLevel(u,v)
    sample={a,b,z,wet:m.waterDepth(u,v)>.025?0:m.rootWetness(u,v,z),at:now,born:sample?.born??now}
    cache.set(key,sample);budget--
   }
   if(!sample||sample.wet<.025)continue
   const q=project(u,v,sample.z+.025)
   if(!q||q[0]<-H||q[0]>W+H||q[1]<-H||q[1]>H*2)continue
   const [cx,cy,k]=q,size=Math.min(H,k)*span*1.12
   const edge=Math.hypot(u-point.x,v-point.y)/(span*5)
   const fade=Math.min(1,(now-sample.born)/.22)*Math.max(0,1-edge*edge)*Math.max(0,Math.min(1,3-2*k/H))
   if(fade<=0)continue
   ctx.save();ctx.translate(cx,cy);ctx.scale(size,size*Math.max(.13,Math.min(1,k*(eye-sample.z)*p.fov/H)))
   const glow=ctx.createRadialGradient(0,0,0,0,0,1)
   glow.addColorStop(0,'#9248f9');glow.addColorStop(1,'#ac64ff00')
   ctx.globalAlpha=.51*sample.wet*fade;ctx.fillStyle=glow
   ctx.fillRect(-1,-1,2,2);ctx.restore()
  }
  // Root-zone section perpendicular to the view. The centre probe is
  // always exactly at the cursor, including on a sloped bank.
  const row=walking.section??={samples:[],next:0}
  // Measure the cursor immediately and stagger the neighbouring columns.
  // Only probe the outer columns again when stale or after a change of aim.
  for(const i of [4,row.next,(row.next+1)%9]){
   const u=point.x+.29*(i-4)*Math.cos(s.yaw),v=point.y-.29*(i-4)*Math.sin(s.yaw)
   const prev=row.samples[i]
   if(prev&&now-prev.at<.28&&Math.hypot(u-prev.u,v-prev.v)<(i===4?.03:.13))continue
   const z=m.terrainLevel(u,v)
   row.samples[i]={u,v,z,at:now,values:[0,.33,.67,1].map(d=>m.rootWetness(u,v,z-d))}
  }
  row.next=(row.next+2)%9
  for(const [i,sample] of row.samples.entries()){
   if(!sample)continue
   const {u,v,z,values}=sample
   if(Math.hypot(u-point.x,v-point.y)>1.35)continue
   const start=project(u,v,z),end=project(u,v,z-1)
   if(!start||!end)continue
   const tone=ctx.createLinearGradient(...start.slice(0,2),...end.slice(0,2))
   values.forEach((w,j)=>tone.addColorStop(j/3,'rgba(150,'+Math.round(157-81*w)+',255,'+(.10+.90*w)+')'))
   ctx.globalAlpha=i===4?.95:.71;ctx.strokeStyle=ctx.fillStyle=tone
   ctx.lineCap='round';ctx.lineWidth=i===4?3:1
   ctx.beginPath();ctx.moveTo(start[0],start[1]);ctx.lineTo(end[0],end[1]);ctx.stroke()
   ctx.beginPath();ctx.arc(end[0],end[1],i===4?3:1.8,0,Math.PI*2);ctx.fill()
   if(i===4)probe=values[3]
  }
  ctx.restore()
  return probe
 }
 // The simulation stores a water demand footprint, not individual root
 // segments. Grow a deterministic illustration inside that footprint.
 function nearbyRoots(m){
  if(!m.rootSites)return []
  const {x,y}=point,old=walking.roots,revision=m.contactStamp()
  if(old&&old.revision===revision&&s.time-old.time<.36&&Math.hypot(x-old.x,y-old.y)<.6)return old.list
  // Copy the short-lived shared site buffer before another tool reuses it.
  const a=new Float32Array(m.memory.buffer,m.rootSites(x,y,+(typeof festive!=='undefined'&&festive)),1+768*8)
  const plants=[],grass=[],seen=new Set(),level=m.terrainLevel(x,y)
  for(let j=0;j<a[0];j++){
   const k=1+8*j,type=a[k],u=a[k+3],v=a[k+4],h=a[k+6],d=Math.hypot(x-u,y-v)
   if(type===2||type===3||d>(type===6?1.8:4.9))continue
   const key=u+'/'+v
   if(seen.has(key))continue
   seen.add(key)
   const tiny=type===6,tree=type<=1
   const r=tiny?.13:tree?Math.min(2.65,.79+h*.2):Math.min(.95,.25+h*.43)
   const z=tiny?a[k+5]:m.terrainLevel(u,v)
   if(!Number.isFinite(z)||Math.abs(z-level)>5)continue
   const group=tiny?grass:plants
   group.push({x:u,y:v,z,d,r,depth:tiny?.17:tree?r*.77:r*.84,g:1,wild:true,tiny,tree})
  }
  const nearest=(a,b)=>a.d-b.d
  const list=plants.sort(nearest).slice(0,12).concat(grass.sort(nearest).slice(0,20))
  walking.roots={x,y,time:s.time,revision,list}
  return list
 }
 function roots(ctx,p,x,y,m,g){
  const bed=g.plots.filter(a=>!a.picked&&a.issue!==5&&Math.hypot(point.x-a.x,point.y-a.y)<3.8)
   .sort((a,b)=>Math.hypot(a.x-point.x,a.y-point.y)-Math.hypot(b.x-point.x,b.y-point.y)).slice(0,24)
  bed.push(...nearbyRoots(m))
  if(!bed.length)return
  const eye=alpine.height(p)+p.h
  const project=(u,v,z)=>pointInView(p,u-x,v-y,z-eye)
  const {beds}=g.rootLayout()
  const radius=a=>a.r??beds.get(a).radius*Math.sqrt(a.g)
  ctx.save();ctx.lineCap='round';ctx.lineJoin='round'
  for(const a of bed){
   if(a.g<.003)continue
   const z=a.z??m.terrainLevel(a.x,a.y),tip=project(a.x,a.y,z)
   if(!tip||tip[2]>H||tip[0]<-H||tip[0]>W+H)continue
   const r=radius(a),depth=a.depth??cropList[a.type][3]*Math.sqrt(a.g)
   const neighbours=a.wild||!beds.get(a).cost?[]:bed.filter(b=>!b.wild&&b!==a&&Math.hypot(b.x-a.x,b.y-a.y)<r+radius(b))
   const seed=a.x*17.1+a.y*9.4
   const root=(t,angle,len,drop)=>project(a.x+Math.cos(angle)*len,a.y+Math.sin(angle)*len,z-depth*(t+drop))
   function draw(u,v,w,width,shared){
    if(!u||!v||!w)return
    if(a.tree){
     // Follow the quadratic with a taper from a woody buttress to a fine tip.
     const start=width*1.6
     let last=u
     for(let i=1;i<=6;i++){
      const t=i/6,h=1-t
      const next=[0,1].map(j=>h*h*u[j]+2*t*h*v[j]+t*t*w[j])
      const size=start*(.13+.87*h)
      ctx.beginPath();ctx.moveTo(...last.slice(0,2));ctx.lineTo(...next)
      ctx.lineWidth=size+1.7;ctx.strokeStyle='#3e2857';ctx.stroke()
      ctx.lineWidth=size;ctx.strokeStyle='#dec5ff';ctx.stroke()
      last=next
     }
     return
    }
    ctx.beginPath();ctx.moveTo(u[0],u[1]);ctx.quadraticCurveTo(v[0],v[1],w[0],w[1])
    ctx.lineWidth=width+1.6;ctx.strokeStyle='#40200dc0';ctx.stroke()
    ctx.lineWidth=width+(shared?.9:0);ctx.strokeStyle=a.wild?'#e7d7ff':shared?'#ff6358':'#ffecbc';ctx.stroke()
   }
   ctx.globalAlpha=a.tiny?.46:a.wild?.78:1
   const size=a.tree?Math.max(2.6,Math.min(13,tip[2]*.039*r)):a.tiny?.65:Math.max(.85,Math.min(2.7,tip[2]*.009*(a.r||1)))
   draw(tip,root(.53,seed,.06*r,0),root(1,seed+2,.09*r,0),size*(a.type===0?2.3:1.4),false)
   for(let j=0;j<(a.tiny?3:3+Math.floor(a.g*5));j++){
    const angle=seed+j*2.4,t=.08+.054*j
    const len=r*(1-.64*t),delta=.16+.24*(.5+.5*Math.sin(angle*3))
    const shared=neighbours.some(b=>Math.hypot(a.x+len*Math.cos(angle)-b.x,a.y+len*Math.sin(angle)-b.y)<radius(b))
    const u=root(t,angle,0,0),v=root(t,angle+.25,len*.82,.04),w=root(t,angle,len,delta)
    draw(u,v,w,size,shared)
    if(u&&v&&w&&!a.tiny&&a.g>.14){
     const fork=[(u[0]+2*v[0]+w[0])/4,(u[1]+2*v[1]+w[1])/4]
     draw(fork,root(t,angle-.06,len*.53,.21),root(t,angle-.18,len*.75,delta+.11),size*.61,shared)
    }
   }
  }
  ctx.restore()
 }
 // Render to a reusable transparent layer at the scene's resolution.
 // The surface renderer clips this layer to the visible soil fragments.
 function soilLayer(p,w,h){
  if(!walking||!p.walk||p.mirror||p.godSurvey||(p.body||0)!==(globalThis.groundId||0))return
  walking.camera=p
  if(!point)return
  const canvas=walking.layer??=document.createElement('canvas')
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  const brush=canvas.getContext('2d')
  brush.setTransform(w/W,0,0,h/H,0,0)
  brush.clearRect(0,0,W,H)
  aim(p,brush)
  return canvas
 }
 function aim(p,ctx){
  const [x,y]=alpine.local(p),m=alpine.hydro(),g=tick(),plot=g.find(point.x,point.y)
  const at=plot&&!plot.picked&&plot.issue!==5?plot:point
  const probe=survey(ctx,p,x,y,m)
  roots(ctx,p,x,y,m,g)
  const label=probe==null?'':'1 m deep · '+Math.round(probe*100)+'%'
  if($('rootMeter').textContent!==label)$('rootMeter').textContent=label
  if(walking)globalThis.instruments?.gardenAim(p,at,m,tilling,probe,ctx)
  const {cost:crowded,radius}=g.rootSpace(at.x,at.y,at,selected)
  ctx.save();ctx.beginPath()
  for(let i=0;i<=24;i++){
   const a=i*Math.PI/12,u=at.x+radius*Math.sin(a),v=at.y+radius*Math.cos(a)
   const q=pointInView(p,u-x,v-y,m.terrainLevel(u,v)+.025-alpine.height(p)-p.h)
   if(!q){ctx.restore();return}
   ctx.lineTo(q[0],q[1])
  }
  ctx.fillStyle=crowded?'#ff70811f':'#c0ffaa15';ctx.fill();ctx.lineWidth=2;ctx.strokeStyle=crowded?'#ff8277':'#bcffba';ctx.stroke();ctx.restore()
 }
 function setup(enabled){
  showing=enabled;point=null;$('rootMeter').textContent=''
  $('farmPanel').hidden=!enabled
  arrange()
 }
 function densityText(space){
  if(!space.count)return 'Full root space'
  const nearby=space.count+(space.count===1?' neighbor':' neighbors')
  return nearby+(space.cost?' · Water share '+(space.share>=.995?'>99':Math.round(100*space.share))+'%':' · Room to grow')
 }
 function inspect(x,y,h,ready,dt,say){
  if(!showing)return
  const g=tick(),m=alpine.hydro()
  if(!walking)elapse(dt)
  point=ready&&h<=110?{x,y,say}:null
  if(!point&&$('rootMeter').textContent)$('rootMeter').textContent=''
  const p=point&&g.find(x,y),z=point&&(p?.z??m.terrainLevel(x,y))
  const wet=point?Math.max(m.rootWetness(p?.x??x,p?.y??y,z),globalThis.atmosphere?.rain?.(x,y)??0):0
  const site=point&&globalThis.worldClimate?.at(x,y,z,wet)
  const advice=site?.ice?'Permanent ice':site?.barren?'Barren ground':site?.temperature<=0?'Frozen soil':wet>.44?'Good soil':'Needs water'
  const text=(id,v)=>{if($(id).textContent!==v)$(id).textContent=v}
  packets.forEach((b,i)=>{
   const on=String(i===selected)
   if(b.getAttribute('aria-pressed')!==on)b.setAttribute('aria-pressed',on)
  })
  const at=p&&!p.picked&&p.issue!==5?p:point
  const space=at&&g.rootSpace(at.x,at.y,at,selected)
  const worked=point&&m.tilled?.(Math.floor(x),Math.floor(y))
  verb=p&&!p.picked?p.issue===5?'Clear':p.g===1?'Harvest':'Inspect':tilling?worked?'Prepared':'Prepare':'Plant'
  center()
  text('farmStatus',!point?(walking?(s.wings?'Aim at soil · 110 m':'Aim at soil · 6 m'):'Zoom below 110 m to garden'):
   Math.round(wet*100)+'% soil · '+(site?Math.round(site.temperature)+' °C · ':'')+(p?.grazed?'Grazed · Replant':p?g.crops[p.type][0]+' · '+g.stages[g.stage(p)]+(p.picked?'':' · '+g.status[p.issue]+' · '+Math.floor(g.days-p.born)+'d'):
    m.waterDepth(x,y)>.02?'Under water':(worked?'Tilled · ':'')+advice)+(space.count&&m.waterDepth(x,y)<=.02?' · '+densityText(space):''))
  $('farmMoist').style.setProperty('--water',Math.round(wet*100)+'%')
 }
 function track(){
  if(!model?.plots.length||room)return false
  const hit=fieldcraft.inspect(s.wings?110:9,walking?.camera),plot=hit&&model.find(hit.i,hit.j,.75)
  if(plot&&Math.abs(plot.z-hit.z)<1)return check(plot,model)
  return false
 }
 function check(p,g){
  return fieldCheck.open('crop/'+p.x+'/'+p.y,()=>g===model&&g.plots.includes(p)?{x:p.x,y:p.y,z:p.z+.12+p.g*.32}:null,()=>{

  const soil=Math.max(alpine.hydro().rootWetness(p.x,p.y,p.z),globalThis.atmosphere?.rain?.(p.x,p.y)??0)
  const pct=n=>Math.round(n*100)+'%'
  const state=p.grazed?'Grazed':p.picked?'Harvested':p.issue===5?(p.cause?'Dead · '+p.cause:'Dead'):p.wet<.23&&p.issue===0?'Thirsty':g.status[p.issue]
  const space=!p.picked&&p.issue!==5&&g.rootSpace(p.x,p.y,p)
  const tip=!space?'Replant':p.issue===6?'Needs warmer soil':p.issue===7?'Wait for more light':p.issue===3?'Drain standing water':soil<.23?'Bring water closer':soil*space.share<.23?'Give roots more room':p.wet<.23?'Let roots soak':p.g>=1?'Ready to harvest':'Keep growing'
  const picture=document.createElement('canvas')
  picture.width=208;picture.height=164
  const c=picture.getContext('2d')
  c.translate(104,132)
  function oval(x,y,w,h,a,color){
   c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,a,0,Math.PI*2);c.fill()
  }
  oval(0,3,86,16,0,'#563d30');oval(0,0,82,11,0,'#b27b4c')
  const limp=p.issue===5||p.wet<.23||p.issue===4||p.issue>=6,dead=p.issue===5
  const green=dead?'#895336':limp?'#dba757':p.issue===3?'#8c9751':'#72df93'
  const h=p.picked?12:limp?35:50+51*p.g
  c.fillStyle=green;c.fillRect(-4,-h,8,h)
  if(!p.picked){
   for(const side of [-1,1]){
    oval(30*side,-h*.7+(limp?12:-12),35,15,side*(limp?.48:-.45),green)
    if(p.issue===2)oval(34*side,-h*.7-12,6,5,0,'#6b3726')
   }
   if(p.g>.38&&!dead){
    if([2,22,23].includes(p.type))for(let i=0;i<9;i++)oval(24*Math.sin(i*.698),-h+24*Math.cos(i*.698),10,18,-i*.698,'#ffca52')
    oval(0,[0,3,6,7,8,9,10,11].includes(p.type)?-4:-h,19,19,0,p.type===2?'#8a451c':'#'+cropList[p.type][2])
   }
  }
  const soilRate=alpine.hydro().tilled?.(Math.floor(p.x),Math.floor(p.y))?.42:.49
  const season=g.conditionsAt(p),pace=Math.min(1,(p.wet-.18)/soilRate)*g.efficiency(p,season)
  const ready=p.picked||p.issue===5?'':p.g>=1?'Ripe since '+g.date(p.ripe):pace>0&&p.issue!==3?'Est. harvest '+g.date(g.days+(1-p.g)*g.crops[p.type][1]/pace):'Growth stalled'
  const sun=g.sunlight(p)
  return {kind:'Plant',title:g.crops[p.type][0],state:state+' · '+tip,picture,meters:[
   ['growth','Growth',p.g,g.stages[g.stage(p)],'neutral'],
   ['water','Root moisture',p.wet,'Soil now · '+pct(soil),p.issue===3?0:p.wet],
   ['sun','Daily sun',season?.sun??sun,season?season.hours.toFixed(1)+' h · '+Math.round(season.temperature)+' °C':'Seasonal exposure',p.issue===4?0:'neutral'],
   ['health','Health',p.issue===5?0:1-p.damage]],
   details:['Planted '+g.date(p.born),Math.floor(g.days-p.born)+'d old',ready,space?densityText(space):'Roots inactive']}
  })
 }
 let siteRevision=0
 function impact(x,y,r,token){
  if(!model||room||globalThis.groundId)return
  collectBites()
  for(const p of model.plots){
   if(p.picked||Math.hypot(x-p.x,y-p.y)>=r)continue
   p.picked=true;p.impact=token;siteRevision++
  }
 }
 function undoImpact(token){
  if(!model||room||globalThis.groundId)return
  for(const p of model.plots)if(p.impact===token){
   p.picked=false;delete p.impact;siteRevision++
  }
 }
 function work(inspectOnly=false,repeating=false){
  collectBites()
  if(!point||!showing||room||page>=0)return
  const {x,y,say}=point,g=tick(),p=g.find(x,y)
  if(walking&&p&&!p.picked&&(inspectOnly||p.issue!==5&&p.g<1))return check(p,g)
  if(p&&p.issue===5&&!p.picked){g.plots.splice(g.plots.indexOf(p),1);say('Bed cleared')}
  else if(p&&!p.picked){
   const n=g.harvest(p)
   if(!n)return say('Planted '+g.date(p.born)+' · '+Math.round(p.g*100)+'% grown')
   say('Harvested '+n+' · '+g.crops[p.type][0])
   fieldcraft.reachTo?.([x,y,alpine.hydro().terrainLevel(x,y)+.25])
  }else if(tilling){
   const m=alpine.hydro(),u=Math.floor(x),v=Math.floor(y)
   // Reuse the original one-square save operation for each dry patch.
   // A partly overlapping stroke must still prepare the unworked rim.
   let changed=false
   for(const [i,j] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]]){
    if(m.tilled(u+i,v+j)||Math.abs(m.terrainLevel(u+i,v+j)-m.terrainLevel(u,v))>.65)continue
    if(forge.till(u+i+.5,v+j+.5))changed=true
   }
   if(!changed)return !repeating&&say(m.tilled(u,v)?'Soil ready · Choose Seeds':'Aim at exposed soil')
   globalThis.lessons?.mark('till')
   if(!repeating)say('Soil prepared · Choose Seeds')
  }else{
   const bed=g.plant(x,y,selected)
   if(!bed)return !repeating&&say(g.plots.length>=bedLimit&&!g.plots.some(p=>p.picked||p.issue===5)?'4096 crops growing · Harvest to plant more':'Aim at exposed soil')
   globalThis.lessons?.mark('plant')
   if(walking)walking.sow={bed,start:s.time}
   if(!repeating)say(g.crops[selected][0]+' planted')
  }
  siteRevision++
  if(walking)walking.stroke=s.time
  trailSound('latch',1.35);globalThis.worlds?.auto?.()
 }
 function chooseSeed(i){
  if(walking&&(tilling||i!==selected)){walking.seedsAt=s.time;walking.sow=null}
  selected=i;tilling=false;verb='Plant';arrange()
  if(walking)update(0)
 }
 function back(){if(page<0)return false;arrange(page>0?0:-1);return true}
 packets.forEach((b,i)=>b.onclick=()=>chooseSeed(i))
 $('farmTill').onclick=()=>{
  if(walking&&!tilling){walking.equipped=s.time;walking.sow=null;walking.stroke=-1}
  tilling=true;verb='Prepare';arrange()}
 $('farmSeeds').onclick=()=>arrange(0)
 $('farmPlant').onclick=()=>{if(!back())work()}
 function food(){
  if(!model||room)return
  const i=model.basket.findIndex(n=>n>0)
  if(i<0)return
  return {name:'Harvest',art:packets[i].querySelector('svg').outerHTML,note:'Eat '+cropList[i][0]+' · '+model.basket[i]+' left',choose:()=>{
   if(room||!model?.basket[i])return
   model.basket[i]--;trail.eat();notify('Ate '+cropList[i][0]);globalThis.worlds?.auto?.()
  }}
 }
 function navigate(edge,x=0,y=0,dt=0){
  return farmWheel.input(edge,x,y,dt)
 }
 function dialKey(k){
  return farmWheel.key(k)
 }
 $('seedDone').onclick=leave
 function packetArt(i){return packets[i].querySelector?.('svg')?.outerHTML}
 function seedMenu(close){
  const choices=seeds()
  return {name:'Seeds',art:packetArt(selected),note:'Choose a seed to plant',children:groups.map(([name,ids])=>({
   name,art:packetArt(ids[0]),children:ids.map(i=>({...choices[i],note:'Equip seeds',choose(){close();choices[i].choose()}}))
  }))}
 }
 function seeds(){
  return cropList.map(([name],i)=>({name,art:packetArt(i),section:'Garden · Seeds',tags:'plant crop farm',choose:()=>{
   if(!walking)onFoot(true)
   if(walking)chooseSeed(i)
  }}))
 }
 function hands(c){
  if(!walking)return
  alpine.hydro().hoeLift?.((s.time-walking.equipped)/.23,(s.time-walking.seedsAt)/.27)
  const sow=walking.sow,start=tilling?walking.stroke:sow?.start??-1
  c[180]=c[182]=0;c[248]=15;c[249]=Math.min(1,Math.max(0,(s.time-start)/.46));c[250]=tilling?-1:selected
  if(sow&&c[249]<1){
   const [x,y]=alpine.local(s)
   alpine.hydro().seedAim(sow.bed.x-x,sow.bed.y-y,sow.bed.z)
  }
 }
 return {impact,undoImpact,get siteRevision(){return siteRevision},beds:()=>room?[]:model?.plots||[],seeds,seedMenu,get sowing(){return !!walking&&!tilling},get seedName(){return cropList[selected][0]},get packet(){return {name:cropList[selected][0],art:packetArt(selected)}},food,press,release,back,track,hands,key:dialKey,get days(){return tick().days+seconds/86400},clock,adjust,elapse,get clockBlocked(){return !!room},clockSteps:Object.keys(speeds),get stamp(){return stamp()},get speed(){return paceLabel()},get calendar(){return stamp()+' · '+paceLabel()},activeRate:key=>speeds[key]===rate,onFoot,leave,update,groundKey,groundPad,soilLayer,get walking(){return !!walking},get choosing(){return page>=0},setup,pass,inspect,work,draw,pad:navigate,snapshot,restore,validate:checkGarden}
})()
