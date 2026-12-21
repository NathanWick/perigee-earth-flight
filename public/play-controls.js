// One optional, non-modal control beside the game. The clock and forecast
// remain owned by the same systems used by the wheel and the settings page.
globalThis.playControls=(()=>{
 const el=$('liveControls'),button=k=>el.querySelector('[data-live="'+k+'"]')
 const shortcuts={PageUp:'next',PageDown:'prev',End:'quick',Delete:'close'}
 let active='',last='',refresh=0
 function close(){
  // A hidden fast calendar can destroy an unattended crop in seconds.
  if(active==='clockPanel'&&!garden.clockBlocked&&!garden.activeRate('clockNormal'))garden.clock('clockNormal',true)
  active='';el.hidden=true
  $('clockPinLabel').textContent='Pin time'
  $('weatherPinLabel').textContent='Pin weather'
 }
 const allowed=k=>!garden.clockBlocked&&(k==='clockPanel'||k==='weatherPanel'&&!s.body)
 function toggle(k){
  const off=k===active
  close()
  if(off||!allowed(k))return
  active=k;el.dataset.mode=k;el.hidden=false
  const clock=k==='clockPanel'
  $(clock?'clockPinLabel':'weatherPinLabel').textContent=clock?'Unpin time':'Unpin weather'
  button('close').title=clock?'Unpin and resume 1×':'Unpin and keep this forecast'
  button('prev').ariaLabel=clock?'Slower calendar':'Previous weather'
  button('next').ariaLabel=clock?'Faster calendar':'Next weather'
  button('reset').textContent=clock?'↺  Normal':'↺  Dynamic'
  last='';update(true)
 }
 function current(){
  return active==='clockPanel'?garden.clockSteps.findIndex(garden.activeRate):skyRules.calm?0:1+(s.climate||0)
 }
 function update(force=false){
  if(!active)return
  if(!allowed(active))return close()
  const now=performance.now()
  if(!force&&now<refresh)return
  refresh=now+100
  const time=active==='clockPanel',i=current(),n=time?garden.clockSteps.length:forecasts.length+1
  const title=time?garden.stamp:'Weather',padMode=pad.using,rb=pad.legend('X')
  const state=[title,i,padMode,rb].join('|')
  if(last===state)return
  last=state
  $('liveTitle').textContent=title
  const value=time?garden.speed:i?forecasts[i-1]:'Off'
  if($('liveValue').textContent!==value){
   $('liveValue').textContent=value
   $('liveTrack').style.setProperty('--pos',100*i/(n-1)+'%')
  }
  button('prev').disabled=i<=0
  button('next').disabled=i>=n-1
  button('quick').textContent=(time?'+1 hour':'Clear')+'  '+(padMode?rb+' ↑':'End')
  $('liveHint').textContent=(padMode?rb+' + ← →   ·   '+rb+' ↓': 'PgUp / PgDn   ·   Del')+' close'
 }
 function command(action){
  if(!active)return false
  if(!allowed(active)||action==='close'){close();return true}
  const i=current(),next=i+(action==='next'?1:-1)
  if(active==='clockPanel'){
   const k=action==='quick'?'hour':action==='reset'?'clockNormal':garden.clockSteps[next]
   if(k)garden.clock(k,true)
  }else{
   const target=action==='quick'?2:action==='reset'?1:next
   if(target===0)skyRules.set(s,'calm',true)
   else if(target>0&&target<=forecasts.length)setForecast(target-1)
  }
  update(true)
  return true
 }
 el.onclick=e=>{
  const b=e.target.closest('button[data-live]')
  if(b){b.blur();command(b.dataset.live)}
 }
 return {toggle,close,command,update,get active(){return active},
  key:k=>!!(active&&Object.hasOwn(shortcuts,k)&&command(shortcuts[k]))}
})()
