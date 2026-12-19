// The lens follows an explorer tracking a spill. A passing ship can
// still watch the release site from any altitude.
const waterLab=(()=>{
 const box=$('floodHud'),map=$('floodMap'),pen=map.getContext('2d')
 let mode=false,size=600,origin=null,last=null,row=0,next=0
 const amount=()=>size.toLocaleString('en-US')+' m³'
 function display(){
  $('rainSwitch').textContent=mode?'Disable water mode':'Enable water mode'
  $('rainChoice').textContent='Drop '+amount()
  $('rainHotkey').textContent=pad.using?'↑':'.'
  $('rainStart').textContent=mode?'Water god · On':'Water god'
  for(const b of document.querySelectorAll('[data-rain]'))b.setAttribute('aria-pressed',String(+b.dataset.rain===size))
  box.hidden=!mode||!!s.body||!!s.trip
 }
 function clear(){
  alpine.hydro()?.clearFlood()
  last=origin=null;row=next=0;map.hidden=true
  $('rainRead').textContent='Ready · Earth'
 }
 function toggle(v){
  mode=v
  if(!mode)clear()
  display()
 }
 function drop(){
  if(!started||s.body!==0||s.trip||paused||panel)return
  const m=alpine.hydro()
  if(!m?.pourWater)return notify('Earth is still loading')
  const [u,v]=alpine.local(s)
  let distance=s.walk?Math.min(14,Math.max(3,2/Math.tan(Math.max(.14,s.tilt||0)))):0
  let x=Math.round(u+Math.sin(s.yaw)*distance),y=Math.round(v+Math.cos(s.yaw)*distance)
  const below=s.walk&&Number.isFinite(s.feet)&&m.ceiling?.(u,v,s.feet)<9999
  if(below){
   let placed=false
   // Trace out from the eye. Stop at the first solid span, even when
   // a second open gallery lies immediately beyond the wall.
   const targets=[]
   for(let d=0;d<distance+.5;d+=.5){
    const range=Math.min(distance,d)
    const a=Math.floor(u+Math.sin(s.yaw)*range),b=Math.floor(v+Math.cos(s.yaw)*range)
    const eye=s.feet+1.72-Math.tan(Math.max(0,s.tilt||0))*range
    const bed=m.footing(a+.5,b+.5,eye+.35)
    if(bed>eye+.35||m.ceiling(a+.5,b+.5,bed)<Math.max(eye,bed+.45))break
    targets.push([a,b,bed,range])
    if(eye<=bed)break
   }
   for(const [a,b,bed,range] of targets.reverse()){
    if(m.pourBelow(a,b,bed+.08,size)){x=a;y=b;distance=range;placed=true;break}
   }
   if(!placed)return notify('Aim at an open cave floor')
  }else if(!m.pourWater(x,y,size))return notify(m.floodLimited()?'Water area full · Clear water to restart':'Wait a moment for the current release')
  if(!origin||Math.max(Math.abs(x-origin[0]),Math.abs(y-origin[1]))>62){
   origin=[x,y];row=0;map.hidden=true
  }
  last=[x,y];next=0
  notify(amount()+(s.walk?' · '+distance.toFixed(0)+' m ahead':' · Released below ship'))
 }
 function monitor(t){
  if(!mode)return
  box.hidden=!!(s.body||s.trip||panel)
  if(box.hidden||!origin||t<next)return
  const m=alpine.hydro(),[u,v]=alpine.local(s)
  if(!row&&s.walk&&Math.max(Math.abs(u-origin[0]),Math.abs(v-origin[1]))>52&&m.floodNear(u,v)){
   origin=[Math.round(u),Math.round(v)]
   m.floodFocus(...origin)
  }
  const ptr=m.floodMap(row,8)
  if(!ptr){clear();return}
  row+=8
  if(row<161)return
  row=0;next=t+65
  map.hidden=false
  pen.putImageData(new ImageData(new Uint8ClampedArray(m.memory.buffer,ptr,161*161*4),161,161),0,0)
  const x=80+last[0]-origin[0],y=80-last[1]+origin[1]
  pen.beginPath();pen.arc(x,y,4,0,Math.PI*2)
  pen.lineWidth=1.5;pen.strokeStyle='#fff';pen.stroke()
  pen.save();pen.translate(80+u-origin[0],80-v+origin[1]);pen.rotate(s.yaw)
  pen.beginPath();pen.moveTo(0,-6);pen.lineTo(-4,4);pen.lineTo(0,2);pen.lineTo(4,4);pen.closePath()
  pen.fillStyle='#ffdb8f';pen.strokeStyle='#182838';pen.stroke();pen.fill();pen.restore()
  $('rainRead').textContent=m.floodLimited()?'Area full · Clear water':'N ↑  ·  '+m.floodVolume().toLocaleString('en-US',{maximumFractionDigits:1})+' m³ total'
 }
 function settings(){
  if(!paused)menu(true)
  playMenu.page('waterPage')
 }
 handlers.Period=()=>{if(!paused&&!panel&&!s.trip&&!s.body)mode?drop():settings()}
 $('rainSwitch').onclick=()=>{toggle(!mode);menu(false)}
 $('rainGo').onclick=()=>{toggle(true);menu(false);drop()}
 $('rainFire').onclick=drop
 $('rainRead').onclick=settings
 $('rainReset').onclick=()=>{clear();menu(false);notify('Released water cleared')}
 for(const b of document.querySelectorAll('[data-rain]'))b.onclick=()=>{size=+b.dataset.rain;display()}
 for(const b of document.querySelectorAll('[data-shovel]'))b.onclick=()=>{
  menu(false)
  if(forge.enabled)forge.close()
  trail.select(6,b.dataset.shovel)
 }
 return {snapshot:()=>({mode,size,origin}),restore(v){
  mode=!!v?.mode;size=Number.isFinite(v?.size)&&v.size>0&&v.size<=1000000?v.size:600
  origin=Array.isArray(v?.origin)&&v.origin.length===2&&v.origin.every(Number.isFinite)?v.origin:null
  last=null;row=next=0;map.hidden=true;display()
 },monitor,drop,display,get active(){return mode&&!s.trip&&!s.body}}
})()
