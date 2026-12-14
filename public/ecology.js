// Near-ground life uses the same tangent frame and camera as the landscape.
// Tile seeds are geographic. A wider, feathered margin surrounds visible cells.
const habitat=(()=>{
 const layer=document.createElement('canvas'),g=layer.getContext('2d')
 const still=document.createElement('canvas'),cache=still.getContext('2d')
 const shadow=document.createElement('canvas')
 shadow.width=shadow.height=96
 const shadowPen=shadow.getContext('2d'),grad=shadowPen.createRadialGradient(48,48,0,48,48,48)
 grad.addColorStop(0,'#050c0d');grad.addColorStop(1,'#050c0d00')
 shadowPen.fillStyle=grad;shadowPen.fillRect(0,0,96,96)
 let cachedKey='',lastYaw=0,lastTilt=0
 const random=x=>{x=Math.imul(x^(x>>>16),0x7feb352d);x=Math.imul(x^(x>>>15),0x846ca68b);return ((x^(x>>>16))>>>0)/4294967296}
 const variant=(i,j)=>Math.imul(5699,i)^Math.imul(3797,j)
 let pine,ridge,land,region,loaded=false,anchor=null,lastFrame=null
 const read=async url=>{
  let im=new Image();im.src=url;await im.decode()
  if(url==='pines.webp')return im
  let c=document.createElement('canvas');c.width=im.width;c.height=im.height
  const d=c.getContext('2d');d.drawImage(im,0,0)
  let data=d.getImageData(0,0,c.width,c.height).data,result=new Uint8Array(data.length/4)
  for(let i=0;i<result.length;i++)result[i]=data[i*4]
  return result
 }
 const load=Promise.all(['pines.webp','range.webp','earth-land.png','basin-land.png'].map(read)).then(arr=>{
  ;[pine,ridge,land,region]=arr;loaded=true
 }).catch(e=>console.warn('Habitat unavailable',e))
 function dry(x,y){
  let u=x/(TAU*R),v=1-y/(Math.PI*R),r=(u-148/360)*4,t=(v-.1)*3
  return (r>0&&r<1&&t>0&&t<1?region[(t*1024|0)*1536+(r*1536|0)]:land[(v*1024|0)*2048+((u*2048|0)&2047)])>100
 }
 function height(x,y){
  let u=x/80-.5,v=y/80-.5,i=Math.floor(u),j=Math.floor(v)
  let a=i&2047,b=(i+1)&2047,c=(j&2047)*2048,d=((j+1)&2047)*2048
  return mix(mix(ridge[c+a],ridge[c+b],u-i),mix(ridge[d+a],ridge[d+b],u-i),v-j)*3.706
 }
 function valley(p){
  return loaded&&meadow.camera(p)&&p.h<30&&dry((p.lon+Math.PI)*R,(p.lat+Math.PI/2)*R)
 }
 function draw(p,W,H){
  if(!loaded||p.h>=680){anchor=null;lastFrame=null;return null}
  if(lastFrame&&lastFrame.W===W&&lastFrame.H===H&&p.h===6&&lastFrame.h===6&&
    p.yaw===lastFrame.yaw&&p.pitch===lastFrame.pitch&&p.time>=lastFrame.time&&p.time-lastFrame.time<.041)return layer
  lastFrame={W,H,h:p.h,time:p.time,pitch:p.pitch,yaw:p.yaw}
  const moving=p.speed>.2||p.yaw!==lastYaw||p.pitch!==lastTilt
  lastYaw=p.yaw;lastTilt=p.pitch
  const cap=p.walk&&moving?(gpuRender?1300:916):1760
  const scale=Math.min(1,cap/W,cap*.75/H)
  let w=Math.round(W*scale),h=Math.round(H*scale)
  if(layer.width!==w||layer.height!==h){layer.width=w;layer.height=h}
  g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,w,h)
  const X=(p.lon+Math.PI)*R,Y=(p.lat+Math.PI/2)*R,cos=Math.max(.25,Math.cos(p.lat))
  const [right,up,forward]=p.basis,f=h/p.fov,T=p.time,wet=p.weather[1],onLand=(p.body===0&&dry(X,Y))||kind(p.body)===11
  const base=height(X,Y),items=[]
  const alpine=onLand&&meadow.camera(p)?smooth(152,30,p.h):0
  const homeX=(HOME_LON-p.lon)*R*cos,homeY=(HOME_LAT-p.lat)*R
  const stable=alpine===1&&!moving
  const signature=stable?[w,h,p.lat,p.lon,p.pitch,p.yaw,p.h,p.fov,p.ship?.lat,p.ship?.lon].join('/'):''
  const cached=stable&&cachedKey===signature
  if(cached)g.drawImage(still,0,0)
  else if(alpine)meadow.draw(g,p,w,h,alpine)
  const low=smooth(26,5,p.h)
  function project(x,y,z){
   const depth=forward[0]*x+forward[1]*y+forward[2]*z
   if(depth<.22)return null
   const k=f/depth
   return [w*.5+(x*right[0]+y*right[1]+z*right[2])*k,h*.5-(x*up[0]+y*up[1]+z*up[2])*k,k,depth]
  }
  function ground(x,y){
   if(alpine===1)return -p.h
   const d=Math.hypot(x,y)
   return (1-alpine)*(height(X+x/cos,Y+y)-base)*Math.max(smooth(34,112,d),smooth(25,106,p.h))-p.h
  }
  function shade(x,y,s,r,a){
   const fade=g.globalAlpha
   g.globalAlpha=fade*a
   g.drawImage(shadow,x-s,y-r,s*2,r*2)
   g.globalAlpha=fade
  }
  const pad=p.walk&&p.ship?surfaceDelta(p,p.ship.lat,p.ship.lon):null
  const mask=smooth(680,140,p.h),cx=Math.floor(X/21),cy=Math.floor(Y/21)
  const reach=alpine===1?195:Math.min(470,280+.58*p.h),range=Math.ceil(reach/21)
  if(onLand&&!cached)for(let j=cy-range;j<=cy+range;j++)for(let i=cx-range;i<=cx+range;i++){
   const seed=variant(i,j),rx=random(seed),ry=random(seed+1)
   let x=((i+.84*rx)*21-X)*cos,y=(j+.84*ry)*21-Y,d=Math.sqrt(x*x+y*y)
   if(d<(p.walk?3:34)||d>reach||x*forward[0]+y*forward[1]+p.h<0)continue
   if(alpine&&Math.hypot(x-homeX,y-homeY)<32)continue
   const forest=.58+.22*Math.sin(.045*i+.14*j)+.24*Math.cos(.11*i-.29*j)
   if(random(seed+8)>forest||!dry(X+x/cos,Y+y))continue
   if(alpine&&d<100&&Math.abs(x-homeX)<12&&y>homeY)continue
   let z=ground(x,y)
   let pt=project(x,y,z),size=6+random(seed*31)*13
   if(!pt||pt[0]<-80||pt[0]>w+80||pt[1]<-15||pt[1]>h+size*pt[2])continue
   const top=project(x,y,z+size)
   if(!top)continue
   let alpha=mask*smooth(reach,reach*.62,d)*(p.walk?smooth(3,9,d):smooth(34,56,d))*(1-.56*wet*d/reach)
   if(pad)alpha*=smooth(9,16,Math.hypot(x-pad[0],y-pad[1]))
   // Sample intervening hills to hide trees on the far side of a ridge.
   if(alpine<1&&d>52)for(let l=.2;l<.97;l+=.14){
    const gap=z*l-ground(x*l,y*l)
    alpha*=smooth(-size*.63,1.5,gap)
   }
   if(alpha<.012)continue
   items.push({pt,top,alpha,size,seed,tree:true})
  }
  if(alpine&&!cached){
   // Parkland and a small herd remain fixed in world coordinates.
   const grove=[[-11,11,18],[-14,18,13],[-17,25,18],[-12,30,10],[-24,44,17],[17,18,15],[22,17,23],[19,26,11],[12.5,33,10],[17,36,16],[-9,45,7],[-14,42,10],[-8,54,6],[-6,51,6],[9,61,8],[5,72,7],[7,57,9],[-10,-11,17],[14,-20,15],[-25,-17,19]]
   for(let j=0;j<grove.length;j++){
    const [e,n,size]=grove[j],x=e+homeX,y=n+homeY,d=Math.hypot(x,y)
    if(d>240)continue
    let z=ground(x,y),pt=project(x,y,z),top=project(x,y,z+size)
    if(!pt||pt[0]<-size*pt[2]*.5||pt[0]>w+size*pt[2]*.5)continue
    if(!top)top=[pt[0],pt[1]-size*pt[2]]
    items.push({tree:true,pt,top,alpha:alpine*smooth(240,110,d)*smooth(.6,2,d),size,seed:j*31})
   }
   meadow.plants(items,project,X,Y,cos,p,w,h,random,variant,alpine)
  }
  if(alpine){
   for(let j=0;j<6;j++){
    const x=homeX+[-4.3,-6.2,-4.9,-2.9,-6,-7.8][j]+Math.sin(.36*T+j)*.59
    const y=homeY+[8.2,11.6,13,16,22,17][j]+.52*Math.cos(.44*T+j)
    let d=Math.hypot(x,y)
    if(d>100||d<.6)continue
    let pt=project(x,y,ground(x,y))
    if(pt)items.push({pt,deer:j+1,size:[1.23,.94,.72,.84,1.2,.93][j],alpha:alpine*smooth(100,50,d)*smooth(.6,2,d)})
   }
  }
  if(!alpine&&onLand&&p.h<78&&(!p.walk||anchor)){
   // Establish a local herd once as the last approach begins. The animals
   // stay in world space even as the ship yaws or hovers past them.
   if(!anchor||!p.walk&&Math.hypot((anchor.X-X)*cos,anchor.Y-Y)>96||T<anchor.time){
    let lead=p.h>36?11:0
    anchor={X:X+Math.sin(p.yaw)*lead/cos,Y:Y+Math.cos(p.yaw)*lead,a:p.yaw,time:T}
   }
   const c=Math.cos(anchor.a),s=Math.sin(anchor.a)
   for(let i=0;i<5;i++){
    const a=T*.28+i*3.7,dx=[-13,-17,-11,14,18][i]*Math.min(1,w/h*.74)+1.1*Math.sin(a)
    const dy=[19,22,25,22,25][i]+.45*Math.cos(a)
    const x=dx*c+dy*s+(anchor.X-X)*cos,y=dy*c-dx*s+anchor.Y-Y,d=Math.hypot(x,y)
    if(d>64||d<10||!dry(X+x/cos,Y+y))continue
    let pt=project(x,y,ground(x,y))
    if(!pt)continue
    items.push({pt,deer:i+1,size:[1.19,.94,.69,1.06,.77][i],alpha:smooth(78,27,p.h)*smooth(64,37,d)*smooth(10,15,d)*smooth(0,1.8,T-anchor.time)})
   }
  }else anchor=null
  if(alpine<1&&onLand&&p.h<85){
   // Meadow grass and wildflowers. Generate clumps on the same grid each frame.
   const xi=Math.floor(X*.63),yi=Math.floor(Y*.63)
   for(let j=yi-24;j<=yi+24;j++)for(let i=xi-24;i<=xi+24;i++){
    let seed=variant(i,j),x=((i+random(seed))/.63-X)*cos,y=(j+random(seed+1))/.63-Y
    let d=x*x+y*y
    if(d>1420||d<(p.walk?2:48)||x*forward[0]+y*forward[1]<2)continue
    let pt=project(x,y,ground(x,y))
    if(!pt||pt[0]<-20||pt[0]>w+20||pt[1]<0||pt[1]>h+30)continue
    let a=smooth(85,23,p.h)*smooth(1420,900,d)*smooth(0,6,Math.hypot(x-forward[0]*25,y-forward[1]*25))*(.23+.7*random(seed-2))
    if(a>.01)items.push({pt,alpha:a*(1-alpine),grass:true,seed})
   }
  }
  if(alpine&&!cached){
   for(const it of items)if(it.tree){
    let [x,y,k]=it.pt
    g.globalAlpha=it.alpha*.72
    shade(x+.4*k*it.size,y+.015*k*it.size,k*it.size*.95,k*it.size*.073,.67)
   }
   if(pad&&pad[2]<95){
    const pt=project(pad[0],pad[1],-p.h)
    if(pt){g.globalAlpha=alpine;shade(pt[0]+pt[2]*1.5,pt[1],pt[2]*10,pt[2]*1.4,.94)}
   }
  }
  function renderList(list){
  list.sort((a,b)=>b.pt[3]-a.pt[3])
  for(const it of list){
   const [x,y,k,d]=it.pt
   g.globalAlpha=it.alpha
   if(it.plant!==undefined){meadow.paint(g,it,x,y,k,T,wet)
   }else if(it.tree){
    const height=Math.min(it.size*k*2,Math.max(it.size*k*.32,y-it.top[1])),width=it.size*k*.52
    shade(x+width*.26,y,width,.12*width,.53)
    g.save();g.translate(x,y)
    g.transform(1,0,((x-it.top[0])/height)+(.003+.015*wet)*Math.sin(T*1.4+it.seed),1,0,0)
    g.drawImage(pine,(it.seed&3)*384,0,384,768,-width*.5,-height,width,height+1)
    g.restore()
   }else if(it.animal){
    shade(x,y,k*it.size,k*it.size*.21,.55)
    g.save();g.translate(x,y);g.scale(k*it.size*it.dir,k*it.size)
    animal(g,it.type,it.time,it.seed);g.restore()
   }else if(it.grass){
    const n=it.seed,r=k*(.066+.255*random(n+2)),bend=Math.sin(T*2+n)*(.11+.37*wet)
    g.fillStyle=['#7b9748','#496531','#a9ac61','#54682b'][n&3]
    g.beginPath()
    for(let j=-2;j<3;j++){
     const u=x+j*.25*r,l=r*(.48+.55*random(n*17+j))
     g.moveTo(u,y);g.lineTo(u+(.27*j+bend+.4*random(n*57+j)-.2)*l,y-l);g.lineTo(u+.15*r,y)
    }
    g.fill()
    if((n&7)===0){g.fillStyle=n&16?'#ffce5e':'#fffae2';g.fillRect(x+r*bend,y-.87*r,.18*r,.18*r)}
   }else{
    shade(x,y,k*1.35,k*.25,.62)
    g.save();g.translate(x,y);g.scale(k*it.size*(it.deer%2?-1:1),k*it.size)
    if(p.h<20&&x>0&&x<w)sight(it.deer===1||it.deer===4?1:0);grazer(g,T,it.deer);g.restore()
   }
  }
  g.globalAlpha=1
  }
  if(alpine===1){
   if(!cached){
    renderList(items.filter(it=>!it.deer))
    if(stable){
     if(still.width!==w||still.height!==h){still.width=w;still.height=h}
     cache.drawImage(layer,0,0);cachedKey=signature
    }
   }
   const live=items.filter(it=>it.deer)
   herds(p,g,live,project,ground,dry,X,Y,cos,T,w,h,random,variant,onLand)
   renderList(live)
  }else{
   herds(p,g,items,project,ground,dry,X,Y,cos,T,w,h,random,variant,onLand)
   renderList(items)
  }
  // A flock banks and circles in the local sky. Every wing joint and body
  // point is projected through the same camera as the ground.
  const A=T*.163
  const flockAlpha=smooth(680,240,p.h)*(1-.72*wet)*Number(!p.body||kind(p.body)===11)
  for(let i=0;i<19;i++){
   const angle=A+(i%2?1:-1)*(i+1)*.063
   let rad=36+i*1.76,ax=rad*Math.sin(angle),ay=rad*Math.cos(angle)
   const x=ax,y=ay,z=11+.49*i+2*Math.sin(angle*2+i)-p.h
   const bird=project(x,y,z)
   if(!bird||bird[0]<-70||bird[0]>w+70||bird[1]<-50||bird[1]>h+50)continue
   const wing=Math.sin(T*(8.4+random(i)*3.4)+i)*(.31+.24*Math.cos(i+T*.84))+.15
   function point(side,back,dz){
    return project(x+side*Math.sin(angle)-back*Math.cos(angle),y+side*Math.cos(angle)+back*Math.sin(angle),z+dz-.18*side)
   }
   if(flockAlpha>.46&&bird[0]>0&&bird[0]<w&&bird[1]>0&&bird[1]<h)sight(10)
   g.globalAlpha=flockAlpha
   for(const sign of [-1,1]){
    const pts=[point(0,-.28,0),point(sign*.5,-.14,wing*.62),point(sign*.94,.17,wing),point(sign*.5,.1,wing*.52),point(0,.24,0)]
    if(pts.some(v=>!v))continue
    g.beginPath();for(let j=0;j<pts.length;j++)g.lineTo(pts[j][0],pts[j][1]);g.closePath()
    g.fillStyle=sign>0?'#172534':'#273342';g.fill()
   }
  }
  g.globalAlpha=1
  if(alpine){
   const shade=wet*.55+Math.max(0,p.weather[0]-.04)*.68
   if(shade>0){g.fillStyle='rgba(42,64,92,'+Math.min(.8,shade*alpine)+')';g.fillRect(0,0,w,h)}
   const pSun=project(-46,84,38)
   if(pSun&&pSun[0]>-h&&pSun[0]<w+h){
    const [x,y]=pSun
    let glow=g.createRadialGradient(x,y,0,x,y,.38*h)
    glow.addColorStop(0,'#fffdeb');glow.addColorStop(.06,'#ffefd6a1');glow.addColorStop(.3,'#ffc27355');glow.addColorStop(1,'#ffae4200')
    g.globalAlpha=alpine*(1-wet)*.68;g.globalCompositeOperation='lighter'
    g.fillStyle=glow;g.fillRect(x-.38*h,y-.38*h,.76*h,.76*h);g.globalCompositeOperation='source-over';g.globalAlpha=1
   }
  }
  return layer
 }
 return {draw,load,valley}
})()
// Local side-on rig measured in metres. Gait, ears, head and antlers share
// the neck pivot so that grazing and alert poses use the same skeleton.
function grazer(c,t,index){
 const phase=t*.28+(index-1)*3.7,walk=Math.cos(phase),step=Math.sin(t*3.3+index)
 const alert=smooth(-.6,.3,Math.sin(t*.67+index*2.4))
 function shape(fill,pts){
  c.beginPath()
  for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1])
  c.closePath();c.fillStyle=fill;c.fill()
 }
 function leg(x,front,side){
  const hip=x,angle=walk*step*side*front,knee=x+angle*.115-.085*front,sole=x+.21*angle
  const dy=Math.max(0,Math.cos(t*3.3+index)*front*side)*.09*Math.abs(walk)
  shape(side===1?'#613821':'#361f19',[hip-.125,-.96,hip+.12,-.91,knee+.046,-.48,sole+.025,-.09-dy,sole+.072,-.02-dy,sole-.044,-.02-dy,knee-.045,-.42,hip-.112,-.67])
  shape('#231c1a',[sole-.046,-.115-dy,sole+.045,-.096-dy,sole+.097,-dy,sole-.05,-dy])
 }
 leg(-.43,-1,-1);leg(.38,1,-1)
 const hide=c.createLinearGradient(0,-1.24,0,-.64)
 hide.addColorStop(0,'#f0c483');hide.addColorStop(.28,'#bd743a');hide.addColorStop(.79,'#8d4824');hide.addColorStop(1,'#ead2ae')
 shape('#f7e3b6',[-.51,-1.06,-.76,-1.1,-.62,-.87,-.48,-.88])
 leg(-.41,-1,1);leg(.41,1,1)
 c.fillStyle=hide;c.beginPath();c.moveTo(-.61,-1.08);c.quadraticCurveTo(-.52,-1.25,-.26,-1.16);c.lineTo(.43,-1.11)
 c.quadraticCurveTo(.79,-.92,.47,-.71);c.quadraticCurveTo(.26,-.61,-.32,-.78);c.quadraticCurveTo(-.65,-.71,-.61,-1.08);c.fill()
 c.save();c.translate(.47,-.96);c.rotate(mix(1.94,.15,alert))
 shape('#915129',[-.17,-.01,.105,-.5,.23,-.56,.255,-.39,.115,.13])
 shape('#e2c29c',[.26,-.51,.28,-.36,.12,.11,.1,-.02])
 c.translate(.21,-.55);c.rotate(mix(-.91,.13,alert))
 if(index===1||index===4){
  c.lineWidth=.026;c.lineCap='round';c.strokeStyle='#55341e'
  for(const side of [-1,1]){
   c.beginPath();c.moveTo(0,-.04);c.lineTo(-.1+side*.06,-.25);c.lineTo(-.13+side*.14,-.38);c.lineTo(.04+side*.12,-.59)
   c.moveTo(-.1+side*.06,-.25);c.lineTo(.06+side*.06,-.39)
   c.moveTo(-.13+side*.14,-.38);c.lineTo(-.2+side*.16,-.53);c.stroke()
  }
 }
 shape('#754327',[-.04,.02,-.25,-.17,-.13,-.18,.04,-.08,.18,-.21,.14,-.06])
 shape('#b56b38',[-.12,-.06,.03,-.13,.14,-.08,.32,.085,.28,.162,.05,.11,-.12,.05])
 shape('#211e1a',[.27,.06,.35,.09,.32,.165,.25,.15])
 c.fillStyle='#1c1310';c.beginPath();c.arc(.085,-.013,.028,0,TAU);c.fill()
 c.restore()
}
// Project precipitation after the canopy. Wind slants short streaks, while
// speed and camera pitch set the direction of the longer near drops.
function precipitation(c,p,w,h,speed){
 const a=p.weather[1]*smooth(3300,1300,p.h),T=p.time
 if(a<.002)return
 c.save()
 const drift=(.12+.047*Math.sin(T*.87))*Math.cos(p.yaw)
 for(let j=0;j<3;j++){
  c.lineWidth=Math.max(.7,h*.00084)*(1+j*.29)
  c.strokeStyle='rgba(213,232,248,'+a*(.18+.065*j)+')'
  c.beginPath()
  for(let i=0;i<(420-110*j);i++){
   let f=(i*.73943+T*(1.42+j*.49+.21*Math.sin(i*321)))%1
   let y=h*(f*1.1-.08),x=w*((i*.6180339+j*.211+f*drift+.2)%1.22-.11)
   let len=h*(.012+j*.008),rush=Math.min(speed*.00034,.044)
   c.moveTo(x,y);c.lineTo(x+len*drift+(x-w*.5)*rush,y+len+(y-h*.5)*rush)
  }
  c.stroke()
 }
 if(p.weather[3]>.001){
  c.fillStyle='rgba(211,227,255,'+p.weather[3]*a*.29+')';c.fillRect(0,0,w,h)
  const storm=Math.floor((T+3.03)/13.7)
  const heading=.45*Math.sin(storm*51)-p.yaw
  if(Math.cos(heading)>.25&&p.h<2100){
   const horizon=h*(.5-Math.tan(p.pitch)/p.fov)
   const foot=w*.5+Math.tan(heading)*h/p.fov
   let x=foot-.08*h,y=horizon-.44*h
   c.beginPath();c.moveTo(x,y)
   for(let i=0;i<25;i++){
    const q=i/25
    x=foot-h*(1-q)*.08+h*(.024*Math.sin(i*2.1+storm)+.015*Math.sin(i*5.7))
    y=horizon-h*(.105+.335*(1-q))
    c.lineTo(x,y)
    if(i%7===3){
     c.lineTo(x-h*.032,y+h*.014);c.lineTo(x-h*.044,y+h*.046);c.moveTo(x,y)
    }
   }
   c.globalAlpha=p.weather[3];c.shadowBlur=18;c.shadowColor='#d2e2ff';c.strokeStyle='#f6f8ff';c.lineWidth=Math.max(1,w*.00145);c.stroke()
  }
 }
 c.restore()
}
