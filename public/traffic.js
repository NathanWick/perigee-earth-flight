// Sweep the actual displacement after wheel and terrain constraints. Coordinates
// are metres in the local chart, independent of the driver's camera.
function trafficSweep(b,x,y,z,dx,dy,dt,visit,dodge,bump,impact){
 const dz=b.z-z,speed=Math.hypot(dx,dy)/dt,vz=dz/dt
 if(speed<.08&&vz>-.8)return 1
 const sin=Math.sin(b.heading),cos=Math.cos(b.heading)
 const spec=typeof buggy==='undefined'?null:buggy.specs?.[b.kind],[length,width,height]=spec?.car?[spec.length,spec.width,spec.high]:b.roadster?[2.34,1.04,1.34]:[2.79,1.22,1.97]
 const carMass=spec?.mass||(b.roadster?1770:3100)
 const range=Math.min(78,6+speed*1.22),extent=range+Math.hypot(dx,dy)
 const vx=dx/dt,vy=dy/dt,ux=speed?vx/speed:sin,uy=speed?vy/speed:cos
 const ahead=length*Math.abs(ux*sin+uy*cos)+width*Math.abs(ux*cos-uy*sin)
 const span=width*Math.abs(ux*sin+uy*cos)+length*Math.abs(ux*cos-uy*sin)
 const forward=dx*sin+dy*cos,side=dx*cos-dy*sin
 let loss=0
 function test(o){
  const rx=o.x-x,ry=o.y-y
  if(rx*rx+ry*ry>extent*extent)return
  const k=o.k||1,r=o.kind?.32:Math.min(1.42,Math.max(.16,.41*k))
  const ground=o.kind?o.z+(o.windHeight||0):o.z-.69*k
  const tall=o.kind?1.82:Math.max(.28,k*1.28)
  const along=rx*ux+ry*uy,across=rx*uy-ry*ux
  // Aim for the nearest shoulder of the predicted lane, not away along it.
  const sign=Math.abs(across)>.04?Math.sign(across):Math.sin(o.x*7+o.y*3)>0?1:-1
  const time=(along-ahead-r)/Math.max(speed,.01)
  const rise=b.contacts?Math.max(-1,Math.min(1,b.pitch*(ux*sin+uy*cos)+b.roll*(ux*cos-uy*sin)))*along:
   Math.max(-12,(b.vz-4.905*time)*time)
  if(speed>1.4&&time>0&&time<1.22&&Math.abs(across)<span+r+1.45&&
    ground<z+rise+height+1.15&&ground+tall>z+rise-.6)
   dodge(o,sign*uy,-sign*ux)
  // Intersect the three slab intervals. The vertical contact must occur
  // during the same fraction of the step as both horizontal contacts.
  let enter=0,leave=1,nx=0,ny=0,normal=0
  function slab(p,d,lo,hi,ax,ay){
   if(Math.abs(d)<1e-8)return p>=lo&&p<=hi
   const a=(p-(d>0?hi:lo))/d,h=(p-(d>0?lo:hi))/d
   if(a>enter){enter=a;nx=ax*Math.sign(d);ny=ay*Math.sign(d);normal=Math.abs(d)/dt}
   leave=Math.min(leave,h)
   return enter<=leave
  }
  const f=rx*sin+ry*cos,l=rx*cos-ry*sin
  if(!slab(f,forward,-length-r,length+r,sin,cos)||!slab(l,side,-width-r,width+r,cos,-sin))return
  const slope=Math.max(-1.4,Math.min(1.4,b.pitch*f+b.roll*l))
  if(!slab(ground-z-slope,dz-b.pitch*forward-b.roll*side,-tall,height,0,0))return
  if(!normal){
   if(along<-.05&&vz>-.8)return
   // An NPC may have stepped into the hull between physics ticks.
   nx=ux;ny=uy;normal=Math.max(speed,-vz)
  }
  const mass=things.mass(o.kind?'person':'animal',o)
  const transfer=normal*carMass/(carMass+mass)
  const lateral=Math.min(.52,Math.abs(across)/(span+r)*.62)*sign
  let a=nx*.42+ux*.58+uy*lateral,h=ny*.42+uy*.58-ux*lateral
  if(!nx&&!ny){a=uy*sign;h=-ux*sign}
  const d=Math.hypot(a,h);a/=d;h/=d
  // A big animal is no feather. The car gives up speed, and may fold.
  const taken=mass*transfer/carMass
  if(taken>(b.met?.speed||0))b.met={x:o.x-r*nx,y:o.y-r*ny,z:Math.max(ground,z)+.7,nx,ny,speed:taken}
  if(transfer<things.knockdown){if(normal>2&&mass>300)loss+=taken
   bump(o,a,h,Math.min(.28,transfer*dt+.018),normal);return}
  const kick=Math.min(22,transfer*.69)
  if(impact(o,a*kick,h*kick,Math.min(10.2,1.05+.31*transfer),transfer>=things.injury))
   loss+=taken
 }
 visit(test,extent)
 return 1-Math.min(.58,loss/Math.max(speed,1))
}
