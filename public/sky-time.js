// The inertial star frame uses J2000 equatorial axes. Rotate the local
// East/North/Up triad with apparent Greenwich sidereal time, then remove
// precession/nutation. Compute parallax from the camera, even in orbit.
const skyTime=(()=>{
 const labels=['Earth','Moon','Mars','Mercury','Venus','Jupiter','Saturn','Uranus','Neptune','Sun']
 const available=typeof Astronomy!=='undefined'
 let utc=Date.now(),speed=1,follow=true,figures=true
 let network=null
 let previous,following,at=-Infinity,clock=null
 const xyz=v=>[v.x,v.y,v.z]
 function sample(ms){
  const t=Astronomy.MakeTime(new Date(ms))
  return labels.map((name,id)=>id?xyz(Astronomy.GeoVector(name,t,true)):null)
 }
 function update(seconds,compressed=false){
  if(network){utc=network.utc+(performance.now()-network.since)*speed}
  else if(compressed)follow=false
  if(!network){
  if(follow&&speed===1)utc=Date.now()
  else {utc+=seconds*speed*1000;if(seconds>.5&&Math.abs(Date.now()-utc)>1200)follow=false}
  }
  if(utc>=Date.UTC(2101,0,1)){utc=Date.UTC(2101,0,1)-1;speed=0;follow=false}
 }
 function set(ms,rate=1,live=false){
  network=null;utc=ms;speed=rate;follow=live
  if(typeof roomSky!=='undefined')roomSky.change('clock')
 }
 function link(values,now){
  if(!values){network=null;return}
  const [ms,rate,live,stamp]=values
  follow=live;speed=rate
  utc=ms+(now-stamp)*rate
  network={utc,since:performance.now()}
  update(0)
 }
 function frame(q,when=utc){
  const tick=Math.trunc(when)
  if(!clock||clock.tick!==tick){
   const t=Astronomy.MakeTime(new Date(tick)),rot=Astronomy.Rotation_EQD_EQJ(t)
   const angle=Astronomy.SiderealTime(t)*Math.PI/12,c=Math.cos(angle),u=Math.sin(angle)
   const axis=(x,y,z)=>xyz(Astronomy.RotateVector(rot,new Astronomy.Vector(x,y,z,t)))
   clock={tick,t,axes:[axis(c,u,0),axis(-u,c,0),axis(0,0,1)]}
   // Geocentric vectors change slowly. Interpolate across consecutive
   // one-minute samples. The observer and sky orientation stay continuous.
   if(tick<at||tick>=at+60000){
    const ms=Math.floor(tick/60000)*60000
    previous=ms===at+60000?following:sample(ms)
    at=ms;following=sample(at+60000)
   }
  }
  const observer=new Astronomy.Observer(q.lat/RAD,q.lon/RAD,Math.max(0,q.h)+(q.walk?1.72:0))
  const eye=xyz(Astronomy.ObserverVector(clock.t,observer,false))
  const fraction=(tick-at)/60000
  const targets=previous.map((v,id)=>id?unit(v.map((a,i)=>mix(a,following[id][i],fraction)-eye[i])):null)
  const sun=toBasis(clock.axes,targets[9])
  const hour=12+(q.lon-Math.atan2(sun[1],sun[0]))*12/Math.PI
  return {sun,days:(tick-Date.UTC(2000,0,1,12))/86400000,targets,toSky:v=>fromBasis(clock.axes,v),hour:(hour%24+24)%24}
 }
 function rest(q,desired){
  const hour=daylight(q).hour
  set(utc+((desired-hour+24)%24)*3600000,speed)
 }
 return {available,frame,set,link,update,rest,get utc(){return utc},get speed(){return speed},get follow(){return follow},get figures(){return figures},set figures(x){figures=x}}
})()
