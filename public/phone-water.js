// Read-only water inspection. Keep one phone sample, detached from the
// native scratch port. Camera motion only reprojects the last survey.
globalThis.phoneWater=(()=>{
 const gallons=264.17205236
 const amount=v=>v.toLocaleString('en-US',{maximumFractionDigits:v<100?2:0})
 const names=['Water · Unverified','Finite water','Ocean · Infinite supply','River · Upstream supply','Basin · Unverified','Flood · External supply']
 let sample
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
  for(let lo=0,hi=.08;hi<=4096;lo=hi,hi+=below?.2:Math.max(hi/96,hi<12?.25:.5)){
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
  let incoming=0,outgoing=0
  const n=32
  for(let i=0;i<n;i++){
   const angle=2*Math.PI*i/n,c=Math.cos(angle),s=Math.sin(angle)
   const [,d,u,v]=new Float32Array(m.memory.buffer,m.waterMotion(x+c*5,y+s*5,z),4)
   const q=(u*c+v*s)*d*10*Math.PI/n
   if(q>0)outgoing+=q
   else incoming-=q
  }
  return [incoming,outgoing]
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
 function read(m,hit){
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
  const address=below?0:m.waterSurvey(i,j)
  let [source,n,volume,flags,incoming,outgoing,grouped,active]=address?
   new Float32Array(m.memory.buffer,address,8):[0,0,0,0]
  const data=n?new Float32Array(m.memory.buffer,address+32,3*n):null
  const finite=source===1
  const area=finite&&data?strips(data):null
  const path=(source===2||source===3||source===5)&&data?data.slice():null
  const lines=[]
  let title=names[source]||names[0]
  if(finite){
   lines.push((flags&1?'Partial':flags&4?'Basin':'Body')+' · '+amount(volume*gallons)+' US gal')
   lines.push(amount(n)+' m² · '+(active?'Active':'At rest'))
   lines.push(amount(grouped)+' grouped · '+amount(active)+' active')
   if(flags&1)lines.push('Survey limit · partial area')
   else if(flags&4)lines.push('Original basin footprint')
  }else{
   const [local,kind]=new Float64Array(m.memory.buffer,m.surveyWaterVolume(i,j,z),4)
   if(below)title=kind===5?'Cave · Spring supply':kind===3||kind===4?'Cave · Finite water':'Cave water'
   lines.push('5 m radius · '+amount(local*gallons)+' US gal')
   if(path?.length>3)lines.push(source===2?'Cyan · Toward deeper water':source===3?'Cyan · Upstream course':'Cyan · Supply route')
   else if(source===4||!source&&!below)lines.push('Supply path unconfirmed')
   else if(source===2)lines.push('Open sea at target')
   else if(source===3)lines.push('On channel · trace ended')
   else if(source===5)lines.push('Connected flood basin')
  }
  if(!(flags&2)){
   ;[incoming,outgoing]=flux(m,i,j,z)
   lines.push('Est. flow · 5 m radius')
  }
  if(Number.isFinite(incoming)&&Number.isFinite(outgoing)){
   lines.push('In  '+amount(incoming*60*gallons)+' gpm')
   lines.push('Out  '+amount(outgoing*60*gallons)+' gpm')
  }else lines.push('Flow not measured')
  return {title,lines,area,path,stable:area&&(flags&2)&&!active&&!incoming&&!outgoing}
 }
 function inspect(p,W,H){
  const m=alpine.hydro()
  const hit=m?.waterSurvey&&p?.basis&&!p.body&&!globalThis.groundId&&p.h<4096&&aim(m,p)
  if(!hit){sample=null;return null}
  const {x,y,z,below}=hit
  const key=[below,m.worldRevision(),m.waterBedVersion(),m.regionWaterVersion(),m.riverVersion()].join('/')
  const i=Math.round(x),j=Math.round(y)
  // Re-aiming within one level basin can reuse thousands of stable cells.
  // Local flux estimates depend on the exact point and must be refreshed.
  if(!sample||sample.m!==m||sample.key!==key||!sample.stable||alpine.waterTime<sample.time||
     !sample.area.some(([a,b,row])=>row===j&&i>a&&i<b))
   sample={...read(m,hit),m,key,time:alpine.waterTime}
  sample.hit=hit
  return {title:sample.title,lines:[...sample.lines,'Depth  '+hit.depth.toFixed(2)+' m']}
 }
 function inset(ctx,W,H,hit,area,path,color){
  const r=Math.min(64,H*.13,W*.1)
  if(r<28)return
  let span=1
  if(area)for(const [a,b,y] of area)span=Math.max(span,Math.abs(a-hit.x),Math.abs(b-hit.x),Math.abs(y-hit.y)+.5)
  if(path)for(let i=0;i<path.length;i+=3)span=Math.max(span,Math.abs(path[i]-hit.x),Math.abs(path[i+1]-hit.y))
  const k=.57*r/span
  ctx.save()
  ctx.translate(.18*W,.53*H)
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
  ctx.fillText(Math.round(2*r/k)+' m',0,r-6)
  ctx.restore()
 }
 function draw(ctx,p,W,H){
  if(!sample||p.body||!p.basis)return
  const {area,path,hit}=sample
  if(!area&&!(path?.length>3))return
  const {x,y,z,east}=camera(p)
  const [right,up,forward]=p.basis
  const f=H/p.fov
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
  }else{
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
  inset(ctx,W,H,hit,area,path,color)
  ctx.restore()
 }
 return {inspect,draw,reset(){sample=null}}
})()
