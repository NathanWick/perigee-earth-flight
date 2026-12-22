// Draw exactly the operating assemblies and flow destinations supplied by
// plumbing. All endpoints, including the one held by the player, are world
// coordinates. Long pipe runs are culled individually.
globalThis.plumbingArt=(()=>{
 // Up to 48 networks with 24 pipes and four fittings apiece.
 const limit=48*28
 let data,active=false
 const valid=a=>a?.length===3&&Number.isFinite(a[0]+a[1]+a[2])
 function frame(p,systems){
  const m=alpine.hydro()
  if(!m?.plumbingBatch)return
  if(!systems?.length||p.mirror||!p.walk||p.body!==(globalThis.groundId||0)){
   if(active)m.plumbingCount(0)
   active=false
   return
  }
  if(data?.buffer!==m.memory.buffer)data=new Float32Array(m.memory.buffer,m.plumbingBatch(),limit*9)
  const [x,y]=alpine.local(p)
  let count=0
  function part(kind,a,b,value=0,flags=0){
   if(count>=limit||!valid(a)||!valid(b))return
   if(kind===3){
    if(x<Math.min(a[0],b[0])-48||x>Math.max(a[0],b[0])+48||y<Math.min(a[1],b[1])-48||y>Math.max(a[1],b[1])+48)return
   }else if(kind!==5&&kind!==6&&Math.hypot(a[0]-x,a[1]-y)>48)return
   data.set([a[0],a[1],a[2],b[0],b[1],b[2],kind,value,flags],9*count++)
  }
  for(const s of systems){
   const a=[s.x,s.y,s.z],t=s.yaw||0,u=[Math.cos(t),Math.sin(t),0]
   const flags=(s.wet?1:0)|(s.held?2:0)
   let at=s.intake?a:[s.x+.9*u[0],s.y+.9*u[1],s.z+.82]
   part(s.intake?2:1,a,u,s.depth||0,flags)
   if(s.pump)part(4,at,u,s.flow||0,flags)
   for(const next of s.pipe||[]){
    if(!valid(next))continue
    part(3,at,next)
    at=next
   }
   const on=valid(s.target)&&s.flow>0,tip=valid(s.tip)?s.tip:at
   if(tip!==at)part(5,at,tip,0,flags)
   if(on||tip!==at){
    const fallback=[tip[0]+u[0],tip[1]+u[1],tip[2]-.24]
    part(6,tip,valid(s.target)?s.target:fallback,on?s.flow:0,flags|(tip===at?4:0))
   }
  }
  m.plumbingCount(count)
  active=!!count
 }
 return {frame}
})()
