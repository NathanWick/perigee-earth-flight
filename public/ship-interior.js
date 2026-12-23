'use strict'
// The furnished cabin, in metres: starboard, forward, up from the deck. It has
// the plan and section of the ship outside, a little over twice the size: a
// long nose under a faceted canopy, two round engine barrels that taper
// forward on either side, and the engine spheres behind them.
// One static mesh is lit by the lamps, the Sun through the real windows and
// the planet below. It is drawn into its own transparent layer, so every pane
// shows the world pass behind it. No WebGL means shipCabin's flat drawing.
globalThis.shipInterior=(()=>{
 const AFT=-6.4,NECK=4.6,BOW=7,TOP=3.65
 const span=(table,y,i)=>{
  let k=1;while(k<table.length-1&&table[k][0]<y)k++
  const a=table[k-1],b=table[k],t=Math.max(0,Math.min(1,(y-a[0])/(b[0]-a[0])))
  return a[i]+(b[i]-a[i])*t
 }
 // Engine barrels: station, centre, radius, height of the axis.
 const barrel=[[AFT,3.9,1.87,1.15],[.64,3.9,1.87,1.15],[NECK,2.4,.86,1.02]]
 const round=y=>[span(barrel,y,1),span(barrel,y,2),span(barrel,y,3)]
 // The canopy: station, sill (x, z), shoulder (x, z), ridge (x, z).
 const canopy=[[AFT,1.75,2.5,1.36,3.1,.5,3.5],[-2.9,1.75,2.5,1.36,3.1,.5,3.6],[-.9,1.75,2.5,1.36,3.12,.5,TOP],[.9,1.75,2.5,1.36,3.12,.5,TOP],[2.8,1.74,2.42,1.32,3.04,.48,3.52],[NECK,1.62,1.95,1.18,2.68,.42,3.05]]
 const bubble=[[NECK,1.62,1.08,1.18,2.68,.42,3.05],[5.9,1.16,1.02,.8,2.02,.31,2.32],[BOW,.72,.96,.46,1.3,.2,1.46]]
 // Half width of the deck ahead of the barrels.
 const deckAhead=[[NECK,1.5],[5.9,1.04],[BOW,.62]]
 // The wall of a barrel turns straight down where it is this far out.
 const fore=y=>span(deckAhead,y,1),edge=y=>y<=NECK?span(barrel,y,1)+span(barrel,y,2)*.788:fore(y)
 // Underside of the beam between the middle of the ship and a barrel.
 const beam=y=>{const [,r,z]=round(y);return z+r*.64}
 const bay={x:.8,y1:1.25,y2:2.85}
 // Solid furniture. z is its height, for the camera that follows a walker.
 const solids=[
  {x:-.8,y:4,w:.74,d:.8,z:1.42},{x:.8,y:4,w:.74,d:.8,z:1.42},
  {x:0,y:5.25,w:2.7,d:.78,z:1.02},
  {x:0,y:-.55,w:1.02,d:1.02,z:.95,round:true},
  {x:-5,y:-1.12,w:.86,d:3.34,z:.95},
  {x:-4.72,y:-4.02,w:1.36,d:2.12,z:1.1},
  {x:5.02,y:-4.02,w:.92,d:2.12,z:1.5},
  {x:5.1,y:-2,w:.56,d:1.6,z:.8},
  {x:4.75,y:-.2,w:.78,d:.78,z:.76,round:true},
  {x:-3.9,y:-6.05,w:2.5,d:.7,z:1.3},{x:3.9,y:-6.05,w:2.5,d:.7,z:1.3},
  {x:-2.1,y:-2.9,w:.5,d:.34,z:2.4},{x:2.1,y:-2.9,w:.5,d:.34,z:2.4},
  {x:-2.1,y:.64,w:.5,d:.34,z:2.4},{x:2.1,y:.64,w:.5,d:.34,z:2.4}
 ]
 function clear(x,y,pad=.21){
  if(y<AFT+.12+pad||y>BOW-.1-pad||Math.abs(x)>edge(y)-.04-pad)return false
  // The nose of each barrel closes in front of the shoulder.
  if(y>NECK-.1-pad&&Math.abs(x)>1.5-pad)return false
  // Heads stay clear of the beams, which come down with the barrels.
  if(!hollow(x,y,1.8,.12))return false
  return !solids.some(o=>o.round?Math.hypot(x-o.x,y-o.y)<o.w/2+pad:Math.abs(x-o.x)<o.w/2+pad&&Math.abs(y-o.y)<o.d/2+pad)
 }
 // Is this point inside the walls, the glass and the beams?
 function hollow(x,y,z,pad){
  if(z<pad||y<AFT+.2+pad||y>BOW-pad)return false
  const a=Math.abs(x),top=y>NECK?bubble:canopy,at=i=>span(top,y,i)
  // Half width of the middle of the ship at this height.
  const across=(l,h)=>at(l)+(at(h)-at(l))*(z-at(l+1))/(at(h+1)-at(l+1))
  const half=z<at(2)?y>NECK?edge(y)+(at(1)-edge(y))*z/at(2):at(1):z<at(4)?across(1,3):z<at(6)-pad?across(3,5):-1
  if(a<half-pad)return true
  if(y>NECK-pad)return false
  const [cx,r,cz]=round(y)
  return Math.hypot(a-cx,z-cz)<r-pad||a<cx&&z<beam(y)-pad
 }
 // Room for the following camera, including over low furniture.
 function open(x,y,z,pad=.14){
  return hollow(x,y,z,pad)&&!solids.some(o=>z<o.z+pad&&Math.abs(x-o.x)<o.w/2+pad&&Math.abs(y-o.y)<o.d/2+pad)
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
 // [colour, roughness, metal, glow, pattern]. The paint of the hull outside:
 // white shell, slate and midnight frames, and its orange bands.
 const paint={
  wall:[0xe1e4e8,.45,0,0,1],base:[0x4f5866,.5,.1,0,1],shell:[0xe1e4e8,.42,0,0,0],shade:[0x7f8a99,.55,.1,0,0],frame:[0x26303d,.4,.5,0,0],trim:[0xaeb7c2,.28,.9,0,0],
  orange:[0xf4581f,.42,0,0,0],deck:[0x4a525e,.38,.15,0,2],runner:[0x20262e,.8,0,0,3],seal:[0x101418,.7,0,0,0],metal:[0x59626f,.34,.75,0,0],
  slats:[0x59626f,.4,.5,0,8],wood:[0x8d6a4d,.45,0,0,4],leather:[0xc9511f,.5,0,0,5],cloth:[0xdfe2e4,.95,0,0,5],slate:[0x39434f,.8,0,0,5],
  blanket:[0x2f5a74,.95,0,0,5],dark:[0x2c343f,.5,.2,0,0],soil:[0x2b1d15,1,0,0,0],leaf:[0x4f8f45,.6,0,0,6],leaf2:[0x7fb35a,.6,0,0,6],
  flower:[0xe98a6d,.7,0,0,6],
  // The hull itself, seen through the glass.
  hull:[0xe6e8ec,.45,0,0,9],hullDark:[0x39434f,.5,.3,0,9],hullOrange:[0xf4581f,.45,0,0,9],
  warm:[0xfff2e2,1,0,1,0],soft:[0xffd0a4,1,0,.72,0],cyan:[0x4fd6ff,1,0,.9,0],amber:[0xff8a3d,1,0,.85,0],grow:[0xffd0ea,1,0,.85,0],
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
  // Sheets of the hull. The Sun also meets a slightly larger copy outside, so
  // no light creeps in through the joints.
  const skin=[]
  function cast(...q){
   const c=[0,1,2].map(i=>q.reduce((s,p)=>s+p[i],0)/q.length),mid=[c[0]*.55,c[1],1.5],o=unit(sub(c,mid))
   const p=q.map(p=>{const d=sub(p,c),l=Math.hypot(...d)||1;return plus(plus(c,d,1+.05/l),o,.09)})
   for(let i=2;i<p.length;i++)skin.push(...p[0],...p[i-1],...p[i])
  }
  const sheet=(a,b,c,d,m,n,uv)=>{quad(a,b,c,d,m,n,uv);cast(a,b,c,d)}
  // A window in any patch, flat or curved: P(u, v, depth into the room).
  function porthole(P,w,h,r=.2,rim=.07,m='wall'){
   const p=(x,y,d=0)=>P(x/w,y/h,d),line=[],put=(x,y)=>{
    // Straight sides meet the edge of the patch. Corners are rounded.
    const cx=Math.max(r,Math.min(w-r,x)),cy=Math.max(r,Math.min(h-r,y)),l=Math.hypot(x-cx,y-cy)||1
    line.push([x,y,cx,cy,(x-cx)/l,(y-cy)/l])
   }
   const side=(n,f)=>{for(let i=0;i<n;i++)f(i/n)},n=t=>Math.max(6,Math.ceil(t/.12))
   side(n(w),t=>put(w*t,0));side(n(h),t=>put(w,h*t));side(n(w),t=>put(w*(1-t),h));side(n(h),t=>put(0,h*(1-t)))
   line.forEach((q,i)=>{
    const g=line[(i+1)%line.length],at=([,,x,y,e,f],o,d)=>p(x+e*(r-o),y+f*(r-o),d)
    const ring=(o,d)=>[at(q,o,d),at(g,o,d)],join=([a,b],[c,e],m)=>quad(a,b,e,c,m)
    const a=ring(0,0),b=ring(.02,.05),c=ring(rim,.05),d=ring(rim,-.09)
    join(a,b,'trim');join(b,c,'frame');join(c,d,'seal')
    const e=p(q[0],q[1]),f=p(g[0],g[1]);quad(e,f,a[1],a[0],m)
    const o=(q,k)=>p(q[2]+q[4]*(r-k),q[3]+q[5]*(r-k));cast(p(q[0],q[1]),p(g[0],g[1]),o(g,rim),o(q,rim))
   })
   const N=6;for(let i=0;i<N;i++)for(let j=0;j<N;j++)glass.push(...[[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]].flatMap(([a,b])=>P((i+a)/N,(j+b)/N,-.05)))
  }
  const pane=(a,b,c,d)=>glass.push(...a,...b,...c,...a,...c,...d)
  // Deck: plates each side of a dark runner, with a pane underfoot.
  {
   const cuts=[AFT,-2.9,.64,bay.y1,bay.y2,NECK,5.9,BOW],plate=(x1,x2,y1,y2,f=()=>0,g=()=>0)=>{
    const q=[[x1+f(y1),y1,0],[x1+f(y2),y2,0],[x2+g(y2),y2,0],[x2+g(y1),y1,0]];quad(...q,'deck',null,q.map(v=>[v[0],v[1]]));cast(...q.map(v=>[v[0],v[1],-.02]))
   }
   for(let i=1;i<cuts.length;i++){
    const a=cuts[i-1],b=cuts[i],e=k=>y=>k*(i>5?fore(y):edge(y))
    if(a>=bay.y1&&b<=bay.y2)for(const k of [-1,1])plate(k*bay.x,0,a,b,undefined,e(k))
    else plate(0,0,a,b,e(-1),e(1))
   }
   porthole((u,v,d=0)=>[(u*2-1)*bay.x,bay.y1+(bay.y2-bay.y1)*v,d],2*bay.x,bay.y2-bay.y1,.2,.05,'deck')
   tube([0,bay.y1,-.05],[0,bay.y2,-.05],.018,'trim',6);tube([-bay.x,2.05,-.05],[bay.x,2.05,-.05],.018,'trim',6)
   for(const [a,b] of [[AFT,bay.y1-.1],[bay.y2+.1,NECK]]){
    quad([-.62,a,.004],[.62,a,.004],[.62,b,.004],[-.62,b,.004],'runner',null,[[-.62,a],[.62,a],[.62,b],[-.62,b]])
    for(const k of [-1,1]){quad([k*.62,a,.008],[k*.68,a,.008],[k*.68,b,.008],[k*.62,b,.008],'orange');quad([k*.705,a,.008],[k*.72,a,.008],[k*.72,b,.008],[k*.705,b,.008],'cyan')}
   }
   // The same orange bands run across each barrel.
   for(const k of [-1,1])for(const y of [-1.13])quad([k*2.1,y-.12,.006],[k*5.3,y-.12,.006],[k*5.3,y+.12,.006],[k*2.1,y+.12,.006],'orange')
  }
  // Barrels. t runs up the outer wall, over the top and down to the beam.
  const LOW=-.662,OUT=.8,END=Math.PI-Math.asin(.64)
  const skinAt=(k,y,t,d=0)=>{const [x,r,z]=round(y);return [k*(x+(r-d)*Math.cos(t)),y,Math.max(0,z+(r-d)*Math.sin(t))]}
  const inward=(k,t)=>[-k*Math.cos(t),0,-Math.sin(t)]
  const bays=[[AFT,-4.65],[-4.65,-2.9],[-2.9,-1.13],[-1.13,.64],[.64,NECK]]
  for(const k of [-1,1])for(const [i,[a,b]] of bays.entries()){
   const window=i>1,strip=(t0,t1,m,n)=>{
    for(let j=0;j<n;j++){const s=t0+(t1-t0)*j/n,e=t0+(t1-t0)*(j+1)/n;sheet(skinAt(k,a,s),skinAt(k,b,s),skinAt(k,b,e),skinAt(k,a,e),m,[inward(k,s),inward(k,s),inward(k,e),inward(k,e)],[[a,s*1.87],[b,s*1.87],[b,e*1.87],[a,e*1.87]])}
   }
   strip(LOW,-.3,'slats',3)
   if(i===4){const p=y=>skinAt(k,y,LOW),q=y=>[p(y)[0],y,0];sheet(q(a),q(b),p(b),p(a),'base')}
   if(window){
    const g=.17,w=b-a-2*g,P=(u,v,d=0)=>skinAt(k,a+g+w*u,-.3+(OUT+.3)*v,d)
    porthole(P,i===4?w*1.08:w,2.05,i===4?.34:.3,.08)
    for(const [c,d] of [[a,a+g],[b-g,b]])for(let j=0;j<8;j++){const s=-.3+(OUT+.3)*j/8,e=s+(OUT+.3)/8;sheet(skinAt(k,c,s),skinAt(k,d,s),skinAt(k,d,e),skinAt(k,c,e),'wall',[inward(k,s),inward(k,s),inward(k,e),inward(k,e)])}
   }else strip(-.3,OUT,'wall',7)
   strip(OUT,1.4,'wall',4);strip(1.4,1.74,'shade',2);strip(1.74,END,'wall',5)
   // The lamp sits at the crown, between two rails.
   const L=(y,t)=>skinAt(k,y,t,.03);quad(L(a+.12,1.47),L(b-.12,1.47),L(b-.12,1.67),L(a+.12,1.67),'warm')
   for(const t of [1.44,1.7])tube(L(a,t),L(b,t),.022,'trim',6)
   // A thin line of light over the kick, and a rail to lean on.
   for(const [t,m,r] of [[-.33,'cyan',.012]])tube(skinAt(k,a+.1,t,.012),skinAt(k,b-.1,t,.012),r,m,6)
   if(window)tube(skinAt(k,a+.3,-.24,.13),skinAt(k,b-.3,-.24,.13),.018,'orange',8)
  }
  // Rings round the barrels. The broad ones carry the orange of the hull.
  function hoop(y,w,deep,m,edge='frame'){
   const [,r]=round(y)
   for(const k of [-1,1])for(let j=0,n=22;j<n;j++){
    const s=LOW+(END-LOW)*j/n,e=LOW+(END-LOW)*(j+1)/n,A=(t,q,d)=>{const p=skinAt(k,y,t,d*Math.min(1,(END-t)*5));p[1]=y+q;return p},n1=inward(k,s),n2=inward(k,e)
    quad(A(s,-w/2,deep),A(s,w/2,deep),A(e,w/2,deep),A(e,-w/2,deep),m,[n1,n1,n2,n2])
    for(const q of [-1,1])quad(A(s,q*w/2,0),A(s,q*w/2,deep),A(e,q*w/2,deep),A(e,q*w/2,0),edge)
   }
  }
  hoop(AFT+.06,.12,.1,'frame');hoop(-4.65,.16,.09,'frame');hoop(-2.9,.24,.12,'frame');hoop(-1.13,.26,.07,'orange','metal');hoop(.64,.24,.12,'frame');hoop(NECK-.06,.12,.08,'frame')
  for(const y of [-2.9,.64])for(const q of [-.08,.08])hoop(y+q,.02,.126,'trim')
  // The nose of each barrel, a dark intake with vanes.
  for(const k of [-1,1]){
   const [x,r,z]=round(NECK),y=NECK-.02,n=40,at=(t,q,o=0)=>[k*(x+q*Math.cos(t)),y-o,Math.max(0,z+q*Math.sin(t))]
   for(let i=0;i<n;i++){
    const a=i/n*2*Math.PI,b=(i+1)/n*2*Math.PI
    sheet(at(a,.66),at(b,.66),at(b,r),at(a,r),'wall');quad(at(a,.6,.05),at(b,.6,.05),at(b,.66),at(a,.66),'orange');quad(at(a,.6,.05),at(b,.6,.05),at(b,.56),at(a,.56),'seal')
    sheet(at(a,.16),at(b,.16),at(b,.56),at(a,.56),'seal')
    if(i%2)quad(at(a,.17,.09),at(b,.17,.03),at(b,.55,.03),at(a,.55,.07),'metal')
    tri(at(a,.17,.09),at(b,.17,.09),[k*x,y-.2,z],'trim')
   }
   // Close the wall round it, out to the middle of the ship.
   sheet([k*1.5,y+.01,0],[k*x,y+.01,0],[k*x,y+.01,beam(NECK)],[k*1.62,y+.01,beam(NECK)],'wall');sheet([k*x,y+.01,0],[k*3.09,y+.01,0],[k*3.09,y+.01,.6],[k*x,y+.01,.6],'wall')
  }
  // The middle of the ship: beams over the barrels, then the canopy.
  const post=(table,y,i,k,d=0)=>[k*(span(table,y,i)-d),y,span(table,y,i+1)-d*.3]
  for(const k of [-1,1])for(let j=1;j<canopy.length;j++){
   const a=canopy[j-1][0],b=canopy[j][0],soffit=y=>[k*(round(y)[0]-round(y)[1]*.7684),y,beam(y)],lip=y=>[k*1.72,y,beam(y)],sill=y=>post(canopy,y,1,k)
   for(let q=0;q<2;q++){
    // The barrel bends at one station inside this span.
    const cut=a<.64&&b>.64?.64:(a+b)/2,[c,d]=q?[cut,b]:[a,cut]
    sheet(soffit(c),soffit(d),lip(d),lip(c),'base');sheet(lip(c),lip(d),sill(d),sill(c),'frame')
    const s=(y,z)=>[k*1.715,y,beam(y)+z];if(span(canopy,(c+d)/2,2)-beam((c+d)/2)>.12)quad(s(c,.03),s(d,.03),s(d,.1),s(c,.1),'orange')
    const l=y=>[k*(1.78+.1*(soffit(y)[0]*k-1.72)),y,beam(y)-.012],m=y=>plus(l(y),[k*.05,0,0]);quad(l(c),l(d),m(d),m(c),'warm')
   }
  }
  // Leaning pillars carry the beams, orange like the braces on the hull.
  for(const y of [-2.9,.64])for(const k of [-1,1]){
   const h=beam(y),q=(x,b,z)=>[k*x,y+b,z]
   for(const [x,w,d,m] of [[2.02,.3,.3,'frame'],[2.02,.18,.32,'orange']]){
    const lo=[x-w/2,x+w/2],hi=[x-.1-w/2,x-.1+w/2]
    for(const b of [-d/2,d/2])quad(q(lo[0],b,0),q(lo[1],b,0),q(hi[1],b,h),q(hi[0],b,h),m)
    for(const i of [0,1])quad(q(lo[i],-d/2,0),q(lo[i],d/2,0),q(hi[i],d/2,h),q(hi[i],-d/2,h),m)
   }
   box(k*2.02,y,.06,.46,.42,.12,'metal',.03);box(k*1.93,y,h-.05,.5,.42,.1,'metal',.03)
   for(const b of [-1,1])box(k*2.02,y+b*.168,1.3,.03,.012,.5,'cyan',.003)
  }
  // Glass from the sill to the ridge, or white shell behind the ship's back.
  const roof=(table,j,solid)=>{
   const a=table[j-1],b=table[j],P=(row,i,k)=>[k*row[i],row[0],row[i+1]]
   for(const k of [-1,1])for(const i of [1,3]){
    const q=[P(a,i,k),P(b,i,k),P(b,i+2,k),P(a,i+2,k)];solid?sheet(...q,'wall'):pane(...q)
   }
   const q=[P(a,5,-1),P(b,5,-1),P(b,5,1),P(a,5,1)];solid?sheet(...q,'shade'):pane(...q)
   for(const k of [-1,1])for(const i of [1,3,5])tube(P(a,i,k),P(b,i,k),i===1?.05:.034,'frame',8)
  }
  const arch=(row,r,m='frame')=>{
   const p=[...[1,3,5].map(i=>[-row[i],row[0],row[i+1]]),...[5,3,1].map(i=>[row[i],row[0],row[i+1]])]
   for(let i=1;i<p.length;i++)tube(p[i-1],p[i],r,m,8)
  }
  for(let j=1;j<canopy.length;j++)roof(canopy,j,j===1)
  for(let j=1;j<bubble.length;j++)roof(bubble,j)
  for(const row of canopy.slice(1,-1))arch(row,row[0]===-2.9?.09:.055)
  arch([canopy[1][0]+.12,...canopy[1].slice(1)],.03,'orange')
  arch(bubble[1],.045);arch(bubble[2],.05);arch(canopy.at(-1),.07);arch([NECK-.09,...canopy.at(-1).slice(1)],.026,'orange')
  // The spine: a lit keel under the white roof.
  box(0,-4.65,3.5,.5,3.4,.06,'frame',.02);box(0,-4.65,3.462,.16,3.2,.03,'warm',.01)
  // Where the side glass drops at the neck.
  for(const k of [-1,1]){
   const a=canopy.at(-1),b=bubble[0];tri([k*a[1],NECK,a[2]],[k*b[1],NECK,b[2]],[k*a[3],NECK,a[4]],'frame');tube([k*b[1],NECK,0],[k*b[1],NECK,a[2]],.075,'frame',8)
   // Chin windows below the sill, then the nose bulkhead.
   for(let j=1;j<bubble.length;j++){
    const y1=bubble[j-1][0],y2=bubble[j][0],P=(u,v,d=0)=>{const y=y1+(y2-y1)*u,w=fore(y)+(span(bubble,y,1)-fore(y))*v;return [k*(w-d),y,span(bubble,y,2)*v]}
    porthole(P,1.2,1.04,.14,.05,'base')
   }
  }
  {
   const [,x,z,x2,z2,x3,z3]=bubble.at(-1),y=BOW,g=edge(BOW)
   sheet([-g,y,0],[g,y,0],[x,y,z],[-x,y,z],'base');pane([-x,y,z],[x,y,z],[x2,y,z2],[-x2,y,z2]);pane([-x2,y,z2],[x2,y,z2],[x3,y,z3],[-x3,y,z3]);tube([-x,y,z],[x,y,z],.04,'frame',8)
  }
  // The rest of the hull, outside: the long nose, the wings and the fins.
  {
   const cone=[[BOW+.02,.7,.92,-.6],[8.6,.55,.82,-.42],[10.4,.36,.68,-.2],[12.2,.16,.52,.06],[13,.05,.42,.2]]
   for(let i=1;i<cone.length;i++){
    const f=([y,w,t,b])=>[[-w,y,t-w*.34],[-w*.5,y,t],[w*.5,y,t],[w,y,t-w*.34],[w*.6,y,b],[-w*.6,y,b]],a=f(cone[i-1]),b=f(cone[i])
    for(let j=0;j<6;j++)quad(a[j],a[(j+1)%6],b[(j+1)%6],b[j],i>2||j>2?'hullDark':'hull')
   }
   quad([-.2,7.5,.905],[.2,7.5,.905],[.16,8.3,.86],[-.16,8.3,.86],'hullOrange')
   for(const k of [-1,1]){
    const wing=(x1,x2,m,o=0,s=[0,1])=>{
     const f=(x,t)=>{const u=(x-5.3)/10.5,lead=-2.7-5.2*u,trail=-6.1-2.5*u;return [k*x,lead+(trail-lead)*t,.72+.0*u+o]}
     quad(f(x1,s[0]),f(x2,s[0]),f(x2,s[1]),f(x1,s[1]),m)
    }
    wing(5.3,15.8,'hull');wing(5.3,15.8,'hullDark',.012,[0,.07]);wing(5.3,15.8,'hullDark',.012,[.9,1]);wing(8.3,9.1,'hullOrange',.014,[.07,.9]);wing(14.2,15.5,'hullOrange',.014,[.12,.85])
    quad([k*5.3,-2.7,.72],[k*15.8,-7.9,.72],[k*15.8,-7.9,.5],[k*5.3,-2.7,.4],'hullDark');box(k*15.9,-8.1,.66,.3,2.4,.34,'hullDark',.08)
    const fin=(a,b)=>[k*(3.2+2.1*b),-3.9-2.6*a-1.1*b,3.05+3.6*b]
    quad(fin(0,0),fin(1,0),fin(.95,1),fin(.5,1),'hull');quad(fin(.4,.8),fin(.96,.8),fin(.95,1.01),fin(.5,1.01),'hullOrange')
   }
  }
  // Aft: the airlock in the middle and an engine sphere behind each barrel.
  {
   const Y=AFT,[,x1,z1,x2,z2,x3,z3]=canopy[0]
   sheet([-x1,Y,0],[x1,Y,0],[x1,Y,z1],[-x1,Y,z1],'wall');sheet([-x1,Y,z1],[x1,Y,z1],[x2,Y,z2],[-x2,Y,z2],'wall');sheet([-x2,Y,z2],[x2,Y,z2],[x3,Y,z3],[-x3,Y,z3],'wall')
   box(0,Y+.06,1.24,2.1,.14,2.48,'frame',.05)
   for(const k of [-1,1]){
    box(k*.47,Y+.12,1.17,.9,.09,2.26,'shell',.03)
    box(k*.47,Y+.165,1.62,.56,.03,.62,'frame',.04);box(k*.47,Y+.178,1.62,.44,.02,.5,'seal',.03)
    box(k*.47,Y+.17,.62,.6,.02,.5,'shade',.02);box(k*.1,Y+.18,1.05,.035,.05,.34,'orange',.012)
    box(k*.98,Y+.135,1.25,.03,.02,2.1,'cyan',.004)
    box(k*1.4,Y+.16,1.1,.44,.3,2,'base',.035);box(k*1.4,Y+.32,1.1,.36,.03,1.86,'shell',.02);box(k*1.4,Y+.34,1.62,.24,.012,.03,'orange',.002)
    // The bulkhead is a ring. Its sphere turns the thrust outside.
    const [x,r,z]=round(AFT),n=56,at=(t,q,y=Y)=>[k*x+q*Math.cos(t),y,Math.max(0,z+q*Math.sin(t))]
    for(let i=0;i<n;i++){
     const a=i/n*2*Math.PI,b=(i+1)/n*2*Math.PI,s=t=>[-Math.cos(t),0,-Math.sin(t)]
     sheet(at(a,1.3),at(b,1.3),at(b,r+.02),at(a,r+.02),'wall')
     quad(at(a,1.16,Y+.1),at(b,1.16,Y+.1),at(b,1.3,Y+.02),at(a,1.3,Y+.02),'orange')
     quad(at(a,1.16,Y+.1),at(b,1.16,Y+.1),at(b,1.12,Y-.5),at(a,1.12,Y-.5),'frame',[s(a),s(b),s(b),s(a)])
     quad(at(a,1.1,Y-.2),at(b,1.1,Y-.2),at(b,1.06,Y-.24),at(a,1.06,Y-.24),'cyan')
     sheet(at(a,0,Y-.8),at(b,0,Y-.8),at(b,1.14,Y-.5),at(a,1.14,Y-.5),'seal')
    }
    // The corner between the ring and the middle of the ship.
    sheet([k*1.7,Y-.01,0],[k*2.55,Y-.01,0],[k*2.55,Y-.01,beam(Y)],[k*1.7,Y-.01,beam(Y)],'wall')
    const R=.94,ball=(a,b)=>{const c=Math.cos(b);return [Math.cos(a)*c,-Math.sin(b)*-1,Math.sin(a)*c]},P=(a,b,o=0)=>{const v=ball(a,b);return [k*x+v[0]*(R+o),Y-.42+v[1]*(R+o),z+v[2]*(R+o)]}
    for(let i=0;i<40;i++)for(let j=0;j<12;j++){
     const a=i/40*2*Math.PI,b=(i+1)/40*2*Math.PI,c=j/12*Math.PI/2,d=(j+1)/12*Math.PI/2
     quad(P(a,c),P(b,c),P(b,d),P(a,d),'metal',[ball(a,c),ball(b,c),ball(b,d),ball(a,d)])
     // A lit seam round the pole, and four bolts of the gimbal.
     if(j===8)quad(P(a,c+.03,.004),P(b,c+.03,.004),P(b,c+.075,.004),P(a,c+.075,.004),'cyan')
     if(j===4)quad(P(a,c,.006),P(b,c,.006),P(b,c+.07,.006),P(a,c+.07,.006),'orange')
    }
    tube([k*x,Y+.5,z],[k*x,Y+.6,z],.2,'frame',28);tube([k*x,Y+.6,z],[k*x,Y+.62,z],.12,'cyan',24)
    for(let i=0;i<4;i++){const a=i*Math.PI/2+.785,q=(r,y)=>[k*x+r*Math.cos(a),y,z+r*Math.sin(a)];tube(q(.3,Y+.44),q(1.2,Y+.08),.05,'trim',8)}
    // A guard rail keeps visitors off it.
    for(const h of [.5,1])tube([k*(x-1.2),Y+.68,h],[k*(x+1.2),Y+.68,h],.022,'orange',8)
    for(const q of [-1.2,0,1.2])tube([k*(x+q),Y+.68,0],[k*(x+q),Y+.68,1],.022,'frame',8)
   }
  }
  // Helm: two seats behind one wide console that leaves the glass open.
  for(const k of [-1,1]){
   const x=k*.8,y=4
   tube([x,y,0],[x,y,.05],.3,'trim',24);tube([x,y,.05],[x,y,.36],.075,'trim',14)
   box(x,y,.38,.6,.62,.06,'frame',.02)
   cushion(x,y+.02,.48,.6,.64,.19,'slate');cushion(x,y-.31,.93,.56,.17,.84,'slate',0,.17);box(x,y-.4,.93,.5,.06,.8,'shell',.03,0,.17);box(x,y-.442,.98,.12,.02,.74,'orange',.005,0,.17)
   cushion(x,y-.41,1.4,.36,.14,.22,'leather',0,.17)
   for(const q of [-1,1]){cushion(x+q*.22,y-.25,.9,.1,.1,.72,'leather',0,.17,3);box(x+q*.35,y+.02,.66,.08,.46,.05,'frame',.02);box(x+q*.35,y-.13,.52,.05,.08,.26,'trim',.01);tube([x+q*.35,y+.2,.68],[x+q*.35,y+.21,.8],.018,'orange',8)}
   const c=k*.66,g=5.14
   box(c,g+.16,.36,1.24,.4,.72,'shell',.05);box(c,g-.045,.4,1.1,.02,.06,'orange',.004);box(c,g-.02,.05,1.1,.5,.1,'dark',.02)
   box(c,g,.76,1.31,.66,.07,'dark',.025);box(c,g-.325,.76,1.28,.012,.02,'cyan',.002)
   // Raked screens. Their pictures are painted below in paintScreens.
   for(let i=0;i<2;i++){
    const sx=c+(i-.5)*.64,tip=.5,pt=(u,v,d=0)=>{const p=v*Math.cos(tip),z=v*Math.sin(tip);return [sx+u,g+.13+p-d*Math.sin(tip),.89+z+d*Math.cos(tip)]}
    box(sx,g+.13,.885,.62,.36,.03,'frame',.012,0,tip)
    const tile=(k<0?0:2)+i,u0=(tile&1)/2,v0=(tile>>1)/2
    quad(pt(-.29,-.15,.02),pt(.29,-.15,.02),pt(.29,.15,.02),pt(-.29,.15,.02),'screen',null,[[u0,v0+.5],[u0+.5,v0+.5],[u0+.5,v0],[u0,v0]])
   }
   for(let i=0;i<7;i++)box(c-.47+i*.155,g-.22,.802,.09,.05,.02,i%4===1?'orange':i%3?'trim':'cyan',.005)
  }
  // Chart table: a live model of the world below floats above it.
  {
   const [x,y]=[0,-.55]
   tube([x,y,0],[x,y,.06],.46,'trim',36,.42);tube([x,y,.06],[x,y,.7],.2,'shell',28,.3);tube([x,y,.7],[x,y,.8],.3,'dark',36,.5);tube([x,y,.8],[x,y,.85],.51,'metal',44);tube([x,y,.74],[x,y,.765],.44,'orange',44,.46)
   tube([x,y,.851],[x,y,.862],.4,'frame',40);tube([x,y,.863],[x,y,.868],.36,'seal',40)
   for(let i=0;i<40;i++){const a=i/40*2*Math.PI,b=(i+1)/40*2*Math.PI,q=(t,o)=>[x+o*Math.cos(t),y+o*Math.sin(t),.87];quad(q(a,.37),q(b,.37),q(b,.385),q(a,.385),'cyan')}
  }
  // Window lounge in the port barrel.
  {
   const x=-4.98,y0=-1.12
   box(x,y0,.17,.8,3.26,.26,'shell',.03);box(x+.36,y0,.05,.04,3.1,.03,'cyan',.004);box(x+.405,y0,.17,.012,3.1,.05,'orange',.003)
   for(let i=0;i<4;i++){const y=y0+(i-1.5)*.81;cushion(x+.02,y,.39,.8,.8,.24,'slate');cushion(x-.31,y,.7,.17,.78,.44,'slate')}
   cushion(x-.12,y0-1.42,.72,.17,.44,.4,'leather',.25);cushion(x-.1,y0-1.02,.68,.15,.38,.34,'cloth',-.12);cushion(x-.12,y0+1.4,.72,.17,.44,.4,'cloth',-.22)
  }
  // Bunk, aft in the port barrel.
  {
   const x=-4.68,y=-4.02,w=1.34,d=2.06
   box(x,y,.24,w,d,.48,'shell',.03)
   for(const q of [-.5,.5]){box(x+w/2+.005,y+q,.24,.02,.9,.3,'base',.01);box(x+w/2+.02,y+q,.3,.025,.3,.025,'orange',.008)}
   cushion(x+.02,y,.57,w-.08,d-.1,.24,'cloth');cushion(x+.03,y+.24,.65,w-.05,1.4,.2,'blanket');cushion(x-.02,y-.72,.76,.82,.42,.2,'cloth',.06)
   box(x,y-d/2,.6,w,.06,1.0,'base',.02);box(x,y-d/2+.035,1.02,w-.2,.012,.03,'soft',.004)
   box(x-.42,y+.1,1.62,.12,1.7,.05,'shell',.015);box(x-.42,y+.1,1.588,.05,1.6,.012,'soft',.003)
   for(let i=0;i<7;i++)box(x-.4,y-.45+i*.06,1.72,.09,.045,.13+.03*(i*5%3),['orange','blanket','cloth','base'][i%4],.004)
  }
  // Galley, aft in the starboard barrel.
  {
   const x=5.02,y=-4.02,d=2.06
   box(x,y,.44,.84,d,.88,'base',.02);box(x-.03,y,.9,.92,d+.02,.05,'metal',.015)
   for(let i=0;i<3;i++){box(x-.43,y-.68+i*.68,.46,.02,.62,.74,'shell',.012);box(x-.45,y-.68+i*.68,.74,.02,.24,.02,'orange',.006)}
   box(x+.12,y,2.02,.42,d,.5,'shell',.04);box(x-.06,y,1.765,.05,d-.12,.02,'warm',.004);for(let i=0;i<3;i++)box(x-.1,y-.4+i*.68,1.86,.02,.03,.12,'orange',.005)
   box(x+.12,y+.6,1.13,.34,.34,.42,'dark',.03);box(x-.05,y+.6,1.27,.012,.2,.05,'cyan',.003);tube([x-.05,y+.6,.93],[x-.05,y+.6,1.02],.045,'mug',14)
   for(let i=0;i<3;i++)tube([x+.18,y+.15-i*.15,.93],[x+.18,y+.15-i*.15,1.03],.045,'mug',14,.05)
   tube([x-.02,y-.62,.925],[x-.02,y-.62,.935],.2,'trim',26);tube([x+.2,y-.62,.92],[x+.2,y-.62,1.22],.014,'trim',8);tube([x+.2,y-.62,1.22],[x+.02,y-.62,1.2],.012,'trim',8)
  }
  // Planter below the starboard window. Placement repeats every launch.
  {
   const x=5.12,y=-2;let seed=7
   const rand=()=>{seed=(seed*16807)%2147483647;return seed/2147483647}
   box(x,y,.28,.5,1.56,.5,'shell',.04);box(x,y,.52,.42,1.46,.04,'soil',.005);box(x-.255,y,.12,.012,1.4,.02,'grow',.002)
   function leaf(p,dir,len,wide,m){
    const side=unit(cross(dir,[0,0,1])),up=cross(side,dir),n=4;let last
    for(let i=0;i<=n;i++){
     const t=i/n,q=plus(plus(p,dir,len*t),[0,0,1],-len*.42*t*t),w=wide*Math.sin(Math.PI*(.08+.92*t))*(1-.25*t)
     const row=[plus(q,side,w),plus(q,up,-w*.22),plus(q,side,-w)]
     if(last)for(let j=0;j<2;j++)quad(last[j],last[j+1],row[j+1],row[j],m,[up,up,up,up],[[j/2,t],[j/2+.5,t],[j/2+.5,t],[j/2,t]])
     last=row
    }
   }
   for(let i=0;i<11;i++){
    const p=[x-.12+.24*rand(),y-.68+i*.136,.53],tall=.16+.22*rand(),m=rand()<.5?'leaf':'leaf2',top=plus(p,[0,0,tall])
    tube(p,top,.008,'leaf',5,.005,false)
    const n=7+Math.floor(rand()*5)
    for(let j=0;j<n;j++){const a=j*2.4+rand(),e=.25+.75*rand();leaf(plus(p,[0,0,tall*(.35+.65*j/n)]),unit([Math.cos(a)*.7,Math.sin(a),e]),.14+.13*rand(),.03+.025*rand(),m)}
    if(rand()<.34)for(let j=0;j<6;j++)leaf(top,unit([Math.cos(j*1.05),Math.sin(j*1.05),.7]),.055,.022,'flower')
   }
  }
  // Small table by the starboard glass.
  {
   const [x,y]=[4.75,-.2]
   tube([x,y,0],[x,y,.03],.24,'trim',26);tube([x,y,.03],[x,y,.7],.035,'trim',12);tube([x,y,.7],[x,y,.74],.38,'wood',36)
   tube([x-.1,y+.12,.74],[x-.1,y+.12,.83],.04,'mug',14,.045);box(x+.1,y-.08,.755,.22,.3,.022,'blanket',.006,.3);box(x+.09,y-.07,.775,.2,.28,.018,'cloth',.005,.45)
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
 uniform vec3 eye,sun,sunTone,planet,planetTone;uniform vec4 blobs[16];uniform float lamps;uniform mat4 sunView;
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
  }else if(kind==8){
   float g=seam(T.y*11.,.16);base*=1.-.62*g;rough+=.2*g;
  }
  // The hull outside has only the Sun and the world for light.
  bool outside=kind==9;
  if(outside){vec2 q=P.xy;base*=1.-.35*max(seam(q.x/1.1,.006),seam(q.y/.9,.007));}
  // Corners and the ground under furniture.
  float ao=1.-.2*exp(-max(P.y+6.4,0.)*2.5);
  if(n.z<.6)ao*=1.-.42*exp(-P.z*4.5);
  if(P.z<.03)for(int i=0;i<16;i++){vec4 b=blobs[i];vec2 q=abs(P.xy-b.xy)-b.zw;float d=length(max(q,0.));ao*=1.-.62*exp(-d*7.);}
  ao=outside?1.:max(ao,.12);float in_=outside?0.:lamps;
  vec3 c=base*(1.-metal*.5)*ao*in_*mix(vec3(.056,.056,.058),vec3(.075,.079,.088),n.z*.5+.5);
  if(!outside){
   // Each barrel has a tube along its crown. The beams light the middle.
   vec3 warm=vec3(1.,.9,.78)*lamps*ao;float s=P.x<0.?-1.:1.;
   c+=strip(n,vec3(s*3.9,-6.2,2.9),vec3(s*3.9,.6,2.9),warm*1.9*smoothstep(1.2,2.6,abs(P.x)));
   c+=strip(n,vec3(-1.95,-6.2,2.3),vec3(-1.95,2.6,2.3),warm*.95)+strip(n,vec3(1.95,-6.2,2.3),vec3(1.95,2.6,2.3),warm*.95);
   c+=spot(n,vec3(0.,-4.6,3.3),vec3(1.,.92,.8)*1.5*lamps*ao);
   c+=spot(n,vec3(0.,4.8,1.3),vec3(.2,.62,.75)*.7*ao)+spot(n,vec3(0.,-.55,1.3),vec3(.16,.72,.9)*.75*ao);
   c+=spot(n,vec3(s*3.9,-5.3,1.2),vec3(.12,.5,.8)*1.1*ao);
   c+=s<0.?spot(n,vec3(-4.9,-4.,1.5),vec3(1.,.66,.4)*1.1*lamps*ao):spot(n,vec3(4.7,-4.,1.7),vec3(1.,.8,.56)*1.3*lamps*ao)+spot(n,vec3(4.9,-2.,1.2),vec3(1.,.72,.9)*.42*ao);
  }
  // Light from the planet arrives through the glazing, strongest beside it.
  float side=outside?1.6:exp(-max(5.6-abs(P.x),0.)*.5)+.8*exp(-max(6.4-P.y,0.)*.42)+.25;
  c+=base*planetTone*ao*side*(.32+.68*max(dot(n,normalize(planet+vec3(sign(P.x)*.6,.5,0.))),0.));
  if(sunTone.r+sunTone.b>.003&&dot(n,sun)>0.){
   vec3 q=(sunView*vec4(P+n*.03,1.)).xyz*.5+.5;float lit=0.;
   if(outside)lit=4.;else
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
  float a=0.;for(int i=0;i<2;i++){float x=i==0?-3.9:3.9;vec2 d=vec2(x-P.x,2.9-P.z),q=r.xz;float l=length(q)+1e-4,k=dot(d,q);if(k>0.)a+=smoothstep(.11,.02,abs(d.x*q.y-d.y*q.x)/l);}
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
  vec3 c=tint*(.1+.55*soil+.16*g+.8*rim)*scan*(face>0.?1.:.22);c+=vec3(1.,.62,.22)*mark*(face>0.?1.5:.3);color=vec4(c*smoothstep(.8,2.5,length(eye-P)),0.);}`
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
   c.fillStyle=info.status==='HOVER'?amber:cyan;c.font='28px "DM Mono",monospace';c.fillText(info.trip?'TO '+info.trip.name.toUpperCase().slice(0,20):info.status,28,178)
   if(info.trip){const m=Math.max(1,Math.round(info.trip.time/60));c.fillStyle=amber;c.fillText(m+' MIN TO GO',28,214)}
   else for(let i=0;i<24;i++){c.fillStyle=i/24<Math.min(1,info.burn)?amber:'#0e3341';c.fillRect(28+i*19,200,13,18)}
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
  const r=n(c(sun,pick)),u=c(r,sun),mid=[0,.3,1.7],size=1/9,row=(v,k)=>[v[0]*k,v[1]*k,v[2]*k,-dot3(v,mid)*k]
  const a=row(r,size),b=row(u,size),d=row(sun.map(v=>-v),1/10)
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
 return {ready,draw,clear,open,reach,sees,solids,model,edge,bounds:{aft:AFT,bow:BOW,top:TOP}}
})()
