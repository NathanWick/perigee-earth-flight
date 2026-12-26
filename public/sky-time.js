// The inertial star frame uses J2000 equatorial axes. Rotate the local
// East/North/Up triad with apparent Greenwich sidereal time, then remove
// precession/nutation. Compute parallax from the camera, even in orbit.
const skyTime=(()=>{
 const labels=['Earth','Moon','Mars','Mercury','Venus','Jupiter','Saturn','Uranus','Neptune','Sun']
 const available=typeof Astronomy!=='undefined'
 let utc=Date.now(),speed=1,follow=false,figures=globalThis.playerSettings?.get('figures')!=='false'
 let network=null,staged=null
 let previous,following,at=-Infinity,clock=null
 const xyz=v=>[v.x,v.y,v.z]
 function sample(ms){
  const t=Astronomy.MakeTime(new Date(ms))
  return labels.map((name,id)=>id?xyz(Astronomy.GeoVector(name,t,true)):null)
 }
 function update(seconds,compressed=false){
  const before=utc
  if(network){utc=network.utc+(performance.now()-network.since)*speed}
  else if(compressed)follow=false
  if(!network){
  if(follow&&speed===1)utc=Date.now()
  else {utc+=seconds*speed*1000;if(seconds>.5&&Math.abs(Date.now()-utc)>1200)follow=false}
  }
  if(utc>=Date.UTC(2301,0,1)){utc=Date.UTC(2301,0,1)-1;speed=0;follow=false}
  return Math.max(0,(utc-before)/1000)
 }
 function set(ms,rate=1,live=false,silent=false){
  const elapsed=(ms-utc)/1000
  network=null;utc=ms;speed=rate;follow=live
  if(silent)return
  globalThis.garden?.adjust?.(elapsed)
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
 // Another moment for the eye alone: a game may show its own season and hour.
 // The world's clock, its gardens and its saves go on with the real one.
 const stage=ms=>{staged=Number.isFinite(ms)?ms:null}
 function moonAxes(t){
  const spin=Astronomy.RotationAxis(Astronomy.Body.Moon,t),pole=xyz(spin.north),a=spin.ra*Math.PI/12,w=spin.spin*Math.PI/180
  const node=[-Math.sin(a),Math.cos(a),0],side=cross(pole,node),near=add(mul(node,Math.cos(w)),side,Math.sin(w))
  return [near,cross(pole,near),pole]
 }
 function frame(q,when=staged??utc){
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
  // Keep the length before normalising the same observer-relative ray
  // used by the sky. The ship can be thousands of kilometres above Earth.
  const ranges=[]
  function direction(id,v){
   const au=length3(v)
   ranges[id]=au*149597870700
   return mul(v,1/Math.max(1e-15,au))
  }
  if(q.body===1){
   // The lunar frame. Zero longitude faces Earth on average. Use the
   // same geocentric vectors for illumination on both legs of the trip.
   const t=(tick-at)/60000
   const system=previous.map((v,id)=>id?v.map((a,i)=>mix(a,following[id][i],t)):[0,0,0])
   // The spin is the real one, so the Earth sways a little in the lunar sky
   // (libration) and the Sun stands as high as it did on that day.
   const axes=moonAxes(clock.t),toSky=v=>fromBasis(axes,v)
   const eye=add(system[1],toSky(q.pos),1/149597870700)
   const targets=system.map((v,id)=>id===1?null:direction(id,add(v,eye,-1)))
   const sun=toBasis(axes,targets[9])
   const hour=12+(q.lon-Math.atan2(sun[1],sun[0]))*12/Math.PI
   return {sun,days:(tick-Date.UTC(2000,0,1,12))/86400000,targets,ranges,toSky,hour:(hour%24+24)%24}
  }
  const observer=new Astronomy.Observer(q.lat/RAD,q.lon/RAD,Math.max(0,q.h)+(q.walk?1.72:0))
  const eye=xyz(Astronomy.ObserverVector(clock.t,observer,false))
  const fraction=(tick-at)/60000
  const targets=previous.map((v,id)=>id?direction(id,v.map((a,i)=>mix(a,following[id][i],fraction)-eye[i])):null)
  const sun=toBasis(clock.axes,targets[9])
  const hour=12+(q.lon-Math.atan2(sun[1],sun[0]))*12/Math.PI
  return {sun,days:(tick-Date.UTC(2000,0,1,12))/86400000,targets,ranges,toSky:v=>fromBasis(clock.axes,v),hour:(hour%24+24)%24}
 }
 function rest(q,desired){
  const hour=daylight(q).hour
  const hours=(desired-hour+24)%24
  set(utc+hours*3600000,speed)
 }
 return {available,frame,stage,get shown(){return staged??utc},set,link,update,rest,get utc(){return utc},get speed(){return speed},get follow(){return follow},get figures(){return figures},set figures(x){figures=x},
  // The player's own switch for star lines, in any world.
  showFigures(on){figures=!!on;globalThis.playerSettings?.set('figures',figures)}}
})()
