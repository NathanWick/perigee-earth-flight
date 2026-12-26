// Use game coordinates exclusively. Room keys stay in the URL fragment.
// Short snapshots let players recover after a suspended tab or lost packet.
const keygen=()=>crypto.randomUUID().replaceAll('-','')
const pilotId=keygen(),peers=new Map()
// Everyone at /world shares this room. Its marker selects current terrain.
const sharedRoom='6e6d63776f72a0000000000000000001'
let room='',joined=false,netState='',sequence=0,joinNew=false,previousBits=0
// A Cloud preview is private. New preview hosts use the published room
// service. Keep old preview rooms local so a reload cannot publish them.
const previewCrewHost=location.hostname.endsWith('--preview.chatgpt.site')
const gameSite='https://perigee-earth-flight-4n7.beautifulchant8.chatgpt.site'
let liveCrew=false,inviteOrigin=''
function crewEndpoint(){return liveCrew?gameSite+'/api/crew':'/api/crew'}
const names=['Vega','Pioneer','Arc','Skylark','Apollo','Aster','Ceres','Helix','Ibis','Echo','Quest','Tern']
function callsign(id){return globalThis.account?.nameOf(id)||names[parseInt(id.slice(0,2),16)%names.length]+' '+id.slice(2,4).toUpperCase()}
// Only explicit edits write room settings. Rejoining and ordinary movement
// seed missing state but cannot stamp over the active clock or weather.
const roomSky=(()=>{
 let revision={clock:0,sky:0,season:0,calm:0,dayLock:0},sent,actor,stamp,offset
 function reset(){
  revision={clock:0,sky:0,season:0,calm:0,dayLock:0};skyRules.reset();skyRules.apply(s);stamp=actor=offset=undefined
  sharedWeather=null;skyTime.link(null);globalThis.livingClock?.reset();s.storm=null;liveWorld.reset()
  try{festive=(globalThis.worldVault||localStorage).getItem('perigee.winter')!=='off';showChristmas()}catch{}
 }
 function change(k){if(room)revision[k]++}
 function packet(){
  const [x,y]=alpine.local(s)
  sent={...revision}
  return {calm:skyRules.calm,dayLock:skyRules.dayLock,calmEdit:!!sent.calm,dayLockEdit:!!sent.dayLock,festive,seasonEdit:!!sent.season,clock:[skyTime.utc,skyTime.speed,skyTime.follow],lead:Math.max(0,Math.round(1000*(liveWorld.now()-now()/1000))/1000),sky:[s.climate,stormLevel(s,s.climate),x,y,Math.atan2(Math.sin(s.yaw),Math.cos(s.yaw))],clockEdit:!!sent.clock,skyEdit:!!sent.sky}
 }
 function receive(data,start){
  if(!data.environment)return
  const {clock,sky}=data.environment,end=performance.now()
  const sample=data.now-(start+end)/2
  offset=offset==null||Math.abs(sample-offset)>1500?sample:mix(offset,sample,.14)
  const now=end+offset
  if(sent.clock===revision.clock){
   skyTime.link(clock,now);revision.clock=0
   globalThis.livingClock?.share({speed:clock[1],since:clock[3]/1000,lead:clock[4]||0})
  }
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
  const [called,l,x,y,dir,when]=sky,age=Math.max(0,(now-when)*.001)
  // The room keeps the storm it was asked for. Once it has blown itself
  // out, everyone has a changing sky again, also those who join later.
  const k=called===5&&haboobPath.over(age,l)||called===6&&age>=twisterPath.life?0:called
  if(actor!==s||stamp!==when||k!==s.climate){
   actor=s;stamp=when;s.climate=k;s.storm=null
   if(k>=3)(s.grades??={})[k]=l
   $('padWeather').textContent=forecasts[k]
  }
  sharedWeather={time:age,at:end,x,y,dir}
 }
 const now=()=>offset==null?Date.now():performance.now()+offset
 return {change,packet,receive,reset,now}
})()
// How the ship this pilot walked away from stands, for the ship friends see.
// 99 is no ship on this ground.
function parkedShip(){
 const {ship}=s
 return ship&&!(ship.altitude>0)&&(ship.body??s.body)===s.body?Math.atan2(Math.sin(ship.yaw),Math.cos(ship.yaw))||0:99
}
function snapshot(){
 // A friend sees the sitter on the seat, not where they walked up to it.
 const seat=s.walk&&typeof fieldcraft!=='undefined'?fieldcraft.seatPose:null
 if(seat){
  const z=(s.feet||0)+seat.h-1.72-alpine.hydro().elevation(...alpine.local(seat))
  return [s.body,seat.lat,seat.lon,s.h,seat.yaw,2,0,s.time,s.climate,0,s.fast?1:0,-1,0,parkedShip(),z,s.ship?.lat??s.lat,s.ship?.lon??s.lon]
 }
 // The head may turn while the body, or the animal under it, keeps its way.
 const orbit=!s.walk?0:s.riding?s.third||s.riding.gaze?s.riding.orbit:0:s.third?s.walkOrbit||0:0
 return [s.body,s.lat,s.lon,s.h,s.yaw-orbit,s.walk?2:s.landed?1:0,s.v,s.time,s.climate,s.launch?2:s.auto?1:0,s.fast?1:0,s.trip?.to??-1,s.trip?.time||0,s.walk?parkedShip():s.pitch,(s.rover?s.rover.z-s.feet:s.jump||0)+forge.offset(s),s.ship?.lat??s.lat,s.ship?.lon??s.lon]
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
 $('sharedSite').hidden=!previewCrewHost||joined
 $('sharedSite').href=gameSite+'/'
 $('host').hidden=$('sharedWorld').hidden=!!room;$('online').hidden=!room
 $('crewCount').textContent=room?'Crew '+(peers.size+1):'Co-op'
 $('crewButton').classList.toggle('live',!!room&&joined)
 if(!room){$('crewInfo').textContent='Fly together and share a wildlife survey. Anyone in the crew can change the time and weather.';return}
 $('copy').disabled=!joined
 $('invite').value=joined?inviteOrigin+(room===sharedRoom?'/world':'/#crew='+room):''
 $('leave').textContent=room===sharedRoom?'Leave shared world':'Leave room'
 $('invite').placeholder='Waiting for room…'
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
  entry.querySelector('div').firstChild.textContent=callsign(id)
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
 if(s.pod)q.pod=s.pod
 s=q;keys={};drag=null;joyX=joyY=0;firstPerson=q.walk;openPanel('');displays();notify('Joined '+callsign(id))
}
// Load the page again for a world that stands on other land.
async function reopen(hash){
 try{await globalThis.worlds?.keep()}catch(e){notify(e.message);return}
 const {history,location:{pathname}}=globalThis.voyage?.page||globalThis
 history.replaceState(null,'',pathname+hash);(globalThis.voyage?.page||globalThis).location.reload()
}
function startRoom(key,join,live=previewCrewHost&&!join){
 if(globalThis.groundId){
  if(!join)return notify('Return to Earth to start a crew')
  s=home();return worlds.changeBody()
 }
 if(globalThis.fieldSession)return notify('Leave the sandbox before joining a crew')
 // Only its own page keeps the shared world apart from the solo save.
 if(key===sharedRoom&&globalThis.account&&!account.shared)return visitShared()
 // The mountains are built once, while the game loads.
 if(earthBoot.landOf(key)!==earthBoot.land)return reopen('#'+(live?'live':'')+'crew='+key)
 liveCrew=live;inviteOrigin=''
 // The shared world never opens a solo save, so there is none to set aside.
 const initialWater=key===sharedRoom?null:globalThis.worlds?.pauseSolo()
 // Region-scale God edits are not exported to a crew. Use saved water
 // only when both worlds share the same terrain.
 const compatible=!join&&initialWater&&!forge.history().some(r=>r.op[4]>=44&&r.op[4]<=49)
 roomSky.reset();forge.world(key,!join);room=key;joined=false;joinNew=join&&!(key===sharedRoom&&account.arrival);previousBits=0;peers.clear();journalMask=0;crewSightings.clear()
 if(compatible)worlds.resumeWater(initialWater)
 netState='Connecting to expedition…';sequence++
 ;(globalThis.voyage?.page||globalThis).history.replaceState(null,'',key===sharedRoom?'/world':location.pathname+(liveCrew?'#livecrew=':'#crew=')+key)
 crewUI();syncCrew(sequence)
}
function leaveRoom(){
 if(!room)return
 const body=JSON.stringify({room,pilot:pilotId,leave:true})
 fetch(crewEndpoint(),{method:'POST',headers:{'content-type':'application/json'},body,keepalive:true}).catch(()=>{})
 if(room===sharedRoom){room='';sequence++;(globalThis.voyage?.page||globalThis).location.assign('/');return}
 if(earthBoot.landOf()!==earthBoot.land){room='';sequence++;reopen('');return}
 roomSky.reset();forge.world('');room='';peers.clear();sequence++;journalMask=0;crewSightings.clear();joined=false
 ;(globalThis.voyage?.page||globalThis).history.replaceState(null,'',location.pathname);crewUI();globalThis.worlds?.resumeSolo()
}
// The service turns away a request that holds anything it cannot read, and the
// same request would be turned away for ever. Find the part at fault: first
// send no poses, then one queued action at a time, and drop the one refused.
const crewTrouble={level:0,until:0,retry:false}
function crewRefused(msg){
 const {edits,events}=msg
 crewTrouble.retry=true
 // With nothing left to take out, wait as for any lost connection.
 if(crewTrouble.level&&!edits.length&&!events.length)crewTrouble.retry=false
 if(!crewTrouble.level||!edits.length&&!events.length){crewTrouble.level=1;crewTrouble.until=performance.now()+5000}
 else if(edits.length+events.length>1)crewTrouble.level=2
 else if(edits.length)forge.refuse(edits[0][0])
 else liveWorld.refuse(events[0][0])
}
function crewPacket(bits){
 const {level}=crewTrouble,few=level>1?1:undefined
 const list=forge.payload(few),live=liveWorld.packet(level>1&&list.edits.length?0:few)
 const msg={room,pilot:pilotId,state:snapshot(),environment:roomSky.packet(),wild:[...extraSightings],seen:bits,...list}
 if(level)return {...msg,eventCursor:live.eventCursor,events:live.events}
 const path=crewMotion.packet(msg.state)
 if(path)msg.path=path
 const load=fieldcraft.inHands?.(msg.state[4])
 if(load)msg.load=load
 const marks=globalThis.waymarks?.packet()
 if(marks)msg.marks=marks
 const toon=globalThis.toonMaker?.packet()
 if(toon)msg.toon=toon
 Object.assign(msg,{motion:flightMotion(s),pets:companions.packet().slice(0,256),herd:herd.packet(),...live})
 if(JSON.stringify(msg).length>65000)msg.poses=[]
 if(typeof crewWater!=='undefined')msg.flow=crewWater.packet(msg)
 return msg
}
async function syncCrew(seq){
 if(seq!==sequence||!room)return
 const bits=scanMask&~previousBits
 try{
  const start=performance.now()
  const msg=crewPacket(bits)
  const res=await fetch(crewEndpoint(),{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(msg),signal:AbortSignal.timeout(5500)})
  if(seq!==sequence)return
  if(res.status===400||res.status===413)crewRefused(msg)
  if(!res.ok)throw Error('Room unavailable')
  const data=await res.json()
  if(seq!==sequence)return
  inviteOrigin=liveCrew?gameSite:location.origin
  if(!inviteOrigin||!Array.isArray(data.peers))throw Error('No shared room')
  forge.receive(data);roomSky.receive(data,start);liveWorld.receive(data)
  if(crewTrouble.level&&performance.now()>crewTrouble.until&&!forge.queued()&&!liveWorld.queued())crewTrouble.level=0
  if(typeof crewWater!=='undefined')crewWater.receive(data)
  const now=performance.now(),ids=new Set()
  for(const item of data.peers){
   const a=item.state,id=item.id,old=peers.get(id)
   if(!validBody(a[0])||Math.abs(a[1])>Math.PI/2||Math.abs(a[2])>Math.PI||a[3]<0||a[3]>1e9||a[6]>1e10||a[6]<0||a[7]<0||a[7]>1e9)continue
   ids.add(id)
   if(!old||old.stamp!==data.now-item.age)peers.set(id,{a,from:crewSettle(old,now)||a,at:now,span:old?Math.max(200,Math.min(900,mix(old.span||300,(now-old.at)*1.08,.3))):300,ticked:old&&old.a[7]===a[7]?old.ticked:now,stamp:data.now-item.age,motion:crewMotion.feed(old?.motion||crewMotion.track(),a,item.age),group:old?.group,strides:old?.strides,mountGait:old?.mountGait})
  }
  for(const id of peers.keys())if(!ids.has(id))peers.delete(id)
  globalThis.account?.meet([...ids])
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
  if(crewTrouble.retry){crewTrouble.retry=false;setTimeout(()=>syncCrew(seq),200);return}
  netState=liveCrew?'Can’t reach the shared game. Retrying…':'Connection lost. Reconnecting…'
  joined=false
 }
 crewUI()
 setTimeout(()=>syncCrew(seq),joined?(forge.queued()||liveWorld.queued()?55:document.hidden?2400:peers.size?230:850):2400)
}
function crewBlend(p,{a,from,at,span}){
 return from[0]===a[0]&&from[5]===a[5]?sat(((p.crewTime??performance.now())-at)/(span||300)):1
}
// Animals move from where they are in the picture now to where the news has
// them, over the usual time between two pieces of news. A fixed time made
// them stop and start.
function crewSettle(old,now){
 if(!old)return
 const t=crewBlend({crewTime:now},old),a=[...old.a]
 if(t<1)for(const [k,turns] of [[17,[7]],[20,[3,4]]]){
  const rows=a[k],before=new Map((old.from[k]||[]).map(r=>[r[0],r]))
  if(!Array.isArray(rows))continue
  a[k]=rows.map(row=>{
   const from=before.get(row[0])
   if(!from)return row
   return row.map((v,i)=>k===17&&(i<5||i>8)||!i||typeof v!=='number'||typeof from[i]!=='number'?v:
    turns.includes(i)?from[i]+Math.atan2(Math.sin(v-from[i]),Math.cos(v-from[i]))*t:mix(from[i],v,t))
  })
 }
 return a
}
function crewVector(p,peer){
 const {lat,lon}=crewMotion.pose(peer,p.crewTime)
 if(p.body===0){
  const x=(lon-p.lon)*R*Math.cos(HOME_LAT),y=(lat-p.lat)*R,d=Math.hypot(x,y)
  if(d<1600)return [x,y,d]
 }
 return surfaceDelta(p,lat,lon)
}
function drawPeers(p){
 if(!joined||s.trip)return
 for(const [id,peer] of peers){
  const {a}=peer
  if(a[0]!==p.body||a[11]>=0)continue
  const way=crewMotion.pose(peer,p.crewTime)
  let [e,n,d]=crewVector(p,peer)
  if(d>600000)continue
  const foot=way.mode===2
  if(foot&&d<.35)continue
  const z=way.h-p.h+(foot?way.lift:way.mode===1?1.8:2)+alpine.height(p,e,n)-alpine.height(p)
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
  if(foot&&a[22]?.[0]===2){
   const sport=a[22][22]===1
   ctx.fillStyle='#131e2b'
   for(const i of [-1,1])ctx.fillRect(i*.98-.21,-.61,.42,.61)
   ctx.fillStyle=sport?'#ef4535':'#bdcddd'
   ctx.fillRect(-1.23,-.94,2.46,.62)
   ctx.fillStyle='#213744';ctx.fillRect(-.95,-1.25,1.9,.37)
  }else if(foot){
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
if(previewCrewHost)crewUI()
$('host').onclick=()=>{
 const key=keygen()
 // The version nibble is fixed in UUIDs. A custom v8 key marks the
 // new terrain recipe without changing room length or invite syntax.
 const streams=globalThis.worldVault?.current?.streams===1
 const race=alpine.hydro()?.racewayEnabled?.(-1)
 // b and c also carry the newer mountains of source/landform.h.
 const land=streams&&earthBoot.land
 const recipe=key.slice(0,12)+(land?(race?'c':'b'):race?(streams?'a':'9'):(streams?'8':'4'))+key.slice(13)
 // A room copies this world's builds, so it keeps the same farms and city.
 startRoom(civic.invite(recipe),false)
}
$('leave').onclick=leaveRoom
async function visitShared(){
 try{await globalThis.worlds?.keep()}catch(e){notify(e.message);return}
 ;(globalThis.voyage?.page||globalThis).location.assign('/world')
}
$('sharedWorld').onclick=visitShared
$('copy').onclick=async()=>{
 if(!joined||!room||!$('invite').value)return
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
function joinCrewFromLink(){
 if(globalThis.account?.shared&&!location.hash){if(room!==sharedRoom)startRoom(sharedRoom,true);return}
 const match=location.hash.match(/^#(live)?crew=([a-f0-9]{32})$/i)
 if(!match||globalThis.fieldSession)return
 const key=match[2].toLowerCase()
 if(key===room)return
 if(room)leaveRoom()
 startRoom(key,true,previewCrewHost&&!!match[1])
}
window.addEventListener('hashchange',()=>{if(started)joinCrewFromLink()})
