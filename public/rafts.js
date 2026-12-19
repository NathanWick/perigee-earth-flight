// Rafts use the persistent timber journal. Store each plank in assembly
// coordinates, so a later lashing still fits after the current moves it.
function createRafts(mesh,scope){
 const groups=new Set(),spacing=.735,storage='perigee.raftMotion.v1'
 let sample,elapsed=0,saveTime=0,rider=null,positions={}
 try{positions=JSON.parse((globalThis.worldVault||localStorage).getItem(storage))||{}}catch{}
 function water(x,y,z){
  const m=mesh(),pointer=m.waterMotion(x,y,z)
  sample??=new Float32Array(m.memory.buffer,pointer,4)
  return sample
 }
 function sync(g){
  for(const t of g.parts){
   const p=t.pose,u=t.ax*t.cm/200,v=t.ay*t.cm/200
   p[0]=t.x+g.dx-u;p[1]=t.y+g.dy-v;p[2]=g.z
   p[3]=t.x+g.dx+u;p[4]=t.y+g.dy+v;p[5]=g.z
  }
 }
 function save(){
  if(scope())return
  for(const g of groups)for(const t of g.parts)positions[t.key]=[g.dx,g.dy,g.z]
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
   for(const group of groups)for(const t of group.parts){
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
  const meta=Math.round(base*100)*16777216+(36<<16)+((17+dir)<<11)+Math.round(beam.len*100)
  const pose=[x-u,y-v,mid,x+u,y+v,mid,.36,beam.bark,7]
  pose[15]=+!!seat
  const edit=fine||!Number.isInteger(dir)?[Math.round(100*X)*512+Math.round(dir*22.5),Math.round(100*Y)*256+90,Math.round(base*100)*16777216+(36<<16)+(17<<11)+Math.round(beam.len*100),233]:[Math.round(100*X),Math.round(100*Y),meta,63]
  return {edit,pose,snap:!!seat,board:true,wet:g?.float??wet}
 }
 function deck(x,y,z){
  for(const g of groups){
   if(Math.abs(z-g.z)>1.68)continue
   for(const t of g.parts){
    const u=x-t.x-g.dx,v=y-t.y-g.dy
    if(Math.abs(u*t.ax+v*t.ay)<=t.cm*.005+.055&&Math.abs(v*t.ax-u*t.ay)<.437)return g
   }
  }
 }
 function advance(g,dt){
  let count=0,east=0,north=0,level=0,highest=-1e7
  for(const t of g.parts){
   const x=t.x+g.dx,y=t.y+g.dy
   const [z,d,u,v]=water(x,y,g.z)
   if(d>.085&&Math.abs(z-g.z)<4){
    count++;level+=z;east+=u;north+=v
   }else highest=Math.max(highest,z)
  }
  g.age+=dt
  g.float=count>0&&level/count>highest+.02
  if(!g.float){
   if(Math.abs(highest-g.z)<2)g.z=highest+.12
   g.u=g.v=0;sync(g);return
  }
  const target=level/count+.025+.018*Math.sin(g.age*2.8)-(g===rider?.032/Math.sqrt(g.parts.size):0)
  g.z=mix(g.z,target,1-Math.exp(-dt*5))
  // Current accelerates the assembly, and hull drag damps it in pools.
  const a=1-Math.exp(-dt*1.8),gain=smooth(.55,2.4,g.age)/count
  g.u=mix(g.u,east*gain,a);g.v=mix(g.v,north*gain,a)
  const dx=g.u*dt,dy=g.v*dt
  if(Math.hypot(dx,dy)>.00001){
   const clear=(u,v)=>{
    for(const t of g.parts){
     const n=Math.ceil(t.cm/85)
     for(let j=0;j<=n;j++){
      const d=t.cm*.01*(j/n-.5)
      const x=t.x+g.dx+u+t.ax*d,y=t.y+g.dy+v+t.ay*d
      const [z,h]=water(x,y,g.z)
      if(h<.075||Math.abs(z-g.z)>.58||mesh().ceiling(x,y,g.z-.055)<g.z+.18)return false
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
  if(here!==rider&&here.float)notify('Aboard · '+here.parts.size+' plank'+(here.parts.size===1?'':'s')+' · Walk off to swim')
  rider=here
  q.feet=here.z+.12;q.swim=false;q.dive=q.skid=0
  const f=ctrl.forward||0,r=ctrl.side||0,speed=(ctrl.boost?5.2:2.85)/Math.max(1,Math.hypot(f,r))
  const ease=1-Math.exp(-dt*21)
  q.east=mix(q.east||0,(f*Math.sin(q.yaw)+r*Math.cos(q.yaw))*speed,ease)
  q.north=mix(q.north,(f*Math.cos(q.yaw)-r*Math.sin(q.yaw))*speed,ease)
  q.v=Math.hypot(q.east,q.north);q.stride+=q.v*dt
  if(q.jump>0||q.jv>0||q.falling){
   q.jv-=9.81*dt;q.jump+=q.jv*dt
   if(q.jump<=0)landOnFoot(q)
  }
  const u=dx+q.east*dt,v=dy+q.north*dt
  if(mesh().footing(x+u,y+v,q.feet+.84)<=q.feet+.84&&mesh().ceiling(x+u,y+v,q.feet)>q.feet+1.78)displace(q,u,v)
  else displace(q,dx,dy)
  return true
 }
 function clear(){save();groups.clear();rider=null;elapsed=0}
 return {add,remove,plan,step,clear,save}
}
