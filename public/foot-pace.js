// Running is the ordinary pace on a keyboard. A tap of Shift changes between
// running and walking, and holding Shift goes faster still, by the sprint speed
// chosen under Movement. Controllers and touch have their own run controls.
globalThis.footPace=(()=>{
 // Seconds do not matter to a hold, only whether it was meant as a tap.
 const short=250
 let running=true,press=null,tapped=false
 const shift=k=>k==='ShiftLeft'||k==='ShiftRight'
 const afoot=()=>s.walk&&!s.wings&&!s.swim&&!s.rover&&!s.riding&&!s.climb&&!s.skydive&&!s.trip
 function toggle(){
  running=!running
  notify(running?'Running · Tap Shift to walk':'Walking · Tap Shift to run')
 }
 // True while the keys ask for the ordinary run rather than a sprint. The
 // start of a press still counts, so a tap never lurches into the sprint.
 function jog(k){
  if(!afoot()||!(k.KeyW||k.KeyA||k.KeyS||k.KeyD||k.KeyQ||k.KeyE))return false
  if(k.ShiftLeft||k.ShiftRight)return !!press&&!k.quick&&performance.now()-press.at<short
  return running&&!s.ducking&&!s.scoped
 }
 // Shift is also half of many shortcuts. Those are not taps.
 window.addEventListener('keydown',e=>{
  if(shift(e.code)){
   if(e.repeat)return
   if(press)press.used=true // both Shift keys
   else press={code:e.code,at:performance.now(),used:!!s.ducking}
  }else if(press&&!/^(Key[WASDQE]|Arrow\w+|Space)$/.test(e.code))press.used=true
 },true)
 window.addEventListener('pointerdown',()=>{if(press)press.used=true},true)
 window.addEventListener('blur',()=>{press=null;tapped=false})
 window.addEventListener('keyup',e=>{
  if(!press||e.code!==press.code)return
  const {at,used}=press,again=keys.quick&&tapped
  press=null;tapped=false
  if(used||!keys[e.code]||!afoot()||paused||panel||globalThis.godMode?.active||globalThis.games?.allows('run')===false)return
  if(performance.now()-at<short){tapped=!again;toggle()}
  // Tap, then hold: the hold was the point, so the tap is taken back.
  else if(again)toggle()
 },true)
 return {jog,toggle,afoot,get running(){return running}}
})()
