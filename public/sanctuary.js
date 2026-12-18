// House IDs are row-major, south to north. The same layout is seeded in
// sanctuary.h. Negative entries are for adopted animals, never auto-filled.
const park=(()=>{
 const types=[
   22, 69, 97, 73, 98, -1, -1,
  128, 59, 66, 18, 72,111, -1,
  126, 60, 71, 74, 94, -1,107,
  129, 57, -1, 17, 70,112, -1,
  127, -1, 63,124, 67, -1, -1,
   10, 76, 61, -1, 96,108, -1,
  132, -1, 68,125, -1,122,  3,
   -1,123, -1, 42, 65, -1,  0
 ]
 const number=i=>String(i+1).padStart(2,'0')
 const center=i=>[220.5+20*(i%7),-69.5+20*Math.floor(i/7)]
 const vacant=i=>Number.isInteger(i)&&types[i]===-1
 const birds=t=>t===10||t===21||t===22||t>=126&&t<=131
 function near(x,y){
  if(x<210.5||x>=350.5||y< -79.5||y>=80.5)return -1
  return Math.floor((x-210.5)/20)+7*Math.floor((y+79.5)/20)
 }
 const residents=[]
 types.forEach((type,i)=>{
  if(type<0)return
  const flock=[22,42,74,76,124,129].includes(type)?3:[17,123,125].includes(type)?2:1
  const scale=type===97||type===98?.95:Math.max(.55,Math.min(1.6,wildlife[type-27]?.[2]??1))
  for(let j=0;j<flock;j++)residents.push({id:0,type,house:i,j,flock,scale,name:species[type],color:0,resident:true})
 })
 // Each curve fits wholly inside the garden. Advance the gait from the
 // derivative of the path, slowing down to forage and look around.
 function pose(r,time){
  const i=r.house,[x,y]=center(i),t=r.type,j=r.j||0
  const tiny=t===97||t===98||t===94||t===96,wing=birds(t)
  const k=r.flock>1?.52:1,seed=(i*19+j*11)%17
  const slow=time*(wing?.51:tiny?.27:.24)+seed
  const phi=slow+.92*Math.sin(slow),v=1+.92*Math.cos(slow)
  const radius=k*(tiny?2.08:Math.min(2.8,4.7-1.5*Math.min(r.scale,1.6)))
  const depth=k*(tiny?.67:wing?2.23:1.56)
  r.x=x+(r.flock>1?(j-(r.flock-1)/2)*2.32:0)+radius*Math.sin(phi)
  r.y=y-(tiny?2.7:.51)+depth*Math.cos(phi)
  r.a=Math.atan2(-depth*Math.sin(phi),radius*Math.cos(phi))
  if(r.penCount>1){
   // Partition the usable floor. Each animal strolls inside its own patch.
   const cols=Math.ceil(Math.sqrt(r.penCount)),rows=Math.ceil(r.penCount/cols)
   const a=8/cols,b=8/rows,id=r.penSlot,turn=phi+id*2.4
   r.x=x-4+(id%cols+.5)*a+.17*a*Math.sin(turn)
   r.y=y-4+(Math.floor(id/cols)+.5)*b+.17*b*Math.cos(turn)
   r.a=Math.atan2(-b*Math.sin(turn),a*Math.cos(turn))
  }
  r.phase=phi*(wing?3:6)%(200*Math.PI);r.motion=Math.min(1,v*.63)
  r.graze=Math.max(0,.7-v);r.glance=Math.cos(slow*2.23)*.21
  return r
 }
 function populate(x,y,time,push){
  if(Math.abs(x-280)>150||Math.abs(y)>165)return
  for(const r of residents){
   const [u,v]=center(r.house)
   if((x-u)**2+(y-v)**2>67**2)continue
   push(pose(r,time),-3)
  }
 }
 // Use spare local-light slots at night. A negative intensity marks
 // a fixed lamp so the camp renderer does not build a log fire here.
 function lights(x,y,c){
  if(c[174]>=1||c[192]>=4)return
  const i=near(x,y)
  if(i<0)return
  const [u,v]=center(i)
  const h=c[21]+c[2],distance=Math.hypot(x-u,y-v+1.45)
  const weight=Math.min(1,Math.max(0,(10-distance)/3.2),Math.max(0,(28-h)/6))*(1-c[174])
  if(weight>0){
   const upper=h>=14.5
   c.set([u,v-1.45,upper?17.91:12.8,-1.46*weight],193+4*c[192]++)
  }
 }
 function name(i){
  if(i<0)return ''
  const title=types[i]<0?companions.tenant(i)?.name||'Open habitat':species[types[i]]
  return 'Zoo '+number(i)+' · '+title
 }
 function clock(q){
  return typeof joined!=='undefined'&&joined&&typeof roomSky!=='undefined'?roomSky.now()/1000:q.time
 }
 function travel(i=3){
  if(s.homing||s.trip){notify('Finish the current flight first');return}
  const [x,y]=center(i),q=home()
  setGeo(q,HOME_LAT+(y-6.45)/R,HOME_LON+x/(R*Math.cos(HOME_LAT)),0,0)
  q.feet=15
  const pet=companions.tenant(i)
  const r=pet||residents.find(r=>r.house===i&&r.j===Math.floor(r.flock/2))
  if(r){
   // Frame the animal once at arrival. The player keeps full look control.
   const target=pose({...r},clock(s)),a=target.x-x,b=target.y-y+6.45
   q.yaw=Math.atan2(a,b)
   q.tilt=Math.atan2(birds(r.type)?.16:[97,98,94,96].includes(r.type)?1.39:1.03,Math.hypot(a,b))
  }else q.tilt=.18
  q.ship={lat:HOME_LAT-107/R,lon:HOME_LON+295/(R*Math.cos(HOME_LAT)),yaw:0}
  Object.assign(q,{time:s.time,climate:s.climate,cover:s.cover,rain:s.rain,charge:s.charge,visited:true})
  pendingFlight=null;openPanel('');s=q;firstPerson=true;joyX=joyY=0
  forge.settle(q);displays()
  notify(name(i)+' · '+(mobileDisplay?'Double tap Jump to fly':pad.using?pad.legend('Double tap A to fly'):'0 to fly · U → Zoo directory'))
 }
 let choosing=null,filter='all'
 function directory(pet){
  choosing=pet||null;filter=pet?'free':'all'
  openPanel('zooMap')
 }
 function render(){
  const [x,y]=alpine.local(s),here=near(x,y)
  const empty=i=>vacant(i)&&!companions.tenant(i)
  const remaining=types.filter((_,i)=>empty(i)).length
  $('drawerTitle').textContent=choosing?'Choose a home':'Pinecrest Zoo'
  $('drawerTag').textContent='56 HOUSES  ·  '+remaining+' OPEN'
  $('zooIntro').textContent=choosing?'Pick a rooftop for '+choosing.name+'. You can bring them back from Companions anytime.':'Visit any rooftop. Bridges link both floors. The stairs are along the south side.'
  $('zooFilters').hidden=!!choosing
  $('zooBack').textContent=choosing?'Back to companions':'Back to fast travel'
  for(const b of $('zooFilters').children)b.setAttribute('aria-pressed',b.value===filter)
  const cards=[]
  const order=types.map((_,i)=>i)
  if(here>=0)order.unshift(...order.splice(here,1))
  for(const i of order){
   const t=types[i],pet=companions.tenant(i)
   if(filter==='free'&&!empty(i)||filter==='mine'&&!pet)continue
   const b=document.createElement('button')
   b.className=pet?'tenant':t<0?'free':'exhibit'
   b.append(lineElement('b',number(i)),lineElement('span',pet?pet.name:t<0?'Open habitat':species[t]))
   const label=choosing?'Move in':pet?'Visit pet':i===here?'Here':'Visit'
   b.append(lineElement('small',label))
   b.onclick=()=>{
    if(choosing){
     if(!companions.place(choosing,i)){render();return}
     choosing=null
    }
    travel(i)
   }
   cards.push(b)
  }
  if(!cards.length)cards.push(lineElement('p',filter==='mine'?'Open Companions to move a pet into the zoo.':'Every habitat has a resident. Bring a pet back to make room.'))
  $('zooHouses').replaceChildren(...cards)
 }
 function bind(){
  $('goZoo').onclick=()=>travel()
  $('mapZoo').onclick=$('petZoo').onclick=()=>directory()
  $('zooBack').onclick=()=>openPanel(choosing?'bonds':'reserves')
  $('zooManage').onclick=()=>openPanel('bonds')
  for(const b of $('zooFilters').children)b.onclick=()=>{filter=b.value;render()}
 }
 return {types,lights,clock,near,center,number,vacant,name,travel,populate,pose,render,directory,bind}
})()
park.bind()
