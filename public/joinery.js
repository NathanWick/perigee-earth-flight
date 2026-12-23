// Rigid timber in east/north/up metres. A pose starts with the two end
// centres, half-width, bark and draw stage. Sawn boards also carry their
// width direction (9..11) and half-thickness (12), including after a roll.
function createJoinery(){
 const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i])
 const scale=(a,s)=>a.map(v=>v*s),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
 const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a]
 const unit=a=>scale(a,1/(Math.hypot(...a)||1))
 const start=p=>p.slice(0,3),end=p=>p.slice(3,6),span=p=>sub(end(p),start(p))
 const at=(p,f)=>add(start(p),scale(span(p),f)),mid=p=>at(p,.5)
 const rad=Math.PI/180
 function rotation(yaw,pitch,roll){
  const a=-yaw*rad,b=-pitch*rad,c=roll*rad
  const u=Math.cos(a),v=Math.sin(a),h=Math.cos(b),k=Math.sin(b),r=Math.cos(c),s=Math.sin(c)
  return ([x,y,z])=>{
   const j=r*y-s*z,w=s*y+r*z,i=h*x+k*w
   return [u*i-v*j,v*i+u*j,h*w-k*x]
  }
 }
 // Return the Z-Y-X angles used in edits for a rotation between frames.
 function angles(rotate){
  const [x,y,z]=[rotate([1,0,0]),rotate([0,1,0]),rotate([0,0,1])]
  const run=Math.hypot(x[0],x[1])
  const yaw=run<1e-7?Math.atan2(y[0],y[1]):Math.atan2(-x[1],x[0])
  return [yaw,Math.atan2(x[2],run),run<1e-7?0:Math.atan2(y[2],z[2])].map(a=>Math.round(a/rad*1000)/1000)
 }
 function orient(q,dir,normal,list){
  const {axes:[x,y,z]}=bounds(q)
  // A pair of stacked rails defines its own up, even after a roll.
  let vertical=z,best=.68
  if(!q[12])for(const p of list){
   if(p===q||Math.abs(dot(unit(span(p)),x))<.995)continue
   const d=sub(mid(p),mid(q)),n=unit(sub(d,scale(x,dot(x,d))))
   if(Math.abs(n[2])>best){vertical=scale(n,Math.sign(n[2]));best=Math.abs(n[2])}
  }
  const from=[x,cross(vertical,x),vertical],to=[dir,cross(normal,dir),normal]
  return angles(v=>to.reduce((sum,a,i)=>add(sum,scale(a,dot(v,from[i]))),[0,0,0]))
 }
 function transform(poses,origin,dest,rotate){
  const move=v=>add(dest,rotate(sub(v,origin)))
  return poses.map(p=>{
   const q=[...move(start(p)),...move(end(p)),...p.slice(6)]
   if(p[12])q.splice(9,3,...rotate(p.slice(9,12)))
   return q
  })
 }
 // Recognise supports up to 30 degrees from vertical, in either order.
 const postAxis=axis=>Math.abs(axis[2])>=Math.cos(30*rad)
 const postAt=(p,z)=>at(p,(z-p[2])/(p[5]-p[2]))
 const postSlope=p=>scale(span(p),1/(p[5]-p[2]))
 function postRadius(p,n){
  const [axis,side,up]=bounds(p).axes
  return p[12]?Math.min(p[6]/Math.abs(dot(side,n)),p[12]/Math.abs(dot(up,n))):
   p[6]/Math.sqrt(1-dot(axis,n)**2)
 }
 // A course must advance one diameter perpendicular to the rail. A
 // component along the rail moves the ends, but adds no clearance.
 function courseStep(axis,posts){
  const rise=scale(posts.map(postSlope).reduce(add),1/posts.length)
  return scale(rise,1/(Math.hypot(...cross(axis,rise))||1))
 }
 // Finite oriented boxes, including end contacts, crossed axes and edges.
 // Round timber uses the radius of its circular section on each test axis.
 // Board slot 13 travels with the local axes through lifts, copies and
 // journal replay. Two signed 15-degree steps, base 7. 0/1 are legacy.
 const hasMiter=p=>!!p?.[12]&&p[13]>=10&&p[13]<=58
 function miters(p){
  if(!hasMiter(p))return [0,0]
  const code=p[13]-10
  return [Math.floor(code/7)-3,code%7-3]
 }
 const slope=step=>Math.tan(step*Math.PI/12)
 function trim(p,step,y){return p[6]*Math.abs(slope(step))+y*slope(step)}
 function miterCenter(p,end){
  const inset=trim(p,miters(p)[end],0)
  return add(at(p,end),scale(unit(span(p)),end?-inset:inset))
 }
 function miterNormal(p,end){
  const {axes:[axis,side]}=bounds(p)
  return unit(add(scale(axis,end?1:-1),scale(side,slope(miters(p)[end]))))
 }
 function miterFit(p,end,q,heldEnd,flip=false){
  const step=miters(p)[end]
  if(!step)return
  const up=bounds(p).axes[2]
  const choices=miters(q).map((k,i)=>({k,i})).filter(({k,i})=>k&&(heldEnd==null||heldEnd===i))
  if(!choices.length)return
  // Each plane mates two ways. Put the long edges on the outside
  // for a corner (sum of cuts), or flip for a splice (difference).
  // Prefer the end that keeps the visible face up when either fits.
  const turn=({k,i})=>Math.sign(step*k)*(i===end?-1:1)*(flip?-1:1)
  const choice=choices.find(c=>turn(c)>0)||choices[0]
  const {k,i}=choice,sign=i?1:-1
  const n=miterNormal(p,end)
  const normal=scale(up,turn(choice))
  const dir=unit(add(scale(n,-sign),scale(cross(normal,n),slope(k))))
  const joint=miterCenter(p,end)
  const dist=Math.hypot(...span(q))/2-trim(q,k,0)
  const [yaw,tilt,roll]=orient(q,dir,normal,[q])
  const center=add(joint,scale(dir,-sign*dist))
  const angle=15*Math.abs(Math.abs(step)+(flip?-1:1)*Math.abs(k))
  return {mode:'Miter',joint,center,yaw,tilt,roll,end,heldEnd:i,angle}
 }
 function bounds(p){
  const v=span(p),axis=unit(v)
  const side=p[12]?p.slice(9,12):unit(cross(Math.abs(axis[2])>.99?[0,1,0]:[0,0,1],axis))
  const axes=[axis,side,cross(axis,side)],half=Math.hypot(...v)/2
  const extent=n=>half*Math.abs(dot(n,axis))+(p[12]?
   p[6]*Math.abs(dot(n,side))+p[12]*Math.abs(dot(n,axes[2])):
   p[6]*Math.hypot(dot(n,side),dot(n,axes[2])))
  return {axes,center:mid(p),extent}
 }
 function touching(a,b,margin=.08){
  // Most pairs in tall walls are separated by whole courses. The
  // vertical separating axis is exact for level, unrolled members.
  if(a[2]===a[5]&&b[2]===b[5]&&(!a[12]||a[11]===0)&&(!b[12]||b[11]===0)&&
     Math.abs(a[2]-b[2])>(a[12]||a[6])+(b[12]||b[6])+margin+1e-8)return false
  const A=bounds(a),B=bounds(b),delta=sub(A.center,B.center)
  // Project the sawn prism itself. Both pieces can be missing the
  // same corner of their bounding box, so a box against a plane is
  // insufficient. Include the bevel edges for rolled/skew contacts.
  function profile(p,box){
   const [axis,side,up]=box.axes,half=Math.hypot(...span(p))/2
   const slopes=miters(p).map(slope),edges=[...box.axes],faces=[...box.axes]
   slopes.forEach((k,i)=>{
    if(!k)return
    const run=i?k:-k
    faces.push(unit(add(axis,scale(side,run))))
    edges.push(unit(sub(side,scale(axis,run))))
   })
   function reach(n){
    const x=dot(axis,n),k=slopes[x>0?1:0],a=Math.abs(x)
    return a*(half-p[6]*Math.abs(k))+p[6]*Math.abs(dot(side,n)-a*k)+p[12]*Math.abs(dot(up,n))
   }
   return {edges,faces,reach}
  }
  const sawn=(p,box)=>hasMiter(p)?profile(p,box):{edges:box.axes,faces:box.axes,reach:box.extent}
  // Reject distant pairs before constructing the cut profiles.
  const cut=hasMiter(a)||hasMiter(b)
  const apart=n=>Math.abs(dot(delta,n))>A.extent(n)+B.extent(n)+margin
  if(A.axes.some(apart)||B.axes.some(apart))return false
  const P=cut?sawn(a,A):null,Q=cut?sawn(b,B):null
  function separated(n){
   const d=dot(delta,n)
   if(!cut)return apart(n)
   const neg=scale(n,-1)
   return d>P.reach(neg)+Q.reach(n)+margin||-d>P.reach(n)+Q.reach(neg)+margin
  }
  if(cut&&(P.faces.some(separated)||Q.faces.some(separated)))return false
  for(const i of P?.edges||A.axes)for(const j of Q?.edges||B.axes){
   const n=cross(i,j)
   if(Math.hypot(...n)>.0001&&separated(unit(n)))return false
  }
  return true
 }
 // The same intersections drive the gold marks and the committed cuts.
 function plane(target,cm){
  const normal=unit(span(target.pose)),origin=at(target.pose,cm/target.cm)
  return p=>{
   const a=dot(sub(start(p),origin),normal),b=dot(sub(end(p),origin),normal)
   const f=Math.abs(a-b)<1e-7?0:a/(a-b)
   return {f,side:a+b>0?1:0,reverse:a>0?1:0}
  }
 }
 const penSizes={paddock:4,meadowPen:6,aviary:4,burrowPen:3}
 const recipes=[['sawn','Sawn plank',1],['pillar','Pillar',1],['fence','Fence',3],['door','Door',3],['gate','Gate',4],['tracks','Tracks',4],['rack','Log rack',4]]
 // Journal recipe numbers are permanent. Append new entries at the end.
 // The thumbnail, placement preview and saved assembly use the same parts.
 const furniture=[
  ['innBench','Inn bench',2,'Town'],['cabinBench','Cabin bench',3,'Town'],['gallerySeat','Zoo bench',2,'Town'],
  ['hallTable','Banquet table',4,'Town'],['stall','Market stall',14,'Town'],['well','Village well',8,'Town'],
  ['belfry','Bell tower',18,'Town'],['chalet','Log chalet',28,'Town'],['shelter','Zoo shelter',12,'Town'],['pavilion','Pavilion',16,'Town'],
  ['porchRail','Porch railing',2,'Building'],['steps','Porch steps',3,'Building'],['stair','Gallery stairs',6,'Building'],
  ['deck','Deck panel',4,'Building'],['gable','Roof truss',3,'Building'],['roofKit','Gable roof',9,'Building'],
  ['footbridge','Zoo bridge',9,'Building'],['wallKit','Log wall',7,'Building'],['windowKit','Window wall',6,'Building'],['entry','Door frame',4,'Building'],
  ['stool','Milking stool',1,'Seats'],['windsor','Spindle chair',2,'Seats'],['armchair','Armchair',2,'Seats'],['rocker','Rocking chair',3,'Seats'],
  ['lounger','Sun lounger',3,'Seats'],['sofa','Lodge sofa',4,'Seats'],['cornerSeat','Corner sofa',6,'Seats'],
  ['swingSeat','Porch swing',6,'Seats'],['throne','High throne',4,'Seats'],['pew','Long pew',3,'Seats'],
  ['trestle','Trestle table',3,'Home'],['sideTable','Side table',1,'Home'],['lowTable','Coffee table',2,'Home'],
  ['writing','Writing desk',3,'Home'],['bookcase','Bookcase',3,'Home'],['cupboard','Cupboard',4,'Home'],['dresser','Dresser',3,'Home'],
  ['bed','Sleigh bed',4,'Home'],['bunk','Bunk beds',6,'Home'],['chest','Hope chest',2,'Home'],
  ['picnic','Picnic table',5,'Garden'],['cart','Handcart',4,'Garden'],['planter','Planter box',2,'Garden'],['arch','Rose arch',4,'Garden'],
  ['pergola','Pergola',8,'Garden'],['birdhouse','Birdhouse',1,'Garden'],['kennel','Doghouse',3,'Garden'],
  ['signpost','Trail sign',1,'Garden'],['potting','Garden table',3,'Garden'],['wheel','Water wheel',5,'Garden'],
  // Only append. Recipe numbers and individual member indices are journal IDs.
  ['paddock','Animal pen',12,'Zoo'],['manger','Feeding rack',2,'Zoo'],['trough','Water trough',2,'Zoo'],
  ['shade','Shade den',5,'Zoo'],['perches','Climbing tree',3,'Zoo'],['forage','Forage patch',2,'Zoo'],
  ['meadowPen','Pasture · 12 m',18,'Zoo'],['aviary','Aviary · 8 m',16,'Zoo'],['burrowPen','Small run · 6 m',8,'Zoo'],
  ['hayCradle','Hay cradle',3,'Zoo'],['browse','Leaf tower',3,'Zoo'],['nectar','Nectar stand',2,'Zoo'],
  ['fishTray','Fish bar',2,'Zoo'],['nestBox','Nesting loft',4,'Zoo'],['tunnel','Burrow tunnel',3,'Zoo'],
  ['bask','Basking deck',3,'Zoo'],['scratcher','Scratching frame',3,'Zoo'],['roost','Roost ladder',3,'Zoo'],
  ['craftTable','Crafting table · 1.6 m',3,'Tables'],['workTable','Workshop table · 3 m',6,'Tables'],
  ['fieldTable','Field station · 5 m',10,'Tables']
 ]
 recipes.push(...furniture)
 // Dimensions are in metres. Front is -Y. Planks run along the grain
 // and cylindrical parts keep genuine end faces, even on diagonal braces.
 function furnish(key,beam,board){
  const signs=[-1,1],X=[1,0,0],Y=[0,1,0],Z=[0,0,1]
  const box=(x,y,z,w,d,h)=>{
   if(h>Math.max(d,w))board([x,y,z-h/2],[x,y,z+h/2],w/2,d/2,X)
   else if(d>w)board([x,y-d/2,z],[x,y+d/2,z],w/2,h/2,X)
   else board([x-w/2,y,z],[x+w/2,y,z],d/2,h/2,Y)
  }
  const post=(x,y,h,r=.06,z=0)=>beam([x,y,z],[x,y,z+h],r)
  const legs=(x,y,h,r=.06,z=0)=>{for(const i of signs)for(const j of signs)post(x*i,y*j,h,r,z)}
  const rail=(x,y,z,w,r=.05)=>beam([x-w/2,y,z],[x+w/2,y,z],r)
  function slats(w,d,z,count,t=.08,x=0,y=0){
   for(let i=0;i<count;i++)box(x,y+d*((i+.5)/count-.5),z,w,d/count-.008,t)
  }
  function rim(w,d,z,h,t=.08){
   for(const s of signs){
    box(0,s*(d-t)/2,z,w,t,h)
    box(s*(w-t)/2,0,z,t,d-2*t,h)
   }
  }
  function truss(w,y,z,h,r){
   rail(0,y,z,w,r)
   post(0,y,h,r*.73,z)
   for(const s of signs){
    beam([s*w/2,y,z],[0,y,z+h],r)
    beam([0,y,z],[s*w/4,y,z+h/2],r*.63)
   }
  }
  function roof(w,d,z,h,n=4){
   const radius=Math.min(.087,w*.031)
   for(const s of signs){
    const side=unit([s*w/2,0,-h])
    const run=Math.hypot(w/2,h)
    for(let i=0;i<n;i++){
     const [x,,v]=scale(side,run*(i+.5)/n)
     board([x,-d/2,z+h+v],[x,d/2,z+h+v],run/(2*n),radius*.61,side)
    }
    beam([s*w/2,-d/2,z],[s*w/2,d/2,z],radius)
   }
   beam([0,-d/2-.08,z+h],[0,d/2+.08,z+h],radius*1.2)
  }
  function covered(w,d,h,rise){
   legs(w/2,d/2,h,.105)
   for(const s of signs){
    truss(w+.35,s*d/2,h,rise,.082)
    beam([s*w/2,-d/2,h],[s*w/2,d/2,h],.095)
   }
   roof(w+.35,d+.52,h,rise)
  }
  function fence(y,z,w){
   for(const s of signs)post(s*w/2,y,1.16,.085,z)
   rail(0,y,z+1.04,w,.075);rail(0,y,z+.41,w)
  }
  function ring(x,y,z,r,n,axis='z',t=.075){
   const at=a=>axis==='z'?[x+r*Math.cos(a),y+r*Math.sin(a),z]:[x,y+r*Math.cos(a),z+r*Math.sin(a)]
   for(let i=0;i<n;i++)beam(at(2*Math.PI*i/n),at(2*Math.PI*(i+1)/n),t)
  }
  function table(w,d,h,brace=false){
   legs(w/2-.13,d/2-.12,h-.04,.065)
   slats(w,d,h,Math.ceil(d/.24))
   rim(w-.16,d-.14,h-.105,.13,.06)
   if(brace)for(const s of signs)beam([-w*.4,s*d*.36,.13],[w*.4,s*d*.36,h-.08],.042)
  }
  function seat(w,d,h,arms=true){
   const x=w/2-.075,y=d/2-.08
   slats(w,d,.435,3,.09)
   for(const s of signs){
    post(s*x,y,h,.065)
    post(s*x,-y,arms?.72:.4)
    if(arms)box(s*x,0,.72,.15,d+.04,.075)
   }
   rail(0,y,h,w,.072)
   const n=Math.round(w/.16)
   for(let i=0;i<n;i++)post((i-(n-1)/2)*(w-.25)/n,y,h-.45,.033,.45)
  }
  switch(key){
   case 'meadowPen':case 'aviary':case 'burrowPen':case 'paddock':{
    // Keep the original 27 members and the gate hinge in journal order.
    const d=penSizes[key],tall=key==='aviary',low=key==='burrowPen'
    for(const [x,y] of [[-d,-d],[d,-d],[d,d],[-d,d],[-1.2,-d],[1.2,-d]])post(x,y,tall?3.8:low?1.08:1.52,.12)
    for(const h of low?[.18,.54,.9]:[.3,.78,1.26]){
     box(0,d,h,2*d,.12,.2)
     for(const s of signs){
      box(s*d,0,h,.12,2*d,.2)
      box(s*(d+1.2)/2,-d,h,d-1.2,.12,.2)
     }
    }
    for(const x of [-1.06,1.06])post(x,-d,1.27,.073,.14)
    for(const h of [.29,.78,1.27])box(0,-d,h,2.16,.112,.15)
    beam([-1.06,-d-.08,.23],[1.06,-d-.08,1.31],.065)
    if(tall){
     rim(8.12,8.12,3.77,.15,.12)
     for(let i=-5;i<=5;i++){
      const x=.68*i
      box(x,0,3.86,.082,8.1,.1)
      for(const s of signs){
       post(s*d,x,3.69,.033)
       if(s>0||Math.abs(x)>1.2)post(x,s*d,3.69,.033)
      }
     }
     rail(0,-d,2.34,2.48,.08)
    }
    if(key==='meadowPen')for(const s of signs){
     post(s*3,d,1.54,.11);post(s*d,0,1.54,.11)
     beam([s*(d-2),d,.27],[s*d,d,1.39],.07)
    }
    break
   }
   case 'hayCradle':
    legs(.84,.4,.92,.07);slats(1.8,.84,.25,4)
    for(const s of signs){
     rail(0,.4*s,.88,1.83,.068)
     for(let i=-3;i<=3;i++)post(i*.22,s*.4,.62,.035,.26)
     box(.84*s,0,.56,.1,.85,.62)
    }
    break
   case 'browse':case 'nectar':{
    const tall=key==='browse'
    box(0,0,.08,1.05,.92,.16)
    post(0,0,tall?2.92:1.3,.13)
    for(const s of signs){
     const h=tall?2.06+s*.54:1+s*.17
     beam([0,0,h-.52],[s*.64,0,h],.072)
     box(s*.64,0,h,.76,.62,.09)
     for(const j of signs)rail(s*.64,j*.27,h+.075,.75,.05)
     if(tall)for(let j=-1;j<=1;j++)post(s*.93,j*.21,.32,.043,h)
    }
    break
   }
   case 'fishTray':
    legs(.69,.33,.65);slats(1.6,.78,.54,4);rim(1.66,.83,.65,.18)
    for(const x of [-.26,.26])box(x,0,.65,.06,.75,.18)
    break
   case 'nestBox':
    legs(.52,.41,1.54,.084)
    slats(1.38,1.12,1.39,5)
    box(0,.47,1.85,1.32,.1,.92)
    for(const s of signs){
     box(s*.61,0,1.85,.1,1,.92);box(s*.46,-.47,1.85,.37,.1,.92)
    }
    box(0,0,2.33,1.64,1.36,.14);rail(0,-.62,1.41,1.48,.08)
    break
   case 'tunnel':
    for(let i=0;i<=12;i++){
     const a=i*Math.PI/12,x=.57*Math.cos(a),z=.1+.57*Math.sin(a)
     beam([x,-.93,z],[x,.93,z],.097)
    }
    break
   case 'bask':
    legs(.91,.54,.42,.1);slats(2.1,1.33,.4,6,.12)
    for(let i=-2;i<=2;i++)board([i*.2,-.64,.4],[i*.2,-1.55,.06],.098,.06,X)
    break
   case 'scratcher':
    for(const s of signs){
     post(s*.7,0,1.8,.13);box(s*.7,0,.09,.36,1.24,.18)
    }
    for(const h of [.46,1.52])rail(0,0,h,1.56,.14)
    for(let i=-3;i<=3;i++)post(i*.14,0,1.1,.056,.44)
    break
   case 'roost':
    for(const s of signs){
     box(s*.6,0,.09,.18,1.6,.18)
     beam([s*.6,-.7,.14],[s*.6,.66,2.17],.07)
     post(s*.6,.66,2.16,.064)
    }
    for(let i=1;i<=5;i++)rail(0,-.7+i*.27,.14+i*.4,1.62,.071)
    break
   case 'manger':
    legs(.71,.33,.92)
    slats(1.45,.66,.31,4)
    for(const s of signs){
     rail(0,s*.33,.85,1.53)
     box(s*.71,0,.59,.07,.66,.54)
     for(let i=-3;i<=3;i++)beam([i*.18,s*.06,.34],[i*.18,s*.33,.85],.033)
    }
    break
   case 'trough':
    legs(.58,.26,.22)
    box(0,0,.24,1.66,.82,.09)
    rim(1.66,.82,.41,.31)
    for(const x of [-.5,.5])box(x,0,.14,.15,.86,.14)
    break
   case 'shade':
    legs(1.32,.95,1.64,.108)
    for(const s of signs){
     truss(2.82,s*.95,1.58,.66,.08)
     for(let i=0;i<6;i++)box(s*1.32,0,.13+i*.25,.11,1.98,.24)
     for(let i=0;i<7;i++){
      const x=(i+.5)*.234
      box(x*s,0,2.3-.46*x,.245,2.57,.126)
     }
    }
    for(let i=0;i<6;i++)box(0,.95,.13+i*.25,2.65,.11,.24)
    break
   case 'perches':
    box(0,0,.09,.25,1.12,.18)
    post(0,0,2.35,.18)
    for(const s of signs){
     beam([0,0,.82],[s*.83,0,s*.41+1.58],.1)
     box(s*.8,0,s*.41+1.6,.83,.84,.112)
     box(0,s*.4,.09,1.34,.16,.18)
     box(s*.48,0,.14,.14,1.14,.13)
    }
    rail(0,0,2.35,1.4,.075)
    break
   case 'forage':
    box(0,0,.055,1.64,1.3,.11)
    rim(1.64,1.3,.18,.22)
    for(let i=-2;i<=2;i++)for(let j=-1;j<=1;j++)
     post(i*.29,j*.34,.2+.16*Math.cos(i*5+j),.086,.1)
    break
   case 'innBench':case 'cabinBench':case 'gallerySeat':{
    const w={innBench:2.4,cabinBench:3.75,gallerySeat:2.6}[key]
    for(const s of signs){
     post(s*(w/2-.18),0,.39,.12)
     post(s*(w/2-.18),.24,.41,.048,.46)
    }
    box(0,0,.45,w,.57,.12);box(0,.25,.82,w,.085,.34)
    break
   }
   case 'hallTable':
    for(const s of signs){
     post(s*1.38,0,.82,.088);box(s*1.38,0,.053,.2,.83,.106)
    }
    box(0,0,.87,3.4,1,.14);rail(0,0,.33,2.8)
    break
   case 'stall':
    covered(3.6,2.1,2.48,.98)
    for(let j=0;j<4;j++)rail(0,-1.05,.115+j*.22,3.6,.115)
    box(0,-1.05,.96,3.87,.76,.15)
    break
   case 'well':
    for(let i=0;i<3;i++)ring(0,0,.12+.23*i,1.09,12,'z',.12)
    for(const s of signs)post(s*1.09,0,2.08,.09)
    rail(0,0,1.4,2.54,.087);truss(2.64,0,2.08,.69,.075);roof(2.64,1.72,2.08,.69,3)
    break
   case 'belfry':
    covered(2.38,2.38,5.8,1.68);slats(2.68,2.68,3.97,7,.14)
    for(const s of signs){
     beam([-1.19,1.19*s,.26],[1.19,1.19*s,3.9],.081)
     beam([1.19*s,1.19,.26],[1.19*s,-1.19,3.9],.081)
    }
    rail(0,0,5.8,2.4,.09);post(0,0,.84,.13,4.96)
    for(let i=0;i<3;i++)ring(0,0,5.34-i*.15,.18+i*.085,8,'z',.088)
    break
   case 'chalet':
    covered(3.4,3.2,2.54,1.25);slats(3.6,3.4,.06,9,.12)
    for(let j=0;j<8;j++){
     const z=.27+.3*j
     rail(0,1.6,z,3.4,.151)
     if(j===7)rail(0,-1.6,z,3.4,.151)
     for(const s of signs){
      if(j!==7)rail(s*1.19,-1.6,z,1.02,.151)
      for(const end of signs)if(j>=3&&j<=5)beam([s*1.7,end*.6,z],[s*1.7,end*1.6,z],.151)
      if(j<3||j>5)beam([s*1.7,-1.6,z],[s*1.7,1.6,z],.151)
     }
    }
    break
   case 'shelter':
    covered(3,2.2,2.25,.9)
    for(let i=0;i<4;i++){
     rail(0,1.1,.13+.25*i,3,.13)
     for(const s of signs)beam([s*1.5,0,.13+.25*i],[s*1.5,1.1,.13+.25*i],.13)
    }
    break
   case 'pavilion':
    covered(3.6,3.6,2.72,1.44);slats(3.85,3.85,.075,10,.15)
    for(const s of signs)fence(s*1.8,.15,3.6)
    break
   case 'porchRail':fence(0,0,3);break
   case 'steps':case 'stair':{
    const n=key==='steps'?4:10,w=n===4?2.1:2.7
    for(let i=0;i<n;i++)box(0,(i-(n-1)/2)*.39,.16+i*.23,w,.4,.15)
    for(const s of signs)beam([s*w*.39,-n*.195,.06],[s*w*.39,n*.195,n*.23-.07],.1)
    break
   }
   case 'deck':
    slats(3,2,.205,6,.13)
    for(const s of signs)beam([s*1.12,-1, .07],[s*1.12,1,.07],.07)
    break
   case 'gable':truss(3.4,0,.105,1.23,.105);break
   case 'roofKit':
    for(const s of signs)truss(3.4,s*1.5,.09,1.23,.09)
    roof(3.4,3.5,.09,1.23)
    break
   case 'footbridge':
    for(let i=0;i<10;i++)box(0,(i-4.5)*.4,.31,2.9,.4,.15)
    for(const s of signs){
     const x=s*1.38
     beam([x,-2,.12],[x,2,.12],.12)
     for(const j of signs)post(x,j*1.94,1.1,.085,.38)
     for(const z of [.81,1.4])beam([x,-2,z],[x,2,z],.068)
    }
    break
   case 'wallKit':case 'windowKit':
    for(let i=0;i<7;i++){
     const z=.18+.36*i
     if(key==='windowKit'&&i>=2&&i<=4)for(const s of signs)rail(s*1.07,0,z,.86,.18)
     else rail(0,0,z,3,.18)
    }
    if(key==='windowKit')box(0,-.05,.724,1.34,.5,.086)
    break
   case 'entry':
    for(const s of signs){
     post(.83*s,0,2.54,.15)
     beam([s*.83,0,1.82],[s*.34,0,2.45],.08)
    }
    rail(0,0,2.53,2.22,.13)
    break
   case 'stool':
    slats(.48,.44,.48,2)
    for(const x of [-1,0,1])beam([.23*x,x?-.18:.23,.01],[.14*x,x?-.12:.13,.45],.052)
    break
   case 'windsor':seat(.59,.53,1.02,false);break
   case 'armchair':seat(.84,.77,.99);break
   case 'rocker':
    seat(.74,.76,1.15)
    for(const s of signs)for(let i=-3;i<3;i++){
     const at=j=>[s*.295,j*.197,.022*j*j-.08]
     beam(at(i),at(i+1),.055)
    }
    break
   case 'lounger':
    for(const s of signs){
     beam([s*.36,-1,.31],[s*.36,.33,.31],.056)
     beam([s*.36,.33,.31],[s*.36,1,.98],.056)
     for(const y of [-.84,.37])post(s*.36,y,.34)
    }
    slats(.84,1.35,.4,6,.07,0,-.336)
    for(let i=0;i<4;i++)board([-.42,.37+i*.16,.51+i*.16],[.42,.37+i*.16,.51+i*.16],.108,.035,unit([0,1,1]))
    break
   case 'sofa':case 'cornerSeat':
    seat(2.14,.84,.93)
    for(const s of signs)box(s*1.01,0,.54,.14,.81,.33)
    if(key==='cornerSeat'){
     for(const x of [.35,.99])post(x,-1.49,.4)
     slats(.8,1.2,.435,4,.09,.67,-1.02)
     box(1,-1.02,.71,.14,1.2,.48)
    }
    break
   case 'swingSeat':
    for(const s of signs){
     for(const j of signs)beam([s*1.33,j*.86,.015],[s*1.33,0,2.3],.08)
     for(const j of signs)beam([s*.97,j*.3,.47],[s*.97,0,2.3],.027)
    }
    rail(0,0,2.3,3.04,.103)
    slats(2.08,.72,.47,3)
    for(const s of signs)post(s*.95,.31,.68,.05,.47)
    for(let i=0;i<3;i++)box(0,.31,.64+i*.2,2,.083,.181)
    break
   case 'throne':
    seat(.98,.78,1.42)
    for(let i=-2;i<=2;i++)box(.176*i,.315,1.47,.166,.09,.98-.2*Math.abs(i))
    for(const s of signs)post(s*.416,-.314,.21,.081,.71)
    break
   case 'pew':
    slats(2.66,.62,.475,3)
    for(const s of signs)box(s*1.33,0,.362,.102,.66,.724)
    box(0,.28,.77,2.72,.105,.6);rail(0,.28,1.07,2.86,.068)
    break
   case 'trestle':
    slats(2.16,1,.83,5)
    for(const s of signs){
     for(const j of signs)beam([s*.77,j*.45,0],[s*.77,-j*.36,.77],.082)
     box(s*.77,0,.755,.16,.98,.082)
    }
    rail(0,0,.42,1.85,.066)
    break
   case 'craftTable':table(1.6,1.1,.84);break
   case 'workTable':table(3,1.65,.84,true);break
   case 'fieldTable':
    table(5,2.6,.84,true)
    for(const s of signs)post(0,s*1.18,.8,.077)
    box(0,0,.75,.17,2.5,.1)
    break
   case 'sideTable':table(.62,.58,.61);break
   case 'lowTable':table(1.32,.75,.39);slats(1.14,.59,.12,3,.054);break
   case 'writing':
    table(1.54,.82,.825)
    for(const x of [-.69,.28,.69])box(x,.27,1.052,.068,.26,.4)
    box(0,.27,1.29,1.52,.3,.08)
    box(.49,.27,1.05,.44,.27,.049)
    box(.47,-.315,.61,.38,.15,.2)
    rail(.47,-.407,.61,.14,.032)
    break
   case 'bookcase':case 'cupboard':case 'dresser':case 'chest':{
    const shelf=key==='bookcase',tall=key==='cupboard',low=key==='chest'
    const w=tall?1.34:1.18,h=low?.59:tall?1.92:shelf?1.78:.94,d=shelf?.37:.62
    for(const s of signs)box(s*(w-.08)/2,0,h/2,.08,d,h)
    for(const z of [.065,h-.047])box(0,0,z,w+.12,d+.08,.094)
    if(shelf){
     for(let i=1;i<=3;i++)box(0,0,i*h/4,w,d,.056)
     beam([-.55,.19,.08],[.55,.19,h-.08],.035)
    }else{
     box(0,d/2-.03,h/2,w-.16,.06,h-.18)
     const n=tall?2:low?1:3
     for(let i=0;i<n;i++){
      const mid=(i+.5)/n-.5
      const x=tall?mid*(w-.16):0,z=tall?h/2:h/2+mid*(h-.21)
      box(x,-d/2+.033,z,(w-.16)/(tall?2:1)-.012,.066,(h-.21)/(tall?1:n)-.015)
      rail(tall?x*.34:0,-d/2-.034,z,tall?.11:.24,.042)
     }
     if(low)for(const s of signs)box(s*.42,0,h+.009,.095,d+.08,.033)
    }
    break
   }
   case 'bed':case 'bunk':{
    const bunk=key==='bunk',w=bunk?1.05:1.61
    for(const s of signs)for(const j of signs)post(s*w/2,j*1.06,bunk?1.93:j===1?1:.65,.074)
    for(const z of bunk?[.4,1.5]:[.42]){
     slats(w,2.1,z,9)
     rim(w+.1,2.23,z-.07,.174,.096)
     box(0,1.06,z+.205,w,.107,.41)
     box(0,-1.06,z+.11,w,.09,.22)
    }
    if(bunk){
     for(const x of [-.3,.3])post(x,-1.18,1.68,.039)
     for(let j=0;j<5;j++)rail(0,-1.18,.26+j*.3,.6,.04)
     for(const s of signs)beam([s*w/2,-1.06,1.84],[s*w/2,1.06,1.84],.052)
    }else rail(0,1.06,.918,w+.18,.073)
    break
   }
   case 'picnic':
    slats(2.25,.92,.8,4)
    for(const s of signs){
     for(const j of signs)beam([s*.78,j*.79,.02],[s*.78,-j*.29,.76],.057)
     box(s*.78,0,.34,.11,1.94,.128)
     slats(2.25,.34,.442,2,.08,0,s*.82)
    }
    break
   case 'cart':
    slats(1,1.44,.57,5);rim(1.08,1.5,.838,.47,.092)
    rail(0,0,.42,1.54,.071)
    for(const s of signs){
     beam([s*.39,-1.8,.48],[s*.39,.59,.48],.053)
     post(s*.39,-1.09,.47,.044)
     ring(s*.676,0,.42,.37,10,'x',.05)
     for(let i=0;i<4;i++){
      const y=.37*Math.cos(i*Math.PI/4),z=.37*Math.sin(i*Math.PI/4)
      beam([s*.676,y,.42+z],[s*.676,-y,.42-z],.026)
     }
    }
    break
   case 'planter':
    slats(1.42,.68,.06,3)
    for(const z of [.165,.31,.455])rim(1.5,.76,z,.135)
    legs(.71,.34,.58,.061)
    break
   case 'arch':
    for(const s of signs){
     for(const j of signs)post(s*1.06,j*.32,2.34,.074)
     for(let i=0;i<5;i++)beam([s*1.06,-.36,.4+i*.37],[s*1.06,.36,.4+i*.37],.042)
     truss(2.65,s*.32,2.3,.78,.071)
    }
    beam([0,-.62,3.08],[0,.62,3.08],.072)
    break
   case 'pergola':
    legs(1.48,1.22,2.56,.098)
    for(const s of signs){
     box(0,s*1.22,2.56,3.8,.155,.21)
     for(const j of signs)beam([1.48*j,s*1.22,1.76],[.72*j,s*1.22,2.52],.072)
    }
    for(let i=-4;i<=4;i++)box(i*.4,0,2.74,.145,3.23,.16)
    break
   case 'birdhouse':case 'kennel':{
    const bird=key==='birdhouse',w=bird?.43:1.24,d=w*1.28,h=w*.78,z=bird?1.7:.065,t=bird?.046:.083
    if(bird)post(0,0,z,.07)
    box(0,0,z,w,d+.21,t)
    for(const s of signs){
     box(s*w/2,0,z+h/2,t,d,h)
     box(s*w*.34,-d/2,z+h/2,w*.32,t,h)
    }
    box(0,d/2,z+h/2,w,t,h)
    box(0,-d/2,z+h*.91,w*.4,t,h*.18)
    if(bird)beam([0,-d/2-.19,z+.08],[0,-d/2,z+.08],.023)
    if(bird)box(0,-d/2,z+.055,w*.42,t,.11)
    roof(w*1.3,d+.18,z+h,w*.41,bird?2:3)
    break
   }
   case 'signpost':
    post(0,0,2.24,.087)
    for(const s of signs){
     box(0,-.107,1.68+s*.188,1.02,.083,.26)
     for(const j of signs)beam([s*.49,-.107,1.68+s*.188+j*.094],[s*.677,-.107,1.68+s*.188],.052)
    }
    break
   case 'potting':
    table(1.69,.71,.875,true)
    slats(1.56,.55,.2,3)
    for(const s of signs)post(s*.72,.29,.78,.06,.88)
    for(const z of [1.07,1.31,1.55])box(0,.29,z,1.51,.073,.153)
    box(0,.15,1.67,1.74,.36,.076)
    break
   case 'wheel':
    for(const s of signs){
     for(const j of signs)beam([s*.43,j*.79,0],[s*.43,0,1.42],.08)
     ring(s*.31,0,1.42,1.16,12,'x',.065)
     for(let i=0;i<6;i++){
      const y=1.16*Math.cos(i*Math.PI/6),z=1.16*Math.sin(i*Math.PI/6)
      beam([s*.31,y,1.42+z],[s*.31,-y,1.42-z],.042)
     }
    }
    rail(0,0,1.42,1.32,.104)
    for(let i=0;i<12;i++){
     const a=i*Math.PI/6,u=Math.cos(a),v=Math.sin(a)
     board([-.36,1.16*u,1.42+1.16*v],[.36,1.16*u,1.42+1.16*v],.145,.04,[0,u,v])
    }
    break
  }
 }
 function pattern(kind,len,r,bark){
  const parts=[]
  const beam=(a,b,w=r)=>parts.push([...a,...b,w,bark,4])
  const board=(a,b,w,t,side)=>parts.push([...a,...b,w,bark,4,...side,t])
  const along=[1,0,0],across=[0,1,0],up=[0,0,1]
  const rail=(x1,x2,y,z,w,t)=>board([x1,y,z],[x2,y,z],w,t,up)
  if(kind>=8&&recipes[kind-1])furnish(recipes[kind-1][0],beam,board)
  if(kind===0)beam([-len/2,0,0],[len/2,0,0])
  if(kind===1)board([-len/2,0,0],[len/2,0,0],r,Math.min(.065,r*.4),across)
  if(kind===2)beam([0,0,0],[0,0,len],.17)
  if(kind===3){
   for(const x of [-1.4,1.4])beam([x,0,0],[x,0,1.38],.1)
   for(const z of [.42,1.08])rail(-1.5,1.5,-.135,z,.085,.04)
  }
  if(kind===4||kind===5){
   const door=kind===4,fit=door&&fittedDoor(len,r)
   const w=fit?fit.width/2-.165:door?.6:1.4,h=fit?fit.height-.13:door?2.2:1.32
   const n=fit?Math.max(4,Math.min(9,Math.round(w*10))):door?6:8
   for(const x of [-w-.085,w+.085])beam([x,0,0],[x,0,fit?fit.height:h+.12],.08)
   for(let i=0;i<n;i++){
    const x=w*((2*i+1)/n-1)
    board([x,0,.05],[x,0,h],fit?.97*w/n:door?.097:.081,.04,along)
   }
   for(const z of [.24,h-.18])rail(-w,w,-.075,z,.07,.04)
   board([-w,-.075,.31],[w,-.075,h-.25],.052,.035,unit([.56-h,0,2*w]))
   beam([w-.17,-.102,h*.53],[w-.17,-.23,h*.53],.053)
   if(fit){
    // A second pull for the other side, then the fixed header last.
    beam([w-.17,.04,h*.53],[w-.17,.168,h*.53],.053)
    board([-w-.005,0,fit.height-.055],[w+.005,0,fit.height-.055],.055,.05,up)
   }
  }
  if(kind===6){
   for(let i=-2;i<=2;i++)board([i*.6,-.96,0],[i*.6,.96,0],.094,.052,along)
   for(const y of [-.63,.63])board([-1.5,y,.12],[1.5,y,.12],.065,.068,across)
  }
  // New kits stamp a 36 cm profile. Do not enlarge an old rack
  // through the surrounding walls when replaying a saved workshop.
  if(kind===7&&r===.36){
   for(const i of [0,-1,1,-2,2,-3,3])board([-2.05,i*.426,.175],[2.05,i*.426,.175],.205,.055,across)
   for(const x of [-1.65,0,1.65]){
    board([x,-1.7,.06],[x,1.7,.06],.11,.06,along)
    for(const y of [-1.56,1.56])beam([x,y,.12],[x,y,2.52],.092)
   }
   for(const y of [-1.56,1.56])for(const z of [.58,2.27])beam([-1.65,y,z],[1.65,y,z],.07)
  }else if(kind===7){
   // The middle slat defines the moving local frame for all twelve bays.
   for(const y of [0,-.47,.47])board([-1.34,y,.175],[1.34,y,.175],.225,.055,across)
   for(const x of [-1.08,1.08]){
    board([x,-.85,.06],[x,.85,.06],.11,.06,along)
    for(const y of [-.73,.73])beam([x,y,.12],[x,y,1.36],.08)
   }
   for(const y of [-.73,.73])beam([-1.08,y,.47],[1.08,y,.47],.06)
  }
  return parts
 }
 // A door cut to a doorway uses the ordinary recipe record. Lengths from
 // 10 m carry the frame height, and the radius its width in 2 cm steps.
 // Every door saved earlier is 3 m by 24 cm and keeps its original parts.
 function fittedDoor(len,r){
  if(len<10)return
  return {height:len-10,width:.79+2*r}
 }
 function doorStock(width,height){
  const r=Math.floor((width-.8)*50+.001),cm=Math.floor(height*100+.001)
  if(r<15||r>64||cm<190||cm>290)return
  return {len:10+cm/100,r:r/100}
 }
 function hinge(poses){
  // Two fixed jambs precede the moving leaf. Both pivot points follow
  // the leaf through subsequent group moves and rotations.
  const a=poses[2],v=scale(a.slice(9,12),-a[6])
  return {ends:[...add(start(a),v),...add(end(a),v)],open:false}
 }
 function swing(h){
  const n=unit(span(h.ends)),sign=(h.open?-1:1)*(h.back?-1:1)
  return v=>add(scale(n,dot(n,v)),scale(cross(n,v),sign))
 }
 // Sample the run along the timber and solve for pitch with a fixed
 // hypotenuse. A ridge can lift the entire piece, never bend or stretch it.
 function grade(foot,x,y,yaw,len){
  const u=Math.cos(yaw*rad)*len/2,v=-Math.sin(yaw*rad)*len/2
  let a=0
  for(let i=0;i<3;i++){
   const c=Math.cos(a)
   a=Math.atan2(foot(x+u*c,y+v*c)-foot(x-u*c,y-v*c),len*c)
  }
  return Math.round(a/rad)
 }
 function floor(p,x,y){
  if(!p[12])return
  const side=p.slice(9,12),axis=unit(span(p)),n=cross(axis,side)
  if(Math.abs(n[2])<.65)return
  const d=[x-p[0],y-p[1],0]
  d[2]=(Math.sign(n[2])*p[12]-dot(d,n))/n[2]
  const u=dot(d,axis)
  const offset=dot(d,side),[a,b]=miters(p)
  if(u>=trim(p,a,offset)-.04&&u<=Math.hypot(...span(p))-trim(p,b,offset)+.04&&Math.abs(offset)<=p[6]+.04)return p[2]+d[2]
 }
 // A horizontal course has an axis, a centre and a thickness. Group
 // parallel courses at the same footprint, regardless of grab height.
 function wallShape(poses){
  const rails=[]
  for(const p of poses){
   const v=span(p),length=Math.hypot(...v)
   if(length<.45||Math.abs(v[2])>.012||p[12]||Math.abs(p[6]-poses[0][6])>.014)return
   const dir=unit([v[0],v[1],0]),m=mid(p),base=m[2]-p[6]
   m[2]=0
   const rail=rails.find(a=>Math.abs(dot(dir,a.dir))>.9999)
   if(rail){
    if(Math.abs(rail.length-length)>.035||Math.hypot(...sub(m,rail.m))>.035)return
    rail.base=Math.min(rail.base,base)
    rail.count++
   }else rails.push({dir,m,length,base,count:1,r:p[6]})
   if(rails.length>2)return
  }
  const [a,b]=rails
  if(!a)return
  if(!b)return {a,base:a.base}
  if(Math.abs(dot(a.dir,b.dir))>.01||Math.abs(a.base-b.base)>.035)return
  const delta=sub(b.m,a.m)
  if(dot(delta,a.dir)>0)a.dir=scale(a.dir,-1)
  if(dot(delta,b.dir)<0)b.dir=scale(b.dir,-1)
  const elbow=add(a.m,scale(a.dir,dot(delta,a.dir)))
  for(const r of rails){
   r.inner=r.length/2-dot(sub(r.m,elbow),r.dir)
   if(Math.abs(Math.abs(r.inner)-r.r)>.052)return
  }
  if(a.inner*b.inner>=0)return
  return {a,b,elbow,base:a.base}
 }
 // Rotate the wall around the centre of a square with alternating
 // butt joints. The second half of an L needs only a half turn.
 function square(shape,player,flip){
  if(!shape)return
  const {a,b,elbow}=shape
  if(b){
   if(Math.abs(a.length-b.length)>.04)return
   return {center:add(elbow,scale(add(scale(a.dir,a.length),scale(b.dir,b.length)),.5)),turns:[180]}
  }
  const side=cross([0,0,1],a.dir)
  const sign=(dot(sub([...player.slice(0,2),0],a.m),side)<0?-1:1)*(flip?-1:1)
  return {center:add(add(a.m,scale(side,sign*a.length/2)),scale(a.dir,-a.r)),turns:[90,180,270]}
 }
 // Mate opposite corners. Use both end contacts as constraints. Never
 // subtract an elevation difference when the builder has locked height.
 function mate(held,fixed,grab,aim,locked){
  if(!held?.b||!fixed?.b||locked&&Math.abs(held.base-fixed.base)>.035)return
  const source=cross(held.a.dir,held.b.dir)[2]
  const [a,b]=source*cross(fixed.a.dir,fixed.b.dir)[2]>0?[fixed.a,fixed.b]:[fixed.b,fixed.a]
  if(Math.abs(a.length-held.a.length)>.045||Math.abs(b.length-held.b.length)>.045||
    Math.abs(a.inner-held.a.inner)>.055||Math.abs(b.inner-held.b.inner)>.055)return
  const yaw=(Math.atan2(held.a.dir[1],held.a.dir[0])-Math.atan2(-a.dir[1],-a.dir[0]))/rad
  const goal=add(fixed.elbow,add(scale(a.dir,a.length),scale(b.dir,b.length)))
  const center=add(goal,rotation(yaw,0,0)(sub(grab,held.elbow)))
  if(!locked)center[2]+=fixed.base-held.base
  const joints=[a,b].map(q=>add(add(fixed.elbow,scale(q.dir,q.length)),[0,0,fixed.base+q.r]))
  const distance=Math.hypot(center[0]-aim[0],center[1]-aim[1])
  return {yaw,center,distance,joints}
 }
 function bottom(poses){
  return Math.min(...poses.map(p=>mid(p)[2]-bounds(p).extent([0,0,1])))
 }
 // Restore a wall's local up from its parallel courses, even if a wall
 // was previously laid flat. A lone beam can also stand on either end.
 function levelAngles(poses,grab,post,facing){
  const x=unit(span(grab)),heading=unit([x[0],x[1],0])
  const dir=facing||(Math.hypot(x[0],x[1])>.001?heading:[1,0,0])
  let up=bounds(grab).axes[2],best=Infinity
  for(const p of poses){
   if(p===grab||Math.abs(dot(unit(span(p)),x))<.999)continue
   const d=sub(mid(p),mid(grab)),n=sub(d,scale(x,dot(d,x)))
   const size=Math.hypot(...n)
   if(size>.03&&size<best){up=scale(unit(n),n[2]<0?-1:1);best=size}
  }
  const from=[x,cross(up,x),up]
  const target=post?[[0,0,1],cross([0,0,1],dir),scale(dir,-1)]:[dir,cross([0,0,1],dir),[0,0,1]]
  return angles(v=>target.reduce((sum,a,i)=>add(sum,scale(a,dot(v,from[i]))),[0,0,0]))
 }
 return {fittedDoor,doorStock,hasMiter,miters,slope,trim,miterCenter,miterNormal,miterFit,postAxis,postAt,postRadius,courseStep,penSizes,wallShape,square,mate,bottom,levelAngles,angles,orient,add,sub,scale,unit,dot,cross,at,mid,span,rotation,transform,touching,plane,recipes,pattern,hinge,swing,grade,floor,bounds}
}

// Each join, move or cut is a single ordered edit. Rebuild the operation
// from local geometry, so no client has to stream a wall member by member.
function timberWorkshop(geo,{beams,fallen,stockPiece,settlement,mesh,rafts,member,address,timberId,trunkPose,onSettle}){
 const limit=192
 const parts=t=>t.group?[...t.group]:[t]
 const pose=t=>t.board?[...t.pose.slice(0,9),-t.ay,t.ax,0,.12]:t.placed?t.pose:trunkPose(t).slice(0,9)
 function lookup(ids){
  const k=timberId(ids)
  const t=beams.get(k)??(ids[0]===settlement?stockPiece(ids[1]):[...fallen.values()].find(t=>timberId(t.ids)===k))
  return t?.stage===3?t:null
 }
 // A group remembers the actual pair chosen at each bind. Mere proximity
 // never adds a second nail. Factory assemblies have no historical pair
 // IDs, so assign one deterministic contact per connecting step.
 function links(t){return t?.group?.joints||[]}
 function contact(a,b){
  const left=[a,...parts(a).filter(t=>t!==a)],right=[b,...parts(b).filter(t=>t!==b)]
  for(const u of left)for(const v of right)if(geo.touching(pose(u),pose(v)))return {a:u,b:v}
 }
 function connections(list,keep=[]){
  const roots=new Map(list.map(t=>[t,t])),edges=[]
  function root(t){while(t!==roots.get(t))t=roots.get(t);return t}
  function link(a,b,offset){
   if(root(a)===root(b))return
   roots.set(root(a),root(b));edges.push(offset?{a,b,offset}:{a,b})
  }
  for(const {a,b,offset} of keep)if(roots.has(a)&&roots.has(b))link(a,b,offset)
  for(let i=1;i<list.length&&edges.length<list.length-1;i++)for(let j=0;j<i;j++){
   const a=list[i],b=list[j]
   if(root(a)!==root(b)&&geo.touching(pose(a),pose(b)))link(a,b)
  }
  return edges
 }
 // Closing a frame can seat both ends at once. Require coincident
 // face centres and opposing normals, not just nearby bounding boxes.
 function seatedMiter(p,q){
  if(!geo.hasMiter(p)||!geo.hasMiter(q))return
  for(const [i,k] of geo.miters(p).entries())if(k){
   const a=geo.miterCenter(p,i)
   for(const [j,l] of geo.miters(q).entries())if(l){
    if(Math.hypot(...geo.sub(a,geo.miterCenter(q,j)))<.002&&
       geo.dot(geo.miterNormal(p,i),geo.miterNormal(q,j))<-.99999)return a
   }
  }
 }
 function miterLinks(pair,joints){
  if(!seatedMiter(pose(pair.a),pose(pair.b)))return
  for(const a of parts(pair.a))for(const b of parts(pair.b)){
   if(a===pair.a&&b===pair.b)continue
   if(seatedMiter(pose(a),pose(b)))joints.push({a,b})
  }
  return true
 }
 // Project onto each finite solid, including a rolled plank's wide face.
 // The midpoint of a shared face is stable even on anti-parallel beams.
 function jointPoint({a,b,offset}){
  if(offset)return geo.add(geo.mid(pose(a)),offset)
  const p=pose(a),q=pose(b)
  const seated=seatedMiter(p,q)
  if(seated)return seated
  function closest(p){
   const {axes:[u,v,w],center}=geo.bounds(p),half=Math.hypot(...geo.span(p))/2
   const clamp=(x,r)=>Math.max(-r,Math.min(r,x))
   return x=>{
    const d=geo.sub(x,center),y=geo.dot(v,d),z=geo.dot(w,d)
    const scale=Math.min(1,p[6]/(Math.hypot(y,z)||1))
    const along=geo.add(center,geo.scale(u,clamp(geo.dot(u,d),half)))
    return geo.add(along,geo.add(geo.scale(v,p[12]?clamp(y,p[6]):y*scale),geo.scale(w,p[12]?clamp(z,p[12]):z*scale)))
   }
  }
  const A=closest(p),B=closest(q)
  let x=geo.scale(geo.add(geo.mid(p),geo.mid(q)),.5),y
  for(let i=0;i<12;i++){
   y=B(x)
   const next=A(y)
   if(Math.hypot(...geo.sub(next,x))<.0001){x=next;break}
   x=next
  }
  return geo.scale(geo.add(x,y),.5)
 }
 function detach(ids,other,token){
  const a=lookup(ids),b=lookup(other)
  const joint=links(a).find(e=>e.a===a&&e.b===b||e.a===b&&e.b===a)
  if(!joint)return
  const left=new Set([a]),remaining=links(a).filter(e=>e!==joint)
  for(const t of left)for(const e of remaining){
   if(e.a===t)left.add(e.b)
   if(e.b===t)left.add(e.a)
  }
  const rest=parts(a).filter(t=>!left.has(t))
  if(a.rig)rafts.unrig(a.rig)
  const hinges=new Map()
  for(const t of rest)if(t.hinge){
   const h=t.hinge
   if(!hinges.has(h))hinges.set(h,{...h,ends:h.ends.slice()})
   t.hinge=hinges.get(h)
  }
  group([...left],token+'0',remaining.filter(e=>left.has(e.a)))
  if(rest.length)group(rest,token+'1',remaining.filter(e=>!left.has(e.a)))
 }
 function group(list,key,joints){
  const set=list.length>1?new Set(list):null
  if(set)set.joints=joints??connections(list)
  for(const t of list){t.group=set;t.built=true;t.loose=false}
  if(key)rafts?.rig(list,key)
 }
 function connect(a,b){
  if(!a||!b||a===b||a.group&&a.group===b.group)return false
  const left=parts(a),right=parts(b)
  return left.length+right.length<=limit&&!!contact(a,b)
 }
 // Capture the observed centre when changing a raft. Drift
 // is local to the raft simulation and can differ at replay time.
 const mm=v=>Math.round(v*1000)
 const center=t=>geo.mid(pose(t)).map(mm)
 function bind(a,b){return [0,...b.ids,...center(a),...center(b)]}
 // A and B are millimetre offsets from the two picked pieces. Moving
 // and joining are one edit, so no intermediate loose wall can fall.
 function pin(t,offset){
  const q=pose(t),d=offset.map(n=>n/1000)
  const [x,y,z]=geo.bounds(q).axes.map(u=>Math.abs(geo.dot(u,d)))
  const gap=Math.max(x-Math.hypot(...geo.span(q))/2,q[12]?Math.max(y-q[6],z-q[12]):Math.hypot(y,z)-q[6])
  if(Math.abs(gap)<.002)return geo.add(geo.mid(q),d)
  if(q[12]&&q[13]>=10&&gap<0){
   const [axis,side]=geo.bounds(q).axes
   const end=geo.dot(axis,d)>0?1:0
   const run=geo.trim(q,geo.miters(q)[end],geo.dot(side,d))
   if(Math.abs(x+run-Math.hypot(...geo.span(q))/2)<.002)return geo.add(geo.mid(q),d)
  }
 }
 // Snap ends is a rigid rotation and translation. Store the two
 // endpoint choices separately from legacy point-to-point translations.
 function pullMiter(a,b,i,j){
  if(!a||!b||a===b||a.group&&a.group===b.group)return {problem:'Pick separate wood'}
  const left=parts(a),right=parts(b)
  if(left.length+right.length>limit)return {problem:'Too many pieces'}
  if([...left,...right].some(t=>t.board||t.rig||t.stock))return {problem:'Pick loose or built wood'}
  const fit=geo.miterFit(pose(a),i,pose(b),j)
  if(!fit)return {problem:'Pick two cut ends'}
  const from=geo.miterCenter(pose(b),j),to=fit.joint
  if(Math.hypot(...geo.sub(to,from))>28.01)return {problem:'Too far apart'}
  const rotate=geo.rotation(fit.yaw,fit.tilt,fit.roll)
  const poses=geo.transform(right.map(pose),from,to,rotate)
  if(poses.some(q=>left.some(t=>geo.touching(q,pose(t),-.002))))return {problem:'Wood in the way'}
  return {from,to,rotate,poses,angle:fit.angle,payload:[30,...b.ids,left.length,right.length,i,j]}
 }
 function pull(a,b,oa,ob){
  if(!a||!b||!oa||!ob)return {problem:'Pick both points again'}
  if(a===b||a.group&&a.group===b.group)return {problem:'Already joined'}
  const left=parts(a),right=parts(b)
  if(left.length+right.length>limit)return {problem:'Too many pieces'}
  if([...left,...right].some(t=>t.board||t.rig||t.stock))return {problem:'Pick loose or built wood'}
  const to=pin(a,oa),from=pin(b,ob)
  if(!to||!from)return {problem:'Wood turned · pick again'}
  if(Math.hypot(...geo.sub(to,from))>28.01)return {problem:'Too far apart'}
  const poses=geo.transform(right.map(pose),from,to,v=>v)
  return {from,to,poses,payload:[12,...b.ids,left.length,right.length,...oa,...ob]}
 }
 function payload(t,action,...args){return t.rig?[action,...args,...center(t)]:[action,...args]}
 function anchor(t,xyz){
  if(!t.rig)return
  rafts.unrig(t.rig)
  if(xyz.length===3)change(parts(t),geo.mid(t.pose),xyz.map(n=>n/1000),v=>v)
 }
 function adopt(t,xyz){
  anchor(t,xyz)
  if(t.stock){
   if(!mesh().unfastenStock(t.ids[1]))return
   t.stock=false;t.pose[8]=4;beams.set(t.key,t)
  }else if(!t.placed){
   t.stage=4
   const born=t.born
   t=member(t.ids,[...trunkPose(t).slice(0,8),4],t.cm)
   if(born!=null)t.born=born
  }else if(t.board){
   rafts.remove(t)
   const [x,y,z]=xyz.map(n=>n/1000),u=t.ax*t.cm/200,v=t.ay*t.cm/200
   t.pose=[x-u,y-v,z,x+u,y+v,z,.36,t.bark,4,-t.ay,t.ax,0,.12]
   t.board=false;t.raft=null;t.hull=true
  }
  return t
 }
 // Recipes keep their historical member numbering. A mechanism addresses
 // the actual boards, including its fixed supports. A missing slot stays
 // missing when a damaged item is copied, moved, saved or loaded.
 const signs=new Map()
 function signPlaces(){
  const result=[]
  for(const [key,t] of signs){
   if(lookup(t.ids)!==t){signs.delete(key);continue}
   const item=t.item
   if(!item||!intact(t,item.list.map((_,i)=>i)))continue
   const [x,y,z]=geo.mid(pose(item.list[1]))
   result.push({id:'sign/'+key,x,y,z,name:item.inscription||'Trail sign',place:'Trail signs',sign:true,
    icon:'M14 3h4v3h8l5 5-5 5h-8v13h-4V16H3V6h11z'})
  }
  return result
 }
 function outfit(kind,list,place){
  const [key,name,price,category]=geo.recipes[kind-1]
  const item={key,name,price,category,list,controls:[]}
  list.forEach(u=>u.item=item)
  if(key==='signpost')signs.set(list[0].key,list[0])
  if(category==='Seats'||['innBench','cabinBench','gallerySeat','picnic'].includes(key)){
   const shapes=geo.pattern(kind,3,.18,0)
   const seats=shapes.map((p,i)=>({i,p})).filter(({p})=>p[12]&&p[10]>.99&&p[2]>.34&&p[2]<.51&&Math.abs(p[2]-p[5])<.01)
   item.seat=seats.sort((a,b)=>Math.abs(a.p[1])-Math.abs(b.p[1]))[0]?.i
  }
  const range=(i,n)=>Array.from({length:n},(_,j)=>i+j)
  function motion(label,ids,support,axis,angle,mode='swing'){
   const control={label,ids,support,axis:place(axis),angle,mode,open:false}
   item.controls.push(control)
   for(const i of ids)list[i].control=control
  }
  if(geo.penSizes[key])motion('gate',range(21,6),[4],[-1.2,-geo.penSizes[key],0,-1.2,-geo.penSizes[key],1],-1.55)
  if(key==='cupboard')for(const i of [0,1]){
   const side=i?1:-1
   motion(i?'right door':'left door',[5+i*2,6+i*2],[i],[side*.59,-.31,0,side*.59,-.31,1],side*1.56)
  }
  if(key==='dresser')for(let i=0;i<3;i++)
   motion(['bottom drawer','middle drawer','top drawer'][i],[5+2*i,6+2*i],[0,1],[0,0,0,0,-.39,0],0,'slide')
  if(key==='writing'){
   const n=list.length
   motion('desk drawer',[n-2,n-1],[1,3],[0,0,0,0,-.28,0],0,'slide')
  }
  if(key==='chest')motion('lid',[3,7,8],[4],[0,.35,.54,1,.35,.54],-1.46)
  if(key==='wheel')motion('Spin wheel',[...range(2,18),...range(22,18),...range(41,12)],[40],[0,0,1.42,1,0,1.42],Math.PI*2,'pulse')
  if(key==='belfry')motion('Ring bell',range(list.length-25,25),[list.length-26],[0,0,5.8,1,0,5.8],.48,'rock')
  if(key==='swingSeat')motion('Swing',[2,3,6,7,...range(9,list.length-9)],[8],[0,0,2.3,1,0,2.3],.29,'rock')
  if(key==='rocker')motion('Rock',range(0,list.length),[0],[0,0,.08,1,0,.08],.13,'rock')
  if(key==='well')motion('Turn crank',[38],[36,37],[0,0,1.4,1,0,1.4],Math.PI*2,'pulse')
 }
 function copyOutfit(item,copy,place){
  const list=item.list.map(t=>copy.get(t)),controls=item.controls.map(h=>({...h,axis:place(h.axis)}))
  const clone={...item,list,controls}
  for(const u of list)if(u)u.item=clone
  for(const h of controls)for(const i of h.ids)if(list[i])list[i].control=h
 }
 function intact(t,indices){
  return !!t.item&&indices.every(i=>{
   const u=t.item.list[i]
   return u&&u.stage===3&&lookup(u.ids)===u&&(u===t||u.group&&u.group===t.group)
  })
 }
 function mechanism(t){
  if(!t?.item||t.rig||t.stage!==3)return
  const {list,key,controls}=t.item
  if(key==='gate'||key==='door'){
   // Both the pivot stile and hinge jamb must still belong to this door.
   if(!intact(t,[0,2])||!list[2].hinge||t.hinge&&t.hinge!==list[2].hinge)return
   const h=list[2].hinge
   if(!list.some((u,i)=>i>2&&u?.hinge===h&&intact(t,[i])))return
   return {actor:list[2],label:(h.open?'Close ':'Open ')+key,hinge:h}
  }
  // Only the aimed drawer (or its handle) responds. Never retarget a
  // missing drawer to the next one in the chest.
  const h=t.control||(['chest','wheel','well','belfry','swingSeat','rocker'].includes(key)?controls[0]:null)
  if(!h||!intact(t,h.ids)||!intact(t,h.support))return
  const pulse=h.mode==='pulse'||h.mode==='rock'
  return {actor:list[h.ids[0]],control:h,pulse,label:(pulse?'':h.open?'Close ':'Open ')+h.label}
 }
 function motionPose(p,axis,angle,amount){
  const origin=axis.slice(0,3),v=geo.span(axis)
  if(angle===0)return geo.transform([p],origin,geo.add(origin,geo.scale(v,amount)),q=>q)[0]
  const n=geo.unit(v),c=Math.cos(angle*amount),s=Math.sin(angle*amount)
  const rotate=q=>geo.add(geo.add(geo.scale(q,c),geo.scale(geo.cross(n,q),s)),geo.scale(n,geo.dot(n,q)*(1-c)))
  return geo.transform([p],origin,origin,rotate)[0]
 }
 function actuate(t,v){
  const h=mechanism(t)?.control
  if(!h||v.length!==1||![0,1].includes(v[0])||!!v[0]===h.open||
     h.mode!=='slide'&&h.mode!=='swing')return
  for(const i of h.ids){
   const part=t.item.list[i]
   part.pose=motionPose(part.pose,h.axis,h.angle,h.open?-1:1)
  }
  h.open=!!v[0]
 }
 // Timber cut from an older piece stays as weathered as that piece.
 function build(token,born){
  const [a,b]=address(token)
  let index=0
  return (p,cm=Math.round(Math.hypot(...geo.span(p))*100))=>{
   const u=member([a,(b+index++)|0],p,cm)
   if(born!=null)u.born=born
   return u
  }
 }
 // Six centimetres make the seam visible while keeping the two faces
 // within the join tolerance. A post keeps its foot and its upper part
 // shifts sideways instead of leaving a floating gap.
 function separate(p,sides,token,ends){
  const v=geo.span(p),len=Math.hypot(...v)
  if(!len)return
  const upright=Math.abs(v[2])>.8*len
  for(let i=0;i<2;i++){
   const side=sides[i]
   const delta=upright?[(i===(v[2]>0?1:0))?.055:0,0,0]:v.map(d=>(i?.031:-.031)*d/len)
   change(side,[0,0,0],delta,v=>v)
   onSettle?.(token,side,delta,i,ends[i])
  }
 }
 function setEnds(p,a,b){
  p[13]=a||b?10+(a+3)*7+(b+3):0
  return p
 }
 // A crosscut must pass through a full section of the board.
 function clearCut(p,f){
  if(!p[12]||!(p[13]>=10))return true
  const length=Math.hypot(...geo.span(p))
  return geo.miters(p).every((step,i)=>!step||length*(i?1-f:f)>2*p[6]*Math.abs(geo.slope(step))+.001)
 }
 function canCut(t,cm,single){
  if(!t.built)return true
  if(single||!t.group)return clearCut(t.pose,cm/t.cm)
  const cut=geo.plane(t,cm)
  return parts(t).every(u=>{
   const {f}=cut(u.pose),n=Math.round(u.cm*f)
   return n<=0||n>=u.cm||clearCut(u.pose,f)
  })
 }
 // Clip the original lathe profile when cutting a turned rail.
 function section(p,from,to){
  const q=[...geo.at(p,from),...geo.at(p,to),...p.slice(6)]
  if(p[12]&&p[13]>=10){
   const [a,b]=geo.miters(p)
   setEnds(q,from===0?a:0,to===1?b:0)
  }
  if(!q[12]&&q[9]===-1)q[10]+=Math.hypot(...geo.span(p))*from
  return q
 }
 // A single-piece cut follows existing nails. An offset is relative to
 // the first member, so rebase it when that member gets a new centre.
 // Never infer a new connection across the saw line or an adjacent wall.
 function severOne(t,n,half,token,windowCut){
  const list=parts(t),make=build(token,t.born),p=t.pose,f=half?.5:n/t.cm
  const a=make(section(p,0,f),n),b=make(section(p,f,1),t.cm-n)
  a.hull=b.hull=t.hull
  if(t.stockCm!=null){a.stockCm=t.stockCm*n/t.cm;b.stockCm=t.stockCm-a.stockCm}
  // Bits 1 and 2 identify freshly sawn start and end caps. Only new
  // cuts use this rule. Historic action 15 keeps its original nail graph.
  // A second slice frees the section bounded by the two cuts, even if
  // the original automatic joint happened to be in its middle.
  if(windowCut){
   a.sawn=(t.sawn&1)|2
   b.sawn=(t.sawn&2)|1
  }
  const edges=[]
  for(const e of links(t)){
   if(e.a!==t&&e.b!==t){edges.push(e);continue}
   const point=jointPoint(e),side=geo.dot(geo.sub(point,geo.at(p,f)),geo.unit(geo.span(p)))
   const other=e.a===t?e.b:e.a
   for(const child of [a,b]){
    if(child.sawn===3)continue
    const edge=e.a===t?{a:child,b:other}:{a:other,b:child}
    // An automatic seam along a board continues on both surviving
    // lengths. A manually placed pin belongs only to its actual end.
    if(windowCut&&!e.offset){
     if(!geo.touching(pose(child),pose(other)))continue
    }else{
     if(child!==(side<0?a:b))continue
     edge.offset=geo.sub(point,geo.mid(edge.a.pose))
    }
    edges.push(edge)
   }
  }
  if(a.sawn===3)delete a.sawn
  if(b.sawn===3)delete b.sawn
  const rest=new Set(list.flatMap(u=>u===t?[a,b]:[u]))
  t.stage=4;t.group=null
  a.hinge=b.hinge=t.hinge
  regroup(rest,edges,token)
  // Show both lengths without shifting the wall or opening its seams.
  onSettle?.(token,[],[0,0,0],0,a)
  onSettle?.(token,[],[0,0,0],1,b)
 }
 function regroup(rest,edges,token){
  let index=0
  while(rest.size){
   const component=new Set([rest.values().next().value])
   for(const u of component){
    rest.delete(u)
    for(const e of edges){
     if(e.a===u)component.add(e.b)
     if(e.b===u)component.add(e.a)
    }
   }
   // A cut through a swinging door may release a piece of its leaf.
   // Disconnected leaves must never share mutable hinge coordinates.
   const hinges=new Map()
   for(const u of component){
    const hinge=u.hinge
    if(!hinge||component.size===1){u.hinge=null;continue}
    if(!hinges.has(hinge))hinges.set(hinge,{...hinge,ends:hinge.ends.slice()})
    u.hinge=hinges.get(hinge)
   }
   group([...component],token+index++,edges.filter(e=>component.has(e.a)))
  }
 }
 // A mill consumes one free stem or board. Both the preview and replay
 // use local section axes. Leave a 4 mm kerf between independent pieces.
 function workable(t){
  return t?.stage===3&&!t.group&&!t.rig&&!t.stock&&!t.board&&!t.hull&&!t.loose&&!t.hinge&&
   (!t.placed||t.pose[9]!==-1||!!t.pose[12])
 }
 // Use the same solid sections for the wheel preview and committed edit.
 // 0/1 trim the near/far end, 2 carves a half-depth seat, 3 hews a canoe.
 function carve(t,kind,value,setting){
  if(!workable(t)||!Number.isInteger(value))return
  const p=pose(t),r=p[6],length=Math.hypot(...geo.span(p))
  if(kind===0||kind===1){
   if(!p[12]||!value||Math.abs(value)>3)return
   const ends=geo.miters(p)
   if(ends[kind])return
   ends[kind]=value
   if(ends.reduce((n,k)=>n+2*r*Math.abs(geo.slope(k)),0)+.02>length)return
   return [setEnds(p.slice(),...ends)]
  }
  // Two complementary bevels share the same cut plane in board space.
  // Each piece has its own bounding length. The blade consumes 4 mm.
  if(kind===4){
   if(!p[12]||!Number.isInteger(setting)||!setting||Math.abs(setting)>3)return
   const [left,right]=geo.miters(p),run=r*Math.abs(geo.slope(setting))
   const station=value*length/t.cm
   if(station-run<.025+2*r*Math.abs(geo.slope(left))||
      length-station-run<.025+2*r*Math.abs(geo.slope(right)))return
   return [setEnds(section(p,0,(station+run-.002)/length),left,-setting),
           setEnds(section(p,(station-run+.002)/length,1),setting,right)]
  }
  if(p[12]&&p[13]>=10)return
  const {axes:[axis,side,up]}=geo.bounds(p),origin=p.slice(0,3)
  const point=(x,y,z)=>geo.add(origin,geo.add(geo.scale(axis,x),geo.add(geo.scale(side,y),geo.scale(up,z))))
  const board=(a,b,y,z,w,h)=>[...point(a,y,z),...point(b,y,z),w,p[7],4,...side,h]
  if(kind===2){
   const w=p[12]?r:r*.70,h=p[12]||w,center=value*length/t.cm
   const width=setting??20
   if(![10,20,30,40].includes(width))return
   const a=center-width/200,b=center+width/200
   if(a<.05||b>length-.05||h<.025)return
   return [board(0,a,0,0,w,h),board(a,b,0,-h/2,w,h/2),board(b,length,0,0,w,h)]
  }
  if(kind!==3||value!==0||p[12]||r<.4||length<2.399||length>6.001)return
  // Each facet fits inside the original circular cross section. End
  // the floor before each raked stem.
  const w=.78*r,lip=.13*r,low=-.51*r,high=.46*r,run=.66*r
  const hull=[board(run,length-run,0,low+lip/2,w,lip)]
  // The sides flare out lengthwise with the 30° rake of the stems.
  // Use their vertical axis as the miter width so the inside corners
  // stay closed up to the gunwales when viewed from above.
  const height=high-low-lip,rake=geo.slope(2),tip=run-height*rake
  const y=w-lip/2,z=high-height/2
  for(const sign of [-1,1]){
   const panel=[...point(tip,sign*y,z),...point(length-tip,sign*y,z),height/2,p[7],4,...up,lip/2]
   hull.push(setEnds(panel,-2,-2))
   const x=sign<0?0:length
   const stem=h=>point(x-sign*(run-h*rake-lip*Math.cos(Math.PI/6)/2),0,low+lip+h-lip/4)
   hull.push([...stem(-lip/2),...stem(height),w,p[7],4,...side,lip/2])
  }
  return hull
 }
 function carveStock(t,kind,value,token,setting){
  const shapes=carve(t,kind,value,setting)
  if(!shapes)return
  t.stage=4
  const make=build(token,t.born),list=shapes.map(p=>make(p))
  const total=list.reduce((n,u)=>n+u.cm,0)
  for(const u of list)u.stockCm=(t.stockCm??t.cm)*u.cm/total
  if(kind===4){
   for(const u of list)group([u])
  }else{
   if(kind===2)list[1].groove=true
   group(list,token)
  }
 }
 function canMill(t){
  return t?.stage===3&&!t.group&&!t.rig&&!t.stock&&!t.board&&!t.hull&&!t.loose&&!t.hinge&&
   t.cm>=10&&t.r>=.045&&!(t.placed&&t.pose[12]&&t.pose[13]>=10)&&(!t.placed||t.pose[9]!==-1||!!t.pose[12])
 }
 function mill(t,tool,option){
  if(!canMill(t)||![0,1,2].includes(tool)||![0,1].includes(option))return
  const p=pose(t),{axes:[,side,up]}=geo.bounds(p),r=p[6],thick=p[12]||0
  const pieces=[],width=thick?r:r*.70,height=thick||width
  function board(w,h,normal,d){
   const shift=geo.scale(normal,d)
   pieces.push([...geo.add(p.slice(0,3),shift),...geo.add(p.slice(3,6),shift),w,p[7],4,...side,h])
  }
  if(tool===0){
   const count=option+2,half=((thick?width:height)+.002)/count
   for(let i=0;i<count;i++){
    const delta=(2*i+1-count)*half
    if(thick)board(half-.002,height,side,delta)
    else board(width,half-.002,up,delta)
   }
  }else if(tool===1){
   const h=Math.min(width,height)*(thick?.94:1)*(option?.66:1)
   board(h,h,up,0)
  }else{
   const radius=(thick?Math.min(width,height):r)*(option?.48:.82)
   pieces.push([...p.slice(0,6),radius,p[7],4,-1,0,Math.hypot(...geo.span(p))])
  }
  return pieces
 }
 function millStock(t,tool,option,token){
  const pieces=mill(t,tool,option)
  if(!pieces)return
  t.stage=4
  const make=build(token,t.born)
  for(const p of pieces){
   const u=make(p,t.cm)
   u.stockCm=(t.stockCm??t.cm)/pieces.length
   group([u])
  }
 }
 function sever(t,cm,token,nudge){
  if(cm<=0||cm>=t.cm)return
  const cut=geo.plane(t,cm),sides=[[],[]],make=build(token,t.born)
  const previous=links(t),split=new Map()
  let ends
  for(const u of parts(t)){
   const p=u.pose,{f,side,reverse}=cut(p),n=Math.round(f*u.cm)
   if(n<1||n>=u.cm){sides[side].push(u);continue}
   const first=section(p,0,f),last=section(p,f,1)
   u.stage=4
   const a=make(first,n),b=make(last,u.cm-n)
   split.set(u,reverse?[b,a]:[a,b])
   if(u===t)ends=[a,b]
   a.hull=b.hull=u.hull
   if(u.stockCm!=null){a.stockCm=u.stockCm*n/u.cm;b.stockCm=u.stockCm-a.stockCm}
   sides[reverse].push(a)
   sides[1-reverse].push(b)
  }
  // Don't leave a mutable hinge shared by two independently movable halves.
  const hinges=new Map()
  for(const u of sides[1])if(u.hinge){
   const h=u.hinge
   if(!hinges.has(h))hinges.set(h,{...h,ends:h.ends.slice()})
   u.hinge=hinges.get(h)
  }
  const seams=sides.map((side,i)=>previous.map(({a,b,offset})=>{
    const u=split.get(a)?.[i]||a,v=split.get(b)?.[i]||b
    if(offset&&u!==a){
     const move=geo.sub(geo.mid(pose(u)),geo.mid(pose(a)))
     const delta=geo.sub(offset,move)
     offset=pin(u,delta.map(mm))?delta:undefined
    }
    return {a:u,b:v,offset}
   }))
  if(nudge&&ends)separate(t.pose,sides,token,ends)
  sides.forEach((side,i)=>{
   const keep=seams[i].filter(e=>side.includes(e.a)&&side.includes(e.b)&&geo.touching(pose(e.a),pose(e.b)))
   group(side,token+i,connections(side,keep))
  })
 }
 function change(list,origin,dest,rotate){
  for(const e of links(list[0]))if(e.offset&&list.includes(e.a))e.offset=rotate(e.offset)
  const apply=ps=>geo.transform(ps,origin,dest,rotate)
  const poses=apply(list.map(t=>t.pose))
  list.forEach((t,i)=>t.pose=poses[i])
  const hinges=new Set(list.map(t=>t.hinge).filter(Boolean))
  for(const h of hinges)h.ends=apply([h.ends])[0]
  for(const u of list)if(u.control&&u===u.item.list[u.control.ids[0]])u.control.axis=apply([u.control.axis])[0]
 }
 function move(poses,origin,args){
  const dest=args.slice(0,3).map(n=>n/1000)
  return geo.transform(poses,origin,dest,geo.rotation(...args.slice(3)))
 }
 // Standard stock is a 3 m log. Cut the longest lengths first, sharing
 // offcuts within a copy. A workbench recipe keeps its own stock yield
 // even when its parts are subsequently separated, cut or rejoined.
 function copyCost(t,single=false){
  const bins=[],lengths=[]
  let whole=0,recipe=0
  for(const u of single?[t]:parts(t)){
   if(u.stockCm!=null){recipe+=u.stockCm;continue}
   whole+=Math.floor(u.cm/300)
   if(u.cm%300)lengths.push(u.cm%300)
  }
  for(const n of lengths.sort((a,b)=>b-a)){
   const i=bins.findIndex(free=>free>=n)
   if(i<0)bins.push(300-n)
   else bins[i]-=n
  }
  return Math.max(1,whole+bins.length+Math.ceil((recipe-.000001)/300))
 }
 // Replay references the sample at this exact point in the ordered
 // journal. Later edits to either assembly never reach the other one.
 // One factory order is one replayable change. Preserve the source
 // objects and every internal fastener on each independent new side.
 function roomPlan(t,center,number){
  const list=parts(t)
  if(!t.built||t.rig||list.length*(number+1)>limit||list.some(u=>u.hinge||u.hull))return
  const poses=list.map(u=>u.pose),shape=geo.wallShape(poses)
  if(!shape||list.length<2||number!==(shape.b?1:3))return
  const layout=geo.square(shape,center,false)
  if(!layout||Math.hypot(...geo.sub(layout.center,center))>.005)return
  const sides=layout.turns.map(angle=>geo.transform(poses,center,center,geo.rotation(angle,0,0)))
  const rings=[poses,...sides],corners=[]
  for(let i=0;i<rings.length;i++){
   const p=rings[i],q=rings[(i+1)%rings.length]
   const pairs=[]
   for(let j=0;j<p.length;j++)for(let k=0;k<q.length;k++){
    if(Math.abs(p[j][2]-q[k][2])>.045||!geo.touching(p[j],q[k]))continue
    if(geo.touching(p[j],q[k],-.045))return
    pairs.push([j,k])
   }
   if(!pairs.length)return
   pairs.sort(([j],[k])=>p[j][2]-p[k][2])
   if(number===1){
    if(i)break
    const ends=[pairs[0],pairs.find(([j])=>Math.abs(geo.dot(geo.unit(geo.span(p[j])),geo.unit(geo.span(p[pairs[0][0]]))))<.05)]
    if(!ends[1])return
    for(const [j,k] of ends)corners.push([0,j,1,k])
   }else corners.push([i,pairs[0][0],(i+1)%rings.length,pairs[0][1]])
  }
  return {sides,corners,turns:layout.turns}
 }
 function completeRoom(t,v,token){
  const list=parts(t)
  if(v.length!==4||list.length!==v[0])return
  const layout=roomPlan(t,[v[2]/1000,v[3]/1000,0],v[1])
  if(!layout)return
  const make=build(token),edges=links(t).slice(),groups=[list]
  for(const poses of layout.sides){
   const copies=poses.map((p,i)=>{
    const u=make(p,list[i].cm)
    u.stockCm=list[i].stockCm
    return u
   })
   const map=new Map(list.map((u,i)=>[u,copies[i]]))
   const rotate=geo.rotation(layout.turns[groups.length-1],0,0)
   for(const {a,b,offset} of links(t))edges.push({a:map.get(a),b:map.get(b),offset:offset&&rotate(offset)})
   groups.push(copies)
  }
  for(const [i,j,k,l] of layout.corners)edges.push({a:groups[i][j],b:groups[k][l]})
  group(groups.flat(),token,edges)
 }
 // A copied frame keeps its own joints. Find the wall by contact at the
 // selected span, independent of which copy or end the player picked.
 function wallRows(t){
  const {mid,span,unit,dot,sub,cross,scale,bounds}=geo
  const eligible=u=>u?.stage===3&&u.placed&&!u.loose&&!u.stock&&!u.hinge&&!u.rack&&!u.rig&&
   !u.board&&!u.hull&&!u.groove&&(!u.item||['sawn','wallKit','windowKit'].includes(u.item.key))
  if(!eligible(t)||t.cm<164)return
  const p=t.pose,along=unit(span(p)),origin=mid(p)
  if(Math.abs(along[2])>.45)return
  const axes=bounds(p).axes
  let up=Math.abs(axes[1][2])>Math.abs(axes[2][2])?axes[1]:axes[2]
  if(up[2]<0)up=scale(up,-1)
  const parallel=[],near=[]
  let closest=Infinity
  for(const u of beams.values()){
   const q=u.pose
   if(u.stage!==3||!q||Math.abs(q[0]-origin[0])>32||Math.abs(q[1]-origin[1])>32)continue
   near.push(u)
   if(!eligible(u)||!!q[12]!==!!p[12]||Math.abs(dot(unit(span(q)),along))<.99995)continue
   const d=sub(mid(q),origin),x=dot(d,along),len=dot(span(q),along)
   if(Math.abs(x)>=Math.abs(len)*.5-.01)continue
   parallel.push({u,d,x,len})
   // A round log has no preferred roll. Its neighbour defines wall lean.
   if(!p[12]&&u!==t){
    const rise=sub(d,scale(along,x)),gap=Math.hypot(...rise)
    if(gap<closest&&Math.abs(gap-p[6]-q[6])<.04&&Math.abs(rise[2])>.8*gap){
     closest=gap;up=scale(rise,Math.sign(rise[2])/gap)
    }
   }
  }
  const side=cross(up,along),rows=[]
  for(const row of parallel){
   if(Math.abs(dot(row.d,side))>.036)continue
   const box=bounds(row.u.pose)
   if(p[12]&&Math.max(...box.axes.slice(1).map(a=>Math.abs(dot(a,up))))<.99995)continue
   const z=dot(row.d,up),r=box.extent(up)
   rows.push({...row,bottom:z-r,top:z+r})
  }
  rows.sort((a,b)=>a.bottom-b.bottom)
  let i=rows.findIndex(r=>r.u===t),j=i
  if(i<0)return
  const meets=(a,b)=>Math.abs(a.top-b.bottom)<=(p[12]?.006:.055)
  while(i>0&&meets(rows[i-1],rows[i]))i--
  while(j+1<rows.length&&meets(rows[j],rows[j+1]))j++
  if(j-i<2)return
  return {rows:rows.slice(i,j+1),along,near}
 }
 function opening(t,kind,offset=0,lift=0,wall=wallRows(t)){
  if(!wall)return
  const {rows,along,near}=wall,window=kind==='window',width=window?1.28:1.54
  const floor=rows[0].bottom
  let start=0,end=0
  if(window){
   // Match the window kit, rounding to whole courses. Always leave a
   // solid sill and header, even on a short wall.
   start=1
   while(start<rows.length-2&&rows[start+1].bottom-floor<=.721)start++
   start+=lift
   if(start<1||start>=rows.length-1)return
   end=start
   while(end<rows.length-1&&rows[end-1].top-rows[start].bottom<1.079)end++
  }else{
   while(end<rows.length){
    const h=rows[end].bottom-floor
    if(h>=2.319||end===rows.length-1&&h>=1.919)break
    end++
   }
  }
  const height=rows[end-1].top-rows[start].bottom
  if(height<(window?.72:1.92)-.001||height>(window?1.65:2.85)||end-start>limit)return
  const cut=rows.slice(start,end),counts=new Map()
  let left=-Infinity,right=Infinity
  for(const {u,x,len} of cut){
   if(u.group){
    const n=(counts.get(u.group)||u.group.size)+1
    if(n>limit)return
    counts.set(u.group,n)
   }
   // Both jambs must clear the deepest edge of each outer miter.
   const [a,b]=geo.miters(u.pose).map(k=>2*u.pose[6]*Math.abs(geo.slope(k)))
   left=Math.max(left,x-Math.abs(len)/2+(len>0?a:b))
   right=Math.min(right,x+Math.abs(len)/2-(len>0?b:a))
  }
  const range=Math.floor((right-left-width-.36)*50+.0001)
  if(Math.abs(offset)>range)return
  const center=(left+right)/2+offset/100
  const sections=cut.map(({u,x,len})=>{
   const p=u.pose
   const [a,b]=[-width/2,width/2].map(k=>.5+(center+k-x)/len).sort((a,b)=>a-b)
   return {u,pose:p,group:u.group,removed:section(p,a,b),ends:[section(p,0,a),section(p,b,1)]}
  })
  const removed=new Set(cut.map(r=>r.u))
  const blocked=near.some(u=>{
   if(removed.has(u))return false
   const q=u.pose,r=q[6]+(q[12]||0)
   return sections.some(({removed:p})=>{
    const margin=r+p[6]+(p[12]||0)
    for(let i=0;i<3;i++)if(Math.min(q[i],q[i+3])>Math.max(p[i],p[i+3])+margin||
     Math.min(p[i],p[i+3])>Math.max(q[i],q[i+3])+margin)return false
    return geo.touching(p,q,-.004)
   })
  })
  const payload=[31,+window,offset,lift,...cut.flatMap(r=>r.u.ids)]
  return {sections,range,along,width,height,lift,blocked,payload,poses:sections.map(s=>s.removed)}
 }
 // Find a clear, upright bay for a door on the walker's storey. It is
 // measured from the wood itself, so sawn walls, posts and doorways cut
 // before doors were fitted all count. Bounds are local to the wall.
 function doorways(x,y,feet,ground,reach=7,skip){
  const {mid,span,unit,dot,bounds}=geo,near=[],edges=[]
  for(const u of beams.values()){
   const p=u.pose
   if(u.stage!==3||!u.placed||u.loose||u.board||u.rig||!p||skip?.has(u)||
      Math.min(p[0],p[3])>x+reach+2||Math.max(p[0],p[3])<x-reach-2||
      Math.min(p[1],p[4])>y+reach+2||Math.max(p[1],p[4])<y-reach-2||
      Math.min(p[2],p[5])>feet+5||Math.max(p[2],p[5])<feet-1)continue
   const box=bounds(p),r=box.extent([0,0,1])
   near.push({u,box})
   // Knee to chest height sets the sides. Hinged leaves are not jambs.
   if(u.hinge||u.control||box.center[2]-r>feet+1.5||box.center[2]+r<feet+.6)continue
   const axis=unit(span(p))
   if(Math.abs(axis[2])<.1)edges.push({p:p.slice(0,3),n:unit([-axis[0],-axis[1],0]),axis:geo.scale(axis,-1)},{p:p.slice(3,6),n:unit([axis[0],axis[1],0]),axis})
   else if(Math.abs(axis[2])>.998)edges.push({p:mid(p),box})
  }
  // The two halves of a cut wall can settle apart on sloping ground.
  const found=[]
  for(let i=0;i<edges.length;i++)for(let j=i+1;j<edges.length;j++){
   const a=edges[i],b=edges[j],dx=b.p[0]-a.p[0],dy=b.p[1]-a.p[1],d=Math.hypot(dx,dy)
   if(d<1.05||d>2.9||a.n&&b.n&&Math.abs(a.p[2]-b.p[2])>.3)continue
   const line=[dx/d,dy/d,0]
   if(a.n&&dot(a.n,line)<.998||b.n&&dot(b.n,line)>-.998)continue
   const along=a.n||(b.n?b.n.map(v=>-v):line)
   const left=a.box?.extent(along)||0,right=b.box?.extent(along)||0
   if(d-left-right<1.09||d-left-right>2.12)continue
   const s=(left+d-right)/2,cx=a.p[0]+line[0]*s,cy=a.p[1]+line[1]*s
   if(Math.hypot(cx-x,cy-y)>reach||found.some(q=>Math.hypot(q.x-cx,q.y-cy)<.12))continue
   const bay=doorBay(cx,cy,a.axis||(b.axis?b.axis.map(v=>-v):along),near,feet,ground)
   if(bay)found.push(bay)
  }
  return found
 }
 // Heights here follow the wall's own lean, measured from the walker's feet.
 function doorBay(cx,cy,along,near,feet,ground){
  const {dot,add,scale}=geo,side=geo.unit([-along[1],along[0],0]),up=geo.cross(along,side),origin=[cx,cy,feet]
  const pieces=[]
  for(const {u,box} of near){
   const c=geo.sub(box.center,origin),across=dot(c,side)
   if(Math.abs(across)-box.extent(side)>.075)continue
   const a=dot(c,along),r=box.extent(along)
   if(a-r>1.6||a+r<-1.6)continue
   const z=dot(c,up),h=box.extent(up)
   pieces.push({u,a,lo:a-r,hi:a+r,low:z-h,high:z+h})
  }
  // Wood across the middle is a sill, a lintel or something in the way.
  const over=pieces.filter(q=>q.lo<.35&&q.hi>-.35),sides=pieces.filter(q=>!over.includes(q))
  let left=-Infinity,right=Infinity,base=-Infinity,top=Infinity,wall
  for(let i=0;i<=6;i++)for(const j of [-.08,.08]){
   const p=add(origin,add(scale(along,-.75+i*.25),scale(side,j)))
   base=Math.max(base,(ground(p[0],p[1])-p[2])*up[2])
  }
  for(const q of over)if(q.high<base+.5)base=Math.max(base,q.high)
  if(Math.abs(base)>.6)return
  for(const q of over)if(q.high>base+.005)top=Math.min(top,q.low)
  const level=Math.min(top,base+2.9)-.02
  for(const q of sides){
   if(q.high<base+.05||q.low>level)continue
   if(q.a<0){if(q.hi>left){left=q.hi;wall=q.u}}else right=Math.min(right,q.lo)
  }
  if(!Number.isFinite(right-left))return
  if(top===Infinity){
   // An open-topped cut ends level with the lower of its two sides.
   const height=sign=>Math.max(...sides.filter(q=>q.a*sign>0&&(sign<0?q.hi>left-.05:q.lo<right+.05)).map(q=>q.high))
   top=Math.min(height(-1),height(1))
   if(top-base<1.9||top-base>2.9)top=base+2.32
  }
  const height=Math.min(2.9,top-base),width=right-left
  if(height<1.9||width<1.09||width>2.1)return
  const [x,y,z]=add(origin,add(scale(along,(left+right)/2),scale(up,base)))
  return {x,y,z,height,width,along,up,wall}
 }
 // Re-plan in journal order and require the exact previewed row IDs.
 // Never bind separate copies together just because the saw crossed both.
 function cutOpening(t,v,token){
  if(![0,1].includes(v[0])||!v[0]&&v[2]||v.length<5||v.length>3+2*limit)return
  const plan=opening(t,v[0]?'window':'door',v[1],v[2])
  if(!plan||plan.blocked||plan.payload.length!==v.length+1||v.some((n,i)=>n!==plan.payload[i+1]))return
  const make=build(token,t.born),replaced=new Map(),groups=new Set()
  for(const {u,ends} of plan.sections){
   if(u.group)groups.add(u.group)
   replaced.set(u,ends.map(p=>{
    const part=make(p)
    part.built=true
    if(u.stockCm!=null)part.stockCm=u.stockCm*part.cm/u.cm
    return part
   }))
  }
  for(const group of groups){
   const result=[...group].flatMap(u=>replaced.get(u)||[u]),edges=[]
   for(const e of group.joints){
    if(!replaced.has(e.a)&&!replaced.has(e.b)){edges.push(e);continue}
    const pin=e.offset&&jointPoint(e)
    const surviving=u=>{
     if(!replaced.has(u))return [u]
     const ends=replaced.get(u)
     if(!pin)return ends
     const axis=geo.unit(geo.span(u.pose))
     return ends.filter(p=>Math.abs(geo.dot(geo.sub(pin,geo.mid(p.pose)),axis))<=Math.hypot(...geo.span(p.pose))/2+.001)
    }
    for(const a of surviving(e.a))for(const b of surviving(e.b)){
     if(pin)edges.push({a,b,offset:geo.sub(pin,geo.mid(a.pose))})
     else if(geo.touching(a.pose,b.pose))edges.push({a,b})
    }
   }
   regroup(new Set(result),edges,token)
  }
  for(const u of replaced.keys()){u.stage=4;u.group=null}
 }
 // Legacy action 10 must reproduce its original group and piece IDs.
 // A door is a pair of cuts through one contiguous stack. Work in the
 // wall's local axes so reversing a log never swaps it with another wall.
 function doorway(t,offset=0){
  if(!t.group||!t.built||t.rig||t.hinge||t.pose[12]||t.cm<190)return
  const {mid,span,unit,dot,sub,cross,at}=geo
  const along=unit(span(t.pose)),side=cross([0,0,1],along),origin=mid(t.pose)
  if(Math.abs(along[2])>.005)return
  const rows=[]
  for(const u of t.group){
   const p=u.pose,m=mid(p)
   if(u.hinge||p[12]||u.cm<190||Math.abs(dot(unit(span(p)),along))<.99995||
    Math.abs(dot(sub(m,origin),side))>.036||Math.abs(p[2]-p[5])>.015)continue
   rows.push({u,z:m[2],r:p[6],x:dot(sub(m,origin),along)})
  }
  rows.sort((a,b)=>a.z-b.z)
  if(rows.length<5)return
  const floor=rows[0].z-rows[0].r,cut=[]
  let top=floor,left=-Infinity,right=Infinity
  for(const row of rows){
   const {z,r,x,u}=row
   // Keep a lintel when possible. Never climb into a roof course.
   if(top-floor>=2.32||row===rows.at(-1)&&top-floor>=1.92)break
   if(Math.abs(z-r-top)>.055||z+r-floor>2.85)return
   top=z+r
   const half=Math.hypot(...span(u.pose))*.5
   left=Math.max(left,x-half);right=Math.min(right,x+half)
   cut.push(row)
  }
  if(top-floor<1.92||right-left<1.9||cut.length+t.group.size>limit)return
  const range=Math.floor((right-left-1.90)*50),center=(left+right)/2+offset/100
  if(Math.abs(offset)>range)return
  const sections=cut.map(({u,x})=>{
   const p=u.pose,d=dot(span(p),along)
   const fractions=[-.77,.77].map(k=>.5+(center+k-x)/d).sort((a,b)=>a-b)
   const [a,b]=fractions
   return {u,removed:section(p,a,b),ends:[section(p,0,a),section(p,b,1)]}
  })
  // Reject any crossing beam, hinge or other wall already inside the gap.
  const keep=parts(t).filter(u=>!sections.some(s=>s.u===u))
  if(keep.some(u=>sections.some(s=>geo.touching(s.removed,u.pose,-.045))))return
  return {sections,range,along,height:top-floor,poses:sections.map(s=>s.removed)}
 }
 function openWall(t,v,token){
  if(v.length!==3||v[0]!==t.group?.size)return
  const plan=doorway(t,v[1])
  if(!plan||plan.sections.length!==v[2])return
  const make=build(token,t.born),edges=links(t),replaced=new Map()
  for(const {u,ends} of plan.sections){
   const pieces=ends.map(p=>{
    const part=make(p)
    if(u.stockCm!=null)part.stockCm=u.stockCm*part.cm/u.cm
    return part
   })
   replaced.set(u,pieces)
  }
  const result=parts(t).flatMap(u=>replaced.get(u)||[u]),joints=[]
  for(const edge of edges){
   const {a,b}=edge
   if(!replaced.has(a)&&!replaced.has(b)){joints.push(edge);continue}
   for(const u of replaced.get(a)||[a])for(const w of replaced.get(b)||[b])
    if(geo.touching(u.pose,w.pose))joints.push({a:u,b:w})
  }
  for(const u of replaced.keys()){u.stage=4;u.group=null}
  const patched=connections(result,joints)
  // Keep existing loops, including both corner fasteners of a closed room.
  for(const edge of patched)if(!joints.some(j=>j.a===edge.a&&j.b===edge.b))joints.push(edge)
  group(result,token,joints)
 }
 // Use the four level top rails, independent of where the player looks.
 // The span runs between wall centres, with symmetric eaves on both ends.
 function roof(t){
  if(!t.group||!t.built||t.rig||t.group.size<8)return
  const {mid,span,unit,dot,add,sub,cross,scale}=geo
  const list=parts(t),height=Math.max(...list.map(u=>Math.max(u.pose[2],u.pose[5])+u.pose[6]))
  const rails=list.filter(u=>Math.abs(mid(u.pose)[2]+u.pose[6]-height)<.032)
  if(rails.length!==4||rails.some(u=>u.hinge||u.pose[12]||Math.abs(span(u.pose)[2])>.012))return
  const p=(rails.find(u=>Math.abs(dot(unit(span(u.pose)),unit(span(t.pose))))>.9999)||rails[0]).pose,r=p[6],up=[0,0,1],a=unit([...span(p).slice(0,2),0]),b=cross(up,a)
  const base=mid(p),axis=u=>unit(span(u.pose))
  const ends=(dir,n)=>rails.filter(u=>Math.abs(dot(axis(u),dir))>.9999)
   .map(u=>dot(sub(mid(u.pose),base),n)).sort((a,b)=>a-b)
  const x=ends(b,a),y=ends(a,b)
  if(x.length!==2||y.length!==2||r<.06)return
  const len=x[1]-x[0],width=y[1]-y[0]
  if(len<1||len>3.4||width<1||width>3.4)return
  for(const u of rails){
   const q=u.pose,dir=Math.abs(dot(axis(u),a))>.99
   const [lo,hi]=dir?x:y,n=dir?a:b
   const center=dot(sub(mid(q),base),n),half=Math.hypot(...span(q))*.5
   if(Math.abs(center-half-lo)>r+.055||Math.abs(center+half-hi)>r+.055)return
  }
  const n=Math.ceil((width+2*r-.001)/(2*r))
  if(n+t.group.size>limit)return
  const poses=[]
  for(let i=0;i<n;i++){
   const point=add(base,scale(b,(y[0]+y[1])/2+(2*i+1-n)*r))
   point[2]=height+r
   poses.push([...add(point,scale(a,x[0])),...add(point,scale(a,x[1])),r,p[7],4])
  }
  return {poses,cost:n}
 }
 function coverRoom(t,v,token){
  if(v.length!==2||v[0]!==t.group?.size)return
  const plan=roof(t)
  if(!plan||plan.cost!==v[1])return
  const make=build(token),sheets=plan.poses.map(p=>make(p))
  const edges=links(t).slice()
  for(let i=1;i<sheets.length;i++)edges.push({a:sheets[i-1],b:sheets[i]})
  for(const a of [sheets[0],sheets.at(-1)]){
   const b=parts(t).find(u=>geo.touching(a.pose,u.pose))
   if(b)edges.push({a,b})
  }
  group([...parts(t),...sheets],token,edges)
 }
 // A loaded log is a normal physical member with its own address.
 // A detached or cut log no longer occupies a slot or yields inventory.
 function rackState(t){
  const rack=t?.rack
  if(!rack)return
  const root=rack[0],g=root.group
  if(!g||!rack.every(u=>u.stage===3&&g.has(u)))return
  const loads=[...g].filter(u=>u.rack===rack&&u.bay!=null)
  const capacity=rack.length===20?48:12
  const taken=new Set(loads.map(u=>u.bay))
  let slot=0
  while(taken.has(slot))slot++
  return {root,loads,capacity,slot:slot<capacity?slot:null}
 }
 function cargoPose(root,slot,bark,len=3,r=.18){
  const p=root.pose,along=geo.unit(geo.span(p)),side=p.slice(9,12),up=geo.cross(along,side)
  let offset=(slot%4-1.5)*.32,height=.215+Math.floor(slot/4)*.32
  if(root.rack.length===20){
   // Place the unchanged cylinder against the lowest available support.
   // Work in the slat frame so tilted and relocated racks stack the same.
   const occupied=[]
   for(const t of root.group)if(t.rack===root.rack&&t.bay!=null){
    const d=geo.sub(geo.mid(t.pose),geo.mid(p))
    occupied.push([geo.dot(d,side),geo.dot(d,up),t.r])
   }
   height=Infinity
   for(let j=0;j<8;j++){
    const u=(j-3.5)*.36
    if(Math.abs(u)+r>1.46)continue
    let z=.055+r
    for(const [x,h,radius] of occupied){
     const overlap=(radius+r)**2-(u-x)**2
     if(overlap>1e-7)z=Math.max(z,h+Math.sqrt(overlap))
    }
    if(z<height-.0001){offset=u;height=z}
   }
   if(height+r>2.35)return
  }else r=.16
  const mid=geo.add(geo.mid(p),geo.add(geo.scale(side,offset),geo.scale(up,height)))
  const half=geo.scale(along,len/2)
  return [...geo.sub(mid,half),...geo.add(mid,half),r,bark,4]
 }
 function transfer(t,action,v,token){
  const state=rackState(t)
  if(!state||t!==state.root)return
  const {slot,loads,capacity}=state
  if(action===22){
   if(v.length!==2)return
   const log=lookup(v)
   if(!log||!loads.includes(log))return
   const rest=parts(t).filter(u=>u!==log)
   group(rest,token,links(t).filter(e=>e.a!==log&&e.b!==log))
   log.group=null;delete log.rack;delete log.bay
   if(!log.timber)log.stage=4
   return log
  }
  // Pack logs use the original [slot,bark] operation. Physical logs
  // either reference a live piece or carry the measurements of a kit.
  if(v[0]!==slot||t.group.size>=limit||v.length<2||v.length>4||v.length>2&&capacity!==48)return
  const src=v.length===3?lookup(v.slice(1)):null
  if(v.length===3&&(!src||src.group||src.item||src.rig||src.stock||src.board||src.loose||src.rack||pose(src)[12]))return
  const bark=src?src.bark:v[1],cm=src?src.cm:v.length===4?v[2]:300
  const r=src?src.r:v.length===4?v[3]/1e6:.18
  if(bark<0||bark>0xffffff||cm<=0||cm>2047||!(r>0&&r<=.64))return
  const p=cargoPose(t,slot,bark,cm/100,r)
  if(!p)return
  for(const u of beams.values())if(u!==src&&u.stage===3&&u.rack!==t.rack&&geo.touching(p,u.pose,-.015))return
  const log=src?adopt(src,center(src)):build(token)(p,cm)
  log.pose=p;log.rack=t.rack;log.bay=slot;log.timber=v.length>2
  group([...parts(t),log],token,[...links(t),{a:t,b:log}])
  return log
 }
 // Grow from the selected piece through physical contacts only. Capture
 // the exact addresses so late joins never depend on somebody's camera.
 function cluster(first,candidates){
  const can=t=>t?.stage===3&&t.placed&&!t.stock&&!t.rig&&!t.board&&!t.loose
  if(!can(first))return
  const remaining=new Set(candidates.filter(can))
  const members=[],seams=[],edges=[],heads=[]
  function include(t){
   const group=parts(t)
   if(group.length+members.length>limit||!group.every(can))return false
   members.push(...group);edges.push(...links(t));heads.push(t)
   for(const u of group)remaining.delete(u)
   return true
  }
  if(!include(first))return
  for(const a of members){
   const p=a.pose,m=geo.mid(p),r=.5*Math.hypot(...geo.span(p))+p[6]+.08
   for(const b of remaining){
    const q=b.pose
    if(Math.hypot(...geo.sub(m,geo.mid(q)))>r+.5*Math.hypot(...geo.span(q))+q[6]||!geo.touching(p,q))continue
    if(!include(b))return {problem:'Too many pieces · Join smaller groups'}
    seams.push({a,b})
   }
  }
  if(!seams.length)return
  return {members,heads,seams,edges,payload:[24,members.length,...heads.slice(1).flatMap(u=>u.ids)]}
 }
 function bindCluster(t,v,token){
  const candidates=[]
  for(let i=1;i<v.length;i+=2){
   const u=lookup(v.slice(i,i+2))
   if(!u)return
   candidates.push(...parts(u))
  }
  const plan=cluster(t,candidates)
  if(!plan?.members||plan.members.length!==v[0]||plan.heads.length!==1+(v.length-1)/2)return
  group(plan.members,token,[...plan.edges,...plan.seams])
 }
 function canCopy(t){
  return !t.rig&&(t.built||t.placed&&!t.stock&&!t.board&&!t.loose)
 }
 function duplicate(t,v,token,single=false){
  const list=single?[t]:parts(t)
  if(!canCopy(t)||v.length!==7||v[6]!==list.length||list.length>limit)return
  const dest=v.slice(0,3).map(n=>n/1000),origin=geo.mid(t.pose)
  const rotate=geo.rotation(...v.slice(3,6).map(n=>n/1000))
  const place=p=>geo.transform([p],origin,dest,rotate)[0]
  const make=build(token),hinges=new Map()
  const copies=list.map(u=>{
   const q=make(place(u.pose),u.cm)
   q.stockCm=u.stockCm;q.hull=u.hull;q.groove=u.groove
   const h=!single&&u.hinge
   if(h){
    if(!hinges.has(h))hinges.set(h,{...h,ends:place(h.ends)})
    q.hinge=hinges.get(h)
   }
   return q
  })
  const copy=new Map(list.map((u,i)=>[u,copies[i]]))
  if(!single)for(const item of new Set(list.map(t=>t.item).filter(Boolean)))copyOutfit(item,copy,place)
  if(!single)for(const u of list){
   if(!u.rack||u!==u.rack[0]||!u.rack.every(t=>copy.has(t)))continue
   const rack=u.rack.map(t=>copy.get(t))
   for(const t of list)if(t.rack===u.rack)Object.assign(copy.get(t),{rack,bay:t.bay,timber:t.timber})
  }
  group(copies,token,single?[]:links(t).map(({a,b,offset})=>({a:copy.get(a),b:copy.get(b),offset:offset&&rotate(offset)})))
 }
 // One ordered edit fits the rail and records both actual seams. Build and
 // replay both derive the inside faces from the same two addressed posts.
 function isPost(u){
  // A level wall can have a small lean after it settles on a slope.
  // Intersect each post at the rail's height, including reversed posts.
  return u?.stage===3&&u.placed&&!u.stock&&!u.loose&&!u.board&&!u.rig&&!u.hinge&&geo.postAxis(geo.unit(geo.span(u.pose)))
 }
 function postFit(a,b,level,t,stock,legacy=false){
  if(!a||!b||a===b||t&&(t.group||t.hinge||t.rig||t.board||t===a||t===b))return
  if(!isPost(a)||!isPost(b))return
  const same=a.group&&a.group===b.group
  const raw=t?pose(t):stock
  if(raw[12]&&raw[13]>=10)return
  const r=raw[6],h=raw[12]||r,cm=t?t.cm:Math.round(100*Math.hypot(...geo.span(raw)))
  const low=p=>Math.min(p[2],p[5]),high=p=>Math.max(p[2],p[5])
  const bottom=Math.max(low(a.pose),low(b.pose))+h,top=Math.min(high(a.pose),high(b.pose))-h
  if(top<bottom||level<bottom-.001||level>top+.001)return
  const x=geo.postAt(a.pose,level),y=geo.postAt(b.pose,level),n=geo.unit(geo.sub(y,x))
  const first=geo.add(x,geo.scale(n,geo.postRadius(a.pose,n)))
  const last=geo.sub(y,geo.scale(n,geo.postRadius(b.pose,n)))
  const gap=geo.dot(geo.sub(last,first),n)
  if(gap<.1||gap>20.47)return
  // Valid v92 saves keep their original 80–120% fit. New mismatches
  // retain their stock length. Never manufacture a joint across air.
  if(legacy&&(cm<80*gap-.001||cm>120*gap+.001))return
  const short=!legacy&&cm<90*gap-.001,over=!legacy&&cm>110*gap+.001
  if(parts(a).length+(same||short?0:parts(b).length)>=limit)return
  const length=over||short?cm/100:gap
  const start=over?geo.add(first,geo.scale(n,(gap-length)/2)):first
  const rail=[...start,...geo.add(start,geo.scale(n,length)),r,raw[7],4]
  if(raw[12])rail.push(-n[1],n[0],0,h)
  if(!geo.touching(rail,a.pose,.003)||!short&&!geo.touching(rail,b.pose,.003))return
  return {rail,gap,same,length,short,over,first,last}
 }
 // Fit a single stack of parallel courses. Keep the vertical spacing,
 // bark, cut identities and order. Never flatten an L, roof or truss.
 const wallKind=geo.recipes.findIndex(([key])=>key==='wallKit')+1
 function wallPanel(t,bark){
  let list
  if(t?.group)list=parts(t)
  else if(Number.isInteger(bark)&&bark>=0&&bark<=0xffffff){
   list=geo.pattern(wallKind,3,.18,bark).map(pose=>({pose,placed:true,cm:300}))
   t=list[0]
  }else return
  const base=geo.mid(t.pose),axis=geo.unit(geo.span(t.pose))
  const length=Math.hypot(...geo.span(t.pose))
  if(length<.45||Math.abs(axis[2])>.08)return
  const side=geo.unit([-axis[1],axis[0],0]),up=geo.cross(axis,side)
  let lo=Infinity,hi=-Infinity
  const offsets=[]
  for(const u of list){
   if(u.stock||!u.placed||u.rig||u.hinge||u.board||u.rack)return
   const p=u.pose,d=geo.sub(geo.mid(p),base),dir=geo.unit(geo.span(p))
   if(Math.abs(geo.dot(axis,dir))<.998||Math.abs(geo.dot(side,d))>.08||
    Math.abs(geo.dot(axis,d))>.09||Math.abs(Math.hypot(...geo.span(p))-length)>.12)return
   const z=geo.dot(up,d),h=geo.bounds(p).extent(up)
   offsets.push(z);lo=Math.min(lo,z-h);hi=Math.max(hi,z+h)
  }
  if(hi-lo<.25)return
  return {list,axis,side,up,length,lo,hi,offsets}
 }
 function wallFit(panel,a,b,base,follow=true){
  if(!panel||!isPost(a)||!isPost(b)||a===b||a.group?.has(panel.list[0])||b.group?.has(panel.list[0]))return
  const {list,axis,side,up,length,lo,offsets}=panel
  const posts=[...new Set([...parts(a),...parts(b)])]
  if(list.length+posts.length>limit)return
  const at=geo.postAt
  const bottom=p=>Math.min(p[2],p[5]),top=p=>Math.max(p[2],p[5])
  const dir=geo.unit(geo.sub(at(b.pose,base),at(a.pose,base)))
  const step=geo.courseStep(dir,[a.pose,b.pose])
  const tilted=follow&&step[2]<1-1e-8,lowest=Math.min(...offsets)
  const across=tilted?geo.unit(geo.cross(step,dir)):[-dir[1],dir[0],0]
  const normal=geo.cross(dir,across)
  const rotate=v=>geo.add(geo.add(geo.scale(dir,geo.dot(axis,v)),geo.scale(across,geo.dot(side,v))),geo.scale(normal,geo.dot(up,v)))
  const poses=[]
  for(let i=0;i<list.length;i++){
   const src=list[i].pose
   // Keep the bottom log clear of the sill, then measure along the wall.
   const z=base+offsets[i]-lo+(tilted?(offsets[i]-lowest)*(step[2]-1):0)
   if(z<Math.max(bottom(a.pose),bottom(b.pose))-.01||z>Math.min(top(a.pose),top(b.pose))+.01)return
   const l=at(a.pose,z),r=at(b.pose,z),n=geo.unit(geo.sub(r,l))
   const x=geo.add(l,geo.scale(n,geo.postRadius(a.pose,n)))
   const y=geo.sub(r,geo.scale(n,geo.postRadius(b.pose,n)))
   const gap=geo.dot(n,geo.sub(y,x))
   if(gap<.2||gap>20.47||Math.abs(length-gap)>gap*.15+.001)return
   const forward=geo.dot(axis,geo.span(src))>0
   const p=[...(forward?x:y),...(forward?y:x),...src.slice(6)]
   if(src[12])p.splice(9,3,...rotate(src.slice(9,12)))
   poses.push(p)
  }
  return {poses,posts,rotate,tilted}
 }
 // Only the exposed ends of a stack may stretch. Work from the rounded
 // rigid move in the journal, so the ghost and a replay share the same tip.
 function fitEnds(t,post,args){
  if(!t?.group||!isPost(post)||t.group.has(post)||t.group.size+(post.group?.size||1)>limit)return
  const list=parts(t)
  if(list.some(u=>!u.placed||u.rig||u.hinge||u.stock||u.board||u.rack||u.loose))return
  const turn=geo.rotation(...args.slice(3).map(n=>n/1000))
  const dest=args.slice(0,3).map(n=>n/1000),origin=geo.mid(t.pose)
  const poses=geo.transform(list.map(u=>u.pose),origin,dest,turn)
  const pole=post.pose
  const hits=[]
  for(const [i,p] of poses.entries()){
   const length=Math.hypot(...geo.span(p))
   if(length<.45||Math.abs(p[5]-p[2])>.035)continue
   for(const end of [0,1]){
    const tip=geo.at(p,end),along=geo.unit(geo.sub(tip,geo.at(p,1-end)))
    const fraction=(tip[2]-pole[2])/(pole[5]-pole[2])
    if(fraction<0||fraction>1)continue
    const center=geo.at(pole,fraction),delta=geo.sub(center,tip)
    const offset=Math.abs(delta[0]*along[1]-delta[1]*along[0])
    if(offset>Math.min(.12,pole[6]*.7,p[6]*.9))continue
    const radius=geo.postRadius(pole,along)
    const gap=geo.dot(along,delta)-radius
    if(gap<.002||gap>Math.min(.38,.15*length)||length+gap>20.47)continue
    // Keep the far end and the course elevation exactly where they were.
    const q=p.slice()
    q[end*3]+=along[0]*gap;q[end*3+1]+=along[1]*gap
    if(!geo.touching(q,pole,.008))continue
    hits.push({i,q,along,tip,gap})
   }
  }
  if(hits.length<2)return
  const first=hits[0]
  // A roof or a second wall at the same corner is not another course.
  const rows=hits.filter(a=>geo.dot(a.along,first.along)>.998&&Math.hypot(a.tip[0]-first.tip[0],a.tip[1]-first.tip[1])<.12)
  if(!rows.some(a=>Math.abs(a.tip[2]-first.tip[2])>.08))return
  for(const {i,q} of rows)poses[i]=q
  for(const other of beams.values()){
   if(other===post||t.group.has(other)||other.stage!==3)continue
   if(Math.abs(other.pose[0]-pole[0])>43||Math.abs(other.pose[1]-pole[1])>43)continue
   if(rows.some(({q})=>geo.touching(q,other.pose,-.035)))return
  }
  return {poses,rows,turn,gap:Math.max(...rows.map(a=>a.gap))}
 }
 function extendStack(t,v,token){
  if(v.length!==10||t?.group?.size!==v[8])return
  const post=lookup(v.slice(6,8)),fit=fitEnds(t,post,v.slice(0,6))
  if(!fit||fit.rows.length!==v[9])return
  const list=parts(t)
  for(const edge of links(t))if(edge.offset)edge.offset=fit.turn(edge.offset)
  for(const [i,u] of list.entries())u.pose=fit.poses[i]
  for(const {i,q} of fit.rows){
   const u=list[i]
   u.stockCm??=u.cm
   u.cm=Math.round(Math.hypot(...geo.span(q))*100)
  }
  group([...list,...parts(post)],token,[...links(t),...links(post),{a:list[fit.rows[0].i],b:post}])
 }
 function fitPanel(t,v,token){
  // 0..2 replay the original world-height offsets. 3..5 measure the
  // same move, copy or kit along the inclined face of the wall.
  const follow=v[6]>=3,mode=follow?v[6]-3:v[6],fresh=mode===2
  if(fresh?v.length!==8||v[5]!==7:v.length!==7||t?.group?.size!==v[5]||![0,1].includes(mode))return
  const a=lookup(v.slice(0,2)),b=lookup(v.slice(2,4)),copy=mode
  const panel=fresh?wallPanel(null,v[7]):wallPanel(t)
  const fit=wallFit(panel,a,b,v[4]/1000,follow)
  if(!fit)return
  const make=build(token),members=panel.list.map((u,i)=>{
   const p=fit.poses[i],part=copy?make(p):u
   part.stockCm=u.stockCm??u.cm;part.pose=p;part.cm=Math.round(100*Math.hypot(...geo.span(p)))
   return part
  })
  if(fresh||copy&&t.item?.key==='wallKit')outfit(wallKind,members,p=>p)
  const remap=new Map(panel.list.map((u,i)=>[u,members[i]]))
  const edges=fresh?connections(members):links(t).map(e=>({a:remap.get(e.a),b:remap.get(e.b),offset:e.offset&&fit.rotate(e.offset)}))
  edges.push(...links(a))
  if(!a.group?.has(b))edges.push(...links(b))
  const first=members.reduce((u,v)=>u.pose[2]<v.pose[2]?u:v)
  group([...members,...fit.posts],token,[...edges,{a,b:first},{a:first,b}])
 }
 function fitRail(t,v,token,legacy){
  if(v.length!==9)return
  const [,,,,z,kind,cm,r,bark]=v
  if(![-1,0,1].includes(kind)||cm<10||cm>2047||r<1||r>64||bark<0||bark>0xffffff)return
  if(kind===-1&&(!t||t.cm!==cm))return
  const a=lookup(v.slice(0,2)),b=lookup(v.slice(2,4))
  const fit=postFit(a,b,z/1000,kind===-1?t:null,kind===-1?null:geo.pattern(kind,cm/100,r/100,bark)[0],legacy)
  if(!fit)return
  const rail=kind===-1?adopt(t,[]):build(token)(fit.rail)
  if(!rail)return
  rail.pose=fit.rail;rail.cm=Math.round(100*fit.length)
  if(fit.short)return group([...parts(a),rail],token,[...links(a),{a,b:rail}])
  const rest=fit.same?[]:parts(b),edges=fit.same?[]:links(b)
  group([...parts(a),...rest,rail],token,[...links(a),...edges,{a,b:rail},{a:rail,b}])
 }
 // 234 payloads: bind, detach, saw, rigid move, workbench placement, hinge.
 function replay(ids,args,token){
  if(!Array.isArray(args)||!args.every(Number.isSafeInteger))return
  const [action,...v]=args
  const t=lookup(ids)
  // Optional millidegrees preserve arbitrary slopes on a snapped move.
  if((action===3&&v.length===7||action===4&&v.length===11)&&v.at(-1)===1000){
   v.pop()
   for(let i=v.length-3;i<v.length;i++)v[i]/=1000
  }
  // A name belongs to the assembly, never to the map coordinate.
  if(action===28){
   if(t?.item?.key==='signpost'&&v.length<=32&&v.every(n=>n>=32&&n<=0x10ffff&&(n<0xd800||n>0xdfff))){
    t.item.inscription=String.fromCodePoint(...v).replace(/[\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,'').trim()
   }
   return
  }
  if(action===26&&t)return actuate(t,v)
  if(action===25)return extendStack(t,v,token)
  if(action===24)return bindCluster(t,v,token)
  if(action===23)return fitPanel(t,v,token)
  if(action===21||action===22)return transfer(t,action,v,token)
  if(action===18||action===19)return fitRail(t,v,token,action===18)
  if(action===4&&v.length===10){
   const [kind,cm,r,bark,...transform]=v
   if(kind<0||kind>geo.recipes.length||cm<1||cm>2047||r<1||r>64||bark<0||bark>0xffffff)return
   const shapes=geo.pattern(kind,cm/100,r/100,bark)
   const poses=move(shapes,[0,0,0],transform),make=build(token)
   const list=poses.map(p=>make(p))
   if(kind)outfit(kind,list,p=>move([p],[0,0,0],transform)[0])
   if(kind===7)for(const u of list)u.rack=list
   if(kind===4||kind===5){
    const h=geo.hinge(poses)
    // The header of a fitted door stays with its jambs.
    const leaf=kind===4&&geo.fittedDoor(cm/100,r/100)?list.slice(2,-1):list.slice(2)
    for(const u of leaf)u.hinge=h
   }
   if(kind>=3){
    const length=list.reduce((n,u)=>n+u.cm,0),stock=geo.recipes[kind-1][2]*300
    for(const u of list)u.stockCm=stock*u.cm/length
   }
   if(kind)group(list)
   return
  }
  if(!t)return
  // Record the handoff between land and water once. Replaying the
  // journal must not depend on the current camera or the current tide.
  if(action===29&&v.length===4&&(v[0]===2||v[0]===4)&&v[3]===t.cm)
   return carveStock(t,v[0],v[1],token,v[2])
  if(action===29&&v.length===3&&v[2]===t.cm)return carveStock(t,v[0],v[1],token)
  if(action===16&&v.length===3&&v[2]===t.cm)return millStock(t,v[0],v[1],token)
  if((action===15||action===27)&&t.built&&t.group&&v[2]===t.group.size&&v[2]<limit&&
     v.length===(t.rig?6:3)&&v[0]>0&&v[0]<t.cm&&
     (v[1]===0||v[1]===1&&v[0]===Math.round(t.cm/2))){
   if(!canCut(t,v[1]?t.cm/2:v[0],true))return
   anchor(t,v.slice(3))
   return severOne(t,v[0],v[1],token,action===27)
  }
  if(action===13&&v.length===1&&parts(t).length===v[0]){
   rafts?.launch(parts(t),token)
   return
  }
  if(action===14&&v.length===3&&t.rig?.natural){anchor(t,v);return}
  if(action===30&&v.length===6){
   const other=lookup(v.slice(0,2))
   if(!other||parts(t).length!==v[2]||parts(other).length!==v[3])return
   const plan=pullMiter(t,other,v[4],v[5])
   if(plan.problem)return
   change(parts(other),plan.from,plan.to,plan.rotate)
   const pair={a:t,b:other},joints=[...links(t),...links(other),pair]
   miterLinks(pair,joints)
   group([...parts(t),...parts(other)],token,joints)
   return
  }
  if(action===12&&v.length===10){
   const other=lookup(v.slice(0,2))
   if(!other||parts(t).length!==v[2]||parts(other).length!==v[3])return
   const plan=pull(t,other,v.slice(4,7),v.slice(7))
   if(plan.problem)return
   const a=adopt(t,center(t)),b=adopt(other,center(other))
   change(parts(b),plan.from,plan.to,v=>v)
   const offset=v.slice(4,7).map(n=>n/1000)
   group([...parts(a),...parts(b)],token,[...links(a),...links(b),{a,b,offset}])
   return
  }
  if(action===31)return cutOpening(t,v,token)
  if(action===10)return openWall(t,v,token)
  if(action===11)return coverRoom(t,v,token)
  if(action===9)return completeRoom(t,v,token)
  if(action===7||action===20)return duplicate(t,v,token,action===20)
  if(action===6&&v.length===6&&!t.rig&&!t.board&&t.placed&&!t.stock){
   change(parts(t),geo.mid(t.pose),v.slice(0,3).map(n=>n/1000),geo.rotation(...v.slice(3).map(n=>n/1000)))
   return
  }
  if(action===0&&v.length===8){
   const other=lookup(v.slice(0,2))
   if(!other||timberId(ids)===timberId(other.ids)||t.group&&t.group===other.group)return
   if(parts(t).length+parts(other).length>limit)return
   const fixed=!t.board&&!other.board&&!t.rig&&!other.rig
   const seam=fixed&&contact(t,other)
   if(fixed&&!seam)return
   const a=adopt(t,v.slice(2,5)),b=adopt(other,v.slice(5))
   if(a&&b){
    const pair=seam&&a===t&&b===other?seam:contact(a,b)||{a,b}
    const joints=[...links(a),...links(b),pair]
    // A closed frame has two distinct end seams. Record both so
    // detaching one seam still leaves the other one connected.
    if(!miterLinks(pair,joints)&&geo.wallShape(parts(a).map(pose))?.b&&geo.wallShape(parts(b).map(pose))?.b){
     const dir=geo.unit(geo.span(pose(pair.a)))
     outer:for(const u of parts(a))if(Math.abs(geo.dot(dir,geo.unit(geo.span(pose(u)))))<.05)
      for(const w of parts(b))if(geo.touching(pose(u),pose(w))){joints.push({a:u,b:w});break outer}
    }
    group([...parts(a),...parts(b)],token,joints)
   }
  }else if(action===1&&[0,3].includes(v.length)&&t.group){
   anchor(t,v)
   const rest=parts(t).filter(u=>u!==t)
   t.hinge=null;group(rest,token+'0');group([t],token+'1')
  }else if(action===2&&t.built&&v[0]>0&&v[0]<t.cm){
   const half=[2,5].includes(v.length)&&v[1]===2&&v[0]===Math.round(t.cm/2)
   const nudge=half||[2,5].includes(v.length)&&v[1]===1
   if(!nudge&&![1,4].includes(v.length))return
   if(t.stock&&!adopt(t,[]))return
   if(!canCut(t,half?t.cm/2:v[0],false))return
   anchor(t,v.slice(nudge?2:1))
   sever(t,half?t.cm/2:v[0],token,nudge)
  }else if(action===3&&v.length===6&&!t.board&&!t.loose){
   const piece=adopt(t,[])
   if(!piece)return
   change(parts(piece),geo.mid(piece.pose),v.slice(0,3).map(n=>n/1000),geo.rotation(...v.slice(3)))
   rafts?.rig(parts(piece),token)
  }else if(action===5&&t.hinge&&([0,3].includes(v.length)||[1,4].includes(v.length)&&v[0]===1&&!t.hinge.open)){
   // A leading 1 opens the leaf toward its handle side. Closing always
   // reverses the way it was opened.
   const h=t.hinge,back=v.length%3===1
   anchor(t,back?v.slice(1):v)
   if(!h.open)h.back=back
   const origin=h.ends.slice(0,3)
   change(parts(t).filter(u=>u.hinge===h),origin,origin,geo.swing(h))
   h.open=!h.open
   rafts?.rig(parts(t),token)
  }
 }
 function retire(t){
  if(t.board)rafts?.remove(t)
  if(t.rig)rafts.unrig(t.rig)
  t.stage=4;t.group=null
 }
 function remove(ids,token){
  const t=lookup(ids)
  if(!t)return
  if(t.stock){mesh().unfastenStock(t.ids[1]);return}
  const rest=t.group&&parts(t).filter(u=>u!==t)
  retire(t)
  if(rest)group(rest,token)
 }
 // A single blast can cross a whole building. Visit each damaged joint
 // graph once, preserving the actual fasteners on either side of a gap.
 function shatter(pieces,token){
  const damaged=new Set()
  for(const t of pieces){
   if(t.group)damaged.add(t.group)
   retire(t)
  }
  for(const set of damaged){
   const rest=new Set([...set].filter(t=>t.stage===3))
   if(rest.size)regroup(rest,set.joints.filter(e=>rest.has(e.a)&&rest.has(e.b)),token+'.'+rest.values().next().value.key+'.')
  }
 }
 return {seatedMiter,carve,canCut,workable,signPlaces,clearSigns:()=>signs.clear(),mechanism,intact,motionPose,cluster,wallKind,wallPanel,wallFit,fitEnds,rackState,cargoPose,isPost,postFit,mill,canMill,pull,pullMiter,pin,canCopy,wallRows,opening,doorways,roof,roomPlan,links,jointPoint,detach,copyCost,change,remove,shatter,parts,pose,connect,bind,lookup,replay,move,limit,payload,separate}
}
