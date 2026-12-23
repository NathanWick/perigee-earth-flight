// The small frame rate in the top left corner. It is always on, so it has to
// cost nothing: each frame adds one to a count, and twice a second the page
// changes one number, only if it is different. Graphs and causes belong to F3
// and the diagnostics tool.
globalThis.fpsCounter=(()=>{
 const label=document.createElement('div'),value=document.createTextNode('--')
 label.id='fpsCounter';label.setAttribute('aria-hidden','true')
 label.append(value,' FPS')
 $('hud').append(label)
 let start=0,frames=0,shown='--'
 // `now` is when a newly drawn scene was handed to the browser.
 function frame(now){
  if(!start){start=now;return}
  frames++
  const time=now-start
  if(time<500)return
  const text=String(Math.round(1000*frames/time))
  start=now;frames=0
  if(text!==shown)value.data=shown=text
 }
 // A menu or a hidden tab is not a slow frame.
 function reset(){start=frames=0}
 document.addEventListener('visibilitychange',reset)
 return {frame,reset}
})()
