// A single north-up lens for the read-only map and the terrain editor.
// A chart metre is a metre on both local mesh axes. Applying the cosine of
// latitude here pinches every local island and brush toward a line. The
// separate orbital renderer applies the spherical projection once.
const earthSurvey=(()=>{
 const lens=1.235
 function east(lat,h){
  return 1
 }
 function camera(lat,lon,h,yaw=0,pitch=Math.PI/2,day=false){
  const p=earthStudio.surveyCamera(lat,lon,h,yaw,pitch,day)
  p.pinFlight=p.mirror=true;p.tune=[0,0,0,0]
  p.fov=lens;p.chartEast=east(lat,h)
  return p
 }
 // The old map width is still the zoom control's unit. Fit the entire
 // near hemisphere into the shorter viewport dimension at the last stop.
 function map(x,y,span,width,height,mesh){
  const unit=R*Math.cos(HOME_LAT),lat=HOME_LAT+y/R,lon=HOME_LON+x/unit
  const fit=R*(Math.hypot(1,2.45*height/(lens*Math.min(width,height)))-1)
  const flat=span*632/(800*lens),max=TAU*unit*632/(800*lens)
  // Interpolate reciprocal height. Scale stays local near the surface
  // and never reverses as the globe fits into the shorter dimension.
  const h=flat/(1+(max/fit-1)*span/(TAU*unit))
  const pose=camera(lat,lon,h,0,Math.PI/2,true)
  pose.blendScale=mesh.regionDetail?.(x,y)||1
  const f=height/pose.fov,scale=f/h,local=h<4750*pose.blendScale
  const c=Math.cos(lat),s=Math.sin(lat),axis=local?pose.chartEast:Math.max(.005,c)/Math.cos(HOME_LAT)
  const centre=local?mesh.terrainLevel(x,y):0
  const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
  function project(a,b){
   if(a===x&&b===y)return [width/2,height/2]
   const dl=wrap((a-x)/unit)
   if(local){
    const depth=h+centre-mesh.terrainLevel(a,b)
    if(depth<=0)return null
    return [width/2+dl*unit*axis*f/depth,height/2-(b-y)*f/depth]
   }
   const phi=HOME_LAT+b/R,q=Math.cos(phi),v=q*Math.cos(dl),n=Math.sin(phi)
   const facing=c*v+s*n
   if(facing<R/(R+h))return null
   const k=f*R/(h+R*(1-facing))
   return [width/2+k*q*Math.sin(dl),height/2-k*(c*n-s*v)]
  }
  function pick(i,j){
   if(i===width/2&&j===height/2)return [x,y]
   const u=(i-width/2)/f,v=(height/2-j)/f
   if(local){
    // Find the first slope under the pointer, including edited hills.
    const dx=u/axis,dy=v
    let lo=0,hi=0
    const gap=t=>h+centre-t-mesh.terrainLevel(x+dx*t,y+dy*t)
    for(let n=0;n<128;n++){
     const dz=gap(hi)
     if(dz<=0)break
     lo=hi;hi+=Math.max(.15,h/96,dz/(1+4*Math.hypot(dx,dy)))
    }
    if(gap(hi)>0)return null
    for(let n=0;n<16;n++){const t=(hi+lo)*.5;if(gap(t)>0)lo=t;else hi=t}
    return [x+dx*hi,y+dy*hi]
   }
   // Intersect the screen ray with the near side of the sphere. The
   // rationalised root stays accurate at valley scale. Space isn't land.
   const shell=h*(2*R+h),disc=R*R-(u*u+v*v)*shell
   if(disc<0)return null
   const t=shell/(R+h+Math.sqrt(disc)),up=R+h-t
   const east=u*t,north=v*t,horizontal=up*c-north*s
   return [(wrap(lon+Math.atan2(east,horizontal))-HOME_LON)*unit,
    (Math.atan2(up*s+north*c,Math.hypot(horizontal,east))-HOME_LAT)*R]
  }
  return {pose,project,pick,axis,scale}
 }
 // Point at the actual source or last active gauge. Place names sit
 // above their anchors so the water arrows normally sit below them.
 function waterArrows(ctx,events,project,unit,player){
  if(!events.length)return
  const {width,height}=ctx.canvas,marks=[]
  for(const [,x,y] of events){
   const pt=project(x,y)
   if(!pt)continue
   const [u,v]=pt
   if(!(u>=0&&v>=0&&u<=width&&v<=height))continue
   // Several gauges can project to one spot at continent scale.
   if(marks.some(([a,b])=>Math.abs(a-u)<23*unit&&Math.abs(b-v)<31*unit))continue
   marks.push(pt)
  }
  if(!marks.length)return
  ctx.save()
  ctx.lineJoin='round'
  for(const [u,v] of marks){
   // Approach the pin from the side away from the player's compass.
   // In particular, a release just north of the player can otherwise
   // cover the compass even though the tip itself is well clear.
   const dy=player&&Math.abs(player[0]-u)<24*unit?(player[1]-v)/unit:Infinity
   const flip=v+44*unit>height||v>44*unit&&dy>2&&dy<44
   const gap=Math.max(3,18-Math.abs(dy))
   ctx.save()
   ctx.translate(u,v);ctx.scale(unit,unit*(flip?-1:1));ctx.translate(0,gap)
   ctx.beginPath()
   ctx.moveTo(0,0);ctx.lineTo(10,11);ctx.lineTo(6,11);ctx.lineTo(6,22)
   ctx.lineTo(-6,22);ctx.lineTo(-6,11);ctx.lineTo(-10,11);ctx.closePath()
   ctx.lineWidth=3;ctx.strokeStyle='#052539';ctx.stroke()
   ctx.fillStyle='#52e6ff';ctx.fill()
   ctx.lineWidth=1;ctx.strokeStyle='#e1fcff';ctx.stroke()
   // Keep the drop upright when the arrow points down.
   ctx.translate(0,15);if(flip)ctx.scale(1,-1)
   ctx.beginPath();ctx.moveTo(0,-6);ctx.lineTo(3,0)
   ctx.arc(0,1,3.2,-.32,Math.PI+.32);ctx.closePath()
   ctx.fillStyle='#054067';ctx.fill()
   ctx.restore()
  }
  ctx.restore()
 }
 return {east,camera,map,waterArrows}
})()
