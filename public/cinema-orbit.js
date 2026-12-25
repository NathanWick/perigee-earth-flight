// A single observer in orbit. Bake the spherical view around the flight
// path once, then turn the lens through that sky as the ship banks.
globalThis.cinemaOrbit=(()=>{
 const {min,max,sin,cos,floor,sqrt,exp,abs,atan2,hypot}=Math
 const sat=x=>max(0,min(1,x))
 const mix=(a,b,t)=>a+(b-a)*t
 function smooth(a,b,v){
  const t=sat((v-a)/(b-a))
  return t*t*(3-2*t)
 }
 function random(i){
  i=Math.imul(i^i>>>16,0x7feb352d)
  i=Math.imul(i^i>>>15,0x846ca68b)
  return ((i^i>>>16)>>>0)/4294967296
 }
 function canvas(w,h){
  const c=typeof OffscreenCanvas==='function'?new OffscreenCanvas(w,h):document.createElement('canvas')
  c.width=w;c.height=h
  return c
 }
 function blend(a,b,s){
  const t=s*256|0,rb=a&16711935,g=a&65280
  return ((rb+((((b&16711935)-rb)*t)>>8))&16711935)|((g+((((b&65280)-g)*t)>>8))&65280)
 }
 function sample(data,n,x,y){
  const i=x|0,j=y|0,o=j*n+i,f=x-i
  return blend(blend(data[o],data[o+1],f),blend(data[o+n],data[o+n+1],f),y-j)
 }
 async function atlas(name){
  const response=await fetch('./compact/'+name+'.webp'+(name==='earth'?'?v=417':''))
  if(!response.ok)throw Error('Missing orbital map '+name)
  const img=await createImageBitmap(await response.blob())
  if(name==='galaxy')return img
  const {width:w,height:h}=img,ctx=canvas(w,h).getContext('2d',{willReadFrequently:true})
  ctx.drawImage(img,0,0);img.close()
  return new Uint32Array(ctx.getImageData(0,0,w,h).data.buffer)
 }
 function vaporAt(data,u,v){
  u=(u-floor(u))*768;v=(v-floor(v))*768
  const i=u|0,j=v|0,x=(i+1)%768,y=(j+1)%768*768,k=j*768
  return blend(blend(data[k+i],data[k+x],u-i),blend(data[y+i],data[y+x],u-i),v-j)
 }
 // Azimuth and depression in radians. The horizontal line at rim is the
 // exact tangent to the game's 6,371 km sphere at the reference altitude.
 const width=2880,height=1080,scale=1120,left=.63,rim=582
 const radius=6371,orbit=radius+1670,dip=Math.acos(radius/orbit)
 const solarAzimuth=.595,solarDip=dip-.19
 let panorama,preparing,view
 function bake(earth,day,vapor,galaxy){
  const c=canvas(width,height).getContext('2d',{willReadFrequently:true})
  c.drawImage(galaxy,0,-155,width,width*galaxy.height/galaxy.width)
  galaxy.close()
  const im=c.getImageData(0,0,width,height),p=im.data
  const lat0=.36,lon0=-2.42,rad=1024/Math.PI,cl=cos(lat0),sl=sin(lat0)
  const east=new Float32Array(width),north=new Float32Array(width),sun=new Float32Array(width)
  for(let i=0;i<width;i++){
   const a=i/scale-left
   east[i]=sin(a);north[i]=cos(a)
   sun[i]=1/(1+24*(a-solarAzimuth)**2)
  }
  for(let j=0;j<height;j++){
   const d=(j-rim)/scale,angle=dip+d
   // Distance to the nearer ray/sphere intersection and the view cosine.
   const face=sqrt(max(0,1-(orbit*cos(angle)/radius)**2))
   const dist=orbit*sin(angle)/radius-face
   const z=orbit/radius-dist*sin(angle),r=dist*cos(angle)
   const haze=.1+.9/(1+face*face*26)
   const high=exp(-abs(d)*38),glow=exp(-abs(d)*113),edge=exp(-abs(d)*390)
   for(let i=0;i<width;i++){
    const k=(i+j*width)*4,s=sun[i],hot=s*s
    let red,green,blue
    if(d<0){
     red=p[k]*.91+1;green=p[k+1]*.9+2;blue=p[k+2]*.91+5
    }else{
     const x=r*east[i],y=r*north[i]
     const lon=lon0+atan2(x,z*cl-y*sl),lat=Math.asin(z*sl+y*cl)
     const u=1024+lon*rad,v=512-lat*rad
     const map=sample(earth,2048,u,v),color=sample(day,2048,u,v)
     // The red/green/blue planes encode cloud cover, land and cities.
     // Displace finer cloud filaments by the simulation's vapor field.
     const bank=vaporAt(vapor,(71*u+49*v)/2048,(37*u-91*v)/2048)
     const billow=vaporAt(vapor,(311*u-121*v)/2048+.14*(bank&255)/255,
                                  (-93*u-369*v)/2048+.14*(bank>>16&255)/255)
     const mass=(map&255)*.0032+(bank&255)*.00134+(billow&255)*.00123-.223
     const cover=smooth(.07,.83,mass),land=smooth(70,145,map>>8&255)
     const mu=(x*sin(solarAzimuth)+y*cos(solarAzimuth))*cos(solarDip)-z*sin(solarDip)
     const light=.42+.58*smooth(-.32,.08,mu)
     const city=max(0,(map>>16&255)-15)*(1-cover)*smooth(-.015,-.15,mu)
     const sky=light*(.82+.17*(billow>>8&255)/255)
     const cloud=cover*sky
     const bounce=(1-cover)*light
     const spec=(1-land)*hot/(1+140*(face-.3)**2)*bounce
     red=6+((color&255)*1.24+4)*bounce+219*cloud+city*1.29+235*spec
     green=18+((color>>8&255)*1.17+18)*bounce+215*cloud+city*.75+166*spec
     blue=46+((color>>16&255)*1.02+36)*bounce+193*cloud+city*.31+69*spec
     red=mix(red,25+161*s,haze)
     green=mix(green,122+63*s,haze)
     blue=mix(blue,231-42*s,haze)
    }
    const twilight=high*s+glow*hot
    p[k]=red+4*high+42*glow+157*edge+124*twilight
    p[k+1]=green+25*high+98*glow+119*edge+64*twilight
    p[k+2]=blue+91*high+114*glow+84*edge+17*twilight
   }
  }
  panorama=new Uint32Array(p.buffer)
 }
 function prepare(){
  return preparing??=Promise.all(['earth','earth-color','vapor','galaxy'].map(atlas))
   .then(args=>{bake(...args);bakeWeather(args[2])})
   .catch(e=>{preparing=null;throw e})
 }
 function film(w,h){
  if(!view||view.width!==w||view.height!==h){
   const layer=canvas(w,h),c=layer.getContext('2d',{alpha:false})
   const img=c.createImageData(w,h)
   view={width:w,height:h,c,layer,img,p:new Uint32Array(img.data.buffer)}
  }
  return view
 }
 // The local coordinates of each pinhole ray are interpolated in small
 // spans. The sky stays fixed as the camera rotates around the hull.
 function frame(t,w,h,project){
  const f=w*.5/Math.tan(34*Math.PI/180)
  const target=project(1e6,1e6,0)
  const yaw=Math.PI*.25-atan2(target[0]-w*.5,hypot(f,target[1]-h*.5))
  const u=(t-23)/3.25
  const pitch=dip-.045+.178*u,bank=.157-.28*u
  const ca=cos(pitch),sa=sin(pitch),cb=cos(bank),sb=sin(bank)
  return {f,yaw,ca,sa,cb,sb}
 }
 function orbitView(c,t,outW,outH,project){
  // A smaller sky buffer leaves more of the live frame budget to the
  // ship. Offline frames keep the full ray count.
  const w=outW>1280?outW:min(outW,992),h=w*7/16
  const {f:fullF,yaw,ca,sa,cb,sb}=frame(t,outW,outH,project),f=fullF*w/outW
  const {img,p,layer,c:ctx}=film(w,h)
  const center=(yaw+left)*scale,top=rim-dip*scale
  const step=16
  for(let j=0;j<h;j++){
   const y=(j-h*.5)/f
   let u=0,v=0,k=j*w
   for(let i=0;i<=w;i+=step){
    const x=(i-w*.5)/f,a=x*cb+y*sb,b=y*cb-x*sb
    const forward=ca-sa*b
    const s=center+scale*atan2(a,forward)
    const l=top+scale*atan2(sa+ca*b,sqrt(forward*forward+a*a))
    if(i){
     const du=(s-u)/step,dv=(l-v)/step
     for(let m=0;m<step;m++,u+=du,v+=dv)p[k++]=sample(panorama,width,u,v)|0xff000000
    }
    u=s;v=l
   }
  }
  ctx.putImageData(img,0,0)
  c.drawImage(layer,0,0,outW,outH)
  sunDisk(c,t,outW,outH,project,false)
 }
 function sunDisk(c,t,w,h,project,front){
  const {f,yaw,ca,sa,cb,sb}=frame(t,w,h,project)
  const dx=sin(solarAzimuth-yaw)*cos(solarDip),dy=cos(solarAzimuth-yaw)*cos(solarDip)
  const z=sin(solarDip),k=f/(ca*dy+sa*z),sx=k*dx,sy=k*(ca*z-sa*dy)
  const x=w*.5+cb*sx-sb*sy,y=h*.5+sb*sx+cb*sy
  c.save();c.globalCompositeOperation='screen'
  if(front){
   glow(c,x,y,w*.33,h*.53,.29,'rose')
   glow(c,x,y,w*.78,h*.008,.56,'ice')
   glow(c,x,y,w*.47,h*.023,.31,'gold')
   for(const s of [.76,1.33,1.61,1.86]){
    const a=(w*.5-x)*s+x,b=(h*.5-y)*s+y
    glow(c,a,b,h*.034*s,h*.034*s,.059,s>1.6?'ice':'rose')
   }
  }else{
   glow(c,x,y,h*.65,h*.65,.86,'rose')
   glow(c,x,y,h*.31,h*.31,.96,'gold')
   glow(c,x,y,h*.094,h*.094,1,'gold')
   glow(c,x,y,h*.016,h*.34,.77,'gold')
   glow(c,x,y,w*.24,h*.007,1,'gold')
   c.fillStyle='#fffef5';c.beginPath();c.arc(x,y,h*.026,0,Math.PI*2);c.fill()
  }
  c.restore()
 }
 const lights={
  rose:['#fff2c8','#ff9366c0','#e447332c','#a6221a00'],
  gold:['#fffffd','#ffe8adc9','#ffbb463a','#ff7c1000'],
  ice:['#ffffff','#c5faffbf','#41adff51','#2570ff00'],
  plasma:['#ffffca','#ffb138e7','#ff53265a','#f5290a00']
 }
 const gradients={}
 function glow(c,x,y,rx,ry,alpha,kind){
  if(alpha<.003)return
  let tile=gradients[kind]
  if(!tile){
   tile=gradients[kind]=canvas(256,256)
   const d=tile.getContext('2d'),g=d.createRadialGradient(128,128,0,128,128,128)
   lights[kind].forEach((color,i)=>g.addColorStop([0,.12,.39,1][i],color))
   d.fillStyle=g;d.fillRect(0,0,256,256)
  }
  c.globalAlpha=sat(alpha);c.drawImage(tile,x-rx,y-ry,rx*2,ry*2)
 }
 // Bake small banks of cumulus from the flight renderer's periodic cloud
 // atlas. Their light-facing slopes pick up more sun than their bases.
 const cloudTiles=[],banks=[]
 let cloudField,cloudFloor
 function bakeWeather(vapor){
  const floorCanvas=canvas(768,768),floorCtx=floorCanvas.getContext('2d')
  const floorImg=floorCtx.createImageData(768,768),plane=floorImg.data
  for(let i=0;i<vapor.length;i++){
   const f=vapor[i],a=(f&255)*.0028+(f>>8&255)*.0012
   plane[i*4]=33+149*a
   plane[i*4+1]=54+151*a
   plane[i*4+2]=93+143*a
   plane[i*4+3]=255
  }
  floorCtx.putImageData(floorImg,0,0);cloudFloor=floorCanvas
  const w=224,h=144
  for(let seed=0;seed<9;seed++){
   const tile=canvas(w,h),c=tile.getContext('2d')
   const im=c.createImageData(w,h),p=im.data
   const height=new Float32Array(w*h),shade=new Float32Array(w*h)
   const cells=[]
   for(let n=0;n<10;n++){
    const k=seed*103+n,a=n ? .72*(random(k)*2-1):0,r=.22+random(k+11)*.4
    cells.push({a,b:abs(a)*.33-random(k+32)*.3,r:n?r:.62})
   }
   for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const x=2*i/w-1,y=2*j/h-1,k=i+j*w
    const u=x*.12+seed*.173,v=y*.094+seed*.33
    const low=vaporAt(vapor,u,v),high=vaporAt(vapor,4*u,4*v)
    const noise=((low&255)-128)*.0015+((high&255)-128)*.001
    let surface=-1
    for(const cell of cells){
     surface=max(surface,cell.r*cell.r-2*(x-cell.a)**2-(y-cell.b)**2)
    }
    height[k]=min(.92-x*x-y*y*.57,.62-y,1+y,surface+noise)
    shade[k]=(low>>8&255)*.0014+(high>>8&255)*.00072
   }
   for(let j=1;j<h-1;j++)for(let i=1;i<w-1;i++){
    const k=i+j*w,q=k*4,a=height[k]
    if(a<=-.064)continue
    const grad=a-height[max(0,k-w*5-4)]
    const edge=smooth(.15,0,a)
    const light=sat(.81-j/h*1.15+grad*.58+shade[k]*.72)
    const rim=light*edge
    p[q]=45+213*light+131*rim
    p[q+1]=73+173*light+51*rim
    p[q+2]=125+113*light-26*rim
    p[q+3]=255*smooth(-.064,.08,a)*smooth(1,.79,abs(i*2/w-1))*smooth(1,.68,abs(j*2/h-1))
   }
   c.putImageData(im,0,0);cloudTiles.push(tile)
  }
  // Cloud centers in kilometres, fixed in the ground frame. Banking
  // through a line of towers reveals a lower stratum behind each gap.
  for(let i=0;i<202;i++){
   const x=random(i+41)*83-41.5,y=random(i+314)*120+8
   const r=3.2+4.6*random(i+173),z=random(i+86)*2-.8
   banks.push({x,y,z,r,h:r*(.21+.24*random(i+223)),id:i%9})
  }
  for(let i=0;i<25;i++){
   const x=(i%2?1:-1)*(4+random(i+203)*15),y=random(i+16)*47+17
   const r=2+random(i+226)*6,z=1+random(i+22)*5
   banks.push({x,y,z,r,h:r*.61,id:i%9})
  }
  banks.push({x:-3.3,y:33.8,z:4.2,r:5,h:3,id:1},{x:3,y:35.5,z:3.2,r:5,h:3.7,id:2},
   {x:-.95,y:39,z:2.5,r:4.3,h:2.6,id:6})
  banks.sort((a,b)=>b.y-a.y)
 }
 function descent(output,t,outW,outH){
  const w=outW>1280?1152:768,h=w*7/16,padX=Math.ceil(w*.04),padY=Math.ceil(w*.068)
  if(!cloudField||cloudField.width!==w+2*padX)cloudField=canvas(w+2*padX,h+2*padY)
  const c=cloudField.getContext('2d',{alpha:false})
  const u=(t-26.25)/2.75,travel=u*38,alt=14.8-13.8*u
  const f=w*.5/Math.tan(35.5*Math.PI/180),angle=.156+.091*sin(u*3.3)-.045*u
  const ca=cos(angle),sa=sin(angle),bank=.125*cos(5*u)
  const horizon=-f*sa/ca
  c.save();c.translate(w*.5+padX,h*.5+padY)
  const grad=c.createLinearGradient(0,horizon-h*.52,0,horizon+h*.96)
  for(const [k,color] of [[0,'#030821'],[.17,'#102958'],[.27,'#3369a0'],[.329,'#9ecdf3'],[.35,'#ffe2bd'],
    [.387,'#b8c6de'],[.53,'#628abe'],[.75,'#2c4c82'],[1,'#192d56']])grad.addColorStop(k,color)
  c.fillStyle=grad;c.fillRect(-w,-h,2*w,2*h)
  c.globalCompositeOperation='screen'
  const sx=w*(-.27+.11*u),sy=horizon-h*.053
  glow(c,sx,sy,w*.56,h*.48,.9,'rose')
  glow(c,sx,sy,w*.44,h*.11,.96,'gold')
  c.globalCompositeOperation='source-over'
  // Intersect the lower, denser cloud deck a row at a time.
  for(let y=Math.ceil(horizon);y<h*.5+padY;y++){
   const depth=(alt+2)/(sa+ca*y/f)
   if(!(depth>0&&depth<92))continue
   const span=depth*(w+2*padX)/f*3.9
   const v=(travel+depth*(ca-sa*y/f))*3.9
   c.globalAlpha=smooth(92,12,depth)*.85
   c.drawImage(cloudFloor,384-span*.5,v,span,1,-w*.5-padX,y,w+2*padX,1)
  }
  for(const cloud of banks){
   const y=cloud.y-travel,z=alt-cloud.z,depth=y*ca+z*sa
   if(depth<=.1)continue
   const scale=f/depth,px=cloud.x*scale,py=(z*ca-y*sa)*scale
   const rx=cloud.r*scale,ry=cloud.h*scale
   if(abs(px)>w*.57+rx||abs(py)>h*.7+ry)continue
   const opacity=smooth(128,18,depth)*smooth(0,3,depth)*(.74+.26*smooth(0,4,cloud.z))
   if(opacity<.01)continue
   c.globalAlpha=opacity
   c.drawImage(cloudTiles[cloud.id],px-rx,py-ry,rx*2,ry*2)
  }
  c.globalCompositeOperation='screen'
  glow(c,sx,sy,w*.6,h*.57,.64*(1-u),'rose')
  glow(c,sx,sy,w*.74,h*.021,.42*(1-u),'gold')
  c.restore()
  const k=outW/w
  output.save();output.translate(outW*.5,outH*.5);output.rotate(bank)
  output.scale(k,k)
  output.drawImage(cloudField,-cloudField.width*.5,-cloudField.height*.5)
  output.restore()
 }

 // All exhaust and plasma origins are hull-local metres. The opaque jet
 // and its shock cells are native geometry. Add only light scatter here.
 function jetLight(c,t,side,local){
  const x=side*1.77
  const p=local(x,-5.19,.11)
  if(!p||p[2]<1)return
  const burn=.28+.46*smooth(25.9,26.72,t),length=.33+6.41*burn
  const q=local(x,-5.19-length,.11)
  const u=p[3],power=.93+.045*sin(t*31+3*side)+.025*sin(t*17+side)
  glow(c,p[0],p[1],u*1.76,u*1.76,.92*power,'ice')
  glow(c,p[0],p[1],u*4.4,u*.081,.56*power,'ice')
  if(!q||q[2]<1)return
  const dx=q[0]-p[0],dy=q[1]-p[1],d=hypot(dx,dy)
  c.save();c.translate(p[0],p[1]);c.rotate(atan2(dy,dx))
  glow(c,d*.46,0,d*.86+u*.54,u*.86,.84*power,'ice')
  glow(c,d*.68,0,d*.69+u*.35,u*.34,.66*power,'ice')
  c.restore()
 }
 function jets(c,t,project){
  if(!project.local||t<23||t>=39)return
  c.save();c.globalCompositeOperation='screen'
  jetLight(c,t,-1,project.local)
  jetLight(c,t,1,project.local)
  c.restore()
 }
 function entryHeat(t){
  return smooth(26.25,26.56,t)*smooth(28.3,27.53,t)
 }
 function ionWake(c,t,side,local,heat){
  const tip=local(side*6.94,-3.66,.14),fin=local(side*3.4,-3.28,1.98)
  if(!tip||!fin)return
  const flare=heat*(.94+.06*sin(t*42+side*2))
  const radius=tip[3]
  glow(c,tip[0],tip[1],radius*2,radius*1.4,flare,'plasma')
  glow(c,fin[0],fin[1],radius*1.2,radius*.92,.82*flare,'plasma')
  // Hot, turbulent gas streams aft along the upper skin. Successive
  // filaments unravel before the cooler condensation trails emerge.
  for(let i=0;i<24;i++){
   const n=i+side*41,top=i>=19
   const x=top?3.4:3+3.94*random(53+n)
   const y=top?-3.28:-.21-(x-3)*.57
   const z=top?2:.26
   const start=local(x*side,y,z)
   if(!start)continue
   const length=4.1+3.8*random(n+140)
   const spread=.4+.85*random(n+14)
   const phase=n*.76-23*t
   const dz=top ? .37+.62*random(64+n):-.17+.93*random(125+n)
   c.beginPath();c.moveTo(start[0],start[1])
   let end
   for(let j=1;j<=9;j++){
    const age=j/9
    const a=phase+age*9
    const p=local((x+age*(spread+.17*cos(a)))*side,y-length*age,z+age*(dz+.18*sin(a)))
    if(!p)break
    c.lineTo(p[0],p[1]);end=p
   }
   if(!end)continue
   const light=c.createLinearGradient(start[0],start[1],end[0],end[1])
   light.addColorStop(0,'#ffbf64');light.addColorStop(.24,'#ff6316')
   light.addColorStop(.57,'#ff4013b7');light.addColorStop(1,'#f8310b00')
   c.strokeStyle=light
   const width=(.08+.18*random(208+n))*start[3]
   c.globalCompositeOperation='source-over'
   c.globalAlpha=.043*flare;c.lineWidth=width*3.75;c.stroke()
   c.globalAlpha=.071*flare;c.lineWidth=width*2.58;c.stroke()
   c.globalAlpha=.094*flare;c.lineWidth=width*1.52;c.stroke()
   c.globalCompositeOperation='screen'
   c.globalAlpha=.41*flare;c.lineWidth=width*.6;c.stroke()
   c.globalAlpha=.89*flare;c.lineWidth=width*.13;c.stroke()
   if(!top&&i%2===0)glow(c,start[0],start[1],width*7,width*4,.36*flare,'plasma')
  }
  for(let i=0;i<44;i++){
   const n=i+side*911,a=(random(n)+t*(1.65+random(n+277)))%1
   const x=side*(3.3+3.56*random(n+37)+a*.37)
   const y=-2.74-7*a,z=.28+a*(random(n+71)-.36)*2.9
   const p=local(x,y,z),q=local(x,y-.63-a,z)
   if(!p||!q)continue
   c.strokeStyle=i%2?'#ffe097':'#ff8625';c.lineWidth=p[3]*.017
   c.globalAlpha=flare*smooth(0,.12,a)*smooth(1,.6,a)
   c.beginPath();c.moveTo(p[0],p[1]);c.lineTo(q[0],q[1]);c.stroke()
  }
 }
 function slipstream(c,t,w,h,project){
  const [x,y]=project.ship
  // The vanishing point follows the axis of flight as the camera swings.
  const focus=project.local(0,1000,0)
  if(!focus)return
  const fx=mix(x,focus[0],.66),fy=mix(y,focus[1],.66)
  for(let i=0;i<118;i++){
   const k=random(164+i),angle=i*2.399963
   const age=(t*(.96+k)+random(i+396))%1
   const d=.3+age*age
   const dx=w*cos(angle)*.67,dy=h*sin(angle)*.77
   const len=(.011+.093*random(117+i))*d
   c.globalAlpha=.56*smooth(.18,.82,age)*smooth(1,.73,age)
   c.lineWidth=h*(.0006+k*.0024)*d
   c.strokeStyle=t<27.77&&k>.76?'#ffb052':'#d3f2ff'
   c.beginPath()
   c.moveTo(fx+dx*d,fy+dy*d)
   c.lineTo(fx+dx*(d+len),fy+dy*(d+len));c.stroke()
  }
 }
 function mist(c,t,w,h){
  const a=smooth(28.14,28.57,t)*smooth(28.92,28.59,t)
  const b=smooth(28.67,29,t)
  if(!a&&!b)return
  c.globalCompositeOperation='source-over'
  c.globalAlpha=.22*a;c.fillStyle='#e1ecfc';c.fillRect(0,0,w,h)
  c.globalAlpha=.28*b;c.fillStyle='#94839d';c.fillRect(0,0,w,h)
  c.globalAlpha=.39*a+.21*b
  const dx=w*(.54+(t-28.58)*.84)
  c.drawImage(cloudTiles[4],dx-w*1.3,-h*1.13,w*2.2,h*3.14)
 }
 function sky(c,t,w,h,project){
  c.save()
  if(t<26.25)orbitView(c,t,w,h,project)
  else descent(c,t,w,h)
  c.restore()
 }
 function front(c,t,w,h,project){
  c.save()
  if(t<26.25)sunDisk(c,t,w,h,project,true)
  c.lineCap='round';c.lineJoin='round'
  c.globalCompositeOperation='screen'
  jets(c,t,project)
  const heat=entryHeat(t)
  if(heat>.001){
   ionWake(c,t,-1,project.local,heat)
   ionWake(c,t,1,project.local,heat)
  }
  if(t>=26.25){
   slipstream(c,t,w,h,project)
   mist(c,t,w,h)
  }
  c.restore()
 }
 return {prepare,sky,front,jets}
})()
