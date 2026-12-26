// What floats, and what is steered. Any object of a game or a cast can: a
// crate, a boat with rooms or a horse. It says that it keeps water out
// (`floats:true`), and how deep it lies follows from its size, its weight and
// what it carries (buoyancy in bodies.js). An older record gives a number, the
// metres of it that lie under water; that says how much it weighs.
// It rests on the ground where the water is too shallow, holds on there by its
// weight, rises with a flood and goes where the stream goes. One that can be
// steered (`steer`) pushes against the water, or against the ground if it
// doesn't float. A keel, a sail and a motor are parts with numbers of their own:
// `keel:{deep}` metres, `sail:{area}` square metres, `motor:{power}` kilowatts.
//
// This file has no idea of games or of the world. Whoever moves the bodies
// (game-cast.js) brings `world`:
//  sea(x,y,z)   what lies there: [waterline, depth, east, north, bed]
//  gravity()    m/s²
//  weather(x,y,z)  the wind there, east and north in m/s (optional)
//  rider(a)     kilograms of whoever stands on it and is no part of the game (optional)
//  bumps(outline(a),a)  what of trees and rocks it touches: [{gap,nx,ny}] (optional)
// Metres, kilograms, seconds, in the chart: east, north, up.
globalThis.afloat=(()=>{
 const RHO=1000,WOOD=560,AIR=1.2,LOOK=.05,near=(n,a,b)=>Math.max(a,Math.min(b,n)),bend=a=>Math.atan2(Math.sin(a),Math.cos(a))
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
 // The outline of a part with the shape `hull`: how wide at u, from -1 at its
 // stern to 1 at its bow, and how much higher the deck is there. source/pieces.h
 // draws the same one. `slices` are the boxes that people stand on.
 const sat=n=>near(n,0,1),shape={
  wide(u){const b=sat((u-.38)/.62),s=sat((-u-.62)/.38);return (1-b*b*(1.5-.5*b))*(1-.62*s*s)+.004},
  rise:(u,sheer)=>sheer*(sat((u-.1)/.9)**2+.3*sat((-u-.2)/.8)**2),
  slices(p,n=20){
   const [a,b,h]=p.half,[fore,aft,lift]=p.ends||[1,-1,0],cuts=[...new Set([...Array(n+1)].map((_,i)=>2*i/n-1).concat(lift?[fore,aft]:[]))].sort((u,v)=>u-v),list=[]
   for(let i=1;i<cuts.length;i++){
    const u=(cuts[i]+cuts[i-1])/2,l=(cuts[i]-cuts[i-1])/2*a,up=shape.rise(u,p.end)+(lift&&(u>fore||u<aft)?lift:0),at=[u*a,0,up/2]
    if(l>.01)list.push({at:p.at.map((n,j)=>n+p.f[j]*at[0]+p.u[j]*at[2]),half:[l,b*shape.wide(u),h+up/2],f:p.f,r:p.r,u:p.u})
   }
   return list
  }}
 // A hull is slimmer than its box: `full` is how much of the box keeps water
 // out, up to `tall` metres above its lowest point.
 const FULL=.6
 // Weight that nobody named: of a model, that of its solids in wood, else that
 // of a crate two thirds empty. A draft that was named says it by itself.
 function weight(def){
  const b=box(def),plan=(b.front-b.back)*(b.right-b.left),f=def.floats
  if(f===undefined||typeof f==='number')return Math.max(1,FULL*RHO*plan*(f??.3))
  const k=(def.size??1)**3
  return Math.max(1,def.model?def.model.parts.reduce((n,p)=>n+8*p.half[0]*p.half[1]*p.half[2],0)*k*WOOD:.35*RHO*plan*(b.top-b.keel))
 }
 // What of it floats: its parts for `buoyancy`, and its weight.
 function hull(def){
  const b=box(def),L=b.front-b.back,W=b.right-b.left,f=def.floats,own=f&&typeof f==='object'?f:{},kg=def.kg??weight(def)
  const known=typeof f==='number',tall=known?Math.max(b.top-b.keel,2*f):own.tall??b.top-b.keel
  return {kg,tall,known,parts:buoyancy.box(L,W,tall,known?kg/(RHO*L*W*f):own.full??FULL)}
 }
 // How deep it lies with a load on it, in metres. One with too much on it goes
 // under: Infinity. One of an older record only sinks up to its edge.
 const hulls=new WeakMap()
 function draft(def,load=0){
  let h=hulls.get(def);if(!h)hulls.set(def,h=hull(def))
  return buoyancy.line(h.parts,h.kg+load)??(h.known?.95*h.tall:Infinity)
 }
 function begin(def,axes){
  const b=box(def),L=(b.front-b.back)/2,W=(b.right-b.left)/2,small=Math.max(L,W)<.8,mid=[(b.front+b.back)/2,(b.right+b.left)/2],points=[]
  if(small)points.push([0,0])
  else for(const f of [1,0,-1])for(const r of [1,0,-1])points.push([.92*f*L,.92*r*W])
  return {box:b,L,W,mid,small,points,seen:[],look:0,yaw:Math.atan2(axes[0][1],axes[0][0]),pitch:0,roll:0,spin:0,nod:0,sway:0,high:0,kick:[0,0],fresh:true,held:1,wet:0,walls:[],age:0}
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
  const b=a.body,sits=b.draft=a.def.floats===undefined?undefined:Math.max(.01,draft(a.def,a.load)),climb=Math.max(.5,.25*(b.box.top-b.box.keel)),keel=a.p[2]+b.box.keel
  const n=b.points.length,seen=b.seen
  let floor=1e9,wets=0,mean=0,pf=0,pr=0,ff=0,rr=0,held=0,wet=0,u=0,v=0,turn=0,level=0,deep=0,room=1e9
  b.walls.length=0
  for(let i=0;i<n;i++){
   const [f,r]=b.points[i],[x,y]=place(b,a.p,b.mid[0]+f,b.mid[1]+r),q=world.sea(x,y,Math.max(a.p[2],keel+.2)),at=seen[i]||=[0,0,0]
   const depth=q[1]>.05?q[1]:0,under=depth&&sits!==undefined?Math.min(1,depth/sits):depth?Math.min(1,depth/(b.box.top-b.box.keel)):0
   const lies=keel+b.pitch*(f+b.mid[0])+b.roll*(r+b.mid[1])
   let bed=q[4];floor=Math.min(floor,bed)
   // Ground much higher than the keel is a bank to run into, not to lie on.
   if(!b.fresh&&bed>lies+climb){if(f||r)b.walls.push([f,r,x,y]);bed=lies+climb}
   at[0]=bed;at[1]=Math.max(bed,depth&&sits!==undefined?q[0]-sits:-1e9)
   mean+=at[1];pf+=f*at[1];pr+=r*at[1];ff+=f*f;rr+=r*r
   held+=1-(sits===undefined?0:under)
   if(depth){wets++;level+=q[0];deep+=depth;room=Math.min(room,at[1]-bed);wet+=under;u+=q[2]*under;v+=q[3]*under
    const c=Math.cos(b.yaw),s=Math.sin(b.yaw);turn+=under*(f*(q[3]*c-q[2]*s)+r*(q[2]*c+q[3]*s))}
  }
  b.mean=mean/n;b.toPitch=ff?near(Math.atan(pf/ff),-.45,.45):0;b.toRoll=rr?near(Math.atan(pr/rr),-.35,.35):0
  // No corner goes into the ground.
  let up=0;for(let i=0;i<n;i++){const [f,r]=b.points[i];up=Math.max(up,seen[i][0]-b.mean-b.toPitch*f-b.toRoll*r)}
  b.mean+=up;b.held=held/n;b.wet=wet/n;b.under=sits===Infinity&&!!deep
  b.stream=wet?[u/wet,v/wet]:[0,0];b.swirl=wet&&!b.small?turn/wet/(ff+rr)*n:0
  sea(b,a,world,n,level/n,deep/n,wet?room:0)
  // Water inside it says how it wants to lie (flooding.js).
  if(a.flood&&wet){const w=a.flood,top=b.box.keel+w.tall,c=Math.cos(w.list),low=Math.min(b.box.keel*c,top*c)-b.W*Math.abs(Math.sin(w.list))
   // It may come to rest on the bottom, on its keel, its side or its deck.
   const lies=level/wets-w.line-b.box.keel,z=Math.max(lies,floor-low);rests=z>lies+.02;if(z>lies)w.line-=z-lies
   b.mean=z+b.box.keel;b.toPitch=-w.trim;b.toRoll=-w.list;b.under=false;if(rests){b.held=1;b.walls.length=0}}
  // The way out of a bank is down its slope.
  b.walls=b.walls.map(([f,r,x,y])=>{
   const d=.8,z=a.p[2],h=(x,y)=>world.sea(x,y,z)[4],e=h(x+d,y)-h(x-d,y),g=h(x,y+d)-h(x,y-d),l=Math.hypot(e,g)
   if(l>.05)return {x,y,nx:-e/l,ny:-g/l}
   const [cx,cy]=place(b,a.p,...b.mid),m=Math.hypot(cx-x,cy-y)||1;return {x,y,nx:(cx-x)/m,ny:(cy-y)/m}
  })
  if(world.bumps&&(Math.hypot(a.v[0],a.v[1])>.15||Math.abs(b.spin)>.02))for(const c of world.bumps(outline(a),a)||[])b.walls.push({x:c.x,y:c.y,nx:c.nx,ny:c.ny,deep:-c.gap})
 }
 // How high the waves are here, in metres. Wind raises them, so does a fast
 // stream, and most of all water that rises quickly: the front of a flood.
 // They come up within seconds and take longer to die down.
 function sea(b,a,world,n,level,deep,room){
  const t=b.age-(b.lookedAt??b.age);b.lookedAt=b.age
  if(!b.wet){b.level=undefined;b.high=0;b.wind=undefined;return}
  if(world.weather&&!(b.windAt>b.age)){b.windAt=b.age+.5;b.wind=world.weather(a.p[0],a.p[1],Math.max(a.p[2],level)+2)}
  const w=b.wind||[0,0],blow=Math.hypot(w[0],w[1]),run=Math.hypot(...b.stream)
  const rise=b.level!==undefined&&t>0?Math.abs(level-b.level)/t:0;b.level=level
  b.rise=(b.rise||0)+(Math.min(6,rise)-(b.rise||0))*(1-Math.exp(-t/.5))
  const high=Math.min(.55*deep,Math.hypot(Math.min(6,.006*blow*blow),Math.min(4,.045*run*run),Math.min(5,9*b.rise)))
  b.high+=(high-b.high)*(1-Math.exp(-t/(high>b.high?1.5:16)))
  // Where they come from. The harder of the two decides.
  const [e,m]=.006*blow*blow>.045*run*run?w:b.stream;if(Math.hypot(e,m)>.2)b.from=Math.atan2(m,e)
  b.deep=deep;b.most=.2+1.5*Math.max(0,room)/Math.max(1,b.L)
 }
 // Three trains of waves under the hull: [length, share of the height, off the
 // main course]. Each moves past at its own speed, so they never repeat. A hull
 // evens out what is shorter than itself, and waves no longer than a boat don't
 // tip it, so the trains are as long as they need to be to move this one.
 const trains=[[1,.52,0],[.62,.3,.95],[1.65,.36,-1.15]]
 // What is left of a wave's height and of its slope over half a length l.
 const part=x=>x<.05?1:Math.sin(x)/x,tip=x=>x<.05?1:3*(Math.sin(x)-x*Math.cos(x))/(x*x*x)
 function waves(b,a,dt,g){
  const out=b.lie||=[0,0,0];out[0]=out[1]=out[2]=0
  // Calm water still breathes a little.
  const high=Math.max(b.high,b.small?.05:.16)
  if(!b.wet)return out
  // A large ship answers more than a real one would, or nobody would see it.
  const gain=1.4*(1+b.L/18),base=Math.max(8,2.7*b.L,14*Math.min(high,3)),phase=b.phase||=trains.map((_,i)=>((a.id||0)*2.4+i*2.1)%6.283)
  for(let i=0;i<3;i++){
   const [l,share,off]=trains[i],k=2*Math.PI/(l*base),way=(b.from??1)+off-b.yaw,kf=k*Math.cos(way),kr=-k*Math.sin(way),size=high/2*share*gain
   // How fast it passes: its own speed in water this deep, less the hull's.
   const own=b.stream,along=(a.v[0]-own[0])*Math.cos(way+b.yaw)+(a.v[1]-own[1])*Math.sin(way+b.yaw)
   phase[i]=(phase[i]-(Math.sqrt(g*k*Math.tanh(k*Math.max(.3,b.deep||0)))-k*along)*dt)%6.283185307
   const c=Math.cos(phase[i])*size,x=Math.abs(kf*b.L),y=Math.abs(kr*b.W)
   out[0]+=c*kf*tip(x)*part(y);out[1]+=c*kr*tip(y)*part(x);out[2]+=Math.sin(phase[i])*size/gain*part(x)*part(y)
  }
  return out
 }
 // The same box for whoever else meets it (bodies.js). Compass heading there.
 function outline(a){
  const b=a.body,[x,y]=place(b,a.p,...b.mid),k=Math.tan(b.pitch),l=Math.tan(b.roll)
  return {x,y,yaw:Math.PI/2-b.yaw,length:b.L,width:b.W,reach:Math.hypot(b.L,b.W),z:a.p[2]+k*b.mid[0]+l*b.mid[1],low:b.box.keel,high:b.box.top,pitch:k,roll:l}
 }
 // The forces on a hull that has a keel, a sail or a motor, all from its
 // measures: water in front of it and beside it, a propeller, the wind.
 function glide(a,b,u,v,dt,helm,world){
  const {def}=a,c=Math.cos(b.yaw),s=Math.sin(b.yaw),kg=a.kg+(a.load||0),D=Math.min(b.draft,b.box.top-b.box.keel),deep=def.keel?.deep||0,wet=b.wet
  const x=u-b.stream[0],y=v-b.stream[1],ahead=near(helm?.forward||0,-1,1)
  let f=x*c+y*s,r=x*s-y*c
  b.lean=0
  if(def.motor&&ahead){
   // A propeller loses less than half, and pulls no harder than it can bite.
   const force=Math.min(600*def.motor.power/Math.max(.8,Math.abs(f)),2.4*kg)*wet*ahead*(ahead<0?.5:1),most=def.steer?.speed
   if(!most||f*ahead<most*Math.abs(ahead))f+=force/kg*dt
  }
  if(def.sail&&b.wind&&ahead>0){
   // The wind as the boat feels it. A sail draws from about 40 degrees off the
   // wind, best with the wind from the side and still well before it.
   const e=b.wind[0]-u,n=b.wind[1]-v,blow=Math.hypot(e,n)
   if(blow>.3){
    const from=(e*c+n*s)/blow,side=(e*s-n*c)/blow,off=Math.acos(near(-from,-1,1)),draw=near((off-.6)/.45,0,1)*(off<1.7?1.3:1.3-.35*(off-1.7))
    const push=.5*AIR*def.sail.area*blow*blow*ahead*wet
    f+=push*draw/kg*dt
    const press=push*draw*side*.8;r+=press/kg*dt
    // It heels until its width and its keel hold against that.
    const arm=.35*(b.box.top-b.box.keel)+.4*deep,stiff=kg*world.gravity()*(b.W*b.W/(3*Math.max(.05,D))+.35*deep)
    b.lean=near(-press*arm/Math.max(1,stiff),-.4,.4)
   }
  }
  // Water resists. Along the hull little, across it a lot, and a keel that
  // moves ahead holds its line.
  const front=2*b.W*D,flank=2*b.L*D+.8*b.L*deep,kf=(.5*RHO*.3*front*Math.abs(f)/kg+.04)*wet*dt,kr=(.5*RHO*(1.1*flank*Math.abs(r)+2.5*.8*b.L*deep*Math.abs(f))/kg+.1)*wet*dt
  f/=1+kf;r/=1+kr
  const q=wet*(1.2/Math.max(1,Math.sqrt(b.L)))*dt;b.spin+=(b.swirl-b.spin)*q/(1+q)
  return [b.stream[0]+f*c+r*s,b.stream[1]+f*s-r*c]
 }
 // A hole in it: `at` forward, right and up from its middle, `size` in square
 // metres, and `long` if it is a gash along several of its rooms.
 function leak(a,hole){
  const b=a.body,h=hull(a.def);if(!b||!globalThis.flooding||a.def.floats===undefined)return false
  const w=a.flood||=flooding.begin({long:2*b.L,wide:2*b.W,tall:h.tall,full:h.parts[0].size/(4*b.L*b.W*h.tall),line:Math.min(.95*h.tall,draft(a.def,a.load)),rooms:a.def.floats.rooms,walls:a.def.floats.walls,halves:a.def.floats.halves})
  flooding.leak(w,{...hole,at:[hole.at[0]-b.mid[0],hole.at[1]-b.mid[1],hole.at[2]-b.box.keel]});return true
 }
 // One step. `helm` is what a rider or its own mind wants: forward and side
 // from -1 to 1, or `way`, a course to turn to.
 function step(a,dt,world,helm){
  const b=a.body||=begin(a.def,a.axes),g=world.gravity(),{def}=a,floats=def.floats!==undefined,steer=def.steer||{},rest=!helm&&b.held>.9&&!b.wet&&!b.moving
  b.age+=dt
  if(a.flood&&b.wet)flooding.step(a.flood,dt,(a.kg+(a.load||0))/RHO,g)
  if((b.look-=dt)<=0){b.look=rest?.4:b.small?.07:LOOK;look(a,world)}
  if(b.fresh){
   b.pitch=b.toPitch;b.roll=b.toRoll;b.fresh=false
   if(!a.lift)a.p[2]=height(b)
  }
  // The stream takes it along, as much of it as is under water. The larger it
  // is, the longer that takes (flows.h has the same rule for a person).
  const size=Math.cbrt(Math.max(1e-3,a.kg)),c=Math.cos(b.yaw),s=Math.sin(b.yaw),free=1-b.held
  let u=a.v[0],v=a.v[1]
  const shaped=floats&&!!(def.keel||def.sail||def.motor)
  const most=steer.speed??def.speed??3,grip=floats?free:b.held
  // Held up in the air, the water below has no hold on it.
  const dips=b.wet>0&&a.p[2]<height(b)+.5+(b.box.top-b.box.keel)/4
  if(dips&&shaped)[u,v]=glide(a,b,u,v,dt,helm,world)
  else if(dips){
   // Under power it keeps its own speed through the water, up to what is asked.
   const ask=floats&&helm&&!shaped?(helm.forward||0)*most:0,way=(u-b.stream[0])*c+(v-b.stream[1])*s,own=ask>0?near(way,0,ask):near(way,ask,0)
   const du=b.stream[0]+own*c-u,dv=b.stream[1]+own*s-v,d=Math.hypot(du,dv),r=b.wet*(22/size*d+.12)*dt,k=r/(1+r)
   u+=du*k;v+=dv*k
   const q=b.wet*(1.2/Math.max(1,Math.sqrt(b.L)))*dt;b.spin+=(b.swirl-b.spin)*q/(1+q)
  }
  let push=0
  if(helm&&grip>.05&&b.draft!==Infinity){
   const along=(u-(floats?b.stream[0]:0))*c+(v-(floats?b.stream[1]:0))*s,ahead=helm.forward||0
   if(ahead&&!(shaped&&(def.motor||def.sail))){push=near(ahead*most*(ahead<0?.5:1)-along,-1,1)*Math.min(4,.35*most+.5)*grip*dt;if(ahead*push<0)push*=.3;u+=push*c;v+=push*s}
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
  let knock=0;const u0=u,v0=v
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
  // A blow against its side also tips it, and whoever is on board feels it.
  if(knock>.3){
   const arm=.5*(b.box.top-b.box.keel),hit=[(u-u0)*c+(v-v0)*s,(u-u0)*s-(v-v0)*c]
   b.nod=near(b.nod+free*hit[0]*arm*3/(b.L*b.L+1),-.6,.6);b.sway=near(b.sway+free*hit[1]*arm*3/(b.W*b.W+1),-.8,.8)
   b.kick[0]+=hit[0];b.kick[1]+=hit[1];b.shove=[hit[0],hit[1]]
  }
  a.v[0]=u;a.v[1]=v;a.p[0]+=u*dt;a.p[1]+=v*dt
  // It turns about the middle of its hull.
  if(b.spin){const [x,y]=place(b,a.p,...b.mid);b.yaw=bend(b.yaw+b.spin*dt);const [x1,y1]=place(b,a.p,...b.mid);a.p[0]+=x-x1;a.p[1]+=y-y1}
  // Up and down like a spring, and never faster than it falls. The waves lift
  // it, and tip it: a hull swings like a pendulum, slower the larger it is, so
  // waves that come at its own pace rock it hardest. Ground under it holds it.
  const lie=waves(b,a,dt,g),to=height(b)+free*lie[2]
  a.v[2]+=near(24*(to-a.p[2])-8.5*a.v[2],-g,60)*dt
  if(b.under)a.v[2]=Math.max(-1.6,a.v[2]) // Water lets nothing go down fast.
  a.p[2]+=a.v[2]*dt
  if(b.held>.3&&a.p[2]<to){a.p[2]+=(to-a.p[2])*(1-Math.exp(-14*dt));a.v[2]=Math.max(0,a.v[2])}
  if(b.held>.95&&!b.nod&&!b.sway){const ease=1-Math.exp(-5*dt);b.pitch+=(b.toPitch-b.pitch)*ease;b.roll+=(b.toRoll-b.roll)*ease}
  else{
   const f=free*free,most=b.most??.12,heel=.5*f*((u-b.stream[0])*c+(v-b.stream[1])*s)*b.spin/g
   const swing=(now,rate,goal,period,calm)=>{
    // Stiff and without a swing on the ground, and the softer the freer.
    const w=2*Math.PI/period*f+5*(1-f),z=(calm+.5*Math.abs(now))*f+(1-f),n=(rate+w*w*(goal-now)*dt)/(1+2*z*w*dt);return n
   }
   b.nod=swing(b.pitch,b.nod,b.toPitch+near(f*lie[0],-most,most),1.3*Math.sqrt(Math.max(.4,b.L)),.3)
   b.sway=swing(b.roll,b.sway,b.toRoll+near(f*lie[1],-1.5*most,1.5*most)-near(heel,-.15,.15)+(b.lean||0),2.2*Math.sqrt(Math.max(.2,b.W)),.17)
   if(b.held>.95&&Math.abs(b.nod)+Math.abs(b.sway)<.002)b.nod=b.sway=0
   b.pitch+=b.nod*dt;b.roll+=b.sway*dt
   const far=a.flood?.7:.5
   if(Math.abs(b.pitch)>far){b.pitch=near(b.pitch,-far,far);b.nod=0}
   const over=a.flood?.over?2.7:.6
   if(Math.abs(b.roll)>over){b.roll=near(b.roll,-over,over);b.sway=0}
  }
  b.moving=Math.hypot(u,v)>.02||Math.abs(b.spin)>.002||Math.abs(a.v[2])>.05||Math.abs(b.nod)+Math.abs(b.sway)>.004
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
  return {p:[a.p[0]+a.v[0]*dt,a.p[1]+a.v[1]*dt,a.p[2]+a.v[2]*dt],axes:dt?frame(yaw,b.pitch+b.nod*dt,b.roll+b.sway*dt):a.axes,yaw}
 }
 return {has,leak,shape,box,weight,draft,begin,step,outline,ahead,near:(a,x,y,r)=>Math.hypot(a.p[0]-x,a.p[1]-y)<=r+Math.hypot(a.body?.L||0,a.body?.W||0)}
})()
