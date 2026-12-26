importScripts('physics.js?v=449','universe.js?v=441','climate.js?v=175')
// Compact atlases keep the same geographic extent and repeat periods.
const compact=self.location.search.startsWith('?mobile')
const mapWidth=compact?2048:6144, skyWidth=compact?1536:4608, skyHeight=compact?684:2048
const tileBits=compact?10:11,tileSize=1<<tileBits,tileMask=tileSize-1,vaporSize=compact?768:1536
let lunarMap,lunarWidth=1280,lunarRequested=false,planet=0,paint=[1,1,1]
let earthDay,surveyColour,vapor,galaxy,range,zone,globe,stone,surface,ctx,pixels,W=0,H=0
async function texture(name){
 const controller=new AbortController(),limit=setTimeout(()=>controller.abort(),45000)
 let dataBlob
 try{
  const land=/&land\b/.test(self.location.search)&&(name==='uplands'||name==='valleys')?'-2':''
  const r=await fetch(name==='moon'?'compact/moon.webp':name==='lunar'?'compact/lunar.jpg':(name==='earth-color'||compact&&name!=='ground-cover'&&name!=='uplands'&&name!=='valleys'?'compact/':'')+name+land+'.webp'+(name==='ground-cover'?'?v=72':name==='valleys'?'?v=193':name==='uplands'?'?v=234':name==='earth'?'?v=418':''),{signal:controller.signal})
  if(!r.ok)throw Error('Missing '+name+' map')
  dataBlob=await r.blob()
 }finally{clearTimeout(limit)}
 const bmp=await createImageBitmap(dataBlob),w=bmp.width,h=bmp.height
 let c=new OffscreenCanvas(w,h),d=c.getContext('2d',{willReadFrequently:true});d.drawImage(bmp,0,0);bmp.close()
 let data=new Uint32Array(d.getImageData(0,0,w,h).data.buffer);c.width=c.height=1
 return data
}
let pool=[],changes=[],regionTiles=[],snowGrid
// Both passes consume these immediately. Avoid allocating a pair per pixel.
const season={snow:0,turning:0}
function sampleSeason(state,lon,lat,z,holiday){
 if(!state||!snowGrid){
  season.snow=season.turning=0
  return season
 }
 const x=(lon+180)*512/360-.5,y=Math.max(0,Math.min(382.9999,(90-lat)*384/180-.5))
 const i=Math.floor(x),j=Math.floor(y),a=2*(j*512+(i&511)),b=2*(j*512+((i+1)&511))
 const height=mix(mix(snowGrid[a],snowGrid[b],x-i),mix(snowGrid[a+1024],snowGrid[b+1024],x-i),y-j)
 const wet=mix(mix(snowGrid[a+1],snowGrid[b+1],x-i),mix(snowGrid[a+1025],snowGrid[b+1025],x-i),y-j)/255
 const sine=Math.sin(lat*RAD),elevation=Math.max(z,height*height/7)
 season.turning=globalThis.worldClimate.canopy(sine,elevation,wet,state)
 season.snow=globalThis.worldClimate.snowCover(sine,elevation,wet,state[0],holiday*state[1])
 return season
}
function changedSurface(x,y){
 const period=2*Math.PI*R*(planet?1:Math.cos(HOME_LAT))
 for(const t of changes){
  let dx=x-t.x
  dx-=period*Math.round(dx/period)
  const i=Math.floor(32+dx*32/t.r),j=Math.floor(32+(y-t.y)*32/t.r)
  if(i>=0&&i<64&&j>=0&&j<64&&t.pixels[j*64+i])return t.pixels[j*64+i]
 }
 return 0
}
// A low-pass copy of the wind warp stops a one-pixel camera move from
// sampling unrelated billows. Prepare once on the flight worker only.
let fronts
function filterFronts(){
 const stride=compact?4:8
 fronts=new Uint32Array(192*192)
 for(let j=0;j<192;j++)for(let i=0;i<192;i++){
  let r=0,g=0,b=0
  for(let v=0;v<stride;v++){
   let k=((j*stride+v)*vaporSize+i*stride)
   for(let u=0;u<stride;u++){
    const c=vapor[k++];r+=c&255;g+=(c>>8)&255;b+=(c>>16)&255
   }
  }
  const f=1/(stride*stride)
  fronts[j*192+i]=Math.round(r*f)|(Math.round(g*f)<<8)|(Math.round(b*f)<<16)
 }
}

const shard=self.location.search.startsWith('?terrain')
async function init(){
 if(!shard)texture('lunar').then(t=>{if(!lunarMap&&t.length===1280*640)lunarMap=t}).catch(()=>{})
 if(!shard)texture('ground-cover').then(t=>{if(t.length===2048*1536)surveyColour=t}).catch(()=>{})
 if(!compact)texture('earth-color').then(t=>{if(t.length===2048*1024)earthDay=t}).catch(()=>{})
 ;[uplands,valleys]=await Promise.all([texture('uplands'),texture('valleys')])
 if(compact){
  // No copies of relief or land data in additional workers.
  for(const name of ['basin','earth','range','relief','galaxy','vapor']){
   const map=await texture(name)
   if(name==='basin')zone=map
   else if(name==='earth')globe=map
   else if(name==='range')range=map
   else if(name==='relief')stone=map
   else if(name==='galaxy')galaxy=map
   else vapor=map
  }
  filterFronts();postMessage({ready:true});return
 }
 ;[range,stone,zone]=await Promise.all([texture('range'),texture('relief'),texture('basin')])
 ;[globe,galaxy,vapor]=await Promise.all([texture('earth'),texture('galaxy'),texture('vapor')])
 filterFronts()
 // Give helpers only the land mask and relief textures.
 if(navigator.hardwareConcurrency>=4&&(!navigator.deviceMemory||navigator.deviceMemory>=4) && typeof Worker==='function'){
  for(let i=0;i<2;i++){
   try{
    let child=new Worker('world.js?terrain&v=234')
    child.postMessage({coast:coastData,islands,rivers,climate:snowGrid,forms,stone,range,vapor,uplands,valleys})
    child.onerror=()=>{pool=pool.filter(v=>v!==child);child.terminate()}
    pool.push(child)
   }catch(e){break}
  }
 }
 postMessage({ready:true})
}
// Packed linear interpolation. Texels encode cloud light, terrain, and city radiance.
function blend(a,b,m){
 let t=m*256|0,rb=a&16711935,g=a&65280
 return ((rb+((((b&16711935)-rb)*t)>>8))&16711935)|((g+((((b&65280)-g)*t)>>8))&65280)
}
function sample(data,x,y){
 if(compact){x*=2047/6143;y*=data===zone?1365/4095:1023/3071}
 let j=x|0,k=y|0,i=j+k*mapWidth,m=x-j
 return blend(blend(data[i],data[i+1],m),blend(data[i+mapWidth],data[i+mapWidth+1],m),y-k)
}
// Same texel centres, separate regional chart, and sparse high-resolution
// islands as the surface engine. This replaces the 44 MB helper mask.
let coastData,islands,uplands,valleys,rivers,forms
// Trilinear counterpart to the globe's landform sampler.
function shadeCell(data,i,sun){
 return ((data[i]-128)*(-.45*sun[0])+(data[i+1]-128)*(-.45*sun[1])+
  (data[i+2]-128)*.16+(data[i+3]-128)*.12)/127
}
function shapeAt(level,x,y,sun){
 const z=forms[level],n=512>>level,mask=n-1
 x=(x+2)*n/8192-.5;y=(y+2)*n/8192-.5
 const i=Math.floor(x),j=Math.floor(y),a=(j&mask)*n,b=((j+1)&mask)*n,l=i&mask,r=(i+1)&mask
 return mix(mix(shadeCell(z,4*(a+l),sun),shadeCell(z,4*(a+r),sun),x-i),
  mix(shadeCell(z,4*(b+l),sun),shadeCell(z,4*(b+r),sun),x-i),y-j)
}
function atlasShade(x,y,px,sun){
 const lod=Math.log2(Math.max(1,px/16)),level=Math.floor(lod)
 if(level>=9)return 0
 const fine=shapeAt(level,x,y,sun)
 const shade=lod?mix(fine,shapeAt(level+1,x,y,sun),lod-level):fine
 return shade
}
// The software globe uses the same world-space addresses as relief.h.
// Reuse this scratch buffer for the colour, height and signed slope.
const taps=new Float64Array(20)
let lastRockX,lastRockY,siteCount=0
function rockSites(x,y){
 if(lastRockX===x&&lastRockY===y)return siteCount
 lastRockX=x;lastRockY=y
 const edge=Math.max(Math.abs(x),Math.abs(y))
 const mouth=Math.max(Math.min(Math.abs(x+98304),Math.abs(x+131072)),Math.abs(y-2112)-2112)
 const mixIn=smooth(10500,16500,edge)*smooth(900,3300,mouth)
 let n=0
 if(mixIn>0){
  const q=(y-2368)/3584,p=(x-3072)/4096-.5*q
  const i=Math.floor(p),j=Math.floor(q),s=+(p-i+q-j>1)
  let sum=0
  for(let k=0;k<3;k++){
   const a=i+(k===0?s:+(k===1)),b=j+(k===0?s:+(k===2))
   const u=x-(3072+a*4096+b*2048),v=y-(2368+b*3584)
   const t=.75-(u*u+v*v)/16777216
   if(t<=0)continue
   let h=Math.imul(a-322,0x63641363)+Math.imul(b-50,0x9e3779b1)
   h=Math.imul(h^h>>>16,0x7feb352d);h=Math.imul(h^h>>>15,0x846ca68b);h^=h>>>16
   const r=h>>>22,tan=(h>>24)*(.41421356/128),f=(r&2?-1:1)/(1+tan*tan)
   const cs=(1-tan*tan)*f,sn=2*tan*f
   const ca=r&1?-sn:cs,sa=r&1?cs:sn
   taps[n++]=7168+4*(h&2047)+ca*u-sa*v
   taps[n++]=1344+4*(h>>>11&2047)+sa*u+ca*v
   taps[n++]=ca;taps[n++]=t*t;taps[n++]=sa;sum+=t*t
  }
  for(let k=3;k<n;k+=5)taps[k]*=mixIn/sum
 }
 if(mixIn<1){taps[n++]=x;taps[n++]=y;taps[n++]=1;taps[n++]=1-mixIn;taps[n++]=0}
 return siteCount=n
}
const rotatedSun=[0,0]
function formLight(x,y,px,sun){
 if(px>=2700)return 1
 const n=rockSites(x,y)
 let shade=0
 for(let k=0;k<n;k+=5){
  const cs=taps[k+2],sn=taps[k+4]
  rotatedSun[0]=cs*sun[0]-sn*sun[1]
  rotatedSun[1]=sn*sun[0]+cs*sun[1]
  shade+=taps[k+3]*atlasShade(taps[k],taps[k+1],px,rotatedSun)
 }
 return 1+Math.min(.25,Math.max(-.27,shade))*mix(1,.52,smooth(28,360,px))*(1-smooth(320,2700,px))
}

function shoreCubic(a,b,c,d,f){
 const s=1-f
 return (a*s*s*s+b*(4-6*f*f+3*f*f*f)+c*(4-6*s*s+3*s*s*s)+d*f*f*f)/6
}
function coverage(lon,lat){
 if(planet)return 1
 if(!coastData)return smooth(91,142,map(lon,lat)>>8&255)
 let u=lon/360+.5,v=Math.min(.999999,Math.max(.000001,.5-lat/180))
 u-=Math.floor(u)
 const a=4*(u-148/360),b=3*(v-.1),basin=a>.001&&a<.999&&b>.001&&b<.999
 if(basin){u=a;v=b}
 const w=basin?1536:2048,x=u*w-.5,y=Math.max(0,Math.min(1022.999,v*1024-.5))
 const lo=Math.floor(x),l=lo<0?w-1:lo,r=l===w-1?0:l+1,top=Math.floor(y),k=(basin?2097152:0)+top*w
 const data=coastData
 let value=mix(mix(data[k+l],data[k+r],x-lo),mix(data[k+l+w],data[k+r+w],x-lo),y-top)
 if(value>0&&value<255){
  const left=l?l-1:w-1,right=r===w-1?0:r+1
  const line=i=>shoreCubic(data[i+left],data[i+l],data[i+r],data[i+right],x-lo)
  const b=shoreCubic(line(top?k-w:k),line(k),line(k+w),line(top<1022?k+2*w:k+w),y-top)
  value=mix(value,b,smooth(0,58,value)*smooth(255,197,value))
 }
 if(value<181&&islands){
  const cx=u*6144,cy=v*(basin?4096:3072),i=Math.floor(cx/16),j=Math.floor(cy/16)
  const addr=(j+(basin?192:0))*768+i*2,index=islands[addr]+islands[addr+1]*256-1
  if(index>=0){
   const fx=cx+.5-i*16,fy=cy+.5-j*16
   const idx=(448+18*Math.floor(index/42)+Math.floor(fy))*768+18*(index%42)+Math.floor(fx)
   value=Math.max(value,mix(mix(islands[idx],islands[idx+1],fx%1),mix(islands[idx+768],islands[idx+769],fx%1),fy%1))
  }
 }
 if(value<=65||value>=196)return value>=196?1:0
 const s=lon/360+.5,t=.5-lat/180
 return smooth(80,181,value+6*Math.sin(TAU*(733*s-361*t))+1.5*Math.sin(TAU*(1591*s+1793*t)))
}
// Return elevation in the top byte and material in the low three bytes.
function terrainField(x,y){
 const region=x>=-6080&&x<10176&&Math.abs(y)<6080
 if(region)return terrainTexel(x,y,true)
 const n=rockSites(x,y)
 if(n===5)return terrainTexel(taps[0],taps[1],false)
 let r=0,g=0,b=0,z=0
 for(let k=0;k<n;k+=5){
  const val=terrainTexel(taps[k],taps[k+1],false),w=taps[k+3]
  r+=w*(val&255);g+=w*((val>>>8)&255);b+=w*((val>>>16)&255);z+=w*(val>>>24)
 }
 return Math.round(r)|(Math.round(g)<<8)|(Math.round(b)<<16)|(Math.round(z)<<24)
}
function terrainTexel(x,y,region){
 const field=region?valleys:uplands
 const a=(x+(region?6144:0))/16,b=(y+(region?6144:0))/16
 const i=Math.floor(a),j=Math.floor(b),k=region?i:i&511,l=region?k+1:(k+1)&511
 const top=region?1024*j:(j&511)*512,bot=region?top+1024:(top+512)&262143
 const A=field[top+k],B=field[top+l],C=field[bot+k],D=field[bot+l],u=a-i,v=b-j
 const z=mix(mix(A>>>24,B>>>24,u),mix(C>>>24,D>>>24,u),v)
 return blend(blend(A,B,u),blend(C,D,u),v)|(Math.round(z)<<24)
}
function map(lon,lat){
 if(planet)return 255<<8
 if(lon>180)lon-=360;if(lon< -180)lon+=360
 let q=Math.min(lon+32,58-lon,72-lat,lat-12)
 let z=q>0?sample(zone,(lon+32)*(6143/90),(72-lat)*(4095/60)):0
 if(q>=3)return z
 let a=sample(globe,(lon+180)*(6143/360),(90-lat)*(3071/180))
 return q<=0?a:blend(a,z,q/3)
}
function rock(x,y){
 if(compact){x*=.5;y*=.5}
 let a=Math.floor(x),b=Math.floor(y),u=a&tileMask,v=(b&tileMask)<<tileBits,uu=(u+1)&tileMask,vv=(v+tileSize)&(tileSize*tileSize-1)
 return mix(mix(stone[v+u]&255,stone[v+uu]&255,x-a),mix(stone[vv+u]&255,stone[vv+uu]&255,x-a),y-b)
}
function terrainLight(x,y){
 if(compact){x*=.5;y*=.5}
 let a=Math.floor(x),b=Math.floor(y),u=a&tileMask,v=(b&tileMask)<<tileBits,uu=(u+1)&tileMask,vv=(v+tileSize)&(tileSize*tileSize-1)
 return blend(blend(range[v+u],range[v+uu],x-a),blend(range[vv+u],range[vv+uu],x-a),y-b)
}
function ridge(x,y){
 if(compact){x*=.5;y*=.5}
 let a=Math.floor(x),b=Math.floor(y),u=a&tileMask,v=(b&tileMask)<<tileBits,uu=(u+1)&tileMask,vv=(v+tileSize)&(tileSize*tileSize-1)
 return mix(mix(range[v+u]&255,range[v+uu]&255,x-a),mix(range[vv+u]&255,range[vv+uu]&255,x-a),y-b)
}
// Terrain is projected front to back along each sight line. The same
// continuous height field sets both the camera height and the silhouette.
function scanStart(trial,ca,sa,fov,h){
 const bottom=trial*(ca-sa*fov*.5)
 return bottom<0?bottom*1.35:Math.max(.08,bottom*mix(.25,.9,smooth(40,12000,h)))
}
function local(p,weight,left=0,right=W){
 let h=p.h,lat=p.lat/RAD,lon=p.lon/RAD
 let X=(lon+180)*(RAD*R),Y=(lat+90)*(RAD*R)
 let sy=Math.sin(p.yaw),cy=Math.cos(p.yaw),ca=Math.cos(p.pitch),sa=Math.sin(p.pitch)
 let f=H/p.fov,sc=1/Math.max(.01,Math.cos(p.lat)),D=Math.sqrt(2*h*R)+175000
 let a=pixels.data,half=W*.5
 function elevation(x,y,land){
  return land*(ridge(x*.0125,y*.0125)*3.706+rock(x*.45,y*.45)*.02745+rock(x*5,y*5)*.0015)
 }
 let coast=coverage(lon,lat)
 const ox=(p.lon-HOME_LON)*R*Math.cos(HOME_LAT),oy=(p.lat-HOME_LAT)*R
 const matchEye=!planet&&valleys?smooth(41500,12500,h):0
 const patch=p.survey,weightLocal=patch?.weight||0,valleyMix=planet?0:smooth(5900,1450,h)
 let eye=elevation(X,Y,coast)
 if(matchEye)eye=mix(eye,((terrainField(ox,oy)>>>24)-32)*5*coast,matchEye)
 eye=(weightLocal?mix(eye,patch.eye,weightLocal):eye)*(planet?1:smooth(24000,5500,h))+h
 const pages=weightLocal?[patch,...(patch.children||[])]:[],weights=[0,0,0]
 function surveyed(patch,e,n){
  const x=(patch.dx+e)/patch.step+64,y=(patch.dy+n)/patch.step+64
  const i=Math.floor(x),j=Math.floor(y),k=i+128*j,a=patch.data
  if(i<0||i>=127||j<0||j>=127)return patch.eye
  const u=x-i,v=y-j
  const decode=x=>x+Math.max(0,x-61440)*7,base=decode(a[k])
  return (base+(decode(a[k+(u>v?1:128)])-base)*Math.abs(u-v)+(decode(a[k+129])-base)*Math.min(u,v))*.125-2048
 }
 let fog=.000012*8150*(1-Math.exp(-h/8150))/h+.000031*Math.exp(-h/2200)
 const mu=p.sun[2],day=smooth(-.086,.118,mu),gold=Math.exp(-Math.abs(mu)*14)
 const lr=.125+.875*day+.37*gold,lg=.19+.81*day+.067*gold,lb=.32+.68*day-.08*gold
 let wet=p.weather[1],veil=wet*smooth(5500,1700,h),shade=1-wet*.29
 const shadow=3750/Math.max(.18,mu),time=p.cloudTime??p.time
 const wX=(Math.PI*R+16*time-p.sun[0]*shadow*sc)*.016,wY=(Math.PI*.5*R+5*time-p.sun[1]*shadow)*.016
 let mpp=1/f,trial=h/(.5*p.fov*ca+sa)
 if(trial<0){trial=h}
 if(weight===1)a.fill(0)
 let slope=1/(f*.63)
 for(let i=left;i<right;i++){
  let rx=(i-half)*mpp,edge=H
  // A nadir view sees ground *behind* the camera's horizontal origin.
  // Clamping to zero stretched the centre scanline over the lower screen.
  let d=scanStart(trial,ca,sa,p.fov,h)
  let dx=sy+rx*cy*ca,dy=cy-rx*sy*ca
  let rx2=rx*cy*sa,ry2=-rx*sy*sa
  let lastH=h,ls=coast,pr=0,pg=0,pb=0
  // Increase the spacing with projected distance rather than switching meshes.
  for(let n=0;d<D&&n<1800;n++){
   let nz=Math.max(d*.56,d*ca+h*sa),dz=Math.max(.02,nz*nz*slope/(h+d*.085))
   if(h<100&&d<2400)dz=Math.min(dz,.55+d*.009+(h/100)**3*240)
   // The whole ray contributes to curvature, including its lateral offset.
   let lateral=rx*(d*ca+lastH*sa)
   let q=(d*d+lateral*lateral)/(2*R)
   let x=X+(d*dx+rx2*lastH)*sc,y=Y+d*dy+ry2*lastH
   const east=(x-X)/sc,north=y-Y,dist=Math.sqrt(east*east+north*north)
   const chartE=east*.835711526*sc
   if(n%4===0||dist<12000||ls>0&&ls<1){
    ls=coverage(lon+east*sc/(R*RAD),lat+north/(R*RAD))
   }
   const edit=!planet&&changes.length?changedSurface(ox+chartE,oy+north):0
   const surfaceLand=ls
   if(edit===0xff593214)ls=0
   // Filter each frequency by screen footprint, including straight down.
   const metres=nz*mpp
   let near=sat(1-d*.0004)*smooth(.65,.17,metres),mid=sat(1-d*.000075)*smooth(7,1.8,metres)
   let u=ls>0&&mid>0?rock(x*.45,y*.45):120,v=ls>0&&near>0?rock(x*5,y*5):120
   let height=eye+q
   if(ls>0)height-=ls*(ridge(x*.0125,y*.0125)*3.706+mix(120,u,mid)*.02745+mix(120,v,near)*.0015)
   const match=ls>0?matchEye*smooth(17700,6900,dist):0
   const field=match?terrainField(ox+chartE,oy+north):0
   if(match)height=mix(height,eye+q-((field>>>24)-32)*5*ls,match)
   let approach=0
   if(weightLocal&&dist<(p.godSurvey?16500:5700)&&ls>.18){
    const radius=Math.hypot(chartE,north)
    for(let l=0;l<pages.length;l++){
     const t=pages[l]
     weights[l]=0
     if(!t?.weight)continue
     const edge=Math.max(Math.abs(t.dx+chartE),Math.abs(t.dy+north))/t.step
     // A high map view needs the entire survey, including the back
     // half of the frame. Feather from the last valid rows as in gridTint.
     const extent=p.godSurvey&&l===0?smooth(61,41,edge):smooth(44,26,radius/t.step)
     const a=t.weight*extent*smooth(63,60,edge)*smooth(6,2,metres/t.step)*smooth(.18,.96,ls)
     const v=l===0?mix(.24,1,smooth(19,105,metres)):l===1?mix(.72,1,smooth(8,24,metres)):1
     weights[l]=a*v
     if(weights[l]>0){
      height=mix(height,eye+q-surveyed(t,chartE,north),weights[l])
      approach=l+1
     }
    }
   }
   if(d<112&&h<106)height=mix(h+q,height,Math.max(smooth(25,106,h),smooth(34,112,d)))
   lastH=lastH*.52+height*.48
   let z=d*ca+height*sa,row=H*.5+f*(ca*height-sa*d)/z
   if(z>0 && row<edge){
    let end=Math.max(0,Math.floor(row))
    let mark=Math.max(0,Math.min(1,(d-42000)/140000))

    let point=terrainLight(x*.0125,y*.0125)
    let bright=(point>>8&255)*.00315+.37,grit=(point>>16&255)*.007
    let small=(u-123)*.31*mid+(v-125)*.13*near
    let fine=sat(1-d*.00017)*smooth(.25,.04,metres)
    if(fine>0){let dirt=rock(x*48,y*48)
    small+=fine*((dirt-123)*.18+(rock(x*330,y*330)-128)*.12)}
    let high=sat((point&255)*.021-3.25+small*.007)
    let mountain=sat((grit-.28)*2.5+small*.009+(u-125)*.002)
    let tufts=0
    if(d<380&&metres<.3){
      let detail=stone[(Math.floor(x*(compact?14.5:29))&tileMask)+((Math.floor(y*(compact?14.5:29))&tileMask)<<tileBits)]
      tufts=smooth(.3,.06,metres)*(1-d/380)*(((detail>>8&255)-125)*.38+((detail>>16&255)-128)*.17)
      small+=tufts
    }
    let R1=(78+mountain*59+small+high*77)*bright
    let G1=(98+mountain*38+small+high*86)*bright
    let B1=(59+mountain*70+small+high*108)*bright
    let r=R1,g=G1,b=B1
    if(match){
     r=mix(r,field&255,match);g=mix(g,field>>8&255,match);b=mix(b,field>>16&255,match)
    }
    if(ls<1){
     const spec=(rock(x*.002+p.time*.03,y*.003+p.time*.04)-127)*.09*smooth(110,22,metres)
     const aa=Math.min(.028,Math.max(.0002,metres/4400))
     const t=smooth(.046-aa,.046+aa,ls),dry=smooth(.17-aa,.17+aa,ls)
     r=mix(26+spec,mix(228,r,dry),t)
     g=mix(109+spec,mix(206,g,dry),t)
     b=mix(131+spec,mix(155,b,dry),t)
    }
    for(let l=0;l<approach;l++){
     const patch=pages[l]
     if(!weights[l]||!patch?.color)continue
     const ex=(patch.dx+chartE)/patch.step+64,ny=(patch.dy+north)/patch.step+64
     const i=Math.floor(ex),j=Math.floor(ny),k=(i+j*128)*4,c=patch.color
     if(i>=0&&i<127&&j>=0&&j<127){
      const tint=t=>mix(mix(c[k+t],c[k+t+4],ex-i),mix(c[k+512+t],c[k+516+t],ex-i),ny-j)
      // Keep inland water through the surface-to-orbit handoff. The
      // colour page carries coverage in alpha on the 128 m survey.
      const q=l===0&&p.godSurvey?Math.max(weights[l],patch.weight*tint(3)/255*smooth(61,49,Math.max(Math.abs(ex-64),Math.abs(ny-64)))):weights[l]
      r=mix(r,tint(0),q);g=mix(g,tint(1),q);b=mix(b,tint(2),q)
     }
    }
    let snowOnLand=0
    if(!planet&&ls>.25&&p.snowState){
     const holiday=smooth(970,560,Math.max(Math.abs(ox+chartE),Math.abs(oy+north)))
     const cover=sampleSeason(p.snowState,lon+east*sc/(R*RAD),lat+north/(R*RAD),eye+q-height,holiday)
     const snow=cover.snow*smooth(.25,.45,ls)
     snowOnLand=snow
     const amber=cover.turning*smooth(.25,.45,ls)*smooth(-18,14,g-r)*(1-smooth(122,191,b))
     r=mix(r,180+small,amber);g=mix(g,105+small,amber);b=mix(b,37+small,amber)
     r=mix(r,216+small,snow);g=mix(g,232+small,snow);b=mix(b,249+small,snow)
    }
    if(forms&&!planet&&ls>.25){
     const ax=ox+chartE,ay=oy+north
     const strength=smooth(10500,26500,Math.max(Math.abs(ax),Math.abs(ay)))*smooth(.25,.92,ls)
     const light=mix(1,formLight(ax,ay,Math.max(metres,metres*nz/(h+d*.085)),p.sun),strength)
     r*=light;g*=light;b*=light
    }
    if(match&&rivers){
     const cx=(ox+chartE+6144)/8,cy=(oy+north+6144)/8
     if(cx>=0&&cy>=0&&cx<2047&&cy<1535){
      const idx=Math.floor(cx)+Math.floor(cy)*2048
      const water=match*mix(mix(rivers[idx],rivers[idx+1],cx%1),mix(rivers[idx+2048],rivers[idx+2049],cx%1),cy%1)/255
      r=mix(r,19,water);g=mix(g,143,water);b=mix(b,160,water)
     }
    }
    if(edit&&edit!==0xff593214){
     const snow=edit===0xff966a24?0:snowOnLand
     r=mix(edit&255,216+small,snow);g=mix(edit>>8&255,232+small,snow);b=mix(edit>>16&255,249+small,snow)
    }
    if(d<84000){
     const cloud=(vaporAt(x*.016-wX,y*.016-wY)&255)/255+p.weather[0]
     const shadeFactor=1-.23*smooth(.43,.7,cloud)*smooth(84000,50000,d)
     r*=shadeFactor;g*=shadeFactor;b*=shadeFactor
    }
    let light=1-Math.exp(-Math.sqrt(d*d+h*h)*fog-Math.abs(d)*veil*.00056)
    if(valleyMix&&!p.godSurvey){
     const q=Math.abs(d)*(.000067+.00058*wet)
     const depth=p.aerial===false?0:.000041*d*smooth(240,1900,d)*(1-smooth(180,3100,h))
     light=mix(light,1-(1-smooth(5500,9000,d))/((1+q+q*q)*(1+depth)),valleyMix)
    }
    r=mix(r*shade,167-86*veil,light);g=mix(g*shade,197-94*veil,light);b=mix(b*shade,232-104*veil,light)
    if(!planet){
     // Reflect the local light along the water plane, with a wider
     // glitter trail over the wind-ruffled surface.
     const l=1/Math.sqrt(d*d+height*height),refl=(-(x-X)/sc*p.sun[0]-(y-Y)*p.sun[1]+height*mu)*l
     const spec=(1-ls)*smooth(-.016,.015,mu)*Math.pow(sat(refl),78)*(1-light)
     r=r*lr+spec*263;g=g*lg+spec*148;b=b*lb+spec*58
    }
    if(planet){
     let luminance=.27*r+.6*g+.13*b
     r=paint[0]*luminance*2.1;g=paint[1]*luminance*2.1;b=paint[2]*luminance*2.1
    }
    const dr=edge===H?0:1/(edge-end)
    // At long slant ranges retain the exact spherical silhouette.
    let tint=weight===1?1:weight*(1-smooth(110000,270000,d)*smooth(38000,54000,h))
    for(let j=end;j<edge;j++){
     let o=(j*W+i)*4
     // Use identical interpolation in both paths. Switching from flat
     // spans to gradients at full weight made the 38 km boundary flash.
     const k=(j-end)*dr,rr=mix(r,pr,k),gg=mix(g,pg,k),bb=mix(b,pb,k)
     if(weight===1){
      a[o]=rr;a[o+1]=gg;a[o+2]=bb;a[o+3]=255
      continue
     }
     a[o]=mix(a[o],rr,tint);a[o+1]=mix(a[o+1],gg,tint);a[o+2]=mix(a[o+2],bb,tint);a[o+3]=mix(a[o+3],255,tint)
    }
    pr=r;pg=g;pb=b;edge=end;if(edge===0)break
   }
   ls=surfaceLand
   d+=dz
  }
  // All sky pixels take the same optical path down to the surface.
  // Clear the unfilled part of this column even when reusing a worker.
  if(weight===1)for(let j=0;j<edge;j++)a[(j*W+i)*4+3]=0
 }
}
// Perspective mapping into a fixed celestial reference frame. Only the
// endpoints of short spans need the inverse trig functions.
function fillSky(p){
 const path=airProfile.build(p.h),scale=.5*(1+p.h/R)**2
 const a=pixels.data,B=p.sky,yaw0=.5,invF=p.fov/H,air=1-Math.exp(-6*Math.exp(-p.h/10200))
 const orbital=planet===0?smooth(150000,500000,p.h):0
 const haloScale=95*Math.max(1,p.h/4000000)
 const tangent=Math.sqrt(p.h*(2*R+p.h))/(R+p.h),fwd=p.basis[2],right=p.basis[0],up=p.basis[1]
 for(let j=0;j<H;j++){
  let y=(H*.5-j)*invF,k=0,prevU=0,prevV=0,prevE=0
  let bx=B[2][0]+y*B[1][0],by=B[2][1]+y*B[1][1],bz=B[2][2]+y*B[1][2],e=fwd[2]+y*up[2]
  for(let i=0;i<=W+7;i+=8){
   if(i<W-1&&i>0&&a[(j*W+i)*4+3]===255){
    // Endpoints can both be terrain while a sliver of sky lies between
    // them. Never skip unsampled pixels at a silhouette.
    let full=true
    for(let a0=k;a0<i;a0++)if(a[(j*W+a0)*4+3]!==255){full=false;break}
    if(full){k=i;prevU=-1;continue}
   }
   let x=(i-W*.5)*invF,n=1/Math.sqrt(1+x*x+y*y),v=(.5-(Math.asin(Math.max(-1,Math.min(1,(bz+B[0][2]*x)*n)))+.39)/2.79253)*(skyHeight-1)
   let u=(yaw0+Math.atan2(bx+B[0][0]*x,by+B[0][1]*x)/TAU)*(skyWidth-1),el=Math.max(0,(e+right[2]*x)*n+tangent)
   if(!i||prevU<0){prevU=u;prevV=v;prevE=el}
   if(u-prevU>(skyWidth*.5))prevU+=skyWidth;if(u-prevU< -(skyWidth*.5))prevU-=skyWidth
   let du=(u-prevU)*.125,dv=(v-prevV)*.125,de=(el-prevE)*.125
   for(;k<i&&k<W;k++,prevU+=du,prevV+=dv,prevE+=de){
    let o=(j*W+k)*4;if(a[o+3]===255)continue
    let xu=prevU|0,yv=prevV|0,m=xu+yv*skyWidth
    let t=prevU-xu
    let c=blend(blend(galaxy[m],galaxy[m+1],t),blend(galaxy[m+skyWidth],galaxy[m+skyWidth+1],t),prevV-yv)
    let b=.71*(1-air)*sat(Math.min(prevU,(skyWidth-1)-prevU,prevV,(skyHeight-1)-prevV)*.009)
    let l=air*Math.sqrt(sat(prevE)),alpha=1-a[o+3]/255
    a[o]=mix(a[o],4+((c&255)-4)*b+190*air-180*l,alpha)
    a[o+1]=mix(a[o+1],6+((c>>8&255)-6)*b+212*air-155*l,alpha)
    a[o+2]=mix(a[o+2],13+((c>>16&255)-13)*b+230*air-120*l,alpha)
    // Distance above the true tangent, including both sides and the
    // lower rim when the entire globe is visible.
    if(!planet){
     const xx=(k-W*.5)*invF,inv=1/Math.sqrt(1+xx*xx+y*y)
     const dz=(e+right[2]*xx)*inv,idx=1024+4*Math.round(255*Math.sqrt(sat((dz+tangent)*scale)))
     const scatter=path[idx+3]/255,alignment=inv*(p.light[2]+xx*p.light[0]+y*p.light[1])
     const mu=(p.sun[2]+alignment*scatter)/Math.sqrt(Math.max(.000001,1+scatter*(scatter+2*dz)))
     const lit=smooth(-.126,.094,mu),dusk=Math.exp(-Math.abs(mu)*12)*(.2+.8*Math.max(0,alignment)**5)
     const disc=alignment>.999985?220:0
     const high=smooth(2400,21600,p.h)
     const tr=path[idx]/255,tg=path[idx+1]/255,tb=path[idx+2]/255
     a[o]=mix(a[o]*(.12+.88*lit)+105*dusk,((c&255)*.09+4)*tr+(1-tr)*(6+174*lit+222*dusk),high)+disc
     a[o+1]=mix(a[o+1]*(.19+.81*lit)+35*dusk,((c>>8&255)*.09+5)*tg+(1-tg)*(11+198*lit+69*dusk),high)+disc*.8
     a[o+2]=mix(a[o+2]*(.32+.68*lit),((c>>16&255)*.09+9)*tb+(1-tb)*(23+227*lit+7*dusk),high)+disc*.5
    }else if(orbital&&prevE*haloScale<20){
     // A skipped opaque span has no valid left endpoint to interpolate.
     const u=(k-W*.5)*invF
     const above=Math.max(0,(e+right[2]*u)/Math.sqrt(1+u*u+y*y)+tangent)
     const rim=orbital*Math.exp(-above*haloScale*.76)
     a[o]+=rim*(32+118*rim);a[o+1]+=rim*(112+99*rim);a[o+2]+=rim*217
    }
    a[o+3]=255
   }
   prevU=u;prevV=v;prevE=el
  }
 }
}
function render(p){
 // Retain one spherical ray solution for relief and coastlines until
 // local terrain can be resolved. A planar pass here ghosts the globe.
 let weight=1-smooth(38000,planet?173000:112000,p.h)
 if(weight<1)orbit(p)
 if(weight>0)local(p,weight)
 fillSky(p)
 ctx.putImageData(pixels,0,0)
}
// The same dry geographic pages as the GPU. Weights normalize only
// over land, so a blank coastal sample cannot darken a neighbouring bank.
// Filter once per upload. The GPU uses the mip chain for this step.
// Keep alpha premultiplied when smoothing across water and ice.
function regionalPixels(src,layer){
 const row=new Uint8Array(65536),out=new Uint8Array(65536)
 const retain=[.12,.28,.53][layer]
 for(let j=2;j<126;j++)for(let i=8+j*512;i<504+j*512;i++)
  row[i]=(src[i-8]+4*src[i-4]+6*src[i]+4*src[i+4]+src[i+8]+8)>>4
 for(let j=4;j<124;j++)for(let i=16+j*512;i<496+j*512;i++){
  const mean=(row[i-1024]+4*row[i-512]+6*row[i]+4*row[i+512]+row[i+1024])/16
  out[i]=Math.round(mix(mean,src[i],retain))
 }
 return new Uint32Array(out.buffer)
}
const localCover=new Float32Array(4)
function regionAt(pages,east,north,px){
 let r=0,g=0,b=0,w=0
 for(let n=pages.length-1;n>=0&&w<1;n--){
  const t=pages[n],d=regionTiles[n]
  if(!t||!d)continue
  const dx=(east+t.dx)/t.step,dy=(north+t.dy)/t.step,edge=Math.max(Math.abs(dx),Math.abs(dy))
  const radius=(east*east+north*north)/(t.step*t.step)
  if(edge>=59||radius>=2304||px>t.step*3)continue
  const x=dx+64,y=dy+64,i=Math.floor(x),j=Math.floor(y),k=i+128*j
  const a=d[k],u=d[k+1],v=d[k+128],z=d[k+129]
  const area=mix(mix(a>>>24,u>>>24,x-i),mix(v>>>24,z>>>24,x-i),y-j)
  if(area<66)continue
  const c=blend(blend(a,u,x-i),blend(v,z,x-i),y-j)
  const f=(1-w)*t.weight*smooth(48,28,Math.sqrt(radius))*smooth(59,52,edge)*smooth(66,232,area)*smooth(3,1,px/t.step)
  const scale=f*255/area
  r+=(c&255)*scale;g+=(c>>8&255)*scale;b+=(c>>16&255)*scale;w+=f
 }
 localCover[0]=r;localCover[1]=g;localCover[2]=b;localCover[3]=w
 return w
}
function orbit(p){
 let h=p.h, r=R+h,ca=Math.cos(p.pitch),sa=Math.sin(p.pitch),cr=Math.cos(p.roll),sr=Math.sin(p.roll),f=H/p.fov
 let sy=Math.sin(p.yaw),cy=Math.cos(p.yaw),sl=Math.sin(p.lat),cl=Math.cos(p.lat)
 let K=h*(2*R+h)/(r*r),g=Math.sqrt(K),lon=p.lon/RAD,lat=p.lat/RAD
 let a=pixels.data,low=1-smooth(18000,98000,h),detail=1-smooth(10000,85000,h),clouds=smooth(34000,345000,h)
 let D=h*(2*R+h),S=R+h
 const orbital=!planet,optics=airProfile.build(h)
 const patches=p.regions?.some(Boolean)&&p.regions,unitX=RAD*R*Math.cos(HOME_LAT)
 const relief=orbital?smooth(21000,98000,h)*smooth(550000,225000,h):0
 const regional=orbital&&p.weather[0]>=-.95?smooth(10500,56000,h):0
 const cloudR=R+3750,cloudD=(h-3750)*(S+cloudR)
 const windX=16*(p.cloudTime??p.time)/(R*RAD),windY=5*(p.cloudTime??p.time)/(R*RAD)
 const sunlight=p.sun[2],sunX=p.light[0],sunY=p.light[1],sunZ=p.light[2]
 a.fill(0)
 for(let i=0;i<W;i++){
  let x=(i-W*.5)/f,B=sa-ca*x*sr,A=ca*cr,den=A*A-K
  let edge=horizonY(A,B,K,x)
  let bottom=den<0?Math.min(H,Math.ceil(((-A*B-Math.sqrt(Math.max(0,K*(B*B+den*(1+x*x)))))/den)*f+H*.5)):H
  let horizon=edge*f+H*.5,y=Math.max(0,Math.ceil(horizon)),end=Math.min(H,y)
  let rim=f*(.012+.011*low)/Math.max(1,h/12000000)*Math.sqrt(1+x*x)
  let sunStrength=Math.max(0,p.light[2]-Math.abs(x*p.light[2]-p.light[0])*1.8)
  for(let j=Math.max(0,(horizon-rim*10)|0);j<end&&orbital<1&&(!planet||h<98000);j++){
   let u=(horizon-j)/rim,z=1/(1+u*1.2),v=z*z
   let o=(i+j*W)*4
   a[o]=16+221*v;a[o+1]=87+168*z;a[o+2]=255;a[o+3]=255*Math.min(1,1.85*v+.28*z)*smooth(10,5,u)*(1-.96*low)*(1-orbital)
  }
  if(y>=H)continue
  let px=0,py=0,pm=0,pt=0,yy=y,cx=0,cyGeo=0
  let spacing=detail>.4?3:6
  for(;y<bottom&&yy<=H+spacing;){
   let v=(yy-.5*H)/f,z=v*cr-x*sr,b=B+v*A
   let disc=Math.max(0,b*b-D/(S*S)*(1+x*x+v*v)),m=Math.sqrt(disc)
   let t=D/(S*(b+m)),right=(x*cr+v*sr)*t,ahead=(ca-sa*z)*t
   let east=right*cy+ahead*sy,north=ahead*cy-right*sy,d=S-b*t
   let u=lon+Math.atan2(east,d*cl-north*sl)/RAD,w=Math.asin(Math.min(1,Math.max(-1,(d*sl+north*cl)/R)))/RAD
   // Intersect the 3.75 km cloud sphere at the ends of each short
   // interpolation span, reusing the land ray for the direction.
   let cu=u,cw=w
   if(regional){
    const tc=cloudD/(S*(b+Math.sqrt(Math.max(0,b*b-cloudD/(S*S)*(1+x*x+v*v)))))
    const scale=tc/t,z0=S-b*tc
    cu=lon+Math.atan2(east*scale,z0*cl-north*scale*sl)/RAD
    cw=Math.asin(sat(.5+.5*(z0*sl+north*scale*cl)/cloudR)*2-1)/RAD
   }
   if(yy===y){px=u;py=w;pm=m;pt=t;cx=cu;cyGeo=cw}
   if(cu-cx>180)cx+=360;if(cu-cx< -180)cx-=360
   if(u-px>180)px+=360;if(u-px< -180)px-=360
   let n=yy-y,inv=n?1/n:0,du=(u-px)*inv,dw=(w-py)*inv,dm=(m-pm)*inv,dt=(t-pt)*inv
   const dcx=(cu-cx)*inv,dcy=(cw-cyGeo)*inv
   for(let j=y;j<yy && j<bottom;j++,px+=du,py+=dw,pm+=dm,pt+=dt,cx+=dcx,cyGeo+=dcy){
    let tex=map(px,py),c=(tex&255)/255,land=(tex>>8)&255,city=(tex>>16)&255
    if(orbital&&coastData)land=55+coverage(px,py)*155
    let coast=sat((land-92)*.025),ct=coast*(land-92)*.006
    let light=Math.max(0,city-9)*(p.weather[0]<-.95?1:1-.83*c)*(1-.86*low)
    let haze=1/(1+pm*pm*14),hot=sunStrength*haze
    let tint=low+(1-low)*hot
    let red=3+ct*(17+44*low)+light*1.44,green=16+ct*(13+61*low)+light*.91,blue=38+land*.108+light*.38
    c=!orbital&&clouds&&p.weather[0]>=-.95?(map(px-windX,py-windY)&255)/255*clouds:0
    if(regional){
     const ex=cx-windX,ny=cyGeo-windY
     const mass=weatherFront(ex,ny)+.56*p.weather[0]
     c=regional*smooth(.14,.88,mass)*.96*(1-.39*p.weather[1])
    }
    let cloud=c*(.62+.38*haze)
    red+=cloud*(119+107*tint);green+=cloud*(139+77*tint);blue+=cloud*(153+49*tint)
    let skyMix=sat(haze*(.83+.16*hot))
    let top=1/(1+pm*pm*550)
    let rr=21+top*157+hot*96,gg=103+top*132+hot*58,bb=213+top*73
    red=mix(red,rr,skyMix);green=mix(green,gg,skyMix);blue=mix(blue,bb,skyMix)
    if(low>0){
     let air=low*(1-Math.exp(-pt*.000012*8150/h))
     red=mix(red,184,air);green=mix(green,207,air);blue=mix(blue,234,air)
    }
    if(orbital){
     // The intersection distance gives the surface normal in the local
     // East/North/Up frame. Light it with the same sun as the star chart.
     const down=(j-.5*H)/f
     const mu=(r*sunlight+pt*(sunZ+x*sunX-down*sunY))/R
     const face=sat(pm*r/R/Math.sqrt(1+x*x+down*down))
     const day=smooth(-.065,.095,mu),lightness=day*(.56+.44*Math.sqrt(sat(mu)))
     const edit=changes.length&&changedSurface((px*RAD-HOME_LON)*R*Math.cos(HOME_LAT),(py*RAD-HOME_LAT)*R)
     const soil=edit===0xff593214?0:smooth(86,138,land),albedo=.77+land*.00135
     const sand=smooth(39,25,Math.abs(py))*smooth(8,19,Math.abs(py))
     const cover=soil>0?sampleSeason(p.snowState,px,py,0,0):null
     const ice=Math.max(smooth(64,81,Math.abs(py)),cover?.snow||0)
     const veil=.54*c+.22*c*c
     const glow=Math.max(0,city-12)*(1-.76*c)*(1-day)
     let r0=mix(5+lightness*4,11+lightness*(61+107*sand)*albedo,soil)
     let g0=mix(15+lightness*47,23+lightness*(92+47*sand)*albedo,soil)
     let b0=mix(39+lightness*82,45+lightness*(48+36*sand)*albedo,soil)
     if(relief&&soil>0){
      const rock=terrainLight((53*px-21*py)*(2048/360),(19*px+64*py)*(2048/360))
      const steep=smooth(66,204,rock>>16&255),snow=smooth(176,240,rock&255)
      const bright=lightness*relief*soil*(.69+(rock>>8&255)*.002)
      r0+=bright*(steep*42+snow*95);g0+=bright*(steep*24+snow*84);b0+=bright*(steep*49+snow*94)
     }
     if(earthDay&&soil>.1){
      const x=Math.floor((px+180)*2048/360)&2047,y=Math.max(0,Math.min(1023,Math.floor((90-py)*1024/180)))
      const v=earthDay[(y<<11)+x],mixDay=soil*lightness*.56*smooth(52000,450000,h)
      r0=mix(r0,(v&255)*lightness,mixDay);g0=mix(g0,((v>>8)&255)*lightness,mixDay);b0=mix(b0,((v>>16)&255)*lightness,mixDay)
     }
     const resolved=patches&&soil>.01?regionAt(patches,(px-lon)*unitX,(py-lat)*RAD*R,pt/f):0
     if(surveyColour&&soil>.01&&resolved<1){
      const x=(px+180)*2048/360-.5,y=Math.max(0,Math.min(1534.999,(90-py)*1536/180-.5))
      const i=Math.floor(x),j=Math.floor(y),f=x-i,t=y-j
      const a=surveyColour[(j<<11)+(i&2047)],b=surveyColour[(j<<11)+((i+1)&2047)]
      const c0=surveyColour[((j+1)<<11)+(i&2047)],e=surveyColour[((j+1)<<11)+((i+1)&2047)]
      const average=k=>mix(mix((a>>>k)&255,(b>>>k)&255,f),mix((c0>>>k)&255,(e>>>k)&255,f),t)
      const area=average(24),w=soil*smooth(10,140,area)*.87*(1-resolved)/(1-.87*soil*resolved)
      const gain=lightness*255/Math.max(1,area)
      r0=mix(r0,average(0)*gain,w);g0=mix(g0,average(8)*gain,w);b0=mix(b0,average(16)*gain,w)
     }
     if(resolved>0){
      const weight=soil*.87,ambient=1-weight*resolved
      r0=r0*ambient+localCover[0]*lightness*weight
      g0=g0*ambient+localCover[1]*lightness*weight
      b0=b0*ambient+localCover[2]*lightness*weight
     }
     if(cover?.turning>0){
      const amber=cover.turning*soil*smooth(-18,14,g0-r0)*(1-smooth(122,191,b0))
      r0=mix(r0,180*lightness,amber);g0=mix(g0,105*lightness,amber);b0=mix(b0,37*lightness,amber)
     }
     if(edit&&edit!==0xff593214){
      const gain=.15+.85*lightness
      r0=(edit&255)*gain;g0=(edit>>8&255)*gain;b0=(edit>>16&255)*gain
     }
     const white=veil+(1-veil)*(edit===0xff966a24?0:soil*ice)
     r0=mix(r0,28+lightness*228,white)+1.67*glow
     g0=mix(g0,43+lightness*212,white)+1.04*glow
     b0=mix(b0,72+lightness*183,white)+.44*glow
     const idx=4*Math.round(255*Math.sqrt(face))
     const air=1-.45*smooth(.07,.77,face)
     const tr=1-(1-optics[idx]/255)*air,tg=1-(1-optics[idx+1]/255)*air,tb=1-(1-optics[idx+2]/255)*air
     const dusk=1/(1+mu*mu*280),sunlit=smooth(-.128,.118,mu)
     const direction=(sunZ+x*sunX-down*sunY)/Math.sqrt(1+x*x+down*down)
     const spec=(1-soil)*(1-c)*smooth(-.01,.027,mu)*sat((mu+face)/Math.sqrt(Math.max(.00001,2-2*direction)))**230
     red=(r0+spec*188)*tr+(1-tr)*(6+176*sunlit+96*dusk)
     green=(g0+spec*(75+89*day))*tg+(1-tg)*(11+194*sunlit+24*dusk)
     blue=(b0+spec*69)*tb+(1-tb)*(24+225*sunlit)
    }
    if(planet){
     const u=(px+planet*13)*15,v=py*16
     let noise=rock(u,v)/255
     let lum=(.38+.65*pm)*(.45+.85*noise+.31*rock(u*3,v*3)/255)
     if(planet>=5&&planet<=8)lum=(.46+.58*pm)*(.93+.21*Math.sin(py*2.56+noise*2)+.13*Math.cos(py*1.13))
     const energy=planet===9?94+184*noise+rock(u*3+p.time*5,v)*.26:0
     if(planet===9)lum=.41
     else{
      const down=(j-.5*H)/f,mu=(r*sunlight+pt*(sunZ+x*sunX-down*sunY))/R
      const face=sat(pm*r/R/Math.sqrt(1+x*x+down*down))
      const lit=.12+.34*smooth(-.16,.27,mu)+.71*Math.sqrt(sat(mu))
      lum*=mix(1,lit*(.71+.29*face)/(.42+.61*pm),smooth(35000,158000,h))
      if(planet===1&&lunarMap){
       const w=lunarWidth,u=(px+540)*(w/360)-.5,v=Math.min(w/2-1,Math.max(0,(90-py)*(w/360)-.5))
       const a=Math.floor(u),b=Math.floor(v),x0=a%w,x1=(a+1)%w,y0=b*w,y1=Math.min(w/2-1,b+1)*w
       const north=mix(lunarMap[y0+x0]&255,lunarMap[y0+x1]&255,u-a)
       const south=mix(lunarMap[y1+x0]&255,lunarMap[y1+x1]&255,u-a)
       const rock=.18+mix(north,south,v-b)/255
       const phase=.145+smooth(-.042,.07,mu)*(.61+.40*Math.sqrt(sat(mu)))
       lum=mix(rock*phase*(.74+.26*face)*1.24,lum,smooth(190000,35000,h))
      }
     }
     red=lum*255*paint[0]+energy;green=lum*255*paint[1]+energy*.77;blue=lum*255*paint[2]+energy*.44
     const tile=changes.length&&changedSurface(px*RAD*R,py*RAD*R)
     if(tile){red=tile&255;green=(tile>>>8)&255;blue=(tile>>>16)&255}
    }
    let o=(j*W+i)*4
    a[o]=red;a[o+1]=green;a[o+2]=blue;a[o+3]=255
   }
   y=yy;px=u;py=w;pm=m;pt=t;cx=cu;cyGeo=cw
   yy=Math.min(bottom,yy+(yy-horizon<15||bottom-yy<15?1:spacing))
  }
 }
}
// Periodic weather atlas. Packed direct light and cloud water interpolate
// together. In software, integrate one short sight line per 2x2 pixel block.
function vaporAt(x,y,coarse=false){
 const data=coarse?fronts:vapor,n=coarse?192:vaporSize
 if(coarse){x*=.125;y*=.125}
 else if(compact){x*=.5;y*=.5}
 x-=.5;y-=.5
 const i=Math.floor(x),j=Math.floor(y),k=((i%n)+n)%n,l=((j%n)+n)%n
 const u=(k+1)%n,v=(l+1)%n*n,t=x-i,row=l*n
 return blend(blend(data[row+k],data[row+u],t),blend(data[v+k],data[v+u],t),y-j)
}
// Longitude periods are integers so the envelope wraps at the date line.
// The same two displaced frequency bands feed the flight and surface skies.
function weatherFront(lon,lat){
 const u=lon/360,v=lat/360
 const bank=vaporAt((71*u-49*v)*1536,(37*u+91*v)*1536)
 const billow=vaporAt((311*u+121*v+.14*((bank&255)/255-.5))*1536,
                     (-93*u+369*v+.14*((bank>>16&255)/255-.5))*1536)
 return .69*(map(lon,lat)&255)/255+.31*(bank&255)/255+.31*((billow&255)/255-.5)
}
function atmosphere(p){
 if(p.weather[0]<-.95||planet&&planet!==11)return
 const h=p.h,near=planet?smooth(380000,40000,h):1-smooth(10500,56000,h)
 if(!near)return
 if(!fronts)filterFronts()
 const [bias,rain,charge,flash]=p.weather,f=H/p.fov
 const time=p.cloudTime??p.time,x0=p.lon*R-16*time,y0=p.lat*R-5*time
 const sc=1/Math.max(.12,Math.cos(p.lat)),a=pixels.data,[right,up,fw]=p.basis
 const zoneRain=rain*smooth(5500,1700,h)
 const radius=R+h,cl=Math.cos(p.lat),sl=Math.sin(p.lat)
 const inner=(1800-h)*(radius+R+1800),outer=(5700-h)*(radius+R+5700),land=h*(radius+R)
 const block=2
 for(let j=0;j<H;j+=block){
  let y=(H*.5-j-.5)/f
  for(let i=0;i<W;i+=block){
   const x=(i+.5-W*.5)/f,m=1/Math.sqrt(1+x*x+y*y)
   const z=(fw[2]+x*right[2]+y*up[2])*m
   const b=radius*z,disc=b*b-land
   const far=b<0&&disc>=0?Math.min(600000,land/(-b+Math.sqrt(disc))):600000
   const bottom=b*b+inner,top=b*b+outer
   // Intersect the same two shells, including rays starting in the volume.
   let start=0,end=0
   if(top>=0&&(b<0||h<5700)){
    const edge=Math.sqrt(top)
    if(h>5700)start=-b-edge
    if(h<1800)start=-b+Math.sqrt(bottom)
    end=Math.min(far,530000,h>=1800&&b<0&&bottom>=0?-b-Math.sqrt(bottom):-b+edge)
   }
   if(end<=start&&!zoneRain)continue
   let trans=1,light=0,fade=0
   const sunRay=(p.light[2]+x*p.light[0]+y*p.light[1])*m
   const mu=p.sun[2]+.026+sunRay*sat(((end+start)*.5)/R)
   const day=smooth(-.095,.12,mu),gold=1/(1+mu*mu*230)
   const lr=.096+.904*day+.34*gold,lg=.154+.846*day+.06*gold,lb=.276+.724*day-.09*gold
   if(end>start){
    const mid=(start+end)*.5,dirX=(fw[0]+x*right[0]+y*up[0])*m*sc,dirY=(fw[1]+x*right[1]+y*up[1])*m
    const len=end-start,spread=smooth(125000,11000,mid)
    const east=(x0+dirX*mid)*.016,north=(y0+dirY*mid)*.016
    const weather=vaporAt((east*.819-north*.574)*.273+276.48,(east*.574+north*.819)*.273+1090.56,true)
    const regional=(weather&255)/255,layer=(weather>>16&255)/255,stratus=smooth(.35,.74,layer)
    const du=(regional-.5)*43.008,dv=(layer-.5)*43.008
    let lon=east/(.016*R*RAD),lat=north/(.016*R*RAD)
    if(mid>16000){
     const ex=dirX*mid/sc,ny=dirY*mid,up=radius+z*mid
     const w=smooth(16000,62000,mid)
     lon=mix(lon,(p.lon+Math.atan2(ex,up*cl-ny*sl)-16*time/R)/RAD,w)
     lat=mix(lat,(Math.asin(Math.max(-1,Math.min(1,(up*sl+ny*cl)/Math.sqrt(ex*ex+ny*ny+up*up))))-5*time/R)/RAD,w)
    }
    const cover=weatherFront(lon,Math.min(90,Math.max(-90,lat)))+.56*bias
    const envelope=smooth(.018,.54,cover+.04)*smooth(0,180,len)
    const shift=.54*(cover-.37)+.36*bias,side=smooth(-.7,.65,-z)
    const stride=spread*len*.25,detail=smooth(240,22,mid*block/f)
    const sheet=smooth(8300,49000,mid*(.86+.28*regional)),alpha=.93*smooth(.14,.88,cover)
    let t=mid-1.5*stride
    for(let q=0;q<4&&trans>.025&&sheet<1&&envelope>0;q++,t+=stride){
     const level=sat((h+t*(z+.5*t*(1-z*z)/radius)-1800)/3900)
     const u=(x0+t*dirX)*.016,v=(y0+t*dirY)*.016
     const field=vaporAt(u+du+44.54*(level-.5),v+dv-16.9*(level-.5))
     const plume=vaporAt((u*.819-v*.574)*1.08+du*.45,(u*.574+v*.819)*.96+dv*.45)
     const water=mix(field&255,plume&255,.23+.38*stratus)/255
     if(water+shift<.02)continue
     const curls=detail?mix(.48,(vaporAt((u+du+44.54*(level-.5))*5+123*level,(v+dv-16.9*(level-.5))*5+38*level+time*.49)>>16&255)/255,detail):.48
     const tower=smooth(.26,.78,(plume>>16&255)/255+.32*(regional-.5))
     const edge=(level-mix(.35+.24*tower,.63,stratus)-.12*((field>>16&255)/255-.5))*mix(1.62-.94*tower,1.92,stratus)
     const shape=water+shift+.09*((weather>>8&255)/255-.5)+(.2928+.24*level)*(curls-.48)+.14*((field>>16&255)/255-.5)+.19*(tower-.5)
     const density=smooth(.39,.71,shape-.98*edge*edge)*smooth(0,.11,Math.min(level,1-level))
     let op=1-Math.exp(-Math.min(3.15,len*.000273)*density)
     let lit=sat(mix(field>>8&255,plume>>8&255,.35)*.00251+.52*level+.2*curls+.15*side-.19*water-.08)
     light+=trans*op*lit;trans*=1-op
    }
    trans=mix(trans,1-alpha,sheet);light=mix(light,.78*alpha,sheet)
    fade=near*smooth(530000,170000,mid)*envelope
   }
   const alpha=fade*(1-trans),mist=zoneRain*(.61+.39*smooth(.1,.6,-z))*(1-Math.exp(-far*.00056))
   if(alpha+mist<.001)continue
   const within=smooth(1800,2550,h)*smooth(5700,4770,h)*(1-trans)
   const k=mix(fade*light,.8*alpha,.42*within),tint=1-rain*.39
   let cr=(99*alpha+156*k)*tint+alpha*flash*135
   let cg=(124*alpha+127*k)*tint+alpha*flash*135
   let cb=(160*alpha+87*k)*tint+alpha*flash*135
   for(let yy=j;yy<j+block&&yy<H;yy++)for(let xx=i;xx<i+block&&xx<W;xx++){
    let o=(yy*W+xx)*4
    a[o]=mix(a[o]*(1-alpha)+cr*lr,81*lr+flash*90,mist)
    a[o+1]=mix(a[o+1]*(1-alpha)+cg*lg,103*lg+flash*90,mist)
    a[o+2]=mix(a[o+2]*(1-alpha)+cb*lb,128*lb+flash*90,mist)
    a[o+3]=255
   }
  }
 }
}
async function draw(p){
 planet=kind(p.body);paint=worldRGB(p.body)
 if(planet===1&&!shard&&!lunarRequested){
  lunarRequested=true
  texture('moon').then(data=>{
   if(data.length===4096*2048){lunarMap=data;lunarWidth=4096}
  }).catch(()=>{})
 }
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
    ctx.clearRect(0,0,W,H);ctx.putImageData(pixels,0,0,0,0,span,H)
    for(let i=0;i<parts.length;i++){
     let x=(i+1)*span,len=Math.min(W-x,span)
     ctx.drawImage(parts[i],x,0,len,H,x,0,len,H);parts[i].close()
    }
  }
  {pixels=ctx.getImageData(0,0,W,H);fillSky(p);atmosphere(p);ctx.putImageData(pixels,0,0)}
 }else{render(p);if(p.h<380000){atmosphere(p);ctx.putImageData(pixels,0,0)}}
 const img=surface.transferToImageBitmap()
 postMessage({img,p},[img])
}
onmessage=e=>{
 if(e.data.region!=null){
  regionTiles[e.data.region]=regionalPixels(e.data.color,e.data.region)
  return
 }
 if(e.data.changes){
  changes=e.data.changes.map(t=>typeof t==='number'?changes[t]:t)
  if(!shard)for(const child of pool)child.postMessage(e.data)
  return
 }
 if(e.data.coast){
  coastData=e.data.coast;islands=e.data.islands;rivers=e.data.rivers;forms=e.data.forms;snowGrid=e.data.climate
  if(shard)({vapor,stone,range,uplands,valleys}=e.data)
  else for(const child of pool)child.postMessage({...e.data,stone,range,vapor,uplands,valleys})
  return
 }
 draw(e.data).catch(e=>postMessage({error:e.message}))
}

if(!shard)init().catch(e=>postMessage({error:e.message}))
