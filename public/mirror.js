// A fictional geostationary solar collector over the Pinecrest meridian.
// All vertices are Earth-fixed metres, projected through the actual camera.
const solarMirror=(()=>{
 const meridian=[Math.cos(HOME_LON),Math.sin(HOME_LON),0]
 const orbit= Math.cbrt(MU*(86164.09/TAU)**2)
 const position=mul(meridian,orbit)
 const station=mul([meridian[0]*Math.cos(HOME_LAT),meridian[1]*Math.cos(HOME_LAT),Math.sin(HOME_LAT)],R)
 const aim=unit(add(station,position,-1))
 const eclipsed=(from,dir)=>dot(from,dir)<0&&length3(cross(from,dir))<R
 function locate(p){
  const u=[Math.cos(p.lon)*Math.cos(p.lat),Math.sin(p.lon)*Math.cos(p.lat),Math.sin(p.lat)]
  const eye=mul(u,R+p.h),ray=add(position,eye,-1),distance=length3(ray),dir=unit(ray)
  const local=enu(u),v=toBasis(local,dir)
  const shadow=eclipsed(position,p.solar.sun)
  const t=Math.max(0,Math.min(distance,-dot(eye,dir)))
  const visible=length3(add(eye,dir,t))>=R
  // A flat mirror bisects the incident sunlight and outgoing target ray.
  const n=unit(add(p.solar.sun,aim)),reflected=add(mul(n,2*dot(n,p.solar.sun)),p.solar.sun,-1)
  const glint=shadow?0:Math.pow(Math.max(0,-dot(reflected,dir)),13500)*Math.min(1,4*dot(n,aim))
  return {eye,dir,distance,n,reflected,local,v,shadow,visible,glint}
 }
 function info(p){
  const {v,shadow,visible,distance}=locate(p)
  const bearing=Math.round((Math.atan2(v[0],v[1])/RAD+360)%360)
  return 'Helios · Orbital mirror   /   '+(visible?(shadow?'Earth shadow':'Sunlit'):'Behind Earth')+' · '+Math.round(distance/1000).toLocaleString()+' km · Bearing '+bearing+'° · Elevation '+Math.round(Math.asin(v[2])/RAD)+'°'
 }
 function draw(p){
  if(p.body||s.trip&&!p.mirror)return
  const {distance,n,local,v,visible,glint,shadow}=locate(p)
  if(!visible||distance<300000||(p.h<3000&&v[2]<.07))return
  const f=H/p.fov,center=toBasis(p.basis,v)
  if(center[2]<.03)return
  const x=W*.5+center[0]*f/center[2],y=H*.5-center[1]*f/center[2],r=f*880000/(distance*center[2])
  if(x< -r||x>W+r||y< -r||y>H+r)return
  const sky=smooth(0,3600,p.h)
  if(!sky&&typeof alpine!=='undefined'&&alpine.indoors)return
  const fade=mix(.69*(1-p.weather[1])*(1-smooth(.13,.4,p.weather[0])),1,sky)
  if(fade<.01)return
  const ex=unit(cross(n,[0,0,1])),ey=unit(cross(n,ex)),axes=[ex,ey,n].map(v=>toBasis(p.basis,toBasis(local,v)))
  const point=(a,b,c=0)=>{
   const z=add(mul(center,distance),fromBasis(axes,[a*1000,b*1000,c*1000]))
   return [W*.5+z[0]*f/z[2],H*.5-z[1]*f/z[2],z[2]]
  }
  const faces=[]
  const face=(pts,tint)=>{
   if(pts.some(a=>a[2]<100))return
   faces.push([pts.reduce((v,p)=>v+p[2],0)/pts.length,pts,tint])
  }
  const box=(a,b,c,d,z,color)=>face([point(a,b,z),point(c,b,z),point(c,d,z),point(a,d,z)],color)
  const ring=(i,rad,z)=>point(rad*Math.cos(i*TAU/16),rad*Math.sin(i*TAU/16),z)
  const gild=shadow?'#37353e':'#edb369'
  for(let j of [-1,1]){
   box(120*j,-12,857*j,12,-9,gild)
   for(let i=0;i<6;i++)for(let k=-2;k<2;k++){
    const a=300+i*90
    box(j*a,64*k+3,j*(a+83),64*k+62,-3,shadow?'#112137':(i+k)%2?'#4173b2':'#285697')
   }
  }
  for(let i=0;i<16;i++)for(let k=0;k<3;k++){
   const a=34+k*76,b=a+73
   const value=shadow?22:Math.floor(120+50*Math.sin(i*.393+1)+16*k+52*glint)
   face([ring(i,a,k),ring(i+.96,a,k),ring(i+.96,b,k+1),ring(i,b,k+1)],'rgb('+value+','+(value+26)+','+(value+51)+')')
  }
  box(-37,-37,37,37,12,gild)
  ctx.save();ctx.globalAlpha=fade
  for(const [,pts,color] of faces.sort((a,b)=>b[0]-a[0])){
   ctx.fillStyle=color;ctx.beginPath();for(const p of pts)ctx.lineTo(p[0],p[1]);ctx.closePath();ctx.fill()
  }
  if(glint>.003){
   const size=Math.min(H*.12,Math.max(9*dpr,r*1.27))
   const bloom=ctx.createRadialGradient(x,y,0,x,y,size)
   bloom.addColorStop(0,'#fff');bloom.addColorStop(.14,'#fff4c398');bloom.addColorStop(1,'#82cdff00')
   ctx.globalCompositeOperation='lighter';ctx.globalAlpha=fade*glint;ctx.fillStyle=bloom;ctx.fillRect(x-size,y-size,size*2,size*2)
   ctx.fillStyle='#fff6e8';ctx.fillRect(x-size*.61,y-.5,size*1.22,1)
  }
  ctx.restore()
  if(!p.mirror&&!hidden&&p.h>100000&&Math.hypot(x-W/2,y-H/2)<H*.17)tag(x,y-r*.57,'Helios · '+Math.round(distance/1000).toLocaleString()+' km','#fff1cd')
 }
 return {draw,info,locate,position,station,orbit,aim}
})()
