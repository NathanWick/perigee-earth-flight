// LROC near side, NASA/GSFC/Arizona State University. The atlas also
// supplies the globe renderers during lunar approach. Never block boot.
const lunarSky=(()=>{
 const atlas=new Image(),samples=new WeakMap()
 let map=null,last,engine=null
 atlas.onload=()=>{
  const canvas=document.createElement('canvas')
  canvas.width=atlas.naturalWidth;canvas.height=atlas.naturalHeight
  const g=canvas.getContext('2d')
  g.drawImage(atlas,0,0)
  map=g.getImageData(0,0,canvas.width,canvas.height)
 }
 atlas.src='compact/lunar.jpg'
 function albedo(u,v){
  const i=Math.min(map.width-1,Math.floor((.5+u/TAU)*map.width)),j=Math.floor((.5-v/Math.PI)*map.height)
  return .24+.0039*map.data[(j*map.width+i)*4]
 }
 // Preserve the apparent diameter used for naked-eye play. Approach
 // converges to the physical globe projection at the change of origin.
 function project(p,w,h){
  if(!p.sky||p.body!==0)return null
  const ray=toBasis(p.sky,bodyVector(1,p.solar)),z=ray[2]
  if(z<=.01)return null
  const edge=Math.sqrt(p.h*(2*R+p.h))/(R+p.h)
  const angular=.031,k=h/(p.fov*z),r=k*angular
  const x=w*.5+k*ray[0],y=h*.5-k*ray[1]
  if(x< -r||x>w+r||y< -r||y>h+r)return null
  const up=fromBasis(p.basis,ray)[2]+edge
  if(up<=-angular)return null
  return {ray,x,y,r,angular,up}
 }
 function disc(p,ray){
  // Compute the Sun in the frame tangent to the Moon. Turning the
  // camera cannot switch a waxing crescent to a waning one.
  const sun=toBasis(p.sky,bodyVector(9,p.solar))
  const right=unit([ray[2],0,-ray[0]]),up=cross(ray,right)
  return planetGlobe(1,[dot(sun,right),dot(sun,up),-dot(sun,ray)])
 }
 function surface(m,p){
  if(!m.moonDisc)return
  const a=project(p,W,H)
  if(!a){m.moonDisc(0,0,0,0);return}
  const address=m.moonDisc(...a.ray,a.angular)
  const img=disc(p,a.ray)
  if(img!==last||m!==engine){
   new Uint32Array(m.memory.buffer,address,192*192).set(samples.get(img))
   last=img;engine=m
  }
 }
 function opacity(p){return smooth(1,.85,alpine.weight(p))}
 function draw(p){
  const a=project(p,W,H)
  if(!a)return
  const {x,y,r,ray,up,angular}=a
  const strength=opacity(p)
  if(strength>0){
   ctx.save()
   ctx.globalAlpha=strength
   ctx.translate(x,y)
   // Clip a rising Moon against the local tangent of Earth's limb.
   if(up<angular){
    const roll=Math.atan2(p.basis[0][2]+ray[0]*up,p.basis[1][2]+ray[1]*up)
    ctx.rotate(roll);ctx.beginPath()
    ctx.rect(-2*r,-2*r,4*r,r*(2+up/angular));ctx.clip();ctx.rotate(-roll)
   }
   ctx.drawImage(disc(p,ray),-r,-r,r*2,r*2)
   ctx.restore()
  }
  if((s.walk?!s.wings:s.landed)||s.trip||up<=0)return
  markers.push({id:1,x,y,radius:r})

 }
 function sight(q,time){
  const sky=skyTime.frame(q,time)
  const [east,north,up]=enu(unit(q.pos)).map(axis=>dot(sky.toSky(axis),sky.targets[1]))
  return {heading:Math.atan2(east,north),alt:Math.asin(Math.max(-1,Math.min(1,up)))}
 }
 function offer(id){
  const button=$('findMoon')
  button.hidden=id!==1||s.body!==0||!s.walk||!!(s.riding||s.climb||s.exitHop||s.trip)||!skyTime.available
  if(button.hidden)return
  const up=sight(s,skyTime.utc).alt>3*RAD
  button.disabled=!up&&!!joined
  button.textContent=up?'Look at the Moon':joined?'Moon below the horizon':'Advance time to moonrise & look'
  button.onclick=()=>{
   let time=skyTime.utc,where=sight(s,time)
   if(where.alt<3*RAD){
    if(up||joined)return offer(id)
    // Only this explicit local action advances the world clock.
    for(let i=0;i<104&&where.alt<17*RAD;i++){
     time+=900000
     if(time>=Date.UTC(2301,0,1))break
     where=sight(s,time)
    }
    if(where.alt<3*RAD){notify('Moon too low here today');return}
    skyTime.set(time,skyTime.speed)
   }
   openPanel('')
   setGeo(s,s.lat,s.lon,where.heading,s.h)
   s.tilt=-Math.min(1.44,where.alt)
   notify('Moon  ·  Travel → Planets to fly there')
  }
 }
 return {surface,project,draw,disc,opacity,albedo,samples,offer,sight,get atlas(){return map?atlas:null}}
})()
