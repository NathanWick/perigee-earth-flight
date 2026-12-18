// One geographic index feeds the Atlas, the surface queries and the aerial survey.
const earthChart=(()=>{
 let image,world,lines,heights,mat,mesh,enabled=false,basemap
 const ox=-90112,oy=-40960,extent=131072
 async function load(download){
  const [buf,img,net]=await Promise.all([download('drainage.bin?v=43'),download('district.png?v=43'),download('watershed.png?v=43')])
  const bytes=await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  if(bytes.byteLength!==8726088)throw Error('Incomplete river index')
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
 }
 function upload(gl,unit){
  gl.activeTexture(gl.TEXTURE0+unit)
  const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex)
  if(enabled)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image)
  else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
  gl.generateMipmap(gl.TEXTURE_2D)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
  return tex
 }
 function channels(gl,data){
  const a=new Uint8Array(data.length*2)
  for(let i=0;i<data.length;i++){a[i*2]=data[i];a[i*2+1]=enabled?world[i]:0}
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RG8,2048,1536,0,gl.RG,gl.UNSIGNED_BYTE,a)
 }
 const stops=[['Gilbert',0,0],['South Mountain',-29504,2496],['Salt River',-18037,13617],['Colorado',-257994,35300],['Gila',-52052,7957],['Verde',7297,28187],['Agua Fria',-54393,13567],['New River',-49797,25160],['Hassayampa',-89687,1587],['Ember Canyon',-3600,0],['Lava tubes',-98304,-8],['Quartz caves',-131072,-8]]
 function bind(){
  const canvas=$('cityMap'),g=canvas.getContext('2d'),panel=$('chartPanel')
  let x=-21600,y=13700,span=108000,target=stops[0],gesture,dirty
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
   g.drawImage(basemap,u(ox),v(oy+extent),extent*scale,extent*scale)
   const [name,tx,ty]=target
   const layers=[new Path2D(),new Path2D(),new Path2D()]
   for(let j=0;j<lines.length;j+=5){
    const a=lines[j],b=lines[j+1],c=lines[j+2],d=lines[j+3],r=lines[j+4]
    if(r<0&&span>300000||Math.min(a,c)>x+span/2||Math.max(a,c)<x-span/2||Math.min(b,d)>y+span*.4||Math.max(b,d)<y-span*.4)continue
    let path=layers[r>0?2:r< -6?1:0]
    path.moveTo(u(a),v(b));path.lineTo(u(c),v(d))
   }
   g.lineCap='round'
   layers.forEach((p,i)=>{g.strokeStyle=['#d0e5dd50','#ffda94bc','#4fd6ff'][i];g.lineWidth=Math.max([.85,2,3.5][i],[11,21,70][i]*scale);g.stroke(p)})
   // Plot the fantasy reserve water from the actual 8 m coverage raster.
   if(span<40000&&Math.abs(x)<30000&&Math.abs(y)<30000){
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
 return {load,attach,upload,channels,stops,get enabled(){return enabled}}
})()
