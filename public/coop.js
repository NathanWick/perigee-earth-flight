// Use game coordinates exclusively. Room keys stay in the URL fragment.
// Short snapshots let players recover after a suspended tab or lost packet.
const keygen=()=>crypto.randomUUID().replaceAll('-','')
const pilotId=keygen(),peers=new Map()
let room='',joined=false,netState='',sequence=0,joinNew=false,previousBits=0
const names=['Vega','Pioneer','Arc','Skylark','Apollo','Aster','Ceres','Helix','Ibis','Echo','Quest','Tern']
function callsign(id){return names[parseInt(id.slice(0,2),16)%names.length]+' '+id.slice(2,4).toUpperCase()}
function snapshot(){
 return [s.body,s.lat,s.lon,s.h,s.yaw,s.walk?2:s.landed?1:0,s.v,s.time,s.climate,s.auto?1:0,s.fast?1:0,s.trip?.to??-1,s.trip?.time||0,s.pitch,s.jump||0,s.ship?.lat??s.lat,s.ship?.lon??s.lon]
}
function crewUI(){
 $('host').hidden=!!room;$('online').hidden=!room
 $('crewCount').textContent=room?'Crew '+(peers.size+1):'Co-op'
 $('crewButton').classList.toggle('live',!!room&&joined)
 if(!room){$('crewInfo').textContent='Start an online expedition. Invite friends to fly together and complete one wildlife survey.';return}
 $('invite').value=location.origin+'/#crew='+room
 $('crewInfo').textContent=netState||('You’re '+callsign(pilotId)+'. '+(peers.size?'Meet up to join a teammate at their current position.':'Send this link to bring friends into your expedition.'))
 const ids=Array.from(peers.keys()).sort()
 for(const entry of [...$('pilots').children])if(!ids.includes(entry.dataset.id))entry.remove()
 for(const id of ids){
  let entry=$('pilots').querySelector('[data-id="'+id+'"]'),peer=peers.get(id)
  if(!entry){
   entry=document.createElement('div');entry.className='member';entry.dataset.id=id
   let label=lineElement('div',callsign(id)),action=lineElement('button','Meet up')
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
 const q=initial()
 q.body=body;q.time=time;q.landed=!!mode;q.walk=mode===2;q.pitch=pitch
 q.climate=climate;q.auto=!!auto;q.fast=!!fast;q.v=speed
 setGeo(q,lat,lon,yaw,h)
 const axis=enu(unit(q.pos))
 q.vel=mode?[0,0,0]:add(mul(q.nose,speed*Math.cos(pitch)),axis[2],-speed*Math.sin(pitch))
 if(q.walk){
  Object.assign(q,{ship:{lat:slat,lon:slon,yaw},jv:0,jump:0,stride:0,east:0,north:0,tilt:.015,v:0})
 }
 displace(q,Math.cos(yaw)*4-Math.sin(yaw)*6,-Math.sin(yaw)*4-Math.cos(yaw)*6)
 s=q;keys={};drag=null;firstPerson=q.walk;openPanel('');displays();notify('Joined '+callsign(id))
}
function startRoom(key,join){
 room=key;joined=false;joinNew=join;previousBits=0;peers.clear();journalMask=0
 netState='Connecting to expedition…';sequence++
 history.replaceState(null,'',location.pathname+'#crew='+key)
 crewUI();syncCrew(sequence)
}
function leaveRoom(){
 if(!room)return
 const body=JSON.stringify({room,pilot:pilotId,leave:true})
 fetch('/api/crew',{method:'POST',headers:{'content-type':'application/json'},body,keepalive:true}).catch(()=>{})
 room='';peers.clear();sequence++;journalMask=0;joined=false
 history.replaceState(null,'',location.pathname);crewUI()
}
async function syncCrew(seq){
 if(seq!==sequence||!room)return
 const bits=scanMask&~previousBits
 try{
  const res=await fetch('/api/crew',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({room,pilot:pilotId,state:snapshot(),seen:bits}),signal:AbortSignal.timeout(5500)})
  if(!res.ok)throw Error('Room unavailable')
  const data=await res.json()
  if(seq!==sequence)return
  const now=performance.now(),ids=new Set()
  for(const item of data.peers){
   const a=item.state,id=item.id,old=peers.get(id)
   if(!validBody(a[0])||Math.abs(a[1])>Math.PI/2||Math.abs(a[2])>Math.PI||a[3]<0||a[3]>1e9||a[6]>1e10||a[6]<0||a[7]<0||a[7]>1e9)continue
   ids.add(id)
   if(!old||old.stamp!==data.now-item.age)peers.set(id,{a,from:old?.a||a,at:now,stamp:data.now-item.age})
  }
  for(const id of peers.keys())if(!ids.has(id))peers.delete(id)
  previousBits|=bits;netState='';joined=true;journalMask=data.seen
  if(joinNew&&started&&peers.size){
   const ready=Array.from(peers.keys()).find(id=>peers.get(id).a[11]<0)
   if(ready){meet(ready);joinNew=false}
  }
  if(!peers.size&&started)joinNew=false
 }catch{
  if(seq!==sequence)return
  netState='Connection lost. Reconnecting…';joined=false
 }
 crewUI()
 setTimeout(()=>syncCrew(seq),joined?(document.hidden?2400:peers.size?230:850):2400)
}
function drawPeers(p){
 if(!joined||s.trip)return
 for(const [id,peer] of peers){
  const {a,from,at}=peer
  if(a[0]!==p.body||a[11]>=0)continue
  const t=from[0]===a[0]?sat((performance.now()-at)/300):1
  const lat=mix(from[1],a[1],t),lon=from[2]+Math.atan2(Math.sin(a[2]-from[2]),Math.cos(a[2]-from[2]))*t
  let [e,n,d]=surfaceDelta(p,lat,lon)
  if(d>600000)continue
  const foot=a[5]===2
  if(a[5]===1){e+=Math.sin(a[4])*24.65;n+=Math.cos(a[4])*24.65}
  const z=mix(from[3],a[3],t)-p.h+(foot?a[14]:a[5]===1?1.8:2)
  let pt=pointInView(p,e,n,z),name=callsign(id)+' · '+(d>1000?(d/1000).toFixed(1)+' km':Math.round(d)+' m')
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
$('host').onclick=()=>startRoom(keygen(),false)
$('leave').onclick=leaveRoom
$('copy').onclick=async()=>{
 try{await navigator.clipboard.writeText($('invite').value);$('copy').textContent='Copied';setTimeout(()=>$('copy').textContent='Copy',1800)}
 catch{$('invite').select();notify('Select and copy the invite link')}
}
$('invite').onclick=()=> $('invite').select()
const inviteKey=location.hash.match(/^#crew=([a-f0-9]{32})$/)
if(inviteKey)startRoom(inviteKey[1],true)
