// Saturday Corners: five small towns that share one pad beside Juniper City,
// each with the mood of a different kind of cartoon. Everything in them is
// original. The pad, ponds and snow are plain patches in the engine
// (source/townland.h), buildings are ordinary public structures, and trees
// are ordinary trees, so they chop, burn and fall like any others.
// u is metres north and v metres east of the middle of the pad.
globalThis.townland=(()=>{
 const half=174
 // The first site lies between the city and the village. The second is only
 // used by worlds with something already built on the first.
 const lots=[{x:-2560,y:-2690,z:81},{x:-3400,y:-2600,z:66}]
 const [structure,rail,furniture,foliage,trim,skyline,near]=[0,1,2,3,4,5,6],dome=12,cone=13,pane=14,glow=15
 const cover={lawn:0,paving:1,earth:2,sand:3,rock:4,ice:5}
 const both=[-1,1],white=0xf7f4ea,ink=0x2b2a33,glass=0x9fd4e8,asphalt=0x4d5058,walk=0xcfc8ba
 const towns=[
  {id:'butterfield',name:'Butterfield',u:96,v:-96,level:.4},
  {id:'northpark',name:'North Park',u:96,v:96,level:5.5},
  {id:'chowder',name:'Chowder Bay',u:-96,v:-96,level:-1.2},
  {id:'mesa',name:'Thunder Mesa',u:-96,v:96,level:0},
  {id:'critterton',name:'Critterton',u:0,v:0,level:0}
 ]
 const random=n=>{n=Math.imul(n^n>>>15,0x2c1b3c6d);n=Math.imul(n^n>>>12,0x297a2d39);return ((n^n>>>15)>>>0)/4294967296}
 // Capital letters as strokes on a grid two wide and four high.
 const font={A:'0024 2024 1131',B:'0004 0414 1423 2312 0212 1221 2110 1000',C:'2414 1403 0301 0110 1020',D:'0004 0414 1423 2321 2110 1000',E:'0004 0424 0212 0020',F:'0004 0424 0212',G:'2414 1403 0301 0110 1020 2022 2212',H:'0004 2024 0222',I:'1014',
  K:'0004 0224 0220',L:'0400 0020',M:'0004 0412 1224 2420',N:'0004 0420 2024',O:'0103 0314 1423 2321 2110 1001',P:'0004 0414 1423 2312 1202',R:'0004 0414 1423 2312 1202 1220',S:'2414 1403 0312 1221 2110 1000',T:'1014 0424',U:'0401 0110 1021 2124',V:'0410 1024',W:'0400 0012 1220 2024',Y:'0412 2412 1210',Z:'0424 2400 0020','&':'2004 0414 1401 0110 1022'}
 let mesh,lot=null,site=-1,places=[],built=[]
 const at=(u,v)=>[lot.x+v,lot.y+u]

 // Everything a town is built from, for any pad opened with townOpen. A new
 // town brings its plan and its colours, and never a second set of walls.
 function kit(m,lot,site,built=[]){
  const at=(u,v)=>[lot.x+v,lot.y+u]
  function patch(kind,u,v,w,d,{level=0,margin=0,color=0,round=0}={}){
   if(!m.townPatch(cover[kind],u,v,w,d,level,margin,color,round))throw Error('Invalid town patch '+[kind,u,v])
  }
  const ground=(u,v)=>m.townLevel(...at(u,v))
  function member(a,b,w,t,side,color,style){
   if(!m.groundsMember(site,...a,...b,w,t,...side,color,style))throw Error('Invalid town section '+[a,b,w,t,style])
  }
  // Whatever is put up as one group also comes down as one, see collapse.js.
  // What is put up on the way belongs to it: a bench inside a house is the house's.
  let within=false
  function group(work,kind='house'){
   if(within)return work()
   within=true;built.push(m.groundsGroup?.(globalThis.kinds?.list[kind]?.building||0))
   try{work()}finally{m.groundsEndGroup?.();within=false}
  }
  const single=(kind,make)=>(...a)=>group(()=>make(...a),kind)
  // x runs along the front, y into the building. Turn 1 faces south, 3 north.
  function frame(u,v,turn=0,base=ground(u,v)){
   const [x0,y0]=at(u,v),c=[0,1,0,-1][turn],s=[-1,0,1,0][turn]
   const p=(x,y,z)=>[x0+x*c-y*s,y0+x*s+y*c,base+z],d=(x,y)=>[x*c-y*s,x*s+y*c,0]
   const f={
    box:(x,y,z,w,l,h,color,style=structure)=>member(p(x,y,z-h/2),p(x,y,z+h/2),w/2,l/2,d(1,0),color,style),
    pole:(x,y,z,h,r,color,style=structure)=>member(p(x,y,z),p(x,y,z+h),r,0,[0,0,0],color,style),
    beam:(a,b,r,color,style=structure)=>member(p(...a),p(...b),r,0,[0,0,0],color,style),
    pitch:(x,y0,z0,y1,z1,l,t,color,style=skyline)=>member(p(x,y0,z0),p(x,y1,z1),l/2,t/2,d(1,0),color,style),
    // A slope that runs along x, for a gable facing the street.
    side:(y,x0,z0,x1,z1,l,t,color,style=skyline)=>member(p(x0,y,z0),p(x1,y,z1),l/2,t/2,d(0,1),color,style),
    dome:(x,y,z,h,r,color)=>member(p(x,y,z),p(x,y,z+h),r,0,[0,0,0],color,dome),
    cone:(x,y,z,h,r,top,color)=>member(p(x,y,z),p(x,y,z+h),r,top,[1,0,0],color,cone),
    ball:(x,y,z,w,l,h,color)=>member(p(x,y,z-h/2),p(x,y,z+h/2),w/2,l/2,d(1,0),color,foliage),
    // A door in the front wall, from the middle of its threshold. Wide ones
    // have two leaves. It opens inwards unless something stands there.
    door:(x,y,z,wide,tall,color,{open=1,slides=0,hand=-1,leaves=wide>1.5&&!slides?2:1}={})=>{
     if(m.groundsDoor&&!m.groundsDoor(site,...p(x,y,z),...d(1,0).slice(0,2),wide/2-.01,tall,leaves,hand,slides,open,color))throw Error('Invalid door '+[x,y,z])
    },
    globe:(x,y,z,k,color)=>member(p(x,y,z-k/2),p(x,y,z+k/2),k/2,k/2,d(1,0),color,glow),
    // Raised letters across the front, readable from the street.
    text(word,x,y,z,h,color,style=trim){
     const w=h*.42,gap=h*.24,total=word.length*(w+gap)-gap
     ;[...word].forEach((c,i)=>{
      const left=x-total/2+i*(w+gap)
      for(const q of (font[c]||'').split(' '))if(q)f.beam([left+q[0]*w/2,y,z+q[1]*h/4],[left+q[2]*w/2,y,z+q[3]*h/4],h*.075,color,style)
     })
    }
   }
   return f
  }
  const tree=(u,v,h,type)=>{const [x,y]=at(u,v);if(!m.groundsTree(x,y,h,type))throw Error('Invalid town tree '+[u,v])}

  // ------------------------------------------------------- shared pieces
  // Four walls with a doorway and windows. The front door stands open.
  function walls(f,{w,d,h=3,z=.18,wall,edge=white,door=0,wide=1.4,windows=true,leaf=edge,pane=glass,sill=1,tall=1.25,base=0x9b958a,floor=0xb98a5a}){
   const {box}=f,t=.2
   box(0,0,z/2-.1,w+.3,d+.3,z+.2,base);box(0,0,z+.01,w-.3,d-.3,.03,floor,furniture)
   const a=door-wide/2+w/2,b=w/2-door-wide/2
   if(a>.05)box(-w/2+a/2,-d/2,z+h/2,a,t,h,wall)
   if(b>.05)box(w/2-b/2,-d/2,z+h/2,b,t,h,wall)
   box(door,-d/2,z+h/2+1.15,wide,t,h-2.3,wall)
   box(0,d/2,z+h/2,w,t,h,wall)
   for(const s of both){box(s*w/2,0,z+h/2,t,d,h,wall);for(const q of both)box(s*w/2,q*d/2,z+h/2,.32,.32,h,edge,near)}
   // The door frame, and the door. It stands open until somebody shuts it.
   for(const s of both)box(door+s*(wide/2+.07),-d/2-.06,z+1.17,.14,.2,2.34,edge,near)
   box(door,-d/2-.06,z+2.38,wide+.36,.2,.16,edge,near)
   f.door(door,-d/2,z,wide,2.28,leaf)
   if(windows)for(const [side,span] of [[-1,a],[1,b]])if(span>1.6){
    const x=side<0?-w/2+span/2:w/2-span/2,q=Math.min(2,span-.8)
    pane&&window_(f,x,-d/2,z+sill+tall/2,q,tall,edge,pane,0)
   }
   if(windows){window_(f,0,d/2,z+sill+tall/2,1.8,tall,edge,pane,0);for(const s of both)window_(f,s*w/2,0,z+sill+tall/2,Math.min(2,d-2),tall,edge,pane,1)}
  }
  function window_(f,x,y,z,w,h,edge,tint,across){
   const b=(a,l,k,c,style)=>across?f.box(x,y+a,z+k,.3,l,c[1],c[0],style):f.box(x+a,y,z+k,l,.3,c[1],c[0],style)
   b(0,w,0,[tint,h],pane)
   for(const s of both){
    if(across){f.box(x,y+s*w/2,z,.36,.12,h+.12,edge,near);f.box(x,y,z+s*h/2,.4,w+.24,.12,edge,near)}
    else{f.box(x+s*w/2,y,z,.12,.36,h+.12,edge,near);f.box(x,y,z+s*h/2,w+.24,.4,.12,edge,near)}
   }
   if(across)f.box(x,y,z,.34,.07,h,edge,furniture);else f.box(x,y,z,.07,.34,h,edge,furniture)
  }
  // Ridge along the front, with wall-coloured gables at the ends.
  function gable(f,{w,d,z,rise,over=.6,roof,wall,thick=.28,cap}){
   const reach=d/2+over,drop=rise*over/(d/2)
   for(const s of both){
    f.pitch(0,s*reach,z-drop,0,z+rise,w+2*over,thick,roof)
    if(cap)f.pitch(0,s*(reach+.08),z-drop+.3,0,z+rise+.3,w+2*over+.16,.34,cap)
    for(let i=0;i<5;i++)f.box(s*w/2,0,z+rise*(i+.42)/5,.2,d*(1-(i+.8)/5.2),rise/5+.02,wall)
   }
   f.beam([-w/2-over,0,z+rise+(cap?.34:.1)],[w/2+over,0,z+rise+(cap?.34:.1)],.16,cap||roof,skyline)
  }
  // Ridge running back from the street, gable to the front.
  function front(f,{w,d,z,rise,over=.5,roof,wall,thick=.28,cap,y=0}){
   const reach=w/2+over,drop=rise*over/(w/2)
   for(const s of both){
    f.side(y,s*reach,z-drop,0,z+rise,d+2*over,thick,roof)
    if(cap)f.side(y,s*(reach+.08),z-drop+.3,0,z+rise+.3,d+2*over+.16,.34,cap)
    for(let i=0;i<5;i++)f.box(0,y+s*d/2,z+rise*(i+.42)/5,w*(1-(i+.8)/5.2),.2,rise/5+.02,wall)
   }
  }
  function flat(f,{w,d,z,color,edge,lip=.5,cap}){
   f.box(0,0,z+.1,w+.1,d+.1,.24,color,skyline)
   for(const s of both){f.box(0,s*(d/2+.05),z+lip/2,w+.4,.26,lip+.1,edge,skyline);f.box(s*(w/2+.05),0,z+lip/2,.26,d+.4,lip+.1,edge,skyline)}
   if(cap)f.box(0,0,z+lip/2+.16,w-.2,d-.2,.3,cap,skyline)
  }
  // side -1 mirrors the room, for a front door on the left.
  function lounge(f,w,d,z,cloth,wood=0x9a6a42,side=1){
   const b=furniture,box=(x,...a)=>f.box(side*x,...a),pole=(x,...a)=>f.pole(side*x,...a)
   box(-w/4,d/2-.75,z+.26,2.1,.85,.4,cloth,b);box(-w/4,d/2-.38,z+.6,2.1,.22,.62,cloth,b)
   for(const s of both)box(-w/4+s*1.05,d/2-.75,z+.36,.2,.85,.6,cloth,b)
   box(-w/4,-.2,z+.02,2.6,1.9,.03,0xf0d9a8,b)
   box(-w/4,-d/2+.75,z+.28,1.5,.5,.5,wood,b);box(-w/4,-d/2+.7,z+.92,1.15,.42,.8,ink,b);box(-w/4-.12,-d/2+.93,z+.94,.78,.04,.58,0x8fd8d2,b)
   pole(w/4,d/5,z,.74,.08,wood,b);pole(w/4,d/5,z+.72,.07,.72,wood,b)
   for(const s of both){box(w/4+s*1.1,d/5,z+.45,.44,.44,.07,cloth,b);box(w/4+s*1.3,d/5,z+.72,.06,.44,.5,cloth,b);for(const q of both)box(w/4+s*1.1+q*.17,d/5,z+.2,.06,.4,.42,wood,b)}
   box(w/2-.5,-d/2+1.7,z+.45,.62,1.7,.9,white,b)
  }
  function counter(f,w,d,z,color,goods){
   const {box,pole}=f,b=furniture
   box(0,d/2-1.9,z+.5,w*.5,.6,1,color,b);box(0,d/2-1.9,z+1.03,w*.5+.14,.74,.07,white,b);box(w*.16,d/2-1.9,z+1.2,.4,.36,.28,ink,b)
   for(let k=0;k<3;k++){box(0,d/2-.32,z+.5+k*.6,w*.6,.4,.06,white,b);for(let i=0;i<6;i++)pole((i-2.5)*w*.095,d/2-.34,z+.53+k*.6,.26+.1*(i*k%3),.12,goods[(i+k)%goods.length],b)}
   for(const s of both){pole(s*w*.3,-.3,z,.74,.07,ink,b);pole(s*w*.3,-.3,z+.72,.06,.6,white,b);for(const q of both)pole(s*w*.3,-.3+q*.95,z,.46,.24,color,b)}
  }
  const picket=single('fence',(a,b,c,d,color=white,step=.62,h=.85)=>{
   // Fences follow the ground between two points on the pad.
   const len=Math.hypot(c-a,d-b),n=Math.round(len/step),dir=[(d-b)/len,(c-a)/len,0]
   const p=(t,z)=>{const u=a+(c-a)*t,v=b+(d-b)*t;return [...at(u,v),ground(u,v)+z]}
   for(let i=0;i<=n;i++)member(p(i/n,-.1),p(i/n,h+(i%4?0:.12)),i%4?.055:.075,.03,dir,color,near)
   for(const z of [.28,.62])member(p(0,z),p(1,z),.05,.03,[-dir[1],dir[0],0],color,near)
  })
  const hedge=single('hedge',(u,v,a,b,h=1,color=0x4f8f3a)=>{const f=frame(u,v,1);f.box(0,0,h/2,b,a,h,color,rail);for(let i=0;i<Math.max(a,b)/1.4;i++){const t=(i+.5)*1.4-Math.max(a,b)/2;f.ball(b>a?t:0,b>a?0:t,h,1.5,1.4,.6,color)}})
  const lamp=single('lampPost',(u,v,{pole=ink,light=0xffe9a0,h=3.6,arm=0}={})=>{const f=frame(u,v,1);f.pole(0,0,-.1,h,.08,pole,rail);f.pole(0,0,0,.35,.17,pole,rail);if(arm)f.beam([0,0,h],[arm,0,h+.15],.06,pole,rail);f.globe(arm,0,h+.15,.56,light)})
  const bench=single('bench',(u,v,turn,color)=>{const {box}=frame(u,v,turn);box(0,0,.46,1.7,.46,.08,color,rail);box(0,.22,.8,1.7,.07,.42,color,rail);for(const s of both)box(s*.7,.02,.22,.09,.42,.44,ink,rail)})
  const mailbox=single('mailbox',(u,v,turn,color)=>{const f=frame(u,v,turn);f.box(0,0,.5,.09,.09,1,0x8a6a48,rail);f.box(0,0,1.12,.26,.46,.26,color,rail);f.box(.16,-.05,1.22,.03,.05,.22,0xe0402f,furniture)})
  const hydrant=single('hydrant',(u,v,color=0xd8392c)=>{const f=frame(u,v,1);f.pole(0,0,0,.6,.15,color,rail);f.dome(0,0,.58,.2,.17,color);f.beam([-.26,0,.4],[.26,0,.4],.075,color,rail)})
  const rock=single('boulder',(u,v,k,color)=>{const f=frame(u,v,1);f.ball(0,0,.2*k,1.9*k,1.5*k,1.5*k,color);f.ball(.6*k,.3*k,.1*k,1.1*k,1.2*k,.9*k,color)})
  // A signboard on two posts, with raised letters on the street side.
  const sign=single('signboard',(u,v,turn,word,{size=.8,board,letters=white,post=0x7a5a3a,z=1.6,back=0})=>{
   const f=frame(u,v,turn),w=word.length*size*.66+size*.7
   for(const s of both)f.box(s*(w/2-.25),.12,z/2+size,.22,.22,z+2*size,post,rail)
   f.box(0,0,z+size/2,w,.16,size*1.7,board,rail);f.box(0,.02,z+size/2,w+.24,.12,size*1.7+.24,letters,rail)
   f.text(word,0,-.12,z,size,letters,rail);if(back)f.text(word,0,-.12,z,size,letters,rail)
  })
  // A road with a kerb walk on both sides and a dashed middle.
  function road(u,v,w,d,{color=asphalt,side=walk,line=0xf2d65c,step=5,clear=0}={}){
   const along=w>d
   if(side)patch('paving',u,v,w+(along?0:1.9),d+(along?1.9:0),{color:side})
   roads.push(()=>{
    patch('paving',u,v,w,d,{color})
    if(line)for(let i=-Math.floor((Math.max(w,d)-2)/step);i<=(Math.max(w,d)-2)/step;i++){
     const a=u+(along?i*step:0),b=v+(along?0:i*step)
     if(Math.hypot(a,b)<clear)continue
     const f=frame(a,b,1);f.box(0,0,.012,along?.16:2,along?2:.16,.03,line,furniture)
    }
   })
  }
  const roads=[]
  return {at,patch,ground,member,group,frame,tree,walls,window_,gable,front,flat,lounge,counter,picket,hedge,lamp,bench,mailbox,hydrant,rock,sign,road,roads}
 }

 function build(m,index){
  mesh=m;lot=lots[index]||null;site=-1;places=[];built=[]
  if(!m.townOpen)lot=null
  townland.settle?.(lot)
  if(!lot)return
  site=m.groundsDistrict(lot.x,lot.y,lot.z,half,half,90,0x7ba653)
  if(site<0)throw Error('No room for the towns')
  m.townOpen(site,lot.x,lot.y,lot.z,half,0)
  const {patch,ground,member,group,frame,tree,walls,window_,gable,front,flat,lounge,counter,picket,hedge,lamp,bench,mailbox,hydrant,rock,sign,road,roads}=kit(m,lot,site,built)

  // ------------------------------------------------------- the ground
  for(const t of towns)if(t.id!=='critterton')patch('lawn',t.u,t.v,66,66,{level:t.level,margin:22})
  patch('lawn',0,0,50,50,{level:0,margin:18,round:1})
  const [butter,north,bay,mesa,critter]=towns
  patch('lawn',butter.u,butter.v,78,78,{color:0x7fbf4a})
  patch('lawn',bay.u,bay.v,78,78,{color:0x6f9c4c})
  patch('earth',mesa.u,mesa.v,78,78,{color:0xd9a866})
  m.townSnow(north.u+3,north.v+3,75,75,1,14)
  // Two avenues cross in the middle, and each town has its own street.
  road(112,0,60,3.4,{clear:54});road(-112,0,60,3.4,{clear:54});road(0,112,3.4,60,{clear:54});road(0,-112,3.4,60,{clear:54})
  road(96,-86,3.2,82);road(96,86,3.2,82,{color:0x59606b,side:0xdfe6ec,line:0});road(-96,-86,3.2,82,{line:0xf4efe0,side:0xb9a58c})
  road(-96,84,3.4,80,{color:0xc58d52,side:0,line:0})
  for(const lay of roads)lay()
  patch('paving',0,0,50,50,{color:0xf3dfa6,round:1});patch('lawn',0,0,45,45,{color:0x86d35a,round:1})
  patch('paving',0,0,45,3.6,{color:0xf7c9da});patch('paving',0,0,3.6,45,{color:0xf7c9da});patch('paving',0,0,15,15,{color:0xf7c9da,round:1});patch('paving',0,0,11,11,{color:0xbfe4f5,round:1})

  butterfield();northPark();chowderBay();thunderMesa();critterton()
  places=[{id:'corners',name:'Saturday Corners',place:'Five little cartoon towns',icon:'M4 28V15l6-5 6 5v13M16 28V11l6-7 6 7v17M2 28h28M9 28v-6h3v6M21 28v-7h3v7',x:lot.x,y:lot.y-20,tilt:.02,landmark:true,town:true},
   ...towns.slice(0,4).map(t=>({id:t.id,name:t.name,place:'Saturday Corners',x:lot.x+t.v+(t.v<0?70:-70),y:lot.y+t.u,yaw:t.v<0?-Math.PI/2:Math.PI/2,tilt:.02,town:true}))]

  // ----------------------------------------- Butterfield: sunny suburb
  function butterfield(){
   const {u:U,v:V}=butter
   const homes=[
    [27,-52,1,0xf7a6b4,0xc4605a,0x8fd3c6],[27,-26,1,0xffe08a,0x5c8fb0,0xe8734a],[27,0,1,0xa8dcc8,0xb5574e,0xf4c542],[27,26,1,0xf9c79a,0x6b76a8,0x55a867],
    [-27,-52,3,0xb9c9f2,0x9a5b4a,0xf2766b],[-27,-26,3,0xfff0b8,0x4f9a86,0xd4588a]]
   for(const [a,b,turn,wall,roof,door] of homes)group(()=>{
    const f=frame(U+a,V+b,turn),{box}=f,w=11,d=8.4
    walls(f,{w,d,wall,door:-1.2,leaf:door,h:3.1});gable(f,{w,d,z:3.28,rise:2.5,roof,wall})
    // An attic dormer, a chimney and a one-car garage.
    box(2.6,-d/2+1.6,4.6,2.4,2.2,1.7,wall);f.pitch(2.6,-d/2-.1,5.3,1,6.1,3,.2,roof);window_(f,2.6,-d/2+.5,4.65,1.3,.95,white,glass,0)
    box(-3.6,1.6,5.4,1,.9,2.6,0xa9604a,skyline);box(-3.6,1.6,6.75,1.24,1.14,.22,white,skyline)
    box(w/2+2.3,.9,1.5,4.4,6.6,3,wall);box(w/2+2.4,.9,3.12,5,7.2,.26,roof,skyline);box(w/2+2.3,-2.46,1.2,3.4,.12,2.3,white,near);for(const z of [.65,1.2,1.75])box(w/2+2.3,-2.54,z,3.3,.05,.07,0xc9c4b8,furniture)
    // A step, a mat and a porch roof.
    box(-1.2,-d/2-.7,.08,2.2,1.1,.2,walk);box(-1.2,-d/2-.75,.2,1.1,.6,.04,door,furniture)
    f.pitch(-1.2,-d/2-1.6,2.75,-d/2,3.1,2.8,.14,roof);for(const s of both)f.pole(-1.2+s*1.2,-d/2-1.4,0,2.75,.08,white,near)
    lounge(f,w,d,.2,door)
   })
   for(const [a,b,turn,,,c] of homes){
    const s=turn===1?1:-1,y=U+a-s*14
    patch('paving',U+a-s*9,V+b-s*1.2*(turn===1?1:-1)*s,5,.8,{color:walk})
    patch('paving',U+a-s*8.4,V+b+(turn===1?7.8:-7.8),6,1.7,{color:0xbdb8ae})
    picket(y,V+b-(turn===1?11.2:-11.2),y,V+b-(turn===1?2.4:-2.4)*1);picket(y,V+b+s*-.1,y,V+b+(turn===1?5.6:-5.6))
    mailbox(U+a-s*15,V+b-(turn===1?3:-3),turn,c)
    tree(U+a-s*9,V+b-(turn===1?8:-8),7.5,0);hedge(U+a-s*5.6,V+b+(turn===1?2.7:-2.7),.8,3,.8)
    tree(U+a+s*11,V+b+3,9,0)
   }
   // The corner shop.
   group(()=>{
    const f=frame(U-25,V+2,3),{box}=f,w=12,d=9
    walls(f,{w,d,wall:0xf6efe0,edge:0xe2513e,h:3.6,sill:.7,tall:1.8,floor:0xd8d2c4});flat(f,{w,d,z:3.8,color:0x8c8a86,edge:0x3f9d8a})
    box(0,-d/2-.35,4.5,9.6,.3,1.5,0x3f9d8a,rail);f.text('NIBBLE NOOK',0,-d/2-.56,4.08,.86,0xfff3b0,rail)
    for(let i=0;i<8;i++)f.pitch((i-3.5)*1.5,-d/2-1.5,2.85,-d/2-.05,3.4,1.5,.08,i%2?0xe2513e:white,near)
    counter(f,w,d,.2,0xe2513e,[0xf4c542,0x55a867,0x5c8fb0,0xf2766b])
   })
   patch('paving',U-19,V+2,3.4,9,{color:0x8d8b87})
   // A diner under a giant pretzel.
   group(()=>{
    const f=frame(U-25,V+28,3),{box}=f,w=13,d=9
    walls(f,{w,d,wall:0xf3d7e6,edge:0x8a4fa3,h:3.4,sill:.8,tall:1.6,door:3.2});flat(f,{w,d,z:3.6,color:0x9a93a0,edge:0x8a4fa3})
    f.text('TWIST INN',-1.4,-d/2-.22,2.96,.58,0x8a4fa3,rail);box(0,-d/2-.28,3.92,w+.6,.2,.16,0xffd34d,rail)
    const loop=[[0,.3],[1.5,1.1],[2.2,2.5],[1.5,3.8],[.4,3.6],[-.5,2.4],[-1.4,.7],[-.6,-.1]],knot=(x,z)=>[x*1.05,-1.2,4.5+z]
    for(const s of both)for(let i=0;i<7;i++)f.beam(knot(s*loop[i][0],loop[i][1]),knot(s*loop[i+1][0],loop[i+1][1]),.34,i%2?0xb8692e:0xc77a38,skyline)
    for(let i=0;i<14;i++){const q=loop[i%7];f.box((i<7?1:-1)*q[0]*1.05,-1.56,4.55+q[1],.13,.1,.13,white,furniture)}
    counter(f,w,d,.2,0x8a4fa3,[0xc77a38,0xffd34d,0xf3d7e6])
   })
   // The fizz works looks over the back fences.
   group(()=>{
    const f=frame(U+56,V+34,1),{box,pole}=f
    walls(f,{w:20,d:12,h:6,wall:0xd98f5f,edge:0x9a5a3c,sill:3.2,tall:1.6,wide:3.4,floor:0x9d9a94})
    for(let i=0;i<4;i++){const x=-7.5+i*5;f.side(0,x-2.5,6.2,x+2.4,8.2,12.4,.24,0x6f8791);box(x+2.4,0,7.2,.16,12.2,2,glass,skyline)}
    f.text('BUTTERFIELD FIZZ',0,-6.24,4.9,.8,white,rail)
    f.pole(-6,8.8,0,15,1.15,0xe8e1d2,skyline);for(const z of [9,12])f.pole(-6,8.8,z,1.1,1.2,0xe2513e,skyline)
    // A bottle as tall as a house, with a cap and a label.
    pole(7,8.6,0,6.4,2.1,0x49b58c,skyline);f.dome(7,8.6,6.4,1.8,2.1,0x49b58c);pole(7,8.6,7.6,2.6,.68,0x49b58c,skyline);pole(7,8.6,10.1,.5,.86,0xe2513e,skyline);pole(7,8.6,2.2,2.3,2.16,0xfff0b8,skyline)
    for(let i=0;i<3;i++){pole(-5+i*4,1.8,.2,2.6,1,0xb9c4c8,furniture);f.beam([-5+i*4,1.8,2.8],[-3+i*4,1.8,3.6],.14,0xe2513e,furniture)}
   })
   for(const b of [-46,-20,8,34]){lamp(U-5.8,V+b,{pole:0x5a8f86});hydrant(U+5.6,V+b+9,b===8?0xf4c542:0xd8392c)}
   for(const [a,b,h] of [[52,-60,11],[56,-44,12],[54,-26,10],[58,-8,12],[-50,-60,10],[-52,-38,12],[-50,-14,11],[-52,12,10],[-48,46,10],[62,-34,13]])tree(U+a,V+b,h,b%3?0:8)
   sign(U+7.5,V+68,2,'BUTTERFIELD',{size:.75,board:0x3f9d8a,letters:0xfff3b0})
   bench(U-7.5,V+15,3,0x3f9d8a)
  }

  // ---------------------------------------- North Park: mountain town
  function northPark(){
   const {u:U,v:V}=north,snow=0xf4f9ff
   // A row of small flat-fronted shops, then plain family houses.
   const shops=[[17,-40,'HARDWARE',0xb4593f,0x7a3a2c],[17,-26,'COCOA',0x6f8f5a,0x4a6440],[17,-12,'POST',0x5f83ad,0x3e5a80],[17,2,'SKIS',0xd6a24a,0x99682a]]
   for(const [a,b,word,wall,edge] of shops)group(()=>{
    const f=frame(U+a,V+b,1),{box}=f,w=11,d=9
    walls(f,{w,d,wall,edge,h:3.4,sill:.7,tall:1.6,door:word.length>5?-3.2:3.2});flat(f,{w,d,z:3.6,color:edge,edge:wall,lip:.4,cap:snow})
    // A tall false front, stepped at the top, with a drift along it.
    box(0,-d/2-.06,4.6,w+.3,.34,2.2,wall,skyline);box(0,-d/2-.06,6,w*.5,.34,.9,wall,skyline);box(0,-d/2-.06,6.56,w*.5+.3,.6,.26,snow,skyline)
    for(const s of both)box(s*w*.375+s*.07,-d/2-.06,5.82,w*.25+.2,.6,.26,snow,skyline)
    box(0,-d/2-.28,4.6,w*.72,.14,1.2,edge,rail);f.text(word,0,-d/2-.4,4.22,.76,snow,rail)
    f.pitch(0,-d/2-1.5,2.75,-d/2-.1,3.2,w,.14,edge,near);f.pitch(0,-d/2-1.55,2.92,-d/2-.1,3.37,w+.1,.2,snow,near)
    counter(f,w,d,.2,edge,[0xd8392c,0xf4c542,0x6fb0d8])
   })
   const homes=[[20,24,1,0xe7c84c],[20,46,1,0x6fae74],[-20,-34,3,0xd77b5f],[-20,-12,3,0x7aa7d2],[-20,10,3,0xb58cc4],[-20,32,3,0xe0a05c]]
   homes.forEach(([a,b,turn,wall],i)=>group(()=>{
    const f=frame(U+a,V+b,turn),{box}=f,w=10,d=8,roof=[0x5a4636,0x4b5563][i%2]
    walls(f,{w,d,wall,door:i%2?2.4:-2.4,h:2.9});gable(f,{w,d,z:3.08,rise:3.1,roof,wall,cap:snow})
    box(i%2?-2.7:2.7,1.4,5.6,.95,.95,2.8,0x8a5444,skyline);box(i%2?-2.7:2.7,1.4,7.06,1.15,1.15,.24,snow,skyline)
    const x=i%2?2.4:-2.4;box(x,-d/2-.7,.08,2,1.1,.2,0x9b958a);f.pitch(x,-d/2-1.4,2.6,-d/2,3,2.4,.14,roof,near);f.pitch(x,-d/2-1.45,2.76,-d/2,3.16,2.5,.2,snow,near)
    lounge(f,w,d,.2,[0xb4593f,0x5f83ad,0x6f8f5a][i%3],undefined,i%2?1:-1)
    // A snowman or a woodpile in the yard.
    if(i%2){const s=-x*1.3;f.ball(s,-d/2-3,.5,1.2,1.2,1.1,snow);f.ball(s,-d/2-3,1.32,.9,.9,.85,snow);f.ball(s,-d/2-3,1.95,.62,.62,.6,snow);f.cone(s,-d/2-3.3,1.93,.04,.05,.04,0xe8762c);f.pole(s,-d/2-3,2.2,.32,.2,ink,rail);f.pole(s,-d/2-3,2.2,.05,.34,ink,rail);f.beam([s-.95,-d/2-3,1.75],[s+.95,-d/2-3,1.6],.035,0x5a4636,furniture);f.beam([s,-d/2-3.33,1.94],[s,-d/2-3.62,1.9],.04,0xe8762c,furniture)}
    else for(let r=0;r<3;r++)for(let q=0;q<6-r;q++)f.beam([w/2+.35,-1.6+q*.34+r*.17,.2+r*.29],[w/2+1.35,-1.6+q*.34+r*.17,.2+r*.29],.16,q%2?0x9a6b42:0x83552f,furniture)
   }))
   // Town hall with a clock, closing the end of the street.
   group(()=>{
    const f=frame(U+20,V-58,1),{box}=f,w=12,d=9
    walls(f,{w,d,wall:0xefe6d2,edge:0xb8ad97,h:4.4,tall:2,wide:2});gable(f,{w,d,z:4.58,rise:2.4,roof:0x4b5563,wall:0xefe6d2,cap:snow})
    for(const x of [-3.6,-1.4,1.4,3.6])f.pole(x,-d/2-1.6,0,4.2,.24,white);box(0,-d/2-1.1,.08,9,2.4,.26,0xb8ad97);box(0,-d/2-1.3,4.4,9,1.8,.4,0xb8ad97);box(0,-d/2-1.3,4.74,9.2,2,.26,snow)
    box(0,-1.2,7.4,3,3,3.4,0xefe6d2,skyline);f.cone(0,-1.2,9.1,3,2.3,.1,0x4b5563);f.cone(0,-1.2,9.7,2.6,1.7,.08,snow)
    f.beam([0,-2.62,7.9],[0,-2.86,7.9],.95,white,skyline);f.beam([0,-2.85,7.9],[0,-2.9,8.6],.05,ink,rail);f.beam([0,-2.88,7.9],[.45,-2.9,7.7],.06,ink,rail)
    f.text('TOWN HALL',0,-d/2-2.24,4.2,.44,ink,rail);counter(f,w,d,.2,0x8a6a48,[0xd8392c,0x5f83ad])
   })
   // Where the children wait for the bus.
   group(()=>{const f=frame(U-8.2,V+48,3);f.box(0,.6,1.25,3.4,.12,2.3,0xd6a24a,near);for(const s of both)f.box(s*1.7,0,1.25,.12,1.3,2.3,0xd6a24a,near);f.pitch(0,-1,2.4,.8,2.75,4,.12,0x99682a);f.pitch(0,-1,2.56,.8,2.91,4.1,.22,snow);f.box(0,.3,.5,2.8,.4,.08,0x99682a,near)})
   {const f=frame(U-6,V+44,3);f.pole(0,0,0,2.7,.05,0x9aa3aa,rail);f.box(0,-.06,2.6,.95,.06,.6,0xf4c542,rail);f.text('BUS',0,-.12,2.44,.34,ink,rail)}
   // A skating pond with goals, set in the snow.
   patch('ice',U-48,V+18,11,17,{color:0xa9d6ee,round:1})
   for(const s of both){const f=frame(U-48,V+18+s*12.5,s>0?0:2);for(const q of both)f.beam([q*.9,0,0],[q*.9,0,1.2],.05,0xd8392c,rail);f.beam([-.9,0,1.2],[.9,0,1.2],.05,0xd8392c,rail);for(const q of both)f.beam([q*.9,0,1.2],[q*.9,.8,0],.04,0xd8392c,furniture)}
   bench(U-36,V+18,3,0x99682a);bench(U-36,V+26,3,0x99682a)
   // Crags behind the houses.
   for(const [a,b,h,r] of [[60,-30,17,12],[64,-8,24,14],[62,18,19,13],[64,42,27,15],[44,64,21,13],[18,68,15,10]]){const f=frame(U+a,V+b,1);f.cone(0,0,-1,h,r,.6,0x77808c);f.cone(.4,.2,h*.42,h*.62,r*.6,.3,snow);f.cone(r*.6,1,-1,h*.55,r*.55,.4,0x868f9b)}
   let n=0;for(const [a,b] of [[36,-62],[40,-48],[34,-34],[42,-20],[36,-4],[42,8],[36,24],[40,36],[28,52],[8,62],[-10,62],[-26,56],[-34,48],[-44,56],[-58,48],[-62,30],[-62,8],[-60,-8],[-50,-22],[-38,-36],[-54,-36],[-38,-2],[9,13],[9,35],[-9,-46],[-9,-1],[-9,21]])tree(U+a,V+b,6.5+6*random(n++*77+5),[0,15,0][n%3])
   for(const b of [-48,-19,9,37])lamp(U-5.6,V+b,{pole:0x3b4350,light:0xffd98a})
   sign(U+8,V-72,0,'NORTH PARK',{size:.8,board:0x5a4636,letters:snow})
  }

  // ------------------------------------------ Chowder Bay: old harbour
  function chowderBay(){
   const {u:U,v:V}=bay,shingle=[0x5b6570,0x6a5648,0x47596b]
   m.townPond(U-46,V-14,21,46)
   patch('sand',U-46,V-14,25,50,{color:0xdccb9b,round:1})
   const homes=[[21,-54,0xf5f1e6,0x2f4f6f],[21,-34,0xb7c9d6,0x8a2f34],[21,-14,0xf0dca4,0x2f5a48],[21,6,0xd9b3a0,0x3b3f55]]
   homes.forEach(([a,b,wall,door],i)=>group(()=>{
    const f=frame(U+a,V+b,1),{box}=f,w=10.4,d=8.6
    walls(f,{w,d,wall,leaf:door,h:5.9,tall:1.35,base:0x8c7f74})
    // Clapboards, an upper row of shuttered windows and a widow's walk.
    for(let k=1;k<9;k++){
     const z=.2+k*.66,c=0xffffff&(wall-0x101010),gap=z<2.6?.92:0 // not across the door
     if(gap)for(const s of both)box(s*(w/4+gap/2),-d/2-.1,z,w/2-gap,.05,.05,c,furniture)
     else box(0,-d/2-.1,z,w,.05,.05,c,furniture)
    }
    for(const x of [-3.2,0,3.2]){window_(f,x,-d/2,4.6,1.15,1.35,white,glass,0);for(const s of both)box(x+s*.86,-d/2-.16,4.6,.42,.1,1.45,door,near)}
    for(const x of [-3.2,3.2])for(const s of both)box(x+s*1.28,-d/2-.16,1.8,.4,.1,1.35,door,near)
    box(0,.4,3.12,w-.4,d-1.2,.14,0xb98a5a)
    gable(f,{w,d,z:6.08,rise:i%2?2.6:3.3,roof:shingle[i%3],wall,over:.45})
    for(const s of both)box(s*(w/2-1.1),.2,8.6,1,1,3,0x99503f,skyline)
    box(0,-d/2-.75,.1,2.6,1.5,.3,0x8c7f74);for(const s of both)f.pole(s*1.1,-d/2-1.2,.2,2.5,.12,white,near);box(0,-d/2-.8,2.85,3,1.6,.24,white,near)
    lounge(f,w,d,.2,door)
   }))
   // White chapel with a tall steeple.
   group(()=>{
    const f=frame(U+25,V+36,1),{box}=f,w=9,d=15
    walls(f,{w,d,h:5,wall:0xfbf8ef,tall:2.4,sill:1.3,wide:2,pane:0xf4b860});front(f,{w,d,z:5.18,rise:4,roof:0x4a4f58,wall:0xfbf8ef})
    box(0,-d/2+1,8.6,3,3,7,0xfbf8ef,skyline);box(0,-d/2+1,12.2,3.4,3.4,.3,white,skyline);for(const s of both)for(const q of both)f.pole(s*1.1,-d/2+1+q*1.1,12.2,2.2,.16,white,skyline)
    f.pole(0,-d/2+1,12.8,.9,.5,0xd9a441,skyline);f.cone(0,-d/2+1,14.4,6,1.9,.05,0x4a4f58)
    for(let r=0;r<4;r++)for(const s of both){box(s*2.2,-3+r*2,.62,2.6,.4,.1,0x8a5a38,furniture);box(s*2.2,-2.8+r*2,.95,2.6,.08,.6,0x8a5a38,furniture)}
    box(0,5.4,.8,1.8,.8,1.2,0x8a5a38,furniture)
   })
   // The chowder house stands on the quay.
   group(()=>{
    const f=frame(U-17,V+18,3),{box}=f,w=14,d=9
    walls(f,{w,d,wall:0x9a3d36,edge:0xf5f1e6,h:3.5,sill:.8,tall:1.5,door:3.6});gable(f,{w,d,z:3.68,rise:2.6,roof:0x3f4a55,wall:0x9a3d36})
    box(-1.4,-d/2-.28,3.35,8.6,.16,1,0xf5f1e6,rail);f.text('THE SOGGY OAR',-1.4,-d/2-.4,3.02,.62,0x24435f,rail)
    f.beam([5.9,-d/2-1.5,3.6],[5.9,-d/2,3.6],.06,ink,rail);f.beam([5.9,-d/2-1.3,1.9],[5.9,-d/2-1.3,3.5],.07,0xb98a5a,rail);f.box(5.9,-d/2-1.3,2.1,.1,.34,.7,0xb98a5a,rail)
    counter(f,w,d,.2,0x6a4028,[0xd9a441,0x8a2f34,0x2f5a48,0xf5f1e6])
    for(let i=0;i<3;i++)f.pole(-w/2-.7,-2+i*1.2,0,1,.45,i%2?0x7a5434:0x8f6540,rail)
   })
   // Piers, boats and lobster pots.
   const deck=(u,v,l)=>group(()=>{
    const f=frame(u,v,3,lot.z+bay.level+.35)
    f.box(0,l/2,0,3.2,l,.16,0x9b8061);for(let i=0;i<=l/4;i++)for(const s of both){f.pole(s*1.5,i*4+.3,-3,3.9,.17,0x6b563f,structure);if(i%2)f.pole(s*1.5,i*4+.3,.86,.12,.22,white,rail)}
   })
   deck(U-26,V-16,17);deck(U-26,V+6,13)
   for(const [u,v,hull,cabin] of [[-38,-23,0xd8392c,white],[-46,-9,0x2f6f8f,0xf0dca4],[-34,13,0xf4c542,0x9a3d36]])group(()=>{
    const f=frame(U+u,V+v,3,lot.z+bay.level-.45),{box}=f
    box(0,0,.35,2.2,5.2,.8,hull);f.cone(0,2.4,-.05,.8,1.1,1.1,hull);box(0,-.1,.8,2.36,5.4,.14,white);box(0,-1.1,1.5,1.5,1.7,1.4,cabin);box(0,-1.1,2.26,1.8,2,.12,hull);box(0,-.24,1.7,1.2,.06,.5,glass,near);f.pole(0,.6,.8,3,.06,0x6b563f,rail);f.beam([0,.6,3.4],[0,2.9,1.2],.03,0x6b563f,furniture)
   })
   for(let i=0;i<7;i++){const f=frame(U-23.5,V-6+i*1.3,3);f.box(0,0,.28,1,.7,.5,i%2?0xb98a5a:0x8f6540,rail);if(i%3)f.box(0,0,.78,1,.7,.46,0xa6794a,rail);f.pole(.5,-.5,0,.46,.16,i%2?0xd8392c:0xf4c542,rail)}
   // A striped lighthouse on the point.
   group(()=>{
    const f=frame(U-40,V+44,0),{box}=f
    f.cone(0,0,-1,2.2,5,4,0x8f8b82);for(let i=0;i<6;i++)f.cone(0,0,1.1+i*2.2,2.21,2.5-i*.2,2.3-i*.2,i%2?0xd8392c:0xfbf8ef)
    f.pole(0,0,14.3,.25,2,0x2b2a33,skyline);f.pole(0,0,14.5,1.7,.95,0xffe08a,skyline);f.cone(0,0,16.2,1.4,1.35,.1,0xd8392c);for(let i=0;i<10;i++)f.pole(1.8*Math.cos(i*.628),1.8*Math.sin(i*.628),14.5,.9,.04,ink,rail)
    box(-2.52,0,2.3,.2,1.1,2,0x24435f,near)
   })
   for(const [a,b,h,k] of [[44,-58,12,0],[46,-40,13,11],[44,-20,11,0],[46,0,13,11],[46,18,11,0],[46,54,12,11],[22,56,10,0],[-10,-58,9,0],[-8,-44,8,11],[-10,52,10,0],[56,-30,14,0],[58,8,13,11],[9,-44,7,0],[9,-24,7,0],[9,-4,7,0]])tree(U+a,V+b,h,k)
   for(const b of [-46,-22,2,30]){lamp(U+5.7,V+b,{pole:0x24343f,light:0xffe3a0});bench(U-7.5,V+b-6,1,0x47596b)}
   for(let i=0;i<4;i++)picket(U+10.6,V-59.4+i*20,U+10.6,V-49.6+i*20+(i%2),0xf5f1e6)
   for(const [a,b,k] of [[-66,-30,2],[-69,-12,2.6],[-62,14,1.9],[-54,-60,2.2]])rock(U+a,V+b,k,0x7d7f80)
   sign(U+7.5,V+68,2,'CHOWDER BAY',{size:.75,board:0x24435f,letters:0xf5f1e6})
  }

  // ------------------------------- Thunder Mesa: spires and round homes
  function thunderMesa(){
   const {u:U,v:V}=mesa,stone=[0xc4703f,0xd98a4e,0xb45f38]
   patch('lawn',U-24,V+34,22,26,{color:0x86c558,round:1});patch('lawn',U+30,V-26,20,24,{color:0x93cd5e,round:1})
   // Round homes: a drum of wall panels under a dome.
   function pod(a,b,face,r,wall,band,annex){group(()=>{
    const f=frame(U+a,V+b,1),n=16,h=2.7,open=Math.round(face/TAU*n)
    f.pole(0,0,-.3,.5,r+.35,0xbdb3a2);f.pole(0,0,.19,.03,r-.2,0xe6d2a8,furniture)
    for(let i=0;i<n;i++){
     const q=i/n*TAU,x=r*Math.cos(q),y=r*Math.sin(q),w=2*r*Math.tan(Math.PI/n)+.12
     const slab=(z,h,c,out=0,style=structure,s=w)=>{const [px,py]=at(U+a+(y+out*Math.sin(q)),V+b+(x+out*Math.cos(q))),g=ground(U+a,V+b);member([px,py,g+z-h/2],[px,py,g+z+h/2],.12+(out?.05:0),s/2,[Math.cos(q),Math.sin(q),0],c,style)}
     if(i===open){slab(2.55,.7,wall);slab(2.3,.24,band,.1,near)}
     else{slab(.2+h/2,h,wall);slab(.55,.35,band,.06,near);if(i%4===(open+2)%4){slab(1.75,1,0x3c5668,.1,near,1);slab(1.75,1.24,band,.05,near,1.24)}}
    }
    f.dome(0,0,.2+h,r*.82,r+.25,wall);f.pole(0,0,.2+h-.12,.3,r+.4,band,skyline)
    f.pole(0,0,h+r*.8,.5,.55,band,skyline);f.beam([0,0,h+r*.8],[0,0,h+r*.8+2.4],.05,ink,rail);f.ball(0,0,h+r*.8+2.5,.4,.4,.4,0xffd34d)
    f.pole(0,r*.4,.2,.42,.95,band,furniture);f.pole(-r*.5,-r*.1,.2,.7,.5,white,furniture);f.box(r*.45,-r*.2,.55,.7,.7,.7,band,furniture)
    if(annex){const x=annex*(r+2.2);f.pole(x,1,-.3,2.4,2.3,wall);f.dome(x,1,2.1,1.9,2.4,wall);f.pole(x,1,2,.2,2.5,band,skyline)}
   })}
   pod(28,-44,-Math.PI/2,5.2,0xf6efdc,0xe8762c,1);pod(28,-20,-Math.PI/2,4.4,0xeaf3f2,0x2f8f9f,0);pod(27,4,-Math.PI/2,5.6,0xfbe7b2,0xc23b3b,1)
   pod(-24,22,Math.PI/2,4.8,0xf6efdc,0x5b63b8,0);pod(-26,46,Math.PI/2,5.6,0xeaf3f2,0xe8a92c,-1)
   // The sparring stage: white tiles raised above the sand, with four posts.
   group(()=>{
    const f=frame(U-34,V-24,3),{box}=f
    box(0,0,.3,21,21,.9,0x9b9484);for(let i=0;i<8;i++)for(let j=0;j<8;j++)box((i-3.5)*2.5,(j-3.5)*2.5,.76,2.44,2.44,.1,(i+j)%2?0xf1ece0:0xe2dac8,rail)
    for(let i=0;i<3;i++)box(0,-10.9-i*.42,.52-i*.2,4,.44,.36-i*.02,0xb8b09e)
    for(const s of both)for(const q of both){f.pole(s*11.6,q*11.6,-.3,3.4,.42,0xc23b3b);f.pole(s*11.6,q*11.6,3,.34,.62,0xe8a92c);f.dome(s*11.6,q*11.6,3.34,.6,.5,0xe8a92c)}
    f.box(0,11.8,3.9,13,.3,1.7,0x24304f,rail);for(const s of both)f.pole(s*6,11.9,-.2,5.1,.24,0xc23b3b);f.text('SKY FIST OPEN',0,11.58,3.45,.9,0xffd34d,rail)
   })
   // Wind-cut spires. Each is a stack of drums that swells towards its cap.
   function spire(a,b,h,r,k){group(()=>{
    const f=frame(U+a,V+b,1),n=9;let z=-1.5,w=r*1.45,x=0,y=0
    // Hard bands stand out and soft ones wear back, so no two are alike.
    for(let i=0;i<n;i++){
     const q=random(k*97+i*13),tall=h/n*(.7+.6*q),hard=i%2
     const next=r*(1.12-.62*Math.sin(Math.PI*Math.min(1,(i+1.6)/(n+1))**.8)+(hard?.16:-.05)+.12*(q-.5))
     x+=.5*(random(k*31+i)-.5);y+=.5*(random(k*53+i)-.5)
     f.cone(x,y,z,tall+.06,i?next+(hard?.25:0):w,next,hard?stone[(i+k)%3]:[0xe6a768,0xcf8450][i%4>>1]);z+=tall
     if(i>2&&i<8&&q>.5)f.ball(x+next*.8*Math.cos(q*40),y+next*.8*Math.sin(q*40),z-tall/2,next*.9,next*.8,tall*1.1,stone[(i+k+1)%3])
    }
    f.dome(x,y,z,r*.3,r*.72,k%3?0x7fae4c:stone[(k+1)%3])
   })}
   ;[[58,-56,30,5.2],[62,-30,21,4.4],[56,-4,37,6],[62,24,26,5],[46,44,33,5.6],[58,62,23,4.6],[18,60,18,3.6],[-8,64,28,5],[-48,62,35,5.8],[-64,42,22,4.4],[-66,14,30,5.2],[-64,-46,19,4]].forEach(([a,b,h,r],i)=>spire(a,b,h,r,i))
   // Craters from training, and a small round flyer on its pad.
   for(const [a,b,r] of [[-56,30,5],[14,34,4],[44,20,3.4]]){patch('earth',U+a,V+b,r,r,{level:-.9,margin:3,color:0xb9834a,round:1});for(let i=0;i<9;i++){const q=i*.698;rock(U+a+(r+1.6)*Math.sin(q),V+b+(r+1.6)*Math.cos(q),.35+.3*random(i*9+r),0xa9683f)}}
   group(()=>{
    const f=frame(U+10,V+50,1);f.pole(0,0,-.2,.35,4.2,0xb8b09e);f.pole(0,0,.12,.06,3.4,0xe8762c,rail)
    for(let i=0;i<3;i++)f.beam([1.9*Math.cos(i*2.09),1.9*Math.sin(i*2.09),.15],[1.1*Math.cos(i*2.09),1.1*Math.sin(i*2.09),1],.1,0x6b7480,rail)
    f.cone(0,0,.8,.7,1.3,2.1,0xf6f2e8);f.dome(0,0,1.5,1.7,2.1,0xf6f2e8);f.pole(0,0,1.4,.22,2.2,0xe8762c,skyline);f.dome(0,-.75,1.7,1.3,1.35,0x5fb4cf)
   })
   for(const [a,b,h] of [[14,-56,9],[15,-32,8],[16,-8,9],[-12,8,8],[-13,36,9],[-14,58,8],[34,-32,10],[-42,40,9],[-14,-46,8],[-14,-4,9],[40,-14,9]])tree(U+a,V+b,h,b%4?8:12)
   sign(U+7.5,V-72,0,'THUNDER MESA',{size:.75,board:0xc23b3b,letters:0xffd34d})
  }

  // ----------------------------------------- Critterton: the pet town
  function critterton(){
   const pink=0xff8fb8,sky=0x58b8ee,sun=0xffd23f,mint=0x63d6a4,plum=0x9a62d8
   // The fountain in the middle carries a rainbow.
   group(()=>{
    const f=frame(0,0,1);for(let i=0;i<20;i++){const q=i/20*TAU,g=(i+1)/20*TAU;f.beam([4.6*Math.cos(q),4.6*Math.sin(q),.3],[4.6*Math.cos(g),4.6*Math.sin(g),.3],.34,i%2?white:sky)}
    f.pole(0,0,-.1,.4,4.5,0x6fd0f2);f.pole(0,0,.2,1.7,.5,white);f.pole(0,0,1.8,.24,1.7,white);f.pole(0,0,2,.1,1.5,0x6fd0f2,rail);f.ball(0,0,2.7,1,1,1.2,sun)
    const bows=[0xf0524f,0xff9d3c,sun,0x5fce62,sky,plum]
    bows.forEach((c,k)=>{const r=8.4-k*.5;for(let i=0;i<14;i++){const q=i/14*Math.PI,g=(i+1)/14*Math.PI;f.beam([r*Math.cos(q),0,r*Math.sin(q)],[r*Math.cos(g),0,r*Math.sin(g)],.27,c,skyline)}})
   })
   // Shops shaped like what they sell, one in each quarter.
   const ring=(k,r=30)=>[r*Math.sin(k),r*Math.cos(k)]
   function shell(f,w,d,wall,door,h=3.2){walls(f,{w,d,h,wall,leaf:door,edge:white,wide:1.8,sill:.8,tall:1.4,pane:0xbdeaf7,floor:0xfbe6b8});f.box(-1.05,-d/2+.8,1.3,.1,1.4,2.2,door,near)}
   // Adoption house: a giant kennel with ears and a paw over the door.
   group(()=>{
    const f=frame(27,-25,1),w=12,d=9.4;shell(f,w,d,0xffe9b0,pink);front(f,{w,d,z:3.38,rise:3.4,roof:0xf0524f,wall:0xffe9b0,over:.8})
    f.ball(0,-d/2-.2,5,1.5,.4,1.2,plum);for(const [x,z] of [[-.85,5.7],[-.3,6.1],[.3,6.1],[.85,5.7]])f.ball(x,-d/2-.2,z,.5,.4,.62,plum)
    f.box(0,-d/2-.24,3.55,9,.2,1,pink,rail);f.text('WAGTAIL HOUSE',0,-d/2-.4,3.2,.66,white,rail)
    counter(f,w,d,.2,pink,[sun,sky,mint]);for(const s of both){f.pole(s*4.6,.6,.2,.3,.8,plum,furniture);f.pole(s*4.6,.6,.42,.12,.6,0xffe9f2,furniture)}
   })
   // Snack shop in a mushroom.
   group(()=>{
    const f=frame(27,25,1),w=9,d=9;shell(f,w,d,0xfff4e0,0xf0524f);f.cone(0,0,3.3,1.1,6.6,7.6,0xffe3c4);f.dome(0,0,4.3,4.6,7.6,0xf0524f)
    for(const [q,e] of [[0,.55],[1.1,.8],[2.2,.5],[3.3,.75],[4.3,.55],[5.3,.85],[.6,1.2]]){const r=7.6*Math.cos(e);f.ball(r*Math.cos(q-1.57),r*Math.sin(q-1.57),4.3+4.6*Math.sin(e),1.9,1.9,1.1,white)}
    f.box(0,-d/2-.3,3.02,5.6,.2,.9,sun,rail);f.text('MUNCHIES',0,-d/2-.44,2.72,.6,0xb03a30,rail);counter(f,w,d,.2,0xf0524f,[mint,sun,plum])
   })
   // Toy shop in a wrapped present.
   group(()=>{
    const f=frame(-27,25,3),w=10,d=9;shell(f,w,d,sky,sun,4.4);f.box(0,0,4.9,w+.9,d+.9,.8,0x3f97d6,skyline)
    for(const s of both)f.box(s*(w/2+.02),0,2.4,.3,1.3,4.3,sun);f.box(0,d/2,2.4,1.3,.32,4.3,sun);f.box(0,0,5.32,1.4,d+1,.1,sun,skyline);f.box(0,0,5.33,w+1,1.4,.1,sun,skyline)
    for(const s of both){f.ball(s*1.5,0,6.2,2.8,1.1,1.6,sun);f.ball(s*1.5,-.1,6.2,1.4,1.2,.7,0xe0ad1c)}f.ball(0,0,6,1.1,1.2,1.1,sun)
    f.text('TOY BOX',0,-d/2-.24,3.5,.8,white,rail);counter(f,w,d,.2,0xf0524f,[pink,sun,mint,plum])
   })
   // Game hall like an old television.
   group(()=>{
    const f=frame(-27,-25,3),w=12,d=8.6;shell(f,w,d,plum,mint,3.2);flat(f,{w,d,z:3.4,color:0x7d49bb,edge:mint,lip:.3})
    f.box(0,.6,6.5,9.6,5,5.4,0x7d49bb,skyline);f.box(-.9,-2,6.5,6.6,.4,4.3,0x20304a,skyline);f.box(3.6,-2,6.5,1.5,.4,4.3,0xc9b4e6,skyline)
    for(const z of [7.9,6.9])f.beam([3.6,-2.1,z],[3.6,-2.5,z],.36,sun,skyline);for(let i=0;i<4;i++)f.box(3.6,-2.25,5.7-i*.3,1,.1,.1,ink,rail)
    for(const s of both)f.beam([0,.6,9.2],[s*2.6,.6,12.4],.08,0xc9ced6,skyline)
    // A pixel creature of our own on the screen.
    ;['0110110','1111111','1011101','1111111','0111110','0101010'].forEach((r,j)=>[...r].forEach((c,i)=>c==='1'&&f.box(-.9+(i-3)*.62,-2.24,8.1-j*.6,.6,.1,.58,mint,skyline)))
    f.text('GAME DEN',0,-d/2-.24,2.86,.62,sun,rail);counter(f,w,d,.2,mint,[pink,sky,sun])
   })
   // Play yard: hoops, a slide, bowls and feeding dishes for real pets.
   for(const [a,b,c] of [[13,-17,pink],[13,17,sun],[-13,17,mint],[-13,-17,plum]]){
    const f=frame(a,b,1);for(let i=0;i<12;i++){const q=i/12*TAU,g=(i+1)/12*TAU;f.beam([.95*Math.cos(q),0,1.25+.95*Math.sin(q)],[.95*Math.cos(g),0,1.25+.95*Math.sin(g)],.09,i%2?c:white,rail)}
    f.pole(2.2,0,0,.24,.42,c,rail);f.pole(2.2,0,.22,.05,.32,0x8a5a38,furniture)
   }
   const candy=[pink,sky,sun,mint,plum]
   for(let i=0;i<10;i++){const q=.314+i*.628,[a,b]=ring(q,46);if(Math.min(Math.abs(a),Math.abs(b))>7){lamp(a,b,{pole:candy[i%5],light:0xfff3b8,h:3});}}
   for(let i=0;i<16;i++){const q=.2+i*.3927,[a,b]=ring(q,42);if(Math.min(Math.abs(a),Math.abs(b))>6.5)tree(a,b,5+random(i*7)*2.5,[4,8,9][i%3])}
   for(let i=0;i<28;i++){const [a,b]=ring(i*.2244+.1,16.4);if(Math.min(Math.abs(a),Math.abs(b))<5)continue;const f=frame(a,b,1);f.pole(0,0,0,.42,.04,0x3f9a4c,furniture);f.ball(0,0,.5,.5,.5,.34,candy[i%5])}
   for(const [a,b,t] of [[7,-9,2],[7,9,0],[-7,9,0],[-7,-9,2]])bench(a,b,t,candy[(a+b+20)%5])
   for(const [u,v,t] of [[48,6.6,3],[-48,-6.6,1]])sign(u,v,t,'CRITTERTON',{size:.7,board:plum,letters:sun,post:pink})
  }
 }
 const TAU=2*Math.PI
 // The nearest town is the one whose ground this is.
 function name(x,y){
  if(!lot||site<0)return
  const u=y-lot.y,v=x-lot.x
  if(Math.max(Math.abs(u),Math.abs(v))>half)return
  if(Math.hypot(u,v)<52)return 'Critterton'
  return towns.find(t=>Math.abs(u-t.u)<78&&Math.abs(v-t.v)<78)?.name||'Saturday Corners'
 }
 // Critters roam the lawns on paths worked out from the clock, so everyone
 // sees the same ones. [species, size, coat, u, v, reach].
 const pals=[[103,.62,0xff8fb8,14,-14,7],[104,.6,0x58b8ee,17,-10,6],[111,.7,0xffd23f,12,-22,6],[135,.62,0x9a62d8,15,14,7],[6,.52,0x63d6a4,18,20,8],[122,.5,0xff9d3c,11,22,5],
  [103,.58,0x63d6a4,-14,13,7],[105,.6,0xf0524f,-17,18,6],[113,.68,0x58b8ee,-12,22,6],[72,.72,0xff8fb8,-15,-14,6],[121,.6,0x9a62d8,-18,-18,7],[135,.6,0xffd23f,-11,-22,6],[131,.62,0x63d6a4,7.5,-7.5,4],[123,.6,0xff8fb8,-7.5,7.5,4]]
  .map(([type,scale,coat,u,v,reach],i)=>({u,v,reach,i,animal:{type,scale,coat,id:0,resident:true,publicPen:true,color:0,name:'Critter'}}))
 let target=null,lookedAt=-1
 const away=new Set()
 function pose(q,time){
  const leg=9+q.i%4,n=Math.floor(time/leg+q.i*.37),f=time/leg+q.i*.37-n,r=q.animal
  const spot=k=>{const a=6.283*random(q.i*131+k*17),d=q.reach*Math.sqrt(random(q.i*57+k*29));return [q.u+d*Math.sin(a),q.v+d*Math.cos(a)]}
  const [u,v]=spot(n),[a,b]=spot(n+1),span=Math.hypot(a-u,b-v),run=Math.min(.7,span/(1.5*leg)+.12),t=Math.min(1,f/run),e=t*t*(3-2*t)
  const turn=Math.atan2(a-u,b-v),[c,d]=spot(n+2),after=Math.atan2(c-a,d-b),bend=Math.max(0,(f-.86)/.14)
  ;[r.x,r.y]=at(u+(a-u)*e,v+(b-v)*e)
  r.a=turn+Math.atan2(Math.sin(after-turn),Math.cos(after-turn))*bend*bend*(3-2*bend)
  r.motion=t<1?Math.min(1,6*t*(1-t)*span/(run*leg)/1.3):0;r.phase=(n+e)*0+e*span*3.4/r.scale+q.i
  const act=t<1?'':decide.slot(r.type,q.i*41+3,n),held=t<1?0:Math.max(0,Math.sin((f-run)/(1-run)*3.1416))
  r.graze=act==='eat'||act==='drink'?.7*held:0;r.doze=act==='rest'?Math.min(1,1.6*held):0;r.glance=.24*Math.sin(time*.9+q.i)*(1-r.motion)*(1-r.doze);r.sipping=false
  r.z=mesh.footing(r.x,r.y,mesh.terrainLevel(r.x,r.y)+.4)
  return r
 }
 function populate(x,y,time,push,range=76){
  if(!lot||!mesh||site<0||Math.hypot(x-lot.x,y-lot.y)>range+36)return
  const enabled=t=>globalThis.worldContent?.speciesEnabled?.(t)??true
  for(const q of pals){
   if(away.has(q.i)||!enabled(q.animal.type)||mesh.impactArea?.(...at(q.u,q.v)))continue
   const r=pose(q,time);if((r.x-x)**2+(r.y-y)**2<range*range)push(r,-3)
  }
 }
 // A critter in reach and in view can be adopted, like any other pet.
 function tick(){
  if(!lot||site<0){target=null;return}
  if(s.time-lookedAt<.12&&s.time>=lookedAt)return
  lookedAt=s.time;target=null
  if(!s.walk||s.rover||s.riding||s.wings||s.swim||s.trip||s.body||panel||paused)return
  const [x,y]=alpine.local(s)
  if(Math.hypot(x-lot.x,y-lot.y)>48)return
  const list=[]
  for(const q of pals){
   if(away.has(q.i)||!Number.isFinite(q.animal.x))continue
   const {x:a,y:b,scale=1}=q.animal,range=Math.hypot(a-x,b-y)
   if(range<3)list.push({q,key:q.i,x:a,y:b,z:q.animal.z??mesh.elevation(a,b),h:.8*scale,r:.3*scale,range,facing:.55,open:true})
  }
  target=list.length?aiming.pick('critter',aiming.line(),list)?.q??null:null
 }
 function use(){
  if(!target)return false
  const r=target.animal,before=companions.pets.length
  companions.adopt(r.type,0,r.scale,r.x,r.y,r.a,r.coat)
  if(companions.pets.length>before)away.add(target.i)
  target=null;return true
 }
 // Chosen once for each world, before its edits replay, and saved with it.
 // The slope around the pad moves too, so builds there also count.
 const key='perigee.townLot',slope=92
const ground=p=>({x:p.x,y:p.y-half,half:{u:half,v:half},margin:slope})
 function choose(log){
  const vault=globalThis.worldVault
  if(!vault)return 0
  let saved=vault.getItem(key)
  if(saved==null){
   const i=lots.findIndex(p=>farmland.vacant(ground(p),log,vault.current))
   vault.setItem(key,saved=String(i<0?lots.length:i))
  }
  return Math.min(lots.length,Number(saved)|0)
 }
 // An invite key says whether the room began with the towns (civic.invite).
 // Older rooms keep their ground. In the public world the towns take the first
// site nobody had built on, by the edits the server calls older.
const crowded=log=>lots.map((_,i)=>i).filter(i=>!farmland.vacant(ground(lots[i]),log))
const everyone=typeof sharedRoom==='string'?sharedRoom:'6e6d63776f72a0000000000000000001'
function inRoom(k,taken){
 if(k!==everyone)return '0123'.includes(k[16])?0:lots.length
 const i=lots.findIndex((_,i)=>!taken?.has(i))
 return i<0?lots.length:i
}
 return {kit,lots,towns,half,pals,choose,inRoom,crowded,build,name,populate,tick,use,get target(){return target&&{name:species[target.animal.type]}},get places(){return places},get lot(){return lot},get site(){return site},structures:()=>built}
})()
