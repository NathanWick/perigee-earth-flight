// One thing becomes many. Any actor can split into separate bodies or launch
// one: a wreck sheds its wheels today, and an animal could bear young or a
// ship drop cargo through the same calls. A piece is a free rigid body with
// its own mass, shape and spin. It meets the ground, trunks and vehicles, then
// sleeps. Pieces last for the session and are never saved.
// Metres, kilograms, seconds. Axes are chart east, chart north and up.
const pieces=(()=>{
 const limit=(n,a,b)=>Math.max(a,Math.min(n,b)),most=48,shown=512,row=22,step=1/60
 const list=[]
 // What only the parts of a game's model have (source/pieces.h).
 const none=[0,0,0,0,0,0]
 let lag=0,buffer
 // Half length, half width, half height. A round shape also touches the
 // ground around its rim. Size and look agree with source/pieces.h.
 const shapes={
  wheel:{id:1,half:[.5,.19,.5],round:true,mass:38,sealed:.17,noise:'land'},
  hood:{id:2,half:[.57,.97,.05],mass:22,noise:'latch'},
  bumper:{id:3,half:[.16,1,.2],mass:19,sealed:.1,noise:'latch'},
  door:{id:4,half:[.5,.06,.42],mass:34,noise:'latch'},
  engine:{id:5,half:[.36,.4,.3],mass:190,noise:'land'},
  shard:{id:6,half:[.22,.16,.03],mass:3,noise:'spark'},
  tailgate:{id:7,half:[.05,.87,.27],mass:26,noise:'latch'}
 }
 // Hollow ones may float (`sealed`). The rest is bare metal.
 const lifted=k=>k.lift??=k.sealed?buoyancy.lift(k.mass,buoyancy.box(...k.half.map(n=>2*n),k.sealed)):buoyancy.solid(7800)
 const corners=h=>[-1,1].flatMap(a=>[-1,1].flatMap(b=>[-1,1].map(c=>[a*h[0],b*h[1],c*h[2]])))
 const rim=h=>[-1,1].flatMap(b=>Array.from({length:10},(_,i)=>[h[0]*Math.cos(i*Math.PI/5),b*h[1],h[0]*Math.sin(i*Math.PI/5)]))
 for(const p of Object.values(shapes)){
  const [a,b,c]=p.half.map(n=>(2*n)**2)
  p.points=p.round?rim(p.half):corners(p.half)
  // Gyration about forward, right and up.
  p.k=p.round?[a/16+b/12,a/8,a/16+b/12]:[(b+c)/12,(a+c)/12,(a+b)/12]
  p.k=p.k.map(n=>Math.max(n,.004))
  p.reach=Math.hypot(...p.half)
 }
 // A parent gives its place, axes (forward, right, up), velocity and turning
 // rate, all in the chart. The child starts with the motion of the spot it
 // sat on, plus its own kick. `born` runs once, as soon as it lies still, so
 // a piece can turn into any other actor there.
 // Without a parent it starts at a place in the chart: north, east, up.
 // A limb of any body, made from its bones: rows of two ends and two radii, as
 // everything solid is listed, measured from the parent. It keeps that outline
 // once it is off, so it blocks, pushes and can be driven into like before.
 function limb(bones,density){
  const parts=bones.map(b=>{
   const d=[0,1,2].map(i=>b[i+3]-b[i]),r=(b[6]+b[7])/2
   return {b,d,r,at:[0,1,2].map(i=>(b[i]+b[i+3])/2),kg:density*Math.PI*r*r*Math.hypot(...d)}
  })
  const mass=parts.reduce((n,p)=>n+p.kg,0),at=[0,1,2].map(i=>parts.reduce((n,p)=>n+p.at[i]*p.kg,0)/mass)
  const own=bones.map(b=>b.map((v,i)=>i<6?v-at[i%3]:v)),points=[]
  for(const b of own){
   const d=[0,1,2].map(i=>b[i+3]-b[i]),n=Math.hypot(...d),u=d.map(v=>v/n)
   const side=physicalBodies.cross(u,Math.abs(u[2])<.8?[0,0,1]:[1,0,0]),l=Math.hypot(...side),x=side.map(v=>v/l),y=physicalBodies.cross(u,x)
   for(const e of [0,1])for(let i=0;i<8;i++){
    const a=i*Math.PI/4,r=b[6+e]
    points.push([0,1,2].map(k=>b[k+3*e]+r*(Math.cos(a)*x[k]+Math.sin(a)*y[k])))
   }
  }
  // Gyration about each axis, from the bones and their own thickness.
  const k=[0,1,2].map(i=>parts.reduce((n,p)=>n+p.kg*([0,1,2].reduce((s,j)=>j===i?s:s+(p.at[j]-at[j])**2+p.d[j]**2/12,0)+p.r**2/2),0)/mass)
  const thick=Math.max(...parts.map(p=>p.r))
  return {at,kind:{mass,k,points,lift:globalThis.buoyancy?.solid(density),bones:own,thick,reach:Math.max(...points.map(p=>Math.hypot(...p))),noise:'land'}}
 }
 const nowhere={position:[0,0,0],velocity:[0,0,0],axes:[[0,1,0],[1,0,0],[0,0,1]]}
 function launch(parent,{shape,bones,density=1000,landed,at=[0,0,0],velocity=[0,0,0],spin=[0,0,0],size=1,paint=0,style=0,axes,born}){
  const own=bones&&limb(bones,density),kind=own?own.kind:shapes[shape]
  if(own)at=own.at
  if(!kind||typeof physicalBodies==='undefined')return
  parent??=nowhere
  const {cross}=physicalBodies,[f,r,u]=parent.axes
  const out=v=>[0,1,2].map(i=>f[i]*v[0]+r[i]*v[1]+u[i]*v[2])
  const arm=out(at),swing=cross(parent.spin||[0,0,0],arm),kick=out(velocity)
  const piece={shape,kind,size,paint,style,born,landed,bones:kind.bones,from:at,deep:kind.thick&&.7*kind.thick,parent:parent.id,p:parent.position.map((n,i)=>n+arm[i]),
   v:parent.velocity.map((n,i)=>n+swing[i]+kick[i]),w:out(spin).map((n,i)=>n+(parent.spin?.[i]||0)),
   axes:(axes||parent.axes).map(a=>[...a]),k:kind.k.map(n=>n*size*size),points:kind.points.map(q=>q.map(n=>n*size)),
   mass:kind.mass*size**3,age:0,still:0,clear:.35,asleep:false}
  if(list.length>=most){
   // The oldest sleeping piece makes room.
   const i=list.findIndex(q=>q.asleep&&!q.bones);list.splice(Math.max(0,i),1)
  }
  list.push(piece)
  return piece
 }
 const split=(parent,parts)=>parts.map(p=>launch(parent,p)).filter(Boolean)
 function advance(q,dt,m,near){
  q.age+=dt;q.clear-=dt
  const {water,bed,stream,immerse}=physicalBodies,g=physicalBodies.gravity(),[x,y,z]=q.p,ground=(a,b,c)=>bed(m,a,b,m.footing(a,b,c+.3))
  const w=q.bones?q.kind.thick:.3,e=(ground(x+w,y,z)-ground(x-w,y,z))/(2*w),n=(ground(x,y+w,z)-ground(x,y-w,z))/(2*w)
  const steep=Math.hypot(e,n)>2,k=steep?1:1/Math.hypot(1,e,n)
  const before=q.v[2],old=[x,y]
  const {hits,wall}=physicalBodies.rigid(q,dt,q.points,ground,steep?[0,0,1]:[-e*k,-n*k,k],q.kind.round?.5:.85,g)
  // Light parts are slowed by the air, and all of them dig into soft ground.
  const drag=Math.exp(-dt*(.5*Math.hypot(...q.v)/q.kind.mass+(hits.length?q.kind.round?.45:.9:0)))
  for(let i=0;i<3;i++)q.v[i]*=drag
  if(wall){
   // Slide along the wall on whichever axis is still open, and drop.
   const shut=(a,b)=>ground(a,b,z)-z>.5,[a,b]=q.p,u=shut(a,old[1]),v=shut(old[0],b)
   if(u||!v){q.p[0]=old[0];q.v[0]*=-.08}
   if(v||!u){q.p[1]=old[1];q.v[1]*=-.08}
  }
  // It glances off whatever stands and carries on past it, shares a blow by
  // weight with people and animals, and is kicked aside by a vehicle or a
  // giant's foot. A new piece first clears the vehicle it came from.
  const reach=q.kind.reach*q.size*.45
  for(const o of near(q)){
   if(o.gone||o.hull&&q.clear>=0)continue
   const c=physicalBodies.point(o,...q.p,reach)
   if(!c||c.gap>=0)continue
   const {nx,ny,gap}=c,[east,north]=o.velocity||[0,0],into=(east-q.v[0])*nx+(north-q.v[1])*ny
   if(into>1)things.met?.(q,['part',q.shape],o,()=>({speed:into,push:into*q.mass,kg:q.mass,at:[...q.p],n:[-nx,-ny,0],by:'other'}))
   if(o.push){
    if(into<.3)continue
    const lost=things.strike(o,-nx,-ny,into,q.mass,-gap)
    q.v[0]+=nx*lost*1.06;q.v[1]+=ny*lost*1.06
    continue
   }
   const out=o.velocity?Math.min(-gap,.12):-gap,k=o.velocity?1.1:1.06
   q.p[0]+=nx*out;q.p[1]+=ny*out
   if(into<=0)continue
   q.v[0]+=nx*into*k;q.v[1]+=ny*into*k
   if(o.velocity){q.v[2]+=Math.min(2.4,into*.16);q.asleep=false}
   else{const side=(Math.sign(ny*q.v[0]-nx*q.v[1])||(Math.random()<.5?1:-1))*into*.45;q.v[0]+=side*ny;q.v[1]-=side*nx}
  }
  const wind=(alpine.airMoving||globalThis.slides?.moving)&&alpine.flow(...q.p,{tall:.5*q.size,mass:q.mass,u:q.v[0],v:q.v[1],dt,dry:true})
  if(wind)for(let i=0;i<3;i++)q.v[i]+=wind.go[i]
  const wet=water(m,q.p[0],q.p[1]),under=wet?limit((wet.top-q.p[2])/(.5*q.size)+.5,0,1):0
  if(under){immerse(q.v,dt,under,lifted(q.kind),.6,g,stream(m,q.p[0],q.p[1]));for(let i=0;i<3;i++)q.w[i]*=Math.exp(-2*under*dt)}
  if(hits.length&&before<-2.4&&q.age-(q.rang??-1)>.3){
   q.rang=q.age
   if(q.landed)q.landed(q,-before)
   else if(typeof trailSound==='function'&&typeof s!=='undefined'){
    const [a,b]=alpine.local(s);trailSound(q.kind.noise,.8+.3*Math.random(),Math.hypot(a-q.p[0],b-q.p[1]))
   }
  }
  // The bigger it is, the slower its ends may still move when it lies still.
  const speed=Math.hypot(...q.v),turn=Math.hypot(...q.w)*(q.bones?q.kind.reach:1)
  q.still=(hits.length||under)&&speed<.22&&turn<.5?q.still+dt:0
  if(q.still>.4||q.age>25&&hits.length&&speed<1){
   q.asleep=true;q.v.fill(0);q.w.fill(0);q.revision=m.worldRevision?.()
   const born=q.born;q.born=null
   if(born?.({position:[...q.p],axes:q.axes})===true)q.gone=true
  }
 }
 function tick(dt){
  if(!list.length)return
  lag=Math.min(.1,lag+dt)
  if(lag<step)return
  const m=alpine.hydro()
  if(!m)return
  const revision=m.worldRevision?.(),awake=list.filter(q=>!q.asleep||q.revision!==revision)
  const about=(q,o)=>Math.hypot(o.x-q.p[0],o.y-q.p[1])
  // One search for all of them, about the middle and out to the farthest.
  const small=list.filter(q=>!q.bones),mid=[0,1].map(i=>small.reduce((n,q)=>n+q.p[i],0)/small.length),far=Math.max(...small.map(q=>Math.hypot(q.p[0]-mid[0],q.p[1]-mid[1])))
  const others=typeof things==='undefined'||!small.length?[]:things.around(...mid,far+5,awake.length?['item']:['item','animal','person'])
  // A sleeping piece only wakes for something big on the move beside it.
  for(const q of small)if(q.asleep&&others.some(o=>!o.push&&o.velocity&&Math.hypot(...o.velocity)>.4&&about(q,o)<o.r+1)){q.asleep=false;q.still=0;awake.push(q)}
  const near=q=>{
   // Nothing stops a whole limb but the ground. Others meet its outline.
   if(q.bones)return []
   if(!q.site||Math.hypot(q.site.x-q.p[0],q.site.y-q.p[1])>1.5)q.site={x:q.p[0],y:q.p[1],items:things.standing(q.p[0],q.p[1],3).filter(o=>o.h>.3)}
   return q.site.items.concat(others.filter(o=>about(q,o)<o.r+3))
  }
  const live=[...new Set(awake)]
  while(lag>=step){
   lag-=step
   for(const q of live)if(!q.asleep||q.revision!==revision){q.asleep=false;advance(q,step,m,near)}
  }
  for(let i=list.length;i--;)if(list[i].gone||!list[i].p.every(Number.isFinite))list.splice(i,1)
 }
 // Places in the chart. The camera moves after this runs, so nothing here may
 // be measured from it, or the pieces would swing round with the view.
 // Far from the village a 32-bit number only holds every quarter, half or second
 // metre, so the last two numbers of a row give what the place leaves out.
 function draw(m,x,y){
  if(!m.pieceRows)return
  if(!buffer||buffer.buffer!==m.memory.buffer)buffer=new Float32Array(m.memory.buffer,m.pieceRows(),1+row*shown)
  // Something big is seen from farther away, until it is about a pixel wide.
  const seen=q=>q.more?Math.max(260,420*Math.max(q.more[0],q.more[1],q.more[2]))**2:260**2
  const near=[...list.filter(q=>q.kind.id),...globalThis.games?.rows||[]].map(q=>[(q.p[0]-x)**2+(q.p[1]-y)**2,q]).filter(a=>a[0]<seen(a[1])).sort((a,b)=>a[0]-b[0]).slice(0,shown)
  buffer[0]=near.length
  near.forEach(([,q],i)=>{
   const at=1+row*i
   buffer.fill(0,at,at+row);buffer.set([q.kind.id,...q.p,...q.axes[0],...q.axes[1],q.size,q.paint,q.style,...q.more||none],at)
   buffer[at+19]=q.p[0]-Math.fround(q.p[0]);buffer[at+20]=q.p[1]-Math.fround(q.p[1]);buffer[at+21]=q.lift||0
  })
 }
 // Limbs that lie about or still fall, one solid shape for each bone.
 function solids(x,y,r){
  const out=[]
  for(const q of list)if(q.bones&&!q.gone&&Math.hypot(q.p[0]-x,q.p[1]-y)<r+q.kind.reach)for(const b of q.bones){
   const end=e=>[0,1,2].map(i=>q.p[i]+q.axes.reduce((n,a,j)=>n+a[i]*b[j+3*e],0)),a=end(0),c=end(1),thick=Math.max(b[6],b[7])
   const o={limb:q,name:q.name,mass:q.mass,bone:[...a,...c,b[6],b[7]],x:(a[0]+c[0])/2,y:(a[1]+c[1])/2,z:Math.min(a[2],c[2])-thick,h:Math.abs(a[2]-c[2])+2*thick,r:thick+Math.hypot(a[0]-c[0],a[1]-c[1])/2,velocity:[...q.v],moving:!q.asleep}
   if(Math.hypot(o.x-x,o.y-y)<r+o.r)out.push(o)
  }
  return out
 }
 // Any part or limb, asleep or not, for a beam (things.js).
 const loose=(line,far)=>list.filter(q=>!q.gone&&things.beside(line,far,...q.p,q.kind.reach*q.size)).map(q=>{
  const name=q.name||(q.shape?q.shape[0].toUpperCase()+q.shape.slice(1):'Limb'),r=q.kind.reach*q.size
  return {key:q,name,kg:q.mass,ball:[...q.p,.7*r],foot:q.p[2]-.7*r,hold:()=>({kind:'limb',meets:true,alive:()=>!q.gone&&list.includes(q),
   at:()=>[...q.p],velocity:()=>[...q.v],pull:()=>physicalBodies.gravity(),push(d){q.asleep=false;q.still=q.age=0;for(let i=0;i<3;i++)q.v[i]+=d[i]}})}
 })
 return {shapes,launch,loose,solids,split,tick,draw,clear(){list.length=0;lag=0},get list(){return list}}
})()
globalThis.pieces=pieces
