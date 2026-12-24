// Every door a building came with, in Pinecrest, the towns and on the farms,
// and what the village's fittings leave room for. The engine (source/doors.h,
// fittings.h) owns every piece, its contact and its picture. This file opens
// doors, and asks fittings to step aside where a player has already built. Nothing here is saved: doors are as
// their builders left them when a world opens, and room for a build follows from the build itself.
globalThis.villageDoors=(()=>{
 const reach=2.1,hold=.1
 const moving=new Map(),guests=new Map()
 const far=(x,y)=>Math.abs(x)>60||y<-60||y>75
 let mesh,boxes=[],stamp,geo
 const engine=()=>{
  const m=typeof alpine==='undefined'?null:alpine.hydro?.()
  if(!m?.doorsNear||s.body)return
  return m
 }
 const row=(m,at,n)=>at?Array.from(new Float32Array(m.memory.buffer,at,n)):null
 function door(m,i){
  const q=row(m,m.doorAt(i),12)
  if(!q||!q[7])return null
  const [x,y,z,half,tall,state,swing,,ax,ay,leaves,hang]=q
  // Metres along the wall and into the building.
  const local=(u,v)=>[(u-x)*ax+(v-y)*ay,(v-y)*ax-(u-x)*ay]
  return {i,x,y,z,half,tall,state,swing,ax,ay,leaves,slides:hang>2,hand:hang>2?hang-4:hang,local}
 }
 const near=(m,x,y,r)=>{const at=m.doorsNear(x,y,r);return Array.from(new Int32Array(m.memory.buffer,at+4,new Int32Array(m.memory.buffer,at,1)[0]))}
 const feet=()=>(s.feet??mesh?.elevation(...alpine.local(s))??0)+(s.jump||0)
 // The door in front of a walker, by the same rule as a player's own doors:
 // near enough to reach, and in view. An open one answers from its doorway.
 function use(x,y){
  const m=engine();if(!m)return null
  mesh=m
  const list=[],z=feet()
  for(const i of near(m,x,y,4)){
   const d=door(m,i)
   if(!d||Math.abs(d.z-z)>1.2)continue
   const [u,v]=d.local(x,y),range=Math.hypot(Math.max(0,Math.abs(u)-d.half),v)
   if(range<=reach)list.push({d,key:i,hull:aiming.box(d.x,d.y,Math.abs(d.ax)*d.half+Math.abs(d.ay)*.08,Math.abs(d.ay)*d.half+Math.abs(d.ax)*.08,d.z,d.z+d.tall),range,facing:.42,open:true})
  }
  const found=list.length?aiming.pick('village door',aiming.line(z-(s.jump||0),m),list):null
  return found&&{label:found.d.state?'Close door':'Open door',village:found.d.i,range:found.range,aim:found.aim}
 }
 function turn(i,state){
  const d=door(mesh,i);if(!d||d.state===state)return false
  mesh.turnDoor(i,state)
  // One leaf of planks, 5 cm thick.
  const kg=560*(d.leaves>1?1:2)*d.half*d.tall*.05
  moving.set(i,{from:d.swing,to:state,start:s.time,time:things.swingTime(kg),slow:Math.min(1,kg/60)})
  return true
 }
 // Returns what the glove does, 'blocked', or nothing at all.
 function press(i){
  const m=engine();if(!m)return
  mesh=m
  const d=door(m,i);if(!d||moving.has(i))return
  const [x,y]=alpine.local(s),[u,v]=d.local(x,y)
  if(d.state&&Math.abs(u)<d.half+.1&&Math.abs(v)<.34)return 'blocked'
  guests.delete(i)
  // Away from whoever opens it, unless something stands there.
  const away=d.slides||v<0?1:-1,state=d.state?0:m.doorFits(i,away)||!m.doorFits(i,-away)?away:-away
  if(!turn(i,state))return
  if(typeof liveWorld!=='undefined')liveWorld.post([12,i,state])
  const side=v<0?-1:1,k=d.leaves>1?u<0?-1:1:d.hand
  return {open:!d.state,at:()=>pull(door(mesh,i)||d,k,side)}
 }
 // Where the hand holds: the bar on this side of one leaf.
 function pull(d,k,side){
  const wide=d.leaves>1?d.half:2*d.half,a=d.slides?0:d.swing*Math.PI/2,r=wide-.12
  const across=side*(.115+.03),along=d.slides?Math.abs(d.swing)*.94*wide:0
  // Turning a leaf inwards moves its outer face toward the middle.
  const u=k*(d.half+along-r*Math.cos(a))+k*across*Math.sin(a),v=r*Math.sin(a)+across*Math.cos(a)
  return [d.x+u*d.ax-v*d.ay,d.y+u*d.ay+v*d.ax,d.z+1.07]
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
   list.push([x,y])
  }
  for(const i of new Set([...guests.keys(),...list.flatMap(([x,y])=>near(m,x,y,3.5))])){
   const d=door(m,i);if(!d){guests.delete(i);continue}
   const inside=q=>{const [u,v]=d.local(...q);return Math.abs(u)<d.half+.15&&Math.abs(v)<1.1}
   const at=list.find(inside)
   if(at){
    if(!d.state&&!moving.has(i))turn(i,d.slides||d.local(...at)[1]<0?1:-1),guests.set(i,s.time)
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
  if(!m.villageDoors()||typeof forge==='undefined'||typeof fieldcraft==='undefined'||!fieldcraft.standingTimber)return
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
 return {use,press,tick,lights}
})()
