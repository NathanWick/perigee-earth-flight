// Work the graphics card can take over from the processor. One rule for all of
// it: on where this computer has a graphics card that works, off where the
// "card" is only the processor drawing pictures, and what a player picked
// always wins. Both versions stay in the game.
globalThis.chipWork=(()=>{
 const SOFTWARE=/SwiftShader|llvmpipe|softpipe|Software|Basic Render/i,heard=[]
 let real=false
 // Called once the drawing surface exists.
 function meet(gl){
  const info=gl.getExtension?.('WEBGL_debug_renderer_info')
  real=!SOFTWARE.test(gl.getParameter(info?info.UNMASKED_RENDERER_WEBGL:gl.RENDERER)||'')
  for(const tell of heard)tell()
 }
 // Whether the card did some work without a complaint.
 function proven(gl,work){
  for(let i=0;i<8&&gl.getError();i++);
  work()
  return !gl.getError()
 }
 // Work with two versions, "old" and "chip", and a button to switch them.
 function choice({key,name,button,note}){
  let picked=null,ready=false,tried=false
  try{const kept=localStorage.getItem(key);if(kept==='chip'||kept==='old')picked=kept==='chip'}catch{}
  const on=()=>ready&&(picked??real),el=()=>globalThis.document?.getElementById(button)
  function label(){
   const b=el();if(!b)return
   b.firstChild.nodeValue=name+': '+(on()?'Graphics chip':'Processor');b.disabled=!ready
   b.title=ready?note:'Needs the 3D graphics of this computer'
  }
  function set(yes){picked=!!yes;try{localStorage.setItem(key,picked?'chip':'old')}catch{}label()}
  if(el())el().onclick=()=>set(!on())
  heard.push(label);label()
  return {set,get on(){return on()},
   can(yes){ready=yes;label()},
   // The first time is watched. If the card can't do it, the processor goes on.
   draw(gl,work){
    if(tried)return work()
    tried=true;if(!proven(gl,work)){ready=false;label()}
   }}
 }
 return {meet,proven,choice,hear(tell){heard.push(tell)},get real(){return real}}
})()
