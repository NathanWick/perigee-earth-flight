'use strict'
// The furnished cabin, in hull metres: starboard, forward, up from the deck.
// One static mesh is lit by the lamps, the Sun through the real windows and
// the planet below. It is drawn into its own transparent layer, so every pane
// shows the world pass behind it. No WebGL means shipCabin's flat drawing.
globalThis.shipInterior=(()=>{
 const TOP=3.05,AFT=-6.2,TAPER=4,BOW=5.75
 // Right half of the hull section, from the deck to the ceiling.
 const section=[[3.1,0],[3.43,.26],[3.5,.6],[3.27,2.38],[2.95,2.8],[2.55,TOP]]
 const narrow=y=>y<=TAPER?1:1-.38*(y-TAPER)/(BOW-TAPER)
 const stations=[AFT,-3.6,-1,1.6,TAPER,BOW]
 const dome={y:.3,r:1.72,half:2,rise:.92}
 const bay={x:1.15,y1:4.3,y2:5.5}
 // Solid furniture. z is its height, for the camera that follows a walker.
 const solids=[
  {x:-1.42,y:2.42,w:.78,d:.86,z:1.42},{x:1.42,y:2.42,w:.78,d:.86,z:1.42},
  {x:-1.55,y:3.5,w:1.7,d:.72,z:1.12},{x:1.55,y:3.5,w:1.7,d:.72,z:1.12},
  {x:0,y:-.55,w:1.02,d:1.02,z:.95,round:true},
  {x:-2.88,y:-1,w:.86,d:4.5,z:.95},
  {x:-2.72,y:-4.9,w:1.5,d:2.45,z:2.9},
  {x:2.84,y:-4.9,w:.92,d:2.45,z:2.9},
  {x:3.03,y:-2.3,w:.56,d:2.2,z:.8},
  {x:2.62,y:.3,w:.78,d:.78,z:.76,round:true}
 ]
 function clear(x,y,pad=.21){
  if(y<AFT+.12+pad||y>BOW-.1-pad||Math.abs(x)>3.12*narrow(y)-pad)return false
  return !solids.some(o=>o.round?Math.hypot(x-o.x,y-o.y)<o.w/2+pad:Math.abs(x-o.x)<o.w/2+pad&&Math.abs(y-o.y)<o.d/2+pad)
 }
 // Room for the following camera, including over low furniture.
 function open(x,y,z,pad=.14){
  if(z<pad||y<AFT+.2+pad||y>BOW-pad)return false
  let edge=section[0][0]
  for(let i=1;i<section.length;i++){
   const [a,l]=section[i-1],[b,h]=section[i]
   if(z>=l&&z<=h)edge=a+(b-a)*(z-l)/(h-l)
  }
  if(z>TOP-pad)return z<TOP+.35&&Math.hypot(x,y-dome.y)<dome.r-pad
  if(Math.abs(x)>edge*narrow(y)-pad-.1)return false
  return !solids.some(o=>z<o.z+pad&&Math.abs(x-o.x)<o.w/2+pad&&Math.abs(y-o.y)<o.d/2+pad)
 }
 // How far a camera can back away from the head along a direction.
 function reach(from,dir,want){
  let last=0
  for(let t=.08;t<=want+.001;t+=.08){
   if(!open(from[0]+dir[0]*t,from[1]+dir[1]*t,from[2]+dir[2]*t))return last
   last=t
  }
  return want
 }
 const hex=c=>[c>>16&255,c>>8&255,c&255]
 // [colour, roughness, metal, glow, pattern]
 const paint={
  wall:[0xd6d7d1,.55,0,0,1],base:[0x868f94,.6,0,0,1],shell:[0xd3d4ce,.5,0,0,0],shade:[0x8d979c,.6,0,0,0],frame:[0x2c3238,.42,.6,0,0],trim:[0xb7bec2,.28,.9,0,0],
  copper:[0xc9834f,.3,.95,0,0],deck:[0x5d6469,.38,.1,0,2],runner:[0x272c31,.8,0,0,3],seal:[0x101418,.7,0,0,0],
  ceiling:[0xc9ccc9,.7,0,0,1],wood:[0x9a6a42,.45,0,0,4],leather:[0x9c5732,.5,0,0,5],cloth:[0xe3d9c6,.95,0,0,5],
  blanket:[0x2f5a74,.95,0,0,5],dark:[0x3a4148,.5,.2,0,0],soil:[0x2b1d15,1,0,0,0],leaf:[0x4f8f45,.6,0,0,6],leaf2:[0x7fb35a,.6,0,0,6],
  flower:[0xe98a6d,.7,0,0,6],
  warm:[0xffecd2,1,0,1,0],soft:[0xffc98f,1,0,.72,0],cyan:[0x6fe6f4,1,0,.85,0],amber:[0xffab4d,1,0,.85,0],grow:[0xffd0ea,1,0,.85,0],
  mug:[0xf0ece2,.35,0,0,0],screen:[0xffffff,.2,0,1,7]
 }
 function build(){
  const data=[],glass=[]
  const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],plus=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k]
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
  const unit=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l)}
  const lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
  function vertex(p,n,uv,m){const [c,rough,metal,glow,kind]=paint[m];data.push(...p,...n,...uv,...hex(c).map(v=>v/255),rough,metal,glow,kind)}
  const flat=(a,b,c)=>unit(cross(sub(b,a),sub(c,a)))
  function tri(a,b,c,m,n,t=[[0,0],[1,0],[1,1]]){
   n??=[flat(a,b,c),flat(a,b,c),flat(a,b,c)]
   vertex(a,n[0],t[0],m);vertex(b,n[1],t[1],m);vertex(c,n[2],t[2],m)
  }
  function quad(a,b,c,d,m,n,uv){
   const w=Math.hypot(...sub(b,a)),h=Math.hypot(...sub(d,a))
   uv??=[[0,0],[w,0],[w,h],[0,h]]
   if(!n){const f=unit(cross(sub(c,a),sub(d,b)));n=[f,f,f,f]}
   tri(a,b,c,m,[n[0],n[1],n[2]],[uv[0],uv[1],uv[2]]);tri(a,c,d,m,[n[0],n[2],n[3]],[uv[0],uv[2],uv[3]])
  }
  // A box with cut edges that catch the light. turn is about the vertical.
  function box(x,y,z,w,d,h,m,edge=.015,turn=0,tip=0){
   const half=[w/2,d/2,h/2],e=Math.min(edge,...half),c=Math.cos(turn),s=Math.sin(turn),ct=Math.cos(tip),st=Math.sin(tip)
   const spin=p=>{const b=p[1]*ct-p[2]*st,g=p[1]*st+p[2]*ct;return [p[0]*c+b*s,b*c-p[0]*s,g]}
   const at=p=>plus([x,y,z],spin(p))
   for(let i=0;i<3;i++)for(const k of [-1,1]){
    const j=(i+1)%3,l=(i+2)%3
    const P=(a,b)=>{const p=[0,0,0];p[i]=k*half[i];p[j]=a*(half[j]-e);p[l]=b*(half[l]-e);return at(p)}
    quad(P(-1,-1),P(1,-1),P(1,1),P(-1,1),m)
    // Twelve edge strips, shared by the two faces they join.
    if(e>.001)for(const q of [-1,1]){
     const A=(end,side)=>{const p=[0,0,0];p[l]=end*(half[l]-e);if(side){p[i]=k*half[i];p[j]=q*(half[j]-e)}else{p[i]=k*(half[i]-e);p[j]=q*half[j]};return at(p)}
     const n1=[0,0,0],n2=[0,0,0];n1[i]=k;n2[j]=q
     const a=spin(n1),b=spin(n2)
     quad(A(-1,1),A(1,1),A(1,0),A(-1,0),m,[a,a,b,b])
    }
   }
   if(e>.001)for(let i=0;i<8;i++){
    const g=[i&1?1:-1,i&2?1:-1,i&4?1:-1]
    const c=[0,1,2].map(a=>at(half.map((v,j)=>g[j]*(j===a?v:v-e))))
    const n=[0,1,2].map(a=>spin([0,1,2].map(j=>j===a?g[j]:0)))
    tri(...c,m,n)
   }
  }
  // Upholstery: a box that bulges toward its middle, with smooth normals.
  function cushion(x,y,z,w,d,h,m,turn=0,tip=0,n=5){
   const c=Math.cos(turn),s=Math.sin(turn),ct=Math.cos(tip),st=Math.sin(tip)
   const spin=p=>{const b=p[1]*ct-p[2]*st,g=p[1]*st+p[2]*ct;return [p[0]*c+b*s,b*c-p[0]*s,g]}
   const P=(u,v)=>{
    // Superellipsoid in longitude and latitude.
    const pw=(q,e)=>Math.sign(q)*Math.abs(q)**e,a=u*2*Math.PI,b=(v-.5)*Math.PI
    const r=pw(Math.cos(b),.34)
    return [w/2*r*pw(Math.cos(a),.3),d/2*r*pw(Math.sin(a),.3),h/2*pw(Math.sin(b),.5)]
   }
   const N=(u,v)=>{const p=P(u,v);return unit([p[0]/(w*w)*Math.abs(2*p[0]/w)**3,p[1]/(d*d)*Math.abs(2*p[1]/d)**3,p[2]/(h*h)*(.12+Math.abs(2*p[2]/h))].map(v=>v||1e-6))}
   const U=n*4,V=n+1
   for(let i=0;i<U;i++)for(let j=0;j<V;j++){
    const q=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]].map(([a,b])=>[a/U,b/V])
    quad(...q.map(a=>plus([x,y,z],spin(P(...a)))),m,q.map(a=>spin(N(...a))),q.map(a=>{const p=P(...a);return [p[0]+p[2],p[1]+p[2]]}))
   }
  }
  function tube(a,b,r,m,n=8,r2=r,cap=true){
   const f=unit(sub(b,a)),u=unit(cross(f,Math.abs(f[2])>.9?[1,0,0]:[0,0,1])),v=cross(f,u)
   const ring=i=>{const t=i/n*2*Math.PI;return plus(u.map(q=>q*Math.cos(t)),v,Math.sin(t))}
   for(let i=0;i<n;i++){
    const p=ring(i),q=ring(i+1)
    quad(plus(a,p,r),plus(a,q,r),plus(b,q,r2),plus(b,p,r2),m,[p,q,q,p])
    if(cap){tri(a,plus(a,p,r),plus(a,q,r),m);tri(b,plus(b,p,r2),plus(b,q,r2),m)}
   }
  }
  // The section at a station. t runs along the profile, inset toward the room.
  const hull=(k,i,y,inset=0)=>{
   const [a,b]=section[i],n=narrow(y)
   return [k*(a*n-inset),y,Math.max(0,Math.min(TOP,b-(i>3?inset:0)))]
  }
  const pane=(k,y1,y2,u,v,inset=0)=>lerp(lerp(hull(k,2,y1,inset),hull(k,2,y2,inset),u),lerp(hull(k,3,y1,inset),hull(k,3,y2,inset),u),v)
  // A window in a bilinear patch: deep frame, rounded corners, glass.
  function porthole(P,w,h,r=.2,rim=.07){
   const p=(x,y,d=0)=>P(x/w,y/h,d),steps=6,line=[]
   for(const [cx,cy,a] of [[w-r,h-r,0],[r,h-r,1],[r,r,2],[w-r,r,3]])for(let i=0;i<=steps;i++){
    const t=(a+i/steps)*Math.PI/2;line.push([cx,cy,Math.cos(t),Math.sin(t)])
   }
   const corner=[[w,h],[0,h],[0,0],[w,0]]
   line.forEach(([cx,cy,c,s],i)=>{
    const [dx,dy,e,f]=line[(i+1)%line.length],at=(o,x,y,e,f,d)=>p(x+e*(r-o),y+f*(r-o),d)
    const a0=at(0,cx,cy,c,s,0),b0=at(0,dx,dy,e,f,0),a1=at(.02,cx,cy,c,s,.05),b1=at(.02,dx,dy,e,f,.05)
    const a2=at(rim,cx,cy,c,s,.05),b2=at(rim,dx,dy,e,f,.05),a3=at(rim,cx,cy,c,s,-.09),b3=at(rim,dx,dy,e,f,-.09)
    quad(a0,b0,b1,a1,'trim');quad(a1,b1,b2,a2,'trim');quad(a2,b2,b3,a3,'seal')
    const q=Math.floor(i/(steps+1)),g=corner[q]
    if(i%(steps+1)<steps)tri(p(...g),a0,b0,'wall')
   })
   glass.push(...[[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]].flatMap(([a,b])=>P(a,b,-.05)))
  }
  // Deck: plates each side of a dark runner, with the glass bay in the bow.
  for(let i=0;i<5;i++){
   const a=stations[i],b=stations[i+1],e=(y,k)=>[k*3.1*narrow(y),y,0]
   if(i<4)for(const k of [-1,1])quad([k*.62,a,0],[k*.62,b,0],e(b,k),e(a,k),'deck',null,[[.62,a],[.62,b],[3.1,b],[3.1,a]].map(v=>[v[0]*k,v[1]]))
  }
  quad([-.62,AFT,.004],[.62,AFT,.004],[.62,TAPER,.004],[-.62,TAPER,.004],'runner',null,[[-.62,AFT],[.62,AFT],[.62,TAPER],[-.62,TAPER]])
  for(const k of [-1,1])quad([k*.62,AFT,.008],[k*.65,AFT,.008],[k*.65,TAPER,.008],[k*.62,TAPER,.008],'soft')
  {
   const {x,y1,y2}=bay,g=y=>3.1*narrow(y)
   quad([-g(TAPER),TAPER,0],[g(TAPER),TAPER,0],[g(y1),y1,0],[-g(y1),y1,0],'deck');quad([-g(y2),y2,0],[g(y2),y2,0],[g(BOW),BOW,0],[-g(BOW),BOW,0],'deck')
   for(const k of [-1,1])quad([k*x,y1,0],[k*x,y2,0],[k*g(y2),y2,0],[k*g(y1),y1,0],'deck')
   porthole((u,v,d=0)=>[(u*2-1)*x,y1+(y2-y1)*v,d],2*x,y2-y1,.16,.05)
   tube([0,y1,-.05],[0,y2,-.05],.018,'trim',6)
  }
  // Walls: a kick band, the glazing or panelling, and the shoulder above.
  for(const k of [-1,1])for(let i=0;i<5;i++){
   const a=stations[i],b=stations[i+1],H=(j,y)=>hull(k,j,y),mat=j=>j===0?'base':j===4?'ceiling':'wall'
   for(const j of i===0?[0,1,2,3,4]:[0,1,3,4])quad(H(j,a),H(j,b),H(j+1,b),H(j+1,a),mat(j))
   if(i)porthole((u,v,d=0)=>pane(k,a+.13,b-.13,u,v,d),b-a-.26,1.78)
   if(i)for(const y of [a,b]){const g=y===a?.13:-.13;quad(H(2,y),H(2,y+g),H(3,y+g),H(3,y),'wall')}
   // Handrail and a line of light under the sill.
   const s=(y,o,z)=>[k*(3.47*narrow(y)-o),y,z]
   if(i){tube(s(a+.35,.1,.5),s(b-.35,.1,.5),.016,'copper');for(const y of [a+.4,b-.4])tube(s(y,.02,.5),s(y,.1,.5),.01,'copper',6)}
   // Lamp cove along the shoulder.
   const c=(y,j,o)=>{const p=hull(k,j,y),q=hull(k,j===4?5:4,y);return lerp(p,q,o)}
   quad(plus(c(a,4,.18),[-k*.012,0,-.012]),plus(c(b,4,.18),[-k*.012,0,-.012]),plus(c(b,4,.42),[-k*.012,0,-.012]),plus(c(a,4,.42),[-k*.012,0,-.012]),'warm')
   for(const o of [.12,.48])tube(plus(c(a,4,o),[-k*.01,0,-.01]),plus(c(b,4,o),[-k*.01,0,-.01]),.018,'trim',6)
  }
  // Structural ribs follow the section and cross the ceiling.
  function rib(y,w=.17,deep=.1){
   for(const k of [-1,1])for(let j=0;j<5;j++){
    const A=hull(k,j,y),B=hull(k,j+1,y),n=j===0?[-k*.7,0,.7]:unit([-k*(B[2]-A[2]),0,k*(B[0]-A[0])]),m=j+1<5?unit([-k*(section[j+2][1]-section[j+1][1]),0,section[j+2][0]-section[j+1][0]]):[0,0,-1]
    const a=plus(A,j?n:[-k*.8,0,0],deep),b=plus(B,m,deep),o=(p,s)=>[p[0],y+s*w/2,p[2]],i=(p,s)=>[p[0],y+s*(w/2-.025),p[2]]
    quad(i(a,-1),i(a,1),i(b,1),i(b,-1),'frame')
    for(const s of [-1,1]){quad(o(A,s),i(a,s),i(b,s),o(B,s),'frame')}
    if(j===2)quad(...[[-.012,.03],[.012,.03],[.012,.97],[-.012,.97]].map(([s,t])=>plus(lerp(a,b,t),[-k*.004,s,0])),'cyan')
   }
  }
  for(const y of [-3.6,-1,1.6,TAPER])rib(y)
  for(const y of [-1,1.6])for(const k of [-1,1])box(k*2.42,y,TOP-.055,.46,.17,.12,'frame',.025)
  for(const y of [AFT+.05,-3.6,TAPER,BOW-.05])box(0,y,TOP-.045,5.1*narrow(y),.17,.11,'frame',.025)
  // Ceiling around the dome.
  const lid=(x1,x2,y1,y2)=>quad([x1,y1,TOP],[x2,y1,TOP],[x2,y2,TOP],[x1,y2,TOP],'ceiling',null,[[x1,y1],[x2,y1],[x2,y2],[x1,y2]])
  const {half,r,rise}=dome,dy=dome.y
  lid(-2.55,2.55,AFT,dy-half);lid(-2.55,-half,dy-half,dy+half);lid(half,2.55,dy-half,dy+half);lid(-2.55,2.55,dy+half,TAPER)
  quad([-2.55,TAPER,TOP],[2.55,TAPER,TOP],[2.55*narrow(BOW),BOW,TOP],[-2.55*narrow(BOW),BOW,TOP],'ceiling')
  const arc=(t,q,z)=>[Math.cos(t)*q,dy+Math.sin(t)*q,z],rings=72
  for(let i=0;i<rings;i++){
   const a=i/rings*2*Math.PI,b=(i+1)/rings*2*Math.PI,sq=t=>half/Math.max(Math.abs(Math.cos(t)),Math.abs(Math.sin(t)))
   const n=(t,z)=>unit([-Math.cos(t),-Math.sin(t),z])
   quad(arc(a,sq(a),TOP),arc(b,sq(b),TOP),arc(b,r+.12,TOP),arc(a,r+.12,TOP),'ceiling')
   const strip=(r1,z1,r2,z2,m,t)=>quad(arc(a,r1,z1),arc(b,r1,z1),arc(b,r2,z2),arc(a,r2,z2),m,[n(a,t),n(b,t),n(b,t),n(a,t)])
   strip(r+.12,TOP,r+.08,TOP-.05,'trim',-.6);strip(r+.08,TOP-.05,r,TOP-.05,'trim',-3)
   strip(r,TOP-.05,r-.03,TOP+.05,'warm',0);strip(r-.03,TOP+.05,r-.03,TOP+.2,'frame',0)
   strip(r-.03,TOP+.2,r-.09,TOP+.22,'trim',-1)
   for(let j=0;j<6;j++){
    const e=j/6*Math.PI/2,f=(j+1)/6*Math.PI/2,q=(t,g)=>arc(t,(r-.06)*Math.cos(g),TOP+.2+rise*Math.sin(g))
    if(i%2===0){const c=(i+2)/rings*2*Math.PI;glass.push(...q(a,e),...q(c,e),...q(c,f),...q(a,e),...q(c,f),...q(a,f))}
    if(i%9===0)tube(q(a,e),q(a,f),.022,'frame',6,.022,false)
   }
  }
  {const q=arc(0,0,TOP+.2+rise);tube(plus(q,[0,-dome.y+dome.y,-.05]),plus(q,[0,0,.02]),.13,'frame',20)}
  // Bow: one broad pane between two slim posts.
  {
   const n=narrow(BOW),w=3.27*n,at=(x,z,d=0)=>[x,BOW-d,z]
   const outline=z=>{for(let i=1;i<6;i++){const [a,l]=section[i-1],[b,h]=section[i];if(z<=h)return n*(a+(b-a)*(z-l)/(h-l))}return 0}
   const row=(l,h,m)=>quad(at(-outline(l),l),at(outline(l),l),at(outline(h),h),at(-outline(h),h),m)
   row(0,.26,'base');row(.26,.4,'wall');row(2.6,2.8,'wall');row(2.8,TOP,'ceiling')
   for(const k of [-1,1]){
    for(const [l,h] of [[.4,.6],[.6,2.38],[2.38,2.6]])quad(at(k*(w-.13),l),at(k*outline(l),l),at(k*outline(h),h),at(k*(w-.13),h),'wall')
    tube(at(k*outline(.6),.6,.02),at(k*outline(2.38),2.38,.02),.035,'frame',8)
   }
   porthole((u,v,d=0)=>at((u*2-1)*(w-.13),.4+2.2*v,d),2*w-.26,2.2,.3)
   tube([-1.6,BOW-.22,.72],[1.6,BOW-.22,.72],.02,'copper',10)
   for(const x of [-1.5,0,1.5])tube([x,BOW-.22,.72],[x,BOW-.04,.3],.013,'copper',6)
  }
  // Aft bulkhead and airlock.
  {
   const Y=AFT,out=z=>{for(let i=1;i<6;i++){const [a,l]=section[i-1],[b,h]=section[i];if(z<=h)return a+(b-a)*(z-l)/(h-l)}return 0}
   for(let i=1;i<6;i++){const l=section[i-1][1],h=section[i][1];quad([out(h),Y,h],[-out(h),Y,h],[-out(l),Y,l],[out(l),Y,l],'wall')}
   box(0,Y+.06,1.24,2.1,.14,2.48,'frame',.05)
   for(const k of [-1,1]){
    box(k*.47,Y+.12,1.17,.9,.09,2.26,'shell',.03)
    box(k*.47,Y+.165,1.62,.56,.03,.62,'frame',.04);box(k*.47,Y+.178,1.62,.44,.02,.5,'seal',.03)
    box(k*.47,Y+.17,.62,.6,.02,.5,'shade',.02);box(k*.1,Y+.18,1.05,.035,.05,.34,'copper',.012)
    box(k*.98,Y+.135,1.25,.03,.02,2.1,'amber',.004)
    // Suits' oxygen and a locker stand either side of the door.
    box(k*1.42,Y+.16,1.1,.5,.3,2,'shade',.035);box(k*1.42,Y+.32,1.1,.42,.03,1.86,'shell',.02);box(k*1.42,Y+.34,1.62,.26,.012,.03,'cyan',.002)
   }
   box(0,Y+.14,2.56,1.5,.05,.1,'dark',.02);box(0,Y+.172,2.56,.9,.012,.03,'warm',.002)
  }
  // Helm: two seats and low consoles that leave the glass open.
  for(const k of [-1,1]){
   const x=k*1.42,y=2.42
   tube([x,y,0],[x,y,.05],.3,'trim',24);tube([x,y,.05],[x,y,.36],.075,'trim',14)
   box(x,y,.38,.6,.62,.06,'frame',.02)
   cushion(x,y+.02,.48,.62,.64,.19,'leather');cushion(x,y-.31,.93,.58,.17,.84,'leather',0,.17);box(x,y-.4,.93,.5,.06,.8,'shell',.03,0,.17)
   cushion(x,y-.41,1.4,.36,.14,.22,'cloth',0,.17)
   for(const q of [-1,1]){box(x+q*.36,y+.02,.66,.09,.46,.05,'frame',.02);box(x+q*.36,y-.13,.52,.05,.08,.26,'trim',.01);tube([x+q*.36,y+.2,.68],[x+q*.36,y+.21,.8],.018,'dark',8)}
   const c=k*1.55,g=3.5
   box(c,g+.12,.38,1.56,.42,.76,'shell',.05);box(c,g-.02,.05,1.4,.5,.1,'dark',.02)
   box(c,g,.8,1.68,.7,.07,'dark',.025);box(c,g-.342,.8,1.6,.012,.02,'cyan',.002)
   // Raked screens. Their pictures are painted below in paintScreens.
   for(let i=0;i<2;i++){
    const sx=c+(i-.5)*.79,tip=.62,a=[-.36,-.17],pt=(u,v,d=0)=>{const p=v*Math.cos(tip),z=v*Math.sin(tip);return [sx+u,g+.13+p-d*Math.sin(tip),.95+z+d*Math.cos(tip)]}
    box(sx,g+.13,.945,.76,.4,.03,'frame',.012,0,tip)
    const tile=(k<0?0:2)+i,u0=(tile&1)/2,v0=(tile>>1)/2
    quad(pt(-.355,-.178,.02),pt(.355,-.178,.02),pt(.355,.178,.02),pt(-.355,.178,.02),'screen',null,[[u0,v0+.5],[u0+.5,v0+.5],[u0+.5,v0],[u0,v0]])
   }
   for(let i=0;i<9;i++)box(c-.62+i*.155,g-.23,.842,.09,.05,.02,i%4===1?'amber':i%3?'trim':'cyan',.005)
  }
  // Chart table: a live model of the world below floats above it.
  {
   const [x,y]=[0,-.55]
   tube([x,y,0],[x,y,.06],.46,'trim',36,.42);tube([x,y,.06],[x,y,.7],.2,'shell',28,.3);tube([x,y,.7],[x,y,.8],.3,'dark',36,.5);tube([x,y,.8],[x,y,.85],.51,'wood',44)
   tube([x,y,.851],[x,y,.862],.4,'frame',40);tube([x,y,.863],[x,y,.868],.36,'seal',40)
   for(let i=0;i<40;i++){const a=i/40*2*Math.PI,b=(i+1)/40*2*Math.PI,q=(t,o)=>[x+o*Math.cos(t),y+o*Math.sin(t),.87];quad(q(a,.37),q(b,.37),q(b,.385),q(a,.385),'cyan')}
  }
  // Window lounge on the port side.
  {
   const x=-2.86
   box(x,-1,.17,.8,4.4,.26,'wood',.02);box(x+.36,-1,.05,.04,4.3,.03,'soft',.004)
   for(let i=0;i<5;i++){
    const y=-2.76+i*.88
    cushion(x+.02,y,.39,.8,.87,.24,'leather');cushion(x-.31,y,.7,.17,.84,.46,'leather',0,0)
   }
   cushion(x-.12,-2.9,.72,.17,.46,.42,'cloth',.25);cushion(x-.1,-2.45,.68,.15,.4,.36,'blanket',-.12);cushion(x-.12,.72,.72,.17,.46,.42,'blanket',-.22);cushion(x-.08,.3,.66,.15,.38,.34,'cloth',.1)
  }
  // Bunk, aft to port.
  {
   const x=-2.7,y=-4.9,w=1.46,d=2.42
   box(x,y,.24,w,d,.48,'wood',.03);box(x+.735,y-.6,.24,.02,.9,.3,'shell',.01);box(x+.735,y+.55,.24,.02,.9,.3,'shell',.01)
   for(const q of [-.6,.55])box(x+.755,y+q,.3,.025,.3,.025,'copper',.008)
   cushion(x+.02,y,.57,w-.08,d-.1,.24,'cloth');cushion(x+.03,y+.28,.65,w-.05,1.6,.2,'blanket');cushion(x-.02,y-.86,.76,.82,.44,.2,'cloth',.06)
   box(x-.02,y,2.35,w-.04,d,1.02,'shell',.05);box(x+.68,y,1.82,.05,d-.1,.05,'soft',.01)
   for(const q of [-1,1]){box(x+.72,y+q*.58,2.36,.03,1.08,.86,'shade',.02);box(x+.745,y+q*.12,2.12,.025,.03,.26,'copper',.008)}
   box(x,y-d/2+.03,1.2,w,.06,1.4,'wood',.01);box(x,y+d/2-.03,1.2,w,.06,1.4,'wood',.01)
   box(x-.5,y-.95,1.25,.12,.16,.1,'dark',.02);box(x-.43,y-.95,1.25,.02,.11,.06,'warm',.004)
  }
  // Galley, aft to starboard.
  {
   const x=2.86,y=-4.9,d=2.42
   box(x,y,.44,.84,d,.88,'shade',.02);box(x-.03,y,.9,.92,d+.02,.05,'wood',.015);box(x+.38,y,1.4,.08,d,.95,'shell',.01)
   for(let i=0;i<4;i++){box(x-.43,y-.9+i*.6,.46,.02,.56,.74,'shell',.012);box(x-.45,y-.9+i*.6,.74,.02,.24,.02,'copper',.006)}
   box(x+.06,y,2.38,.62,d,.98,'shell',.04);box(x-.2,y,1.875,.06,d-.12,.02,'warm',.004)
   for(let i=0;i<3;i++){box(x-.255,y-.8+i*.8,2.38,.02,.76,.86,'shade',.015);box(x-.275,y-.55+i*.8,2.05,.02,.03,.2,'copper',.006)}
   box(x+.12,y+.7,1.13,.34,.34,.42,'dark',.03);box(x-.05,y+.7,1.27,.012,.2,.05,'cyan',.003);tube([x-.05,y+.7,.93],[x-.05,y+.7,1.02],.045,'mug',14)
   for(let i=0;i<3;i++)tube([x+.18,y+.2-i*.15,.93],[x+.18,y+.2-i*.15,1.03],.045,'mug',14,.05)
   tube([x-.02,y-.7,.925],[x-.02,y-.7,.935],.2,'trim',26);tube([x+.2,y-.7,.92],[x+.2,y-.7,1.22],.014,'trim',8);tube([x+.2,y-.7,1.22],[x+.02,y-.7,1.2],.012,'trim',8)
  }
  // Planter below the starboard window. Placement repeats every launch.
  {
   const x=3.04,y=-2.3;let seed=7
   const rand=()=>{seed=(seed*16807)%2147483647;return seed/2147483647}
   box(x,y,.28,.5,2.16,.5,'shell',.04);box(x,y,.52,.42,2.06,.04,'soil',.005);box(x-.255,y,.12,.012,2,.02,'grow',.002)
   function leaf(p,dir,len,wide,m){
    const side=unit(cross(dir,[0,0,1])),up=cross(side,dir),n=4;let last
    for(let i=0;i<=n;i++){
     const t=i/n,q=plus(plus(p,dir,len*t),[0,0,1],-len*.42*t*t),w=wide*Math.sin(Math.PI*(.08+.92*t))*(1-.25*t)
     const row=[plus(q,side,w),plus(q,up,-w*.22),plus(q,side,-w)]
     if(last)for(let j=0;j<2;j++)quad(last[j],last[j+1],row[j+1],row[j],m,[up,up,up,up],[[j/2,t],[j/2+.5,t],[j/2+.5,t],[j/2,t]])
     last=row
    }
   }
   for(let i=0;i<15;i++){
    const p=[x-.12+.24*rand(),y-.95+i*.136,.53],tall=.16+.22*rand(),m=rand()<.5?'leaf':'leaf2',top=plus(p,[0,0,tall])
    tube(p,top,.008,'leaf',5,.005,false)
    const n=7+Math.floor(rand()*5)
    for(let j=0;j<n;j++){const a=j*2.4+rand(),e=.25+.75*rand();leaf(plus(p,[0,0,tall*(.35+.65*j/n)]),unit([Math.cos(a)*.7,Math.sin(a),e]),.14+.13*rand(),.03+.025*rand(),m)}
    if(rand()<.34)for(let j=0;j<6;j++)leaf(top,unit([Math.cos(j*1.05),Math.sin(j*1.05),.7]),.055,.022,'flower')
   }
  }
  // Small table by the starboard glass.
  {
   const [x,y]=[2.62,.3]
   tube([x,y,0],[x,y,.03],.24,'trim',26);tube([x,y,.03],[x,y,.7],.035,'trim',12);tube([x,y,.7],[x,y,.74],.38,'wood',36)
   tube([x-.1,y+.12,.74],[x-.1,y+.12,.83],.04,'mug',14,.045);box(x+.1,y-.08,.755,.22,.3,.022,'blanket',.006,.3);box(x+.09,y-.07,.775,.2,.28,.018,'cloth',.005,.45)
  }
  // An outer skin that only the Sun meets, so no light creeps in through
  // the joints. It is open where the glass is.
  const skin=[],cover=(a,b,c,d)=>skin.push(...a,...b,...c,...a,...c,...d)
  const plate=(x1,x2,y1,y2,z)=>cover([x1,y1,z],[x2,y1,z],[x2,y2,z],[x1,y2,z])
  plate(-3.7,3.7,AFT-.1,bay.y1+.03,-.1);plate(-3.7,3.7,bay.y2-.03,BOW+.1,-.1)
  for(const k of [-1,1])plate(k*(bay.x-.03),k*3.7,bay.y1,bay.y2,-.1)
  plate(-2.8,2.8,AFT-.1,dome.y-dome.r+.02,TOP+.07);plate(-2.8,2.8,dome.y+dome.r-.02,BOW+.1,TOP+.07)
  for(let i=0;i<24;i++){
   const at=j=>dome.y-dome.r+j/24*2*dome.r,a=at(i),b=at(i+1),x=y=>Math.sqrt(Math.max(0,dome.r**2-(y-dome.y)**2))
   for(const k of [-1,1])cover([k*x(a),a,TOP+.07],[k*2.8,a,TOP+.07],[k*2.8,b,TOP+.07],[k*x(b),b,TOP+.07])
  }
  for(const k of [-1,1])for(let i=0;i<5;i++){
   const a=stations[i]-(i?0:.1),b=stations[i+1]+(i<4?0:.08),P=(j,y,z)=>{const p=hull(k,j,y,-.08);if(z!=null)p[2]=z;return p}
   cover(P(1,a,-.12),P(1,b,-.12),P(2,b,.64),P(2,a,.64));cover(P(3,a,2.34),P(3,b,2.34),P(5,b,TOP+.09),P(5,a,TOP+.09))
   if(!i)cover(P(2,a),P(2,b),P(3,b),P(3,a))
   else for(const [c,d] of [[a-.16,a+.16],[b-.16,b+.16]])cover(P(2,c),P(2,d),P(3,d),P(3,c))
  }
  {
   const n=narrow(BOW),w=3.27*n-.16,y=BOW+.08,g=3.6*n
   cover([-g,y,-.12],[g,y,-.12],[g,y,.43],[-g,y,.43]);cover([-g,y,2.57],[g,y,2.57],[g,y,3.2],[-g,y,3.2])
   for(const k of [-1,1])cover([k*w,y,.4],[k*g,y,.4],[k*g,y,2.6],[k*w,y,2.6])
   cover([-3.7,AFT-.08,-.1],[3.7,AFT-.08,-.1],[3.7,AFT-.08,3.2],[-3.7,AFT-.08,3.2])
  }
  return {solid:new Float32Array(data),glass:new Float32Array(glass),skin:new Float32Array(skin)}
 }
 const STRIDE=15
 let mesh
 const model=()=>mesh??=build()
 // Does the middle of the view look out through glass?
 function sees(eye,dir){
  const {solid:a}=model(),[ox,oy,oz]=eye,[dx,dy,dz]=dir
  for(let i=0;i<a.length;i+=3*STRIDE){
   const x=a[i],y=a[i+1],z=a[i+2],j=i+STRIDE,k=j+STRIDE
   const e1=a[j]-x,e2=a[j+1]-y,e3=a[j+2]-z,f1=a[k]-x,f2=a[k+1]-y,f3=a[k+2]-z
   const p=dy*f3-dz*f2,q=dz*f1-dx*f3,r=dx*f2-dy*f1,det=e1*p+e2*q+e3*r
   if(Math.abs(det)<1e-9)continue
   const tx=ox-x,ty=oy-y,tz=oz-z,u=(tx*p+ty*q+tz*r)/det
   if(u<0||u>1)continue
   const l=ty*e3-tz*e2,m=tz*e1-tx*e3,n=tx*e2-ty*e1,v=(dx*l+dy*m+dz*n)/det
   if(v>=0&&u+v<=1&&(f1*l+f2*m+f3*n)/det>.05)return false
  }
  return true
 }
 const common=`#version 300 es
 precision highp float;`
 const vertexCode=common+`
 layout(location=0) in vec3 at;layout(location=1) in vec3 normal;layout(location=2) in vec2 uv;layout(location=3) in vec4 tone;layout(location=4) in vec3 look;
 uniform mat4 view;out vec3 P,N;out vec2 T;out vec4 C;flat out vec3 M;
 void main(){P=at;N=normal;T=uv;C=tone;M=look;gl_Position=view*vec4(at,1.);}`
 const fragmentCode=common+`
 precision highp sampler2DShadow;
 in vec3 P,N;in vec2 T;in vec4 C;flat in vec3 M;out vec4 color;
 uniform vec3 eye,sun,sunTone,planet,planetTone;uniform vec4 blobs[11];uniform float lamps;uniform mat4 sunView;
 uniform sampler2DShadow shade;uniform sampler2D screens;
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f*=f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
 // Anti-aliased seam at every whole number.
 float seam(float v,float width){float d=abs(fract(v-.5)-.5),w=fwidth(v)+1e-5;return (1.-smoothstep(width,width+w*1.5,d))*min(1.,width*2.5/w);}
 vec3 base,V;float rough,metal;
 vec3 shine(vec3 n,vec3 L,vec3 tone){
  vec3 h=normalize(L+V);float a=rough*rough,a2=max(a*a,.002),nh=max(dot(n,h),0.),nl=max(dot(n,L),0.);
  float d=nh*nh*(a2-1.)+1.,D=a2/(3.1416*d*d);
  vec3 F=mix(vec3(.04),base,metal);F+=(1.-F)*pow(1.-max(dot(h,V),0.),5.);
  float k=(rough+1.)*(rough+1.)/8.,G=1./max((nl*(1.-k)+k)*(max(dot(n,V),0.)*(1.-k)+k),.05)*.25;
  return tone*nl*(base*(1.-metal)*.318+min(F*D*G,vec3(6.)));
 }
 vec3 spot(vec3 n,vec3 at,vec3 tone){vec3 L=at-P;float d=dot(L,L);return shine(n,L/sqrt(d),tone/(.16+d));}
 // A tube lamp: diffuse from its nearest point, gloss from the mirrored one.
 vec3 strip(vec3 n,vec3 a,vec3 b,vec3 tone){
  vec3 ab=b-a;float len=dot(ab,ab),t=clamp(dot(P-a,ab)/len,.04,.96);
  vec3 L=a+ab*t-P;float d=dot(L,L);vec3 r=reflect(-V,n);
  vec3 l0=a-P;float rl=dot(r,ab),s=clamp((dot(r,l0)*rl-dot(l0,ab))/(len-rl*rl),0.,1.);
  vec3 near=l0+ab*s;float miss=length(cross(normalize(near),r)),w=rough*rough+.02;
  vec3 F=mix(vec3(.04),base,metal);F+=(1.-F)*pow(1.-max(dot(n,V),0.),5.)*(1.-rough);
  float wrap=max((dot(n,normalize(L))+.25)/1.25,0.);
  return tone*(base*(1.-metal)*wrap/(.55+d)*.62+F*w/(w+miss*miss*9.)*.55/(1.+.12*d)*step(0.,dot(near,r)));
 }
 void main(){
  vec3 n=normalize(N);V=normalize(eye-P);if(dot(n,V)<0.)n=-n;
  base=pow(C.rgb,vec3(2.2));rough=C.a;metal=M.x;float glow=M.y;int kind=int(M.z+.5);
  float far=smoothstep(9.,2.,length(eye-P));
  if(kind==7){color=vec4(texture(screens,T).rgb,1.);return;}
  if(glow>0.){vec3 c=base*(.55+1.25*glow);color=vec4(pow(c/(1.+.25*c),vec3(1./2.2)),1.);return;}
  if(kind==1){
   vec3 a=abs(n);vec2 q=a.x>max(a.y,a.z)?P.yz:a.y>a.z?P.xz:P.xy;
   float g=max(seam((q.x+.3)/1.3,.0042),seam((q.y-.02)/1.02,.0052));base*=1.-.5*g;
   base*=.965+.05*noise(q*3.)+.02*noise(q*21.)*far;
  }else if(kind==2){
   vec2 q=T/vec2(.62,.866);float g=max(seam(q.x,.009),seam(q.y,.0065));
   base*=(.9+.2*hash(floor(q+.5)))*(1.-.6*g);rough+=.16*noise(T*9.)+.3*g;
  }else if(kind==3){
   vec2 q=T*vec2(1.,1.)*26.;float g=smoothstep(.32,.2,length(fract(q)-.5));base*=1.+.7*g*far;
  }else if(kind==4){
   float g=noise(vec2(T.x*2.,T.y*34.))+.5*noise(vec2(T.x*5.,T.y*90.));base*=.68+.38*g;
  }else if(kind==5){
   base*=.88+.16*noise(T*60.)*far+.1*noise(T*5.);
  }else if(kind==6){
   base*=.72+.5*smoothstep(.0,.2,abs(T.x-.5));
  }
  // Corners and the ground under furniture.
  float ao=1.-.34*exp(-max(3.2-abs(P.x),0.)*3.)-.2*exp(-max(P.y+6.2,0.)*2.5);
  if(n.z<.6)ao*=1.-.42*exp(-P.z*4.5);
  if(P.z<.03)for(int i=0;i<11;i++){vec4 b=blobs[i];vec2 q=abs(P.xy-b.xy)-b.zw;float d=length(max(q,0.));ao*=1.-.62*exp(-d*7.);}
  ao=max(ao,.12);
  vec3 c=base*(1.-metal*.5)*ao*lamps*mix(vec3(.052,.049,.047),vec3(.075,.079,.088),n.z*.5+.5);
  vec3 warm=vec3(1.,.77,.54)*1.05*lamps*ao;
  c+=strip(n,vec3(-2.62,-6.1,2.86),vec3(-2.62,3.9,2.86),warm)+strip(n,vec3(2.62,-6.1,2.86),vec3(2.62,3.9,2.86),warm);
  c+=spot(n,vec3(0.,.3,3.),vec3(1.,.84,.66)*2.3*lamps*ao);
  c+=spot(n,vec3(0.,3.25,1.25),vec3(.2,.62,.75)*.8*ao)+spot(n,vec3(0.,-.55,1.3),vec3(.16,.72,.9)*.75*ao);
  c+=spot(n,vec3(-2.2,-5.2,1.7),vec3(1.,.6,.32)*1.5*lamps*ao)+spot(n,vec3(2.45,-4.9,1.72),vec3(1.,.74,.48)*1.6*lamps*ao);
  c+=spot(n,vec3(2.85,-2.3,1.2),vec3(1.,.72,.9)*.42*ao);
  // Light from the planet arrives through the glazing, strongest beside it.
  float side=exp(-max(3.3-abs(P.x),0.)*.55)+.8*exp(-max(5.7-P.y,0.)*.5);
  c+=base*planetTone*ao*side*(.32+.68*max(dot(n,normalize(planet+vec3(sign(P.x)*.6,.5,0.))),0.));
  if(sunTone.r+sunTone.b>.003&&dot(n,sun)>0.){
   vec3 q=(sunView*vec4(P+n*.03,1.)).xyz*.5+.5;float lit=0.;
   for(int i=0;i<4;i++)lit+=texture(shade,vec3(q.xy+(vec2(i&1,i>>1)-.5)*.0011,q.z-.0012));
   c+=shine(n,sun,sunTone)*lit*.25;
  }
  c+=base*ao*sunTone*.018;
  // Dark glass-like gloss on the deck picks up the bright planet ahead.
  if(kind==2){float f=.03+.5*pow(1.-max(dot(n,V),0.),4.);c+=planetTone*f*(1.-rough)*smoothstep(-1.,5.5,P.y)*ao;}
  c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);
  color=vec4(pow(clamp(c,0.,1.),vec3(1./2.2))+(hash(gl_FragCoord.xy)-.5)/255.,1.);
 }`
 const glassVertex=common+`layout(location=0) in vec3 at;uniform mat4 view;out vec3 P;void main(){P=at;gl_Position=view*vec4(at,1.);}`
 // A clean pane: barely tinted, with faint lamp reflections at an angle.
 const glassFragment=common+`in vec3 P;out vec4 color;uniform vec3 eye;uniform float lamps;
 void main(){vec3 v=normalize(P-eye),n=normalize(cross(dFdx(P),dFdy(P)));float c=abs(dot(v,n)),f=.02+.5*pow(1.-c,5.);vec3 r=reflect(v,n);
  float a=0.;for(int i=0;i<2;i++){float x=i==0?-2.62:2.62;vec2 d=vec2(x-P.x,2.86-P.z),q=r.xz;float l=length(q)+1e-4,k=dot(d,q);if(k>0.)a+=smoothstep(.11,.02,abs(d.x*q.y-d.y*q.x)/l);}
  vec3 g=(vec3(1.,.8,.6)*a*1.5+vec3(.02,.035,.045))*f*lamps;color=vec4(g,.025+.12*f);}`
 const shadowVertex=common+`layout(location=0) in vec3 at;uniform mat4 sunView;void main(){gl_Position=sunView*vec4(at,1.);}`
 const shadowFragment=common+`void main(){}`
 // The walker was drawn by the engine. Stand that picture on the deck, so
 // seats and tables cover exactly what is behind them.
 const suitVertex=common+`uniform vec4 box;uniform vec2 crop;out vec2 T,Q;void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);T=q*crop;Q=box.xy+q*box.zw;gl_Position=vec4(Q,0.,1.);}`
 const suitFragment=common+`in vec2 T,Q;out vec4 color;uniform sampler2D suit;uniform vec3 right,up,front,eye,body;uniform vec2 lens;uniform vec4 depth;
 void main(){color=texture(suit,T);if(color.a<.02)discard;vec3 ray=front+right*Q.x*lens.x+up*Q.y*lens.y;vec3 n=normalize(vec3(body.xy-eye.xy,0.)+1e-5);
  float d=max(.06,dot(body-eye,n)/max(dot(ray,n),.05)-.34);gl_FragDepth=clamp((depth.x*d+depth.y)/d*.5+.5,0.,1.);}`
 // The world in miniature over the chart table.
 const holoVertex=common+`uniform mat4 view;uniform vec4 place;out vec3 D,P;void main(){int s=gl_VertexID/6,c=gl_VertexID%6;vec2 g=vec2(s%48,s/48)+vec2(c==1||c==2||c==4?1:0,c==2||c==4||c==5?1:0);
  float a=g.x/48.*6.28319,b=(g.y/24.-.5)*3.14159;D=vec3(cos(b)*cos(a),cos(b)*sin(a),sin(b));P=place.xyz+D*place.w;gl_Position=view*vec4(P,1.);}`
 const holoFragment=common+`in vec3 D,P;out vec4 color;uniform vec3 eye,tint;uniform vec4 ship;uniform mat3 spin;uniform sampler2D land;uniform float mapped,seconds;
 void main(){vec3 n=normalize(D),v=normalize(eye-P),q=spin*n;float face=dot(n,v),lon=atan(q.y,q.x),lat=asin(clamp(q.z,-1.,1.));
  float g=0.;vec2 a=vec2(lon,lat)*57.29578/15.,w=max(fwidth(a),vec2(1e-4));if(w.x>1.)w.x=.05;vec2 e=abs(fract(a-.5)-.5);g=max(1.-smoothstep(0.,1.6,e.x/w.x),1.-smoothstep(0.,1.6,e.y/w.y));
  float soil=mapped>.5?textureLod(land,vec2(lon/6.28319+.5,.5-lat/3.14159),1.).r:.25+.2*sin(lat*9.+sin(lon*3.));
  float rim=pow(1.-abs(face),2.5),scan=.9+.1*sin(P.z*420.-seconds*3.),m=dot(q,ship.xyz);
  float mark=smoothstep(.9975,.9988,m)+.7*smoothstep(.0045,.001,abs(m-.988-.006*sin(seconds*2.)));
  vec3 c=tint*(.1+.55*soil+.16*g+.8*rim)*scan*(face>0.?1.:.22);c+=vec3(1.,.62,.22)*mark*(face>0.?1.5:.3);color=vec4(c*smoothstep(.45,1.7,length(eye-P)),0.);}`
 let layer,gl,parts,failed=false,ink,panels,painted=-1,mapReady=false
 function start(){
  layer=document.createElement('canvas')
  gl=layer.getContext('webgl2',{alpha:true,antialias:!earthBoot.state.mobile&&earthBoot.state.level===1,premultipliedAlpha:true,powerPreference:'high-performance'})
  if(!gl)throw Error('No WebGL 2')
  // Without a graphics chip this room costs far more than the flat one.
  const chip=gl.getExtension('WEBGL_debug_renderer_info')
  if(chip&&earthBoot.state.surface!=='gpu'&&/SwiftShader|llvmpipe|softpipe|Software Rasterizer|Basic Render/i.test(gl.getParameter(chip.UNMASKED_RENDERER_WEBGL)))throw Error('Software graphics')
  layer.addEventListener('webglcontextlost',e=>{e.preventDefault();parts=null})
  layer.addEventListener('webglcontextrestored',setup)
  setup()
 }
 function setup(){
  const link=(v,f)=>{
   const p=gl.createProgram()
   for(const [type,code] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const s=gl.createShader(type);gl.shaderSource(s,code);gl.compileShader(s);gl.attachShader(p,s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)&&!gl.isContextLost())throw Error(gl.getShaderInfoLog(s))}
   gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS)&&!gl.isContextLost())throw Error(gl.getProgramInfoLog(p))
   const u={};for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){const name=gl.getActiveUniform(p,i).name.replace('[0]','');u[name]=gl.getUniformLocation(p,name)}
   return {p,u}
  }
  const {solid,glass,skin}=model()
  const array=(values,fields,stride)=>{
   const vao=gl.createVertexArray();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,values,gl.STATIC_DRAW)
   let at=0;fields.forEach((n,i)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,stride*4,at*4);at+=n})
   return {vao,count:values.length/stride}
  }
  const picture=()=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);return t}
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true)
  const n=earthBoot.state.mobile?1024:2048,shadow=picture()
  gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,n,n);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE)
  const buffer=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,buffer);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,shadow,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE)
  gl.bindFramebuffer(gl.FRAMEBUFFER,null)
  const land=picture()
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([90,90,90,255]))
  parts={room:link(vertexCode,fragmentCode),pane:link(glassVertex,glassFragment),dark:link(shadowVertex,shadowFragment),suit:link(suitVertex,suitFragment),holo:link(holoVertex,holoFragment),
   solid:array(solid,[3,3,2,4,3],STRIDE),glass:array(glass,[3],3),skin:array(skin,[3],3),none:gl.createVertexArray(),screens:picture(),suitArt:picture(),land,shadow,buffer,n,cast:null}
  painted=-1;mapReady=false
  const image=new Image(),mine=parts
  image.onload=()=>{
   if(parts!==mine)return
   gl.bindTexture(gl.TEXTURE_2D,land);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);gl.generateMipmap(gl.TEXTURE_2D)
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);mapReady=true
  }
  image.src='earth-land.png'
 }
 function ready(){
  if(failed)return false
  if(!layer)try{start()}catch(e){console.info('Flat cabin · '+e.message);failed=true;layer=gl=parts=null;return false}
  return true
 }
 // Four instruments on one sheet. They read the same ship as the HUD.
 function paintScreens(info){
  if(info.time>=painted&&info.time-painted<.25)return
  painted=info.time
  if(!panels){panels=document.createElement('canvas');panels.width=1024;panels.height=512;ink=panels.getContext('2d')}
  const c=ink,W=512,H=256,cyan='#7fe9f6',dim='#2f7f92',amber='#ffb35c'
  c.fillStyle='#041019';c.fillRect(0,0,1024,512)
  const cell=(i,title,body)=>{
   c.save();c.translate((i&1)*W,(i>>1)*H);c.beginPath();c.rect(0,0,W,H);c.clip()
   const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'#0b2733');g.addColorStop(1,'#06141d');c.fillStyle=g;c.fillRect(8,8,W-16,H-16)
   c.fillStyle=dim;c.font='20px "DM Mono",monospace';c.fillText(title,28,42);c.fillStyle=c.strokeStyle=cyan;c.lineWidth=3;body();c.restore()
  }
  const big=(text,unit,y)=>{c.fillStyle='#e9fdff';c.font='64px "Space Grotesk",sans-serif';c.fillText(text,28,y);const w=c.measureText(text).width;c.fillStyle=dim;c.font='26px "DM Mono",monospace';c.fillText(unit,40+w,y)}
  cell(0,'ATTITUDE',()=>{
   c.save();c.beginPath();c.arc(150,146,88,0,7);c.clip();c.translate(150,146);c.rotate(-info.bank);const y=Math.max(-86,Math.min(86,-info.pitch*70))
   c.fillStyle='#12465a';c.fillRect(-150,-150,300,300);c.fillStyle='#0a1c26';c.fillRect(-150,y,300,300);c.strokeStyle=cyan;c.beginPath();c.moveTo(-150,y);c.lineTo(150,y);c.stroke();c.lineWidth=1.5
   for(let i=-3;i<4;i++)if(i){c.beginPath();c.moveTo(-26,y+i*24);c.lineTo(26,y+i*24);c.stroke()}
   c.restore();c.strokeStyle=amber;c.beginPath();c.moveTo(102,146);c.lineTo(134,146);c.lineTo(150,160);c.lineTo(166,146);c.lineTo(198,146);c.stroke()
   c.fillStyle='#e9fdff';c.font='52px "Space Grotesk",sans-serif';c.fillText(String(Math.round((info.heading*180/Math.PI%360+360)%360)).padStart(3,'0')+'°',290,140);c.fillStyle=dim;c.font='22px "DM Mono",monospace';c.fillText('HEADING',292,176)
  })
  cell(1,'ALTITUDE',()=>{
   const [a,u]=info.h>=10000?[(info.h/1000).toFixed(info.h<1e6?1:0),'km']:[String(Math.round(info.h)),'m'];big(a,u,118)
   const t=Math.min(1,Math.log10(1+info.h)/7.5);c.fillStyle='#0e3341';c.fillRect(28,160,456,14);c.fillStyle=cyan;c.fillRect(28,160,456*t,14);c.fillStyle=amber;c.fillRect(24+456*t,152,8,30)
   c.fillStyle=dim;c.font='18px "DM Mono",monospace';['1 m','100','10 km','1,000 km'].forEach((v,i)=>c.fillText(v,28+i*122,212))
  })
  cell(2,'VELOCITY',()=>{
   const [a,u]=info.v>=1000?[(info.v/1000).toFixed(2),'km/s']:[info.v.toFixed(info.v<10?1:0),'m/s'];big(a,u,118)
   c.fillStyle=info.status==='HOVER'?amber:cyan;c.font='28px "DM Mono",monospace';c.fillText(info.status,28,178)
   for(let i=0;i<24;i++){c.fillStyle=i/24<Math.min(1,info.burn)?amber:'#0e3341';c.fillRect(28+i*19,200,13,18)}
  })
  cell(3,'GROUND TRACK  '+info.name.toUpperCase().slice(0,14),()=>{
   const X=l=>28+456*(((l/(2*Math.PI)+.5)%1+1)%1),Y=l=>60+168*(.5-l/Math.PI)
   c.strokeStyle='#0f3a48';c.lineWidth=1.5;for(let i=0;i<=8;i++){c.beginPath();c.moveTo(28+i*57,60);c.lineTo(28+i*57,228);c.stroke()}for(let i=0;i<=4;i++){c.beginPath();c.moveTo(28,60+i*42);c.lineTo(484,60+i*42);c.stroke()}
   c.fillStyle=cyan
   // The great circle that the present course follows.
   const [n,f]=info.track;for(let i=0;i<120;i++){const t=i/120*2*Math.PI,q=n.map((v,j)=>v*Math.cos(t)+f[j]*Math.sin(t));c.globalAlpha=1-i/130;c.fillRect(X(Math.atan2(q[1],q[0]))-1.5,Y(Math.asin(Math.max(-1,Math.min(1,q[2]))))-1.5,3,3)}
   c.globalAlpha=1;c.fillStyle=amber;c.beginPath();c.arc(X(info.lon),Y(info.lat),7,0,7);c.fill()
  })
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,parts.screens);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,panels);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
 }
 const dot3=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
 // Column-major projection of rows right, up, front with this game's lens.
 function lens([r,u,f],eye,fov,aspect,near=.045,far=40){
  const x=2/(fov*aspect),y=2/fov,A=(far+near)/(far-near),B=-2*far*near/(far-near)
  const row=(v,k)=>[v[0]*k,v[1]*k,v[2]*k,-dot3(v,eye)*k],a=row(r,x),b=row(u,y),d=row(f,1),c=d.map((v,i)=>v*A+(i===3?B:0))
  return {m:[0,1,2,3].flatMap(i=>[a[i],b[i],c[i],d[i]]),depth:[A,B]}
 }
 function sunLens(sun){
  const pick=Math.abs(sun[2])>.95?[1,0,0]:[0,0,1],c=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],n=v=>{const l=Math.hypot(...v);return v.map(q=>q/l)}
  const r=n(c(sun,pick)),u=c(r,sun),mid=[0,-.2,1.9],size=1/7.4,row=(v,k)=>[v[0]*k,v[1]*k,v[2]*k,-dot3(v,mid)*k]
  const a=row(r,size),b=row(u,size),d=row(sun.map(v=>-v),1/8.5)
  return [0,1,2,3].flatMap(i=>[a[i],b[i],d[i],i===3?1:0])
 }
 function draw(pen,view,w,h){
  if(!parts)return false
  const {eye,local,fov,sun,sunTone,planet,planetTone,lamps,walker,suit,info}=view,scale=Math.min(1,Math.sqrt((earthBoot.state.mobile?1000000:earthBoot.state.level===2?1100000:4200000)/(w*h)))
  const W=Math.max(1,Math.round(w*scale)),H=Math.max(1,Math.round(h*scale))
  if(layer.width!==W)layer.width=W
  if(layer.height!==H)layer.height=H
  paintScreens(info)
  const {room,pane,dark,holo}=parts,cam=lens(local,eye,fov,W/H),sunMatrix=sunLens(sun)
  gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.disable(gl.BLEND)
  gl.bindVertexArray(parts.solid.vao)
  const sunny=sunTone[0]+sunTone[2]>.003
  // The Sun turns slowly against the hull. Redraw its map when it moves.
  if(sunny&&(!parts.cast||dot3(parts.cast,sun)<.9999995)){
   parts.cast=[...sun];parts.sunMatrix=sunMatrix
   gl.bindFramebuffer(gl.FRAMEBUFFER,parts.buffer);gl.viewport(0,0,parts.n,parts.n);gl.clear(gl.DEPTH_BUFFER_BIT);gl.useProgram(dark.p);gl.uniformMatrix4fv(dark.u.sunView,false,sunMatrix)
   gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(2.5,6);gl.drawArrays(gl.TRIANGLES,0,parts.solid.count);gl.bindVertexArray(parts.skin.vao);gl.drawArrays(gl.TRIANGLES,0,parts.skin.count);gl.bindVertexArray(parts.solid.vao);gl.disable(gl.POLYGON_OFFSET_FILL)
   gl.bindFramebuffer(gl.FRAMEBUFFER,null)
  }
  gl.viewport(0,0,W,H);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
  gl.useProgram(room.p)
  gl.uniformMatrix4fv(room.u.view,false,cam.m);gl.uniformMatrix4fv(room.u.sunView,false,parts.sunMatrix||sunMatrix)
  for(const [k,v] of [['eye',eye],['sun',sun],['sunTone',sunTone],['planet',planet],['planetTone',planetTone]])gl.uniform3fv(room.u[k],v)
  gl.uniform1f(room.u.lamps,lamps)
  const blobs=solids.flatMap(o=>[o.x,o.y,o.w/2-.05,o.d/2-.05]);blobs.push(...(walker&&suit?[walker[0],walker[1],.1,.06]:[99,99,0,0]))
  gl.uniform4fv(room.u.blobs,blobs)
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,parts.shadow);gl.uniform1i(room.u.shade,0)
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,parts.screens);gl.uniform1i(room.u.screens,1)
  gl.drawArrays(gl.TRIANGLES,0,parts.solid.count)
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
  if(suit&&walker){
   const {p,u}=parts.suit;gl.useProgram(p);gl.bindVertexArray(parts.none)
   gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,parts.suitArt);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,suit.canvas);gl.uniform1i(u.suit,2)
   gl.uniform4f(u.box,suit.x/w*2-1,1-suit.y/h*2,suit.w/w*2,-suit.h/h*2);gl.uniform2f(u.crop,suit.cols/suit.canvas.width,suit.rows/suit.canvas.height)
   gl.uniform3fv(u.right,local[0]);gl.uniform3fv(u.up,local[1]);gl.uniform3fv(u.front,local[2]);gl.uniform3fv(u.eye,eye);gl.uniform3fv(u.body,[walker[0],walker[1],0])
   gl.uniform2f(u.lens,fov*W/H*.5,fov*.5);gl.uniform4f(u.depth,...cam.depth,0,0)
   gl.drawArrays(gl.TRIANGLE_STRIP,0,4)
  }
  gl.depthMask(false)
  gl.useProgram(pane.p);gl.uniformMatrix4fv(pane.u.view,false,cam.m);gl.uniform3fv(pane.u.eye,eye);gl.uniform1f(pane.u.lamps,lamps)
  gl.bindVertexArray(parts.glass.vao);gl.drawArrays(gl.TRIANGLES,0,parts.glass.count)
  gl.useProgram(holo.p);gl.bindVertexArray(parts.none);gl.uniformMatrix4fv(holo.u.view,false,cam.m);gl.uniform4f(holo.u.place,0,-.55,1.36,.3);gl.uniform3fv(holo.u.eye,eye)
  gl.uniform3fv(holo.u.tint,info.tint);gl.uniform1f(holo.u.seconds,info.time%1000);gl.uniform1f(holo.u.mapped,+(mapReady&&info.earth))
  const [n]=info.track,a=info.lon+1.2,c=Math.cos(a),s=Math.sin(a)
  gl.uniform4f(holo.u.ship,...n,0);gl.uniformMatrix3fv(holo.u.spin,false,[-c,-s,0,s,-c,0,0,0,1])
  gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,parts.land);gl.uniform1i(holo.u.land,3)
  gl.drawArrays(gl.TRIANGLES,0,48*24*6)
  gl.depthMask(true);gl.bindVertexArray(null)
  pen.drawImage(layer,0,0,W,H,0,0,w,h)
  return true
 }
 return {ready,draw,clear,open,reach,sees,solids,model,narrow,bounds:{aft:AFT,bow:BOW,top:TOP}}
})()
