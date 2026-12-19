<!-- Local browser tests only. In a private preview, append this
instead of </body></html> in a copy of the game shell. Use ?lake and
?lake&old to compare L09 with the former projection, ?bend&first for
the river, ?flight for heat, ?water&first to walk through the lagoon. -->
<style>#capture41{position:fixed;inset:0;overflow:auto;background:#123;z-index:2147483647;color:white}#frames41{display:grid;grid-template-columns:repeat(3,1fr)}#frames41 canvas{width:100%}</style><div id=capture41><div id=message41>Loading surface</div><main id=frames41></main></div><script>
const output41=$('message41')
boot=async function(){try{
 const query=new URLSearchParams(location.search)
 await alpine.init()
 output41.textContent='Compiling flight'
 const gpu=document.createElement('canvas'),gl=gpu.getContext('webgl2',{alpha:false,preserveDrawingBuffer:true})
 if(query.has('old')){
   shaders.common=shaders.common.replace('// geodetic coverage',`float d=length(metres);
  vec2 tangent=state.zy+metres/vec2(.666480425*R,R);
  vec2 delta=tangent-geo;
  delta.x-=2.*PI*round(delta.x/(2.*PI));
  geo+=delta*(1.-smoothstep(10000.,43000.,d))*(1.-smoothstep(20000.,76000.,state.x));`)
 }
 // Lock the pixel grid while comparing consecutive replay frames.
 // Read actual fragment coverage and the ground length per screen pixel
 // from the compiled flight shader, independent of weather and lighting.
 if(query.has('width'))shaders.earthFS=shaders.earthFS.replace('float coverageWeight=',`frag=vec4(flowCoverage,floor(abs(dFdx(address.x)))/255.,fract(abs(dFdx(address.x))),1.);return;
   float coverageWeight=`)
 const render41=await buildRenderer(gl,true)
 const w=W=query.has('measure')?272:540,h=H=query.has('measure')?154:304
 const off=document.createElement('canvas');off.width=w;off.height=h
 const pen=off.getContext('2d',{willReadFrequently:true})
 firstPerson=query.has('first')
 s=initial();s.auto=s.fast=true
 skyRules.set(s,'dayLock',true,true)
 function snapshot(p){
  const a=query.has('force')?+query.get('force'):alpine.weight(p)
  if(a<1){render41(p,w,h,!firstPerson);pen.drawImage(gpu,0,0,w,h)}
  if(a>0){const canvas=alpine.present(p,a)||$('alpine');pen.globalAlpha=a;pen.drawImage(canvas,0,0,w,h);pen.globalAlpha=1}
  if(gl.getError())throw Error('GL error '+p.h)
 }
 function capture(p){
  snapshot(p)
  return pen.getImageData(0,0,w,h).data
 }
 function delta(a,b){
  let d=0
  for(let i=0;i<a.length;i++)d+=Math.abs(a[i]-b[i])
  return d*4/(a.length*3)
 }
 function config(p){
  if(query.has("sky"))return p; p.weather=[+(query.get('bias')??'-1'),+(query.get('rain')??0),0,0];return p
 }
 let local=true
 const pair=(p,label)=>{
  snapshot(p)
  if(p.mountPose){
   canvas.width=w;canvas.height=h
   ctx.drawImage(off,0,0);entry(p);pen.drawImage(canvas,0,0)
  }
  const frame=document.createElement('canvas');frame.width=w;frame.height=h
  frame.getContext('2d').drawImage(off,0,0)
  let tile=document.createElement('label')
  tile.textContent=label;tile.append(frame);$('frames41').append(tile)
  return pen.getImageData(0,0,w,h).data
 }
 if(query.has('gallery')){
  const shore=query.has('shore')
  const gallery=$('frames41')
  const style=document.createElement('style')
  style.textContent='#capture41{background:#081524;color:#bddeed;padding:1.6vw;font:500 1vw system-ui} #message41{font:600 1.45vw system-ui;color:white;padding:0 0 1.3vw} #frames41{gap:1.3vw .7vw} #frames41 canvas{display:block;margin-top:.42vw;border-radius:.38vw} #frames41 label{font-variant-numeric:tabular-nums}'
  document.head.append(style)
  if(!shore)gallery.style.gridTemplateColumns='repeat(4,1fr)'
  const rows=shore?[148,80,58,38,22,12,6,4,2]:[3630000,131200,63500,24500,7600,4300,1450,1.72]
  output41.textContent='Rendering the diagnostic gallery'
  for(const height of rows){
   const foot=height===1.72
   setGeo(s,foot?HOME_LAT:4.10406*RAD,foot?HOME_LON:-103.48114*RAD,foot?Math.PI:0,Math.max(0,height-6))
   s.auto=false;s.fast=false;s.walk=foot;s.time=10;s.jump=0;s.tilt=-.41;s.feet=alpine.height({...s,walk:false})
   skyRules.set(s,'calm',true,true)
   for(const clear of shore?[true]:[false,true]){
    trials.noClouds=clear
    const state=flightView()
    const p={...view({...s,cameraPitch:foot?-.41:shore?.72:height===1450?-.56:1.05}),weather:state.weather,noClouds:state.noClouds,h:height}
    if(foot)p.ship=null
    if(height<18000)for(let k=0;k<28;k++)alpine.survey(p)
    const pix=pair(p,(height<1000?height+' m':height/1000+' km')+(shore?'':clear?'   /   No clouds':'   /   Clouds on'))
    if(!pix.some((v,i)=>i%4===1&&v>55))throw Error('Empty preview '+height)
    await new Promise(requestAnimationFrame)
   }
  }
  output41.textContent=shore?'No Man’s Craft    /    Pacific descent':'No Man’s Craft    /    Same camera with and without clouds'
  return
 }
 if(query.has('haze')){
  const report=[]
  for(const height of [2,160,1300]){
   setGeo(s,HOME_LAT,HOME_LON,0,height)
   const p=config(view({...s,cameraPitch:.095}));p.h=height
   const first=pair(p,'Default '+height),second=pair({...p,aerial:false},'Disabled '+height)
   const again=capture(p)
   report.push([delta(first,second).toFixed(2),delta(first,again).toFixed(2)])
  }
  output41.textContent='Haze complete '+JSON.stringify(report);return
 }
 if(query.has('front')||query.has('wave')||query.has('clear')){
  const clear=query.has('clear'),wave=query.has('wave')
  const heights=clear?[3630000,1250000,700000,360000,190000,131200,93000,63500,35800,24400,14500,9000,6500,4713,2750,1447,680,320,120,22,6,1.72]:
    wave?[148,105,82,58,38,22,12,6,2]:[180000,131200,96000,63500,49000,35000,19000,11000,5700,4200,3200,2450,1450,300,6]
  const results=[]
  for(const [j,height] of heights.entries()){
   setGeo(s,4.10406*RAD,-103.48114*RAD,0,Math.max(0,height-6))
   s.walk=height===1.72;s.auto=false;s.fast=false
   if(s.walk){setGeo(s,HOME_LAT,HOME_LON,Math.PI,0);s.jump=0;s.feet=alpine.height({...s,walk:false});s.tilt=-.41}
   const pitch=wave?.69:height<1800?-.5:1.05
   let p=view({...s,cameraPitch:pitch});p.h=height;p.weather=wave?[-1,0,0,0]:[.08,0,0,0]
   if(height<18000)for(let k=0;k<20;k++)alpine.survey(p)
   if(clear){
    skyRules.set(s,'calm',j%2===0,true);s.cover=.3;s.rain=.41
    trials.noClouds=true
    const actual=flightView()
    if(!actual.noClouds||actual.fairClouds||actual.weather.join()!=='-1,0,0,0')throw Error('Cloud override '+height)
    p={...p,weather:actual.weather,noClouds:true}
    capture(p) // Populate the surface cache before the comparison.
    const got=pair(p,'Clear '+height+' m')
    trials.noClouds=false
    const normal=flightView()
    if(normal.noClouds||normal.weather[0]<-.95)throw Error('Cloud restore '+height)
    const err=delta(got,capture({...p,weather:[-1,0,0,0]}))
    if(err>.1)throw Error('Clear mismatch '+height+' '+err)
    results.push(delta(got,capture({...p,noClouds:false,weather:[.34,0,0,0]})).toFixed(1))
   }else{
    const pix=pair(p,height+' m')
    results.push(delta(pix,capture({...p,h:height+.05})).toFixed(2))
   }
   output41.textContent='Replay '+height
   await new Promise(requestAnimationFrame)
  }
  output41.textContent='Replay complete · '+results.join(',');return
 }
 if(query.has('lake')){
  const lat=(90-106.5*180/1024)*RAD,lon=137.8125*RAD
  let results=[]
  for(const east of [-10,-6,0,6,10,0]){
   setGeo(s,lat,lon+east*1000/(R*Math.cos(lat)),0,24400)
   let p=config(view({...s,cameraPitch:Math.PI/2}))
   p.fov=1.17
   const img=capture(p),m=24400*p.fov/h
   const center=Math.round(w*.5-east*1000/m)
   const water=x=>{
    const k=4*(x+Math.floor(h/2)*w)
    return img[k+2]-img[k]>48&&img[k+1]-img[k]>27
   }
   let l=center,r=center
   while(l>0&&water(l))l--
   while(r<w-1&&water(r))r++
   const width=((r-l)*m/1000).toFixed(2)
   results.push(width);pair(p,east+' km · width '+width+' km')
   await new Promise(requestAnimationFrame)
  }
  output41.textContent='L09 widths '+results.join(' · ');return
 }
 if(query.has('buffet')){
  // Freeze the simulation, vary only the vibration clock. Unchanged
  // background pixels catch unintended movement beyond the pose math.
  while(s.h>18000)step(s,DT,{})
  const results=[]
  for(const inside of [false,true]){
   firstPerson=inside
   const display=()=>config(motionFx.camera(s,mountView(s,inside,w/h)))
   for(let i=0;i<90;i++)motionFx.update(s,1/60)
   const ref=capture(display())
   let moving=0,outer=0
   for(let i=0;i<5;i++){
    for(let k=0;k<5;k++)motionFx.update(s,1/60)
    const next=capture(display())
    for(let j=0;j<ref.length;j+=4){
     if(ref[j]===next[j]&&ref[j+1]===next[j+1]&&ref[j+2]===next[j+2])continue
     const x=(j/4)%w,y=Math.floor(j/4/w)
     if(inside||x<.25*w||x>.75*w||y<.28*h||y>.96*h)outer++
     moving++
    }
   }
   results.push((inside?'Cockpit':'Chase')+' changed '+moving+' outside hull '+outer)
   if(outer||(!inside&&!moving))throw Error(results.join(' / '))
  }
  output41.textContent='Stable entry view · '+results.join(' / ')
  return
 }
 if(query.has('flight')){
  for(const km of [120,80,69,54,38,22]){
   while(s.h>km*1000)step(s,DT,{})
   pair(config(mountView(s,firstPerson,w/h)),km+' km · '+s.v.toFixed()+' m/s · gas '+s.gas.toFixed(3)+' · '+s.edge.toFixed()+' K')
   await new Promise(requestAnimationFrame)
  }
  output41.textContent='Passed guided flight '+gl.getError();return
 }
 if(query.has('water')){
  s=home();s.auto=false;firstPerson=true
  setGeo(s,HOME_LAT,HOME_LON+7200/(R*Math.cos(HOME_LAT)),0,0)
  s.walk=true;s.tilt=.24;s.feet=alpine.height({...s,walk:false})
  let depths=[]
  for(const [seconds,forward,lift,pitch] of [[0,0,0,.32],[1.8,1,0,.205],[5,1,-1,.1],[5,1,-1,.22],[2,1,1,-.55],[2,1,1,.13]]){
   for(let j=0;j<seconds*120;j++){s.time+=1/120;run(s,1/120,{forward,lift})}
   s.tilt=pitch
   depths.push((s.dive||0).toFixed(2))
   pair(config(view(s)),'north '+alpine.local(s)[1].toFixed(1)+' eye depth '+depths.at(-1)+' m')
   await new Promise(requestAnimationFrame)
  }
  output41.textContent='Dive '+depths.join(' · ');return
 }
 if(query.has('foot')){
  s=home();s.auto=false
  for(const [x,y,third,pitch,gear] of [[0,0,false,1.39,0],[0,0,true,.33,0],[0,0,false,.17,6],[-98304,-5,false,.26,1],[-98304,0,true,.18,1],[-131072,-8,false,.13,6]]){
   setGeo(s,HOME_LAT+y/R,HOME_LON+x/(R*Math.cos(HOME_LAT)),0,0)
   s.walk=true;s.tilt=pitch;s.third=third;s.time+=1;s.feet=alpine.height({...s,walk:false})
   trail.select(gear)
   const p=view(s)
   pair(p,'x '+x+' eye '+p.h.toFixed(2)+' ground '+s.feet.toFixed(2)+' '+third)
   await new Promise(requestAnimationFrame)
  }
  output41.textContent='Foot complete';return
 }
 if(query.has('cloud')){
  const report=[]
  for(const km of [57,72]){
   setGeo(s,HOME_LAT,HOME_LON,0,km*1000)
   const p=view({...s,cameraPitch:.92})
   p.weather=[-1,0,0,0]
   const clear=pair(p,'clear '+km)
   p.weather=[.25,0,0,0]
   for(const flag of [true,false]){
    trials.classic=flag
    const pix=pair(p,flag?'previous':'new');report.push(delta(clear,pix).toFixed(2))
    await new Promise(requestAnimationFrame)
   }
  }
  output41.textContent='Cloud difference to clear '+report.join(', ');return
 }
 if(query.has('riverViews')){
  const root=$('frames41')
  root.style.cssText='display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;padding:10px 18px'
  $('capture41').style.cssText='background:#0b1b27;color:#e0fbff;font:600 15px Inter,sans-serif'
  output41.style.cssText='padding:18px 18px 4px;letter-spacing:2px;text-transform:uppercase'
  const stop=earthChart.stops.find(x=>x[0]===(query.get('stop')||'Colorado'))
  const lat=HOME_LAT+stop[2]/R,lon=HOME_LON+stop[1]/(R*Math.cos(HOME_LAT))
  const centre=alpine.height({lat,lon,body:0,walk:false})
  for(const height of (query.get('h')||'23300,20500,18000,3700,424,169').split(',').map(Number)){
   const d=height*(+(query.get('angle')||.48))
   setGeo(s,lat-d/R,lon,0,height-6)
   const rise=height+alpine.height({...s,walk:false})-centre
   const p=config(view({...s,cameraPitch:Math.atan2(rise,d)}))
   p.fov=.915
   for(let k=0;k<40;k++)alpine.survey(p)
   const tile=document.createElement('div')
   const frame=document.createElement('canvas');frame.width=w;frame.height=h
   snapshot(p)
   frame.getContext('2d').drawImage(off,0,0)
   const label=document.createElement('div')
   label.style.cssText='padding:10px 2px'
   label.textContent=height>=1000?height/1000+' km':height+' m'
   tile.append(frame,label);root.append(tile)
   await new Promise(requestAnimationFrame)
  }
  output41.textContent='No Man’s Craft   /   '+stop[0]+'   ·   fixed target   /   descent'
  return
 }
 if(query.has('width')){
  const heights=[27000,24400,23300,22500,21500,20500,19500,18500,18000,17000,15500,13000,9000,6000,3700]
  const lat0=HOME_LAT+36700/R,lon0=HOME_LON-257985/(R*Math.cos(HOME_LAT))
  const result=[]
  for(const slope of (query.get('angles')||'0,.21,.48,1.55').split(',').map(Number)){
   let widths=[],maxReturn=0
   for(const height of [...heights,...heights.slice().reverse()]){
    const distance=height*slope
    setGeo(s,lat0-distance/R,lon0,0,height-6)
    const p=config(view({...s,cameraPitch:Math.atan2(height,distance)}))
    p.fov=h*1.17/(+query.get('rows')||1280)
    const pixels=capture(p)
    let metres=0
    for(let y=h/2-2;y<h/2+2;y++)for(let x=w/2-60;x<w/2+60;x++){
     const k=4*(y*w+x)
     metres+=pixels[k]*(pixels[k+1]+pixels[k+2]/255)/(255*4)
    }
    widths.push(Math.round(metres))
    output41.textContent='Sweep '+slope+' '+widths.length+' '+result.join(' / ')
    if(widths.length%4===0)await new Promise(requestAnimationFrame)
   }
   const descent=widths.splice(0,heights.length)
   widths.reverse().forEach((v,i)=>maxReturn=Math.max(maxReturn,Math.abs(v-descent[i])))
   result.push(slope+' ['+descent.join(',')+'] max return '+maxReturn)
  }
  output41.textContent='Widths '+result.join(' / ');return
 }
 if(query.has('bend')){
  const colorado=query.has("colorado")
  const heights=[...(colorado?[3630000,1250000,360000,131200,63500,24400,23300,21000,18000]:[]),12000,8000,4713,3601,3200,2700,2300,1447,780,424,169,40,6]
  const report=[],frames=[],revisit=[]
  const lat0=HOME_LAT+(colorado?35300:137)/R,lon0=HOME_LON+(colorado?-257994:-3533)/(R*Math.cos(HOME_LAT))
  const focus={body:0,lat:lat0,lon:lon0,walk:false}
  const centre=alpine.height(focus)
  for(const [i,height] of [...heights,...heights.slice().reverse()].entries()){
   const distance=height>140000?0:height*.48
   setGeo(s,lat0-distance/R,lon0,0,height-6)
   const rise=height+alpine.height({...s,walk:false})-centre
   const p=config(view({...s,cameraPitch:Math.atan2(rise,distance)}))
   p.fov=.915
   for(let k=0;k<(i?18:40);k++)alpine.survey(p)
   const pixels=capture(p)
   if(i<heights.length)frames.push(pixels)
   else revisit.push(delta(frames.pop(),pixels))
   let best=-255,count=0
   for(let x=w/2-3;x<=w/2+3;x++)for(let j=Math.floor(h/2)-3;j<=Math.floor(h/2)+3;j++){
    const k=4*(x+j*w),contrast=Math.min(pixels[k+1],pixels[k+2])-pixels[k]
    best=Math.max(best,contrast)
    if(contrast>25)count++
   }
   report.push(best)
   if(i<heights.length){
    const frame=document.createElement('canvas');frame.width=w;frame.height=h
    frame.getContext('2d').drawImage(off,0,0)
    let tile=document.createElement('label')
    tile.innerHTML='<span>'+height+' m · '+Math.round(100*alpine.weight(p))+'% · '+best+' / '+count+'</span>'
    tile.append(frame);$('frames41').append(tile)
   }
   output41.textContent='Bend '+i+' · '+report.join(', ')
   await new Promise(requestAnimationFrame)
  }
  output41.textContent+=' · peak return '+Math.max(...revisit).toFixed(2)+' · river complete'
  return
 }
 if(query.has('path')){
  const rows=[]
  const z=[9100,6500,4713,3601,3500,3200,2900,2700,2440,2210,1800,1447,1279,800]
  for(const [site,lat,lon] of [['isle',44.39502,14.794434],['snow',33.31+1550/R/RAD,-111.7462],['river',33.31,-111.7462-3600/(R*Math.cos(HOME_LAT)*RAD)],['coast',44.5,12.297]]){
   const frames=[],diffs=[],times=[]
   let max=0
   for(const [i,h0] of [...z,...z.slice().reverse()].entries()){
    setGeo(s,lat*RAD,lon*RAD,.15,h0-6)
    const p=config(view({...s,cameraPitch:1.17}))
    if(!i)for(let k=0;k<40;k++)alpine.survey(p)
    let t=performance.now()
    let one=capture(p)
    times.push(performance.now()-t)
    if(i<z.length)frames.push(one)
    else diffs.push(delta(one,frames.pop()))
    if([3601,3200,2700,2210,1447,1279].includes(h0)){
     p.h+=.25
     const two=capture(p)
     max=Math.max(delta(one,two),max)
    }
    output41.textContent=site+' '+i+' / 28 · '+rows.join(' · ')
    await new Promise(requestAnimationFrame)
   }
   rows.push(site+' return '+Math.max(...diffs).toFixed(3)+' edge '+max.toFixed(3)+' ms '+times.sort((a,b)=>a-b)[14].toFixed(1))
  }
  output41.textContent='Verified paths '+rows.join(' · ')
  return
 }
 if(query.has('measure')){
  const results=[]
  setGeo(s,44.5*RAD,12.297*RAD,.15,1000)
  const p=config(view({...s,cameraPitch:.65}))
  for(const h0 of [40000,9800,9000,7400,6500,5700,4250,3600,3500,2900,2700,2300,1800,1280,740]){
   p.h=h0
   if(h0<20000)for(let i=0;i<42;i++)alpine.survey(p)
   const e=Math.min(1,h0*.00005)
   let one,two,w0
   do{p.h=h0-e;one=capture(p);w0=gpu.width;p.h=h0+e;two=capture(p)}while(w0!==gpu.width)
   results.push(h0+'m '+delta(one,two).toFixed(3))
   output41.textContent=results.join(' / ')
   await new Promise(requestAnimationFrame)
  }
  output41.textContent+=' · WebGL verified'
  return
 }
 const heights=(query.get('z')||'9,7,6,4.2,3.5,3.1,2.7,2.3,1.9,1.4,1,.5').split(',').map(Number)
 for(const [lat,lon,pitch] of query.has('matrix')?[[44.39502,14.794434,Math.PI/2],[33.31+1550/R/RAD,-111.7462,Math.PI/2],[33.31,-111.7462-3600/(R*Math.cos(HOME_LAT)*RAD),Math.PI/2]]:[[+query.get('lat')||44.5,+query.get('lon')||12.297,+query.get('pitch')]]) for(let km of heights){
  if(local)setGeo(s,lat*RAD,lon*RAD,+query.get('yaw')||.15,km*1000-6)
  else {while(s.h>km*1000+2900)fly(s,1/60,{});while(s.h>km*1000)step(s,DT,{})}
  let p=config(pitch?view({...s,cameraPitch:+query.get('pitch')||pitch}):mountView(s,firstPerson,w/h))
  if(p.h<22000)for(let j=0;j<44;j++)alpine.survey(p)
  snapshot(p)
  const frame=document.createElement('canvas');frame.width=w;frame.height=h
  frame.getContext('2d').drawImage(off,0,0)
  let tile=document.createElement('label')
  tile.innerHTML='<span>'+[...pen.getImageData(w/2-2,h/2-2,4,4).data.slice(0,3)]+' '+km+' km · '+(p.pitch/RAD).toFixed(1)+'° · '+(alpine.weight(p)*100).toFixed(0)+'%</span>'
  tile.append(frame);$('frames41').append(tile)
  output41.textContent='WebGL through '+km+' km'
  await new Promise(requestAnimationFrame)
 }
}catch(err){output41.textContent=err.stack}}
</script></body></html>