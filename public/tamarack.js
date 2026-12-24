// Tamarack Hollow: a village of bell founders in a wooded bowl northeast of
// Amberwood. The village, its people and its giant are our own inventions.
// Ground, walls, doors and trees come from the same kit as every other town
// (townland.kit), so everything here chops, burns, breaks and ages alike.
// u is metres north and v metres east of the middle of the pad.
globalThis.tamarack=(()=>{
 const half=120,slope=70,both=[-1,1]
 // The second site is only for worlds with something already built on the first.
 const lots=[{x:6150,y:5550,z:139},{x:6600,y:3900,z:220}]
 const [structure,rail,furniture,,trim,skyline,near]=[0,1,2,3,4,5,6]
 const oak=0x6b4529,dark=0x3b2a20,copper=0xb8673a,patina=0x4f9484,cream=0xf0e4c8,slate=0x4a5058,brick=0x9a4e38,stone=0x8d877c,lane=0x8a7355,iron=0x2c2a2b,warm=0xffd98a
 const leaves=[0xc2401f,0xd9691f,0xe8a62c,0xb8752a]
 // Bellwether walks one ring in the woods, once around the village. No tree
 // is planted on it.
 const giant=[60000001,60000002]
 const ring=Array.from({length:96},(_,i)=>{const q=i/96*2*Math.PI,c=Math.cos(q),s=Math.sin(q);return [107*Math.sign(c)*Math.abs(c)**.55,-7+97*Math.sign(s)*Math.abs(s)**.55]})
 const random=n=>{n=Math.imul(n^n>>>15,0x2c1b3c6d);n=Math.imul(n^n>>>12,0x297a2d39);return ((n^n>>>15)>>>0)/4294967296}
 let mesh,lot=null,site=-1,places=[],built=[],solid=[]
 const at=(u,v)=>[lot.x+v,lot.y+u]

 function build(m,index){
  mesh=m;lot=lots[index]||null;site=-1;places=[];built=[];solid=[]
  if(!m.townOpen)lot=null
  tamarack.settle?.(lot)
  if(typeof giants!=='undefined')giant.forEach((id,i)=>giants.lodge(id,lot===lots[i]?[lots[i].x,lots[i].y,.03,0,3,-1,ring]:null))
  if(!lot)return
  site=m.groundsDistrict(lot.x,lot.y,lot.z,half,half,slope,0x8f7a3e)
  if(site<0||!m.townOpen(site,lot.x,lot.y,lot.z,half,0x94813f))throw Error('No room for Tamarack Hollow')
  const {patch,member,group,frame,tree,walls,window_,gable,front,flat,lounge,counter,picket,lamp,bench,mailbox,rock,sign,road,roads}=townland.kit(m,lot,site,built)
  const keep=(u,v,w,d)=>solid.push([u,v,w,d])

  // ------------------------------------------------------- the ground
  // The village street, and a terrace above it for the upper lane.
  patch('lawn',-12,0,36,112,{margin:14});patch('lawn',80,0,38,112,{level:3.2,margin:12})
  patch('lawn',-94,0,24,112,{level:-.4,margin:14})
  m.townPond(-62,-58,12,36)
  patch('paving',4.8,7,1.8,40,{color:0xb0a48e});patch('paving',-4.8,-8,1.8,26,{color:0xb0a48e})
  road(0,0,3,104,{color:0x6a625a,side:0xb0a48e,line:0});road(27,6,25,2.4,{color:lane,side:0,line:0});road(49,0,2.6,88,{color:lane,side:0,line:0})
  road(-24,-78,23,2.2,{color:lane,side:0,line:0});road(-92,-40,2.2,48,{color:lane,side:0,line:0});road(-84,-78,9,2.2,{color:lane,side:0,line:0})
  for(const lay of roads)lay()
  // The green, where the first bell fell and stayed.
  patch('lawn',-34,44,15,24,{color:0x7f8a3c,round:1})
  for(const [a,b,w,d] of [[0,0,6,106],[27,6,27,4],[49,0,4.2,90],[-24,-78,25,4],[-92,-40,4,50],[-84,-78,11,4],[-62,-58,15,40],[-34,44,14,22]])keep(a,b,w,d)

  // ------------------------------------------------------- shared shapes
  const step=(f,x,d)=>f.box(x,-d/2-.7,.08,2.3,1.1,.2,stone)
  function chimney(f,x,y,z,h,w=1){f.box(x,y,z+h/2,w,w*.9,h,brick,skyline);f.box(x,y,z+h,w+.26,w*.9+.26,.24,stone,skyline)}
  // A bell of any size: flared lip, waist, shoulder and crown.
  function bell(f,x,y,z,k,color=copper){
   f.cone(x,y,z,.22*k,.62*k,.52*k,color);f.cone(x,y,z+.22*k,.5*k,.52*k,.37*k,color);f.dome(x,y,z+.72*k,.24*k,.37*k,color)
   f.pole(x,y,z+.93*k,.14*k,.08*k,iron);f.pole(x,y,z-.07*k,.2*k,.1*k,iron)
  }
  function cottage(u,v,turn,{w=10.5,d=8.2,wall,roof,door,porch=true}){
   keep(u,v,d/2+3,w/2+2)
   group(()=>{
    const f=frame(u,v,turn),{box}=f
    walls(f,{w,d,leaf:door,wall,door:-1,h:3,edge:cream,floor:0x9a6a42});gable(f,{w,d,z:3.18,rise:3.1,roof,wall,over:.7});step(f,-1,d)
    chimney(f,w/2-1.4,1.2,3.4,4.4)
    // One steep dormer, and a woodpile under the eaves.
    box(2,-d/2+1.7,4.7,2,2,1.6,wall);for(const s of both)f.side(-d/2+1.6,2+s*1.35,5.1,2,6.3,2.6,.18,roof);window_(f,2,-d/2+.68,4.7,1.1,.9,cream,warm,0)
    for(let j=0;j<3;j++)for(let i=0;i<6-j;i++)f.beam([-w/2-.75,-1.4+i*.34+j*.17,.17+j*.3],[-w/2-.2,-1.4+i*.34+j*.17,.17+j*.3],.16,j%2?0x8a5a34:0x7a4c2c,rail)
    if(porch){f.pitch(-.4,-d/2-2,2.55,-d/2,3.1,5.6,.16,roof);for(const s of both)f.pole(-.4+s*2.6,-d/2-1.8,-.1,2.65,.09,cream,near)}
    lounge(f,w,d,.2,door)
   })
   const s=turn===1?-1:1;mailbox(u+s*(d/2+4.4),v+(turn===1?2.6:-2.6),turn,door)
  }

  // ------------------------------------------------------- the village
  // The foundry: a tall brick hall, open to the street, with the casting pit.
  keep(17.5,-46,9,15)
  group(()=>{
   const f=frame(17.5,-46,1),{box,pole,beam}=f,w=24,d=13,h=6.4
   walls(f,{w,d,h,wall:brick,edge:stone,wide:4.4,sill:1.6,tall:2.8,pane:warm,floor:0x6b6257});front(f,{w,d,z:h+.18,rise:4.2,roof:slate,wall:brick,over:.7})
   for(const s of both)for(const x of [4.6,8.2])window_(f,s*x,-d/2,3.4,1.7,2.8,stone,warm,0)
   box(0,-d/2-.24,h-1.1,15,.24,1.5,dark,rail);f.text('BELL FOUNDRY',0,-d/2-.42,h-1.62,1.05,0xf2c667,rail)
   f.cone(8.4,3.2,0,17,1.7,1.05,brick);pole(8.4,3.2,16.8,.5,1.3,stone,skyline)
   // Furnace, crane and three bells waiting to be tuned.
   box(-8.4,3.6,1.5,4.4,3.6,3,0x6f4436,furniture);box(-8.4,1.76,1.1,1.7,.1,1.2,0xff9a3c,furniture);f.cone(-8.4,3.6,3,3.2,1.5,.7,0x6f4436)
   beam([-3,2,.2],[-3,2,5.6],.2,oak,furniture);beam([-3,2,5.4],[3.4,2,5.4],.17,oak,furniture);beam([2.6,2,5.4],[2.6,2,2.5],.04,iron,furniture)
   bell(f,2.6,2,.95,1.7,0xd08648);pole(2.6,2,.2,.12,1.9,0x3a332c,furniture);bell(f,6.4,-2.4,.25,1.15,patina);bell(f,8.6,-2.8,.25,.85,copper)
  })
  // The clockmaker, with a dial that fills the gable.
  keep(10.4,-27,6,5)
  group(()=>{
   const f=frame(10.4,-27,1),w=9.4,d=9,h=4.2
   walls(f,{w,d,leaf:copper,h,wall:0x3f5f63,edge:cream,sill:.7,tall:2});front(f,{w,d,z:h+.18,rise:5.4,roof:0x5a3a34,wall:0x3f5f63,over:.6});step(f,0,d)
   f.beam([0,-d/2-.12,h+2],[0,-d/2-.4,h+2],1.55,cream,skyline);f.beam([0,-d/2-.1,h+2],[0,-d/2-.34,h+2],1.75,copper,skyline)
   for(let i=0;i<12;i++){const q=i/12*TAU;f.box(1.25*Math.sin(q),-d/2-.43,h+2+1.25*Math.cos(q),.13,.06,.24,dark,skyline)}
   f.beam([0,-d/2-.46,h+2],[.55,-d/2-.46,h+2.6],.06,dark,skyline);f.beam([0,-d/2-.46,h+2],[-.2,-d/2-.46,h+3.1],.045,dark,skyline)
   f.box(0,-d/2-.22,3.62,7.4,.2,.8,dark,rail);f.text('CLOCKS',0,-d/2-.36,3.34,.56,0xf2c667,rail);counter(f,w,d,.2,oak,[copper,cream,patina])
  })
  // The cider house: a barn cut from tamarack logs, with its press outside.
  keep(61,7,9,11)
  group(()=>{
   const f=frame(61,7,1),{box,pole,beam}=f,w=15,d=10,h=3.8
   walls(f,{w,d,h,wall:0x7d5534,edge:dark,wide:2.4,sill:.9,tall:1.7,pane:warm});gable(f,{w,d,z:h+.18,rise:4.6,roof:0x54604a,wall:0x7d5534,over:1})
   for(let i=0;i<7;i++)for(const s of both){
    const y=s*(d/2+.02),z=.45+i*.54,c=i%2?0x855c39:0x70492b
    // The logs of the front stop at the doorposts.
    if(s<0&&i<4)for(const q of both)beam([q*1.36,y,z],[q*(w/2+.3),y,z],.16,c,furniture)
    else beam([-w/2-.3,y,z],[w/2+.3,y,z],.16,c,s<0&&i<5?furniture:near)
   }
   box(0,-d/2-.34,4.15,8.6,.2,.95,dark,rail);f.text('CIDER HOUSE',0,-d/2-.48,3.82,.66,0xe8a62c,rail);counter(f,w,d,.2,oak,[0xc2401f,0xe8a62c,0x8a9a3c]);chimney(f,-5,1.6,4.4,5.6,1.2)
   for(let i=0;i<4;i++){const x=9+i%2*1.15,y=-3+(i>>1)*1.2;pole(x,y,0,1.05,.46,0x8a5a34,rail);for(const z of [.2,.78])pole(x,y,z,.07,.49,iron,rail)}
   pole(-9.6,-3,0,.5,1.2,stone,rail);for(const s of both)beam([-9.6+s*.95,-3,.4],[-9.6+s*.95,-3,2.9],.13,oak,rail);beam([-10.8,-3,2.85],[-8.4,-3,2.85],.17,oak,rail);pole(-9.6,-3,1,1.8,.11,iron,rail);pole(-9.6,-3,.5,.62,.72,0x8a5a34,rail)
  },'cabin')
  // The schoolhouse. Its small bell was the first one cast here.
  keep(16.5,56,8,9)
  group(()=>{
   const f=frame(16.5,56,1),w=12,d=9.6,h=3.8
   walls(f,{w,d,leaf:patina,h,wall:0xa83e2e,edge:cream,wide:1.6,sill:.9,tall:1.9});front(f,{w,d,z:h+.18,rise:3.8,roof:slate,wall:0xa83e2e,over:.6});step(f,0,d)
   for(const a of both)for(const b of both)f.pole(a*.95,-2.4+b*.95,6.4,3.3,.12,cream,skyline)
   f.box(0,-2.4,6.9,2.4,2.4,1,cream,skyline);f.cone(0,-2.4,9.6,2.3,1.75,.05,slate);bell(f,0,-2.4,7.9,1.15,0xd08648)
   f.text('SCHOOL',0,-d/2-.22,4.3,.6,cream,rail)
   for(let i=0;i<6;i++)f.box((i%3-1)*3,-.4+(i>2?2.2:0),.62,1.3,.6,.08,0x9a6a42,furniture)
   f.box(0,d/2-.24,1.9,5.6,.08,1.5,0x2f4a3c,furniture)
  })
  // The inn on the shady side, two floors under one long roof.
  keep(-11,-24,6,9)
  group(()=>{
   const f=frame(-11,-24,3),{box}=f,w=16,d=9.6
   walls(f,{w,d,leaf:0x8a2f26,h:3.2,wall:cream,edge:oak,wide:1.7,floor:0x80573a,pane:warm});box(0,0,3.45,w+.7,d+.9,.24,oak)
   for(const s of both){box(0,s*(d/2+.2),4.95,w+.4,.2,2.8,cream);box(s*(w/2+.1),0,4.95,.2,d+.5,2.8,cream)}
   for(let i=0;i<5;i++){window_(f,(i-2)*3.1,-d/2-.24,4.9,1.2,1.4,oak,warm,0);if(i<4)for(const q of both)f.beam([(i-1.5)*3.1-q*.42,-d/2-.34,3.6],[(i-1.5)*3.1+q*.42,-d/2-.34,6.3],.07,oak,near)}
   gable(f,{w:w+.4,d:d+.6,z:6.35,rise:3.6,roof:0x6a3c30,wall:cream,over:.8});chimney(f,5.4,1.4,6.8,5,1.2);chimney(f,-5.4,1.4,6.8,5,1.2);step(f,0,d)
   f.beam([3.4,-d/2,3],[3.4,-d/2-1.7,3],.07,iron,near);box(3.4,-d/2-1.05,2.35,.1,1.1,.9,dark,rail);bell(f,3.4,-d/2-1.05,2.1,.42,0xe0a847)
   box(0,-d/2-.4,3.8,7,.1,.86,dark,rail);f.text('THE QUIET BELL',0,-d/2-.5,3.55,.5,0xf2c667,rail);lounge(f,w,d,.2,0x8a2f26);counter(f,w,d,.2,oak,[0xc2401f,cream,patina])
  })
  cottage(-15.5,82,3,{wall:0x8fa39a,roof:0x6a3c30,door:0xc2401f});cottage(15.5,82,1,{wall:0xe6d6b8,roof:slate,door:patina})
  for(const [v,wall,roof,door] of [[-74,0xb8c2b0,0x5a3a34,0xb0472e],[-46,0xe2c79a,slate,0x3f5f63],[-20,0x9fb0b8,0x6a4a34,0xd9862c],[34,0xd8a583,0x4a4a48,0x3c6b52],[62,0xefe3cb,0x7a4030,0x35506b]])cottage(61,v,1,{wall,roof,door,porch:v%4===0})

  // ------------------------------------------------------- the shops
  // Main Street stands wall to wall. One builder, so a shop is its colours,
  // its storeys, its roof and what it sells. The ground floor is a room.
  function shop(v,w,side,{floors=2,wall,edge=cream,roof='flat',tiles=slate,word,letters=cream,board=dark,awning,goods=[copper,cream,patina],door=0,brow}){
   const d=10,low=3.5,storey=3.1,u=side*(5.6+d/2),top=low+.18+(floors-1)*storey
   keep(u,v,d/2+1,w/2+.4)
   group(()=>{
    const f=frame(u,v,side>0?1:3),{box}=f,face=-d/2
    walls(f,{w,d,h:low,wall,edge,door,wide:1.5,sill:.55,tall:1.9,pane:0xbfe0e4,floor:0x9a6a42})
    if(floors>1){
     box(0,0,(low+.18+top)/2,w,d,top-low-.18,wall)
     const n=Math.max(2,Math.round(w/3))
     for(let k=1;k<floors;k++)for(let i=0;i<n;i++)for(const s of both){
      const x=(i+.5)*w/n-w/2,z=low+.18+(k-.5)*storey
      window_(f,x,s*d/2,z,1.05,1.7,edge,0x9fc4cf,0);if(s<0)box(x,face-.14,z+1.05,1.5,.26,.2,edge,near)
     }
    }
    // The signboard over the window, and an awning that shades the walk.
    box(0,face-.14,low-.12,w-.3,.24,.78,board);f.text(word,0,face-.3,low-.36,.52,letters)
    if(awning)for(let i=0,n=Math.round(w/.62);i<n;i++){const a=(w-.5)/n,x=(i+.5)*a-(w-.5)/2;f.pitch(x,face-1.45,2.42,face-.1,3.0,a+.01,.05,awning[i%2],rail);box(x,face-1.45,2.31,a+.01,.05,.24,awning[i%2],rail)}
    if(roof==='flat'){
     flat(f,{w,d,z:top,color:0x5b5750,edge:wall,lip:.6})
     box(0,face-.24,top+.62,w+.3,.62,.3,edge,skyline);box(0,face-.12,top+.32,w+.1,.34,.3,edge,skyline)
     for(let i=0,n=Math.round(w/1.1);i<n;i++)box((i+.5)*w/n-w/2,face-.36,top+.38,.16,.34,.34,edge,near)
     if(brow)box(0,face-.1,top+1.15,w*.42,.3,.9,edge,skyline)
    }else if(roof==='steep'){
     // A mansard: steep slate on every side, a flat lid and round-headed dormers.
     const r=2.7,i=1.15
     box(0,0,top+.1,w+.7,d+.7,.3,edge,skyline)
     for(const s of both){f.pitch(0,s*(d/2+.1),top+.2,s*(d/2-i),top+r,w+.1,.22,tiles);f.side(0,s*(w/2+.1),top+.2,s*(w/2-i),top+r,d+.1,.22,tiles)}
     box(0,0,top+r/2,w-1.7,d-1.7,r-.1,tiles,skyline);box(0,0,top+r+.06,w-2*i+.3,d-2*i+.3,.26,edge,skyline)
     const n=Math.max(2,Math.round(w/4))
     for(let k=0;k<n;k++){const x=(k+.5)*w/n-w/2;box(x,face+.55,top+1.3,1.5,1.3,1.7,tiles,skyline);window_(f,x,face-.1,top+1.25,.95,1.25,edge,0x9fc4cf,0);f.beam([x,face-.2,top+2.05],[x,face+1.1,top+2.05],.78,tiles,skyline)}
     chimney(f,w/2-1.3,2,top+r,2.2)
    }else{
     front(f,{w,d,z:top,rise:3.7,roof:tiles,wall,over:.5});window_(f,0,face-.02,top+1.25,1.6,1.3,edge,0x9fc4cf,0)
     for(let k=0;k<Math.floor(top/.62)-6;k++)box(0,face-.115,low+.5+k*.62,w,.05,.07,edge===cream?0x4d7f8a:edge,near)
    }
    counter(f,w,d,.2,oak,goods)
   })
   return {u,v,d,top}
  }
  const candy=[0xc2401f,0xe8a62c,cream,0x8a9a3c]
  shop(-15.4,13,1,{floors:3,wall:0x74382f,edge:0xc9a58c,roof:'steep',word:'HARDWARE',awning:[0x8a2f38,0xe9dcc6],goods:[iron,copper,0x8a5a34]})
  shop(-3.1,11,1,{wall:0xd9772e,edge:0xf1dfb8,word:'MAPLE LUNCH',board:0xf0e4c8,letters:0xb8321f,awning:[0x55704a,0xe9e2c4],goods:candy,brow:true})
  shop(26.6,8.6,1,{floors:3,wall:0xc9a878,edge:0x8a6a4a,word:'POST',goods:[cream,0xb0472e]})
  shop(35.6,9,1,{wall:0x3f7f8c,edge:cream,roof:'front',tiles:0x3d4650,word:'BOOKS',awning:[0xa58a3a,0xa58a3a],goods:[0x8a2f26,0x35506b,0xe8a62c,0x3c6b52]})
  shop(-9,13,-1,{floors:3,wall:0x9c4a34,edge:0xe2d3b4,roof:'steep',tiles:0x44505a,word:'TOWN HALL',board:0x35506b,goods:[cream,oak]})
  shop(2.2,8.8,-1,{wall:0xe0b04e,edge:cream,word:'BAKERY',awning:[0xd8583a,0xf4e8cc],goods:[0xd9a35a,0xc98a4a,cream]})
  shop(11.9,10,-1,{wall:0x5f7d56,edge:0xe9dcc0,word:'GROCER',awning:[0x3c6b52,0xe9e2c4],goods:candy,brow:true})
  // The picture house, with a lit marquee and its name down a fin.
  {const {u,v,d,top}=shop(16,12,1,{wall:0x7d8450,edge:0xe6d9a8,word:'TICKETS',board:0x5a2420,letters:0xf2c667,goods:candy})
   group(()=>{
    const f=frame(u,v,1),{box}=f,face=-d/2
    box(0,face-1.15,4.3,10,2.1,1.15,0x5a2420);box(0,face-2.24,4.3,9.4,.1,.85,0xfff0c4,14);f.text('THE LAST TRAIN',0,face-2.32,4.04,.52,0x8a1f1a,rail)
    for(const z of [3.74,4.88])for(let i=0;i<13;i++)f.globe((i-6)*.8,face-2.26,z,.17,0xffe3a0)
    box(0,face-.75,top+.9,1.25,1.2,6.6,0xb8321f,skyline);box(0,face-.75,top+4.4,1.55,1.4,.3,0xf2c667,skyline)
    ;[...'LANTERN'].forEach((c,i)=>f.text(c,0,face-1.42,top+3.3-i*.86,.66,0xffe9b0,skyline))
   })}
  // The barber, one low room with a turning pole.
  shop(43.4,6,1,{floors:1,wall:0xb8452f,edge:cream,word:'BARBER',goods:[cream,0x9fc4cf],brow:true})
  {const f=frame(5.1,40.9,1);f.pole(0,0,1.05,1.5,.13,cream,rail);for(let i=0;i<5;i++)f.pole(0,0,1.15+i*.28,.12,.14,i%2?0x35506b:0xc2301f,rail);for(const z of [.95,2.5])f.pole(0,0,z,.14,.18,iron,rail)}
  // Telephone poles down the shady kerb, with wires that sag between them.
  {const pole=v=>[-3.6,v],line=[-97,-67,-37,-7,23,53,83],hang=[]
   for(const v of line){const [u]=pole(v),f=frame(u,v,1);f.pole(0,0,-.2,9,.13,0x4a3526);for(const z of [7.7,8.4])f.beam([0,-1,z],[0,1,z],.07,0x4a3526,structure);hang.push(f)}
   for(let i=0;i+1<line.length;i++)for(const y of [-.85,.85])for(let k=0;k<4;k++){const sag=t=>8.5-4*.9*t*(1-t),a=k/4,b=a+.25;hang[i].beam([30*a,y,sag(a)],[30*b,y,sag(b)],.018,iron,near)}}

  // ------------------------------------------------------- the mill
  keep(-39,-46,9,9)
  group(()=>{
   const f=frame(-39,-46,1),{box,beam,pole}=f,w=11,d=9,h=3.4
   walls(f,{w,d,leaf:oak,h,wall:stone,edge:oak,wide:1.8});box(0,0,4.7,w,d,2.4,0x7d5534);gable(f,{w,d,z:5.9,rise:3.6,roof:0x54604a,wall:0x7d5534,over:.7});step(f,0,d)
   for(const s of both)window_(f,s*3,-d/2-.02,4.7,1.2,1.2,oak,warm,0)
   pole(0,1,.2,.5,1.5,stone,furniture);pole(0,1,.7,.42,1.4,0x9c968a,furniture);beam([0,1,1],[0,1,3.4],.12,oak,furniture)
   // An overshot wheel at the edge of the pond.
   const x=-w/2-1.3,r=3.3,z=2.5
   beam([x-1,0,z],[-w/2+.4,0,z],.2,iron)
   for(const s of [-.75,.75])for(let i=0;i<16;i++){const q=i/16*TAU,g=(i+1)/16*TAU;beam([x+s,r*Math.cos(q),z+r*Math.sin(q)],[x+s,r*Math.cos(g),z+r*Math.sin(g)],.12,oak);if(i%2)beam([x+s,0,z],[x+s,r*Math.cos(q),z+r*Math.sin(q)],.08,oak,rail)}
   for(let i=0;i<16;i++){const q=i/16*TAU;beam([x-.75,r*Math.cos(q),z+r*Math.sin(q)],[x+.75,r*Math.cos(q),z+r*Math.sin(q)],.15,0x8a5a34,rail)}
  })
  // A covered bridge over the narrow end of the pond.
  group(()=>{
   const f=frame(-62,-78,1,0+m.townLevel(...at(-46,-78))),{box,beam}=f,l=32,w=5
   box(0,0,.02,w,l,.3,0x8a6440);for(const s of both){box(s*w/2,0,.75,.16,l,1.2,0x9a3f2e);box(s*w/2,0,3.35,.16,l,.7,0x9a3f2e)
    for(let i=0;i<=8;i++){const y=(i/8-.5)*(l-.4);box(s*w/2,y,1.9,.24,.24,3.7,oak);if(i<8)beam([s*w/2,y,1.35],[s*w/2,y+l/8,3.05],.09,oak,near)}
    box(s*(w/2-.4),0,-.75,.5,l-1,1.3,stone)}
   for(const s of both){f.side(0,s*(w/2+.7),3.35,0,5.5,l+1.6,.2,0x54604a);for(const e of both)for(let i=0;i<4;i++)box(0,e*(l/2),3.8+i*.42,w*(1-(i+.7)/4.4),.16,.44,0x9a3f2e)}
  },'cabin')
  picket(-13.5,-50,-13.5,-62,oak,1.1,.9)
  for(let i=0;i<5;i++)rock(-47.4-random(i)*1.5,-30+i*4.4-20*(i>2),.7+random(i+9)*.5,stone)

  // ------------------------------------------------------- the green
  // The great bell that would not ring, sunk where it was dropped.
  group(()=>{
   const f=frame(-35,46,1)
   f.cone(0,0,-.7,1.2,3.9,3.3,patina);f.cone(0,0,.5,2.6,3.3,2.35,patina);f.dome(0,0,3.1,1.4,2.35,patina);for(const [z,r] of [[.42,3.42],[2.5,2.55]])f.pole(0,0,z,.2,r,copper);f.pole(0,0,4.4,.6,.4,copper)
   f.beam([-1.2,-3.1,.5],[-.7,-2.62,1.7],.07,iron,rail);f.beam([-.7,-2.62,1.7],[-1,-2.38,2.6],.06,iron,rail)
  },'none')
  for(let i=0;i<8;i++){const q=i/8*TAU+.39;if(i!==6)bench(-35+8.6*Math.sin(q),46+13*Math.cos(q),Math.abs(Math.sin(q))>.6?(Math.sin(q)>0?1:3):(Math.cos(q)>0?2:0),oak)}
  // Round prints as wide as a cart, pressed into the wood's edge.
  for(let i=0;i<7;i++){const u=-80-(i%2)*7,v=16+i*12;patch('earth',u,v,2.9,2.9,{level:-.95,margin:1.6,color:0x6b5a38,round:1});keep(u,v,5,5)}
  sign(6.6,-96,2,'TAMARACK HOLLOW',{size:.62,board:dark,letters:0xf2c667,post:oak});sign(6.6,96,0,'TAMARACK HOLLOW',{size:.62,board:dark,letters:0xf2c667,post:oak})
  for(let i=0;i<13;i++)lamp((i%2?1:-1)*3.55,-90+i*15,{pole:iron,light:warm,h:3.4})
  for(const v of [-60,-6,50,76])lamp(52.4,v,{pole:iron,light:warm,h:3.2})

  // ------------------------------------------------------- the woods
  // Maple, birch, aspen, beech and tamarack, thick at the rim, none where
  // somebody lives, walks or needs to see out.
  const free=(u,v,r)=>solid.every(([a,b,w,d])=>Math.max(Math.abs(u-a)-w,Math.abs(v-b)-d)>r)
  const stand=[]
  for(let i=0;stand.length<230&&i<4000;i++){
   const u=(random(i*2+11)*2-1)*(half-3),v=(random(i*2+5077)*2-1)*(half-3),rim=Math.max(Math.abs(u),Math.abs(v))/half
   if(random(i+909)>.16+1.1*rim**3||!free(u,v,3.4)||ring.some(([b,a])=>Math.hypot(a-u,b-v)<9)||stand.some(([a,b])=>Math.hypot(a-u,b-v)<4.3))continue
   const [x,y]=at(u,v);if(m.waterDepth(x,y)>.01)continue
   stand.push([u,v]);tree(u,v,7+random(i+33)*8.5,[6,6,11,10,14,6,15][Math.floor(random(i+71)*7)])
  }
  // Raked leaves by the doors.
  for(let i=0;i<16;i++){const v=-88+i*12,u=(i%2?1:-1)*(7.6+random(i)*.8);if(!free(u,v,-1.2))continue;const f=frame(u,v,1);f.ball(0,0,.12,1.7,1.4,.8,leaves[i%4]);f.ball(.5,.3,.08,1.1,1.2,.6,leaves[(i+1)%4])}

  places=[{id:'hollow',name:'Tamarack Hollow',place:'Bell founders in the autumn hills',icon:'M16 4v3M9 22q0-13 7-15q7 2 7 15l3 3H6ZM13 27h6',x:lot.x+88,y:lot.y,yaw:-Math.PI/2,tilt:.02,landmark:true,town:true}]
 }
 const TAU=2*Math.PI
 function name(x,y){return lot&&site>=0&&Math.max(Math.abs(x-lot.x),Math.abs(y-lot.y))<=half?'Tamarack Hollow':undefined}

 // Chosen once for each world, before its edits replay, and saved with it.
 const key='perigee.hollowLot'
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
 // Rooms made in a world with the hollow say so in their key (civic.invite).
 // The public world opens it on the first site nobody had built on.
 const crowded=log=>lots.map((_,i)=>i).filter(i=>!farmland.vacant(ground(lots[i]),log))
 const everyone=typeof sharedRoom==='string'?sharedRoom:'6e6d63776f72a0000000000000000001'
 function inRoom(k,taken){
  if(k!==everyone)return '567def'.includes(k[12])?0:lots.length
  const i=lots.findIndex((_,i)=>!taken?.has(i))
  return i<0?lots.length:i
 }
 return {lots,half,giant,ring,choose,inRoom,crowded,build,name,get places(){return places},get lot(){return lot},get site(){return site},structures:()=>built}
})()
// The people of the hollow. a and b are metres north and east of the middle.
;(()=>{
 const base={eyes:1.15,head:1.08,smile:.6}
 const folk=[
  ['orla','Orla Venn','Master founder',9.2,-46,{...base,skin:0xb87a52,cut:'bun',hair:0x9a9a98,streak:0xd8d4cc,coat:0x5a3a2a,trousers:0x35383d,trim:0xe0a847,shoulders:1.2,build:.7},{chatty:.8,brave:.9},['A bell is only a hole with good manners.','The big one on the green never rang. Something in the hills answered it all the same.','You can feel Bellwether before you hear it. Watch the cider in your cup.']],
  ['tobin','Tobin Ash','Clockmaker',4.5,-24,{...base,cut:'swept',hair:0x4a2c1e,hat:'goggles',coat:0x3f5f63,trousers:0x4b4652,beard:1},{roam:3},['It passes the school at the same time every day. I set the clocks by it now.','Wind it gently. That goes for most things.']],
  ['maren','Maren Pike','Cider house',53.2,9,{...base,skin:0x7a4a32,face:'clear',body:'woman',cut:'curls',hair:0x231a18,coat:0xb0472e,trousers:0x4a5a3c,hem:.35},{chatty:.9},['Seven kinds of apple, and I will not say which.','The pressings go up to the wood. Somebody large likes the smell.']],
  ['wick','Edda Wick','Lamplighter since the flood',-7.4,20,{...base,cut:'bun',hair:0xe4e0da,hat:'cap',coat:0xe8a62c,trousers:0x35506b,smile:.9},{walk:1.3,roam:8,brave:1},['I light the lamps on this side. Bellwether does the hills.','Forty years, thirteen lamps, one box of matches a week.','It gives rides in its hand. Stand close, wait until it lays the hand down, and hold your hat.']],
  ['agnes','Agnes Lowe','Teacher',9.4,50,{...base,skin:0xe8bd96,cut:'bob',hair:0x6b4a38,coat:0x6a3c5a,trousers:0x3b3f55,hem:.42},{chatty:.7},['Today we measured a footprint. The whole class fits inside it.','Copper goes green so the metal underneath can rest.']],
  ['hollis','Hollis Reed','Miller',-32,-38,{...base,skin:0xd99c74,cut:'bald',beard:3,hair:0xd8d4cc,coat:0xcfc4ae,trousers:0x6b5a48,belly:.8,build:.9},{walk:.85,roam:4},['Low water, slow flour. High water, stand back.','Trout under the bridge. I did not tell you that.']],
  ['ines','Ines Calloway','The Quiet Bell',-4.6,-20,{...base,skin:0xc98f66,cut:'braids',hair:0x2a2026,coat:0x2f5f63,trousers:0x4a2f26},{chatty:1},['Rooms are upstairs. The hum in the walls is normal.','People came to see the leaves. They stay for the other thing.']],
  ['fitch','Fitch','Woodcutter',46,24,{...base,cut:'cropped',hair:0x3b2a20,beard:2,coat:0x8a2f26,trousers:0x35383d,hat:'knit',shoulders:1.25,build:.9},{brave:.8,fight:{when:'struck',damage:13}},['I take one, I plant two. It counts, you know. It really does.','Bellwether carries the long logs down. Never asked for a coin.']]
 ]
 const known=new Set()
 // Homes stay fixed for good: a co-op world knows people by where they live.
 globalThis.tamarack.settle=lot=>{
  const n=tamarack.lots.indexOf(lot)
  if(n>=0&&!known.has(n)){
   known.add(n)
   for(const [id,name,title,a,b,look,traits,says] of folk)
    characters.add({id:'hollow.'+id+(n?'.'+(n+1):''),name,title,place:'Tamarack Hollow',x:lot.x+b,y:lot.y+a,look,traits,says,there:()=>tamarack.lot===lot})
  }
  characters.refresh()
 }
})()
