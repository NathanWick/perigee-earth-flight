()=>{
 hidden=true;trials.materials=true;skyRules.calm=true;festive=false
 window.M=alpine.hydro()
 window.resetScene=()=>{s=home();s.time=3;s.climate=s.cover=s.rain=0;s.third=false;s.jump=0;firstPerson=true;trail.select(0)}
 resetScene()
 window.place=(x,y,h=0,yaw=0,tilt=.18)=>{setGeo(s,HOME_LAT+y/R,HOME_LON+x/(R*Math.cos(HOME_LAT)),yaw,0);s.feet=M.terrainLevel(x,y);s.v=s.jv=s.east=s.north=0;s.jump=h;s.yaw=yaw;s.tilt=tilt;s.wings=s.falling=s.gliding=false}
 window.at=(x,y,z,yaw,tilt)=>place(x,y,z-M.terrainLevel(x,y),yaw,tilt)
 window.arc=(x,y,z,r,h,a)=>at(x-r*Math.sin(a),y-r*Math.cos(a),z+h-1.72,a,Math.atan2(h,r))
 const out=document.createElement('canvas');out.width=1280;out.height=720
 const pen=out.getContext('2d')
 window.snap=overlay=>{
  s.time+=1/24
  draw()
  if(!overlay)return $('alpine').toDataURL('image/jpeg',.953)
  if(!$('gpu').hidden)pen.drawImage($('gpu'),0,0,1280,720)
  if(!$('alpine').hidden){pen.globalAlpha=+$('alpine').style.opacity;pen.drawImage($('alpine'),0,0,1280,720);pen.globalAlpha=1}
  pen.drawImage(canvas,0,0,1280,720);return out.toDataURL('image/jpeg',.957)
 }
 return [s.walk,W,H,earthBoot.state.level,alpine.accelerated,skyRules.calm]
}
