// The doors of Pinecrest's houses, and what their fittings leave room for.
// The engine (source/fittings.h) owns every piece, its contact and its
// picture. This file opens doors, and asks fittings to step aside where a
// player has already built. Nothing here is saved: doors are shut when a
// world opens, and room for a build follows from the build itself.
globalThis.villageDoors=(()=>{
 const reach=2.1,hold=.1
 const moving=new Map(),guests=new Map()
 const far=(x,y)=>Math.abs(x)>60||y<-60||y>75
 let mesh,boxes=[],stamp,geo
 const engine=()=>{
  const m=typeof alpine==='undefined'?null:alpine.hydro?.()
  if(!m?.villageDoors||s.body||!m.villageDoors())return
  return m
 }
 const row=(m,at,n)=>at?Array.from(new Float32Array(m.memory.buffer,at,n)):null
 function door(m,i){
  const q=row(m,m.villageDoor(i),8)
  return q&&q[7]?{i,x:q[0],y:q[1],z:q[2],half:q[3],tall:q[4],state:q[5],swing:q[6]}:null
 }
 const feet=()=>(s.feet??mesh?.elevation(...alpine.local(s))??0)+(s.jump||0)
 // The door in front of a walker, by the same rule as a player's own doors:
 // near enough to reach, and in view. An open one answers from its doorway.
 function near(x,y,z=feet()){
  if(far(x,y))return null
  const m=engine();if(!m)return null
  mesh=m
  let best=null
  for(let i=m.villageDoors()-1;i>=0;i--){
   const d=door(m,i)
   if(!d||Math.abs(d.x-x)>4||Math.abs(d.y-y)>4||Math.abs(d.z-z)>1.2)continue
   const a=Math.max(d.x-d.half,Math.min(d.x+d.half,x)),range=Math.hypot(a-x,d.y-y)
   if(range>reach)continue
   const l=Math.hypot(d.x-x,d.y-y),facing=l<.45?.6:((d.x-x)*Math.sin(s.yaw)+(d.y-y)*Math.cos(s.yaw))/l
   if(facing<.42)continue
   const score=range+1.5*(1-facing)
   if(!best||score<best.score)best={d,score,range}
  }
  return best
 }
 function use(x,y){
  const found=near(x,y)
  return found&&{label:found.d.state?'Close door':'Open door',village:found.d.i,range:found.range}
 }
 function turn(i,state){
  const d=door(mesh,i);if(!d||d.state===state)return false
  mesh.turnDoor(i,state)
  // One leaf of planks, 5 cm thick.
  const kg=560*d.half*d.tall*.05
  moving.set(i,{from:d.swing,to:state,start:s.time,time:things.swingTime(kg),slow:Math.min(1,kg/60)})
  return true
 }
 // Returns what the glove does, 'blocked', or nothing at all.
 function press(i){
  const m=engine();if(!m)return
  mesh=m
  const d=door(m,i);if(!d||moving.has(i))return
  const [x,y]=alpine.local(s)
  if(d.state&&Math.abs(x-d.x)<d.half+.1&&Math.abs(y-d.y)<.34)return 'blocked'
  guests.delete(i)
  // Away from whoever opens it.
  const state=d.state?0:y<d.y?1:-1
  if(!turn(i,state))return
  if(typeof liveWorld!=='undefined')liveWorld.post([12,i,state])
  const side=y<d.y?-1:1,k=x<d.x?-1:1
  return {open:!d.state,at:()=>pull(door(mesh,i)||d,k,side)}
 }
 // Where the hand holds: the bar on this side of one leaf.
 function pull(d,k,side){
  const a=d.swing*Math.PI/2,r=d.half-.12
  const across=side*(.115+.03)
  // Turning a leaf north moves its south face toward the middle.
  return [d.x+k*(d.half-r*Math.cos(a))+k*across*Math.sin(a),d.y+r*Math.sin(a)+across*Math.cos(a),d.z+1.07]
 }
 function tick(){
  const m=engine();if(!m){moving.clear();guests.clear();return}
  mesh=m
  for(const [i,q] of moving){
   const t=(s.time-q.start-hold)/q.time
   if(s.time<q.start||t>=1){m.swingDoor(i,q.to);moving.delete(i)}
   else if(t>0)m.swingDoor(i,q.from+(q.to-q.from)*things.ease(t,q.slow))
  }
  visit(m);room(m)
 }
 // A door a friend opens or shuts turns here too.
 if(typeof liveWorld!=='undefined')liveWorld.on(12,(a,event)=>{
  if(!a||event.mine)return
  const m=engine();if(!m)return
  mesh=m;guests.delete(a[1])
  if(event.age>3){if(door(m,a[1])){m.turnDoor(a[1],a[2]);m.swingDoor(a[1],a[2])}}
  else turn(a[1],a[2])
 })
 // Each player works the doors of their own picture. When a friend walks
 // through one that is shut here, it opens for them and shuts behind them.
 function visit(m){
  if(typeof peers==='undefined'||!peers.size&&!guests.size)return
  const list=[]
  for(const p of peers.values()){
   const a=p.a;if(!a||a[0]||a[5]!==2)continue
   const [x,y]=alpine.local({lat:a[1],lon:a[2]})
   if(Math.abs(x)<60&&Math.abs(y)<70)list.push([x,y])
  }
  for(let i=m.villageDoors()-1;i>=0;i--){
   const d=door(m,i);if(!d)continue
   const at=list.find(([x,y])=>Math.abs(x-d.x)<d.half+.15&&Math.abs(y-d.y)<1.1)
   if(at){
    if(!d.state&&!moving.has(i))turn(i,at[1]<d.y?1:-1),guests.set(i,s.time)
    else if(guests.has(i))guests.set(i,s.time)
   }else if(guests.has(i)&&(s.time-guests.get(i)>2.5||s.time<guests.get(i))){
    const [x,y]=alpine.local(s)
    if(Math.hypot(x-d.x,y-d.y)<1.5)continue
    guests.delete(i);if(d.state)turn(i,0)
   }
  }
 }
 // Anything a player built keeps its place. A door, window or piece of
 // furniture whose parts would run through it is left out.
 function room(m){
  if(typeof forge==='undefined'||typeof fieldcraft==='undefined'||!fieldcraft.standingTimber)return
  const next=forge.activityRevision+'/'+m.fittingGroups()+'/'+m.stockCount()
  if(next===stamp)return
  stamp=next
  geo||=createJoinery()
  if(boxes.length!==m.fittingGroups())boxes=Array.from({length:m.fittingGroups()},(_,i)=>row(m,m.fittingGroup(i),8))
  const list=fieldcraft.standingTimber(-52,-54,52,70).map(p=>{
   const {center,extent}=geo.bounds(p)
   return {p,center,size:[[1,0,0],[0,1,0],[0,0,1]].map(extent)}
  })
  for(const [i,b] of boxes.entries()){
   let full=false
   for(const t of list){
    if(t.center.some((v,k)=>v+t.size[k]<b[k]+.02||v-t.size[k]>b[k+3]-.02))continue
    for(let k=b[6];k<b[7]&&!full;k++){
     const q=row(m,m.fittingPose(k),13),thin=Math.min(q[6],q[12]||q[6])+Math.min(t.p[6],t.p[12]||t.p[6])
     if(!q[12])q.length=9
     full=geo.touching(t.p,q,-Math.min(.1,.7*thin))
    }
    if(full)break
   }
   m.crowdFitting(i,+full)
  }
  m.settleFittings()
 }
 // The lantern on each table lends its light at night, in a spare slot. A
 // negative strength marks a fixed lamp, as in the zoo (sanctuary.js).
 function lights(x,y,c){
  if(c[174]>=1||c[192]>=4||far(x,y))return
  const m=engine();if(!m)return
  const z=c[21]+1
  let best=8.5,at
  for(let i=m.villageLanterns()-1;i>=0;i--){
   const q=row(m,m.villageLantern(i),3)
   if(!q||Math.abs(q[2]-z)>2.6)continue
   const d=Math.hypot(q[0]-x,q[1]-y)
   if(d<best){best=d;at=q}
  }
  if(at)c.set([at[0],at[1],at[2]-.67,-1.35*Math.min(1,(8.5-best)/2)*(1-c[174])],193+4*c[192]++)
 }
 return {use,press,tick,lights,near}
})()
