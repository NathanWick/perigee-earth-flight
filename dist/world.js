importScripts('physics.js')
let galaxy,range,zone,globe,stone,surface,ctx,pixels,W=0,H=0
async function texture(name){
 const blob=await (await fetch(name+'.webp')).blob(),bmp=await createImageBitmap(blob),w=bmp.width,h=bmp.height
 let c=new OffscreenCanvas(w,h),d=c.getContext('2d',{willReadFrequently:true});d.drawImage(bmp,0,0);bmp.close()
 let data=new Uint32Array(d.getImageData(0,0,w,h).data.buffer);c.width=c.height=1
 return data
}
let pool=[]
const shard=self.location.search==='?terrain'
async function init(){
 ;[range,stone,zone]=await Promise.all([texture('range'),texture('relief'),texture('basin')])
 ;[globe,galaxy]=await Promise.all([texture('earth'),texture('galaxy')])
 // Give helpers only the land mask and relief textures.
 if(navigator.hardwareConcurrency>=4&&(!navigator.deviceMemory||navigator.deviceMemory>=4) && typeof Worker==='function'){
  let shared=new Uint8Array(6144*(4096+3072))
  for(let i=0;i<zone.length;i++)shared[i]=zone[i]>>8
  for(let i=0;i<globe.length;i++)shared[i+zone.length]=globe[i]>>8
  for(let i=0;i<2;i++){
   try{
    let child=new Worker('world.js?terrain')
    child.postMessage({shared,stone,range})
    child.onerror=()=>{pool=pool.filter(v=>v!==child);child.terminate()}
    pool.push(child)
   }catch(e){break}
  }
 }
 postMessage({ready:true})
}
if(!shard)init().catch(e=>postMessage({error:e.message}))
// Packed linear interpolation. Texels encode cloud light, terrain, and city radiance.
function blend(a,b,m){
 let t=m*256|0,rb=a&16711935,g=a&65280
 return ((rb+((((b&16711935)-rb)*t)>>8))&16711935)|((g+((((b&65280)-g)*t)>>8))&65280)
}
function sample(data,x,y){
 let j=x|0,k=y|0,i=j+k*6144,m=x-j
 return blend(blend(data[i],data[i+1],m),blend(data[i+6144],data[i+6145],m),y-k)
}
let mask
function sampleMask(x,y,offset){
 let j=x|0,k=y|0,i=j+k*6144+offset,m=x-j
 return mix(mix(mask[i],mask[i+1],m),mix(mask[i+6144],mask[i+6145],m),y-k)|0
}
function map(lon,lat){
 if(lon>180)lon-=360;if(lon< -180)lon+=360
 let q=Math.min(lon+32,58-lon,72-lat,lat-12)
 if(mask){
   let z=q>0?sampleMask((lon+32)*(6143/90),(72-lat)*(4095/60),0):0
   if(q>=3)return z<<8
   let a=sampleMask((lon+180)*(6143/360),(90-lat)*(3071/180),6144*4096)
   return (q<=0?a:mix(a,z,q/3))<<8
 }
 let z=q>0?sample(zone,(lon+32)*(6143/90),(72-lat)*(4095/60)):0
 if(q>=3)return z
 let a=sample(globe,(lon+180)*(6143/360),(90-lat)*(3071/180))
 return q<=0?a:blend(a,z,q/3)
}
function rock(x,y){
 let a=Math.floor(x),b=Math.floor(y),u=a&2047,v=(b&2047)<<11,uu=(u+1)&2047,vv=(v+2048)&4194303
 return mix(mix(stone[v+u]&255,stone[v+uu]&255,x-a),mix(stone[vv+u]&255,stone[vv+uu]&255,x-a),y-b)
}
function terrainLight(x,y){
 let a=Math.floor(x),b=Math.floor(y),u=a&2047,v=(b&2047)<<11,uu=(u+1)&2047,vv=(v+2048)&4194303
 return blend(blend(range[v+u],range[v+uu],x-a),blend(range[vv+u],range[vv+uu],x-a),y-b)
}
function ridge(x,y){
 let a=Math.floor(x),b=Math.floor(y),u=a&2047,v=(b&2047)<<11,uu=(u+1)&2047,vv=(v+2048)&4194303
 return mix(mix(range[v+u]&255,range[v+uu]&255,x-a),mix(range[vv+u]&255,range[vv+uu]&255,x-a),y-b)
}
// Terrain is projected front to back along each sight line. The same
// continuous height field sets both the camera height and the silhouette.
function local(p,weight,left=0,right=W){
 let h=p.h,lat=p.lat/RAD,lon=p.lon/RAD
 let X=(lon+180)*111195,Y=(lat+90)*111195
 let sy=Math.sin(p.yaw),cy=Math.cos(p.yaw),ca=Math.cos(p.pitch),sa=Math.sin(p.pitch)
 let f=H/p.fov,sc=1/Math.max(.22,Math.cos(p.lat)),D=Math.sqrt(2*h*R)+175000
 let a=pixels.data,half=W*.5
 function elevation(x,y,land){
  return land*(ridge(x*.0125,y*.0125)*3.706+rock(x*.45,y*.45)*.02745+rock(x*5,y*5)*.0015)
 }
 let base=map(lon,lat),coast=smooth(91,142,base>>8&255)
 let eye=elevation(X,Y,coast)+h
 let fog=1+smooth(2300,56000,h)*.95+5*(1-smooth(0,5500,h))
 let mpp=1/f,trial=h/(.5*p.fov*ca+sa)
 if(trial<0){trial=h}
 if(weight===1)a.fill(0)
 let slope=1/(f*.63)
 for(let i=left;i<right;i++){
  let rx=(i-half)*mpp,edge=H
  let d=Math.max(.08,trial*(ca-sa*p.fov*.5)*mix(.25,.9,smooth(40,12000,h)))
  let dx=sy+rx*cy*ca,dy=cy-rx*sy*ca
  let rx2=rx*cy*sa,ry2=-rx*sy*sa
  let lastH=h,ls=coast,pr=0,pg=0,pb=0
  // Increase the spacing with projected distance rather than switching meshes.
  for(let n=0;d<D&&n<1800;n++){
   let nz=Math.max(d*.56,d*ca+h*sa),dz=Math.max(.02,nz*nz*slope/(h+d*.085))
   if(h<100&&d<2400)dz=Math.min(dz,.55+d*.009+(h/100)**3*240)
   let q=d*d/(2*R)
   let x=X+(d*dx+rx2*lastH)*sc,y=Y+d*dy+ry2*lastH
   if(d>45 && (n%5===0 || ls<1&&ls>0))ls=smooth(91,142,(map(x/111195-180,y/111195-90)>>8)&255)
   let near=sat(1-d*.0004),mid=sat(1-d*.000075)
   let u=ls>0&&mid>0?rock(x*.45,y*.45):120,v=ls>0&&near>0?rock(x*5,y*5):120
   let height=eye+q
   if(ls>0)height-=ls*(ridge(x*.0125,y*.0125)*3.706+mix(120,u,mid)*.02745+mix(120,v,near)*.0015)
   if(d<112&&h<106)height=mix(h+q,height,Math.max(smooth(25,106,h),smooth(34,112,d)))
   lastH=lastH*.52+height*.48
   let z=d*ca+height*sa,row=H*.5+f*(ca*height-sa*d)/z
   if(z>0 && row<edge){
    let end=Math.max(0,Math.floor(row))
    let mark=Math.max(0,Math.min(1,(d-42000)/140000))

    let point=terrainLight(x*.0125,y*.0125)
    let bright=(point>>8&255)*.00315+.37,grit=(point>>16&255)*.007
    let small=(u-123)*.31*mid+(v-125)*.13*near
    let fine=sat(1-d*.00017)
    if(fine>0){let dirt=rock(x*48,y*48)
    small+=fine*((dirt-123)*.18+(rock(x*330,y*330)-128)*.12)}
    let high=sat((point&255)*.021-3.25+small*.007)
    let mountain=sat((grit-.28)*2.5+small*.009+(u-125)*.002)
    let tufts=0
    if(d<380){
      let detail=stone[(Math.floor(x*29)&2047)+((Math.floor(y*29)&2047)<<11)]
      tufts=(1-d/380)*(((detail>>8&255)-125)*.38+((detail>>16&255)-128)*.17)
      small+=tufts
    }
    let R1=(78+mountain*59+small+high*77)*bright
    let G1=(98+mountain*38+small+high*86)*bright
    let B1=(59+mountain*70+small+high*108)*bright
    let r=R1,g=G1,b=B1
    if(ls<1){let wave=rock(x*.56+p.time*.84,y*2.2+p.time*2)
    let spec=(wave-127)*.14+(rock(x*7-p.time*4,y*16+p.time*7)-128)*.17*fine
    let glow=Math.max(0,spec-14)*5*(.52+.48*Math.sin(.00013*y))+13*mark
    r=mix(14+spec+glow,R1,ls);g=mix(74+spec+glow+17*ls,G1,ls);b=mix(115+spec+glow,B1,ls)}
    let light=1-1/(1+d*.000028*fog)
    r=mix(r,167,light);g=mix(g,197,light);b=mix(b,232,light)
    const dr=edge===H?0:1/(edge-end)
    for(let j=end;j<edge;j++){
     let o=(j*W+i)*4
     if(weight===1){
      const k=(j-end)*dr
      a[o]=mix(r,pr,k);a[o+1]=mix(g,pg,k);a[o+2]=mix(b,pb,k);a[o+3]=255
      continue
     }
     a[o]=mix(a[o],r,weight);a[o+1]=mix(a[o+1],g,weight);a[o+2]=mix(a[o+2],b,weight);a[o+3]=mix(a[o+3],255,weight)
    }
    pr=r;pg=g;pb=b;edge=end;if(edge===0)break
   }
   d+=dz
  }
  // Each worker fills its own sky above the terrain silhouette. No transparent
  // gaps that would leave old projected pixels in the display buffer.
  if(h<=5500&&edge>0){
   const clouds=smooth(4700,1150,h)
   for(let j=0;j<edge;j++){
    const ry=(.5*H-j)/f,up=ca*ry-sa,front=ca+sa*ry
    const el=sat(up/Math.sqrt(1+rx*rx+ry*ry)+Math.sqrt(2*h/R))
    const k=Math.sqrt(el),o=(j*W+i)*4
    let opacity=0
    if(clouds>0&&up>.025){
     const dist=(5350-h)/up
     const u=(p.lon*R+(front*sy+rx*cy)*dist*sc)*.009
     const v=(p.lat*R+(front*cy-rx*sy)*dist)*.009
     const mist=rock(u,v)+.45*rock(5*u,5*v)+.21*rock(23*u,23*v)
     opacity=clouds*smooth(.025,.21,el)*smooth(220,291,mist)*.85
    }
    a[o]=mix(194-180*k,245,opacity)
    a[o+1]=mix(218-155*k,249,opacity)
    a[o+2]=mix(243-99*k,255,opacity)
    a[o+3]=255
   }
  }
 }
}
// Perspective mapping into a fixed celestial reference frame. Only the
// endpoints of short spans need the inverse trig functions.
function fillSky(p){
 const a=pixels.data,B=p.sky,yaw0=.5,invF=p.fov/H,air=1-smooth(5500,72000,p.h)
 const tangent=Math.sqrt(p.h*(2*R+p.h))/(R+p.h),fwd=p.basis[2],right=p.basis[0],up=p.basis[1]
 for(let j=0;j<H;j++){
  let y=(H*.5-j)*invF,k=0,prevU=0,prevV=0,prevE=0
  let bx=B[2][0]+y*B[1][0],by=B[2][1]+y*B[1][1],bz=B[2][2]+y*B[1][2],e=fwd[2]+y*up[2]
  for(let i=0;i<=W+7;i+=8){
   if(i<W-1&&a[(j*W+i)*4+3]===255&&i>0&&a[(j*W+i-8)*4+3]===255){k=i;prevU=-1;continue}
   let x=(i-W*.5)*invF,n=1/Math.sqrt(1+x*x+y*y),v=(.5-(Math.asin(Math.max(-1,Math.min(1,(bz+B[0][2]*x)*n)))+.39)/2.79253)*2047
   let u=(yaw0+Math.atan2(bx+B[0][0]*x,by+B[0][1]*x)/TAU)*4607,el=Math.max(0,(e+right[2]*x)*n+tangent)
   if(!i||prevU<0){prevU=u;prevV=v;prevE=el}
   if(u-prevU>2304)prevU+=4608;if(u-prevU< -2304)prevU-=4608
   let du=(u-prevU)*.125,dv=(v-prevV)*.125,de=(el-prevE)*.125
   for(;k<i&&k<W;k++,prevU+=du,prevV+=dv,prevE+=de){
    let o=(j*W+k)*4;if(a[o+3]===255)continue
    let xu=prevU|0,yv=prevV|0,m=xu+yv*4608
    let t=prevU-xu
    let c=blend(blend(galaxy[m],galaxy[m+1],t),blend(galaxy[m+4608],galaxy[m+4609],t),prevV-yv)
    let b=(1-air)*sat(Math.min(prevU,4607-prevU,prevV,2047-prevV)*.009)
    let l=air*Math.sqrt(sat(prevE)),alpha=1-a[o+3]/255
    a[o]=mix(a[o],4+((c&255)-4)*b+190*air-180*l,alpha)
    a[o+1]=mix(a[o+1],6+((c>>8&255)-6)*b+212*air-155*l,alpha)
    a[o+2]=mix(a[o+2],13+((c>>16&255)-13)*b+230*air-120*l,alpha)
    a[o+3]=255
   }
   prevU=u;prevV=v;prevE=el
  }
 }
}
function render(p){
 let weight=1-smooth(38000,66000,p.h)
 if(weight<1)orbit(p)
 if(weight>0)local(p,weight)
 if(p.h>5500)fillSky(p)
 ctx.putImageData(pixels,0,0)
}
function orbit(p){
 let h=p.h, r=R+h,ca=Math.cos(p.pitch),sa=Math.sin(p.pitch),cr=Math.cos(p.roll),sr=Math.sin(p.roll),f=H/p.fov
 let sy=Math.sin(p.yaw),cy=Math.cos(p.yaw),sl=Math.sin(p.lat),cl=Math.cos(p.lat)
 let K=h*(2*R+h)/(r*r),g=Math.sqrt(K),lon=p.lon/RAD,lat=p.lat/RAD
 let a=pixels.data,low=1-smooth(18000,98000,h),detail=1-smooth(10000,85000,h),clouds=smooth(3500,9000,h)
 let D=h*(2*R+h),S=R+h
 a.fill(0)
 for(let i=0;i<W;i++){
  let x=(i-W*.5)/f,B=sa-ca*x*sr,A=ca*cr,den=A*A-K
  let edge=horizonY(A,B,K,x)
  let bottom=den<0?Math.min(H,Math.ceil(((-A*B-Math.sqrt(Math.max(0,K*(B*B+den*(1+x*x)))))/den)*f+H*.5)):H
  let horizon=edge*f+H*.5,y=Math.max(0,Math.ceil(horizon)),end=Math.min(H,y)
  let rim=f*(.012+.011*low)*Math.sqrt(1+x*x)
  let sunStrength=Math.max(0,p.light[2]-Math.abs(x*p.light[2]-p.light[0])*1.8)
  for(let j=Math.max(0,(horizon-rim*10)|0);j<end;j++){
   let u=(horizon-j)/rim,z=1/(1+u*1.2),v=z*z
   let o=(i+j*W)*4
   a[o]=16+221*v;a[o+1]=87+168*z;a[o+2]=255;a[o+3]=255*Math.min(1,1.85*v+.28*z)*smooth(10,5,u)*(1-.96*low)
  }
  if(y>=H)continue
  let px=0,py=0,pm=0,pt=0,yy=y
  let spacing=detail>.4?3:6
  for(;yy<=H+spacing;){
   let v=(yy-.5*H)/f,z=v*cr-x*sr,b=B+v*A
   let disc=Math.max(0,b*b-D/(S*S)*(1+x*x+v*v)),m=Math.sqrt(disc)
   let t=D/(S*(b+m)),right=(x*cr+v*sr)*t,ahead=(ca-sa*z)*t
   let east=right*cy+ahead*sy,north=ahead*cy-right*sy,d=S-b*t
   let u=lon+Math.atan2(east,d*cl-north*sl)/RAD,w=Math.asin(Math.min(1,Math.max(-1,(d*sl+north*cl)/R)))/RAD
   if(yy===y){px=u;py=w;pm=m;pt=t}
   if(u-px>180)px+=360;if(u-px< -180)px-=360
   let n=yy-y,inv=n?1/n:0,du=(u-px)*inv,dw=(w-py)*inv,dm=(m-pm)*inv,dt=(t-pt)*inv
   for(let j=y;j<yy && j<bottom;j++,px+=du,py+=dw,pm+=dm,pt+=dt){
    let tex=map(px,py),c=(tex&255)/255,land=(tex>>8)&255,city=(tex>>16)&255
    let coast=sat((land-92)*.025),ct=coast*(land-92)*.006
    let light=Math.max(0,city-9)*(1-.83*c)
    let haze=1/(1+pm*pm*14),hot=sunStrength*haze
    let tint=low+(1-low)*hot
    let red=3+ct*17+light*1.44,green=16+ct*13+light*.91,blue=38+land*.108+light*.38
    if(detail>0){
      let grain=rock(px*2800,py*2800)
      c=sat(c+detail*(grain-123)*.003)
    }
    c*=clouds
    let cloud=c*(.62+.38*haze)
    red+=cloud*(119+107*tint);green+=cloud*(139+77*tint);blue+=cloud*(153+49*tint)
    let skyMix=sat(haze*(.83+.16*hot))
    let top=1/(1+pm*pm*550)
    let rr=21+top*157+hot*96,gg=103+top*132+hot*58,bb=213+top*73
    red=mix(red,rr,skyMix);green=mix(green,gg,skyMix);blue=mix(blue,bb,skyMix)
    if(low>0){
     let air=low*(1-1/(1+pt*.000033))
     red=mix(red,184,air);green=mix(green,207,air);blue=mix(blue,234,air)
    }
    let o=(j*W+i)*4
    a[o]=red;a[o+1]=green;a[o+2]=blue;a[o+3]=255
   }
   y=yy;px=u;py=w;pm=m;pt=t
   yy+=yy-horizon<15?1:spacing
  }
 }
}
// The cloud field is anchored to geographic coordinates. Moving the eye
// through its altitude moves the layer overhead without swapping textures.
function atmosphere(p){
 let strength=smooth(3650,5650,p.h)*smooth(47000,23000,p.h)
 if(strength<=0)return
 let sa=Math.sin(p.pitch),ca=Math.cos(p.pitch),cy=Math.cos(p.yaw),sy=Math.sin(p.yaw)
 let x0=p.lon*R,y0=p.lat*R,f=H/p.fov,co=1/Math.max(.2,Math.cos(p.lat))
 let a=pixels.data
 for(let j=0;j<H;j+=2){
  let q=(j-H/2)/f,down=sa+q*ca
  if(down<.025)continue
  let t=Math.abs(p.h-5350)/down,z=t*(ca-q*sa),fade=strength*smooth(.025,.23,down)
  for(let i=0;i<W;i+=2){
   let w=t*(i-W/2)/f,u=(x0+(z*sy+w*cy)*co)*.009,v=(y0+z*cy-w*sy)*.009
   let base=rock(u,v),medium=rock(u*5,v*5),high=rock(u*23,v*23)
   let m=sat((base+medium*.45+high*.21-225)*.018)
   if(m<=0)continue
   let op=m*fade*.93,bright=Math.min(255,199+.17*high+.23*(medium-rock(u*5-1,v*5-2)))
   for(let k=j;k<j+2&&k<H;k++)for(let b=i;b<i+2&&b<W;b++){
     let o=(k*W+b)*4
     a[o]=mix(a[o],bright,op);a[o+1]=mix(a[o+1],bright+6,op);a[o+2]=mix(a[o+2],bright+15,op)
   }
  }
 }
}
async function draw(p){
 if(W!==p.w || H!==p.hgt){W=p.w;H=p.hgt;surface=new OffscreenCanvas(W,H);ctx=surface.getContext('2d');pixels=ctx.createImageData(W,H)}
 if(shard){
  local(p,1,p.left,p.right)
  ctx.putImageData(pixels,0,0,p.left,0,p.right-p.left,H)
  let img=surface.transferToImageBitmap();postMessage({img},[img]);return
 }
 if(p.h<=38000&&pool.length){
  const span=Math.ceil(W/(pool.length+1))
  let batch=pool.map((child,i)=>new Promise(resolve=>{
   child.onmessage=e=>resolve(e.data.img)
   child.onerror=()=>{pool=pool.filter(v=>v!==child);child.terminate();resolve(null)}
   child.postMessage({...p,left:(i+1)*span,right:Math.min(W,(i+2)*span)})
  }))
  local(p,1,0,span)
  const parts=await Promise.all(batch)
  if(parts.some(v=>!v)){
    local(p,1);ctx.putImageData(pixels,0,0)
  }else{
    ctx.putImageData(pixels,0,0,0,0,span,H)
    for(let i=0;i<parts.length;i++){
     let x=(i+1)*span,len=Math.min(W-x,span)
     ctx.drawImage(parts[i],x,0,len,H,x,0,len,H);parts[i].close()
    }
  }
  if(p.h>3650){pixels=ctx.getImageData(0,0,W,H);if(p.h>5500)fillSky(p);atmosphere(p);ctx.putImageData(pixels,0,0)}
 }else{render(p);if(p.h<47000){atmosphere(p);ctx.putImageData(pixels,0,0)}}
 const img=surface.transferToImageBitmap()
 postMessage({img,p},[img])
}
onmessage=e=>{
 if(e.data.shared){mask=e.data.shared;stone=e.data.stone;range=e.data.range;return}
 draw(e.data).catch(e=>postMessage({error:e.message}))
}
