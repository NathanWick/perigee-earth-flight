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
 const q=reservePoint(i)
 q.time=s.time;q.climate=s.climate;q.cover=s.cover;q.rain=s.rain;q.charge=s.charge
 q.visited=true
 pendingFlight=null;openPanel('');s=q;firstPerson=true;joyX=joyY=0
 forge.settle(q);displays();notify(reserves[i][0]+' · Q for field guide')
}
function listReserves(){
 const mask=scanMask|journalMask
 $('drawerTag').textContent='EARTH  /  '+species.filter((_,i)=>logged(i)).length+' OF '+species.length+' SPECIES'
 $('trails').replaceChildren(...[9,3,1,2,5,8,6,7,4,0].map(i=>{
  const [name,desc,x,y,,,group]=reserves[i]
  const card=document.createElement('button')
  const photo=document.createElement('img');photo.alt='';photo.src='reserve'+i+'.webp?v=18'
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
