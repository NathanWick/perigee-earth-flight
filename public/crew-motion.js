// How friends move on this screen. The room is asked only a few times a
// second, so each pilot sends the way since the last few requests as well:
// about fifteen places a second, each with the body as their own game draws
// it. This page plays that way back a moment later, at an even pace.
const crewMotion=(()=>{
 // A body is one row of numbers: the 80 slots of playerPose() in camp.h, then
 // the held tool, the saw and what both arms hold. Slots 1 to 4 depend on who is looking, so they
 // carry the eye above the feet, the tilt of the head and a mark instead.
 const slots=120,tool=80,saw=92,strokes=105,arms=108
 const toolSlots=[180,181,182,248,249,250]
 const step=62,most=20,vehicle=27
 // These choose a shape or a state. Nothing lies between two of them.
 const whole=new Set([0,4,8,9,13,14,16,23,36,38,40,41,46,tool+2,tool+3,tool+6,tool+11,saw+11,strokes+2,arms+3])
 const strokes=new Set([tool+1,tool+4,saw+10])
 const wrap=v=>Math.atan2(Math.sin(v),Math.cos(v))
 const metres=lat=>R*Math.max(1e-6,Math.cos(lat))
 let rows=[],posts=[0,0],last=-Infinity,frame=-Infinity,turns={},ready=false,scratch,key=''
 // A wheel or a stride goes round more than once between two rows. Count on
 // while it can still be told which way it went.
 function unwind(name,angle){
  const o=turns[name]
  if(!o)return turns[name]={angle,sum:wrap(angle)},turns[name].sum
  o.sum+=wrap(angle-o.angle);o.angle=angle
  // Both ends of a lap look the same, so a very long walk may start over.
  if(Math.abs(o.sum)>5000)o.sum=wrap(o.sum)
  return o.sum
 }
 const round=v=>Math.round(v*1000)/1000
 function due(){
  if(typeof joined==='undefined'||!joined||!peers.size){if(rows.length)rows=[];return ready=false}
  return ready=performance.now()-last>=step
 }
 // Called once for every picture, with the view it was drawn from.
 function record(p,seen){
  if(!joined||!peers.size||s.trip)return
  const now=performance.now()
  if(now-frame>400)turns={}
  frame=now
  const q=snapshot(),mode=s.rover?3:q[5],spin=mode===3?unwind('wheel',s.rover.spin||0):mode===2?unwind('stride',s.stride||0):0
  // The picture has already decided whether this is the one, body and all.
  if(seen?!ready:now-last<step)return
  last=now
  const place=q[0]+':'+(mode>1?2:0)
  if(place!==key){key=place;rows=[]}
  let pose=null,lift=q[14]
  if(mode===3){
   pose=new Float32Array(vehicle);buggy.pose(pose,s);pose[4]=1;pose[9]=spin
  }else if(mode===2&&seen?.body){
   pose=seen.body;pose[5]=spin
   lift=seen.ground+(p.jump??s.jump??0)-q[3]
  }
  // The picture sits between two steps of the physics, and so does the body.
  const near=mode>1&&p.walk&&!p.sitting&&Math.abs(p.lat-q[1])*R<4&&Math.abs(wrap(p.lon-q[2]))*metres(q[1])<4
  rows.push({at:now,lat:near?p.lat:q[1],lon:near?p.lon:q[2],h:q[3],lift,yaw:q[4],v:q[6],mode,pose})
  while(rows.length>60)rows.shift()
 }
 function packet(state){
  const now=performance.now(),since=posts[0]
  posts=[posts[1],now]
  if(!rows.length||now-rows.at(-1).at>1500)return
  let list=rows.filter(r=>r.at>since&&now-r.at<1900)
  while(list.length>most)list=list.filter((r,i)=>(list.length-1-i)%2===0)
  const out=[Math.round(now)]
  let old=[]
  let mode=-1
  for(const r of list){
   const row=[Math.round(now-r.at),Math.round((r.lon-state[2])*metres(state[1])*1000),Math.round((r.lat-state[1])*R*1000),round(r.h),round(r.lift),Math.round(wrap(r.yaw)*1e4)/1e4,round(r.v),r.mode]
   if(row.some(v=>!Number.isFinite(v)))continue
   if(r.mode!==mode){mode=r.mode;old=[]}
   if(r.pose){
    row.push(1)
    r.pose.forEach((v,i)=>{
     const n=round(v)
     if(Number.isFinite(n)&&n!==(old[i]||0)){row.push(i,n);old[i]=n}
    })
   }
   out.push(row)
  }
  return out.length>1?out:undefined
 }
 const track=()=>({rows:[],offset:null,delay:380,play:null,at:0,waits:[],from:null})
 // The rows of one request, back on the sender's clock.
 function feed(t,state,age){
  const now=performance.now(),path=state[25]
  if(!Array.isArray(path)){t.rows=[];return t}
  const sent=path[0],late=now-(age||0)-sent
  // How far their clock is behind this one, with the quickest trip of late.
  if(t.offset==null||Math.abs(late-t.offset)>4000){t.rows=[];t.offset=late}
  else{
   // A better guess moves the clock, not the friend.
   const next=Math.min(late,t.offset+.5)
   t.delay+=t.offset-next;t.offset=next
  }
  const end=t.rows.at(-1)?.at??-Infinity
  let pose=[],mode=-1
  for(let i=1;i<path.length;i++){
   const [back,x,y,h,lift,yaw,v,kind,has,...pairs]=path[i],at=sent-back
   if(kind!==mode){mode=kind;pose=[]}
   if(has)for(let j=0;j<pairs.length;j+=2)pose[pairs[j]]=pairs[j+1]
   if(at<=end+1)continue
   const lat=state[1]+y/1000/R
   const row={at,body:state[0],lat,lon:state[2]+x/1000/metres(state[1]),h,lift,yaw,v,mode:kind,pose:has?Float32Array.from({length:kind===3?vehicle:slots},(_,j)=>pose[j]||0):null}
   t.rows.push(row)
  }
  while(t.rows.length>80)t.rows.shift()
  // The pace of these deliveries decides how far behind to play.
  if(Number.isFinite(end)&&t.rows.at(-1).at>end){
   t.waits.push(now-t.offset-end);if(t.waits.length>120)t.waits.shift()
  }
  return t
 }
 function between(a,b,k,out){
  if(!a.pose||!b.pose||a.mode!==b.mode)return (k<.5?a:b).pose
  const u=a.pose,v=b.pose,car=a.mode===3
  out??=new Float32Array(slots)
  for(let i=0;i<u.length;i++){
   if(car)out[i]=[0,4,22].includes(i)?v[i]:u[i]+(v[i]-u[i])*k
   else if(whole.has(i))out[i]=k<.5?u[i]:v[i]
   // A stroke runs from 0 to 1 and starts again.
   else if(strokes.has(i))out[i]=v[i]<u[i]?v[i]:u[i]+(v[i]-u[i])*k
   else if(i===11||i===12)out[i]=u[i]+wrap(v[i]-u[i])*k
   else out[i]=u[i]+(v[i]-u[i])*k
  }
  return car?out.subarray(0,vehicle):out
 }
 // Where a friend is in this picture. Everything that draws or measures one
 // asks here, so that the body, the name and the animal under it agree.
 function pose(peer,now=performance.now()){
  if(Math.abs(now-peer.shown?.at)<3)return peer.shown
  const {a,from,motion:t}=peer
  if(!t?.rows.length||t.rows.at(-1).body!==a[0]||a[11]>=0){
   const k=crewBlend({crewTime:now},peer)
   return peer.shown={at:now,lat:mix(from[1],a[1],k),lon:from[2]+wrap(a[2]-from[2])*k,h:mix(from[3],a[3],k),lift:mix(from[14],a[14],k),
    yaw:from[4]+wrap(a[4]-from[4])*k,v:a[6],mode:a[5],body:null,car:null}
  }
  const dt=Math.max(0,Math.min(500,now-t.at)),want=Math.max(160,Math.min(1500,Math.max(300,...t.waits)+30))
  // Ease into a longer or shorter wait: a few percent faster or slower, never a jump.
  if(t.play==null||now-t.at>1500)t.delay=want
  else t.delay+=Math.max(-.03*dt,Math.min(.1*dt,want-t.delay))
  t.at=now
  // Out of news: stand still and wait longer from now on, so that nothing in
  // between is skipped when it comes.
  t.delay=Math.min(2500,Math.max(t.delay,now-t.offset-t.rows.at(-1).at))
  const goal=now-t.offset-t.delay
  t.play=t.play==null||Math.abs(goal-t.play)>900?goal:Math.max(t.play,goal)
  const rows=t.rows
  let i=rows.length-1
  while(i>0&&rows[i].at>t.play)i--
  const u=rows[i],v=rows[Math.min(i+1,rows.length-1)]
  if(i>2)rows.splice(0,i-2)
  let k=v===u?1:Math.max(0,Math.min(1,(t.play-u.at)/(v.at-u.at)))
  const far=Math.hypot(v.lat-u.lat,wrap(v.lon-u.lon)*Math.cos(u.lat))*R,gap=(v.at-u.at)/1000
  // Quick travel, a respawn or a pause is no walk.
  if(far>6+3*gap*Math.max(u.v,v.v)||u.mode!==v.mode)k=k<1?0:1
  const body=between(u,v,k,t.out??=new Float32Array(slots)),mode=(k<.5?u:v).mode
  return peer.shown={at:now,lat:mix(u.lat,v.lat,k),lon:u.lon+wrap(v.lon-u.lon)*k,h:mix(u.h,v.h,k),lift:mix(u.lift,v.lift,k),yaw:u.yaw+wrap(v.yaw-u.yaw)*k,v:mix(u.v,v.v,k),
   mode:mode===3?2:mode,body:mode===2?body:null,car:mode===3?body:null}
 }
 // The own body as others see it, from the slots the picture has just used.
 function own(avatar,config,m,eye,heading,yaw,ground){
  scratch??=new Float32Array(slots)
  scratch.fill(0);scratch.set(avatar.subarray(0,80))
  scratch[1]=eye;scratch[2]=s.tilt||0;scratch[3]=0;scratch[4]=1;scratch[11]=heading
  toolSlots.forEach((n,i)=>scratch[tool+i]=config[n])
  if(m.toolPose)scratch.set(new Float32Array(m.memory.buffer,m.toolPose(),5),tool+6)
  if(m.heldState){
   const [wood,,...stroke]=new Float32Array(m.memory.buffer,m.heldState(),5)
   scratch[tool+11]=wood;scratch.set(stroke,strokes)
  }
  if(m.sawPose&&config[182]){
   const blade=new Float32Array(m.memory.buffer,m.sawPose(),13)
   if(blade[9]>0)scratch.set(blade,saw)
  }
  const hold=typeof fieldcraft==='undefined'?null:fieldcraft.grip
  if(hold?.[3]>0){
   const [x,y]=alpine.local(s),dx=hold[0]-x,dy=hold[1]-y
   scratch.set([dx*Math.sin(yaw)+dy*Math.cos(yaw),dx*Math.cos(yaw)-dy*Math.sin(yaw),hold[2]-ground-(s.jump||0),...hold.slice(3,7)],arms)
  }
  return scratch.slice()
 }
 return {due,record,packet,track,feed,pose,own,slots,reset(){rows=[];posts=[0,0];key=''}}
})()
