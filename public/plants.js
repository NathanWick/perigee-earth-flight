'use strict'
// Crops, garden plants, reeds and the plants of the sea floor on the graphics
// card. Every kind is grown once from leaves, stems, fruit and flowers with
// real outlines, so a plant stays sharp right up to the eye. The engine says
// where plants stand, how far they have grown and how they fare
// (source/greens.h). Growth is worked out from that one number in the shader:
// leaves open one by one, buds become flowers and fruit swells and ripens.
globalThis.plants=(()=>{
 const TAU=Math.PI*2,GOLD=2.399963
 const M={leaf:0,strap:1,stem:2,fruit:3,petal:4,grain:5,lobed:6,feather:7,crisp:8,disc:9,polyp:10,cob:11,rind:12,berry:13,maze:14}
 const shapes={
  lance:t=>1.9*Math.pow(t,.55)*Math.pow(1-t,.75),ovate:t=>2.1*Math.pow(t,.5)*Math.pow(1-t,.62)*(1.15-.5*t),
  strap:t=>Math.min(1,.55+2.4*t)*Math.pow(1-t,.5)*(1.1-.1*t),heart:t=>Math.min(1,Math.sqrt(t*7+.02))*Math.pow(1-t,.6)*1.12,
  round:t=>Math.sqrt(Math.max(0,1-(2*t-1)**2)),petal:t=>Math.min(1,.28+1.5*t)*Math.pow(1-t*t*t,.6),needle:t=>1-.8*t}
 const tint=c=>[c>>16&255,c>>8&255,c&255]
 const sub=(a,b)=>a.map((v,i)=>v-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
 const unit=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l)},plus=(a,b,k=1)=>a.map((v,i)=>v+b[i]*k)
 const dice=n=>()=>{n=n+0x6d2b79f5|0;let t=Math.imul(n^n>>>15,1|n);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
 const keeps=[1,.62,.3] // which parts each level still has

 // Collects the parts of one plant at one level of detail.
 function builder(level){
  const verts=[],bytes=[],faces=[]
  const add=(anchor,spine,offset,normal,u,v,o)=>{
   verts.push(...anchor,...spine,...offset,...normal,u,v)
   bytes.push(...o.rgb,Math.round(255*(o.flex??.5)),o.mat,Math.round(255*(o.birth||0)),Math.round(255*(o.death??1)),Math.round(255*(o.order||0)))
   return verts.length/14-1
  }
  const strip=(rows,wide)=>{for(let i=0;i+1<rows.length;i++)for(let j=0;j<wide-1;j++){const a=rows[i]+j,b=rows[i+1]+j;faces.push(a,a+1,b,a+1,b+1,b)}}
  const skip=o=>(o.order||0)>keeps[level]
  // A leaf starts at `at`, heads for `az` at the angle `up` and bends over.
  function leaf(o){
   if(skip(o))return
   const small=level&&o.len<.22,segs=level>1||small?2:level?Math.min(3,o.segs||4):o.segs||5,wide=level>1||small||(o.wide/o.len<.06)?2:3
   const shape=shapes[o.shape||'lance'],q={...o,mat:o.mat??M.leaf,rgb:tint(o.col)},side=[-Math.sin(o.az),Math.cos(o.az),0]
   const rows=[];let p=[0,0,0],fold=o.fold??.25
   for(let i=0;i<=segs;i++){
    const t=i/segs,el=(o.up??1)-(o.bend||0)*t,d=[Math.cos(o.az)*Math.cos(el),Math.sin(o.az)*Math.cos(el),Math.sin(el)]
    const n=unit(cross(d,side)),w=o.wide*Math.max(i===segs?.03:.06,shape(Math.min(.985,Math.max(.012,t))))
    const twist=(o.twist||0)*t,across=plus(side.map(v=>v*Math.cos(twist)),n,Math.sin(twist)),wave=(o.wave||0)*w
    rows.push(verts.length/14)
    for(let j=0;j<wide;j++){
     const u=wide===2?j*2-1:j-1,rise=Math.abs(u)*fold*w+(u?wave*Math.sin(t*(o.waves||14)+u*1.7):0)
     add(o.at,p,plus(across.map(v=>v*u*w),n,rise),unit(plus(n,across,-u*(.25+fold))),u,t,q)
    }
    p=plus(p,d,o.len/segs)
   }
   strip(rows,wide)
  }
  function tube(points,radii,o){
   if(skip(o))return
   const sides=level>1?3:level?4:o.sides||6,q={mat:M.stem,flex:.4,...o,rgb:tint(o.col)},rows=[]
   const list=level>1&&points.length>2?[0,points.length-1]:points.map((_,i)=>i)
   for(const i of list){
    const d=unit(sub(points[Math.min(points.length-1,i+1)],points[Math.max(0,i-1)])),a=unit(cross(d,Math.abs(d[2])>.9?[1,0,0]:[0,0,1])),b=cross(d,a)
    rows.push(verts.length/14)
    for(let k=0;k<=sides;k++){const g=k/sides*TAU,n=plus(a.map(v=>v*Math.cos(g)),b,Math.sin(g));add(points[0],sub(points[i],points[0]),n.map(v=>v*radii[i]),n,k/sides*2-1,i/(points.length-1),q)}
   }
   strip(rows,sides+1)
  }
  // A body of revolution. `form(t)` is its half width from the foot (0) to the
  // top (1), ribs run from pole to pole.
  function ball(o){
   if(skip(o))return
   const L=o.lat||8,W=o.lon||12,lat=level>1?(o.broad?4:3):level?(o.broad?8:Math.min(5,Math.ceil(L*.7))):L,lon=level>1?(o.broad?9:5):level?(o.broad?18:Math.min(8,Math.ceil(W*.7))):W,q={mat:M.fruit,flex:.3,...o,rgb:tint(o.col)},rows=[],[rx,ry,rz]=o.r
   const form=o.form||(t=>Math.sin(Math.PI*t)),height=o.height||(t=>-Math.cos(Math.PI*t)),tilt=o.tilt||0,ta=o.az||0
   const at=(t,g)=>{const w=form(t)*(1-(o.ribs?(o.deep||.12)*(.5-.5*Math.cos(g*o.ribs))**.6*Math.min(1,form(t)*1.6):0));let v=[w*rx*Math.cos(g),w*ry*Math.sin(g),height(t)*rz]
    if(tilt){const c=Math.cos(tilt),s=Math.sin(tilt),x=v[0]*Math.cos(ta)+v[1]*Math.sin(ta),y=-v[0]*Math.sin(ta)+v[1]*Math.cos(ta),X=x*c+v[2]*s;v=[X*Math.cos(ta)-y*Math.sin(ta),X*Math.sin(ta)+y*Math.cos(ta),v[2]*c-x*s]}return v}
   for(let i=0;i<=lat;i++){
    rows.push(verts.length/14)
    for(let k=0;k<=lon;k++){const t=i/lat,g=k/lon*TAU,e=.02,v=at(t,g),a=sub(at(t,g+e),at(t,g-e)),b=sub(at(Math.min(1,t+e),g),at(Math.max(0,t-e),g));let n=cross(a,b);n=Math.hypot(...n)>1e-9?unit(n):unit(v);if(i===0||i===lat)n=unit(plus(v,n,.01));add(o.at,[0,0,0],v,n,k/lon*2-1,t,q)}
   }
   strip(rows,lon+1)
  }
  // Petals around the middle of a flower that looks along `face`.
  function flower(o){
   const f=unit(o.face||[0,0,1]),a=unit(cross(f,Math.abs(f[2])>.95?[1,0,0]:[0,0,1])),b=cross(f,a),rgb=tint(o.col)
   if(skip(o))return
   const n=level>1?Math.min(6,o.n):o.n,q={mat:M.petal,flex:.6,...o}
   for(let k=0;k<n;k++){
    const g=k/n*TAU+(o.turn||0),d=plus(a.map(v=>v*Math.cos(g)),b,Math.sin(g)),s=plus(b.map(v=>v*Math.cos(g)),a,-Math.sin(g)),rows=[],segs=level?2:3
    q.rgb=rgb.map(v=>v*(k%2?.93:1))
    for(let i=0;i<=segs;i++){
     const t=i/segs,w=o.wide*Math.max(.05,shapes[o.shape||'petal'](Math.min(.97,t+.02)))*(level>1?o.n/n:1),cup=(o.cup||0)*t*t*o.len+(k%2?.0012:0),p=plus(d.map(v=>v*(o.inner||0)+v*o.len*t),f,cup),m=unit(plus(f,d,-(o.cup||0)*t))
     rows.push(verts.length/14)
     for(let u=-1;u<=1;u+=2)add(o.at,p,s.map(v=>v*u*w),m,u,t,q)
    }
    strip(rows,2)
   }
   if(o.eye)ball({...o,mat:o.eyeMat??M.disc,col:o.eye,at:o.at,r:[o.eyeWide||.02,o.eyeWide||.02,(o.eyeWide||.02)*.55],lat:4,lon:9})
  }
  return {level,leaf,tube,ball,flower,done(){
   const n=verts.length/14,data=new ArrayBuffer(n*64),f=new Float32Array(data),b=new Uint8Array(data)
   for(let i=0;i<n;i++){f.set(verts.slice(i*14,i*14+14),i*16);b.set(bytes.slice(i*8,i*8+8),i*64+56)}
   return {data,index:new Uint16Array(faces)}
  }}
 }

 // ------------------------------------------------------------------ kinds
 // Heights are those of the grown plant in metres. The first 24 are the seeds
 // of the garden in the order of cropList (garden.js), the next follow
 // farmland::Kind, and the last grow in water. Append only.
 const greens=[0x5f9b3a,0x4f8a35,0x73ad45]
 // A rosette or a stem with leaves all around, oldest and lowest first.
 const whorl=(b,r,n,f)=>{for(let j=0;j<n;j++)b.leaf({order:j/n,birth:.02+.42*j/n,az:j*GOLD+.4*(r()-.5),at:[0,0,0],col:greens[j%3],...f(j,j/n,r)})}
 const curve=(p,az,out,rise,sag,n=4)=>Array.from({length:n+1},(_,i)=>{const t=i/n;return [p[0]+Math.cos(az)*out*t,p[1]+Math.sin(az)*out*t,p[2]+rise*t-sag*t*t]})
 // Roots that show their shoulder above the soil, under a tuft of leaves.
 const root=(b,col,r,h,more={})=>b.ball({at:[0,0,h],r:[r,r,more.tall||r],col,birth:.42,order:.05,lat:9,lon:14,form:more.form,flex:0,...more})
 const vine=(b,r,q)=>{
  // Runners lie along the ground and carry leaves on upright stalks.
  for(let k=0;k<q.arms;k++){
   const az=k/q.arms*TAU+.5*r(),bent=(k%2?1:-1)*(.5+.5*r()),line=curve([0,0,.05],az,q.long*(.8+.3*r()),.05,.06,5).map((p,i)=>{const g=bent*i/5,c=Math.cos(g),s=Math.sin(g);return [p[0]*c-p[1]*s,p[0]*s+p[1]*c,p[2]]})
   b.tube(line,line.map((_,i)=>.0075-.0009*i),{col:0x6f9a45,order:.25+.2*k/q.arms,birth:.1,flex:.05})
   for(let n=0;n<9;n++){
    const j=1+n%5,p=mid(line[j],line[j-1],0).map((v,i)=>n>4?v:line[j][i]),h=q.high*(n>4?.9+.35*r():.5+.45*r()),a=az+(n%2?1:-1)*(.6+.8*r()),o={order:(n*5+k*2)%17/17,birth:.08+.05*n}
    const tip=[p[0]+Math.cos(a)*h*.35,p[1]+Math.sin(a)*h*.35,p[2]+h]
    b.tube([p,tip],[.0045,.003],{col:0x86a955,sides:4,...o,order:Math.min(1,o.order+.3)})
    b.leaf({at:tip,az:a,up:.5-.5*r(),bend:.75,len:q.leaf*(.85+.4*r()),wide:q.leaf*.56,shape:'heart',mat:M.lobed,col:q.cols?.[j%2]||greens[j%3],fold:.12,wave:.12,waves:9,...o})
   }
   if(q.bloom)b.flower({at:plus(line[3],[.03,.02,q.high*.7]),n:5,len:.055,wide:.03,cup:.5,col:q.bloom,face:[.3*Math.cos(az),.3*Math.sin(az),1],birth:.42,death:q.keep?1:.75,order:.35+.1*k,eye:0xe8a020,eyeWide:.012})
  }
 }
 const fruiting=(b,r,q)=>{ // a bushy stem with side branches, flowers, then fruit
  const h=q.tall,stem=[[0,0,0],[.012,.008,h*.35],[-.01,.012,h*.7],[0,0,h]]
  b.tube(stem,[.014,.011,.008,.004],{col:0x7ba04a,flex:.5,order:0})
  // A shrub has several stems from the ground, each with its own share of the limbs.
  const many=q.stems||0,feet=[]
  for(let k=0;k<many;k++){const a=k*TAU/many+.3,d=q.wide*.75;feet.push([Math.cos(a)*d,Math.sin(a)*d]);b.tube([[0,0,0],[feet[k][0]*.45,feet[k][1]*.45,h*.45],[feet[k][0],feet[k][1],h*.88]],[.011,.008,.004],{col:q.bark||0x7ba04a,flex:.5,order:0})}
  for(let j=0;j<q.limbs;j++){
   const t=(j+.6)/q.limbs,az=j*GOLD,z=h*(.10+.86*t),foot=many&&j%(many+1)?feet[j%(many+1)-1]:[0,0],lean=Math.min(1,z/(h*.88)),out=q.wide*(1.05-.55*t)*(.8+.3*r())*(many?.72:1),line=curve([foot[0]*lean,foot[1]*lean,many?Math.min(z,h*.88):z],az,out,out*(.55+.35*t),out*.28,3),o={birth:.05+.36*t,order:(j%3)/3*.55}
   b.tube(line,[.007,.006,.005,.003],{col:0x7ba04a,sides:4,...o})
   for(let k=0;k<q.leaves;k++){
    const u=(k+1)/q.leaves,p=line[Math.min(3,Math.round(u*3))],side=k%2?1:-1
    b.leaf({at:p,az:az+(k===q.leaves-1?0:side*(.75+.3*r())),up:.45+.2*r(),bend:1.1,len:q.leaf*(.75+.4*r()),wide:q.leaf*q.broad,shape:q.shape||'ovate',mat:q.mat??M.leaf,col:(q.cols||greens)[(j+k)%3],wave:.10,...o,order:Math.min(1,o.order+.22*k)})
   }
   if(j<q.fruits){
    const p=line[2],hang=q.hang??.05,at=[p[0],p[1],p[2]-hang-(q.r?.[2]||.04)]
    b.flower({at:plus(p,[0,0,.012]),n:5,len:.022,wide:.011,col:q.bloom||0xf6d64a,birth:.40,death:.66,order:.5,eye:0xe9b83a,eyeWide:.006})
    b.tube([p,[p[0],p[1],p[2]-hang]],[.004,.005],{col:0x7ba04a,sides:4,birth:.5,order:.4})
    q.fruit(b,at,j,az,{birth:.54+.10*(j%3)/3,order:.08+.45*j/q.fruits})
   }
  }
 }
 const pods=(b,r,q)=>{ // climbers on their own twining stems
  for(let k=0;k<3;k++){
   const az=k*TAU/3,line=Array.from({length:8},(_,i)=>{const t=i/7;return [.07*Math.cos(az+t*7)*(1-.5*t),.07*Math.sin(az+t*7)*(1-.5*t),q.tall*t*(1-.08*k)]})
   b.tube(line,line.map((_,i)=>.007-.0006*i),{col:0x80aa4c,order:k*.3,birth:.03})
   for(let j=1;j<8;j++)for(let s=-1;s<=1;s+=2){
    const o={order:((j*5+k*3+(s+1))%13)/13,birth:.05+.05*j},a=az+j*2.1+s*.9
    b.leaf({at:line[j],az:a,up:.5,bend:1,len:q.leaf*(.8+.4*r()),wide:q.leaf*.38,shape:q.shape,col:(q.cols||greens)[(j+k)%3],...o})
    if(s>0&&j<7){
     b.flower({at:plus(line[j],[.03*Math.cos(a+2),.03*Math.sin(a+2),0]),n:4,len:.02,wide:.014,cup:.6,col:q.bloom,birth:.4,death:.68,order:.5})
     const out=[.045*Math.cos(a+2.2),.045*Math.sin(a+2.2)],R=q.pod/2
     b.ball({at:plus(line[j],[...out,-R*.9]),r:[R*.17,R*.10,R],form:t=>Math.pow(Math.sin(Math.PI*(.03+.94*t)),.5)*(1+.10*Math.cos(t*38)),height:t=>t*2-1,tilt:.28,az:a+2.2,col:q.podCol,birth:.55,order:.06+.09*j,lat:12,lon:8,flex:.6})
    }
   }
  }
 }
 const marsh=(b,r)=>{
  for(let j=0;j<16;j++){const a=j*GOLD,d=.05+.018*j;b.leaf({at:[d*Math.cos(a),d*Math.sin(a),0],az:a+.5*(r()-.5),up:1.42-.012*j,bend:.55+.4*r(),len:.75+.4*r(),wide:.011,shape:'strap',mat:M.strap,col:[0x7f9f48,0x94ad55,0x6a8c40][j%3],order:j/16,segs:6,twist:.8,flex:.9})}
  for(let j=0;j<4;j++){const a=j*1.9+.4,p=[.07*Math.cos(a),.07*Math.sin(a),0],t=[p[0]*1.9,p[1]*1.9,.88+.09*j]
   b.tube([p,t,plus(t,[0,0,.17])],[.006,.005,.002],{col:0x9aa65a,sides:4,order:.1+.1*j,flex:.8})
   b.ball({at:t,r:[.017,.017,.075],form:s=>Math.min(1,6*s,6*(1-s)),height:s=>s*2-1,col:0x6b4326,mat:M.grain,order:.05+.1*j,lat:5,lon:8,flex:.8})}
 }
 const stag=(b,r,o)=>{
  const branch=(p,d,l,w,rank)=>{
   const m=plus(plus(p,d,l*.55),[0,0,l*.08]),e=plus(plus(p,d,l),[0,0,l*.22])
   b.tube([p,m,e],[w,w*.86,w*.62],{col:o.col,mat:M.polyp,flex:0,sides:l>.2?7:5,order:Math.min(1,rank)})
   b.ball({at:e,r:[w*.62,w*.62,w*.62],col:o.tip,mat:M.polyp,flex:0,lat:2,lon:5,order:Math.min(1,rank+.1)})
   if(l>.14)for(let k=0;k<(l>.24?3:2);k++){const a=r()*TAU,q=k?m:e;branch(q,unit([d[0]*.8+Math.cos(a)*.75,d[1]*.8+Math.sin(a)*.75,d[2]+.35]),l*(.5+.22*r()),w*.72,rank+.22)}
  }
  for(let j=0;j<6;j++){const a=j*TAU/6+.4*r();branch([.06*Math.cos(a),.06*Math.sin(a),-.04],unit([Math.cos(a)*.8,Math.sin(a)*.8,1]),.42,.058,.04*j)}
 }
 // Leaves or flowers spread evenly over a ball with a dark heart.
 function cushion(b,r,n,put,heart){
  b.ball({at:[0,0,0],r:[.76,.76,.76],mat:M.stem,col:heart,broad:1,lat:8,lon:14,flex:.02,order:0})
  for(let k=0;k<n;k++){const j=(k*61)%n,z=1-2*(j+.5)/n,w=Math.sqrt(1-z*z),a=j*GOLD,R=.84+.06*r();put([w*Math.cos(a)*R,w*Math.sin(a)*R,z*R],k)}
 }
 const kinds=[
  {name:'Radish',tall:.40,make(b,r){root(b,0xe93a63,.10,.075,{form:t=>Math.pow(Math.sin(Math.PI*Math.min(1,t*.96+.02)),.8)});whorl(b,r,11,(j,t)=>({at:[0,0,.14*(j>1)],up:1.25-.35*(1-t),bend:1.05,len:.34*(.75+.35*r()),wide:.06,mat:M.lobed,shape:'petal',wave:.2}))}},
  {name:'Tomato',tall:1.05,make(b,r){fruiting(b,r,{tall:.98,limbs:11,wide:.26,leaves:4,leaf:.19,broad:.33,mat:M.lobed,fruits:9,fruit(b,at,j,az,o){b.ball({at,r:[.062,.062,.052],ribs:5,deep:.07,col:0xe8321f,lat:9,lon:15,...o});b.flower({at:plus(at,[0,0,.052]),n:5,len:.045,wide:.008,cup:.1,shape:'lance',mat:M.leaf,col:0x5d8c38,...o,order:.5})}})}},
  {name:'Sunflower',tall:1.72,make(b,r){
   const top=[-.06,0,1.56],line=[[0,0,0],[.01,0,.5],[.02,.01,1.05],[-.01,0,1.44],top];b.tube(line,[.021,.019,.016,.014,.013],{col:0x7ba04a,flex:.55,order:0,birth:0})
   for(let j=0;j<11;j++){const z=.18+.115*j,a=j*GOLD,l=.30*(1-.035*j);b.tube([[0,0,z],[.09*Math.cos(a),.09*Math.sin(a),z+.05]],[.007,.005],{col:0x86a850,sides:4,birth:.03*j,order:.4+.04*j});b.leaf({at:[.09*Math.cos(a),.09*Math.sin(a),z+.05],az:a,up:.42,bend:1.15,len:l,wide:l*.40,shape:'heart',col:greens[j%3],wave:.10,birth:.03*j,order:j/16,segs:6})}
   const face=unit([-.93,0,.36]),at=plus(top,face,.03)
   b.flower({at:plus(at,face,-.012),n:14,len:.12,inner:.05,wide:.026,shape:'lance',mat:M.leaf,col:0x5f8f38,face,birth:.42,order:.45,cup:-.1})
   b.flower({at,n:21,len:.155,inner:.075,wide:.032,shape:'lance',col:0xf7b51c,face,cup:-.05,birth:.55,order:.02})
   b.flower({at:plus(at,face,.006),n:17,len:.135,inner:.07,wide:.029,shape:'lance',col:0xffcd35,face,cup:.16,turn:.15,birth:.58,order:.35})
   b.ball({at:plus(at,face,.004),r:[.108,.108,.030],tilt:-1.2,col:0x5a3418,mat:M.disc,birth:.45,order:.01,lat:7,lon:18})}},
  {name:'Carrot',tall:.46,make(b,r){root(b,0xf0812a,.045,.015,{tall:.05});whorl(b,r,12,(j,t)=>({at:[0,0,.045],up:1.38-.4*(1-t),bend:.85,len:.42*(.75+.35*r()),wide:.085,mat:M.feather,shape:'ovate',segs:6,col:[0x5fa036,0x74b340,0x4f8f31][j%3],fold:.1}))}},
  {name:'Lettuce',tall:.26,make(b,r){for(let j=0;j<22;j++){const t=j/22,i=1-t;b.leaf({at:[.012*Math.cos(j*GOLD),.012*Math.sin(j*GOLD),.01],az:j*GOLD,up:.25+1.15*t,bend:.35+.35*i-1.0*t*.35,len:.13+.13*i,wide:.052+.055*i,shape:'petal',mat:M.crisp,col:[0x86c348,0xa3d65c,0x74b43f][j%3],wave:.30,waves:17,fold:.22,birth:.45*t,order:(j%4)/4*.7,segs:6})}}},
  {name:'Corn',tall:1.95,make(b,r){
   const line=[[0,0,0],[.01,0,.55],[0,.01,1.1],[-.01,0,1.62]];b.tube(line,[.021,.019,.015,.009],{col:0x86a84c,flex:.5,order:0,sides:8})
   for(let j=0;j<11;j++){const z=.12+.135*j,a=(j%2)*Math.PI+.5*(r()-.5)+.12*j,l=.78*(1-.35*Math.abs(j/11-.45));b.leaf({at:[0,0,z],az:a,up:1.12,bend:1.75+.35*r(),len:l,wide:.042,shape:'strap',mat:M.strap,col:[0x5c9436,0x6fa53f,0x4f8a33][j%3],fold:.35,wave:.22,waves:12,birth:.035*j,order:j%3/3*.8,segs:8,flex:.8})}
   for(let j=0;j<9;j++){const a=j*GOLD;b.leaf({at:[-.01,0,1.6+.012*j],az:a,up:1.35-.05*j,bend:.55,len:.26,wide:.010,shape:'strap',mat:M.grain,col:0xd8c072,birth:.45,order:j/9,flex:1})}
   for(let j=0;j<2;j++){const a=j*Math.PI+.35,t=[Math.cos(a)*.38,Math.sin(a)*.38,.92],p=[.03*Math.cos(a),.03*Math.sin(a),.84+.17*j],at=plus(p,unit(t),.11)
    b.ball({at,r:[.031,.031,.115],form:t=>Math.pow(Math.sin(Math.PI*(.12+.86*t)),.55),height:t=>t*2-1,tilt:.42,az:a,col:0xf2c53a,mat:M.cob,birth:.56,order:.06+.1*j,lat:8,lon:12})
    for(let k=0;k<4;k++)b.leaf({at:plus(p,[0,0,-.02]),az:a+(k-1.5)*1.25,up:1.32,bend:k===1||k===2?.5:-.1,len:.23,wide:.034,shape:'lance',mat:M.strap,col:0x8fb552,fold:.7,birth:.5,order:.1+.2*k})
    for(let k=0;k<5;k++)b.leaf({at:plus(at,unit(t),.10),az:a+k*1.3,up:1.1,bend:2.6,len:.10,wide:.003,shape:'needle',mat:M.grain,col:0xa86a35,birth:.55,order:.45+.1*k,flex:1})}}},
  {name:'Beet',tall:.40,make(b,r){root(b,0x8c2746,.085,.05);whorl(b,r,11,(j,t)=>({at:[0,0,.12],up:1.3-.4*(1-t),bend:.9,len:.33*(.8+.3*r()),wide:.062,shape:'ovate',mat:M.crisp,wave:.16,col:[0x4c7f39,0x5e8f3e,0x7b3348][j%3]}));for(let j=0;j<8;j++){const a=j*GOLD;b.tube([[0,0,.11],[.05*Math.cos(a),.05*Math.sin(a),.25]],[.009,.005],{col:0xb32f55,sides:5,order:.2+.1*j,birth:.1})}}},
  {name:'Onion',tall:.52,make(b,r){root(b,0xd79a4e,.078,.055,{form:t=>Math.pow(Math.sin(Math.PI*Math.min(1,t*.93+.03)),.75),tall:.075});for(let j=0;j<8;j++){const a=j*GOLD,line=curve([0,0,.10],a,.10+.05*r(),.42*(.75+.35*r()),.05,4);b.tube(line,[.012,.012,.010,.007,.001],{col:[0x6fa05a,0x5b9150][j%2],order:j/8*.9,birth:.04*j,flex:.7})}}},
  {name:'Garlic',tall:.58,make(b,r){root(b,0xf4ead6,.062,.045,{ribs:7,deep:.16});b.tube([[0,0,.08],[0,0,.24]],[.016,.012],{col:0xd8dcb0,order:.1});whorl(b,r,8,(j,t)=>({at:[0,0,.16+.03*j],az:(j%2)*Math.PI+.35*(r()-.5)+.1*j,up:1.3-.2*(1-t),bend:.8,len:.36,wide:.015,shape:'strap',mat:M.strap,col:[0x7fa66a,0x6d975c][j%2],segs:6,fold:.6}))}},
  {name:'Turnip',tall:.44,make(b,r){root(b,0xc882ca,.10,.06,{mat:M.fruit});b.ball({at:[0,0,.035],r:[.097,.097,.075],col:0xf6efe2,birth:.42,order:.2,flex:0});whorl(b,r,11,(j,t)=>({at:[0,0,.14],up:1.28-.4*(1-t),bend:1.05,len:.33*(.75+.35*r()),wide:.062,shape:'petal',mat:M.lobed,wave:.2}))}},
  {name:'Potato',tall:.58,make(b,r){fruiting(b,r,{tall:.46,limbs:10,wide:.27,leaves:4,leaf:.15,broad:.40,fruits:0});for(let j=0;j<4;j++){const a=j*1.7;b.tube([[0,0,.44],[.10*Math.cos(a),.10*Math.sin(a),.54+.02*j]],[.003,.002],{col:0x86a955,sides:4,birth:.42,order:.3+.1*j});b.flower({at:[.10*Math.cos(a),.10*Math.sin(a),.54+.02*j],n:5,len:.022,wide:.013,col:0xf2ecfa,face:[.4*Math.cos(a),.4*Math.sin(a),1],eye:0xf0b83a,eyeWide:.007,birth:.5,order:.3+.1*j});b.ball({at:[.13*Math.cos(a+.6),.13*Math.sin(a+.6),.018],r:[.055,.042,.034],col:0xc8955e,birth:.6,order:.15+.1*j,flex:0})}}},
  {name:'Yam',tall:.40,make(b,r){vine(b,r,{arms:6,long:.50,high:.17,leaf:.15,cols:[0x55893a,0x6b8f42]});for(let j=0;j<3;j++){const a=j*2.1;b.ball({at:[.10*Math.cos(a),.10*Math.sin(a),.02],r:[.10,.042,.040],tilt:.12,az:a,col:0xb85f42,birth:.55,order:.1+.1*j,flex:0})}}},
  {name:'Pepper',tall:.76,make(b,r){fruiting(b,r,{tall:.66,limbs:10,wide:.21,leaves:4,leaf:.14,broad:.30,bloom:0xf6f3ea,fruits:7,cols:[0x44813a,0x53913f,0x3a7434],fruit(b,at,j,az,o){b.ball({at,r:[.043,.043,.062],ribs:4,deep:.17,form:t=>Math.pow(Math.sin(Math.PI*(.04+.92*t)),.55)*(.78+.27*t),height:t=>t*2-1,col:j%4===3?0xf5b21e:0xe22a1f,lat:9,lon:16,...o})}})}},
  {name:'Eggplant',tall:.84,make(b,r){fruiting(b,r,{tall:.74,limbs:9,wide:.25,leaves:3,leaf:.21,broad:.36,mat:M.crisp,bloom:0xb48ae0,fruits:5,hang:.04,r:[0,0,.09],cols:[0x5d8a4c,0x6b9654,0x4f7c45],fruit(b,at,j,az,o){b.ball({at,r:[.052,.052,.098],form:t=>Math.pow(Math.sin(Math.PI*(.03+.95*t)),.6)*(1.08-.45*t),height:t=>t*2-1,col:0x46204f,lat:10,lon:14,...o});b.flower({at:plus(at,[0,0,.092]),n:5,len:.05,wide:.016,cup:-.5,shape:'lance',mat:M.leaf,col:0x6f8a45,...o})}})}},
  {name:'Cucumber',tall:.46,make(b,r){vine(b,r,{arms:6,long:.58,high:.24,leaf:.17,bloom:0xf7cf2e});for(let j=0;j<5;j++){const a=j*GOLD+.3;b.ball({at:[.30*Math.cos(a),.30*Math.sin(a),.045],r:[.033,.033,.115],form:t=>Math.pow(Math.sin(Math.PI*(.05+.9*t)),.42),height:t=>t*2-1,tilt:1.5,az:a+1.2,ribs:9,deep:.09,col:0x3f7f34,birth:.56,order:.06+.1*j,flex:0,lat:9,lon:16})}}},
  {name:'Pumpkin',tall:.48,make(b,r){vine(b,r,{arms:6,long:.72,high:.30,leaf:.25,bloom:0xf3a81c});for(let j=0;j<2;j++){const a=j*2.7+.5,R=j?.13:.19,at=[.34*Math.cos(a),.34*Math.sin(a),R*.70];b.ball({at,r:[R,R,R*.76],ribs:10,deep:.17,form:t=>Math.pow(Math.sin(Math.PI*t),.72),height:t=>-Math.cos(Math.PI*t)*(1-.24*Math.pow(Math.abs(2*t-1),6)),col:j?0xf09a2c:0xe8791c,birth:.54,order:.02+.1*j,lat:12,lon:40,flex:0});b.tube([plus(at,[0,0,R*.55]),plus(at,[.012,0,R*.86]),plus(at,[.045,.01,R*1.08])],[.022,.015,.018],{col:0x7c8a42,birth:.54,order:.2,sides:6,flex:0})}}},
  {name:'Melon',tall:.38,make(b,r){vine(b,r,{arms:6,long:.62,high:.20,leaf:.18,bloom:0xf5cf3a,cols:[0x66934c,0x567f41]});for(let j=0;j<2;j++){const a=j*2.9+1;b.ball({at:[.30*Math.cos(a),.30*Math.sin(a),.12],r:[.15,.135,.125],col:0x6fb457,mat:M.rind,birth:.54,order:.02+.1*j,lat:10,lon:24,flex:0})}}},
  {name:'Squash',tall:.48,make(b,r){whorl(b,r,13,(j,t)=>{const a=j*GOLD,h=.22+.12*t,p=[.17*Math.cos(a)*(1.3-t),.17*Math.sin(a)*(1.3-t),h];b.tube([[0,0,.03],p],[.012,.008],{col:0x8cae58,sides:5,order:Math.min(1,j/13+.15),birth:.3*t});return {at:p,az:a,up:.35,bend:.7,len:.24,wide:.125,shape:'heart',mat:M.lobed,wave:.12}});for(let j=0;j<4;j++){const a=j*1.6+.4;b.ball({at:[.17*Math.cos(a),.17*Math.sin(a),.07],r:[.042,.042,.115],form:t=>Math.pow(Math.sin(Math.PI*(.04+.92*t)),.5)*(1.1-.45*t),height:t=>t*2-1,tilt:1.0,az:a,col:0xf6cf3c,birth:.55,order:.05+.1*j,flex:0});b.flower({at:[.11*Math.cos(a+.8),.11*Math.sin(a+.8),.17],n:5,len:.07,wide:.03,cup:.8,col:0xf6a61e,birth:.42,order:.3+.1*j})}}},
  {name:'Pea',tall:1.2,make(b,r){pods(b,r,{tall:1.17,leaf:.075,shape:'ovate',bloom:0xf4eef6,pod:.095,podCol:0x86c247,cols:[0x74a75a,0x86b765,0x659a50]})}},
  {name:'Bean',tall:1.32,make(b,r){pods(b,r,{tall:1.29,leaf:.12,shape:'heart',bloom:0xe5542f,pod:.17,podCol:0x5e9a3f})}},
  {name:'Strawberry',tall:.27,make(b,r){for(let j=0;j<10;j++){const a=j*GOLD,h=.13+.07*r(),p=[.10*Math.cos(a),.10*Math.sin(a),h],o={birth:.04*j,order:j/10};b.tube([[0,0,.01],p],[.004,.003],{col:0x8cae58,sides:4,...o,order:Math.min(1,o.order+.3)});for(let k=-1;k<2;k++)b.leaf({at:p,az:a+k*1.25,up:.45,bend:.7,len:.075,wide:.032,shape:'petal',mat:M.leaf,col:greens[j%3],wave:.12,...o,order:Math.min(1,o.order+.12*Math.abs(k))})}
   for(let j=0;j<7;j++){const a=j*GOLD+.8,p=[.05*Math.cos(a),.05*Math.sin(a),.16],e=[.17*Math.cos(a),.17*Math.sin(a),.06+.015*(j%3)];b.tube([[0,0,.02],p,plus(e,[0,0,.028])],[.003,.003,.002],{col:0x8cae58,sides:4,birth:.35,order:.4});b.tube([[0,0,.02],plus(p,[0,0,.05])],[.0025,.002],{col:0x8cae58,sides:4,birth:.32,order:.5});b.flower({at:plus(p,[0,0,.05]),n:5,len:.017,wide:.012,shape:'round',col:0xfbf7ee,eye:0xf0c23a,eyeWide:.007,birth:.38,death:j%3?.68:1,order:.3+.08*j});b.ball({at:e,r:[.022,.022,.028],form:t=>Math.pow(t,.62)*Math.pow(1-t,.30)*1.75,height:t=>t*2-1,col:0xe2202f,mat:M.berry,birth:.56,order:.05+.1*j,lat:8,lon:12});b.flower({at:plus(e,[0,0,.027]),n:6,len:.018,wide:.005,shape:'lance',mat:M.leaf,col:0x5d8c38,birth:.5,order:.5})}}},
  {name:'Blueberry',tall:.78,make(b,r){fruiting(b,r,{tall:.70,limbs:26,stems:5,bark:0x8a6a48,wide:.30,leaves:6,leaf:.085,broad:.36,cols:[0x4f8250,0x5f9156,0x437548],bloom:0xf4eadf,fruits:14,hang:.012,r:[0,0,.012],fruit(b,at,j,az,o){for(let k=0;k<5;k++){const a=k*GOLD;b.ball({at:plus(at,[.022*Math.cos(a),.022*Math.sin(a),-.011*k]),r:[.0135,.0135,.0122],col:k%3?0x4a63b4:0x36498f,lat:4,lon:7,...o,order:Math.min(1,o.order+.12*k)})}}})}},
  {name:'Daisy',tall:.46,make(b,r){whorl(b,r,12,(j,t)=>({at:[0,0,.01],up:.55+.5*t,bend:.7,len:.17,wide:.022,shape:'petal',mat:M.lobed,birth:.25*t}));for(let j=0;j<8;j++){const a=j*GOLD,d=.05+.018*j,h=.42-.026*j,p=[d*Math.cos(a),d*Math.sin(a),h];b.tube([[0,0,0],[p[0]*.35,p[1]*.35,h*.6],p],[.0035,.003,.0025],{col:0x6f9b45,sides:4,birth:.25+.02*j,order:j/8,flex:1});b.flower({at:p,n:19,len:.034,inner:.009,wide:.0052,shape:'petal',cup:-.12,col:0xfbf9f0,eye:0xf2b41f,eyeWide:.0115,face:[.45*Math.cos(a),.45*Math.sin(a),1],birth:.48+.03*j,order:j/8,flex:1})}}},
  {name:'Poppy',tall:.60,make(b,r){whorl(b,r,11,(j,t)=>({at:[0,0,.01],up:.8+.4*t,bend:.9,len:.24,wide:.048,shape:'ovate',mat:M.feather,col:[0x6d9a62,0x7da86c,0x5f8c56][j%3],birth:.25*t}));for(let j=0;j<6;j++){const a=j*GOLD,d=.04+.026*j,h=.57-.045*j,p=[d*Math.cos(a),d*Math.sin(a),h];b.tube([[0,0,0],[p[0]*.3,p[1]*.3,h*.65],p],[.0035,.003,.0025],{col:0x86a566,sides:4,birth:.25+.02*j,order:j/6,flex:1});b.flower({at:p,n:6,len:.055,wide:.036,shape:'round',cup:.55,col:0xe8301f,eye:0x2a2030,eyeWide:.012,face:[.35*Math.cos(a),.35*Math.sin(a),1],birth:.48+.04*j,order:j/6,flex:1})}}},
  {name:'Rice',tall:.72,make(b,r){for(let j=0;j<20;j++){const a=j*GOLD,d=.010+.002*j;b.leaf({at:[d*Math.cos(a),d*Math.sin(a),0],az:a,up:1.42-.018*j,bend:.55+.6*r(),len:.52+.18*r(),wide:.0075,shape:'strap',mat:M.strap,col:[0x7fb23c,0x9dbd4a,0x6aa038][j%3],order:j/20,segs:6,flex:.9,twist:.7})}
   for(let j=0;j<7;j++){const a=j*GOLD+.7,line=curve([.01*Math.cos(a),.01*Math.sin(a),.30],a,.20,.44,.22,5);b.tube(line,[.0022,.002,.002,.0018,.001,.001],{col:0xb9b44e,sides:3,order:.2+.1*j,flex:.9});for(let k=0;k<7;k++){const p=line[2+(k>>1)>5?5:2+(k>>1)];b.leaf({at:p,az:a+(k%2?1:-1)*(.35+.1*k),up:.1,bend:1.7,len:.085,wide:.0085,shape:'lance',mat:M.grain,col:0xdcb650,birth:.3,order:Math.min(1,.02+.13*k+.04*j),flex:1})}}}},
  {name:'Wheat',tall:.98,make(b,r){for(let j=0;j<7;j++){const a=j*GOLD,d=.05*r()+.012*j,h=.80+.13*r(),p=[d*Math.cos(a),d*Math.sin(a),0],t=[p[0]*1.9,p[1]*1.9,h];b.tube([p,[p[0]*1.3,p[1]*1.3,h*.5],t],[.0032,.003,.0024],{col:0xd0a94e,sides:4,order:j/7,flex:.8});
    for(let k=0;k<2;k++)b.leaf({at:[p[0]*1.2,p[1]*1.2,h*(.25+.32*k)],az:a+k*2.5,up:1.05,bend:1.9,len:.26,wide:.006,shape:'strap',mat:M.strap,col:0xc9a65a,order:Math.min(1,j/7+.25+.2*k),flex:.9})
    b.ball({at:plus(t,[0,0,.05]),r:[.0125,.0095,.058],form:s=>Math.pow(Math.sin(Math.PI*(.06+.9*s)),.5),height:s=>s*2-1,col:0xe2b75a,mat:M.grain,lat:7,lon:8,order:Math.max(0,j/7-.04),flex:.9});
    for(let k=0;k<7;k++)b.leaf({at:plus(t,[0,0,.02+.012*k]),az:k*GOLD,up:1.38,bend:.12,len:.10,wide:.0011,shape:'needle',mat:M.grain,col:0xf0d184,order:Math.min(1,j/7+.35+.08*k),flex:1,segs:2})}}},
  {name:'Millet',tall:1.2,make(b,r){for(let j=0;j<3;j++){const a=j*2.1,h=.88-.10*j,p=[.035*Math.cos(a),.035*Math.sin(a),0],t=[p[0]*2.4,p[1]*2.4,h];b.tube([p,[p[0]*1.5,p[1]*1.5,h*.5],t],[.008,.007,.005],{col:0x86a04c,order:.25*j,flex:.7});for(let k=0;k<5;k++)b.leaf({at:[p[0]*1.4,p[1]*1.4,h*(.15+.17*k)],az:a+k*2.7,up:1.1,bend:1.6,len:.46,wide:.018,shape:'strap',mat:M.strap,col:[0x6e8f3d,0x7f9f46][k%2],order:Math.min(1,.18*k+.2*j),segs:6,flex:.85});b.ball({at:plus(t,[0,0,.13]),r:[.032,.032,.145],form:s=>Math.pow(Math.sin(Math.PI*(.04+.92*s)),.45),height:s=>s*2-1,tilt:.12,az:a,col:j%2?0xb9573a:0xa03c2c,mat:M.grain,lat:9,lon:11,order:.03+.2*j,flex:.8})}}},
  {name:'Cabbage',tall:.34,make(b,r){for(let j=0;j<18;j++){const t=j/18,i=1-t;b.leaf({at:[.02*Math.cos(j*GOLD),.02*Math.sin(j*GOLD),.02],az:j*GOLD,up:.18+1.0*t,bend:-.55*i-1.15*t,len:.17+.13*i,wide:.075+.05*i,shape:'round',mat:M.crisp,col:[0x6fa568,0x82b377,0x5f9760][j%3],wave:.14,waves:11,fold:.25,birth:.3*t,order:(j%4)/4*.75,segs:6})}b.ball({at:[0,0,.155],r:[.115,.115,.105],col:0xb4d694,mat:M.petal,order:.01,birth:.3,flex:0,lat:9,lon:14})}},
  {name:'Tea',tall:.80,make(b,r){
   // Branches first, and every leaf grows from one of them.
   const limbs=[];for(let j=0;j<12;j++){const a=j*GOLD,line=curve([0,0,.03],a,.10+.27*Math.sqrt(j/12),.62-.16*j/12,.05,4);limbs.push([a,line]);b.tube(line,[.011,.009,.007,.005,.003],{col:0x6a5a3c,order:.12+.045*j,sides:4,flex:.1})}
   for(let j=0;j<132;j++){const [az,line]=limbs[j%12],k=Math.floor(j/12),top=k>6,p=line[top?4:1+k%4],a=az+k*GOLD
    b.leaf({at:plus(p,[0,0,top?.03*r():0]),az:a,up:top?1.05:.35+.3*r(),bend:.6,len:top?.10:.15,wide:top?.023:.042,shape:'ovate',col:top?[0x9cc957,0x8bbd4d][j%2]:[0x3f7a32,0x4c8a3a,0x35692c][j%3],order:Math.min(1,.10+.9*(j*7%132)/132),segs:3,flex:.15})}}},
  {name:'Lavender',tall:.60,make(b,r){for(let j=0;j<26;j++){const a=j*GOLD,t=j/26;b.leaf({at:[.03*Math.cos(a),.03*Math.sin(a),.02],az:a,up:.65+.6*r(),bend:.35,len:.20+.08*r(),wide:.0065,shape:'strap',mat:M.strap,col:[0x7c9070,0x8fa081,0x6d8262][j%3],order:t,segs:3})}
   for(let j=0;j<19;j++){const a=j*GOLD,t=Math.sqrt(j/19),h=.50-.13*t*t+.05*r(),p=[.035*Math.cos(a),.035*Math.sin(a),.03],e=[.24*t*Math.cos(a),.24*t*Math.sin(a),h-.08];b.tube([p,mid(p,e,.02),e],[.0026,.0024,.002],{col:0x869c74,sides:3,order:(j*5%19)/19,flex:.8});b.ball({at:plus(e,[0,0,.045]),r:[.0125,.0125,.055],form:s=>(.55+.45*Math.abs(Math.sin(s*15)))*Math.min(1,5*(1-s)+.15,5*s+.3),height:s=>s*2-1,tilt:.22*t,az:a,col:j%2?0x8059c4:0x9a78d6,mat:M.grain,lat:10,lon:7,order:(j*5%19)/19,flex:.9})}}},
  {name:'Reeds',tall:1.2,make:marsh},
  {name:'Water lily',tall:.18,make(b,r){for(let j=0;j<9;j++){const a=j*GOLD,d=.09*Math.sqrt(j)+.06;const R=.085+.03*r();b.ball({at:[d*Math.cos(a)*1.7,d*Math.sin(a)*1.7,.006+.003*(j%3)],r:[R,R,.004],lat:4,lon:14,mat:M.petal,col:[0x4f8a45,0x5f9a4c,0x7a8f4a][j%3],order:j/9,flex:0})}for(let j=0;j<2;j++){const at=[.19-.42*j,.10+.09*j,.03];b.flower({at,n:9,len:.075,wide:.019,shape:'lance',cup:.55,col:0xf6d7e6,order:.05+.1*j,flex:0});b.flower({at:plus(at,[0,0,.008]),n:7,len:.055,wide:.016,shape:'lance',cup:1.1,col:0xfbeaf2,turn:.3,eye:0xf0b52e,eyeWide:.014,order:.1+.1*j,flex:0})}}},
  // The sea floor. Coral takes its colour from the site.
  {name:'Staghorn coral',tall:1,sea:1,make(b,r){stag(b,r,{col:0xd8d8d8,tip:0xfff6dc})}},
  {name:'Tube sponge',tall:1,sea:1,make(b,r){for(let j=0;j<7;j++){const a=j*GOLD,d=.045+.055*j*.5,h=(j?.42+.42*r():.95),w=j?.085:.115,p=[d*Math.cos(a),d*Math.sin(a),-.05],e=[p[0]*2.1,p[1]*2.1,h],o={col:0xd0d0d0,mat:M.polyp,flex:.06,sides:12,order:j/9};b.tube([p,mid(p,e,.03),plus(e,[0,0,-.03]),e,plus(e,[0,0,-.006]),plus(e,[0,0,-.09])],[w*.62,w*.92,w*1.02,w*.98,w*.74,w*.62],o);b.ball({at:plus(e,[0,0,-.075]),r:[w*.68,w*.68,.012],col:0x241c22,mat:M.polyp,flex:.06,order:j/9,lat:3,lon:8})}}},
  {name:'Sea fan',tall:1,sea:1,make(b,r){
   const grow=(p,a,l,w,k)=>{const e=[p[0]+Math.sin(a)*l,p[1]+.03*(r()-.5),p[2]+Math.cos(a)*l],o={col:k>2?0xffffff:0xd4d4d4,mat:M.polyp,flex:.25,sides:k>2?3:5,order:Math.min(1,k*.15)};b.tube([p,mid(p,e,.012*(r()-.5)),e],[w,w*.85,w*.7],o);if(k<6)for(const s of k<1?[-.62,-.2,.25,.66]:[-.42,.36])grow(e,a*.9+s*(.8+.5*r()),l*(.76+.2*r()),w*.70,k+1)}
   grow([0,0,-.05],0,.20,.034,0)}},
  {name:'Plate coral',tall:.8,sea:1,make(b,r){for(let j=0;j<6;j++){const a=j*GOLD,d=j?.22:0,R=.46-.045*j,at=[d*Math.cos(a),d*Math.sin(a),.12+.115*j];b.tube([[d*.4*Math.cos(a),d*.4*Math.sin(a),-.05],at],[.09,.13],{col:0xb0b0b0,mat:M.polyp,flex:0,order:.1*j,sides:8});b.ball({at,r:[R,R*.86,.055],ribs:7,deep:.10,form:t=>Math.pow(Math.sin(Math.PI*t),.35),height:t=>-Math.cos(Math.PI*t)+.0,tilt:.10,az:a,col:0xe2e2e2,mat:M.polyp,flex:0,order:.09*j,broad:1,lat:8,lon:28})}}},
  {name:'Brain coral',tall:.65,sea:1,make(b,r){b.ball({at:[0,0,.16],r:[.54,.48,.47],form:t=>Math.pow(Math.sin(Math.PI*t),.8),col:0xdedede,mat:M.maze,flex:0,order:0,broad:1,lat:14,lon:28});for(let j=0;j<4;j++){const a=j*1.7;b.ball({at:[.45*Math.cos(a),.42*Math.sin(a),.03],r:[.24,.21,.2],col:0xc8c8c8,mat:M.maze,flex:0,order:.2+.15*j,lat:8,lon:14})}}},
  {name:'Sea grass',tall:1,sea:1,make(b,r){for(let j=0;j<22;j++){const a=j*GOLD,d=.035*Math.sqrt(j);b.leaf({at:[d*Math.cos(a),d*Math.sin(a),-.03],az:a+r(),up:1.45-.02*j,bend:.35+.5*r(),len:.65+.45*r(),wide:.017,shape:'strap',mat:M.strap,col:[0x4fae6c,0x6fb858,0x3f9a62][j%3],order:j/22,segs:8,twist:1.5,flex:1.6/1.6})}}},
  // Round bushes and flower cushions of the buildings: a ball of radius one
  // about the site. Their colour comes from the site too.
  {name:'Clipped bush',tall:1,round:1,make(b,r){cushion(b,r,110,(at,j)=>b.flower({at,n:5,len:.25,wide:.075,shape:'ovate',mat:M.leaf,cup:.55,face:plus(at,[0,0,.35]),col:[0xb4b4b4,0xd8d8d8,0x949494,0xf2f2f2][j%4],order:j/180,turn:r()*6,flex:.06}),0x5c5c5c)}},
  {name:'Flower cushion',tall:1,round:1,make(b,r){cushion(b,r,64,(at,j)=>b.flower({at,n:5,len:.21,wide:.10,shape:'round',mat:M.leaf,cup:.35,face:at,col:[0xe8e8e8,0xffffff,0xc8c8c8][j%3],eye:0xf3c33c,eyeWide:.045,order:j<19?j/66:.31+.3*j/64,turn:r()*6,flex:.06}),0x8a8a8a)}}
 ]
 function mid(a,b,lift){return [(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2+lift]}
 const grow=(kind,level)=>{const b=builder(level);kinds[kind].make(b,dice(kind*7919+3));return b.done()}

 // ---------------------------------------------------------------- drawing
 const SITE=10,ENGINE=12,NEAR=[5,14] // metres where a plant drops to the next level
 const still='uniform int shocks;uniform vec4 shock[8];vec2 blastLean(vec3 p){return vec2(0.);}vec3 bent(vec2 a,float b,float c){return vec3(0.);}'
 const vertex=blast=>`
  precision highp int;
  layout(location=0) in vec3 anchor;layout(location=1) in vec3 spine;layout(location=2) in vec3 offset;layout(location=3) in vec3 facing;
  layout(location=4) in vec2 uv;layout(location=5) in vec4 ink;layout(location=6) in uvec4 trait; // kind of surface, birth, end, order
  layout(location=7) in vec4 siteA; // place, size
  layout(location=8) in vec4 siteB; // turn, growth, rank, snow
  layout(location=9) in vec4 siteC; // tint and how much of it
  layout(location=10) in vec2 siteD; // illness, droop
  ${blast}
  uniform mat3 axes;uniform vec2 focal,corner,grain;uniform float eastRatio,cameraZ,pixel,reach,tall;uniform vec4 wind;uniform vec3 morph; // distance of the next level, what it keeps, plants left
  uniform vec2 thin;
  ${globalThis.shadowMaps?.shader||''}
  ${globalThis.treeline?.lighting||''}
  out vec3 ray_,normal_,ink_,glow_;out vec2 uv_,mist_;out float shade_,open_,luck_,ripe_,snow_;flat out int mat_,ill_;
  float share(float d){return clamp(pow(thin.x/max(d,.1),thin.y),.05,1.);}
  void main(){
   gl_Position=vec4(2.,2.,2.,1.);
   vec3 foot=vec3((corner+siteA.xy)*vec2(eastRatio,1.),siteA.z-cameraZ);
   float d=length(foot),grown=siteB.y;
   // Far plants are fewer and broader, so the field stays as full.
   float part=share(d),own=smoothstep(0.,.22,(part-siteB.z)/max(part,.05)+.0001)*(1.-smoothstep(reach*.72,reach,d));
   if(part>=1.)own=1.-smoothstep(reach*.72,reach,d);
   float birth=float(trait.y)/255.,end=float(trait.z)/255.,order=float(trait.w)/255.;
   float open=birth<=0.?1.:smoothstep(birth,min(1.,birth+mix(.12,.34,min(1.,birth*2.5))),grown);
   if(trait.z<255u)open*=1.-smoothstep(end,end+.12,grown);
   float t=smoothstep(morph.x*.66,morph.x*.97,d);
   if(order>morph.y)open*=1.-t;
   if(own<=.004||open<=.004)return;
   float k=siteA.w*own*mix(.16,1.,pow(clamp(grown,0.,1.),.8)),fat=mix(1.,min(2.,1./sqrt(part)),.8)*(order>morph.y?1.:mix(1.,1.22,t));
   vec3 side=offset*k*open*fat;
   // Never thinner than the picture can show.
   float w=length(side),least=.5*d*pixel*own*open;if(w>0.)side*=max(1.,least/w);
   vec3 p=anchor*k+spine*k*open;p.xy*=mix(1.,fat,.45);
   float bow=siteD.y;p.z-=bow*.75*length(p.xy);p.z*=1.-.42*bow;p.xy*=1.+.12*bow;
   p+=side;
   float c=cos(siteB.x),s=sin(siteB.x);mat2 turn=mat2(c,s,-s,c);
   // A leaf seen on its edge has width too, or it breaks into dots.
   vec3 look=vec3(foot.xy*turn,foot.z)/max(d,.01),stem=cross(facing,side);
   if(w>0.&&dot(stem,stem)>.25*dot(side,side)){
    vec3 across=cross(look,stem);across/=max(length(across),1e-6);float shown=dot(side,across);
    p+=across*(shown<0.?-1.:1.)*max(0.,least-abs(shown));
   }
   p.xy=turn*p.xy;vec3 n=normalize(vec3(turn*facing.xy,facing.z));
   float size=abs(tall)*siteA.w,high=tall<0.?clamp(.55+.5*p.z/size,0.,1.):clamp(p.z/max(.05,size),0.,1.2),flex=ink.a;
   // Gusts cross the field as broad waves, with a quick tremble on top.
   vec2 at=grain+siteA.xy;float along=dot(at,wind.xy),gust=.5+.5*sin(along*.245-wind.w*1.9+1.7*sin(dot(at,vec2(-wind.y,wind.x))*.0982+wind.w*.31));
   float power=high*high*size;
   vec2 sway=wind.xy*wind.z*(.05+.22*gust*gust)+.018*(.4+wind.z)*vec2(sin(wind.w*4.7+siteB.z*40.+p.z*5.),cos(wind.w*3.9+siteB.z*31.));
   p.xy+=sway*power*(.35+flex);p.z-=dot(sway,sway)*power*.4;
   if(shocks>0)p+=bent(blastLean(foot),max(0.,p.z),high);
   // It gives way to whoever walks through.
   vec3 b=foot+p;float gap=length(b.xy)+.001,push=(1.-smoothstep(.10,.75,gap))*smoothstep(.05,.5,high)*(1.-smoothstep(.1,.8,b.z))*step(-3.,b.z);
   p.xy+=b.xy/gap*.36*push;p.z*=1.-.25*push;
   vec3 ray=foot+p;ray_=ray;normal_=n;uv_=uv;mat_=int(trait.x);ill_=int(siteD.x+.5);snow_=siteB.w;
   luck_=fract(siteB.z*17.3+order*3.7);ripe_=smoothstep(.70,.98,grown);
   // Low in a stand it is dark.
   open_=mix(.42,1.,smoothstep(0.,.8,high));
   ink_=ink.rgb*ink.rgb*.15+ink.rgb*.85;
   if(trait.x!=3u&&trait.x!=4u&&trait.x!=9u&&(trait.x<11u||trait.x==14u)){float l=dot(ink_,vec3(.35,.5,.15));ink_=mix(ink_,siteC.rgb*(.35+1.35*l),siteC.a);}
   ink_*=.88+.24*fract(siteB.z*7.7);
   glow_=fires(ray);mist_=mist(ray);
   shade_=sunStrength>0.?.84*sunStrength*sunShade(ray+vec3(0.,0.,.05)+sun*.1,vec2(0.)):0.;
   vec3 v=transpose(axes)*ray;gl_Position=vec4(v.xy*focal,.1-v.z,v.z);
  }`
 const fragment=`
  precision highp int;
  in vec3 ray_,normal_,ink_,glow_;in vec2 uv_,mist_;in float shade_,open_,luck_,ripe_,snow_;flat in int mat_,ill_;
  uniform bool diving;uniform vec4 dive;uniform vec3 beam[4];uniform mat3 axes; // daylight, lamp, floodlight
  ${globalThis.shadowMaps?.shader||''}
  ${globalThis.treeline?.lighting||''}
  out vec4 pixel;
  float hash(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*43758.55);}
  float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
  // A thin line at 0, as wide as a pixel at least and paler when thinner.
  float line(float x,float w){float f=fwidth(x)+1e-5;return (1.-smoothstep(w,w+f*1.4,abs(x)))*min(1.,w*1.5/f+.12);}
  void main(){
   vec3 col=ink_,n=normalize(normal_);float through=.75,shine=0.,u=uv_.x,v=uv_.y,a=abs(u),fine=1.-smoothstep(.08,.35,fwidth(v)+fwidth(u)*.4);
   // One discard at the very end: after one, an Apple chip has no neighbours
   // left to compare with, and every fwidth below would be noise.
   float d=length(ray_),keep=d-.16;
   if(mat_==6){ // lobed and toothed outline
    float f=fwidth(u)+.004,edge=.62+.38*abs(cos(v*11.+.4))-.10*fract(v*23.)*fine;keep=min(keep,edge-a);
   }else if(mat_==7){ // leaflets like feathers
    float x=v*9.-a*1.5,g=abs(fract(x)-.5)*2.,sub=abs(fract(a*7.+step(0.,u)*.5)-.5)*2.;
    if(fine>.12&&a>.07&&(g>.80-.35*sub*fine))keep=-1.;
   }
   if(mat_==0||mat_==6||mat_==8){
    float veins=line(fract(v*(mat_==6?6.:8.)-a*1.3+.5)-.5,.045)*smoothstep(1.,.55,a),rib=line(u,.05*(1.2-v));
    col*=.90+.16*noise(vec2(u*5.,v*13.)+luck_*30.)*fine;
    col=mix(col,col*1.35+.05,max(rib*.75,veins*.38)*fine);
    col*=mix(1.,.86+.20*sin(v*50.-a*8.),mat_==8?.55*fine:.0);
    n=normalize(n+fine*.35*vec3(0.,0.,1.)*(sin((v*8.-a*1.3)*6.283)*.5));shine=.10;
   }else if(mat_==1){
    float f=1.-smoothstep(.15,.5,fwidth(u)*7.);col*=1.+f*.10*sin(u*44.);col=mix(col,col*1.3+.04,line(u,.07)*.6*fine);col=mix(col,col*vec3(1.18,1.04,.68),smoothstep(.72,1.,v)*.6);shine=.12;
   }else if(mat_==7){col=mix(col,col*1.3,line(u,.05)*fine);
   }else if(mat_==2){through=.15;col*=.92+.12*sin(u*22.)*fine;
   }else if(mat_==3){
    // Green before it is ripe, then the full colour with a waxy light.
    through=.12;shine=.55;vec3 raw=vec3(.50,.66,.26)*(.6+.5*dot(col,vec3(.33)));col=mix(mix(raw,col,.25),col,ripe_);
    col*=.93+.12*noise(vec2(u*9.,v*7.)+luck_*9.);col=mix(col,vec3(.42,.52,.22),smoothstep(.93,1.,v)*.55);
   }else if(mat_==4){through=.85;col*=.80+.28*smoothstep(0.,.55,v)+.035*fine*sin(u*16.);
   }else if(mat_==5){
    through=.25;vec2 g=vec2(u*4.,v*13.);g.x+=.5*mod(floor(g.y),2.);vec2 q=fract(g)-.5;float bead=1.-smoothstep(.1,.55,length(q*vec2(1.,.9)));col*=mix(.92,.62+.62*bead,1.-smoothstep(.25,.7,fwidth(v)*13.));
   }else if(mat_==9){
    through=.1;float r=1.-abs(v*2.-1.),turn=u*3.14159;vec2 g=vec2((turn*3.4+r*7.),(turn*-3.4+r*11.));vec2 q=fract(g)-.5;float f=1.-smoothstep(.2,.6,fwidth(g.x));col*=mix(1.,.6+.95*(1.-smoothstep(.1,.6,length(q))),f);col=mix(col,vec3(.86,.58,.16),(1.-smoothstep(.12,.42,r))*.35);
   }else if(mat_==11){
    vec3 raw=vec3(.56,.68,.30);col=mix(raw,col,.3+.7*ripe_);through=.12;shine=.4;vec2 g=vec2(u*7.,v*19.);vec2 q=fract(g)-.5;float f=1.-smoothstep(.2,.6,max(fwidth(g.y),fwidth(g.x)));col*=mix(.92,.68+.5*(1.-smoothstep(.15,.7,length(q))),f);
   }else if(mat_==12){
    // Dark jagged bands from pole to pole.
    float band=abs(fract(u*5.+.13*sin(v*31.)+.10*sin(v*67.+u*9.))-.5)*2.;through=.1;shine=.5;col=mix(col*.42,col*1.12,smoothstep(.34,.62,band+.18*(noise(vec2(u*24.,v*22.))-.5)));col=mix(vec3(.50,.66,.26)*.8,col,.5+.5*ripe_);
   }else if(mat_==13){
    vec3 raw=vec3(.78,.84,.55);through=.15;shine=.5;vec2 g=vec2(u*6.,v*8.);g.x+=.5*mod(floor(g.y),2.);vec2 q=(fract(g)-.5)*vec2(1.5,1.);float f=1.-smoothstep(.25,.7,fwidth(g.y)),pip=1.-smoothstep(.10,.18,length(q));col=mix(raw,col,ripe_)*(1.-.25*f*(smoothstep(.5,.15,length(q))));col=mix(col,vec3(.95,.80,.35),pip*f*.9);
   }else if(mat_==10){
    // Pores and polyps, never in rows.
    through=.2;vec2 g=vec2(u*17.,v*21.);float f=1.-smoothstep(.2,.7,max(fwidth(g.y),fwidth(g.x))),near_=9.;vec2 c=floor(g);
    for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){vec2 o=c+vec2(i,j);near_=min(near_,length(g-o-.2-.6*vec2(hash(o),hash(o+7.))));}
    col=mix(col*(.80+.30*noise(vec2(u*6.,v*8.)+luck_*9.)),col*1.3+.05,(1.-smoothstep(.10,.32,near_))*.6*f);
   }else if(mat_==14){
    // Winding ridges.
    through=.15;vec2 g=vec2(u*17.,v*19.);float bend=noise(g*.8+luck_*40.)*2.4+noise(g*1.7+9.)*1.2,f=1.-smoothstep(.12,.4,max(fwidth(g.x),fwidth(g.y)));
    float ridge=.5+.5*sin(6.2831853*(bend+.12*g.x));col*=mix(.94,.70+.40*smoothstep(.10,.80,ridge),f);
   }
   if(ill_>1&&mat_!=2&&mat_!=4){
    float spot=noise(vec2(u*3.2,v*7.)+luck_*50.);
    if(ill_==2)col=mix(col,vec3(.16,.07,.12),smoothstep(.80,.84,spot));
    if(ill_==3)col=mix(col,vec3(.34,.20,.15),smoothstep(.58,.68,spot)*.9);
    if(ill_==4)col=mix(col,vec3(.72,.46,.20),smoothstep(.35,1.,max(v,a))*.8);
   }
   col=mix(col,vec3(.90,.93,.97),snow_*.75*smoothstep(.2,.9,abs(n.z)+.2*luck_-.1));
   if(keep<0.)discard;
   vec3 eye=ray_/max(d,.01);
   if(diving){
    // The light of dive::illuminate (source/submarine.h).
    float k=clamp(dot(n,sun)*.78+.2+n.z*.18,.34,1.05);if(mat_==1)k=max(k,.72-.2*dot(n,sun));
    col*=k*mix(.55,1.,open_);
    vec3 q=transpose(axes)*ray_,h=q-beam[0];h=vec3(dot(h,beam[1]),dot(h,beam[2]),dot(h,beam[3]));float cone=0.;
    if(dive.y>0.&&dive.z<=0.&&h.z>.04&&h.z<86.)cone=smoothstep(1.,.094,(h.x*h.x+h.y*h.y*1.4884)/(.6+h.z*h.z))*smoothstep(86.,42.,h.z)/(1.+.00076*h.z*h.z);
    vec3 gain=dive.z>0.?vec3(1.02,1.04,1.08):mix(vec3(.064,.165,.236),vec3(.65,.91,.99),dive.x)+vec3(1.32,1.24,.973)*cone;
    float veil=dive.z>0.?smoothstep(49.,171.,d)*.77:smoothstep(7.,114.,d);
    vec3 fog=mix(mix(vec3(.012,.055,.102),vec3(.031,.337,.455),dive.x),mix(vec3(.035,.196,.294),vec3(.439,.796,.851),dive.x),smoothstep(-.75,1.,eye.z));
    pixel=vec4(mix(col*gain,fog,veil),1.);return;
   }
   if(!gl_FrontFacing&&(mat_<2||mat_>5&&mat_<9))col*=vec3(.88,.92,.90);
   vec3 light=lit(col,n,shade_,open_,through,glow_);
   light+=vec3(.95,.93,.86)*ambient*shine*(1.-shade_)*pow(max(0.,dot(reflect(eye,n),sun)),mat_==3?34.:11.)*open_;
   pixel=finish(light,mist_);
  }`
 function attach(gl,m,compile,small,blast=still){
  if(!m.greensFill||!globalThis.treeline)return null
  const p=gl.createProgram();compile(gl.VERTEX_SHADER,vertex(blast),p);compile(gl.FRAGMENT_SHADER,fragment,p);gl.linkProgram(p)
  if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p))
  const names={},at=k=>k in names?names[k]:names[k]=gl.getUniformLocation(p,k)
  const models=[],stats={plants:0,triangles:0,draws:0,tiles:0,ms:0}
  function model(kind,level){
   const id=kind*3+level;if(models[id])return models[id]
   const {data,index}=grow(kind,level),array=gl.createVertexArray(),buffer=gl.createBuffer(),order=gl.createBuffer()
   gl.bindVertexArray(array);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,order);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,index,gl.STATIC_DRAW)
   for(let k=0;k<4;k++){gl.enableVertexAttribArray(k);gl.vertexAttribPointer(k,3,gl.FLOAT,false,64,k*12)}
   gl.enableVertexAttribArray(4);gl.vertexAttribPointer(4,2,gl.FLOAT,false,64,48)
   gl.enableVertexAttribArray(5);gl.vertexAttribPointer(5,4,gl.UNSIGNED_BYTE,true,64,56);gl.enableVertexAttribArray(6);gl.vertexAttribIPointer(6,4,gl.UNSIGNED_BYTE,64,60)
   for(let k=7;k<11;k++){gl.enableVertexAttribArray(k);gl.vertexAttribDivisor(k,1)}
   return models[id]={array,size:index.length}
  }
  const places=(buffer,first)=>{
   gl.bindBuffer(gl.ARRAY_BUFFER,buffer);const o=first*SITE*4
   gl.vertexAttribPointer(7,4,gl.FLOAT,false,SITE*4,o);gl.vertexAttribPointer(8,4,gl.FLOAT,false,SITE*4,o+16);gl.vertexAttribPointer(9,4,gl.UNSIGNED_BYTE,true,SITE*4,o+32);gl.vertexAttribPointer(10,2,gl.HALF_FLOAT,false,SITE*4,o+36)
  }
  // Two small numbers share one float: the illness and how far it droops.
  const half=v=>{if(v<=0)return 0;const e=Math.floor(Math.log2(v));return (e+15)<<10|Math.round((v/2**e-1)*1024)&1023}
  // The engine lists one tile. Its plants lie by kind, then by a fixed random
  // rank, so that the first part of each kind is always an even selection.
  const room=new ArrayBuffer(4096*SITE*4),F=new Float32Array(room),B=new Uint8Array(room),H=new Uint16Array(room)
  function read(q,layer,i,j){
   let n=Math.min(4096,m.greensFill(layer,i,j))
   const a=new Float32Array(m.memory.buffer,m.greensData(),4096*ENGINE)
   // Plants that a game brought stand among the loose ones.
   if(layer===LOOSE)for(const g of guests.get(i+','+j)?.list||[])if(n<4096)a.set([g.x-i*q.wide,g.y-j*q.wide,g.z,g.size,g.turn,g.grown,g.droop||0,0,0,g.kind,g.rank,0],ENGINE*n++)
   q.count=n;q.runs=[];q.keep=null;if(!n)return
   const order=Array.from({length:n},(_,k)=>k).sort((x,y)=>a[x*ENGINE+9]-a[y*ENGINE+9]||a[x*ENGINE+10]-a[y*ENGINE+10])
   q.low=1e9;q.high=-1e9;q.x0=q.y0=1e9;q.x1=q.y1=-1e9
   order.forEach((k,o)=>{
    const s=a.subarray(k*ENGINE,k*ENGINE+ENGINE),kind=s[9];let r=q.runs[q.runs.length-1]
    if(!r||r.kind!==kind)q.runs.push(r={kind,first:o,count:0});r.count++
    F.set([s[0],s[1],s[2],s[3],s[4],s[5],0,s[8]],o*SITE)
    const c=s[7],e=(o*SITE+8)*4;B[e]=c&255;B[e+1]=c>>8&255;B[e+2]=c>>16&255;B[e+3]=Math.round(255*Math.min(1,s[11]))
    const ill=Math.floor(s[6]);H[e/2+2]=half(ill);H[e/2+3]=half(s[6]-ill)
    q.low=Math.min(q.low,s[2]);q.high=Math.max(q.high,s[2]);q.x0=Math.min(q.x0,s[0]);q.x1=Math.max(q.x1,s[0]);q.y0=Math.min(q.y0,s[1]);q.y1=Math.max(q.y1,s[1])
   })
   for(const r of q.runs)for(let k=0;k<r.count;k++)F[(r.first+k)*SITE+6]=(k+.5)/r.count
   q.keep=room.slice(0,n*SITE*4)
   q.buffer||=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,q.buffer);gl.bufferData(gl.ARRAY_BUFFER,new Uint8Array(room,0,n*SITE*4),layer?gl.DYNAMIC_DRAW:gl.STATIC_DRAW)
  }
  const side=m.greensSide(0),tiles=new Map(),FIELD=0,LOOSE=1,SEA=2
  // How far fields are drawn plant by plant. Beyond it the rows of the engine
  // (farmland::rowsDraw) stand for them.
  const REACH=small?46:84
  // Guests by square, with a number that changes when they do.
  let guests=new Map()
  function invite(s){
   const all=globalThis.games?.plants?.()||[];if(!all.length&&!guests.size)return
   guests=new Map()
   for(const g of all){
    const key=Math.floor(g.x/s)+','+Math.floor(g.y/s);let q=guests.get(key);if(!q)guests.set(key,q={list:[],stamp:1})
    q.list.push(g);for(const v of [g.kind,g.x*50,g.y*50,g.z*50,g.grown*120,g.size*50,(g.droop||0)*40])q.stamp=Math.imul(q.stamp^Math.round(v),16777619)>>>0
   }
  }
  let loose=0;const beds={i:NaN,j:NaN,stamps:new Uint32Array(256)}
  const drop=(key,q)=>{if(q.buffer)gl.deleteBuffer(q.buffer);tiles.delete(key)}
  function tend(x,y,time,eager,dive){
   const began=performance.now(),want=[],keep=new Set
   const add=(layer,i,j,wide,west,south,stamp,away)=>{if(layer===LOOSE&&!stamp)return;const key=layer+','+i+','+j;keep.add(key);let q=tiles.get(key);if(!q)tiles.set(key,q={layer,west,south,wide,stamp:null,count:0,runs:[]});q.away=away;if(q.stamp!==stamp)want.push([away+(q.stamp===null?0:20),q,i,j,stamp])}
   const around=(layer,reach,s,stamp)=>{for(let j=Math.floor((y-reach)/s);j<=Math.floor((y+reach)/s);j++)for(let i=Math.floor((x-reach)/s);i<=Math.floor((x+reach)/s);i++){const a=Math.hypot(Math.max(0,i*s-x,x-i*s-s),Math.max(0,j*s-y,y-j*s-s));if(a<reach)add(layer,i,j,s,i*s,j*s,typeof stamp==='function'?stamp(i,j):stamp,a)}}
   if(dive){const s=m.greensSide(SEA);around(SEA,small?34:54,s,1)}
   else{
    if(m.greensField(x,y,REACH+side))around(FIELD,REACH,side,m.greensStamp)
    // The garden and the feed in the pens change by themselves.
    invite(m.greensSide(LOOSE))
    if(m.greensLoose()||guests.size){
     const s=m.greensSide(LOOSE),i=Math.floor(x/s)-8,j=Math.floor(y/s)-8
     if(time-loose>.4||time<loose||i!==beds.i||j!==beds.j){loose=time;beds.i=i;beds.j=j;beds.stamps.set(new Uint32Array(m.memory.buffer,m.greensAround(i,j),256))}
     around(LOOSE,REACH,s,(a,b)=>beds.stamps[a-i+16*(b-j)]+(guests.get(a+','+b)?.stamp||0))
    }
   }
   for(const [k,q] of tiles)if(!keep.has(k))drop(k,q)
   want.sort((a,b)=>a[0]-b[0])
   for(const [,q,i,j,stamp] of want){read(q,q.layer,i,j);q.stamp=stamp;if(!eager&&performance.now()-began>1.2)break}
   stats.waiting=want.length;return tiles.size>0
  }
  const lists=new Map(),close=gl.createBuffer(),spot=new Float32Array(2),spotBits=new Uint32Array(spot.buffer);let packed=new Uint32Array(512*SITE)
  function draw(u,dive){
   stats.plants=stats.triangles=stats.draws=stats.tiles=0
   if(!tiles.size)return
   const [x,y,z]=u.camera,b=u.axes,tx=1/u.focal[0],ty=1/u.focal[1],row=[]
   for(const q of tiles.values()){
    if(!q.count||(q.layer===SEA)!==!!dive)continue
    const w=(q.x1-q.x0)/2+1.2,h=(q.y1-q.y0)/2+1.2,cx=(q.west+(q.x0+q.x1)/2-x)*u.east,cy=q.south+(q.y0+q.y1)/2-y,cz=(q.low+q.high)/2+.8-z,r=Math.hypot(w,h,(q.high-q.low)/2+1.6)
    const X=b[0]*cx+b[1]*cy+b[2]*cz,Y=b[3]*cx+b[4]*cy+b[5]*cz,Z=b[6]*cx+b[7]*cy+b[8]*cz
    if(Z<-r||Math.abs(X)>Math.max(0,Z)*tx+r*Math.hypot(1,tx)||Math.abs(Y)>Math.max(0,Z)*ty+r*Math.hypot(1,ty))continue
    if(!dive&&m.hidden?.(q.west+(q.x0+q.x1)/2,q.south+(q.y0+q.y1)/2,q.high+2.2,Math.hypot(w,h)))continue
    q.near=Math.hypot(Math.max(0,Math.abs(cx)-w),Math.max(0,Math.abs(cy)-h),Math.max(0,Math.abs(cz)-(q.high-q.low)/2-1.6));row.push(q)
   }
   if(!row.length)return
   row.sort((a,b)=>a.near-b.near)
   gl.useProgram(p);gl.disable(gl.CULL_FACE)
   gl.uniformMatrix3fv(at('axes'),false,u.axes);gl.uniform2fv(at('focal'),u.focal);gl.uniform1f(at('eastRatio'),u.east);gl.uniform1f(at('cameraZ'),z);gl.uniform1f(at('pixel'),2/(u.focal[1]*Math.max(200,u.rows||720)))
   gl.uniform3fv(at('sun'),u.sun);gl.uniform3fv(at('ambient'),u.ambient);gl.uniform3fv(at('haze'),u.haze);gl.uniform4fv(at('air'),u.air);gl.uniform2fv(at('handoff'),u.handoff)
   gl.uniform1i(at('fireCount'),u.fires);if(u.fires)gl.uniform4fv(at('hearth[0]'),u.lights,0,16)
   gl.uniform1i(at('sunMaps'),u.shadows.sunUnit);gl.uniform1i(at('lampMaps'),u.shadows.lampUnit)
   gl.uniform4fv(at('sunFrame[0]'),u.shadows.cameraRows);gl.uniform2fv(at('sunTilt[0]'),u.shadows.slopes);gl.uniform1f(at('sunStrength'),dive?0:u.strength)
   gl.uniform4fv(at('wind'),dive?[.8,.6,.55,u.wind[3]*.55]:u.wind);gl.uniform1i(at('shocks'),dive?0:u.shocks||0);if(u.shocks&&!dive)gl.uniform4fv(at('shock[0]'),u.shock)
   gl.uniform1i(at('diving'),dive?1:0)
   if(dive){const l=new Float32Array(m.memory.buffer,m.diveLight(),16);gl.uniform4f(at('dive'),l[0],l[1],l[2],1);gl.uniform3fv(at('beam[0]'),l.subarray(4,16))}
   const rich=(small?.6:1)*[1,.7,.5][globalThis.earthBoot?.state.graphics?.tier||0],reach=dive?(small?34:54):REACH*(u.level===2?.6:1)
   const from=18*rich,fall=dive?.6:1.25,share=d=>Math.min(1,Math.max(.05,(from/Math.max(d,.1))**fall))
   gl.uniform2f(at('thin'),from,fall);gl.uniform1f(at('reach'),reach)
   const cut=dive?.8:1,at0=NEAR[0]*rich*cut,at1=NEAR[1]*rich*cut
   const morph=level=>gl.uniform3f(at('morph'),level>1?1e6:level?at1:at0,level>1?1:keeps[level+1],0)
   const show=(kind,level,buffer,first,n)=>{
    const g=model(kind,level);gl.bindVertexArray(g.array);places(buffer,first);gl.uniform1f(at('tall'),kinds[kind].round?-1:kinds[kind].tall)
    gl.drawElementsInstanced(gl.TRIANGLES,g.size,gl.UNSIGNED_SHORT,0,n);stats.plants+=n;stats.triangles+=g.size/3*n;stats.draws++
   }
   // Close by, every plant gets the level its own distance asks for, and those
   // outside the picture are left out. Further on a whole tile is one draw.
   for(const g of lists.values())g.n=0
   let total=0
   for(const q of row){
    if(q.near>=at1)break
    stats.tiles++;const f=new Float32Array(q.keep),w=new Uint32Array(q.keep),ox=q.west-x,oy=q.south-y
    for(const run of q.runs){
     const high=kinds[run.kind].tall
     for(let k=run.first;k<run.first+run.count;k++){
      const e=k*SITE,px=f[e]+ox,py=f[e+1]+oy,ex=px*u.east,pz=f[e+2]-z,d=Math.hypot(ex,py,pz)
      if(d>reach||q.layer!==LOOSE&&share(d)<=f[e+6])continue
      const size=high*f[e+3]+.7,mz=pz+high*f[e+3]*.5,Z=Math.max(0,b[6]*ex+b[7]*py+b[8]*mz)
      if(b[6]*ex+b[7]*py+b[8]*mz<-size||Math.abs(b[0]*ex+b[1]*py+b[2]*mz)>Z*tx+size*Math.hypot(1,tx)||Math.abs(b[3]*ex+b[4]*py+b[5]*mz)>Z*ty+size*Math.hypot(1,ty))continue
      const level=d<at0?0:d<at1?1:2,key=run.kind*6+level*2+(q.layer===LOOSE?1:0);let g=lists.get(key)
      if(!g)lists.set(key,g={kind:run.kind,level,loose:q.layer===LOOSE,n:0,sites:new Uint32Array(64*SITE)})
      if((g.n+1)*SITE>g.sites.length){const more=new Uint32Array(g.sites.length*2);more.set(g.sites);g.sites=more}
      const o=g.n++*SITE;for(let c=2;c<SITE;c++)g.sites[o+c]=w[e+c]
      spot[0]=px;spot[1]=py;g.sites[o]=spotBits[0];g.sites[o+1]=spotBits[1];total++
     }
    }
   }
   if(total){
    if(total*SITE>packed.length)packed=new Uint32Array(total*SITE*2)
    let o=0;for(const g of lists.values())if(g.n){g.first=o;packed.set(g.sites.subarray(0,g.n*SITE),o*SITE);o+=g.n}
    gl.bindBuffer(gl.ARRAY_BUFFER,close);gl.bufferData(gl.ARRAY_BUFFER,packed.subarray(0,o*SITE),gl.STREAM_DRAW)
    gl.uniform2f(at('corner'),0,0);gl.uniform2f(at('grain'),(x%1024+1024)%1024,(y%1024+1024)%1024)
    for(const g of lists.values())if(g.n){morph(g.level);gl.uniform2f(at('thin'),g.loose?1e4:from,g.loose?1:fall);show(g.kind,g.level,close,g.first,g.n)}
   }
   morph(2)
   for(const q of row){
    if(q.near<at1||q.near>reach)continue
    gl.uniform2f(at('corner'),q.west-x,q.south-y);gl.uniform2f(at('grain'),(q.west%1024+1024)%1024,(q.south%1024+1024)%1024)
    gl.uniform2f(at('thin'),q.layer===LOOSE?1e4:from,q.layer===LOOSE?1:fall);stats.tiles++
    for(const r of q.runs)show(r.kind,2,q.buffer,r.first,Math.ceil(r.count*(q.layer===LOOSE?1:share(q.near))))
   }
   gl.bindVertexArray(null)
  }
  m.greensOn(1)
  return globalThis.greens={tend,draw,stats,tiles,models,program:p}
 }
 return {attach,grow,kinds,M,ENGINE}
})()
