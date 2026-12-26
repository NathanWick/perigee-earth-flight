// Read-only water inspection. Keep one phone sample, detached from the
// native scratch port. Camera motion only reprojects the last survey.
globalThis.phoneWater=(()=>{
 const gallons=264.17205236
 const formats=[0,2].map(maximumFractionDigits=>new Intl.NumberFormat('en-US',{maximumFractionDigits}))
 const amount=v=>formats[+(v<100)].format(v)
 const names=['Water · Unverified','Finite water','Ocean · Infinite supply','River · Upstream supply','Basin · Unverified','Flood · External supply']
 let sample,activity,observer
 const sides=['E','W','N','S','above','below']
 const bearings=['E','NE','N','NW','W','SW','S','SE']
 function dominant(values){
  const peak=Math.max(...values)
  return peak>0?sides[values.indexOf(peak)]:''
 }
 // The latest completed sample covers one physics tick. Resampling
 // uses the current eye for cost context and the aim for the small gauge.
 function monitor(p,hit){
  const m=alpine.hydro()
  if(!m?.waterActivity||p.body)return activity=null
  const [a,b]=alpine.local(p)
  observer=m
  return activity=new Float64Array(m.memory.buffer,m.waterActivity(Math.round(a),Math.round(b),
   Math.round(hit?.x??a),Math.round(hit?.y??b),+!!hit?.below),22).slice()
 }
 function camera(p){
  const [x,y]=alpine.local(p),[a,b,c]=p.shoulder||[0,0,0]
  const east=p.walk?1:p.chartEast??mix(1,Math.max(.175,Math.cos(p.lat))/Math.cos(HOME_LAT),smooth(45,480,p.h))
  return {x:x+a,y:y+b,z:alpine.height(p)+p.h+c,east}
 }
 function aim(m,p){
  const {x,y,z,east}=camera(p),[dx,dy,dz]=p.basis[2]
  const u=dx/east
  // Stop at the first land or water surface. An underground camera must
  // never select the lake in the air interval above its ceiling.
  const below=m.ceiling(x,y,z)<9999
  const gap=t=>{
   const a=x+t*u,b=y+t*dy,h=z+t*dz
   if(below)return m.solidAt(Math.floor(a),Math.floor(b),Math.floor(h))?-1:h-m.caveWater(a,b,h)
   return h-m.terrainLevel(a,b)
  }
  for(let lo=0,hi=.08;hi<=Math.max(65536,p.h*5);lo=hi,hi+=below?.2:Math.max(hi/96,hi<12?.25:.5)){
   if(gap(hi)>0){
    if(below&&hi>60)return
    continue
   }
   for(let n=0;n<12&&hi-lo>.001;n++){
    const mid=(lo+hi)/2
    if(gap(mid)>0)lo=mid
    else hi=mid
   }
   const a=x+hi*u,b=y+hi*dy,h=z+hi*dz
   const level=below?m.caveWater(a,b,h):m.terrainLevel(a,b)
   const depth=below?level-m.footing(a,b,level+.025):m.waterDepth(a,b)
   if(depth>.001&&level-h<=depth+.02)return {x:a,y:b,z:level,depth,below}
   return
  }
 }
 // Estimate gross transport across the same radius as the local gauge.
 // Signed radial speed times water depth times arc length gives m³/s.
 // A steady river can have large inflow and outflow with zero net change.
 function flux(m,x,y,z){
  let incoming=0,outgoing=0,peakIn=0,peakOut=0,from="",to=""
  const n=32
  for(let i=0;i<n;i++){
   const angle=2*Math.PI*i/n,c=Math.cos(angle),s=Math.sin(angle)
   const [,d,u,v]=new Float32Array(m.memory.buffer,m.waterMotion(x+c*5,y+s*5,z),4)
   const q=(u*c+v*s)*d*10*Math.PI/n
   const side=bearings[Math.round(8*i/n)%8]
   if(q>peakOut){peakOut=q;to=side}
   if(-q>peakIn){peakIn=-q;from=side}
   if(q>0)outgoing+=q
   else incoming-=q
  }
  return [incoming,outgoing,from,to]
 }
 // Join adjacent metre cells at the same surface height, preserving dry
 // islands and gaps between enclosures. Smooth centimetre wave ripples
 // in the overlay only. The volume and flow use every original sample.
 function strips(data){
  const rows=new Map(),out=[]
  for(let i=0;i<data.length;i+=3){
   const y=data[i+1]
   if(!rows.has(y))rows.set(y,[])
   rows.get(y).push(i)
  }
  for(const [y,indices] of rows){
   indices.sort((a,b)=>data[a]-data[b])
   let strip
   for(const i of indices){
    const x=data[i],z=data[i+2]
    if(strip&&strip[1]===x-.5&&Math.abs(strip[3]-z)<.12){
     strip[1]=x+.5
     strip[3]+=(z-strip[3])/(strip[1]-strip[0])
    }
    else out.push(strip=[x-.5,x+.5,y,z])
   }
  }
  return out
 }
 // Integrate the game's seafloor over equal-area latitude bands once.
 // Ocean replenishment is unlimited, but the mapped water column is finite.
 let ocean
 function oceanVolume(m){
  if(ocean?.m===m)return ocean.volume
  const radius=6371000*(globalThis.builtWorld?.size||1),rad=Math.PI/180,rows=64,cols=128
  let depth=0
  for(let j=0;j<rows;j++){
   const y=radius*(Math.asin((j+.5)*2/rows-1)-33.31*rad)
   for(let i=0;i<cols;i++){
    const x=radius*Math.cos(33.31*rad)*((i+.5)*2*Math.PI/cols-68.2538*rad)
    depth+=m.oceanDepth(x,y)
   }
  }
  ocean={m,volume:depth*4*Math.PI*radius**2/(rows*cols)}
  return ocean.volume
 }
 function estimate(label,volume){
  const value=volume*gallons
  const unit=[[1e18,'quintillion'],[1e15,'quadrillion'],[1e12,'trillion'],[1e9,'billion'],[1e6,'million']].find(([size])=>value>=size)
  const text=unit?Number((value/unit[0]).toPrecision(3))+' '+unit[1]:amount(value)
  return label+' ≈ '+text+' US gal'
 }
 // Cross-sections perpendicular to the wet, upstream trace. Stop at dry
 // banks, including islands. The label gives the measured length.
 function traceVolume(m,path){
  let volume=0,length=0
  for(let k=0;k<path.length-3;k+=36){
   const end=Math.min(k+36,path.length-3),mid=3*Math.floor((k+end)/6)
   const dx=path[end]-path[k],dy=path[end+1]-path[k+1],d=Math.hypot(dx,dy)
   if(!d)continue
   const x=path[mid],y=path[mid+1]
   let section=m.waterDepth(x,y)
   for(const sign of [-1,1])for(let j=1;j<=256;j++){
    const depth=m.waterDepth(x-sign*j*dy/d,y+sign*j*dx/d)
    if(depth<=0)break
    section+=depth
   }
   length+=d;volume+=section*d
  }
  if(volume>0)return estimate(Math.round(length)+' m reach',volume)
 }
 function read(m,hit,now){
  const {x,y,z,below}=hit
  let i=below?Math.floor(x):Math.round(x),j=below?Math.floor(y):Math.round(y)
  // A wet intersection on a sloping bank can round onto a dry node.
  // Select the closest wet corner of that same metre, never a nearby pool.
  if(!below&&m.waterDepth(i,j)<=0){
   let best=Infinity
   for(let a=Math.floor(x);a<=Math.ceil(x);a++)for(let b=Math.floor(y);b<=Math.ceil(y);b++){
    const d=(x-a)**2+(y-b)**2
    if(d<best&&m.waterDepth(a,b)>0){best=d;i=a;j=b}
   }
  }
  // Only reuse a river trace at the exact same wet node. Local volume,
  // transfers and depth below still come from the current physics sample.
  const reuse=!below&&sample?.source===3&&sample.m===m&&sample.i===i&&sample.j===j&&
   sample.revision===m.worldRevision()&&now>=sample.traced&&now-sample.traced<1000&&
   alpine.waterTime>=sample.time&&alpine.waterTime-sample.time<2
  const address=below||reuse?0:m.waterSurvey(i,j)
  let [source,n,volume,flags,incoming,outgoing,grouped,active]=address?
   new Float32Array(m.memory.buffer,address,8):[0,0,0,0]
  if(reuse)source=3
  const data=n?new Float32Array(m.memory.buffer,address+32,3*n):null
  const finite=source===1
  const area=finite&&data?strips(data):null
  const path=reuse?sample.path:(source===2||source===3||source===5)&&data?data.slice():null
  const lines=[]
  let title=names[source]||names[0]
  let total
  if(finite){
   lines.push((flags&1?'Partial':flags&4?'Basin':'Body')+' · '+amount(volume*gallons)+' US gal')
   lines.push(amount(n)+' m² · '+(active?'Active':'At rest'))
   lines.push(amount(grouped)+' grouped · '+amount(active)+' active')
   if(flags&1)lines.push('Survey limit · partial area')
   else if(flags&4)lines.push('Original basin footprint')
  }else{
   let [local,kind]=new Float64Array(m.memory.buffer,m.surveyWaterVolume(i,j,z),4)
   if(below)title=kind===5?'Cave · Spring supply':kind===3||kind===4?'Cave · Finite water':'Cave water'
   if(reuse)total=sample.total
   else if(source===2&&m.oceanDepth){
    const depth=m.oceanDepth(x,y)
    if(depth>0){
     hit.depth=depth
     local=0
     for(let a=-5;a<=5;a++)for(let b=-5;b<=5;b++)if(a*a+b*b<=25)local+=m.oceanDepth(i+a,j+b)
    }
    total=estimate('World ocean',oceanVolume(m))
   }else if(!below&&(source===3||source===4)){
    const mapped=typeof earthChart!=='undefined'&&earthChart.mappedWater?.(x,y)
    if(mapped){
     const label=mapped.lake?'Mapped lake':(mapped.length/1000).toLocaleString('en-US',{maximumFractionDigits:1})+' km course'
     total=estimate((mapped.partial?'Partial ':'')+label,mapped.volume)
     if(source===4)title=mapped.lake?'Lake · Mapped basin':'River · Mapped course'
    }else if(path?.length>3)total=traceVolume(m,path)
   }
   if(total)lines.push(total)
   lines.push('5 m radius · '+amount(local*gallons)+' US gal')
   if(path?.length>3)lines.push(source===2?'Cyan · Toward deeper water':source===3?'Cyan · Upstream course':'Cyan · Supply route')
   else if(source===4||!source&&!below)lines.push('Supply path unconfirmed')
   else if(source===2)lines.push('Open sea at target')
   else if(source===3)lines.push('On channel · trace ended')
   else if(source===5)lines.push('Connected flood basin')
  }
  let from='',to=''
  const crossing=activity?.slice(8,20)
  if(flags&2){
   if(m.waterBoundary){
    const [a,b,c,d]=new Float32Array(m.memory.buffer,m.waterBoundary(),4)
    if(a)from=sides[b]||'pour'
    if(c)to=sides[d]||''
   }
  }else if(crossing?.some(q=>q>0)){
   const sum=v=>v.reduce((a,b)=>a+b,0)
   const entry=crossing.slice(0,6),exit=crossing.slice(6)
   incoming=sum(entry);outgoing=sum(exit)
   from=dominant(entry);to=dominant(exit)
   lines.push('Measured flow · 5 m radius')
  }else{
   ;[incoming,outgoing,from,to]=flux(m,i,j,z)
   lines.push('Est. flow · 5 m radius')
  }
  if(Number.isFinite(incoming)&&Number.isFinite(outgoing)){
   lines.push('In  '+amount(incoming*60*gallons)+' gpm'+(from?' from '+from:''))
   lines.push('Out  '+amount(outgoing*60*gallons)+' gpm'+(to?' to '+to:''))
  }else lines.push('Flow not measured')
  return {title,lines,area,path,from,to,total,source,i,j,revision:m.worldRevision(),traced:reuse?sample.traced:now,stable:area&&(flags&2)&&!active&&!incoming&&!outgoing}
 }
 function inspect(p,W,H,now=performance.now()){
  const m=alpine.hydro()
  const hit=m?.waterSurvey&&p?.basis&&!p.body&&!globalThis.groundId&&aim(m,p)
  monitor(p,hit)
  if(!hit){sample=projection=null;return null}
  const {x,y,z,below}=hit
  const key=[below,m.worldRevision(),m.waterBedVersion(),m.regionWaterVersion(),m.riverVersion()].join('/')
  const i=Math.round(x),j=Math.round(y)
  // Re-aiming within one level basin can reuse thousands of stable cells.
  // Local flux estimates depend on the exact point and must be refreshed.
  if(!sample||sample.m!==m||sample.key!==key||!sample.stable||alpine.waterTime<sample.time||
     !sample.area.some(([a,b,row])=>row===j&&i>a&&i<b))
   sample={...read(m,hit,now),m,key,time:alpine.waterTime}
  sample.hit=hit
  return {title:sample.title,lines:[...sample.lines,'Depth  '+hit.depth.toFixed(2)+' m']}
 }
 function inset(ctx,W,H,hit,area,path,color,lens){
  const r=Math.min(64,H*.13,W*.1)
  if(r<28)return
  let span=1
  if(!area&&!path)span=5
  if(area)for(const [a,b,y] of area)span=Math.max(span,Math.abs(a-hit.x),Math.abs(b-hit.x),Math.abs(y-hit.y)+.5)
  if(path)for(let i=0;i<path.length;i+=3)span=Math.max(span,Math.abs(path[i]-hit.x),Math.abs(path[i+1]-hit.y))
  const k=.57*r/span
  ctx.save()
  ctx.translate(lens?.405*W:.18*W,lens?.71*H:.53*H)
  ctx.beginPath();ctx.arc(0,0,r,0,2*Math.PI)
  ctx.fillStyle='#071228de';ctx.fill()
  ctx.strokeStyle=color;ctx.lineWidth=1.4;ctx.stroke()
  ctx.fillStyle=color
  if(area)for(const [a,b,y] of area)ctx.fillRect((a-hit.x)*k,(hit.y-y-.5)*k,(b-a)*k,k+.3)
  if(path){
   ctx.beginPath();ctx.moveTo(0,0)
   for(let i=0;i<path.length;i+=3)ctx.lineTo((path[i]-hit.x)*k,(hit.y-path[i+1])*k)
   ctx.lineWidth=3;ctx.stroke()
   ctx.beginPath();ctx.arc((path.at(-3)-hit.x)*k,(hit.y-path.at(-2))*k,4,0,2*Math.PI);ctx.fill()
  }
  ctx.fillStyle='white';ctx.strokeStyle='#13223a';ctx.lineWidth=1.5
  ctx.beginPath();ctx.arc(0,0,3,0,2*Math.PI);ctx.fill();ctx.stroke()
  ctx.textAlign='center';ctx.font='bold '+Math.max(10,r*.21)+'px sans-serif'
  ctx.fillText('N',0,-r+14)
  // North-up dial. Draw the direction of travel, so an inlet points
  // inward from its source and an outlet points toward its destination.
  for(const [dir,inlet] of [[sample.from,true],[sample.to,false]]){
   const bearing=bearings.indexOf(dir)
   if(dir==='above'||dir==='below'){
    const label=(inlet?'IN ':'OUT ')+((dir==='above')===inlet?'↓':'↑')
    ctx.save();ctx.strokeStyle='#001624';ctx.lineWidth=4
    ctx.fillStyle=inlet?'#71ffcf':'#ffab55'
    ctx.strokeText(label,0,(inlet?-.27:.38)*r)
    ctx.fillText(label,0,(inlet?-.27:.38)*r)
    ctx.restore()
   }
   if(bearing<0)continue
   ctx.save()
   ctx.rotate(-bearing*Math.PI/4)
   ctx.translate(r*.5,inlet?-4:4)
   if(inlet)ctx.rotate(Math.PI)
   const len=r*.165
   ctx.beginPath();ctx.moveTo(-len,0);ctx.lineTo(len,0)
   ctx.lineTo(len-5,-4);ctx.moveTo(len,0);ctx.lineTo(len-5,4)
   ctx.lineJoin=ctx.lineCap='round'
   ctx.strokeStyle='#051c2e';ctx.lineWidth=6;ctx.stroke()
   ctx.strokeStyle=inlet?'#71ffcf':'#ffab55';ctx.lineWidth=3;ctx.stroke()
   ctx.restore()
  }
  ctx.fillStyle='#fff';ctx.fillText(Math.round(2*r/k)+' m',0,r-6)
  ctx.restore()
 }
 // Cache just the HUD ink, never the game image. Wait for a stationary
 // camera before allocating a canvas. Moving views project live.
 let projection,ink
 function draw(ctx,p,W,H){
  if(!sample||p.body||!p.basis)return
  const {area,path,hit}=sample
  if(!area&&!(path?.length>3)&&!sample.from&&!sample.to)return
  const {x,y,z,east}=camera(p)
  const [right,up,forward]=p.basis
  const f=H/p.fov
  const output=ctx
  if(typeof OffscreenCanvas!=='undefined'&&W*H<=2304000){
   const pose=[W,H,x,y,z,east,f,...right,...up,...forward,!!p.depthLens]
   const same=projection&&pose.every((v,i)=>v===projection.pose[i])
   const content=area||path
   if(same&&projection.content===content&&projection.from===sample.from&&projection.to===sample.to&&
      projection.a===hit.x&&projection.b===hit.y){
    ctx.drawImage(ink.canvas,0,0,W,H)
    return
   }
   projection={pose}
   if(same){
    if(!ink||ink.canvas.width!==W||ink.canvas.height!==H)ink=new OffscreenCanvas(W,H).getContext('2d')
    if(ink){
     ctx=ink
     ctx.clearRect(0,0,W,H)
     Object.assign(projection,{content,from:sample.from,to:sample.to,a:hit.x,b:hit.y})
    }
   }
  }else projection=null
  function view(a,b,h){
   const dx=(a-x)*east,dy=b-y,dz=h-z
   const dot=v=>dx*v[0]+dy*v[1]+dz*v[2]
   return [dot(right),dot(up),dot(forward)]
  }
  function vertex(v,start=false){
   const k=f/v[2]
   if(start)ctx.moveTo(W/2+k*v[0],H/2-k*v[1])
   else ctx.lineTo(W/2+k*v[0],H/2-k*v[1])
  }
  const color=area?'#c18aff':'#55edff'
  ctx.save()
  ctx.beginPath()
  if(area){
   // Clip each strip to the near plane before dividing by depth. The
   // phone can be aimed at a pond while standing inside its footprint.
   for(const [a,b,j,h] of area){
    const corners=[view(a,j-.5,h),view(b,j-.5,h),view(b,j+.5,h),view(a,j+.5,h)]
    let u=corners[3],start=true
    for(const v of corners){
     if((u[2]>.07)!==(v[2]>.07)){
      const t=(.07-u[2])/(v[2]-u[2])
      vertex([u[0]+(v[0]-u[0])*t,u[1]+(v[1]-u[1])*t,.07],start);start=false
     }
     if(v[2]>.07){vertex(v,start);start=false}
     u=v
    }
    if(!start)ctx.closePath()
   }
   ctx.fillStyle='#9c42ff94';ctx.fill()
  }else if(path?.length>3){
   let start=true
   for(let i=0;i<path.length;i+=3){
    const v=view(path[i],path[i+1],path[i+2]+.06)
    if(v[2]>.07)vertex(v,start)
    start=v[2]<=.07
   }
   ctx.lineJoin='round';ctx.lineCap='round'
   ctx.strokeStyle='#082435bb';ctx.lineWidth=6;ctx.stroke()
   ctx.strokeStyle=color;ctx.lineWidth=3;ctx.stroke()
  }
  inset(ctx,W,H,hit,area,path,color,p.depthLens)
  ctx.restore()
  if(ctx!==output)output.drawImage(ink.canvas,0,0,W,H)
 }
 return {inspect,draw,monitor,get activity(){return activity},reset(){
  observer?.stopWaterActivity?.();observer=activity=sample=projection=ink=null
 }}
})()
