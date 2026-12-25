// Only project the active subject every frame. The slower biological readings
// and the portrait update independently. Never capture focus or pause input.
globalThis.fieldCheck=(()=>{
 const panel=$('fieldCard'),icons={
  health:'M12 21C8 18 1 13 2 7a5 5 0 0 1 10-1 5 5 0 0 1 10 1c1 6-6 11-10 14',
  food:'M5 7c3-2 5 0 7 0s4-2 7 0c5 3 0 15-4 15l-3-1-3 1C5 22 0 10 5 7M12 5Q12 0 19 1Q18 6 12 5',
  water:'M12 1Q4 11 4 15a8 8 0 0 0 16 0Q20 11 12 1M8 14q0 4 4 4v2q-6 0-6-6',
  growth:'M11 22v-8Q1 14 1 4q10 0 11 7Q13 2 23 2q0 11-10 12v8',
  sun:'M12 0l2.2 4.6 4-2.7-.1 5 5-.4-3 4.3L24 13l-4.7 2 2.7 4-5-.6.2 4.6-5.2-2.6L7 23l.1-4.8-5 .6L5 15l-5-2 4.3-2.3-3-4.2 4.8.5-.2-5L10 5',
  wood:'M11 1L1 5v14l10 4V1m2 0v22l10-4V5z'
 }
 let item,refreshAt=0,bottom=0,rows=[],missed=0,goal
 const node=(tag,css)=>{const e=document.createElement(tag);e.className=css;return e}
 function close(){item=null;panel.hidden=true;return true}
 $('fieldClose').onclick=close
 function open(key,locate,read){
  if(item?.key===key)return close()
  item={key,actor:s,locate,read};refreshAt=0;missed=0
  $('fieldImage').replaceChildren()
  update()
  return true
 }
 function row(icon){
  const group=node('div','fieldRow')
  group.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[icon]+'"/></svg><span></span><strong></strong><div class="fieldTrack"><i></i></div><small></small>'
  return group
 }
 // What the animal is after, most urgent first. The one it is acting on
 // stands out, and a dotted line leads from the animal to its target.
 function missions(agenda){
  const box=$('fieldMissions'),list=agenda?.missions.slice(0,4)||[]
  box.hidden=!agenda
  goal=agenda?.target||null
  if(!agenda)return
  while(box.childElementCount<list.length+1){const e=node('div','mission');e.innerHTML='<span></span><i></i>';box.append(e)}
  while(box.childElementCount>list.length+1)box.lastChild.remove()
  const head=box.firstChild
  head.className='missionHead';head.firstChild.textContent=agenda.heading
  list.forEach((q,i)=>{
   const e=box.children[i+1]
   e.classList.toggle('now',q.now)
   e.firstChild.textContent=(i+1)+' '+q.text
   e.lastChild.style.setProperty('--w',Math.round(q.weight*100)+'%')
   e.title=q.strength
  })
 }
 function update(){
  const data=item.read(!$('fieldImage').childElementCount)
  if(!data)return close()
  const {kind,title,state,picture,meters,details,remove,agenda}=data
  if(picture)$('fieldImage').replaceChildren(picture)
  $('fieldKind').textContent=kind;$('fieldName').textContent=title;$('fieldState').textContent=state
  $('fieldRemove').hidden=!remove
  $('fieldRemove').onclick=remove||null
  if(remove)$('fieldRemove').textContent=pad.using?pad.legend('X + R3 · Unwrap'):'Shift + U · Unwrap'
  if(rows.length!==meters.length||meters.some(([icon],i)=>rows[i].dataset.gauge!==icon)){
   rows=meters.map(([icon])=>{const r=row(icon);r.dataset.gauge=icon;return r})
   $('fieldMeters').replaceChildren(...rows)
  }
  meters.forEach(([icon,name,value,note,severity],i)=>{
   const r=rows[i],valid=Number.isFinite(value),n=valid?Math.max(0,Math.min(100,Math.round(value*100))):0
   const level=severity??value
   const tone=!valid?'unknown':level==='neutral'?'blue':level<.22?'red':level<.48?'gold':'green'
   r.dataset.tone=tone
   r.children[1].textContent=name
   r.children[2].textContent=valid?n+'%':'—'
   r.children[3].firstChild.style.width=n+'%'
   r.lastChild.textContent=note||''
   r.lastChild.hidden=!note
  })
  missions(agenda)
  $('fieldFacts').textContent=details.filter(Boolean).join(' · ')
  $('fieldLore').textContent=data.lore||'';$('fieldLore').hidden=!data.lore
  $('fieldCloseKey').textContent=pad.using?'R3':'Shift + I'
  panel.hidden=false;refreshAt=s.time+.32
  const meter=$('pacing')
  const top=meter&&!meter.hidden&&meter.offsetHeight?meter.getBoundingClientRect().bottom:68
  panel.style.top=Math.round(Math.min(top+10,Math.max(56,innerHeight-panel.offsetHeight-78)))+'px'
  bottom=panel.getBoundingClientRect()
 }
 function draw(p){
  if(!item)return
  if(item.actor!==s||!s.walk||(s.body||0)!==(globalThis.groundId||0)||s.riding||s.rover||s.trip||globalThis.godMode?.active)return close()
  if(hidden||paused||panel.hidden&&s.time<refreshAt){panel.hidden=true;return}
  const q=item.locate()
  if(!q||!Number.isFinite(q.x+q.y+q.z)){
   if(!missed)missed=s.time
   if(s.time-missed>.8)close()
   return
  }
  missed=0
  if(s.time>=refreshAt||panel.hidden)update()
  if(!item||p.mirror||!p.basis)return
  const [x,y]=alpine.local(p),dx=q.x-x,dy=q.y-y
  if(Math.hypot(dx,dy)>165)return close()
  const pt=pointInView(p,dx,dy,q.z-alpine.height(p)-p.h)
  if(!pt||pt[0]<0||pt[0]>W||pt[1]<0||pt[1]>H)return
  if(goal)trailTo(p,pt,goal,x,y)
  const left=bottom.right<=innerWidth/2
  const [u,v]=pt,a=(left?bottom.right:bottom.left)*W/innerWidth,b=(bottom.top+35)*H/innerHeight
  ctx.save();ctx.lineWidth=1.35*dpr;ctx.strokeStyle='#b7fcefbc'
  ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(a+(left?18:-18)*dpr,b);ctx.lineTo(u,v);ctx.stroke()
  ctx.beginPath();ctx.arc(u,v,6*dpr,0,Math.PI*2);ctx.fillStyle='#123442c9';ctx.fill();ctx.stroke()
  ctx.beginPath();ctx.arc(u,v,2.5*dpr,0,Math.PI*2);ctx.fillStyle='#b0ffee';ctx.fill()
  ctx.restore()
 }
 // Ends at the target, or at the edge of the view towards it.
 function trailTo(p,from,g,x,y){
  const z=alpine.hydro()?.terrainLevel?.(g.x,g.y)
  if(!Number.isFinite(z))return
  const pt=pointInView(p,g.x-x,g.y-y,z+.3-alpine.height(p)-p.h)
  if(!pt)return
  let [u,v]=pt
  const du=u-from[0],dv=v-from[1],span=Math.hypot(du,dv)
  if(span<26*dpr)return
  let f=1
  if(u<0)f=Math.min(f,-from[0]/du);if(u>W)f=Math.min(f,(W-from[0])/du)
  if(v<0)f=Math.min(f,-from[1]/dv);if(v>H)f=Math.min(f,(H-from[1])/dv)
  u=from[0]+du*f;v=from[1]+dv*f
  ctx.save();ctx.strokeStyle=ctx.fillStyle=g.color;ctx.lineWidth=2.4*dpr
  ctx.setLineDash([7*dpr,6*dpr]);ctx.lineDashOffset=-s.time*16*dpr
  ctx.beginPath();ctx.moveTo(from[0],from[1]);ctx.lineTo(u,v);ctx.stroke();ctx.setLineDash([])
  const a=Math.atan2(dv,du),r=9*dpr
  ctx.beginPath();ctx.moveTo(u,v)
  ctx.lineTo(u-r*Math.cos(a-.45),v-r*Math.sin(a-.45));ctx.lineTo(u-r*Math.cos(a+.45),v-r*Math.sin(a+.45));ctx.fill()
  if(f===1){
   ctx.font='600 '+13*dpr+'px Space,system-ui';ctx.textAlign='center'
   ctx.lineWidth=3.5*dpr;ctx.strokeStyle='#08202ee0'
   ctx.strokeText(g.label,u,v-13*dpr);ctx.fillStyle='#f2ffff';ctx.fillText(g.label,u,v-13*dpr)
  }
  ctx.restore()
 }
 function unwrap(){
  if(!item||panel.hidden||$('fieldRemove').hidden)return false
  $('fieldRemove').click();refreshAt=0
  return true
 }
 return {open,draw,close,unwrap,get active(){return !!item}}
})()
