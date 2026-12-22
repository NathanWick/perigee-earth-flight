'use strict'
// The inspection camera never becomes a player, ship, save or network pose.
window.earthStudio=(()=>{
 const panel=document.createElement('dialog'),sites=earthChart.stops.filter(a=>a.length===3)
 for(const [name,lat,lon] of [['Sonoran foothills',33.68,-112.55],['Sahara',23.4,12.6],['Amazon',-3.3,-62.5],['Greenland ice',74,-43],['High Plains',36.1371,-102.3404],['Prairie ridge · L16',34.93717,-96.41830],['Prairie ridge · L14',34.92893,-96.41805],
   ['New England · L01',44.45504,-72.11389],['New England · L07',44.21633,-71.52497],['New England · L11',44.22699,-71.52584]]){
  sites.push([name,(lon*Math.PI/180-HOME_LON)*R*Math.cos(HOME_LAT),(lat*Math.PI/180-HOME_LAT)*R])
 }
 panel.id='earthStudio';panel.setAttribute('aria-label','Earth Studio')
 const layers=costScope.bands.map(([z,label],i)=>'<option value="'+i+'">L'+String(i).padStart(2,'0')+' · '+label+'</option>').join('')
 const places=sites.map(([name],i)=>'<option value="'+i+'">'+name+'</option>').join('')
 const sliders=[
  ['relief','Terrain relief',40,180,100,5,'%'],['channel','River width',35,180,100,5,'%'],
  ['valley','Floodplain span',40,100,100,5,'%'],['snow','Snow line',-2500,2500,0,50,' m'],
  ['blend','Surface handoff',80,125,100,1,'%'],['pitch','Downward tilt',0,90,90,1,'°'],
  ['heading','Heading',0,359,0,1,'°']]
 panel.innerHTML=`
 <div id="studioView" aria-label="Drag to pan and scroll to zoom"></div>
 <aside><div class="studioHeader"><span>NO MAN’S CRAFT &nbsp; / &nbsp; DEV LAB</span><button id="foldStudio" aria-expanded="true" aria-label="Collapse controls">−</button><button id="quitStudio">Exit</button></div>
 <h2>Earth Studio</h2><button id="studioVisit">Fly to this location</button>
 <div class="studyPair"><select id="siteStudio" aria-label="View location"><option value="">Current position</option>${places}<option value="pan" hidden>Custom position</option></select><strong id="eyeStudio"></strong></div>
 <input id="scaleStudio" type="range" aria-label="Altitude" min="0" max="10000" step="1">
 <div class="studyPair"><button id="lowStudio">Ground</button><button id="midStudio">3 km</button><button id="highStudio">Orbit</button></div>
 <div id="moreStudio"><div class="studyPair"><button id="downStudio" aria-label="Lower layer">−</button><select aria-label="Descent layer" id="bandStudio">${layers}</select><button id="upStudio" aria-label="Higher layer">+</button></div>
 <div id="studioMix"><b></b></div><div id="studioReading"></div>
 <div id="adjustStudio">${sliders.map(([name,label,min,max,value,step,unit])=>`<label>${label}<output></output><input type="range" id="es${name}" min="${min}" max="${max}" step="${step}" value="${value}"></label>`).join('')}</div>
 <div class="studyPair"><label><input id="esair" type="checkbox" checked>Haze</label><label><input id="escloud" type="checkbox">Clouds</label><label><input id="essun" type="checkbox" checked>Daylight</label></div>
 <div class="studyPair"><button id="baseStudio" aria-pressed="false">Compare defaults</button><button id="resetStudio">Reset</button></div>
 <button id="scanStudio">Review all 19 levels</button>
 <p>Drag to pan · Scroll to zoom · Esc to return<br>Local preview only. River paths stay fixed.</p></div></aside>
 <div id="studioPin" aria-hidden="true"></div>
 <div id="studioReview" hidden><div class="reviewBar"><strong id="reviewSite"></strong><button id="saveSheet">Save PNG</button><button id="closeReview">Back to Studio</button></div>
 <canvas id="reviewSheet" width="1" height="1" aria-label="Altitude comparison. Select a view to inspect that layer."></canvas></div>`
 document.body.append(panel)
 const floor=1.72,ceiling=16000000,span=Math.log(ceiling/floor),radians=Math.PI/180
 let active=false,pose,lat,lon,height,until,latest=0,dirty=true,pan,compare=false,previousScene
 const val=k=>Number($('es'+k).value)
 function refresh(newChange=true){
  dirty=true
  if(newChange)until=performance.now()+3200
 }
 function locate(){
  const v=$('siteStudio').value
  if(v==='pan')return
  if(v===''&&!s.body){lat=s.lat;lon=s.lon}
  else{
   const [,x,y]=sites[Number(v)]
   lat=HOME_LAT+y/R;lon=HOME_LON+x/(R*Math.cos(HOME_LAT))
   const place=sites[Number(v)][0]
   if(place.startsWith('New England')){
    for(const [k,n] of [['pitch',90],['heading',0]]){
     const el=$('es'+k);el.value=n;el.previousElementSibling.value=n+'°'
    }
    $('esair').checked=$('escloud').checked=false;$('essun').checked=true
    zoom(({L01:503000,L07:51980,L11:8200})[place.slice(-3)])
   }
   if(place.startsWith('Prairie ridge')){
    for(const [k,n] of [['pitch',48],['heading',0]]){
     const el=$('es'+k);el.value=n;el.previousElementSibling.value=n+'°'
    }
    zoom(sites[Number(v)][0].endsWith('L16')?1120:3170)
   }
  }
  refresh()
 }
 function zoom(h){
  height=Math.min(ceiling,Math.max(floor,h))
  $('scaleStudio').value=Math.log(height/floor)*10000/span
  $('eyeStudio').textContent=height<1000?(height<10?height.toFixed(2):Math.round(height))+' m':(height/1000).toFixed(height<100000?2:0)+' km'
  $('bandStudio').value=costScope.bands.findIndex(([z])=>height>=z)
  refresh()
 }
 function layer(i){
  if(i<=0)return zoom(2500000)
  if(i>=costScope.bands.length-1)return zoom(floor)
  zoom(Math.sqrt(costScope.bands[i][0]*costScope.bands[i-1][0]))
 }
 function toggle(b){
  compare=b
  $('baseStudio').setAttribute('aria-pressed',b)
  $('baseStudio').textContent=b?'Show my settings':'Compare defaults'
  refresh()
 }
 function update(reset){
  for(const [k,,, ,v,,u] of sliders){
   const el=$('es'+k)
   if(reset)el.value=v
   el.previousElementSibling.value=(k==='snow'&&val(k)>0?'+':'')+val(k)+u
  }
  if(reset){$('esair').checked=true;$('escloud').checked=false;$('essun').checked=true}
  toggle(false)
 }
 function open(){
  if(active||!alpine.hydro()?.tuneEarth)return
  menu(true);$('menu').close();active=true
  previousScene=frame
  document.body.classList.add('inspectingEarth')
  panel.showModal()
  if(!height){
   $('siteStudio').value=String(sites.findIndex(([name])=>name==='Salt River'))
   zoom(3000);update(true)
  }
  if($('siteStudio').value!=='pan')locate()
  prepareFlight();refresh()
 }
 function close(){
  if(!active)return
  if(scan)finishScan()
  active=false;pan=null;pose=null
  alpine.hydro().tuneEarth(0,0,0,0)
  if(gpuRender)frame=previousScene
  previousScene=null
  panel.close();document.body.classList.remove('inspectingEarth')
  menu(false)
 }
 let scan=null
 const sheet=$('reviewSheet'),review=$('studioReview')
 function finishScan(index=-1){
  if(!scan)return
  const restore=scan.height
  scan=null;review.hidden=true
  panel.querySelector('aside').inert=viewport.inert=false
  sheet.width=sheet.height=1
  if(index>=0&&index<costScope.bands.length)layer(index)
  else zoom(restore)
 }
 $('closeReview').onclick=()=>finishScan()
 $('saveSheet').onclick=()=>{
  if(!scan?.done)return
  sheet.toBlob(file=>{
   if(!file)return
   const a=document.createElement('a')
   a.href=URL.createObjectURL(file);a.download='No-Mans-Craft-altitudes.png';a.click()
   setTimeout(()=>URL.revokeObjectURL(a.href),5000)
  })
 }
 sheet.onclick=e=>{
  if(!scan?.done)return
  const cell=Math.floor(e.offsetX/sheet.clientWidth*5)+5*Math.floor(e.offsetY/sheet.clientHeight*4)
  if(cell<19)finishScan(cell)
 }
 $('scanStudio').onclick=()=>{
  if(scan)return
  scan={i:costScope.bands.length-1,height,done:false,start:performance.now()}
  const site=$('siteStudio').selectedOptions[0].textContent
  sheet.width=2400;sheet.height=1216
  const g=sheet.getContext('2d')
  g.fillStyle='#091925';g.fillRect(0,0,sheet.width,sheet.height)
  g.fillStyle='#83ecda';g.font='bold 27px sans-serif'
  g.fillText('NO MAN’S CRAFT   /   '+site,1944,992,430)
  g.font='22px monospace';g.fillStyle='#e3eef6'
  g.fillText((lat/radians).toFixed(4)+'°  '+(lon/radians).toFixed(4)+'°',1944,1042)
  g.fillText('Tilt '+val('pitch')+'°   Heading '+val('heading')+'°',1944,1080)
  g.fillText(($('escloud').checked?'Clouds on':'Clear')+'   '+($('esair').checked?'Haze on':'Haze off'),1944,1118)
  g.fillText('Relief '+(compare?100:val('relief'))+'%   Snow '+(compare?0:val('snow'))+' m',1944,1156)
  $('saveSheet').disabled=true;review.hidden=false;pan=null
  panel.querySelector('aside').inert=viewport.inert=true
  $('reviewSite').textContent='Preparing the globe…'
  $('closeReview').focus();layer(scan.i)
 }
 function record(p,a,t){
  if(!scan||scan.done)return
  if(!gpuRender&&a<1&&(!frame?.tune||Math.abs(frame.h-p.h)>.01)){
   if(t-scan.start>12000){$('reviewSite').textContent='Globe unavailable · Return and retry';scan.done=true;return}
   refresh();return
  }
  const i=scan.i,g=sheet.getContext('2d'),left=i%5*480,top=Math.floor(i/5)*304
  function copy(view,weight){
   const r=Math.min(view.width/474,view.height/262),w=474*r,h=262*r
   g.globalAlpha=weight;g.drawImage(view,(view.width-w)/2,(view.height-h)/2,w,h,left+3,top,474,262);g.globalAlpha=1
  }
  if(mobileDisplay)copy(canvas,1)
  else{
   if(a<1)copy(gpuRender?flightGL.canvas:canvas,1)
   if(a>0)copy($('alpine'),a)
  }
  g.font='bold 21px monospace';g.fillStyle='#86ebd7'
  g.fillText('L'+String(i).padStart(2,'0'),left+8,top+290)
  g.fillStyle='#eff7ff';g.font='20px sans-serif'
  g.fillText(costScope.bands[i][1],left+64,top+290,264)
  g.font='20px monospace';g.textAlign='right'
  g.fillText($('eyeStudio').textContent,left+466,top+290);g.textAlign='left'
  if(--scan.i<0){
   scan.done=true;$('reviewSite').textContent='All levels · Select a frame to inspect'
   $('saveSheet').disabled=false;return
  }
  $('reviewSite').textContent='Capturing '+(costScope.bands.length-scan.i)+' of '+costScope.bands.length
  scan.start=t;layer(scan.i)
 }
 // Shared inspection lens. Read-only map views never apply the lab sliders
 // to physics or dispatch movement, vehicle or multiplayer events.
 function surveyCamera(lat,lon,height,heading=0,pitch=Math.PI/2,day=true){
  const q={...s,walk:false,feet:undefined,ship:null,rover:null,riding:null,body:globalThis.groundId||0,trip:null,swim:false,dive:0,landed:false,bank:0,v:0,pitch:0,thrust:0,lens:1,cameraPitch:pitch,cameraRoll:0}
  setGeo(q,lat,lon,heading,height-6)
  const p=view(q)
  p.surveyWeather=p.weather
  p.noClouds=true;p.aerial=false;p.weather=[-1,0,0,0];p.cloudTime=p.time
  if(day){p.sun=unit([-.58,.43,.69]);p.light=toBasis(p.basis,p.sun)}
  return p
 }
 function mapSample(mesh,x,y){
  return mesh.studioPixel?.(x,y)??mesh.mapTerrain(x,y)
 }
 function render(t){
  if(scan?.done||document.hidden||(!dirty&&t>until)||t-latest<30)return
  latest=t;dirty=false
  const m=alpine.hydro()
  const p=pose=surveyCamera(lat,lon,height,val('heading')*radians,val('pitch')*radians,false)
  p.tune=compare?[0,0,0,0]:[val('relief')/100-1,val('channel')/100-1,val('snow'),val('valley')/100-1]
  m.tuneEarth(...p.tune)
  p.blendScale=compare?1:val('blend')/100
  if($('essun').checked){p.sun=unit([-.58,.43,.69]);p.light=toBasis(p.basis,p.sun)}
  p.noClouds=!$('escloud').checked;p.weather=[p.noClouds?-1:.45,0,0,0];p.cloudTime=p.time
  p.aerial=$('esair').checked
  const a=alpine.weight(p),pct=Math.round(100*a),[x,y]=alpine.local(p)
  $('studioMix').firstChild.style.width=pct+'%'
  const engine=a===1?'':gpuRender?'':ready?' · Software globe (limited)':' · Loading globe…'
  if(!ready&&!gpuRender&&a<1)refresh()
  $('studioReading').textContent='Globe '+(100-pct)+'%   /   Surface '+pct+'%'+engine+'\n'+(lat/radians).toFixed(5)+'°  '+(lon/radians).toFixed(5)+'°\nGround '+m.terrainLevel(x,y).toFixed(1)+' m   ·   Water '+m.waterDepth(x,y).toFixed(2)+' m'
  // Prepare the real nested survey before recording each frame. Keep
  // this work in short slices so Back and Esc remain responsive.
  if(scan&&a<1&&p.h<=22000&&gpuRender){
   const start=performance.now()
   while(!alpine.surveyReady(p)){
    alpine.survey(p)
    if(performance.now()-start>10){refresh();return}
   }
  }
  if(mobileDisplay)drawMobile(p,a)
  else{
   fitDisplay();ctx.clearRect(0,0,W,H);alpine.present(p,a)
   if(a<1){
    if(gpuRender)gpuRender(p,W,H,false)
    else{
     if(t<until)requestScene()
     if(scene&&frame?.tune)displaySoftware()
     else ctx.drawImage(provisional(p),0,0,W,H)
    }
   }
  }
  if(scan)record(p,a,t)
 }
 $('studioLaunch').onclick=open
 $('quitStudio').onclick=close
 panel.oncancel=e=>{e.preventDefault();close()}
 $('foldStudio').onclick=e=>{const folded=panel.classList.toggle('folded');e.target.textContent=folded?'+':'−';e.target.setAttribute('aria-expanded',!folded);e.target.setAttribute('aria-label',folded?'Expand controls':'Collapse controls')}
 $('siteStudio').onchange=locate
 $('bandStudio').onchange=e=>layer(+e.target.value)
 $('downStudio').onclick=()=>layer(+$('bandStudio').value+1)
 $('upStudio').onclick=()=>layer(+$('bandStudio').value-1)
 $('scaleStudio').oninput=e=>zoom(floor*Math.exp(e.target.value*span/10000))
 $('lowStudio').onclick=()=>zoom(floor)
 $('midStudio').onclick=()=>zoom(3000)
 $('highStudio').onclick=()=>zoom(ceiling)
 $('baseStudio').onclick=()=>toggle(!compare)
 $('resetStudio').onclick=()=>update(true)
 $('adjustStudio').oninput=e=>{if(['espitch','esheading'].includes(e.target.id)){e.target.previousElementSibling.value=e.target.value+'°';refresh()}else update(false)}
 for(const k of ['air','cloud','sun'])$('es'+k).onchange=()=>refresh()
 const viewport=$('studioView')
 viewport.onwheel=e=>{e.preventDefault();zoom(height*Math.exp(Math.max(-.55,Math.min(.55,e.deltaY*(e.deltaMode?.08:.0018)))))}
 viewport.onpointerdown=e=>{viewport.setPointerCapture(e.pointerId);pan=[e.clientX,e.clientY]}
 viewport.onpointermove=e=>{
  if(!pan)return
  const dx=pan[0]-e.clientX,dy=e.clientY-pan[1],a=val('heading')*radians,k=Math.min(1.2,height/R*1.17)/H*dpr
  lat=Math.max(-1.569,Math.min(1.569,lat+k*(dy*Math.cos(a)-dx*Math.sin(a))))
  lon+=k*(dx*Math.cos(a)+dy*Math.sin(a))/Math.max(.015,Math.cos(lat))
  lon=Math.atan2(Math.sin(lon),Math.cos(lon))
  pan=[e.clientX,e.clientY];$('siteStudio').value='pan';refresh()
 }
 viewport.onlostpointercapture=()=>{pan=null}
 for(const type of ['keydown','keyup'])window.addEventListener(type,e=>{
  if(!active)return
  e.stopImmediatePropagation()
  if(type==='keydown'&&e.key==='Escape'){e.preventDefault();if(scan)finishScan();else close()}
 },true)
 $('studioVisit').onclick=()=>{
  if(s.homing||s.trip)return notify('Finish the current flight first')
  close();earthChart.visit(lat,lon)
 }
 return {surveyCamera,mapSample,get active(){return active},get pose(){return pose},render,refresh}
})()
