// One geographic index feeds the Atlas, the surface queries and the aerial survey.
const earthChart=(()=>{
 let image,world,lines,heights,mat,mesh,enabled=false,basemap
 const ox=-90112,oy=-40960,extent=131072
 async function load(download){
  const [buf,img,net]=await Promise.all([download('drainage.bin?v=44'),download('district.png?v=44'),download('watershed.png?v=44')])
  const bytes=await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  if(bytes.byteLength!==8746912)throw Error('Incomplete river index')
  const decode=data=>createImageBitmap(new Blob([data],{type:'image/png'}),{colorSpaceConversion:'none',premultiplyAlpha:'none'})
  ;[image,world]=await Promise.all([decode(img),decode(net)])
  const c=document.createElement('canvas');c.width=2048;c.height=1536
  const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(image,0,0)
  mat=g.getImageData(0,0,1024,1024).data
  g.drawImage(world,0,0);const w=g.getImageData(0,0,2048,1536).data
  heights=new Uint8Array(1024*1024)
  for(let i=0;i<heights.length;i++)heights[i]=mat[i*4]
  world.close();world=new Uint8Array(2048*1536)
  for(let i=0;i<world.length;i++)world[i]=w[i*4]
  c.width=c.height=1
  return bytes
 }
 function attach(m,bytes){
  if(!m.openChart)return
  new Uint8Array(m.memory.buffer,m.lineIndex(),bytes.byteLength).set(new Uint8Array(bytes))
  new Uint8Array(m.memory.buffer,m.cityDEM(),heights.length).set(heights)
  if(!m.openChart(bytes.byteLength))throw Error('Invalid river table')
  mesh=m;enabled=true
  lines=new Int32Array(m.memory.buffer,m.lineIndex()+16,new Uint32Array(bytes)[0]*5)
  heights=null
  buildBins()
 }
 // Four world-aligned coverage grids. Only redraw after crossing a
 // snap boundary. The lower two grids feed the walking renderer too.
 const bins=new Map(),scales=[24,144,864,5184],step=196608
 function buildBins(){
  bins.clear()
  for(let i=0;i<lines.length;i+=5){
   if(lines[i+4]<=0)continue
   const key=Math.floor(lines[i]/step)+512*Math.floor(lines[i+1]/step)
   if(!bins.has(key))bins.set(key,[])
   bins.get(key).push(i)
  }
 }
 function paths(ctx,x,y,unit){
  const half=256*unit,reach=half+35000,groups=new Map()
  ctx.fillStyle='#000';ctx.fillRect(0,0,512,512)
  for(let i=Math.floor((x-reach)/step);i<=Math.floor((x+reach)/step);i++)
  for(let j=Math.floor((y-reach)/step);j<=Math.floor((y+reach)/step);j++){
   const ids=bins.get(i+512*j)
   if(!ids)continue
   for(const k of ids){
    const a=lines[k]-x,b=lines[k+1]-y,c=lines[k+2]-x,d=lines[k+3]-y,r=lines[k+4]
    if(Math.min(a,c)>half+r||Math.max(a,c)<-half-r||Math.min(b,d)>half+r||Math.max(b,d)<-half-r)continue
    if(!groups.has(r))groups.set(r,new Path2D())
    const q=groups.get(r)
    q.moveTo(256+a/unit,256+b/unit);q.lineTo(256+c/unit,256+d/unit)
   }
  }
  ctx.lineCap='round';ctx.strokeStyle='#fff'
  for(const [r,q] of groups){ctx.lineWidth=Math.max(1.45,2*r/unit);ctx.stroke(q)}
 }
 const waterShader=`
 uniform highp sampler2DArray district;
 uniform vec2 riverCentre[4];
 uniform float chartHeight;
 float traced(vec2 position,float pixel){
  float weight=0.,water=0.;
  for(int i=0;i<4;i++){
   float metres=24.*pow(6.,float(i));
   vec2 uv=(position-riverCentre[i])/(512.*metres);
   float level=(1.-smoothstep(.31,.47,max(abs(uv.x),abs(uv.y))))*(1.-smoothstep(.9,3.6,pixel/metres));
   level*=1.-smoothstep(2450.,4200.,chartHeight/metres);
   if(level>.001){
    vec2 offset=vec2(i%2,i/2);
    float v=textureLod(district,vec3((offset+uv+.5)*.5,1.),0.).r;
    water+=(1.-weight)*level*v;
    weight+=(1.-weight)*level;
    if(weight>.999)break;
   }
  }
  return clamp(water,0.,1.);
 }
 `
 function upload(gl,unit){
  const target=gl.TEXTURE_2D_ARRAY,tex=gl.createTexture(),size=enabled?1024:1
  gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(target,tex)
  gl.texStorage3D(target,enabled?11:1,gl.RGBA8,size,size,2)
  if(enabled)gl.texSubImage3D(target,0,0,0,0,1024,1024,1,gl.RGBA,gl.UNSIGNED_BYTE,mat)
  gl.texParameteri(target,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(target,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
  gl.generateMipmap(target);gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
  const centers=new Float32Array(8).fill(1e9)
  const tmp=document.createElement('canvas');tmp.width=tmp.height=512
  const ctx=tmp.getContext('2d',{alpha:false})
  return (loc,heightLoc,x,y,h)=>{
   gl.uniform1f(heightLoc,h)
   gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(target,tex)
   if(enabled)for(let i=0;i<4;i++){
    const u=scales[i],snap=96*u
    if(h>u*4200||unit===5&&i>1)continue
    if(Math.max(Math.abs(x-centers[2*i]),Math.abs(y-centers[2*i+1]))<snap)continue
    const a=centers[2*i]=Math.round(x/snap)*snap,b=centers[2*i+1]=Math.round(y/snap)*snap
    paths(ctx,a,b,u)
    gl.texSubImage3D(target,0,(i%2)*512,(i>>1)*512,1,512,512,1,gl.RGBA,gl.UNSIGNED_BYTE,tmp)
   }
   gl.uniform2fv(loc,centers)
  }
 }
 function channels(gl,data){
  const a=new Uint8Array(data.length*2)
  for(let i=0;i<data.length;i++){a[i*2]=data[i];a[i*2+1]=enabled?world[i]:0}
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RG8,2048,1536,0,gl.RG,gl.UNSIGNED_BYTE,a)
 }
 const stops=[['Gilbert',0,0],['South Mountain',-29504,2496],['Salt River',-18037,13617],['Colorado',-257994,35300],['Gila',-52052,7957],['Verde',7297,28187],['Agua Fria',-54393,13567],['New River',-49797,25160],['Hassayampa',-89687,1587],['Ember Canyon',-3600,0],['Lava tubes',-98304,-8],['Quartz caves',-131072,-8],['Highland lake',11840,60224],['West lake',-45376,48064]]
 function bind(){
  const canvas=$('cityMap'),g=canvas.getContext('2d'),panel=$('chartPanel')
  let waterOn=true,x=-21600,y=13700,span=108000,target=stops[0],gesture,dirty
  const width=800,height=632
  function background(){
   if(basemap)return
   basemap=document.createElement('canvas');basemap.width=basemap.height=1024
   const ctx=basemap.getContext('2d'),a=ctx.createImageData(1024,1024)
   for(let j=0;j<1024;j++)for(let i=0;i<1024;i++){
    const t=4*(j*1024+i),k=4*((1023-j)*1024+i)
    const h=Math.min(1,Math.max(0,(mat[t]-38)/85)),shade=Math.min(48,Math.max(-44,2.8*((mat[t-4]||mat[t])-(mat[t+4]||mat[t])+(mat[t+4096]||mat[t])-(mat[t-4096]||mat[t]))))
    a.data[k]=28+105*h+shade;a.data[k+1]=53+68*h+shade;a.data[k+2]=63+33*h+shade;a.data[k+3]=255
   }
   ctx.putImageData(a,0,0)
  }
  function redraw(){
   dirty=false
   if(!enabled){$('geoLoc').textContent='Geography unavailable · reload to retry';$('geoGo').disabled=true;return}
   background()
   const scale=width/span,u=a=>width/2+(a-x)*scale,v=b=>height/2-(b-y)*scale
   g.fillStyle='#102232';g.fillRect(0,0,width,height)
   // The relief and vegetation are sampled from the terrain query,
   // with an independent water overlay. Keep the detailed regional DEM.
   if(x-span/2<ox||x+span/2>ox+extent||y-span*.4<oy||y+span*.4>oy+extent||span<50000){
    const topo=document.createElement('canvas');topo.width=256;topo.height=202
    const pen=topo.getContext('2d'),pixels=pen.createImageData(256,202)
    for(let row=0;row<202;row++)for(let i=0;i<256;i++){
     const a=x+(i-127.5)*span/256,b=y+(100.5-row)*span/256
     const rgba=mesh.mapTerrain(a,b)
     const k=(256*row+i)*4
     pixels.data[k]=rgba&255;pixels.data[k+1]=(rgba>>>8)&255;pixels.data[k+2]=(rgba>>>16)&255;pixels.data[k+3]=255
    }
    pen.putImageData(pixels,0,0);g.drawImage(topo,0,0,800,632)
   }
   if(span>=50000)g.drawImage(basemap,u(ox),v(oy+extent),extent*scale,extent*scale)
   const [name,tx,ty]=target
   const layers=[new Path2D(),new Path2D(),new Path2D()]
   for(let j=0;j<lines.length;j+=5){
    const a=lines[j],b=lines[j+1],c=lines[j+2],d=lines[j+3],r=lines[j+4]
    if(!waterOn&&r>0||r<0&&span>300000||Math.min(a,c)>x+span/2||Math.max(a,c)<x-span/2||Math.min(b,d)>y+span*.4||Math.max(b,d)<y-span*.4)continue
    if(r>0&&span<65000&&r*2*scale>3.5){
     g.lineWidth=2*r*scale;g.strokeStyle='#44c7df';g.lineCap='round';g.beginPath()
     g.moveTo(u(a),v(b));g.lineTo(u(c),v(d));g.stroke();continue
    }
    let path=layers[r>0?2:r< -6?1:0]
    path.moveTo(u(a),v(b));path.lineTo(u(c),v(d))
   }
   g.lineCap='round'
   layers.forEach((p,i)=>{g.strokeStyle=['#d0e5dd50','#ffda94bc','#4fd6ff'][i];g.lineWidth=Math.max([.85,2,3.5][i],[11,21,70][i]*scale);g.stroke(p)})
   // Plot the fantasy reserve water from the actual 8 m coverage raster.
   if(waterOn&&span<40000&&Math.abs(x)<30000&&Math.abs(y)<30000){
    const a=habitat.waterways();g.fillStyle='#46daed'
    for(let j=0;j<1536;j++)for(let i=0;i<2048;i++)if(a[i+2048*j]>95)g.fillRect(u(i*8-6148),v(j*8-6140),Math.max(1,8*scale),Math.max(1,8*scale))
   }
   if(!s.body){
    const [a,b]=alpine.local(s)
    g.save();g.translate(u(a),v(b));g.rotate(s.yaw);g.fillStyle='#fff';g.fill(new Path2D('M0 -18L11 13L0 8L-11 13Z'));g.restore()
   }
   const boxes=[]
   function label(txt,a,b,col){
    const i=u(a),j=v(b)
    if(i<1||i>799||j<0||j>630)return
    g.font='600 23px Inter, sans-serif';const w=g.measureText(txt).width+20,l=Math.max(6,Math.min(794-w,i-w/2)),t=j<65?j+14:j-49
    g.fillStyle=col;g.beginPath();g.arc(i,j,6,0,7);g.fill()
    if(boxes.some(([p,q,r])=>l<p+r&&l+w>p&&Math.abs(t-q)<37))return
    boxes.push([l,t,w]);g.fillStyle='#071925eb';g.beginPath();g.roundRect(l,t,w,34,8);g.fill()
    g.fillStyle=col;g.fillText(txt,l+10,t+25)
   }
   label(name,tx,ty,'#ffcd7e')
   if(span<430000)for(const [n,a,b] of [...stops.slice(0,2),['Phoenix',-30510,15450],...stops.slice(2)])if(n!==name)label(n,a,b,n==='Phoenix'||n==='Gilbert'?'#f4f9ff':'#91e6ff')
   const bar=Math.pow(10,Math.floor(Math.log10(span/4)))
   g.fillStyle='#071925cf';g.fillRect(12,566,Math.max(128,bar*scale+28),56);g.fillStyle='#edf9ff';g.font='22px Inter,sans-serif';g.fillText(bar>=1000?bar/1000+' km':bar+' m',24,594);g.fillRect(24,605,bar*scale,4)
   $('geoLoc').textContent=name+'  ·  '+(HOME_LAT/RAD+ty/(R*RAD)).toFixed(4)+'°, '+(HOME_LON/RAD+tx/(R*RAD*Math.cos(HOME_LAT))).toFixed(4)+'°'
   if(name==='Lava tubes'||name==='Quartz caves')$('geoLoc').textContent+=' · Walk north 8 m · T to light your torch'
   $('geoGo').textContent='Travel to '+name
   for(const [i,b] of Array.from($('geoStops').children).entries())b.setAttribute('aria-pressed',String(target===stops[i]))
  }
  function draw(){if(!dirty){dirty=true;requestAnimationFrame(redraw)}}
  function zoom(f){span=Math.max(1200,Math.min(35000000,span*f));draw()}
  for(const stop of stops){
   const b=document.createElement('button');b.textContent=stop[0]
   b.onclick=()=>{target=stop;x=stop[1];y=stop[2];span=stop===stops[0]?32000:stops.indexOf(stop)>=9?4200:20000;draw()}
   $('geoStops').append(b)
  }
  $('geoWater').onclick=()=>{
   waterOn=!waterOn;$('geoWater').textContent=waterOn?'Water ✓':'Water off'
   $('geoWater').setAttribute('aria-pressed',String(waterOn));draw()
  }
  $('geoHere').onclick=()=>{if(!s.body){[x,y]=alpine.local(s);span=19000;draw()}}
  $('geoHome').onclick=()=>{x=-21600;y=13700;span=108000;target=stops[0];draw()}
  $('openChart').onclick=()=>{panel.hidden=!panel.hidden;if(!panel.hidden)draw()}
  $('zoomIn').onclick=()=>zoom(.5);$('zoomOut').onclick=()=>zoom(2)
  canvas.onwheel=e=>{e.preventDefault();zoom(e.deltaY>0?1.32:.76)}
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);gesture=[e.clientX,e.clientY,x,y]}
  canvas.onpointermove=e=>{if(gesture){const f=span/canvas.clientWidth;x=gesture[2]-(e.clientX-gesture[0])*f;y=gesture[3]+(e.clientY-gesture[1])*f;draw()}}
  canvas.onpointercancel=()=>gesture=null
  canvas.onpointerup=e=>{
   if(gesture&&Math.hypot(e.clientX-gesture[0],e.clientY-gesture[1])<6){
    const rect=canvas.getBoundingClientRect(),a=x+span*((e.clientX-rect.left)/rect.width-.5),b=y+span*(height/width)*(.5-(e.clientY-rect.top)/rect.height)
    target=stops.find(([n,u,v])=>Math.hypot(u-a,v-b)<span*.019)||['Map point',a,b]
    draw()
   }
   gesture=null
  }
  $('geoGo').onclick=()=>{
   if(s.homing||s.trip){notify('Finish the current flight first');return}
   const [name,a,b]=target
   if(target===stops[0])return visitReserve(0)
   const lat=HOME_LAT+b/R,lon=HOME_LON+a/(R*Math.cos(HOME_LAT))
   if(Math.abs(lat)>Math.PI*.5||Math.abs(lon)>Math.PI){$('geoLoc').textContent='Outside Earth · choose another point';return}
   const q=home()
   setGeo(q,lat,lon,0,0);q.tilt=.13
   const pad={...q};displace(pad,14.8,5.45);q.ship={lat:pad.lat,lon:pad.lon,yaw:0}
   Object.assign(q,{time:s.time,climate:s.climate,cover:s.cover,rain:s.rain,charge:s.charge,visited:true})
   pendingFlight=null;openPanel('');s=q;firstPerson=true;joyX=joyY=0;forge.settle(q);displays();notify(name+' · Earth')
  }
 }
 document.addEventListener('DOMContentLoaded',bind)
 return {load,attach,upload,waterShader,channels,stops,get enabled(){return enabled}}
})()
