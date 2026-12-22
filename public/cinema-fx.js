// The sky and atmospheric overlays are sampled at the shot clock, in chart metres.
// Only texture pixels are cached. Replaying or seeking a shot never
// advances a particle or depends on how many frames were rendered.
globalThis.cinemaFx=(()=>{
 const tau=2*Math.PI,{sin,cos,sqrt,exp,hypot,abs,min,max,floor}=Math
 const clamp=x=>min(1,max(0,x))
 const mix=(a,b,k)=>a+(b-a)*k
 const fade=(a,b,t)=>{const u=clamp((t-a)/(b-a));return u*u*(3-2*u)}
 function rand(i){
  i=Math.imul(i^i>>>16,0x7feb352d)
  i=Math.imul(i^i>>>15,0x846ca68b)
  return ((i^i>>>16)>>>0)/4294967296
 }
 const hash=(i,j)=>rand(Math.imul(i,15551)^Math.imul(j,8731))
 function noise(x,y){
  const i=floor(x),j=floor(y),u=fade(0,1,x-i),v=fade(0,1,y-j)
  return mix(mix(hash(i,j),hash(i+1,j),u),mix(hash(i,j+1),hash(i+1,j+1),u),v)
 }
 function turbulence(x,y){
  return .51*noise(x,y)+.27*noise(2*x-y,2*y+x)+.14*noise(5*y,5*x)+.08*noise(11*x,11*y)-.5
 }
 const images=new Map()
 function texture(id,w,h,paint){
  if(images.has(id))return images.get(id)
  const c=typeof OffscreenCanvas==='function'?new OffscreenCanvas(w,h):document.createElement('canvas')
  c.width=w;c.height=h
  paint(c.getContext('2d'),w,h)
  images.set(id,c)
  return c
 }
 // Underlit cloud banks and puffs share an irregular density field.
 // Difference samples along the light reveal the thin sun-facing edge.
 function plume(kind,seed){
  const sky=kind==='bank',fire=kind==='flame'
  return texture(kind+seed,sky?272:136,sky?82:136,(c,w,h)=>{
   const pixels=c.createImageData(w,h),p=pixels.data,d=new Float32Array(w*h)
   for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const x=(i+.5)*2/w-1,y=(j+.5)*2/h-1
    const u=x*(sky?5:2.2)+seed*12,v=y*1.85+seed*3
    const g=turbulence(u,v),a=y+(sky?.24*noise(u,seed+3):0)
    d[j*w+i]=.62-x*x-a*a*(sky?1.8:1)+g*1.35
   }
   for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const k=j*w+i,a=d[k],x=(i+.5)*2/w-1,y=(j+.5)*2/h-1
    const edge=fade(1,.59,x*x+y*y),b=d[k+(sky?3:7)*w]??0
    const side=clamp((a-b)*1.4+.28+.34*y)
    const heat=clamp(.7*a+.48*side+.25*y)
    const q=4*k
    if(fire){
     p[q]=245+20*heat;p[q+1]=44+214*heat;p[q+2]=5+181*heat**3
    }else if(sky){
     const rim=fade(.27,.01,a)*side
     p[q]=41+83*side+108*rim;p[q+1]=36+43*side+66*rim;p[q+2]=72+31*side+27*rim
    }else if(kind==='dust'){
     p[q]=113+116*side;p[q+1]=66+88*side;p[q+2]=50+62*side
    }else{
     p[q]=30+71*side;p[q+1]=25+41*side;p[q+2]=42+29*side
    }
    p[q+3]=255*edge*fade(sky?-.12:-.23,sky?.13:.42,a)
   }
   c.putImageData(pixels,0,0)
  })
 }
 const halos={
  amber:['#fff7ceff','#ffa551a0','#ff541a38','#f64a1900'],
  flame:['#ffffeaff','#ffcb56e6','#ff58185f','#fc360500'],
  blue:['#ffffffef','#daeaffc4','#9cbbff38','#95acff00'],
  sunset:['#ffbc71a8','#ff956b63','#f8676228','#ee546500']
 }
 function glow(c,x,y,w,h,alpha,kind='amber'){
  if(alpha<.003||!(w>0&&h>0))return
  const img=texture(kind,128,128,q=>{
   const g=q.createRadialGradient(64,64,0,64,64,64)
   halos[kind].forEach((color,i)=>g.addColorStop([0,.12,.4,1][i],color))
   q.fillStyle=g;q.fillRect(0,0,128,128)
  })
  c.globalAlpha=clamp(alpha)
  c.drawImage(img,x-w,y-h,w*2,h*2)
 }
 function sprite(c,img,x,y,w,h,a,angle=0){
  if(a<.003||!(w>0&&h>0))return
  c.save();c.globalAlpha=clamp(a);c.translate(x,y);c.rotate(angle)
  c.drawImage(img,-w*.5,-h*.5,w,h)
  c.restore()
 }
 function streak(c,x,y,u,v,width,color,alpha){
  if(alpha<=.005)return
  c.globalAlpha=clamp(alpha);c.strokeStyle=color;c.lineWidth=width
  c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
 }
 function dome(project,angle,altitude){
  return project(90000*sin(angle),90000*cos(angle),90000*altitude)
 }
 const stars=Array.from({length:1550},(_,i)=>{
  const a=i*2.3999632,z=(i+.5)/1550,r=sqrt(1-z*z)
  return {x:90000*cos(a)*r,y:90000*sin(a)*r,z:90000*z,size:rand(i+47)**6,phase:60*rand(i+5)}
 })
 function dusk(c,t,w,h,project){
  const y=Number.isFinite(project.horizon)?project.horizon:h*.62
  const band=max(h*.64,min(h*1.5,h+y*.25))
  const g=c.createLinearGradient(0,y-band,0,y+h*.18)
  for(const [stop,value] of [[0,'#060c25'],[.28,'#141b43'],[.52,'#343061'],[.69,'#774867'],
    [.78,'#c86e67'],[.85,'#f59c68'],[.89,'#ffce88'],[1,'#95616c']])g.addColorStop(stop,value)
  c.globalAlpha=1;c.fillStyle=g;c.fillRect(0,0,w,h)
  const sun=dome(project,.37,.012)
  c.globalCompositeOperation='screen'
  if(sun)glow(c,sun[0],sun[1],w*.69,h*.68,.96,'sunset')
  const scale=max(.67,h/820)
  for(const s of stars){
   const p=project(s.x,s.y,s.z)
   if(!p||p[0]<0||p[1]<0||p[0]>w||p[1]>h)continue
   const [x,v]=p,r=(.42+1.06*s.size)*scale
   const alpha=fade(.092,.44,(y-v)/band)*(.36+.61*s.size)*(.86+.14*sin(1.7*t+s.phase))
   if(alpha<.02)continue
   if(s.size>.86){
    glow(c,x,v,7*r,7*r,alpha*.65,'blue')
    if(s.size>.978){
     glow(c,x,v,r*2,r*9,alpha*.89,'blue')
     glow(c,x,v,r*8,r*1.4,alpha*.7,'blue')
    }
   }
   c.globalAlpha=alpha;c.fillStyle=s.phase<13?'#ffe0ba':'#d8e8ff'
   c.fillRect(x-r*.5,v-r*.5,r,r)
  }
  c.globalCompositeOperation='source-over'
  for(let row=0;row<3;row++){
   const n=[23,19,15][row]
   for(let i=0;i<n;i++){
    const k=i+51*row+31
    const a=(i+.18*rand(k))*tau/n+row*.55+.00048*t*(row+1)
    const p=dome(project,a,[.056,.16,.34][row]+rand(k*3)*[.072,.138,.23][row])
    if(!p||p[2]<33000)continue
    const u=90000*p[3],l=u*(.43+.46*rand(k+71)),b=u*(.038+.087*rand(k*7))
    if(p[0]<-l||p[0]>w+l||p[1]<-b||p[1]>h+b)continue
    const opacity=[.58,.77,.42][row]*(.6+.4*rand(k*3+31))
    sprite(c,plume('bank',i%5),p[0],p[1],l,b*(1+row*.28),opacity,.025*sin(a*5))
   }
  }
 }
 // A dark, broken crust over a luminous interior. The two nearest
 // mineral cells define narrow channels of exposed melt.
 function stone(){
  return texture('meteor',192,192,(c,n)=>{
   const im=c.createImageData(n,n),p=im.data
   for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=i/96-1,y=j/96-1,q=4*(j*n+i)
    const rock=turbulence(2.3*x+5,2.3*y+7)
    const r=hypot(x,y)+rock*.19
    if(r>.92)continue
    const u=x*4+.52*rock,v=y*4+.6*turbulence(9*x,9*y)
    let a=2,b=2
    for(let l=floor(u)-1;l<=floor(u)+1;l++)for(let m=floor(v)-1;m<=floor(v)+1;m++){
     const d=(u-l-hash(l,m))**2+(v-m-hash(m,l+3))**2
     if(d<a){b=a;a=d}else if(d<b)b=d
    }
    const rim=fade(.66,.93,r),crack=fade(.079,.005,b-a)
    const heat=clamp(rim+.89*crack+.26*rock),ash=clamp(.42+rock*1.12-a*.5)
    p[q]=29+78*ash+227*heat;p[q+1]=14+35*ash+169*heat**2;p[q+2]=22+21*ash+61*heat**4
    p[q+3]=255*fade(.92,.89,r)
   }
   c.putImageData(im,0,0)
  })
 }
 function meteor(project,t){
  const d=project.approach
  return project(2.3-21*d,14*d,22*d)
 }
 function approach(c,t,w,h,project){
  if(t<10.6||t>=18)return
  const head=meteor(project,t)
  if(!head)return
  const [x,y,,unit]=head,d=project.approach,age=t-10.6
  const a=fade(0,.42,age),g=fade(0,2.7,age)
  const r=min(.42*h,max(.002*h,unit*4.38))
  const wake=[],life=min(age,4.4)
  for(let i=0;i<=36;i++){
   const v=i/36,l=life*v,u=d+l
   // Expanding exhaust is sheared westwards after the head has passed.
   const p=project(2.3-21*u-4*l*l,14*u,22*u+3*l+6*l*l)
   if(!p)break
   wake.push({x:p[0],y:p[1],r:min(h*.45,p[3]*(4.12+1.68*l)*(.25+.75*g)),v})
  }
  if(wake.length<2)return
  const tangent=Math.atan2(y-wake[1].y,x-wake[1].x),u=-sin(tangent),v=cos(tangent)
  c.globalCompositeOperation='source-over'
  for(let i=wake.length-1;i>0;i-=2){
   const b=wake[i],q=b.r*(4.8+3*b.v)
   sprite(c,plume('smoke',i%4),b.x,b.y,q,q*.72,a*g*.47*(1-b.v),tangent+.26*sin(i+2*t))
  }
  c.globalCompositeOperation='screen'
  // The wake is one continuous strip in projected space. Swirling
  // filaments travel outwards from the hot core, fading into vapour.
  const last=wake.length-1,tail=wake[last]
  for(let i=0;i<=last;i++){
   const p=wake[i],b=wake[max(0,i-1)],q=wake[min(last,i+1)]
   const dx=q.x-b.x,dy=q.y-b.y,d=hypot(dx,dy)||1
   p.u=-dy/d;p.w=dx/d
   p.width=p.r*fade(1,.18,p.v)*(.93+.081*sin(17*t-21*p.v)+.052*sin(36*p.v-11*t))
   if(i%2===0)glow(c,p.x,p.y,p.r*3.8,p.r*3.8,.066*a*(1-p.v),'flame')
  }
  function ribbon(width,ink,alpha,twist=0){
   const grad=c.createLinearGradient(x,y,tail.x,tail.y)
   grad.addColorStop(0,ink);grad.addColorStop(.38,ink+'ba');grad.addColorStop(1,ink+'00')
   c.fillStyle=grad;c.globalAlpha=a*alpha;c.beginPath()
   for(const side of [-1,1])for(let j=0;j<=last;j++){
    const p=wake[side===1?j:last-j]
    const off=twist?twist+.24*sin(p.v*15-9*t+twist*3):0
    const l=(off+side*width)*p.width
    c.lineTo(p.x+p.u*l,p.y+p.w*l)
   }
   c.closePath();c.fill()
  }
  for(let j=0;j<6;j++)ribbon(1.9-.25*j,'#ff561d',.086+j*.044)
  ribbon(.61,'#ffb836',.64);ribbon(.29,'#ffe09a',.75)
  for(const off of [-1.08,-.81,-.55,.43,.66,.94])ribbon(.074,'#ffce60',.54,off)
  for(let i=0;i<92;i++){
   const k=(i*.61803399+.58*t)%1,j=min(wake.length-2,floor(k*(wake.length-1)))
   const p=wake[j],q=wake[j+1],f=k*(wake.length-1)-j
   const off=(rand(i+151)-.5)*p.r*(2+8*k)
   const m=mix(p.x,q.x,f)+off*u,n=mix(p.y,q.y,f)+off*v
   streak(c,m,n,m+(q.x-p.x)*.83,n+(q.y-p.y)*.83,max(.6,p.r*.048),'#ffc371',a*g*(1-k))
  }
  glow(c,x,y,max(r*8,h*.026),max(r*8,h*.026),a*.88)
  glow(c,x,y,h*(.12+.22*g),h*.012,a*(1-g*.56))
  glow(c,x,y,h*.008,h*.076,a*(1-g))
  c.globalCompositeOperation='source-over'
  sprite(c,stone(),x,y,r*2,r*2,a,t*1.27)
  c.globalCompositeOperation='screen'
  for(let i=0;i<19;i++){
   const b=tangent+(i/18-.5)*3.8,q=r*(.91+.08*sin(i*3+18*t))
   glow(c,x+q*cos(b),y+q*sin(b),r*.72,r*.72,a*.55,'flame')
  }
  glow(c,x+r*cos(tangent),y+r*sin(tangent),r*2,r*2,a*.66,'flame')
 }
 function sky(c,t,w,h,project){
  c.save();c.lineCap='round'
  dusk(c,t,w,h,project)
  c.restore()
 }
 function explosion(c,t,w,h,project){
  const time=t-18
  if(time<0||time>=5)return
  // Smoke and incandescence over the engine's depth-tested debris and
  // pressure front. Keep the hot core low enough to expose the ejecta.
  c.globalCompositeOperation='source-over'
  for(let i=0;i<33;i++){
   const age=time-rand(i+15)*.7
   if(age<0)continue
   const phase=i*2.39996,spread=(1-exp(-age*2.1))*(1.8+6*rand(i+94))
   const rising=rand(i+284),z=(1.8+5.5*rising)*(1-exp(-age*1.5))+age*(.43+.96*rising)
   const p=project(2.3+spread*cos(phase)+age*1.9,spread*sin(phase)+age*.85,z)
   if(!p||p[2]<1)continue
   const side=p[3]*((4.8+6*rand(i+57))*(1-exp(-age*3))+.64*age)
   const roll=phase+(i%2?1:-1)*Math.log(1+age)*.65
   const opacity=fade(.02,.58,age)*fade(10,1,age)/(1+.14*age)
   sprite(c,plume('smoke',i%4),p[0],p[1],side,side*1.07,.81*opacity,roll)
   if(age<2.5)sprite(c,plume('dust',i%4),p[0],p[1]+.18*side,side,side*.8,
    opacity*fade(2.5,.22,age)*.77,roll)
  }
  if(time>3.4)return
  for(let i=0;i<18;i++){
   const age=time-rand(i+83)*.33
   if(age<0)continue
   const f=fade(0,.13,age)*fade(1.34+1.4*rand(i+343),.47,age)
   if(f<=0)continue
   const angle=i*2.39996,r=(1-exp(-age*4))*6.5*rand(i+272)
   const p=project(2.3+r*cos(angle)+age*.5,r*sin(angle),age*(.4+rand(i+38)*3.1))
   if(!p||p[2]<1)continue
   const b=p[3]*(3.3+4.8*rand(i+335))*(1-exp(-age*10))
   c.globalCompositeOperation='source-over'
   sprite(c,plume('flame',i%4),p[0],p[1],b,b*1.22,f,angle+age*(i%2?-1.45:1.45))
   c.globalCompositeOperation='screen'
   glow(c,p[0],p[1],b*.87,b*.87,.47*f,'flame')
  }
 }
 function blastLight(c,t,w,h,project){
  const a=t-18
  if(a< -7.4||a>4)return
  const p=a<0?meteor(project,t):project(2.3,0,.64+.42*a)
  c.globalCompositeOperation='screen'
  const rim=fade(-2.75,0,a)*fade(2.1,.1,a)
  if(rim>0){
   const wash=c.createLinearGradient(0,0,0,h)
   wash.addColorStop(0,'#ff491200');wash.addColorStop(.68,'#ff5c25');wash.addColorStop(1,'#fc7221')
   c.globalAlpha=rim*.34;c.fillStyle=wash;c.fillRect(0,0,w,h)
  }
  if(p){
   const strength=a<0?.13*fade(-7.4,-6.5,a)+.54*rim:fade(3.5,0,a)
   const r=a<0?max(h*.12,min(h,p[3]*5)):h*(.64+.46*exp(-a*2))
   glow(c,p[0],p[1],r*1.3,r,strength)
   glow(c,p[0],p[1],r*2,r*.025,strength*.42)
  }
  // One continuous exposure peak, followed by an amber afterglow.
  if(a>=0){
   c.globalAlpha=.95*exp(-7.9*a)
   c.fillStyle='#fff3db';c.fillRect(0,0,w,h)
  }
 }
 // The smoke marks the landing site from far up the river. It shears
 // east as it rises from the ruins, leaving the landing pad clear.
 function aftermath(c,t,project){
  if(t<29||t>=41.32)return
  c.globalCompositeOperation='source-over'
  const opacity=fade(41.32,39,t)
  for(let i=39;i>=0;i--){
   const life=(rand(743+i)+(t-18)*.037)%1
   const age=life*min(t-18,25)
   const x=16+age*(.8+age*.071)+5*sin(i*1.4+age*.21)
   const y=11+age*.45+7*cos(i*4.2+age*.15)
   const p=project(x,y,age*(3.1+.6*rand(i+44)))
   if(!p||p[2]<6)continue
   const radius=p[3]*(6+age*(1.1+rand(23+i)))
   const a=opacity*fade(0,.08,life)*fade(1,.36,life)
   sprite(c,plume('smoke',i%4),p[0],p[1],radius,radius*1.15,.38*a,i+age*.13)
  }
 }
 function sparks(c,t,w,h,project){
  const time=t-18
  if(time<0)return
  c.globalCompositeOperation='screen'
  const thrown=time<3.6?176:0
  for(let i=-thrown;i<96;i++){
   let x,y,z,dx,dy,dz,f
   if(i<0){
    const age=time-.27*rand(i+531),angle=2.39996*i
    if(age<0)continue
    const speed=4+22*rand(i+821),vz=3+19*rand(i+271)
    const drag=exp(-age*1.12),d=(1-drag)/1.12
    x=2.3+cos(angle)*speed*d;y=sin(angle)*speed*d;z=.14+vz*d-4.905*age*age
    dx=cos(angle)*speed*drag;dy=sin(angle)*speed*drag;dz=vz*drag-9.81*age
    f=fade(2.8,.2,age)
   }else{
    const a=(time*(.1+.14*rand(i+252))+rand(i+9))%1
    f=fade(0,.17,a)*fade(1,.64,a)*fade(.13,.85,time)*fade(13.3,9.6,time)
    x=2.3+(rand(i+19)-.45)*min(28,5+3*time)+a*3+sin(i+t*1.6)*.5
    y=rand(i+66)*10-5.8
    z=.13+5*a+sin(i*3+t*2.3)*.33
    dx=.8+.8*cos(i+t*1.6);dy=.3;dz=.6+.74*cos(i*3+t*2.3)
   }
   if(z<0||f<.01)continue
   const p=project(x,y,z)
   if(!p||p[2]<.85||p[0]<0||p[0]>w||p[1]<0||p[1]>h)continue
   const r=max(.65,min(h*.006,p[3]*(.008+.015*rand(415-i))))
   const trail=i<0?.034:.048,q=project(x-trail*dx,y-trail*dy,z-trail*dz)
   f*=.71+.29*sin(t*9.2+i)
   if(q)streak(c,p[0],p[1],q[0],q[1],r,i%3?'#ff9844':'#ffdd88',f)
   glow(c,p[0],p[1],r*5,r*5,f*.89,'flame')
  }
 }
 function front(c,t,w,h,project){
  if(t<10.6)return
  c.save();c.lineCap='round'
  // Add a rotating crust and a long luminous wake to the native fireball.
  approach(c,t,w,h,project)
  explosion(c,t,w,h,project)
  aftermath(c,t,project)
  sparks(c,t,w,h,project)
  blastLight(c,t,w,h,project)
  if(t>=29&&t<29.82){
   c.globalCompositeOperation='source-over'
   c.globalAlpha=.78*fade(29.82,29,t)
   c.fillStyle='#e1d7cc';c.fillRect(0,0,w,h)
  }
  c.restore()
 }
 return {sky,front}
})()
