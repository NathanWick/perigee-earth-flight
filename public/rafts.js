// Rafts use the persistent timber journal. Store each plank in assembly
// coordinates, so a later lashing still fits after the current moves it.
function createRafts(mesh,scope,beach,woodIndex=()=>0,geo){
 const groups=new Set(),spacing=.735,storage='perigee.raftMotion.v1'
 let sample,elapsed=0,saveTime=0,rider=null,positions={}
 try{positions=JSON.parse((globalThis.worldVault||localStorage).getItem(storage))||{}}catch{}
 function water(x,y,z){
  const m=mesh(),pointer=m.waterMotion(x,y,z)
  sample??=new Float32Array(m.memory.buffer,pointer,4)
  return sample
 }
 // After an explicit binding the deck can include perpendicular planks,
 // railings and walls. Only the low, flat raft boards supply buoyancy.
 // Apply the resulting displacement to the entire rigid assembly.
 function rigPoints(list){
  const points=new Set(list.map(t=>t.pose))
  for(const t of list){
   if(t.hinge)points.add(t.hinge.ends)
   if(t.control&&t===t.item.list[t.control.ids[0]])points.add(t.control.axis)
  }
  return points
 }
 function rig(list,key){
  const deck=list.filter(t=>t.hull&&Math.abs(t.pose[5]-t.pose[2])<.02&&Math.abs(t.pose[11])<.02)
  if(!deck.length)return
  const start=Math.min(...deck.map(t=>t.pose[2]))
  const parts=new Set()
  for(const t of deck){
   const p=t.pose
   if(p[2]>start+.12)continue
   const len=Math.hypot(p[3]-p[0],p[4]-p[1])
   parts.add({x:(p[0]+p[3])/2,y:(p[1]+p[4])/2,ax:(p[3]-p[0])/len,ay:(p[4]-p[1])/len,cm:t.cm})
  }
  const prior=scope()?null:positions[key]
  const [dx,dy,z]=prior?.length===3&&prior.every(Number.isFinite)?prior:[0,0,start]
  const points=rigPoints(list)
  const g={key,list,points,dx,dy,z,u:0,v:0,parts,age:0,float:false,last:[0,0,start]}
  for(const t of list)t.rig=g
  groups.add(g);sync(g)
 }
 // Ordinary timber supplies displacement too. Solve the submerged
 // cylinder segments and rectangular sections for the weight of the
 // whole assembly (550 kg/m³ timber, 1000 kg/m³ water, 65 kg rider).
 function hull(list){
  if(!list.length||list.some(t=>!t.placed||t.stage!==3||t.stock||t.rig||t.board))return
  const parts=new Set()
  let volume=0,base=Infinity,top=-Infinity
  for(const {pose:p,cm} of list){
   const [x,y,z,u,v,w]=p,len=Math.hypot(u-x,v-y,w-z)
   // An edge-on plank (e.g. the side of a dugout) displaces water
   // through its width. Account for the wedges removed at each end.
   const edge=p[12]&&Math.abs(p[11])>.998
   const half=edge?p[6]:p[12]||p[6],r=edge?p[12]:p[6]
   const loss=geo&&p[12]&&p[13]>=10?geo.miters(p).reduce((n,k)=>n+geo.trim(p,k,0),0):0
   const size=(len-loss)*(p[12]?4*r*half:Math.PI*r*r)
   volume+=size
   if(!len||Math.abs(w-z)>.035*len||p[12]&&!edge&&Math.abs(p[11])>.05)continue
   const mid=(z+w)*.5
   parts.add({x:(x+u)/2,y:(y+v)/2,ax:(u-x)/len,ay:(v-y)/len,cm,r,half,mid,size,round:!p[12]})
   base=Math.min(base,mid-half);top=Math.max(top,mid+half)
  }
  if(!parts.size||top-base>1.05)return
  // Leave the tallest courses out of the deck footprint. Raised
  // members still add their full mass and their actual displacement.
  const deck=new Set([...parts].filter(p=>p.mid-p.half<base+.12))
  function displaced(line){
   let total=0
   for(const p of parts){
    const d=Math.max(-1,Math.min(1,(line-p.mid)/p.half))
    total+=p.size*(p.round?.5+(Math.asin(d)+d*Math.sqrt(1-d*d))/Math.PI:.5+.5*d)
   }
   return total
  }
  function draft(load){
   let lo=base,hi=top
   for(let j=0;j<16;j++){
    const mid=(hi+lo)*.5
    if(displaced(mid)<load)lo=mid
    else hi=mid
   }
   return hi-base
  }
  const mass=kinds.materials.wood.density/1000*volume // tonnes
  if(displaced(top)<mass)return
  const unloaded=draft(mass),loaded=draft(mass+.065)
  return {parts:deck,mass,base,unloaded,loaded,ride:loaded<top-base-.01}
 }
 function afloat(list){
  const hullData=hull(list)
  if(!hullData||!mesh().waterMotion)return false
  const {parts,unloaded,base}=hullData
  for(const t of parts){
   for(const k of [-.48,0,.48]){
    const [line,depth]=water(t.x+t.ax*t.cm*.01*k,t.y+t.ay*t.cm*.01*k,t.mid)
    if(depth<unloaded+.025||Math.abs(line-base)>.32)return false
   }
  }
  return true
 }
 function launch(list,key){
  const h=hull(list)
  if(!h)return
  const prior=scope()?null:positions[key]
  const [dx,dy,z]=prior?.length===3&&prior.every(Number.isFinite)?prior:[0,0,h.base]
  const points=rigPoints(list)
  const g={...h,key,list,points,dx,dy,z,u:0,v:0,vz:0,age:0,float:true,last:[0,0,h.base],natural:true}
  for(const t of list)t.rig=g
  groups.add(g);sync(g)
 }
 function unrig(g){
  if(!g)return
  groups.delete(g)
  if(rider===g)rider=null
  if(!scope())delete positions[g.key]
  for(const t of g.list)t.rig=null
 }
 function sync(g){
  if(g.points){
   const next=[g.dx,g.dy,g.z]
   for(let j=0;j<3;j++){
    const d=next[j]-g.last[j]
    if(d)for(const p of g.points){p[j]+=d;p[j+3]+=d}
   }
   g.last=next
   return
  }
  for(const t of g.parts){
   const p=t.pose,u=t.ax*t.cm/200,v=t.ay*t.cm/200
   p[0]=t.x+g.dx-u;p[1]=t.y+g.dy-v;p[2]=g.z
   p[3]=t.x+g.dx+u;p[4]=t.y+g.dy+v;p[5]=g.z
  }
 }
 function save(){
  if(scope())return
  for(const g of groups){
   if(g.air)continue // it is on its way, the old place still counts
   if(g.points)positions[g.key]=[g.dx,g.dy,g.z]
   else for(const t of g.parts)positions[t.key]=[g.dx,g.dy,g.z]
  }
  try{(globalThis.worldVault||localStorage).setItem(storage,JSON.stringify(positions))}catch{}
 }
 function add(t,dir){
  const a=dir*Math.PI/8,p=t.pose
  t.board=true;t.ax=Math.cos(a);t.ay=-Math.sin(a)
  t.x=(p[0]+p[3])/2;t.y=(p[1]+p[4])/2;t.start=p[2]
  let g
  for(const other of groups){
   if(other.dir!==dir)continue
   for(const b of other.parts){
    const x=t.x-b.x,y=t.y-b.y
    if(Math.abs(b.start-t.start)<.25&&Math.abs(t.ax*x+t.ay*y)<.03&&Math.abs(Math.abs(t.ay*x-t.ax*y)-spacing)<.03){g=other;break}
   }
   if(g)break
  }
  if(!g){
   const prior=scope()?null:positions[t.key]
   const [dx,dy,z]=prior?.length===3&&prior.every(Number.isFinite)?prior:[0,0,t.start]
   g={dir,dx,dy,z,u:0,v:0,parts:new Set(),age:0,float:false}
   groups.add(g)
  }
  t.raft=g;g.parts.add(t);g.age=0
  sync(g)
 }
 function remove(t){
  const g=t.raft
  if(!g)return
  if(!scope())delete positions[t.key]
  g.parts.delete(t)
  if(!g.parts.size)groups.delete(g)
  if(g===rider&&!g.parts.size)rider=null
  // Removing an interior tie leaves two independently floating decks.
  if(g.parts.size>1){
   const left=[],right=[]
   for(const b of g.parts)((b.x-t.x)*t.ay-(b.y-t.y)*t.ax>0?left:right).push(b)
   if(left.length&&right.length){
    const half={...g,parts:new Set(right)}
    for(const b of right){g.parts.delete(b);b.raft=half}
    groups.add(half)
   }
  }
  save()
 }
 function plan(x,y,z,dir,beam,seat,flat,fine=false){
  const [line,depth]=water(x,y,z)
  const wet=depth>.09&&Math.abs(line-z)<4.5
  if(!flat&&!wet&&!seat)return
  let g=seat?.raft
  if(!seat&&!fine){
   // A little aim tolerance lets a second board catch a drifting edge.
   let best=1.08
   for(const group of groups)if(!group.points)for(const t of group.parts){
    const d=Math.hypot(x-t.x-group.dx,y-t.y-group.dy,group.z-z)
    if(d<best){g=group;seat=t;best=d}
   }
  }
  let X=x,Y=y,base=wet?line+.025:line+.12
  if(seat){
   dir=g.dir
   const nx=-seat.ay,ny=seat.ax
   const side=(x-seat.x-g.dx)*nx+(y-seat.y-g.dy)*ny>=0?1:-1
   let edge=seat
   for(const t of g.parts)if(((t.x-edge.x)*nx+(t.y-edge.y)*ny)*side>0)edge=t
   X=edge.x+nx*spacing*side;Y=edge.y+ny*spacing*side
   base=seat.start;x=X+g.dx;y=Y+g.dy
  }else if(!wet){
   const a=dir*Math.PI/8
   for(let k=-4;k<=4;k++){
    const offset=beam.len*k/8
    const [bed,d]=water(x+Math.cos(a)*offset,y-Math.sin(a)*offset,z)
    if(d<.08)base=Math.max(base,bed+.12)
   }
  }
  dir=(dir%8+8)%8
  const u=Math.cos(dir*Math.PI/8)*beam.len*.5,v=-Math.sin(dir*Math.PI/8)*beam.len*.5
  const mid=g?.z??base
  const stock=(woodIndex(beam.bark)<<22)+(36<<16)
  const meta=Math.round(base*100)*16777216+stock+((17+dir)<<11)+Math.round(beam.len*100)
  const pose=[x-u,y-v,mid,x+u,y+v,mid,.36,beam.bark,7]
  pose[15]=+!!seat
  const edit=fine||!Number.isInteger(dir)?[Math.round(100*X)*512+Math.round(dir*22.5),Math.round(100*Y)*256+90,Math.round(base*100)*16777216+stock+(17<<11)+Math.round(beam.len*100),233]:[Math.round(100*X),Math.round(100*Y),meta,63]
  return {edit,pose,snap:!!seat,board:true,wet:g?.float??wet}
 }
 function deck(x,y,z){
  for(const g of groups){
   if(g.points&&!g.float||g.natural&&!g.ride||Math.abs(z-g.z)>1.68)continue
   for(const t of g.parts){
    const u=x-t.x-g.dx,v=y-t.y-g.dy
    if(Math.abs(u*t.ax+v*t.ay)<=t.cm*.005+.055&&Math.abs(v*t.ax-u*t.ay)<(t.r||.36)+.077){
     g.deckHeight=g.natural?t.mid-g.base+t.half:.12
     return g
    }
   }
  }
 }
 // Out of the water, in somebody's beam or thrown: it falls until it meets
 // water, where it floats on, or land.
 function fall(g,dt){
  const v=g.air
  v[2]=Math.max(-40,v[2]-physicalBodies.gravity()*dt)
  g.dx+=v[0]*dt;g.dy+=v[1]*dt;g.z+=v[2]*dt
  let floor=-Infinity,wet=0
  for(const t of g.parts){
   const [z,d]=water(t.x+g.dx,t.y+g.dy,g.z)
   if(d>.085)wet++
   floor=Math.max(floor,d>.085?z+(g.natural?-g.unloaded:.025):z+(g.natural?0:.12))
  }
  if(v[2]<=0&&g.z<=floor){
   g.z=floor;g.air=null;g.vz=g.age=0
   g.u=wet===g.parts.size?v[0]*.4:0;g.v=wet===g.parts.size?v[1]*.4:0
  }
  sync(g)
 }
 // What a beam can take, for things.js.
 function loose(line,far){
  if(scope())return []
  const rows=[]
  for(const g of groups)if(g!==rider)for(const t of g.parts){
   const x=t.x+g.dx,y=t.y+g.dy,u=t.ax*t.cm/200,v=t.ay*t.cm/200,z=(g.points?(t.mid??g.base??g.z)-(g.base??g.z)+g.z:g.z),r=t.r||.36
   if(things.beside(line,far,x,y,z,t.cm/200+r))rows.push({key:g,name:'Raft',kg:g.mass?1000*g.mass:40*g.parts.size,bone:[x-u,y-v,z,x+u,y+v,z,r,r],foot:g.z-.1,hold:()=>hold(g)})
  }
  return rows
 }
 function hold(g){
  const list=[...g.parts],x=list.reduce((n,t)=>n+t.x,0)/list.length,y=list.reduce((n,t)=>n+t.y,0)/list.length
  return {kind:'raft',alive:()=>groups.has(g),at:()=>[x+g.dx,y+g.dy,g.z],velocity:()=>g.air?[...g.air]:[g.u,g.v,0],pull:()=>physicalBodies.gravity(),
   push(d){g.air||=[g.u,g.v,0];for(let i=0;i<3;i++)g.air[i]+=d[i]}}
 }
 function advance(g,dt){
  if(g.air)return fall(g,dt)
  let count=0,east=0,north=0,level=0,highest=-1e7
  for(const t of g.parts){
   const x=t.x+g.dx,y=t.y+g.dy
   const [z,d,u,v]=water(x,y,g.z)
   if(d>.085&&Math.abs(z-g.z)<4){
    count++;level+=z;east+=u;north+=v
   }else highest=Math.max(highest,z)
  }
  g.age+=dt
  if(g.natural&&count!==g.parts.size){
   g.u=g.v=0
   if((g.dryTime=(g.dryTime||0)+dt)>.36&&beach)beach(g.list[0])
   return
  }
  g.dryTime=0
  g.float=count>0&&level/count>highest+.02
  if(!g.float){
   if(!g.points&&Math.abs(highest-g.z)<2)g.z=highest+.12
   g.u=g.v=0;sync(g);return
  }
  const swell=.018*Math.sin(g.age*2.8)
  if(g.natural){
   const target=level/count+swell-(g===rider?g.loaded:g.unloaded)
   g.vz+=(42*(target-g.z)-8*g.vz)*dt
   g.z+=g.vz*dt
  }else{
   const target=level/count+.025+swell-(g===rider?.032/Math.sqrt(g.parts.size):0)
   g.z=mix(g.z,target,1-Math.exp(-dt*5))
  }
  // Current accelerates the assembly, and hull drag damps it in pools.
  const a=1-Math.exp(-dt*1.8),gain=smooth(.55,2.4,g.age)/count
  g.u=mix(g.u,east*gain,a);g.v=mix(g.v,north*gain,a)
  const first=g.parts.values().next().value
  const air=first&&typeof alpine!=='undefined'&&alpine.airMoving&&alpine.flow(first.x+g.dx,first.y+g.dy,g.z,{tall:.3,mass:40*g.parts.size,u:g.u,v:g.v,dt,dry:true})
  if(air){g.u+=air.go[0];g.v+=air.go[1]}
  const dx=g.u*dt,dy=g.v*dt
  if(Math.hypot(dx,dy)>.00001){
   const clear=(u,v)=>{
    for(const t of g.parts){
     const n=Math.ceil(t.cm/85)
     for(let j=0;j<=n;j++){
      const d=t.cm*.01*(j/n-.5)
      const x=t.x+g.dx+u+t.ax*d,y=t.y+g.dy+v+t.ay*d
      const [z,h]=water(x,y,g.z)
      if(h<(g.natural?g.loaded+.025:.075)||Math.abs(z-g.z)>(g.natural?g.loaded+.58:.58)||mesh().ceiling(x,y,g.z-.055)<g.z+.18)return false
     }
    }
    return true
   }
   if(clear(dx,dy)){g.dx+=dx;g.dy+=dy}
   else if(Math.abs(dy)>.00001&&clear(0,dy)){g.dy+=dy;g.u=0}
   else if(Math.abs(dx)>.00001&&clear(dx,0)){g.dx+=dx;g.v=0}
   else g.u=g.v=0
  }
  sync(g)
 }
 function step(q,dt,ctrl){
  if(!groups.size)return false
  const [x,y]=alpine.local(q)
  const here=q.walk&&!q.wings&&!q.climb&&!(q.swim&&q.dive>.25)?deck(x,y,q.feet??mesh().terrainLevel(x,y)):null
  const oldX=here?.dx,oldY=here?.dy
  elapsed+=dt
  while(elapsed>=1/30){
   elapsed-=1/30
   for(const g of groups)advance(g,1/30)
  }
  if(!scope()&&(saveTime+=dt)>2){saveTime=0;save()}
  if(!here){rider=null;return false}
  const dx=here.dx-oldX,dy=here.dy-oldY
  if(here!==rider&&q.falling&&(q.feet??here.z)+q.jump>here.z+.22)return false
  if(here!==rider&&here.float)notify((here.natural?'Aboard · Timber raft':'Aboard · '+here.parts.size+' plank'+(here.parts.size===1?'':'s'))+' · Walk off to swim')
  rider=here
  q.feet=here.z+here.deckHeight;q.swim=false;q.dive=q.skid=0
  const f=ctrl.forward||0,r=ctrl.side||0,speed=(ctrl.boost?5.2:2.85)/Math.max(1,Math.hypot(f,r))
  const ease=1-Math.exp(-dt*21)
  q.east=mix(q.east||0,(f*Math.sin(q.yaw)+r*Math.cos(q.yaw))*speed,ease)
  q.north=mix(q.north,(f*Math.cos(q.yaw)-r*Math.sin(q.yaw))*speed,ease)
  q.v=Math.hypot(q.east,q.north);q.stride+=q.v*dt
  if(q.jump>0||q.jv>0||q.falling){
   const g=footGravity(q)
   q.jv-=g*dt;q.jump+=(q.jv+.5*g*dt)*dt
   if(q.jump<=0)landOnFoot(q)
  }
  const u=dx+q.east*dt,v=dy+q.north*dt
  if(mesh().footing(x+u,y+v,q.feet+.84)<=q.feet+.84&&mesh().ceiling(x+u,y+v,q.feet)>q.feet+1.78)displace(q,u,v)
  else displace(q,dx,dy)
  return true
 }
 function clear(){save();groups.clear();rider=null;elapsed=0}
 return {loose,add,remove,plan,step,clear,save,rig,unrig,afloat,launch}
}
