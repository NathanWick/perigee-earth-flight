// Juniper City on the page. The engine (source/metro.h) derives every
// building, floor and room from its address. This file asks for the few
// floors near the player, draws the rest of the city from one box per
// building, and runs the lifts, shop counters and signs.
//
// Distant and unvisited rooms are never built. The facade shader follows
// the view through each window into an imaginary room behind the glass.
globalThis.metro=(()=>{
 const columns=18,rows=20,pitch=[130.8,79.6]
 const span=[columns*pitch[0],rows*pitch[1]],stride=13
 // A world where somebody had already built on the first site gets the same
 // city on the second. commons.js chooses.
 const lots=[{x:-3637.6,y:-4016,z:62},{x:-3600,y:-10400,z:69}]
 let centre,grade,west,south,square
 const stalls=[]
 function place(n){
  const q=lots[n]
  centre=[q.x,q.y];grade=q.z
  west=q.x-span[0]/2;south=q.y-span[1]/2
  // Clock Square fills the two blocks in the middle.
  square=[west+9.5*pitch[0],south+10*pitch[1]]
  // The market rows, as source/metro.h sets them out.
  stalls.length=0
  for(const j of [9,10])for(let k=0;k<3;k++)for(const a of [24,pitch[0]-24])stalls.push([west+9*pitch[0]+a,south+j*pitch[1]+20+k*16])
 }
 place(0)
 // Where an edit puts something, as [x, y, reach] in metres. Felled trees,
 // picked plants and removals build nothing. Joints and cuts carry the
 // identity of a timber instead of a place, and that timber has its own edit.
 function footprint([,x,y,z,m]){
  if(m===49){
   const points=[[x,y,z[0]]]
   for(let i=3;i+1<z.length;i+=2)points.push([z[i],z[i+1],z[0]])
   return points
  }
  if(m>=44&&m<=48)return [[x,y,Math.abs(Array.isArray(z)?z[0]:z)]]
  if(m===60||m===63)return [[x/100,y/100,0]]
  if(m===61)return []
  if(m===233)return [[Math.floor(x/512)/100,Math.floor(y/256)/100,0]]
  if(m===234){
   const at={3:1,4:5,7:1,9:3,20:1,32:1}[z[0]]
   return at?[[z[at]/1000,z[at+1]/1000,0]]:[]
  }
  if(m<50||m===51||m===54||m===56||m===58||m===59||m>=64&&m<232)return [[x,y,0]]
  return []
 }
 // How many of these edits would the city, or the slope around it, reach?
 function occupied(log,n){
  const q=lots[n]
  return log.filter(op=>op.length===5&&footprint(op).some(([x,y,r])=>
   Math.abs(x-q.x)<span[0]/2+314+r&&Math.abs(y-q.y)<span[1]/2+314+r)).length
 }
 const kinds=['Offices','Apartments','Hotel','Townhouse','House','Warehouse','Library','Church','Museum','School','Hospital','Supermarket','Garage','Clocktower']
 const uses=['Hallway','Living room','Bedroom','Bathroom','Kitchen','Office floor','Meeting room','Lobby','Suite','Classroom','Ward','Storage','Aisles','Reading room','Nave','Gallery','Parking','Roof terrace','Tower hall']
 const trades=['Café','Grocer','Bookshop','Clothes','Restaurant','Gym','Pharmacy','Bank','Barber','Electronics','Bakery','Florist','Bar','Toys']
 // Four invented names for each kind of shop, in engine order.
 const shopNames=[
  'Morning Cup','Copper Kettle','Bluebird Coffee','Third Pour','Corner Pantry','Green Basket','Daily Harvest','Market & Main','Turned Page','Lantern Books','Second Story','Inkwell',
  'Thread & Thimble','Northside Apparel','Juniper Outfitters','Loom','Olive Table','Saffron House','Blue Plate','Noodle Street','Ironworks Gym','Pulse Fitness','Summit Strength','Studio Motion',
  'City Pharmacy','Wellspring','Corner Chemist','Goodhealth','Juniper Savings','First Avenue Bank','Harbor Credit','Union Trust','Sharp & Sons','The Barber Room','Fade Lab','Classic Cuts',
  'Circuit House','Volt','Signal & Sound','Byte Shop','Rise Bakery','Butter & Crumb','Golden Loaf','Flour Child','Petal & Stem','Wild Bloom','Rosewater','The Potting Shed',
  'The Brass Rail','Night Owl','Cooper & Rye','Lamplighter','Tin Robot','Kite & Marble','Little Engine','Puzzle Box']
 const streetNames=['Alder','Birch','Cedar','Dogwood','Elm','Fir','Garnet','Hazel','Iris','Jade','Laurel','Magnolia','Nutmeg','Oak','Poplar','Quince','Rowan','Sage','Tamarack','Violet','Willow'].map(n=>n+' St')
 const ordinal=n=>n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th')
 const avenueNames=Array.from({length:columns+1},(_,i)=>i===9?'Central Ave':ordinal(i+1)+' Ave')
 const signs=[...shopNames,...Array(8).fill(''),...streetNames,...Array(32-streetNames.length).fill(''),...avenueNames]
 const first=['Aster','Beacon','Calder','Dover','Ellery','Fulton','Grant','Hollis','Irving','Juniper','Kepler','Linden','Mercer','Norfolk','Orchard','Pierce','Quincy','Regent','Sutton','Tremont','Union','Vance','Warren','York']
 const suffix={0:['Tower','Building','Center','Exchange'],1:['Apartments','Court','House','Lofts'],2:['Hotel','Grand','Inn','Suites'],5:['Works','Depot','Freight','Supply']}
 // The storey number of what a lost building leaves behind (Ruin in metro.h).
 const ruin=255
 let known=new Set(),falls=[]
 let m,ride=null,player=[0,0,0],serial=0,artworks=0
 // What somebody carried off, see Load in source/metro.h: address, how far it
 // went, and whether it is in the air or came down for good.
 let loads=[]
 function carried(){
  const p=m?.metroLoads?.()/4
  if(!p)return loads=[]
  const w=words(),f=reals(),list=[]
  for(let o=p;w[o];o+=14)list.push({id:w[o],lot:w[o+1],count:w[o+2],flying:!!w[o+3],lost:!!w[o+4],shift:[f[o+5],f[o+6],f[o+7]],box:[f[o+8],f[o+9],f[o+10],f[o+11],f[o+12]],items:w[o+13]})
  return loads=list
 }
 const shiftOf=lot=>loads.length&&loads.find(q=>q.lot===lot)?.shift||[0,0,0]
 // Lamps and the like on their way over, and when WebGL last drew the city.
 const tips=[];let drawn=-1e9
 const inside=(x,y,margin=0)=>Math.abs(x-centre[0])<span[0]/2+12+margin&&Math.abs(y-centre[1])<span[1]/2+9+margin
 const words=()=>new Int32Array(m.memory.buffer),reals=()=>new Float32Array(m.memory.buffer)
 function where(lot,x,y,z){
  const p=m.metroWhere(lot,x,y,z)/4,i=words(),f=reals()
  return {lot:i[p],level:i[p+1],use:i[p+2],shop:i[p+3],lift:[f[p+4],f[p+5]],landing:[f[p+6],f[p+7]],door:[f[p+8],f[p+9]],levels:i[p+10],kind:i[p+11],lifted:!!i[p+12],key:i[p+13]>>>0,room:[...f.subarray(p+14,p+18)]}
 }
 const title=w=>{
  const pick=suffix[w.kind]
  if(pick)return first[w.key%first.length]+' '+pick[(w.key>>>8)%pick.length]
  return w.kind===3||w.kind===4?1+(w.lot*7)%180+' '+kinds[w.kind]:'Juniper '+kinds[w.kind]
 }
 const roomName=w=>w.use>=32?shopNames[w.shop]+' · '+trades[w.use-32]:uses[w.use]||''
 function name(x,y,z){
  if(!m||!inside(x,y))return
  const lot=m.metroLotAt(x,y)
  if(lot>=0){
   const w=where(lot,x,y,z),room=roomName(w)
   return title(w)+(w.level<w.levels?w.levels>1?' · F'+(w.level+1):'':' · Roof')+(room&&w.level<w.levels?' · '+room:'')
  }
  const u=(x-west)/pitch[0],v=(y-south)/pitch[1]
  const type=new Uint8Array(m.memory.buffer,m.metroBlocks(),columns*rows*4)[4*(Math.min(columns-1,Math.max(0,Math.floor(u)))+columns*Math.min(rows-1,Math.max(0,Math.floor(v))))]
  if(type===7)return 'Juniper · Clock Square'
  if(type===6&&Math.min(Math.abs(u-Math.round(u))*pitch[0],Math.abs(v-Math.round(v))*pitch[1])>12)return 'Juniper · City park'
  return 'Juniper · '+streetNames[Math.max(0,Math.min(rows,Math.round(v)))]+' & '+avenueNames[Math.max(0,Math.min(columns,Math.round(u)))]
 }
 function open(mesh){
  m=mesh;ride=null;known=new Set();falls=[];loads=[]
  if(!m.metroStart(...centre,grade))throw Error('Could not lay out the city')
  serial++
 }
 const onFoot=q=>q.walk&&!q.body&&!q.trip&&!q.climb&&!q.rover&&!q.wings&&!q.riding&&!q.swim&&!(q.jump>.19)
 function action(q,x,y){
  if(!m||ride||!onFoot(q)||!inside(x,y))return
  const lot=m.metroLotAt(x,y),near=lot>=0?lot:m.metroLotAt(x,y+2)>=0?m.metroLotAt(x,y+2):m.metroLotAt(x,y-2)
  if(near<0)return
  const w=where(near,x,y,q.feet),d=(p)=>Math.hypot(p[0]-x,p[1]-y)
  if(lot>=0){
   if(Math.abs(q.feet-m.metroLevelHeight(lot,w.level))>.3)return
   if(w.lifted&&w.levels>1&&(d(w.lift)<1.15||d(w.landing)<1))return {...w,label:'Elevator · '+(w.level<w.levels?'F'+(w.level+1)+' of '+w.levels:'Roof'),elevator:true}
   if(w.use>=32){
    const middle=[(w.room[0]+w.room[2])/2,(w.room[1]+w.room[3])/2]
    if(d(middle)<Math.max(w.room[2]-w.room[0],w.room[3]-w.room[1])*.5)return {...w,label:shopNames[w.shop]+' · Trade',trade:true}
   }
  }
  if(w.levels>1&&w.lifted&&d(w.door)<2.4)return {...w,label:title(w)+' · Directory',directory:true}
 }
 // Any shop floor, plus the stalls on Clock Square.
 function trading(x,y){
  if(!m||!inside(x,y))return false
  const lot=m.metroLotAt(x,y)
  if(lot>=0)return !m.metroLost(lot)&&(typeof s==='undefined'||s.feet<grade+3)&&where(lot,x,y,grade+.2).use>=32
  return stalls.some(([a,b])=>Math.hypot(a-x,b-y)<3.4&&!m.impactArea(a,b,0))
 }
 // Ride at the pace of a real lift: about 2.5 m/s in a low building and
 // 6 m/s in a tower, with a soft start and stop.
 function travel(q,w,level){
  const from=m.metroLevelHeight(w.lot,w.level),to=m.metroLevelHeight(w.lot,level)
  if(ride||from===to)return false
  const run=Math.abs(to-from)
  q.east=q.north=q.v=q.jump=q.jv=0
  ride={lot:w.lot,q,from,to,level,at:w.lift,out:Math.atan2(w.landing[0]-w.lift[0],w.landing[1]-w.lift[1]),time:-.7,duration:1.2+run/Math.min(9,2.5+run*.05)}
  return true
 }
 function step(q,dt){
  if(!ride)return false
  const r=ride
  if(q!==r.q||m.metroLost(r.lot)||!onFoot(q)){ride=null;return false}
  r.time+=dt
  const t=Math.max(0,Math.min(1,r.time/r.duration)),k=t*t*(3-2*t)
  // Step to the middle of the cab while its doors close.
  const [x,y]=alpine.local(q),pull=Math.min(1,dt*7)
  // Turn to face the doors on the way, as riders do.
  const turn=Math.atan2(Math.sin(r.out-q.yaw),Math.cos(r.out-q.yaw))*Math.min(1,dt*1.6)
  setGeo(q,q.lat+(r.at[1]-y)*pull/R,q.lon+(r.at[0]-x)*pull/(R*Math.cos(HOME_LAT)),q.yaw+(k<.9?turn:0),q.h)
  q.feet=r.from+(r.to-r.from)*k
  if(t===1){
   q.feet=r.to;ride=null
   const w=where(r.lot,...r.at,q.feet+.2)
   if(typeof notify==='function')notify(title(w)+(r.level>=w.levels?' · Roof terrace':' · Floor '+(r.level+1)))
   return false
  }
  return true
 }
 const plate=(text)=>'<svg viewBox="0 0 64 64"><rect x="7" y="6" width="50" height="52" rx="9" fill="#235969" stroke="#ffd491" stroke-width="3"/><text x="32" y="43" font-size="'+(text.length>2?19:32)+'" text-anchor="middle" fill="white">'+text+'</text></svg>'
 function floors(w,choose){
  const label=l=>{
   if(l>=w.levels)return 'Roof terrace'
   if(!l)return 'Lobby'
   return w.kind===0?'Offices':w.kind===2?'Hotel rooms':w.kind===1?'Apartments':uses[[9,10][w.kind-9]]||kinds[w.kind]
  }
  const top=[0,1,2,8,9,10].includes(w.kind)?w.levels:w.levels-1
  const item=l=>({name:l>=w.levels?'Roof':'Floor '+(l+1),short:l>=w.levels?'Roof':'F'+(l+1),note:label(l),art:plate(l>=w.levels?'Roof':''+(l+1)),disabled:choose&&l===w.level,choose:()=>{menu(false);choose?choose(l):notify('Elevator is at the back of the lobby')}})
  const all=Array.from({length:top+1},(_,l)=>item(l))
  if(all.length<=12)return all
  const pages=[]
  for(let l=0;l<=top;l+=10){
   const end=Math.min(top,l+9),group=all.slice(l,end+1)
   pages.push({name:'Floors '+(l+1)+'–'+(Math.min(end,w.levels-1)+1),short:(l+1)+'+',note:end===top&&top===w.levels?'Includes the roof':label(l||1),art:plate((l+1)+'+'),children:group})
  }
  if(top===w.levels)pages.push(all.at(-1))
  if(w.level)pages.push(all[0])
  return pages
 }
 function use(q,x,y){
  const a=action(q,x,y)
  if(!a)return false
  menu(true);$('menu').close()
  if(a.trade){fieldcraft.market('Juniper');return true}
  itemDial.show({title:title(a)+' · '+(a.elevator?'Elevator':'Directory'),items:floors(a,a.elevator?l=>travel(q,a,l):null),at:0,
   detail:a.elevator?a.level<a.levels?'You are on floor '+(a.level+1):'You are on the roof':a.levels+' floors',exit:()=>menu(false)})
  return true
 }

 // ------------------------------------------------------------ street paint
 // Shared by the terrain shader. The mesh keeps its height and any digging.
 const ground=`
   uniform vec4 cityFrame; // camera from the south-west corner, grade, on
   uniform sampler2D cityBlocks;
   uniform float cityNight;
   uniform vec4 cityAge; // paint used up, asphalt faded, grass, spare
   float cityGrain(vec2 p){return texture(grass,p/64.).g-.46;}
   // Whole numbers. Some drivers return six as a hair under six.
   vec4 cityBlock(vec2 c){return floor(texelFetch(cityBlocks,ivec2(clamp(c,vec2(0.),vec2(${columns-1}.,${rows-1}.))),0)*255.+.5);}
   // Lamps that lie broken, one bit each, in the rows above the zoning map.
   float lampLit(ivec2 cell,int bit){
    vec4 b=floor(texelFetch(cityBlocks,cell+ivec2(0,${rows}),0)*255.+.5);
    return 1.-float((int(b.r)+int(b.g)*256>>bit)&1);
   }
   float band(float d,float w,float px){return 1.-smoothstep(w-px*.5,w+px*.5,abs(d));}
   vec4 cityGround(vec2 p,float px,float dist){
    const vec2 pitch=vec2(${pitch[0]},${pitch[1]});
    vec2 c=p/pitch,line=floor(c+.5),cell=floor(c),q=p-line*pitch,a=abs(q);
    vec4 block=cityBlock(cell);
    bool westShut=line.x>.5&&line.x<${columns}.-.5&&cityBlock(vec2(line.x,cell.y)).g>.5;
    bool southShut=line.y>.5&&line.y<${rows}.-.5&&cityBlock(vec2(cell.x,line.y)).b>.5;
    float ax=westShut?99.:a.x,ay=southShut?99.:a.y;
    float road=min(ax-8.4,ay-5.6);
    // Corners turn with a four metre radius.
    vec2 corner=vec2(ax-8.4,ay-5.6);
    if(corner.x>0.&&corner.y>0.&&corner.x<4.&&corner.y<4.)road=min(road,4.-length(vec2(4.)-corner));
    float grit=cityGrain(p*7.),blotch=cityGrain(p*.9),fade=1.-smoothstep(.02,.35,px);
    vec3 col;
    if(road<0.){
     col=vec3(.205,.21,.222)*(1.+.5*grit*fade+.55*blotch);
     bool avenue=ax<ay-2.8||ay>40.;
     bool cross_=ax<8.4&&ay<5.6;
     float along=avenue?q.y:q.x,off=avenue?ax:ay,reach=avenue?ay-5.6:ax-8.4;
     // Tyres polish two tracks in each lane.
     col*=1.-.13*band(mod(off,3.3)-1.65,.9,.6)*fade;
     float mark=0.;vec3 ink=vec3(.83,.83,.8);
     if(!cross_){
      if(reach>.9&&reach<3.7){float stripes=mod((avenue?q.x:q.y)+.3,1.2);mark=band(stripes-.6,.3,px);}
      else if(reach>4.5&&reach<4.95)mark=1.;
      else if(reach>5.4){
       if(avenue){
        mark=band(off-3.2,.06,px)*step(mod(along,9.),3.2)+band(off-6.3,.05,px)*.8;
        float yellow=band(off-.17,.055,px);if(yellow>mark){mark=yellow;ink=vec3(.86,.66,.16);}
       }else{mark=band(off,.06,px)*step(mod(along,9.),3.2);ink=vec3(.86,.66,.16);
        float side=band(off-3.35,.05,px)*.7;if(side>mark){mark=side;ink=vec3(.83);}}
      }
     }
     // Traffic and frost take the paint off in flakes.
     if(cityAge.x>0.)mark*=smoothstep(cityAge.x*1.25-.25,cityAge.x*1.25,clamp(.5+1.1*grit+.7*blotch,0.02,1.));
     col=mix(col,vec3(.467,.467,.435)*(1.+.5*grit*fade+.5*blotch),cityAge.y*.6);
     float iron=1.-smoothstep(.31,.34,length(vec2(mod(along+7.,34.)-17.,off-1.7)));
     col=mix(col,vec3(.12,.12,.125)*(1.+.8*step(.5,fract(along*9.))),iron*fade);
     col=mix(col,ink*(1.+.5*grit),clamp(mark,0.,1.)*(.82+.6*blotch));
     col*=1.-.25*smoothstep(-.7,0.,road);
    }else{
     float kind=block.r;
     bool walk=(ax<12.||ay<9.);
     vec2 slab=abs(fract(p/1.5)-.5);
     float joint=smoothstep(.49-px*.4,.5,max(slab.x,slab.y))*(1.-smoothstep(.1,.5,px));
     vec3 concrete=vec3(.60,.585,.555)*(1.+.32*grit*fade+.5*blotch)*(1.-.24*joint);
     vec3 lawn=mix(vec3(.24,.37,.15),vec3(.36,.46,.19),clamp(.5+1.3*blotch+.8*grit,0.,1.));
     if(walk)col=concrete;
     else if(kind<.5){ // granite forecourts downtown
      vec2 tile=abs(fract(p/vec2(1.2,.6))-.5);
      col=vec3(.50,.49,.48)*(1.+.3*grit*fade)*(1.-.2*smoothstep(.47,.5,max(tile.x,tile.y))*(1.-smoothstep(.1,.4,px)));
     }else if(kind<2.5||kind==5.||kind==9.){
      float yard=abs(p.y-(cell.y+.5)*pitch.y);
      col=kind==5.||kind==9.||yard<4.?vec3(.27,.275,.28)*(1.+.5*grit+.7*blotch):concrete*.93;
      if(kind==9.){vec2 bay=vec2(mod(p.x-cell.x*pitch.x-20.,6.6)-3.3,mod(p.y-cell.y*pitch.y-17.,14.6));col=mix(col,vec3(.8),band(abs(bay.x)-3.25,.06,px)*step(abs(bay.y),2.7)+band(abs(bay.x)-3.25,.06,px)*step(12.,bay.y));}
     }else if(kind<4.5)col=lawn*mix(1.,.94,step(.5,fract(p.x/3.4)));
     else if(kind==6.){
      vec2 h=p-(cell+.5)*pitch;
      float path=min(abs(h.x+5.*sin(p.y*.045)),abs(h.y+4.*sin(p.x*.04)));
      path=min(path,abs(length(h*vec2(1.,1.25))-24.));
      col=mix(vec3(.66,.57,.43)*(1.+.4*grit),lawn,smoothstep(1.7,1.95+px,path));
     }else{ // the square and civic forecourts
      vec2 centre=(cell+.5)*pitch,h=p-centre;
      float ring=abs(fract(length(kind==7.?p-vec2(9.5,10.)*pitch:h)/5.)-.5);
      col=mix(vec3(.66,.58,.48),vec3(.53,.40,.33),band(ring,.09,px/5.))*(1.+.3*grit*fade)*(1.-.12*joint);
     }
     col=mix(col,vec3(.70,.69,.66),(1.-smoothstep(.13,.17+px,road))*step(road,.4+px));
    }
    if(cityAge.z>0.&&(road<0.||ax<12.||ay<9.||block.r<2.5||block.r==5.||block.r>6.5)){
     // Cracks open first, and grass follows them out from the gutters.
     float vein=px<.6?min(abs(cityGrain(p*1.3+7.)),abs(cityGrain(p.yx*2.1+31.))):.06,soil=cityGrain(p*.35+3.)+.5*blotch;
     vec2 seam=abs(fract(p/1.5)-.5);
     if(road>0.)vein=min(vein,.18*(.5-max(seam.x,seam.y)));
     float near=1.-smoothstep(.05,.6,px);
     col*=1.-.55*near*cityAge.z*(1.-smoothstep(.008,.02,vein));
     float gutter=exp(-abs(road)*.9),grow=cityAge.z*(.46+.35*gutter)+soil*1.3-.32;
     float sod=max(smoothstep(.0,.12,grow-.25),(1.-smoothstep(.02,.02+.09*cityAge.z,vein))*smoothstep(-.1,.1,grow)*.9);
     col=mix(col,mix(vec3(.24,.33,.14),vec3(.40,.44,.21),clamp(.5+1.2*grit+blotch,0.,1.)),clamp(sod,0.,1.)*.92);
    }
    // Pools under the street lamps, on the same spacing as the posts.
    float glow=0.;
    if(cityNight>.01){
     vec2 gap=vec2(${(pitch[0]/5).toFixed(3)},${(pitch[1]/3).toFixed(3)});
     vec2 s=abs(mod(p,gap)-gap*.5);
     float x=min(abs(ay-5.6)+.0,60.),y=min(abs(ax-8.4),60.);
     float wide=exp(-(s.x*s.x+x*x)/46.)*step(12.,ax),tall=exp(-(s.y*s.y+y*y)/46.)*step(9.,ay);
     ivec2 here=ivec2(cell);
     if(here.x>=0&&here.y>=0&&here.x<${columns}&&here.y<${rows}){
      ivec2 k=min(ivec2((p-cell*pitch)/gap),ivec2(4,2));
      if(wide>.004)wide*=lampLit(here,k.x+(q.y<0.?5:0));
      if(tall>.004)tall*=lampLit(here,10+k.y+(q.x<0.?3:0));
     }
     glow=wide+tall;
    }
    return vec4(col,glow*cityNight);
   }`

 // ------------------------------------------------------------- the drawing
 const vertex=()=>`
  layout(location=0) in vec3 pos;layout(location=1) in vec3 normal;
  layout(location=2) in vec3 center;layout(location=3) in vec3 size;
  layout(location=4) in vec4 tint;layout(location=5) in vec4 trim;
  layout(location=6) in uvec4 kind;layout(location=7) in vec4 data;
  uniform mat3 axes;uniform vec2 focal;uniform vec3 camera,player;uniform float eastRatio,shut;
  uniform vec4 fall; // lean east and north, metres sunk, ground
  uniform vec4 hinge;uniform float swing; // foot and direction of something tipping over
  flat out vec3 base,edge;flat out uvec4 code;flat out vec4 info;flat out vec3 extent;
  out vec3 ray,local,face;
  ${motorcar.vertex}
  void main(){
   vec3 p=pos,s=size;trimmed=dress;turned=dented=0.;tilted=vec2(0.);
   if(kind.x==7u||kind.x==8u){float t=p.z*.5+.5;p.xy*=mix(1.,kind.z==9u?.02:.76,t);}
   vec3 at=center+p*s,around=normalize(normal/s),here=p*s;
   if(kind.x==9u){ // a car: x runs forward, whichever way it stands
    turned=data.x;
    vec3 box=vec3(abs(cos(turned))>.7?s.yx:s.xy,s.z);
    here=p*box; // lamps and doors keep their places on a bent panel
    tilted=motorTilt(data.w); // a dent moves along with a car that is driven
    at=center+motorTurn(motorLean(motorPlace(here,box,kind.z,(kind.w&16u)!=0u?0.:turned),tilted),turned);around=motorTurn(motorLean(normalize(normal/box),tilted),turned);
   }
   if(kind.y==27u){ // rubble lies as it fell, each piece at its own angle
    vec3 h=fract(sin(vec3(dot(center.xy,vec2(12.98,78.23)),dot(center.yx,vec2(39.35,11.13)),dot(center.xy,vec2(73.16,52.24))))*43758.55)-.5;
    float most=max(s.z,min(s.x,s.y));h*=vec3(vec2(.85/max(1.,most*1.4)),1.5);
    vec3 a=sin(h),c=cos(h);
    mat3 tip=mat3(c.z,a.z,0.,-a.z,c.z,0.,0.,0.,1.)*mat3(c.y,0.,-a.y,0.,1.,0.,a.y,0.,c.y)*mat3(1.,0.,0.,0.,c.x,a.x,0.,-a.x,c.x);
    at=center+tip*(p*s);around=tip*around;
   }
   if(kind.y==12u){ // a door leaf turns about its hinge
    float open=1.5*smoothstep(2.3,1.,distance(player.xy,center.xy))*step(abs(player.z-center.z),2.4);
    vec2 r=at.xy-data.xy;float c=cos(open),d=sin(open);
    at.xy=data.xy+mat2(c,d,-d,c)*r;
   }else if(kind.y==13u)at.xy+=data.xy*smoothstep(2.5,1.4,distance(player.xy,data.zw))*(1.-shut)*step(abs(player.z-center.z),1.6);
   if(fall.z>0.){float up=max(0.,at.z-fall.w);at.xy+=fall.xy*up*up;at.z-=fall.z;}
   if(swing!=0.){
    float c=cos(swing),d=sin(swing),up=at.z-fall.w,a=dot(at.xy-hinge.xy,hinge.zw),n=dot(around.xy,hinge.zw);
    at=vec3(at.xy+hinge.zw*(a*c+up*d-a),fall.w+up*c-a*d);
    around=vec3(around.xy+hinge.zw*(n*c+around.z*d-n),around.z*c-n*d);
   }
   base=tint.bgr;edge=trim.bgr;code=kind;info=data;extent=s;
   local=here;face=around;
   vec3 delta=at-camera;delta.x*=eastRatio;
   ray=delta;
   vec3 v=transpose(axes)*delta;
   gl_Position=vec4(v.xy*focal,.1-v.z,v.z);
  }`
 const fragment=()=>`
  precision highp int;
  flat in vec3 base,edge;flat in uvec4 code;flat in vec4 info;flat in vec3 extent;
  in vec3 ray,local,face;
  uniform vec3 camera,sun,ambient,haze;uniform vec4 air; // density, veil, wet, clarity
  uniform vec2 handoff;uniform float night,grade,clockTurn;uniform vec4 fall;
  uniform vec4 old; // walls: share worn, moss, years, colour underneath
  uniform highp sampler2D grass;
  ${shadowMaps.shader}
uniform sampler2D letters;
  uniform vec4 active_[8];uniform int activeCount;uniform vec2 lights_; // which lamp is lit east-west and north-south
  uniform vec4 hearth[4];uniform int fireCount;
  out vec4 pixel;
  ${motorcar.fragment}
  float h1(float n){return fract(sin(n*12.9898)*43758.5453);}
  float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float h3(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
  float tex(vec2 p){return texture(grass,p).g-.46;}
  bool open_(float id,float z){for(int i=0;i<8;i++){if(i>=activeCount)break;if(abs(active_[i].x-id)<.5&&z>active_[i].y&&z<active_[i].z)return true;}return false;}
  vec3 brick(vec2 p,vec3 c,float px){
   vec2 q=p/vec2(.24,.075);q.x+=.5*mod(floor(q.y),2.);vec2 f=abs(fract(q)-.5);
   float near=1.-smoothstep(.03,.11,px);
   float m=max(smoothstep(.44,.48,f.x),smoothstep(.37,.45,f.y));
   c*=1.+near*.3*(h2(floor(q))-.5)+.35*tex(p*.11);
   return mix(c,vec3(.62,.59,.54)*dot(c,vec3(.5))+.12,m*near*.55);
  }
  vec3 stone(vec2 p,vec3 c,float px){
   vec2 q=p/vec2(1.1,.55);q.x+=.5*mod(floor(q.y),2.);vec2 f=abs(fract(q)-.5);
   float near=1.-smoothstep(.06,.4,px);
   c*=1.+near*.09*(h2(floor(q))-.5)+.3*tex(p*.07);
   return c*(1.-.2*near*max(smoothstep(.48,.495,f.x),smoothstep(.46,.49,f.y)));
  }
  vec3 spines(vec2 p,float seed,vec2 unit,float px){
   float row=floor(p.y/unit.y),y=fract(p.y/unit.y);
   float w=unit.x*(.7+.6*h2(vec2(row,seed)));float i=floor(p.x/w),x=fract(p.x/w);
   float r=h2(vec2(i,row*7.+seed)),tall=.62+.3*h2(vec2(i*3.,row+seed));
   vec3 c=mix(vec3(.62,.28,.2),vec3(.18,.36,.44),r);c=mix(c,vec3(.83,.7,.42),step(.66,fract(r*7.)));c=mix(c,vec3(.85,.83,.77),step(.8,fract(r*13.)));
   float in_=step(y,tall)*step(.08,y)*step(.05,x);
   return mix(mix(vec3(.1,.075,.055),c*(.75+.35*x),in_),vec3(.42,.34,.27),smoothstep(.06,.2,px));
  }
  // A furnished room behind an unvisited window. entry is on the glass, the
  // ray points inwards, and the room is wide by high by deep.
  vec3 imagined(vec2 entry,vec3 dir,vec3 room,float seed,int style,out float lamp){
   vec3 inv=1./max(abs(dir),vec3(1e-4));
   float tx=(dir.x>0.?room.x-entry.x:entry.x)*inv.x,ty=(dir.y>0.?room.y-entry.y:entry.y)*inv.y,tz=room.z*inv.z;
   float t=min(tx,min(ty,tz));vec3 hit=vec3(entry,0.)+dir*t;
   float a=h1(seed),b=h1(seed+3.7),c=h1(seed+9.1);
   vec3 wall=mix(vec3(.80,.74,.64),mix(vec3(.55,.66,.68),vec3(.78,.60,.50),b),step(.45,a)*.7);
   if(style==2||style==3)wall=vec3(.74,.76,.76);
   vec3 col=wall;
   if(t==ty)col=dir.y>0.?vec3(.85):style==2||style==3?vec3(.36,.38,.41):mix(vec3(.45,.30,.19),vec3(.62,.46,.31),c);
   else if(t==tz){
    vec2 w=hit.xy;
    col=wall*.9;
    if(abs(w.x-room.x*(.25+.4*b))<.45&&w.y<2.1)col=vec3(.36,.25,.17);
    else if(abs(w.x-room.x*(.7-.3*c))<.5&&abs(w.y-1.6)<.35)col=mix(vec3(.75,.42,.25),vec3(.2,.42,.5),c);
   }else col*=.84;
   // One layer of furniture gives the room its own parallax.
   for(int k=0;k<2;k++){
    float z=room.z*(k==0?.42:.72),tt=z*inv.z;if(tt>t)continue;
    vec2 w=entry+dir.xy*tt;float q=h1(seed+float(k)*5.3);
    float x0=room.x*(.12+.35*q),wide=.7+1.3*h1(seed+float(k)*8.1);
    float tall=style==2||style==3?1.15:k==0?.75:q>.6?1.9:.95;
    if(w.x>x0&&w.x<x0+wide&&w.y<tall){col=mix(vec3(.24,.33,.4),vec3(.62,.38,.27),h1(seed+float(k)*2.9));if(w.y>tall-.12)col*=1.25;t=tt;break;}
    if(q>.8&&abs(w.x-x0-wide-.4)<.32-.12*step(1.25,w.y)&&w.y<1.72){col=mix(vec3(.2,.24,.33),vec3(.6,.45,.4),step(1.45,w.y));t=tt;break;}
   }
   lamp=step(c,style==2||style==3?.42:.55);
   float depth=dot(dir*t,vec3(0.,0.,1.));
   float day=.74*exp(-depth*.24)+.1;
   vec3 bulb=style==2||style==3?vec3(.92,.98,1.):vec3(1.,.83,.58);
   return col*(day*ambient*(1.-.7*night)+bulb*lamp*(.12+.95*night)*(1.1-.09*t));
  }
  void main(){
   float dist=length(ray);vec3 dir=ray/max(dist,.001),n=normalize(face);
   uint what=code.y,flags=code.w,look=code.z;
   if((flags&4u)!=0u)discard;
    bool indoor=(flags&2u)!=0u,back=dot(dir,n)>0.;
   vec3 world=ray+camera,p=local+extent;
   float px=dist*${(1/700).toFixed(6)}/max(.12,abs(dot(dir,n)));
   vec3 col=base;float glow=0.,hold=1.,sunny=1.;vec3 light_=vec3(0.),shine=vec3(0.),own=vec3(0.);bool lit=true,car=code.x==9u;
   // Metres along the visible face, and up it.
   int side=abs(n.x)>.5?(n.x>0.?1:3):(n.y>0.?2:0);
   float len=(side&1)==1?2.*extent.y:2.*extent.x;
   float s=side==0?p.x:side==1?p.y:side==2?len-p.x:len-p.y;
   vec2 wall=abs(n.z)>.6?p.xy:vec2(s,p.z);
   if(car){
    vec2 q=vec2(cos(turned),sin(turned));
    vec3 D=vec3(-q.y*dir.x+q.x*dir.y,q.x*dir.x+q.y*dir.y,dir.z),N=vec3(-q.y*n.x+q.x*n.y,q.x*n.x+q.y*n.y,n.z);
    D=motorUpright(D,tilted);N=motorUpright(N,tilted);
    if(back)N=-N;
    float tall=motorSpecs[int(look&15u)*7].z*.5;
    // A wreck is read as the car it was. Its glass is gone and its paint is dull.
    vec3 P=vec3(local.xy,(local.z+extent.z)*tall/extent.z);
    p=P;wall=abs(N.y)>.6?P.xz:abs(N.z)>.6?P.xy:P.yz;
    col=motorSkin(P,N,D,int(look&15u),base,dot(edge,vec3(41.,97.,53.)),px,shine,own);
    hold=trimmed.x<1.5&&dot(col,col)>.002||trimmed.x>3.5?1.:.25;
    if((flags&8u)!=0u){shine*=vec3(1.-info.y);own=mix(own,vec3(.10,.095,.085),info.y*step(.001,dot(own,own)));}
    if(dented>0.){shine.y*=1.-.75*dented;shine.z*=.2;if(dot(own,own)>.0001){own*=.35;shine.y*=.3;}
     col=mix(col,vec3(.16,.155,.15),smoothstep(.25,.5,tex(P.xz*.9)+dented*.35)*.8);}
   }else if(what==1u){
    if(back&&!open_(info.x,world.z))discard;
    if(abs(n.z)>.5){
     if(back||n.z<0.)discard;
     col=vec3(.36,.355,.34)*(1.+.8*tex(p.xy*.2)+.4*tex(p.xy*1.3));
     float rim=min(min(p.x,2.*extent.x-p.x),min(p.y,2.*extent.y-p.y));
     col=mix(edge,col,smoothstep(.3,.34+px,rim));
    }else{
     int style=int(look);
     float packed=info.w,front=mod(packed,4.),mode=mod(floor(packed/4.),8.),door=floor(packed/32.)/16.-32.;
     bool facing=abs(front-float(side))<.5;
     bool glazed=((flags>>uint(4+side))&1u)==1u;
     float fh=info.y,entry=info.z,t=entry>0.?world.z+fall.z-grade-.16:p.z;
     vec3 along=side==0?vec3(1,0,0):side==1?vec3(0,1,0):side==2?vec3(-1,0,0):vec3(0,-1,0);
     vec3 r=vec3(dot(dir,along),dir.z,abs(dot(dir,n)));
     vec2 at=vec2(s,t);
     const float thick=.3;
     if(back)at-=r.xy/r.z*thick;
     float level=entry>0.?(at.y<entry?0.:1.+floor((at.y-entry)/fh)):1.+floor(at.y/fh);
     float bottom=entry>0.?(level<.5?0.:entry+(level-1.)*fh):(level-1.)*fh;
     float high=entry>0.&&level<.5?entry:fh,y=at.y-bottom;
     const float bays[9]=float[9](3.,3.5,1.6,4.2,2.5,3.4,9.,3.2,7.);
     float count=max(1.,floor(len/bays[style]+.5)),bw=len/count,bay=floor(at.x/bw),bx=at.x-bay*bw;
     float margin=(bw-1.35)*.5,sill=.85,head=2.4;
     if(style==1){margin=(bw-1.8)*.5;sill=.6;head=2.65;}
     else if(style==2){margin=.05;sill=.32;head=high-.32;}
     else if(style==3){margin=.12;sill=.92;head=2.62;}
     else if(style==4){margin=(bw-1.1)*.5;sill=.7;head=2.4;}
     else if(style==5){margin=(bw-1.25)*.5;sill=.88;head=2.2;}
     else if(style==6){margin=bw*.2;sill=high-2.2;head=high-1.;}
     else if(style==7){margin=.35;sill=.22;head=2.62;}
     else if(style==8){margin=.35;sill=1.05;head=high-.5;}
     if(high>5.&&style!=6&&style!=2){margin=(bw-1.7)*.5;sill=high>20.?4.:1.4;head=high-1.5;}
     bool shopfront=mode==2.&&facing&&level<.5;
     if(shopfront){margin=.14;sill=.45;head=2.95;}
     else if(mode==3.&&level<.5&&facing&&high<5.){margin=.25;sill=.25;head=3.;}
     vec4 hole=vec4(bay*bw+margin,(bay+1.)*bw-margin,sill,min(head,high-.35));
     bool isDoor=false;
     if(facing&&level<.5&&entry>0.){
      float mid=len*.5+door,half_=mode==1.?.52:1.2,top=mode==1.?2.2:2.6;
      if(mode==4.){half_=2.4;top=4.4;}if(mode==5.){half_=3.4;top=2.7;mid=8.;}
      if(mode==2.){float c=(3.5+len*.5)*.5;if(abs(at.x-len*.5-c)<abs(at.x-mid)){mid=len*.5+c;half_=.95;}if(abs(at.x-len*.5+c)<abs(at.x-mid)){mid=len*.5-c;half_=.95;}}
      if(abs(at.x-mid)<half_+.14&&y<top+.14){hole=vec4(mid-half_,mid+half_,0.,top);isDoor=true;}
      else if(hole.y>mid-half_-.14&&hole.x<mid+half_+.14){if(at.x<mid)hole.y=mid-half_-.14;else hole.x=mid+half_+.14;}
     }
     if(!glazed&&!isDoor)hole=vec4(9.,-9.,9.,-9.);
     float rx=min(at.x-hole.x,hole.y-at.x),ry=min(y-hole.z,hole.w-y),in_=min(rx,ry);
     bool live=open_(info.x,world.z);
     if(back){
      // The inner face of the wall, seen from a room.
      vec2 out_=vec2(s,t-bottom);
      if(in_>0.){
       float ox=min(out_.x-hole.x,hole.y-out_.x),oy=min(out_.y-hole.z,hole.w-out_.y);
       if(min(ox,oy)>0.){if(isDoor||min(rx,ry)>.05&&abs(at.x-(hole.x+hole.y)*.5)>.03)discard;col=mix(edge,vec3(.95),.5);}
       else col=vec3(.88,.86,.82)*.86;
      }else{
       col=style==2||style==3?vec3(.80,.81,.80):mix(vec3(.88,.83,.74),vec3(.72,.77,.74),step(.5,h1(info.x)));
       if(y<.12)col=vec3(.9);if(in_>-.09)col=vec3(.93,.92,.89);
      }
      indoor=true;
     }else if(in_>0.){
      float depth=isDoor?.28:style==2?.05:.16;
      vec2 inner=vec2(at.x,y)+r.xy/max(r.z,.02)*depth;
      float ix=min(inner.x-hole.x,hole.y-inner.x),iy=min(inner.y-hole.z,hole.w-inner.y);
      float blur=smoothstep(.12,.5,px/bw*2.);
      if(min(ix,iy)<0.&&blur<.9){col=mix(base,edge,.4)*(ix<iy?.62:inner.y>hole.w?.4:.95);}
      else{
       float mull=style==2?.03:.055,frame=min(ix,iy);
       float middle=abs(inner.x-(hole.x+hole.y)*.5);
       bool bar=frame<mull||(!isDoor&&style!=2&&middle<.025)||(style==0||style==4||style==5)&&abs(inner.y-(hole.z+hole.w)*.5)<.03||isDoor&&mode!=1.&&mode<4.&&middle<.04;
       if(live){
        if(!bar)discard;
        col=style==2||shopfront?vec3(.17,.18,.2):edge;
       }else if(isDoor&&mode==1.){col=mix(vec3(.30,.14,.11),vec3(.12,.25,.29),h1(info.x+.5));if(abs(middle-.24)<.02||abs(fract(inner.y*1.05)-.5)>.46)col*=.72;}
       else if(isDoor&&mode==4.)col=vec3(.62,.64,.65)*(.86+.14*step(.5,fract(inner.y*3.)));
       else{
        float seed=dot(vec3(floor(bay/(style==2?3.:1.)),level,info.x+float(side)*17.),vec3(1.37,7.91,.173));
        float cells=style==2?3.:1.;
        vec3 room=vec3(bw*cells,high-.3,3.6+2.4*h1(seed+1.));
        float lamp;vec3 q=vec3(mod(inner.x,bw*cells),inner.y,0.);
        vec3 inside_=mode==5.||style==8?vec3(.05,.055,.06)+night*vec3(.35,.33,.25)*(1.-inner.y/high):imagined(q.xy,normalize(r),room,seed,shopfront?3:style,lamp);
        float shade=h1(seed+4.4);
        if(!shopfront&&style!=8){
         float drape=min(inner.x-hole.x,hole.y-inner.x)/(hole.y-hole.x);
         if(shade>.55&&style!=2&&drape<.16*(shade-.4)*2.2)inside_=mix(inside_,mix(vec3(.82,.77,.67),vec3(.5,.36,.32),h1(seed+6.))*(.62+.2*sin(inner.x*46.))*(ambient+lamp*night*.8),.92);
         if(shade<.22&&inner.y>hole.w-(hole.w-hole.z)*(.2+shade*2.6))inside_=vec3(.76,.74,.69)*(.68+.16*step(.5,fract(inner.y*14.)))*(ambient*.8+lamp*night*.7);
        }
        // Sky and an opposite skyline in the glass.
        vec3 m=reflect(dir,n);float f=.06+.85*pow(1.-clamp(r.z,0.,1.),4.);if(style==2)f=.3+.65*f;
        float roof=.10+.22*h1(floor(atan(m.y,m.x)*9.)+info.x);
        vec3 sky=mix(haze,vec3(.30,.50,.78),clamp(m.z*1.4,0.,1.))*ambient;
        sky=mix(sky,vec3(.30,.31,.33)*ambient,smoothstep(roof+.02,roof-.02,m.z));
        if(style==2)sky*=mix(vec3(1.),base*1.7+.25,.6);
        light_=mix(inside_,sky,clamp(f*(1.-.35*night),0.,.94));
        if(bar){light_=(style==2||shopfront?vec3(.17,.18,.2):edge)*ambient*(.5+.4*max(0.,dot(n,sun)));}
        if(blur>0.){vec3 mean=mix(vec3(.20,.23,.27)*ambient,sky,style==2?.55:.28)+vec3(1.,.8,.5)*night*.34*step(h1(seed+2.),.45);light_=mix(light_,mean,blur);}
        lit=false;
       }
      }
     }else{
      if(style==0||style==4&&h1(info.x)>.6)col=brick(at,base,px);
      else if(style==1)col=stone(at,base,px);
      else if(style==2)col=mix(base,vec3(.16,.19,.22),.55);
      else if(style==5){float w=fract(at.y/.18);col=base*(.9+.1*w-.22*smoothstep(.12,.0,w)*(1.-smoothstep(.04,.14,px)));}
      else if(style==6)col=base*(.86+.14*sin(at.x*18.)*(1.-smoothstep(.05,.2,px)));
      else if(style==7){col=base*(1.+.3*tex(at*.12));if(abs(at.x-bay*bw)<.05)col*=.7;if(mod(bay+level,3.)<1.)col=mix(col,edge,.5);}
      else col=base*(1.+.35*tex(at*.09)+.12*tex(at*.6));
      if(shopfront||mode==3.&&facing&&level<.5)col=mix(vec3(.14,.17,.18),edge*.55,step(.5,h1(info.x+floor(at.x/len*3.))));
      if(style!=2&&glazed&&in_>-.13&&y>hole.z-.13&&(y<hole.z||y>hole.w))col=edge; // sills and lintels
      if((style<2||style==4||style==7)&&high-y<.22&&level<.5)col=edge*.92;
      if(style==1&&high-y<.16)col=edge;
      float crown_=2.*extent.z-p.z;
      if(style!=6&&style!=8&&style!=5&&crown_<.75)col=edge*(crown_<.12?1.05:crown_>.6?.72:.93);
      if(style!=2&&entry>0.&&t<.35&&level<.5)col*=.72;
     }
    }
   }else if(what==20u){
    vec2 g=world.xy;
    if(n.z<-.5){
     col=vec3(.90,.89,.86);
     if(look==1u){vec2 f=abs(fract(g/1.2)-.5);col*=1.-.14*smoothstep(.48,.5,max(f.x,f.y));}
     else if(look==2u)col=vec3(.6,.6,.59)*(1.+.3*tex(g*.2));
    }else if(n.z>.5){
     if(look==0u){vec2 q=g/vec2(.14,1.7);q.y+=.37*floor(q.x);vec2 f=abs(fract(q)-.5);col=base*(1.+.32*(h2(floor(q))-.5)+.5*tex(g*vec2(1.7,.12)))*(1.-.35*smoothstep(.47,.5,max(f.x,f.y-.005))*(1.-smoothstep(.01,.05,px)));}
     else if(look==1u){vec2 q=g/.6;col=base*mix(vec3(.62,.66,.72),vec3(.55,.6,.67),mod(floor(q.x)+floor(q.y),2.))*(1.+.5*tex(g*2.));}
     else if(look==2u)col=vec3(.56,.555,.54)*(1.+.5*tex(g*.2)+.3*tex(g*1.7));
     else if(look==3u){col=vec3(.42,.41,.39)*(1.+.8*tex(g*.2)+.6*tex(g*2.));indoor=false;}
     else {vec2 q=g/.9;vec2 f=abs(fract(q)-.5);float c=mod(floor(q.x)+floor(q.y),2.);col=mix(vec3(.80,.77,.71),vec3(.58,.55,.52),c)*(1.+.35*tex(g*.5))*(1.-.2*smoothstep(.485,.5,max(f.x,f.y)));}
    }
   }else if(what==3u)col=brick(wall,base,px);
   else if(what==4u)col=base*(1.+.55*tex(wall.yx*vec2(.06,.9)+extent.xy)+.25*tex(wall*1.3));
   else if(what==6u){float rim=min(min(p.x,2.*extent.x-p.x),min(p.y,2.*extent.y-p.y));col=base*(1.+.5*tex(p.xy*2.3));if(rim<.12)col*=.7;else if(rim<.2)col=mix(col,vec3(.85,.78,.6),.55);}
   else if(what==7u){
    if(look==7u&&open_(info.x-1.,world.z-.3))discard;
    col=base*(1.+.4*tex(wall*.2)+.25*tex(wall*1.6));
   }else if(what==8u){
    if(extent.z>1.12){float rim=min(min(s,len-s),min(p.z,2.*extent.z-p.z));if(rim>.05&&abs(fract(s/1.3)-.5)<.48)discard;col=vec3(.22,.25,.27);}
    else col=mix(vec3(.62,.70,.72),vec3(.88,.92,.92),.5+.5*sin((p.z+s)*4.));
   }else if(what==9u){
    vec2 lp=abs(n.z)>.6?world.xy:vec2(world.x+world.y,world.z);
    float leaf=clamp(.5+1.5*tex(lp*.23+extent.xy)+.9*tex(lp.yx*.71),0.,1.),big=tex(world.xy*.031+world.z*.047);
    float rim=abs(dot(dir,n));
    if(dist<90.&&leaf*.62+big*.4>rim+.2)discard;
    col=base*(.60+.80*mix(leaf,.5,smoothstep(30.,110.,dist))+.5*big)*(.62+.42*(p.z/(2.*extent.z)));
   }else if(what==10u){lit=false;light_=look>0u?mix(vec3(.80,.78,.72)*ambient,vec3(1.25,1.02,.70),night):base*1.12;}
   else if(what==11u){
    vec3 r=reflect(dir,n);
    col=base;
    if(look==1u&&n.z<.55&&p.z>.09&&p.z<2.*extent.z-.05&&abs(fract(s/len*2.)-.5)<.46){col=vec3(.09,.115,.14);hold=.4;}
    vec3 sky=mix(haze,vec3(.4,.55,.75),clamp(r.z,0.,1.));
    col=mix(col,sky,.10+.5*pow(1.-abs(dot(dir,n)),4.));
   }else if(what==12u||what==13u){
    col=base*(1.+.4*tex(wall.yx*vec2(.07,1.1)));
    if(what==12u){vec2 q=abs(vec2(s/len-.5,fract(p.z/1.02)-.5));if(max(q.x-.32,q.y-.38)>0.&&max(q.x-.35,q.y-.41)<0.)col*=.68;if(length(vec2(s-len+.09,p.z-1.02))<.045)col=vec3(.82,.66,.32);}
    else if(min(s,len-s)<.02)col*=.5;
   }else if(what==14u){
    vec2 q=vec2(s/len,p.z/(2.*extent.z));float k=float(look);
    if(k==32.){vec2 g=vec2(q.x*4.,q.y*10.);lit=false;light_=(.35+.65*vec3(h2(floor(g)),h2(floor(g)+3.),h2(floor(g)+7.)))*(.35+.65*ambient)*step(.06,min(fract(g.x),fract(g.y)));}
    else if(min(min(q.x,1.-q.x),min(q.y,1.-q.y))<.06)col=vec3(.17,.13,.1);
    else{
     vec3 a=.35+.5*vec3(h1(k),h1(k+1.),h1(k+2.)),b=.3+.6*vec3(h1(k+3.),h1(k+4.),h1(k+5.));
     float hill=.35+.16*sin(q.x*(3.+k)+k)+.07*sin(q.x*13.+k);
     col=mod(k,3.)<1.?mix(a,b,smoothstep(hill-.01,hill+.01,q.y)):mod(k,3.)<2.?mix(a,b,step(length(q-vec2(.3+.03*k,.55)),.23)):mix(a,b,step(.5,fract((q.x+q.y*(k-7.)*.2)*3.)));
     if(mod(k,3.)<1.&&length(q-vec2(.7,.76))<.08)col=vec3(1.,.88,.6);
    }
   }else if(what==15u){col=abs(n.z)>.5||len<.8&&extent.x!=extent.y&&2.*min(extent.x,extent.y)>len-.01?base:spines(vec2(s,p.z-.06),extent.x*31.,vec2(.045,.34),px);}
   else if(what==19u){
    if(abs(n.z)>.5)col=base;
    else if(look==1u){float i=floor(s/.06);col=mix(vec3(.25,.31,.42),vec3(.80,.62,.48),h1(i+extent.x*9.))*(.7+.3*fract(s/.06));}
    else if(look==2u){vec2 q=vec2(s/1.2,p.z/1.35);vec2 f=fract(q);col=f.y<.1||f.x<.05?base:f.y<.82?vec3(.62,.46,.30)*(.8+.35*h2(floor(q)))*(1.-.2*step(.47,abs(f.x-.5))):vec3(.07);}
    else{
     // Boxes, tins and bottles stand in runs of the same thing.
     vec2 unit=vec2(.13,.38);float row=floor(p.z/unit.y),run=floor(s/.65),y=fract(p.z/unit.y);
     float r=h2(vec2(run+extent.y*17.,row*5.)),w=.09+.08*h1(r*31.),x=fract(s/w)-.5,tall=.45+.4*h1(r*7.);
     vec3 c=mix(vec3(.80,.24,.18),vec3(.16,.42,.55),step(.3,r));c=mix(c,vec3(.93,.73,.24),step(.5,r));c=mix(c,vec3(.38,.60,.30),step(.68,r));c=mix(c,vec3(.90,.88,.82),step(.84,r));
     float label=step(.3,y/tall)*step(y/tall,.68);
     float body=step(abs(x),y>tall*.8&&fract(r*9.)>.5?.17:.43)*step(y,tall)*step(.07,y);
     c=mix(c,mix(vec3(.95),c.brg,.35),label*.8)*(1.-.5*x*x-.25*x);
     col=mix(mix(base*.32,mix(vec3(.5,.42,.32),c*.8,.5),smoothstep(.05,.2,px)),c,body*(1.-smoothstep(.05,.2,px)));
     if(y<.07)col=base;
    }
   }else if(what==16u){vec2 q=wall/vec2(.3,.17);if(abs(n.z)>.2)q=vec2((abs(n.x)>abs(n.y)?p.y:p.x)/.3,p.z/.13);q.x+=.5*mod(floor(q.y),2.);col=base*(1.+(1.-smoothstep(.06,.25,px))*(.3*(h2(floor(q))-.5)-.28*smoothstep(.2,0.,fract(q.y))));if(code.x==5u&&abs(n.x)>.9||code.x==6u&&abs(n.y)>.9)col=edge;}
   else if(what==17u){
    if(len<.3)col=base;
    else{
     vec2 q=vec2(s/len,1.-p.z/(2.*extent.z));float i=floor(info.x+.5);
     // Cells are eight times as wide as tall.
     float ratio=len/(2.*extent.z*8.);vec2 u=vec2((q.x-.5)*ratio+.5,q.y);
     float ink=u.x>0.&&u.x<1.?texture(letters,(vec2(mod(i,4.),floor(i/4.))+clamp(u,.01,.99))/vec2(4.,32.)).r:0.;
     col=mix(base*.55,edge,ink);glow=night*(.25+.9*ink)*(i<64.?1.:.25);
    }
   }else if(what==18u){
    if(look==1u)col=vec3(.06,.065,.07);
    else if(look>=16u){lit=false;light_=vec3(.05)+vec3(1.,.55,.15)*step(abs(p.z/(2.*extent.z)-.5)+abs(s/len-.5)*.9,.34);}
    else{vec2 q=vec2(s/len,p.z/(2.*extent.z));float row=floor(q.y*9.);col=vec3(.03,.045,.06);
     if(min(min(q.x,1.-q.x),min(q.y,1.-q.y))>.06){lit=false;light_=mix(vec3(.05,.13,.19),vec3(.38,.67,.76),step(q.x,.15+.7*h1(row+extent.x*70.))*step(.4,fract(q.y*9.)))*.8;}}
   }else if(what==21u){
    if(look==1u){float bar=fract(s/.12);if(bar>.2&&p.z<2.*extent.z-.05&&p.z>.06)discard;}
    col=base*(look==2u&&abs(n.z)<.5?.75+.35*step(.5,fract(p.z*7.)):1.)*(1.+.25*tex(wall*vec2(.9,.05)));
   }else if(what==22u){col=base*(1.+.55*tex(wall*2.6));if(look==1u)col=mix(col,vec3(.93,.90,.83),step(.5,fract((abs(n.y)>.5||abs(n.z)>.5?p.x:p.y)/.7)));}
   else if(what==23u)col=stone(wall,base,px);
   else if(what==24u){
    if(look==1u){float q=p.z/(2.*extent.z);vec2 c=vec2(s-len*.5,fract(q*3.)*.28-.14);float i=floor(q*3.);if(length(c)<.085){vec3 k=i>1.5?vec3(.9,.12,.08):i>.5?vec3(.95,.65,.1):vec3(.1,.8,.4);float on=step(abs(i-(abs(n.x)>.5?lights_.x:lights_.y)),.1);lit=false;light_=k*(.16+1.05*on);}else col=vec3(.09,.1,.11);}
    else{lit=false;light_=base*(.5*ambient+.7*night);}
   }else if(what==27u){
    vec3 a=abs(n);vec2 q=a.z>.6?world.xy:a.x>a.y?world.yz:world.xz;
    if(look==1u)col=brick(a.z>.6?p.xy:vec2(a.x>a.y?p.y:p.x,p.z),base,px);
    else col=base*(1.+.7*tex(q*.31)+.5*tex(q*1.9));
    if(look==2u&&a.z<.5)col*=.8+.3*step(.5,fract((p.x+p.y)/.4))*(1.-smoothstep(.05,.2,px));
    // Dust lies on top. The gaps between pieces stay dark.
    col*=.5+.5*smoothstep(-.1,1.,p.z/(2.*extent.z)+.25*a.z);
    col=mix(col,vec3(.66,.63,.58),.35*max(0.,n.z));
   }else if(what==26u){
    col=stone(wall,base,px);
    if(abs(n.z)<.5){vec2 q=vec2(s-len*.5,p.z-extent.z);float r=length(q);
     if(r<3.6){col=r>3.25?edge*.8:vec3(.96,.93,.85);
      float a=atan(q.x,q.y),tick=abs(fract(a/6.2831853*12.+.5)-.5)/12.*6.2831853*r;if(r>2.6&&r<3.1&&tick<.09)col=vec3(.12);
      for(int k=0;k<2;k++){float b=k==0?clockTurn:clockTurn*12.;vec2 e=vec2(sin(b),cos(b));float l=dot(q,e);if(l>-.4&&l<(k==0?1.8:2.7)&&abs(q.x*e.y-q.y*e.x)<(k==0?.16:.1))col=vec3(.1);}
      glow=night*.9*step(r,3.25);}}
   }
   if((flags&8u)!=0u){
    // Years outdoors: how much of the skin is gone, and what lies under it.
    uint bare_=uint(info.w);
    vec3 under=vec3(float(bare_>>16u&255u),float(bare_>>8u&255u),float(bare_&255u))/255.;
    bool rusts=what==0u||what==11u||what==21u;
    vec2 q=wall+info.z*vec2(7.3,3.9);
    float spot=.7*tex(q*.43)+.6*tex(q*1.9),low=rusts?.16*(1.-smoothstep(0.,.9,world.z-grade)):0.,wide=rusts?.07:.34;
    float gone=smoothstep(-wide,wide,spot+low+(info.y-.5)*1.05);
    col=mix(col,under*(1.+(rusts?1.5:.5)*(tex(q*.27+.3)+.45*tex(q.yx*1.13))),hold*gone*mix(.8,1.,info.y));
    glow*=1.-info.y;
   }else if(old.z>0.&&!indoor&&(what==1u||what==3u||what==4u||what==6u||what==7u||what==16u||what==21u||what==23u||what==26u)){
    // Rain draws soot down a wall in streaks. Moss keeps to the damp foot,
    // ledges and north sides, and ivy climbs some buildings from the street.
    uint bare_=uint(old.w);
    vec3 soot=vec3(float(bare_>>16u&255u),float(bare_>>8u&255u),float(bare_&255u))/255.,green=vec3(.30,.41,.19);
    bool upright=abs(n.z)<.5;
    float up=world.z-grade,mine=what==1u?h1(info.x+2.7):.5;
    vec2 q=upright?wall:world.xy;
    float big=tex(q*.021+mine),fine=tex(q*.31);
    float streak=upright?tex(vec2(q.x*.23+mine,q.y*.011)):big,foot=upright?exp(-up*.35):0.;
    float grime=clamp(old.x*(.55+1.7*streak+1.1*big+.5*foot)*(.7+.6*mine),0.,.8);
    float moss=clamp(old.y*(1.6*foot+(upright?.16+.22*max(0.,n.y):.75)+1.4*big+.6*fine),0.,.85);
    if(lit){col=mix(col,soot*(1.+.6*fine),grime);col=mix(col,green*(1.+1.3*fine),moss);}
    else light_=mix(light_,soot*ambient*.55,grime*.75); // dust on the glass
    if(what==1u&&upright&&mine>.35&&up<(old.z-18.)*(.09+.29*mine)){
     float x=world.x+world.y,run=tex(vec2(x*.0041,mine*9.))+.5*tex(vec2(x*.013,mine*5.+.5));
     float reach=max(0.,old.z-18.)*(.05+.16*mine)*clamp(.75+2.4*run,.12,1.8);
     mat2 turn=mat2(.83,.56,-.56,.83);vec2 v=turn*vec2(x,up);
     float leaf=.75*tex(v*.53+mine)+.6*tex(v.yx*.173);
     float cover=1.5*tex(v*.0137+mine)+.9*tex(v.yx*.037)+.34*(1.-up/max(reach,1.))-.06-(lit?0.:.17);
     float ivy=step(up,reach)*smoothstep(-.05,.05,cover+.55*leaf);
     if(ivy>.5){lit=true;col=mix(vec3(.15,.23,.09),vec3(.37,.48,.21),clamp(.5+2.4*leaf,0.,1.));glow=0.;}
    }
   }
   if(back&&(car||what!=1u&&code.x==0u&&what!=9u))n=-n;
   if(lit){
    if(indoor){
     // Ceiling lamps and window light, with darker corners at the floor.
     float up=.87+.09*n.z+.06*n.x-.05*n.y;
     vec3 lamps=mix(vec3(1.,.985,.95),vec3(.96,.86,.70),night);
     light_=col*lamps*up*.9;
    }else{
     float k=clamp(dot(n,sun)*.78+.2+n.z*.18,0.,1.);
     if(sunStrength>0.&&dot(n,sun)>0.)sunny=1.-.84*sunStrength*sunShade(ray+n*.06,-n.xy/max(.12,abs(n.z)));k*=sunny;
     // Streets gather less sky than rooftops.
     float open=mix(.80,1.,smoothstep(0.,26.,world.z-grade));
     light_=(col*(vec3(.50,.60,.73)*open+k*vec3(.71,.57,.38))+vec3(.012,.018,.028))*ambient;
     float street_=exp(-max(0.,world.z-grade)*.16);
     light_+=col*night*vec3(.62,.44,.24)*street_*(.45+.55*max(0.,-n.z+.4));
    }
    if(fireCount>0&&dist<90.)for(int i=0;i<4;i++){if(i>=fireCount)break;vec3 d=ray-hearth[i].xyz;float r=dot(d,d),f=max(0.,1.-r/196.);light_+=col*vec3(.84,.50,.21)*hearth[i].w*(f*f/(1.+r/48.)+.55*f/(1.+.65*r))*(1.-.7*ambient.r);}
   }
   light_+=col*glow;
   if(car){
    // Clear coat, glass and chrome: the street, then the sun itself.
    light_+=own*ambient;
    vec3 r=reflect(dir,n);float toward=clamp(-dot(dir,n),0.,1.),sunward=max(0.,dot(r,sun))*step(0.,dot(n,sun));
    float share=clamp((shine.x+(1.-shine.x)*pow(1.-toward,5.))*shine.y,0.,1.);
    light_=mix(light_,streetView(r,haze,info.x+floor(camera.x*.02))*ambient+night*vec3(.10,.07,.04),share);
    light_+=vec3(1.,.95,.85)*ambient*shine.y*sunny*(.8*pow(sunward,mix(20.,500.,shine.z))+.10*pow(sunward,12.));
   }
   vec3 shoulder=max(light_-.76,vec3(0.));light_=min(light_,vec3(.76))+.24*shoulder/(.24+shoulder);
   if(!indoor||what==1u){
    float d=length(ray.xy),t=d*air.x,f=1.-(1.-smoothstep(7000.,14400.,d/(1.+air.w)))/((1.+t+t*t)*(1.+air.y*d*smoothstep(240.,1900.,d)));
    light_=mix(light_,haze*ambient,clamp(f,0.,1.));
   }
   float visibility=1.;
   if(handoff.y>0.)visibility-=handoff.y*smoothstep(1.04,3.65,dist/max(1.,handoff.x));
   pixel=vec4(light_,1.)*visibility;
  }`
 // Every part is one of nine unit solids, stretched by its instance.
 function solids(){
  const out=[],ranges=[]
  const tri=(a,b,c,na,nb=na,nc=na)=>out.push(...a,...na,...b,...nb,...c,...nc)
  const quad=(a,b,c,d,n)=>{tri(a,b,c,n);tri(a,c,d,n)}
  const add=make=>{const start=out.length/6;make();ranges.push([start,out.length/6-start])}
  const box=()=>{for(let k=0;k<3;k++)for(const s of [-1,1]){
   const u=(k+1)%3,v=(k+2)%3,p=(a,b)=>{const r=[0,0,0];r[k]=s;r[u]=a;r[v]=b;return r},n=[0,0,0];n[k]=s
   quad(p(-1,-1),p(1,-1),p(1,1),p(-1,1),n)}}
  const rod=(axis,n=12)=>()=>{const q=(a,b,c)=>axis===2?[a,b,c]:axis===0?[c,a,b]:[a,c,b]
   for(let i=0;i<n;i++){const a=i*2*Math.PI/n,b=(i+1)*2*Math.PI/n,A=[Math.cos(a),Math.sin(a)],B=[Math.cos(b),Math.sin(b)]
    tri(q(...A,-1),q(...B,-1),q(...B,1),q(...A,0),q(...B,0),q(...B,0));tri(q(...A,-1),q(...B,1),q(...A,1),q(...A,0),q(...B,0),q(...A,0))
    for(const s of [-1,1])tri(q(0,0,s),q(...A,s),q(...B,s),q(0,0,s))}}
  const oval=(n=10,k=6)=>()=>{const p=(i,j)=>{const a=i*2*Math.PI/n,b=(j/k-.5)*Math.PI;return [Math.cos(a)*Math.cos(b),Math.sin(a)*Math.cos(b),Math.sin(b)]}
   for(let i=0;i<n;i++)for(let j=0;j<k;j++){const a=p(i,j),b=p(i+1,j),c=p(i+1,j+1),d=p(i,j+1);tri(a,b,c,a,b,c);tri(a,c,d,a,c,d)}}
  const gable=axis=>()=>{const q=(a,b,c)=>axis?[b,a,c]:[a,b,c]
   for(const s of [-1,1]){quad(q(-1,s,-1),q(1,s,-1),q(1,0,1),q(-1,0,1),q(0,2*s,1));tri(q(s,-1,-1),q(s,1,-1),q(s,0,1),q(s,0,0))}
   quad(q(-1,-1,-1),q(1,-1,-1),q(1,1,-1),q(-1,1,-1),[0,0,-1])}
  add(box);add(rod(2));add(rod(0));add(rod(1));add(oval());add(gable(0));add(gable(1));add(box);add(box)
  // Plainer rounds for the next block over.
  // Eighteen ranges in all. The cars follow them; see garage().
  add(box);add(rod(2,6));add(rod(0,6));add(rod(1,6));add(oval(6,4));add(gable(0));add(gable(1));add(box);add(box)
  const data=new Float32Array(out.length/6*10)
  for(let i=0,k=0;i<out.length;i+=6,k+=10)data.set(out.slice(i,i+6),k)
  return {data,ranges}
 }
 function lettering(){
  const c=document.createElement('canvas');c.width=1024;c.height=1024
  const pen=c.getContext('2d')
  pen.fillStyle='#000';pen.fillRect(0,0,1024,1024);pen.fillStyle='#fff';pen.textAlign='center';pen.textBaseline='middle'
  signs.forEach((t,i)=>{pen.font=(i<64?'700 ':'600 ')+'23px "Space Grotesk",Inter,sans-serif';pen.fillText(t,(i%4+.5)*256,(Math.floor(i/4)+.53)*32,244)})
  return c
 }
 let stats={near:0,rooms:0,draws:0,hidden:0}
 function attach(gl,compile,mobile){
  const program=gl.createProgram()
  compile(gl.VERTEX_SHADER,vertex(),program);compile(gl.FRAGMENT_SHADER,fragment(),program)
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
  const at={};for(const k of ['fall','hinge','swing','axes','focal','camera','player','eastRatio','shut','sun','ambient','haze','air','handoff','night','grade','clockTurn','old','grass','letters','active_[0]','activeCount','lights_','hearth[0]','fireCount','sunMaps','lampMaps','sunFrame[0]','sunTilt[0]','sunStrength','motorSpecs[0]'])at[k]=gl.getUniformLocation(program,k)
  const {data,ranges}=solids(),mesh=gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER,mesh);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW)
  function batch(){
   const array=gl.createVertexArray(),buffer=gl.createBuffer()
   gl.bindVertexArray(array);gl.bindBuffer(gl.ARRAY_BUFFER,mesh)
   gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,40,0)
   gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.FLOAT,false,40,12)
   gl.enableVertexAttribArray(8);gl.vertexAttribPointer(8,4,gl.FLOAT,false,40,24)
   for(let i=2;i<8;i++){gl.enableVertexAttribArray(i);gl.vertexAttribDivisor(i,1)}
   return {array,buffer,groups:[]}
  }
  const point=first=>{
   const o=first*stride*4,n=stride*4
   gl.vertexAttribPointer(2,3,gl.FLOAT,false,n,o);gl.vertexAttribPointer(3,3,gl.FLOAT,false,n,o+12)
   gl.vertexAttribPointer(4,4,gl.UNSIGNED_BYTE,true,n,o+24);gl.vertexAttribPointer(5,4,gl.UNSIGNED_BYTE,true,n,o+28)
   gl.vertexAttribIPointer(6,4,gl.UNSIGNED_BYTE,n,o+32);gl.vertexAttribPointer(7,4,gl.FLOAT,false,n,o+36)
  }
  const far=batch(),street=batch(),rooms=batch(),cab=batch(),drop=batch(),rubble=batch(),cars=batch(),traffic=batch()
  // Heaps by address, kept until a crater changes one.
  let heaps=new Map(),craters=-1,ruins=[]
  function heap(lot){
   let q=heaps.get(lot)
   if(!q)heaps.set(lot,q=view(m.metroPlan(lot,ruin)))
   return q
  }
  // Distant heaps need fewer, broader pieces.
  function thin(q,every,wide){
   const n=Math.floor(q.length/stride/every),r=new Int32Array(n*stride),f=new Float32Array(r.buffer)
   for(let i=0;i<n;i++){r.set(q.subarray(i*every*stride,(i*every+1)*stride),i*stride);f[i*stride+3]*=wide;f[i*stride+4]*=wide}
   return r
  }
  function layRubble(px,py){
   // One group per few blocks, as for the standing buildings.
   const areas=new Map()
   for(const b of ruins){
    const d=Math.hypot(b.x-px,b.y-py),q=heap(b.lot)
    const i=Math.floor((b.x-west)/pitch[0]/2),j=Math.floor((b.y-south)/pitch[1]/3),key=i+16*j
    let area=areas.get(key)
    if(!area)areas.set(key,area=Object.assign([],{bounds:[west+(i+.5)*2*pitch[0],south+(j+.5)*3*pitch[1],grade+3,Math.hypot(2*pitch[0],3*pitch[1])/2+12]}))
    area.push(d<120?q:d<420?thin(q,3,1.6):thin(q,9,2.6))
   }
   const lists=[...areas.values()]
   fill(rubble,lists.flat(),lists)
  }
  // Curved car bodies join the unit solids the first time a street shows them:
  // three grades of every style.
  let grades=0,parked=[],carKey=''
  function garage(){
   if(grades||!m.motorMesh)return
   const extra=[];let size=data.length
   for(let style=0;style<motorcar.styles.length;style++)for(let grade=0;grade<3;grade++){
    const f=motorcar.solid(m,style,grade);ranges.push([size/10,f.length/10]);extra.push(f);size+=f.length
   }
   const all=new Float32Array(size);all.set(data);let o=data.length
   for(const f of extra){all.set(f,o);o+=f.length}
   gl.bindBuffer(gl.ARRAY_BUFFER,mesh);gl.bufferData(gl.ARRAY_BUFFER,all,gl.STATIC_DRAW)
   gl.useProgram(program);gl.uniform4fv(at['motorSpecs[0]'],motorcar.specs(m))
   grades=3
  }
  const autos=q=>{const out=[];for(let i=0;i<q.length;i+=stride)if((q[i+8]&255)===9)out.push(i);return out}
  // The nearest cars are drawn in full and the rest in lighter grades. The far
  // ones are kept in four quarters, so that those behind the player drop out.
  function park(px,py){
   const groups=[],near=mobile?9:20,middle=mobile?30:62,sets=new Map()
   for(const {q,list} of parked){
    const f=new Float32Array(q.buffer,q.byteOffset,q.length)
    for(const i of list){
     const x=f[i]-px,y=f[i+1]-py,d=Math.hypot(x,y),grade=d<near?0:d<middle?1:2
     const area=grade<2?-1:(x>0?1:0)+(y>0?2:0),key=(area+1)*64+(q[i+8]>>>16&15)*3+grade
     let set=sets.get(key);if(!set)sets.set(key,set=[]);set.push([q,i,f])
    }
   }
   const total=[...sets.values()].reduce((n,l)=>n+l.length,0),out=new Int32Array(total*stride),quarters=new Map();let n=0
   for(const [key,set] of [...sets].sort((a,b)=>a[0]-b[0])){
    const area=key>>6,start=n
    let g=quarters.get(area);if(!g){quarters.set(area,g={ranges:[],box:[1e9,-1e9,1e9,-1e9]});groups.push(g)}
    for(const [q,i,f] of set){out.set(q.subarray(i,i+stride),n*stride);n++;const b=g.box;b[0]=Math.min(b[0],f[i]);b[1]=Math.max(b[1],f[i]);b[2]=Math.min(b[2],f[i+1]);b[3]=Math.max(b[3],f[i+1])}
    g.ranges.push([18+(key&63),start,n-start])
   }
   for(const g of groups){const b=g.box;g.bounds=[(b[0]+b[1])/2,(b[2]+b[3])/2,grade+1,Math.hypot(b[1]-b[0],b[3]-b[2])/2+4]}
   gl.bindBuffer(gl.ARRAY_BUFFER,cars.buffer);gl.bufferData(gl.ARRAY_BUFFER,out,gl.DYNAMIC_DRAW)
   cars.groups=groups;stats.cars=total
  }
  // Cars on the move are written again every frame. Their places come from
  // routines.js; heading 0 faces north and turns against the clock.
  let lane=new Int32Array(64*stride),laneReal=new Float32Array(lane.buffer),moving=false,beat_=0
  function drive(px,py){
   const list=[...globalThis.routines?.driving||[],...typeof buggy==='undefined'?[]:buggy.cars?.()||[]];traffic.groups=[];moving=false
   if(!list.length)return
   garage()
   if(lane.length<list.length*stride){lane=new Int32Array(list.length*2*stride);laneReal=new Float32Array(lane.buffer)}
   const near=mobile?9:20,middle=mobile?30:62,sets=new Map()
   for(const c of list){
    const d=Math.hypot(c.x-px,c.y-py),key=c.style*3+(d<near?0:d<middle?1:2)
    moving||=d<45&&c.v>.02
    if(!sets.has(key))sets.set(key,[]);sets.get(key).push(c)
   }
   let n=0
   for(const [key,set] of sets){
    const start=n
    for(const c of set){
     const o=n++*stride,h=-c.yaw,long=Math.abs(Math.cos(h))>.7
     laneReal[o]=c.x;laneReal[o+1]=c.y;laneReal[o+2]=c.z+c.high/2;laneReal[o+3]=long?c.wide:c.half;laneReal[o+4]=long?c.half:c.wide;laneReal[o+5]=c.high/2
     lane[o+6]=c.colour;lane[o+7]=c.trim;lane[o+8]=9|11<<8|(c.style|c.bent<<4)<<16|(c.own?16<<24:0)
     laneReal[o+9]=h;laneReal[o+10]=+c.runs;laneReal[o+11]=+c.brakes;laneReal[o+12]=c.own?motorcar.pack(c.pitch,c.roll):0
    }
    // Drawn one by one in view, because they are spread along the streets.
    for(const [i,c] of set.entries())traffic.groups.push({bounds:[c.x,c.y,c.z+.8,3.2],ranges:[[18+key,start+i,1]]})
   }
   gl.bindBuffer(gl.ARRAY_BUFFER,traffic.buffer);gl.bufferData(gl.ARRAY_BUFFER,lane,gl.DYNAMIC_DRAW,0,n*stride)
  }
  const scratch={words:new Int32Array(0)}
  // Bucket instances by solid. Hidden boxes only exist for contact.
  function fill(b,lists,groupsOf=null){
   let total=0;for(const l of lists)total+=l.length
   if(scratch.words.length<total)scratch.words=new Int32Array(Math.ceil(total*1.3))
   const out=scratch.words,groups=[];let n=0
   for(const members of groupsOf||[lists]){
    const group={ranges:[],bounds:members.bounds},plain=members.plain?9:0
    for(let shape=0;shape<9;shape++){
     const start=n
     for(const l of members)for(let i=0;i<l.length;i+=stride){
      const code=l[i+8]
      if((code&255)!==shape||(code>>>26&1))continue
      for(let j=0;j<stride;j++)out[n*stride+j]=l[i+j]
      n++
     }
     if(n>start)group.ranges.push([shape+plain,start,n-start])
    }
    // A car on its own, such as one that is being pushed over.
    if(members.cars)for(const l of members)for(const i of autos(l)){for(let j=0;j<stride;j++)out[n*stride+j]=l[i+j];group.ranges.push([18+(l[i+8]>>>16&15)*3+1,n++,1])}
    groups.push(group)
   }
   gl.bindBuffer(gl.ARRAY_BUFFER,b.buffer);gl.bufferData(gl.ARRAY_BUFFER,out,gl.DYNAMIC_DRAW,0,n*stride)
   b.groups=groups;return n
  }
  // Small fittings only show from the next block.
  function sift(q,blocks){
   if(blocks<.5)return q
   const f=new Float32Array(q.buffer),least=blocks<.8?.12:blocks<1.8?.3:.6,out=[]
   for(let i=0;i<q.length;i+=stride)if(Math.max(f[i+3],f[i+4],f[i+5])>least&&(f[i+3]>.1||f[i+4]>.1))out.push(i)
   const r=new Int32Array(out.length*stride)
   out.forEach((o,i)=>r.set(q.subarray(o,o+stride),i*stride))
   return r
  }
  const view=p=>{const w=words(),n=w[p/4],start=w[p/4+1]/4;return n?w.slice(start,start+n*stride):new Int32Array(0)}
  // Silhouettes for the sun. Interiors and far-off kerbs stay out.
  const caster=gl.createProgram()
  compile(gl.VERTEX_SHADER,`
   layout(location=0) in vec3 pos;layout(location=2) in vec3 center;layout(location=3) in vec3 size;layout(location=6) in uvec4 kind;layout(location=7) in vec4 data;
   ${motorcar.turning}
   uniform vec3 origin;uniform vec2 slope,zoom;uniform float eastRatio;
   void main(){
    vec3 p=pos;
    if(kind.x==7u||kind.x==8u)p.xy*=mix(1.,kind.z==9u?.02:.76,p.z*.5+.5);
    p*=size;
    if(kind.x==9u)p=motorTurn(motorLean(vec3(p.xy/size.xy*(abs(cos(data.x))>.7?size.yx:size.xy),p.z),motorTilt(data.w)),data.x);
    vec3 d=center+p-origin;d.x*=eastRatio;
    gl_Position=vec4((d.xy-slope*d.z)*zoom.x,clamp(d.z*zoom.y,-1.,1.),1.);
   }`,caster)
  compile(gl.FRAGMENT_SHADER,'void main(){}',caster)
  gl.linkProgram(caster)
  if(!gl.getProgramParameter(caster,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(caster))
  const from=Object.fromEntries(['origin','slope','zoom','eastRatio'].map(k=>[k,gl.getUniformLocation(caster,k)]))
  let stamp=0
  function cast(level,v,east){
   gl.useProgram(caster)
   gl.uniform3f(from.origin,v.x,v.y,v.z);gl.uniform2f(from.slope,...v.slope);gl.uniform2f(from.zoom,2/v.wide,1/v.tall);gl.uniform1f(from.eastRatio,east)
   for(const q of level<2?[street,cars,traffic,far,rubble]:[far]){
    if(!q.groups.length)continue
    gl.bindVertexArray(q.array);gl.bindBuffer(gl.ARRAY_BUFFER,q.buffer)
    for(const g of q.groups){
     // A tall building reaches the map from as far as its shadow falls.
     if(g.bounds){const reach=v.wide*.71+g.bounds[3]*(1+Math.hypot(...v.slope));if(Math.abs(g.bounds[0]-v.x)>reach||Math.abs(g.bounds[1]-v.y)>reach)continue}
     for(const [shape,start,n] of g.ranges){point(start);gl.drawArraysInstanced(gl.TRIANGLES,ranges[shape][0],ranges[shape][1],n)}
    }
   }
   for(const q of hauls.values()){
    const [dx,dy,dz]=q.shift,reach=v.wide*.71+q.bounds[3]*(1+Math.hypot(...v.slope))
    if(Math.abs(q.bounds[0]+dx-v.x)>reach||Math.abs(q.bounds[1]+dy-v.y)>reach)continue
    gl.uniform3f(from.origin,v.x-dx,v.y-dy,v.z-dz);paint(q.mesh)
   }
  }
  let letters,version=-1,impact=-1,streetKey='',roomKey='',active=[]
  let rubbleKey=''
  const chunk=[3,4]
  function parts(lot){
   const w=words(),f=reals(),start=m.metroShells()/4,n=m.metroShellCount(),out=[];let own=false
   for(let i=0;i<n;i++){
    const o=start+i*stride
    if((w[o+8]>>>8&255)===1){if(own)break;own=Math.round(f[o+9])===lot}
    if(own)out.push(w.slice(o,o+stride))
   }
   return out
  }
  function shells(){
   const w=words(),f=reals(),start=m.metroShells()/4,n=m.metroShellCount(),chunks=new Map()
   ruins=[]
   if(craters!==m.impactCount()){craters=m.impactCount();heaps.clear()}
   for(let i=0;i<n;i++){
    const o=start+i*stride,x=f[o],y=f[o+1]
    // A facade carries its address. Its roof pieces follow it.
    if((w[o+8]>>>8&255)===1)chunks.lost=m.metroGone(Math.round(f[o+9]))
    if(chunks.lost){if((w[o+8]>>>8&255)===1&&!loads.some(q=>q.lot===Math.round(f[o+9])))ruins.push(describe(Math.round(f[o+9])));continue}
    const key=Math.floor((x-west)/pitch[0]/chunk[0])+16*Math.floor((y-south)/pitch[1]/chunk[1])
    let c=chunks.get(key);if(!c)chunks.set(key,c={list:[],x0:1e9,x1:-1e9,y0:1e9,y1:-1e9,top:0})
    c.list.push(w.subarray(o,o+stride))
    c.x0=Math.min(c.x0,x-f[o+3]);c.x1=Math.max(c.x1,x+f[o+3]);c.y0=Math.min(c.y0,y-f[o+4]);c.y1=Math.max(c.y1,y+f[o+4]);c.top=Math.max(c.top,f[o+2]+f[o+5])
   }
   const groups=[]
   for(const c of chunks.values()){const g=c.list;g.bounds=[(c.x0+c.x1)/2,(c.y0+c.y1)/2,(grade+c.top)/2,Math.hypot(c.x1-c.x0,c.y1-c.y0,c.top-grade)/2,c.top+4];groups.push(g)}
   fill(far,groups.flat(),groups)
   if(!ruins.length)heaps.clear()
  }
  const roomLists=new Map()
  function survey(x,y,z){
   const px=player[0]||x,py=player[1]||y,pz=player[2]||z
   const i=Math.floor((px-west)/pitch[0]),j=Math.floor((py-south)/pitch[1])
   let dirty=false
   if(version!==serial||impact!==m.impactVersion()){if(version!==serial)heaps.clear();version=serial;impact=m.impactVersion();shells();streetKey=roomKey='';dirty=true;stamp++}
   const low=z-grade<420&&inside(px,py,260)
   const key=low?i+','+j+','+planting+','+m.metroBroken():''
   if(key!==streetKey){
    streetKey=key;const lists=[],reach=mobile?1:2;parked=[];carKey=''
    if(low)for(let b=j-reach-1;b<=j+reach+1;b++)for(let a=i-reach;a<=i+reach;a++){
     let q=view(m.metroStreet(a,b));const list=autos(q);if(list.length)parked.push({q,list})
     const far=globalThis.stand?new Int32Array(0):view(m.metroCrowns(a,b)),x=west+(a+.5)*pitch[0],y=south+(b+.5)*pitch[1]
     if(far.length){const all=new Int32Array(q.length+far.length);all.set(q);all.set(far,q.length);q=all}
     if(q.length)lists.push(Object.assign([sift(q,Math.hypot(a-i,(b-j)*.6))],{bounds:[x,y,grade+5,82],plain:a!==i||Math.abs(b-j)>1}))
    }
    stats.near=fill(street,lists.flat(),lists);dirty=true;stamp++
   }
   const spot=Math.floor(px/5)+','+Math.floor(py/5)
   if(spot!==carKey){carKey=spot;if(parked.length||cars.groups.length){garage();park(px,py);dirty=true}}
   const beat=stamp+':'+Math.floor(px/60)+','+Math.floor(py/60)
   if(beat!==rubbleKey){rubbleKey=beat;if(ruins.length||rubble.groups.length){layRubble(px,py);dirty=true}}
   const chosen=[]
   if(low&&inside(px,py,30)){
    const w=m.metroLots()/4,f=reals(),l=words(),size=m.metroLotSize()/4
    for(let b=j-1;b<=j+1;b++)for(let a=i-1;a<=i+1;a++){
     if(a<0||b<0||a>=columns||b>=rows)continue
     const c=a+b*columns
     for(let k=m.metroFirst(c);k<m.metroFirst(c+1);k++){
      const o=w+k*size,turn=l[o+11]&255,hw=(turn&1?f[o+3]:f[o+2])/2,hd=(turn&1?f[o+2]:f[o+3])/2
      const d=Math.hypot(Math.max(0,Math.abs(px-f[o])-hw),Math.max(0,Math.abs(py-f[o+1])-hd))
      if(d<(mobile?14:22)&&!m.metroGone(k))chosen.push([d,k])
     }
    }
    chosen.sort((a,b)=>a[0]-b[0]);chosen.length=Math.min(chosen.length,mobile?3:6)
   }
   const plans=[]
   for(const [d,k] of chosen){
    const level=m.metroLevel(k,pz+.4),top=words()[m.metroLots()/4+k*m.metroLotSize()/4+11]>>>16&255
    const lo=Math.max(0,level-1),hi=Math.min(top,level+(d<9?1:0))
    plans.push([k,lo,hi,top])
   }
   const next=plans.map(p=>p.join(':')).join()
   if(next!==roomKey){
    roomKey=next;active=[];const lists=[],seen=new Set()
    for(const [k,lo,hi,top] of plans){
     active.push(k,m.metroLevelHeight(k,lo)-(lo?.02:.5),hi>=top?1e6:m.metroLevelHeight(k,hi+1)-.02,0)
     for(let l=lo;l<=hi;l++){const id=k+':'+l;seen.add(id);let q=roomLists.get(id);if(!q)roomLists.set(id,q=view(m.metroPlan(k,l)));lists.push(q)}
    }
    for(const id of roomLists.keys())if(!seen.has(id))roomLists.delete(id)
    stats.rooms=fill(rooms,lists);dirty=true
   }
   drive(px,py)
   return dirty
  }
  const block=gl.createTexture();let painted=''
  // The terrain shader reads the zoning map from its own texture unit.
  function map(){
   gl.activeTexture(gl.TEXTURE12);gl.bindTexture(gl.TEXTURE_2D,block)
   // Other worlds have no city, so there is no plan to upload.
   if(!m)return
   const key=serial+':'+m.impactVersion()+':'+m.metroBroken()
   if(painted===key)return
   painted=key
   const texels=new Uint8Array(columns*rows*8)
   const out=m.metroLampsOut(),plan=m.metroBlocks()
   texels.set(new Uint8Array(m.memory.buffer,plan,columns*rows*4))
   new Uint16Array(m.memory.buffer,out,columns*rows).forEach((bits,k)=>{const at=(columns*rows+k)*4;texels[at]=bits&255;texels[at+1]=bits>>8})
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,columns,rows*2,0,gl.RGBA,gl.UNSIGNED_BYTE,texels)
   for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST)
   for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE)
  }
  const cabin=new Int32Array(stride*7),cabReal=new Float32Array(cabin.buffer)
  function liftCab(){
   // A closed box around the rider hides the floors sliding past.
   const [x,y]=ride.at,z=ride.q.feet,w=1.02,h=1.18
   const parts=[[x-w,y,z+h,.03,w,h],[x+w,y,z+h,.03,w,h],[x,y-w,z+h,w,.03,h],[x,y+w,z+h,w,.03,h],[x,y,z-.02,w,w,.04],[x,y,z+2*h,w,w,.03],[x,y,z+2*h-.05,.5,.5,.012]]
   parts.forEach((p,i)=>{cabReal.set(p,i*stride);cabin[i*stride+6]=cabin[i*stride+7]=i===4?0x4b4f52:i===6?0xfff3d8:0xaab3b8;cabin[i*stride+8]=(i===6?10:i===4?6:21)<<8|2<<24})
   fill(cab,[cabin])
  }
  // Every load has its walls, porch and rooms in one buffer, at the address
  // they were built at. The view moves instead of them, so a storey, a window
  // and a door find their places by the same sums as at home.
  const hauls=new Map(),spare=[]
  let kept=''
  function haul(px,py,pz){
   carried()
   let dirty=false
   for(const [id,q] of hauls)if(!loads.some(o=>o.id===id)){hauls.delete(id);spare.push(q.mesh);dirty=true}
   for(const o of loads){
    let q=hauls.get(o.id);if(!q)hauls.set(o.id,q={mesh:spare.pop()||batch(),key:'',active:[]})
    const [dx,dy,dz]=o.shift,plans=[]
    q.shift=o.shift;q.flying=o.flying
    if(o.lot>=0&&!o.lost&&!o.flying){
     const b=describe(o.lot),d=Math.hypot(Math.max(0,Math.abs(px-dx-b.x)-b.w/2),Math.max(0,Math.abs(py-dy-b.y)-b.d/2))
     if(d<(mobile?14:22)&&pz-dz<grade+b.height+30){
      const level=m.metroLevel(o.lot,pz-dz+.4),lo=Math.max(0,level-1),hi=Math.min(b.levels,level+(d<9?1:0))
      plans.push(lo,hi,b.levels)
     }
    }
    const key=[serial,o.lot,o.count,o.lost,...plans].join()
    if(key===q.key)continue
    q.key=key;q.active=[];dirty=true
    const own=o.count?words().slice(o.items/4,o.items/4+o.count*stride):new Int32Array(0),lists=[]
    if(!o.lost){lists.push(own);if(autos(own).length){lists.cars=true;garage()}}
    if(o.lot>=0&&o.lost)lists.push(view(m.metroPlan(o.lot,ruin)))
    else if(o.lot>=0){
     lists.push(...parts(o.lot))
     if(plans.length){
      const [lo,hi,top]=plans
      q.active=[o.lot,m.metroLevelHeight(o.lot,lo)-(lo?.02:.5),hi>=top?1e6:m.metroLevelHeight(o.lot,hi+1)-.02,0]
      for(let l=lo;l<=hi;l++)lists.push(view(m.metroPlan(o.lot,l)))
     }
    }
    fill(q.mesh,lists)
    const [x0,y0,x1,y1,high]=o.box
    q.bounds=[(x0+x1)/2,(y0+y1)/2,(grade+high)/2,Math.hypot(x1-x0,y1-y0,high+30-grade)/2+2]
   }
   // Its shadow follows it.
   const now=loads.map(o=>o.id+':'+o.shift.map(n=>n.toFixed(1))+o.lost).join()
   if(now!==kept){kept=now;stamp++;dirty=true}
   return dirty
  }
  function drawHauls(u,seen){
   for(const q of hauls.values()){
    const [dx,dy,dz]=q.shift,[cx,cy,cz,r]=q.bounds
    if(!q.mesh.groups.length||!seen(cx+dx,cy+dy,cz+dz,r))continue
    gl.uniform3f(at.camera,u.camera[0]-dx,u.camera[1]-dy,u.camera[2]-dz);gl.uniform3f(at.player,player[0]-dx,player[1]-dy,player[2]-dz)
    gl.uniform1i(at.activeCount,q.active.length/4);if(q.active.length)gl.uniform4fv(at['active_[0]'],q.active)
    paint(q.mesh)
   }
   gl.uniform3fv(at.camera,u.camera);gl.uniform3fv(at.player,player)
   gl.uniform1i(at.activeCount,active.length/4);if(active.length)gl.uniform4fv(at['active_[0]'],active)
  }
  const paint=q=>{
   gl.bindVertexArray(q.array);gl.bindBuffer(gl.ARRAY_BUFFER,q.buffer)
   for(const g of q.groups)for(const [shape,start,n] of g.ranges){point(start);gl.drawArraysInstanced(gl.TRIANGLES,ranges[shape][0],ranges[shape][1],n);stats.draws++}
  }
  function prepare(x,y,z,s){
   if(!m)return false
   player=stance(s,x,y,z)
   const hauled=haul(...player)
   // Away from the city only the cars that were driven out of it are left.
   if(!inside(x,y,9000)){drive(player[0],player[1]);return hauled}
   const changed=survey(x,y,z)
   return changed||hauled||!!ride||falls.length>0||tips.length>0
  }
  function draw(u){
   if(!m)return
   const town=inside(u.camera[0],u.camera[1],14000)
   if(!town&&!traffic.groups.length&&!hauls.size)return
   gl.useProgram(program)
   if(!letters){
    letters=gl.createTexture();gl.activeTexture(gl.TEXTURE14);gl.bindTexture(gl.TEXTURE_2D,letters)
    gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,gl.RED,gl.UNSIGNED_BYTE,lettering());gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
   }
   gl.activeTexture(gl.TEXTURE14);gl.bindTexture(gl.TEXTURE_2D,letters)
   gl.uniform1i(at.letters,14);gl.uniform1i(at.grass,0)
   gl.uniform1i(at.sunMaps,u.shadows.sunUnit);gl.uniform1i(at.lampMaps,u.shadows.lampUnit)
   gl.uniform4fv(at['sunFrame[0]'],u.shadows.cameraRows);gl.uniform2fv(at['sunTilt[0]'],u.shadows.slopes);gl.uniform1f(at.sunStrength,u.strength)
   gl.uniformMatrix3fv(at.axes,false,u.axes);gl.uniform2fv(at.focal,u.focal);gl.uniform3fv(at.camera,u.camera);gl.uniform3fv(at.player,player)
   gl.uniform1f(at.eastRatio,u.east);gl.uniform1f(at.shut,+!!ride);gl.uniform3fv(at.sun,u.sun);gl.uniform3fv(at.ambient,u.ambient);gl.uniform3fv(at.haze,u.haze)
   gl.uniform4fv(at.air,u.air);gl.uniform2fv(at.handoff,u.handoff)
   gl.uniform4fv(at.old,wear().subarray(0,4));gl.uniform1f(at.night,u.night);gl.uniform1f(at.grade,grade);gl.uniform1f(at.clockTurn,u.clock)
   gl.uniform4f(at.fall,0,0,0,grade)
   gl.uniform2f(at.lights_,globalThis.routines?.lamp(true)??0,globalThis.routines?.lamp(false)??2)
   gl.uniform1i(at.activeCount,active.length/4);if(active.length)gl.uniform4fv(at['active_[0]'],active)
   gl.uniform1i(at.fireCount,u.fires);if(u.fires)gl.uniform4fv(at['hearth[0]'],u.lights,0,16)
   stats.draws=stats.hidden=0
   if(ride)liftCab();else cab.groups=[]
   const [ax,ay,az]=u.camera,b=u.axes,tx=1/u.focal[0],ty=1/u.focal[1]
   const seen=(cx,cy,cz,r,top=cz+r)=>{
    const dx=(cx-ax)*u.east,dy=cy-ay,dz=cz-az
    const X=b[0]*dx+b[1]*dy+b[2]*dz,Y=b[3]*dx+b[4]*dy+b[5]*dz,Z=b[6]*dx+b[7]*dy+b[8]*dz
    if(Z<-r||Math.abs(X)>Z*tx+r*Math.hypot(1,tx)||Math.abs(Y)>Z*ty+r*Math.hypot(1,ty))return false
    // Whole blocks behind a ridge, or outside the cave around the player.
    if(m.hidden(cx,cy,top,r)){stats.hidden++;return false}
    return true
   }
   for(const q of town?[cab,rooms,street,cars,traffic,rubble,far]:[traffic]){
    if(!q.groups.length)continue
    gl.bindVertexArray(q.array);gl.bindBuffer(gl.ARRAY_BUFFER,q.buffer)
    for(const g of q.groups){
     if(g.bounds&&!seen(...g.bounds))continue
     for(const [shape,start,n] of g.ranges){
      point(start)
      gl.drawArraysInstanced(gl.TRIANGLES,ranges[shape][0],ranges[shape][1],n);stats.draws++
     }
    }
   }
   if(hauls.size)drawHauls(u,seen)
   if(town&&falls.length)drawFalls(u)
   if(town&&tips.length)drawTips()
   drawn=performance.now()
  }
  // Buildings on their way down. The heap already lies inside the walls.
  function drawFalls(u){
   for(const q of falls){
    if(!q.list)q.list=parts(q.lot)
    if(q.sink<=0||q.sink>=q.height)continue
    fill(drop,q.list)
    // Where it stood last, which is not its own lot if it was carried off.
    const d=shiftOf(q.lot)
    gl.uniform3fv(at.camera,u.camera.map((v,i)=>v-d[i]))
    gl.uniform4f(at.fall,q.lean[0],q.lean[1],q.sink,grade)
    paint(drop)
   }
   gl.uniform3fv(at.camera,u.camera)
  }
  function drawTips(){
   for(const q of tips){
    if(!q.list){q.list=[view(m.metroWhole(q.x,q.y))];q.list.cars=true;garage()}
    if(!q.list[0].length)continue
    fill(drop,q.list)
    // The foot nearest to where it falls. Only the solid pieces stand on it.
    if(!q.hinge){
     const w=q.list[0],f=new Float32Array(w.buffer);let foot=0
     for(let i=0;i<w.length;i+=stride)if(w[i+8]>>>24&1)foot=Math.max(foot,(f[i]-q.cx)*q.dx+(f[i+1]-q.cy)*q.dy+(q.dx?f[i+3]:f[i+4]))
     q.hinge=[q.cx+q.dx*foot,q.cy+q.dy*foot,q.dx,q.dy]
    }
    gl.uniform4fv(at.hinge,q.hinge);gl.uniform1f(at.swing,Math.max(.0001,q.angle));gl.uniform4f(at.fall,0,0,0,grade)
    gl.bindVertexArray(drop.array);gl.bindBuffer(gl.ARRAY_BUFFER,drop.buffer)
    for(const [shape,start,n] of drop.groups[0].ranges){point(start);gl.drawArraysInstanced(gl.TRIANGLES,ranges[shape][0],ranges[shape][1],n)}
   }
   gl.uniform1f(at.swing,0)
  }
  return {prepare,draw,map,cast,near:(x,y)=>!!m&&(inside(x,y,14000)||traffic.groups.length>0||hauls.size>0),get stamp(){return stamp},get moving(){return moving&&!mobile&&!(++beat_&1)}}
 }
 function describe(lot){
  const o=m.metroLots()/4+lot*m.metroLotSize()/4,f=reals(),i=words()[o+11],turn=i&1,levels=i>>>16&255
  return {lot,x:f[o],y:f[o+1],w:f[o+(turn?3:2)],d:f[o+(turn?2:3)],levels,kind:i>>>8&255,height:.16+(levels?f[o+5]+(levels-1)*f[o+4]:0),z:grade}
 }
 // The trees of the nine blocks around the player are ordinary trees, open to
 // every tool. The ones beyond are drawn with the streets.
 let planting=0
 // What the date has done to walls and streets. The engine works it out.
 const unworn=new Float32Array(8)
 const wear=()=>m?.metroAge?new Float32Array(m.memory.buffer,m.metroAge(),8):unworn
 const stance=(q,x,y,z)=>q?.walk&&!q.godSurvey?[x+(q.bodyX||0),y+(q.bodyY||0),Number.isFinite(q.feet)?q.feet:z]:[x,y,z]
 function tend(q,x,y){
  if(!m?.metroPlant)return
  const [u,v,z]=stance(q,x,y,grade+Math.max(0,q.h||0))
  if(m.metroPlant(u,v,+((q.body||0)===(globalThis.groundId||0)&&z-grade<420&&inside(u,v,260))))planting++
 }
 // Street things of one block: address, kind, state and bounds.
 const kept=new Map();let keptKey=''
 function things(i,j){
  const key=serial+':'+m.impactVersion()+':'+m.metroBroken()
  if(key!==keptKey||kept.size>40){kept.clear();keptKey=key}
  const id=i+','+j,old=kept.get(id)
  if(old)return old
  const list=read(i,j);kept.set(id,list)
  return list
 }
 function read(i,j){
  const p=m.metroThings(i,j)/4,w=words(),f=reals(),n=w[p],o=w[p+1]/4
  return Array.from({length:n},(_,k)=>{const q=o+k*10;return {x:w[q],y:w[q+1],what:w[q+2],state:w[q+3],cx:f[q+4],cy:f[q+5],hx:f[q+6],hy:f[q+7],low:f[q+8],high:f[q+9]}})
 }
 // Buildings lost since the last look. Undo and replay only refresh the set.
 function losses(){
  const now=new Set(),fresh=[]
  for(let k=0,n=m?m.metroTotal():0;k<n;k++)if(m.metroLost(k)){now.add(k);if(!known.has(k))fresh.push(k)}
  known=now
  if(fresh.length)carried()
  return fresh.map(k=>{const b=describe(k),[x,y,z]=shiftOf(k);return {...b,x:b.x+x,y:b.y+y,z:b.z+z}})
 }
 return {describe,losses,wear,tend,things,get tips(){return tips},get loads(){return carried()},get live(){return performance.now()-drawn<400},get falls(){return falls},open,place,occupied,name,trading,stalls,action,use,step,travel,inside,where,title,attach,shopAt:(lot,side)=>{const k=m?.metroShop?.(lot,side)??-1;return k<0?'':shopNames[k]},ground,span,pitch,columns,rows,shopNames,
  get centre(){return centre},get grade(){return grade},get west(){return west},get south(){return south},get square(){return square},get riding(){return ride},get stats(){return stats},get mesh(){return m}}
})()
