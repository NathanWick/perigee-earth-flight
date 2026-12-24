// The scanner reads the displayed pose and the renderer's own retained
// buffers. Never advance physics or issue a second render to inspect a site.
globalThis.fieldPhone=(()=>{
 const phone=document.createElement('aside'),pane=$('pacing')
 phone.id='fieldPhone';phone.hidden=true
 phone.innerHTML='<header>DIAGNOSTICS <span>● LIVE</span></header><canvas class="sample" width="320" height="126"></canvas><div id="animalWhy" hidden><b></b><strong></strong><div></div></div><h3></h3><section></section><div id="eventNear" class="eventCard" hidden></div><div id="flowLoad"><strong></strong><i></i><div></div></div><footer></footer><button type="button">Expand analysis</button>'
 $('hud').append(phone)
 const title=phone.querySelector('h3'),body=phone.querySelector('section'),stats=phone.querySelector('footer')
 const expand=phone.querySelector('button'),sample=phone.querySelector('canvas.sample')
 let survey,expanded=false,telling=''
 expand.onclick=()=>{
  expanded=!expanded
  expand.setAttribute('aria-expanded',String(expanded))
  expand.textContent=expanded?'Close analysis':'Expand analysis'
  phone.classList.toggle('expanded',expanded)
 }
 let flight=false,active=false,next=0,water=false,mesh=''
 const num=new Intl.NumberFormat('en-US',{maximumFractionDigits:0}).format
 const format=new Intl.NumberFormat('en-US',{maximumFractionDigits:2}).format
 function geometry(layers,spans,far,dynamic){
  let raw=0,indexed=0,retained=0,total=0
  layers.forEach(({size,unique},i)=>{
   if(!size)return
   raw+=size*16;indexed+=unique*16+size*4
   total++
   if((i<6?spans:far)[(i<6?i:i-6)*2]<0)retained++
  })
  if(!raw){mesh='';return}
  const delta=Math.round(100*(1-indexed/raw))
  mesh=num((raw/16+dynamic)/3)+' tris · '+retained+'/'+total+' buffers reused\nIndexed mesh · '+Math.abs(delta)+'% '+(delta<0?'larger':'smaller')
  const photo=alpine.overhead
  if(photo?.active)mesh+='\nOverhead · '+photo.width+'×'+photo.height+' · '+photo.levels+' levels'
 }
 function cloud(p,m){
  if(!p.basis||p.body||p.noClouds||p.swim)return
  const hit=atmosphere.aimed
  if(hit?.pose===p){
   const c=hit.cloud
   return {title:c.family||c.kind,lines:[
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
 function flowLoad(p,aimed){
  const meter=$('flowLoad')
  const a=aimed?phoneWater.activity:phoneWater.monitor(p)
  meter.hidden=!a
  if(!a)return
  const ms=alpine.waterCPU,percent=Math.round(ms*6)
  meter.querySelector('strong').textContent='Water CPU · '+ms.toFixed(2)+' ms · '+percent+'% of 60 FPS'
  meter.style.setProperty('--load',Math.min(100,percent)+'%')
  meter.style.setProperty('--hot',percent>40?'#ff997f':percent>15?'#ffd36d':'#73f7cd')
  const lines=['2 mi · '+num(a[0])+' surface · '+num(a[1])+' tunnel']
  if(a[2])lines.push(num(a[2])+' regional fronts')
  if(a[7]||a[3])lines.push(format(a[7])+' m³ stored · '+format(a[3])+' m³/s moved')
  if(a[5]||a[6])lines.push('Shaft ↑ '+format(a[5])+' ↓ '+format(a[6])+' m³/s')
  if(a[4]||a[21])lines.push('To river/sea '+format(a[4])+' m³/s','World exports '+format(a[21])+' m³')
  if(a[20])lines.push('Water grid at capacity')
  meter.querySelector('div').textContent=lines.join('\n')
 }
 function inspect(p,W,H,alpha){
  const m=alpine.hydro(),probe={}
  const inside=globalThis.shipCabin?.active&&!shipCabin.windowVisible
  const animal=!inside&&trail.scanAnimal?.(p)
  // A large weather packet can cover the camera, even while the ray
  // ends at the player's feet. Resolve nearby surfaces first.
  const terrain=!inside&&!animal&&p.walk?fieldcraft.inspectText(30,probe):''
  const sky=inside||animal||terrain?null:cloud(p,m)
  const wet=!inside&&!animal&&!sky&&phoneWater.inspect(p,W,H)
  survey=wet?null:probe
  water=!!wet
  flowLoad(p,!inside&&!sky)
  // Beside an event, or with one of its clouds in view, its card says what
  // is going on. The same card opens on the map.
  const box=$('eventNear'),event=inside||p.mirror?null:sky&&globalThis.atmosphere?.aimed?.cloud&&eventAtlas.cloud(atmosphere.aimed.cloud.id)||eventAtlas.near()
  box.hidden=!event;telling=event?.kind||''
  // The card comes first. Expand analysis brings the raw readings back.
  phone.classList.toggle('eventful',!!event)
  // The card already has the cost of its own water.
  $('flowLoad').classList.toggle('told',!!event&&event.kind.startsWith('water'))
  if(event)eventAtlas.fill(box,event)
  // What the animal in question is up to, and what keeps it where it is.
  const why=$('animalWhy'),one=inside||p.mirror?null:globalThis.wildMotives?.meant?.(p)[0]
  why.hidden=!one
  phone.classList.toggle('animal',!!one)
  if(one){
   const [head,lead,rest]=why.children,[first,...more]=one.lines
   const set=(e,t)=>{if(e.textContent!==t)e.textContent=t}
   set(head,one.name+' · '+one.d.toFixed(1)+' m · '+(one.aimed?'pointed at':'nearest'));set(lead,first);set(rest,more.join('\n'))
  }
  const info=inside?{title:'Inside ship',lines:[
   'Aim through a window to scan outside',
   num(s.h)+' m altitude · '+num(s.v)+' m/s'
  ]}:animal||sky||wet||terrain&&{title:terrain.split(' · ')[0],lines:[
   terrain.split(' · ').slice(1).join(' · '),
   probe.target?'Cell  '+[probe.target.i,probe.target.j,probe.target.z].map(num).join(' / '):'Surface feature'
  ]}||{title:p.basis?.[2][2]>0?'Atmosphere':'Surface survey',lines:[
   num(p.h)+' m above surface',atmosphere.state().clouds.length+' tracked weather packets',
   (m?.flowTiles?.()??0)+' flow tiles · '+(m?.riverFronts?.()??0)+' river fronts']}
  if(title.textContent!==info.title)title.textContent=info.title
  let text=info.lines.join('\n')
  if(wet&&alpine.localWaterBacklog>.25)text+='\nLocal flow catching up · '+num(alpine.localWaterBacklog)+' s queued'
  if(!wet&&probe.layers)text+='\n0.15 / 0.6 / 1.5 / 3 m below\n'+probe.layers.join(' → ')
  if(body.textContent!==text)body.textContent=text
  const footer=costScope.classify(p.h).join(' · ')+'\n'+num(100*alpha)+'% local · '+num(100*(1-alpha))+'% orbital\n'+
   (alpha&&alpine.accelerated&&mesh?mesh:alpha?'Surface · software raster':alpine.refinement.length+' terrain bands ready')+
   '\n'+(earthBoot.state.surfaceSize&&alpha?earthBoot.state.surfaceSize+' · '+(alpine.accelerated?'GPU':'CPU')+'\n':'')+alpine.keyframes.pages+' pages · '+alpine.keyframes.restored+' reused'
  if(stats.textContent!==footer)stats.textContent=footer
 }
 // A small false-colour window over actual camera-space depth. Both
 // renderers use the same thresholds and leave the centre aim clear.
 const palette=['#ffb25c','#55e5cc','#a99aff']
 let previous,velocity=0
 // Where the window sits, in shares of the view. Its heading and scale hang
 // above and below, and all of it keeps clear of the panels on the page.
 const lensBox=[.04,.41,.25,.26]
 let boxedAt=-1e9,boxed=true
 function findRoom(){
  const now=performance.now()
  if(now-boxedAt<250)return boxed
  boxedAt=now
  const W=innerWidth,H=innerHeight,size=Math.min(W/102,H/56),above=2*size,below=6.82*size
  for(const [w,h] of [[.25,.26],[.17,.18]]){
   const spot=globalThis.hudRoom?globalThis.hudRoom.free(w*W,h*H+above+below,.04*W,.41*H-above):[.04*W,.41*H-above]
   if(!spot)continue
   lensBox.splice(0,4,spot[0]/W,(spot[1]+above)/H,w,h)
   return boxed=true
  }
  return boxed=false
 }
 function lens(p){
  if(!active||!expanded&&innerWidth<1100||paused||panel||hidden||p.mirror||p.body||p.pinFlight||globalThis.godMode?.active||
    (s.walk?!trail.phone:!flight)||!p.basis||globalThis.shipCabin?.active&&!shipCabin.windowVisible||!findRoom())return 0
  return 10**Math.max(0,Math.ceil(Math.log10(Math.max(1,p.h/60))))
 }
 function tint(pen,m,image,w,h,unit){
  const depth=new Float32Array(m.memory.buffer,m.eventDepth(),w*h)
  const [x,y,width,height]=lensBox.map((v,i)=>Math.floor(v*(i%2?h:w)))
  const patch=pen.createImageData(width,height),out=patch.data
  for(let j=0,k=0;j<height;j++)for(let i=0;i<width;i++,k+=4){
   const index=(j+y)*w+x+i,inv=depth[index]*unit
   const color=inv>1/32?0xffb25c:inv>1/256?0x55e5cc:0xa99aff
   for(let c=0;c<3;c++){
    const base=image.data[4*index+c]
    out[k+c]=inv>0?.47*base+.53*(color>>(16-8*c)&255):base
   }
   out[k+3]=image.data[4*index+3]
  }
  pen.putImageData(patch,x,y)
 }
 function parallax(ctx,p,W,H){
  const unit=p.depthLens
  if(!unit){previous=null;velocity=0;return}
  const [a,b]=alpine.local(p),[u,v]=p.basis[0],now=performance.now()
  const [x,y,w,h]=lensBox.map((v,i)=>v*(i%2?H:W))
  const dt=previous?(now-previous.now)/1000:0
  const dx=previous?(a-previous.a)*(p.chartEast||1)*u+(b-previous.b)*v:0
  // Ignore teleportation and camera rotation. A lateral translation
  // projects as focal length times camera displacement divided by depth.
  velocity=dt>0&&dt<1&&Math.abs(dx)<100*unit?velocity+(dx/dt-velocity)*(1-Math.exp(-dt*6)):0
  previous={a,b,now}
  const size=Math.min(W/102,H/56),line=1.58*size
  const dist=d=>d>=1000?+(d/1000).toFixed(1)+' km':d+' m'
  ctx.save()
  ctx.fillStyle='#061a29ed';ctx.textAlign='left';ctx.textBaseline='middle'
  ctx.fillRect(x,y-2*size,w,2*size)
  ctx.fillRect(x,y+h,w,4*line+.5*size)
  ctx.lineWidth=Math.max(1,size*.09);ctx.strokeStyle='#cdfaf5a0'
  ctx.strokeRect(x,y,w,h)
  ctx.font='bold '+size+'px sans-serif';ctx.fillStyle='#dafbf6'
  ctx.fillText('PARALLAX   /   DEPTH',x+.65*size,y-size,w-1.3*size)
  const drift=Math.abs(velocity)>.03*unit
  const baseline=drift?-velocity:unit
  ctx.font=size+'px monospace'
  ctx.fillText(drift?'Side motion · px/s':'Side step · '+dist(unit),x+.65*size,y+h+line*.68,w-1.3*size)
  for(let i=0;i<3;i++){
   const d=[10,100,1000][i]*unit,shift=baseline*H/(p.fov*d)
   const cy=y+h+line*(i+1.7)
   ctx.fillStyle=palette[i];ctx.fillRect(x+size*.65,cy-size*.39,size*.78,size*.78)
   ctx.fillText(dist(d),x+size*2,cy)
   const length=Math.min(w*.28,Math.abs(shift)*.55)
   ctx.fillRect(x+w*.53,cy-size*.12,Math.sign(shift)*Math.min(length,w*.12),size*.24)
   ctx.textAlign='right'
   ctx.fillText((drift?shift<0?'← ':'→ ':'')+Math.abs(shift).toFixed(1)+(drift?'':' px'),x+w-size*.6,cy,w*.32)
   ctx.textAlign='left'
  }
  ctx.restore()
 }
 function draw(ctx,p,W,H,alpha){
  if(s.walk)flight=false
  const show=!!(!paused&&!panel&&!hidden&&!p.pinFlight&&!globalThis.godMode?.active&&(s.walk?trail.phone:flight))
  if(show!==active){
   active=show;phone.hidden=!active
   ;(active?phone:$('hud')).append(pane)
   pacing.show(active)
   next=0;water=false;mesh='';previous=null;velocity=0;phoneWater.reset?.()
  }
  if(!active)return
  const now=performance.now()
  if(now>=next){
   inspect(p,W,H,alpha)
   // A crop of the displayed image, never another scene render.
   if(sample?.getContext&&ctx.canvas){
    const src=mobileDisplay?ctx.canvas:alpha>.5?$('alpine'):gpuRender?$('gpu'):buffer||ctx.canvas
    const w=Math.min(src.width*.4,src.height*.65),h=w*126/320
    sample.getContext('2d').drawImage(src,(src.width-w)/2,(src.height-h)/2,w,h,0,0,320,126)
   }
   // Leave breathing room after an expensive connected-body survey.
   const end=performance.now()
   next=end+Math.max(200,Math.min(800,(end-now)*20))
  }
  if(globalThis.instruments&&survey){
   const {path,project}=instruments
   ctx.save()
   if(survey.root||survey.wood){
    const show=project(p)
    if(survey.root)for(let i=0;i<8;i++){
     const [x,y,z]=survey.root
     path([show(survey.root),show([x+.82*Math.sin(i*.785),y+.82*Math.cos(i*.785),z-.4])],'#97df92',1.4)
    }
    if(survey.wood)for(const q of survey.wood)path([show(q),show(q.slice(3))],'#ffd88c',2.5)
   }
   path([[W/2+9,H/2],[W*.57,H*.43],[W*.69,H*.43]],'#91f7dbad',1.25)
   ctx.restore()
  }
  parallax(ctx,p,W,H)
  if(water&&(!globalThis.shipCabin?.active||shipCabin.windowVisible))phoneWater.draw(ctx,p,W,H)
  ctx.save();ctx.beginPath();ctx.arc(W/2,H/2,7,0,Math.PI*2)
  ctx.strokeStyle='#041e28';ctx.lineWidth=4;ctx.stroke()
  ctx.strokeStyle='#a4ffef';ctx.lineWidth=2;ctx.stroke();ctx.restore()
 }
 function toggle(){
  if(s.walk)trail.select(14)
  else flight=!flight
 }
 return {toggle,draw,geometry,lens,lensBox,tint,get active(){return active},get telling(){return active?telling:''}}
})()
