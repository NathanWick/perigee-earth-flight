// A lot's address seeds its own plan. Changing a room recipe can't reshuffle
// another block, and the same lots fit on both legacy world sites.
function buildJuniper(m,town,seed=4137){
 const buildings=[],parks=[],stalls=[],blocks=new Map(),signs=[-1,1]
 const ink=0x233344,midnight=0x172538,stone=0xf4e0bf,white=0xfff6df,brass=0xf5b84b
 const wood=0x895031,oak=0xcb8650,copper=0x1b7273,vermilion=0xcc4b39
 const trim=4,skyline=5,wall=6,proxy=7,moving=8,inside=9,detail=10
 const rise=3.8,deck=.16,spacing=38,front=-3.55,bayWidth=4.85,bayLength=7.6
 const palettes=[
  [0xbf6142,0xffdc9f,0x196666],[0xeed9b6,0x8b563f,0xa93629],
  [0x6e9495,0xffefca,0x235476],[0xcd9256,0x803b32,0x15625c],
  [0x3d566a,0xe7bd82,0x126778],[0x9c4437,0xf7d7aa,0x294260],
  [0xd99779,0x834a37,0x54406a],[0x448278,0xeee4c1,0xba4535]
 ]
 const types=['Arcade','Hotel','Studios','Exchange','House','Terrace']
 const names=['Aster','Poppy','Iris','Elm','Jade','Olive','Fig','Cedar','Coral','Sycamore','Opal','Aloe','Almond','Sage','Pine','Topaz']
 const uses=['Gallery','Bookshop','Café','Workshop','Office','Suite','Lounge','Reading room']
 const scripts=[[0,1,0,6],[2,6,5,5],[3,0,4,3],[1,3,4,4],[2,1,5,7],[0,2,7,6]]
 function random(n){
  let s=seed^Math.imul(n+67,0x9e3779b1)
  return limit=>{
   s=Math.imul(s^s>>>16,0x7feb352d)
   s=Math.imul(s^s>>>15,0x846ca68b)
   return ((s^s>>>16)>>>0)%limit
  }
 }
 // Local x runs along the shopfront. Local y starts at its front door.
 function frame(x,y,turn){
  const c=[1,0,-1,0][turn],s=[0,1,0,-1][turn]
  const to=(a,b)=>[town.x+x+a*c-b*s,town.y+y+a*s+b*c]
  const from=(X,Y)=>[(X-town.x-x)*c+(Y-town.y-y)*s,(Y-town.y-y)*c-(X-town.x-x)*s]
  const part=(u,v,z,a,b,h,w,d,color,style,side=[c,s,0])=>{
   const id=m.groundsMember(1,...to(u,v),town.z+z,...to(a,b),town.z+h,w,d,...side,color,style)
   if(!id)throw Error('Invalid city section at '+[x,y,u,v,z])
   return id
  }
  const box=(u,v,z,w,d,h,color,style=wall)=>part(u,v,z-h/2,u,v,z+h/2,w/2,d/2,color,style)
  const pole=(u,v,z,h,w,color,style=1)=>part(u,v,z,u,v,z+h,w,0,color,style)
  const beam=([u,v,z],[a,b,h],w,color,style=1)=>part(u,v,z,a,b,h,w,0,color,style)
  // One rectangular roof panel between two ridges parallel to local y.
  const slope=(u,z,a,h,v,d,t,color)=>part(u,v,z,a,v,h,d/2,t/2,color,skyline,[-s,c,0])
  return {to,from,box,pole,beam,slope,yaw:-turn*Math.PI/2}
 }
 const ground=(box,x,y,w,d,color,z=.027)=>box(x,y,z,w,d,.024,color,trim)
 function lamp({box,pole},x,y){
  pole(x,y,0,3.82,.084,ink)
  box(x,y,.28,.42,.42,.56,ink,1)
  box(x,y,3.89,.43,.43,.81,0xffd780,1)
  box(x,y,4.34,.71,.71,.14,ink,1)
  box(x,y,4.48,.33,.33,.18,brass,1)
 }
 function tree({box,to},x,y,k=1){
  const [u,v]=to(x,y)
  const species=k>1.2?12:x<0?15:11
  if(!m.groundsTree(u,v,7.3*k,species))throw Error('Invalid street planting')
  ground(box,x,y,2.1,2.1,0x657a48)
 }
 function bench({box},x,y,k=1){
  for(const s of signs)box(x+s*k,y,.22,.17,.64,.44,ink,1)
  box(x,y,.48,2.66*k,.68,.13,oak,1)
  box(x,y+.31,.84,2.66*k,.12,.6,wood,1)
 }
 function park(f){
  const {box}=f
  for(const a of signs)for(const b of signs){
   ground(box,a*7,b*7,10.8,10.8,0x82a958)
   tree(f,a*8.2,b*8.2,1.53+.16*b)
   bench(f,a*5,b*3.2)
  }
  for(const s of signs)lamp(f,s*11,-s*11)
  // A little open bandstand with cantilevered eaves.
  for(const a of signs)for(const b of signs)box(a*3.4,b*3.4,1.8,.38,.38,3.6,wood,1)
  box(0,0,3.58,8.5,8.5,.26,copper,1)
  for(const s of signs)f.slope(0,5.66,s*4.6,3.63,0,9,.23,copper)
 }
 function roads(){
  for(let i=-4;i<=4;i++)for(let j=-4;j<4;j++){
   if(!i&&(j===-1||!j))continue // pedestrian square
   for(let t=0;t<2;t++){
    const u=i*spacing,v=(j+.5)*spacing
    const {box}=frame(t?v:u,t?u:v,t)
    for(const d of [-8,0,8])ground(box,0,d,.17,4,brass)
    for(const s of signs){
     ground(box,s*5.17,0,.12,26,white)
     // Zebra crossings stay inside the approach, clear of the junction.
     if(Math.abs(i)<=2&&Math.abs(j+.5)<=2)for(let k=-3;k<=3;k++)ground(box,k*1.28,s*11.92,.61,2,white)
    }
   }
  }
 }
 function forecourt(b){
  const {box,to}=b
  const v=-9.94-front
  const y=v+bayLength/2
  // Paint lies flush with the grade. A 2.26 m track, a 5.61 m body and
  // the driver's 2.15 m exit offset all fit between the white lines.
  for(const s of signs){
   const x=4.92*s
   b.parking.push({center:to(x,v),approach:to(x,-19-front),width:bayWidth,length:bayLength,yaw:b.yaw})
   ground(box,x,v,bayWidth,bayLength,0x53606a)
   for(const a of signs)ground(box,x+a*bayWidth/2,v,.13,bayLength,white,.052)
   ground(box,x,y,bayWidth,.14,white,.052)
   ground(box,x,y-.61,2.38,.23,brass,.052)
   tree(b,11*s,-5.22-front,1+s*.11)
   lamp(b,11*s,-11.72-front)
  }
  // Blue parking blade and white P.
  const x=-8.67
  b.pole(x,v,0,2.78,.07,ink)
  box(x,v,2.47,1,.12,1.18,0x135493,1)
  for(const [u,h,w,d] of [[-.2,0,.12,.8],[.02,.34,.5,.12],[.02,0,.5,.12],[.24,.17,.12,.4]])
   box(x+u,v-.077,2.47+h,w,.039,d,white,trim)
  ground(box,0,-4.86,3.7,9.63,0xdcc7af)
  for(let i=0;i<8;i++)ground(box,0,-.66-i*1.16,3.64,.044,0xa38f7c,.052)
 }
 function frontDoor(b){
  const {box,w,kind,accent,edge}=b
  for(const s of signs){
   box(s*1.99,-.27,1.66,.43,.75,3.32,edge)
   box(s*1.99,-.27,.34,.68,.9,.68,ink)
   box(s*2.36,-.54,2.26,.21,.25,.6,brass,trim)
   if(kind===0||kind===1||kind===4){
    const span=(w/2-2.52)/7
    for(let i=0;i<7;i++)box(s*(2.29+span*(i+.5)),-.68,2.97,span,1.48,.32,i%2?stone:accent,1)
   }
  }
  box(0,-.84,3.11,4.63,2.36,.29,accent,1)
  box(0,-1.99,3.12,4.75,.13,.36,edge,1)
  box(0,-.46,3.62,4.33,.44,.7,ink,1)
  for(let i=0;i<3;i++)box((i-1)*.58,-.7,3.61,.28,.088,.28,i===1?brass:white,trim)
 }
 function exterior(b){
  const {box,w,d,kind,wallColor,edge,accent,levels}=b
  const top=deck+levels*rise
  // Far away a single closed mass replaces the open window bays. The
  // expressive piers, cornices, roof and colours survive the transition.
  box(0,d/2,top/2,w-.11,d-.11,top,kind===2?0x497384:0x304b5d,proxy)
  for(const s of signs){
   for(const t of [0,d])box(s*(w/2-.29),t,top/2,.82,.84,top,kind===3?edge:wallColor,skyline)
   for(const a of [-1,0,1])box(s*w/2,d/2+a*d*.24,top/2,.55,kind===2?.32:.7,top,edge,1)
   for(const a of [-1,1])box(s*(w/4+a*(w-5)/7),0,top/2,kind===0?.78:.42,.66,top,edge,1)
   box(s*1.69,0,top/2,.44,.72,top,accent,1)
   box(s*w/6,d,top/2,.61,.69,top,edge,1)
  }
  for(let level=0;level<levels;level++){
   const z=deck+level*rise
   const color=kind===1&&level%2?edge:wallColor
   // Real openings above the sills let players see the street from inside.
   const lintel=kind===2?.43:.72
   const sill=1.15
   for(const s of signs){
    const width=(w-3.4)/2
    box(s*(1.7+width/2),0,z+sill/2,width,.43,sill,color)
    box(s*w/2,d/2,z+sill/2,.43,d,sill,color)
    box(s*w/2,d/2,z+rise-lintel/2,.43,d,lintel,color)
   }
   if(level)box(0,0,z+sill/2,3.4,.43,sill,accent)
   box(0,d,z+sill/2,w,.43,sill,color)
   for(const v of [0,d])box(0,v,z+rise-lintel/2,w,.43,lintel,color)
   // Continuous string courses for the distant shell.
   if(level){
    const wide=kind===2||kind===5?.86:.31
    for(const s of signs){
     box(0,d/2+s*d/2,z-.12,w+wide,wide,.24,kind===1?accent:edge,1)
     box(s*w/2,d/2,z-.12,wide,d,.24,kind===1?accent:edge,1)
    }
   }
   if(kind===1&&level){
    // Inset sunshades over the hotel gallery.
    for(const s of signs){
     box(s*w/4,-.56,z+2.89,w*.34,1.08,.19,accent,1)
     box(s*w/4,-1.06,z+2.78,w*.34,.19,.26,edge,1)
    }
   }
   if(kind===2){
    for(const s of signs){
     box(s*(w/2-.25),-.57,z+1.77,.29,1.34,3.8,accent,1)
     box(s*w/2,d/2,z+.81,.5,d-.12,.24,edge,1)
    }
   }
   if(kind===5&&level){
    // Projected flower boxes beneath each apartment window.
    for(const s of signs){
     box(s*w/4,-.67,z+.77,w*.33,1,.56,accent,1)
     box(s*w/4,-.67,z+1.14,w*.31,.9,.23,0x5a914b,1)
    }
   }
  }
  frontDoor(b)
  box(0,d/2,top-.08,w+.94,d+1,.41,edge,skyline)
  box(0,d/2,top+.24,w+1.32,d+1.33,.29,accent,skyline)
  if(b.clock)return clock(b,top)
  if(kind===0||kind===4){
   const peak=kind===0?3.4:5.1
   for(const s of signs){
    b.slope(0,top+peak,s*(w/2+.76),top+.41,d/2,d+1.65,.37,accent)
    box(s*w*.28,d*.64,top+2.3,1.13,1.5,4.4,wallColor,skyline)
    box(s*w*.28,d*.64,top+4.55,1.47,1.88,.29,edge,skyline)
   }
   for(let i=0;i<6;i++)box(0,d/2,top+.38+(i+.5)*(peak-.38)/6,w*(1-(i+.5)/6),d,(peak-.38)/6,wallColor,skyline)
  }else if(kind===3){
   for(let i=0;i<4;i++){
    const x=w*((i+.5)/4-.5)
    b.slope(x-w/8,top+.44,x+w/8,top+2.94,d/2,d+.6,.27,accent)
    box(x+w/8,d/2,top+1.61,.23,d,2.53,0x4d8596,skyline)
   }
  }else{
   const crown=kind===2?3:kind===1?2:1
   for(let j=0;j<crown;j++){
    box(0,d/2,top+1.47+j*2.12,w*(.7-j*.18),d*(.7-j*.18),2.16,j%2?wallColor:accent,skyline)
    box(0,d/2,top+2.6+j*2.12,w*(.74-j*.18),d*(.74-j*.18),.26,edge,skyline)
   }
   if(kind===2)b.pole(0,d/2,top+2*crown,8,.15,brass,skyline)
  }
 }
 function clock({box,beam,pole,d},z){
  const v=d/2
  box(0,v,z+3.73,10.7,10.7,7,copper,skyline)
  for(const s of signs)for(const t of signs)box(s*5.32,v+t*5.32,z+3.73,.66,.66,7,brass,skyline)
  for(const s of signs)for(const axis of [0,1]){
   const at=(a,b,r)=>axis?[s*r,v+a,z+3.78+b]:[a,v+s*r,z+3.78+b]
   beam(at(0,0,5.25),at(0,0,5.53),3.04,brass,0)
   beam(at(0,0,5.54),at(0,0,5.73),2.79,white,0)
   for(const [a,b] of [[-1.71,1.49],[1.15,1.1]])beam(at(0,0,5.86),at(a,b,5.86),.146,ink)
   for(let i=0;i<12;i++)box(...at(2.39*Math.cos(i*Math.PI/6),2.39*Math.sin(i*Math.PI/6),5.82),.23,.23,.24,wood,trim)
  }
  box(0,v,z+7.25,12.3,12.3,.5,stone,skyline)
  for(let i=0;i<8;i++)box(0,v,z+8+i*.89,12.7-i*1.46,12.7-i*1.46,.95,i===2?brass:copper,skyline)
  pole(0,v,z+14,5.5,.16,brass,skyline)
  box(1.77,v,z+18.2,3.6,.19,1.85,vermilion,skyline)
 }
 function furnish(b,level,s,kind,rng){
  const z=deck+level*rise,c=(b.w/2+2.21)/2
  const at=(x,y,h,w,d,t,color,style=inside)=>b.box(s*(c+x),y,z+h,w,d,t,color,style)
  const color=[0x226571,0xc66743,0xa74232,0x344e7d,0x38765b,0x9c4058][rng(6)]
  const table=(x,y,w=1.84,d=.9)=>{
   at(x,y,.79,w,d,.15,oak)
   for(const a of signs)at(x+a*(w*.5-.17),y,.37,.14,d*.82,.74,wood)
  }
  function seat(x,y,n=1){
   at(x,y,.32,.69,.62,.61,color)
   at(x,y+n*.29,.84,.69,.12,.62,wood)
  }
  function books(x,y){
   at(x,y,1.04,1.96,.52,2.08,wood)
   for(let j=0;j<3;j++){
    at(x,y-.28,.53+j*.58,1.78,.1,.43,color,detail)
    at(x+(j%2?.45:-.45),y-.35,.53+j*.58,.53,.08,.4,j%2?brass:stone,detail)
   }
  }
  // Open central aisle from the door to every display. A rug and a
  // hanging light mark each room even through a street-facing window.
  at(0,3,.022,3.82,3.91,.022,color,detail)
  at(0,3,3.27,.053,.053,.79,ink,detail)
  at(0,3,2.91,.76,.75,.23,brass,detail)
  at(0,3,2.77,.61,.61,.11,white,detail)
  if(kind===0){
   for(const a of signs){
    at(a*1.27,1.65,.43,.83,.86,.86,stone)
    at(a*1.27,1.65,1.31,.67,.63,.94,a===1?color:brass)
    at(a*1.27,1.65,1.99,.42,.48,.53,ink)
   }
   seat(1.64,4.86)
  }else if(kind===1||kind===7){
   for(const a of signs)books(a*1.37,5.72)
   table(0,1.61,2.17)
   at(.34,1.61,.93,.67,.48,.11,white)
   seat(-.87,2.46)
  }else if(kind===2){
   for(const a of signs){
    table(a*1.33,1.86,1.13,1.13)
    for(const j of signs)seat(a*1.33,1.86+j*.96,j)
    at(a*1.33,1.86,1,.23,.23,.31,white)
   }
   at(1.1,5.42,.58,2.89,1,1.16,wood)
  }else if(kind===3||kind===4){
   table(.27,1.69,3.41)
   seat(.18,2.71)
   if(kind===3){
    for(let i=0;i<3;i++)at(i-.74,1.69,.96+i*.11,.62,.56,.28+i*.22,i%2?brass:ink)
    books(1.44,5.74)
   }else{
    at(0,1.62,1.16,.13,.14,.63,ink)
    at(0,1.61,1.47,1.37,.14,.83,midnight)
    at(0,1.69,1.47,1.24,.05,.71,0x4dabb5,detail)
    at(0,2,.9,.88,.28,.05,ink,detail)
    at(1.83,5.5,.66,.93,.71,1.32,wood)
   }
  }else if(kind===5){
   at(.66,1.8,.29,2.94,2,.58,wood)
   at(.66,1.8,.65,2.92,1.94,.21,white)
   at(.26,1.8,.8,2,1.99,.12,color)
   at(1.74,1.8,.88,.51,1.31,.22,stone)
   at(1.83,5.41,1.23,.93,.94,2.46,wood)
  }else{
   at(0,1.65,.44,3.43,1,.69,color)
   at(0,1.15,.94,3.43,.28,1.2,color)
   for(const a of signs)at(a*.93,1.54,.94,.61,.48,.46,a>0?brass:white)
   table(.33,2.72,1.35,.71)
  }
  // One local colour switch per room. Both the switch and the object it
  // operates are physically present. Shop counters also open the market.
  const trade=level===0&&[1,2,3].includes(kind)
  at(0,6.04,1.98,2.4,.16,1.74,ink)
  const canvas=at(0,5.92,1.98,2.17,.1,1.51,color,moving)
  at(-.4,5.84,2.21,.45,.051,.45,brass,detail)
  at(.34,5.84,1.76,.83,.05,.39,white,detail)
  at(-.36,5.84,1.5,1.03,.05,.16,ink,detail)
  b.floors[level].push({x:s*c,y:4.37,name:uses[kind],color,canvas,trade})
 }
 // Seven illuminated segments on the back of each shaft tell passengers
 // when to get out, including those looking away from the landing gates.
 function floorSign({box},n,z){
  const digits=String(n)
  const mask=[63,6,91,79,102,109,125,7,127,111]
  box(0,9.781,z,2.32,.08,1.34,midnight,detail)
  for(let j=0;j<digits.length;j++){
   const x=.67*(j-(digits.length-1)/2)
   const bits=mask[digits[j]]
   for(let i=0;i<7;i++){
    if(!(bits&(1<<i)))continue
    const u=[0,1,1,0,-1,-1,0][i],v=[2,1,-1,-2,-1,1,0][i]
    box(x+.24*u,9.713,z+.24*v,u?.074:.52,.081,u?.48:.074,brass,detail)
   }
  }
  for(const y of [-.8,.8])box(0,9.743,z+y,2.66,.055,.09,copper,detail)
 }
 function interior(b){
  const {box,w,d,levels,accent,kind}=b
  const h=w/2
  // Two independent openings in the floor. The stairs are always open,
  // the lift well has a barrier on every floor except the docked one.
  const run=6.3,steps=15
  for(let level=0;level<levels;level++){
   const z=deck+level*rise
   const tile=level%2?0xd9ad78:0xe6c494
   function floor(x,y,u,v){box((x+u)/2,(y+v)/2,z-.105,u-x,v-y,.21,tile,inside)}
   floor(-h,0,h,7)
   for(const s of signs)floor(...(s<0?[-h,7,-1.5,10]:[1.5,7,h,10]))
   floor(-h,10,h,d-3.2)
   if(level){
    floor(-h,d-3.2,-run/2,d)
    floor(run/2,d-3.2,h,d)
   }else floor(-h,d-3.2,h,d)
   if(level<levels-1){
    for(let i=0;i<steps;i++){
     const p=(i+.5)/steps
     box((p-.5)*run,d-1.6,z+rise*p,run/steps+.002,2.96,rise/steps,i%2?0xac6745:oak,inside)
    }
   }
   // A continuous rail keeps the approach and return landings open.
   box(0,d-3.21,z+.61,run,.39,1.22,ink,inside)
   box(0,d-3.21,z+1.23,run+.17,.41,.11,brass,detail)
   for(const s of signs){
    // Partition two rooms around a lobby with generous twin doorways.
    const x=2.18*s
    const split=kind===3?2.42:1.91
    box(x,split/2,z+rise/2,.4,split,rise,stone,inside)
    box(x,(split+2.48+6.3)/2,z+rise/2,.4,6.3-split-2.48,rise,stone,inside)
    box(x,split+1.24,z+3.23,.4,2.48,1.14,b.accent,inside)
    box((h+2.18)*s/2,6.3,z+rise/2,h-2.18,.4,rise,stone,inside)
    box(1.53*s,8.5,z+rise/2,.42,3.37,rise,ink,inside)
    box(1.48*s,6.74,z+rise/2,.49,.35,rise,accent,inside)
    box(1.48*s,6.54,z+1.32,.23,.097,.54,brass,detail)
   }
   box(0,10.04,z+rise/2,3,.42,rise,ink,inside)
   floorSign(b,level+1,z+1.69)
   box(0,6.94,z+3.29,2.84,.35,1.02,accent,inside)
   // Bright up / down chevrons above the elevator.
   for(const s of signs)for(const a of signs)b.beam([s*.41,6.71,z+3.18+s*.18],[s*.41+a*.23,6.71,z+3.18-s*.09],.06,white,detail)
   const gate=box(0,6.94,z+.76,2.8,.42,1.52,brass,moving)
   if(!level)m.groundsPose(gate,town.z+z+.76,0,brass)
   b.gates.push(gate)
   box(0,3,z+.017,2.08,6,.024,accent,detail)
   const rng=random((b.id+1)*100+level)
   b.floors.push([])
   const options=scripts[kind]
   for(const s of signs){
    const index=(level?2:0)+(s>0?1:0)
    const use=level>1&&rng(4)===0?4+rng(4):options[index]
    furnish(b,level,s,use,rng)
   }
  }
  b.platform=box(0,8.5,deck-.11,3,3,.22,brass,moving)
 }
 function building(id,f,w,d,levels,kind,palette,clock=false){
  const [wallColor,edge,accent]=palettes[palette]
  const name=clock?'Clocktower':names[id%names.length]+' '+types[kind]+' '+String.fromCharCode(65+Math.floor(id/8))+(id%8+1)
  const b={...f,id,w,d,levels,kind,name,wallColor,edge,accent,clock,parking:[],floors:[],gates:[],level:0}
  buildings.push(b);blocks.set(id,b)
  if(!clock)forecourt(b)
  b.structure=m.groundsGroup?.()
  m.groundsBlock(...b.to(0,d/2),town.z+levels*rise/2)
  exterior(b);interior(b)
  m.groundsEndBlock()
  m.groundsEndGroup?.()
 }
 const destroyed=b=>b.structure&&m.groundsDestroyed(b.structure)
 function trading(x,y){
  return stalls.some(p=>Math.abs(x-p.x)<5&&Math.abs(y-p.y)<5&&!destroyed(p))
 }
 function square(){
  const f=frame(0,0,0),{box}=f
  building(64,frame(0,-2.76,0),15.6,15.52,4,0,0,true)
  for(const s of signs){
   ground(box,4.74*s,-17.52,.24,28.5,0xc18359)
   for(let i=0;i<5;i++)lamp(f,7*s,-26+i*5.22)
   for(const j of signs){
    const x=s*18,y=j*12
    tree(f,s*24,j*22,1.55)
    tree(f,s*27,j*7,1.28)
    lamp(f,s*12,j*24)
    bench(f,s*19,j*24,1.3)
    stalls.push({x:x+town.x,y:y+town.y,structure:m.groundsGroup?.()})
    const color=j===s?copper:vermilion
    for(const a of signs)for(const t of signs)box(x+a*4,y+t*3.1,1.74,.34,.34,3.48,wood,1)
    box(x,y,3.47,9.4,7.6,.31,stone,1)
    for(let i=0;i<11;i++)for(const t of signs)
     f.slope(x-4.96+i*.9,3.68,x-4.06+i*.9,3.68,y+t*3.93,.77,.41,i%2?white:color)
    for(const a of signs)f.slope(x,5.4,x+a*5.1,3.71,y,7.73,.26,color)
    box(x,y,.54,6.55,1.42,1.08,wood,1)
    box(x,y,1.13,6.89,1.6,.11,oak,1)
    for(let i=0;i<5;i++){
     box(x+(i-2)*1.22,y,1.33,1.04,1.23,.35,stone,1)
     box(x+(i-2)*1.22,y,1.56,.85,1.15,.22,[vermilion,brass,0x7fb14b,0xd8752d,0x924166][i],1)
    }
    m.groundsEndGroup?.()
   }
  }
 }
 roads()
 for(let j=-4;j<4;j++)for(let i=-4;i<4;i++){
  const id=i+4+(j+4)*8,x=spacing*(i+.5),y=spacing*(j+.5)
  if(Math.max(Math.abs(x),Math.abs(y))<spacing)continue
  const rng=random(id)
  if(id%9===2){
   parks.push([x,y]);park(frame(x,y,0));continue
  }
  // Front doors around the square face it. The skyline rises towards
  // the northern avenue, leaving low roofs to the south.
  const turn=Math.abs(y)===57&&Math.abs(x)<38?(y<0?2:0):Math.abs(x)===57&&Math.abs(y)<38?(x<0?1:3):rng(4)
  const kind=rng(types.length),high=y>0&&Math.abs(x)<100
  const levels=high?5+rng(8):2+rng(3)
  const origin=frame(x,y,turn).to(0,front)
  building(id,frame(origin[0]-town.x,origin[1]-town.y,turn),16+rng(5),15.2+.4*rng(4),levels,kind,rng(palettes.length))
 }
 square()
 const floorZ=i=>town.z+deck+i*rise
 let ride=null
 function locate(x,y){
  const i=Math.floor((x-town.x)/spacing),j=Math.floor((y-town.y)/spacing)
  if(i< -4||i>3||j< -4||j>3)return
  const b=blocks.get(Math.max(Math.abs(i+.5),Math.abs(j+.5))<1?64:i+4+(j+4)*8)
  if(!b||destroyed(b))return
  const [u,v]=b.from(x,y)
  if(Math.abs(u)>b.w/2||v<-.4||v>b.d)return
  return {b,u,v}
 }
 function name(x,y,z){
  const place=locate(x,y)
  if(!place)return
  const {b,u,v}=place
  const level=Math.max(0,Math.floor((z-floorZ(0)+.3)/rise))
  const room=v<6.3&&Math.abs(u)>2.18&&b.floors[level]?.[+(u>0)]
  return b.name+(level<b.levels?' · '+(room?room.name+' ':'')+'F'+(level+1):'')
 }
 function available(q){
  return q.walk&&!q.body&&!q.trip&&!q.climb&&!q.rover&&!q.wings&&!q.riding&&!q.swim&&q.jump<.19
 }
 function action(q,x,y){
  if(ride||!available(q))return
  const place=locate(x,y)
  if(!place)return
  const {b,u,v}=place,level=Math.round((q.feet-floorZ(0))/rise)
  if(!b.floors[level]||Math.abs(q.feet-floorZ(level))>.25)return
  if(Math.abs(u)<1.26&&v>5.12&&v<9.8){
   if(b.level!==level&&v<=6.8)return {b,level,label:'Call elevator · F'+(level+1)}
   if(b.level===level&&v>=7.26)return {b,level,label:'Elevator · Choose floor',inside:true}
  }
  if(v<2.21&&Math.abs(u)<1.6)return {b,level,label:b.name+' · Directory',directory:true}
  const room=b.floors[level][+(u>0)]
  if(Math.hypot(u-room.x,v-room.y)<2.18)
   return {b,level,room,label:room.name+' · '+(room.trade?'Trade':'Change artwork')}
 }
 function gate(b,i,closed){m.groundsPose(b.gates[i],floorZ(i)+.76,+closed,brass)}
 function travel(b,to,q){
  if(ride||destroyed(b)||b.level===to||!b.floors[to])return false
  if(q){
   const [u,v]=b.from(...alpine.local(q))
   if(!available(q)||Math.abs(u)>1.26||v<7.26||v>9.8||Math.abs(q.feet-floorZ(b.level))>.25)return false
   q.east=q.north=q.v=q.jump=q.jv=0
  }
  gate(b,b.level,true)
  ride={b,to,q,time:0,z:floorZ(b.level),duration:.68+.64*Math.abs(b.level-to)}
  return true
 }
 // Only one local passenger can request a ride. A moving car shares its
 // absolute height with collision and the dynamic draw pass at each tick.
 function step(q,dt){
  if(!ride)return false
  const r=ride,{b,to}=r
  if(destroyed(b)){
   // Drop the passenger normally and restore the starting floor for undo.
   m.groundsPose(b.platform,floorZ(b.level)-.11,1,brass)
   gate(b,b.level,false)
   ride=null
   return false
  }
  if(r.q&&(q!==r.q||!available(q)))r.q=null
  const t=Math.min(1,(r.time+=dt)/r.duration)
  const z=floorZ(b.level)+(floorZ(to)-floorZ(b.level))*t*t*(3-2*t)
  if(r.q){
   const [x,y]=alpine.local(q)
   const [u,v]=b.from(x,y)
   if(Math.abs(u)>1.26||v<7.26||v>9.8)r.q=null
   else{
    // Stop at a player's added barrier instead of sweeping through it.
    const obstruction=z>r.z?m.ceiling(x,y,r.z)<z+1.8:m.footing(x,y,r.z-.01)>z+.001
    if(obstruction){
     const start=b.level
     b.level=to;gate(b,start,true)
     r.time=Math.max(0,r.duration-r.time);r.to=start
     notify('Elevator blocked · Returning')
     return true
    }
    q.feet=z
   }
  }
  r.z=z
  m.groundsPose(b.platform,z-.11,1,brass)
  if(t===1){
   b.level=to;gate(b,to,false);ride=null
   if(typeof notify==='function')notify(b.name+' · Floor '+(to+1))
  }
  return !!r.q
 }
 function use(q,x,y){
  const a=action(q,x,y)
  if(!a)return false
  const {room,b,level}=a
  if(room){
   if(room.trade){menu(true);$('menu').close();fieldcraft.market('Juniper')}
   else{
    const colors=[room.color,copper,vermilion,0x5661a5,0x39926b,0xe28848]
    room.index=((room.index||0)+1)%colors.length
    if(colors[room.index]===room.color&&room.index===1)room.index++
    m.groundsPose(room.canvas,floorZ(level)+1.98,1,colors[room.index])
    notify(room.name+' · Print '+(room.index+1)+' / '+colors.length)
   }
  }else if(a.directory||a.inside){
   menu(true);$('menu').close()
   const items=b.floors.map((rooms,i)=>({
    name:'Floor '+(i+1),short:'F'+(i+1),note:rooms.map(r=>r.name).join(' · '),
    art:'<svg viewBox="0 0 64 64"><rect x="7" y="6" width="50" height="52" rx="9" fill="#235969" stroke="#ffd491" stroke-width="3"/><text x="32" y="44" font-size="35" text-anchor="middle" fill="white">'+(i+1)+'</text></svg>',
    choose:()=>{
     menu(false)
     if(a.inside)travel(b,i,q)
     else notify('Elevator straight ahead · Stairs behind it')
    }
   }))
   itemDial.show({title:b.name+' · '+(a.inside?'Elevator':'Directory'),items,at:level,detail:'You are on F'+(level+1),exit:()=>menu(false)})
  }else travel(b,level,null)
  return true
 }
 return {buildings,parks,trading,spacing,rise,floorZ,action,name,use,step}
}
