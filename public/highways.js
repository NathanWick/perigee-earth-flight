// Optional Earth layer. The route skeleton is reduced from the Census
// Bureau TIGER/Line primary roads. See source/highways.py for provenance.
// Coordinates are in the same east/north metre chart as edits and tires.
globalThis.highways=(()=>{
 const routes=[],places=[]
 const icon='M7 29 12 3H20L25 29M16 3V10M16 15V19M16 24V29'
 // Bend single routes towards lower saddles and away from lake shores.
 // Shared junctions stay pinned, including the ends of other routes.
 function align(m,lines){
  const hubs=new Set()
  for(const {points} of lines)for(const p of [points[0],points.at(-1)])hubs.add(p.join())
  const seen=new Set()
  for(const {points} of lines)for(const p of points){
   const k=p.join()
   if(seen.has(k))hubs.add(k)
   seen.add(k)
  }
  for(const {points} of lines){
   const heights=points.map(([x,y])=>m.originalHeight(x,y))
   for(let j=1;j<points.length-1;j++){
    const p=points[j]
    if(hubs.has(p.join()))continue
    const [x,y]=p,[a,b]=points[j-1],[c,d]=points[j+1]
    const span=Math.hypot(c-a,d-b)
    if(span<1500)continue
    const target=(heights[j-1]+heights[j+1])*.5
    const penalty=(u,v,z)=>Math.abs(z-target)+330*(1-m.soilAt(u,v))+190*m.surveyWater(u,v)
    let best=penalty(x,y,heights[j])
    if(best<115)continue
    for(const offset of [-600,600,-1250,1250]){
     const u=Math.round(x+(d-b)*offset/span),v=Math.round(y-(c-a)*offset/span)
     const cost=penalty(u,v,m.originalHeight(u,v))+Math.abs(offset)*.061
     if(cost<best){best=cost;p[0]=u;p[1]=v}
    }
   }
  }
  // Ease the sharpest bends into quadratic arcs. Keep through-lanes
  // joined at shared cities, and leave the straight sections straight.
  let budget=11800-lines.reduce((n,r)=>n+r.points.length,0)
  for(const line of lines){
   const path=line.points,result=[path[0]]
   for(let i=1;i<path.length-1;i++){
    const p=path[i],[x,y]=p,[a,b]=path[i-1],[c,d]=path[i+1]
    const l=Math.hypot(a-x,b-y),r=Math.hypot(c-x,d-y)
    const turn=Math.acos(Math.min(1,((x-a)*(c-x)+(y-b)*(d-y))/(l*r)))
    if(!(turn>.23)||hubs.has(p.join())){result.push(p);continue}
    const n=Math.min(8,Math.ceil(turn/.14))
    if(n>budget){result.push(p);continue}
    budget-=n
    const arc=Math.min(810,l*.24,r*.24)
    for(let k=0;k<=n;k++){
     const u=arc*(1-k/n)**2/l,v=arc*(k/n)**2/r
     result.push([x+u*(a-x)+v*(c-x),y+u*(b-y)+v*(d-y)])
    }
   }
   result.push(path.at(-1));line.points=result
  }
 }
 function install(m,data){
  if(routes.length||!globalThis.worldContent?.roads)return 0
  const buf=new ArrayBuffer(data.byteLength)
  new Uint8Array(buf).set(new Uint8Array(data.buffer||data,data.byteOffset||0,data.byteLength))
  const floats=new Float32Array(buf),words=new Uint32Array(buf)
  const lines=[]
  for(let i=0;i<words.length;){
   const number=words[i++],n=words[i++],points=[]
   if(!(number>0&&n>1&&i+2*n<=words.length))throw Error('Malformed interstate chart')
   for(let j=0;j<n;j++)points.push([floats[i++],floats[i++]])
   lines.push({number,points})
  }
  // The immutable regional survey excludes subpixel tributaries.
  // Restore world configuration before any edit or vehicle loads.
  const streams=m.worldStreams(-1)
  m.worldStreams(0)
  try{align(m,lines)}finally{m.worldStreams(streams)}
  const size=lines.reduce((n,t)=>n+2+2*t.points.length,0)
  if(size>24000)throw Error('Interstate chart too large')
  const coords=new Float32Array(m.memory.buffer,m.highwayData(),size)
  const headers=new Uint32Array(coords.buffer,coords.byteOffset,size)
  let at=0
  for(const line of lines){
   headers[at++]=line.number;headers[at++]=line.points.length
   for(const [x,y] of line.points){coords[at++]=x;coords[at++]=y}
  }
  const count=m.openHighways(size*4)
  if(!count)throw Error('Could not open interstate chart')
  routes.push(...lines)
  // Put travel entries on a dry, unobstructed section of the road.
  for(const [number,fraction,area] of [[10,.15,'Southwest'],[80,.02,'Pacific'],[70,.5,'Plains'],[95,.64,'Atlantic']]){
   const line=routes.find(t=>t.number===number)
   if(!line)continue
   const pts=line.points
   for(let i=Math.floor(pts.length*fraction);i<pts.length-1;i++){
    const [a,b]=pts[i],[c,d]=pts[i+1],x=(a+c)*.5,y=(b+d)*.5
    if(m.waterDepth(x,y)>.01||Math.abs(m.highwayDeck(x,y)-m.terrainLevel(x,y))>.2)continue
    places.push({x,y,id:'interstate'+number,name:'I-'+number+' · '+area,place:'Highway',highway:true,icon})
    break
   }
  }
  return count
 }
 function map(g,project,x,y,span,width,height){
  if(!routes.length||span>18000000||span<400)return
  const radius=span*2
  const labels=[]
  g.save();g.lineCap=g.lineJoin='round';g.beginPath()
  for(const {points,number} of routes){
   let started=false,lastLabel=null
   for(const [a,b] of points){
    if(Math.max(Math.abs(x-a),Math.abs(y-b))>radius+40000){started=false;continue}
    const q=project(a,b)
    if(!q){started=false;continue}
    const [i,j]=q
    if(started)g.lineTo(i,j)
    else g.moveTo(i,j)
    started=true
    if(i<40||j<40||i>width-40||j>height-40||lastLabel&&Math.hypot(i-lastLabel[0],j-lastLabel[1])<340)continue
    if(labels.some(([u,v])=>Math.hypot(u-i,v-j)<102))continue
    lastLabel=q;labels.push([i,j,number])
   }
  }
  g.strokeStyle='#091828cc';g.lineWidth=4;g.stroke()
  g.strokeStyle='#ffce72';g.lineWidth=2;g.stroke()
  g.textAlign='center';g.font='bold 13px Inter, sans-serif'
  for(const [u,v,n] of labels){
   g.fillStyle='#142f5d';g.strokeStyle='#eef8ff';g.lineWidth=1.5
   g.beginPath();g.roundRect(u-17,v-11,34,23,6);g.fill();g.stroke()
   g.fillStyle='#db5043';g.fillRect(u-13,v-9,26,3)
   g.fillStyle='white';g.fillText(n,u,v+7)
  }
  g.restore()
 }
 // The read-only overhead map redraws every game tick. Reuse its
 // transparent road overlay until the actual projection changes.
 let sheet,lastView
 function overlay(g,project,x,y,p,w,h){
  if(!routes.length||p.h<8500||p.h>8500000||p.pitch<1.33)return
  const key=[x,y,p.h,p.pitch,p.yaw,p.fov,w,h].join('/')
  if(lastView!==key){
   sheet??=document.createElement('canvas')
   if(sheet.width!==w||sheet.height!==h){sheet.width=w;sheet.height=h}
   const pen=sheet.getContext('2d')
   pen.clearRect(0,0,w,h)
   map(pen,project,x,y,p.h*2,w,h)
   lastView=key
  }
  g.drawImage(sheet,0,0)
 }
 return {install,routes,places,map,overlay}
})()
