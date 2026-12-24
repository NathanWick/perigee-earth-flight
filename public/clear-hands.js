// With nothing in hand the world has the screen to itself. Only the tool belt
// stays, with what the player opened, a message when something happens, and
// danger. Taking out any tool brings the rest back.
// The styles are in clear-hands.css under body.bare-hands.
globalThis.clearHands=(()=>{
 const key='clearHands',setting=$('clearHands')
 let wanted=playerSettings.get(key)!=='0'
 const api={on:false,refresh}
 // Anything carried, driven, ridden, aimed or played needs its readouts.
 const busy=()=>s.trip||s.rover||s.riding||s.skydive||s.climb||s.homing||globalThis.garden?.walking||
  fieldcraft.placing||fieldcraft.hauling||fieldcraft.binding||fieldcraft.seated||globalThis.fieldItems?.holding||globalThis.cargo?.carrying||
  globalThis.mounts?.active||globalThis.games?.active||globalThis.fieldCheck?.active||globalThis.godMode?.active||
  document.body.classList.contains('leashing')
 function refresh(){
  const on=!!(wanted&&started&&s.walk&&trail.hand===-1&&!busy())
  if(on===api.on)return
  api.on=on
  document.body.classList.toggle('bare-hands',on)
  globalThis.hudRoom?.arrange()
 }
 function show(){
  setting.setAttribute('aria-pressed',String(wanted))
  setting.textContent='Clear view with empty hands · '+(wanted?'On':'Off')
 }
 setting.onclick=()=>{
  wanted=!wanted;playerSettings.set(key,wanted?'1':'0')
  show();refresh()
 }
 show()
 setInterval(refresh,120)
 return api
})()
