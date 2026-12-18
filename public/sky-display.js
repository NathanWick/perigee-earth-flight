// The lines and stars are in the same EQJ frame as the ephemeris.
// Split constellation segments before projection to clip along Earth's limb.
const starChart=(()=>{
 function axis([ra,dec]){
  const c=Math.cos(dec*RAD)
  return toBasis(originFrame,[c*Math.cos(ra*RAD),c*Math.sin(ra*RAD),Math.sin(dec*RAD)])
 }
 const stars=skyMap[0].map(a=>[...axis(a),a[2],a[3]]).sort((a,b)=>a[3]-b[3])
 const groups=skyMap[1].map(([name,chains])=>{
  const paths=chains.map(c=>c.map(axis))
  return [name,paths,unit(paths.flat().reduce((a,b)=>add(a,b),[0,0,0]))]
 })
 function draw(p,edge){
  if(p.body||!p.solar?.targets)return
  const [r,u,f]=p.sky,lift=fromBasis(p.sky,p.basis.map(v=>v[2])),scale=H/p.fov
  const labels=[]
  const projector=v=>{
   let z=dot(f,v)
   if(z<.12||dot(v,lift)<-edge+.002)return null
   return [W/2+scale*dot(r,v)/z,H/2-scale*dot(u,v)/z]
  }
  ctx.save()
  const opacity=ctx.globalAlpha
  if(!hidden&&skyTime.figures){
   ctx.lineWidth=dpr;ctx.strokeStyle='#87c9ff68';ctx.beginPath()
   for(const [name,paths,center] of groups){
    const mid=projector(center)
    for(const path of paths){
     let last=null
     for(const v of path){
      const a=projector(v)
      if(last&&a){
       const near=(a[0]+last[0])*.5,up=(a[1]+last[1])*.5
       // A long arc can have both ends visible but cross the planet.
       if(fromBasis(p.basis,unit([(near-W*.5)/scale,(H*.5-up)/scale,1]))[2]>-edge+.002){
        ctx.moveTo(...last);ctx.lineTo(...a)
       }
      }
      last=a
     }
    }
    if(mid&&mid[0]>60*dpr&&mid[0]<W-60*dpr&&mid[1]>110*dpr&&mid[1]<H-120*dpr&&
       !labels.some(l=>Math.abs(l[0]-mid[0])<122*dpr&&Math.abs(l[1]-mid[1])<35*dpr))labels.push([...mid,name])
   }
   ctx.stroke()
  }
  for(const v of stars){
   const z=dot(f,v)
   if(z<.12||dot(v,lift)<-edge+.002)continue
   const x=W*.5+scale*dot(r,v)/z,y=H*.5-scale*dot(u,v)/z
   if(x<0||x>W||y<0||y>H)continue
   const a=v[3],size=dpr*Math.max(.85,2.94-a*.41)
   ctx.fillStyle=v[4]>.92?'#ffdfa9':v[4]<.1?'#c2ddff':'#fffef5'
   if(a<2){
    ctx.globalAlpha=.13*opacity;ctx.beginPath();ctx.arc(x,y,size*1.95,0,TAU);ctx.fill()
   }
   ctx.globalAlpha=opacity*Math.min(1,1.38-a*.174)
   ctx.fillRect(x-size/2,y-size/2,size,size)
  }
  ctx.globalAlpha=opacity;ctx.font=13*dpr+'px Mono,monospace';ctx.textAlign='center';ctx.fillStyle='#c0e3ff';ctx.shadowBlur=dpr*3;ctx.shadowColor='#020711'
  for(const [x,y,name] of labels)ctx.fillText(name,x,y-11*dpr)
  ctx.restore()
 }
 // Resolve a click to the same catalog direction even if the mouse
 // is a few pixels off. Keep existing procedural destination addresses.
 function pick(direction,radius){
  let best=Math.cos(Math.min(.02,radius)),hit=null
  for(const star of stars){
   const similarity=dot(direction,star)
   if(similarity>best){best=similarity;hit=star}
  }
  return hit||direction
 }
 return {draw,pick,stars:stars.length,groups:groups.length}
})()
;(()=>{
 const dialog=$('skyPanel'),field=$('utcInput'),rate=$('clockSpeed')
 function open(){
  if(paused||!started)return
  openPanel('');menu(true);$('menu').close()
  field.value=new Date(skyTime.utc).toISOString().slice(0,16)
  rate.value=String(skyTime.speed);$('drawFigures').checked=skyTime.figures
  $('skyObserver').textContent=(s.lat/RAD).toFixed(3)+'°, '+(s.lon/RAD).toFixed(3)+'°  ·  '+(s.h/1000).toFixed(1)+' km above '+titleOf(s.body)
  $('skyStatus').textContent=room?'The date and clock speed apply to everyone in your crew. Constellation lines are personal.':!skyTime.available?'Astronomy unavailable. Approximate sky only.':s.body===0?'Earth orbit uses the camera position and UTC. The clock setting applies to your view.':'The real star chart is available in Earth orbit. Other worlds use simulated skies.'
  if(skyRules.dayLock)$('skyStatus').textContent='Always day is on. UTC still advances. Turn it off in the menu to restore the real sun and sunsets.'
  $('sunsetHere').hidden=skyRules.dayLock||!!s.body||!!s.trip||!skyTime.available
  dialog.showModal()
 }
 const close=()=>{dialog.close();menu(false)}
 const save=(ms,speed,follow)=>{
  skyTime.set(ms,speed,follow);skyTime.figures=$('drawFigures').checked
  close();notify('Sky · '+new Date(ms).toISOString().slice(0,16).replace('T',' ')+' UTC · '+(speed?speed+'×':'Held'))
 }
 $('skyButton').onclick=open;$('cancelSky').onclick=close
 $('sunsetHere').onclick=()=>{
  const start=Date.parse(field.value+'Z')
  if(!Number.isFinite(start))return
  const at=sunset.next(s,start)
  if(!at){$('skyStatus').textContent='No sunset here in the next 24 hours. Try a lower latitude or altitude.';return}
  field.value=new Date(at).toISOString().slice(0,16);rate.value='1'
  $('skyStatus').textContent='Apply to set the next local sunset at 1×'+(room?' for the whole crew.':'.')+' Fly above 120 m and press F4 to follow it.'
 }
 $('realTime').onclick=()=>save(Date.now(),1,true)
 $('skySettings').onsubmit=e=>{
  e.preventDefault()
  const ms=Date.parse(field.value+'Z')
  if(Number.isFinite(ms)&&field.checkValidity())save(ms,Number(rate.value),false)
 }
 dialog.oncancel=e=>{e.preventDefault();close()}
 dialog.addEventListener('keydown',e=>e.stopPropagation())
 $('zoomIn').onclick=()=>lensZoom(-1);$('zoomOut').onclick=()=>lensZoom(1)
 handlers.F7=open
 handlers.F9=()=>{
  skyTime.set(skyTime.utc,skyTime.speed===600?1:600)
  notify('Sky clock · '+skyTime.speed+'× · F7 for date and time')
 }
})()
