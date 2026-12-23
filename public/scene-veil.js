// A dissolve between two views. The last picture of the old view stays on top
// while the new one draws beneath it, then fades away. Nothing cuts, whatever
// changed between the two: haze, hands, labels or the player's own body.
globalThis.sceneVeil=(()=>{
 const sheet=document.createElement('canvas')
 sheet.id='sceneVeil';sheet.hidden=true;sheet.setAttribute('aria-hidden','true')
 $('space').after(sheet)
 let motion=null
 function clear(){motion?.cancel();motion=null;sheet.hidden=true;sheet.width=sheet.height=1}
 // WebGL canvases are empty once shown, so this copies them in the same task
 // that drew them. Pass `drawn` when that has just happened.
 function take(ms=340,drawn=false){
  if(typeof started==='undefined'||!started||document.hidden||mobileDisplay||!sheet.animate)return false
  try{
   if(!drawn)draw()
   const k=Math.min(1,1920/W),ink=sheet.getContext('2d')
   motion?.cancel()
   sheet.width=Math.round(W*k);sheet.height=Math.round(H*k)
   for(const [from,weight,filter,top=0] of sceneLayers()){
    if(!from?.width||!from.height)continue
    ink.globalAlpha=weight;ink.filter=filter||'none'
    ink.drawImage(from,0,top*sheet.height,sheet.width,sheet.height*(1-top))
   }
   sheet.hidden=false
   motion=sheet.animate([{opacity:1},{opacity:0}],{duration:ms,easing:'ease-in-out',fill:'forwards'})
   motion.onfinish=clear
   return true
  }catch(e){console.warn('Dissolve',e);clear();return false}
 }
 return {take,clear,get active(){return !sheet.hidden}}
})()
