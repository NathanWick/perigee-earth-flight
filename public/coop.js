// Use game coordinates exclusively. Room keys stay in the URL fragment.
// Short snapshots let players recover after a suspended tab or lost packet.
const keygen=()=>crypto.randomUUID().replaceAll('-','')
const pilotId=keygen(),peers=new Map()
let room='',joined=false,netState='',sequence=0,joinNew=false,previousBits=0
const names=['Vega','Pioneer','Arc','Skylark','Apollo','Aster','Ceres','Helix','Ibis','Echo','Quest','Tern']
function callsign(id){return names[parseInt(id.slice(0,2),16)%names.length]+' '+id.slice(2,4).toUpperCase()}
// Only explicit edits write room settings. Rejoining and ordinary movement
// seed missing state but cannot stamp over the active clock or weather.
const roomSky=(()=>{
 let revision={clock:0,sky:0,season:0,calm:0,dayLock:0},sent,actor,stamp,offset
 function reset(){
  revision={clock:0,sky:0,season:0,calm:0,dayLock:0};skyRules.reset();skyRules.apply(s);stamp=actor=offset=undefined
  sharedWeather=null;skyTime.link(null);s.storm=null;liveWorld.reset()
  try{festive=(globalThis.worldVault||localStorage).getItem('perigee.winter')!=='off';showChristmas()}catch{}
 }
 function change(k){if(room)revision[k]++}
 function packet(){
  const [x,y]=alpine.local(s)
  sent={...revision}
  return {calm:skyRules.calm,dayLock:skyRules.dayLock,calmEdit:!!sent.calm,dayLockEdit:!!sent.dayLock,festive,seasonEdit:!!sent.season,clock:[skyTime.utc,skyTime.speed,skyTime.follow],sky:[s.climate,stormLevel(s,s.climate),x,y,Math.atan2(Math.sin(s.yaw),Math.cos(s.yaw))],clockEdit:!!sent.clock,skyEdit:!!sent.sky}
 }
 function receive(data,start){
  if(!data.environment)return
  const {clock,sky}=data.environment,end=performance.now()
  const sample=data.now-(start+end)/2
  offset=offset==null||Math.abs(sample-offset)>1500?sample:mix(offset,sample,.14)
  const now=end+offset
  if(sent.clock===revision.clock){skyTime.link(clock,now);revision.clock=0}
  if(sent.season===revision.season&&typeof data.environment.festive==='boolean'){
   revision.season=0
   if(festive!==data.environment.festive){festive=data.environment.festive;showChristmas()}
  }
  for(const key of ['calm','dayLock']){
   if(sent[key]===revision[key]&&typeof data.environment[key]==='boolean'){
    revision[key]=0;skyRules.set(s,key,data.environment[key],true)
   }
  }
  if(sent.sky!==revision.sky)return
  revision.sky=0
  const [k,l,x,y,dir,when]=sky
  if(actor!==s||stamp!==when||k!==s.climate){
   actor=s;stamp=when;s.climate=k;s.storm=null
   if(k>=3)(s.grades??={})[k]=l
   $('padWeather').textContent=forecasts[k]
  }
  sharedWeather={time:Math.max(0,(now-when)*.001),at:end,x,y,dir}
 }
 return {change,packet,receive,reset,now:()=>offset==null?Date.now():performance.now()+offset}
})()
function snapshot(){
 return [s.body,s.lat,s.lon,s.h,s.yaw,s.walk?2:s.landed?1:0,s.v,s.time,s.climate,s.launch?2:s.auto?1:0,s.fast?1:0,s.trip?.to??-1,s.trip?.time||0,s.pitch,(s.jump||0)+forge.offset(s),s.ship?.lat??s.lat,s.ship?.lon??s.lon]
}
// A ship can fall while facing up. Replicate velocity in the local
// tangent frame so quick travel preserves drift at the offset position.
function flightMotion(q){
 if(q.walk||q.trip||q.landed)return
 const velocity=toBasis(enu(unit(q.pos)),q.vel)
 return [...velocity,q.coast?2:q.hold||q.launchHold?1:0,q.brake||0]
}
function matchFlight(q,motion){
 if(q.landed||!motion)return
 const [e,n,u,state,brake]=motion
 q.vel=fromBasis(enu(unit(q.pos)),[e,n,u]);q.v=length3(q.vel)
 q.coast=state===2&&!q.launch&&!q.auto
 q.hold=state===1;q.brake=brake
}
function crewUI(){
 $('host').hidden=!!room;$('online').hidden=!room
 $('crewCount').textContent=room?'Crew '+(peers.size+1):'Co-op'
 $('crewButton').classList.toggle('live',!!room&&joined)
 if(!room){$('crewInfo').textContent='Fly together and share a wildlife survey. Anyone in the crew can change the time and weather.';return}
 $('invite').value=location.origin+'/#crew='+room
 $('crewInfo').textContent=netState||('You’re '+callsign(pilotId)+' · Shared time and weather. '+(peers.size?'Use Quick travel to join a friend wherever they are.':'Send this link to bring friends into your expedition.'))
 const ids=Array.from(peers.keys()).sort()
 for(const entry of [...$('pilots').children])if(!ids.includes(entry.dataset.id))entry.remove()
 for(const id of ids){
  let entry=$('pilots').querySelector('[data-id="'+id+'"]'),peer=peers.get(id)
  if(!entry){
   entry=document.createElement('div');entry.className='member';entry.dataset.id=id
   let label=lineElement('div',callsign(id)),action=lineElement('button','Quick travel')
   label.append(lineElement('span',''));entry.append(label,action);$('pilots').append(entry)
   action.onclick=()=>meet(id)
  }
  const a=peer.a
  entry.querySelector('span').textContent=titleOf(a[0])+' · '+(a[11]>=0?'In transit':a[5]===2?'Exploring':a[5]===1?'Parked':'Flying')
  entry.querySelector('button').disabled=a[11]>=0
 }
}
function meet(id){
 const peer=peers.get(id)
 if(!peer||peer.a[11]>=0)return
 const [body,lat,lon,h,yaw,mode,speed,time,climate,auto,fast,,elapsed,pitch,,slat,slon]=peer.a
 if((body!==0||!mode)&&waitForMaps(()=>meet(id)))return
 pendingFlight=null
 const q=initial()
 q.body=body;q.time=time;q.landed=!!mode;q.walk=mode===2;q.pitch=pitch
 q.climate=climate;q.auto=auto===1;q.launch=auto===2;q.fast=!!fast;q.v=speed
 setGeo(q,lat,lon,yaw,h)
 const axis=enu(unit(q.pos))
 q.vel=mode?[0,0,0]:add(mul(q.nose,speed*Math.cos(pitch)),axis[2],-speed*Math.sin(pitch))
 if(mode)q.pitch=0
 if(q.walk){
  Object.assign(q,{ship:{lat:slat,lon:slon,yaw},jv:0,jump:0,stride:0,east:0,north:0,tilt:.015,v:0})
 }
 const space=mode?1:Math.max(3,Math.min(10000,speed*.05))
 if(!q.walk||!forge.joinFloor(q,peer.a[14]))displace(q,space*(Math.cos(yaw)*3-Math.sin(yaw)*6),space*(-Math.sin(yaw)*3-Math.cos(yaw)*6))
 matchFlight(q,peer.a[21])
 s=q;keys={};drag=null;joyX=joyY=0;firstPerson=q.walk;openPanel('');displays();notify('Joined '+callsign(id))
}
function startRoom(key,join){
 if(globalThis.fieldSession)return notify('Leave the sandbox before joining a crew')
 globalThis.worlds?.pauseSolo()
 roomSky.reset();forge.world(key,!join);room=key;joined=false;joinNew=join;previousBits=0;peers.clear();journalMask=0;crewSightings.clear()
 netState='Connecting to expedition…';sequence++
 history.replaceState(null,'',location.pathname+'#crew='+key)
 crewUI();syncCrew(sequence)
}
function leaveRoom(){
 if(!room)return
 const body=JSON.stringify({room,pilot:pilotId,leave:true})
 fetch('/api/crew',{method:'POST',headers:{'content-type':'application/json'},body,keepalive:true}).catch(()=>{})
 roomSky.reset();forge.world('');room='';peers.clear();sequence++;journalMask=0;crewSightings.clear();joined=false
 history.replaceState(null,'',location.pathname);crewUI();globalThis.worlds?.resumeSolo()
}
async function syncCrew(seq){
 if(seq!==sequence||!room)return
 const bits=scanMask&~previousBits
 try{
  const start=performance.now()
  const msg={room,pilot:pilotId,state:snapshot(),motion:flightMotion(s),environment:roomSky.packet(),pets:companions.packet().slice(0,256),herd:herd.packet(),wild:[...extraSightings],seen:bits,...forge.payload(),...liveWorld.packet()}
  if(JSON.stringify(msg).length>65000)msg.poses=[]
  const res=await fetch('/api/crew',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(msg),signal:AbortSignal.timeout(5500)})
  if(!res.ok)throw Error('Room unavailable')
  const data=await res.json()
  if(seq!==sequence)return
  forge.receive(data);roomSky.receive(data,start);liveWorld.receive(data)
  const now=performance.now(),ids=new Set()
  for(const item of data.peers){
   const a=item.state,id=item.id,old=peers.get(id)
   if(!validBody(a[0])||Math.abs(a[1])>Math.PI/2||Math.abs(a[2])>Math.PI||a[3]<0||a[3]>1e9||a[6]>1e10||a[6]<0||a[7]<0||a[7]>1e9)continue
   ids.add(id)
   if(!old||old.stamp!==data.now-item.age)peers.set(id,{a,from:old?.a||a,at:now,stamp:data.now-item.age,group:old?.group,strides:old?.strides})
  }
  for(const id of peers.keys())if(!ids.has(id))peers.delete(id)
  previousBits|=bits;netState='';joined=true;journalMask=data.seen;for(const n of data.wild||[])crewSightings.add(n)
  if(joinNew){
   // Invitations never teleport new arrivals away from the Earth start.
   joinNew=false
   if(peers.size&&!s.visited&&s.walk&&s.time<8&&s.v===0&&s.body===0){
    const occupied=[...peers.values()].map(({a})=>a)
    for(let i=0;i<12;i++){
     let q=home(i)
     if(!occupied.some(a=>a[0]===0&&a[5]===2&&surfaceDelta(q,a[1],a[2])[2]<1.6)){
      setGeo(s,q.lat,q.lon,s.yaw,0);break
     }
    }
   }
   if(peers.size)notify('Crew connected · J to join a friend')
  }
 }catch{
  if(seq!==sequence)return
  netState='Connection lost. Reconnecting…';joined=false
 }
 crewUI()
 setTimeout(()=>syncCrew(seq),joined?(forge.queued()||liveWorld.queued()?55:document.hidden?2400:peers.size?230:850):2400)
}
function crewVector(p,peer){
 const {a,from,at}=peer
 const t=from[0]===a[0]?sat((performance.now()-at)/300):1
 const lat=mix(from[1],a[1],t),lon=from[2]+Math.atan2(Math.sin(a[2]-from[2]),Math.cos(a[2]-from[2]))*t
 const v=surfaceDelta(p,lat,lon)
 return v
}
function drawPeers(p){
 if(!joined||s.trip)return
 for(const [id,peer] of peers){
  const {a,from,at}=peer
  if(a[0]!==p.body||a[11]>=0)continue
  const t=from[0]===a[0]?sat((performance.now()-at)/300):1
  let [e,n,d]=crewVector(p,peer)
  if(d>600000)continue
  const foot=a[5]===2
  if(foot&&d<.35)continue
  const z=mix(from[3],a[3],t)-p.h+(foot?a[14]:a[5]===1?1.8:2)+alpine.height(p,e,n)-alpine.height(p)
  d=Math.hypot(d,z)
  let pt=pointInView(p,e,n,z),name=callsign(id)+(foot&&a[19]?' · '+a[19][5]+' HP':'')+' · '+(d>1000?(d/1000).toFixed(1)+' km':Math.round(d)+' m')
  if(!pt||pt[0]<0||pt[0]>W||pt[1]<0||pt[1]>H){
   if(!hidden){
    const side=e*Math.cos(p.yaw)-n*Math.sin(p.yaw)>0
    tag(side?W-100*dpr:100*dpr,H*.46,(side?'':'‹  ')+name+(side?'  ›':''),'#96ffe3')
   }
   continue
  }
  const [x,y,k]=pt
  ctx.save()
  const size=Math.min(k,H*.64)
  if(alpine.weight(p)===1){
   ctx.restore()
   if(!hidden)tag(x,y-Math.max(11,(foot?1.98:3.1)*size),name,'#9affcd')
   continue
  }
  ctx.translate(x,y);ctx.scale(size,size)
  if(foot){
   const phase=Math.sin(s.time*13)*smooth(0,4,a[6]),line=(x,y,u,v,width,color)=>{
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke()
   }
   for(let b of [-1,1]){
    line(.13*b,-.81,b*(.19+.13*phase),-.09,.19,'#26374b')
    line(.23*b,-1.32,b*(.31-.12*phase),-.78,.16,'#b2d2dd')
   }
   line(0,-.92,0,-1.24,.51,'#b5d9de');line(0,-.91,0,-1.27,.35,'#257b84')
   line(0,-1.56,0,-1.61,.46,'#deebef');line(-.12,-1.59,.12,-1.59,.166,'#0e2535')
   line(-.12,-1.62,.04,-1.62,.023,'#70ffd4')
  }else if(shipImage.naturalWidth)ctx.drawImage(shipImage,-7.8,-3.655,15.6,7.31)
  ctx.restore()
  if(!hidden)tag(x,y-Math.max(11,(foot?1.98:3.1)*size),name,'#9affcd')
 }
}
$('host').onclick=()=>{
 const key=keygen()
 // The version nibble is fixed in UUIDs. A custom v8 key marks the
 // new terrain recipe without changing room length or invite syntax.
 startRoom(globalThis.worldVault?.current?.streams===1?key.slice(0,12)+'8'+key.slice(13):key,false)
}
$('leave').onclick=leaveRoom
$('copy').onclick=async()=>{
 try{await navigator.clipboard.writeText($('invite').value);$('copy').textContent='Copied';setTimeout(()=>$('copy').textContent='Copy',1800)}
 catch{$('invite').select();notify('Select and copy the invite link')}
}
$('invite').onclick=()=> $('invite').select()
function quickTravel(){
 if(!room||peers.size!==1){togglePanel('party');return}
 const [id,friend]=peers.entries().next().value
 if(friend.a[11]>=0){notify('Friend in transit · Try again on arrival');return}
 meet(id)
}
handlers.KeyJ=quickTravel
$('jumpTo').onclick=quickTravel
const inviteKey=location.hash.match(/^#crew=([a-f0-9]{32})$/)
if(inviteKey)document.addEventListener(globalThis.worldVault?'perigeeready':'DOMContentLoaded',()=>startRoom(inviteKey[1],true),{once:true})
