// Near field in metres. The distant environment is stored by azimuth and
// elevation. The meadow is sampled at the ray/ground intersection, so strafing
// moves the grass and shadows without rotating or sliding the horizon.
const meadow=(()=>{
 const base=document.createElement('canvas'),c=base.getContext('2d',{alpha:false})
 const blooms=new Image(),valley=new Image(),field=new Image()
 blooms.src='blooms.webp';valley.src='valley.webp';field.src='sward.webp'
 const groundViews=Array.from({length:24},(_,i)=>{
  const v=new Image();v.src='gear'+String(i).padStart(2,'0')+'.webp';return v
 })
 function read(im){
  let sheet=document.createElement('canvas')
  sheet.width=im.width;sheet.height=im.height
  const cc=sheet.getContext('2d',{willReadFrequently:true});cc.drawImage(im,0,0)
  let result=new Uint32Array(cc.getImageData(0,0,im.width,im.height).data.buffer)
  sheet.width=1;return result
 }
 let tex,dirt,prev='',pix,data,available=false
 const ready=Promise.all([valley.decode(),field.decode(),blooms.decode(),groundViews[22].decode()]).then(()=>{
  tex=read(valley);dirt=read(field);available=true
 }).catch(e=>console.warn('Surface textures',e))
 function shipSide(p,e,n){
  const angle=p.ship.yaw-Math.atan2(e,n)
  return groundViews[((Math.round(angle*24/TAU)%24)+24)%24]
 }
 const camera=(p)=>p.body===0&&p.h<152&&available
 function sky(p,w,h,speed){
  // Interpolate angular coordinates over short spans for the far landscape.
  const width=Math.round(Math.min(w,speed?1056:1680)),height=Math.round(width*h/w)
  const key=[width,height,p.yaw,p.pitch,p.h,p.lat,p.lon,p.fov].join(',')
  if(prev===key)return
  prev=key
  if(base.width!==width||base.height!==height){
   base.width=width;base.height=height;pix=c.createImageData(width,height);data=new Uint32Array(pix.data.buffer)
  }
  const f=height/p.fov,mid=width*.5,sy=Math.sin(p.yaw),cy=Math.cos(p.yaw)
  const tilt=Math.sin(p.pitch),ca=Math.cos(p.pitch),unit=8192/TAU,angle=p.yaw*unit+4096
  const dx=R*p.lon*Math.cos(HOME_LAT)*96+2000000000,dy=p.lat*R*96+2000000000
  const scale=Math.cos(HOME_LAT)/Math.max(.001,Math.cos(p.lat))
  let out=0
  for(let j=0;j<height;j++){
   let y=(height*.5-j-.5)/f,az=ca+tilt*y,z=y*ca-tilt
   let dist=z<0?-p.h/z:1e10
   if(dist>180){
    let x=(.5-mid)/f
    let u=angle+unit*Math.atan2(x,az),v=1460-unit*Math.atan2(z,Math.sqrt(x*x+az*az))-.24*p.h
    for(let i=0;i<width;i+=12){
     let count=Math.min(12,width-i)
     x+=count/f
     let u1=angle+unit*Math.atan2(x,az),v1=1460-unit*Math.atan2(z,Math.sqrt(x*x+az*az))-.24*p.h
     let du=u1-u,dv=(v1-v)/count
     if(du>4096)du-=8192;if(du< -4096)du+=8192;du/=count
     for(let k=0;k<count;k++,u+=du,v+=dv)data[out++]=tex[((Math.max(0,Math.min(1535,v))|0)<<13)+(u&8191)]
     u=u1;v=v1
    }
   }else{
    let m=dist*96/f,x=dx+(az*sy*dist*96+(.5-mid)*cy*m)*scale,y0=dy+az*cy*dist*96-(.5-mid)*sy*m
    let sx=cy*m*scale,ny=sy*m,blur=smooth(5,40,dist)*.7,fog=smooth(24,160,dist)
    for(let i=0;i<width;i++,x+=sx,y0+=ny){
     const g=dirt[(x&1023)+((y0&1023)<<10)]
     let b=dirt[((x/8)&1023)+(((y0/8)&1023)<<10)]
     let r=mix(g&255,b&255,blur)*(.81+(b&255)*.0021)
     let a=mix((g>>8)&255,(b>>8)&255,blur)*(.84+(b&255)*.00188)
     let l=mix((g>>16)&255,b>>16&255,blur)
     data[out++]=0xff000000|((mix(l,69,fog)|0)<<16)|((mix(a,99,fog)|0)<<8)|(mix(r,72,fog)|0)
    }
   }
  }
  c.putImageData(pix,0,0)
 }
 function draw(g,p,w,h,alpha){
  sky(p,w,h,p.speed>1)
  g.globalAlpha=alpha;g.drawImage(base,0,0,w,h)
  g.globalAlpha=1
 }
 function plants(items,pt,X,Y,cos,p,w,h,random,variant,factor){
  if(p.h>53)return
  const x0=Math.floor(X),y0=Math.floor(Y),fw=p.basis[2]
  const extra=p.h<6
  for(let j=-23;j<=23;j++)for(let i=-32;i<=32;i++){
   let a=i+x0,b=j+y0,seed=variant(a,b)
   let x=(a+random(seed+5)-X)*cos,y=b+random(seed+2)-Y
   let dist=x*x+y*y
   if(dist>505||dist<.12||x*fw[0]+y*fw[1]-p.h*fw[2]<.3)continue
   const n=dist<36&&extra?3:1
   for(let q=0;q<n;q++){
    const key=seed+47*q
    let dx=x+(q?random(key)-.5:0),dy=y+(q?random(key+1)-.5:0)
    let loc=pt(dx,dy,-p.h)
    if(!loc||loc[0]<-loc[2]||loc[0]>w+loc[2]||loc[1]<-8||loc[1]>h+loc[2])continue
    const growth=.64+.29*Math.sin(a*.6+b*.51)+.21*Math.cos(b*.63)
    const size=(.54+.83*random(key+62))*growth*(n>1&&q?.8:1.15)
    const alpha=factor*smooth(53,9,p.h)*smooth(505,150,dist)*smooth(.15,1,dist)*(q?smooth(36,13,dist):1)
    if(alpha<.015)continue
    let flower=random(key+145)>.77&&growth>.63
    items.push({pt:loc,plant:(key&15)+(flower?16:0),alpha,size,seed:key})
   }
  }
 }
 function paint(g,it,x,y,k,t,wet){
  let len=k*it.size,index=it.plant
  const sway=(.028+.04*wet)*Math.sin(t*2+it.seed*.132)
  g.drawImage(blooms,(index&7)*256,(index>>3)*256,256,256,x-(.5+sway)*len,y-.91*len,len,len)
 }
 return {draw,ready,camera,shipSide,plants,paint}
})()
