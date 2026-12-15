// Local habitat simulation. Animal groups follow repeatable paths across
// adjacent cells so that an expedition can catalogue the same species.
const species=['Red deer','Elk','Bison','Red fox','Grey wolf','Brown bear','Hare','Wild horse','Mountain sheep','Boar','Eagle','Butterfly','Dolphin','Elephant','Giraffe','Zebra','Lion','Flamingo','Crocodile','Dromedary','Ibex','Starling','Scarlet macaw','Monarch','Salmon','Tapir','Aurora reindeer']
const sightings=new Set()
let scanMask=0
function sight(i){
 if(!sightings.has(i)){sightings.add(i);scanMask|=1<<i}
}
const hides=[
 [],[],['#483020','#966139',1.63],['#af3917','#ef8337',.73],['#52555a','#aeb4ad',.94],['#482a19','#815238',1.47],['#8c7360','#e6d7bd',.42],['#70391e','#bc7441',1.53],['#897c6b','#e6dfcb',.93],['#392820','#6d4934',.86]
]
function animal(c,type,t,seed){
 if(type<2){grazer(c,t,type?1:2);return}
 const wave=Math.sin(t*4.8+seed),alert=Math.sin(t*.87+seed)
 const oval=(x,y,a,b,color,angle=0)=>{
  c.fillStyle=color;c.beginPath();c.ellipse(x,y,a,b,angle,0,TAU);c.fill()
 }
 const line=(color,width,...pts)=>{
  c.lineWidth=width;c.lineCap='round';c.strokeStyle=color;c.beginPath()
  for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1])
  c.stroke()
 }
 if(type===12){
  c.rotate(.6*Math.cos(t*2+seed))
  oval(0,0,1,.25,'#4b7487');oval(.8,0,.42,.086,'#b5d4cd')
  oval(-.9,0,.33,.08,'#374f65',.42);oval(-.9,0,.33,.08,'#374f65',-.42)
  oval(-.18,-.22,.24,.061,'#415b6d',.94);oval(.6,-.06,.029,.029,'#0c1620');return
 }
 const [dark,light]=hides[type],fox=type===3,wolf=type===4,canine=fox||wolf,horse=type===7,bison=type===2,bear=type===5,hare=type===6,sheep=type===8
 const y=horse?-.86:canine?-.58:hare?-.36:-.63
 const span=hare?.27:.45
 const walk=wave*(hare?.23:.11)
 const legs=side=>{
  for(let k of [-1,1]){
   let hip=k*span,ankle=hip+side*k*walk,middle=hip-.072*k+walk*.45
   line(side===1?dark:'#2e211d',horse?.056:bear?.148:.087,hip,y,middle,y*.42,ankle,-.058)
   oval(ankle+.03,-.045,.074,.047,'#221a19')
   oval(hip,y+.10,bear?.19:.12,hare?.14:.226,dark)
  }
 }
 legs(-1)
 if(canine||horse){
  line(dark,horse?.11:.138,-.5,y-.07,-.82,y+.08,-.92,y+.36+.06*wave)
  if(fox)oval(-.95,y+.35+.06*wave,.075,.125,'#f1dfc8',.43)
 }
 const coat=c.createLinearGradient(0,y-.32,0,y+.23)
 coat.addColorStop(0,light);coat.addColorStop(1,dark)
 oval(0,y,hare?.39:.637,canine?.183:horse?.245:.317,coat)
 legs(1)
 oval(0,y-.025,hare?.35:.59,canine?.171:horse?.219:.257,coat)
 if(bison||bear)oval(.31,y-.102,.375,bison?.413:.31,dark)
 if(hare)oval(-.39,y,.10,.091,'#fbf0d9')
 if(sheep)for(let i=0;i<9;i++)oval(-.51+.121*i,y-.126,.162,.165+.04*Math.sin(i),light)
 c.save();c.translate(hare?.31:.51,y)
 c.rotate((horse?.58:.13)*alert)
 if(horse){
  line('#2f201a',.175,-.12,-.13,.12,-.6)
  line(light,.237,-.09,0,.185,-.5);c.translate(.14,-.49)
 }
 if(canine)c.translate(.04,-.12)
 if(hare)c.translate(0,-.16)
 if(bison)c.translate(.083,.022)
 oval(.048,-.025,bison?.244:.197,bison?.289:.207,dark)
 oval(.19,.044,canine?.203:.16,canine?.096:.12,fox?'#fff0d8':light,.24)
 oval(canine?.36:.317,.086,.051,.055,'#201e20')
 for(let k of [-1,1]){
  oval(-.05+.069*k,-.206,hare?.067:.074,hare?.27:canine?.14:.08,dark,k*.46-.21)
  if(bison||sheep)line('#dfcc9e',.042,.02,-.13,.04+k*.132,-.233,.056+k*.167,-.33)
 }
 oval(.133,-.061,.026,.026,'#15181c');c.restore()
}
function herds(p,g,items,project,ground,dry,X,Y,cos,T,w,h,random,variant,onLand){
 if(p.h>178)return
 const alive=p.body===0||kind(p.body)===11
 if(!alive)return
 const cell=42,startX=Math.floor(X/cell),startY=Math.floor(Y/cell)
 const area=Math.floor(X/320)+Math.floor(Y/320)*50000
 for(let a=startX-5;a<=startX+5;a++)for(let b=startY-4;b<=startY+4;b++){
  const seed=variant(a,b),id=(seed>>>0)%10
  let x=((a+.18+.64*random(seed+106))*cell-X)*cos,y=(b+.18+.64*random(seed+93))*cell-Y
  if(Math.hypot(x,y)>170)continue
  const land=dry(X+x/cos,Y+y),type=land?id:12
  if(onLand!==land||!land&&random(seed)<.46)continue
  let size=type===12?1:type<2?1.15:hides[type][2]
  const count=type===5?2:2+(seed>>>7)%5
  for(let j=0;j<count;j++){
   const time=T+random(seed+j)*23,phase=time*.28+seed%29
   let dx=x+Math.sin(phase)*6.5+(random(seed+j*51)-.5)*14
   let dy=y+Math.cos(phase*.69)*4.6+(random(seed+j*71)-.5)*13
   let d=Math.hypot(dx,dy)
   if(d>139||d<.3)continue
   if(p.body===0&&land&&Math.hypot(dx+(p.lon-HOME_LON)*R*cos,dy+(p.lat-HOME_LAT)*R)<29)continue
   const shy=smooth(14,2,d)
   dx+=dx/d*shy*3.6;dy+=dy/d*shy*3.6
   const z=land?ground(dx,dy):-p.h+.9*Math.sin(time*2+seed)
   const pt=project(dx,dy,z)
   if(!pt||pt[0]<-50||pt[0]>w+50||pt[1]<-30||pt[1]>h+100||!land&&z< -p.h-.25)continue
   let alpha=smooth(178,48,p.h)*smooth(139,88,d)
   if(d>36&&land&&!habitat.valley(p))for(let k=.24;k<1;k+=.225)alpha*=smooth(-1,.4,z*k-ground(dx*k,dy*k))
   if(alpha<.02)continue
   if(alpha>.52&&d<42&&pt[0]>0&&pt[0]<w&&pt[1]>0&&pt[1]<h)sight(type)
   const direction=Math.cos(phase)*Math.cos(p.yaw)+Math.sin(phase*.69)*Math.sin(p.yaw)
   items.push({animal:true,pt,type,seed:seed+j,time,alpha,size:size*(.79+random(seed+j*47)*.36),dir:direction>0?1:-1})
  }
 }
 // A cluster lives around each meadow. Each wing closes about the thorax.
 if(onLand&&p.h<14)for(let i=0;i<40;i++){
  const seed=area+i,phase=T*.63+seed
  const x=13*Math.sin(i*7.06)+1.9*Math.sin(phase),y=14*Math.cos(i*4.39)+1.24*Math.cos(phase)
  const pt=project(x,y,ground(x,y)+1.22+.46*Math.sin(phase*3))
  if(!pt||pt[0]<0||pt[0]>w||pt[1]<0||pt[1]>h)continue
  const r=Math.min(12,pt[2]*.048)
  g.globalAlpha=smooth(14,4,p.h);g.fillStyle=['#ffd169','#ff9451','#89ccfc'][i%3]
  for(let k of [-1,1]){
   g.beginPath();g.ellipse(pt[0]+k*r*.47,pt[1],r*(.18+.44*Math.abs(Math.cos(T*12+i))),r*.85,k*.6,0,TAU);g.fill()
  }
  if(p.walk&&r>1.4)sight(11)
 }
 g.globalAlpha=1
}
