// The Trip scenario supplies ordinary survey pads, roads, structural
// members and public trees. The guide and inventory use these same anchors.
globalThis.marketPlace=(()=>{
 const grade=72,floor=grade+.16,storeY=-1130,homeY=storeY-1609
 const point=(x,y,z=floor)=>({x,y,z})
 const store=(x,y,z)=>point(x,storeY+y,z)
 const house=(x,y,z)=>point(x,homeY+y,z)
 const layout={
  door:store(0,0),shop:store(0,20),checkout:store(6.2,10),
  bay:store(3,-31,grade),carts:store(13,-16,grade),cartDisplay:store(13,-14,grade),
  home:house(0,0),porch:house(0,8),driveway:house(3,17,grade),
  fridge:house(-6.5,4.8),box:house(2.1,2.6),shelves:[]
 }
 const aisleX=i=>(i<20?i-20:i-19)*4.4
 const departments=['Produce','Bakery','Dairy','Pantry','Freezer','Drinks','Household','Home']
 for(let i=0;i<80;i++){
  const index=Math.floor(i/2),x=aisleX(index),side=i%2?1:-1,y=i%2?132:52
  const display=store(x+side*1.82,y,floor+1.16)
  layout.shelves.push({...store(x,y),display,side,aisle:index+1,label:'Aisle '+(index+1)+' · '+departments[Math.floor(i/10)]})
 }
 let enabled=false,mesh,storeLot,homeLot
 const destroyed=id=>!!(enabled&&id&&mesh.groundsDestroyed(id))
 function name(x,y){
  if(!enabled)return
  if(Math.abs(x)<108&&y>storeY-85&&y<storeY+155){
   if(y<storeY)return 'Walmart · Parking'
   if(destroyed(storeLot))return 'Walmart ruins'
   if(y<storeY+22)return 'Walmart · Checkout'
   const aisle=Math.round(x/4.4)
   if(!aisle||Math.abs(aisle)>20)return 'Walmart'
   return layout.shelves[(aisle<0?aisle+20:aisle+19)*2].label
  }
  if(Math.abs(x)<43&&Math.abs(y-homeY)<42)return destroyed(homeLot)?'Home ruins':'Home'
  if(Math.abs(x)<9&&y>homeY&&y<storeY)return 'Juniper Road'
 }
 function install(m,on){
  mesh=m;enabled=on
  if(on)build(m)
 }
 function build(m){
  const stone=0xe7decd,white=0xfffaf2,blue=0x0055a4,navy=0x163557,sky=0x1884c7,yellow=0xffbf27
  const ink=0x273543,asphalt=0x414c58,wood=0x864e37,oak=0xc98b4d,teal=0x257269,red=0xcc4935
  const colors=[0x238456,0xbd6c35,0x489ac0,0xb13937,0x3277b5,0x36784f,0x7e549b,0x99513d]
  const signs=[-1,1]
  const shops=m.groundsDistrict(0,storeY+35,grade,108,120,165,asphalt)
  const homes=m.groundsDistrict(0,homeY,grade,43,42,86,0x799956)
  if(shops<0||homes<0)throw Error('No survey pad available')
  let site=shops,origin=storeY
  function member(a,b,w,d,axis,color,style){
   if(!m.groundsMember(site,a[0],origin+a[1],grade+a[2],b[0],origin+b[1],grade+b[2],w,d,...axis,color,style))
    throw Error('Market section outside survey '+[site,...a])
  }
  const box=(x,y,z,w,d,h,color,style=0)=>member([x,y,z-h/2],[x,y,z+h/2],w/2,d/2,[1,0,0],color,style)
  const paint=(x,y,w,d,color,z=.035)=>box(x,y,z,w,d,.02,color,4)
  const pole=(x,y,z,h,w,color)=>member([x,y,z],[x,y,z+h],w,0,[0,0,0],color,1)
  const plant=(x,y,h,i)=>{if(!m.groundsTree(x,origin+y,h,i))throw Error('Invalid roadside planting')}
  // Continue south from Juniper, skirt the retail pad and climb a low
  // mountain pass to the house. Both ends of the pass have zero grade.
  function road(x,from,z,to,h,lift,margin){
   const length=to-from
   if(!m.groundsRoad(x,from,z,x,to,h,6.7,margin,lift,asphalt))throw Error('Invalid road')
   const local=(u,i)=>{
    const t=i/length,q=t*4*(1-t),s=q*(.775+.225*q)
    return [x+u,from+i-origin,z-grade+(h-z)*t+lift*s*s+.078]
   }
   // Paint follows the very same curved profile as tyre contact.
   for(let i=0;i<length;i+=10){
    member(local(0,i),local(0,i+Math.min(4,length-i)),.105,.015,[1,0,0],yellow,4)
    for(const s of signs)member(local(s*5.8,i),local(s*5.8,Math.min(length,i+10)),.078,.017,[1,0,0],white,4)
   }
  }
  road(0,homeY+42,grade,storeY-85,grade,116,224)
  road(114,storeY-42,grade,-724,17,0,112)
  // A broad drive perpendicular to the highway connects the east exit.
  if(!m.groundsRoad(88,storeY-42,grade,114,storeY-42,grade,6.7,54,0,asphalt))throw Error('Invalid approach')
  // The same panel lettering fits department names, aisle numbers and
  // the shopfront. Merge adjacent pixels before submitting the geometry.
  const font={
   A:[14,17,17,31,17,17,17],B:[30,17,17,30,17,17,30],C:[15,16,16,16,16,16,15],
   D:[30,17,17,17,17,17,30],E:[31,16,16,30,16,16,31],F:[31,16,16,30,16,16,16],
   G:[15,16,16,23,17,17,15],H:[17,17,17,31,17,17,17],I:[31,4,4,4,4,4,31],
   J:[7,2,2,2,2,18,12],K:[17,18,20,24,20,18,17],L:[16,16,16,16,16,16,31],
   M:[17,27,21,21,17,17,17],N:[17,25,21,21,19,17,17],O:[14,17,17,17,17,17,14],
   P:[30,17,17,30,16,16,16],Q:[14,17,17,17,21,18,13],R:[30,17,17,30,20,18,17],
   S:[15,16,16,14,1,1,30],T:[31,4,4,4,4,4,4],U:[17,17,17,17,17,17,14],
   V:[17,17,17,17,17,10,4],W:[17,17,17,21,21,21,10],X:[17,17,10,4,10,17,17],
   Y:[17,17,10,4,4,4,4],Z:[31,1,2,4,8,16,31],
   0:[14,17,19,21,25,17,14],1:[4,12,4,4,4,4,14],2:[14,17,1,2,4,8,31],
   3:[30,1,1,14,1,1,30],4:[2,6,10,18,31,2,2],5:[31,16,16,30,1,1,30],
   6:[14,16,16,30,17,17,14],7:[31,1,2,4,8,8,8],8:[14,17,17,14,17,17,14],
   9:[14,17,17,15,1,1,14]
  }
  function text(x,y,z,label,k,color=white,facing=1,style=4){
   let p=0
   for(const ch of String(label).toUpperCase()){
    const rows=font[ch]
    if(rows)for(let j=0;j<7;j++){
     const on=i=>i<5&&(rows[j]&(16>>i))
     for(let i=0;i<5;i++){
      if(!on(i))continue
      let n=1
      while(on(i+n))n++
      box(x+facing*(p*6+i+n/2-3*label.length+.5)*k,y,z+(3-j)*k,k*n,.05,k,color,style)
      i+=n-1
     }
    }
    p++
   }
  }
  function spark(x,y,z,k){
   for(let i=0;i<6;i++){
    const a=i*Math.PI/3,u=Math.sin(a)*k,v=Math.cos(a)*k
    member([x+.38*u,y,z+.38*v],[x+u,y,z+v],k*.112,0,[0,0,0],yellow,4)
   }
  }
  function parking(){
   // Independent, full-width bays. Keep a central lane to the doors
   // and two open cross aisles for turning a full-size pickup.
   for(const s of signs){
    for(const y of [-24,-34,-54,-64]){
     for(let i=0;i<=14;i++)paint(s*(10+i*5),y,.13,8,white)
     paint(s*45,y+(y===-24||y===-54?-4:4),70,.14,white)
    }
    for(let i=0;i<5;i++){
     const x=s*(10+i*20)
     paint(x,-29,3.8,1.71,stone)
     pole(x,-29,0,7.27,.127,ink)
     box(x,-29,7.24,3.3,.52,.32,ink,1)
     for(const a of signs)box(x+a*1.39,-29,7.05,.52,.5,.12,white,1)
    }
    for(const y of [-15,-43,-73])plant(s*93,y,9.4,12)
    for(let j=0;j<6;j++)plant(s*(12+15*j),-79,8+j%3,11)
    for(const x of [7,21,27,33,39,45,51,57,63,69,75,81,87])pole(x*s,-6,0,1.16,.16,yellow)
   }
   for(const x of [.45,5.55])paint(x,-31,.18,8,yellow)
   paint(3,-27,5.22,.17,yellow)
   paint(3,-27.62,2.8,.34,yellow)
   for(let i=0;i<4;i++)paint(0,-54-i*9,.18,4,yellow)
   // High-contrast striped crossing to the arcade, beside the returns.
   for(let i=-6;i<=6;i++)paint(.91*i,-14,.52,5.1,white)
   for(const x of [12.14,18.86]){
    for(const y of [-12.74,-15.24])pole(x,y,0,1.27,.072,ink)
    for(const z of [.31,1.22])box(x,-14,z,.16,2.65,.12,blue,1)
   }
   box(15.5,-12.71,1.23,6.9,.15,.16,blue,1)
   for(const x of [12.14,18.86])pole(x,-12.71,.85,2.48,.075,ink)
   box(15.5,-12.71,2.87,7,.21,1.58,blue,1)
   text(15.5,-12.84,2.87,'Carts',.161)
   // Pole sign at the end of the highway.
   pole(16,-72,0,9,.42,ink)
   box(16,-72,9.34,12,.55,3.48,blue,5)
   spark(20.38,-72.53,9.4,1.2)
   text(14.71,-72.37,9.34,'Walmart',.196)
   box(16,-72,7.58,12.42,.66,.22,yellow,5)
  }
  function supercenter(){
   box(0,71,.02,192,142,.28,0xd0c9ba)
   box(0,71,10.4,193,143,.54,0xa3a39a,5)
   for(const s of signs){
    box(96*s,71,5.33,.52,142,10.66,stone,5)
    box(s*51,0,5.25,90,.56,10.52,0xd3c2a5,5)
    box(s*51,-.31,1.61,90,.32,3.22,0x88604d)
    box(s*51,-.51,9.24,90,.52,1.42,blue)
    for(let j=0;j<7;j++){
     const x=s*(19+j*12)
     box(x,-.48,5.04,1.28,1,10.08,0xb8a787)
     box(x,-.57,10.13,1.7,1.28,.37,stone)
    }
    // Open glazed entry with broad portals and bright yellow returns.
    box(s*5.79,0,2.46,.56,.9,4.93,yellow)
    box(s*4.44,0,2.38,2.22,.42,4.76,0x5086a3)
    box(s*3.32,0,2.38,.28,.73,4.76,white)
    box(s*9.58,-.41,2.46,6.64,.38,4.92,0x3c657f)
    for(let j=0;j<4;j++)box(s*(7.12+j*1.69),-.64,2.46,.15,.17,4.92,stone)
    box(s*13.38,-.4,2.5,.79,1.72,5,blue)
    box(s*16.47,-1,6.89,5.46,2.2,13.78,blue,5)
    for(const x of [22,46,70])box(s*x,58,11.61,9,13,1.96,0x858b8e,5)
   }
   box(0,142,5.32,192,.53,10.64,stone,5)
   box(0,-.74,9.53,38.6,2.81,9.12,blue,5)
   box(0,-.74,14.17,39.65,3.21,.39,sky,5)
   box(0,-1.99,5.1,28.1,5.82,.34,sky,5)
   box(0,-4.89,5.02,28.1,.12,.22,yellow)
   text(-3.75,-2.24,9.86,'Walmart',.607,white)
   spark(12.38,-2.56,9.86,3.32)
   text(0,-.57,4.12,'Welcome',.14,navy)
   box(0,-.45,4.12,7,.17,1.35,white)
   for(const s of signs)for(let i=0;i<12;i++)box(s*(7.62+i*7.71),-2.72,.14,7.7,5.43,.28,stone)
   for(const y of [-6.04,-6.79])paint(0,y,11.6,.19,yellow)
  }
  function interior(){
   // Through aisles at 20, 68 and 119 m connect all forty lanes.
   const banks=[[24,62],[74,112],[124,138]]
   const carton=[0x30865e,0xe39837,0xe85b40,0xfcce54,0x3e76a6,0x61a990,0x745da2,0xd6784c]
   for(let j=0;j<8;j++){
    const x=aisleX(5*j+2)
    for(const y of [21.86,72.3]){
     box(x,y,6.3,17.36,.21,2.99,colors[j],1)
     box(x,y,4.75,17.5,.35,.18,white,1)
     text(x,y-.14,6.33,departments[j],.28)
     for(const a of signs)box(x+a*6,y,8.94,.08,.08,2.64,ink,1)
    }
   }
   for(let i=0;i<40;i++){
    const x=aisleX(i)
    // Both faces carry the lane number, including the way back to pay.
    for(const y of [24.4,111.67]){
     box(x,y,3.52,2.74,.19,1.57,navy,2)
     for(const s of signs)text(x,y-.138*s,3.58,String(i+1),.149,white,s,10)
    }
    if(i%2===0){
     for(const y of [12,36,56,77,97,118,133]){
      box(x,y,9.98,.46,14,.31,0x9aa0a2,2)
      box(x,y,9.74,.48,13.78,.19,white,2)
     }
    }
   }
   for(let i=0;i<42;i++){
    const x=(i-20.5)*4.4,section=Math.max(0,Math.min(7,Math.floor((i-(i>20?2:0))/5)))
    const color=colors[section]
    for(const [a,b] of banks){
     const mid=(a+b)/2,d=b-a
     box(x,mid,1.53,.24,d,2.76,0xcac9c3,2)
     for(const y of [a,b]){
      box(x,y,1.53,1.23,.44,2.76,color,2)
      box(x,y,2.45,1.28,.48,.14,yellow,2)
     }
     for(let j=0;j<5;j++){
      const z=.32+j*.58
      box(x,mid,z,1.29,d,.12,j===0||j===4?navy:white,2)
      if(j===4)break
      const n=d>25?10:4
      for(let k=0;k<n;k++){
       const y=a+(k+.5)*d/n
       if(j===1&&(Math.abs(y-52)<4.2||Math.abs(y-132)<3.9))continue
       box(x,y,z+.297,1.08,d/n-.2,.46,carton[(i+j*5+k*3)%8],10)
       box(x,y,z+.29,1.11,d/n-.51,.099,j%2?stone:yellow,10)
      }
     }
    }
   }
   // Bright price rails identify the eighty individual pickup slots.
   for(const p of layout.shelves){
    const x=p.display.x,y=p.display.y-origin
    box(x,y,1.05,.59,2.84,.1,yellow,2)
    box(x,y,1.62,.63,2.84,.08,blue,2)
   }
   for(let i=0;i<10;i++){
    const x=(i<5?1:-1)*(8+6.6*(i%5))
    box(x,10,.67,1.62,5.6,1.04,blue,2)
    box(x,10,1.26,1.78,5.86,.22,ink,2)
    box(x,9.21,1.69,.97,.32,.71,navy,2)
    box(x,9.02,1.69,.79,.08,.5,0x76dbd1,2)
    pole(x,7.53,1.29,2.38,.068,ink)
    box(x,7.53,3.83,1.74,.26,1.19,sky,2)
    for(const s of signs)text(x,7.53-.19*s,3.84,String(i+1),.115,white,s,10)
   }
   box(0,5.6,6,18,.26,2.48,navy,1)
   text(0,5.79,6,'Checkout',.291,white,-1)
   text(0,5.4,6,'Checkout',.291)
   for(const s of signs)box(s*8.16,5.6,8.6,.1,.1,3.01,ink,1)
   // Subtle seam lines keep metre-scale motion legible.
   for(let y=4;y<142;y+=4)paint(0,y,191,.034,0xacaba3,.171)
   for(let i=-22;i<=22;i++)paint(i*4.4,71,.034,141,0xacaba3,.171)
  }
  function residence(){
   paint(0,24,13.4,36,asphalt)
   for(const s of signs){
    paint(5.85*s,24,.18,36,white,.064)
    paint(3+s*2.55,17,.14,8,white,.064)
    for(const y of [-13,9,22])plant(s*(15+y*.32),y,9.4,11)
    plant(24*s,-16,12,12)
   }
   homeLot=m.groundsGroup?.()
   for(const s of signs){
    box(s*10,0,2.27,.46,16.4,4.54,stone)
    box(s*5.86,8,1,8.31,.5,2,0xb96743)
    box(s*5.86,8,4.07,8.31,.5,.99,stone)
    for(const x of [1.8,5.83,9.85])box(x*s,8,2.62,.4,.64,2.23,white)
    box(s*2.09,9.92,1.77,.27,.27,3.52,wood)
    box(s*3.18,4.94,2.29,.42,5.88,4.58,stone)
    box(s*3.18,-5.38,2.29,.42,5.26,4.58,stone)
    for(const y of [-6,6])box(s*10.3,y,2.41,.44,.44,4.82,wood)
   }
   box(0,0,.02,20.4,16.4,.28,0xd5a775)
   box(0,-8,2.27,20.4,.42,4.54,stone)
   box(0,8,3.9,3.7,.52,1.34,wood)
   box(0,9.3,3.61,5.51,3.84,.29,teal)
   box(0,0,4.58,21.6,17.5,.34,oak)
   for(const s of signs)member([0,0,8.05],[s*11.3,0,4.52],9,.26,[0,1,0],teal,5)
   for(let j=0;j<8;j++)box(0,0,4.77+.4*j,20-j*2.5,16.2,.42,0xbc6145)
   box(6,-3,7.07,1.39,1.21,3.71,red)
   box(6,-3,8.94,1.67,1.55,.31,wood)
   // Kitchen. Keep the fridge approach clear of the counter and stools.
   box(-6.52,6.72,1.39,2.05,1.38,2.46,0xcddae1)
   box(-6.52,6.01,1.86,2.06,.07,.06,ink,4)
   box(-5.72,5.96,1.24,.11,.12,.64,ink,4)
   box(-9.14,4.15,.72,1.19,6.86,1.12,teal)
   box(-9.14,4.15,1.31,1.36,6.95,.12,white)
   // Living room with sofa, side table, lamp and a framed landscape.
   box(6.58,5.8,.54,4,1.42,.77,teal)
   box(6.58,6.42,1.21,4,.32,.97,teal)
   for(const s of signs)box(6.58+s*1.6,5.8,1,.68,.77,.42,s>0?yellow:stone)
   box(6.61,3.6,.62,2.9,1.27,.17,oak)
   for(const s of signs)box(6.61+s,3.6,.34,.2,1,.5,wood)
   paint(6.61,3.83,5.2,5.13,red,.18)
   pole(9,5.6,.16,1.85,.09,ink)
   box(9,5.6,2.19,.86,.86,.74,yellow,2)
   for(const s of signs){
    box(s*6.74,-5.44,.51,3.18,4.18,.7,wood)
    box(s*6.74,-5.44,.98,3.23,4.18,.26,white)
    box(s*6.74,-4.73,1.13,3.27,2.72,.15,s>0?sky:red)
    box(s*6.74,-6.81,1.21,2.06,.74,.24,stone)
   }
   box(0,-7.71,2.48,3.46,.18,2.13,wood)
   box(0,-7.58,2.48,3.21,.1,1.88,sky)
   box(0,-7.5,1.98,3.11,.1,.69,teal)
   box(.6,-7.5,2.85,.67,.1,.67,yellow)
   for(const x of [-6.5,0,6.5]){
    box(x,0,4.14,.07,.07,.61,ink,2)
    box(x,0,3.79,.95,.95,.34,white,2)
   }
  }
  parking()
  storeLot=m.groundsGroup?.()
  supercenter()
  interior()
  m.groundsEndGroup?.()
  site=homes;origin=homeY
  residence()
  m.groundsEndGroup?.()
 }
 return {...layout,name,install,get enabled(){return enabled},get storeDestroyed(){return destroyed(storeLot)},get homeDestroyed(){return destroyed(homeLot)}}
})()
