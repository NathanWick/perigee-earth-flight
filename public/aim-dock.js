// Only the presentation waits for a steady aim. Targeting, highlights and
// input keep running on the live hit test. Stay on the same panel when the
// crosshair moves between pieces that offer the same actions.
globalThis.aimDock=(()=>{
 const panels=new Map()
 function reset(){
  for(const el of panels.keys()){
   el.inert=false
   el.hidden=true
  }
  panels.clear()
 }
 function hold(el,kind,immediate=false,now=performance.now()){
  let state=panels.get(el)
  if(!state){
   if(!kind)return false
   panels.set(el,state={shown:'',pending:'',since:now})
  }
  if(kind!==state.pending){
   state.pending=kind
   state.since=now
  }
  if(!immediate&&kind!==state.shown&&now-state.since<(kind?110:220)){
   // Alternating between unrelated targets must neither keep the old
   // buttons around forever nor publish an unsettled replacement.
   state.left??=now
   if(state.shown&&now-state.left>=280){
    state.shown=''
    el.inert=false
   }
   // Preserve the previous layout across gaps, but it can no longer
   // receive clicks, taps or keyboard focus, even for a single frame.
   if(state.shown){if(!el.inert)el.inert=true}
   else if(!el.hidden)el.hidden=true
   return true
  }
  if(el.inert)el.inert=false
  state.shown=kind
  state.left=undefined
  if(!kind)panels.delete(el)
  return false
 }
 return {hold,reset}
})()
