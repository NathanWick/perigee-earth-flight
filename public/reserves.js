// Each entry is a real view in the continuous Earth height field.
// [name, subtitle, east, north, heading, downward angle, featured species]
const reserves=[
 ['Pinecrest Green','Gilbert, Arizona · Village & zoo',0,0,0,-.163,[0,1,10]],
 ['Ember Canyon','Sandstone · River overlook',-3516,0,-.85,.45,[20,8,24]],
 ['Rosewater Delta','Wetlands · Flamingo colony',3576,0,1.05,.105,[17,18,42,73]],
 ['Sungrass Plains','Savanna · Elephant families',0,-3618,0,.025,[13,14,15,16]],
 ['Frostcut Gorge','Glacier · Ice cliffs',35,3600,-.65,.43,[4,107,127]],
 ['Thunder Prairie','Grassland · Bison migration',-3600,-3633,0,.055,[2,7,21]],
 ['Amberwood','Autumn forest · Monarchs',3600,3594,0,.04,[1,3,23]],
 ['Mirage Springs','Dunes · Camel oasis',3600,-3690,0,.055,[19,135,136]],
 ['Fern Ravine','Rainforest · Macaw flocks',-3591,3594,-.34,.01,[22,44,25]],
 ['Pearl Lagoon','Sharks · Octopuses · Reef fish',7200,0,0,.12,[27,28,31,33,35]]
]
function reservePoint(i){
 const [, ,x,y,yaw,tilt]=reserves[i]
 const q=home()
 if(!i)return q
 setGeo(q,HOME_LAT+y/R,HOME_LON+x/(R*Math.cos(HOME_LAT)),yaw,0)
 q.tilt=tilt
 const pad={...q}
 displace(pad,-12*Math.sin(yaw),-12*Math.cos(yaw))
 q.ship={lat:pad.lat,lon:pad.lon,yaw}
 return q
}
function visitReserve(i){
 if(s.homing||s.trip){notify('Finish the current flight first');return}
 arriveEarth(reservePoint(i),reserves[i][0]+' · Q for field guide')
}
function arriveEarth(q,message){
 // Fast travel leaves any vehicle and its cargo where the driver stepped out.
 if(s.rover&&typeof buggy!=='undefined')buggy.toggle()
 keepShip(q,s)
 q.time=s.time;q.climate=s.climate;q.cover=s.cover;q.rain=s.rain;q.charge=s.charge
 q.visited=true
 pendingFlight=null;openPanel('');s=q;firstPerson=true;joyX=joyY=0
 if((q.body||0)!==(globalThis.groundId||0)&&!room)return globalThis.worlds?.changeBody?.()
 forge.settle(q);displays();notify(message)
}
function stopExploring(){searchTicket++}
function listReserves(){
 stopExploring()
 const river=$('scout').querySelector?.('[data-explore="river"]')
 if(river)river.textContent='Riverbank · '+riverStyle()
 $('scoutStatus').textContent='Serene view compares ten panoramas and turns you toward the best outlook.'
 const mask=scanMask|journalMask
 const available=species.map((_,i)=>i).filter(i=>globalThis.worldContent?.speciesEnabled?.(i)!==false)
 $('drawerTag').textContent='EARTH  /  '+available.filter(i=>logged(i)).length+' OF '+available.length+' SPECIES'
 $('trails').replaceChildren(...[9,3,1,2,5,8,6,7,4,0].map(i=>{
  const [name,desc,x,y,,,group]=reserves[i]
  const card=document.createElement('button')
  card.dataset.reserve=i
  const photo=document.createElement('img');photo.alt='';photo.src='reserve'+i+'.webp?v='+(i?18:90)
  const d=surfaceDelta(s,HOME_LAT+y/R,HOME_LON+x/(R*Math.cos(HOME_LAT)))[2]
  const info=lineElement('span',name)
  info.append(lineElement('em',desc))
  const count=group.filter(logged).length
  const label=s.body!==0?'EARTH':d<8?'HERE':d>=1000?(d/1000).toFixed(1)+' KM':Math.round(d)+' M'
  card.append(photo,info,lineElement('small',label+'   ·   '+count+'/'+group.length))
  card.title=group.map(n=>species[n]).join(' · ')
  card.disabled=!!s.homing||!!s.trip
  card.onclick=()=>visitReserve(i)
  return card
 }))
}
$('travelButton').onclick=handlers.KeyU=()=>togglePanel('reserves')
$('wildGuide').onclick=()=>openPanel('guideBook')
$('wildReturn').onclick=()=>openPanel('reserves')

// Sample candidates from the loaded planet. These are searches, never a
// fallback list of Atlas stops. Check the player's actual edited terrain.
const riverStyles=['S-bend','Confluence','Broad bend','Winding stream','Braided islands']
const tributaryStyles=['Branching streams',...riverStyles]
let riverTurn=0
// The vault opens asynchronously. A room can also use another generation.
function currentRiverStyles(){
 return alpine.hydro()?.worldStreams?.(-1)?tributaryStyles:riverStyles
}
function riverStyle(){
 const styles=currentRiverStyles()
 return styles[riverTurn%styles.length]
}
// Build the junction list only on demand. A shared survey endpoint with
// three or more incident reaches is a real junction, unlike a visual crossing.
const riverJunctions=new WeakMap()
function junctionList(m,address,n){
 if(riverJunctions.has(m))return riverJunctions.get(m)
 const line=new Int32Array(m.memory.buffer,address+16,n*5),degree=new Map(),list=[]
 for(let j=0;j<line.length;j+=5)if(line[j+4]>0){
  for(const k of [j,j+2]){
   const key=line[k]*40000000+line[k+1]
   degree.set(key,(degree.get(key)||0)+1)
  }
 }
 for(let j=0;j<line.length;j+=5)if(line[j+4]>0){
  if(degree.get(line[j]*40000000+line[j+1])>=3)list.push(j/5+1)
  if(degree.get(line[j+2]*40000000+line[j+3])>=3)list.push(-j/5-1)
 }
 riverJunctions.set(m,list)
 return list
}
function earthScout(m,random=Math.random,highland=false){
 const config=new Float32Array(m.memory.buffer,m.config(),256)
 const length=R*Math.cos(HOME_LAT)
 const valid=(x,y)=>Math.abs(x/length+HOME_LON)<Math.PI-.001&&Math.abs(y/R+HOME_LAT)<1.32
 function safe(x,y,coast=false){
  if(!valid(x,y))return false
  const z=m.terrainLevel(x,y)
  if(!Number.isFinite(z)||m.solidHit(x,y,z,.85,0))return false
  for(const [a,b] of [[x,y],[x-2,y],[x+2,y],[x,y-2],[x,y+2]]){
   if(m.soilAt(a,b)<(coast?.046:.93)||m.waterDepth(a,b)>.001||m.modified(Math.floor(a),Math.floor(b))||
    m.shaftAt(a,b)||Math.abs(m.elevation(a,b)-z)>.86||m.ceiling(a,b,z)<z+2.2)return false
  }
  return true
 }
 // Index the physical lake cross-sections once, including the small basins.
 let lakeRows
 function bank(x,y,angle){
  if(m.waterDepth(x,y)<.1)return
  const dx=Math.sin(angle),dy=Math.cos(angle)
  let lo=0,hi=4
  while(hi<4096&&m.waterDepth(x+dx*hi,y+dy*hi)>.001){lo=hi;hi*=2}
  if(hi>=4096)return
  while(hi-lo>1){
   const t=(lo+hi)/2
   if(m.waterDepth(x+dx*t,y+dy*t)>.001)lo=t
   else hi=t
  }
  for(let t=hi+5;t<hi+32;t+=4){
   const u=x+dx*t,v=y+dy*t
   if(safe(u,v,true))return [u,v,Math.atan2(-dx,-dy),.15]
  }
 }
 function lake(style){
  if(style==='mapped'){
   const ptr=m.lineIndex(),n=new Uint32Array(m.memory.buffer,ptr,1)[0]
   const lines=new Int32Array(m.memory.buffer,ptr+16,n*5)
   if(!lakeRows){
    lakeRows=[]
    for(let k=0;k<lines.length;k+=5)
     if(lines[k+1]===lines[k+3]&&[70,186,418,835].includes(lines[k+4]))lakeRows.push(k)
   }
   if(!lakeRows.length)return
   const i=lakeRows[Math.floor(random()*lakeRows.length)],side=random()<.5?-1:1
   const a=lines[i],b=lines[i+2],x=(a+b)/2+side*Math.max(0,Math.abs(a-b)/2-80)
   return bank(x,lines[i+1],side*Math.PI/2)
  }
  if(style==='reserve'){
   const i=[1,2,4,7,8,9][Math.floor(random()*6)], [,,x,y]=reserves[i]
   return bank(x+(random()-.5)*100,y+(i===7?90:i===9?135:random()<.5?-860:860),random()*TAU)
  }
  const x=((random()-.5)*TAU-HOME_LON)*length,y=(Math.asin(1.92*random()-.96)-HOME_LAT)*R
  if(!valid(x,y)||m.soilAt(x,y)<.97||!m.streamWidths)return
  const n=m.streamLines(x,y,4200,4200)
  const data=new Float32Array(m.memory.buffer,m.streamPort(),24*n),widths=new Float32Array(m.memory.buffer,m.streamWidths(),9*n)
  const start=Math.floor(random()*n)
  for(let j=0;j<n;j++){
   const i=(start+j)%n,k=i*24,w=widths.subarray(i*9,i*9+9),peak=Math.max(...w),p=k+w.indexOf(peak)*2
   if(peak<Math.max(data[k+18],data[k+19])+22||p===k||p===k+16)continue
   const angle=Math.atan2(data[p+3]-data[p-1],data[p-2]-data[p+2])
   const hit=bank(data[p],data[p+1],angle+(random()<.5?0:Math.PI))
   if(hit)return hit
  }
 }
 let preferredLake
 let tries=0
 function branching(){
  const x=((random()-.5)*TAU-HOME_LON)*length,y=(Math.asin(1.92*random()-.96)-HOME_LAT)*R
  if(!valid(x,y)||m.soilAt(x,y)<.97||!m.streamLines)return
  const n=m.streamLines(x,y,4200,4200)
  if(!n)return
  const data=new Float32Array(m.memory.buffer,m.streamPort(),24*n),start=Math.floor(random()*n)
  for(let j=0;j<n;j++){
   const k=24*((start+j)%n)
   if(data[k+23]<2)continue
   const a=data[k],b=data[k+1]
   if(m.waterDepth(a,b)<.45)continue
   const turn=random()*TAU
   for(let h=0;h<16;h++){
    const dir=turn+h*2.4,r=data[k+18]+6+Math.floor(h/4)*4
    const u=a+r*Math.sin(dir),v=b+r*Math.cos(dir)
    if(safe(u,v))return [u,v,Math.atan2(a-u,b-v),.15]
   }
  }
 }
 function river(style){
  if(style==='Branching streams')return branching()
  const address=m.lineIndex(),n=new Uint32Array(m.memory.buffer,address,1)[0]
  if(!n)return
  const junction=style==='Confluence'&&junctionList(m,address,n)
  const branch=junction&&junction[Math.floor(random()*junction.length)]
  if(junction&&!branch)return
  const i=branch?Math.abs(branch)-1:Math.floor(random()*n)
  const [x,y,b,c,code]=new Int32Array(m.memory.buffer,address+16+20*i,5)
  if(code<=0||!valid(x,y)||m.soilAt(x,y)<.98)return
  const len=Math.hypot(b-x,c-y),radius=code&2047
  if(len<80)return
  let t=.12+.76*random()
  if(branch){
   const offset=Math.min(.48,(radius*1.8+30+random()*65)/len)
   t=branch<0?1-offset:offset
  }else if(style){
   const bends=[.16,.32,.5,.68,.84].map(f=>earthChart.routeOffset(code,f,len,x))
   const swing=Math.max(...bends.map(Math.abs))
   if(style==='S-bend'){
    if(Math.min(...bends)>-.55*radius||Math.max(...bends)<.55*radius||len>11000)return
    t=.35+random()*.3
   }else{
    if(style==='Broad bend'&&radius<105||style==='Winding stream'&&radius>38||swing<.8*radius)return
    t=[.16,.32,.5,.68,.84][bends.findIndex(b=>Math.abs(b)===swing)]
   }
  }
  if(style){
   // Select a change of direction in the visible stretch, not just an
   // offset somewhere along a many-kilometre survey link.
   if(code<=2047||radius>165)return
   const step=Math.max(72,Math.min(410,3.7*radius))/len
   const offset=f=>earthChart.routeOffset(code,f,len,x)
   let best=0,station
   for(let h=0;h<13;h++){
    const f=branch?t:.08+.07*h
    if(f<=step||f>=1-step)continue
    const turn=p=>offset(p-step)+offset(p+step)-2*offset(p)
    const curve=turn(f)
    if(style==='S-bend'&&!(f>2*step&&turn(f-step)*curve<0||f<1-2*step&&turn(f+step)*curve<0))continue
    if(style==='Braided islands'&&Math.abs(offset(f)-earthChart.routeOffset(code,f,len,x,true))<radius*2.35)continue
    const score=Math.abs(curve)/radius
    if(score>best){best=score;station=f}
   }
   if(best<(branch?.24:style==='Broad bend'?.42:.75))return
   t=station
  }
  const sign=random()<.5?-1:1,u=(y-c)/len,v=(b-x)/len
  const bend=earthChart.routeOffset(code,t,len,x)
  const a=x+(b-x)*t+u*bend,d=y+(c-y)*t+v*bend
  if(m.channelDistance(a,d)>-1||m.waterDepth(a,d)<.45)return
  let hi=(code&2047)*1.65+12,lo=0
  for(let i=0;i<12;i++){
   const k=(lo+hi)/2
   if(m.channelDistance(a+u*k*sign,d+v*k*sign)<0)lo=k
   else hi=k
  }
  const X=a+u*(hi+5)*sign,Y=d+v*(hi+5)*sign
  const wx=X-u*sign*10,wy=Y-v*sign*10
  if(m.channelDistance(wx,wy)<0&&m.waterDepth(wx,wy)>.2&&m.soilAt(wx,wy)>.97&&safe(X,Y)){
   if(!style)return [X,Y,Math.atan2(wx-X,wy-Y),.21]
   // Look along a visible bend, down the channel rather than square
   // across two banks. Verify the approaching span has real water.
   const f=t+(t>.5?-1:1)*Math.min(.18,Math.max(86,3.8*radius)/len)
   const delta=earthChart.routeOffset(code,f,len,x)
   const p=x+(b-x)*f+u*delta,q=y+(c-y)*f+v*delta
   if(m.waterDepth(p,q)<.22)return
   return [X,Y,Math.atan2(p-X,q-Y),.095]
  }
 }
 function entrance(type,large=false){
  const i=Math.floor(((random()-.5)*TAU-HOME_LON)*length/16384)
  const j=Math.floor((Math.asin(1.92*random()-.96)-HOME_LAT)*R/16384)
  if(!valid(i*16384,j*16384)||m.caveMouth(i,j)!==type)return
  const x=config[162],y=config[163]
  const hall=large&&m.greatHall(i,j)
  if(large&&(!hall||hall>320))return
  if(!safe(x,y-8)||m.tube(x,y)!==type)return
  let z=m.terrainLevel(x,y-8)
  for(let step=-7;step<=16;step++){
   const a=step>0?m.tubePath(x,y+step,0):x,b=y+step
   const h=m.footing(a,b,z+.92)
   if(Math.abs(h-z)>.88||m.ceiling(a,b,h)<h+2.1||m.caveWater(a,b,h)>h+.08||m.solidHit(a,b,h,.52,0))return
   z=h
  }
  return [x,y-8,0,.025,hall]
 }
 function beach(x,y){
  const a=random()*TAU,u=Math.sin(a),v=Math.cos(a)
  let lo=0,hi=260000
  if(m.soilAt(x+u*hi,y+v*hi)>.01)return
  for(let j=0;j<19;j++){
   const r=(lo+hi)/2
   if(m.soilAt(x+u*r,y+v*r)>.046)lo=r
   else hi=r
  }
  for(const k of [20,44,100,180]){
   const i=x+(lo-k)*u,j=y+(lo-k)*v
   if(safe(i,j,true)&&m.waterDepth(x+(hi+180)*u,y+(hi+180)*v)>.04)return [i,j,a,.055]
  }
 }
 function probe(kind,style){
  if(kind==='lake'){
   preferredLake??=random()
   const r=tries++<80?preferredLake:random()
   return lake(style||(r<.44?'mapped':r<.9?'river':'reserve'))
  }
  if(kind==='river')return river(style)
  if(kind==='cavern')return entrance(1,true)
  if(kind==='cave'||kind==='lava')return entrance(kind==='lava'?2:1)
  const x=((random()-.5)*TAU-HOME_LON)*length,y=(Math.asin(1.92*random()-.96)-HOME_LAT)*R
  if(m.soilAt(x,y)<.97)return
  if(kind==='coast')return beach(x,y)
  if(kind==='desert'&&m.dryness(x,y)<.72)return
  if(kind==='forest'&&m.groveCount(x,y)<7)return
  let yaw=random()*TAU
  if(kind==='mountain'){
   const h=m.terrainLevel(x,y)
   if(h<400)return
   let drop=24
   for(let k=0;k<8;k++){
    const a=k*TAU/8,d=h-m.terrainLevel(x+Math.sin(a)*480,y+Math.cos(a)*480)
    if(d>drop){drop=d;yaw=a}
   }
   if(drop===24)return
  }
  if(safe(x,y))return [x,y,yaw,kind==='mountain'?.14:.04]
 }
 // Sample a panorama from standing eye height. Only reward a feature
 // visible above the nearer terrain on its bearing. A broad opening is
 // more useful than a single ray that slips between two close trees.
 function outlook(x,y,start){
  const eye=m.elevation(x,y)+1.72,n=16,views=[]
  for(let i=0;i<n;i++){
   const yaw=start+i*TAU/n,u=Math.sin(yaw),v=Math.cos(yaw)
   let horizon=-Infinity,water=0,drop=0,near=-Infinity,far=0,blocked=false
   for(const d of [3,7,14,28,60,130,300,650,1400,3000,5700]){
    const a=x+d*u,b=y+d*v
    if(!valid(a,b)||d<=14&&(m.modified(Math.floor(a),Math.floor(b))||m.treeNear(a,b,d*.17))){
     blocked=true;break
    }
    const z=m.terrainLevel(a,b)
    const angle=Math.atan2(z-eye-d*d/(2*R),d)
    if(d<=28)near=Math.max(near,angle)
    if(angle<=horizon)continue
    horizon=angle
    far=d
    if(d>=14&&d<=650)drop=Math.max(drop,(eye-z-1.72)/d)
    if(d>=7&&m.waterDepth(a,b)>.1)water+=d<300?1:.35
   }
   views.push({yaw,horizon,near,drop,water,far,blocked:blocked||near>.015||far<60})
  }
  let best
  for(let i=0;i<n;i++){
   const a=views[i],b=views[(i+n-1)%n],c=views[(i+1)%n]
   if(a.blocked||b.blocked&&c.blocked)continue
   const sides=[b,c].filter(v=>!v.blocked)
   const relief=Math.max(...sides.map(v=>Math.abs(v.horizon-a.horizon)))
   const water=a.water+.3*sides.reduce((s,v)=>s+v.water,0)
   const score=1.5*sides.length+Math.min(3,a.far/1000)+(highland?0:Math.min(3,water))
    +Math.min(highland?7:4,16*a.drop)+Math.min(3,15*relief)-5*Math.max(0,a.horizon-.18)
   // Place the skyline above centre, with room below it for the near bank.
   const tilt=Math.max(-.12,Math.min(.38,.09+.42*a.drop+.035*Math.min(2,water)-.65*a.horizon))
   if(!best||score>best.score)best={score,tilt,yaw:a.yaw,range:a.far,water,drop:a.drop}
  }
  return best
 }
 function find(kind,avoid=[],style){
  const scenic=kind==='land'
  const roll=scenic?random():1
  const point=probe(scenic&&highland&&roll<.72?'mountain':roll<.12?'river':roll<.3?'coast':roll<.55?'mountain':kind,style)
  if(!point)return
  let [x,y,yaw,tilt,hall]=point
  const vista=scenic&&outlook(x,y,yaw)
  if(scenic&&!vista)return
  if(vista){yaw=vista.yaw;tilt=vista.tilt}
  const q=home()
  setGeo(q,HOME_LAT+y/R,HOME_LON+x/length,yaw,0)
  // Keep the named Arizona stops separate from worldwide exploration.
  // Measure across the date line and at high latitudes on the sphere.
  if(kind==='lake'){
   if(avoid.some(p=>earthChart.distance(q,p)<200))return
   q.third=false
  }else if(earthChart.distance(q)<1200000||avoid.some(p=>earthChart.distance(q,p)<1200000))return
  q.tilt=tilt
  if(hall)q.hall=hall+8
  // Leave the view forward clear. Search progressively wider rings for
  // an actual landing pad, including the wings and local tree footprints.
  for(let j=0;j<20;j++){
   const dir=yaw+Math.PI+j*2.4,r=15+3*j,X=x+r*Math.sin(dir),Y=y+r*Math.cos(dir)
   if((scenic||kind==='lake')&&Math.cos(dir-yaw)>-.12)continue
   if(m.soilAt(X,Y)<.046||m.waterDepth(X,Y)>.001||!m.clearSpan(X,Y,yaw,0,110)||m.treeSpan(X,Y,yaw))continue
   if(vista){q.outlook=vista;q.third=false}
   q.ship={lat:HOME_LAT+Y/R,lon:HOME_LON+X/length,yaw}
   return q
  }
 }
 return find
}
let searchTicket=0
const recentSearches=[]
// The dial passes itself in, shows each step and stays up until the flight.
async function exploreEarth(button,dial){
 const kind=button.dataset.explore
 const info={set textContent(text){$('scoutStatus').textContent=text;dial?.say(text)}}
 if(s.homing||s.trip){dial?.fail('Finish the current flight first');return notify('Finish the current flight first')}
 if(kind==='river'&&!earthChart.enabled){
  const text='River map unavailable · Retry after loading Earth'
  info.textContent=text;dial?.fail(text);return
 }
 const ticket=++searchTicket,find=earthScout(alpine.hydro(),Math.random,!!recentSearches[0]?.waterside),source=s
 const avoid=source.body?recentSearches:[...recentSearches,source]
 const active=()=>ticket===searchTicket&&panel===(dial?'':'reserves')&&s===source&&!s.trip&&!s.homing
 const style=kind==='river'?riverStyle():null
 const label=style?'Riverbank · '+style:button.textContent.trim()
 const scenic=kind==='land'
 let best,compared=0
 info.textContent='Searching Earth · '+label+'…'
 for(let j=0;j<24000&&active();){
  await new Promise(resolve=>setTimeout(resolve,8))
  if(!active())return
  const start=performance.now()
  do{
   j++
   let q=find(kind,avoid,style)
   if(scenic){
    if(q){
     compared++
     if(!best||q.outlook.score>best.outlook.score)best=q
    }
    if(compared<10&&j<24000)continue
    q=best
   }
   if(q){
    info.textContent=label+' · Destination found'
    dial?.leave()
    earthChart.flyScout(q,()=>{
     if(style)riverTurn=(riverTurn+1)%currentRiverStyles().length
     recentSearches.unshift({lat:q.lat,lon:q.lon,waterside:q.outlook?.water>0})
     recentSearches.length=Math.min(4,recentSearches.length)
     arriveEarth(q,q.hall?'Great hall · Follow the cave north about '+q.hall+' m · T for torch':label+' · '+earthChart.coordinates(q,3))
     earthChart.showWorld(!!style)
    },active,button)
    return
   }
  }while(j<24000&&performance.now()-start<6)
  info.textContent=scenic?'Comparing views · '+compared+' of 10':'Searching Earth · '+j.toLocaleString()+' spots checked'
 }
 if(active()){info.textContent='No safe spot found · Try again';dial?.fail('No safe spot found · Try again')}
}
$('scout').onclick=event=>{
 const button=event.target.closest('button[data-explore]')
 if(button)exploreEarth(button)
}
