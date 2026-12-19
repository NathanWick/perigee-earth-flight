'use strict'
// The inspection camera never becomes a player, ship, save or network pose.
window.earthStudio=(()=>{
 const panel=document.createElement('dialog'),sites=earthChart.stops.filter(a=>a.length===3)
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
 <aside><div class="studioHeader"><span>PERIGEE &nbsp; / &nbsp; DEV LAB</span><button id="foldStudio" aria-expanded="true" aria-label="Collapse controls">−</button><button id="quitStudio">Exit</button></div>
 <h2>Earth Studio</h2>
 <div class="studyPair"><select id="siteStudio" aria-label="View location"><option value="">Current position</option>${places}<option value="pan" hidden>Custom position</option></select><strong id="eyeStudio"></strong></div>
 <input id="scaleStudio" type="range" aria-label="Altitude" min="0" max="10000" step="1">
 <div class="studyPair"><button id="lowStudio">Ground</button><button id="midStudio">3 km</button><button id="highStudio">Orbit</button></div>
 <div id="moreStudio"><div class="studyPair"><button id="downStudio" aria-label="Lower layer">−</button><select aria-label="Descent layer" id="bandStudio">${layers}</select><button id="upStudio" aria-label="Higher layer">+</button></div>
 <div id="studioMix"><b></b></div><div id="studioReading"></div>
 <div id="adjustStudio">${sliders.map(([name,label,min,max,value,step,unit])=>`<label>${label}<output></output><input type="range" id="es${name}" min="${min}" max="${max}" step="${step}" value="${value}"></label>`).join('')}</div>
 <div class="studyPair"><label><input id="esair" type="checkbox" checked>Haze</label><label><input id="escloud" type="checkbox">Clouds</label><label><input id="essun" type="checkbox" checked>Daylight</label></div>
 <div class="studyPair"><button id="baseStudio" aria-pressed="false">Compare defaults</button><button id="resetStudio">Reset</button></div>
 <p>Drag to pan · Scroll to zoom · Esc to return<br>Local preview only. River paths stay fixed.</p></div></aside>
 <div id="studioPin" aria-hidden="true"></div>`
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
  active=false;pan=null;pose=null
  alpine.hydro().tuneEarth(0,0,0,0)
  if(gpuRender)frame=previousScene
  previousScene=null
  panel.close();document.body.classList.remove('inspectingEarth')
  menu(false)
 }
 function render(t){
  if(document.hidden||(!dirty&&t>until)||t-latest<30)return
  latest=t;dirty=false
  const m=alpine.hydro(),q={...s,walk:false,feet:undefined,ship:null,body:0,trip:null,swim:false,dive:0,landed:false,bank:0,v:0,pitch:0,thrust:0,lens:1,cameraPitch:val('pitch')*radians}
  setGeo(q,lat,lon,val('heading')*radians,height-6)
  const p=pose=view(q)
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
  if(mobileDisplay){drawMobile(p,a);return}
  fitDisplay();ctx.clearRect(0,0,W,H);alpine.present(p,a)
  if(a>=1)return
  if(gpuRender){gpuRender(p,W,H,false);return}
  if(t<until)requestScene()
  if(scene&&frame?.tune)displaySoftware()
  else ctx.drawImage(provisional(p),0,0,W,H)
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
  if(type==='keydown'&&e.key==='Escape'){e.preventDefault();close()}
 },true)
 return {get active(){return active},get pose(){return pose},render,refresh}
})()
