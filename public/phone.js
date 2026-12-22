// The scanner reads the displayed pose and the renderer's own retained
// buffers. Never advance physics or issue a second render to inspect a site.
globalThis.fieldPhone=(()=>{
 const phone=document.createElement('aside'),pane=$('pacing')
 phone.id='fieldPhone';phone.hidden=true
 phone.innerHTML='<header>FIELD PHONE <span>● LIVE</span></header><h3></h3><section></section><footer></footer>'
 $('hud').append(phone)
 const title=phone.querySelector('h3'),body=phone.querySelector('section'),stats=phone.querySelector('footer')
 let flight=false,active=false,next=0,water=false,mesh=''
 const num=n=>Math.round(n).toLocaleString('en-US')
 function geometry(layers,spans,far,dynamic){
  let raw=0,indexed=0,retained=0,total=0
  layers.forEach(({size,unique},i)=>{
   if(!size)return
   raw+=size*16;indexed+=unique*16+size*4
   total++
   if((i<6?spans:far)[i%6*2]<0)retained++
  })
  if(!raw){mesh='';return}
  const delta=Math.round(100*(1-indexed/raw))
  mesh=num((raw/16+dynamic)/3)+' tris · '+retained+'/'+total+' buffers reused\nIndexed mesh · '+Math.abs(delta)+'% '+(delta<0?'larger':'smaller')
 }
 function cloud(p,m){
  if(!p.basis||p.body||p.noClouds||p.swim)return
  const hit=atmosphere.aimed
  if(hit?.pose===p){
   const c=hit.cloud
   return {title:'Cloud · '+c.kind,lines:[
    'Source  '+(c.source??c.kind)+' · #'+c.id,
    num(c.water*264.17205236)+' US gal · liquid equivalent',
    c.mass?'Released '+c.released+' of 3 rain pulses':'Dry plume',
    num(c.dust)+' kg dust · '+num(c.r)+' m radius',
    num(c.z)+' m high · '+num(Math.hypot(c.vx,c.vy))+' m/s',
    num(c.age)+' / '+num(c.life)+' s lifetime',
    hit.cards+' visible sprites · '+hit.width+'×'+hit.height]}
  }
  // Intersect the same spherical reference layer as bankWeight(). A
  // procedural deck has a weather field but no individual water store.
  if(!m?.frontAt||!p.weather||p.weather[0]<-.95)return
  const [e,n,u]=p.basis[2],r=R+p.h+(p.h<8200?alpine.height(p)*smooth(8200,4750,p.h):0)
  const disc=(r*u)**2+(R+3750-r)*(R+3750+r)
  if(disc<0)return
  const t=-r*u+(r<R+3750?1:-1)*Math.sqrt(disc)
  if(t<0||r<R+3750&&u<0&&r*r*(1-u*u)<R*R)return
  const a=Math.sin(p.lat),b=Math.cos(p.lat),z=r+t*u,d=p.cloudTime??p.time
  const lon=p.lon+Math.atan2(t*e,z*b-t*n*a),lat=Math.asin((z*a+t*n*b)/(R+3750))
  const density=smooth(.18,.65,m.frontAt(R*lon-16*d,R*lat-5*d)+.56*p.weather[0])
  if(!(density>.08))return
  return {title:'Cloud deck · estimate',lines:['Weather field · no stored volume',
   'Cover index  '+num(density*100)+'%','Field drift  16 E · 5 N m/s',
   'Regional blend  '+num(smooth(10500,56000,p.h)*100)+'%']}
 }
 function inspect(p,W,H,alpha){
  const m=alpine.hydro(),probe={}
  const terrain=p.walk?fieldcraft.inspectText(30,probe):''
  const inside=globalThis.shipCabin?.active&&!shipCabin.windowVisible
  const sky=inside?null:cloud(p,m)
  const wet=!inside&&!sky&&phoneWater.inspect(p,W,H)
  water=!!wet
  const info=inside?{title:'Inside ship',lines:[
   'Aim through a window to scan outside',
   num(s.h)+' m altitude · '+num(s.v)+' m/s'
  ]}:sky||wet||terrain&&{title:terrain.split(' · ')[0],lines:[
   terrain.split(' · ').slice(1).join(' · '),
   probe.target?'Cell  '+[probe.target.i,probe.target.j,probe.target.z].map(num).join(' / '):'Surface feature'
  ]}||{title:p.basis?.[2][2]>0?'Atmosphere':'Surface survey',lines:[
   num(p.h)+' m above surface',atmosphere.state().clouds.length+' tracked weather packets',
   (m?.flowTiles?.()??0)+' flow tiles · '+(m?.riverFronts?.()??0)+' river fronts']}
  title.textContent=info.title
  body.textContent=info.lines.join('\n')
  stats.textContent=costScope.classify(p.h).join(' · ')+'\n'+num(100*alpha)+'% local · '+num(100*(1-alpha))+'% orbital\n'+
   (alpha&&alpine.accelerated&&mesh?mesh:alpha?'Surface · software raster':alpine.refinement.length+' terrain bands ready')+
   '\n'+alpine.keyframes.pages+' pages · '+alpine.keyframes.restored+' reused'
 }
 function draw(ctx,p,W,H,alpha){
  if(s.walk)flight=false
  const show=!!(!paused&&!panel&&!hidden&&!p.pinFlight&&!globalThis.godMode?.active&&(s.walk?trail.phone:flight))
  if(show!==active){
   active=show;phone.hidden=!active
   ;(active?phone:$('hud')).append(pane)
   pacing.show(active)
   next=0;water=false;mesh='';phoneWater.reset?.()
  }
  if(!active)return
  const now=performance.now()
  if(now>=next){next=now+200;inspect(p,W,H,alpha)}
  if(water&&(!globalThis.shipCabin?.active||shipCabin.windowVisible))phoneWater.draw(ctx,p,W,H)
  ctx.save();ctx.beginPath();ctx.arc(W/2,H/2,7,0,Math.PI*2)
  ctx.strokeStyle='#041e28';ctx.lineWidth=4;ctx.stroke()
  ctx.strokeStyle='#a4ffef';ctx.lineWidth=2;ctx.stroke();ctx.restore()
 }
 function toggle(){
  if(s.walk)trail.select(14)
  else flight=!flight
 }
 return {toggle,draw,geometry,get active(){return active}}
})()
