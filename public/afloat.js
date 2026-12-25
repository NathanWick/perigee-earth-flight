// What floats, and what is steered. Any object of a game or a cast can: a
// crate, a boat with rooms or a horse. It says how many metres of it lie under
// water (`floats`), and everything else follows from its size and weight.
// It rests on the ground where the water is too shallow, holds on there by its
// weight, rises with a flood and goes where the stream goes. One that can be
// steered (`steer`) pushes against the water, or against the ground if it
// doesn't float.
//
// This file has no idea of games or of the world. Whoever moves the bodies
// (game-cast.js) brings `world`:
//  sea(x,y,z)   what lies there: [waterline, depth, east, north, bed]
//  gravity()    m/s²
//  bumps(outline(a),a)  what of trees and rocks it touches: [{gap,nx,ny}] (optional)
// Metres, kilograms, seconds, in the chart: east, north, up.
globalThis.afloat=(()=>{
 const RHO=1000,LOOK=.05,near=(n,a,b)=>Math.max(a,Math.min(b,n)),bend=a=>Math.atan2(Math.sin(a),Math.cos(a))
 const has=def=>def.floats!==undefined||!!def.steer
 // The box around it in its own frame, forward, right and up, from its middle.
 // Ends of slanted parts count, so a bow is as long as it looks.
 function box(def){
  const k=def.size??1,parts=def.model?.parts
  if(!parts){const r=def.r??.5;return {back:-.8*r,front:.8*r,left:-.8*r,right:.8*r,keel:-(def.hover||r*(def.rests??1)),top:r}}
  const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9]
  for(const p of parts)for(let i=0;i<3;i++){
   const e=Math.abs(p.f[i])*p.half[0]+Math.abs(p.r[i])*p.half[1]+Math.abs(p.u[i])*p.half[2]
   lo[i]=Math.min(lo[i],p.at[i]-e);hi[i]=Math.max(hi[i],p.at[i]+e)
  }
  return {back:lo[0]*k,front:hi[0]*k,left:lo[1]*k,right:hi[1]*k,keel:lo[2]*k,top:hi[2]*k}
 }
 // Weight that nobody named: that of the water it pushes aside. A hull is
 // slimmer than its box.
 const weight=def=>{const b=box(def);return Math.max(1,.6*RHO*(b.front-b.back)*(b.right-b.left)*(def.floats??.3))}
 function begin(def,axes){
  const b=box(def),L=(b.front-b.back)/2,W=(b.right-b.left)/2,small=Math.max(L,W)<.8,mid=[(b.front+b.back)/2,(b.right+b.left)/2],points=[]
  if(small)points.push([0,0])
  else for(const f of [1,0,-1])for(const r of [1,0,-1])points.push([.92*f*L,.92*r*W])
  return {box:b,L,W,mid,small,points,seen:[],look:0,yaw:Math.atan2(axes[0][1],axes[0][0]),pitch:0,roll:0,spin:0,fresh:true,held:1,wet:0,walls:[],age:0}
 }
 // Where a point of its plan is on the map.
 const place=(b,p,f,r)=>{const c=Math.cos(b.yaw),s=Math.sin(b.yaw);return [p[0]+f*c+r*s,p[1]+f*s-r*c]}
 function frame(yaw,pitch,roll){
  const c=Math.cos(yaw),s=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),cr=Math.cos(roll),sr=Math.sin(roll)
  const f=[c*cp,s*cp,sp],r0=[s,-c,0],u0=[-c*sp,-s*sp,cp]
  return [f,r0.map((n,i)=>n*cr+u0[i]*sr),u0.map((n,i)=>n*cr-r0[i]*sr)]
 }
 // Looks at the water and the ground under it, and works out how it would lie.
 function look(a,world){
  const b=a.body,draft=a.def.floats,climb=Math.max(.5,.25*(b.box.top-b.box.keel)),keel=a.p[2]+b.box.keel
  const n=b.points.length,seen=b.seen
  let mean=0,pf=0,pr=0,ff=0,rr=0,held=0,wet=0,u=0,v=0,turn=0
  b.walls.length=0
  for(let i=0;i<n;i++){
   const [f,r]=b.points[i],[x,y]=place(b,a.p,b.mid[0]+f,b.mid[1]+r),q=world.sea(x,y,Math.max(a.p[2],keel+.2)),at=seen[i]||=[0,0,0]
   const depth=q[1]>.05?q[1]:0,under=depth&&draft!==undefined?Math.min(1,depth/draft):depth?Math.min(1,depth/(b.box.top-b.box.keel)):0
   const lies=keel+b.pitch*(f+b.mid[0])+b.roll*(r+b.mid[1])
   let bed=q[4]
   // Ground much higher than the keel is a bank to run into, not to lie on.
   if(!b.fresh&&bed>lies+climb){if(f||r)b.walls.push([f,r,x,y]);bed=lies+climb}
   at[0]=bed;at[1]=Math.max(bed,depth&&draft!==undefined?q[0]-draft:-1e9)
   mean+=at[1];pf+=f*at[1];pr+=r*at[1];ff+=f*f;rr+=r*r
   held+=1-(draft===undefined?0:under)
   if(depth){wet+=under;u+=q[2]*under;v+=q[3]*under
    const c=Math.cos(b.yaw),s=Math.sin(b.yaw);turn+=under*(f*(q[3]*c-q[2]*s)+r*(q[2]*c+q[3]*s))}
  }
  b.mean=mean/n;b.toPitch=ff?near(Math.atan(pf/ff),-.45,.45):0;b.toRoll=rr?near(Math.atan(pr/rr),-.35,.35):0
  // No corner goes into the ground.
  let up=0;for(let i=0;i<n;i++){const [f,r]=b.points[i];up=Math.max(up,seen[i][0]-b.mean-b.toPitch*f-b.toRoll*r)}
  b.mean+=up;b.held=held/n;b.wet=wet/n
  b.stream=wet?[u/wet,v/wet]:[0,0];b.swirl=wet&&!b.small?turn/wet/(ff+rr)*n:0
  // The way out of a bank is down its slope.
  b.walls=b.walls.map(([f,r,x,y])=>{
   const d=.8,z=a.p[2],h=(x,y)=>world.sea(x,y,z)[4],e=h(x+d,y)-h(x-d,y),g=h(x,y+d)-h(x,y-d),l=Math.hypot(e,g)
   if(l>.05)return {x,y,nx:-e/l,ny:-g/l}
   const [cx,cy]=place(b,a.p,...b.mid),m=Math.hypot(cx-x,cy-y)||1;return {x,y,nx:(cx-x)/m,ny:(cy-y)/m}
  })
  if(world.bumps&&(Math.hypot(a.v[0],a.v[1])>.15||Math.abs(b.spin)>.02))for(const c of world.bumps(outline(a),a)||[])b.walls.push({x:c.x,y:c.y,nx:c.nx,ny:c.ny,deep:-c.gap})
 }
 // The same box for whoever else meets it (bodies.js). Compass heading there.
 function outline(a){
  const b=a.body,[x,y]=place(b,a.p,...b.mid),k=Math.tan(b.pitch),l=Math.tan(b.roll)
  return {x,y,yaw:Math.PI/2-b.yaw,length:b.L,width:b.W,reach:Math.hypot(b.L,b.W),z:a.p[2]+k*b.mid[0]+l*b.mid[1],low:b.box.keel,high:b.box.top,pitch:k,roll:l}
 }
 // One step. `helm` is what a rider or its own mind wants: forward and side
 // from -1 to 1, or `way`, a course to turn to.
 function step(a,dt,world,helm){
  const b=a.body||=begin(a.def,a.axes),g=world.gravity(),{def}=a,floats=def.floats!==undefined,steer=def.steer||{},rest=!helm&&b.held>.9&&!b.wet&&!b.moving
  b.age+=dt
  if((b.look-=dt)<=0){b.look=rest?.4:b.small?.07:LOOK;look(a,world)}
  if(b.fresh){
   b.pitch=b.toPitch;b.roll=b.toRoll;b.fresh=false
   if(!a.lift)a.p[2]=height(b)
  }
  // The stream takes it along, as much of it as is under water. The larger it
  // is, the longer that takes (flows.h has the same rule for a person).
  const size=Math.cbrt(Math.max(1e-3,a.kg)),c=Math.cos(b.yaw),s=Math.sin(b.yaw),free=1-b.held
  let u=a.v[0],v=a.v[1]
  const most=steer.speed??def.speed??3,grip=floats?free:b.held
  if(b.wet>0){
   // Under power it keeps its own speed through the water, up to what is asked.
   const ask=floats&&helm?(helm.forward||0)*most:0,way=(u-b.stream[0])*c+(v-b.stream[1])*s,own=ask>0?near(way,0,ask):near(way,ask,0)
   const du=b.stream[0]+own*c-u,dv=b.stream[1]+own*s-v,d=Math.hypot(du,dv),r=b.wet*(22/size*d+.12)*dt,k=r/(1+r)
   u+=du*k;v+=dv*k
   const q=b.wet*(1.2/Math.max(1,Math.sqrt(b.L)))*dt;b.spin+=(b.swirl-b.spin)*q/(1+q)
  }
  let push=0
  if(helm&&grip>.05){
   const along=(u-(floats?b.stream[0]:0))*c+(v-(floats?b.stream[1]:0))*s,ahead=helm.forward||0
   if(ahead){push=near(ahead*most*(ahead<0?.5:1)-along,-1,1)*Math.min(4,.35*most+.5)*grip*dt;if(ahead*push<0)push*=.3;u+=push*c;v+=push*s}
   const rate=(steer.turn??(b.small?150:floats?22:60))*Math.PI/180,want=helm.way!=null?near(bend(helm.way-b.yaw)*1.5,-1,1):-(helm.side||0)
   // A rudder needs way. A little turning is always possible.
   const bite=b.small?1:.3+.7*Math.min(1,Math.abs(along)/(.4*most+.01))
   if(want)b.spin+=(want*rate*bite+(floats?b.swirl:0)-b.spin)*Math.min(1,(b.small?6:floats?1.6:4.8)*dt*grip)
  }
  // Where it lies on the ground its weight holds it there.
  if(b.held>.02&&a.p[2]<height(b)+.12){
   const hold=.5*g*b.held*dt
   if(floats||!helm?.forward){const l=Math.hypot(u,v),k=l>hold?1-hold/l:0;u*=k;v*=k}
   else{const side=u*s-v*c,k=Math.sign(side)*Math.min(Math.abs(side),2*hold);u-=k*s;v+=k*c}
   const w=1.5*hold/Math.max(1,b.L);b.spin=Math.abs(b.spin)>w?b.spin-Math.sign(b.spin)*w:0
  }
  b.spin*=Math.exp(-.12*dt)
  // Banks, trunks and rocks: a blow turns it as much as it stops it.
  const [cx,cy]=place(b,a.p,...b.mid),k2=(b.L*b.L+b.W*b.W)/3||1
  let knock=0
  for(const w of b.walls){
   const rx=w.x-cx,ry=w.y-cy,into=(u-b.spin*ry)*w.nx+(v+b.spin*rx)*w.ny
   if(into<0){
    const lever=rx*w.ny-ry*w.nx,j=-1.15*into/(1+lever*lever/k2)
    u+=j*w.nx;v+=j*w.ny;b.spin+=j*lever/k2;knock=Math.max(knock,-into)
   }
   if(w.deep>.02){const out=Math.min(w.deep,1.2*dt);a.p[0]+=out*w.nx;a.p[1]+=out*w.ny;w.deep-=out}
   else if(w.deep===undefined&&free>.6){a.p[0]+=.35*dt*w.nx;a.p[1]+=.35*dt*w.ny}
  }
  b.spin=near(b.spin,-1.6,1.6)
  a.v[0]=u;a.v[1]=v;a.p[0]+=u*dt;a.p[1]+=v*dt
  // It turns about the middle of its hull.
  if(b.spin){const [x,y]=place(b,a.p,...b.mid);b.yaw=bend(b.yaw+b.spin*dt);const [x1,y1]=place(b,a.p,...b.mid);a.p[0]+=x-x1;a.p[1]+=y-y1}
  // Up and down like a spring, and never faster than it falls. A small swell
  // keeps it alive on open water.
  const to=height(b),swell=free*Math.min(.02,.05/size),ease=1-Math.exp(-dt*(b.held>.5?5:2.4))
  a.v[2]+=near(24*(to-a.p[2])-8.5*a.v[2],-g,60)*dt
  a.p[2]+=a.v[2]*dt
  if(b.held>.3&&a.p[2]<to){a.p[2]+=(to-a.p[2])*(1-Math.exp(-14*dt));a.v[2]=Math.max(0,a.v[2])}
  b.pitch+=(b.toPitch+swell*Math.sin(b.age*.9)-b.pitch)*ease;b.roll+=(b.toRoll+1.4*swell*Math.sin(b.age*1.27+1)-b.roll)*ease
  b.moving=Math.hypot(u,v)>.02||Math.abs(b.spin)>.002||Math.abs(a.v[2])>.05
  a.axes=frame(b.yaw,b.pitch,b.roll);a.w=[0,0,0]
  // Afloat and aground are told once each time, and only when it is certain.
  const on=b.afloat?b.held<.55:b.held<.12
  let news=''
  if(floats&&on!==!!b.afloat){if((b.sure=(b.sure||0)+dt)>.3){b.afloat=on;b.sure=0;if(b.told)news=on?'afloat':'aground'}}else b.sure=0
  if(b.age>.5)b.told=true
  else if(floats)b.afloat=b.held<.12
  return {news,knock}
 }
 // How high its middle is when it lies the way the water and ground want it.
 const height=b=>b.mean-b.box.keel-b.pitch*b.mid[0]-b.roll*b.mid[1]
 // Where it is a moment later, for a picture between two steps.
 function ahead(a,dt){
  const b=a.body,yaw=b.yaw+b.spin*dt
  return {p:[a.p[0]+a.v[0]*dt,a.p[1]+a.v[1]*dt,a.p[2]+a.v[2]*dt],axes:dt?frame(yaw,b.pitch,b.roll):a.axes,yaw}
 }
 return {has,box,weight,step,outline,ahead,near:(a,x,y,r)=>Math.hypot(a.p[0]-x,a.p[1]-y)<=r+Math.hypot(a.body?.L||0,a.body?.W||0)}
})()
