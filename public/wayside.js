// Places by the way. When a quest leads across open country, one good-looking
// small place is put up beside the route: a mill, a ring of old stones, a
// camp. It is built from the towns' own kit (townland.kit) on ground where
// nothing stands, and it stays: a world keeps its places in order, by kind,
// position and level, and builds them again when it opens.
// A new kind is one entry in `kinds`. u is metres north and v metres east of
// the middle of its pad.
globalThis.wayside=(()=>{
 const key='perigee.wayside',most=6,half=30,slope=20,both=[-1,1],TAU=2*Math.PI
 const [structure,rail,furniture,,trim,skyline,near]=[0,1,2,3,4,5,6]
 const oak=0x74512f,dark=0x4a3323,stone=0x8d8a80,mossy=0x7c8468,cream=0xf0e4c8,white=0xf7f2e6,thatch=0xa9874f,red=0xb8452f,straw=0xd9b75c,iron=0x34302e,warm=0xffd98a
 const petals=[0xf2879f,0xffd35c,0xf6f1ff,0xb58be0,0xff9a5a]
 const random=n=>{n=Math.imul(n^n>>>15,0x2c1b3c6d);n=Math.imul(n^n>>>12,0x297a2d39);return ((n^n>>>15)>>>0)/4294967296}
 // A clump of flowers, low enough to walk through.
 function flowers(kit,u,v,r,n,seed){
  for(let i=0;i<n;i++){
   const q=i*2.39996+seed,d=r*Math.sqrt((i+.5)/n),f=kit.frame(u+d*Math.sin(q),v+d*Math.cos(q),1),h=.25+.25*random(seed*71+i)
   f.pole(0,0,-.05,h,.022,0x4f8c42,trim);f.ball(0,0,h,.2,.2,.13,petals[Math.floor(random(seed*13+i)*petals.length)])
  }
 }
 function fire(kit,u,v){
  const f=kit.frame(u,v,1)
  for(let i=0;i<9;i++){const q=i/9*TAU;f.ball(.78*Math.cos(q),.78*Math.sin(q),.09,.36,.3,.26,i%2?stone:0x6d6a62)}
  for(let i=0;i<4;i++){const q=i*.785;f.beam([-.55*Math.cos(q),-.55*Math.sin(q),.1],[.45*Math.cos(q),.45*Math.sin(q),.3],.07,dark,rail)}
  f.globe(0,0,.34,.34,0xff9b45)
 }
 const kinds={
  mill:{name:'Old Larkspur Mill',build(kit){
   const {patch,frame,group,walls,gable,picket,tree,bench,lamp}=kit
   patch('earth',-1,0,29,1.5,{color:0xb99a6b});patch('earth',9,8,1.4,9,{color:0xb99a6b})
   // The mill: a tapered tower with a cap, and four latticed sails.
   group(()=>{
    const f=frame(12,18,1)
    f.cone(0,0,-.5,1.5,4.5,4.3,stone)
    for(let i=0;i<5;i++)f.cone(0,0,1+i*1.7,1.72,4-i*.28,3.72-i*.28,i%2?0xe9dcc0:cream)
    f.pole(0,0,9.4,.35,3.1,oak,skyline);f.cone(0,0,9.7,2.5,2.95,.25,0x7d4a34)
    f.box(0,-4.25,1.15,1.5,.35,2.5,dark,near);f.box(0,-4.4,2.5,1.9,.3,.24,oak,near)
    for(const [x,z] of [[0,5],[0,7.6]]){f.box(x,-3.35+z*.02,z,1,.7,1.1,warm,14);f.box(x,-3.45+z*.02,z-.66,1.3,.8,.14,oak,near)}
    f.beam([0,-2.2,9.1],[0,-4.6,9.1],.24,dark,skyline);f.ball(0,-4.6,9.1,.8,.5,.8,iron)
    for(let k=0;k<4;k++){
     const q=k*Math.PI/2+.42,c=Math.cos(q),s=Math.sin(q),at=(d,w)=>[d*c-w*s,-4.62,9.1+d*s+w*c]
     f.beam(at(0,0),at(7.4,0),.11,dark,skyline)
     f.beam(at(1.3,1.5),at(7.3,1.5),.05,oak,skyline)
     for(let i=0;i<9;i++)f.beam(at(1.3+i*.75,0),at(1.3+i*.75,1.5),.045,oak,skyline)
     for(let i=0;i<4;i++){const d=2.05+i*1.5;f.beam(at(d,.14),at(d,1.4),.62,white,skyline)}
    }
   })
   // The miller's house, with a thatched roof and a bench by the door.
   group(()=>{
    const f=frame(11,-13,1),w=9.4,d=7.4
    walls(f,{w,d,h:2.8,wall:cream,edge:oak,leaf:0x4f7f86,door:-1,pane:warm,floor:0x9a6a42});gable(f,{w,d,z:2.98,rise:3.6,roof:thatch,wall:cream,over:.9,thick:.5})
    f.box(3,1,5.3,1,.95,4,0x9a5a45,skyline);f.box(3,1,7.3,1.25,1.2,.25,stone,skyline)
    f.box(-1,-d/2-.75,.07,2.2,1.2,.2,stone);f.box(-w/4,1.9,.75,2,1,.1,oak,furniture);for(const s of both)f.box(-w/4+s*.8,1.9,.45,.1,.8,.6,oak,furniture)
    for(const s of both){f.box(s*3.1+.2,-d/2-.35,.95,1.5,.35,.25,oak,near);for(let i=0;i<5;i++)f.ball(s*3.1-.4+i*.3,-d/2-.38,1.16,.28,.28,.24,petals[i%5])}
   },'cabin')
   bench(6,-15.5,1,oak)
   // Four beds in rows, the way the farms keep theirs.
   const crops=[[0x6fae4e,.5],[0xe8892f,.55],[0xd6b45e,.8],[0x8a5fc0,.5]]
   crops.forEach(([color,k],j)=>{
    const u=-9-(j>>1)*9.5,v=j%2?9:-9
    patch('earth',u,v,3.6,6.5,{color:0x6d4c33})
    for(let a=0;a<4;a++)for(let b=0;b<8;b++){
     const f=frame(u-2.6+a*1.75,v-5.6+b*1.6,1)
     f.pole(0,0,-.05,.22,.05,0x4f8c42,trim);f.ball(0,0,.26,k*1.25,k*1.25,k,color)
     if(j===1)f.pole(0,0,.44,.14,.04,0x4f8c42,trim)
    }
   })
   for(const [a,b,c,d] of [[-27,-20,-27,-1.6],[-27,1.6,-27,20],[-27,-20,-3,-20],[-27,20,-3,20],[-3,-20,-3,-3],[-3,3,-3,20]])picket(a,b,c,d,white,.7,.8)
   // Hay, a cart and lanterns for the evening.
   for(const [u,v] of [[4,24],[6.2,25.6],[3.4,26.6]]){const f=frame(u,v,1);f.beam([-.7,0,.62],[.7,0,.62],.62,straw,rail);for(const s of both)f.beam([s*.35,0,.62],[s*.4,0,.62],.64,0xb08d3e,near)}
   lamp(1.5,-4,{pole:dark,light:warm,h:2.7});lamp(1.5,13,{pole:dark,light:warm,h:2.7})
   for(const [u,v,h,k] of [[25,-24,9,12],[26,2,8,6],[22,29,10,12],[-6,-28,7,11],[-24,28,8,6]])tree(u,v,h,k)
   flowers(kit,4,-22,2.4,22,1);flowers(kit,19,-2,2.8,26,2)
  }},
  stones:{name:'The Listening Stones',build(kit){
   const {patch,frame,group,tree,rock}=kit
   patch('paving',0,0,4.2,4.2,{color:0xa7a294,round:1});patch('earth',-16,0,13,1.3,{color:0xab9a78})
   // Twelve tall stones, some still joined by a lintel, one fallen.
   const count=12,ring=(i,r)=>[r*Math.cos(i/count*TAU),r*Math.sin(i/count*TAU)]
   for(let i=0;i<count;i++)if(i!==6)group(()=>{
    const [u,v]=ring(i,11.5),f=frame(u,v,1),q=i/count*TAU,h=[4,5,6,7].includes(i)?3.4+.7*random(i*7+3):3.6
    if(i===4){f.beam([-2.1,.3,.55],[2,-.4,.62],.72,stone,structure);return}
    // Rough slabs that face the middle, each in two courses.
    const lean=.13*(random(i*11)-.5),wide=.95+.25*random(i*19),face=[Math.cos(q),-Math.sin(q),0],[x,y]=kit.at(u,v),g=kit.ground(u,v)
    for(let k=0;k<2;k++){const z=k*h*.55;kit.member([x+lean*z,y+lean*z*.6,g+z-.5*(k===0)],[x+lean*(z+h*.55),y+lean*(z+h*.55)*.6,g+z+h*(k?.45:.56)],wide-.12*k,.42-.05*k,face,[stone,0x98958a,0x86847a][(i+k)%3],structure)}
    f.ball(lean*.3+.4*Math.cos(q),.5*Math.sin(q),.25,1.4,1.2,.6,mossy)
   })
   for(const i of [0,2,8,10])group(()=>{
    const [u,v]=ring(i,11.5),[a,b]=ring(i+1,11.5),f=frame(0,0,1)
    const [x0,y0]=kit.at(0,0),g=kit.ground(0,0),l=Math.hypot(b-v,a-u);kit.member([x0+v,y0+u,g+4.3],[x0+b,y0+a,g+4.3],.5,.34,[-(a-u)/l,(b-v)/l,0],0x98958a,skyline)
   })
   // The middle stone, with a light that shows after dark.
   group(()=>{
    const f=frame(0,0,1)
    f.pole(0,0,-.2,.5,1.7,stone);f.pole(0,0,.3,.55,1.15,0x9d998c);f.globe(0,0,1.25,.72,0xa9f0ff)
    for(let i=0;i<6;i++){const q=i/6*TAU;f.ball(1.35*Math.cos(q),1.35*Math.sin(q),.36,.3,.3,.3,mossy)}
   })
   for(const [u,v,k] of [[17,9,1.6],[-9,19,1.9],[20,-13,1.4],[-21,-11,1.7]])rock(u,v,k,0x8b897e)
   for(let i=0;i<7;i++){const q=.45+i*.9;flowers(kit,17.5*Math.sin(q),17.5*Math.cos(q),2.3,18,i+5)}
   for(const [u,v,h,k] of [[24,20,13,12],[23,-23,14,12],[-24,22,13,14],[-23,-24,12,12],[27,-2,11,11]])tree(u,v,h,k)
  }},
  camp:{name:'Marigold Caravan',build(kit){
   const {patch,frame,group,tree}=kit
   patch('earth',0,0,7.5,7.5,{color:0xb49769,round:1});patch('earth',-18,0,12,1.6,{color:0xb49769})
   // Painted wagons drawn up around the fire.
   function wagon(u,v,turn,paint,roof,band){group(()=>{
    const f=frame(u,v,turn),{box}=f,w=5.4,d=2.7
    for(const a of both)for(const b of both){f.beam([a*1.75,b*1.42-.09,.72],[a*1.75,b*1.42+.09,.72],.7,band,rail);f.beam([a*1.75,b*1.42-.13,.72],[a*1.75,b*1.42+.13,.72],.5,paint,rail);f.beam([a*1.75,b*1.42-.17,.72],[a*1.75,b*1.42+.17,.72],.14,band,near)}
    box(0,0,1.12,w,d-.3,.24,dark);box(0,0,2.25,w-.3,d,2.05,paint)
    for(let i=0;i<7;i++)f.beam([-w/2-.35,(i-3)*.46,3.3+.62*Math.cos((i-3)*.5)],[w/2+.35,(i-3)*.46,3.3+.62*Math.cos((i-3)*.5)],.27,i%2?roof:band,skyline)
    box(0,0,3.28,w-.1,d+.2,.2,band)
    for(const x of [-1.5,1.4]){box(x,-d/2-.04,2.4,.95,.1,.95,warm,14);box(x,-d/2-.1,2.4,1.2,.08,.12,band,near);for(const s of both)box(x+s*.72,-d/2-.1,2.4,.34,.1,1.15,roof,near);box(x,-d/2-.24,1.78,1.3,.32,.22,band,near)}
    for(let i=0;i<3;i++)box(w/2+.3+i*.34,0,.95-i*.32,.34,1.2,.1,oak,rail)
   })}
   wagon(12,0,1,0x2f7f78,0xf0c04a,0xb8452f);wagon(3,-14,2,0xa9405a,0x7fc4c0,0xf0d08a);wagon(4,14,0,0x4d5fa8,0xf28f5c,0xf4e6c4)
   // Two tents with striped cloth.
   for(const [u,v,a,b] of [[-13,-12,0xf4e6c4,0xd9623f],[-13,13,0xf4e6c4,0x4a8f8a]])group(()=>{
    const f=frame(u,v,1);f.pole(0,0,0,4.1,.08,oak)
    for(let i=0;i<3;i++)f.cone(0,0,1.5+i*.8,.81,2.75-i*.86,1.89-i*.86,i%2?b:a)
    for(let i=0;i<12;i++){if(i===9)continue;const q=i/12*TAU,g=(i+1)/12*TAU,w=.72;f.beam([2.6*Math.cos((q+g)/2),2.6*Math.sin((q+g)/2),0],[2.6*Math.cos((q+g)/2),2.6*Math.sin((q+g)/2),1.55],w,i%2?a:b,rail)}
    f.ball(0,0,4.2,.3,.3,.3,b);f.box(0,.6,.09,1.7,1.1,.14,b,furniture)
   })
   fire(kit,0,0)
   for(let i=0;i<5;i++){const q=.6+i*1.257,f=frame(3.3*Math.sin(q),3.3*Math.cos(q),1);f.beam([-.75*Math.sin(q),.75*Math.cos(q),.24],[.75*Math.sin(q),-.75*Math.cos(q),.24],.24,0x7d5a38,rail)}
   // Lights on a line, from post to post.
   const posts=[[8,-8],[8,8],[-7,10],[-7,-10]]
   posts.forEach(([u,v],i)=>{
    const f=frame(u,v,1);f.pole(0,0,-.1,4,.09,oak);const [a,b]=posts[(i+1)%4]
    for(let k=0;k<10;k++){
     const at=t=>[(b-v)*t,(a-u)*t,3.8-3.4*t*(1-t)]
     f.beam(at(k/10),at((k+1)/10),.025,iron,near);if(k%2)f.globe(...at(k/10+.05),.26,[0xffd98a,0xff9f7a,0xa9f0d0][k%3])
    }
   })
   for(const [u,v] of [[-4,16.5],[-3,17.4],[9,-9.6]]){const f=frame(u,v,1);f.pole(0,0,0,.95,.42,0x8a5a34,rail);for(const z of [.18,.7])f.pole(0,0,z,.07,.45,iron,rail)}
   for(const [u,v,h,k] of [[24,-14,12,11],[25,9,13,14],[18,26,11,11],[-2,-27,12,14],[-26,24,12,11]])tree(u,v,h,k)
   flowers(kit,-22,-9,2.6,24,3);flowers(kit,-20,8,2.2,18,9)
  }},
  tower:{name:'Fallen Heron Watch',build(kit){
   const {patch,frame,group,tree,rock}=kit,wall=[0x9a968a,0x8c887c,0xa5a094]
   patch('paving',-3,1,8,9,{color:0x99958a,round:1});patch('earth',-20,1,10,1.4,{color:0xab9a78})
   // A round watchtower, broken off on one side.
   group(()=>{
    const f=frame(9,4,1),n=18,r=4.6
    for(let i=0;i<n;i++){
     const q=(i+.5)/n*TAU,x=r*Math.cos(q),y=r*Math.sin(q),open=i===13||i===14
     const high=open?0:Math.round(4+4.5*(.5+.5*Math.cos(q-1.9))+random(i*17)*1.6)
     if(open){f.beam([x,y,3.1],[x,y,4.6],.86,wall[i%3]);continue}
     for(let k=0;k<high;k++)f.beam([x,y,k*1.1-.4*(k===0)],[x,y,k*1.1+1.12],.86+.06*((i+k)%2),wall[(i*2+k)%3])
     if(high>7)f.ball(x,y,high*1.1,1.1,1.1,.6,0x5f8a48)
    }
    // Steps up the inside to a ledge with a view.
    for(let i=0;i<11;i++){const q=5.6+i*.33;f.beam([3*Math.cos(q),3*Math.sin(q),-.2],[3*Math.cos(q),3*Math.sin(q),.32+i*.36],.62,wall[i%3])}
    f.pole(0,0,-.2,.35,3.9,0x8f8b80)
    f.pole(0,0,.15,.5,.5,dark,furniture);f.globe(0,0,.9,.4,0xffb45e)
   })
   // Walls of the yard, worn down to the height of a seat.
   for(const [a,b,c,d,h] of [[-12,-14,2,-14,2.2],[-12,-14,-12,-4,1.3],[-12,6,-12,16,1.6],[-12,16,1,16,2.6]]){
    const len=Math.hypot(c-a,d-b),n=Math.round(len/1.15)
    group(()=>{for(let i=0;i<n;i++){const t=(i+.5)/n,f=frame(a+(c-a)*t,b+(d-b)*t,1),z=h*(.45+.75*random(i*29+Math.round(h*10)));f.box(0,0,z/2-.2,1.16,1.16,z+.4,wall[i%3]);if(i%3===1)f.ball(0,0,z,1,1,.4,0x5f8a48)}})
   }
   // The gate still stands.
   group(()=>{
    const f=frame(-12,1,1);for(const s of both){f.box(s*2.3,0,1.6,1.3,1.3,3.8,wall[1]);f.box(s*2.3,0,3.6,1.6,1.6,.35,wall[2])}
    for(let i=0;i<9;i++){const q=(i+.5)/9*Math.PI;f.beam([2.2*Math.cos(q),-.5,3.6+1.7*Math.sin(q)],[2.2*Math.cos(q),.5,3.6+1.7*Math.sin(q)],.46,wall[i%3],skyline)}
   })
   for(const [u,v,k] of [[-4,-8,1.2],[1,-6,.9],[-5,11,1.3],[17,14,1.5],[20,-6,1.8]])rock(u,v,k,0x8f8b80)
   for(const [u,v,h,k] of [[-5,8,10,14],[24,18,13,12],[22,-18,12,14],[-23,-20,11,12],[-24,22,12,14]])tree(u,v,h,k)
   flowers(kit,-6,-10,1.9,18,4);flowers(kit,-19,-7,2.8,28,8);flowers(kit,-18,9,2.4,22,6)
  }}
 }
 const names=Object.keys(kinds)
 let mesh,list=[],places=[]
 const fine=n=>typeof n==='number'&&Number.isFinite(n)&&Math.abs(n)<3e7
 const valid=a=>Array.isArray(a)&&a.length<=most&&a.every(p=>Array.isArray(p)&&p.length===4&&names.includes(p[0])&&p.slice(1).every(fine))
 function read(){
  try{const a=JSON.parse(globalThis.worldVault?.getItem(key)||'[]');return valid(a)?a:[]}catch{return []}
 }
 function put(m,[id,x,y,z]){
  const lot={x,y,z},site=m.groundsDistrict(x,y,z,half,half,slope,0x7ba653)
  if(site<0||!m.townOpen(site,x,y,z,half,0))return false
  const kit=townland.kit(m,lot,site,[])
  kit.patch('lawn',0,0,half,half)
  kinds[id].build(kit)
  places.push({id:'wayside'+places.length,kind:id,name:kinds[id].name,place:'By the way',x,y,landmark:true})
  return true
 }
 // With the towns, before a world's own edits are replayed. Rooms have none.
 function build(m,shared){
  mesh=m;places=[];list=shared||!m.waysideFit?[]:read()
  for(const p of list)put(m,p)
 }
 const open=()=>!!mesh?.waysideFit&&!!globalThis.worldVault&&!(typeof room!=='undefined'&&room)&&!globalThis.groundId&&!globalThis.fieldSession
 // Somewhere beside the way from a to b: out in the open, far enough off to
 // come upon, on land that this world has not touched.
 function spot(a,b,log,row){
  const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1,ahead=Math.atan2(dx,dy)
  let best=null
  for(let i=0;i<220;i++){
   const d=170+430*random(i*31+7),turn=(random(i*53+11)-.5)*(1.1+i/110),q=ahead+turn
   const x=Math.round(a.x+d*Math.sin(q)),y=Math.round(a.y+d*Math.cos(q))
   // Never on top of the goal itself, nor beside another such place.
   if(Math.hypot(x-b.x,y-b.y)<90||list.some(p=>Math.hypot(p[1]-x,p[2]-y)<420))continue
   const cost=Math.abs(turn)+Math.abs(d-300)/400+Math.max(0,d-len)/300
   if(best&&cost>=best.cost)continue
   const z=mesh.waysideFit(x,y,half,slope)
   if(z<-1e8||!farmland.vacant({x,y:y-half,half:{u:half,v:half},margin:slope+6},log,row))continue
   best={x,y,z:Math.round(z*100)/100,cost}
  }
  return best
 }
 // Put one up on the way from a to b. Says what and where, or nothing.
 function raise(a,b,{log=forge.journal(),kind}={}){
  if(!open()||list.length>=most)return null
  const p=spot(a,b,log,worldVault.current)
  if(!p)return null
  const next=kind||names[list.length%names.length],entry=[next,p.x,p.y,p.z],from=mesh.groundsSize()
  if(!put(mesh,entry))return null
  mesh.groundsGrow(from,p.x,p.y,half+slope)
  list=[...list,entry];worldVault.setItem(key,JSON.stringify(list))
  return places.at(-1)
 }
 const name=(x,y)=>places.find(p=>Math.max(Math.abs(p.x-x),Math.abs(p.y-y))<half)?.name
 return {kinds,build,raise,valid,name,half,slope,get places(){return places}}
})()
